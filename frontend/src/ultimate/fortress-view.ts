// What Sir Squall's Sky Fortress looks like: a giant airship that slides in over the top of the board, four turrets that
// swing open and aim at squares, drones that drop from the hull to strafe the rows, and a main gun with a crystal that
// charges and fires. The ship, shells, beams, smoke and the drones are drawn on one canvas; only what you click (a
// cannon's breech, a drone, the crystal) is an element, so it can be pressed.
import { chance } from "./chance";
import { type Cannon, type Effect, FORT, type Fortress, type Shot } from "./effects";
import type { Host } from "./host";
import { MARK } from "./armada-view";

const TAU = Math.PI * 2, INK = "#18222e";
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const FORTRESS_CSS = `
.fv{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.5s ease}
.fv.gone{opacity:0}
.fv-shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(8,20,32,0) 30%,rgba(6,14,24,.6) 100%);opacity:0;transition:opacity 1.6s ease}
.fv-shade.on{opacity:1}
.fv canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.fv-hit{position:absolute;left:0;top:0;z-index:4;padding:0;border:0;background:none;cursor:crosshair;pointer-events:auto;opacity:0;transition:opacity .3s;touch-action:none}
.fv-hit.on{opacity:1}
.fv-hit:not(.on){pointer-events:none}
.fv-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 6px #ff6a3c);animation:av-look .6s ease-in-out infinite alternate}
.fv-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.fv-hit i{width:9px;height:11px;background:#ffd23f;border:1.5px solid #2b2233;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.fv-hit i.off{background:#5a4650}
.ult-mark.ult-crater{background:radial-gradient(circle at 50% 56%,rgba(8,6,6,.82) 0 28%,rgba(78,44,26,.66) 60%,rgba(28,18,14,.3) 100%);box-shadow:inset 0 0 10px 2px rgba(255,112,30,.75),inset 0 0 0 2px rgba(18,10,8,.7);animation:fv-glow 1.2s ease-in-out infinite alternate}
.ult-mark.ult-burn{background:radial-gradient(circle at 28% 70%,rgba(255,190,70,.6) 0 7%,transparent 14%),radial-gradient(circle at 72% 30%,rgba(255,120,40,.5) 0 5%,transparent 12%),linear-gradient(180deg,transparent 42%,rgba(255,70,30,.5) 50%,transparent 58%),radial-gradient(ellipse,rgba(60,22,12,.1) 20%,rgba(54,16,8,.5) 100%);box-shadow:inset 0 0 8px 1px rgba(255,70,30,.85)}
@keyframes fv-out{to{opacity:0;filter:saturate(.3)}}
.ult-mark.ult-crater-out{background:radial-gradient(circle at 50% 56%,rgba(8,6,6,.82) 0 28%,rgba(78,44,26,.66) 60%,rgba(28,18,14,.3) 100%);box-shadow:inset 0 0 8px 1px rgba(255,112,30,.5),inset 0 0 0 2px rgba(18,10,8,.7);animation:fv-out 3s ease-in forwards}
.ult-mark.ult-burn-out{background:radial-gradient(circle at 28% 70%,rgba(255,190,70,.5) 0 7%,transparent 14%),radial-gradient(ellipse,rgba(60,22,12,.1) 20%,rgba(54,16,8,.45) 100%);box-shadow:inset 0 0 6px 1px rgba(255,70,30,.6);animation:fv-out 3s ease-in forwards}
@keyframes fv-glow{to{box-shadow:inset 0 0 13px 3px rgba(255,150,50,.9),inset 0 0 0 2px rgba(18,10,8,.7)}}
@media (prefers-reduced-motion:reduce){.fv-hit svg,.ult-mark.ult-crater,.ult-mark.ult-crater-out,.ult-mark.ult-burn-out{animation:none}}
`;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: "smoke" | "glow" | "shard"; rgb: string; g: number; spin: number }

// where along the hull each turret sits, in ship widths from the middle
const TURRET = [-0.3, -0.15, 0.15, 0.3];

