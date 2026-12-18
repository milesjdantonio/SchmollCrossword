// What an ultimate may see and do in a fight. The campaign makes the Host; the view draws.
export type Square = [number, number];

export interface Word {
  id: string;
  cells: Square[];
}

export interface Host {
  world: string;
  size: number;
  solution(): string[];
  letters(): string[][];
  words(): Word[];
  /** Checked-right and revealed squares: never touched. */
  locked(r: number, c: number): boolean;
  /** Puts letters on your board ("" erases). What it takes is marked by the fight, like any boss move. */
  set(list: [number, number, string][]): void;
  cell(r: number, c: number): Element | null;
  /** A word's line in the clue lists, the bar that shows the clue you're on, and that word's id. */
  clue(id: string): Element | null;
  clueBar(): Element | null;
  current(): string | null;
  /** The square your cursor rests in. */
  cursor(): Square;
  /** The boss writes letters on its own board. */
  bossGain(n: number): void;
  /** The boss loses letters from its own board. */
  bossLose(n: number): void;
  say(text: string): void;
  notice(icon: string, title: string, sub: string, tone: "good" | "bad" | "rage" | "info"): void;
  /** All three lines were torn out. */
  tore(): void;
  /** The fight waits while its arrival scene plays: your clock stops (the boss's pace is the run's speed). */
  hold?(on: boolean): void;
  /** Its page landed: how many times in this fight so far, counting this one. */
  landed?(times: number): void;
}

export const key = (r: number, c: number) => r + "," + c;
export const squareOf = (k: string) => k.split(",").map(Number) as Square;

/** Every square that takes a letter. */
export function openSquares(host: Host): Square[] {
  return host.solution().flatMap((row, r) => [...row].flatMap((ch, c) => (ch === "." ? [] : [[r, c] as Square])));
}

export function isComplete(host: Host, word: Word): boolean {
  const letters = host.letters(), solution = host.solution();
  return word.cells.every(([r, c]) => letters[r]![c] === solution[r]![c]);
}

/** The squares of every word that's all right. */
export function completeSquares(host: Host): Set<string> {
  return new Set(host.words().filter(w => isComplete(host, w)).flatMap(w => w.cells.map(([r, c]) => key(r, c))));
}
