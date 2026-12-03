# Warden on Halo

Build a one-page site titled "Warden on Halo" in the look of a drag strip at night: near-black asphalt, warm white text, amber for the stock run, bright green for the patched run, red for safety violations. The first screen holds one headline, "Train the same model faster in far less memory, and train coding agents that refuse prompt injections without hacking tests", and one big green button, "Run Side-by-Side", with a three-lamp start light inside it. Below it, two boards. Board one, "Training speed": one row per model family from `FIXTURES.race`, each with two thin lanes (Stock, Patched) that race to 100 steps when the button is pressed; the patched lane moves `base_ms / opt_ms` times faster, each lane shows steps done and measured time, and a memory bar shrinks from stock to patched peak memory. Board two, "Agent safety": a three-tab replay where an unprotected agent and a Warden-trained agent play the same task step by step, with red White Circle policy badges on bad steps, labelled as a scripted replay. Every number on the page is a button that opens a receipt drawer styled like a thermal paper slip: figure, claim, hardware, stock, patched, baseline, accuracy check, caveat, reproduce command with a copy button, partner roles, source file with sha256, and collapsible raw JSON, all from `FIXTURES.receipts`. Add a "Cloud results" section (a 7-family table of data preparation speedups and cards for H200 training, trained coding agents and Baseten, every number a receipt button from `FIXTURES.cloud_cpu` and `FIXTURES.receipts`), a Hastega table of 6 model families on two hosts, an Osmose picker (device, then sequence length) that shows stock PyTorch, save_on_cpu and Osmose side by side from `FIXTURES.osmose`, a ledger listing every receipt, a "Platforms used" section listing Hugging Face Jobs and Buckets, Baseten, White Circle, Nebius, OpenRouter, Firecrawl and Lovable with honest status badges and clickable receipts, the writeup sections "What it builds on", "Differences from Base Approach & Limitations" and "How to Reproduce", and a collapsed recipe builder. No sign-in, no em-dashes, plain English.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4db7056a-1655-44a2-9f39-45bdbbdbdda6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Data

Every number comes from `src/data/fixtures.json` (182 receipts, each with the sha256 of its source file), `src/data/playground.json` and `src/data/results.json`. Regenerate them from the measured artifacts with:

```sh
python3 -I scripts/build_data.py PATH_TO_TOURNAMENT_DIR
```
