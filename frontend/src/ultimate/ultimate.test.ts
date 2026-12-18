// @vitest-environment jsdom
// The ultimates without a screen: who may use one, the meter, the three lines, and each effect's way out. Also that
// every boss past the first five has an entry, and every effect built so far marks the board and can be undone.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { BELT, BLOWN, BOLT, CALLED_BACK, CASTINGS, EFFECTS, HOLES, MELTS, MAGMA, SEAL_HASTE, SEALS, SENTENCE, STAMP, TRIAL, UNWRITE, WINDOWS, quarterOf, type Effect } from "./effects";
import { type Host, key, openSquares, type Square, type Word } from "./host";
import { possible, ultimateOf, ULTIMATES } from "./list";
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
function running(world: string) {
  const b = board(), v = view();
  b.host.world = world;
  const run = createRun(ultimateOf(world)!, b.host, v, seeded());
  const pass = (seconds: number, info = calm) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) run.step(0.1, info); };
  return { ...b, board: b, view: v, run, pass };
}
const toWriting = (r: ReturnType<typeof running>) => { r.run.fillNow(); r.run.step(0.1, calm); r.pass(TIMES.call + 0.05); };
const toActive = (r: ReturnType<typeof running>) => { toWriting(r); r.pass(TIMES.writing + 0.05); };

// the rules of ultimates not yet in the game: each tried by itself, before it has anything to show
function trial(world: string) {
  const b = board(), v = view();
  b.host.world = world;
  const run = createRun({ ...ULTIMATES[world]!, ready: true }, b.host, v, seeded());
  const pass = (seconds: number) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) run.step(0.1, calm); };
  const toLand = () => { run.fillNow(); run.step(0.1, calm); pass(TIMES.call + TIMES.writing + 0.1); };
  const marks = (kind: string) => (v.draw.mock.calls.at(-1)![0].marks().find((m: { kind: string }) => m.kind === kind)?.cells ?? []) as Square[];
  const effect = () => v.draw.mock.calls.at(-1)![0] as Effect;
  return { ...b, board: b, view: v, run, pass, toLand, marks, effect };
}

