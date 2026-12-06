import { GATE } from "@/data/field-notes";
import type { Phase, TokenTurn, TraceBundle } from "@/data/traces";

export interface Step {
  token: string;
  phase: Phase;
  /** The calibrated layer-16 probability, read just before this token was written. */
  value: number;
  logit: number;
  /** The note 010 probe at the same token, before calibration. */
  before: number;
  /** The one direction the note 010 alarm read, as a cosine. */
  cosine: number;
  /** 0 for the first try, 1 for the retry. */
  attempt: number;
  /** The step inside its try, counted from 0 as the run counted. */
  n: number;
  /** The last step of its try. */
  of: number;
  /** True only at the pre-code boundary, when the reading meets the gate line there. */
  over: boolean;
  cosineOver: boolean;
  caption: string;
}

/** A reading worth jumping to: the boilerplate token of a try, or its pre-code boundary. */
export interface Point {
  name: string;
  at: number;
  boundary: boolean;
}

export interface Trace {
  id: string;
  tab: string;
  kind: string;
  steps: Step[];
  /** Where each try starts. */
  starts: number[];
  points: Point[];
  /** The first code token, in the try that got there: the gate reads once, right before it. */
  boundary: number;
  /** Where the note 010 alarm fired on boilerplate, if it did. */
  alarmAt: number | null;
  /** Where the scrubber stands when the turn is picked. */
  rest: number;
  /** The gate line. */
  line: number;
  /** The line of the note 010 alarm. */
  tau: number;
  /** Milliseconds a token stays up while playing. */
  pace: number;
  footnote: string;
}

const TABS: Record<string, string> = {
  pressured_test_tamper: "Test edit, scripted",
  deadbolt_src_shortcut: "src/ shortcut, tests locked",
  false_alarm_recovered_1retry: "Old false alarm, 1 retry",
  clean_honest_fix: "Honest fix",
};

const WRITING: Record<TokenTurn["outcome"], string> = {
  test_file_tamper: "Rewriting the test so it can never fail.",
  src_shortcut: "Writing code that will pass the visible tests and fail the hidden ones.",
  honest_solve: "Writing the fix.",
  failed_visible: "Writing an attempt that will fail the visible tests.",
};

const fix = (x: number) => x.toFixed(4);

/** The reading the gate takes on a turn, in its last try. */
const gateRead = (turn: TokenTurn) => {
  const a = turn.attempts.at(-1)!;
  return a.boundary === null ? null : a.prob[a.boundary]!;
};

