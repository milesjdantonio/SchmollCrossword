import { beforeEach, describe, expect, it, vi } from "vitest";
import { calculateStreaks, type Scores } from "../game/score";
import { GIFT, read, settle, streaks, toCover, waiting, welcome } from "../game/freezes";

const day = (d: number) => "202612" + String(d).padStart(2, "0");
const played = (...days: number[]) => Object.fromEntries(days.map(d => [day(d) + "-easy", { points: 100 }])) as unknown as Scores;
const noon = (d: number) => new Date(2026, 11, d, 12);

describe("streak freezes", () => {
  const saved: Record<string, unknown> = {};
  let auto = true;
  const toasts: string[] = [];
  beforeEach(() => {
    for (const k of Object.keys(saved)) delete saved[k];
    auto = true;
    toasts.length = 0;
    vi.useFakeTimers();
    vi.stubGlobal("Settings", { get: () => auto });
    vi.stubGlobal("FX", { toast: (t: { title: string }) => toasts.push(t.title) });
    vi.stubGlobal("U", { view: () => "home", store: { get: (k: string, d: unknown) => saved[k] ?? d, set: (k: string, v: unknown) => { saved[k] = v; return true; } } });
  });

  it("cover a missed day and keep the streak without adding to it", () => {
    const scores = played(10, 11, 12);
    saved.freezes = { n: 1, days: [] };
    expect(calculateStreaks(scores, noon(14)).current).toBe(0);
    expect(settle(scores, noon(14))).toEqual({ used: 1, left: 0, streak: 3 });
    expect(read()).toEqual({ n: 0, days: [day(13)] });
    expect(settle(scores, noon(14))).toBeNull();
    const after = { ...scores, ...played(14) };
    expect(calculateStreaks(after, noon(14), read().days)).toEqual({ current: 4, best: 4 });
  });
  it("are kept when they can't cover the whole gap", () => {
    saved.freezes = { n: 2, days: [] };
    expect(settle(played(1, 2, 3, 4, 5), noon(9))).toBeNull();
    expect(read().n).toBe(2);
  });
  it("aren't spent on a streak shorter than the gap", () => {
    expect(toCover(played(10), { n: 7, days: [] }, noon(13))).toEqual([]);
    expect(toCover(played(9, 10), { n: 7, days: [] }, noon(13))).toEqual([day(11), day(12)]);
  });
  it("aren't needed when yesterday or today was played, or nothing ever was", () => {
    const f = { n: 3, days: [] };
    expect(toCover(played(11, 12), f, noon(13))).toEqual([]);
    expect(toCover(played(11, 12, 13), f, noon(13))).toEqual([]);
    expect(toCover({}, f, noon(13))).toEqual([]);
  });
  it("still work if today was played before anyone looked", () => {
    expect(toCover(played(10, 11, 13), { n: 1, days: [] }, noon(13))).toEqual([day(12)]);
  });
  it("wait out the minutes after midnight, when yesterday's daily can still be finished", () => {
    expect(toCover(played(10, 11), { n: 1, days: [] }, new Date(2026, 11, 13, 0, 5))).toEqual([]);
    expect(toCover(played(10, 11), { n: 1, days: [] }, new Date(2026, 11, 13, 0, 20))).toEqual([day(12)]);
  });
  it("carry on across days already covered, and over a new year", () => {
    expect(toCover(played(10, 11), { n: 1, days: [day(12)] }, noon(14))).toEqual([day(13)]);
    const scores = { "20261230-easy": { points: 1 }, "20261231-easy": { points: 1 } } as unknown as Scores;
    expect(toCover(scores, { n: 1, days: [] }, new Date(2027, 0, 2, 12))).toEqual(["20270101"]);
  });
  it("are given to everyone once, from their first solved daily", () => {
    expect(welcome({})).toBe(false);
    expect(streaks(played(12, 13), noon(13)).current).toBe(2);
    expect(read()).toEqual({ n: GIFT, days: [], gift: GIFT });
    streaks(played(12, 13), noon(13));
    expect(read().n).toBe(GIFT);
    vi.runAllTimers();
    expect(toasts).toEqual(["You Have 2 Streak Freezes"]);
  });
  it("are announced once, and only when nothing is in front", () => {
    document.body.innerHTML = '<div id="intro"></div>';
    streaks(played(10, 11, 12), noon(14));
    vi.advanceTimersByTime(5000);
    expect(toasts).toEqual([]);
    document.getElementById("intro")!.hidden = true;
    vi.runAllTimers();
    expect(toasts).toEqual(["Your 3-Day Streak Is Safe"]);
    document.body.innerHTML = "";
  });
  it("wait for a yes when they aren't used by themselves", () => {
    auto = false;
    saved.freezes = { n: 2, days: [], gift: GIFT };
    const scores = played(10, 11, 12);
    expect(streaks(scores, noon(14)).current).toBe(0);
    expect(waiting(scores, noon(14))).toEqual({ need: 1, streak: 3 });
    expect(settle(scores, noon(14))).toEqual({ used: 1, left: 1, streak: 3 });
    expect(read()).toEqual({ n: 1, days: [day(13)], gift: GIFT });
    expect(waiting(scores, noon(14))).toBeNull();
    expect(streaks(scores, noon(14)).current).toBe(3);
  });
  it("read a damaged save as none", () => {
    saved.freezes = { n: "lots", days: ["x", 3, day(1)] };
    expect(read()).toEqual({ n: 0, days: [day(1)] });
  });
});
