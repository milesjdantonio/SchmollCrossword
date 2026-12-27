// The full-screen preview: tries a look on, saves nothing until it's used or bought, and closes on its own.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { withSee } from "./see";

const g = globalThis as any;
const script = (name: string, result: string) => new Function(readFileSync(resolve(__dirname, "../../../../web/js", name + ".js"), "utf8") + `\n;return ${result};`)();
let api: any, coins = 0, motion = "full";
const spend = vi.fn((price: number) => { if (coins < price) return false; coins -= price; return true; });
const wins = vi.fn();

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {} }));
  document.body.innerHTML = `<div id="app"></div><div id="overlay"></div>`;
  vi.stubGlobal("Sound", { play: () => {} });
  vi.stubGlobal("FX", { toast: vi.fn(), burst: () => {}, ring: () => {}, clear: () => {} });
  vi.stubGlobal("Campaign", { coins: 0, spendCoins: spend, betaUnlocked: false, secretOpen: () => false, anySecret: () => false });
  vi.stubGlobal("Bosses", { info: (w: string) => ({ name: "Boss " + w, color: "#123456", arena: ["#000", "#111"] }), svg: () => "<svg></svg>", inner: () => "", box: () => 'viewBox="0 0 240 240"' });
  vi.stubGlobal("BoardShows", { mini: () => document.createElement("span"), run: () => {} });
  vi.stubGlobal("TrailActs", { run: () => {} });
  Object.assign(g, script("glyphs", "{ Glyph }"));
  Object.assign(g, script("util", "{ U, Bus, Settings }"));
  for (const [file, name] of [["boss-looks", "BossLooks"], ["mate-looks", "MateLooks"], ["icon-acts", "IconActs"], ["cosmetics", "Cosmetics"]] as const) g[name] = script(file, name);
  api = withSee(script("collection", "Collection"));
  api.winAt = wins;
});
beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  coins = 0; motion = "full";
  spend.mockClear(); wins.mockClear();
  vi.spyOn(g.U, "motion").mockImplementation(() => motion);
});
afterEach(() => { key("Escape"); vi.useRealTimers(); vi.restoreAllMocks(); });
afterAll(() => vi.unstubAllGlobals());

const layer = () => document.querySelector<HTMLElement>(".see");
const key = (name: string) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const title = () => layer()?.querySelector("h2")?.textContent;
const letters = () => [...document.querySelectorAll(".see .ltr")].map(e => e.textContent).join("");
const first = (kind: string, priced: boolean) => (Object.values(api.ITEMS) as any[]).find(x => x.kind === kind && !!api.PRICE[x.rarity] === priced && !api.owns(x.id));
const kinds = ["icon", "banner", "colour", "letters", "effect", "trail", "highlight"];

describe("the full-screen preview", () => {
  it("opens for every reward there is", { timeout: 60000 }, () => {
    for (const x of Object.values(api.ITEMS) as any[]) {
      if (!kinds.includes(x.kind)) throw new Error(`${x.id} is a kind the preview doesn't know: ${x.kind}`);
      api.see.open(x.id);
      expect(title()).toBe(x.name);
      expect(layer()!.querySelector(x.kind === "icon" || x.kind === "banner" ? ".see-big" : ".try-board"), x.id).toBeTruthy();
    }
  });

  it("tries a look on without saving it", () => {
    for (const kind of kinds) {
      const before = api.equipped(kind), saved = localStorage.getItem("schmoll.rewards");
      api.see.open(first(kind, false).id);
      expect(api.equipped(kind)).toBe(first(kind, false).id);
      key("Escape");
      expect(layer()).toBeNull();
      expect(api.equipped(kind)).toBe(before);
      expect(localStorage.getItem("schmoll.rewards")).toBe(saved);
    }
  });

  it("types the puzzle, solves it and plays the win", async () => {
    api.see.open(first("effect", false).id);
    await vi.advanceTimersByTimeAsync(3000);
    expect(letters()).toBe("KIWIINERTSNAKESEVENREDS");
    expect(wins).toHaveBeenCalledTimes(1);
    key("Escape");
    await vi.advanceTimersByTimeAsync(20000);
    expect(wins).toHaveBeenCalledTimes(1);
  });

  it("holds still with reduced motion", async () => {
    motion = "still";
    api.see.open(first("effect", false).id);
    await vi.advanceTimersByTimeAsync(20000);
    expect(letters()).toBe("KIWIINERTSNAKESEVENREDS");
    expect(wins).not.toHaveBeenCalled();
  });

  it("goes round the looks on the page with the arrow keys", () => {
    const ids = (Object.values(api.ITEMS) as any[]).filter(x => x.kind === "trail").slice(0, 3).map(x => x.id);
    api.see.open(ids[0], ids);
    key("ArrowLeft");
    expect(title()).toBe(api.ITEMS[ids[2]].name);
    key("ArrowRight"); key("ArrowRight");
    expect(title()).toBe(api.ITEMS[ids[1]].name);
  });

  it("buys and wears a look, once, and only with enough coins", () => {
    const x = first("colour", true), changed = vi.fn(), buy = () => layer()!.querySelector<HTMLElement>(".btn.buy");
    api.see.open(x.id, [x.id], changed);
    buy()!.click();
    expect(api.owns(x.id)).toBe(false);
    expect(changed).not.toHaveBeenCalled();
    coins = 100000;
    buy()!.click();
    expect(api.owns(x.id)).toBe(true);
    expect(coins).toBe(100000 - api.PRICE[x.rarity]);
    expect(buy()).toBeNull();
    expect(layer()!.textContent).toContain("In Use");
    expect(changed).toHaveBeenCalledTimes(1);
    key("Escape");
    expect(api.equipped("colour")).toBe(x.id);
  });
});
