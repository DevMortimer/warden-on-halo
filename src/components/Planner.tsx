import { useState } from "react";
import {
  FAMILIES,
  GPUS,
  SEQ_LENGTHS,
  buildRecipe,
  launchCommand,
  plan,
  type Mode,
} from "@/lib/planner";
import { gib, seqLabel } from "@/lib/fmt";
import { Fig } from "./Fig";
import { CopyButton } from "./CopyButton";
import { Seg } from "./Seg";

export function Planner() {
  const [familyId, setFamilyId] = useState("muse");
  const [gpuId, setGpuId] = useState(GPUS[0]?.id ?? "");
  const [tokens, setTokens] = useState(131072);
  const [mode, setMode] = useState<Mode>("sft");
  const [adapter, setAdapter] = useState(true);

  const family = FAMILIES.find((f) => f.id === familyId) ?? FAMILIES[0];
  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[0];

  if (!family || !gpu) return null;
  const { dims } = family;
  const result = plan(gpu, dims, tokens);
  const recipe = buildRecipe(family, mode, gpu, tokens, adapter);
  const launch = launchCommand(mode, gpu);

  return (
    <div className="space-y-10" data-tool="planner">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="space-y-5">
          <label className="block space-y-1.5">
            <span className="label-mono">Model family</span>
            <select
              value={family.id}
              onChange={(e) => setFamilyId(e.target.value)}
              data-testid="family"
              className="field block w-full px-3 py-2 text-sm"
            >
              {FAMILIES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1.5">
            <span className="label-mono block">GPU</span>
            <Seg
              label="GPU"
              value={gpu.id}
              onPick={setGpuId}
              options={GPUS.map((g) => ({ value: g.id, text: g.label }))}
            />
          </div>
          <div className="space-y-1.5">
            <span className="label-mono block">Tokens in one sequence</span>
            <Seg
              label="Sequence length"
              value={String(tokens)}
              onPick={(v) => setTokens(Number(v))}
              options={SEQ_LENGTHS.map((n) => ({ value: String(n), text: seqLabel(n) }))}
            />
          </div>
          <div className="space-y-1.5">
            <span className="label-mono block">Recipe</span>
            <Seg
              label="Recipe"
              value={mode}
              onPick={setMode}
              options={[
                { value: "sft", text: "Supervised training" },
                { value: "grpo", text: "Offline reward training" },
              ]}
            />
          </div>
          {mode === "sft" && (
            <label className="flex min-h-6 items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="accent-cerulean"
                checked={adapter && Boolean(family.lora)}
                disabled={!family.lora}
                onChange={(e) => setAdapter(e.target.checked)}
              />
              <span className={family.lora ? "" : "text-quiet"}>
                Train an adapter
                {family.lora ? "" : " (the Halo example for this family trains full weights)"}
              </span>
            </label>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <p role="status" className="sr-only">
            {family.label}, {gpu.label}, {tokens} tokens. Estimated activations: {gib(result.checkpointGib)}.
            {result.stockFits ? "Within card capacity." : "Exceeds card capacity."}
          </p>
          <div>
            <h4 className="label-mono text-ink">Memory</h4>
            <p className="mt-1 text-sm text-quiet" data-testid="dims">
              {dims.layers} layers at hidden size {dims.hidden.toLocaleString("en-US")}. Source:{" "}
              {dims.source}.
            </p>
          </div>

          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-3" data-testid="plan">
            <div>
              <dt className="label-mono">Layer-boundary activations</dt>
              <dd className="mt-1 font-mono-num text-xl text-ink">{gib(result.checkpointGib)}</dd>
              <dd className="mt-1 text-xs leading-relaxed text-quiet">
                layers x tokens x hidden x 2 bytes, bf16
              </dd>
            </div>
            <div>
              <dt className="label-mono">Standard checkpointing</dt>
              <dd
                className={
                  result.stockFits
                    ? "mt-1 font-mono-num text-xl text-ink"
                    : "mt-1 font-mono-num text-xl text-caution"
                }
              >
                {result.stockFits ? "Room left" : "Over the card"}
              </dd>
              <dd className="mt-1 text-xs leading-relaxed text-quiet">
                {result.stockFits
                  ? `${gib(result.headroomGib)} of ${gpu.gibEach} GiB left for weights and compute`
                  : `Activations alone exceed ${gpu.gibEach} GiB per GPU`}
              </dd>
            </div>
            <div>
              <dt className="label-mono">Osmose</dt>
              <dd className="mt-1 font-mono-num text-xl text-cerulean">
                {gib(result.hostGib)} host
              </dd>
              <dd className="mt-1 text-xs leading-relaxed text-quiet">
                {dims.hostBoundaries
                  ? `The recorded run kept ${dims.hostBoundaries} of ${dims.layers} boundaries in pinned host RAM`
                  : "Moved to pinned host RAM, or an NVMe ring, per process"}
              </dd>
            </div>
          </dl>

          {result.measured ? (
            <div className="horizon pt-5 text-sm" data-testid="measured">
              <p className="text-quiet">
                Measured: {result.measured.model} on {result.measured.device} at{" "}
                {result.measured.row.len} tokens
                {result.measured.model.startsWith(family.label)
                  ? "."
                  : `, a different model from ${family.label}.`}
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-ink">
                <Fig id={result.measured.row.receipt} small />
                <span>
                  {result.measured.row.cells.osmose.lines.find((l) => l.includes("peak GPU")) ?? ""}
                </span>
                <span className="text-quiet">
                  standard: {result.measured.row.cells.stock.state}
                  {result.measured.row.cells.stock.lines[0]
                    ? `, ${result.measured.row.cells.stock.lines[0]}`
                    : ""}
                </span>
              </p>
            </div>
          ) : (
            <p className="horizon pt-5 text-sm text-quiet">
              No recorded Osmose run for this card and length.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="label-mono normal-case text-ink">recipe.yaml</h4>
          <CopyButton text={recipe} label="Copy recipe" />
        </div>
        <pre
          tabIndex={0}
          aria-label="Generated recipe"
          data-testid="recipe"
          className="code-sheet max-h-96 overflow-auto p-4 text-xs leading-relaxed"
        >
          {recipe}
        </pre>
        <div className="flex flex-wrap items-center gap-3">
          <code tabIndex={0} role="region" aria-label="Launch command" className="code-sheet max-w-full overflow-x-auto px-2.5 py-1.5 text-xs" data-testid="launch">
            {launch}
          </code>
          <CopyButton text={launch} label="Copy command" />
        </div>
      </div>
    </div>
  );
}
