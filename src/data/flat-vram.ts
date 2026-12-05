import { FIXTURES } from "./fixtures";

export interface Rung {
  seq_len: number;
  layers_run: number;
  total_layers: number;
  optimizer_step_completed: boolean;
  peak_vram_gib: number;
  overlap_efficiency: number;
}

/**
 * A version 2 run on the 8 GB card. `step` is the one completed training step. `check` is the
 * longest length whose peak memory was read on a layer or two, which is not a training step.
 */
export function flatVram(id: string) {
  const ladder = (FIXTURES.receipts[id]?.raw as { ladder: Rung[] } | undefined)?.ladder ?? [];
  const step = ladder.find((e) => e.optimizer_step_completed);
  const check = ladder.filter((e) => !e.optimizer_step_completed).pop();
  if (!step || !check) throw new Error(`no flat-memory ladder in receipt ${id}`);
  return {
    id,
    step,
    check,
    grewMib: Math.round((check.peak_vram_gib - step.peak_vram_gib) * 1024),
  };
}

export const FLAT_7B = flatVram("osm-8gb-7b-v2-524k");
export const FLAT_1_5B = flatVram("osm-8gb-v2-1m");
