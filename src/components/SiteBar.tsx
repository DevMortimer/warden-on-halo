import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { FIELD_NOTES, WRITINGS_URL } from "@/data/field-notes";

const TAB =
  "flex h-full items-center border-b-2 border-transparent px-1 text-[13px] font-medium whitespace-nowrap text-quiet transition-colors hover:text-ink data-[status=active]:border-cerulean data-[status=active]:text-ink sm:text-sm md:px-3";

/** The three pages of the site, on every page. */
export function SiteBar() {
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!sentinel.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry!.isIntersecting));
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={sentinel}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-16 w-px"
      />
      <a
        href="#main"
        className="field fixed left-3 top-2 z-50 -translate-y-16 px-3 py-2 font-mono text-xs focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <header
        data-scrolled={scrolled}
        className="fixed inset-x-0 top-0 z-30 border-b border-transparent transition-colors duration-300 data-[scrolled=true]:border-hairline data-[scrolled=true]:bg-background"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center px-5 sm:px-10 md:h-14 md:flex-nowrap md:gap-x-6">
          <Link
            to="/"
            className="flex h-14 shrink-0 items-center text-[15px] font-semibold tracking-[-0.01em] whitespace-nowrap text-ink"
          >
            Field Notes on Halo
          </Link>
          <a
            href={WRITINGS_URL}
            className="ml-auto flex h-11 items-center font-mono text-xs text-quiet transition-colors hover:text-cerulean md:order-3 md:ml-0"
          >
            Writings
          </a>
          <nav
            aria-label="Primary"
            className="flex h-11 w-full justify-between md:order-2 md:ml-auto md:h-14 md:w-auto md:justify-start md:gap-x-2"
          >
            <Link to="/" activeOptions={{ exact: true }} className={TAB}>
              Overview
            </Link>
            <Link to="/workbench" className={TAB}>
              Interactive Lab
            </Link>
            <Link to="/notes" className={TAB}>
              {FIELD_NOTES.length} Studies & Proofs
            </Link>
          </nav>
        </div>
        <span aria-hidden="true" className="read-progress" />
      </header>
    </>
  );
}
