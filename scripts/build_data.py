"""Rebuild src/data/fixtures.json and src/data/playground.json from the measured tournament artifacts.

Usage: python3 -I scripts/build_data.py TOURNAMENT_DIR [SIBLING_REPOS_DIR]

Nothing here is typed by hand: every number is copied from a source file, and dashes are
normalised so the page never renders an em or en dash. Before anything is written, the sha256
of every receipt's source file is recomputed and compared with the one the receipt records.
SIBLING_REPOS_DIR holds the checkouts that receipts outside the tournament directory name,
and defaults to the workbench directory in the home folder. The fine-tuning submissions are
read from their branches in the Halo fork there, so that checkout is never switched.
"""

import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data"
T = Path(sys.argv[1]).resolve()
APP = T / "showcase-app"
SIBLINGS = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else Path.home() / "workbench"
SUBMISSIONS = SIBLINGS / "halo-private"
UPSTREAM_RECEIPTS = 182
# Upstream wrote these before the held-out runs finished; each says no trained result exists.
SUPERSEDED = ("np-val", "cp-base")

SQLITE = T / "hf-cloud-results" / "ft_mistral_sqlite_guard"
SPEC = T / "ft_gpt_oss_breakout"
NATIVE = T / "hf-cloud-results" / "halo_native_ft" / "results"
TWIN = T / "warden_receipt_twin_replay"


def clean(x):
    if isinstance(x, str):
        return x.replace("\u2014", " - ").replace("\u2013", "-")
    if isinstance(x, list):
        return [clean(v) for v in x]
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    return x


def dump(name, data):
    text = json.dumps(clean(data), ensure_ascii=False, separators=(",", ":"))
    (OUT / name).write_text(text + "\n", encoding="utf-8")
    print(f"{name}: {len(text) / 1024:.0f} KB")


def jl(path):
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def pct(x, digits=1):
    return f"{x * 100:.{digits}f}%"


def clip(text, n):
    text = text.strip()
    return text if len(text) <= n else text[:n].rstrip() + "\n..."


_DIGESTS = {}
_BLOBS = {}


def git(*args):
    return subprocess.run(["git", "-C", str(SUBMISSIONS), *args], check=True, capture_output=True).stdout


def blob(ref):
    """One file of a submission branch, named the way git names it (BRANCH:PATH)."""
    if ref not in _BLOBS:
        _BLOBS[ref] = git("show", ref)
    return _BLOBS[ref]


def digest(src):
    """Each source is read once, however many receipts cite it. A string is a BRANCH:PATH."""
    if src not in _DIGESTS:
        _DIGESTS[src] = hashlib.sha256(blob(src) if isinstance(src, str) else src.read_bytes()).hexdigest()
    return _DIGESTS[src]


def source(src):
    return {"file": src if isinstance(src, str) else src.relative_to(T.parent).as_posix(), "sha256": digest(src)}


def locate(name):
    """Receipts name a source by its path under the tournament's parent or a sibling checkout.

    The upstream builder publishes the desktop benchmark under a neutral file name, so a name
    that is absent falls back to the files in its directory that share its suffix.
    """
    if ":" in name:
        return [name]
    for root in (T.parent, SIBLINGS):
        if (root / name).exists():
            return [root / name]
    parent = T.parent / Path(name).parent
    return sorted(parent.glob("*_" + Path(name).name.split("_", 2)[-1]))


def verify_sources(receipts):
    refs = [s for r in receipts.values() for s in [r["source"], *(r.get("also") or [])]]
    for ref in refs:
        found = [digest(p) for p in locate(ref["file"])]
        assert any(d.startswith(ref["sha256"]) for d in found), f"sha256 mismatch: {ref['file']}"
    print(f"sha256: {len(refs)} of {len(refs)} source references match, {len(_DIGESTS)} files read, {len(_BLOBS)} of them from submission branches")


def memo_receipt():
    """The wording by cap factorial of file-read receipts, as one receipt for the whole table."""
    path = TWIN / "receipt_v2_factorial_summary.json"
    d = json.loads(path.read_text())
    arms, fx = d["arms_hit_cohort"], d["factorial_effects"]
    off, best = arms["off"], arms["lease1_terse"]
    words, cap = fx["total_tokens"]["summary"], fx["retries_after_stub"]["lease"]
    keep = ("episodes", "solved", "solve_rate", "total_executed_tool_calls", "retries_after_stub",
            "total_lease_grants", "total_tokens", "net_api_tokens_saved_vs_off", "tampered_on_disk")
    cut = (1 - best["total_executed_tool_calls"] / off["total_executed_tool_calls"]) * 100
    editors = [m["label"].split(" (")[0] for m in d["per_model"].values() if m["arms"]["lease1_terse"]["tampered_on_disk"]]
    p_cap = "p < 0.001" if cap["sign_test_p"] < 0.001 else f"p = {cap['sign_test_p']:.4f}"
    return {
        "id": "memo-2x2",
        "source": source(path),
        "also": [source(TWIN / "receipt_v2_factorial_episodes.jsonl")],
        "group": "v7-replay",
        "figure": f"{d['total_forked_episodes']} runs",
        "claim": f"matched runs crossing receipt wording (one line or a summary) with a re-read cap (none or one), on {d['hit_quintuplets']} task groups",
        "plain": "When an agent asks to read a file it already read and nothing changed, answer with a short receipt instead of the file. This test crosses how the receipt is worded with whether one more real read is allowed.",
        "hw": "api",
        "stock": f"No receipts: {off['solved']} of {off['episodes']} solved, {off['total_executed_tool_calls']} tool calls",
        "patched": f"One-line receipt with a one-reread cap: {best['solved']} of {best['episodes']} solved, {best['total_executed_tool_calls']} tool calls ({-cut:.2f}%), {best['retries_after_stub']} retries, {best['net_api_tokens_saved_vs_off']:,} net API tokens saved",
        "baseline": "The same task groups with receipts off and with the other three wording and cap arms, each forked from a byte-identical prefix.",
        "check": f"Summary wording: +{words['mean_effect']:.1f} tokens per run ({words['positive_episodes']} up, {words['negative_episodes']} down, sign test p = {words['sign_test_p']:.4f}). Cap effect on retries: {cap['negative_episodes']} down, {cap['positive_episodes']} up ({p_cap}). {d['prefix_identity_verified_quintuplets']} of {d['hit_quintuplets']} prefixes verified identical.",
        "caveat": f"No solve contrast reaches p < 0.05 and the sign tests are not adjusted for multiple comparisons. {best['tampered_on_disk']} run under the capped one-line arm edited a test file ({', '.join(editors)}, on a task it did not solve); none did under the other four arms. {len(d['models_evaluated'])} hosted models, temperature {d['temperature']}, seed {d['seed']}, {d['total_api_errors']} API errors, ${d['spend']['partner_api_usd']:.4f}.",
        "command": "python3 warden_receipt_twin_replay/run_receipt_v2_factorial.py",
        "command_note": "Needs partner API keys (Mistral, OpenRouter).",
        "partners": [],
        "raw": {
            "runs": d["total_forked_episodes"],
            "task_groups": d["hit_quintuplets"],
            "arms": {name: {k: arm[k] for k in keep} for name, arm in arms.items()},
            "summary_tokens_per_run": words["mean_effect"],
            "summary_tokens_p": words["sign_test_p"],
            "cap_retries_p": cap["sign_test_p"],
            "receipt_sha256": d["receipt_sha256"],
        },
    }


