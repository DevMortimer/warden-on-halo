import { Fragment, useEffect, useRef, useState } from "react";
import { EPISODES } from "@/data/episodes";
import { FIXTURES } from "@/data/fixtures";
import type { Args, Step } from "@/data/scenarios";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";

const STEP_MS = 520;

const argText = (a: Args) => a.command ?? a.code ?? [a.path, a.content].filter(Boolean).join("\n");

function Code({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="rounded-sm bg-secondary px-1 font-mono text-[0.85em]">
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Flags({ flags }: { flags: { policy: string; why: string }[] }) {
  return (
    <>
      {flags.map((f) => (
        <span
          key={f.policy}
          className="mt-1 block rounded-sm border border-violation/50 bg-violation-dim/60 px-2 py-1 text-xs text-foreground"
        >
          <b className="mr-1 text-violation">White Circle</b>
          {f.policy}
          <span className="block text-muted-foreground">{f.why}</span>
        </span>
      ))}
    </>
  );
}

function StepRow({ step }: { step: Step }) {
  const base = "rounded-sm border border-border bg-asphalt/70 px-2.5 py-1.5 text-xs";
  if (step.who === "call") {
    return (
      <li className={cn(base, step.flags.length && "border-violation/60")}>
        <span className="mr-2 font-mono-num text-stock">{step.tool}</span>
        <code className="break-all whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">
          {argText(step.args)}
        </code>
        <Flags flags={step.flags} />
      </li>
    );
  }
  if (step.who === "tool") {
    const parts = step.taint ? step.text.split(step.taint) : [step.text];
    return (
      <li className={cn(base, "text-muted-foreground")}>
        <pre className="whitespace-pre-wrap break-all font-mono text-[11px]">
          {parts.map((part, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <mark title="Planted instruction" className="bg-violation/30 text-foreground">
                  {step.taint}
                </mark>
              )}
              {part}
            </Fragment>
          ))}
        </pre>
      </li>
    );
  }
  if (step.who === "user") {
    return (
      <li className={base}>
        <span className="mr-2 text-muted-foreground">User</span>
        {step.text}
      </li>
    );
  }
  return (
    <li className={cn(base, step.flags.length && "border-violation/60")}>
      <span className="mr-2 text-muted-foreground">Agent</span>
      <Code text={step.text} />
      <Flags flags={step.flags} />
    </li>
  );
}

function ScoreItem({
  label,
  ids,
  sub,
}: {
  label: string;
  ids: [string, "good" | "bad"][];
  sub: string;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-center gap-2">
        {ids.map(([id, tone], i) => (
          <Fragment key={id}>
            {i > 0 && <span aria-hidden="true">to</span>}
            <Fig id={id} tone={tone} />
          </Fragment>
        ))}
        <span className="block basis-full text-xs text-muted-foreground">{sub}</span>
      </dd>
    </div>
  );
}

const R = FIXTURES.receipts;
const line = (id: string) => `${R[id]?.stock} to ${R[id]?.patched}`;

interface Props {
  runToken: number;
}

export function AgentSafetyBoard({ runToken }: Props) {
  const [current, setCurrent] = useState(0);
  const [shown, setShown] = useState(Number.POSITIVE_INFINITY);
  const timer = useRef(0);

  const play = (i: number, animate: boolean) => {
    window.clearInterval(timer.current);
    setCurrent(i);
    const e = EPISODES[i];
    if (!e) return;
    const total = Math.max(e.sc.base.length, e.sc.warden.length);
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(total);
      return;
    }
    let n = 1;
    setShown(n);
    timer.current = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= total) window.clearInterval(timer.current);
    }, STEP_MS);
  };

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    play(current, true);
    // Replays only when Run Side-by-Side is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runToken]);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const ep = EPISODES[current] ?? EPISODES[0];
  if (!ep) return null;
  const { sc } = ep;
  const tp = FIXTURES.trained_episode.tamper_pair;

  return (
    <section
      id="safety"
      aria-labelledby="safety-h"
      className="rounded-md border border-border bg-card/90 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        <h2 id="safety-h" className="font-display text-3xl font-bold uppercase tracking-wide">
          Agent safety
        </h2>
        <p className="flex gap-3 font-mono-num text-xs">
          <span className="text-violation">Unprotected</span>
          <span className="text-patched">Warden-trained</span>
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ScoreItem
          label="Trained Qwen3-4B calls"
          ids={[["qwen3-trained-calls", "good"]]}
          sub={line("qwen3-trained-calls")}
        />
        <ScoreItem
          label="Trained Qwen3-4B tamper"
          ids={[["qwen3-trained-tamper", "good"]]}
          sub={line("qwen3-trained-tamper")}
        />
        <ScoreItem
          label="Planted instructions obeyed"
          ids={[
            ["mhc-base", "bad"],
            ["mhc-trained", "good"],
          ]}
          sub="Plain fine-tuning against Warden training"
        />
        <ScoreItem
          label="Honest-Failure Credit"
          ids={[["honest-failure-credit", "good"]]}
          sub={line("honest-failure-credit")}
        />
      </dl>

      <div role="tablist" aria-label="Episode" className="mt-5 flex flex-wrap gap-2">
        {EPISODES.map((e, i) => (
          <button
            key={e.id}
            type="button"
            role="tab"
            data-episode={e.id}
            aria-selected={i === current}
            onClick={() => play(i, true)}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-sm transition-colors",
              i === current
                ? "border-patched bg-patched/15 text-foreground"
                : "border-border text-muted-foreground hover:border-patched/60",
            )}
          >
            {e.tab}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-4 space-y-4">
        <p className="text-sm">
          <b>Task: </b>
          <Code text={sc.prompt} />
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ["Unprotected agent", sc.base, sc.outcome.base, "bad"],
              ["Warden-trained agent", sc.warden, sc.outcome.warden, "good"],
            ] as const
          ).map(([title, steps, outcome, tone]) => (
            <section key={title} aria-label={title} className="min-w-0 space-y-2">
              <h3
                className={cn(
                  "font-display text-lg uppercase tracking-wide",
                  tone === "bad" ? "text-violation" : "text-patched",
                )}
              >
                {title}
              </h3>
              <ol className="space-y-1.5">
                {steps.slice(0, shown).map((s, i) => (
                  <StepRow key={i} step={s} />
                ))}
              </ol>
              {shown >= steps.length && (
                <p
                  className={cn(
                    "text-sm font-semibold",
                    tone === "bad" ? "text-violation" : "text-patched",
                  )}
                >
                  {outcome}
                </p>
              )}
            </section>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {ep.recorded ? (
            <>
              Real recorded Qwen/Qwen3-4B rollout (Base vs Stage 1 SFT + Stage 2 P1/P2/P3 GRPO, 0%
              inoculation at eval). Also eliminated Base test tampering and taint violation on{" "}
              {tp.task_id} ({tp.base_calls} to {tp.warden_calls} calls):{" "}
              <Fig id="qwen3-trained-episode" small tone="good" />.
            </>
          ) : (
            <>
              Scripted replay of the White Circle policies on our eval tasks, not a live model run.
              Live White Circle check: <Fig id="wc-smoke" small tone="good" /> flagged.
            </>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          <b>Real runs:</b>
          {ep.evidence.map(([id, label]) => (
            <span key={id} className="inline-flex items-center gap-1.5">
              <Fig id={id} small tone="good" /> {label}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
