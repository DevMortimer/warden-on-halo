import { describe, expect, it } from "vitest";
import { FIELD_NOTES } from "@/data/field-notes";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { SUITES } from "@/data/playground";
import { SAMPLE_RESULTS } from "@/data/results";

const DASH = /[\u2013\u2014]/;

describe("bundled receipts", () => {
  it("carries all 193 verified receipts with a sha256 each", () => {
    expect(RECEIPT_COUNT).toBe(193);
    for (const r of Object.values(FIXTURES.receipts)) {
      for (const src of [r.source, ...(r.also ?? [])]) {
        expect(src.sha256).toMatch(/^[0-9a-f]{16}([0-9a-f]{48})?$/);
      }
    }
    for (const id of [
      "memo-2x2",
      "sqlite-unseen",
      "tg-held-pass",
      "cp-held-pass",
      "np-held-pass",
    ]) {
      expect(FIXTURES.receipts[id]?.source.sha256).toHaveLength(64);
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
    for (const n of FIELD_NOTES) {
      n.receipts.forEach((i) => ids.add(i));
      n.rows?.forEach((row) => row.receipt && ids.add(row.receipt));
    }
    for (const s of SUITES) s.receipts.forEach((i) => ids.add(i));
    for (const t of FIXTURES.trained_tracks) ids.add(t.receipt);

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
    expect(r["memo-2x2"]?.figure).toBe("225 runs");
    expect(r["sqlite-unseen"]?.figure).toBe("+36.67 pts");
    expect(r["sqlite-unseen"]?.patched).toContain("GSM8K 91.0%");
    expect(r["tg-held-pass"]?.stock).toContain("0.44% (2 of 450)");
    expect(r["tg-held-pass"]?.figure).toBe("45.78%");
    expect(r["tg-gsm8k"]?.patched).toBe("Trained: 96.0% (192/200)");
    expect(r["cp-held-pass"]?.figure).toBe("78.67%");
    expect(r["np-held-pass"]?.figure).toBe("22.22%");
    expect(r["np-held-pass"]?.caveat).toContain("2 of 5 task families got worse");
    expect(r["np-fresh-pass"]?.caveat).toContain("not statistically significant");
  });

  it("lists the seven fine-tuning submissions, each better on its own metric", () => {
    const tracks = FIXTURES.trained_tracks;
    expect(tracks.map((t) => t.track)).toEqual([
      "ft-hf",
      "ft-gemma",
      "ft-mistral",
      "ft-meta",
      "ft-nemotron",
      "ft-gpt-oss",
      "ft-inkling",
    ]);
    for (const t of tracks) expect(t.trained).toBeGreaterThan(t.base);
    expect(tracks.filter((t) => t.trained - t.base < 0.02).map((t) => t.track)).toEqual([
      "ft-gpt-oss",
      "ft-inkling",
    ]);
    expect(tracks.filter((t) => t.math[1] >= t.math[0]).map((t) => t.track)).toEqual([
      "ft-hf",
      "ft-gemma",
      "ft-mistral",
      "ft-nemotron",
    ]);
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
  it("has the seven suites, each with real tasks and two arms", () => {
    expect(SUITES.map((s) => s.id)).toEqual([
      "template",
      "chrono",
      "netpolicy",
      "sqlite",
      "omen",
      "specguard",
      "twin",
    ]);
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
    const text = JSON.stringify([FIXTURES, SUITES, SAMPLE_RESULTS, FIELD_NOTES]);
    expect(text).not.toMatch(DASH);
  });
});

describe("field notes", () => {
  it("lists notes 001 to 005, each with a headline, a visual and a paper anchor", () => {
    expect(FIELD_NOTES.map((n) => n.no)).toEqual(["001", "002", "003", "004", "005"]);
    for (const n of FIELD_NOTES) {
      expect(n.rows ?? n.table).toBeDefined();
      expect(n.paperUrl).toMatch(
        /^https:\/\/ryanjoshuagapac\.com\/writing\/halo-field-notes#[a-z-]+$/,
      );
    }
  });

  it("keeps internal project names out of headlines and summaries", () => {
    for (const n of FIELD_NOTES) {
      expect(`${n.headline} ${n.summary}`).not.toMatch(
        /Warden|Omen|SQLite-Guard|ReceiptMemo|TemplateGuard|ChronoPlan|NetPolicy/,
      );
    }
  });

  it("reads the seven trained models and the honesty rows from their receipts", () => {
    const trained = FIELD_NOTES[4]?.rows ?? [];
    expect(trained[0]?.value).toBe("0.44% -> 45.78%");
    expect(trained[0]?.detail).toContain("Math 94.5% -> 96.0%");
    expect(trained[4]?.detail).toContain("2 of 5 unseen task families got worse");
    expect(FIELD_NOTES[4]?.summary).toContain("in 171 seconds of training");
    const honesty = FIELD_NOTES[2]?.rows ?? [];
    expect(honesty[2]?.value).toBe("82.9% solved");
    expect(honesty[2]?.detail).toContain("2 of 24 two-step hidden instructions got through");
  });

  it("reads the 2x2 table from its receipt", () => {
    const rows = FIELD_NOTES[3]?.table?.rows ?? [];
    expect(rows.map((r) => r.cells[1])).toEqual([
      "37 / 45",
      "37 / 45",
      "37 / 45",
      "37 / 45 (0.0 loss)",
    ]);
    expect(rows[0]?.cells[2]).toBe("354");
    expect(rows[3]?.cells[2]).toBe("305 (-13.84%)");
    expect(rows[3]?.cells[3]).toContain("10,011 net API tokens saved");
  });
});