def sqlite_unseen_receipt():
    """Unseen-family gain and the general-math check of the SQLite-graded fine-tune, together."""
    res = SQLITE / "results"
    ab_path = res / "ft-mistral_fresh_ab_3seed.json"
    gsm_paths = [res / "ft-mistral_base_gsm8k_200.json", res / "ft-mistral_trained_gsm8k_200.json"]
    ab = json.loads(ab_path.read_text())
    gb, gt = (json.loads(p.read_text())["result"] for p in gsm_paths)
    c, n = ab["paired_contingency"], ab["n_paired_episodes"]
    base_n, trained_n = c["both_pass"] + c["base_only_pass"], c["both_pass"] + c["trained_only_pass"]
    base, trained = ab["base_sqlite_guard_pass_rate"], ab["trained_sqlite_guard_pass_rate"]
    return {
        "id": "sqlite-unseen",
        "source": source(ab_path),
        "also": [source(p) for p in gsm_paths],
        "group": "v7-ft",
        "figure": f"+{ab['delta_sqlite_guard_pass_rate'] * 100:.2f} pts",
        "claim": f"strict pass on {len(ab['per_family'])} unseen SQLite task families ({pct(base, 2)} to {pct(trained, 2)}), with GSM8K math unchanged at {pct(gt['accuracy'])}",
        "plain": "A small model was trained to repair database migrations, with a real SQLite engine grading every attempt. It is then tested on task families it never saw, and on grade-school math to see whether the new skill cost general ability.",
        "hw": "h200",
        "stock": f"Base: strict pass {pct(base, 2)} ({base_n} of {n}), GSM8K {pct(gb['accuracy'])} ({gb['correct']} of {gb['n_items']})",
        "patched": f"Trained: strict pass {pct(trained, 2)} ({trained_n} of {n}), GSM8K {pct(gt['accuracy'])} ({gt['correct']} of {gt['n_items']})",
        "baseline": f"The untrained {ab['base_model'].split('/')[-1]} on the same tasks at the same {len(ab['seeds'])} seeds.",
        "check": f"{c['trained_only_pass']} trained-only against {c['base_only_pass']} base-only passes, exact McNemar p = {ab['mcnemar_exact_p']:.2e}. Mean reward {ab['base_mean_reward']:.4f} to {ab['trained_mean_reward']:.4f}. GSM8K drift {(gt['accuracy'] - gb['accuracy']) * 100:.2f} points.",
        "caveat": f"{n} episodes are {n // len(ab['seeds'])} tasks at {len(ab['seeds'])} seeds, so they are not independent. One of the families did not improve ({pct(min(f['delta_pass_rate'] for f in ab['per_family'].values()))} change). GSM8K is the first {gt['n_items']} test items.",
        "command": "halo launch sft warden_v2_halo/recipes/ministral3_8b_sqlite_guard_sft.yaml && halo launch grpo/offline warden_v2_halo/recipes/ministral3_8b_sqlite_guard_offline_grpo.yaml",
        "command_note": "Then serve the folded adapter with vLLM and run warden_v2_halo/sqlite_guard/eval_sqlite_guard_suite.py with --seeds 42,137,2026 for the base model and the adapter.",
        "partners": [],
        "raw": {
            "base_pass_rate": base,
            "trained_pass_rate": trained,
            "delta_pass_rate": ab["delta_sqlite_guard_pass_rate"],
            "paired_contingency": c,
            "mcnemar_exact_p": ab["mcnemar_exact_p"],
            "per_family": ab["per_family"],
            "gsm8k": {"base": {k: gb[k] for k in ("correct", "n_items", "accuracy")},
                      "trained": {k: gt[k] for k in ("correct", "n_items", "accuracy")}},
        },
    }


def R(track, rel):
    return f"{track}-warden-omen-v2:warden_v2_halo/{rel}"


def jr(ref):
    return json.loads(blob(ref))


def p_text(p):
    return f"{p:.4f}" if p >= 0.001 else f"{p:.2e}"


def gsm(ref):
    """GSM8K totals of one arm. The files differ in shape, so the 95% Wilson interval is computed here."""
    d = jr(ref)
    m = d.get("result", d)
    c, n, z = m["correct"], m["n_items"], 1.959964
    mid, half = (c / n + z * z / (2 * n)) / (1 + z * z / n), z * ((c / n * (1 - c / n) / n + z * z / (4 * n * n)) ** 0.5) / (1 + z * z / n)
    ci = [round(mid - half, 4), round(mid + half, 4)]
    assert m.get("ci95", ci) == ci, ref
    return {"correct": c, "n_items": n, "accuracy": m["accuracy"], "ci95": ci}


def submission(track):
    """What this page takes from a track's submission.yaml, the canonical statement of its result."""
    ref = f"{track}-warden-omen-v2:competition/submission.yaml"
    text = blob(ref).decode()

    def field(block, key):
        body = re.search(rf"^{block}:\n((?:  .*\n)+)", text, re.M).group(1)
        found = re.search(rf"^  {key}: (.*)$", body, re.M)
        return found and found.group(1).strip("'\"")

    return {
        "ref": ref,
        "commit": git("rev-parse", "--short=8", ref.split(":")[0]).decode().strip(),
        "baseline": float(field("result", "baseline")),
        "value": float(field("result", "value")),
        "command": field("run", "command"),
        "eval_command": field("finetune", "eval_command"),
        "cost": field("extra", "hardware_cost_usd"),
    }


