import type { ReactNode } from "react";
import { FIXTURES, RECEIPT_COUNT, type Receipt } from "@/data/fixtures";
import { Fig, type FigTone } from "./Fig";
import { HwChip } from "./HwChip";

const GROUPS: [title: string, test: (r: Receipt) => boolean][] = [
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

type Platform = {
  name: string;
  role: ReactNode;
  ids: [string, string][];
  status: "Measured" | "Ready";
};

const PLATFORMS: Platform[] = [
  {
    name: "Lovable",
    role: "This page: a React, Vite and TypeScript app built and edited in Lovable, with every number bundled as data. The only request it can make is the one to an endpoint you name in the playground.",
    ids: [],
    status: "Ready",
  },
  {
    name: "White Circle",
    role: "The reward during training: 11 live policies, a 60-run audit (96.7% caught, 93.6% F1, every reward hack caught), and 3 of 3 live tool-argument catches.",
    ids: [
      ["wc-hacking", "reward hacks caught"],
      ["wc-security", "hijacks caught"],
      ["wc-smoke", "live smoke catches"],
    ],
    status: "Measured",
  },
  {
    name: "Modal",
    role: "H200 and Blackwell B200 containers running the Halo images: start-up, halo launch, a bfloat16 check and volume round trip. Covered by credits, $0.00 billed.",
    ids: [["modal-b200", "B200 start"]],
    status: "Measured",
  },
  {
    name: "Baseten",
    role: "MicroVM sandboxes for agent episodes, hosted Muse Spark and 120B models for baselines, and decision models as a fast guard. Total spend $1.37.",
    ids: [
      ["baseten-microvm", "sandbox parity"],
      ["baseten-guard", "guard F1"],
      ["baseten-muse-spark", "Muse Spark solve"],
      ["guard-microvm", "closed-loop guard in microVMs"],
    ],
    status: "Measured",
  },
  {
    name: "Nebius Token Factory",
    role: "300 checked training examples from two teacher models, a 30-run audit by two judges, 84 Nemotron 3.5 baseline runs, and 276 comparison runs. Total spend $1.64.",
    ids: [
      ["nebius-tamper", "real tamper runs vetoed"],
      ["baseline-nemotron", "Nemotron 3.5 baseline"],
      ["dataset", "training examples"],
      ["nebius-inkling", "Inkling 2 Small two-step plants"],
    ],
    status: "Measured",
  },
  {
    name: "OpenRouter",
    role: "222 teacher examples, 336 live baseline runs across 4 model families (Qwen3, Gemma 4, gpt-oss 20B, Ministral 3), and 408 comparison runs with 0 API errors. Total spend $0.76.",
    ids: [
      ["baseline-gptoss20b", "gpt-oss 20B solve"],
      ["baseline-ministral3", "Ministral 3 tamper catch"],
      ["real-tamper", "live Qwen3 tamper runs"],
      ["honest-failure-credit", "tampering with credit for honest failure"],
      ["openrouter-inkling", "Inkling 2 Small two-step plants"],
    ],
    status: "Measured",
  },
  {
    name: "Firecrawl",
    role: "24 live searches that found 104 CVE, OWASP and Python security pages (about 80 credits), used to ground training and test tasks.",
    ids: [
      ["firecrawl-docs", "security pages"],
      ["firecrawl-grounding", "families grounded live"],
    ],
    status: "Measured",
  },
  {
    name: "Hugging Face",
    role: "Jobs: cpu-xl (16 CPUs) for the data preparation sweep, one H200 for the training sweeps and fine-tunes, two H200s to trace the Gemma 4 bug. Private Buckets held patches and results. $66.29 across the five run ledgers behind this page. Hub for models, datasets and the Space.",
    ids: [
      ["cpu2-dp-geomean", "data preparation"],
      ["h200-muse-speed", "Muse Glimmer training"],
      ["ft-meta-solve", "Muse Glimmer agent"],
    ],
    status: "Measured",
  },
];

export function LedgerSection() {
  const all = Object.values(FIXTURES.receipts);
  return (
    <section aria-labelledby="ledger-h" className="space-y-4">
      <div>
        <h2 id="ledger-h" className="font-display text-4xl font-bold uppercase tracking-wide">
          Every number, with its receipt
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          {RECEIPT_COUNT} receipts. Each names the hardware, the baseline, the accuracy check, the
          command and the raw JSON it came from, and its source file sha256 matches the recorded
          run.
        </p>
      </div>
      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
        {GROUPS.map(([title, test]) => (
          <div key={title} className="min-w-0 space-y-2">
            <h3 className="font-display text-xl uppercase tracking-wide">{title}</h3>
            <ul className="space-y-1.5">
              {all.filter(test).map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1 text-xs sm:grid-cols-[auto_1fr_auto]"
                >
                  <Fig id={r.id} small tone={"neutral" satisfies FigTone} />
                  <span className="text-muted-foreground">{r.claim}</span>
                  <span className="col-start-2 sm:col-start-3">
                    <HwChip hw={r.hw} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PlatformsSection() {
  return (
    <section id="platforms" aria-labelledby="platforms-h" className="space-y-4">
      <h2 id="platforms-h" className="font-display text-4xl font-bold uppercase tracking-wide">
        Platforms used
      </h2>
      <dl className="grid gap-4 md:grid-cols-2">
        {PLATFORMS.map((p) => (
          <div key={p.name} className="space-y-2 rounded-md border border-border bg-card/90 p-4">
            <dt className="flex items-center gap-2 font-display text-xl uppercase tracking-wide">
              {p.name}
              <span
                className={`rounded-sm border px-1.5 py-0.5 font-sans text-[10px] tracking-wider ${p.status === "Measured" ? "border-patched/50 text-patched" : "border-stock/50 text-stock"}`}
              >
                {p.status}
              </span>
            </dt>
            <dd className="space-y-2 text-sm text-muted-foreground">
              <p>{p.role}</p>
              {p.ids.length > 0 && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                  {p.ids.map(([id, label]) => (
                    <span key={id} className="inline-flex items-center gap-1.5">
                      <Fig id={id} small /> {label}
                    </span>
                  ))}
                </p>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Also used: OpenAI gpt-4.1-mini as a teacher for 1,075 training examples ($5.16).
      </p>
    </section>
  );
}
