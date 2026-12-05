import { FIXTURES } from "./fixtures";

type Layout = "padded" | "replicated" | "shared";

/** One group size and prompt length, timed in three row layouts. Padded is stock. */
export interface GrpoShape {
  answers: number;
  prompt_tokens: number;
  /** null where the layout ran out of memory. */
  step_ms: Record<Exclude<Layout, "shared">, number | null> & { shared: number };
  peak_gib: Record<Layout, number>;
  /** Shared against padded, where padded ran. */
  speedup: number | null;
}

export interface GrpoModel {
  shapes: GrpoShape[];
  max_rows: Record<Layout, number>;
  parity: { steps: number; loss_gap: number };
}

interface GrpoPrefixRaw {
  models: Record<"Qwen3-4B" | "Qwen3-1.7B", GrpoModel>;
  moe: {
    layers: number;
    experts: number;
    router_choices: number;
    /** Flips between the two layouts without a shared prompt are the rounding noise floor. */
    checks: { precision: string; flips: number; noise_floor_flips: number }[];
  };
}

const id = "grpo-prefix";
const raw = FIXTURES.receipts[id]?.raw as GrpoPrefixRaw | undefined;
if (!raw) throw new Error(`no receipt ${id}`);

/** The shared-prompt pilot on one Tesla T4, read by note 007 and by the first-scroll comparison. */
export const GRPO_PREFIX = { id, ...raw };

/** Smallest to largest gain over stock, across the shapes stock could run. */
export function gainRange(model: GrpoModel) {
  const gains = model.shapes.flatMap((s) => s.speedup ?? []);
  return `${Math.min(...gains).toFixed(1)}x to ${Math.max(...gains).toFixed(1)}x`;
}