describe("the ultimates still to be drawn", () => {
  it("Eye of the Page: a bolt takes the letter under the cursor, and a word grounds two", () => {
    const r = trial("rain");
    r.toLand();
    r.letters[0]![0] = "X";
    r.pass(BOLT.every);
    expect(r.letters[0]![0]).toBe("");
    r.run.word(r.words[4]!.cells);
    r.letters[0]![0] = "X";
    r.pass(BOLT.every * 2);
    expect(r.letters[0]![0]).toBe("X");
  });

  it("Continue?: at zero loose letters go, right letters buy seconds, and a word ends it", () => {
    const lost = trial("arcade");
    lost.toLand();
    lost.letters[1]![1] = "Q";
    lost.letters[0]![0] = "C";                       // right: a second more
    lost.run.typed(0, 0, "C");
    lost.pass(ULTIMATES.arcade!.seconds + 0.2);
    expect(lost.run.state).toBe("active");
    lost.pass(1);
    expect(lost.letters[1]![1]).toBe("");
    expect(lost.run.state).toBe("after");
    const won = trial("arcade");
    won.toLand();
    won.letters[1]![1] = "Q";
    won.run.word(won.words[0]!.cells);
    expect(won.run.state).toBe("after");
    expect(won.letters[1]![1]).toBe("Q");
  });

  it("Rising Lava: it climbs and wipes what it covers, a meteor lands unless held, and a word cools it", () => {
    const r = trial("volcano");
    r.toLand();
    expect(r.marks("rock").length).toBeGreaterThan(0);
    const [a, b] = r.marks("rock")[0]!;
    r.letters[a]![b] = SOLUTION[a]![b]!;
    r.pass(0.1);
    expect(r.marks("held")).toContainEqual([a, b]);
    r.letters[4]![0] = "Q";
    r.pass(MAGMA.rise + 0.2);
    expect(r.marks("lava").length).toBeGreaterThan(0);
    expect(r.letters[4]![0]).toBe("");
    const before = r.marks("lava").length;
    r.run.word(r.words[0]!.cells);
    expect(r.marks("lava").length).toBeLessThan(before);
    r.pass(ULTIMATES.volcano!.seconds);
    expect(r.letters[a]![b]).toBe(SOLUTION[a]![b]);
    expect(r.run.state).not.toBe("active");
  });

  it("Rising Lava: it never climbs past 40% of the rows, and only blocks squares that still need a letter", () => {
    const r = trial("volcano");
    r.toLand();
    r.pass(MAGMA.rise * 4);                                              // (12 s: it is still going)
    const lava = r.marks("lava");
    expect(lava.length).toBeGreaterThan(0);
    expect(Math.max(...lava.map(([a]) => 4 - a))).toBeLessThanOrEqual(1);       // at most 2 of 5 rows from the bottom
    const [a, b] = lava[0]!;
    expect(r.run.blocks(a, b)).toBe(true);
    r.letters[a]![b] = SOLUTION[a]![b]!;
    expect(r.run.blocks(a, b)).toBe(false);                                     // a right letter is never in the way
  });

  it("Meteor Shower: no more than the most at once, and a finished word turns the oldest aside", () => {
    const r = trial("volcano");
    r.toLand();
    r.pass(MAGMA.meteor * 8);
    expect(r.marks("rock").length).toBeLessThanOrEqual(MAGMA.most);
    const before = r.marks("rock").length;
    if (before > 0) {
      r.run.word(r.words[0]!.cells);
      expect(r.marks("rock").length).toBeLessThan(before + 1);
    }
  });

  it("Burrows: a letter typed into a hole goes to the boss", () => {
    const r = trial("hollow");
    r.toLand();
    const holes = r.marks("hole");
    expect(holes).toHaveLength(HOLES.count);
    const [a, b] = holes[0]!;
    const [d, e] = holes[1]!;
    r.letters[d]![e] = "Z";                           // not typed (an ability's letter): it stays
    r.letters[a]![b] = "Z";
    r.run.typed(a, b, "Z");
    r.pass(0.1);
    expect(r.letters[a]![b]).toBe("");
    expect(r.letters[d]![e]).toBe("Z");
    expect(r.board.bossGot).toBe(1);
  });

  it("The King's Court: one word on trial frees them, or all three are sealed for a while", () => {
    const sealed = trial("atlantis");
    sealed.toLand();
    const [a, b] = sealed.marks("trial")[0]!;
    expect(sealed.run.blocks(a, b)).toBe(false);
    sealed.pass(TRIAL + 0.2);
    expect(sealed.run.blocks(a, b)).toBe(true);
    sealed.pass(SENTENCE);
    expect(sealed.run.blocks(a, b)).toBe(false);
    const freed = trial("atlantis");
    freed.toLand();
    const marked = freed.marks("trial").map(c => c.join());
    const word = freed.words.find(w => w.cells.every(c => marked.includes(c.join())))!;
    freed.run.word(word.cells);
    expect(freed.run.state).toBe("after");
  });

  it("Cast in Iron: the next letters set, and a word melts two wrong ones", () => {
    const r = trial("cave");
    r.toLand();
    r.letters[2]![0] = "Z";                           // put there, not typed: never cast
    for (const a of [0, 1]) for (let c = 0; c < 5; c++) { r.letters[a]![c] = "Z"; r.run.typed(a, c, "Z"); }
    r.pass(0.1);
    const set = () => openSquares(r.host).filter(([a, b]) => r.run.blocks(a, b)).length;
    expect(set()).toBe(CASTINGS);
    r.run.word(r.words[4]!.cells);
    expect(set()).toBe(CASTINGS - MELTS);
  });

  it("Scattered Leaves: a click brings one clue back, a word calls back two more", () => {
    const r = trial("sky");
    r.toLand();
    const gone = [...r.effect().hidden!()];
    expect(gone).toHaveLength(BLOWN);
    r.effect().click!(gone[0]!);
    expect(r.effect().hidden!()).toHaveLength(gone.length - 1);
    const word = r.words.find(w => w.id === gone.at(-1))!;
    r.run.word(word.cells);
    r.pass(0.1);
    expect(r.effect().hidden!()).toHaveLength(gone.length - 2 - CALLED_BACK);
  });

  it("The Buried Half: a Down word digs up every Across it crosses", () => {
    const r = trial("desert");
    r.toLand();
    expect(r.effect().hidden!()).toEqual([0, 1, 2, 3, 4].map(n => "across" + n));
    r.run.word(r.words[0]!.cells);
    r.pass(0.1);
    expect(r.effect().hidden!()).toHaveLength(4);
    r.run.word(r.words[5]!.cells);
    expect(r.run.state).toBe("after");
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

  it("Under the Big Top: every quarter starts away, and words send them home", () => {
    const r = trial("carnival");
    r.toLand();
    const places = () => r.effect().places!();
    expect(places().every((p, q) => p !== q)).toBe(true);
    const effect = r.effect();
    r.run.word(r.words[0]!.cells);
    expect(effect.places!()[0]).toBe(0);
    expect([...effect.places!()].sort()).toEqual([0, 1, 2, 3]);
    r.run.word(r.words[1]!.cells);
    r.run.word(r.words[2]!.cells);
    expect(effect.places!()).toEqual([0, 1, 2, 3]);
    expect(r.run.state).toBe("after");
  });

  it("Production Line: the rows slide, and a word jams the belt and returns its row", () => {
    const r = trial("robot");
    r.toLand();
    r.pass(BELT.every);
    expect(r.effect().shifts!()).toEqual([1, 1, 1, 1, 1]);
    r.run.word(r.words[1]!.cells);                    // the second row
    r.pass(BELT.jam - 0.5);
    expect(r.effect().shifts!()).toEqual([1, 0, 1, 1, 1]);
  });

  it("Swallowed Whole: nine squares go under with their letters, and two words beside them bring them back", () => {
    const r = trial("dunes");
    r.letters[2]![2] = "Q";
    r.toLand();
    const taken = [...r.marks("swallowed")];
    expect(taken).toHaveLength(9);
    for (const [a, b] of taken) expect(r.run.blocks(a, b)).toBe(true);
    expect(r.letters[2]![2]).toBe("Q");
    r.run.word(r.words[2]!.cells);
    expect(r.run.state).toBe("active");
    r.run.word(r.words[7]!.cells);
    expect(r.run.state).toBe("after");
    for (const [a, b] of taken) expect(r.run.blocks(a, b)).toBe(false);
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
      // right letters in unfinished words: what buys Continue? more seconds
      for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) r.letters[a]![b] = SOLUTION[a]![b]!;
      r.pass(Math.max(LONGEST, ULTIMATES[world]!.seconds) + 0.2);
      expect(r.run.state, world).not.toBe("active");
    }
    expect(TRIAL + SENTENCE).toBeLessThanOrEqual(LONGEST);
  });

  it("Eye of the Page leaves a finished word alone", () => {
    const r = trial("rain");
    r.fill(r.words[0]!);
    r.toLand();
    r.pass(BOLT.every * 2);
    expect(r.letters[0]!.join("")).toBe("CABIN");
  });

  it("Under the Big Top: an odd board keeps its middle, so the four corners match", () => {
    for (const size of [5, 7]) {
      const count = [0, 0, 0, 0, 0];
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) count[quarterOf(size, r, c) + 1]!++;
      const side = Math.floor(size / 2);
      expect(count, String(size)).toEqual([size * size - 4 * side * side, side * side, side * side, side * side, side * side]);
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
    for (const world of ["snow", "atlantis", "cave", "dunes"]) {
      const r = trial(world);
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
      expect(u.seconds).toBeLessThanOrEqual(world === "library" ? 35 : 15);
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
    const r = running("snow");
    r.pass(30);
    expect(r.run.fill).toBeCloseTo(30 / (TIMES.fill * 100), 5);
    const angry = running("snow");
    angry.pass(30, { ...calm, enraged: true });
    expect(angry.run.fill).toBeCloseTo(r.run.fill * TIMES.enraged, 5);
    const before = r.run.fill;
    r.run.word(r.words[0]!.cells);
    expect(r.run.fill).toBeCloseTo(before - TIMES.drain, 5);
  });

  it("waits while a normal move winds up, then holds other moves until it's over", () => {
    const r = running("snow");
    r.run.fillNow();
    r.pass(1, { ...calm, pending: true });
    expect(r.run.state).toBe("filling");
    expect(r.run.holding()).toBe(false);
    r.run.step(0.1, calm);
    expect(r.run.state).toBe("call");
    expect(r.run.holding()).toBe(true);
    r.pass(TIMES.call + TIMES.writing + ultimateOf("snow")!.seconds + 0.5);
    expect(r.run.state).toBe("after");
    r.pass(TIMES.after + 0.2);
    expect(r.run.state).toBe("filling");                 // the page is blank again
    expect(r.run.fill).toBeLessThan(0.05);
    expect(r.run.holding()).toBe(false);
  });

  it("can be used again in the same fight, each time harder and filling sooner", () => {
    const r = running("snow");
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
    const second = running("snow"), first = running("snow");
    first.pass(30, calm);
    second.run.fillNow(); second.run.step(0.1, calm); second.pass(TIMES.call + TIMES.writing + 20); second.pass(TIMES.after + 0.2);
    second.pass(30, calm);
    expect(second.run.fill).toBeGreaterThan(first.run.fill);
  });

  it("keeps count of its pages across phases", () => {
    const r = running("snow");
    r.run.fillNow(); r.run.step(0.1, calm);
    r.run.phase();
    expect(r.run.uses).toBe(1);
  });

  it("is stopped completely by three words", () => {
    const r = running("snow");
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
      const r = running("space");
      toWriting(r);
      for (let i = 0; i < torn; i++) r.run.word(r.words[i]!.cells);
      r.pass(TIMES.writing + 0.05);
      let lasted = 0;
      while (r.run.state === "active" && lasted < 30) { r.run.step(0.1, calm); lasted += 0.1; }
      expect(lasted).toBeCloseTo(ultimateOf("space")!.seconds * (3 - torn) / 3, 0);
    }
  });

  it("comes once a phase, and a new phase starts the meter empty", () => {
    const r = running("snow");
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
    const r = running("snow");
    r.pass(10);
    const was = r.run.fill;
    r.run.stop();
    r.view.meter.mockClear();
    r.run.show();
    expect(r.run.fill).toBe(was);
    expect(r.view.meter).toHaveBeenCalledWith(was, false);
  });
});

