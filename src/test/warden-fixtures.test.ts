import { describe, expect, it } from "vitest";
import { FIXTURES } from "@/data/fixtures";

describe("Warden on Halo fixtures", () => {
  it("resolves every referenced receipt id in FIXTURES.receipts", () => {
    const ids = new Set<string>();
    for (const row of FIXTURES.race) ids.add(row.receipt_id);
    for (const tab of FIXTURES.agent_replays) ids.add(tab.receipt_id);
    for (const row of FIXTURES.cloud_cpu) ids.add(row.receipt_id);
    for (const card of FIXTURES.cloud_cards) ids.add(card.receipt_id);
    for (const row of FIXTURES.hastega) ids.add(row.receipt_id);
    for (const seqs of Object.values(FIXTURES.osmose)) {
      for (const entry of Object.values(seqs)) ids.add(entry.receipt_id);
    }
    for (const platform of FIXTURES.platforms) ids.add(platform.receipt_id);

    for (const id of ids) {
      expect(FIXTURES.receipts[id], `missing receipt ${id}`).toBeDefined();
    }
  });

  it("ensures patched lanes run faster in less memory for every race family", () => {
    expect(FIXTURES.race.length).toBeGreaterThanOrEqual(4);
    for (const row of FIXTURES.race) {
      expect(row.base_ms / row.opt_ms).toBeGreaterThan(1);
      expect(row.opt_gb).toBeLessThan(row.base_gb);
    }
  });

  it("includes exact requested counts for cloud_cpu, hastega, replays, and platforms", () => {
    expect(FIXTURES.cloud_cpu).toHaveLength(7);
    expect(FIXTURES.hastega).toHaveLength(6);
    expect(FIXTURES.agent_replays).toHaveLength(3);
    expect(FIXTURES.platforms.map((p) => p.name)).toEqual([
      "Hugging Face Jobs and Buckets",
      "Baseten",
      "White Circle",
      "Nebius",
      "OpenRouter",
      "Firecrawl",
      "Lovable",
    ]);
  });

  it("contains zero em-dashes or en-dashes in any fixture data", () => {
    const serialized = JSON.stringify(FIXTURES);
    expect(serialized).not.toMatch(/[\u2013\u2014]/);
  });
});