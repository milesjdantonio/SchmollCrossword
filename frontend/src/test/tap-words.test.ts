// @vitest-environment jsdom
// On a touch screen the game says "tap" where it says "click" with a mouse; a puzzle's clues are never changed.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

const util = readFileSync("../web/js/util.js", "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const screen = (touch: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: touch }));
afterEach(() => vi.unstubAllGlobals());

describe("tap instead of click", () => {
  it("changes the words on a touch screen, keeping their capitals", () => {
    screen(true);
    expect(el("p", { text: "Click it 3 times, then clicking stops. CLICK" }).textContent).toBe("Tap it 3 times, then tapping stops. TAP");
    expect(el("p", { title: "Click to close" }).getAttribute("title")).toBe("Tap to close");
  });
  it("leaves tags, attributes and other words alone", () => {
    screen(true);
    const node = el("div", { html: '<b class="click-me" data-x="click">Click</b> the clicker' });
    expect(node.innerHTML).toBe('<b class="click-me" data-x="click">Tap</b> the clicker');
  });
  it("never changes a clue", () => {
    screen(true);
    expect(el("span", { text: "Mouse click sound", raw: true }).textContent).toBe("Mouse click sound");
    expect(el("span", { text: "x", raw: true }).hasAttribute("raw")).toBe(false);
  });
  it("changes nothing with a mouse", () => {
    screen(false);
    expect(el("p", { text: "Click it" }).textContent).toBe("Click it");
  });
});
