// @vitest-environment jsdom
// The translated effects beside the scripts they came from. Each side loads in the page's own order on the same clock
// and the same dice, then does the same things; every drawing call, sound, call into the game and the page itself are
// folded into a fingerprint at each step.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as effects from "@translated/effects";
import { SLOTS } from "../../scripts/page.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web");
const source = (path: string) => readFileSync(resolve(web, path), "utf8");
const g = globalThis as any;

// ---- what happened ----
let hash = 0, count = 0, errors: string[] = [], trace: string[] | null = null;
// a failure is compared by what it says: where it happened differs between the two sides
const failed = (err: unknown) => String((err as Error)?.message ?? err).slice(0, 200);
function note(line: string) {
  count++;
  for (let i = 0; i < line.length; i++) hash = (Math.imul(hash, 31) + line.charCodeAt(i)) | 0;
  trace?.push(line);
}
function say(v: any, depth = 0): string {
  if (typeof v === "number") return String(Math.round(v * 1000) / 1000);
  if (typeof v === "string") return v.length > 300 ? v.slice(0, 300) + v.length : v;
  if (typeof v === "function") return "fn";
  if (v === null || typeof v !== "object") return String(v);
  if (v instanceof g.Node) return `<${v.nodeName} ${(v as any).className?.baseVal ?? (v as any).className ?? ""}>`;
  if (depth > 2) return "…";
  if (Array.isArray(v)) return "[" + v.slice(0, 40).map(x => say(x, depth + 1)).join(",") + "]";
  return "{" + Object.keys(v).slice(0, 30).map(k => k + ":" + say(v[k], depth + 1)).join(",") + "}";
}
const log = (name: string, args: unknown[]) => note(name + "(" + args.map(a => say(a)).join(",") + ")");

// ---- a canvas that writes down what it's asked ----
function context() {
  const props: Record<string, unknown> = {};
  const made = (kind: string) => ({ addColorStop: (...a: unknown[]) => log(kind + ".stop", a), setTransform() {} });
  return new Proxy(props, {
    get(_t, key: string) {
      if (key in props) return props[key];
      return (...args: unknown[]) => {
        log(key, args);
        if (key.startsWith("create") && key !== "createImageData") return made(key);
        if (key === "measureText") return { width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 };
        if (key === "getImageData" || key === "createImageData") return { data: new Uint8ClampedArray(64), width: 4, height: 4 };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return undefined;
      };
    },
    set(_t, key: string, value) { props[key] = value; log("=" + key, [value]); return true; },
  });
}

// ---- the clock ----
let now = 0, frames: FrameRequestCallback[] = [];
function seeded() { let a = 12345; return () => (a = (a * 16807) % 2147483647) / 2147483647; }
async function step(ms = 33) {
  now += ms;
  await vi.advanceTimersByTimeAsync(ms);
  const due = frames;
  frames = [];
  for (const f of due) {
    try { f(now); } catch (err) { errors.push(failed(err)); }
  }
}
const run = async (n: number, ms = 33, each?: (i: number) => void) => { for (let i = 0; i < n; i++) { await step(ms); each?.(i); } };

