import { createCanvas, loadImage } from "@napi-rs/canvas"; import { writeFileSync, readdirSync } from "node:fs";
// usage: node sheet2.mjs dir prefix out cellW cellH cols  -> every file starting with prefix, sorted by time
const [dir, prefix, out, cw, ch, cols] = process.argv.slice(2);
const files = readdirSync(dir).filter(f => f.startsWith(prefix)).sort((a, b) => Number(a.match(/-(\d+)\.png$/)[1]) - Number(b.match(/-(\d+)\.png$/)[1]));
const rows = Math.ceil(files.length / cols), c = createCanvas(cw * cols, ch * rows), g = c.getContext("2d");
for (const [i, f] of files.entries()) { const im = await loadImage(`${dir}/${f}`); g.drawImage(im, (i % cols) * cw, Math.floor(i / cols) * ch, +cw, +ch); }
writeFileSync(out, c.toBuffer("image/png")); console.log(files.length);
