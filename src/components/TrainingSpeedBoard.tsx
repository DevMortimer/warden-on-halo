import { useEffect, useRef, useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import { clock, withUnit } from "@/lib/fmt";
import { Fig } from "./Fig";
import { HwChip } from "./HwChip";

const STEPS = 100;
const STOCK_MS = 6000;

interface Props {
  runToken: number;
}

export function TrainingSpeedBoard({ runToken }: Props) {
  const [t, setT] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (runToken === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setT(STOCK_MS);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(now - t0, STOCK_MS);
      setT(elapsed);
      if (elapsed < STOCK_MS) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [runToken]);

  const finished = runToken > 0 && t >= STOCK_MS;

  return (
    <section
      id="speed"
      aria-labelledby="speed-h"
      data-state={runToken === 0 ? "idle" : finished ? "done" : "running"}
      className="rounded-md border border-border bg-card/90 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <h2
          id="speed-h"
          className="font-display text-3xl font-bold uppercase tracking-wide text-foreground"
        >
          Training speed
        </h2>
        <p className="flex gap-3 font-mono-num text-xs">
          <span className="text-stock">Stock Halo</span>
          <span className="text-patched">Patched Halo</span>
        </p>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        One training step, 7 model families. Measured on one RTX 3060 Ti, except Inkling 2 on an
        NVIDIA L4.
      </p>

      <ol className="mt-4 space-y-5">
        {FIXTURES.race.map((r) => {
          const ratio = r.base_ms / r.opt_ms;
          const lanes = [
            { kind: "stock", label: "Stock", p: Math.min(1, t / STOCK_MS), ms: r.base_ms },
            {
              kind: "patched",
              label: "Patched",
              p: Math.min(1, (t * ratio) / STOCK_MS),
              ms: r.opt_ms,
            },
          ] as const;
          return (
            <li
              key={r.id}
              data-row={r.id}
              className="space-y-2 border-b border-dashed border-border/60 pb-5 last:border-0"
            >
              <div className="flex flex-wrap items-center gap-2">
                <b className="font-display text-xl uppercase tracking-wide">{r.family}</b>
                <span className="text-xs text-muted-foreground">{r.what}</span>
                <HwChip hw={r.hw} />
              </div>
              {lanes.map((lane) => (
                <div
                  key={lane.kind}
                  className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-xs"
                >
                  <span className={lane.kind === "stock" ? "text-stock" : "text-patched"}>
                    {lane.label}
                  </span>
                  <span
                    className="h-1.5 overflow-hidden rounded-full bg-secondary"
                    aria-hidden="true"
                  >
                    <span
                      className={`block h-full ${lane.kind === "stock" ? "bg-stock" : "bg-patched"}`}
                      style={{ width: `${lane.p * 100}%` }}
                    />
                  </span>
                  <span className="font-mono-num text-muted-foreground">
                    {Math.floor(lane.p * STEPS)}/{STEPS} {clock(lane.p * STEPS * lane.ms)}
                  </span>
                </div>
              ))}
              <div
                className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-xs"
                aria-label={`Memory ${withUnit(r.base_mem, r.unit)} stock, ${withUnit(r.opt_mem, r.unit)} patched`}
              >
                <span className="text-muted-foreground">Memory</span>
                <span className="flex flex-col gap-0.5" aria-hidden="true">
                  <span className="h-1 rounded-full bg-stock/70" style={{ width: "100%" }} />
                  <span
                    className="h-1 rounded-full bg-patched/80"
                    style={{ width: `${(r.opt_mem / r.base_mem) * 100}%` }}
                  />
                </span>
                <span className="font-mono-num text-muted-foreground">
                  {withUnit(r.base_mem, r.unit)} to {withUnit(r.opt_mem, r.unit)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Fig id={r.speed} tone="good" /> faster
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Fig id={r.mem} tone="good" /> less memory
                </span>
                {r.extras.map(([id, label]) => (
                  <span key={id} className="inline-flex items-center gap-1.5">
                    <Fig id={id} small tone="stock" /> {label}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {finished ? (
          <>
            Patched Halo finished first in all 7 families. Full stacked patches beat both Stock and
            Single Patch on <Fig id="stacked-all-7" small tone="good" /> workloads.
          </>
        ) : (
          "Each row replays at its own pace so stock always takes 6 seconds. Clocks show measured time."
        )}
      </p>
    </section>
  );
}
