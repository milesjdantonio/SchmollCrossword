// Rewards stay sharp however large they're shown, and however they move.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Cosmetics as made } from "@translated/art";

const Cosmetics = made as Record<"icon" | "banner", (item: object, options: object) => HTMLElement> & { sharpen(host: Element): void };

const web = resolve(__dirname, "../../../web"), css = (file: string) => readFileSync(resolve(web, "css", file), "utf8");
const names = (dir: string) => readdirSync(resolve(web, dir)).filter(f => f.endsWith(".webp"));

describe("the lean toward the pointer", () => {
  it("never uses perspective on a picture with moving parts: the browser would draw them tiny and stretch them", () => {
    const rules = css("cosmetics.css").replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+\{[^{}]*perspective\([^{}]*\}/g) ?? [];
    // (a companion is one canvas, with nothing moving inside it)
    expect(rules.map(r => r.split("{")[0]!.trim())).toEqual([".mate .mt-cv"]);
    expect(css("boss-looks.css")).not.toMatch(/perspective\(/);
  });
});

describe("the big paintings", () => {
  it("exist for every banner, its moving parts, every backdrop and every icon's ground", () => {
    const missing = names("img/bn").filter(f => !f.endsWith("-s.webp") && !existsSync(resolve(web, "img/bn/big", f)));
    expect(missing).toEqual([]);
  });
  it("lie on every living board that's played on, and only small ones on a tile", () => {
    const sheets = [...css("living-boards.css").matchAll(/^(\.board > )?\.(bv-\w+) \{(.*)\}$/gm)].filter(m => m[3]!.includes("--sheet-a"));
    const small = sheets.filter(m => !m[1]), big = sheets.filter(m => m[1]);
    expect(small.length).toBeGreaterThan(10);
    expect(big.map(m => m[2])).toEqual(small.map(m => m[2]));
    for (const m of big) for (const [, path] of m[3]!.matchAll(/url\(\/(img\/lb\/big\/[^)]+)\)/g)) expect(existsSync(resolve(web, path!)), path).toBe(true);
  });

  describe("are fetched only when they're needed", () => {
    afterEach(() => vi.unstubAllGlobals());
    const el = (tag: string, props: Record<string, unknown> = {}, ...children: (Node | null)[]) => {
      const node = document.createElement(tag);
      for (const [name, value] of Object.entries(props)) {
        if (name === "class") node.className = String(value);
        else if (name === "style") for (const [k, v] of Object.entries(value as object)) node.style.setProperty(k, String(v));
      }
      node.append(...children.filter((c): c is Node => !!c));
      return node;
    };
    async function shown(width: number, item: object, kind: "icon" | "banner") {
      const asked: string[] = [];
      vi.stubGlobal("devicePixelRatio", 2);
      vi.stubGlobal("U", { el });
      vi.stubGlobal("Glyph", { svg: () => "<svg></svg>" });
      vi.stubGlobal("Image", class { set src(v: string) { asked.push(v); this.at = v; } get src() { return this.at; } at = ""; decode() { return Promise.resolve(); } });
      const picture = Cosmetics[kind](item, { live: true });
      Object.defineProperty(picture, "offsetWidth", { value: width });
      const host = document.createElement("div");
      host.append(picture);
      Cosmetics.sharpen(host);
      await Promise.resolve(); await Promise.resolve();
      return { asked, picture };
    }
    const rain = { id: "x", name: "Rainy Night", rarity: "r", a: "#000" }, acorn = { id: "y", name: "Acorn", glyph: "acorn", rarity: "c", a: "#000", b: "#111" };
    it("a tile keeps the small one", async () => {
      expect((await shown(229, rain, "banner")).asked).toEqual([]);
      expect((await shown(84, acorn, "icon")).asked).toEqual([]);
    });
    it("a preview gets the painting and every part that moves", async () => {
      const { asked, picture } = await shown(1000, rain, "banner");
      expect(asked).toContain("/img/bn/big/rainy-night.webp");
      expect(asked.length).toBe(1 + picture.querySelectorAll(".bn-l:not(.mv-sweep)").length);
      expect(picture.style.getPropertyValue("--whole")).toContain("/big/");
      expect((await shown(300, acorn, "icon")).asked).toEqual(["/img/bn/big/i-acorn.webp"]);
    });
  });
});
