import { useEffect, useState, type ReactNode } from "react";
import { FIXTURES } from "@/data/fixtures";
import { ReceiptContext } from "@/hooks/use-receipt";
import { ReceiptDrawer } from "./ReceiptDrawer";

const HASH = /^#r\/([\w-]+)$/;

export function ReceiptProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    const want = window.location.hash.match(HASH)?.[1];
    if (want && FIXTURES.receipts[want]) setId(want);
  }, []);

  const open = (next: string) => {
    setId(next);
    window.history.replaceState(null, "", `#r/${next}`);
  };
  const close = () => {
    setId(null);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  return (
    <ReceiptContext.Provider value={open}>
      {children}
      <ReceiptDrawer receipt={id ? (FIXTURES.receipts[id] ?? null) : null} onClose={close} />
    </ReceiptContext.Provider>
  );
}