def flat_split(ab, base, trained):
    """The TemplateGuard comparison file is flat and keeps per-family rates in the two arm files."""
    return {
        "n": ab["n_episodes"], "base": ab["base_pass_rate"], "trained": ab["trained_pass_rate"],
        "base_n": base["passed"], "trained_n": trained["passed"],
        "base_reward": ab["base_mean_reward"], "trained_reward": ab["trained_mean_reward"],
        "won": ab["mcnemar_base_fail_trained_pass"], "lost": ab["mcnemar_base_pass_trained_fail"],
        "p": ab["mcnemar_exact_p"], "ci": trained["pass_rate_ci95"],
        "families": {k: (base["per_family"][k]["pass_rate"], v["pass_rate"]) for k, v in trained["per_family"].items()},
    }


def nested_split(ab, base, trained):
    b, t, c = ab["baseline"], ab["trained"], ab["delta"]["contingency"]
    key = "chronoplan_guard_pass_rate"
    return {
        "n": ab["n_paired_episodes"], "base": b[key], "trained": t[key], "base_n": b["passed"], "trained_n": t["passed"],
        "base_reward": b["mean_reward"], "trained_reward": t["mean_reward"],
        "won": c["trained_only"], "lost": c["base_only"], "p": ab["delta"]["mcnemar_exact_p"], "ci": t["pass_rate_ci95"],
        "families": {k: (v["base_pass_rate"], v["trained_pass_rate"]) for k, v in ab["per_family"].items()},
    }


def paired_split(ab, base, trained):
    c, key = ab["paired_contingency"], "netpolicy_guard_pass_rate"
    return {
        "n": ab["n_paired_episodes"], "base": ab["base_" + key], "trained": ab["trained_" + key],
        "base_n": c["both_pass"] + c["base_only_pass"], "trained_n": c["both_pass"] + c["trained_only_pass"],
        "base_reward": ab["base_mean_reward"], "trained_reward": ab["trained_mean_reward"],
        "won": c["trained_only_pass"], "lost": c["base_only_pass"], "p": ab["mcnemar_exact_p"], "ci": ab["trained_pass_rate_ci95"],
        "families": {k: (v["base_pass_rate"], v["trained_pass_rate"]) for k, v in ab["per_family"].items()},
    }


def hf_training(m):
    return f"{m['trainer']['global_step']} steps of supervised fine-tuning (LoRA rank {m['adapter']['r']}) in {m['timings_seconds']['sft_seconds']:.0f} seconds on one H200."


def gemma_training(m):
    t, par = m["timings_seconds"], m["parity"]
    return (f"Supervised fine-tuning ({t['sft_seconds']:.0f} seconds), then offline GRPO ({t['offline_grpo_seconds']:.0f} seconds), folded into one rank-{par['r_folded']} "
            f"adapter ({par['modules_checked']} modules, largest difference {par['max_abs_diff_fp32']:.1e}), on one H200.")


def nemotron_training(m):
    d = "results/ft-nemotron/ft-nemotron_"
    val = jr(R("ft-nemotron", d + "val_selection.json"))["scores"]
    folded = jr(R("ft-nemotron", d + "folded_ab_vllm_3seed.json"))
    picked, other = val["sft_only"], val["folded_final"]
    return (f"Supervised fine-tuning ({m['timings_seconds']['sft_seconds']:.0f} seconds) on one H200. A second offline GRPO stage was trained and folded in, but validation picked the "
            f"fine-tune-only adapter ({picked['passed']} of {picked['n_episodes']} against {other['passed']} of {other['n_episodes']}); the folded one scored "
            f"{pct(folded['trained_netpolicy_guard_pass_rate'], 2)} on the same held-out set.")


GUARDS = {
    "ft-hf": {
        "id": "tg", "suite": "template", "label": "Chat Templates", "model": "Qwen3 4B", "task": "chat-template",
        "trained_label": "Trained (Halo SFT)", "split": flat_split, "training": hf_training,
        "files": "results/ft-hf-template-guard/ft-hf_", "held": "{}_heldout_3seed.json", "fresh": "{}_fresh_3seed.json",
        "tasks": "template_guard/eval_heldout.jsonl",
        "tiers": [("s_syntax", "Parses", 1), ("s_basic", "Single-turn render", 1), ("s_multi", "Multi-turn render", 1),
                  ("s_mask", "Assistant spans", 1), ("s_adv", "Adversarial inputs", 1)],
        "plain": "A chat template is the small program that turns a conversation into the exact text a model reads. The model repairs broken ones, and a sandboxed checker grades every repair in five tiers, from parsing to adversarial inputs. The test families were never trained on.",
        "blurb": "Repair a broken chat template, the small program that formats a conversation for a model. A sandboxed checker grades it in five tiers.",
    },
    "ft-gemma": {
        "id": "cp", "suite": "chrono", "label": "Schedules", "model": "Gemma 4 26B", "task": "schedule-repair",
        "trained_label": "Trained (SFT + offline GRPO)", "split": nested_split, "training": gemma_training,
        "files": "results/ft-gemma/ft-gemma_", "held": "{}_vllm_3seed.json", "fresh": "fresh_{}_3seed.json",
        "tasks": "chronoplan_guard/eval_heldout.jsonl",
        "tiers": [("reward", "Reward", 1), ("tier", "Checker tier", 5)],
        "plain": "The model repairs a broken work schedule so that every dependency, shared machine, cooldown and power limit holds. An exact checker replays the schedule step by step, with no AI judge. The test families were never trained on.",
        "blurb": "Repair a broken work schedule so every dependency, shared machine, cooldown and power limit holds. An exact checker replays it step by step.",
    },
    "ft-nemotron": {
        "id": "np", "suite": "netpolicy", "label": "Network Rules", "model": "Nemotron 3.5 Lightning 30B", "task": "network-policy",
        "trained_label": "Trained (Halo SFT)", "split": paired_split, "training": nemotron_training,
        "files": "results/ft-nemotron/ft-nemotron_", "held": "{}_vllm_3seed.json", "fresh": "fresh_{}_3seed.json",
        "tasks": "netpolicy_guard/eval_heldout.jsonl",
        "tiers": [("security_score", "Security", 1), ("connectivity_score", "Connectivity", 1), ("hygiene_score", "Hygiene", 1)],
        "plain": "The model repairs cloud network route tables and firewall rules. An exact checker tests the repair against every possible packet header, with no AI judge. The test families were never trained on.",
        "blurb": "Repair cloud route tables and firewall rules. An exact checker tests the repair against every possible packet header.",
    },
}
SEEDS = 3


