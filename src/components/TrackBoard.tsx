import { useState, type ReactNode } from "react";
import { FIXTURES, type OptLayer } from "@/data/fixtures";
import { bundledSource } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";
import { Seg } from "./Seg";
import { VerifyButton } from "./Sha256Check";
import { StatusChip } from "./StatusChip";

type Filter = "all" | "skills" | "speed";

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const KIND = { gpu: "GPU", cpu: "CPU" } as const;
/** Which kinds of hardware an entry has an official run on. */
const official = (layers: OptLayer[]) =>
  `Official run: ${[...new Set(layers.filter((l) => l.status === "banked").map((l) => KIND[l.kind]))].join(" + ")}`;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Whether a judged main result was measured at one repeat per side, which speed tracks allow. */
const ONE_REPEAT_MAIN = FIXTURES.opt_tracks.some((t) =>
  t.layers.some(
    (l) =>
      l.status === "banked" &&
      (FIXTURES.receipts[l.receipt!]!.raw as { repeats?: number }).repeats === 1,
  ),
);

/** One bar on a faint track: slate for the starting point, cerulean for ours. */
function Meter({ share, ours = false }: { share: number; ours?: boolean }) {
  return (
    <span className="block h-1.5 rounded-full bg-rule" aria-hidden="true">
      <span
        className={cn("block h-full min-w-1 rounded-full", ours ? "bg-cerulean" : "bg-quiet")}
        style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
      />
    </span>
  );
}

function Entry({
  track,
  commit,
  family,
  what,
  run,
  receipt,
  children,
}: {
  track: string;
  commit: string;
  family: string;
  what?: string;
  run: string;
  receipt: string;
  children: ReactNode;
}) {
  return (
    <li data-track={track} className="min-w-0 py-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h4 className="text-[15px] font-semibold leading-snug text-ink">{family}</h4>
        {what && <p className="text-sm leading-snug text-quiet">{what}</p>}
        <span className="ml-auto">
          <StatusChip status="banked" label={run} />
        </span>
      </div>
      {children}
      <VerifyButton
        file={bundledSource(receipt)}
        named
        aside={
          <span className="mt-1.5 font-mono text-[11px] text-quiet">
            {track} at {commit}
          </span>
        }
      />
    </li>
  );
}

/** Stock Halo's time as the full bar, ours as the share of it that is left. */
function Faster({ layer }: { layer: OptLayer }) {
  const times = Number.parseFloat(FIXTURES.receipts[layer.receipt!]!.figure);
  return (
    <div className="mt-3">
      <p className="flex items-baseline justify-between gap-x-4 text-[13px] leading-snug">
        <span className="min-w-0 text-quiet">{upper(layer.what)}</span>
        <Fig
          id={layer.receipt!}
          text={`${times.toFixed(2)}× faster`}
          className="shrink-0 whitespace-nowrap"
        />
      </p>
      <div className="mt-2 space-y-1">
        <Meter share={1} />
        <Meter share={1 / times} ours />
      </div>
    </div>
  );
}

