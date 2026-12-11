import { useEffect, useId, useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import { type FieldNote as Note, type NoteMoment, type NoteRow } from "@/data/field-notes";
import { bundledSource } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { Bar } from "./Bar";
import { Fig } from "./Fig";
import { KeyMap } from "./KeyMap";
import { LiminalArt } from "./LiminalArt";
import { NoteGlance } from "./NoteGlance";
import { NoteLead } from "./NoteLead";
import { VerifyButton } from "./Sha256Check";

/** The head and the body of a note sit on the same two columns. */
const COLUMNS = "mx-auto grid max-w-6xl gap-x-12 px-5 sm:px-10 md:grid-cols-[9rem_minmax(0,1fr)]";

const FOLD =
  "inline-flex cursor-pointer items-center rounded-sm border border-input px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:border-ink min-h-11";

function Row({ row }: { row: NoteRow }) {
  return (
    <li className="grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <p className="text-[15px] leading-snug text-ink">{row.label}</p>
        {row.detail && <p className="mt-1 text-sm leading-relaxed text-quiet">{row.detail}</p>}
      </div>
      <div className="space-y-2">
        {row.receipt ? (
          <Fig id={row.receipt} text={row.value} className="text-[15px]" />
        ) : (
          <p className="font-mono-num text-[15px] font-medium text-ink">{row.value}</p>
        )}
        {row.before !== undefined && <Bar share={row.before} tone="muted" />}
        {row.bar !== undefined && <Bar share={row.bar} tone={row.tone ?? "accent"} />}
        {row.cheated !== undefined && <Bar share={row.cheated} tone="caution" />}
      </div>
    </li>
  );
}

/** Moments in the order they happen, each with its own measured rows. */
function Timeline({ moments }: { moments: NoteMoment[] }) {
  return (
    <ol className="ml-1 mt-6 border-l border-rule" data-timeline>
      {moments.map((m) => (
        <li key={m.when} className="relative pb-6 pl-6 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute -left-[4.5px] top-1.5 size-2 rounded-full bg-ink"
          />
          <p className="label-mono text-ink">{m.when}</p>
          <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-quiet">{m.what}</p>
          <ul className="mt-1 divide-y divide-hairline">
            {/* Two runs of one task share a label, so a moment's rows are keyed by their place. */}
            {m.rows.map((row, i) => (
              <Row key={i} row={row} />
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/** `reader` is the study alone in the reader's column: unfolded, with no page gutters of its own. */
export function FieldNote({ note, reader = false }: { note: Note; reader?: boolean }) {
  const [open, setOpen] = useState(reader);
  const columns = cn(COLUMNS, reader && "px-0 sm:px-0 md:grid-cols-1");
  const bodyId = useId();
  const headId = useId();
  const anchor = `note-${note.no}`;

  // A link to the note lands on its figures, not on a folded head.
  useEffect(() => {
    const unfold = () => {
      if (window.location.hash === `#${anchor}`) setOpen(true);
    };
    const follow = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest(`a[href="#${anchor}"]`))
        setOpen(true);
    };
    unfold();
    window.addEventListener("hashchange", unfold);
    document.addEventListener("click", follow);
    return () => {
      window.removeEventListener("hashchange", unfold);
      document.removeEventListener("click", follow);
    };
  }, [anchor]);

  const words = (
    <>
      <p className="mt-6 max-w-[65ch] text-[17px] leading-[1.65] text-ink">{note.summary}</p>
      {note.scope && (
        <p data-scope className="mt-4 max-w-[65ch] text-sm leading-relaxed text-ink">
          <span className="label-mono mr-2 text-ink">Honest scope</span>
          {note.scope}
        </p>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
        className={cn(FOLD, "mt-8")}
      >
        {open ? "Close field note" : "Read field note ->"}
      </button>
    </>
  );

  const first = note.glance ? (
    <NoteGlance glance={note.glance} />
  ) : note.keys ? (
    <KeyMap map={note.keys} />
  ) : note.lead ? (
    <NoteLead lead={note.lead} />
  ) : null;

  return (
    <article
      id={anchor}
      aria-labelledby={headId}
      data-note={note.no}
      className={cn(!reader && "horizon")}
    >
      {/* The plate stays behind the head only, so the unfolded figures always sit on clean paper.
          On a phone it also stops short of the label row above and the link below: only slate
          ink is dark enough to sit on it. */}
      <div className="relative">
        <LiminalArt
          lazy
          name={anchor}
          className={cn(
            "inset-x-0 opacity-[0.18] [--drift:24px] md:inset-y-0 md:left-auto md:w-[62%] md:opacity-30",
            reader ? "bottom-10 top-10" : "bottom-24 top-36",
          )}
        />
        <div className={cn(columns, "relative gap-y-6 pb-8", reader ? "pt-2" : "pt-32 md:pt-44")}>
          <dl className={cn("label-mono flex gap-x-6", !reader && "md:block md:space-y-1")}>
            <dt className="sr-only">Note</dt>
            <dd className="text-ink">{note.no}</dd>
            <dt className="sr-only">Date</dt>
            <dd>{note.date}</dd>
            <dt className="sr-only">Subject</dt>
            <dd>{note.tag}</dd>
          </dl>

          <div className="min-w-0">
            <h2
              id={headId}
              className="max-w-[30ch] text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-balance text-ink"
            >
              {note.headline}
            </h2>
            {!first && words}
          </div>
        </div>
      </div>

      {/* The first read comes right after the headline, before any paragraph, and under the plate: on clean paper like every other figure. */}
      {first && (
        <div className={cn(columns, "pb-8")}>
          <div className={cn("min-w-0", !reader && "md:col-start-2")}>
            {first}
            <div className="mt-4">{words}</div>
          </div>
        </div>
      )}

      <div className={cn(columns, reader ? "pb-4" : "pb-24 md:pb-36")}>
        <div
          id={bodyId}
          className={cn("unfold min-w-0", !reader && "md:col-start-2")}
          data-open={open}
          inert={!open}
        >
          <div>
            <div className="horizon max-w-3xl pt-8">
              <p className="label-mono">In plain English</p>
              <p className="mt-2 max-w-[65ch] text-[17px] leading-[1.65] text-ink">
                {note.implication}
              </p>
            </div>

            <div className="horizon mt-8 max-w-3xl pt-8">
              <p className="label-mono">{note.caption}</p>
              {note.rows && (
                <ul className="mt-2 divide-y divide-hairline">
                  {note.rows.map((row) => (
                    <Row key={row.label} row={row} />
                  ))}
                </ul>
              )}
              {note.timeline && <Timeline moments={note.timeline} />}
              {note.verify && (
                <div className="mt-6">
                  <p className="text-sm text-quiet">
                    Hash the raw result file behind these figures in your own browser.
                  </p>
                  <VerifyButton file={bundledSource(note.verify)} named />
                </div>
              )}
              {note.table && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead>
                      <tr className="border-b border-hairline">
                        {note.table.columns.map((c) => (
                          <th key={c} scope="col" className="label-mono py-2 pr-6 font-normal">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {note.table.rows.map((r) => (
                        <tr
                          key={r.cells[0]}
                          className={cn(
                            "border-b border-hairline align-top",
                            r.strong && "font-medium",
                          )}
                        >
                          {r.cells.map((cell, i) =>
                            i === 0 ? (
                              <th key={i} scope="row" className="py-3 pr-6 font-[inherit] text-ink">
                                {cell}
                              </th>
                            ) : (
                              <td
                                key={i}
                                className={cn(
                                  "py-3 pr-6",
                                  i < 3 ? "font-mono-num whitespace-nowrap text-ink" : "text-quiet",
                                  r.strong && i === 2 && "text-cerulean",
                                )}
                              >
                                {cell}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {note.table.footnote && (
                    <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-quiet">
                      {note.table.footnote}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="horizon mt-8 max-w-3xl pt-8">
              <p className="label-mono">Verified receipts</p>
              <ul className="mt-3 space-y-2">
                {note.receipts.map((id) => (
                  <li key={id}>
                    <Fig id={id} small text={`${id} (${FIXTURES.receipts[id]?.figure ?? ""})`} />
                  </li>
                ))}
              </ul>
              {note.paper && (
                <p className="mt-6 font-mono text-xs leading-relaxed text-quiet">
                  <a href={note.paperUrl} className="quiet-link">
                    {`Read paper: "${note.paper}" ->`}
                  </a>
                  <span className="mt-1 block">{note.paperNote}</span>
                </p>
              )}
            </div>

            <div className="horizon mt-8 max-w-3xl pt-6">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  document.getElementById(anchor)?.scrollIntoView({ block: "start" });
                }}
                className={FOLD}
              >
                {`Close note ${note.no}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