// ---- the rest of the game, stood in for ----
const cells = () => [...document.querySelectorAll<HTMLElement>("#board .cell")];
const game = {
  size: 5, solved: false, surrendered: false, seconds: 0, row: 0, col: 0, dir: "across", typos: 0, mode: "daily",
  puzzle: { size: 5, seed: 7, difficulty: "easy", grid: Array(5).fill("ABCDE"), solution: Array(5).fill("ABCDE"), across: [] as object[], down: [] },
  letters: Array.from({ length: 5 }, () => Array(5).fill("")), locked: new Set(), revealed: new Set(), wrong: new Set(),
};
const entry = { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], word: "ABCDE", number: 1, row: 0, col: 0, length: 5, dir: "across", answer: "ABCDE", clue: "Five letters" };
game.puzzle.across = [entry];
const squares = () => Array.from({ length: 25 }, (_, i) => [Math.floor(i / 5), i % 5]);
function deep(name: string, known: Record<string, unknown> = {}): any {
  return new Proxy(function () {}, {
    get: (_t, key) => {
      if (typeof key === "symbol") return key === Symbol.toPrimitive ? () => 0 : undefined;
      if (key === "then") return undefined;
      return key in known ? known[key] : deep(name + "." + key);
    },
    apply: (_t, _self, args) => { log(name, args); return undefined; },
  });
}
const tiers = ["common", "uncommon", "rare", "epic", "legendary"];
const things = () => tiers.map(t => ({ id: "x-" + t, kind: "board", rarity: t, name: t }));
function stubs(): Record<string, unknown> {
  const listeners: Record<string, ((x: unknown) => void)[]> = {};
  const settings: Record<string, unknown> = { theme: "light", effects: "full", sound: true, design: "paper" };
  const cell = (r: number, c: number) => cells()[r * 5 + c] ?? null;
  return {
    Settings: deep("Settings", { get: (k: string) => settings[k], on: () => {}, gain: () => 1, set: (k: string, v: unknown) => { settings[k] = v; } }),
    Sound: deep("Sound", { midi: (n: number) => 440 * 2 ** ((n - 69) / 12), bossMusicOn: false, storyMusicOn: false, now: () => now / 1000, musicPlaying: null }),
    Bus: { on: (n: string, f: (x: unknown) => void) => { (listeners[n] ??= []).push(f); }, emit: (n: string, x: unknown) => { log("Bus.emit", [n]); (listeners[n] ?? []).forEach(f => f(x)); } },
    Game: deep("Game", {
      cellEl: cell,
      cellsOf: () => squares().slice(0, 5),
      openCells: () => squares(),
      isLocked: () => false,
      state: game,
      setLetters: (list: unknown) => log("setLetters", [list]),
      markBossChanges: (...a: unknown[]) => log("mark", a),
    }),
    Collection: deep("Collection", {
      KIND: {}, RARITIES: tiers, RARITY_COLOR: Object.fromEntries(tiers.map((t, i) => [t, "#11111" + i])), RARITY_NAME: Object.fromEntries(tiers.map(t => [t, t])),
      nameOf: () => "Thing", preview: () => document.createElement("span"), store: () => ({ boxes: [{ kind: "general", from: "Test" }], coins: 0 }),
      unowned: () => things(), everything: () => things(), equip: () => {}, give: () => {}, save: () => {},
    }),
    Campaign: deep("Campaign", { fight: () => null, addCoins: (n: number) => log("coins", [n]) }),
    Mascot: deep("Mascot"), Cosmetics: deep("Cosmetics"), Achievements: deep("Achievements"), Companions: deep("Companions"),
    Bosses: deep("Bosses", { info: () => ({ name: "Boss", color: "#884488" }), inner: () => "<g></g>", svg: () => "<svg></svg>" }),
    Lairs: deep("Lairs"), Leaderboard: deep("Leaderboard"), Hero: deep("Hero", { svg: () => "<svg></svg>" }),
  };
}

// ---- one side's page, loaded the way the browser would ----
const page = source("index.html");
const scripts = [...page.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]!);
const mine = Object.keys(SLOTS).filter(p => ((SLOTS as Record<string, string>)[p]!.match(/__slots\.(start\w+)\(\)/)?.[1] ?? "") in effects);
const support = (p: string) => p === "js/util.js" || p === "js/glyphs.js" || /worlds\/[\w-]*scene[\w-]*\.js$/.test(p);
const topNames = (text: string) => [...text.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]!);

function define(path: string) {
  const text = source(path);
  const names = topNames(text);
  const made = new Function(`${text}\n;return { ${names.join(", ")} };`)();
  // (the test's clock runs at 30 frames a second: Auto would take it for a slow computer)
  if (path === "js/util.js") (made as any).Settings.set("performance", "visuals");
  Object.assign(g, made);
}

