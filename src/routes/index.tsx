import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { LiminalArt } from "@/components/LiminalArt";
import { RepairDemo } from "@/components/RepairDemo";
import { Scorecard } from "@/components/Scorecard";
import { ProofVerifier } from "@/components/Sha256Check";
import { SiteBar } from "@/components/SiteBar";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackBoard } from "@/components/TrackBoard";
import { TrailerFilm } from "@/components/TrailerFilm";
import { WhatFailed } from "@/components/WhatFailed";
import { FIXTURES, RECEIPT_COUNT } from "@/data/fixtures";
import { useParallax } from "@/hooks/use-parallax";
import { movedAnchor } from "@/lib/legacy-links";

const SKILLS = FIXTURES.trained_tracks.length;
const TRACKS = SKILLS + FIXTURES.opt_tracks.length;
const TITLE = "Field Notes on Halo - Ryan Joshua Z. Gapac";
const DESCRIPTION = `All ${TRACKS} Halo tracks entered: seven open models taught a repair skill, seven made faster to train, and every number tied to a result file you can hash in your browser.`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  useParallax();
  const navigate = useNavigate();

  // Links shared while the site was one page, such as /#note-025, still land on their study or tool.
  useEffect(() => {
    const follow = () => {
      const moved = movedAnchor(window.location.hash);
      if (moved) navigate({ ...moved, replace: true });
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [navigate]);

  return (
    <div className="min-h-screen">
      <SiteBar />
      <main id="main">
        <section
          aria-labelledby="hero-h"
          data-screen="1"
          className="sky relative overflow-hidden pt-[var(--bar)]"
        >
          <div className="sky-glow" aria-hidden="true" />
          <LiminalArt
            name="hero-horizon"
            className="inset-x-0 top-0 h-[46%] opacity-60 [--drift-below:3vh] [--drift:12vh] md:inset-y-0 md:left-auto md:h-auto md:w-[62%] md:opacity-90"
          />
          <div className="rise relative mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-10 md:pb-14 md:pt-9">
            <p className="label-mono">Built on whitecircle/halo by Ryan Joshua Z. Gapac</p>
            <h1
              id="hero-h"
              className="mt-5 max-w-[19ch] text-[clamp(2.125rem,3.9vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-balance text-ink"
            >
              All {TRACKS} Halo tracks entered. Every result is one click from its proof.
            </h1>
            <p className="mt-5 max-w-[58ch] text-lg leading-[1.55] text-quiet">
              {SKILLS} open AI models each learned one repair skill and now solve more tasks they
              never saw. Training runs faster than stock Halo for all {SKILLS} model families.
              Behind the numbers are {RECEIPT_COUNT} receipts, and your browser can check them.
            </p>
            <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
              <ProofVerifier />
              <Scorecard />
            </div>
          </div>
        </section>

        <section id="see-it-work" aria-labelledby="work-h" data-screen="2" className="horizon">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-10 md:py-14">
            <h2
              id="work-h"
              className="text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
            >
              See it work.
            </h2>
            <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-quiet">
              Real recorded tasks, not mock-ups. The same exact checker grades both answers.
            </p>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
              <RepairDemo />
              <TrailerFilm />
            </div>
          </div>
        </section>

        <div data-screen="3">
          <TrackBoard />
          <WhatFailed />
        </div>
      </main>
      <SiteFooter full />
    </div>
  );
}
