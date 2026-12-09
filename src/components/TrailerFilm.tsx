export const TRAILER_SRC = "/media/field-notes-on-halo-trailer.mp4";
export const POSTER_SRC = "/media/field-notes-on-halo-poster.png";

export function TrailerFilm() {
  return (
    <section id="film" aria-labelledby="film-h" className="horizon">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-10 md:py-24">
        <p className="label-mono">VISUAL EXPLAINER / 76 SECONDS</p>
        <h2
          id="film-h"
          className="mt-4 text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-ink"
        >
          Field Notes on Halo: Results First
        </h2>
        <figure className="mt-10">
          {/* width and height reserve the 16:9 box before metadata loads, so nothing below shifts. */}
          <video
            src={TRAILER_SRC}
            poster={POSTER_SRC}
            controls
            preload="metadata"
            playsInline
            width={1920}
            height={1080}
            aria-labelledby="film-h"
            aria-describedby="film-cap"
            className="block aspect-video h-auto w-full border border-rule bg-glow"
          />
          <figcaption id="film-cap" className="label-mono mt-3">
            Three acts: H200 speed under full recompute, Turn 6 unit test tampering caught in 345 ms, and 4B to 30B
            verifier trained models against hosted giants.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
