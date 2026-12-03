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
