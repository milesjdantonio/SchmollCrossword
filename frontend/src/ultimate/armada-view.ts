// What the Dragon Armada looks like: top-down dragons that cast shadows, dive along the board's lines breathing fire
// from the snout, red eyes you click, an Elder that rears over the middle, one great fireball, and a slow flight away.
// The dragons are elements (so their eyes can be clicked); fire, smoke and embers are drawn on one canvas.
import { along, ARMADA, type Armada, type Dragon, type Effect, headOf } from "./effects";
import type { Host } from "./host";

const INK = "#2b2233", GOLD = "#ffd23f";
function dragonArt(elder: boolean) {
  const c = elder ? ["#3d0d2e", "#7a1f4a", "#d8436a", "#24081c"] : ["#7d1a12", "#bf3520", "#ff7a2c", "#4a0f0a"];
  const m = elder ? ["#2a0a20", "#66163c"] : ["#4f120d", "#9c2a1a"];
  const id = elder ? "ave" : "avd";
  const wing = `<path d="M86 78 C66 60 34 44 4 32 C12 50 10 62 20 74 C26 66 34 70 38 80 C46 76 54 84 56 96 C64 90 72 94 78 104 Z" fill="url(#${id}m)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>`
    + `<path d="M84 80 L20 72 M84 82 L38 80 M86 85 L56 96 M88 88 L78 104" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/>`
    + `<path d="M86 78 C66 60 34 44 4 32" stroke="${c[3]}" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M86 78 C66 60 34 44 4 32" stroke="${c[1]}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    + `<path d="M4 32 L-3 24 L10 28 Z M40 54 L36 46 L46 51 Z M24 44 L22 36 L31 41 Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  const leg = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s} 1)"><path d="M0 0 C-8 -3 -14 0 -18 8" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0 0 C-8 -3 -14 0 -18 8" stroke="${c[1]}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-18 8 l-5 3 M-18 8 l-2 6 M-18 8 l3 5" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round"/></g>`;
  const plates = [58, 70, 82, 94, 106, 118, 128].map((y, i) => { const w = 6 - i * 0.45, h = 6.2 - i * 0.3; return `<path d="M100 ${y - h} L${100 + w} ${y} L100 ${y + h} L${100 - w} ${y} Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`; }).join("");
  const scales = [64, 76, 88, 100, 112, 124].map((y, i) => `<path d="M${88 + i % 2 * 3} ${y} q5 4 9 0 M${103 - i % 2 * 3} ${y} q5 4 9 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".38"/>`).join("");
  return `<svg viewBox="-8 -8 216 216" aria-hidden="true"><defs>`
    + `<linearGradient id="${id}m" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${m[0]}"/><stop offset="1" stop-color="${m[1]}"/></linearGradient>`
    + `<radialGradient id="${id}b" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="${c[2]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient></defs>`
    + `<g class="av-tail"><path d="M94 136 C88 158 108 170 101 190 C108 186 116 168 108 150 C106 144 106 140 106 136 Z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/><path d="M101 180 L111 194 L101 204 L91 194 Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`
    + `<g class="av-wl">${wing}</g><g class="av-wr"><g transform="translate(200 0) scale(-1 1)">${wing}</g></g>`
    + leg(80, 78, 1) + leg(120, 78, -1) + leg(82, 122, 1.1) + leg(118, 122, -1.1)
    + `<path d="M100 42 C113 44 124 60 124 84 C124 108 116 128 107 140 L100 148 L93 140 C84 128 76 108 76 84 C76 60 87 44 100 42 Z" fill="url(#${id}b)" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>`
    + scales + plates
    + `<path d="M88 26 C80 22 74 14 72 4 C80 8 88 14 93 21 Z M112 26 C120 22 126 14 128 4 C120 8 112 14 107 21 Z M84 34 C76 34 70 30 66 24 C74 24 80 27 86 30 Z M116 34 C124 34 130 30 134 24 C126 24 120 27 114 30 Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>`
    + `<path d="M100 4 C109 6 116 17 114 31 C112 43 106 48 100 48 C94 48 88 43 86 31 C84 17 91 6 100 4 Z" fill="${c[1]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
    + `<circle cx="96.5" cy="11" r="1.7" fill="${INK}"/><circle cx="103.5" cy="11" r="1.7" fill="${INK}"/>`
    + [-1, 1].map(s => `<g transform="translate(${100 + s * 7.5} 27) rotate(${s * -28})"><path d="M-6.5 0 Q0 -6 6.5 0 Q0 6 -6.5 0 Z" fill="#ffe14a" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse rx="1.5" ry="3.4" fill="#7a0010"/></g>`).join("")
    + `</svg>`;
}
// what you click: four gold claw brackets closing on the head, so the dragon itself stays in view
export const MARK = `<svg viewBox="-30 -30 60 60" aria-hidden="true">` + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M-22 -9 L-22 -22 L-9 -22" fill="none" stroke="#2b2233" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M-22 -9 L-22 -22 L-9 -22" fill="none" stroke="#ffd23f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("") + `</svg>`;

export const ARMADA_CSS = `
.av{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.4s ease}
.av.gone{opacity:0}
.av-shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(60,10,0,0) 30%,rgba(40,4,0,.62) 100%);opacity:0;transition:opacity 1.6s ease}
.av-shade.on{opacity:1}
.av canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.av-dragon,.av-shadow{position:absolute;left:0;top:0;will-change:transform,opacity;opacity:0}
.av-dragon svg,.av-shadow svg{width:100%;height:100%;overflow:visible}
.av-dragon{filter:drop-shadow(0 0 14px rgba(255,90,20,.55));z-index:2}
.av-shadow{filter:brightness(0) blur(5px)}
.av-dragon.cooled{filter:hue-rotate(195deg) saturate(.9) drop-shadow(0 0 12px rgba(90,190,255,.8));transition:filter .5s}
.av-dragon.hurt{animation:av-hurt .26s ease-out}
.av-dragon.elder{z-index:3;filter:drop-shadow(0 0 22px rgba(255,40,110,.75))}
@keyframes av-hurt{30%{filter:brightness(2.6) drop-shadow(0 0 20px #fff)}}
.av-wl{transform-box:view-box;transform-origin:86px 82px;animation:av-flapl .5s ease-in-out infinite alternate}
.av-wr{transform-box:view-box;transform-origin:114px 82px;animation:av-flapr .5s ease-in-out infinite alternate}
.av-tail{transform-box:view-box;transform-origin:100px 136px;animation:av-tail .9s ease-in-out infinite alternate}
.elder .av-wl,.elder .av-wr{animation-duration:.9s}
@keyframes av-flapl{from{transform:rotate(9deg)}to{transform:rotate(-14deg) scaleX(.9)}}
@keyframes av-flapr{from{transform:rotate(-9deg)}to{transform:rotate(14deg) scaleX(.9)}}
@keyframes av-tail{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
.av-eye{position:absolute;left:0;top:0;z-index:4;width:64px;height:64px;padding:0;border:0;background:none;cursor:crosshair;pointer-events:auto;opacity:0;transition:opacity .35s;touch-action:none}
.av-eye.on{opacity:1}
.av-eye:not(.on){pointer-events:none}
.av-eye svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 5px #ff5a1f);animation:av-look .6s ease-in-out infinite alternate}
.av-eye span{position:absolute;left:0;right:0;bottom:-9px;display:flex;justify-content:center;gap:3px}
.av-eye i{width:9px;height:11px;background:#ffd23f;border:1.5px solid #2b2233;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.av-eye i.off{background:#5a4650}
@keyframes av-look{from{transform:scale(.88)}to{transform:scale(1.04)}}
.ult-mark.ult-scorch{background:radial-gradient(circle at 30% 70%,rgba(255,200,60,.55) 0 6%,transparent 13%),radial-gradient(circle at 72% 30%,rgba(255,140,30,.5) 0 4%,transparent 10%),radial-gradient(ellipse at 50% 50%,rgba(70,28,8,.12) 25%,rgba(62,20,4,.5) 100%);box-shadow:inset 0 0 8px 1px rgba(255,100,15,.9);animation:av-char .9s ease-in-out infinite alternate}
@keyframes av-char{to{box-shadow:inset 0 0 12px 2px rgba(255,160,30,.95)}}
@media (prefers-reduced-motion:reduce){.av-wl,.av-wr,.av-tail,.av-eye svg,.ult-mark.ult-scorch{animation:none}}
`;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: "fire" | "ember" | "smoke" }
interface Body { el: HTMLElement; shadow: HTMLElement; eye: HTMLButtonElement; hp: number; off: number }
type Pose = { x: number; y: number; fx: number; fy: number; alpha: number };

const div = (cls: string, html = "") => { const n = document.createElement("div"); n.className = cls; n.innerHTML = html; return n; };
const ease = (k: number) => k * k * (3 - 2 * k);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function createArmadaView(host: Host, still: boolean, click: (id: string) => void, tone: (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void) {
  const root = div("av"), shade = div("av-shade");
  const canvas = document.createElement("canvas");
  root.setAttribute("aria-hidden", "true");
  root.append(shade, canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d");
  const bodies = new Map<string, Body>();
  const sparks: Spark[] = [];
  let effect: Effect | null = null, raf = 0, last = 0, board = { left: 0, top: 0, cell: 0, side: 0 };
  let blownAt = -1, roared = false, flinched = -1;
  const heard = new Set<string>();

  function measure() {
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return false;
    board = { left: a.left, top: a.top, cell: (b.bottom - a.top) / host.size, side: b.bottom - a.top };
    const dpr = Math.min(1.25, window.devicePixelRatio || 1), w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function body(id: string, hits: number, elder = false) {
    let found = bodies.get(id);
    if (found) return found;
    const el = div("av-dragon" + (elder ? " elder" : ""), dragonArt(elder)), shadow = div("av-shadow", dragonArt(elder));
    const eye = document.createElement("button");
    eye.type = "button";
    eye.className = "av-eye";
    eye.setAttribute("aria-label", elder ? "Strike the Elder" : "Strike the dragon");
    eye.innerHTML = MARK + "<span>" + "<i></i>".repeat(hits) + "</span>";
    eye.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      click(id);
      el.classList.remove("hurt");
      void el.offsetWidth;
      el.classList.add("hurt");
      tone(1100, 380, 0.14, "square", 0, 0.05);
    });
    root.append(shadow, el, eye);
    found = { el, shadow, eye, hp: -1, off: 0 };
    bodies.set(id, found);
    return found;
  }

  /** Where a diving dragon's head is and which way it faces, at time t. */
  function dive(d: Dragon, t: number, size: number): Pose {
    const c = board.cell, raw = (t - d.start) / ARMADA.dive;
    const head = raw <= 1 ? headOf(d, t, size) : headOf(d, d.start + ARMADA.dive, size) + (raw - 1) * (size + 6);
    const at = (d.dir === 1 ? head : size - 1 - head) + 0.5;
    const [r, col] = along(d, 0, size), line = (d.down ? col : r) + 0.5;
    const wave = Math.sin(t * 2.4 + d.line) * c * 0.1;
    const x = d.down ? board.left + line * c + wave : board.left + at * c;
    const y = d.down ? board.top + at * c : board.top + line * c + wave;
    return { x, y, fx: d.down ? 0 : d.dir, fy: d.down ? d.dir : 0, alpha: clamp(raw * 6) * clamp((1.35 - raw) * 4) };
  }

  /** Puts a dragon with its head at (x, y) facing (fx, fy); returns where its fire comes from. */
  function place(b: Body, p: Pose, width: number) {
    const deg = Math.atan2(p.fy, p.fx) * 180 / Math.PI + 90, cx = p.x - p.fx * width * 0.34, cy = p.y - p.fy * width * 0.34;
    for (const [node, dx, dy, a, s] of [[b.el, 0, 0, p.alpha, 1], [b.shadow, board.cell * 0.55, board.cell * 0.9, p.alpha * 0.34, 0.9]] as const) {
      node.style.width = node.style.height = width + "px";
      node.style.opacity = a.toFixed(3);
      node.style.transform = `translate(${cx - width / 2 + dx}px,${cy - width / 2 + dy}px) rotate(${deg}deg) scale(${s})`;
    }
    return { x: p.x + p.fx * width * 0.11, y: p.y + p.fy * width * 0.11 };          // the tip of the snout
  }

  function eyeAt(b: Body, p: Pose, hp: number, on: boolean) {
    b.eye.classList.toggle("on", on);
    // on the brow, a little behind the snout, and always inside the window
    const x = Math.max(34, Math.min(window.innerWidth - 34, p.x)), y = Math.max(34, Math.min(window.innerHeight - 42, p.y));
    b.eye.style.transform = `translate(${x - 32}px,${y - 32}px)`;
    if (hp !== b.hp) {
      b.hp = hp;
      [...b.eye.querySelectorAll("i")].forEach((pip, i) => pip.classList.toggle("off", i >= hp));
    }
  }

  /** Tongues of flame from a mouth: dark red outside, orange, then a yellow-white heart, all licking forward. */
  const jets: { x: number; y: number; fx: number; fy: number; len: number; wide: number; seed: number }[] = [];
  function jet(j: typeof jets[number], at: number) {
    if (!ctx) return;
    const layers = [["rgba(178,28,6,.82)", 1, 1], ["rgba(255,112,20,.9)", 0.86, 0.7], ["rgba(255,196,44,.95)", 0.66, 0.46], ["rgba(255,250,214,.95)", 0.42, 0.24]] as const;
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(Math.atan2(j.fy, j.fx));
    layers.forEach(([color, long, fat], n) => {
      const len = j.len * long, wide = j.wide * fat, steps = 12;
      const edge = (u: number, side: number) => side * wide * (0.14 + 0.86 * Math.sin(Math.PI * Math.min(0.94, u * 0.82)))
        * (1 + 0.22 * Math.sin(u * 13 - at * 26 + side * 2 + n + j.seed)) + Math.sin(u * 7 - at * 17 + j.seed + n) * wide * 0.3 * u;
      ctx.beginPath();
      ctx.moveTo(0, edge(0, -1));
      for (let i = 1; i < steps; i++) ctx.lineTo(len * i / steps, edge(i / steps, -1));
      ctx.quadraticCurveTo(len * 1.02, edge(1, -1) * 0.5, len * (1.08 + 0.06 * Math.sin(at * 31 + n + j.seed)), edge(1, 1) * 0.2);
      for (let i = steps - 1; i >= 0; i--) ctx.lineTo(len * i / steps, edge(i / steps, 1));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.restore();
  }

  /** A jet of fire from the snout: particles that start white-hot and narrow, and swell, redden and smoke. */
  function breathe(x: number, y: number, fx: number, fy: number, reach: number, dt: number, width: number) {
    if (still) return;
    jets.push({ x, y, fx, fy, len: reach, wide: width * 0.5, seed: fx * 3 + fy * 5 + jets.length });
    const life = 0.3, speed = reach / life;
    for (let n = Math.ceil(dt * 120); n > 0 && sparks.length < 900; n--) {
      const spread = (Math.random() - 0.5) * 0.34, ux = fx * Math.cos(spread) - fy * Math.sin(spread), uy = fx * Math.sin(spread) + fy * Math.cos(spread);
      const v = speed * (0.75 + Math.random() * 0.4), lead = Math.random() * dt * v;
      sparks.push({ x: x + ux * lead, y: y + uy * lead, vx: ux * v, vy: uy * v, age: 0, life: life * (0.8 + Math.random() * 0.45), size: width, kind: "fire" });
    }
    if (Math.random() < dt * 14) sparks.push({ x: x + fx * reach, y: y + fy * reach, vx: fx * 20, vy: -34, age: 0, life: 1.1, size: width * 0.9, kind: "smoke" });
  }

  function draw(dt: number, state: Armada) {
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === "fire") { s.vx *= 1 - dt * 1.6; s.vy *= 1 - dt * 1.6; }
    }
    // smoke behind, then the flame tongues, then sparks added over them so the hearts burn white
    for (const kind of ["smoke", "jet", "fire", "ember"] as const) {
      if (kind === "jet") {
        ctx.globalCompositeOperation = "source-over";
        jets.forEach(j => jet(j, state.t));
        jets.length = 0;
        continue;
      }
      ctx.globalCompositeOperation = kind === "smoke" ? "source-over" : "lighter";
      for (const s of sparks) {
        if (s.kind !== kind) continue;
        const k = s.age / s.life;
        const r = kind === "fire" ? s.size * (0.08 + k * 0.42) : kind === "smoke" ? s.size * (0.3 + k * 0.7) : s.size * (1 - k);
        const [red, green, blue, a] = kind === "smoke" ? [42, 24, 22, 0.32 * (1 - k)]
          : k < 0.18 ? [255, 244, 190, 0.9] : k < 0.45 ? [255, 176, 40, 0.75] : k < 0.75 ? [240, 84, 20, 0.55 * (1 - k * 0.5)] : [130, 24, 8, 0.35 * (1 - k)];
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        g.addColorStop(0, `rgba(${red},${green},${blue},${a})`);
        g.addColorStop(1, `rgba(${red},${green},${blue},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      }
    }
    fireball(state);
    ctx.globalCompositeOperation = "source-over";
  }

  const middle = () => ({ x: board.left + board.side / 2, y: board.top + board.side / 2 });

  /** The climax: a fireball swelling over the middle, then the blast and its wave. */
  function fireball(state: Armada) {
    if (!ctx) return;
    const { t, elder } = state, m = middle(), c = board.cell;
    ctx.globalCompositeOperation = "lighter";
    const orb = (r: number, a: number) => {
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
      g.addColorStop(0, `rgba(255,250,215,${a})`);
      g.addColorStop(0.3, `rgba(255,190,50,${a * 0.9})`);
      g.addColorStop(0.65, `rgba(230,70,15,${a * 0.55})`);
      g.addColorStop(1, "rgba(120,10,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(m.x - r, m.y - r, r * 2, r * 2);
    };
    if (t >= ARMADA.climax && t < ARMADA.blast && !elder.down) {
      const k = (t - ARMADA.climax) / (ARMADA.blast - ARMADA.climax);
      orb(c * (0.4 + k * k * 1.9) * (1 + Math.sin(t * 22) * 0.05), 0.4 + k * 0.55);
    }
    if (blownAt >= 0 && t - blownAt < 1.3) {
      const k = (t - blownAt) / 1.3;
      orb(c * (2.2 + k * 3.4), (1 - k) * 0.95);
      ctx.lineWidth = c * 0.5 * (1 - k);
      ctx.strokeStyle = `rgba(255,170,60,${(1 - k) * 0.8})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, c * (1 + k * 7), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const state = effect?.armada?.();
    if (!state || !measure()) return;
    const { t, size, dragons, elder } = state, c = board.cell, width = Math.max(180, c * 4.3), m = middle();
    if (!roared) { roared = true; tone(95, 38, 1.8, "sawtooth", 0, 0.16); tone(150, 60, 1.4, "square", 0.25, 0.05); }
    shade.classList.toggle("on", t < ARMADA.blast + 1.2);
    if (elder.blown && blownAt < 0) {
      blownAt = t;
      tone(70, 24, 1.6, "sawtooth", 0, 0.2);
      for (let i = 0; i < 150 && !still; i++) {
        const a = Math.random() * Math.PI * 2, v = c * (1 + Math.random() * 7);
        sparks.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.5 + Math.random() * 0.9, size: c * (0.3 + Math.random() * 0.7), kind: i % 4 ? "fire" : "smoke" });
      }
    }
    if (elder.down && flinched < 0) { flinched = t; tone(520, 90, 0.9, "sawtooth", 0, 0.1); }

    dragons.forEach((d, i) => {
      const b = body(d.id, ARMADA.hits);
      if (t < ARMADA.omen) {
        if (d.id[0] !== "d") { b.shadow.style.opacity = "0"; return; }
        // the omen: only their shadows, sweeping over the board one after another
        const k = (t - i * 0.28) / 1.7, side = i % 2 ? 1 : -1;
        b.el.style.opacity = "0";
        b.shadow.style.width = b.shadow.style.height = width * 1.5 + "px";
        b.shadow.style.opacity = (k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.45 : 0).toFixed(3);
        b.shadow.style.transform = `translate(${m.x + side * (k - 0.5) * window.innerWidth * 0.9 - width * 0.75}px,${board.top + (i % 3) * c * 2 - width * 0.75}px) rotate(${side * 90}deg)`;
        return;
      }
      let pose = dive(d, Math.max(d.start, t), size), lit = false;
      if (t >= d.start && !heard.has(d.id)) { heard.add(d.id); tone(420, 110, 0.7, "sawtooth", 0, 0.07); }
      if (d.cooled) {
        // cooled: it banks away from where it was hit and leaves
        const k = t - d.cooledAt, was = dive(d, d.cooledAt, size), side = i % 2 ? 1 : -1;
        pose = { x: was.x + was.fx * k * c * 2 + side * k * k * c * 3, y: was.y + was.fy * k * c * 2 - k * k * c * 3.5, fx: side * 0.55, fy: -0.83, alpha: clamp(1.6 - k) };
      } else if (t >= ARMADA.climax && t >= d.start + ARMADA.dive * 0.9) {
        // the gathering: round the board, facing the middle, breathing into it
        const k = ease(clamp((t - ARMADA.climax) / 1.4)), leave = clamp((t - ARMADA.blast - 0.3) / 2.6);
        const a = (i / dragons.length) * Math.PI * 2 + 0.5, ring = board.side * 0.78 + leave * leave * window.innerWidth * 0.6;
        const out = dive(d, Math.min(t, d.start + ARMADA.dive * 1.35), size);
        const x = m.x + Math.cos(a) * ring, y = m.y + Math.sin(a) * ring * 0.86, turn = leave > 0.05 ? 1 : -1;
        pose = { x: out.x + (x - out.x) * k, y: out.y + (y - out.y) * k, fx: Math.cos(a) * turn, fy: Math.sin(a) * turn, alpha: k * clamp(1.3 - leave * 1.3) };
        lit = k > 0.95 && t < ARMADA.blast && !elder.down;
      }
      b.el.classList.toggle("cooled", d.cooled);
      const snout = place(b, t < d.start ? { ...pose, alpha: 0 } : pose, width);
      const diving = !d.cooled && t >= d.start && t <= d.start + ARMADA.dive;
      eyeAt(b, pose, d.hp, diving && pose.alpha > 0.55 && t < ARMADA.climax + 0.5);
      if (diving && headOf(d, t, size) > -1.2 && headOf(d, t, size) < size - 0.3) breathe(snout.x, snout.y, pose.fx, pose.fy, c * 2.2 * clamp((t - d.start) * 3), dt, c * 1.15);
      else if (lit) breathe(snout.x, snout.y, -Math.cos((i / dragons.length) * Math.PI * 2 + 0.5), -Math.sin((i / dragons.length) * Math.PI * 2 + 0.5), board.side * 0.55, dt, c * 0.8);
    });

    // the Elder comes down over the board for the climax
    if (t >= ARMADA.climax - 0.6) {
      const b = body("elder", ARMADA.elder, true), big = width * 1.65;
      const arrive = ease(clamp((t - ARMADA.climax + 0.6) / 1.4));
      const leaveFrom = elder.down ? flinched : ARMADA.blast + 0.3;
      const leave = clamp((t - leaveFrom) / 2.4);
      const pose = { x: m.x + (elder.down ? Math.sin(t * 30) * c * 0.12 * (1 - leave) : 0), y: board.top + c * 0.5 - (1 - arrive) * c * 7 - leave * leave * c * 9, fx: 0, fy: 1, alpha: arrive * clamp(1.4 - leave * 1.4) };
      const snout = place(b, pose, big);
      b.el.classList.toggle("cooled", elder.down);
      eyeAt(b, pose, elder.hp, !elder.down && !elder.blown && t >= ARMADA.climax);
      if (!elder.down && t >= ARMADA.climax + 0.6 && t < ARMADA.blast) breathe(snout.x, snout.y, 0, 1, Math.max(c, m.y - snout.y), dt, c * 1.2);
    }

    // embers lift off every scorched square until the end
    const marks = effect?.marks()[0]?.cells ?? [];
    if (!still && marks.length && t < ARMADA.blast + 1.5 && Math.random() < dt * Math.min(40, marks.length * 2)) {
      const [r, col] = marks[Math.floor(Math.random() * marks.length)]!;
      sparks.push({ x: board.left + (col + Math.random()) * c, y: board.top + (r + 0.7) * c, vx: (Math.random() - 0.5) * 24, vy: -40 - Math.random() * 50, age: 0, life: 0.9 + Math.random() * 0.7, size: 3 + Math.random() * 4, kind: "ember" });
    }
    draw(dt, state);
  }

  raf = requestAnimationFrame(frame);
  return {
    tick(next: Effect) { effect = next; },
    /** The end: everything left fades over a second and a half, then goes. */
    drain() {
      root.classList.add("gone");
      bodies.forEach(b => b.eye.classList.remove("on"));
      setTimeout(() => this.stop(), 1500);
    },
    stop() {
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}
