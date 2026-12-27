// @vitest-environment jsdom
// Draws every part on every body with the old script and the new module, and works the editor the same way on both.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hero } from "./hero";

vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
const web = resolve(__dirname, "../../../../web/js");
const { U } = new Function(readFileSync(resolve(web, "util.js"), "utf8") + "\nreturn { U };")();
const source = readFileSync(resolve(web, "hero.js"), "utf8");

let log: unknown[] = [];
const note = (...a: unknown[]) => { log.push(a); };
let owned: string[] = [];
let open: string[] = [];
const stubs = {
  U: Object.assign(Object.create(U), { dialog: { open: () => note("open"), close: () => note("close"), top: () => true } }),
  Sound: { play: (n: string) => note("play", n) },
  Quests: { owns: (id: string) => owned.includes(id) },
  Campaign: { secretOpen: (w: string) => open.includes(w) },
};
type Api = typeof hero;
const loadOld = () => new Function(...Object.keys(stubs), source + ";return Hero;")(...Object.values(stubs)) as Api;
// both count their gradient ids from where they were loaded: a new copy of each for every comparison
const loadNew = async () => { vi.resetModules(); return (await import("./hero")).hero; };

const seeded = () => { let a = 5; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

beforeEach(() => {
  log = [];
  owned = [];
  open = [];
  for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { f(0); return 0; });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });

const KEYS = ["body", "eyes", "mouth", "face", "top", "outfit", "item", "shirt", "pants"] as const;
/** How many choices a part has: the first number fix() turns back into the default. */
function count(api: Api, key: (typeof KEYS)[number]) {
  const fallback = api.fix({})[key];
  let n = 0;
  while (api.fix({ [key]: n })[key] === n && (n === fallback || api.fix({ [key]: n })[key] !== fallback)) n++;
  return n;
}

