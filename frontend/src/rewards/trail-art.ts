// The things typing trails draw by hand, because they bend, open or flap in a way a picture can't. Each is drawn round
// 0, 0 in squares, outlined like the game's icons so it shows on light and dark boards alike.
import { drawn } from "./pictures";
import type { C, Pt } from "./trail-stage";

export const INK = "#2b2233", TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** how far t is through a to b */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(l: T[], i: number): T => l[((i % l.length) + l.length) % l.length]!;
export const E = {
  in: (k: number) => k * k, out: (k: number) => 1 - (1 - k) ** 3, both: (k: number) => k * k * (3 - 2 * k),
  back: (k: number) => Math.max(0, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2),
  /** falls, then bounces to a stop */
  land: (k: number) => (k < 0.45 ? (k / 0.45) ** 2 : k < 0.78 ? 1 - 0.3 * (1 - ((k - 0.615) / 0.165) ** 2) : 1 - 0.09 * (1 - ((k - 0.89) / 0.11) ** 2))
};
/** in, then out again at the end */
export const show = (k: number, into = 0.15, out = 0.25) => Math.min(1, k / into, (1 - k) / out);
/** a point along a curve */
export const curve = (a: Pt, b: Pt, d: Pt, k: number): Pt => { const q = 1 - k; return [q * q * a[0] + 2 * q * k * b[0] + k * k * d[0], q * q * a[1] + 2 * q * k * b[1] + k * k * d[1]]; };

const paths = new Map<string, Path2D>();
const P = (d: string) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
/** the shape just traced on c: outlined and filled */
export function paint(c: C, color: string, ink = 0.045, line = INK): void {
  if (ink) { c.lineWidth = ink * 2; c.strokeStyle = line; c.stroke(); }
  c.fillStyle = color; c.fill();
}
/** a drawing in a 32 x 32 box, `size` squares wide, in the middle of 0, 0 */
function box(c: C, size: number, draw: () => void): void { c.save(); c.scale(size / 32, size / 32); c.translate(-16, -16); draw(); c.restore(); }
function part(c: C, d: string, color: string, ink = 1.7): void { const p = P(d); if (ink) { c.lineWidth = ink * 2; c.strokeStyle = INK; c.stroke(p); } c.fillStyle = color; c.fill(p); }

