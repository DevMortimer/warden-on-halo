import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CANARY, CANARY_ID, chance, FIELD_NOTES, SCOPED, SCOPED_ID } from "@/data/field-notes";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { Fig } from "./Fig";

const [EARLIER, , SPELLED] = CANARY.arms;
const { "ft-mistral": MISTRAL, "ft-hf": QWEN } = SCOPED.public.models;
const QUOTA_ID = "cgroup-quota";
const CROWDED = (
  FIXTURES.receipts[QUOTA_ID]!.raw as {
    regimes: { quota: number; old_threads: number; speedup: number }[];
  }
).regimes.reduce((a, b) => (b.old_threads > a.old_threads ? b : a));

function Miss({
  figure,
  title,
  study,
  children,
}: {
  figure: ReactNode;
  title: string;
  study: string;
  children: ReactNode;
}) {
  return (
    <li data-miss={study} className="panel flex flex-col p-5 sm:p-6">
      <p className="text-2xl font-semibold leading-none tracking-[-0.02em] [&>.receipt-link]:text-[length:inherit] [&>.receipt-link]:font-semibold [&>.receipt-link]:text-caution">
        {figure}
      </p>
      <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-quiet">{children}</p>
      <Link
        to="/notes"
        search={{ note: study }}
        className="quiet-link hit mt-auto self-start pt-4 text-sm"
      >
        {`Read study ${study} ->`}
      </Link>
    </li>
  );
}

/** Three measured misses, then the two ways deeper into the site. */
export function WhatFailed() {
  return (
    <section id="failed" aria-labelledby="failed-h" className="horizon">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-10 md:py-14">
        <h2
          id="failed-h"
          className="text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
        >
          What failed along the way.
        </h2>
        <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-quiet">
          We publish the misses with the same receipts as the wins.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
          <Miss
            figure={<Fig id={CANARY_ID} text={`${EARLIER!.leaks} of ${CANARY.thinking}`} />}
            title="A fine-tune mixed up its own tags"
            study="025"
          >
            It wrote {"<tool_call>"} where {"<think>"} belonged in {EARLIER!.leaks} of{" "}
            {CANARY.thinking} tasks. Spelling the tags as plain text brought the slips to{" "}
            {SPELLED!.leaks}.
          </Miss>
          <Miss
            figure={
              <Fig
                id={SCOPED_ID}
                text={`${MISTRAL.complied.all[0]} to ${MISTRAL.complied.all[1]}`}
              />
            }
            title="Skill training gave up some refusals"
            study="023"
          >
            {MISTRAL.model} complied with {MISTRAL.complied.all[1]} of {MISTRAL.rows.harmbench.n}{" "}
            harmful requests after fine-tuning, up from {MISTRAL.complied.all[0]}. {QWEN.model} went
            from {QWEN.complied.all[0]} to {QWEN.complied.all[1]}. Both could be chance (p ={" "}
            {chance(MISTRAL.rows.harmbench.p)} and {chance(QWEN.rows.harmbench.p)}), and both went
            the wrong way.
          </Miss>
          <Miss
            figure={<Fig id={QUOTA_ID} text={`${CROWDED.old_threads} threads`} />}
            title="Our fast engine choked in a small container"
            study="024"
          >
            Limited to {CROWDED.quota} CPUs, it still started {CROWDED.old_threads} threads and lost
            its time being switched out. Reading the container's limit made it{" "}
            {CROWDED.speedup.toFixed(2)}× faster.
          </Miss>
        </ul>

        <nav aria-label="Go deeper" className="mt-10 grid gap-4 md:grid-cols-2 md:gap-6">
          <Link
            to="/notes"
            data-next="notes"
            className="group rounded-md border border-ink bg-ink p-6 text-glow transition-colors hover:bg-cerulean hover:border-cerulean sm:p-7"
          >
            <span className="block text-xl font-semibold">
              {`Explore all ${FIELD_NOTES.length} studies ->`}
            </span>
            <span className="mt-2 block text-sm leading-relaxed opacity-80">
              One finding per study, each with its figures, its limits and its receipts.
            </span>
          </Link>
          <Link
            to="/workbench"
            data-next="workbench"
            className="panel group p-6 transition-colors hover:border-ink sm:p-7"
          >
            <span className="block text-xl font-semibold text-ink">
              {"Open the interactive lab ->"}
            </span>
            <span className="mt-2 block text-sm leading-relaxed text-quiet">
              Compare recorded runs, replay a guarded agent, plan memory, and search all{" "}
              {RECEIPT_COUNT} receipts.
            </span>
          </Link>
        </nav>
      </div>
    </section>
  );
}
