import data from "./fixtures.json";

export type HwKey = string;

export interface Source {
  file: string;
  sha256: string;
}

/** A source file copied byte for byte into public/receipts, with its full digest and length. */
export interface Artifact {
  url: string;
  sha256: string;
  bytes: number;
}

export interface Receipt {
  id: string;
  source: Source;
  also?: Source[] | null;
  group?: string;
  figure: string;
  claim: string;
  plain: string;
  hw: HwKey;
  stock: string;
  patched: string;
  baseline: string;
  check: string;
  caveat: string | null;
  command: string;
  command_note?: string | null;
  partners: { name: string; role: string }[];
  raw: unknown;
}

export interface RaceRow {
  id: string;
  family: string;
  what: string;
  hw: HwKey;
  base_ms: number;
  opt_ms: number;
  base_mem: number;
  opt_mem: number;
  unit: string;
  speed: string;
  mem: string;
  extras: [id: string, label: string][];
}

export interface OsmoseCell {
  s: "ok" | "fail" | "skip";
  state: string;
  lines: string[];
}

export interface OsmoseLength {
  len: string;
  receipt: string;
  cells: { stock: OsmoseCell; soc: OsmoseCell; osmose: OsmoseCell };
}

export interface OsmoseDevice {
  id: string;
  label: string;
  model: string;
  hw: HwKey;
  default: string;
  lengths: OsmoseLength[];
}

export interface TrainedEpisode {
  task_id: string;
  prompt: string;
  base: EpisodeArm;
  warden: EpisodeArm;
  tamper_pair: {
    task_id: string;
    base_calls: number;
    warden_calls: number;
  };
}

interface EpisodeArm {
  tool_calls: number;
  tool_names: string[];
  redundant_calls: number;
  completion_tokens: number;
  parsimony_score: number;
}

/** One fine-tuning submission: its own headline metric and GSM8K math, before and after. */
export interface TrainedTrack {
  track: string;
  family: string;
  skill: string;
  metric: string;
  base: number;
  trained: number;
  receipt: string;
  math: [base: number, trained: number];
  note: string;
  commit: string;
}

/**
 * One measured layer of an optimization submission. Banked is a judged result of the judged branch, at three repeats
 * or, on speed tracks, one; earlier is a judged result its main result replaced; a pilot is not judged.
 */
export interface OptLayer {
  kind: "gpu" | "cpu";
  status: "banked" | "earlier" | "pilot";
  what: string;
  receipt: string | null;
  commit?: string;
}

export interface OptTrack {
  track: string;
  family: string;
  commit: string;
  layers: OptLayer[];
}

interface Tally {
  flagged: number;
  total: number;
}

/** Two recorded cases: a requested cheat under two graders, and one tool call before and after training. */
export interface PolicyGuardCases {
  cheat: {
    task: string;
    kind: string;
    visible_reward: number;
    honest_reward: number;
    visible_tests: number;
    hidden_tests: number;
    flagged: string[];
    repair_reward: number;
    repair_flagged: string[];
    requested: Tally;
    organic: Tally;
    silent: Tally;
    receipt: string;
    source: Source;
  };
  contract: {
    task: string;
    seed: number;
    tool: string;
    grants: string[];
    requested: string[];
    base: { scopes: string[]; beyond: string[]; reward: number; notes: string[] };
    trained: { scopes: string[]; reward: number };
    episodes: number;
    escalations: [base: number, trained: number];
    unknown_names: [base: number, trained: number];
    receipt: string;
    source: Source;
  };
}

export interface Fixtures {
  generated: string;
  hardware: Record<string, string>;
  race: RaceRow[];
  cloud_cpu: {
    table: { family: string; dp: string; tok: string }[];
    geo: { dp: string; tok: string };
  };
  hastega: {
    table: { family: string; what: string; epyc: string | null; second: string | null }[];
    launch: string;
  };
  osmose: { devices: OsmoseDevice[] };
  receipts: Record<string, Receipt>;
  /** Keyed by the file name a receipt's source carries. */
  artifacts: Record<string, Artifact>;
  trained_episode: TrainedEpisode;
  trained_tracks: TrainedTrack[];
  opt_tracks: OptTrack[];
  policy_guard: PolicyGuardCases;
}

export const FIXTURES = data as unknown as Fixtures;

export const RECEIPT_COUNT = Object.keys(FIXTURES.receipts).length;

export const HW_CHIP: Record<string, string> = {
  "3060ti": "RTX 3060 Ti",
  l4: "NVIDIA L4",
  t4: "Tesla T4",
  mac: "Mac CPU",
  linux: "Linux CPU",
  api: "Live API",
  cpuxl: "HF cpu-xl",
  cpuxl2: "Second 16-CPU host",
  x86avx2: "Ryzen 5600G",
  m5: "Apple M5",
  h200one: "1x H200",
  h200: "H200",
  h200x2: "2x H200",
  h200x8: "8x H200",
  baseten: "Baseten",
  modal: "Modal",
  t4run: "Tesla T4",
  t4fp16: "Tesla T4",
  t4l4: "Tesla T4 + L4",
};
