"""Turn raw generated plates into the dithered sky art in public/art.

Usage: python3 scripts/process_liminal_art.py RAW_DIR [OUT_DIR]

RAW_DIR holds one PNG per plate, named like the output: hero-horizon.png, note-001.png to
note-024.png; only the plates it holds are redrawn (sky_plates.py draws note-006 to note-024). Each plate is tone-mapped onto a ramp through the six page colours and drawn with
an ordered 8x8 Bayer dither between neighbouring steps of that ramp. Every pixel is a ramp colour,
so the file is a small lossless palette WebP and the grain stays crisp at any zoom. The edges are
dissolved in CSS (the liminal-art utility), not in the file. The result is deterministic: the same
PNG always gives the same WebP. Needs Pillow and NumPy.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "art"
PLATES = ["hero-horizon", *(f"note-{n:03d}" for n in range(1, 25))]

# Deep slate, cerulean, mid sky, zenith wash, mist, sunlit alabaster: the tokens in src/styles.css.
PALETTE = np.array(
    [
        [0x16, 0x26, 0x36],
        [0x2E, 0x74, 0xB5],
        [0x89, 0xB4, 0xD8],
        [0xD9, 0xE8, 0xF5],
        [0xEF, 0xF5, 0xFA],
        [0xF8, 0xF9, 0xF6],
    ],
    dtype=np.float64,
)
# Where each colour sits on the tone scale. The light end is stretched: this is a high-key sky.
ANCHORS = np.array([0.0, 0.22, 0.46, 0.70, 0.86, 1.0])
# Steps between two neighbouring colours. The dither alternates two adjacent steps, so its swing
# is 1/STEPS of the gap between page colours: fine grain, never hard two-colour noise.
STEPS = 3
FLOOR = 0.16  # the darkest tone a plate may reach, so nothing lands on pure slate
GAMMA = 0.72  # below 1 lifts the midtones toward the sky wash
SOFTEN = 1.0  # blur radius before dithering: sensor noise would break the pattern and triple the file
WIDTH = 1280
LUMA = np.array([0.2126, 0.7152, 0.0722])


def bayer(n: int) -> np.ndarray:
    m = np.zeros((1, 1))
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return (m + 0.5) / m.size


def ramp() -> tuple[np.ndarray, np.ndarray]:
    last = len(ANCHORS) - 1
    stops = np.interp(np.arange(last * STEPS + 1) / STEPS, np.arange(last + 1), ANCHORS)
    colours = np.stack([np.interp(stops, ANCHORS, PALETTE[:, c]) for c in range(3)], axis=-1)
    return stops, np.rint(colours).astype(np.uint8)


def process(raw: Path) -> Image.Image:
    img = Image.open(raw).convert("L")
    if img.width != WIDTH:
        img = img.resize((WIDTH, round(img.height * WIDTH / img.width)), Image.LANCZOS)
    luma = np.asarray(img.filter(ImageFilter.GaussianBlur(SOFTEN)), dtype=np.float64)
    lo, hi = np.percentile(luma, [0.5, 99.5])
    tone = FLOOR + (1 - FLOOR) * np.clip((luma - lo) / (hi - lo), 0, 1) ** GAMMA

    stops, colours = ramp()
    lower = np.clip(np.searchsorted(stops, tone, side="right") - 1, 0, len(stops) - 2)
    share = (tone - stops[lower]) / (stops[lower + 1] - stops[lower])
    h, w = tone.shape
    threshold = np.tile(bayer(8), (h // 8 + 1, w // 8 + 1))[:h, :w]
    return Image.fromarray(colours[lower + (share > threshold)])


def main() -> None:
    raw_dir = Path(sys.argv[1])
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else OUT
    out_dir.mkdir(parents=True, exist_ok=True)
    total = 0
    for name in PLATES:
        if not (raw_dir / f"{name}.png").is_file():
            continue
        path = out_dir / f"{name}.webp"
        process(raw_dir / f"{name}.png").save(path, "WEBP", lossless=True, quality=100, method=6)
        total += path.stat().st_size
        print(f"{path.name}  {path.stat().st_size / 1000:.1f} kB")
    print(f"total  {total / 1000:.1f} kB")


if __name__ == "__main__":
    main()
