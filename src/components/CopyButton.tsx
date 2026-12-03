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
      className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-0.5 text-xs transition-colors hover:border-patched"
    >
      {state === "done" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {state === "done" ? "Copied" : state === "blocked" ? "Select to copy" : label}
    </button>
  );
}
