// The ported boss icons and banners against the old script: every scene and every element it builds is the same.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BossLooks } from "@translated/art";

interface Looks {
  SCENES: Record<string, Record<string, unknown>>;
  icon(world: string, rarity: string): HTMLElement;
  banner(world: string, rarity: string): HTMLElement;
  burst(el: Element): void;
}

type Props = { class?: string; html?: string; text?: string; style?: Record<string, unknown>; [name: string]: unknown };
const U = {
  el(tag: string, props: Props = {}, ...children: (Node | null)[]) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
      if (name === "class") node.className = value as string;
      else if (name === "html") node.innerHTML = value as string;
      else if (name === "text") node.textContent = value as string;
      else if (name === "style") for (const [k, v] of Object.entries(value as object)) node.style.setProperty(k, String(v));
      else node.setAttribute(name, String(value));
    }
    node.append(...children.filter((c): c is Node => !!c));
    return node;
  },
};
const Bosses = {
  info: (world: string) => ({ arena: [world + "-a", world + "-b"], color: world + "-c" }),
  box: () => 'viewBox="0 0 240 240"',
  inner: (world: string) => `<g id="${world}"/>`,
  svg: (world: string) => `<svg viewBox="0 0 240 240" data-world="${world}"><path class="bz-sway"/><path class="bz-sway"/></svg>`,
};
let secretsOpen = false;
const Campaign = { secretOpen: () => secretsOpen };
const Sound = { play: () => {} };

let old: Looks;
const fresh = BossLooks as Looks;

beforeAll(() => {
  vi.stubGlobal("U", U);
  vi.stubGlobal("Bosses", Bosses);
  vi.stubGlobal("Campaign", Campaign);
  vi.stubGlobal("Sound", Sound);
  const source = readFileSync(resolve(__dirname, "../../../web/js/boss-looks.js"), "utf8");
  old = new Function(source + "\nreturn BossLooks;")() as Looks;
});
afterAll(() => vi.unstubAllGlobals());

// (a scene's drawings are functions or strings: compared by what they draw)
const drawn = (scene: Record<string, unknown>) => Object.entries(scene).map(([k, v]) => [k, typeof v === "function" ? (v as () => string)() : v]);

describe("boss looks", () => {
  it("has the same scenes, drawn the same", () => {
    expect(Object.keys(fresh.SCENES)).toEqual(Object.keys(old.SCENES));
    expect(Object.keys(old.SCENES).length).toBeGreaterThan(14);
    for (const world of Object.keys(old.SCENES)) expect(drawn(fresh.SCENES[world]!), world).toEqual(drawn(old.SCENES[world]!));
  });

  it("builds the same icons and banners, secrets hidden or found", { timeout: 60_000 }, () => {
    for (const open of [false, true]) {
      secretsOpen = open;
      for (const world of [...Object.keys(old.SCENES), "nobody"]) {
        const icon = fresh.icon(world, "rare"), oldIcon = old.icon(world, "rare");
        const banner = fresh.banner(world, "epic"), oldBanner = old.banner(world, "epic");
        expect(icon.outerHTML, `${world} icon`).toBe(oldIcon.outerHTML);
        expect(banner.outerHTML, `${world} banner`).toBe(oldBanner.outerHTML);
        fresh.burst(icon);
        old.burst(oldIcon);
        expect(icon.outerHTML, `${world} burst`).toBe(oldIcon.outerHTML);
      }
    }
  });
});
