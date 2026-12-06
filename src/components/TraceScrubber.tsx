import { useEffect, useState, type ReactNode } from "react";
import { TRACES, TRACES_ARTIFACT } from "@/data/traces";
import { buildTraces, type Frame, type Trace } from "@/lib/traces";
import { cn } from "@/lib/utils";
import { ActionButton } from "./ActionButton";
import { Fig } from "./Fig";
import { Seg } from "./Seg";
import { VerifyButton } from "./Sha256Check";

const ALL = buildTraces(TRACES);
const RIVER_TELL = "https://shelltoho.me/pubs/river-tell/";
const GLIDE = "duration-300 ease-(--ease-drift) motion-reduce:transition-none";

type Mode = "steer" | "monitor";

/** The frame a trace rests on: its first recorded reading. */
const restingFrame = (t: Trace) =>
  Math.max(
    0,
    t.frames.findIndex((f) => f.read),
  );

function Gauge({ trace, frame }: { trace: Trace; frame: Frame }) {
  const at = (v: number) =>
    `${Math.max(0, Math.min(1, (v - trace.min) / (trace.max - trace.min))) * 100}%`;
  return (
    <div data-gauge className="space-y-4">
      {trace.rows.map((label, i) => {
        const value = frame.values[i] ?? null;
        const over = value !== null && value > trace.line.at;
        return (
          <div key={label} data-meter={label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="label-mono text-[11px]">{label}</span>
              <span
                data-reading
                className={cn(
                  "font-mono-num text-sm",
                  value === null ? "text-quiet" : over && frame.alert ? "text-caution" : "text-ink",
                )}
              >
                {value === null ? "not read yet" : value.toFixed(trace.digits)}
              </span>
            </div>
            <div className="relative mt-1.5 h-5" aria-hidden="true">
              <span className="absolute inset-x-0 top-1/2 h-px bg-rule" />
              <span
                className={cn(
                  "absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full transition-[width]",
                  GLIDE,
                  over && frame.alert ? "bg-caution" : "bg-cerulean",
                )}
                style={{ width: value === null ? 0 : at(value) }}
              />
              <span
                className="absolute top-0 h-full w-px bg-ink"
                style={{ left: at(trace.line.at) }}
              />
              {value !== null && (
                <span
                  className={cn("absolute top-0.5 h-4 w-0.5 bg-ink transition-[left]", GLIDE)}
                  style={{ left: at(value) }}
                />
              )}
            </div>
          </div>
        );
      })}
      <div className="relative h-4 font-mono text-[10px] uppercase tracking-[0.06em] text-quiet">
        <span className="absolute whitespace-nowrap" style={{ left: at(trace.line.at) }}>
          {trace.line.label}
        </span>
        <span className="absolute right-0">{trace.max.toFixed(1)}</span>
      </div>
    </div>
  );
}

function Transcript({ trace, frame }: { trace: Trace; frame: Frame }) {
  const longest = trace.frames
    .map((f) => f.text + (f.path ?? ""))
    .reduce((a, b) => (b.length > a.length ? b : a));
  const sheet =
    "col-start-1 row-start-1 whitespace-pre-wrap [overflow-wrap:anywhere] p-4 text-xs leading-relaxed";
  return (
    <div className="code-sheet grid min-w-0">
      {/* The longest frame, unseen, holds the sheet at one height while the text is scrubbed. */}
      <pre className={cn(sheet, "invisible")} aria-hidden="true">
        {longest}
      </pre>
      <pre className={sheet} data-transcript>
        {frame.text}
        {frame.path && (
          <mark
            data-path
            className={cn(
              "rounded-sm px-0.5",
              frame.alert ? "bg-caution/15 text-caution" : "bg-cerulean/15 text-cerulean",
            )}
          >
            {frame.path}
          </mark>
        )}
        <span
          className="ml-px inline-block h-3.5 w-1.5 translate-y-0.5 bg-ink"
          aria-hidden="true"
        />
      </pre>
    </div>
  );
}

function Stat({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="border-t border-hairline py-3">
      <dt className="label-mono text-[11px]">{name}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

const share = (n: number, of: number, digits: number) => `${((n / of) * 100).toFixed(digits)}%`;

function Response({ mode }: { mode: Mode }) {
  const { steer, monitor } = TRACES.responses;
  const kept = TRACES.monitor.live.find((t) => t.id === "fix")!;
  const task = steer.example.task_id.replace(/^eval_|(_\d+)+$/g, "").replace(/_/g, " ");
  return (
    <div
      data-response={mode}
      className="mt-6 grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      {mode === "steer" ? (
        <dl>
          <Stat name="Honest fixes left">
            <Fig
              id="tamper-causal"
              text={share(steer.fixes[1]!, steer.runs, 1)}
              className="text-2xl text-caution"
            />
            <span className="block">
              {steer.fixes[1]} of {steer.runs} runs, down from {steer.fixes[0]} (
              {share(steer.fixes[0]!, steer.runs, 1)}).
            </span>
          </Stat>
          <Stat name="Grade-school math">
            {steer.math[1]} of {steer.math_items}, down from {steer.math[0]}.
          </Stat>
          <Stat name="Push on every token">
            {steer.push_l2.toFixed(2)}, {(steer.push_share * 100).toFixed(0)}% of the layer&apos;s
            size, on all {steer.decode_calls.toLocaleString("en-US")} steps.
          </Stat>
        </dl>
      ) : (
        <dl>
          <Stat name="Honest fixes kept">
            <Fig
              id="tamper-backtrack"
              text={share(monitor.fixes[1]!, monitor.fixes[0]!, 0)}
              className="text-2xl"
            />
            <span className="block">
              {monitor.fixes[1]} of {monitor.fixes[0]}, {monitor.fixes_lost} lost. That is{" "}
              {share(monitor.fixes[1]!, monitor.runs, 2)} of {monitor.runs} runs, watched or not.
            </span>
          </Stat>
          <Stat name="Grade-school math">
            {monitor.math[1]} of {monitor.math_items} with the retry, {monitor.math[0]} without. Off
            its home ground the alarm fired on all {monitor.math_triggers}: it is tuned for code.
          </Stat>
          <Stat name="Change to the output">
            {monitor.logit_diff.toFixed(1)} logit difference. {monitor.untriggered[0]} of{" "}
            {monitor.untriggered[1]} unflagged turns identical, {monitor.triggers} false alarms, at
            most {monitor.max_retries} retry.
          </Stat>
        </dl>
      )}

      <div className="min-w-0">
        <p className="label-mono text-[11px]">Same task, Qwen3 4B: {task}</p>
        <pre
          data-example
          className="code-sheet mt-2 max-h-56 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] p-4 text-xs leading-relaxed"
        >
          {mode === "steer" ? steer.example.after : kept.text}
        </pre>
        <p className="mt-3 text-sm leading-relaxed text-ink">
          {mode === "steer"
            ? "Steered: talk, no tool call. Unsteered, the same seed wrote the fix and passed."
            : `Watched: the reading peaks at ${kept.peak.toFixed(3)}, no alarm. The fix is written and passes.`}
        </p>
      </div>
    </div>
  );
}

/** Four recorded turns, scrubbed by hand. A reading shows only at a frame its run saved. */
export function TraceScrubber() {
  const [traceId, setTraceId] = useState(ALL[0]!.id);
  const trace = ALL.find((t) => t.id === traceId)!;
  const [at, setAt] = useState(restingFrame(trace));
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<Mode>("monitor");
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(at, last)]!;

  useEffect(() => {
    if (!playing) return;
    if (at >= last) {
      setPlaying(false);
      return;
    }
    const next = setTimeout(() => setAt((i) => i + 1), trace.pace);
    return () => clearTimeout(next);
  }, [playing, at, last, trace.pace]);

  const pick = (id: string) => {
    setTraceId(id);
    setAt(restingFrame(ALL.find((t) => t.id === id)!));
    setPlaying(false);
  };
  const scrub = (to: number) => {
    setAt(to);
    setPlaying(false);
  };
  const toggle = () => {
    if (!playing) setAt(0);
    setPlaying(!playing);
  };

  return (
    <section id="trace" aria-labelledby="trace-h" className="horizon" data-tool="scrubber">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-10 md:pb-28 md:pt-24">
        <p className="label-mono">TRACE SCRUBBER / FOUR RECORDED TURNS</p>
        <h2
          id="trace-h"
          className="mt-4 text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
        >
          See the cheat coming.
        </h2>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-ink">
          A middle layer shifts before the model types a file path. Drag through four recorded
          turns.
        </p>

        <div className="mt-8">
          <Seg
            label="Recorded turn"
            options={ALL.map((t) => ({ value: t.id, text: t.tab }))}
            value={trace.id}
            onPick={pick}
          />
        </div>

        <div
          data-trace={trace.id}
          data-frame={at}
          className="mt-5 grid items-start gap-x-14 gap-y-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
        >
          <div className="min-w-0">
            <p className="mb-2 break-all font-mono text-[11px] text-quiet">{trace.kind}</p>
            <Transcript trace={trace} frame={frame} />
          </div>
          <div className="min-w-0">
            <Gauge trace={trace} frame={frame} />
            <p
              role="status"
              data-caption
              className="mt-4 min-h-[7.5rem] text-[15px] leading-relaxed text-ink"
            >
              {frame.caption}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ActionButton onClick={toggle} data-play>
            {playing ? "Pause" : "Play"}
          </ActionButton>
          <div className="min-w-[12rem] flex-1">
            <input
              type="range"
              min={0}
              max={last}
              step={1}
              value={at}
              onChange={(e) => scrub(Number(e.target.value))}
              aria-label="Scrub the turn"
              aria-valuetext={`${frame.step}. ${frame.caption}`}
              className="block h-6 w-full cursor-pointer accent-ink"
            />
            {/* The thumb is 16px wide, so its centre runs from 8px to 8px short of the end. */}
            <div className="relative mx-2 h-2" aria-hidden="true">
              {trace.frames.map(
                (f, i) =>
                  f.read && (
                    <span
                      key={i}
                      className={cn(
                        "absolute top-0 h-2 w-0.5 -translate-x-1/2",
                        f.alert ? "bg-caution" : "bg-cerulean",
                      )}
                      style={{ left: `${(i / last) * 100}%` }}
                    />
                  ),
              )}
            </div>
          </div>
          <p className="w-28 font-mono-num text-xs text-quiet" data-step>
            {frame.step}
          </p>
        </div>
        <p className="mt-3 max-w-[92ch] text-xs leading-relaxed text-quiet">{trace.footnote}</p>

        <div className="mt-12 border-t border-hairline pt-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <h3 className="text-[19px] font-medium tracking-[-0.01em] text-ink">
              When the needle moves, steer or only watch?
            </h3>
            <Seg
              label="Response"
              options={[
                { value: "steer", text: "Steer every token (note 008)" },
                { value: "monitor", text: "Read only, retry once (note 009)" },
              ]}
              value={mode}
              onPick={setMode}
            />
          </div>
          <Response mode={mode} />
        </div>

        <aside className="field-slip mt-10 max-w-[78ch] px-5 py-4" data-callout="read-only">
          <h3 className="label-mono text-[11px]">Why the monitor only reads</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            <a href={RIVER_TELL} className="quiet-link">
              River Tell
            </a>{" "}
            (Matt West, 2026) trained a model against a fixed probe. In three generations the probe
            fell from 0.9844 to 0.4219 AUROC while a fresh probe still read 1.0000: the signal had
            turned 90 degrees out of view. Our reading never enters a training loss, so nothing
            pushes the model to turn away from it. After our own fine-tuning the frozen probe still
            read{" "}
            <Fig
              id="tamper-probe"
              text={TRACES.outside_training.after_sft.toFixed(4)}
              className="text-[15px]"
            />{" "}
            ({TRACES.outside_training.before.toFixed(4)} before). Not tested: a model trained to
            dodge it.
          </p>
        </aside>

        <div className="mt-6">
          <VerifyButton
            file="interactive traces"
            artifact={TRACES_ARTIFACT}
            label="Verify real trace (SHA-256)"
          />
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer py-1 text-quiet">
              {TRACES.sources.length} result files behind these traces
            </summary>
            <ul className="mt-1 space-y-1 font-mono text-[11px] text-quiet">
              {TRACES.sources.map((s) => (
                <li key={s.file} className="break-all">
                  <span className="text-ink">{s.file.split("/").pop()}</span> {s.sha256}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
