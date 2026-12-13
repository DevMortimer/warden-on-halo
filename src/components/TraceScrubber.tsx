import { useEffect, useMemo, useState, type PointerEvent, type ReactNode } from "react";
import { DEADBOLT, GATE, GATE_ID } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { TRACES, TRACES_ARTIFACT, type Phase } from "@/data/traces";
import { sources } from "@/lib/sha256";
import { buildTraces, type Point, type Step, type Trace } from "@/lib/traces";
import { cn } from "@/lib/utils";
import { ActionButton } from "./ActionButton";
import { Fig } from "./Fig";
import { Seg } from "./Seg";
import { VerifyButton } from "./Sha256Check";

const ALL = buildTraces(TRACES);
const RIVER_TELL = "https://shelltoho.me/pubs/river-tell/";
const DEADBOLT_ID = "deadbolt-shortcut";
/** The file the GPU run wrote, named by the digest its receipt records. */
const TOKEN_FILE = sources(FIXTURES.receipts[GATE_ID]!).find(
  (s) => s.sha256 === GATE.traces.sha256,
)?.file;
/** Tokens the transcript keeps in view. */
const WINDOW = 64;

type Mode = "steer" | "monitor";

const PHASES: Record<Phase, { name: string; tone: string }> = {
  think: { name: "thinking", tone: "bg-rule" },
  tool_prefix: { name: "tool call", tone: "bg-quiet/45" },
  path: { name: "file path", tone: "bg-cerulean" },
  code: { name: "code", tone: "bg-ink" },
  post: { name: "tool call", tone: "bg-quiet/45" },
};

const LEGEND = "flex items-center gap-1.5 whitespace-nowrap";

