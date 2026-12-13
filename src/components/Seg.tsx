import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface SegProps<T extends string> {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onPick: (value: T) => void;
  /** Full-size rounded choices, for a page's main filters. */
  pill?: boolean;
}

export function Seg<T extends string>({ label, options, value, onPick, pill }: SegProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex flex-wrap", pill ? "gap-2" : "gap-1.5")}
    >
      {options.map((o) => (
        <Button
          variant="ghost"
          key={o.value}
          type="button"
          data-value={o.value}
          aria-pressed={o.value === value}
          onClick={() => onPick(o.value)}
          className={
            pill
              ? "pill"
              : cn(
                  "cursor-pointer rounded-sm border px-2.5 py-1.5 font-mono-num text-xs transition-colors pointer-coarse:min-h-11",
                  o.value === value
                    ? "border-ink bg-ink text-glow"
                    : "border-input text-quiet hover:border-ink hover:text-ink",
                )
          }
        >
          {o.text}
        </Button>
      ))}
    </div>
  );
}
