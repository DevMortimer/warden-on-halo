import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./ui/button";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "blocked">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("blocked");
    }
  };
  return (
    <span className="inline-flex min-w-0 flex-col items-start gap-2">
      <Button type="button" variant="outline" size="sm" onClick={copy} className="min-h-11 font-mono text-xs">
        {state === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {state === "done" ? "Copied" : label}
      </Button>
      <span role="status" className={state === "blocked" ? "text-xs text-quiet" : "sr-only"}>
        {state === "done" ? "Copied to clipboard" : state === "blocked" ? "Clipboard unavailable. Select the text to copy." : ""}
      </span>
      {state === "blocked" && <textarea aria-label={`${label} text`} readOnly value={text} onFocus={(e) => e.currentTarget.select()} className="field max-w-full p-2 font-mono text-xs" />}
    </span>
  );
}
