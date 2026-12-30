// Every typing trail has a scene of its own, with all its pictures; each can be drawn from start to end in every
// situation without asking the canvas for something impossible, and leaves it as it found it.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

const read = (p: string) => readFileSync(resolve(__dirname, "..", p), "utf8");

/** a canvas that only checks what it's asked to draw */
function paper() {
  const state = { depth: 0, calls: 0, wrong: "" };
  const radii: Record<string, number[]> = { arc: [2], ellipse: [2, 3] };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (o, k: string) => k in o ? o[k] : (...args: unknown[]) => {
      state.calls++;
      if (k === "save") state.depth++;
      if (k === "restore") state.depth--;
      args.forEach((a, i) => { if (typeof a === "number" && !Number.isFinite(a)) state.wrong = `${k} argument ${i} is ${a}`; });
      for (const i of radii[k] ?? []) if ((args[i] as number) < 0) state.wrong = `${k} radius ${args[i]}`;
      return k === "measureText" ? { width: 10 } : undefined;
    },
    set: (o, k: string, v) => { if (typeof v === "number" && !Number.isFinite(v)) state.wrong = `${k} = ${v}`; o[k] = v; return true; }
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, state };
}

describe("typing trails", () => {
  let SCENES: typeof import("../rewards/trail-scenes").SCENES, Trail: typeof import("../rewards/trail-stage").Trail, trailStage: typeof import("../rewards/trail-stage").trailStage, MODELS: Record<string, unknown>;
  let calm = false, motion = "full";
  const bursts: { size: number[]; x: number; y: number }[] = [], added: { update(dt: number): boolean; draw(c: unknown): void }[] = [];
  beforeAll(async () => {
    vi.stubGlobal("Path2D", class {});
    vi.stubGlobal("Image", class { decode() { return Promise.reject(new Error("no pictures here")); } });
    vi.stubGlobal("FX", { W: 1200, H: 800, art: { halo: () => ({}) }, burst: (o: never) => bursts.push(o), add: (o: never) => added.push(o) });
    vi.stubGlobal("U", { motion: () => motion, calm: () => calm });
    HTMLCanvasElement.prototype.getContext = (() => paper().ctx) as never;
    ({ SCENES } = await import("../rewards/trail-scenes"));
    ({ Trail, trailStage } = await import("../rewards/trail-stage"));
    ({ MODELS } = await import("../rewards/models") as unknown as { MODELS: Record<string, unknown> });
  });

  it("gives every trail in the Collection a scene", () => {
    const own = /const TRAIL_ROWS = \[([\s\S]*?)\n {4}\];/.exec(read("core/collection.ts"))![1]!, rest = /TRAILS = \[([\s\S]*?)\n {4}\];/.exec(read("art/cosmetics.ts"))![1]!, acts = /TRAIL_ACTS = \[([\s\S]*?)\n {4}\];/.exec(read("art/cosmetics.ts"))![1]!;
    const names = [own, rest, acts].flatMap(s => [...s.matchAll(/^ {8}\["([^"]+)", "\w"/gm)].map(m => m[1]!));
    for (const n of names) expect(SCENES[n], n).toBeDefined();
    expect(names.length).toBeGreaterThan(20);
    expect(Object.keys(SCENES).length).toBe(62);
  });
  it("has every picture its scenes use", () => {
    const painted = JSON.parse(/const PAINTED = new Set\((\[[^\]]*\])\)/.exec(read("rewards/pictures.ts"))![1]!) as string[], glyphs = read("art/glyphs.ts");
    for (const [name, s] of Object.entries(SCENES)) for (const full of s.needs ?? []) {
      const n = full.replace("icon:", "");
      expect((full === n && painted.includes(n)) || n in MODELS || new RegExp(`\\b${n}: `).test(glyphs), `${name}: ${full}`).toBe(true);
    }
    const used = [...(read("rewards/trail-scenes.ts") + read("rewards/trail-grand.ts")).matchAll(/t\.pic\(c, "([^"]+)"/g)].map(m => m[1]!), asked = Object.values(SCENES).flatMap(s => s.needs ?? []);
    for (const n of used) expect(asked, n).toContain(n);
    for (const n of painted) expect(existsSync(resolve(__dirname, `../../../web/img/fx/stage/${n}.webp`)), n).toBe(true);
  });
  it.each([["across", false, [-1, 0], false], ["down", true, [0, -1], false], ["alone, with less flashing", false, null, true]] as const)("draws each one from start to end: %s", (_, down, from, quiet) => {
    calm = quiet;
    const wrong: string[] = [];
    for (const [name, s] of Object.entries(SCENES)) {
      const t = new Trail(300, 300, 60, "K", down, from ? [from[0], from[1]] : null), { ctx, state } = paper();
      bursts.length = 0;
      s.play(t);
      expect(t.end, name).toBeGreaterThan(0.4);
      expect(t.end, name).toBeLessThan(1.7);
      do t.render(ctx); while (t.tick(1 / 120));
      if (state.wrong) wrong.push(`${name}: ${state.wrong}`);
      expect(state.depth, name).toBe(0);
      expect(state.calls, name).toBeGreaterThan(20);
      for (const b of bursts) expect(Number.isFinite(b.x + b.y + b.size[0]!), name).toBe(true);
    }
    expect(wrong).toEqual([]);
    calm = false;
  });
  it("carries on from the last square, and hands its traveller over", () => {
    const board = document.createElement("div"), cells = [0, 1].map(i => { const e = document.createElement("div"); e.className = "cell in-word"; e.getBoundingClientRect = () => ({ left: i * 50, top: 100, width: 50, height: 50 }) as DOMRect; board.append(e); return e; });
    const { ctx } = paper(), item = { name: "Winners" };
    added.length = 0;
    trailStage.play(item, cells[0]!, "A");
    for (let i = 0; i < 24; i++) { added[0]!.update(1 / 60); added[0]!.draw(ctx); }
    const first = paper(); added[0]!.draw(first.ctx);
    trailStage.play(item, cells[1]!, "B");
    const after = paper(); added[0]!.draw(after.ctx);
    expect(added.length).toBe(2);
    expect(after.state.calls).toBeLessThan(first.state.calls);
  });
  it("plays nothing when motion is off", () => {
    motion = "still"; added.length = 0;
    expect(trailStage.show({ name: "Winners" }, 10, 10, 40)).toBe(true);
    expect(added.length).toBe(0);
    motion = "full";
  });
});
