import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const ICON =
  "[grid-area:1/1] transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:scale-100 motion-reduce:blur-[0px]";
const SHOWN = "scale-100 opacity-100 blur-[0px]";
const HIDDEN = "scale-[0.25] opacity-0 blur-[4px]";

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
        <span className="grid place-items-center" aria-hidden="true">
          <span className={cn(ICON, state === "done" ? SHOWN : HIDDEN)}>
            <Check strokeWidth={2} absoluteStrokeWidth />
          </span>
          <span className={cn(ICON, state === "done" ? HIDDEN : SHOWN)}>
            <Copy strokeWidth={2} absoluteStrokeWidth />
          </span>
        </span>
        {state === "done" ? "Copied" : label}
      </Button>
      <span role="status" className={state === "blocked" ? "text-xs text-quiet" : "sr-only"}>
        {state === "done" ? "Copied to clipboard" : state === "blocked" ? "Clipboard unavailable. Select the text to copy." : ""}
      </span>
      {state === "blocked" && <textarea aria-label={`${label} text`} readOnly value={text} onFocus={(e) => e.currentTarget.select()} className="field max-w-full p-2 font-mono text-xs" />}
    </span>
  );
}
