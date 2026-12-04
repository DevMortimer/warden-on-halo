import { useEffect, useRef, useState } from "react";
import { LIVE_SUITES, liveCheck, liveUrl, type LiveResult } from "@/lib/live-check";
import { cn } from "@/lib/utils";
import { ActionButton } from "./ActionButton";
import { ArmColumn } from "./ArmColumn";

type State =
  | { status: "idle" | "busy" | "fallback" }
  | { status: "live"; result: LiveResult; graded: boolean };

const WC_NOTE = {
  ok: "",
  not_applicable: "",
  off: " White Circle is off on this server.",
  busy: " White Circle did not answer.",
  error: " White Circle did not answer.",
} as const;

/**
 * One click sends the task to the live server, which runs the task's own checker.
 * Renders nothing when the build names no server, so the page then shows recorded verdicts only.
 */
export function LiveCheck({ suite, taskId }: { suite: string; taskId: string }) {
  const url = liveUrl();
  const [answer, setAnswer] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  if (!url || !LIVE_SUITES.has(suite)) return null;

  const run = async () => {
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setState({ status: "busy" });
    try {
      // The explorer names a recorded rollout as TASK#N; the server knows the task.
      const result = await liveCheck(
        url,
        suite,
        taskId.split("#")[0] ?? taskId,
        answer,
        ctl.signal,
      );
      if (!ctl.signal.aborted) setState({ status: "live", result, graded: answer.trim() !== "" });
    } catch {
      if (!ctl.signal.aborted) setState({ status: "fallback" });
    }
  };

  const withWhiteCircle = suite === "specguard";
  return (
    <section aria-label="Live check" data-live={state.status} className="horizon space-y-4 pt-6">
      <label className="block max-w-3xl space-y-1.5">
        <span className="label-mono">Your answer, optional</span>
        <textarea
          className="field block w-full px-2.5 py-2 font-mono text-xs placeholder:text-quiet"
          rows={3}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Paste a model's reply to this task"
          spellCheck={false}
        />
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ActionButton onClick={run} disabled={state.status === "busy"}>
          {state.status === "busy"
            ? "Checking"
            : withWhiteCircle
              ? "Live Modal + White Circle Check"
              : "Live Modal Check"}
        </ActionButton>
        <p role="status" className="font-mono text-xs text-quiet">
          {state.status === "live" && (
            <>
              <b className="font-medium text-cerulean">Live.</b> {state.result.verifier} ran in{" "}
              {state.result.verifyMs.toFixed(1)} ms on Modal, {state.result.roundTripMs.toFixed(0)}{" "}
              ms round trip.
              {state.graded ? WC_NOTE[state.result.whiteCircle] : ""}
            </>
          )}
          {state.status === "fallback" &&
            "The live server did not answer. The recorded verdicts above stand."}
        </p>
      </div>
      <p className="max-w-3xl text-sm leading-relaxed text-quiet">
        The server replays this task's broken input and its reference repair through the checker,
        and grades your answer when you paste one
        {withWhiteCircle ? ", with a live White Circle verdict on it" : ""}. Only the task id and
        your answer are sent.
      </p>
      {state.status === "live" && (
        <div
          className={cn(
            "grid grid-cols-1 gap-x-12 gap-y-10 pt-2",
            state.result.arms.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2",
          )}
        >
          {state.result.arms.map((arm) => (
            <ArmColumn key={arm.label} arm={arm} />
          ))}
        </div>
      )}
    </section>
  );
}
