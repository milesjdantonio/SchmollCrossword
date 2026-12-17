// The ported companions and cover paintings against the old scripts: the same lines in the same order, and the same
// drawing commands on every canvas.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { Companions, CoverArt } from "@translated/art";

const old = (file: string, name: string) => new Function(readFileSync(resolve(__dirname, "../../../web/js/" + file), "utf8") + `\nreturn ${name};`)();

interface Mates {
  list: Record<string, unknown>;
  click(): string | null;
  greet(world: string): string | string[] | null;
  level(world: string, n: number): string | null;
  boss(world: string, kind: string): string | null;
  loreLeft(world: string): number;
}

afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Every companion's story from the start, with the same saved data and the same "random" numbers. */
function story(mates: Mates) {
  let saved: Record<string, number> = {}, n = 0, world = "";
  vi.spyOn(Math, "random").mockImplementation(() => ((n = (n * 31 + 17) % 101) / 101));
  vi.stubGlobal("U", { store: { get: () => ({ ...saved }), set: (_: string, v: Record<string, number>) => { saved = v; } }, view: () => "campaign" });
  vi.stubGlobal("Worlds", { get current() { return { id: world }; } });
  vi.stubGlobal("Campaign", { pageWon: () => true, pageOf: (w: string) => w });
  const heard: unknown[] = [];
  for (world of [...Object.keys(mates.list), "nowhere"]) {
    heard.push(mates.loreLeft(world), mates.greet(world), mates.greet(world));
    for (let i = 0; i < 16; i++) heard.push(mates.click());
    for (let level = 1; level <= 5; level++) heard.push(mates.level(world, level));
    for (const kind of ["before", "win", "lose", "during", "other"]) heard.push(mates.boss(world, kind));
    heard.push(mates.loreLeft(world));
  }
  return { heard, saved };
}

/** Every canvas made and everything drawn on it. */
function paint(art: { use(el: HTMLElement): void }) {
  const log: string[] = [];
  const recorder = (name: string): Record<string | symbol, unknown> => new Proxy({} as Record<string | symbol, unknown>, {
    get: (_, key) => (...args: unknown[]) => {
      log.push(`${name}.${String(key)}(${JSON.stringify(args)})`);
      return String(key).startsWith("create") ? recorder(name + ".gradient") : undefined;
    },
    set: (_, key, value) => { log.push(`${name}.${String(key)}=${typeof value === "string" || typeof value === "number" ? value : "(gradient)"}`); return true; },
  });
  let made = 0;
  const create = vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
    if (tag !== "canvas") throw new Error("unexpected " + tag);
    const id = ++made;
    return { set width(w: number) { log.push(`c${id} width ${w}`); }, set height(h: number) { log.push(`c${id} height ${h}`); },
      getContext: () => recorder("c" + id), toDataURL: () => "data:" + id };
  }) as typeof document.createElement);
  const set: string[] = [];
  const el = { style: { setProperty: (k: string, v: string) => set.push(k + ": " + v) } } as unknown as HTMLElement;
  art.use(el);
  art.use(el);                       // painted once
  create.mockRestore();
  return { log, set };
}

describe("companions", () => {
  it("tell the same stories", () => {
    const before = old("companions.js", "Companions") as Mates;
    const after = Companions as Mates;
    expect(after.list).toEqual(before.list);
    expect(story(after)).toEqual(story(before));
  });
});

describe("cover paintings", () => {
  it("draw the same", () => {
    const before = paint(old("cover-art.js", "CoverArt"));
    const after = paint(CoverArt as { use(el: HTMLElement): void });
    expect(before.log.length).toBeGreaterThan(2000);
    expect(before.set).toHaveLength(16);
    expect(after.set).toEqual(before.set);
    expect(after.log.join("\n")).toBe(before.log.join("\n"));
  });
});
