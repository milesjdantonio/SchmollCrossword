// What the Void's Solar System looks like: the sky gathered into the Void's grip above the board, then taken apart a
// planet at a time and thrown, each landing with its own weather, and last the Sun with its heat ray.
// Everything is drawn on one canvas (the planets, the arms, the weather, the letters being carried off); only the
// things you click are elements, so they can be pressed.
import { chance } from "./chance";
import { type Effect, HITS, type Planet, PLANETS, type Ring, SOLAR, type Solar, type Throw } from "./effects";
import type { Host } from "./host";
import { MARK } from "./armada-view";

const TAU = Math.PI * 2, INK = "#1c1030";
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seeded = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const SOLAR_CSS = `
.sv{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.6s ease}
.sv.gone{opacity:0}
.sv-shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(8,3,26,.05) 20%,rgba(5,1,20,.72) 100%);opacity:0;transition:opacity 1.6s ease}
.sv-shade.on{opacity:1}
.sv canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.sv-hit{position:absolute;left:0;top:0;z-index:4;padding:0;border:0;background:none;cursor:crosshair;pointer-events:auto;opacity:0;transition:opacity .3s;touch-action:none}
.sv-hit.on{opacity:1}
.sv-hit:not(.on){pointer-events:none}
.sv-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 6px #a98bff);animation:av-look .6s ease-in-out infinite alternate}
.sv-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.sv-hit i{width:9px;height:11px;background:#ffd23f;border:1.5px solid #2b2233;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.sv-hit i.off{background:#5a4650}
.ult-mark.ult-scar{background:radial-gradient(circle at 24% 30%,rgba(255,255,255,.95) 0 1.3px,transparent 2.2px),radial-gradient(circle at 72% 66%,#fff 0 1px,transparent 1.8px),radial-gradient(circle at 60% 22%,rgba(200,180,255,.9) 0 1px,transparent 1.8px),radial-gradient(ellipse at 50% 50%,rgba(34,14,64,.08) 20%,rgba(30,10,60,.5) 100%);box-shadow:inset 0 0 8px 1px rgba(150,112,255,.85);animation:sv-twinkle 1.6s ease-in-out infinite alternate}
.ult-mark.ult-frost{background:linear-gradient(135deg,rgba(235,252,255,.8),rgba(140,208,240,.6) 48%,rgba(228,250,255,.75)),repeating-linear-gradient(60deg,transparent 0 5px,rgba(255,255,255,.5) 5px 6px);box-shadow:inset 0 0 9px 1px #bff1ff}
.ult-mark.ult-dust{background:radial-gradient(circle at 30% 70%,rgba(255,150,96,.9) 0 1.2px,transparent 2px),radial-gradient(circle at 70% 30%,rgba(255,196,150,.9) 0 1px,transparent 1.8px),linear-gradient(135deg,rgba(222,92,48,.5),rgba(120,34,16,.5));box-shadow:inset 0 0 9px rgba(255,110,60,.85)}
.ult-mark.ult-held{background:repeating-linear-gradient(45deg,rgba(255,226,140,.34) 0 4px,rgba(150,112,40,.3) 4px 8px);box-shadow:inset 0 0 10px 1px rgba(255,214,110,.95);animation:sv-gas 1.1s ease-in-out infinite alternate}
.ult-mark.ult-gas{background:radial-gradient(circle at 50% 62%,rgba(210,236,70,.7),rgba(112,168,28,.58));box-shadow:inset 0 0 11px rgba(226,255,96,.85);animation:sv-gas 1.1s ease-in-out infinite alternate}
@keyframes sv-twinkle{to{box-shadow:inset 0 0 12px 2px rgba(190,160,255,.95)}}
@keyframes sv-gas{to{opacity:.7}}
@media (prefers-reduced-motion:reduce){.sv-hit svg,.ult-mark.ult-scar,.ult-mark.ult-gas,.ult-mark.ult-held{animation:none}}
`;

// ---- the planets: what each looks like, and how big it is held, and when it lands ----
interface Look { glow: string; rgb: string; held: number; board: number; linger: number }
const LOOK: Record<Planet, Look> = {
  mercury: { glow: "#d8cfc4", rgb: "216,207,196", held: 3.4, board: 0.5, linger: 0.12 },
  venus: { glow: "#e4d34a", rgb: "228,211,74", held: 4.8, board: 0.95, linger: 0.5 },
  earth: { glow: "#4aa8ff", rgb: "74,168,255", held: 5.2, board: 0.85, linger: 0.45 },
  mars: { glow: "#ff6a3c", rgb: "255,106,60", held: 4.2, board: 0.7, linger: 0.3 },
  jupiter: { glow: "#ffb070", rgb: "255,176,112", held: 11, board: 1.5, linger: 1.7 },
  saturn: { glow: "#f3d98a", rgb: "243,217,138", held: 9, board: 1.05, linger: 1.8 },
  uranus: { glow: "#7fe8f0", rgb: "127,232,240", held: 7, board: 0.9, linger: 0 },
  neptune: { glow: "#6f8bff", rgb: "111,139,255", held: 7, board: 0.9, linger: 0.8 },
};
const ORBIT = [0.2, 0.3, 0.4, 0.5, 0.63, 0.75, 0.87, 1];       // how far out each planet is, 0 to 1
const SPEED = [2.6, 1.9, 1.5, 1.2, 0.8, 0.6, 0.45, 0.36];       // and how fast it goes round
const SUN = "#ffcf3a";

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: "dust" | "glow" | "ice" | "bubble"; rgb: string; g: number }

