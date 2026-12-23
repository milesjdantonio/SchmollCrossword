// @vitest-environment jsdom
// Typing fast on a touch screen leaves the extra effects out (U.keyed, U.rushing), and only then.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* eslint-disable @typescript-eslint/no-explicit-any */
let U: any, now = 0;
async function load(touch: boolean) {
  vi.resetModules();
  (globalThis as any).matchMedia = (q: string) => ({ matches: touch && q.includes("coarse"), addEventListener() {}, removeEventListener() {} });
  U = ((await import("@translated/core")) as any).startUtil().U;
}
const keys = (n: number, gap: number) => { for (let i = 0; i < n; i++) { now += gap; U.keyed(); } };

describe("typing fast", () => {
  beforeEach(() => { now = 10000; vi.spyOn(performance, "now").mockImplementation(() => now); });
  afterEach(() => { vi.restoreAllMocks(); });
  it("starts with the fourth quick key and ends when the player slows down", async () => {
    await load(true);
    keys(3, 150); expect(U.rushing()).toBe(false);
    keys(1, 150); expect(U.rushing()).toBe(true);
    now += 700; expect(U.rushing()).toBe(false);
    keys(1, 10); expect(U.rushing()).toBe(false);
  });
  it("never starts at an easy pace", async () => { await load(true); keys(20, 450); expect(U.rushing()).toBe(false); });
  it("never starts with a mouse", async () => { await load(false); keys(20, 100); expect(U.rushing()).toBe(false); });
});
