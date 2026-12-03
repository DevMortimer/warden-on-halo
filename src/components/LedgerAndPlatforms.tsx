import { FIXTURES } from "@/data/fixtures";
import { ReceiptNumber } from "./ReceiptNumber";

interface LedgerAndPlatformsProps {
  onOpenReceipt: (receiptId: string) => void;
}

const statusStyle: Record<string, string> = {
  "Verified run": "border-patched/45 bg-patched-dim/70 text-patched",
  "Active serving": "border-patched/45 bg-patched-dim/70 text-patched",
  "Offline eval": "border-stock/45 bg-stock-dim/60 text-stock",
  "Data prep": "border-stock/45 bg-stock-dim/60 text-stock",
  "Site build": "border-border bg-secondary text-secondary-foreground",
};

export function LedgerAndPlatforms({ onOpenReceipt }: LedgerAndPlatformsProps) {
  const allReceipts = Object.values(FIXTURES.receipts);

  return (
    <section className="space-y-10">
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
              Receipt ledger
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every claim on this page traces back to one of these {allReceipts.length} checked receipts. Click any row to open its thermal slip.
            </p>
          </div>
          <ReceiptNumber receiptId="platform-lovable" onOpen={onOpenReceipt} tone="neutral">
            {allReceipts.length} receipts indexed
          </ReceiptNumber>
        </div>

        <div className="overflow-x-auto rounded-md border border-border bg-card/90">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-asphalt/80 font-mono-num text-xs uppercase text-muted-foreground">
                <th className="px-4 py-2.5">Receipt ID</th>
                <th className="px-4 py-2.5">Figure</th>
                <th className="px-4 py-2.5">Hardware</th>
                <th className="px-4 py-2.5 text-right">SHA-256</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {allReceipts.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => onOpenReceipt(r.id)}
                  className="cursor-pointer transition-colors hover:bg-asphalt/60"
                >
                  <td className="px-4 py-2.5 font-mono-num text-xs font-medium text-patched">{r.id}</td>
                  <td className="px-4 py-2.5 text-foreground">
                    <ReceiptNumber receiptId={r.id} onOpen={onOpenReceipt} tone="neutral">
                      {r.figure}
                    </ReceiptNumber>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{r.hardware}</td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-xs text-muted-foreground">
                    {r.sha256.slice(0, 12)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
            Platforms used
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every platform involved in data prep, training, safety scoring, serving, and hosting, with honest scope notes and clickable receipts.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FIXTURES.platforms.map((platform) => (
            <div
              key={platform.name}
              className="flex flex-col justify-between rounded-md border border-border bg-card/90 p-4"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-display text-xl font-bold uppercase tracking-wide text-foreground">
                    {platform.name}
                  </h3>
                  <span
                    className={`rounded-sm border px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider ${
                      statusStyle[platform.status] ?? "border-border bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {platform.status}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-foreground/90">{platform.role}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{platform.honest_note}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                <span className="font-mono-num text-[11px] uppercase text-muted-foreground">Receipt</span>
                <ReceiptNumber receiptId={platform.receipt_id} onOpen={onOpenReceipt} tone="patched">
                  {platform.metric_label}
                </ReceiptNumber>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}