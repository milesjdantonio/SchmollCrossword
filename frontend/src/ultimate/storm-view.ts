// What Thunderhead's storm looks like: a black cloud bank over the board, rain, water rising over every square, bolts that
// are aimed at squares a moment ahead and strike them, then spread outward through the water (unless you ground the
// struck square in time), hail, and the storm's eye that opens over two columns before the mega-bolt. Everything is
// drawn on one canvas; only what you click (the struck squares, the eye) is an element.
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
.tv-hit{position:absolute;left:0;top:0;z-index:4;padding:0;background:none;border:0;opacity:0;transition:opacity .2s;touch-action:none;pointer-events:auto;cursor:crosshair}
.tv-hit.on{opacity:1}
.tv-hit:not(.on){pointer-events:none}
.tv-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 7px #9fd0ff);animation:av-look .6s ease-in-out infinite alternate}
.tv-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.tv-hit i{width:9px;height:11px;background:#9fd0ff;border:1.5px solid #14203a;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.tv-hit i.off{background:#3a4660}
@keyframes tv-out{to{opacity:0;filter:saturate(.3)}}
.ult-mark.ult-scorch,.ult-mark.ult-scorch-out{background:radial-gradient(circle at 50% 54%,rgba(10,12,22,.8) 0 26%,rgba(40,52,90,.55) 62%,rgba(20,26,50,.25) 100%);box-shadow:inset 0 0 10px 2px rgba(150,200,255,.7),inset 0 0 0 2px rgba(14,18,34,.7)}
.ult-mark.ult-scorch{animation:tv-glow 1.1s ease-in-out infinite alternate}
.ult-mark.ult-scorch-out{animation:tv-out 3s ease-in forwards}
@keyframes tv-glow{to{box-shadow:inset 0 0 14px 3px rgba(210,235,255,.9),inset 0 0 0 2px rgba(14,18,34,.7)}}
@media (prefers-reduced-motion:reduce){.tv-hit svg,.ult-mark.ult-scorch,.ult-mark.ult-scorch-out{animation:none}}
`;

export function createStormView(
  host: Host, still: boolean, click: (id: string) => void,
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
  const hitEls = new Map<string, { el: HTMLButtonElement; hp: number }>();
  const spreadEnd = new Map<string, number>();
  let effect: Effect | null = null, raf = 0, last = 0, flash = 0, shutAt = -1;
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

  // ---- what you click: the struck squares while they crackle, and the eye ----
  function handle(id: string, x: number, y: number, size: number, pips: number, hp: number, on: boolean) {
    let h = hitEls.get(id);
    if (!h) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "tv-hit";
      el.setAttribute("aria-label", id === "eye" ? "Shut the storm's eye" : "Ground the struck square");
      el.innerHTML = MARK + (pips ? "<span>" + "<i></i>".repeat(pips) + "</span>" : "");
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); click(id); tone(1000, 340, 0.14, "square", 0, 0.05); });
      root.append(el);
      h = { el, hp: -1 };
      hitEls.set(id, h);
    }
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
    const t = state.t, c = board.cell;
    const storm = ease(clamp(t / STORM.omen)) * (1 - clamp((t - STORM.drainFrom) / 5.2) * 0.85);
    shade.classList.toggle("on", t < STORM.seconds - 1.5);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (once("omen")) { tone(55, 38, 3.4, "sawtooth", 0, 0.1); tone(110, 80, 2.8, "triangle", 0.3, 0.04); }
    flash = Math.max(0, flash - dt * 2.6);

    clouds(t, storm, flash);
    rain(dt, storm);
    water(t, state.water, dt);
    const waterTop = board.top + board.side * (1 - state.water);
    const cloudY = Math.max(36, board.top - c * 0.95);

    // bolts that are coming: the square they will take, and how far the water would carry it
    for (const sk of state.strikes) {
      if (sk.done || t < sk.at) continue;
      const u = clamp((t - sk.at) / STORM.tele), x = cx(sk.c), y = cy(sk.r), col = sk.dud ? "170,215,255" : "255,236,150";
      ctx.save();
      ctx.fillStyle = `rgba(${col},${(0.14 + 0.1 * Math.sin(t * 14)) * clamp(u * 4)})`;
      ctx.fillRect(board.left + sk.c * c + 2, board.top + sk.r * c + 2, c - 4, c - 4);
      const ring = lerp(c * 2.4, c * 0.6, ease(u));
      ctx.strokeStyle = `rgba(${col},${0.95 * clamp(u * 4)})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.28, c * 0.18]); ctx.lineDashOffset = t * c * 2.4;
      ctx.beginPath(); ctx.arc(x, y, ring, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      if (!sk.dud) {
        // where the water would carry it
        ctx.strokeStyle = `rgba(150,200,255,${0.35 * clamp(u * 3)})`; ctx.lineWidth = 2; ctx.setLineDash([c * 0.14, c * 0.22]);
        ctx.beginPath(); ctx.arc(x, y, STORM.reach * c, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(${col},${0.35 * u})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, cloudY);
      for (let i = 1; i <= 9; i++) ctx.lineTo(x + (Math.random() - 0.5) * c * 0.5 * u, lerp(cloudY, y - c * 0.4, i / 9));
      ctx.stroke();
      ctx.restore();
    }

    // bolts landing: down onto the square
    for (const sk of state.strikes) {
      if (!sk.done || !once("land:" + sk.id)) continue;
      const sx = cx(sk.c) + (Math.random() - 0.5) * c * 1.2, x = cx(sk.c), y = cy(sk.r);
      if (sk.dud) { bolt(sx, cloudY, x, y - c * 0.3, c * 0.03, 0.4, "blue"); puff(x, y, 8, "170,205,255", c * 3, c * 0.18, "glow", 0.5); tone(700, 120, 0.25, "square", 0, 0.04); continue; }
      bolt(sx, cloudY, x, y, c * 0.1, 0.6, "white");
      puff(x, y, 26, "190,225,255", c * 7, c * 0.26, "glow", 0.8);
      puff(x, Math.min(y, waterTop + 2), 16, "210,235,255", c * 4, c * 0.12, "drop", 0.9, c * 10);
      tone(2200, 90, 0.4, "square", 0, 0.08); tone(70, 30, 1.2, "sawtooth", 0.08, 0.14);
      shake?.(8, 300);
      flash = Math.max(flash, 0.7);
    }

    // the water carries it: first the struck square crackles (this is when you can ground it), then a shock runs outward through the wet squares
    for (const sk of state.strikes) {
      if (!sk.done || sk.dud) continue;
      const x = cx(sk.c), y = cy(sk.r), since = t - sk.land, live = !sk.grounded && since < STORM.wait;
      handle(sk.id, x, y, Math.max(64, c * 1.3), 0, 0, live && since > 0.05);
      if (sk.grounded) {
        if (once("ground:" + sk.id)) {
          puff(x, y, 22, "190,235,255", c * 5, c * 0.16, "glow", 0.7); puff(x, y, 10, "210,235,255", c * 3, c * 0.1, "drop", 0.8, c * 9);
          bolt(x, y, x + (Math.random() - 0.5) * c * 0.6, y + c * 1.1, c * 0.04, 0.4, "blue", c * 0.25);
          tone(900, 120, 0.4, "triangle", 0, 0.08);
        }
        continue;
      }
      if (live) {
        const k = since / STORM.wait;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const r0 = c * (0.5 + k * 0.5), g = ctx.createRadialGradient(x, y, 0, x, y, r0 * 1.4);
        g.addColorStop(0, `rgba(235,246,255,${0.55 + 0.3 * Math.sin(t * 30)})`); g.addColorStop(1, "rgba(120,180,255,0)");
        ctx.fillStyle = g; ctx.fillRect(x - r0 * 1.4, y - r0 * 1.4, r0 * 2.8, r0 * 2.8);
        ctx.strokeStyle = `rgba(190,225,255,${0.6 * (0.4 + k)})`; ctx.lineWidth = 1.6;
        for (let a = 0; a < 7; a++) {
          const ang = a * 0.9 + t * 3, len = c * (0.35 + k * 0.5) * (0.6 + Math.random() * 0.6);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len * 0.5 + (Math.random() - 0.5) * 6, y + Math.sin(ang) * len * 0.5 + (Math.random() - 0.5) * 6); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
        }
        ctx.restore();
      } else if (sk.radius > 0) {
        if (once("spread:" + sk.id)) { tone(300, 900, 1.4, "sawtooth", 0, 0.06); tone(1500, 400, 0.6, "square", 0.1, 0.03); }
        if (sk.radius >= STORM.reach && !spreadEnd.has(sk.id)) spreadEnd.set(sk.id, t);
        const fade = spreadEnd.has(sk.id) ? clamp(1 - (t - spreadEnd.get(sk.id)!) / 0.5) : 1;
        if (fade > 0.01) {
          const R = sk.radius * c;
          ctx.save();
          // only what the water covers: clip to the flooded part of the board
          ctx.beginPath(); ctx.rect(board.left - 6, waterTop, board.side + 12, board.top + board.side - waterTop + 6); ctx.clip();
          ctx.globalCompositeOperation = "lighter";
          const glow = ctx.createRadialGradient(x, y, R * 0.55, x, y, R * 1.05);
          glow.addColorStop(0, "rgba(120,180,255,0)"); glow.addColorStop(0.85, `rgba(150,200,255,${0.3 * fade})`); glow.addColorStop(1, "rgba(150,200,255,0)");
          ctx.fillStyle = glow; ctx.fillRect(x - R * 1.1, y - R * 1.1, R * 2.2, R * 2.2);
          // the front: a jagged ring and arcs running ahead of it across the surface
          ctx.lineJoin = "round";
          for (const [w, a, rgb] of [[7, 0.18, "120,170,255"], [2.4, 0.9, "225,240,255"]] as const) {
            ctx.strokeStyle = `rgba(${rgb},${a * fade})`; ctx.lineWidth = w;
            ctx.beginPath();
            const n = 40;
            for (let i = 0; i <= n; i++) {
              const ang = (i / n) * TAU, rr = R * (1 + (Math.random() - 0.5) * 0.06);
              i ? ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr) : ctx.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
            }
            ctx.stroke();
          }
          ctx.strokeStyle = `rgba(235,246,255,${0.8 * fade})`; ctx.lineWidth = 1.6;
          for (let a = 0; a < 12; a++) {
            const ang = (a / 12) * TAU + t * 0.6;
            ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * R * 0.5, y + Math.sin(ang) * R * 0.5);
            for (let j = 1; j <= 6; j++) { const rr = R * (0.5 + j * 0.1); ctx.lineTo(x + Math.cos(ang + (Math.random() - 0.5) * 0.14) * rr, y + Math.sin(ang + (Math.random() - 0.5) * 0.14) * rr); }
            ctx.stroke();
          }
          ctx.restore();
        }
      }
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

    const gone = ease(clamp((t - STORM.drainFrom) / 1.4));

    // the storm's eye and the columns it is about to take
    const eye = state.eye, mega = state.mega;
    if (eye.open && mega.cols.length) {
      const ex = board.left + (eye.x + 0.5) * c, R = Math.max(46, c * 1.15), ey = Math.max(R * 0.7 + 4, cloudY - c * 0.1);
      if (eye.shut && shutAt < 0) shutAt = t;
      const open = ease(clamp((t - STORM.eyeFrom) / 1)), shut = eye.shut ? ease(clamp((t - shutAt) / 0.6)) : 0;
      if (t < STORM.drainFrom + 1) eyeAt(t, ex, ey, R, open * (1 - gone), shut);
      handle("eye", ex, ey, Math.max(70, R * 2), STORM.eyeHits, eye.hp, !eye.shut && !mega.fired && t < STORM.mega && t >= STORM.eyeFrom + 0.6);
      if (!mega.fired) {
        const u = clamp((t - STORM.eyeFrom) / (STORM.mega - STORM.eyeFrom));
        mega.cols.forEach(col => {
          void 0;
          const x = board.left + col * c;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createLinearGradient(x, 0, x + c, 0);
          const a = (0.1 + u * 0.22 + 0.1 * Math.sin(t * 12)) * open * (eye.shut ? 0.25 : 1);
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
        mega.cols.forEach(col => {
          const x = cx(col), thin = mega.thin;
          if (thin) { bolt(x, ey + R * 0.4, x + (Math.random() - 0.5) * c * 0.2, board.top + board.side * 0.5, c * 0.05, 0.7, "blue", c * 0.5); puff(x, board.top + board.side * 0.5, 14, "170,205,255", c * 3, c * 0.18, "glow", 0.7); return; }
          for (let k = 0; k < 3; k++) bolt(x + (k - 1) * c * 0.1, ey + R * 0.4, x + (Math.random() - 0.5) * c * 0.2, board.top + board.side, c * (k ? 0.07 : 0.2), 0.9 - k * 0.1, k ? "blue" : "white", c * (k ? 1.1 : 0.7));
          puff(x, board.top + board.side * 0.5, 40, "200,228,255", c * 6, c * 0.3, "glow", 1);
          puff(x, board.top + board.side, 20, "210,235,255", c * 5, c * 0.14, "drop", 1, c * 10);
        });
        tone(2600, 70, 0.7, "square", 0, 0.1); tone(48, 24, 2.2, "sawtooth", 0.05, 0.2);
        shake?.(mega.thin ? 8 : 18, 800);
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
      hitEls.forEach(h => h.el.classList.remove("on"));
      setTimeout(() => this.stop(), 1700);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}

export type { Tempest };
