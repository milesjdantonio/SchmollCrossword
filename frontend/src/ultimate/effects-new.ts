// The rules of the newer ultimates: what each does to the board and how each is fought. No drawing here.
import type { Effect, Setup } from "./effects";
import { clamp, field, type Show } from "./field";
import { isComplete, type Square } from "./host";

// ---- The Lava Beast: the Obsidian Titan. A giant of black rock behind the board, each limb with its own blow. A limb
// stopped twice breaks off for good; last it breathes magma down the middle ----
export const TITAN = {
  seconds: 29, warn: 2.2, hits: 3,
  /** When each blow lands; they go round the right hand, the left claws and the tail. */
  blows: [4.8, 7.2, 9.6, 12, 14.4, 16.8, 19.2, 21.4],
  breath: 22.2, fire: 25.4, jaws: 5, pour: 0.12,
};
export type Limb = "right" | "left" | "tail";
const LIMBS: Limb[] = ["right", "left", "tail"];
export interface Blow { limb: Limb; from: number; at: number; cells: Square[]; stopped: boolean }
export interface TitanShow extends Show {
  blows: Blow[];
  /** When each limb broke off. */
  broken: Partial<Record<Limb, number>>;
  /** The columns the breath will pour down, narrowed once its jaws are choked. */
  breath: { col: number; width: number; choked: number };
}
export function titan(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = TITAN.seconds - 0.1;
  const blows: Blow[] = [], broken: TitanShow["broken"] = {};
  const stops: Record<Limb, number> = { right: 0, left: 0, tail: 0 };
  const width = f.big ? 3 : 2, breath = { col: Math.floor((size - width) / 2), width, choked: 0 };

  const sample = (cells: Square[], n: number) => {
    const pool = cells.filter(([r, c]) => f.loose(r, c)), out: Square[] = [];
    while (pool.length && out.length < n) out.push(...pool.splice(Math.floor(f.random() * pool.length), 1));
    return out;
  };
  /** The squares a blow is about to hit. */
  function aim(limb: Limb): Square[] {
    if (limb === "right") {
      const side = f.big ? 3 : 2, [r, c] = f.heaviest(side, side);
      return f.block(r, c, side, side);
    }
    if (limb === "left") {
      let best = 0, most = -1;
      for (let r = 0; r < size; r++) { const n = f.row(r).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.8; if (n > most) { most = n; best = r; } }
      return f.row(best);
    }
    // the tail's crack runs from the bottom left corner to the far side, climbing as it goes
    const out: Square[] = [];
    let r = size - 1;
    for (let c = 0; c < size; c++) {
      if (f.open(r, c)) out.push([r, c]);
      if (r > 0 && f.random() < 0.65) { r--; if (f.open(r, c)) out.push([r, c]); }
    }
    return out;
  }

  TITAN.blows.slice(0, f.many(TITAN.blows.length)).forEach((at, i) => {
    const limb = LIMBS[i % 3]!;
    let blow: Blow | null = null;
    f.later(at - TITAN.warn, () => {
      if (broken[limb] !== undefined) return;
      const b: Blow = (blow = { limb, from: at - TITAN.warn, at, cells: aim(limb), stopped: false });
      blows.push(b);
      f.target(limb, TITAN.hits, () => {
        b.stopped = true;
        if (++stops[limb] >= 2) broken[limb] = f.t;
      });
    });
    f.later(at, () => {
      if (!blow) return;
      f.off(limb);
      // stopped, it still comes apart over a few squares
      const cells = blow.stopped ? sample(blow.cells, f.big ? 3 : 1) : blow.cells;
      f.take(cells);
      if (blow.stopped) return;
      if (limb === "right") f.mark(cells, "pit", 6, true, end);
      else if (limb === "left") f.mark(cells, "claw", 6, false, end);
      else f.mark(cells, "crack", 8, true, end);
    });
  });

  f.later(TITAN.breath, () => f.target("jaws", TITAN.jaws, () => { breath.choked = f.t; breath.col += Math.floor((breath.width - 1) / 2); breath.width = 1; }));
  f.later(TITAN.fire, () => {
    f.off("jaws");
    for (let r = 0; r < size; r++) f.later(TITAN.fire + r * TITAN.pour, () => {
      const cells = f.row(r).filter(([, c]) => c >= breath.col && c < breath.col + breath.width);
      f.take(cells);
      f.mark(cells, "crack", 99, true, end);
    });
  });

  return f.effect({
    seconds: TITAN.seconds, say: "The mountain stands up.", why: "The rock there is still molten.",
    // (it only asks for what's there to click: with its limbs gone there's nothing until the breath)
    chip: t => "\u23F3 " + (t < TITAN.blows[0]! - TITAN.warn ? "The Titan Rises" : t >= TITAN.fire ? "The Titan Sinks" : f.target_("jaws")?.on ? "Choke Its Jaws" : LIMBS.some(x => f.target_(x)?.on) ? "Crack The Glowing Joint" : "The Titan Looms"),
    // a finished word cracks whatever is glowing
    word() { const id = [...LIMBS, "jaws"].find(x => f.target_(x)?.on); if (id) f.click(id); },
  }, () => ({ blows, broken, breath }));
}

// ---- The Giant Squirrel: Nut Meteor Shower. Catapults sling nuts that burst over blocks of squares; the last is huge ----
export const NUTS = { seconds: 26, first: 4, gap: 1.85, fly: 2.3, count: 8, giant: 19.6, land: 23.6 };
export interface NutShow extends Show {
  nuts: { id: string; kind: number; side: 0 | 1; r: number; c: number; from: number; land: number; cracked: boolean; giant: boolean }[];
}
export function nutstorm(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = NUTS.seconds - 0.1;
  const nuts: NutShow["nuts"] = [];
  function sling(id: string, from: number, land: number, giant: boolean) {
    f.later(from, () => {
      // an ordinary nut bursts over 3 by 3; the giant walnut over 5 by 5
      const span = giant ? Math.min(5, size) : Math.min(3, size), [r0, c0] = f.heaviest(span, span);
      const nut = { id, kind: nuts.length % 3, side: (nuts.length % 2) as 0 | 1, r: r0, c: c0, from, land, cracked: false, giant };
      nuts.push(nut);
      f.target(id, giant ? 5 : 1, () => { nut.cracked = true; });
      f.later(land, () => {
        f.off(id);
        const inner = Math.min(3, size), off = Math.floor((span - inner) / 2);
        // knocked apart in the air, only a shell fragment comes down; the giant cracks down to a smaller nut
        const hit = !nut.cracked ? f.block(r0, c0, span, span) : giant ? f.block(r0 + off, c0 + off, inner, inner) : [[r0 + 1, c0 + 1] as Square];
        f.take(hit);
        f.mark(hit, "shell", 6, true, end);
      });
    });
  }
  for (let i = 0; i < f.many(NUTS.count); i++) sling("n" + i, NUTS.first + i * NUTS.gap, NUTS.first + i * NUTS.gap + NUTS.fly, false);
  sling("giant", NUTS.giant, NUTS.land, true);

  return f.effect({
    seconds: NUTS.seconds, say: "Load the catapults!", why: "That square is full of shell.",
    chip: t => (t < NUTS.first ? "\u{1F43F}\uFE0F The Catapults Creak" : t < NUTS.giant ? "\u{1F43F}\uFE0F Knock the Nuts Down" : t < NUTS.land ? "\u{1F43F}\uFE0F Crack the Giant Walnut" : "\u{1F43F}\uFE0F The Smoke Clears"),
    // a finished word knocks apart the nut that's about to land (the giant takes one crack)
    word() {
      const nut = nuts.find(n => !n.cracked && f.t < n.land);
      if (!nut) return;
      f.click(nut.id);
      if (!nut.giant) nut.cracked = true;
    },
  }, () => ({ nuts }));
}

