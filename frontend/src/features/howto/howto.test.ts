// @vitest-environment jsdom
// Plays every chapter of How to Play with the old script and the new module on the same clock and the same dice, and
// compares the stage as it goes. The real util.js is used; the rest of the game is stood in for.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { howto, startHowTo } from "./howto";

const web = resolve(__dirname, "../../../../web/js");
// util.js asks about reduced motion as it loads
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
const { U } = new Function(readFileSync(resolve(web, "util.js"), "utf8") + "\nreturn { U };")();
const source = readFileSync(resolve(web, "howto.js"), "utf8");

const worlds = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "space", "arcade", "library", "volcano", "sky", "desert", "robot", "carnival", "rain", "rift", "classic"].map(id => ({
  id, name: "World " + id, icon: "i-" + id, modes: ["light", "dark"], transition: "x", plain: id === "classic",
}));
const abilities = ["paper", "space"].flatMap(world => [1, 2, 3].map(n => ({ world, name: `${world} ${n}`, icon: "*" + n, desc: "Does " + n, fx: { on: n === 1 ? "me" : "boss" } })));
let secrets = true;
let hero: object | null = { name: "Pat" };
let view = "home";
let playing: object | null = null;
const sounds: string[] = [];

const stubs = {
  U: Object.assign(Object.create(U), { view: () => view, motion: () => "full" }),
  Worlds: {
    current: worlds[0], list: worlds, byId: Object.fromEntries(worlds.map(w => [w.id, w])),
    preview: () => ({ step: () => {} }), place: () => 0, use: () => {},
  },
  Bosses: { list: ["paper", "garden"], info: (w: string) => ({ name: "Boss " + w, color: "#123456", story: "s" }), svg: (w: string) => `<svg data-boss="${w}"></svg>` },
  Powers: { ABILITIES: abilities },
  Campaign: {
    hero: () => hero, biome: () => ({ ground: "#111111", hill: "#222222", path: "#333333" }),
    anySecret: () => secrets, corrupts: (w: string) => w === "rift", secretOpen: () => secrets, get playing() { return playing; },
  },
  Collection: {
    RARITY_COLOR: { common: "#111111", uncommon: "#222222", rare: "#333333", epic: "#444444", legendary: "#555555" },
    COLOURS: Array.from({ length: 90 }, (_, i) => ({ name: "Colour " + i, cell: "#aaaaaa", grid: "#bbbbbb", ink: "#cccccc" })),
  },
  Boxes: { boxSvg: (kind: string) => `<svg data-box="${kind}"></svg>` },
  Hero: { svg: () => `<svg data-hero="1"></svg>` },
  Sound: { play: (n: string) => sounds.push(n) },
};

type Api = typeof howto;
// the old script binds the top bar's button as it loads
const loadOld = () => {
  document.body.innerHTML = `<button id="howto-btn"></button>`;
  const api = new Function(...Object.keys(stubs), source + ";return HowTo;")(...Object.values(stubs)) as Api;
  document.body.innerHTML = "";
  return api;
};

let frames: FrameRequestCallback[] = [];
let clock = 0;
const errors: unknown[] = [];
const seeded = () => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const turn = () => new Promise<void>(done => setImmediate(done));

async function step(ms = 50) {
  clock += ms;
  const now = frames;
  frames = [];
  for (const f of now) f(clock);
  await turn();
}

