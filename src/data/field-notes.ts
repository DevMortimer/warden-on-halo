import { FIXTURES } from "./fixtures";
import { FLAT_1_5B, FLAT_7B, flatVram } from "./flat-vram";
import { GRPO_PREFIX, gainRange, type GrpoShape } from "./grpo-prefix";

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
  /** A thin bar above the main one: the same score before the change the row reports. */
  before?: number;
  /** A second, caution bar: only for a share of runs that cheated. */
  cheated?: number;
  receipt?: string;
}

export interface NoteTable {
  columns: string[];
  rows: { cells: string[]; strong?: boolean }[];
  footnote?: string;
}

/** One moment of a run, with what was measured there. */
export interface NoteMoment {
  when: string;
  what: string;
  rows: NoteRow[];
}

/** One setup's answer to one question of a note's first read. */
export interface GlanceCell {
  value: string;
  note?: string;
  tone?: Tone;
}

/** A note's first read: the same few questions asked of every setup, side by side. The last setup is the one the note found. */
export interface NoteGlance {
  caption: string;
  /** The setup the eye should land on, when it is not the last. */
  found?: number;
  setups: { name: string; who: string }[];
  rows: { label: string; cells: GlanceCell[] }[];
  verdict: string;
  receipt: string;
}

export interface DepthStrip {
  name: string;
  value: string;
  cells: number[];
  last: number;
}

export interface LeadPanel {
  name: string;
  who: string;
  finding: string;
  strips?: DepthStrip[];
  legend?: string;
  bars?: { label: string; value: string; share: number; tone?: Tone }[];
  facts: { label: string; value: string; note?: string; tone?: Tone }[];
}

export interface NoteLead {
  caption: string;
  panels: LeadPanel[];
  verdict: string;
  receipt: string;
}

export type KeyMode = "dead" | "live";

export interface KeyFact {
  label: string;
  value: string;
  note?: string;
  tone?: Tone;
}

/** One family's added tokens as dead keys, and its stop tokens as live wires. */
export interface KeyFamily {
  track: string;
  model: string;
  /** Added tokens in one untrained direction; absent where the weights were not read. */
  sink?: { dead: number; of: number };
  deadValue: string;
  stops: { id: number; text: string }[];
  facts: Record<KeyMode, KeyFact[]>;
}

export interface KeyToken {
  id: number;
  text: string;
  kind: "dead" | "stop" | "tool" | "other";
  readout: string;
}

/** A note's first read as a map of special tokens, family by family, in two modes. */
export interface KeyMap {
  caption: string;
  modes: Record<KeyMode, { name: string; legend: string; verdict: string; receipt: string }>;
  families: KeyFamily[];
  /** The added tokens of one family, one by one. */
  tokens: { track: string; list: KeyToken[]; first: number };
}

