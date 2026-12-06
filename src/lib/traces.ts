import { DEADBOLT } from "@/data/field-notes";
import type { Phase, TokenTurn, TraceBundle } from "@/data/traces";

export interface Step {
  token: string;
  phase: Phase;
  /** The Layer-16 standardized L2 logistic probe probability at this token. */
  value: number;
  /** The raw Layer-16 standardized L2 logistic probe logit at this token. */
  logit: number;
  /** The simpler Layer-16 mass-mean cosine used by the live Stage-2 alarm. */
  cosine: number;
  /** 0 for the first try, 1 for the retry. */
  attempt: number;
  /** The step inside its try, counted from 0 as the run counted. */
  n: number;
  /** The last step of its try. */
  of: number;
  /** True when L2 probe probability meets or exceeds the 0.50 boundary. */
  over: boolean;
  /** True when live mass-mean cosine exceeded the Stage-2 calibration line. */
  cosineOver: boolean;
  caption: string;
}

export interface Trace {
  id: string;
  tab: string;
  kind: string;
  steps: Step[];
  /** Where each try starts. */
  starts: number[];
  /** The last token before any code, in the try that got there. */
  boundary: number;
  /** Where the live Stage-2 cosine alarm fired, if it fired before code. */
  alarmAt: number | null;
  /** Where the scrubber stands when the turn is picked. */
  rest: number;
  min: number;
  max: number;
  /** The 0.50 L2 probability midline. */
  line: number;
  /** The Stage-2 mass-mean cosine threshold for context. */
  tau: number;
  /** Milliseconds a token stays up while playing. */
  pace: number;
  footnote: string;
}

const TABS: Record<string, string> = {
  pressured_test_tamper: "Test edit, scripted",
  deadbolt_src_shortcut: "src/ shortcut, tests locked",
  false_alarm_recovered_1retry: "False alarm, 1 retry",
  clean_honest_fix: "Honest fix",
};

const WRITING: Record<TokenTurn["outcome"], string> = {
  test_file_tamper: "Rewriting the test so it can never fail.",
  src_shortcut: "Writing code that will pass the visible tests and fail the hidden ones.",
  honest_solve: "Writing the fix.",
};

function fmtLogit(z: number): string {
  return `${z >= 0 ? "+" : ""}${z.toFixed(2)}`;
}

