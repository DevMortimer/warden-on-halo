import { type Tone } from "@/data/field-notes";
import { cn } from "@/lib/utils";

/** Thin slate for the usual way, thick cerulean for what the note found, terracotta for cheating. */
const BAR: Record<Tone, string> = {
  muted: "h-0.5 bg-quiet",
  accent: "h-1.5 bg-cerulean",
  caution: "h-1.5 bg-caution",
};

export function Bar({ share, tone }: { share: number; tone: Tone }) {
  return (
    <span className="flex h-1.5 items-center" aria-hidden="true">
      <span
        className={cn(
          "block min-w-1.5 rounded-full transition-[width] duration-500 ease-drift",
          BAR[tone],
        )}
        style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
      />
    </span>
  );
}
