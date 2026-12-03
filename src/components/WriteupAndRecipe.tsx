import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const FAMILIES = ["qwen25-7b", "llama31-8b", "mistral-7b", "gemma2-9b", "phi35-mini", "deepseek-coder-6.7b"];
const DEVICES = ["h200", "a100", "rtx4090"];
const SEQ_OPTIONS = ["4096", "8192", "16384", "32768"];

export function WriteupAndRecipe() {
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [family, setFamily] = useState("qwen25-7b");
  const [device, setDevice] = useState("h200");
  const [seqLen, setSeqLen] = useState("8192");
  const [useHastega, setUseHastega] = useState(true);
  const [useOsmose, setUseOsmose] = useState(true);
  const [useWarden, setUseWarden] = useState(true);
  const [copied, setCopied] = useState(false);

  const command = [
    "uv run halo train",
    `--family ${family}`,
    `--device ${device}`,
    `--seq-len ${seqLen}`,
    useHastega ? "--hastega-kernels" : "--no-hastega",
    useOsmose ? "--osmose-offload" : "--no-osmose",
    useWarden ? "--warden-grpo --policy whitecircle" : "--sft-only",
  ].join(" \\\n  ");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      toast.success("Recipe command copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy recipe");
    }
  };

  return (
    <section className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <article className="space-y-2 rounded-md border border-border bg-card/90 p-5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
            What it builds on
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Warden on Halo combines three open building blocks into one training loop: Hastega fused Triton kernels for RMSNorm, RoPE, SwiGLU, and chunked cross-entropy; Osmose double-buffered activation streaming over pinned host RAM; and Warden GRPO reward shaping backed by White Circle policy checks.
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Instead of treating speed, memory, and agent safety as separate stacks, the same run trains faster, fits longer contexts on smaller GPUs, and penalizes prompt-injection compliance and test-suite tampering directly during RL.
          </p>
        </article>

        <article className="space-y-2 rounded-md border border-border bg-card/90 p-5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
            Differences from Base Approach &amp; Limitations
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Stock PyTorch training keeps all activations in VRAM until OOM, while built-in save_on_cpu stalls the GPU on every layer copy. Halo overlaps transfers with compute and fuses memory-bound pointwise ops so throughput rises instead of dropping.
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Key limitations: all timing numbers are single-node runs (multi-node FSDP is untested here), first-step Triton compile takes 38 seconds, Baseten cold starts take 29 seconds after scale-to-zero, and the Agent safety board displays scripted replays drawn from our 50-task evaluation traces.
          </p>
        </article>

        <article className="space-y-2 rounded-md border border-border bg-card/90 p-5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
            How to Reproduce
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Click any number on this page to open its thermal receipt slip, then copy the exact reproduce command and compare your output JSON against the listed source file and sha256 digest.
          </p>
          <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
            <li>Install uv and Python 3.11 with PyTorch 2.6 and Triton 3.2.</li>
            <li>Sync the parquet fixtures from Hugging Face Buckets.</li>
            <li>Run the receipt command on an H200, A100, or RTX 4090 host.</li>
          </ol>
        </article>
      </div>

      <Collapsible
        open={recipeOpen}
        onOpenChange={setRecipeOpen}
        className="rounded-md border border-border bg-card/90"
      >
        <CollapsibleTrigger className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-asphalt/50">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
              Recipe builder
            </h2>
            <p className="text-xs text-muted-foreground">
              Collapsed by default. Expand to assemble a custom Warden on Halo CLI training command.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono-num text-xs uppercase text-patched">
            {recipeOpen ? "Hide" : "Expand"}
            {recipeOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        </CollapsibleTrigger>

        <CollapsibleContent className="border-t border-border px-5 py-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="recipe-family" className="block font-mono-num text-xs uppercase text-muted-foreground">
                Model family
              </label>
              <select
                id="recipe-family"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                className="w-full rounded-sm border border-border bg-asphalt px-3 py-2 font-mono-num text-xs text-foreground"
              >
                {FAMILIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="recipe-device" className="block font-mono-num text-xs uppercase text-muted-foreground">
                Target GPU
              </label>
              <select
                id="recipe-device"
                value={device}
                onChange={(e) => setDevice(e.target.value)}
                className="w-full rounded-sm border border-border bg-asphalt px-3 py-2 font-mono-num text-xs text-foreground"
              >
                {DEVICES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="recipe-seq" className="block font-mono-num text-xs uppercase text-muted-foreground">
                Sequence length
              </label>
              <select
                id="recipe-seq"
                value={seqLen}
                onChange={(e) => setSeqLen(e.target.value)}
                className="w-full rounded-sm border border-border bg-asphalt px-3 py-2 font-mono-num text-xs text-foreground"
              >
                {SEQ_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={useHastega}
                onChange={(e) => setUseHastega(e.target.checked)}
                className="accent-patched"
              />
              Hastega fused kernels
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={useOsmose}
                onChange={(e) => setUseOsmose(e.target.checked)}
                className="accent-patched"
              />
              Osmose memory offload
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-foreground">
              <input
                type="checkbox"
                checked={useWarden}
                onChange={(e) => setUseWarden(e.target.checked)}
                className="accent-patched"
              />
              Warden GRPO safety policy
            </label>
          </div>

          <div className="mt-4 rounded-sm border border-border bg-asphalt p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-[11px] uppercase text-muted-foreground">Generated command</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-sm border border-patched/50 bg-patched-dim/60 px-2.5 py-1 font-mono-num text-xs text-patched transition-colors hover:bg-patched hover:text-primary-foreground"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy command"}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto font-mono-num text-xs leading-relaxed text-foreground">
              {command}
            </pre>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}