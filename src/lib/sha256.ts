import { FIXTURES, type Artifact, type Receipt } from "@/data/fixtures";

export interface Verdict {
  ok: boolean;
  computed: string;
  bytes: number;
  /** Time spent hashing, without the download. */
  ms: number;
}

/** Hash a bundled source file in this browser and compare it with the digest recorded at build time. */
export async function verifyArtifact(artifact: Artifact): Promise<Verdict> {
  // Browsers expose crypto.subtle on secure pages only.
  if (!globalThis.crypto?.subtle) throw new Error("this page needs https to hash a file");
  const response = await fetch(artifact.url);
  if (!response.ok) throw new Error(`the file did not load (HTTP ${response.status})`);
  const data = await response.arrayBuffer();
  const start = performance.now();
  const hash = await crypto.subtle.digest("SHA-256", data);
  const ms = performance.now() - start;
  const computed = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return {
    ok: computed === artifact.sha256 && data.byteLength === artifact.bytes,
    computed,
    bytes: data.byteLength,
    ms,
  };
}

export const sources = (r: Receipt) => [r.source, ...(r.also ?? [])];

/** The first source file of a receipt that ships with the page. */
export const bundledSource = (id: string) =>
  sources(FIXTURES.receipts[id]!).find((s) => FIXTURES.artifacts[s.file])?.file;

/** Every receipt and source file pair the page can verify. */
export const AUDITABLE = Object.values(FIXTURES.receipts).flatMap((r) =>
  sources(r)
    .filter((s) => FIXTURES.artifacts[s.file])
    .map((s) => ({ receipt: r.id, file: s.file })),
);
