import { FIXTURES, HW_CHIP } from "@/data/fixtures";

export function HwChip({ hw }: { hw: string }) {
  return (
    <span title={FIXTURES.hardware[hw]} className="font-mono text-[11px] text-quiet">
      {HW_CHIP[hw] ?? hw}
    </span>
  );
}
