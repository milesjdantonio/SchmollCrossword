// What Thunderhead's storm looks like: a black cloud bank over the board, rain, water rising over every square, bolts that
// are aimed at squares a moment ahead (and run along any row the water has reached), two lightning rods you drag to
// catch them, hail, and the storm's eye that opens over two columns before the mega-bolt. Everything is drawn on one
// canvas; only what you grab or click (the rods, the eye) is an element.
import { type Effect, STORM, type Tempest } from "./effects";
import type { Host } from "./host";
import { MARK } from "./armada-view";

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type Pt = [number, number];
interface Bolt { main: Pt[]; branches: Pt[][]; born: number; life: number; w: number; tone: "white" | "blue" }
interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: "glow" | "drop"; rgb: string; g: number }
interface Drop { x: number; y: number; v: number; l: number }
interface Ripple { x: number; age: number; r: number }

export const STORM_CSS = `
.tv{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.6s ease}
.tv.gone{opacity:0}
.tv-shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(10,18,40,.25) 20%,rgba(4,8,22,.62) 100%);opacity:0;transition:opacity 2.4s ease}
.tv-shade.on{opacity:1}
.tv canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.tv-rod,.tv-hit{position:absolute;left:0;top:0;z-index:4;padding:0;background:none;opacity:0;transition:opacity .3s;touch-action:none;pointer-events:auto}
.tv-rod{border:2.5px dashed rgba(190,226,255,.9);border-radius:50%;cursor:grab;box-shadow:0 0 14px rgba(150,205,255,.55),inset 0 0 12px rgba(150,205,255,.3);animation:tv-pulse 1.1s ease-in-out infinite alternate}
.tv-rod:active{cursor:grabbing}
.tv-rod.hot{border-color:rgba(255,150,90,.9);box-shadow:0 0 14px rgba(255,120,60,.5)}
.tv-hit{border:0;cursor:crosshair}
.tv-rod.on,.tv-hit.on{opacity:1}
.tv-rod:not(.on),.tv-hit:not(.on){pointer-events:none}
.tv-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 7px #9fd0ff);animation:av-look .6s ease-in-out infinite alternate}
.tv-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.tv-hit i{width:9px;height:11px;background:#9fd0ff;border:1.5px solid #14203a;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.tv-hit i.off{background:#3a4660}
@keyframes tv-pulse{to{transform:scale(1.06)}}
@keyframes tv-out{to{opacity:0;filter:saturate(.3)}}
.ult-mark.ult-scorch,.ult-mark.ult-scorch-out{background:radial-gradient(circle at 50% 54%,rgba(10,12,22,.8) 0 26%,rgba(40,52,90,.55) 62%,rgba(20,26,50,.25) 100%);box-shadow:inset 0 0 10px 2px rgba(150,200,255,.7),inset 0 0 0 2px rgba(14,18,34,.7)}
.ult-mark.ult-scorch{animation:tv-glow 1.1s ease-in-out infinite alternate}
.ult-mark.ult-scorch-out{animation:tv-out 3s ease-in forwards}
@keyframes tv-glow{to{box-shadow:inset 0 0 14px 3px rgba(210,235,255,.9),inset 0 0 0 2px rgba(14,18,34,.7)}}
@media (prefers-reduced-motion:reduce){.tv-rod,.tv-hit svg,.ult-mark.ult-scorch,.ult-mark.ult-scorch-out{animation:none}}
`;