describe("the hero", () => {
  it("offers the same names and lists", async () => {
    const old = loadOld(), made = await loadNew();
    expect(Object.keys(made).sort()).toEqual(Object.keys(old).sort());
    expect(made.COLORS).toEqual(old.COLORS);
    expect(made.ACCENTS).toEqual(old.ACCENTS);
    expect(made.GIFT_WORLDS).toEqual(old.GIFT_WORLDS);
    expect(made.QUEST_PARTS).toEqual(old.QUEST_PARTS);
    for (const w of [...old.GIFT_WORLDS, "classic", ""]) expect(made.giftNames(w)).toEqual(old.giftNames(w));
    for (const key of KEYS) expect(count(made, key)).toBe(count(old, key));
    expect(count(old, "top")).toBeGreaterThan(40);
  });

  it("draws every part on every body the same", async () => {
    const old = loadOld(), made = await loadNew();
    let drawn = 0;
    for (let body = 0; body < count(old, "body"); body++) {
      for (const key of KEYS.slice(1)) {
        for (let i = 0; i < count(old, key); i++) {
          const look = { body, [key]: i, color: old.COLORS[i % old.COLORS.length], topColor: old.ACCENTS[(i + body) % old.ACCENTS.length], outfitColor: old.ACCENTS[i % old.ACCENTS.length] };
          const a = old.inner(look), b = made.inner(look);
          if (a !== b) expect(b, `body ${body}, ${key} ${i}`).toBe(a);
          drawn++;
        }
      }
    }
    expect(drawn).toBeGreaterThan(1500);
    expect(made.svg(null)).toBe(old.svg(null));
    expect(made.svg({ name: "Pat" }, "big", { still: true })).toBe(old.svg({ name: "Pat" }, "big", { still: true }));
    expect(made.inner(undefined, { still: true })).toBe(old.inner(undefined, { still: true }));
  }, 30000);

  it("makes a saved look safe the same way, and picks the same random ones", async () => {
    const old = loadOld(), made = await loadNew();
    for (const look of [undefined, null, 7, "x", {}, { body: 99, eyes: -1, mouth: 1.5, face: "2", color: "red", topColor: "#ABCDEF", name: "  <b>Pät  O'Neil-Smith the third  " }, { name: "123" }, { name: null, extra: 1 }]) {
      expect(made.fix(look)).toEqual(old.fix(look));
    }
    expect(made.cleanName("a1b2<c>")).toBe(old.cleanName("a1b2<c>"));
    owned = ["hero-laurel", "hero-compass"];
    for (const beaten of [null, [], ["paper", "rain"], [...old.GIFT_WORLDS]]) {
      vi.spyOn(Math, "random").mockImplementation(seeded());
      const a = Array.from({ length: 40 }, () => old.random("Pat", beaten as never));
      vi.spyOn(Math, "random").mockImplementation(seeded());
      const b = Array.from({ length: 40 }, () => made.random("Pat", beaten as never));
      expect(b).toEqual(a);
    }
  });

  it("gives a plush for every boss: Chompy for Poseidon, and keeps each locked until its boss is beaten", async () => {
    const made = await loadNew();
    expect(made.giftNames("atlantis")).toEqual(["Coral Crown", "Pearl Necklace", "Conch Shell", "Chompy"]);
    for (const w of made.GIFT_WORLDS) expect(made.giftNames(w)).toHaveLength(4);
    expect(new Set(made.GIFT_WORLDS.map(w => made.giftNames(w)![3])).size).toBe(made.GIFT_WORLDS.length);
    vi.spyOn(Math, "random").mockImplementation(seeded());
    for (let i = 0; i < 300; i++) expect(made.random("Pat", ["paper"]).body).toBeLessThan(14);
    const seen = new Set(Array.from({ length: 400 }, () => made.random("Pat", ["atlantis"]).body));
    expect(seen.has(12)).toBe(true);
    expect([...seen].every(b => b <= 12)).toBe(true);
    // the wardrobe is only drawn on a plush
    const plain = (look: object) => made.inner(look, { still: true }).replace(/hero\d+/g, "hero");
    expect(plain({ body: 0, shirt: 1, pants: 1 })).toBe(plain({ body: 0 }));
    expect(made.inner({ body: 12, shirt: 1, pants: 1 })).toContain("clip-path");
  });

  async function edit(api: Api, options: Parameters<Api["maker"]>[0]) {
    log = [];
    document.body.innerHTML = "";
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockImplementation(seeded());
    let result: unknown = "open";
    void api.maker(options).then(v => { result = v; });
    const seen: string[] = [];
    const shot = () => seen.push(document.querySelector(".hero-maker")?.outerHTML ?? "(gone)");
    const press = (label: string) => { document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)?.click(); shot(); };
    const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>(".hm-actions button")].find(b => b.textContent === text);
    shot();
    for (const part of ["Body", "Eyes", "Mouth", "Face", "Hair and Hats", "Outfit", "Holding", "Shirt", "Pants"]) {
      press("Next " + part);
      press("Previous " + part);
      press("Previous " + part);
    }
    for (let i = 0; i < 8; i++) press("Next Body");          // as far as a fruit, which has no Colour row
    for (let i = 0; i < 25; i++) press("Next Hair and Hats");  // past the locked ones
    press("Hat Colour #3fbf5f");
    press("Outfit Colour #ffffff");
    const name = document.querySelector<HTMLInputElement>(".hm-input")!;
    name.value = "Z<3 ed";
    name.dispatchEvent(new Event("input"));
    shot();
    button("Surprise Me")!.click();
    shot();
    dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    await vi.advanceTimersByTimeAsync(300);
    shot();
    if (result === "open") {                                  // the first time, Escape does nothing
      button(options?.first ? "Let's Go" : "Save")!.click();
      await vi.advanceTimersByTimeAsync(300);
      shot();
    }
    vi.useRealTimers();
    return { seen, log, result };
  }

  it("works the editor the same", async () => {
    owned = ["hero-explorer"];
    open = ["rift"];
    const cases = [
      { first: true },
      { first: true, beaten: [] },
      { look: { name: "Pat", body: 6, top: 0, outfit: 0 }, beaten: ["paper", "garden", "squirrel"] },
      { look: { name: "Pat", color: "#7fd1ff" }, beaten: [...hero.GIFT_WORLDS] },
      { look: { name: "Chompy", body: 12, shirt: 1, pants: 2 }, beaten: [...hero.GIFT_WORLDS] },
      { look: { name: "Pat", body: 20, shirt: 5, pants: 0 }, beaten: ["paper", "atlantis"] },
    ];
    for (const options of cases) {
      const old = await edit(loadOld(), options);
      const made = await edit(await loadNew(), options);
      expect(made.log).toEqual(old.log);
      expect(made.result).toEqual(old.result);
      expect(made.seen.length).toBe(old.seen.length);
      // the preview's gradient ids count up from each copy's load, so both fresh copies agree
      made.seen.forEach((page, i) => { if (page !== old.seen[i]) expect(page, "step " + i).toBe(old.seen[i]); });
      expect(old.result).not.toBe("open");
    }
    const cancelled = await edit(await loadNew(), { look: {} });
    expect(cancelled.result).toBeNull();
  }, 60000);
});
