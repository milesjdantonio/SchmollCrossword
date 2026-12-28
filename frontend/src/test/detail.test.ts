import { describe, expect, it } from "vitest";
import { frameJudge, guess, resolve, startAt } from "../core/detail";

const DAY = 86400000;
/** `seconds` of frames `gap` ms apart; the second at which it was called too slow, or -1 */
function play(judge: ReturnType<typeof frameJudge>, gap: number, seconds: number, from = 10000, half = false): number {
  for (let t = from; t < from + seconds * 1000; t += gap) if (judge.frame(gap, t, half)) return (t - from) / 1000;
  return -1;
}

describe("the detail to draw at", () => {
  it("follows the mode until a row is changed", () => {
    expect(resolve({ performance: "visuals" }, 0)).toEqual({ background: 2, effects: 2, sharp: 2, glow: true, decor: true, fps: 120 });
    expect(resolve({ performance: "speed" }, 2)).toEqual({ background: 0, effects: 0, sharp: 0, glow: false, decor: false, fps: 60 });
    expect(resolve({ performance: "auto" }, 1)).toEqual({ background: 1, effects: 1, sharp: 1, glow: false, decor: false, fps: 60 });
    expect(resolve({ performance: "speed", detailEffects: "high", detailGlow: true }, 2)).toMatchObject({ effects: 2, glow: true, background: 0, fps: 60 });
  });
  it("is full when nothing is saved", () => expect(resolve({}, 0).effects).toBe(2));
});

describe("Auto", () => {
  it("guesses low only when the browser says so", () => {
    expect([guess(undefined, undefined), guess(4, undefined), guess(16, 8), guess(4, 8), guess(2, 4)]).toEqual([2, 2, 2, 1, 0]);
  });
  it("leaves a computer that keeps 60, or 70 on a 120 Hz screen, alone", () => {
    expect(play(frameJudge(0), 1000 / 60, 60)).toBe(-1);
    expect(play(frameJudge(0), 1000 / 70, 60)).toBe(-1);
  });
  it("goes down after about six slow seconds, or when it only keeps up at 30", () => {
    const slow = play(frameJudge(0), 1000 / 40, 60);
    expect(slow).toBeGreaterThan(5);
    expect(slow).toBeLessThan(7);
    expect(play(frameJudge(0), 1000 / 60, 60, 10000, true)).toBeGreaterThan(5);
  });
  it("ignores loading, one slow moment and a hidden tab", () => {
    const judge = frameJudge(0);
    expect(play(judge, 25, 7, 0)).toBe(-1);
    expect(play(judge, 25, 3, 10000)).toBe(-1);
    expect(play(judge, 16, 30, 13000)).toBe(-1);
    expect(judge.frame(5000, 60000, false)).toBe(false);
  });
  it("judges a fight whole: a slow burst that recovers doesn't count when it's left", () => {
    const judge = frameJudge(0);
    for (let t = 10000; t < 20000; t += 25) judge.frame(25, t, false);
    expect(judge.slow()).toBe(true);
    for (let t = 20000; t < 60000; t += 10) judge.frame(10, t, false);
    expect(judge.slow()).toBe(false);
    judge.rest(60000);
    expect(judge.slow()).toBe(false);
  });
  it("tries a level higher the next day, and waits longer each time it fails", () => {
    expect(startAt(null, 2, 5)).toEqual({ level: 2, at: 5, drops: 0 });
    expect(startAt({ level: 1, at: 0, drops: 1 }, 2, 0.9 * DAY).level).toBe(1);
    expect(startAt({ level: 1, at: 0, drops: 1 }, 2, 1.1 * DAY).level).toBe(2);
    expect(startAt({ level: 1, at: 0, drops: 2 }, 2, 1.1 * DAY).level).toBe(1);
    expect(startAt({ level: 1, at: 0, drops: 1 }, 1, 99 * DAY).level).toBe(1);
  });
});
