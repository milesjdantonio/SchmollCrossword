// Each part of Home drawn by React, as the elements the old script made.
import { describe, expect, it } from "vitest";
import { homeScreen } from "./Home";

document.body.innerHTML = `<h1><span id="greeting"></span><span id="hello-fact"></span></h1><p id="today-date"></p><p id="daily-status" hidden></p><p id="countdown"></p><span class="chip-state">Play</span><div id="home-streak"></div><div id="home-week"></div><div id="home-ach"></div>`;
const html = (id: string) => document.getElementById(id)!.innerHTML;

describe("Home's parts", () => {
  it("writes the lines of text, and nothing when they haven't changed", () => {
    homeScreen.line("greeting", "Good Morning");
    homeScreen.line("hello-fact", ". Five Puzzles Today");
    homeScreen.line("today-date", "Tuesday, December 8, 2026");
    homeScreen.line("daily-status", "");
    const written = document.getElementById("greeting")!.firstChild;
    homeScreen.line("greeting", "Good Morning");
    expect(document.getElementById("greeting")!.firstChild).toBe(written);
    expect(html("greeting")).toBe("Good Morning");
    expect(html("hello-fact")).toBe(". Five Puzzles Today");
    expect(html("today-date")).toBe("Tuesday, December 8, 2026");
    expect(html("daily-status")).toBe("");
    expect(document.getElementById("daily-status")!.hidden).toBe(true);
    homeScreen.line("greeting", "Good Afternoon");
    expect(html("greeting")).toBe("Good Afternoon");
  });

  it("draws the countdown", () => {
    homeScreen.countdown("3h 05m 09s");
    homeScreen.countdown("3h 05m 08s");
    expect(html("countdown")).toBe("New Puzzles in <b>3h 05m 08s</b>");
  });

  it("changes what a daily says", () => {
    const state = document.querySelector(".chip-state")!;
    homeScreen.chip(state, "Revealed");
    expect(state.textContent).toBe("Revealed");
    homeScreen.chip(state, "Play");
    expect(state.innerHTML).toBe("Play");
  });

  it("draws the streak", () => {
    homeScreen.streak({ current: 3, best: 9 });
    expect(html("home-streak")).toBe('<b class="sf-num">3</b><span class="sf-label">Day Streak</span><span class="sf-best">Best 9</span>');
  });

  it("draws the week", () => {
    homeScreen.week([
      { key: "a", today: false, future: false, solved: 0, title: "Sun", letter: "S" },
      { key: "b", today: true, future: false, solved: 2, title: "Mon · 2 solved", letter: "M" },
    ]);
    expect(html("home-week")).toBe('<div class="wk-day" data-n="0" title="Sun"><span>S</span><i></i></div>'
      + '<div class="wk-day today" data-n="2" title="Mon · 2 solved"><span>M</span><i>2</i></div>');
  });

  it("draws the achievements", () => {
    homeScreen.achievements(false, [{ id: "first", name: "First", desc: "d" }], "0 of 50");
    expect(html("home-ach")).toBe('<p class="ha-head"><span>Next Achievements</span><span class="ha-count">0 of 50</span></p>'
      + '<ul class="ha-list"><li class=""><b>First</b><small>d</small></li></ul>');
  });
});
