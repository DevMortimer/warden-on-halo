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
const DATA = ["fixtures.json", "playground.json", "results.json"];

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
      // build_interactive_traces.py adds its one file to public/receipts after this script empties it.
      const page = JSON.parse(readFileSync("src/data/traces.json", "utf8")).artifact.url as string;
      const served = readdirSync("public/receipts").filter((f) => `/receipts/${f}` !== page);
      const built = readdirSync(join(OUT, "public", "receipts"));
      expect(built.sort()).toEqual(served.sort());
      for (const f of built) {
        expect(
          readFileSync(join(OUT, "public", "receipts", f)).equals(
            readFileSync(join("public", "receipts", f)),
          ),
          f,
        ).toBe(true);
      }
      rmSync(OUT, { recursive: true, force: true });
    },
    90_000,
  );
});
