import { create } from "zustand";
import { advance, arrow, emptyLetters, entryAt, indexEntries, isBlock, isSolved, cellsOf, stepClue, wrongCells, type Direction, type Entry, type Letters, type Puzzle } from "../domain/puzzle";
import { loadGame, saveGame } from "../domain/progress";
import { dailyScoresSchema } from "../domain/scores";
import { load, save } from "../domain/storage";
import { scoreBreakdown, scoreKey } from "../domain/score";

type Flags = boolean[][];
export type Scope = "square" | "word" | "puzzle";
/** A visual event for the board to animate (each has a unique id so repeats re-fire). */
export interface BoardFx { id: number; kind: "wave" | "shake" | "lock" | "flip" | "win"; cells: [number, number][] }

interface Game {
  slot: string;
  puzzle: Puzzle | null;
  at: ReturnType<typeof indexEntries> | null;
  letters: Letters; wrong: Flags; revealed: Flags; locked: Flags; pencil: Flags;
  row: number; col: number; dir: Direction;
  seconds: number; solved: boolean; surrendered: boolean; pencilMode: boolean;
  checks: number; checked: number; revealedCount: number; typos: number;
  points: number | null;
  fx: BoardFx | null;
  open(slot: string, p: Puzzle): void;
  select(row: number, col: number): void;
  toggleDir(): void;
  setClue(e: Entry): void;
  stepClue(by: 1 | -1): void;
  type(ch: string): void;
  erase(): void;
  move(dr: number, dc: number): void;
  check(scope: Scope): void;
  reveal(scope: Scope): void;
  togglePencil(): void;
  tick(): void;
  flush(): void;
}

const flags = (p: Puzzle, v = false): Flags => p.solution.map((r) => [...r].map(() => v));
let fxId = 0;
let saveTimer = 0;

