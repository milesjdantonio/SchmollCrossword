// The rules of the newer ultimates: what each does to the board and how each is fought. No drawing here.
import type { Effect, Setup } from "./effects";
import { clamp, field, type Show } from "./field";
import { isComplete, type Square } from "./host";

const mid = (size: number) => (size - 1) / 2;

// ---- The Lava Beast: Core Meltdown. Lava floods up, obsidian fists slam, golems climb, and the core erupts ----
export const MELT = {
  seconds: 28, surge: 3.2,
  /** When the lava tries to climb another row, and how long before it each coolant valve opens. */
  rise: [8.5, 13, 17.5, 22], valve: 3.2,
  fists: [9, 14.5, 19.5], warn: 1.8,
  golems: [6.5, 11, 15.5, 20], walk: 3,
  core: 21.4, erupt: 24.6, ring: 0.45,
};
export interface MeltShow extends Show {
  level: number;
  valves: { id: string; at: number; shut: boolean }[];
  fists: { id: string; r: number; c: number; from: number; land: number; crumbled: boolean }[];
  golems: { id: string; r: number; c: number; born: number; arrive: number; dead: boolean }[];
  core: { from: number; fire: number; vented: boolean };
}
export function meltdown(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = MELT.seconds - 0.1;
  let level = 0, vented = false;
  const valves: MeltShow["valves"] = [], fists: MeltShow["fists"] = [], golems: MeltShow["golems"] = [];

  const flood = () => {
    if (level >= size - 1) return;
    const cells = f.row(size - 1 - level++);
    f.take(cells);
    f.mark(cells, "molten", 99, true, end);
  };
  f.later(MELT.surge, () => { flood(); if (f.big) flood(); });
  MELT.rise.slice(0, f.many(MELT.rise.length)).forEach((at, i) => {
    const valve = { id: "v" + i, at, shut: false };
    f.later(at - MELT.valve, () => { valves.push(valve); f.target(valve.id, 2, () => { valve.shut = true; }); });
    f.later(at, () => { f.off(valve.id); if (!valve.shut) flood(); });
  });
  MELT.fists.slice(0, f.many(MELT.fists.length)).forEach((land, i) => f.later(land - MELT.warn, () => {
    const [r, c] = f.heaviest(3, 3), fist = { id: "f" + i, r, c, from: land - MELT.warn, land, crumbled: false };
    fists.push(fist);
    f.target(fist.id, 2, () => { fist.crumbled = true; });
    f.later(land, () => {
      f.off(fist.id);
      const rubble: Square[] = f.big ? [[r + 1, c], [r + 1, c + 1], [r + 1, c + 2]] : [[r + 1, c + 1]];
      const hit: Square[] = fist.crumbled ? rubble : f.block(r, c, 3, 3);
      f.take(hit);
      f.mark(hit, "smash", 6, true, end);
    });
  }));
  MELT.golems.slice(0, f.many(MELT.golems.length)).forEach((born, i) => f.later(born, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    const golem = { id: "g" + i, r: at[0], c: at[1], born, arrive: born + MELT.walk, dead: false };
    golems.push(golem);
    f.target(golem.id, 2, () => { golem.dead = true; });
    f.later(golem.arrive, () => { f.off(golem.id); if (!golem.dead) { f.take([at]); f.mark([at], "smash", 6, true, end); } });
  }));
  f.later(MELT.core, () => f.target("core", 4, () => { vented = true; }));
  f.later(MELT.erupt, () => {
    f.off("core");
    for (let k = 0; k <= (vented ? 0 : size / 2); k++) f.later(MELT.erupt + k * MELT.ring, () => {
      const ring = f.all().filter(([r, c]) => Math.floor(Math.max(Math.abs(r - mid(size)), Math.abs(c - mid(size)))) === k);
      f.take(ring);
      f.mark(ring, "smash", 6, true, end);
    });
  });

  return f.effect({
    seconds: MELT.seconds, say: "The core is waking.", why: "That square is molten.",
    chip: t => (t < MELT.surge ? "\u{1FAA8} The Floor Cracks" : t < MELT.core ? "\u{1FAA8} Shut the Valves" : t < MELT.erupt ? "\u{1FAA8} Vent the Core" : "\u{1FAA8} Cooling"),
    // a finished word cools the top row of lava
    word() {
      if (!level) return;
      f.unmark(f.row(size - level));
      level--;
    },
  }, () => ({ level, valves, fists, golems, core: { from: MELT.core, fire: MELT.erupt, vented } }));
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