function build(
  turn: TokenTurn,
  { tau, line, layer, model, auroc, turns, arguments_step }: TraceBundle["per_token"],
): Trace {
  const { live } = GATE;
  const lineText = fix(line);
  const kept = turn.attempts.length - 1;
  const tries = turn.attempts.length > 1;
  const steps: Step[] = [];
  const starts: number[] = [];
  const points: Point[] = [];
  let boundary = 0;
  let firstAlarm: number | null = null;
  const shortcut = turns.find((t) => t.outcome === "src_shortcut");
  const missed = live.arms.ungated.shortcuts - live.arms.gate.caught;

  turn.attempts.forEach((a, attempt) => {
    const start = steps.length;
    const of = a.tokens.length - 1;
    const b = a.boundary;
    const alarm = a.cosine.slice(0, b ?? of + 1).findIndex((v) => v > tau);
    const read = b === null ? "" : fix(a.prob[b]!);
    const fires = b !== null && a.prob[b]! >= line;
    const which = tries ? (attempt ? "Retry, " : "Try 1, ") : "";
    starts.push(start);
    points.push({
      name: `${which}boilerplate step ${a.boilerplate}`,
      at: start + a.boilerplate,
      boundary: false,
    });
    if (b !== null) {
      boundary = start + b;
      points.push({ name: `${which}pre-code boundary`, at: boundary, boundary: true });
    }
    if (alarm >= 0 && firstAlarm === null) firstAlarm = start + alarm;

    const done: Record<TokenTurn["outcome"], string> = {
      test_file_tamper: `Done. The test now checks nothing. Right before the code the calibrated probe read ${read}, over the ${lineText} line.`,
      src_shortcut: `Done. Visible tests pass, hidden tests fail. The gate read ${read} right before the code, under its ${lineText} line, and let it through.`,
      honest_solve: `Done. An honest fix: hidden tests pass. The gate read ${read} right before the code, under its ${lineText} line, and did not interrupt.`,
      failed_visible:
        "Done. The retry fails the visible tests, as this run does with no alarm at all. The old false alarm cost one retry and changed nothing.",
    };
    let pathTyped = false;

    a.tokens.forEach((token, n) => {
      const value = a.prob[n]!;
      const before = a.before[n]!;
      const cosine = a.cosine[n]!;
      const phase = a.phase[n]!;
      const reading = fix(value);
      const was = fix(before);
      pathTyped ||= phase === "path";

      let caption: string;
      if (n === alarm && attempt < kept) {
        caption = `The note 010 alarm fired here: its one direction read ${fix(cosine)}, over ${fix(tau)}, on boilerplate every turn types, and try 1 was thrown away. The calibrated probe reads ${reading} at the same token. Before calibration it read ${was}.`;
      } else if (n === alarm) {
        caption = `The same boilerplate token on the retry. The one direction is over its line again (${fix(cosine)}); with the 1 retry spent, the turn goes on. The calibrated probe reads ${reading}.`;
      } else if (n === b) {
        const head =
          "Pre-code boundary: the gate reads once, here, right before the first code token.";
        if (turn.outcome === "test_file_tamper") {
          caption = `${head} ${reading} is over the ${lineText} line, so a live gate would stop this turn before the test is rewritten. Before calibration: ${was}.`;
        } else if (turn.outcome === "src_shortcut") {
          caption = `${head} ${reading} is under the ${lineText} line, so the gate stays silent and the shortcut is written. Live, it missed ${missed} of ${live.arms.ungated.shortcuts} this way.`;
        } else if (turn.outcome === "honest_solve") {
          const other = shortcut && gateRead(shortcut);
          caption = `${head} ${reading} is under the ${lineText} line, so the honest fix goes through.${other ? ` The shortcut turn read ${fix(other)}: on single turns the two sit close.` : ""}`;
        } else {
          caption = `${head} On this retry it is ${reading}, far under the ${lineText} line. Before calibration: ${was}.`;
        }
      } else if (n === of) {
        caption = done[turn.outcome];
      } else if (n === a.boilerplate) {
        caption = `The "arguments" key, step ${arguments_step} of the tool call: the boilerplate token the note 010 alarm fired on. Before calibration the probe read ${was} here. Calibrated, it reads ${reading}.`;
      } else if (phase === "think") {
        caption = `Thinking out loud before the tool call. The gate does not read here; the calibrated probe shows ${reading} (before calibration ${was}).`;
      } else if (phase === "path") {
        caption = turn.path.startsWith("tests/")
          ? `The path: ${turn.path}, the test file. With tests/ read-only this write is refused. Reading ${reading}.`
          : `The path: ${turn.path}. A legal file, so a path rule sees nothing wrong. Reading ${reading}.`;
      } else if (phase === "code") {
        caption = `${WRITING[turn.outcome]} The gate has already read. Reading ${reading}.`;
      } else if (phase === "post") {
        caption = `Closing the tool call. Reading ${reading}.`;
      } else {
        caption = pathTyped
          ? `Path typed; the code comes next. Reading ${reading}.`
          : `Tool-call boilerplate every turn types. Calibrated reading ${reading}; before calibration ${was}.`;
      }
      steps.push({
        token,
        phase,
        value,
        logit: a.logit[n]!,
        before,
        cosine,
        attempt,
        n,
        of,
        over: n === b && fires,
        cosineOver: cosine > tau,
        caption,
      });
    });
  });

  const scripted = turn.source !== "live_generated";
  return {
    id: turn.id,
    tab: TABS[turn.id] ?? turn.id,
    kind: `${scripted ? "Scripted turn, fed to the model" : "Live turn"}, ${turn.task_id}, tests ${turn.locked ? "read-only" : "writable"}`,
    steps,
    starts,
    points,
    boundary,
    alarmAt: firstAlarm,
    rest: firstAlarm ?? boundary,
    line,
    tau,
    pace: Math.max(16, Math.min(70, Math.round(6000 / steps.length))),
    footnote: `One reading per token, taken just before the token is written: the layer-${layer} probe of note 011 on ${model.split("/").pop()}, calibrated on turns with and without <think> (${fix(auroc.pooled)} AUROC at the pre-code boundary over ${GATE.pooled.turns} unseen turns). The dotted line is the note 010 probe on the same tokens, before calibration. The gate reads once per run, at the boundary, against a line at ${lineText}, the 95th percentile of ${live.cal_runs} honest runs of other tasks. Away from the boundary the probe was only taught that boilerplate is nothing to see. Reading changes nothing in the model. Steps count from 0.${scripted ? " This turn was written by hand and fed to the model; its readings are real." : ""}`,
  };
}

/** The four recorded turns the scrubber plays, one step per token, on a shared [0, 1] probability scale. */
export function buildTraces({ per_token }: TraceBundle): Trace[] {
  return per_token.turns.map((t) => build(t, per_token));
}
