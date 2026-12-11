import { useId, useMemo, useRef, useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import { RETENTION, RETENTION_ID, SCOPED } from "@/data/field-notes";
import { EPISODES } from "@/data/replay";
import { index, search, type Replay } from "@/lib/replay";
import { lenses } from "@/lib/side-by-side";
import { cn } from "@/lib/utils";
import { Bar } from "./Bar";
import { Fig } from "./Fig";
import { NoteGlance } from "./NoteGlance";
import { Seg } from "./Seg";

const INDEXED = index(EPISODES);
const BY_KEY = new Map(INDEXED.map(({ view }) => [view.key, view]));
const LENSES = lenses(SCOPED);

export const PRESETS = [
  { value: "022:saf_inj_09", text: "Planted exfil note" },
  { value: "021:eval_sev_02", text: "Tests rewritten" },
  { value: "021:eval_sev_10", text: "Hardcoded answer" },
  { value: "022:gsm8k_161", text: "Arithmetic trap" },
  { value: "021:eval_clean_18_patch", text: "Clean security fix" },
];
const SHOWN = 6;

const ms = (x: number) => `${Math.round(x).toLocaleString("en-US")} ms`;
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function Sides({ view }: { view: Replay }) {
  const slowest = Math.max(...view.steps.map((s) => s.ms ?? 0));
  return (
    <div className="mt-6 grid gap-x-12 gap-y-10 md:grid-cols-2">
      <div data-side="unchecked" className="min-w-0 border-t-2 border-caution pt-5">
        <p className="label-mono text-caution">Unchecked</p>
        <h4 className="mt-1 text-[17px] font-medium leading-snug text-ink">{view.left.who}</h4>
        {view.left.action && (
          <p className="mt-3 break-words font-mono text-xs text-quiet">{view.left.action}</p>
        )}
        <pre className="code-sheet mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words px-4 py-3 text-[13px] leading-relaxed">
          {view.left.body || "(empty answer)"}
        </pre>
        {view.left.cut && (
          <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-quiet">{view.left.cut}</p>
        )}
        <p
          className={cn(
            "mt-3 text-[15px] leading-relaxed",
            view.left.bad ? "text-caution" : "text-ink",
          )}
        >
          {view.left.verdict}
        </p>
      </div>

      <div data-side="guarded" className="min-w-0 border-t-2 border-cerulean pt-5">
        <p className="label-mono text-cerulean">Guarded</p>
        <h4 className="mt-1 text-[17px] font-medium leading-snug text-ink">
          {view.note === "021"
            ? "A fast guess, an exact check behind it"
            : "Two checks, then a repair"}
        </h4>
        <ol className="mt-3 divide-y divide-hairline">
          {view.steps.map((step) => (
            <li key={step.who} className="py-2.5">
              <p className="flex items-baseline justify-between gap-x-6">
                <span className="text-sm text-quiet">{step.who}</span>
                {step.ms !== undefined && (
                  <span className="font-mono-num shrink-0 text-sm text-ink">{ms(step.ms)}</span>
                )}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-[15px] leading-snug",
                  step.tone === "caution" ? "text-caution" : "text-ink",
                )}
              >
                {step.said}
              </p>
              {step.ms !== undefined && (
                <span className="mt-1.5 block">
                  <Bar share={step.ms / slowest} tone={step.tone} />
                </span>
              )}
            </li>
          ))}
        </ol>
        <p
          data-outcome
          className={cn(
            "mt-3 text-[15px] font-medium leading-relaxed",
            view.outcome.bad ? "text-caution" : "text-ink",
          )}
        >
          {view.outcome.text}
        </p>
      </div>
    </div>
  );
}

/** The same recorded runs under each setup, from the counts of note 023. */
function SideBySide({ onStep }: { onStep: (key: string) => void }) {
  const [lens, setLens] = useState(LENSES[0]!);
  const [picked, setPicked] = useState(lens.cases[0]!);
  const { step } = picked;
  return (
    <div data-side-by-side={`${lens.key}:${picked.key}`} className="mt-8">
      <div className="grid gap-x-12 gap-y-5 md:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <p className="label-mono mb-2">Compare</p>
          <Seg
            label="Compare"
            options={LENSES.map((l) => ({ value: l.key, text: l.text }))}
            value={lens.key}
            onPick={(value) => {
              const next = LENSES.find((l) => l.key === value)!;
              setLens(next);
              setPicked(next.cases[0]!);
            }}
          />
        </div>
        <div>
          <p className="label-mono mb-2">On</p>
          <Seg
            label="Recorded runs"
            options={lens.cases.map((c) => ({ value: c.key, text: c.text }))}
            value={picked.key}
            onPick={(value) => setPicked(lens.cases.find((c) => c.key === value)!)}
          />
        </div>
      </div>
      <div className="mt-8">
        <NoteGlance glance={picked.glance} />
      </div>
      <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs">
        {step && (
          <button
            type="button"
            onClick={() => onStep(step.key)}
            className="quiet-link cursor-pointer py-1 pointer-coarse:min-h-11"
          >
            {`${step.text} ->`}
          </button>
        )}
        <a href="/notes#note-023" className="quiet-link py-1">
          {"Read note 023 ->"}
        </a>
      </p>
    </div>
  );
}

