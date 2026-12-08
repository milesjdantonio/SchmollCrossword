import { describe, expect, it } from "vitest";
import { advance, arrow, emptyLetters, indexEntries, isSolved, progressPct, puzzleSchema, stepClue, wrongCells } from "./puzzle";
import { bandFor, scoreBreakdown, scoreKey, timeBonusFor } from "./score";
import { gainOf, masterGainOf, settingsSchema } from "./settings";
import { load, save } from "./storage";
import { fingerprint } from "./progress";

const e = (number: number, direction: "across" | "down", row: number, col: number, answer: string) => ({ number, direction, row, col, length: answer.length, answer, clue: "c" });
const p = puzzleSchema.parse({
  mode: "daily", seed: 202611291, difficulty: "easy", size: 3, solution: ["AB.", "CD.", "..."].map((r) => r),
  numbers: [[1, 2, 0], [3, 0, 0], [0, 0, 0]],
  across: [e(1, "across", 0, 0, "AB"), e(3, "across", 1, 0, "CD")], down: [e(1, "down", 0, 0, "AC"), e(2, "down", 0, 1, "BD")],
});

describe("puzzle logic", () => {
  it("indexes entries and steps through clues", () => {
    const at = indexEntries(p);
    expect(at.across[1][1]?.number).toBe(3);
    expect(at.down[0][1]?.number).toBe(2);
    expect(stepClue(p, p.down[1], 1).number).toBe(1);
    expect(stepClue(p, p.across[0], -1).number).toBe(2);
  });
  it("moves along the direction and stops at black squares", () => {
    expect(advance(p, { row: 0, col: 1, dir: "across" }, 1).col).toBe(1);
    expect(arrow(p, { row: 0, col: 0, dir: "across" }, 0, 1).col).toBe(1);
    expect(arrow(p, { row: 0, col: 0, dir: "across" }, 1, 0).dir).toBe("down");
  });
  it("checks solved, wrong and progress", () => {
    const l = emptyLetters(p);
    expect(isSolved(p, l)).toBe(false);
    l[0][0] = "A"; l[0][1] = "X";
    expect(wrongCells(p, l)).toEqual([[0, 1]]);
    expect(progressPct(p, l)).toBe(25);
    l[0][1] = "B"; l[1][0] = "C"; l[1][1] = "D";
    expect(isSolved(p, l)).toBe(true);
  });
  it("rejects a malformed puzzle", () => {
    expect(puzzleSchema.safeParse({ mode: "daily" }).success).toBe(false);
  });
});

describe("scoring", () => {
  it("matches the server formula", () => {
    expect(bandFor(5)).toBe(60);
    expect(bandFor(7)).toBe(118);
    expect(timeBonusFor(5, 59)).toBe(90);
    expect(timeBonusFor(5, 60)).toBe(80);
    expect(timeBonusFor(5, 99999)).toBe(0);
    const b = scoreBreakdown(p, 30, 2, 1);
    expect(b).toMatchObject({ squares: 4, base: 20, speed: 80, check: 2, reveal: 5, total: 93 });
    expect(scoreKey(p)).toBe("20261129-easy");
  });
});

describe("settings and storage", () => {
  it("fills defaults and survives bad values", () => {
    const s = settingsSchema.parse({ volume: "loud", theme: "neon", extra: 1 });
    expect(s).toMatchObject({ volume: 0.8, theme: "light", difficulty: "medium", extra: 1 });
    expect(gainOf(1)).toBe(1);
    expect(masterGainOf(0.8)).toBeCloseTo(1);
    expect(gainOf(0)).toBe(0);
  });
  it("quarantines a damaged save instead of losing it", () => {
    localStorage.setItem("schmoll.settings", "{not json");
    expect(load("settings", settingsSchema).volume).toBe(0.8);
    expect(localStorage.getItem("schmoll-damaged.settings")).toBe("{not json");
    expect(localStorage.getItem("schmoll.settings")).toBeNull();
    expect(save("settings", { volume: 0.5 })).toBe(true);
    expect(load("settings", settingsSchema).volume).toBe(0.5);
  });
  it("fingerprints a puzzle the same way as the original site", () => {
    expect(fingerprint(p)).toBe(fingerprint(structuredClone(p)));
  });
});
