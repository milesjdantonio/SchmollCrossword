// The drawing kit the newer ultimate views share: a full-screen canvas over the page, where the board is, the things
// you click, particles, and a slow fade at the end.
import type { CustomView, Make, Tone } from "./custom-views";
import type { Effect } from "./effects";
import type { Show } from "./field";
import type { Host } from "./host";

export const TAU = Math.PI * 2, INK = "#1b1626";
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const ease = (k: number) => k * k * (3 - 2 * k);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** A steady "random" number for a thing, so it looks the same every frame. */
export const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export const KIT_CSS = `
.uk{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;transition:opacity 1.6s ease}
.uk.gone{opacity:0}
.uk canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.uk-hit{position:absolute;left:0;top:0;z-index:4;padding:0;border:0;background:none;opacity:0;transition:opacity .25s;touch-action:none;pointer-events:auto;cursor:crosshair}
.uk-hit.on{opacity:1}
.uk-hit:not(.on){pointer-events:none}
.uk-hit svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 7px var(--uk-glow,#ffd23f));animation:av-look .6s ease-in-out infinite alternate}
.uk-hit span{position:absolute;left:0;right:0;bottom:-10px;display:flex;justify-content:center;gap:3px}
.uk-hit i{width:9px;height:11px;background:var(--uk-glow,#ffd23f);border:1.5px solid #1b1626;clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)}
.uk-hit i.off{background:#55495a}
@keyframes uk-out{to{opacity:0}}
@keyframes uk-pop{from{opacity:0;transform:translateZ(1px) scale(1.5)}}
@media (prefers-reduced-motion:reduce){.uk-hit svg{animation:none}}
`;
/** The CSS for one kind of mark, and how it fades away. */
export const markCss = (kind: string, rule: string) =>
  `.ult-mark.ult-${kind},.ult-mark.ult-${kind}-out{${rule}}.ult-mark.ult-${kind}{animation:uk-pop .3s ease-out}.ult-mark.ult-${kind}-out{animation:uk-out 3s ease-in forwards}`;

export interface Board { left: number; top: number; cell: number; side: number; w: number; h: number }
interface Part { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; kind: Kind; rgb: string; g: number; rot: number; spin: number }
type Kind = "glow" | "drop" | "chunk" | "smoke" | "spark";

export interface Kit<S extends Show> {
  ctx: CanvasRenderingContext2D;
  board: Board;
  t: number;
  dt: number;
  still: boolean;
  state: S;
  cx(c: number): number;
  cy(r: number): number;
  once(key: string): boolean;
  tone: Tone;
  shake(amount: number, ms: number): void;
  flash(amount: number): void;
  /** Puts the click target `id` here (it shows only while the effect has it on). */
  hit(id: string, x: number, y: number, size?: number, label?: string): void;
  puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind?: Kind, life?: number, g?: number): void;
  /** A soft round light. */
  glow(x: number, y: number, r: number, rgb: string, a: number): void;
  /** A closed shape with an ink outline. */
  shape(points: [number, number][], fill: string | CanvasGradient, stroke?: string, width?: number): void;
  line(points: [number, number][], stroke: string, width: number): void;
  oval(x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, stroke?: string, width?: number, rot?: number): void;
}

const MARKER = `<svg viewBox="-30 -30 60 60" aria-hidden="true">` + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M-22 -9 L-22 -22 L-9 -22" fill="none" stroke="#1b1626" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M-22 -9 L-22 -22 L-9 -22" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("") + `</svg>`;

// one soft round light per colour, drawn once: a new gradient for every particle every frame is far too slow
const lights = new Map<string, HTMLCanvasElement>();
function light(rgb: string) {
  let sprite = lights.get(rgb);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const c = sprite.getContext("2d");
    if (c) {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }
    lights.set(rgb, sprite);
  }
  return sprite;
}

