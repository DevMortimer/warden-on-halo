# Field Notes on Halo

A light-mode archive of twenty-three measured findings on open AI models, with a workbench for Halo engineers.

- `/` is the archive: a sky hero, a replay box that first sets the same recorded runs side by side (unit tests alone, every policy on every task and each policy in its own domain over the 3,000 checks of note 023, or a base model beside its fine-tune on 700 public items) and then shows one recorded step or answer with no guard and with one (5 cases to pick and a search over all 292 episodes of notes 021 and 022), a trace scrubber over four recorded turns of the locked-tests study, four stock-against-ours comparisons that replay on request and each hash their own result file, a numbered index of the notes, twenty-three field notes (001 to 023) that each unfold into one plain comparison, the receipts behind it and a link to the paper where one exists, then a before and after view of two recorded shortcuts with and without a guard, one recorded task for each of the 7 trained families with the base model beside the trained one, a board of all 14 entries, and a short colophon.
- `/workbench` holds the tools: a side-by-side explorer of recorded base and trained runs, a memory and recipe planner with all 7 Halo model families prefilled, a viewer for `compare.py` results, and a searchable ledger of every receipt, with a filter for the receipts whose file the page can hash. A bar stays at the top of both pages, marks the section in view and names the note being read.

Every number is a button that opens its receipt: figure, claim, hardware, reference, measured result, accuracy check, caveat, reproduce command, source file with its sha256, and the raw JSON. No sign-in, no dark mode, plain English.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

View the live showcase at [Field Notes on Halo](https://github.com/DevMortimer/warden-on-halo).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm, [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

`npm run preview` builds the page for Node and serves that build, the server and the files in `.output/public`, on port 3000 (set `PORT` for another). The deployed build targets a Worker, which plain Node cannot run, so the preview is a build of its own.

## Live check

The explorer can grade a task on a live server: it replays the task's broken input and its reference repair through the checker, and grades an answer you paste. Name the server at build time. Without it, or when the server does not answer, the page shows the recorded verdicts only.

```sh
VITE_HALO_PLAYGROUND_URL=https://playground.example npm run build
```

## Data

Every number comes from `src/data/fixtures.json` (256 receipts, each with the sha256 of its source file), `src/data/playground.json`, `src/data/results.json` and `src/data/replay.json`, the 292 episodes behind the replay box. Regenerate them from the measured artifacts with the script below. It recomputes the sha256 of every source file a receipt names and stops if one does not match. The seven fine-tuning results are read from their submission branches in the Halo fork next to this checkout, without switching its branch; a source named `BRANCH:PATH` is a file on that branch. The seven optimization results are read the same way, each from the one branch that is judged. On the board, banked means an official run on a judged branch, and pilot means newer work that is not judged; a pilot shows a number only when a receipt backs it.

The same script copies the source files behind the 14 judged entries, and behind the receipts the four comparisons and notes 006 to 023 quote, byte for byte into `public/receipts`, each named by the first 16 hex digits of its sha256. "Audit a random receipt" on the home page, and "Verify SHA-256" on a comparison, on an entry, under the figure of notes 006 to 023, or in a receipt, fetch one of those files, hash it in the browser with WebCrypto and show the recorded and the computed digest. A file over 256 KiB, or one that holds a local path, an email address, a token, the editor address of this page or an em or en dash, is left out, so its receipt has no verify button. One file is served although it holds email-shaped text: the result file of note 012 records the tests and answers of an email masking task, and its 7 addresses are made up. The script names it by its sha256, so any other byte brings the scan back. One file a note cites is left out to keep the folder under 5,000,000 bytes: the pair list of note 019, 29,241 bytes, also named by its sha256.

```sh
python3 -I scripts/build_data.py PATH_TO_TOURNAMENT_DIR
python3 -I scripts/build_interactive_traces.py PATH_TO_TOURNAMENT_DIR
```

The second script builds what the trace scrubber and the family tabs show, `src/data/traces.json`, and copies it into `public/receipts` under its own sha256 for "Verify page bundle (SHA-256)". It reads the result files of notes 006, 008, 009 and 011 and lists each with its sha256. The scrubber plays four whole turns from the per-token file of note 011: one step is one token and the calibrated layer-16 reading taken right before it, 643 in all, with the reading of the note 010 probe on the same token as a dotted line. The gate of note 011 reads once per run, right before the first code token, and the buttons under the waveform jump to that reading and to the boilerplate token the note 010 alarm fired on. That file is served byte for byte, and "Verify real trace (SHA-256)" hashes it to the digest the note 011 receipt records. Run the script after `build_data.py`, which empties `public/receipts`. The studies of notes 010 to 018 are read from `note010_deadbolt_shortcut_study`, `note011_live_boundary_gate`, `note012_edgecase_retry`, `note013_selective_escalation`, `note014_counterfactual_immunization`, `note015_kl_merged_dpo`, `note016_minimal_diff_immunization`, `note017_defense_in_depth` and `note018_coadapted_probe`, next to the tournament directory. The per-run files of notes 012, 014, 017 and 018, the live-run file of note 011, the training rows of note 014, the pairs and practice runs of note 016 and the practice runs of note 018 are over 256 KiB, so each is hashed when the data is built and not served. The per-run files of notes 015 and 016 are under it and are served.

`npm test` runs `build_data.py` again into a scratch folder under `node_modules/.cache` and fails if a data file or a served receipt differs from what is committed. It looks for the source files in `TOURNAMENT_DIR` and `SIBLING_REPOS_DIR`, or in `~/scratch/halo-rd/tournament` and `~/workbench`, and skips the rebuild on a checkout that has none.

Text copied from upstream loses the issue numbers and review-round names of the team that ran the studies, and a test fails if one is left in `src/data/*.json`.

## Art

The sky plates behind the hero and the notes live in `public/art`. Regenerate them from raw PNGs (one per plate, named like the output; `python3 scripts/sky_plates.py PATH_TO_RAW_PNGS` draws the raw plates of notes 006 to 023) with the script below, which maps each onto the page colours with an ordered Bayer dither. It needs Pillow and NumPy.

```sh
python3 scripts/process_liminal_art.py PATH_TO_RAW_PNGS
```
