// Flat 2D matrices [a, b, c, d, e, f], as SVG writes them.
export type M = readonly [number, number, number, number, number, number];
export const ONE: M = [1, 0, 0, 1, 0, 0];

export const mul = (p: M, q: M): M => [
  p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5],
];

export function invert(m: M): M | null {
  const det = m[0] * m[3] - m[1] * m[2];
  if (Math.abs(det) < 1e-9) return null;
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}

/** How much larger a matrix draws things, at the most. */
export const scaleOf = (m: M): number => Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3]));

const RAD = Math.PI / 180;
const turn = (deg: number): M => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [c, s, -s, c, 0, 0]; };

/** An SVG transform attribute, or the few CSS functions the scenes use (translateY(3px), rotate(4deg), scaleY(.5)). */
export function parse(text: string): M {
  let m = ONE;
  const part = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  for (let hit = part.exec(text); hit; hit = part.exec(text)) {
    const v = hit[2]!.trim().split(/[\s,]+/).map(parseFloat), x = v[0] ?? 0, y = v[1];
    let step: M;
    switch (hit[1]) {
      case "translate": step = [1, 0, 0, 1, x, y ?? 0]; break;
      case "translateX": step = [1, 0, 0, 1, x, 0]; break;
      case "translateY": step = [1, 0, 0, 1, 0, x]; break;
      case "scale": step = [x, 0, 0, y ?? x, 0, 0]; break;
      case "scaleX": step = [x, 0, 0, 1, 0, 0]; break;
      case "scaleY": step = [1, 0, 0, x, 0, 0]; break;
      case "rotate": step = v.length === 3 ? mul(mul([1, 0, 0, 1, y!, v[2]!], turn(x)), [1, 0, 0, 1, -y!, -v[2]!]) : turn(x); break;
      case "skewX": step = [1, 0, Math.tan(x * RAD), 1, 0, 0]; break;
      case "skewY": step = [1, Math.tan(x * RAD), 0, 1, 0, 0]; break;
      case "matrix": step = [x, y!, v[2]!, v[3]!, v[4]!, v[5]!]; break;
      default: continue;
    }
    m = m === ONE ? step : mul(m, step);
  }
  return m;
}

export interface Box { x0: number; y0: number; x1: number; y1: number }

export function boxOf(m: M, b: Box): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) {
    const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5];
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  return { x0, y0, x1, y1 };
}
export const join = (a: Box | null, b: Box): Box => (a ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : b);
export function meet(a: Box, b: Box): Box | null {
  const box = { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) };
  return box.x1 > box.x0 && box.y1 > box.y0 ? box : null;
}
