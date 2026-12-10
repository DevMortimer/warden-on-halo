import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The measured source files live outside this checkout. Name them with TOURNAMENT_DIR and
// SIBLING_REPOS_DIR; without them the usual places in the home folder are tried, and a checkout
// with no source files skips the rebuild.
const TOURNAMENT =
  process.env["TOURNAMENT_DIR"] ?? join(homedir(), "scratch", "halo-rd", "tournament");
const SIBLINGS = process.env["SIBLING_REPOS_DIR"] ?? join(homedir(), "workbench");
const OUT = join("node_modules", ".cache", "rebuild-check");
const DATA = ["fixtures.json", "playground.json", "results.json", "replay.json"];

describe("generated data", () => {
  it.skipIf(!existsSync(TOURNAMENT))(
    "is what scripts/build_data.py writes today: a rebuild changes no data file and no served receipt",
    () => {
      rmSync(OUT, { recursive: true, force: true });
      execFileSync("python3", ["-I", "scripts/build_data.py", TOURNAMENT, SIBLINGS, OUT], {
        stdio: "pipe",
        timeout: 60_000,
      });
      for (const name of DATA) {
        expect(
          readFileSync(join(OUT, "src", "data", name)).equals(
            readFileSync(join("src", "data", name)),
          ),
          name,
        ).toBe(true);
      }
      // build_data.py also re-stages the interactive trace bundle referenced by src/data/traces.json.
      const traceUrl = JSON.parse(readFileSync("src/data/traces.json", "utf8")).artifact.url as string;
      const traceFile = traceUrl.replace(/^\/receipts\//, "");
      const served = readdirSync("public/receipts");
      const built = readdirSync(join(OUT, "public", "receipts"));
      expect(built).toContain(traceFile);
      expect(built.sort()).toEqual(served.sort());
      for (const f of built) {
        expect(
          readFileSync(join(OUT, "public", "receipts", f)).equals(
            readFileSync(join("public", "receipts", f)),
          ),
          f,
        ).toBe(true);
      }
      const haloPrivate = join(SIBLINGS, "halo-private");
      if (existsSync(join(haloPrivate, ".git"))) {
        const fx = JSON.parse(readFileSync("src/data/fixtures.json", "utf8")) as {
          trained_tracks: { commit: string }[];
          opt_tracks: { track: string; commit: string; layers: { status: string; receipt: string | null; commit?: string }[] }[];
          receipts: Record<string, { raw: Record<string, unknown> }>;
        };
        const shas = new Set<string>();
        for (const t of fx.trained_tracks) shas.add(t.commit);
        for (const t of fx.opt_tracks) {
          shas.add(t.commit);
          for (const l of t.layers) {
            if (l.commit) shas.add(l.commit);
            if (l.status === "banked" && l.receipt) {
              const raw = fx.receipts[l.receipt]!.raw as { head_commit?: string };
              if (raw.head_commit) shas.add(raw.head_commit);
            }
          }
        }
        const bundle = fx.receipts["opt-wave6-15-16-bundle"]!.raw as {
          tracks: Record<string, { canonical_new_sha: string; brev_ready_new_sha: string }>;
          ancestry_matrix: Record<
            string,
            { sha: string; receipts: Record<string, { head_commit: string; is_ancestor: boolean }> }
          >;
        };
        for (const tr of Object.values(bundle.tracks)) {
          shas.add(tr.canonical_new_sha);
          shas.add(tr.brev_ready_new_sha);
        }
        for (const [branch, info] of Object.entries(bundle.ancestry_matrix)) {
          shas.add(info.sha);
          for (const rec of Object.values(info.receipts)) {
            shas.add(rec.head_commit);
            execFileSync("git", ["-C", haloPrivate, "merge-base", "--is-ancestor", rec.head_commit, branch], {
              stdio: "pipe",
              timeout: 10_000,
            });
          }
        }
        for (const sha of shas) {
          execFileSync("git", ["-C", haloPrivate, "cat-file", "-e", `${sha}^{commit}`], {
            stdio: "pipe",
            timeout: 10_000,
          });
        }
      }
      rmSync(OUT, { recursive: true, force: true });
    },
    90_000,
  );
});
