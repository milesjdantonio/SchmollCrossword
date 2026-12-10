import { createCanvas, loadImage } from "@napi-rs/canvas"; import { writeFileSync, readdirSync } from "node:fs";
// usage: node sheet.mjs dir kind size out world1 world2 ... ; one row per world, one column per time
const [dir, kind, size, out, ...worlds] = process.argv.slice(2);
const times = kind === "ko" ? [300, 900, 1800, 3000] : [700, 2000, 3600, 5600, 8000];
const cw = size === "wide" ? 400 : 150, ch = size === "wide" ? 225 : 260;
const c = createCanvas(cw * times.length, ch * worlds.length), g = c.getContext("2d");
for (const [r, w] of worlds.entries()) for (const [i, t] of times.entries()) { try { const im = await loadImage(`${dir}/${kind}-${w}-${size}-${t}.png`); g.drawImage(im, i * cw, r * ch, cw, ch); } catch { } }
writeFileSync(out, c.toBuffer("image/png"));