// ---- The Sphinx: the Sand Tomb. Carved walls grind in from both sides, scarabs boil out of a pit, and at last the walls
// rush to meet. The tablet shows an order of hieroglyphs, then
// sand covers it: each push is held by pressing the keys in that order from memory ----
export const TOMB = {
  seconds: 29,
  /** When each wall push lands (left, right, left...), and how long before it the tablet lights. */
  pushes: [6.4, 9.6, 12.8, 16, 19.2], warn: 3,
  scarabs: [7.8, 14.2], crawl: 2.8,
  /** The finale: the tablet lights, then the walls meet. */
  seal: 20.8, close: 25.4,
  glyphs: 6,
  /** How many keys each push asks for, and the finale. */
  keys: [3, 3, 4, 4, 4], last: 5,
  /** How long the tablet shows its order before sand covers it, and again after a wrong key. */
  look: 1.3, again: 0.7,
  /** The share of its next column that a held wall still crumbles. */
  crumble: 1 / 3,
  /** The letters each held push shakes loose further in, where the finale doesn't reach, on a big board (one on a small board). */
  jolt: [2, 2, 3, 3, 3],
};
export interface TombShow extends Show {
  /** How many columns each wall covers, left then right. */
  depth: [number, number];
  pushes: { side: 0 | 1; from: number; at: number; stopped: boolean; final: boolean; shaken?: Square[] }[];
  /** The keys on offer and the order asked for; `done` of them pressed. Empty when no tablet is lit. */
  tablet: { keys: number[]; order: number[]; done: number; from: number; until: number; wrong: number; seen: number };
  scarabs: { id: string; r: number; c: number; from: number; land: number; squashed: boolean }[];
  /** The key to press next, if a tablet is lit. */
  want: string;
}
export function tomb(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = TOMB.seconds - 0.1;
  const depth: [number, number] = [0, 0];
  const pushes: TombShow["pushes"] = [], scarabs: TombShow["scarabs"] = [];
  const tablet: TombShow["tablet"] = { keys: [], order: [], done: 0, from: 0, until: 0, wrong: -9, seen: 0 };
  let now: TombShow["pushes"][number] | null = null;

  const shuffled = () => { const all = [...Array(TOMB.glyphs).keys()]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(f.random() * (i + 1)); [all[i], all[j]] = [all[j]!, all[i]!]; } return all; };
  function light(push: TombShow["pushes"][number]) {
    now = push;
    tablet.keys = shuffled().slice(0, push.final ? TOMB.last : TOMB.keys[TOMB.pushes.indexOf(push.at)] ?? 3);
    // never simply left to right
    tablet.order = [...tablet.keys];
    while (tablet.order.join() === tablet.keys.join()) tablet.order = [...tablet.keys].sort(() => f.random() - 0.5);
    tablet.done = 0; tablet.from = f.t; tablet.until = push.at; tablet.seen = f.t + TOMB.look;
    tablet.keys.forEach((_, i) => f.target("key:" + i, 1, () => {}));
  }
  function dark() {
    tablet.keys.forEach((_, i) => f.off("key:" + i));
    tablet.keys = []; tablet.order = []; tablet.done = 0;
    now = null;
  }
  function press(i: number) {
    if (!now || !f.target_("key:" + i)?.on) return;
    if (tablet.keys[i] !== tablet.order[tablet.done]) { tablet.done = 0; tablet.wrong = f.t; tablet.seen = Math.max(tablet.seen, f.t + TOMB.again); return; }
    setup.happened({ type: "broke", cells: [] });
    if (++tablet.done < tablet.order.length) return;
    now.stopped = true;
    dark();
  }

  const column = (side: 0 | 1, n: number) => f.column(side ? size - 1 - n : n);
  /** The wall on this side takes its next column. */
  function advance(side: 0 | 1) {
    if (depth[0] + depth[1] >= size) return;
    const cells = column(side, depth[side]);
    depth[side]++;
    f.take(cells);
    f.mark(cells, "stone", 99, true, end);
  }

  TOMB.pushes.slice(0, f.many(TOMB.pushes.length)).forEach((at, i) => {
    const push: TombShow["pushes"][number] = { side: (i % 2) as 0 | 1, from: at - TOMB.warn, at, stopped: false, final: false };
    f.later(push.from, () => { pushes.push(push); light(push); });
    f.later(at, () => {
      dark();
      if (!push.stopped) return advance(push.side);
      // held, but the wall's next column still crumbles, and the jolt shakes letters loose further in
      const front = column(push.side, depth[push.side]).filter(([r, c]) => f.loose(r, c)), shaken: Square[] = [];
      for (let n = Math.ceil(front.length * TOMB.crumble); n > 0 && front.length; n--) shaken.push(...front.splice(Math.floor(f.random() * front.length), 1));
      const want = shaken.length + (f.big ? TOMB.jolt[i] ?? 3 : 1);
      for (let n = depth[push.side] + 1; n < size && shaken.length < want; n++) {
        const pool = column(push.side, n).filter(([r, c]) => f.loose(r, c));
        while (pool.length && shaken.length < want) shaken.push(...pool.splice(Math.floor(f.random() * pool.length), 1));
      }
      f.take(shaken);
      push.shaken = shaken;
    });
  });

  TOMB.scarabs.slice(0, f.many(TOMB.scarabs.length)).forEach((from, wave) => f.later(from, () => {
    const pool = [...f.prey()];
    for (let n = 0; n < 3; n++) {
      const at = pool.splice(Math.floor(f.random() * pool.length), 1)[0];
      if (!at) break;
      const bug = { id: "s" + wave + n, r: at[0], c: at[1], from: from + n * 0.3, land: from + TOMB.crawl + n * 0.3, squashed: false };
      scarabs.push(bug);
      f.target(bug.id, 1, () => { bug.squashed = true; });
      f.later(bug.land, () => { f.off(bug.id); if (!bug.squashed) f.take([at]); });
    }
  }));

  const last = { side: 0 as 0 | 1, from: TOMB.seal, at: TOMB.close, stopped: false, final: true };
  f.later(last.from, () => { pushes.push(last); light(last); });
  f.later(last.at, () => {
    dark();
    // jammed, each wall gets one more column (only one of them on a small board); otherwise they meet in the middle
    if (last.stopped) { advance(0); if (size >= 7) advance(1); return; }
    for (let n = 0; n < size; n++) f.later(last.at + n * 0.07, () => advance((n % 2) as 0 | 1));
  });

  const click = (id: string) => (id.startsWith("key:") ? press(Number(id.slice(4))) : f.click(id));
  return f.effect({
    seconds: TOMB.seconds, say: "Be buried with the kings.", why: "That square is under stone.",
    chip: t => "\u23F3 " + (t < TOMB.pushes[0]! - TOMB.warn ? "The Doors Grind Shut" : now?.final ? "Jam The Walls" : now ? (t < tablet.seen ? "Learn The Order" : "Press It From Memory") : t >= TOMB.close ? "The Stone Retreats" : scarabs.some(x => f.target_(x.id)?.on) ? "Squash The Scarabs" : "The Walls Wait"),
    // a finished word presses the next key, or squashes a scarab
    word() {
      if (now) return press(tablet.keys.indexOf(tablet.order[tablet.done]!));
      const bug = scarabs.find(x => f.target_(x.id)?.on);
      if (bug) f.click(bug.id);
    },
  }, () => ({ depth, pushes, tablet, scarabs, want: now ? String(tablet.keys.indexOf(tablet.order[tablet.done]!)) : "" }), { click });
}

