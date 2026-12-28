// @vitest-environment jsdom
// The real view over a stand-in fight, with no graphics card (as when WebGL is refused): the gauge, the call, the
// lines to tear, the marks on squares, and that nothing stays on screen or keeps asking for frames afterwards.
import { afterAll, describe, expect, it, vi } from "vitest";
import { type Host, type Square } from "./host";
import { noLayer } from "./layer-api";
import { type Entry, ultimateOf } from "./list";
import { createRun, TIMES } from "./run";
import { createView } from "./view";

// an ultimate takes itself off the page up to 1.7 s after it ends: let the last ones do that before the page goes
afterAll(() => new Promise(done => setTimeout(done, 1900)));


const SOLUTION = ["CABIN", "AWARE", "BASIC", "IRIEA", "NECAT"];

vi.stubGlobal("U", { tapWords: (text: string) => text });

const NAMES = [0, 1, 2, 3, 4].map(r => "across" + r);

// pages a boss no longer uses: their rules are kept, and the older tests still try them
const OLD: Record<string, () => Entry> = {
  rift: () => ({ ...ultimateOf("rift")!, kind: "revelation" as const, seconds: 25 }),
  arcade: () => ({ ...ultimateOf("arcade")!, kind: "crash" as const, seconds: 22 }),
  overdrive: () => ({ ...ultimateOf("overdrive")!, kind: "fork" as const, seconds: 15 }),
  dunes: () => ({ ...ultimateOf("dunes")!, kind: "swallow" as const, seconds: 15 }),
  carnival: () => ({ ...ultimateOf("carnival")!, kind: "bigtop" as const, seconds: 20 }),
  library: () => ({ ...ultimateOf("library")!, kind: "overdue" as const, seconds: 32 }),
  atlantis: () => ({ ...ultimateOf("atlantis")!, kind: "deep" as const, seconds: 20 }),
  hollow: () => ({ ...ultimateOf("hollow")!, kind: "stampede" as const, seconds: 15 }),
  desert: () => ({ ...ultimateOf("desert")!, kind: "sandglass" as const, seconds: 18 }),
  robot: () => ({ ...ultimateOf("robot")!, kind: "belt" as const, seconds: 15 }),
  cave: () => ({ ...ultimateOf("cave")!, kind: "cavein" as const, seconds: 18 }),
};

function fight(world: string, entry = OLD[world]?.() ?? ultimateOf(world)!) {
  document.body.innerHTML = `<div class="race-bar"><div class="rb-side rb-boss"></div></div><div id="board"></div><div id="clue-bar"></div><ol class="clues">${"<li><span class='clue-text'>a clue</span></li>".repeat(5)}</ol>`;
  const cells = SOLUTION.map(row => Array.from(row, () => document.getElementById("board")!.appendChild(Object.assign(document.createElement("div"), { className: "cell" }))));
  // squares 50 apart, as a laid-out board would have them
  cells.forEach((row, r) => row.forEach((cell, c) => Object.defineProperties(cell, {
    offsetLeft: { value: c * 50 }, offsetTop: { value: r * 50 },
    getBoundingClientRect: { value: () => ({ left: c * 50, top: r * 50, right: c * 50 + 50, bottom: r * 50 + 50, width: 50, height: 50 }) },
  })));
  const letters = SOLUTION.map(row => Array.from(row, () => ""));
  const words = [0, 1, 2, 3, 4].map(r => ({ id: "across" + r, cells: [0, 1, 2, 3, 4].map(c => [r, c] as Square) }));
  const host: Host = {
    world, size: 5, solution: () => SOLUTION, letters: () => letters, words: () => words, locked: () => false,
    set: list => { for (const [r, c, ch] of list) letters[r]![c] = ch; }, cell: (r, c) => cells[r]![c]!,
    clue: id => document.querySelectorAll(".clues li")[NAMES.indexOf(id)] ?? null,
    clueBar: () => document.getElementById("clue-bar"), current: () => "across0",
    cursor: () => [0, 0], bossGain() {}, bossLose() {}, say() {}, notice() {}, tore() {},
  };
  const tasks = new Set<(now: number) => boolean | void>();
  let now = 1000;
  const view = createView({
    host, entry, bossSvg: "<svg></svg>", layer: () => noLayer, still: () => false, tone() {},
    frames: step => { tasks.add(step); return () => tasks.delete(step); },
  });
  const run = createRun(entry, host, view, () => 0.4);
  const info = { botTime: 100, enraged: false, pending: false };
  const pass = (seconds: number) => {
    for (let t = 0; t < seconds - 1e-9; t += 0.05) {
      run.step(0.05, info);
      now += 50;
      for (const step of [...tasks]) if (step(now) === false) tasks.delete(step);
    }
  };
  return { run, pass, words, tasks, host, info, cells, letters };
}
const all = (selector: string) => document.querySelectorAll(selector).length;

