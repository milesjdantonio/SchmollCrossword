// What each ultimate does to the board while it lasts, and its way out. No drawing here beyond saying which squares
// are marked (marks), so every one can be tested without a screen.
import { completeSquares, type Host, isComplete, key, openSquares, type Square, squareOf, type Word } from "./host";
import type { Kind } from "./list";
import { codex } from "./codex";
import type { Show } from "./field";
import { titan, nutstorm, tomb, factory, chapter, fleet, ride, circus, syscrash, panic } from "./effects-new";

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
  /** Its time ran out (not called when it was beaten or the fight was left). */
  expire?(): void;
  /** Its own time in seconds, for one that torn lines don't simply shorten. */
  lasts?: number;
  /** What to tell a player who types on a square it blocks. */
  why?: string;
  /** Seconds to add to its time, handed over once. */
  extra?(): number;
  /** The player typed a letter (never one an ability or the boss put there). */
  typed?(r: number, c: number, letter: string): void;
  /** The player clicked one of the things it put on screen (a plane, a window). */
  click?(id: string): void;
  /** Clues that can't be read, by word id. */
  hidden?(): string[];
  /** Where each quarter of the board is shown: places()[quarter] is the quarter's place on screen. */
  places?(): number[];
  /** How many squares to the right each row is shown, wrapping round. */
  shifts?(): number[];
  /** The windows open over the board. */
  windows?(): Popup[];
  /** A cursor effect: the page draws the mouse pointer (see pointer.ts). */
  pointer?: "slip" | "snatch";
  /** Thunderhead's flood, rods and bolts, for drawing. */
  tempest?(): Tempest;
  /** The Yeti's blizzard, frost and fist, for drawing. */
  iceage?(): Ice;
  /** The Magma Wyrm's lava and meteors, for drawing. */
  magma?(): { rows: number; coming: { at: Square; left: number; of: number }[] };
  /** The Dragon Armada's dragons, its elder and where its clock is, for drawing. */
  armada?(): Armada;
  /** The solar system the Void holds and throws, for drawing. */
  solar?(): Solar;
  /** Sir Squall's sky fortress: its cannons, drones and main gun, for drawing. */
  fortress?(): Fortress;
  /** What a newer ultimate's view draws, and what can be clicked. */
  show?(): Show;
  /** The book: the ultimate of another boss that's open just now, to be drawn as its own. */
  page?(): { kind: Kind; effect: Effect; n: number; of: number } | null;
  /** The screen is a touch screen: there is no cursor to draw, so the effect plays by touch rules instead. */
  touch?(on: boolean): void;
  /** A level of its own, drawn as a bar (noise, heat, air). */
  gauge?(): { label: string; fill: number; hot?: boolean } | null;
}

/** x and y are 0 to 1 across the board. */
export interface Popup { id: string; colour: number; x: number; y: number; kind?: string; glyph?: string }

export interface Setup {
  host: Host;
  /** 1, less a third for each line torn out. */
  strength: number;
  /** 0 the first time the boss uses it in a fight; each later time is a step harder (see HARDER). */
  level?: number;
  /** Words you finished before and during the fight, oldest first. */
  history: Word[];
  random(): number;
  happened(h: Happening): void;
  /** One chapter of the angel's book: it does fewer things than a whole ultimate of its own. */
  gentle?: boolean;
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

// the squares that can lose a letter: filled, not locked, in no finished word
function loose(host: Host): Square[] {
  const done = completeSquares(host), letters = host.letters();
  return openSquares(host).filter(([r, c]) => letters[r]![c] && !host.locked(r, c) && !done.has(key(r, c)));
}
const right = (host: Host, r: number, c: number) => host.letters()[r]![c] === host.solution()[r]![c];
const near = ([r, c]: Square): Square[] => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];

// ---- Shared by the effects that put things on screen ----
/** Where a square is on the board, 0 to 1 each way. */
const spot = (host: Host, [r, c]: Square) => ({ x: c / Math.max(1, host.size - 1), y: r / Math.max(1, host.size - 1) });
const freeSquares = (host: Host) => openSquares(host).filter(([r, c]) => !host.locked(r, c));
const wordAt = (host: Host, [r, c]: Square) => host.words().find(w => w.cells.some(([a, b]) => a === r && b === c));

// ---- The Yeti: an avalanche buries the board in drifts, and you dig ----
export const AVALANCHE = { every: 2.6, span: 3, digs: 2, most: 4 };
function avalanche({ host, random, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.6, AVALANCHE.every - 0.3 * level);
  let drifts: { id: string; cells: Square[]; hits: number }[] = [];
  let wait = 1.2, made = 0, dug = 0, slide = false;
  const buried = () => drifts.flatMap(d => d.cells);
  const dig = (d: (typeof drifts)[number]) => {
    drifts = drifts.filter(x => x !== d);
    dug++;
    happened({ type: "broke", cells: d.cells });
  };
  return {
    ...base,
    start() {},
    // the cursor slides on the ice; a touch screen has none, so the drifts slide instead
    pointer: "slip" as const,
    touch(on) { slide = on; },
    step(dt) {
      wait -= dt;
      if (wait > 0 || drifts.length >= AVALANCHE.most) return;
      wait += every;
      const taken = new Set(buried().map(([r, c]) => key(r, c)));
      const free = freeSquares(host).filter(([r, c]) => !taken.has(key(r, c)));
      const from = shuffled(free, random)[0];
      if (!from) return;
      const cells = free.filter(([r, c]) => r === from[0] && c >= from[1] && c < from[1] + AVALANCHE.span);
      drifts.push({ id: "d" + made++, cells, hits: AVALANCHE.digs });
      happened({ type: "took", cells });
    },
    click(id) {
      const d = drifts.find(x => x.id === id);
      if (d && --d.hits <= 0) dig(d);
    },
    word() { if (drifts[0]) dig(drifts[0]); },
    why: "Buried! Click the drift to dig it out",
    blocks: (r, c) => buried().some(s => key(...s) === key(r, c)),
    windows: () => drifts.map(d => ({ id: d.id, colour: 0, ...spot(host, d.cells[Math.floor(d.cells.length / 2)]!), kind: slide ? "drift slide" : "drift", glyph: d.hits > 1 ? "❄️" : "⛏️" })),
    left: () => drifts.length / AVALANCHE.most,
    marks: () => [{ kind: "snowed", cells: buried() }],
    chip: () => `🏔️ Drifts ×${drifts.length} · Dug Out ×${dug}`,
  };
}

// ---- Thunderhead: squares charge, and each needs a click before it strikes ----
export const CHARGE = { total: 6, every: 2.4, fuse: 4.5 };
function thunder({ host, random, happened, level = 0 }: Setup): Effect {
  const fuse = Math.max(2.5, CHARGE.fuse - 0.5 * level), every = Math.max(1.6, CHARGE.every - 0.3 * level);
  let live: { id: string; at: Square; left: number }[] = [];
  let made = 0, calmed = 0, struck = 0, wait = 1;
  return {
    ...base,
    start() {},
    step(dt) {
      for (const c of [...live]) {
        c.left -= dt;
        if (c.left > 0) continue;
        live = live.filter(x => x !== c);
        // the lightning takes the word it was charging
        const word = wordAt(host, c.at);
        const cells = (word?.cells ?? [c.at]).filter(([r, q]) => !host.locked(r, q) && host.letters()[r]![q]);
        struck++;
        if (cells.length) {
          host.set(cells.map(([r, q]) => [r, q, ""]));
          happened({ type: "took", cells });
        }
        host.bossGain(2);
      }
      wait -= dt;
      if (wait > 0 || made >= CHARGE.total) return;
      wait += every;
      const taken = new Set(live.map(c => key(...c.at)));
      const at = shuffled(freeSquares(host).filter(s => !taken.has(key(...s))), random)[0];
      if (at) live.push({ id: "c" + made++, at, left: fuse });
    },
    click(id) {
      if (live.some(c => c.id === id)) calmed++;
      live = live.filter(c => c.id !== id);
    },
    word() { live.shift(); },
    over: () => made >= CHARGE.total && live.length === 0,
    left: () => (CHARGE.total - calmed - struck) / CHARGE.total,
    windows: () => live.map(c => ({ id: c.id, colour: 0, ...spot(host, c.at), kind: "charge", glyph: "⚡" })),
    marks: () => [{ kind: "bolt", cells: live.map(c => c.at) }],
    chip: () => `⚡ Charged ×${live.length} · Calmed ×${calmed} · Struck ×${struck}`,
    gauge: () => (live.length ? { label: "Lightning Soon", fill: Math.min(...live.map(c => c.left)) / fuse, hot: live.some(c => c.left < 1.5) } : null),
  };
}

// ---- Sir Squall: a tornado roams the board, lifting letters and putting some down elsewhere ----
export const TWISTER = { hits: 3, every: 1.3, keeps: 3, speed: 0.24 };
function tornado({ host, random, happened, level = 0 }: Setup): Effect {
  const every = Math.max(0.8, TWISTER.every - 0.15 * level);
  let x = random(), y = random(), vx = TWISTER.speed, vy = TWISTER.speed * 0.7;
  let wait = every, turn = 2, hits = 0;
  let carried: { at: Square; letter: string }[] = [];
  let gone = false;
  return {
    ...base,
    start() {},
    step(dt) {
      if (gone) return;
      turn -= dt;
      if (turn <= 0) {
        turn += 1.5 + random() * 1.5;
        const a = random() * Math.PI * 2, s = TWISTER.speed * (0.7 + random() * 0.6);
        vx = Math.cos(a) * s;
        vy = Math.sin(a) * s;
      }
      x += vx * dt;
      y += vy * dt;
      if (x < 0 || x > 1) { vx = -vx; x = Math.max(0, Math.min(1, x)); }
      if (y < 0 || y > 1) { vy = -vy; y = Math.max(0, Math.min(1, y)); }
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      const n = host.size - 1, under: Square = [Math.round(y * n), Math.round(x * n)];
      const done = completeSquares(host);
      const letter = host.letters()[under[0]]?.[under[1]];
      if (letter && !host.locked(...under) && !done.has(key(...under))) {
        host.set([[under[0], under[1], ""]]);
        carried.push({ at: under, letter });
        happened({ type: "took", cells: [under] });
      }
      // past what it keeps, it drops the oldest on a square somewhere else
      if (carried.length > TWISTER.keeps) {
        const drop = carried.shift()!;
        const empty = shuffled(freeSquares(host).filter(([r, c]) => !host.letters()[r]![c]), random)[0];
        if (empty) {
          host.set([[empty[0], empty[1], drop.letter]]);
          happened({ type: "gave", cells: [empty] });
        }
      }
    },
    click() {
      if (gone || ++hits < TWISTER.hits) return;
      gone = true;
      // what it still holds goes back where it was found
      const back = carried.filter(({ at }) => !host.letters()[at[0]]![at[1]] && !host.locked(...at));
      host.set(back.map(({ at, letter }) => [at[0], at[1], letter]));
      if (back.length) happened({ type: "gave", cells: back.map(b => b.at) });
      carried = [];
    },
    over: () => gone,
    left: () => (gone ? 0 : 1 - hits / TWISTER.hits),
    windows: () => (gone ? [] : [{ id: "twister", colour: 0, x, y, kind: "twister", glyph: "🌪️" }]),
    marks: () => [],
    chip: () => `🌪️ Tornado · Holding ${carried.length} · ${TWISTER.hits - hits} Clicks Left`,
  };
}

// ---- The Sphinx: a sandglass drains, and hieroglyphs cover what you've not yet solved ----
export const SAND = { run: 7, quicker: 0.8 };
function sandglass({ host, happened, level = 0 }: Setup): Effect {
  const run = Math.max(4, SAND.run - SAND.quicker * level);
  let glass = 1, buried = 0, flips = 0;
  const unsolved = () => loose(host);
  return {
    ...base,
    start() {},
    step(dt) {
      glass -= dt / run;
      if (glass > 0) return;
      glass = 1;
      // the row with the most loose letters goes under the sand
      const open = unsolved();
      const rows = new Map<number, Square[]>();
      for (const s of open) rows.set(s[0], [...(rows.get(s[0]) ?? []), s]);
      const row = [...rows.values()].sort((a, b) => b.length - a.length)[0];
      if (!row) return;
      host.set(row.map(([r, c]) => [r, c, ""]));
      buried++;
      happened({ type: "took", cells: row });
    },
    word() { glass = 1; flips++; },
    left: () => 1,
    marks: () => [{ kind: "hiero", cells: unsolved() }],
    chip: () => `⏳ Sandglass ${Math.ceil(glass * run)}s · Buried ×${buried} · Flipped ×${flips}`,
    gauge: () => ({ label: "Sandglass", fill: glass, hot: glass < 0.25 }),
  };
}

