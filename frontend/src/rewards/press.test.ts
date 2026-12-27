// Every reward picture has a press of its own: an act that plays once and ends as it began, and what comes off it.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { actOf, compile, type Item, type Part } from "./icon-acts";
import { MODELS } from "./models";
import { BANNER_PRESSES, BOSS_HITS, ICON_PRESSES, IDLE, MATE_SAY, mateBits, type Beat, type Bits } from "./presses";
import { iconModels, press } from "./press";

const read = (path: string) => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");
let glyph: { shapes(key: string): Part[]; has(text: string): boolean }, cosmetics: { ICONS: { glyph: string }[]; BANNERS: { name: string }[]; BOSS_WORLDS: [string][]; MATE_WORLDS: [string][] };
beforeAll(() => {
  const el = (tag: string, props: { class?: string } = {}) => { const node = document.createElement(tag); if (props.class) node.className = props.class; return node; };
  vi.stubGlobal("U", { el, motion: () => "full" });
  glyph = new Function(read("js/glyphs.js") + "\nreturn Glyph;")();
  vi.stubGlobal("Glyph", glyph);
  cosmetics = new Function(read("js/cosmetics.js") + "\nreturn Cosmetics;")();
});

const SETS = ["click", "select", "switch", "toggle", "tick", "back", "pluck", "confirm", "maximize", "minimize", "error", "open", "drop", "glass", "scroll", "bong"];
const SHAPES = ["rect", "circle", "pixel", "star", "spark", "petal", "flake", "leaf", "acorn", "bubble", "text", "drop", "flame", "meteor", "bolt", "mist", "glint", "coin", "ribbon"];
const checkBits = (bits: Bits, what: string) => {
  expect(SHAPES, what).toContain(bits.shape);
  expect(bits.colors.length, what).toBeGreaterThan(0);
  if (bits.shape === "text") expect(bits.text, what).toBeTruthy();
};
const checkBeats = (beats: Beat[], what: string) => {
  expect(beats.some(b => b.bits), `${what} throws something`).toBe(true);
  expect(beats.some(b => b.say), `${what} is heard`).toBe(true);
  expect(Math.min(...beats.map(b => b.at)), `${what} starts at once`).toBeLessThanOrEqual(16);
  for (const b of beats) {
    expect(b.at, what).toBeLessThan(100);
    if (b.bits) checkBits(b.bits, what);
    if (b.say) expect(SETS, what).toContain(b.say[0]);
  }
};
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

describe("presses", () => {
  it("has one for every icon, banner, boss and companion", () => {
    expect(Object.keys(ICON_PRESSES).sort()).toEqual([...new Set(cosmetics.ICONS.map(i => i.glyph))].sort());
    expect(Object.keys(BANNER_PRESSES).sort()).toEqual(cosmetics.BANNERS.map(b => slug(b.name)).sort());
    expect(Object.keys(BOSS_HITS).sort()).toEqual(cosmetics.BOSS_WORLDS.map(b => b[0]).sort());
    expect(Object.keys(MATE_SAY).sort()).toEqual(cosmetics.MATE_WORLDS.map(b => b[0]).sort());
  });

  it("moves at once and ends as it began, with parts the picture has", () => {
    for (const [key, p] of Object.entries(ICON_PRESSES)) {
      checkBeats(p.beats, key);
      if (!p.act) continue;
      const items = p.act(), art = MODELS[key] ?? glyph.shapes(key);
      const { svg, css } = compile(key, items, art, null, true);
      expect(svg, key).not.toMatch(/NaN|undefined/);
      expect(css, key).not.toMatch(/NaN|undefined|infinite/);
      const early = compile(key, items, art, 0.12).svg, first = compile(key, items, art, 0).svg;
      expect(early, `${key} moves within the first moments`).not.toBe(first);
      // nothing drawn at rest is missing, or out of place, once it's over
      const seen = (markup: string) => markup.replace(/<g transform="[^"]*" opacity="0">.*?<\/g>/g, "").match(/<path/g)?.length;
      expect(seen(compile(key, items, art, 1).svg), key).toBe(seen(first));
    }
  });

  it("draws every part the picture shows at rest during its press", () => {
    const used = (items: Item[]): number[] => items.flatMap(i => typeof i === "number" ? [i] : Array.isArray(i) ? [] : used(i.kids));
    for (const [key, p] of Object.entries(ICON_PRESSES)) {
      if (!p.act || key === "robotArm") continue;                       // (robotArm draws itself afresh)
      const pressed = new Set(used(p.act()));
      for (const part of used(IDLE[key]?.() ?? actOf(key)!)) expect(pressed.has(part), `${key} part ${part}`).toBe(true);
    }
  });

  it("gives every redrawn icon an idle act that fits its parts", () => {
    for (const key of Object.keys(MODELS)) {
      const items = IDLE[key]?.() ?? actOf(key);
      expect(items, key).toBeTruthy();
      expect(iconModels.svg(key), key).toMatch(/^<svg class="glyph ia/);
    }
    expect(iconModels.svg("nothing-called-this")).toBeNull();
  });

  it("throws things that can be drawn", () => {
    for (const [name, p] of Object.entries(BANNER_PRESSES)) checkBeats(p.beats, name);
    for (const [world, hit] of Object.entries(BOSS_HITS)) hit.bits.forEach(b => checkBits(b, world));
    for (const kind of ["spark", "star", "dot", "acorn", "candy", "bubble", "flake", "drop", "feather", "popcorn", "pixel", "bolt", "gear", "page", "glow", "pearl", "ember"]) checkBits(mateBits(kind, ["#fff"]), kind);
  });

  it("plays, starts again on another press, and puts the picture back", () => {
    vi.useFakeTimers();
    const burst = vi.fn(), sample = vi.fn(), play = vi.fn();
    vi.stubGlobal("FX", { burst, ring: vi.fn(), anchor: () => () => {} });
    vi.stubGlobal("Sound", { sample, play });
    const el = document.createElement("span"); el.className = "pi"; el.dataset.art = "lemon";
    el.innerHTML = `<span class="pi-art">${iconModels.svg("lemon")}</span>`;
    document.body.append(el);
    const rest = el.innerHTML, same = (x: string) => x;
    press.play(el, same);
    expect(el.classList.contains("ult")).toBe(true);
    expect(el.innerHTML).not.toBe(rest);
    vi.advanceTimersByTime(600);
    press.play(el, same);
    vi.advanceTimersByTime(ICON_PRESSES.lemon.ms - 100);
    expect(el.classList.contains("ult")).toBe(true);                     // (the second press is still going)
    vi.advanceTimersByTime(200);
    expect(el.classList.contains("ult")).toBe(false);
    expect(el.innerHTML).toBe(rest);
    expect(burst).toHaveBeenCalled();
    // gone from the page: nothing more is thrown
    press.play(el, same); el.remove(); burst.mockClear(); vi.advanceTimersByTime(3000);
    expect(burst).not.toHaveBeenCalled();
    // reduced motion: nothing moves and nothing is thrown
    vi.stubGlobal("U", { motion: () => "still" });
    document.body.append(el); press.play(el, same);
    expect(el.classList.contains("ult")).toBe(false);
    expect(burst).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
