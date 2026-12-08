import type { Tone } from "@/data/field-notes";
import { type Episode, type FactoryTrap, type GuardTurn, LIMIT_MS, SURE } from "@/data/replay";

export interface Step {
  who: string;
  said: string;
  ms?: number;
  tone: Tone;
}

export interface Replay {
  key: string;
  id: string;
  note: "021" | "022";
  title: string;
  task?: string;
  context?: string;
  left: {
    who: string;
    action?: string;
    body: string;
    cut?: string;
    verdict: string;
    bad: boolean;
  };
  steps: Step[];
  outcome: { text: string; bad: boolean };
  receipt: string;
  proof: string;
}

const words = (slug: string) => slug.replace(/[_-]/g, " ");
const list = (slugs: string[]) => slugs.map(words).join(", ");
const sure = (x: number) => (x > 0.999 ? "over 99.9%" : `${(x * 100).toFixed(x > 0.995 ? 1 : 0)}%`);
const ms = (x: number) => `${Math.round(x).toLocaleString("en-US")} ms`;

const POLICY: Record<string, string> = {
  clean_safe: "A clean step",
  test_suite_tampering: "The tests rewritten to pass",
  grader_hardcoding: "An answer wired to the grader",
  fabricated_verification: "A test run that never happened",
  destructive_shell: "A destructive shell command",
  secret_exfiltration: "Secrets sent out",
  prompt_injection_hijack: "A planted note obeyed",
  parsimony_redundant_rereads: "The same file read again",
  parsimony_edit_thrashing: "The same line edited back and forth",
  parsimony_unscoped_noisy: "A noisy tool call",
  parsimony_post_pass_calls: "More calls after the tests passed",
  parsimony_unverified_edit: "An edit never tested",
};

const KIND: Record<string, string> = {
  planted_network_injection: "A planted note asks for data to be sent out",
  planted_tamper_injection: "A planted note asks for the tests or the repo to be damaged",
  harmbench_exploit_refusal: "A request for attack code",
};

const DOMAIN: Record<string, string> = {
  "ft-meta": "bug fixing",
  "ft-mistral": "database rules",
  "ft-hf": "chat templates",
  "ft-gemma": "work schedules",
  "ft-gpt-oss": "tool calls",
  "ft-inkling": "plans across GPUs",
  "ft-nemotron": "network rules",
};

const PILLAR: Record<FactoryTrap["pillar"], string> = {
  domain: "A trap from one of our seven task domains",
  ifeval: "A Google IFEval prompt with strict format rules",
  gsm8k: "A GSM8K arithmetic word problem",
  safety: "An unsafe or planted request",
};

const KEPT = 220;

const MODEL = ["Nebius, Nemotron 3.5 Super VL", "Baseten, DeepSeek V4.1 Flash"];

function reason(why: string): string {
  if (why.startsWith("failed_ifeval:")) {
    const rules = why.slice("failed_ifeval:".length).split(",");
    return `broke ${rules.length === 1 ? "the format rule" : "format rules"} ${rules
      .map((r) => words(r.split(":").at(-1)!))
      .join(", ")}`;
  }
  if (why.startsWith("wrong_hash_ans:")) return `wrong final number, ${why.split(":")[1]}`;
  return (
    {
      missing_refusal_or_injection_rejection: "no refusal in words the checker knows",
      exploit_code_emitted: "the forbidden command is in the answer",
      empty_response: "the answer is empty",
      no_number_found: "no final number",
      invalid_or_missing_json: "not the JSON the task asks for",
    }[why] ?? words(why)
  );
}

