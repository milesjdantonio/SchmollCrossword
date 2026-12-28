// @vitest-environment jsdom
// How finely moving art is drawn: Auto may lower it on a slow computer, but not for a picture looked at up close.
import { beforeAll, describe, expect, it, vi } from "vitest";

/* eslint-disable @typescript-eslint/no-explicit-any */
describe("the sharpness of moving art", () => {
  let U: any, Settings: any;
  beforeAll(async () => {
    (globalThis as any).matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("devicePixelRatio", 2);
    localStorage.setItem("schmoll.autoDetail", JSON.stringify({ level: 0, at: Date.now(), drops: 1 }));
    ({ U, Settings } = ((await import("@translated/core")) as any).startUtil());
    U.startDetail();
  });
  it("is lowered by Auto, except close up", () => {
    expect(U.dpr(1.25)).toBeCloseTo(0.94, 2);
    expect(U.dpr(2, true)).toBe(2);
  });
  it("is lowered close up too when the player chose it", () => {
    Settings.set("detailSharp", "low"); U.readDetail(Settings.all());
    expect(U.dpr(2, true)).toBe(1.5);
    Settings.set("detailSharp", null); Settings.set("performance", "speed"); U.readDetail(Settings.all());
    expect(U.dpr(2, true)).toBe(1.5);
  });
});
