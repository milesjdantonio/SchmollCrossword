import { describe, expect, it } from "vitest";
import { phaseThreat, restartAfter, restartFor, restartLine, wordsOf } from "../campaign/phase-restart";

const PACE = [1, 1, 0.86, 0.74, 0.64, 0.56];
const th = { every: 20, windup: 3, power: 1, first: 9 };
const fight = { key: "space-5", phase: 3, phases: 5, special: false, credited: new Set(["7:across1", "7:down2", "6:across1"]) };

describe("a boss fight restarting at its lost phase", () => {
    it("keeps only the right words of the board that was lost", () => {
        expect(wordsOf(fight.credited, 7)).toEqual(["across1", "down2"]);
        expect(wordsOf(undefined, 7)).toEqual([]);
        // a seed that only starts the same way is another board
        expect(wordsOf(["71:across1"], 7)).toEqual([]);
    });
    it("remembers phases 2 to 5, with no checkpoint at phase 3", () => {
        for (const phase of [2, 3, 4, 5]) expect(restartAfter({ ...fight, phase }, 7)).toMatchObject({ key: "space-5", phase, seed: "7", words: ["across1", "down2"] });
    });
    it("remembers nothing in phase 1, in a one-phase fight or in the Daily Boss", () => {
        expect(restartAfter({ ...fight, phase: 1 }, 7)).toBeNull();
        expect(restartAfter({ ...fight, phases: 1 }, 7)).toBeNull();
        expect(restartAfter({ ...fight, special: true }, 7)).toBeNull();
    });
    it("only acts on the boss it was lost against", () => {
        const r = restartAfter(fight, 7);
        expect(restartFor(r, "space-5", 5)).toBe(r);
        expect(restartFor(r, "cave-5", 5)).toBeNull();
        expect(restartFor(r, "space-5", 2)).toBeNull();      // (a boss with fewer phases than the note says)
        expect(restartFor(null, "space-5", 5)).toBeNull();
    });
    it("gives the boss the moves the lost phase had, as if its phases had been played through", () => {
        const stepped = [2, 3, 4].reduce((t, k) => phaseThreat(t, k - 1, k, PACE), th);
        expect(phaseThreat(th, 1, 4, PACE)).toEqual(stepped);
        expect(phaseThreat(th, 1, 1, PACE)).toEqual(th);
        expect(phaseThreat(th, 1, 2, PACE).every).toBeCloseTo(20 * 0.86);
        expect(phaseThreat(th, 1, 3, PACE).every).toBeCloseTo(20 * 0.74);
        expect(phaseThreat(th, 1, 5, PACE).power).toBeCloseTo(1.08 ** 4);
        expect(phaseThreat(th, 1, 5, PACE).first).toBe(9);
    });
    it("tells the player what happens", () => {
        expect(restartLine(3, 0)).toBe("Phase 3 starts again on the same board, not the whole fight.");
        expect(restartLine(4, 1)).toContain("1 right word stays in");
        expect(restartLine(4, 5)).toContain("5 right words stay in");
    });
});
