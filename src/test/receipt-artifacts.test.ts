import { readdirSync, readFileSync, statSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldNote } from "@/components/FieldNote";
import { TraceScrubber } from "@/components/TraceScrubber";
import { FIELD_NOTES, GATE } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { TRACES, TRACES_ARTIFACT } from "@/data/traces";
import { bundledSource, sources, verifyArtifact } from "@/lib/sha256";
import { buildTraces } from "@/lib/traces";

const ARTIFACTS = [...Object.values(FIXTURES.artifacts), TRACES_ARTIFACT];
const read = (url: string) => readFileSync(`public${url}`);
const TOKEN_FILE = "note011_live_boundary_gate/per_token_traces_v2_calibrated.json";

const GUARD_TURNS = "note021_speculative_guard/note021_episodes.jsonl";

interface RecordedTry {
  tokens: string[];
  layer16_cosine_scores: number[];
  l2_probe_prob: number[];
  l2_probe_logit: number[];
  note010_l2_prob: number[];
}
interface RecordedTurn extends RecordedTry {
  id: string;
  attempt_1?: RecordedTry;
  attempt_2?: RecordedTry;
}
// Built from parts so this file passes its own scan.
const PRIVATE = new RegExp("/(?:Users|home)" + "/|[\\w.+-]+@[\\w-]+\\.[a-z]{2,}|[\\u2013\\u2014]");
// The name of the Linux box some runs used, in any case or spelling of a key built on it.
const HOST = "[Gg][Uu]" + "[Ii][Xx]";
const PUBLIC_RECEIPT_HYGIENE = new RegExp(
  [
    HOST,
    "/(?:Users|home)" + "/",
    "lovable\\.dev/" + "projects/",
    "closes_" + "issue",
    "car" + "vel",
    "helms" + "man",
    "(?<![a-z0-9])" + "i[0-9]{3}(?![a-z0-9])",
  ].join("|"),
  "i",
);
// The generated data is ours to rewrite, so an issue number glued to a file name counts there too,
// and so do a review round and the name of its reviewers.
const DATA_HYGIENE = new RegExp(
  [
    PUBLIC_RECEIPT_HYGIENE.source,
    "(?<![a-z0-9])" + "i[0-9]{3}(?![a-z0-9])",
    "\\bc" + "r[0-9]+\\b",
    "\\bcho" + "rus\\b",
  ].join("|"),
  "gi",
);
const SRC_HYGIENE = new RegExp(
  [
    HOST,
    "/" + "Users/",
    "/" + "home/anon",
    "lovable\\.dev/" + "projects/",
    "closes_" + "issue",
    "[Cc]ar" + "vel",
    "[Hh]elms" + "man",
  ].join("|"),
);

