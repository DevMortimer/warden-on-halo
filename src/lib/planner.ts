import { FIXTURES, type OsmoseLength } from "@/data/fixtures";

const GIB = 2 ** 30;

export interface Dims {
  layers: number;
  hidden: number;
  source: string;
  /** Layer boundaries a recorded Osmose run kept in host RAM, where it kept fewer than all. */
  hostBoundaries?: number;
}

export interface Family {
  id: string;
  label: string;
  modelId: string;
  /** Halo example this family's recipe follows. */
  example: string;
  assistantTemplate: string;
  chatTemplate?: string;
  /** Present only where the Halo example trains an adapter. */
  lora?: { r: number; targets: string[] | string };
  /** False where Liger has no applier for the model class and the Halo example turns it off. */
  liger?: false;
  /** From the text tower of each release's config.json, so no family asks for typed sizes. */
  dims: Dims;
}

const ATTENTION_MLP = ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"];
const config = (repo: string) => `config.json of ${repo}`;

/** The seven model families of the Halo competition. */
export const FAMILIES: Family[] = [
  {
    id: "qwen3",
    label: "Qwen3 4B",
    modelId: "Qwen/Qwen3-4B-Instruct-2507",
    example: "examples/sft/qwen3/qwen3-4b-ultrachat-lora.yaml",
    assistantTemplate: "<|im_start|>assistant\n",
    lora: { r: 64, targets: ATTENTION_MLP },
    dims: { layers: 36, hidden: 2560, source: config("Qwen/Qwen3-4B-Instruct-2507") },
  },
  {
    id: "ministral3",
    label: "Ministral 3 8B",
    modelId: "mistralai/Ministral-3-8B-Instruct-2512-BF16",
    example: "examples/sft/ministral3/ministral3-8b-ultrachat-full.yaml",
    assistantTemplate: "[/INST]",
    liger: false,
    dims: {
      layers: 34,
      hidden: 4096,
      source: config("mistralai/Ministral-3-8B-Instruct-2512-BF16"),
    },
  },
  {
    id: "gptoss",
    label: "gpt-oss 20B",
    modelId: "openai/gpt-oss-20b",
    example: "examples/sft/gptoss/gptoss-20b-multinode-ep.yaml",
    assistantTemplate: "<|start|>assistant<|channel|>final<|message|>",
    chatTemplate: "jinja-templates/gpt-oss/gpt-oss-multiturn.jinja",
    dims: { layers: 24, hidden: 2880, source: config("openai/gpt-oss-20b") },
  },
  {
    id: "gemma4",
    label: "Gemma 4 26B-A4B",
    modelId: "google/gemma-4-26B-A4B-it",
    example: "examples/sft/gemma4/gemma4-26b-a4b-ultrachat-ep.yaml",
    assistantTemplate: "<|turn>model\n",
    dims: { layers: 30, hidden: 2816, source: config("google/gemma-4-26B-A4B-it") },
  },
  {
    id: "muse",
    label: "Muse Glimmer 30B-A3B",
    modelId: "meta-models/Muse-Glimmer-30B",
    example: "examples/sft/muse_glimmer/muse-glimmer-30b-ultrachat-lora.yaml",
    assistantTemplate: "<|start|>assistant",
    chatTemplate: "jinja-templates/muse-glimmer/muse-glimmer-reasoning-effort.jinja",
    liger: false,
    lora: {
      r: 64,
      targets:
        ".*language_model\\.layers\\.\\d+\\.(self_attn\\.(original_attention\\.)?(q_proj|k_proj|v_proj|o_proj)|mlp\\.(gate_proj|up_proj|down_proj))",
    },
    dims: {
      layers: 52,
      hidden: 6656,
      source: config("meta-models/Muse-Glimmer-30B"),
      // 42.25 GiB of pinned host RAM at 262,144 tokens and 84.50 GiB at 524,288 are 13 boundaries.
      hostBoundaries: 13,
    },
  },
  {
    id: "nemotron",
    label: "Nemotron 3.5 Lightning 30B-A3B",
    modelId: "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16",
    example: "examples/sft/nemotron_h/nemotron-3.5-lightning-ep8-lora.yaml",
    assistantTemplate: "<|im_start|>assistant\n",
    lora: {
      r: 32,
      targets: [
        "q_proj",
        "k_proj",
        "v_proj",
        "o_proj",
        "in_proj",
        "out_proj",
        "up_proj",
        "down_proj",
      ],
    },
    dims: {
      layers: 52,
      hidden: 2688,
      source: config("nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16"),
    },
  },
  {
    id: "inkling2",
    label: "Inkling 2 Mini",
    modelId: "thinkingmachines/Inkling-2-Mini",
    example: "examples/sft/inkling2/inkling2-mini-1gpu-lora.yaml",
    assistantTemplate: "<|message_model|>",
    lora: {
      r: 64,
      targets:
        ".*language_model\\.layers\\.\\d+\\.self_attn\\.(q_proj|k_proj|v_proj|relative_position_bias|o_proj)\\.linear",
    },
    dims: { layers: 24, hidden: 2304, source: config("thinkingmachines/Inkling-2-Mini") },
  },
];

export interface Gpu {
  id: string;
  label: string;
  count: number;
  gibEach: number;
  /** Key of the measured Osmose device in the receipts, when one exists. */
  measured?: string;
}

