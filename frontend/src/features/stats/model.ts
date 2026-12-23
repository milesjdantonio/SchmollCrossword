// Everything the Stats tabs show, worked out from the saved daily scores. No React and no browser here.
import { formatDate, formatNumber } from "../../core/dates";
import type { ScoreRecord } from "../../legacy/globals";

export const DIFFS = ["easy", "medium", "hard", "challenge", "boss"] as const;
export type Diff = (typeof DIFFS)[number];
/** The difficulties that are crosswords (a boss fight has no comparable time). */
export const PUZZLE_DIFFS = ["easy", "medium", "hard", "challenge"] as const;
export const NAME: Record<Diff, string> = { easy: "Easy", medium: "Medium", hard: "Hard", challenge: "Challenge", boss: "Boss" };

/** Ranks, by all the daily points earned. */
export const RANKS: readonly (readonly [number, string])[] = [
  [0, "Newcomer"], [500, "Solver"], [1500, "Regular"], [4000, "Sharpshooter"], [9000, "Expert"], [20000, "Master"], [40000, "Grandmaster"],
];

/** A score key is "YYYYMMDD-difficulty". */
export const dayOf = (key: string): string => key.slice(0, 8);
export const keyDate = (key: string): Date => new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8)));
export const shortDate = (key: string): string => formatDate(keyDate(key), { month: "short", day: "numeric" });
export const longDate = (key: string): string => formatDate(keyDate(key), { month: "short", day: "numeric", year: "numeric" });
export const num = (n: number): string => formatNumber(Math.round(n));
export const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
export const average = (list: number[]): number => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

export type Scores = Record<string, ScoreRecord>;

export interface Gathered {
  all: Scores;
  /** Every key, newest first. */
  keys: string[];
  solved: string[];
  /** Solved crosswords (not boss fights). */
  puzzles: string[];
  points: number;
}

export function gather(scores: Scores): Gathered {
  const keys = Object.keys(scores).sort().reverse();
  const solved = keys.filter(k => !scores[k]!.surrendered);
  return {
    all: scores,
    keys,
    solved,
    puzzles: solved.filter(k => scores[k]!.difficulty !== "boss"),
    points: solved.reduce((a, k) => a + (scores[k]!.points || 0), 0),
  };
}

/** One difficulty's timed solves, oldest first. */
export const timesFor = (d: Gathered, diff: string): string[] =>
  d.solved.filter(k => d.all[k]!.difficulty === diff && typeof d.all[k]!.seconds === "number").reverse();

export const secondsOf = (d: Gathered, keys: string[]): number[] => keys.map(k => d.all[k]!.seconds!);

export interface Rank {
  name: string;
  next: readonly [number, string] | undefined;
  /** How far to the next rank, 0 to 1. */
  share: number;
}

export function rankFor(points: number): Rank {
  let i = RANKS.length - 1;
  while (RANKS[i]![0] > points) i--;
  const [from, name] = RANKS[i]!;
  const next = RANKS[i + 1];
  return { name, next, share: next ? (points - from) / (next[0] - from) : 1 };
}

/** The solves furthest over your own average at their difficulty (at least 5 seconds over), worst first. */
export function hardest(d: Gathered, count = 5): { key: string; over: number }[] {
  const avg: Record<string, number> = {};
  for (const diff of PUZZLE_DIFFS) {
    const times = secondsOf(d, timesFor(d, diff));
    if (times.length > 1) avg[diff] = average(times);
  }
  const of = (k: string) => avg[d.all[k]!.difficulty ?? ""];
  return d.puzzles
    .filter(k => of(k) && d.all[k]!.seconds! - of(k)! >= 5)
    .sort((a, b) => d.all[b]!.seconds! / of(b)! - d.all[a]!.seconds! / of(a)!)
    .slice(0, count)
    .map(key => ({ key, over: d.all[key]!.seconds! - of(key)! }));
}

/** The line under "Your Stats". */
export function summary(d: Gathered, today: string, streak: number): string {
  const solvedToday = d.solved.filter(k => dayOf(k) === today).length;
  if (!d.solved.length) return "No dailies solved yet. Today's are ready.";
  if (streak > 0 && !solvedToday) return `Solve one today to keep your ${streak}-day streak.`;
  if (solvedToday) return `${solvedToday} solved today, ${d.solved.length} in all.`;
  return `${d.solved.length} ${plural(d.solved.length, "daily", "dailies")} solved in all.`;
}

/** The chart's gridline spacing and top, in seconds. */
export function scale(times: number[]): { step: number; top: number } {
  const max = Math.max(...times);
  const step = max > 600 ? 300 : max > 240 ? 120 : max > 90 ? 60 : 30;
  return { step, top: Math.ceil((max * 1.08) / step) * step };
}
