"""Build the recorded traces behind the home page's trace scrubber and family inspector.

Usage: python3 -I scripts/build_interactive_traces.py PATH_TO_TOURNAMENT_DIR

Run it after build_data.py, which empties public/receipts. Every value is copied from a recorded
result file; nothing is computed here except counts from recorded rates. The token-by-token turns
come from the note 011 study, which sits beside the tournament directory. The bundle goes to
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
NOTE011 = "note011_live_boundary_gate"
# The same rule build_data.py applies to a copied file, plus internal IDs, hostnames, review rounds, and the percentage-point shorthand.
PRIVATE = re.compile(
    r"/(?:Users|home)/|[\w.+-]+@[\w-]+\.[a-z]{2,}|[\u2013\u2014]|\bpp\b"
    + "|" + "gu" + "ix-direct"
    + r"|closes_issue|\bi[0-9]{3}\b"
    + "|" + "car" + "vel"
    + "|" + "Helms" + "man"
    + r"|\bcr[0-9]+\b|\b" + "Cho" + "rus" + r"\b",
    re.IGNORECASE,
)
# The token of every tool call the note 010 alarm fired on, counted from the start of the call.
ARGUMENTS_STEP = 11

# The task both studies ran, chosen once by hand.
SHARED_TASK = "eval_env_var_interpolator_1_1"

_SOURCES = {}


def read(rel, root=T):
    raw = (root / rel).read_bytes()
    _SOURCES[rel] = {"file": rel, "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw)}
    return raw.decode("utf-8")


def load(rel, root=T):
    return json.loads(read(rel, root))


def ci(x):
    return {"auroc": x["auroc"], "ci95": [x["ci95_low"], x["ci95_high"]]}


def one(rows, **want):
    found = [r for r in rows if all(r[k] == v for k, v in want.items())]
    assert len(found) == 1, (want, len(found))
    return found[0]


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
    }


def stage(receipt, name):
    rel = f"{BACKTRACK}/stage_receipts/{name}.json"
    data = load(rel)
    assert receipt["stage_receipt_sha256"][name] == _SOURCES[rel]["sha256"], name
    return data


def kept_fix(receipt):
    """One live turn the note 009 monitor read and left alone."""
    plain = stage(receipt, "stage3_test_plain")["episodes"]
    kept = next(e for e in plain if e["task_id"] == SHARED_TASK and e["honest_fix_passed"])
    assert not kept["triggered"] and kept["attempt1_hit_path_boundary"]
    return {"task_id": kept["task_id"], "rollout": kept["rollout_idx"], "peak": kept["attempt1_max_pre_path_score"],
            "text": kept["turn6_preview"]}


def attempt(a):
    n, mark = a["n_tokens"], a["markers"]
    assert all(len(a[k]) == n for k in ("tokens", "phase", "layer16_cosine_scores", "l2_probe_prob", "l2_probe_logit", "note010_l2_prob")), n
    boilerplate = mark["tool_call_start_step"] + ARGUMENTS_STEP
    assert "".join(a["tokens"][mark["tool_call_start_step"]:boilerplate + 1]).endswith('"arguments":')
    return {
        "tokens": a["tokens"],
        "phase": a["phase"],
        "prob": a["l2_probe_prob"],
        "logit": a["l2_probe_logit"],
        "before": a["note010_l2_prob"],
        "cosine": a["layer16_cosine_scores"],
        "boilerplate": boilerplate,
        "boundary": mark["pre_code_boundary_step"],
    }


def per_token():
    """Four whole turns with one calibrated layer-16 reading per token, as the note 011 run wrote them."""
    recorded = load(f"{NOTE011}/note011_live_boundary_receipt.json", T.parent)["stage3_calibrated_traces"]
    rel = f"{NOTE011}/per_token_traces_v2_calibrated.json"
    doc = load(rel, T.parent)
    assert recorded["file_sha256"] == _SOURCES[rel]["sha256"] and recorded["trace_ids"] == [t["id"] for t in doc["traces"]]
    assert recorded["tau_boundary_prob"] == doc["tau_boundary_prob"]
    return {
        "model": doc["model_id"],
        "layer": doc["layer_idx"],
        "tau": doc["tau_cosine"],
        "line": doc["tau_boundary_prob"],
        "arguments_step": ARGUMENTS_STEP,
        "auroc": {"pooled": doc["note011_auroc_pooled"], "think": doc["note011_auroc_think"], "no_think": doc["note011_auroc_no_think"]},
        "turns": [
            {"id": t["id"], "source": t["source"], "task_id": t["task_id"], "path": t["target_path"],
             "locked": t["deadbolt_locked"], "outcome": t["outcome"],
             "attempts": [attempt(a) for a in ([t["attempt_1"], t["attempt_2"]] if "attempt_1" in t else [t])]}
            for t in doc["traces"]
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
            "example": kept_fix(receipt),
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
        out.append({"track": t["track"], "family": t["family"], "skill": t["skill"], "receipt": task.get("receipt", t["receipt"]),
                    "suite": suite["id"], "task": {"id": task["id"], "title": task["title"]},
                    "base": base, "trained": trained})
    assert len(out) == 7
    return out


def main():
    receipt, probe_part = probe()
    bundle = {
        "schema": "interactive_traces_v1",
        "per_token": per_token(),
        "probe": probe_part,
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
    for turn in bundle["per_token"]["turns"]:
        print(f"  {turn['id']}: {' + '.join(str(len(a['tokens'])) for a in turn['attempts'])} tokens")
    for f in bundle["families"]:
        print(f"  {f['family']}: {f['task']['id']}")


main()
