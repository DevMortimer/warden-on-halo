import { FIXTURES } from "@/data/fixtures";
import { ReceiptNumber } from "./ReceiptNumber";

interface CloudResultsSectionProps {
  onOpenReceipt: (receiptId: string) => void;
}

export function CloudResultsSection({ onOpenReceipt }: CloudResultsSectionProps) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
          Cloud results
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Seven model families on 16-vCPU data preparation, plus H200 training, trained coding agents, and Baseten serving. Click any number for its receipt.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {FIXTURES.cloud_cards.map((card) => (
          <div key={card.id} className="rounded-md border border-border bg-card/90 p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{card.subtitle}</div>
            <h3 className="mt-1 font-display text-2xl font-bold uppercase tracking-wide text-foreground">
              {card.title}
            </h3>
            <div className="mt-3 flex flex-wrap items-baseline gap-2">
              <ReceiptNumber
                receiptId={card.receipt_id}
                onOpen={onOpenReceipt}
                tone="patched"
                className="text-2xl font-bold"
              >
                {card.headline_value}
              </ReceiptNumber>
              <ReceiptNumber receiptId={card.receipt_id} onOpen={onOpenReceipt} tone="neutral">
                {card.secondary_value}
              </ReceiptNumber>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{card.detail}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-card/90">
        <div className="border-b border-border px-4 py-3">
          <h3 className="font-display text-xl font-bold uppercase tracking-wide text-foreground">
            CPU data preparation speedups (7 model families, 100k rows)
          </h3>
        </div>
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-asphalt/70 font-mono-num text-xs uppercase text-muted-foreground">
              <th className="px-4 py-2.5">Model family</th>
              <th className="px-4 py-2.5 text-right">Stock</th>
              <th className="px-4 py-2.5 text-right">Patched</th>
              <th className="px-4 py-2.5 text-right">Speedup</th>
              <th className="px-4 py-2.5 text-right">Pack fill</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {FIXTURES.cloud_cpu.map((row) => (
              <tr key={row.family} className="hover:bg-asphalt/40">
                <td className="px-4 py-2.5 font-medium text-foreground">{row.family}</td>
                <td className="px-4 py-2.5 text-right">
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="stock">
                    {row.stock_s} s
                  </ReceiptNumber>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                    {row.patched_s} s
                  </ReceiptNumber>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                    {row.speedup}
                  </ReceiptNumber>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="neutral">
                    {row.pack_efficiency}
                  </ReceiptNumber>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}