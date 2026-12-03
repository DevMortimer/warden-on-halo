/** Reader for the result.json that Halo's reference compare.py writes. */

export const MIN_REPEATS = 3;

export interface CheckBlock {
  pass?: boolean;
  [key: string]: unknown;
}

export interface Launch {
  cpu_seconds?: number;
  peak_mem_allocated_gib?: number;
  [key: string]: unknown;
}

export interface ComparePoint {
  point: string;
  key: string;
  base_fits: boolean;
  head_fits: boolean;
  base_rate?: number | null;
  head_rate?: number | null;
  base_repeats?: number[];
  head_repeats?: number[];
  base_peak_allocated_gib?: number | null;
  head_peak_allocated_gib?: number | null;
  base_launches?: Launch[];
  head_launches?: Launch[];
  noise_margin?: number;
  within_noise?: boolean;
  speedup?: number;
  checks?: Record<string, CheckBlock>;
}

export interface CompareResult {
  row: string;
  method: string;
  unit: string;
  gpu_name?: string | null;
  world_size?: number | null;
  repeats: number;
  cpus_pinned?: number[] | null;
  base_commit: string;
  head_commit: string;
  verdict: {
    gain: number;
    points_measured: number;
    points_outside_noise: number;
    points_fit_on_head_only: string[];
    failed: string[];
    pass: boolean;
  };
  points: ComparePoint[];
}

export interface PointView {
  label: string;
  baseRate: number | null;
  headRate: number | null;
  ratio: number | null;
  judged: number | null;
  outsideNoise: boolean;
  noisePct: number | null;
  repeatsOk: boolean;
  lossBand: boolean | null;
  failedChecks: string[];
  vramDeltaGib: number | null;
  cpuSecondsBase: number | null;
  cpuSecondsHead: number | null;
  headOnly: boolean;
}

export interface Summary {
  row: string;
  unit: string;
  host: string;
  baseCommit: string;
  headCommit: string;
  repeats: number;
  repeatsOk: boolean;
  gain: number;
  pass: boolean;
  failed: string[];
  outsideNoise: number;
  measured: number;
  points: PointView[];
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function parseResult(
  text: string,
): { ok: true; result: CompareResult } | { ok: false; error: string } {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: "Not valid JSON." };
  }
  const r = doc as Partial<CompareResult> | null;
  if (
    !r ||
    typeof r !== "object" ||
    !Array.isArray(r.points) ||
    !r.verdict ||
    typeof r.row !== "string"
  ) {
    return { ok: false, error: "Not a compare.py result: expected row, verdict and points." };
  }
  for (const p of r.points) {
    const baseOk = !p.base_fits || (isNum(p.base_rate) && Array.isArray(p.base_repeats));
    const headOk = !p.head_fits || (isNum(p.head_rate) && Array.isArray(p.head_repeats));
    if (!baseOk || !headOk)
      return { ok: false, error: `Point ${String(p.point)} lacks rates or repeats.` };
  }
  return { ok: true, result: r as CompareResult };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] ?? null) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

const launchValues = (launches: Launch[] | undefined, key: "cpu_seconds") =>
  (launches ?? []).map((l) => l[key]).filter(isNum);

export function summarize(r: CompareResult): Summary {
  const points = r.points.map((p): PointView => {
    const failedChecks = Object.entries(p.checks ?? {})
      .filter(([, c]) => c.pass === false)
      .map(([name]) => name);
    const vram =
      isNum(p.base_peak_allocated_gib) && isNum(p.head_peak_allocated_gib)
        ? p.head_peak_allocated_gib - p.base_peak_allocated_gib
        : null;
    const { base_rate: base, head_rate: head } = p;
    const repeatsOk = (reps: number[] | undefined, fits: boolean) =>
      !fits || (reps?.length ?? 0) >= MIN_REPEATS;
    return {
      label: p.point,
      baseRate: p.base_rate ?? null,
      headRate: p.head_rate ?? null,
      ratio: isNum(base) && isNum(head) && base > 0 ? head / base : null,
      judged: p.speedup ?? null,
      outsideNoise: p.within_noise === false,
      noisePct: isNum(p.noise_margin) ? p.noise_margin * 100 : null,
      repeatsOk: repeatsOk(p.base_repeats, p.base_fits) && repeatsOk(p.head_repeats, p.head_fits),
      lossBand: p.checks?.["loss_band"] ? p.checks["loss_band"].pass === true : null,
      failedChecks,
      vramDeltaGib: vram,
      cpuSecondsBase: median(launchValues(p.base_launches, "cpu_seconds")),
      cpuSecondsHead: median(launchValues(p.head_launches, "cpu_seconds")),
      headOnly: !p.base_fits && p.head_fits,
    };
  });
  return {
    row: r.row,
    unit: r.unit,
    host: r.gpu_name ?? (r.cpus_pinned ? `${r.cpus_pinned.length} pinned CPUs` : "unrecorded host"),
    baseCommit: r.base_commit.slice(0, 8),
    headCommit: r.head_commit.slice(0, 8),
    repeats: r.repeats,
    repeatsOk: r.repeats >= MIN_REPEATS && points.every((p) => p.repeatsOk),
    gain: r.verdict.gain,
    pass: r.verdict.pass,
    failed: r.verdict.failed,
    outsideNoise: r.verdict.points_outside_noise,
    measured: r.verdict.points_measured,
    points,
  };
}