async function load(side: "old" | "new") {
  vi.useRealTimers();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2026-12-08T12:00:00") });
  now = 1000;
  frames = [];
  hash = 0;
  count = 0;
  errors = [];
  localStorage.clear();
  document.documentElement.className = "";
  document.head.innerHTML = "";
  document.body.innerHTML = `<main id="app"><canvas id="world-bg"></canvas><div id="puzzle"></div><div id="keyboard"></div><div id="world-hud"></div><div id="clue-bar"><span class="cb-text">A clue</span></div><ol id="across-list"><li class="clue" data-number="1">One</li></ol><ol id="down-list"><li class="clue">Two</li></ol><section id="level-view"><div id="board-area" class="board-area"><div class="board-wrap"><div id="board" class="board">${
    Array.from({ length: 25 }, (_, i) => `<div class="cell" data-i="${i}"><span class="letter">A</span></div>`).join("")}</div></div></div><div id="helpers"></div><div class="boss-panel"><div class="bp-portrait"><svg></svg></div><div class="bp-board-wrap"><div class="bp-board">${Array.from({ length: 25 }, (_, i) => `<div class="bp-cell${i % 6 === 0 ? " vine frozen hit" : ""}" data-i="${i}"><span class="bp-ltr">B</span></div>`).join("")}</div></div></div><div class="race-bar"><span class="race-me"></span><span class="race-boss"></span></div><div id="abilities"></div><div id="clues" class="clues"><div class="clue on current active"><span class="clue-text">A clue</span></div></div></section></main><div id="overlay"></div><canvas id="spare"></canvas><div id="mascot"></div>`;
  vi.spyOn(Math, "random").mockImplementation(seeded());
  Object.assign(g, stubs());
  for (const path of scripts) {
    if (support(path)) {
      define(path);
      if (path === "js/util.js") {
        Object.assign(g, stubs());          // the stand-ins win over util's own
        g.U.view = () => "level";
      }
      continue;
    }
    if (!mine.includes(path)) continue;
    try {
    const slot = (SLOTS as Record<string, string>)[path]!;
    const name = slot.match(/^window\.(\w+) = /)?.[1];
    const start = slot.match(/__slots\.(\w+)\(\)/)![1]! as keyof typeof effects;
    if (side === "new") {
      const made = effects[start]();
      if (name) g[name] = made;
    } else {
      const text = source(path);
      const made = new Function(name ? `${text}\n;return ${name};` : text)();
      if (name) g[name] = made;
    }
    } catch (err) { throw new Error(`${side} ${path}: ${(err as Error).message} ${(err as Error).stack?.slice(0, 600)}`); }
  }
}

