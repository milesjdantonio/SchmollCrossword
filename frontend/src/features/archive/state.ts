// The Daily Archive's rules: which days there are and how each puzzle on them went. No React here.
import { formatDate } from "../../core/dates";
import type { Kind, SavedSlot, ScoreRecord } from "../../legacy/globals";

export const KINDS: readonly Kind[] = ["easy", "medium", "hard", "challenge"];
export const SIZE: Record<Kind, string> = { easy: "5×5", medium: "5×5", hard: "5×5", challenge: "6×6 to 9×9" };

export interface Day {
  date: string;
  kinds: Kind[];
}

export interface Records {
  score(key: string): ScoreRecord | undefined;
  practice(key: string): ScoreRecord | undefined;
  saved(slot: string): SavedSlot | null | undefined;
  time(seconds: number): string;
}

export interface PuzzleState {
  kind: "day" | "practice" | "started" | "revealed" | "new";
  text: string;
  done: boolean;
}

/** Solved on the day, solved here, started, revealed, or nothing yet. */
export function stateOf(date: string, kind: Kind, records: Records): PuzzleState {
  const key = date.replace(/-/g, "") + "-" + kind;
  const own = records.score(key);
  const practice = records.practice(key);
  if (own && !own.surrendered) return { kind: "day", text: `On the Day · ${records.time(own.seconds || 0)}`, done: true };
  if (practice && !practice.surrendered) return { kind: "practice", text: `Solved · ${records.time(practice.seconds || 0)}`, done: true };
  const saved = records.saved(`archive-${date}-${kind}`);
  if (saved && !saved.solved && saved.letters?.some(row => row.some(Boolean))) return { kind: "started", text: "Continue", done: false };
  if (own || practice) return { kind: "revealed", text: "Revealed · Play Again", done: false };
  return { kind: "new", text: "Play", done: false };
}

/** The newest day (they come newest first) with something left to solve, or simply the newest. */
export function firstUnfinished(days: Day[], records: Records): string {
  const day = days.find(d => d.kinds.some(k => !stateOf(d.date, k, records).done));
  return (day ?? days[0]!).date;
}

export const monthsWithDays = (days: Day[]): string[] => [...new Set(days.map(d => d.date.slice(0, 7)))].sort();

export function addDays(date: string, by: number): string {
  const at = new Date(date + "T12:00");
  at.setDate(at.getDate() + by);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
}

export const longDay = (date: string): string =>
  formatDate(new Date(date + "T12:00"), { weekday: "long", month: "long", day: "numeric" });
