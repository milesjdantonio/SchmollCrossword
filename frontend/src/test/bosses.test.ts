// The ported boss pictures against the old script: every boss's picture, details and names are the same, and the
// listeners it adds as it starts are still added. (The arena, intro and knock-out are compared in the browser.)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { startBosses } from "@translated/art";

interface Gallery {
  list: string[];
  info(world: string): unknown;
  svg(world: string): string;
  inner(world: string): string;
}

const source = () => readFileSync(resolve(__dirname, "../../../web/js/bosses.js"), "utf8");
afterAll(() => vi.unstubAllGlobals());

/** Starts a gallery, noting what it subscribes to as it does. */
function started(start: () => Gallery) {
  const heard: string[] = [];
  vi.stubGlobal("U", { rng: (seed: number) => { let s = seed || 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; }, el: () => ({}), motion: () => "full", esc: (t: string) => t });
  vi.stubGlobal("Settings", { on: () => heard.push("settings") });
  const listen = vi.spyOn(document, "addEventListener").mockImplementation((type: string) => { heard.push(type); });
  const gallery = start();
  listen.mockRestore();
  return { gallery, heard };
}

describe("bosses", () => {
  it("draws every boss the same and listens for the same things", () => {
    const old = started(() => new Function(source() + "\nreturn Bosses;")() as Gallery);
    const fresh = started(() => startBosses() as Gallery);
    expect(old.heard).toEqual(["visibilitychange", "settings"]);
    expect(fresh.heard).toEqual(old.heard);
    expect(fresh.gallery.list).toEqual(old.gallery.list);
    expect(old.gallery.list.length).toBe(21);
    for (const world of old.gallery.list) {
      // (the drawing functions among the details are compared by what they draw, below)
      expect(JSON.stringify(fresh.gallery.info(world)), world).toBe(JSON.stringify(old.gallery.info(world)));
      expect(fresh.gallery.svg(world), world).toBe(old.gallery.svg(world));
      expect(fresh.gallery.inner(world), world).toBe(old.gallery.inner(world));
    }
  });
});
