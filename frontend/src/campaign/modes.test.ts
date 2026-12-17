import { describe, expect, it } from "vitest";
import { checkpointLine, modeOf, modeQuery, MODES, savesPhases } from "./modes";

describe("campaign modes", () => {
    it("treats a campaign with no mode as Standard", () => {
        expect(modeOf({})).toBe("standard");
        expect(modeOf({ mode: null })).toBe("standard");
        expect(modeOf({ mode: "hardcore" })).toBe("hardcore");
    });
    it("saves phases only in Standard", () => {
        expect(savesPhases("standard")).toBe(true);
        expect(savesPhases("hardcore")).toBe(false);
    });
    it("asks the server for the harder pool only in Hardcore", () => {
        expect(modeQuery("standard")).toBe("");
        expect(modeQuery("hardcore")).toBe("&mode=hardcore");
    });
    it("explains both modes on a card", () => {
        expect(MODES.map(m => m.id)).toEqual(["standard", "hardcore"]);
        for (const m of MODES) expect(m.points.length).toBeGreaterThan(1);
    });
    it("describes a boss's checkpoint", () => {
        expect(checkpointLine(null, 3)).toBeNull();
        expect(checkpointLine({ phase: 3, words: ["across1", "down2"] }, 5)).toEqual({ title: "Checkpoint · Phase 3 of 5", sub: "2 right words kept", done: [1, 2], now: 3 });
        expect(checkpointLine({ phase: 2, words: [] }, 2)!.sub).toBe("No words kept");
        expect(checkpointLine({ phase: 2, words: ["a"] }, 2)!.sub).toBe("1 right word kept");
    });

  it("lists each mode's bullets exactly as written", () => {
    expect(MODES.find(m => m.id === "standard")!.points).toEqual(["Standard Words & Clues", "Phase Saves on Bosses"]);
    expect(MODES.find(m => m.id === "hardcore")!.points).toEqual(["Harder Words & Clues", "No Phase Saves on Bosses"]);
  });
});
