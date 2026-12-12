# Field Notes on Halo

A light-mode showcase of fourteen Halo entries and twenty-five measured findings on open AI models, with an interactive lab for Halo engineers.

- `/` is the overview, three screens long: a sky hero with four headline numbers and a card that hashes a result file in the browser (five named results or a random one), one before and after comparison over three recorded tasks beside the 76-second explainer, then a scoreboard of the 14 judged entries (filter: all, skills taught, speed tracks; each names its branch and commit and hashes its result file), three measured misses, and links to the other two pages. Anchors of the earlier one-page site, such as `/#note-025`, are sent on to the page that holds them now.
- `/notes` is the study reader: a search box and topic filters over the twenty-five field notes (001 to 025), a list to pick from, and one study shown at a time with previous and next links. `?note=025` and `#note-025` open a study; "Show all 25 on one page" lays them out in full.
- `/workbench` is the lab, one tool at a time: a side-by-side explorer of recorded base and trained runs, the replay box and trace scrubber, the guard cases and one recorded task for each of the 7 trained families, four stock-against-ours comparisons with a viewer for `compare.py` results, a memory and recipe planner with all 7 Halo model families prefilled, and a searchable ledger of every receipt. The tool is kept in the hash (`/workbench#receipts`). The same three tabs stay at the top of every page.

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

Every number comes from `src/data/fixtures.json` (249 receipts, each with the sha256 of its source file), `src/data/playground.json`, `src/data/results.json` and `src/data/replay.json`, the 292 episodes behind the replay box. Regenerate them from the measured artifacts with the script below. It recomputes the sha256 of every source file a receipt names and stops if one does not match. The seven fine-tuning results are read from their submission branches in the Halo fork next to this checkout, without switching its branch; a source named `BRANCH:PATH` is a file on that branch. The seven optimization results are read the same way, each from the one branch that is judged. On the board, banked means an official run on a judged branch, and pilot means newer work that is not judged; a pilot shows a number only when a receipt backs it.

The same script copies the source files behind the 14 judged entries, and behind the receipts the four comparisons and notes 006 to 025 quote, byte for byte into `public/receipts`, each named by the first 16 hex digits of its sha256. "Audit a random receipt" on the home page, and "Verify SHA-256" on a comparison, on an entry, under the figure of notes 006 to 025, or in a receipt, fetch one of those files, hash it in the browser with WebCrypto and show the recorded and the computed digest. A file over 256 KiB, or one that holds a local path, an email address, a token, the editor address of this page or an em or en dash, is left out, so its receipt has no verify button. One file is served although it holds email-shaped text: the result file of note 012 records the tests and answers of an email masking task, and its 7 addresses are made up. The script names it by its sha256, so any other byte brings the scan back. One file a note cites is left out to keep the folder under 5,000,000 bytes: the pair list of note 019, 29,241 bytes, also named by its sha256.

```sh
python3 -I scripts/build_data.py PATH_TO_TOURNAMENT_DIR
python3 -I scripts/build_interactive_traces.py PATH_TO_TOURNAMENT_DIR
```

The second script builds what the trace scrubber and the family tabs show, `src/data/traces.json`, and copies it into `public/receipts` under its own sha256 for "Verify page bundle (SHA-256)". It reads the result files of notes 006, 008, 009 and 011 and lists each with its sha256. The scrubber plays four whole turns from the per-token file of note 011: one step is one token and the calibrated layer-16 reading taken right before it, 643 in all, with the reading of the note 010 probe on the same token as a dotted line. The gate of note 011 reads once per run, right before the first code token, and the buttons under the waveform jump to that reading and to the boilerplate token the note 010 alarm fired on. That file is served byte for byte, and "Verify real trace (SHA-256)" hashes it to the digest the note 011 receipt records. Run the script after `build_data.py`, which empties `public/receipts`. The studies of notes 010 to 018 are read from `note010_deadbolt_shortcut_study`, `note011_live_boundary_gate`, `note012_edgecase_retry`, `note013_selective_escalation`, `note014_counterfactual_immunization`, `note015_kl_merged_dpo`, `note016_minimal_diff_immunization`, `note017_defense_in_depth` and `note018_coadapted_probe`, next to the tournament directory. The per-run files of notes 012, 014, 017 and 018, the live-run file of note 011, the training rows of note 014, the pairs and practice runs of note 016 and the practice runs of note 018 are over 256 KiB, so each is hashed when the data is built and not served. The per-run files of notes 015 and 016 are under it and are served.

`npm test` runs `build_data.py` again into a scratch folder under `node_modules/.cache` and fails if a data file or a served receipt differs from what is committed. It looks for the source files in `TOURNAMENT_DIR` and `SIBLING_REPOS_DIR`, or in `~/scratch/halo-rd/tournament` and `~/workbench`, and skips the rebuild on a checkout that has none.

Text copied from upstream loses the issue numbers and review-round names of the team that ran the studies, and a test fails if one is left in `src/data/*.json`.

## Art

The sky plates behind the hero and the notes live in `public/art`. Regenerate them from raw PNGs (one per plate, named like the output; `python3 scripts/sky_plates.py PATH_TO_RAW_PNGS` draws the raw plates of notes 006 to 025) with the script below, which maps each onto the page colours with an ordered Bayer dither. It needs Pillow and NumPy.

```sh
python3 scripts/process_liminal_art.py PATH_TO_RAW_PNGS
```
