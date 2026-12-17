// The shapes of the pieces How to Play's demos are drawn with (built in howto.ts, makeRun).

export type Dir = "across" | "down";
export type Square = [number, number];

export interface Entry {
  num: number;
  dir: Dir;
  cells: Square[];
  answer: string;
}

export type Clues = Record<Dir, Record<number, string>>;

/** One playing of a chapter, on its own clock: pausing stops it where it is, killing it fails its waits. */
export interface Run {
  t: number;
  dead: boolean;
  waits: { at: number; ok(value?: unknown): void; no(reason: unknown): void }[];
  tweens: { t0: number; d: number; fn(k: number): void; ease(k: number): number; ok(value?: unknown): void; no(reason: unknown): void }[];
  frames: ((dt: number) => void)[];
  step(dt: number): void;
  kill(): void;
  len: number;
  done?: boolean;
  doneAt?: number;
}

export interface Point { x: number; y: number }

export interface Pointer extends Readonly<Point> {
  show(x?: number, y?: number): Pointer;
  hide(): void;
  to(target: Element | Point, ms?: number): Promise<unknown>;
  click(target?: Element | Point): Promise<void>;
}

export interface AddOptions {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  text?: string;
  html?: string;
  tag?: string;
  attrs?: object;
  style?: Record<string, string>;
}

export interface BoardOptions {
  x?: number;
  y?: number;
  cell?: number;
  grid?: string[];
  parent?: HTMLElement;
  nums?: boolean;
  cls?: string;
}

export interface Board {
  el: HTMLElement;
  cells: HTMLElement[][];
  entries: Entry[];
  letters: string[][];
  sel: { r: number; c: number; e: Entry } | null;
  onSelect: ((e: Entry | null) => void) | null;
  onType?: () => void;
  entry(dir: Dir, num: number): Entry;
  at(r: number, c: number, dir: Dir): Entry | undefined;
  cell(r: number, c: number): HTMLElement;
  center(r: number, c: number): Point & { w: number; h: number };
  select(r: number, c: number, dir?: Dir): void;
  unselect(): void;
  type(r: number, c: number, ch: string): void;
  fill(list: Entry[]): void;
  typeWord(e: Entry, options?: { ms?: number; keys?: boolean; from?: number; wrong?: Record<number, string> | null }): Promise<boolean>;
  wave(e: Entry): void;
  mark(r: number, c: number, cls: string, on?: boolean): void;
  full(): boolean;
  solve(): Promise<void>;
  pct(): number;
}

export interface Race {
  el: HTMLElement;
  me: number;
  boss: number;
  set(me?: number, boss?: number): void;
  to(me: number, boss: number, ms?: number): Promise<unknown>;
}

export interface WarnBox {
  el: HTMLElement;
  show(title: string, text?: string, tone?: string): void;
  windup(name: string, text: string, ms: number): Promise<boolean>;
  /** Set by a wind-up while it counts down. */
  cancel(): void;
  hide(): void;
}

export interface AbilityCard extends HTMLElement {
  _uses: number;
  _i: number;
}

export interface AbilityBar {
  el: HTMLElement;
  cards: AbilityCard[];
  use(i: number): Promise<void>;
  refill(): void;
}

export interface BossBoard {
  el: HTMLElement;
  open: HTMLElement[];
  set(k: number): void;
  knock(m: number): void;
}

type Box = { x: number; y: number; w?: number };

export interface Stage {
  world: HTMLElement;
  run: Run;
  wait(ms: number): Promise<unknown>;
  tween(ms: number, fn: (k: number) => void, ease?: (k: number) => number): Promise<unknown>;
  later(ms: number, fn: () => void): void;
  every(fn: (dt: number) => void): void;
  add(cls: string, options?: AddOptions, parent?: Element): HTMLElement;
  pos(el: Element): Point & { w: number; h: number };
  pop(el: Element, cls?: string): void;
  sub(text: string): void;
  subSide(on: boolean): void;
  key(label: string): Promise<unknown>;
  float(text: string, x: number, y: number, tone?: string): void;
  burst(x: number, y: number, color?: string, n?: number): void;
  banner(text: string, tone?: string, ms?: number): Promise<void>;
  cursor: Pointer;
  finger: Pointer;
  board(options?: BoardOptions): Board;
  clueBar(board: Board, options: Box & { clues?: Clues }): HTMLElement;
  clueList(board: Board, options: Box & { clues?: Clues }): { el: HTMLElement; li(dir: Dir, num: number): HTMLElement };
  face(world: string, size: number, mood?: string, parent?: Element, options?: { x?: number; y?: number }): HTMLElement;
  bossArt(boss: string, cls?: string, parent?: Element, options?: AddOptions): HTMLElement;
  race(options?: { x?: number; y?: number; w?: number }): Race;
  warn(options?: { x?: number; y?: number; w?: number }): WarnBox;
  abilityBar(list: { icon: string; name: string }[], options: Box): AbilityBar;
  fly(text: string, from: Point, to: Point, ms?: number): Promise<void>;
  bossBoard(parent: Element, options?: { n?: number; cell?: number }): BossBoard;
}

export interface Chapter {
  group?: string;
  title: string;
  len?: number;
  text: string;
  when?: () => boolean;
  demo(s: Stage): Promise<unknown>;
}
