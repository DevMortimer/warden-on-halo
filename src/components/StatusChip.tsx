import { cn } from "@/lib/utils";

/** Banked is an official run of the judged branch. Pilot is newer work that is not judged. */
export function StatusChip({ status }: { status: "banked" | "pilot" }) {
  return (
    <span
      data-status={status}
      className={cn(
        "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-[0.06em]",
        status === "banked" ? "border-ink text-ink" : "border-dashed border-input text-quiet",
      )}
    >
      {status === "banked" ? "Banked" : "Pilot"}
    </span>
  );
}
