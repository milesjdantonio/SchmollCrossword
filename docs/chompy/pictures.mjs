// Draws the plush wardrobe pictures in docs/chompy: node docs/chompy/pictures.mjs web/js/hero.js <outdir>, then convert the SVGs
// to PNG (rsvg-convert). The wardrobe's layers are exposed to this script only, in memory; web/js/hero.js is not changed.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const [, , heroPath, out] = process.argv;
let src = readFileSync(heroPath, "utf8");
// expose the wardrobe's layers to this script only (the file itself is not changed)
src = src.replace("return { svg, inner, maker,", "return { __w: { wearBack, wearLegs, wearFront, wearOver, sleeve, SHAPES, SHIRTS, PANTS, SHIRT_HUES, PANT_HUES, PLUSHES, fix }, svg, inner, maker,");
const Hero = new Function("U", "Sound", "Quests", "Campaign", src + ";return Hero;")({}, {}, { owns: () => true }, { secretOpen: () => true });
const W = Hero.__w, CH = 12, S = W.SHAPES[CH];
const INK = "#2b2233";
const slug = n => n.toLowerCase().replace(/[^a-z]+/g, "-");
const wrap = (body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480">${bg ? `<rect width="240" height="240" fill="${bg}"/>` : ""}${body}</svg>`;
for (const d of ["clothes", "wearing", "outfits"]) mkdirSync(`${out}/${d}`, { recursive: true });
const files = [];
const put = (name, svg) => { writeFileSync(`${out}/${name}.svg`, svg); files.push(name); };
// a piece of clothing on its own: its layers with no body, outlined where it meets the body's edge
function piece(kind, i) {
  const look = W.fix({ body: CH, shirt: kind === "shirt" ? i : 0, pants: kind === "pants" ? i : 0, shirtColor: W.SHIRT_HUES[i] || "#fff", pantsColor: W.PANT_HUES[i] || "#fff" });
  const front = W.wearFront(look, S, "c").replace(/<path d="[^"]*" fill="none" stroke="#2b2233" stroke-width="4.5"[^>]*\/>$/, "");
  const from = kind === "shirt" ? S.shirtY : 182;
  const edge = `<defs><clipPath id="e"><rect x="0" y="${from - 6}" width="240" height="240"/></clipPath></defs><path d="${S.d}" fill="none" stroke="${INK}" stroke-width="4.5" clip-path="url(#e)"/>`;
  const legs = kind === "pants" ? W.wearLegs(look) : "";
  const arms = kind === "shirt" ? W.sleeve(look, { ...S, fin: undefined }, -1) + W.sleeve(look, { ...S, fin: undefined }, 1) : "";
  return wrap(`<g transform="${kind === "pants" ? (i === 2 ? "translate(120 120) scale(1.3) translate(-120 -172)" : "translate(120 120) scale(1.8) translate(-120 -199)") : "translate(120 120) scale(1.05) translate(-120 -125)"}">${kind === "shirt" ? W.wearBack(look, S) : ""}${arms}${front}${edge}${legs}${W.wearOver(look, S)}</g>`);
}
W.SHIRTS.forEach((n, i) => { if (!i) return; put(`clothes/shirt-${slug(n)}`, piece("shirt", i)); put(`wearing/chompy-in-${slug(n)}`, wrap(Hero.inner({ name: "Chompy", body: CH, top: 0, outfit: 0, item: 0, shirt: i, shirtColor: W.SHIRT_HUES[i] }, { still: true }))); });
W.PANTS.forEach((n, i) => { if (!i) return; put(`clothes/pants-${slug(n)}`, piece("pants", i)); put(`wearing/chompy-in-${slug(n)}`, wrap(Hero.inner({ name: "Chompy", body: CH, top: 0, outfit: 0, item: 0, pants: i, pantsColor: W.PANT_HUES[i] }, { still: true }))); });
const OUTFITS = [["office-day", 1, 1, 3, 1], ["dressed-up", 8, 7, 10, 0], ["beach", 3, 6, 0, 8], ["farm", 4, 2, 16, 13], ["cozy", 5, 5, 2, 12], ["game-day", 7, 3, 3, 0], ["school", 6, 1, 0, 2], ["weekend", 2, 3, 0, 0]];
for (const [name, sh, pa, top, item] of OUTFITS) put(`outfits/${name}`, wrap(Hero.inner({ name: "Chompy", body: CH, top, topColor: "#2f8fe0", outfit: 0, item, shirt: sh, shirtColor: W.SHIRT_HUES[sh], pants: pa, pantsColor: W.PANT_HUES[pa] }, { still: true })));
put("chompy", wrap(Hero.inner({ name: "Chompy", body: CH, top: 0, outfit: 0, item: 0 }, { still: true })));
W.PLUSHES.forEach((n, i) => put(`plush-${String(i).padStart(2, "0")}-${slug(n)}`, wrap(Hero.inner({ name: n, body: CH + i, top: 0, outfit: 0, item: 0 }, { still: true }), "#f3efe6")));
writeFileSync(`${out}/list.json`, JSON.stringify(files));
console.log(files.length);
