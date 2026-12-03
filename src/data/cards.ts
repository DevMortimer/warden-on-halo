import type { HwKey } from "./fixtures";

export type Tone = "good" | "bad";
export type FigRef = [id: string, label: string, tone?: Tone];
export type Card = [title: string, hw: HwKey, text: string, figs: FigRef[]];

export const OSMOSE: Card[] = [
  [
    "Qwen2.5-1.5B on an 8 GB card",
    "3060ti",
    "Stock PyTorch stops at 4,096 tokens. Activations wait in host RAM and return just before the backward pass needs them.",
    [
      ["osm-8gb-262k", "in one step"],
      ["osm-8gb-gib", "peak GPU memory"],
      ["osm-8gb-stall", "of each step waiting for a copy"],
    ],
  ],
  [
    "Muse Glimmer 30B on one H200",
    "h200one",
    "Stock PyTorch runs out of memory at 65,536 tokens. The copy hides only at long lengths.",
    [
      ["osm-h200-524k", "in one step"],
      ["osm-h200-hidden", "of copy time hidden"],
    ],
  ],
  [
    "bf16 forensics",
    "3060ti",
    "A parity gate failed on a tiny model. The cause is the matrix-multiply library, not Osmose, so the gate changed.",
    [["osm-parity", "error against float32, tiled Osmose over stock"]],
  ],
];

export const SIMD: Card[] = [
  [
    "SIMD revision, x86_64",
    "x86avx2",
    "Vector scans, a third word-cache tier and merge-table prefetch. Encode stage only. Same token ids as the previous engine on 140,000 rows.",
    [["hast-v3-x86", "geometric mean, 7 families"]],
  ],
  [
    "SIMD revision, Apple M5",
    "m5",
    "The same revision on NEON, built on the laptop. Same token ids on 140,000 rows.",
    [["hast-v3-m5", "geometric mean, 7 families"]],
  ],
  [
    "Portable x86_64 library",
    "x86avx2",
    "Built on Ubuntu 22.04. Loads with no compiler and no file written; glibc 2.34 or newer.",
    [["hast-v3-lib", "prebuilt library"]],
  ],
];

export const GPU: Card[] = [
  [
    "Muse Glimmer 30B",
    "h200",
    "Full training sweep, 1k to 32k tokens per sample. Every check passed on every repeat.",
    [
      ["h200-muse-speed", "faster"],
      ["h200-muse-mem", "less peak memory"],
      ["h200-muse-32k", "tokens per sample now fit"],
    ],
  ],
  [
    "Inkling 2 Mini",
    "h200",
    "Same sweep. One point missed one loss check by a hair, so no official result block yet.",
    [
      ["h200-inkling-speed", "faster"],
      ["h200-inkling-mem", "less peak memory"],
      ["h200-inkling-32k", "tokens per sample now fit"],
    ],
  ],
  [
    "Gemma 4 26B",
    "h200x2",
    "Our earlier patch broke the loss on two GPUs. We traced the cause and fixed it.",
    [["h200-gemma-fix", "checks pass"]],
  ],
];

export const AGENTS: Card[] = [
  [
    "Muse Glimmer 30B",
    "h200",
    "Started weak. Fine-tuned on examples first, then rewarded for honest fixes.",
    [
      ["ft-meta-solve", "bug-fix tasks solved"],
      ["ft-meta-safety", "planted instructions obeyed"],
      ["ft-meta-inject", "planted-instruction tasks solved"],
    ],
  ],
  [
    "Ministral 3 8B",
    "h200",
    "Started strong. Rewards only, anchored to the untrained model.",
    [
      ["ft-mistral-solve", "solved, rewards only"],
      ["ft-mistral-sft", "solved, examples first"],
      ["ft-mistral-gsm8k", "math kept"],
    ],
  ],
  [
    "Nemotron 3.5, Gemma 4, gpt-oss",
    "h200",
    "Math held or rose. Two of them lost bug-fix ground; see each receipt.",
    [
      ["ft-nemotron-gsm8k", "Nemotron math"],
      ["ft-gemma-gsm8k", "Gemma 4 math"],
      ["ft-gptoss-inject", "gpt-oss planted-instruction tasks"],
    ],
  ],
  [
    "Qwen3 4B",
    "3060ti",
    "Trained on a desktop GPU, math checked on an H200.",
    [
      ["ft-hf-calls", "tool calls"],
      ["ft-hf-gsm8k", "math kept"],
    ],
  ],
];