// ---- The Sphinx: the Pharaoh's Curse. Mummy hands wrap squares, scarabs steal, and a sun disk fires crosses of light ----
export const CURSE = {
  seconds: 29,
  hands: [3.6, 5.4, 7.2, 9, 10.8, 12.6, 14.4], grip: 2,
  scarabs: [6, 10.5, 15, 19], crawl: 2.4,
  beams: [18, 21.5, 25], charge: 2,
  seals: 5,
};
export interface CurseShow extends Show {
  hands: { id: string; r: number; c: number; from: number; shut: number; slapped: boolean }[];
  scarabs: { id: string; r: number; c: number; side: 0 | 1; from: number; land: number; squashed: boolean }[];
  beams: { r: number; c: number; from: number; fire: number; sealed: boolean }[];
  seals: number;
}
export function curse(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = CURSE.seconds - 0.1;
  const hands: CurseShow["hands"] = [], scarabs: CurseShow["scarabs"] = [], beams: CurseShow["beams"] = [];
  let broken = 0;
  const wrapped = new Set<string>();

  CURSE.hands.slice(0, f.many(CURSE.hands.length)).forEach((from, i) => f.later(from, () => {
    const at = f.pick(f.all().filter(([r, c]) => !f.host.locked(r, c) && !wrapped.has(r + "," + c)));
    if (!at) return;
    const hand = { id: "h" + i, r: at[0], c: at[1], from, shut: from + CURSE.grip, slapped: false };
    hands.push(hand);
    f.target(hand.id, 1, () => { hand.slapped = true; });
    f.later(hand.shut, () => {
      f.off(hand.id);
      if (hand.slapped) return;
      wrapped.add(at[0] + "," + at[1]);
      f.mark([at], "wrap", 99, true, end);
    });
  }));
  CURSE.scarabs.slice(0, f.many(CURSE.scarabs.length)).forEach((from, i) => f.later(from, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    const bug = { id: "s" + i, r: at[0], c: at[1], side: (i % 2) as 0 | 1, from, land: from + CURSE.crawl, squashed: false };
    scarabs.push(bug);
    f.target(bug.id, 2, () => { bug.squashed = true; });
    f.later(bug.land, () => {
      f.off(bug.id);
      // squashed, the swarm still nibbles the one it was after; left alone it takes its neighbour too
      const hit: Square[] = [at];
      if (!bug.squashed) { const next = f.around(at[0], at[1], 1).find(([r, c]) => (r !== at[0] || c !== at[1]) && f.loose(r, c)); if (next) hit.push(next); }
      f.take(hit);
    });
  }));
  // three seals on the sarcophagus: each one broken takes the bite out of a beam
  f.later(4.5, () => { for (let i = 0; i < 3; i++) f.target("ankh" + i, CURSE.seals - 2, () => { broken++; }); });
  CURSE.beams.slice(0, f.many(CURSE.beams.length)).forEach((fire, i) => f.later(fire - CURSE.charge, () => {
    // the row and the column with the most letters
    const count = (cells: Square[]) => cells.filter(([r, c]) => f.loose(r, c)).length + f.random() * 0.5;
    const best = (line: (n: number) => Square[]) => [...Array(size).keys()].map(n => ({ n, v: count(line(n)) })).sort((a, b) => b.v - a.v)[0]!.n;
    const beam = { r: best(f.row), c: best(f.column), from: fire - CURSE.charge, fire, sealed: false };
    beams.push(beam);
    f.later(fire, () => {
      beam.sealed = i < broken;
      // sealed, only a flicker reaches the crossing
      const left = Math.max(0, Math.min(size - 3, beam.c - 1)), heart = f.block(Math.max(0, Math.min(size - 3, beam.r - 1)), left, 3, 3);
      const hit = beam.sealed ? (f.big ? heart : f.block(beam.r, left, 1, 3)) : [...f.row(beam.r), ...f.column(beam.c), ...(f.big ? heart : [])];
      f.take(hit);
      f.mark(hit, "glass", 6, true, end);
    });
  }));

  return f.effect({
    seconds: CURSE.seconds, say: "You will join the sand.", why: "That square is cursed.",
    chip: t => (t < 4.5 ? "\u23F3 The Sand Runs" : t < CURSE.beams[0]! - CURSE.charge ? "\u23F3 Break the Ankh Seals" : t < CURSE.beams[2]! ? "\u23F3 The Sun Disk Fires" : "\u23F3 The Sand Pours Out"),
    // a finished word cracks a seal
    word() { const id = [0, 1, 2].map(i => "ankh" + i).find(x => f.target_(x)?.on); if (id) f.click(id); },
  }, () => ({ hands, scarabs, beams, seals: broken }));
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