beforeEach(() => {
  secrets = true;
  hero = { name: "Pat" };
  view = "home";
  playing = null;
  sounds.length = 0;
  errors.length = 0;
  for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  const anything: unknown = new Proxy(function () {}, { get: () => anything, apply: () => anything, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(anything as never);
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.spyOn(console, "error").mockImplementation((...a) => { errors.push(a); });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });

const shot = (node: Element) => { node.normalize(); return node.outerHTML; };
const close = () => document.querySelector<HTMLButtonElement>(".howto-page .shop-head button")!.click();

/** Opens a tab, picks a chapter and plays it right through; the page at intervals. */
async function play(api: Api, tab: string, index: number): Promise<string[]> {
  document.body.innerHTML = `<div id="overlay"></div>`;
  frames = [];
  clock = 1000;
  vi.spyOn(Math, "random").mockImplementation(seeded());
  api.open(tab);
  const seen: string[] = [];
  document.querySelectorAll<HTMLButtonElement>(".ht-ch")[index]!.click();
  const length = api.chapters[tab as "normal"][index]!.len ?? 12000;
  const card = document.querySelector(".howto-card")!;
  for (let i = 0; i * 50 < length + 1500; i++) {
    await step();
    if (i % 16 === 0) seen.push(shot(card));
  }
  seen.push(shot(card));
  close();
  document.body.innerHTML = "";
  await turn();
  return seen;
}

describe("How to Play", () => {
  const old = loadOld();

  it("has the same chapters", () => {
    for (const tab of ["normal", "boss", "secret"] as const) {
      const outline = (api: Api) => api.chapters[tab].map(c => ({ group: c.group, title: c.title, len: c.len, text: c.text }));
      expect(outline(howto)).toEqual(outline(old));
      expect(howto.chapters[tab].length).toBeGreaterThan(3);
    }
  });

  for (const tab of ["normal", "boss", "secret"] as const) {
    howto.chapters[tab].forEach((chapter, i) => {
      it(`plays ${tab} ${i + 1}, ${chapter.title}, the same`, async () => {
        const before = await play(old, tab, i);
        const after = await play(howto, tab, i);
        expect(after.length).toBe(before.length);
        after.forEach((page, at) => expect(page, `at ${at * 0.8}s`).toBe(before[at]));
        expect(new Set(after).size).toBeGreaterThan(3);
        expect(errors).toEqual([]);
      }, 30000);
    });
  }

  // the chapter the old game doesn't have: the bosses' ultimates, shown only where they exist
  it("plays The Boss's Page as the last of Boss Fights", async () => {
    vi.stubGlobal("Ultimates", {});
    document.body.innerHTML = `<div id="overlay"></div>`;
    frames = [];
    clock = 1000;
    howto.open("boss");
    const list = [...document.querySelectorAll<HTMLButtonElement>(".ht-ch")];
    expect(list).toHaveLength(howto.chapters.boss.filter(c => !c.when || c.when()).length + 1);
    expect(list.at(-1)!.textContent).toContain("The Boss's Page");
    list.at(-1)!.click();
    const card = document.querySelector(".howto-card")!, seen = new Set<string>();
    for (let i = 0; i * 50 < howto.pageChapter.len! + 1500; i++) {
      await step();
      if (i % 16 === 0) seen.add(shot(card));
    }
    expect(seen.size).toBeGreaterThan(3);
    expect(errors).toEqual([]);
    close();
  }, 30000);

  it("hides the secret tab until a secret world has opened", () => {
    secrets = false;
    for (const api of [old, howto]) {
      document.body.innerHTML = `<div id="overlay"></div>`;
      api.open("secret");
      expect([...document.querySelectorAll(".shop-tab")].map(t => t.textContent)).toEqual(["Normal", "Boss Fights"]);
      expect(document.querySelector(".shop-tab.on")!.textContent).toBe("Normal");
      close();
    }
  });

  it("pauses, moves between chapters and closes", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    document.body.innerHTML = `<div id="overlay"></div>`;
    howto.open();
    howto.open();                                     // a second call does nothing
    expect(document.querySelectorAll(".howto-page").length).toBe(1);
    const modal = document.querySelector(".howto-page")!;
    const key = (k: string) => modal.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    key("ArrowRight");
    expect(document.querySelector(".ht-count")!.textContent).toMatch(/^2 \//);
    key(" ");
    expect(document.querySelector(".ht-stage")!.classList.contains("paused")).toBe(true);
    key("Escape");
    vi.advanceTimersByTime(400);
    expect(document.querySelector(".howto-page")).toBeNull();
    vi.useRealTimers();
  });

  it("opens from the top bar on the part that fits", () => {
    document.body.innerHTML = `<button id="howto-btn"></button><div id="overlay"></div>`;
    startHowTo();
    view = "level";
    playing = { level: 5, world: "paper" };
    document.getElementById("howto-btn")!.click();
    expect(document.querySelector(".shop-tab.on")!.textContent).toBe("Boss Fights");
    expect(howto.fitting()).toBe("boss");
    playing = { level: 2, world: "rift" };
    expect(howto.fitting()).toBe("secret");
    view = "home";
    expect(howto.fitting()).toBe("normal");
    close();
  });
});
