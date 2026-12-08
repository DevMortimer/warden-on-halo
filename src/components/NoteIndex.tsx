import { type FieldNote } from "@/data/field-notes";

export function NoteIndex({ notes }: { notes: FieldNote[] }) {
  return (
    <nav aria-labelledby="notes-h" data-note-index className="horizon">
      <div className="mx-auto max-w-6xl px-5 pt-20 sm:px-10 md:pt-24">
        <p className="label-mono">
          FIELD NOTES / {notes[0]?.no} TO {notes.at(-1)?.no}
        </p>
        <h2
          id="notes-h"
          className="mt-4 text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
        >
          Every note, by number.
        </h2>
        <ol className="mt-10 gap-x-12 sm:columns-2 lg:columns-3">
          {notes.map((note) => (
            <li key={note.no} className="break-inside-avoid border-t border-hairline">
              <a
                href={`#note-${note.no}`}
                className="group grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 py-3.5"
              >
                <span className="font-mono-num text-xs leading-[1.5] text-quiet">{note.no}</span>
                <span>
                  <span className="label-mono block text-ink transition-colors group-hover:text-cerulean">
                    {note.tag}
                  </span>
                  <span className="mt-1 line-clamp-2 text-sm leading-snug text-quiet">
                    {note.headline}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