// ---- drawing a ball: lit from the top left, ringed in ink like everything else in the game ----
function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, [hi, mid, lo]: string[]) {
  const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.06, x, y, r);
  g.addColorStop(0, hi!);
  g.addColorStop(0.5, mid!);
  g.addColorStop(1, lo!);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function rim(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.34, r * 0.5, x, y, r * 1.02);
  g.addColorStop(0, "rgba(8,4,26,0)");
  g.addColorStop(1, "rgba(8,4,26,.56)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.lineWidth = Math.max(1.3, r * 0.07);
  ctx.strokeStyle = INK;
  ctx.stroke();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, half: "back" | "front", tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(1, 0.34);
  for (const [k, w, col] of [[2.35, 0.2, "#6b5230"], [2.05, 0.34, "#e6c987"], [1.72, 0.22, "#c9a45e"], [1.5, 0.1, "#f6e6b4"]] as const) {
    ctx.lineWidth = r * w;
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, r * k, half === "back" ? Math.PI : 0, half === "back" ? TAU : Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}
/** A planet or the Sun, at (x, y) with radius r, turned by `spin`. */
function body(ctx: CanvasRenderingContext2D, what: Planet | "sun", x: number, y: number, r: number, spin: number, alpha = 1) {
  if (r < 0.5 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (what === "sun") {
    const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.8);
    halo.addColorStop(0, "rgba(255,190,60,.6)");
    halo.addColorStop(1, "rgba(255,120,20,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 2.8, y - r * 2.8, r * 5.6, r * 5.6);
    ctx.globalCompositeOperation = "source-over";
    ball(ctx, x, y, r, ["#fffbe0", SUN, "#ff7a1a"]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    for (let i = 0; i < 9; i++) {
      const a = seeded(i) * TAU + spin * 0.3, d = seeded(i + 9) * r * 0.78;
      ctx.fillStyle = `rgba(255,${120 + seeded(i + 3) * 60 | 0},20,.28)`;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.14 + seeded(i + 5) * 0.12), r * 0.08, a, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = Math.max(1.4, r * 0.05);
    ctx.strokeStyle = "#8a2f08";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (what === "saturn") ring(ctx, x, y, r, "back", -0.32);
  const colours: Record<Planet, string[]> = {
    mercury: ["#e6e0d8", "#a19a92", "#4b4540"], venus: ["#fff4c0", "#e8bd62", "#8a5820"], earth: ["#a6dcff", "#3585dc", "#0f2f6c"],
    mars: ["#ffb592", "#d9562c", "#661e0e"], jupiter: ["#f6dfbc", "#d29a62", "#7a4a2a"], saturn: ["#f8e6b0", "#d6ae64", "#7c5c2a"],
    uranus: ["#e4feff", "#80d8e2", "#2d7888"], neptune: ["#b4c8ff", "#3f63e0", "#12206a"],
  };
  ball(ctx, x, y, r, colours[what]);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  const shift = ((spin * r * 0.5) % (r * 2) + r * 2) % (r * 2);          // features slide across as it turns
  const across = (draw: (dx: number) => void) => { draw(-shift); draw(r * 2 - shift); draw(-shift - r * 2); };
  switch (what) {
    case "mercury":
      across(dx => [[-0.4, -0.3, 0.2], [0.35, 0.2, 0.26], [-0.1, 0.55, 0.14], [0.5, -0.5, 0.12], [-0.6, 0.3, 0.1]].forEach(([a, b, c]) => {
        ctx.fillStyle = "rgba(60,54,50,.45)";
        ctx.beginPath(); ctx.arc(x + dx + a! * r, y + b! * r, c! * r, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.arc(x + dx + a! * r - r * 0.02, y + b! * r - r * 0.02, c! * r, 3.4, 5.6); ctx.stroke();
      }));
      break;
    case "venus":
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? "rgba(255,246,200,.5)" : "rgba(170,110,40,.4)"; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(x + Math.sin(spin * 0.4 + i) * r * 0.3, y - r * 0.6 + i * r * 0.42, r * 1.3, 0.25, 2.9); ctx.stroke(); }
      break;
    case "earth":
      across(dx => {
        ctx.fillStyle = "#3f9f4a";
        [[-0.3, -0.25, 0.42, 0.3], [0.45, 0.25, 0.3, 0.4], [-0.55, 0.45, 0.2, 0.14]].forEach(([a, b, w, h]) => { ctx.beginPath(); ctx.ellipse(x + dx + a! * r, y + b! * r, w! * r, h! * r, 0.4, 0, TAU); ctx.fill(); });
        ctx.fillStyle = "rgba(255,255,255,.7)";
        [[0.1, -0.5, 0.5], [-0.5, 0.05, 0.34]].forEach(([a, b, w]) => { ctx.beginPath(); ctx.ellipse(x + dx + a! * r, y + b! * r, w! * r, r * 0.07, -0.2, 0, TAU); ctx.fill(); });
      });
      break;
    case "mars":
      across(dx => [[-0.25, 0.1, 0.3], [0.4, -0.2, 0.22], [0.1, 0.5, 0.2]].forEach(([a, b, c]) => { ctx.fillStyle = "rgba(90,30,12,.4)"; ctx.beginPath(); ctx.ellipse(x + dx + a! * r, y + b! * r, c! * r, c! * r * 0.55, 0.3, 0, TAU); ctx.fill(); }));
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.92, r * 0.4, r * 0.18, 0, 0, TAU); ctx.fill();
      break;
    case "jupiter":
      [[-0.85, 0.2, "#b9794a"], [-0.55, 0.16, "#f0dcc0"], [-0.28, 0.2, "#a8683c"], [0.02, 0.18, "#f6e8cc"], [0.3, 0.2, "#c08558"], [0.6, 0.16, "#ecd2ae"], [0.82, 0.18, "#94603a"]].forEach(([c, h, col]) => {
        ctx.fillStyle = col as string;
        ctx.fillRect(x - r, y + (c as number) * r - (h as number) * r * 0.5, r * 2, (h as number) * r);
      });
      across(dx => { const sx = x + dx + r * 0.3, sy = y + r * 0.33; ctx.fillStyle = "#c4432a"; ctx.beginPath(); ctx.ellipse(sx, sy, r * 0.3, r * 0.17, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(255,226,190,.7)"; ctx.lineWidth = r * 0.03; ctx.stroke(); });
      break;
    case "saturn":
      [[-0.55, 0.12, "rgba(190,140,60,.4)"], [-0.1, 0.16, "rgba(255,240,200,.45)"], [0.4, 0.12, "rgba(160,112,44,.4)"]].forEach(([c, h, col]) => { ctx.fillStyle = col as string; ctx.fillRect(x - r, y + (c as number) * r, r * 2, (h as number) * r); });
      break;
    case "uranus":
      ctx.fillStyle = "rgba(255,255,255,.32)";
      ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.18, -0.5, 0, TAU); ctx.fill();
      break;
    case "neptune":
      across(dx => { ctx.fillStyle = "rgba(10,20,90,.55)"; ctx.beginPath(); ctx.ellipse(x + dx - r * 0.1, y + r * 0.1, r * 0.26, r * 0.15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(x + dx - r * 0.7, y - r * 0.3); ctx.quadraticCurveTo(x + dx, y - r * 0.5, x + dx + r * 0.6, y - r * 0.2); ctx.stroke(); });
      break;
  }
  ctx.restore();
  rim(ctx, x, y, r);
  if (what === "saturn") ring(ctx, x, y, r, "front", -0.32);
  if (what === "uranus") {
    ctx.save(); ctx.translate(x, y); ctx.rotate(1.35); ctx.scale(1, 0.3);
    ctx.strokeStyle = "rgba(190,246,255,.8)"; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function createSolarView(
  host: Host, still: boolean, click: (id: string) => void,
  tone: (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void,
  shake?: (amount: number, ms: number) => void,
) {
  const root = document.createElement("div"), shade = document.createElement("div"), canvas = document.createElement("canvas");
  root.className = "sv";
  shade.className = "sv-shade";
  root.setAttribute("aria-hidden", "true");
  root.append(shade, canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d");
  const hits = new Map<string, { el: HTMLButtonElement; hp: number }>();
  const sparks: Spark[] = [];
  const seen = new Map<string, { thrown?: boolean; landed?: boolean; stopped?: boolean; grazed?: boolean; delivered?: boolean; freed?: boolean; flared?: boolean }>();
  let effect: Effect | null = null, raf = 0, last = 0;
  let board = { left: 0, top: 0, cell: 0, side: 0 };
  const sunSeen = { land: false, fire: false, down: false, flare: false };
  let started = false;
  let panel = { x: 0, y: 0, s: 0.4 };

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    board = { left: a.left, top: a.top, cell: (b.bottom - a.top) / host.size, side: b.bottom - a.top };
    const dpr = Math.min(1.25, window.devicePixelRatio || 1), w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the small orrery goes over the boss's portrait, where its hand is
    const stage = document.querySelector(".boss-panel .bp-stage")?.getBoundingClientRect();
    const big = Math.min(1.1, board.side / 430);
    panel = window.innerWidth < 760 || !stage?.width ? { x: window.innerWidth - 80, y: 150, s: 0.2 } : { x: stage.left + stage.width / 2, y: stage.top + stage.height * 0.35, s: Math.min(0.5, stage.width / 560) * big / 0.9 };
    return true;
  }
  const cx = (c: number) => board.left + (c + 0.5) * board.cell;
  const cy = (r: number) => board.top + (r + 0.5) * board.cell;

  function press(id: string, hp: number, pips: number) {
    let h = hits.get(id);
    if (h) return h;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "sv-hit";
    el.setAttribute("aria-label", id === "sun" ? "Strike the Sun" : id.startsWith("ring") ? "Free the word" : `Knock back ${id}`);
    el.innerHTML = MARK + "<span>" + "<i></i>".repeat(pips) + "</span>";
    el.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      click(id);
      tone(1000, 360, 0.14, "square", 0, 0.05);
    });
    root.append(el);
    h = { el, hp };
    hits.set(id, h);
    return h;
  }
  function aim(id: string, x: number, y: number, r: number, hp: number, on: boolean) {
    const h = press(id, hp, id === "sun" ? SOLAR.sunHits : id.startsWith("ring") ? SOLAR.rings.hits : HITS[id as Planet]), size = Math.max(70, r * 2.5);
    h.el.classList.toggle("on", on);
    h.el.style.width = h.el.style.height = size + "px";
    h.el.style.transform = `translate(${Math.max(0, Math.min(window.innerWidth - size, x - size / 2))}px,${Math.max(0, Math.min(window.innerHeight - size, y - size / 2))}px)`;
    if (hp !== h.hp) { h.hp = hp; [...h.el.querySelectorAll("i")].forEach((pip, i) => pip.classList.toggle("off", i >= hp)); }
  }

  // ---- the held sky ----
  /** Where the held system sits and how big, at time t: over the board's top, then over the Void's portrait. */
  function orrery(t: number) {
    const big = { x: board.left + board.side / 2, y: Math.max(150, board.top - board.cell * 0.25), s: Math.min(1.1, board.side / 430) };
    const k = ease(clamp((t - (SOLAR.hold - 1.2)) / 1.1));
    return { x: lerp(big.x, panel.x, k), y: lerp(big.y, panel.y, k), s: lerp(big.s, panel.s, k) };
  }
  function slot(i: number, t: number) {
    const o = orrery(t), R = 230 * o.s, arrive = ease(clamp(t / 1.6));
    const a = i * 1.9 + t * SPEED[i]!, rx = ORBIT[i]! * R * arrive, ry = rx * 0.34;
    const x = o.x + Math.cos(a) * rx, y = o.y + Math.sin(a) * ry;
    const depth = 0.8 + 0.4 * (Math.sin(a) + 1) / 2;
    return { x, y, r: LOOK[PLANETS[i]!].held * o.s * depth * arrive, back: Math.sin(a) < 0, o, spin: t * 0.8 + i };
  }

  // ---- the Void's arms: smoke with a violet rim, stamped along a curve ----
  function arm(x0: number, y0: number, x1: number, y1: number, t: number, seed: number, thick: number, alpha: number) {
    if (!ctx || alpha <= 0.01) return;
    const mx = (x0 + x1) / 2 + Math.sin(t * 1.3 + seed) * 46, my = (y0 + y1) / 2 - 40;
    const at = (u: number) => {
      const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      return { x: a * x0 + b * mx + c * x1 + Math.sin(u * 9 + t * 2.2 + seed) * 5 * u, y: a * y0 + b * my + c * y1 + Math.cos(u * 7 + t * 1.8 + seed) * 4 * u };
    };
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const [grow, col] of [[1.28, "rgba(122,86,214,.75)"], [1, "#140826"]] as const) {
      ctx.fillStyle = col;
      for (let i = 0; i <= 26; i++) {
        const u = i / 26, p = at(u), w = thick * (1 - u * 0.58) * grow * (0.92 + Math.sin(u * 14 - t * 3 + seed) * 0.08);
        ctx.beginPath(); ctx.arc(p.x, p.y, w, 0, TAU); ctx.fill();
      }
    }
    // the claws: three curls round whatever it holds
    const tip = at(1);
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      const a = Math.atan2(y1 - y0, x1 - x0) + i * 0.7 + Math.sin(t * 2 + i + seed) * 0.12;
      for (const [w, col] of [[thick * 0.5, "rgba(122,86,214,.8)"], [thick * 0.3, "#140826"]] as const) {
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + Math.cos(a) * thick * 2.4, tip.y + Math.sin(a) * thick * 2.4, tip.x + Math.cos(a + 0.9) * thick * 3, tip.y + Math.sin(a + 0.9) * thick * 3); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- particles ----
  function puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind: Spark["kind"] = "dust", life = 0.9, g = 0) {
    if (still) return;
    for (let i = 0; i < n && sparks.length < 700; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.9);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.5 + Math.random() * 0.8), kind, rgb, g });
    }
  }
  function drawSparks(dt: number) {
    if (!ctx) return;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; s.vx *= 1 - dt * 0.9; s.vy *= 1 - dt * 0.4;
    }
    for (const kind of ["dust", "glow", "bubble", "ice"] as const) {
      ctx.globalCompositeOperation = kind === "glow" ? "lighter" : "source-over";
      for (const s of sparks) {
        if (s.kind !== kind) continue;
        const k = s.age / s.life;
        if (kind === "ice") {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.age * 5); ctx.fillStyle = `rgba(${s.rgb},${1 - k})`; ctx.strokeStyle = `rgba(20,60,90,${0.8 * (1 - k)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, -s.size); ctx.lineTo(s.size * 0.5, 0); ctx.lineTo(0, s.size); ctx.lineTo(-s.size * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        } else if (kind === "bubble") {
          ctx.strokeStyle = `rgba(${s.rgb},${0.8 * (1 - k)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(s.x, s.y, s.size * (0.5 + k * 0.6), 0, TAU); ctx.stroke();
        } else {
          const r = s.size * (kind === "dust" ? 0.5 + k : 1 - k * 0.5), g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r), a = (kind === "dust" ? 0.42 : 0.9) * (1 - k);
          g.addColorStop(0, `rgba(${s.rgb},${a})`);
          g.addColorStop(1, `rgba(${s.rgb},0)`);
          ctx.fillStyle = g; ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
        }
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // ---- a flying planet ----
  function landing(th: Throw): { x: number; y: number } {
    switch (th.planet) {
      case "mercury": return { x: th.side === 1 ? board.left - board.cell * 0.3 : board.left + board.side + board.cell * 0.3, y: cy(th.r) };
      case "mars": return { x: th.side === 1 ? board.left - board.cell * 0.3 : board.left + board.side + board.cell * 0.3, y: cy(th.r) + board.cell * 0.5 };
      case "neptune": return { x: th.side === 1 ? board.left - board.cell * 0.3 : board.left + board.side + board.cell * 0.3, y: cy(th.r + 1) };
      case "uranus": return { x: cx(th.c) + board.cell * 0.5, y: th.side === 1 ? board.top - board.cell * 0.3 : board.top + board.side + board.cell * 0.3 };
      default: return { x: cx(th.c), y: cy(th.r) };
    }
  }
  const radiusOn = (p: Planet) => LOOK[p].board * board.cell;
  function flight(th: Throw, t: number) {
    const from = slot(PLANETS.indexOf(th.planet), th.at), to = landing(th);
    const u = clamp((t - th.at) / SOLAR.flight), w = Math.pow(u, 1.55);
    const ctrlX = (from.x + to.x) / 2 + (seeded(PLANETS.indexOf(th.planet)) - 0.5) * board.cell * 6, ctrlY = Math.min(from.y, to.y) - board.cell * 2.6;
    const a = (1 - w) * (1 - w), b = 2 * (1 - w) * w, c = w * w;
    const x = a * from.x + b * ctrlX + c * to.x, y = a * from.y + b * ctrlY + c * to.y;
    return { x, y, r: lerp(from.r, radiusOn(th.planet), Math.pow(w, 1.2)), u, from, to };
  }

  // ---- what each planet does when it lands ----
  const rowBand = (r: number, rows: number) => ({ y: board.top + r * board.cell, h: rows * board.cell });
  function weather(th: Throw, t: number, dt: number) {
    if (!ctx) return;
    const k = t - th.land, c = board.cell, p = th.planet, mid = { x: cx(th.c), y: cy(th.r) };
    switch (p) {
      case "mercury": {
        // a white-hot dart skims the row, and what it passes is scorched
        const run = clamp(k * SOLAR.mercury / host.size), x = th.side === 1 ? lerp(board.left, board.left + board.side, run) : lerp(board.left + board.side, board.left, run);
        if (k < 1.3) {
          const tail = c * 5 * (1 - clamp((k - 0.6) / 0.7));
          const g = ctx.createLinearGradient(x, 0, x - th.side * tail, 0);
          g.addColorStop(0, "rgba(255,244,214,.95)"); g.addColorStop(0.4, "rgba(255,170,60,.7)"); g.addColorStop(1, "rgba(255,90,20,0)");
          ctx.fillStyle = g; ctx.fillRect(Math.min(x, x - th.side * tail), cy(th.r) - c * 0.2, Math.abs(tail), c * 0.4);
          if (run < 1) { puff(x, cy(th.r), 3, "255,190,90", c * 4, c * 0.4, "glow", 0.35); body(ctx, "mercury", x, cy(th.r), c * 0.36, t * 9); }
        }
        break;
      }
      case "venus": {
        // a sour green cloud swells over the square and sits there
        const swell = ease(clamp(k / 0.7)), fade = 1 - clamp((k - (SOLAR.stay - 1.6)) / 1.6);
        if (fade <= 0) break;
        for (const s of th.zone) {
          const x = cx(s[1]), y = cy(s[0]);
          for (let i = 0; i < 2; i++) {
            const ox = Math.sin(t * 1.3 + s[0] * 3 + s[1] + i * 2) * c * 0.2, oy = Math.cos(t * 1.1 + s[1] * 2 + i) * c * 0.16, r = c * (0.7 + 0.16 * i) * swell;
            const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            g.addColorStop(0, `rgba(214,236,70,${0.5 * fade})`); g.addColorStop(0.6, `rgba(150,190,40,${0.32 * fade})`); g.addColorStop(1, "rgba(110,150,20,0)");
            ctx.fillStyle = g; ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
          }
        }
        if (k < SOLAR.stay - 1.6 && Math.random() < dt * 16) { const s = th.zone[Math.floor(Math.random() * th.zone.length)]!; puff(cx(s[1]), cy(s[0]) + c * 0.2, 1, "230,255,110", c * 0.5, c * 0.22, "bubble", 1.2, -c * 0.8); }
        break;
      }
      case "earth": {
        // the shock goes out in water, and the Moon splits off for a second blow
        if (k < 1.2) { const r = c * 3.4 * ease(clamp(k / 1.1)); ctx.strokeStyle = `rgba(150,214,255,${0.9 * (1 - k / 1.2)})`; ctx.lineWidth = c * 0.3 * (1 - k / 1.2); ctx.beginPath(); ctx.arc(mid.x, mid.y, r, 0, TAU); ctx.stroke(); }
        const m = clamp((k - 0.35) / 0.65);
        if (k > 0.35 && k < 1.5) {
          const from = { x: mid.x + c * 0.5, y: mid.y - c * 0.6 }, to = { x: cx(th.c2) + c * 0.5, y: cy(th.r2) + c * 0.5 };
          if (m < 1) { const x = lerp(from.x, to.x, m), y = lerp(from.y, to.y, m) - Math.sin(m * Math.PI) * c * 2.2; body(ctx, "mercury", x, y, c * (0.38 + 0.2 * m), t * 3); puff(x, y, 1, "190,200,215", c, c * 0.3, "dust", 0.4); }
          else if (k < 1.5) { const q = (k - 1) / 0.5; ctx.strokeStyle = `rgba(230,240,255,${1 - q})`; ctx.lineWidth = c * 0.25 * (1 - q); ctx.beginPath(); ctx.arc(to.x, to.y, c * 2 * q, 0, TAU); ctx.stroke(); }
        }
        break;
      }
      case "mars": {
        // a wall of red dust walks along the two rows
        const run = clamp(k * SOLAR.mars / host.size), x = th.side === 1 ? lerp(board.left, board.left + board.side, run) : lerp(board.left + board.side, board.left, run);
        const band = rowBand(th.r, 2), out = 1 - clamp((k - host.size / SOLAR.mars - 0.4) / 0.9);
        if (out <= 0) break;
        for (let i = 0; i < 10; i++) {
          const behind = i / 10, bx = x - th.side * behind * c * 4.5, by = band.y + band.h * (0.1 + seeded(i + th.r) * 0.8) + Math.sin(t * 5 + i) * c * 0.12, r = c * (0.8 + seeded(i + 4) * 0.5);
          if (bx < board.left - c || bx > board.left + board.side + c) continue;
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
          g.addColorStop(0, `rgba(222,98,54,${0.62 * out * (1 - behind * 0.5)})`); g.addColorStop(1, "rgba(150,52,24,0)");
          ctx.fillStyle = g; ctx.fillRect(bx - r, by - r, r * 2, r * 2);
        }
        if (run < 1) puff(x, band.y + band.h * Math.random(), 2, "230,120,70", c * 3, c * 0.55, "dust", 0.7);
        break;
      }
      case "jupiter": {
        // gravity: spiral arms wheel round it and the letters are dragged in
        const power = ease(clamp(k / 0.4)) * (1 - clamp((k - 1.4) / 0.9));
        if (power <= 0) break;
        const arms = 3, reach = c * (half(host.size) + 1.2);
        ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(t * 2.6);
        for (let a = 0; a < arms; a++) {
          ctx.beginPath();
          for (let i = 0; i <= 26; i++) { const u = i / 26, ang = a * TAU / arms + u * 2.7, rad = reach * (0.16 + u * 0.84); const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.strokeStyle = `rgba(255,190,120,${0.42 * power})`; ctx.lineWidth = c * 0.34; ctx.lineCap = "round"; ctx.stroke();
          ctx.strokeStyle = `rgba(255,244,214,${0.5 * power})`; ctx.lineWidth = c * 0.08; ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "uranus": {
        // it rolls down two columns, leaving them in ice
        const run = clamp(k * SOLAR.uranus / host.size), until = k - host.size / SOLAR.uranus;
        const y = th.side === 1 ? lerp(board.top, board.top + board.side, run) : lerp(board.top + board.side, board.top, run);
        const reach = (th.side === 1 ? y - board.top : board.top + board.side - y);
        const fade = 1 - clamp((k - (host.size / SOLAR.uranus + SOLAR.stay - 1.2)) / 1.2);
        if (reach > 0 && fade > 0) {
          ctx.fillStyle = `rgba(190,238,255,${0.22 * fade})`; ctx.fillRect(cx(th.c) - c * 0.5, th.side === 1 ? board.top : y, c * 2, reach);
        }
        if (until < 0.1) { body(ctx, "uranus", cx(th.c) + c * 0.5, y, c * 0.9, k * -5); if (Math.random() < dt * 40) puff(cx(th.c) + c * (Math.random() * 2 - 0.5), y, 1, "205,244,255", c * 1.6, c * 0.16, "ice", 0.8, c * 1.2); }
        break;
      }
      case "neptune": {
        // supersonic wind: streaks tear along the three rows
        const gust = clamp((k - 0.15) / 0.5) * (1 - clamp((k - 0.9) / 0.6));
        if (gust <= 0) break;
        ctx.lineCap = "round";
        for (let i = 0; i < 16; i++) {
          const y = board.top + (th.r + seeded(i) * 3) * c, run = (t * 1.8 * (0.7 + seeded(i + 2)) + seeded(i + 7)) % 1, len = c * (2 + seeded(i + 4) * 3), x = th.side === 1 ? lerp(board.left - len, board.left + board.side, run) : lerp(board.left + board.side + len, board.left, run);
          ctx.strokeStyle = `rgba(${i % 3 ? "196,214,255" : "255,255,255"},${0.55 * gust})`; ctx.lineWidth = 2 + seeded(i + 9) * 2.5;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - th.side * len, y + Math.sin(i + t * 4) * 3); ctx.stroke();
        }
        break;
      }
    }
  }
  const half = (n: number) => (n >= 7 ? 2 : 1);

  // ---- a letter being carried off, each by its own planet's way ----
  function ghost(state: Solar, l: Solar["lifts"][number], t: number) {
    if (!ctx) return;
    const age = t - l.at, life = 0.95;
    if (age < 0 || age >= life) return;
    const c = board.cell, k = age / life, x0 = cx(l.c), y0 = cy(l.r), to = { x: cx(l.to[1]), y: cy(l.to[0]) }, side = state.throws.find(x => x.id === l.id)?.side ?? 1;
    let x = x0, y = y0, a = 1 - k * k, size = c * 0.56, ink = INK, spin = 0, glow = "";
    switch (l.planet) {
      case "mercury": x += side * k * c * 3.5; ink = "#6a2a08"; glow = "#ffae3c"; break;
      case "venus": y -= k * c * 1.4; x += Math.sin(k * 9) * c * 0.12; ink = "#566a0a"; glow = "#e6ff70"; size *= 1 - k * 0.5; break;
      case "earth": { const d = Math.hypot(x0 - to.x, y0 - to.y) || 1; x += (x0 - to.x) / d * k * c * 2.2; y += (y0 - to.y) / d * k * c * 2.2 - Math.sin(k * Math.PI) * c * 0.8; spin = k * 7; glow = "#6cc0ff"; break; }
      case "jupiter": { const ang = Math.atan2(y0 - to.y, x0 - to.x) + k * 5, d = Math.hypot(x0 - to.x, y0 - to.y) * (1 - ease(k)); x = to.x + Math.cos(ang) * d; y = to.y + Math.sin(ang) * d; size *= 1 - k * 0.7; glow = "#ffb870"; break; }
      case "uranus": y += k * c * 0.6; ink = "#2b6f8a"; glow = "#bff1ff"; size *= 1 + k * 0.2; break;
      case "neptune": { const m = ease(clamp(k / 0.8)); x = lerp(x0, to.x, m); y = lerp(y0, to.y, m) - Math.sin(m * Math.PI) * c * 0.45; a = 1 - clamp((k - 0.8) / 0.2); spin = m * 4; glow = "#9fb4ff"; break; }
      default: y -= k * c * 1.8; ink = "#6a2a08"; glow = "#ffd23f"; break;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.font = `800 ${size}px Nunito, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = glow || "transparent";
    ctx.shadowBlur = glow ? 10 : 0;
    ctx.fillStyle = ink;
    ctx.fillText(l.ch, 0, 0);
    ctx.restore();
  }

  // ---- Saturn's rings: they come off, take a word each and carry it round the screen to the Void ----
  const ringHome = (state: Solar) => { const th = state.throws.find(x => x.planet === "saturn"); return th ? landing(th) : { x: board.left + board.side / 2, y: board.top + board.side / 2 }; };
  const centreOf = (g: Ring) => ({ x: g.cells.reduce((sum, [, col]) => sum + cx(col), 0) / g.cells.length, y: g.cells.reduce((sum, [row]) => sum + cy(row), 0) / g.cells.length });
  /** Where a ring wanders while it holds a word: a slow loop over and around the board. */
  const wander = (i: number, t: number) => ({
    x: clamp(board.left + board.side * (0.5 + Math.cos(t * 0.85 + i * 2.1) * 0.62), 40, window.innerWidth - 40),
    y: clamp(board.top + board.side * (0.5 + Math.sin(t * 1.15 + i * 1.3) * 0.5), 40, window.innerHeight - 40),
  });
  function ringPose(g: Ring, i: number, t: number, home: { x: number; y: number }) {
    if (!g.cells.length) return { x: home.x + (i - 1) * board.cell * 0.3, y: home.y - board.cell * 0.2, scale: 0.55 };
    const target = centreOf(g);
    if (t < g.grab) {
      const u = ease(clamp((t - g.release) / (g.grab - g.release)));
      return { x: lerp(home.x, target.x, u), y: lerp(home.y, target.y, u) - Math.sin(u * Math.PI) * board.cell * 1.6, scale: lerp(0.55, 1, u) };
    }
    if (t < g.leave) { const k = ease(clamp((t - g.grab) / 1.3)), w = wander(i, t); return { x: lerp(target.x, w.x, k), y: lerp(target.y, w.y, k), scale: 1 }; }
    const from = wander(i, g.leave), u = ease(clamp((t - g.leave) / (g.deliver - g.leave)));
    return { x: lerp(from.x, panel.x, u), y: lerp(from.y, panel.y, u) - Math.sin(u * Math.PI) * board.cell * 1.2, scale: 1 - u * 0.7 };
  }
  function drawRing(g: Ring, i: number, t: number, pose: { x: number; y: number; scale: number }, alpha: number, flyBack: number) {
    if (!ctx || alpha <= 0.01) return;
    const c = board.cell, r = c * 0.5 * pose.scale * (1 + flyBack * 0.5), tilt = t * 1.7 + i;
    const tiles = g.taken ? g.letters.filter(Boolean) : [];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(pose.x, pose.y, r, pose.x, pose.y, r * 3.4);
    halo.addColorStop(0, "rgba(243,217,138,.4)"); halo.addColorStop(1, "rgba(243,217,138,0)");
    ctx.fillStyle = halo; ctx.fillRect(pose.x - r * 3.4, pose.y - r * 3.4, r * 6.8, r * 6.8);
    ctx.globalCompositeOperation = "source-over";
    const tile = (k: number, front: boolean) => {
      const a = t * 2.2 + (k * TAU) / Math.max(1, tiles.length) + i, s2 = Math.sin(a);
      if ((s2 >= 0) !== front) return;
      const x = pose.x + Math.cos(a) * c * 0.95 * pose.scale, y = pose.y + s2 * c * 0.42 * pose.scale - flyBack * 0, size = c * 0.4 * pose.scale * (0.85 + 0.15 * s2);
      ctx.fillStyle = "#fff4d0"; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = `800 ${size * 0.72}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(tiles[k]!, x, y + size * 0.04);
    };
    ring(ctx, pose.x, pose.y, r, "back", tilt * 0.12 - 0.32);
    tiles.forEach((_, k) => tile(k, false));
    ring(ctx, pose.x, pose.y, r, "front", tilt * 0.12 - 0.32);
    tiles.forEach((_, k) => tile(k, true));
    ctx.restore();
  }

  // the zone a planet is about to hit: the squares glow in its colour and a ring closes on the middle
  function telegraph(th: Throw, t: number) {
    if (!ctx) return;
    const u = clamp((t - th.at) / SOLAR.flight), c = board.cell, look = LOOK[th.planet];
    const pulse = 0.14 + 0.1 * Math.sin(t * 10), on = clamp(u * 4);
    ctx.save();
    for (const [r, col] of th.zone) {
      ctx.fillStyle = `rgba(${look.rgb},${(pulse + u * 0.22) * on})`;
      ctx.fillRect(board.left + col * c + 2, board.top + r * c + 2, c - 4, c - 4);
      ctx.strokeStyle = `rgba(${look.rgb},${0.55 * on})`; ctx.lineWidth = 2;
      ctx.strokeRect(board.left + col * c + 3, board.top + r * c + 3, c - 6, c - 6);
    }
    const here = landing(th), ringR = lerp(c * 3.2, c * 0.55, ease(u));
    ctx.strokeStyle = `rgba(${look.rgb},${0.9 * on})`; ctx.lineWidth = 3;
    ctx.setLineDash([c * 0.34, c * 0.2]); ctx.lineDashOffset = -t * c * 2;
    ctx.beginPath(); ctx.arc(here.x, here.y, ringR, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    // a line that sweeps shows its way with chevrons
    if (["mercury", "mars", "uranus", "neptune"].includes(th.planet)) {
      const vertical = th.planet === "uranus", rows = th.planet === "neptune" ? 3 : th.planet === "mars" ? 2 : 1;
      for (let i = 0; i < 6; i++) {
        const f = ((i / 6) + t * 0.8) % 1, along = th.side === 1 ? f : 1 - f;
        const x = vertical ? cx(th.c) + c * 0.5 : board.left + along * board.side, y = vertical ? board.top + along * board.side : board.top + (th.r + rows / 2) * c;
        ctx.save(); ctx.translate(x, y); ctx.rotate(vertical ? (th.side === 1 ? Math.PI / 2 : -Math.PI / 2) : (th.side === 1 ? 0 : Math.PI));
        ctx.fillStyle = `rgba(255,255,255,${0.7 * on})`; ctx.strokeStyle = `rgba(${look.rgb},${on})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-c * 0.18, -c * 0.22); ctx.lineTo(c * 0.18, 0); ctx.lineTo(-c * 0.18, c * 0.22); ctx.lineTo(-c * 0.06, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  }

  // ---- the Sun ----
  function sunPose(state: Solar, t: number) {
    const s = state.sun, c = board.cell, start = s.side === 1 ? 0 : host.size - 1;
    const home = { x: cx(start), y: board.top - c * 0.75 };
    const from = orrery(s.at), rBig = c * 1.7;
    if (t < s.land) {
      const u = ease(clamp((t - s.at) / (s.land - s.at)));
      return { x: lerp(from.x, home.x, u), y: lerp(from.y, home.y, u) - Math.sin(u * Math.PI) * c * 2, r: lerp(18 * from.s, rBig, u), spin: t, alpha: 1 };
    }
    const run = clamp((t - s.fire) / (s.end - s.fire)), x = lerp(cx(start), cx(s.side === 1 ? host.size - 1 : 0), run);
    const drop = s.down ? clamp((t - s.downAt) / 1.1) : 0, gone = clamp((t - s.end) / 1.2);
    return { x: x + (s.down ? s.side * drop * c * 6 : 0), y: home.y - gone * c * 3 + (s.down ? drop * c * 7 : 0), r: rBig * (1 + (t < s.fire ? 0.14 * Math.sin(t * 14) * clamp((t - s.land) / (s.fire - s.land)) : 0)) * (1 - gone * 0.5) * (1 - drop * 0.6), spin: t * 0.6, alpha: (1 - gone) * (1 - drop) };
  }
  function beam(state: Solar, t: number, pose: { x: number; y: number; r: number }) {
    if (!ctx) return;
    const s = state.sun, c = board.cell;
    if (s.down || t < s.fire || t > s.end + 0.3) return;
    const bottom = board.top + board.side + c * 0.4, flick = 0.88 + Math.sin(t * 40) * 0.08, edge = clamp((s.end + 0.3 - t) / 0.3);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [w, col, a] of [[c * 1.7, "255,110,20", 0.4], [c * 1.1, "255,190,60", 0.6], [c * 0.55, "255,240,180", 0.85], [c * 0.2, "255,255,255", 1]] as const) {
      const g = ctx.createLinearGradient(0, pose.y, 0, bottom);
      g.addColorStop(0, `rgba(${col},${a * flick * edge})`); g.addColorStop(1, `rgba(${col},${a * 0.7 * flick * edge})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(pose.x - w * 0.35, pose.y);
      for (let i = 0; i <= 12; i++) { const y = lerp(pose.y, bottom, i / 12); ctx.lineTo(pose.x - w / 2 + Math.sin(i * 1.7 + t * 18) * w * 0.07, y); }
      for (let i = 12; i >= 0; i--) { const y = lerp(pose.y, bottom, i / 12); ctx.lineTo(pose.x + w / 2 + Math.sin(i * 1.3 + t * 17) * w * 0.07, y); }
      ctx.lineTo(pose.x + w * 0.35, pose.y);
      ctx.closePath(); ctx.fill();
    }
    const base = ctx.createRadialGradient(pose.x, bottom - c * 0.2, 0, pose.x, bottom - c * 0.2, c * 2.2);
    base.addColorStop(0, `rgba(255,230,150,${0.7 * edge})`); base.addColorStop(1, "rgba(255,100,20,0)");
    ctx.fillStyle = base; ctx.fillRect(pose.x - c * 2.2, bottom - c * 2.4, c * 4.4, c * 4.4);
    ctx.restore();
    if (chance(0.9)) puff(pose.x + (Math.random() - 0.5) * c, board.top + Math.random() * board.side, 2, "255,196,80", c * 2, c * 0.3, "glow", 0.5, -c * 2);
  }

  /** The Sun's last flare: a short, hard ray down one column, from where it hung. */
  function flareRay(x: number, since: number, t: number) {
    if (!ctx) return;
    const k = (t - since) / 0.85;
    if (k < 0 || k > 1) return;
    const c = board.cell, top = board.top - c * 0.75, bottom = board.top + board.side + c * 0.4, edge = k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [w, col, a] of [[c * 1.4, "255,110,20", 0.4], [c * 0.9, "255,190,60", 0.6], [c * 0.4, "255,240,180", 0.85], [c * 0.14, "255,255,255", 1]] as const) {
      const ww = w * (0.8 + 0.2 * Math.sin(t * 40)), g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, `rgba(${col},${a * edge})`); g.addColorStop(1, `rgba(${col},${a * 0.6 * edge})`);
      ctx.fillStyle = g; ctx.fillRect(x - ww / 2, top, ww, bottom - top);
    }
    ctx.restore();
    if (!still && chance(0.8)) puff(x + (Math.random() - 0.5) * c, board.top + Math.random() * board.side, 2, "255,196,80", c * 2, c * 0.3, "glow", 0.5, -c * 2);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const state = effect?.solar?.();
    if (!state || !ctx || !measure()) return;
    const t = state.t, c = board.cell, vig = t < state.sun.end + 0.8;
    shade.classList.toggle("on", vig);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!started) { started = true; tone(60, 28, 2.2, "sawtooth", 0, 0.16); tone(190, 80, 1.6, "triangle", 0.2, 0.05); }

    // the cells' scorch and the zones about to be hit sit under everything else
    for (const th of state.throws) if (!th.stopped && !th.landed && t >= th.at) telegraph(th, t);
    if (!state.sun.down && t >= state.sun.land - 0.3 && t < state.sun.fire) {
      const col = state.sun.side === 1 ? 0 : host.size - 1, on = clamp((t - state.sun.land) / 0.5);
      ctx.fillStyle = `rgba(255,190,60,${(0.16 + 0.12 * Math.sin(t * 12)) * on})`;
      ctx.fillRect(board.left + col * c + 2, board.top, c - 4, board.side);
    }

    if (state.sun.flare && t < state.sun.flare.at + 0.2) {
      const on = clamp((t - state.sun.downAt) / 0.3);
      ctx.fillStyle = `rgba(255,190,60,${(0.2 + 0.14 * Math.sin(t * 16)) * on})`;
      for (const col of state.sun.flare.cols) ctx.fillRect(board.left + col * c + 2, board.top, c - 4, board.side);
    }

    // the arms and the held sky
    const o = orrery(t), holding = t < state.sun.at + 0.6, armA = clamp(t / 0.8) * (1 - clamp((t - (SOLAR.hold - 0.8)) / 0.8));
    if (holding) {
      const R = 230 * o.s;
      const base = { x: board.left + board.side / 2, y: Math.max(150, board.top - c * 0.25) };
      arm(-30, -50, base.x - R * 0.95, base.y + 6, t, 1, 26 * o.s + 6, armA);
      arm(window.innerWidth + 30, -50, base.x + R * 0.95, base.y - 4, t, 2, 26 * o.s + 6, armA);
      arm(window.innerWidth * 0.62, -50, panel.x + 70 * panel.s, panel.y - 26 * panel.s, t, 3, 18, clamp((t - (SOLAR.hold - 1)) / 0.8) * (1 - clamp((t - (state.sun.at - 0.3)) / 0.6)));
    }
    const gone = 1 - clamp((t - state.sun.at - 0.2) / 0.8);
    if (holding && gone > 0) {
      const R = 230 * o.s, arrive = ease(clamp(t / 1.6));
      ctx.save();
      ctx.globalAlpha = gone;
      for (let i = 0; i < 8; i++) {
        const rx = ORBIT[i]! * R * arrive;
        ctx.strokeStyle = `rgba(190,170,255,${0.24 * arrive})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, rx * 0.34, 0, 0, TAU); ctx.stroke();
      }
      const slots = PLANETS.map((p, i) => ({ p, i, ...slot(i, t) })).filter(s => !state.throws.some(th => th.planet === s.p && t >= th.at));
      for (const s of slots.filter(x => x.back)) body(ctx, s.p, s.x, s.y, s.r, s.spin);
      if (t < state.sun.at) body(ctx, "sun", o.x, o.y, 26 * o.s * arrive, t * 0.5);
      for (const s of slots.filter(x => !x.back)) body(ctx, s.p, s.x, s.y, s.r, s.spin);
      ctx.restore();
    }

    // each thrown planet
    for (const th of state.throws) {
      const id = th.id, flag = seen.get(id) ?? {};
      seen.set(id, flag);
      const look = LOOK[th.planet], fly = flight(th, t);
      if (t >= th.at && !flag.thrown) { flag.thrown = true; tone(520, 90, 0.7, "sawtooth", 0, 0.07); puff(fly.from.x, fly.from.y, 10, look.rgb, c * 3, c * 0.5, "glow", 0.6); }
      if (th.stopped) {
        // knocked back along the way it came
        if (!flag.stopped) { flag.stopped = true; tone(900, 200, 0.4, "square", 0, 0.08); puff(fly.x, fly.y, 22, "255,255,255", c * 6, c * 0.4, "glow", 0.5); shake?.(4, 160); }
        const k = clamp((t - th.stoppedAt) / 0.9), at = flight(th, th.stoppedAt), back = { x: at.x + (at.from.x - at.x) * ease(k) * 1.2, y: at.y + (at.from.y - at.y) * ease(k) * 1.2 - Math.sin(k * Math.PI) * c * 1.5 };
        body(ctx, th.planet, back.x, back.y, at.r * (1 - k * 0.8), t * 4, 1 - k);
        aim(id, 0, 0, 0, th.hp, false);
        // it isn't stopped clean: pieces of it still come down on the nearest squares
        if (th.graze.length) {
          const u = clamp((t - th.stoppedAt) / SOLAR.grazeAfter), gk = t - th.grazeAt;
          if (u < 1) for (const [row, col] of th.graze) {
            const x = lerp(at.x, cx(col), u * u), y = lerp(at.y, cy(row), u * u) - Math.sin(u * Math.PI) * c * 1.2;
            ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = `rgba(${look.rgb},.9)`; ctx.beginPath(); ctx.arc(x, y, c * 0.17, 0, TAU); ctx.fill(); ctx.restore();
            if (!still && chance(0.5)) puff(x, y, 1, look.rgb, c, c * 0.2, "glow", 0.3);
          }
          if (gk >= 0 && gk < 1) {
            if (!flag.grazed) { flag.grazed = true; tone(160, 40, 0.5, "sawtooth", 0, 0.1); shake?.(4, 180); }
            for (const [row, col] of th.graze) {
              ctx.strokeStyle = `rgba(${look.rgb},${1 - gk})`; ctx.lineWidth = c * 0.18 * (1 - gk);
              ctx.beginPath(); ctx.arc(cx(col), cy(row), c * (0.2 + gk * 1.1), 0, TAU); ctx.stroke();
              if (gk < 0.12 && chance(1)) puff(cx(col), cy(row), 3, look.rgb, c * 3, c * 0.35, "dust", 0.6);
            }
          }
        }
        continue;
      }
      if (!th.landed) {
        if (t >= th.at) {
          if (!still && chance(0.9)) puff(fly.x, fly.y, 1, look.rgb, c, fly.r * 0.5, "glow", 0.4);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(fly.x, fly.y, fly.r * 0.8, fly.x, fly.y, fly.r * 2);
          g.addColorStop(0, `rgba(${look.rgb},.35)`); g.addColorStop(1, `rgba(${look.rgb},0)`); ctx.fillStyle = g; ctx.fillRect(fly.x - fly.r * 2, fly.y - fly.r * 2, fly.r * 4, fly.r * 4);
          ctx.restore();
          body(ctx, th.planet, fly.x, fly.y, fly.r, t * 3);
          aim(id, fly.x, fly.y, fly.r, th.hp, fly.u > 0.1);
        } else aim(id, 0, 0, 0, th.hp, false);
        continue;
      }
      aim(id, 0, 0, 0, th.hp, false);
      const k = t - th.land;
      if (!flag.landed) {
        flag.landed = true;
        const at = landing(th), loud = th.planet === "jupiter" || th.planet === "saturn";
        tone(loud ? 55 : 110, 28, loud ? 1.4 : 0.8, "sawtooth", 0, loud ? 0.2 : 0.12);
        tone(th.planet === "mercury" ? 1400 : 700, 200, 0.3, "triangle", 0, 0.05);
        puff(at.x, at.y, 26, look.rgb, c * 7, c * 0.7, "dust", 1.1);
        puff(at.x, at.y, 18, "255,240,210", c * 8, c * 0.4, "glow", 0.5);
        if (th.planet === "earth") puff(at.x, at.y, 24, "120,190,255", c * 6, c * 0.3, "bubble", 0.9, c * 5);
        if (th.planet === "uranus") puff(at.x, at.y, 20, "205,244,255", c * 6, c * 0.3, "ice", 1, c * 3);
        shake?.(loud ? 9 : 6, 260);
      }
      // the planet where it fell, for as long as it stays
      const stay = look.linger, at = landing(th);
      if (th.planet === "uranus") {
        // (it is drawn rolling, in its weather)
      } else if (th.planet === "mercury") {
        // (it is the dart)
      } else if (k < stay) {
        const f = 1 - clamp((k - stay * 0.4) / (stay * 0.6));
        body(ctx, th.planet, at.x, at.y, radiusOn(th.planet) * (1 + 0.08 * Math.sin(k * 12)), t * 3, f);
      }
      // a ring where it struck
      if (k < 0.7) { const q = k / 0.7; ctx.strokeStyle = `rgba(${look.rgb},${1 - q})`; ctx.lineWidth = c * 0.34 * (1 - q); ctx.beginPath(); ctx.arc(at.x, at.y, c * (0.4 + q * 2.6), 0, TAU); ctx.stroke(); }
      weather(th, t, dt);
    }

    // Saturn's rings
    const home = ringHome(state);
    state.rings.forEach((g, i) => {
      const flag = seen.get(g.id) ?? {};
      seen.set(g.id, flag);
      const back = g.freed ? clamp((t - g.freedAt) / 0.45) : 0;
      if (g.gone && !(g.freed && back < 1)) {
        if (!g.freed && g.taken && !flag.delivered) { flag.delivered = true; tone(300, 700, 0.6, "triangle", 0, 0.1); puff(panel.x, panel.y, 20, "243,217,138", c * 5, c * 0.4, "glow", 0.7); shake?.(3, 160); }
        aim(g.id, 0, 0, 0, g.hp, false);
        return;
      }
      const pose = ringPose(g, i, g.freed ? g.freedAt : t, home);
      if (g.freed && !flag.freed) {
        flag.freed = true; tone(900, 1500, 0.4, "triangle", 0, 0.1); puff(pose.x, pose.y, 22, "255,240,190", c * 5, c * 0.4, "glow", 0.5);
      }
      if (g.freed) {
        // the letters fly home to their squares
        g.cells.forEach(([row, col], k) => {
          const ch = g.letters[k];
          if (!ch || !g.taken) return;
          const u = ease(back), x = lerp(pose.x, cx(col), u), y = lerp(pose.y, cy(row), u) - Math.sin(u * Math.PI) * c * 0.9;
          ctx.save(); ctx.globalAlpha = 1 - back * back; ctx.shadowColor = "#f6dc90"; ctx.shadowBlur = 10; ctx.fillStyle = INK; ctx.font = `800 ${c * 0.56}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ch, x, y); ctx.restore();
        });
      }
      if (!g.cells.length && t >= g.release - 0.2 && !flag.delivered && !still && chance(0.2)) puff(pose.x, pose.y, 1, "243,217,138", c, c * 0.2, "glow", 0.4);
      drawRing(g, i, t, pose, g.freed ? 1 - back : 1, back);
      aim(g.id, pose.x, pose.y, c * 1.1, g.hp, !g.freed && !g.gone && g.cells.length > 0 && t >= g.release + 0.2 && t < g.leave);
    });

    // the Sun
    const s = state.sun;
    if (t >= s.at && t < s.end + 1.4) {
      const pose = sunPose(state, t);
      if (!sunSeen.land && t >= s.land) { sunSeen.land = true; tone(90, 50, 1, "sawtooth", 0, 0.14); shake?.(8, 280); }
      if (t >= s.land && t < s.fire && !s.down && !still && Math.random() < dt * 40) puff(pose.x + (Math.random() - 0.5) * pose.r * 2, pose.y + (Math.random() - 0.5) * pose.r * 2, 1, "255,190,60", pose.r, pose.r * 0.22, "glow", 0.7);
      if (!sunSeen.fire && t >= s.fire && !s.down) { sunSeen.fire = true; tone(110, 800, 2.4, "sawtooth", 0, 0.13); tone(60, 40, 2.4, "square", 0, 0.1); }
      if (s.down && !sunSeen.down) { sunSeen.down = true; tone(700, 90, 0.9, "sawtooth", 0, 0.1); puff(pose.x, pose.y, 30, "255,200,90", c * 7, c * 0.5, "glow", 0.7); }
      beam(state, t, pose);
      body(ctx, "sun", pose.x, pose.y, pose.r, pose.spin, pose.alpha);
      // the Void's grip, until it lets go
      if (t < s.land) arm(window.innerWidth * 0.62, -50, pose.x + pose.r * 0.5, pose.y - pose.r * 0.7, t, 4, 20, 1 - clamp((t - s.land + 0.4) / 0.4));
      aim("sun", pose.x, pose.y, pose.r, s.hp, t >= s.land - 0.1 && t < s.fire && !s.down);
    } else aim("sun", 0, 0, 0, s.hp, false);

    if (state.sun.flare) {
      state.sun.flare.cols.forEach((col, i) => flareRay(cx(col), state.sun.flare!.at + i * 0.18, t));
      if (!sunSeen.flare && t >= state.sun.flare.at) { sunSeen.flare = true; tone(200, 900, 0.9, "sawtooth", 0, 0.1); shake?.(6, 240); }
    }
    for (const l of state.lifts) ghost(state, l, t);
    drawSparks(dt);
  }

  raf = requestAnimationFrame(frame);
  return {
    tick(next: Effect) { effect = next; },
    /** The end: what is left fades over a second and a half, then goes. */
    drain() {
      root.classList.add("gone");
      hits.forEach(h => h.el.classList.remove("on"));
      setTimeout(() => this.stop(), 1700);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}