// ---- Glitch: the screen crashes, you click the reboot keys in order, then invaders come ----
export const CRASH = { keys: 4, invaders: 8, every: 1.2, fall: 0.11 };
function crash({ host, random, happened, level = 0 }: Setup): Effect {
  const total = CRASH.invaders + 2 * level, every = Math.max(0.7, CRASH.every - 0.15 * level);
  let phase: "crash" | "invade" = "crash";
  let next = 1, order = shuffled([1, 2, 3, 4], random);
  let invaders: { id: string; x: number; y: number }[] = [];
  let made = 0, shot = 0, landed = 0, wait = 0;
  const keys = order.map((n, i) => ({ n, x: 0.12 + 0.76 * (i / (CRASH.keys - 1)), y: 0.2 + 0.6 * (((i * 7) % 5) / 4) }));
  return {
    ...base,
    start() {},
    step(dt) {
      if (phase === "crash") return;
      for (const i of invaders) i.y += CRASH.fall * dt;
      for (const i of invaders.filter(v => v.y >= 1)) {
        invaders = invaders.filter(v => v !== i);
        landed++;
        const hit = shuffled(loose(host), random)[0];
        if (hit) {
          host.set([[hit[0], hit[1], ""]]);
          happened({ type: "took", cells: [hit] });
        }
        host.bossGain(1);
      }
      wait -= dt;
      if (wait <= 0 && made < total) {
        wait += every;
        invaders.push({ id: "i" + made++, x: 0.05 + random() * 0.9, y: 0 });
      }
    },
    click(id) {
      if (phase === "crash") {
        const n = Number(id.slice(1));
        if (n === next) next++;
        else next = 1;
        if (next > CRASH.keys) {
          phase = "invade";
          happened({ type: "gave", cells: [] });
        }
        return;
      }
      if (invaders.some(i => i.id === id)) shot++;
      invaders = invaders.filter(i => i.id !== id);
    },
    why: "Crashed! Click the reboot keys 1 to 4 in order",
    blocks: (r, c) => phase === "crash" && !host.locked(r, c),
    over: () => phase === "invade" && made >= total && invaders.length === 0,
    left: () => (phase === "crash" ? 1 : 1 - shot / total),
    windows: () => (phase === "crash"
      ? keys.filter(k => k.n >= next).map(k => ({ id: "k" + k.n, colour: 0, x: k.x, y: k.y, kind: "key", glyph: String(k.n) }))
      : invaders.map(i => ({ id: i.id, colour: 0, x: i.x, y: i.y, kind: "invader", glyph: "👾" }))),
    marks: () => [],
    chip: () => (phase === "crash" ? `🕹️ System Crashed · Reboot Key ${Math.min(next, CRASH.keys)}` : `👾 Invaders ×${invaders.length} · Shot ×${shot} · Landed ×${landed}`),
    gauge: () => (phase === "crash" ? { label: `Reboot ${next - 1}/${CRASH.keys}`, fill: (next - 1) / CRASH.keys } : null),
  };
}

// ---- The Giant Squirrel: a stampede crosses the board, kicking letters off and carrying some away ----
export const STAMPEDE = { runners: 5, every: 1.8, cross: 2.4, carry: 0.5 };
function stampede({ host, random, happened, level = 0 }: Setup): Effect {
  const total = STAMPEDE.runners + level, every = Math.max(1.1, STAMPEDE.every - 0.2 * level);
  let runners: { id: string; row: number; x: number; dir: 1 | -1; loot: { at: Square; letter: string }[]; kicked: number }[] = [];
  let made = 0, scared = 0, wait = 0.8, lost = 0, carry: number = STAMPEDE.carry;
  return {
    ...base,
    start() {},
    // a squirrel snatches the mouse cursor as it passes; on a touch screen it takes every letter it kicks instead
    pointer: "snatch" as const,
    touch(on) { carry = on ? 1 : STAMPEDE.carry; },
    step(dt) {
      for (const run of [...runners]) {
        const before = run.x;
        run.x += run.dir * dt / STAMPEDE.cross;
        const n = host.size - 1;
        // each column it passes: a kick
        for (let c = 0; c <= n; c++) {
          const at = c / n;
          if (run.kicked >= 2 || !(run.dir > 0 ? before < at && run.x >= at : before > at && run.x <= at)) continue;
          const letter = host.letters()[run.row]?.[c];
          if (!letter || host.locked(run.row, c) || completeSquares(host).has(key(run.row, c))) continue;
          host.set([[run.row, c, ""]]);
          run.kicked++;
          if (random() < carry) run.loot.push({ at: [run.row, c], letter });
          happened({ type: "took", cells: [[run.row, c]] });
        }
        if (run.x < -0.1 || run.x > 1.1) {
          runners = runners.filter(v => v !== run);
          lost += run.loot.length;
          if (run.loot.length) host.bossGain(run.loot.length);
        }
      }
      wait -= dt;
      if (wait > 0 || made >= total) return;
      wait += every;
      const dir = random() < 0.5 ? 1 : -1;
      runners.push({ id: "s" + made++, row: Math.floor(random() * host.size), x: dir > 0 ? 0 : 1, dir, loot: [], kicked: 0 });
    },
    click(id) {
      const run = runners.find(v => v.id === id);
      if (!run) return;
      scared++;
      runners = runners.filter(v => v !== run);
      const back = run.loot.filter(({ at }) => !host.letters()[at[0]]![at[1]] && !host.locked(...at));
      host.set(back.map(({ at, letter }) => [at[0], at[1], letter]));
      if (back.length) happened({ type: "gave", cells: back.map(b => b.at) });
    },
    over: () => made >= total && runners.length === 0,
    left: () => (total - made + runners.length) / total,
    windows: () => runners.map(v => ({ id: v.id, colour: 0, x: Math.max(0, Math.min(1, v.x)), y: v.row / Math.max(1, host.size - 1), kind: "runner", glyph: "🐿️" })),
    marks: () => [],
    chip: () => `🐿️ Stampede ×${runners.length} · Scared Off ×${scared} · Stolen ×${lost}`,
  };
}

// ---- Poseidon: the deep. The air runs out unless you keep solving ----
export const AIR = { run: 11, breath: 0.4, letter: 0.04, loss: 8, quicker: 1 };
function deep({ host, happened, level = 0 }: Setup): Effect {
  const run = Math.max(6, AIR.run - AIR.quicker * level);
  let air = 1, drowned = false, words = 0;
  return {
    ...base,
    start() {},
    step(dt) {
      if (drowned) return;
      air -= dt / run;
      if (air > 0) return;
      air = 0;
      drowned = true;
      host.bossGain(AIR.loss);
      happened({ type: "took", cells: [] });
    },
    typed(r, c) { if (right(host, r, c)) air = Math.min(1, air + AIR.letter); },
    word() { air = Math.min(1, air + AIR.breath); words++; },
    over: () => drowned,
    left: () => air,
    // the water stands over the bottom rows as the air runs low
    marks: () => {
      const rows = Math.floor((1 - air) * host.size * 0.6);
      return [{ kind: "water", cells: openSquares(host).filter(([r]) => r >= host.size - rows) }];
    },
    chip: () => (drowned ? "🔱 Out of Air" : `🔱 Air ${Math.round(air * 100)}% · Words ×${words}`),
    gauge: () => ({ label: `Air ${Math.round(air * 100)}%`, fill: air, hot: air < 0.3 }),
  };
}

// ---- The Lava Beast: boulders burst into lava that drains down the board, deleting letters ----
export const CAVEIN = { boulder: 2.6, drip: 1.1, most: 5 };
function cavein({ host, random, happened, level = 0 }: Setup): Effect {
  const boulder = Math.max(1.6, CAVEIN.boulder - 0.3 * level), drip = Math.max(0.7, CAVEIN.drip - 0.1 * level);
  let puddles: { r: number; c: number }[] = [];
  let wait = 1, tick = drip, cooled = 0;
  const erase = (r: number, c: number) => {
    const done = completeSquares(host);
    if (host.locked(r, c) || done.has(key(r, c)) || !host.letters()[r]![c]) return;
    host.set([[r, c, ""]]);
    happened({ type: "took", cells: [[r, c]] });
  };
  return {
    ...base,
    start() {},
    step(dt) {
      tick -= dt;
      if (tick <= 0) {
        tick += drip;
        for (const p of puddles) { p.r++; if (p.r < host.size) erase(p.r, p.c); }
        puddles = puddles.filter(p => p.r < host.size);
      }
      wait -= dt;
      if (wait > 0 || puddles.length >= CAVEIN.most) return;
      wait += boulder;
      const at = shuffled(freeSquares(host).filter(([r]) => r < host.size - 1), random)[0];
      if (!at) return;
      puddles.push({ r: at[0], c: at[1] });
      erase(at[0], at[1]);
    },
    word() { const gone = puddles.splice(0, 2); cooled += gone.length; if (gone.length) happened({ type: "broke", cells: gone.map(p => [p.r, p.c] as Square) }); },
    left: () => puddles.length / CAVEIN.most,
    marks: () => [{ kind: "lava", cells: puddles.filter(p => p.r < host.size).map(p => [p.r, p.c] as Square).filter(([r, c]) => host.solution()[r]![c] !== ".") }],
    chip: () => `🪨 Lava ×${puddles.length} · Cooled ×${cooled}`,
  };
}

// ---- The Cursed Angel: Revelation, short versions of three other pages, then Judgment ----
export const REVEAL = { each: 5, rows: 4, warn: 1.2, gap: 1 };
function revelation(setup: Setup): Effect {
  const { host, random, happened } = setup;
  const subs = [swallow(setup), fork(setup), overdue(setup)];
  let stage = 0, clock = 0, rows: number[] = [], struck = 0, wait = 0;
  const current = () => (stage < subs.length ? subs[stage]! : null);
  subs[0]!.start();
  const strikes = () => REVEAL.rows;
  return {
    ...base,
    start() {},
    step(dt) {
      const sub = current();
      if (sub) {
        sub.step(dt);
        clock += dt;
        if (clock < REVEAL.each) return;
        clock = 0;
        stage++;
        if (stage < subs.length) { subs[stage]!.start(); return; }
        // Judgment: the rows with the most of your letters
        const letters = host.letters();
        const weight = (r: number) => letters[r]!.filter(Boolean).length;
        rows = shuffled(Array.from({ length: host.size }, (_, r) => r), random).sort((a, b) => weight(b) - weight(a)).slice(0, strikes());
        wait = REVEAL.warn;
        return;
      }
      wait -= dt;
      if (wait > 0 || !rows.length) return;
      const row = rows.shift()!;
      const hit = freeSquares(host).filter(([r, c]) => r === row && host.letters()[r]![c]);
      if (hit.length) { host.set(hit.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: hit }); }
      struck++;
      wait = REVEAL.warn + REVEAL.gap;
    },
    word(word) {
      const sub = current();
      if (sub) { sub.word(word); return; }
      // a finished word turns the next strike aside
      if (rows.length) { rows.shift(); happened({ type: "broke", cells: word.cells }); }
    },
    typed(r, c, letter) { current()?.typed?.(r, c, letter); },
    click(id) { current()?.click?.(id); },
    blocks: (r, c) => current()?.blocks(r, c) ?? false,
    speed: () => current()?.speed() ?? 1.15,
    windows: () => current()?.windows?.() ?? [],
    gauge: () => current()?.gauge?.() ?? null,
    over: () => stage >= subs.length && rows.length === 0,
    left: () => (stage < subs.length ? 1 - (stage + clock / REVEAL.each) / (subs.length + 1) : rows.length / strikes() / (subs.length + 1)),
    why: "Revelation! Finish a word to turn it aside",
    marks: () => (current() ? current()!.marks() : [{ kind: "bolt", cells: rows.length ? openSquares(host).filter(([r]) => r === rows[0]) : [] }]),
    chip: () => (current() ? `🌟 Revelation ${stage + 1}/3 · ${current()!.chip()}` : `🌟 Judgment · ${rows.length} Rows Left · Struck ×${struck}`),
  };
}

// ---- The Void: finished words are dragged into orbit, and come back turned ----
export const UNWRITE = { first: 3, every: 4, orbit: 5 };
function horizon({ host, history, happened, level = 0 }: Setup): Effect {
  const every = Math.max(2.5, UNWRITE.every - 0.75 * level);
  let wait = Math.max(1.5, UNWRITE.first - 0.75 * level);
  const taken: { cells: [number, number, string][]; age: number }[] = [];      // newest last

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
      // what has been in orbit long enough comes back, every letter one square along
      for (const t of [...taken]) {
        t.age += dt;
        if (t.age < UNWRITE.orbit) continue;
        taken.splice(taken.indexOf(t), 1);
        const turned = t.cells.map(([r, c], i) => [r, c, t.cells[(i + t.cells.length - 1) % t.cells.length]![2]] as [number, number, string]);
        const empty = turned.filter(([r, c]) => !host.letters()[r]![c] && !host.locked(r, c));
        host.set(empty);
        happened({ type: "gave", cells: empty.map(([r, c]) => [r, c] as Square) });
      }
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      const word = next();
      if (!word) return;
      taken.push({ cells: word, age: 0 });
      host.set(word.map(([r, c]) => [r, c, ""]));
      happened({ type: "took", cells: word.map(([r, c]) => [r, c] as Square) });
    },
    word() {
      wait = every;                                 // the next one is stopped
      const back = taken.pop();
      if (!back) return;
      const empty = back.cells.filter(([r, c]) => !host.letters()[r]![c]);
      host.set(empty);
      happened({ type: "gave", cells: empty.map(([r, c]) => [r, c] as Square) });
    },
    marks: () => [{ kind: "gone", cells: taken.flatMap(t => t.cells.map(([r, c]) => [r, c] as Square)).filter(([r, c]) => !host.letters()[r]![c]) }],
    chip: () => `🌠 In Orbit ×${taken.length} · Next in ${Math.max(1, Math.ceil(wait))}s`,
  };
}


