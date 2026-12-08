import { z } from "zod";
import { load, save } from "./storage";
import { puzzleSchema, type Puzzle } from "./puzzle";

const grid = z.array(z.array(z.any()));
/** One saved game, in the same format the original site wrote (schmoll.progress). */
export const gameStateSchema = z
  .object({
    letters: z.array(z.array(z.string())),
    wrong: grid, revealed: grid,
    locked: grid.optional(), pencil: grid.optional(),
    seconds: z.number().default(0),
    solved: z.boolean().default(false),
    surrendered: z.boolean().default(false),
    squaresChecked: z.number().default(0),
    squaresRevealed: z.number().default(0),
    checks: z.number().default(0),
    typos: z.number().default(0),
    row: z.number().default(0), col: z.number().default(0),
    direction: z.enum(["across", "down"]).default("across"),
    print: z.number().optional(),
    result: z.any().optional(),
  })
  .passthrough();
export type GameState = z.infer<typeof gameStateSchema>;

const savedSchema = z.object({ puzzle: puzzleSchema, state: gameStateSchema, difficulty: z.string().optional(), at: z.number().optional() }).passthrough();
const progressSchema = z.record(z.string(), z.unknown());

/** A short fingerprint of answers and clues; letters only go back onto the exact same puzzle. */
export function fingerprint(p: Puzzle): number {
  let h = 7;
  for (const ch of JSON.stringify([p.solution, p.across.map((e) => e.clue), p.down.map((e) => e.clue)])) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
}

export function loadGame(slot: string, p: Puzzle): GameState | null {
  const parsed = savedSchema.safeParse(load("progress", progressSchema)[slot]);
  if (!parsed.success) return null;
  const s = parsed.data.state, n = p.size;
  const square = (g: unknown[][] | undefined) => !!g && g.length === n && g.every((r) => Array.isArray(r) && r.length === n);
  const print = s.print ?? fingerprint(parsed.data.puzzle);
  if (!square(s.letters) || !square(s.wrong) || !square(s.revealed) || print !== fingerprint(p)) return null;
  const blank = () => p.solution.map((r) => [...r].map(() => false));
  return { ...s, locked: square(s.locked) ? s.locked : blank(), pencil: square(s.pencil) ? s.pencil : blank() };
}

export function saveGame(slot: string, p: Puzzle, state: GameState) {
  const all = load("progress", progressSchema);
  const prev = (all[slot] as { state?: object } | undefined)?.state;
  all[slot] = { puzzle: p, state: { ...prev, ...state, print: fingerprint(p) }, difficulty: p.difficulty, at: Date.now() };
  save("progress", all);
}
