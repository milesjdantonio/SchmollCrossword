import { createCanvas, Path2D } from "@napi-rs/canvas";
import vm from "node:vm"; import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const REPO = "C:/Users/miles/dev/SchmollCrossword-ux/";
const out = process.argv[2]; const only = process.argv.slice(3); mkdirSync(out, { recursive: true });
class OC { constructor(w, h) { return createCanvas(w, h); } }
const win = { OffscreenCanvas: OC, Path2D, performance, console, Math, Object, Array, Uint8Array, Uint8ClampedArray, Float32Array, Int32Array, Number, String, JSON, Set, Map };
win.window = win; win.self = win; win.document = { createElement: () => createCanvas(1, 1) };
vm.createContext(win);
for (const f of ["web/js/atlas-map.js", "web/js/atlas-paint.js", "web/js/isle-paint.js"]) vm.runInContext(readFileSync(REPO + f, "utf8"), win, { filename: f });
const IP = win.IslePaint;
const GROUND = { paper: "#f6f1e2", garden: "#b9d98c", squirrel: "#e2b06a", hollow: "#c98f4e", candy: "#f6c6dc", ocean: "#ecdca8", atlantis: "#bfe6ee", snow: "#eef3f8", rain: "#c4cdbc", sky: "#cfe2bc", desert: "#ecd08f", dunes: "#e2b66c", carnival: "#c6e09a", arcade: "#cdbbe6", overdrive: "#c9808e", library: "#bcb0a8", robot: "#bfc3ca", volcano: "#8a6a5a", cave: "#7a5a4a", space: "#2a2a4a", rift: "#4a3a6a" };
const worlds = only.length ? only : Object.keys(GROUND).filter(w => w !== "overdrive");
const road = []; for (let i = 0; i <= 40; i++) { const t = i / 40; road.push([10 + (t * 80), 9 + (70 - 55 * t + Math.sin(t * 6) * 10)]); }
const cells = [];
for (const [si, w] of worlds.entries()) {
  const lay = IP.layout(si + 1, road); const job = { world: w, seed: si + 1, ground: GROUND[w], hill: GROUND[w], path: "#d9c39a", road, ...lay };
  try {
    const r = IP.paint(job); const c = createCanvas(600, 500), g = c.getContext("2d"); g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, 600, 500);
    g.drawImage(r.top, 0, 0, 1200, 1000, 0, 0, 600, 500);
    lay.marks.forEach((m, i) => { const s = m.k * 0.5; g.save(); g.translate(m.x * 6, m.y * 5); g.scale(s, s); g.drawImage(r.marks[i], -200, -416); g.restore(); });
    cells.push([w, c]);
  } catch (e) { console.log("fail", w, e.message.slice(0, 120)); }
}
for (let s = 0; s * 6 < cells.length; s++) { const part = cells.slice(s * 6, s * 6 + 6); const sheet = createCanvas(1800, 1000), g = sheet.getContext("2d"); part.forEach(([w, c], i) => { const x = (i % 3) * 600, y = Math.floor(i / 3) * 500; g.drawImage(c, x, y); g.fillStyle = "#000a"; g.fillRect(x, y, 90, 20); g.fillStyle = "#fff"; g.font = "14px sans-serif"; g.fillText(w, x + 6, y + 15); }); writeFileSync(`${out}/sheet${s}.png`, sheet.toBuffer("image/png")); }
console.log("ok", cells.length);
