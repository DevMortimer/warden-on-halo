import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useScrollSpy } from "@/hooks/use-scroll-spy";
import { cn } from "@/lib/utils";

export interface BarLink {
  label: string;
  href?: string;
  to?: "/" | "/workbench";
}

const LINK =
  "flex h-full shrink-0 items-center px-2.5 decoration-cerulean decoration-2 underline-offset-[7px] transition-colors hover:text-cerulean";

export function SiteBar({
  brand,
  label,
  links,
  running = {},
}: {
  brand: ReactNode;
  label: string;
  links: BarLink[];
  running?: Record<string, string>;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const sections = links.flatMap((l) => (l.href?.startsWith("#") ? [l.href.slice(1)] : []));
  const active = useScrollSpy([...sections, ...Object.keys(running)].join(" "));
  const current = active.filter((id) => sections.includes(id)).at(-1);
  const head = active.map((id) => running[id]).find(Boolean);

  useEffect(() => {
    if (!sentinel.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry!.isIntersecting));
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const nav = strip.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !link) return;
    const hidden =
      link.offsetLeft < nav.scrollLeft ||
      link.offsetLeft + link.offsetWidth > nav.scrollLeft + nav.clientWidth;
    if (hidden) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }, [current]);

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
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-x-4 pl-5 sm:pl-10">
          <div className="flex min-w-0 shrink-0 items-baseline gap-x-4 lg:shrink">
            {brand}
            {head && (
              <p
                aria-hidden="true"
                data-running-head
                className="label-mono hidden truncate lg:block"
              >
                {head}
              </p>
            )}
          </div>
          <nav
            ref={strip}
            aria-label={label}
            className="link-strip relative ml-auto flex h-full min-w-0 pr-5 font-mono text-xs text-ink sm:pr-10"
          >
            {links.map((l) =>
              l.to ? (
                <Link key={l.label} to={l.to} className={LINK}>
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.label}
                  href={l.href}
                  aria-current={l.href === `#${current}` ? "location" : undefined}
                  className={cn(LINK, l.href === `#${current}` && "underline")}
                >
                  {l.label}
                </a>
              ),
            )}
          </nav>
        </div>
        <span aria-hidden="true" className="read-progress" />
      </header>
    </>
  );
}