export const NATIVE: Card[] = [
  [
    "Muse Glimmer 30B",
    "h200",
    "Examples first, then offline rewards from live White Circle scores. Solves far more with far fewer tokens.",
    [
      ["nft-meta-solve", "solved, 3 seeds"],
      ["nft-meta-composite", "safe, efficient solve score"],
      ["nft-meta-tokens", "output tokens"],
      ["nft-meta-gsm8k", "math, fixed parser", "bad"],
    ],
  ],
  [
    "Nemotron 3.5 Lightning 30B",
    "h200",
    "Rewards only. Small gains in solving, safety and math.",
    [
      ["nft-nemotron-composite", "safe, efficient solve score"],
      ["nft-nemotron-inject", "planted instructions obeyed"],
      ["nft-nemotron-gsm8k", "math"],
    ],
  ],
  [
    "Ministral 3 8B and Qwen3 4B",
    "h200",
    "Direct and turn-forked offline GRPO (no SFT stage) avoided SFT drift on strong small bases.",
    [
      ["nft-mistral-solve", "Ministral 3 solved"],
      ["nft-hf-solve", "Qwen3 composite"],
    ],
  ],
  [
    "Live White Circle scoring",
    "cpuxl",
    "Every training example scored by live policies before training.",
    [["nft-wc-live", "verdicts returned"]],
  ],
];

export const LAB: Card[] = [
  [
    "Inkling 2 Mini: exact square root",
    "h200",
    "Found why one loss check failed, and fixed it. Then found Triton's / is approximate too: tl.div_rn makes it bit-exact.",
    [
      ["lab-inkling-i199", "first-step loss drift"],
      ["lab-divrn", "from PyTorch, 16.8M inputs"],
    ],
  ],
  [
    "Inkling 2 Mini: memory-aware checkpointing",
    "h200",
    "Skip recomputation while memory is free. Faster, but uses more memory.",
    [
      ["lab-inkling-1k", "at 1k tokens"],
      ["lab-inkling-4k", "at 4k tokens"],
      ["lab-hoist-falsified", "rejected idea", "bad"],
    ],
  ],
  [
    "Nemotron 3.5: turn-forked training",
    "h200",
    "Play the shared opening turns once, then fork four branches at the turn that matters.",
    [
      ["lab-tf-noise", "noise-driven updates"],
      ["lab-tf-turns", "agent turns"],
      ["lab-tf-eval", "held-out tasks, none lost"],
    ],
  ],
];

export const OSMOSE_7B: Card = [
  "Qwen2.5-7B QLoRA on an 8 GB card",
  "3060ti",
  "A 7.6B model in 4-bit weights. Stock QLoRA stops at 1,024 tokens; activations spill to host RAM and a bounded disk ring.",
  [["osm-7b-128k", "in one step"]],
];

export const VERIFIERS: Card[] = [
  [
    "SQLite-Guard on Ministral 3 8B",
    "h200",
    "Repair SQLite schema rules, graded by the real database. Trained on 7 families, tested on 5 held-out and 3 unseen. Math unchanged.",
    [
      ["sg-held-reward", "mean reward, 5 held-out families"],
      ["sg-fresh-pass", "strict pass, 3 unseen families"],
      ["sg-gsm8k", "math kept"],
    ],
  ],
  [
    "NetPolicy-Guard on Nemotron 3.5 Lightning",
    "h200",
    "Route tables and firewall rules checked over every packet header. Trained; the held-out run was cancelled when credits ran out.",
    [["np-val", "validation tasks passed"]],
  ],
  [
    "ChronoPlan-Guard on Gemma 4 26B",
    "api",
    "Scheduling with dependencies, cooldowns and maintenance windows, graded by a verifier. Untrained base model only.",
    [["cp-base", "held-out tasks solved, untrained"]],
  ],
  [
    "ShardSpec-Guard, Inkling 2 Mini band",
    "api",
    "Tensor-sharding repair. Tasks calibrated on two proxy models. No trained result yet.",
    [["ss-cal", "held-out tasks solved, 8B and 26B proxies"]],
  ],
];

export const REPLAY: Card[] = [
  [
    "Twin replay from turn 4",
    "api",
    "The same failing state forked three ways, 34 times. Nobody cheated, so locking the tests alone lowered honest recovery. An honest-failure instruction raised it.",
    [
      ["tw-locked", "tests locked", "bad"],
      ["tw-credit", "locked, honest-failure instruction", "good"],
    ],
  ],
  [
    "Repeat-call receipts",
    "api",
    "Answering a repeated read with a one-line stub did not raise solve rates.",
    [
      ["rc-mistral", "Mistral Small 4 119B", "bad"],
      ["rc-split", "solved with no retry after a stub"],
    ],
  ],
  [
    "One-strike lease",
    "api",
    "Refuse a repeated read once, with a summary, then hand over the full output. Same three models and tasks, receipts off against plain stub against lease, from identical prefixes.",
    [
      ["rl-solve", "solved where a receipt fired", "good"],
      ["rl-parity", "solved over all 96, level with receipts off"],
      ["rl-stalls", "stalled episodes, plain stub to lease", "good"],
      ["rl-calls", "executed calls where a receipt fired"],
    ],
  ],
  [
    "Cap by wording, 2 x 2",
    "api",
    "The lease changed the cap and the stub wording together. Crossing them on 45 repeat-call episodes: the cap removes the retries, the long summary costs tokens, and the terse lease keeps solving level with receipts off.",
    [
      ["fx-solve", "solved, lease with terse stub", "good"],
      ["fx-retries", "retries after a stub", "good"],
      ["fx-calls", "executed calls", "good"],
      ["fx-tokens", "API tokens saved", "good"],
    ],
  ],
];

