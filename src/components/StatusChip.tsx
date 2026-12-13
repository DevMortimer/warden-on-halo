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
        "text-xs leading-snug",
        status === "banked" ? "text-ink" : "text-quiet",
      )}
    >
      {label}
    </span>
  );
}
