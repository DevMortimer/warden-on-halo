import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { FIELD_NOTES } from "@/data/field-notes";
import { Fig } from "./Fig";

const r = FIXTURES.receipts;
const H200 = r["opt-hf-gpu"]!.raw as { verdict: { gain: number }; points: { speedup: number }[] };
const QUOTA = r["cgroup-quota"]!.raw as { quota: { high: number }; regimes: { quota: number; speedup: number }[] };
const TIGHTEST = QUOTA.regimes.find((g) => g.speedup === QUOTA.quota.high)!;
const LIFT = FIXTURES.trained_tracks.reduce((a, b) => (b.trained - b.base > a.trained - a.base ? b : a));
const ENTRIES = FIXTURES.opt_tracks.length + FIXTURES.trained_tracks.length;
const x2 = (v: number) => `${v.toFixed(2)}×`;

const JUMPS = [
  { href: "#film", text: "Watch the film" },
  { href: "#entries", text: `All ${ENTRIES} entries` },
  { href: "#replay", text: "Replay a judge run" },
  { href: "#notes", text: `${FIELD_NOTES.length} field notes` },
];

function Score({ value, label, detail }: { value: ReactNode; label: string; detail?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end border-t border-rule pt-3">
      <dt className="mt-2 text-[13px] leading-snug text-quiet">
        {label}
        {detail && <span className="block">{detail}</span>}
      </dt>
      <dd className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums [&>.receipt-link]:text-[length:inherit] [&>.receipt-link]:font-semibold">
        {value}
      </dd>
    </div>
  );
}

/** The portfolio at a glance: every figure opens its receipt. */
export function Scorecard() {
  return (
    <div className="mt-10" data-tool="scorecard">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
        <Score
          value={<a href="#entries" className="hover:text-cerulean">{ENTRIES}</a>}
          label={`tracks entered: ${FIXTURES.opt_tracks.length} speed, ${FIXTURES.trained_tracks.length} fine-tuning`}
        />
        <Score
          value={<Fig id="modal-wave6-opt-hf-cpu16" />}
          label="Qwen3 data prep, 16 cloud CPUs"
          detail={
            <>
              <Fig id="cgroup-quota" small text={`+${((QUOTA.quota.high - 1) * 100).toFixed(1)}%`} /> more in a{" "}
              {TIGHTEST.quota}-CPU container
            </>
          }
        />
        <Score
          value={<Fig id="opt-hf-gpu" text={x2(H200.verdict.gain)} />}
          label="H200 training step, full recompute"
          detail={`${x2(Math.max(...H200.points.map((p) => p.speedup)))} at its best point`}
        />
        <Score
          value={FIXTURES.trained_tracks.length}
          label="fine-tuned models, each up on its task"
          detail={
            <>
              up to <Fig id={LIFT.receipt} small text={`+${((LIFT.trained - LIFT.base) * 100).toFixed(1)} points`} />
            </>
          }
        />
        <Score
          value={
            <Link to="/workbench" className="hover:text-cerulean">
              {RECEIPT_COUNT}
            </Link>
          }
          label="receipts, each with its source's SHA-256"
        />
      </dl>
      <nav aria-label="Jump to" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs">
        {JUMPS.map((j) => (
          <a
            key={j.href}
            href={j.href}
            className="py-1 text-ink underline decoration-rule underline-offset-4 hover:text-cerulean"
          >
            {j.text}
          </a>
        ))}
      </nav>
    </div>
  );
}
