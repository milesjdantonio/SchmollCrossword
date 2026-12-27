// The scoring formula. Only daily puzzles earn points.
//   points = the puzzle's white squares x points a square (Easy 5, Medium 8, Hard 10, Challenge 8)
//          + a time bonus: +90 inside the first time band, 10 less for each band after that. A band is a minute on a
//            5x5 grid, and longer on a bigger grid in proportion to its area
//          - 1 for every square checked, - 5 for every square revealed
//   The Daily Boss (a race, so no clock): 8 a square + 50 for each star, the same penalties, and -50 for every
//   attempt lost before the win. Never below 0. Revealing the whole puzzle is a surrender.
// The server works the same numbers out again (LeaderboardController.points): change both together. Until the new app
// ships, web/js/score.js holds the same rules (score.test.ts compares them).

export const SCORING = {
  perSquare: { easy: 5, medium: 8, hard: 10, challenge: 8, boss: 8, weekly: 10 } as Record<string, number>,
  timeBonusTop: 90,
  timeBonusStep: 10,
  bandSeconds: 60,
  bandBaseArea: 25,
  checkPenaltyPerSquare: 1,
  revealPenaltyPerSquare: 5,
  bossPerStar: 50,
  bossPerLostTry: 50,
};

export interface Scored {
  size: number;
  difficulty: string;
  solution: string[];
}

export type Scores = Record<string, { surrendered?: boolean }>;

/** A puzzle's white squares (black squares are "." in its solution). */
export const squaresOf = (puzzle: Pick<Scored, "solution">): number =>
  puzzle.solution.reduce((n, row) => n + [...row].filter(ch => ch !== ".").length, 0);

/** How long one time band is on a grid of this size, in whole seconds. */
export const bandFor = (size: number): number => Math.round((SCORING.bandSeconds * size * size) / SCORING.bandBaseArea);

export const timeBonusFor = (size: number, seconds: number): number =>
  Math.max(0, SCORING.timeBonusTop - Math.floor(seconds / bandFor(size)) * SCORING.timeBonusStep);

/** The bonus now and how many seconds are left before it drops (null once it's 0). */
export function timeBonusNow(size: number, seconds: number): { bonus: number; left: number | null } {
  const bonus = timeBonusFor(size, seconds), band = bandFor(size);
  return { bonus, left: bonus > 0 ? band - (seconds % band) : null };
}

/** One solved daily's score, split into its parts for the results screen. */
export function scoreBreakdown(puzzle: Scored, seconds: number, squaresChecked = 0, squaresRevealed = 0) {
  const squares = squaresOf(puzzle);
  const base = squares * (SCORING.perSquare[puzzle.difficulty] || 0);
  const speed = timeBonusFor(puzzle.size, seconds);
  const check = squaresChecked * SCORING.checkPenaltyPerSquare;
  const reveal = squaresRevealed * SCORING.revealPenaltyPerSquare;
  return { squares, base, speed, check, reveal, total: Math.max(0, base + speed - check - reveal) };
}

/** The Daily Boss's score: stars instead of a time bonus. */
export function bossScoreBreakdown(puzzle: Scored, stars: number, squaresChecked = 0, squaresRevealed = 0, lostTries = 0) {
  const squares = squaresOf(puzzle);
  const base = squares * SCORING.perSquare.boss!, speed = SCORING.bossPerStar * stars;
  const check = squaresChecked * SCORING.checkPenaltyPerSquare, reveal = squaresRevealed * SCORING.revealPenaltyPerSquare;
  const tries = lostTries * SCORING.bossPerLostTry;
  return { boss: true, squares, stars, lostTries, base, speed, check, reveal, tries, total: Math.max(0, base + speed - check - reveal - tries) };
}

// Saved dailies are keyed by day + difficulty, e.g. "20261007-easy".

/** The day a daily's seed belongs to: 202610071 -> "20261007". */
export const seedDay = (seed: number | string): string => String(seed).slice(0, 8);

export const scoreKey = (puzzle: { seed: number | string; difficulty: string }): string => seedDay(puzzle.seed) + "-" + puzzle.difficulty;

/** A day's key in the player's own calendar, e.g. "20261007". */
export const dayKey = (date: Date): string => String(date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate());

/** Has at least one of today's dailies been solved (not surrendered)? */
export function todayIsDone(scores: Scores, today = new Date()): boolean {
  const day = dayKey(today);
  return Object.keys(scores).some(key => key.slice(0, 8) === day && !scores[key]!.surrendered);
}

/** The week a day is in, as its Sunday ("2026-11-29"). */
export function weekKey(date: Date): string {
  const s = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
  return `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, "0")}-${String(s.getDate()).padStart(2, "0")}`;
}

export const GRACE_MINUTES = 15;

/** Where a daily from `day` stands now: "grace" is just after midnight, when one started before it still counts. */
export function dailyStanding(day: string, now = new Date()): "today" | "grace" | "past" {
  if (day === dayKey(now)) return "today";
  if (day === dayKey(new Date(now.getTime() - GRACE_MINUTES * 60000))) return "grace";
  return "past";
}

/**
 * current = consecutive days up to today (or yesterday, if today isn't done yet); best = the longest run ever.
 * Any one of a day's dailies keeps the streak; a surrendered one doesn't. A frozen day (freezes.ts) keeps it going
 * without adding to it.
 */
export function calculateStreaks(scores: Scores, today = new Date(), frozen: string[] = []): { current: number; best: number } {
  const done = new Set(Object.keys(scores).filter(key => !scores[key]!.surrendered).map(key => key.slice(0, 8)));
  const kept = new Set(frozen);

  let current = 0;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!done.has(dayKey(day))) day.setDate(day.getDate() - 1);
  while (done.has(dayKey(day)) || kept.has(dayKey(day))) {
    if (done.has(dayKey(day))) current++;
    day.setDate(day.getDate() - 1);
  }

  let best = 0, run = 0;
  let previous: Date | null = null;
  for (const key of [...new Set([...done, ...kept])].sort()) {
    const date = new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8)));
    const next: Date | null = previous && new Date(previous.getFullYear(), previous.getMonth(), previous.getDate() + 1);
    run = (next && dayKey(next) === key ? run : 0) + (done.has(key) ? 1 : 0);
    best = Math.max(best, run);
    previous = date;
  }
  return { current, best: Math.max(best, current) };
}