function Newer({ layers }: { layers: OptLayer[] }) {
  if (!layers.length) return null;
  return (
    <details className="mt-3 text-[13px] leading-relaxed text-quiet">
      <summary className="hit cursor-pointer text-ink">
        {layers.length} newer {layers.length === 1 ? "result" : "results"}, not judged yet
      </summary>
      <ul className="mt-2 space-y-2">
        {layers.map((layer) => (
          <li key={`${layer.kind}-${layer.what}`} data-status={layer.status}>
            {layer.receipt && <Fig id={layer.receipt} small className="mr-2" />}
            {KIND[layer.kind]}: {layer.what}
            {layer.commit && <span className="font-mono text-[11px]"> ({layer.commit})</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** A judged result the entry's main result replaced: shown, never as the headline. */
function Earlier({ layers }: { layers: OptLayer[] }) {
  return (
    <>
      {layers.map((layer) => (
        <p
          key={layer.receipt}
          data-status={layer.status}
          className="mt-3 text-[13px] leading-relaxed text-quiet"
        >
          {layer.receipt && <Fig id={layer.receipt} small className="mr-2" />}
          {KIND[layer.kind]}: {upper(layer.what)}
        </p>
      ))}
    </>
  );
}

function Group({
  id,
  title,
  note,
  wide,
  hidden,
  children,
}: {
  id: string;
  title: string;
  note: string;
  wide: boolean;
  hidden: boolean;
  children: ReactNode;
}) {
  return (
    <div data-group={id} hidden={hidden} className="panel min-w-0 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
      <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
      <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-quiet">{note}</p>
      <ul
        className={cn(
          "mt-2 divide-y divide-hairline",
          wide &&
            "lg:grid lg:grid-cols-2 lg:gap-x-12 lg:divide-y-0 lg:[&>li]:border-t lg:[&>li]:border-hairline",
        )}
      >
        {children}
      </ul>
    </div>
  );
}

/** The fourteen entries, each read from the one branch that is judged. */
export function TrackBoard() {
  const [filter, setFilter] = useState<Filter>("all");
  const trained = FIXTURES.trained_tracks;
  const faster = FIXTURES.opt_tracks;
  const total = trained.length + faster.length;

  return (
    <section id="entries" aria-labelledby="entries-h" className="horizon">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-10 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h2
              id="entries-h"
              className="max-w-[26ch] text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-balance text-ink"
            >
              All {total} tracks, each with its proof.
            </h2>
            <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-quiet">
              Every number opens its receipt. Each entry names its judged branch and commit, and its
              result file can be hashed right here.
            </p>
          </div>
          <Seg
            pill
            label="Show tracks"
            value={filter}
            onPick={setFilter}
            options={[
              { value: "all", text: `All ${total}` },
              { value: "skills", text: `${trained.length} skills taught` },
              { value: "speed", text: `${faster.length} speed tracks` },
            ]}
          />
        </div>

        <div className={cn("mt-8 grid gap-6", filter === "all" && "lg:grid-cols-2")}>
          <Group
            id="skills"
            title="Skills taught"
            note="Share of unseen tasks solved, before training and after. Three seeds each."
            wide={filter === "skills"}
            hidden={filter === "speed"}
          >
            {trained.map((t) => (
              <Entry
                key={t.track}
                track={t.track}
                commit={t.commit}
                family={t.family}
                what={t.skill}
                run="Official 3-seed run"
                receipt={t.receipt}
              >
                <div className="mt-3 grid grid-cols-[3rem_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-1.5 text-xs">
                  <span className="text-quiet">Before</span>
                  <Meter share={t.base} />
                  <span className="font-mono-num text-right text-quiet">{pct(t.base)}</span>
                  <span className="text-ink">After</span>
                  <Meter share={t.trained} ours />
                  <Fig
                    id={t.receipt}
                    text={pct(t.trained)}
                    small
                    className="text-right font-medium"
                  />
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-quiet">
                  +{((t.trained - t.base) * 100).toFixed(1)} points on {t.metric}. {t.note}.
                </p>
              </Entry>
            ))}
          </Group>

          <Group
            id="speed"
            title="Training made faster"
            note={`Time for the same work on the same machine, ${ONE_REPEAT_MAIN ? "three repeats a side, or one where an entry says so" : "three repeats a side"}. Stock Halo is the full bar, ours is the blue one.`}
            wide={filter === "speed"}
            hidden={filter === "skills"}
          >
            {faster.map((t) => (
              <Entry
                key={t.track}
                track={t.track}
                commit={t.commit}
                family={t.family}
                run={official(t.layers)}
                receipt={t.layers[0]!.receipt!}
              >
                {t.layers
                  .filter((l) => l.status === "banked")
                  .map((layer) => (
                    <Faster key={layer.receipt} layer={layer} />
                  ))}
                <Earlier layers={t.layers.filter((l) => l.status === "earlier")} />
                <Newer layers={t.layers.filter((l) => l.status === "pilot")} />
              </Entry>
            ))}
          </Group>
        </div>
      </div>
    </section>
  );
}
