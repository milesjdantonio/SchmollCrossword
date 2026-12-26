// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { startUtil } from "@translated/core";

vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
const U = (startUtil() as unknown as { U: { restart(node: Element, cls: string): void } }).U;

it("leaves a hidden page's entrance alone, so it isn't seen whole before it fades in", async () => {
  const page = document.createElement("section");
  document.body.append(page);
  U.restart(page, "enter");
  expect(page.classList.contains("enter")).toBe(true);
  await new Promise(done => setTimeout(done, 60));
  page.hidden = true;
  U.restart(page, "enter");
  expect(page.classList.contains("enter")).toBe(true);
  page.hidden = false;
  U.restart(page, "enter");                    // (one that's showing does start over)
  expect(page.classList.contains("enter")).toBe(false);
});