export function createFortressView(
  host: Host, still: boolean, click: (id: string) => void,
  tone: (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void,
  shake?: (amount: number, ms: number) => void,
) {
  const root = document.createElement("div"), shade = document.createElement("div"), canvas = document.createElement("canvas");
  root.className = "fv";
  shade.className = "fv-shade";
  root.setAttribute("aria-hidden", "true");
  root.append(shade, canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d");
  const hits = new Map<string, { el: HTMLButtonElement; hp: number }>();
  const sparks: Spark[] = [];
  const seen = new Set<string>();
  let effect: Effect | null = null, raf = 0, last = 0;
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
  const once = (key: string) => (seen.has(key) ? false : (seen.add(key), true));

  // ---- what you click ----
  function aim(id: string, x: number, y: number, size: number, hp: number, pips: number, on: boolean) {
    let h = hits.get(id);
    if (!h) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "fv-hit";
      el.setAttribute("aria-label", id === "gun" ? "Strike the crystal" : id[0] === "d" ? "Shoot down the drone" : "Jam the cannon");
      el.innerHTML = MARK + (pips ? "<span>" + "<i></i>".repeat(pips) + "</span>" : "");
      el.addEventListener("pointerdown", e => {
        e.preventDefault();
        e.stopPropagation();
        click(id);
        tone(1000, 340, 0.14, "square", 0, 0.05);
      });
      root.append(el);
      h = { el, hp: -1 };
      hits.set(id, h);
    }
    h.el.classList.toggle("on", on);
    h.el.style.width = h.el.style.height = size + "px";
    h.el.style.transform = `translate(${clamp(x - size / 2, 0, window.innerWidth - size)}px,${clamp(y - size / 2, 0, window.innerHeight - size)}px)`;
    if (hp !== h.hp) { h.hp = hp; [...h.el.querySelectorAll("i")].forEach((pip, i) => pip.classList.toggle("off", i >= hp)); }
  }

  // ---- particles ----
  function puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind: Spark["kind"] = "smoke", life = 1, g = 0) {
    if (still) return;
    for (let i = 0; i < n && sparks.length < 700; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.9);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.5 + Math.random() * 0.8), kind, rgb, g, spin: Math.random() * TAU });
    }
  }
  function drawSparks(dt: number) {
    if (!ctx) return;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; s.vx *= 1 - dt * 0.8; s.vy *= 1 - dt * 0.3; s.spin += dt * 9;
    }
    for (const kind of ["smoke", "glow", "shard"] as const) {
      ctx.globalCompositeOperation = kind === "glow" ? "lighter" : "source-over";
      for (const s of sparks) {
        if (s.kind !== kind) continue;
        const k = s.age / s.life;
        if (kind === "shard") {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin); ctx.fillStyle = `rgba(${s.rgb},${1 - k})`; ctx.strokeStyle = `rgba(18,34,46,${1 - k})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(-s.size, -s.size * 0.4); ctx.lineTo(s.size, 0); ctx.lineTo(-s.size * 0.3, s.size * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
          continue;
        }
        const r = s.size * (kind === "smoke" ? 0.5 + k * 1.1 : 1 - k * 0.5), a = (kind === "smoke" ? 0.34 : 0.9) * (1 - k);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        g.addColorStop(0, `rgba(${s.rgb},${a})`);
        g.addColorStop(1, `rgba(${s.rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // ---- the ship ----
  interface Ship { x: number; y: number; w: number }
  /** Where the airship hangs: it slides in from the left, drifts toward what the main gun is aiming at, and rises away. */
  function shipAt(state: Fortress): Ship {
    const t = state.t, w = Math.min(board.side * 1.12, window.innerWidth * 0.82);
    const arrive = ease(clamp(t / 2.6)), leave = ease(clamp((t - FORT.leave) / 3.4));
    const mid = board.left + board.side / 2;
    const aimCol = state.gun.cells.length ? cx(state.gun.c) : mid;
    const drift = ease(clamp((t - FORT.gunFrom + 0.5) / 1.6)) * clamp(1 - leave * 2) * clamp((aimCol - mid) / board.side, -0.28, 0.28) * board.side * 0.6;
    const baseY = Math.max(w * 0.2 + 8, board.top - w * 0.2 + board.cell * 0.2);
    return {
      x: lerp(-w * 0.7, mid + drift, arrive) + leave * w * 0.35,
      y: baseY + Math.sin(t * 1.5) * 3 - leave * (baseY + w * 0.5),
      w,
    };
  }
  const turretAt = (s: Ship, i: number) => ({ x: s.x + TURRET[i]! * s.w, y: s.y + 0.112 * s.w });
  const gunAt = (s: Ship) => ({ x: s.x, y: s.y + 0.108 * s.w });

  /** One cannon's angle: toward the square it's aiming at, or straight down. */
  function barrelAngle(s: Ship, cn: Cannon, state: Fortress) {
    const p = turretAt(s, cn.i);
    const shot = [...state.shots].reverse().find(x => x.cannon === cn.i && (!x.done || state.t - x.land < 0.9));
    if (!shot || cn.jammed) return Math.PI / 2 + (cn.jammed ? (cn.i % 2 ? 0.45 : -0.45) : 0);
    const cells = shot.cells.length ? shot.cells : [[shot.r, shot.c] as [number, number]];
    const tx = cells.reduce((sum, [, c]) => sum + cx(c), 0) / cells.length, ty = cells.reduce((sum, [r]) => sum + cy(r), 0) / cells.length;
    return clamp(Math.atan2(ty - p.y, tx - p.x), 0.35, Math.PI - 0.35);
  }

  function drawShip(s: Ship, state: Fortress, dt: number) {
    if (!ctx) return;
    const t = state.t, w = s.w;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(w, w);
    const lw = (px: number) => px / w;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // tail fins and the propeller behind the envelope
    // gondola
    const hull = ctx.createLinearGradient(0, 0.02, 0, 0.1);
    hull.addColorStop(0, "#8a5a32"); hull.addColorStop(1, "#4a2c18");
    ctx.fillStyle = hull; ctx.strokeStyle = INK; ctx.lineWidth = lw(3.4);
    ctx.beginPath(); ctx.roundRect(-0.36, 0.035, 0.72, 0.068, 0.03); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#e0b062"; ctx.lineWidth = lw(2.2);
    ctx.beginPath(); ctx.moveTo(-0.34, 0.052); ctx.lineTo(0.34, 0.052); ctx.stroke();
    // portholes
    for (let i = -5; i <= 5; i++) {
      const lit = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.fillStyle = `rgba(255,${190 + lit * 40 | 0},110,${0.55 + lit * 0.4})`; ctx.strokeStyle = INK; ctx.lineWidth = lw(1.6);
      ctx.beginPath(); ctx.arc(i * 0.06, 0.075, 0.009, 0, TAU); ctx.fill(); ctx.stroke();
    }
    // struts
    ctx.strokeStyle = INK; ctx.lineWidth = lw(3.4);
    for (const x of [-0.3, -0.12, 0.12, 0.3]) { ctx.beginPath(); ctx.moveTo(x, 0.035); ctx.lineTo(x * 0.9, 0.02); ctx.stroke(); }
    // the envelope
    const env = ctx.createLinearGradient(0, -0.18, 0, 0.05);
    env.addColorStop(0, "#d4e8f2"); env.addColorStop(0.45, "#7fa9c0"); env.addColorStop(1, "#33596f");
    ctx.fillStyle = env; ctx.strokeStyle = INK; ctx.lineWidth = lw(4);
    ctx.beginPath(); ctx.ellipse(0, -0.06, 0.5, 0.118, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, -0.06, 0.5, 0.118, 0, 0, TAU); ctx.clip();
    ctx.strokeStyle = "rgba(18,34,46,.35)"; ctx.lineWidth = lw(1.6);
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(i * 0.11, -0.06, 0.05, 0.13, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,255,.4)";
    ctx.beginPath(); ctx.ellipse(-0.06, -0.12, 0.34, 0.016, -0.02, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#d9a84e"; ctx.lineWidth = lw(5);
    for (const x of [-0.27, 0.27]) { ctx.beginPath(); ctx.moveTo(x, -0.2); ctx.lineTo(x, 0.08); ctx.stroke(); }
    ctx.restore();
    // the tail: four short fins round the stern
    ctx.fillStyle = "#3a6f8a"; ctx.strokeStyle = INK; ctx.lineWidth = lw(3.2);
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-0.38, -0.06 + k * 0.07); ctx.lineTo(-0.5, -0.06 + k * 0.145); ctx.lineTo(-0.47, -0.06 + k * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // a red nose lamp and a flag
    ctx.fillStyle = "#ff3a2a"; ctx.lineWidth = lw(2);
    ctx.beginPath(); ctx.arc(0.49, -0.06, 0.012 + 0.003 * Math.sin(t * 6), 0, TAU); ctx.fill();
    // the propeller: a blur of blades
    ctx.save(); ctx.translate(-0.53, -0.06);
    ctx.fillStyle = "rgba(220,240,250,.42)"; ctx.beginPath(); ctx.ellipse(0, 0, 0.008, 0.05, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw(2.6); ctx.beginPath(); ctx.moveTo(0, -0.05 * Math.cos(t * 40)); ctx.lineTo(0, 0.05 * Math.cos(t * 40)); ctx.stroke();
    ctx.restore();
    ctx.restore();

    // turrets, in world pixels
    state.cannons.forEach(cn => {
      const open = ease(clamp((t - 1.0 - cn.i * 0.3) / 0.9)), p = turretAt(s, cn.i), ang = barrelAngle(s, cn, state);
      const fired = [...state.shots].reverse().find(x => x.cannon === cn.i && x.done && t - x.land < 0.35);
      const recoil = fired ? Math.sin(clamp((t - fired.land) / 0.35) * Math.PI) * w * 0.012 : 0;
      const armed = state.shots.some(x => x.cannon === cn.i && !x.done);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = "#c79a4e"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-w * 0.026, -w * 0.014, w * 0.052, w * 0.03 * open, w * 0.008); ctx.fill(); ctx.stroke();
      ctx.rotate(ang);
      const len = w * 0.085 * open - recoil;
      const bar = ctx.createLinearGradient(0, -w * 0.012, 0, w * 0.012);
      bar.addColorStop(0, "#8ea4b3"); bar.addColorStop(0.5, "#4c5e6c"); bar.addColorStop(1, "#27323c");
      ctx.fillStyle = bar;
      ctx.beginPath(); ctx.roundRect(0, -w * 0.011, Math.max(0, len), w * 0.022, w * 0.004); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e0b062"; ctx.fillRect(Math.max(0, len) - w * 0.012, -w * 0.013, w * 0.01, w * 0.026);
      ctx.restore();
      // the breech glows while it is aiming, goes dark and smoking when jammed
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow = cn.jammed ? 0 : armed ? 0.7 + 0.3 * Math.sin(t * 12) : 0.2;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, w * 0.05);
      g.addColorStop(0, `rgba(255,150,50,${glow})`); g.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = g; ctx.fillRect(p.x - w * 0.05, p.y - w * 0.05, w * 0.1, w * 0.1);
      ctx.restore();
      if (cn.jammed && !still && Math.random() < dt * 8) puff(p.x, p.y + w * 0.02, 1, "40,40,44", 14, w * 0.03, "smoke", 1.2, -26);
    });

    // the main gun: a heavy barrel with the crystal hovering on its breech
    const gp = gunAt(s), open = ease(clamp((t - 1.6) / 1.0)), charge = state.gun.down ? 0 : clamp((t - FORT.gunFrom) / (FORT.gunFire - FORT.gunFrom));
    ctx.save();
    ctx.translate(gp.x, gp.y);
    ctx.fillStyle = "#c79a4e"; ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.roundRect(-w * 0.055, -w * 0.016, w * 0.11, w * 0.036 * open, w * 0.01); ctx.fill(); ctx.stroke();
    const mb = ctx.createLinearGradient(-w * 0.03, 0, w * 0.03, 0);
    mb.addColorStop(0, "#27323c"); mb.addColorStop(0.45, "#7f95a4"); mb.addColorStop(1, "#27323c");
    ctx.fillStyle = mb;
    ctx.beginPath(); ctx.roundRect(-w * 0.03, w * 0.012, w * 0.06, w * 0.1 * open, w * 0.008); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0b062"; ctx.fillRect(-w * 0.034, w * 0.012 + w * 0.1 * open - w * 0.012, w * 0.068, w * 0.012);
    ctx.restore();
    const crystal = { x: gp.x, y: gp.y + w * 0.055 };
    if (!state.gun.down && t >= 1.8) {
      const pulse = 0.85 + 0.15 * Math.sin(t * (4 + charge * 20)), r = w * 0.024 * (1 + charge * 0.5) * pulse;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(crystal.x, crystal.y, 0, crystal.x, crystal.y, r * 4);
      halo.addColorStop(0, `rgba(255,120,90,${0.35 + charge * 0.5})`); halo.addColorStop(1, "rgba(255,60,40,0)");
      ctx.fillStyle = halo; ctx.fillRect(crystal.x - r * 4, crystal.y - r * 4, r * 8, r * 8);
      ctx.restore();
      ctx.fillStyle = charge > 0.6 ? "#ff6a58" : "#ff9a7a"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(crystal.x, crystal.y - r * 1.5); ctx.lineTo(crystal.x + r, crystal.y); ctx.lineTo(crystal.x, crystal.y + r * 1.5); ctx.lineTo(crystal.x - r, crystal.y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.moveTo(crystal.x - r * 0.2, crystal.y - r * 1.1); ctx.lineTo(crystal.x + r * 0.35, crystal.y - r * 0.2); ctx.lineTo(crystal.x - r * 0.25, crystal.y - r * 0.1); ctx.closePath(); ctx.fill();
      // cracks as it takes hits
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      for (let i = 0; i < FORT.gunHits - state.gun.hp; i++) { ctx.beginPath(); ctx.moveTo(crystal.x + (i % 2 ? -1 : 1) * r * 0.1, crystal.y - r * 1.3 + i * r * 0.5); ctx.lineTo(crystal.x + (i % 2 ? 1 : -1) * r * 0.7, crystal.y + i * r * 0.3); ctx.stroke(); }
    }
    return { crystal, muzzle: { x: gp.x, y: gp.y + w * 0.116 } };
  }

  // ---- shells, craters, beams ----
  function telegraph(sh: Shot, state: Fortress) {
    if (!ctx || sh.done) return;
    const t = state.t, c = board.cell, u = clamp((t - sh.at) / FORT.tele), pulse = 0.18 + 0.1 * Math.sin(t * 11);
    ctx.save();
    for (const [r, col] of sh.cells) {
      ctx.fillStyle = `rgba(255,70,40,${(pulse + u * 0.22) * clamp(u * 5)})`;
      ctx.fillRect(board.left + col * c + 2, board.top + r * c + 2, c - 4, c - 4);
      ctx.strokeStyle = `rgba(255,120,80,${0.7 * clamp(u * 5)})`; ctx.lineWidth = 2;
      ctx.strokeRect(board.left + col * c + 3, board.top + r * c + 3, c - 6, c - 6);
    }
    const x = cx(sh.c), y = cy(sh.r), ring = lerp(c * 2.8, c * 0.7, ease(u));
    ctx.strokeStyle = `rgba(255,90,60,${0.95 * clamp(u * 5)})`; ctx.lineWidth = 3;
    ctx.setLineDash([c * 0.3, c * 0.18]); ctx.lineDashOffset = -t * c * 2;
    ctx.beginPath(); ctx.arc(x, y, ring, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - ring * 1.15, y); ctx.lineTo(x - ring * 0.5, y); ctx.moveTo(x + ring * 0.5, y); ctx.lineTo(x + ring * 1.15, y); ctx.moveTo(x, y - ring * 1.15); ctx.lineTo(x, y - ring * 0.5); ctx.moveTo(x, y + ring * 0.5); ctx.lineTo(x, y + ring * 1.15); ctx.stroke();
    ctx.restore();
  }
  function shell(sh: Shot, from: { x: number; y: number }, state: Fortress) {
    if (!ctx || sh.done || sh.dud) return;
    const k = clamp((state.t - (sh.land - 0.55)) / 0.55);
    if (k <= 0) return;
    const x = lerp(from.x, cx(sh.c), k * k), y = lerp(from.y, cy(sh.r), k * k) - Math.sin(k * Math.PI) * board.cell * 0.8;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, board.cell * 0.7);
    g.addColorStop(0, "rgba(255,244,210,.95)"); g.addColorStop(0.4, "rgba(255,160,50,.6)"); g.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = g; ctx.fillRect(x - board.cell, y - board.cell, board.cell * 2, board.cell * 2);
    ctx.restore();
    if (!still) puff(x, y, 1, "255,170,70", 20, board.cell * 0.3, "glow", 0.4);
  }

  // ---- the drones: the Drone Hoard's drone (110 x 70 picture), drawn from the same shapes ----
  let shapes: { arms: Path2D; body: Path2D; shine: Path2D; legs: Path2D } | null = null;
  const DRONE = () => shapes ??= {
    arms: new Path2D("M16 16 L42 34 M94 16 L68 34"),
    body: new Path2D("M28 40 C28 26 82 26 82 40 C82 56 28 56 28 40 Z"),
    shine: new Path2D("M36 36 C44 30 66 30 74 36"),
    legs: new Path2D("M44 54 L40 62 M66 54 L70 62"),
  };
  function drone(x: number, y: number, size: number, t: number, tilt: number, alpha: number) {
    if (!ctx || alpha <= 0.02) return;
    const k = (size * 1.9) / 110, D = DRONE();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(k, k);
    ctx.translate(-55, -40);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    // rotors, blurring as they spin
    ctx.fillStyle = "rgba(201,211,224,.8)"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2;
    for (const rx of [16, 94]) { ctx.beginPath(); ctx.ellipse(rx, 12, 15, 3.4 + Math.abs(Math.sin(t * 50 + rx)) * 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 6; ctx.stroke(D.arms);
    ctx.strokeStyle = "#6c7a90"; ctx.lineWidth = 3; ctx.stroke(D.arms);
    ctx.fillStyle = "#46526a"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 4;
    ctx.fill(D.body); ctx.stroke(D.body);
    ctx.strokeStyle = "rgba(138,160,196,.8)"; ctx.lineWidth = 3; ctx.stroke(D.shine);
    ctx.fillStyle = "#1a1020"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(55, 42, 9, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ff2d3d"; ctx.beginPath(); ctx.arc(55, 42, 5.5 + Math.sin(t * 9) * 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(53, 40, 1.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 4; ctx.stroke(D.legs);
    ctx.globalCompositeOperation = "lighter";
    const eye = ctx.createRadialGradient(55, 42, 0, 55, 42, 22);
    eye.addColorStop(0, "rgba(255,60,60,.6)"); eye.addColorStop(1, "rgba(255,30,30,0)");
    ctx.fillStyle = eye; ctx.fillRect(30, 18, 50, 50);
    ctx.restore();
  }

  /** Where a drone is at time t, and what it is doing. */
  type DronePose = { x: number; y: number; phase: "drop" | "strafe" | "down" | "gone"; alpha: number };
  function dronePose(d: Fortress["drones"][number], t: number, s: Ship, size: number): DronePose {
    const c = board.cell, fromX = d.dir === 1 ? board.left - c * 0.1 : board.left + board.side + c * 0.1, y = cy(d.row) - c * 0.85;
    const hatch = { x: s.x + (d.dir === 1 ? -1 : 1) * s.w * 0.1, y: s.y + s.w * 0.09 };
    const p = clamp((t - d.start) / FORT.pass), col = p * (size + 2) - 0.1;
    const x = d.dir === 1 ? board.left + col * c : board.left + board.side - col * c;
    if (t < d.start) {
      const k = ease(clamp((t - (d.start - FORT.droneWarn)) / FORT.droneWarn));
      return { x: lerp(hatch.x, fromX, k), y: lerp(hatch.y, y, k) + Math.sin(k * Math.PI) * c * 0.8, phase: "drop" as const, alpha: clamp(k * 4) };
    }
    if (d.down) {
      const k = t - d.downAt, at = dronePose({ ...d, down: false }, d.downAt, s, size);
      return { x: at.x + d.dir * k * c * 1.2, y: at.y + k * k * c * 5, phase: "down" as const, alpha: clamp(1 - k * 1.3) };
    }
    if (p < 1) return { x, y, phase: "strafe" as const, alpha: 1 };
    const k = t - (d.start + FORT.pass);
    return { x: x + d.dir * k * c * 3, y: y - k * k * c * 4 - k * c, phase: "gone" as const, alpha: clamp(1 - k * 1.1) };
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const state = effect?.fortress?.();
    if (!state || !ctx || !measure()) return;
    const t = state.t, c = board.cell, size = state.size;
    shade.classList.toggle("on", t < FORT.leave + 1);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (once("omen")) { tone(70, 48, 3, "sawtooth", 0, 0.12); tone(140, 100, 2.6, "triangle", 0.2, 0.04); }

    const s = shipAt(state);
    // the ship's shadow slides over the board
    const sh0 = ease(clamp(t / 2.6)) * (1 - ease(clamp((t - FORT.leave) / 2.4)));
    if (sh0 > 0.01) {
      const sy = board.top + board.side * 0.55, r = Math.max(8, s.w * 0.5);
      const g = ctx.createRadialGradient(s.x, sy, 0, s.x, sy, r);
      g.addColorStop(0, `rgba(6,14,22,${0.32 * sh0})`); g.addColorStop(1, "rgba(6,14,22,0)");
      ctx.fillStyle = g; ctx.fillRect(s.x - r, sy - r, r * 2, r * 2);
    }

    // the cannons' aims, shells and what they leave
    for (const sh of state.shots) {
      const p = turretAt(s, sh.cannon);
      telegraph(sh, state);
      if (!sh.done && t >= sh.land - 0.55 && once("fire:" + sh.id)) {
        tone(120, 36, 0.5, "sawtooth", 0, sh.dud ? 0.06 : 0.15); tone(900, 300, 0.12, "square", 0, 0.04);
        const a = barrelAngle(s, state.cannons[sh.cannon]!, state), m = { x: p.x + Math.cos(a) * s.w * 0.085, y: p.y + Math.sin(a) * s.w * 0.085 };
        puff(m.x, m.y, 10, "255,190,90", c * 3, c * 0.3, "glow", 0.35);
        puff(m.x, m.y, 6, "70,70,76", c * 1.2, c * 0.5, "smoke", 0.9, -14);
      }
      shell(sh, (() => { const a = barrelAngle(s, state.cannons[sh.cannon]!, state); return { x: p.x + Math.cos(a) * s.w * 0.085, y: p.y + Math.sin(a) * s.w * 0.085 }; })(), state);
      if (sh.done && once("land:" + sh.id)) {
        const x = cx(sh.c), y = cy(sh.r);
        tone(sh.dud ? 150 : 80, 24, sh.dud ? 0.5 : 0.9, "sawtooth", 0, sh.dud ? 0.1 : 0.2);
        puff(x, y, sh.dud ? 8 : 26, "255,170,70", c * 6, c * 0.5, "glow", 0.7);
        puff(x, y, sh.dud ? 6 : 16, "60,56,56", c * 3, c * 0.9, "smoke", 1.4, -20);
        if (!sh.dud) shake?.(6, 240);
      }
      const k = (t - sh.land) / 0.7;
      if (sh.done && k >= 0 && k < 1) {
        const x = cx(sh.c), y = cy(sh.r);
        ctx.strokeStyle = `rgba(255,190,100,${1 - k})`; ctx.lineWidth = c * 0.34 * (1 - k);
        ctx.beginPath(); ctx.arc(x, y, c * (0.4 + k * (sh.dud ? 1.2 : 2.6)), 0, TAU); ctx.stroke();
      }
    }
    for (const cn of state.cannons) if (cn.jammed && once("jam:" + cn.id)) {
      const p = turretAt(s, cn.i);
      tone(200, 60, 0.4, "square", 0, 0.1);
      puff(p.x, p.y, 16, "255,220,130", c * 4, c * 0.25, "glow", 0.5);
      puff(p.x, p.y, 10, "190,200,210", c * 3, c * 0.18, "shard", 0.8, c * 4);
    }
    // craters smoke for as long as they stand
    // (the smoke thins out with the fire: fewer wisps as a crater's last seconds run down)
    const wisp = state.craters.length ? Math.floor(Math.random() * state.craters.length) : -1;
    if (!still && wisp >= 0 && Math.random() < dt * Math.min(30, state.craters.length * 1.6) * clamp((state.craterLeft[wisp] ?? 1) / FORT.fade - 0.05)) {
      const [r, col] = state.craters[wisp]!;
      sparks.push({ x: cx(col) + (Math.random() - 0.5) * c * 0.4, y: cy(r), vx: (Math.random() - 0.5) * 10, vy: -26 - Math.random() * 20, age: 0, life: 1.3 + Math.random() * 0.8, size: c * 0.45, kind: "smoke", rgb: "58,54,56", g: 0, spin: 0 });
    }

    // drones
    for (const d of state.drones) {
      if (d.row < 0) continue;
      const pose = dronePose(d, t, s, size), size2 = Math.max(46, c * 1.05);
      if (t < d.start && t >= d.start - FORT.droneWarn) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,70,50,${0.55 + 0.25 * Math.sin(t * 16)})`; ctx.lineWidth = 3;
        ctx.setLineDash([c * 0.34, c * 0.22]); ctx.lineDashOffset = -t * c * 4;
        ctx.beginPath(); ctx.moveTo(board.left, cy(d.row)); ctx.lineTo(board.left + board.side, cy(d.row)); ctx.stroke();
        ctx.setLineDash([]); ctx.restore();
      }
      if (once("drone:" + d.id)) tone(260, 320, 0.8, "sawtooth", 0, 0.05);
      if (pose.phase === "strafe") {
        // the laser: a hard red line down to the row, a hot streak behind it
        const rowY = cy(d.row), head = pose.x, tail = d.dir === 1 ? board.left : board.left + board.side;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const streak = ctx.createLinearGradient(tail, 0, head, 0);
        streak.addColorStop(0, "rgba(255,60,30,0)"); streak.addColorStop(1, "rgba(255,110,60,.55)");
        ctx.fillStyle = streak; ctx.fillRect(Math.min(tail, head), rowY - c * 0.1, Math.abs(head - tail), c * 0.2);
        for (const [w, col] of [[c * 0.28, "rgba(255,50,40,.5)"], [c * 0.1, "rgba(255,200,190,.95)"]] as const) {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(pose.x, pose.y + c * 0.1); ctx.lineTo(pose.x, rowY); ctx.stroke();
        }
        ctx.restore();
        if (!still && chance(0.8)) puff(pose.x, rowY, 2, "255,150,80", c * 2.5, c * 0.22, "glow", 0.35);
      }
      if (pose.phase === "down" && once("down:" + d.id)) { tone(500, 60, 0.7, "sawtooth", 0, 0.1); puff(pose.x, pose.y, 20, "255,170,70", c * 5, c * 0.4, "glow", 0.6); puff(pose.x, pose.y, 12, "50,50,54", c * 2, c * 0.6, "smoke", 1.3, -12); }
      drone(pose.x, pose.y, size2, t, pose.phase === "down" ? t * 6 : Math.sin(t * 5 + d.row) * 0.12, pose.alpha);
      if (pose.phase === "down" && !still && chance(0.7)) puff(pose.x, pose.y, 1, "255,130,50", 12, c * 0.3, "glow", 0.4);
      aim(d.id, pose.x, pose.y, Math.max(64, c * 1.5), 1, 0, !d.down && t >= d.start - 0.4 && t <= d.start + FORT.pass && pose.alpha > 0.5);
    }

    // the ship over it all
    const parts = drawShip(s, state, dt);
    // engines trail smoke as it leaves
    if (!still && t > FORT.leave && Math.random() < dt * 30) puff(s.x - s.w * 0.5, s.y - s.w * 0.06, 1, "70,70,76", 40, s.w * 0.05, "smoke", 1.4, -8);

    // the main gun: aim, charge, fire
    const gun = state.gun;
    if (parts && gun.cells.length) {
      const { crystal, muzzle } = parts, zone = gun.cells, charge = clamp((t - FORT.gunFrom) / (FORT.gunFire - FORT.gunFrom));
      const minR = Math.min(...zone.map(z => z[0])), maxR = Math.max(...zone.map(z => z[0])), minC = Math.min(...zone.map(z => z[1])), maxC = Math.max(...zone.map(z => z[1]));
      const zx = board.left + minC * c, zy = board.top + minR * c, zw = (maxC - minC + 1) * c, zh = (maxR - minR + 1) * c;
      if (!gun.fired) {
        const pulse = 0.14 + 0.1 * Math.sin(t * 9);
        ctx.save();
        ctx.fillStyle = gun.down ? "rgba(255,170,90,.1)" : `rgba(255,80,70,${pulse + charge * 0.26})`;
        ctx.fillRect(zx + 2, zy + 2, zw - 4, zh - 4);
        ctx.strokeStyle = gun.down ? "rgba(255,190,120,.6)" : "rgba(255,110,90,.95)"; ctx.lineWidth = 3;
        const inset = lerp(c * 1.2, 0, ease(charge));
        ctx.strokeRect(zx - inset, zy - inset, zw + inset * 2, zh + inset * 2);
        ctx.restore();
        if (once("charge")) tone(80, 520, FORT.gunFire - FORT.gunFrom, "sawtooth", 0, 0.1);
        // energy runs down the barrel into the muzzle
        if (!gun.down && !still && Math.random() < dt * (10 + charge * 40)) puff(muzzle.x + (Math.random() - 0.5) * c * 2.4, muzzle.y - c * (0.4 + Math.random()), 1, "255,120,100", 40, c * 0.2, "glow", 0.5);
        if (!gun.down) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const r = c * (0.3 + charge * 1.1), g = ctx.createRadialGradient(muzzle.x, muzzle.y, 0, muzzle.x, muzzle.y, r);
          g.addColorStop(0, "rgba(255,246,230,.95)"); g.addColorStop(0.4, "rgba(255,110,90,.7)"); g.addColorStop(1, "rgba(255,40,40,0)");
          ctx.fillStyle = g; ctx.fillRect(muzzle.x - r, muzzle.y - r, r * 2, r * 2);
          ctx.restore();
        }
      }
      if (gun.down && once("shatter")) {
        tone(900, 120, 0.8, "square", 0, 0.12); shake?.(5, 200);
        puff(crystal.x, crystal.y, 22, "255,140,120", c * 6, c * 0.22, "shard", 1.1, c * 6);
        puff(crystal.x, crystal.y, 18, "255,190,160", c * 5, c * 0.4, "glow", 0.5);
      }
      if (gun.fired) {
        const k = (t - gun.firedAt) / FORT.beam;
        if (once("blast")) {
          tone(60, 28, 1.6, "sawtooth", 0, 0.22); tone(400, 120, 0.5, "square", 0, 0.08); shake?.(gun.down ? 6 : 14, gun.down ? 300 : 600);
          puff(zx + zw / 2, zy + zh / 2, gun.down ? 10 : 26, "255,190,110", c * 9, c * 0.16, "glow", 0.9);
          puff(zx + zw / 2, zy + zh / 2, gun.down ? 8 : 24, "60,56,58", c * 3, c * 1.1, "smoke", 1.6, -18);
        }
        if (k < 1.3) {
          // a column of light: it opens from the muzzle, holds, then narrows to nothing; soft edges, a white core, light streaming down it
          const wf = k < 0.1 ? ease(k / 0.1) : 1 - ease(clamp((k - 0.62) / 0.68)), edge = clamp(1.2 - k * 0.5) * (k < 0.1 ? 0.6 + k * 4 : 1);
          const width = (gun.down ? c * 0.9 : zw) * wf, mid = gun.down ? cx(gun.c) : zx + zw / 2, top = zy, bottom = zy + zh;
          const neck = c * (gun.down ? 0.14 : 0.3) * (0.6 + wf * 0.4);
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          // the glow around it (additive), then a crisp body with a bright rim and a white-hot core (solid, so it reads on a light board)
          const column = (half: number, nk: number) => {
            ctx.beginPath(); ctx.moveTo(muzzle.x - nk, muzzle.y); ctx.lineTo(mid - half, top - c * 0.15); ctx.lineTo(mid - half, bottom);
            ctx.lineTo(mid + half, bottom); ctx.lineTo(mid + half, top - c * 0.15); ctx.lineTo(muzzle.x + nk, muzzle.y); ctx.closePath();
          };
          for (let i = 0; i < 4; i++) { const f = i / 3; ctx.fillStyle = `rgba(255,${110 + f * 70 | 0},${70 + f * 60 | 0},${(0.06 + f * 0.05) * edge})`; column((width / 2) * (1.45 - f * 0.35) + 2, neck * (2.2 - f * 0.8)); ctx.fill(); }
          ctx.globalCompositeOperation = "source-over";
          const half = Math.max(1, width / 2), body = ctx.createLinearGradient(mid - half, 0, mid + half, 0);
          for (const [at, col] of [[0, "255,84,44,.0"], [0.03, "255,96,52,.95"], [0.14, "255,150,84,.95"], [0.34, "255,214,160,.97"], [0.5, "255,252,240,1"], [0.66, "255,214,160,.97"], [0.86, "255,150,84,.95"], [0.97, "255,96,52,.95"], [1, "255,84,44,0"]] as const) {
            const [rgb, al] = [col.slice(0, col.lastIndexOf(",")), col.slice(col.lastIndexOf(",") + 1)];
            body.addColorStop(at, `rgba(${rgb},${+al * edge})`);
          }
          ctx.fillStyle = body; column(half, neck); ctx.fill();
          ctx.globalCompositeOperation = "lighter";
          const core = ctx.createLinearGradient(mid - half * 0.4, 0, mid + half * 0.4, 0);
          core.addColorStop(0, "rgba(255,255,255,0)"); core.addColorStop(0.5, `rgba(255,255,255,${0.7 * edge})`); core.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = core; column(half * 0.4, neck * 0.5); ctx.fill();
          // streams of light running down it
          const streams = gun.down ? 4 : 13;
          for (let i = 0; i < streams; i++) {
            const lx = mid + ((i + 0.5) / streams - 0.5) * width * 0.9, speed = 5 + (i % 4) * 1.3, ph = (i * 0.37) % 1;
            const along = ((t * speed * 0.35 + ph) % 1), len = (bottom - muzzle.y) * 0.34, y0 = muzzle.y + (bottom - muzzle.y + len) * along - len;
            const y1 = Math.min(bottom, y0 + len), ys = Math.max(muzzle.y, y0);
            if (y1 <= ys) continue;
            const g = ctx.createLinearGradient(0, ys, 0, y1);
            g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,244,226,${0.55 * edge * wf})`);
            ctx.strokeStyle = g; ctx.lineWidth = 1.5 + (i % 3); ctx.beginPath(); ctx.moveTo(lx, ys); ctx.lineTo(lx, y1); ctx.stroke();
          }
          // the muzzle: a bloom with a lens streak
          const mr = c * (1.2 + wf * 0.8), bloom = ctx.createRadialGradient(muzzle.x, muzzle.y, 0, muzzle.x, muzzle.y, mr);
          bloom.addColorStop(0, `rgba(255,250,240,${0.95 * edge})`); bloom.addColorStop(0.3, `rgba(255,170,110,${0.55 * edge})`); bloom.addColorStop(1, "rgba(255,70,40,0)");
          ctx.fillStyle = bloom; ctx.fillRect(muzzle.x - mr, muzzle.y - mr, mr * 2, mr * 2);
          const streak = ctx.createLinearGradient(muzzle.x - c * 3.2, 0, muzzle.x + c * 3.2, 0);
          streak.addColorStop(0, "rgba(255,150,100,0)"); streak.addColorStop(0.5, `rgba(255,240,220,${0.8 * edge})`); streak.addColorStop(1, "rgba(255,150,100,0)");
          ctx.fillStyle = streak; ctx.fillRect(muzzle.x - c * 3.2, muzzle.y - 1.5, c * 6.4, 3);
          // where it lands: a hot bloom on the ground and a shock ring running outward
          const gy = bottom, ir = Math.max(width * 0.75, c * 1.2), impact = ctx.createRadialGradient(mid, gy, 0, mid, gy, ir);
          impact.addColorStop(0, `rgba(255,248,235,${0.85 * edge})`); impact.addColorStop(0.35, `rgba(255,160,90,${0.5 * edge})`); impact.addColorStop(1, "rgba(255,70,30,0)");
          ctx.save(); ctx.translate(mid, gy); ctx.scale(1, 0.38); ctx.translate(-mid, -gy);
          ctx.fillStyle = impact; ctx.fillRect(mid - ir, gy - ir, ir * 2, ir * 2);
          const kr = clamp(k / 0.9), ringR = (width * 0.5 + c) * (0.4 + ease(kr) * 1.5);
          ctx.strokeStyle = `rgba(255,214,170,${0.7 * (1 - kr)})`; ctx.lineWidth = 3 + 5 * (1 - kr);
          ctx.beginPath(); ctx.arc(mid, gy, ringR, 0, TAU); ctx.stroke();
          ctx.restore();
          ctx.restore();
        }
      }
      aim("gun", crystal.x, crystal.y, Math.max(70, c * 1.6), gun.hp, FORT.gunHits, !gun.down && t >= FORT.gunFrom && t < FORT.gunFire);
    } else aim("gun", 0, 0, 0, gun.hp, FORT.gunHits, false);

    for (const cn of state.cannons) {
      const p = turretAt(s, cn.i);
      aim(cn.id, p.x, p.y + s.w * 0.02, Math.max(64, s.w * 0.12), cn.hp, FORT.jam, !cn.jammed && t >= FORT.omen - 0.2 && state.shots.some(x => x.cannon === cn.i && !x.done) && t < FORT.gunFrom);
    }
    drawSparks(dt);
  }

  raf = requestAnimationFrame(frame);
  return {
    tick(next: Effect) { effect = next; },
    /** The end: what is left fades over a second and a half, then goes. */
    drain() {
      root.classList.add("gone");
      hits.forEach(h => h.el.classList.remove("on"));
      setTimeout(() => this.stop(), 1600);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}
