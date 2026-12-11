import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { TrackBoard } from "@/components/TrackBoard";
import { FIELD_NOTES } from "@/data/field-notes";
import { FIXTURES } from "@/data/fixtures";
import { movedAnchor } from "@/lib/legacy-links";
import { matchesStudy, noteNo, topicOf } from "@/lib/notes";

afterEach(cleanup);

const source = (path: string) => readFileSync(path, "utf8");

describe("Overview page", () => {
  it("is three screens and never renders the studies inline", () => {
    const page = source("src/routes/index.tsx");
    expect(page.match(/data-screen="\d"/g)).toEqual([
      'data-screen="1"',
      'data-screen="2"',
      'data-screen="3"',
    ]);
    expect(page).not.toMatch(/FieldNote|FIELD_NOTES/);
  });

  it("sends an anchor of the old one-page site to the page that holds it now", () => {
    expect(movedAnchor("#note-025")).toEqual({ to: "/notes", hash: "note-025" });
    expect(movedAnchor("#notes")).toEqual({ to: "/notes" });
    expect(movedAnchor("#replay")).toEqual({ to: "/workbench", hash: "replay" });
    expect(movedAnchor("#entries")).toBeNull();
    expect(movedAnchor("#r/opt-hf-gpu")).toBeNull();
  });
});

describe("Track scoreboard", () => {
  const tracks = [...FIXTURES.trained_tracks, ...FIXTURES.opt_tracks];

  it("lists all 14 entries with their judged commit and a hash button", () => {
    const { container } = render(<TrackBoard />);
    expect(tracks).toHaveLength(14);
    for (const t of tracks) {
      const entry = container.querySelector(`[data-track="${t.track}"]`)!;
      expect(entry).toHaveTextContent(`${t.track} at ${t.commit}`);
      expect(entry.querySelector("[data-verify] button")).toHaveTextContent("Verify SHA-256");
      expect(entry.querySelector("[data-receipt]")).not.toBeNull();
    }
  });

  it("labels runs in plain words", () => {
    const { container } = render(<TrackBoard />);
    expect(container.textContent).not.toMatch(/banked|pilot/i);
    expect(container.querySelectorAll('[data-status="banked"]')).toHaveLength(14);
    expect(container.querySelector('[data-track="ft-hf"]')).toHaveTextContent(
      "Official 3-seed run",
    );
  });

  it("filters to one group and keeps every entry in the document", () => {
    const { container, getByRole } = render(<TrackBoard />);
    fireEvent.click(getByRole("button", { name: "7 speed tracks" }));
    expect(container.querySelector('[data-group="skills"]')).not.toBeVisible();
    expect(container.querySelector('[data-group="speed"]')).toBeVisible();
    expect(container.querySelectorAll("[data-track]")).toHaveLength(14);
  });
});

describe("Studies reader", () => {
  it("reads a study number from a query value or an anchor", () => {
    expect(noteNo("25")).toBe("025");
    expect(noteNo("note-007")).toBe("007");
    expect(noteNo("999")).toBeUndefined();
    expect(noteNo(undefined)).toBeUndefined();
  });

  it("files every study under one topic and searches its text", () => {
    for (const note of FIELD_NOTES) expect(topicOf(note.no), `study ${note.no}`).toBeDefined();
    const found = FIELD_NOTES.filter((n) => matchesStudy(n, "special tokens", "training"));
    expect(found.map((n) => n.no)).toEqual(["025"]);
    expect(FIELD_NOTES.filter((n) => matchesStudy(n, "", "all"))).toHaveLength(FIELD_NOTES.length);
  });

  it("renders one study at a time unless the reader asks for all", () => {
    const page = source("src/routes/notes.tsx");
    expect(page).toMatch(/<FieldNote key=\{picked\.no\} note=\{picked\} reader \/>/);
    expect(page).toMatch(/\{all \? \(/);
  });
});