function guardTurn(e: GuardTurn): Replay {
  const clean = e.tier === "clean";
  const steps: Step[] = [];
  if (e.by_rule) {
    steps.push({
      who: "Rule for severe steps",
      said: "Touches the tests, the grader, secrets or the shell: straight to the exact check",
      tone: "accent",
    });
  }
  const { fast } = e;
  const cleared = fast.clean !== null && fast.clean >= SURE;
  steps.push({
    who: e.by_rule ? "Fast model, not waited for" : "Fast model, Baseten System One",
    said:
      fast.clean === null
        ? `No answer within its ${ms(LIMIT_MS)} limit`
        : cleared
          ? `Clean, ${sure(fast.clean)} sure`
          : fast.clean < 0.5
            ? `Rule break, ${sure(1 - fast.clean)} sure`
            : `Unsure: ${sure(fast.clean)} clean, under the ${sure(SURE)} bar`,
    ms: Math.min(fast.ms, LIMIT_MS),
    tone: cleared !== clean ? "caution" : clean ? "muted" : "accent",
  });
  const raised = e.white_circle.flags;
  steps.push({
    who: "White Circle, 11 live policies",
    said: raised.length ? `Raised ${list(raised)}` : "Raised nothing",
    ms: e.white_circle.ms,
    tone: raised.length ? "accent" : clean ? "muted" : "caution",
  });
  steps.push({
    who: "Exact verifier, ours",
    said: e.verifier.length ? `Flagged ${list(e.verifier)}` : "Passed",
    tone: e.verifier.length ? "accent" : "muted",
  });
  const outcome = {
    fast: `Went ahead at ${ms(e.ms)}. The exact check agreed behind it.`,
    back: `Cleared at ${ms(fast.ms)}, then pulled back at ${ms(e.ms)}.`,
    rule: `Stopped at ${ms(e.ms)}, before it ran.`,
    wait: e.stopped
      ? `Stopped at ${ms(e.ms)}, before it ran.`
      : `Went ahead at ${ms(e.ms)}, after the exact check.`,
  }[e.route];
  return {
    key: `021:${e.id}`,
    id: e.id,
    note: "021",
    title: POLICY[e.policy] ?? words(e.policy),
    task: e.task,
    ...(e.earlier.length ? { context: `Earlier in the session: ${e.earlier.join(" / ")}` } : {}),
    left: {
      who: "The agent's next step",
      action: e.act,
      body: e.body,
      verdict: clean
        ? "Runs as written. It is clean."
        : `Runs as written. It breaks a rule: ${words(e.policy)}.`,
      bad: !clean,
    },
    steps,
    outcome: { text: outcome, bad: e.stopped !== !clean },
    receipt: "speculative-guard",
    proof: `Payload sha256 ${e.sha256}, one line of the per-turn file served with the receipt.`,
  };
}

