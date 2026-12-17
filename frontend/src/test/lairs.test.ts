// The ported boss lairs against the old scripts: every painting, part and screen placement is the same.
// @vitest-environment node
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { Lairs } from "@translated/art";

const read = (path: string) => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");

type Part = Record<string, unknown> & { move: string };
interface Painter {
  W: number;
  H: number;
  worlds: string[];
  parts(world: string): Part[];
  svg(world: string, layer?: string | number): string | null;
  view(w: number, h: number, pad: number, ratio: number): object;
  place(part: Part, w: number, h: number): object | null;
}

function loadOld(): Painter {
  const context: Record<string, unknown> = {};
  vm.createContext(context);
  vm.runInContext(["", "-a", "-b", "-c", "-d"].map(s => read(`js/lairs${s}.js`)).join("\n;\n") + "\nthis.lairs = Lairs;", context);
  return context.lairs as Painter;
}

const old = loadOld();
const fresh = Lairs as Painter;
const SCREENS: [number, number][] = [[1440, 900], [2560, 1080], [390, 844]];
// (numbers and words; the painting functions themselves are compared by what they draw)
const plain = (value: unknown) => JSON.stringify(value);

describe("boss lairs", () => {
  const worlds = Array.from(old.worlds);

  it("has the same places", () => {
    expect(fresh.worlds).toEqual(worlds);
    expect(worlds.length).toBe(21);
    expect(fresh.svg("nowhere")).toBeNull();
  });

  it("paints every layer the same, on every screen shape", () => {
    for (const world of worlds) {
      expect(fresh.svg(world, "back"), `${world} back`).toBe(old.svg(world, "back"));
      expect(fresh.svg(world, "still"), `${world} still`).toBe(old.svg(world, "still"));
      expect(plain(fresh.parts(world)), world).toBe(plain(old.parts(world)));
      old.parts(world).forEach((part, i) => {
        expect(fresh.svg(world, i), `${world} part ${i}`).toBe(old.svg(world, i));
        for (const [w, h] of SCREENS) expect(plain(fresh.place(fresh.parts(world)[i]!, w, h)), `${world} part ${i} at ${w}x${h}`).toBe(plain(old.place(part, w, h)));
      });
    }
    for (const [w, h] of SCREENS) expect(plain(fresh.view(w, h, 12, 1.25))).toBe(plain(old.view(w, h, 12, 1.25)));
  });
});
