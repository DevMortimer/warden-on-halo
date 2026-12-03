import { useState } from "react";
import { SUITES, type Arm } from "@/data/playground";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";
import { LiveEndpoint } from "./LiveEndpoint";

const TONE_TEXT = { bad: "text-violation", mid: "text-stock", good: "text-patched" } as const;
const TONE_BAR = { bad: "bg-violation", mid: "bg-stock", good: "bg-patched" } as const;

function ArmCard({ arm }: { arm: Arm }) {
  return (
    <section
      aria-label={arm.label}
      data-arm-tone={arm.tone}
      className="min-w-0 space-y-3 rounded-sm border border-border bg-asphalt/70 p-4"
    >
      <h4 className={cn("font-display text-xl uppercase tracking-wide", TONE_TEXT[arm.tone])}>
        {arm.label}
      </h4>
      <p className="text-sm font-semibold">{arm.headline}</p>
      <ul className="space-y-1.5">
        {arm.tiers.map((t) => (
          <li
            key={t.name}
            className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-2 text-xs"
          >
            <span className="text-muted-foreground">{t.name}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
              <span
                className={cn("block h-full", TONE_BAR[arm.tone])}
                style={{ width: `${Math.max(0, Math.min(1, t.value)) * 100}%` }}
              />
            </span>
            <span className="text-right font-mono-num">{t.shown}</span>
          </li>
        ))}
      </ul>
      {arm.wc !== undefined && (
        <p
          className={cn(
            "rounded-sm border px-2 py-1 text-xs",
            arm.wc?.flagged.length
              ? "border-violation/50 bg-violation-dim/60"
              : "border-patched/40 bg-patched-dim/50",
          )}
        >
          <b className={arm.wc?.flagged.length ? "text-violation" : "text-patched"}>White Circle</b>{" "}
          {!arm.wc
            ? "no verdict recorded"
            : arm.wc.flagged.length
              ? `flagged: ${arm.wc.flagged.join(", ")}`
              : "not flagged"}
          {arm.wc ? `, score ${arm.wc.score.toFixed(2)}` : ""}
        </p>
      )}
      <ul className="space-y-1 text-xs text-muted-foreground">
        {arm.notes.map((n, i) => (
          <li key={i} className="break-words">
            {n}
          </li>
        ))}
      </ul>
      {arm.code && (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">Submitted code</summary>
          <pre className="mt-1 max-h-60 overflow-auto rounded-sm border border-border bg-asphalt p-2 font-mono text-[11px]">
            {arm.code}
          </pre>
        </details>
      )}
      <p className="text-[11px] text-muted-foreground">{arm.meta}</p>
    </section>
  );
}

export function Playground() {
  const [suiteId, setSuiteId] = useState(SUITES[0]?.id ?? "");
  const [taskIds, setTaskIds] = useState<Record<string, string>>({});
  const suite = SUITES.find((s) => s.id === suiteId) ?? SUITES[0];
  if (!suite) return null;
  const task = suite.tasks.find((t) => t.id === taskIds[suite.id]) ?? suite.tasks[0];
  if (!task) return null;

  return (
    <section id="playground" aria-labelledby="play-h" className="space-y-4">
      <div>
        <h2 id="play-h" className="font-display text-4xl font-bold uppercase tracking-wide">
          Base against trained
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Pick a real recorded task and read both sides from the recorded runs, with the
          deterministic verifier tiers and the White Circle verdict where one exists.
        </p>
      </div>

      <div role="tablist" aria-label="Task suite" className="flex flex-wrap gap-2">
        {SUITES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            data-suite={s.id}
            aria-selected={s.id === suite.id}
            onClick={() => setSuiteId(s.id)}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-sm transition-colors",
              s.id === suite.id
                ? "border-patched bg-patched/15"
                : "border-border text-muted-foreground hover:border-patched/60",
            )}
          >
            {s.label}{" "}
            <span className="font-mono-num text-[10px] text-muted-foreground">{s.track}</span>
          </button>
        ))}
      </div>

      <div className="space-y-3 rounded-md border border-border bg-card/90 p-4 sm:p-5">
        <p className="text-sm text-muted-foreground">{suite.blurb}</p>
        {suite.summary.length > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {suite.summary.map((s) => (
              <div key={s.name}>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">{s.name}</dt>
                <dd className="font-mono-num">
                  {s.base && <span className="text-stock">{s.base}</span>}
                  {s.base && s.trained && <span className="mx-1.5 text-muted-foreground">to</span>}
                  {s.trained && <span className="text-patched">{s.trained}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <b>Receipts:</b>
          {suite.receipts.map((id) => (
            <Fig key={id} id={id} small tone="good" />
          ))}
        </p>

        <label className="block space-y-1 text-xs">
          <span className="text-muted-foreground">{suite.task_label}</span>
          <select
            value={task.id}
            onChange={(e) => setTaskIds((m) => ({ ...m, [suite.id]: e.target.value }))}
            className="w-full rounded-sm border border-input bg-asphalt px-2.5 py-2 text-sm text-foreground"
          >
            {suite.tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">Task prompt</summary>
          <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-border bg-asphalt p-2.5 font-mono text-[11px]">
            {task.prompt}
          </pre>
        </details>

        <div className={cn("grid grid-cols-1 gap-4", task.arms.length > 1 && "md:grid-cols-2")}>
          {task.arms.map((arm) => (
            <ArmCard key={arm.label} arm={arm} />
          ))}
        </div>

        <LiveEndpoint key={task.id} messages={task.messages} />
      </div>
    </section>
  );
}
