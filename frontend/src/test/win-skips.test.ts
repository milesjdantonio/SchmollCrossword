// @vitest-environment jsdom
// Every world's title card and win, skipped at many moments: nothing may sound or burst after a skip. Runs the scripts
// in web/js (drift.test.ts and effects.test.ts keep the translated copies in step).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SLOTS } from "../../scripts/page.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web");
const source = (path: string) => readFileSync(resolve(web, path), "utf8");
const g = globalThis as any;

let heard: string[] = [], listening = false, errors: string[] = [], now = 1000;
let frames: FrameRequestCallback[] = [];
const hear = (what: string) => { if (listening) heard.push(what); };

// anything asked of a stand-in works and does nothing
function deep(name: string, known: Record<string, unknown> = {}, noisy = false): any {
  return new Proxy(function () {}, {
    get: (_t, key) => {
      if (typeof key === "symbol") return key === Symbol.toPrimitive ? () => 0 : undefined;
      if (key === "then") return undefined;
      return key in known ? known[key] : deep(name + "." + key, {}, noisy);
    },
    apply: () => { if (noisy) hear(name); return undefined; },
  });
}

const cells = () => [...document.querySelectorAll<HTMLElement>("#board .cell")];
const game = {
  size: 5, solved: true, surrendered: false, seconds: 60, row: 0, col: 0, dir: "across", typos: 0, mode: "daily",
  puzzle: { size: 5, seed: 7, difficulty: "easy", grid: Array(5).fill("ABCDE"), solution: Array(5).fill("ABCDE"), across: [] as object[], down: [] },
  letters: Array.from({ length: 5 }, () => Array(5).fill("A")), locked: new Set(), revealed: new Set(), wrong: new Set(),
};
const entry = { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], word: "ABCDE", number: 1, row: 0, col: 0, length: 5, dir: "across", answer: "ABCDE", clue: "Five letters" };
game.puzzle.across = [entry];
const squares = () => Array.from({ length: 25 }, (_, i) => [Math.floor(i / 5), i % 5]);

function stubs(): Record<string, unknown> {
  const settings: Record<string, unknown> = { theme: "light", effects: "full", sound: true, design: "paper" };
  return {
    Settings: deep("Settings", { get: (k: string) => settings[k], on: () => {}, gain: () => 1, set: (k: string, v: unknown) => { settings[k] = v; } }),
    Sound: deep("Sound", { midi: (n: number) => 440 * 2 ** ((n - 69) / 12), bossMusicOn: false, storyMusicOn: false, now: () => now / 1000, musicPlaying: null, hush: () => {} }, true),
    Bus: { on: () => {}, emit: () => {} },
    Game: deep("Game", { cellEl: (r: number, c: number) => cells()[r * 5 + c] ?? null, cellsOf: () => squares().slice(0, 5), openCells: () => cells(), isLocked: () => false, state: game }),
    Collection: deep("Collection", { KIND: {}, RARITIES: [], store: () => ({ boxes: [], coins: 0 }) }),
    Campaign: deep("Campaign", { fight: () => null }),
    Mascot: deep("Mascot"), Cosmetics: deep("Cosmetics"), Achievements: deep("Achievements"), Companions: deep("Companions"),
    Bosses: deep("Bosses", { info: () => ({ name: "Boss", color: "#884488" }), inner: () => "<g></g>", svg: () => "<svg></svg>" }),
    Lairs: deep("Lairs"), Leaderboard: deep("Leaderboard"), Hero: deep("Hero", { svg: () => "<svg></svg>" }),
  };
}

function context() {
  const props: Record<string, unknown> = {};
  const made = { addColorStop: () => {}, setTransform() {} };
  return new Proxy(props, {
    get(_t, key: string) {
      if (key in props) return props[key];
      return () => {
        if (key === "measureText") return { width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 };
        if (key === "getImageData" || key === "createImageData") return { data: new Uint8ClampedArray(64), width: 4, height: 4 };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return made;
      };
    },
    set(_t, key: string, value) { props[key] = value; return true; },
  });
}

