// Every board color and highlight is painted: each has its pictures, letters read on it, and only the player's own
// choice (never Auto) holds a board still.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const web = resolve(__dirname, "../../../web"), read = (p: string) => readFileSync(resolve(__dirname, "..", p), "utf8");
const source = read("core/collection.ts"), css = readFileSync(resolve(web, "css/living-boards.css"), "utf8");
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const boards = [...source.matchAll(/\["([^"]+)", "(Classics|Gems|Metals|Nature|Sweets|Retro|Legends)", "\w", "(#\w{6})", "(#\w{6})", "(#\w{6})"\]/g)].map(m => ({ name: m[1]!, cell: m[3]!, grid: m[4]!, ink: m[5]! }));

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe("painted boards", () => {
  it("has a picture for every plain board, one for its tile and one to play on", () => {
    expect(boards.length).toBe(100);
    for (const b of boards) for (const dir of ["img/lm", "img/lm/s"]) expect(existsSync(resolve(web, dir, slug(b.name) + ".webp")), `${dir} ${b.name}`).toBe(true);
  });
  it("gives every board letters that stand out from its squares", () => {
    for (const b of boards) expect(contrast(b.cell, b.ink), b.name).toBeGreaterThan(7);
  });
  it("moves every board the way the thing it's made of would", () => {
    const table = /const GEM = [\s\S]*?const MOVES = \{[\s\S]*?\n {4}\};/.exec(source)![0];
    const moves = new Function(`${table}; return MOVES;`)() as Record<string, string>;
    expect(Object.keys(moves).sort()).toEqual(boards.map(b => b.name).sort());
    for (const [name, line] of Object.entries(moves)) {
      const sheets = line.split(" ").filter(w => w.includes(":")), itself = line.split(" ").filter(w => !w.includes(":"));
      expect(sheets.length, name).toBeLessThanOrEqual(2);
      sheets.forEach((w, i) => {
        const [how, what] = w.split(":");
        expect(existsSync(resolve(web, `img/lm/mv-${what}.webp`)), `${name}: ${what}`).toBe(true);
        expect(css, `${name}: ${how}`).toMatch(new RegExp(`\\.${"bc"[i]}-${how} \\.${"bc"[i]}(?:, [^{]*)? \\{[^}]*animation:`));
      });
      for (const w of itself) expect(css, `${name}: ${w}`).toMatch(new RegExp(`\\.go-${w} \\.[ac] \\{[^}]*animation:`));
    }
  });
  it("never leaves a board waiting: what passes over it has no pause at either end", () => {
    for (const name of ["cross", "drop", "rise", "fall", "spin", "flow", "field", "tilt", "wind", "near"]) {
      const frames = new RegExp(`@keyframes bv-${name} \\{(.*)\\}`).exec(css)![1]!;
      expect(frames, name).not.toMatch(/\d+%, \d+%/.exec(frames)?.[0] === "0%, 100%" ? /(?!)/ : /\d+%, \d+%/);
    }
    expect(css).toMatch(/\.cl-board:not\(\.seen, \.bx-prize \*\) \.board-live i \{ animation: none/);
  });
  it("uses only pictures that exist", () => {
    for (const [, what] of /const NIGHT = \[(.*)\]/.exec(source)![1]!.matchAll(/"(\w+)"/g)) expect(existsSync(resolve(web, `img/lm/mv-${what}_n.webp`)), what).toBe(true);
    for (const [, url] of css.matchAll(/url\((\/img\/l[mb]\/[^)]+)\)/g)) expect(existsSync(resolve(web, "." + url)), url).toBe(true);
  });
  it("has a picture for every highlight with no motion of its own", () => {
    const rows = [...(source + read("art/cosmetics.ts")).matchAll(/\["([^"]+)", "[curel]", "#\w{6}", "#\w{6}"\]/g)].map(m => m[1]!);
    expect(rows.length).toBe(37);
    for (const name of rows) expect(existsSync(resolve(web, "img/hl/m", slug(name) + ".webp")), name).toBe(true);
  });
  it("is held still only by the player's own choice, never by Auto", () => {
    expect(css).toMatch(/html\.still-boards \.board-live i \{ animation: none/);
    expect(css).not.toContain("calm-decor");
    expect(read("core/util.ts")).toMatch(/toggle\("still-boards", !detail\.decor && values\.performance !== "auto" \|\| values\.detailDecor === false\)/);
  });
});
