import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AgentSafetyBoard } from "@/components/AgentSafetyBoard";
import { CloudResultsSection } from "@/components/CloudResultsSection";
import { LedgerSection, PlatformsSection } from "@/components/LedgerAndPlatforms";
import { Playground } from "@/components/Playground";
import { ReceiptProvider } from "@/components/ReceiptProvider";
import { ToolsSection } from "@/components/ToolsSection";
import { TrainingSpeedBoard } from "@/components/TrainingSpeedBoard";
import { Writeup } from "@/components/Writeup";

const HEADLINE =
  "Train the same model faster in far less memory, and train coding agents that refuse prompt injections without hacking tests";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Warden on Halo" },
      { name: "description", content: HEADLINE },
      { property: "og:title", content: "Warden on Halo" },
      { property: "og:description", content: HEADLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WardenOnHaloPage,
});

type LampStage = "idle" | "stage1" | "stage2" | "go";

const NAV = [
  ["#playground", "Base vs trained"],
  ["#tools", "Tools"],
  ["#cloud-h", "Cloud results"],
  ["#ledger-h", "Receipts"],
  ["#platforms", "Platforms"],
] as const;

function WardenOnHaloPage() {
  const [runToken, setRunToken] = useState(0);
  const [lampStage, setLampStage] = useState<LampStage>("idle");
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    };
  }, []);

  const handleRunSideBySide = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    setLampStage("stage1");
    timersRef.current = [
      window.setTimeout(() => setLampStage("stage2"), 220),
      window.setTimeout(() => {
        setLampStage("go");
        setRunToken((n) => n + 1);
      }, 460),
    ];
  };

  return (
    <ReceiptProvider>
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border/80 bg-asphalt/85 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-patched" />
              <span className="font-display text-2xl font-extrabold uppercase tracking-wider text-foreground">
                Warden on Halo
              </span>
            </div>
            <nav
              aria-label="Sections"
              className="flex flex-wrap gap-x-4 gap-y-1 font-mono-num text-xs text-muted-foreground"
            >
              {NAV.map(([href, label]) => (
                <a key={href} href={href} className="hover:text-patched">
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-14 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <section className="flex flex-col items-start gap-6 py-2 sm:py-6">
            <p className="font-mono-num text-xs text-muted-foreground">
              Halo competition entry, Lovable track. Team lead: @DevMortimer. Built on{" "}
              <a
                href="https://github.com/whitecircle/halo"
                className="underline decoration-patched/60 underline-offset-2 hover:text-patched"
              >
                whitecircle/halo
              </a>
              .
            </p>
            <h1 className="max-w-4xl font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-6xl">
              {HEADLINE}
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                id="run"
                onClick={handleRunSideBySide}
                className="launch-glow inline-flex items-center gap-4 rounded-md bg-patched px-6 py-4 font-display text-2xl font-extrabold uppercase tracking-wider text-primary-foreground transition-transform active:scale-[0.98]"
              >
                <StartTreeLights stage={lampStage} />
                <span>{runToken === 0 ? "Run Side-by-Side" : "Run again"}</span>
              </button>
              <p className="text-sm text-muted-foreground">
                No sign-in. Replays recorded runs. Tap any number for its receipt.
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Platforms used: Lovable, White Circle, Modal, Baseten, Nebius Token Factory,
              OpenRouter, Firecrawl, Hugging Face.{" "}
              <a
                href="#platforms"
                className="underline decoration-patched/60 underline-offset-2 hover:text-patched"
              >
                What each did
              </a>
              .
            </p>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <TrainingSpeedBoard runToken={runToken} />
            <AgentSafetyBoard runToken={runToken} />
          </div>

          <div className="strip-divider pt-10">
            <Playground />
          </div>
          <div className="strip-divider pt-10">
            <ToolsSection />
          </div>
          <div className="strip-divider pt-10">
            <CloudResultsSection />
          </div>
          <div className="strip-divider pt-10">
            <LedgerSection />
          </div>
          <div className="strip-divider pt-10">
            <PlatformsSection />
          </div>
          <div className="strip-divider pt-10">
            <Writeup />
          </div>
        </main>

        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-muted-foreground sm:px-6">
          No tracking, no sign-in. Built on Halo 1.3.0.
        </footer>
      </div>
    </ReceiptProvider>
  );
}

function StartTreeLights({ stage }: { stage: LampStage }) {
  const topLit = stage === "stage1" || stage === "stage2" || stage === "go";
  const midLit = stage === "stage2" || stage === "go";
  const botLit = stage === "go" || stage === "idle";
  const lamp = (lit: boolean, color: "stock" | "patched") => {
    const on = color === "stock" ? "bg-stock opacity-100" : "bg-patched opacity-100";
    const off = color === "stock" ? "bg-stock/25 opacity-40" : "bg-patched/25 opacity-40";
    return `h-2 w-2 rounded-full transition-opacity ${lit ? on : off}`;
  };

  return (
    <span
      aria-hidden="true"
      className="flex flex-col items-center gap-1 rounded-sm bg-asphalt px-1.5 py-1.5"
    >
      <span className={lamp(topLit, "stock")} />
      <span className={lamp(midLit, "stock")} />
      <span className={lamp(botLit, "patched")} />
    </span>
  );
}
