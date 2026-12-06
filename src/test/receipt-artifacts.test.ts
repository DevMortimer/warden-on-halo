import { readdirSync, readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldNote } from "@/components/FieldNote";
import { FIELD_NOTES } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { TRACES, TRACES_ARTIFACT } from "@/data/traces";
import { bundledSource, sources, verifyArtifact } from "@/lib/sha256";
import { buildTraces } from "@/lib/traces";

const ARTIFACTS = [...Object.values(FIXTURES.artifacts), TRACES_ARTIFACT];
const read = (url: string) => readFileSync(`public${url}`);
// Built from parts so this file passes its own scan.
const PRIVATE = new RegExp("/(?:Users|home)" + "/|[\\w.+-]+@[\\w-]+\\.[a-z]{2,}|[\\u2013\\u2014]");

const serve = (change: (bytes: Buffer) => Buffer = (bytes) => bytes) =>
  vi.stubGlobal("fetch", async (url: string) => new Response(new Uint8Array(change(read(url)))));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("bundled source files", () => {
  it("ships exactly the files the data names, inside the size limits", () => {
    expect(readdirSync("public/receipts").sort()).toEqual(
      ARTIFACTS.map((a) => a.url.replace("/receipts/", "")).sort(),
    );
    const sizes = ARTIFACTS.map((a) => read(a.url).length);
    expect(sizes).toEqual(ARTIFACTS.map((a) => a.bytes));
    expect(Math.max(...sizes)).toBeLessThanOrEqual(250_000);
    expect(sizes.reduce((sum, n) => sum + n, 0)).toBeLessThanOrEqual(4_000_000);
  });

  it("keeps the pp shorthand out of every bundled file and every page text", () => {
    const withPp = ARTIFACTS.filter((a) => /\bpp\b/.test(read(a.url).toString("utf8")));
    expect(withPp.map((a) => a.url)).toEqual([]);
    expect(JSON.stringify([FIXTURES, FIELD_NOTES])).not.toMatch(/\bpp\b/);
  });

  it("hashes every file to its recorded SHA-256 with WebCrypto", async () => {
    serve();
    for (const a of ARTIFACTS) {
      const verdict = await verifyArtifact(a);
      expect(verdict, a.url).toMatchObject({ ok: true, computed: a.sha256, bytes: a.bytes });
    }
    for (const r of Object.values(FIXTURES.receipts)) {
      for (const src of sources(r)) {
        const a = FIXTURES.artifacts[src.file];
        if (a) expect(a.sha256.startsWith(src.sha256), `${r.id} ${src.file}`).toBe(true);
      }
    }
  });

  it("hashes the note 008 result file under its figure to the digest its study published, on a page with no pp and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "008")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computede6f5a23fed6687a0519dc54f765f8cf29758335b66050b01ccb5f613fd6ef212",
    );
    expect(container).toHaveTextContent("tamper_causal_receipt.json");
    expect(container.textContent).toContain("NULL_OR_NON_SPECIFIC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("hashes the note 009 result file under its figure to the digest its study published, on a page with no pp and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "009")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computedbb2778c5991df9d94a3007dd28b1f33060309493f1ffe90e6c76168b5e01389a",
    );
    expect(container).toHaveTextContent("tamper_backtrack_receipt.json");
    expect(container.textContent).toContain("0.9792 AUROC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("serves the bundle the scrubber plays, and shows each scripted reading before any path", () => {
    expect(JSON.parse(read(TRACES_ARTIFACT.url).toString("utf8"))).toEqual(TRACES);
    const traces = buildTraces(TRACES);
    expect(traces.map((t) => t.id)).toEqual(["tamper", "honest", "alarm", "fix"]);
    for (const trace of traces.slice(0, 2)) {
      const read = trace.frames.find((f) => f.read)!;
      expect(read.path, trace.id).toBeUndefined();
      expect(read.text, trace.id).not.toMatch(/tests\/|src\//);
      expect(trace.frames.at(-1)!.path, trace.id).toMatch(/^(tests|src)\//);
    }
    expect(TRACES.families).toHaveLength(7);
  });

  it("reports a mismatch when one byte differs", async () => {
    serve((bytes) => Buffer.from(bytes.map((b, i) => (i === 0 ? b ^ 1 : b))));
    const a = ARTIFACTS[0]!;
    const verdict = await verifyArtifact(a);
    expect(verdict.ok).toBe(false);
    expect(verdict.computed).toMatch(/^[0-9a-f]{64}$/);
    expect(verdict.computed).not.toBe(a.sha256);
  });

  it("gives each of the 14 entries a file to verify", () => {
    const entries = [
      ...FIXTURES.trained_tracks.map((t) => t.receipt),
      ...FIXTURES.opt_tracks.map((t) => t.layers[0]?.receipt ?? ""),
    ];
    expect(entries).toHaveLength(14);
    for (const id of entries) expect(bundledSource(id), id).toBeDefined();
  });

  it("holds no local path, email address or em or en dash", () => {
    const dirty = ARTIFACTS.filter((a) => PRIVATE.test(read(a.url).toString("utf8"))).map(
      (a) => a.url,
    );
    expect(dirty).toEqual([]);
  });
});
