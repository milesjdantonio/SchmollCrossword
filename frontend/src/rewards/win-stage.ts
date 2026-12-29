// The stage a win effect plays on: everything a scene (win-scenes.ts) can put on it.
//   winStage.play(item, board)   plays the effect's scene over a solved board; false if it has none
//   winStage.warm(item)          gets its pictures ready ahead of the win
//   winStage.left()              how much longer it runs (ms)
// Positions are in halves of the board: 0, 0 is its middle, -1 and 1 are its edges. Sizes and speeds are for a board
// 420 px wide, and grow with it. All of it is drawn on the effects canvas, so FX.clear() ends a scene.
import { compile, type Part } from "./icon-acts";
import { MODELS } from "./models";
import { SCENES } from "./win-scenes";

type Pt = [number, number];
type Range = [number, number];
export interface Burst {
  shape?: string; colors?: string[]; text?: string | string[]; n?: number; speed?: Range; size?: Range; life?: Range;
  angle?: number; spread?: number; gravity?: number; drag?: number; jitter?: number; jitterY?: number; even?: boolean;
  spin?: number; tilt?: number; wobble?: number; glow?: boolean; depth?: boolean; fade?: boolean; alpha?: number; trail?: number;
}
/** where a picture is at a moment: t in seconds, s its size, r its turn, a how solid, sx and sy a squash */
export interface Key { t: number; x?: number; y?: number; s?: number; r?: number; a?: number; sx?: number; sy?: number; ease?: "in" | "out" | "back" | "line" }
export interface Cell { el: HTMLElement; x: number; y: number; w: number; row: number; col: number; dx: number; dy: number; d: number; i: number }
interface Layer { t0: number; dur: number; draw(c: CanvasRenderingContext2D, k: number, t: number): void; back: boolean }
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const EASE = { in: (k: number) => k * k * k, out: (k: number) => 1 - (1 - k) ** 3, line: (k: number) => k, back: (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2, both: (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2) };
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// ---- pictures: the painted ones (img/fx/stage), and the game's icons drawn large ----
const PAINTED = new Set(["galaxy", "nova", "sun", "heart", "diamond", "crown", "moon", "quill", "dragon", "coin", "trophy"]);
const pictures = new Map<string, Picture | null>();
function source(name: string): string | null {
  if (PAINTED.has(name)) return `/img/fx/stage/${name}.webp`;
  const art = (MODELS[name] ?? Glyph.shapes(name)) as Part[] | undefined;
  if (!art) return null;
  const { svg } = compile(name, art.map((_, i) => i), art, 0);
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
}
function load(name: string): void {
  if (pictures.has(name)) return;
  pictures.set(name, null);
  const src = source(name);
  if (!src) return;
  const img = new Image();
  img.src = src;
  img.decode().then(() => { pictures.set(name, img); }, () => { pictures.delete(name); });
}
const made = new Map<string, HTMLCanvasElement>();
function drawn(key: string, size: number, paint: (c: CanvasRenderingContext2D, n: number) => void): HTMLCanvasElement {
  let cv = made.get(key);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = cv.height = size;
    paint(cv.getContext("2d", { willReadFrequently: true })!, size);
    made.set(key, cv);
  }
  return cv;
}
const raysOf = (color: string, n: number) => drawn(`rays${color}${n}`, 384, (c, z) => {
  c.translate(z / 2, z / 2);
  c.fillStyle = "#fff";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, w = (i % 2 ? 0.34 : 0.22) * TAU / n;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * z, Math.sin(a - w) * z); c.lineTo(Math.cos(a + w) * z, Math.sin(a + w) * z); c.fill();
  }
  c.globalCompositeOperation = "source-in";
  const g = c.createRadialGradient(0, 0, 0, 0, 0, z / 2);
  g.addColorStop(0, FX.art.fade(color, 0.95)); g.addColorStop(0.45, FX.art.fade(color, 0.42)); g.addColorStop(1, FX.art.fade(color, 0));
  c.fillStyle = g;
  c.fillRect(-z / 2, -z / 2, z, z);
});

