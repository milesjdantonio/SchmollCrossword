// What one particle of the game's effects looks like, as a list of textured rectangles. The shapes follow
// drawParticle in web/js/fx.js; the motion stays there. No PixiJS here, so it can be tested.

/** The fields of a live particle (made by FX.burst in web/js/fx.js) that drawing needs. */
export interface Particle {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; delay: number;
  size: number; rot: number; flip: number; seed: number;
  alpha: number; fade: boolean; shrink: boolean; glow: boolean;
  shape: string; text: string;
  color: string; back: string; light: string; hot: string;
  tr: number[] | null;
}

/** The picture a rectangle shows. Coloured ones are painted once per colour; plain ones are white and tinted. */
export type Picture =
  | { plain: "square" | "dot" | "ring" | "streak" | "flare" }
  | { art: "halo" | "ball" | "star" | "flake" | "acorn" | "text" | "petal" | "leaf" | "bubble"; color: string; extra?: string; glow?: boolean };

export interface Quad {
  picture: Picture;
  /** Centre. */
  x: number; y: number;
  w: number; h: number;
  rot: number;
  alpha: number;
  /** For plain pictures. */
  tint?: string;
  /** Added to what's beneath ("lighter"), instead of painted over it. */
  add: boolean;
}

export type Emit = (quad: Quad) => void;

const SQUARE: Picture = { plain: "square" };
const DOT: Picture = { plain: "dot" };