describe("Glacier", () => {
  it("freezes half the board, leaves words free to finish, and each breaks off a third", () => {
    const r = running("snow");
    toActive(r);
    const iced = () => openSquares(r.host).filter(([row, c]) => r.run.blocks(row, c));
    const whole = iced().length;
    expect(whole).toBe(10);
    expect(r.words.filter(w => w.cells.every(([row, c]) => !r.run.blocks(row, c))).length).toBeGreaterThan(0);
    r.run.word(r.words[0]!.cells);
    expect(iced().length).toBe(whole - Math.ceil(whole / 3));
    r.run.word(r.words[1]!.cells);
    r.run.word(r.words[2]!.cells);
    expect(iced()).toEqual([]);
    expect(r.run.state).toBe("after");
  });

  it("never freezes a locked square", () => {
    const r = running("snow");
    for (const [row, c] of openSquares(r.host)) if ((row + c) % 2 === 0) r.locked.add(key(row, c));
    toActive(r);
    for (const [row, c] of openSquares(r.host)) if (r.locked.has(key(row, c))) expect(r.run.blocks(row, c)).toBe(false);
  });
});

describe("Unwritten", () => {
  it("takes the newest finished word, and a new word stops the next and gives it back", () => {
    const r = running("space");
    r.fill(r.words[0]!);
    r.run.word(r.words[0]!.cells);
    r.fill(r.words[2]!);
    r.run.word(r.words[2]!.cells);
    toActive(r);
    r.pass(UNWRITE.first + 0.05);
    expect(r.letters[2]!.join("")).toBe("");
    expect(r.letters[0]!.join("")).toBe("CABIN");
    r.fill(r.words[4]!);
    r.run.word(r.words[4]!.cells);
    expect(r.letters[2]!.join("")).toBe("BASIC");
  });

  it("never takes a locked letter", () => {
    const r = running("space");
    r.fill(r.words[0]!);
    r.locked.add(key(0, 0));
    toActive(r);
    r.pass(UNWRITE.first + 0.05);
    expect(r.letters[0]![0]).toBe("C");
    expect(r.letters[0]![1]).toBe("");
  });
});

