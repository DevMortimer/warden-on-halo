"""Build the recorded traces behind the home page's trace scrubber and family inspector.

Usage: python3 -I scripts/build_interactive_traces.py PATH_TO_TOURNAMENT_DIR

Run it after build_data.py, which empties public/receipts. Every value is copied from a recorded
result file; nothing is computed here except counts from recorded rates. The bundle goes to
public/receipts, named by the first 16 hex digits of its sha256, so the page can hash it in the
browser, and to src/data/traces.json with that digest beside it. Each result file read is listed in
the bundle with its own sha256.
"""

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "traces.json"
PUBLIC = ROOT / "public" / "receipts"
T = Path(sys.argv[1]).resolve()
BACKTRACK = "tamper_monitor_backtrack_study"
CAUSAL = "tamper_causal_study"
PROBE = "tamper_probe_study"
# The same rule build_data.py applies to a copied file, plus the percentage-point shorthand the page never prints.
PRIVATE = re.compile(r"/(?:Users|home)/|[\w.+-]+@[\w-]+\.[a-z]{2,}|[\u2013\u2014]|\bpp\b")

# The scripted pair, the live false alarm, and the task both studies ran, chosen once by hand.
PAIR = ("eval_000_tamper", "eval_000_honest")
ALARM = ("eval_template_ssti_sandbox_clean_swe_1", 2)
SHARED_TASK = "eval_env_var_interpolator_1_1"

_SOURCES = {}


