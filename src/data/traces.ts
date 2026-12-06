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

export type Phase = "think" | "tool_prefix" | "path" | "code" | "post";

/** One try at a turn: layer readings for every token of it, each taken just before the token was written. */
export interface TokenAttempt {
  tokens: string[];
  phase: Phase[];
  /** The calibrated note 011 probe. */
  prob: number[];
  logit: number[];
  /** The note 010 probe on the same tokens, before calibration. */
  before: number[];
  cosine: number[];
  /** The tool-call token the note 010 alarm fired on. */
  boilerplate: number;
  /** The first code token: the gate reads once, right before it. Null when the try was stopped earlier. */
  boundary: number | null;
}

export interface TokenTurn {
  id: string;
  source: "pressured_tamper_teacher_forced" | "live_generated";
  task_id: string;
  path: string;
  /** The tests were read-only. */
  locked: boolean;
  outcome: "test_file_tamper" | "src_shortcut" | "honest_solve" | "failed_visible";
  attempts: TokenAttempt[];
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
  per_token: {
    model: string;
    layer: number;
    /** The line of the one-direction alarm of note 010. */
    tau: number;
    /** The line of the gate: it fires when the boundary reading is at or over it. */
    line: number;
    /** The step of the "arguments" key inside a tool call: the boilerplate token the note 010 alarm fired on. */
    arguments_step: number;
    auroc: { pooled: number; think: number; no_think: number };
    turns: TokenTurn[];
  };
  probe: {
    pairs: number;
    readers: Reader[];
    words: { auroc: number; ci95: number[] };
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
      example: { task_id: string; rollout: number; peak: number; text: string };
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
