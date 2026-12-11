import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { Fig } from "./Fig";

const SKILLS = FIXTURES.trained_tracks;
const SPEED = FIXTURES.opt_tracks;
const LIFT = SKILLS.reduce((a, b) => (b.trained - b.base > a.trained - a.base ? b : a));
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const x = (id: string) => `${Number.parseFloat(FIXTURES.receipts[id]!.figure).toFixed(1)}×`;

function Stat({ value, label, detail }: { value: ReactNode; label: string; detail: ReactNode }) {
  return (
    <div className="panel flex min-w-0 flex-col-reverse justify-end p-4 sm:p-5">
      <dt className="mt-2.5 text-[13px] leading-snug text-quiet">
        <span className="text-ink">{label}</span>
        <span className="mt-1 block">{detail}</span>
      </dt>
      <dd className="whitespace-nowrap text-[clamp(1.5rem,2vw,1.875rem)] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums [&_.receipt-link]:text-[length:inherit] [&_.receipt-link]:leading-none [&_.receipt-link]:font-semibold [&_a]:hover:text-cerulean">
        {value}
      </dd>
    </div>
  );
}

/** Four numbers that carry the whole entry. Each opens its proof. */
export function Scorecard() {
  return (
    <dl className="grid h-full grid-cols-2 gap-3 sm:gap-4 lg:gap-6" data-tool="scorecard">
      <Stat
        value={
          <a href="#entries" className="hit font-mono">
            {SKILLS.length + SPEED.length} / {SKILLS.length + SPEED.length}
          </a>
        }
        label="official Halo tracks entered"
        detail={`${SKILLS.length} skills taught, ${SPEED.length} speed tracks`}
      />
      <Stat
        value={<Fig id="hast-v11" text={x("hast-v11")} />}
        label="faster data preparation"
        detail={
          <>
            Qwen3 4B on a 12-thread desktop. <Fig id="opt-hf-cpu" small text={x("opt-hf-cpu")} /> in
            the official 16-CPU cloud run
          </>
        }
      />
      <Stat
        value={
          <Fig id={LIFT.receipt} text={`+${((LIFT.trained - LIFT.base) * 100).toFixed(1)} pts`} />
        }
        label="biggest gain on unseen tasks"
        detail={`${LIFT.family}: ${pct(LIFT.base)} to ${pct(LIFT.trained)} fully correct`}
      />
      <Stat
        value={
          <Link to="/workbench" hash="receipts" className="hit font-mono">
            {RECEIPT_COUNT}
          </Link>
        }
        label="receipts with a SHA-256"
        detail={`${Object.keys(FIXTURES.artifacts).length} raw result files can be hashed on this site`}
      />
    </dl>
  );
}
