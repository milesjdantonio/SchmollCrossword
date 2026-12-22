// What the newer ultimates' rules share: the board as something to damage, squares that stay marked and then fade,
// things the player can click, and a clock of things still to happen. No drawing here.
import type { Effect, Setup } from "./effects";
import { completeSquares, key, type Square, squareOf, type Word } from "./host";

/** Something on screen the player can click: `hp` clicks left of `max`, and only while `on`. */
export interface Target { id: string; hp: number; max: number; on: boolean }
/** What an effect hands its view each frame. */
export interface Show { t: number; size: number; targets: Target[] }

export interface Spec {
  seconds: number;
  say: string;
  why: string;
  chip(t: number): string;
  /** A finished word. */
  word(word: Word): void;
  /** Runs before the due events each step. */
  step?(dt: number): void;
  speed?: number;
}

export const FADE = 3;
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export function field({ host, happened, random, strength, gentle }: Setup) {
  const size = host.size;
  let t = 0;
  const marked = new Map<string, { kind: string; until: number; block: boolean }>();
  const targets = new Map<string, Target & { done(): void; miss?(): void }>();
  let queue: { at: number; run(): void }[] = [];
  const kinds = new Set<string>();

  const open = (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size && host.solution()[r]![c] !== ".";
  /** A letter that can be taken. */
  const loose = (r: number, c: number) => open(r, c) && !!host.letters()[r]![c] && !host.locked(r, c);
  const all = () => { const out: Square[] = []; for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (open(r, c)) out.push([r, c]); return out; };
  const letters = () => all().filter(([r, c]) => loose(r, c));
  /** Loose letters that aren't part of a finished word, when there are any. */
  const prey = () => { const done = completeSquares(host); const free = letters().filter(([r, c]) => !done.has(key(r, c))); return free.length ? free : letters(); };
  const row = (r: number) => all().filter(([a]) => a === r);
  const column = (c: number) => all().filter(([, b]) => b === c);
  const block = (r0: number, c0: number, h: number, w: number) => all().filter(([r, c]) => r >= r0 && r < r0 + h && c >= c0 && c < c0 + w);
  const around = (r: number, c: number, rad: number) => all().filter(([a, b]) => Math.max(Math.abs(a - r), Math.abs(b - c)) <= rad);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  /** The top left of the h by w window that holds the most loose letters. */
  function heaviest(h: number, w: number): Square {
    let best = { n: -1, r: 0, c: 0 };
    for (let r = 0; r <= size - h; r++) for (let c = 0; c <= size - w; c++) {
      const n = block(r, c, h, w).filter(([a, b]) => loose(a, b)).length + random() * 0.8;
      if (n > best.n) best = { n, r, c };
    }
    return [best.r, best.c];
  }

  /** Marks squares for a while; a blocked square can't be typed on. */
  function mark(cells: Square[], kind: string, stay: number, blocks = true, end = Infinity) {
    kinds.add(kind);
    for (const [r, c] of cells) {
      if (!open(r, c) || host.locked(r, c)) continue;
      marked.set(key(r, c), { kind, until: Math.min(t + stay, end), block: blocks });
    }
  }
  function unmark(cells: Square[]) { for (const [r, c] of cells) marked.delete(key(r, c)); }
  /** Takes the letters on these squares (never locked ones). */
  function take(cells: Square[]) {
    const gone = cells.filter(([r, c]) => loose(r, c));
    if (!gone.length) return 0;
    host.set(gone.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: gone });
    return gone.length;
  }

  /** Something that can be clicked from now until it's turned off. */
  function target(id: string, hp: number, done: () => void) { targets.set(id, { id, hp, max: hp, on: true, done }); }
  function off(id: string) { const x = targets.get(id); if (x) x.on = false; }
  function click(id: string) {
    const x = targets.get(id);
    if (!x || !x.on) return;
    if (--x.hp > 0) return;
    x.on = false;
    happened({ type: "broke", cells: [] });
    x.done();
  }

  const later = (at: number, run: () => void) => { queue.push({ at, run }); queue.sort((a, b) => a.at - b.at); };
  function advance(dt: number) {
    t += dt;
    while (queue.length && queue[0]!.at <= t + 1e-9) queue.shift()!.run();
  }

  /** The effect itself: the clock, the marks, the clicks. Extra fields are what it shows. */
  function effect(spec: Spec, show: () => object, extra: Partial<Effect> = {}): Effect {
    const end = spec.seconds - 0.1;
    return {
      lasts: spec.seconds,
      why: spec.why,
      start() { host.say(spec.say); },
      step(dt) { spec.step?.(dt); advance(dt); },
      word(word) { spec.word(word); },
      click,
      blocks: (r, c) => { const m = marked.get(key(r, c)); return !!m && m.block && Math.min(m.until, end) > t; },
      speed: () => spec.speed ?? 1.12,
      over: () => false,
      left: () => clamp(1 - t / spec.seconds),
      marks: () => {
        const out: { kind: string; cells: Square[] }[] = [];
        for (const kind of kinds) {
          const live = [...marked].filter(([, m]) => m.kind === kind && Math.min(m.until, end) > t);
          out.push({ kind, cells: live.filter(([, m]) => Math.min(m.until, end) - t > FADE).map(([k]) => squareOf(k)) });
          out.push({ kind: kind + "-out", cells: live.filter(([, m]) => Math.min(m.until, end) - t <= FADE).map(([k]) => squareOf(k)) });
        }
        return out;
      },
      chip: () => spec.chip(t),
      show: () => ({ t, size, targets: [...targets.values()], ...show() }) as Show,
      ...extra,
    };
  }

  return {
    host, size, random, strength, open, loose, all, letters, prey, row, column, block, around, pick, heaviest,
    mark, unmark, take, target, off, click, later, effect,
    target_: (id: string) => targets.get(id),
    get t() { return t; },
    /** A full-strength boss on a 9 by 9 board: blows are sized for small boards, so these hit wider there. */
    big: size >= 8 && strength > 0.85,
    /** Stronger bosses do more of each thing. */
    many: (full: number) => (strength > 0.85 ? full : Math.max(1, Math.ceil(full * (gentle ? 0.5 : 0.65)))),
  };
}
export type Field = ReturnType<typeof field>;
