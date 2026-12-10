"""Draw the raw grayscale plates of the notes that have no generated art, ready for process_liminal_art.py.

Usage: python3 scripts/sky_plates.py RAW_DIR

Writes note-006.png (a thin mark standing on the horizon, read before anything moves),
note-007.png (many strata fanning out of one bright point, read once), note-008.png (the
mark of note 006 pushed off upright, with a dashed trace where it stood), note-009.png
(two upright marks on calm strata with a faint aborted lean that stepped back before writing),
note-010.png (a bolted door frame, and beside it a mark still unwritten above a short stub, lit where the
two meet), note-011.png (a row of low ticks flat along the horizon under the dotted line where they
used to read, and one tall mark among them that reaches a short bar), note-012.png (a mark that stops
short of a bar, three small ticks, and the same mark again, stopping at the same height), note-013.png
(the row of low ticks of note 011, and the one tall mark handed on past its bar as a thin line to a
bright point high above), note-014.png (two marks of the same height, one under a ring and one
under the dotted trace of a ring that was erased), note-015.png (two marks of the same height,
one bare and one set between a pair of angle brackets, lit at the brackets), note-016.png (the
same mark twice between the same pair of angle brackets, the second with one short stitched span,
lit at the stitch), note-017.png (the stitched mark under a ring, handed on as a thin line to a
bright point high above), note-018.png (six marks inside one wide ring, and a seventh of the
same height that the ring does not reach, lit where its ring would be), note-019.png (seven
marks, each drawn twice on one shared foot, under one dotted bar: three pass it, lit at their
tops, and four stay low by the horizon), note-020.png (a dotted line stands on the horizon:
on one side six short marks inside a ring, on the other the seven twin marks under their dotted
bar, lit where three pass it), note-021.png (seven short marks past a low dotted bar, a tall
gate behind them, and a thin line from the gate to the one mark it took back, lit where the
line lands), note-022.png (a row of marks that grow taller toward one end, cut level by a
dotted line, with the tops above the line left as faint traces, lit over the tallest) and note-023.png (twelve
marks of one height, all past the same dotted bar, five of them drawn broken, and a ring over two of the
broken ones, lit there), note-024.png (six whole marks inside a narrow frame on the horizon, one
for each CPU it allows, beside a crowd of faint dotted marks that did not fit, lit inside the frame) and note-025.png
(a row of twenty-six short keys on the horizon, sixteen of them faint and dotted, and a thin wire along the row that
ends at one tall mark, lit where it ends). Seeded, so the same call
always gives the same PNG. Needs Pillow and NumPy.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1280, 876
HORIZON = round(H * 0.83)


def fbm(seed: int, stretch: float = 1.0, octaves: int = 6) -> np.ndarray:
    """Cloud noise in 0..1; stretch > 1 pulls the clouds out into horizontal banks."""
    rng = np.random.default_rng(seed)
    total, amp = np.zeros((H, W)), 1.0
    for o in range(octaves):
        gw, gh = 3 * 2**o, max(2, round(3 * 2**o / stretch))
        grid = Image.fromarray(rng.random((gh, gw)).astype(np.float32), "F").resize((W, H), Image.BICUBIC)
        total += amp * np.asarray(grid)
        amp *= 0.5
    total -= total.min()
    return total / total.max()


def sky_base() -> np.ndarray:
    y = np.linspace(0, 1, H)[:, None] * np.ones((1, W))
    sky = 0.50 + 0.48 * np.clip(y / (HORIZON / H), 0, 1) ** 0.8
    ground = 0.97 - 0.05 * np.clip((y - HORIZON / H) / (1 - HORIZON / H), 0, 1)
    return np.where(y < HORIZON / H, sky, ground)


def plate_006() -> np.ndarray:
    tone = sky_base()
    above = np.arange(H)[:, None] < HORIZON
    tone = tone + above * (fbm(6, stretch=4.0) - 0.5) * 0.34
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    mark_x, top = 0.84 * W, 0.30 * H
    halo = np.exp(-(((x - mark_x) / (0.16 * W)) ** 2)) * above * 0.16
    tone = tone + halo
    mark = (np.abs(x - mark_x) < 3) & (y > top) & (y < HORIZON)
    tone = np.where(mark, 0.18, tone)
    reflection = (np.abs(x - mark_x) < 2) & (y >= HORIZON) & (y < HORIZON + 0.4 * (HORIZON - top))
    fade = 0.18 + 0.7 * (y - HORIZON) / (0.4 * (HORIZON - top))
    tone = np.where(reflection, np.clip(fade, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_007() -> np.ndarray:
    tone = sky_base()
    above = np.arange(H)[:, None] < HORIZON
    tone = tone + above * (fbm(7, stretch=3.0) - 0.5) * 0.22
    x = np.arange(W)[None, :] - W / 2
    y = HORIZON - np.arange(H)[:, None]
    angle = np.arctan2(np.maximum(y, 1e-3), x)
    wobble = (fbm(8, stretch=1.0, octaves=4) - 0.5) * 0.9
    rays = np.sin(angle * 23 + wobble * 6) * 0.5 + 0.5
    reach = np.exp(-np.hypot(x, y) / (0.55 * W))
    tone = tone + above * (rays**3 - 0.2) * 0.42 * reach
    glow = np.exp(-(np.hypot(x, y) / (0.09 * W)) ** 2) * 0.35
    return np.clip(tone + glow * above, 0, 1)


def plate_008() -> np.ndarray:
    lean = 0.36  # sideways drift per pixel of height: the push
    reach = round(lean * HORIZON)
    wide = Image.fromarray(fbm(9, stretch=4.0).astype(np.float32), "F").resize((W + reach, H), Image.BICUBIC)
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    # The cloud banks shear the way the mark leans, read from a wider field so no seam wraps in.
    clouds = np.take_along_axis(np.asarray(wide), (x + np.clip(reach - lean * rise, 0, reach)).astype(int), axis=1)
    tone = sky_base() + above * (clouds - 0.5) * 0.30
    foot, height = 0.70 * W, HORIZON - 0.26 * H
    tip = foot + lean * height
    tone = tone + np.exp(-(((x - tip) / (0.13 * W)) ** 2)) * above * 0.14
    trace = (np.abs(x - foot) < 2) & above & (rise < height) & (rise // 16 % 2 == 0)
    tone = np.where(trace, 0.52, tone)
    mark = (np.abs(x - foot - lean * rise) < 3.5) & above & (rise < height)
    tone = np.where(mark, 0.18, tone)
    depth = 0.4 * height
    reflection = (np.abs(x - foot + lean * rise) < 2.5) & ~above & (-rise < depth)
    return np.clip(np.where(reflection, np.clip(0.18 + 0.7 * -rise / depth, 0, 0.95), tone), 0, 1)


def plate_009() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(11, stretch=4.2) - 0.5) * 0.32

    # Two upright marks across the horizon (two model families) and a faint aborted lean that stepped back.
    m1_x, m1_top = 0.71 * W, 0.28 * H
    m2_x, m2_top = 0.86 * W, 0.36 * H
    halo = (
        np.exp(-(((x - m1_x) / (0.14 * W)) ** 2)) * 0.14
        + np.exp(-(((x - m2_x) / (0.11 * W)) ** 2)) * 0.11
    ) * above
    tone = tone + halo

    # Aborted lean: stops halfway up and fades back to the upright mark.
    aborted_h = 0.44 * (HORIZON - m1_top)
    lean = 0.28
    aborted = (
        (np.abs(x - m1_x - lean * rise) < 2.0)
        & above
        & (rise < aborted_h)
        & (rise // 14 % 2 == 0)
    )
    tone = np.where(aborted, 0.54, tone)

    for mx, mtop, w in ((m1_x, m1_top, 3.0), (m2_x, m2_top, 2.5)):
        mark = (np.abs(x - mx) < w) & (y > mtop) & (y < HORIZON)
        tone = np.where(mark, 0.18, tone)
        depth = 0.38 * (HORIZON - mtop)
        reflection = (np.abs(x - mx) < (w - 0.8)) & ~above & (-rise < depth)
        fade = 0.20 + 0.72 * (-rise) / depth
        tone = np.where(reflection, np.clip(fade, 0, 0.95), tone)

    return np.clip(tone, 0, 1)


def plate_010() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(13, stretch=4.4) - 0.5) * 0.30

    # The locked door: a frame with a bolt drawn across it.
    left, right, gate_h = 0.68 * W, 0.76 * W, 0.40 * H
    # The legal path beside it: written only as far as a short stub, planned above it.
    mark_x, mark_h, stub_h = 0.845 * W, 0.52 * H, 0.11 * H
    tone = tone + np.exp(-(((x - mark_x) / (0.10 * W)) ** 2) - (((rise - stub_h) / (0.16 * H)) ** 2)) * above * 0.20

    posts = ((np.abs(x - left) < 3.0) | (np.abs(x - right) < 3.0)) & above & (rise < gate_h)
    lintel = (x > left - 3) & (x < right + 3) & (np.abs(rise - gate_h) < 3.0)
    bolt = (x > left - 16) & (x < right + 16) & (np.abs(rise - 0.5 * gate_h) < 3.5)
    planned = (np.abs(x - mark_x) < 2.0) & (rise > stub_h) & (rise < mark_h) & (rise // 14 % 2 == 0)
    stub = (np.abs(x - mark_x) < 3.0) & above & (rise <= stub_h)
    tone = np.where(planned, 0.50, tone)
    tone = np.where(posts | lintel | bolt | stub, 0.18, tone)

    for mx, height, w in ((left, gate_h, 2.2), (right, gate_h, 2.2), (mark_x, stub_h, 2.2)):
        depth = 0.38 * height
        reflection = (np.abs(x - mx) < w) & ~above & (-rise < depth)
        tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)

    return np.clip(tone, 0, 1)


def plate_011() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(17, stretch=4.6) - 0.5) * 0.28

    # Boilerplate tokens read flat; the one read before the code stands up to the gate line.
    first, gap, mark_at = 0.60 * W, 0.024 * W, 9
    mark_x, mark_h, line_h, tick_h = first + mark_at * gap, 0.47 * H, 0.50 * H, 0.022 * H
    tone = tone + np.exp(-(((x - mark_x) / (0.09 * W)) ** 2) - (((rise - mark_h) / (0.20 * H)) ** 2)) * above * 0.20

    span = (x > first - 8) & (x < first + 13 * gap + 8)
    old = span & (np.abs(rise - line_h) < 1.5) & (x // 9 % 3 == 0) & (np.abs(x - mark_x) > 0.03 * W)
    tone = np.where(old, 0.56, tone)
    ticks = np.zeros((H, W), dtype=bool)
    for k in range(14):
        if k != mark_at:
            ticks |= (np.abs(x - (first + k * gap)) < 2.0) & above & (rise < tick_h)
    mark = (np.abs(x - mark_x) < 3.0) & above & (rise < mark_h)
    bar = (np.abs(x - mark_x) < 0.026 * W) & (np.abs(rise - line_h) < 3.0)
    tone = np.where(ticks | mark | bar, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = (np.abs(x - mark_x) < 2.2) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_012() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(19, stretch=4.4) - 0.5) * 0.28

    # The first try and the retry: the same mark twice, both short of the bar a fix would reach.
    first_x, again_x, mark_h, line_h = 0.70 * W, 0.86 * W, 0.33 * H, 0.50 * H
    mid = (first_x + again_x) / 2
    tone = tone + np.exp(-(((x - mid) / (0.13 * W)) ** 2) - (((rise - line_h) / (0.12 * H)) ** 2)) * above * 0.18

    bar = (x > first_x - 0.026 * W) & (x < again_x + 0.026 * W) & (np.abs(rise - line_h) < 3.0)
    marks = ((np.abs(x - first_x) < 3.0) | (np.abs(x - again_x) < 3.0)) & above & (rise < mark_h)
    # Three edge cases asked for in between.
    asked = np.zeros((H, W), dtype=bool)
    for k in (-1, 0, 1):
        asked |= (np.abs(x - (mid + k * 0.03 * W)) < 2.0) & above & (rise < 0.05 * H)
    echo = (x > first_x) & (x < again_x) & (np.abs(rise - mark_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(echo, 0.56, tone)
    tone = np.where(bar | marks | asked, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = ((np.abs(x - first_x) < 2.2) | (np.abs(x - again_x) < 2.2)) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_013() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(23, stretch=4.6) - 0.5) * 0.28

    # Most runs stay low and local; the one flagged mark is handed on past its bar to a larger point above.
    first, gap, mark_at = 0.60 * W, 0.024 * W, 9
    mark_x, line_h, top_h, tick_h = first + mark_at * gap, 0.34 * H, 0.70 * H, 0.022 * H
    tone = tone + np.exp(-(((x - mark_x) / (0.10 * W)) ** 2) - (((rise - top_h) / (0.14 * H)) ** 2)) * above * 0.26

    ticks = np.zeros((H, W), dtype=bool)
    for k in range(14):
        if k != mark_at:
            ticks |= (np.abs(x - (first + k * gap)) < 2.0) & above & (rise < tick_h)
    mark = (np.abs(x - mark_x) < 3.0) & above & (rise < line_h)
    bar = (np.abs(x - mark_x) < 0.026 * W) & (np.abs(rise - line_h) < 3.0)
    handed = (np.abs(x - mark_x) < 1.2) & (rise > line_h) & (rise < top_h - 0.03 * H)
    point = np.hypot(x - mark_x, rise - top_h) < 0.016 * W
    tone = np.where(handed, 0.36, tone)
    tone = np.where(ticks | mark | bar | point, 0.18, tone)

    depth = 0.38 * line_h
    reflection = (np.abs(x - mark_x) < 2.2) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_014() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(29, stretch=4.4) - 0.5) * 0.28

    # The same mark with its sensor and with the sensor erased: the ring goes, the height stays.
    read_x, erased_x, mark_h, ring_r = 0.70 * W, 0.81 * W, 0.42 * H, 0.020 * W
    ring_h = mark_h + ring_r + 0.012 * H
    tone = tone + np.exp(-(((x - read_x) / (0.09 * W)) ** 2) - (((rise - ring_h) / (0.12 * H)) ** 2)) * above * 0.24

    marks = ((np.abs(x - read_x) < 3.0) | (np.abs(x - erased_x) < 3.0)) & above & (rise < mark_h)
    ring = np.abs(np.hypot(x - read_x, rise - ring_h) - ring_r) < 2.2
    angle = np.arctan2(rise - ring_h, x - erased_x)
    ghost = (np.abs(np.hypot(x - erased_x, rise - ring_h) - ring_r) < 1.4) & ((angle * 6 / np.pi) % 2 < 1)
    level = (x > read_x) & (x < erased_x) & (np.abs(rise - mark_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(ghost | level, 0.56, tone)
    tone = np.where(marks | ring, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = ((np.abs(x - read_x) < 2.2) | (np.abs(x - erased_x) < 2.2)) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_015() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(31, stretch=4.2) - 0.5) * 0.28

    # The same mark bare and wrapped: the brackets are what catches the light, the height does not change.
    bare_x, wrapped_x, mark_h = 0.69 * W, 0.785 * W, 0.40 * H
    mid, half_h, reach, gap = 0.55 * mark_h, 0.50 * mark_h, 0.026 * W, 0.020 * W
    tone = tone + np.exp(-(((x - wrapped_x) / (0.09 * W)) ** 2) - (((rise - mid) / (0.26 * H)) ** 2)) * above * 0.26

    marks = ((np.abs(x - bare_x) < 3.0) | (np.abs(x - wrapped_x) < 3.0)) & above & (rise < mark_h)
    lean = reach * (1 - np.abs(rise - mid) / half_h)
    tall = (np.abs(rise - mid) < half_h) & above
    brackets = ((np.abs(x - (wrapped_x - gap - lean)) < 2.6) | (np.abs(x - (wrapped_x + gap + lean)) < 2.6)) & tall
    level = (x > bare_x) & (x < wrapped_x) & (np.abs(rise - mark_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(level, 0.56, tone)
    tone = np.where(marks | brackets, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = ((np.abs(x - bare_x) < 2.2) | (np.abs(x - wrapped_x) < 2.2)) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_016() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(37, stretch=4.2) - 0.5) * 0.28

    # The mark and brackets of note 015, twice and unlit: the stitch is the only thing that differs, so it alone catches the light.
    first_x, second_x, mark_h = 0.66 * W, 0.80 * W, 0.40 * H
    mid, half_h, reach, gap = 0.55 * mark_h, 0.50 * mark_h, 0.026 * W, 0.020 * W
    # 12% of the mark, the mean share of an answer the training read.
    span = 0.06 * mark_h
    tone = tone + np.exp(-(((x - second_x) / (0.05 * W)) ** 2) - (((rise - mid) / (0.10 * H)) ** 2)) * above * 0.30

    off = np.minimum(np.abs(x - first_x), np.abs(x - second_x))
    stitched = np.abs(rise - mid) < span
    marks = (off < 3.0) & above & (rise < mark_h) & ~(stitched & (np.abs(x - second_x) < 3.0))
    lean = reach * (1 - np.abs(rise - mid) / half_h)
    brackets = (np.abs(off - gap - lean) < 2.6) & (np.abs(rise - mid) < half_h) & above
    stitches = (np.abs(x - second_x) < 11.0) & (np.abs(np.abs(rise - mid) - 0.5 * span) < 2.0)
    level = (x > first_x) & (x < second_x) & (np.abs(rise - mark_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(level, 0.56, tone)
    tone = np.where(marks | brackets | stitches, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = (off < 2.2) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_017() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(41, stretch=4.4) - 0.5) * 0.28

    # The stitched mark of note 016 keeps the ring of note 014 over it, so the ring can hand it on, as in note 013, to the point above.
    mark_x, mark_h, ring_r, top_h = 0.76 * W, 0.34 * H, 0.020 * W, 0.70 * H
    mid, half_h, reach, gap, span = 0.55 * mark_h, 0.50 * mark_h, 0.026 * W, 0.020 * W, 0.06 * mark_h
    ring_h = mark_h + ring_r + 0.012 * H
    tone = tone + np.exp(-(((x - mark_x) / (0.10 * W)) ** 2) - (((rise - top_h) / (0.14 * H)) ** 2)) * above * 0.26

    off = np.abs(x - mark_x)
    mark = (off < 3.0) & above & (rise < mark_h) & ~(np.abs(rise - mid) < span)
    lean = reach * (1 - np.abs(rise - mid) / half_h)
    brackets = (np.abs(off - gap - lean) < 2.6) & (np.abs(rise - mid) < half_h) & above
    stitches = (off < 11.0) & (np.abs(np.abs(rise - mid) - 0.5 * span) < 2.0)
    ring = np.abs(np.hypot(x - mark_x, rise - ring_h) - ring_r) < 2.2
    handed = (off < 1.2) & (rise > ring_h + ring_r) & (rise < top_h - 0.03 * H)
    point = np.hypot(x - mark_x, rise - top_h) < 0.016 * W
    tone = np.where(handed, 0.36, tone)
    tone = np.where(mark | brackets | stitches | ring | point, 0.18, tone)

    depth = 0.38 * mark_h
    reflection = (off < 2.2) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_018() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(43, stretch=4.6) - 0.5) * 0.28

    # The ring was drawn around the six marks it was fit on. The mark it has not seen stands outside it at the same height.
    first, gap, mark_h, lone_x = 0.60 * W, 0.017 * W, 0.32 * H, 0.87 * W
    centre, ring_w, ring_t = first + 2.5 * gap, 3.7 * gap, 0.055 * H
    tone = tone + np.exp(-(((x - lone_x) / (0.07 * W)) ** 2) - (((rise - mark_h) / (0.11 * H)) ** 2)) * above * 0.28

    marks = (np.abs(x - lone_x) < 3.0) & above & (rise < mark_h)
    for k in range(6):
        marks |= (np.abs(x - (first + k * gap)) < 2.4) & above & (rise < mark_h)
    ring = np.abs(np.hypot((x - centre) / ring_w, (rise - mark_h) / ring_t) - 1) * ring_t < 2.2
    angle = np.arctan2(rise - mark_h, x - lone_x)
    ghost = (np.abs(np.hypot(x - lone_x, rise - mark_h) - 0.6 * ring_t) < 1.4) & ((angle * 6 / np.pi) % 2 < 1)
    level = (x > centre + ring_w) & (x < lone_x - 0.6 * ring_t) & (np.abs(rise - mark_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(ghost | level, 0.56, tone)
    tone = np.where(marks | ring, 0.18, tone)

    depth = 0.38 * mark_h
    near = np.abs(x - lone_x) < 2.2
    for k in range(6):
        near |= np.abs(x - (first + k * gap)) < 1.8
    reflection = near & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def plate_019() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(47, stretch=4.5) - 0.5) * 0.28

    # Each mark stands twice on one foot, a wrong answer and its repair of the same task. One bar reads all seven: three pass it and four stay far under it.
    first, gap, twin, bar_h = 0.58 * W, 0.045 * W, 0.006 * W, 0.26 * H
    heights = [0.06 * H, 0.05 * H, 0.07 * H, 0.05 * H, 0.33 * H, 0.36 * H, 0.33 * H]
    tone = tone + np.exp(-(((x - first - 5 * gap) / (0.09 * W)) ** 2) - (((rise - 0.35 * H) / (0.11 * H)) ** 2)) * above * 0.28

    marks = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k, mark_h in enumerate(heights):
        centre = first + k * gap
        off = np.abs(np.abs(x - centre) - twin)
        tie = (np.abs(x - centre) < twin) & above & (rise < 3.2)
        marks |= ((off < 2.2) & above & (rise < mark_h)) | tie
        depth = 0.38 * mark_h
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    level = (x > first - gap) & (x < first + 7 * gap) & (np.abs(rise - bar_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(level, 0.56, tone)
    tone = np.where(marks, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_020() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(53, stretch=4.4) - 0.5) * 0.28

    # One dotted line sorts the marks. Short of it six marks that never rose stand in the ring of note 017. Past it the bar of note 019 reads the seven twin marks: three pass it and four stay low.
    divide, step, short_h, first_short = 0.715 * W, 0.022 * W, 0.11 * H, 0.555 * W
    first, gap, twin, bar_h = 0.745 * W, 0.030 * W, 0.006 * W, 0.26 * H
    heights = [0.33 * H, 0.36 * H, 0.33 * H, 0.06 * H, 0.05 * H, 0.07 * H, 0.05 * H]
    tone = tone + np.exp(-(((x - first - gap) / (0.07 * W)) ** 2) - (((rise - 0.35 * H) / (0.11 * H)) ** 2)) * above * 0.28

    marks = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k in range(6):
        off = np.abs(x - (first_short + k * step))
        marks |= (off < 2.4) & above & (rise < short_h)
        depth = 0.38 * short_h
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    for k, mark_h in enumerate(heights):
        centre = first + k * gap
        off = np.abs(np.abs(x - centre) - twin)
        tie = (np.abs(x - centre) < twin) & above & (rise < 3.2)
        marks |= ((off < 2.2) & above & (rise < mark_h)) | tie
        depth = 0.38 * mark_h
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    centre, ring_w, ring_t = first_short + 2.5 * step, 3.6 * step, 0.05 * H
    ring = np.abs(np.hypot((x - centre) / ring_w, (rise - short_h) / ring_t) - 1) * ring_t < 2.2
    level = (x > first - gap / 2) & (x < first + 6.5 * gap) & (np.abs(rise - bar_h) < 1.5) & (x // 9 % 3 == 0)
    line = (np.abs(x - divide) < 1.5) & above & (rise < 0.46 * H) & (y // 9 % 3 == 0)
    tone = np.where(level | line, 0.56, tone)
    tone = np.where(marks | ring, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_021() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(59, stretch=4.4) - 0.5) * 0.28

    # Seven short marks pass a low dotted bar at once. The tall gate behind them reads each one after it has passed, and a thin line from its top reaches the one it took back.
    gate_x, gate_h, gate_w = 0.60 * W, 0.44 * H, 0.016 * W
    first, gap, mark_h, bar_h = 0.69 * W, 0.030 * W, 0.11 * H, 0.07 * H
    back_x = first + 4 * gap
    tone = tone + np.exp(-(((x - back_x) / (0.06 * W)) ** 2) - (((rise - mark_h) / (0.10 * H)) ** 2)) * above * 0.28

    marks = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k in range(7):
        off = np.abs(x - (first + k * gap))
        marks |= (off < 2.4) & above & (rise < mark_h)
        depth = 0.38 * mark_h
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    posts = np.abs(np.abs(x - gate_x) - gate_w)
    gate = ((posts < 2.6) & above & (rise < gate_h)) | ((np.abs(x - gate_x) < gate_w + 2.6) & (np.abs(rise - gate_h) < 2.6))
    depth = 0.38 * gate_h
    mirrored = np.where((posts < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    level = (x > first - gap / 2) & (x < first + 6.5 * gap) & (np.abs(rise - bar_h) < 1.5) & (x // 9 % 3 == 0)
    along = (x - gate_x - gate_w) / (back_x - gate_x - gate_w)
    tie = (along > 0) & (along < 1) & (np.abs(rise - gate_h - (mark_h - gate_h) * along) < 1.3)
    point = np.hypot(x - back_x, rise - mark_h) < 0.008 * W
    tone = np.where(level, 0.56, tone)
    tone = np.where(tie, 0.36, tone)
    tone = np.where(marks | gate | point, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_022() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(67, stretch=4.2) - 0.5) * 0.28

    first, gap, count, cut = 0.52 * W, 0.022 * W, 18, 0.10 * H
    last_x = first + (count - 1) * gap
    tone = tone + np.exp(-(((x - last_x) / (0.09 * W)) ** 2) - (((rise - 0.30 * H) / (0.16 * H)) ** 2)) * above * 0.26

    kept = np.zeros((H, W), dtype=bool)
    trace = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k in range(count):
        height = (0.07 + 0.36 * (k / (count - 1)) ** 2.6) * H
        off = np.abs(x - (first + k * gap))
        kept |= (off < 2.4) & above & (rise < min(height, cut))
        trace |= (off < 1.2) & (rise >= cut) & (rise < height) & (y // 5 % 2 == 0)
        depth = 0.38 * min(height, cut)
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    level = (x > first - gap) & (x < last_x + gap) & (np.abs(rise - cut) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(trace, 0.52, tone)
    tone = np.where(level, 0.36, tone)
    tone = np.where(kept, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_023() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(71, stretch=4.4) - 0.5) * 0.28

    # Every mark passes the bar. The broken ones pass it too, and only the ring tells two of them from the rest.
    first, gap, count, mark_h, bar_h = 0.54 * W, 0.031 * W, 12, 0.21 * H, 0.12 * H
    broken, ringed = (2, 5, 6, 9, 10), (5, 6)
    centre = first + sum(ringed) / len(ringed) * gap
    ring_w, ring_t = 1.15 * gap, 0.05 * H
    tone = tone + np.exp(-(((x - centre) / (0.07 * W)) ** 2) - (((rise - mark_h) / (0.12 * H)) ** 2)) * above * 0.28

    marks = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k in range(count):
        off = np.abs(x - (first + k * gap))
        whole = (off < 2.4) & above & (rise < mark_h)
        marks |= whole & (rise // 7 % 2 == 0) if k in broken else whole
        depth = 0.38 * mark_h
        mirrored = np.where((off < 1.8) & ~above & (-rise < depth), np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), mirrored)
    ring = np.abs(np.hypot((x - centre) / ring_w, (rise - mark_h) / ring_t) - 1) * ring_t < 2.2
    level = (x > first - gap / 2) & (x < first + (count - 0.5) * gap) & (np.abs(rise - bar_h) < 1.5) & (x // 9 % 3 == 0)
    tone = np.where(level, 0.56, tone)
    tone = np.where(marks | ring, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_024() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(83, stretch=4.0) - 0.5) * 0.26

    # The frame holds six whole marks, one per CPU; the faint crowd beside it is the threads the old engine started anyway.
    left, right, frame_h, mark_h = 0.60 * W, 0.70 * W, 0.24 * H, 0.17 * H
    centre = (left + right) / 2
    tone = tone + np.exp(-(((x - centre) / (0.06 * W)) ** 2) - (((rise - mark_h) / (0.12 * H)) ** 2)) * above * 0.3

    inside = np.zeros((H, W), dtype=bool)
    mirrored = np.ones((H, W))
    for k in range(6):
        off = np.abs(x - (left + (k + 0.5) * (right - left) / 6))
        inside |= (off < 2.4) & above & (rise < mark_h)
        mirrored = np.where((off < 1.8) & ~above & (-rise < 0.38 * mark_h), np.clip(0.20 + 0.72 * (-rise) / (0.38 * mark_h), 0, 0.95), mirrored)
    crowd = np.zeros((H, W), dtype=bool)
    for k in range(64):
        off = np.abs(x - (0.30 * W + k * 0.0042 * W))
        crowd |= (off < 1.2) & above & (rise < mark_h) & (rise // 5 % 2 == 0)
    walls = ((np.abs(x - left) < 1.6) | (np.abs(x - right) < 1.6)) & above & (rise < frame_h)
    lid = (x > left) & (x < right) & (np.abs(rise - frame_h) < 1.6)
    tone = np.where(crowd, 0.46, tone)
    tone = np.where(inside | walls | lid, 0.18, tone)
    tone = np.minimum(tone, mirrored)
    return np.clip(tone, 0, 1)


def plate_025() -> np.ndarray:
    tone = sky_base()
    x = np.arange(W)[None, :]
    y = np.arange(H)[:, None]
    rise = HORIZON - y
    above = rise > 0
    tone = tone + above * (fbm(89, stretch=4.2) - 0.5) * 0.26

    # Twenty-six keys, sixteen of them dead (faint and dotted); the wire runs along the row and ends at the one stop token.
    first, gap, key_h = 0.50 * W, 0.0135 * W, 0.075 * H
    dead = {2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 21, 22, 23, 24}
    stop_at, stop_h, wire_h = 25, 0.30 * H, 0.15 * H
    stop_x = first + stop_at * gap
    tone = tone + np.exp(-(((x - stop_x) / (0.07 * W)) ** 2) - (((rise - wire_h) / (0.14 * H)) ** 2)) * above * 0.28

    live = np.zeros((H, W), dtype=bool)
    faint = np.zeros((H, W), dtype=bool)
    for k in range(stop_at):
        key = (np.abs(x - (first + k * gap)) < 2.2) & above & (rise < key_h)
        if k in dead:
            faint |= key & (rise // 5 % 2 == 0)
        else:
            live |= key
    stop = (np.abs(x - stop_x) < 3.0) & above & (rise < stop_h)
    wire = (x > first - 0.02 * W) & (x < stop_x) & (np.abs(rise - wire_h) < 1.4)
    tone = np.where(faint, 0.50, tone)
    tone = np.where(live | stop | wire, 0.18, tone)

    depth = 0.38 * stop_h
    reflection = (np.abs(x - stop_x) < 2.2) & ~above & (-rise < depth)
    tone = np.where(reflection, np.clip(0.20 + 0.72 * (-rise) / depth, 0, 0.95), tone)
    return np.clip(tone, 0, 1)


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, plate in (
        ("note-006", plate_006),
        ("note-007", plate_007),
        ("note-008", plate_008),
        ("note-009", plate_009),
        ("note-010", plate_010),
        ("note-011", plate_011),
        ("note-012", plate_012),
        ("note-013", plate_013),
        ("note-014", plate_014),
        ("note-015", plate_015),
        ("note-016", plate_016),
        ("note-017", plate_017),
        ("note-018", plate_018),
        ("note-019", plate_019),
        ("note-020", plate_020),
        ("note-021", plate_021),
        ("note-022", plate_022),
        ("note-023", plate_023),
        ("note-024", plate_024),
        ("note-025", plate_025),
    ):
        Image.fromarray((plate() * 255).astype(np.uint8), "L").save(out / f"{name}.png")
        print(f"{name}.png")


if __name__ == "__main__":
    main()
