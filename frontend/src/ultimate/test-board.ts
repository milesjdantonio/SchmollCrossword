// A 6 by 6 board for trying ultimates on: letters that differ square to square, so one washed elsewhere counts as lost.
import { type Host, key, type Square, type Word } from "./host";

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
