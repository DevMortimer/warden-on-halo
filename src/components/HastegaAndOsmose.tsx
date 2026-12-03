import { useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import { ReceiptNumber } from "./ReceiptNumber";

interface HastegaAndOsmoseProps {
  onOpenReceipt: (receiptId: string) => void;
}

export function HastegaAndOsmose({ onOpenReceipt }: HastegaAndOsmoseProps) {
  const devices = Object.keys(FIXTURES.osmose);
  const [selectedDevice, setSelectedDevice] = useState(devices[0] ?? "RTX 4090 (24 GB)");
  const seqMap = FIXTURES.osmose[selectedDevice] ?? {};
  const seqLengths = Object.keys(seqMap);
  const [selectedSeq, setSelectedSeq] = useState(seqLengths[1] ?? seqLengths[0] ?? "8192");

  const activeSeq = seqMap[selectedSeq] ? selectedSeq : (seqLengths[0] ?? "4096");
  const osmoseRow = seqMap[activeSeq];

  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
            Hastega kernels across two hosts
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Six model families timed on both an H200 SXM server and an RTX 4090 workstation.
          </p>
        </div>

        <div className="overflow-x-auto rounded-md border border-border bg-card/90">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-asphalt/80 font-mono-num text-[11px] uppercase text-muted-foreground">
                <th className="px-4 py-2.5" rowSpan={2}>Model family</th>
                <th className="border-l border-border px-4 py-2 text-center" colSpan={3}>
                  {FIXTURES.hastega_hosts.host_a}
                </th>
                <th className="border-l border-border px-4 py-2 text-center" colSpan={3}>
                  {FIXTURES.hastega_hosts.host_b}
                </th>
              </tr>
              <tr className="border-b border-border bg-asphalt/60 font-mono-num text-[11px] uppercase text-muted-foreground">
                <th className="border-l border-border px-3 py-2 text-right">Stock</th>
                <th className="px-3 py-2 text-right">Patched</th>
                <th className="px-3 py-2 text-right">Gain</th>
                <th className="border-l border-border px-3 py-2 text-right">Stock</th>
                <th className="px-3 py-2 text-right">Patched</th>
                <th className="px-3 py-2 text-right">Gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {FIXTURES.hastega.map((row) => (
                <tr key={row.family} className="hover:bg-asphalt/40">
                  <td className="px-4 py-2.5 font-medium text-foreground">{row.family}</td>
                  <td className="border-l border-border/60 px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="stock">
                      {row.host_a_stock_ms} ms
                    </ReceiptNumber>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                      {row.host_a_patched_ms} ms
                    </ReceiptNumber>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                      {row.host_a_speedup}
                    </ReceiptNumber>
                  </td>
                  <td className="border-l border-border/60 px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="stock">
                      {row.host_b_stock_ms} ms
                    </ReceiptNumber>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                      {row.host_b_patched_ms} ms
                    </ReceiptNumber>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <ReceiptNumber receiptId={row.receipt_id} onOpen={onOpenReceipt} tone="patched">
                      {row.host_b_speedup}
                    </ReceiptNumber>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-4 rounded-md border border-border bg-card/90 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-foreground">
            Osmose memory picker
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a GPU and then a sequence length to compare stock PyTorch, save_on_cpu, and Osmose side by side.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-xs uppercase text-muted-foreground">1. Device</span>
            {devices.map((device) => (
              <button
                key={device}
                type="button"
                onClick={() => setSelectedDevice(device)}
                className={`rounded-sm border px-3 py-1.5 font-mono-num text-xs transition-colors ${
                  selectedDevice === device
                    ? "border-patched bg-patched-dim text-patched"
                    : "border-border bg-asphalt text-muted-foreground hover:text-foreground"
                }`}
              >
                {device}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-xs uppercase text-muted-foreground">2. Seq len</span>
            {seqLengths.map((seq) => (
              <button
                key={seq}
                type="button"
                onClick={() => setSelectedSeq(seq)}
                className={`rounded-sm border px-3 py-1.5 font-mono-num text-xs transition-colors ${
                  activeSeq === seq
                    ? "border-stock bg-stock-dim text-stock"
                    : "border-border bg-asphalt text-muted-foreground hover:text-foreground"
                }`}
              >
                {seq}
              </button>
            ))}
          </div>
        </div>

        {osmoseRow && (
          <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-3">
            <OsmoseCard
              title="Stock PyTorch"
              tone={osmoseRow.stock_gb === null ? "violation" : "stock"}
              vramLabel={osmoseRow.stock_gb === null ? "OOM crash" : `${osmoseRow.stock_gb} GB`}
              timeLabel={osmoseRow.stock_ms === null ? "Did not finish" : `${osmoseRow.stock_ms} ms/step`}
              note="Default autograd retains all activations on GPU memory."
              receiptId={osmoseRow.receipt_id}
              onOpenReceipt={onOpenReceipt}
            />
            <OsmoseCard
              title="save_on_cpu"
              tone="neutral"
              vramLabel={`${osmoseRow.save_cpu_gb} GB`}
              timeLabel={`${osmoseRow.save_cpu_ms} ms/step`}
              note="PyTorch host offload avoids OOM but stalls the GPU waiting on PCIe copies."
              receiptId={osmoseRow.receipt_id}
              onOpenReceipt={onOpenReceipt}
            />
            <OsmoseCard
              title="Osmose"
              tone="patched"
              vramLabel={`${osmoseRow.osmose_gb} GB`}
              timeLabel={`${osmoseRow.osmose_ms} ms/step`}
              note="Double-buffered async offload overlaps transfers with compute."
              receiptId={osmoseRow.receipt_id}
              onOpenReceipt={onOpenReceipt}
            />
          </div>
        )}
      </div>
    </section>
  );
}

function OsmoseCard({
  title,
  tone,
  vramLabel,
  timeLabel,
  note,
  receiptId,
  onOpenReceipt,
}: {
  title: string;
  tone: "stock" | "patched" | "violation" | "neutral";
  vramLabel: string;
  timeLabel: string;
  note: string;
  receiptId: string;
  onOpenReceipt: (id: string) => void;
}) {
  return (
    <div className="rounded-sm border border-border bg-asphalt/70 p-4">
      <div className="font-display text-xl font-bold uppercase tracking-wide text-foreground">{title}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ReceiptNumber receiptId={receiptId} onOpen={onOpenReceipt} tone={tone} className="text-lg font-bold">
          {vramLabel}
        </ReceiptNumber>
        <ReceiptNumber receiptId={receiptId} onOpen={onOpenReceipt} tone={tone === "violation" ? "violation" : "neutral"}>
          {timeLabel}
        </ReceiptNumber>
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{note}</p>
    </div>
  );
}