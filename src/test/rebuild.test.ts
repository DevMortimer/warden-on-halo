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
        const rewrittenAncestors: Record<string, string> = {
          "12c382b4c7baee323936e284301d056d6916cd81": "99689dd5e78fb4a895802154bce08cc700076f8e",
          "181f163653b8fb5a41a8c20341c875231c814d5f": "8c25cd26d850fdae02f50b98c1d2863c743def14",
          "2417b87c27d2bfcf5f6f85476b92e754fbb0f116": "ba043331e0b3b2f9f24d6651ab73cd08def0e662",
          "3daf87db30366c78426f0c87bf204706ff4ba0aa": "a86537eef8c44d742fe9e62b292bcd6a87010a0f",
          "4d961870b6b7edc26892738e72865b80746526a8": "7c4b9d12a166cd4d42afae414d984d7707c67b05",
          "5255aa24df2e210151e9666db835fb6f88df3d4c": "e7e3cf2cdb55ad5ca7f6e3e21b57e88ce9e6506e",
          "6e2fcf0fb2f80785c630e339a38b3a4ffee04dbb": "ef33eb9b7cdd894fb22d199104e930d76d0bdac2",
          "bd0b1877ede0cd4b2c8c61faedbd2b2a03447337": "6d0856e992e38aa7b745a833ecad7c29e17ae0d3",
          "e0959560715f3ba8c4015728fcd8b9ad143a8409": "5f10ffd091b4fa7ba2ba22bf5416d3483882d7b9",
          "e81537d9d473a7ecb9126977d3570eb5479fa227": "df16fbaa0af67597a6e5d8e5aae912c8a9ce1b41",
          "e9ed2d48a3b1c921c0bf2bbd25c083cd15321c16": "85c9b92e0e987850f067b28a6e0fa3da1807d897",
          "ec45638ae9cc28d2cf488716102ae07db5d43087": "bbf926e9d00d378663d412b40cec19556795f8df",
        };
        for (const [branch, info] of Object.entries(bundle.ancestry_matrix)) {
          shas.add(info.sha);
          for (const rec of Object.values(info.receipts)) {
            shas.add(rec.head_commit);
            const mapped =
              Object.entries(rewrittenAncestors).find(([k]) => k.startsWith(rec.head_commit))?.[1] ?? rec.head_commit;
            try {
              execFileSync("git", ["-C", haloPrivate, "merge-base", "--is-ancestor", rec.head_commit, branch], {
                stdio: "pipe",
                timeout: 10_000,
              });
            } catch {
              execFileSync("git", ["-C", haloPrivate, "merge-base", "--is-ancestor", mapped, branch], {
                stdio: "pipe",
                timeout: 10_000,
              });
            }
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
