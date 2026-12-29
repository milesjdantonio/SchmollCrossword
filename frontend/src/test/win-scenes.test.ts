// Every win effect has a scene of its own, with all its pictures, and it ends before anyone has to wait long.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

const read = (p: string) => readFileSync(resolve(__dirname, "..", p), "utf8");
const source = read("core/collection.ts") + read("art/cosmetics.ts");
const calls: string[] = [];

describe("win effects", () => {
  let SCENES: typeof import("../rewards/win-scenes").SCENES, Stage: typeof import("../rewards/win-stage").Stage, MODELS: Record<string, unknown>;
  beforeAll(async () => {
    vi.stubGlobal("FX", { W: 1200, H: 800, art: { halo: () => null, fade: (c: string) => c }, burst: () => calls.push("burst"), ring: () => calls.push("ring"), shake: () => {}, flash: () => {}, add: () => {} });
    vi.stubGlobal("U", { motion: () => "full", calm: () => false });
    vi.stubGlobal("DOMRect", class { constructor(readonly left: number, readonly top: number, readonly width: number, readonly height: number) {} });
    ({ SCENES } = await import("../rewards/win-scenes"));
    ({ Stage } = await import("../rewards/win-stage"));
    ({ MODELS } = await import("../rewards/models") as unknown as { MODELS: Record<string, unknown> });
  });

  it("gives every effect in the Collection a scene", () => {
    const rows = /const EFFECT_ROWS = \[([\s\S]*?)\n {4}\];/.exec(source)![1]!, names = [...rows.matchAll(/^ {8}\["([^"]+)", "\w"/gm)].map(m => m[1]!);
    expect(names.length).toBeGreaterThan(10);
    for (const n of names) expect(SCENES[n], n).toBeDefined();
    expect(Object.keys(SCENES).length).toBe(62);
  });
  it("has every picture its scenes use", () => {
    const painted = JSON.parse(/const PAINTED = new Set\((\[[^\]]*\])\)/.exec(read("rewards/win-stage.ts"))![1]!) as string[];
    for (const n of painted) expect(existsSync(resolve(__dirname, `../../../web/img/fx/stage/${n}.webp`)), n).toBe(true);
    const glyphs = read("art/glyphs.ts");
    for (const [name, s] of Object.entries(SCENES)) for (const n of s.needs ?? []) expect(painted.includes(n) || n in MODELS || new RegExp(`\\b${n}: `).test(glyphs), `${name}: ${n}`).toBe(true);
  });
  it("plays each one through, between two and five and a half seconds", () => {
    for (const [name, s] of Object.entries(SCENES)) {
      const stage = new Stage(), length = s.play(stage);
      expect(length, name).toBeGreaterThan(2);
      expect(length, name).toBeLessThan(5.5);
      stage.end = length;
      calls.length = 0;
      while (stage.tick(1 / 30)) { /* on to the next frame */ }
      expect(calls.length, name).toBeGreaterThan(0);
    }
  });
  it("stops at once when it's told to", () => {
    const stage = new Stage();
    stage.end = 0;
    expect(stage.tick(1 / 60)).toBe(false);
  });
});