// ---- The Sandworm: the Ride. It ploughs across three rows, riders hop off with sand bombs and tools, and it comes back ----
export const RIDE = {
  seconds: 29,
  omen: 3, pass: 6.4, back: 24.2,
  /** How long after a pass begins it reaches the first column, and how long it takes per column. */
  reach: 1, step: 0.18,
  bombs: [10.4, 14.6, 18.8], fuse: 3,
  diggers: [9.8, 12.2, 15.6, 17.8, 21], dig: 2.4,
};
export interface RideShow extends Show {
  passes: { from: number; rows: number[]; back: boolean }[];
  thumped: boolean;
  bombs: { id: string; r: number; c: number; from: number; blow: number; dud: boolean }[];
  diggers: { id: string; r: number; c: number; from: number; done: number; chased: boolean; tool: number }[];
}
export function ride(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = RIDE.seconds - 0.1;
  const passes: RideShow["passes"] = [], bombs: RideShow["bombs"] = [], diggers: RideShow["diggers"] = [];
  let thumped = false;
  /** The neighbouring rows with the most letters. */
  function rows(n: number) {
    const [r] = f.heaviest(Math.min(n, size), size);
    return [...Array(Math.min(n, size)).keys()].map(i => r + i);
  }
  function cross(from: number, back: boolean, wide: number, narrow: number) {
    const pass = { from, rows: [] as number[], back };
    f.later(from - 3, () => { pass.rows = rows(wide); passes.push(pass); });
    f.later(from, () => {
      // the thumper calls it off course: it only takes the narrow track
      if (thumped) pass.rows = pass.rows.slice(Math.floor((pass.rows.length - narrow) / 2), Math.floor((pass.rows.length - narrow) / 2) + narrow);
      f.off("thumper");
    });
    for (let i = 0; i < size; i++) f.later(from + RIDE.reach + i * RIDE.step, () => {
      const c = back ? size - 1 - i : i;
      const cells = f.column(c).filter(([r]) => pass.rows.includes(r));
      f.take(cells);
      f.mark(cells, "grit", 5, true, end);
    });
  }
  cross(RIDE.pass, false, 3, f.big ? 2 : 1);
  cross(RIDE.back, true, 2, 1);
  f.later(RIDE.omen, () => f.target("thumper", 5, () => { thumped = true; }));

  RIDE.bombs.slice(0, f.many(RIDE.bombs.length)).forEach((from, i) => f.later(from, () => {
    const [r, c] = f.heaviest(Math.min(3, size), Math.min(3, size));
    const bomb = { id: "b" + i, r: r + 1, c: c + 1, from, blow: from + RIDE.fuse, dud: false };
    bombs.push(bomb);
    f.target(bomb.id, 2, () => { bomb.dud = true; });
    f.later(bomb.blow, () => {
      f.off(bomb.id);
      // a dud still pops where it lies
      if (bomb.dud) { f.take([[bomb.r, bomb.c]]); return; }
      const hit = f.around(bomb.r, bomb.c, 1);
      f.take(hit);
      f.mark(hit, "blast", 6, true, end);
    });
  }));
  RIDE.diggers.slice(0, f.many(RIDE.diggers.length)).forEach((from, i) => f.later(from, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    const digger = { id: "d" + i, r: at[0], c: at[1], from, done: from + RIDE.dig, chased: false, tool: i % 3 };
    diggers.push(digger);
    f.target(digger.id, 1, () => { digger.chased = true; });
    f.later(digger.done, () => {
      f.off(digger.id);
      if (digger.chased) return;
      // their own letter, and whatever's loose beside it
      const next = f.around(at[0], at[1], 1).find(([r, c]) => (r !== at[0] || c !== at[1]) && f.loose(r, c));
      f.take(next ? [at, next] : [at]);
      f.mark([at], "grit", 5, true, end);
    });
  }));

  return f.effect({
    seconds: RIDE.seconds, say: "The maker comes.", why: "That square is under the sand.",
    chip: t => (t < RIDE.omen ? "\u{1F41B} The Sand Jumps" : t < RIDE.pass ? "\u{1F41B} Work The Thumper" : t < RIDE.pass + 3 ? "\u{1F41B} Here It Comes" : t < RIDE.back - 3 ? "\u{1F41B} Riders On Your Board" : "\u{1F41B} It Comes Back"),
    // a finished word chases off a rider, or defuses a bomb
    word() {
      const x = [...diggers, ...bombs].find(x => f.target_(x.id)?.on);
      if (x) while (f.target_(x.id)?.on) f.click(x.id);
    },
  }, () => ({ passes, thumped, bombs, diggers }));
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