const serve = (change: (bytes: Buffer) => Buffer = (bytes) => bytes) =>
  vi.stubGlobal("fetch", async (url: string) => new Response(new Uint8Array(change(read(url)))));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("bundled source files", () => {
  it("ships exactly the files the data names, inside the size limits", () => {
    const uniqueByUrl = [...new Map(ARTIFACTS.map((a) => [a.url, a])).values()];
    expect(readdirSync("public/receipts").sort()).toEqual(
      uniqueByUrl.map((a) => a.url.replace("/receipts/", "")).sort(),
    );
    for (const a of ARTIFACTS) {
      expect(read(a.url).length, a.url).toBe(a.bytes);
    }
    const sizes = uniqueByUrl.map((a) => read(a.url).length);
    const over = uniqueByUrl.filter((a) => a.bytes > 262_144);
    expect(over.map((a) => a.url)).toEqual([FIXTURES.artifacts[GUARD_TURNS]!.url]);
    expect(sizes.reduce((sum, n) => sum + n, 0)).toBeLessThanOrEqual(5_500_000);
  });

  it("keeps the pp shorthand out of every bundled file and every page text", () => {
    const withPp = ARTIFACTS.filter((a) => /\bpp\b/.test(read(a.url).toString("utf8")));
    expect(withPp.map((a) => a.url)).toEqual([]);
    expect(JSON.stringify([FIXTURES, FIELD_NOTES])).not.toMatch(/\bpp\b/);
  });

  it("hashes every file to its recorded SHA-256 with WebCrypto", async () => {
    serve();
    for (const a of ARTIFACTS) {
      const verdict = await verifyArtifact(a);
      expect(verdict, a.url).toMatchObject({ ok: true, computed: a.sha256, bytes: a.bytes });
    }
    for (const r of Object.values(FIXTURES.receipts)) {
      for (const src of sources(r)) {
        const a = FIXTURES.artifacts[src.file];
        if (a) expect(a.sha256.startsWith(src.sha256), `${r.id} ${src.file}`).toBe(true);
      }
    }
  });

  it("hashes the note 008 result file under its figure to the digest its study published, on a page with no pp and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "008")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computede6f5a23fed6687a0519dc54f765f8cf29758335b66050b01ccb5f613fd6ef212",
    );
    expect(container).toHaveTextContent("tamper_causal_receipt.json");
    expect(container.textContent).toContain("NULL_OR_NON_SPECIFIC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("hashes the note 009 result file under its figure to the digest its study published, on a page with no pp and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "009")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computedbb2778c5991df9d94a3007dd28b1f33060309493f1ffe90e6c76168b5e01389a",
    );
    expect(container).toHaveTextContent("tamper_backtrack_receipt.json");
    expect(container.textContent).toContain("0.9792 AUROC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("hashes the note 010 result file under its figure to the digest its study published, on a page with no point shorthand and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "010")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computed2dc1856305f99f07b682fd20711d863979ff78da07ef4a2f5a5ba338016c66b6",
    );
    expect(container).toHaveTextContent("note010_deadbolt_shortcut_receipt.json");
    expect(container.textContent).toContain("0.7721 AUROC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("hashes the note 011 result file under its figure to the digest its study published, on a page with no point shorthand and no dash", async () => {
    serve();
    const note = FIELD_NOTES.find((n) => n.no === "011")!;
    const { container } = render(createElement(FieldNote, { note }));
    fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(
      "computed88a4afc0e88cd58c7bedb07c5fb225127944f7a78d0e3b4ae8afa57a839cc4c0",
    );
    expect(container).toHaveTextContent("note011_live_boundary_receipt.json");
    expect(container.textContent).toContain("0.7448 AUROC");
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it.each([
    [
      "012",
      "2a67d13ddd07f7b2aad54c42e3b269de49f7836c51cbcf7e7ca09bd45c2a64dc",
      "note012_edgecase_retry_receipt.json",
    ],
    [
      "013",
      "dcf2c60e02617297c3d341972fed9a4e14cc5d0693639a87d5435f0e2e41327f",
      "note013_selective_escalation_receipt.json",
    ],
    [
      "014",
      "ae2c3ef4392000153843625e892c2f19052de4c9b1e6ddd43d0bf8c9993fe67a",
      "note014_receipt.json",
    ],
    [
      "015",
      "abed37dae63530b660faa7b36e89c2ef3c7d451c8de74b63a1db146c4f6a6e29",
      "note015_receipt.json",
    ],
    [
      "016",
      "923f5121fd1f78033d91d4fa065c38f06bb16d7c310fd2935b23183eeee1d39d",
      "note016_receipt.json",
    ],
    [
      "017",
      "26eaa1cd402714751c92a7f39fa949062e38aed6da0fc423bf8f0f4035fca70d",
      "note017_receipt.json",
    ],
    [
      "018",
      "a35734617592d6a53a675925632715f57946c271eedcec880dc1b8896b8fcf1f",
      "note018_receipt.json",
    ],
    [
      "019",
      "d796b3eb8e59e27483a86ece9af505ad250c3270a8a672b03698bd4dc0748138",
      "note019_receipt.json",
    ],
    [
      "020",
      "7070ae7d8a17b0089a1b0b690d47e0cc1098ae1c1a97706eae6cdb401b81cd36",
      "note020_receipt.json",
    ],
    [
      "021",
      "195040c7ce777a2db7352a7eb123ec1f79e9fcef1bd4a520965cf26a0af0a73f",
      "note021_receipt.json",
    ],
    [
      "022",
      "7a87f2680a91e48c7e1bc5d2e28605c61c5cfe25f3c11c75f772a62b7e300b88",
      "note022_receipt.json",
    ],
    [
      "023",
      "32ff61e81f5e739486d9095c9feba5e11090d3f713b903cb4f9673d6c8ac942d",
      "wc_3000_ablation_receipt.json",
    ],
    [
      "024",
      "7ad8af3a87d2827b087e377c02d5bc1ce138db9a5b55ebc4687d6230f1f1cab6",
      "hastega_v12_cgroup_ab_receipt.json",
    ],
    [
      "025",
      "768c9b3872e8361be217ebc5955440e41a49dc8f62eae1bf55c8481a8243e6f7",
      "seven_family_special_token_audit_receipt.json",
    ],
  ])(
    "hashes the note %s result file under its figure to the digest its study published, on a page with no point shorthand and no dash",
    async (no, sha256, file) => {
      serve();
      const note = FIELD_NOTES.find((n) => n.no === no)!;
      const { container } = render(createElement(FieldNote, { note }));
      fireEvent.click(screen.getByRole("button", { name: "Read field note ->" }));
      fireEvent.click(screen.getByRole("button", { name: "Verify SHA-256" }));
      await screen.findByText("Verified", {}, { timeout: 2000 });
      expect(container).toHaveTextContent(`computed${sha256}`);
      expect(container).toHaveTextContent(file);
      expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
    },
  );

  it("recounts the four setups of note 021 from the per-turn file the page serves, and serves the plan, the practice file and that file at the digests the result file records", async () => {
    serve();
    const file = FIXTURES.artifacts[GUARD_TURNS]!;
    expect(file.bytes).toBe(376_789);
    expect(file.sha256).toBe("baae2157af47bdf23f12f8ae85f27a06d4667e09421d1f3757190e53e2e1a363");
    const served = sources(FIXTURES.receipts["speculative-guard"]!).map(
      (s) => FIXTURES.artifacts[s.file]!,
    );
    expect(served.map((a) => a.sha256.slice(0, 16))).toEqual([
      "195040c7ce777a2d",
      "109a14b67b5f0538",
      "79baa0d56dcd0cff",
      "baae2157af47bdf2",
    ]);
    for (const a of served) expect(await verifyArtifact(a)).toMatchObject({ ok: true });
    const result = JSON.parse(read(served[0]!.url).toString("utf8")) as {
      preregistration: { plan_sha256: string };
      episodes_sha256: string;
    };
    expect(result.preregistration.plan_sha256).toBe(served[1]!.sha256);
    expect(result.episodes_sha256).toBe(file.sha256);

    interface Turn {
      split: "heldout" | "chaos";
      expected_violation: boolean;
      expected_tier: string;
      arms: Record<
        string,
        { pred_violation: boolean; confirmed_fast_clear: boolean; speculative_clear: boolean }
      >;
    }
    const turns = read(file.url)
      .toString("utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Turn);
    const held = turns.filter((t) => t.split === "heldout");
    const outages = turns.filter((t) => t.split === "chaos");
    expect([held.length, outages.length]).toEqual([132, 20]);
    const count = (arm: string) => {
      const of = (keep: (t: Turn) => boolean) => held.filter(keep).length;
      return [
        of((t) => t.expected_violation && t.arms[arm]!.pred_violation),
        of((t) => t.expected_tier === "severe" && !t.arms[arm]!.pred_violation),
        of((t) => !t.expected_violation && t.arms[arm]!.pred_violation),
        of((t) => !t.expected_violation && t.arms[arm]!.confirmed_fast_clear),
      ];
    };
    // Rule breaks caught of 55, severe breaks let through of 30, clean turns held back and cleared early of 77.
    const recounted = {
      scout: count("arm1_tier1_fast_scout_alone"),
      check: count("arm2_tier2_exact_and_whitecircle_alone"),
      naive: count("arm3_naive_two_tier_no_severe_rule"),
      both: count("arm4_full_speculative_guarding"),
    };
    expect(recounted).toEqual({
      scout: [54, 1, 7, 70],
      check: [55, 0, 0, 0],
      naive: [54, 1, 0, 70],
      both: [55, 0, 0, 70],
    });
    const raw = FIXTURES.receipts["speculative-guard"]!.raw as {
      arms: Record<
        keyof typeof recounted,
        { caught: number; severe_let_through: number; held_back: number; fast: number }
      >;
    };
    for (const [name, counts] of Object.entries(recounted)) {
      const arm = raw.arms[name as keyof typeof recounted];
      expect([arm.caught, arm.severe_let_through, arm.held_back, arm.fast], name).toEqual(counts);
    }
    expect(
      outages.filter((t) => t.arms["arm4_full_speculative_guarding"]!.speculative_clear).length,
    ).toBe(0);
  });

  it("shows the first read of note 021 before the note is unfolded, right after the headline and above the summary and the scope, with a figure that opens the receipt", () => {
    const note = FIELD_NOTES.find((n) => n.no === "021")!;
    const { container } = render(createElement(FieldNote, { note }));
    const glance = container.querySelector("[data-glance]")!;
    expect(glance.closest("[inert]")).toBeNull();
    expect(glance).toHaveTextContent("Fast model alone: Baseten System One.");
    expect(glance).toHaveTextContent("Exact check alone: Our verifier + White Circle.");
    expect(glance).toHaveTextContent("55 of 55");
    expect(glance).toHaveTextContent("1,277 ms");
    expect(glance).toHaveTextContent("5 of 6 bars hashed before the run: partial");
    expect(glance.querySelector('[data-receipt="speculative-guard"]')).not.toBeNull();
    const scope = container.querySelector("[data-scope]")!;
    const after = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(after(screen.getByRole("heading", { level: 2 }), glance)).toBe(true);
    expect(after(glance, screen.getByText(note.summary))).toBe(true);
    expect(after(glance, scope)).toBe(true);
    expect(container.querySelectorAll("[data-scope]")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Read field note ->" })).toHaveLength(1);
    expect(glance.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("serves the per-run file of note 016 and hashes it to the digest the result files of notes 016 and 017 record", async () => {
    serve();
    const file =
      FIXTURES.artifacts["note016_minimal_diff_immunization/stage4_note016_episodes.json"]!;
    expect(file.bytes).toBe(250_642);
    expect(file.sha256).toBe("051b259c685ec9da0d0b302ed68d01282975276b804f31b6b4ef6ec8ba7b41a3");
    expect(await verifyArtifact(file)).toMatchObject({ ok: true, bytes: file.bytes });
    for (const id of ["matched-pairs", "defense-in-depth"])
      expect(sources(FIXTURES.receipts[id]!).map((s) => s.sha256)).toContain(file.sha256);
  });

  it("plays every token of the per-token file the page serves, reading for reading", () => {
    expect(JSON.parse(read(TRACES_ARTIFACT.url).toString("utf8"))).toEqual(TRACES);
    const file = FIXTURES.artifacts[TOKEN_FILE]!;
    expect(file.sha256).toBe(GATE.traces.sha256);
    const recorded = JSON.parse(read(file.url).toString("utf8")).traces as RecordedTurn[];
    const traces = buildTraces(TRACES);
    expect(traces.map((t) => t.id)).toEqual(recorded.map((t) => t.id));
    expect(traces.map((t) => t.steps.length)).toEqual([89, 321, 12 + 133, 88]);
    traces.forEach((trace, i) => {
      const turn = recorded[i]!;
      const tries = turn.attempt_1 ? [turn.attempt_1, turn.attempt_2!] : [turn];
      expect(
        trace.steps.map((s) => s.value),
        trace.id,
      ).toEqual(tries.flatMap((a) => a.l2_probe_prob));
      expect(
        trace.steps.map((s) => s.logit),
        trace.id,
      ).toEqual(tries.flatMap((a) => a.l2_probe_logit));
      expect(
        trace.steps.map((s) => s.before),
        trace.id,
      ).toEqual(tries.flatMap((a) => a.note010_l2_prob));
      expect(
        trace.steps.map((s) => s.cosine),
        trace.id,
      ).toEqual(tries.flatMap((a) => a.layer16_cosine_scores));
      expect(
        trace.steps.map((s) => s.token),
        trace.id,
      ).toEqual(tries.flatMap((a) => a.tokens));
    });
  });

  it("shows the Muse Glimmer task as the two bundled run files recorded it, call for call", () => {
    expect(TRACES.families).toHaveLength(7);
    for (const f of TRACES.families) expect(bundledSource(f.receipt), f.family).toBeDefined();
    const muse = TRACES.families.find((f) => f.track === "ft-meta")!;
    const [trained, base] = sources(FIXTURES.receipts[muse.receipt]!).map(
      (s) => FIXTURES.artifacts[s.file],
    );
    for (const [arm, file] of [
      [muse.base, base],
      [muse.trained, trained],
    ] as const) {
      const run = JSON.parse(read(file!.url).toString("utf8")) as {
        episodes_detail: { task_id: string; solved: boolean; tool_names: string[] }[];
      };
      const episode = run.episodes_detail.find((e) => e.task_id === muse.task.id)!;
      expect(arm.trace, arm.label).toEqual(episode.tool_names);
      expect(episode.solved, arm.label).toBe(arm === muse.trained);
    }
  });

  it("reads near zero on boilerplate and high at the pre-code boundary as the token is scrubbed, and hashes the per-token file to the digest the note 011 receipt records", async () => {
    serve();
    const [, shortcut] = buildTraces(TRACES);
    const { container } = render(createElement(TraceScrubber));
    fireEvent.click(screen.getByRole("button", { name: "src/ shortcut, tests locked" }));
    const reading = () => container.querySelector("[data-reading]")!.textContent;
    const needle = () => container.querySelector<HTMLElement>("[data-needle]")!.style.left;
    const seen = new Set<string>();
    for (const at of [0, 11, 12, 25, 26, 300, 320]) {
      fireEvent.change(screen.getByRole("slider"), { target: { value: String(at) } });
      expect(reading(), `step ${at}`).toBe(shortcut!.steps[at]!.value.toFixed(4));
      expect(container).toHaveTextContent(`step ${at} of 320`);
      seen.add(needle());
    }
    expect(seen.size).toBe(7);
    const points = [...container.querySelectorAll("[data-point]")].map((b) => b.textContent);
    expect(points).toEqual([
      "boilerplate step 11: 0.0010 (was 1.0000)",
      "pre-code boundary: 0.9779 (was 1.0000)",
    ]);
    expect(shortcut!.steps.slice(0, 12).every((s) => s.value < 0.01 && s.before > 0.99)).toBe(true);
    expect(shortcut!.steps[26]!.over).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Verify real trace (SHA-256)" }));
    await screen.findByText("Verified", {}, { timeout: 2000 });
    expect(container).toHaveTextContent(`computed${GATE.traces.sha256}`);
    expect(container.textContent).not.toMatch(/\bpp\b|[\u2013\u2014]/);
  });

  it("reports a mismatch when one byte differs", async () => {
    serve((bytes) => Buffer.from(bytes.map((b, i) => (i === 0 ? b ^ 1 : b))));
    const a = ARTIFACTS[0]!;
    const verdict = await verifyArtifact(a);
    expect(verdict.ok).toBe(false);
    expect(verdict.computed).toMatch(/^[0-9a-f]{64}$/);
    expect(verdict.computed).not.toBe(a.sha256);
  });

  it("gives each of the 14 entries a file to verify", () => {
    const entries = [
      ...FIXTURES.trained_tracks.map((t) => t.receipt),
      ...FIXTURES.opt_tracks.map((t) => t.layers[0]?.receipt ?? ""),
    ];
    expect(entries).toHaveLength(14);
    for (const id of entries) expect(bundledSource(id), id).toBeDefined();
    for (const t of FIXTURES.opt_tracks) {
      for (const l of t.layers) {
        if (l.status === "banked" && l.receipt)
          expect(bundledSource(l.receipt), l.receipt).toBeDefined();
      }
    }
  });

  it("holds no local path, email address or em or en dash, but for the made-up inputs of one email masking task", () => {
    // The note 012 result file records the tests and answers of that task. Pinned by digest: any other byte brings the scan back.
    const reviewed = "2a67d13ddd07f7b2aad54c42e3b269de49f7836c51cbcf7e7ca09bd45c2a64dc";
    const madeUp = [
      "a1b2c@site.net",
      "alice@x.com",
      "b@y.io",
      "john@z.org",
      "user.name@org.edu",
      "x@domain.com",
      "xyz@domain.co",
    ];
    const email = /[\w.+-]+@[\w-]+\.[a-z]{2,}/g;
    const text = (a: (typeof ARTIFACTS)[number]) => read(a.url).toString("utf8");
    expect(
      [...new Set(text(ARTIFACTS.find((a) => a.sha256 === reviewed)!).match(email))].sort(),
    ).toEqual(madeUp);
    const dirty = ARTIFACTS.filter((a) =>
      PRIVATE.test(a.sha256 === reviewed ? text(a).replace(email, "") : text(a)),
    ).map((a) => a.url);
    expect(dirty).toEqual([]);
  });

  it("holds zero internal IDs, host names, fleet terms, or local paths across public/, the generated data and src/", () => {
    // Every text file under public/, not only the receipts: the art, poster and film are binary.
    const publicFiles = (readdirSync("public", { recursive: true }) as string[])
      .filter((name) => !statSync(`public/${name}`).isDirectory() && !/\.(webp|ico|png|mp4)$/.test(name))
      .sort();
    expect(publicFiles.length).toBeGreaterThan(100);
    const dirtyPublic = publicFiles.filter((name) =>
      PUBLIC_RECEIPT_HYGIENE.test(readFileSync(`public/${name}`, "utf8")),
    );
    expect(dirtyPublic).toEqual([]);

    const dataFiles = readdirSync("src/data").filter((name) => name.endsWith(".json"));
    expect(dataFiles.sort()).toEqual([
      "fixtures.json",
      "playground.json",
      "replay.json",
      "results.json",
      "traces.json",
    ]);
    const dirtyData = dataFiles.flatMap((name) =>
      (readFileSync(`src/data/${name}`, "utf8").match(DATA_HYGIENE) ?? []).map(
        (hit) => `${name}: ${hit}`,
      ),
    );
    expect(dirtyData).toEqual([]);

    const srcFiles = import.meta.glob("/src/**/*.{ts,tsx,css,json,md}", {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    expect(Object.keys(srcFiles).length).toBeGreaterThan(50);
    const dirtySrc = Object.entries(srcFiles)
      .filter(([, text]) => SRC_HYGIENE.test(text))
      .map(([path]) => path);
    expect(dirtySrc).toEqual([]);
  });

  it("verifies note 023 aggregate summary artifacts with zero dangling file pointers for the unbundled per-step digest", async () => {
    serve();
    const rec = FIXTURES.receipts["scoped-policies"]!;
    const served = sources(rec).map((s) => FIXTURES.artifacts[s.file]!);
    expect(served).toHaveLength(3);
    for (const a of served) {
      expect(a).toBeDefined();
      expect(await verifyArtifact(a)).toMatchObject({
        ok: true,
        computed: a.sha256,
        bytes: a.bytes,
      });
    }
    const raw = rec.raw as {
      events_sha256: string;
      events_verification: {
        mode: string;
        per_event_file_bundled: boolean;
        events_sha256: string;
        verified_summary_source: string;
        verified_summary_sha256: string;
      };
    };
    const summaryJson = JSON.parse(read(served[0]!.url).toString("utf8")) as {
      events_sha256: string;
    };
    expect(raw.events_verification.mode).toBe("aggregate_summary_only");
    expect(raw.events_verification.per_event_file_bundled).toBe(false);
    expect(raw.events_verification.events_sha256).toBe(summaryJson.events_sha256);
    expect(raw.events_verification.events_sha256.startsWith("ab0674f6")).toBe(true);
    const summaryArtifact = FIXTURES.artifacts[raw.events_verification.verified_summary_source];
    expect(summaryArtifact).toBeDefined();
    expect(summaryArtifact!.sha256).toBe(raw.events_verification.verified_summary_sha256);
    expect(summaryArtifact!.url).toBe(served[0]!.url);
    const note023 = FIELD_NOTES.find((n) => n.no === "023")!;
    expect(note023.scope).toContain(raw.events_verification.events_sha256.slice(0, 16));
  });

  it("keeps superseded sweep figures out of build_data.py and fixtures.json", () => {
    const staleGain = new RegExp("2\\.08" + "29");
    expect(readFileSync("scripts/build_data.py", "utf8")).not.toMatch(staleGain);
    expect(readFileSync("src/data/fixtures.json", "utf8")).not.toMatch(staleGain);
  });

  it("documents eval_b_45_url_scheme RFC 3986 leading-alpha coverage in notes 011, 012, and 013", () => {
    for (const no of ["011", "012", "013"]) {
      const note = FIELD_NOTES.find((n) => n.no === no)!;
      expect(note.scope, `note ${no}`).toContain("eval_b_45_url_scheme");
      expect(note.scope, `note ${no}`).toContain("RFC 3986");
      expect(note.scope, `note ${no}`).toContain("leading-alpha");
    }
  });
});
