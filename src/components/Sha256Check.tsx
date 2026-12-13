import { useRef, useState, type ReactNode } from "react";
import { FIXTURES, type Artifact } from "@/data/fixtures";
import { AUDITABLE, bundledSource, verifyArtifact, type Verdict } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";

type Check =
  | { phase: "idle" }
  | { phase: "running" }
  | { phase: "done"; verdict: Verdict }
  | { phase: "failed"; reason: string };

function useSha256Check() {
  const [check, setCheck] = useState<Check>({ phase: "idle" });
  const run = async (artifact: Artifact) => {
    setCheck({ phase: "running" });
    try {
      setCheck({ phase: "done", verdict: await verifyArtifact(artifact) });
    } catch (error) {
      setCheck({ phase: "failed", reason: error instanceof Error ? error.message : String(error) });
    }
  };
  return [check, run] as const;
}

function CheckResult({
  file,
  artifact,
  check,
  named,
}: {
  file: string;
  artifact: Artifact;
  check: Check;
  named: boolean;
}) {
  if (check.phase === "idle") return null;
  if (check.phase === "running")
    return (
      <p role="status" className="mt-2 font-mono text-[11px] text-quiet">
        Hashing
      </p>
    );
  if (check.phase === "failed")
    return (
      <p role="status" className="mt-2 font-mono text-[11px] text-caution">
        Not checked: {check.reason}
      </p>
    );

  const { ok, computed, bytes, ms } = check.verdict;
  return (
    <div
      role="status"
      data-sha256-verdict={ok ? "verified" : "mismatch"}
      className="mt-2 space-y-1.5 font-mono text-[11px] leading-snug"
    >
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-quiet">
        <span
          className={cn(
            "rounded-sm border px-1.5 py-0.5 text-[10px] uppercase leading-none tracking-[0.06em]",
            ok ? "border-ink bg-ink text-glow" : "border-caution text-caution",
          )}
        >
          {ok ? "Verified" : "Mismatch"}
        </span>
        <span>
          {bytes.toLocaleString("en-US")} bytes, hashed in your browser in{" "}
          {ms < 1 ? "under 1 ms" : `${ms.toFixed(1)} ms`}
        </span>
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
        {named && (
          <>
            <dt className="text-quiet">file</dt>
            <dd className="break-all text-ink">{file}</dd>
          </>
        )}
        <dt className="text-quiet">recorded</dt>
        <dd className="break-all text-ink">{artifact.sha256}</dd>
        <dt className="text-quiet">computed</dt>
        <dd className={cn("break-all", ok ? "text-ink" : "text-caution")}>{computed}</dd>
      </dl>
    </div>
  );
}

/** Hashes one bundled source file on click. Renders nothing for a file that does not ship with the page. */
export function VerifyButton({
  file,
  named = false,
  artifact = file ? FIXTURES.artifacts[file] : undefined,
  label = "Verify SHA-256",
  aside,
}: {
  /** Shown on the button's own line. */
  aside?: ReactNode;
  file: string | undefined;
  named?: boolean;
  /** A served file the receipts do not list. */
  artifact?: Artifact;
  label?: string;
}) {
  const [check, run] = useSha256Check();
  if (!file || !artifact) return null;
  return (
    <div data-verify={file}>
      <div className="flex flex-wrap items-center gap-x-3">
        <button
          type="button"
          onClick={() => run(artifact)}
          disabled={check.phase === "running"}
          className="hit mt-1.5 cursor-pointer rounded-sm border border-input px-2 py-1 font-mono text-[11px] text-ink transition-colors hover:border-ink disabled:cursor-progress pointer-coarse:min-h-11 pointer-coarse:px-3"
        >
          {label}
        </button>
        {aside}
      </div>
      <CheckResult file={file} artifact={artifact} check={check} named={named} />
    </div>
  );
}

const x = (id: string, digits: number) =>
  `${Number.parseFloat(FIXTURES.receipts[id]!.figure).toFixed(digits)}×`;
const share = (id: string) =>
  `${(FIXTURES.trained_tracks.find((t) => t.receipt === id)!.trained * 100).toFixed(1)}%`;

/** Five headline results, each with a raw file that ships with the page. */
const FLAGSHIP = [
  { receipt: "opt-hf-gpu", label: `H200 training, ${x("opt-hf-gpu", 2)} faster` },
  { receipt: "hast-v11", label: `C++ data prep, ${x("hast-v11", 1)} faster` },
  { receipt: "np-held-pass", label: `Nemotron 30B, ${share("np-held-pass")} repaired` },
  { receipt: "cp-held-pass", label: `Gemma 26B, ${share("cp-held-pass")} repaired` },
  {
    receipt: "nft-meta-composite",
    label: `Muse Glimmer 30B, ${share("nft-meta-composite")} safe fixes`,
  },
].map((f) => ({ ...f, file: bundledSource(f.receipt)! }));

type Pick = { receipt: string; file: string };

/** Pick a result and this browser hashes its raw file. The last verdict stays up while the next one is computed. */
export function ProofVerifier() {
  const [shown, setShown] = useState<{ pick: Pick; check: Check } | null>(null);
  const latest = useRef(0);
  const [pending, setPending] = useState<string | null>(null);

  const verify = async (pick: Pick) => {
    const turn = ++latest.current;
    setPending(pick.receipt);
    let check: Check;
    try {
      check = { phase: "done", verdict: await verifyArtifact(FIXTURES.artifacts[pick.file]!) };
    } catch (error) {
      check = { phase: "failed", reason: error instanceof Error ? error.message : String(error) };
    }
    // A slower earlier fetch must not overwrite the result of a later click.
    if (turn === latest.current) {
      setShown({ pick, check });
      setPending(null);
    }
  };
  const random = () => {
    const others = AUDITABLE.filter((a) => a.file !== shown?.pick.file);
    verify(others[Math.floor(Math.random() * others.length)]!);
  };

  return (
    <section aria-labelledby="verify-h" data-tool="verifier" className="panel p-5 sm:p-6">
      <h2 id="verify-h" className="text-[17px] font-semibold text-ink">
        Check a result yourself
      </h2>
      <p className="mt-1 text-sm text-quiet">Source-file integrity check, not independent validation of the findings.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {FLAGSHIP.map((f) => (
          <button
            key={f.receipt}
            type="button"
            data-pick={f.receipt}
            aria-pressed={shown?.pick.file === f.file}
            onClick={() => verify(f)}
            className="pill"
          >
            {f.label}
          </button>
        ))}
        <button type="button" data-pick="random" onClick={random} className="pill border-dashed">
          Random receipt
        </button>
      </div>
      <p role="status" className="mt-2 text-xs text-quiet">{pending ? `Checking ${pending}` : ""}</p>
      <div className="mt-2 min-h-28" aria-live="polite">
        {shown ? (
          <>
            <CheckResult
              file={shown.pick.file}
              artifact={FIXTURES.artifacts[shown.pick.file]!}
              check={shown.check}
              named
            />
            <p className="mt-2 font-mono text-[11px] text-quiet">
              receipt <Fig id={shown.pick.receipt} text={shown.pick.receipt} small />
            </p>
          </>
        ) : (
          <p className="pt-3 font-mono text-[11px] leading-relaxed text-quiet">
            {Object.keys(FIXTURES.artifacts).length} source files. Hashes are computed locally.
          </p>
        )}
      </div>
    </section>
  );
}
