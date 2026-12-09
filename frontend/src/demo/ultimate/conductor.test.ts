// @vitest-environment jsdom
// The ultimate's order of events, with a stand-in for the graphics: what is erased, what tears it out, and that
// nothing is left running. (How it looks can only be judged in a browser.)
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBoard, SIZE } from "./board";
import { BEATS, conductor, type Layer, ROWS_BY_LINES } from "./conductor";

let now = 0;
const tasks = new Set<() => boolean>();
const calls: string[] = [];
const layer = new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => { calls.push(name + (name === "tear" ? args[0] : "")); } }) as Layer;
const clock = { now: () => now, add: (step: () => boolean) => { tasks.add(step); return () => { tasks.delete(step); }; } };

/** Moves the page's clock on, a frame at a time. */
function pass(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    now += 1000 / 30;
    for (const step of [...tasks]) if (step() === false) tasks.delete(step);
  }
}

function set() {
  document.body.innerHTML = '<div id="app"></div><div id="d"></div><div id="b"></div><div id="t"></div><div id="x"></div><div id="board"></div>';
  const byId = (id: string) => document.getElementById(id)!;
  const boardEl = byId("board");
  boardEl.getBoundingClientRect = () => ({ left: 400, top: 100, width: 500, height: 500 }) as DOMRect;
  const board = buildBoard(boardEl);
  board.reset();
  const said: string[] = [];
  const ended = vi.fn();
  const show = conductor({ app: byId("app"), dim: byId("d"), boss: byId("b"), title: byId("t"), torn: byId("x"), board, boardEl, status: t => said.push(t), size: () => ({ width: 1366, height: 860 }) }, layer, clock, () => {}, ended);
  const text = () => Array.from({ length: SIZE }, (_, r) => Array.from({ length: SIZE }, (_, c) => {
    const cell = board.el(r, c);
    return !cell ? "#" : cell.querySelector(".ltr")!.textContent || ".";
  }).join(""));
  return { show, board, text, said, ended, marks: () => boardEl.querySelectorAll(".hit-mark").length };
}

beforeEach(() => { now = 0; tasks.clear(); calls.length = 0; });

describe.each([false, true])("Clean Sheet (reduce motion: %s)", still => {
  it("rubs out every loose letter, marks them, and leaves locked squares", () => {
    const t = set();
    t.show.start("land", still);
    pass(BEATS.sweep - 0.1);
    expect(t.text()).toEqual(["KIWI#", "IN...", "SNAKE", "SEV..", "#...."]);
    pass(BEATS.row * SIZE + BEATS.settle + 1);
    expect(t.text()).toEqual(["KI..#", ".....", "S....", ".....", "#...."]);
    expect(t.marks()).toBe(11);
    expect(t.ended).toHaveBeenCalledOnce();
    expect(tasks.size).toBe(0);
    expect(calls.at(-1)).toBe("end");
  });

  it("is torn out by three words, and erases nothing", () => {
    const t = set();
    t.show.start("counter", still);
    pass(8);
    expect(calls.filter(c => c.startsWith("tear"))).toEqual(["tear0", "tear1", "tear2"]);
    pass(BEATS.torn + 1);
    expect(t.text()).toEqual(["KIWI#", "INERT", "SNAKE", "SEVEN", "#REDS"]);
    expect(t.marks()).toBe(0);
    expect(t.ended).toHaveBeenCalledOnce();
    expect(tasks.size).toBe(0);
    expect(calls).not.toContain("burst");
  });
});

describe("fighting it", () => {
  it("is weakened by one word: fewer rows are swept", () => {
    const t = set();
    t.show.start("land", false);
    pass(3);
    expect(t.show.finishWord()).toBe(true);
    pass(20);
    expect(ROWS_BY_LINES[2]).toBe(3);
    // three rows: the fourth and fifth are as they were, and the word finished is kept
    expect(t.text()).toEqual(["KI..#", "INERT", "S....", "SEV..", "#...."]);
  });

  it("stops at a word finished ahead of the eraser", () => {
    const t = set();
    t.show.start("land", false);
    pass(BEATS.sweep + 0.3);
    expect(t.show.finishWord()).toBe(true);          // row 2 (INERT) is next and open
    pass(20);
    expect(t.text()).toEqual(["KI..#", "INERT", "SNAKE", "SEV..", "#...."]);
    expect(t.said).toContain("Stopped at your word.");
    expect(t.ended).toHaveBeenCalledOnce();
  });

  it("can be started again halfway, with only one run going", () => {
    const t = set();
    t.show.start("land", false);
    pass(BEATS.sweep + 2);
    t.show.start("land", false);
    expect(tasks.size).toBe(1);
    expect(t.text()).toEqual(["KIWI#", "IN...", "SNAKE", "SEV..", "#...."]);
    t.show.dispose();
    expect(tasks.size).toBe(0);
    expect(t.show.finishWord()).toBe(false);
  });
});
