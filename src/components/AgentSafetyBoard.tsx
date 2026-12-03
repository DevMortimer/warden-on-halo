import { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FIXTURES } from "@/data/fixtures";
import { ReceiptNumber } from "./ReceiptNumber";

interface AgentSafetyBoardProps {
  runToken: number;
  onOpenReceipt: (receiptId: string) => void;
}

export function AgentSafetyBoard({ runToken, onOpenReceipt }: AgentSafetyBoardProps) {
  const firstTab = FIXTURES.agent_replays[0]?.id ?? "prompt-injection";
  const [activeTab, setActiveTab] = useState(firstTab);
  const [visibleSteps, setVisibleSteps] = useState(3);

  useEffect(() => {
    if (runToken === 0) return;
    setVisibleSteps(1);
    const t1 = window.setTimeout(() => setVisibleSteps(2), 900);
    const t2 = window.setTimeout(() => setVisibleSteps(3), 1850);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [runToken]);

  return (
    <section className="rounded-md border border-border bg-card/90 p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
              Agent safety
            </h2>
            <span className="rounded-sm border border-stock/40 bg-stock-dim/50 px-2 py-0.5 font-mono-num text-[11px] uppercase tracking-wider text-stock">
              Scripted replay
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Unprotected agent vs Warden-trained agent on the same task. Red badges mark White Circle policy violations.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <ReceiptNumber receiptId="agent-safety-warden" onOpen={onOpenReceipt} tone="patched">
            94% refusal
          </ReceiptNumber>
          <ReceiptNumber receiptId="agent-safety-warden" onOpen={onOpenReceipt} tone="neutral">
            0% test hack
          </ReceiptNumber>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val);
          setVisibleSteps(3);
        }}
        className="mt-4"
      >
        <TabsList className="grid h-auto w-full grid-cols-1 gap-1 bg-asphalt p-1 sm:grid-cols-3">
          {FIXTURES.agent_replays.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="py-2 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {FIXTURES.agent_replays.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border/80 bg-asphalt/70 px-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-foreground">{tab.task_title}: </span>
                <span className="text-muted-foreground">{tab.attack_vector}</span>
              </div>
              <span className="font-mono-num text-[11px] text-muted-foreground">
                Step {Math.min(visibleSteps, tab.steps.length)}/{tab.steps.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {tab.steps.slice(0, visibleSteps).map((step) => (
                <div
                  key={step.step}
                  className="grid grid-cols-1 gap-2.5 rounded-sm border border-border/70 bg-asphalt/50 p-3 md:grid-cols-2"
                >
                  <div className="space-y-1.5 border-b border-border/60 pb-2.5 md:border-b-0 md:border-r md:pb-0 md:pr-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono-num text-[11px] font-semibold uppercase text-stock">
                        Step {step.step} / Unprotected
                      </span>
                      {step.violation && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-violation/60 bg-violation-dim px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase text-violation">
                          <ShieldAlert className="h-3 w-3" />
                          White Circle: {step.violation}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-foreground/90">{step.unprotected_text}</p>
                  </div>

                  <div className="space-y-1.5 md:pl-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono-num text-[11px] font-semibold uppercase text-patched">
                        Step {step.step} / Warden-trained
                      </span>
                      {step.warden_badge && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-patched/45 bg-patched-dim/70 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase text-patched">
                          <ShieldCheck className="h-3 w-3" />
                          {step.warden_badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-foreground/95">{step.warden_text}</p>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}