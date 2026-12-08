import { whiteSquares, type Puzzle } from "./puzzle";

// Mirrors the server's points (LeaderboardController.points): change both together.
const PER_SQUARE: Record<string, number> = { easy: 5, medium: 8, hard: 10, challenge: 8, boss: 8, weekly: 10 };
const TOP = 90, STEP = 10, BAND = 60, BASE_AREA = 25;

export const bandFor = (size: number) => Math.round((BAND * size * size) / BASE_AREA);
export const timeBonusFor = (size: number, seconds: number) => Math.max(0, TOP - Math.floor(seconds / bandFor(size)) * STEP);

export function scoreBreakdown(p: Puzzle, seconds: number, checked = 0, revealed = 0) {
  const squares = whiteSquares(p);
  const base = squares * (PER_SQUARE[p.difficulty] ?? 0);
  const speed = timeBonusFor(p.size, seconds);
  return { squares, base, speed, check: checked, reveal: revealed * 5, total: Math.max(0, base + speed - checked - revealed * 5) };
}

/** "20261007-easy": the day a daily belongs to plus its difficulty. */
export const scoreKey = (p: Puzzle) => `${String(p.seed).slice(0, 8)}-${p.difficulty}`;

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
