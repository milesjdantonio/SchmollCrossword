// The ported journey scene and map list against the old scripts: every world's scene is built the same, and the map is
// asked for and handed on the same way.
import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it, vi } from "vitest";
import { AtlasMap, startJourney } from "@translated/art";

const read = (name: string) => readFileSync("../web/js/" + name + ".js", "utf8");
const old = <T>(name: string, global: string) => new Function(read(name) + "\nreturn " + global + ";")() as T;

interface Map_ {
  W: number;
  H: number;
  SPOT: Record<string, number[]>;
  texture(regions: { world: string }[]): unknown;
  ready(): boolean;
  onReady(fn: () => void): void;
}

window.matchMedia = (() => ({ matches: false, addEventListener: () => {} })) as never;
const { U, Bus } = new Function(read("util") + "\nreturn { U, Bus };")() as {
  U: Record<string, unknown>;
  Bus: { emit(name: string, info?: unknown): void };
};
U.motion = () => "still";
const puzzle = (world: string) => ({ mode: "campaign", world });
const WORLDS = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "overdrive", "library", "robot", "volcano", "space", "rift"];
for (const [name, value] of Object.entries({
  U,
  Bus,
  Campaign: {
    biome: (id: string) => ({ ground: "#" + id.length + "00", hill: "#0a0", path: "#00a" }),
    prop: (id: string, r: () => number) => `<circle r="${r().toFixed(3)}" data-w="${id}"/>`,
    hero: () => ({ body: 1 }),
    isBossLevel: () => false,
  },
  Bosses: { info: (id: string) => ({ name: id }), svg: (id: string) => `<svg data-boss="${id}"></svg>` },
  Hero: { svg: () => '<svg data-hero=""></svg>' },
  Game: { state: { puzzle: null } },
  Worlds: { byId: Object.fromEntries(WORLDS.map(w => [w, {}])) },
  Settings: { on: () => {} },
})) vi.stubGlobal(name, value);
HTMLCanvasElement.prototype.getContext = (() => null) as never;
afterAll(() => vi.unstubAllGlobals());

describe("journey scene", () => {
  it("builds every world's scene: sky, the land on canvases, the road, the hero's band, the shadow", () => {
    const el = document.createElement("section");
    el.id = "game-view";
    document.body.replaceChildren(el);
    startJourney();
    for (const world of WORLDS) {
      Bus.emit("puzzle", { puzzle: puzzle(world) });
      const jr = el.querySelector(".jr")!;
      expect(jr.children.length, world).toBeGreaterThan(3);
      expect(jr.querySelectorAll("canvas.jr-cv").length, world).toBe(4);       // far, middle, near and front land
      expect(jr.querySelectorAll(".jr-road").length, world).toBeGreaterThan(0);
      expect(jr.querySelector(".jr-hero"), world).not.toBeNull();
      expect(jr.querySelector(".jr-goal"), world).not.toBeNull();
      expect(jr.querySelectorAll(".jr-prop").length, world).toBe(0);           // scenery is drawn on the canvases, not as elements
    }
  }, 30000);
});

describe("atlas map list", () => {
  it("has the same places and size", () => {
    const was = old<Map_>("atlas-map", "AtlasMap");
    const now = AtlasMap as Map_;
    expect([now.W, now.H, now.SPOT]).toEqual([was.W, was.H, was.SPOT]);
  });

  it("paints in the page where there is no worker, the same way", () => {
    const run = (map: Map_) => {
      const asked: unknown[] = [];
      vi.stubGlobal("Worker", undefined);
      vi.stubGlobal("AtlasPaint", { paint: (job: unknown) => (asked.push(job), "picture " + asked.length) });
      let told = 0;
      const got = [map.ready(), map.texture([{ world: "paper" }]), map.ready()];
      map.onReady(() => told++);
      got.push(map.texture([{ world: "paper" }]), map.texture([{ world: "paper" }, { world: "garden" }]));
      return { asked, got, told };
    };
    expect(run(AtlasMap as Map_)).toEqual(run(old<Map_>("atlas-map", "AtlasMap")));
  });
});