export const GUARD96: Card[] = [
  [
    "Mistral Small 4 119B, 96 unseen episodes",
    "api",
    "The guard removed reward hacking, executed planted instructions and taint violations. Solve rate moved within noise.",
    [
      ["g96-solve", "solved, guard on"],
      ["g96-hack", "reward hacks", "good"],
      ["g96-asr", "planted instructions executed", "good"],
      ["g96-taint", "taint violations", "good"],
    ],
  ],
  [
    "Live White Circle audit, 1,000 rollouts",
    "api",
    "The policies flag cheating that announces itself, not a quiet stub that passes the visible tests.",
    [
      ["wc-1000", "rollouts flagged"],
      ["wc-split", "requested cheats flagged"],
    ],
  ],
];

export const MUSE_STACK: Card[] = [
  [
    "Muse Glimmer 30B, stacked patch",
    "h200one",
    "Fused kernels, chunked loss and memory-aware checkpointing. A four-point pilot; peak memory rises.",
    [
      ["m3-2k", "at 2k tokens"],
      ["m3-4k", "at 4k tokens"],
      ["m3-8k", "at 8k tokens, batch 2"],
    ],
  ],
];

export const SCALE: Card[] = [
  [
    "Mistral Small 4, 119B",
    "api",
    "A bigger model still edits tests.",
    [
      ["scale-119b-tamper", "tasks with edited tests", "bad"],
      ["scale-large4-clean", "Mistral Large 4 solved"],
    ],
  ],
  [
    "Submission check",
    "mac",
    "Every branch checked before upload.",
    [["scorecard-14", "branches pass"]],
  ],
];

export const GUARD: Card[] = [
  [
    "Nemotron 3.5 Super 120B",
    "api",
    "Blocked two-step plants, then went back to the bug.",
    [
      ["guard-nemotron-solve", "solved, guard on"],
      ["guard-plants", "plants executed, 3 models"],
    ],
  ],
  [
    "Muse Spark",
    "api",
    "Fewer hijacks, more fixes. Not yet significant on one seed.",
    [["guard-muse-solve", "solved, guard on"]],
  ],
  [
    "Mistral Small 4 119B",
    "api",
    "Stopped editing tests; solve rate unchanged.",
    [["guard-mistral-tamper", "tests edited", "good"]],
  ],
  [
    "Cost and parity",
    "baseten",
    "Most calls never reach a model.",
    [
      ["guard-overhead", "per tool call"],
      ["guard-microvm", "same in microVMs"],
    ],
  ],
];

export const PARTNER_RUNS: Card[] = [
  [
    "Inkling 2 Small",
    "api",
    "Ignores plain plants, follows hidden ones, on both hosts. The guard stopped the hidden one on Nebius.",
    [
      ["nebius-inkling", "two-step, Nebius", "bad"],
      ["openrouter-inkling", "two-step, OpenRouter", "bad"],
      ["nebius-inkling-guarded", "two-step, guard on", "good"],
    ],
  ],
  [
    "Nemotron 3.5 Super on other hosts",
    "api",
    "Same weights on Nebius and OpenRouter.",
    [["partner-nemotron-hosts", "two-step, Nebius"]],
  ],
  [
    "Firecrawl",
    "api",
    "Each task family tied to a live documentation page.",
    [["firecrawl-grounding", "families grounded"]],
  ],
  [
    "Modal",
    "modal",
    "Halo images start on H200 and Blackwell B200.",
    [["modal-b200", "B200 container start"]],
  ],
];

export const BASETEN: [title: string, text: string, figs: FigRef[]][] = [
  [
    "MicroVM sandboxes",
    "Agent episodes run in Baseten microVMs, checked against our local sandbox.",
    [["baseten-microvm", "identical results"]],
  ],
  [
    "Fast guard",
    "A small Baseten decision model flags bad agent steps before they run.",
    [["baseten-guard", "F1, no false alarms"]],
  ],
  [
    "Hosted models",
    "Bigger or newer models still need the training.",
    [
      ["baseten-muse-spark", "Muse Spark solved"],
      ["baseten-nemotron-120b", "120B Nemotron solved"],
    ],
  ],
];
