// @vitest-environment jsdom
// The newer ultimates, all tried the same way on a 6 by 6 board: left alone each takes most of the letters; fought
// perfectly (every target clicked as soon as it shows) it still takes some, and far fewer.
import { describe, expect, it } from "vitest";
import { type Effect, EFFECTS, type Setup } from "./effects";
import { type Host, key, type Square, type Word } from "./host";
import { ULTIMATES } from "./list";

const SIZE = 6;

export function board(world: string, seed: number) {
  let n = seed * 48271 + 11;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const solution = Array.from({ length: SIZE }, (_, r) => Array.from({ length: SIZE }, (_, c) => ((r === 0 && c === 0) || (r === 5 && c === 5) ? "." : "A")).join(""));
  // (letters that differ square to square, so one washed into another square counts as lost)
  const letters: string[][] = solution.map((row, r) => [...row].map((ch, c) => (ch !== "." && (r + c) % 3 !== 0 ? String.fromCharCode(65 + (r * 5 + c) % 26) : "")));
  const start = letters.map(x => [...x]);
  const words: Word[] = [];
  const open = (cells: Square[]) => cells.filter(([r, c]) => solution[r]![c] !== ".");
  for (let i = 0; i < SIZE; i++) {
    words.push({ id: "a" + i, cells: open([...Array(SIZE).keys()].map(c => [i, c] as Square)) });
    words.push({ id: "d" + i, cells: open([...Array(SIZE).keys()].map(r => [r, i] as Square)) });
  }
  const locked = new Set<string>();
  let got = 0;
  const host: Host = {
    world, size: SIZE, solution: () => solution, letters: () => letters, words: () => words, locked: (r, c) => locked.has(key(r, c)),
    set: list => { for (const [r, c, ch] of list) letters[r]![c] = ch; }, cell: () => null, clue: () => null, clueBar: () => null, current: () => null,
    cursor: () => [0, 0], bossGain: k => { got += k; }, bossLose() {}, say() {}, notice() {}, tore() {},
  };
  return { host, letters, locked, words, random, count: () => letters.flatMap((x, r) => x.filter((ch, c) => ch && ch === start[r]![c])).length, get got() { return got; } };
}

export function play(world: string, fight: boolean, seed: number, level = 0) {
  const b = board(world, seed), entry = ULTIMATES[world]!;
  const setup: Setup = { host: b.host, random: b.random, strength: 1, level, history: [], happened: () => {} };
  const effect: Effect = EFFECTS[entry.kind]!(setup);
  const full = b.count(), seconds = effect.lasts ?? entry.seconds;
  let blocked = 0, shown = 0;
  effect.start();
  for (let t = 0; t < seconds; t += 0.1) {
    if (fight) for (const x of effect.show!().targets.filter(x => x.on)) for (let i = x.hp; i > 0; i--) effect.click!(x.id);
    // and type what's asked for
    const want = (effect.show!() as { want?: string }).want;
    if (fight && want) effect.click!("key:" + want);
    effect.step(0.1);
    effect.marks();
    shown = Math.max(shown, effect.show!().targets.filter(x => x.on).length);
    blocked = Math.max(blocked, b.host.solution().flatMap((row, r) => [...row].map((_, c) => (effect.blocks(r, c) ? 1 : 0) as number)).reduce((a, x) => a + x, 0));
  }
  return { full, lost: full - b.count(), blocked, shown, effect };
}

export const NEWER = Object.keys(ULTIMATES).filter(world => !!EFFECTS[ULTIMATES[world]!.kind] && !["snow", "rain", "sky", "volcano", "space", "rift"].includes(world)
  && !!EFFECTS[ULTIMATES[world]!.kind]!({ host: board(world, 1).host, random: () => 0.5, strength: 1, level: 0, history: [], happened: () => {} }).show);

describe("the newer ultimates", () => {
  for (const world of NEWER) {
    it(`${ULTIMATES[world]!.name}: left alone it takes most of the board, and fought it still takes some`, () => {
      let ignored = 0, fought = 0;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const a = play(world, false, seed), b = play(world, true, seed);
        expect(a.blocked).toBeGreaterThan(0);
        expect(b.shown).toBeGreaterThan(0);
        ignored += a.lost / a.full / 6;
        fought += b.lost / b.full / 6;
      }
      console.log(`${world}: ignored ${Math.round(ignored * 100)}%, fought ${Math.round(fought * 100)}%`);
      expect(ignored).toBeGreaterThan(0.72);
      expect(fought).toBeGreaterThan(0.2);
      expect(fought).toBeLessThan(0.52);
    });
  }
});
