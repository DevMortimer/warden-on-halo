import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FIXTURES, HW_CHIP, type Receipt } from "@/data/fixtures";

interface ReceiptDrawerProps {
  receipt: Receipt | null;
  onClose: () => void;
}

export function ReceiptDrawer({ receipt, onClose }: ReceiptDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);

  const handleCopy = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.command);
      setCopied(true);
      toast.success("Reproduce command copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy command");
    }
  };

  return (
    <Sheet
      open={Boolean(receipt)}
      onOpenChange={(open) => {
        if (!open) {
          setJsonOpen(false);
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        className="w-full max-w-md border-l-0 bg-transparent p-3 sm:max-w-lg sm:p-5 [&>button]:hidden"
      >
        {receipt && (
          <div className="thermal-slip relative flex h-full flex-col overflow-hidden rounded-sm border border-paper-border">
            <div className="flex items-start justify-between border-b border-dashed border-paper-border px-5 pb-3 pt-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-paper-muted">
                  WARDEN ON HALO / RECEIPT SLIP
                </p>
                <SheetTitle className="mt-1 font-mono text-base font-semibold text-paper-ink">
                  {receipt.id}
                </SheetTitle>
                <SheetDescription className="mt-0.5 text-xs text-paper-muted">
                  Source file sha256 checked against the recorded run
                </SheetDescription>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt"
                className="rounded-sm border border-paper-border p-1.5 text-paper-ink transition-colors hover:bg-paper-ink hover:text-paper"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed">
              <div className="border-b border-dashed border-paper-border pb-3">
                <div className="text-[10px] uppercase tracking-widest text-paper-muted">Figure</div>
                <div className="mt-1 text-lg font-semibold text-paper-ink">{receipt.figure}</div>
              </div>

              <ReceiptRow label="Claim" value={receipt.claim} />
              <ReceiptRow label="In plain words" value={receipt.plain} />
              <ReceiptRow
                label="Measured on"
                value={`${HW_CHIP[receipt.hw] ?? receipt.hw}: ${FIXTURES.hardware[receipt.hw] ?? ""}`}
              />

              <div className="grid grid-cols-1 gap-3 border-y border-dashed border-paper-border py-3 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-paper-muted">
                    Stock
                  </div>
                  <div className="mt-0.5 font-medium text-paper-ink">{receipt.stock}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-paper-muted">
                    Patched
                  </div>
                  <div className="mt-0.5 font-semibold text-paper-ink">{receipt.patched}</div>
                </div>
              </div>

              <ReceiptRow label="Compared against" value={receipt.baseline} />
              <ReceiptRow label="Accuracy check" value={receipt.check} />
              {receipt.caveat && <ReceiptRow label="Read this too" value={receipt.caveat} />}

              <div className="border-t border-dashed border-paper-border pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-paper-muted">
                    Reproduce command
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-sm border border-paper-ink/30 px-2 py-0.5 text-[11px] font-medium text-paper-ink transition-colors hover:bg-paper-ink hover:text-paper"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-sm border border-paper-border bg-paper-ink/5 p-2.5 text-[11px] text-paper-ink">
                  {receipt.command}
                </pre>
                {receipt.command_note && (
                  <p className="mt-1.5 text-[11px] text-paper-muted">{receipt.command_note}</p>
                )}
              </div>

              {receipt.partners.length > 0 && (
                <div className="border-t border-dashed border-paper-border pt-3">
                  <div className="text-[10px] uppercase tracking-widest text-paper-muted">
                    Partner roles
                  </div>
                  <ul className="mt-1 space-y-1 text-paper-ink">
                    {receipt.partners.map((p) => (
                      <li key={p.name}>
                        {p.name}: {p.role}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-dashed border-paper-border pt-3">
                <div className="text-[10px] uppercase tracking-widest text-paper-muted">
                  Source file and sha256
                </div>
                {[receipt.source, ...(receipt.also ?? [])].map((src) => (
                  <div key={src.file} className="mt-1">
                    <div className="break-all font-medium text-paper-ink">{src.file}</div>
                    <div className="break-all text-[10px] text-paper-muted">
                      sha256 {src.sha256}
                    </div>
                  </div>
                ))}
              </div>

              <Collapsible open={jsonOpen} onOpenChange={setJsonOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between border-t border-dashed border-paper-border pt-3 text-left text-[11px] font-semibold uppercase tracking-wider text-paper-ink">
                  <span>Raw JSON</span>
                  {jsonOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <pre className="mt-2 overflow-x-auto rounded-sm border border-paper-border bg-paper-ink/5 p-2.5 text-[10px] leading-snug text-paper-ink">
                    {JSON.stringify(receipt.raw, null, 1)}
                  </pre>
                </CollapsibleContent>
              </Collapsible>
            </div>

            <div className="border-t border-dashed border-paper-border px-5 py-2.5 text-center text-[10px] uppercase tracking-[0.22em] text-paper-muted">
              END OF RECEIPT
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-paper-muted">{label}</div>
      <div className="mt-0.5 text-paper-ink">{value}</div>
    </div>
  );
}