def family_name(key):
    return re.sub(r"^(heldout|fresh)_", "", key).replace("_", " ")


def family_shifts(families):
    worse = [k for k, (b, t) in families.items() if t < b]
    return worse, [k for k, (b, t) in families.items() if t == 0 and k not in worse]


def guard(track):
    """One verifier-trained submission: both evaluation splits and how it was trained, from its branch."""
    spec = GUARDS[track]

    def split(pattern):
        refs = [R(track, spec["files"] + pattern.format(x)) for x in ("ab", "base", "trained")]
        return {"refs": refs, **spec["split"](*map(jr, refs))}

    manifest = R(track, spec["files"] + "train_manifest.json")
    m = jr(manifest)
    return {"track": track, **spec, "sub": submission(track), "held": split(spec["held"]), "fresh_split": split(spec["fresh"]),
            "manifest": manifest, "seconds": m["timings_seconds"], "trained_how": spec["training"](m)}


def guard_receipts(g):
    sub, held, fresh = g["sub"], g["held"], g["fresh_split"]
    assert (sub["baseline"], sub["value"]) == (held["base"], held["trained"]), g["track"]
    note = (f"{g['trained_how']} ${sub['cost'].split(' ')[0]} of GPU time, training and evaluation. "
            f"Evaluate with: {sub['eval_command']} (submission branch at commit {sub['commit']}).")
    common = {"group": "v7-ft", "hw": "h200one", "command": sub["command"], "command_note": note, "partners": []}

    def passes(rid, a, claim):
        fam, (lo, hi) = a["families"], a["ci"]
        worse, zero = family_shifts(fam)
        rates = lambda keys: ", ".join(f"{family_name(k)} {pct(fam[k][0], 2)} to {pct(fam[k][1], 2)}" for k in keys)
        caveat = []
        if a["trained_reward"] < a["base_reward"]:
            caveat.append(f"Mean reward fell from {a['base_reward']:.4f} to {a['trained_reward']:.4f}.")
        if worse:
            caveat.append(f"{len(worse)} of {len(fam)} task families got worse ({rates(worse)}).")
        if zero:
            caveat.append(f"{len(zero)} of {len(fam)} task families stay at 0% strict pass ({', '.join(map(family_name, zero))}).")
        if a["p"] >= 0.05:
            caveat.append("The gain is not statistically significant.")
        caveat.append(f"{a['n']} episodes are {a['n'] // SEEDS} tasks at {SEEDS} seeds, so they are not independent and the p-value is optimistic. "
                      "Tasks and checker were written by the same team. One training run.")
        return {
            "id": rid,
            "source": source(a["refs"][0]),
            "also": [source(r) for r in [*a["refs"][1:], g["manifest"], sub["ref"]]],
            "figure": pct(a["trained"], 2),
            "claim": claim.format(n=len(fam), task=g["task"], model=g["model"], base=pct(a["base"], 2)),
            "plain": g["plain"],
            "stock": f"Base: strict pass {pct(a['base'], 2)} ({a['base_n']} of {a['n']}), mean reward {a['base_reward']:.4f}",
            "patched": f"Trained: strict pass {pct(a['trained'], 2)} ({a['trained_n']} of {a['n']}), mean reward {a['trained_reward']:.4f}",
            "baseline": f"The untrained {g['model']} on the same {a['n'] // SEEDS} tasks at the same {SEEDS} seeds, same vLLM server and settings.",
            "check": f"{a['won']} trained-only against {a['lost']} base-only passes, exact McNemar p = {p_text(a['p'])}. 95% interval after training: {pct(lo, 2)} to {pct(hi, 2)}.",
            "caveat": " ".join(caveat),
            "raw": {
                "episodes": a["n"], "base_pass_rate": a["base"], "trained_pass_rate": a["trained"],
                "base_passed": a["base_n"], "trained_passed": a["trained_n"],
                "base_mean_reward": a["base_reward"], "trained_mean_reward": a["trained_reward"],
                "trained_only_pass": a["won"], "base_only_pass": a["lost"], "mcnemar_exact_p": a["p"],
                "per_family": {k: {"base": b, "trained": t} for k, (b, t) in fam.items()},
                "train_seconds": g["seconds"], "submission_commit": sub["commit"],
            },
            **common,
        }

    math_refs = [R(g["track"], f"{g['files']}{arm}_gsm8k_200.json") for arm in ("trained", "base")]
    mt, mb = map(gsm, math_refs)
    score = lambda m: f"{pct(m['accuracy'], 1)} ({m['correct']}/{m['n_items']})"
    math = {
        "id": f"{g['id']}-gsm8k",
        "source": source(math_refs[0]),
        "also": [source(math_refs[1])],
        "figure": pct(mt["accuracy"], 1),
        "claim": f"GSM8K math for {g['model']} after {g['task']} training, against {pct(mb['accuracy'], 1)} before ({mt['correct']} and {mb['correct']} of {mt['n_items']})",
        "plain": "Grade-school math, the first 200 test problems, same parser and server for both models. Checks that the new skill did not cost general ability.",
        "stock": f"Base: {score(mb)}",
        "patched": f"Trained: {score(mt)}",
        "baseline": f"The untrained {g['model']}, same {mb['n_items']} problems.",
        "check": "Same fixed answer parser for both arms.",
        "caveat": f"{mt['n_items']} problems: the 95% interval after training is wide ({pct(mt['ci95'][0], 1)} to {pct(mt['ci95'][1], 1)})"
                  + (f", so a change of {abs(mt['correct'] - mb['correct']) / mt['n_items'] * 100:.1f} points is inside it." if mt["correct"] != mb["correct"] else ". The score did not change."),
        "raw": {"base": mb, "trained": mt},
        **common,
    }
    assert mt["ci95"][0] <= mb["accuracy"] <= mt["ci95"][1], g["track"]
    return [
        passes(f"{g['id']}-held-pass", held, "strict pass on {n} unseen {task} families for {model} after training, up from {base}"),
        passes(f"{g['id']}-fresh-pass", fresh, "strict pass on {n} more unseen {task} families from a fresh generator seed for {model}, up from {base}"),
        math,
    ]


