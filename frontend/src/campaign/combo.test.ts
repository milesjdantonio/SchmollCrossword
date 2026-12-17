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
    it("is nothing for the first word and two seconds a step after, at most ten", () => {
        expect([1, 2, 3, 5, 6, 9].map(comboDelay)).toEqual([0, 2, 4, 8, 10, 10]);
    });
    it("pushes the countdown back by that much", () => {
        expect(delayedMove(10, 3, 30)).toBe(14);
    });
    it("leaves the countdown alone with no combo", () => {
        expect(delayedMove(10, 1, 30)).toBe(10);
    });
    it("never takes the countdown past two attack gaps, and never lowers it", () => {
        expect(delayedMove(55, 6, 30)).toBe(60);
        expect(delayedMove(61, 6, 30)).toBe(61);
    });
});
