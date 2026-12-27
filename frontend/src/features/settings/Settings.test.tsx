// The React Settings form against the one it replaces: #settings-view in web/index.html.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resolve as resolveDetail } from "../../core/detail";
import { settingsPage } from "./Settings";

const page = readFileSync(resolve(__dirname, "../../../../web/index.html"), "utf8");
const old = () => new DOMParser().parseFromString(page, "text/html").getElementById("settings-view")!;

/** Tags, attributes and words, without comments or the page's indentation. */
function shape(node: Element): unknown {
  node.normalize();
  const kids: unknown[] = [];
  for (const child of node.childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) kids.push(shape(child as Element));
    else if (child.nodeType === Node.TEXT_NODE && child.textContent!.trim()) kids.push(child.textContent!.replace(/\s+/g, " ").trim());
  }
  return [node.tagName, [...node.attributes].map(a => `${a.name}=${a.value}`).sort(), kids];
}
const words = (node: Element) => node.textContent!.replace(/\s+/g, "");

const values: Record<string, unknown> = { theme: "dark", effects: "still", performance: "auto", detailEffects: "low", textSize: "large", difficulty: "hard", intro: false, showTimer: true, mistakes: false };
const saved: unknown[][] = [];
const world = { name: "Garden", modes: ["light", "dark"] };
const host = () => document.getElementById("settings-view")!;
const input = (name: string, value?: string) => host().querySelector<HTMLInputElement>(`input[name="${name}"]` + (value ? `[value="${value}"]` : ""))!;

beforeAll(() => {
  vi.stubGlobal("Settings", { all: () => ({ ...values }), set: (k: string, v: unknown) => { values[k] = v; saved.push([k, v]); } });
  vi.stubGlobal("U", { get detail() { return resolveDetail(values, 1); } });
  vi.stubGlobal("Sound", { play: () => {} });
  vi.stubGlobal("Worlds", { get current() { return world; } });
  vi.stubGlobal("Game", { keys: () => ({ switch: " ", next: "Enter", prev: ",", pencil: "." }) });
  document.body.innerHTML = `<section id="settings-view"></section>`;
  settingsPage.mount();
});
afterAll(() => vi.unstubAllGlobals());

describe("the Settings form", () => {
  it("starts as the page's own markup", () => {
    const mine = host().cloneNode(true) as Element, theirs = old();
    for (const el of [mine, theirs]) for (const name of ["id", "class", "hidden"]) el.removeAttribute(name);
    expect(words(mine)).toBe(words(theirs));
    expect(shape(mine)).toEqual(shape(theirs));
  });

  it("shows what's saved, and keeps the elements others hold", () => {
    const keep = ["#settings-form", "#world-cards", "#sound-controls", "#key-binds", "#zoom-out", ".help-legal button", "#reset-local", "#reset-cloud"].map(s => host().querySelector(s)!);
    document.getElementById("world-cards")!.append(document.createElement("canvas"));
    document.getElementById("zoom-card")!.hidden = false;
    settingsPage.draw(null);
    settingsPage.draw("next");
    expect(input("theme", "dark").checked).toBe(true);
    expect(input("effects", "still").checked).toBe(true);
    expect(input("difficulty", "hard").checked).toBe(true);
    expect(input("showTimer").checked).toBe(true);
    expect(input("intro").checked).toBe(false);
    expect(document.getElementById("mode-note")!.hidden).toBe(true);
    expect(document.querySelector("#key-binds .binding kbd")!.textContent).toBe("Press a Key");
    expect(document.querySelector('[data-action="switch"] kbd')!.textContent).toBe("Space");
    expect(document.querySelector("#world-cards canvas")).not.toBeNull();
    expect(document.getElementById("zoom-card")!.hidden).toBe(false);
    for (const el of keep) expect(el.isConnected).toBe(true);
  });

  it("saves a choice and a switch", () => {
    settingsPage.draw(null);
    saved.length = 0;
    input("difficulty", "easy").click();
    input("mistakes").click();
    expect(saved).toEqual([["difficulty", "easy"], ["mistakes", true]]);
    expect(input("difficulty", "easy").checked).toBe(true);
    expect(input("mistakes").checked).toBe(true);
  });

  it("shows what the performance mode decides, and a row that was changed", () => {
    settingsPage.draw(null);
    expect(input("performance", "auto").checked).toBe(true);
    expect(input("detailEffects", "low").checked).toBe(true);
    expect(input("detailBackground", "medium").checked).toBe(true);
    expect(input("detailDecor").checked).toBe(false);
    expect(document.getElementById("perf-note")!.textContent).toBe("Up to 60 FPS");
  });

  it("locks the mode in a one-mode world", () => {
    world.modes = ["dark"];
    values.theme = "light";
    settingsPage.draw(null);
    expect(input("theme", "dark").checked).toBe(true);
    expect(input("theme", "light").disabled).toBe(true);
    expect(document.getElementById("mode-note")!.textContent).toBe("Garden is always dark.");
    expect(values.theme).toBe("light");
  });
});
