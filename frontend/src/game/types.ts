// What the puzzle screen works with.

export type Direction = "across" | "down";
/** A square: [row, column]. */
export type Square = [number, number];

export interface Entry {
  number: number;
  row: number;
  col: number;
  length: number;
  direction: Direction;
  clue: string;
}

/** A puzzle as the server sends it, plus where the page opened it from. */
export interface Puzzle {
  mode: string;
  difficulty: string;
  seed: number;
  size: number;
  /** One string a row; "." is a black square. */
  solution: string[];
  /** The clue number in each square (0: none). */
  numbers: number[][];
  across: Entry[];
  down: Entry[];
  world?: string;
  level?: number;
  special?: string;
  date?: string;
  kinds?: string[];
  week?: string;
  id?: string;
  title?: string;
  by?: string;
}

/** How a finished puzzle is described on its banner (info: what the results screen shows). */
export interface Result {
  kind: "win" | "surrender";
  title: string;
  text: string;
  info?: WinInfo;
}

/** The part of a game that is saved. */
export interface SavedState {
  seed: number;
  print?: number | string | null;
  letters: string[][];
  wrong: boolean[][];
  revealed: boolean[][];
  locked?: boolean[][];
  pencil?: boolean[][];
  seconds: number;
  solved: boolean;
  surrendered: boolean;
  checks?: number;
  squaresChecked: number;
  squaresRevealed: number;
  typos?: number;
  itemsUsed?: number;
  row: number;
  col: number;
  direction: Direction;
  result?: Result | null;
  ticket?: string | null;
  revealWords?: number;
  // saves from before results were kept
  winShown?: boolean;
  winTitle?: string;
  winText?: string;
}

export interface SavedGame {
  puzzle: Puzzle;
  state: SavedState;
  difficulty?: string;
  at?: number;
}

/** A square on the board, with what was last written to it. */
export type CellEl = HTMLDivElement & { _ltr?: HTMLElement; _say?: string; _mark?: HTMLElement | null; _bits?: number; _letter?: string };
export type ClueEl = HTMLLIElement & { _k?: string };

/** Everything about the game being played. Other scripts read and change it through Game.state. */
export interface GameState {
  puzzle: Puzzle | null;
  /** What the player typed ("" is empty). */
  letters: string[][];
  row: number;
  col: number;
  direction: Direction;
  /** The Across / Down entry covering each square. */
  acrossAt: (Entry | null)[][];
  downAt: (Entry | null)[][];
  cells: CellEl[][];
  clueItems: Map<Entry, ClueEl>;
  seconds: number;
  solved: boolean;
  surrendered: boolean;
  wrong: boolean[][];
  revealed: boolean[][];
  locked: boolean[][];
  /** Letters that are only a guess. */
  pencil: boolean[][];
  pencilMode: boolean;
  squaresChecked: number;
  squaresRevealed: number;
  checks: number;
  /** Wrong letters typed, shop items used (campaign stars). */
  typos: number;
  itemsUsed: number;
  /** The win animation is playing. */
  celebrating: boolean;
  result: Result | null;
  /** The server's start ticket, so a leaderboard can trust the time. */
  ticket?: string | null;
  revealWords?: number;
}

/** A square the boss erased or changed: what is there now and what you had. */
export interface Hit {
  kind: "erased" | "changed";
  ch: string;
  was: string;
}

export interface ScoreEntry {
  date: string;
  difficulty: string;
  seconds: number;
  points: number;
  surrendered?: boolean;
  checked?: number;
  revealed?: number;
  mistakes?: number;
  stars?: number;
  attempts?: number;
  ticket?: string;
}

export interface ArchiveRecord {
  seconds: number;
  surrendered?: boolean;
  checked?: number;
  revealed?: number;
  mistakes?: number;
  at?: number;
}

export interface WeeklyRecord extends ArchiveRecord {
  points: number;
  ticket?: string;
}

/** What the campaign says about a level or boss just won. */
export interface CampaignWin {
  world: string;
  si: number;
  level: number;
  boss?: boolean;
  special?: string;
  stars: number;
  priorTries?: number;
  firstClear?: boolean;
  epilogue?: boolean;
  openRift?: boolean;
  next?: { world: string; level: number };
  earned: [string, boolean][];
  coins: number;
  totalCoins: number;
  newAbility?: { icon: string; name: string };
  freeUses?: number;
  mastered?: string;
  heroGifts?: string[];
  newWorld?: { icon: string; name: string };
  pageTaken?: string;
  finished?: boolean;
  secret?: { icon: string; name: string };
}

export interface QuestRow {
  badge?: unknown;
  scope?: string;
  text: string;
  n: number;
  target: number;
  done?: boolean;
  reward?: string;
}

/** Everything about a win: the results screen, quests and achievements read it. */
export interface WinInfo {
  mode: string;
  difficulty: string;
  seconds: number;
  checked: number;
  revealed: number;
  checks: number;
  mistakes: number;
  size: number;
  items: number;
  letters: string;
  squares: number;
  answers: string[];
  practice?: boolean;
  counted?: boolean;
  archive?: boolean;
  custom?: boolean;
  daily?: boolean;
  date?: string;
  week?: string;
  day?: string;
  grace?: boolean;
  left?: string[];
  note?: string;
  breakdown?: {
    total: number; squares: number; base: number; speed: number; check: number; reveal: number;
    boss?: boolean; stars?: number; tries?: number; lostTries?: number;
  };
  points?: number;
  trio?: number;
  scoreKey?: string;
  firstToday?: boolean;
  streak?: number;
  best?: number;
  campaign?: CampaignWin;
  quests?: QuestRow[];
  unlocked?: import("../legacy/globals").Achievement[];
}
