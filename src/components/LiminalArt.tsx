import { cn } from "@/lib/utils";

/** A decorative sky plate from public/art. The frame holds still; the picture drifts inside it. */
export function LiminalArt({
  name,
  lazy,
  className,
}: {
  name: string;
  lazy?: boolean;
  className?: string;
}) {
  return (
    <div aria-hidden="true" data-parallax className={cn("liminal-art", className)}>
      <img
        src={`/art/${name}.webp`}
        alt=""
        draggable={false}
        decoding="async"
        loading={lazy ? "lazy" : undefined}
      />
    </div>
  );
}
