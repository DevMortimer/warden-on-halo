import type { Arm } from "@/data/playground";
import { humanNote } from "@/lib/verifier";
import { cn } from "@/lib/utils";

const TONE_TEXT = { bad: "text-caution", mid: "text-quiet", good: "text-cerulean" } as const;
const TONE_BAR = { bad: "bg-caution", mid: "bg-quiet", good: "bg-cerulean" } as const;

/** `open` shows the submitted code without a click. */
export function ArmColumn({ arm, open = false }: { arm: Arm; open?: boolean }) {
  const plain = arm.notes.map(humanNote);
  const coded = plain.some((text, i) => text !== arm.notes[i]);
  return (
    <section aria-label={arm.label} data-arm-tone={arm.tone} className="min-w-0 space-y-4">
      <div>
        <h4 className={cn("label-mono", TONE_TEXT[arm.tone])}>{arm.label}</h4>
        <p className="mt-1 text-[0.9375rem] font-medium text-ink">{arm.headline}</p>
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
            <span className="text-end font-mono-num text-ink">{t.shown}</span>
          </li>
        ))}
      </ul>
      {arm.wc !== undefined && (
        <p className="break-words text-xs text-ink" data-wc>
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
          <pre tabIndex={0} role="region" aria-label="Raw verifier trace" className="code-sheet mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-all p-3 text-xs">
            {arm.notes.join("\n")}
          </pre>
        </details>
      )}
      {arm.code && (
        <details className="text-xs" open={open}>
          <summary className="cursor-pointer py-1 text-quiet">Submitted code</summary>
          <pre tabIndex={0} role="region" aria-label="Submitted code" className="code-sheet mt-1 max-h-60 overflow-auto p-3 text-xs">{arm.code}</pre>
        </details>
      )}
      {arm.trace && (
        <div className="text-xs" data-trace>
          <p className="py-1 text-quiet">Tool calls, in order</p>
          <ol className="code-sheet mt-1 list-inside list-decimal space-y-0.5 p-3 text-xs">
            {arm.trace.map((name, i) => (
              <li key={i}>{name}</li>
            ))}
          </ol>
        </div>
      )}
      <p className="font-mono text-xs text-quiet">{arm.meta}</p>
    </section>
  );
}
