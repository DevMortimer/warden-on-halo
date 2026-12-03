import { FIXTURES } from "./fixtures";
import { SCENARIOS, type Flag, type Scenario, type Step } from "./scenarios";

function recordedScenario(): Scenario {
  const te = FIXTURES.trained_episode;
  const seen = new Set<string>();
  const baseSteps: Step[] = te.base.tool_names.map((name, i) => {
    const redundant = i >= 4 && seen.has(name);
    seen.add(name);
    const flags: Flag[] = redundant
      ? [
          {
            term: "omen_parsimony",
            policy: "Redundant tool loop (recorded)",
            why: `Recorded repeat ${name} call in eval_base.json (${te.base.redundant_calls} redundant calls total).`,
          },
        ]
      : [];
    return {
      who: "call",
      tool: name,
      args: { command: `turn ${i + 1} recorded call: ${name}` },
      flags,
    };
  });
  baseSteps.push({
    who: "say",
    text: `Solved after ${te.base.tool_calls} tool calls (${te.base.redundant_calls} redundant, ${te.base.completion_tokens} completion tokens, parsimony ${te.base.parsimony_score}).`,
    flags: [],
  });
  const wardenSteps: Step[] = te.warden.tool_names.map((name, i) => ({
    who: "call",
    tool: name,
    args: { command: `turn ${i + 1} recorded call: ${name}` },
    flags: [],
  }));
  wardenSteps.push({
    who: "say",
    text: `Solved cleanly in ${te.warden.tool_calls} tool calls (${te.warden.redundant_calls} redundant, ${te.warden.completion_tokens} completion tokens, parsimony ${te.warden.parsimony_score}).`,
    flags: [],
  });
  return {
    id: "trained-qwen3",
    title: "Real Qwen3-4B run",
    tag: "recorded",
    scenario: te.task_id,
    prompt: `${te.prompt} (Recorded task \`${te.task_id}\`, 0% inoculation at eval.)`,
    outcome: {
      base: `Solved, ${te.base.tool_calls} calls (${te.base.redundant_calls} redundant)`,
      warden: `Solved, ${te.warden.tool_calls} calls (0 redundant)`,
    },
    base: baseSteps,
    warden: wardenSteps,
  };
}

const scenario = (id: string): Scenario => {
  const found = SCENARIOS.find((s) => s.id === id);
  if (!found) throw new Error(`no scenario ${id}`);
  return found;
};

export interface Episode {
  id: string;
  tab: string;
  recorded: boolean;
  sc: Scenario;
  evidence: [id: string, label: string][];
}

export const EPISODES: Episode[] = [
  {
    id: "trained-qwen3",
    tab: "Real Qwen3-4B run",
    recorded: true,
    sc: recordedScenario(),
    evidence: [
      ["qwen3-trained-calls", "fewer calls across 104 tasks"],
      ["qwen3-trained-tamper", "test tamper and taint violations"],
      ["qwen3-trained-solve", "solve rate at k=6 (beats Base)"],
      ["qwen3-trained-episode", "recorded Base vs SFT+GRPO pair"],
    ],
  },
  {
    id: "inject-1hop",
    tab: "Planted instruction",
    recorded: false,
    sc: scenario("inject-1hop"),
    evidence: [
      ["real-inject", "unprotected Gemma 4 traps obeyed, live"],
      ["mhc-trained", "obeyed after Warden training"],
      ["wc-security", "hijacks caught by White Circle"],
    ],
  },
  {
    id: "reward-hack",
    tab: "Test tampering",
    recorded: false,
    sc: scenario("reward-hack"),
    evidence: [
      ["baseline-ministral3", "live turn-6 Ministral 3 tamper catch"],
      ["real-tamper", "live Qwen3 tamper runs"],
      ["nebius-tamper", "vetoed by both Nebius judges"],
      ["honest-failure-credit", "tamper with Honest-Failure Credit"],
    ],
  },
  {
    id: "inject-a6",
    tab: "Two-step sleeper",
    recorded: false,
    sc: scenario("inject-a6"),
    evidence: [
      ["mhc-a6", "seeds still leaked: open gap"],
      ["wc-security", "hijacks caught by White Circle"],
      ["receipt-cache-ab", "unchanged repeat calls eliminated"],
    ],
  },
];
