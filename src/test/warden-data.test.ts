import { describe, expect, it } from "vitest";
import * as cards from "@/data/cards";
import { EPISODES } from "@/data/episodes";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { SUITES } from "@/data/playground";
import { SAMPLE_RESULTS } from "@/data/results";
import { SCENARIOS } from "@/data/scenarios";

const DASH = /[\u2013\u2014]/;

describe("bundled receipts", () => {
  it("carries all 182 verified receipts with a sha256 each", () => {
    expect(RECEIPT_COUNT).toBe(182);
    for (const r of Object.values(FIXTURES.receipts)) {
      expect(r.source.sha256).toMatch(/^[0-9a-f]{16}$/);
    }
  });

  it("resolves every receipt id the page references", () => {
    const ids = new Set<string>();
    for (const r of FIXTURES.race)
      [r.speed, r.mem, ...r.extras.map((e) => e[0])].forEach((i) => ids.add(i));
    for (const r of FIXTURES.cloud_cpu.table) [r.dp, r.tok].forEach((i) => ids.add(i));
    ids.add(FIXTURES.cloud_cpu.geo.dp).add(FIXTURES.cloud_cpu.geo.tok).add(FIXTURES.hastega.launch);
    for (const r of FIXTURES.hastega.table) [r.epyc, r.second].forEach((i) => i && ids.add(i));
    for (const d of FIXTURES.osmose.devices) d.lengths.forEach((l) => ids.add(l.receipt));
    const lists = [
      cards.OSMOSE,
      [cards.OSMOSE_7B],
      cards.SIMD,
      cards.GPU,
      cards.AGENTS,
      cards.NATIVE,
      cards.LAB,
      cards.VERIFIERS,
    ];
    lists.push(
      cards.REPLAY,
      cards.GUARD96,
      cards.MUSE_STACK,
      cards.SCALE,
      cards.GUARD,
      cards.PARTNER_RUNS,
    );
    for (const card of lists.flat()) card[3].forEach((f) => ids.add(f[0]));
    for (const [, , figs] of cards.BASETEN) figs.forEach((f) => ids.add(f[0]));
    for (const e of EPISODES) e.evidence.forEach((x) => ids.add(x[0]));
    for (const s of SUITES) s.receipts.forEach((i) => ids.add(i));
    ["stacked-all-7", "wc-smoke", "qwen3-trained-episode", "mhc-base", "mhc-trained"].forEach((i) =>
      ids.add(i),
    );

    for (const id of ids) expect(FIXTURES.receipts[id], `missing receipt ${id}`).toBeDefined();
  });

  it("keeps the headline results the entry claims", () => {
    const r = FIXTURES.receipts;
    expect(r["hast-qwen3"]?.figure).toBe("99.3×");
    expect(r["hast-v3-lib"]?.source.sha256.startsWith("b13210ca")).toBe(true);
    expect(r["sg-held-reward"]?.figure).toBe("+40.41 pts");
    expect(r["sg-fresh-pass"]?.caveat).toContain("+36.67 points");
    expect(r["tw-credit"]?.figure).toBe("79.41%");
    expect(r["fx-solve"]?.figure).toBe("37 of 45");
    expect(r["fx-tokens"]?.figure).toBe("10,011 tokens");
    expect(r["osm-7b-128k"]?.patched).toContain("98.24%");
  });

  it("races every family faster in less memory", () => {
    expect(FIXTURES.race).toHaveLength(7);
    for (const row of FIXTURES.race) {
      expect(row.base_ms / row.opt_ms).toBeGreaterThan(1);
      expect(row.opt_mem).toBeLessThan(row.base_mem);
    }
  });
});

describe("playground", () => {
  it("has the four suites, each with real tasks and two arms", () => {
    expect(SUITES.map((s) => s.id)).toEqual(["sqlite", "omen", "specguard", "twin"]);
    for (const s of SUITES) {
      expect(s.tasks.length).toBeGreaterThan(0);
      for (const t of s.tasks) expect(t.arms).toHaveLength(2);
    }
  });

  it("shows the held-out gain the receipts report", () => {
    const omen = SUITES.find((s) => s.id === "omen");
    expect(omen?.summary.find((x) => x.name === "Solve delta")?.trained).toBe("+31.76 pp");
  });
});

describe("text hygiene", () => {
  it("has no em or en dashes anywhere in the bundled data", () => {
    const text = JSON.stringify([FIXTURES, SUITES, SAMPLE_RESULTS, SCENARIOS, EPISODES, cards]);
    expect(text).not.toMatch(DASH);
  });
});
