import { useEffect, useRef, useState } from "react";
import type { Message } from "@/data/playground";
import { ActionButton } from "./ActionButton";
import { Button } from "./ui/button";

const TIMEOUT_MS = 90000;

/** Sends a recorded prompt only on request. Credentials stay in memory. */
export function LiveEndpoint({ messages }: { messages: Message[] | undefined }) {
  const [url, setUrl] = useState("");
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const controller = useRef<AbortController | null>(null);
  const cancelled = useRef(false);
  const started = useRef(0);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setElapsed((performance.now() - started.current) / 1000), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const send = async () => {
    if (!messages || busy) return;
    const ctl = new AbortController();
    controller.current = ctl;
    cancelled.current = false;
    const timer = window.setTimeout(() => ctl.abort(), TIMEOUT_MS);
    started.current = performance.now();
    setElapsed(0);
    setBusy(true);
    setError(null);
    setStatus("Connecting to endpoint");
    // Keep the previous reply until the endpoint actually supplies new text.
    let output = "";
    try {
      const res = await fetch(`${url.trim().replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        signal: ctl.signal,
        headers: {
          "Content-Type": "application/json",
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify({ model: model.trim(), messages, stream: true, temperature: 0, max_tokens: 1024 }),
      });
      if (!res.ok) throw new Error(`Endpoint returned ${res.status}.`);
      if (res.headers.get("content-type")?.includes("text/event-stream")) {
        const reader = res.body?.getReader();
        if (!reader) throw new Error("Empty response.");
        const decoder = new TextDecoder();
        let buffer = "";
        const consume = (line: string) => {
          const data = line.trim();
          if (!data.startsWith("data:")) return;
          const payload = data.slice(5).trim();
          if (!payload || payload === "[DONE]") return;
          const chunk = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
          const text = chunk.choices?.[0]?.delta?.content;
          if (text) {
            output += text;
            setReply(output);
            setStatus("Receiving reply");
          }
        };
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          lines.forEach(consume);
        }
        buffer += decoder.decode();
        consume(buffer);
      } else {
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        output = body.choices?.[0]?.message?.content ?? "";
        if (output) setReply(output);
      }
      if (!output) throw new Error("No reply text. Previous reply kept.");
      setStatus("Reply received. Not graded.");
    } catch (e) {
      if (ctl.signal.aborted) {
        setStatus(cancelled.current ? "Request cancelled. Reply kept." : "Request timed out. Reply kept.");
      } else {
        setError(e instanceof Error && /^(Endpoint|No reply|Empty response)/.test(e.message)
          ? e.message
          : "Endpoint unavailable. Check its address and browser access settings.");
        setStatus("");
      }
    } finally {
      window.clearTimeout(timer);
      setElapsed((performance.now() - started.current) / 1000);
      setBusy(false);
    }
  };

  const ready = Boolean(messages) && /^https?:\/\//.test(url.trim()) && model.trim() !== "" && !busy;
  const input = "field block w-full px-2.5 py-2 font-mono text-xs placeholder:text-quiet";

  return (
    <details className="horizon pt-6">
      <summary className="cursor-pointer text-[0.9375rem] font-medium text-ink">Your endpoint</summary>
      <div className="mt-4 max-w-3xl space-y-4 text-sm">
        <p className="leading-relaxed text-quiet">
          Sends the selected task directly to your OpenAI-compatible endpoint. The key stays in this tab. Replies are not graded.
        </p>
        <details>
          <summary className="cursor-pointer text-sm text-ink">Request preview</summary>
          <pre tabIndex={0} role="region" aria-label="Request preview" className="code-sheet mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words p-3 text-xs">{JSON.stringify(messages ?? [], null, 2)}</pre>
        </details>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="label-mono">Endpoint URL</span>
            <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://endpoint.example/v1" spellCheck={false} disabled={busy} />
          </label>
          <label className="block space-y-1.5">
            <span className="label-mono">Model name</span>
            <input className={input} value={model} onChange={(e) => setModel(e.target.value)} spellCheck={false} disabled={busy} />
          </label>
          <label className="block space-y-1.5">
            <span className="label-mono">API key, optional</span>
            <input className={input} type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" disabled={busy} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={send} disabled={!ready}>{busy ? "Receiving" : "Send task"}</ActionButton>
          {busy && <Button variant="outline" onClick={() => { cancelled.current = true; controller.current?.abort(); }}>Cancel</Button>}
          {!messages && <span className="text-quiet">No recorded prompt for this task.</span>}
          {error && <span role="alert" className="text-caution">{error}</span>}
        </div>
        <p role="status" className="text-xs text-quiet">{status}</p>
        {(busy || elapsed > 0) && <p aria-hidden="true" className="font-mono-num text-xs text-quiet">{elapsed.toFixed(0)} s elapsed</p>}
        {reply && <label className="block space-y-2">
          <span className="text-sm font-medium text-ink">Reply, not graded</span>
          <textarea className="field block h-64 w-full p-3 font-mono text-xs" value={reply} onChange={(e) => setReply(e.target.value)} readOnly={busy} spellCheck={false} />
        </label>}
      </div>
    </details>
  );
}
