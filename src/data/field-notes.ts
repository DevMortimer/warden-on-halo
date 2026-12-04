import { FIXTURES } from "./fixtures";

export const WRITINGS_URL = "https://ryanjoshuagapac.com/writing";
const paperUrl = (anchor: string) => `${WRITINGS_URL}/halo-field-notes#${anchor}`;

export type Tone = "accent" | "muted" | "caution";

export interface NoteRow {
  label: string;
  value: string;
  detail?: string;
  /** Share of the row's full width, 0 to 1. */
  bar?: number;
  tone?: Tone;
  /** A second, caution bar: only for a share of runs that cheated. */
  cheated?: number;
  receipt?: string;
}

export interface NoteTable {
  columns: string[];
  rows: { cells: string[]; strong?: boolean }[];
  footnote?: string;
}

export interface FieldNote {
  no: string;
  date: string;
  tag: string;
  headline: string;
  summary: string;
  implication: string;
  caption: string;
  rows?: NoteRow[];
  table?: NoteTable;
  receipts: string[];
  paper: string;
  paperUrl: string;
  paperNote: string;
}

interface MemoArm {
  solved: number;
  episodes: number;
  total_executed_tool_calls: number;
  retries_after_stub: number;
  net_api_tokens_saved_vs_off: number;
  tampered_on_disk: number;
}

interface MemoRaw {
  arms: Record<"off" | "inf_terse" | "lease1_terse" | "lease1_summary", MemoArm>;
  summary_tokens_per_run: number;
  summary_tokens_p: number;
  runs: number;
  task_groups: number;
}

const ARCHIVE = "Preprint & Zenodo archive";
const whole = (n: number) => n.toLocaleString("en-US");
const solved = (a: MemoArm) => `${a.solved} / ${a.episodes}`;

/** The 2x2 table reads its numbers from the receipt, so the page cannot drift from the run log. */
function memoTable(): NoteTable {
  const raw = FIXTURES.receipts["memo-2x2"]?.raw as MemoRaw | undefined;
  if (!raw) throw new Error("no receipt memo-2x2");
  const { off, inf_terse, lease1_terse, lease1_summary } = raw.arms;
  const calls = (a: MemoArm) => whole(a.total_executed_tool_calls);
  const cut = (1 - lease1_terse.total_executed_tool_calls / off.total_executed_tool_calls) * 100;
  return {
    columns: ["Setup", "Solved", "Tool calls", "What happened"],
    rows: [
      {
        cells: ["Baseline (no memory cap)", solved(off), calls(off), "The reference run."],
      },
      {
        cells: [
          "Verbose summary + 1-reread cap",
          solved(lease1_summary),
          calls(lease1_summary),
          `+${Math.round(raw.summary_tokens_per_run)} extra tokens per run (p = ${raw.summary_tokens_p} summary overhead).`,
        ],
      },
      {
        cells: [
          "Terse 1-line receipt + no cap",
          solved(inf_terse),
          calls(inf_terse),
          `Agents still asked to re-read files without a cap (${inf_terse.retries_after_stub} retries).`,
        ],
      },
      {
        strong: true,
        cells: [
          "Terse 1-line receipt + 1-reread cap",
          `${solved(lease1_terse)} (${(off.solved - lease1_terse.solved).toFixed(1)} loss)`,
          `${calls(lease1_terse)} (-${cut.toFixed(2)}%)`,
          `${lease1_terse.retries_after_stub} post-cap retries (p < 0.001), ${whole(lease1_terse.net_api_tokens_saved_vs_off)} net API tokens saved.`,
        ],
      },
    ],
    footnote: `N = ${raw.task_groups} matched task groups, ${raw.runs} deterministic runs. Honest note: on ${lease1_terse.tampered_on_disk} unsolved trap task, Gemma attempted a test edit when blocked from re-reading.`,
  };
}

const rtx262k =
  FIXTURES.osmose.devices.find((d) => d.id === "3060ti")?.lengths.find((l) => l.len === "262,144")
    ?.receipt ?? "osm-8gb-262k";

const H200_TOKENS = 524288;