// ---- Magma Wyrm: rocks fall on marked squares ----
export const ROCKS = 6;
function eruption({ host, random, happened, level = 0 }: Setup): Effect {
  const rocks = ROCKS + 2 * level;
  let waiting: Square[] = [];
  const held: Square[] = [];
  let wait = 0, every = Math.max(1, 1.6 - 0.2 * level);
  const shielded = ([r, c]: Square) => held.some(h => key(...h) === key(r, c) || near(h).some(n => key(...n) === key(r, c)));
  const holds = () => {
    for (const [r, c] of [...waiting]) {
      if (!right(host, r, c)) continue;
      waiting = waiting.filter(w => key(...w) !== key(r, c));
      held.push([r, c]);
      happened({ type: "broke", cells: [[r, c]] });
    }
  };
  return {
    ...base,
    start() {
      const done = completeSquares(host);
      const free = openSquares(host).filter(([r, c]) => !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c));
      waiting = shuffled(free, random).slice(0, rocks);
      wait = every * 2;                           // time to get to the first ones
    },
    step(dt) {
      holds();
      wait -= dt;
      if (wait > 0 || !waiting.length) return;
      wait += every;
      const at = waiting.shift()!;
      const done = completeSquares(host), open = openSquares(host).map(([r, c]) => key(r, c));
      const hit = [at, ...near(at)].filter(([r, c]) => open.includes(key(r, c)) && host.letters()[r]![c]
        && !host.locked(r, c) && !done.has(key(r, c)) && !shielded([r, c]));
      host.set(hit.map(([r, c]) => [r, c, ""]));
      happened({ type: "took", cells: hit.length ? hit : [at] });
    },
    over: () => waiting.length === 0,
    left: () => waiting.length / rocks,
    marks: () => [{ kind: "rock", cells: waiting }, { kind: "held", cells: held }],
    chip: () => `🌋 Rocks ×${waiting.length}`,
  };
}

// ---- Magma Wyrm: rising lava and a meteor shower, together ----
// Lava climbs the board from the bottom edge a row at a time and wipes what it covers; squares under it can't be typed.
// Meteors are marked, then land: a right letter in a marked square makes it hold. Each right word you finish cools the lava
// by a row and turns the oldest meteor aside. The lava stops short of the top (never more than 40% of the rows), so there
// is always a free part of the board to finish a word in.
export const MAGMA = { rise: 3, meteor: 2.4, fall: 1.8, most: 3 };
function magma({ host, random, happened, level = 0 }: Setup): Effect {
  const n = host.size, deepest = Math.max(1, Math.floor(n * 0.4));
  const rise = Math.max(1.6, MAGMA.rise - 0.3 * level), every = Math.max(1.2, MAGMA.meteor - 0.25 * level);
  let rows = 0, climb = rise, wait = every * 0.6;
  const coming: { at: Square; left: number }[] = [];
  const held: Square[] = [];
  const covered = (r: number) => r >= n - rows;
  const loose = ([r, c]: Square, done: Set<string>) =>
    host.letters()[r]![c] && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c);
  const shielded = ([r, c]: Square) => held.some(h => key(...h) === key(r, c) || near(h).some(m => key(...m) === key(r, c)));
  function meteor() {
    const done = completeSquares(host);
    const free = openSquares(host).filter(([r, c]) => !covered(r) && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c)
      && !coming.some(m => key(...m.at) === key(r, c)));
    const at = shuffled(free, random)[0];
    if (at) coming.push({ at, left: MAGMA.fall });
  }
  return {
    ...base,
    start() { meteor(); },
    step(dt) {
      // the lava climbs
      climb -= dt;
      if (climb <= 0 && rows < deepest) {
        climb += rise;
        rows++;
        const done = completeSquares(host);
        const hit = openSquares(host).filter(([r, c]) => r === n - rows && host.letters()[r]![c] && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c));
        if (hit.length) { host.set(hit.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: hit }); }
      }
      // a marked square filled rightly in time holds
      for (const m of [...coming]) {
        if (right(host, ...m.at)) { coming.splice(coming.indexOf(m), 1); held.push(m.at); happened({ type: "broke", cells: [m.at] }); }
      }
      // meteors count down and land
      for (const m of [...coming]) {
        m.left -= dt;
        if (m.left > 0) continue;
        coming.splice(coming.indexOf(m), 1);
        const done = completeSquares(host), open = openSquares(host).map(([r, c]) => key(r, c));
        const hit = [m.at, ...near(m.at)].filter(p => open.includes(key(...p)) && loose(p, done) && !shielded(p));
        if (hit.length) host.set(hit.map(([r, c]) => [r, c, ""]));
        happened({ type: "took", cells: hit.length ? hit : [m.at] });
      }
      wait -= dt;
      if (wait <= 0) { wait += every; if (coming.length < MAGMA.most) meteor(); }
    },
    word() {
      if (rows > 0) { rows--; happened({ type: "broke", cells: openSquares(host).filter(([r]) => r === n - rows - 1) }); }
      const turned = coming.shift();
      if (turned) happened({ type: "broke", cells: [turned.at] });
    },
    why: "Lava! Finish a word higher up to cool it",
    blocks: (r, c) => covered(r) && !right(host, r, c) && !host.locked(r, c),
    left: () => (rows + coming.length) / (deepest + MAGMA.most),
    marks: () => [
      { kind: "magmalava", cells: openSquares(host).filter(([r]) => covered(r)) },
      { kind: "rock", cells: coming.map(m => m.at) },
      { kind: "held", cells: held },
    ],
    magma: () => ({ rows, coming: coming.map(m => ({ at: m.at, left: m.left, of: MAGMA.fall })) }),
    chip: () => `🌋 Lava ${rows}/${deepest} · Meteors ×${coming.length}`,
  };
}

// ---- The Phantom Librarian: every key is noise, and a ghostly hand takes finished words ----
// Noise Meter: each key fills it; full, a shriek blows every unfinished letter off the board. Overdue: every few seconds a
// ghostly hand takes a finished word and gives it to the boss; finishing a word slaps the hand away once.
export const NOISE = { perKey: 0.07, hush: 0.3, decay: 0.03 };
export const HAND = { every: 4 };
export const STAMP = HAND.every;
function overdue({ host, random, happened, level = 0 }: Setup): Effect {
  const perKey = NOISE.perKey + 0.01 * level, every = Math.max(2.5, HAND.every - 0.5 * level);
  let noise = 0, wait = every, slapped = false, taken = 0, shrieks = 0;
  // a finished word the hand may take: none of its squares is locked
  const finished = () => host.words().filter(w => isComplete(host, w) && w.cells.every(([r, c]) => !host.locked(r, c)));
  return {
    ...base,
    lasts: undefined,
    start() {},
    typed() {
      noise += perKey;
      if (noise < 1) return;
      noise = 0;
      shrieks++;
      const hit = loose(host);
      if (hit.length) { host.set(hit.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: hit }); }
    },
    step(dt) {
      noise = Math.max(0, noise - NOISE.decay * dt);
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      if (slapped) { slapped = false; return; }
      const word = shuffled(finished(), random)[0];
      if (!word) return;
      host.set(word.cells.map(([r, c]) => [r, c, ""]));
      host.bossGain(Math.ceil(word.cells.length / 2));
      taken++;
      happened({ type: "took", cells: word.cells });
    },
    word() {
      slapped = true;
      noise = Math.max(0, noise - NOISE.hush);
    },
    // the finished words are the ones the hand can reach
    marks: () => [{ kind: "overdue", cells: finished().flatMap(w => w.cells) }],
    chip: () => `📚 Noise ${Math.round(noise * 100)}%${slapped ? " · Hand Slapped" : ""}${taken ? ` · Taken ×${taken}` : ""}${shrieks ? ` · Shrieks ×${shrieks}` : ""}`,
    gauge: () => ({ label: `Noise ${Math.round(noise * 100)}%`, fill: noise, hot: noise > 0.8 }),
  };
}

// ---- The Ringmaster: a hall of mirrors, the quarters keep trading places ----
/** The corner block a square is in (0 to 3, left to right then down), or -1: an odd board's middle row and column
 *  belong to none and stay where they are, so the four blocks are the same size. */
export function quarterOf(size: number, r: number, c: number): number {
  const half = Math.floor(size / 2), side = (n: number) => (n < half ? 0 : n >= size - half ? 1 : -1);
  return side(r) < 0 || side(c) < 0 ? -1 : side(r) * 2 + side(c);
}
export const MIRRORS = { every: 5 };
function bigtop({ host, random, happened, level = 0 }: Setup): Effect {
  const places = [0, 1, 2, 3];
  const every = Math.max(3, MIRRORS.every - level);
  let owed = 0, wait = every;                                   // a later time needs two words to send a quarter home
  const away = () => places.filter((p, q) => p !== q).length;
  return {
    ...base,
    start() {
      // every quarter away from home: one loop through all four
      const order = shuffled([0, 1, 2, 3], random);
      order.forEach((q, i) => { places[q] = order[(i + 1) % 4]!; });
    },
    step(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      // the quarters still away trade again: which board is the real one changes
      const gone = [0, 1, 2, 3].filter(q => places[q] !== q);
      if (gone.length < 2) return;
      const was = gone.map(q => places[q]!);
      const order = shuffled(was, random);
      gone.forEach((q, i) => { places[q] = order[i]!; });
    },
    word(word) {
      const q = places.findIndex((p, i) => p !== i);
      if (q < 0) return;
      if (level && owed++ % 2 === 0) return;
      places[places.indexOf(q)] = places[q]!;       // whoever sat in its home takes its place
      places[q] = q;
      happened({ type: "gave", cells: word.cells });
    },
    places: () => places,
    over: () => away() === 0,
    left: () => away() / 4,
    // a numbered flag on each quarter that's away
    marks: () => places.flatMap((p, q) => {
      const flag = p === q ? undefined : openSquares(host).find(([r, c]) => quarterOf(host.size, r, c) === q);
      return flag ? [{ kind: "flag" + (q + 1), cells: [flag] }] : [];
    }),
    chip: () => `🎪 Mirrors ×${away()} · Change in ${Math.max(1, Math.ceil(wait))}s`,
  };
}

// ---- Mega Unit X: the rows ride a belt ----
export const BELT = { every: 3, jam: 6 };
/** Auto-Correct: every this many letters you type, the next is "corrected" into a wrong one. */
export const CORRECT = { every: 5 };
const wrongFor = (right: string) => String.fromCharCode(65 + ((right.charCodeAt(0) - 65 + 1 + ((right.charCodeAt(0) * 7) % 5)) % 26));
function belt({ host, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.5, BELT.every - 0.5 * level), jam = Math.max(3, BELT.jam - level);
  const corrects = Math.max(3, CORRECT.every - level);
  let typed = 0, fixed = 0;
  const shifts = Array.from({ length: host.size }, () => 0);
  const home = new Set<number>();
  let wait = every, jammed = 0;
  return {
    ...base,
    start() {},
    step(dt) {
      if (jammed > 0) { jammed -= dt; return; }
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      shifts.forEach((s, r) => { if (!home.has(r)) shifts[r] = (s + 1) % host.size; });
    },
    typed(r, c, letter) {
      // Auto-Correct: a right letter, every few keys, turns into another
      if (host.locked(r, c) || letter !== host.solution()[r]![c]) return;
      if (++typed % corrects !== 0) return;
      host.set([[r, c, wrongFor(letter)]]);
      fixed++;
      happened({ type: "took", cells: [[r, c]] });
    },
    word(word) {
      typed = 0;
      // an Across word frees its own row; a Down word the first of its rows still riding
      const row = word.cells.map(([r]) => r).find(r => !home.has(r));
      jammed = jam;
      if (row === undefined) return;
      home.add(row);
      shifts[row] = 0;
      happened({ type: "gave", cells: word.cells });
    },
    shifts: () => shifts,
    over: () => home.size === host.size,
    left: () => 1 - home.size / host.size,
    marks: () => [{ kind: "belt", cells: openSquares(host).filter(([r]) => !home.has(r)) }],
    chip: () => (jammed > 0 ? `⚙️ Belt Jammed ${Math.ceil(jammed)}s` : "⚙️ Belt Running") + ` · Auto-Correct ${typed % corrects}/${corrects}` + (fixed ? ` ×${fixed}` : ""),
    gauge: () => ({ label: `Auto-Correct ${typed % corrects}/${corrects}`, fill: (typed % corrects) / corrects, hot: typed % corrects === corrects - 1 }),
  };
}

