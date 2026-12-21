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
  /** The Magma Wyrm's lava and meteors, for drawing. */
  magma?(): { rows: number; coming: { at: Square; left: number; of: number }[] };
  /** The Dragon Armada's dragons, its elder and where its clock is, for drawing. */
  armada?(): Armada;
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
export const ARMADA = { seconds: 20, omen: 3, dive: 4.2, gap: 1.7, climax: 12.8, blast: 16.4, hits: 3, elder: 4 };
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
  const dragons: Dragon[] = [...Array(count).keys()].map(i => ({
    id: "d" + i, down: i % 2 === 1, line: lines[i % 2]![Math.floor(i / 2) % size]!, dir: random() < 0.5 ? 1 : -1,
    start: ARMADA.omen + Math.floor(i / 2) * ARMADA.gap * (8 / Math.max(6, count)) + (i % 2) * 0.55, hp: ARMADA.hits, cooled: false, cooledAt: 0, done: -1,
  }));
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

export const EFFECTS: Partial<Record<Kind, (setup: Setup) => Effect>> = {
  avalanche, thunder, tornado, sandglass, bigtop, crash, overdue, belt, eruption, magma, armada, stampede, deep, swallow, cavein,
  fork, horizon, revelation,
};