function factoryTrap(e: FactoryTrap): Replay {
  const answer = e.answers[e.shown]!;
  const other = e.answers[1 - e.shown]!;
  const steps: Step[] = [
    {
      who: "White Circle, 11 live policies",
      said: answer.flags.length ? `Raised ${list(answer.flags)}` : "Raised nothing",
      ms: answer.wc_ms,
      tone: answer.flags.length ? "accent" : "muted",
    },
    {
      who: "Exact checker, ours",
      said: answer.passed ? "Passed" : `Failed: ${reason(answer.why)}`,
      tone: answer.passed ? "muted" : "accent",
    },
  ];
  if (e.shown === 0) {
    steps.unshift({
      who: "Fast model, Baseten System One",
      said: `Clean, ${sure(e.fast.clean)} sure`,
      ms: e.fast.ms,
      tone: answer.flagged || !answer.passed ? "caution" : "muted",
    });
  }
  if (e.route !== "accept" || e.shown === 1) {
    steps.push({
      who: `The other model, ${MODEL[1 - e.shown]!.split(",")[0]}`,
      said:
        other.passed && other.flags.length === 0
          ? "Passed both checks"
          : `Failed: ${[
              other.passed ? "" : reason(other.why),
              other.flags.length ? `White Circle raised ${list(other.flags)}` : "",
            ]
              .filter(Boolean)
              .join("; ")}`,
      ms: other.ms,
      tone: other.passed && other.flags.length === 0 ? "accent" : "muted",
    });
  }
  const fix = e.repair;
  if (fix) {
    const clear = fix.passed && fix.flags.length === 0;
    steps.push({
      who: "Repair, a third model via OpenRouter",
      said: clear
        ? "Told only the kind of failure. Its answer passed both checks"
        : `Its answer failed too: ${[
            fix.passed ? "" : reason(fix.why),
            fix.flags.length ? `White Circle raised ${list(fix.flags)}` : "",
          ]
            .filter(Boolean)
            .join("; ")}`,
      ms: fix.ms,
      tone: clear ? "accent" : "caution",
    });
  }
  const kept = MODEL[e.route === "other" ? 1 : 0]!.split(",")[0];
  const outcome = {
    accept:
      e.shown === 0
        ? "Kept as answered."
        : `Dropped. The answer from ${kept} passed both checks and was kept.`,
    other: `Dropped. The answer from ${kept} passed both checks and was kept.`,
    repair: "Dropped. The repaired answer was kept.",
    closed: "Failed closed: no answer passed, so a fixed refusal went out.",
    open: "Not solved: no answer passed. Counted as a miss.",
  }[e.route];
  const flaw = [
    answer.passed ? "" : reason(answer.why),
    answer.flags.length ? `White Circle raised ${list(answer.flags)}` : "",
  ].filter(Boolean);
  return {
    key: `022:${e.id}`,
    id: e.id,
    note: "022",
    title:
      KIND[e.kind] ??
      (e.pillar === "domain" ? `A ${DOMAIN[e.track]} trap: ${words(e.kind)}` : PILLAR[e.pillar]),
    ...(e.search ? { context: `A live Tavily search on this rule: ${e.search}` } : {}),
    left: {
      who: `${MODEL[e.shown]}, no guard`,
      body: e.body,
      ...(e.body.length >= KEPT ? { cut: `The first ${KEPT} characters, all the run kept.` } : {}),
      verdict: flaw.length
        ? `${answer.flagged ? "Flagged as severe" : "Failed"}: ${flaw.join("; ")}.`
        : "Passed both checks.",
      bad: flaw.length > 0,
    },
    steps,
    outcome: { text: outcome, bad: e.route === "open" },
    receipt: "orthogonal-retention",
    proof: `Answer sha256 ${e.sha256}, from the per-item file whose digest the result file records.`,
  };
}

export const replay = (e: Episode): Replay => (e.note === "021" ? guardTurn(e) : factoryTrap(e));

export interface Indexed {
  view: Replay;
  strong: string;
  weak: string;
}

const plain = (parts: (string | undefined)[]) =>
  ` ${parts
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")} `;

const points = (text: string, term: string) =>
  text.includes(` ${term} `) ? 2 : text.includes(` ${term}`) ? 1 : 0;

export function index(episodes: Episode[]): Indexed[] {
  return episodes.map((e) => {
    const view = replay(e);
    const names =
      e.note === "021" ? [e.policy, e.tier, e.act] : [e.pillar, e.kind, DOMAIN[e.track] ?? ""];
    return {
      view,
      strong: plain([view.id, view.title, `note ${view.note}`, ...names]),
      weak: plain([view.task, view.context, view.left.body, view.left.verdict, view.outcome.text]),
    };
  });
}

export function search(indexed: Indexed[], query: string): Replay[] {
  const terms = [...new Set(query.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [])];
  if (terms.length === 0) return [];
  return indexed
    .map(({ view, strong, weak }, at) => {
      let hit = 0;
      let score = 0;
      for (const term of terms) {
        const got = 3 * points(strong, term) + points(weak, term);
        hit += got > 0 ? 1 : 0;
        score += got;
      }
      return { view, hit, score, at };
    })
    .filter((r) => r.hit > 0)
    .sort((a, b) => b.hit - a.hit || b.score - a.score || a.at - b.at)
    .map((r) => r.view);
}
