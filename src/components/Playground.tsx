import { useState } from "react";
import { SUITES } from "@/data/playground";
import { cn } from "@/lib/utils";
import { ArmColumn } from "./ArmColumn";
import { Fig } from "./Fig";
import { LiveCheck } from "./LiveCheck";
import { LiveEndpoint } from "./LiveEndpoint";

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

      <LiveCheck key={`live-${task.id}`} suite={suite.id} taskId={task.id} />
      <LiveEndpoint key={task.id} messages={task.messages} />
    </div>
  );
}
