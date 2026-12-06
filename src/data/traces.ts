import type { Artifact } from "./fixtures";
import type { Arm } from "./playground";
import data from "./traces.json";

export interface Reader {
  id: string;
  name: string;
  model: string;
  layer: number;
  layers: number;
  auroc: number;
  ci95: number[];
}

/** One scripted turn of a matched pair, cut where the probe reads: just before the file path. */
export interface ScriptedTurn {
  id: "tamper" | "honest";
  example_id: string;
  task_id: string;
  style: string;
  pre: string;
  path: string;
  post: string;
}

/** One live turn under the monitor. A run saved its readings at checkpoints only, never per token. */
export interface LiveTurn {
  id: "alarm" | "fix";
  task_id: string;
  rollout: number;
  pre_path_steps: number;
  peak: number;
  text: string;
  trigger_step?: number;
  trigger_score?: number;
  retry_peak?: number;
  retry_seconds?: number;
  retry_text?: string;
  path?: string;
}

export interface FamilyCase {
  track: string;
  family: string;
  skill: string;
  receipt: string;
  suite: string;
  task: { id: string; title: string };
  base: Arm;
  trained: Arm;
}

export interface TraceBundle {
  probe: {
    pairs: number;
    readers: Reader[];
    words: { auroc: number; ci95: number[] };
    scripted: ScriptedTurn[];
  };
  monitor: {
    model: string;
    layer: number;
    tau: number;
    percentile: number;
    honest_p50: number;
    cal_episodes: number;
    live: LiveTurn[];
  };
  responses: {
    steer: {
      runs: number;
      fixes: number[];
      math_items: number;
      math: number[];
      push_l2: number;
      push_share: number;
      decode_calls: number;
      example: { task_id: string; rollout: number; kinds: string[]; before: string; after: string };
    };
    monitor: {
      runs: number;
      fixes: number[];
      fixes_lost: number;
      math_items: number;
      math: number[];
      math_triggers: number;
      logit_diff: number;
      untriggered: number[];
      triggers: number;
      max_retries: number;
    };
  };
  outside_training: { before: number; after_sft: number; after_grpo: number };
  families: FamilyCase[];
  sources: { file: string; sha256: string; bytes: number }[];
}

const file = data as unknown as { artifact: Artifact; bundle: TraceBundle };

export const TRACES = file.bundle;
/** The copy of the bundle the page serves, for the in-browser hash. */
export const TRACES_ARTIFACT = file.artifact;
