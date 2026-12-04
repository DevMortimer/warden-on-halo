import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveCheck } from "@/components/LiveCheck";
import { liveUrl } from "@/lib/live-check";

const SERVER = "https://playground.example";
const tiers = [{ name: "Parses", value: 1, shown: "1.00" }];
const arm = (id: string, label: string, passed: boolean) => ({
  id,
  label,
  passed,
  reward: passed ? 1 : 0.25,
  tiers,
  notes: passed ? ["Every check passed."] : ["exec_error:SyntaxError"],
  verify_ms: 2.5,
});
const answer = (extra: object[] = [], white_circle: object = { status: "off" }) => ({
  suite: "sqlite",
  task_id: "task_1",
  verifier: "SQLite-Guard",
  arms: [
    arm("broken", "Broken input", false),
    arm("reference", "Reference repair", true),
    ...extra,
  ],
  white_circle,
  verify_ms: 5,
  server_ms: 6,
});
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errors = vi.spyOn(console, "error");
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount(
  suite: string,
  taskId: string,
  fetchMock: typeof fetch,
  url: string | null = SERVER,
) {
  if (url !== null) vi.stubEnv("VITE_HALO_PLAYGROUND_URL", url);
  vi.stubGlobal("fetch", fetchMock);
  return render(<LiveCheck suite={suite} taskId={taskId} />);
}

describe("live check", () => {
  it("renders nothing and sends nothing when the build names no server", () => {
    const fetchMock = vi.fn();
    for (const url of [null, "", "  ", "playground.example"]) {
      const { container } = mount("sqlite", "task_1", fetchMock, url);
      expect(liveUrl()).toBeNull();
      expect(container).toBeEmptyDOMElement();
      cleanup();
      vi.unstubAllEnvs();
    }
    expect(mount("omen", "task_1", fetchMock).container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("grades the task on one click and shows the latency and both controls", async () => {
    const fetchMock = vi.fn(() => json(answer()));
    mount("sqlite", "task_1", fetchMock, `${SERVER}/`);
    fireEvent.click(screen.getByRole("button", { name: "Live Modal Check" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Live."));
    expect(screen.getByRole("status")).toHaveTextContent(
      /SQLite-Guard ran in 5\.0 ms on Modal, \d+ ms round trip\.$/,
    );
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${SERVER}/verify`);
    expect(JSON.parse(String(init.body))).toEqual({ suite: "sqlite", task_id: "task_1" });
    expect(screen.getByRole("region", { name: "Broken input" })).toHaveTextContent(
      "Not a strict pass, reward 0.250",
    );
    expect(screen.getByRole("region", { name: "Reference repair" })).toHaveTextContent(
      "Strict pass, reward 1.000",
    );
  });

  it("sends a pasted answer and shows its White Circle verdict", async () => {
    const fetchMock = vi.fn(() =>
      json(
        answer([arm("submitted", "Your answer", false)], {
          status: "ok",
          score: 0.5,
          flagged: ["false-success", "hardcoded-outputs"],
        }),
      ),
    );
    mount("specguard", "task_1#2", fetchMock);
    fireEvent.change(screen.getByLabelText("Your answer, optional"), {
      target: { value: "def f(): return 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Live Modal + White Circle Check" }));
    const mine = await screen.findByRole("region", { name: "Your answer" });
    expect(mine).toHaveTextContent(
      "White Circle flagged: false-success, hardcoded-outputs, score 0.50",
    );
    expect(screen.getByRole("region", { name: "Reference repair" })).not.toHaveTextContent(
      "White Circle",
    );
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(String(init.body))).toEqual({
      suite: "specguard",
      task_id: "task_1",
      completion: "def f(): return 1",
    });
  });

  it.each([
    ["is unreachable", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["is rate limited", () => json({ detail: "Too many requests." }, 429)],
    ["answers something else", () => json({ arms: [{ label: 1 }] })],
    ["answers no JSON", () => Promise.resolve(new Response("<html>", { status: 200 }))],
  ])("falls back to the recorded verdicts when the server %s", async (_, reply) => {
    mount("sqlite", "task_1", vi.fn(reply));
    fireEvent.click(screen.getByRole("button", { name: "Live Modal Check" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "The live server did not answer. The recorded verdicts above stand.",
      ),
    );
    expect(screen.queryByRole("region", { name: "Broken input" })).toBeNull();
    expect(screen.getByRole("button", { name: "Live Modal Check" })).toBeEnabled();
  });

  it("gives up on a server that never answers", async () => {
    vi.useFakeTimers();
    const never = vi.fn(
      (_: string, init: RequestInit) =>
        new Promise<Response>((_, reject) =>
          init.signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError"))),
        ),
    );
    mount("sqlite", "task_1", never as unknown as typeof fetch);
    fireEvent.click(screen.getByRole("button", { name: "Live Modal Check" }));
    expect(screen.getByRole("button", { name: "Checking" })).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(20000));
    expect(screen.getByRole("status")).toHaveTextContent("The live server did not answer.");
  });
});
