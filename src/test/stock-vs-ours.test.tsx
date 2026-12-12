import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StockVsOurs } from "@/components/StockVsOurs";
import { FIXTURES } from "@/data/fixtures";
import { MATCHUPS } from "@/data/stock-vs-ours";
import { bundledSource } from "@/lib/sha256";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = (id: string) => {
  const found = document.querySelector<HTMLElement>(`[data-matchup="${id}"]`);
  if (!found) throw new Error(`no row ${id}`);
  return found;
};

describe("stock against ours", () => {
  it("reads four rows from their receipts, each with a file to hash", () => {
    interface BenchRaw {
      verdict: { gain: number | null; preview_raw_gain?: number };
      points: { base_rate: number }[];
    }
    // One repeat per side, which speed tracks allow, records no verdict gain, only its own.
    const gainOf = (raw: BenchRaw) => raw.verdict.gain ?? raw.verdict.preview_raw_gain!;
    const cpuRaw = FIXTURES.receipts["opt-hf-cpu"]!.raw as BenchRaw;
    expect(gainOf(cpuRaw)).toBeGreaterThanOrEqual(132.9);
    const topGpu = FIXTURES.opt_tracks
      .flatMap((t) =>
        t.layers
          .filter((l) => l.kind === "gpu" && l.status === "banked" && l.receipt)
          .map((l) => ({
            id: l.receipt!,
            gain: gainOf(FIXTURES.receipts[l.receipt!]!.raw as BenchRaw),
          })),
      )
      .sort((a, b) => b.gain - a.gain)[0]!;
    expect(topGpu.gain).toBeGreaterThanOrEqual(1.52);
    expect(MATCHUPS.map((m) => [m.id, m.receipt, m.stock.value, m.ours.value])).toEqual([
      [
        "data-prep",
        "opt-hf-cpu",
        `${(cpuRaw.points[0]!.base_rate / 1e6).toFixed(1)}M tokens a second`,
        `${gainOf(cpuRaw).toFixed(1)}x faster`,
      ],
      ["memory-wall", "osm-8gb-7b-128k", "1,024 tokens", "131,072 tokens"],
      ["gpu-speed", topGpu.id, "1.00x", `${topGpu.gain.toFixed(2)}x faster`],
      ["new-skill", "np-held-pass", "15.33% correct", "84.22% correct"],
    ]);
    expect(MATCHUPS[0]?.also[0]?.text).toBe("121.1x on a 12-thread desktop (pilot)");
    expect(MATCHUPS[1]).toMatchObject({
      note: "128x longer, inside 7.08 GiB.",
      stock: { stop: "Out of memory at 2,048" },
    });
    expect(MATCHUPS[1]?.also.map((a) => a.text)).toEqual([
      "262,144 tokens on a 1.5B model",
      "524,288 tokens on one H200",
      "65,536 tokens on the 7B model, engine version 2",
    ]);
    expect(MATCHUPS[1]?.checks).toEqual({
      label: "Memory checks, not full steps",
      items: [
        {
          receipt: "osm-8gb-7b-v2-524k",
          text: "524,288 tokens at 6.356 GiB, 1 of 28 layers, 7B model",
        },
        {
          receipt: "osm-8gb-v2-1m",
          text: "1,048,576 tokens at 4.989 GiB, 1 of 28 layers, 1.5B model",
        },
      ],
    });
    expect(MATCHUPS[3]?.note).toBe("Seven open models, one GPU each, gained 21.1 to 68.9 points.");
    for (const m of MATCHUPS) {
      expect(bundledSource(m.receipt), m.id).toBeDefined();
      expect(m.stock.share, m.id).toBeGreaterThan(0);
      expect(m.stock.share, m.id).toBeLessThan(m.ours.share);
      expect(m.ours.share, m.id).toBeLessThanOrEqual(1);
      for (const a of m.also) expect(FIXTURES.receipts[a.receipt], a.receipt).toBeDefined();
    }
  });

  it("claims a passed loss check only for runs that record one", () => {
    const speed = MATCHUPS[2]!;
    for (const id of [speed.receipt, ...speed.also.map((a) => a.receipt)]) {
      const rec = FIXTURES.receipts[id]!;
      if ((rec.raw as { repeats: number }).repeats === 1) {
        expect(rec.check, id).toMatch(/Passed on the one repeat: .*step1_loss/);
        expect(rec.check, id).not.toContain("loss_mean");
        if (id === speed.receipt) expect(speed.note).toContain("no mean-loss check");
      } else expect(rec.check, id).toMatch(/0 failed checks.*loss_mean/);
    }
  });

  it("keeps the T4 pilot apart from the official H200 sweeps of the speed row", () => {
    const speed = MATCHUPS[2]!;
    expect(speed.alsoLabel).toBe("Official compare.py sweeps on H200");
    for (const id of [speed.receipt, ...speed.also.map((a) => a.receipt)]) {
      expect(FIXTURES.receipts[id]?.hw, id).toMatch(/^h200/);
    }
    expect(speed.checks).toEqual({
      label: "Pilot on one Tesla T4, not an official sweep",
      items: [
        {
          receipt: "grpo-prefix",
          text: "2.5x to 3.7x a step on Qwen3-4B, offline GRPO with each prompt's answers kept in one batch",
        },
      ],
    });
    expect(FIXTURES.receipts["grpo-prefix"]?.claim).toContain("a pilot, not a judged result");
  });

  it("hashes a row's bundled file in place and keeps the verdict through a replay", async () => {
    vi.stubGlobal(
      "fetch",
      async (url: string) => new Response(new Uint8Array(readFileSync(`public${url}`))),
    );
    render(<StockVsOurs />);
    expect(screen.getAllByRole("button", { name: "Verify SHA-256" })).toHaveLength(4);

    const wall = row("memory-wall");
    fireEvent.click(within(wall).getByRole("button", { name: "Verify SHA-256" }));
    const verdict = await within(wall).findByText("Verified", {}, { timeout: 2000 });
    expect(verdict.closest("[data-sha256-verdict]")).toHaveAttribute(
      "data-sha256-verdict",
      "verified",
    );
    const file = FIXTURES.artifacts["osmose/benchmarks/rtx3060ti_7b_qlora_128k.json"]!;
    expect(wall).toHaveTextContent(`computed${file.sha256}`);

    fireEvent.click(screen.getByRole("button", { name: "Replay comparison" }));
    expect(document.querySelector("ol[data-live]")).not.toBeNull();
    expect(within(wall).getByText("Verified")).toBeInTheDocument();
  });

  it("renders no shorthand, dash or codename", () => {
    const { container } = render(<StockVsOurs />);
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]|W-O/);
  });
});
