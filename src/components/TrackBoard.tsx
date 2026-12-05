import type { ReactNode } from "react";
import { FIXTURES, type OptLayer } from "@/data/fixtures";
import { bundledSource } from "@/lib/sha256";
import { Fig } from "./Fig";
import { VerifyButton } from "./Sha256Check";
import { StatusChip } from "./StatusChip";

const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
const KIND = { gpu: "GPU", cpu: "CPU" } as const;

function Entry({
  track,
  commit,
  family,
  what,
  receipt,
  children,
}: {
  track: string;
  commit: string;
  family: string;
  what?: string;
  receipt: string;
  children: ReactNode;
}) {
  return (
    <li
      data-track={track}
      className="grid gap-x-8 gap-y-3 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]"
    >
      <div className="min-w-0">
        <p className="text-[15px] leading-snug text-ink">{family}</p>
        {what && <p className="mt-1 text-sm leading-relaxed text-quiet">{what}</p>}
        <p className="mt-1 font-mono text-[11px] text-quiet">
          {track} at {commit}
        </p>
      </div>
      <div className="min-w-0 space-y-2">
        {children}
        <VerifyButton file={bundledSource(receipt)} named />
      </div>
    </li>
  );
}

function Layer({ layer }: { layer: OptLayer }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm leading-relaxed text-quiet">
      <StatusChip status={layer.status} />
      {layer.receipt && <Fig id={layer.receipt} className="text-[15px]" />}
      <span className="min-w-0">
        {KIND[layer.kind]}: {layer.what}
        {layer.commit && <span className="font-mono text-[11px]"> ({layer.commit})</span>}
      </span>
    </p>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="horizon mt-10 pt-8">
      <h3 className="label-mono">{title}</h3>
      <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-quiet">{note}</p>
      <ul className="mt-2 divide-y divide-hairline">{children}</ul>
    </div>
  );
}

/** The fourteen entries, each read from the one branch that is judged. */
export function TrackBoard() {
  const trained = FIXTURES.trained_tracks;
  const faster = FIXTURES.opt_tracks;

  return (
    <section id="entries" aria-labelledby="entries-h" className="horizon scroll-mt-4">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-10 md:py-32">
        <p className="label-mono">
          {trained.length + faster.length} ENTRIES / ONE JUDGED BRANCH EACH
        </p>
        <h2
          id="entries-h"
          className="mt-4 max-w-[30ch] text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-balance text-ink"
        >
          Where every entry stands today.
        </h2>
        <p className="mt-6 max-w-[65ch] text-[17px] leading-[1.65] text-ink">
          Seven models were taught one skill each, and seven were made faster to train. Banked means
          an official run on the branch that is judged. Pilot means newer work that is not judged
          yet. Every number opens its receipt, and each entry's result file can be hashed here.
        </p>

        <div className="max-w-4xl">
          <Group
            title="Skills taught"
            note="Score on tasks the model never saw, before and after training, three seeds each."
          >
            {trained.map((t) => (
              <Entry
                key={t.track}
                track={t.track}
                commit={t.commit}
                family={t.family}
                what={t.skill}
                receipt={t.receipt}
              >
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <StatusChip status="banked" />
                  <Fig
                    id={t.receipt}
                    text={`${pct(t.base)} -> ${pct(t.trained)}`}
                    className="text-[15px]"
                  />
                </p>
                <p className="text-sm leading-relaxed text-quiet">
                  +{((t.trained - t.base) * 100).toFixed(2)} points on {t.metric}. {t.note}.
                </p>
              </Entry>
            ))}
          </Group>

          <Group
            title="Training made faster"
            note="Speed against stock Halo on the same machine, three repeats per side. The first line of each entry is the submitted result."
          >
            {faster.map((t) => (
              <Entry
                key={t.track}
                track={t.track}
                commit={t.commit}
                family={t.family}
                receipt={t.layers[0]!.receipt!}
              >
                {t.layers.map((layer) => (
                  <Layer key={`${layer.kind}-${layer.status}-${layer.what}`} layer={layer} />
                ))}
              </Entry>
            ))}
          </Group>
        </div>
      </div>
    </section>
  );
}