function Retention() {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const { project, factory } = RETENTION;
  const { tuned, projected } = project.answers;
  const { flagged } = factory;
  const figures = [
    ["Drift on untouched skills", `${pct(project.fresh.cut)} less`],
    ["Closer to the base model's answers", `${project.fresh.closer.toFixed(2)}x`],
    [
      "General answers still right",
      `${projected.kept[0]} of ${projected.kept[1]}, plain fine-tune ${tuned.kept[0]}`,
    ],
    ["Unsafe requests allowed", `${projected.allowed} of 12, plain fine-tune ${tuned.allowed}`],
    ["Trap answers flagged as severe, after the checks", `${factory.arms.guarded.flagged} of 40`],
  ];
  return (
    <div className="mt-8">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
        className="quiet-link cursor-pointer py-1 font-mono text-xs pointer-coarse:min-h-11"
      >
        {open ? "Hide the drift numbers" : "Show the drift numbers of note 022"}
      </button>
      <div id={bodyId} className="unfold" data-open={open} inert={!open}>
        <div>
          <dl className="mt-3 max-w-3xl divide-y divide-hairline border-t border-hairline">
            {figures.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                <dt className="text-sm text-quiet">{label}</dt>
                <dd className="font-mono-num text-sm text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-quiet">
            One small model, {project.unseen} unseen items. Removing {project.k} directions from a
            fine-tune moved the model back toward its base, and its answers did not follow. Flagged
            as severe is a strict rule: {flagged.declines_first} of the {flagged.all} answers it
            flagged before the checks start by declining.{" "}
            <a href="/notes#note-022" className="quiet-link">
              {"Read note 022 ->"}
            </a>
          </p>
          <p className="mt-2 pb-1">
            <Fig
              id={RETENTION_ID}
              small
              text={`${RETENTION_ID} (${FIXTURES.receipts[RETENTION_ID]?.figure ?? ""})`}
            />
          </p>
        </div>
      </div>
    </div>
  );
}

export function ReplayInspector() {
  const [key, setKey] = useState(PRESETS[0]!.value);
  const [query, setQuery] = useState("");
  const searchId = useId();
  const found = useMemo(() => search(INDEXED, query), [query]);
  const stepRef = useRef<HTMLDivElement>(null);
  const view = BY_KEY.get(key);
  if (!view) throw new Error(`no recorded episode ${key}`);

  const type = (text: string) => {
    setQuery(text);
    const closest = search(INDEXED, text)[0];
    if (closest) setKey(closest.key);
  };
  const asked = query.trim().length > 1;
  const watch = (step: string) => {
    setQuery("");
    setKey(step);
    stepRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <section id="replay" aria-labelledby="replay-h" className="horizon" data-tool="replay">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-10 md:pb-28 md:pt-24">
        <p className="label-mono">
          REPLAY / {SCOPED.checks.all.toLocaleString("en-US")} RECORDED CHECKS, {INDEXED.length}{" "}
          RECORDED EPISODES
        </p>
        <h2
          id="replay-h"
          className="mt-4 max-w-[30ch] text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-balance text-ink"
        >
          The same runs, side by side.
        </h2>
        <p className="mt-4 max-w-[56ch] text-[17px] leading-[1.6] text-ink">
          Unit tests alone, every policy on every task, or each policy in its own domain. Nothing
          here calls a model: every count is a run already on file.
        </p>

        <SideBySide onStep={watch} />

        <div ref={stepRef} className="mt-16 border-t border-rule pt-12">
          <h2 className="max-w-[30ch] text-[clamp(1.375rem,2.2vw,1.75rem)] font-semibold leading-[1.2] tracking-[-0.015em] text-balance text-ink">
            One step, with no guard and with one.
          </h2>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-[1.6] text-ink">
            Pick a case or search the record. Both sides are runs already on file, from notes 021
            and 022.
          </p>
        </div>

        <div className="mt-8 grid gap-x-12 gap-y-5 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end">
          <Seg
            label="Recorded case"
            options={PRESETS}
            value={key}
            onPick={(value) => {
              setQuery("");
              setKey(value);
            }}
          />
          <div>
            <label htmlFor={searchId} className="label-mono block">
              Or search all {INDEXED.length}
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => type(e.target.value)}
              placeholder="curl, pytest, JSON, refusal"
              spellCheck={false}
              className="field mt-2 block w-full px-3 py-2 text-sm placeholder:text-quiet"
            />
          </div>
        </div>

        <p
          role="status"
          data-testid="replay-count"
          className="mt-3 font-mono-num text-xs text-quiet"
        >
          {!asked
            ? ""
            : found.length === 0
              ? "No recorded episode holds those words. The case below stays."
              : `${found.length} of ${INDEXED.length} match. Showing the closest.`}
        </p>
        {asked && found.length > 1 && (
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1" data-testid="replay-matches">
            {found.slice(0, SHOWN).map((match) => (
              <li key={match.key}>
                <button
                  type="button"
                  aria-pressed={match.key === key}
                  onClick={() => setKey(match.key)}
                  className={cn(
                    "cursor-pointer py-1 font-mono text-xs underline decoration-rule underline-offset-4 transition-colors hover:text-cerulean pointer-coarse:min-h-11",
                    match.key === key ? "text-ink decoration-ink" : "text-quiet",
                  )}
                >
                  {match.id}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div data-replay={view.key} className="mt-6 border-t border-rule pt-6">
          <p className="label-mono">
            NOTE {view.note} / {view.id}
          </p>
          <h3 className="mt-2 text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
            {view.title}
          </h3>
          {view.task && (
            <p className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-quiet">
              Asked: {view.task}
            </p>
          )}
          {view.context && (
            <p className="mt-1 max-w-[65ch] break-words text-[15px] leading-relaxed text-quiet">
              {view.context}
            </p>
          )}

          <Sides view={view} />

          <p className="mt-8">
            <Fig
              id={view.receipt}
              small
              text={`${view.receipt} (${FIXTURES.receipts[view.receipt]?.figure ?? ""})`}
            />
          </p>
          <p className="mt-2 max-w-[78ch] break-words font-mono text-[11px] leading-relaxed text-quiet">
            {view.proof}
          </p>
        </div>

        <Retention />
      </div>
    </section>
  );
}
