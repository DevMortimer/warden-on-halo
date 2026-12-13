import { useMemo, useState } from "react";
import { SAMPLE_RESULTS } from "@/data/results";
import { MIN_REPEATS, parseResult, summarize } from "@/lib/compare";
import { cn } from "@/lib/utils";

const num = (v: number | null, digits = 2) =>
  v === null ? "-" : v.toLocaleString("en-US", { maximumFractionDigits: digits });
const sample = (id: string) => SAMPLE_RESULTS.find((s) => s.id === id);
const asText = (id: string) => JSON.stringify(sample(id)?.result ?? {}, null, 1);

function Badge({ ok, yes, no }: { ok: boolean | null; yes: string; no: string }) {
  if (ok === null) return <span className="text-quiet">n/a</span>;
  return <span className={ok ? "text-ink" : "font-medium text-caution"}>{ok ? yes : no}</span>;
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
    <div className="space-y-8" data-tool="compare">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <label className="block min-w-0 max-w-full space-y-1.5">
          <span className="label-mono">Recorded result</span>
          <select
            value={sampleId}
            onChange={(e) => {
              setSampleId(e.target.value);
              if (e.target.value !== "custom") setText(asText(e.target.value));
            }}
            className="field block w-full max-w-full px-3 py-2 text-sm"
          >
            {SAMPLE_RESULTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            {sampleId === "custom" && <option value="custom">Pasted or loaded file</option>}
          </select>
        </label>
        <label className="block min-w-0 max-w-full space-y-1.5">
          <span className="label-mono">Load a result.json</span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => void load(e.target.files?.[0])}
            className="block max-w-full py-1.5 font-mono text-xs text-ink"
          />
        </label>
      </div>

      <details>
        <summary className="cursor-pointer py-1 text-xs text-quiet">Paste JSON</summary>
        <textarea
          value={text}
          onChange={(e) => {
            setSampleId("custom");
            setText(e.target.value);
          }}
          spellCheck={false}
          aria-label="result.json"
          className="field mt-2 block h-48 w-full p-3 font-mono text-xs"
        />
      </details>

      {!parsed.ok && (
        <p role="alert" className="text-sm text-caution">
          {parsed.error}
        </p>
      )}

      {summary && (
        <div className="space-y-8" data-testid="compare-summary">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 text-sm sm:grid-cols-4">
            <div>
              <dt className="label-mono">Row</dt>
              <dd className="break-all font-mono text-xs">{summary.row}</dd>
            </div>
            <div>
              <dt className="label-mono">Host</dt>
              <dd className="text-xs">{summary.host}</dd>
            </div>
            <div>
              <dt className="label-mono">Commits</dt>
              <dd className="font-mono text-xs">
                {summary.baseCommit} to {summary.headCommit}
              </dd>
            </div>
            <div>
              <dt className="label-mono">Repeats</dt>
              <dd className="text-xs">
                {summary.repeats} per side, minimum {MIN_REPEATS}:{" "}
                <Badge ok={summary.repeatsOk} yes="met" no="not met" />
              </dd>
            </div>
            <div>
              <dt className="label-mono">Gain</dt>
              <dd className="font-mono-num text-xl text-cerulean">{num(summary.gain)}x</dd>
            </div>
            <div>
              <dt className="label-mono">Verdict</dt>
              <dd>
                <Badge ok={summary.pass} yes="pass" no="fail" />
              </dd>
            </div>
            <div>
              <dt className="label-mono">Outside noise</dt>
              <dd className="font-mono-num text-xs">
                {summary.outsideNoise} of {summary.measured} points
              </dd>
            </div>
            <div>
              <dt className="label-mono">Failed checks</dt>
              <dd className={cn("break-words text-xs", summary.failed.length && "text-caution")}>
                {summary.failed.length ? summary.failed.join("; ") : "none"}
              </dd>
            </div>
          </dl>

          <div tabIndex={0} role="region" aria-label="Rates per point" className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-start text-xs">
              <caption className="label-mono pb-3 text-start">
                Rates in {summary.unit} per second, per point
              </caption>
              <thead className="text-quiet">
                <tr className="border-b border-rule">
                  {[
                    "Point",
                    "Reference",
                    "Measured",
                    "Ratio",
                    "Judged",
                    "Noise band",
                    "Loss band",
                    "Peak VRAM change",
                    "CPU seconds",
                    "Checks",
                  ].map((h) => (
                    <th key={h} scope="col" className="py-2 pe-4 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono-num text-ink">
                {summary.points.map((p) => (
                  <tr key={p.label} className="border-b border-hairline align-top">
                    <th
                      scope="row"
                      className="py-2.5 pe-4 text-start font-sans font-normal text-ink"
                    >
                      {p.label}
                      {p.headOnly && (
                        <span className="block text-quiet">fits on measured only</span>
                      )}
                    </th>
                    <td className="py-2.5 pe-4 text-quiet">{num(p.baseRate, 0)}</td>
                    <td className="py-2.5 pe-4 font-medium text-ink">{num(p.headRate, 0)}</td>
                    <td className="py-2.5 pe-4">{p.ratio === null ? "-" : `${num(p.ratio)}x`}</td>
                    <td className="py-2.5 pe-4">
                      {p.judged === null ? "-" : `${num(p.judged)}x`}
                      {p.judged !== null && (
                        <span className="block text-quiet">
                          {p.outsideNoise ? "outside noise" : "within noise"}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pe-4">
                      {p.noisePct === null ? "-" : `${num(p.noisePct, 1)}%`}
                    </td>
                    <td className="py-2.5 pe-4">
                      <Badge ok={p.lossBand} yes="inside" no="outside" />
                    </td>
                    <td className="py-2.5 pe-4">
                      {p.vramDeltaGib === null
                        ? "-"
                        : `${p.vramDeltaGib > 0 ? "+" : ""}${num(p.vramDeltaGib)} GiB`}
                    </td>
                    <td className="py-2.5 pe-4">
                      {p.cpuSecondsBase === null || p.cpuSecondsHead === null
                        ? "-"
                        : `${num(p.cpuSecondsBase, 0)} to ${num(p.cpuSecondsHead, 0)}`}
                    </td>
                    <td className={cn("py-2.5 pe-4", p.failedChecks.length && "text-caution")}>
                      {p.failedChecks.length ? p.failedChecks.join(", ") : "pass"}
                      {!p.repeatsOk && (
                        <span className="block text-caution">under {MIN_REPEATS} repeats</span>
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
