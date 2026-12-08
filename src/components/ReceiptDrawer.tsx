import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FIXTURES, HW_CHIP, type Receipt } from "@/data/fixtures";
import { sources } from "@/lib/sha256";
import { CopyButton } from "./CopyButton";
import { VerifyButton } from "./Sha256Check";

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
        className="w-full max-w-md border-l-0 bg-transparent p-0 shadow-none sm:max-w-lg [&>button]:hidden"
      >
        {receipt && (
          <div className="field-slip relative flex h-full flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-rule px-6 pb-4 pt-6">
              <div>
                <p className="label-mono text-[11px]">FIELD NOTES ON HALO / VERIFIED RECEIPT</p>
                <SheetTitle className="mt-2 font-mono text-base font-medium text-ink">
                  {receipt.id}
                </SheetTitle>
                <SheetDescription className="mt-1 text-xs text-quiet">
                  Source file sha256 checked against the recorded run
                </SheetDescription>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-sm border border-rule text-ink transition-colors hover:border-ink pointer-coarse:size-11"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-[13px] leading-relaxed">
              <div className="border-b border-rule pb-4">
                <div className="label-mono text-[11px]">Figure</div>
                <div className="mt-1 font-mono-num text-2xl font-medium text-ink">
                  {receipt.figure}
                </div>
              </div>

              <ReceiptRow label="Claim" value={receipt.claim} />
              <ReceiptRow label="In plain words" value={receipt.plain} />
              <ReceiptRow
                label="Measured on"
                value={`${HW_CHIP[receipt.hw] ?? receipt.hw}: ${FIXTURES.hardware[receipt.hw] ?? ""}`}
              />

              <div className="grid grid-cols-1 gap-4 border-y border-rule py-4 sm:grid-cols-2">
                <div>
                  <div className="label-mono text-[11px]">Reference</div>
                  <div className="mt-0.5 text-ink">{receipt.stock}</div>
                </div>
                <div>
                  <div className="label-mono text-[11px]">Measured</div>
                  <div className="mt-0.5 font-medium text-ink">{receipt.patched}</div>
                </div>
              </div>

              <ReceiptRow label="Compared against" value={receipt.baseline} />
              <ReceiptRow label="Accuracy check" value={receipt.check} />
              {receipt.caveat && <ReceiptRow label="Read this too" value={receipt.caveat} />}

              <div className="border-t border-rule pt-4">
                <div className="flex items-center justify-between">
                  <span className="label-mono text-[11px]">Reproduce command</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-input px-2 py-1 font-mono text-[11px] text-ink transition-colors hover:border-ink"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="mt-2 overflow-x-auto rounded-sm border border-rule bg-alabaster p-3 font-mono text-[11px] text-ink">
                  {receipt.command}
                </pre>
                {receipt.command_note && (
                  <p className="mt-2 text-xs text-quiet">{receipt.command_note}</p>
                )}
              </div>

              {receipt.partners.length > 0 && (
                <div className="border-t border-rule pt-4">
                  <div className="label-mono text-[11px]">Partner roles</div>
                  <ul className="mt-1 space-y-1 text-ink">
                    {receipt.partners.map((p) => (
                      <li key={p.name}>
                        {p.name}: {p.role}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-rule pt-4">
                <div className="label-mono text-[11px]">Source file and SHA-256</div>
                {sources(receipt).map((src) => (
                  <div key={src.file} className="mt-2">
                    <div className="break-all font-mono text-xs text-ink">{src.file}</div>
                    <div className="break-all font-mono text-[11px] text-quiet" data-sha256>
                      sha256 {src.sha256}
                      {src.sha256.length < 64 ? " (first 16 hex digits)" : ""}
                    </div>
                    <VerifyButton file={src.file} />
                  </div>
                ))}
              </div>

              <Collapsible open={jsonOpen} onOpenChange={setJsonOpen}>
                <CollapsibleTrigger className="label-mono flex w-full cursor-pointer items-center justify-between border-t border-rule pt-4 text-left text-[11px] text-ink">
                  <span>Raw JSON</span>
                  {jsonOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <pre className="mt-2 overflow-x-auto rounded-sm border border-rule bg-alabaster p-3 font-mono text-[11px] leading-snug text-ink">
                    {JSON.stringify(receipt.raw, null, 1)}
                  </pre>
                </CollapsibleContent>
              </Collapsible>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-rule px-6 py-3">
              <span className="label-mono text-[11px]">END OF RECEIPT</span>
              <CopyButton
                label="Copy link"
                text={`${window.location.origin}${window.location.pathname}#r/${receipt.id}`}
              />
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
      <div className="label-mono text-[11px]">{label}</div>
      <div className="mt-0.5 text-ink">{value}</div>
    </div>
  );
}
