// The arithmetic behind the cutscenes played by the graphics chip (stage.ts itself needs a real browser).
import { describe, expect, it } from "vitest";
import { boxOf, invert, meet, mul, ONE, parse, scaleOf } from "./matrix";
import { pack } from "./pack";

const near = (a: readonly number[], b: readonly number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

describe("matrices", () => {
  it("reads what the scenes write", () => {
    near(parse("translate(10 20) scale(2)"), [2, 0, 0, 2, 10, 20]);
    near(parse("translate(5,6)rotate(90)"), [0, 1, -1, 0, 5, 6]);
    near(parse("rotate(90 10 0)"), [0, 1, -1, 0, 10, -10]);
    near(parse("translateY(-3.50px)"), [1, 0, 0, 1, 0, -3.5]);
    near(parse("scale(-1 0.5)"), [-1, 0, 0, 0.5, 0, 0]);
    near(parse("scaleY(0.08)"), [1, 0, 0, 0.08, 0, 0]);
    expect(parse("")).toBe(ONE);
  });
  it("undoes itself, and has no answer for something squashed flat", () => {
    const m = parse("translate(30 -8) rotate(33) scale(1.5 .7) skewX(12)");
    near(mul(m, invert(m)!), ONE);
    expect(invert(parse("scale(1 0)"))).toBeNull();
  });
  it("knows how large it draws, and where", () => {
    expect(scaleOf(parse("rotate(40) scale(3 .5)"))).toBeCloseTo(3);
    expect(boxOf(parse("rotate(90)"), { x0: 0, y0: 0, x1: 10, y1: 4 }).y1).toBeCloseTo(10);
    expect(meet({ x0: 0, y0: 0, x1: 5, y1: 5 }, { x0: 6, y0: 0, x1: 9, y1: 5 })).toBeNull();
  });
});

describe("packing", () => {
  it("overlaps nothing, stays on the page and places everything", () => {
    let seed = 5;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const items = Array.from({ length: 150 }, () => ({ w: 1 + Math.floor(r() * 1002), h: 1 + Math.floor(r() * 1002) }));
    const { spots, pages } = pack(items, 2048);
    items.forEach((a, i) => {
      const p = spots[i]!;
      expect(p.x + a.w).toBeLessThanOrEqual(pages[p.page]!.w);
      expect(p.y + a.h).toBeLessThanOrEqual(2048);
      for (let j = 0; j < i; j++) {
        const q = spots[j]!, b = items[j]!;
        if (q.page === p.page) expect(p.x + a.w <= q.x || q.x + b.w <= p.x || p.y + a.h <= q.y || q.y + b.h <= p.y).toBe(true);
      }
    });
  });
});
