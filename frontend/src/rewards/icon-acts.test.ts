// The ported reward pictures against the old script: every picture's markup, its style and its still frames are the same.
// @vitest-environment node
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { iconActs } from "./icon-acts";

const read = (path: string) => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");

/** The old script and its drawn icons, with a page that only remembers the styles added to it. */
function loadOld() {
  const added: string[] = [];
  const node = () => ({ style: {}, textContent: "" });
  const proto = () => ({ prototype: {} });
  const context = {
    document: { createElement: node, head: { appendChild: (n: { textContent: string }) => added.push(n.textContent) } },
    Node: proto(), Element: proto(), DocumentFragment: proto(), HTMLElement: proto(), U: { el: node },
  } as Record<string, unknown>;
  vm.createContext(context);
  for (const file of ["js/glyphs.js", "js/icon-acts.js"]) vm.runInContext(read(file), context);
  vm.runInContext("this.acts = IconActs; this.glyph = Glyph;", context);
  added.length = 0;                      // the icons add a style of their own as they load
  return { acts: context.acts as typeof iconActs, glyph: context.glyph, added };
}

const old = loadOld();
const added: string[] = [];

beforeAll(() => {
  vi.stubGlobal("Glyph", old.glyph);
  vi.stubGlobal("document", {
    createElement: () => ({ textContent: "" }),
    head: { appendChild: (n: { textContent: string }) => added.push(n.textContent) },
  });
});
afterAll(() => vi.unstubAllGlobals());

describe("reward pictures", () => {
  const keys = Array.from(old.acts.keys());

  it("has the same pictures", () => {
    expect(iconActs.keys()).toEqual(keys);
    expect(keys.length).toBeGreaterThan(50);
    expect(iconActs.svg("nothing-called-this")).toBeNull();
  });

  it("draws each one the same, moving and still", () => {
    for (const key of keys) {
      expect(iconActs.svg(key), key).toBe(old.acts.svg(key));
      expect(iconActs.css(key), key).toBe(old.acts.css(key));
      expect(JSON.stringify(iconActs.stops(key)), key).toBe(JSON.stringify(old.acts.stops(key)));
      for (const t of [0, 0.07, 0.25, 0.5, 0.63, 0.91, 1]) expect(iconActs.frame(key, t), `${key} at ${t}`).toBe(old.acts.frame(key, t));
    }
  });

  it("adds each picture's style once", () => {
    for (const key of keys) {
      old.acts.svg(key);
      iconActs.svg(key);
    }
    expect(added.length).toBe(keys.length);
    expect(added).toEqual(old.added);
  });
});
