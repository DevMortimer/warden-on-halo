import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FIXTURES } from "@/data/fixtures";
import { TrainingSpeedBoard } from "@/components/TrainingSpeedBoard";
import { AgentSafetyBoard } from "@/components/AgentSafetyBoard";
import { CloudResultsSection } from "@/components/CloudResultsSection";
import { HastegaAndOsmose } from "@/components/HastegaAndOsmose";
import { LedgerAndPlatforms } from "@/components/LedgerAndPlatforms";
import { WriteupAndRecipe } from "@/components/WriteupAndRecipe";
import { ReceiptDrawer } from "@/components/ReceiptDrawer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Warden on Halo" },
      {
        name: "description",
        content:
          "Train the same model faster in far less memory, and train coding agents that refuse prompt injections without hacking tests.",
      },
      { property: "og:title", content: "Warden on Halo" },
      {
        property: "og:description",
        content:
          "Train the same model faster in far less memory, and train coding agents that refuse prompt injections without hacking tests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WardenOnHaloPage,
});

type LampStage = "idle" | "stage1" | "stage2" | "go";

function WardenOnHaloPage() {
  const [runToken, setRunToken] = useState(0);
  const [lampStage, setLampStage] = useState<LampStage>("idle");
  const [activeReceiptId, setActiveReceiptId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    };
  }, []);

  const handleRunSideBySide = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];

    setLampStage("stage1");
    const t1 = window.setTimeout(() => setLampStage("stage2"), 220);
    const t2 = window.setTimeout(() => {
      setLampStage("go");
      setRunToken((n) => n + 1);
    }, 460);
    timersRef.current = [t1, t2];
  };

  const activeReceipt = activeReceiptId ? (FIXTURES.receipts[activeReceiptId] ?? null) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/80 bg-asphalt/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-patched" />
            <span className="font-display text-2xl font-extrabold uppercase tracking-wider text-foreground">
              Warden on Halo
            </span>
          </div>
          <span className="font-mono-num text-xs text-muted-foreground">
            Click any number for its receipt
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <section className="flex flex-col items-start gap-7 py-2 sm:py-6">
          <h1 className="max-w-4xl font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-6xl">
            Train the same model faster in far less memory, and train coding agents that refuse prompt injections without hacking tests
          </h1>

          <button
            type="button"
            onClick={handleRunSideBySide}
            className="launch-glow inline-flex items-center gap-4 rounded-md bg-patched px-6 py-4 font-display text-2xl font-extrabold uppercase tracking-wider text-primary-foreground transition-transform active:scale-[0.98]"
          >
            <StartTreeLights stage={lampStage} />
            <span>Run Side-by-Side</span>
          </button>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <TrainingSpeedBoard runToken={runToken} onOpenReceipt={setActiveReceiptId} />
          <AgentSafetyBoard runToken={runToken} onOpenReceipt={setActiveReceiptId} />
        </div>

        <div className="strip-divider pt-10">
          <CloudResultsSection onOpenReceipt={setActiveReceiptId} />
        </div>

        <div className="strip-divider pt-10">
          <HastegaAndOsmose onOpenReceipt={setActiveReceiptId} />
        </div>

        <div className="strip-divider pt-10">
          <LedgerAndPlatforms onOpenReceipt={setActiveReceiptId} />
        </div>

        <div className="strip-divider pt-10">
          <WriteupAndRecipe />
        </div>
      </main>

      <ReceiptDrawer receipt={activeReceipt} onClose={() => setActiveReceiptId(null)} />
    </div>
  );
}

function StartTreeLights({ stage }: { stage: LampStage }) {
  const topLit = stage === "stage1" || stage === "stage2" || stage === "go";
  const midLit = stage === "stage2" || stage === "go";
  const botLit = stage === "go" || stage === "idle";

  return (
    <span
      aria-hidden="true"
      className="flex flex-col items-center gap-1 rounded-sm bg-asphalt px-1.5 py-1.5"
    >
      <span className={`h-2 w-2 rounded-full transition-opacity ${topLit ? "bg-stock opacity-100" : "bg-stock/25 opacity-40"}`} />
      <span className={`h-2 w-2 rounded-full transition-opacity ${midLit ? "bg-stock opacity-100" : "bg-stock/25 opacity-40"}`} />
      <span className={`h-2 w-2 rounded-full transition-opacity ${botLit ? "bg-patched opacity-100" : "bg-patched/25 opacity-40"}`} />
    </span>
  );
}