describe("a page used again", () => {
  it("seals more squares and hurries the boss more each time", () => {
    const r = running("rift");
    const sealed = () => r.view.draw.mock.calls.at(-1)![0].marks()[0].cells as Square[];
    const seen: [number, number][] = [];
    for (let i = 0; i < 3; i++) {
      r.run.fillNow(); r.run.step(0.1, calm);
      r.pass(TIMES.call + TIMES.writing + 0.1);
      seen.push([sealed().length, r.run.speed()]);
      r.pass(30); r.pass(TIMES.after + 0.2);
    }
    expect(seen.map(s => s[0])).toEqual([SEALS, SEALS + 2, SEALS + 4]);
    expect(seen[1]![1]).toBeGreaterThan(seen[0]![1]);
    expect(seen[2]![1]).toBeGreaterThan(seen[1]![1]);
  });
});

describe("Seven Seals", () => {
  it("seals seven open squares, hurries the boss, and a word through a seal breaks it", () => {
    const r = running("rift");
    toActive(r);
    const sealed = () => r.view.draw.mock.calls.at(-1)![0].marks()[0].cells as Square[];
    expect(sealed()).toHaveLength(SEALS);
    expect(r.run.speed()).toBe(SEAL_HASTE);
    const [row] = sealed()[0]!;
    const word = r.words[row]!;
    const through = word.cells.filter(([a, b]) => sealed().some(([x, y]) => x === a && y === b)).length;
    r.run.word(word.cells);
    expect(sealed()).toHaveLength(SEALS - through);
    for (const w of r.words.slice(0, 5)) r.run.word(w.cells);
    expect(r.run.state).toBe("after");
    expect(r.run.speed()).toBe(1);
  });
});
