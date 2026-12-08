// The ported icons against the old script: every icon, every emoji and the stylesheet they make are the same.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { startGlyphs } from "@translated/art";

interface Icons {
  names(): string[];
  svg(key: string, cls?: string): string;
  shapes(key: string): unknown;
  html(text: string): string;
  strip(text: string): string;
  has(text: string): boolean;
  EMOJI: Record<string, string>;
}

/** Starts a set of icons, keeping the stylesheet it adds. */
function started(start: () => Icons) {
  const append = vi.spyOn(document.head, "appendChild");
  const icons = start();
  const css = append.mock.calls.map(([node]) => node.textContent).join("");
  append.mockRestore();
  return { icons, css };
}

describe("icons", () => {
  it("draws every icon and reads every emoji the same", () => {
    const source = readFileSync(resolve(__dirname, "../../../web/js/glyphs.js"), "utf8");
    const old = started(() => new Function(source + "\nreturn Glyph;")() as Icons);
    const fresh = started(() => startGlyphs() as Icons);
    expect(old.css.length).toBeGreaterThan(10000);
    expect(fresh.css).toBe(old.css);
    expect(fresh.icons.names()).toEqual(old.icons.names());
    expect(fresh.icons.EMOJI).toEqual(old.icons.EMOJI);
    for (const key of [...old.icons.names(), ...Object.keys(old.icons.EMOJI), "unknown"]) {
      expect(fresh.icons.svg(key, "x"), key).toBe(old.icons.svg(key, "x"));
      expect(fresh.icons.shapes(key), key).toEqual(old.icons.shapes(key));
      const text = `<b title="${key}">a ${key} b</b>`;
      expect(fresh.icons.html(text), key).toBe(old.icons.html(text));
      expect(fresh.icons.strip(text), key).toBe(old.icons.strip(text));
      expect(fresh.icons.has(text), key).toBe(old.icons.has(text));
    }
  });

  it("turns emoji put on the page into icons", () => {
    startGlyphs();
    const el = document.createElement("div");
    el.append("go ⭐");
    el.setAttribute("title", "go ⭐");
    expect(el.querySelectorAll("svg.glyph")).toHaveLength(1);
    expect(el.getAttribute("title")).toBe("go");
  });
});
