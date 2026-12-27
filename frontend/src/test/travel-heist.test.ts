// Every arrival and theft scene, old script against the port, frame by frame on a clock the test turns by hand: the
// same page at every step and the same drawing on the particle canvas. (It also runs the ports as modules, which are
// stricter than the old plain scripts were.)
// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it, vi } from "vitest";
import { Heist, Travel } from "@translated/lazy";

const read = (name: string) => readFileSync("../web/js/" + name + ".js", "utf8");
window.matchMedia = (() => ({ matches: false, addEventListener: () => {} })) as never;
const { U } = new Function(read("util") + "\nreturn { U };")() as { U: Record<string, any> };
U.motion = () => "full";
U.flash = (peak: number) => peak;                    // (the limiter goes by the real clock, which differs between the two runs)
U.pacer = () => () => true;
U.icon = () => document.createElement("i");

let log = 0;
const write = (text: string) => { for (let i = 0; i < text.length; i++) log = (Math.imul(log, 31) + text.charCodeAt(i)) | 0; };
const recorder = (): any => new Proxy({} as Record<string, any>, {
  get: (t, key: string) => (key in t ? t[key] : (...args: unknown[]) => {
    write(key + args.map(a => (typeof a === "object" ? "o" : String(a))).join());
    return /^create/.test(key) ? recorder() : key === "measureText" ? { width: 10 } : undefined;
  }),
  set: (t, key: string, v) => { t[key] = v; write(key + (typeof v === "object" ? "o" : String(v))); return true; },
});
HTMLCanvasElement.prototype.getContext = (() => recorder()) as never;

class Matrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  translate(x: number, y: number) { this.e += x * this.a; this.f += y * this.d; return this; }
  scale(x: number) { this.a *= x; this.d *= x; return this; }
  rotate(r: number) { this.b += r; return this; }
}
const WORLDS = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "hollow", "atlantis", "dunes", "cave", "overdrive"];
const scene = () => ({ draw: () => write("scene"), resize: () => {} });
const stubs: Record<string, unknown> = {
  U,
  DOMMatrix: Matrix,
  Path2D: class { constructor() { return recorder(); } },
  Hero: { inner: () => "<circle r='9'/>", svg: () => "<svg></svg>", fix: (x: object) => x },
  Bosses: { info: (id: string) => ({ name: "Boss " + id, color: "#a33" }), svg: (id: string) => `<svg data-boss="${id}"><g></g></svg>`, inner: (id: string) => `<g data-boss="${id}"></g>` },
  Worlds: { byId: Object.fromEntries(WORLDS.map(w => [w, { name: "The " + w, modes: ["light", "dark"], scene, secret: false }])), covered: false, cover: () => {}, canvas: () => document.createElement("canvas"), glow: () => {}, glint: () => {}, twinkle: () => {} },
  Sound: { tone: () => write("tone"), midi: (n: number) => n, stopMusic: () => {}, levelSong: () => {}, cue: (name: string) => (write(name), { stop: () => {} }), play: () => {} },
  Campaign: { biome: () => ({ ground: "#333", hill: "#444", path: "#555" }) },
  Settings: { get: () => true, on: () => {} },
};
for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
afterAll(() => vi.unstubAllGlobals());

const old = new Function(read("travel") + "\n;\n" + read("heist").replace(/\bTravel\./g, "Travel.") + "\nreturn { Travel, Heist };")() as { Travel: any; Heist: any };

/** Plays one scene to its end, returning what the page and the canvas looked like along the way. */
async function play(which: { Travel: any; Heist: any }, start: (w: typeof which, c: object) => Promise<unknown>) {
  vi.stubGlobal("Travel", which.Travel);          // the theft runs on the arrival scenes' player
  let seed = 777, now = 0, frames: ((t: number) => void)[] = [];
  const random = vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (fn: (t: number) => void) => frames.push(fn));
  document.body.innerHTML = '<div id="overlay"></div>';
  log = 0;
  const cleanups: (() => void)[] = [];
  const c = { skipped: false, wait: async () => {}, cleanup: (fn: () => void) => cleanups.push(fn), later: (fn: () => void) => fn() };
  let done = false, failed: unknown = null;
  const playing = start(which, c).then(() => { done = true; }, err => { failed = err; done = true; });
  const seen: string[] = [];
  const errors = vi.spyOn(console, "error").mockImplementation((...a) => { failed ??= a; });
  for (let i = 0; i < 400 && !done; i++) {
    now += 100;
    const due = frames;
    frames = [];
    due.forEach(fn => fn(now));
    await Promise.resolve();
    if (i % 8 === 0) seen.push(document.getElementById("overlay")!.innerHTML.length + ":" + log);
  }
  await playing;
  seen.push(document.getElementById("overlay")!.innerHTML + log);
  cleanups.forEach(fn => fn());          // a scene's own timers must not outlive the pretend page
  random.mockRestore();
  clock.mockRestore();
  errors.mockRestore();
  expect(failed).toBeNull();
  expect(done).toBe(true);
  return seen;
}

describe("arrival scenes", () => {
  it("knows the same worlds", () => {
    expect((Travel as any).WORLDS).toEqual(old.Travel.WORLDS);
    expect((Heist as any).WORLDS).toEqual(old.Heist.WORLDS);
  });

  for (const world of (Travel as any).WORLDS as string[]) {
    it(`arrives at ${world} the same`, { timeout: 60_000 }, async () => {
      const start = (w: { Travel: any }, c: object) => w.Travel.arrive(c, "paper", world, { name: "Pat" });
      const before = await play(old, start);
      expect(before.length).toBeGreaterThan(5);
      expect(await play({ Travel, Heist }, start)).toEqual(before);
    });
  }

  for (const secret of (Heist as any).WORLDS as string[]) {
    it(`steals the page for ${secret} the same`, { timeout: 60_000 }, async () => {
      const start = (w: { Heist: any }, c: object) => w.Heist.play(c, secret, "paper", { name: "Pat" });
      const before = await play(old, start);
      expect(before.length).toBeGreaterThan(5);
      expect(await play({ Travel, Heist }, start)).toEqual(before);
    });
  }
});
