import { FIXTURES, type Receipt } from "./fixtures";
import { FLAT_1_5B, FLAT_7B, flatVram } from "./flat-vram";
import { GRPO_PREFIX, gainRange } from "./grpo-prefix";

export interface Lane {
  name: string;
  value: string;
  /** Length of the bar as a share of the track, 0 to 1. */
  share: number;
  /** Where the run ended early. */
  stop?: string;
}

/** One stock-against-ours comparison. Every number is read from a receipt, so the row cannot drift from its run log. */
export interface Matchup {
  id: string;
  title: string;
  /** What a full track stands for. */
  scale: string;
  stock: Lane;
  ours: Lane;
  note: string;
  /** The receipt behind the row's bars, whose source file ships with the page. */
  receipt: string;
  /** Further figures of the same kind, each with its own receipt. */
  also: Aside[];
  alsoLabel?: string;
  /** Figures of a weaker kind than the bars, under a label that says so. */
  checks?: { label: string; items: Aside[] };
}

export interface Aside {
  receipt: string;
  text: string;
}

interface BenchRaw {
  /** No gain at one repeat per side: compare.py records the preview's own instead. */
  verdict: { gain: number | null; preview_raw_gain?: number };
  repeats: number;
  points: { base_rate: number }[];
}

interface LongStepRaw {
  stock_qlora_oom_probe: { seq_len: number; status: string }[];
  engine_ladder: { seq_len: number; status: string; step: { peak_vram_gib: number } }[];
}

const receipt = (id: string): Receipt => {
  const r = FIXTURES.receipts[id];
  if (!r) throw new Error(`no receipt ${id}`);
  return r;
};
const whole = (n: number) => n.toLocaleString("en-US");
const benchOf = (id: string) => receipt(id).raw as BenchRaw;
const gainOf = (id: string) => {
  const { gain, preview_raw_gain } = benchOf(id).verdict;
  const g = gain ?? preview_raw_gain;
  if (g === undefined) throw new Error(`no gain in receipt ${id}`);
  return g;
};

const memoryCheck = ({ id, check }: ReturnType<typeof flatVram>, model: string): Aside => ({
  receipt: id,
  text: `${whole(check.seq_len)} tokens at ${check.peak_vram_gib.toFixed(3)} GiB, ${check.layers_run} of ${check.total_layers} layers, ${model}`,
});

function dataPrep(): Matchup {
  const id = "opt-hf-cpu";
  const raw = receipt(id).raw as BenchRaw;
  const desk = receipt("hast-v5").raw as { qwen3_tokenization: { v5_x: number } };
  return {
    id: "data-prep",
    title: "Turning 100,000 web pages into training tokens",
    scale: "Bar: work done when ours finishes, 16 cloud CPUs",
    stock: {
      name: "Stock Halo",
      value: `${(raw.points[0]!.base_rate / 1e6).toFixed(1)}M tokens a second`,
      share: 1 / gainOf(id),
    },
    ours: { name: "Ours", value: `${gainOf(id).toFixed(1)}x faster`, share: 1 },
    note: "Same output, bit for bit.",
    receipt: id,
    also: [
      {
        receipt: "hast-v5",
        text: `${desk.qwen3_tokenization.v5_x}x on a 12-thread desktop (pilot)`,
      },
    ],
  };
}

