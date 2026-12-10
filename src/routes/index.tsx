import { createFileRoute, Link } from "@tanstack/react-router";
import { FamilyInspector } from "@/components/FamilyInspector";
import { FieldNote } from "@/components/FieldNote";
import { Fig } from "@/components/Fig";
import { LiminalArt } from "@/components/LiminalArt";
import { NoteIndex } from "@/components/NoteIndex";
import { PolicyGuard } from "@/components/PolicyGuard";
import { ReplayInspector } from "@/components/ReplayInspector";
import { Scorecard } from "@/components/Scorecard";
import { AuditBar } from "@/components/Sha256Check";
import { SiteBar, type BarLink } from "@/components/SiteBar";
import { StockVsOurs } from "@/components/StockVsOurs";
import { TraceScrubber } from "@/components/TraceScrubber";
import { TrackBoard } from "@/components/TrackBoard";
import { TrailerFilm } from "@/components/TrailerFilm";
import { CANARY, FIELD_NOTES, SPECIAL, WRITINGS_URL } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { useParallax } from "@/hooks/use-parallax";

const NEWEST = FIELD_NOTES[FIELD_NOTES.length - 1]!;
const [EARLIER, , SPELLED] = CANARY.arms;
const DEAD = SPECIAL.tokens.filter((t) => t.kind === "dead_key_sink").length;
const SEARCHES = (FIXTURES.receipts["orthogonal-retention"]!.raw as { search: { all: number } })
  .search.all;
const LINKS: BarLink[] = [
  { label: "Film", href: "#film" },
  { label: "Entries", href: "#entries" },
  { label: "Replay", href: "#replay" },
  { label: "Trace", href: "#trace" },
  { label: "Results", href: "#results" },
  { label: "Notes", href: "#notes" },
  { label: "Guard", href: "#guard" },
  { label: "Families", href: "#families" },
  { label: "Workbench", to: "/workbench" },
  { label: "Writings", href: WRITINGS_URL },
];
const RUNNING = Object.fromEntries(
  FIELD_NOTES.map((note) => [`note-${note.no}`, `Note ${note.no} / ${note.tag}`]),
);
const TITLE = "Field Notes on Halo - Ryan Joshua Z. Gapac";
const DESCRIPTION =
  "Twenty-five empirical discoveries on AI memory, reading speed, and honesty under pressure.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: FieldNotesPage,
});

function FieldNotesPage() {
  useParallax();

  return (
    <div className="min-h-screen">
      <SiteBar
        label="Primary"
        links={LINKS}
        running={RUNNING}
        brand={
          <Link
            to="/"
            onClick={(event) => {
              if (window.location.hash) return;
              event.preventDefault();
              window.scrollTo({ top: 0 });
            }}
            className="shrink-0 whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em] text-ink"
          >
            Field Notes on Halo
          </Link>
        }
      />
      <section className="sky relative flex min-h-[90vh] flex-col overflow-hidden pt-24">
        <div className="sky-glow" aria-hidden="true" />
        {/* 17vh of drift over the hero's passage is about 0.18x the scroll speed. The hero starts
            above the viewport's centre, so its picture only drifts down. */}
        <LiminalArt
          name="hero-horizon"
          className="inset-x-0 top-0 h-[60%] opacity-70 [--drift-below:3vh] [--drift:17vh] md:inset-y-0 md:left-auto md:h-auto md:w-[62%] md:opacity-100"
        />
        <div className="rise relative mx-auto mt-auto w-full max-w-6xl px-5 pb-16 sm:px-10 sm:pb-20">
          <p className="label-mono">FIELD OBSERVATORY LOG / RYAN JOSHUA Z. GAPAC</p>
          <h1 className="mt-5 text-[clamp(2.5rem,5.2vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink">
            Field Notes on Halo
          </h1>
          <p className="mt-6 max-w-[54ch] text-lg leading-[1.6] text-quiet sm:text-xl">
            Twenty-five surprising things we measured while pushing open AI models past their usual
            limits of memory, speed, and honesty.
          </p>
          <p className="mt-4 font-mono text-xs">
            <a
              href={`#note-${NEWEST.no}`}
              className="py-1 text-ink underline decoration-rule underline-offset-4 hover:text-cerulean"
            >
              {`New, note ${NEWEST.no}: ${DEAD} of Qwen3's ${SPECIAL.tokens.length} special tokens share one untrained direction, and spelling them as text cut a fine-tune's tag slips from ${EARLIER!.leaks} of ${CANARY.thinking} to ${SPELLED!.leaks} ->`}
            </a>
          </p>
          <Scorecard />
          <AuditBar />
        </div>
      </section>

      <main id="main">
        <TrailerFilm />
        <TrackBoard />
        <ReplayInspector />
        <TraceScrubber />
        <StockVsOurs />
        <div id="notes">
          <NoteIndex notes={FIELD_NOTES} />
          {FIELD_NOTES.map((note) => (
            <FieldNote key={note.no} note={note} />
          ))}
        </div>
        <PolicyGuard />
        <FamilyInspector />
      </main>

      <footer className="horizon">
        <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-8 px-5 py-16 text-[13px] leading-relaxed text-quiet sm:px-10 md:grid-cols-2">
          <p>
            <span className="text-ink">Field Notes on Halo</span> by Ryan Joshua Z. Gapac (
            <span className="font-mono text-xs">@DevMortimer</span>). Built on{" "}
            <a href="https://github.com/whitecircle/halo" className="quiet-link">
              whitecircle/halo
            </a>{" "}
            (v1.3.0). Every figure on this page is tied to a SHA-256-verified run log; open the{" "}
            <Link to="/workbench" className="quiet-link">
              Interactive Workbench
            </Link>{" "}
            to inspect raw runs, test prompts side by side, or generate Halo training configs.
          </p>
          <div>
            <h2 className="label-mono">Platforms used</h2>
            <p className="mt-2">
              Team lead: @DevMortimer. Platforms used across these experiments: Modal and Hugging
              Face (GPU training, evaluation, and artifact hosting), White Circle (live policy and
              reward-hack scoring), Baseten, Nebius Token Factory, and OpenRouter (cross-family
              model baselines and rollouts), Tavily (live web search for the published rule behind
              each fine-tuning task,{" "}
              <Fig id="orthogonal-retention" small text={`${SEARCHES} searches`} />, all answered),
              Firecrawl (specification corpus extraction), and Lovable (interactive web archive
              synced via DevMortimer/warden-on-halo).
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