async function step(ms: number) {
  now += ms;
  await vi.advanceTimersByTimeAsync(ms);
  const due = frames;
  frames = [];
  for (const f of due) { try { f(now); } catch (err) { errors.push(String((err as Error).message)); } }
}

const topNames = (text: string) => [...text.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]!);
const define = (path: string) => { const text = source(path); Object.assign(g, new Function(`${text}\n;return { ${topNames(text).join(", ")} };`)()); };

let permanent: Element[] = [];
const BOARD = `<div id="board" class="board">${Array.from({ length: 25 }, (_, i) => `<div class="cell" data-i="${i}"><span class="letter">A</span></div>`).join("")}</div>`;

beforeAll(() => {
  vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => { if (String(a[0]).startsWith("board")) return; errors.push(a.map(x => String((x as Error)?.stack ?? x)).join(" ").slice(0, 900)); });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2026-12-08T12:00:00") });
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  g.requestAnimationFrame = (f: FrameRequestCallback) => frames.push(f);
  g.cancelAnimationFrame = () => {};
  g.ResizeObserver = g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.Path2D = class { moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} rect() {} bezierCurveTo() {} quadraticCurveTo() {} addPath() {} };
  g.CSS = { supports: () => false, escape: (s: string) => s };
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const contexts = new WeakMap<object, unknown>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    if (!contexts.has(this)) contexts.set(this, context());
    return contexts.get(this) as never;
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:,");
  Element.prototype.animate = function () {
    return { cancel() {}, finish() {}, pause() {}, play() {}, addEventListener() {}, finished: Promise.resolve(), onfinish: null } as never;
  };
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = () => {};

  document.body.innerHTML = `<main id="app"><canvas id="world-bg"></canvas><div id="puzzle"></div><div id="keyboard"></div><div id="world-hud"></div><div id="clue-bar"><span class="cb-text">A clue</span></div><div id="board-area">${BOARD}</div><div id="helpers"></div></main><div id="overlay"></div>`;
  Object.assign(g, stubs());
  const page = source("index.html");
  for (const path of [...page.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]!)) {
    if (path === "js/util.js" || path === "js/glyphs.js" || /worlds\/[\w-]*scene[\w-]*\.js$/.test(path)) {
      define(path);
      if (path === "js/util.js") { Object.assign(g, stubs()); g.U.view = () => "level"; }
    } else if (/^js\/(fx|anim|worlds|worlds\/[\w-]+)\.js$/.test(path) && path in SLOTS) {
      const name = (SLOTS as Record<string, string>)[path]!.match(/^window\.(\w+) = /)?.[1];
      const made = new Function(name ? `${source(path)}\n;return ${name};` : source(path))();
      if (name) g[name] = made;
    }
  }
  for (const name of ["burst", "ring", "flash", "shake", "add"]) {
    const real = g.FX[name];
    g.FX[name] = (...a: unknown[]) => { hear("FX." + name); return real(...a); };
  }
  permanent = [...document.body.children];
});

const board = () => document.getElementById("board")!;
const attempt = (fn: () => unknown) => { try { fn(); } catch { /* the stand-in page */ } };

/** What's left on the page once a scene is long over. */
function left() {
  const shape = (el: Element) => `${el.tagName}.${[...el.classList].sort().join(".")}`;
  return [
    "root " + [...document.documentElement.classList].sort().join(" "),
    "board " + [...board().classList].sort().join(" "),
    "cells " + [...new Set(cells().map(shape))].sort().join(" "),
    "overlay " + [...document.getElementById("overlay")!.children].map(shape).sort().join(" "),
    // (a flash takes itself away when its fade ends, which the stand-in never reaches; the gradients a world keeps
    // in a hidden svg are made once and don't show)
    "body " + [...document.body.children].filter(el => !permanent.includes(el) && !el.matches(".fx-flash, svg[width='0']")).map(shape).sort().join(" "),
  ];
}

