// The React Collection menu against the one in web/js/collection.js: the same tiles after the same presses.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { withMenu } from "./Menu";

const g = globalThis as any;
const script = (name: string, result: string) => new Function(readFileSync(resolve(__dirname, "../../../../web/js", name + ".js"), "utf8") + `\n;return ${result};`)();
let old: any, mine: any;

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {} }));
  document.body.innerHTML = `<div id="overlay"></div>`;
  vi.stubGlobal("Sound", { play: () => {} });
  vi.stubGlobal("FX", { toast: () => {}, burst: () => {}, ring: () => {} });
  vi.stubGlobal("Campaign", { coins: 500, spendCoins: () => true, betaUnlocked: false, secretOpen: () => false, anySecret: () => false });
  vi.stubGlobal("Bosses", { info: (w: string) => ({ name: "Boss " + w, color: "#123456", arena: ["#000", "#111"] }), svg: () => "<svg></svg>", inner: () => "", box: () => 'viewBox="0 0 240 240"' });
  vi.stubGlobal("BoardShows", { mini: () => document.createElement("span"), run: () => {} });
  vi.stubGlobal("TrailActs", { run: () => {} });
  Object.assign(g, script("glyphs", "{ Glyph }"));
  Object.assign(g, script("util", "{ U, Bus, Settings }"));
  for (const [file, name] of [["boss-looks", "BossLooks"], ["mate-looks", "MateLooks"], ["icon-acts", "IconActs"], ["cosmetics", "Cosmetics"]] as const) g[name] = script(file, name);
  old = script("collection", "Collection");
  mine = withMenu(script("collection", "Collection"));
});
afterAll(() => vi.unstubAllGlobals());

// tags, attributes and words; the numbers that keep one drawing's ids apart from another's are left out
function shape(node: Element): unknown {
  node.normalize();
  const attributes = [...node.attributes].map(a => `${a.name}=${a.name === "id" || a.value.includes("url(#") || a.name === "href" ? a.value.replace(/\d+/g, "") : a.value}`).sort();
  return [node.tagName, attributes, [...node.childNodes].map(c => (c.nodeType === 1 ? shape(c as Element) : c.textContent))];
}
const overlay = () => document.getElementById("overlay")!;
const press = (selector: string) => document.querySelector<HTMLElement>(selector)?.click();
const escape = async () => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await Promise.resolve();
};

// the tiles come a few each frame: wait until no more do
async function whole() {
  const count = () => document.querySelectorAll(".cl-tile").length;
  for (let last = count(), still = 0; still < 6;) {
    await new Promise(next => requestAnimationFrame(next));
    const now = count();
    still = now === last ? still + 1 : 0;
    last = now;
  }
}

async function visit(api: any, tab: string, presses: string[]) {
  localStorage.clear();
  api.open(tab);
  await whole();
  const seen = [shape(overlay())];
  for (const selector of presses) {
    press(selector);
    await whole();
    seen.push(shape(overlay()));
  }
  await escape();
  expect(overlay().children.length).toBe(0);
  return seen;
}

describe("the Collection menu", () => {
  for (const tab of ["icon", "banner", "colour", "letters", "effect", "trail", "highlight"]) {
    it(`draws ${tab} as before`, { timeout: 60000 }, async () => {
      const presses = [".coll-grid .btn.buy", ".coll-chip:last-child", ".coll-chip:first-child", ".coll-rarity:nth-child(3)", ".coll-rarity:first-child", ".ink-swatch:nth-of-type(3)"];
      const before = await visit(old, tab, presses);
      const after = await visit(mine, tab, presses);
      after.forEach((drawing, i) => expect(drawing, "after press " + i).toEqual(before[i]));
    });
  }

  it("closes on the backdrop and says so, with the close button focused first", async () => {
    let closed = 0;
    g.Bus.on("collection", () => closed++);
    mine.open("colour");
    expect(document.activeElement?.className).toBe("coll-close");
    document.querySelector(".coll-layer")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await Promise.resolve();
    expect(overlay().children.length).toBe(0);
    expect(closed).toBe(1);
  });
});