export function createStormView(
  host: Host, still: boolean, click: (id: string) => void, drag: (id: string, r: number, c: number) => void,
  tone: (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void,
  shake?: (amount: number, ms: number) => void,
) {
  const root = document.createElement("div"), shade = document.createElement("div"), canvas = document.createElement("canvas");
  root.className = "tv";
  shade.className = "tv-shade";
  root.setAttribute("aria-hidden", "true");
  root.append(shade, canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d");
  const bolts: Bolt[] = [], sparks: Spark[] = [], drops: Drop[] = [], ripples: Ripple[] = [];
  const seen = new Set<string>();
  const rodEls = new Map<string, HTMLButtonElement>();
  let eyeEl: { el: HTMLButtonElement; hp: number } | null = null;
  let effect: Effect | null = null, raf = 0, last = 0, flash = 0, shutAt = -1, dragging: string | null = null;
  let board = { left: 0, top: 0, cell: 0, side: 0 };

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    board = { left: a.left, top: a.top, cell: (b.bottom - a.top) / host.size, side: b.bottom - a.top };
    const dpr = Math.min(1.25, window.devicePixelRatio || 1), w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  const cx = (c: number) => board.left + (c + 0.5) * board.cell;
  const cy = (r: number) => board.top + (r + 0.5) * board.cell;
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));

  // ---- the rods you drag and the eye you click ----
  function rodHandle(id: string) {
    let el = rodEls.get(id);
    if (el) return el;
    el = document.createElement("button");
    el.type = "button";
    el.className = "tv-rod";
    el.setAttribute("aria-label", "Drag the lightning rod");
    let grab: Pt = [0, 0];
    el.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      try { el!.setPointerCapture(e.pointerId); } catch { /* a pointer that has already gone */ }
      dragging = id;
      const st = effect?.tempest?.(), rod = st?.rods.find(x => x.id === id);
      grab = rod ? [cx(rod.c) - e.clientX, cy(rod.r) - e.clientY] : [0, 0];
      tone(600, 900, 0.1, "triangle", 0, 0.05);
    });
    el.addEventListener("pointermove", e => {
      if (dragging !== id) return;
      drag(id, (e.clientY + grab[1] - board.top) / board.cell - 0.5, (e.clientX + grab[0] - board.left) / board.cell - 0.5);
    });
    const drop = () => { if (dragging === id) dragging = null; };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
    // arrow keys move a focused rod a square at a time
    el.addEventListener("keydown", e => {
      const rod = effect?.tempest?.().rods.find(x => x.id === id);
      const d = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, Pt>)[e.key];
      if (!rod || !d) return;
      e.preventDefault();
      drag(id, rod.r + d[0], rod.c + d[1]);
    });
    root.append(el);
    rodEls.set(id, el);
    return el;
  }
  function eyeHandle(x: number, y: number, size: number, hp: number, on: boolean) {
    if (!eyeEl) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "tv-hit";
      el.setAttribute("aria-label", "Shut the storm's eye");
      el.innerHTML = MARK + "<span>" + "<i></i>".repeat(STORM.eyeHits) + "</span>";
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); click("eye"); tone(1000, 340, 0.14, "square", 0, 0.05); });
      root.append(el);
      eyeEl = { el, hp: -1 };
    }
    const h = eyeEl;
    h.el.classList.toggle("on", on);
    h.el.style.width = h.el.style.height = size + "px";
    h.el.style.transform = `translate(${clamp(x - size / 2, 0, window.innerWidth - size)}px,${clamp(y - size / 2, 0, window.innerHeight - size)}px)`;
    if (hp !== h.hp) { h.hp = hp; [...h.el.querySelectorAll("i")].forEach((pip, i) => pip.classList.toggle("off", i >= hp)); }
  }

  // ---- lightning ----
  function jag(x0: number, y0: number, x1: number, y1: number, rough: number): Pt[] {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(5, Math.floor(len / 16)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    const pts: Pt[] = [[x0, y0]];
    for (let i = 1; i < n; i++) {
      const k = i / n, off = (Math.random() - 0.5) * rough * (1 - Math.abs(k - 0.5) * 0.4);
      pts.push([x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off]);
    }
    pts.push([x1, y1]);
    return pts;
  }
  function bolt(x0: number, y0: number, x1: number, y1: number, w: number, life = 0.55, kind: Bolt["tone"] = "blue", rough = board.cell * 0.9) {
    if (still) return;
    const main = jag(x0, y0, x1, y1, rough), branches: Pt[][] = [];
    for (let i = 2; i < main.length - 2; i++) {
      if (Math.random() > 0.3) continue;
      const [bx, by] = main[i]!, side = Math.random() < 0.5 ? -1 : 1, reach = Math.hypot(x1 - x0, y1 - y0) * (0.12 + Math.random() * 0.18);
      branches.push(jag(bx, by, bx + side * reach * (0.5 + Math.random() * 0.7), by + reach * (0.6 + Math.random() * 0.5) * Math.sign(y1 - y0 || 1), rough * 0.6));
    }
    bolts.push({ main, branches, born: last / 1000, life, w, tone: kind });
  }
  function drawBolts(now: number) {
    if (!ctx) return;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i]!, age = now - b.born;
      if (age > b.life) { bolts.splice(i, 1); continue; }
      const fade = clamp(1 - age / b.life), flick = age < 0.14 ? 1 : 0.55 + 0.45 * Math.random(), a = fade * fade * flick;
      const path = (pts: Pt[]) => { ctx.beginPath(); pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      const glow = b.tone === "blue" ? "120,170,255" : "200,225,255";
      for (const [mul, rgb, al] of [[7, glow, 0.14], [2.6, "160,200,255", 0.45], [1, "255,255,255", 0.95]] as const) {
        ctx.strokeStyle = `rgba(${rgb},${al * a})`; ctx.lineWidth = Math.max(1, b.w * mul);
        path(b.main);
        ctx.lineWidth = Math.max(1, b.w * mul * 0.5);
        b.branches.forEach(path);
      }
      ctx.restore();
    }
  }

  // ---- particles ----
  function puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind: Spark["kind"] = "glow", life = 0.8, g = 0) {
    if (still) return;
    for (let i = 0; i < n && sparks.length < 500; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.9);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === "drop" ? speed * 0.5 : 0), age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.5 + Math.random() * 0.8), kind, rgb, g });
    }
  }
  function drawSparks(dt: number) {
    if (!ctx) return;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; s.vx *= 1 - dt * 0.7;
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of sparks) {
      const k = s.age / s.life, r = s.size * (s.kind === "glow" ? 1 - k * 0.5 : 1), a = 0.9 * (1 - k);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, `rgba(${s.rgb},${a})`); g.addColorStop(1, `rgba(${s.rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // ---- the sky ----
  function clouds(t: number, k: number, lit: number) {
    if (!ctx || k <= 0.01) return;
    const c = board.cell, y0 = Math.max(36, board.top - c * 0.95) - (1 - k) * c * 3, x0 = board.left - c * 1.6, w = board.side + c * 3.2;
    for (let i = 0; i < 26; i++) {
      const f = i / 25, x = x0 + f * w + Math.sin(t * 0.22 + i * 1.7) * c * 0.5, y = y0 + Math.sin(i * 2.3 + t * 0.3) * c * 0.22 + (i % 3) * c * 0.1;
      const r = c * (1.1 + ((i * 7) % 5) * 0.16);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const base = 22 + (i % 4) * 5 + lit * 90;
      g.addColorStop(0, `rgba(${base},${base + 6},${base + 26},${0.92 * k})`); g.addColorStop(0.6, `rgba(${base - 4},${base + 2},${base + 22},${0.6 * k})`); g.addColorStop(1, `rgba(${base},${base + 6},${base + 30},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  function water(t: number, level: number, dt: number) {
    if (!ctx || level < 0.004) return;
    const left = board.left - 8, right = board.left + board.side + 8, bottom = board.top + board.side + 8, top = board.top + board.side * (1 - level);
    const wave = (x: number) => Math.sin(x * 0.035 + t * 2.2) * 3 + Math.sin(x * 0.071 - t * 1.6) * 1.8;
    const path = () => { ctx.beginPath(); ctx.moveTo(left, bottom); for (let x = left; x <= right; x += 10) ctx.lineTo(x, top + wave(x)); ctx.lineTo(right, top + wave(right)); ctx.lineTo(right, bottom); ctx.closePath(); };
    ctx.save();
    path();
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, "rgba(104,178,236,.34)"); g.addColorStop(1, "rgba(20,62,128,.5)");
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // light wobbling on the bottom: caustics, and bubbles rising
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(190,232,255,.1)"; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      const y = top + 12 + i * (bottom - top) / 9;
      for (let x = left; x <= right; x += 14) { const yy = y + Math.sin(x * 0.05 + t * 1.4 + i) * 6 + Math.sin(x * 0.11 - t * 0.9 + i * 2) * 3; x === left ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(226,244,255,.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); for (let x = left; x <= right; x += 10) (x === left ? ctx.moveTo(x, top + wave(x)) : ctx.lineTo(x, top + wave(x))); ctx.stroke();
    ctx.restore();
    // raindrops land on it
    if (!still && Math.random() < dt * 40) ripples.push({ x: left + Math.random() * (right - left), age: 0, r: 0 });
    ctx.save();
    ctx.strokeStyle = "rgba(220,240,255,.55)"; ctx.lineWidth = 1.4;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i]!;
      rp.age += dt;
      if (rp.age > 0.7) { ripples.splice(i, 1); continue; }
      const k = rp.age / 0.7;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath(); ctx.ellipse(rp.x, top + wave(rp.x) + 1, 4 + k * 16, 1.5 + k * 5, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  function rain(dt: number, k: number) {
    if (!ctx || still) return;
    const want = Math.round(240 * k);
    while (drops.length < want) drops.push({ x: Math.random() * (window.innerWidth + 200) - 100, y: Math.random() * -window.innerHeight, v: 900 + Math.random() * 500, l: 12 + Math.random() * 14 });
    if (drops.length > want) drops.length = want;
    ctx.save();
    ctx.strokeStyle = "rgba(196,220,255,.42)"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const d of drops) {
      d.y += d.v * dt; d.x += d.v * dt * 0.2;
      if (d.y > window.innerHeight + 20) { d.y = -20 - Math.random() * 200; d.x = Math.random() * (window.innerWidth + 200) - 100; }
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.2, d.y - d.l);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRod(x: number, y: number, c: number, appear: number, ready: boolean, cool: number, field: boolean, t: number) {
    if (!ctx || appear <= 0) return;
    const h = c * 0.62 * appear, tipY = y - h;
    ctx.save();
    if (field) {
      ctx.strokeStyle = ready ? "rgba(170,222,255,.4)" : "rgba(255,160,110,.22)"; ctx.lineWidth = 2;
      ctx.setLineDash([c * 0.22, c * 0.2]); ctx.lineDashOffset = -t * c * 0.6;
      ctx.beginPath(); ctx.arc(x, y, STORM.catch * c, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(x, y + c * 0.32, c * 0.3, c * 0.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#44546a"; ctx.strokeStyle = "#0f1626"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x, y + c * 0.26, c * 0.24, c * 0.08, 0, 0, TAU); ctx.fill(); ctx.stroke();
    const pole = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
    pole.addColorStop(0, "#5a6a82"); pole.addColorStop(0.5, "#cfdcef"); pole.addColorStop(1, "#44546a");
    ctx.strokeStyle = "#0f1626"; ctx.lineWidth = Math.max(7, c * 0.13); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y + c * 0.24); ctx.lineTo(x, tipY); ctx.stroke();
    ctx.strokeStyle = pole; ctx.lineWidth = Math.max(4, c * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y + c * 0.24); ctx.lineTo(x, tipY); ctx.stroke();
    ctx.fillStyle = "#e0b062"; ctx.fillRect(x - c * 0.07, y - h * 0.35, c * 0.14, c * 0.05);
    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.75 + 0.25 * Math.sin(t * 9), r = c * (ready ? 0.34 : 0.22) * pulse, g = ctx.createRadialGradient(x, tipY, 0, x, tipY, r);
    g.addColorStop(0, ready ? "rgba(235,248,255,.95)" : "rgba(255,200,140,.8)"); g.addColorStop(0.4, ready ? "rgba(120,190,255,.6)" : "rgba(255,110,60,.45)"); g.addColorStop(1, "rgba(80,140,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, tipY - r, r * 2, r * 2);
    if (!ready && cool > 0) { ctx.strokeStyle = "rgba(255,190,140,.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, tipY, c * 0.3, -Math.PI / 2, -Math.PI / 2 + TAU * cool); ctx.stroke(); }
    ctx.restore();
  }

  function eyeAt(t: number, x: number, y: number, R: number, open: number, shut: number) {
    if (!ctx || open <= 0.01) return;
    const ry = R * 0.62 * open * (1 - shut * 0.92);
    ctx.save();
    ctx.translate(x, y);
    const ring = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.5);
    ring.addColorStop(0, "rgba(10,14,34,.95)"); ring.addColorStop(0.55, "rgba(18,26,58,.8)"); ring.addColorStop(1, "rgba(18,26,58,0)");
    ctx.fillStyle = ring; ctx.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
    ctx.beginPath(); ctx.ellipse(0, 0, R, Math.max(2, ry), 0, 0, TAU);
    ctx.fillStyle = "#070b1d"; ctx.fill();
    ctx.clip();
    if (shut < 0.9) {
      ctx.globalCompositeOperation = "lighter";
      const iris = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.62);
      iris.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - shut)})`); iris.addColorStop(0.35, `rgba(150,200,255,${0.8 * (1 - shut)})`); iris.addColorStop(1, "rgba(60,100,230,0)");
      ctx.fillStyle = iris; ctx.fillRect(-R, -R, R * 2, R * 2);
      ctx.strokeStyle = `rgba(180,215,255,${0.5 * (1 - shut)})`; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, 0, R * (0.3 + i * 0.16), R * (0.2 + i * 0.1), t * (i % 2 ? 0.8 : -0.6) + i, 0.2, Math.PI * 1.2); ctx.stroke(); }
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(170,210,255,.7)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x, y, R, Math.max(2, ry), 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const state = effect?.tempest?.();
    if (!state || !ctx || !measure()) return;
    const t = state.t, c = board.cell, size = state.size;
    const storm = ease(clamp(t / STORM.omen)) * (1 - clamp((t - STORM.drainFrom) / 5.2) * 0.85);
    shade.classList.toggle("on", t < STORM.seconds - 1.5);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (once("omen")) { tone(55, 38, 3.4, "sawtooth", 0, 0.1); tone(110, 80, 2.8, "triangle", 0.3, 0.04); }
    flash = Math.max(0, flash - dt * 2.6);

    clouds(t, storm, flash);
    rain(dt, storm);
    water(t, state.water, dt);
    const waterTop = board.top + board.side * (1 - state.water);
    const wet = (r: number) => r + 0.5 >= size - state.water * size;
    const cloudY = Math.max(36, board.top - c * 0.95);

    // bolts that are coming: the squares they will take, and whether a rod is ready to catch them
    for (const sk of state.strikes) {
      if (sk.done || t < sk.at) continue;
      const u = clamp((t - sk.at) / STORM.tele), x = cx(sk.c), y = cy(sk.r), row = wet(sk.r) && !sk.dud;
      const caught = state.rods.some(rd => rd.hotUntil <= t && Math.hypot(rd.r - sk.r, rd.c - sk.c) <= STORM.catch);
      const col = caught ? "150,226,255" : "255,236,150";
      ctx.save();
      if (row) {
        ctx.fillStyle = `rgba(${col},${(0.1 + 0.16 * Math.sin(t * 14) ** 2) * clamp(u * 4)})`;
        ctx.fillRect(board.left, board.top + sk.r * c, board.side, c);
        ctx.strokeStyle = `rgba(${col},${0.7 * clamp(u * 4)})`; ctx.lineWidth = 2; ctx.setLineDash([c * 0.3, c * 0.2]); ctx.lineDashOffset = -t * c * 3;
        ctx.strokeRect(board.left + 1, board.top + sk.r * c + 1, board.side - 2, c - 2); ctx.setLineDash([]);
      } else {
        ctx.fillStyle = `rgba(${col},${0.16 * clamp(u * 4)})`;
        ctx.fillRect(x - c * 1.5, y - c * 1.5, c * 3, c * 3);
      }
      const ring = lerp(c * 2.4, c * 0.6, ease(u));
      ctx.strokeStyle = `rgba(${col},${0.95 * clamp(u * 4)})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.28, c * 0.18]); ctx.lineDashOffset = t * c * 2.4;
      ctx.beginPath(); ctx.arc(x, y, ring, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // the air crackling between the cloud and the square
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(${col},${0.35 * u})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, cloudY);
      for (let i = 1; i <= 9; i++) ctx.lineTo(x + (Math.random() - 0.5) * c * 0.5 * u, lerp(cloudY, y - c * 0.4, i / 9));
      ctx.stroke();
      ctx.restore();
    }

    // bolts landing: to a rod (and back up to the cloud), or onto the board
    for (const sk of state.strikes) {
      if (!sk.done || !once("land:" + sk.id)) continue;
      const sx = cx(sk.c) + (Math.random() - 0.5) * c * 1.2, x = cx(sk.c), y = cy(sk.r);
      if (sk.rod >= 0) {
        const rd = state.rods[sk.rod]!, rx = cx(rd.c), ry = cy(rd.r) - c * 0.62;
        bolt(rx + (Math.random() - 0.5) * c, cloudY, rx, ry, c * 0.06, 0.5, "blue");
        bolt(rx, ry, rx + (Math.random() - 0.5) * c * 1.4, cloudY - c * 0.2, c * 0.07, 0.65, "white", c * 0.7);
        puff(rx, ry, 18, "170,215,255", c * 5, c * 0.22, "glow", 0.6);
        tone(1900, 150, 0.35, "square", 0, 0.06); tone(90, 40, 0.9, "sawtooth", 0.05, 0.08);
        flash = Math.max(flash, 0.45);
        continue;
      }
      if (sk.dud) { bolt(sx, cloudY, x, y - c * 0.3, c * 0.03, 0.4, "blue"); puff(x, y, 8, "170,205,255", c * 3, c * 0.18, "glow", 0.5); tone(700, 120, 0.25, "square", 0, 0.04); continue; }
      bolt(sx, cloudY, x, y, c * 0.09, 0.6, "white");
      if (sk.cells.length > 9 || wet(sk.r)) {
        // the water carries it along the whole row
        const left = board.left, right = board.left + board.side;
        bolt(x, y, left, y + (Math.random() - 0.5) * c * 0.3, c * 0.06, 0.55, "blue", c * 0.35);
        bolt(x, y, right, y + (Math.random() - 0.5) * c * 0.3, c * 0.06, 0.55, "blue", c * 0.35);
        puff(left, y, 10, "170,215,255", c * 4, c * 0.2, "glow", 0.6); puff(right, y, 10, "170,215,255", c * 4, c * 0.2, "glow", 0.6);
      }
      puff(x, y, 26, "190,225,255", c * 7, c * 0.26, "glow", 0.8);
      puff(x, Math.min(y, waterTop + 2), 16, "210,235,255", c * 4, c * 0.12, "drop", 0.9, c * 10);
      tone(2200, 90, 0.4, "square", 0, 0.08); tone(70, 30, 1.2, "sawtooth", 0.08, 0.14);
      shake?.(9, 320);
      flash = Math.max(flash, 0.7);
    }

    // hail
    for (const h of state.hail) {
      const k = (t - (h.at - 0.45)) / 0.45;
      if (k < 0 || k > 1.4) continue;
      const x = cx(h.c), y = cy(h.r);
      if (k <= 1) {
        const hx = lerp(x + c * 1.3, x, k), hy = lerp(y - c * 4.5, y, k);
        ctx.save(); ctx.strokeStyle = "rgba(235,246,255,.8)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(hx + c * 0.5, hy - c * 1.4); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.fillStyle = "#f2f9ff"; ctx.beginPath(); ctx.arc(hx, hy, Math.max(3, c * 0.09), 0, TAU); ctx.fill(); ctx.restore();
      }
      if (h.done && once("hail:" + h.at)) { puff(x, y, 12, "230,244,255", c * 4, c * 0.1, "drop", 0.7, c * 9); tone(1400, 700, 0.12, "triangle", 0, 0.05); }
    }

    // the rods
    const rodsK = ease(clamp((t - STORM.rods) / 1)), gone = ease(clamp((t - STORM.drainFrom) / 1.4));
    const pending = state.strikes.some(x => !x.done && t >= x.at - 0.2) || t >= STORM.first - STORM.tele - 0.5;
    state.rods.forEach(rd => {
      const x = cx(rd.c), y = cy(rd.r), ready = rd.hotUntil <= t;
      drawRod(x, y, c, rodsK * (1 - gone), ready, ready ? 0 : 1 - (rd.hotUntil - t) / STORM.hot, pending && t < STORM.eyeFrom + 3, t);
      const el = rodHandle(rd.id), size2 = Math.max(56, c * 1.25);
      el.classList.toggle("on", rodsK > 0.8 && gone < 0.5);
      el.classList.toggle("hot", !ready);
      el.style.width = el.style.height = size2 + "px";
      el.style.transform = `translate(${x - size2 / 2}px,${y - size2 / 2}px)`;
    });

    // the storm's eye and the columns it is about to take
    const eye = state.eye, mega = state.mega;
    if (eye.open && mega.cols.length) {
      const ex = board.left + (eye.x + 0.5) * c, R = Math.max(46, c * 1.15), ey = Math.max(R * 0.7 + 4, cloudY - c * 0.1);
      if (eye.shut && shutAt < 0) shutAt = t;
      const open = ease(clamp((t - STORM.eyeFrom) / 1)), shut = eye.shut ? ease(clamp((t - shutAt) / 0.6)) : 0;
      if (t < STORM.drainFrom + 1) eyeAt(t, ex, ey, R, open * (1 - gone), shut);
      eyeHandle(ex, ey, Math.max(70, R * 2), eye.hp, !eye.shut && !mega.fired && t < STORM.mega && t >= STORM.eyeFrom + 0.6);
      if (!mega.fired) {
        const u = clamp((t - STORM.eyeFrom) / (STORM.mega - STORM.eyeFrom));
        mega.cols.forEach((col, i) => {
          if (i === mega.cancelled) return;
          const x = board.left + col * c;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createLinearGradient(x, 0, x + c, 0);
          const a = (0.1 + u * 0.22 + 0.1 * Math.sin(t * 12)) * open;
          g.addColorStop(0, "rgba(150,200,255,0)"); g.addColorStop(0.5, `rgba(190,225,255,${a})`); g.addColorStop(1, "rgba(150,200,255,0)");
          ctx.fillStyle = g; ctx.fillRect(x - c * 0.2, board.top, c * 1.4, board.side);
          ctx.strokeStyle = `rgba(200,230,255,${0.3 + u * 0.4})`; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x + c / 2, ey + R * 0.5);
          for (let j = 1; j <= 14; j++) ctx.lineTo(x + c / 2 + (Math.random() - 0.5) * c * 0.4 * u, lerp(ey + R * 0.5, board.top + board.side, j / 14));
          ctx.stroke();
          ctx.restore();
        });
        if (t > STORM.mega - 0.9 && once("mega-hum")) tone(60, 400, 0.9, "sawtooth", 0, 0.12);
      } else if (once("mega")) {
        mega.cols.forEach((col, i) => {
          if (i === mega.cancelled) { puff(cx(col), board.top + board.side * 0.4, 12, "170,205,255", c * 3, c * 0.2, "glow", 0.6); return; }
          const x = cx(col);
          for (let k = 0; k < 3; k++) bolt(x + (k - 1) * c * 0.1, ey + R * 0.4, x + (Math.random() - 0.5) * c * 0.2, board.top + board.side, c * (k ? 0.07 : 0.2), 0.9 - k * 0.1, k ? "blue" : "white", c * (k ? 1.1 : 0.7));
          puff(x, board.top + board.side * 0.5, 40, "200,228,255", c * 6, c * 0.3, "glow", 1);
          puff(x, board.top + board.side, 20, "210,235,255", c * 5, c * 0.14, "drop", 1, c * 10);
        });
        tone(2600, 70, 0.7, "square", 0, 0.1); tone(48, 24, 2.2, "sawtooth", 0.05, 0.2);
        shake?.(mega.cancelled >= 0 ? 12 : 18, 800);
        flash = 1;
      }
    }

    drawBolts(now / 1000);
    drawSparks(dt);
    if (flash > 0.01 && !still) { ctx.fillStyle = `rgba(200,222,255,${flash * 0.2})`; ctx.fillRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  raf = requestAnimationFrame(frame);
  return {
    tick(next: Effect) { effect = next; },
    /** The end: the rain thins and what is left fades over a second and a half, then goes. */
    drain() {
      root.classList.add("gone");
      rodEls.forEach(el => el.classList.remove("on"));
      eyeEl?.el.classList.remove("on");
      setTimeout(() => this.stop(), 1700);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}

export type { Tempest };
