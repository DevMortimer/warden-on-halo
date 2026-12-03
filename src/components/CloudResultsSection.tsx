import type { ReactNode } from "react";
import {
  AGENTS,
  BASETEN,
  GPU,
  GUARD,
  GUARD96,
  LAB,
  MUSE_STACK,
  NATIVE,
  OSMOSE,
  OSMOSE_7B,
  PARTNER_RUNS,
  REPLAY,
  SCALE,
  SIMD,
  VERIFIERS,
  type Card,
  type FigRef,
} from "@/data/cards";
import { FIXTURES } from "@/data/fixtures";
import { Fig } from "./Fig";
import { HwChip } from "./HwChip";
import { OsmoseCrossover } from "./OsmoseCrossover";

function Block({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="font-display text-2xl font-bold uppercase tracking-wide">{title}</h3>
      {sub && <p className="max-w-4xl text-sm text-muted-foreground">{sub}</p>}
      {children}
    </div>
  );
}

function CardView({
  title,
  hw,
  text,
  figs,
}: {
  title: string;
  hw: string | null;
  text: string;
  figs: FigRef[];
}) {
  return (
    <article className="space-y-2.5 rounded-md border border-border bg-card/90 p-4">
      <h4 className="flex flex-wrap items-center gap-2 font-display text-lg uppercase leading-tight tracking-wide">
        {title} {hw && <HwChip hw={hw} />}
      </h4>
      <p className="text-sm text-muted-foreground">{text}</p>
      <ul className="space-y-1.5">
        {figs.map(([id, label, tone]) => (
          <li key={id} className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Fig id={id} tone={tone ?? "neutral"} /> <span>{label}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

const Grid = ({ cards }: { cards: Card[] }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {cards.map(([title, hw, text, figs]) => (
      <CardView key={title} title={title} hw={hw} text={text} figs={figs} />
    ))}
  </div>
);

const th = "px-3 py-2 text-left text-xs font-normal uppercase tracking-wider text-muted-foreground";

function Table({
  head,
  children,
  foot,
}: {
  head: string[];
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            {head.map((h) => (
              <th key={h} scope="col" className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
        {foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  );
}

const rowTh = "px-3 py-2 text-left font-normal";

export function CloudResultsSection() {
  const { table, geo } = FIXTURES.cloud_cpu;
  const hastega = FIXTURES.hastega.table;
  return (
    <section aria-labelledby="cloud-h" className="space-y-10">
      <div>
        <h2 id="cloud-h" className="font-display text-4xl font-bold uppercase tracking-wide">
          Cloud results
        </h2>
        <p className="mt-1 max-w-4xl text-sm text-muted-foreground">
          Official runs on Hugging Face Jobs, Baseten, Modal, Colab and the Mistral, Nebius and
          OpenRouter APIs, plus the Hastega and Osmose receipts. Tap any number for its receipt.
        </p>
      </div>

      <Block
        title="Hastega: native data engine on 16 CPUs"
        sub={
          <>
            One C++ pass reads Parquet, tokenizes, packs and writes. Official compare.py on Hugging
            Face Jobs cpu-xl, stock Halo against Halo with Hastega, 3 repeats. Gains time the
            harness section only; from launch to exit, start-up included, runs are{" "}
            <Fig id={FIXTURES.hastega.launch} small /> faster.
          </>
        }
      >
        <Table head={["Model family", "EPYC host", "Second host"]}>
          {hastega.map((r) => (
            <tr key={r.family} className="border-b border-border/50">
              <th scope="row" className={rowTh}>
                {r.family}, {r.what}
              </th>
              <td className="px-3 py-2">
                {r.epyc ? (
                  <Fig id={r.epyc} tone="good" />
                ) : (
                  <span className="text-muted-foreground">not run</span>
                )}
              </td>
              <td className="px-3 py-2">
                {r.second ? (
                  <Fig id={r.second} tone="good" />
                ) : (
                  <span className="text-muted-foreground">not run</span>
                )}
              </td>
            </tr>
          ))}
        </Table>
        <Grid cards={SIMD} />
      </Block>

      <Block
        title="Osmose: one very long sequence on one GPU"
        sub="Tap a length to see stock PyTorch, save_on_cpu and Osmose on the same card. Batch 1, LoRA, random token ids: what fits and how long a step takes, not model quality. No GPU cluster was run; the comparison is with stock PyTorch on the same GPU."
      >
        <OsmoseCrossover />
        <Grid cards={[...OSMOSE, OSMOSE_7B]} />
      </Block>

      <Block
        title="Data preparation on 16 CPUs"
        sub={
          <>
            Hugging Face Jobs cpu-xl, official compare.py, 3 repeats. Output matches stock Halo
            token for token. <Fig id="cpu2-cpu-seconds" small /> fewer CPU-seconds.
          </>
        }
      >
        <Table
          head={["Model family", "Data preparation", "Tokenizing"]}
          foot={
            <tr>
              <th scope="row" className={rowTh}>
                Geometric mean
              </th>
              <td className="px-3 py-2">
                <Fig id={geo.dp} tone="good" />
              </td>
              <td className="px-3 py-2">
                <Fig id={geo.tok} tone="good" />
              </td>
            </tr>
          }
        >
          {table.map((r) => (
            <tr key={r.family} className="border-b border-border/50">
              <th scope="row" className={rowTh}>
                {r.family}
              </th>
              <td className="px-3 py-2">
                <Fig id={r.dp} />
              </td>
              <td className="px-3 py-2">
                <Fig id={r.tok} />
              </td>
            </tr>
          ))}
        </Table>
      </Block>

      <Block
        title="Training speed on H200"
        sub="Official compare.py sweeps, stock Halo against patched Halo."
      >
        <Grid cards={GPU} />
      </Block>

      <Block
        title="Trained coding agents"
        sub={
          <>
            127 held-out coding tasks, graded by tests the agent cannot edit. Weak models gain most
            from example fine-tuning first (
            <Fig id="ft-meta-solve" small />
            ). Strong ones lose ground that way (<Fig id="ft-mistral-sft" small />) and gain from
            rewards alone (
            <Fig id="ft-mistral-solve" small />
            ).
          </>
        }
      >
        <Grid cards={AGENTS} />
      </Block>

      <Block
        title="Halo-native fine-tunes, 3 seeds"
        sub={
          <>
            Trained with halo launch, scored on 381 held-out episodes per arm with vLLM 0.32.0. Weak
            models gain most from examples first (
            <Fig id="nft-meta-solve" small />
            ). Strong ones should skip them (<Fig id="nft-nemotron-composite" small />
            ).
          </>
        }
      >
        <Grid cards={NATIVE} />
      </Block>

      <Block
        title="H200 lab"
        sub="One fix, one speedup, one rejected idea, and a cheaper way to train agents."
      >
        <Grid cards={LAB} />
      </Block>

      <Block
        title="Verifier-trained fine-tunes"
        sub="Deterministic verifiers as rewards: examples first, then offline GRPO on the verifier score. Held-out and unseen-family results."
      >
        <Grid cards={VERIFIERS} />
      </Block>

      <Block
        title="Late-turn replay and repeat-call receipts"
        sub="Three hosted models, 32 unseen tasks, real pytest. One result did not help; the lease fixes its stalls, and a 2 x 2 shows the terse stub is the part to keep."
      >
        <Grid cards={REPLAY} />
      </Block>

      <Block
        title="Closed-loop guard at scale, and a live policy audit"
        sub="96 unseen episodes per arm on a 119B model, and 1,000 live White Circle verdicts on a smaller one."
      >
        <Grid cards={GUARD96} />
      </Block>

      <Block title="Muse Glimmer stacked patch on H200">
        <Grid cards={MUSE_STACK} />
      </Block>

      <Block
        title="Closed-loop guard"
        sub="Every tool call checked before it runs, on 3 frontier models, 36 tasks each, guard on and off."
      >
        <Grid cards={GUARD} />
      </Block>

      <Block title="Nebius, OpenRouter, Firecrawl and Modal">
        <Grid cards={PARTNER_RUNS} />
      </Block>

      <Block title="Scale audit and submission check">
        <Grid cards={SCALE} />
      </Block>

      <Block title="Baseten">
        <Grid cards={BASETEN.map(([title, text, figs]): Card => [title, "baseten", text, figs])} />
      </Block>
    </section>
  );
}
