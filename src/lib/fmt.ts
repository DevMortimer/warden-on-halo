export const clock = (ms: number) =>
  ms >= 100000
    ? `${Math.round(ms / 1000)} s`
    : ms >= 10000
      ? `${(ms / 1000).toFixed(1)} s`
      : ms >= 1000
        ? `${(ms / 1000).toFixed(2)} s`
        : `${Math.round(ms)} ms`;

export const withUnit = (v: number, unit: string) =>
  `${Math.round(v).toLocaleString("en-US")} ${unit}`;

export const gib = (v: number) => `${v.toFixed(2)} GiB`;

export const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;

export function seqLabel(n: number) {
  return n >= 1048576 ? `${n / 1048576}M` : n >= 1024 ? `${Math.round(n / 1024)}K` : String(n);
}
