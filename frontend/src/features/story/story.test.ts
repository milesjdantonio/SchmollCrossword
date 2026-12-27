// @vitest-environment jsdom
// Plays each of the story's scenes with the old script and the new module, noting the stage at every pause and every
// sound and effect asked for.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Cinematic, story, type StoryPage } from "./story";

vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
const web = resolve(__dirname, "../../../../web/js");
const { U } = new Function(readFileSync(resolve(web, "util.js"), "utf8") + "\nreturn { U };")();
const source = readFileSync(resolve(web, "story.js"), "utf8");

let log: unknown[] = [];
const note = (...a: unknown[]) => { log.push(a); };
let motion = "full";
let scored = false;
const stubs = {
  U: Object.assign(Object.create(U), {
    motion: () => motion,
    pacer: () => () => true,
    dialog: { open: () => note("dialog.open"), close: () => note("dialog.close"), top: () => true },
  }),
  Sound: {
    get bossMusicOn() { return scored; }, get storyMusicOn() { return scored; },
    musicPlaying: "story-finale" as string | null,
    music: async (...a: unknown[]) => note("music", ...a),
    stopMusic: (s: number) => note("stopMusic", s),
    midi: (n: number) => n * 10,
    tone: (o: object) => note("tone", o),
    play: (n: string) => note("play", n),
  },
  FX: {
    shake: (...a: unknown[]) => note("shake", ...a),
    flash: (...a: unknown[]) => note("flash", ...a),
    burst: (o: object) => note("burst", o),
    ring: (o: object) => note("ring", o),
  },
  Bosses: { svg: (w: string) => `<svg data-boss="${w}"></svg>` },
  Hero: { svg: () => `<svg data-hero="1"></svg>` },
};
type Api = typeof story;
const loadOld = () => new Function(...Object.keys(stubs), source + "\nreturn Story;")(...Object.values(stubs)) as Api;

const worlds = ["paper", "garden", "squirrel", "candy", "ocean"];
const pages = (won: number): StoryPage[] => worlds.map((world, i) => ({
  world, name: `The <${world}>`, holder: i === 2 ? "rift" : world, boss: "Boss " + i, color: "#10203" + i, won: i < won,
}));

let frames: FrameRequestCallback[] = [];
const seeded = () => { let a = 11; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const shot = () => document.body.innerHTML;
const drawFrames = () => { const now = frames; frames = []; for (const f of now) f(performance.now()); };

/** Runs a scene, skipping it at the nth pause if asked. */
async function run(api: Api, scene: (api: Api, c: Cinematic) => Promise<void>, skipAt = Infinity) {
  document.body.innerHTML = `<div id="overlay"></div>`;
  log = [];
  frames = [];
  vi.spyOn(Math, "random").mockImplementation(seeded());
  const seen: string[] = [];
  const cleanups: (() => void)[] = [];
  let pauses = 0;
  const c: Cinematic = {
    skipped: false,
    async wait(ms) {
      drawFrames();
      seen.push(shot());
      note("wait", ms);
      if (++pauses >= skipAt) c.skipped = true;
      await vi.advanceTimersByTimeAsync(ms);
    },
    cleanup: fn => cleanups.push(fn),
    later: (fn, ms) => { setTimeout(() => { if (!c.skipped) fn(); }, ms); },
  };
  await scene(api, c);
  await vi.advanceTimersByTimeAsync(5000);
  seen.push(shot());
  cleanups.forEach(fn => fn());
  return { seen, log, left: shot() };
}

async function same(scene: (api: Api, c: Cinematic) => Promise<void>, skipAt?: number) {
  const old = await run(loadOld(), scene, skipAt);
  const made = await run(story, scene, skipAt);
  expect(made.log).toEqual(old.log);
  expect(made.seen.length).toBe(old.seen.length);
  made.seen.forEach((page, i) => expect(page, "pause " + (i + 1)).toBe(old.seen[i]));
  expect(made.left).toBe(old.left);
  return made;
}

beforeEach(() => {
  motion = "full";
  scored = false;
  vi.useFakeTimers();
  for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const anything: unknown = new Proxy(function () {}, { get: () => anything, apply: () => anything, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(anything as never);
  Element.prototype.animate = function (frames: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) {
    note("animate", this.className, frames, options);
    return { finished: Promise.resolve() } as unknown as Animation;
  };
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("the story", () => {
  it("has the same scenes", () => {
    expect(Object.keys(story).sort()).toEqual(Object.keys(loadOld()).sort());
  });

  it("tells the opening the same, with and without its music, moving or still", async () => {
    for (const [m, s] of [["full", false], ["full", true], ["still", false]] as const) {
      motion = m;
      scored = s;
      const r = await same((api, c) => api.intro(c, pages(2)));
      expect(r.seen.join("")).toContain("The Lost Everbook");
    }
    for (const at of [2, 3, 4]) await same((api, c) => api.intro(c, pages(2)), at);
  });

  it("brings a page home the same", async () => {
    await same((api, c) => api.page(c, pages(3), "squirrel"));
    const last = await same((api, c) => api.page(c, pages(5), "ocean"));
    expect(last.seen.join("")).toContain("The last page is back");
    await same((api, c) => api.page(c, pages(3), "nowhere"));
  });

  it("ends the same", async () => {
    await same((api, c) => api.finale(c, pages(5)));
    await same((api, c) => api.finale(c, pages(5)), 2);
    await same((api, c) => api.epilogue(c, pages(5), { name: "Pat" }));
    await same((api, c) => api.epilogue(c, pages(4), null));
    await same((api, c) => api.epilogue(c, pages(3), { name: "" }));
    await same((api, c) => api.epilogue(c, pages(5), { name: "Pat" }), 3);
  });

  it("opens the book the same, reads a page and closes", async () => {
    for (const won of [0, 3]) {
      for (const replay of [false, true]) {
        await same(async api => {
          api.openBook(pages(won), replay ? { onReplay: () => note("replay") } : {});
          drawFrames();
          note(shot());
          document.querySelector<HTMLButtonElement>(".lx-slot.won")?.click();
          note(shot());
          (document.querySelector<HTMLButtonElement>(".lx-replay") ?? document.querySelector<HTMLButtonElement>(".lx-close")!).click();
          await vi.advanceTimersByTimeAsync(600);
          note(shot());
        });
      }
    }
    await same(async api => {
      api.openBook(pages(1));
      dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await vi.advanceTimersByTimeAsync(300);
      note(shot());
    });
  });

  it("is what its own script puts on the page", async () => {
    await import("./entry");
    expect((window as unknown as { Story: Api }).Story).toBe(story);
  });
});
