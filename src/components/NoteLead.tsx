import { useId } from "react";
import { FIXTURES } from "@/data/fixtures";
import { type DepthStrip, type NoteLead as Lead, type Tone } from "@/data/field-notes";
import { cn } from "@/lib/utils";
import { Bar } from "./Bar";
import { Fig } from "./Fig";

const VALUE: Record<Tone, string> = {
  muted: "text-ink",
  accent: "text-cerulean",
  caution: "text-caution",
};

function Strip({ strip }: { strip: DepthStrip }) {
  const most = Math.max(...strip.cells);
  const tail = strip.cells.length - strip.last;
  return (
    <li className="py-1.5">
      <p className="flex items-baseline justify-between gap-x-4">
        <span className="text-[13px] leading-snug text-ink">{strip.name}</span>
        <span className="font-mono-num text-[13px] text-ink">{strip.value}</span>
      </p>
      <span className="mt-1 flex h-2.5 gap-px" aria-hidden="true" data-strip={strip.name}>
        {strip.cells.map((cell, i) => (
          <span
            key={i}
            className={cn("min-w-0 flex-1", i >= tail ? "bg-cerulean" : "bg-ink")}
            style={{ opacity: 0.1 + 0.9 * (cell / most) }}
          />
        ))}
      </span>
    </li>
  );
}

export function NoteLead({ lead }: { lead: Lead }) {
  const captionId = useId();

  return (
    <section data-lead aria-labelledby={captionId}>
      <p id={captionId} className="label-mono text-ink">
        {lead.caption}
      </p>

      <div className="mt-4 grid border-t border-rule lg:grid-cols-3 lg:gap-x-10">
        {lead.panels.map((panel, i) => (
          <div
            key={panel.name}
            data-panel={panel.name}
            className={cn("min-w-0 py-5", i > 0 && "border-t border-hairline lg:border-t-0")}
          >
            <span aria-hidden="true" className="mb-2.5 flex h-1.5 items-center">
              <span
                className={cn(
                  "block w-8 rounded-full",
                  i === lead.panels.length - 1 ? "h-1.5 bg-cerulean" : "h-0.5 bg-quiet",
                )}
              />
            </span>
            <h3 className="text-sm font-semibold leading-snug text-ink">{panel.name}</h3>
            <p className="mt-0.5 font-mono text-[11px] leading-snug text-quiet">{panel.who}</p>
            <p className="mt-3 text-[15px] font-medium leading-snug text-ink">{panel.finding}</p>

            {panel.strips && (
              <>
                <ul className="mt-3">
                  {panel.strips.map((strip) => (
                    <Strip key={strip.name} strip={strip} />
                  ))}
                </ul>
                <p className="mt-2 text-[13px] leading-snug text-quiet">{panel.legend}</p>
              </>
            )}

            {panel.bars && (
              <ul className="mt-3 space-y-2.5">
                {panel.bars.map((bar) => (
                  <li key={bar.label}>
                    <p className="flex items-baseline justify-between gap-x-4">
                      <span className="text-[13px] leading-snug text-ink">{bar.label}</span>
                      <span
                        className={cn(
                          "font-mono-num shrink-0 text-[13px]",
                          VALUE[bar.tone ?? "muted"],
                        )}
                      >
                        {bar.value}
                      </span>
                    </p>
                    <span className="mt-1 block">
                      <Bar share={bar.share} tone={bar.tone ?? "muted"} />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-4 divide-y divide-hairline border-t border-hairline">
              {panel.facts.map((fact) => (
                <div key={fact.label} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-x-4">
                    <dt className="text-[13px] leading-snug text-quiet">{fact.label}</dt>
                    <dd
                      className={cn(
                        "font-mono-num shrink-0 text-[15px] font-medium",
                        VALUE[fact.tone ?? "muted"],
                      )}
                    >
                      {fact.value}
                    </dd>
                  </div>
                  {fact.note && (
                    <dd className="mt-0.5 text-[13px] leading-snug text-quiet">{fact.note}</dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <div className="border-t border-rule pt-4">
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-ink">{lead.verdict}</p>
        <p className="mt-3">
          <Fig
            id={lead.receipt}
            small
            text={`${lead.receipt} (${FIXTURES.receipts[lead.receipt]?.figure ?? ""})`}
          />
        </p>
      </div>
    </section>
  );
}
