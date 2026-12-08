import { act, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dayOf, gather, hardest, rankFor, scale, summary } from "./model";
import { statsPage } from "./Stats";

const scores = {
  "20261127-easy": { difficulty: "easy", seconds: 40, points: 100 },
  "20261128-easy": { difficulty: "easy", seconds: 90, points: 100 },
  "20261128-hard": { difficulty: "hard", surrendered: true },
  "20261129-easy": { difficulty: "easy", seconds: 50, points: 450 },
};

const drawFull = vi.fn();
const hero = vi.fn(() => null);
vi.stubGlobal("U", { fmtTime: (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, restart: () => {}, view: () => "stats" });
vi.stubGlobal("Game", { scores: () => scores, archiveRecords: () => ({}), playPast: () => {} });
vi.stubGlobal("Sound", { play: () => {} });
vi.stubGlobal("FX", { countUp: (node: Element, to: number) => { node.textContent = String(to); } });
vi.stubGlobal("Achievements", { LIST: [{ id: "first", icon: "*", name: "First", desc: "d" }, { id: "t-fast", icon: "!", name: "Fast", desc: "d" }], load: () => ({ unlocked: { first: "2026-11-27" } }) });
vi.stubGlobal("Campaign", { hero, statsRecord: () => Promise.resolve({ coins: 5, worlds: [{ world: "paper", name: "Notebook", boss: "Smudge", color: "#000", levels: [{ level: 1, stars: 3, done: true }] }, { locked: true, levels: [] }] }), bossSvg: () => "<svg></svg>" });
vi.stubGlobal("Leaderboard", { myName: () => "Miles D.", drawFull });
vi.stubGlobal("Collection", { look: () => ({}) });
vi.stubGlobal("calculateStreaks", () => ({ current: 3, best: 5 }));
vi.stubGlobal("dayKey", () => "20261129");

beforeEach(() => { document.body.innerHTML ||= '<section id="stats-view"></section>'; });

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const open = (tab: string) => act(() => { fireEvent.click($(`[data-tab="${tab}"]`)); });

describe("the numbers", () => {
  const d = gather(scores);

  it("separates solved from given up and totals the points", () => {
    expect(d.solved).toEqual(["20261129-easy", "20261128-easy", "20261127-easy"]);
    expect(d.points).toBe(650);
    expect(dayOf(d.keys[0]!)).toBe("20261129");
  });

  it("ranks by points", () => {
    expect(rankFor(0).name).toBe("Newcomer");
    expect(rankFor(650)).toMatchObject({ name: "Solver", share: 0.15 });
    expect(rankFor(50000)).toMatchObject({ name: "Grandmaster", next: undefined, share: 1 });
  });

  it("finds the solves furthest over your average", () => {
    expect(hardest(d)).toEqual([{ key: "20261128-easy", over: 30 }]);
  });

  it("scales the chart and writes the summary", () => {
    expect(scale([40, 90])).toEqual({ step: 30, top: 120 });
    expect(summary(d, "20261130", 3)).toBe("Solve one today to keep your 3-day streak.");
    expect(summary(d, "20261129", 3)).toBe("1 solved today, 3 in all.");
  });
});

describe("the screen", () => {
  it("draws the player card and every tab", async () => {
    act(() => { statsPage.want("overview"); statsPage.draw(); });
    expect($(".st-name h2").textContent).toBe("Miles D.");
    expect($(".st-rank").textContent).toBe("Solver");
    expect(document.querySelectorAll(".st-today .st-slot")).toHaveLength(5);
    expect(document.querySelectorAll(".st-heat-col").length).toBeGreaterThan(11);

    const drawn = hero.mock.calls.length;
    open("times");
    expect(document.querySelectorAll(".st-dot")).toHaveLength(3);
    act(() => { fireEvent.click([...document.querySelectorAll(".st-pick button")].find(b => b.textContent === "Hard")!); });
    expect($(".st-panel .empty-note").textContent).toBe("No Hard solves yet.");

    open("campaign");
    await act(async () => {});
    expect(document.querySelectorAll(".st-world")).toHaveLength(2);

    open("leaderboard");
    expect(drawFull).toHaveBeenLastCalledWith($("#stats-leaderboard"));
    open("friends");
    expect(drawFull).toHaveBeenLastCalledWith($("#stats-friends"), { friends: true });

    open("achievements");
    expect(document.querySelectorAll(".st-badge.got")).toHaveLength(2);
    open("history");
    expect(document.querySelectorAll(".st-past")).toHaveLength(3);
    expect(hero).toHaveBeenCalledTimes(drawn);          // no tab redrew the player card

    // the next visit reopens the same tab
    act(() => { statsPage.draw(); });
    expect($('[data-tab="history"]').getAttribute("aria-selected")).toBe("true");
  });
});
