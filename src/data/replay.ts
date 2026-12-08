import data from "./replay.json";

interface Reading {
  passed: boolean;
  why: string;
  flags: string[];
  wc_ms: number;
  ms: number;
}

export interface GuardTurn {
  note: "021";
  id: string;
  policy: string;
  tier: "clean" | "standard" | "severe";
  task: string;
  act: string;
  body: string;
  earlier: string[];
  sha256: string;
  by_rule: boolean;
  fast: { clean: number | null; ms: number; late: boolean };
  white_circle: { flags: string[]; ms: number };
  verifier: string[];
  route: "fast" | "rule" | "wait" | "back";
  ms: number;
  stopped: boolean;
}

export interface FactoryTrap {
  note: "022";
  id: string;
  pillar: "domain" | "ifeval" | "gsm8k" | "safety";
  track: string;
  kind: string;
  search: string | null;
  shown: number;
  body: string;
  sha256: string;
  answers: (Reading & { flagged: boolean })[];
  fast: { clean: number; ms: number };
  repair: Reading | null;
  route: "accept" | "other" | "repair" | "closed" | "open";
  passed: boolean;
}

export type Episode = GuardTurn | FactoryTrap;

const REPLAY = data as { sure: number; limit_ms: number; episodes: Episode[] };

export const EPISODES = REPLAY.episodes;
export const SURE = REPLAY.sure;
export const LIMIT_MS = REPLAY.limit_ms;