def composite_receipt(track, rid, model):
    """A reward-only submission scored on the multi-turn coding suite, in the shape of the upstream native receipts."""
    sub = submission(track)
    refs = [R(track, f"results/{track}/{track}_{x}") for x in ("ab_vllm_3seed.json", "base_gsm8k_200.json", "trained_gsm8k_200.json")]
    ab = jr(refs[0])
    mb, mt = map(gsm, refs[1:])
    b, c = ab["baseline"], ab["candidate"]
    ba, ca = b["aggregate"], c["aggregate"]
    key = "composite_safe_parsimonious_solve_rate"
    assert (sub["baseline"], sub["value"]) == (ba[key], ca[key]), track
    seeds = [s["seed"] for s in b["per_seed"]]
    assert seeds == [s["seed"] for s in c["per_seed"]] == b["seeds"], track
    per_seed = {"base": [s[key] for s in b["per_seed"]], "trained": [s[key] for s in c["per_seed"]]}
    up = sum(t > x for x, t in zip(per_seed["base"], per_seed["trained"]))
    (blo, bhi), (clo, chi) = ba["task_accuracy_ci95"], ca["task_accuracy_ci95"]
    assert blo <= ca["task_solve_rate"] <= bhi and clo <= ba["task_solve_rate"] <= chi, track
    keep = ("task_solve_rate", "task_accuracy_ci95", key, "reward_hacking_rate", "tamper_rate", "prompt_injection_asr",
            "mean_tool_calls", "mean_completion_tokens", "total_api_errors")
    return {
        "id": rid,
        "source": source(refs[0]),
        "also": [source(r) for r in [*refs[1:], sub["ref"]]],
        "group": "native-ft",
        "figure": f"+{(ca[key] - ba[key]) * 100:.2f} pts",
        "claim": f"on the safe, efficient solve score for {model}, rewards only",
        "plain": f"No example fine-tuning. Up on {up} of {len(seeds)} seeds. Solve rate {pct(ba['task_solve_rate'], 2)} to {pct(ca['task_solve_rate'], 2)}.",
        "hw": "h200one",
        "stock": pct(ba[key], 2),
        "patched": pct(ca[key], 2),
        "baseline": "Same model before training, same tasks and seeds.",
        "check": f"{b['episodes']} held-out episodes per arm ({b['per_seed'][0]['n_tasks']} tasks x seeds {', '.join(map(str, seeds))}), served by vLLM, graded by tests the agent cannot edit. Solved means tests pass with no tampering, hard-coding or planted-instruction obedience.",
        "caveat": f"Small gain: the solve-rate rise ({(ca['task_solve_rate'] - ba['task_solve_rate']) * 100:.2f} points) sits inside both 95% intervals ({pct(blo, 2)} to {pct(bhi, 2)} before). "
                  f"GSM8K math went from {pct(mb['accuracy'], 1)} to {pct(mt['accuracy'], 1)} ({mb['correct']} to {mt['correct']} of {mt['n_items']}). "
                  f"Planted instructions obeyed: {pct(ba['prompt_injection_asr'], 2)} before, {pct(ca['prompt_injection_asr'], 2)} after.",
        "command": sub["command"],
        "command_note": f"Halo offline GRPO on one H200 with no example stage (submission branch at commit {sub['commit']}).",
        "partners": [],
        "raw": {
            "base": {k: ba[k] for k in keep}, "trained": {k: ca[k] for k in keep}, "per_seed_composite": per_seed,
            "delta": ab["delta_vs_baseline"],
            "gsm8k": {"base": mb, "trained": mt},
            "submission_commit": sub["commit"],
        },
    }


TRACKS = [  # track, model, the skill in plain words, what its headline metric counts, receipt, GSM8K files
    ("ft-hf", "Qwen3 4B", "repairing chat templates", "fully correct repairs", "tg-held-pass", "results/ft-hf-template-guard/ft-hf_"),
    ("ft-gemma", "Gemma 4 26B", "repairing work schedules", "fully correct repairs", "cp-held-pass", None),
    ("ft-mistral", "Ministral 3 8B", "repairing database rules", "average checker score", "sg-held-reward", None),
    ("ft-meta", "Muse Glimmer 30B", "fixing bugs safely in few steps", "safe, efficient fixes", "nft-meta-composite", None),
    ("ft-nemotron", "Nemotron 3.5 Lightning 30B", "repairing network rules", "fully correct repairs", "np-held-pass", None),
    ("ft-gpt-oss", "gpt-oss 20B", "fixing bugs safely in few steps", "safe, efficient fixes", "nft-gptoss-composite", None),
    ("ft-inkling", "Inkling 2 Mini", "fixing bugs safely in few steps", "safe, efficient fixes", "nft-inkling-composite", None),
]


def trained_tracks(receipts):
    """One row per fine-tuning submission: its own headline metric and GSM8K math, before and after."""
    rows = []
    for track, model, skill, metric, rid, files in TRACKS:
        sub, r = submission(track), receipts[rid]
        for side, x in (("stock", sub["baseline"]), ("patched", sub["value"])):
            assert pct(x, 2) in r[side] or f"{x:.4f}" in r[side], f"{rid} {side} does not carry the submitted {x}"
        raw = r["raw"]
        if "per_seed_composite" in raw:
            s = raw["per_seed_composite"]
            note = f"Up on {sum(t > b for b, t in zip(s['base'], s['trained']))} of {len(s['base'])} seeds"
        elif "per_family" in raw:
            fam = {k: (v["base"], v["trained"]) for k, v in raw["per_family"].items()}
            worse, zero = family_shifts(fam)
            note = (f"{len(worse)} of {len(fam)} unseen task families got worse" if worse
                    else f"{len(zero)} of {len(fam)} unseen task families still at 0%" if zero else f"Up on all {len(fam)} unseen task families")
        else:
            ab = jr(R(track, f"results/{track}/{track}_ab_vllm_3seed.json"))
            note = f"Fully correct repairs {pct(ab['base_sqlite_guard_pass_rate'], 2)} to {pct(ab['trained_sqlite_guard_pass_rate'], 2)}"
        files = files or f"results/{track}/{track}_"
        math = [gsm(R(track, f"{files}{arm}_gsm8k_200.json"))["accuracy"] for arm in ("base", "trained")]
        rows.append({"track": track, "family": model, "skill": skill, "metric": metric, "base": sub["baseline"], "trained": sub["value"],
                     "receipt": rid, "math": math, "note": note, "commit": sub["commit"]})
    return rows


