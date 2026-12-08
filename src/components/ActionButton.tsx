import type { ButtonHTMLAttributes } from "react";

/** The one filled button of the workbench tools. */
export function ActionButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer rounded-sm border border-ink bg-ink px-4 py-2 font-mono text-xs text-glow transition-colors hover:bg-transparent hover:text-ink pointer-coarse:min-h-11 disabled:cursor-not-allowed disabled:border-input disabled:bg-transparent disabled:text-quiet"
    />
  );
}
