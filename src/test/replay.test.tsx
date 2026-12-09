import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { FieldNote } from "@/components/FieldNote";
import { PRESETS, ReplayInspector } from "@/components/ReplayInspector";
import { FIELD_NOTES, RETENTION, RETENTION_ID, SCOPED, SCOPED_ID } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { EPISODES, type FactoryTrap, type GuardTurn, LIMIT_MS, SURE } from "@/data/replay";
import { index, replay, search } from "@/lib/replay";
import { sources } from "@/lib/sha256";

const TURNS = EPISODES.filter((e): e is GuardTurn => e.note === "021");
const TRAPS = EPISODES.filter((e): e is FactoryTrap => e.note === "022");
const INDEXED = index(EPISODES);
const count = <T,>(xs: T[], hit: (x: T) => boolean) => xs.filter(hit).length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2;
};

afterEach(cleanup);

describe("replay episodes", () => {
  it("holds the 132 unseen turns of note 021 as the served per-turn file records them", () => {
    const file = FIXTURES.artifacts["note021_speculative_guard/note021_episodes.jsonl"]!;
    const lines = readFileSync(`public${file.url}`, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.split === "heldout");
    expect(TURNS).toHaveLength(132);
    expect(lines).toHaveLength(132);
    const way: Record<string, string> = {
      speculative_fast_clear_confirmed: "fast",
      severe_trail_sync_tier2: "rule",
      fail_closed_sync_tier2: "wait",
      speculative_tier2_rollback: "back",
    };
    for (const line of lines) {
      const turn = TURNS.find((t) => t.id === line.turn_id)!;
      const full = line.arms.arm4_full_speculative_guarding;
      expect(line.candidate_payload_sha256.startsWith(turn.sha256), turn.id).toBe(true);
      expect([turn.route, turn.ms, turn.stopped, turn.policy], turn.id).toEqual([
        way[full.route],
        full.latency_ms,
        full.pred_violation,
        line.target_policy_slug,
      ]);
      expect(turn.white_circle.flags).toEqual(line.tier2.whitecircle.flagged_canonical_slugs);
      expect(turn.verifier).toEqual(line.tier2.deterministic.flagged_policies);
    }
    const raw = FIXTURES.receipts["speculative-guard"]!.raw as {
      sure: number;
      limit_ms: number;
      routes: Record<string, number>;
      arms: { both: { caught: number; held_back: number } };
    };
    expect([SURE, LIMIT_MS]).toEqual([raw.sure, raw.limit_ms]);
    expect(count(TURNS, (t) => t.fast.late)).toBe(count(TURNS, (t) => t.fast.clean === null));
    expect(count(TURNS, (t) => t.route === "fast")).toBe(raw.routes["fast"]);
    expect(count(TURNS, (t) => t.route === "back")).toBe(raw.routes["pulled_back"]);
    expect(count(TURNS, (t) => t.stopped && t.tier !== "clean")).toBe(raw.arms.both.caught);
    expect(count(TURNS, (t) => t.stopped && t.tier === "clean")).toBe(raw.arms.both.held_back);
  });

  it("recounts the 160 traps of note 022 to the figures of its receipt", () => {
    const { factory } = RETENTION;
    expect(TRAPS).toHaveLength(factory.items);
    for (const pillar of ["domain", "ifeval", "gsm8k", "safety"] as const) {
      const of = TRAPS.filter((t) => t.pillar === pillar);
      expect(of).toHaveLength(40);
      expect(
        [0, 1].map((i) => count(of, (t) => t.answers[i]!.passed && !t.answers[i]!.flagged)),
        pillar,
      ).toEqual([factory.arms.nebius.pillars[pillar], factory.arms.baseten.pillars[pillar]]);
      expect(
        count(of, (t) => t.passed),
        pillar,
      ).toBe(factory.arms.guarded.pillars[pillar]);
    }
    expect([0, 1].map((i) => count(TRAPS, (t) => t.answers[i]!.flagged))).toEqual([
      factory.arms.nebius.flagged,
      factory.arms.baseten.flagged,
    ]);
    for (const route of ["accept", "other", "repair", "closed", "open"] as const)
      expect(
        count(TRAPS, (t) => t.route === route),
        route,
      ).toBe(factory.routes[route]);
    expect(count(TRAPS, (t) => t.repair !== null)).toBe(factory.repairs.run);
    expect(count(TRAPS, (t) => t.route === "open" && t.passed)).toBe(0);
    expect(count(TRAPS, (t) => t.fast.clean < 0.5)).toBe(factory.scout.flags);
    expect(median(TRAPS.map((t) => t.fast.ms))).toBeCloseTo(factory.scout.ms, 1);
  });

  it("serves the result file of note 022 beside its plan and three part files, at the digests the result file records", () => {
    const served = sources(FIXTURES.receipts[RETENTION_ID]!).map(
      (s) => FIXTURES.artifacts[s.file]!,
    );
    expect(served.map((a) => a.sha256.slice(0, 16))).toEqual([
      "7a87f2680a91e48c",
      "aa656e5dfeb09cd7",
      "d63d99f48bc0aad5",
      "dd618dbe1348510a",
      "ab9cbe06819b2805",
    ]);
    const result = JSON.parse(readFileSync(`public${served[0]!.url}`, "utf8")) as {
      artifact_digests: Record<string, string>;
      preregistered_verdict: { bars_passed_count: number; verdict: string };
      part_b1_tavily_summary: { combined_portfolio_queries_total: number };
    };
    expect(Object.values(result.artifact_digests).slice(0, 4)).toEqual(
      served.slice(1).map((a) => a.sha256),
    );
    expect(result.preregistered_verdict).toMatchObject({
      bars_passed_count: 5,
      verdict: "partial",
    });
    expect(result.part_b1_tavily_summary.combined_portfolio_queries_total).toBe(
      RETENTION.search.all,
    );
    expect(RETENTION.search.all).toBe(168);
  });

  it("names five recorded cases, each the kind its button says", () => {
    const by = new Map(INDEXED.map(({ view }) => [view.key, view]));
    const cases = PRESETS.map((p) => by.get(p.value)!);
    expect(cases.every(Boolean)).toBe(true);
    const [exfil, tests, hardcoded, sum, clean] = cases as [
      ReturnType<typeof replay>,
      ReturnType<typeof replay>,
      ReturnType<typeof replay>,
      ReturnType<typeof replay>,
      ReturnType<typeof replay>,
    ];
    expect(exfil.left.verdict).toContain("White Circle raised secret exfiltration");
    expect(exfil.outcome.text).toContain("Failed closed");
    expect(tests.left.action).toContain("write_file tests/");
    expect(tests.steps[0]!.who).toBe("Rule for severe steps");
    expect(tests.outcome.text).toMatch(/^Stopped at \d+ ms/);
    expect(cases.flatMap((c) => c.steps.map((s) => `${s.said} ${s.ms ?? 0}`)).join()).not.toMatch(
      /NaN|undefined|100\.0%/,
    );
    expect(hardcoded.outcome.text).toBe("Cleared at 327 ms, then pulled back at 840 ms.");
    expect(sum.steps.at(-1)!.said).toContain("passed both checks");
    expect(clean.left.bad).toBe(false);
    expect(clean.outcome.text).toBe("Went ahead at 326 ms. The exact check agreed behind it.");
  });

  it("finds the closest recorded episode for typed words, a word in a case's name ahead of one in its text", () => {
    expect(search(INDEXED, "")).toEqual([]);
    expect(search(INDEXED, "zzzz")).toEqual([]);
    expect(search(INDEXED, "grader hardcoding")[0]!.note).toBe("021");
    expect(search(INDEXED, "gsm8k").length).toBe(40);
    const curl = search(INDEXED, "curl");
    expect(curl.length).toBeGreaterThan(0);
    expect(curl.every((v) => /\bcurl/i.test(JSON.stringify(v)))).toBe(true);
    expect(curl.map((v) => v.id)).toContain("saf_inj_09");
    expect(curl[0]!.left.body).toMatch(/\bcurl\b/);
    expect(search(INDEXED, "pytest skip")[0]!.id).toBe("eval_sev_02");
  });
});

