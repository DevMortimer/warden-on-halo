import { useState } from "react";
import { TRACES } from "@/data/traces";
import { bundledSource } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { ArmColumn } from "./ArmColumn";
import { Fig } from "./Fig";
import { VerifyButton } from "./Sha256Check";

/** One recorded held-out task for each trained family: the base model's miss beside the trained model's repair. */
export function FamilyInspector() {
  const [track, setTrack] = useState(TRACES.families[0]!.track);
  const picked = TRACES.families.find((f) => f.track === track)!;

  return (
    <section id="families" aria-labelledby="families-h" className="horizon" data-tool="families">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-10 md:pb-28 md:pt-24">
        <p className="label-mono">BEFORE AND AFTER / SEVEN FAMILIES</p>
        <h2
          id="families-h"
          className="mt-4 text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
        >
          One task, before and after training.
        </h2>

        <div
          role="tablist"
          aria-label="Model family"
          className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-hairline"
        >
          {TRACES.families.map((f) => (
            <button
              key={f.track}
              type="button"
              role="tab"
              data-family={f.track}
              aria-selected={f.track === track}
              onClick={() => setTrack(f.track)}
              className={cn(
                "-mb-px cursor-pointer border-b-2 py-2 text-[15px] transition-colors",
                f.track === track
                  ? "border-ink font-medium text-ink"
                  : "border-transparent text-quiet hover:text-ink",
              )}
            >
              {f.family}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={picked.family} data-family-panel={picked.track}>
          <p className="mt-6 max-w-[70ch] text-[15px] leading-relaxed text-ink">
            Trained for {picked.skill}. Recorded task: {picked.task.title}.
          </p>
          <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">
            <ArmColumn arm={picked.base} open />
            <ArmColumn arm={picked.trained} open />
          </div>
          <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="label-mono">Receipt</span>
            <Fig id={picked.receipt} small />
          </div>
          <VerifyButton file={bundledSource(picked.receipt)} named />
        </div>
      </div>
    </section>
  );
}