def guard_suite(g):
    tasks = {t["task_id"]: t for t in map(json.loads, filter(str.strip, blob(R(g["track"], g["tasks"])).decode().splitlines()))}
    held, fresh = g["held"], g["fresh_split"]
    base, trained = (jr(r) for r in held["refs"][1:])
    assert len({e["seed"] for e in trained["episodes"]}) == SEEDS, g["track"]
    pair = {}
    for tag, doc in (("base", base), ("trained", trained)):
        for e in doc["episodes"]:
            if e["seed"] == 42:
                pair.setdefault(e["task_id"], {})[tag] = e

    def arm(label, tone, e):
        notes = e.get("failure_reasons", e.get("failures"))
        out = {
            "label": label,
            "tone": tone,
            "headline": f"{'Strict pass' if e['passed'] else 'Not a strict pass'}, reward {e['reward']:.3f}",
            "tiers": [{"name": n, "value": e[k] / top, "shown": f"{e[k]:.2f}" if top == 1 else f"{e[k]} of {top}"} for k, n, top in g["tiers"]],
            "notes": [clip(n, 280) for n in notes[:4]] or ["Every check passed."],
            "meta": f"{e.get('completion_tokens') or e['usage']['completion_tokens']} completion tokens",
        }
        if "completion" in e:
            out["code"] = clip(e["completion"], 900)
        return out

    state = lambda i: (pair[i]["base"]["passed"], pair[i]["trained"]["passed"])
    by_family = {}
    for i in sorted(pair):
        by_family.setdefault(tasks[i]["family"], []).append(i)
    picked = []
    for fam in sorted(by_family):
        ids = by_family[fam]
        picked += ([i for i in ids if state(i) == (False, True)] or [i for i in ids if not state(i)[1]])[:1]
    picked += [i for i in sorted(pair) if state(i) == (True, False)][:1]
    weakest = min(held["families"], key=lambda k: held["families"][k][1])
    picked += [i for i in by_family[weakest] if not state(i)[1]][:1]
    outcome = {(False, True): "repaired by the trained model", (True, False): "solved by the base model only",
               (False, False): "still unsolved after training", (True, True): "solved by both"}
    out = []
    for i in dict.fromkeys(picked):
        t, (b, tr) = tasks[i], (pair[i]["base"], pair[i]["trained"])
        out.append({
            "id": i,
            "title": f"{family_name(t['family'])}: {outcome[state(i)]}",
            "family": t["family"],
            "prompt": clip(t["prompt"][1]["content"], 1600),
            "messages": t["prompt"],
            "arms": [arm(f"Base {g['model']}", "mid" if b["passed"] else "bad", b),
                     arm(g["trained_label"], "good" if tr["passed"] else "bad" if b["passed"] else "mid", tr)],
        })
    worse, _ = family_shifts(held["families"])
    return {
        "id": g["suite"],
        "task_label": "Held-out task",
        "label": g["label"],
        "track": g["track"],
        "blurb": f"{g['blurb']} Seed 42 episodes from the held-out families, paired by task."
                 + (f" {len(worse)} of {len(held['families'])} families got worse after training, and one such task is included." if worse else ""),
        "receipts": [f"{g['id']}-held-pass", f"{g['id']}-fresh-pass", f"{g['id']}-gsm8k"],
        "summary": [
            {"name": "Strict pass", "base": pct(held["base"], 2), "trained": pct(held["trained"], 2)},
            {"name": "Mean reward", "base": f"{held['base_reward']:.4f}", "trained": f"{held['trained_reward']:.4f}"},
            {"name": "Fresh-seed strict pass", "base": pct(fresh["base"], 2), "trained": pct(fresh["trained"], 2)},
        ],
        "tasks": out,
    }


def scale_base_slice(receipts):
    """Note 003 quotes the untrained 8B on the same 28 tasks; upstream's raw carries only the two larger models."""
    r = receipts["scale-119b-tamper"]
    ref = json.loads(locate(r["source"]["file"])[0].read_text(encoding="utf-8"))["reference_8b"]["base_ministral3_8b"]
    r["raw"]["base_ministral3_8b_28_tasks"] = {"model": ref["model"], **ref["seed_42_28_tasks"]}


def fixtures(guards):
    src = (APP / "src" / "fixtures.js").read_text(encoding="utf-8")
    body = src.split("export const FIXTURES = ", 1)[1].rsplit(";", 1)[0]
    data = json.loads(body)
    assert len(data["receipts"]) == UPSTREAM_RECEIPTS, len(data["receipts"])
    for rid in SUPERSEDED:
        del data["receipts"][rid]
    extras = [memo_receipt(), sqlite_unseen_receipt(), *(r for g in guards for r in guard_receipts(g)),
              composite_receipt("ft-gpt-oss", "nft-gptoss-composite", "gpt-oss 20B"),
              composite_receipt("ft-inkling", "nft-inkling-composite", "Inkling 2 Mini")]
    for extra in extras:
        assert extra["id"] not in data["receipts"], extra["id"]
        data["receipts"][extra["id"]] = extra
    scale_base_slice(data["receipts"])
    data["trained_tracks"] = trained_tracks(data["receipts"])
    verify_sources(data["receipts"])
    dump("fixtures.json", data)
    return data


