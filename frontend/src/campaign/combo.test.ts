import { describe, expect, it } from "vitest";
import { comboDelay, comboGap, delayedMove } from "./combo";

describe("the combo window", () => {
    it("is 15 s on a 5x5 and grows with the board", () => {
        expect(comboGap(5)).toBe(15000);
        expect(comboGap(7)).toBe(21000);
        expect(comboGap(9)).toBe(27000);
    });
    it("never shrinks below 15 s and stops growing past 9x9", () => {
        expect(comboGap(3)).toBe(15000);
        expect(comboGap(15)).toBe(27000);
    });
});

describe("the combo's delay on the boss's next attack", () => {
    it("is nothing for the first word and a second a step after, at most five", () => {
        expect([1, 2, 3, 5, 6, 9].map(comboDelay)).toEqual([0, 1, 2, 4, 5, 5]);
    });
    it("pushes the countdown back by that much", () => {
        expect(delayedMove(10, 3, 30)).toBe(12);
    });
    it("leaves the countdown alone with no combo", () => {
        expect(delayedMove(10, 1, 30)).toBe(10);
    });
    it("never takes the countdown past one and a half attack gaps, and never lowers it", () => {
        expect(delayedMove(40, 6, 30)).toBe(45);
        expect(delayedMove(46, 6, 30)).toBe(46);
    });
});