export const GPUS: Gpu[] = [
  { id: "3060ti", label: "8 GB RTX 3060 Ti", count: 1, gibEach: 8, measured: "3060ti" },
  { id: "pro6000", label: "RTX PRO 6000 96 GB", count: 1, gibEach: 96 },
  { id: "h200", label: "1x H200", count: 1, gibEach: 139.8, measured: "h200" },
  { id: "h200x8", label: "8x H200", count: 8, gibEach: 139.8 },
];

export const SEQ_LENGTHS = [4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288];

export type Mode = "sft" | "grpo";

/** One bf16 layer-boundary activation per layer: layers x tokens x hidden x 2 bytes. */
export function checkpointGib(dims: Pick<Dims, "layers" | "hidden">, tokens: number): number {
  return (dims.layers * tokens * dims.hidden * 2) / GIB;
}

/** What Osmose moves to host RAM: every boundary, unless a recorded run shows it kept fewer. */
export function hostGib(dims: Dims, tokens: number): number {
  return checkpointGib({ ...dims, layers: dims.hostBoundaries ?? dims.layers }, tokens);
}

export interface Plan {
  checkpointGib: number;
  hostGib: number;
  stockFits: boolean;
  headroomGib: number;
  measured: { device: string; model: string; row: OsmoseLength } | null;
}

export function plan(gpu: Gpu, dims: Dims, tokens: number): Plan {
  const gib = checkpointGib(dims, tokens);
  const device = FIXTURES.osmose.devices.find((d) => d.id === gpu.measured);
  const row = device?.lengths.find((l) => Number(l.len.replace(/,/g, "")) === tokens);
  return {
    checkpointGib: gib,
    hostGib: hostGib(dims, tokens),
    stockFits: gib < gpu.gibEach,
    headroomGib: gpu.gibEach - gib,
    measured: device && row ? { device: device.label, model: device.model, row } : null,
  };
}

const num = (v: number) => String(v);

export function buildRecipe(
  family: Family,
  mode: Mode,
  gpu: Gpu,
  tokens: number,
  adapter: boolean,
): string {
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l);
  const lora = adapter && mode === "sft" ? family.lora : undefined;

  add(
    `# ${mode === "sft" ? "SFT" : "Offline GRPO"}: ${family.label}${lora ? " LoRA" : ""}, ${gpu.label}, ${tokens.toLocaleString("en-US")} tokens.`,
  );
  add(`# Follows ${family.example} in the Halo repository.`, "", "# --- Model ---");
  add(`model_name_or_path: ${family.modelId}`);
  if (family.liger === false) add("use_liger_kernel: false");
  if (family.id === "gemma4") add("attn_implementation: sdpa");

  add("", "# --- Dataset ---");
  if (mode === "sft") {
    add("dataset:", "- HuggingFaceH4/ultrachat_200k@train_sft", "conversation_field: messages");
    add(`assistant_message_template: ${JSON.stringify(family.assistantTemplate)}`);
    if (family.chatTemplate) add(`chat_template: ${family.chatTemplate}`);
    add("test_size: 0.01");
  } else {
    add("dataset:", `- path/to/${family.id}_offline_grpo.jsonl`, "test_size: 0.05");
    add("", "# --- Offline GRPO ---", "loss_type: dapo", "initial_min_log_prob: -0.5");
    if (family.chatTemplate) add(`chat_template: ${family.chatTemplate}`);
  }

  if (lora) {
    add(
      "",
      "# --- LoRA ---",
      "use_peft: true",
      `lora_r: ${num(lora.r)}`,
      `lora_alpha: ${num(lora.r * 2)}`,
    );
    if (typeof lora.targets === "string") add(`lora_target_modules: '${lora.targets}'`);
    else add("lora_target_modules:", ...lora.targets.map((t) => `- ${t}`));
  } else {
    add("", "# --- Weights ---", "use_peft: false");
  }

  add("", "# --- Training ---", "per_device_train_batch_size: 1", "per_device_eval_batch_size: 1");
  add("num_train_epochs: 1.0", `gradient_accumulation_steps: ${num(gpu.count === 1 ? 16 : 8)}`);
  add("gradient_checkpointing_kwargs:", "  use_reentrant: false");
  add(
    `learning_rate: ${lora ? "1.0e-04" : "5.0e-06"}`,
    "lr_scheduler_type: cosine",
    "warmup_steps: 10",
  );

  add("", "# --- Sequence length ---");
  if (mode === "sft") {
    add(`max_length: ${num(tokens)}`, "packing: true");
  } else {
    const prompt = 512;
    add(
      `max_prompt_length: ${num(prompt)}`,
      `max_completion_length: ${num(Math.max(tokens - prompt, 512))}`,
    );
  }

  add("", "# --- Output and logging ---", `output_dir: checkpoints/${mode}-${family.id}`);
  add("save_total_limit: 2", "save_only_model: true", "logging_steps: 1");
  add("generate_eval_examples: false", "report_to: none", "dataloader_num_workers: 4");
  if (mode === "grpo") add("remove_unused_columns: false", "dataloader_drop_last: true");

  return lines.join("\n") + "\n";
}

export function launchCommand(mode: Mode, gpu: Gpu): string {
  const target = mode === "sft" ? "sft" : "grpo/offline";
  return `halo launch ${target} recipe.yaml${gpu.count > 1 ? ` -n ${gpu.count}` : ""}`;
}
