import { CompareViewer } from "./CompareViewer";
import { Planner } from "./Planner";

export function ToolsSection() {
  return (
    <section id="tools" aria-labelledby="tools-h" className="space-y-8">
      <div>
        <h2 id="tools-h" className="font-display text-4xl font-bold uppercase tracking-wide">
          Tools for Halo users
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Two small tools built on what this project measured. Both run in your browser and send
          nothing anywhere.
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          Recipe and memory planner
        </h3>
        <p className="max-w-4xl text-sm text-muted-foreground">
          Pick a model, a card and a sequence length. The planner sizes the layer-boundary
          activations that checkpointing keeps (they match the recorded Osmose runs: 24.5 GiB for
          Qwen2.5-7B at 131,072 tokens, 42.25 GiB for Muse Glimmer 30B at 262,144), shows the
          measured run when one exists, and writes a recipe in the shape of the Halo examples, with{" "}
          <code>generate_eval_examples: false</code> and <code>report_to: none</code>. It is a size
          estimate for activations only, not a promise that a whole run fits.
        </p>
        <Planner />
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          Run comparison viewer
        </h3>
        <p className="max-w-4xl text-sm text-muted-foreground">
          Read a <code>result.json</code> from Halo's reference <code>compare.py</code>: per-point
          rates, the noise band, the loss band check, peak VRAM, CPU seconds and whether every point
          reached the 3 repeats the harness requires. Four recorded results are preloaded, including
          one that missed a loss check.
        </p>
        <CompareViewer />
      </div>
    </section>
  );
}
