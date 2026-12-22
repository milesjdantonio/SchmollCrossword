// @vitest-environment jsdom
// The ultimates without a screen: who may use one, the meter, the three lines, and each effect's way out. Also that
// every boss past the first five has an entry, and every effect built so far marks the board and can be undone.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { AIR, AVALANCHE, ICE, BELT, CAVEIN, CHARGE, CRASH, DIGEST, EFFECTS, ARMADA, SOLAR, FORT, STORM, MAGMA, MIRRORS, REVEAL, SAND, STAMPEDE, STAMP, TWISTER, UNWRITE, WINDOWS, type Effect } from "./effects";
import { type Host, key, type Square, type Word } from "./host";
import { type Entry, possible, ultimateOf, ULTIMATES } from "./list";
import { LONGEST, createRun, LINES, TIMES, TORN_COST, type View } from "./run";

const SOLUTION = ["CABIN", "AWARE", "BASIC", "IRIEA", "NECAT"];

function board() {
  const letters = SOLUTION.map(row => Array.from(row, () => ""));
  const words: Word[] = [];
  for (let r = 0; r < 5; r++) words.push({ id: "across" + r, cells: [0, 1, 2, 3, 4].map(c => [r, c] as Square) });
  for (let c = 0; c < 5; c++) words.push({ id: "down" + c, cells: [0, 1, 2, 3, 4].map(r => [r, c] as Square) });
  const locked = new Set<string>();
  const touched: string[] = [];                       // locked squares something tried to write
  const said: string[] = [];
  let bossLost = 0, bossGot = 0, tore = 0;
  const cursor: Square = [0, 0];
  const cells = SOLUTION.map(row => Array.from(row, () => document.createElement("div")));
  const host: Host = {
    world: "snow", size: 5,
    solution: () => SOLUTION,
    letters: () => letters,
    words: () => words,
    locked: (r, c) => locked.has(key(r, c)),
    set: list => {
      for (const [r, c, ch] of list) {
        if (locked.has(key(r, c))) touched.push(key(r, c));
        else letters[r]![c] = ch;
      }
    },
    cell: (r, c) => cells[r]![c]!,
    clue: () => null,
    clueBar: () => null,
    current: () => null,
    cursor: () => cursor,
    bossGain: n => { bossGot += n; },
    bossLose: n => { bossLost += n; },
    say: text => said.push(text),
    notice: () => {},
    tore: () => { tore++; },
  };
  const fill = (word: Word) => { for (const [r, c] of word.cells) letters[r]![c] = SOLUTION[r]![c]!; };
  return { host, letters, words, locked, touched, said, fill, cursor, get bossLost() { return bossLost; }, get bossGot() { return bossGot; }, get tore() { return tore; } };
}

const view = () => ({
  meter: vi.fn(), call: vi.fn(), write: vi.fn(), tear: vi.fn(), stopped: vi.fn(), land: vi.fn(), draw: vi.fn(),
  happened: vi.fn(), end: vi.fn(), hide: vi.fn(),
}) satisfies View;

const calm = { botTime: 100, enraged: false, pending: false };
const seeded = () => { let n = 7; return () => (n = (n * 16807) % 2147483647) / 2147483647; };

/** A run of the given world's ultimate, with its meter just filled. */
// pages a boss no longer uses: their rules are kept, and the older tests still try them
const OLD: Record<string, () => Entry> = {
  rift: () => ({ ...ULTIMATES.rift!, kind: "revelation", seconds: 25 }),
  arcade: () => ({ ...ULTIMATES.arcade!, kind: "crash", seconds: 22 }),
  overdrive: () => ({ ...ULTIMATES.overdrive!, kind: "fork", seconds: 15 }),
  dunes: () => ({ ...ULTIMATES.dunes!, kind: "swallow", seconds: 15 }),
  carnival: () => ({ ...ULTIMATES.carnival!, kind: "bigtop", seconds: 20 }),
  library: () => ({ ...ULTIMATES.library!, kind: "overdue", seconds: 32 }),
  atlantis: () => ({ ...ULTIMATES.atlantis!, kind: "deep", seconds: 20 }),
  hollow: () => ({ ...ULTIMATES.hollow!, kind: "stampede", seconds: 15 }),
  desert: () => ({ ...ULTIMATES.desert!, kind: "sandglass", seconds: 18 }),
  robot: () => ({ ...ULTIMATES.robot!, kind: "belt", seconds: 15 }),
  cave: () => ({ ...ULTIMATES.cave!, kind: "cavein" as const, seconds: 18 }),
};
const older = (world: string) => OLD[world]?.() ?? ULTIMATES[world]!;

function running(world: string, entry = older(world)) {
  const b = board(), v = view();
  b.host.world = world;
  const run = createRun(entry, b.host, v, seeded());
  const pass = (seconds: number, info = calm) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) run.step(0.1, info); };
  return { ...b, board: b, view: v, run, pass };
}
const toWriting = (r: ReturnType<typeof running>) => { r.run.fillNow(); r.run.step(0.1, calm); r.pass(TIMES.call + 0.05); };
const toActive = (r: ReturnType<typeof running>) => { toWriting(r); r.pass(TIMES.writing + 0.05); };