// ---- Mega Unit X: Factory Overload. Presses stamp blocks, the rows ride a belt, welders burn, then the great press ----
export const FACTORY = {
  seconds: 28,
  presses: [5.4, 8.2, 11, 13.8, 16.6, 19.4], warn: 1.9,
  welds: [7, 11.8, 15.4, 18.2], spark: 1.6,
  belt: { from: 8, to: 16, every: 2 },
  great: 24.4, lower: 3.4,
};
export interface FactoryShow extends Show {
  presses: { id: string; r: number; c: number; from: number; land: number; cut: boolean }[];
  welds: { id: string; r: number; c: number; side: 0 | 1; from: number; burn: number; stopped: boolean }[];
  great: { from: number; land: number; halted: boolean; row: number };
}
export function factory(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = FACTORY.seconds - 0.1;
  const presses: FactoryShow["presses"] = [], welds: FactoryShow["welds"] = [];
  const great = { from: FACTORY.great - FACTORY.lower, land: FACTORY.great, halted: false, row: Math.floor(size / 2) };
  // how far the belt has carried each row, and which square is under a place on screen
  const carried = () => {
    const { from, to, every } = FACTORY.belt;
    const steps = f.t < from || f.t > to ? 0 : Math.floor((f.t - from) / every) + 1;
    return [...Array(size).keys()].map(r => (steps * (r % 2 ? 1 : size - 1)) % size);
  };
  const under = (cells: [number, number][]) => { const by = carried(); return cells.map(([r, d]) => [r, (d - by[r]! + size) % size] as Square); };
  const window = (r0: number, c0: number, n: number) => [...Array(n * n).keys()].map(i => [r0 + Math.floor(i / n), c0 + (i % n)] as [number, number]);
  /** The place on screen with the most letters under it. */
  function busiest(n: number): [number, number] {
    let best = { v: -1, r: 0, c: 0 };
    for (let r = 0; r <= size - n; r++) for (let c = 0; c <= size - n; c++) {
      const v = under(window(r, c, n)).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.8;
      if (v > best.v) best = { v, r, c };
    }
    return [best.r, best.c];
  }
  FACTORY.presses.slice(0, f.many(FACTORY.presses.length)).forEach((land, i) => f.later(land - FACTORY.warn, () => {
    const span = Math.min(3, size), [r, c] = busiest(span);
    const press = { id: "p" + i, r, c, from: land - FACTORY.warn, land, cut: false };
    presses.push(press);
    f.target(press.id, 2, () => { press.cut = true; });
    f.later(land, () => {
      f.off(press.id);
      // with its cable cut it only drops, and dents the middle
      const hit = under(press.cut ? (f.big ? [[r + 1, c], [r + 1, c + 1], [r + 1, c + 2]] : [[r + 1, c + 1]]) : window(r, c, span));
      f.take(hit);
      f.mark(hit, "dent", 6, true, end);
    });
  }));
  FACTORY.welds.slice(0, f.many(FACTORY.welds.length)).forEach((from, i) => f.later(from, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    // where that letter is on screen just now
    const by = carried(), seen: [number, number] = [at[0], (at[1] + by[at[0]]!) % size];
    const weld = { id: "w" + i, r: seen[0], c: seen[1], side: (i % 2) as 0 | 1, from, burn: from + FACTORY.spark, stopped: false };
    welds.push(weld);
    f.target(weld.id, 1, () => { weld.stopped = true; });
    f.later(weld.burn, () => { f.off(weld.id); if (!weld.stopped) { const hit = under([seen]); f.take(hit); f.mark(hit, "weld", 7, true, end); } });
  }));
  f.later(great.from, () => {
    f.target("breaker", 3, () => { great.halted = true; });
    const count = (r: number) => f.row(r).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.5;
    great.row = [...Array(size).keys()].map(r => ({ r, v: count(r) })).sort((a, b) => b.v - a.v)[0]!.r;
  });
  f.later(great.land, () => {
    f.off("breaker");
    const under2 = great.row === size - 1 ? great.row - 1 : great.row + 1;
    const hit = great.halted ? [...f.row(great.row), ...(f.big ? f.row(under2) : [])] : f.all();
    f.take(hit);
    f.mark(hit, "dent", 6, true, end);
  });

  const effect = f.effect({
    seconds: FACTORY.seconds, say: "OVERLOAD PROTOCOL.", why: "That square is crushed.",
    chip: t => (t < 3.5 ? "\u2699\uFE0F Alarms" : t < great.from ? "\u2699\uFE0F Cut the Cables" : t < great.land ? "\u2699\uFE0F Throw the Breaker" : "\u2699\uFE0F Powering Down"),
    // a finished word cuts the cable of the press that's coming
    word() { const p = presses.find(x => !x.cut && f.t < x.land); if (p) { p.cut = true; f.off(p.id); } },
  }, () => ({ presses, welds, great }));
  // the rows ride the belt for a while
  effect.shifts = carried;
  return effect;
}

// ---- The Phantom Librarian: the Last Chapter. Ink pours down the rows, ghost hands file your words, and a book closes ----
export const CHAPTER = {
  seconds: 29,
  rows: [6, 9.2, 12.4, 15.6], write: 2.6,
  hands: [7.5, 11.8, 16.2, 19], reach: 2.2,
  book: 20.6, close: 25.4,
};
export interface ChapterShow extends Show {
  rows: { id: string; r: number; from: number; pour: number; crossed: boolean }[];
  hands: { id: string; r: number; c: number; side: 0 | 1; from: number; grab: number; slapped: boolean; took: Square[] }[];
  book: { from: number; close: number; held: boolean; column: number };
}
export function chapter(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = CHAPTER.seconds - 0.1;
  const rows: ChapterShow["rows"] = [], hands: ChapterShow["hands"] = [];
  const book = { from: CHAPTER.book, close: CHAPTER.close, held: false, column: Math.floor(size / 2) };
  CHAPTER.rows.slice(0, Math.min(size, f.many(CHAPTER.rows.length))).forEach((pour, i) => f.later(pour - CHAPTER.write, () => {
    const row = { id: "q" + i, r: i, from: pour - CHAPTER.write, pour, crossed: false };
    rows.push(row);
    f.target(row.id, 2, () => { row.crossed = true; });
    f.later(pour, () => {
      f.off(row.id);
      // the quill crosses the line out, but one blot still lands
      const cells = f.row(row.r).filter(([r, c]) => f.loose(r, c));
      const hit = row.crossed ? cells.slice(0, f.big ? 3 : 1) : f.row(row.r);
      f.take(hit);
      f.mark(hit, "ink", 6, true, end);
    });
  }));
  CHAPTER.hands.slice(0, f.many(CHAPTER.hands.length)).forEach((from, i) => f.later(from, () => {
    const words = f.host.words().filter(w => w.cells.every(([r, c]) => f.loose(r, c)) && isComplete(f.host, w));
    const word = f.pick(words), spare = f.pick(f.prey());
    const took: Square[] = word ? word.cells.map(([r, c]) => [r, c] as Square) : spare ? [spare] : [];
    if (!took.length) return;
    const at = took[Math.floor(took.length / 2)]!;
    const hand = { id: "g" + i, r: at[0], c: at[1], side: (i % 2) as 0 | 1, from, grab: from + CHAPTER.reach, slapped: false, took };
    hands.push(hand);
    f.target(hand.id, 2, () => { hand.slapped = true; });
    f.later(hand.grab, () => {
      f.off(hand.id);
      if (hand.slapped) return;
      const n = f.take(hand.took);
      if (n && word) f.host.bossGain(Math.ceil(n / 2));
    });
  }));
  f.later(book.from, () => {
    const count = (c: number) => f.column(c).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.5;
    book.column = [...Array(size).keys()].map(c => ({ c, v: count(c) })).sort((a, b) => b.v - a.v)[0]!.c;
    f.target("ribbon", 3, () => { book.held = true; });
  });
  f.later(book.close, () => {
    f.off("ribbon");
    const hit = book.held ? f.column(book.column) : f.all();
    f.take(hit);
    f.mark(hit, "ink", 6, true, end);
  });

  return f.effect({
    seconds: CHAPTER.seconds, say: "Every word is overdue.", why: "The ink hasn't dried.",
    chip: t => (t < 3.4 ? "\u{1F4DA} The Books Rattle" : t < book.from ? "\u{1F4DA} Catch The Quill" : t < book.close ? "\u{1F4DA} Hold The Ribbon" : "\u{1F4DA} The Ink Drains"),
    // a finished word crosses out the line being written
    word() { const row = rows.find(x => !x.crossed && f.t < x.pour); if (row) { row.crossed = true; f.off(row.id); } },
  }, () => ({ rows, hands, book }));
}