describe("on screen", () => {
  for (const [world, mark, count] of [["space", "ult-gone", 0]] as const) {
    it(`${ultimateOf(world)!.name}: gauge, call, marks, and a clean end`, () => {
      const f = fight(world);
      f.pass(1);
      expect(all(".rb-boss .ult-meter")).toBe(1);
      expect(all(".ult-title")).toBe(0);
      expect(f.tasks.size).toBe(0);                     // a filling gauge asks for no frames

      f.run.fillNow();
      f.pass(TIMES.call + 0.05);
      expect(document.querySelector(".ult-title")!.textContent).toContain("The Boss Is Using the Page");
      expect(document.querySelector(".ult-title")!.textContent).toContain(ultimateOf(world)!.name);
      expect(all(".ult-book, .gr")).toBe(0);

      f.pass(TIMES.writing + 0.1);
      expect(all("." + mark)).toBe(count);
      f.pass(ultimateOf(world)!.seconds + 4);
      expect(all(".ult-mark")).toBe(0);
      expect(all(".ult-title, .ult-dim, .ult-book, .gr")).toBe(0);
      expect(f.tasks.size).toBe(0);
    });
  }

  // what each leaves on the page while it runs, and nothing of it afterwards
  const traces = (ended = false) => all(".ult-mark, .ult-title, .ult-dim, .ult-book, .ult-pop, .ult-win, .ult-gauge, .ult-moving, .ult-covered" + (ended ? "" : ", .ult-stage, .mv, .av, .sv, .fv, .tv, .iv, .uk, .uk-panel, .gr"))
    + [...document.querySelectorAll<HTMLElement>(".cell")].filter(c => c.style.translate).length;
  const signs: Record<string, () => number> = {
    snow: () => all(".iv"),
    rain: () => all(".tv"),
    sky: () => all(".fv"),
    desert: () => all(".ult-gauge"),
    carnival: () => all(".ult-moving") && all('[class*="ult-flag"]'),
    arcade: () => all(".ult-pop-key"),
    library: () => all(".ult-gauge"),
    robot: () => all(".ult-belt"),
    volcano: () => all(".av"),
    space: () => all(".sv"),
    hollow: () => all(".ult-pop-runner"),
    atlantis: () => all(".ult-gauge"),
    rift: () => all(".ult-swallowed"),
    dunes: () => all(".ult-swallowed"),
    cave: () => all(".ult-lava"),
    overdrive: () => all(".ult-win"),
  };
  for (const [world, sign] of Object.entries(signs)) {
    it(`${ultimateOf(world)!.name} shows itself, and leaves nothing when the fight is left`, () => {
      const f = fight(world);
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      expect(sign()).toBeGreaterThan(0);
      f.run.stop();
      expect(traces()).toBe(0);
      expect(f.tasks.size).toBe(0);
    });
    it(`${ultimateOf(world)!.name} leaves nothing when its time is up`, () => {
      const f = fight(world);
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + ultimateOf(world)!.seconds + 6);
      expect(traces(true)).toBe(0);                     // (what thins out slowly is checked below)
      expect(f.tasks.size).toBe(0);
    });
  }

  it("the Dragon Armada fades away slowly when it ends, and is gone after", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const f = fight("volcano");
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      f.pass(ultimateOf("volcano")!.seconds + 6);
      expect(all(".av.gone")).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(all(".av, .ult-stage")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("the Sky Fortress fades away slowly when it ends, and is gone after", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const f = fight("sky");
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      expect(all(".fv")).toBe(1);
      f.pass(ultimateOf("sky")!.seconds + 6);
      expect(all(".fv.gone")).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(all(".fv, .ult-stage")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("the Storm fades away slowly when it ends, and is gone after", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const f = fight("rain");
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      expect(all(".tv")).toBe(1);
      f.pass(ultimateOf("rain")!.seconds + 6);
      expect(all(".tv.gone")).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(all(".tv, .ult-stage")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("the Ice Age fades away slowly when it ends, and is gone after", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const f = fight("snow");
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      expect(all(".iv")).toBe(1);
      f.pass(ultimateOf("snow")!.seconds + 6);
      expect(all(".iv.gone")).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(all(".iv, .ult-stage")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("the Solar System fades away slowly when it ends, and is gone after", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const f = fight("space");
      f.run.fillNow();
      f.pass(TIMES.call + TIMES.writing + 3.5);
      expect(all(".sv")).toBe(1);
      f.pass(ultimateOf("space")!.seconds + 6);
      expect(all(".sv.gone")).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(all(".sv, .ult-stage")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("Ice Age draws a sliding cursor over the board, hides the real one, and gives both back when it ends", () => {
    const f = fight("snow");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 0.3);
    expect(all(".ult-cursor")).toBe(1);
    const board = document.getElementById("board")!;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, right: 250, bottom: 250, width: 250, height: 250 }) as DOMRect;
    const move = (x: number, y: number) => document.dispatchEvent(Object.assign(new Event("pointermove"), { clientX: x, clientY: y, pointerType: "mouse" }));
    move(20, 20);
    f.pass(0.3);
    move(200, 200);
    f.pass(0.1);
    const at = () => document.querySelector<HTMLElement>(".ult-cursor")!.style.translate;
    expect(document.documentElement.classList.contains("ult-nocursor")).toBe(true);
    expect(at()).not.toBe("200px 200px");                // still on its way: it lags behind the mouse
    f.pass(3);
    expect(Math.abs(parseFloat(at()) - 200)).toBeLessThan(25);
    f.run.stop();
    expect(all(".ult-cursor")).toBe(0);
    expect(document.documentElement.classList.contains("ult-nocursor")).toBe(false);
  });

  it("a squirrel that passes the cursor carries it off, and a click scares the squirrel", () => {
    const f = fight("hollow");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 1.2);
    const pop = document.querySelector<HTMLElement>(".ult-pop")!;
    expect(pop).toBeTruthy();
    const box = { left: 100, top: 100, right: 152, bottom: 152, width: 52, height: 52 } as DOMRect;
    pop.getBoundingClientRect = () => box;
    document.getElementById("board")!.getBoundingClientRect = () => ({ left: 0, top: 0, right: 250, bottom: 250, width: 250, height: 250 }) as DOMRect;
    document.dispatchEvent(Object.assign(new Event("pointermove"), { clientX: 120, clientY: 120, pointerType: "mouse" }));
    f.pass(0.2);
    expect(document.documentElement.classList.contains("ult-nocursor")).toBe(true);
    const before = all(".ult-pop");
    document.dispatchEvent(Object.assign(new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: 120, clientY: 120 }), { pointerType: "mouse" }));
    f.pass(0.1);
    expect(all(".ult-pop")).toBeLessThan(before);
    expect(document.documentElement.classList.contains("ult-nocursor")).toBe(false);
  });

  it("the belt moves squares by whole squares, and wraps them round", () => {
    const f = fight("robot");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 3.2);
    expect(f.cells[0]![0]!.style.translate).toBe("50px 0px");
    expect(f.cells[0]![4]!.style.translate).toBe("-200px 0px");
    expect(f.letters.flat().join("")).toBe("");
  });

  it("counts down the words still needed, and says when the page is torn out", () => {
    const f = fight("snow");
    f.run.fillNow();
    f.pass(TIMES.call + 0.5);
    const note = () => document.querySelector(".ult-title small")!.textContent;
    f.run.word(f.words[0]!.cells);
    expect(note()).toBe("2 More Words to Tear It Out");
    f.run.word(f.words[1]!.cells);
    f.run.word(f.words[2]!.cells);
    expect(document.querySelector(".ult-title b")!.textContent).toBe("Page Torn Out");
    f.pass(TIMES.after + 1);
    expect(f.tasks.size).toBe(0);
    expect(all(".ult-mark")).toBe(0);
  });

  it("leaves nothing behind when the fight is left in the middle", () => {
    const f = fight("rift");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 3);
    expect(all(".ult-mark")).toBeGreaterThan(0);
    f.run.stop();
    expect(all(".ult-mark, .ult-title, .ult-dim, .ult-book, .gr, .ult-meter")).toBe(0);
    expect(f.tasks.size).toBe(0);
  });

  it("the book inks its own lines while it writes", () => {
    const f = fight("rift", ultimateOf("rift")!);
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing - 1);
    const inks = [...document.querySelectorAll<HTMLElement>(".gr-line .ink")];
    expect(inks.map(x => x.textContent)).toEqual([...ultimateOf("rift")!.lines]);
    expect(inks[0]!.style.clipPath).toBe("inset(0 0.0% 0 0)");
    f.run.stop();
    expect(traces()).toBe(0);
  });

  it("three words shut the book, and it leaves the page", () => {
    vi.useFakeTimers();
    try {
      const f = fight("rift", ultimateOf("rift")!);
      f.run.fillNow();
      f.pass(TIMES.call + 1);
      expect(all(".gr")).toBe(1);
      for (let i = 0; i < 3; i++) f.run.word([[0, i]]);
      f.pass(1);
      vi.advanceTimersByTime(3000);
      expect(all(".gr")).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("the book draws the chapter that's open, and leaves nothing when the fight is left mid-chapter", () => {
    const f = fight("rift", ultimateOf("rift")!);
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 8);
    expect(all(".uk")).toBeGreaterThan(0);
    expect(all(".gr")).toBe(1);
    // through the run, it's still going long after the seconds its entry lists
    f.pass(ultimateOf("rift")!.seconds * 3);
    expect(f.run.state).toBe("active");
    expect(all(".gr")).toBe(1);
    f.run.stop();
    expect(traces()).toBe(0);
    expect(f.tasks.size).toBe(0);
  });
});
