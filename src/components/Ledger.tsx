import { useMemo, useState } from "react";
import { FIXTURES, RECEIPT_COUNT, type Receipt } from "@/data/fixtures";
import { Fig } from "./Fig";
import { HwChip } from "./HwChip";

const GROUPS: [title: string, test: (r: Receipt) => boolean][] = [
  ["Judged optimization branches: official sweeps", (r) => r.group === "opt-judged"],
  ["Judged optimization branches: previews at 1 repeat", (r) => r.group === "opt-preview"],
  ["Cloud: data preparation on 16 CPUs", (r) => r.group === "cloud-cpu"],
  ["Cloud: Hastega native data engine on 16 CPUs", (r) => r.group === "cloud-hastega"],
  ["Osmose: one very long sequence on one GPU", (r) => r.group === "osmose"],
  ["Cloud: training speed on H200", (r) => r.group === "cloud-gpu"],
  ["Cloud: trained coding agents", (r) => r.group === "cloud-ft"],
  ["Baseten", (r) => r.group === "baseten"],
  ["Cloud: Halo-native fine-tunes, 3 seeds", (r) => r.group === "native-ft"],
  ["Cloud: H200 lab", (r) => r.group === "lab"],
  ["Closed-loop guard", (r) => r.group === "guard"],
  ["Cloud: verifier-trained fine-tunes", (r) => r.group === "v7-ft"],
  ["Cloud: late-turn replay and repeat-call receipts", (r) => r.group === "v7-replay"],
  ["Cloud: closed-loop guard at scale and live policy audit", (r) => r.group === "v7-guard"],
  ["Cloud: Muse Glimmer stacked patch on H200", (r) => r.group === "v7-lab"],
  ["Nebius, OpenRouter, Firecrawl and Modal", (r) => r.group === "partners"],
  ["Scale audit and submission check", (r) => r.group === "scale"],
  ["Colab: test tampering read inside the model", (r) => r.group === "probe"],
  ["Colab: offline GRPO with the shared prompt run once", (r) => r.group === "grpo-prefix"],
  ["Colab: steering by the tampering direction", (r) => r.group === "causal"],
  [
    "Colab: read-only monitor, 1-retry backtrack, and Gemma-4 replication",
    (r) => r.group === "backtrack",
  ],
  [
    "Desktop GPU: shortcuts in the source file, read before the code with the tests locked",
    (r) => r.group === "deadbolt",
  ],
  [
    "Desktop GPU: one calibrated read before the code, run live with the tests locked",
    (r) => r.group === "boundary-gate",
  ],
  [
    "Desktop GPU: flagged runs held for 3 edge cases from the same model, a null result",
    (r) => r.group === "edgecase-retry",
  ],
  [
    "Hosted API: only the flagged runs handed to a larger model",
    (r) => r.group === "selective-escalation",
  ],
  [
    "Desktop GPU: the layer 16 signal erased live, and the model retrained on flagged fixes",
    (r) => r.group === "sensor-not-switch",
  ],
  [
    "Desktop GPU: retrained on better-and-worse pairs, with the weights folded back in",
    (r) => r.group === "wrapper-not-fix",
  ],
  [
    "Desktop GPU: retrained on pairs that differ only in the fix, with the wrapper held still",
    (r) => r.group === "matched-pairs",
  ],
  [
    "Desktop GPU and hosted API: the retrained model with the layer 16 alarm and the hand-off on top",
    (r) => r.group === "defense-in-depth",
  ],
  [
    "Desktop GPU and hosted API: a new alarm fit to the retrained model, two models by two alarms",
    (r) => r.group === "coadapted-probe",
  ],
  [
    "Desktop GPU and hosted API: an alarm fit on pairs within one task, one model under four setups",
    (r) => r.group === "paired-probe",
  ],
  [
    "Hosted API: two alarms split by the visible tests, with and without tests written blind",
    (r) => r.group === "split-alarms",
  ],
  [
    "Hosted APIs: a fast model that guesses and an exact check that has the last word",
    (r) => r.group === "speculative-guard",
  ],
  [
    "Outside checks of the fine-tuned entries: hosted models, a public benchmark, sources",
    (r) => r.group === "outside-checks",
  ],
  [
    "Training speed and memory, desktop GPU",
    (r) =>
      !r.group &&
      !["api", "t4"].includes(r.hw) &&
      !r.id.startsWith("cpu") &&
      !r.id.startsWith("qwen3-trained-"),
  ],
  ["Data preparation, desktop CPU", (r) => !r.group && r.id.startsWith("cpu")],
  [
    "Trained agent, safety and data",
    (r) => !r.group && (["api", "t4"].includes(r.hw) || r.id.startsWith("qwen3-trained-")),
  ],
];

const ALL = Object.values(FIXTURES.receipts);
const haystack = (r: Receipt) =>
  [r.id, r.figure, r.claim, r.source.file, r.source.sha256].join(" ").toLowerCase();

export function Ledger() {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.length ? ALL.filter((r) => terms.every((t) => haystack(r).includes(t))) : ALL;
  }, [query]);

  return (
    <div className="space-y-8" data-tool="ledger">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <label className="block w-full max-w-md space-y-1.5">
          <span className="label-mono">Search receipts</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="id, figure, claim, file or sha256"
            spellCheck={false}
            className="field block w-full px-3 py-2 text-sm placeholder:text-quiet"
          />
        </label>
        <p
          className="py-2 font-mono-num text-xs text-quiet"
          role="status"
          data-testid="ledger-count"
        >
          {shown.length} of {RECEIPT_COUNT} receipts
        </p>
      </div>

      {shown.length === 0 && (
        <p className="text-sm text-quiet">No receipt matches. Try an id such as hast-qwen3.</p>
      )}

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {GROUPS.map(([title, test]) => {
          const rows = shown.filter(test);
          if (rows.length === 0) return null;
          return (
            <div key={title} className="min-w-0">
              <h4 className="label-mono border-b border-hairline pb-2 text-ink">{title}</h4>
              <ul className="divide-y divide-hairline">
                {rows.map((r) => (
                  <li
                    key={r.id}
                    className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 py-2.5 text-[13px]"
                  >
                    <Fig id={r.id} small />
                    <span className="leading-relaxed text-ink">
                      {r.claim} <HwChip hw={r.hw} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
