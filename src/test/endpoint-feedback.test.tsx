import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveEndpoint } from "@/components/LiveEndpoint";
import { CopyButton } from "@/components/CopyButton";

const messages = [{ role: "user" as const, content: "Repair the recorded task." }];
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function mount() {
  render(<LiveEndpoint messages={messages} />);
  fireEvent.click(screen.getByText("Your endpoint"));
  fireEvent.change(screen.getByLabelText("Endpoint URL"), { target: { value: "https://endpoint.example/v1" } });
  fireEvent.change(screen.getByLabelText("Model name"), { target: { value: "test-model" } });
}

describe("endpoint feedback", () => {
  it("sends only on request and displays streamed text before completion", async () => {
    let stream: ReadableStreamDefaultController<Uint8Array> | undefined;
    const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller; } });
    const fetchMock = vi.fn(async () => new Response(body, { headers: { "Content-Type": "text/event-stream" } }));
    vi.stubGlobal("fetch", fetchMock);
    mount();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send task" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await act(async () => { stream?.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"First"}}]}\n\n')); });
    expect(screen.getByLabelText("Reply, not graded")).toHaveValue("First");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    await act(async () => {
      stream?.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":" second"}}]}\n\ndata: [DONE]\n\n'));
      stream?.close();
    });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Reply received"));
    expect(screen.getByLabelText("Reply, not graded")).toHaveValue("First second");
    fireEvent.change(screen.getByLabelText("Reply, not graded"), { target: { value: "Targeted correction" } });
    expect(screen.getByLabelText("Reply, not graded")).toHaveValue("Targeted correction");
  });

  it("keeps a previous reply when the next request fails", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "Original reply" } }] })))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Send task" }));
    await waitFor(() => expect(screen.getByLabelText("Reply, not graded")).toHaveValue("Original reply"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Send task" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Send task" }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("Reply, not graded")).toHaveValue("Original reply");
    expect(screen.getByRole("button", { name: "Send task" })).toBeEnabled();
  });

  it("cancels an unanswered request without trapping the controls", async () => {
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError")));
    })));
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Send task" }));
    expect(screen.getByRole("status")).toHaveTextContent("Connecting");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Request cancelled"));
    expect(screen.getByRole("button", { name: "Send task" })).toBeEnabled();
  });
});

describe("manual copy fallback", () => {
  it("exposes selectable text when clipboard access is denied", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) } });
    render(<CopyButton text="python reproduce.py" label="Copy command" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy command" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Clipboard unavailable"));
    expect(screen.getByRole("textbox", { name: "Copy command text" })).toHaveValue("python reproduce.py");
  });
});
