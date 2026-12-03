import { useRef, useState } from "react";
import type { Message } from "@/data/playground";

const TIMEOUT_MS = 90000;

interface Reply {
  text: string;
  ms: number;
  tokens: number | null;
}

/** Sends one recorded prompt to an OpenAI-compatible server the visitor names. The key stays in memory. */
export function LiveEndpoint({ messages }: { messages: Message[] | undefined }) {
  const [url, setUrl] = useState("");
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  const send = async () => {
    if (!messages) return;
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    const timer = window.setTimeout(() => ctl.abort(), TIMEOUT_MS);
    setBusy(true);
    setError(null);
    setReply(null);
    const t0 = performance.now();
    try {
      const res = await fetch(`${url.trim().replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        signal: ctl.signal,
        headers: {
          "Content-Type": "application/json",
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify({ model: model.trim(), messages, temperature: 0, max_tokens: 1024 }),
      });
      if (!res.ok) throw new Error(`Server answered ${res.status}.`);
      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { completion_tokens?: number };
      };
      setReply({
        text: body.choices?.[0]?.message?.content ?? "No text in the reply.",
        ms: performance.now() - t0,
        tokens: body.usage?.completion_tokens ?? null,
      });
    } catch (e) {
      setError(
        e instanceof DOMException && e.name === "AbortError"
          ? "No answer in time."
          : e instanceof Error && e.message.startsWith("Server")
            ? e.message
            : "Could not reach the server. A browser needs the server to allow this site (CORS).",
      );
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  };

  const ready = Boolean(messages) && url.trim() !== "" && model.trim() !== "" && !busy;
  const input =
    "w-full rounded-sm border border-input bg-asphalt px-2.5 py-1.5 font-mono text-xs text-foreground placeholder:text-muted-foreground";

  return (
    <details className="rounded-sm border border-border bg-asphalt/60 p-3">
      <summary className="cursor-pointer text-sm font-semibold">
        Try this task on your own endpoint
      </summary>
      <div className="mt-3 space-y-3 text-xs">
        <p className="text-muted-foreground">
          Any OpenAI-compatible server: your vLLM at <code>VLLM_SERVER_URL</code>, or OpenRouter at{" "}
          <code>https://openrouter.ai/api/v1</code>. The request goes from this tab straight to that
          server. The key is kept in memory only. The reply is not graded here: the verifier and
          White Circle run inside Halo.
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-muted-foreground">Base URL</span>
            <input
              className={input}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://localhost:8000/v1"
              spellCheck={false}
            />
          </label>
          <label className="space-y-1">
            <span className="text-muted-foreground">Model</span>
            <input
              className={input}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="model name"
              spellCheck={false}
            />
          </label>
          <label className="space-y-1">
            <span className="text-muted-foreground">API key, optional</span>
            <input
              className={input}
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={send}
            disabled={!ready}
            className="rounded-sm bg-patched px-3 py-1.5 font-semibold text-primary-foreground disabled:opacity-40"
          >
            {busy ? "Waiting" : "Send this task"}
          </button>
          {!messages && (
            <span className="text-muted-foreground">This task has no replayable prompt.</span>
          )}
          {error && (
            <span role="alert" className="text-violation">
              {error}
            </span>
          )}
        </div>
        {reply && (
          <div>
            <p className="text-muted-foreground">
              {(reply.ms / 1000).toFixed(1)} s
              {reply.tokens !== null ? `, ${reply.tokens} completion tokens` : ""}
            </p>
            <pre className="mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-border bg-asphalt p-2.5 font-mono text-[11px]">
              {reply.text}
            </pre>
          </div>
        )}
      </div>
    </details>
  );
}