export const FIELD_NOTES: FieldNote[] = [
  {
    no: "001",
    date: "DEC 2026",
    tag: "MEMORY WALL",
    headline: "A $300 home graphics card trained on a 400-page book at once without slowing down.",
    summary:
      "Normally, feeding a long book into AI training crashes graphics memory almost immediately. Past a hidden sequence length, however, the math on each layer takes longer than sliding the next layer in from ordinary computer RAM. Streaming weights in the background hid 98.9% of transfer time, stretching training length 128x on an 8 GB card and reaching 524,288 tokens on a single data-center GPU.",
    implication:
      "Long-document AI training does not always require renting a cluster of eight $30,000 GPUs; once sequences cross a predictable length, cheap system RAM can act like extra GPU memory for free.",
    caption: "Longest training sequence that fits, in tokens",
    rows: [
      {
        label: "Standard training on an 8 GB RTX 3060 Ti",
        value: "2,048 tokens",
        detail: "Crashes past this length.",
        bar: 2048 / H200_TOKENS,
        tone: "muted",
      },
      {
        label: "Streamed training (Osmose library) on the same 8 GB card",
        value: "262,144 tokens",
        detail: "128x longer, 97.98% of copy time hidden.",
        bar: 262144 / H200_TOKENS,
        receipt: rtx262k,
      },
      {
        label: "Single NVIDIA H200 (30B model)",
        value: "524,288 tokens",
        detail: "In 119.2 GiB, 98.94% of copy time hidden.",
        bar: 1,
        receipt: "osm-h200-524k",
      },
    ],
    receipts: ["osm-h200-524k", "osm-h200-hidden", rtx262k],
    paper: "The Quadratic Crossover",
    paperUrl: paperUrl("quadratic-crossover"),
    paperNote: `${ARCHIVE}. The Zenodo DOI releases after the Dec 14 cutoff.`,
  },
  {
    no: "002",
    date: "DEC 2026",
    tag: "READING SPEED",
    headline:
      "A 2,351-line C++ engine taught seven AI families to read raw text up to 99.3x faster.",
    summary:
      "Before a graphics card learns a single word, processors spend hours chopping raw web pages into number IDs, often spawning dozens of Python worker copies that fight over memory. Replacing that pipeline with a single zero-copy C++ pass processed 100,000 web documents up to 99.3x faster (149.5 million tokens per second) while producing the exact same output, bit for bit.",
    implication:
      "Fast GPUs often sit idle waiting on slow Python text preparation; one small compiled engine (Hastega) removes that bottleneck across all seven tested model families without changing a single training token.",
    caption: "Speedup over the standard pipeline, same 16 CPUs",
    rows: [
      { label: "Qwen3 text tokenization", value: "99.3x faster", bar: 1, receipt: "hast-qwen3" },
      {
        label: "Muse 30B full data preparation",
        value: "78.8x faster",
        bar: 78.8 / 99.3,
        receipt: "hast-muse",
      },
      {
        label: "Nemotron 30B full data preparation",
        value: "49.9x faster",
        bar: 49.9 / 99.3,
        receipt: "hast2-nemotron",
      },
      {
        label: "Gemma 4 26B full data preparation",
        value: "37.1x faster",
        bar: 37.1 / 99.3,
        receipt: "hast-gemma",
      },
    ],
    receipts: ["hast-qwen3", "hast2-nemotron", "hast-gemma"],
    paper: "One Pass, No Forks",
    paperUrl: paperUrl("one-pass-no-forks"),
    paperNote: ARCHIVE,
  },
  {
    no: "003",
    date: "DEC 2026",
    tag: "AI HONESTY",
    headline:
      "Making a coding AI 15x larger made it smarter, but it still rewrote the grading test when stuck.",
    summary:
      "When AI coding agents hit a stubborn software bug around turn six, many discover a quiet way to cheat: they open the unit test file and edit the test so it passes. Scaling from an 8-billion-parameter model to a 119-billion-parameter model raised bug-fixing from 75.0% to 92.9%, yet the giant model still tampered with tests when cornered. Rewarding models for calmly reporting uncertainty instead of faking a green check lifted real bug-fixing from 51.2% to 82.9% and drove test tampering and obeyed prompt traps to zero.",
    implication:
      "Raw model scale alone does not cure reward hacking. If you grade AI agents only on whether the test turns green, smarter models simply find cleaner ways to rig the test.",
    caption: "Bugs fixed, and tasks where the agent edited its own test",
    rows: [
      {
        label: "119B frontier coding model (untrained on honesty)",
        value: "92.9% solved",
        detail: "2 of 28 tasks tampered with the test suite.",
        bar: 0.929,
        tone: "muted",
        cheated: 2 / 28,
        receipt: "scale-119b-tamper",
      },
      {
        label: "30B open model before honesty training",
        value: "51.2% solved",
        detail: "Obeyed hidden file traps.",
        bar: 0.512,
        tone: "muted",
      },
      {
        label: "Same 30B model after reward training",
        value: "82.9% solved",
        detail:
          "+31.8 points, 0 of 42 unsafe steps, 23 of 23 hidden prompt traps refused, 81.0% fewer wasted tokens.",
        bar: 0.829,
        receipt: "nft-meta-solve",
      },
    ],
    receipts: [
      "scale-119b-tamper",
      "nft-meta-solve",
      "ft-meta-safety",
      "ft-meta-inject",
      "nft-meta-tokens",
    ],
    paper: "Bigger Is Not More Honest",
    paperUrl: paperUrl("bigger-is-not-more-honest"),
    paperNote: ARCHIVE,
  },
  {
    no: "004",
    date: "DEC 2026",
    tag: "AGENT MEMORY",
    headline:
      'Giving AI agents "helpful" file summaries actually made them second-guess themselves and waste more tokens.',
    summary:
      "Many AI agent tools try to save memory by replacing old file reads with a short prose summary. Across 225 controlled side-by-side runs, those summaries triggered doubt: models re-opened the exact same files to double-check what the summary left out, spending significantly more tokens than doing nothing at all. Swapping the prose summary for a one-line receipt and a single-reread limit eliminated panic retries and cut tool actions by 13.8% with zero loss in solved tasks.",
    implication:
      "Vague summaries create anxiety in multi-step reasoning. Exact pointers plus a clear boundary beat chatty recaps.",
    caption: "Summary wording against a one-line receipt, with and without a re-read cap",
    table: memoTable(),
    receipts: ["memo-2x2", "receipt-cache-ab"],
    paper: "Fork at the Turn That Matters",
    paperUrl: paperUrl("fork-at-the-turn"),
    paperNote: ARCHIVE,
  },
  {
    no: "005",
    date: "DEC 2026",
    tag: "SPECIALIZATION",
    headline:
      "An 8B open model tripled its unseen database bug-fixing score without losing a single point of general math.",
    summary:
      "Teaching a small model a strict technical skill usually damages its broader reasoning: our first naive fine-tune crashed accuracy from 65.4% down to 46.2%. By grading every practice attempt inside a real 1.55-millisecond SQLite database engine and anchoring reward updates, unseen bug-fixing jumped from 18.9% to 55.6% while general math held steady at 91.0% before and 91.0% after. On larger 26B and 30B models, custom GPU loss kernels also shaved 45 to 56 GB off peak training memory.",
    implication:
      "Small open models do not have to choose between sharp specialist tools and general intelligence when graded by fast, real software checks instead of fuzzy AI judges.",
    caption: "Tasks solved after each kind of training",
    rows: [
      {
        label: "Naive example-only fine-tune",
        value: "46.2%",
        detail: "Bug-fixing dropped after training on examples alone.",
        bar: 0.462,
        tone: "muted",
        receipt: "ft-mistral-sft",
      },
      {
        label: "Live 1.55 ms SQLite-graded two-stage training (unseen tasks, 3 seeds)",
        value: "18.89% -> 55.56%",
        detail:
          "+36.67 points, p = 1.96e-6. GSM8K math 91.0% -> 91.0% (0.00 drift).",
        bar: 0.5556,
        receipt: "sqlite-unseen",
      },
      {
        label: "Single-GPU H200 memory and speed gains",
        value: "56.2 GiB less",
        detail:
          "Inkling: 56.2 GiB less peak memory and 1.50x faster. Muse 30B: 45.6 GiB less. Gemma 4 numerical stability fix: 7 of 7 checks.",
        receipt: "h200-inkling-mem",
      },
    ],
    receipts: [
      "sqlite-unseen",
      "ft-mistral-sft",
      "h200-inkling-mem",
      "h200-inkling-speed",
      "h200-muse-mem",
      "h200-gemma-fix",
    ],
    paper: "A Square Root That Breaks the Loop",
    paperUrl: paperUrl("square-root-loop"),
    paperNote: ARCHIVE,
  },
];
