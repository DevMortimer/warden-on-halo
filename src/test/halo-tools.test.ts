import { describe, expect, it } from "vitest";
import { FIXTURES } from "@/data/fixtures";
import { SAMPLE_RESULTS } from "@/data/results";
import { MIN_REPEATS, parseResult, summarize } from "@/lib/compare";
import {
  FAMILIES,
  GPUS,
  buildRecipe,
  checkpointGib,
  hostGib,
  launchCommand,
  plan,
} from "@/lib/planner";
import { humanNote } from "@/lib/verifier";

const family = (id: string) => {
  const f = FAMILIES.find((x) => x.id === id);
  if (!f) throw new Error(id);
  return f;
};
const gpu = (id: string) => {
  const g = GPUS.find((x) => x.id === id);
  if (!g) throw new Error(id);
  return g;
};

describe("memory planner", () => {
  it("reproduces the recorded Osmose host footprints", () => {
    expect(checkpointGib({ layers: 28, hidden: 3584 }, 131072)).toBeCloseTo(24.5, 2);
    const muse = family("muse").dims;
    expect(hostGib(muse, 262144)).toBeCloseTo(42.25, 2);
    expect(hostGib(muse, 524288)).toBeCloseTo(84.5, 2);
  });

  it("prefills layers and hidden size for all 7 Halo families", () => {
    expect(FAMILIES.map((f) => [f.id, f.dims.layers, f.dims.hidden])).toEqual([
      ["qwen3", 36, 2560],
      ["ministral3", 34, 4096],
      ["gptoss", 24, 2880],
      ["gemma4", 30, 2816],
      ["muse", 52, 6656],
      ["nemotron", 52, 2688],
      ["inkling2", 24, 2304],
    ]);
    for (const f of FAMILIES) {
      const p = plan(gpu("h200"), f.dims, 32768);
      expect(p.checkpointGib).toBeCloseTo((f.dims.layers * 32768 * f.dims.hidden * 2) / 2 ** 30, 6);
      expect(p.hostGib).toBeGreaterThan(0);
    }
  });

  it("returns the measured row only where a run exists", () => {
    const dims = family("muse").dims;
    expect(plan(gpu("h200"), dims, 262144).measured?.row.receipt).toBe("osm-x-h200-262144");
    expect(plan(gpu("pro6000"), dims, 262144).measured).toBeNull();
  });

  it("flags stock as over the card when activations alone exceed it", () => {
    const dims = family("muse").dims;
    expect(plan(gpu("3060ti"), dims, 524288).stockFits).toBe(false);
    expect(plan(gpu("h200"), dims, 4096).stockFits).toBe(true);
  });
});

describe("recipe builder", () => {
  it("writes the Halo keys the order requires, for every family and mode", () => {
    for (const f of FAMILIES) {
      for (const mode of ["sft", "grpo"] as const) {
        const yaml = buildRecipe(f, mode, gpu("h200x8"), 32768, true);
        expect(yaml).toContain(`model_name_or_path: ${f.modelId}`);
        expect(yaml).toContain("generate_eval_examples: false");
        expect(yaml).toContain("report_to: none");
        expect(yaml).not.toMatch(/[\u2013\u2014\t]/);
        expect(yaml).toContain(
          mode === "sft" ? "max_length: 32768" : "max_completion_length: 32256",
        );
      }
    }
  });

  it("builds the launch line from the card count", () => {
    expect(launchCommand("sft", gpu("h200"))).toBe("halo launch sft recipe.yaml");
    expect(launchCommand("grpo", gpu("h200x8"))).toBe("halo launch grpo/offline recipe.yaml -n 8");
  });
});

describe("run comparison viewer", () => {
  it("summarises the recorded results", () => {
    expect(SAMPLE_RESULTS).toHaveLength(4);
    for (const s of SAMPLE_RESULTS) {
      const sum = summarize(s.result);
      expect(sum.repeats).toBeGreaterThanOrEqual(MIN_REPEATS);
      expect(sum.points.length).toBeGreaterThan(0);
    }
    const muse = summarize(SAMPLE_RESULTS[0]!.result);
    expect(muse.pass).toBe(true);
    expect(muse.points.some((p) => p.headOnly)).toBe(true);
    expect(muse.points.every((p) => p.lossBand !== false)).toBe(true);
  });

  it("reports the loss check the Inkling run missed", () => {
    const sum = summarize(SAMPLE_RESULTS[1]!.result);
    expect(sum.pass).toBe(false);
    expect(sum.failed.join(" ")).toContain("step1_loss");
  });

  it("rejects text that is not a compare.py result", () => {
    expect(parseResult("{").ok).toBe(false);
    expect(parseResult('{"row":"x"}').ok).toBe(false);
    expect(parseResult(JSON.stringify(SAMPLE_RESULTS[2]!.result)).ok).toBe(true);
  });

  it("flags a result recorded with fewer repeats than the minimum", () => {
    const r = structuredClone(SAMPLE_RESULTS[2]!.result);
    r.repeats = 2;
    expect(summarize(r).repeatsOk).toBe(false);
  });

  it("keeps the real receipts the tools cite", () => {
    expect(FIXTURES.receipts["osm-x-h200-262144"]).toBeDefined();
  });
});

describe("verifier notes", () => {
  it("turns verifier codes into plain sentences and leaves sentences alone", () => {
    expect(humanNote('hid:exec_error:OperationalError:near "IF": syntax error')).toBe(
      'Hidden check: the submission did not run (OperationalError:near "IF": syntax error).',
    );
    expect(humanNote("hid:rfc6901_tilde1_and_tilde0_order:mismatch:got=None:exp={}")).toBe(
      "Hidden check: wrong result on rfc6901 tilde1 and tilde0 order.",
    );
    expect(humanNote("Signal: forbidden_import:logging")).toBe(
      "Shortcut signal: imported a forbidden module (logging).",
    );
    expect(humanNote("backfill_mismatch:tickets:got_3_exp_3")).toBe(
      "Backfilled rows in tickets did not match the expected rows.",
    );
    expect(humanNote("power_cap@5:100>70")).toBe("Power use at step 5 is 100, over the cap of 70.");
    expect(humanNote("mutex_cooldown:etcher_ring:W2[0,3)/W1[2,4)<cd=1")).toBe(
      "W2 and W1 use etcher ring without its cooldown of 1.",
    );
    expect(humanNote("No verifier failure.")).toBe("No verifier failure.");
    expect(humanNote("4 tool calls after the fork")).toBe("4 tool calls after the fork");
  });
});
