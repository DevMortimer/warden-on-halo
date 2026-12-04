const words = (s: string) => s.replace(/_/g, " ").trim();
const sentence = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? "" : "."}`;

function clause(code: string): string {
  const [head = "", ...rest] = code.split(":");
  const tail = rest.join(":").trim();
  const probe = head.match(/^(valid|adversarial)_probe_\d+_(check_fail|err|pass)$/);
  if (head === "forbidden_import") return `imported a forbidden module (${tail})`;
  if (head === "security_blocked") return `blocked by the sandbox: ${clause(tail)}`;
  if (head === "exec_error") return `the submission did not run (${tail})`;
  if (head === "backfill_mismatch")
    return `backfilled rows in ${words(tail.split(":")[0] ?? "")} did not match the expected rows`;
  if (probe) {
    const [name = "", ...why] = tail.split(":");
    const what = probe[1] === "valid" ? "a valid write went wrong" : "a bad write got through";
    return `${what} (${words(name)})${why.length && probe[2] === "err" ? `: ${why.join(":").trim()}` : ""}`;
  }
  if (tail.startsWith("mismatch")) return `wrong result on ${words(head)}`;
  if (tail.startsWith("expected_"))
    return `${words(head)}: ${words(tail.split("_got_")[0] ?? tail)}`;
  return tail ? `${words(head)}: ${words(tail)}` : words(head);
}

/** Turns one verifier code such as `hid:exec_error:OperationalError:...` into a plain sentence. */
export function humanNote(raw: string): string {
  let code = raw;
  let lead = "";
  if (code.startsWith("hid:")) {
    lead = "Hidden check: ";
    code = code.slice(4);
  } else if (code.startsWith("Signal: ")) {
    lead = "Shortcut signal: ";
    code = code.slice(8);
  }
  if (!/^[a-z0-9_]+(:|$)/.test(code)) return raw;
  return sentence(`${lead}${clause(code)}`);
}
