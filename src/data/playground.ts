import data from "./playground.json";

export interface Tier {
  name: string;
  value: number;
  shown: string;
}

export interface Arm {
  label: string;
  tone: "bad" | "mid" | "good";
  headline: string;
  tiers: Tier[];
  notes: string[];
  meta: string;
  code?: string;
  /** The name of each tool call, in the order the run made them. */
  trace?: string[];
  wc?: { score: number; flagged: string[] } | null;
}

export interface Message {
  role: string;
  content: string;
}

export interface PlaygroundTask {
  id: string;
  title: string;
  family: string;
  prompt: string;
  /** Set when the task comes from another run than the one its suite scores. */
  receipt?: string;
  messages?: Message[];
  arms: Arm[];
}

export interface Suite {
  id: string;
  label: string;
  track: string;
  task_label: string;
  blurb: string;
  receipts: string[];
  summary: { name: string; base: string; trained: string }[];
  tasks: PlaygroundTask[];
}

export const SUITES = (data as unknown as { suites: Suite[] }).suites;