// ---- The Sandworm: you are in its belly, and the board is digested from the edges ----
// Swallowed: every few seconds the outermost ring of squares still standing is digested (letters gone, no typing). Each
// finished word spits the newest ring back out, empty. The ring is counted from the board's edge inward.
export const DIGEST = { every: 3.2, first: 2, faster: 0.4 };
function swallow({ host, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.8, DIGEST.every - DIGEST.faster * level);
  const open = openSquares(host);
  const ringOf = ([r, c]: Square) => Math.min(r, c, host.size - 1 - r, host.size - 1 - c);
  const depth = Math.max(...open.map(ringOf)) + 1;
  let rings = 0, wait = DIGEST.first, begun = false, spat = 0;
  const gone = () => open.filter(s => ringOf(s) < rings && !host.locked(...s));
  return {
    ...base,
    start() {},
    step(dt) {
      wait -= dt;
      if (wait > 0 || rings >= depth) return;
      wait += every;
      const cells = open.filter(s => ringOf(s) === rings && !host.locked(...s));
      rings++;
      begun = true;
      const letters = cells.filter(([r, c]) => host.letters()[r]![c]);
      if (letters.length) {
        host.set(letters.map(([r, c]) => [r, c, ""]));
        happened({ type: "took", cells: letters });
      }
    },
    word() {
      if (rings === 0) return;
      rings--;
      spat++;
      happened({ type: "gave", cells: open.filter(s => ringOf(s) === rings) });
    },
    why: "Swallowed! Finish a word to spit the ring back out",
    blocks: (r, c) => gone().some(t => key(...t) === key(r, c)),
    over: () => begun && rings === 0,
    left: () => rings / depth,
    marks: () => [{ kind: "swallowed", cells: gone() }],
    chip: () => `🐛 Digested ${rings}/${depth} · Spat Out ×${spat}`,
    gauge: () => ({ label: `Digested ${rings}/${depth}`, fill: rings / depth, hot: rings >= depth - 1 }),
  };
}

// ---- Supercharged Glitch: windows keep opening ----
export const WINDOWS = { every: 2, colours: 3 };
/** Overclock: the longer it runs, the faster the windows open, and every window open makes the boss faster. */
export const OVERCLOCK = { perWindow: 0.1, most: 0.6, quicker: 0.05 };
function fork({ random, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1, WINDOWS.every - 0.3 * level);
  let open: Popup[] = [];
  let wait = 0, made = 0, running = 0;
  const heat = () => Math.min(OVERCLOCK.most, open.length * OVERCLOCK.perWindow);
  return {
    ...base,
    start() {},
    speed: () => 1 + heat(),
    step(dt) {
      running += dt;
      wait -= dt;
      if (wait > 0) return;
      wait += Math.max(0.7, every - running * OVERCLOCK.quicker);
      open.push({ id: "w" + made, colour: made % WINDOWS.colours, x: random(), y: random() });
      made++;
    },
    click(id) { open = open.filter(w => w.id !== id); },
    word(word) {
      // the colour with the most windows open
      const count = (colour: number) => open.filter(w => w.colour === colour).length;
      const most = [...open].sort((a, b) => count(b.colour) - count(a.colour))[0];
      if (!most) return;
      open = open.filter(w => w.colour !== most.colour);
      happened({ type: "broke", cells: word.cells });
    },
    windows: () => open,
    marks: () => [],
    chip: () => `💣 Windows ×${open.length} · Overclock ×${(1 + heat()).toFixed(1)}`,
    gauge: () => ({ label: `Overclock ×${(1 + heat()).toFixed(1)}`, fill: heat() / OVERCLOCK.most, hot: heat() >= OVERCLOCK.most }),
  };
}

/** The most steps harder an ultimate gets: its third time in one fight is as hard as it gets. */
export const HARDER = 2;

// ---- Dragon Armada: the Magma Wyrm's dragons strafe the board in pairs, then breathe as one into its middle -------
export const ARMADA = { seconds: 30, omen: 3, again: 10, dive: 4.2, gap: 1.7, climax: 22.8, blast: 26.4, hits: 3, elder: 4 };
export interface Dragon { id: string; line: number; down: boolean; dir: 1 | -1; start: number; hp: number; cooled: boolean; cooledAt: number; done: number }
export interface Armada { t: number; size: number; dragons: Dragon[]; elder: { hp: number; down: boolean; blown: boolean; from: number; to: number } }

/** Where a dragon's head is along its line, in squares (it enters two squares out and leaves two past the far side). */
export const headOf = (d: Dragon, t: number, size: number) => -2.5 + Math.max(0, Math.min(1, (t - d.start) / ARMADA.dive)) * (size + 6);
/** The square `i` steps along a dragon's line. */
export const along = (d: Dragon, i: number, size: number): Square => {
  const at = d.dir === 1 ? i : size - 1 - i;
  return d.down ? [at, d.line] : [d.line, at];
};

function armada({ host, random, happened, strength, level = 0 }: Setup): Effect {
  const size = host.size;
  const count = Math.max(3, Math.min(8, Math.round(6 * strength) + level));
  const scorched = new Set<string>();
  let t = 0;
  // the lines with the most of your letters, rows and columns turn about, so a pair crosses
  const load = (down: boolean, line: number) => [...Array(size).keys()].filter(i => {
    const [r, c] = down ? [i, line] : [line, i];
    return !!host.letters()[r]![c] && host.solution()[r]![c] !== ".";
  }).length + random() * 0.5;
  const lines = [false, true].map(down => [...Array(size).keys()].sort((a, b) => load(down, b) - load(down, a)));
  // two waves: the second is a little smaller, comes ten seconds later and takes the next lines along
  const waves = [{ n: count, offset: 0, id: "d", shift: 0 }, { n: Math.max(3, Math.ceil(count * 0.67)), offset: ARMADA.again, id: "e", shift: Math.ceil(count / 2) }];
  const dragons: Dragon[] = waves.flatMap(w => [...Array(w.n).keys()].map(i => ({
    id: w.id + i, down: i % 2 === 1, line: lines[i % 2]![(Math.floor(i / 2) + w.shift) % size]!, dir: random() < 0.5 ? 1 : -1,
    start: ARMADA.omen + w.offset + Math.floor(i / 2) * ARMADA.gap * (8 / Math.max(6, count)) + (i % 2) * 0.55, hp: ARMADA.hits, cooled: false, cooledAt: 0, done: -1,
  })));
  const elder = { hp: ARMADA.elder, down: false, blown: false, from: ARMADA.climax, to: ARMADA.blast };

  function burn(cells: Square[]) {
    const solution = host.solution(), letters = host.letters();
    const open = cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && solution[r]![c] !== ".");
    open.forEach(([r, c]) => scorched.add(key(r, c)));
    const taken = open.filter(([r, c]) => !!letters[r]![c] && !host.locked(r, c));
    if (!taken.length) return;
    host.set(taken.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: taken });
  }
  function hit(id: string) {
    if (id === "elder") {
      if (elder.down || elder.blown || t < elder.from) return;
      if (--elder.hp <= 0) { elder.down = true; happened({ type: "broke", cells: [] }); }
      return;
    }
    const d = dragons.find(x => x.id === id);
    if (!d || d.cooled || t < d.start - 0.3 || t > d.start + ARMADA.dive) return;
    if (--d.hp <= 0) { d.cooled = true; d.cooledAt = t; happened({ type: "broke", cells: [] }); }
  }

  return {
    lasts: ARMADA.seconds,
    start() { host.say("Rise, all of you. Burn it!"); },
    step(dt) {
      t += dt;
      for (const d of dragons) {
        if (d.cooled || t < d.start) continue;
        // the flame reaches a square and a half past the snout
        const reach = Math.min(size - 1, Math.floor(headOf(d, t, size) + 1.6));
        while (d.done < reach) burn([along(d, ++d.done, size)]);
      }
      if (!elder.down && !elder.blown && t >= elder.to) {
        elder.blown = true;
        const half = size >= 7 ? 2 : 1, mid = Math.floor(size / 2), cells: Square[] = [];
        for (let r = mid - half; r <= mid + half; r++) for (let c = mid - half; c <= mid + half; c++) cells.push([r, c]);
        burn(cells);
      }
    },
    // a finished word cools the dragon that's diving (or weakens the elder)
    word() {
      const live = dragons.find(d => !d.cooled && t >= d.start && t <= d.start + ARMADA.dive);
      hit(live ? live.id : "elder");
    },
    click: hit,
    blocks: () => false,
    speed: () => 1.2,
    over: () => false,
    marks: () => [{ kind: "scorch", cells: [...scorched].map(squareOf) }],
    chip: () => (t < ARMADA.omen ? "\u{1F409} Incoming" : t < ARMADA.climax ? "\u{1F409} Hit the Dragons"
      : t < ARMADA.blast ? (elder.down ? "\u{1F409} Flinched" : "\u{1F409} Hit the Elder") : "\u{1F409} Retreating"),
    left: () => Math.max(0, 1 - t / ARMADA.seconds),
    armada: () => ({ t, size, dragons, elder }),
  };
}

// ---- The Void: it takes the solar system, holds it, and throws it at your board a planet at a time ----
export type Planet = "mercury" | "venus" | "earth" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune";
export const PLANETS: Planet[] = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];
// when the Void is weaker it keeps the small ones back
const BY_FORCE: Planet[] = ["jupiter", "saturn", "mars", "venus", "uranus", "neptune", "earth", "mercury"];
export const HITS: Record<Planet, number> = { mercury: 2, venus: 3, earth: 3, mars: 3, jupiter: 4, saturn: 3, uranus: 3, neptune: 3 };
export const SOLAR = {
  hold: 4.5, flight: 1.7, first: 2.5, last: 1.6, charge: 2.8, beam: 2.3, fade: 1.8, sunHits: 4,
  stay: 6.5, mars: 3.6, uranus: 3.4, jupiter: 0.14, mercury: 11,
  /** A planet you knock back still grazes the board: this share of what it would have hit (at least two squares). */
  graze: 0.22, grazeAfter: 0.55,
  /** The Sun's last flare when it's dropped: how long after, and how many columns. */
  flare: 0.6, flareCols: 2,
  /** Saturn's rings come off and each carries a word to the Void. */
  rings: { first: 0.5, between: 0.65, fly: 1.0, carry: 6.2, away: 1.1, hits: 2, free: 0.45 },
};

export interface Throw {
  id: string;
  planet: Planet;
  at: number;
  land: number;
  /** Where it lands, or the first square of its line. */
  r: number;
  c: number;
  /** The Moon's landing, for Earth. */
  r2: number;
  c2: number;
  /** Which way a sweep goes: 1 is left to right (or top to bottom). */
  side: 1 | -1;
  /** Every square it will hit. */
  zone: Square[];
  hp: number;
  stopped: boolean;
  stoppedAt: number;
  landed: boolean;
  /** What a knocked-back planet still grazes, and when. */
  graze: Square[];
  grazeAt: number;
}
/** One of Saturn's rings: it comes off, takes a word and carries it to the Void unless it's freed first. */
export interface Ring {
  id: string;
  /** The word's squares (empty until the ring has picked one) and the letters it took from them. */
  cells: Square[];
  letters: string[];
  release: number;
  grab: number;
  leave: number;
  deliver: number;
  hp: number;
  taken: boolean;
  freed: boolean;
  freedAt: number;
  gone: boolean;
}
/** A letter taken, for drawing it going. */
export interface Lift { r: number; c: number; ch: string; at: number; planet: Planet | "sun"; to: Square; id: string }
export interface Solar {
  t: number;
  size: number;
  order: Planet[];
  throws: Throw[];
  lifts: Lift[];
  sun: { at: number; land: number; fire: number; end: number; hp: number; down: boolean; downAt: number; side: 1 | -1; flare: { at: number; cols: number[] } | null };
  rings: Ring[];
  gas: Square[];
  frost: Square[];
  dust: Square[];
  held: Square[];
  seconds: number;
}