// ---- Poseidon: the Fleet of the Deep. Every animal does its own thing: seals steal, jellyfish electrocute, whales crush,
// orcas wash your letters out of place, and the blue whale brings the tide ----
export const FLEET = {
  seconds: 29,
  seals: [4.6, 8.4, 12.2, 16.4], swim: 3,
  jellies: [6.4, 14.4], settle: 1.5, charge: 2.9,
  whales: [10, 18.2], rise: 2.2,
  orcas: [12.6, 20], surge: 2,
  blue: 22.2, breach: 26, tide: 0.16,
};
/** Where a seal is, in squares from the first column: it swims from two squares off one side to two past the other. */
export const sealAt = (s: { from: number; side: 0 | 1 }, t: number, size: number) => {
  const x = -2 + ((t - s.from) / FLEET.swim) * (size + 3);
  return s.side ? size - 1 - x : x;
};
export interface FleetShow extends Show {
  seals: { id: string; r: number; side: 0 | 1; from: number; land: number; shooed: number; held: { r: number; c: number; letter: string; at: number }[] }[];
  jellies: { id: string; group: number; r: number; c: number; from: number; land: number; popped: boolean }[];
  arcs: { at: number; a: Square; b: Square; cells: Square[] }[];
  whales: { id: string; r: number; c: number; from: number; land: number; turned: boolean }[];
  orcas: { id: string; r: number; side: 0 | 1; from: number; land: number; turned: boolean }[];
  blue: { from: number; land: number; parted: boolean; r: number; c: number };
}
/** The squares a straight line from one square to another passes over. */
export function between([r0, c0]: Square, [r1, c1]: Square): Square[] {
  const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  return n === 0 ? [[r0, c0]] : [...Array(n + 1).keys()].map(i => [Math.round(r0 + ((r1 - r0) * i) / n), Math.round(c0 + ((c1 - c0) * i) / n)] as Square);
}
export function fleet(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = FLEET.seconds - 0.1, span = Math.min(3, size);
  const seals: FleetShow["seals"] = [], jellies: FleetShow["jellies"] = [], arcs: FleetShow["arcs"] = [], whales: FleetShow["whales"] = [], orcas: FleetShow["orcas"] = [];
  const blue = { from: FLEET.blue, land: FLEET.breach, parted: false, r: 0, c: 0 };
  const fullestRow = () => [...Array(size).keys()].map(n => ({ n, v: f.row(n).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.8 })).sort((a, b) => b.v - a.v)[0]!.n;

  // seals: each swims along a row and takes letters as it passes them
  FLEET.seals.slice(0, f.many(FLEET.seals.length)).forEach((from, i) => f.later(from, () => {
    const seal: FleetShow["seals"][number] = { id: "s" + i, r: fullestRow(), side: (i % 2) as 0 | 1, from, land: from + FLEET.swim, shooed: 0, held: [] };
    seals.push(seal);
    f.target(seal.id, 1, () => {
      seal.shooed = f.t;
      // frightened, it drops all but the one in its mouth
      const back = seal.held.slice(1).filter(x => !f.host.letters()[x.r]![x.c] && !f.host.locked(x.r, x.c));
      if (back.length) f.host.set(back.map(x => [x.r, x.c, x.letter]));
    });
    for (let step = 0; step < size; step++) {
      const c = seal.side ? size - 1 - step : step;
      f.later(from + ((step + 2) / (size + 3)) * FLEET.swim, () => {
        if (seal.shooed || seal.held.length >= 3 || !f.loose(seal.r, c)) return;
        seal.held.push({ r: seal.r, c, letter: f.host.letters()[seal.r]![c]!, at: f.t });
        f.take([[seal.r, c]]);
      });
    }
    f.later(seal.land, () => f.off(seal.id));
  }));

  // jellyfish: three settle far apart, then lightning jumps between every two of them
  FLEET.jellies.slice(0, f.many(FLEET.jellies.length)).forEach((from, group) => f.later(from, () => {
    const free = f.all().filter(([r, c]) => !f.host.locked(r, c)), at: Square[] = [];
    for (let n = 0; n < 3 && free.length; n++) {
      // as far from the others as there's room for, with a bit of chance
      const spread = (s: Square) => (at.length ? Math.min(...at.map(a => Math.hypot(a[0] - s[0], a[1] - s[1]))) : 0) + f.random() * 1.5;
      const next = free.map(s => ({ s, v: spread(s) })).sort((a, b) => b.v - a.v)[0]!.s;
      free.splice(free.indexOf(next), 1);
      at.push(next);
    }
    const mine = at.map(([r, c], n) => ({ id: "j" + group + n, group, r, c, from: from + n * 0.2, land: from + FLEET.charge, popped: false }));
    for (const jelly of mine) { jellies.push(jelly); f.target(jelly.id, 1, () => { jelly.popped = true; }); }
    f.later(from + FLEET.charge, () => {
      mine.forEach(j => f.off(j.id));
      const live = mine.filter(j => !j.popped), lines: [typeof mine[number], typeof mine[number]][] = [];
      for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) lines.push([live[a]!, live[b]!]);
      // a jellyfish on its own can still shock where it sits
      if (live.length === 1) lines.push([live[0]!, live[0]!]);
      for (const [a, b] of lines) {
        const cells = between([a.r, a.c], [b.r, b.c]).filter(([r, c]) => f.open(r, c));
        arcs.push({ at: f.t, a: [a.r, a.c], b: [b.r, b.c], cells });
        f.take(cells);
        f.mark(cells, "zap", 6, true, end);
      }
    });
  }));

  // whales: up under a block of squares and down on top of it
  FLEET.whales.slice(0, f.many(FLEET.whales.length)).forEach((from, i) => f.later(from, () => {
    const [r, c] = f.heaviest(span, span);
    const whale = { id: "w" + i, r, c, from, land: from + FLEET.rise, turned: false };
    whales.push(whale);
    f.target(whale.id, 2, () => { whale.turned = true; });
    f.later(whale.land, () => {
      f.off(whale.id);
      const hit: Square[] = whale.turned ? [[r + 1, c + 1]] : f.block(r, c, span, span);
      f.take(hit);
      f.mark(hit, "brine", 6, true, end);
    });
  }));

  // orcas: a surge along a row washes every letter one square along, and the last one off the end
  FLEET.orcas.slice(0, f.many(FLEET.orcas.length)).forEach((from, i) => f.later(from, () => {
    const orca = { id: "o" + i, r: fullestRow(), side: (i % 2) as 0 | 1, from, land: from + FLEET.surge, turned: false };
    orcas.push(orca);
    f.target(orca.id, 2, () => { orca.turned = true; });
    f.later(orca.land, () => {
      f.off(orca.id);
      const row = f.row(orca.r).filter(([a, b]) => !f.host.locked(a, b));
      if (orca.side) row.reverse();
      // turned away, the wake only catches the first two squares
      const cells = orca.turned ? row.slice(0, 2) : row;
      const before = cells.map(([a, b]) => f.host.letters()[a]![b] ?? "");
      const gone = cells.slice(0, 1).filter(([a, b]) => f.loose(a, b));
      f.take(gone);
      const moved = cells.map(([a, b], n) => [a, b, n ? before[n - 1]! : ""] as [number, number, string]).filter(([a, b, ch]) => (f.host.letters()[a]![b] ?? "") !== ch);
      if (moved.length) f.host.set(moved);
      f.mark(cells, "wash", 5, false, end);
    });
  }));

  f.later(blue.from, () => {
    [blue.r, blue.c] = f.heaviest(span, span);
    f.target("trident", 5, () => { blue.parted = true; });
  });
  f.later(blue.land, () => {
    f.off("trident");
    const sink = (cells: Square[]) => { f.take(cells); f.mark(cells, "brine", 6, true, end); };
    // struck by the trident he only clips one corner of the sea; otherwise the tide crosses the whole board
    if (blue.parted) sink(f.block(blue.r, blue.c, span, span));
    else for (let c = 0; c < size; c++) f.later(blue.land + c * FLEET.tide, () => sink(f.column(c)));
  });

  const coming = () => [...seals, ...jellies, ...whales, ...orcas].filter(x => f.target_(x.id)?.on).sort((a, b) => a.land - b.land)[0];
  return f.effect({
    seconds: FLEET.seconds, say: "The sea is mine.", why: "That square is under the sea.",
    chip: t => {
      if (t >= blue.land) return "\u{1F531} The Sea Drains";
      if (t >= blue.from) return "\u{1F531} Turn The Trident";
      const next = coming()?.id[0];
      return "\u{1F531} " + (next === "s" ? "Shoo The Seal" : next === "j" ? "Pop The Jellyfish" : next === "w" ? "Click The Blowhole" : next === "o" ? "Turn The Orca" : "The Tide Rises");
    },
    // a finished word drives off whatever is closest to arriving
    word() {
      const x = coming();
      if (x) while (f.target_(x.id)?.on) f.click(x.id);
    },
  }, () => ({ seals, jellies, arcs, whales, orcas, blue }));
}