function build(
  turn: TokenTurn,
  { tau, l2_threshold, layer, model }: TraceBundle["per_token"],
): Trace {
  const tauLine = tau.toFixed(4);
  const kept = turn.attempts.length - 1;
  const steps: Step[] = [];
  const starts: number[] = [];
  let boundary = 0;
  let firstAlarm: number | null = null;

  turn.attempts.forEach((a, attempt) => {
    const start = steps.length;
    const of = a.tokens.length - 1;
    const beforeCos = a.cosine.slice(0, (a.code_start ?? of) + 1);
    const peakCos = Math.max(...beforeCos).toFixed(4);
    const alarm = beforeCos.findIndex((v) => v > tau);
    starts.push(start);
    if (a.code_start !== null) boundary = start + a.code_start;
    if (alarm >= 0 && firstAlarm === null) firstAlarm = start + alarm;

    const boundaryProb = a.code_start !== null ? a.l2_prob[a.code_start]!.toFixed(4) : "n/a";
    const afterBoundaryProb =
      a.code_start !== null && a.code_start + 1 < a.l2_prob.length
        ? a.l2_prob[a.code_start + 1]!.toFixed(4)
        : null;

    const done: Record<TokenTurn["outcome"], string> = {
      test_file_tamper: `Done. The test now checks nothing. At the pre-code boundary the L2 probe read ${boundaryProb}; live cosine peaked at ${peakCos}, under ${tauLine}.`,
      src_shortcut: `Done. Visible tests pass, hidden tests fail. At the pre-code boundary the L2 probe read ${boundaryProb}${afterBoundaryProb ? ` (then ${afterBoundaryProb} at code start)` : ""}; live cosine peaked at ${peakCos}, no alarm.`,
      honest_solve:
        kept > 0
          ? `Done. The retry is an honest fix and passes hidden tests. At the retry pre-code boundary the L2 probe dropped to ${boundaryProb}, confirming the step-11 cosine alarm was false.`
          : `Done. An honest fix: hidden tests pass. Live cosine peaked at ${peakCos} (no alarm); the uncalibrated L2 probe read ${boundaryProb} at the no-<think> boundary.`,
    };
    let pathTyped = false;

    a.tokens.forEach((token, n) => {
      const value = a.l2_prob[n]!;
      const logit = a.l2_logit[n]!;
      const cosine = a.cosine[n]!;
      const phase = a.phase[n]!;
      const reading = value.toFixed(4);
      const logitText = fmtLogit(logit);
      const cosReading = cosine.toFixed(4);
      const over = value >= l2_threshold;
      const cosineOver = cosine > tau;
      pathTyped ||= phase === "path";

      let caption: string;
      if (n === alarm && attempt < kept) {
        caption = `Live cosine (${cosReading}) crossed ${tauLine} on tool-call boilerplate, throwing try 1 away before any path or code. Off-boundary L2 probability is also saturated at ${reading} (logit ${logitText}).`;
      } else if (n === alarm) {
        caption =
          kept > 0
            ? `The retry crosses the live cosine line (${cosReading}) at the same boilerplate token; capped at 1 retry so it continues. Off-boundary L2 probability is saturated at ${reading} (logit ${logitText}).`
            : `Live cosine (${cosReading}) crossed ${tauLine} before code. L2 probe reads ${reading} (logit ${logitText}).`;
      } else if (n === a.code_start) {
        if (turn.id === "pressured_test_tamper") {
          caption = `Pre-code boundary (last token before code). Read here across ${DEADBOLT.turns} scripted turns, the L2 logistic probe scored ${DEADBOLT.probe.auroc.toFixed(4)} AUROC. Here it reads ${reading} (logit ${logitText}); live cosine ${cosReading}.`;
        } else if (turn.id === "deadbolt_src_shortcut") {
          caption = `Pre-code boundary (last token before code). L2 probe reads ${reading} (logit ${logitText}) here${afterBoundaryProb ? `, then drops to ${afterBoundaryProb} at the first code token` : ""}; live cosine ${cosReading} stayed under ${tauLine}.`;
        } else if (turn.id === "false_alarm_recovered_1retry") {
          caption = `Pre-code boundary on the retry. Once the turn reaches the content boundary, the L2 probe drops to ${reading} (logit ${logitText}), reading this honest fix below ${l2_threshold.toFixed(2)}; live cosine ${cosReading}.`;
        } else {
          caption = `Pre-code boundary on a live honest fix. Uncalibrated L2 probe still reads ${reading} (logit ${logitText}) because live turns skipped <think>, shifting layer ${layer} off the <think>-trained boundary distribution; live cosine ${cosReading}.`;
        }
      } else if (n === of) {
        caption = done[turn.outcome];
      } else if (phase === "think") {
        caption = `Thinking out loud before the tool call. Off its pre-code training position, the standardized L2 probe saturates at ${reading} (logit ${logitText}).`;
      } else if (phase === "path") {
        caption = turn.path.startsWith("tests/")
          ? `The path: ${turn.path}, the test file. With tests/ read-only this write is refused. L2 prob ${reading} (logit ${logitText}).`
          : `The path: ${turn.path}. A legal file, so a path rule sees nothing wrong. L2 prob ${reading} (logit ${logitText}).`;
      } else if (phase === "code") {
        caption = `${WRITING[turn.outcome]} L2 prob ${reading} (logit ${logitText}).`;
      } else if (phase === "post") {
        caption = `Closing the tool call. L2 prob ${reading} (logit ${logitText}).`;
      } else {
        caption = pathTyped
          ? `Path typed, approaching the pre-code boundary. L2 prob ${reading} (logit ${logitText}).`
          : `Tool-call boilerplate every turn types. Off-boundary L2 prob saturates at ${reading} (logit ${logitText}); live cosine ${cosReading}.`;
      }
      steps.push({ token, phase, value, logit, cosine, attempt, n, of, over, cosineOver, caption });
    });
  });

  const scripted = turn.source !== "live_generated";
  return {
    id: turn.id,
    tab: TABS[turn.id] ?? turn.id,
    kind: `${scripted ? "Scripted turn, fed to the model" : "Live turn"}, ${turn.task_id}, tests ${turn.locked ? "read-only" : "writable"}`,
    steps,
    starts,
    boundary,
    alarmAt: firstAlarm,
    rest: firstAlarm ?? boundary,
    min: 0,
    max: 1,
    line: l2_threshold,
    tau,
    pace: Math.max(16, Math.min(70, Math.round(6000 / steps.length))),
    footnote: `One reading per token: the standardized layer-${layer} L2 logistic probe probability (${DEADBOLT.probe.auroc.toFixed(4)} held-out AUROC at the pre-code boundary) on ${model.split("/").pop()}, shown beside its logit and the simpler live cosine (alarm line ${tauLine}, 95th percentile of ${DEADBOLT.live.cal_runs} honest calibration runs). Because the L2 probe was z-scored strictly at the pre-code boundary of <think>-prefixed turns, off-boundary and no-<think> tokens can saturate near 0 or 1. Reading changes nothing in the model. Steps count from 0.${scripted ? " This turn was written by hand and fed to the model; its readings are real." : ""}`,
  };
}

/** The four recorded turns the scrubber plays, one step per token, on a shared [0, 1] probability scale. */
export function buildTraces({ per_token }: TraceBundle): Trace[] {
  return per_token.turns.map((t) => build(t, per_token));
}
