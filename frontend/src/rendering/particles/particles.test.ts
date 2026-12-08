import { describe, expect, it } from "vitest";
import { compose, type Particle, type Quad } from "./compose";
import { wantsPixi } from "./switch";

const particle = (over: Partial<Particle>): Particle => ({
  x: 100, y: 100, vx: 300, vy: 0, age: 0.5, life: 1.4, delay: 0, size: 8, rot: 0, flip: 0, seed: 1,
  alpha: 1, fade: true, shrink: false, glow: false, shape: "rect", text: "", color: "#f00", back: "#800", light: "#f88", hot: "#fcc", tr: null,
  ...over,
});
const draw = (over: Partial<Particle>) => {
  const quads: Quad[] = [];
  compose(particle(over), q => quads.push(q));
  return quads;
};

describe("a particle on the GPU", () => {
  it("draws every shape the game makes", () => {
    for (const shape of ["rect", "pixel", "star", "spark", "petal", "flake", "leaf", "acorn", "bubble", "pop", "text", "circle"]) {
      const quads = draw({ shape, text: "★" });
      expect(quads.length, shape).toBeGreaterThan(0);
      for (const q of quads) expect([q.x, q.y, q.w, q.h, q.rot, q.alpha].every(Number.isFinite), shape).toBe(true);
    }
  });

  it("waits out its delay and disappears when faded", () => {
    expect(draw({ delay: 0.1 })).toHaveLength(0);
    expect(draw({ age: 1.4 })).toHaveLength(0);
  });

  it("shows confetti's darker back as it flips", () => {
    expect(draw({ flip: 0 })[0]!.tint).toBe("#f00");
    expect(draw({ flip: Math.PI })[0]!.tint).toBe("#800");
  });

  it("adds a glow behind glowing ones and a segment per step of a trail", () => {
    expect(draw({ shape: "circle", glow: true }).map(q => q.add)).toEqual([true, true]);
    expect(draw({ shape: "circle", tr: [0, 0, 10, 10, 20, 20, 30, 30] })).toHaveLength(4);
  });
});

describe("the switch", () => {
  const store = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
  };

  it("is off until asked for, and remembered", () => {
    const s = store();
    expect(wantsPixi("", s)).toBe(false);
    expect(wantsPixi("?pixi", s)).toBe(true);
    expect(wantsPixi("", s)).toBe(true);
    expect(wantsPixi("?pixi=off", s)).toBe(false);
  });
});
