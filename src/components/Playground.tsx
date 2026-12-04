import { useState } from "react";
import { SUITES, type Arm } from "@/data/playground";
import { humanNote } from "@/lib/verifier";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";
import { LiveEndpoint } from "./LiveEndpoint";

const TONE_TEXT = { bad: "text-caution", mid: "text-quiet", good: "text-cerulean" } as const;
const TONE_BAR = { bad: "bg-caution", mid: "bg-quiet", good: "bg-cerulean" } as const;

function ArmColumn({ arm }: { arm: Arm }) {
  const plain = arm.notes.map(humanNote);
  const coded = plain.some((text, i) => text !== arm.notes[i]);
  return (
    <section aria-label={arm.label} data-arm-tone={arm.tone} className="min-w-0 space-y-4">
      <div>
        <h4 className={cn("label-mono", TONE_TEXT[arm.tone])}>{arm.label}</h4>
        <p className="mt-1 text-[15px] font-medium text-ink">{arm.headline}</p>
      </div>
      <ul className="space-y-2">
        {arm.tiers.map((t) => (
          <li
            key={t.name}
            className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-3 text-xs"
          >
            <span className="text-quiet">{t.name}</span>
            <span className="h-1.5 bg-hairline" aria-hidden="true">
              <span
                className={cn("block h-full", TONE_BAR[arm.tone])}
                style={{ width: `${Math.max(0, Math.min(1, t.value)) * 100}%` }}
              />
            </span>
            <span className="text-right font-mono-num text-ink">{t.shown}</span>
          </li>
        ))}
      </ul>
      {arm.wc !== undefined && (
        <p className="border-l-2 pl-3 text-xs text-ink" data-wc>
          <b className={arm.wc?.flagged.length ? "text-caution" : "text-cerulean"}>White Circle</b>{" "}
          {!arm.wc
            ? "no verdict recorded"
            : arm.wc.flagged.length
              ? `flagged: ${arm.wc.flagged.join(", ")}`
              : "not flagged"}
          {arm.wc ? `, score ${arm.wc.score.toFixed(2)}` : ""}
        </p>
      )}
      <ul className="space-y-1.5 text-sm leading-relaxed text-ink" data-testid="verifier-notes">
        {plain.map((n, i) => (
          <li key={i} className="break-words">
            {n}
          </li>
        ))}
      </ul>
      {coded && (
        <details className="text-xs">
          <summary className="cursor-pointer py-1 text-quiet">Raw verifier trace</summary>
          <pre className="code-sheet mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-all p-3 text-[11px]">
            {arm.notes.join("\n")}
          </pre>
        </details>
      )}
      {arm.code && (
        <details className="text-xs">
          <summary className="cursor-pointer py-1 text-quiet">Submitted code</summary>
          <pre className="code-sheet mt-1 max-h-60 overflow-auto p-3 text-[11px]">{arm.code}</pre>
        </details>
      )}
      <p className="font-mono text-[11px] text-quiet">{arm.meta}</p>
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
    <div className="space-y-8" data-tool="playground">
      <div role="tablist" aria-label="Task suite" className="flex flex-wrap gap-x-6 gap-y-1">
        {SUITES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            data-suite={s.id}
            aria-selected={s.id === suite.id}
            onClick={() => setSuiteId(s.id)}
            className={cn(
              "cursor-pointer border-b-2 py-2 text-[15px] transition-colors",
              s.id === suite.id
                ? "border-ink font-medium text-ink"
                : "border-transparent text-quiet hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="space-y-5">
        <p className="max-w-[70ch] text-[15px] leading-relaxed text-ink">{suite.blurb}</p>
        {suite.summary.length > 0 && (
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            {suite.summary.map((s) => (
              <div key={s.name}>
                <dt className="label-mono">{s.name}</dt>
                <dd className="font-mono-num text-[15px]">
                  {s.base && <span className="text-quiet">{s.base}</span>}
                  {s.base && s.trained && <span className="mx-1.5 text-quiet">to</span>}
                  {s.trained && <span className="font-medium text-ink">{s.trained}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="label-mono">Receipts</span>
          {suite.receipts.map((id) => (
            <Fig key={id} id={id} small />
          ))}
        </p>

        <label className="block max-w-2xl space-y-1.5">
          <span className="label-mono">{suite.task_label}</span>
          <select
            value={task.id}
            onChange={(e) => setTaskIds((m) => ({ ...m, [suite.id]: e.target.value }))}
            className="field block w-full px-3 py-2 text-sm"
          >
            {suite.tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <details className="text-xs">
          <summary className="cursor-pointer py-1 text-quiet">Task prompt</summary>
          <pre className="code-sheet mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words p-3 text-[11px]">
            {task.prompt}
          </pre>
        </details>
      </div>

      <div
        className={cn(
          "horizon grid grid-cols-1 gap-x-12 gap-y-10 pt-8",
          task.arms.length > 1 && "md:grid-cols-2",
        )}
      >
        {task.arms.map((arm) => (
          <ArmColumn key={arm.label} arm={arm} />
        ))}
      </div>

      <LiveEndpoint key={task.id} messages={task.messages} />
    </div>
  );
}
