import type { KeyboardEvent } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export function TabList<T extends string>({
  label,
  name,
  tabs,
  value,
  onPick,
  className,
}: {
  label: string;
  name: string;
  tabs: { id: T; text: string }[];
  value: T;
  onPick: (id: T) => void;
  className?: string;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((t) => t.id === value);
    const last = tabs.length - 1;
    const next = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at === 0 ? last : at - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const picked = tabs[next];
    if (!picked) return;
    onPick(picked.id);
    (event.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("flex flex-wrap gap-x-6 gap-y-1 border-b border-hairline", className)}
    >
      {tabs.map((t) => (
        <Button
          variant="ghost"
          key={t.id}
          type="button"
          role="tab"
          {...{ [`data-${name}`]: t.id }}
          aria-selected={t.id === value}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => onPick(t.id)}
          className={cn(
            "h-auto whitespace-normal -mb-px min-h-11 cursor-pointer border-b-2 py-2 text-[15px] transition-colors",
            t.id === value
              ? "border-ink font-medium text-ink"
              : "border-transparent text-quiet hover:text-ink",
          )}
        >
          {t.text}
        </Button>
      ))}
    </div>
  );
}