/** A view made of one draw function. */
export function kitView<S extends Show>(name: string, glowColour: string, draw: (kit: Kit<S>) => void): Make {
  return (host: Host, still: boolean, click: (id: string) => void, tone: Tone, shake?: (amount: number, ms: number) => void): CustomView => {
    const root = document.createElement("div"), canvas = document.createElement("canvas");
    root.className = "uk uk-" + name;
    root.style.setProperty("--uk-glow", glowColour);
    root.setAttribute("aria-hidden", "true");
    root.append(canvas);
    document.body.append(root);
    const ctx = canvas.getContext("2d");
    const parts: Part[] = [];
    const seen = new Set<string>();
    const hits = new Map<string, { el: HTMLButtonElement; hp: number }>();
    const placed = new Set<string>();
    let effect: Effect | null = null, raf = 0, last = 0, flashing = 0, state: S | null = null;
    const board: Board = { left: 0, top: 0, cell: 0, side: 0, w: 0, h: 0 };

    // where the squares sit inside the board, taken while no row is shifted: a shifted square mustn't drag the drawing with it
    let inside: { x: number; y: number; side: number } | null = null;
    function measure() {
      const frame = document.getElementById("board")?.getBoundingClientRect();
      if (!inside || !effect?.shifts?.().some(x => x)) {
        const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
        if (!a || !b || !b.width) return false;
        inside = { x: a.left - (frame?.left ?? 0), y: a.top - (frame?.top ?? 0), side: b.bottom - a.top };
      }
      Object.assign(board, { left: (frame?.left ?? 0) + inside.x, top: (frame?.top ?? 0) + inside.y, cell: inside.side / host.size, side: inside.side, w: window.innerWidth, h: window.innerHeight });
      const dpr = Math.min(1.25, window.devicePixelRatio || 1), w = Math.round(board.w * dpr), h = Math.round(board.h * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    const kit = {
      board, still, tone,
      cx: (c: number) => board.left + (c + 0.5) * board.cell,
      cy: (r: number) => board.top + (r + 0.5) * board.cell,
      once: (k: string) => (seen.has(k) ? false : (seen.add(k), true)),
      shake: (amount: number, ms: number) => shake?.(amount, ms),
      flash: (a: number) => { flashing = Math.max(flashing, a); },
      hit(id: string, x: number, y: number, size = Math.max(62, board.cell * 1.15), label = "Stop it") {
        let h = hits.get(id);
        if (!h) {
          const el = document.createElement("button");
          el.type = "button";
          el.className = "uk-hit";
          el.style.color = glowColour;
          el.setAttribute("aria-label", label);
          el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); click(id); tone(900, 320, 0.14, "square", 0, 0.05); });
          root.append(el);
          h = { el, hp: -1 };
          hits.set(id, h);
        }
        const t = state?.targets.find(x => x.id === id);
        if (t && t.hp !== h.hp) {
          h.hp = t.hp;
          h.el.innerHTML = MARKER + (t.max > 1 ? "<span>" + Array.from({ length: t.max }, (_, i) => `<i${i < t.hp ? "" : ' class="off"'}></i>`).join("") + "</span>" : "");
        }
        if (h.el.getAttribute("aria-label") !== label) h.el.setAttribute("aria-label", label);
        placed.add(id);
        h.el.classList.toggle("on", !!t?.on);
        h.el.style.width = h.el.style.height = size + "px";
        h.el.style.transform = `translate(${clamp(x - size / 2, 0, board.w - size)}px,${clamp(y - size / 2, 0, board.h - size)}px)`;
      },
      puff(x: number, y: number, n: number, rgb: string, speed: number, size: number, kind: Kind = "glow", life = 0.8, g = 0) {
        if (still) return;
        for (let i = 0; i < n && parts.length < 700; i++) {
          const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.9), up = kind === "smoke" ? 40 : kind === "glow" ? 0 : speed * 0.4;
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.5 + Math.random() * 0.8), kind, rgb, g, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12 });
        }
      },
      glow(x: number, y: number, r: number, rgb: string, a: number) {
        if (!ctx || r <= 0 || a <= 0) return;
        const was = ctx.globalAlpha;
        ctx.globalAlpha = was * Math.min(1, a);
        ctx.drawImage(light(rgb), x - r, y - r, r * 2, r * 2);
        ctx.globalAlpha = was;
      },
      shape(points: [number, number][], fill: string | CanvasGradient, stroke = INK, width = 2.4) {
        if (!ctx || points.length < 2) return;
        ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = fill; ctx.fill();
        if (width > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.stroke(); }
      },
      line(points: [number, number][], stroke: string, width: number) {
        if (!ctx || points.length < 2) return;
        ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
      },
      oval(x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, stroke = INK, width = 2.4, rot = 0) {
        if (!ctx || rx <= 0 || ry <= 0) return;
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
        ctx.fillStyle = fill; ctx.fill();
        if (width > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
      },
    };

    function particles(dt: number) {
      if (!ctx) return;
      for (let i = parts.length - 1; i >= 0; i--) {
        const s = parts[i]!;
        s.age += dt;
        if (s.age >= s.life) { parts.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; s.vx *= 1 - dt * 0.6; s.rot += s.spin * dt;
      }
      for (const s of parts) {
        const k = s.age / s.life, a = 1 - k * k;
        ctx.save();
        if (s.kind === "glow" || s.kind === "smoke") {
          if (s.kind === "glow") ctx.globalCompositeOperation = "lighter";
          kit.glow(s.x, s.y, s.size * (s.kind === "smoke" ? 1 + k * 1.4 : 1 - k * 0.5), s.rgb, (s.kind === "smoke" ? 0.55 : 0.9) * (1 - k));
        } else if (s.kind === "spark") {
          ctx.globalCompositeOperation = "lighter";
          kit.line([[s.x, s.y], [s.x - s.vx * 0.035, s.y - s.vy * 0.035]], `rgba(${s.rgb},${a})`, Math.max(1, s.size * 0.35));
        } else if (s.kind === "drop") {
          ctx.fillStyle = `rgba(${s.rgb},${a * 0.9})`;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, s.size * 0.4, s.size * 0.7, Math.atan2(s.vy, s.vx) - Math.PI / 2, 0, TAU); ctx.fill();
        } else {
          ctx.translate(s.x, s.y); ctx.rotate(s.rot);
          kit.shape([[0, -s.size], [s.size * 0.6, s.size * 0.35], [-s.size * 0.5, s.size * 0.6]], `rgba(${s.rgb},${a})`, `rgba(27,22,38,${a * 0.8})`, 1.2);
        }
        ctx.restore();
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      state = (effect?.show?.() as S | undefined) ?? null;
      if (!state || !ctx || !measure()) return;
      flashing = Math.max(0, flashing - dt * 2.4);
      ctx.clearRect(0, 0, board.w, board.h);
      placed.clear();
      ctx.save();
      draw(Object.assign(kit, { ctx, t: state.t, dt, state }) as unknown as Kit<S>);
      ctx.restore();
      // a target its effect no longer draws is put away
      hits.forEach((h, id) => { if (!placed.has(id)) h.el.classList.remove("on"); });
      particles(dt);
      if (flashing > 0.01 && !still) { ctx.fillStyle = `rgba(255,248,232,${flashing * 0.35})`; ctx.fillRect(0, 0, board.w, board.h); }
    }

    raf = requestAnimationFrame(frame);
    return {
      tick(next: Effect) { effect = next; },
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
  };
}
