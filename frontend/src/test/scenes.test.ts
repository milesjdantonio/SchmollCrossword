// The ported world backgrounds against the old scripts: run side by side on a canvas that writes down everything asked
// of it, with the same random numbers, every scene gives the same instructions frame after frame.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { scenes } from "@translated/art";

const read = (name: string) => readFileSync("../web/js/" + name + ".js", "utf8");

window.matchMedia = (() => ({ matches: false, addEventListener: () => {} })) as never;
const { U } = new Function(read("util") + "\nreturn { U };")() as { U: Record<string, any> };
vi.setSystemTime(new Date(2026, 0, 5, 10, 10));   // the library's clock shows the real time: a new minute mid-test would look like a difference
U.motion = () => "full";
vi.stubGlobal("U", U);

// ---- a canvas that writes down what it's asked ----
let log: number[] = [0, 0];            // [fingerprint, how many entries]
let made = 0;
function write(text: string) {
  let h = log[0]!;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  log = [h, log[1]! + 1];
}
const value = (v: unknown): string => (v && typeof v === "object" ? ((v as { tag?: string }).tag ?? JSON.stringify(v)) : String(v));
function recorder(tag: string): any {
  return new Proxy({ tag } as Record<string, any>, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        write(`${tag}.${key}(${args.map(value).join(",")})`);
        if (/^create|Pattern$/.test(key)) return recorder(`${tag}.${key}${made++}`);
        if (key === "measureText") return { width: String(args[0]).length * 7 };
        if (key === "getImageData") return { data: new Uint8ClampedArray(4) };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return undefined;
      };
    },
    set(target, key: string, v) {
      target[key] = v;
      write(`${tag}.${key}=${value(v)}`);
      return true;
    },
  });
}
const canvas = (w: number, h: number) => {
  const tag = `canvas${made++}`, g = recorder(tag);
  write(`${tag} ${w}x${h}`);
  return { tag, width: w, height: h, getContext: () => g };
};
const worlds = Object.fromEntries(["glow", "glint", "twinkle"].map(name => [name, (_g: unknown, ...args: unknown[]) => write(`${name}(${args.map(value).join(",")})`)]));
vi.stubGlobal("Worlds", { canvas, ...worlds });
vi.stubGlobal("Path2D", class { constructor() { return recorder(`path${made++}`); } });
afterAll(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
// these tests never wait for anything, so pause between them or the test runner goes unheard and gives up
afterEach(() => new Promise<void>(done => setTimeout(done, 20)));

// ---- the old scripts, all in one place as the page has them ----
const names = ["paper", "garden", "arcade", "overdrive", "snow", "squirrel", "ocean", "candy", "library", "volcano", "sky", "desert", "robot", "carnival", "rain"];
const globals = ["PaperScene", "GardenScene", "ArcadeScene", "OverdriveScene", "SnowScene", "SquirrelScene", "OceanScene", "CandyScene", "LibraryScene", "VolcanoScene", "SkyScene", "DesertScene", "RobotScene", "CarnivalScene", "RainScene"];
const source = [...names.map(n => read(`worlds/${n}-scene`)), read("worlds/secret-scenes-a"), read("worlds/secret-scenes-b")].join("\n;\n");
const old = new Function(`${source}\nreturn { ${globals.join(", ")}, SecretScenes };`)() as Record<string, any>;
const fresh = scenes as Record<string, any>;

type Make = (from: Record<string, any>, w: number, h: number, opts: object) => { draw(g: unknown, t: number, dt: number, inp: object): void; resize(w: number, h: number): void };
const extra = {
  SquirrelScene: () => [{ leafPath: (...a: unknown[]) => write("leaf" + a.slice(1).map(value)), drawSquirrel: (...a: unknown[]) => write("squirrel" + a.slice(1).map(value)) }],
  VolcanoScene: () => {
    let frame = 0;            // an eruption part of the way through
    return [{ crater: { x: 0, y: 0 }, eruption: () => (++frame > 20 && frame < 60 ? (frame - 20) / 6 : -1), done: () => write("done") }];
  },
} as Record<string, () => unknown[]>;
const all: [string, Make][] = [
  ...globals.filter(n => n !== "PaperScene").map((n): [string, Make] => [n, (from, w, h, opts) => from[n](w, h, opts, ...(extra[n]?.() ?? []))]),
  ["PaperScene", (from, w, h, opts) => from.PaperScene.page(w, h, opts)],
  ...["hollow", "atlantis", "dunes", "cave"].map((n): [string, Make] => [n, (from, w, h, opts) => from.SecretScenes[n](w, h, opts)]),
];

/** Builds a scene, draws 90 frames over about half a minute, resizes it and draws on: a fingerprint after each step. */
function run(make: Make, from: Record<string, any>, opts: object) {
  let seed = 12345;
  const random = vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  // (and the same clock: a scene may time a flashing light by it)
  let now = 0;
  const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
  log = [0, 0];
  made = 0;
  const marks: number[][] = [];
  const scene = make(from, 1440, 900, opts);
  scene.resize?.(1440, 900);
  const g = recorder("screen");
  for (let i = 0; i < 90; i++) {
    if (i === 60) scene.resize(390, 760);
    now = i * 350;
    scene.draw(g, i * 0.35, 0.35, { px: Math.sin(i / 9), py: Math.cos(i / 11), bare: i > 40 && i < 50, stage: i % 40 < 20 ? 0 : 300, W: 1440, H: 900, scroll: 0 });
    marks.push([...log]);
  }
  random.mockRestore();
  clock.mockRestore();
  return marks;
}

describe("world backgrounds", () => {
  it("covers every scene", () => {
    expect(all.length).toBe(19);
    expect(Object.keys(fresh).sort()).toEqual([...globals, "SecretScenes"].sort());
  });

  for (const [name, make] of all) {
    it(`${name} draws the same, light, dark and small`, { timeout: 60_000 }, () => {
      for (const opts of [{ theme: "light" }, { theme: "dark" }, { theme: "dark", preview: true }]) {
        const before = run(make, old, opts);
        expect(before.at(-1)![1], "it drew something").toBeGreaterThan(300);
        expect(run(make, fresh, opts), JSON.stringify(opts)).toEqual(before);
      }
    });
  }
});
