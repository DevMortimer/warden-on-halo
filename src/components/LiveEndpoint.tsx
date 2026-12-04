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
    "field block w-full px-2.5 py-2 font-mono text-xs placeholder:text-quiet";

  return (
    <details className="horizon pt-6">
      <summary className="cursor-pointer text-[15px] font-medium text-ink">
        Try this task on your own endpoint
      </summary>
      <div className="mt-4 max-w-3xl space-y-4 text-sm">
        <p className="leading-relaxed text-quiet">
          Any OpenAI-compatible server: your vLLM at <code>VLLM_SERVER_URL</code>, or OpenRouter at{" "}
          <code>https://openrouter.ai/api/v1</code>. The request goes from this tab straight to that
          server. The key is kept in memory only. The reply is not graded here: the verifier and
          White Circle run inside Halo.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="label-mono">Base URL</span>
            <input
              className={input}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://localhost:8000/v1"
              spellCheck={false}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="label-mono">Model</span>
            <input
              className={input}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="model name"
              spellCheck={false}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="label-mono">API key, optional</span>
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
            className="cursor-pointer rounded-sm border border-ink bg-ink px-4 py-2 font-mono text-xs text-glow transition-colors hover:bg-transparent hover:text-ink disabled:cursor-not-allowed disabled:border-input disabled:bg-transparent disabled:text-quiet"
          >
            {busy ? "Waiting" : "Send this task"}
          </button>
          {!messages && (
            <span className="text-quiet">This task has no replayable prompt.</span>
          )}
          {error && (
            <span role="alert" className="text-caution">
              {error}
            </span>
          )}
        </div>
        {reply && (
          <div>
            <p className="font-mono text-xs text-quiet">
              {(reply.ms / 1000).toFixed(1)} s
              {reply.tokens !== null ? `, ${reply.tokens} completion tokens` : ""}
            </p>
            <pre className="code-sheet mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words p-3 text-[11px]">
              {reply.text}
            </pre>
          </div>
        )}
      </div>
    </details>
  );
}