/** a line through points, dark underneath */
export function line(c: C, pts: Pt[], color: string, width: number, under: string | null = INK, extra = 0.035): void {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  if (under) { c.strokeStyle = under; c.lineWidth = width + extra * 2; c.stroke(); }
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
/** a line that thins to nothing at its start */
export function taper(c: C, pts: Pt[], color: string, width: number): void {
  if (pts.length < 2) return;
  const L: Pt[] = [], R: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = width / 2 * (i / (pts.length - 1)) ** 0.8;
    L.push([p[0] - dy / m * w, p[1] + dx / m * w]); R.push([p[0] + dy / m * w, p[1] - dx / m * w]);
  });
  c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i]![0], R[i]![1]);
  c.closePath(); c.fillStyle = color; c.fill();
}
export function star4(c: C, x: number, y: number, r: number, turn: number, color: string, edge: string): void {
  if (r <= 0.005) return;
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = turn + i * TAU / 8, q = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); paint(c, color, 0.028, edge);
  c.beginPath(); c.arc(x, y, r * 0.17, 0, 7); c.fillStyle = "#fff"; c.fill();
}
/** one tongue of fire standing on x, y; sway in -1..1 */
export function flame(c: C, x: number, y: number, w: number, h: number, sway: number, tones: [string, string, string] = ["#e2380c", "#ff8a1a", "#ffe05a"]): void {
  if (h <= 0.02) return;
  tones.forEach((tone, i) => {
    const q = [1, 0.68, 0.38][i]!, W = w * q, H = h * q, tip = x + sway * W * 0.7;
    c.beginPath(); c.moveTo(x, y);
    c.bezierCurveTo(x - W * 0.8, y - H * 0.02, x - W * 0.62, y - H * 0.5, tip, y - H);
    c.bezierCurveTo(x + W * 0.3 + sway * W * 0.3, y - H * 0.62, x + W * 0.85, y - H * 0.2, x, y);
    c.fillStyle = tone; c.fill();
  });
}
/** a bird from the side, facing right: flap from -1 (wings down) to 1 (up) */
export function bird(c: C, size: number, flap: number, tone: { body: string; wing: string; shade: string; beak: string; tail?: string[] }): void {
  box(c, size, () => {
    const wing = (far: boolean) => { c.save(); c.translate(15, 15.5); c.scale(1, (far ? 0.82 : 1) * flap || 0.01); c.translate(-15, -15.5);
      part(c, "M19 15.500C17 9 11 2 2.500 1C4 4 4.200 5.500 4 7.500C6 8 6.500 9 6.200 11C8.500 11 9 12.500 9 14.500C12 16.500 16 17 19 15.500Z", far ? tone.shade : tone.wing, 1.5);
      if (!far) part(c, "M16.500 14.300C13.500 10.500 10.500 7.800 6.500 5.800C9.500 9.500 12 12.500 16.500 14.300Z", tone.shade, 0); c.restore(); };
    wing(true);
    if (tone.tail) tone.tail.forEach((f, i) => part(c, ["M10 17.500C5 17 0 13.500 -6 14.500C-3 17.500 2 20 10 19.500Z", "M10 18.500C5 20 0 19 -7 21.500C-3 23.500 4 23 10 20.500Z", "M10 19.500C6 22.500 2 23.500 -3 28C2 28.500 7 25.500 11.500 21Z"][i]!, f, 1.5));
    else part(c, "M10 17C6 16.500 3.500 17.500 0.500 20.500C4 22.500 8 22 11.500 20.500Z", tone.shade, 1.5);
    part(c, "M9 18C12 13 18 12.500 21.500 12.500C22.500 9.500 27.500 9 28.800 12.500C29.500 18 23 23 17 22.500C13 22.200 10 21 9 18Z", tone.body, 1.6);
    part(c, "M28.300 11.200L32.300 13.200L28.300 14.500Z", tone.beak, 1.3);
    c.beginPath(); c.arc(26, 12.400, 0.95, 0, 7); c.fillStyle = INK; c.fill();
    wing(false);
  });
}
export const DOVE = { body: "#ffffff", wing: "#ffffff", shade: "#c4d4ea", beak: "#f2a03a" };
export const PHOENIX = { body: "#ff7a1a", wing: "#ff5a12", shade: "#ffc23a", beak: "#ffd84a", tail: ["#ffb81a", "#f0400e", "#ffd84a"] };

