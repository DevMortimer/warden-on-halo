import { useState } from "react";
import { FIXTURES, type OsmoseCell } from "@/data/fixtures";
import { Fig } from "./Fig";
import { HwChip } from "./HwChip";
import { Seg } from "./Seg";

const METHODS = [
  ["stock", "Stock PyTorch with checkpointing"],
  ["soc", "PyTorch save_on_cpu"],
  ["osmose", "Osmose"],
] as const;

const STATE_TEXT = {
  ok: "text-patched",
  fail: "text-violation",
  skip: "text-muted-foreground",
} as const;

function Column({ name, cell }: { name: string; cell: OsmoseCell }) {
  return (
    <div className="space-y-1.5 rounded-sm border border-border bg-asphalt/70 p-3">
      <h5 className="font-display text-lg uppercase tracking-wide">{name}</h5>
      <p className={`text-sm font-semibold ${STATE_TEXT[cell.s]}`}>{cell.state}</p>
      {cell.lines.length > 0 && (
        <ul className="space-y-0.5 font-mono-num text-xs text-muted-foreground">
          {cell.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OsmoseCrossover() {
  const devices = FIXTURES.osmose.devices;
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? "");
  const [lengths, setLengths] = useState<Record<string, string>>({});
  const device = devices.find((d) => d.id === deviceId) ?? devices[0];
  if (!device) return null;
  const len = lengths[device.id] ?? device.default;
  const row = device.lengths.find((l) => l.len === len) ?? device.lengths[0];
  if (!row) return null;

  return (
    <div className="space-y-3" data-tool="osmose">
      <Seg
        label="GPU"
        value={device.id}
        onPick={setDeviceId}
        options={devices.map((d) => ({ value: d.id, text: d.label }))}
      />
      <Seg
        label="Sequence length in tokens"
        value={row.len}
        onPick={(v) => setLengths((m) => ({ ...m, [device.id]: v }))}
        options={device.lengths.map((l) => ({ value: l.len, text: l.len }))}
      />
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <HwChip hw={device.hw} /> {device.model}, {row.len} tokens, one step
      </p>
      <div className="grid gap-3 md:grid-cols-3" aria-live="polite">
        {METHODS.map(([key, name]) => (
          <Column key={key} name={name} cell={row.cells[key]} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        <Fig id={row.receipt} small tone="good" /> peak GPU memory with Osmose. Open it for all
        three rows.
      </p>
    </div>
  );
}
