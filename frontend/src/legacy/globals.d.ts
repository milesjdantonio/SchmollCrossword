// Types for the parts of the old scripts the React code calls. They are top-level `const`s in classic scripts, so
// they're reachable by name from modules once those scripts have run (never touch them while a module is loading).
// Add only what is used, as it is used.

export type Kind = "easy" | "medium" | "hard" | "challenge";

export interface ScoreRecord {
  seconds?: number;
  points?: number;
  surrendered?: boolean;
  difficulty?: string;
}

export interface SavedSlot {
  solved?: boolean;
  letters?: string[][];
}

declare global {
  const U: {
    view(): string;
    fmtTime(seconds: number): string;
    motion(): "full" | "lite" | "still";
    pick<T>(list: T[]): T;
    icon(name: string, cls?: string): HTMLElement;
    fetchJson<T = unknown>(url: string, opts?: RequestInit): Promise<T>;
    failCard(box: HTMLElement, err: unknown, options?: { retry?: () => void; home?: boolean }): void;
  };
  const Game: {
    scores(): Record<string, ScoreRecord | undefined>;
    archiveRecords(): Record<string, ScoreRecord | undefined>;
    savedSlot(slot: string): SavedSlot | null | undefined;
    playPast(date: string, kind: string, kinds?: string[]): void;
  };
  const Sound: { play(name: string): void };
  const FX: { toast(options: { icon: string; kicker: string; title: string; text: string; ms: number }): void };
}