/** a skull whose jaw opens (0 shut, 1 wide) */
export function skull(c: C, size: number, jaw: number): void {
  box(c, size, () => {
    c.save(); c.translate(0, jaw * 5);
    part(c, "M9.500 21.500H22.500V25C22.500 28 20.500 29.500 16 29.500C11.500 29.500 9.500 28 9.500 25Z", "#e2dccb"); part(c, "M12.200 22H13.300V25H12.200ZM15.500 22H16.600V25.300H15.500ZM18.800 22H19.900V25H18.800Z", INK, 0);
    c.restore();
    part(c, "M16 2.500C24.500 2.500 28.500 8 28.500 14C28.500 18.500 26 20.500 23.500 21.500V24H8.500V21.500C6 20.500 3.500 18.500 3.500 14C3.500 8 7.500 2.500 16 2.500Z", "#fbf7ea");
    part(c, "M23 21.500C26 20.500 28.500 18.500 28.500 14C28.500 9 25.500 5 21 3.300C25 8 25.500 16 19 20.500V24H23Z", "#d8d0ba", 0);
    part(c, "M10.500 11C13.500 10.500 15 12.500 14.600 15.200C14.200 17.500 12 18.200 9.800 17.500C7.300 16.700 7.200 11.600 10.500 11ZM21.500 11C24.800 11.600 24.700 16.700 22.200 17.500C20 18.200 17.800 17.500 17.400 15.200C17 12.500 18.500 10.500 21.500 11Z", INK, 0);
    part(c, "M16 17.300L17.700 20.600H14.300Z", INK, 0); part(c, "M11.500 21.500H12.500V24H11.500ZM15.500 21.500H16.500V24H15.500ZM19.500 21.500H20.500V24H19.500Z", "#a89f88", 0);
    c.fillStyle = "#ff5a4a"; c.beginPath(); c.arc(11.300, 14.500, 1.3, 0, 7); c.arc(20.700, 14.500, 1.3, 0, 7); c.fill();
  });
}
/** a coil from y0 up to y1 */
export function spring(c: C, x: number, y0: number, y1: number, w: number, turns = 5): void {
  line(c, Array.from({ length: turns * 6 + 1 }, (_, i) => { const k = i / (turns * 6); return [x + Math.sin(k * turns * TAU) * w / 2, lerp(y0, y1, k)] as Pt; }), "#c8ccd8", 0.045);
}
/** the letter just typed, as a picture: solid, outlined */
export const letterOf = (letter: string, color: string, edge = INK) => drawn(`letter${letter}${color}${edge}`, 128, (p, z) => {
  p.font = `800 ${z * 0.72}px ${getComputedStyle(document.body).fontFamily || "sans-serif"}`;
  p.textAlign = "center"; p.textBaseline = "middle"; p.lineJoin = "round";
  p.lineWidth = z * 0.075; p.strokeStyle = edge; p.strokeText(letter, z / 2, z * 0.53);
  p.fillStyle = color; p.fillText(letter, z / 2, z * 0.53);
});
/** a splash: k from 0 (hit) to 1 (gone) */
export function crown(c: C, x: number, y: number, size: number, k: number, color: string, edge: string): void {
  const h = Math.sin(Math.PI * Math.sqrt(k)) * size, w = size * (0.35 + k * 0.7);
  if (h < 0.01) return;
  for (const [u, tall] of [[-1, 0.8], [0.02, 0.6], [1, 0.9]] as const) {
    const tx = x + u * w, ty = y - h * tall, q = size * 0.16 * (1 - k * 0.5);
    c.beginPath(); c.moveTo(x + u * w * 0.35 - q, y); c.quadraticCurveTo(x + u * w * 0.5 - q * 0.5, y - h * tall * 0.5, tx, ty); c.quadraticCurveTo(x + u * w * 0.5 + q, y - h * tall * 0.35, x + u * w * 0.35 + q, y); c.closePath(); paint(c, color, 0.018, edge);
    c.beginPath(); c.arc(tx + u * size * 0.1, ty - size * 0.14 - h * 0.16, size * 0.115 * (1 - k * 0.5), 0, 7); paint(c, color, 0.018, edge);
  }
  c.beginPath(); c.ellipse(x, y, w * 0.6, size * 0.09, 0, 0, TAU); paint(c, color, 0.018, edge);
}
/** round the edge of a square: p from 0 to 1, clockwise from its top left corner */
export function edgeAt(p: number, half = 0.47): Pt {
  const q = (((p % 1) + 1) % 1) * 4, i = Math.floor(q), f = (q - i) * 2 * half;
  return i === 0 ? [-half + f, -half] : i === 1 ? [half, -half + f] : i === 2 ? [half - f, half] : [-half, half - f];
}
/** the stretch of that edge from a to b */
export function edge(a: number, b: number, half = 0.47): Pt[] {
  const pts: Pt[] = [edgeAt(a, half)];
  for (let q = Math.floor(a * 4 + 1e-6) + 1; q < b * 4 - 1e-6; q++) pts.push(edgeAt(q / 4, half));
  pts.push(edgeAt(b, half));
  return pts;
}
/** a crooked line between two points */
export const jag = (a: Pt, b: Pt, n: number, off: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = i && i < n ? rand(-off, off) : 0, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(a[0], b[0], k) - (b[1] - a[1]) / l * w, lerp(a[1], b[1], k) + (b[0] - a[0]) / l * w]; });
/** a petal lying along +x from 0, 0 */
export function petal(c: C, len: number, wide: number, color: string, base: string, ink = "#a83a68"): void {
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.25, -wide * 0.75, len * 0.9, -wide * 0.7, len, -wide * 0.12); c.quadraticCurveTo(len * 0.9, 0, len, wide * 0.12); c.bezierCurveTo(len * 0.9, wide * 0.7, len * 0.25, wide * 0.75, 0, 0); c.closePath(); paint(c, color, 0.018, ink);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.4, -wide * 0.28, len * 0.62, 0); c.quadraticCurveTo(len * 0.4, wide * 0.28, 0, 0); c.fillStyle = base; c.fill();
}
/** a flower opening: k from 0 (shut) to 1 */
export function flower(c: C, r: number, k: number, color: string, base: string, heart: string, n = 5, ink = "#a83a68"): void {
  for (let i = 0; i < n; i++) { const q = E.back(clamp(k * 1.7 - i * 0.12)); if (q <= 0.02) continue; c.save(); c.rotate(-Math.PI / 2 + i * TAU / n + (1 - Math.min(1, q)) * 0.9); petal(c, r * q, r * (n > 6 ? 0.5 : 0.82) * q, color, base, ink); c.restore(); }
  c.beginPath(); c.arc(0, 0, r * 0.27 * Math.min(1, k * 3), 0, 7); paint(c, heart, 0.018, "#8a5a0a");
}
/** a shaded ball */
export function ball(c: C, x: number, y: number, r: number, color: string, shade: string, ink = 0.03): void {
  if (r <= 0.005) return;
  c.beginPath(); c.arc(x, y, r, 0, 7); paint(c, shade, ink);
  c.beginPath(); c.arc(x - r * 0.12, y - r * 0.12, r * 0.84, 0, 7); c.fillStyle = color; c.fill();
  c.beginPath(); c.arc(x - r * 0.36, y - r * 0.4, r * 0.2, 0, 7); c.fillStyle = "rgba(255,255,255,.75)"; c.fill();
}
/** a die's face, squashed as it turns over */
export function die(c: C, size: number, n: number, sx = 1, sy = 1): void {
  c.save(); c.scale(Math.max(0.08, sx), Math.max(0.08, sy)); const h = size / 2;
  c.beginPath(); c.roundRect(-h, -h, size, size, size * 0.2); paint(c, "#fff8ec", 0.035);
  c.beginPath(); c.roundRect(-h, h * 0.62, size, h * 0.38, size * 0.12); c.fillStyle = "#ddcdb4"; c.fill();
  c.fillStyle = n === 1 ? "#e0303a" : INK;
  const o = h * 0.5, dots: Pt[] = [...(n % 2 ? [[0, 0]] : []), ...(n > 1 ? [[-o, -o], [o, o]] : []), ...(n > 3 ? [[o, -o], [-o, o]] : []), ...(n === 6 ? [[-o, 0], [o, 0]] : [])] as Pt[];
  for (const [x, y] of dots) { c.beginPath(); c.arc(x, y - h * 0.06, size * (n === 1 ? 0.13 : 0.085), 0, 7); c.fill(); }
  c.restore();
}
/** a present: its lid lifted by `up` and tipped by `turn` */
export function gift(c: C, size: number, up: number, turn: number, lid = true): void {
  const h = size / 2, box2 = (x: number, y: number, w: number, z: number, color: string, ink = 0.032) => { c.beginPath(); c.roundRect(x, y, w, z, 0.03); if (ink) paint(c, color, ink); else { c.fillStyle = color; c.fill(); } };
  box2(-h * 0.86, -h * 0.25, h * 1.72, h * 1.25, "#e8384a"); box2(-h * 0.86, h * 0.72, h * 1.72, h * 0.28, "#b8202e", 0); box2(-h * 0.2, -h * 0.25, h * 0.4, h * 1.25, "#ffce2e", 0);
  if (!lid) return;
  c.save(); c.translate(0, -h * 0.4 - up); c.rotate(turn);
  c.lineWidth = 0.03; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -h * 0.2); c.bezierCurveTo(s * h * 0.25, -h * 0.85, s * h * 0.9, -h * 0.75, s * h * 0.6, -h * 0.35); c.quadraticCurveTo(s * h * 0.4, -h * 0.16, 0, -h * 0.2); paint(c, "#ffce2e", 0.03); }
  box2(-h, -h * 0.22, h * 2, h * 0.44, "#ff5a68"); box2(-h * 0.22, -h * 0.22, h * 0.44, h * 0.44, "#ffe27a", 0); c.restore();
}
/** a cloud heavy with rain, `size` squares wide */
export function cloud(c: C, size: number, light = "#8a94b4", dark = "#4a5272"): void {
  box(c, size, () => { part(c, "M8.500 24.500C3.500 24.500 1.500 21 1.800 18C2.100 14.800 5 12.800 7.600 13C8 8.500 12 6 16 6.500C19.500 6.900 22 9 22.800 11.800C27 11.300 30.200 14 30.200 18C30.200 22 27.500 24.500 23.500 24.500Z", dark, 1.6); part(c, "M8.500 21.500C5 21.500 3.200 19.800 3.300 17.500C3.500 15.300 6 14.200 8.800 14.800C8.800 10.500 12.500 7.800 16 8.200C19.200 8.600 21.300 10.800 21.700 13.500C25.500 12.500 28.700 14.500 28.700 17.700C28.700 20 26.800 21.500 23.500 21.500C19.500 23 12 23 8.500 21.500Z", light, 0); });
}
/** a leaf growing from x, y */
export function leaf(c: C, x: number, y: number, len: number, turn: number, color: string, vein = "#d8f4a8", wide = 0.42, ink = 0.018): void {
  if (len <= 0.01) return;
  c.save(); c.translate(x, y); c.rotate(turn);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.4, -len * wide * 1.3, len, 0); c.quadraticCurveTo(len * 0.4, len * wide * 1.3, 0, 0); c.closePath(); paint(c, color, ink);
  c.beginPath(); c.moveTo(len * 0.08, 0); c.lineTo(len * 0.72, 0); c.strokeStyle = vein; c.lineWidth = len * 0.07; c.stroke();
  c.restore();
}
/** balls that run into one another as one thing (a bank of cloud, snow, smoke): outlined all round, shaded, then lit from above */
export function bank(c: C, balls: [number, number, number][], shade: string, tone: string, light: string, ink: string | null = INK, edge = 0.028): void {
  if (!balls.length) return;
  const all = (dx: number, dy: number, k: number, more: number, color: string) => { c.beginPath(); for (const [x, y, r] of balls) { const q = r * k + more; if (q <= 0) continue; c.moveTo(x + dx + q, y + dy); c.arc(x + dx, y + dy, q, 0, 7); } c.fillStyle = color; c.fill(); };
  if (ink) all(0, 0, 1, edge, ink);
  all(0, 0, 1, 0, shade); all(-0.008, -0.026, 0.86, 0, tone); all(-0.02, -0.055, 0.46, 0, light);
}
/** stripes across a line, that travel along it: every `gap`, moved on by `shift` */
export function stripes(c: C, pts: Pt[], color: string, width: number, gap: number, shift = 0, slant = 0.5, thick = 0.4): void {
  let far = -(((shift % gap) + gap) % gap); c.beginPath();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!l) continue;
    far += l;
    while (far >= 0) { const k = 1 - far / l, x = a[0] + dx * k, y = a[1] + dy * k, w = width / 2, nx = -dy / l * w, ny = dx / l * w, sx = dx / l * w * slant, sy = dy / l * w * slant; if (k >= 0) { c.moveTo(x + nx + sx, y + ny + sy); c.lineTo(x - nx - sx, y - ny - sy); } far -= gap; }
  }
  c.strokeStyle = color; c.lineWidth = gap * thick; c.lineCap = "butt"; c.stroke(); c.lineCap = "round";
}
/** draws at a point, turned and sized, and puts everything back */
export function put(c: C, p: Pt, turn: number, size: number, draw: () => void): void { if (size <= 0.01) return; c.save(); c.translate(p[0], p[1]); c.rotate(turn); c.scale(size, size); draw(); c.restore(); }
/** round dots, all of one colour in one go: x, y, r, colour */
export function dots(c: C, list: [number, number, number, string][]): void {
  for (const color of new Set(list.map(d => d[3]))) { c.beginPath(); for (const [x, y, r, k] of list) if (k === color && r > 0) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fillStyle = color; c.fill(); }
}
/** a path moved sideways, by its own direction */
export const beside = (pts: Pt[], by: number): Pt[] => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * by, p[1] + (b[0] - a[0]) / l * by]; });
/** a heart, r wide each way */
export function heart(c: C, r: number, color = "#f0304e", shade = "#b01a3a", ink = 0.024): void {
  c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.5, r * 0.1, -r * 1.05, -r * 1.05, 0, -r * 0.35); c.bezierCurveTo(r * 1.05, -r * 1.05, r * 1.5, r * 0.1, 0, r); c.closePath(); paint(c, shade, ink);
  c.beginPath(); c.moveTo(-r * 0.06, r * 0.74); c.bezierCurveTo(-r * 1.25, r * 0.05, -r * 0.92, -r * 0.88, -r * 0.03, -r * 0.24); c.bezierCurveTo(r * 0.76, -r * 0.86, r * 1.05, r * 0.02, -r * 0.06, r * 0.74); c.fillStyle = color; c.fill();
  c.beginPath(); c.arc(-r * 0.42, -r * 0.3, r * 0.17, 0, 7); c.fillStyle = "rgba(255,255,255,.8)"; c.fill();
}