// the rules of ultimates not yet in the game: each tried by itself, before it has anything to show
function trial(world: string, entry = older(world)) {
  const b = board(), v = view();
  b.host.world = world;
  const run = createRun({ ...entry, ready: true }, b.host, v, seeded());
  const pass = (seconds: number) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) run.step(0.1, calm); };
  const toLand = () => { run.fillNow(); run.step(0.1, calm); pass(TIMES.call + TIMES.writing + 0.3); };
  const marks = (kind: string) => (v.draw.mock.calls.at(-1)![0].marks().find((m: { kind: string }) => m.kind === kind)?.cells ?? []) as Square[];
  const effect = () => v.draw.mock.calls.at(-1)![0] as Effect;
  return { ...b, board: b, view: v, run, pass, toLand, marks, effect };
}

// Event Horizon is no longer the Void's page, but its rules are kept
const horizonEntry = () => ({ ...ULTIMATES.space!, kind: "horizon" as const, seconds: 18 });

// The Avalanche is no longer the Yeti's page, but its rules are kept
const avalancheEntry = () => ({ ...ULTIMATES.snow!, kind: "avalanche" as const, seconds: 15 });

// Charged Sky is no longer Thunderhead's page, but its rules are kept
const thunderEntry = () => ({ ...ULTIMATES.rain!, kind: "thunder" as const, seconds: 20 });

// The Tornado is no longer Sir Squall's page, but its rules are kept
const tornadoEntry = () => ({ ...ULTIMATES.sky!, kind: "tornado" as const, seconds: 15 });

// Rising Lava is no longer the Magma Wyrm's page, but its rules are kept
const lavaEntry = () => ({ ...ULTIMATES.volcano!, kind: "magma" as const, seconds: 15 });