/** Plays one scene from a clean page, skipping it after `skipAt` ms if asked. */
async function play(id: string, kind: "titleCard" | "celebrate", skipAt = 0) {
  listening = false;
  for (const el of [...document.body.children]) if (!permanent.includes(el)) el.remove();
  attempt(() => g.Worlds.board("clear"));
  document.getElementById("overlay")!.innerHTML = "";
  document.getElementById("board-area")!.innerHTML = BOARD;
  const world = g.Worlds.list.find((w: any) => w.id === id);
  // (a world's board can't always be put back on a page that was emptied under it, as the effects test also finds)
  attempt(() => g.Worlds.use(id, { force: true }));
  attempt(() => g.Worlds.board("attach", board(), game));
  for (let i = 0; i < 4; i++) await step(100);
  heard = [];
  listening = true;
  let result: unknown = "running", length = 0;
  const scene = (c: unknown) => kind === "titleCard"
    ? world.titleCard(c, { mode: "daily", difficulty: "easy", kicker: "TODAY", title: "Daily", sub: "Sub" })
    : world.celebrate(c, { boardEl: board(), game, info: { score: 100 } });
  void g.FX.cinematic(scene).then((skipped: boolean) => { result = skipped; });
  let after: string[] = [];
  for (let t = 100; t <= 40000 && result === "running"; t += 100) {
    await step(100);
    length = t;
    if (skipAt && t === skipAt && result === "running") {
      const before = heard.length;
      dispatchEvent(new Event("pointerdown"));
      for (let i = 0; i < 3; i++) await step(0);
      after = heard.slice(before);
      const settledAt = heard.length;
      // anything that still goes off in the next few seconds
      for (let i = 0; i < 80; i++) await step(100);
      after.push(...heard.slice(settledAt));
    }
  }
  listening = false;
  for (let i = 0; i < 160; i++) await step(100);
  const state = left();
  attempt(() => g.Worlds.board("clear"));
  attempt(() => g.Worlds.board("reset"));
  return { result, length, after, state };
}

const WORLD_COUNT = 22;

describe("a skipped title card or win is silent", () => {
  for (let from = 0; from < WORLD_COUNT; from += 2) {
    it(`worlds ${from + 1} and ${from + 2}`, async () => {
      const leaks: Record<string, unknown> = {};
      for (const world of g.Worlds.list.slice(from, from + 2)) {
        for (const kind of ["titleCard", "celebrate"] as const) {
          if (!world[kind]) continue;
          errors = [];
          const full = await play(world.id, kind);
          expect(full.result, `${world.id} ${kind}`).toBe(false);
          for (let skipAt = 300; skipAt < full.length; skipAt += 400) {
            const r = await play(world.id, kind, skipAt);
            const name = `${world.id} ${kind}`;
            const found = (leaks[name] ??= { at: [] as number[], calls: new Set<string>(), left: new Set<string>() }) as { at: number[]; calls: Set<string>; left: Set<string> };
            if (r.after.length) { found.at.push(skipAt); r.after.forEach(c => found.calls.add(c)); }
            r.state.forEach((line, i) => { if (line !== full.state[i]) found.left.add(`skip ${line} / full ${full.state[i]}`); });
          }
          expect(errors, `${world.id} ${kind}`).toEqual([]);
        }
      }
      const report = Object.entries(leaks)
        .map(([name, f]: [string, any]) => ({ name, at: f.at.join(" "), calls: [...f.calls].join(" "), left: [...f.left].slice(0, 4) }))
        .filter(r => r.calls || r.left.length)
        .map(r => `${r.name} | skipped at ${r.at} | ${r.calls} | ${r.left.join(" ;; ")}`);
      expect(report).toEqual([]);
    }, 300000);
  }

  it("covers every world", () => { expect(g.Worlds.list.length).toBeLessThanOrEqual(WORLD_COUNT); });
});
