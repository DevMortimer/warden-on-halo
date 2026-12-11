import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FieldNote } from "@/components/FieldNote";
import { Seg } from "@/components/Seg";
import { SiteBar } from "@/components/SiteBar";
import { SiteFooter } from "@/components/SiteFooter";
import { FIELD_NOTES } from "@/data/field-notes";
import { useParallax } from "@/hooks/use-parallax";
import { matchesStudy, noteNo, TOPICS, type Topic } from "@/lib/notes";
import { cn } from "@/lib/utils";

const COUNT = FIELD_NOTES.length;
const TITLE = `${COUNT} Studies & Proofs - Field Notes on Halo`;
const DESCRIPTION = `${COUNT} measured findings on AI memory, training speed, and honesty under pressure. One study at a time, each with its figures, its limits and its receipts.`;
const STEP =
  "panel flex min-h-11 min-w-0 flex-1 flex-col justify-center px-4 py-3 text-left transition-colors hover:border-ink";

export const Route = createFileRoute("/notes")({
  validateSearch: (search: { note?: unknown; all?: unknown }): { note?: string; all?: boolean } => {
    const note = noteNo(search.note);
    const all = search.all === true || search.all === "1" || search.all === 1;
    return { ...(note ? { note } : {}), ...(all ? { all } : {}) };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: StudiesPage,
});

function StudiesPage() {
  const { note, all = false } = Route.useSearch();
  const navigate = useNavigate({ from: "/notes" });
  const [hashed, setHashed] = useState<string>();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | "all">("all");
  useParallax();

  // #note-025 picks the study too, so links from the one-page site and from other tools still work.
  useEffect(() => {
    const read = () => setHashed(noteNo(window.location.hash.slice(1)));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const no = note ?? hashed ?? FIELD_NOTES[0]!.no;
  const at = FIELD_NOTES.findIndex((n) => n.no === no);
  const picked = FIELD_NOTES[at]!;
  const prev = FIELD_NOTES[at - 1];
  const next = FIELD_NOTES[at + 1];
  const found = FIELD_NOTES.filter((n) => matchesStudy(n, query, topic));

  const open = (target: string) => {
    setHashed(undefined);
    navigate({ search: { note: target }, resetScroll: false }).then(() =>
      document.getElementById("study")?.scrollIntoView({ block: "start" }),
    );
  };

  return (
    <div className="min-h-screen">
      <SiteBar />
      <div className="sky pt-[var(--bar)]">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-10 sm:px-10 md:pt-14">
          <h1 className="text-[clamp(2rem,3.8vw,3rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
            {COUNT} studies, each with its proof
          </h1>
          <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.6] text-quiet">
            One measured finding per study: what we saw, what it does not cover, and the receipts
            behind every figure.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <label className="block w-full max-w-sm">
              <span className="sr-only">Search the studies</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, for example: tokenizer or tampering"
                className="field block min-h-11 w-full rounded-full px-4 text-sm placeholder:text-quiet"
              />
            </label>
            <Seg
              pill
              label="Topic"
              value={topic}
              onPick={setTopic}
              options={[
                { value: "all", text: `All ${COUNT}` },
                ...TOPICS.map((t) => ({ value: t.id, text: t.label })),
              ]}
            />
          </div>
        </div>
      </div>

      <main id="main" className="mx-auto max-w-6xl px-5 pb-20 sm:px-10">
        <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-hairline py-3 text-sm text-quiet">
          <span role="status" data-testid="study-count">
            {found.length === COUNT ? `${COUNT} studies` : `${found.length} of ${COUNT} studies`}
          </span>
          <button
            type="button"
            aria-pressed={all}
            data-toggle="all"
            onClick={() =>
              navigate({ search: all ? { note: no } : { note: no, all: true }, resetScroll: false })
            }
            className="quiet-link min-h-11 cursor-pointer"
          >
            {all ? "Read one study at a time" : `Show all ${COUNT} on one page`}
          </button>
        </p>

        {all ? (
          <div data-view="all" className="-mx-5 sm:-mx-10">
            {found.map((n) => (
              <FieldNote key={n.no} note={n} />
            ))}
          </div>
        ) : (
          <div
            data-view="reader"
            className="grid gap-x-12 gap-y-8 pt-6 lg:grid-cols-[19rem_minmax(0,1fr)]"
          >
            <nav
              aria-label="Studies"
              data-study-list
              className="max-h-72 overflow-y-auto overscroll-contain border-b border-hairline lg:sticky lg:top-[calc(var(--bar)+1.5rem)] lg:max-h-[calc(100vh-var(--bar)-3rem)] lg:self-start lg:border-b-0"
            >
              {found.length === 0 && (
                <p className="py-4 text-sm leading-relaxed text-quiet">
                  No study matches. Try a shorter word, or pick All {COUNT}.
                </p>
              )}
              <ol>
                {found.map((n) => (
                  <li key={n.no} className="border-t border-hairline first:border-t-0">
                    <button
                      type="button"
                      data-study={n.no}
                      aria-current={n.no === no ? "true" : undefined}
                      onClick={() => open(n.no)}
                      className="group grid min-h-11 w-full cursor-pointer grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2 border-l-2 border-transparent py-3 pl-3 pr-2 text-left transition-colors hover:bg-mist aria-[current=true]:border-cerulean aria-[current=true]:bg-mist"
                    >
                      <span className="font-mono-num text-xs leading-[1.5] text-quiet">{n.no}</span>
                      <span>
                        <span className="label-mono block text-ink">{n.tag}</span>
                        <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-quiet">
                          {n.headline}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>

            <div id="study" className="min-w-0">
              <FieldNote key={picked.no} note={picked} reader />
              <nav aria-label="More studies" className="mt-6 flex gap-4">
                {[
                  { to: prev, text: "<- Previous study", way: "prev" },
                  { to: next, text: "Next study ->", way: "next" },
                ].map(({ to, text, way }) =>
                  to ? (
                    <button
                      key={way}
                      type="button"
                      data-step={way}
                      onClick={() => open(to.no)}
                      className={cn(STEP, "cursor-pointer", way === "next" && "sm:text-right")}
                    >
                      <span className="font-mono text-xs text-quiet">{text}</span>
                      <span className="mt-1 truncate text-sm font-medium text-ink">
                        {to.no} {to.tag.charAt(0) + to.tag.slice(1).toLowerCase()}
                      </span>
                    </button>
                  ) : (
                    <span key={way} className="flex-1" />
                  ),
                )}
              </nav>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
