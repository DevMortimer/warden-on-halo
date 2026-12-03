import { FIXTURES } from "@/data/fixtures";
import { useOpenReceipt } from "@/hooks/use-receipt";
import { cn } from "@/lib/utils";

export type FigTone = "good" | "bad" | "stock" | "neutral";

const toneClasses: Record<FigTone, string> = {
  good: "text-patched border-patched/45 hover:border-patched",
  bad: "text-violation border-violation/45 hover:border-violation",
  stock: "text-stock border-stock/40 hover:border-stock",
  neutral: "text-foreground border-foreground/25 hover:border-patched",
};

interface FigProps {
  id: string;
  tone?: FigTone;
  small?: boolean;
  text?: string;
  className?: string;
}

/** Every number on the page renders through this button, so no figure appears without its receipt. */
export function Fig({ id, tone = "neutral", small = false, text, className }: FigProps) {
  const open = useOpenReceipt();
  const receipt = FIXTURES.receipts[id];
  if (!receipt) throw new Error(`no receipt ${id}`);
  const shown = text ?? receipt.figure;
  return (
    <button
      type="button"
      onClick={() => open(id)}
      data-receipt={id}
      aria-haspopup="dialog"
      aria-label={`${shown} ${receipt.claim}. Open receipt.`}
      className={cn(
        "receipt-num-btn",
        small ? "text-xs" : "text-sm font-semibold",
        toneClasses[tone],
        className,
      )}
    >
      {shown}
    </button>
  );
}
