// The ways typing trails go. A route is drawn once, for one letter (or two or three), as a few points round it; it then
// repeats along the word. A letter's middle is 0, 0, the gaps beside it are at -0.5 and 0.5, and the row above starts at
// about -0.67. Letters take up about 0.27 each side and 0.33 up and down, so routes keep to the gaps and the edges.
import type { Pt, Strand } from "./trail-stage";

export interface Route { (u: number): Pt; /** how far apart its points must be to look smooth, in squares along the word */ step: number }

/** through points, the last leading on to the first one `every` squares further on; sharp: straight from each to the next.
 *  open: every repeat is a stroke of its own (draw those with cells) */
export function route(pts: Pt[], o: { every?: number; sharp?: boolean; open?: boolean } = {}): Route {
  const every = o.every ?? 1, n = pts.length, dense: Pt[] = [];
  const at = (i: number): Pt => o.open ? pts[Math.min(n - 1, Math.max(0, i))]! : [pts[((i % n) + n) % n]![0] + Math.floor(i / n) * every, pts[((i % n) + n) % n]![1]];
  const parts = o.open ? n - 1 : n, fine = o.sharp ? 1 : 14;
  for (let i = 0; i < parts; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < fine; j++) {
      const k = j / fine, on = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3);
      dense.push([on(0), on(1)]);
    }
  }
  dense.push(at(parts));
  // as far along it as along the word: the same length of it for every bit of u
  const far = [0]; for (let i = 1; i < dense.length; i++) far.push(far[i - 1]! + Math.hypot(dense[i]![0] - dense[i - 1]![0], dense[i]![1] - dense[i - 1]![1]));
  const long = far[far.length - 1]!, N = Math.ceil(long * 40), table: Pt[] = [];
  for (let i = 0, j = 0; i <= N; i++) { const want = long * i / N; while (j < far.length - 2 && far[j + 1]! < want) j++; const k = (want - far[j]!) / (far[j + 1]! - far[j]! || 1), a = dense[j]!, b = dense[j + 1]!; table.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  const lane = (u: number): Pt => {
    const k = (u + 0.5) / every, turn = Math.floor(k), f = (k - turn) * N, i = Math.min(N - 1, Math.floor(f)), a = table[i]!, b = table[i + 1]!, q = f - i;
    return [a[0] + (b[0] - a[0]) * q + turn * every, a[1] + (b[1] - a[1]) * q];
  };
  return Object.assign(lane, { step: Math.min(0.07, (o.sharp ? 0.05 : 0.06) * every / long) });
}
/** a route that sways: moved by what `by` says, wherever it is */
export const sway = (lane: Route, by: (u: number) => Pt): Route => Object.assign((u: number): Pt => { const p = lane(u), d = by(u); return [p[0] + d[0], p[1] + d[1]]; }, { step: lane.step });
/** an open route's strokes, as far as each has got */
export function cells(s: Strand, lane: Route, draw: (pts: Pt[], i: number) => void): void {
  for (let i = Math.max(0, Math.floor(s.tail + 0.5)); i - 0.5 < s.head; i++) { const pts = s.path(lane, i - 0.5, i + 0.499); if (pts.length > 1) draw(pts, i); }
}
/** how far u is from the nearest gap between two letters */
export const fromGap = (u: number): number => Math.abs(u - 0.5 - Math.round(u - 0.5));
/** a hill, 1 at each gap and next to nothing over the letters */
export const hill = (u: number, wide = 0.16): number => Math.exp(-((fromGap(u) / wide) ** 2));
/** a path in stretches of colour by how long ago each was passed: `ages` are where one colour ends and the next begins */
export function aged(s: Strand, lane: Route, ages: number[], draw: (pts: Pt[], stage: number) => void): void {
  const pts = s.path(lane), n = pts.length, from = Math.max(-0.5, s.tail), stage = (i: number) => { const old = s.age(from + (s.head - from) * i / (n - 1)), k = ages.findIndex(a => old < a); return k < 0 ? ages.length : k; };
  for (let i = 0; i < n - 1;) { const k = stage(i); let j = i + 1; while (j < n - 1 && stage(j) === k) j++; draw(pts.slice(i, j + 1), k); i = j; }
}