function solar({ host, random, happened, strength, level = 0 }: Setup): Effect {
  const size = host.size;
  const half = size >= 7 ? 2 : 1;
  const n = Math.max(4, Math.min(8, Math.round(8 * strength) + level));
  const order = BY_FORCE.slice(0, n);
  const gap = (i: number) => SOLAR.first + (SOLAR.last - SOLAR.first) * (n > 1 ? i / (n - 1) : 0);
  const times: number[] = [];
  for (let i = 0, at = SOLAR.hold; i < n; at += gap(i++)) times.push(at);
  const sunAt = times[n - 1]! + 2;
  const sunSide: 1 | -1 = random() < 0.5 ? 1 : -1;
  const sun = { at: sunAt, land: sunAt + 1.5, fire: sunAt + 1.5 + SOLAR.charge, end: sunAt + 1.5 + SOLAR.charge + size / SOLAR.beam, hp: SOLAR.sunHits, down: false, downAt: 0, side: sunSide, fired: false, flared: false, flare: null as { at: number; cols: number[] } | null };
  // Saturn's rings can still be out after the Sun is done, so the ultimate waits for them
  const ringCount = strength > 0.85 ? 3 : 2, R = SOLAR.rings;
  const saturnAt = order.indexOf("saturn");
  const ringsEnd = saturnAt < 0 ? 0 : times[saturnAt]! + SOLAR.flight + R.first + (ringCount - 1) * R.between + R.fly + R.carry + R.away;
  const seconds = Math.max(sun.end, ringsEnd) + SOLAR.fade;

  const throws: Throw[] = [], lifts: Lift[] = [], scars = new Set<string>(), dust = new Set<string>();
  const rings: Ring[] = [];
  const blocked = new Map<string, { until: number; kind: "gas" | "frost" }>();
  const queue: { at: number; cells: Square[]; planet: Planet | "sun"; id: string; to: Square; shift?: { row: number; by: number }; wrong?: boolean }[] = [];
  const hit: Square[] = [];                               // what earlier planets aimed at, so the next one goes elsewhere
  let t = 0, made = 0;

  const open = (cells: Square[]) => cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && host.solution()[r]![c] !== ".");
  const box = (r: number, c: number, h: number): Square[] => {
    const out: Square[] = [];
    for (let a = r - h; a <= r + h; a++) for (let b = c - h; b <= c + h; b++) out.push([a, b]);
    return open(out);
  };
  const dist = (a: Square, b: Square) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /** What a planet hits if it lands at (r, c). */
  function zoneOf(planet: Planet, r: number, c: number, r2: number, c2: number): Square[] {
    switch (planet) {
      case "mercury": return open([...Array(size).keys()].map(i => [r, i] as Square));
      case "venus": return box(r, c, 1);
      case "earth": return [...box(r, c, 1), ...open([[r2, c2], [r2 + 1, c2], [r2, c2 + 1], [r2 + 1, c2 + 1]])];
      case "mars": return open([...Array(size).keys()].flatMap(i => [[r, i], [r + 1, i]] as Square[]));
      case "jupiter": return box(r, c, half);
      case "saturn": return open([[r, c]]);
      case "uranus": return open([...Array(size).keys()].flatMap(i => [[i, c], [i, c + 1]] as Square[]));
      case "neptune": return open([...Array(size).keys()].flatMap(i => [[r, i], [r + 1, i], [r + 2, i]] as Square[]));
    }
  }
  const worth = (cells: Square[]) => {
    const letters = host.letters();
    return cells.reduce((sum, [r, c]) => sum + (letters[r]![c] && !host.locked(r, c) ? 1 : 0) - (hit.some(([a, b]) => a === r && b === c) ? 0.85 : 0), 0);
  };

  function spawn(i: number) {
    const planet = order[i]!;
    let best = { score: -1e9, r: 0, c: 0, r2: 0, c2: 0 };
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // lines start at the top-left of their band, so they need room
        if ((planet === "mars" && r > size - 2) || (planet === "uranus" && c > size - 2) || (planet === "neptune" && r > size - 3)) continue;
        let r2 = 0, c2 = 0;
        if (planet === "earth") {
          // the Moon goes to the fullest place the Earth isn't
          let far = -1e9;
          for (let a = 0; a < size - 1; a++) for (let b = 0; b < size - 1; b++) {
            const w = worth(open([[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]])) - (Math.abs(a - r) < 3 && Math.abs(b - c) < 3 ? 9 : 0) + random() * 0.4;
            if (w > far) { far = w; r2 = a; c2 = b; }
          }
        }
        const score = worth(zoneOf(planet, r, c, r2, c2)) + random() * 0.7;
        if (score > best.score) best = { score, r, c, r2, c2 };
      }
    }
    // Saturn comes down in the middle: its rings go out from there
    if (planet === "saturn") best = { ...best, r: Math.floor(size / 2), c: Math.floor(size / 2) };
    const side: 1 | -1 = random() < 0.5 ? 1 : -1;
    const zone = zoneOf(planet, best.r, best.c, best.r2, best.c2);
    zone.forEach(s => hit.push(s));
    throws.push({ id: planet, planet, at: times[i]!, land: times[i]! + SOLAR.flight, r: best.r, c: best.c, r2: best.r2, c2: best.c2, side, zone, hp: HITS[planet], stopped: false, stoppedAt: 0, landed: false, graze: [], grazeAt: 0 });
  }

  /** Saturn's rings come off: each will pick a word, fly to it, take its letters and carry them round the screen. */
  function shed(count: number, from: number) {
    for (let i = 0; i < count; i++) {
      const release = from + R.first + i * R.between, grab = release + R.fly, leave = grab + R.carry;
      rings.push({ id: "ring" + rings.length, cells: [], letters: [], release, grab, leave, deliver: leave + R.away, hp: R.hits, taken: false, freed: false, freedAt: 0, gone: false });
    }
  }
  /** The word with the most of your letters in it that no ring has yet. */
  function pickWord(): Word | undefined {
    const letters = host.letters(), busy = new Set(rings.filter(g => !g.gone && !g.freed).flatMap(g => g.cells.map(([r, c]) => key(r, c))));
    let best: Word | undefined, score = 0;
    for (const w of host.words()) {
      const cells = w.cells.filter(([r, c]) => !host.locked(r, c));
      if (cells.some(([r, c]) => busy.has(key(r, c)))) continue;
      const have = cells.filter(([r, c]) => letters[r]![c]).length, s = have + random() * 0.8;
      if (have > 0 && s > score) { score = s; best = w; }
    }
    return best;
  }
  /** A ring gives its word back (or never got it): the squares open, and the letters return if it had them. */
  function free(g: Ring) {
    g.freed = true;
    g.freedAt = t;
    if (g.taken) {
      const letters = host.letters();
      const back = g.cells.map(([r, c], i) => [r, c, g.letters[i]!] as [number, number, string]).filter(([r, c, ch]) => ch && !letters[r]![c]);
      if (back.length) { host.set(back); happened({ type: "gave", cells: back.map(([r, c]) => [r, c] as Square) }); }
    }
    happened({ type: "broke", cells: [] });
  }
  const ringLive = (g: Ring) => !g.freed && !g.gone && g.cells.length > 0 && t >= g.release + 0.2 && t < g.leave;

  /** The letters on these squares turn into other letters, as Mars's dust does. */
  function change(cells: Square[]) {
    const solution = host.solution(), letters = host.letters();
    const real = cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && solution[r]![c] !== ".");
    real.filter(([r, c]) => !host.locked(r, c)).forEach(([r, c]) => dust.add(key(r, c)));
    const hit = real.filter(([r, c]) => !!letters[r]![c] && !host.locked(r, c));
    if (!hit.length) return;
    host.set(hit.map(([r, c]) => {
      const w = wrongFor(letters[r]![c]!);
      return [r, c, w === solution[r]![c] ? wrongFor(w) : w] as [number, number, string];
    }));
    happened({ type: "took", cells: hit });
  }

  /** Takes letters off the board, and says where each was headed (for drawing). */
  function take(cells: Square[], planet: Planet | "sun", id: string, to: Square) {
    const solution = host.solution(), letters = host.letters();
    const real = cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && solution[r]![c] !== ".");
    real.filter(([r, c]) => !host.locked(r, c)).forEach(([r, c]) => scars.add(key(r, c)));
    const gone = real.filter(([r, c]) => !!letters[r]![c] && !host.locked(r, c));
    if (!gone.length) return;
    gone.forEach(([r, c]) => lifts.push({ r, c, ch: letters[r]![c]!, at: t, planet, to, id }));
    host.set(gone.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: gone });
  }
  const timed = (cells: Square[], from: Square, per: number) => cells.map(s => ({ s, at: dist(s, from) * per }));

  function impact(th: Throw) {
    const { planet: p, r, c, side } = th, at = th.land, mid: Square = [r, c], id = th.id;
    const push = (list: { s: Square; at: number }[], to: Square, planet: Planet) => list.forEach(({ s, at: when }) => queue.push({ at: at + when, cells: [s], planet, id, to }));
    switch (p) {
      case "mercury": {
        const row = th.zone.slice().sort((a, b) => side * (a[1] - b[1]));
        push(row.map((s, i) => ({ s, at: i / SOLAR.mercury })), mid, p);
        break;
      }
      case "venus":
        th.zone.filter(s => !host.locked(s[0], s[1])).forEach(s => { blocked.set(key(s[0], s[1]), { until: at + SOLAR.stay, kind: "gas" }); });
        push(th.zone.map(s => ({ s, at: 0.25 + random() * 1.4 })), mid, p);
        break;
      case "earth": {
        const crater = box(r, c, 1), moon = th.zone.filter(s => !crater.some(x => x[0] === s[0] && x[1] === s[1]));
        push(timed(crater, mid, 0.14), mid, p);
        push(timed(moon, [th.r2 + 0.5, th.c2 + 0.5], 0.1).map(x => ({ s: x.s, at: x.at + 1 })), [th.r2, th.c2], p);
        break;
      }
      case "mars": {
        // the red dust doesn't carry letters off: it turns them into other letters
        const col = (s: Square) => (side === 1 ? s[1] : size - 1 - s[1]);
        th.zone.forEach(s => queue.push({ at: at + col(s) / SOLAR.mars + (s[0] - r) * 0.12, cells: [s], planet: p, id, to: mid, wrong: true }));
        break;
      }
      case "jupiter": push(timed(th.zone, mid, SOLAR.jupiter), mid, p); break;
      case "saturn": take(th.zone, p, id, mid); shed(ringCount, at); break;
      case "uranus": {
        const row = (s: Square) => (side === 1 ? s[0] : size - 1 - s[0]);
        th.zone.filter(s => !host.locked(s[0], s[1])).forEach(s => blocked.set(key(s[0], s[1]), { until: at + row(s) / SOLAR.uranus + SOLAR.stay, kind: "frost" }));
        push(th.zone.map(s => ({ s, at: row(s) / SOLAR.uranus })), mid, p);
        break;
      }
      case "neptune": {
        // the wind shoves every row of the band two or three squares along
        for (let row = r; row < r + 3; row++) queue.push({ at: at + 0.55, cells: [], planet: p, id, to: mid, shift: { row, by: side * (2 + (row % 2)) } });
        break;
      }
    }
  }

  function hitIt(id: string) {
    if (id === "sun") {
      if (sun.down || t < sun.land - 0.2 || t >= sun.fire) return;
      if (--sun.hp <= 0) {
        sun.down = true;
        sun.downAt = t;
        happened({ type: "broke", cells: [] });
        // it goes down, but its last flare still falls on the columns under it
        const start = sun.side === 1 ? 0 : size - 1;
        sun.flare = { at: t + SOLAR.flare, cols: [...Array(SOLAR.flareCols).keys()].map(i => start + i * sun.side) };
      }
      return;
    }
    const th = throws.find(x => x.id === id);
    if (th && !th.stopped && !th.landed && t >= th.at + 0.15 && --th.hp <= 0) {
      th.stopped = true;
      th.stoppedAt = t;
      happened({ type: "broke", cells: [] });
      knockedBack(th);
      return;
    }
    const g = rings.find(x => x.id === id);
    if (g && ringLive(g) && --g.hp <= 0) free(g);
  }

  /** A planet you turn aside is not stopped clean: a share of what it would have hit still lands, and Saturn sheds a ring. */
  function knockedBack(th: Throw) {
    const mid: Square = [th.r, th.c];
    th.grazeAt = t + SOLAR.grazeAfter;
    if (th.planet === "saturn") { shed(1, t); return; }
    if (th.planet === "neptune") {
      th.graze = open([...Array(size).keys()].map(i => [th.r + 1, i] as Square));
      queue.push({ at: th.grazeAt, cells: [], planet: "neptune", id: th.id, to: mid, shift: { row: th.r + 1, by: th.side * 2 } });
      return;
    }
    const near = th.zone.slice().sort((a, b) => dist(a, mid) - dist(b, mid)).slice(0, Math.max(2, Math.ceil(th.zone.length * SOLAR.graze)));
    th.graze = near;
    near.forEach(s => queue.push({ at: th.grazeAt + dist(s, mid) * 0.09, cells: [s], planet: th.planet, id: th.id, to: mid, wrong: th.planet === "mars" }));
  }

  const mark = (kind: "gas" | "frost") => [...blocked].filter(([, v]) => v.kind === kind && v.until > t).map(([k]) => squareOf(k));
  const live = () => throws.filter(x => !x.landed && !x.stopped).length;
  /** The squares of words a ring is carrying. */
  const held = (): Square[] => rings.filter(g => g.taken && !g.freed && !g.gone).flatMap(g => g.cells);

  return {
    lasts: seconds,
    start() { host.say("Take them. Take the whole sky."); },
    why: "A planet's weather is on that square.",
    step(dt) {
      t += dt;
      while (made < n && t >= times[made]!) spawn(made++);
      for (const th of throws) {
        if (th.stopped || th.landed || t < th.land) continue;
        th.landed = true;
        impact(th);
      }
      if (!sun.fired && !sun.down && t >= sun.fire) {
        sun.fired = true;
        for (let col = 0; col < size; col++) {
          const at = sun.fire + col / SOLAR.beam, c = sun.side === 1 ? col : size - 1 - col;
          queue.push({ at, cells: [...Array(size).keys()].map(r => [r, c] as Square), planet: "sun", id: "sun", to: [Math.floor(size / 2), c] });
        }
      }
      if (sun.flare && !sun.flared && t >= sun.flare.at) {
        sun.flared = true;
        sun.flare.cols.forEach((c, i) => queue.push({ at: t + i * 0.18, cells: [...Array(size).keys()].map(r => [r, c] as Square), planet: "sun", id: "sun", to: [Math.floor(size / 2), c] }));
      }
      for (const g of rings) {
        if (g.gone) continue;
        if (!g.cells.length && !g.freed && t >= g.release) {
          const w = pickWord();
          if (w) g.cells = w.cells.filter(([r, c]) => !host.locked(r, c));
          else { g.freed = true; g.freedAt = t; g.gone = true; }
        }
        if (g.freed) { if (t >= g.freedAt + R.free) g.gone = true; continue; }
        if (!g.taken && g.cells.length && t >= g.grab) {
          const letters = host.letters();
          g.letters = g.cells.map(([r, c]) => letters[r]![c] ?? "");
          g.cells.forEach(([r, c]) => scars.add(key(r, c)));
          const gone = g.cells.filter((_, i) => g.letters[i]);
          g.taken = true;
          if (gone.length) { host.set(gone.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: gone }); }
        }
        // out of reach: the ring takes its word to the Void, and the boss writes it on its own board
        if (g.taken && t >= g.deliver) {
          g.gone = true;
          const n = g.letters.filter(Boolean).length;
          if (n) host.bossGain(n);
        }
      }
      for (let i = queue.length - 1; i >= 0; i--) {
        const q = queue[i]!;
        if (q.at > t) continue;
        queue.splice(i, 1);
        if (q.wrong) { change(q.cells); continue; }
        if (q.shift) {
          const row = q.shift.row;
          if (row >= size) continue;
          const letters = host.letters(), solution = host.solution();
          const cols = [...Array(size).keys()].filter(c => solution[row]![c] !== "." && !host.locked(row, c));
          const moved = cols.map((c, k) => [row, cols[(k + q.shift!.by % cols.length + cols.length) % cols.length]!, letters[row]![c]!] as [number, number, string]).filter(x => x[2]);
          if (!moved.length) continue;
          // each letter goes to another square in its row: those it left and didn't get back are empty
          const next = new Map(moved.map(([r, c, ch]) => [key(r, c), ch]));
          host.set(cols.map(c => [row, c, next.get(key(row, c)) ?? ""] as [number, number, string]));
          cols.forEach((c, k) => { const ch = letters[row]![c]; if (ch) lifts.push({ r: row, c, ch, at: t, planet: "neptune", to: [row, cols[(k + q.shift!.by % cols.length + cols.length) % cols.length]!], id: q.id }); });
          happened({ type: "took", cells: cols.map(c => [row, c] as Square) });
          continue;
        }
        take(q.cells, q.planet, q.id, q.to);
      }
    },
    // a finished word turns aside the planet that's nearest, or weakens the Sun
    word() {
      const next = throws.filter(x => !x.landed && !x.stopped && t >= x.at + 0.15).sort((a, b) => a.land - b.land)[0];
      if (next) return hitIt(next.id);
      const ring = rings.filter(ringLive).sort((a, b) => a.leave - b.leave)[0];
      hitIt(ring ? ring.id : "sun");
    },
    click: hitIt,
    blocks(r, c) { const b = blocked.get(key(r, c)); return (!!b && b.until > t) || held().some(([a, d]) => a === r && d === c); },
    speed: () => 1.15,
    over: () => false,
    marks: () => [{ kind: "scar", cells: [...scars].map(squareOf) }, { kind: "gas", cells: mark("gas") }, { kind: "frost", cells: mark("frost") },
      { kind: "dust", cells: [...dust].map(squareOf) }, { kind: "held", cells: held() }],
    chip: () => (t < SOLAR.hold ? "\u{1FA90} The Void Holds the Sky"
      : t < sun.at ? `\u{1FA90} ${live() ? "Hit the Planets" : rings.some(ringLive) ? "Free the Words" : "Brace"}`
      : t < sun.fire ? (sun.down ? "\u2600\uFE0F Dropped" : "\u2600\uFE0F Hit the Sun") : t < sun.end ? "\u2600\uFE0F The Ray" : rings.some(ringLive) ? "\u{1FA90} Free the Words" : "\u{1FA90} Fading"),
    left: () => Math.max(0, 1 - t / seconds),
    solar: () => ({ t, size, order, throws, lifts, sun, rings, gas: mark("gas"), frost: mark("frost"), dust: [...dust].map(squareOf), held: held(), seconds }),
  };
}