export class Stage {
  readonly x: number; readonly y: number; readonly half: number; readonly u: number;
  readonly W = FX.W; readonly H = FX.H; readonly cells: Cell[] = [];
  readonly lite = U.motion() === "lite";
  /** fewer particles on a small screen (they fill it just the same), with no trails, and fewer squares moving */
  readonly few = FX.W < 620 ? 0.4 : 1;
  private readonly layers: Layer[] = [];
  private readonly cues: { t: number; run: () => void }[] = [];
  t = 0;
  end = 0;
  private still = 0;

  /** over a board, or (without one) in the middle of the screen */
  constructor(readonly board?: Element) {
    const mid0 = Math.min(FX.W * 0.8, FX.H * 0.52), r = board?.getBoundingClientRect() ?? new DOMRect((FX.W - mid0) / 2, (FX.H - mid0) / 2, mid0, mid0), all = [...(board?.children ?? [])].filter((c): c is HTMLElement => c.classList.contains("cell"));
    this.x = r.left + r.width / 2; this.y = r.top + r.height / 2;
    this.half = r.width / 2; this.u = clamp(r.width / 420, 0.72, 1.7);
    const n = Math.round(Math.sqrt(all.length)) || 1, w = r.width / n, mid = (n - 1) / 2;
    all.forEach((el, i) => {
      if (el.classList.contains("block")) return;
      const row = Math.floor(i / n), col = i % n, dx = col - mid, dy = row - mid;
      this.cells.push({ el, x: this.x + dx * w, y: this.y + dy * w, w, row, col, dx, dy, d: Math.hypot(dx, dy), i });
    });
  }

  /** the edges of the screen, in halves of the board */
  get left() { return -this.x / this.half; }
  get right() { return (this.W - this.x) / this.half; }
  get top() { return -this.y / this.half; }
  get bottom() { return (this.H - this.y) / this.half; }

  // ---- the clock ----
  at(t: number, run: () => void): this { this.cues.push({ t, run }); return this; }
  every(t0: number, t1: number, step: number, run: (k: number, i: number) => void): this {
    for (let t = t0, i = 0; t < t1 - 1e-6; t += step, i++) this.at(t, () => run((t - t0) / (t1 - t0), i));
    return this;
  }
  draw(t0: number, dur: number, draw: Layer["draw"], back = false): this { this.layers.push({ t0, dur, draw, back }); return this; }
  tick(dt: number): boolean {
    if (!this.end) return false;
    this.t += dt;
    for (let i = this.cues.length - 1; i >= 0; i--) if (this.cues[i]!.t <= this.t) this.cues.splice(i, 1)[0]!.run();
    return this.t < this.end;
  }
  render(c: CanvasRenderingContext2D, back: boolean): void {
    for (const l of this.layers) {
      const t = this.t - l.t0;
      if (l.back !== back || t < 0 || t >= l.dur) continue;
      c.save();
      l.draw(c, t / l.dur, t);
      c.restore();
    }
  }