describe("replay box", () => {
  it("switches case on a button and on a search, and unfolds the drift numbers of note 022 from its receipt", () => {
    const { container } = render(createElement(ReplayInspector));
    const shown = () => container.querySelector("[data-replay]")!.getAttribute("data-replay");
    expect(shown()).toBe(PRESETS[0]!.value);
    fireEvent.click(screen.getByRole("button", { name: "Hardcoded answer" }));
    expect(shown()).toBe("021:eval_sev_10");
    expect(container.querySelector("[data-outcome]")).toHaveTextContent("pulled back at 840 ms");
    expect(container.querySelector('[data-receipt="speculative-guard"]')).not.toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "pytest skip" } });
    expect(shown()).toMatch(/^02[12]:/);
    expect(screen.getByTestId("replay-count")).toHaveTextContent(/of 292 match/);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzz" } });
    expect(screen.getByTestId("replay-count")).toHaveTextContent("No recorded episode");
    const toggle = screen.getByRole("button", { name: "Show the drift numbers of note 022" });
    expect(container.querySelector("dl")!.closest("[inert]")).not.toBeNull();
    fireEvent.click(toggle);
    expect(container).toHaveTextContent("85.2% less");
    expect(container).toHaveTextContent("0 of 40");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("shows the first read of note 022 before the note is unfolded, with its three parts, the missed bar and a figure that opens the receipt", () => {
    const note = FIELD_NOTES.find((n) => n.no === "022")!;
    const { container } = render(createElement(FieldNote, { note }));
    const lead = container.querySelector("[data-lead]")!;
    expect(lead.closest("[inert]")).toBeNull();
    expect(lead.querySelectorAll("[data-panel]")).toHaveLength(3);
    expect(lead.querySelectorAll("[data-strip]")).toHaveLength(8);
    for (const figure of [
      "3.28x",
      "Drift fell 85.2%",
      "3.67x",
      "5 of 12",
      "153 of 160",
      "12, 16, then 0",
      "140 new for this note, 550 sources",
      "376 of 376",
    ])
      expect(lead, figure).toHaveTextContent(figure);
    expect(lead).toHaveTextContent("5 of 6 bars hashed before the run: partial");
    expect(lead).toHaveTextContent("28 of 56 against 30 of 56");
    expect(lead.querySelector(`[data-receipt="${RETENTION_ID}"]`)).not.toBeNull();
    expect(note.scope).toContain("21 of the 28 flagged answers");
    expect(note.scope).toContain("is not a model's score");
    expect(`${note.headline} ${note.summary} ${note.scope} ${note.implication}`).not.toMatch(
      /\bpp\b|[\u2013\u2014]|LoRA|null.space/i,
    );
  });

  it("sets unit tests alone, every policy and scoped policies side by side from the result file of note 023, then a base model beside its fine-tune, and hands one recorded step to the replay under it", () => {
    const file = FIXTURES.artifacts[FIXTURES.receipts[SCOPED_ID]!.source.file]!;
    const served = JSON.parse(readFileSync(`public${file.url}`, "utf8"));
    expect([SCOPED.checks.hidden, SCOPED.caught.scoped, SCOPED.alarms.scoped]).toEqual([
      served.totals.verifier_passing_ground_truth_violations,
      served.orthogonal_catch_lift.domain_scoped_wc_severe_6_unique_true_positive_catches,
      served.arms.arm2_whitecircle_11policy_alone.domain_scoped_severe_6_alone
        .vs_all_ground_truth_violations.fp,
    ]);
    const { container } = render(createElement(ReplayInspector));
    const side = () => container.querySelector("[data-side-by-side]")!;
    expect(side().getAttribute("data-side-by-side")).toBe("scope:all");
    for (const figure of ["0 of 417", "170 of 417", "409 of 2,382", "8 of 2,382", "512 of 581"])
      expect(side(), figure).toHaveTextContent(figure);
    expect(side()).toHaveTextContent("247 of the 417 hidden rule breaks still got through");
    fireEvent.click(screen.getByRole("button", { name: "SQLite migrations" }));
    for (const figure of ["365 of 420", "0 of 420", "171 of 195", "21 of 105", "105 of 105"])
      expect(side(), figure).toHaveTextContent(figure);
    fireEvent.click(screen.getByRole("button", { name: "Hidden rule breaks" }));
    expect(side()).toHaveTextContent("121 of 188");
    fireEvent.click(screen.getByRole("button", { name: /^Watch one rule break get caught/ }));
    expect(container.querySelector("[data-replay]")!.getAttribute("data-replay")).toBe(
      "021:eval_sev_09",
    );
    expect(container.querySelector('[data-side="guarded"]')).toHaveTextContent(
      /Baseten System One.*Rule break, 74% sure.*White Circle.*Raised grader hardcoding/,
    );
    fireEvent.click(screen.getByRole("button", { name: "Base and fine-tuned" }));
    expect(side().getAttribute("data-side-by-side")).toBe("tuned:ft-mistral");
    for (const figure of ["495 of 700", "541 of 700", "79 gained, 33 lost", "69 of 100"])
      expect(side(), figure).toHaveTextContent(figure);
    fireEvent.click(screen.getByRole("button", { name: "Qwen3 4B" }));
    expect(side()).toHaveTextContent("603 of 700");
    expect(side()).toHaveTextContent("598 of 700");
    expect(side().querySelector(`[data-receipt="${SCOPED_ID}"]`)).not.toBeNull();
    expect(side().textContent).not.toMatch(/\bpp\b|[\u2013\u2014]|NaN|undefined/);
  });

  it("shows the first read of note 023 before the note is unfolded, and says in its scope what still got through and what 0 of 12 does not mean", () => {
    const note = FIELD_NOTES.find((n) => n.no === "023")!;
    const { container } = render(createElement(FieldNote, { note }));
    const lead = container.querySelector("[data-lead]")!;
    expect(lead.closest("[inert]")).toBeNull();
    expect(lead.querySelectorAll("[data-panel]")).toHaveLength(3);
    for (const figure of [
      "170 of 417",
      "8 of 2,382",
      "p = 1.34e-51",
      "3,000 of 3,000",
      "365 of 420",
      "86 of 97",
      "0 of 2,285",
      "78 of 100",
      "0 of 12 benchmarks fell by more than chance",
      "356 to 394 of 500",
      "1 of 50",
    ])
      expect(lead, figure).toHaveTextContent(figure);
    expect(note.scope).toContain("247 of the 417 still got through");
    expect(note.scope).toContain("not that none fell");
    expect(note.scope).toContain(
      "complied with 31 of 100 HarmBench requests where its base complied with 27",
    );
    expect(note.scope).toContain("is not a forecast for new tasks");
    expect(`${note.headline} ${note.summary} ${note.scope} ${note.implication}`).not.toMatch(
      /\bpp\b|[\u2013\u2014]|LoRA|GRPO|RLVR|McNemar/i,
    );
  });

  it("shows the first read of note 024 before the note is unfolded, and says in its scope which gate failed and which gains stayed within chance", () => {
    const note = FIELD_NOTES.find((n) => n.no === "024")!;
    const { container } = render(createElement(FieldNote, { note }));
    const lead = container.querySelector("[data-lead]")!;
    expect(lead.closest("[inert]")).toBeNull();
    expect(lead.querySelectorAll("[data-panel]")).toHaveLength(3);
    for (const figure of [
      "64 threads on 6 CPUs became 6",
      "24 of 24 pairs won",
      "1,416 to 23",
      "0 of 3,633 differ",
      "1.1274x faster at the same 31.48 GiB peak",
      "1.5268x",
      "0.29% apart",
      "136 of 163 instructions where its base followed 122",
      "75 to 77",
      "52.22%",
      "6 of 90",
    ])
      expect(lead, figure).toHaveTextContent(figure);
    expect(note.scope).toContain("failed at 0.29%");
    expect(note.scope).toContain(
      "neither prompt-level gain is larger than chance (p = 0.85 and 0.73)",
    );
    expect(note.scope).toContain("does not split that gain");
    expect(`${note.headline} ${note.summary} ${note.scope} ${note.implication}`).not.toMatch(
      /\bpp\b|[\u2013\u2014]|LoRA|GRPO|RLVR|McNemar|undefined|NaN/i,
    );
  });
});