beforeAll(() => {
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  g.requestAnimationFrame = (f: FrameRequestCallback) => frames.push(f);
  g.cancelAnimationFrame = () => {};
  g.ResizeObserver = g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.Path2D = class { constructor(d?: string) { if (d) log("Path2D", [d]); } moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} rect() {} bezierCurveTo() {} quadraticCurveTo() {} addPath() {} };
  g.CSS = { supports: () => false, escape: (s: string) => s };
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const contexts = new WeakMap<object, unknown>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    if (!contexts.has(this)) contexts.set(this, context());
    return contexts.get(this) as never;
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:,");
  Element.prototype.animate = function (k: unknown, o: unknown) {
    log("animate", [this, k, o]);
    return { cancel() {}, finish() {}, pause() {}, play() {}, addEventListener() {}, finished: Promise.resolve(), onfinish: null } as never;
  };
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = () => {};
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const i = Number((this as HTMLElement).dataset?.i ?? 0);
    const x = 100 + (i % 5) * 40, y = 120 + Math.floor(i / 5) * 40, big = this.id === "board" || this.id === "board-area";
    const w = big ? 200 : 40, h = big ? 200 : 40;
    return { left: x, top: y, x, y, width: w, height: h, right: x + w, bottom: y + h, toJSON() {} } as DOMRect;
  });
  for (const [key, value] of [["clientWidth", 1000], ["clientHeight", 700], ["offsetWidth", 200], ["offsetHeight", 100]] as const) {
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => value });
  }
  vi.spyOn(console, "error").mockImplementation((...a) => { errors.push(a.map(failed).join(" ")); });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterAll(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

type Marks = [string, number, number, string][];
/** Runs a scenario on one side: a fingerprint after loading and after each step it marks. */
async function side(which: "old" | "new", scenario: (mark: (label: string) => void) => Promise<void>) {
  await load(which);
  const marks: Marks = [];
  const mark = (label: string) => {
    document.body.normalize();
    // (the arena's chaos canvas is hidden while nothing is on it: a visibility the old site never set, so its style
    // attribute is left out of the comparison; every drawing call and every other node is still compared)
    note(document.body.innerHTML.replace(/hero\d+|hx\d+/g, "id").replace(/<canvas[^>]*id="spare"[^>]*>/g, tag => tag.replace(/ style="[^"]*"/, "")));
    marks.push([label, hash, count, errors.join(" / ")]);
  };
  mark("loaded");
  await scenario(mark);
  return { marks, errors: [...errors], count };
}

async function same(scenario: (mark: (label: string) => void) => Promise<void>, { least = 200, what = "" } = {}) {
  const old = await side("old", scenario);
  const made = await side("new", scenario);
  expect(made.marks.map(m => m[0])).toEqual(old.marks.map(m => m[0]));
  made.marks.forEach((m, i) => expect([m[1], m[2], m[3]], "after " + m[0]).toEqual([old.marks[i]![1], old.marks[i]![2], old.marks[i]![3]]));
  keep(what || expect.getState().currentTestName!.split(" > ").pop()!, old);
  // (matching because nothing happened would prove nothing)
  expect(old.count).toBeGreaterThan(least);
  return old;
}
const report: string[] = [];
const keep = (what: string, r: { errors: string[]; count: number }) => report.push(`${what}: ${r.count} actions, ${r.errors.length} errors${r.errors.length ? " e.g. " + r.errors[0]!.split("\n").slice(0, 2).join(" ") : ""}`);
afterAll(() => { process.stdout.write(report.join("\n") + "\n"); });

const attempt = (what: () => unknown) => {
  try {
    const r = what();
    if (r instanceof Promise) r.catch(err => errors.push(failed(err)));
  } catch (err) {
    errors.push(failed(err));
  }
};
const board = () => document.getElementById("board")!;

describe("the translated effects", () => {
  it("covers every one of them", () => {
    expect(mine.length).toBe(Object.keys(effects).length);
    expect(mine.length).toBe(42);
  });

  it("loads the same", async () => {
    await same(async mark => { await run(30); mark("a second"); }, { least: 0 });
  }, 60000);

  const WORLD_COUNT = 22;
  for (let from = 0; from < WORLD_COUNT; from += 4) {
    it(`draws and plays worlds ${from + 1} to ${from + 4} the same`, async () => {
      await same(async mark => {
        const W = g.Worlds;
        for (const world of W.list.slice(from, from + 4)) {
          for (const mode of world.modes) {
            g.Settings.set("theme", mode);
            attempt(() => W.use(world.id, { force: true }));
            await run(20);
            mark(`${world.id} ${mode}`);
            attempt(() => W.preview(document.getElementById("spare"), world.id, mode));
          }
          attempt(() => W.board("attach", board(), game));
          attempt(() => W.board("type", cells()[0], 0, 0, game));
          attempt(() => W.board("update", game, board()));
          attempt(() => W.board("wordDone", entry, entry.cells, board(), game));
          await run(15);
          mark(`${world.id} board`);
          if (world.titleCard) attempt(() => g.FX.cinematic((c: unknown) => world.titleCard(c, { mode: "daily", difficulty: "easy", kicker: "TODAY", title: "Daily", sub: "Sub" })));
          await run(60, 80);
          mark(`${world.id} title card`);
          if (world.celebrate) attempt(() => g.FX.cinematic((c: unknown) => world.celebrate(c, { boardEl: board(), game: { ...game, solved: true }, info: { score: 100 } })));
          await run(90, 100);
          mark(`${world.id} win`);
          if (world.introFlourish) attempt(() => world.introFlourish(board()));
          if (world.mascot) for (const t of [0, 1.3]) attempt(() => world.mascot.draw(document.getElementById("spare") && (document.getElementById("spare") as HTMLCanvasElement).getContext("2d"), { t, blink: 0, talk: 1, happy: 1, look: 0 }));
          attempt(() => W.board("restoreSolved", board(), game));
          attempt(() => W.board("clear"));
          attempt(() => W.board("reset"));
          await run(5);
          mark(`${world.id} leaving`);
        }
      }, { least: from + 4 > 18 ? 5 : 200 });
    }, 300000);
  }

  it("has no world left out", async () => {
    await load("new");
    expect(g.Worlds.list.length).toBeGreaterThan(18);
    expect(g.Worlds.list.length).toBeLessThanOrEqual(WORLD_COUNT);
  });

  // the game's screen is pinned to the window: moving the box around the screens squashes it while the shake lasts
  it("shakes the screen that's showing, never the box around the screens", async () => {
    await load("new");
    const app = document.createElement("div"), before = document.getElementById("app"), was = Element.prototype.animate;
    before?.removeAttribute("id");
    app.id = "app";
    app.innerHTML = '<header></header><main><section id="one" hidden></section><section id="two"></section></main>';
    document.body.append(app);
    const moved: string[] = [];
    Element.prototype.animate = function (this: Element) { moved.push(this.id || this.tagName); return {} as Animation; };
    g.FX.shake(8, 300);
    Element.prototype.animate = was;
    app.remove();
    if (before) before.id = "app";
    expect(moved).toEqual(["two"]);
  });

  it("makes the particles, rings, flashes, toasts and screen changes the same", async () => {
    await same(async mark => {
      const F = g.FX;
      for (const shape of ["dot", "rect", "star", "petal", "leaf", "flake", "acorn", "bubble", "pixel", "heart", "emoji", "spark", "line"]) {
        attempt(() => F.burst({ x: 200, y: 200, n: 12, colors: ["#ff0000", "#00ff88"], shape, glow: shape === "star", emoji: "★", gravity: 300, life: [0.3, 0.6], speed: [50, 200], size: [4, 9] }));
        await run(8);
        mark(shape);
      }
      attempt(() => F.ring({ x: 200, y: 200, color: "#ffffff", r: 80, width: 6, life: 0.5 }));
      attempt(() => F.flash("#ff0000", 300, 0.5));
      attempt(() => F.shake(8, 300));
      attempt(() => F.toast({ icon: "★", kicker: "K", title: "T", text: "words", ms: 800 }));
      attempt(() => F.countUp(document.getElementById("helpers"), 500, { dur: 600 }));
      attempt(() => F.star({ x: 10, y: 10 }));
      await run(40);
      mark("effects");
      for (const kind of ["page", "warp", "leaves", "pixel", "snow", "acorn", "bubbles", "candy", "pages", "lava", "clouds", "sandstorm", "shutter", "curtain", "downpour", "rift", "fade"]) {
        attempt(() => F.transition(kind, () => note("swap " + kind)));
        await run(30, 60);
        mark("transition " + kind);
      }
      attempt(() => F.clear());
      mark("cleared");
    });
  }, 300000);

  it("casts every ability and move the same", async () => {
    await same(async mark => {
      const P = g.Powers;
      const moves = (Array.isArray(P.MOVES) ? P.MOVES : Object.values(P.MOVES).flat()) as any[];
      const all = [...P.ABILITIES, ...moves];
      note("kinds " + all.length);
      const target = () => ({ cells: cells().slice(0, 6).map(el => ({ el, ch: "A" })), area: board(), from: { x: 50, y: 400, w: 40, h: 40 }, to: { x: 200, y: 220, w: 200, h: 200 } });
      for (const a of all) {
        if (a?.kind && g.Spells.has(a.kind)) attempt(() => g.Spells.play(a.kind, target()));
        await run(10, 100);
        mark("spell " + a?.kind);
      }
      for (const a of P.ABILITIES.slice(0, 12)) {
        attempt(() => P.cast(a, { fromEl: board(), bossEl: document.getElementById("helpers"), bossBoard: board() }));
        await run(12, 100);
        mark("cast " + a.kind);
      }
      for (const m of moves.slice(0, 12)) {
        attempt(() => P.strike(m.world, m, { fromEl: document.getElementById("helpers"), toEl: board() }));
        await run(12, 100);
        mark("strike " + m.kind);
      }
      for (let i = 0; i < 15; i += 3) note(say(P.threat(i)));
      mark("threat");
    }, { least: 5000 });
  }, 600000);

  it("sets off every arena the same", async () => {
    await same(async mark => {
      const cv = document.getElementById("spare") as HTMLCanvasElement;
      document.documentElement.classList.add("in-boss");          // the arena only moves in a fight
      note(say(g.Chaos.worlds));
      for (const w of g.Chaos.worlds) {
        attempt(() => g.Chaos.start(cv, w, 3, { showcase: true }));
        await run(45, 100);
        attempt(() => g.Chaos.stop());
        mark(w);
      }
    }, { least: 5000 });
  }, 600000);

  it("runs the corruption levels the same", async () => {
    await same(async mark => {
      const C = g.Corruption;
      for (const [i, world] of ["rift", "hollow", "atlantis", "dunes", "cave", "overdrive"].entries()) {
        attempt(() => C.start({ key: world + "-4", seed: 100 + i, level: 4, par: 90, world, entries: [entry], onLose: () => note("lost " + world) }));
        await run(220, 250, n => {
          if (n % 4 === 0) game.seconds++;
          // press whatever it has put up
          if (n % 12 === 11) document.querySelectorAll<HTMLElement>("#overlay button, #board button, #level-view button, #puzzle button").forEach(b => attempt(() => b.click()));
        });
        mark(world);
        note(say([C.active, C.value, C.peak]));
        attempt(() => C.pause());
        attempt(() => (i % 2 ? C.win() : C.stop()));
        await run(20, 100);
        mark(world + " over");
        game.seconds = 0;
      }
    }, { least: 2000 });
  }, 600000);

  it("opens boxes and plays the typing trails and board shows the same", async () => {
    await same(async mark => {
      const B = g.Boxes;
      for (const kind of Object.keys(B.KINDS)) note(B.boxSvg(kind, 80));
      note(say(B.coinArt(50)));
      attempt(() => B.add("general", "Test"));
      note(say(B.count()));
      attempt(() => B.openAll());
      await run(40, 200, n => { if (n % 8 === 7) document.querySelectorAll<HTMLElement>("body button").forEach(b => attempt(() => b.click())); });
      mark("boxes");
      for (const name of Object.keys(g.TrailActs.ACTS)) { attempt(() => g.TrailActs.run(name, cells()[7], "Q")); await run(6, 100); mark("trail " + name); }
      for (const name of Object.keys(g.BoardShows.SHOWS)) {
        attempt(() => g.BoardShows.run(board(), name));
        attempt(() => note(say(g.BoardShows.mini("ABC", name))));
        for (const i of [0, 1, 2]) attempt(() => note(say(g.BoardShows.pose(i, name))));
        await run(6, 100);
        mark("show " + name);
      }
      attempt(() => g.Anim.warm(["paper-win"]));
      attempt(() => g.Anim.play("paper-win", { rect: board().getBoundingClientRect(), ms: 500 }));
      note(say(typeof g.Anim.motion));
      for (const [name, make] of Object.entries(g.ChaosArt)) if (name !== "put" && name !== "make" && typeof make === "function") attempt(() => note(name + say((make as () => unknown)())));
      await run(20, 100);
      mark("art");
    });
  }, 300000);
});