// ---- The Sandworm: the Ride. It comes with riders on its back. Left to plough three rows, they leap off and fight on your
// board; lured off course by an apple it takes only two, and they stay aboard, shooting from its back as it circles ----
export const RIDE = {
  seconds: 30,
  /** The apple comes out on its rod, the worm arrives (the apple's deadline), and it comes back. */
  omen: 3, pass: 6.6, back: 24.4,
  /** Seconds per column: the first pass is slow enough to see who is on it. */
  step: 0.3, backStep: 0.2,
  /** Riders leap one after another; each strikes three times. */
  leap: 1.1, each: 0.45, flight: 0.7, strikes: [0.5, 4, 7.5], windup: 1.3,
  /** Shooting from its back. */
  arrows: 1.45, arrowFlight: 1.6, bombs: 3.6, bombFlight: 2.3,
};
export const RIDERS = ["maul", "bomber", "blade", "archer"] as const;
/** Which of its rings each rider sits on. */
export const SEATS = [3, 5, 7, 9];
export interface Pass { from: number; rows: number[]; back: boolean }
export interface RideShow extends Show {
  passes: Pass[];
  lured: boolean;
  riders: { id: string; kind: number; leap: number; r: number; c: number; down: number; on: boolean }[];
  strikes: { rider: number; from: number; at: number; r: number; c: number; cells: Square[]; off: boolean }[];
  shots: { id: string; bomb: boolean; rider: number; from: number; land: number; r: number; c: number; stopped: boolean }[];
}

/** When the worm's first pass is over and it turns, on a board this wide. */
export const rideTurn = (size: number) => RIDE.pass + (size + 2.5) * RIDE.step;

/** Where the worm's head is, in squares (column, row, as cell centres), and how thick it is there. */
export function wormAt(t: number, passes: Pass[], lured: boolean, size: number): { x: number; y: number; r: number } {
  const middle = (size - 1) / 2;
  const lane = (p: Pass | undefined) => (p && p.rows.length ? p.rows[0]! + (p.rows.length - 1) / 2 : middle);
  const thick = (p: Pass | undefined) => Math.max(0.72, (p?.rows.length || 2) * 0.52);
  const first = passes.find(p => !p.back), second = passes.find(p => p.back);
  if (t >= RIDE.back) return { x: size + 0.5 - (t - RIDE.back) / RIDE.backStep, y: lane(second), r: thick(second) };
  const along = { x: -1.5 + (t - RIDE.pass) / RIDE.step, y: lane(first), r: thick(first) };
  const turn = rideTurn(size);
  if (!lured || t < turn) return along;
  // round and round the board, gliding into the circle from the end of its pass and out of it to come back
  const angle = ((t - turn) / 9.5) * Math.PI * 2;
  const round = { x: middle + Math.cos(angle) * size * 0.98, y: middle + Math.sin(angle) * size * 0.6, r: 0.8 };
  const out = { x: size + 0.5, y: lane(second), r: thick(second) };
  const mix = (a: typeof round, b: typeof round, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, r: a.r + (b.r - a.r) * k });
  const ease = (k: number) => k * k * (3 - 2 * k);
  const inward = clamp((t - turn) / 1.4), outward = clamp((t - (RIDE.back - 1.6)) / 1.6);
  const circling = mix(along, round, ease(inward));
  return outward > 0 ? mix(circling, out, ease(outward)) : circling;
}

