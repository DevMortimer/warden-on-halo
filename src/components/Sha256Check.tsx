import { useState } from "react";
import { FIXTURES, type Artifact } from "@/data/fixtures";
import { AUDITABLE, verifyArtifact, type Verdict } from "@/lib/sha256";
import { cn } from "@/lib/utils";
import { ActionButton } from "./ActionButton";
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
}: {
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
      <button
        type="button"
        onClick={() => run(artifact)}
        disabled={check.phase === "running"}
        className="mt-1.5 cursor-pointer rounded-sm border border-input px-2 py-1 font-mono text-[11px] text-ink transition-colors hover:border-ink disabled:cursor-progress pointer-coarse:min-h-11 pointer-coarse:px-3"
      >
        {label}
      </button>
      <CheckResult file={file} artifact={artifact} check={check} named={named} />
    </div>
  );
}

/** One click picks a bundled source file at random and hashes it. */
export function AuditBar() {
  const [pick, setPick] = useState<(typeof AUDITABLE)[number] | null>(null);
  const [check, run] = useSha256Check();

  const audit = () => {
    const others = AUDITABLE.filter((a) => a.file !== pick?.file);
    const next = others[Math.floor(Math.random() * others.length)]!;
    setPick(next);
    run(FIXTURES.artifacts[next.file]!);
  };

  return (
    <div className="mt-8 max-w-2xl" data-tool="audit">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ActionButton onClick={audit} disabled={check.phase === "running"}>
          Audit a random receipt
        </ActionButton>
        <p className="text-sm text-quiet">
          Your browser hashes one of {Object.keys(FIXTURES.artifacts).length} raw result files and
          compares the SHA-256.
        </p>
      </div>
      {pick && (
        <>
          <CheckResult
            file={pick.file}
            artifact={FIXTURES.artifacts[pick.file]!}
            check={check}
            named
          />
          <p className="mt-1.5 font-mono text-[11px] text-quiet">
            receipt <Fig id={pick.receipt} text={pick.receipt} small />
          </p>
        </>
      )}
    </div>
  );
}
