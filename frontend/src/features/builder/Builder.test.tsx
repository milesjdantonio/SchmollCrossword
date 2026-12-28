import { act, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { maker, useBuilder } from "./Builder";
import { blank, problem, readDraft, slots, toggle, typedLetter } from "./model";

const saved = new Map<string, unknown>([["age", { ok: true }]]);          // (the age question is answered)
vi.stubGlobal("U", {
  tapWords: (text: string) => text,
  store: { get: (k: string, d: unknown) => saved.get(k) ?? d, set: (k: string, v: unknown) => saved.set(k, structuredClone(v)) },
  motion: () => "still",
  touch: () => false,
  ask: async () => true,
});
vi.stubGlobal("Sound", { play: () => {} });
vi.stubGlobal("Game", { playCustom: () => {} });
vi.stubGlobal("FX", { toast: () => {} });

const WORDS = ["HEART", "EMBER", "ABUSE", "RESIN", "TREND"];
const cells = () => [...document.querySelectorAll<HTMLInputElement>(".mk-in")];
const type = (input: HTMLInputElement, value: string) => act(() => { input.focus(); fireEvent.input(input, { target: { value } }); });

describe("the rules", () => {
  it("numbers the answers and says what is missing", () => {
    const empty = blank(5);
    expect(slots(empty)).toHaveLength(10);
    expect(problem(empty, slots(empty))).toBe("25 Squares Left to Fill");
    const full = { ...empty, rows: WORDS };
    expect(slots(full).map(s => s.word).slice(0, 2)).toEqual(["HEART", "HEART"]);
    expect(problem(full, slots(full))).toBe("HEART is in the grid twice.");
  });

  it("mirrors black squares and refuses two-letter answers", () => {
    const d = toggle(blank(5), 0, 2);
    expect(d.rows[0]).toBe("  .  ");
    expect(d.rows[4]).toBe("  .  ");
    expect(problem(d, slots(d))).toBe("Every answer needs at least 3 letters.");
  });

  it("reads a typed letter, and falls back from a damaged draft", () => {
    expect(typedLetter("ab", "A")).toBe("B");
    expect(typedLetter("a", "A")).toBe("A");
    expect(typedLetter("", "A")).toBe("");
    expect(readDraft({ size: 6 }).size).toBe(5);
    expect(readDraft({ size: 5, rows: WORDS, title: "T" }).title).toBe("T");
  });
});

describe("the screen", () => {
  it("types along an answer, deletes back and makes a link", async () => {
    document.body.innerHTML = '<div class="mk" id="maker"></div>';
    act(() => { maker.show(); });
    expect(cells()).toHaveLength(25);

    type(cells()[0]!, "h");
    expect(cells()[0]!.value).toBe("H");
    expect(document.activeElement).toBe(cells()[1]);
    // the same letter again still moves on
    type(cells()[0]!, "H");
    expect(document.activeElement).toBe(cells()[1]);

    // backspace on an empty square steps back and clears
    act(() => { fireEvent.keyDown(cells()[1]!, { key: "Backspace" }); });
    expect(document.activeElement).toBe(cells()[0]);
    expect(cells()[0]!.value).toBe("");

    act(() => { fireEvent.keyDown(cells()[0]!, { key: "." }); });
    expect(useBuilder.getState().draft.rows[4]![4]).toBe(".");
    act(() => { fireEvent.keyDown(cells()[0]!, { key: "." }); });

    // a finished puzzle with different words down and across
    const rows = ["SCARE", "PAPAL", "APPLY", "REEDS", "KNEEL"];
    const clues = Object.fromEntries(slots({ ...blank(5), rows }).map(s => [s.key, "a clue"]));
    saved.set("maker", { size: 5, rows, clues, title: "Mine", by: "", mirror: true });
    act(() => { maker.show(); });
    const create = [...document.querySelectorAll("button")].find(b => b.textContent === "Create Link")!;
    expect(document.querySelector(".mk-problem")!.textContent).toBe("");
    expect(create.disabled).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ id: "abc", key: "k" }) })));
    await act(async () => { fireEvent.click(create); });
    expect(document.querySelector<HTMLInputElement>(".mk-done .mk-link")!.value).toContain("?puzzle=abc");
    expect(maker.count()).toBe(1);
    expect(document.querySelectorAll(".mk-mine li")).toHaveLength(1);
  });
});
