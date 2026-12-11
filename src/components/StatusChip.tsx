import { cn } from "@/lib/utils";

const LABEL = { banked: "Official run", pilot: "Not judged yet" } as const;

/** An official run of the judged branch, or newer work that is not judged. */
export function StatusChip({
  status,
  label = LABEL[status],
}: {
  status: "banked" | "pilot";
  label?: string;
}) {
  return (
    <span
      data-status={status}
      className={cn(
        "whitespace-nowrap rounded-sm border px-1.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.06em]",
        status === "banked" ? "border-ink text-ink" : "border-dashed border-input text-quiet",
      )}
    >
      {label}
    </span>
  );
}
