// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { legal } from "./Legal";

const web = resolve(__dirname, "../../../../web/js");

// the old scripts' element builder, taken from util.js so the comparison uses the real one
const util = readFileSync(resolve(web, "util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();

let joined = true;
const dialog = { open: () => {}, close: () => {}, top: () => true };
const U = { el, dialog, CONTACT: "someone@example.com" };
const Leaderboard = { hasName: () => joined, askForget: vi.fn() };
const Changelog = {
  body: () => [el("section", { class: "cl-release" }, el("h3", { text: "Update" }))],
};
vi.stubGlobal("U", U);
vi.stubGlobal("Leaderboard", Leaderboard);
vi.stubGlobal("Changelog", Changelog);

const Old = new Function("U", "Leaderboard", "Changelog", readFileSync(resolve(web, "legal.js"), "utf8") + "\nreturn Legal;")(U, Leaderboard, Changelog);

/** The open pop-up's markup, then the pop-up taken away. */
function page(api: { open(doc: string): void }, name: string): Element {
  act(() => api.open(name));
  const card = document.querySelector(".lg-modal .lg-card")!.cloneNode(true) as Element;
  card.querySelectorAll("template").forEach(t => t.remove());
  card.normalize();
  return card;
}

beforeEach(() => { joined = true; });

describe("the legal pages", () => {
  for (const name of ["faq", "privacy", "terms", "changelog"]) {
    it(`shows the same ${name} as the old script`, () => {
      const old = page(Old, name);
      document.body.innerHTML = "";
      const made = page(legal, name);
      document.body.innerHTML = "";
      expect(made.outerHTML).toBe(old.outerHTML);
    });
  }

  it("matches for someone who hasn't joined the leaderboard", () => {
    joined = false;
    const old = page(Old, "privacy");
    document.body.innerHTML = "";
    expect(page(legal, "privacy").outerHTML).toBe(old.outerHTML);
  });

  it("moves between pages and closes", () => {
    vi.useFakeTimers();
    act(() => legal.open("terms"));
    const link = [...document.querySelectorAll<HTMLButtonElement>(".lg-body .link-btn")].find(b => b.textContent === "Privacy Notice")!;
    act(() => link.click());
    expect(document.querySelector(".lg-head h2")!.textContent).toBe("Privacy Notice");
    act(() => document.querySelector<HTMLButtonElement>(".lg-close")!.click());
    vi.advanceTimersByTime(250);
    expect(document.querySelector(".lg-modal")).toBeNull();
    vi.useRealTimers();
  });
});
