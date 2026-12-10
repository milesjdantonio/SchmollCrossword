import { createCanvas, Path2D } from "@napi-rs/canvas";
import vm from "node:vm"; import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const REPO = "C:/Users/miles/dev/SchmollCrossword-ux/";
const out = process.argv[2]; const names = process.argv.slice(3); mkdirSync(out, { recursive: true });
class OC { constructor(w, h) { const c = createCanvas(w, h); return c; } }
const win = { OffscreenCanvas: OC, Path2D, performance, console, Math, Object, Array, Uint8Array, Uint8ClampedArray, Float32Array, Int32Array, Number, String, JSON, Set, Map };
win.window = win; win.self = win; win.document = { createElement: () => createCanvas(1, 1) };
vm.createContext(win);
for (const f of ["web/js/atlas-map.js", "web/js/atlas-paint.js"]) vm.runInContext(readFileSync(REPO + f, "utf8"), win, { filename: f });
const AM = vm.runInContext("AtlasMap", win); const SPOT = AM.SPOT, W = AM.W, H = AM.H;
const regions = Object.keys(SPOT).filter(w => w !== "arcade").map(w => ({ world: w, ground: "#cfc29a", hill: "#888" }));
const t0 = Date.now(); const c = win.AtlasPaint.paint({ W, H, SPOT, regions, scale: 1 }); console.log("paint ms", Date.now() - t0);
const CROPS = { snow: [2140 - 520, 1330 - 400], library: [1260 - 520, 580 - 400], volcano: [2270 - 520, 520 - 300], robot: [1790 - 520, 780 - 400], sky: [1160 - 520, 1190 - 400], candy: [2150 - 520, 2290 - 400], ocean: [2370 - 520, 1880 - 400], desert: [580 - 520, 1740 - 400], carnival: [430 - 400, 1170 - 400], rain: [1640 - 520, 1620 - 400], paper: [430 - 300, 2470 - 400], garden: [990 - 520, 2520 - 400], squirrel: [1560 - 520, 2420 - 400], atlantis: [2520 - 520, 2150 - 400], dunes: [60, 1900], space: [940, 150], hollow: [1380, 2110] };
for (const n of (names.length ? names : Object.keys(CROPS)).filter(n => CROPS[n])) { const [x, y] = CROPS[n]; const k = createCanvas(1040, 800); const g = k.getContext("2d"); g.drawImage(c, x, y, 1040, 800, 0, 0, 1040, 800); writeFileSync(`${out}/${n}.png`, k.toBuffer("image/png")); }
if (!names.length || names.includes("whole")) { const k = createCanvas(810, 840); k.getContext("2d").drawImage(c, 0, 0, 2700, 2800, 0, 0, 810, 840); writeFileSync(`${out}/whole.png`, k.toBuffer("image/png")); }
