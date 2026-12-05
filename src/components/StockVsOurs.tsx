import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MATCHUPS, type Aside, type Lane, type Matchup } from "@/data/stock-vs-ours";
import { bundledSource } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { ActionButton } from "./ActionButton";
import { Fig } from "./Fig";
import { VerifyButton } from "./Sha256Check";

/** Ours crosses in a flash and stock crawls. The resting bars are the measurement; the pace is not to scale. */
const OURS_MS = 520;
const STOCK_MS = 2600;
const STOPPED_MS = 900;
const STAGGER_MS = 320;

function Track({ lane, ours, delay }: { lane: Lane; ours: boolean; delay: number }) {
  const ms = ours ? OURS_MS : lane.stop ? STOPPED_MS : STOCK_MS;
  const pace = {
    "--race-ms": `${ms}ms`,
    "--race-delay": `${delay}ms`,
    "--race-ease": ours ? "var(--ease-drift)" : "linear",
  } as CSSProperties;
  return (
    <div className="relative mt-1.5 flex h-4 items-center" style={pace} aria-hidden="true">
      <span className="absolute inset-x-0 top-1/2 h-px bg-hairline" />
      <span className="absolute right-0 top-0 h-full w-px bg-rule" />
      <span
        className={cn(
          "race-bar relative block min-w-1.5 rounded-full",
          ours ? "h-1.5 bg-cerulean" : "h-0.5 bg-quiet",
        )}
        style={{ width: `${lane.share * 100}%` }}
      />
      {lane.stop && (
        <span className="race-mark relative ml-1 whitespace-nowrap border-l border-caution pl-2 font-mono text-[10px] uppercase leading-4 tracking-[0.06em] text-caution">
          {lane.stop}
        </span>
      )}
    </div>
  );
}

function LaneRow({
  lane,
  ours = false,
  run,
  delay,
  children,
}: {
  lane: Lane;
  ours?: boolean;
  run: number;
  delay: number;
  children: ReactNode;
}) {
  return (
    <div data-lane={ours ? "ours" : "stock"}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="label-mono text-[11px]">{lane.name}</span>
        {children}
      </div>
      {/* A new key remounts the track alone, so a replay restarts its bars and keeps a row's verdict. */}
      <Track key={run} lane={lane} ours={ours} delay={delay} />
      {lane.stop && <span className="sr-only">{lane.stop}</span>}
    </div>
  );
}

function Asides({ label, items }: { label: string | undefined; items: Aside[] }) {
  if (items.length === 0) return null;
  return (
    <>
      {label && <p className="label-mono mt-4 text-[11px]">{label}</p>}
      <ul className={cn("space-y-1", label ? "mt-1.5" : "mt-2")} aria-label={label}>
        {items.map((a) => (
          <li key={a.receipt}>
            <Fig id={a.receipt} text={a.text} small />
          </li>
        ))}
      </ul>
    </>
  );
}

function MatchupRow({ row, index, run }: { row: Matchup; index: number; run: number }) {
  const delay = index * STAGGER_MS;
  return (
    <li
      data-matchup={row.id}
      className="grid gap-x-14 gap-y-5 py-7 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.25fr)]"
    >
      <div>
        <h3 className="max-w-[26ch] text-[19px] font-medium leading-[1.3] tracking-[-0.01em] text-balance text-ink">
          {row.title}
        </h3>
        <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-quiet">{row.note}</p>
        <Asides label={row.alsoLabel} items={row.also} />
        {row.checks && (
          <div data-checks>
            <Asides {...row.checks} />
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="space-y-3">
          <LaneRow lane={row.stock} run={run} delay={delay}>
            <span className="font-mono-num text-sm text-quiet">{row.stock.value}</span>
          </LaneRow>
          <LaneRow lane={row.ours} ours run={run} delay={delay}>
            <Fig id={row.receipt} text={row.ours.value} className="text-[17px] sm:text-lg" />
          </LaneRow>
        </div>
        <p className="mt-3 font-mono text-[11px] leading-snug text-quiet">{row.scale}</p>
        <VerifyButton file={bundledSource(row.receipt)} named />
      </div>
    </li>
  );
}

/** Four recorded comparisons on the first scroll. They play once when they come into view, and again on request. */
export function StockVsOurs() {
  // 0 is the resting page: full bars and no animation, which is also what a reader without script sees.
  const [run, setRun] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!list.current || !("IntersectionObserver" in window)) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setRun((n) => n || 1);
        seen.disconnect();
      },
      { threshold: 0.25 },
    );
    seen.observe(list.current);
    return () => seen.disconnect();
  }, []);

  return (
    <section id="results" aria-labelledby="results-h" className="horizon">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-10 md:pb-28 md:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <p className="label-mono">STOCK VS OURS / FOUR RECORDED RUNS</p>
            <h2
              id="results-h"
              className="mt-4 text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
            >
              Watch stock lose.
            </h2>
            <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-ink">
              Each run against its stock baseline. Hash any raw result file in your own browser.
            </p>
          </div>
          <ActionButton onClick={() => setRun((n) => n + 1)}>Replay comparison</ActionButton>
        </div>

        <ol
          ref={list}
          data-live={run > 0 ? "" : undefined}
          className="mt-8 divide-y divide-hairline border-y border-hairline"
        >
          {MATCHUPS.map((row, index) => (
            <MatchupRow key={row.id} row={row} index={index} run={run} />
          ))}
        </ol>
      </div>
    </section>
  );
}
