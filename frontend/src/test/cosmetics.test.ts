// The ported player icons and banners against the old script: the same lists, and every one built the same.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Cosmetics } from "@translated/art";

type Item = Record<string, unknown>;
interface Set_ {
  ICONS: Item[];
  BANNERS: Item[];
  BOSS_WORLDS: unknown[];
  icon(item: Item | null, options?: object): HTMLElement;
  banner(item: Item | null, options?: object): HTMLElement;
  burst(el: Element): void;
  [list: string]: unknown;
}

type Props = Record<string, unknown>;
const el = (tag: string, props: Props = {}, ...children: (Node | null)[]) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === "class") node.className = value as string;
    else if (name === "html") node.innerHTML = value as string;
    else if (name === "style") for (const [k, v] of Object.entries(value as object)) node.style.setProperty(k, String(v));
    else node.setAttribute(name, String(value));
  }
  node.append(...children.filter((c): c is Node => !!c));
  return node;
};
const picture = (kind: string) => (what: string) => el("span", { class: `${kind} ${what}` });

let old: Set_;
const fresh = Cosmetics as Set_;

beforeAll(() => {
  vi.stubGlobal("U", { el });
  vi.stubGlobal("Glyph", { svg: (key: string) => `<svg data-glyph="${key}"></svg>` });
  vi.stubGlobal("IconActs", { svg: (key: string) => (key.length % 2 ? `<svg class="ia" data-act="${key}"></svg>` : null) });
  vi.stubGlobal("BossLooks", { icon: picture("boss-icon"), banner: picture("boss-banner"), burst: () => {} });
  vi.stubGlobal("MateLooks", { icon: picture("mate-icon"), banner: picture("mate-banner"), burst: () => {} });
  vi.stubGlobal("Sound", { play: () => {} });
  old = new Function(readFileSync(resolve(__dirname, "../../../web/js/cosmetics.js"), "utf8") + "\nreturn Cosmetics;")() as Set_;
});
afterAll(() => vi.unstubAllGlobals());

const same = (a: HTMLElement, b: HTMLElement, what: string) => expect(a.outerHTML, what).toBe(b.outerHTML);

describe("cosmetics", () => {
  it("has the same lists", () => {
    for (const name of ["TRAIL_ACTS", "SHOW_FX", "ICON_PLAY", "BANNER_ART", "ICONS", "BOSS_WORLDS", "MATE_WORLDS", "BANNERS", "LETTERS", "HIGHLIGHTS", "EFFECTS", "TRAILS"]) {
      expect(JSON.stringify(fresh[name]), name).toBe(JSON.stringify(old[name]));
    }
  });

  it("builds every icon and banner the same, and bursts the same", { timeout: 60_000 }, () => {
    expect(old.ICONS.length).toBeGreaterThan(40);
    const items: [string, Item | null][] = [
      ...old.ICONS.map((x): [string, Item] => ["icon", { ...x, id: "i", rarity: x.r }]),
      ...old.BANNERS.map((x): [string, Item] => ["banner", { ...x, id: "b", rarity: x.r }]),
      ["icon", null], ["banner", null],
      ["icon", { id: "x", boss: "paper", rarity: "e" }], ["banner", { id: "x", boss: "paper", rarity: "e" }],
      ["icon", { id: "x", mate: "paper", rarity: "r" }], ["banner", { id: "x", mate: "paper", rarity: "r" }],
    ];
    for (const [kind, item] of items) {
      for (const live of [false, true]) {
        const make = (set: Set_) => (kind === "icon" ? set.icon(item, { live }) : set.banner(item, { live }));
        const a = make(fresh), b = make(old);
        same(a, b, `${kind} ${JSON.stringify(item)}`);
        fresh.burst(a);
        old.burst(b);
        same(a, b, `${kind} burst ${JSON.stringify(item)}`);
      }
    }
  });
});