export function ride(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = RIDE.seconds - 0.1;
  const passes: Pass[] = [], riders: RideShow["riders"] = [], strikes: RideShow["strikes"] = [], shots: RideShow["shots"] = [];
  let lured = false;
  /** The neighbouring rows with the most letters. */
  function rows(n: number) {
    const many = Math.min(n, size), [r] = f.heaviest(many, size);
    return [...Array(many).keys()].map(i => r + i);
  }
  function cross(from: number, step: number, lead: number, back: boolean, pass: Pass) {
    for (let i = 0; i < size; i++) f.later(from + (i + lead) * step, () => {
      const c = back ? size - 1 - i : i;
      const cells = f.column(c).filter(([r]) => pass.rows.includes(r));
      f.take(cells);
      f.mark(cells, "grit", 5, true, end);
    });
  }

  const count = f.many(RIDERS.length);
  for (let i = 0; i < count; i++) riders.push({ id: "r" + i, kind: i, leap: 0, r: 0, c: 0, down: 0, on: false });
  // the squares a rider's strike takes, chosen as they wind up
  function aim(kind: number): { r: number; c: number; cells: Square[] } {
    const span = Math.min(3, size);
    if (kind === 0) {                                  // the maul: a cross, two squares out on a big board
      const [r0, c0] = f.heaviest(span, span), r = r0 + 1, c = c0 + 1, far = f.big ? 2 : 1;
      return { r, c, cells: f.all().filter(([a, b]) => (a === r && Math.abs(b - c) <= far) || (b === c && Math.abs(a - r) <= far)) };
    }
    if (kind === 1) {                                  // the sand bomb: a block
      const [r0, c0] = f.heaviest(span, span);
      return { r: r0 + 1, c: c0 + 1, cells: f.block(r0, c0, span, span) };
    }
    if (kind === 2) {                                  // the blade: a dash across a slant
      const long = Math.min(f.big ? 5 : 4, size), down = f.random() < 0.5;
      const [r0, c0] = f.heaviest(long, long);
      const cells = [...Array(long).keys()].flatMap(i => {
        const r = r0 + (down ? i : long - 1 - i), c = c0 + i;
        return [[r, c], [r, Math.min(size - 1, c + 1)]] as Square[];
      }).filter(([a, b], i, all) => f.open(a, b) && all.findIndex(([x, y]) => x === a && y === b) === i);
      return { r: r0 + (down ? 0 : long - 1), c: c0, cells };
    }
    const pool = [...f.letters()], cells: Square[] = [];       // the bow: arrows into scattered letters
    while (cells.length < (f.big ? 4 : 3) && pool.length) cells.push(pool.splice(Math.floor(f.random() * pool.length), 1)[0]!);
    return { r: cells[0]?.[0] ?? 0, c: cells[0]?.[1] ?? 0, cells };
  }

  f.later(RIDE.omen, () => f.target("bait", 5, () => { lured = true; }));
  f.later(RIDE.pass - 2.6, () => passes.push({ from: RIDE.pass, rows: rows(3), back: false }));
  f.later(RIDE.pass, () => {
    f.off("bait");
    const first = passes[0]!;
    // swerving after the apple, it only takes two lanes
    if (lured) first.rows = first.rows.slice(0, Math.min(2, first.rows.length));
    cross(RIDE.pass, RIDE.step, 1.5, false, first);
    if (lured) shoot();
    else riders.forEach((rider, i) => hop(rider, i));
  });

  // ---- not lured: they leap off and fight ----
  function hop(rider: RideShow["riders"][number], i: number) {
    const leap = RIDE.pass + RIDE.leap + i * RIDE.each;
    f.later(leap, () => {
      const spot = f.pick(f.prey()) ?? f.pick(f.all());
      if (!spot) return;
      rider.leap = leap;
      [rider.r, rider.c] = spot;
    });
    f.later(leap + RIDE.flight, () => {
      rider.on = true;
      f.target(rider.id, 2, () => { rider.down = f.t; rider.on = false; });
    });
    RIDE.strikes.slice(0, f.many(RIDE.strikes.length)).forEach(after => {
      const from = leap + RIDE.flight + after;
      let strike: RideShow["strikes"][number] | null = null;
      f.later(from, () => {
        if (rider.down || !rider.leap) return;
        strike = { rider: i, from, at: from + RIDE.windup, ...aim(rider.kind), off: false };
        strikes.push(strike);
      });
      f.later(from + RIDE.windup, () => {
        if (!strike) return;
        if (rider.down) { strike.off = true; return; }
        f.take(strike.cells);
        f.mark(strike.cells, "blast", 6, true, end);
      });
    });
  }

  // ---- lured: they stay aboard and shoot from its back ----
  function shoot() {
    const start = rideTurn(size) + 0.4, last = RIDE.back - 1.2;
    let n = 0;
    function shot(bomb: boolean, from: number, flight: number) {
      const id = (bomb ? "m" : "a") + n, who = n++ % count;
      f.later(from, () => {
        const at = f.pick(f.prey());
        if (!at) return;
        const one = { id, bomb, rider: who, from, land: from + flight, r: at[0], c: at[1], stopped: false };
        shots.push(one);
        f.target(id, 1, () => { one.stopped = true; });
        f.later(one.land, () => {
          f.off(id);
          // a bomb shot out of the air still drops its sand; an arrow just breaks
          const cells: Square[] = one.stopped ? (bomb ? [[one.r, one.c]] : [])
            : bomb ? f.around(one.r, one.c, 1).filter(([a, b]) => a === one.r || b === one.c) : [[one.r, one.c]];
          if (!cells.length) return;
          f.take(cells);
          f.mark(cells, bomb ? "blast" : "grit", 5, true, end);
        });
      });
    }
    const gap = f.strength > 0.85 ? 1 : 1.45;
    for (let t = start; t + RIDE.arrowFlight < last; t += RIDE.arrows * gap) shot(false, t, RIDE.arrowFlight);
    for (let t = start + 0.7; t + RIDE.bombFlight < last; t += RIDE.bombs * gap) shot(true, t, RIDE.bombFlight);
  }

  f.later(RIDE.back - 2.6, () => passes.push({ from: RIDE.back, rows: rows(2), back: true }));
  f.later(RIDE.back, () => {
    const second = passes.find(p => p.back)!;
    // lured, it only clips one row coming back, and on a small board it passes underneath
    if (lured) second.rows = second.rows.slice(0, size >= 8 ? 1 : 0);
    riders.forEach(r => { f.off(r.id); });
    cross(RIDE.back, RIDE.backStep, 0.5, true, second);
  });

  const threat = () => [...shots.filter(x => f.target_(x.id)?.on).sort((a, b) => a.land - b.land), ...riders.filter(x => f.target_(x.id)?.on)][0];
  return f.effect({
    seconds: RIDE.seconds, say: "Dinner time, my pet.", why: "That square is under the sand.",
    chip: t => "\u{1F41B} " + (t < RIDE.omen ? "The Sand Jumps" : t < RIDE.pass ? "Swing The Apple" : t >= RIDE.back - 1.6 ? "It Comes Back"
      : lured ? "Shoot Down Their Shots" : t < RIDE.pass + RIDE.leap ? "Here It Comes" : "Knock The Riders Off"),
    // a finished word knocks down a shot, or a rider
    word() {
      const x = threat();
      if (x) while (f.target_(x.id)?.on) f.click(x.id);
    },
  }, () => ({ passes, lured, riders, strikes, shots }));
}