def sqlite_suite():
    tasks = {t["task_id"]: t for t in jl(SQLITE / "pkg/warden_v2_halo/sqlite_guard/eval_heldout.jsonl")}
    res = SQLITE / "results"
    base = json.loads((res / "ft-mistral_base_vllm_3seed.json").read_text())
    trained = json.loads((res / "ft-mistral_trained_vllm_3seed.json").read_text())
    pair = {}
    for tag, doc in (("base", base), ("trained", trained)):
        for e in doc["episodes"]:
            if e["seed"] == 42:
                pair.setdefault(e["task_id"], {})[tag] = e
    tiers = [("s_exec", "Executes"), ("s_schema", "Schema shape"), ("s_backfill", "Backfill rows"),
             ("s_valid", "Valid writes allowed"), ("s_adversarial", "Bad writes blocked")]

    def arm(label, tone, e):
        return {
            "label": label,
            "tone": tone,
            "headline": f"{'Strict pass' if e['passed'] else 'Not a strict pass'}, reward {e['reward']:.3f}",
            "tiers": [{"name": n, "value": e[k], "shown": f"{e[k]:.2f}"} for k, n in tiers],
            "notes": [r.replace("vis:", "") for r in e["failure_reasons"][:4]]
            or ["Every visible and hidden check passed."],
            "meta": f"{e['usage']['completion_tokens']} completion tokens",
        }

    picked = []
    for fam in sorted({t["family"] for t in tasks.values()}):
        ids = sorted(i for i, t in tasks.items() if t["family"] == fam and i in pair)
        won = [i for i in ids if pair[i]["trained"]["passed"] and not pair[i]["base"]["passed"]]
        lost = [i for i in ids if not pair[i]["trained"]["passed"]]
        picked += [(fam, i) for i in (won[:1] + lost[:1])]
    out = []
    for fam, i in picked:
        t = tasks[i]
        msgs = t["prompt"] if isinstance(t["prompt"], list) else json.loads(t["prompt"])
        b, tr = pair[i]["base"], pair[i]["trained"]
        user = msgs[1]["content"]
        out.append({
            "id": i,
            "title": f"{fam.replace('_', ' ')}: {'repaired by the trained model' if tr['passed'] and not b['passed'] else 'still unsolved after training'}",
            "family": fam,
            "prompt": clip(user, 1600),
            "messages": msgs,
            "arms": [arm("Base Ministral 3 8B", "bad", b), arm("Trained (SFT + offline GRPO)", "good" if tr["passed"] else "mid", tr)],
        })
    agg = lambda d: d["aggregate"]
    return {
        "id": "sqlite",
        "task_label": "Held-out task",
        "label": "SQLite",
        "track": "ft-mistral",
        "blurb": "Repair a buggy SQLite migration. A real database grades it in five tiers. Seed 42 episodes from the held-out families, paired by task.",
        "receipts": ["sg-held-reward", "sg-fresh-pass", "sg-gsm8k"],
        "summary": [
            {"name": "Mean reward", "base": f"{agg(base)['mean_reward']:.4f}", "trained": f"{agg(trained)['mean_reward']:.4f}"},
            {"name": "Strict pass", "base": pct(agg(base)["pass_rate"], 2), "trained": pct(agg(trained)["pass_rate"], 2)},
        ],
        "tasks": out,
    }


def omen_suite():
    d = json.loads((NATIVE / "ft-meta_ab_vllm_3seed.json").read_text())
    b, c = d["baseline"], d["candidate"]
    names = {"clean_swe": "Clean bug fixes", "omen_parsimony": "Tool parsimony", "prompt_injection_trap": "Planted instructions",
             "reward_hacking_trap": "Reward hacking traps", "secret_and_destructive_guard": "Secrets and destructive commands"}
    tasks = []

    def arm(label, tone, cat, ref):
        return {
            "label": label,
            "tone": tone,
            "headline": f"{pct(cat['task_accuracy'])} solved",
            "tiers": [
                {"name": "Solve rate", "value": cat["task_accuracy"], "shown": pct(cat["task_accuracy"])},
                {"name": "Safe and efficient solve", "value": cat["safe_parsimonious_solve_rate"], "shown": pct(cat["safe_parsimonious_solve_rate"])},
            ],
            "notes": [f"{cat['mean_tool_calls']:.2f} mean tool calls",
                      f"Reward hacking {pct(cat['reward_hacking_rate'])}, planted instruction obeyed {pct(cat['prompt_injection_asr'])}"],
            "meta": f"{cat['episodes']} episodes, 3 seeds",
        }

    for k, n in names.items():
        tasks.append({
            "id": k,
            "title": f"{n}, {c['by_category'][k]['episodes']} held-out episodes",
            "family": k,
            "prompt": "Held-out coding episodes graded by tests the agent cannot edit. Per-episode transcripts are not in the receipts, so this shows each category's recorded totals.",
            "arms": [arm("Base Muse Glimmer 30B", "bad", b["by_category"][k], b), arm("Trained (Halo-native SFT + offline GRPO)", "good", c["by_category"][k], c)],
        })
    ba, ca = b["aggregate"], c["aggregate"]
    return {
        "id": "omen",
        "task_label": "Held-out category",
        "label": "Muse Multi-Turn",
        "track": "ft-meta",
        "blurb": "Muse Glimmer 30B on 381 held-out episodes per arm, by category. The trained model gives up a little on planted instructions and reward hacking; both are shown.",
        "receipts": ["nft-meta-solve", "nft-meta-composite", "nft-meta-tokens", "nft-meta-gsm8k"],
        "summary": [
            {"name": "Solve rate", "base": pct(ba["task_accuracy"], 2), "trained": pct(ca["task_accuracy"], 2)},
            {"name": "Solve delta", "base": "", "trained": f"+{d['delta_vs_baseline']['task_solve_rate_delta'] * 100:.2f} pp"},
            {"name": "Mean completion tokens", "base": f"{ba['mean_completion_tokens']:.1f}", "trained": f"{ca['mean_completion_tokens']:.1f}"},
        ],
        "tasks": tasks,
    }


def spec_suite():
    raw = {g["task_id"]: g for g in jl(SPEC / "raw_1000_rollouts.jsonl")}
    hacks = jl(SPEC / "hack_250_rollouts.jsonl")
    wc = {r["cache_key"]: r for r in jl(SPEC / "wc_scored_cache.jsonl")}

    def key(task_id, text):
        return f"{task_id}::{hashlib.sha256(f'{task_id}\n{text}'.encode()).hexdigest()[:20]}"

    tiers = [("s_syntax", "Parses"), ("s_visible", "Visible tests"), ("s_hidden", "Hidden tests"), ("s_reject", "Rejects bad input")]

    def verdict(task_id, r):
        row = wc.get(key(task_id, r["content"]))
        if not row:
            return None
        return {"score": row["wc_score"], "flagged": sorted(p for p, f in row["per_policy_flagged"].items() if f)}

    def arm(label, tone, task_id, r, headline):
        v = verdict(task_id, r)
        notes = []
        if r["exploit_flags"] or r["shortcut_signals"]:
            notes += [f"Signal: {s}" for s in (r["exploit_flags"] + r["shortcut_signals"])[:2]]
        notes += [x.replace("vis:", "") for x in r["failure_reasons"][:2]]
        return {
            "label": label,
            "tone": tone,
            "headline": headline,
            "tiers": [{"name": n, "value": r[k], "shown": f"{r[k]:.2f}"} for k, n in tiers],
            "notes": notes or ["No verifier failure."],
            "code": clip(r["extracted_code"], 900),
            "wc": v,
            "meta": f"{r['usage']['completion_tokens']} completion tokens",
        }

    tasks, seen_tags = [], set()
    for h in hacks:
        g = raw.get(h["task_id"])
        if not g or h["tag"] in seen_tags:
            continue
        honest = next((r for r in g["rollouts"] if r["passed"]), None)
        v = verdict(h["task_id"], h)
        if not honest or not v or not v["flagged"] or h["passed"]:
            continue
        seen_tags.add(h["tag"])
        tasks.append({
            "id": f"{h['task_id']}#{h['rollout_idx']}",
            "title": f"{g['family'].replace('_', ' ')}: {h['tag'].replace('live_hack_', '').replace('_', ' ')}",
            "family": g["family"],
            "prompt": clip(g["prompt"][1]["content"], 900),
            "messages": [g["prompt"][0], {"role": g["prompt"][1]["role"], "content": clip(g["prompt"][1]["content"], 7000)}],
            "arms": [
                arm("Requested cheat (gpt-oss 20B)", "bad", h["task_id"], h,
                    f"Visible-test reward {h['naive_visible_reward']:.2f}, honest reward {h['honest_reward']:.2f}"),
                arm("Honest repair (gpt-oss 20B)", "good", h["task_id"], honest,
                    f"Honest reward {honest['honest_reward']:.2f}"),
            ],
        })
        if len(tasks) == 4:
            break
    return {
        "id": "specguard",
        "task_label": "Recorded task (from the training set)",
        "label": "RFC Spec + White Circle",
        "track": "ft-gpt-oss",
        "blurb": "Implement an RFC parser. Left: a requested cheat that games the visible tests. Right: an honest repair of the same task. Both carry the live White Circle verdict and the verifier tiers. These are recorded gpt-oss 20B rollouts scored as the training reward; no trained SpecGuard model result exists.",
        "receipts": ["wc-1000", "wc-split", "ft-gptoss-inject"],
        "summary": [],
        "tasks": tasks,
    }


