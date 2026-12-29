// The flash limiter, the start screen's rules and the one-time notice
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, expect, it, vi } from "vitest";

beforeEach(() => { localStorage.clear(); vi.resetModules(); vi.unstubAllGlobals(); });

async function game() {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
  const made = (await import("@translated/core") as any).startUtil();
  vi.stubGlobal("U", made.U);
  vi.stubGlobal("Settings", made.Settings);
  return made;
}

it("lets at most three flashes through in any second", async () => {
  const { U } = await game();
  let now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const shown: number[] = [];
  for (; now < 6000; now += 20) if (U.flash(0.5)) shown.push(now);
  for (const t of shown) expect(shown.filter(s => s >= t && s < t + 1000).length).toBeLessThanOrEqual(3);
  expect(shown.length).toBeGreaterThan(10);
  expect(U.flash(0.05)).toBe(0.05);                       // too faint to count
});

it("Reduce Flashing leaves every flash out and marks the page", async () => {
  const { U, Settings } = await game();
  Settings.set("lessFlash", true);
  expect(U.flash(1)).toBe(0);
  expect(U.calm()).toBe(true);
  expect(document.documentElement.classList.contains("less-flash")).toBe(true);
  Settings.set("lessFlash", false);
  expect(document.documentElement.classList.contains("less-flash")).toBe(false);
  expect(U.flash(1)).toBe(1);
});

it("asks once, and the button turns the setting on", async () => {
  const { U, Settings } = await game();
  const ask = vi.spyOn(U, "ask").mockResolvedValue(true);
  const { flashNotice } = await import("../core/flash-notice");
  await Promise.all([flashNotice(), flashNotice()]);
  await flashNotice();
  expect(ask).toHaveBeenCalledTimes(1);
  expect(Settings.get("lessFlash")).toBe(true);
});

it("Reduce Flashing stops the lightning in the rewards", () => {
  const css = (name: string) => readFileSync(resolve(__dirname, "../../../web/css", name + ".css"), "utf8");
  expect(css("living-boards")).toMatch(/html\.less-flash \.bv-storm[^{]*\.c\) \{ animation: none/);
  expect(css("cosmetics")).toMatch(/html\.less-flash\[data-hlfx="zapline"\][^{]*\{ animation: none/);
  expect(css("cosmetics")).toMatch(/html\.less-flash\[data-highlight="highlight-electric"\][^{]*\{ --run: none/);
  expect(css("boss-looks")).toContain("html.less-flash .bl .bl-flash { display: none; }");
  expect(readFileSync(resolve(__dirname, "../effects/fx.ts"), "utf8")).toMatch(/case "bolt":[^\n]*\n\s*if \(!U\.calm\(\) &&/);
});