// ---- The Ringmaster: the Greatest Show. Lions through hoops, popcorn cannons, a tightrope, fireworks, a cannonball ----
export const SHOW = {
  seconds: 31,
  lions: [4.6, 7.6], leap: 2.6,
  cannons: [10, 12.8], load: 2.4,
  drops: [15.4, 17, 18.6], fall: 2.2,
  rockets: 20.6, stagger: 0.35, climb: 2.2,
  ball: 24.6, fly: 4,
};
export interface CircusShow extends Show {
  lions: { id: string; r: number; side: 0 | 1; from: number; land: number; tamed: boolean }[];
  cannons: { id: string; r: number; c: number; side: 0 | 1; from: number; fire: number; jammed: boolean }[];
  drops: { id: string; r: number; c: number; from: number; land: number; caught: boolean; thing: number }[];
  rockets: { id: string; r: number; c: number; from: number; burst: number; snuffed: boolean }[];
  ball: { from: number; land: number; netted: boolean; r: number; c: number };
}
export function circus(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = SHOW.seconds - 0.1, span = Math.min(3, size);
  const lions: CircusShow["lions"] = [], cannons: CircusShow["cannons"] = [], drops: CircusShow["drops"] = [], rockets: CircusShow["rockets"] = [];
  const ball = { from: SHOW.ball, land: SHOW.ball + SHOW.fly, netted: false, r: 0, c: 0 };

  SHOW.lions.slice(0, f.many(SHOW.lions.length)).forEach((from, i) => f.later(from, () => {
    const count = (r: number) => f.row(r).filter(([a, b]) => f.loose(a, b)).length + f.random() * 0.8;
    const r = [...Array(size).keys()].map(r => ({ r, v: count(r) })).sort((a, b) => b.v - a.v)[0]!.r;
    const lion = { id: "l" + i, r, side: (i % 2) as 0 | 1, from, land: from + SHOW.leap, tamed: false };
    lions.push(lion);
    f.target(lion.id, 2, () => { lion.tamed = true; });
    f.later(lion.land, () => {
      f.off(lion.id);
      // tamed, it still gets a swipe in
      const hit = lion.tamed ? f.row(r).filter(([a, b]) => f.loose(a, b)).slice(0, 2) : f.row(r);
      f.take(hit);
      if (!lion.tamed) f.mark(hit, "claw", 6, true, end);
    });
  }));
  SHOW.cannons.slice(0, f.many(SHOW.cannons.length)).forEach((from, i) => f.later(from, () => {
    const [r, c] = f.heaviest(span, span);
    const cannon = { id: "n" + i, r, c, side: (i % 2) as 0 | 1, from, fire: from + SHOW.load, jammed: false };
    cannons.push(cannon);
    f.target(cannon.id, 2, () => { cannon.jammed = true; });
    f.later(cannon.fire, () => {
      f.off(cannon.id);
      const hit: Square[] = cannon.jammed ? [[r + 1, c + 1]] : f.block(r, c, span, span);
      f.take(hit);
      f.mark(hit, "corn", cannon.jammed ? 3 : 7, true, end);
    });
  }));
  SHOW.drops.slice(0, f.many(SHOW.drops.length)).forEach((from, i) => f.later(from, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    const drop = { id: "p" + i, r: at[0], c: at[1], from, land: from + SHOW.fall, caught: false, thing: i % 3 };
    drops.push(drop);
    f.target(drop.id, 1, () => { drop.caught = true; });
    f.later(drop.land, () => { f.off(drop.id); if (!drop.caught) f.take(f.around(at[0], at[1], 1).filter(([r, c]) => f.loose(r, c) && (r === at[0] || c === at[1])).slice(0, 3)); });
  }));
  f.later(SHOW.rockets, () => {
    const pool = f.letters(), many = f.many(6);
    for (let i = 0; i < many; i++) {
      const at = f.pick(pool);
      if (!at) break;
      pool.splice(pool.indexOf(at), 1);
      const from = SHOW.rockets + i * SHOW.stagger;
      const rocket = { id: "k" + i, r: at[0], c: at[1], from, burst: from + SHOW.climb, snuffed: false };
      rockets.push(rocket);
      f.later(from, () => f.target(rocket.id, 1, () => { rocket.snuffed = true; }));
      f.later(rocket.burst, () => { f.off(rocket.id); if (!rocket.snuffed) { f.take([at]); f.mark([at], "claw", 4, true, end); } });
    }
  });
  f.later(ball.from, () => {
    [ball.r, ball.c] = f.heaviest(span, span);
    f.target("net", 4, () => { ball.netted = true; });
  });
  f.later(ball.land, () => {
    f.off("net");
    // caught, he bounces out of the net onto a patch of the board
    const hit = ball.netted ? f.block(ball.r, ball.c, span, span) : f.all();
    f.take(hit);
    f.mark(hit, "claw", 5, true, end);
  });

  return f.effect({
    seconds: SHOW.seconds, say: "Ladies and gentlemen!", why: "That square is part of the act.",
    chip: t => (t < 4.6 ? "\u{1F3AA} The Curtain Rises" : t < SHOW.cannons[0]! ? "\u{1F3AA} Tame The Lions" : t < SHOW.drops[0]! ? "\u{1F3AA} Jam The Popcorn Cannons" : t < SHOW.rockets ? "\u{1F3AA} Catch What Falls" : t < ball.from ? "\u{1F3AA} Snuff The Fireworks" : t < ball.land ? "\u{1F3AA} Raise The Net" : "\u{1F3AA} Take A Bow"),
    // a finished word stops the act that's closest to landing
    word() {
      const x = [...lions, ...cannons.map(c => ({ ...c, land: c.fire })), ...drops, ...rockets.map(r => ({ ...r, land: r.burst }))]
        .filter(x => f.target_(x.id)?.on).sort((a, b) => a.land - b.land)[0];
      if (x) while (f.target_(x.id)?.on) f.click(x.id);
    },
  }, () => ({ lions, cannons, drops, rockets, ball }));
}

// ---- Glitch: Total System Crash. Corruption spreads square to square, then the reboot code has to be typed ----
export const CRASH = {
  seconds: 27,
  from: 3.2, every: 1.05, rot: 2.8,
  boot: 13.4, time: 9, scramble: 1.3,
  wipe: 24,
};
const CODE_LETTERS = "ACDEFGHJKLMNPRTUVWXY";
export interface CrashShow extends Show {
  bad: { id: string; r: number; c: number; since: number }[];
  boot: { open: boolean; code: string; typed: number; left: number; result: "" | "ok" | "fail"; missed: number };
  /** The key being asked for, if one is. */
  want: string;
}
export function syscrash(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = CRASH.seconds - 0.1;
  const bad: CrashShow["bad"] = [];
  const boot: CrashShow["boot"] = { open: false, code: "", typed: 0, left: CRASH.time, result: "", missed: 0 };
  let next = 0;
  const letter = () => CODE_LETTERS[Math.floor(f.random() * CODE_LETTERS.length)]!;

  function mend(x: CrashShow["bad"][number]) {
    const i = bad.indexOf(x);
    if (i < 0) return;
    bad.splice(i, 1);
    f.unmark([[x.r, x.c]]);
  }
  function corrupt(r: number, c: number) {
    if (!f.open(r, c) || f.host.locked(r, c) || bad.some(x => x.r === r && x.c === c)) return false;
    const x = { id: "x" + next++, r, c, since: f.t };
    bad.push(x);
    f.mark([[r, c]], "glitch", CRASH.boot - f.t, true, CRASH.boot);
    f.target(x.id, 1, () => mend(x));
    // left alone, the letter underneath is gone
    f.later(f.t + CRASH.rot, () => { if (bad.includes(x)) f.take([[r, c]]); });
    return true;
  }
  function spread() {
    const edge = f.all().filter(([r, c]) => bad.some(x => Math.abs(x.r - r) + Math.abs(x.c - c) === 1));
    const from = edge.length ? edge : f.prey();
    const at = f.pick(from.filter(([r, c]) => !bad.some(x => x.r === r && x.c === c)));
    if (at) corrupt(at[0], at[1]);
  }
  const each = f.strength > 0.85 ? CRASH.every : CRASH.every * 1.45;
  for (let t = CRASH.from; t < CRASH.boot - 0.6; t += each) f.later(t, () => { spread(); if (t === CRASH.from) spread(); });

  function close(ok: boolean) {
    if (!boot.open) return;
    boot.open = false;
    boot.result = ok ? "ok" : "fail";
    f.unmark(f.all());
    // a good reboot still loses some sectors; a failed one loses them all
    const pool = [...f.letters()];
    let many = ok ? Math.ceil(pool.length * 0.36) : pool.length;
    const gone: Square[] = [];
    while (many-- > 0 && pool.length) gone.push(pool.splice(Math.floor(f.random() * pool.length), 1)[0]!);
    f.take(gone);
    f.mark(gone, "glitch", 5, true, end);
  }
  f.later(CRASH.boot, () => {
    bad.splice(0).forEach(x => f.off(x.id));
    boot.open = true;
    boot.code = Array.from({ length: f.strength > 0.85 ? 6 : 4 }, letter).join("");
    f.mark(f.all(), "boot", CRASH.time, true, CRASH.boot + CRASH.time);
  });
  for (let t = CRASH.boot + CRASH.scramble; t < CRASH.boot + CRASH.time - 0.5; t += CRASH.scramble) f.later(t, () => {
    if (!boot.open || boot.typed >= boot.code.length - 1) return;
    // one letter that isn't typed yet changes (never the one being asked for)
    const i = boot.typed + 1 + Math.floor(f.random() * (boot.code.length - boot.typed - 1));
    boot.code = boot.code.slice(0, i) + letter() + boot.code.slice(i + 1);
  });
  f.later(CRASH.boot + CRASH.time, () => close(false));

  function type(key: string) {
    if (!boot.open || !/^[A-Z]$/.test(key)) return;
    if (key === boot.code[boot.typed]) {
      happenedKey();
      if (++boot.typed >= boot.code.length) close(true);
      return;
    }
    // a wrong key corrupts a letter
    boot.missed++;
    const at = f.pick(f.prey());
    if (at) f.take([at]);
  }
  const happenedKey = () => setup.happened({ type: "broke", cells: [] });

  const effect = f.effect({
    seconds: CRASH.seconds, say: "0xDEAD. ALL SECTORS.", why: "That square is corrupted.",
    chip: t => (t < CRASH.from ? "\u{1F579}\uFE0F Signal Lost" : t < CRASH.boot ? "\u{1F579}\uFE0F Repair The Squares" : boot.open ? "\u{1F579}\uFE0F Type The Reboot Code" : boot.result === "ok" ? "\u{1F579}\uFE0F Rebooted" : "\u{1F579}\uFE0F System Down"),
    step() { if (boot.open) boot.left = Math.max(0, CRASH.boot + CRASH.time - f.t); },
    // a finished word repairs the newest corruption
    word() { const x = bad[bad.length - 1]; if (x) { f.off(x.id); mend(x); } },
  }, () => ({ bad, boot, want: boot.open ? boot.code[boot.typed]! : "" }), {
    click: id => (id.startsWith("key:") ? type(id.slice(4)) : f.click(id)),
  });
  // the picture tears: rows slip sideways for a moment
  effect.shifts = () => {
    const tear = f.t > CRASH.from && f.t < CRASH.boot && (f.t % 2.6) < 0.5;
    return [...Array(size).keys()].map(r => (tear && (r + Math.floor(f.t)) % 3 === 0 ? 1 : 0));
  };
  return effect;
}

