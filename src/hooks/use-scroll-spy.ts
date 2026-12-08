import { useEffect, useState } from "react";

export function useScrollSpy(ids: string) {
  const [active, setActive] = useState<string[]>([]);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const targets = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const crossing = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target);
          else crossing.delete(entry.target);
        }
        setActive(targets.filter((t) => crossing.has(t)).map((t) => t.id));
      },
      { rootMargin: "-30% 0px -69% 0px" },
    );
    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
  }, [ids]);

  return active;
}
