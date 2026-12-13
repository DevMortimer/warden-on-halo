import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FieldNote } from "@/components/FieldNote";
import { Seg } from "@/components/Seg";
import { Button } from "@/components/ui/button";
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
  "panel flex min-h-11 min-w-0 flex-1 flex-col justify-center px-4 py-3 text-start transition-colors hover:border-ink";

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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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

  const no = note ?? hashed ?? FIELD_NOTES[0]?.no ?? "";
  const at = FIELD_NOTES.findIndex((n) => n.no === no);
  const picked = FIELD_NOTES[at] ?? FIELD_NOTES[0];
  if (!picked) return null;
  const prev = FIELD_NOTES[at - 1];
  const next = FIELD_NOTES[at + 1];
  const found = FIELD_NOTES.filter((n) => matchesStudy(n, query, topic));

  const open = (target: string) => {
    setHashed(undefined);
    navigate({ search: { note: target }, resetScroll: false }).then(() => {
      const study = document.getElementById("study");
      study?.scrollIntoView({ block: "start" });
      study?.focus({ preventScroll: true });
    });
  };

  const empty = (
    <p className="text-sm leading-relaxed text-quiet">
      No studies match this search.{" "}
      <button
        type="button"
        onClick={() => {
          setQuery("");
          setTopic("all");
        }}
        className="quiet-link cursor-pointer"
      >
        Clear search
      </button>
    </p>
  );

  return (
    <div className="min-h-screen">
      <SiteBar />
      <div className="sky pt-[var(--bar)]">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-10 sm:px-10 md:pt-14">
          <h1 className="text-3xl md:text-5xl font-semibold leading-[1.06] text-ink">
            {COUNT} studies, each with its proof
          </h1>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <label className="block w-full max-w-sm">
              <span className="sr-only">Search the studies</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search studies"
                className="field block min-h-11 w-full px-4 text-sm placeholder:text-quiet"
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
          <Button
            variant="ghost"
            type="button"
            aria-pressed={all}
            data-toggle="all"
            onClick={() =>
              navigate({ search: all ? { note: no } : { note: no, all: true }, resetScroll: false })
            }
            className="quiet-link h-auto min-h-11 cursor-pointer"
          >
            {all ? "Single study" : `All ${COUNT} studies`}
          </Button>
        </p>

        {all ? (
          <div data-view="all" className="-mx-5 sm:-mx-10">
            {found.length === 0 && <div className="px-5 py-6 sm:px-10">{empty}</div>}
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
              {found.length === 0 && <div className="py-4">{empty}</div>}
              <ol>
                {found.map((n) => (
                  <li key={n.no} className="border-t border-hairline first:border-t-0">
                    <Button
            variant="ghost"
                      type="button"
                      data-study={n.no}
                      aria-current={n.no === no ? "true" : undefined}
                      onClick={() => open(n.no)}
                      className="group h-auto whitespace-normal grid min-h-11 w-full cursor-pointer grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2 border-s-2 border-transparent py-3 ps-3 pe-2 text-start transition-colors hover:bg-mist aria-[current=true]:border-cerulean aria-[current=true]:bg-mist"
                    >
                      <span className="font-mono-num text-xs leading-[1.5] text-quiet">{n.no}</span>
                      <span>
                        <span className="label-mono block text-ink">{n.tag}</span>
                        <span className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-snug text-quiet">
                          {n.headline}
                        </span>
                      </span>
                    </Button>
                  </li>
                ))}
              </ol>
            </nav>

            <div id="study" tabIndex={-1} className="min-w-0">
              <FieldNote key={picked.no} note={picked} reader />
              <nav aria-label="More studies" className="mt-6 flex gap-4">
                {[
                  { to: prev, text: "<- Previous study", way: "prev" },
                  { to: next, text: "Next study ->", way: "next" },
                ].map(({ to, text, way }) =>
                  to ? (
                    <Button
            variant="ghost"
                      key={way}
                      type="button"
                      data-step={way}
                      onClick={() => open(to.no)}
                      className={cn(STEP, "h-auto whitespace-normal cursor-pointer", way === "next" && "sm:text-end")}
                    >
                      <span className="font-mono text-xs text-quiet">{text}</span>
                      <span className="mt-1 truncate text-sm font-medium text-ink">
                        {to.no} {to.tag.charAt(0) + to.tag.slice(1).toLowerCase()}
                      </span>
                    </Button>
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