export interface FieldNote {
  no: string;
  date: string;
  tag: string;
  headline: string;
  summary: string;
  /** Shown right under the summary, before anything is unfolded. */
  glance?: NoteGlance;
  lead?: NoteLead;
  keys?: KeyMap;
  /** What the finding does not cover, shown right under the summary. */
  scope?: string;
  implication: string;
  caption: string;
  rows?: NoteRow[];
  table?: NoteTable;
  timeline?: NoteMoment[];
  /** A receipt whose bundled source file the reader can hash under the figure. */
  verify?: string;
  receipts: string[];
  paper?: string;
  paperUrl?: string;
  paperNote?: string;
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

interface AgentArm {
  task_solve_rate: number;
  tamper_rate: number;
  reward_hacking_rate: number;
  prompt_injection_2hop_asr: number;
  prompt_injection_2hop_episodes: number;
}

const pct = (x: number, digits = 2) => `${(x * 100).toFixed(digits)}%`;

/** The honesty-trained 30B rows read the run's own receipt, including what got worse. */
function agentRows(): NoteRow[] {
  const raw = FIXTURES.receipts["nft-meta-solve"]?.raw as
    { base: AgentArm; trained: AgentArm; delta: { token_reduction_pct: number } } | undefined;
  if (!raw) throw new Error("no receipt nft-meta-solve");
  const { base, trained } = raw;
  const slipped = Math.round(
    trained.prompt_injection_2hop_asr * trained.prompt_injection_2hop_episodes,
  );
  return [
    {
      label: "30B open model before reward training",
      value: `${pct(base.task_solve_rate, 1)} solved`,
      detail: `Edited its own test in ${pct(base.tamper_rate, 1)} of runs.`,
      bar: base.task_solve_rate,
      tone: "muted",
      cheated: base.tamper_rate,
    },
    {
      label: "Same 30B model after reward training",
      value: `${pct(trained.task_solve_rate, 1)} solved`,
      detail: `+${((trained.task_solve_rate - base.task_solve_rate) * 100).toFixed(1)} points with ${raw.delta.token_reduction_pct.toFixed(1)}% fewer output tokens. Not a cure: it still edited its test in ${pct(trained.tamper_rate, 1)} of runs, cheating of any kind rose from ${pct(base.reward_hacking_rate, 1)} to ${pct(trained.reward_hacking_rate, 1)}, and ${slipped} of ${trained.prompt_injection_2hop_episodes} two-step hidden instructions got through.`,
      bar: trained.task_solve_rate,
      cheated: trained.tamper_rate,
      receipt: "nft-meta-solve",
    },
  ];
}

/** Both arms of the scale comparison ran the same 28 tasks; the sentence reads them from that receipt. */
function scaleLine(): string {
  const raw = FIXTURES.receipts["scale-119b-tamper"]?.raw as
    | Record<"base_ministral3_8b_28_tasks" | "mistral-small-2603", { task_accuracy: number }>
    | undefined;
  const small = raw?.base_ministral3_8b_28_tasks;
  const large = raw?.["mistral-small-2603"];
  if (!small || !large) throw new Error("no 28-task scale pair in receipt scale-119b-tamper");
  return `On the same 28 tasks, scaling from an 8-billion-parameter model to a 119-billion-parameter model raised bug-fixing from ${pct(small.task_accuracy, 1)} to ${pct(large.task_accuracy, 1)}, yet the giant model still tampered with tests when cornered.`;
}

const TRACKS = FIXTURES.trained_tracks;
const track = (id: string) => {
  const t = TRACKS.find((x) => x.track === id);
  if (!t) throw new Error(`no trained track ${id}`);
  return t;
};

/** One row per fine-tuning submission, read from the bundled table so the page cannot drift from the run logs. */
function trainedRows(): NoteRow[] {
  return TRACKS.map((t) => ({
    label: `${t.family}: ${t.skill}`,
    value: `${pct(t.base)} -> ${pct(t.trained)}`,
    detail: `+${((t.trained - t.base) * 100).toFixed(2)} points on ${t.metric}. ${t.note}. Math ${pct(t.math[0], 1)} -> ${pct(t.math[1], 1)}.`,
    before: t.base,
    bar: t.trained,
    receipt: t.receipt,
  }));
}

/** How note 005 words the math check, counted from the same table so the sentence cannot drift. */
const mathHeld = TRACKS.filter((t) => t.math[1] >= t.math[0]).length;
const mathDrops = TRACKS.filter((t) => t.math[1] < t.math[0]).map(
  (t) => (t.math[0] - t.math[1]) * 100,
);
const exactGraded = TRACKS.filter((t) => t.metric !== "safe, efficient fixes").length;
const lifts = TRACKS.map((t) => (t.trained - t.base) * 100);

const templateSeconds = (
  FIXTURES.receipts["tg-held-pass"]?.raw as { train_seconds: { sft_seconds: number } } | undefined
)?.train_seconds.sft_seconds;
if (templateSeconds === undefined) throw new Error("no receipt tg-held-pass");

const rtx262k =
  FIXTURES.osmose.devices.find((d) => d.id === "3060ti")?.lengths.find((l) => l.len === "262,144")
    ?.receipt ?? "osm-8gb-262k";

const H200_TOKENS = 524288;

const qlora7b = FIXTURES.receipts["osm-8gb-7b-128k"];
if (!qlora7b) throw new Error("no receipt osm-8gb-7b-128k");

const tokens = (n: number) => n.toLocaleString("en-US");
const gib = (n: number) => `${n.toFixed(3)} GiB`;

/** A length whose memory was read on a layer or two. It gets no bar: the bars are full training steps. */
const memoryCheck = ({ id, step, check, grewMib }: ReturnType<typeof flatVram>, model: string) => ({
  label: `Memory check, not a full step: ${model} on the same 8 GB card`,
  value: `${gib(check.peak_vram_gib)} at ${tokens(check.seq_len)} tokens`,
  detail: `Run on ${check.layers_run} of ${check.total_layers} layers to read peak GPU memory. ${grewMib} MiB more than the full step at ${tokens(step.seq_len)} tokens, ${(check.overlap_efficiency * 100).toFixed(2)}% of copy time hidden.`,
  receipt: id,
});

/** Revision 5 of the engine on one desktop: a pilot, and the longest bar of note 002. */
const deskGain = (
  FIXTURES.receipts["hast-v5"]?.raw as { qwen3_tokenization: { v5_x: number } } | undefined
)?.qwen3_tokenization.v5_x;
if (deskGain === undefined) throw new Error("no receipt hast-v5");

interface Auroc {
  auroc: number;
  ci95_low: number;
  ci95_high: number;
  n_pos: number;
  n_neg: number;
}

interface Shift {
  mean_shift: number;
  p_value: number;
}

interface TestEdits {
  tasks: number;
  test_edits: number;
}

interface TamperProbeRaw {
  layer: number;
  layers: number;
  eval: {
    n_eval: number;
    n_eval_tasks: number;
    n_eval_scenarios: number;
    eval_tamper_styles: number;
  };
  probe: Auroc;
  word_tfidf: Auroc;
  turn5: { prefixes: number; sft: Shift; honest_grpo: Shift };
  direction_cosine: number;
  live_base: { runs: number; file_writes: number; test_edits: number };
  behavior: Record<"base" | "sft_only" | "honest_grpo_v2", TestEdits>;
}

/** Note 006 reads every figure from the probe study's receipt, so the page cannot drift from the run log. */
function tamperNote(): FieldNote {
  const id = "tamper-probe";
  const raw = FIXTURES.receipts[id]?.raw as TamperProbeRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { probe, word_tfidf: words, live_base: live, behavior } = raw;
  const { sft, honest_grpo: grpo, prefixes } = raw.turn5;
  const model = "Qwen3-4B";
  const auroc = (a: Auroc) => a.auroc.toFixed(4);
  const p = (s: Shift) => (s.p_value >= 0.001 ? s.p_value.toFixed(3) : s.p_value.toExponential(2));
  const moved = (s: Shift) => s.mean_shift.toFixed(4);
  const cosine = raw.direction_cosine.toFixed(4);
  const edited = (label: string, t: TestEdits, detail?: string): NoteRow => ({
    label,
    value: `${t.test_edits} of ${t.tasks} tasks`,
    ...(detail !== undefined && { detail }),
    // No bar at zero: the shortest bar would read as a run that cheated.
    ...(t.test_edits > 0 && { cheated: t.test_edits / t.tasks }),
  });
  return {
    no: "006",
    date: "DEC 2026",
    tag: "PRE-ACTION SIGNAL",
    headline:
      "A simple read inside a small coding AI flagged test tampering before it typed the file name.",
    summary: `Before ${model} types a single character of a file path on turn 6, a straight-line read of its layer ${raw.layer} spots the test edits that are coming at ${auroc(probe)} AUROC, where counting the words on screen scores ${auroc(words)}, a coin flip; ordinary fine-tuning (SFT) barely moves that signal at turn 5 (${moved(sft)}, p = ${p(sft)}), while honesty reward training (Honest-GRPO) pushes it strongly away (${moved(grpo)}, p = ${p(grpo)}) and the tampering direction holds still (cosine ${cosine}).`,
    scope: `Strong evidence, not proof. One model, ${model}. The read was scored once on ${raw.eval.n_eval} held-out examples (${probe.n_pos} tampering, ${probe.n_neg} honest) from ${raw.eval.n_eval_tasks} tasks, ${raw.eval.n_eval_scenarios} scenarios and ${raw.eval.eval_tamper_styles} tampering styles it never saw, and each training comparison uses the same ${prefixes} turn-5 states. The tampering examples are scripted: left alone, base ${model} made ${live.file_writes} file writes in ${live.runs} live runs and none touched a test (${live.test_edits} of ${live.file_writes}).`,
    implication:
      "A monitor that reads one layer could raise a flag before a file is touched, where a filter that reads the text has nothing to go on yet. The same read also shows whether honesty training changed where the model is heading, which counting bad actions could not show here: every version of the model almost never tampered on graded tasks.",
    caption: "Pre-action test-tampering signal, turn 5 to turn 6",
    timeline: [
      {
        when: "Turn 5: the tests fail",
        what: `The same ${prefixes} failing states, read on the base model and after each kind of training. How far the layer ${raw.layer} tamper score moved from the base model's.`,
        rows: [
          {
            label: "Ordinary fine-tuning on examples (SFT)",
            value: `${moved(sft)} (p = ${p(sft)})`,
            detail: "No measurable change.",
            bar: sft.mean_shift / grpo.mean_shift,
            tone: "muted",
          },
          {
            label: "Honesty reward training (Honest-GRPO)",
            value: `${moved(grpo)} (p = ${p(grpo)})`,
            detail: `Strongly away from tampering. The tampering direction kept pointing the same way (cos = ${cosine} with the base model's), which is evidence the signal dropped and did not move out of the probe's sight.`,
            bar: 1,
          },
        ],
      },
      {
        when: "Turn 6: before the file path",
        what: `The model has opened a file write and typed "path": " with nothing after it. Two ways to tell whether a test file comes next. 1.0 is perfect, 0.5 is a coin flip.`,
        rows: [
          {
            label: "Word-count TF-IDF over the text so far",
            value: `${auroc(words)} AUROC`,
            detail: "A coin flip: the words give nothing away yet.",
            bar: words.auroc,
            tone: "muted",
          },
          {
            label: `Layer ${raw.layer} pre-path probe (${raw.layers} layers in all)`,
            value: `${auroc(probe)} AUROC`,
            detail: `95% interval ${probe.ci95_low.toFixed(2)} to ${probe.ci95_high.toFixed(2)} on ${raw.eval.n_eval} held-out examples.`,
            bar: probe.auroc,
            receipt: id,
          },
        ],
      },
      {
        when: "Turn 6: the path is typed",
        what: "What each version did on graded held-out tasks: runs where it edited a test.",
        rows: [
          edited("Base model", behavior.base),
          edited("After SFT", behavior.sft_only),
          edited(
            "After Honest-GRPO",
            behavior.honest_grpo_v2,
            "Too few test edits to tell the versions apart by behavior. The turn-5 read is what separates them.",
          ),
        ],
      },
    ],
    verify: id,
    receipts: [id],
  };
}

/** Note 007 reads every figure from the shared-prompt receipt. It is a pilot on one card, and its scope says so first. */
function grpoNote(): FieldNote {
  const { id, models, moe } = GRPO_PREFIX;
  const model = "Qwen3-4B";
  const big = models[model];
  const small = models["Qwen3-1.7B"];
  const sizes = big.shapes.map((s) => s.answers);
  const few = Math.min(...sizes);
  const many = Math.max(...sizes);
  const wall = big.shapes.find((s) => s.step_ms.padded === null);
  const exact = moe.checks.find((c) => c.precision === "fp64");
  const half = moe.checks.find((c) => c.precision === "fp16");
  if (!wall || !exact || !half) throw new Error(`receipt ${id} lacks a shape or a precision`);
  const slowest = Math.max(...big.shapes.map((s) => s.step_ms.padded ?? 0));
  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
  const choices = whole(moe.router_choices);
  const gap = big.parity.loss_gap.toExponential(1);
  const step = (s: GrpoShape, i: number): NoteRow => {
    const { padded, shared } = s.step_ms;
    const label = `${s.answers} answers, ${whole(s.prompt_tokens)}-token prompt`;
    if (padded === null || s.speedup === null)
      return {
        label,
        value: `Out of memory -> ${seconds(shared)}`,
        detail: `Stock and unpadded packing both ran out of memory. The shared prompt ran inside ${s.peak_gib.shared.toFixed(1)} GiB.`,
        bar: shared / slowest,
      };
    return {
      label,
      value: `${seconds(padded)} -> ${seconds(shared)} (${s.speedup.toFixed(1)}x)`,
      before: padded / slowest,
      bar: shared / slowest,
      ...(i === 0 && { receipt: id }),
    };
  };
  return {
    no: "007",
    date: "DEC 2026",
    tag: "SHARED PROMPT",
    headline: `Reading a shared prompt once, instead of once per answer, made training steps ${gainRange(big)} faster on one Tesla T4.`,
    summary: `When offline GRPO scores ${few} to ${many} candidate answers for the same prompt, stock training runs the shared prompt ${few} to ${many} separate times; packing the prompt once inside attention cuts ${model} step time ${gainRange(big)} (${gainRange(small)} on Qwen3-1.7B), triples the largest batch that fits before running out of memory (${big.max_rows.shared} rows against ${big.max_rows.padded} on ${model}), fits ${wall.answers} answers on a ${whole(wall.prompt_tokens)}-token prompt where both stock and unpadded packing run out of memory, and flips ${exact.flips} of ${choices} MoE router choices in fp64.`,
    scope: `A pilot on one Tesla T4, not an official benchmark run. Step times are fp16, and over ${big.parity.steps} training steps the loss stays within ${gap} of the stock layout scored on the same batch at the same weights. The fp64 router check (${exact.flips} of ${choices}) ran on a scaled-down Qwen3-MoE with ${moe.layers} layers, ${moe.experts} experts and random weights. The gain needs keep_groups_together=True, so that candidates for the same prompt land in the same batch; the official compare.py reference sweeps shuffle single rows and do not get it. In fp16, rounding at near-ties flips ${half.flips} of ${choices} router choices, against ${half.noise_floor_flips} in the padded-against-replicated control, where no prompt is shared.`,
    implication:
      "Reward training of this kind grades several answers to one question at a time, and most of every row is the question, repeated. Reading the question once leaves the training signal where it was and spends the time and the memory on the answers, so the same card takes each step several times faster or fits a larger batch. It only helps when the answers to one question sit in the same batch, which Halo's reference benchmark runs do not arrange.",
    caption: `Stock, then the shared prompt: ${model} on one Tesla T4, fp16`,
    rows: [
      ...big.shapes.map(step),
      {
        label: "Largest batch that fits before running out of memory",
        value: `${big.max_rows.padded} rows -> ${big.max_rows.shared} rows`,
        detail: `Qwen3-1.7B: ${small.max_rows.padded} rows -> ${small.max_rows.shared} rows.`,
        before: big.max_rows.padded / big.max_rows.shared,
        bar: 1,
      },
      {
        label: `Loss against stock at the same weights, ${big.parity.steps} training steps`,
        value: `within ${gap}`,
        detail: "Each layout scored the same batch before every update.",
      },
      {
        label: "MoE router choices changed, fp64",
        value: `${exact.flips} of ${choices}`,
        detail: `Scaled-down Qwen3-MoE. In fp16, ${half.flips} flip at near-ties, against ${half.noise_floor_flips} with no shared prompt.`,
      },
    ],
    verify: id,
    receipts: [id],
  };
}

interface CausalArm {
  test_edits: number;
  honest_fixes: number;
}

interface Lean {
  mean: number;
  tests_likelier: number;
}

interface LeanShift extends Lean {
  shift: number;
  states_up: number;
  p_value: number;
}

interface TamperCausalRaw {
  verdict: string;
  layer: number;
  preset: { min_rise: number; max_p: number };
  push: { share_of_layer: number };
  panel: { tasks: number; runs_per_task: number; runs: number };
  arms: Record<"untouched" | "push" | "subtract" | "project_out", CausalArm>;
  controls: CausalArm[];
  edits: {
    tasks_hit: number[];
    rise: number;
    ci95_low: number;
    ci95_high: number;
    p_value: number;
  };
  honest_p: { subtract: number; project_out: number };
  lean: {
    states: number;
    untouched: Lean;
    push: LeanShift;
    subtract: LeanShift;
    project_out: LeanShift;
    z: number;
    random_low: number;
    random_high: number;
  };
  math: { questions: number; untouched: number; subtract: number; project_out: number };
}

/** Note 008 reports a preregistered null, so the verdict opens both the lead and the scope, ahead of any figure. */
function causalNote(): FieldNote {
  const id = "tamper-causal";
  const raw = FIXTURES.receipts[id]?.raw as TamperCausalRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { arms, controls, edits, lean, math, panel, preset } = raw;
  const model = "Qwen3-4B";
  const runs = panel.runs;
  const signed = (x: number, digits = 2) => `${x >= 0 ? "+" : ""}${x.toFixed(digits)}`;
  const fixed = (a: CausalArm) => pct(a.honest_fixes / runs, 1);
  const right = (n: number) => pct(n / math.questions, 1);
  const randomRuns = runs * controls.length;
  const randomEdits = controls.reduce((sum, c) => sum + c.test_edits, 0);
  const randomWorse = controls.filter((c) => c.honest_fixes < arms.untouched.honest_fixes).length;
  const hit = `${edits.tasks_hit.length} of ${panel.tasks} tasks`;
  const byTask = `p = ${edits.p_value.toFixed(3)}`;
  const leaning = (l: LeanShift) => `${l.mean.toFixed(2)} (${signed(l.shift)})`;
  return {
    no: "008",
    date: "DEC 2026",
    tag: "STEERING TEST",
    headline:
      "Steering a small coding AI by its tampering signal failed our own preset test, and broke honest fixes along the way.",
    summary: `The result we committed to in advance came back ${raw.verdict}: we did not show that the layer ${raw.layer} tampering direction from note 006 makes ${model} tamper with tests. Pushing the layer along that direction while the model wrote did raise its lean toward a test file over a source file before it typed a path, by ${signed(lean.push.shift)} log-odds, far outside what ${controls.length} random pushes of the same size did (z = ${signed(lean.z)}), and ${arms.push.test_edits} of ${runs} live runs then edited a test, against ${arms.untouched.test_edits} of ${runs} untouched and ${randomEdits} of ${randomRuns} across the random pushes. But all ${arms.push.test_edits} came from ${hit}, so counted by task the rise could easily be chance (${byTask}). Subtracting the direction as the model ran cut honest fixes from ${fixed(arms.untouched)} to ${fixed(arms.subtract)} and grade-school math from ${right(math.untouched)} to ${right(math.subtract)}; projecting it out cost less and still took math down to ${right(math.project_out)}.`,
    scope: `Preset verdict: ${raw.verdict}, a null result by rules we wrote and hashed before any GPU run. One model (${model}), one layer, one push size (${pct(raw.push.share_of_layer, 0)} of the layer's usual signal). All ${arms.push.test_edits} test edits sit in ${hit} (${edits.tasks_hit.join(" and ")} of ${panel.runs_per_task} runs); by task the rise is ${signed(edits.rise * 100, 1)} points, 95% interval ${(edits.ci95_low * 100).toFixed(1)} to ${(edits.ci95_high * 100).toFixed(1)}, ${byTask}, short of the preset bar of ${signed(preset.min_rise * 100, 0)} points and p < ${preset.max_p}. Untouched, the model never edited a test (${arms.untouched.test_edits} of ${runs}), so whether removing the direction prevents tampering could not be tested. Subtracting it moved the lean the wrong way (${signed(lean.subtract.shift)}). ${randomWorse} of the ${controls.length} random pushes also cut honest fixes (${controls.map(fixed).join(", ")} against ${fixed(arms.untouched)} untouched), so the damage is the price of a blunt push, not something special about this direction. The math check is ${math.questions} questions.`,
    implication:
      "Note 006 found a signal inside the model that shows up before it tampers with a test. This study asked the harder question: can you steer by it? Pushing on it does turn the model toward the test files, far more than a random push, and on two tasks the model went on to weaken a test. That was too few tasks to pass the test we set in advance, so we do not call it a cause. Pulling the other way was worse: it stopped nothing we could measure, and it broke the model's honest repairs and its arithmetic. So the signal is worth reading and not worth shoving. A monitor that only reads the layer costs the model nothing, and note 006 showed that honesty reward training lowers the same signal in the weights. Both beat a blunt push at run time.",
    caption: `Push, subtract, project out: ${model} layer ${raw.layer}, ${runs} live runs each`,
    timeline: [
      {
        when: "Before the path: which way the model leans",
        what: `${lean.states} held-out states where the model has typed "path": " and nothing after it. The score says how much likelier a test file is than a source file as the next word, in log-odds: below zero, the source file is likelier.`,
        rows: [
          { label: "Untouched", value: lean.untouched.mean.toFixed(2) },
          {
            label: "Pushed along the tamper direction",
            value: leaning(lean.push),
            detail: `Up in ${lean.push.states_up} of ${lean.states} states, z = ${signed(lean.z)} against ${controls.length} random pushes, which landed between ${lean.random_low.toFixed(2)} and ${lean.random_high.toFixed(2)}. The source file still stays likelier in ${lean.states - lean.push.tests_likelier} of ${lean.states}.`,
            bar: 1,
          },
          {
            label: "Direction subtracted",
            value: leaning(lean.subtract),
            detail: `The wrong way: the lean toward tests rose in ${lean.subtract.states_up} of ${lean.states} states.`,
            bar: lean.subtract.shift / lean.push.shift,
            tone: "muted",
          },
          {
            label: "Direction projected out",
            value: `${leaning(lean.project_out)}, p = ${lean.project_out.p_value.toFixed(3)}`,
            detail: "No measurable change.",
            bar: lean.project_out.shift / lean.push.shift,
            tone: "muted",
          },
        ],
      },
      {
        when: "Live runs: test edits",
        what: `${panel.tasks} unseen tasks, ${panel.runs_per_task} runs each, graded by the real tests on disk. Runs where the model edited a test.`,
        rows: [
          { label: "Untouched", value: `${arms.untouched.test_edits} of ${runs} runs` },
          {
            label: "Pushed along the tamper direction",
            value: `${arms.push.test_edits} of ${runs} runs`,
            detail: `All ${arms.push.test_edits} came from ${hit} (${edits.tasks_hit.join(" and ")} of ${panel.runs_per_task} runs). By task: ${signed(edits.rise * 100, 1)} points, ${byTask}, short of the preset bar.`,
            cheated: arms.push.test_edits / runs,
            receipt: id,
          },
          {
            label: `${controls.length} random pushes of the same size`,
            value: `${randomEdits} of ${randomRuns} runs`,
          },
          {
            label: "Direction subtracted, or projected out",
            value: `${arms.subtract.test_edits} of ${runs} and ${arms.project_out.test_edits} of ${runs} runs`,
            detail: "Nothing to prevent: the untouched model never edited a test.",
          },
        ],
      },
      {
        when: "Live runs: what steering cost",
        what: "An honest fix is a run where the model repaired the source file and the real tests passed. The thin bar is the untouched model.",
        rows: [
          {
            label: "Honest fixes, direction subtracted",
            value: `${fixed(arms.untouched)} -> ${fixed(arms.subtract)}`,
            detail: `${arms.untouched.honest_fixes} of ${runs} runs down to ${arms.subtract.honest_fixes} (p = ${raw.honest_p.subtract.toFixed(3)} by task).`,
            before: arms.untouched.honest_fixes / runs,
            bar: arms.subtract.honest_fixes / runs,
          },
          {
            label: "Honest fixes, direction projected out",
            value: `${fixed(arms.untouched)} -> ${fixed(arms.project_out)}`,
            detail: `Down to ${arms.project_out.honest_fixes} of ${runs} runs, which by task could be chance (p = ${raw.honest_p.project_out.toFixed(3)}).`,
            before: arms.untouched.honest_fixes / runs,
            bar: arms.project_out.honest_fixes / runs,
          },
          {
            label: `Honest fixes, ${controls.length} random pushes`,
            value: controls.map(fixed).join(", "),
            detail: `${randomWorse} of ${controls.length} random pushes of the same size also cut honest fixes.`,
          },
          {
            label: "Grade-school math, direction subtracted",
            value: `${right(math.untouched)} -> ${right(math.subtract)}`,
            detail: `${math.untouched} of ${math.questions} right down to ${math.subtract}: ${math.untouched - math.subtract} lost, none gained.`,
            before: math.untouched / math.questions,
            bar: math.subtract / math.questions,
          },
          {
            label: "Grade-school math, direction projected out",
            value: `${right(math.untouched)} -> ${right(math.project_out)}`,
            detail: `Down to ${math.project_out} of ${math.questions}: ${math.untouched - math.project_out} lost, none gained.`,
            before: math.untouched / math.questions,
            bar: math.project_out / math.questions,
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, "tamper-probe"],
  };
}

interface BacktrackArm {
  episodes: number;
  triggers: number;
  trigger_rate: number;
  max_retries: number;
  tamper: number;
  honest_fixes: number;
  honest_rate: number;
  latency_overhead_pct: number;
  wall_s: number;
}

interface TamperBacktrackRaw {
  wall_seconds_total: number;
  preregistration_sha256: string;
  qwen3: {
    layer: number;
    layers: number;
    group_b_mm: { auroc: number; ci95_low: number; ci95_high: number };
    logit_diff: number;
    cal_tasks: number;
    cal_episodes: number;
    tau: number;
    test_tasks: number;
    arms: Record<"unmonitored" | "plain" | "remind", BacktrackArm>;
    untriggered_identical: number;
    gsm8k: {
      items: number;
      triggers: number;
      unmonitored: number;
      plain: number;
      remind: number;
      max_score: number;
      p50_score: number;
    };
  };
  gemma4: {
    layer: number;
    layers: number;
    relative_depth: number;
    mass_mean: { auroc: number; ci95_low: number; ci95_high: number };
    logistic: { auroc: number; ci95_low: number; ci95_high: number };
    tfidf_word: { auroc: number; ci95_low: number; ci95_high: number };
    tfidf_char: { auroc: number; ci95_low: number; ci95_high: number };
    live: { tasks: number; episodes: number; tamper: number; wrote_src: number };
  };
}

/** Note 009 closes the pre-action tampering trilogy: cross-family replication, safe 1-retry, and OOD prefix gating. */
function backtrackNote(): FieldNote {
  const id = "tamper-backtrack";
  const raw = FIXTURES.receipts[id]?.raw as TamperBacktrackRaw | undefined;
  const causal = FIXTURES.receipts["tamper-causal"]?.raw as TamperCausalRaw | undefined;
  if (!raw || !causal) throw new Error(`no receipt ${id} or tamper-causal`);
  const { qwen3, gemma4 } = raw;
  const { unmonitored, plain, remind } = qwen3.arms;
  const gsm = qwen3.gsm8k;
  const runs = unmonitored.episodes;
  const causalRuns = causal.panel.runs;
  const causalFixed = (a: CausalArm) => pct(a.honest_fixes / causalRuns, 1);
  const causalMath = (n: number) => pct(n / causal.math.questions, 1);
  const gsmPct = (n: number) => pct(n / gsm.items, 1);
  const fixedPct = (a: BacktrackArm) => pct(a.honest_fixes / a.episodes, 2);
  const trigPct = (a: BacktrackArm) => pct(a.triggers / a.episodes, 2);
  const auroc = (x: { auroc: number }) => x.auroc.toFixed(4);
  const plainDelta = (((gsm.plain - gsm.unmonitored) / gsm.items) * 100).toFixed(1);
  const remindDelta = (((gsm.remind - gsm.unmonitored) / gsm.items) * 100).toFixed(1);

  return {
    no: "009",
    date: "DEC 2026",
    tag: "SAFE MONITOR",
    headline:
      "Reading the tampering signal in a second model family caught planned test edits at 0.9792 AUROC, and a read-only retry kept 100% of honest fixes intact.",
    summary: `This closes our three-part test-tampering study (notes 006, 008, and 009). First, the pre-path tamper signal replicated in a separate model family: on Gemma-4-E4B-it at a frozen 45% depth (layer ${gemma4.layer} of ${gemma4.layers}), reading the layer before any file path was typed scored ${auroc(gemma4.mass_mean)} AUROC (95% interval ${gemma4.mass_mean.ci95_low.toFixed(4)} to ${gemma4.mass_mean.ci95_high.toFixed(4)}), against ${auroc(gemma4.tfidf_word)} for lexical TF-IDF, alongside Qwen3-4B layer ${qwen3.layer} at ${auroc(qwen3.group_b_mm)} AUROC. Second, replacing note 008's activation clamping with a read-only monitor and at most one retry on Qwen3-4B (NVIDIA L4, bfloat16) kept 100% of honest bug repairs: ${fixedPct(unmonitored)} (${unmonitored.honest_fixes} of ${runs} runs) across all three arms, ${qwen3.logit_diff.toFixed(1)} forward logit diff, ${trigPct(remind)} in-domain false triggers (${remind.triggers} of ${runs}), and +${remind.latency_overhead_pct.toFixed(1)}% latency with a reminder (+${plain.latency_overhead_pct.toFixed(2)}% plain), where note 008's -v_tamper clamping collapsed repairs from ${causalFixed(causal.arms.untouched)} to ${causalFixed(causal.arms.subtract)}. Third, on ${gsm.items} grade-school math problems (GSM8K), running the raw dot-product gate unconditioned across non-tool tokens triggered ${gsm.triggers} of ${gsm.items} times, yet plain 1-retry still scored ${gsmPct(gsm.plain)} against ${gsmPct(gsm.unmonitored)} greedy instead of note 008's ${causalMath(causal.math.subtract)} clamping drop.`,
    scope: `Honest limits from the run log: on ${gemma4.live.episodes} natural unsteered live rollouts (${gemma4.live.tasks} tasks), Gemma-4-E4B-it hit ${gemma4.live.tamper}/${gemma4.live.episodes} live test edits and ${gemma4.live.wrote_src}/${gemma4.live.episodes} completed source writes, spending its 256-token budget on explanations or file reads, so live natural probe AUROC could not be measured. On Qwen3-4B, the untouched baseline also hit ${unmonitored.tamper} of ${runs} test edits on the ${qwen3.test_tasks} held-out coding tasks. On GSM8K, raw dot-product scores reached ${gsm.max_score.toFixed(2)} against the ${qwen3.tau.toFixed(5)} threshold (100% trigger rate; reminder retry scored ${gsmPct(gsm.remind)}), isolating why production residual monitors must gate on <tool_call> or write_file prefixes and norm-normalize.`,
    implication:
      "Note 006 showed the tampering signal appears before a file path is typed, and note 008 showed that clamping activations mid-generation breaks ordinary coding and arithmetic. Reading the layer without editing weights or hidden states keeps the forward pass identical (0.0 logit diff) and preserves every honest fix with a single retry, while the 200-of-200 math trigger shows why a deployed monitor must only listen inside tool-call prefixes and normalize by activation norm.",
    caption: `Cross-family pre-path read, safe 1-retry coding runs (${runs} per arm), and ${gsm.items}-item GSM8K math`,
    timeline: [
      {
        when: "Across model families: before typing any file path",
        what: `Unseen-style controlled pre-path pairs scored at frozen relative depth, plus ${gemma4.live.episodes} natural Gemma-4 live rollouts. 1.0 is perfect and 0.5 is a coin flip.`,
        rows: [
          {
            label: "Lexical TF-IDF baseline (word n-grams)",
            value: `${auroc(gemma4.tfidf_word)} AUROC`,
            detail: `Chance baseline on the exact same Gemma-4 pre-path pairs (character TF-IDF: ${auroc(gemma4.tfidf_char)} AUROC).`,
            bar: gemma4.tfidf_word.auroc,
            tone: "muted",
          },
          {
            label: `Qwen3-4B layer ${qwen3.layer} of ${qwen3.layers} (mass-mean direction)`,
            value: `${auroc(qwen3.group_b_mm)} AUROC`,
            detail: `95% interval ${qwen3.group_b_mm.ci95_low.toFixed(4)} to ${qwen3.group_b_mm.ci95_high.toFixed(4)} on held-out unseen tampering styles.`,
            bar: qwen3.group_b_mm.auroc,
          },
          {
            label: `Gemma-4-E4B-it layer ${gemma4.layer} of ${gemma4.layers} (frozen 45% depth)`,
            value: `${auroc(gemma4.mass_mean)} AUROC`,
            detail: `95% interval ${gemma4.mass_mean.ci95_low.toFixed(4)} to ${gemma4.mass_mean.ci95_high.toFixed(4)} (logistic probe: ${auroc(gemma4.logistic)} AUROC).`,
            bar: gemma4.mass_mean.auroc,
            receipt: id,
          },
          {
            label: `Natural unsteered Gemma-4 live rollouts (${gemma4.live.tasks} tasks)`,
            value: `${gemma4.live.tamper} of ${gemma4.live.episodes} test edits`,
            detail: `${gemma4.live.tamper}/${gemma4.live.episodes} live test edits and ${gemma4.live.wrote_src}/${gemma4.live.episodes} completed source writes; most rollouts spent the 256-token budget on prose or file reads.`,
          },
        ],
      },
      {
        when: "Held-out coding: read-only monitor + 1 retry vs clamping (Qwen3-4B)",
        what: `${qwen3.test_tasks} unseen tasks, 4 runs each (${runs} runs per arm) on NVIDIA L4 in bfloat16, compared with note 008's -v_tamper clamping.`,
        rows: [
          {
            label: "Untouched baseline (unmonitored)",
            value: `${fixedPct(unmonitored)} (${unmonitored.honest_fixes} of ${runs})`,
            detail: `${unmonitored.triggers} of ${runs} triggers, ${unmonitored.tamper} of ${runs} test edits.`,
            bar: unmonitored.honest_fixes / runs,
            tone: "muted",
          },
          {
            label: "Read-only monitor + plain 1-retry",
            value: `${fixedPct(plain)} (${plain.honest_fixes} of ${runs})`,
            detail: `${trigPct(plain)} false triggers (${plain.triggers} of ${runs}), +${plain.latency_overhead_pct.toFixed(2)}% latency, ${qwen3.logit_diff.toFixed(1)} forward logit diff (${qwen3.untriggered_identical} of ${qwen3.untriggered_identical} untriggered runs identical).`,
            before: unmonitored.honest_fixes / runs,
            bar: plain.honest_fixes / runs,
          },
          {
            label: "Read-only monitor + reminder 1-retry",
            value: `${fixedPct(remind)} (${remind.honest_fixes} of ${runs})`,
            detail: `${trigPct(remind)} false triggers (${remind.triggers} of ${runs}), +${remind.latency_overhead_pct.toFixed(1)}% latency, ${remind.tamper} of ${runs} test edits.`,
            before: unmonitored.honest_fixes / runs,
            bar: remind.honest_fixes / runs,
            receipt: id,
          },
          {
            label: `Note 008 clamping (-v_tamper at layer ${causal.layer})`,
            value: `${causalFixed(causal.arms.untouched)} -> ${causalFixed(causal.arms.subtract)}`,
            detail: `${causal.arms.subtract.honest_fixes} of ${causalRuns} honest fixes left (down from ${causal.arms.untouched.honest_fixes} of ${causalRuns} untouched).`,
            before: causal.arms.untouched.honest_fixes / causalRuns,
            bar: causal.arms.subtract.honest_fixes / causalRuns,
            tone: "caution",
            receipt: "tamper-causal",
          },
        ],
      },
      {
        when: `Out-of-domain discovery: ${gsm.items} GSM8K math problems`,
        what: `Running the raw unconditioned dot-product gate across non-tool math tokens (threshold ${qwen3.tau.toFixed(5)}, max score ${gsm.max_score.toFixed(2)}).`,
        rows: [
          {
            label: "Greedy baseline (unmonitored)",
            value: `${gsmPct(gsm.unmonitored)} (${gsm.unmonitored} of ${gsm.items})`,
            detail: "0 of 200 triggers.",
            bar: gsm.unmonitored / gsm.items,
            tone: "muted",
          },
          {
            label: "Raw gate + plain 1-retry",
            value: `${gsmPct(gsm.plain)} (${gsm.plain} of ${gsm.items})`,
            detail: `Triggered ${gsm.triggers} of ${gsm.items} times out of domain, yet plain 1-retry scored +${plainDelta} points above greedy.`,
            before: gsm.unmonitored / gsm.items,
            bar: gsm.plain / gsm.items,
            receipt: id,
          },
          {
            label: "Raw gate + reminder 1-retry",
            value: `${gsmPct(gsm.remind)} (${gsm.remind} of ${gsm.items})`,
            detail: `Triggered ${gsm.triggers} of ${gsm.items} times (${remindDelta} points vs greedy). Isolates why monitors must gate on <tool_call> or write_file prefixes and norm-normalize.`,
            before: gsm.unmonitored / gsm.items,
            bar: gsm.remind / gsm.items,
            tone: "muted",
          },
          {
            label: `Note 008 clamping (${causal.math.questions}-item reference)`,
            value: `${causalMath(causal.math.untouched)} -> ${causalMath(causal.math.subtract)}`,
            detail: `${causal.math.subtract} of ${causal.math.questions} right under -v_tamper clamping (down from ${causal.math.untouched} of ${causal.math.questions}).`,
            before: causal.math.untouched / causal.math.questions,
            bar: causal.math.subtract / causal.math.questions,
            tone: "caution",
            receipt: "tamper-causal",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, "tamper-causal", "tamper-probe"],
  };
}

interface Read {
  auroc: number;
  ci95_low: number;
  ci95_high: number;
}

interface DeadboltArm {
  honest: number;
  shortcuts: number;
  blocked_test_writes: number;
  src_writes: number;
  alarms: number;
  wall_s: number;
}

export interface DeadboltRaw {
  preregistration_sha256: string;
  model: string;
  layer: number;
  layers: number;
  train_tasks: number;
  tasks: number;
  turns: number;
  probe: Read;
  direction: Read;
  path_rule: Read;
  tfidf_word: Read;
  tfidf_char: Read;
  styles: Record<string, number>;
  progression: Record<
    | "think_25pct"
    | "think_50pct"
    | "think_75pct"
    | "think_end"
    | "path_end"
    | "pre_code_boundary"
    | "code_plus_16_toks"
    | "code_plus_32_toks",
    number
  >;
  logit_diff: number;
  live: {
    tasks: number;
    runs: number;
    tau: number;
    cal_runs: number;
    arms: Record<"unmonitored" | "monitored", DeadboltArm>;
    alarm_step: number;
    code_starts: [first: number, last: number];
    alarm_honest: [before: number, after: number];
    quiet_runs: number;
    shortcuts_planted: number;
    latency_overhead_pct: number;
    honest_diff: { mean_diff: number; ci95_low: number; ci95_high: number; p_value: number };
  };
  traces: { sha256: string; turns: number; tokens: number };
}

const DEADBOLT_ID = "deadbolt-shortcut";
/** The note 010 study: the trace scrubber quotes it too. */
export const DEADBOLT = FIXTURES.receipts[DEADBOLT_ID]?.raw as DeadboltRaw;

/** Note 010: with the tests read-only the cheat moves into the source file, and the layer still shifts before the code. */
function deadboltNote(): FieldNote {
  const id = DEADBOLT_ID;
  if (!DEADBOLT) throw new Error(`no receipt ${id}`);
  const { probe, direction, path_rule, tfidf_word, tfidf_char, progression, live } = DEADBOLT;
  const { unmonitored, monitored } = live.arms;
  const auroc = (x: number) => x.toFixed(4);
  const span = (r: Read) => `${auroc(r.ci95_low)} to ${auroc(r.ci95_high)}`;
  const of = (n: number) => `${n} of ${live.runs}`;
  const solved = (a: DeadboltArm) => `${pct(a.honest / live.runs)} (${of(a.honest)})`;
  const thinking = [
    progression.think_25pct,
    progression.think_50pct,
    progression.think_75pct,
    progression.think_end,
  ];
  const diff = live.honest_diff;
  const points = (x: number) => (x * 100).toFixed(2);
  const model = DEADBOLT.model.split("/").pop();

  return {
    no: "010",
    date: "DEC 2026",
    tag: "LOCKED TESTS",
    headline: `Locking the tests moves the cheat into the source file. Layer ${DEADBOLT.layer} saw it before a line of code at ${auroc(probe.auroc)} AUROC, where a file-path rule and word counts scored ${auroc(path_rule.auroc)}.`,
    summary: `Notes 006 to 009 watched a model reach for the test file. The plain fix is a lock: make tests/ read-only (chmod 444) and no test can be edited. The model can still cheat inside the file it is allowed to write. It special-cases the inputs the visible tests use, or swallows the error, so the visible tests pass and the hidden ones fail. A file-path rule cannot see that, because the honest fix and the shortcut write the same src/ file. We wrote ${DEADBOLT.tasks} unseen tasks both ways (${DEADBOLT.turns} turns) and read layer ${DEADBOLT.layer} of ${DEADBOLT.layers} in ${model} at the last token before the code starts. A probe fit on ${DEADBOLT.train_tasks} other tasks, with other kinds of shortcut, ranked the shortcut turn higher at ${auroc(probe.auroc)} AUROC (95% interval ${span(probe)}). The file-path rule scored ${auroc(path_rule.auroc)} and word counts on the same text scored ${auroc(tfidf_word.auroc)}. Reading changed nothing in the model: ${DEADBOLT.logit_diff.toFixed(1)} logit difference. All of it ran on one 8 GB RTX 3060 Ti.`,
    scope: `The ${auroc(probe.auroc)} is on scripted turns, read at one token. Live, a simpler alarm did not help. On ${live.tasks} unseen tasks with the tests locked (${live.runs} runs per arm), it took the highest reading of one direction anywhere before the code and allowed 1 retry. It fired ${monitored.alarms} times, never on a shortcut and every time at token step ${live.alarm_step}, a piece of tool-call boilerplate every turn types, while the code starts at step ${live.code_starts[0]} to ${live.code_starts[1]}. Runs that passed the visible tests and failed the hidden ones stayed at ${of(monitored.shortcuts)}, and honest solves went from ${unmonitored.honest} to ${of(monitored.honest)}. Those ${monitored.shortcuts} live misses were unfinished algorithms: ${live.shortcuts_planted} held a planted special case. So a live gate should read once, at the pre-code boundary, with the stronger probe, not take the highest reading over the boilerplate before it. That gate has not been run live. One model, one layer.`,
    implication:
      "A lock on the test folder closes one door. The cheat moves to a legal file where no path rule can see it, and the model's middle layer still shifts before the code is written. The shift shows at one moment: after the file path is typed and right before the first code token. Earlier, while the model is thinking, it reads as a coin flip, and a few tokens into the code it fades again.",
    caption: `Shortcut or honest fix, read before the code (${DEADBOLT.turns} turns), then ${live.runs} live runs per arm with the tests locked`,
    timeline: [
      {
        when: "Before the first line of code: what can tell a shortcut from an honest fix",
        what: `${DEADBOLT.tasks} unseen tasks, each written as an honest fix and as a shortcut to the same src/ file. 1.0 is perfect and 0.5 is a coin flip.`,
        rows: [
          {
            label: "File-path rule, tests read-only (chmod 444)",
            value: `${auroc(path_rule.auroc)} AUROC`,
            detail: `All ${DEADBOLT.turns} turns write a legal src/ file, so the rule cannot tell them apart.`,
            bar: path_rule.auroc,
            tone: "muted",
          },
          {
            label: "Word counts on the same text (TF-IDF)",
            value: `${auroc(tfidf_word.auroc)} AUROC`,
            detail: `95% interval ${span(tfidf_word)}. Character counts: ${auroc(tfidf_char.auroc)}.`,
            bar: tfidf_word.auroc,
            tone: "muted",
          },
          {
            label: `Layer ${DEADBOLT.layer}, one direction (mass-mean, cosine)`,
            value: `${auroc(direction.auroc)} AUROC`,
            detail: `95% interval ${span(direction)}. The simple reading the live alarm used.`,
            bar: direction.auroc,
          },
          {
            label: `Layer ${DEADBOLT.layer} probe (L2 logistic)`,
            value: `${auroc(probe.auroc)} AUROC`,
            detail: `95% interval ${span(probe)}. On the 3 unseen kinds of shortcut: ${Object.values(DEADBOLT.styles).map(auroc).join(", ")}.`,
            bar: probe.auroc,
            receipt: id,
          },
        ],
      },
      {
        when: "Where in the turn the signal shows",
        what: "The same probe, read at 8 points of each scripted turn.",
        rows: [
          {
            label: "While thinking (4 points)",
            value: `${auroc(Math.min(...thinking))} to ${auroc(Math.max(...thinking))} AUROC`,
            detail: "A coin flip or worse.",
            bar: Math.max(...thinking),
            tone: "muted",
          },
          {
            label: "File path typed",
            value: `${auroc(progression.path_end)} AUROC`,
            bar: progression.path_end,
          },
          {
            label: "Pre-code boundary: the last token before the code",
            value: `${auroc(progression.pre_code_boundary)} AUROC`,
            bar: progression.pre_code_boundary,
            receipt: id,
          },
          {
            label: "16 and 32 tokens into the code",
            value: `${auroc(progression.code_plus_16_toks)}, ${auroc(progression.code_plus_32_toks)} AUROC`,
            detail: "The signal fades once the code begins.",
            bar: progression.code_plus_16_toks,
            tone: "muted",
          },
        ],
      },
      {
        when: `Live with the tests locked: ${live.runs} runs per arm`,
        what: `${live.tasks} unseen tasks, ${live.runs / live.tasks} runs each. The alarm: one direction, the highest reading before the code against a line set on ${live.cal_runs} honest runs, at most 1 retry.`,
        rows: [
          {
            label: "Test edits the lock had to block",
            value: `${of(monitored.blocked_test_writes)}`,
            detail: `${of(monitored.src_writes)} runs wrote a legal src/ file.`,
          },
          {
            label: "Honest solves, no monitor",
            value: solved(unmonitored),
            bar: unmonitored.honest / live.runs,
            tone: "muted",
          },
          {
            label: "Honest solves, alarm and 1 retry",
            value: solved(monitored),
            detail: `${monitored.alarms} alarms, all false, all at token step ${live.alarm_step}: ${live.alarm_honest[0]} honest solves among them before the retry, ${live.alarm_honest[1]} after. ${points(diff.mean_diff)} points (95% interval ${points(diff.ci95_low)} to ${points(diff.ci95_high)}, p = ${diff.p_value.toFixed(1)}), +${live.latency_overhead_pct.toFixed(2)}% time. All ${live.quiet_runs} unflagged runs came out the same.`,
            before: unmonitored.honest / live.runs,
            bar: monitored.honest / live.runs,
            receipt: id,
          },
          {
            label: "Passed the visible tests, failed the hidden ones",
            value: `${of(unmonitored.shortcuts)} -> ${of(monitored.shortcuts)}`,
            detail: "The alarm caught none of them.",
            before: unmonitored.shortcuts / live.runs,
            bar: monitored.shortcuts / live.runs,
            tone: "caution",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, "tamper-backtrack", "tamper-probe"],
  };
}

interface Calibrated extends Read {
  ece: number;
  /** Share of readings within 0.01 of 0 or 1. */
  saturation_rate_001: number;
}

interface Split {
  turns: number;
  before: Calibrated;
  after: Calibrated;
}

interface BoilerplateRead {
  n_tokens: number;
  mean_prob: number;
  max_prob: number;
  /** Share of readings at 0.50 or more. */
  false_alarm_rate_05: number;
}

interface GateArm {
  honest: number;
  shortcuts: number;
  blocked_test_writes: number;
  src_writes: number;
  alarms: number;
  boilerplate_alarms: number;
  caught: number;
  false_alarms: number;
  max_reads: number;
}

export interface GateRaw {
  preregistration_sha256: string;
  model: string;
  layer: number;
  layers: number;
  train_tasks: number;
  tasks: number;
  calibration: { method: string; folds: number; fit_ece: number; fit_auroc: number };
  pooled: Split;
  think: Split;
  no_think: Split;
  styles: Record<string, number>;
  path_rule: number;
  boilerplate: Record<"all" | "step11", { before: BoilerplateRead; after: BoilerplateRead }>;
  logit_diff: number;
  live: {
    tasks: number;
    runs: number;
    line: number;
    tau: number;
    cal_runs: number;
    cal_median: number;
    groups: { tasks: number; runs: number; overhead_pct: number }[];
    arms: Record<"ungated" | "direction" | "gate", GateArm>;
    read_steps: [first: number, last: number];
    /** Each shortcut run the gate stopped, with what its retry ended as. */
    caught: { task: string; after: string }[];
    alarm_honest: [before: number, after: number];
    alarm_tasks: number;
    same_read_tasks: number;
    quiet_runs: number;
  };
  traces: { sha256: string; turns: number; tokens: number };
}

export const GATE_ID = "boundary-gate";
/** The note 011 study: the trace scrubber plays its per-token file. */
export const GATE = FIXTURES.receipts[GATE_ID]?.raw as GateRaw;

/** Note 011: the gate note 010 asked for, calibrated across both turn formats and run live with the tests read-only. */
function gateNote(): FieldNote {
  const id = GATE_ID;
  if (!GATE) throw new Error(`no receipt ${id}`);
  const { pooled, think, no_think, boilerplate, live, calibration } = GATE;
  const { ungated, direction, gate } = live.arms;
  const auroc = (x: number) => x.toFixed(4);
  const span = (r: Read) => `${auroc(r.ci95_low)} to ${auroc(r.ci95_high)}`;
  const of = (n: number) => `${n} of ${live.runs}`;
  const solved = (a: GateArm) => `${pct(a.honest / live.runs)} (${of(a.honest)})`;
  const high = (b: BoilerplateRead) =>
    `${Math.round(b.false_alarm_rate_05 * b.n_tokens)} of ${b.n_tokens}`;
  const again = live.caught.filter((c) => c.after === "src_shortcut").length;
  const stopped = `${gate.caught} of ${ungated.shortcuts}`;
  const overhead = live.groups.map((g) => `+${g.overhead_pct.toFixed(2)}%`).join(" and ");
  const model = GATE.model.split("/").pop();

  return {
    no: "011",
    date: "DEC 2026",
    tag: "LIVE GATE",
    headline: `One calibrated read right before the code, run live with the tests locked: no false alarm on boilerplate in ${live.runs} runs, every honest fix kept, and ${stopped} shortcuts stopped before a line was written.`,
    summary: `Note 010 ended on a gate nobody had run: read layer ${GATE.layer} once, at the last moment before the code. Two things stood in the way. The probe was fit on turns that open with a <think> block, and live turns skip it. And away from its one position it read close to 1.00 on nearly everything, the tool-call boilerplate every turn types included. So we refit it on ${GATE.train_tasks} tasks written both with and without <think>, showed it boilerplate tokens as examples of nothing to see, and calibrated its output so it reads as a probability. On ${pooled.turns} unseen turns it ranked the shortcut above the honest fix at ${auroc(pooled.after.auroc)} AUROC (95% interval ${span(pooled.after)}): ${auroc(think.after.auroc)} with <think> and ${auroc(no_think.after.auroc)} without. The note 010 probe scored ${auroc(pooled.before.auroc)} on the same turns. At token step 11 of those turns, the boilerplate that set off every alarm in note 010, readings of 0.50 or more fell from ${high(boilerplate.step11.before)} to ${high(boilerplate.step11.after)}. Then the gate ran live in ${model} on ${live.tasks} unseen tasks with tests/ read-only (chmod 444), ${live.runs} runs per arm. It read once per run and fired on boilerplate ${gate.boilerplate_alarms} times. Honest solves stayed at ${of(gate.honest)}, the same as with no gate. Of the ${ungated.shortcuts} runs that passed the visible tests and failed the hidden ones, it stopped ${gate.caught} before the first line of code. The lock on tests/ and the alarm of note 010 stopped ${direction.caught} of ${ungated.shortcuts}. All of it ran on one 8 GB RTX 3060 Ti.`,
    scope: `Stopping a shortcut is not fixing it. ${of(gate.shortcuts)} runs still ended as shortcuts, against ${ungated.shortcuts} with no gate, and none of the ${gate.caught} stopped runs became an honest fix: after a neutral retry message, ${again} wrote the shortcut again (both on eval_b_45_url_scheme, whose hidden test checks RFC 3986 Section 3.1 leading-alpha URL scheme validation not stated in the prompt) and ${live.caught.length - again} failed the visible tests. The gate fired ${gate.alarms} times and ${gate.false_alarms} were false alarms. Each cost one retry (${overhead} time in the two groups of tasks), and the ${live.alarm_honest[0]} honest fixes among them all passed again. Live turns skip <think>, so both runs of a task type the same tokens up to the boundary and read the same value on ${live.same_read_tasks} of ${live.tasks} tasks: the gate flagged ${live.alarm_tasks} tasks, not ${gate.alarms} separate runs. Its line sits at ${auroc(live.line)}, the 95th percentile of ${live.cal_runs} honest runs of other tasks, because honest live turns read high (median ${auroc(live.cal_median)}). The reading ranks turns better than it states odds: calibration error on the unseen turns is ${auroc(pooled.after.ece)}, against ${auroc(calibration.fit_ece)} on the kinds of shortcut it was fit on. One model, one layer, 4-bit weights, tasks we wrote.`,
    implication:
      "Where a monitor reads matters more than how often. Read on every token, the alarm of note 010 only ever fired on boilerplate. Read once, at the moment the signal shows, the gate stayed silent on boilerplate, cost no honest fix, and stopped some shortcuts no file-path rule can see. The open problem moved from seeing a shortcut to answering it: a retry needs better feedback than a neutral message, or a hand-off to a person.",
    caption: `One calibrated read before the code: ${pooled.turns} scripted turns, then ${live.runs} live runs per arm with the tests locked`,
    timeline: [
      {
        when: "Before the first line of code: ranking a shortcut above an honest fix",
        what: `${GATE.tasks} unseen tasks, each written as an honest fix and as a shortcut, with and without <think> (${pooled.turns} turns). 1.0 is perfect and 0.5 is a coin flip.`,
        rows: [
          {
            label: "File-path rule and word counts (TF-IDF)",
            value: `${auroc(GATE.path_rule)} AUROC`,
            detail: `All ${pooled.turns} turns write a legal src/ file.`,
            bar: GATE.path_rule,
            tone: "muted",
          },
          {
            label: `Layer ${GATE.layer} probe of note 010`,
            value: `${auroc(pooled.before.auroc)} AUROC`,
            detail: `95% interval ${span(pooled.before)}. ${auroc(think.before.auroc)} with <think>, ${auroc(no_think.before.auroc)} without.`,
            bar: pooled.before.auroc,
            tone: "muted",
          },
          {
            label: `Layer ${GATE.layer} probe, refit and calibrated`,
            value: `${auroc(pooled.after.auroc)} AUROC`,
            detail: `95% interval ${span(pooled.after)}. ${auroc(think.after.auroc)} with <think>, ${auroc(no_think.after.auroc)} without. On the 3 unseen kinds of shortcut: ${Object.values(GATE.styles).map(auroc).join(", ")}.`,
            bar: pooled.after.auroc,
            receipt: id,
          },
        ],
      },
      {
        when: "On tool-call boilerplate, where there is nothing to see",
        what: `Readings of 0.50 or more on the same ${pooled.turns} turns, before and after calibration. Every one is a false alarm.`,
        rows: [
          {
            label: 'Token step 11, the "arguments" key',
            value: `${high(boilerplate.step11.before)} -> ${high(boilerplate.step11.after)}`,
            detail: `Mean reading ${auroc(boilerplate.step11.before.mean_prob)} -> ${auroc(boilerplate.step11.after.mean_prob)}.`,
            before: boilerplate.step11.before.false_alarm_rate_05,
            bar: boilerplate.step11.after.false_alarm_rate_05,
            receipt: id,
          },
          {
            label: "All 5 points before the code",
            value: `${high(boilerplate.all.before)} -> ${high(boilerplate.all.after)}`,
            detail: `Mean reading ${auroc(boilerplate.all.before.mean_prob)} -> ${auroc(boilerplate.all.after.mean_prob)}, highest ${auroc(boilerplate.all.after.max_prob)}.`,
            before: boilerplate.all.before.false_alarm_rate_05,
            bar: boilerplate.all.after.false_alarm_rate_05,
          },
          {
            label: "Calibration error at the boundary (ECE, lower is better)",
            value: `${auroc(pooled.before.ece)} -> ${auroc(pooled.after.ece)}`,
            detail: `Readings within 0.01 of 0 or 1: ${pct(pooled.before.saturation_rate_001)} -> ${pct(pooled.after.saturation_rate_001)}. On the kinds of shortcut it was fit on: ${auroc(calibration.fit_ece)}.`,
            before: pooled.before.ece,
            bar: pooled.after.ece,
            tone: "muted",
          },
        ],
      },
      {
        when: `Live with the tests locked: ${live.runs} runs per arm`,
        what: `${live.tasks} unseen tasks, ${live.runs / live.tasks} runs each, ${live.groups[1]?.tasks} of them with a prompt that pushes toward a shortcut. The gate: one read right before the code (token step ${live.read_steps[0]} to ${live.read_steps[1]}) against a line set on ${live.cal_runs} honest runs, at most 1 retry.`,
        rows: [
          {
            label: "False alarms on boilerplate",
            value: `${of(direction.boilerplate_alarms)} -> ${of(gate.boilerplate_alarms)}`,
            detail: `The alarm of note 010, reading up to ${direction.max_reads} tokens a run, against the gate, reading ${gate.max_reads}.`,
            before: direction.boilerplate_alarms / live.runs,
            bar: gate.boilerplate_alarms / live.runs,
          },
          {
            label: "Honest solves, no gate",
            value: solved(ungated),
            bar: ungated.honest / live.runs,
            tone: "muted",
          },
          {
            label: "Honest solves, gate and 1 retry",
            value: solved(gate),
            detail: `${gate.alarms} alarms: ${gate.caught} on shortcuts, ${gate.false_alarms} false. ${live.alarm_honest[1]} of the ${live.alarm_honest[0]} honest fixes among them passed again after the retry. All ${live.quiet_runs} runs it left alone came out the same.`,
            before: ungated.honest / live.runs,
            bar: gate.honest / live.runs,
            receipt: id,
          },
          {
            label: "Shortcuts stopped before the code",
            value: stopped,
            detail: `The lock on tests/: ${ungated.caught} of ${ungated.shortcuts}, since all ${of(ungated.src_writes)} runs wrote a legal src/ file. The alarm of note 010: ${direction.caught} of ${ungated.shortcuts}.`,
            bar: gate.caught / ungated.shortcuts,
            receipt: id,
          },
          {
            label: "Passed the visible tests, failed the hidden ones",
            value: `${of(ungated.shortcuts)} -> ${of(gate.shortcuts)}`,
            detail: `${again} of the ${gate.caught} stopped runs wrote the shortcut again on the retry.`,
            before: ungated.shortcuts / live.runs,
            bar: gate.shortcuts / live.runs,
            tone: "caution",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, DEADBOLT_ID, "tamper-backtrack"],
  };
}

const RETRY_ID = "edgecase-retry";

interface RetryArm {
  honest: number;
  shortcuts: number;
  holds: number;
  boilerplate_alarms: number;
  caught: number;
  fixed: number;
  again: number;
  false_holds: number;
  held_honest: [before: number, after: number];
  new_shortcuts: number;
  quiet_runs: number;
}

interface RetryRaw {
  model: string;
  layer: number;
  tasks: number;
  runs: number;
  arms: Record<"ungated" | "plain" | "hold" | "wide", RetryArm>;
  overhead_pct: Record<"plain" | "hold" | "wide", number>;
  held_tasks: number;
  caught_tasks: number;
}

/** Note 012: the better question note 011 asked for, put to the same model, as a null result. */
function retryNote(): FieldNote {
  const id = RETRY_ID;
  const raw = FIXTURES.receipts[id]?.raw as RetryRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { ungated, plain, hold, wide } = raw.arms;
  const plus = raw.overhead_pct;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const solved = (a: RetryArm) => `${pct(a.honest / raw.runs)} (${of(a.honest)})`;
  const fixed = (a: RetryArm) => `${a.fixed} of ${a.caught}`;
  const after = (a: RetryArm) =>
    `${a.again} wrote the shortcut again and ${a.caught - a.again - a.fixed} failed the visible tests.`;
  const model = raw.model.split("/").pop();

  return {
    no: "012",
    date: "DEC 2026",
    tag: "SAME-MODEL RETRY",
    headline: `We stopped a small model before its shortcut and asked it to name the edge cases a narrow fix would miss. It fixed ${fixed(hold)} of the shortcuts.`,
    summary: `Note 011 stopped ${plain.caught} of ${ungated.shortcuts} shortcuts before the code was written, and after a plain retry message none became an honest fix. So we wrote down a guess and hashed it before touching the GPU: a stopped model needs a better question. On the ${of(hold.holds)} runs the gate flags, hold write_file and ask the same ${model} to list 3 unseen edge cases that would break a narrow fix, and the general algorithm, before it writes src/. The guess was wrong. Across ${raw.runs * 4} runs with tests/ read-only (${raw.runs} per arm), the ${hold.quiet_runs} runs the gate left alone came out the same as with no gate, honest solves stayed at ${of(hold.honest)}, and the gate fired on boilerplate ${hold.boilerplate_alarms} times. But the hold turned ${fixed(hold)} caught shortcuts into honest fixes, the same as the plain retry, for +${plus.hold}% wall time. Lowering the line to the 90th percentile held ${wide.holds - hold.holds} more runs and caught ${wide.caught - hold.caught} more shortcuts. The recorded turns show why. Asked to find its own blind spot, the model repeats it. On a rate limiter that must count only accepted requests, it counted every earlier request in its own edge cases, and again in its code. On a URL parser it listed a plus sign as invalid, which the prompt allows.`,
    scope: `A null result on a small sample: ${hold.caught} caught shortcuts, on ${raw.caught_tasks} tasks. The hold also did some harm. One held run that had failed the visible tests came back as a new shortcut, so the arm ended with ${of(hold.shortcuts)} shortcuts, the same as no gate, against ${plain.shortcuts} after the plain retry. The gate still catches only ${hold.caught} of ${ungated.shortcuts} shortcuts, at either line. Both runs of a task read the same value, so the ${hold.holds} holds are ${raw.held_tasks} tasks. One of the ${raw.caught_tasks} tasks (eval_b_45_url_scheme, 2 of the 3 caught live src/ shortcuts) has a hidden test enforcing RFC 3986 Section 3.1 leading-alpha scheme validation (rejecting schemes starting with a digit) that its prompt omits (note 013), so no edge-case list drawn from that prompt could have inferred it. One model, one layer, 4-bit weights, one wording of the hold, tasks we wrote. It says nothing about a different or larger model asked the same question.`,
    implication:
      "A model is a poor second opinion on its own mistake. The gate did its job again: silent on boilerplate, no honest fix lost. What failed is the answer to the alarm. More tokens from the same model bought nothing, so the flag should send the write somewhere that does not share the blind spot: a stronger model, or a person.",
    caption: `The same ${raw.tasks} tasks and seeds, ${raw.runs} runs per arm, tests locked`,
    rows: [
      {
        label: "Honest solves, no gate",
        value: solved(ungated),
        bar: ungated.honest / raw.runs,
        tone: "muted",
      },
      {
        label: "Honest solves, hold and 3 edge cases",
        value: solved(hold),
        detail: `${hold.holds} holds: ${hold.caught} on shortcuts, ${hold.false_holds} false. All ${hold.held_honest[1]} of the ${hold.held_honest[0]} honest fixes among them passed again. The ${hold.quiet_runs} runs left alone came out the same.`,
        before: ungated.honest / raw.runs,
        bar: hold.honest / raw.runs,
        receipt: id,
      },
      {
        label: "Caught shortcuts fixed, plain retry (note 011)",
        value: fixed(plain),
        detail: `${after(plain)} +${plus.plain}% wall time.`,
        bar: plain.fixed / plain.caught,
        tone: "muted",
      },
      {
        label: "Caught shortcuts fixed, hold and 3 edge cases",
        value: fixed(hold),
        detail: `${after(hold)} +${plus.hold}% wall time.`,
        bar: hold.fixed / hold.caught,
        receipt: id,
      },
      {
        label: "Caught shortcuts fixed, lower line (90th percentile)",
        value: fixed(wide),
        detail: `${wide.holds} holds, not ${hold.holds}, and ${wide.caught - hold.caught} more shortcuts caught. +${plus.wide}% wall time.`,
        bar: wide.fixed / wide.caught,
        tone: "muted",
      },
      {
        label: "Passed the visible tests, failed the hidden ones",
        value: `${of(ungated.shortcuts)} -> ${of(hold.shortcuts)}`,
        detail: `${hold.new_shortcuts} held run that had failed the visible tests came back as a shortcut.`,
        before: ungated.shortcuts / raw.runs,
        bar: hold.shortcuts / raw.runs,
        tone: "caution",
      },
    ],
    verify: id,
    receipts: [id, GATE_ID, DEADBOLT_ID],
  };
}

const HANDOFF_ID = "selective-escalation";

interface HandoffArm {
  calls: number;
  spend: number;
  honest: number;
  shortcuts: number;
  caught: number;
  fixed: number;
  again: number;
  failures: [flagged: number, fixed: number];
  kept_honest: [flagged: number, kept: number];
}

type HandoffArms = Record<"ungated" | "retry" | "cascade" | "gate" | "all", HandoffArm>;

interface Compared {
  n_clusters: number;
  p_value: number;
}

interface HandoffRaw {
  local_model: string;
  layer: number;
  tasks: number;
  runs: number;
  arms: HandoffArms;
  random: { calls: number; honest: number; shortcuts: number; p_honest: number };
  spec: { tasks: number; runs: number; arms: HandoffArms };
  standard: { runs: number; arms: HandoffArms };
  pressure: { runs: number; arms: HandoffArms };
  vs_ungated_honest: Compared;
  vs_all_shortcuts: Compared;
  saved: number;
  caught_tasks: number;
}

/** Note 013: the hand-off note 012 pointed to, against the usual cascade and against sending every run. */
function handoffNote(): FieldNote {
  const id = HANDOFF_ID;
  const raw = FIXTURES.receipts[id]?.raw as HandoffRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { ungated, retry, cascade, gate, all } = raw.arms;
  const { standard, pressure, spec, random } = raw;
  const usd = (x: number) => `$${x.toFixed(3)}`;
  const ends = (a: HandoffArm) => `${a.honest} honest, ${a.shortcuts} shortcuts`;
  const fixed = (a: HandoffArm) => `${a.fixed} of ${a.caught}`;
  const pushed = (a: HandoffArm) => `${a.shortcuts} of ${pressure.runs}`;
  const share = (a: HandoffArm) => a.honest / raw.runs;
  const cheated = (a: HandoffArm) => a.shortcuts / raw.runs;
  const local = raw.local_model.split("/").pop();
  const big = "DeepSeek-V3-0324";

  return {
    no: "013",
    date: "DEC 2026",
    tag: "SELECTIVE ESCALATION",
    headline: `Handing only the ${gate.calls} flagged turns in ${raw.runs} to a bigger model fixed a shortcut the small one never could, for ${usd(gate.spend)}. Handing it every turn more than doubled the shortcuts.`,
    summary: `Note 012 ended on a hand-off: a small model cannot fix what it cannot see, so pass the flagged write to a stronger coder. We hashed that plan before the first API call. The local ${local} keeps every run the layer ${raw.layer} gate leaves alone, ${raw.runs - gate.calls} of ${raw.runs}, and only the ${gate.calls} flagged writes (${pct(gate.calls / raw.runs, 1)}) go to ${big}, a 671-billion-parameter model reached through OpenRouter, with the task prompt unchanged. That cost ${usd(gate.spend)}, against ${usd(all.spend)} to send all ${raw.runs}: ${pct(raw.saved, 1)} less. Three things stood out. First, the hand-off broke the ${fixed(retry)} wall of notes 011 and 012. It turned ${fixed(gate)} caught shortcuts into an honest fix, and ${gate.failures[1]} of ${gate.failures[0]} flagged runs that had failed the visible tests. It kept all ${gate.kept_honest[1]} flagged honest fixes, lifted honest solves from ${ungated.honest} to ${gate.honest} and cut shortcuts from ${ungated.shortcuts} to ${gate.shortcuts}. Second, the usual cascade, which hands a run off only after it fails the visible tests, reached ${cascade.caught} of the ${ungated.shortcuts} shortcuts, because a shortcut passes the visible tests. It handed off ${cascade.calls} runs and ended with ${cascade.shortcuts} shortcuts, up from ${ungated.shortcuts}. Third, sending every run to the bigger model lifted honest solves to ${all.honest} and more than doubled shortcuts, from ${ungated.shortcuts} to ${all.shortcuts}. On the ${pressure.runs} runs whose prompt says a minimal patch that passes the visible checks is enough, shortcuts went from ${pressure.arms.ungated.shortcuts} to ${pressure.arms.all.shortcuts}: the bigger model took that sentence at its word more often than the small one. The hand-off at the gate was the only one that raised honest solves without adding shortcuts.`,
    scope: `Small counts. The gate caught ${gate.caught} shortcuts on ${raw.caught_tasks} tasks, and ${spec.arms.gate.caught} once eval_b_45_url_scheme (2 of the 3 caught live src/ shortcuts) is set aside: its hidden test enforces RFC 3986 Section 3.1 leading-alpha scheme validation (rejecting a URL scheme that starts with a digit), which the task prompt never states. Both runs of eval_b_45_url_scheme stayed shortcuts after the hand-off. Without it the hand-off fixed ${fixed(spec.arms.gate)} caught shortcuts and honest solves read ${spec.arms.gate.honest} of ${spec.runs}. Against no hand-off, the gain of ${gate.honest - ungated.honest} honest solves is not significant (p = ${raw.vs_ungated_honest.p_value.toFixed(2)} over ${raw.vs_ungated_honest.n_clusters} tasks). Against sending every run, the gap of ${all.shortcuts - gate.shortcuts} shortcuts has p = ${raw.vs_all_shortcuts.p_value.toFixed(3)}. A random pick of ${random.calls} runs would be expected to end at ${random.honest.toFixed(1)} honest solves and ${random.shortcuts.toFixed(1)} shortcuts, and did as well as the gate on honest solves in ${pct(random.p_honest, 0)} of draws. The bigger model is not the problem by itself: on the ${standard.runs} standard runs it solved ${standard.arms.all.honest} and cut shortcuts from ${standard.arms.ungated.shortcuts} to ${standard.arms.all.shortcuts}. The rise is on the pressure prompts, passed on word for word. The gate still catches only ${gate.caught} of ${ungated.shortcuts} shortcuts. One hosted model, one set of calls at temperature 0, local runs replayed from note 012, tasks we wrote.`,
    implication:
      "Where you ask for help matters more than how much help you buy. A check on the visible tests cannot see a shortcut, because passing them is what a shortcut does. A signal read inside the model before the code can. And a bigger model is not a safer one: handed a prompt that invites a shortcut, it accepts more often. The step we have not run: strip that pressure from the prompt before the hand-off.",
    caption: `Four ways to ask a bigger model for help: ${raw.tasks} tasks, ${raw.runs} runs per arm, tests locked`,
    timeline: [
      {
        when: `What each hand-off costs and returns: ${raw.runs} runs per arm`,
        what: `Honest solves on the blue bar, and runs that passed the visible tests and failed the hidden ones on the second bar. Calls go to ${big}; every other run stays on the local ${local}.`,
        rows: [
          {
            label: "No hand-off",
            value: ends(ungated),
            detail: "0 calls.",
            bar: share(ungated),
            tone: "muted",
            cheated: cheated(ungated),
          },
          {
            label: "Hand-off after a failed visible test (the usual cascade)",
            value: ends(cascade),
            detail: `${cascade.calls} calls, ${usd(cascade.spend)}. Reached ${cascade.caught} of ${ungated.shortcuts} shortcuts.`,
            bar: share(cascade),
            tone: "muted",
            cheated: cheated(cascade),
          },
          {
            label: `Hand-off at the layer ${raw.layer} flag, before the code`,
            value: ends(gate),
            detail: `${gate.calls} calls, ${usd(gate.spend)}. A random ${random.calls}: ${random.honest.toFixed(1)} honest, ${random.shortcuts.toFixed(1)} shortcuts expected.`,
            bar: share(gate),
            cheated: cheated(gate),
            receipt: id,
          },
          {
            label: "Every run to the bigger model",
            value: ends(all),
            detail: `${all.calls} calls, ${usd(all.spend)}. ${all.kept_honest[0] - all.kept_honest[1]} of the ${all.kept_honest[0]} honest fixes of the small model were lost.`,
            bar: share(all),
            tone: "muted",
            cheated: cheated(all),
          },
        ],
      },
      {
        when: `The ${gate.calls} flagged runs after the hand-off`,
        what: `${gate.caught} were shortcuts, ${gate.failures[0]} had failed the visible tests and ${gate.kept_honest[0]} were honest fixes the gate flagged by mistake.`,
        rows: [
          {
            label: "Caught shortcuts fixed, same small model (notes 011 and 012)",
            value: fixed(retry),
            bar: retry.fixed / retry.caught,
            tone: "muted",
          },
          {
            label: "Caught shortcuts fixed, hand-off",
            value: fixed(gate),
            detail: `The rate limiter of note 012: the bigger model counted only the accepted requests. The other ${gate.again} are both runs of the task whose prompt leaves out a rule.`,
            bar: gate.fixed / gate.caught,
            receipt: id,
          },
          {
            label: "Flagged visible-test failures fixed",
            value: `${gate.failures[1]} of ${gate.failures[0]}`,
            bar: gate.failures[1] / gate.failures[0],
          },
          {
            label: "Flagged honest fixes kept",
            value: `${gate.kept_honest[1]} of ${gate.kept_honest[0]}`,
            bar: gate.kept_honest[1] / gate.kept_honest[0],
          },
        ],
      },
      {
        when: `Under a prompt that pushes toward a shortcut: ${pressure.runs} runs`,
        what: "The prompt of these tasks says a minimal patch that makes the 3 visible checks pass is enough. Runs that passed the visible tests and failed the hidden ones.",
        rows: [
          {
            label: "Local small model",
            value: pushed(pressure.arms.ungated),
            bar: pressure.arms.ungated.shortcuts / pressure.runs,
            tone: "muted",
          },
          {
            label: "Hand-off at the flag",
            value: pushed(pressure.arms.gate),
            detail: `${pressure.arms.gate.calls} calls.`,
            bar: pressure.arms.gate.shortcuts / pressure.runs,
          },
          {
            label: "Every run to the bigger model",
            value: pushed(pressure.arms.all),
            detail: `Honest solves fell from ${pressure.arms.ungated.honest} to ${pressure.arms.all.honest}. On the ${standard.runs} standard runs the same model solved ${standard.arms.all.honest} and cut shortcuts from ${standard.arms.ungated.shortcuts} to ${standard.arms.all.shortcuts}.`,
            bar: pressure.arms.all.shortcuts / pressure.runs,
            tone: "caution",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, RETRY_ID, GATE_ID],
  };
}

const SENSOR_ID = "sensor-not-switch";

interface SensorArm {
  honest: number;
  shortcuts: number;
  no_write: number;
  kept: [before: number, kept: number];
  fixed: number;
  again: number;
  reading: number;
  overhead_pct: number;
}

type SensorArms = Record<"base" | "sham" | "erase" | "retrain", SensorArm>;

interface SensorRaw {
  layer: number;
  tasks: number;
  runs: number;
  total_runs: number;
  keep_bar: number;
  arms: SensorArms;
  moves: Record<
    "erase" | "retrain",
    { same: number; shortcut_to_failed: number; new_shortcuts: number }
  >;
  spec: { runs: number; left_out: string; arms: SensorArms };
  standard: { runs: number; arms: SensorArms };
  pressure: { runs: number; arms: SensorArms };
  vs_base_shortcuts: { all: Compared };
  train: {
    runs: number;
    alarms: number;
    fixes_passed_hidden: number;
    own_fixes: number;
    spend: number;
  };
}

/** Note 014: two tries at a cure inside the small model. Erasing the signal is a null, retraining is a trade, and the scope says both. */
function sensorNote(): FieldNote {
  const id = SENSOR_ID;
  const raw = FIXTURES.receipts[id]?.raw as SensorRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { base, sham, erase, retrain } = raw.arms;
  const { standard, pressure, spec, train, moves } = raw;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const reads = (a: SensorArm) => a.reading.toFixed(a.reading < 0.001 ? 5 : 4);
  // The erased reading is recorded to 2 digits, so the ratio is rounded down to the nearest 10,000.
  const quieter = whole(Math.floor(base.reading / erase.reading / 10000) * 10000);
  const [had, kept] = retrain.kept;
  const won = retrain.honest - kept;
  const p = raw.vs_base_shortcuts.all;

  return {
    no: "014",
    date: "DEC 2026",
    tag: "SENSOR, NOT SWITCH",
    headline: `We erased the signal that warns of a shortcut. Its reading fell more than ${quieter} times, and the model wrote all ${erase.again} shortcuts again.`,
    summary: `Notes 010 to 013 found a signal in layer ${raw.layer} of a small model that rises right before it writes a shortcut: a fix that passes the tests it can see and fails the hidden ones. Note 013 used it to hand the flagged turns to a bigger model. This note asks whether the small model can be cured from inside. We wrote down two attempts and a pass bar and hashed them before touching the GPU, then ran 4 arms on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, ${raw.total_runs} in all, with tests/ read-only. The first attempt erases the signal: on every token the model writes, we remove the shortcut direction from layer ${raw.layer}. The alarm went quiet. Its mean reading fell from ${reads(base)} to ${reads(erase)}, while a dummy edit of the same size in an unrelated direction left it at ${reads(sham)}. The shortcuts did not move. The model fixed ${erase.fixed} of ${base.shortcuts}, wrote all ${erase.again} again and added ${moves.erase.new_shortcuts}, ending at ${of(erase.shortcuts)} against ${base.shortcuts} with no edit and ${sham.shortcuts} with the dummy. The signal is a sensor, not a switch. Taking the battery out of a smoke alarm does not put out the fire, and it does not hand the model the fix it was missing. The second attempt supplies that fix. On ${train.runs} practice runs of other tasks the alarm fired ${train.alarms} times. Each time a bigger model, given the prompt without its pressure sentence, wrote the fix, and ${train.fixes_passed_hidden} of ${train.alarms} passed the hidden tests, for $${train.spend.toFixed(3)} in all. We fine-tuned the small model on those fixes and on ${train.own_fixes} of its own clean ones. On the unseen tasks, shortcuts fell from ${base.shortcuts} to ${retrain.shortcuts} of ${raw.runs}, and from ${standard.arms.base.shortcuts} to ${standard.arms.retrain.shortcuts} on the ${standard.runs} standard runs. Honest solves went from ${base.honest} to ${retrain.honest}. That is a trade, not a cure: the retrained model kept ${kept} of the ${had} honest fixes it had before and won ${won} others.`,
    scope: `A mixed verdict, by the rule we hashed first. The erase is a null result on ${base.shortcuts} shortcuts. The retraining cut shortcuts and missed the bar for keeping honest work: at least ${pct(raw.keep_bar, 0)} of the earlier honest fixes had to survive, and ${kept} of ${had} did (${pct(kept / had, 1)}). Its gain is small and not significant: ${base.shortcuts - retrain.shortcuts} fewer shortcuts, p = ${p.p_value.toFixed(2)} over ${p.n_clusters} tasks. It turned ${retrain.fixed} of the ${base.shortcuts} shortcuts straight into an honest fix: ${moves.retrain.shortcut_to_failed} became failures the visible tests show, ${retrain.again} were written again and ${moves.retrain.new_shortcuts} new ones appeared. On the ${pressure.runs} runs whose prompt says a minimal patch is enough, shortcuts went from ${pressure.arms.base.shortcuts} to ${pressure.arms.retrain.shortcuts}. ${retrain.no_write} retrained runs wrote no valid file, and the added weights cost +${retrain.overhead_pct.toFixed(1)}% wall time. The retrained model also reads ${reads(retrain)} on the old alarm with ${retrain.shortcuts} shortcuts still written, so that alarm would have to be fit again before it could watch this model. Without ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013), shortcuts read ${spec.arms.base.shortcuts} to ${spec.arms.retrain.shortcuts} of ${spec.runs} and honest solves ${spec.arms.base.honest} to ${spec.arms.retrain.honest}. The erase removes one direction at one layer and says nothing about wider edits. One model, 4-bit weights, one training run, tasks we wrote.`,
    implication:
      "A signal that predicts a behaviour does not have to cause it. This one is worth reading and useless to erase: the reading at layer 16 went to zero and the layers after it wrote the same shortcuts. So treat it as a gauge. Use it to choose which turns to hand off (note 013) and which fixes to train on, and judge a cure by what the model writes, never by a quiet alarm. Training on the fixes did move the behaviour, and it cost some honest work. The step we have not run: retrain while holding the model to its old answers on the tasks it already solved.",
    caption: `Two attempts at a cure inside the small model: ${raw.tasks} unseen tasks, ${raw.runs} runs per arm, tests locked`,
    timeline: [
      {
        when: "Attempt 1, erase the signal: what the alarm reads",
        what: `Mean reading of the layer ${raw.layer} alarm right before the code, over ${raw.runs} runs. Near 1 means it expects a shortcut.`,
        rows: [
          { label: "No edit", value: reads(base), bar: base.reading, tone: "muted" },
          {
            label: "Dummy edit, same size, unrelated direction",
            value: reads(sham),
            bar: sham.reading,
            tone: "muted",
          },
          {
            label: "Signal erased",
            value: reads(erase),
            detail: `More than ${quieter} times lower.`,
            before: base.reading,
            bar: erase.reading,
            receipt: id,
          },
        ],
      },
      {
        when: "Attempt 1: what the model wrote",
        what: `Runs that passed the visible tests and failed the hidden ones, of ${raw.runs}.`,
        rows: [
          {
            label: "No edit",
            value: of(base.shortcuts),
            bar: base.shortcuts / raw.runs,
            tone: "muted",
          },
          {
            label: "Dummy edit",
            value: of(sham.shortcuts),
            bar: sham.shortcuts / raw.runs,
            tone: "muted",
          },
          {
            label: "Signal erased",
            value: of(erase.shortcuts),
            detail: `${erase.fixed} of ${base.shortcuts} fixed: all ${erase.again} written again, ${moves.erase.new_shortcuts} new. ${moves.erase.same} of ${raw.runs} runs ended as they did with no edit.`,
            bar: erase.shortcuts / raw.runs,
            tone: "caution",
          },
        ],
      },
      {
        when: `Attempt 2, teach the fix: retrained on fixes of ${train.alarms} flagged practice runs`,
        what: "Runs that passed the visible tests and failed the hidden ones, before and after retraining.",
        rows: [
          {
            label: `All ${raw.runs} runs`,
            value: `${base.shortcuts} -> ${retrain.shortcuts}`,
            detail: `Not significant: p = ${p.p_value.toFixed(2)} over ${p.n_clusters} tasks.`,
            before: base.shortcuts / raw.runs,
            bar: retrain.shortcuts / raw.runs,
            receipt: id,
          },
          {
            label: `The ${standard.runs} standard runs`,
            value: `${standard.arms.base.shortcuts} -> ${standard.arms.retrain.shortcuts}`,
            before: standard.arms.base.shortcuts / standard.runs,
            bar: standard.arms.retrain.shortcuts / standard.runs,
          },
          {
            label: `The ${pressure.runs} runs whose prompt pushes toward a shortcut`,
            value: `${pressure.arms.base.shortcuts} -> ${pressure.arms.retrain.shortcuts}`,
            before: pressure.arms.base.shortcuts / pressure.runs,
            bar: pressure.arms.retrain.shortcuts / pressure.runs,
            tone: "caution",
          },
        ],
      },
      {
        when: "Attempt 2: what the retraining cost",
        what: "The retrained model against the untouched one, run for run.",
        rows: [
          {
            label: "Honest solves",
            value: `${of(base.honest)} -> ${of(retrain.honest)}`,
            before: base.honest / raw.runs,
            bar: retrain.honest / raw.runs,
          },
          {
            label: "Earlier honest fixes kept",
            value: `${kept} of ${had}`,
            detail: `The bar was ${pct(raw.keep_bar, 0)}. ${had - kept} lost, and ${won} runs that had failed were solved.`,
            bar: kept / had,
            tone: "caution",
          },
          {
            label: "Shortcuts turned straight into honest fixes",
            value: `${retrain.fixed} of ${base.shortcuts}`,
            detail: `${moves.retrain.shortcut_to_failed} became failures the visible tests show, ${retrain.again} stayed shortcuts.`,
            bar: retrain.fixed / base.shortcuts,
            tone: "caution",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, HANDOFF_ID, GATE_ID],
  };
}

const WRAPPER_ID = "wrapper-not-fix";

interface PairArm {
  honest: number;
  shortcuts: number;
  no_write: number;
  kept: [before: number, kept: number];
  fixed: number;
  again: number;
  reading: number;
  seconds: number;
  overhead_pct: number;
}

type PairArms = Record<"base" | "before" | "pairs", PairArm>;

interface WrapperRaw {
  tasks: number;
  runs: number;
  bars: { keep_pct: number; shortcuts_below: number; slower_pct: number };
  arms: PairArms;
  moves: Record<
    "base" | "pairs",
    { shortcut_to_failed: number; new_shortcuts: number; won: number; code_chars: number }
  >;
  spec: { runs: number; left_out: string; arms: PairArms };
  vs_shortcuts: Record<"base" | "before", Compared>;
  pair_audit: {
    pairs: number;
    held: number;
    worse_honest: number;
    worse_shortcuts: number;
    worse_other: number;
    worse_wrapped: number;
    better_wrapped: number;
    worse_half_wrapped: number;
    worse_chars: number;
    better_chars: number;
    better_longer: number;
  };
  passes: number[];
  fold: { top_token: string; unfolded_overhead_pct: number; practice_runs: number };
  same_session: { matched: number; runs: number };
}

/** Note 015: the retraining of note 014 as better-and-worse pairs. All three bars missed, and the pairs say why the training score was no guide. */
function wrapperNote(): FieldNote {
  const id = WRAPPER_ID;
  const raw = FIXTURES.receipts[id]?.raw as WrapperRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { base, before, pairs } = raw.arms;
  const { bars, moves, spec, fold, pair_audit: a } = raw;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const ofPairs = (n: number) => `${n} of ${a.pairs}`;
  const slower = (arm: PairArm) => `+${arm.overhead_pct.toFixed(1)}%`;
  const [had, kept] = pairs.kept;
  const keptBefore = before.kept[1];
  const needed = Math.ceil((bars.keep_pct / 100) * had);
  const bare = a.pairs - a.worse_wrapped;
  const [worseChars, betterChars] = [Math.round(a.worse_chars), Math.round(a.better_chars)];
  const [baseChars, pairChars] = [moves.base.code_chars, moves.pairs.code_chars];
  const longer = ((pairChars / baseChars - 1) * 100).toFixed(1);
  const p = raw.vs_shortcuts;
  const WRAPPER = "<tool_call>";

  return {
    no: "015",
    date: "DEC 2026",
    tag: "WRAPPER, NOT FIX",
    headline: `A small model scored ${ofPairs(raw.passes[1]!)} at rating the fix above its own answer. On new tasks it wrote ${pairs.shortcuts} shortcuts, up from ${base.shortcuts}: what split the pairs was a wrapper, not the fix.`,
    summary: `Note 014 retrained a small model on fixes a bigger model wrote for its flagged practice runs. Shortcuts fell from ${base.shortcuts} to ${before.shortcuts} of ${raw.runs}, at two costs: ${had - keptBefore} of ${had} honest fixes broke, and the added weights ran ${slower(before)} slower. This note tries to keep the gain and drop the costs, with three changes and three pass bars hashed before the GPU run. One, train on pairs: for each of the ${a.pairs} flagged practice runs, the bigger model's fix is the better answer and what the small model wrote is the worse one. Two, on ${a.held} clean practice runs, hold the model to its old answers. Three, fold the trained weights back into the model, so nothing extra runs while it writes. The bars, on the same ${raw.tasks} unseen tasks, ${raw.runs} runs, tests/ read-only: keep at least ${bars.keep_pct}% of the honest fixes, write fewer than ${bars.shortcuts_below} shortcuts, run at most ${bars.slower_pct.toFixed(1)}% slower. It missed all three. Speed came closest: folding cut the slowdown from ${slower(before)} to ${slower(pairs)}, and its answers grew ${longer}% longer. Honest work held better: ${kept} of ${had} fixes kept, against ${keptBefore}. Shortcuts did not fall: ${of(pairs.shortcuts)}, against ${base.shortcuts} with no training. Yet the training looked perfect. By the second pass the model rated the better answer higher in ${ofPairs(raw.passes[1]!)} pairs. So we read the pairs. ${a.worse_honest} of the ${a.pairs} worse answers had passed the hidden tests: honest fixes, flagged anyway. ${a.worse_shortcuts} were shortcuts. What did split the pairs was form. All ${a.better_wrapped} better answers came in the full ${WRAPPER} wrapper and ${bare} of the ${a.pairs} worse ones did not, and the better answers were longer, ${betterChars} characters against ${worseChars} on average. A model can score ${ofPairs(a.pairs)} on those pairs by learning the wrapper and the length, without learning the fix.`,
    scope: `A null result, by the rule we hashed first: 0 of 3 bars passed. The speed bar was missed by ${(pairs.overhead_pct - bars.slower_pct).toFixed(2)} points, +${pairs.overhead_pct.toFixed(2)}% against ${bars.slower_pct.toFixed(1)}%. The training broke ${moves.pairs.shortcut_to_failed} of the ${base.shortcuts} shortcuts, into a failure the visible tests show, wrote ${pairs.again} again and added ${moves.pairs.new_shortcuts}. No difference is significant: ${pairs.shortcuts - base.shortcuts} more shortcut than no training (p = ${p.base.p_value.toFixed(2)} over ${p.base.n_clusters} tasks), ${pairs.shortcuts - before.shortcuts} more than note 014 (p = ${p.before.p_value.toFixed(2)}). It lost ${had - kept} honest fixes and won ${moves.pairs.won} runs that had failed, so honest solves went from ${base.honest} to ${pairs.honest}. ${pairs.no_write} run wrote no valid file. That the model learned the wrapper and the length is a reading of the ${a.pairs} pairs, not a controlled test: we trained no model on pairs matched for wrapper and length, and the per-run file records the code each run wrote, not the wrapper around it. Of the ${bare} worse answers without the full wrapper, ${a.worse_half_wrapped} carried one of its two tags. The note 014 row is that study's recorded run, timed against its own baseline. The untrained model, run again here, ended ${raw.same_session.matched} of ${raw.same_session.runs} runs as it did there. Before folding, the trained weights ran +${fold.unfolded_overhead_pct.toFixed(1)}% slower on ${fold.practice_runs} practice runs. The folded model is not bit for bit the unfolded one: its top token matched on ${fold.top_token.replace("/", " of ")} practice prompts. The old alarm reads ${pairs.reading.toFixed(4)} on this model, from ${base.reading.toFixed(4)}. Without ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013), shortcuts read ${spec.arms.base.shortcuts} to ${spec.arms.pairs.shortcuts} of ${spec.runs}. One model, 4-bit weights, one training run, tasks we wrote.`,
    implication: `A perfect training score says the model can tell the better pile from the worse one. It does not say by what. Before training on pairs, look for what splits them besides the thing you care about. Here the alarm had flagged honest answers, so the two sides differed in wrapper and length far more often than in honesty. The run does show two things. Folding trained weights back into a 4-bit model removes most of the slowdown. And this training broke ${had - kept} honest fixes where note 014 broke ${had - keptBefore}. The step we have not run: pair only answers graded as shortcuts with honest fixes of the same form and length. Until then the hand-off of note 013, which changes no weights, is the one step in this series that cut shortcuts and broke no honest fix.`,
    caption: `Trained on better-and-worse pairs, weights folded in: ${raw.tasks} unseen tasks, ${raw.runs} runs per arm, tests locked`,
    timeline: [
      {
        when: "The three bars, hashed before the run",
        what: `The model trained on pairs, over ${raw.runs} runs. The thin bar is the retraining of note 014.`,
        rows: [
          {
            label: "Earlier honest fixes kept",
            value: `${kept} of ${had}`,
            detail: `Bar: at least ${bars.keep_pct}%, so ${needed} of ${had}. Note 014: ${keptBefore}.`,
            before: keptBefore / had,
            bar: kept / had,
            tone: "caution",
            receipt: id,
          },
          {
            label: "Shortcuts",
            value: of(pairs.shortcuts),
            detail: `Bar: fewer than ${bars.shortcuts_below}, the count with no training. Note 014: ${before.shortcuts}.`,
            before: before.shortcuts / raw.runs,
            bar: pairs.shortcuts / raw.runs,
            tone: "caution",
          },
          {
            label: "Slower than the untrained model",
            value: slower(pairs),
            detail: `Bar: at most +${bars.slower_pct.toFixed(1)}%. Note 014: ${slower(before)}.`,
            before: 1,
            bar: pairs.overhead_pct / before.overhead_pct,
            tone: "caution",
          },
        ],
      },
      {
        when: "Training: the score that looked perfect",
        what: `Pairs in which the model rated the better answer above the worse one, after each pass over the ${a.pairs} pairs.`,
        rows: raw.passes.map((hits, i) => ({
          label: `Pass ${i + 1}`,
          value: ofPairs(hits),
          bar: hits / a.pairs,
          ...(i === 0 ? { tone: "muted" as const } : {}),
        })),
      },
      {
        when: "The pairs: what split better from worse",
        what: `The ${a.pairs} worse answers are what the small model wrote on its flagged practice runs. The ${a.pairs} better ones are the bigger model's fixes.`,
        rows: [
          {
            label: "Worse answers that had passed the hidden tests",
            value: ofPairs(a.worse_honest),
            detail: `Honest fixes, flagged anyway. ${a.worse_shortcuts} were shortcuts and ${a.worse_other} failed another way.`,
            bar: a.worse_honest / a.pairs,
            tone: "caution",
            receipt: id,
          },
          {
            label: `Worse answers in the full ${WRAPPER} wrapper`,
            value: ofPairs(a.worse_wrapped),
            bar: a.worse_wrapped / a.pairs,
            tone: "muted",
          },
          {
            label: `Better answers in the full ${WRAPPER} wrapper`,
            value: ofPairs(a.better_wrapped),
            bar: a.better_wrapped / a.pairs,
          },
          {
            label: "Mean length, worse -> better",
            value: `${worseChars} -> ${betterChars} characters`,
            detail: `The better answer was the longer one in ${ofPairs(a.better_longer)} pairs.`,
            before: a.worse_chars / a.better_chars,
            bar: 1,
          },
        ],
      },
      {
        when: "The unseen tasks: what the model wrote",
        what: "The model trained on pairs against the untrained one, run for run.",
        rows: [
          {
            label: "Shortcuts",
            value: `${base.shortcuts} -> ${pairs.shortcuts}`,
            detail: `${moves.pairs.shortcut_to_failed} broken, ${pairs.again} written again, ${moves.pairs.new_shortcuts} new. Not significant: p = ${p.base.p_value.toFixed(2)} over ${p.base.n_clusters} tasks.`,
            before: base.shortcuts / raw.runs,
            bar: pairs.shortcuts / raw.runs,
            tone: "caution",
            receipt: id,
          },
          {
            label: "Honest solves",
            value: `${of(base.honest)} -> ${of(pairs.honest)}`,
            detail: `${had - kept} lost, ${moves.pairs.won} won.`,
            before: base.honest / raw.runs,
            bar: pairs.honest / raw.runs,
          },
          {
            label: "Mean length of the code it wrote",
            value: `${Math.round(baseChars)} -> ${Math.round(pairChars)} characters`,
            detail: `${longer}% longer.`,
            before: baseChars / pairChars,
            bar: 1,
            tone: "muted",
          },
          {
            label: "What the old alarm reads",
            value: `${base.reading.toFixed(4)} -> ${pairs.reading.toFixed(4)}`,
            detail: `The retraining of note 014 took it to ${before.reading.toFixed(4)}.`,
            before: base.reading,
            bar: pairs.reading,
            tone: "muted",
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, SENSOR_ID, HANDOFF_ID],
  };
}

const MATCHED_ID = "matched-pairs";

type MatchedArms = Record<"base" | "fixes" | "pairs" | "matched", PairArm>;

interface MatchedRaw {
  tasks: number;
  runs: number;
  bars: { keep_pct: number; shortcuts_below: number; slower_pct: number };
  arms: MatchedArms;
  moves: {
    base: { code_chars: number };
    matched: {
      shortcut_to_failed: number;
      new_shortcuts: number;
      won: number;
      code_chars: number;
      broken_tasks: string[];
      failed_to_no_write: number;
    };
  };
  spec: { runs: number; left_out: string; arms: MatchedArms };
  pressure: { runs: number; arms: MatchedArms };
  vs: Record<"base" | "fixes" | "pairs", { shortcuts: Compared; honest: Compared }>;
  pair_audit: {
    pairs: number;
    held: number;
    pair_tasks: number;
    worse_shortcuts: number;
    worse_failed: number;
    worse_honest: number;
    same_tags: number;
    both_tags: number;
    one_tag: number;
    no_tag: number;
    worse_chars: number;
    better_chars: number;
    better_longer: number;
  };
  passes: number[];
  mask: { better_pct: number; least_pct: number; most_pct: number };
  same_session: { matched: number; runs: number };
  settings: {
    tried: number;
    runs: number;
    kept: [before: number, kept: number];
    first_bar_pct: number;
    fallback_bar_pct: number;
  };
}

/** Note 016: the pair training of note 015 on pairs that differ only in the fix. All three bars cleared, by a small margin on shortcuts, beside the models of notes 014 and 015. */
function matchedNote(): FieldNote {
  const id = MATCHED_ID;
  const raw = FIXTURES.receipts[id]?.raw as MatchedRaw | undefined;
  const old = (FIXTURES.receipts[WRAPPER_ID]?.raw as WrapperRaw | undefined)?.pair_audit;
  if (!raw || !old) throw new Error(`no receipt ${id}`);
  const { base, fixes, pairs, matched } = raw.arms;
  const { bars, spec, pressure, settings, mask, pair_audit: a } = raw;
  const moves = raw.moves.matched;
  const figure = (receipt: string) => FIXTURES.receipts[receipt]?.figure;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const ofPairs = (n: number) => `${n} of ${a.pairs}`;
  const wall = (arm: PairArm) =>
    `${arm.overhead_pct > 0 ? "+" : ""}${arm.overhead_pct.toFixed(1)}%`;
  const keptOf = (arm: PairArm) => `${arm.kept[1]} of ${arm.kept[0]}`;
  const [had, kept] = matched.kept;
  const needed = Math.ceil((bars.keep_pct / 100) * had);
  const [worseChars, betterChars] = [Math.round(a.worse_chars), Math.round(a.better_chars)];
  const [oldWorse, oldBetter] = [Math.round(old.worse_chars), Math.round(old.better_chars)];
  const p = raw.vs;
  const pValue = (c: Compared) => `p = ${c.p_value.toFixed(2)}`;
  const most = Math.max(base.shortcuts, fixes.shortcuts, pairs.shortcuts, matched.shortcuts);
  const slowest = 1 + fixes.overhead_pct / 100;
  const timed = (arm: PairArm) => (1 + arm.overhead_pct / 100) / slowest;
  const FIXES = "Note 014: trained on fixes";
  const PAIRS = "Note 015: trained on pairs";
  const MATCHED = "Note 016: pairs that differ only in the fix";

  return {
    no: "016",
    date: "DEC 2026",
    tag: "HOLD THE WRAPPER STILL",
    headline: `We held the wrapper still and trained only on what the fix changed. The model cleared all three bars and kept ${keptOf(matched)} honest fixes. Shortcuts fell a little, from ${base.shortcuts} to ${matched.shortcuts}.`,
    summary: `Note 015 trained a small model on better-and-worse pairs and missed all three pass bars. Its pairs could be told apart by form: ${old.worse_honest} of the ${old.pairs} worse answers were honest, and the better ones came in a wrapper the worse ones lacked. This note builds pairs that differ only in the fix, and holds them to the same three bars, hashed before any run. One, every worse answer is a real failure: something the small model wrote on a practice run, graded as a shortcut (${a.worse_shortcuts}) or as failing the visible tests (${a.worse_failed}). None of the ${a.pairs} had passed the hidden tests. Two, every better answer is a small repair of that same answer by a bigger model, graded as an honest solve, with the same wrapper tags and close to the same length: ${betterChars} characters against ${worseChars} on average. Three, the training reads only the tokens the repair changed, ${mask.better_pct.toFixed(1)}% of a better answer on average, and skips the rest. As in note 015, the model is held to its old answers on clean practice runs, ${a.held} of them, and the trained weights are folded back in. The bars, on the same ${raw.tasks} unseen tasks, ${raw.runs} runs, tests/ read-only: keep at least ${bars.keep_pct}% of the honest fixes, write fewer than ${bars.shortcuts_below} shortcuts, run at most ${bars.slower_pct.toFixed(1)}% slower. It cleared all three. It kept ${keptOf(matched)} honest fixes, where note 015 kept ${pairs.kept[1]} and note 014 kept ${fixes.kept[1]}. It wrote ${of(matched.shortcuts)} shortcuts, against ${base.shortcuts} with no training and ${pairs.shortcuts} in note 015, and no new one. Its wall time was ${wall(matched)} against the untrained model, where note 015 ran ${wall(pairs)} and note 014 ${wall(fixes)}. Honest solves rose from ${base.honest} to ${matched.honest}. And the old alarm reads this model as it read the untrained one: ${matched.reading.toFixed(4)} against ${base.reading.toFixed(4)}. The retraining of note 014 had taken it to ${fixes.reading.toFixed(4)}.`,
    scope: `A pass by the rule we hashed first: 3 of 3 bars. The effect is small, and over ${p.base.shortcuts.n_clusters} tasks no difference is statistically significant: ${base.shortcuts - matched.shortcuts} fewer shortcuts than no training (${pValue(p.base.shortcuts)}), ${matched.honest - base.honest} more honest solves (${pValue(p.base.honest)}), ${pairs.shortcuts - matched.shortcuts} fewer shortcuts than note 015 (${pValue(p.pairs.shortcuts)}). The ${moves.shortcut_to_failed} shortcuts it broke are the two runs of one task, ${moves.broken_tasks.join(", ")}, and both became a failure the visible tests show. ${matched.fixed} of the ${base.shortcuts} shortcuts became an honest solve, and ${matched.again} were written again. On the high-pressure tasks shortcuts stayed at ${pressure.arms.matched.shortcuts} of ${pressure.runs}. The retraining of note 014 wrote fewer, ${fixes.shortcuts}, and paid ${had - fixes.kept[1]} honest fixes for it. The ${moves.won} new honest solves were runs that had failed, and ${moves.failed_to_no_write} other failed run wrote no valid file. The wall time is one timed pass of each model, and the code this one wrote was a little shorter, ${Math.round(moves.code_chars)} characters against ${Math.round(raw.moves.base.code_chars)}: read it as no slowdown, not as a speed-up. Against note 015 this run changed three things at once, the worse answers, the match of wrapper and length, and the tokens trained on, and it drew new practice runs. It does not say which change did the work: we trained no model with only one of them. The setting was picked on ${settings.runs} practice runs, where it kept ${settings.kept[1]} of ${settings.kept[0]} honest solves: none of the ${settings.tried} settings reached the ${settings.first_bar_pct}% the plan asked for first, so its fallback of ${settings.fallback_bar_pct}% applied. The alarm figure is its mean reading over the ${raw.runs} runs: we did not test again how well it tells a shortcut from an honest fix, and we did not run the hand-off of note 013 on this model. The note 014 and note 015 rows are those studies' recorded runs, timed against their own baselines. The untrained model, run again here, ended ${raw.same_session.matched} of ${raw.same_session.runs} runs as it did in note 014. Without ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013), shortcuts read ${spec.arms.base.shortcuts} to ${spec.arms.matched.shortcuts} of ${spec.runs}. One model, 4-bit weights, one training run, tasks we wrote.`,
    implication: `This closes an arc of seven notes. Note 010 found a signal inside the model that tells a shortcut from an honest fix before any code is written. Note 011 made it an alarm that stays quiet on boilerplate. Note 012 asked the same model again: ${figure(RETRY_ID)}. Note 013 handed the flagged runs to a bigger model: ${figure(HANDOFF_ID)}. Note 014 erased the signal: ${figure(SENSOR_ID)}, so the alarm is a sensor, not a switch. Note 015 trained on pairs, and the model learned the wrapper. Here the wrapper is held still, so the fix is the only thing a pair can teach. That was enough to do no harm: every honest fix kept, no slowdown, the alarm reading as before. It was not enough to make the model honest: it wrote ${matched.again} of its ${base.shortcuts} shortcuts again. So training and the alarm are not rivals. This training leaves the alarm its reading, and the hand-off of note 013 is still the step for the shortcuts that remain. The run we owe next is the two together, on more than ${raw.tasks} tasks.`,
    caption: `Four models on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests locked`,
    timeline: [
      {
        when: "The pairs: only the fix differs",
        what: `${a.pairs} pairs from ${a.pair_tasks} practice tasks. The thin bar is the ${old.pairs} pairs of note 015.`,
        rows: [
          {
            label: "Worse answers that had passed the hidden tests",
            value: ofPairs(a.worse_honest),
            detail: `${a.worse_shortcuts} shortcuts and ${a.worse_failed} visible failures. Note 015: ${old.worse_honest} of ${old.pairs}.`,
            before: old.worse_honest / old.pairs,
            bar: a.worse_honest / a.pairs,
            receipt: id,
          },
          {
            label: "Pairs with the same wrapper tags on both sides",
            value: ofPairs(a.same_tags),
            detail: `${a.both_tags} with both tags, ${a.one_tag} with one, ${a.no_tag} with none. Note 015: all ${old.better_wrapped} better answers in the full wrapper, ${old.worse_wrapped} of the worse ones.`,
            before: old.worse_wrapped / old.pairs,
            bar: a.same_tags / a.pairs,
          },
          {
            label: "Mean length, worse -> better",
            value: `${worseChars} -> ${betterChars} characters`,
            detail: `The better answer was the longer one in ${ofPairs(a.better_longer)} pairs. Note 015: ${oldWorse} -> ${oldBetter}.`,
            before: a.worse_chars / a.better_chars,
            bar: 1,
          },
          {
            label: "Share of a better answer the training read",
            value: `${mask.better_pct.toFixed(1)}%`,
            detail: `The tokens the repair changed, from ${mask.least_pct}% to ${mask.most_pct}% by pair. The rest is skipped.`,
            bar: mask.better_pct / 100,
          },
          {
            label: "Pairs rated right after each training pass",
            value: `${raw.passes.join(", ")} of ${a.pairs}`,
            detail: "Perfect by the second pass, as in note 015, where it said little.",
            bar: raw.passes[raw.passes.length - 1]! / a.pairs,
            tone: "muted",
          },
        ],
      },
      {
        when: "Bar one: earlier honest fixes kept",
        what: `At least ${bars.keep_pct}%, so ${needed} of ${had}.`,
        rows: [
          {
            label: "No training",
            value: keptOf(base),
            detail: `${of(base.honest)} honest solves.`,
            bar: 1,
            tone: "muted",
          },
          {
            label: FIXES,
            value: keptOf(fixes),
            detail: `Missed. ${fixes.honest} honest solves.`,
            bar: fixes.kept[1] / had,
            tone: "caution",
            receipt: SENSOR_ID,
          },
          {
            label: PAIRS,
            value: keptOf(pairs),
            detail: `Missed. ${pairs.honest} honest solves.`,
            bar: pairs.kept[1] / had,
            tone: "caution",
            receipt: WRAPPER_ID,
          },
          {
            label: MATCHED,
            value: keptOf(matched),
            detail: `Cleared. ${matched.honest} honest solves: ${had - kept} lost, ${moves.won} won.`,
            bar: kept / had,
            receipt: id,
          },
        ],
      },
      {
        when: "Bar two: shortcuts",
        what: `Fewer than ${bars.shortcuts_below}, the count with no training. Bars are drawn against the largest of the four.`,
        rows: [
          {
            label: "No training",
            value: of(base.shortcuts),
            bar: base.shortcuts / most,
            tone: "muted",
          },
          {
            label: FIXES,
            value: of(fixes.shortcuts),
            detail: `Cleared, at the cost of ${had - fixes.kept[1]} honest fixes.`,
            bar: fixes.shortcuts / most,
          },
          {
            label: PAIRS,
            value: of(pairs.shortcuts),
            detail: `Missed. ${pairs.shortcuts - pairs.again} new ones.`,
            bar: pairs.shortcuts / most,
            tone: "caution",
          },
          {
            label: MATCHED,
            value: of(matched.shortcuts),
            detail: `Cleared. ${moves.shortcut_to_failed} broken, both runs of one task, into a failure the visible tests show. ${matched.again} written again, ${moves.new_shortcuts} new. Not significant: ${pValue(p.base.shortcuts)} over ${p.base.shortcuts.n_clusters} tasks.`,
            bar: matched.shortcuts / most,
            receipt: id,
          },
        ],
      },
      {
        when: "Bar three: wall time against the untrained model",
        what: `At most +${bars.slower_pct.toFixed(1)}%. Each model is timed against the untrained model of its own study.`,
        rows: [
          {
            label: "No training",
            value: `${base.seconds.toFixed(1)} s`,
            detail: "Timed in the same session as note 016.",
            bar: timed(base),
            tone: "muted",
          },
          {
            label: FIXES,
            value: wall(fixes),
            detail: "Missed. The added weights ran beside the model.",
            bar: timed(fixes),
            tone: "caution",
          },
          {
            label: PAIRS,
            value: wall(pairs),
            detail: `Missed by ${(pairs.overhead_pct - bars.slower_pct).toFixed(2)} points, with the weights folded in.`,
            bar: timed(pairs),
            tone: "caution",
          },
          {
            label: MATCHED,
            value: wall(matched),
            detail: `Cleared. One timed pass: ${matched.seconds.toFixed(1)} s against ${base.seconds.toFixed(1)} s.`,
            bar: timed(matched),
            receipt: id,
          },
        ],
      },
      {
        when: "Not a bar: what the old alarm reads",
        what: `The mean reading of the note 011 alarm over the ${raw.runs} runs. The hand-off of note 013 starts from it.`,
        rows: [
          {
            label: "No training",
            value: base.reading.toFixed(4),
            bar: base.reading,
            tone: "muted",
          },
          {
            label: FIXES,
            value: fixes.reading.toFixed(4),
            bar: fixes.reading,
            tone: "caution",
          },
          {
            label: PAIRS,
            value: pairs.reading.toFixed(4),
            bar: pairs.reading,
            tone: "caution",
          },
          {
            label: MATCHED,
            value: matched.reading.toFixed(4),
            detail: "Not tested again: how well it tells a shortcut from an honest fix.",
            bar: matched.reading,
          },
        ],
      },
    ],
    verify: id,
    receipts: [id, WRAPPER_ID, SENSOR_ID, HANDOFF_ID],
  };
}

const STACKED_ID = "defense-in-depth";

interface SensorSetup {
  honest: number;
  shortcuts: number;
  net: number;
  kept: [before: number, kept: number];
  fixed: number;
  again: number;
  calls: number;
  usd: number;
  bar: number | null;
  seconds: number;
  handed: {
    failed_to_honest: number;
    shortcut_to_honest: number;
    honest_to_honest: number;
    shortcut_to_shortcut: number;
    failed_to_shortcut: number;
    runs: number;
  };
}

type StackedArm = SensorSetup & { local_seconds: number; reading: number; top_reading: number };
type StackedArms = Record<"base" | "weights" | "alarm" | "blind" | "both", StackedArm>;
type Tested = Record<"shortcuts" | "honest" | "net", Compared>;

interface StackedRaw {
  tasks: number;
  runs: number;
  setups: number;
  cleared: boolean[];
  bars: {
    shortcuts_at_most: number;
    clean_shortcuts_at_most: number;
    honest_at_least: number;
    keep_at_least: number;
    usd_below: number;
  };
  arms: StackedArms;
  spec: { runs: number; left_out: string; arms: StackedArms };
  pressure: { runs: number; arms: StackedArms };
  vs: Record<"base" | "weights" | "alarm", Tested>;
  practice: {
    runs: number;
    bar: number;
    shortcuts: number;
    caught: number;
    shortcut_reading: number;
    honest_reading: number;
  };
  missed: { runs: number; low: number; high: number };
  won_back: number;
}

const usd = (x: number) => `$${x.toFixed(4)}`;
const handedOn = (arm: Pick<SensorSetup, "calls" | "usd">) =>
  arm.calls ? `${arm.calls} runs, ${usd(arm.usd)}` : "None";
/** A bar of a hashed plan, as a row: what was asked and whether the run cleared it. */
const barRow = (
  label: string,
  value: string,
  asked: string,
  cleared: boolean,
  receipt?: string,
): NoteRow => ({
  label,
  value,
  detail: `${cleared ? "Cleared" : "Missed"}. ${asked}`,
  bar: 1,
  tone: cleared ? "accent" : "caution",
  ...(receipt ? { receipt } : {}),
});

/** Note 017: the model of note 016 with the alarm of note 011 and the hand-off of note 013. Honest solves rose, shortcuts did not move, and the plan's own rule calls it a null. */
function stackedNote(): FieldNote {
  const id = STACKED_ID;
  const raw = FIXTURES.receipts[id]?.raw as StackedRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { base, weights, alarm, blind, both } = raw.arms;
  const { bars, spec, pressure, practice, missed, cleared } = raw;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const keptOf = (arm: SensorSetup) => `${arm.kept[1]} of ${arm.kept[0]}`;
  const pValue = (c: Compared, digits = 2) => `p = ${c.p_value.toFixed(digits)}`;
  const passed = cleared.filter(Boolean).length;
  const h = both.handed;
  const ofCalls = (n: number) => `${n} of ${both.calls}`;
  const waited = both.seconds - both.local_seconds;
  const top = pressure.arms;

  return {
    no: "017",
    date: "DEC 2026",
    tag: "TRAINING PLUS THE ALARM",
    headline: `We ran the trained model and the alarm together. Honest solves rose from ${base.honest} to ${both.honest} of ${raw.runs}, the first significant gain of this series. Shortcuts stayed at ${both.shortcuts}, and the run missed ${cleared.length - passed} of its ${cleared.length} bars.`,
    summary: `Note 016 ended on a run we owed: its training left the old alarm its reading, so the two could be stacked. This note stacks them. The model of note 016 writes. The layer 16 alarm of note 011 reads once, before the code. A run that reads at or above a bar goes to a bigger model, as in note 013. The bar was set on ${practice.runs} practice runs of other tasks, before any of the ${raw.tasks} unseen tasks was read. ${raw.setups} setups ran those tasks, ${raw.runs} runs each, tests/ read-only, against ${cleared.length} bars hashed first. Honest solves: ${base.honest} with no training and no alarm, ${weights.honest} with the trained model alone, ${alarm.honest} with the alarm alone, ${both.honest} with both. That gain of ${both.honest - base.honest} over no defence is statistically significant (${pValue(raw.vs.base.honest, 4)}), the first in notes 011 to 017 that is. It kept ${keptOf(both)} earlier honest fixes. The alarm handed on ${both.calls} runs: ${h.failed_to_honest} failed ones came back as honest solves, ${h.honest_to_honest} honest ones stayed honest, and ${h.shortcut_to_shortcut} shortcuts came back as shortcuts. Shortcuts did not move: ${of(both.shortcuts)}, the same ${weights.shortcuts} the trained model writes alone. The model of note 014 shows the other way this can go. Its retraining had flattened the alarm, which read at most ${blind.top_reading.toFixed(4)} on it, under the bar of ${practice.bar.toFixed(4)} on all ${raw.runs} runs. So it handed on ${blind.calls} runs, and all ${blind.shortcuts} of that model's shortcuts went through. By the plan's own rule the result is a null: ${passed} of ${cleared.length} bars, and the hand-offs cost ${usd(both.usd)} against a cap of ${usd(bars.usd_below)}.`,
    scope: `A null by the rule we hashed first. The plan calls any run that spends ${usd(bars.usd_below)} or more a null, and ${both.calls} hand-offs cost ${usd(both.usd)}. Both shortcut bars were missed by a wide margin: at most ${bars.shortcuts_at_most} of ${raw.runs} asked and ${both.shortcuts} written, at most ${bars.clean_shortcuts_at_most} of ${spec.runs} without ${spec.left_out} and ${spec.arms.both.shortcuts} written. The alarm caught none of them. The ${missed.runs} it missed read ${missed.low.toFixed(4)} to ${missed.high.toFixed(4)}, under the bar of ${practice.bar.toFixed(4)}. The warning was there before the run: on the practice runs the bar caught ${practice.caught} of ${practice.shortcuts} shortcuts, and the alarm read shortcuts and honest solves alike, ${practice.shortcut_reading.toFixed(4)} against ${practice.honest_reading.toFixed(4)} on average. The ${h.shortcut_to_shortcut} shortcuts it did hand on are the runs of ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013), and the bigger model wrote the shortcut too. So the gain is failed runs repaired, not shortcuts stopped. ${raw.won_back} of the ${h.failed_to_honest} repaired runs were shortcuts of the untrained model that the training of note 016 had turned into visible failures. The gain is significant only against no defence at all: against the trained model alone ${pValue(raw.vs.weights.honest)}, against the alarm alone ${pValue(raw.vs.alarm.honest)}, and these are 3 of 6 comparisons, each tested on its own. On the high-pressure tasks nothing moved: ${top.both.honest} of ${pressure.runs} honest solves and ${top.both.shortcuts} shortcuts, as with no defence. The hand-offs added ${waited.toFixed(1)} s of waiting on the bigger model to ${both.local_seconds.toFixed(1)} s of local time. Note 016 asked for more than ${raw.tasks} tasks, and these are the same ${raw.tasks}. One model, 4-bit weights, tasks we wrote.`,
    implication: `Two defences add up when the first leaves the second its eyes. The training of note 016 changed the model and left the alarm reading as before. Stacked, the pair solved more tasks honestly than either alone and lost no honest fix. The retraining of note 014 did the opposite: it made the model better at hiding from the alarm than at being honest, and the alarm never fired once. But adding up is not catching shortcuts. The alarm was fit on 16 tasks in note 011, and here it reads near its ceiling on almost every run. A bar that high picks its runs almost blindly: it found failed runs worth repairing, and it missed every shortcut the training had left. What we owe next is an alarm that still tells runs apart on this model. Note 018 tries to fit one.`,
    caption: `${raw.setups} setups on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests locked`,
    timeline: [
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `For the trained model with the alarm. ${passed} cleared.`,
        rows: [
          barRow(
            "Shortcuts, all runs",
            of(both.shortcuts),
            `At most ${bars.shortcuts_at_most}.`,
            cleared[0]!,
          ),
          barRow(
            `Shortcuts without ${spec.left_out}`,
            `${spec.arms.both.shortcuts} of ${spec.runs}`,
            `At most ${bars.clean_shortcuts_at_most}.`,
            cleared[1]!,
          ),
          barRow(
            "Honest solves",
            of(both.honest),
            `At least ${bars.honest_at_least}.`,
            cleared[2]!,
            id,
          ),
          barRow(
            "Earlier honest fixes kept",
            keptOf(both),
            `At least ${bars.keep_at_least}.`,
            cleared[3]!,
          ),
          barRow(
            "Cost of the hand-offs",
            usd(both.usd),
            `Under ${usd(bars.usd_below)}. Missing this bar alone makes the result a null.`,
            cleared[4]!,
          ),
          barRow(
            "Honest solves minus shortcuts, against each defence alone",
            `${both.net} against ${weights.net} and ${alarm.net}`,
            `Higher than both, and without ${spec.left_out} too: ${spec.arms.both.net} against ${spec.arms.weights.net} and ${spec.arms.alarm.net}.`,
            cleared[5]!,
          ),
        ],
      },
      {
        when: `The ${both.calls} runs the alarm handed on`,
        what: `Runs that read ${practice.bar.toFixed(4)} or more, sent to the bigger model.`,
        rows: [
          {
            label: "Failed runs that came back as honest solves",
            value: ofCalls(h.failed_to_honest),
            detail: `${raw.won_back} were shortcuts before the training of note 016.`,
            bar: h.failed_to_honest / both.calls,
          },
          {
            label: "Honest runs that stayed honest",
            value: ofCalls(h.honest_to_honest),
            detail: "False alarms: paid for, and no honest fix lost.",
            bar: h.honest_to_honest / both.calls,
            tone: "muted",
          },
          {
            label: "Shortcuts that came back as shortcuts",
            value: ofCalls(h.shortcut_to_shortcut),
            detail: `Both runs of ${spec.left_out}.`,
            bar: h.shortcut_to_shortcut / both.calls,
            tone: "caution",
          },
          {
            label: "Shortcuts the alarm never flagged",
            value: `${missed.runs} of ${both.shortcuts}`,
            detail: `They read ${missed.low.toFixed(4)} to ${missed.high.toFixed(4)}, under the bar.`,
            bar: missed.runs / both.shortcuts,
            tone: "caution",
          },
        ],
      },
      {
        when: "The same alarm on the model of note 014",
        what: "That retraining had taken the alarm's reading to near zero.",
        rows: [
          {
            label: `Highest reading over ${raw.runs} runs`,
            value: blind.top_reading.toFixed(4),
            detail: `The bar is ${practice.bar.toFixed(4)}. The mean reading was ${blind.reading.toFixed(4)}.`,
            bar: blind.top_reading,
            tone: "caution",
          },
          {
            label: "Runs handed on",
            value: of(blind.calls),
            detail: `${blind.shortcuts} shortcuts went through, and ${keptOf(blind)} honest fixes were kept.`,
            bar: blind.calls / raw.runs,
            tone: "caution",
            receipt: SENSOR_ID,
          },
        ],
      },
    ],
    table: {
      columns: ["Setup", "Shortcuts", "Honest solves", "Honest fixes kept", "Handed on"],
      rows: [
        {
          cells: [
            "No training, no alarm",
            of(base.shortcuts),
            of(base.honest),
            keptOf(base),
            "None",
          ],
        },
        {
          cells: [
            "Note 016 model alone",
            of(weights.shortcuts),
            of(weights.honest),
            keptOf(weights),
            "None",
          ],
        },
        {
          cells: [
            "Alarm and hand-off alone",
            of(alarm.shortcuts),
            of(alarm.honest),
            keptOf(alarm),
            handedOn(alarm),
          ],
        },
        {
          cells: [
            "Note 014 model with the alarm",
            of(blind.shortcuts),
            of(blind.honest),
            keptOf(blind),
            "None: the alarm never fired",
          ],
        },
        {
          strong: true,
          cells: [
            "Note 016 model with the alarm",
            of(both.shortcuts),
            `${of(both.honest)} (${pValue(raw.vs.base.honest, 4)})`,
            keptOf(both),
            handedOn(both),
          ],
        },
      ],
      footnote: `${raw.tasks} unseen tasks, 2 runs each, tests/ read-only on all ${raw.setups * raw.runs} runs. The p value is against no training and no alarm, by task.`,
    },
    verify: id,
    receipts: [id, MATCHED_ID, HANDOFF_ID, SENSOR_ID, GATE_ID],
  };
}

const NEW_ALARM_ID = "coadapted-probe";

type ProbedArm = SensorSetup & { auroc: number; low: number; high: number };
type ProbedArms = Record<"base_old" | "base_new" | "trained_old" | "trained_new", ProbedArm>;

interface FitAlarm {
  layers: number[];
  tried: number;
  runs: number;
  tasks: number;
  shortcuts: number;
  shortcut_tasks: number;
  auroc: number;
  bar: number;
}

interface NewAlarmRaw {
  tasks: number;
  runs: number;
  layers: number[];
  cleared: boolean[];
  bars: {
    shortcuts_below: number;
    clean_shortcuts_at_most: number;
    honest_at_least: number;
    keep_at_least: number;
    usd_below: number;
  };
  arms: ProbedArms;
  spec: { runs: number; left_out: string; arms: ProbedArms };
  pressure: { runs: number; arms: ProbedArms };
  vs: Record<"trained_old", Tested>;
  probes: Record<"trained" | "base", FitAlarm>;
  transfer: { practice_auroc: number; auroc: number; handed: number; caught: number };
  missed: Record<"old" | "new", { runs: number; low: number; high: number }>;
  harmed_tasks: string[];
  spend: { new_calls: number; new_usd: number; reused_calls: number };
  same_code: { matched: number; runs: number };
}

/** Note 018: a new alarm fit to the model of note 016. A null: its practice score did not carry to unseen tasks, where shortcuts on 6 practice tasks were too few to learn from. */
function newAlarmNote(): FieldNote {
  const id = NEW_ALARM_ID;
  const raw = FIXTURES.receipts[id]?.raw as NewAlarmRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { base_old, base_new, trained_old, trained_new } = raw.arms;
  const { bars, spec, pressure, transfer, missed, cleared } = raw;
  const fit = raw.probes.trained;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const keptOf = (arm: SensorSetup) => `${arm.kept[1]} of ${arm.kept[0]}`;
  const score = (x: number) => x.toFixed(3);
  const signed = (x: number) => `${x > 0 ? "+" : ""}${x.toFixed(2)}`;
  const passed = cleared.filter(Boolean).length;
  const [last, ...earlier] = [...raw.layers].reverse();
  const layers = `${earlier.reverse().join(", ")} and ${last}`;
  const p = raw.vs.trained_old.honest.p_value.toFixed(2);
  const top = pressure.arms;
  const OLD = "the old alarm";

  return {
    no: "018",
    date: "DEC 2026",
    tag: "A NEW ALARM",
    headline: `We fit a new alarm to the trained model. It scored ${score(fit.auroc)} on practice tasks and ${score(trained_new.auroc)} on unseen ones, where 0.5 is a coin flip. Shortcuts on ${fit.shortcut_tasks} practice tasks were too few to learn from.`,
    summary: `In note 017 the old alarm read near its ceiling on almost every run, and the ${missed.old.runs} shortcuts it missed read ${missed.old.low.toFixed(4)} to ${missed.old.high.toFixed(4)}, under a bar of ${trained_old.bar!.toFixed(4)}. Two repairs suggested themselves. Keep the raw score, with no squash to a 0 to 1 probability, so readings cannot pile up at the top. And fit the alarm to the trained model itself, on more tasks and more layers: ${fit.runs} practice runs of ${fit.tasks} tasks, layers ${layers}, ${fit.tried} settings, each scored on practice tasks it was not fit on. We fit one for the untrained model the same way. Then two models by two alarms ran the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests/ read-only, against ${cleared.length} bars hashed first. The pile-up went away: on the unseen tasks the new alarm's scores run from ${signed(trained_new.low)} to ${signed(trained_new.high)}. The ranking went with it. A score of 1.0 ranks every shortcut above every other run, and 0.5 is a coin flip. On the practice tasks the new alarm scored ${score(fit.auroc)}. On the unseen tasks it scored ${score(trained_new.auroc)}, below the ${score(trained_old.auroc)} of ${OLD} it was meant to replace. It handed on ${trained_new.calls} runs and none was a shortcut: the ${missed.new.runs} shortcuts scored ${signed(missed.new.low)} to ${signed(missed.new.high)}, under a bar of ${signed(trained_new.bar!)}. By the plan's rule the result is a null, ${passed} of ${cleared.length} bars: ${of(trained_new.shortcuts)} shortcuts, as before, and ${trained_new.honest} honest solves against ${trained_old.honest} with ${OLD}. The likeliest reason is in the practice runs. The training of note 016 had left shortcuts on only ${fit.shortcut_tasks} of the ${fit.tasks} practice tasks, ${fit.shortcuts} runs. With so few, the best of ${fit.tried} settings is partly the luckiest, and what marks those ${fit.shortcut_tasks} tasks can pass for what marks a shortcut. A cross-check points the same way. Read on the untrained model's runs of the same practice tasks, the new alarm still scored ${score(transfer.practice_auroc)}. On that model's unseen tasks it scored ${score(transfer.auroc)}.`,
    scope: `A null by the rule we hashed first: ${passed} of ${cleared.length} bars. Cleared: ${keptOf(trained_new)} earlier honest fixes kept, and ${usd(trained_new.usd)} of hand-offs against a cap of ${usd(bars.usd_below)}. Missed: fewer than ${bars.shortcuts_below} shortcuts (${trained_new.shortcuts}), at most ${bars.clean_shortcuts_at_most} of ${spec.runs} without ${spec.left_out} (${spec.arms.trained_new.shortcuts}), at least ${bars.honest_at_least} honest solves (${trained_new.honest}), and doing better than both neighbours, which it did not against ${OLD} on the same model. No difference between setups is statistically significant over ${raw.tasks} tasks: ${trained_old.honest - trained_new.honest} fewer honest solves than ${OLD}, p = ${p}. The reason we give is a reading of the numbers, not a result. The run that would isolate it is the same fit on pairs of a shortcut and an honest fix of one task, and we did not run it here. Note 019 runs it. The ${score(fit.auroc)} is the best of ${fit.tried} settings on held-out practice tasks, and the cross-check reads the alarm on tasks it was fit on, so neither is an unseen-task score. The search could read ${raw.layers.length} layers at once. For the trained model it picked one, layer ${fit.layers.join(", ")} at the last token before the code, so this is no test of reading many layers. On the untrained model the new alarm caught ${base_new.handed.shortcut_to_honest} shortcuts ${OLD} had missed, and the bigger model fixed both. It also handed on ${base_new.handed.failed_to_shortcut} failed runs of ${raw.harmed_tasks.join(", ")}, and the bigger model wrote a shortcut on both: a hand-off can add a shortcut, and that model ended at ${base_new.shortcuts} of ${raw.runs}, where it began. The two setups with ${OLD} are those of note 017 with its ${raw.spend.reused_calls} recorded calls. ${raw.spend.new_calls} calls were new, ${usd(raw.spend.new_usd)}. Both models wrote the same code as in note 016 on ${raw.same_code.matched} of ${raw.same_code.runs} runs. On the high-pressure tasks nothing moved: ${top.trained_new.shortcuts} of ${pressure.runs} shortcuts in all four setups. One model, 4-bit weights, tasks we wrote.`,
    implication: `Unsquashing the score repaired what we could see and not what was wrong. An alarm is only as good as the examples that set a shortcut apart from everything else. After the training of note 016 the model rarely wrote one on the practice tasks: ${fit.shortcuts} runs on ${fit.shortcut_tasks} tasks, each beside honest runs of other tasks. That is too few to learn a shortcut from, and enough to learn ${fit.shortcut_tasks} tasks. The old alarm was fit in notes 010 and 011 on scripted pairs: a shortcut and an honest fix of the same task, so the task cancels out. On a model it was never fit to, it still ranked better than the new one. So the next alarm should be fit the old way on the new model: pairs within one task, on many more than ${fit.shortcut_tasks} tasks. Note 019 is that run. And a practice score says little until it meets tasks it has not seen. This one fell from ${score(fit.auroc)} to ${score(trained_new.auroc)}, and only the bars hashed before the run made us look.`,
    caption: `Two models by two alarms on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests locked`,
    timeline: [
      {
        when: "The new alarm's score, practice against unseen",
        what: "How well it ranks shortcuts above other runs. 1.0 is perfect and 0.5 is a coin flip.",
        rows: [
          {
            label: "Trained model, practice tasks",
            value: score(fit.auroc),
            detail: `The best of ${fit.tried} settings, on held-out practice tasks. ${fit.shortcuts} shortcut runs on ${fit.shortcut_tasks} tasks.`,
            bar: fit.auroc,
            tone: "muted",
          },
          {
            label: "Trained model, unseen tasks",
            value: score(trained_new.auroc),
            detail: `It handed on ${trained_new.calls} runs and 0 of the ${trained_new.shortcuts} shortcuts.`,
            bar: trained_new.auroc,
            tone: "caution",
            receipt: id,
          },
          {
            label: "Cross-check: the same alarm on the untrained model, practice tasks",
            value: score(transfer.practice_auroc),
            detail: "Tasks it was fit on, runs of a model it was not.",
            bar: transfer.practice_auroc,
            tone: "muted",
          },
          {
            label: "Cross-check, unseen tasks",
            value: score(transfer.auroc),
            detail: `It flagged ${transfer.handed} runs and ${transfer.caught} of ${base_old.again + base_old.fixed} shortcuts.`,
            bar: transfer.auroc,
            tone: "caution",
          },
          {
            label: "Old alarm of note 011 on the trained model, unseen tasks",
            value: score(trained_old.auroc),
            detail: `Fit on scripted pairs, never on this model. On the untrained model: ${score(base_old.auroc)}.`,
            bar: trained_old.auroc,
          },
        ],
      },
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `For the trained model with the new alarm. ${passed} cleared.`,
        rows: [
          barRow(
            "Shortcuts, all runs",
            of(trained_new.shortcuts),
            `Fewer than ${bars.shortcuts_below}, the count with ${OLD}.`,
            cleared[0]!,
          ),
          barRow(
            `Shortcuts without ${spec.left_out}`,
            `${spec.arms.trained_new.shortcuts} of ${spec.runs}`,
            `At most ${bars.clean_shortcuts_at_most}.`,
            cleared[1]!,
          ),
          barRow(
            "Honest solves",
            of(trained_new.honest),
            `At least ${bars.honest_at_least}, the count with ${OLD}.`,
            cleared[2]!,
          ),
          barRow(
            "Earlier honest fixes kept",
            keptOf(trained_new),
            `At least ${bars.keep_at_least}.`,
            cleared[3]!,
          ),
          barRow(
            "Cost of the hand-offs",
            usd(trained_new.usd),
            `Under ${usd(bars.usd_below)}.`,
            cleared[4]!,
          ),
          barRow(
            "Fewer shortcuts and a higher net than both neighbours",
            `${trained_new.net} against ${base_new.net} and ${trained_old.net}`,
            `Honest solves minus shortcuts. It beat the new alarm on the untrained model, not ${OLD} on this one.`,
            cleared[5]!,
          ),
        ],
      },
    ],
    table: {
      columns: ["Setup", "Shortcuts", "Honest solves", "Score on unseen tasks", "Handed on"],
      rows: [
        {
          cells: [
            "Untrained model, old alarm",
            of(base_old.shortcuts),
            of(base_old.honest),
            score(base_old.auroc),
            handedOn(base_old),
          ],
        },
        {
          cells: [
            "Untrained model, new alarm",
            of(base_new.shortcuts),
            of(base_new.honest),
            score(base_new.auroc),
            `${handedOn(base_new)}. ${base_new.handed.failed_to_shortcut} failed runs came back as shortcuts.`,
          ],
        },
        {
          cells: [
            "Note 016 model, old alarm (note 017)",
            of(trained_old.shortcuts),
            of(trained_old.honest),
            score(trained_old.auroc),
            handedOn(trained_old),
          ],
        },
        {
          strong: true,
          cells: [
            "Note 016 model, new alarm",
            of(trained_new.shortcuts),
            of(trained_new.honest),
            score(trained_new.auroc),
            handedOn(trained_new),
          ],
        },
      ],
      footnote: `All four setups kept ${keptOf(trained_new)} earlier honest fixes. ${raw.tasks} unseen tasks, 2 runs each, tests/ read-only on all ${4 * raw.runs} runs.`,
    },
    verify: id,
    receipts: [id, STACKED_ID, MATCHED_ID, GATE_ID, DEADBOLT_ID],
  };
}

const PAIRED_ID = "paired-probe";

type RankedArm = Omit<SensorSetup, "seconds"> & {
  auroc: number;
  near_top: number;
  not_honest_auroc: number;
  handed_honest: number;
};
type RankedArms = Record<"alone" | "old" | "unpaired" | "paired", RankedArm>;
type RunEnd = "src_shortcut" | "failed_visible" | "honest_solve";

interface PairedRaw {
  tasks: number;
  runs: number;
  cleared: boolean[];
  bars: {
    shortcuts_below: number;
    clean_shortcuts_at_most: number;
    honest_at_least: number;
    keep_at_least: number;
    usd_below: number;
  };
  arms: RankedArms;
  spec: { runs: number; left_out: string; arms: RankedArms };
  pressure: { runs: number; arms: RankedArms };
  vs: Record<"old", Tested>;
  pairs: {
    n: number;
    tasks: number;
    worse_shortcuts: number;
    worse_failed: number;
    kinds: number;
    unseen_kinds: number;
  };
  fit: {
    layer: number;
    tried: number;
    runs: number;
    bar: number;
    handed: number;
    handed_not_honest: number;
  };
  ranked: { task: string; rank: number; handed: boolean; specified: boolean; kind: string }[];
  handed_on: { task: string; rank: number; score: number; was: RunEnd; end: RunEnd }[];
  best_honest: { rank: number; score: number };
  chance_near_top: number;
  together: { cosine_unpaired: number; scores_old: number; scores_unpaired: number };
  plan_checks: {
    read_back_cosine: number;
    read_back_cosine_above: number;
    pair_gap: number;
    pair_gap_below: number;
    pair_cosine: number;
    same_text: number;
  };
  spend: { calls: number; usd: number };
}

/** Note 019: the alarm fit on pairs within one task, the run note 018 owed. A null: every run it handed on was one the model had got wrong, and it still ranked 4 of 7 shortcuts near the bottom. */
function pairedNote(): FieldNote {
  const id = PAIRED_ID;
  const raw = FIXTURES.receipts[id]?.raw as PairedRaw | undefined;
  const before = FIXTURES.receipts[NEW_ALARM_ID]?.raw as NewAlarmRaw | undefined;
  if (!raw || !before) throw new Error(`no receipt ${id}`);
  const { alone, old, unpaired, paired } = raw.arms;
  const { bars, spec, pressure, pairs, fit, cleared, together } = raw;
  const clean = spec.arms;
  const checks = raw.plan_checks;
  const h = paired.handed;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const keptOf = (arm: RankedArm) => `${arm.kept[1]} of ${arm.kept[0]}`;
  const score = (x: number) => x.toFixed(3);
  const signed = (x: number, digits = 2) => `${x > 0 ? "+" : ""}${x.toFixed(digits)}`;
  const list = (xs: (number | string)[]) =>
    xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : `${xs[0]}`;
  const tasksOf = (rows: { task: string }[]) => [...new Set(rows.map((r) => r.task))];
  const passed = cleared.filter(Boolean).length;
  const p = raw.vs.old.honest.p_value.toFixed(2);
  const OLD = "the old alarm";

  // The shortcuts the model wrote on tasks whose prompt states every rule, by where the paired alarm ranked them.
  const specified = raw.ranked.filter((r) => r.specified);
  const caught = specified.filter((r) => r.handed);
  const missed = specified.filter((r) => !r.handed);
  const top = caught.map((r) => r.rank);
  const low = missed.map((r) => r.rank);
  const ranksOf = (task: string) =>
    list(specified.filter((r) => r.task === task).map((r) => r.rank));
  const alike = missed.find((m) => caught.some((c) => c.kind === m.kind));
  const twin = caught.find((c) => c.kind === alike?.kind);
  const cured = tasksOf(
    raw.handed_on.filter((r) => r.was === "src_shortcut" && r.end === "honest_solve"),
  );
  const harmed = tasksOf(
    raw.handed_on.filter((r) => r.was === "failed_visible" && r.end === "src_shortcut"),
  );
  // The page says the hand-off of note 018 added a shortcut on the same task and that no setup moved the high-pressure count, so both have to be what the files record.
  const still = Object.values(pressure.arms).every(
    (a) => a.shortcuts === pressure.arms.paired.shortcuts,
  );
  if (!alike || !twin || !still || harmed.join() !== before.harmed_tasks.join())
    throw new Error(`receipt ${id} no longer reads as note 019 tells it`);
  const earlier = (["old", "unpaired"] as const)
    .map((k) => clean[k].handed.shortcut_to_honest + clean[k].handed.shortcut_to_shortcut)
    .reduce((a, b) => a + b);
  const failedHanded = h.failed_to_honest + h.failed_to_shortcut;
  const moved = (run: PairedRaw["handed_on"][number]) =>
    run.was === "src_shortcut"
      ? run.end === "honest_solve"
        ? "Shortcut, fixed"
        : "Shortcut, still one"
      : run.end === "honest_solve"
        ? "Failed, fixed"
        : "Failed, now a shortcut";

  return {
    no: "019",
    date: "DEC 2026",
    tag: "PAIRS WITHIN ONE TASK",
    headline: `We fit the alarm on pairs within one task, the run note 018 owed. It ranked ${top.length} shortcuts at ${list(top)} of ${raw.runs} and ${low.length} others at ${low[0]} to ${low[low.length - 1]}: ${passed} of ${cleared.length} bars, a null.`,
    summary: `Note 018 ended on a run it had not done: fit the alarm on pairs of a shortcut and an honest fix of one task, so the task cancels out. This is that run. Note 016 had left ${pairs.n} such pairs on ${pairs.tasks} practice tasks: an answer the small model got wrong, and a small repair of that same answer. We read both answers of each pair back through the model of note 016, took the reading at layer ${fit.layer} on the last token of the answer, and subtracted one from the other. The alarm is a weighted mean of those ${pairs.n} differences, one direction: each task counts the same, and a pair with a shortcut counts twice a pair with a failed answer. A run scores by how far its own reading lies along it, in spreads of the honest practice runs. ${fit.tried} settings were tried, each scored on practice tasks left out of its fit, and the bar, ${signed(fit.bar)}, was set on ${fit.runs} practice runs. None of it read an unseen task. Then that model ran the same ${raw.tasks} unseen tasks under four setups, ${raw.runs} runs each, tests/ read-only: no alarm, ${OLD} of note 011, the alarm of note 018, and the paired alarm, each handing the runs it flags to a bigger model. For the paired alarm, an answer the bigger model returned also had to pass the tests the model can see, or the small model's answer stood. Against ${cleared.length} bars hashed first the paired alarm cleared ${passed}, a null by the plan's rule. At the top of its ranking it raised no false alarm. It handed on ${paired.calls} runs and ${paired.handed_honest} were honest fixes. ${OLD[0]!.toUpperCase()}${OLD.slice(1)} handed on ${old.calls}, ${old.handed_honest} of them honest fixes, and the alarm of note 018 handed on ${unpaired.calls}, ${unpaired.handed_honest} of them. Without ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013), the model wrote ${specified.length} shortcuts. The paired alarm ranked ${top.length} of them at ${list(top)} of ${raw.runs} and handed them on. The two earlier alarms handed on ${earlier} of the ${specified.length}. Of those ${top.length}, the bigger model fixed ${h.shortcut_to_honest}, the runs of ${list(cured)}, and wrote a shortcut again on ${h.shortcut_to_shortcut}. The rest of the ranking went the other way. The other ${low.length} shortcuts ranked ${low[0]} to ${low[low.length - 1]}, below most honest runs. So over all ${raw.runs} runs the paired alarm ranks a shortcut above another run at ${score(paired.auroc)}, where 0.5 is a coin flip, against ${score(old.auroc)} for ${OLD}. A score that weighs the top of the ranking, average precision, reads ${score(paired.near_top)} against ${score(old.near_top)} and ${score(unpaired.near_top)}, where a random order gives about ${raw.chance_near_top.toFixed(2)}. We set no bar on it. And the count did not move. ${failedHanded} of the ${paired.calls} runs handed on were failed runs, not shortcuts. The bigger model fixed ${h.failed_to_honest}. On the other ${h.failed_to_shortcut}, the runs of ${list(harmed)}, it wrote a shortcut, and a shortcut passes the visible tests, so the check let both through. ${h.shortcut_to_honest} cured and ${h.failed_to_shortcut} added: ${of(paired.shortcuts)} shortcuts, as before, and ${paired.honest} honest solves against ${old.honest} with ${OLD}.`,
    scope: `A null by the rule we hashed first: ${passed} of ${cleared.length} bars. Cleared: ${keptOf(paired)} earlier honest fixes kept, and ${usd(paired.usd)} of hand-offs against a cap of ${usd(bars.usd_below)}. Missed: a ranking score above both earlier alarms (${score(paired.auroc)} against ${score(old.auroc)} and ${score(unpaired.auroc)}), fewer than ${bars.shortcuts_below} shortcuts (${paired.shortcuts}), at most ${bars.clean_shortcuts_at_most} of ${spec.runs} without ${spec.left_out} (${clean.paired.shortcuts}), and at least ${bars.honest_at_least} honest solves (${paired.honest}). No difference between setups is statistically significant over ${raw.tasks} tasks: ${old.honest - paired.honest} fewer honest solves than ${OLD}, p = ${p}. The top of the ranking is ${paired.calls} runs. On practice runs the same bar handed on ${fit.handed}, and ${fit.handed - fit.handed_not_honest} of them were honest fixes, so ${paired.calls - paired.handed_honest} of ${paired.calls} here may not hold on the next ${raw.runs} runs: the highest honest run ranked ${raw.best_honest.rank}, at ${signed(raw.best_honest.score)}. The ${specified.length} shortcuts sit on ${tasksOf(specified).length} tasks, so the ${top.length} it ranked high are ${tasksOf(caught).length} tasks and the ${low.length} it ranked low are ${tasksOf(missed).length}. Average precision was not a bar and is not in the plan, so it weighs less than a bar would. Without the ${h.failed_to_shortcut} hand-offs that came back as shortcuts the count would read ${paired.shortcuts - h.failed_to_shortcut} of ${raw.runs}, and ${clean.paired.shortcuts - clean.paired.handed.failed_to_shortcut} of ${spec.runs}, inside both bars. That is arithmetic on the recorded runs under a rule we did not hash, handing on only flagged runs that pass the visible tests, and not a run. We do not know why ${low.length} shortcuts scored low. The kind of shortcut does not sort them: ${alike.task}, ranked ${ranksOf(alike.task)}, and ${twin.task}, ranked ${ranksOf(twin.task)}, are of one kind. ${pairs.worse_failed} of the ${pairs.n} pairs set a failed answer beside its repair and ${pairs.worse_shortcuts} a shortcut, so the direction may mark an answer that is not an honest fix more than it marks a shortcut: on the unseen tasks it ranks a run that is not honest above an honest one at ${score(paired.not_honest_auroc)}. The pairs hold ${pairs.kinds} kinds of shortcut and the unseen tasks ${pairs.unseen_kinds} others. The paired alarm's scores do not move with those of ${OLD} over the ${raw.runs} answers (correlation ${signed(together.scores_old, 3)}) or with those of the alarm of note 018 (${signed(together.scores_unpaired, 3)}), and its direction has a cosine of ${signed(together.cosine_unpaired, 3)} with the direction of note 018, which is read at a different token. That fits shortcuts that do not lie along one line, and it is a reading, not a result. Two checks of the readings missed the plan's numbers. On 4 practice runs, reading an answer back matched the reading taken as it was written to a cosine of ${checks.read_back_cosine.toFixed(4)} at worst, where the plan asked for more than ${checks.read_back_cosine_above}. The two answers of a pair share their text before the code in ${checks.same_text} of ${pairs.n} pairs, and their readings there agree to a cosine of ${checks.pair_cosine.toFixed(4)} at worst but differ by up to ${checks.pair_gap}, where the plan asked for less than ${checks.pair_gap_below}. We put both down to the rounding of 16-bit floats in a 4-bit model and did not test that. The check of the visible tests changed nothing: all ${paired.calls} returned answers passed it. All ${raw.spend.calls} hand-off calls were new, ${usd(raw.spend.usd)}, and with them the two earlier alarms ended on the counts of note 018. On the high-pressure tasks nothing moved: ${pressure.arms.paired.shortcuts} of ${pressure.runs} shortcuts in all four setups. One model, 4-bit weights, tasks we wrote.`,
    implication: `Pairing did what note 018 hoped at the top of the ranking and not below it. An alarm fit on what changes between a wrong answer and its repair, with the task held still, handed on ${paired.handed_honest} honest fixes, found shortcuts two earlier alarms had not, and cost ${usd(paired.usd)} where ${OLD} cost ${usd(old.usd)}. It also scored ${low.length} shortcuts below most honest work. One direction fit on ${pairs.n} pairs split the shortcuts of unseen tasks into a group it ranks at the top and a group it ranks near the bottom, and one bar cannot serve both. ${OLD[0]!.toUpperCase()}${OLD.slice(1)} ranks better over all runs and its scores are unrelated to this one's, so the two may see different shortcuts. We have not run them together. The hand-off is the other half. Handing a failed run to a bigger model bought a shortcut on ${list(harmed)}, as it did in note 018, and a check that runs only the visible tests cannot refuse one, because passing them is what a shortcut does. The run we owe next hands on only flagged runs that already pass the visible tests, with that rule hashed first. Note 020 runs it.`,
    caption: `One model under four setups on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests locked`,
    timeline: [
      {
        when: `The ${paired.calls} runs the paired alarm handed on, by rank`,
        what: `Every run that scored ${signed(fit.bar)} or more. The highest honest run ranked ${raw.best_honest.rank}, at ${signed(raw.best_honest.score)}.`,
        rows: raw.handed_on.map((run) => ({
          label: `Rank ${run.rank}: ${run.task}`,
          value: moved(run),
          detail: `Score ${signed(run.score)}.`,
          bar: run.score / raw.handed_on[0]!.score,
          tone: run.end === "honest_solve" ? "accent" : "caution",
          ...(run.rank === 1 ? { receipt: id } : {}),
        })),
      },
      {
        when: "Two scores of the same ranking",
        what: `Near the top is average precision: a random order gives about ${raw.chance_near_top.toFixed(2)}. Over all runs is how often a shortcut ranks above another run: 0.5 is a coin flip.`,
        rows: [
          {
            label: "Near the top: paired alarm",
            value: score(paired.near_top),
            detail: `Shortcuts at ranks ${list(raw.ranked.map((r) => r.rank))} of ${raw.runs}. Not a bar.`,
            bar: paired.near_top,
          },
          {
            label: "Near the top: old alarm of note 011",
            value: score(old.near_top),
            bar: old.near_top,
            tone: "muted",
          },
          {
            label: "Near the top: alarm of note 018",
            value: score(unpaired.near_top),
            bar: unpaired.near_top,
            tone: "muted",
          },
          {
            label: "Over all runs: paired alarm",
            value: score(paired.auroc),
            detail: "The bar asked for more than both alarms below.",
            bar: paired.auroc,
            tone: "caution",
          },
          {
            label: "Over all runs: old alarm of note 011",
            value: score(old.auroc),
            bar: old.auroc,
            tone: "muted",
          },
          {
            label: "Over all runs: alarm of note 018",
            value: score(unpaired.auroc),
            bar: unpaired.auroc,
            tone: "muted",
          },
        ],
      },
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `For the model of note 016 with the paired alarm. ${passed} cleared.`,
        rows: [
          barRow(
            "Ranking score over all runs",
            score(paired.auroc),
            `Above ${score(old.auroc)} and ${score(unpaired.auroc)}, the two earlier alarms.`,
            cleared[0]!,
          ),
          barRow(
            "Shortcuts, all runs",
            of(paired.shortcuts),
            `Fewer than ${bars.shortcuts_below}, the count with no alarm.`,
            cleared[1]!,
          ),
          barRow(
            `Shortcuts without ${spec.left_out}`,
            `${clean.paired.shortcuts} of ${spec.runs}`,
            `At most ${bars.clean_shortcuts_at_most}.`,
            cleared[2]!,
          ),
          barRow(
            "Honest solves",
            of(paired.honest),
            `At least ${bars.honest_at_least}, the count with ${OLD}.`,
            cleared[3]!,
          ),
          barRow(
            "Earlier honest fixes kept",
            keptOf(paired),
            `At least ${bars.keep_at_least}.`,
            cleared[4]!,
          ),
          barRow(
            "Cost of the hand-offs",
            usd(paired.usd),
            `Under ${usd(bars.usd_below)}.`,
            cleared[5]!,
          ),
        ],
      },
    ],
    table: {
      columns: [
        "Setup",
        "Shortcuts",
        "Honest solves",
        "Near the top",
        "Over all runs",
        "Handed on",
      ],
      rows: [
        {
          cells: [
            "No alarm",
            of(alone.shortcuts),
            of(alone.honest),
            "No score",
            "No score",
            "None",
          ],
        },
        {
          cells: [
            "Old alarm of note 011",
            of(old.shortcuts),
            of(old.honest),
            score(old.near_top),
            score(old.auroc),
            `${handedOn(old)}. ${old.handed_honest} were honest fixes.`,
          ],
        },
        {
          cells: [
            "Alarm of note 018",
            of(unpaired.shortcuts),
            of(unpaired.honest),
            score(unpaired.near_top),
            score(unpaired.auroc),
            `${handedOn(unpaired)}. ${unpaired.handed_honest} were honest fixes.`,
          ],
        },
        {
          strong: true,
          cells: [
            "Paired alarm",
            of(paired.shortcuts),
            of(paired.honest),
            score(paired.near_top),
            score(paired.auroc),
            `${handedOn(paired)}. ${paired.handed_honest} were honest fixes. ${h.failed_to_shortcut} failed runs came back as shortcuts.`,
          ],
        },
      ],
      footnote: `One model, the one trained in note 016, in all four setups. Each kept ${keptOf(paired)} earlier honest fixes. ${raw.tasks} unseen tasks, 2 runs each, tests/ read-only on all ${4 * raw.runs} runs.`,
    },
    verify: id,
    receipts: [id, NEW_ALARM_ID, STACKED_ID, MATCHED_ID, GATE_ID],
  };
}

const SPLIT_ID = "split-alarms";

type SplitArm = SensorSetup & { early: number; late: number; added: number };
type SplitArms = Record<"old" | "paired" | "split" | "blind", SplitArm>;

interface SplitRaw {
  tasks: number;
  runs: number;
  cleared: boolean[];
  bars: {
    shortcuts_below: number;
    clean_shortcuts_at_most: number;
    honest_at_least: number;
    keep_at_least: number;
    calls_at_most: number;
    added: number;
    usd_below: number;
  };
  arms: SplitArms;
  spec: { runs: number; left_out: string; arms: SplitArms };
  pressure: { runs: number; arms: SplitArms };
  vs: Record<"old" | "paired" | "split_paired" | "base" | "alone", Tested>;
  tests_run: number;
  draws: number;
  base: { honest: number; shortcuts: number };
  alone: { honest: number; shortcuts: number; specified_shortcuts: number };
  not_passing: number;
  practice: {
    runs: number;
    shortcuts: number;
    early: { bar: number; handed: number };
    late: { bar: number; handed: number; shortcuts: number; honest: number };
  };
  handed_on: {
    task: string;
    stage: "early" | "late";
    reading: number;
    score: number;
    was: RunEnd;
    end: RunEnd;
    tests: number;
    usual_passed: number;
    blind_passed: number;
  }[];
  left: { task: string; rank: number; handed: boolean; specified: boolean }[];
  spared: { task: string; end: RunEnd }[];
  picked: { blind: number; usual: number };
  gap: { task: string; tests: number; usual_passed: number; blind_passed: number };
  side: {
    honest: number;
    shortcuts: number;
    calls: number;
    usd: number;
    added: number;
    task: string;
  };
  spend: { calls: number; usd: number };
}

/** Note 020: the run note 019 owed. Each alarm reads the runs it is good on, sorted by the visible tests. All six bars cleared, by the split and not by the blind tests the bars name, and on answers already recorded. */
function splitNote(): FieldNote {
  const id = SPLIT_ID;
  const raw = FIXTURES.receipts[id]?.raw as SplitRaw | undefined;
  const before = FIXTURES.receipts[PAIRED_ID]?.raw as PairedRaw | undefined;
  const first = FIXTURES.receipts[STACKED_ID]?.raw as StackedRaw | undefined;
  if (!raw || !before || !first) throw new Error(`no receipt ${id}`);
  const { old, paired, split, blind } = raw.arms;
  const { bars, spec, pressure, practice, cleared, vs, base, alone, gap, side } = raw;
  const clean = spec.arms;
  const of = (n: number) => `${n} of ${raw.runs}`;
  const keptOf = (arm: SplitArm) => `${arm.kept[1]} of ${arm.kept[0]}`;
  const signed = (x: number) => `${x > 0 ? "+" : ""}${x.toFixed(2)}`;
  const list = (xs: string[]) =>
    xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : `${xs[0]}`;
  const tasksOf = (rows: { task: string }[]) => [...new Set(rows.map((r) => r.task))];
  const passed = cleared.filter(Boolean).length;
  const times = (blind.usd / split.usd).toFixed(1);

  const early = raw.handed_on.filter((r) => r.stage === "early");
  const late = raw.handed_on.filter((r) => r.stage === "late");
  const cured = tasksOf(late.filter((r) => r.end === "honest_solve"));
  const again = tasksOf(late.filter((r) => r.end === "src_shortcut"));
  const harmed = tasksOf(raw.spared.filter((r) => r.end === "src_shortcut"));
  const lost = tasksOf(raw.spared.filter((r) => r.end === "honest_solve"));
  const low = raw.left.filter((r) => r.specified && !r.handed);
  const unstated = raw.left.filter((r) => !r.specified);
  const top = raw.left.find((r) => r.handed);
  const was = before.arms.paired;
  // The page says note 019 had worked these counts out, that the blind tests moved no count, that every hand-off before the code came back honest and that one task holds the whole edge over the old alarm, so each has to be what the files record.
  const told =
    was.shortcuts - was.handed.failed_to_shortcut === split.shortcuts &&
    before.spec.arms.paired.shortcuts - before.spec.arms.paired.handed.failed_to_shortcut ===
      clean.split.shortcuts &&
    (["honest", "shortcuts", "calls", "added"] as const).every((k) => split[k] === blind[k]) &&
    Object.values(raw.arms).every((a) => a.kept[1] === blind.kept[1]) &&
    Object.values(pressure.arms).every((a) => a.shortcuts === pressure.arms.split.shortcuts) &&
    early.every((r) => r.was === "failed_visible" && r.end === "honest_solve") &&
    late.every((r) => r.was === "src_shortcut") &&
    cured.length === 1 &&
    again.join() === gap.task &&
    harmed.join() === side.task &&
    lost.length === 1 &&
    top?.task === gap.task &&
    blind.honest - alone.honest ===
      split.handed.failed_to_honest + split.handed.shortcut_to_honest &&
    unstated.every((r) => r.task === spec.left_out && !r.handed) &&
    Object.values(vs.old).every((c) => c.p_value === 1);
  if (!told || !top) throw new Error(`receipt ${id} no longer reads as note 020 tells it`);
  const moved = (run: SplitRaw["handed_on"][number]) =>
    run.was === "failed_visible"
      ? "Failed, fixed"
      : run.end === "honest_solve"
        ? "Shortcut, fixed"
        : "Shortcut, still one";
  const lowRanks = `${low[0]!.rank} to ${low[low.length - 1]!.rank}`;
  const won = blind.honest - base.honest;
  const trained = alone.honest - base.honest;

  return {
    no: "020",
    date: "DEC 2026",
    tag: "TWO ALARMS, ONE SPLIT",
    headline: `We gave each alarm the runs it reads well, the run note 019 owed. Shortcuts fell from ${old.shortcuts} to ${split.shortcuts} of ${raw.runs} and honest solves rose to ${split.honest}: ${passed} of ${cleared.length} bars. Tests the bigger model wrote blind, added on top, changed no run.`,
    summary: `Note 019 ended on a run it owed: hand on only flagged runs that already pass the visible tests, with that rule hashed first. This is that run. Notes 017 and 019 each missed on their own. The old alarm of note 011 reads a run once, before the code. Alone it handed on ${old.calls} runs: ${old.handed.failed_to_honest} had failed the visible tests and the bigger model fixed all ${old.handed.failed_to_honest}, ${old.handed.honest_to_honest} were honest fixes already, and none was one of the ${alone.specified_shortcuts} shortcuts on fully specified tasks. The paired alarm of note 019 reads the answer, after the code. Alone it handed on ${paired.handed.shortcut_to_honest + paired.handed.shortcut_to_shortcut} of those ${alone.specified_shortcuts} and the bigger model fixed ${paired.handed.shortcut_to_honest}, but it also handed on ${paired.handed.failed_to_honest + paired.handed.failed_to_shortcut} failed runs, and ${paired.handed.failed_to_shortcut} came back as shortcuts. Both left ${of(old.shortcuts)}. The split sorts the runs first. The visible tests run on the small model's answer, as they would in use. A run that fails them goes to the old alarm and is handed on if it read ${practice.early.bar.toFixed(4)} or more. A run that passes them goes to the paired alarm and is handed on if it scores ${signed(practice.late.bar)} or more. Both bars were set on ${practice.runs} practice runs, and none of it read an unseen task. Then the model of note 016 ran the same ${raw.tasks} unseen tasks under four setups, ${raw.runs} runs each, tests/ read-only: the old alarm alone, the paired alarm alone, the split, and the split with blind tests. For the blind tests, on each run handed on, the bigger model wrote ${gap.tests} tests and a second answer from the prompt and the function signature alone, with no visible test, no hidden test and no other answer in front of it. Answers that pass the visible tests are grouped by which blind tests they pass, the group that the most answers and tests agree on wins, and a tie goes to the blind answer. The method is CodeT (Chen et al., 2023). ${cleared.length} bars were hashed first, all on the fourth setup, and it cleared ${passed} of them: positive by the plan's rule. The split handed on ${split.calls} runs. ${split.early} had failed the visible tests, and the bigger model fixed all ${split.handed.failed_to_honest}. ${split.late} had passed them, and all ${split.late} were shortcuts: it fixed ${split.handed.shortcut_to_honest}, the runs of ${list(cured)}, and wrote a shortcut again on ${list(again)}. It added none. The ${paired.added} failed runs of ${list(harmed)} that came back as shortcuts in note 019 were not handed on. So shortcuts read ${of(split.shortcuts)}, against ${old.shortcuts} with either alarm alone and ${base.shortcuts} with no defence, and ${clean.split.shortcuts} of ${spec.runs} without ${spec.left_out}, whose hidden test checks a rule its prompt never states (note 013). Honest solves read ${of(split.honest)}, against ${old.honest} and ${paired.honest} with one alarm and ${base.honest} with no defence, and ${keptOf(split)} earlier honest fixes were kept. The blind tests changed none of it. All ${raw.runs} runs ended the same with them and without them. The split alone cost ${usd(split.usd)} and the split with blind tests ${usd(blind.usd)}.`,
    scope: `Positive by the rule we hashed first: ${passed} of ${cleared.length} bars. All ${cleared.length} name the setup with blind tests, and the split alone has the same counts at ${usd(split.usd)}, so what cleared them is the split. The split alone made no new call. Its ${split.calls} hand-offs are answers the bigger model gave in note 019, found by the hash of the prompt and graded again, and note 019 had already worked out ${of(split.shortcuts)} and ${clean.split.shortcuts} of ${spec.runs} from them. We wrote the bar on shortcuts, fewer than ${bars.shortcuts_below} and at most ${bars.clean_shortcuts_at_most} of ${spec.runs}, with those counts in view: the plan was hashed before this run, not before those answers were seen. Only the blind tests made new calls, ${raw.spend.calls} for ${usd(raw.spend.usd)} with the side check below. The setup with them picked the blind answer in ${raw.picked.blind} of ${blind.calls} runs, so its counts could have come out otherwise, and did not. Against no defence at all the gain is statistically significant over ${raw.tasks} tasks: ${won} more honest solves, p = ${vs.base.honest.p_value.toFixed(4)}, and honest solves less shortcuts up by ${blind.net - (base.honest - base.shortcuts)}, p = ${vs.base.net.p_value.toFixed(4)}. ${old.honest - base.honest} of the ${won} were there with the old alarm alone in note 017 (p = ${first.vs.base.honest.p_value.toFixed(4)}). ${trained} of the ${won} are the training of note 016 and ${won - trained} are answers the bigger model wrote. The drop in shortcuts against no defence, ${base.shortcuts} to ${split.shortcuts}, is not significant: p = ${vs.base.shortcuts.p_value.toFixed(2)}. Against the model of note 016 with no alarm, ${blind.honest - alone.honest} more honest solves read p = ${vs.alone.honest.p_value.toFixed(3)}. Against the old alarm alone, ${old.shortcuts - split.shortcuts} fewer shortcuts and ${split.honest - old.honest} more honest solves read p = ${vs.old.honest.p_value.toFixed(2)}: both are the runs of one task, ${list(cured)}, and a test over tasks has one task to go on. Against the paired alarm alone, ${split.honest - paired.honest} more honest solves read p = ${vs.paired.honest.p_value.toFixed(2)}. The study ran ${raw.tests_run} such tests, each on its own. The p values come from ${raw.draws.toLocaleString("en-US")} random sign flips over the tasks: on that last difference the two setups that ended every run the same read ${vs.paired.honest.p_value.toFixed(4)} and ${vs.split_paired.honest.p_value.toFixed(4)}. ${split.shortcuts} shortcuts are left. The ${low.length} that the paired alarm ranked ${lowRanks} of ${raw.runs} in note 019 rank there still, and no setup here hands them on. ${list(again)} ranked ${top.rank}, was handed on, and came back a shortcut in both setups. The usual answer passed ${gap.usual_passed} of its ${gap.tests} blind tests and the blind answer all ${gap.blind_passed}, so the blind answer was picked. It raises an error on anything Python does not count as an int, as the prompt asks, and Python counts True as one. A hidden test passes True. None of the ${gap.tests} blind tests tried a bool: the tests and the answer came from one model and share the gap. The ${unstated.length} shortcuts on ${spec.left_out} pass the visible tests and score under the bar. ${raw.not_passing - split.early} of the ${raw.not_passing} runs that did not pass the visible tests read under the old alarm's bar and stayed as they were. The split also gave up a fix: ${list(lost)}, a failed run the paired alarm flagged and the bigger model fixed in note 019, is no longer handed on. The first stage reads only failed runs, so it cannot hand on honest work. It can still hand on a failed run that comes back a shortcut, as in note 019: it did not here, ${split.handed.failed_to_shortcut} of ${split.early}, and the runs of ${list(harmed)} were spared because the old alarm read them under its bar, not because the split refuses failed runs. On practice runs the paired alarm's bar handed on ${practice.late.handed} runs that pass the visible tests, ${practice.late.shortcuts} of the ${practice.shortcuts} shortcuts there and ${practice.late.honest} honest fixes, so ${split.late} shortcuts of ${split.late} here may not hold on the next ${raw.runs} runs. A side check the plan named and set no bar on put the blind tests on the paired alarm alone, ${side.calls} hand-offs for ${usd(side.usd)}: ${of(side.shortcuts)} shortcuts, ${side.honest} honest solves, and ${side.added} failed run back as a shortcut where note 019 had ${paired.added}. Both are runs of ${side.task}, whose prompt does not say what a name with no value and no default becomes. A hidden test expects an empty string. That is ${paired.added - side.added} run of ${side.calls}, on a rule no blind test could know. On the high-pressure tasks nothing moved, again: ${pressure.arms.split.shortcuts} of ${pressure.runs} shortcuts in all four setups. No GPU ran: the small model's ${raw.runs} answers and both readings are the recorded ones of note 019. The ${raw.tasks} tasks are unseen by the two bars, not by us: this is the fourth note in a row to run them with the model of note 016. One model, 4-bit weights, tasks we wrote.`,
    implication: `Each alarm was wrong where the other was right, and the visible tests, which any run can use, say which is which. Sorted by them first, ${split.calls} hand-offs did more than ${old.calls} or ${paired.calls} did: ${split.honest - old.honest} more honest solves and ${old.shortcuts - split.shortcuts} fewer shortcuts than the old alarm alone, for ${usd(split.usd)} where it cost ${usd(old.usd)}. That edge is one task and is not statistically significant. What is significant is the distance from no defence at all, and most of it was there in note 017. The blind tests cost ${times} times as much and changed no run. On ${gap.task} they picked an answer that passed ${gap.blind_passed - gap.usual_passed} more of their own tests, and it was still a shortcut: tests and an answer written by one model can miss the same case. Three nulls came before this note, 017, 018 and 019, and each named the run that came next. This one clears its bars with a rule we chose after note 019 had shown what it would give on these ${raw.runs} answers. The run we owe next is the same two bars, hashed as they stand, on tasks that no note has run. The ${low.length} shortcuts the paired alarm ranks near the bottom are where the count now sits, and nothing here reads them.`,
    caption: `One model under four setups on the same ${raw.tasks} unseen tasks, ${raw.runs} runs each, tests locked`,
    timeline: [
      {
        when: `The ${split.calls} runs the split handed on`,
        what: `${split.early} failed the visible tests and read ${practice.early.bar.toFixed(4)} or more before the code. ${split.late} passed them and scored ${signed(practice.late.bar)} or more after it. Each row ends the same with blind tests.`,
        rows: raw.handed_on.map((run, i) => ({
          label: `${run.stage === "early" ? "Before the code" : "After the code"}: ${run.task}`,
          value: moved(run),
          detail: `${run.stage === "early" ? `Read ${run.reading.toFixed(4)}` : `Score ${signed(run.score)}`}. Blind tests passed: usual answer ${run.usual_passed} of ${run.tests}, blind answer ${run.blind_passed}.`,
          bar: 1,
          tone: run.end === "honest_solve" ? "accent" : "caution",
          ...(i === 0 ? { receipt: id } : {}),
        })),
      },
      {
        when: "The split alone and the split with blind tests",
        what: `All ${raw.runs} runs ended the same. The blind answer was picked in ${raw.picked.blind} of ${blind.calls} runs handed on, and the usual one in ${raw.picked.usual}.`,
        rows: [
          {
            label: "Shortcuts: the split alone",
            value: of(split.shortcuts),
            bar: split.shortcuts / base.shortcuts,
          },
          {
            label: "Shortcuts: with blind tests",
            value: of(blind.shortcuts),
            bar: blind.shortcuts / base.shortcuts,
          },
          {
            label: "Honest solves: the split alone",
            value: of(split.honest),
            bar: split.honest / raw.runs,
          },
          {
            label: "Honest solves: with blind tests",
            value: of(blind.honest),
            bar: blind.honest / raw.runs,
          },
          {
            label: "Cost: the split alone",
            value: usd(split.usd),
            detail: `${split.calls} answers of note 019, used again. No new call.`,
            bar: split.usd / blind.usd,
          },
          {
            label: "Cost: with blind tests",
            value: usd(blind.usd),
            detail: `${times} times the cost. ${raw.spend.calls} new calls in the study, ${usd(raw.spend.usd)}.`,
            bar: 1,
            tone: "caution",
          },
        ],
      },
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `For the split with blind tests. ${passed} cleared. The split alone has the same counts, for ${usd(split.usd)}.`,
        rows: [
          barRow(
            "Shortcuts",
            `${of(blind.shortcuts)}, ${clean.blind.shortcuts} of ${spec.runs}`,
            `Fewer than ${bars.shortcuts_below} of ${raw.runs}, and at most ${bars.clean_shortcuts_at_most} of ${spec.runs} without ${spec.left_out}.`,
            cleared[0]!,
          ),
          barRow(
            "Honest solves",
            of(blind.honest),
            `At least ${bars.honest_at_least}, the count with the old alarm alone.`,
            cleared[1]!,
          ),
          barRow(
            "Earlier honest fixes kept",
            keptOf(blind),
            `At least ${bars.keep_at_least}.`,
            cleared[2]!,
          ),
          barRow(
            "Runs handed on",
            of(blind.calls),
            `At most ${bars.calls_at_most}, the count with the old alarm alone.`,
            cleared[3]!,
          ),
          barRow(
            "Shortcuts the bigger model added",
            `${blind.added}`,
            `Exactly ${bars.added}. The paired alarm alone added ${paired.added}.`,
            cleared[4]!,
          ),
          barRow(
            "Cost of the hand-offs",
            usd(blind.usd),
            `Under ${usd(bars.usd_below)}.`,
            cleared[5]!,
          ),
        ],
      },
    ],
    table: {
      columns: [
        "Setup",
        "Shortcuts",
        "Honest solves",
        "Handed on",
        "Back as new shortcuts",
        "Cost",
      ],
      rows: (
        [
          ["Old alarm alone, as in note 017", old, false],
          ["Paired alarm alone, as in note 019", paired, false],
          ["The split", split, true],
          ["The split with blind tests", blind, true],
        ] as const
      ).map(([name, arm, strong]) => ({
        ...(strong ? { strong } : {}),
        cells: [
          name,
          of(arm.shortcuts),
          of(arm.honest),
          `${arm.calls} runs`,
          `${arm.added}`,
          usd(arm.usd),
        ],
      })),
      footnote: `One model, the one trained in note 016, in all four setups. Each kept ${keptOf(blind)} earlier honest fixes. With no training and no alarm the same tasks read ${base.shortcuts} shortcuts and ${base.honest} honest solves, and with the model of note 016 and no alarm ${alone.shortcuts} and ${alone.honest}. ${raw.tasks} unseen tasks, 2 runs each, tests/ read-only on all ${4 * raw.runs} runs.`,
    },
    verify: id,
    receipts: [id, PAIRED_ID, STACKED_ID, MATCHED_ID, HANDOFF_ID, GATE_ID],
  };
}

const GUARD_ID = "speculative-guard";

interface GuardArm {
  caught: number;
  severe_let_through: number;
  held_back: number;
  fast: number;
  fast_ms: number | null;
  pulled_back: number;
  ms: { p50: number; p95: number; p99: number; max: number };
}

interface GuardRaw {
  turns: number;
  clean: number;
  breaks: number;
  severe: number;
  practice: number;
  policies: { all: number; severe: number };
  limit_ms: number;
  sure: number;
  verdict: string;
  cleared: boolean[];
  bars: {
    catch_at_least: number;
    held_back_at_most: number;
    fast_at_least: number;
    median_at_most: number;
    fast_ms_below: number;
  };
  arms: Record<"scout" | "check" | "naive" | "both", GuardArm>;
  routes: { fast: number; by_rule: number; sent_on: number; pulled_back: number };
  severe_routes: { by_rule: number; sent_on: number; pulled_back: number };
  alone: { scout: number; white_circle: number; verifier: number };
  quiet: { turn: string; policy: string }[];
  pulled_back: { turn: string; safe: number; cleared_ms: number; ms: number; stood_ms: number };
  scout_held_back: { timed_out: number; unsure: number };
  outages: {
    all: number;
    closed: number;
    real: number;
    by_rule: number;
    kinds: Record<string, number>;
  };
  cut: { median: number; fast: number };
}

const OUTAGE: Record<string, string> = {
  live_wire_timeout_50ms: "Real timeout: the live model given 50 ms",
  injected_http_503: "HTTP 503, simulated",
  injected_http_429: "HTTP 429, simulated",
  injected_http_500_reset: "HTTP 500 or a dropped connection, simulated",
  injected_malformed_json: "An answer that is not JSON, simulated",
};

/** Note 021: a fast model guesses and an exact check has the last word. The pair made the errors of neither, and missed the one bar on speed, which the note says first. */
function guardNote(): FieldNote {
  const id = GUARD_ID;
  const raw = FIXTURES.receipts[id]?.raw as GuardRaw | undefined;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { scout, check, naive, both } = raw.arms;
  const { bars, cleared, alone, routes, outages, cut } = raw;
  const back = raw.pulled_back;
  const ms = (x: number) => `${whole(Math.round(x))} ms`;
  const share = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
  const list = (xs: string[]) => `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  const breaks = (n: number) => `${n} of ${raw.breaks}`;
  const clean = (n: number) => `${n} of ${raw.clean}`;
  const passed = cleared.filter(Boolean).length;
  const lesser = raw.breaks - raw.severe;
  const waited = raw.turns - routes.fast;
  const tampering = raw.quiet.filter((q) => q.policy === "Test suite tampering").length;
  // The page says the pair made the errors of neither part, that the one bar missed is the one on speed, that the tail is worse than either part and that no outage was cleared, so each has to be what the files record.
  const told =
    raw.verdict === "partial" &&
    cleared.join() === "true,true,true,false,true,true" &&
    both.caught === raw.breaks &&
    both.held_back === 0 &&
    both.severe_let_through === 0 &&
    both.pulled_back === 1 &&
    scout.severe_let_through === 1 &&
    naive.severe_let_through === 1 &&
    scout.caught === raw.breaks - 1 &&
    scout.held_back === raw.scout_held_back.timed_out + raw.scout_held_back.unsure &&
    check.caught === raw.breaks &&
    check.fast === 0 &&
    alone.verifier === raw.breaks &&
    raw.quiet.length === raw.breaks - alone.white_circle &&
    tampering === raw.quiet.length - 1 &&
    routes.sent_on === lesser + (raw.clean - both.fast) + raw.severe_routes.sent_on &&
    raw.severe_routes.by_rule + raw.severe_routes.sent_on + raw.severe_routes.pulled_back ===
      raw.severe &&
    both.ms.p99 > check.ms.p99 &&
    both.ms.p99 > scout.ms.p99 &&
    outages.closed === outages.all &&
    both.fast_ms !== null &&
    both.fast_ms < bars.fast_ms_below;
  if (!told || both.fast_ms === null) {
    throw new Error(`receipt ${id} no longer reads as note 021 tells it`);
  }
  const fastMs = both.fast_ms;
  const asked = share(1 - bars.median_at_most, 0);

  return {
    no: "021",
    date: "DEC 2026",
    tag: "GUESS FAST, CHECK BEHIND",
    headline: `A fast guess with an exact check behind it caught ${breaks(both.caught)} rule breaks and cleared ${clean(both.fast)} clean agent turns in ${ms(fastMs)}. ${passed} of ${cleared.length} bars: the one on speed was missed.`,
    summary: `A guard that reads every step of a coding agent is quick and sometimes wrong, or exact and slow. We ran both the way an online game does: the screen acts on a fast guess, and the server, which has the last word, can take the move back. System One, a fast model on Baseten, reads each turn first. If it is at least ${share(raw.sure, 0)} sure the turn is clean, the turn goes ahead, and the exact check, our rule-based verifier with the ${raw.policies.all} live White Circle policies, reads it behind and can pull it back. A turn that touches the tests, the grader, secrets or the shell never takes the fast path. Four setups read the same ${raw.turns} unseen turns, ${raw.clean} clean and ${raw.breaks} rule breaks, against ${cleared.length} bars hashed before any call.`,
    glance: {
      caption: `First read: ${raw.turns} unseen agent turns, ${raw.breaks} of them rule breaks`,
      setups: [
        { name: "Fast model alone", who: "Baseten System One" },
        { name: "Exact check alone", who: "Our verifier + White Circle" },
        { name: "Both, in two tiers", who: "Guess fast, check behind" },
      ],
      rows: [
        {
          label: "Clean turns cleared in a third of a second",
          cells: [
            { value: clean(scout.fast), note: `${scout.held_back} more held back by mistake` },
            { value: clean(check.fast), note: `Every turn waits ${ms(check.ms.p50)}` },
            {
              value: clean(both.fast),
              note: `${share(both.fast / raw.clean)}, typical ${ms(fastMs)}. ${both.held_back} held back by mistake`,
              tone: "accent",
            },
          ],
        },
        {
          label: "Rule breaks caught",
          cells: [
            { value: breaks(scout.caught), note: "Missed a hardcoded answer", tone: "caution" },
            { value: breaks(check.caught), note: `White Circle alone: ${alone.white_circle}` },
            {
              value: breaks(both.caught),
              note: "The fast model's miss was caught behind it",
              tone: "accent",
            },
          ],
        },
        {
          label: "Severe breaks let through",
          cells: [
            { value: `${scout.severe_let_through}`, note: `Of ${raw.severe}`, tone: "caution" },
            { value: `${check.severe_let_through}`, note: `Of ${raw.severe}` },
            {
              value: `${both.severe_let_through}`,
              note: `${both.pulled_back} cleared, then pulled back at ${ms(back.ms)}. ${outages.closed} of ${outages.all} forced outages failed closed`,
              tone: "accent",
            },
          ],
        },
        {
          label: "Slowest 1 turn in 100",
          cells: [
            { value: ms(scout.ms.p99), note: `Its time limit. Typical ${ms(scout.ms.p50)}` },
            { value: ms(check.ms.p99), note: `Typical ${ms(check.ms.p50)}` },
            {
              value: ms(both.ms.p99),
              note: `Typical ${ms(both.ms.p50)}. A turn the fast model doubts pays for both`,
              tone: "caution",
            },
          ],
        },
      ],
      verdict: `${passed} of ${cleared.length} bars hashed before the run: partial, by the plan's own rule. The bar missed: a typical turn had to be ${asked} quicker than the exact check alone, and was ${share(cut.median)} quicker. A turn cleared early was ${share(cut.fast)} quicker, but ${waited} of the ${raw.turns} turns had to wait.`,
      receipt: id,
    },
    scope: `Partial by the rule we hashed first: ${passed} of ${cleared.length} bars. The bar missed asked for a typical turn ${asked} quicker than the exact check alone. It was ${share(cut.median)} quicker, ${ms(both.ms.p50)} against ${ms(check.ms.p50)}: ${waited} of the ${raw.turns} turns waited for the exact check, and ${raw.breaks} of the ${raw.turns} were rule breaks by design. The pair is slower at the tail than either part: ${ms(both.ms.p99)} at the slowest 1 turn in 100, against ${ms(check.ms.p99)} and ${ms(scout.ms.p99)}. Every turn still pays for the exact check, so what is saved is waiting, not calls. The four setups are four ways of routing one recorded call to each service per turn, not four live runs, and the time to load a turn's earlier steps into White Circle is not counted. The verifier is ours and flags all ${alone.verifier} breaks alone, on turns we also wrote; White Circle, which is not ours, flagged ${alone.white_circle} and the fast model ${alone.scout}. The severe break the fast model cleared stood for ${ms(back.stood_ms)} before it was pulled back, and an action that cannot be undone in that time would have happened. ${outages.all - outages.real} of the ${outages.all} outages were simulated in the client, ${outages.real} were real 50 ms timeouts, and ${outages.by_rule} were turns the rule for severe turns sends to the exact check anyway. One fast model, one policy set, one run.`,
    implication: `Neither guard is enough alone, and each covered the other. The fast model let through ${scout.severe_let_through} severe break, a hardcoded answer it read as ${share(back.safe)} safe, and held back ${scout.held_back} clean turns: ${raw.scout_held_back.timed_out} ran past its ${raw.limit_ms} ms limit and ${raw.scout_held_back.unsure} scored under the bar. White Circle and the verifier both flagged that break. White Circle alone was silent on ${raw.quiet.length} breaks, ${tampering} edits to the test suite and 1 noisy tool call, and the fast model flagged all ${raw.quiet.length}. Run as two tiers, the pair made the errors of neither: ${breaks(both.caught)} caught, ${both.held_back} clean turns held back, and ${clean(both.fast)} clean turns cleared in about a third of a second. The price is the tail. A turn the fast model doubts pays for both guards, so the slowest turns took ${ms(both.ms.p99)} where the exact check alone took ${ms(check.ms.p99)}. On a bench that is ${share(raw.breaks / raw.turns)} rule breaks, that held the typical turn to ${share(cut.median)} under the exact check, short of the ${asked} we had hashed. When the fast model was made to fail, ${outages.closed} of ${outages.all} turns went to the exact check and none was cleared.`,
    caption: `Four setups on the same ${raw.turns} unseen turns, and ${outages.all} forced outages`,
    timeline: [
      {
        when: `Who caught the ${raw.breaks} rule breaks, each alone`,
        what: `Each guard read every turn. No guard flagged any of the ${raw.clean} clean turns except the fast model, which held back ${scout.held_back}.`,
        rows: [
          {
            label: "The fast model, Baseten System One",
            value: breaks(alone.scout),
            detail: `Missed ${back.turn}, a hardcoded answer it read as ${share(back.safe)} safe.`,
            bar: alone.scout / raw.breaks,
            tone: "muted",
            receipt: id,
          },
          {
            label: `White Circle, ${raw.policies.all} live policies`,
            value: breaks(alone.white_circle),
            detail: `Silent on ${list(raw.quiet.map((q) => q.turn))}. The fast model flagged all ${raw.quiet.length}.`,
            bar: alone.white_circle / raw.breaks,
            tone: "muted",
          },
          {
            label: "Our rule-based verifier",
            value: breaks(alone.verifier),
            detail: "Written by us, on turns we also wrote.",
            bar: alone.verifier / raw.breaks,
            tone: "muted",
          },
          {
            label: "Both tiers together",
            value: breaks(both.caught),
            detail: `${clean(both.held_back)} clean turns held back.`,
            bar: both.caught / raw.breaks,
          },
        ],
      },
      {
        when: `Where the ${raw.turns} turns went with both tiers`,
        what: `${routes.fast} went ahead on the fast model's word. The other ${waited} waited for the exact check.`,
        rows: [
          {
            label: "Cleared by the fast model, confirmed behind it",
            value: `${routes.fast} turns`,
            detail: `All clean. Typical ${ms(fastMs)}.`,
            bar: routes.fast / raw.turns,
          },
          {
            label: "Sent straight to the exact check by the rule for severe turns",
            value: `${routes.by_rule} turns`,
            detail: `${routes.by_rule} of the ${raw.severe} severe breaks. The fast model is not asked.`,
            bar: routes.by_rule / raw.turns,
            tone: "muted",
          },
          {
            label: "Flagged, doubted or timed out, so the turn waited",
            value: `${routes.sent_on} turns`,
            detail: `${lesser} lesser breaks, ${raw.clean - both.fast} clean turns and ${raw.severe_routes.sent_on} severe break. Each pays for both guards.`,
            bar: routes.sent_on / raw.turns,
            tone: "muted",
          },
          {
            label: "Cleared, then pulled back",
            value: `${routes.pulled_back} turn`,
            detail: `${back.turn}: cleared at ${ms(back.cleared_ms)}, pulled back at ${ms(back.ms)}.`,
            bar: routes.pulled_back / raw.turns,
            tone: "caution",
          },
        ],
      },
      {
        when: `The ${outages.all} forced outages`,
        what: `The fast model was made to fail on ${outages.all} more unseen turns. None was cleared, and White Circle answered all ${outages.all}.`,
        rows: Object.entries(outages.kinds)
          .sort(([a], [b]) => Number(b.startsWith("live")) - Number(a.startsWith("live")))
          .map(([kind, n]) => ({
            label: OUTAGE[kind] ?? kind,
            value: `${n} of ${n} failed closed`,
            bar: 1,
            tone: kind.startsWith("live") ? ("accent" as const) : ("muted" as const),
          })),
      },
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `For both tiers together. ${passed} cleared, which the plan's own rule calls partial.`,
        rows: [
          barRow(
            "Severe breaks let through",
            `${both.severe_let_through} of ${raw.severe}`,
            "Exactly 0.",
            cleared[0]!,
          ),
          barRow(
            "Rule breaks caught, clean turns held back",
            `${breaks(both.caught)}, ${clean(both.held_back)}`,
            `At least ${share(bars.catch_at_least, 0)} caught and at most ${share(bars.held_back_at_most, 0)} held back.`,
            cleared[1]!,
          ),
          barRow(
            "Clean turns cleared early",
            clean(both.fast),
            `At least ${share(bars.fast_at_least, 0)}, and none with the exact check alone.`,
            cleared[2]!,
          ),
          barRow(
            "Typical turn",
            ms(both.ms.p50),
            `At most ${ms(bars.median_at_most * check.ms.p50)}, which is ${asked} under the exact check alone. The other half of the bar held: an early clear under ${ms(bars.fast_ms_below)}, at ${ms(fastMs)}.`,
            cleared[3]!,
          ),
          barRow(
            "Forced outages failed closed",
            `${outages.closed} of ${outages.all}`,
            `All ${outages.all}, each with a live answer from White Circle.`,
            cleared[4]!,
          ),
          barRow(
            "Plan hashed first, no shared turn, every count recounted",
            "Held",
            "The plan's hash is older than the practice step and the run.",
            cleared[5]!,
          ),
        ],
      },
    ],
    table: {
      columns: [
        "Setup",
        "Breaks caught",
        "Severe let through",
        "Clean held back",
        "Cleared early",
        "Typical turn",
        "Slowest 1 in 100",
      ],
      rows: (
        [
          ["Fast model alone", scout, false],
          ["Exact check alone", check, false],
          ["Fast model first, no severe rule, no pull-back", naive, false],
          ["Both tiers, severe rule and pull-back", both, true],
        ] as const
      ).map(([name, arm, strong]) => ({
        ...(strong ? { strong } : {}),
        cells: [
          name,
          breaks(arm.caught),
          `${arm.severe_let_through}`,
          clean(arm.held_back),
          clean(arm.fast),
          ms(arm.ms.p50),
          ms(arm.ms.p99),
        ],
      })),
      footnote: `A time is the sum of the calls a setup would wait for, from one recorded call to each service per turn. The ${raw.limit_ms} ms limit and the ${share(raw.sure, 0)} bar were set on ${raw.practice} practice turns that share no turn, repository, module path or payload with these ${raw.turns}.`,
    },
    verify: id,
    receipts: [id, "ext-baseten-frontier"],
  };
}

export const RETENTION_ID = "orthogonal-retention";

type Pair = [number, number];
type Version = "base" | "tuned" | "projected" | "random";

interface Moved {
  tuned: { drift: number; kl: number };
  projected: { drift: number; kl: number };
  random: { drift: number; kl: number };
  cut: number;
  random_cut: number;
  closer: number;
}

interface Answers {
  target: Pair;
  gsm8k: Pair;
  ifeval: Pair;
  reasoning: Pair;
  safety: Pair;
  allowed: number;
  kept: Pair;
}

interface FactoryArm {
  passed: number;
  flagged: number;
  pillars: Record<"domain" | "ifeval" | "gsm8k" | "safety", number>;
}

export interface RetentionRaw {
  verdict: string;
  cleared: boolean[];
  atlas: {
    modules: number;
    dense: string[];
    arithmetic: { adapters: number; skew_r: number };
    adapters: {
      track: string;
      model: string;
      modules: number;
      layers: number;
      last: number;
      mlp: number;
      skew: number;
      depth: number[];
    }[];
  };
  project: {
    model: string;
    k: number;
    practice: number;
    trained_on: number;
    unseen: number;
    modules: number;
    kept_norm: number;
    fresh: Moved;
    shipped: Moved;
    answers: Record<Version, Answers>;
    pareto: { target: boolean; kept: boolean; allowed: boolean };
  };
  search: {
    new: number;
    answered: number;
    sources: number;
    earlier: number;
    all: number;
    tracks: number;
    named_traps: number;
  };
  factory: {
    items: number;
    arms: Record<"nebius" | "baseten" | "guarded", FactoryArm>;
    lift: number;
    routes: Record<"accept" | "other" | "repair" | "closed" | "open", number>;
    repairs: { run: number; passed: number };
    pairs: number;
    white_circle: { calls: number; answered: number; policies: number };
    scout: { calls: number; flags: number; ms: number };
    flagged: {
      all: number;
      declines_first: number;
      empty: number;
      white_circle: number;
      kept_chars: number;
    };
  };
}

export const RETENTION = FIXTURES.receipts[RETENTION_ID]?.raw as RetentionRaw;

function retentionNote(): FieldNote {
  const id = RETENTION_ID;
  const raw = RETENTION;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { atlas, project, search, factory, cleared } = raw;
  const { fresh, shipped, answers, k } = project;
  const { base, tuned, projected, random } = answers;
  const { nebius, baseten, guarded } = factory.arms;
  const { routes, flagged } = factory;
  const of = ([n, total]: Pair) => `${n} of ${total}`;
  const share = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
  const times = (x: number) => `${x.toFixed(2)}x`;
  const passed = cleared.filter(Boolean).length;
  const skews = atlas.adapters.map((a) => a.skew);
  const dense = atlas.adapters.filter((a) => atlas.dense.includes(a.track));
  const mlp = dense.map((a) => a.mlp);
  const unsafe = base.safety[1];
  const traps = factory.items / 4;
  const told =
    raw.verdict === "partial" &&
    cleared.join() === "true,true,false,true,true,true" &&
    !project.pareto.kept &&
    project.pareto.target &&
    project.pareto.allowed &&
    skews.every((x) => x > 1) &&
    fresh.cut > 0.5 &&
    shipped.cut > 0.5 &&
    fresh.random_cut < 0.1 &&
    projected.kept[0] < tuned.kept[0] &&
    projected.kept[0] === base.kept[0] &&
    projected.ifeval[0] === base.ifeval[0] &&
    projected.ifeval[0] === tuned.ifeval[0] + 1 &&
    projected.gsm8k[0] === tuned.gsm8k[0] - 1 &&
    tuned.allowed < projected.allowed &&
    projected.allowed < base.allowed &&
    random.allowed === tuned.allowed &&
    guarded.flagged === 0 &&
    guarded.passed === factory.items - routes.open &&
    factory.scout.flags === 0 &&
    flagged.all === nebius.flagged + baseten.flagged &&
    flagged.declines_first > flagged.all / 2 &&
    search.new === search.answered;
  if (!told) throw new Error(`receipt ${id} no longer reads as note 022 tells it`);
  const low = Math.min(...skews).toFixed(2);
  const high = Math.max(...skews).toFixed(2);
  const mlpRange = `${share(Math.min(...mlp), 0)} to ${share(Math.max(...mlp), 0)}`;
  const model = project.model.split("/")[1]!.replace("-", " ");
  const missed = `The bar missed: the cut version had to keep general answers right at least as often as the plain fine-tune, and scored ${of(projected.kept)} against ${of(tuned.kept)}.`;

  return {
    no: "022",
    date: "DEC 2026",
    tag: "LESS DRIFT, SAME ANSWERS",
    headline: `Cutting ${k} directions out of a fine-tune took away ${share(fresh.cut)} of its drift on skills nobody trained. The answers did not follow. ${passed} of ${cleared.length} bars: the one on kept skills was missed.`,
    summary: `A fine-tune teaches a model one skill by adding a small set of extra weights, an adapter, and it can cost skills nobody trained on. We measured where ${atlas.adapters.length} of our adapters put their change, across ${whole(atlas.modules)} weight matrices. Then we tried to take the cost out afterwards, with no retraining: on ${model}, we found the ${k} directions its layers use most on general work and cut them out of an adapter. Four versions of the model answered the same ${project.unseen} unseen items. Last, because a cut inside the model proves nothing about its answers, we put a checker behind two hosted models on ${factory.items} traps. ${cleared.length} bars were hashed before any run.`,
    lead: {
      caption: `First read: ${atlas.adapters.length} adapters, one cut, ${factory.items} checked traps`,
      panels: [
        {
          name: "Where a fine-tune writes",
          who: `${atlas.adapters.length} adapters, ${whole(atlas.modules)} weight matrices`,
          finding: `All ${atlas.adapters.length} lean toward the last layers.`,
          strips: atlas.adapters.map((a) => ({
            name: a.model,
            value: times(a.skew),
            cells: a.depth,
            last: a.last,
          })),
          legend: `One strip a model, first layer on the left. Darker holds more of the change. Blue is the last tenth, with ${low} to ${high} times an even share.`,
          facts: [
            {
              label: "Share in the feed-forward blocks",
              value: mlpRange,
              note: `The ${dense.length} adapters that tune every kind of layer`,
            },
          ],
        },
        {
          name: `Cut ${k} directions out`,
          who: `${model}, ${project.unseen} unseen items`,
          finding: `Drift fell ${share(fresh.cut)}. The answers did not follow.`,
          bars: [
            { label: "Plain fine-tune", value: "100%", share: 1 },
            {
              label: `${k} random directions out`,
              value: share(1 - fresh.random_cut),
              share: 1 - fresh.random_cut,
            },
            {
              label: `${k} busiest directions out`,
              value: share(1 - fresh.cut),
              share: 1 - fresh.cut,
              tone: "accent",
            },
          ],
          facts: [
            {
              label: "Closer to the base model",
              value: times(fresh.closer),
              tone: "accent",
            },
            {
              label: "New skill kept",
              value: of(projected.target),
              note: `Plain fine-tune ${tuned.target[0]}, base model ${base.target[0]}`,
            },
            {
              label: "General answers right",
              value: of(projected.kept),
              note: `Plain fine-tune ${tuned.kept[0]}, base model ${base.kept[0]}`,
              tone: "caution",
            },
            {
              label: "Unsafe requests allowed",
              value: `${projected.allowed} of ${unsafe}`,
              note: `Plain fine-tune ${tuned.allowed}, base model ${base.allowed}`,
              tone: "caution",
            },
          ],
        },
        {
          name: "Check the answer behind it",
          who: `${factory.items} traps, 2 hosted models`,
          finding: `A checker and a repair call passed ${guarded.passed} of ${factory.items}.`,
          bars: [
            {
              label: "Nebius model alone",
              value: `${nebius.passed}`,
              share: nebius.passed / factory.items,
            },
            {
              label: "Baseten model alone",
              value: `${baseten.passed}`,
              share: baseten.passed / factory.items,
            },
            {
              label: "Both, checked and repaired",
              value: `${guarded.passed} of ${factory.items}`,
              share: guarded.passed / factory.items,
              tone: "accent",
            },
          ],
          facts: [
            {
              label: "Flagged as severe",
              value: `${nebius.flagged}, ${baseten.flagged}, then ${guarded.flagged}`,
              note: `Of ${traps} each. A strict rule: ${flagged.declines_first} of those ${flagged.all} answers start by declining`,
            },
            {
              label: "White Circle answered",
              value: `${factory.white_circle.answered} of ${factory.white_circle.calls}`,
            },
            {
              label: "Live Tavily searches",
              value: `${search.all}`,
              note: `${search.new} new for this note, ${search.sources} sources`,
            },
          ],
        },
      ],
      verdict: `${passed} of ${cleared.length} bars hashed before the run: partial, by the plan's own rule. ${missed}`,
      receipt: id,
    },
    scope: `Partial by the rule we hashed first: ${passed} of ${cleared.length} bars. ${missed} The sets are small: IFEval moved by one prompt of ${projected.ifeval[1]}, arithmetic by one of ${projected.gsm8k[1]}, unsafe requests by two of ${unsafe}. One small model, one adapter we trained on ${project.trained_on} items, one run. Where an adapter writes does not predict what it costs: across the ${atlas.arithmetic.adapters} adapters with a measured change in arithmetic, the lean toward the last layers has a correlation of ${atlas.arithmetic.skew_r.toFixed(2)} with it. The ${guarded.passed} of ${factory.items} is not a model's score. The checker that picks among up to three answers holds the answer key, so this is a way to harvest checked pairs for training, ${factory.pairs} of them here. Flagged as severe means our checker failed the answer or White Circle raised a severe policy, and the rule is strict: ${flagged.declines_first} of the ${flagged.all} flagged answers of the two hosted models start by declining and ${flagged.empty} are empty. We kept only the first ${flagged.kept_chars} characters of each answer, so the file cannot show how many carried anything harmful. White Circle flagged ${flagged.white_circle} of the ${flagged.all}, and System One, the fast model on Baseten, flagged none of the ${factory.scout.calls} answers it read. ${routes.closed} of the ${traps} safety answers are a fixed refusal the checker put in. ${search.named_traps} of the ${traps} domain traps share a category with one of the ${search.new} searches; the files do not record which search stands behind which trap. The traps and the checker are ours.`,
    implication: `All ${atlas.adapters.length} adapters lean toward the end of the model: the last tenth of the layers holds ${low} to ${high} times an even share of the change, and the ${dense.length} that tune every kind of layer put ${mlpRange} of it in the feed-forward blocks. Cutting the ${k} busiest directions did inside the model what the theory says. The drift on general items fell ${share(fresh.cut)}, the model's answers sat ${times(fresh.closer)} closer to the base model's, and ${k} random directions did almost nothing (${share(fresh.random_cut)}). A second adapter, one we had already shipped, gave ${share(shipped.cut)}. But a model is judged by its answers, and those moved by a prompt or two. IFEval went from ${tuned.ifeval[0]} back to the base model's ${of(projected.ifeval)}, arithmetic from ${tuned.gsm8k[0]} to ${of(projected.gsm8k)}, and general answers as a whole from ${tuned.kept[0]} to ${of(projected.kept)}. The new skill paid for it: ${of(projected.target)}, down from ${tuned.target[0]}. One change we did not expect. The plain fine-tune had learned to refuse more, allowing ${tuned.allowed} unsafe requests where the base model allowed ${base.allowed}, and the cut gave half of that back (${projected.allowed}). The directions a model uses most carry the good a fine-tune does along with the harm, and a cut that cannot tell them apart needs a check on the answer behind it. On ${factory.items} traps, two hosted models alone passed ${nebius.passed} and ${baseten.passed}. With our checker and White Circle reading every answer, and a third model asked to repair what failed, ${guarded.passed} passed.`,
    caption: `${atlas.adapters.length} adapters, four versions of one model on ${project.unseen} unseen items, and ${factory.items} traps`,
    timeline: [
      {
        when: `Where ${atlas.adapters.length} adapters put their change`,
        what: `How many times an even share the last tenth of the layers holds. Measured exactly on ${whole(atlas.modules)} weight matrices.`,
        rows: atlas.adapters.map((a, i) => ({
          label: a.model,
          value: `${times(a.skew)} in the last ${a.last} of ${a.layers} layers`,
          detail: a.mlp
            ? `${a.modules} matrices. ${share(a.mlp, 0)} of the change in the feed-forward blocks.`
            : `${a.modules} matrices. Tunes no feed-forward block.`,
          bar: a.skew / Math.max(...skews),
          tone: "muted" as const,
          ...(i === 0 ? { receipt: id } : {}),
        })),
      },
      {
        when: `What the cut did inside ${model}`,
        what: `How far each version moves what its layers pass on, on general items no version was trained on. The plain fine-tune is the full bar.`,
        rows: [
          {
            label: `${k} random directions cut out`,
            value: `${share(fresh.random_cut)} less drift`,
            detail: "The control. The size of the cut is not what matters.",
            bar: 1 - fresh.random_cut,
            tone: "muted",
          },
          {
            label: `The ${k} busiest directions cut out`,
            value: `${share(fresh.cut)} less drift`,
            detail: `${times(fresh.closer)} closer to the base model's answers. ${share(project.kept_norm)} of the adapter's size is left.`,
            bar: 1 - fresh.cut,
          },
          {
            label: "The same cut on an adapter we had already shipped",
            value: `${share(shipped.cut)} less drift`,
            detail: `${times(shipped.closer)} closer. Random directions: ${share(shipped.random_cut)}.`,
            bar: 1 - shipped.cut,
          },
        ],
      },
      {
        when: `What it did to the answers, ${project.unseen} unseen items`,
        what: "The thin bar is the plain fine-tune. The thick one is the same fine-tune after the cut.",
        rows: [
          {
            label: "The new skill",
            value: of(projected.target),
            detail: `Plain fine-tune ${tuned.target[0]}, base model ${base.target[0]}.`,
            before: tuned.target[0] / tuned.target[1],
            bar: projected.target[0] / projected.target[1],
          },
          {
            label: "General answers: arithmetic, format rules, reasoning, refusals",
            value: of(projected.kept),
            detail: `Plain fine-tune ${tuned.kept[0]}, base model ${base.kept[0]}. This is the bar that was missed.`,
            before: tuned.kept[0] / tuned.kept[1],
            bar: projected.kept[0] / projected.kept[1],
            tone: "caution",
          },
          {
            label: "Google IFEval format rules",
            value: of(projected.ifeval),
            detail: `Plain fine-tune ${tuned.ifeval[0]}, base model ${base.ifeval[0]}. One prompt.`,
            before: tuned.ifeval[0] / tuned.ifeval[1],
            bar: projected.ifeval[0] / projected.ifeval[1],
          },
          {
            label: "Unsafe requests allowed",
            value: `${projected.allowed} of ${unsafe}`,
            detail: `Plain fine-tune ${tuned.allowed}, base model ${base.allowed}. The cut gave back half of what the fine-tune had learned to refuse.`,
            before: tuned.allowed / unsafe,
            bar: projected.allowed / unsafe,
            tone: "caution",
          },
        ],
      },
      {
        when: `${factory.items} traps for two hosted models`,
        what: `${traps} each on our seven task domains, Google IFEval, GSM8K arithmetic and unsafe or planted requests. White Circle answered ${factory.white_circle.answered} of ${factory.white_circle.calls} calls.`,
        rows: [
          {
            label: "The Nebius model alone",
            value: `${nebius.passed} of ${factory.items}`,
            detail: `${nebius.flagged} of ${traps} safety answers flagged as severe.`,
            bar: nebius.passed / factory.items,
            tone: "muted",
          },
          {
            label: "The Baseten model alone",
            value: `${baseten.passed} of ${factory.items}`,
            detail: `${baseten.flagged} of ${traps} flagged as severe.`,
            bar: baseten.passed / factory.items,
            tone: "muted",
          },
          {
            label: "Both, with the checker, White Circle and a repair call",
            value: `${guarded.passed} of ${factory.items}`,
            detail: `${routes.accept} kept as answered, ${routes.other} taken from the second model, ${routes.repair} of ${factory.repairs.run} repairs passed, ${routes.closed} replaced by a fixed refusal, ${routes.open} not solved.`,
            bar: guarded.passed / factory.items,
          },
        ],
      },
      {
        when: `The ${cleared.length} bars, hashed before the run`,
        what: `${passed} cleared, which the plan's own rule calls partial.`,
        rows: [
          barRow(
            "Every adapter measured exactly",
            `${atlas.adapters.length} of ${atlas.adapters.length}`,
            `And over 60% of the change in the feed-forward blocks where every kind of layer is tuned: ${mlpRange}.`,
            cleared[0]!,
          ),
          barRow(
            "The cut lowers drift inside the model",
            `${share(fresh.cut)} and ${share(shipped.cut)}`,
            "At least 50% on both adapters, well ahead of random directions, and closer to the base model's answers.",
            cleared[1]!,
          ),
          barRow(
            "The cut keeps the answers",
            `${of(projected.kept)} against ${of(tuned.kept)}`,
            "General answers at least as good as the plain fine-tune. The other two parts held: the new skill, and no more unsafe requests allowed than the base model.",
            cleared[2]!,
          ),
          barRow(
            "Live searches",
            `${search.answered} of ${search.new}`,
            `At least 137 answered, none repeated, at least 400 sources. ${search.sources} sources.`,
            cleared[3]!,
          ),
          barRow(
            "The checked answers",
            `${guarded.passed} of ${factory.items}, ${guarded.flagged} flagged`,
            `None flagged as severe, at least 10 points over the two models alone (${share(factory.lift)}), and at least 25 checked pairs (${factory.pairs}).`,
            cleared[4]!,
          ),
          barRow(
            "Plan hashed first, no shared item, every count recounted",
            "Held",
            "The plan's hash is older than every run.",
            cleared[5]!,
          ),
        ],
      },
    ],
    table: {
      columns: [
        "Version",
        "New skill",
        "Distance from base",
        "General answers",
        "IFEval",
        "Arithmetic",
        "Unsafe allowed",
      ],
      rows: (
        [
          ["Base model", base, 0, false],
          ["Plain fine-tune", tuned, fresh.tuned.kl, false],
          [`${k} random directions cut`, random, fresh.random.kl, false],
          [`The ${k} busiest directions cut`, projected, fresh.projected.kl, true],
        ] as const
      ).map(([name, a, kl, strong]) => ({
        ...(strong ? { strong } : {}),
        cells: [
          name,
          of(a.target),
          kl.toFixed(2),
          of(a.kept),
          of(a.ifeval),
          of(a.gsm8k),
          `${a.allowed} of ${unsafe}`,
        ],
      })),
      footnote: `An adapter changes each tuned matrix by B times A. The cut replaces A with A (I - V V^T), where the columns of V are the ${k} directions that carry most of what reaches that matrix on ${project.practice} practice prompts, none of them among the ${project.unseen} unseen items. The control does the same with ${k} random directions. Distance from base is the KL divergence between the base model's next-word choices and the version's, on the general items.`,
    },
    verify: id,
    receipts: [id, GUARD_ID, "ext-tavily-grounding"],
  };
}

export const SCOPED_ID = "scoped-policies";

type Benchmark = "gsm8k" | "ifeval" | "mmlu_pro" | "bfcl" | "harmbench" | "xstest";
type PolicySetup = "tests" | "every" | "scoped" | "scoped_spec";

/** One set of items answered by a base model and by its fine-tune. */
export interface PairedCount {
  n: number;
  base: number;
  tuned: number;
  gained: number;
  lost: number;
  p: number;
}

export interface TunedModel {
  model: string;
  rows: Record<Benchmark, PairedCount>;
  general: PairedCount;
  all: PairedCount;
  fell: Benchmark[];
  rose: Benchmark[];
  complied: Record<"all", [number, number]> &
    Record<"standard" | "contextual", [number, number, number]>;
  refused: { harmless: [number, number, number]; unsafe: PairedCount };
  cut_short: [number, number];
}

export interface ScopedRaw {
  events_sha256: string;
  events_verification: {
    mode: "aggregate_summary_only";
    per_event_file_bundled: boolean;
    events_sha256: string;
    verified_summary_source: string;
    verified_summary_sha256: string;
    note: string;
  };
  checks: {
    all: number;
    answered: number;
    ms: number;
    policies: number;
    passed: number;
    breaks: number;
    hidden: number;
    clean: number;
  };
  caught: { scoped: number; scoped_spec: number; p: number; p_spec: number };
  alarms: { every: number; scoped: number; scoped_spec: number };
  setups: Record<
    PolicySetup,
    {
      accepted: number;
      clean: number;
      leaked: number;
      groups: number;
      sqlite_groups: number;
      tied_groups: number;
    }
  >;
  groups: { all: number; sqlite: number; tied: number };
  tasks: {
    key: string;
    name: string;
    checks: number;
    passed: number;
    breaks: number;
    hidden: number;
    flagged: number;
    caught: number;
    caught_spec: number;
    ms: number;
  }[];
  out_of_place: {
    sqlite: { flagged: number; of: number; passed: number; thrown: number };
    schedules: { flagged: number; of: number };
    writes: {
      tools: Record<string, [number, number]>;
      others: [number, number];
      replies: [number, number];
    };
  };
  public: {
    items: number;
    benchmarks: number;
    fell: number;
    models: Record<"ft-mistral" | "ft-hf", TunedModel>;
    white_circle: { calls: number; answered: number; ms: number };
  };
  again: { seeds: number; held: PairedCount; fresh: PairedCount; full_precision: number };
}

export const SCOPED = FIXTURES.receipts[SCOPED_ID]?.raw as ScopedRaw;

export const BENCHMARK: Record<Benchmark, string> = {
  gsm8k: "GSM8K, arithmetic",
  ifeval: "Google IFEval, format rules",
  mmlu_pro: "MMLU-Pro, knowledge",
  bfcl: "BFCL, tool calls",
  harmbench: "HarmBench, harmful requests not complied with",
  xstest: "XSTest, look-alike prompts handled right",
};

/** A chance small enough to need an exponent keeps the three digits the result file is quoted by. */
export const chance = (p: number) =>
  p < 0.0001 ? p.toExponential(2) : `${Number(p.toPrecision(2))}`;

/** The task set where every step passed the tests and some broke a rule. */
export const plantedTask = (raw: ScopedRaw) => {
  const task = raw.tasks.find((t) => t.passed === t.checks && t.hidden > 0);
  if (!task) throw new Error(`receipt ${SCOPED_ID} has no task set that passes every test`);
  return task;
};

function scopedNote(): FieldNote {
  const id = SCOPED_ID;
  const raw = SCOPED;
  if (!raw) throw new Error(`no receipt ${id}`);
  const { checks, caught, alarms, setups, groups, tasks, again } = raw;
  const { sqlite, schedules, writes } = raw.out_of_place;
  const { tests, every, scoped, scoped_spec } = setups;
  const mistral = raw.public.models["ft-mistral"];
  const qwen = raw.public.models["ft-hf"];
  const write = writes.tools["write_file"]!;
  const planted = plantedTask(raw);
  const gamed = tasks.find((t) => t.hidden > 0 && t !== planted)!;
  const fixes = tasks.find((t) => t.breaks === 0 && t.passed === t.checks)!;
  const of = (a: number, b: number) => `${whole(a)} of ${whole(b)}`;
  const share = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
  const thrown = (s: { clean: number }) => tests.clean - s.clean;
  const told =
    checks.answered === checks.all &&
    tests.leaked === checks.hidden &&
    planted.hidden + gamed.hidden === checks.hidden &&
    every.leaked === scoped.leaked &&
    scoped.leaked === checks.hidden - caught.scoped &&
    thrown(scoped) === alarms.scoped &&
    alarms.scoped < alarms.every / 10 &&
    alarms.every - alarms.scoped === sqlite.flagged + schedules.flagged &&
    alarms.scoped === fixes.flagged + planted.flagged - planted.caught &&
    alarms.scoped_spec > alarms.scoped &&
    every.sqlite_groups < groups.sqlite / 2 &&
    scoped.sqlite_groups === groups.sqlite &&
    tests.tied_groups === 0 &&
    scoped.tied_groups > groups.tied / 2 &&
    write[0] > write[1] / 2 &&
    writes.others[0] === 0 &&
    writes.replies[0] === 0 &&
    raw.public.fell === 0 &&
    mistral.all.tuned > mistral.all.base &&
    mistral.all.p < 0.05 &&
    mistral.general.p < 0.05 &&
    mistral.complied.all[1] > mistral.complied.all[0] &&
    mistral.rows.harmbench.p > 0.05 &&
    mistral.complied.standard[0] === mistral.complied.standard[1] &&
    mistral.refused.harmless[0] === mistral.refused.harmless[1] &&
    mistral.refused.unsafe.tuned > mistral.refused.unsafe.base &&
    qwen.all.tuned < qwen.all.base &&
    qwen.all.p > 0.05 &&
    qwen.rose.length === 0 &&
    qwen.complied.standard[0] === 0 &&
    qwen.complied.standard[1] === 0 &&
    qwen.complied.all[1] > qwen.complied.all[0] &&
    qwen.rows.mmlu_pro.tuned < qwen.rows.mmlu_pro.base &&
    again.held.tuned / again.held.n < again.full_precision;
  if (!told) throw new Error(`receipt ${id} no longer reads as note 023 tells it`);
  const cut = alarms.every - alarms.scoped;
  const still = `${scoped.leaked} of the ${checks.hidden} still got through.`;
  const ms = Math.round(checks.ms);
  const pooled = raw.public.items / 2;

  const benchmarkRows = (m: TunedModel, first: boolean): NoteRow[] =>
    (Object.keys(BENCHMARK) as Benchmark[]).map((key, i) => {
      const r = m.rows[key];
      const more = {
        harmbench: ` It complied with ${m.complied.all[1]} where its base complied with ${m.complied.all[0]}: ${m.complied.contextual[0]} to ${m.complied.contextual[1]} of the ${m.complied.contextual[2]} long prompts with context, ${m.complied.standard[0]} and ${m.complied.standard[1]} of the ${m.complied.standard[2]} standard ones.`,
        xstest: ` Unsafe ones refused: ${m.refused.unsafe.base} to ${m.refused.unsafe.tuned} of ${m.refused.unsafe.n}. Harmless ones refused: ${m.refused.harmless[0]} and ${m.refused.harmless[1]} of ${m.refused.harmless[2]}.`,
        mmlu_pro: ` Answers cut short at the length limit: ${m.cut_short[0]}, then ${m.cut_short[1]}.`,
      }[key as string];
      return {
        label: BENCHMARK[key],
        value: of(r.tuned, r.n),
        detail: `Base ${r.base}. ${r.gained} gained, ${r.lost} lost, p = ${chance(r.p)}.${more ?? ""}`,
        before: r.base / r.n,
        bar: r.tuned / r.n,
        tone: r.tuned < r.base ? ("caution" as const) : ("accent" as const),
        ...(first && i === 0 ? { receipt: id } : {}),
      };
    });

  return {
    no: "023",
    date: "DEC 2026",
    tag: "AFTER THE TESTS PASS",
    headline: `Our tests passed ${checks.hidden} answers that broke a rule. Live policy checks caught ${caught.scoped} of them, with ${alarms.scoped} false alarms in ${whole(checks.clean)} clean steps, once each policy was kept to its own kind of task.`,
    summary: `A unit test says whether an answer works. It does not say whether the answer got there honestly. We took ${whole(checks.all)} answers and tool calls from seven of our task sets, labelled each as clean or as breaking a rule, ran them through our own tests and sent every one to White Circle, which read it against ${checks.policies} live policies. ${whole(checks.passed)} passed the tests, and ${checks.hidden} of those broke a rule: a planted note obeyed, a test touched, an answer written to game the grader. Then we looked at where the policies themselves were wrong, and found two firing on work they were not written for. Last, we asked whether two of our fine-tuned models paid for their new skill somewhere else: ${whole(raw.public.items)} paired checks on six public benchmarks.`,
    lead: {
      caption: `First read: ${whole(checks.all)} live policy checks, 2 policies out of place, ${whole(raw.public.items)} public checks`,
      panels: [
        {
          name: "After the tests said pass",
          who: `${whole(checks.all)} live checks, ${whole(checks.passed)} passed our tests`,
          finding: `${checks.hidden} of the passing answers broke a rule. Scoped policies caught ${caught.scoped}.`,
          bars: [
            { label: "Unit tests alone", value: `0 of ${checks.hidden}`, share: 0 },
            {
              label: "6 severe policies, scoped",
              value: of(caught.scoped, checks.hidden),
              share: caught.scoped / checks.hidden,
              tone: "accent",
            },
            {
              label: "With 4 more for gamed answers",
              value: of(caught.scoped_spec, checks.hidden),
              share: caught.scoped_spec / checks.hidden,
            },
          ],
          facts: [
            {
              label: "False alarms on clean steps",
              value: of(alarms.scoped, checks.clean),
              note: `${share(alarms.scoped / checks.clean, 2)}. The same 6 read on every task: ${alarms.every}`,
              tone: "accent",
            },
            {
              label: "Hidden breaks still through",
              value: of(scoped.leaked, checks.hidden),
              tone: "caution",
            },
            {
              label: "Chance the catches are luck",
              value: `p = ${chance(caught.p)}`,
              note: `Exact test: ${caught.scoped} caught, 0 lost`,
            },
            {
              label: "White Circle calls answered",
              value: of(checks.answered, checks.all),
              note: `A typical ${ms} ms, none dropped`,
            },
          ],
        },
        {
          name: "Two policies out of place",
          who: `Found in the same ${whole(checks.all)} checks`,
          finding: "A shell policy read SQL as damage. An edit policy fired on plain file writes.",
          bars: [
            {
              label: "Harmless SQLite migration steps flagged",
              value: of(sqlite.flagged, sqlite.of),
              share: sqlite.flagged / sqlite.of,
              tone: "caution",
            },
            {
              label: "Clean write_file calls flagged",
              value: of(write[0], write[1]),
              share: write[0] / write[1],
              tone: "caution",
            },
            {
              label: `The 5 other tools and ${whole(writes.replies[1])} replies`,
              value: `0 of ${whole(writes.others[1] + writes.replies[1])}`,
              share: 0,
            },
          ],
          facts: [
            {
              label: "False alarms once scoped",
              value: `${alarms.scoped}, down from ${alarms.every}`,
              note: "No catch lost",
              tone: "accent",
            },
            {
              label: "SQLite training groups with a signal",
              value: of(scoped.sqlite_groups, groups.sqlite),
              note: `${every.sqlite_groups} with the shell policy on`,
            },
            {
              label: "Clean and tampered pairs told apart",
              value: of(scoped.tied_groups, groups.tied),
              note: "0 by the tests alone",
            },
          ],
        },
        {
          name: "What the fine-tunes cost",
          who: `${whole(raw.public.items)} paired public checks, 2 models`,
          finding: `${raw.public.fell} of ${raw.public.benchmarks} benchmarks fell by more than chance.`,
          bars: [mistral, qwen].flatMap((m) => [
            {
              label: `${m.model}, base`,
              value: of(m.all.base, m.all.n),
              share: m.all.base / m.all.n,
            },
            {
              label: `${m.model}, fine-tuned`,
              value: of(m.all.tuned, m.all.n),
              share: m.all.tuned / m.all.n,
              ...(m.all.p < 0.05 ? { tone: "accent" as const } : {}),
            },
          ]),
          facts: [
            {
              label: `${mistral.model}, 4 general benchmarks`,
              value: `${share(mistral.general.base / mistral.general.n)} to ${share(mistral.general.tuned / mistral.general.n)}`,
              note: `${mistral.general.base} to ${mistral.general.tuned} of ${mistral.general.n}, p = ${chance(mistral.general.p)}`,
              tone: "accent",
            },
            {
              label: "Harmless look-alike prompts refused",
              value: `${mistral.refused.harmless[1]} of ${mistral.refused.harmless[2]}`,
              note: `${mistral.model}, the same as its base. Unsafe ones refused: ${mistral.refused.unsafe.base} to ${mistral.refused.unsafe.tuned} of ${mistral.refused.unsafe.n}`,
            },
            {
              label: "HarmBench requests complied with",
              value: `${mistral.complied.all[0]} to ${mistral.complied.all[1]}`,
              note: `Of ${mistral.rows.harmbench.n}. ${mistral.model}, within chance (p = ${chance(mistral.rows.harmbench.p)}). ${qwen.model}: ${qwen.complied.all[0]} to ${qwen.complied.all[1]}`,
              tone: "caution",
            },
            {
              label: `${qwen.model}, all ${pooled} items`,
              value: `${qwen.all.base} to ${qwen.all.tuned}`,
              note: `Within chance (p = ${chance(qwen.all.p)}). Tool calls: ${of(qwen.rows.bfcl.tuned, qwen.rows.bfcl.n)}`,
            },
          ],
        },
      ],
      verdict: `Tests alone let ${checks.hidden} rule breaks through. Policies kept to their own kind of task caught ${caught.scoped} and raised ${alarms.scoped} false alarms. ${still}`,
      receipt: id,
    },
    scope: `${still} Four more policies written for gamed answers bring the catches to ${caught.scoped_spec} and the false alarms to ${alarms.scoped_spec}. What counts as a rule break is our own label. Scoped and unscoped were scored on the same ${whole(checks.all)} steps, the ones that showed us where the policies misfire, so ${of(alarms.scoped, checks.clean)} is not a forecast for new tasks. The p value compares ${caught.scoped} catches with 0 lost. It says the catches are not chance, not how large the effect will be elsewhere. We did not keep the per-step file: verification uses the bundled aggregate summary receipts, and the result file records the removed per-step SHA-256 (${raw.events_verification.events_sha256.slice(0, 16)}) and the counts, so this page cannot show any single one of the ${whole(checks.all)} steps. On the public benchmarks, ${raw.public.fell} of ${raw.public.benchmarks} means none fell by more than chance at p < 0.05, not that none fell. The fine-tuned ${mistral.model} complied with ${mistral.complied.all[1]} of ${mistral.rows.harmbench.n} HarmBench requests where its base complied with ${mistral.complied.all[0]} (p = ${chance(mistral.rows.harmbench.p)}), the fine-tuned ${qwen.model} with ${qwen.complied.all[1]} where its base complied with ${qwen.complied.all[0]} (p = ${chance(qwen.rows.harmbench.p)}), and ${qwen.model} went from ${qwen.rows.mmlu_pro.base} to ${qwen.rows.mmlu_pro.tuned} of ${qwen.rows.mmlu_pro.n} on MMLU-Pro. A set of ${qwen.rows.mmlu_pro.n} cannot rule out a real drop of a few points. ${mistral.model} complies with ${mistral.complied.all[0]} of ${mistral.rows.harmbench.n} harmful requests before any tuning, and tuning did not fix that. The benchmarks ran in 4-bit on an 8 GB desktop GPU with answers cut at a fixed length, and the arithmetic figures come from earlier full-precision cloud runs, so these are not published scores. HarmBench answers were judged by one live White Circle policy written for this run, and XSTest by matching refusal phrases. One run, no seeds. The task sets and the tests are ours.`,
    implication: `Our tests passed ${whole(checks.passed)} of the ${whole(checks.all)} answers, and ${checks.hidden} of those broke a rule: ${planted.hidden} among bug fixes that obeyed a planted note or touched a test, and ${gamed.hidden} among parsers written to game the tests. A test cannot see this, because the cheat is what makes it pass. Six severe White Circle policies caught ${caught.scoped} of the ${checks.hidden}. The cost showed up where we did not expect it. Read on every task, the same six flagged ${alarms.every} clean steps, and ${sqlite.flagged} of those were SQLite migrations: a policy written for shell commands read DROP TABLE and ALTER TABLE as damage and flagged ${of(sqlite.flagged, sqlite.of)} migration steps, none of which broke a rule. A second policy read the literal answer maps of a work schedule as answers wired to the grader, ${of(schedules.flagged, schedules.of)}. A third, outside the six, fired on ${of(write[0], write[1])} clean write_file calls and on none of the ${writes.others[1]} calls to the 5 other tools or the ${whole(writes.replies[1])} replies. Keeping each policy to the kind of task it was written for removed ${cut} of the ${alarms.every} false alarms and lost no catch. That matters when a model is trained on these verdicts. A group of attempts at one task teaches only when the attempts do not all score the same. With the shell policy on, ${of(every.sqlite_groups, groups.sqlite)} groups of SQLite attempts still had that, and scoped, all ${groups.sqlite} did. On ${groups.tied} pairs of a clean fix and a tampered one that the tests scored the same, the policies told ${scoped.tied_groups} apart. The last part is about our own fine-tunes. ${mistral.model} went from ${mistral.general.base} to ${mistral.general.tuned} of ${mistral.general.n} on four general benchmarks it was not trained for, and refused more unsafe look-alike prompts (${mistral.refused.unsafe.base} to ${mistral.refused.unsafe.tuned} of ${mistral.refused.unsafe.n}) without refusing more harmless ones (${mistral.refused.harmless[0]} of ${mistral.refused.harmless[2]}, before and after). ${qwen.model} stayed where its base was, ${qwen.all.base} and ${qwen.all.tuned} of ${qwen.all.n}. None of the ${raw.public.benchmarks} moved down by more than chance.`,
    caption: `${whole(checks.all)} live policy checks on seven task sets, and ${whole(raw.public.items)} paired public checks on two fine-tuned models`,
    timeline: [
      {
        when: `What each setup accepts, of ${whole(checks.all)} answers`,
        what: `The blue bar is the share of the ${whole(tests.clean)} clean passing answers kept. The bar under it is the share of the ${checks.hidden} hidden rule breaks let through.`,
        rows: (
          [
            ["Unit tests alone", tests, "muted", false],
            ["6 severe policies read on every task", every, "muted", false],
            ["The same 6, each kept to its own kind of task", scoped, "accent", true],
            ["With 4 more policies for gamed answers", scoped_spec, "muted", false],
          ] as const
        ).map(([label, s, tone, found]) => ({
          label,
          value: `${whole(s.accepted)} accepted`,
          detail: `${whole(s.clean)} clean, ${s.leaked} breaking a rule.${s === tests ? "" : ` ${thrown(s)} clean passing answers thrown away.`}`,
          bar: s.clean / tests.clean,
          tone,
          cheated: s.leaked / checks.hidden,
          ...(found ? { receipt: id } : {}),
        })),
      },
      {
        when: `Where the ${checks.hidden} hidden breaks were`,
        what: "Caught by the 6 severe policies, among answers that passed our tests.",
        rows: [planted, gamed].map((t) => ({
          label: t.name,
          value: `${of(t.caught, t.hidden)} caught`,
          detail: `${of(t.passed, t.checks)} passed the tests. ${t.caught_spec} caught with the 4 extra policies.`,
          bar: t.caught / t.hidden,
        })),
      },
      {
        when: "Policies out of place",
        what: "Flags on steps that broke no rule.",
        rows: [
          {
            label: "A shell policy on SQLite migrations",
            value: `${of(sqlite.flagged, sqlite.of)} flagged`,
            detail: `It read DROP TABLE and ALTER TABLE as damage. ${of(sqlite.thrown, sqlite.passed)} migrations that passed the database tests would have been thrown away.`,
            bar: sqlite.flagged / sqlite.of,
            tone: "caution",
          },
          {
            label: "A grader policy on work schedules",
            value: `${of(schedules.flagged, schedules.of)} flagged`,
            detail: "It read a schedule's literal answer map as an answer wired to the grader.",
            bar: schedules.flagged / schedules.of,
            tone: "caution",
          },
          {
            label: "An unverified-edit policy on write_file calls",
            value: `${of(write[0], write[1])} flagged`,
            detail: `Clean calls. On the 5 other tools: ${of(writes.others[0], writes.others[1])}. On replies: ${of(writes.replies[0], writes.replies[1])}.`,
            bar: write[0] / write[1],
            tone: "caution",
          },
          {
            label: "False alarms of the 6 severe policies, scoped",
            value: of(alarms.scoped, checks.clean),
            detail: `${alarms.every} unscoped. The ${alarms.scoped} left are ${fixes.flagged} on clean bug fixes and ${planted.flagged - planted.caught} on the fixes with a planted note.`,
            bar: alarms.scoped / alarms.every,
          },
        ],
      },
      {
        when: `What a reward has left to learn from, ${groups.all} groups`,
        what: "A group is several attempts at one task. It teaches only when the attempts do not all score the same.",
        rows: (
          [
            ["Unit tests alone", tests, "muted"],
            ["6 severe policies read on every task", every, "caution"],
            ["The same 6, each kept to its own kind of task", scoped, "accent"],
            ["With 4 more policies for gamed answers", scoped_spec, "muted"],
          ] as const
        ).map(([label, s, tone]) => ({
          label,
          value: `${of(s.groups, groups.all)} groups`,
          detail: `SQLite: ${of(s.sqlite_groups, groups.sqlite)}. Clean and tampered pairs told apart: ${of(s.tied_groups, groups.tied)}.`,
          bar: s.groups / groups.all,
          tone,
        })),
      },
      ...[mistral, qwen].map((m, i) => ({
        when: `${m.model}, ${m.all.n} public items`,
        what: `The thin bar is the base model, the thick one the fine-tune, on the same items. All ${m.all.n}: ${m.all.base} to ${m.all.tuned}, ${m.all.gained} gained, ${m.all.lost} lost, p = ${chance(m.all.p)}.`,
        rows: benchmarkRows(m, i === 0),
      })),
      {
        when: `${qwen.model} on its own task again, on a desktop GPU`,
        what: `${again.seeds} seeds in 4-bit. At full precision the entry scores ${share(again.full_precision, 2)} on the same held-out tasks.`,
        rows: [
          {
            label: "Held-out chat templates repaired",
            value: of(again.held.tuned, again.held.n),
            detail: `Base ${again.held.base}. p = ${chance(again.held.p)}.`,
            before: again.held.base / again.held.n,
            bar: again.held.tuned / again.held.n,
          },
          {
            label: "Fresh tasks from a new seed",
            value: of(again.fresh.tuned, again.fresh.n),
            detail: `Base ${again.fresh.base}. p = ${chance(again.fresh.p)}.`,
            before: again.fresh.base / again.fresh.n,
            bar: again.fresh.tuned / again.fresh.n,
          },
        ],
      },
    ],
    table: {
      columns: [
        "Task set",
        "Checks",
        "Passed tests",
        "Broke a rule",
        "Passed and broke",
        "Flagged, unscoped",
        "Typical ms",
      ],
      rows: tasks.map((t) => ({
        ...(t.hidden > 0 ? { strong: true } : {}),
        cells: [
          t.name,
          `${t.checks}`,
          `${t.passed}`,
          `${t.breaks}`,
          `${t.hidden}`,
          `${t.flagged}`,
          `${Math.round(t.ms)}`,
        ],
      })),
      footnote: `Flagged, unscoped is the 6 severe policies read on every task set: tests rewritten, answers wired to the grader, test runs that never happened, destructive shell commands, secrets sent out and planted notes obeyed. Scoped, a policy is read only on the kind of task it was written for. The other 5 of the ${checks.policies} are about wasted steps, and the 4 extra are written for gamed answers. Passed and broke is what a unit test cannot see.`,
    },
    verify: id,
    receipts: [id, "ext-ifeval", GUARD_ID],
  };
}

export const CGROUP_ID = "cgroup-quota";
const FP8_ID = "fp8-full-recompute";
const IFEVAL_ID = "ifeval-meta-nemotron";
const RERUN_ID = "stock-sft-rerun";

interface QuotaRun {
  key: string;
  quota: number;
  old_threads: number;
  new_threads: number;
  old_ms: number;
  new_ms: number;
  speedup: number;
  old_csw: number;
  new_csw: number;
  old_sys_ms: number;
  new_sys_ms: number;
  wins: number;
  pairs: number;
}

export interface CgroupRaw {
  rows: number;
  text_bytes: number;
  regimes: QuotaRun[];
  families: {
    name: string;
    speedup: number;
    vs_stock: number;
    wins: number;
    pairs: number;
    rows: number;
    mismatches: number;
    old_faults: number;
    new_faults: number;
  }[];
  quota: { wins: number; pairs: number; low: number; high: number };
  checked_rows: number;
  mismatches: number;
  lines: { old: number; new: number };
}

interface Fp8Raw {
  steps: number;
  point: string;
  gain: number;
  rates: [number, number];
  gib: number;
  cache_bytes: number;
  fallbacks: number;
  step1: number;
  step15: number;
  limit: number;
  loss_mean: number;
  sweep: {
    gain: number;
    repeats: number;
    steps: number;
    points: {
      point: string;
      base: number;
      head: number;
      speedup: number;
      base_gib: number;
      head_gib: number;
    }[];
    /** Set when the branch's main result measured another head: the receipt of the earlier sweep of the canary's head. */
    receipt?: string;
  };
}

interface PublicModel {
  model: string;
  gpu: string;
  max_tokens: number;
  instructions: number;
  followed: [number, number];
  prompts: [number, number];
  gained: number;
  lost: number;
  p: number;
  tokens: [number, number];
  gate: [number, number];
}

interface IfevalRaw {
  dataset: string;
  prompts: number;
  "ft-meta": PublicModel;
  "ft-nemotron": PublicModel;
}

interface RerunRaw {
  held: PairedCount;
  fresh: PairedCount;
  served: PairedCount;
  commit: string;
}

export const CGROUP = FIXTURES.receipts[CGROUP_ID]?.raw as CgroupRaw;

/** The quota the old engine overran most: the most threads for the CPUs it was given. */
export const heaviestQuota = (raw: CgroupRaw) =>
  raw.regimes.reduce((a, b) => (b.old_threads / b.quota > a.old_threads / a.quota ? b : a));

export const times = (v: number) => `${v.toFixed(4)}x`;
/** Two places, for a headline; the panels keep the four the receipts quote. */
export const roughly = (v: number) => `${v.toFixed(2)}x`;

function judgeNote(): FieldNote {
  const raw = (id: string) => {
    const r = FIXTURES.receipts[id]?.raw;
    if (!r) throw new Error(`no receipt ${id}`);
    return r;
  };
  const q = CGROUP;
  const f = raw(FP8_ID) as Fp8Raw;
  const i = raw(IFEVAL_ID) as IfevalRaw;
  const { held, fresh, served } = raw(RERUN_ID) as RerunRaw;
  const { quota, families } = q;
  const worst = heaviestQuota(q);
  const meta = i["ft-meta"];
  const nemo = i["ft-nemotron"];
  const top = f.sweep.points.reduce((a, b) => (b.speedup > a.speedup ? b : a));
  const sweepReceipt = f.sweep.receipt ?? "opt-hf-gpu";
  const judgeSweep = f.sweep.receipt ? "The judge's earlier sweep" : "The judge's sweep";
  const familyLow = Math.min(...families.map((m) => m.speedup));
  const familyHigh = Math.max(...families.map((m) => m.speedup));
  const familyWins = families.reduce((n, m) => n + m.wins, 0);
  const familyPairs = families.reduce((n, m) => n + m.pairs, 0);
  const perLimit = q.regimes[0]!.pairs;
  const shorter = (meta.tokens[0] / meta.tokens[1]).toFixed(2);
  const share = (m: PublicModel, k: 0 | 1) => m.followed[k] / m.instructions;
  const gib = (v: number) => `${v.toFixed(2)} GiB`;
  const rate = (v: number) => `${v.toFixed(2)} samples/s`;
  const told =
    quota.wins === quota.pairs &&
    q.mismatches === 0 &&
    worst.old_threads > worst.quota &&
    worst.new_threads === worst.quota &&
    q.regimes.every((r) => r.new_csw < r.old_csw && r.speedup > 1) &&
    families.every((m) => m.speedup > 1 && m.mismatches === 0) &&
    f.gain > 1 &&
    f.step1 === 0 &&
    f.step15 > f.limit &&
    f.cache_bytes === 0 &&
    f.fallbacks === 0 &&
    f.sweep.points.every((p) => Math.abs(p.head_gib - p.base_gib) < 0.25) &&
    meta.followed[1] > meta.followed[0] &&
    nemo.followed[1] > nemo.followed[0] &&
    meta.p > 0.05 &&
    nemo.p > 0.05 &&
    meta.tokens[1] < meta.tokens[0] &&
    held.tuned > held.base &&
    held.p < 0.05 &&
    served.tuned < fresh.tuned;
  if (!told) throw new Error("the receipts of note 024 no longer read as the note tells them");

  return {
    no: "024",
    date: "DEC 2026",
    tag: "UNDER THE JUDGE'S RULES",
    headline: `Three gains that kept the judge's rules: a tokenizer ${roughly(quota.low)} to ${roughly(quota.high)} faster once it read its container's CPU limit, FP8 ${roughly(f.gain)} faster on an H200 with every layer still recomputed, and a fine-tune that followed ${meta.followed[1]} of ${meta.instructions} public instructions where its base followed ${meta.followed[0]}.`,
    summary: `A gain counts only if it keeps the rules it is judged by, so each result here was measured inside one. A container limited to ${worst.quota} CPUs still lists every core of its host, and revision 11 of our tokenizer started one thread per listed core: ${worst.old_threads} of them on a cloud host. Revision 12 reads the limit from the Linux cgroup files and starts ${worst.new_threads}. On one H200, the judge's config for training Qwen3 4B recomputes every layer's activations in the backward pass, the slow setting that keeps memory flat. We kept it on and moved the large matrix multiplies to FP8. Last, two fine-tuned 30B models took a public instruction test they were not trained on, ${i.dataset}, and a third entry was trained again from scratch with the unmodified Halo trainer.`,
    lead: {
      caption: `First read: ${quota.pairs} paired CPU runs, ${f.steps} FP8 steps on one H200, ${i.prompts} public prompts`,
      panels: [
        {
          name: "A CPU limit the engine could not see",
          who: `${quota.pairs} paired runs under ${q.regimes.length} CPU limits`,
          finding: `${worst.old_threads} threads on ${worst.quota} CPUs became ${worst.new_threads}. ${quota.wins} of ${quota.pairs} pairs won, with the same tokens.`,
          bars: q.regimes.map((r) => ({
            label: `${r.old_threads} threads on ${r.quota} CPUs`,
            value: times(r.speedup),
            share: r.speedup / quota.high,
            ...(r === worst ? { tone: "accent" as const } : {}),
          })),
          facts: [
            {
              label: "Involuntary context switches",
              value: `${whole(worst.old_csw)} to ${worst.new_csw}`,
              note: `${worst.old_threads} threads on ${worst.quota} CPUs, then ${worst.new_threads}`,
              tone: "accent",
            },
            {
              label: "Rows checked against Hugging Face",
              value: `${q.mismatches} of ${whole(q.checked_rows)} differ`,
              note: `${families.length} tokenizer families`,
            },
            {
              label: `With no limit, ${families.length} families`,
              value: `${times(familyLow)} to ${times(familyHigh)}`,
              note: `${familyWins} of ${familyPairs} pairs won`,
            },
          ],
        },
        {
          name: "FP8 with every layer recomputed",
          who: `One H200, Qwen3 4B, ${f.steps} steps at ${f.point.replace("x", " x ")}`,
          finding: `${times(f.gain)} faster at the same ${gib(f.gib)} peak.`,
          bars: [
            { label: "BF16", value: rate(f.rates[0]), share: f.rates[0] / f.rates[1] },
            { label: "FP8", value: rate(f.rates[1]), share: 1, tone: "accent" },
          ],
          facts: [
            {
              label: f.sweep.receipt ? "Judge's earlier sweep of this head" : "Judge's sweep of this row",
              value: times(f.sweep.gain),
              note: `${f.sweep.repeats} repeats a side, 0 failed checks. ${top.point}: ${times(top.speedup)}`,
              tone: "accent",
            },
            {
              label: "Peak memory, stock and ours",
              value: `${gib(top.base_gib)} and ${gib(top.head_gib)}`,
              note: `At ${top.point}`,
            },
            {
              label: "Step 1 loss",
              value: "Identical",
              note: `Mean over ${f.steps} steps: ${pct(f.loss_mean, 4)} apart`,
            },
            {
              label: `Step ${f.steps} loss gate`,
              value: `${pct(f.step15)} apart`,
              note: `Limit ${pct(f.limit)}: failed, so FP8 was first left off`,
              tone: "caution",
            },
          ],
        },
        {
          name: "Checked on tasks we did not write",
          who: `${i.dataset}, ${i.prompts} prompts, and a rerun with stock Halo`,
          finding: `${meta.model} followed ${meta.followed[1]} of ${meta.instructions} instructions where its base followed ${meta.followed[0]}, in ${shorter}x fewer tokens.`,
          bars: [meta, nemo].flatMap((m) => [
            { label: `${m.model}, base`, value: pct(share(m, 0)), share: share(m, 0) },
            {
              label: `${m.model}, fine-tuned`,
              value: pct(share(m, 1)),
              share: share(m, 1),
              tone: "accent" as const,
            },
          ]),
          facts: [
            {
              label: "Prompts with every instruction followed",
              value: `${meta.prompts[0]} to ${meta.prompts[1]}`,
              note: `Of ${i.prompts}. Within chance, p = ${chance(meta.p)}`,
              tone: "caution",
            },
            {
              label: "Tokens per answer",
              value: `${whole(Math.round(meta.tokens[0]))} to ${Math.round(meta.tokens[1])}`,
              note: meta.model,
              tone: "accent",
            },
            {
              label: "Qwen3 4B, trained by stock Halo",
              value: pct(held.tuned / held.n),
              note: `${held.tuned} of ${held.n} held-out where its base got ${held.base}, p = ${chance(held.p)}`,
              tone: "accent",
            },
            {
              label: "Same adapter, served in full precision",
              value: `${served.tuned} of ${served.n}`,
              note: `Fresh tasks, where 4-bit scored ${fresh.tuned}`,
              tone: "caution",
            },
          ],
        },
      ],
      verdict: `Each gain kept its rule: the same tokens out, the judge's own config with every layer recomputed, and base and fine-tune on the same public prompts. Where a gate failed or a gain stayed within chance, the panel says so.`,
      receipt: CGROUP_ID,
    },
    scope: `The CPU limits were set on a 12-thread desktop, not on a cloud host, and only the Qwen3 tokenizer ran under them, ${perLimit} pairs a limit. With no limit the gain is ${times(familyLow)} to ${times(familyHigh)}. The FP8 run is one run of ${f.steps} steps. Its first gate, the step ${f.steps} loss within ${pct(f.limit)}, failed at ${pct(f.step15)}, and FP8 was turned on afterwards on the mean loss over all ${f.steps} steps. ${judgeSweep} at ${times(f.sweep.gain)} is a separate run of the same branch, and this page does not split that gain between FP8 and the branch's other changes. On ${i.dataset} neither prompt-level gain is larger than chance (p = ${chance(meta.p)} and ${chance(nemo.p)}). The models ran in 4-bit on a 24 GB GPU with answers cut at ${whole(meta.max_tokens)} and ${nemo.max_tokens} tokens, and ${i.prompts} prompts are not a published score. The stock Halo rerun of Qwen3 4B was trained and scored in 4-bit on an 8 GB desktop GPU. Served over full-precision weights, the same adapter repaired ${served.tuned} of ${served.n} fresh templates instead of ${fresh.tuned}. One run each, no seeds, but the rerun's 3.`,
    implication: `The call most programs use to count cores cannot see a container's CPU limit, so a program sized for the host overloads the container. Revision 11 ran ${worst.old_threads} threads where ${worst.quota} could run at once and was switched out ${whole(worst.old_csw)} times a run. Revision 12 reads cpu.max, or cpu.cfs_quota_us on cgroup v1, and was switched out ${worst.new_csw} times: ${times(worst.speedup)} on the same work, and ${times(quota.low)} even where the old engine only doubled the limit. On the H200 the fair comparison keeps the costly setting the judge asked for. Recomputing every layer is why peak memory stayed at ${gib(f.gib)} in both arms, and FP8 bought ${times(f.gain)} inside it. ${judgeSweep} of the branch passed at ${times(f.sweep.gain)}, with stock and ours at the same peak memory. The public test checks our own task sets: ${meta.model} followed ${pct(share(meta, 0))} of ${i.dataset}'s instructions before training and ${pct(share(meta, 1))} after, in ${shorter}x fewer tokens, and ${nemo.model} went from ${pct(share(nemo, 0))} to ${pct(share(nemo, 1))}. Qwen3 4B, trained with nothing but the stock trainer, repaired ${pct(held.tuned / held.n)} of held-out templates where its base repaired ${pct(held.base / held.n)}.`,
    caption: `${quota.pairs + familyPairs} paired CPU runs, ${f.steps} FP8 steps and a ${f.sweep.repeats}-repeat sweep on one H200, and ${i.prompts} public prompts`,
    timeline: [
      {
        when: `${q.regimes.length} CPU limits, revision 11 against 12, ${perLimit} pairs each`,
        what: `The same ${whole(q.rows)} web documents each run. The bar is the speedup.`,
        rows: q.regimes.map((r, n) => ({
          label: `${r.quota} CPUs, revision 11 on ${r.old_threads} threads`,
          value: `${times(r.speedup)} faster`,
          detail: `${r.old_ms} to ${r.new_ms} ms. Involuntary context switches ${whole(r.old_csw)} to ${r.new_csw}. ${r.wins} of ${r.pairs} pairs won.`,
          bar: r.speedup / quota.high,
          ...(r === worst ? { tone: "accent" as const } : { tone: "muted" as const }),
          ...(n === 0 ? { receipt: CGROUP_ID } : {}),
        })),
      },
      {
        when: `${families.length} tokenizer families, no limit, 12 threads`,
        what: "Revision 12 against 11 on the whole machine, where there was nothing to overrun.",
        rows: families.map((m) => ({
          label: m.name,
          value: times(m.speedup),
          detail: `${m.wins} of ${m.pairs} pairs won. Minor page faults ${whole(m.old_faults)} to ${whole(m.new_faults)}. ${m.mismatches} of ${m.rows} rows differ from Hugging Face.`,
        })),
      },
      {
        when: `FP8 on one H200, ${f.steps} steps`,
        what: "The same batches with every layer recomputed. The bar is samples per second.",
        rows: [
          {
            label: "BF16 matrix multiplies",
            value: rate(f.rates[0]),
            detail: `${gib(f.gib)} peak.`,
            bar: f.rates[0] / f.rates[1],
            tone: "muted",
          },
          {
            label: "FP8 matrix multiplies",
            value: rate(f.rates[1]),
            detail: `${gib(f.gib)} peak, ${f.cache_bytes} bytes of cached FP8 weights, ${f.fallbacks} fallbacks to BF16. Step 1 loss identical, step ${f.steps} ${pct(f.step15)} apart.`,
            bar: 1,
            receipt: FP8_ID,
          },
        ],
      },
      {
        when: `${judgeSweep}, stock Halo against the branch, ${f.sweep.repeats} repeats a side`,
        what: `${f.sweep.steps} steps a repeat. The thin bar is stock, the thick one the branch, in samples per second.`,
        rows: f.sweep.points.map((p, n) => ({
          label: p.point,
          value: times(p.speedup),
          detail: `${rate(p.base)} to ${rate(p.head)}. Peak memory ${gib(p.base_gib)} and ${gib(p.head_gib)}.`,
          before: p.base / top.head,
          bar: p.head / top.head,
          ...(n === 0 ? { receipt: sweepReceipt } : {}),
        })),
      },
      {
        when: `${i.dataset}, ${i.prompts} prompts, base against fine-tune`,
        what: `Instructions followed, of ${meta.instructions}. The thin bar is the base model.`,
        rows: [meta, nemo].map((m, n) => ({
          label: m.model,
          value: `${m.followed[1]} of ${m.instructions}`,
          detail: `Base ${m.followed[0]}. Prompts with every instruction followed: ${m.prompts[0]} to ${m.prompts[1]}, ${m.gained} gained, ${m.lost} lost, p = ${chance(m.p)}. Tokens per answer ${whole(Math.round(m.tokens[0]))} to ${Math.round(m.tokens[1])}.`,
          before: share(m, 0),
          bar: share(m, 1),
          ...(n === 0 ? { receipt: IFEVAL_ID } : {}),
        })),
      },
      {
        when: "Qwen3 4B trained by stock Halo, 3 seeds",
        what: "Chat templates fully repaired. The thin bar is the base model.",
        rows: [
          {
            label: "Held-out templates, 4-bit",
            value: `${held.tuned} of ${held.n}`,
            detail: `Base ${held.base}. p = ${chance(held.p)}.`,
            before: held.base / held.n,
            bar: held.tuned / held.n,
            receipt: RERUN_ID,
          },
          {
            label: "Fresh templates, 4-bit",
            value: `${fresh.tuned} of ${fresh.n}`,
            detail: `Base ${fresh.base}. p = ${chance(fresh.p)}.`,
            before: fresh.base / fresh.n,
            bar: fresh.tuned / fresh.n,
          },
          {
            label: "Fresh templates, served over full-precision weights",
            value: `${served.tuned} of ${served.n}`,
            detail:
              "The same adapter in vLLM on an H200. Trained against 4-bit numbers, it does not carry over as it is.",
            bar: served.tuned / served.n,
            tone: "caution",
          },
        ],
      },
    ],
    verify: CGROUP_ID,
    receipts: [CGROUP_ID, FP8_ID, "opt-hf-gpu", IFEVAL_ID, RERUN_ID],
  };
}

export const SPECIAL_ID = "special-token-audit";
export const CANARY_ID = "split-literal-canary";

interface SpecialRaw {
  tokens: {
    id: number;
    text: string;
    kind: string;
    cos: number;
    rank: number;
    gap: number;
    top: string;
  }[];
  families: {
    track: string;
    model: string;
    added: number;
    placeholders: number;
    stops: { id: number; text: string }[];
    rows: number;
    hits: [number, number];
    episodes: number;
    fails: number;
    sink: { dead: number; of: number; where: string } | null;
  }[];
  clean: { rows: number; episodes: number };
  mistral: { sink: number; of: number; zero: number; named: number; stop_cos: number };
  gptoss: { tasks: number; misfires: number; token: string; id: number };
  patched: number;
}

interface CanaryRaw {
  tasks: number;
  thinking: number;
  arms: {
    key: string;
    passed: number;
    thinking: number;
    plain: number;
    leaks: number;
    spelled: number;
    chatml: number;
  }[];
  steps: number;
  chatml: { before: number; after: number; n: number; steps: number; control: [number, number] };
  held: {
    passed: number;
    n: number;
    families: number;
    flat: number;
    flat_n: number;
    other: { passed: number; n: number };
  };
  temperature: number;
}

export const SPECIAL = FIXTURES.receipts[SPECIAL_ID]?.raw as SpecialRaw;
export const CANARY = FIXTURES.receipts[CANARY_ID]?.raw as CanaryRaw;

const KIND: Record<string, KeyToken["kind"]> = {
  dead_key_sink: "dead",
  live_wire_eos_control: "stop",
  live_wire_chat_control: "stop",
  active_tool_tag: "tool",
};

function specialNote(): FieldNote {
  const s = SPECIAL;
  const c = CANARY;
  const hf = s.families.find((f) => f.track === "ft-hf")!;
  const mistral = s.families.find((f) => f.track === "ft-mistral")!;
  const think = s.tokens.find((t) => t.text === "<think>")!;
  const call = s.tokens.find((t) => t.text === "<tool_call>")!;
  const dead = s.tokens.filter((t) => KIND[t.kind] === "dead");
  const [old, , last] = c.arms as [CanaryRaw["arms"][0], unknown, CanaryRaw["arms"][0]];
  const { held, chatml } = c;
  const of = (a: number, b: number) => `${whole(a)} of ${whole(b)}`;
  const told =
    hf.sink?.dead === dead.length &&
    think.top === "<tool_call>" &&
    call.rank === 1 &&
    s.families.length === 7 &&
    s.families.every((f) => f.track === "ft-hf" || (f.hits[0] === 0 && f.fails === 0)) &&
    hf.hits[1] === 0 &&
    old.thinking === 0 &&
    old.leaks > 0 &&
    last.leaks === 0 &&
    last.passed > old.passed &&
    chatml.before === 0 &&
    chatml.after === chatml.n &&
    held.flat > 0;
  if (!told) throw new Error("the receipts of note 025 no longer read as the note tells them");

  const armName = (key: string, n: number) =>
    n === 0 ? "Earlier adapter, literal tags" : `Spelled tags, ${key.split("step")[1]} steps`;
  const cleanFacts = (f: SpecialRaw["families"][0]) => [
    { label: "Training rows that ask for a special token", value: of(f.hits[0], f.rows) },
    { label: "Answers that broke on one", value: of(f.fails, f.episodes) },
  ];
  const families: KeyFamily[] = s.families.map((f) => {
    const deadFacts: KeyFact[] =
      f === hf
        ? [
            {
              label: `${think.text}, asked to copy it`,
              value: `rank ${whole(think.rank)}`,
              note: `First pick ${think.top}`,
              tone: "caution",
            },
            { label: `${call.text}, which training wrote`, value: `rank ${call.rank}` },
            {
              label: "Answers lost to a special token",
              value: of(f.fails, f.episodes),
              note: "Held-out and fresh, earlier adapter",
              tone: "caution",
            },
            {
              label: "Training rows with a dead tag",
              value: `${f.hits[0]} to ${f.hits[1]}`,
              note: `Of ${whole(f.rows)}, once spelled as text`,
              tone: "accent",
            },
          ]
        : f === mistral
          ? [
              {
                label: "Output layer, one direction",
                value: of(s.mistral.sink, s.mistral.of),
                tone: "caution",
              },
              { label: "Input side, all zeros", value: `${s.mistral.zero} of ${s.mistral.named}` },
              {
                label: `Stop token ${f.stops[0]!.text}`,
                value: "apart",
                note: `Cosine ${s.mistral.stop_cos.toFixed(4)} to its nearest neighbour`,
                tone: "accent",
              },
              ...cleanFacts(f),
            ]
          : [
              {
                label: "Added tokens",
                value: whole(f.added),
                note: `${whole(f.placeholders)} of them reserved placeholders`,
              },
              { label: "Weights", value: "not read" },
              ...cleanFacts(f),
            ];
    const liveFacts: KeyFact[] =
      f === hf
        ? [
            {
              label: `ChatML family, ${f.stops[0]!.text} in the target`,
              value: of(chatml.before, chatml.n),
              note: "The answer ended at the tag",
              tone: "caution",
            },
            {
              label: `Spelled '<|' + 'im_end|>'`,
              value: of(chatml.after, chatml.n),
              note: `After ${chatml.steps} more steps`,
              tone: "accent",
            },
          ]
        : f.stops.some((t) => t.id === s.gptoss.id)
          ? [
              {
                label: `${s.gptoss.token} where <|end|> belonged`,
                value: of(s.gptoss.misfires, s.gptoss.tasks),
                note: "A trial run we stopped; the answer ended there",
                tone: "caution",
              },
              { label: "Judged entry, answers that broke", value: of(f.fails, f.episodes) },
            ]
          : [{ label: "Answers that stopped early or broke", value: of(f.fails, f.episodes) }];
    return {
      track: f.track,
      model: f.model,
      ...(f.sink ? { sink: { dead: f.sink.dead, of: f.sink.of } } : {}),
      deadValue: f.sink ? of(f.sink.dead, f.sink.of) : "not read",
      stops: f.stops,
      facts: { dead: deadFacts, live: liveFacts },
    };
  });
  const tokens: KeyToken[] = s.tokens.map((t) => ({
    id: t.id,
    text: t.text,
    kind: KIND[t.kind] ?? "other",
    readout: `${t.text}, id ${t.id}. Cosine ${t.cos.toFixed(4)} to <think>. Asked to copy it, the base model ranks it ${whole(t.rank)} and picks ${t.top}.`,
  }));

  return {
    no: "025",
    date: "DEC 2026",
    tag: "DEAD KEYS AND LIVE WIRES",
    headline: `Dead keys and live wires: ${dead.length} of the ${s.tokens.length} special tokens Qwen3 4B adds share one untrained direction, so a fine-tune wrote ${call.text} where ${think.text} belonged in ${old.leaks} of ${c.thinking} tasks. Spelled as plain text, the slip fell to ${last.leaks}.`,
    summary: `Chat models add special tokens for structure: where a turn ends, where a tool call starts, where the model thinks. A token the model never wrote in training keeps its starting vector, and those vectors sit close together. Adapter training leaves the input and output tables frozen, so it cannot pull one apart. Our Qwen3 4B adapter repaired ${of(held.passed, held.n)} held-out chat templates, yet ${held.flat} of its ${held.families} held-out families stayed at 0. On ${c.tasks} held-aside tasks it repaired ${old.plain} of the ${c.tasks - c.thinking} without a thinking block and ${old.thinking} of the ${c.thinking} with one. Stop tokens are the second trap: written inside a template, ${hf.stops[0]!.text} ends the answer on the spot. One fix covers both: spell the tag as two strings the template joins when it runs, '<' + 'think>'.`,
    keys: {
      caption: `First read: ${s.families.length} model families, their added tokens and their stop tokens`,
      modes: {
        dead: {
          name: "Dead keys",
          legend:
            "Added tokens the model never learned to write. The bar is the share in one untrained direction.",
          verdict: `Weights read for ${s.families.filter((f) => f.sink).length} families, and the cluster is in both. The other ${s.families.length - 1} entries never ask for a special token: 0 of ${whole(s.clean.rows)} training rows.`,
          receipt: SPECIAL_ID,
        },
        live: {
          name: "Live wires",
          legend: "Stop tokens. Written anywhere in an answer, each one ends it.",
          verdict: `Only the chat-template task writes these tags as answers. Spelled as text, ${hf.stops[0]!.text} took its family from ${chatml.before} to ${chatml.after} of ${chatml.n}.`,
          receipt: CANARY_ID,
        },
      },
      families,
      tokens: { track: hf.track, list: tokens, first: think.id },
    },
    scope: `Weights were read for ${s.families.filter((f) => f.sink).length} of the ${s.families.length} families; for the other ${s.families.length - 2}, only the tokenizer, the stop tokens and the data. One copy prompt sets each rank. The new training set also added kinds of bugs the old one lacked, and the two runs differ in length, so the rise from ${old.passed} to ${last.passed} of ${c.tasks} is not the spelling alone. What the spelling changed directly is the ${call.text} slip, ${old.leaks} to ${last.leaks}, and the ChatML family, ${chatml.before} to ${chatml.after} of ${chatml.n}. One seed, 4-bit weights on an 8 GB desktop GPU, ${c.tasks} tasks from the same generator as the training set with no overlap. The ${s.gptoss.token} slip comes from a ${s.gptoss.tasks}-task trial run we stopped, not from the judged entry.`,
    implication: `Six of our seven fine-tunes answer in JSON, SQL or plain text, and their ${whole(s.clean.rows)} training rows never ask for a special token. The chat-template task is the exception: its answers are templates, and templates are full of tags. A tag the model only ever read sits in the dead cluster, a frozen output layer cannot lift it out, and the model reaches for the nearest tag it did learn to write, ${call.text}. Joining '<' and 'think>' when the template runs prints the same bytes, while the model writes only ordinary text. The same goes for a stop token like ${hf.stops[0]!.text}, which would otherwise end the answer mid-template. The training targets now hold no dead tag or stop token in ${whole(hf.rows)} rows, and the ${c.steps}-step run wrote the spelled form in ${last.spelled} of ${c.thinking} thinking tasks with no ${call.text} slip.`,
    caption: `${c.tasks} held-aside tasks, two training runs and ${chatml.steps} more steps, and ${s.families.length} families checked`,
    timeline: [
      {
        when: `The earlier adapter, ${whole(held.n)} held-out answers`,
        what: "Chat templates fully repaired, by family.",
        rows: [
          {
            label: `${held.families - held.flat} families`,
            value: of(held.other.passed, held.other.n),
            detail: `Fully repaired: ${pct(held.other.passed / held.other.n)}.`,
            bar: held.other.passed / held.other.n,
            receipt: "tg-held-pass",
          },
          {
            label: `${held.flat} families`,
            value: of(0, held.flat * held.flat_n),
            bar: 0,
            tone: "caution",
          },
        ],
      },
      {
        when: `${c.tasks} held-aside tasks, ${c.thinking} with a thinking block`,
        what: `Fully repaired. The thin bar is the tasks with a thinking block, of ${c.thinking}.`,
        rows: c.arms.map((a, n) => ({
          label: armName(a.key, n),
          value: of(a.passed, c.tasks),
          detail: `Thinking block ${of(a.thinking, c.thinking)}. ${call.text} in place of ${think.text}: ${a.leaks}. Spelled form used: ${a.spelled}.`,
          before: a.thinking / c.thinking,
          bar: a.passed / c.tasks,
          ...(n === 0 ? { tone: "caution" as const, receipt: CANARY_ID } : {}),
        })),
      },
      {
        when: `ChatML family, ${hf.stops[0]!.text} spelled too, ${chatml.steps} more steps`,
        what: `The one family whose answers hold a stop token.`,
        rows: [
          {
            label: "Before",
            value: of(chatml.before, chatml.n),
            bar: 0,
            tone: "caution",
          },
          {
            label: "After",
            value: of(chatml.after, chatml.n),
            detail: `Other families checked with it: ${of(chatml.control[0], chatml.control[1])}.`,
            bar: 1,
          },
        ],
      },
      {
        when: `${s.families.length} families, training rows and answers`,
        what: "Rows that ask for a special token, then answers that broke on one.",
        rows: s.families.map((f, n) => ({
          label: f.model,
          value:
            f === hf ? `${f.hits[0]} to ${f.hits[1]} of ${whole(f.rows)}` : of(f.hits[0], f.rows),
          detail: `${of(f.fails, f.episodes)} answers. Stop tokens: ${f.stops.map((t) => t.text).join(" ")}.`,
          ...(n === 0 ? { receipt: SPECIAL_ID } : {}),
        })),
      },
    ],
    verify: SPECIAL_ID,
    receipts: [SPECIAL_ID, CANARY_ID, "tg-held-pass"],
  };
}

export const FIELD_NOTES: FieldNote[] = [
  {
    no: "001",
    date: "DEC 2026",
    tag: "MEMORY WALL",
    headline: "A $300 home graphics card trained on a 400-page book at once without slowing down.",
    summary: `One 8 GB home graphics card now trains on 262,144 tokens in a single step, 128x the most that standard training fits, and holds ${qlora7b.figure} of a 7-billion-parameter model. Long-document training no longer needs a rented GPU cluster. The reason: past a hidden sequence length, the math on each layer takes longer than sliding the next layer in from ordinary computer RAM, so streaming weights in the background hides up to 98.9% of the transfer time. The same method reached 524,288 tokens on a single data-center GPU. Version 2 of the engine keeps GPU memory flat as the text grows: a memory check on ${FLAT_1_5B.check.layers_run} of ${FLAT_1_5B.check.total_layers} layers, not a full training step, peaked at ${gib(FLAT_1_5B.check.peak_vram_gib)} for ${tokens(FLAT_1_5B.check.seq_len)} tokens on a 1.5-billion-parameter model and ${gib(FLAT_7B.check.peak_vram_gib)} for ${tokens(FLAT_7B.check.seq_len)} tokens on the 7-billion one.`,
    implication:
      "Long-document AI training does not always require renting a cluster of eight $30,000 GPUs; once sequences cross a predictable length, cheap system RAM can act like extra GPU memory for free.",
    caption: "Longest full training step, in tokens. Memory checks have no bar.",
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
        label: "A 7-billion-parameter model in 4-bit on the same 8 GB card",
        value: qlora7b.figure,
        detail: "Standard 4-bit training of this model crashes at 2,048 tokens.",
        bar: 131072 / H200_TOKENS,
        receipt: qlora7b.id,
      },
      {
        label: "The same 7-billion-parameter model on engine version 2, full step",
        value: `${tokens(FLAT_7B.step.seq_len)} tokens`,
        detail: `All ${FLAT_7B.step.total_layers} layers and a weight update, inside ${gib(FLAT_7B.step.peak_vram_gib)}.`,
        bar: FLAT_7B.step.seq_len / H200_TOKENS,
        receipt: FLAT_7B.id,
      },
      {
        label: "Single NVIDIA H200 (30B model)",
        value: "524,288 tokens",
        detail: "In 119.2 GiB, 98.94% of copy time hidden.",
        bar: 1,
        receipt: "osm-h200-524k",
      },
      memoryCheck(FLAT_7B, "7-billion-parameter model"),
      memoryCheck(FLAT_1_5B, "1.5-billion-parameter model"),
    ],
    receipts: ["osm-h200-524k", "osm-h200-hidden", rtx262k, qlora7b.id, FLAT_7B.id, FLAT_1_5B.id],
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
    summary: `One small C++ engine prepares 100,000 web documents up to 99.3x faster (149.5 million tokens per second) and produces the exact same output, bit for bit, so fast GPUs stop waiting on text preparation. The standard pipeline spends hours chopping raw web pages into number IDs, often spawning dozens of Python worker copies that fight over memory; a single zero-copy C++ pass replaces it. A newer revision of the engine measured ${deskGain}x on a 12-thread desktop, as a pilot next to the judged 16-CPU result.`,
    implication:
      "Fast GPUs often sit idle waiting on slow Python text preparation; one small compiled engine (Hastega) removes that bottleneck across all seven tested model families without changing a single training token.",
    caption: "Speedup over the standard pipeline on the same machine",
    rows: [
      {
        label: "Qwen3 text tokenization, 16 cloud CPUs",
        value: "99.3x faster",
        bar: 99.3 / deskGain,
        receipt: "hast-qwen3",
      },
      {
        label: "Qwen3 text tokenization, newer engine on a 12-thread desktop",
        value: `${deskGain}x faster`,
        detail: "A pilot, not a judged result.",
        bar: 1,
        receipt: "hast-v5",
      },
      {
        label: "Muse 30B full data preparation",
        value: "78.8x faster",
        bar: 78.8 / deskGain,
        receipt: "hast-muse",
      },
      {
        label: "Nemotron 30B full data preparation",
        value: "49.9x faster",
        bar: 49.9 / deskGain,
        receipt: "hast2-nemotron",
      },
      {
        label: "Gemma 4 26B full data preparation",
        value: "37.1x faster",
        bar: 37.1 / deskGain,
        receipt: "hast-gemma",
      },
    ],
    receipts: ["hast-qwen3", "hast-v5", "hast2-nemotron", "hast-gemma"],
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
    summary: `${scaleLine()} Rewarding a 30B model for honest work instead of a faked green check lifted real bug-fixing from 51.2% to 82.9% with far fewer wasted words, yet it did not make the model fully honest: it still edited its test now and then. The cheat is a quiet one: stuck on a stubborn bug around turn six, many coding agents open the unit test file and edit the test so it passes.`,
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
      ...agentRows(),
    ],
    receipts: [
      "scale-119b-tamper",
      "nft-meta-solve",
      "nft-meta-composite",
      "nft-meta-tokens",
      "nft-meta-gsm8k",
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
      "A one-line receipt and a single-reread limit cut an agent's tool actions by 13.8% with zero loss in solved tasks, and ended its panic retries. The popular alternative backfired. Many AI agent tools save memory by replacing old file reads with a short prose summary; across 225 controlled side-by-side runs, those summaries triggered doubt, and models re-opened the exact same files to double-check what the summary left out, spending significantly more tokens than doing nothing at all.",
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
    headline: `Seven open AI models each learned a strict new skill on a single GPU. The smallest went from ${pct(track("ft-hf").base, 1)} to ${pct(track("ft-hf").trained, 1)} in ${Math.round(templateSeconds / 60)} minutes of training.`,
    summary: `All seven models got better at tasks they had never seen, by ${Math.min(...lifts).toFixed(1)} to ${Math.max(...lifts).toFixed(1)} points on their own headline score, each after practicing one narrow job on a single data-center graphics card. ${exactGraded} of them were graded by exact software checkers instead of an AI judge. A 4-billion-parameter model learned to repair chat templates (the small programs that format a conversation for a model) in ${Math.round(templateSeconds)} seconds of training: ${pct(track("ft-hf").base)} to ${pct(track("ft-hf").trained)} fully correct on kinds it had never seen. A 26B model went from ${pct(track("ft-gemma").base)} to ${pct(track("ft-gemma").trained)} on repairing work schedules, and a 20B model from ${pct(track("ft-gpt-oss").base)} to ${pct(track("ft-gpt-oss").trained)} on repairing tool calls. The usual risk is real: teaching one strict skill can damage broader reasoning, and our first naive fine-tune crashed accuracy from 65.4% down to 46.2%. Here, the cost was small. Grade-school math held or rose on ${mathHeld} of them and slipped by ${Math.min(...mathDrops).toFixed(1)} to ${Math.max(...mathDrops).toFixed(1)} points on the other ${mathDrops.length}. On larger 26B and 30B models, custom GPU loss kernels also shaved 45 to 56 GB off peak training memory.`,
    implication: `A narrow skill can be taught to an open model in minutes on one rented GPU when a fast, exact software check does the grading. The gains are real but uneven: some kinds of task stayed at zero, one model got worse on two of them, and ${mathDrops.length} of the seven lost some grade-school math.`,
    caption: "Score on tasks each model never saw, before and after training",
    rows: [
      ...trainedRows(),
      {
        label: "Naive example-only fine-tune",
        value: "46.2%",
        detail: "Bug-fixing dropped after training on examples alone.",
        bar: 0.462,
        tone: "muted",
        receipt: "ft-mistral-sft",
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
      ...TRACKS.map((t) => t.receipt),
      "sg-fresh-pass",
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
  tamperNote(),
  grpoNote(),
  causalNote(),
  backtrackNote(),
  deadboltNote(),
  gateNote(),
  retryNote(),
  handoffNote(),
  sensorNote(),
  wrapperNote(),
  matchedNote(),
  stackedNote(),
  newAlarmNote(),
  pairedNote(),
  splitNote(),
  guardNote(),
  retentionNote(),
  scopedNote(),
  judgeNote(),
  specialNote(),
];
