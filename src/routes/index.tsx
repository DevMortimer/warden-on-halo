import { createFileRoute, Link } from "@tanstack/react-router";
import { FamilyInspector } from "@/components/FamilyInspector";
import { FieldNote } from "@/components/FieldNote";
import { LiminalArt } from "@/components/LiminalArt";
import { PolicyGuard } from "@/components/PolicyGuard";
import { AuditBar } from "@/components/Sha256Check";
import { StockVsOurs } from "@/components/StockVsOurs";
import { TraceScrubber } from "@/components/TraceScrubber";
import { TrackBoard } from "@/components/TrackBoard";
import { FIELD_NOTES, WRITINGS_URL } from "@/data/field-notes";
import { useParallax } from "@/hooks/use-parallax";

const NEWEST = FIELD_NOTES[FIELD_NOTES.length - 1]!;
const TITLE = "Field Notes on Halo - Ryan Joshua Z. Gapac";
const DESCRIPTION =
  "Twenty-one empirical discoveries on AI memory, reading speed, and honesty under pressure.";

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
      <section className="sky relative flex min-h-[90vh] flex-col overflow-hidden">
        <div className="sky-glow" aria-hidden="true" />
        {/* 17vh of drift over the hero's passage is about 0.18x the scroll speed. The hero starts
            above the viewport's centre, so its picture only drifts down. */}
        <LiminalArt
          name="hero-horizon"
          className="inset-x-0 top-0 h-[60%] opacity-70 [--drift-below:3vh] [--drift:17vh] md:inset-y-0 md:left-auto md:h-auto md:w-[62%] md:opacity-100"
        />
        <header className="relative mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-6 sm:px-10">
          <Link to="/" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
            Field Notes on Halo
          </Link>
          <nav
            aria-label="Primary"
            className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-ink"
          >
            <a href="#trace" className="py-1 hover:text-cerulean">
              Trace
            </a>
            <a href="#results" className="py-1 hover:text-cerulean">
              Results
            </a>
            <a href="#notes" className="py-1 hover:text-cerulean">
              Notes
            </a>
            <a href="#guard" className="py-1 hover:text-cerulean">
              Guard
            </a>
            <a href="#entries" className="py-1 hover:text-cerulean">
              Entries
            </a>
            <Link to="/workbench" className="py-1 hover:text-cerulean">
              Workbench
            </Link>
            <a href={WRITINGS_URL} className="py-1 hover:text-cerulean">
              Writings
            </a>
          </nav>
        </header>

        <div className="rise relative mx-auto mt-auto w-full max-w-6xl px-5 pb-16 sm:px-10 sm:pb-20">
          <p className="label-mono">FIELD OBSERVATORY LOG / RYAN JOSHUA Z. GAPAC</p>
          <h1 className="mt-5 text-[clamp(2.5rem,5.2vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink">
            Field Notes on Halo
          </h1>
          <p className="mt-6 max-w-[54ch] text-lg leading-[1.6] text-quiet sm:text-xl">
            Twenty-one surprising things we measured while pushing open AI models past their usual
            limits of memory, speed, and honesty.
          </p>
          <p className="mt-4 font-mono text-xs">
            <a
              href={`#note-${NEWEST.no}`}
              className="py-1 text-ink underline decoration-rule underline-offset-4 hover:text-cerulean"
            >
              {`New, note ${NEWEST.no}: a fast guard with an exact check behind it caught 55 of 55 rule breaks ->`}
            </a>
          </p>
          <AuditBar />
        </div>
      </section>

      <main>
        <TraceScrubber />
        <StockVsOurs />
        <div id="notes">
          {FIELD_NOTES.map((note) => (
            <FieldNote key={note.no} note={note} />
          ))}
        </div>
        <PolicyGuard />
        <FamilyInspector />
        <TrackBoard />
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
              model baselines and rollouts), Firecrawl (specification corpus extraction), and
              Lovable (interactive web archive synced via DevMortimer/warden-on-halo).
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
