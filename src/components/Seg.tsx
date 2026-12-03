import { cn } from "@/lib/utils";

interface SegProps<T extends string> {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onPick: (value: T) => void;
}

export function Seg<T extends string>({ label, options, value, onPick }: SegProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          data-value={o.value}
          aria-pressed={o.value === value}
          onClick={() => onPick(o.value)}
          className={cn(
            "rounded-sm border px-2.5 py-1 font-mono-num text-xs transition-colors",
            o.value === value
              ? "border-patched bg-patched/15 text-foreground"
              : "border-border text-muted-foreground hover:border-patched/60",
          )}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}
