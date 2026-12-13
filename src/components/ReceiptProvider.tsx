import { useEffect, useRef, useState, type ReactNode } from "react";
import { FIXTURES } from "@/data/fixtures";
import { ReceiptContext } from "@/hooks/use-receipt";
import { ReceiptDrawer } from "./ReceiptDrawer";

const HASH = /^#r\/([\w-]+)$/;

const wanted = () => {
  const id = window.location.hash.match(HASH)?.[1];
  return id && FIXTURES.receipts[id] ? id : null;
};

export function ReceiptProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);
  const pushed = useRef(false);
  const trigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => {
      const next = wanted();
      if (!next) pushed.current = false;
      setId(next);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const open = (next: string) => {
    if (!wanted() && document.activeElement instanceof HTMLElement)
      trigger.current = document.activeElement;
    setId(next);
    if (wanted()) {
      window.history.replaceState(window.history.state, "", `#r/${next}`);
    } else {
      window.history.pushState(window.history.state, "", `#r/${next}`);
      pushed.current = true;
    }
  };
  const close = () => {
    if (pushed.current) {
      window.history.back();
      return;
    }
    setId(null);
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  };

  return (
    <ReceiptContext.Provider value={open}>
      {children}
      <ReceiptDrawer
        receipt={id ? (FIXTURES.receipts[id] ?? null) : null}
        onClose={close}
        restoreFocus={() => trigger.current?.focus({ preventScroll: true })}
      />
    </ReceiptContext.Provider>
  );
}