  // ---- pieces ----
  /** particles from a point */
  burst(o: Burst, at: Pt = [0, 0]): void {
    const z = this.u, by = (r: Range): Range => [r[0] * z, r[1] * z];
    FX.burst({ ...o, ...(this.few < 1 ? { trail: 0 } : {}), n: o.n && o.n < 4 ? o.n : Math.round((o.n ?? 40) * this.few), x: this.x + at[0] * this.half, y: this.y + at[1] * this.half, over: true, size: by(o.size ?? [7, 13]), speed: by(o.speed ?? [240, 620]), gravity: (o.gravity ?? 420) * z, jitter: (o.jitter ?? 0) * this.half, jitterY: (o.jitterY ?? o.jitter ?? 0) * this.half });
  }
  /** falling the whole height of the screen, across all of it (from: which side it comes in by) */
  rain(t0: number, t1: number, per: number, o: Burst, from: "top" | "bottom" | "left" | "right" = "top"): this {
    const wide = Math.min(this.W / 2, this.half * 3.2), tall = this.H, side = from === "left" || from === "right";
    const a = { top: Math.PI / 2, bottom: -Math.PI / 2, left: 0, right: Math.PI }[from];
    return this.every(t0, t1, 0.12, () => FX.burst({
      gravity: 0, drag: 0.05, spread: 0.1, life: [1.9, 2.9], fade: true, depth: true, ...o, n: Math.max(1, Math.round(per * this.few)), angle: o.angle ?? a, over: true,
      x: side ? (from === "left" ? -20 : this.W + 20) : clamp(this.x, wide, this.W - wide), y: side ? this.H / 2 : from === "top" ? -20 : this.H + 20,
      jitter: side ? 10 : wide, jitterY: side ? this.H / 2 : 14, size: (o.size ?? [7, 13]).map(v => v * this.u) as Range,
      speed: (o.speed ?? [0.5, 0.8]).map(v => v * (side ? Math.max(this.W, 700) : tall)) as Range
    }));
  }
  ring(t: number, color: string, size = 1.6, width = 12, dur = 0.8, at: Pt = [0, 0]): this {
    return this.at(t, () => FX.ring({ x: this.x + at[0] * this.half, y: this.y + at[1] * this.half, color, r0: 8, r1: size * this.half, dur, width: width * this.u }));
  }
  /** the page darkens (or takes a colour), so light shows */
  veil(t0: number, dur: number, color: string, peak = 0.6, into = 0.3, out = 0.7): this {
    return this.draw(t0, dur, (c, _k, t) => {
      c.globalAlpha = peak * Math.min(1, t / into, (dur - t) / out);
      c.fillStyle = color;
      c.fillRect(0, 0, this.W, this.H);
    }, true);
  }
  glow(t0: number, dur: number, color: string, size: number, peak = 0.9, at: Pt = [0, 0], back = false): this {
    // (Reduce Flashing: a wide light that comes and goes quickly stays faint)
    if (U.calm() && size >= 1.5 && dur < 1.3) peak *= 0.35;
    return this.draw(t0, dur, (c, k) => {
      const r = size * this.half * (0.7 + 0.3 * EASE.out(k));
      c.globalCompositeOperation = "lighter"; c.globalAlpha = peak * Math.sin(Math.PI * Math.sqrt(k));
      c.drawImage(FX.art.halo(color), this.x + at[0] * this.half - r, this.y + at[1] * this.half - r, r * 2, r * 2);
    }, back);
  }
  /** beams of light turning round a point */
  rays(t0: number, dur: number, color: string, size = 2.6, { n = 16, turn = 0.5, peak = 0.75, at = [0, 0] as Pt, into = 0.35, out = 0.6 } = {}): this {
    return this.draw(t0, dur, (c, k, t) => {
      const e = Math.min(1, t / into), r = size * this.half * EASE.back(Math.max(0.01, e));
      c.globalCompositeOperation = "lighter"; c.globalAlpha = peak * Math.min(e, (dur - t) / out);
      c.translate(this.x + at[0] * this.half, this.y + at[1] * this.half);
      c.rotate(k * turn);
      c.drawImage(raysOf(color, n), -r, -r, r * 2, r * 2);
    }, true);
  }
  /** a large picture that moves through its keys; s is its size in halves of the board */
  hero(name: string, keys: Key[], { back = false, flip = false, shade = 0.3 } = {}): this {
    const t0 = keys[0]!.t, t1 = keys[keys.length - 1]!.t;
    const full: Required<Key>[] = [];
    let was: Required<Key> = { t: 0, x: 0, y: 0, s: 1, r: 0, a: 1, sx: 1, sy: 1, ease: "out" };
    for (const k of keys) full.push(was = { ...was, ease: "out", ...k });
    return this.draw(t0, t1 - t0, (c, _k, t) => {
      const now = t + t0;
      let i = 1;
      while (i < full.length - 1 && full[i]!.t < now) i++;
      const a = full[i - 1]!, b = full[i]!, k = EASE[b.ease](clamp((now - a.t) / (b.t - a.t || 1), 0, 1)), v = (f: "x" | "y" | "s" | "r" | "a" | "sx" | "sy") => lerp(a[f], b[f], k);
      this.stamp(c, name, v("x"), v("y"), v("s"), v("r"), v("a"), v("sx") * (flip ? -1 : 1), v("sy"), shade);
    }, back);
  }
  /** one picture, once */
  stamp(c: CanvasRenderingContext2D, name: string, x: number, y: number, size: number, turn = 0, alpha = 1, sx = 1, sy = 1, shade = 0): void {
    const img = pictures.get(name);
    if (!img || alpha <= 0.01 || size <= 0) return;
    const r = size * this.half, px = this.x + x * this.half, py = this.y + y * this.half;
    if (shade) { c.globalAlpha = alpha * shade; c.drawImage(FX.art.halo("#0a0614"), px - r * 0.8, py - r * 0.62, r * 1.6, r * 1.6); }
    c.save();
    c.globalAlpha = Math.min(1, alpha);
    c.translate(px, py); c.rotate(turn); c.scale(sx, sy);
    c.drawImage(img, -r, -r, r * 2, r * 2);
    c.restore();
  }
  /** things thrown in that land on the board's top edge, bounce, and roll off */
  tumble(t0: number, dur: number, names: string[], n: number, { size = 0.17, from = "top" as "top" | "sides", spread = 1.1, bounce = 0.52, spin = 5, gap = 0.09 } = {}): this {
    const g = 2100 * this.u, h = this.half, floor = this.y - h, count = Math.round(this.lite ? n * 0.6 : n);
    const list = Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1, s = size * rand(0.8, 1.25);
      return from === "top" ? { t: i * gap, name: names[i % names.length]!, s, x: this.x + rand(-spread, spread) * h, y: -60 - rand(0, 80), vx: rand(-90, 90) * this.u, vy: rand(100, 380), r: rand(-0.5, 0.5), vr: rand(-spin, spin), hits: 0 }
        : { t: i * gap, name: names[i % names.length]!, s, x: this.x + side * h * 1.7, y: this.y + h * 0.7, vx: -side * rand(280, 620) * this.u, vy: -rand(1050, 1420) * this.u, r: 0, vr: rand(-spin, spin) * 1.6, hits: 0 };
    });
    let last = 0;
    return this.draw(t0, dur, (c, _k, t) => {
      const dt = clamp(t - last, 0, 0.05); last = t;
      for (const p of list) {
        if (t < p.t) continue;
        const r = p.s * h * 0.8, was = p.y;
        p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        if (p.hits < 4 && p.vy > 0 && was + r <= floor + 2 && p.y + r > floor && Math.abs(p.x - this.x) < h) {
          p.y = floor - r; p.vy *= -bounce * rand(0.85, 1.1); p.vr = p.vr * -0.6 + p.vx * 0.012; p.hits++;
          if (p.hits > 2) p.vx += (p.x < this.x ? -1 : 1) * 190 * this.u;
        }
        if (p.y < this.H + 80) this.stamp(c, p.name, (p.x - this.x) / h, (p.y - this.y) / h, p.s, p.r, Math.min(1, (dur - t) / 0.4), 1, 1, 0);
      }
    });
  }
  /** pictures circling the board: flat < 1 tips the circle away, and those behind are smaller */
  orbit(t0: number, dur: number, names: string[], n: number, { r0 = 0.2, r1 = 1.35, turns = 1, size = 0.2, flat = 1, fling = 0, face = false } = {}): this {
    return this.draw(t0, dur, (c, k) => {
      const go = clamp(k / 0.3, 0, 1), out = clamp((k - 0.72) / 0.28, 0, 1), r = lerp(r0, r1, EASE.back(go || 0.001)) + EASE.in(out) * fling;
      const list = Array.from({ length: n }, (_, i) => { const a = (i / n + EASE.both(k) * turns) * TAU; return { i, a, z: Math.sin(a) }; });
      if (flat < 1) list.sort((p, q) => p.z - q.z);
      for (const p of list) {
        const deep = flat < 1 ? 1 + p.z * 0.35 : 1;
        this.stamp(c, names[p.i % names.length]!, Math.cos(p.a) * r, p.z * r * flat, size * deep * go, face ? p.a + Math.PI / 2 : Math.sin(p.a * 2) * 0.2, (1 - out) * (flat < 1 ? 0.75 + p.z * 0.25 : 1));
      }
    });
  }
  /** something burning that flies from one point to another, with a long tail */
  comet(t0: number, dur: number, from: Pt, to: Pt, color: string, { size = 0.09, tail = 1, sparks = true, hit = null as (() => void) | null } = {}): this {
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
    if (sparks) this.every(t0, t0 + dur, 0.045 / this.few, k => { const e = k * k * 0.4 + k * 0.6; this.burst({ shape: "spark", colors: [color, "#ffffff"], n: 3, glow: true, size: [1.5, 3.4], speed: [30, 150], gravity: 80, life: [0.35, 0.8] }, [lerp(from[0], to[0], e), lerp(from[1], to[1], e)]); });
    if (hit) this.at(t0 + dur, hit);
    return this.draw(t0, dur, (c, k) => {
      const e = k * k * 0.4 + k * 0.6, x = this.x + lerp(from[0], to[0], e) * this.half, y = this.y + lerp(from[1], to[1], e) * this.half, r = size * this.half, len = tail * this.half * Math.min(1, k * 4);
      c.globalCompositeOperation = "lighter";
      c.translate(x, y); c.rotate(a);
      for (const [w, l, tone, alpha] of [[2.6, 1, color, 0.5], [1.3, 0.75, color, 0.9], [0.5, 0.5, "#ffffff", 0.9]] as [number, number, string, number][]) {
        c.globalAlpha = alpha; c.fillStyle = tone;
        c.beginPath(); c.moveTo(-len * l, 0); c.quadraticCurveTo(-len * l * 0.3, -r * w * 0.55, 0, -r * w * 0.5); c.arc(0, 0, r * w * 0.5, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(-len * l * 0.3, r * w * 0.55, -len * l, 0); c.fill();
      }
      c.globalAlpha = 1;
      c.drawImage(FX.art.halo(color), -r * 4, -r * 4, r * 8, r * 8);
      c.drawImage(FX.art.halo("#ffffff"), -r * 1.5, -r * 1.5, r * 3, r * 3);
    });
  }
  /** lightning between two points */
  bolt(t: number, from: Pt, to: Pt, color: string, width = 5): this {
    const line = (a: Pt, b: Pt, n: number, off: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = i && i < n ? rand(-off, off) : 0; return [lerp(a[0], b[0], k) + w, lerp(a[1], b[1], k) + w * 0.3]; });
    const main = line(from, to, 11, 0.13), forks = [3, 5, 8].map(i => { const p = main[i]!; return line(p, [p[0] + rand(-0.8, 0.8), p[1] + rand(0.3, 0.7)], 5, 0.07); });
    const path = (c: CanvasRenderingContext2D, pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(this.x + p[0] * this.half, this.y + p[1] * this.half) : c.moveTo(this.x + p[0] * this.half, this.y + p[1] * this.half))); c.stroke(); };
    const flicker = !U.calm();
    return this.draw(t, 0.55, (c, k) => {
      const a = (flicker && k > 0.22 && k < 0.34 ? 0.25 : 1) * (1 - k) ** 0.7;
      c.globalCompositeOperation = "lighter"; c.lineCap = c.lineJoin = "round";
      for (const [w, tone, o] of [[5, color, 0.16], [2.2, color, 0.5], [0.8, "#ffffff", 1]] as [number, string, number][]) {
        c.strokeStyle = tone; c.globalAlpha = o * a; c.lineWidth = width * w * this.u; path(c, main);
        c.lineWidth *= 0.5; for (const f of forks) path(c, f);
      }
    });
  }
  /** the solved squares take a colour, each at its own moment: when(cell) in seconds */
  light(t0: number, when: (c: Cell) => number, color: (c: Cell) => string, { hold = 0.45, peak = 0.7, grow = 0.12 } = {}): this {
    const list = this.cells.map(c => ({ c, t: when(c), color: color(c) })), dur = Math.max(...list.map(l => l.t), 0) + hold;
    return this.draw(t0, dur, (c, _k, t) => {
      for (const l of list) {
        const k = (t - l.t) / hold;
        if (k <= 0 || k >= 1) continue;
        const a = Math.sin(Math.PI * Math.sqrt(k)), w = l.c.w * (1 + grow * a), g = w * 2;
        if (this.few === 1) { c.globalCompositeOperation = "lighter"; c.globalAlpha = a * peak * 0.7; c.drawImage(FX.art.halo(l.color), l.c.x - g / 2, l.c.y - g / 2, g, g); }
        c.globalCompositeOperation = "source-over"; c.globalAlpha = a * peak; c.fillStyle = l.color;
        c.beginPath(); c.roundRect(l.c.x - w / 2, l.c.y - w / 2, w, w, w * 0.12); c.fill();
      }
    });
  }
  /** the solved squares jump, each at its own moment */
  hop(t0: number, when: (c: Cell) => number, { up = 0.45, scale = 1.12, turn = 0, ms = 520 } = {}): this {
    return this.at(t0, () => {
      if (this.few < 1) return this.knock([0, -up * 26], 1 + (scale - 1) * 0.35, ms);
      for (const c of this.cells) {
        c.el.animate([{ transform: "none" }, { transform: `translateY(${(-up * c.w).toFixed(1)}px) scale(${scale}) rotate(${turn / 2}deg)`, offset: 0.38 }, { transform: `translateY(${(up * c.w * 0.12).toFixed(1)}px) scale(${1 + (scale - 1) * 0.3}, ${1 - (scale - 1) * 0.5}) rotate(${turn}deg)`, offset: 0.76 }, { transform: turn % 360 ? "none" : `rotate(${turn}deg)` }],
          { duration: ms, delay: when(c) * 1000, easing: "cubic-bezier(.35, 0, .3, 1)" });
      }
    });
  }
  /** a knock from the middle outward */
  thump(t: number, power = 1): this { return this.few < 1 ? this : this.hop(t, c => c.d * 0.05, { up: 0.16 * power, scale: 1 + 0.16 * power, ms: 460 }); }
  /** on a small screen the board moves as one: a phone can't move every square, or the whole page, and draw the rest in time */
  private knock([x, y]: Pt, scale: number, ms: number): void {
    if (!this.board || this.t < this.still) return;
    this.still = this.t + ms / 1000;
    this.board.animate([{ transform: "none" }, { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`, offset: 0.35 }, { transform: `translate(${(-x * 0.4).toFixed(1)}px, ${(-y * 0.15).toFixed(1)}px)`, offset: 0.7 }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.35, 0, .3, 1)" });
  }
  shake(t: number, power: number): this { return this.at(t, () => (this.few < 1 ? this.knock([rand(-power, power) * 0.6, power * 0.6], 1, 300) : FX.shake(power, 420))); }
  flash(t: number, color: string, peak = 0.7, ms = 420): this { return this.at(t, () => FX.flash(color, ms, peak)); }
}

let playing: Stage | null = null;
// leaving the page or opening another puzzle ends it
let listening = false;
function listen(): void {
  if (listening) return;
  listening = true;
  addEventListener("hashchange", () => winStage.stop());
  Bus.on("puzzle", () => winStage.stop());
}
export const winStage = {
  play(item: { name: string }, board?: Element): boolean {
    const scene = SCENES[item.name];
    if (!scene || U.motion() === "still") return false;
    scene.needs?.forEach(load);
    winStage.stop();                                  // (one at a time)
    listen();
    const s = new Stage(board);
    s.end = scene.play(s);
    playing = s;
    // (two layers: what's behind stays put with the screen, the rest follows the board)
    FX.add({ fixed: true, show: true, update: (dt: number) => s.tick(dt) || ((playing = playing === s ? null : playing), false), draw: (c: CanvasRenderingContext2D) => s.render(c, true) });
    FX.add({ show: true, update: () => s.t < s.end, draw: (c: CanvasRenderingContext2D) => s.render(c, false) });
    return true;
  },
  warm(item: { name: string } | null | undefined): void { if (item) SCENES[item.name]?.needs?.forEach(load); },
  left: (): number => (playing ? Math.max(0, playing.end - playing.t) * 1000 : 0),
  stop(): void { if (playing) playing.end = 0; playing = null; }
};