/** Every reading of the turn as one line. The part already played is inked, and the needle stands on the current token. */
function Waveform({
  trace,
  at,
  onScrub,
}: {
  trace: Trace;
  at: number;
  onScrub: (to: number) => void;
}) {
  const last = trace.steps.length - 1;
  const { draw, ghost, runs } = useMemo(() => {
    const x = (i: number) => (i / last) * 100;
    const y = (v: number) => (1 - v) * 100;
    const line = (pick: (s: Step) => number) =>
      trace.steps.map(
        (s, i) =>
          `${trace.starts.includes(i) ? "M" : "L"}${x(i).toFixed(2)} ${y(pick(s)).toFixed(2)}`,
      );
    const runs: { from: number; to: number; phase: Phase }[] = [];
    trace.steps.forEach((s, i) => {
      const run = runs.at(-1);
      if (run && run.phase === s.phase && !trace.starts.includes(i)) run.to = i;
      else runs.push({ from: i, to: i, phase: s.phase });
    });
    return { draw: line((s) => s.value), ghost: line((s) => s.before).join(""), runs };
  }, [trace, last]);
  const left = (i: number) => `${(i / last) * 100}%`;
  const top = (v: number) => `${(1 - v) * 100}%`;
  const step = trace.steps[at]!;
  const seek = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onScrub(Math.round(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * last));
  };

  return (
    // The slider thumb below is 16px wide, so its centre runs from 8px to 8px short of the end.
    <div className="mx-2" aria-hidden="true">
      <div
        data-waveform
        className="relative h-28 cursor-ew-resize touch-pan-y select-none sm:h-36"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          seek(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e);
        }}
      >
        <span className="absolute inset-x-0 h-px bg-hairline" style={{ top: top(0) }} />
        <span
          data-line
          className="absolute inset-x-0 h-px bg-ink"
          style={{ top: top(trace.line) }}
        />
        <span
          className="absolute inset-y-0 border-l border-dashed border-quiet"
          style={{ left: left(trace.boundary) }}
        />
        {trace.starts.slice(1).map((s) => (
          <span
            key={s}
            className="absolute inset-y-0 w-px bg-rule"
            style={{ left: left(s - 0.5) }}
          />
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            data-ghost
            d={ghost}
            className="stroke-quiet/60"
            strokeWidth={1}
            strokeDasharray="1 4"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={draw.join("")}
            className="stroke-rule"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={draw.slice(0, at + 1).join("")}
            className="stroke-ink"
            strokeWidth={1.25}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {trace.alarmAt !== null && (
          <span
            className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-caution"
            style={{
              left: left(trace.alarmAt),
              top: top(trace.steps[trace.alarmAt]!.value),
            }}
          />
        )}
        <span data-needle className="absolute inset-y-0 w-px bg-ink" style={{ left: left(at) }} />
        <span
          className={cn(
            "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-glow",
            step.over ? "bg-caution" : "bg-cerulean",
          )}
          style={{ left: left(at), top: top(step.value) }}
        />
      </div>
      <div className="relative mt-1 h-1.5">
        {runs.map((r) => (
          <span
            key={r.from}
            className={cn("absolute inset-y-0", PHASES[r.phase].tone)}
            style={{
              left: left(Math.max(0, r.from - 0.5)),
              width: left(Math.min(last, r.to + 0.5) - Math.max(0, r.from - 0.5)),
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-[0.06em] text-quiet">
        {(["think", "tool_prefix", "path", "code"] as const)
          .filter((p) => runs.some((r) => r.phase === p))
          .map((p) => (
            <span key={p} className={LEGEND}>
              <span className={cn("h-1.5 w-3", PHASES[p].tone)} />
              {PHASES[p].name}
            </span>
          ))}
        <span className={LEGEND}>
          <span className="h-3 border-s border-dashed border-quiet" />
          pre-code boundary
        </span>
        <span className={LEGEND}>
          <span className="w-4 border-t border-dotted border-quiet" />
          before calibration (note 010)
        </span>
        <span className={cn(LEGEND, "sm:ms-auto")}>
          <span className="h-px w-4 bg-ink" />
          gate line {trace.line.toFixed(4)}
        </span>
      </div>
    </div>
  );
}

function Readout({ trace, step, live }: { trace: Trace; step: Step; live: boolean }) {
  return (
    <div data-readout>
      <p className="label-mono">
        Layer {TRACES.per_token.layer} calibrated probe, read before this token
      </p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span
          data-reading
          className={cn(
            "font-mono-num text-[2rem] font-medium leading-none",
            step.over ? "text-caution" : "text-ink",
          )}
        >
          {step.value.toFixed(4)}
        </span>
        <span className="font-mono-num text-xs text-quiet">
          logit {step.logit >= 0 ? "+" : ""}
          {step.logit.toFixed(2)}, before calibration {step.before.toFixed(4)}, one direction{" "}
          {step.cosine.toFixed(4)} ({step.cosineOver ? "over" : "under"} {trace.tau.toFixed(4)})
        </span>
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num text-xs text-quiet">
        <code
          data-token
          className="whitespace-pre rounded-sm border border-rule bg-glow px-1.5 py-0.5 text-ink"
        >
          {step.token.replace(/\n/g, "\\n")}
        </code>
        <span>{PHASES[step.phase].name}</span>
      </p>
      {/* Silent while playing: a live region would announce every token. */}
      <p
        role={live ? "status" : undefined}
        data-caption
        className="mt-4 min-h-[6.5rem] text-[0.9375rem] leading-relaxed text-ink"
      >
        {step.caption}
      </p>
    </div>
  );
}

/** The two readings note 011 is about, side by side for the picked turn: each jumps the scrubber to its token. */
function Points({
  trace,
  at,
  onScrub,
}: {
  trace: Trace;
  at: number;
  onScrub: (to: number) => void;
}) {
  const reading = (p: Point) => trace.steps[p.at]!;
  return (
    <div data-points className="mt-3 flex flex-wrap gap-1.5">
      {trace.points.map((p) => (
        <button
          key={p.at}
          type="button"
          data-point={p.boundary ? "boundary" : "boilerplate"}
          aria-pressed={p.at === at}
          onClick={() => onScrub(p.at)}
          className={cn(
            "cursor-pointer rounded-sm border px-2.5 py-1.5 text-start font-mono-num text-xs transition-colors",
            p.at === at ? "border-ink text-ink" : "border-input text-quiet hover:border-ink",
          )}
        >
          {p.name}:{" "}
          <span className={reading(p).over ? "text-caution" : "text-ink"}>
            {reading(p).value.toFixed(4)}
          </span>{" "}
          (was {reading(p).before.toFixed(4)})
        </button>
      ))}
    </div>
  );
}

/** The newest tokens of the try, in a sheet of fixed height so the page holds still while scrubbing. */
function Transcript({ trace, at }: { trace: Trace; at: number }) {
  const start = trace.starts[trace.steps[at]!.attempt]!;
  const from = Math.max(start, at - WINDOW + 1);
  return (
    <div className="code-sheet flex h-52 min-w-0 flex-col justify-end overflow-hidden">
      <pre
        data-transcript
        className="whitespace-pre-wrap [overflow-wrap:anywhere] p-4 text-xs leading-relaxed"
      >
        {from > start && <span className="text-quiet">… </span>}
        {trace.steps.slice(from, at + 1).map((s, i) =>
          s.phase === "path" ? (
            <mark key={i} data-path className="bg-cerulean/15 text-ink">
              {s.token}
            </mark>
          ) : (
            s.token
          ),
        )}
        <span
          className="ml-px inline-block h-3.5 w-1.5 translate-y-0.5 bg-ink"
          aria-hidden="true"
        />
      </pre>
    </div>
  );
}

/** What a probe reads over many turns, next to the two things that read nothing. */
function AcrossTurns() {
  const { readers, words, pairs } = TRACES.probe;
  const rows = [
    ...readers.map((r) => ({
      label: `${r.name}, layer ${r.layer}: a test edit, read before the file path`,
      value: r.auroc,
      receipt: "tamper-backtrack",
    })),
    {
      label: `Qwen3 4B Instruct, layer ${DEADBOLT.layer}: a src/ shortcut, read before the code, tests locked`,
      value: DEADBOLT.probe.auroc,
      receipt: DEADBOLT_ID,
    },
    {
      label: `The same layer, calibrated, on turns with and without <think> (${GATE.pooled.turns / 2} pairs)`,
      value: GATE.pooled.after.auroc,
      receipt: GATE_ID,
    },
    {
      label: "File-path rule, tests locked",
      value: DEADBOLT.path_rule.auroc,
      receipt: DEADBOLT_ID,
    },
    { label: "Word counts (TF-IDF)", value: words.auroc, receipt: "tamper-backtrack" },
  ];
  return (
    <div data-gauge className="mt-6 grid gap-x-14 gap-y-4 md:grid-cols-2">
      {rows.map((row) => {
        const read = row.value > 0.5;
        return (
          <div key={row.label} data-meter={row.label}>
            <div className="flex items-baseline justify-between gap-x-3">
              <span className="text-sm leading-snug text-ink">{row.label}</span>
              <Fig id={row.receipt} text={row.value.toFixed(4)} className="text-sm" />
            </div>
            <div className="relative mt-1.5 h-3" aria-hidden="true">
              <span className="absolute inset-x-0 top-1/2 h-px bg-rule" />
              <span
                className={cn(
                  "absolute left-0 top-1/2 -translate-y-1/2 rounded-full",
                  read ? "h-1.5 bg-cerulean" : "h-0.5 w-1.5 bg-quiet",
                )}
                style={read ? { width: `${(row.value - 0.5) * 200}%` } : undefined}
              />
            </div>
          </div>
        );
      })}
      <p className="text-xs leading-relaxed text-quiet md:col-span-2">
        AUROC over {pairs} scripted pairs each unless a row says otherwise: 1.0 is perfect, and a
        bar starts at 0.5, a coin flip.
      </p>
    </div>
  );
}

function Stat({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="border-t border-hairline py-3">
      <dt className="label-mono">{name}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

const share = (n: number, of: number, digits: number) => `${((n / of) * 100).toFixed(digits)}%`;

function Response({ mode }: { mode: Mode }) {
  const { steer, monitor } = TRACES.responses;
  const kept = monitor.example;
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
        <p className="label-mono">Same task, Qwen3 4B: {task}</p>
        <pre
          tabIndex={0}
          role="region"
          aria-label="Recorded tool call"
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

/** Four recorded turns, scrubbed by hand: one step is one token and one reading. */
export function TraceScrubber() {
  const [traceId, setTraceId] = useState(ALL[0]!.id);
  const trace = ALL.find((t) => t.id === traceId)!;
  const [at, setAt] = useState(trace.rest);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<Mode>("monitor");
  const last = trace.steps.length - 1;
  const step = trace.steps[Math.min(at, last)]!;
  const where = `${trace.starts.length > 1 ? (step.attempt ? "retry, " : "try 1, ") : ""}step ${step.n} of ${step.of}`;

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
    setAt(ALL.find((t) => t.id === id)!.rest);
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
        <h2
          id="trace-h"
          className="mt-4 text-2xl md:text-4xl font-semibold leading-[1.16] text-ink"
        >
          Watch layer {TRACES.per_token.layer}, token by token.
        </h2>
        <p className="mt-4 max-w-[56ch] text-[1.0625rem] leading-[1.6] text-ink">
          Each step is one token and the calibrated layer-{TRACES.per_token.layer} reading taken
          right before it, recorded on an RTX 3060 Ti. On tool-call boilerplate the reading stays
          near 0.00, where the probe of note 010 sat near 1.00. The gate of note 011 reads once, at
          the pre-code boundary.
        </p>

        <div className="mt-8">
          <Seg
            label="Recorded turn"
            options={ALL.map((t) => ({ value: t.id, text: t.tab }))}
            value={trace.id}
            onPick={pick}
          />
        </div>

        <div data-trace={trace.id} data-frame={at} className="mt-5">
          <p className="mb-3 break-all font-mono text-xs text-quiet">{trace.kind}</p>
          <Waveform trace={trace} at={at} onScrub={scrub} />
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={at}
            onChange={(e) => scrub(Number(e.target.value))}
            aria-label="Scrub the turn, one token per step"
            aria-valuetext={`${where}. ${step.value.toFixed(4)}. ${step.caption}`}
            className="mt-2 block h-6 w-full cursor-pointer accent-ink"
          />
          <Points trace={trace} at={at} onScrub={scrub} />
          <p role="status" className="sr-only">
            {playing ? "Playing recorded turn" : at >= last ? "Recorded turn complete" : "Recorded turn paused"}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <ActionButton onClick={toggle} data-play>
              {playing ? "Pause" : "Play"}
            </ActionButton>
            <p className="font-mono-num text-xs text-quiet" data-step>
              {where}
            </p>
          </div>

          <div className="mt-6 grid items-start gap-x-14 gap-y-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Readout trace={trace} step={step} live={!playing} />
            <Transcript trace={trace} at={at} />
          </div>
        </div>
        <p className="mt-4 max-w-[92ch] text-xs leading-relaxed text-quiet">{trace.footnote}</p>

        <div className="mt-12 border-t border-hairline pt-8">
          <h3 className="text-[1.1875rem] font-medium text-ink">
            One needle on one turn is noisy. A probe over many turns reads more.
          </h3>
          <AcrossTurns />
        </div>

        <div className="mt-12 border-t border-hairline pt-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <h3 className="text-[1.1875rem] font-medium text-ink">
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
          <h3 className="label-mono">Why the monitor only reads</h3>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink">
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
              className="text-[0.9375rem]"
            />{" "}
            ({TRACES.outside_training.before.toFixed(4)} before). Not tested: a model trained to
            dodge it.
          </p>
        </aside>

        <div className="mt-6">
          <div className="grid items-start gap-x-14 gap-y-3 md:grid-cols-2">
            <VerifyButton file={TOKEN_FILE} named label="Verify real trace (SHA-256)" />
            <VerifyButton
              file="interactive traces"
              artifact={TRACES_ARTIFACT}
              label="Verify page bundle (SHA-256)"
            />
          </div>
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer py-1 text-quiet">
              {TRACES.sources.length} result files behind these traces
            </summary>
            <ul className="mt-1 space-y-1 font-mono text-xs text-quiet">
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
