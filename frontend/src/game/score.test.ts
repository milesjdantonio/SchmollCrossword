// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as made from "./score";

const NAMES = ["SCORING", "squaresOf", "bandFor", "timeBonusFor", "timeBonusNow", "scoreBreakdown", "bossScoreBreakdown",
  "seedDay", "scoreKey", "todayIsDone", "weekKey", "dayKey", "GRACE_MINUTES", "dailyStanding", "calculateStreaks"] as const;
const source = readFileSync(resolve(__dirname, "../../../web/js/score.js"), "utf8");
const old = new Function(`${source}\nreturn { ${NAMES.join(", ")} };`)() as typeof made;

const puzzle = (size: number, difficulty: string) =>
  ({ size, difficulty, seed: 202611291, solution: Array.from({ length: size }, (_, r) => (r % 2 ? "." : "A") + "A".repeat(size - 1)) });

describe("the scoring rules", () => {
  it("offers everything the old script did", () => {
    for (const name of NAMES) expect(made[name], name).toBeDefined();
    expect(made.SCORING).toEqual(old.SCORING);
    expect(made.GRACE_MINUTES).toBe(old.GRACE_MINUTES);
  });

  it("gives the same points", () => {
    for (const size of [5, 6, 7, 9, 11]) {
      for (const difficulty of ["easy", "medium", "hard", "challenge", "boss", "weekly", "other"]) {
        const p = puzzle(size, difficulty);
        for (const seconds of [0, 59, 60, 117, 118, 600, 5000]) {
          expect(made.scoreBreakdown(p, seconds, 3, 2)).toEqual(old.scoreBreakdown(p, seconds, 3, 2));
          expect(made.timeBonusNow(size, seconds)).toEqual(old.timeBonusNow(size, seconds));
        }
        for (const stars of [0, 1, 3]) {
          expect(made.bossScoreBreakdown(p, stars, 4, 1, 2)).toEqual(old.bossScoreBreakdown(p, stars, 4, 1, 2));
        }
        expect(made.scoreKey(p)).toBe(old.scoreKey(p));
      }
    }
  });

  it("agrees about days, weeks and streaks", () => {
    const scores = {
      "20261031-easy": {}, "20261101-hard": {}, "20261102-easy": {}, "20261105-boss": {},
      "20261106-easy": {}, "20261107-easy": { surrendered: true }, "20261231-easy": {}, "20270101-easy": {},
    };
    for (let offset = 0; offset < 90; offset++) {
      for (const hour of [0, 12, 23]) {
        const now = new Date(2026, 9, 25 + offset, hour, 10);
        expect(made.dayKey(now)).toBe(old.dayKey(now));
        expect(made.weekKey(now)).toBe(old.weekKey(now));
        expect(made.todayIsDone(scores, now)).toBe(old.todayIsDone(scores, now));
        expect(made.calculateStreaks(scores, now)).toEqual(old.calculateStreaks(scores, now));
        for (const day of ["20261101", "20261102", "20261231"]) expect(made.dailyStanding(day, now)).toBe(old.dailyStanding(day, now));
      }
    }
  });
});