describe("the ultimates still to be drawn", () => {
  it("Rising Lava: it climbs and wipes what it covers, a meteor lands unless held, and a word cools it", () => {
    const r = trial("volcano", lavaEntry());
    r.toLand();
    expect(r.marks("rock").length).toBeGreaterThan(0);
    const [a, b] = r.marks("rock")[0]!;
    r.letters[a]![b] = SOLUTION[a]![b]!;
    r.pass(0.1);
    expect(r.marks("held")).toContainEqual([a, b]);
    r.letters[4]![0] = "Q";
    r.pass(MAGMA.rise + 0.2);
    expect(r.marks("magmalava").length).toBeGreaterThan(0);
    expect(r.letters[4]![0]).toBe("");
    const before = r.marks("magmalava").length;
    r.run.word(r.words[0]!.cells);
    expect(r.marks("magmalava").length).toBeLessThan(before);
    r.pass(lavaEntry().seconds);
    expect(r.letters[a]![b]).toBe(SOLUTION[a]![b]);
    expect(r.run.state).not.toBe("active");
  });

  it("Rising Lava: it never climbs past 40% of the rows, and only blocks squares that still need a letter", () => {
    const r = trial("volcano", lavaEntry());
    r.toLand();
    r.pass(MAGMA.rise * 4);                                              // (12 s: it is still going)
    const lava = r.marks("magmalava");
    expect(lava.length).toBeGreaterThan(0);
    expect(Math.max(...lava.map(([a]) => 4 - a))).toBeLessThanOrEqual(1);       // at most 2 of 5 rows from the bottom
    const [a, b] = lava[0]!;
    expect(r.run.blocks(a, b)).toBe(true);
    r.letters[a]![b] = SOLUTION[a]![b]!;
    expect(r.run.blocks(a, b)).toBe(false);                                     // a right letter is never in the way
  });

  it("Meteor Shower: no more than the most at once, and a finished word turns the oldest aside", () => {
    const r = trial("volcano", lavaEntry());
    r.toLand();
    r.pass(MAGMA.meteor * 8);
    expect(r.marks("rock").length).toBeLessThanOrEqual(MAGMA.most);
    const before = r.marks("rock").length;
    if (before > 0) {
      r.run.word(r.words[0]!.cells);
      expect(r.marks("rock").length).toBeLessThan(before + 1);
    }
  });

  it("Dragon Armada: the dragons burn your letters, and clicking a dragon's eye three times stops it", () => {
    const burned = (cool: boolean) => {
      const r = trial("volcano");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      const full = r.letters.flat().filter(Boolean).length;
      r.toLand();
      const effect = r.effect();
      if (cool) for (let t = 0; t < ARMADA.blast + 1; t += 0.1) {
        for (const d of effect.armada!().dragons) effect.click!(d.id);
        effect.click!("elder");
        r.pass(0.1);
      }
      r.pass(ARMADA.seconds + 1);
      expect(r.run.state).not.toBe("active");
      return full - r.letters.flat().filter(Boolean).length;
    };
    const ignored = burned(false), fought = burned(true);
    expect(ignored).toBeGreaterThan(SOLUTION.join("").replace(/\./g, "").length * 0.35);
    expect(fought).toBeLessThan(ignored / 2);
  });

  it("The Solar System: the planets burn what they land on, and clicking a planet three times knocks it back", () => {
    const lost = (fight: boolean) => {
      const r = trial("space");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      const full = r.letters.flat().filter(Boolean).length;
      r.toLand();
      const effect = r.effect(), seen = new Set<string>();
      for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
        if (fight) {
          for (const th of effect.solar!().throws) for (let i = 0; i < 4; i++) effect.click!(th.id);
          for (let i = 0; i < SOLAR.sunHits; i++) effect.click!("sun");
        }
        r.pass(0.1);
        for (const m of effect.marks()) if (m.cells.length) seen.add(m.kind);
      }
      expect(r.run.state).not.toBe("active");
      return { gone: full - r.letters.flat().filter(Boolean).length, seen };
    };
    const ignored = lost(false), fought = lost(true);
    expect(ignored.gone).toBeGreaterThan(SOLUTION.join("").replace(/\./g, "").length * 0.5);
    // countered perfectly it still costs you: every planet grazes and the Sun's last flare lands
    expect(fought.gone).toBeGreaterThan(0);
    expect(fought.gone).toBeLessThan(ignored.gone * 0.85);
    // Venus rots a cloud, Uranus freezes columns, Mars's dust changes letters and Saturn's rings hold words
    for (const kind of ["scar", "gas", "frost", "dust", "held"]) expect([...ignored.seen], kind).toContain(kind);
  });

  it("The Solar System: Saturn's rings carry words to the Void, and clicking a ring twice gives its word back", () => {
    const run = (free: boolean) => {
      const r = trial("space");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      r.toLand();
      const effect = r.effect();
      let sawRing = false, heldWord = false, restored = false;
      for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
        r.pass(0.1);
        for (const g of effect.solar!().rings) {
          if (!g.cells.length) continue;
          sawRing = true;
          if (g.taken && !g.freed && !g.gone) {
            heldWord = true;
            expect(effect.blocks(g.cells[0]![0], g.cells[0]![1])).toBe(true);
            if (free) { effect.click!(g.id); effect.click!(g.id); }
          }
          if (g.freed && g.taken && g.cells.every(([a, b]) => r.letters[a]![b] === g.letters[g.cells.findIndex(([x, y]) => x === a && y === b)])) restored = true;
        }
      }
      return { sawRing, heldWord, restored, boss: r.board.bossGot };
    };
    const left = run(false), freed = run(true);
    expect(left.sawRing && left.heldWord).toBe(true);
    expect(left.boss).toBeGreaterThan(0);
    expect(freed.restored).toBe(true);
    expect(freed.boss).toBeLessThan(left.boss);
  });

  it("The Solar System: Mars's dust turns letters into other letters instead of taking them", () => {
    const r = trial("space");
    SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
    r.toLand();
    const effect = r.effect();
    let changed = 0;
    for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
      r.pass(0.1);
      for (const [a, b] of effect.marks().find(m => m.kind === "dust")!.cells) {
        const here = r.letters[a]![b];
        if (here && here !== SOLUTION[a]![b]) changed++;
      }
    }
    expect(changed).toBeGreaterThan(0);
  });

  it("The Solar System: Venus's cloud and Uranus's ice stop typing for a while, then let go", () => {
    const r = trial("space");
    r.toLand();
    const effect = r.effect();
    let blockedAt = -1, freeAgain = false;
    for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
      r.pass(0.1);
      const cells = [...effect.marks().find(m => m.kind === "gas")!.cells, ...effect.marks().find(m => m.kind === "frost")!.cells];
      if (cells.length) { blockedAt = t; expect(effect.blocks(cells[0]![0], cells[0]![1])).toBe(true); }
      else if (blockedAt >= 0) freeAgain = true;
    }
    expect(blockedAt).toBeGreaterThan(SOLAR.hold);
    expect(freeAgain).toBe(true);
  });

  it("The Solar System: a weaker Void throws fewer planets, and keeps the big ones", () => {
    const planets = (torn: number) => {
      const r = running("space");
      toWriting(r);
      for (let i = 0; i < torn; i++) r.run.word(r.words[i]!.cells);
      r.pass(TIMES.writing + 0.05);
      r.pass(SOLAR.hold + 60);
      return r.view.draw.mock.calls.at(-1)?.[0]?.solar?.().throws.map((x: { planet: string }) => x.planet) as string[] | undefined;
    };
    const whole = planets(0), weak = planets(2);
    expect(whole).toHaveLength(8);
    expect(weak!.length).toBeLessThan(8);
    expect(weak).toContain("jupiter");
  });

  it("The Sky Fortress: shells make craters, drones burn rows, and jamming and shooting down still leaves a cost", () => {
    const lost = (fight: boolean) => {
      const r = trial("sky");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      const full = r.letters.flat().filter(Boolean).length;
      r.toLand();
      const effect = r.effect(), seen = new Set<string>();
      for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
        if (fight) {
          for (const c of effect.fortress!().cannons) for (let i = 0; i < 2; i++) effect.click!(c.id);
          for (const d of effect.fortress!().drones) effect.click!(d.id);
          for (let i = 0; i < FORT.gunHits; i++) effect.click!("gun");
        }
        r.pass(0.1);
        for (const m of effect.marks()) if (m.cells.length) seen.add(m.kind);
      }
      expect(r.run.state).not.toBe("active");
      return { gone: full - r.letters.flat().filter(Boolean).length, seen };
    };
    const ignored = lost(false), fought = lost(true);
    expect(ignored.gone).toBeGreaterThan(SOLUTION.join("").replace(/\./g, "").length * 0.4);
    // countered perfectly the cannons are jammed and the crystal cracked, yet the thin beam and the first strafe get through
    expect(fought.gone).toBeGreaterThan(0);
    expect(fought.gone).toBeLessThan(ignored.gone);
    for (const kind of ["crater", "burn"]) expect([...ignored.seen], kind).toContain(kind);
  });

  it("The Sky Fortress: a crater stops typing for a while then lets go, and a jammed cannon's shell misfires small", () => {
    const r = trial("sky");
    r.toLand();
    const effect = r.effect();
    r.pass(FORT.omen + FORT.tele + 0.3);
    const first = effect.fortress!().shots[0]!;
    expect(first.done).toBe(true);
    expect(first.dud).toBe(false);
    const crater = effect.marks().find(m => m.kind === "crater")!.cells;
    expect(crater.length).toBeGreaterThan(0);
    expect(effect.blocks(crater[0]![0], crater[0]![1])).toBe(true);
    r.pass(FORT.stay + 1);
    // (a square a later shell hit again would be blocked afresh)
    const later = effect.fortress!().shots.slice(1).flatMap(x => x.cells.map(([a, b]) => key(a, b)));
    const once = first.cells.find(([a, b]) => !later.includes(key(a, b)));
    if (once) expect(effect.blocks(once[0], once[1])).toBe(false);
    // jam the next cannon as it aims
    const aiming = effect.fortress!().shots.find(x => !x.done);
    expect(aiming).toBeTruthy();
    effect.click!(`c${aiming!.cannon}`); effect.click!(`c${aiming!.cannon}`);
    expect(aiming!.dud).toBe(true);
    expect(aiming!.cells.length).toBeLessThanOrEqual(5);
  });

  it("The Storm Breaks: the water rises, a strike's shock runs through the wet squares, and grounding, a word and the eye still leave a cost", () => {
    const lost = (fight: boolean) => {
      const r = trial("rain");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      const full = r.letters.flat().filter(Boolean).length;
      r.toLand();
      const effect = r.effect();
      let deepest = 0, ran = 0;
      for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
        const st = effect.tempest!();
        if (fight) {
          for (const sk of st.strikes.filter(x => x.done && !x.dud && !x.grounded)) effect.click!(sk.id);
          if (st.eye.open) for (let i = 0; i < STORM.eyeHits; i++) effect.click!("eye");
        }
        r.pass(0.1);
        deepest = Math.max(deepest, effect.tempest!().water);
        ran = Math.max(ran, ...effect.tempest!().strikes.map(x => x.radius));
      }
      expect(r.run.state).not.toBe("active");
      return { gone: full - r.letters.flat().filter(Boolean).length, full, deepest, ran };
    };
    const ignored = lost(false), fought = lost(true);
    expect(ignored.deepest).toBeGreaterThan(0.95);
    expect(ignored.ran).toBeCloseTo(STORM.reach, 5);
    expect(ignored.gone).toBeGreaterThan(ignored.full * 0.6);
    // grounded in time, the water never carries it: only the struck squares, the hail and a thin mega-bolt are lost
    expect(fought.ran).toBe(0);
    expect(fought.gone).toBeGreaterThan(0);
    expect(fought.gone).toBeLessThan(ignored.gone);
  });

  it("The Storm Breaks: a strike is grounded by pressing its square in time, not after, and a finished word grounds the next bolt", () => {
    const run = (how: "late" | "early" | "word" | "none") => {
      const r = trial("rain");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = ch; }));
      r.toLand();
      const effect = r.effect();
      r.pass(STORM.first - STORM.tele + 0.2);
      if (how === "word") effect.word({ cells: [] } as never);
      r.pass(STORM.tele);
      const sk = effect.tempest!().strikes[0]!;
      expect(sk.done).toBe(true);
      if (how === "early") effect.click!(sk.id);
      r.pass(STORM.wait + 0.1);
      if (how === "late") effect.click!(sk.id);
      r.pass(2);
      return effect.tempest!().strikes[0]!;
    };
    expect(run("none").radius).toBeGreaterThan(1);
    expect(run("early").grounded).toBe(true);
    expect(run("early").radius).toBe(0);
    expect(run("late").grounded).toBe(false);
    expect(run("late").radius).toBeGreaterThan(1);
    const word = run("word");
    expect(word.dud).toBe(true);
    expect(word.radius).toBe(0);
  });

  it("Noise and Overdue: keys fill the meter and a shriek clears loose letters; the hand takes a finished word", () => {
    const r = trial("library");
    r.toLand();
    const effect = r.effect();
    r.letters[4]![0] = "N";
    for (let i = 0; i < 16; i++) effect.typed!(4, 0, "N");
    expect(r.letters[4]![0]).toBe("");
    r.fill(r.words[0]!);
    const gained = r.board.bossGot;
    r.pass(STAMP * 2 + 0.2);
    expect(r.letters[0]!.every(ch => ch === "")).toBe(true);
    expect(r.board.bossGot).toBeGreaterThan(gained);
  });

  it("Noise and Overdue: a new word slaps the hand away once", () => {
    const r = trial("library");
    r.toLand();
    r.fill(r.words[0]!);
    r.run.word(r.words[0]!.cells);
    r.pass(STAMP + 0.2);
    expect(r.letters[0]!.every(ch => ch !== "")).toBe(true);
  });

  it("Assembly Line: the rows slide, and a word jams the belt and returns its row", () => {
    const r = trial("robot");
    r.toLand();
    r.pass(BELT.every);
    expect(r.effect().shifts!()).toEqual([1, 1, 1, 1, 1]);
    r.run.word(r.words[1]!.cells);                    // the second row
    r.pass(BELT.jam - 0.5);
    expect(r.effect().shifts!()).toEqual([1, 0, 1, 1, 1]);
  });

  it("Swallowed: the board is digested from the edges, and a finished word spits a ring back", () => {
    const r = trial("dunes");
    r.letters[0]![0] = "Q";
    r.letters[2]![2] = "Z";
    r.toLand();
    r.pass(DIGEST.first + DIGEST.every * 3);
    const gone = [...r.marks("swallowed")];
    expect(gone).toHaveLength(25);
    for (const [a, b] of gone) expect(r.run.blocks(a, b)).toBe(true);
    expect(r.letters[0]![0]).toBe("");
    r.run.word(r.words[2]!.cells);
    expect(r.marks("swallowed").length).toBeLessThan(25);
    expect(r.run.state).toBe("active");
  });

  it("Avalanche: drifts bury squares, two clicks dig one out, and a word clears the oldest", () => {
    const r = trial("snow", avalancheEntry());
    r.toLand();
    r.pass(AVALANCHE.every * 2 + 1);
    const drifts = r.effect().windows!();
    expect(drifts.length).toBeGreaterThanOrEqual(2);
    const [a, b] = r.marks("snowed").slice(0, 1);
    expect(r.run.blocks(a![0], a![1])).toBe(true);
    for (let i = 0; i < AVALANCHE.digs; i++) r.effect().click!(drifts[0]!.id);
    expect(r.effect().windows!().some(w => w.id === drifts[0]!.id)).toBe(false);
    const before = r.effect().windows!().length;
    r.run.word(r.words[2]!.cells);
    expect(r.effect().windows!().length).toBe(Math.max(0, before - 1));
    expect(b).toBeUndefined();
  });

  it("on a touch screen the drifts slide and the squirrels take every letter they kick", () => {
    const snow = trial("snow", avalancheEntry());
    snow.toLand();
    snow.effect().touch!(true);
    snow.pass(AVALANCHE.every * 2);
    expect(snow.effect().windows!()[0]!.kind).toBe("drift slide");
    expect(snow.effect().pointer).toBe("slip");
    const squirrels = trial("hollow");
    for (const row of squirrels.letters) row.fill("Q");
    squirrels.toLand();
    squirrels.effect().touch!(true);
    squirrels.pass(30);
    expect(squirrels.effect().pointer).toBe("snatch");
  });

  it("Ice Age: waves of frost lock letters, a vent thaws a wave, and the fist breaks what is still frozen", () => {
    const play = (fight: boolean) => {
      const r = trial("snow");
      SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = "Q"; }));
      const full = r.letters.flat().filter(Boolean).length;
      r.toLand();
      const effect = r.effect();
      let frozenMost = 0, wiped = 0;
      for (let t = 0; t < effect.lasts! + 2; t += 0.1) {
        const st = effect.iceage!();
        frozenMost = Math.max(frozenMost, st.frozen.length);
        if (fight) for (const v of st.vents.filter(x => !x.done && st.t >= x.from && st.t < x.until)) for (let i = 0; i < v.max; i++) effect.click!(v.id);
        r.pass(0.1);
        wiped = Math.max(wiped, ...effect.iceage!().waves.map(w => (w.wiped ? 1 : 0)));
      }
      expect(r.run.state).not.toBe("active");
      return { gone: full - r.letters.flat().filter(Boolean).length, full, frozenMost, wiped };
    };
    const ignored = play(false), fought = play(true);
    expect(ignored.frozenMost).toBeGreaterThan(5);
    expect(ignored.wiped).toBe(1);
    expect(ignored.gone).toBeGreaterThan(ignored.full * 0.9);
    // thawed in time, no row is wiped; what is lost is each wave's first square, the blizzard's shards and the fist's knuckles
    expect(fought.wiped).toBe(0);
    expect(fought.gone).toBeGreaterThan(0);
    expect(fought.gone).toBeLessThan(ignored.gone * 0.7);
  });

  it("Ice Age: a frozen square can't be typed on, a vent thaws it in one click, and a finished word thaws the nearest frost", () => {
    const r = trial("snow");
    SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = "Q"; }));
    r.toLand();
    const effect = r.effect();
    r.pass(ICE.first + ICE.sweep + 0.6);
    const st = effect.iceage!();
    expect(st.frozen.length).toBeGreaterThan(0);
    const [fr, fc] = st.frozen[0]!;
    expect(r.run.blocks(fr, fc)).toBe(true);
    expect(effect.marks().find(m => m.kind === "glacier")!.cells.length).toBe(st.frozen.length);
    const vent = st.vents[0]!;
    effect.click!(vent.id);
    expect(effect.iceage!().vents[0]!.done).toBe(true);
    expect(effect.iceage!().frozen.length).toBeGreaterThan(0);     // the heat runs along the ice: it lets go a square at a time
    r.pass(1.3);
    expect(effect.iceage!().frozen.length).toBe(0);
    expect(effect.pointer).toBe("slip");
    // the next wave, ended by a finished word instead
    r.pass(ICE.gap);
    expect(effect.iceage!().frozen.length).toBeGreaterThan(0);
    const before = effect.iceage!().frozen.length;
    r.run.word(r.words[2]!.cells);
    r.pass(1.3);
    expect(effect.iceage!().frozen.length).toBeLessThan(before);
  });

  it("Ice Age: nothing frozen once the board is sealed survives the fist, and a thawed third does", () => {
    const r = trial("snow");
    SOLUTION.forEach((row, a) => [...row].forEach((ch, b) => { if (ch !== ".") r.letters[a]![b] = "Q"; }));
    r.toLand();
    const effect = r.effect();
    // the waves are thawed as they come (so no row is wiped)
    for (let t = 0; t < ICE.seal + 0.3; t += 0.1) {
      for (const v of effect.iceage!().vents.filter(x => x.kind === "wave" && !x.done)) effect.click!(v.id);
      r.pass(0.1);
    }
    expect(effect.iceage!().sealed).toBe(true);
    const open = SOLUTION.flat().join("").replace(/\./g, "").length;
    expect(effect.iceage!().frozen.length).toBeGreaterThan(open * 0.8);
    r.pass(ICE.sealVents[0]! - ICE.seal + 0.2);
    effect.click!("s0"); effect.click!("s0");
    r.pass(1.3);
    const top = effect.iceage!().frozen.length;
    expect(top).toBeLessThan(open);
    r.pass(ICE.fist - ICE.sealVents[0]! - 1.3 + 1);
    expect(effect.iceage!().fist.landed).toBe(true);
    const kept = r.letters.flat().filter(Boolean).length;
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(open);
  });

  it("Charged Sky: a charge strikes its word unless clicked in time", () => {
    const r = trial("rain", thunderEntry());
    r.toLand();
    r.pass(1.1);
    const [first] = r.effect().windows!();
    expect(first).toBeDefined();
    r.effect().click!(first!.id);
    expect(r.effect().windows!().some(w => w.id === first!.id)).toBe(false);
    r.pass(CHARGE.every * 2 + CHARGE.fuse + 0.5);
    expect(r.board.bossGot).toBeGreaterThan(0);
  });

  it("Tornado: it lifts letters and three clicks break it up, returning what it holds", () => {
    const r = trial("sky", tornadoEntry());
    for (const row of r.letters) row.fill("Q");
    r.toLand();
    r.pass(TWISTER.every * 8);
    expect(r.letters.flat().filter(ch => ch === "").length).toBeGreaterThan(0);
    for (let i = 0; i < TWISTER.hits; i++) r.effect().click!("twister");
    r.pass(0.2);
    expect(r.run.state).not.toBe("active");
  });

  it("Sandglass: hieroglyphs cover unsolved letters, and an empty glass buries a row", () => {
    const r = trial("desert");
    r.letters[1]!.fill("Q");
    r.toLand();
    expect(r.marks("hiero").length).toBeGreaterThan(0);
    r.pass(SAND.run + 0.5);
    expect(r.letters[1]!.every(ch => ch === "")).toBe(true);
    r.letters[2]!.fill("Q");
    r.pass(SAND.run * 0.5);
    r.run.word(r.words[4]!.cells);                    // flips it
    r.pass(SAND.run * 0.6);
    expect(r.letters[2]!.every(ch => ch === "Q")).toBe(true);
  });

  it("Hall of Mirrors: the quarters still away trade places again every few seconds", () => {
    const r = trial("carnival");
    r.toLand();
    const places = () => [...r.effect().places!()];
    const first = places();
    let changed = false;
    for (let i = 0; i < 6 && !changed; i++) {
      r.pass(MIRRORS.every + 0.1);
      changed = places().join() !== first.join();
    }
    expect(changed).toBe(true);
    expect([...places()].sort()).toEqual([0, 1, 2, 3]);
  });

  it("Fake Crash: the board is blocked until the keys are clicked in order, then invaders fall", () => {
    const r = trial("arcade");
    r.toLand();
    expect(r.run.blocks(0, 0)).toBe(true);
    r.effect().click!("k2");                          // out of order: starts over
    r.effect().click!("k1");
    expect(r.run.blocks(0, 0)).toBe(true);
    for (const n of [2, 3, 4]) r.effect().click!("k" + n);
    expect(r.run.blocks(0, 0)).toBe(false);
    r.pass(CRASH.every * 2);
    const [invader] = r.effect().windows!();
    expect(invader!.kind).toBe("invader");
    r.effect().click!(invader!.id);
    expect(r.effect().windows!().some(w => w.id === invader!.id)).toBe(false);
  });

  it("Event Horizon: a finished word goes into orbit and comes back turned", () => {
    const r = trial("space", horizonEntry());
    r.toLand();
    r.fill(r.words[0]!);
    r.run.word(r.words[0]!.cells);
    r.pass(UNWRITE.every + 0.3);
    expect(r.letters[0]!.every(ch => ch === "")).toBe(true);
    r.pass(UNWRITE.orbit + 0.3);
    expect(r.letters[0]![0]).toBe("N");               // CABIN, every letter one square along
  });

  it("Stampede: squirrels cross the board, and a click scares one off", () => {
    const r = trial("hollow");
    r.toLand();
    r.pass(STAMPEDE.every + 1);
    const [runner] = r.effect().windows!();
    expect(runner!.kind).toBe("runner");
    r.effect().click!(runner!.id);
    expect(r.effect().windows!().some(w => w.id === runner!.id)).toBe(false);
  });

  it("The Deep: the air drains, solving brings it back, and running out feeds the boss", () => {
    const r = trial("atlantis");
    r.toLand();
    r.pass(3);
    const low = r.effect().gauge!()!.fill;
    expect(low).toBeLessThan(1);
    r.run.word(r.words[0]!.cells);
    expect(r.effect().gauge!()!.fill).toBeGreaterThan(low);
    const before = r.board.bossGot;
    r.pass(AIR.run + 1);
    expect(r.board.bossGot - before).toBeGreaterThanOrEqual(AIR.loss);
    expect(r.run.state).not.toBe("active");
  });

  it("Cave-In: boulders burst into lava that runs down and deletes letters", () => {
    const r = trial("cave");
    for (const row of r.letters) row.fill("Q");
    r.toLand();
    r.pass(CAVEIN.boulder * 2 + 3);
    expect(r.marks("lava").length).toBeGreaterThan(0);
    expect(r.letters.flat().filter(ch => ch === "").length).toBeGreaterThan(1);
    const n = r.marks("lava").length;
    r.run.word(r.words[0]!.cells);
    expect(r.marks("lava").length).toBeLessThan(n);
  });

  it("Revelation: three short pages, then Judgment strikes four rows one after another", () => {
    const r = trial("rift");
    for (const row of r.letters) row.fill("Q");
    r.toLand();
    r.pass(REVEAL.each * 3 + 0.5);
    expect(r.effect().chip()).toContain("Judgment");
    r.pass(REVEAL.warn + 0.3);
    r.run.word(r.words[7]!.cells);                    // turns a strike aside
    r.pass((REVEAL.warn + REVEAL.gap) * REVEAL.rows + 1);
    expect(r.run.state).not.toBe("active");
  });

  it("Fork Bomb: windows pile up, a click shuts one and a word shuts a colour", () => {
    const r = trial("overdrive");
    r.toLand();
    r.pass(WINDOWS.every * 4 + 0.5);
    const effect = r.effect();
    const count = effect.windows!().length;
    expect(count).toBeGreaterThanOrEqual(4);
    effect.click!(effect.windows!()[0]!.id);
    expect(effect.windows!()).toHaveLength(count - 1);
    r.run.word(r.words[0]!.cells);
    expect(new Set(effect.windows!().map(w => w.colour)).size).toBeLessThan(WINDOWS.colours);
  });

  it("every boss in the table has its rules", () => {
    for (const [world, entry] of Object.entries(ULTIMATES)) expect(EFFECTS[entry.kind], world).toBeTypeOf("function");
  });

  it("none of them runs past the longest time, whatever adds to it", () => {
    for (const world of Object.keys(ULTIMATES)) {
      const r = trial(world);
      r.toLand();
      // right letters in unfinished words
      for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) r.letters[a]![b] = SOLUTION[a]![b]!;
      r.pass(Math.max(LONGEST, older(world).seconds) + 0.2);
      expect(r.run.state, world).not.toBe("active");
    }
  });

  it("none of them touches a locked square", () => {
    for (const world of Object.keys(ULTIMATES)) {
      const r = trial(world);
      // every square holds a wrong letter, so nothing is finished and anything may take it, except the locked ones
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) r.letters[a]![b] = "Z";
      const held: Square[] = [[0, 0], [1, 2], [2, 2], [3, 4]];
      for (const [a, b] of held) r.locked.add(key(a, b));
      r.toLand();
      for (let n = 0; n < 60; n++) {
        const at = held[n % held.length]!;
        r.cursor[0] = at[0];
        r.cursor[1] = at[1];
        r.pass(0.5);
        for (const [a, b] of held) expect(r.run.blocks(a, b), world).toBe(false);
      }
      expect(r.board.touched, world).toEqual([]);
      for (const [a, b] of held) expect(r.letters[a]![b], world).toBe("Z");
    }
  });

  it("says why a square it blocks can't be typed on", () => {
    for (const world of ["snow", "arcade", "rift", "dunes"]) {
      const r = trial(world, world === "snow" ? avalancheEntry() : undefined);
      r.toLand();
      expect(r.run.why(), world).toMatch(/!/);
    }
  });
});

