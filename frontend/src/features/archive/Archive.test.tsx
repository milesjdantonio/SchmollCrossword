import { act, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { archive, useArchive } from "./Archive";
import { firstUnfinished, stateOf, type Records } from "./state";

const days = [
  { date: "2026-11-29", kinds: ["easy", "medium", "hard", "challenge"] },
  { date: "2026-11-28", kinds: ["easy", "medium"] },
  { date: "2026-10-31", kinds: ["easy"] },
];
const played = vi.fn();
let scores: Record<string, { seconds?: number; surrendered?: boolean }> = {};
let view = "archive";

beforeEach(() => {
  document.body.innerHTML = '<section id="archive-view"></section>';
});

vi.stubGlobal("U", {
  view: () => view,
  fmtTime: (s: number) => `0:${String(s).padStart(2, "0")}`,
  motion: () => "still",
  pick: <T,>(list: T[]) => list[0]!,
  icon: () => document.createElement("span"),
  fetchJson: vi.fn(async () => ({ days })),
  failCard: (box: HTMLElement) => { box.textContent = "failed"; },
});
vi.stubGlobal("Game", { scores: () => scores, archiveRecords: () => ({}), savedSlot: () => null, playPast: played });
vi.stubGlobal("matchMedia", () => ({ matches: false }));
vi.stubGlobal("Sound", { play: () => {} });
vi.stubGlobal("FX", { toast: () => {} });

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

describe("the rules", () => {
  const records: Records = {
    score: key => (key === "20261129-easy" ? { seconds: 42 } : key === "20261129-medium" ? { surrendered: true } : undefined),
    practice: () => undefined,
    saved: slot => (slot === "archive-2026-11-29-hard" ? { letters: [["", "A"]] } : null),
    time: s => `${s}s`,
  };

  it("says how each puzzle went", () => {
    expect(stateOf("2026-11-29", "easy", records)).toEqual({ kind: "day", text: "On the Day · 42s", done: true });
    expect(stateOf("2026-11-29", "medium", records).kind).toBe("revealed");
    expect(stateOf("2026-11-29", "hard", records).kind).toBe("started");
    expect(stateOf("2026-11-29", "challenge", records).kind).toBe("new");
  });

  it("opens on the newest day with something left", () => {
    expect(firstUnfinished([{ date: "2026-11-29", kinds: ["easy"] }, { date: "2026-11-28", kinds: ["easy"] }], records)).toBe("2026-11-28");
  });
});

describe("the screen", () => {
  it("loads the days, draws the calendar and plays a puzzle", async () => {
    // one root for the whole file, as on the real page
    await act(async () => { await archive.show(); });
    expect($("#arc-month").textContent).toMatch(/2026/);
    expect($('[data-date="2026-11-29"]').getAttribute("aria-pressed")).toBe("true");
    expect($("#arc-summary").textContent).toContain("0 of 7 Solved");
    expect(document.querySelectorAll("#arc-chips .arc-chip")).toHaveLength(4);
    expect($<HTMLButtonElement>("#arc-next").disabled).toBe(true);

    act(() => { fireEvent.click($('[data-date="2026-11-28"]')); });
    expect(document.querySelectorAll("#arc-chips .arc-chip")).toHaveLength(2);
    act(() => { fireEvent.click($("#arc-chips .arc-chip")); });
    expect(played).toHaveBeenCalledWith("2026-11-28", "easy", ["easy", "medium"]);

    act(() => { fireEvent.click($("#arc-prev")); });
    expect($("#arc-cal [data-date='2026-10-31']")).not.toBeNull();

    // a later visit shows what was solved meanwhile
    scores = { "20261128-easy": { seconds: 9 } };
    await act(async () => { await archive.show(); });
    expect($("#arc-summary").textContent).toContain("1 of 7 Solved");
    expect(useArchive.getState().picked).toBe("2026-11-28");
    view = "archive";
  });
});
