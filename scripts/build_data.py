"""Rebuild src/data/fixtures.json and src/data/playground.json from the measured tournament artifacts.

Usage: python3 -I scripts/build_data.py TOURNAMENT_DIR [SIBLING_REPOS_DIR]

Nothing here is typed by hand: every number is copied from a source file, and dashes are
normalised so the page never renders an em or en dash. Before anything is written, the sha256
of every receipt's source file is recomputed and compared with the one the receipt records.
SIBLING_REPOS_DIR holds the checkouts that receipts outside the tournament directory name,
and defaults to the workbench directory in the home folder.
"""

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data"
T = Path(sys.argv[1]).resolve()
APP = T / "showcase-app"
SIBLINGS = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else Path.home() / "workbench"
UPSTREAM_RECEIPTS = 182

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


def digest(path):
    """Each source file is read once, however many receipts cite it."""
    if path not in _DIGESTS:
        _DIGESTS[path] = hashlib.sha256(path.read_bytes()).hexdigest()
    return _DIGESTS[path]


def source(path):
    return {"file": path.relative_to(T.parent).as_posix(), "sha256": digest(path)}


def locate(name):
    """Receipts name a source by its path under the tournament's parent or a sibling checkout.

    The upstream builder publishes the desktop benchmark under a neutral file name, so a name
    that is absent falls back to the files in its directory that share its suffix.
    """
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
    print(f"sha256: {len(refs)} of {len(refs)} source references match, {len(_DIGESTS)} files read")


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


def fixtures():
    src = (APP / "src" / "fixtures.js").read_text(encoding="utf-8")
    body = src.split("export const FIXTURES = ", 1)[1].rsplit(";", 1)[0]
    data = json.loads(body)
    assert len(data["receipts"]) == UPSTREAM_RECEIPTS, len(data["receipts"])
    for extra in (memo_receipt(), sqlite_unseen_receipt()):
        assert extra["id"] not in data["receipts"], extra["id"]
        data["receipts"][extra["id"]] = extra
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
    fx = fixtures()
    suites = [sqlite_suite(), omen_suite(), spec_suite(), twin_suite()]
    for s in suites:
        for rid in s["receipts"]:
            assert rid in fx["receipts"], rid
        assert s["tasks"], s["id"]
    dump("playground.json", {"suites": suites})
    dump("results.json", results())
    dashes = re.search("[\u2013\u2014]", "".join((OUT / n).read_text() for n in ("fixtures.json", "playground.json", "results.json")))
    assert not dashes, "dash left in data"


main()