describe("who may use a page", () => {
  const first = ["paper", "garden", "squirrel", "candy", "ocean"];
  const rest = ["snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "hollow", "atlantis", "dunes", "cave", "overdrive"];

  it("every boss past the first five has one written down, and the first five none", () => {
    expect(Object.keys(ULTIMATES).sort()).toEqual([...rest].sort());
    for (const world of first) expect(ultimateOf(world)).toBeNull();
    for (const world of rest) {
      const u = ULTIMATES[world]!;
      expect(u.lines).toHaveLength(LINES);
      expect(u.seconds).toBeGreaterThanOrEqual(12);
      expect(u.seconds).toBeLessThanOrEqual(35);
    }
  });

  // icons are drawn by the game (js/glyphs.js), not left to the system's emoji
  it("uses only icons the game draws", () => {
    const glyphs = readFileSync(resolve(__dirname, "../art/glyphs.ts"), "utf8");
    const drawn = (icon: string) => glyphs.includes(`"${icon.split(String.fromCharCode(0xfe0f)).join("")}"`);
    for (const u of Object.values(ULTIMATES)) expect(drawn(u.icon), u.name + " " + u.icon).toBe(true);
    for (const icon of ["📃", "🧊", "🌠", "🌟"]) expect(drawn(icon), icon).toBe(true);
  });

  it("each one in the game has its effect", () => {
    const ready = Object.values(ULTIMATES).filter(u => u.ready);
    expect(ready.length).toBeGreaterThan(0);
    for (const u of ready) expect(EFFECTS[u.kind], u.name).toBeTypeOf("function");
  });

  it("is a first meeting, or a replay with the switch on, and never the Daily Boss", () => {
    const fight = { world: "snow", special: false, beaten: false, replayOn: false };
    expect(possible(fight)).toBe(true);
    expect(possible({ ...fight, beaten: true })).toBe(false);
    expect(possible({ ...fight, beaten: true, replayOn: true })).toBe(true);
    expect(possible({ ...fight, special: true })).toBe(false);
    expect(possible({ ...fight, special: true, replayOn: true })).toBe(false);
    expect(possible({ ...fight, world: "paper" })).toBe(false);
  });
});

describe("the meter, the page and the way to stop it", () => {
  it("fills over a share of the boss's time, faster enraged, and drains with your words", () => {
    const r = running("snow", avalancheEntry());
    r.pass(30);
    expect(r.run.fill).toBeCloseTo(30 / (TIMES.fill * 100), 5);
    const angry = running("snow", avalancheEntry());
    angry.pass(30, { ...calm, enraged: true });
    expect(angry.run.fill).toBeCloseTo(r.run.fill * TIMES.enraged, 5);
    const before = r.run.fill;
    r.run.word(r.words[0]!.cells);
    expect(r.run.fill).toBeCloseTo(before - TIMES.drain, 5);
  });

  it("waits while a normal move winds up, then holds other moves until it's over", () => {
    const r = running("snow", avalancheEntry());
    r.run.fillNow();
    r.pass(1, { ...calm, pending: true });
    expect(r.run.state).toBe("filling");
    expect(r.run.holding()).toBe(false);
    r.run.step(0.1, calm);
    expect(r.run.state).toBe("call");
    expect(r.run.holding()).toBe(true);
    r.pass(TIMES.call + TIMES.writing + avalancheEntry().seconds + 0.5);
    expect(r.run.state).toBe("after");
    r.pass(TIMES.after + 0.2);
    expect(r.run.state).toBe("filling");                 // the page is blank again
    expect(r.run.fill).toBeLessThan(0.05);
    expect(r.run.holding()).toBe(false);
  });

  it("can be used again in the same fight, each time harder and filling sooner", () => {
    const r = running("snow", avalancheEntry());
    const levels: number[] = [];
    r.view.land.mockImplementation((_e: unknown, harder?: number) => { levels.push(harder ?? 0); });
    for (let i = 0; i < 4; i++) {
      r.run.fillNow();
      r.run.step(0.1, calm);
      expect(r.run.state).toBe("call");
      r.pass(TIMES.call + TIMES.writing + 20);
      r.pass(TIMES.after + 0.2);
      expect(r.run.state).toBe("filling");
    }
    expect(levels).toEqual([0, 1, 2, 2]);                 // (no harder than HARDER steps)
    expect(r.run.uses).toBe(4);
    const second = running("snow", avalancheEntry()), first = running("snow", avalancheEntry());
    first.pass(30, calm);
    second.run.fillNow(); second.run.step(0.1, calm); second.pass(TIMES.call + TIMES.writing + 20); second.pass(TIMES.after + 0.2);
    second.pass(30, calm);
    expect(second.run.fill).toBeGreaterThan(first.run.fill);
  });

  it("keeps count of its pages across phases", () => {
    const r = running("snow", avalancheEntry());
    r.run.fillNow(); r.run.step(0.1, calm);
    r.run.phase();
    expect(r.run.uses).toBe(1);
  });

  it("is stopped completely by three words", () => {
    const r = running("snow", avalancheEntry());
    toWriting(r);
    for (let i = 0; i < 3; i++) r.run.word(r.words[i]!.cells);
    expect(r.view.tear).toHaveBeenCalledTimes(3);
    expect(r.view.stopped).toHaveBeenCalledOnce();
    expect(r.view.land).not.toHaveBeenCalled();
    expect(r.board.bossLost).toBe(TORN_COST);
    expect(r.board.tore).toBe(1);
    r.pass(20);
    expect(r.view.land).not.toHaveBeenCalled();
  });

  it("is a third shorter for each line torn out", () => {
    for (const torn of [0, 1, 2]) {
      const r = running("snow", avalancheEntry());
      toWriting(r);
      for (let i = 0; i < torn; i++) r.run.word(r.words[i]!.cells);
      r.pass(TIMES.writing + 0.05);
      let lasted = 0;
      while (r.run.state === "active" && lasted < 30) { r.run.step(0.1, calm); lasted += 0.1; }
      expect(lasted).toBeCloseTo(avalancheEntry().seconds * (3 - torn) / 3, 0);
    }
  });

  it("comes once a phase, and a new phase starts the meter empty", () => {
    const r = running("snow", avalancheEntry());
    toActive(r);
    r.run.stop();
    expect(r.run.state).toBe("spent");
    expect(r.view.end).toHaveBeenCalled();
    expect(r.view.hide).toHaveBeenCalled();
    r.run.fillNow();
    r.pass(1);
    expect(r.run.state).toBe("spent");
    r.run.phase();
    expect(r.run.state).toBe("filling");
    expect(r.run.fill).toBe(0);
  });

  it("keeps the meter over leaving and coming back", () => {
    const r = running("snow", avalancheEntry());
    r.pass(10);
    const was = r.run.fill;
    r.run.stop();
    r.view.meter.mockClear();
    r.run.show();
    expect(r.run.fill).toBe(was);
    expect(r.view.meter).toHaveBeenCalledWith(was, false);
  });
});
