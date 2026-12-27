import { flashNow } from "./flash";
import { sharp } from "./kit";
// What the Yeti's Ice Age looks like: a blizzard that takes the whole screen, frost creeping in from the edges, waves of
// ice that lock letters (each with a heat vent beside it), spikes, the board sealed in a sheet of ice, and the Yeti's fist
// coming down on it. Everything is drawn on one full-screen canvas; only what you click (the heat vents) is an element.
import { chance } from "./chance";
import { type Effect, ICE, type Ice } from "./effects";
import type { Host } from "./host";

const TAU = Math.PI * 2, INK = "#16304a";
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type Pt = [number, number];
interface Part { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: "glow" | "drop" | "chunk"; rgb: string; g: number; rot: number; spin: number }
interface Flake { x: number; y: number; z: number; ph: number }
interface Frond { x0: number; y0: number; x1: number; y1: number; at: number; span: number; d: number }

// a heat vent: a grate over a hot glow, with warm air rising off it
const VENT = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="24" fill="#2a1a14" stroke="#16304a" stroke-width="5"/><circle r="24" fill="none" stroke="#ff9a3c" stroke-width="2.6"/>`
  + [-12, -4, 4, 12].map(y => `<path d="M${-Math.sqrt(500 - y * y) + 4} ${y} H${Math.sqrt(500 - y * y) - 4}" stroke="#ffb347" stroke-width="3" stroke-linecap="round"/>`).join("")
  + `<path d="M-12 -30 q4 -5 0 -9 M0 -30 q4 -5 0 -9 M12 -30 q4 -5 0 -9" stroke="#ffe3b0" stroke-width="2" fill="none" stroke-linecap="round" transform="translate(0 4)"/></svg>`;

export const ICE_CSS = `
.iv{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.6s ease}
.iv.gone{opacity:0}
.iv canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.iv-hit{position:absolute;left:0;top:0;z-index:4;padding:0;background:none;border:0;opacity:0;transition:opacity .25s;touch-action:none;pointer-events:auto;cursor:pointer}
.iv-hit.on{opacity:1}
.iv-hit:not(.on){pointer-events:none}
.iv-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 9px #ff8a2b);animation:av-look .6s ease-in-out infinite alternate}
.iv-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.iv-hit i{width:9px;height:11px;background:#ffb347;border:1.5px solid #2b1a10;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.iv-hit i.off{background:#5a4a40}
@keyframes iv-pop{from{opacity:0;transform:translateZ(1px) scale(1.5)}}
@keyframes iv-out{to{opacity:0;filter:saturate(.3)}}
.ult-mark.ult-glacier{background:linear-gradient(140deg,rgba(240,250,255,.66),rgba(150,205,242,.42) 52%,rgba(222,244,255,.62)),repeating-linear-gradient(62deg,transparent 0 7px,rgba(255,255,255,.35) 7px 8px);box-shadow:inset 0 0 0 2px rgba(255,255,255,.92),inset 0 0 15px 3px rgba(120,186,240,.85),0 0 8px rgba(190,232,255,.7);animation:iv-pop .3s ease-out}
.ult-mark.ult-rime,.ult-mark.ult-rime-out{background:radial-gradient(circle at 50% 50%,rgba(235,246,255,0) 24%,rgba(214,238,255,.55) 100%);box-shadow:inset 0 0 13px 2px rgba(224,244,255,.95),inset 0 0 0 2px rgba(150,200,238,.6)}
.ult-mark.ult-rime-out{animation:iv-out 3s ease-in forwards}
@media (prefers-reduced-motion:reduce){.iv-hit svg,.ult-mark.ult-glacier,.ult-mark.ult-rime-out{animation:none}}
`;

export function createIceView(
  host: Host, still: boolean, click: (id: string) => void,
  tone: (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void,
  shake?: (amount: number, ms: number) => void,
) {
  const root = document.createElement("div"), canvas = document.createElement("canvas");
  root.className = "iv";
  root.setAttribute("aria-hidden", "true");
  root.append(canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d");
  const parts: Part[] = [], flakes: Flake[] = [], fronds: Frond[] = [];
  const seen = new Set<string>();
  const hitEls = new Map<string, { el: HTMLButtonElement; hp: number }>();
  let effect: Effect | null = null, raf = 0, last = 0, flash = 0, wind = 0;
  let board = { left: 0, top: 0, cell: 0, side: 0 };
  let sized = "";

  const rnd = (() => { let n = 12345; return () => (n = (n * 16807) % 2147483647) / 2147483647; })();
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));
  const cx = (c: number) => board.left + (c + 0.5) * board.cell;
  const cy = (r: number) => board.top + (r + 0.5) * board.cell;

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    board = { left: a.left, top: a.top, cell: (b.bottom - a.top) / host.size, side: b.bottom - a.top };
    const dpr = sharp(1.25), w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mark = window.innerWidth + "x" + window.innerHeight;
    if (mark !== sized) { sized = mark; grow(); }
    return true;
  }

  // ---- the frost that creeps in from the edges: crystal ferns, grown once and uncovered as the blizzard builds ----
  function fern(x: number, y: number, ang: number, len: number, depth: number, at: number, out: Frond[]) {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len, span = len / 520;
    out.push({ x0: x, y0: y, x1, y1, at, span, d: depth });
    if (depth >= 3 || len < 14) return;
    for (let i = 1; i <= 3; i++) {
      const f = i / 4, bx = x + (x1 - x) * f, by = y + (y1 - y) * f;
      for (const side of [-1, 1]) fern(bx, by, ang + side * (0.85 + rnd() * 0.3), len * (0.46 - f * 0.12), depth + 1, at + span * f + 0.02, out);
    }
    fern(x1, y1, ang + (rnd() - 0.5) * 0.4, len * 0.55, depth + 1, at + span, out);
  }
  function grow() {
    fronds.length = 0;
    const w = window.innerWidth, h = window.innerHeight, long = Math.min(w, h);
    for (let i = 0; i < 9; i++) fern(w * (0.06 + i * 0.11) + (rnd() - 0.5) * 30, h + 4, -Math.PI / 2 + (rnd() - 0.5) * 0.7, long * (0.17 + rnd() * 0.13), 0, rnd() * 0.12, fronds);
    for (const [x, y, a] of [[0, 0, 0.78], [w, 0, 2.36], [0, h, -0.78], [w, h, -2.36]] as const) fern(x, y, a, long * 0.34, 0, 0.1, fronds);
    for (const side of [0, 1]) for (let i = 0; i < 3; i++) fern(side ? w : 0, h * (0.2 + i * 0.28), side ? Math.PI + (rnd() - 0.5) * 0.7 : (rnd() - 0.5) * 0.7, long * 0.18, 0, 0.15 + rnd() * 0.15, fronds);
    const last = Math.max(...fronds.map(f => f.at + f.span));
    for (const f of fronds) { f.at /= last; f.span /= last; }
  }
  function frost(k: number, a: number) {
    if (!ctx || k <= 0.01 || a <= 0.01) return;
    const pass = (width: number, alpha: number, rgb: string, add: boolean) => {
      ctx.save();
      if (add) ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round"; ctx.lineWidth = width; ctx.strokeStyle = `rgba(${rgb},${alpha * a})`;
      ctx.beginPath();
      for (const f of fronds) {
        const u = clamp((k - f.at) / Math.max(0.001, f.span));
        if (u <= 0) continue;
        ctx.moveTo(f.x0, f.y0); ctx.lineTo(lerp(f.x0, f.x1, u), lerp(f.y0, f.y1, u));
      }
      ctx.stroke();
      ctx.restore();
    };
    pass(4, 0.14, "150,205,255", true);
    pass(1.5, 0.6, "236,248,255", false);
  }

  // ---- what you click: the heat vents ----
  function handle(id: string, x: number, y: number, size: number, pips: number, hp: number, on: boolean) {
    let h = hitEls.get(id);
    if (!h) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "iv-hit";
      el.setAttribute("aria-label", "Heat vent: thaw the ice");
      el.innerHTML = VENT + (pips > 1 ? "<span>" + "<i></i>".repeat(pips) + "</span>" : "");
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); click(id); tone(500, 1100, 0.2, "sine", 0, 0.06); });
      root.append(el);
      h = { el, hp: -1 };
      hitEls.set(id, h);
    }
    h.el.classList.toggle("on", on);
    h.el.style.width = h.el.style.height = size + "px";
    h.el.style.transform = `translate(${clamp(x - size / 2, 0, window.innerWidth - size)}px,${clamp(y - size / 2, 0, window.innerHeight - size)}px)`;
    if (hp !== h.hp) { h.hp = hp; [...h.el.querySelectorAll("i")].forEach((pip, i) => pip.classList.toggle("off", i >= hp)); }
  }

  // ---- particles ----
  function puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind: Part["kind"] = "glow", life = 0.8, g = 0) {
    if (still) return;
    for (let i = 0; i < n && parts.length < 600; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.9);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === "glow" ? 0 : speed * 0.4), age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.5 + Math.random() * 0.8), kind, rgb, g, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 14 });
    }
  }
  const chunks = (x: number, y: number, n: number, speed: number, size: number) => puff(x, y, n, "226,242,255", speed, size, "chunk", 1.1, board.cell * 11);
  function drawParts(dt: number) {
    if (!ctx) return;
    for (let i = parts.length - 1; i >= 0; i--) {
      const s = parts[i]!;
      s.age += dt;
      if (s.age >= s.life) { parts.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; s.vx *= 1 - dt * 0.6; s.rot += s.spin * dt;
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of parts) {
      if (s.kind !== "glow") continue;
      const k = s.age / s.life, r = s.size * (1 - k * 0.5), a = 0.9 * (1 - k);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, `rgba(${s.rgb},${a})`); g.addColorStop(1, `rgba(${s.rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.save();
    ctx.lineJoin = "round";
    for (const s of parts) {
      if (s.kind === "glow") continue;
      const k = s.age / s.life, a = 1 - k * k;
      if (s.kind === "drop") {
        ctx.fillStyle = `rgba(${s.rgb},${a * 0.9})`;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, s.size * 0.4, s.size * 0.7, Math.atan2(s.vy, s.vx) - Math.PI / 2, 0, TAU); ctx.fill();
        continue;
      }
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      ctx.beginPath(); ctx.moveTo(0, -s.size); ctx.lineTo(s.size * 0.55, s.size * 0.35); ctx.lineTo(-s.size * 0.5, s.size * 0.6); ctx.closePath();
      ctx.fillStyle = `rgba(${s.rgb},${a * 0.85})`; ctx.strokeStyle = `rgba(110,166,214,${a})`; ctx.lineWidth = 1.2;
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- the blizzard itself ----
  function snow(dt: number, k: number, t: number) {
    if (!ctx) return;
    const w = window.innerWidth, h = window.innerHeight;
    wind = 0.55 + 0.3 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 2.3 + 1);
    if (!still) while (flakes.length < 210) flakes.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), ph: Math.random() * TAU });
    const want = still ? 0 : Math.round(210 * k);
    ctx.save();
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + layer * 0.2})`;
      ctx.beginPath();
      for (let i = 0; i < want; i++) {
        const f = flakes[i]!;
        if (Math.min(2, Math.floor(f.z * 3)) !== layer) continue;
        f.y += (70 + f.z * 330) * dt;
        f.x += (wind * (110 + f.z * 640) + Math.sin(t * 1.4 + f.ph) * 26) * dt;
        if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
        if (f.x > w + 8) f.x = -8;
        const r = 1 + f.z * 3.2;
        ctx.moveTo(f.x + r, f.y); ctx.arc(f.x, f.y, r, 0, TAU);
      }
      ctx.fill();
    }
    // the wind drives long white streaks across the screen
    ctx.strokeStyle = `rgba(240,248,255,${0.22 * k})`; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < Math.round(26 * k); i++) {
      const u = (t * (0.25 + (i % 5) * 0.09) + i * 0.173) % 1.3, y = ((i * 97.3) % h), x = -w * 0.2 + u * w * 1.5, len = 90 + (i % 4) * 60;
      ctx.moveTo(x, y + Math.sin(i) * 20); ctx.lineTo(x + len, y + Math.sin(i) * 20 + len * 0.1);
    }
    ctx.stroke();
    ctx.restore();
  }

  function haze(k: number, flashK: number) {
    if (!ctx || k <= 0.01) return;
    const w = window.innerWidth, h = window.innerHeight, R = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(w / 2, h / 2, R * 0.32, w / 2, h / 2, R);
    g.addColorStop(0, "rgba(224,240,255,0.05)"); g.addColorStop(0.6, `rgba(214,234,252,${0.3 * k})`); g.addColorStop(1, `rgba(200,226,250,${0.72 * k})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = `rgba(212,232,250,${0.1 * k + flashK * 0.3})`; ctx.fillRect(0, 0, w, h);
  }

  // ---- ice on a square: cracks, glints and icicles ----
  const seed = (r: number, c: number, n: number) => { const v = Math.sin((r * 31 + c * 17 + n * 7.7) * 12.9898) * 43758.5453; return v - Math.floor(v); };
  function glaze(state: Ice, t: number) {
    if (!ctx || !state.frozen.length) return;
    const c = board.cell, set = new Set(state.frozen.map(([r, q]) => r + "," + q));
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [r, q] of state.frozen) {
      const x = board.left + q * c, y = board.top + r * c;
      ctx.save();
      ctx.beginPath(); ctx.rect(x + 1, y + 1, c - 2, c - 2); ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let n = 0; n < 3; n++) {
        const a = seed(r, q, n) * TAU, sx = x + c * (0.5 + Math.cos(a) * 0.5), sy = y + c * (0.5 + Math.sin(a) * 0.5);
        ctx.moveTo(sx, sy);
        const mx = lerp(sx, x + c * 0.5, 0.45) + (seed(r, q, n + 4) - 0.5) * c * 0.25, my = lerp(sy, y + c * 0.5, 0.45) + (seed(r, q, n + 5) - 0.5) * c * 0.25;
        ctx.lineTo(mx, my); ctx.lineTo(lerp(mx, x + c * 0.5, 0.6) + (seed(r, q, n + 6) - 0.5) * c * 0.2, lerp(my, y + c * 0.5, 0.6));
      }
      ctx.stroke();
      // a glint that comes and goes
      const gl = 0.5 + 0.5 * Math.sin(t * 3 + seed(r, q, 9) * TAU), gx = x + c * (0.2 + seed(r, q, 10) * 0.6), gy = y + c * (0.2 + seed(r, q, 11) * 0.5);
      ctx.fillStyle = `rgba(255,255,255,${0.2 + gl * 0.7})`;
      ctx.beginPath(); ctx.moveTo(gx, gy - 5 * gl - 1); ctx.lineTo(gx + 1.4, gy); ctx.lineTo(gx, gy + 5 * gl + 1); ctx.lineTo(gx - 1.4, gy); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(gx - 5 * gl - 1, gy); ctx.lineTo(gx, gy + 1.4); ctx.lineTo(gx + 5 * gl + 1, gy); ctx.lineTo(gx, gy - 1.4); ctx.closePath(); ctx.fill();
      ctx.restore();
      // icicles hang from a frozen square that has nothing frozen below it
      if (!set.has(r + 1 + "," + q)) {
        ctx.fillStyle = "rgba(226,244,255,.92)"; ctx.strokeStyle = "rgba(100,160,210,.9)"; ctx.lineWidth = 1;
        for (let n = 0; n < 3; n++) {
          const ix = x + c * (0.2 + n * 0.3 + (seed(r, q, 20 + n) - 0.5) * 0.08), len = c * (0.16 + seed(r, q, 30 + n) * 0.2);
          ctx.beginPath(); ctx.moveTo(ix - c * 0.06, y + c - 1); ctx.lineTo(ix, y + c - 1 + len); ctx.lineTo(ix + c * 0.06, y + c - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    }
    // once the board is sealed, one sheen sweeps across all the ice
    if (state.sealed) {
      ctx.beginPath();
      for (const [r, q] of state.frozen) ctx.rect(board.left + q * c, board.top + r * c, c, c);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      const u = ((t * 0.35) % 1.6) - 0.3, x = board.left + u * (board.side + c * 3) - c;
      const g = ctx.createLinearGradient(x - c * 1.6, 0, x + c * 1.6, c * 0.6);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.34)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(board.left - 4, board.top - 4, board.side + 8, board.side + 8);
    }
    ctx.restore();
  }

  // ---- ice spikes erupting out of a row ----
  function spikeAt(x: number, baseY: number, h: number, w: number, a: number) {
    if (!ctx || h < 1) return;
    const g = ctx.createLinearGradient(x, baseY, x, baseY - h);
    g.addColorStop(0, `rgba(120,176,226,${a})`); g.addColorStop(0.55, `rgba(214,238,255,${a})`); g.addColorStop(1, `rgba(255,255,255,${a})`);
    ctx.beginPath(); ctx.moveTo(x - w / 2, baseY); ctx.lineTo(x - w * 0.12, baseY - h * 0.62); ctx.lineTo(x + w * 0.04, baseY - h); ctx.lineTo(x + w * 0.2, baseY - h * 0.5); ctx.lineTo(x + w / 2, baseY); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = `rgba(22,48,74,${a * 0.85})`; ctx.lineWidth = 1.8; ctx.lineJoin = "round"; ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${a * 0.9})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - w * 0.12, baseY - h * 0.1); ctx.lineTo(x - w * 0.02, baseY - h * 0.8); ctx.stroke();
  }
  function spikes(state: Ice, t: number) {
    if (!ctx) return;
    const c = board.cell;
    for (const s of state.spikes) {
      const age = t - s.at, id = "spike:" + s.at.toFixed(2) + s.r + s.c, x = cx(s.c), baseY = cy(s.r) + c * 0.46;
      if (age < 0 || age > 1.4) continue;
      if (once(id)) { tone(s.wide ? 900 : 1500, s.wide ? 180 : 500, s.wide ? 0.5 : 0.25, "triangle", 0, s.wide ? 0.09 : 0.06); shake?.(s.wide ? 9 : 4, s.wide ? 380 : 180); }
      if (!s.wide) {
        for (let n = -1; n <= 1; n++) spikeAt(x + n * c * 0.22, baseY, c * (n ? 0.55 : 0.95) * ease(clamp(age / 0.14)) * (1 - ease(clamp((age - 0.7) / 0.5))), c * 0.34, 1 - clamp((age - 0.8) / 0.5));
        if (once(id + "p")) { chunks(x, cy(s.r), 9, c * 4.5, c * 0.14); puff(x, cy(s.r), 8, "200,230,255", c * 3, c * 0.3, "glow", 0.5); }
        continue;
      }
      // the whole row: spikes run outward from the source, each rising, holding a moment, and shattering
      for (let q = 0; q < state.size; q++) {
        const reach = Math.abs(q - s.c) / 16, u = (age - reach) / 0.9;
        if (u < 0 || u > 1) continue;
        const qx = cx(q), h = c * 1.5 * ease(clamp(u / 0.16)) * (1 - ease(clamp((u - 0.62) / 0.38))), a = 1 - clamp((u - 0.7) / 0.3);
        spikeAt(qx - c * 0.2, baseY, h * 0.72, c * 0.34, a);
        spikeAt(qx + c * 0.22, baseY, h * 0.55, c * 0.3, a);
        spikeAt(qx, baseY, h, c * 0.5, a);
        if (once(id + "q" + q)) { chunks(qx, cy(s.r), 5, c * 5, c * 0.13); puff(qx, cy(s.r), 3, "200,230,255", c * 3, c * 0.28, "glow", 0.45); }
      }
    }
  }

  // ---- the Yeti's fist ----
  function fistAt(x: number, bottom: number, W: number, tilt: number, a: number) {
    if (!ctx) return;
    const H = W * 0.9, top = bottom - H, line = Math.max(3, W * 0.024);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, bottom); ctx.rotate(tilt); ctx.translate(-x, -bottom);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const fur = ctx.createLinearGradient(x - W / 2, 0, x + W / 2, 0);
    fur.addColorStop(0, "#9ab8d8"); fur.addColorStop(0.3, "#f6fbff"); fur.addColorStop(0.68, "#dbe9f6"); fur.addColorStop(1, "#8aa9cc");
    // a limb with scalloped fur edges: bumps along both sides
    const limb = (y0: number, y1: number, half: number, bump: number) => {
      ctx.beginPath(); ctx.moveTo(x - half, y0);
      for (let y = y0; y < y1; y += bump * 2) ctx.quadraticCurveTo(x - half - bump * 0.9, y + bump, x - half, Math.min(y1, y + bump * 2));
      ctx.lineTo(x + half, y1);
      for (let y = y1; y > y0; y -= bump * 2) ctx.quadraticCurveTo(x + half + bump * 0.9, y - bump, x + half, Math.max(y0, y - bump * 2));
      ctx.closePath();
    };
    // the arm
    limb(-40, top + H * 0.34, W * 0.37, W * 0.07);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke();
    ctx.strokeStyle = "rgba(96,134,180,.6)"; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let y = 8, i = 0; y < top + H * 0.3; y += W * 0.11, i++) {
      for (let k = -2; k <= 2; k++) {
        const fx = x + k * W * 0.14 + (i % 2) * W * 0.07; if (Math.abs(fx - x) > W * 0.3) continue;
        ctx.moveTo(fx - W * 0.025, y); ctx.lineTo(fx, y + W * 0.045); ctx.lineTo(fx + W * 0.025, y);
      }
    }
    ctx.stroke();
    // the hand: wider than the arm, its own fur sticking out at the sides
    ctx.beginPath(); ctx.roundRect(x - W / 2, top + H * 0.2, W, H * 0.62, W * 0.18);
    ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke();
    ctx.fillStyle = "#f6fbff"; ctx.lineWidth = Math.max(2, line * 0.7);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const fy = top + H * (0.28 + i * 0.13), ex = x + side * W / 2;
      ctx.beginPath(); ctx.moveTo(ex, fy); ctx.lineTo(ex + side * W * 0.075, fy + H * 0.055); ctx.lineTo(ex, fy + H * 0.11); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // four curled fingers, each ending in a dark claw
    const fw = W * 0.215;
    for (let i = 0; i < 4; i++) {
      const fx = x - W * 0.375 + i * W * 0.25, fy = bottom - H * 0.36;
      ctx.beginPath(); ctx.roundRect(fx - fw / 2, fy, fw, H * 0.32, fw * 0.45);
      const g = ctx.createLinearGradient(fx - fw / 2, 0, fx + fw / 2, 0);
      g.addColorStop(0, "#c4d9ee"); g.addColorStop(0.4, "#ffffff"); g.addColorStop(1, "#b4cde6");
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke();
      ctx.strokeStyle = "rgba(70,110,160,.75)"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.3, fy + H * 0.1); ctx.quadraticCurveTo(fx, fy + H * 0.14, fx + fw * 0.3, fy + H * 0.1); ctx.stroke();
      // the claw
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.26, bottom - H * 0.08); ctx.quadraticCurveTo(fx - fw * 0.2, bottom + H * 0.12, fx + fw * 0.05, bottom + H * 0.2); ctx.quadraticCurveTo(fx + fw * 0.3, bottom + H * 0.06, fx + fw * 0.26, bottom - H * 0.08); ctx.closePath();
      ctx.fillStyle = "#26405c"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, line * 0.7); ctx.stroke();
      ctx.strokeStyle = "rgba(190,226,255,.8)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.1, bottom - H * 0.02); ctx.quadraticCurveTo(fx - fw * 0.06, bottom + H * 0.06, fx, bottom + H * 0.12); ctx.stroke();
    }
    // the thumb, tucked against the side of the hand
    ctx.beginPath(); ctx.ellipse(x - W * 0.44, top + H * 0.56, W * 0.11, H * 0.15, 0.35, 0, TAU);
    ctx.fillStyle = "#eaf3fb"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke();
    ctx.strokeStyle = "rgba(70,110,160,.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - W * 0.5, top + H * 0.6); ctx.quadraticCurveTo(x - W * 0.45, top + H * 0.64, x - W * 0.4, top + H * 0.6); ctx.stroke();
    // frost: a bright rim along the left side and a few icicles hanging off the claws' knuckles
    ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - W * 0.46, top + H * 0.3); ctx.lineTo(x - W * 0.46, top + H * 0.62); ctx.stroke();
    ctx.fillStyle = "rgba(226,246,255,.95)"; ctx.strokeStyle = "rgba(100,160,210,.95)"; ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const ix = x - W * 0.45 + i * W * 0.225, len = H * (0.1 + ((i * 37) % 5) * 0.025);
      ctx.beginPath(); ctx.moveTo(ix - W * 0.025, top + H * 0.82); ctx.lineTo(ix, top + H * 0.82 + len); ctx.lineTo(ix + W * 0.025, top + H * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- the end: the ice cracks from where the fist landed, melts, and drains downward through the board ----
  function cracks(x: number, y: number, age: number, a: number) {
    if (!ctx) return;
    const c = board.cell, n = 11;
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [w, al, rgb] of [[7, 0.22, "130,190,245"], [2.2, 0.95, "246,252,255"]] as const) {
      ctx.strokeStyle = `rgba(${rgb},${al * a})`; ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * TAU + seed(i, 3, 1) * 0.5, reach = board.side * (0.5 + seed(i, 4, 2) * 0.55) * ease(clamp(age / 0.5));
        let px = x, py = y;
        ctx.moveTo(px, py);
        for (let j = 1; j <= 7; j++) {
          const rr = reach * (j / 7), aa = ang + (seed(i, j, 5) - 0.5) * 0.45;
          px = x + Math.cos(aa) * rr; py = y + Math.sin(aa) * rr; ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
    void c;
  }
  function water(t: number, level: number, dt: number) {
    if (!ctx || level < 0.005) return;
    const left = board.left - 6, right = board.left + board.side + 6, bottom = board.top + board.side + 6, top = board.top + board.side * (1 - level);
    const wave = (x: number) => Math.sin(x * 0.04 + t * 2.4) * 2.6 + Math.sin(x * 0.09 - t * 1.7) * 1.4;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(left, bottom);
    for (let x = left; x <= right; x += 10) ctx.lineTo(x, top + wave(x));
    ctx.lineTo(right, top + wave(right)); ctx.lineTo(right, bottom); ctx.closePath();
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, "rgba(140,206,250,.4)"); g.addColorStop(1, "rgba(40,100,170,.5)");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(236,248,255,.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); for (let x = left; x <= right; x += 10) (x === left ? ctx.moveTo(x, top + wave(x)) : ctx.lineTo(x, top + wave(x))); ctx.stroke();
    ctx.restore();
    if (!still && Math.random() < dt * 26) puff(left + Math.random() * (right - left), bottom, 1, "170,214,250", 70, 4, "drop", 0.7, 520);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const state = effect?.iceage?.();
    if (!state || !ctx || !measure()) return;
    const t = state.t, c = board.cell, k = state.blizzard;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    flash = Math.max(0, flash - dt * 2.2);
    if (once("omen")) { tone(62, 40, 3.6, "triangle", 0, 0.1); tone(900, 420, 2.8, "sine", 0.3, 0.025); tone(130, 70, 3, "sawtooth", 0.1, 0.03); shake?.(5, 600); }

    haze(k, flash);
    const away = 1 - clamp((t - ICE.fist) / (ICE.drainTo - ICE.fist));
    frost(ease(clamp(t / 12)), away);

    // the frost a wave is about to bring, then its front crossing two rows
    for (const w of state.waves) {
      const top = board.top + w.rows[0] * c, left = board.left, wide = board.side;
      if (t < w.at) {
        const u = clamp(1 - (w.at - t) / ICE.tele);
        ctx.save();
        ctx.fillStyle = `rgba(190,226,255,${(0.1 + 0.08 * Math.sin(t * 14)) * u})`; ctx.fillRect(left, top, wide, c * 2);
        ctx.strokeStyle = `rgba(226,244,255,${0.7 * u})`; ctx.lineWidth = 2; ctx.setLineDash([c * 0.3, c * 0.2]); ctx.lineDashOffset = -t * c * 2;
        ctx.strokeRect(left + 1, top + 1, wide - 2, c * 2 - 2);
        ctx.restore();
        if (once("warn:" + w.id)) { tone(300, 1100, 0.9, "sawtooth", 0, 0.05); tone(1800, 900, 0.5, "triangle", 0.2, 0.03); }
        continue;
      }
      const reach = state.size * c * w.front, x0 = w.side ? left + wide : left, dir = w.side ? -1 : 1;
      if (w.front < 1 && !still) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(x0, 0, x0 + dir * reach, 0);
        g.addColorStop(0, "rgba(180,220,255,0)"); g.addColorStop(1, "rgba(220,240,255,.32)");
        ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x0 + dir * reach), top, reach, c * 2);
        const fx = x0 + dir * reach, glow = ctx.createLinearGradient(fx - dir * c * 0.7, 0, fx + dir * c * 0.15, 0);
        glow.addColorStop(0, "rgba(255,255,255,0)"); glow.addColorStop(1, "rgba(255,255,255,.85)");
        ctx.fillStyle = glow; ctx.fillRect(Math.min(fx - dir * c * 0.7, fx + dir * c * 0.15), top, c * 0.85, c * 2);
        ctx.restore();
        if (chance(1)) puff(fx, top + Math.random() * c * 2, 2, "226,244,255", c * 3, c * 0.1, "chunk", 0.6, c * 6);
      }
      if (once("hit:" + w.id)) { tone(2400, 700, 0.5, "square", 0, 0.05); tone(80, 38, 1, "sawtooth", 0.05, 0.1); shake?.(5, 320); }
    }

    glaze(state, t);

    if (state.sealed && once("seal")) {
      flash = Math.max(flash, flashNow(0.9)); shake?.(8, 520);
      tone(3000, 500, 0.9, "square", 0, 0.06); tone(70, 30, 1.8, "sawtooth", 0.05, 0.14); tone(1500, 2400, 0.6, "triangle", 0.1, 0.04);
      for (const [r, q] of state.frozen) puff(cx(q), cy(r), 2, "226,244,255", c * 3, c * 0.12, "chunk", 0.6, c * 5);
    }

    // what thawing looks like: warm light running along the ice from the vent, and water dripping off it
    for (const v of state.vents) {
      if (!v.done) continue;
      const age = t - v.doneAt, rows: [number, number] = v.kind === "wave" ? (state.waves.find(w => w.id === v.id)?.rows ?? [0, 1]) : [Math.round(+v.id.slice(1) * state.size / 3), Math.round((+v.id.slice(1) + 1) * state.size / 3) - 1];
      if (age < 0 || age > 1) continue;
      if (once("thaw:" + v.id)) { tone(500, 1500, 0.7, "sine", 0, 0.07); tone(2400, 1200, 0.3, "triangle", 0.1, 0.03); }
      const top = board.top + rows[0] * c, h = (rows[1] - rows[0] + 1) * c, from = v.side ? board.left + board.side : board.left, dir = v.side ? -1 : 1, run = board.side * ease(clamp(age / 0.6));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createLinearGradient(from, 0, from + dir * run, 0);
      g.addColorStop(0, `rgba(255,170,70,${0.5 * (1 - age)})`); g.addColorStop(1, "rgba(255,170,70,0)");
      ctx.fillStyle = g; ctx.fillRect(Math.min(from, from + dir * run), top, run, h);
      ctx.restore();
    }
    for (const m of state.melts) {
      if (!once(`melt:${m.r},${m.c},${m.at.toFixed(2)}`)) continue;
      puff(cx(m.c), cy(m.r), 7, "170,214,250", c * 2.4, c * 0.07, "drop", 0.8, c * 9);
      puff(cx(m.c), cy(m.r), 2, "255,226,190", c * 1.2, c * 0.4, "glow", 0.7);
    }

    spikes(state, t);

    // the blizzard's shards: one flies in from the upper left and takes a square
    for (const s of state.shards) {
      const k0 = (t - (s.at - ICE.gustFly)) / ICE.gustFly, x = cx(s.c), y = cy(s.r);
      if (k0 < 0) continue;
      if (once("gust:" + s.at.toFixed(2))) tone(1800, 500, 0.5, "sawtooth", 0, 0.04);
      if (k0 <= 1) {
        const u = ease(k0), hx = lerp(x - c * 7, x, u), hy = lerp(y - c * 4.4, y, u), ang = Math.atan2(y - hy, x - hx);
        ctx.save();
        ctx.translate(hx, hy); ctx.rotate(ang);
        ctx.globalCompositeOperation = "lighter";
        const tail = ctx.createLinearGradient(-c * 2.4, 0, 0, 0);
        tail.addColorStop(0, "rgba(200,232,255,0)"); tail.addColorStop(1, "rgba(235,248,255,.7)");
        ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(-c * 2.4, 0); ctx.lineTo(0, -c * 0.1); ctx.lineTo(0, c * 0.1); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.beginPath(); ctx.moveTo(c * 0.34, 0); ctx.lineTo(-c * 0.05, -c * 0.12); ctx.lineTo(-c * 0.3, 0); ctx.lineTo(-c * 0.05, c * 0.12); ctx.closePath();
        ctx.fillStyle = "#f2faff"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.restore();
      } else if (s.done && once("gusthit:" + s.at.toFixed(2))) {
        chunks(x, y, 10, c * 5, c * 0.14); puff(x, y, 6, "210,236,255", c * 3, c * 0.3, "glow", 0.5);
        tone(1900, 400, 0.25, "square", 0, 0.05); shake?.(4, 160);
      }
    }

    // heat vents: a warm glow, rising air, and a line to the ice they will thaw
    for (const [i, v] of state.vents.entries()) {
      const live = !v.done && t >= v.from && t < v.until;
      const x = v.side ? board.left + board.side + c * 0.18 : board.left - c * 0.18;
      let y = cy(v.row);
      if (state.slide) y = clamp(y + Math.sin(t * 1.5 + i * 2) * c * 1.3, board.top + c * 0.5, board.top + board.side - c * 0.5);
      handle(v.id, x, y, Math.max(66, c * 1.25), v.max > 1 ? v.max : 0, v.hp, live);
      if (!live) continue;
      if (once("vent:" + v.id)) { tone(420, 880, 0.4, "triangle", 0, 0.05); puff(x, y, 14, "255,190,100", c * 3, c * 0.2, "glow", 0.6); }
      const u = clamp((t - v.from) / 0.35), pulse = 0.7 + 0.3 * Math.sin(t * 8 + i);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const r = c * (1 + pulse * 0.25), g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,170,70,${0.65 * u})`); g.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();
      // how long it stays: a thin ring that runs down
      const left = clamp((v.until - t) / Math.max(0.1, v.until - v.from));
      ctx.save();
      ctx.strokeStyle = `rgba(255,214,150,${0.9 * u})`; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(x, y, Math.max(36, c * 0.7) + 6, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
      ctx.restore();
      if (!still && Math.random() < dt * 14) puff(x + (Math.random() - 0.5) * c * 0.6, y - c * 0.3, 1, "255,226,190", 40, c * 0.3, "glow", 0.9);
    }

    // after the fist: cracks, then water, which drains down and away
    const f = state.fist;
    if (f.landed) {
      const age = t - f.at, imp = f.impact, ix = imp.length ? imp.reduce((s, q) => s + cx(q[1]), 0) / imp.length : board.left + board.side / 2, iy = imp.length ? cy(imp[0]![0]) : board.top + board.side / 2;
      cracks(ix, iy, age, clamp(1 - (age - 0.9) / 1.6));
      water(t, 0.5 * ease(clamp(age / 0.7)) * (1 - ease(clamp((age - 0.9) / (ICE.drainTo - ICE.fist - 0.9)))), dt);
    }

    // the fist: raised over the middle with a growing shadow, then down
    if (t >= ICE.raise - 0.05 && t < ICE.drainTo) {
      const imp = f.impact, ix = imp.length ? imp.reduce((s, q) => s + cx(q[1]), 0) / imp.length : board.left + board.side / 2, iy = imp.length ? cy(imp[0]![0]) : board.top + board.side / 2;
      const W = clamp(c * 3.5, 150, 360), H = W * 0.82, rise = ease(f.raise), hover = board.top - c * 0.1;
      let bottom = lerp(-H * 1.3, hover, rise) + (f.landed ? 0 : Math.sin(t * 17) * 2.5 * rise);
      let a = 1;
      if (f.landed) {
        const age = t - f.at;
        bottom = age < 0.12 ? lerp(hover, iy + c * 0.55, ease(age / 0.12)) : age < 0.65 ? iy + c * 0.55 : lerp(iy + c * 0.55, -H * 0.6, ease(clamp((age - 0.65) / 1.2)));
        a = 1 - clamp((age - 1.3) / 0.7);
      }
      if (once("raise")) { tone(48, 80, 2.4, "sawtooth", 0, 0.12); tone(200, 90, 1.4, "triangle", 0.2, 0.05); }
      // the shadow it throws on the board
      if (!f.landed) {
        const sh = ctx.createRadialGradient(ix, board.top + board.side * 0.5, 0, ix, board.top + board.side * 0.5, board.side * 0.7);
        sh.addColorStop(0, `rgba(8,22,44,${0.38 * rise * rise})`); sh.addColorStop(1, "rgba(8,22,44,0)");
        ctx.fillStyle = sh; ctx.fillRect(board.left - c * 2, board.top - c * 2, board.side + c * 4, board.side + c * 4);
        // the knuckles' mark on the squares they will hit
        ctx.save();
        ctx.strokeStyle = `rgba(255,120,90,${(0.5 + 0.4 * Math.sin(t * 12)) * rise})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.25, c * 0.15]);
        for (const [r, q] of imp) ctx.strokeRect(board.left + q * c + 2, board.top + r * c + 2, c - 4, c - 4);
        ctx.restore();
      }
      fistAt(ix, bottom, W, f.landed ? 0 : Math.sin(t * 9) * 0.015 * rise, a);
      if (f.landed && once("slam")) {
        flash = Math.max(flash, flashNow(1)); shake?.(20, 900);
        tone(46, 20, 1.8, "sawtooth", 0, 0.24); tone(120, 40, 1, "triangle", 0.02, 0.16); tone(3000, 300, 0.9, "square", 0.05, 0.08);
        for (const [r, q] of state.broke) { chunks(cx(q), cy(r), 14, c * 8, c * 0.2); puff(cx(q), cy(r), 4, "226,244,255", c * 4, c * 0.4, "glow", 0.7); }
        for (const [r, q] of imp) { chunks(cx(q), cy(r), 10, c * 9, c * 0.22); puff(cx(q), cy(r), 3, "255,255,255", c * 5, c * 0.5, "glow", 0.6); }
        // a ring running out along the ground
        for (let i = 0; i < 40; i++) puff(ix, iy + c * 0.3, 1, "235,248,255", c * 11 * (i % 2 ? 1 : -1), c * 0.1, "chunk", 0.6, c * 4);
      }
    }

    snow(dt, k, t);
    drawParts(dt);
    if (flash > 0.01 && !still) { ctx.fillStyle = `rgba(230,244,255,${flash * 0.3})`; ctx.fillRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  raf = requestAnimationFrame(frame);
  return {
    tick(next: Effect) { effect = next; },
    /** The end: the blizzard thins and what is left fades over a second and a half, then goes. */
    drain() {
      root.classList.add("gone");
      hitEls.forEach(h => h.el.classList.remove("on"));
      setTimeout(() => this.stop(), 1700);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}

export type { Ice, Pt };
