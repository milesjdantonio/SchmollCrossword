// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let saved: Record<string, any> = {};
const el = (tag: string, props: Record<string, any> = {}, ...kids: (Node | null)[]) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "text") node.textContent = v; else if (k === "class") node.className = v; else node.setAttribute(k, v);
  }
  node.append(...kids.filter((x): x is Node => !!x));
  return node;
};

beforeEach(() => {
  vi.resetModules();
  saved = {};
  document.body.innerHTML = "";
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 26));
  vi.stubGlobal("U", {
    el, dialog: { open() {}, close() {}, top: () => true },
    store: { get: (k: string, f: unknown) => saved[k] ?? f, set: (k: string, v: unknown) => { saved[k] = v; } },
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const fill = (month: string, year: string) => {
  document.querySelector<HTMLSelectElement>("#age-month")!.value = month;
  document.querySelector<HTMLSelectElement>("#age-year")!.value = year;
  document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
};

describe("the age question", () => {
  it("asks once, starts with nothing chosen and says nothing about what the answer changes", async () => {
    const { age } = await import("../core/age");
    const asked = age.ask();
    expect(document.querySelector<HTMLSelectElement>("#age-year")!.value).toBe("");
    expect(document.querySelector(".ask-text")!.textContent).not.toMatch(/13|thirteen|old enough/i);
    fill("", "");
    expect(document.querySelector(".age-problem")!.textContent).toBe("Choose a month and a year.");
    fill("5", "2004");
    expect(await asked).toBe(true);
    expect(saved.age).toEqual({ ok: true });                    // the birthday itself isn't kept
    expect(await age.ask()).toBe(true);
  });

  it("remembers someone too young, and only asks again the month after they turn 13", async () => {
    const { age } = await import("../core/age");
    const asked = age.ask();
    fill("12", "2013");                                          // 13 this month, but maybe not yet
    expect(document.body.textContent).toContain("keep playing");
    [...document.querySelectorAll<HTMLButtonElement>(".age-modal .btn.primary")].at(-1)!.click();
    expect(await asked).toBe(false);
    expect(age.known()).toBe(false);
    vi.setSystemTime(new Date(2027, 0, 1));
    expect(age.known()).toBe(null);
  });

  it("cancelling answers nothing", async () => {
    const { age } = await import("../core/age");
    const asked = age.ask();
    document.querySelector<HTMLButtonElement>(".btn.ghost")!.click();
    expect(await asked).toBe(false);
    expect(age.known()).toBe(null);
  });
});
