export const TRAILER_SRC = "/media/field-notes-on-halo-trailer.mp4";
export const POSTER_SRC = "/media/field-notes-on-halo-poster.png";

export function TrailerFilm() {
  return (
    <figure id="film" className="panel overflow-hidden">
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
        className="block aspect-video h-auto w-full border-b border-rule bg-glow"
      />
      <figcaption className="p-5 sm:p-6">
        <p className="label-mono">Visual explainer / 76 seconds</p>
        <h3 id="film-h" className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em] text-ink">
          Field Notes on Halo: Results First
        </h3>
        <p id="film-cap" className="mt-2 max-w-[60ch] text-sm leading-relaxed text-quiet">
          Three parts: faster training on an H200 with every layer still recomputed, a model caught
          editing its own unit tests in 345 ms, and small trained models against large hosted ones.
        </p>
      </figcaption>
    </figure>
  );
}
