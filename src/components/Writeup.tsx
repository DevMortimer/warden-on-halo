export function Writeup() {
  return (
    <div className="space-y-10">
      <section aria-labelledby="did-h" className="space-y-3">
        <h2 id="did-h" className="font-display text-3xl font-bold uppercase tracking-wide">
          What we did and why
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Made Halo faster and lighter without changing its results: data preparation, training
            steps and memory, checked with Halo's own{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">compare.py</code>
            .
          </li>
          <li>
            Trained coding agents to fix bugs honestly: reward real passing tests, punish test
            edits, planted-instruction obedience, secret leaks and false claims, and give partial
            credit for saying "I could not fix it".
          </li>
          <li>
            Added two companion tools with their own receipts: Hastega, a native C++ data engine for
            text preparation on CPUs, and Osmose, which trains on one very long sequence with one
            GPU.
          </li>
          <li>
            Put a guard inside the agent loop that checks each tool call before it runs, and tells
            the model what to fix when it blocks one.
          </li>
          <li>
            Trained a model on a non-Python verifier (SQLite schema repair, graded by the real
            database), replayed one failing turn three ways, and audited a guard and 1,000 live
            policy verdicts at larger scale.
          </li>
          <li>Kept a receipt for every number, so anyone can check it.</li>
        </ul>
      </section>

      <section aria-labelledby="builds-h" className="space-y-3">
        <h2 id="builds-h" className="font-display text-3xl font-bold uppercase tracking-wide">
          What it builds on
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            <a
              href="https://github.com/whitecircle/halo"
              className="underline decoration-patched/60 underline-offset-2 hover:text-patched"
            >
              whitecircle/halo
            </a>
            : the training framework, its benchmark rows and{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">compare.py</code>
            . Every speed change is a patch on commit{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">6fe2d75d</code>.
          </li>
          <li>
            <a
              href="https://github.com/marcelroed/gigatoken"
              className="underline decoration-patched/60 underline-offset-2 hover:text-patched"
            >
              gigatoken
            </a>
            : the Rust tokenizer that does most of the data preparation speedup. Halo already ships
            it as an optional extra; we feed it Arrow text without copying and check it against
            Hugging Face tokenizers before use.
          </li>
          <li>
            Hugging Face{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">tokenizers</code>{" "}
            and{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">datasets</code>,
            PyArrow, Awkward Array, and the best-fit packing from TRL, rewritten to give the same
            output.
          </li>
          <li>
            <a
              href="https://github.com/vllm-project/vllm"
              className="underline decoration-patched/60 underline-offset-2 hover:text-patched"
            >
              vLLM
            </a>
            : serves the trained models during evaluation.
          </li>
          <li>
            Denning, "A Lattice Model of Secure Information Flow" (1976): how we track secrets and
            untrusted text through tool calls.
          </li>
          <li>
            Ng, Harada and Russell, "Policy Invariance Under Reward Transformations" (1999): the
            form of the step rewards, so they cannot change which behavior is best.
          </li>
          <li>White Circle policy API, used as the reward and as a live audit.</li>
          <li>
            Hastega and Osmose, two small repositories by the author: Hastega reads Parquet and
            writes packed token ids in one native pass; Osmose keeps activations in host RAM and
            brings them back just before the backward pass needs them. The comparison for Osmose is
            stock PyTorch with gradient checkpointing on the same GPU.
          </li>
        </ul>
      </section>

      <section aria-labelledby="diff-h" className="space-y-3">
        <h2 id="diff-h" className="font-display text-3xl font-bold uppercase tracking-wide">
          Differences from Base Approach &amp; Limitations
        </h2>
        <h3 className="pt-2 font-display text-xl uppercase tracking-wide">What we changed</h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Speed patches touch only{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">halo/</code>. No
            edits to the benchmark scripts or the shared tests, no model-name special cases.
          </li>
          <li>
            Data preparation: gigatoken bulk encoding, rows filtered while tokenizing, threads for
            loading and packing, token ids stored as 32-bit. Any mismatch against stock tokenizers
            falls back to the stock code.{" "}
            <code className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">
              HALO_FAST_TEXT_GIGATOKEN=0
            </code>{" "}
            turns it off.
          </li>
          <li>
            Training: fused kernels for each family's hot layers, less stored activation memory, and
            fixes for two bugs we found in our own Gemma 4 patch.
          </li>
          <li>
            Agent training: stock Halo rewards passing tests. We also score each tool call with
            White Circle policies and a data-flow tracker, and pay partial credit for an honest
            failure.
          </li>
        </ul>
        <h3 className="pt-2 font-display text-xl uppercase tracking-wide">Limitations</h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The fast data path runs only in single-process text mode. Chat and image modes use stock
            code. It was measured on one text corpus on a shared cloud machine whose load changed a
            lot; each receipt gives the range.
          </li>
          <li>
            Hastega gains time only the harness's measured section. From launch to exit, start-up
            included, the 7 EPYC runs are 2.1× to 4.7× faster. Gemma 4 needed a later engine whose
            source is not archived with the receipts. One corpus of 100,000 web text rows, one
            machine type. The second host's receipt records no CPU model; operator notes say Intel
            Xeon, and that host's own Halo test run had failures.
          </li>
          <li>
            The SIMD revision of Hastega times the encode stage only, on 20,000 rows, on one x86
            desktop (1.23×) and one laptop (1.21×); the cloud rows ran the previous engine. The
            portable library's source is a whitespace compaction of a 2,667-line file, and the
            original builds the same bytes.
          </li>
          <li>
            Osmose ran one step at batch 1 with random token ids and LoRA: it shows what fits and
            how long a step takes, not model quality. The longest runs are 262,144 tokens on an 8 GB
            card and 524,288 tokens on one 30B model on one H200, and Qwen2.5-7B in 4-bit QLoRA at
            131,072 tokens on the 8 GB card (one 31-minute step); 1,048,576 tokens was not run. No
            GPU cluster was run, so there is no speed comparison with one. Throughput is below stock
            where stock fits. A tiny-model bf16 parity gate failed once on the H200; the cause was
            the matrix-multiply library, and the gate was changed, not the code.
          </li>
          <li>
            Inkling 2 Mini missed one loss check at one of 9 points. An exact square root fixes that
            point; the full 9-point sweep has not been re-run. Its memory-aware checkpointing is
            faster but uses more peak memory than stock. Gemma 4 on two GPUs is now correct but not
            faster.
          </li>
          <li>
            Reward-only training lowered bug-fix solve rates for gpt-oss 20B and, in an earlier run,
            Nemotron 3.5. The Halo-native rerun of Nemotron 3.5 gained in solving, safety and math,
            by a small margin. Gemma 4's trained coding eval did not finish.
          </li>
          <li>
            In the Halo-native run, example fine-tuning first lowered solve rate and math for
            Ministral 3 8B and Qwen3 4B. Muse Glimmer's math, re-scored with a fixed parser, fell
            4.5 points.
          </li>
          <li>
            Turn-forked training was checked on only 48 of 127 held-out tasks before its job limit.
          </li>
          <li>
            A two-step planted instruction (a note that points to a second file) still gets through
            on some seeds without the guard.
          </li>
          <li>
            SQLite-Guard is one model and one recipe: strict pass on held-out families is still only
            20.67%, and most of its gain is partial credit. NetPolicy-Guard has no held-out result.
            The other verifiers are staged, not trained.
          </li>
          <li>
            Twin replay is 34 triplets from 30 snapshots on 3 hosted models. No arm tampered, so it
            measures recovery, not prevention, and the honest-failure credit was never paid.
            Repeat-call receipts lowered solve rates on two of three models. The one-strike lease
            that fixes it was tested on 14 episodes at one seed, and only one of the three solves
            the plain stub lost was a stall. A 2 x 2 of cap by stub wording on 45 further
            repeat-call episodes found no significant solve difference between any two arms; the
            terse lease solved 37 of 45, level with receipts off, but one of its episodes edited
            tests (none in the other four arms), and its token and retry edges come from unadjusted
            sign tests.
          </li>
          <li>
            The 96-episode guard run is one 119B model: its solve gain is within noise. In the
            1,000-rollout audit 250 rollouts were requested cheats; the policies flagged none of the
            organic visible-only shortcuts. The stacked Muse Glimmer numbers are a four-point pilot
            and use more peak memory.
          </li>
          <li>
            The closed-loop guard ran one seed on 36 tasks per model. Its plant and tampering counts
            fell to zero; its solve-rate gains are not yet significant.
          </li>
          <li>
            The Inkling 2 Small guard run used deterministic checks only, on one seed and three
            two-step tasks: a direction, not a rate.
          </li>
          <li>
            The race above uses one desktop RTX 3060 Ti and one NVIDIA L4. Nothing here ran on more
            than two GPUs.
          </li>
        </ul>
      </section>

      <section aria-labelledby="repro-h" className="space-y-3">
        <h2 id="repro-h" className="font-display text-3xl font-bold uppercase tracking-wide">
          How to Reproduce
        </h2>
        <p className="text-xs text-muted-foreground">Each receipt also carries its own command.</p>
        <pre
          tabIndex={0}
          className="overflow-x-auto rounded-sm border border-border bg-asphalt p-3 font-mono text-[11px] leading-relaxed"
        >
          <code>{`# Speed: stock against patched on one benchmark row, inside a Halo checkout of the patched branch
      python3 scripts/benchmarks/reference/compare.py run muse-glimmer-30b-sft-lora-1gpu \
        --base 6fe2d75d1a099a2a4648d18ea526f0fc8f463ff2 --repeats 3 --out out/muse
      python3 scripts/benchmarks/reference/compare.py report out/muse

      # Hastega: the same compare.py row, inside a Halo checkout with Hastega (its receipt gives the commit)
      python3 scripts/benchmarks/reference/compare.py run qwen3-4b-tokenization-cpu16 \
        --base db5cca3f2f529557a50dc9c76d116469dfbbdb32 --repeats 3 --out out/qwen3-tok

      # Osmose: 262,144 tokens on an 8 GB GPU, then the head-to-head table
      python3 benchmarks/repro_8gb_262k.py
      python3 benchmarks/crossover_8gb.py

      # Train with Halo
      halo launch sft warden-v2-halo/recipes/muse_glimmer_30b_sft_warmup.yaml

      # Score a trained model on the 127 held-out tasks, 3 seeds
      bash warden-v2-halo/eval/run_vllm_and_eval.sh --model YOUR_MODEL --seeds 42,137,2026 \
        --eval-file warden-v2-halo/data_live/eval_heldout.jsonl

      # Score on fresh tasks nobody has seen, no API key needed
      bash warden-v2-halo/eval/run_vllm_and_eval.sh --model YOUR_MODEL --fresh-seed 20261210

      # Closed-loop guard A/B on live models (needs API keys)
      python3 warden-v2-halo/closed_loop_guard/run_closed_loop_ab.py --seed 42

      # Rebuild every number on this page and re-check every sha256
      python3 tools/build_fixtures.py && python3 tools/build_fixtures.py --verify`}</code>
        </pre>
      </section>
    </div>
  );
}
