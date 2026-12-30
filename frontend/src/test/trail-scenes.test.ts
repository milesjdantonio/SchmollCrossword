// Every typing trail has a scene of its own, with all its pictures. Each runs along the word as one thing, can be drawn
// from start to end in every situation without asking the canvas for something impossible, and leaves it as it found it.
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
  let SCENES: typeof import("../rewards/trail-scenes").SCENES, Strand: typeof import("../rewards/trail-stage").Strand, trailStage: typeof import("../rewards/trail-stage").trailStage, MODELS: Record<string, unknown>;
  let calm = false, rushing = false, motion = "full";
  const bursts: { size: number[]; x: number; y: number }[] = [], added: { update(dt: number): boolean; draw(c: unknown): void }[] = [], tasks = new Set<(now: number) => void>();
  beforeAll(async () => {
    vi.stubGlobal("Path2D", class {});
    vi.stubGlobal("Image", class { decode() { return Promise.reject(new Error("no pictures here")); } });
    vi.stubGlobal("FX", { W: 1200, H: 800, art: { halo: () => ({}) }, burst: (o: never) => bursts.push(o), add: (o: never) => added.push(o) });
    vi.stubGlobal("U", { motion: () => motion, calm: () => calm, rushing: () => rushing, TOP: 120, frames: { add: (f: (now: number) => void) => { tasks.add(f); return () => tasks.delete(f); } } });
    HTMLCanvasElement.prototype.getContext = (() => paper().ctx) as never;
    ({ SCENES } = await import("../rewards/trail-scenes"));
    ({ Strand, trailStage } = await import("../rewards/trail-stage"));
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
    const used = [...(read("rewards/trail-scenes.ts") + read("rewards/trail-grand.ts")).matchAll(/s\.pic\(c, "([^"]+)"/g)].map(m => m[1]!), asked = Object.values(SCENES).flatMap(s => s.needs ?? []);
    for (const n of used) expect(asked, n).toContain(n);
    for (const n of painted) for (const dir of ["", "s/"]) expect(existsSync(resolve(__dirname, `../../../web/img/fx/stage/${dir}${n}.webp`)), dir + n).toBe(true);
  });
  /** types a word of `n` letters, one every `pace` seconds, and draws every frame until the trail has gone */
  const run = (s: import("../rewards/trail-stage").Strand, at: number[], pace: number, ctx: CanvasRenderingContext2D) => {
    let t = 0, i = 0;
    do { while (i < at.length && t >= i * pace) { if (at[i]) s.grow(at[i]!, "BCDEFGHI"[i]!); i++; } s.render(ctx); t += 1 / 30; } while (s.tick(1 / 30) && t < 20);
    return t;
  };
  it.each([
    ["across", false, [0, 1, 2, 3, 4], 0.23], ["down", true, [0, 1, 2, 3, 4], 0.23], ["a single letter", false, [0], 0.23], ["over squares filled in before", false, [0, 3, 8], 0.4], ["typed very fast", true, [0, 1, 2, 3, 4], 0.06], ["with less flashing", false, [0, 1, 2], 0.3]
  ] as const)("draws each one from start to end: %s", (how, down, at, pace) => {
    calm = how === "with less flashing"; rushing = how === "typed very fast";
    const wrong: string[] = [];
    for (const [name, scene] of Object.entries(SCENES)) {
      const { ctx, state } = paper(); bursts.length = 0;
      const s = new Strand(scene, 300, 300, 60, "K", down), took = run(s, [...at], pace, ctx);
      if (state.wrong) wrong.push(`${name}: ${state.wrong}`);
      expect(state.depth, name).toBe(0);
      expect(state.calls, name).toBeGreaterThan(20);
      expect(took, name).toBeLessThan(at.length * pace + 3.2);
      for (const b of bursts) expect(Number.isFinite(b.x + b.y + b.size[0]!), name).toBe(true);
      if (rushing) expect(bursts.length, name).toBe(0);
    }
    expect(wrong).toEqual([]);
    calm = rushing = false;
  }, 30000);
  it("keeps the whole word joined: something is drawn beside every letter, and between every two", () => {
    for (const [name, scene] of Object.entries(SCENES)) {
      const seen = new Set<number>(), { ctx } = paper(), s = new Strand(scene, 0, 0, 1, "K", false);
      s.grow(4, "E"); for (let i = 0; i < 80; i++) s.tick(1 / 60);
      // (where each thing is drawn, in squares along the word)
      const stack: number[][] = []; let m = [1, 0, 0, 1, 0, 0];
      const by = (n: number[]) => { m = [m[0]! * n[0]! + m[2]! * n[1]!, m[1]! * n[0]! + m[3]! * n[1]!, m[0]! * n[2]! + m[2]! * n[3]!, m[1]! * n[2]! + m[3]! * n[3]!, m[0]! * n[4]! + m[2]! * n[5]! + m[4]!, m[1]! * n[4]! + m[3]! * n[5]! + m[5]!]; };
      const mark = (x: number, y: number) => { const u = m[0]! * x + m[2]! * y + m[4]!; if (Number.isFinite(u)) seen.add(Math.round(u * 4)); };
      const own: Record<string, (...a: number[]) => void> = { save: () => { stack.push([...m]); }, restore: () => { m = stack.pop()!; }, translate: (x, y) => by([1, 0, 0, 1, x!, y!]), scale: (x, y) => by([x!, 0, 0, y!, 0, 0]), rotate: a => by([Math.cos(a!), Math.sin(a!), -Math.sin(a!), Math.cos(a!), 0, 0]), moveTo: mark as never, lineTo: mark as never, arc: (x, y, r) => { mark(x!, y!); mark(x! - r!, y!); mark(x! + r!, y!); }, ellipse: mark as never, bezierCurveTo: (_a, _b, _c, _d, x, y) => mark(x!, y!), quadraticCurveTo: (_a, _b, x, y) => mark(x!, y!), fillRect: mark as never, drawImage: ((_img: unknown, x: number, y: number, w: number, h: number) => mark(x + w / 2, y + h / 2)) as never };
      s.render(new Proxy(ctx as unknown as Record<string, unknown>, { get: (o, k: string) => own[k] ?? o[k], set: (o, k: string, v) => { o[k] = v; return true; } }) as never);
      for (let q = 0; q <= 16; q++) expect([q - 1, q, q + 1].some(k => seen.has(k)), `${name}: nothing ${q / 4} squares along`).toBe(true);
    }
  });

  describe("on a board", () => {
    // 5 x 5, with a black square in the middle of the second row
    const make = () => {
      const board = document.createElement("div");
      for (let i = 0; i < 25; i++) { const e = document.createElement("div"), c = i % 5, r = Math.floor(i / 5); e.className = i === 7 ? "cell block" : "cell"; e.style.setProperty("--c", `${c + 1}`); e.style.setProperty("--r", `${r + 1}`); e.getBoundingClientRect = () => ({ left: c * 50, top: r * 50, width: 50, height: 50 }) as DOMRect; e.getClientRects = () => [{}] as never; board.append(e); }
      return (c: number, r: number) => board.children[r * 5 + c] as HTMLElement;
    }, item = { name: "Rainbow" }, frames = (n: number) => { const { ctx } = paper(); for (let i = 0; i < n; i++) for (const a of [...added]) { if (!a.update(1 / 60)) added.splice(added.indexOf(a), 1); else a.draw(ctx); } };
    it("is one trail for a word, whichever way it goes, and a new one for the next", () => {
      const cell = make(); added.length = 0;
      for (const c of [0, 1, 2, 4]) { trailStage.play(item, cell(c, 0), "A"); frames(10); }
      expect(added.length).toBe(1);
      trailStage.play(item, cell(4, 1), "A"); frames(2);              // it turned a corner: a new word
      expect(added.length).toBe(2);
      for (const r of [2, 3, 4]) { trailStage.play(item, cell(4, r), "A"); frames(10); }
      expect(added.length).toBe(2);
      frames(60); expect(added.length).toBe(1);                        // (the first has drawn back)
      frames(200); expect(added.length).toBe(0);
    });
    it("goes on after a letter is put right", () => {
      const cell = make(); added.length = 0;
      for (const [c, l] of [[0, "A"], [1, "B"], [2, "X"], [2, "C"], [3, "D"]] as const) { trailStage.play(item, cell(c, 0), l); frames(10); }
      expect(added.length).toBe(1);
    });
    it("doesn't cross a black square, or go backwards", () => {
      const cell = make(); added.length = 0;
      trailStage.play(item, cell(1, 1), "A"); trailStage.play(item, cell(3, 1), "A"); expect(added.length).toBe(2);
      trailStage.play(item, cell(2, 3), "A"); trailStage.play(item, cell(1, 3), "A"); expect(added.length).toBe(4);
      trailStage.done(); frames(60); expect(added.length).toBe(0);
    });
  });
  it("draws a path through the same points while it grows and draws back", () => {
    for (const few of [false, true]) {
      rushing = few; const s = new Strand(SCENES.Hearts!, 0, 0, 1, "K", false), lane = (u: number): [number, number] => [u, Math.sin(u * 40)];
      s.head = 2.31; const one = s.path(lane).slice(1, -1).map(p => p[0]); s.head = 2.47; const two = s.path(lane).map(p => p[0]);
      for (const u of one) expect(two).toContain(u);
      s.tail = 0.13; for (const u of s.path(lane).slice(1, -1).map(p => p[0])) expect(two).toContain(u);
      expect(two.some(u => Math.abs(u - 1) < 1e-9)).toBe(true);          // (and through the middle of every square)
    }
    rushing = false;
  });
  it("plays nothing when motion is off", () => {
    motion = "still"; added.length = 0;
    const host = document.createElement("div");
    expect(trailStage.show({ name: "Winners" }, host, 0.5, 0.5, 0.3)).toBe(true);
    expect(added.length + tasks.size + host.children.length).toBe(0);
    motion = "full";
  });
  describe("shown in the Collection", () => {
    const tile = () => { const e = document.createElement("div"); e.getBoundingClientRect = () => ({ width: 200, height: 160 }) as DOMRect; document.body.append(e); return e; };
    const later = (seconds: number) => { let now = performance.now(); for (let i = 0; i < seconds * 60; i++) { now += 1000 / 60; for (const f of [...tasks]) f(now); } };
    it("is drawn inside its own tile, one at a time, and clears up after itself", () => {
      const a = tile(), b = tile(), over = vi.fn(); added.length = 0;
      trailStage.show({ name: "Winners" }, a, 0.46, 0.58, 0.26, over); later(0.5);
      expect(a.children.length).toBe(1); expect(added.length).toBe(0);
      trailStage.show({ name: "Rainbow" }, b, 0.46, 0.58, 0.26, over); later(0.5);
      expect(over).toHaveBeenCalledTimes(1); expect(a.children.length).toBe(0); expect(b.children.length).toBe(1); expect(tasks.size).toBe(1);
      trailStage.hide();
      expect(over).toHaveBeenCalledTimes(2); expect(b.children.length + tasks.size).toBe(0);
      trailStage.show({ name: "Rainbow" }, b, 0.46, 0.58, 0.26, over); later(8);
      expect(over).toHaveBeenCalledTimes(3); expect(b.children.length + tasks.size).toBe(0);
    });
    it("stops when its tile is taken away", () => {
      const a = tile(), over = vi.fn(); trailStage.show({ name: "Winners" }, a, 0.46, 0.58, 0.26, over); later(0.2);
      a.remove(); later(0.1);
      expect(over).toHaveBeenCalledTimes(1); expect(tasks.size).toBe(0);
    });
  });
});