// ---- Supercharged Glitch: Kernel Panic. Error windows fork faster and faster while a bar fills; arrows slow it ----
export const PANIC = {
  seconds: 29,
  first: 2.6, window: 2.7,
  bar: { from: 3, full: 25.6 },
  asks: [7.5, 13, 18.5], ask: 4.2, pause: 1.4,
  last: 22.6,
};
export const ARROWS = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
export interface PanicShow extends Show {
  windows: { id: string; r: number; c: number; from: number; crash: number; shut: boolean; title: number }[];
  bar: number;
  seq: { open: boolean; keys: string[]; typed: number; last: boolean; left: number };
  held: boolean;
  /** How it ended: blank until the bar is full. */
  result: "" | "ok" | "fail";
  want: string;
}
export function panic(setup: Setup): Effect {
  const f = field(setup), end = PANIC.seconds - 0.1;
  const windows: PanicShow["windows"] = [];
  const seq: PanicShow["seq"] = { open: false, keys: [], typed: 0, last: false, left: 0 };
  let bar = 0, frozen = 0, until = 0, held = false, early = 0, result: PanicShow["result"] = "";

  let at = PANIC.first, gap = f.strength > 0.85 ? 1.5 : 2.1, n = 0;
  while (at < PANIC.bar.full - PANIC.window) {
    const i = n++, from = at;
    f.later(from, () => {
      const spot = f.pick(f.prey()) ?? f.pick(f.all());
      if (!spot) return;
      const w = { id: "w" + i, r: spot[0], c: spot[1], from, crash: from + PANIC.window, shut: false, title: i };
      windows.push(w);
      f.target(w.id, 1, () => { w.shut = true; });
      f.later(w.crash, () => {
        f.off(w.id);
        if (w.shut || result) return;
        const cells: Square[] = [spot];
        f.take(cells);
        f.mark(cells, "static", 6, true, end);
      });
    });
    at += gap;
    gap = Math.max(0.55, gap * 0.9);
  }
  function ask(time: number, last: boolean) {
    seq.open = true; seq.last = last; seq.typed = 0; until = f.t + time;
    seq.keys = Array.from({ length: 4 }, () => ARROWS[Math.floor(f.random() * 4)]!);
  }
  for (const t of PANIC.asks) f.later(t, () => ask(PANIC.ask, false));
  f.later(PANIC.last, () => ask(PANIC.bar.full - PANIC.last, true));

  function type(key: string) {
    if (!seq.open || !ARROWS.includes(key)) return;
    if (key !== seq.keys[seq.typed]) { seq.typed = 0; return; }
    if (++seq.typed < seq.keys.length) return;
    seq.open = false;
    setup.happened({ type: "broke", cells: [] });
    // early ones hold the bar back, shut every window and save more of the board; the last one stops the bar just short
    if (seq.last) { held = true; return; }
    frozen = PANIC.pause;
    early++;
    windows.forEach(w => { if (f.target_(w.id)?.on) f.click(w.id); });
  }
  f.later(PANIC.bar.full, () => {
    seq.open = false;
    result = held ? "ok" : "fail";
    windows.forEach(w => f.off(w.id));
    const pool = [...f.letters()];
    let many = held ? Math.ceil(pool.length * (0.52 - 0.06 * early)) : pool.length;
    const gone: Square[] = [];
    while (many-- > 0 && pool.length) gone.push(pool.splice(Math.floor(f.random() * pool.length), 1)[0]!);
    f.take(gone);
    f.mark(gone, "static", 5, true, end);
  });

  return f.effect({
    seconds: PANIC.seconds, say: "kernel panic - not syncing", why: "That square is static.",
    chip: t => (t < PANIC.first ? "\u{1F4A3} The Board Hums" : result === "ok" ? "\u{1F4A3} Halted" : result ? "\u{1F4A3} Core Dumped" : seq.open ? "\u{1F4A3} Press The Arrows" : "\u{1F4A3} Shut The Windows"),
    step(dt) {
      if (seq.open && f.t >= until) seq.open = false;
      seq.left = seq.open ? until - f.t : 0;
      // the bar fills toward the wipe; a held stretch is shown, not skipped: it races to make it up
      if (frozen > 0) { frozen -= dt; return; }
      const goal = clamp((f.t - PANIC.bar.from) / (PANIC.bar.full - PANIC.bar.from));
      bar = result === "ok" || held ? Math.min(0.99, bar) : Math.max(bar, Math.min(goal, bar + dt * 0.11));
      if (result === "fail") bar = 1;
    },
    // a finished word shuts the oldest open window
    word() { const w = windows.find(x => f.target_(x.id)?.on); if (w) f.click(w.id); },
  }, () => ({ windows, bar, seq, held, result, want: seq.open ? seq.keys[seq.typed]! : "" }), {
    click: id => (id.startsWith("key:") ? type(id.slice(4)) : f.click(id)),
  });
}
