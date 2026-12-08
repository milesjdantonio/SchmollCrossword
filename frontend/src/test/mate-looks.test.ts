// The ported companion icons against the old script: the same list, the same elements, the same drawing commands, and
// the same things listened for as it starts.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startMateLooks } from "@translated/art";

type Mate = HTMLElement & { _mate: { w: number; h: number; cv: HTMLElement; popAt: number | null } };
interface Looks {
  MATES: Record<string, unknown>;
  icon(world: string, rarity?: string): Mate;
  banner(world: string, rarity?: string): Mate;
  paint(el: Mate, now?: number): void;
}

const log: string[] = [];
const context = (): unknown => new Proxy({ getTransform: () => ({ a: 1.5 }) } as Record<string | symbol, unknown>, {
  get: (known, key) => (key in known ? known[key] : (...args: unknown[]) => {
    log.push(`${String(key)}(${args.map(a => (typeof a === "object" ? "(object)" : String(a))).join(",")})`);
    return String(key).startsWith("create") ? context() : undefined;
  }),
  set: (_, key, value) => { log.push(`${String(key)}=${typeof value === "object" ? "(object)" : String(value)}`); return true; },
});

const el = (tag: string, props: Record<string, unknown> = {}, ...children: Node[]) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === "class") node.className = value as string;
    else if (name === "style") for (const [k, v] of Object.entries(value as object)) node.style.setProperty(k, String(v));
    else node.setAttribute(name, String(value));
  }
  node.append(...children);
  return node;
};

const heard: string[] = [];
let old: Looks, fresh: Looks, oldHeard: string[], freshHeard: string[];

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context()) as never);
  vi.stubGlobal("U", { el, motion: () => "full", pacer: (fps: number) => { heard.push("pacer " + fps); return () => true; } });
  vi.stubGlobal("Settings", { on: () => heard.push("settings") });
  vi.stubGlobal("Worlds", { byId: new Proxy({}, { get: (_, id) => ({ mascot: { draw: () => log.push("mascot " + String(id)) } }) }) });
  vi.stubGlobal("Campaign", { secretOpen: (w: string) => w !== "cave" });
  vi.stubGlobal("Sound", { play: () => {} });
  const listen = vi.spyOn(document, "addEventListener").mockImplementation((type: string) => { heard.push(type); });
  const source = readFileSync(resolve(__dirname, "../../../web/js/mate-looks.js"), "utf8");
  old = new Function(source + "\nreturn MateLooks;")() as Looks;
  oldHeard = heard.splice(0);
  fresh = startMateLooks() as Looks;
  freshHeard = heard.splice(0);
  listen.mockRestore();
});
afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** One companion's element and everything painted for it, still and moving. */
function shown(looks: Looks, world: string, kind: "icon" | "banner") {
  const mate = looks[kind](world, "e");
  const markup = mate.outerHTML;
  log.length = 0;
  Object.assign(mate._mate, kind === "icon" ? { w: 80, h: 80 } : { w: 420, h: 96 });
  looks.paint(mate);
  for (const now of [100, 1500, 2600, 3900]) looks.paint(mate, now);
  return { markup, drawn: log.splice(0).join("\n") };
}

describe("companion icons", () => {
  it("listens and paces the same as it starts", () => {
    expect(oldHeard).toContain("settings");
    expect(freshHeard).toEqual(oldHeard);
  });

  it("builds and paints every companion the same", () => {
    expect(JSON.stringify(fresh.MATES)).toBe(JSON.stringify(old.MATES));
    const worlds = Object.keys(old.MATES);
    expect(worlds.length).toBe(21);
    for (const world of worlds) {
      for (const kind of ["icon", "banner"] as const) {
        const a = shown(fresh, world, kind), b = shown(old, world, kind);
        expect(b.drawn.length, world).toBeGreaterThan(20);
        expect(a.markup, `${world} ${kind}`).toBe(b.markup);
        expect(a.drawn, `${world} ${kind}`).toBe(b.drawn);
      }
    }
  });
});
