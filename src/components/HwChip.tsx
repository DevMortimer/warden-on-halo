import { FIXTURES, HW_CHIP } from "@/data/fixtures";

export function HwChip({ hw }: { hw: string }) {
  return (
    <span
      title={FIXTURES.hardware[hw]}
      className="inline-block rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono-num text-[10px] uppercase tracking-wide text-muted-foreground"
    >
      {HW_CHIP[hw] ?? hw}
    </span>
  );
}
