// Every board color and highlight is painted: each has its pictures, letters read on it, and only the player's own
// choice (never Auto) holds a board still.
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
    for (const b of boards) for (const dir of ["img/bd", "img/bd/s"]) expect(existsSync(resolve(web, dir, slug(b.name) + ".webp")), `${dir} ${b.name}`).toBe(true);
  });
  it("gives every board letters that stand out from its squares", () => {
    for (const b of boards) expect(contrast(b.cell, b.ink), b.name).toBeGreaterThan(7);
  });
  const table = /const GEM = [\s\S]*?const MOVES = \{[\s\S]*?\n {4}\};/.exec(source)![0];
  const moves = new Function(`${table}; return MOVES;`)() as Record<string, string>;
  const parts = (line: string) => ({ itself: line.split(" ").filter(w => !w.includes(":")), pieces: line.split(" ").filter(w => w.includes(":")).map(w => w.split(":") as [string, string]) });

  it("moves every board, and every movement is one the stylesheet knows", () => {
    expect(Object.keys(moves).sort()).toEqual(boards.map(b => b.name).sort());
    for (const [name, line] of Object.entries(moves)) {
      const { itself, pieces } = parts(line);
      expect(pieces.length, name).toBeLessThanOrEqual(2);
      expect([...itself, ...pieces.map(p => p[0])].some(how => how !== "rest"), name).toBe(true);
      pieces.forEach(([how], i) => expect(css, `${name}: ${how}`).toMatch(new RegExp(`\\.${"bc"[i]}-${how} \\.${"bc"[i]}(?:, [^{]*)? \\{[^}]*animation:`)));
      for (const how of itself) expect(css, `${name}: ${how}`).toMatch(new RegExp(`\\.go-${how} \\.a \\{[^}]*animation:`));
    }
  });
  it("moves what the painting shows: nothing is added but a light or a shadow", () => {
    for (const [name, line] of Object.entries(moves)) parts(line).pieces.forEach(([, what], i) => {
      if (what !== "own") expect(["shade", "folds2", "shine"], name).toContain(what);
      const file = what === "own" ? `${slug(name)}-${"bc"[i]}` : "mv-" + what;
      for (const dir of ["img/bd", "img/bd/s"]) expect(existsSync(resolve(web, dir, file + ".webp")), `${dir} ${file}`).toBe(true);
    });
    // and no picture is left over that no board wears
    const night = ["NIGHT", "BRIGHT"].flatMap(list => JSON.parse(new RegExp(`const ${list} = (\\[[^\\]]*\\])`).exec(source)![1]!) as string[]);
    const worn = new Set(["mv-shade_n", ...Object.entries(moves).flatMap(([name, line]) => [slug(name), ...parts(line).pieces.map(([, what], i) => (what === "own" ? `${slug(name)}-${"bc"[i]}` : "mv-" + what))])]);
    for (const f of [...worn]) if (night.includes(f.replace(/-[bc]$/, ""))) worn.add(f + "-n");
    for (const f of worn) for (const dir of ["img/bd", "img/bd/s"]) expect(existsSync(resolve(web, dir, f + ".webp")), `${dir} ${f}`).toBe(true);
    for (const dir of ["img/bd", "img/bd/s"]) for (const f of readdirSync(resolve(web, dir))) if (f.endsWith(".webp")) expect(worn, `${dir}/${f}`).toContain(f.slice(0, -5));
  });
  it("never leaves a board waiting: what runs past has no pause at either end", () => {
    for (const name of ["cross", "drop", "rise", "fall", "spin", "field", "swing", "near", "floor", "fan", "drape", "swim"]) {
      const frames = new RegExp(`@keyframes bv-${name} \\{(.*)\\}`).exec(css)![1]!;
      expect(frames, name).not.toMatch(/\d+%, \d+% \{/);
    }
    expect(css).toMatch(/\.cl-board:not\(\.seen, \.bx-prize \*\) \.board-live i \{ animation: none/);
  });
  it("uses only pictures that exist", () => {
    for (const [, url] of css.matchAll(/url\((\/img\/lb\/[^)]+)\)/g)) expect(existsSync(resolve(web, "." + url)), url).toBe(true);
  });
  it("lets Reduce Flashing still the lightning and the neon", () => {
    expect(css).toMatch(/html\.less-flash :is\(\.b-hum \.b, \.c-hum \.c, \.c-bolt \.c\) \{ animation: none/);
  });
  it("has a picture for every highlight with no motion of its own", () => {
    const rows = [...(source + read("art/cosmetics.ts")).matchAll(/\["([^"]+)", "[curel]", "#\w{6}", "#\w{6}"\]/g)].map(m => m[1]!);
    expect(rows.length).toBe(39);
    const how = Object.fromEntries([...(/const TRAVEL[^{]*\{([\s\S]*?)\};/.exec(source)![1]!).matchAll(/"?([A-Z][A-Za-z ]*)"?: "(\w+) ([\d.]+)"/g)].map(m => [m[1]!, m[2]!]));
    const looks = readFileSync(resolve(web, "css/cosmetics.css"), "utf8");
    for (const name of rows) {
      expect(["fall", "leaf", "rise", "cross", "film"], name).toContain(how[name]);
      expect(looks).toContain(`@keyframes hl-${how[name] === "film" ? "film-x" : how[name]}`);
      for (const piece of ["", "-a"]) expect(existsSync(resolve(web, "img/hl/v", slug(name) + piece + ".webp")), name + piece).toBe(true);
    }
  });
  it("keeps Rising Tide's waves rolling from square to square, and no frame over them or Tsunami's", () => {
    expect(readFileSync(resolve(web, "css/cosmetics.css"), "utf8")).toMatch(/hl-tide 1\.9s [^}]*animation-delay: calc\(var\(--i/);
    expect(source).toMatch(/framed = h => FRAMED\.includes\(h\.rarity\) && !\["Rising Tide", "Tsunami"\]\.includes\(h\.name\)/);
  });
  it("gives repainted pictures a new address, so nobody sees an old one under new movement (node scripts/art-stamps.mjs)", async () => {
    const { FILES, CSS, line, stamps } = await import("../../scripts/art-stamps.mjs");
    expect(readFileSync(resolve(web, "..", CSS), "utf8")).toContain(`trail-square.webp?${stamps().fx}"`);
    for (const f of FILES) expect(readFileSync(resolve(web, "..", f), "utf8"), f).toContain(line());
  });
  it("plays Tsunami as one film of sixty-four pictures, at one pace in both files", () => {
    expect(source).toMatch(/const REELS = \["Tsunami"\]/);
    expect(source).toMatch(/Tsunami: "film 3\.2"/);
    expect(readFileSync(resolve(web, "css/cosmetics.css"), "utf8")).toMatch(/hl-film-x \.2s steps\(4\) infinite, hl-reel-y 3\.2s steps\(16\)/);
  });
  it("shows the small painting until the sharp one has arrived, and asks again for one that didn't", async () => {
    expect(css).toMatch(/\.board > \.bv-mat \{ --sheet-a: var\(--mat-a, var\(--tile-a\)\); --sheet-b: var\(--mat-b, var\(--tile-b\)\); --sheet-c: var\(--mat-c, var\(--tile-c\)\)/);
    const code = /const arrived = new Set[\s\S]*?\n {4}\}\n/.exec(source.replaceAll("\r\n", "\n"))![0].replace("new Set<string>()", "new Set()").replace(/: (any|string)\b/g, "");
    const asked: { onload(): void; onerror(): void; src: string }[] = [], later: (() => void)[] = [], worn: Record<string, string> = {};
    class Picture { onload() {} onerror() {} src = ""; constructor() { asked.push(this); } }
    const sharpen = new Function("Image", "setTimeout", `${code}; return sharpen;`)(Picture, (f: () => void) => later.push(f)) as (layer: object) => void;
    const layer = { dataset: { a: "/img/bd/sky.webp?1" }, style: { setProperty: (k: string, v: string) => { worn[k] = v; } } };
    sharpen(layer);
    expect(asked.map(p => p.src)).toEqual(["/img/bd/sky.webp?1"]);
    asked[0]!.onerror();
    expect(worn).toEqual({});
    later.shift()!();
    asked[1]!.onload();
    await Promise.resolve();
    expect(worn).toEqual({ "--mat-a": 'url("/img/bd/sky.webp?1")' });
    sharpen(layer);
    expect(asked.length, "one that's here isn't fetched again").toBe(2);
    expect(read("features/collection/see.ts")).toMatch(/board\.append\(layer\); api\.sharpen\?\.\(layer\)/);
  });
  it("ends a win effect's scene when its Preview closes, so the next solve doesn't wait for it", () => {
    for (const f of [resolve(__dirname, "../effects/fx.ts"), resolve(web, "js/fx.js")]) expect(readFileSync(f, "utf8"), f).toMatch(/function clear\(\) \{[^}]*WinStage\.stop\(\)/);
  });
  it("is held still only by the player's own choice, never by Auto", () => {
    expect(css).toMatch(/html\.still-boards \.board-live i \{ animation: none/);
    expect(css).not.toContain("calm-decor");
    expect(read("core/util.ts")).toMatch(/toggle\("still-boards", !detail\.decor && values\.performance !== "auto" \|\| values\.detailDecor === false\)/);
  });
});
