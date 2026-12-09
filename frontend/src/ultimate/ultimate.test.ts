// @vitest-environment jsdom
// The ultimates without a screen: who may use one, the meter, the three lines, and each effect's way out. Also that
// every boss past the first five has an entry, and every effect built so far marks the board and can be undone.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { EFFECTS, SEAL_HASTE, SEALS, UNWRITE } from "./effects";
import { type Host, key, openSquares, type Square, type Word } from "./host";
import { possible, ultimateOf, ULTIMATES } from "./list";
import { createRun, LINES, TIMES, TORN_COST, type View } from "./run";

const SOLUTION = ["CABIN", "AWARE", "BASIC", "IRIEA", "NECAT"];

function board() {
  const letters = SOLUTION.map(row => Array.from(row, () => ""));
  const words: Word[] = [];
  for (let r = 0; r < 5; r++) words.push({ id: "across" + r, cells: [0, 1, 2, 3, 4].map(c => [r, c] as Square) });
  for (let c = 0; c < 5; c++) words.push({ id: "down" + c, cells: [0, 1, 2, 3, 4].map(r => [r, c] as Square) });
  const locked = new Set<string>();
  const said: string[] = [];
  let bossLost = 0, tore = 0;
  const cells = SOLUTION.map(row => Array.from(row, () => document.createElement("div")));
  const host: Host = {
    world: "snow", size: 5,
    solution: () => SOLUTION,
    letters: () => letters,
    words: () => words,
    locked: (r, c) => locked.has(key(r, c)),
    set: list => { for (const [r, c, ch] of list) if (!locked.has(key(r, c))) letters[r]![c] = ch; },
    cell: (r, c) => cells[r]![c]!,
    bossLose: n => { bossLost += n; },
    say: text => said.push(text),
    notice: () => {},
    tore: () => { tore++; },
  };
  const fill = (word: Word) => { for (const [r, c] of word.cells) letters[r]![c] = SOLUTION[r]![c]!; };
  return { host, letters, words, locked, said, fill, get bossLost() { return bossLost; }, get tore() { return tore; } };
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
      expect(u.seconds).toBeLessThanOrEqual(15);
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
    expect(r.run.state).toBe("spent");
    expect(r.run.holding()).toBe(false);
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
