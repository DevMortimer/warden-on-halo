import { readFileSync, statSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { POSTER_SRC, TRAILER_SRC, TrailerFilm } from "@/components/TrailerFilm";

afterEach(cleanup);

/** Top-level ISO BMFF box types in file order. */
function topBoxes(file: Buffer): string[] {
  const types: string[] = [];
  for (let at = 0; at < file.length; ) {
    let size = file.readUInt32BE(at);
    types.push(file.toString("latin1", at + 4, at + 8));
    if (size === 1) size = Number(file.readBigUInt64BE(at + 8));
    if (size < 8) break;
    at += size;
  }
  return types;
}

describe("Visual explainer", () => {
  it("renders a native player with poster, metadata preload and inline playback", () => {
    const { container } = render(<TrailerFilm />);
    const video = container.querySelector("video")!;
    expect(video).toHaveAccessibleName("Field Notes on Halo: Results First");
    expect(video).toHaveAttribute("src", TRAILER_SRC);
    expect(video).toHaveAttribute("poster", POSTER_SRC);
    expect(video).toHaveAttribute("controls");
    expect(video).toHaveAttribute("preload", "metadata");
    expect(video).toHaveAttribute("playsinline");
    expect(video).toHaveAttribute("width", "1920");
    expect(video).toHaveAttribute("height", "1080");
    expect(screen.getByText("VISUAL EXPLAINER / 76 SECONDS")).toBeInTheDocument();
    expect(screen.getByText(/Three acts: H200 speed under full recompute, Turn 6 unit test tampering caught in 345 ms/)).toBeInTheDocument();
  });

  it("is the first section of the index page", () => {
    const page = readFileSync("src/routes/index.tsx", "utf8");
    expect(page).toMatch(/<main id="main">\s*<TrailerFilm \/>/);
  });

  it("serves a faststart MP4 under 23 MB, so it syncs without LFS and starts before it downloads", () => {
    const path = `public${TRAILER_SRC}`;
    expect(statSync(path).size).toBeLessThan(23 * 1024 * 1024);
    const boxes = topBoxes(readFileSync(path));
    expect(boxes[0]).toBe("ftyp");
    expect(boxes.indexOf("moov")).toBeGreaterThan(-1);
    expect(boxes.indexOf("moov")).toBeLessThan(boxes.indexOf("mdat"));
  });

  it("serves a 1920x1080 PNG poster", () => {
    const png = readFileSync(`public${POSTER_SRC}`);
    expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1920, 1080]);
  });

  // Host names and local paths are already scanned across src/ and public/ in receipt-artifacts.
  it("holds no em or en dashes in its text", () => {
    const source = readFileSync("src/components/TrailerFilm.tsx", "utf8");
    expect(source).not.toMatch(/[\u2013\u2014]/);
  });
});