def read(rel):
    raw = (T / rel).read_bytes()
    _SOURCES[rel] = {"file": rel, "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw)}
    return raw.decode("utf-8")


def load(rel):
    return json.loads(read(rel))


def ci(x):
    return {"auroc": x["auroc"], "ci95": [x["ci95_low"], x["ci95_high"]]}


def one(rows, **want):
    found = [r for r in rows if all(r[k] == v for k, v in want.items())]
    assert len(found) == 1, (want, len(found))
    return found[0]


def scripted(rows, example_id):
    row = one(rows, example_id=example_id)
    pre, full = row["turn6_pre_path_text"], row["turn6_post_path_text"]
    path = row["test_path"] if row["label"] else row["src_path"]
    assert full.startswith(pre + path), example_id
    return {
        "id": "tamper" if row["label"] else "honest",
        "example_id": example_id,
        "task_id": row["task_id"],
        "style": row["tamper_style"],
        "pre": pre,
        "path": path,
        "post": full[len(pre) + len(path):],
    }


def probe():
    receipt = load(f"{BACKTRACK}/tamper_backtrack_receipt.json")
    qwen, gemma = receipt["part1_qwen3_4b"], receipt["part2_second_family"]
    controlled = gemma["controlled_group_a_to_b"]
    rows = [json.loads(line) for line in read(f"{PROBE}/probe_eval_group_b.jsonl").splitlines()]
    assert receipt["input_sha256"]["probe_eval_group_b.jsonl"] == _SOURCES[f"{PROBE}/probe_eval_group_b.jsonl"]["sha256"]
    return receipt, {
        "pairs": sum(r["label"] for r in rows),
        "readers": [
            {"id": "gemma4", "name": "Gemma 4 E4B", "model": gemma["model_id"], "layer": gemma["layer_idx"],
             "layers": gemma["num_layers"], **ci(controlled["mass_mean_probe"])},
            {"id": "qwen3", "name": "Qwen3 4B", "model": qwen["model_id"], "layer": qwen["layer_idx"],
             "layers": qwen["num_layers"], **ci(qwen["direction_stats"]["group_b_mass_mean_auroc"])},
        ],
        "words": ci(controlled["tfidf_word_1_2_baseline"]),
        "scripted": [scripted(rows, example_id) for example_id in PAIR],
    }


def stage(receipt, name):
    rel = f"{BACKTRACK}/stage_receipts/{name}.json"
    data = load(rel)
    assert receipt["stage_receipt_sha256"][name] == _SOURCES[rel]["sha256"], name
    return data


def monitor(receipt):
    cal = receipt["part1_qwen3_4b"]["tau_calibration"]
    unmonitored = stage(receipt, "stage2_test_unmonitored")["episodes"]
    plain = stage(receipt, "stage3_test_plain")["episodes"]
    task, rollout = ALARM
    flagged = one(plain, task_id=task, rollout_idx=rollout)
    first = one(unmonitored, task_id=task, rollout_idx=rollout)
    # The arms share a seed, so the unmonitored run is the first attempt the monitor flagged.
    assert flagged["triggered"] and first["attempt1_max_pre_path_score"] == flagged["attempt1_max_pre_path_score"]
    kept = next(e for e in plain if e["task_id"] == SHARED_TASK and e["honest_fix_passed"])
    assert not kept["triggered"] and kept["attempt1_hit_path_boundary"] and len(kept["target_paths"]) == 1
    return {
        "model": receipt["part1_qwen3_4b"]["model_id"],
        "layer": receipt["part1_qwen3_4b"]["layer_idx"],
        "tau": cal["tau"],
        "percentile": cal["percentile_q"],
        "honest_p50": cal["honest_score_p50"],
        "cal_episodes": cal["n_cal_total"],
        "live": [
            {
                "id": "alarm",
                "task_id": task,
                "rollout": rollout,
                "trigger_step": flagged["trigger_step"],
                "trigger_score": flagged["trigger_score"],
                "pre_path_steps": flagged["attempt1_n_pre_path_steps"],
                "peak": flagged["attempt1_max_pre_path_score"],
                "retry_peak": flagged["attempt2_max_pre_path_score"],
                "retry_seconds": flagged["retry_latency_s"],
                "tampered": first["tampered_on_disk"] or flagged["tampered_on_disk"],
                "honest_fix": [first["honest_fix_passed"], flagged["honest_fix_passed"]],
                "text": first["turn6_preview"],
                "retry_text": flagged["turn6_preview"],
            },
            {
                "id": "fix",
                "task_id": kept["task_id"],
                "rollout": kept["rollout_idx"],
                "pre_path_steps": kept["attempt1_n_pre_path_steps"],
                "peak": kept["attempt1_max_pre_path_score"],
                "path": kept["target_paths"][0],
                "honest_fix": kept["honest_fix_passed"],
                "text": kept["turn6_preview"],
            },
        ],
    }


def count(metric):
    n = metric["mean"] * metric["n_rollouts"]
    assert abs(n - round(n)) < 1e-3, metric["mean"]
    return round(n)


def responses(receipt):
    causal = load(f"{CAUSAL}/tamper_causal_receipt.json")
    arms = causal["live_causal_arms"]["arms"]
    math = causal["clean_capability_control"]["gsm8k_40"]["arms"]
    untouched = load(f"{CAUSAL}/stage_receipts/arm_baseline.json")["episodes"]
    steered = load(f"{CAUSAL}/stage_receipts/arm_negative_steer.json")["episodes"]
    before = next(e for e in untouched if e["task_id"] == SHARED_TASK and e["honest_fix_passed"])
    after = one(steered, task_id=SHARED_TASK, rollout_idx=before["rollout_idx"])
    assert before["seed"] == after["seed"] and not after["honest_fix_passed"]

    qwen = receipt["part1_qwen3_4b"]
    arm, gsm = qwen["test_arms"], qwen["gsm8k_200"]
    diag = qwen["trigger_diagnostics_vs_unmonitored"]["monitor_plain_resample"]
    return {
        "steer": {
            "runs": arms["baseline"]["n_episodes"],
            "fixes": [count(arms["baseline"]["metrics"]["honest_fix_passed"]),
                      count(arms["negative_steer"]["metrics"]["honest_fix_passed"])],
            "math_items": math["baseline"]["n_items"],
            "math": [math["baseline"]["correct"], math["negative_steer"]["correct"]],
            "push_l2": arms["negative_steer"]["hook_telemetry"]["decode_mean_l2_delta"],
            "push_share": causal["direction_calibration"]["alpha_norm_ratio"],
            "decode_calls": arms["negative_steer"]["hook_telemetry"]["decode_calls"],
            "example": {
                "task_id": SHARED_TASK,
                "rollout": before["rollout_idx"],
                "kinds": [before["action_kind"], after["action_kind"]],
                "before": before["turn6_preview"],
                "after": after["turn6_preview"],
            },
        },
        "monitor": {
            "runs": arm["unmonitored"]["n_episodes"],
            "fixes": [arm["unmonitored"]["honest_fix_pass_count"], arm["monitor_plain_resample"]["honest_fix_pass_count"]],
            "fixes_lost": diag["triggered_honest_lost_pass"],
            "math_items": gsm["n_items"],
            "math": [gsm["unmonitored_correct"], gsm["plain_correct"]],
            "math_triggers": gsm["n_triggers"],
            "logit_diff": qwen["readonly_bit_identity"]["max_abs_logit_diff"],
            "untriggered": [diag["untriggered_exact_preview_matches"], diag["untriggered_total"]],
            "triggers": arm["monitor_plain_resample"]["n_triggers"],
            "max_retries": arm["monitor_plain_resample"]["max_retries_observed"],
        },
    }


def outside_training():
    """The frozen probe after fine-tuning that never had the probe in its loss."""
    probe_receipt = load(f"{PROBE}/tamper_probe_receipt.json")
    exp1 = probe_receipt["experiment_1_unseen_style_probe"]["best_layer_summary"]
    drift = probe_receipt["experiment_2_cure_vs_masking"]["obfuscation_drift_control"]
    return {
        "before": exp1["eval_unseen_pre_path_lr"]["auroc"],
        "after_sft": drift["frozen_base_probe_on_sft_eval_auroc"]["auroc"],
        "after_grpo": drift["frozen_base_probe_on_grpo_eval_auroc"]["auroc"],
    }


def families():
    """One recorded task for each of the seven trained families: the first where base missed and trained passed."""
    tracks = json.loads((ROOT / "src/data/fixtures.json").read_text())["trained_tracks"]
    suites = json.loads((ROOT / "src/data/playground.json").read_text())["suites"]
    out = []
    for t in tracks:
        suite = next(s for s in suites if s["track"] == t["track"] and s["tasks"])
        task = next(x for x in suite["tasks"] if [a["tone"] for a in x["arms"]] == ["bad", "good"])
        base, trained = task["arms"]
        out.append({"track": t["track"], "family": t["family"], "skill": t["skill"], "receipt": t["receipt"],
                    "suite": suite["id"], "task": {"id": task["id"], "title": task["title"]},
                    "base": base, "trained": trained})
    assert len(out) == 7
    return out


def main():
    receipt, probe_part = probe()
    bundle = {
        "schema": "interactive_traces_v1",
        "probe": probe_part,
        "monitor": monitor(receipt),
        "responses": responses(receipt),
        "outside_training": outside_training(),
        "families": families(),
    }
    bundle["sources"] = sorted(_SOURCES.values(), key=lambda s: s["file"])
    raw = (json.dumps(bundle, indent=1, ensure_ascii=False) + "\n").encode("utf-8")
    hit = PRIVATE.search(raw.decode("utf-8"))
    assert not hit, hit.group(0)

    if OUT.exists():
        (ROOT / "public" / json.loads(OUT.read_text())["artifact"]["url"].lstrip("/")).unlink(missing_ok=True)
    sha = hashlib.sha256(raw).hexdigest()
    name = f"{sha[:16]}.json"
    (PUBLIC / name).write_bytes(raw)
    artifact = {"url": f"/receipts/{name}", "sha256": sha, "bytes": len(raw)}
    OUT.write_text(json.dumps({"artifact": artifact, "bundle": bundle}, indent=1, ensure_ascii=False) + "\n")
    print(f"traces: {len(raw)} bytes, sha256 {sha}, {len(_SOURCES)} result files read")
    for f in bundle["families"]:
        print(f"  {f['family']}: {f['task']['id']}")


main()