function memoryWall(): Matchup {
  const id = "osm-8gb-7b-128k";
  const raw = receipt(id).raw as LongStepRaw;
  const lengths = (status: string) =>
    raw.stock_qlora_oom_probe.filter((p) => p.status === status).map((p) => p.seq_len);
  const fits = Math.max(...lengths("OK"));
  const top = raw.engine_ladder
    .filter((e) => e.status === "OK")
    .reduce((a, b) => (b.seq_len > a.seq_len ? b : a));
  return {
    id: "memory-wall",
    title: "Longest text one 8 GB graphics card can train on in a single step",
    scale: "Bar: tokens in one training step, 7B model in 4-bit",
    stock: {
      name: "Stock PyTorch",
      value: `${whole(fits)} tokens`,
      share: fits / top.seq_len,
      stop: `Out of memory at ${whole(Math.min(...lengths("OOM")))}`,
    },
    ours: { name: "Ours", value: `${whole(top.seq_len)} tokens`, share: 1 },
    note: `${whole(top.seq_len / fits)}x longer, inside ${top.step.peak_vram_gib.toFixed(2)} GiB.`,
    receipt: id,
    alsoLabel: "Full training steps, every layer",
    also: [
      {
        receipt: "osm-8gb-262k",
        text: `${receipt("osm-8gb-262k").figure} on a 1.5B model`,
      },
      {
        receipt: "osm-h200-524k",
        text: `${receipt("osm-h200-524k").figure} on one H200`,
      },
      {
        receipt: FLAT_7B.id,
        text: `${whole(FLAT_7B.step.seq_len)} tokens on the 7B model, engine version 2`,
      },
    ],
    checks: {
      label: "Memory checks, not full steps",
      items: [memoryCheck(FLAT_7B, "7B model"), memoryCheck(FLAT_1_5B, "1.5B model")],
    },
  };
}

function gpuSpeed(): Matchup {
  const [top, ...rest] = FIXTURES.opt_tracks
    .flatMap((t) =>
      t.layers
        .filter((l) => l.kind === "gpu" && l.status === "banked" && l.receipt)
        .map((l) => ({ id: l.receipt!, family: t.family, gain: gainOf(l.receipt!) })),
    )
    .sort((a, b) => b.gain - a.gain);
  if (!top) throw new Error("no official GPU result");
  return {
    id: "gpu-speed",
    title: "Training speed on a data-center GPU, same loss checks",
    scale: `Bar: work done when ours finishes, ${top.family}`,
    stock: { name: "Stock Halo", value: "1.00x", share: 1 / top.gain },
    ours: { name: "Ours", value: `${top.gain.toFixed(2)}x faster`, share: 1 },
    note:
      benchOf(top.id).repeats === 1
        ? "Judged benchmark runs. The top one ran one repeat per side, which speed tracks allow: it has no noise margin and no mean-loss check, and every check it ran passed."
        : "Official benchmark runs. Every loss check passed on every repeat.",
    receipt: top.id,
    alsoLabel: rest.some((g) => benchOf(g.id).repeats === 1)
      ? "Judged compare.py sweeps on H200"
      : "Official compare.py sweeps on H200",
    also: rest.map((g) => ({ receipt: g.id, text: `${g.gain.toFixed(2)}x ${g.family}` })),
    checks: {
      label: "Pilot on one Tesla T4, not an official sweep",
      items: [
        {
          receipt: GRPO_PREFIX.id,
          text: `${gainRange(GRPO_PREFIX.models["Qwen3-4B"])} a step on Qwen3-4B, offline GRPO with each prompt's answers kept in one batch`,
        },
      ],
    },
  };
}

function newSkill(): Matchup {
  const tracks = FIXTURES.trained_tracks;
  const lift = (t: (typeof tracks)[number]) => (t.trained - t.base) * 100;
  const top = tracks.reduce((a, b) => (lift(b) > lift(a) ? b : a));
  const lifts = tracks.map(lift);
  const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
  return {
    id: "new-skill",
    title: "One strict new skill, scored on tasks never seen in training",
    scale: `Bar: ${top.metric} on unseen tasks, ${top.family}`,
    stock: { name: "Before training", value: `${pct(top.base)} correct`, share: top.base },
    ours: { name: "After training", value: `${pct(top.trained)} correct`, share: top.trained },
    note: `Seven open models, one GPU each, gained ${Math.min(...lifts).toFixed(1)} to ${Math.max(...lifts).toFixed(1)} points.`,
    receipt: top.receipt,
    also: [],
  };
}

export const MATCHUPS: Matchup[] = [dataPrep(), memoryWall(), gpuSpeed(), newSkill()];