// ---- Sir Squall: a sky fortress hangs over the board; its cannons shell it, its drones strafe it, its main gun fires ----
export const FORT = {
  seconds: 28, omen: 3, stagger: 0.9, tele: 2, cycle: 4.2, jam: 2, stay: 8,
  droneFirst: 5.2, droneGap: 2.3, pass: 2.6, droneWarn: 0.9,
  gunFrom: 17.4, gunFire: 22.4, gunHits: 5, beam: 1.3, leave: 24.2, burnStay: 7, fade: 3,
};
export interface Shot { id: string; cannon: number; at: number; land: number; r: number; c: number; cells: Square[]; dud: boolean; done: boolean }
export interface Cannon { id: string; i: number; hp: number; jammed: boolean; jammedAt: number }
export interface Drone { id: string; row: number; dir: 1 | -1; start: number; hp: number; down: boolean; downAt: number; done: number }
export interface Fortress {
  t: number;
  size: number;
  rounds: number;
  cannons: Cannon[];
  shots: Shot[];
  drones: Drone[];
  gun: { hp: number; down: boolean; downAt: number; r: number; c: number; cells: Square[]; fired: boolean; firedAt: number };
  craters: Square[];
  /** Seconds each crater still has, in the same order as `craters`: the last few are its fading out. */
  craterLeft: number[];
  burns: Square[];
}

function fortress({ host, random, happened, strength, level = 0 }: Setup): Effect {
  const size = host.size, half = size >= 7 ? 2 : 1;
  const rounds = strength > 0.85 ? 3 : 2;
  const nDrones = Math.min(5, Math.max(2, Math.round(4 * strength) + (level > 0 ? 1 : 0)));
  const cannons: Cannon[] = [0, 1, 2, 3].map(i => ({ id: "c" + i, i, hp: FORT.jam, jammed: false, jammedAt: 0 }));
  const shots: Shot[] = [], drones: Drone[] = [];
  const craters = new Map<string, number>(), burns = new Map<string, number>();
  const aimed: Square[] = [];                                   // what earlier shells were aimed at, so the next goes elsewhere
  const gun: Fortress["gun"] = { hp: FORT.gunHits, down: false, downAt: 0, r: Math.floor(size / 2), c: Math.floor(size / 2), cells: [], fired: false, firedAt: 0 };
  const plan: { cannon: number; at: number }[] = [];
  for (let r = 0; r < rounds; r++) for (let i = 0; i < 4; i++) plan.push({ cannon: i, at: FORT.omen + i * FORT.stagger + r * FORT.cycle });
  plan.sort((a, b) => a.at - b.at);
  const droneAt = (i: number) => FORT.droneFirst + i * FORT.droneGap;
  let t = 0, nextShot = 0, nextDrone = 0, set = false;

  const open = (cells: Square[]) => cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && host.solution()[r]![c] !== ".");
  const box = (r: number, c: number, h: number): Square[] => {
    const out: Square[] = [];
    for (let a = r - h; a <= r + h; a++) for (let b = c - h; b <= c + h; b++) out.push([a, b]);
    return open(out);
  };
  const worth = (cells: Square[]) => {
    const letters = host.letters();
    return cells.reduce((sum, [r, c]) => sum + (letters[r]![c] && !host.locked(r, c) ? 1 : 0) - (aimed.some(([a, b]) => a === r && b === c) ? 0.8 : 0), 0);
  };
  const best = (h: number, lo: number, hi: number) => {
    let top = { score: -1e9, r: lo, c: lo };
    for (let r = lo; r <= hi; r++) for (let c = lo; c <= hi; c++) {
      const score = worth(box(r, c, h)) + random() * 0.6;
      if (score > top.score) top = { score, r, c };
    }
    return top;
  };

  /** Takes the letters off these squares; `crater` also stops typing there for a while. */
  function blast(cells: Square[], crater: boolean) {
    const real = open(cells), letters = host.letters();
    real.filter(([r, c]) => !host.locked(r, c)).forEach(([r, c]) => {
      const until = Math.min(t + (crater ? FORT.stay : FORT.burnStay), FORT.seconds - 0.1);
      if (crater) craters.set(key(r, c), until); else burns.set(key(r, c), until);
    });
    const gone = real.filter(([r, c]) => !!letters[r]![c] && !host.locked(r, c));
    if (!gone.length) return;
    host.set(gone.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: gone });
  }
  // a jammed shell only glances off: the square it was aimed at and the one beside it
  const plus = (r: number, c: number): Square[] => open([[r, c], [r, c + (c + 1 < size ? 1 : -1)]]);

  function jam(cn: Cannon) {
    if (cn.jammed) return;
    cn.jammed = true;
    cn.jammedAt = t;
    // a shell already on its way misfires: only a small burst
    shots.filter(x => x.cannon === cn.i && !x.done).forEach(x => { x.dud = true; x.cells = plus(x.r, x.c); });
    happened({ type: "broke", cells: [] });
  }
  const lastEnd = (cn: Cannon) => Math.max(...plan.filter(p => p.cannon === cn.i).map(p => p.at)) + FORT.tele;

  function hitIt(id: string) {
    const cn = cannons.find(x => x.id === id);
    if (cn) {
      if (cn.jammed || t < FORT.omen - 0.2 || t >= lastEnd(cn)) return;
      if (--cn.hp <= 0) jam(cn);
      return;
    }
    if (id === "gun") {
      if (gun.down || t < FORT.gunFrom || t >= FORT.gunFire) return;
      if (--gun.hp <= 0) { gun.down = true; gun.downAt = t; happened({ type: "broke", cells: [] }); }
      return;
    }
    const d = drones.find(x => x.id === id);
    if (d && !d.down && d.row >= 0 && t >= d.start - 0.4 && t <= d.start + FORT.pass) {
      d.down = true;
      d.downAt = t;
      happened({ type: "broke", cells: [] });
    }
  }

  return {
    lasts: FORT.seconds,
    start() { host.say("Open the ports. Fire at will."); },
    why: "A crater is smoking on that square.",
    step(dt) {
      t += dt;
      // cannons take aim: the squares they will hit are marked two seconds ahead
      while (nextShot < plan.length && t >= plan[nextShot]!.at) {
        const { cannon, at } = plan[nextShot++]!, cn = cannons[cannon]!;
        if (cn.jammed) continue;
        const top = best(1, 0, size - 1), cells = box(top.r, top.c, 1);
        cells.forEach(s => aimed.push(s));
        shots.push({ id: `s${shots.length}`, cannon, at, land: at + FORT.tele, r: top.r, c: top.c, cells, dud: false, done: false });
      }
      for (const sh of shots) {
        if (sh.done || t < sh.land) continue;
        sh.done = true;
        blast(sh.cells, !sh.dud);
      }
      // drones drop from the hull and each strafes the fullest row nobody has yet
      while (nextDrone < nDrones && t >= droneAt(nextDrone) - FORT.droneWarn) {
        const used = new Set(drones.map(d => d.row)), letters = host.letters();
        const rows = [...Array(size).keys()].filter(r => !used.has(r)).sort((a, b) => {
          const load = (r: number) => letters[r]!.filter((ch, c) => ch && host.solution()[r]![c] !== ".").length + random() * 0.5;
          return load(b) - load(a);
        });
        drones.push({ id: "d" + nextDrone, row: rows[0] ?? 0, dir: nextDrone % 2 ? -1 : 1, start: droneAt(nextDrone), hp: 1, down: false, downAt: 0, done: -1 });
        nextDrone++;
      }
      for (const d of drones) {
        if (d.down || t < d.start) continue;
        const reach = Math.min(size - 1, Math.floor(((t - d.start) / FORT.pass) * (size + 2) - 0.6));
        while (d.done < reach) {
          d.done++;
          blast([[d.row, d.dir === 1 ? d.done : size - 1 - d.done]], false);
        }
      }
      // the main gun aims at the fullest 5 by 5 (or 3 by 3)
      if (!set && t >= FORT.gunFrom) {
        set = true;
        const top = best(half, half, size - 1 - half);
        gun.r = top.r;
        gun.c = top.c;
        gun.cells = box(top.r, top.c, half);
      }
      if (set && !gun.fired && t >= FORT.gunFire) {
        gun.fired = true;
        gun.firedAt = t;
        // a broken crystal still lets a thin beam through
        if (gun.down) blast(gun.cells.filter(([, c]) => c === gun.c), false);
        else blast(gun.cells, true);
      }
    },
    // a finished word jams the cannon that is aiming next, or shoots down a drone, or cracks the crystal
    word() {
      const aim = shots.filter(x => !x.done && !x.dud).sort((a, b) => a.land - b.land)[0];
      if (aim) { const cn = cannons[aim.cannon]!; cn.hp = 0; return jam(cn); }
      const drone = drones.find(d => !d.down && t >= d.start - 0.4 && t <= d.start + FORT.pass);
      if (drone) return hitIt(drone.id);
      hitIt("gun");
    },
    click: hitIt,
    blocks: (r, c) => (craters.get(key(r, c)) ?? 0) > t,
    speed: () => 1.2,
    over: () => false,
    marks: () => [
      ...(["crater", "burn"] as const).flatMap(kind => {
        const live = [...(kind === "crater" ? craters : burns)].filter(([, until]) => until > t);
        return [
          { kind, cells: live.filter(([, until]) => until - t > FORT.fade).map(([k]) => squareOf(k)) },
          { kind: kind + "-out", cells: live.filter(([, until]) => until - t <= FORT.fade).map(([k]) => squareOf(k)) },
        ];
      }),
    ],
    chip: () => (t < FORT.omen ? "\u{1F6E9}\uFE0F Airship Overhead"
      : t < FORT.gunFrom ? "\u{1F6E9}\uFE0F Jam the Cannons"
      : t < FORT.gunFire ? (gun.down ? "\u{1F6E9}\uFE0F Crystal Cracked" : "\u{1F6E9}\uFE0F Break the Crystal")
      : t < FORT.leave ? "\u{1F6E9}\uFE0F The Main Gun" : "\u{1F6E9}\uFE0F Clearing"),
    left: () => Math.max(0, 1 - t / FORT.seconds),
    fortress: () => ({
      t, size, rounds, cannons, shots, drones, gun,
      craters: [...craters].filter(([, until]) => until > t).map(([k]) => squareOf(k)),
      craterLeft: [...craters].filter(([, until]) => until > t).map(([, until]) => until - t),
      burns: [...burns].filter(([, until]) => until > t).map(([k]) => squareOf(k)),
    }),
  };
}


