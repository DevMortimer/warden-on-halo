import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CompareViewer } from "@/components/CompareViewer";
import { Ledger } from "@/components/Ledger";
import { Planner } from "@/components/Planner";
import { Playground } from "@/components/Playground";
import { RECEIPT_COUNT } from "@/data/fixtures";
import { FAMILIES } from "@/lib/planner";

const TITLE = "Open Workbench - Field Notes on Halo";
const DESCRIPTION =
  "Compare recorded base and trained runs, plan memory and Halo recipes for seven model families, and inspect every verified receipt.";

export const Route = createFileRoute("/workbench")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: WorkbenchPage,
});

const SECTIONS = [
  ["explorer", "Explorer"],
  ["planner", "Planner"],
  ["runs", "Runs"],
  ["receipts", "Receipts"],
] as const;

function Section({
  id,
  no,
  title,
  lede,
  children,
}: {
  id: string;
  no: string;
  title: string;
  lede: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="horizon scroll-mt-4">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-10 md:py-28">
        <p className="label-mono">{no}</p>
        <h2
          id={`${id}-h`}
          className="mt-3 text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-tight tracking-[-0.02em] text-ink"
        >
          {title}
        </h2>
        <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-quiet">{lede}</p>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function WorkbenchPage() {
  return (
    <div className="min-h-screen">
      <div className="sky">
        <header className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-6 sm:px-10">
          <Link to="/" className="py-1 font-mono text-xs text-ink hover:text-cerulean">
            {"<- Field Notes"}
          </Link>
          <nav aria-label="Workbench sections" className="flex gap-5 font-mono text-xs text-ink">
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="py-1 hover:text-cerulean">
                {label}
              </a>
            ))}
          </nav>
        </header>
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-16 sm:px-10 sm:pt-24">
          <p className="label-mono">FIELD NOTES ON HALO / OPEN WORKBENCH</p>
          <h1 className="mt-4 text-[clamp(2.25rem,4.4vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-ink">
            Open Workbench
          </h1>
          <p className="mt-5 max-w-[58ch] text-lg leading-[1.6] text-quiet">
            The tools behind the notes, for Halo engineers. Everything runs in your browser from
            recorded runs. Nothing leaves the page unless you send it.
          </p>
        </div>
      </div>

      <main>
        <Section
          id="explorer"
          no="01"
          title="Side-by-Side Task Explorer"
          lede="Pick a recorded task and read the base and trained runs next to each other, with the verifier's findings in plain words."
        >
          <Playground />
        </Section>

        <Section
          id="planner"
          no="02"
          title={`${FAMILIES.length}-Family Memory & Recipe Planner`}
          lede={
            <>
              Pick a model, a card and a sequence length. All {FAMILIES.length} Halo model families
              are prefilled, so the planner sizes the activations checkpointing keeps and writes a
              recipe in the shape of the Halo examples. It is a size estimate for activations only,
              not a promise that a whole run fits.
            </>
          }
        >
          <Planner />
        </Section>

        <Section
          id="runs"
          no="03"
          title="Run Comparison Inspector"
          lede={
            <>
              Read a <code className="font-mono text-[13px]">result.json</code> from Halo's
              reference <code className="font-mono text-[13px]">compare.py</code>: rates per point,
              the noise band, the loss check, peak VRAM and repeats. Four recorded results are
              preloaded, including one that missed a loss check.
            </>
          }
        >
          <CompareViewer />
        </Section>

        <Section
          id="receipts"
          no="04"
          title="Receipts Ledger"
          lede={`${RECEIPT_COUNT} receipts. Each names the hardware, the baseline, the accuracy check, the command and the raw JSON it came from, with the SHA-256 of its source file.`}
        >
          <Ledger />
        </Section>
      </main>

      <footer className="horizon">
        <p className="mx-auto max-w-6xl px-5 py-12 text-[13px] text-quiet sm:px-10">
          <Link to="/" className="quiet-link">
            Field Notes on Halo
          </Link>{" "}
          by Ryan Joshua Z. Gapac. Built on whitecircle/halo (v1.3.0). No tracking, no sign-in.
        </p>
      </footer>
    </div>
  );
}
