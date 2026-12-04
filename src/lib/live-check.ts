import type { Arm } from "@/data/playground";

/** The suites whose tasks the live server can grade from one answer. */
export const LIVE_SUITES: ReadonlySet<string> = new Set([
  "template",
  "chrono",
  "netpolicy",
  "sqlite",
  "specguard",
]);

// A server scaled to zero needs a few seconds to start before it answers.
const TIMEOUT_MS = 20000;

export type WhiteCircleStatus = "ok" | "off" | "not_applicable" | "busy" | "error";

export interface LiveResult {
  verifier: string;
  arms: Arm[];
  verifyMs: number;
  roundTripMs: number;
  whiteCircle: WhiteCircleStatus;
}

/** The live server's address from the build, or null when the page runs on recorded verdicts only. */
export function liveUrl(): string | null {
  const raw = import.meta.env.VITE_HALO_PLAYGROUND_URL?.trim();
  return raw && /^https?:\/\//.test(raw) ? raw.replace(/\/+$/, "") : null;
}

interface WireArm {
  id: string;
  label: string;
  passed: boolean;
  reward: number;
  tiers: { name: string; value: number; shown: string }[];
  notes: string[];
  verify_ms: number;
}

const WC_STATUSES: readonly string[] = ["ok", "off", "not_applicable", "busy", "error"];

function isWireArm(a: unknown): a is WireArm {
  const x = a as WireArm | null;
  return (
    typeof x === "object" &&
    x !== null &&
    typeof x.label === "string" &&
    typeof x.passed === "boolean" &&
    typeof x.reward === "number" &&
    typeof x.verify_ms === "number" &&
    Array.isArray(x.notes) &&
    x.notes.every((n) => typeof n === "string") &&
    Array.isArray(x.tiers) &&
    x.tiers.every(
      (t) =>
        typeof t?.name === "string" && typeof t.value === "number" && typeof t.shown === "string",
    )
  );
}

/**
 * Asks the live server to grade one recorded task, and the answer when one is given.
 * Rejects on any failure, so the caller can fall back to the recorded verdicts.
 */
export async function liveCheck(
  url: string,
  suite: string,
  taskId: string,
  answer: string,
  signal?: AbortSignal,
): Promise<LiveResult> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  const stop = () => ctl.abort();
  signal?.addEventListener("abort", stop, { once: true });
  const t0 = performance.now();
  try {
    const res = await fetch(`${url}/verify`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        suite,
        task_id: taskId,
        ...(answer.trim() ? { completion: answer } : {}),
      }),
    });
    if (!res.ok) throw new Error(`Server answered ${res.status}.`);
    const body = (await res.json()) as {
      verifier?: unknown;
      arms?: unknown;
      verify_ms?: unknown;
      white_circle?: { status?: unknown; score?: unknown; flagged?: unknown };
    };
    const status = body.white_circle?.status;
    if (
      typeof body.verifier !== "string" ||
      typeof body.verify_ms !== "number" ||
      !Array.isArray(body.arms) ||
      !body.arms.every(isWireArm) ||
      typeof status !== "string" ||
      !WC_STATUSES.includes(status)
    ) {
      throw new Error("Unreadable answer.");
    }
    const { score, flagged } = body.white_circle ?? {};
    const wc =
      status === "ok" && typeof score === "number" && Array.isArray(flagged)
        ? { score, flagged: flagged.map(String) }
        : undefined;
    return {
      verifier: body.verifier,
      verifyMs: body.verify_ms,
      roundTripMs: performance.now() - t0,
      whiteCircle: status as WhiteCircleStatus,
      arms: (body.arms as WireArm[]).map((a) => ({
        label: a.label,
        tone: a.passed ? "good" : "bad",
        headline: `${a.passed ? "Strict pass" : "Not a strict pass"}, reward ${a.reward.toFixed(3)}`,
        tiers: a.tiers,
        notes: a.notes,
        meta: `${a.verify_ms.toFixed(1)} ms on the server`,
        ...(wc && a.id === "submitted" ? { wc } : {}),
      })),
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
