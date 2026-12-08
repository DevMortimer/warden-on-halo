import { useId } from "react";
import { FIXTURES } from "@/data/fixtures";
import { type NoteGlance as Glance, type Tone } from "@/data/field-notes";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";

const GRID = "sm:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))]";

const VALUE: Record<Tone, string> = {
  muted: "text-ink",
  accent: "text-cerulean",
  caution: "text-caution",
};

/** A note's first read. On a phone each answer carries the name of its setup; on a wide page the names sit once, above the columns. */
export function NoteGlance({ glance }: { glance: Glance }) {
  const captionId = useId();
  const found = glance.found ?? glance.setups.length - 1;

  return (
    <section data-glance aria-labelledby={captionId}>
      <p id={captionId} className="label-mono text-ink">
        {glance.caption}
      </p>
      {/* A phone has no column heads, so who each setup is reads here; on a wide page a screen reader hears it once. */}
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-quiet sm:sr-only">
        {glance.setups.map((setup) => `${setup.name}: ${setup.who}.`).join(" ")}
      </p>

      <div className="mt-4 border-t border-rule">
        <div aria-hidden="true" className={cn("hidden gap-x-8 pb-3 pt-4 sm:grid", GRID)}>
          <span />
          {glance.setups.map((setup, i) => (
            <div key={setup.name}>
              <span
                className={cn(
                  "mb-2.5 block w-8 rounded-full",
                  i === found ? "h-1.5 bg-cerulean" : "h-0.5 bg-quiet",
                )}
              />
              <p
                className={cn(
                  "text-sm leading-snug",
                  i === found ? "font-semibold" : "font-medium",
                )}
              >
                {setup.name}
              </p>
              <p className="mt-0.5 font-mono text-[11px] leading-snug text-quiet">{setup.who}</p>
            </div>
          ))}
        </div>

        {glance.rows.map((row) => (
          <div
            key={row.label}
            className={cn("grid gap-x-8 gap-y-3 border-t border-hairline py-4", GRID)}
          >
            <h3 className="text-[15px] font-medium leading-snug text-ink">{row.label}</h3>
            {row.cells.map((cell, i) => (
              <div
                key={glance.setups[i]!.name}
                className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 sm:block"
              >
                <p
                  className={cn(
                    "pt-1 text-[13px] leading-snug sm:sr-only",
                    i === found ? "font-semibold text-ink" : "text-quiet",
                  )}
                >
                  {glance.setups[i]!.name}
                </p>
                <div>
                  <p
                    className={cn(
                      "font-mono-num text-[22px] font-medium leading-tight",
                      VALUE[cell.tone ?? "muted"],
                    )}
                  >
                    {cell.value}
                  </p>
                  {cell.note && (
                    <p className="mt-1 text-[13px] leading-snug text-quiet">{cell.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}

        <div className="border-t border-rule pt-4">
          <p className="max-w-[65ch] text-[15px] leading-relaxed text-ink">{glance.verdict}</p>
          <p className="mt-3">
            <Fig
              id={glance.receipt}
              small
              text={`${glance.receipt} (${FIXTURES.receipts[glance.receipt]?.figure ?? ""})`}
            />
          </p>
        </div>
      </div>
    </section>
  );
}