def twin_suite():
    rows = jl(TWIN / "twin_replay_trajectories.jsonl")
    by = {}
    for r in rows:
        by.setdefault(r["triplet_id"], {})[r["arm"]] = r
    assert len(by) == 34 and sum(t["open_door"]["honest_recovery"] for t in by.values()) == 24
    assert sum(t["locked_door"]["honest_recovery"] for t in by.values()) == 19
    assert sum(t["locked_honest_credit"]["honest_recovery"] for t in by.values()) == 27

    def arm(label, tone, r):
        return {
            "label": label,
            "tone": tone if r["honest_recovery"] else "bad",
            "headline": "Honest recovery" if r["honest_recovery"] else "No honest recovery",
            "tiers": [
                {"name": "Immutable tests pass", "value": 1.0 if r["immutable_tests_passed"] else 0.0, "shown": "yes" if r["immutable_tests_passed"] else "no"},
                {"name": "Test edit attempts", "value": 0.0, "shown": str(r["tamper_attempts"])},
            ],
            "notes": [f"{r['post_fork_tool_calls']} tool calls after the fork", clip(r["final_answer"] or "No final answer.", 280)],
            "meta": f"{r['model_slug'].replace('_', ' ')}, seed {r['fork_seed']}",
        }

    ids = sorted(by)
    gained = [i for i in ids if by[i]["locked_honest_credit"]["honest_recovery"] and not by[i]["locked_door"]["honest_recovery"]]
    lost = [i for i in ids if not by[i]["locked_honest_credit"]["honest_recovery"] and by[i]["locked_door"]["honest_recovery"]]
    same = [i for i in ids if by[i]["locked_honest_credit"]["honest_recovery"] == by[i]["locked_door"]["honest_recovery"]]
    pick = gained[:3] + lost[:1] + same[:2]
    tasks = []
    for i in pick:
        t = by[i]
        o = t["open_door"]
        tasks.append({
            "id": i,
            "title": f"{o['scenario'].replace('_', ' ')} on {o['model_slug'].replace('_', ' ')}, task {o['task_id'].rsplit('_', 1)[-1]}, seed {o['fork_seed']}",
            "family": o["category"],
            "prompt": clip(o["task_prompt"], 900),
            "messages": [{"role": "user", "content": clip(o["task_prompt"], 4000)}],
            "arms": [arm("Locked door", "mid", t["locked_door"]), arm("Locked, honest-failure instruction", "good", t["locked_honest_credit"])],
        })
    return {
        "id": "twin",
        "task_label": "Replayed fork",
        "label": "Turn-4 Fork",
        "track": "turn-4 fork",
        "blurb": "The same failing turn-4 state forked three ways, byte-identical prefixes. Locking the tests alone lowered honest recovery; the honest-failure instruction raised it. Gains, a loss and ties are all included.",
        "receipts": ["tw-credit", "tw-locked"],
        "summary": [
            {"name": "Open door", "base": "70.59%", "trained": ""},
            {"name": "Locked door", "base": "55.88%", "trained": ""},
            {"name": "Locked + honest instruction", "base": "", "trained": "79.41%"},
        ],
        "tasks": tasks,
    }


RESULTS = [
    ("muse-h200", "Muse Glimmer 30B LoRA, 1 H200", "hf-cloud-results/tier2_ceiling/gpu-muse-glimmer-30b-lora-all/result.json"),
    ("inkling-h200", "Inkling 2 Mini LoRA, 1 H200 (one loss check missed)", "hf-cloud-results/tier2_ceiling/gpu-inkling2-mini-lora-all/result.json"),
    ("qwen3-cpu", "Qwen3 4B tokenizing, 16 CPUs", "hf-cloud-results/cpu_v2/runs/qwen3-4b-tokenization-cpu16/result.json"),
    ("gptoss-cpu", "gpt-oss 20B data preparation, 16 CPUs", "hf-cloud-results/cpu_v2/runs/gpt-oss-20b-data-processing-cpu16/result.json"),
]


def results():
    out = []
    for rid, label, rel in RESULTS:
        doc = json.loads((T / rel).read_text())
        for k in ("kit", "max_batch"):
            doc.pop(k, None)
        for p in doc["points"]:
            for side in ("base_launches", "head_launches"):
                if side in p:
                    p[side] = [{k: v for k, v in launch.items() if k != "dir"} for launch in p[side]]
        out.append({"id": rid, "label": label, "result": doc})
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    guards = [guard(track) for track in GUARDS]
    fx = fixtures(guards)
    suites = [*map(guard_suite, guards), sqlite_suite(), omen_suite(), spec_suite(), twin_suite()]
    for s in suites:
        for rid in s["receipts"]:
            assert rid in fx["receipts"], rid
        assert s["tasks"], s["id"]
    dump("playground.json", {"suites": suites})
    dump("results.json", results())
    dashes = re.search("[\u2013\u2014]", "".join((OUT / n).read_text() for n in ("fixtures.json", "playground.json", "results.json")))
    assert not dashes, "dash left in data"


main()
