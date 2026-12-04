import { FIXTURES } from "@/data/fixtures";
import { useOpenReceipt } from "@/hooks/use-receipt";
import { cn } from "@/lib/utils";

interface FigProps {
  id: string;
  small?: boolean;
  text?: string;
  className?: string;
}

/** Every number on the site renders through this button, so no figure appears without its receipt. */
export function Fig({ id, small = false, text, className }: FigProps) {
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
      className={cn("receipt-link", small ? "text-xs" : "text-sm font-medium", className)}
    >
      {shown}
    </button>
  );
}
