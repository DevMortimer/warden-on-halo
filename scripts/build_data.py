"""Rebuild src/data/fixtures.json and src/data/playground.json from the measured tournament artifacts.

Usage: python3 -I scripts/build_data.py TOURNAMENT_DIR

Nothing here is typed by hand: every number is copied from a source file, and dashes are
normalised so the page never renders an em or en dash.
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


def fixtures():
    src = (APP / "src" / "fixtures.js").read_text(encoding="utf-8")
    body = src.split("export const FIXTURES = ", 1)[1].rsplit(";", 1)[0]
    data = json.loads(body)
    assert len(data["receipts"]) == 182, len(data["receipts"])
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
        "label": "SQLite-Guard",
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
        "label": "Warden-Omen v2",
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
        "label": "SpecGuard",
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
        "label": "Twin Replay",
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
