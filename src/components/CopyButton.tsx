import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "blocked">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("blocked");
    }
    window.setTimeout(() => setState("idle"), 1600);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-input px-2 py-1 font-mono text-xs text-ink transition-colors hover:border-ink pointer-coarse:min-h-11 pointer-coarse:px-3"
    >
      {state === "done" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {state === "done" ? "Copied" : state === "blocked" ? "Select to copy" : label}
    </button>
  );
}
