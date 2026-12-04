import { useEffect } from "react";

/**
 * Gives every [data-parallax] frame its passage through the viewport as --parallax:
 * -1 as it enters from below, 0 when centred, 1 as it leaves above. CSS turns that into a drift.
 */
export function useParallax() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"));
    let queued = 0;

    const update = () => {
      queued = 0;
      const viewport = window.innerHeight;
      // Every rect is read before any style is written, so one frame costs one layout at most.
      const passages = frames.map((frame) => {
        const { top, height } = frame.getBoundingClientRect();
        return [frame, (viewport / 2 - top - height / 2) / ((viewport + height) / 2)] as const;
      });
      for (const [frame, passage] of passages) {
        if (Math.abs(passage) <= 1) frame.style.setProperty("--parallax", passage.toFixed(4));
      }
    };
    const schedule = () => {
      queued ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(queued);
    };
  }, []);
}
