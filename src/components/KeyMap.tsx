import { useId, useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import {
  type KeyFamily,
  type KeyMap as KeyMapData,
  type KeyMode,
  type KeyToken,
  type Tone,
} from "@/data/field-notes";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";
import { Seg } from "./Seg";

const VALUE: Record<Tone, string> = {
  muted: "text-ink",
  accent: "text-cerulean",
  caution: "text-caution",
};

const CHIP: Record<KeyToken["kind"], string> = {
  dead: "border-caution/25 bg-caution/10 text-caution",
  stop: "border-ink/60 text-ink",
  tool: "border-cerulean/60 text-cerulean",
  other: "border-hairline text-quiet",
};

const KINDS: [KeyToken["kind"], string][] = [
  ["dead", "one untrained direction"],
  ["tool", "written in training"],
  ["stop", "turn or stop control"],
  ["other", "other"],
];

/** Cells of every added token of a family whose weights were read: the dead ones in terracotta. */
function Cells({ family }: { family: KeyFamily }) {
  const { dead, of: total } = family.sink!;
  return (
    <span
      aria-hidden="true"
      data-cells={total}
      className="grid grid-cols-[repeat(50,minmax(0,1fr))] gap-px"
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("aspect-square", i < dead ? "bg-caution/80" : "bg-cerulean")} />
      ))}
    </span>
  );
}

function Track({ family, mode }: { family: KeyFamily; mode: KeyMode }) {
  if (mode === "live")
    return (
      <span className="flex flex-wrap gap-1">
        {family.stops.map((t) => (
          <span
            key={t.id}
            className="rounded-sm border border-caution/40 px-1.5 py-px font-mono text-xs leading-snug text-caution"
          >
            {t.text}
          </span>
        ))}
      </span>
    );
  if (!family.sink)
    return <span aria-hidden="true" className="block border-t border-dashed border-input" />;
  return (
    <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-hairline">
      <span
        className="block h-full rounded-full bg-caution transition-[width] duration-500 ease-drift"
        style={{ width: `${(family.sink.dead / family.sink.of) * 100}%` }}
      />
    </span>
  );
}

function Tokens({ list, first }: { list: KeyToken[]; first: number }) {
  const [picked, setPicked] = useState(first);
  const token = list.find((t) => t.id === picked)!;
  return (
    <div data-tokens>
      <ul className="flex flex-wrap gap-1" aria-label="Added tokens">
        {list.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              data-token={t.text}
              aria-pressed={t.id === picked}
              onClick={() => setPicked(t.id)}
              className={cn(
                "cursor-pointer rounded-sm border px-1.5 py-0.5 font-mono text-xs leading-snug transition-shadow pointer-coarse:min-h-9",
                CHIP[t.kind],
                t.id === picked && "ring-1 ring-ink ring-offset-1 ring-offset-alabaster",
              )}
            >
              {t.text}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-quiet">
        {KINDS.map(([kind, text]) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2 rounded-[1px] border", CHIP[kind])} />
            {text}
          </span>
        ))}
      </p>
      <p
        aria-live="polite"
        data-readout
        className="mt-3 border-t border-hairline pt-3 font-mono text-xs leading-relaxed text-ink"
      >
        {token.readout}
      </p>
    </div>
  );
}

/** A note's first read: each family's added tokens as dead keys, or its stop tokens as live wires. */
export function KeyMap({ map }: { map: KeyMapData }) {
  const captionId = useId();
  const [mode, setMode] = useState<KeyMode>("dead");
  const [track, setTrack] = useState(map.families[0]!.track);
  const family = map.families.find((f) => f.track === track)!;
  const m = map.modes[mode];

  return (
    <section data-keys={mode} aria-labelledby={captionId}>
      <p id={captionId} className="label-mono text-ink">
        {map.caption}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-rule pt-4">
        <Seg
          label="Show"
          options={(["dead", "live"] as const).map((k) => ({ value: k, text: map.modes[k].name }))}
          value={mode}
          onPick={setMode}
        />
        <p className="min-w-0 flex-1 basis-60 text-[0.8125rem] leading-snug text-quiet">{m.legend}</p>
      </div>

      <ul className="mt-3 divide-y divide-hairline border-t border-hairline" aria-label="Families">
        {map.families.map((f) => (
          <li key={f.track}>
            <button
              type="button"
              data-family={f.track}
              aria-pressed={f.track === track}
              onClick={() => setTrack(f.track)}
              className={cn(
                "grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-2.5 text-start transition-colors hover:bg-mist/70 sm:grid-cols-[12rem_minmax(0,1fr)_6.5rem] sm:px-2",
                f.track === track && "bg-mist",
              )}
            >
              <span
                className={cn(
                  "text-sm leading-snug",
                  f.track === track ? "font-medium text-ink" : "text-ink/80",
                )}
              >
                {f.model}
              </span>
              <span className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <Track family={f} mode={mode} />
              </span>
              <span className="font-mono-num text-end text-[0.8125rem] text-ink sm:col-start-3 sm:row-start-1">
                {mode === "dead"
                  ? f.deadValue
                  : f.stops.length === 1 ? "1 stop token" : `${f.stops.length} stop tokens`}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div
        data-family-panel={family.track}
        className="grid gap-x-10 gap-y-5 border-t border-rule pt-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-snug text-ink">{family.model}</h3>
          <div className="mt-3">
            {mode === "live" ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="Stop tokens">
                {family.stops.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-sm border border-caution/40 px-2 py-1 font-mono text-xs text-caution"
                  >
                    {t.text} <span className="text-quiet">{t.id}</span>
                  </li>
                ))}
              </ul>
            ) : family.track === map.tokens.track ? (
              <Tokens list={map.tokens.list} first={map.tokens.first} />
            ) : family.sink ? (
              <Cells family={family} />
            ) : (
              <p className="text-[0.8125rem] leading-snug text-quiet">
                Tokenizer, stop tokens and data read; weights not.
              </p>
            )}
          </div>
        </div>
        <dl className="divide-y divide-hairline border-t border-hairline lg:border-t-0">
          {family.facts[mode].map((fact) => (
            <div key={fact.label} className="py-2.5 first:pt-0 max-lg:first:pt-2.5">
              <div className="flex items-baseline justify-between gap-x-4">
                <dt className="text-[0.8125rem] leading-snug text-quiet">{fact.label}</dt>
                <dd
                  className={cn(
                    "font-mono-num shrink-0 text-[0.9375rem] font-medium",
                    VALUE[fact.tone ?? "muted"],
                  )}
                >
                  {fact.value}
                </dd>
              </div>
              {fact.note && (
                <dd className="mt-0.5 text-[0.8125rem] leading-snug text-quiet">{fact.note}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <p className="max-w-[65ch] text-[0.9375rem] leading-relaxed text-ink">{m.verdict}</p>
        <p className="mt-3">
          <Fig
            id={m.receipt}
            small
            text={`${m.receipt} (${FIXTURES.receipts[m.receipt]?.figure ?? ""})`}
          />
        </p>
      </div>
    </section>
  );
}
