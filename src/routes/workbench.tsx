import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CompareViewer } from "@/components/CompareViewer";
import { FamilyInspector } from "@/components/FamilyInspector";
import { Ledger } from "@/components/Ledger";
import { Planner } from "@/components/Planner";
import { Playground } from "@/components/Playground";
import { PolicyGuard } from "@/components/PolicyGuard";
import { ReplayInspector } from "@/components/ReplayInspector";
import { Seg } from "@/components/Seg";
import { SiteBar } from "@/components/SiteBar";
import { SiteFooter } from "@/components/SiteFooter";
import { StockVsOurs } from "@/components/StockVsOurs";
import { TraceScrubber } from "@/components/TraceScrubber";
import { RECEIPT_COUNT } from "@/data/fixtures";
import { FAMILIES } from "@/lib/planner";

const TITLE = "Interactive Lab - Field Notes on Halo";
const DESCRIPTION =
  "Compare recorded base and trained runs, replay a guarded agent, plan memory and Halo recipes for seven model families, and inspect every verified receipt.";

export const Route = createFileRoute("/workbench")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: LabPage,
});

const TOOLS = [
  { value: "explorer", text: "Task explorer" },
  { value: "replay", text: "Replays and traces" },
  { value: "guard", text: "Guard and families" },
  { value: "runs", text: "Speed runs" },
  { value: "planner", text: "Memory planner" },
  { value: "receipts", text: `${RECEIPT_COUNT} receipts` },
] as const;

type Tool = (typeof TOOLS)[number]["value"];

/** Anchors inside a tool, each mapped to the tool that holds it. */
const HOME: Record<string, Tool> = {
  trace: "replay",
  "tamper-probe": "replay",
  "tamper-causal": "replay",
  "tamper-backtrack": "replay",
  families: "guard",
  results: "runs",
};

const toolOf = (hash: string): Tool | undefined => {
  const id = hash.replace(/^#/, "");
  return TOOLS.find((t) => t.value === id)?.value ?? HOME[id];
};

function Section({
  id,
  title,
  lede,
  children,
}: {
  id: string;
  title: string;
  lede: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`}>
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-10 md:py-16">
        <h2
          id={`${id}-h`}
          className="text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-tight tracking-[-0.02em] text-ink"
        >
          {title}
        </h2>
        <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-quiet">{lede}</p>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function LabPage() {
  const navigate = useNavigate({ from: "/workbench" });
  const [tool, setTool] = useState<Tool>("explorer");

  // The tool lives in the hash, so a link opens the lab on the right tool and at the right anchor.
  const [anchor, setAnchor] = useState<string>();
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      const wanted = toolOf(id);
      if (!wanted) return;
      setTool(wanted);
      setAnchor(id);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // The anchor exists only once its tool has rendered, so the jump waits for that commit.
  useEffect(() => {
    if (anchor)
      document.getElementById(anchor)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [anchor, tool]);

  // A picked tool renders under the tabs, so the page must not jump to its anchor.
  const pick = (next: Tool) => {
    setAnchor(undefined);
    setTool(next);
    navigate({ hash: next, replace: true, resetScroll: false, hashScrollIntoView: false });
  };

  return (
    <div className="min-h-screen">
      <SiteBar />
      <div className="sky pt-[var(--bar)]">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-10 sm:px-10 md:pt-14">
          <h1 className="text-[clamp(2rem,3.8vw,3rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
            Interactive Lab
          </h1>
          <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.6] text-quiet">
            The tools behind the results. Everything runs in your browser from recorded runs.
            Nothing leaves the page unless you send it.
          </p>
          <div className="mt-8" data-tool-tabs>
            <Seg pill label="Lab tool" options={[...TOOLS]} value={tool} onPick={pick} />
          </div>
        </div>
      </div>

      <main id="main" data-tool-panel={tool} className="[&>section:first-child]:border-t-0">
        {tool === "explorer" && (
          <Section
            id="explorer"
            title="Side-by-Side Task Explorer"
            lede="Pick a recorded task and read the base and trained runs next to each other, with the checker's findings in plain words."
          >
            <Playground />
          </Section>
        )}

        {tool === "replay" && (
          <>
            <ReplayInspector />
            <TraceScrubber />
          </>
        )}

        {tool === "guard" && (
          <>
            <PolicyGuard />
            <FamilyInspector />
          </>
        )}

        {tool === "runs" && (
          <>
            <StockVsOurs />
            <div className="horizon">
              <Section
                id="runs"
                title="Run Comparison Inspector"
                lede={
                  <>
                    Read a <code className="font-mono text-[13px]">result.json</code> from Halo's
                    reference <code className="font-mono text-[13px]">compare.py</code>: rates per
                    point, the noise band, the loss check, peak VRAM and repeats. Four recorded
                    results are preloaded, including one that missed a loss check.
                  </>
                }
              >
                <CompareViewer />
              </Section>
            </div>
          </>
        )}

        {tool === "planner" && (
          <Section
            id="planner"
            title={`${FAMILIES.length}-Family Memory & Recipe Planner`}
            lede={
              <>
                Pick a model, a card and a sequence length. All {FAMILIES.length} Halo model
                families are prefilled, so the planner sizes the activations checkpointing keeps and
                writes a recipe in the shape of the Halo examples. It is a size estimate for
                activations only, not a promise that a whole run fits.
              </>
            }
          >
            <Planner />
          </Section>
        )}

        {tool === "receipts" && (
          <Section
            id="receipts"
            title="Receipts Ledger"
            lede={`${RECEIPT_COUNT} receipts. Each names the hardware, the baseline, the accuracy check, the command and the raw JSON it came from, with the SHA-256 of its source file.`}
          >
            <Ledger />
          </Section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
