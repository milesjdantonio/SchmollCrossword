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

  it("labels its tabs and moves between them with the arrow keys", () => {
    leaderboardPage.want("world");
    act(() => { leaderboardPage.draw(); });
    const list = $('[role="tablist"]');
    expect(list.getAttribute("aria-label")).toBe("Leaderboards");
    expect($('[data-tab="world"]').getAttribute("tabindex")).toBe("0");
    expect($('[data-tab="friends"]').getAttribute("tabindex")).toBe("-1");
    expect($('[role="tabpanel"]').getAttribute("aria-labelledby")).toBe("lb-tab-world");
    act(() => { fireEvent.keyDown($('[data-tab="world"]'), { key: "ArrowRight" }); });
    expect($('[data-tab="friends"]').getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe($('[data-tab="friends"]'));
    act(() => { fireEvent.keyDown($('[data-tab="friends"]'), { key: "ArrowRight" }); });      // wraps round
    expect($('[data-tab="world"]').getAttribute("aria-selected")).toBe("true");
  });

  it("ignores a tab name it doesn't know", () => {
    leaderboardPage.want("world");
    leaderboardPage.want("nonsense");
    act(() => { leaderboardPage.draw(); });
    expect($('[data-tab="world"]').getAttribute("aria-selected")).toBe("true");
  });
});