export const useGame = create<Game>()((set, get) => {
  const emit = (kind: BoardFx["kind"], cells: [number, number][]) => set({ fx: { id: ++fxId, kind, cells } });
  const finish = (surrendered: boolean) => {
    const g = get(), p = g.puzzle!;
    let points = 0;
    if (!surrendered) points = scoreBreakdown(p, g.seconds, g.checked, g.revealedCount).total;
    if (p.mode === "daily") {
      // The first completion of a daily is the one that counts.
      const scores = load("dailyScores", dailyScoresSchema), key = scoreKey(p);
      if (!scores[key]) {
        scores[key] = { date: new Date().toISOString().slice(0, 10), difficulty: p.difficulty, seconds: g.seconds, points, surrendered, checked: g.checked, revealed: g.revealedCount, mistakes: g.typos };
        save("dailyScores", scores);
      }
    }
    set({ solved: true, surrendered, points });
    if (!surrendered) emit("win", p.solution.flatMap((row, r) => [...row].flatMap((ch, c): [number, number][] => (ch === "." ? [] : [[r, c]]))));
  };
  const persist = () => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flush, 400);
  };
  const flush = () => {
    clearTimeout(saveTimer);
    const g = get();
    if (!g.puzzle) return;
    saveGame(g.slot, g.puzzle, { letters: g.letters, wrong: g.wrong, revealed: g.revealed, locked: g.locked, pencil: g.pencil, seconds: g.seconds, solved: g.solved,
      surrendered: g.surrendered, squaresChecked: g.checked, squaresRevealed: g.revealedCount, checks: g.checks, typos: g.typos, row: g.row, col: g.col, direction: g.dir });
  };
  const checkWin = () => { const g = get(); if (!g.solved && isSolved(g.puzzle!, g.letters)) finish(false); };
  const scopeCells = (scope: Scope): [number, number][] => {
    const g = get(), p = g.puzzle!;
    if (scope === "square") return [[g.row, g.col]];
    if (scope === "word") { const e = entryAt(g.at!, g), e0 = e; return e0 ? cellsOf(e0) : []; }
    return p.solution.flatMap((row, r) => [...row].flatMap((ch, c): [number, number][] => (ch === "." ? [] : [[r, c]])));
  };
  const first = (p: Puzzle, at: ReturnType<typeof indexEntries>) => {
    const e = p.across[0] ?? p.down[0];
    return { row: e.row, col: e.col, dir: (at.across[e.row][e.col] ? "across" : "down") as Direction };
  };

  return {
    slot: "", puzzle: null, at: null, letters: [], wrong: [], revealed: [], locked: [], pencil: [],
    row: 0, col: 0, dir: "across", seconds: 0, solved: false, surrendered: false, pencilMode: false,
    checks: 0, checked: 0, revealedCount: 0, typos: 0, points: null, fx: null,

    open(slot, p) {
      flush();
      const at = indexEntries(p), saved = loadGame(slot, p);
      const base = { slot, puzzle: p, at, fx: null, pencilMode: false, points: null };
      if (saved) {
        set({ ...base, letters: saved.letters, wrong: saved.wrong, revealed: saved.revealed, locked: saved.locked ?? flags(p), pencil: saved.pencil ?? flags(p),
          row: saved.row, col: saved.col, dir: saved.direction, seconds: saved.seconds, solved: saved.solved, surrendered: saved.surrendered,
          checks: saved.checks, checked: saved.squaresChecked, revealedCount: saved.squaresRevealed, typos: saved.typos });
      } else {
        const c = first(p, at);
        set({ ...base, letters: emptyLetters(p), wrong: flags(p), revealed: flags(p), locked: flags(p), pencil: flags(p), ...c, seconds: 0, solved: false, surrendered: false, checks: 0, checked: 0, revealedCount: 0, typos: 0 });
      }
    },
    select(row, col) {
      const g = get();
      if (isBlock(g.puzzle!, row, col)) return;
      if (row === g.row && col === g.col) return get().toggleDir();
      const dir = g.at![g.dir][row][col] ? g.dir : g.dir === "across" ? "down" : "across";
      set({ row, col, dir });
    },
    toggleDir() {
      const g = get(), other = g.dir === "across" ? "down" : "across";
      if (g.at![other][g.row][g.col]) set({ dir: other });
    },
    setClue(e) { set({ row: e.row, col: e.col, dir: e.direction }); },
    stepClue(by) {
      const g = get(), e = stepClue(g.puzzle!, entryAt(g.at!, g), by);
      set({ row: e.row, col: e.col, dir: e.direction });
    },
    type(ch) {
      const g = get(), { row, col } = g;
      if (g.solved || g.revealed[row][col] || g.locked[row][col]) return;
      const letters = g.letters.map((r) => [...r]), wrong = g.wrong.map((r) => [...r]), pencil = g.pencil.map((r) => [...r]);
      letters[row][col] = ch; wrong[row][col] = false; pencil[row][col] = g.pencilMode;
      const typos = ch !== g.puzzle!.solution[row][col] && ch !== g.letters[row][col] ? g.typos + 1 : g.typos;
      const filledWord = (() => { const e = entryAt(g.at!, g); return !!e && cellsOf(e).every(([r, c]) => letters[r][c]); })();
      const next = advance(g.puzzle!, g, 1);
      set({ letters, wrong, pencil, typos, row: next.row, col: next.col });
      if (filledWord) { const e = entryAt(g.at!, g)!; if (cellsOf(e).every(([r, c]) => letters[r][c] === g.puzzle!.solution[r][c])) emit("wave", cellsOf(e)); }
      checkWin(); persist();
    },
    erase() {
      const g = get();
      let { row, col } = g;
      if (!g.letters[row][col]) ({ row, col } = advance(g.puzzle!, g, -1));
      if (g.solved || g.revealed[row][col] || g.locked[row][col]) return set({ row, col });
      const letters = g.letters.map((r) => [...r]), wrong = g.wrong.map((r) => [...r]);
      letters[row][col] = ""; wrong[row][col] = false;
      set({ letters, wrong, row, col }); persist();
    },
    move(dr, dc) { const g = get(), c = arrow(g.puzzle!, g, dr, dc); set({ row: c.row, col: c.col, dir: c.dir }); },
    check(scope) {
      const g = get(), cells = scopeCells(scope).filter(([r, c]) => !g.revealed[r][c] && !g.locked[r][c]);
      if (!cells.length) return;
      const wrong = g.wrong.map((r) => [...r]), locked = g.locked.map((r) => [...r]), bad: [number, number][] = [], good: [number, number][] = [];
      for (const [r, c] of cells) {
        const letter = g.letters[r][c];
        wrong[r][c] = letter !== "" && letter !== g.puzzle!.solution[r][c];
        if (wrong[r][c]) bad.push([r, c]); else if (letter) { locked[r][c] = true; good.push([r, c]); }
      }
      set({ wrong, locked, checks: g.checks + 1, checked: g.checked + cells.length });
      emit(bad.length ? "shake" : "lock", bad.length ? bad : good); persist();
    },
    reveal(scope) {
      const g = get(), p = g.puzzle!;
      const letters = g.letters.map((r) => [...r]), wrong = g.wrong.map((r) => [...r]), revealed = g.revealed.map((r) => [...r]), locked = g.locked.map((r) => [...r]);
      let n = 0; const flipped: [number, number][] = [];
      for (const [r, c] of scopeCells(scope)) {
        if (letters[r][c] !== p.solution[r][c]) { letters[r][c] = p.solution[r][c]; revealed[r][c] = true; wrong[r][c] = false; n++; flipped.push([r, c]); }
        else if (!revealed[r][c] && !locked[r][c]) { locked[r][c] = true; wrong[r][c] = false; }
      }
      set({ letters, wrong, revealed, locked, revealedCount: g.revealedCount + n });
      emit("flip", flipped);
      if (scope === "puzzle") finish(true); else checkWin();
      persist();
    },
    togglePencil() { set((g) => ({ pencilMode: !g.pencilMode })); },
    flush,
    tick() {
      const g = get();
      if (!g.puzzle || g.solved) return;
      set({ seconds: g.seconds + 1 });
      if (g.seconds % 5 === 0) persist();
    },
  };
});

/** Wrong squares for tests and the "mistakes" counter. */
export const mistakeCount = (g: Pick<Game, "puzzle" | "letters">) => (g.puzzle ? wrongCells(g.puzzle, g.letters).length : 0);