const easeOutBack = (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;

export function compose(p: Particle, emit: Emit): void {
  if (p.delay > 0) return;
  const k = p.age / p.life;
  const a = (p.fade ? Math.min(1, (1 - k) * 2.2) : 1) * p.alpha;
  // it pops into being: a quick grow with a little overshoot
  const grow = Math.min(1, p.age / 0.12), pin = grow < 1 ? Math.max(0, easeOutBack(grow)) : 1;
  const s = p.size * (p.shrink ? 1 - k * 0.7 : 1) * pin;
  if (s <= 0.05 || a <= 0.005) return;

  const quad = (picture: Picture, x: number, y: number, w: number, h: number, rot = 0, alpha = a, tint?: string, add = p.glow) =>
    emit({ picture, x, y, w, h, rot, alpha, tint, add });
  const halo = (r: number, alpha: number) => {
    if (alpha > 0.01 && r >= 1) quad({ art: "halo", color: p.color }, p.x, p.y, r * 2, r * 2, 0, Math.min(1, alpha), undefined, true);
  };
  const flare = (len: number, alpha: number) => {
    if (alpha > 0.02) quad({ plain: "flare" }, p.x, p.y, len * 2, len * 1.6, 0, Math.min(1, alpha), "#ffffff", true);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, width: number, alpha: number) =>
    quad(SQUARE, (x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1) + width * 0.5, width, Math.atan2(y2 - y1, x2 - x1), alpha, p.color);

  // the trail: thin from the oldest point, thicker over the newest half
  const t = p.tr;
  if (t && t.length > 4) {
    const n = t.length / 2, mid = Math.floor(n / 2);
    for (let i = 1; i < n; i++) {
      const newest = i > mid;
      line(t[i * 2 - 2]!, t[i * 2 - 1]!, t[i * 2]!, t[i * 2 + 1]!, newest ? Math.max(0.8, s * 0.8) : Math.max(0.6, s * 0.45), a * (newest ? 0.53 : 0.22));
    }
  }
  if (p.glow && p.shape !== "spark" && p.shape !== "star") halo(s * 3.2, a * 0.5);

  switch (p.shape) {
    case "rect": {
      const f = Math.cos(p.flip), c = Math.cos(p.rot), sn = Math.sin(p.rot);
      const h = s * 0.6 * Math.abs(f);
      quad(SQUARE, p.x, p.y, s, h, p.rot, a, f >= 0 ? p.color : p.back);
      // light along one edge of the front, shade along the back's
      const band = (offset: number, alpha: number, tint: string) =>
        quad(SQUARE, p.x - sn * offset * f, p.y + c * offset * f, s, s * 0.13 * Math.abs(f), p.rot, alpha, tint);
      if (f > 0.4) band(-s * 0.235, a * 0.4, "#ffffff");
      else if (f < -0.4) band(s * 0.235, a * 0.12, "#000000");
      break;
    }
    case "pixel": {
      const x = Math.round(p.x - s / 2), y = Math.round(p.y - s / 2), q = Math.max(1, Math.round(s / 4));
      const box = (left: number, top: number, w: number, h: number, tint: string) => quad(SQUARE, left + w / 2, top + h / 2, w, h, 0, a, tint);
      if (p.glow) halo(s * 2.4, a * 0.45);
      box(x, y, s, s, p.color);
      box(x, y, s, q, p.light); box(x, y, q, s, p.light);
      box(x, y + s - q, s, q, p.back); box(x + s - q, y, q, s, p.back);
      break;
    }
    case "star": {
      const tw = 1 + Math.sin(p.age * 13 + p.seed * 3) * 0.16, r = s * tw;
      quad({ art: "star", color: p.color, extra: p.light, glow: p.glow }, p.x, p.y, r * 4, r * 4, p.rot);
      if (tw > 1.1) flare(r * 2.1, (a * (tw - 1.1)) / 0.06);
      break;
    }
    case "spark": {
      const len = Math.min(46, Math.hypot(p.vx, p.vy) * 0.06 + 3), angle = Math.atan2(p.vy, p.vx);
      quad({ plain: "streak" }, p.x - (Math.cos(angle) * len) / 2, p.y - (Math.sin(angle) * len) / 2, len, s, angle, a, p.color);
      quad(DOT, p.x, p.y, s * 1.1, s * 1.1, 0, a, p.hot);
      halo(s * 3, a * 0.5);
      break;
    }
    case "petal": {
      const sy = Math.abs(Math.cos(p.flip)) * 0.8 + 0.2;
      quad({ art: "petal", color: sy > 0.55 ? p.color : p.back, extra: `${p.light}|${p.back}` }, p.x, p.y, s * 3, s * 3 * sy, p.rot);
      break;
    }
    case "leaf": {
      const turn = Math.cos(p.flip);
      quad({ art: "leaf", color: turn >= 0 ? p.color : p.back, extra: p.light }, p.x, p.y, s * 3, s * 3 * (Math.abs(turn) * 0.85 + 0.15), p.rot);
      break;
    }
    case "flake":
      quad({ art: "flake", color: p.color }, p.x, p.y, s * 4, s * 4, p.rot);
      if (Math.sin(p.age * 6 + p.seed) > 0.88) flare(s * 1.5, a * 0.8);
      break;
    case "acorn":
      quad({ art: "acorn", color: p.color, extra: p.back }, p.x, p.y, s * 4, s * 4, p.rot);
      break;
    case "bubble": {
      const wobble = 1 + Math.sin(p.age * 9 + p.seed) * 0.06;
      quad({ art: "bubble", color: p.color }, p.x, p.y, s * wobble * 2.2, (s / wobble) * 2.2);
      break;
    }
    case "pop": {
      const r = s * (1 + k * 2.4);
      quad({ plain: "ring" }, p.x, p.y, r * 2, r * 2, 0, a * (1 - k), p.color);
      break;
    }
    case "text": {
      const w = (s * 80) / 56;
      quad({ art: "text", color: p.color, extra: p.text }, p.x, p.y, w, w, p.rot);
      break;
    }
    default: // circle
      if (p.glow) quad(DOT, p.x, p.y, s * 1.6, s * 1.6, 0, a, p.hot);
      else if (s < 2.5) quad(DOT, p.x, p.y, s * 2, s * 2, 0, a, p.color);
      else quad({ art: "ball", color: p.color }, p.x, p.y, s * 2, s * 2);
  }
}
