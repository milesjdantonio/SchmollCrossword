// The Cursed Angel's book: other bosses' pages one after another, finished words safe, and nothing left behind.
import { describe, expect, it } from "vitest";
import { CODEX, codex, PAGES } from "./codex";
import type { Effect, Setup } from "./effects";
import { type Host, key, openSquares, type Square, type Word } from "./host";

const SIZE = 6;
function book(seed: number, strength = 1) {
  // every square open but two corners; the top row is a finished word, the rest hold wrong letters
  const solution = Array.from({ length: SIZE }, (_, r) => Array.from({ length: SIZE }, (_, c) => ((r === 0 && c === 5) || (r === 5 && c === 0) ? "." : "A")).join(""));
  const letters: string[][] = Array.from({ length: SIZE }, (_, r) => Array.from({ length: SIZE }, (_, c) => (solution[r]![c] === "." ? "" : r === 0 ? "A" : (r + c) % 3 ? "Q" : "")));
  const done: Word = { id: "a1", cells: [0, 1, 2, 3, 4].map(c => [0, c] as Square) };
  const host: Host = {
    size: SIZE, solution: () => solution, letters: () => letters, words: () => [done], locked: () => false,
    set(list: [number, number, string][]) { for (const [r, c, x] of list) letters[r]![c] = x; }, say: () => {}, bossGain: () => {}, cell: () => null,
  } as unknown as Host;
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const setup: Setup = { host, strength, random, history: [], happened: () => {} };
  return { setup, letters, solution };
}

function play(effect: Effect, each: (t: number) => void) {
  effect.start();
  for (let t = 0; t < effect.lasts!; t += 0.1) { effect.step(0.1); effect.marks(); each(t); }
}

describe("the book", () => {
  it("runs about three minutes of five different pages, with a turn between them", () => {
    const b = book(7), effect = codex(b.setup), seen: string[] = [];
    let calm = 0;
    play(effect, () => {
      const open = effect.page!();
      if (!open) calm += 0.1;
      else if (seen.at(-1) !== open.kind) seen.push(open.kind);
      expect(effect.shifts!()).toHaveLength(SIZE);
      if (!open) expect(effect.shifts!().some(x => x)).toBe(false);
    });
    expect(seen).toHaveLength(CODEX.pages);
    expect(new Set(seen).size).toBe(CODEX.pages);
    for (const kind of seen) expect(PAGES.some(p => p.kind === kind)).toBe(true);
    expect(effect.lasts).toBeGreaterThan(150);
    expect(effect.lasts).toBeLessThan(210);
    expect(calm).toBeGreaterThan(24);
  });

  it("plays every page to its own end, finale and all", () => {
    for (const seed of [7, 21, 303]) {
      const b = book(seed), effect = codex(b.setup), ran = new Map<string, number>();
      play(effect, () => { const open = effect.page!(); if (open) ran.set(open.kind, open.effect.left?.() ?? 0); });
      expect(ran.size).toBe(CODEX.pages);
      for (const left of ran.values()) expect(left).toBeLessThan(0.02);
    }
  });

  it("never takes a finished word, whichever pages it draws", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const b = book(seed * 991), effect = codex(b.setup);
      play(effect, () => expect(b.letters[0]!.slice(0, 5).join("")).toBe("AAAAA"));
    }
  });

  it("does take letters", () => {
    const b = book(5), effect = codex(b.setup);
    const count = () => openSquares(b.setup.host).filter(([r, c]) => b.letters[r]![c] && r > 0).length;
    const before = count();
    play(effect, () => {});
    expect(count()).toBeLessThan(before * 0.5);
  });

  it("has fewer pages for each line torn out", () => {
    expect(codex(book(3, 2 / 3).setup).lasts!).toBeLessThan(codex(book(3).setup).lasts!);
    expect(codex(book(3, 1 / 3).setup).lasts!).toBeLessThan(codex(book(3, 2 / 3).setup).lasts!);
  });

  it("marks only squares on the board", () => {
    const b = book(11), effect = codex(b.setup), open = new Set(openSquares(b.setup.host).map(([r, c]) => key(r, c)));
    play(effect, () => { for (const m of effect.marks()) for (const [r, c] of m.cells) expect(open.has(key(r, c))).toBe(true); });
  });
});
