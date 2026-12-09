// @vitest-environment jsdom
// The real view over a stand-in fight, with no graphics card (as when WebGL is refused): the gauge, the call, the
// lines to tear, the marks on squares, and that nothing stays on screen or keeps asking for frames afterwards.
import { describe, expect, it, vi } from "vitest";
import { type Host, type Square } from "./host";
import { noLayer } from "./layer";
import { ultimateOf } from "./list";
import { createRun, TIMES } from "./run";
import { createView } from "./view";

vi.mock("./layer", () => ({ noLayer: { theme() {}, begin() {}, page() {}, write() {}, tear() {}, burst() {}, flecks() {}, letter() {}, whirl() {}, sweeper() {}, sweep() {}, wipeAlpha() {}, frame: () => false, end() {} } }));

const SOLUTION = ["CABIN", "AWARE", "BASIC", "IRIEA", "NECAT"];

const NAMES = [0, 1, 2, 3, 4].map(r => "across" + r);

function fight(world: string) {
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
    host, entry: ultimateOf(world)!, bossSvg: "<svg></svg>", layer: () => noLayer, still: () => false, tone() {},
    frames: step => { tasks.add(step); return () => tasks.delete(step); },
  });
  const run = createRun(ultimateOf(world)!, host, view, () => 0.4);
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
  for (const [world, mark, count] of [["snow", "ult-ice", 10], ["rift", "ult-seal", 7], ["space", "ult-gone", 0]] as const) {
    it(`${ultimateOf(world)!.name}: gauge, call, marks, and a clean end`, () => {
      const f = fight(world);
      f.pass(1);
      expect(all(".rb-boss .ult-meter")).toBe(1);
      expect(all(".ult-title")).toBe(0);
      expect(f.tasks.size).toBe(0);                     // a filling gauge asks for no frames

      f.run.fillNow();
      f.pass(TIMES.call);
      expect(document.querySelector(".ult-title")!.textContent).toContain("The Boss Is Using the Page");
      expect(document.querySelector(".ult-title")!.textContent).toContain(ultimateOf(world)!.name);
      expect(all(".ult-book")).toBe(world === "rift" ? 1 : 0);

      f.pass(TIMES.writing + 0.1);
      expect(all("." + mark)).toBe(count);
      f.pass(ultimateOf(world)!.seconds + 4);
      expect(all(".ult-mark")).toBe(0);
      expect(all(".ult-title, .ult-dim, .ult-book")).toBe(0);
      expect(f.tasks.size).toBe(0);
    });
  }

  // what each leaves on the page while it runs, and nothing of it afterwards
  const traces = () => all(".ult-mark, .ult-title, .ult-dim, .ult-book, .ult-planes, .ult-count, .ult-moving, .ult-covered")
    + [...document.querySelectorAll<HTMLElement>(".cell")].filter(c => c.style.translate).length;
  const signs: Record<string, () => number> = {
    rain: () => all(".ult-bolt"),
    sky: () => all(".ult-plane"),
    desert: () => all(".clues li.ult-cover-sand"),
    carnival: () => all(".ult-moving") && all('[class*="ult-flag"]'),
    arcade: () => all(".ult-count"),
    library: () => all(".clues li.ult-cover-overdue"),
    robot: () => all(".ult-belt"),
    volcano: () => all(".ult-rock"),
    hollow: () => all(".ult-hole"),
    atlantis: () => all(".ult-trial"),
    dunes: () => all(".ult-swallowed"),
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
      expect(traces()).toBe(0);
      expect(f.tasks.size).toBe(0);
    });
  }

  it("Cast in Iron marks what you type, and clears it when the fight is left", () => {
    const f = fight("cave");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 0.2);
    f.letters[0]![0] = "Z";
    f.run.typed(0, 0, "Z");
    f.pass(0.2);
    expect(all(".ult-iron")).toBe(1);
    f.run.stop();
    expect(all(".ult-mark")).toBe(0);
  });

  it("a click on a plane brings its clue back, and the bar is covered with its clue", () => {
    const f = fight("sky");
    f.run.fillNow();
    f.pass(TIMES.call + TIMES.writing + 0.2);
    expect(all(".ult-plane")).toBe(5);
    expect(all("#clue-bar.ult-covered")).toBe(1);
    document.querySelector<HTMLButtonElement>('[data-id="across0"] button')!.click();
    expect(all(".ult-plane")).toBe(4);
    expect(all(".clues li.ult-covered")).toBe(4);
    expect(all("#clue-bar.ult-covered")).toBe(0);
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
    f.pass(TIMES.call + TIMES.writing + 1);
    expect(all(".ult-mark")).toBeGreaterThan(0);
    f.run.stop();
    expect(all(".ult-mark, .ult-title, .ult-dim, .ult-book, .ult-meter")).toBe(0);
    expect(f.tasks.size).toBe(0);
  });
});
