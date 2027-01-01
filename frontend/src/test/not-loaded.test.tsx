// What a player sees when part of the game fails: the main script never arriving (plain/boot.ts, which the
// site is built from, and web/js/boot.js), or one screen's drawing
// going wrong (legacy/Guard.tsx).
import { act } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "../legacy/screen";

describe.each(["src/plain/boot.ts", "../web/js/boot.js"])("the main script, watched by %s", file => {
  const source = readFileSync(resolve(__dirname, "../..", file), "utf8");
  const boot = file.endsWith(".ts") ? stripTypeScriptTypes(source) : source;
  const g = window as unknown as { __slots?: object };
  const card = () => document.getElementById("not-loaded");
  const added: [string, EventListenerOrEventListenerObject, boolean?][] = [];
  const start = (main = '<script type="module" src="v/js/islands-0123.js"></script><script src="v/js/slots-3-0123.js"></script>') => {
    document.body.innerHTML = main;
    const real = window.addEventListener.bind(window);
    vi.stubGlobal("addEventListener", (...a: [string, EventListenerOrEventListenerObject, boolean?]) => { added.push(a); real(...a); });
    new Function(boot)();
  };
  const loaded = () => window.dispatchEvent(new Event("load"));
  afterEach(() => {
    for (const [type, fn, capture] of added.splice(0)) window.removeEventListener(type, fn, !!capture);
    vi.unstubAllGlobals();
    delete g.__slots;
  });

  it("says so, with a way to reload, when it never ran", () => {
    start();
    expect(card()).toBeNull();
    loaded();
    expect(card()!.getAttribute("role")).toBe("alert");
    expect(document.activeElement!.textContent).toBe("Reload");
  });
  it("says so when one of the scripts that start the game didn't arrive", () => {
    start();
    g.__slots = {};
    document.querySelectorAll("script")[1]!.dispatchEvent(new Event("error"));
    loaded();
    expect(card()).not.toBeNull();
  });
  it("stays quiet when the game started, and on a page without that script", () => {
    start();
    g.__slots = {};
    document.body.append(document.createElement("img"));
    document.querySelector("img")!.dispatchEvent(new Event("error"));
    loaded();
    expect(card()).toBeNull();
    delete g.__slots;
    document.body.innerHTML = "";
    loaded();
    expect(card()).toBeNull();
  });
});

describe("a screen whose drawing goes wrong", () => {
  let broken = true;
  const Part = () => { if (broken) throw new Error("bad save"); return <b>fine</b>; };
  const report = vi.fn();
  beforeEach(() => {
    broken = true;
    report.mockClear();
    vi.stubGlobal("reportError", report);
    vi.spyOn(console, "error").mockImplementation(() => {});
    document.body.innerHTML = '<div id="part"></div>';
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const box = () => document.getElementById("part")!;

  it("keeps a message and a button in its place, and reports the crash", () => {
    act(() => screen("part")(<Part />));
    expect(box().querySelector("[role=alert]")!.textContent).toContain("didn't load");
    expect(report).toHaveBeenCalledOnce();
    broken = false;
    act(() => box().querySelector("button")!.click());
    expect(box().innerHTML).toBe("<b>fine</b>");
  });
  it("tries again when the screen is drawn again", () => {
    const draw = screen("part");
    act(() => draw(<Part />));
    broken = false;
    act(() => draw(<Part />));
    expect(box().innerHTML).toBe("<b>fine</b>");
  });
});
