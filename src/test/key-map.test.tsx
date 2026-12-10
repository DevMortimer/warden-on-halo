import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { FieldNote } from "@/components/FieldNote";
import { FIELD_NOTES } from "@/data/field-notes";

afterEach(cleanup);

const note = () => FIELD_NOTES.find((n) => n.no === "025")!;
const open = () => {
  const { container } = render(createElement(FieldNote, { note: note() }));
  return container.querySelector("[data-keys]")!;
};

describe("note 025, the special-token map", () => {
  it("shows the dead keys of all seven families and the 26 Qwen3 tokens before the note is unfolded", () => {
    const map = open();
    expect(map.closest("[inert]")).toBeNull();
    expect(map.getAttribute("data-keys")).toBe("dead");
    expect(map.querySelectorAll("[data-family]")).toHaveLength(7);
    for (const figure of ["16 of 26", "998 of 1,000", "not read", "rank 1,006", "24 to 0"])
      expect(map).toHaveTextContent(figure);
    expect(map.querySelectorAll("[data-token]")).toHaveLength(26);
    expect(map.querySelector("[data-readout]")).toHaveTextContent(
      "<think>, id 151667. Cosine 1.0000 to <think>. Asked to copy it, the base model ranks it 1,006 and picks <tool_call>.",
    );
  });

  it("reads a token, a family and the stop tokens as they are picked", () => {
    const map = open();
    fireEvent.click(map.querySelector('[data-token="<tool_call>"]')!);
    expect(map.querySelector("[data-readout]")).toHaveTextContent(
      "ranks it 1 and picks <tool_call>.",
    );

    fireEvent.click(map.querySelector('[data-family="ft-mistral"]')!);
    const mistral = map.querySelector('[data-family-panel="ft-mistral"]')!;
    expect(mistral.querySelector("[data-cells]")!.children).toHaveLength(1000);
    expect(mistral).toHaveTextContent("10 of 24");

    fireEvent.click(screen.getByRole("button", { name: "Live wires" }));
    expect(map.getAttribute("data-keys")).toBe("live");
    fireEvent.click(map.querySelector('[data-family="ft-gpt-oss"]')!);
    const gptoss = map.querySelector('[data-family-panel="ft-gpt-oss"]')!;
    for (const text of ["<|return|>", "<|call|> 200012", "1 of 24", "0 of 540"])
      expect(gptoss).toHaveTextContent(text);
    fireEvent.click(map.querySelector('[data-family="ft-hf"]')!);
    const hf = map.querySelector('[data-family-panel="ft-hf"]')!;
    expect(hf).toHaveTextContent("<|im_end|> 151645");
    expect(hf).toHaveTextContent("0 of 6");
    expect(hf).toHaveTextContent("6 of 6");
  });

  it("says in its scope what the spelling changed directly and what it did not", () => {
    const n = note();
    expect(n.scope).toContain("is not the spelling alone");
    expect(n.scope).toContain("<tool_call> slip, 41 to 0");
    expect(n.timeline![1]!.rows.map((r) => r.value)).toEqual(["9 of 96", "61 of 96", "74 of 96"]);
    expect(n.timeline![0]!.rows.map((r) => r.value)).toEqual(["239 of 270", "0 of 180"]);
    expect(`${n.headline} ${n.summary} ${n.scope} ${n.implication}`).not.toMatch(
      /\bpp\b|[\u2013\u2014]|LoRA|GRPO|RLVR|McNemar|undefined|NaN/i,
    );
  });
});
