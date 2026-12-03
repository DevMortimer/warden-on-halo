import { useMemo, useState } from "react";
import { SAMPLE_RESULTS } from "@/data/results";
import { MIN_REPEATS, parseResult, summarize } from "@/lib/compare";
import { cn } from "@/lib/utils";

const num = (v: number | null, digits = 2) =>
  v === null ? "-" : v.toLocaleString("en-US", { maximumFractionDigits: digits });
const sample = (id: string) => SAMPLE_RESULTS.find((s) => s.id === id);
const asText = (id: string) => JSON.stringify(sample(id)?.result ?? {}, null, 1);

function Badge({ ok, yes, no }: { ok: boolean | null; yes: string; no: string }) {
  if (ok === null) return <span className="text-muted-foreground">n/a</span>;
  return <span className={ok ? "text-patched" : "text-violation"}>{ok ? yes : no}</span>;
}

export function CompareViewer() {
  const firstId = SAMPLE_RESULTS[0]?.id ?? "";
  const [sampleId, setSampleId] = useState(firstId);
  const [text, setText] = useState(() => asText(firstId));
  const parsed = useMemo(() => parseResult(text), [text]);
  const summary = parsed.ok ? summarize(parsed.result) : null;

  const load = async (file: File | undefined) => {
    if (!file) return;
    setSampleId("custom");
    setText(await file.text());
  };

  return (
    <div
      className="space-y-4 rounded-md border border-border bg-card/90 p-4 sm:p-5"
      data-tool="compare"
    >
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <label className="min-w-0 max-w-full space-y-1">
          <span className="text-muted-foreground">Recorded result</span>
          <select
            value={sampleId}
            onChange={(e) => {
              setSampleId(e.target.value);
              if (e.target.value !== "custom") setText(asText(e.target.value));
            }}
            className="block w-full max-w-full rounded-sm border border-input bg-asphalt px-2.5 py-2 text-sm"
          >
            {SAMPLE_RESULTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            {sampleId === "custom" && <option value="custom">Pasted or loaded file</option>}
          </select>
        </label>
        <label className="min-w-0 max-w-full space-y-1">
          <span className="text-muted-foreground">Load a result.json</span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => void load(e.target.files?.[0])}
            className="block text-xs"
          />
        </label>
      </div>

      <details>
        <summary className="cursor-pointer text-xs text-muted-foreground">Paste JSON</summary>
        <textarea
          value={text}
          onChange={(e) => {
            setSampleId("custom");
            setText(e.target.value);
          }}
          spellCheck={false}
          aria-label="result.json"
          className="mt-2 h-48 w-full rounded-sm border border-input bg-asphalt p-2 font-mono text-[11px]"
        />
      </details>

      {!parsed.ok && (
        <p role="alert" className="text-sm text-violation">
          {parsed.error}
        </p>
      )}

      {summary && (
        <div className="space-y-3" data-testid="compare-summary">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Row</dt>
              <dd className="break-all font-mono text-xs">{summary.row}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Host</dt>
              <dd className="text-xs">{summary.host}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Commits</dt>
              <dd className="font-mono text-xs">
                {summary.baseCommit} to {summary.headCommit}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Repeats</dt>
              <dd className="text-xs">
                {summary.repeats} per side, minimum {MIN_REPEATS}:{" "}
                <Badge ok={summary.repeatsOk} yes="met" no="not met" />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Gain</dt>
              <dd className="font-mono-num text-lg text-patched">{num(summary.gain)}x</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Verdict</dt>
              <dd>
                <Badge ok={summary.pass} yes="pass" no="fail" />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                Outside noise
              </dt>
              <dd className="font-mono-num text-xs">
                {summary.outsideNoise} of {summary.measured} points
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                Failed checks
              </dt>
              <dd className={cn("break-words text-xs", summary.failed.length && "text-violation")}>
                {summary.failed.length ? summary.failed.join("; ") : "none"}
              </dd>
            </div>
          </dl>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-xs">
              <caption className="pb-2 text-left text-muted-foreground">
                Rates in {summary.unit} per second, per point
              </caption>
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  {[
                    "Point",
                    "Stock",
                    "Patched",
                    "Ratio",
                    "Judged",
                    "Noise band",
                    "Loss band",
                    "Peak VRAM change",
                    "CPU seconds",
                    "Checks",
                  ].map((h) => (
                    <th key={h} scope="col" className="px-2 py-1.5 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono-num">
                {summary.points.map((p) => (
                  <tr key={p.label} className="border-b border-border/50 align-top">
                    <th scope="row" className="px-2 py-1.5 text-left font-sans font-normal">
                      {p.label}
                      {p.headOnly && <span className="block text-stock">fits on patched only</span>}
                    </th>
                    <td className="px-2 py-1.5 text-stock">{num(p.baseRate, 0)}</td>
                    <td className="px-2 py-1.5 text-patched">{num(p.headRate, 0)}</td>
                    <td className="px-2 py-1.5">{p.ratio === null ? "-" : `${num(p.ratio)}x`}</td>
                    <td className="px-2 py-1.5">
                      {p.judged === null ? "-" : `${num(p.judged)}x`}
                      {p.judged !== null && (
                        <span className="block text-muted-foreground">
                          {p.outsideNoise ? "outside noise" : "within noise"}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      {p.noisePct === null ? "-" : `${num(p.noisePct, 1)}%`}
                    </td>
                    <td className="px-2 py-1.5">
                      <Badge ok={p.lossBand} yes="inside" no="outside" />
                    </td>
                    <td className="px-2 py-1.5">
                      {p.vramDeltaGib === null
                        ? "-"
                        : `${p.vramDeltaGib > 0 ? "+" : ""}${num(p.vramDeltaGib)} GiB`}
                    </td>
                    <td className="px-2 py-1.5">
                      {p.cpuSecondsBase === null || p.cpuSecondsHead === null
                        ? "-"
                        : `${num(p.cpuSecondsBase, 0)} to ${num(p.cpuSecondsHead, 0)}`}
                    </td>
                    <td className={cn("px-2 py-1.5", p.failedChecks.length && "text-violation")}>
                      {p.failedChecks.length ? p.failedChecks.join(", ") : "pass"}
                      {!p.repeatsOk && (
                        <span className="block text-violation">under {MIN_REPEATS} repeats</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
