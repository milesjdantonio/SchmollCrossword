// @vitest-environment jsdom
// While someone types fast on a phone, the board's drawings wait and catch up in one go; a solved board never waits.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/effects/worlds.ts", "utf8");
// (the two functions on their own: the whole Worlds needs a page to draw on)
const from = source.indexOf("    let late = null"), to = source.indexOf("    // Draw one still frame", from);
const body = source.slice(from, to);

describe("board drawings while typing fast", () => {
  const make = () => {
    const calls: string[] = [], timers: (() => void)[] = [];
    const U = { fast: false, rushing() { return this.fast; } };
    const current = { board: { update: (g: { n: number }) => calls.push("update " + g.n), wordDone: () => calls.push("word"), attach: () => calls.push("attach") } };
    const board = new Function("U", "current", "window", body + "\nreturn board;")(U, current, { setTimeout: (f: () => void) => timers.push(f) });
    return { calls, U, board, tick: () => { for (const f of timers.splice(0)) f(); } };
  };
  it("draws at once normally", () => { const t = make(); t.board("update", { n: 1 }); expect(t.calls).toEqual(["update 1"]); });
  it("waits while typing fast, then draws only the latest", () => {
    const t = make(); t.U.fast = true;
    t.board("update", { n: 1 }); t.tick(); t.board("update", { n: 2 }); t.tick();
    expect(t.calls).toEqual([]);
    t.U.fast = false; t.tick(); t.tick();
    expect(t.calls).toEqual(["update 2"]);
  });
  it("never holds back a solved board, and doesn't draw the old state after it", () => {
    const t = make(); t.U.fast = true;
    t.board("update", { n: 1 }); t.board("update", { n: 2, solved: true });
    t.U.fast = false; t.tick();
    expect(t.calls).toEqual(["update 2"]);
  });
  it("forgets what was waiting when another board comes", () => {
    const t = make(); t.U.fast = true;
    t.board("update", { n: 1 }); t.board("attach"); t.U.fast = false; t.tick();
    expect(t.calls).toEqual(["attach"]);
  });
});
