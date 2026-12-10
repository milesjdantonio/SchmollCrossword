// Generates the story scenes' painted backdrop (appended to web/css/story.css): a night library of arches and shelves,
// as a mask over a gradient, with candle glows, shafts of light and a vignette on a second layer.
import { readFileSync, writeFileSync } from "node:fs";
const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const R = rng(77);
const W = 1600, H = 900;
let d = "";
// pillars and arches
const px = [60, 460, 860, 1260, 1540];
for (const x of px) d += `M${x - 34} ${H} V0 H${x + 34} V${H}Z `;
for (let i = 0; i < px.length - 1; i++) { const a = px[i] + 34, b = px[i + 1] - 34, m = (a + b) / 2; d += `M${a} 330 V250 Q${a} 130 ${m} 120 Q${b} 130 ${b} 250 V330 Q${m} 250 ${a} 330Z `; }
// shelves: rows of book spines between the pillars
for (let i = 0; i < px.length - 1; i++) {
  const a = px[i] + 40, b = px[i + 1] - 40;
  for (let row = 0; row < 4; row++) {
    const base = 460 + row * 110;
    d += `M${a} ${base} H${b} V${base + 8} H${a}Z `;
    for (let x = a + 4; x < b - 14;) { const w = 16 + R() * 22, h = 50 + R() * 50; if (R() < 0.12) { x += 24; continue; } d += `M${x} ${base} V${base - h} H${x + w} V${base}Z `; x += w + 1.5; }
  }
}
// hanging chains with lanterns
for (const x of [260, 660, 1060, 1420]) d += `M${x - 2} 0 V${200 + R() * 60} H${x + 2} V0Z M${x - 16} ${260 + R() * 40} h32 v38 h-32Z `;
const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMid slice'><path d='${d}' fill='#000'/></svg>`;
const uri = "url(\"data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, "%27") + "\")";
const glows = [[16, 52], [34, 46], [57, 54], [78, 48], [92, 58], [45, 70], [68, 74]].map(([x, y]) => `radial-gradient(circle at ${x}% ${y}%, var(--lx-candle) 0, transparent 7%)`).join(", ");
const css = `
/* ---- the painted backdrop behind every story scene: a night library of arches and shelves, lit by candles ---- */
.lx-stage { --lx-far: #2a1a4a; --lx-far2: #0f0820; --lx-candle: rgba(255, 190, 100, .5); --lx-shaft: rgba(190, 170, 255, .16); }
.lx-stage.lx-finale { --lx-far: #5a3c16; --lx-far2: #1c1208; --lx-candle: rgba(255, 210, 110, .6); --lx-shaft: rgba(255, 220, 140, .2); }
.lx-stage.lx-epilogue { --lx-far: #3d1f72; --lx-far2: #12062a; --lx-candle: rgba(255, 200, 150, .45); --lx-shaft: rgba(200, 160, 255, .2); }
.lx-stage::before { content: ""; position: absolute; inset: -3% -6%; z-index: -1; pointer-events: none; opacity: .6;
    background: linear-gradient(180deg, var(--lx-far), var(--lx-far2));
    -webkit-mask: ${uri} center / cover no-repeat; mask: ${uri} center / cover no-repeat; animation: lx-drift 46s ease-in-out infinite alternate; }
.lx-stage::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: ${glows},
        linear-gradient(104deg, transparent 18%, var(--lx-shaft) 24%, transparent 34%), linear-gradient(104deg, transparent 52%, var(--lx-shaft) 58%, transparent 68%),
        radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(0, 0, 0, .55) 100%); animation: lx-glint 7s ease-in-out infinite alternate; }
@keyframes lx-drift { from { transform: translateX(-1.4%) scale(1.02); } to { transform: translateX(1.4%) scale(1.04); } }
@keyframes lx-glint { from { opacity: .8; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .lx-stage::before, .lx-stage::after { animation: none; } }
`;
const p = "C:/Users/miles/dev/SchmollCrossword-ux/web/css/story.css";
let t = readFileSync(p, "utf8"); const eol = t.includes("\r\n") ? "\r\n" : "\n";
if (t.includes("the painted backdrop behind every story scene")) { console.log("already there"); process.exit(0); }
writeFileSync(p, t.replace(/\r?\n$/, "") + eol + css.replace(/\n/g, eol));
console.log("ok", css.length);
