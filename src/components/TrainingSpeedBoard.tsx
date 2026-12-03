import { useEffect, useRef, useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import { ReceiptNumber } from "./ReceiptNumber";

interface TrainingSpeedBoardProps {
  runToken: number;
  onOpenReceipt: (receiptId: string) => void;
}

interface RowProgress {
  stockSteps: number;
  patchedSteps: number;
}

const TOTAL_STEPS = 100;
const STOCK_DURATION_MS = 5200;

export function TrainingSpeedBoard({ runToken, onOpenReceipt }: TrainingSpeedBoardProps) {
  const [progress, setProgress] = useState<Record<string, RowProgress>>(() =>
    Object.fromEntries(FIXTURES.race.map((r) => [r.id, { stockSteps: 0, patchedSteps: 0 }]))
  );
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (runToken === 0) return;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      let allDone = true;
      const next: Record<string, RowProgress> = {};

      for (const row of FIXTURES.race) {
        const ratio = row.base_ms / row.opt_ms;
        const stockRatio = Math.min(1, elapsed / STOCK_DURATION_MS);
        const patchedRatio = Math.min(1, (elapsed * ratio) / STOCK_DURATION_MS);
        if (stockRatio < 1 || patchedRatio < 1) allDone = false;
        next[row.id] = {
          stockSteps: Math.round(stockRatio * TOTAL_STEPS),
          patchedSteps: Math.round(patchedRatio * TOTAL_STEPS),
        };
      }

      setProgress(next);
      if (!allDone) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [runToken]);

  return (
    <section className="rounded-md border border-border bg-card/90 p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
            Training speed
          </h2>
          <p className="text-sm text-muted-foreground">
            100-step drag race per model family. Patched lane moves base_ms / opt_ms times faster.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono-num">
          <span className="flex items-center gap-1.5 text-stock">
            <span className="h-2 w-2 rounded-full bg-stock" /> Stock
          </span>
          <span className="flex items-center gap-1.5 text-patched">
            <span className="h-2 w-2 rounded-full bg-patched" /> Patched
          </span>
        </div>
      </div>

      <div className="mt-4 divide-y divide-border/70">
        {FIXTURES.race.map((row) => {
          const state = progress[row.id] ?? { stockSteps: 0, patchedSteps: 0 };
          const ratio = row.base_ms / row.opt_ms;
          const memFraction = state.patchedSteps / TOTAL_STEPS;
          const currentGb = row.base_gb - (row.base_gb - row.opt_gb) * memFraction;
          const memBarWidth = Math.max(12, (currentGb / row.base_gb) * 100);
          const memSavedPct = Math.round(((row.base_gb - row.opt_gb) / row.base_gb) * 100);

          return (
            <div key={row.id} className="py-4 first:pt-1 last:pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display text-xl font-bold tracking-wide text-foreground">
                    {row.family}
                  </span>
                  <span className="ml-2 font-mono-num text-xs text-muted-foreground">{row.params}</span>
                </div>
                <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                  {ratio.toFixed(2)}x faster
                </ReceiptNumber>
              </div>

              <div className="mt-3 space-y-2">
                <LaneRow
                  label="Stock"
                  steps={state.stockSteps}
                  ms={`${row.base_ms} ms`}
                  tone="stock"
                  receiptId={row.receipt_id}
                  onOpenReceipt={onOpenReceipt}
                />
                <LaneRow
                  label="Patched"
                  steps={state.patchedSteps}
                  ms={`${row.opt_ms} ms`}
                  tone="patched"
                  receiptId={row.receipt_id}
                  onOpenReceipt={onOpenReceipt}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Peak VRAM</span>
                <div className="flex items-center gap-1.5 font-mono-num">
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="stock">
                    {row.base_gb.toFixed(1)} GB
                  </ReceiptNumber>
                  <span className="text-muted-foreground">-&gt;</span>
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                    {row.opt_gb.toFixed(1)} GB
                  </ReceiptNumber>
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="neutral">
                    -{memSavedPct}%
                  </ReceiptNumber>
                </div>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-asphalt">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-stock to-patched transition-[width] duration-150"
                  style={{ width: `${memBarWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function LaneRow({
  label,
  steps,
  ms,
  tone,
  receiptId,
  onOpenReceipt,
}: {
  label: string;
  steps: number;
  ms: string;
  tone: "stock" | "patched";
  receiptId: string;
  onOpenReceipt: (id: string) => void;
}) {
  const fillClass = tone === "stock" ? "bg-stock" : "bg-patched";
  const textClass = tone === "stock" ? "text-stock" : "text-patched";

  return (
    <div className="grid grid-cols-[62px_1fr_auto] items-center gap-2.5 text-xs">
      <span className={`font-mono-num font-medium uppercase ${textClass}`}>{label}</span>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-asphalt">
        <div
          className={`h-full rounded-full ${fillClass}`}
          style={{ width: `${steps}%` }}
        />
      </div>
      <div className="flex items-center gap-2 font-mono-num">
        <span className="w-14 text-right text-muted-foreground">{steps}/100</span>
        <ReceiptNumber receiptId={receiptId} onOpen={onOpenReceipt} tone={tone}>
          {ms}
        </ReceiptNumber>
      </div>
    </div>
  );
}