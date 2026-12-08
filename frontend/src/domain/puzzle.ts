import { z } from "zod";

export const entrySchema = z.object({
  number: z.number(),
  direction: z.enum(["across", "down"]),
  row: z.number(),
  col: z.number(),
  length: z.number(),
  answer: z.string(),
  clue: z.string(),
});
export const puzzleSchema = z
  .object({
    mode: z.string(),
    seed: z.number(),
    difficulty: z.string(),
    size: z.number(),
    solution: z.array(z.string()),
    numbers: z.array(z.array(z.number())),
    across: z.array(entrySchema),
    down: z.array(entrySchema),
  })
  .passthrough();

export type Entry = z.infer<typeof entrySchema>;
export type Puzzle = z.infer<typeof puzzleSchema>;
export type Direction = "across" | "down";
export type Letters = string[][];

export const isBlock = (p: Puzzle, r: number, c: number) => p.solution[r]?.[c] === ".";
export const emptyLetters = (p: Puzzle): Letters => p.solution.map((row) => [...row].map(() => ""));
export const whiteSquares = (p: Puzzle) => p.solution.reduce((n, row) => n + [...row].filter((ch) => ch !== ".").length, 0);

/** Every square → the across and down entry covering it. */
export function indexEntries(p: Puzzle) {
  const at: Record<Direction, (Entry | null)[][]> = {
    across: p.solution.map((row) => [...row].map(() => null)),
    down: p.solution.map((row) => [...row].map(() => null)),
  };
  for (const e of [...p.across, ...p.down])
    for (let i = 0; i < e.length; i++)
      at[e.direction][e.row + (e.direction === "down" ? i : 0)][e.col + (e.direction === "across" ? i : 0)] = e;
  return at;
}

export const cellsOf = (e: Entry): [number, number][] =>
  Array.from({ length: e.length }, (_, i) => [e.row + (e.direction === "down" ? i : 0), e.col + (e.direction === "across" ? i : 0)]);

export interface Cursor { row: number; col: number; dir: Direction }

/** The entry under the cursor, falling back to the other direction when the square has only one. */
export function entryAt(at: ReturnType<typeof indexEntries>, { row, col, dir }: Cursor): Entry | null {
  return at[dir][row][col] ?? at[dir === "across" ? "down" : "across"][row][col];
}

/** The order clues are stepped through: all Across, then all Down. */
export const clueOrder = (p: Puzzle) => [...p.across, ...p.down];

export function stepClue(p: Puzzle, from: Entry | null, by: 1 | -1): Entry {
  const order = clueOrder(p);
  const i = from ? order.findIndex((e) => e.direction === from.direction && e.number === from.number) : -1;
  return order[(i + by + order.length) % order.length];
}

/** The next white square along the cursor's direction (or the same square at an edge). */
export function advance(p: Puzzle, c: Cursor, by: 1 | -1): Cursor {
  const dr = c.dir === "down" ? by : 0, dc = c.dir === "across" ? by : 0;
  const r = c.row + dr, k = c.col + dc;
  return r < 0 || k < 0 || r >= p.size || k >= p.size || isBlock(p, r, k) ? c : { ...c, row: r, col: k };
}

/** Arrow-key movement: skips black squares; an arrow across the cursor's axis only turns the direction. */
export function arrow(p: Puzzle, c: Cursor, dr: number, dc: number): Cursor {
  const dir: Direction = dc ? "across" : "down";
  if (dir !== c.dir) return { ...c, dir };
  let r = c.row + dr, k = c.col + dc;
  while (r >= 0 && k >= 0 && r < p.size && k < p.size) {
    if (!isBlock(p, r, k)) return { row: r, col: k, dir };
    r += dr; k += dc;
  }
  return c;
}

export const isSolved = (p: Puzzle, letters: Letters) =>
  p.solution.every((row, r) => [...row].every((ch, c) => ch === "." || letters[r][c] === ch));

export const wrongCells = (p: Puzzle, letters: Letters): [number, number][] =>
  p.solution.flatMap((row, r) => [...row].flatMap((ch, c): [number, number][] => (ch !== "." && letters[r][c] && letters[r][c] !== ch ? [[r, c]] : [])));

export const progressPct = (p: Puzzle, letters: Letters) =>
  Math.round((100 * p.solution.reduce((n, row, r) => n + [...row].filter((ch, c) => ch !== "." && letters[r][c] === ch).length, 0)) / whiteSquares(p));
