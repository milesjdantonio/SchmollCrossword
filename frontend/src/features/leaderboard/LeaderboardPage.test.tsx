import { act, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { leaderboardPage } from "./LeaderboardPage";

const drawFull = vi.fn();
vi.stubGlobal("U", { restart: () => {} });
vi.stubGlobal("Sound", { play: () => {} });
vi.stubGlobal("Leaderboard", { drawFull });

beforeEach(() => { document.body.innerHTML ||= '<section id="leaderboard-view"></section>'; drawFull.mockClear(); });

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

describe("the Leaderboard screen", () => {
  it("opens on the world board and switches to the friends board", () => {
    act(() => { leaderboardPage.draw(); });
    expect($("h1").textContent).toBe("Leaderboard");
    expect(drawFull).toHaveBeenLastCalledWith($("#stats-leaderboard"));
    act(() => { fireEvent.click($('[data-tab="friends"]')); });
    expect(drawFull).toHaveBeenLastCalledWith($("#stats-friends"), { friends: true });
  });

  it("reopens the tab it was asked for", () => {
    leaderboardPage.want("friends");
    act(() => { leaderboardPage.draw(); });
    expect($('[data-tab="friends"]').getAttribute("aria-selected")).toBe("true");
  });
});
