import { cn } from "@/lib/utils";

interface ReceiptNumberProps {
  receiptId: string;
  onOpen: (receiptId: string) => void;
  children: React.ReactNode;
  tone?: "stock" | "patched" | "violation" | "neutral";
  className?: string;
}

const toneClasses: Record<NonNullable<ReceiptNumberProps["tone"]>, string> = {
  stock: "text-stock border-stock/40 hover:border-stock",
  patched: "text-patched border-patched/45 hover:border-patched",
  violation: "text-violation border-violation/45 hover:border-violation",
  neutral: "text-foreground border-foreground/25 hover:border-patched",
};

export function ReceiptNumber({
  receiptId,
  onOpen,
  children,
  tone = "neutral",
  className,
}: ReceiptNumberProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(receiptId)}
      title="Open benchmark receipt"
      className={cn("receipt-num-btn", toneClasses[tone], className)}
    >
      {children}
    </button>
  );
}