// ---- Thunderhead: the sky breaks and the water rises; a bolt strikes a square, then the water carries it outward ----
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k: number) => k * k * (3 - 2 * k);
export const STORM = {
  seconds: 30, omen: 3, floodFrom: 2, floodTo: 12, first: 5.2, gap: 3, tele: 1.5, twin: 0.7, stay: 7, fade: 3,
  /** After a strike lands, how long there is to ground it before the water carries it. */
  wait: 1.5, speed: 2.3, reach: 2.6,
  eyeFrom: 16.6, eyeHits: 4, mega: 22.2, hailFrom: 6.2, hailGap: 5.4,
  drainFrom: 24.6, drainTo: 28.2,
};
export interface Strike {
  id: string; at: number; land: number; r: number; c: number; twin: boolean; done: boolean; dud: boolean;
  /** Grounded in time: the water never carries it. */
  grounded: boolean; groundedAt: number;
  /** How far the shock has run through the water, in squares. */
  radius: number;
}
export interface Tempest {
  t: number;
  size: number;
  /** How much of the board is under water, 0 to 1. */
  water: number;
  strikes: Strike[];
  eye: { hp: number; open: boolean; shut: boolean; x: number };
  mega: { cols: number[]; thin: boolean; fired: boolean; firedAt: number };
  hail: { r: number; c: number; at: number; done: boolean }[];
}

function tempest({ host, random, happened, strength }: Setup): Effect {
  const size = host.size;
  const events = strength > 0.85 ? 5 : 4;
  const strikes: Strike[] = [], hail: Tempest["hail"] = [];
  const scorch = new Map<string, number>();
  const shocked = new Map<string, Set<string>>();               // what each strike's shock has already passed
  const aimed: Square[] = [];
  const eye = { hp: STORM.eyeHits, open: false, shut: false, x: 0.5 };
  const mega: Tempest["mega"] = { cols: [], thin: false, fired: false, firedAt: 0 };
  let t = 0, nextHail = STORM.hailFrom;

  const water = () => t < STORM.drainFrom ? ease(clamp((t - STORM.floodFrom) / (STORM.floodTo - STORM.floodFrom))) : 1 - ease(clamp((t - STORM.drainFrom) / (STORM.drainTo - STORM.drainFrom)));
  /** A row is wet once the water has risen past its middle. */
  const wet = (r: number) => r + 0.5 >= size - water() * size;
  const open = (cells: Square[]) => cells.filter(([r, c]) => r >= 0 && c >= 0 && r < size && c < size && host.solution()[r]![c] !== ".");
  const loose = (r: number, c: number) => !!host.letters()[r]![c] && !host.locked(r, c);
  const around = (r: number, c: number, radius: number) => open([...Array(size * size).keys()].map(i => [Math.floor(i / size), i % size] as Square))
    .filter(([a, b]) => Math.hypot(a - r, b - c) <= radius);
  /** What a strike here would carry to once the water has it: the wet squares near it. */
  const worth = (r: number, c: number) => (loose(r, c) ? 1 : 0) + around(r, c, STORM.reach).filter(([a, b]) => wet(a) && loose(a, b)).length
    - (aimed.some(([x, y]) => Math.hypot(x - r, y - c) < 2) ? 3 : 0);

  function blast(cells: Square[]) {
    const real = open(cells);
    real.filter(([r, c]) => !host.locked(r, c)).forEach(([r, c]) => scorch.set(key(r, c), Math.min(t + STORM.stay, STORM.seconds - 0.1)));
    const gone = real.filter(([r, c]) => loose(r, c));
    if (!gone.length) return;
    host.set(gone.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: gone });
  }

  function aim(land: number, twin: boolean, far?: Square) {
    let top = { score: -1e9, r: 0, c: 0 };
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (host.solution()[r]![c] === ".") continue;
      const apart = far ? Math.hypot(far[0] - r, far[1] - c) : 9;
      if (apart < 3) continue;
      const score = worth(r, c) + random() * 2.2;
      if (score > top.score) top = { score, r, c };
    }
    const sk: Strike = { id: "k" + strikes.length, at: land - STORM.tele, land, r: top.r, c: top.c, twin, done: false, dud: false, grounded: false, groundedAt: 0, radius: 0 };
    aimed.push([top.r, top.c]);
    strikes.push(sk);
    return sk;
  }

  /** The bolt takes its square; unless it was grounded, a moment later the water carries it outward. */
  function land(sk: Strike) {
    sk.done = true;
    blast([[sk.r, sk.c]]);
    if (!sk.dud) shocked.set(sk.id, new Set([key(sk.r, sk.c)]));
  }
  function spread(sk: Strike) {
    const since = t - sk.land - STORM.wait;
    if (sk.dud || sk.grounded || since < 0) return;
    sk.radius = Math.min(STORM.reach, since * STORM.speed);
    const seen = shocked.get(sk.id)!;
    const fresh = around(sk.r, sk.c, sk.radius).filter(([a, b]) => wet(a) && !seen.has(key(a, b)) && !host.locked(a, b));
    fresh.forEach(([a, b]) => seen.add(key(a, b)));
    if (fresh.length) blast(fresh);
  }

  function megaFire() {
    mega.fired = true;
    mega.firedAt = t;
    mega.cols.forEach(c => {
      const col = open([...Array(size).keys()].map(r => [r, c] as Square));
      // an eye that was shut lets only a thin bolt through: the one square nearest the middle that still holds a letter
      if (!mega.thin) return blast(col);
      const mid = (size - 1) / 2, hit = col.filter(([r, b]) => loose(r, b)).sort((x, y) => Math.abs(x[0] - mid) - Math.abs(y[0] - mid))[0];
      if (hit) blast([hit]);
    });
  }

  return {
    lasts: STORM.seconds,
    start() { host.say("The sky breaks."); },
    why: "That square is scorched.",
    step(dt) {
      t += dt;
      // bolts are aimed 1.5 seconds before they land; the third comes with a twin
      const due = strikes.filter(x => !x.twin).length;
      if (due < events && t >= STORM.first + due * STORM.gap - STORM.tele) {
        const land0 = STORM.first + due * STORM.gap, a = aim(land0, false);
        if (due === 2) aim(land0 + STORM.twin, true, [a.r, a.c]);
      }
      for (const sk of strikes) {
        if (!sk.done && t >= sk.land) land(sk);
        if (sk.done) spread(sk);
      }
      for (const h of hail) if (!h.done && t >= h.at) { h.done = true; blast([[h.r, h.c]]); }
      // hail: one stone at a time, it takes whatever letter it hits
      if (t >= nextHail && t < STORM.eyeFrom) {
        nextHail += STORM.hailGap;
        const cells: Square[] = [];
        for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (loose(r, c)) cells.push([r, c]);
        const hit = cells[Math.floor(random() * cells.length)];
        if (hit) hail.push({ r: hit[0], c: hit[1], at: t + 0.45, done: false });
      }
      // the storm's eye opens over two columns: the ones with the most letters
      if (!eye.open && t >= STORM.eyeFrom) {
        eye.open = true;
        const load = [...Array(size).keys()].map(c => ({ c, n: [...Array(size).keys()].filter(r => loose(r, c)).length + random() * 0.6 })).sort((a, b) => b.n - a.n);
        const a = load[0]!.c, b = load.find(x => Math.abs(x.c - a) >= 2)?.c ?? load[1]!.c;
        mega.cols = [a, b];
        eye.x = (a + b) / 2;
      }
      if (eye.open && !mega.fired && t >= STORM.mega) megaFire();
    },
    // a finished word grounds the next bolt: it takes only its square and the water never carries it; with none coming it closes the eye a little
    word() {
      const next = strikes.filter(x => !x.done && !x.dud).sort((a, b) => a.land - b.land)[0];
      if (next && t >= next.at) { next.dud = true; return; }
      this.click?.("eye");
    },
    click(id) {
      if (id === "eye") {
        if (!eye.open || eye.shut || mega.fired || t >= STORM.mega) return;
        if (--eye.hp <= 0) { eye.shut = true; mega.thin = true; happened({ type: "broke", cells: [] }); }
        return;
      }
      // the struck square: press it while it still crackles and the charge goes into the ground instead of the water
      const sk = strikes.find(x => x.id === id);
      if (sk && sk.done && !sk.dud && !sk.grounded && t < sk.land + STORM.wait) { sk.grounded = true; sk.groundedAt = t; happened({ type: "broke", cells: [] }); }
    },
    blocks: (r, c) => (scorch.get(key(r, c)) ?? 0) > t,
    speed: () => 1.15,
    over: () => false,
    marks: () => {
      const live = [...scorch].filter(([, until]) => until > t);
      return [
        { kind: "scorch", cells: live.filter(([, u]) => u - t > STORM.fade).map(([k]) => squareOf(k)) },
        { kind: "scorch-out", cells: live.filter(([, u]) => u - t <= STORM.fade).map(([k]) => squareOf(k)) },
      ];
    },
    chip: () => (t < STORM.omen ? "\u{1F329}\uFE0F The Sky Breaks"
      : t < STORM.eyeFrom ? "\u{1F329}\uFE0F Ground the Strikes"
      : t < STORM.mega ? (eye.shut ? "\u{1F329}\uFE0F The Eye Is Shut" : "\u{1F329}\uFE0F Shut the Eye")
      : t < STORM.drainFrom ? "\u{1F329}\uFE0F The Mega-Bolt" : "\u{1F329}\uFE0F Draining"),
    left: () => Math.max(0, 1 - t / STORM.seconds),
    tempest: () => ({ t, size, water: water(), strikes, eye, mega, hail }),
  };
}

