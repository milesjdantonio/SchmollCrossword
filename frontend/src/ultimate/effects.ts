// What each ultimate does to the board while it lasts, and its way out. No drawing here beyond saying which squares
// are marked (marks), so every one can be tested without a screen.
import { completeSquares, type Host, isComplete, key, openSquares, type Square, squareOf, type Word } from "./host";
import type { Kind } from "./list";

export type Happening =
  | { type: "broke"; cells: Square[] }       // a way out took part of it away
  | { type: "took"; cells: Square[] }        // it took letters
  | { type: "gave"; cells: Square[] };       // letters came back

export interface Effect {
  start(): void;
  step(dt: number): void;
  /** You finished a right word. */
  word(word: Word): void;
  /** Typing here is stopped. */
  blocks(r: number, c: number): boolean;
  /** How much faster the boss writes. */
  speed(): number;
  /** Nothing is left of it. */
  over(): boolean;
  /** The squares to mark, by CSS class. */
  marks(): { kind: string; cells: Square[] }[];
  /** The chip under the timer. */
  chip(): string;
  /** How much of it still stands, 0 to 1. */
  left(): number;
}

export interface Setup {
  host: Host;
  /** Words you finished before and during the fight, oldest first. */
  history: Word[];
  random(): number;
  happened(h: Happening): void;
}

const shuffled = <T>(list: T[], random: () => number): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

const base = { step() {}, word() {}, blocks: () => false, speed: () => 1, over: () => false, left: () => 1 };

// ---- The Yeti: ice over half the board ----
function glacier({ host, random, happened }: Setup): Effect {
  const ice: string[] = [];                     // innermost edge first: that's where it breaks
  let whole = 0;
  return {
    ...base,
    start() {
      const n = host.size, half = Math.floor(n / 2);
      // how deep a square is in each half, 0 at its inner edge; -1 outside it
      const sides: ((r: number, c: number) => number)[] = [
        r => (r < half ? half - 1 - r : -1),
        r => (r >= n - half ? r - (n - half) : -1),
        (_, c) => (c < half ? half - 1 - c : -1),
        (_, c) => (c >= n - half ? c - (n - half) : -1),
      ];
      // the half that leaves the most unfinished words wholly free, so there is a way out
      const open = host.words().filter(w => !isComplete(host, w));
      const free = (side: (r: number, c: number) => number) => open.filter(w => w.cells.every(([r, c]) => side(r, c) < 0)).length;
      const side = shuffled(sides, random).sort((a, b) => free(b) - free(a))[0]!;
      const squares = openSquares(host).filter(([r, c]) => side(r, c) >= 0 && !host.locked(r, c));
      squares.sort((a, b) => side(a[0], a[1]) - side(b[0], b[1]));
      ice.push(...squares.map(([r, c]) => key(r, c)));
      whole = ice.length;
    },
    word() {
      const gone = ice.splice(0, Math.ceil(whole / 3));
      if (gone.length) happened({ type: "broke", cells: gone.map(squareOf) });
    },
    blocks: (r, c) => ice.includes(key(r, c)),
    over: () => ice.length === 0,
    left: () => (whole ? ice.length / whole : 0),
    marks: () => [{ kind: "ice", cells: ice.map(squareOf) }],
    chip: () => `🧊 Glacier · ${ice.length} Frozen`,
  };
}

// ---- The Void: your finished words unwrite ----
export const UNWRITE = { first: 3, every: 4 };
function unwritten({ host, history, happened }: Setup): Effect {
  let wait = UNWRITE.first;
  const taken: [number, number, string][][] = [];      // newest last
  const fading = new Set<string>();

  // the newest word that's still whole, with the squares that can be taken from it
  function next(): [number, number, string][] | null {
    const done = host.words().filter(w => isComplete(host, w));
    const age = (w: Word) => history.findIndex(h => h.id === w.id);
    done.sort((a, b) => age(b) - age(a));
    for (const word of done) {
      const others = new Set(done.filter(w => w !== word).flatMap(w => w.cells.map(([r, c]) => key(r, c))));
      const open = word.cells.filter(([r, c]) => !host.locked(r, c));
      const own = open.filter(([r, c]) => !others.has(key(r, c)));
      const cells = own.length ? own : open;
      if (cells.length) return cells.map(([r, c]) => [r, c, host.letters()[r]![c]!]);
    }
    return null;
  }

  return {
    ...base,
    start() {},
    step(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait += UNWRITE.every;
      const word = next();
      if (!word) return;
      taken.push(word);
      host.set(word.map(([r, c]) => [r, c, ""]));
      const cells = word.map(([r, c]) => [r, c] as Square);
      cells.forEach(([r, c]) => fading.add(key(r, c)));
      happened({ type: "took", cells });
    },
    word() {
      wait = UNWRITE.every;                         // the next one is stopped
      const back = taken.pop();
      if (!back) return;
      const empty = back.filter(([r, c]) => !host.letters()[r]![c]);
      host.set(empty);
      back.forEach(([r, c]) => fading.delete(key(r, c)));
      happened({ type: "gave", cells: empty.map(([r, c]) => [r, c] as Square) });
    },
    marks: () => [{ kind: "gone", cells: [...fading].map(squareOf).filter(([r, c]) => !host.letters()[r]![c]) }],
    chip: () => `🌠 Unwritten · Next in ${Math.max(1, Math.ceil(wait))}s`,
  };
}

// ---- The Cursed Angel: seven seals ----
export const SEALS = 7, SEAL_HASTE = 1.25;
function seals({ host, random, happened }: Setup): Effect {
  const sealed = new Set<string>();
  let whole = 0;
  return {
    ...base,
    start() {
      const done = completeSquares(host);
      const free = openSquares(host).filter(([r, c]) => !host.locked(r, c) && !done.has(key(r, c)));
      shuffled(free, random).slice(0, SEALS).forEach(([r, c]) => sealed.add(key(r, c)));
      whole = sealed.size;
    },
    word(word) {
      const broke = word.cells.filter(([r, c]) => sealed.delete(key(r, c)));
      if (broke.length) happened({ type: "broke", cells: broke });
    },
    speed: () => (sealed.size ? SEAL_HASTE : 1),
    over: () => sealed.size === 0,
    left: () => (whole ? sealed.size / whole : 0),
    marks: () => [{ kind: "seal", cells: [...sealed].map(squareOf) }],
    chip: () => `🌟 Seals ×${sealed.size}`,
  };
}

export const EFFECTS: Partial<Record<Kind, (setup: Setup) => Effect>> = { glacier, unwritten, seals };
