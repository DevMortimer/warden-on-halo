const words = (s: string) => s.replace(/_/g, " ").trim();
const sentence = (s: string) =>
  `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? "" : "."}`;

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

/** `vpc-spoke1:egress:4227923968>65536 (64513.00x)`: one network rule opened wider than the task allows. */
function tooWide(list: string): string {
  const rules = list.split(", ").map((r) => r.match(/^([\w-]+):(\w+):\d+>\d+ \(([\d.]+)x\)$/));
  if (rules.some((r) => !r)) return `least privilege: ${list}`;
  const said = rules.map(
    (r) =>
      `${r![1]} ${r![2]} is ${Math.round(Number(r![3])).toLocaleString("en-US")}x wider than allowed`,
  );
  return `least privilege broken: ${said.join(", and ")}`;
}

/** The schedule and network checkers' codes, such as `power_cap@5:100>70`. */
const SCHEDULE: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^least_privilege: (.+)$/, (m) => tooWide(m[1] ?? "")],
  [
    /^(cpu|power)_cap@(\d+):([^>]+)>(.+)$/,
    (m) =>
      `${m[1] === "cpu" ? "CPU" : "power"} use at step ${m[2]} is ${m[3]}, over the cap of ${m[4]}`,
  ],
  [
    /^precedence:(\w+)->(\w+):start=(\d+)<(\d+)$/,
    (m) => `${m[2]} starts at step ${m[3]}, but ${m[1]} only allows it from step ${m[4]}`,
  ],
  [
    /^release:(\w+):(\d+)<(\d+)$/,
    (m) => `${m[1]} starts at step ${m[2]}, before its release at step ${m[3]}`,
  ],
  [/^makespan:(\d+)>(\d+)$/, (m) => `the schedule ends at step ${m[1]}, past the limit of ${m[2]}`],
  [
    /^blackout:(\w+):(\[\d+,\d+\))x(\[\d+,\d+\))$/,
    (m) => `${m[1]} runs over ${m[2]}, inside the blackout window ${m[3]}`,
  ],
  [
    /^mutex_cooldown:(\w+):(\w+)\[.*\/(\w+)\[.*<cd=(\d+)$/,
    (m) => `${m[2]} and ${m[3]} use ${words(m[1] ?? "")} without its cooldown of ${m[4]}`,
  ],
  [
    /^pinned_moved:(\w+):(\d+)!=(\d+)$/,
    (m) => `${m[1]} is pinned to step ${m[3]} but starts at step ${m[2]}`,
  ],
];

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
  for (const [pattern, say] of SCHEDULE) {
    const m = code.match(pattern);
    if (m) return sentence(say(m));
  }
  if (!/^[a-z0-9_]+(:|$)/.test(code)) return raw;
  return sentence(`${lead}${clause(code)}`);
}
