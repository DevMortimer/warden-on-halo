import { useMemo, useState } from "react";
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

const field = "w-28 rounded-sm border border-input bg-asphalt px-2 py-1 font-mono text-xs";

export function Planner() {
  const [familyId, setFamilyId] = useState(FAMILIES[3]?.id ?? "");
  const [gpuId, setGpuId] = useState(GPUS[0]?.id ?? "");
  const [tokens, setTokens] = useState(131072);
  const [mode, setMode] = useState<Mode>("sft");
  const [adapter, setAdapter] = useState(true);
  const [layers, setLayers] = useState("");
  const [hidden, setHidden] = useState("");

  const family = FAMILIES.find((f) => f.id === familyId) ?? FAMILIES[0];
  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[0];

  const dims = useMemo(() => {
    if (family?.dims) return family.dims;
    const l = Number(layers);
    const h = Number(hidden);
    return Number.isInteger(l) && l > 0 && Number.isInteger(h) && h > 0
      ? { layers: l, hidden: h, source: "your entry" }
      : null;
  }, [family, layers, hidden]);

  if (!family || !gpu) return null;
  const result = plan(gpu, dims, tokens);
  const recipe = buildRecipe(family, mode, gpu, tokens, adapter);
  const launch = launchCommand(mode, gpu);

  return (
    <div
      className="space-y-4 rounded-md border border-border bg-card/90 p-4 sm:p-5"
      data-tool="planner"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="space-y-4">
          <label className="block space-y-1 text-xs">
            <span className="text-muted-foreground">Model family</span>
            <select
              value={family.id}
              onChange={(e) => setFamilyId(e.target.value)}
              className="w-full rounded-sm border border-input bg-asphalt px-2.5 py-2 text-sm"
            >
              {FAMILIES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1 text-xs">
            <span className="text-muted-foreground">GPU</span>
            <Seg
              label="GPU"
              value={gpu.id}
              onPick={setGpuId}
              options={GPUS.map((g) => ({ value: g.id, text: g.label }))}
            />
          </div>
          <div className="space-y-1 text-xs">
            <span className="text-muted-foreground">Tokens in one sequence</span>
            <Seg
              label="Sequence length"
              value={String(tokens)}
              onPick={(v) => setTokens(Number(v))}
              options={SEQ_LENGTHS.map((n) => ({ value: String(n), text: seqLabel(n) }))}
            />
          </div>
          <div className="space-y-1 text-xs">
            <span className="text-muted-foreground">Recipe</span>
            <Seg
              label="Recipe"
              value={mode}
              onPick={setMode}
              options={[
                { value: "sft", text: "SFT" },
                { value: "grpo", text: "Offline GRPO" },
              ]}
            />
          </div>
          {mode === "sft" && (
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={adapter && Boolean(family.lora)}
                disabled={!family.lora}
                onChange={(e) => setAdapter(e.target.checked)}
              />
              <span className={family.lora ? "" : "text-muted-foreground"}>
                LoRA adapter
                {family.lora ? "" : " (the Halo example for this family trains full weights)"}
              </span>
            </label>
          )}
        </div>

        <div className="space-y-3 text-sm">
          <h3 className="font-display text-xl uppercase tracking-wide">Memory</h3>
          {family.dims ? (
            <p className="text-xs text-muted-foreground">
              {family.dims.layers} layers at hidden size {family.dims.hidden}. Source:{" "}
              {family.dims.source}.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3 text-xs">
              <p className="basis-full text-muted-foreground">
                Layers and hidden size for this family are not in our receipts. Enter them from the
                model's config.json.
              </p>
              <label className="space-y-1">
                <span className="text-muted-foreground">Layers</span>
                <input
                  className={field}
                  inputMode="numeric"
                  value={layers}
                  onChange={(e) => setLayers(e.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-muted-foreground">Hidden size</span>
                <input
                  className={field}
                  inputMode="numeric"
                  value={hidden}
                  onChange={(e) => setHidden(e.target.value)}
                />
              </label>
            </div>
          )}

          {result.checkpointGib !== null ? (
            <dl className="grid gap-3 sm:grid-cols-3" data-testid="plan">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                  Layer-boundary activations
                </dt>
                <dd className="font-mono-num text-lg">{gib(result.checkpointGib)}</dd>
                <dd className="text-xs text-muted-foreground">
                  layers x tokens x hidden x 2 bytes, bf16
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                  Stock with checkpointing
                </dt>
                <dd
                  className={
                    result.stockFits
                      ? "font-mono-num text-lg text-patched"
                      : "font-mono-num text-lg text-violation"
                  }
                >
                  {result.stockFits ? "Room left" : "Over the card"}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  {result.stockFits
                    ? `${gib(result.headroomGib ?? 0)} of ${gpu.gibEach} GiB left for weights and compute`
                    : `Activations alone exceed ${gpu.gibEach} GiB per GPU`}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Osmose</dt>
                <dd className="font-mono-num text-lg text-patched">
                  {gib(result.checkpointGib)} host
                </dd>
                <dd className="text-xs text-muted-foreground">
                  Moved to pinned host RAM, or an NVMe ring, per process
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-stock">
              Enter whole numbers for layers and hidden size to see the footprint.
            </p>
          )}

          {result.measured ? (
            <div
              className="rounded-sm border border-border bg-asphalt/60 p-3 text-xs"
              data-testid="measured"
            >
              <p className="text-muted-foreground">
                Measured: {result.measured.model} on {result.measured.device} at{" "}
                {result.measured.row.len} tokens
                {result.measured.model.startsWith(family.label)
                  ? "."
                  : `, a different model from ${family.label}.`}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-2">
                <Fig id={result.measured.row.receipt} small tone="good" />
                <span>
                  {result.measured.row.cells.osmose.lines.find((l) => l.includes("peak GPU")) ?? ""}
                </span>
                <span className="text-muted-foreground">
                  stock: {result.measured.row.cells.stock.state}
                  {result.measured.row.cells.stock.lines[0]
                    ? `, ${result.measured.row.cells.stock.lines[0]}`
                    : ""}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No recorded Osmose run for this card and length.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl uppercase tracking-wide">recipe.yaml</h3>
          <CopyButton text={recipe} label="Copy recipe" />
        </div>
        <pre
          tabIndex={0}
          aria-label="Generated recipe"
          data-testid="recipe"
          className="max-h-96 overflow-auto rounded-sm border border-border bg-asphalt p-3 font-mono text-[11px] leading-relaxed"
        >
          {recipe}
        </pre>
        <div className="flex flex-wrap items-center gap-3">
          <code
            className="rounded-sm border border-border bg-asphalt px-2 py-1 font-mono text-xs"
            data-testid="launch"
          >
            {launch}
          </code>
          <CopyButton text={launch} label="Copy command" />
        </div>
      </div>
    </div>
  );
}