// ---- The Yeti: the Ice Age. A blizzard takes the screen, waves of frost lock letters in ice, and the Yeti's fist breaks what is still frozen ----
export const ICE = {
  seconds: 30, omen: 3,
  /** The frost waves: when the first comes, the gap, how long frost takes to cross its two rows. */
  first: 4.6, gap: 5.2, sweep: 1.2, tele: 1,
  /** After a wave begins: the first square cracks (always), the heat vent opens, and the spike wipes a whole row unless it is thawed. */
  crack: 0.45, vent: 0.5, spike: 3.4,
  gustFrom: 5.4, gustGap: 4.4, gustFly: 0.5,
  /** The board seals in ice; a heat vent opens for each third of its rows, and each takes two clicks. */
  seal: 19.6, sealVents: [20.4, 21.8, 23.2], sealClicks: 2,
  /** The fist is raised, then comes down; the ice melts and drains. */
  raise: 22.4, fist: 26, drainTo: 29.6, rime: 6, fade: 3,
};
export interface IceWave {
  id: string; at: number; side: 0 | 1; rows: [number, number];
  /** How far the frost has crossed, 0 to 1. */
  front: number; cracked: boolean; thawedAt: number; wiped: boolean;
  /** The square the frost started from. */
  source: Square | null;
}
export interface IceVent { id: string; kind: "wave" | "seal"; side: 0 | 1; row: number; from: number; until: number; hp: number; max: number; done: boolean; doneAt: number }
export interface Ice {
  t: number;
  size: number;
  /** How hard the blizzard blows, 0 to 1. */
  blizzard: number;
  /** A touch screen: the vents slide, there is no cursor to make slippery. */
  slide: boolean;
  waves: IceWave[];
  vents: IceVent[];
  frozen: Square[];
  sealed: boolean; sealAt: number;
  shards: { r: number; c: number; at: number; done: boolean }[];
  spikes: { r: number; c: number; at: number; wide: boolean }[];
  melts: { r: number; c: number; at: number }[];
  fist: { raise: number; landed: boolean; at: number; impact: Square[] };
  /** What the fist broke, for drawing. */
  broke: Square[];
}

function iceage({ host, random, happened, strength }: Setup): Effect {
  const size = host.size;
  const count = strength > 0.85 ? 3 : 2, gusts = strength > 0.85 ? 4 : 3;
  const frozen = new Map<string, string>();                    // square -> the group that thaws it
  const rime = new Map<string, number>();
  const waves: IceWave[] = [], vents: IceVent[] = [], shards: Ice["shards"] = [], spikes: Ice["spikes"] = [], melts: Ice["melts"] = [];
  const plans = new Map<string, { r: number; c: number; due: number }[]>();
  const fist: Ice["fist"] = { raise: 0, landed: false, at: 0, impact: [] };
  const melting: { k: string; due: number }[] = [];             // ice that has been told to thaw, and when it lets go
  let broke: Square[] = [];
  let t = 0, sealed = false, sealAt = 0, slide = false;

  const open = (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size && host.solution()[r]![c] !== ".";
  const hasLetter = (r: number, c: number) => !!host.letters()[r]![c] && !host.locked(r, c);
  const third = (r: number) => Math.min(2, Math.floor(r * 3 / size));
  const done = () => completeSquares(host);
  const free = (r: number, c: number, finished: Set<string>) => open(r, c) && !host.locked(r, c) && !frozen.has(key(r, c)) && !finished.has(key(r, c));
  const everyOpen = () => { const out: Square[] = []; for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (open(r, c)) out.push([r, c]); return out; };

  /** The letters on these squares are gone, and the squares are rimed over for a while. */
  function shatter(cells: Square[]) {
    const real = cells.filter(([r, c]) => open(r, c) && !host.locked(r, c));
    real.forEach(([r, c]) => { frozen.delete(key(r, c)); rime.set(key(r, c), Math.min(t + ICE.rime, ICE.seconds - 0.1)); });
    const gone = real.filter(([r, c]) => hasLetter(r, c));
    if (!gone.length) return;
    host.set(gone.map(([r, c]) => [r, c, ""]));
    happened({ type: "took", cells: gone });
  }
  /** The vent's heat runs along the ice: each square lets go a moment after the one before it, from the vent's side. */
  function thaw(group: string, side: 0 | 1) {
    for (const [k, g] of [...frozen]) {
      if (g !== group) continue;
      const c = squareOf(k)[1];
      frozen.set(k, "melting");
      melting.push({ k, due: t + 0.15 + 0.9 * (side ? size - 1 - c : c) / Math.max(1, size - 1) });
    }
  }

  function startWave(i: number) {
    const finished = done(), side = (i % 2) as 0 | 1;
    let best = { score: -1, r0: 0 };
    for (let r0 = 0; r0 < size - 1; r0++) {
      let n = 0;
      for (const r of [r0, r0 + 1]) for (let c = 0; c < size; c++) if (free(r, c, finished)) n += hasLetter(r, c) ? 1.2 : 0.4;
      const score = n + random() * 1.5 - (waves.some(w => Math.abs(w.rows[0] - r0) < 2) ? 2 : 0);
      if (score > best.score) best = { score, r0 };
    }
    const rows: [number, number] = [best.r0, best.r0 + 1];
    const plan: { r: number; c: number; due: number }[] = [];
    for (const r of rows) for (let c = 0; c < size; c++) if (free(r, c, finished)) plan.push({ r, c, due: ICE.first + i * ICE.gap + ICE.sweep * (side ? size - 1 - c : c) / Math.max(1, size - 1) });
    plan.sort((a, b) => a.due - b.due);
    const src = plan.find(p => hasLetter(p.r, p.c)) ?? plan[0];
    const w: IceWave = { id: "w" + i, at: ICE.first + i * ICE.gap, side, rows, front: 0, cracked: false, thawedAt: -1, wiped: false, source: src ? [src.r, src.c] : null };
    waves.push(w);
    plans.set(w.id, plan);
    if (plan.length) vents.push({ id: w.id, kind: "wave", side, row: (rows[0] + rows[1]) / 2, from: w.at + ICE.vent, until: w.at + ICE.spike, hp: 1, max: 1, done: false, doneAt: 0 });
  }

  function seal() {
    sealed = true; sealAt = t;
    const finished = done();
    for (const [r, c] of everyOpen()) {
      if (host.locked(r, c) || finished.has(key(r, c))) continue;
      frozen.set(key(r, c), "s" + third(r));
    }
    [0, 1, 2].forEach(g => vents.push({ id: "s" + g, kind: "seal", side: (g % 2) as 0 | 1, row: Math.min(size - 1, (g + 0.5) * size / 3 - 0.5), from: ICE.sealVents[g]!, until: ICE.fist, hp: ICE.sealClicks, max: ICE.sealClicks, done: false, doneAt: 0 }));
  }

  function plan() {
    // the fist comes down on the row nearest the middle that still holds letters, four knuckles wide
    const mid = (size - 1) / 2;
    const rows = [...Array(size).keys()].filter(r => [...Array(size).keys()].some(c => hasLetter(r, c))).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    const r = rows[0] ?? Math.round(mid), c0 = Math.max(0, Math.round((size - 4) / 2));
    fist.impact = [0, 1, 2, 3].map(k => [r, c0 + k] as Square).filter(([a, b]) => open(a, b));
  }

  function land() {
    fist.landed = true; fist.at = t;
    // ice already told to thaw is let go in time; the rest, and the knuckles' own squares, break
    const hit = [...[...frozen].filter(([, g]) => g !== "melting").map(([k]) => squareOf(k)), ...fist.impact];
    for (const [k, g] of [...frozen]) if (g === "melting") frozen.delete(k);
    broke = hit.filter(([r, c]) => hasLetter(r, c));
    shatter(hit);
  }

  return {
    lasts: ICE.seconds,
    start() { host.say("The mountain breathes."); },
    why: "That square is frozen.",
    pointer: "slip" as const,
    touch(on) { slide = on; },
    step(dt) {
      t += dt;
      for (let i = waves.length; i < count && t >= ICE.first + i * ICE.gap - ICE.tele; i++) startWave(i);
      for (const w of waves) {
        const list = plans.get(w.id) ?? [];
        w.front = clamp((t - w.at) / ICE.sweep);
        if (w.thawedAt < 0) {
          const finished = done();
          for (const p of list) if (p.due <= t && free(p.r, p.c, finished)) frozen.set(key(p.r, p.c), w.id);
        }
        // the first square cracks and its letter goes, whatever you do
        if (!w.cracked && t >= w.at + ICE.crack) {
          w.cracked = true;
          if (w.source) { spikes.push({ r: w.source[0], c: w.source[1], at: t, wide: false }); shatter([w.source]); }
        }
        // unless it was thawed, a spike erupts from the frost and wipes the whole row
        if (!w.wiped && w.thawedAt < 0 && t >= w.at + ICE.spike && w.source) {
          w.wiped = true;
          const [r, c] = w.source, finished = done();
          spikes.push({ r, c, at: t, wide: true });
          shatter([...Array(size).keys()].filter(b => open(r, b) && !finished.has(key(r, b))).map(b => [r, b] as Square));
        }
      }
      // the blizzard flings a shard at a letter now and then
      for (let i = 0; i < gusts; i++) {
        const when = ICE.gustFrom + i * ICE.gustGap;
        if (t >= when && shards.length <= i) {
          const finished = done(), loose = everyOpen().filter(([r, c]) => hasLetter(r, c) && !finished.has(key(r, c)));
          const pool = loose.filter(([r, c]) => !frozen.has(key(r, c)));
          const hit = (pool.length ? pool : loose)[Math.floor(random() * (pool.length ? pool : loose).length)];
          shards.push({ r: hit?.[0] ?? 0, c: hit?.[1] ?? 0, at: t + ICE.gustFly, done: !hit });
        }
      }
      for (const s of shards) if (!s.done && t >= s.at) { s.done = true; shatter([[s.r, s.c]]); }
      if (!sealed && t >= ICE.seal) seal();
      if (!fist.impact.length && t >= ICE.raise) plan();
      fist.raise = clamp((t - ICE.raise) / (ICE.fist - ICE.raise));
      if (!fist.landed && t >= ICE.fist) land();
      const let_go: Square[] = [];
      for (let i = melting.length - 1; i >= 0; i--) {
        const m = melting[i]!;
        if (m.due > t) continue;
        melting.splice(i, 1);
        if (frozen.get(m.k) === "melting") { frozen.delete(m.k); let_go.push(squareOf(m.k)); }
      }
      if (let_go.length) { let_go.forEach(([r, c]) => melts.push({ r, c, at: t })); happened({ type: "broke", cells: let_go }); }
      for (let i = melts.length - 1; i >= 0; i--) if (t - melts[i]!.at > 3) melts.splice(i, 1);
    },
    // a finished word thaws the frost that is nearest to wiping a row, or the third of the sealed board with the most ice
    word() {
      const wave = waves.filter(w => w.thawedAt < 0 && !w.wiped && [...frozen.values()].includes(w.id)).sort((a, b) => a.at - b.at)[0];
      if (wave) { wave.thawedAt = t; const v = vents.find(x => x.id === wave.id); if (v) v.done = true, v.doneAt = t; thaw(wave.id, wave.side); return; }
      if (!sealed || fist.landed) return;
      const groups = ["s0", "s1", "s2"].map(g => ({ g, n: [...frozen.values()].filter(x => x === g).length })).sort((a, b) => b.n - a.n)[0];
      if (groups && groups.n) { const v = vents.find(x => x.id === groups.g); if (v) v.done = true, v.doneAt = t; thaw(groups.g, v?.side ?? 0); }
    },
    click(id) {
      const v = vents.find(x => x.id === id);
      if (!v || v.done || t < v.from || t >= v.until || fist.landed) return;
      if (--v.hp > 0) return;
      v.done = true; v.doneAt = t;
      const w = waves.find(x => x.id === id);
      if (w) w.thawedAt = t;
      thaw(id, v.side);
    },
    blocks: (r, c) => frozen.has(key(r, c)) || (rime.get(key(r, c)) ?? 0) > t,
    speed: () => 1.12,
    over: () => false,
    marks: () => {
      const live = [...rime].filter(([, until]) => until > t);
      return [
        { kind: "glacier", cells: [...frozen.keys()].map(squareOf) },
        { kind: "rime", cells: live.filter(([, u]) => u - t > ICE.fade).map(([k]) => squareOf(k)) },
        { kind: "rime-out", cells: live.filter(([, u]) => u - t <= ICE.fade).map(([k]) => squareOf(k)) },
      ];
    },
    chip: () => (t < ICE.omen ? "\u{1F3D4}️ The Blizzard Rises"
      : t < ICE.seal ? "\u{1F3D4}️ Melt the Frost"
      : t < ICE.fist ? "\u{1F3D4}️ Thaw the Ice Before the Fist"
      : t < ICE.drainTo ? "\u{1F3D4}️ Thawing" : "\u{1F3D4}️ The Blizzard Ends"),
    left: () => Math.max(0, 1 - t / ICE.seconds),
    iceage: () => ({
      t, size, slide, waves, vents, frozen: [...frozen.keys()].map(squareOf), sealed, sealAt, shards, spikes, melts, fist, broke,
      blizzard: clamp(t / ICE.omen) * (1 - clamp((t - ICE.fist) / (ICE.drainTo - ICE.fist)) * 0.85),
    }),
  };
}

export const EFFECTS: Partial<Record<Kind, (setup: Setup) => Effect>> = {
  avalanche, iceage, codex, panic, syscrash, circus, ride, fleet, chapter, factory, tomb, nutstorm, titan, thunder, tornado, sandglass, bigtop, crash, overdue, belt, eruption, magma, armada, solar, fortress, tempest, stampede, deep, swallow, cavein,
  fork, horizon, revelation,
};
