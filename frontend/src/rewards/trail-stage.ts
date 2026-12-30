// The stage a typing trail plays on: everything a scene (trail-scenes.ts) can put round the square just typed in.
//   trailStage.play(item, cell, letter)   plays the trail's scene at a square; false if it has none
//   trailStage.show(item, x, y, size)     plays it at a point, for the Collection's pictures
//   trailStage.warm(item)                 gets its pictures ready before the first letter
// A scene is drawn in squares: 0, 0 is the middle of the square, -0.5 and 0.5 are its edges, y grows downward. It never
// takes long to clear the letter just typed, and stays off the square that's typed in next.
import { drawn, load, picture } from "./pictures";
import { SCENES } from "./trail-scenes";
import type { Burst } from "./win-stage";

export type C = CanvasRenderingContext2D;
export type Pt = [number, number];
type Range = [number, number];
export interface SceneOf { needs?: string[]; play(t: Trail): void }
interface Layer { t0: number; dur: number; draw(c: C, k: number, t: number): void; pass: boolean }

const LINK = 1700;                       // a letter typed this soon after the last (ms), in the next square, carries on from it
let serial = 0;

export class Trail {
  readonly n = serial++;
  readonly lite = U.motion() === "lite";
  readonly calm = U.calm();
  /** fewer pieces on a small screen */
  readonly few = FX.W < 620 ? 0.6 : 1;
  /** which side loose things go to: back along an Across word, either side of a Down one */
  readonly back: number;
  /** where the thing that travels from square to square is now */
  at: Pt | null = null;
  private readonly layers: Layer[] = [];
  private readonly cues: { t: number; run: () => void }[] = [];
  t = 0; end = 0; rate = 1; readonly born = performance.now();

  /** x, y and s: the square's middle and width on the page; from: where the last square is (or what travels), in squares */
  constructor(readonly x: number, readonly y: number, readonly s: number, readonly letter: string, readonly down: boolean, readonly from: Pt | null, readonly cell?: HTMLElement) {
    this.back = down ? (this.n % 2 ? 1 : -1) : -1;
  }

  // ---- the clock ----
  cue(t: number, run: () => void): this { this.cues.push({ t, run }); return this; }
  every(t0: number, t1: number, step: number, run: (k: number, i: number) => void): this {
    for (let t = t0, i = 0; t < t1 - 1e-6; t += step, i++) this.cue(t, () => run((t - t0) / (t1 - t0), i));
    return this;
  }
  /** something drawn from t0 for dur seconds; pass: it moves on to the next square when that's typed in */
  put(t0: number, dur: number, draw: Layer["draw"], pass = false): this {
    this.layers.push({ t0, dur, draw, pass });
    this.end = Math.max(this.end, t0 + dur);
    return this;
  }
  tick(dt: number): boolean {
    this.t += dt * this.rate;
    for (let i = this.cues.length - 1; i >= 0; i--) if (this.cues[i]!.t <= this.t) this.cues.splice(i, 1)[0]!.run();
    return this.t < this.end;
  }
  render(c: C): void {
    c.translate(this.x, this.y); c.scale(this.s, this.s);
    c.lineJoin = c.lineCap = "round";
    for (const l of this.layers) {
      const t = this.t - l.t0;
      if (t < 0 || t >= l.dur) continue;
      c.save();
      l.draw(c, t / l.dur, t);
      c.restore();
    }
  }
  /** the next square has it now */
  handOver(): void { for (let i = this.layers.length - 1; i >= 0; i--) if (this.layers[i]!.pass) this.layers.splice(i, 1); }

  /** the squares round this one jump out of the way (by, in squares), or all of them hop up */
  shove(by: number, hop: number, wait = 0): void {
    const board = this.cell?.parentElement;
    if (!board || !this.cell?.animate) return;
    const all = [...board.children] as HTMLElement[], n = Math.round(Math.sqrt(all.length)), i = all.indexOf(this.cell);
    if (n * n !== all.length || i < 0) return;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const col = i % n + dx, other = all[i + dy * n + dx], d = Math.hypot(dx, dy);
      if (!d || col < 0 || col >= n || !other?.classList.contains("cell")) continue;
      other.animate([{ transform: "none" }, { transform: `translate(${(dx / d * by * this.s).toFixed(1)}px, ${((dy / d * by - hop) * this.s).toFixed(1)}px) scale(${by ? 0.93 : 1})`, offset: 0.35 }, { transform: `translate(${(-dx / d * by * 0.2 * this.s).toFixed(1)}px, 0)`, offset: 0.7 }, { transform: "none" }], { duration: 380, delay: wait + d * 35, easing: "ease-out" });
    }
  }

  // ---- pieces ----
  /** one of the game's pictures, `size` squares wide */
  pic(c: C, name: string, x: number, y: number, size: number, turn = 0, alpha = 1, sx = 1, sy = 1): void {
    const img = picture(name, true);
    if (!img || alpha <= 0.01 || size <= 0) return;
    c.save();
    c.globalAlpha = Math.min(1, alpha);
    c.translate(x, y); c.rotate(turn); c.scale(sx, sy);
    c.drawImage(img, -size / 2, -size / 2, size, size);
    c.restore();
  }
  /** soft colour behind something: it shows on a white board as well as a dark one */
  glow(c: C, color: string, x: number, y: number, r: number, alpha = 0.6): void {
    if (alpha <= 0.01 || r <= 0) return;
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(FX.art.halo(color), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }
  /** a puff of smoke, dust or snow, shaded underneath */
  puff(c: C, color: string, shade: string, x: number, y: number, r: number, alpha = 1, turn = 0): void {
    if (alpha <= 0.01 || r <= 0) return;
    const img = drawn(`puff${color}${shade}`, 96, (p, z) => {
      p.translate(z / 2, z / 2); p.scale(z / 2, z / 2);
      const balls: [number, number, number][] = [[-0.42, 0.16, 0.4], [0.4, 0.2, 0.38], [-0.12, -0.3, 0.48], [0.3, -0.2, 0.42], [0, 0.26, 0.46]];
      const all = (dx: number, dy: number, grow: number) => { p.beginPath(); for (const [x0, y0, r0] of balls) { p.moveTo(x0 + dx + r0 + grow, y0 + dy); p.arc(x0 + dx, y0 + dy, r0 + grow, 0, 7); } p.fill(); };
      p.fillStyle = shade; all(0, 0.02, 0.06);
      p.fillStyle = color; all(-0.02, -0.06, -0.02);
      p.fillStyle = "rgba(255,255,255,.4)"; p.beginPath(); p.arc(-0.24, -0.44, 0.2, 0, 7); p.fill();
    });
    c.save();
    c.globalAlpha = Math.min(1, alpha);
    c.translate(x, y); if (turn) c.rotate(turn);
    c.drawImage(img, -r, -r, r * 2, r * 2);
    c.restore();
  }
  /** loose particles: sizes and speeds in squares */
  bits(o: Burst, at: Pt = [0, 0]): void {
    const by = (r: Range | undefined, d: Range): Range => { const v = r ?? d; return [v[0] * this.s, v[1] * this.s]; };
    FX.burst({ ...o, n: Math.max(1, Math.round((o.n ?? 6) * this.few)), trail: o.trail ?? 0, over: true, x: this.x + at[0] * this.s, y: this.y + at[1] * this.s,
      size: by(o.size, [0.05, 0.09]), speed: by(o.speed, [1, 3]), gravity: (o.gravity ?? 6) * this.s, jitter: (o.jitter ?? 0) * this.s, jitterY: (o.jitterY ?? 0) * this.s, life: o.life ?? [0.35, 0.65], wobble: (o.wobble ?? 0) * this.s } as never);
  }
}

// ---- playing them ----
let alive: Trail[] = [];
let last: { trail: Trail; cell: HTMLElement; board: Element | null; when: number } | null = null;

function start(item: { name: string }, t: Trail): boolean {
  const scene = SCENES[item.name];
  if (!scene) return false;
  scene.needs?.forEach(n => load(n, true));
  scene.play(t);
  const now = performance.now();
  alive = alive.filter(a => a.t < a.end && now - a.born < 4000);
  const most = t.few < 1 ? 3 : 5;
  for (const old of alive.slice(0, Math.max(0, alive.length - most + 1))) old.rate = 4;      // (too many at once: the oldest hurry off)
  alive.push(t);
  FX.add({ update: (dt: number) => t.tick(dt), draw: (c: C) => t.render(c) });
  return true;
}

export const trailStage = {
  play(item: { name: string }, cell: HTMLElement, letter = "A"): boolean {
    if (!SCENES[item.name]) return false;
    if (U.motion() === "still") return true;
    const r = cell.getBoundingClientRect();
    if (!r.width) return true;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, now = performance.now(), board = cell.parentElement;
    let from: Pt | null = null;
    const was = last && last.board === board && now - last.when < LINK && last.cell !== cell ? last.trail : null;
    if (was) {
      const dx = (was.x - x) / r.width, dy = (was.y - y) / r.width;
      if (Math.abs(dx) + Math.abs(dy) < 1.3) {
        from = was.at ? [dx + was.at[0], dy + was.at[1]] : [dx, dy];
        was.handOver();
      }
    }
    const near = (e: Element | null) => !!e?.classList.contains("in-word");
    const down = from && was ? Math.abs(was.y - y) > Math.abs(was.x - x) : !near(cell.previousElementSibling) && !near(cell.nextElementSibling);
    const t = new Trail(x, y, r.width, letter || "A", down, from, cell);
    last = { trail: t, cell, board, when: now };
    return start(item, t);
  },
  show(item: { name: string }, x: number, y: number, size: number): boolean {
    if (!SCENES[item.name]) return false;
    if (U.motion() === "still") return true;
    for (const old of alive) old.rate = 8;      // (the last picture played makes way)
    return start(item, new Trail(x, y, size, "A", false, null));
  },
  warm(item: { name: string } | null | undefined): void { if (item) SCENES[item.name]?.needs?.forEach(n => load(n, true)); },
  names: (): string[] => Object.keys(SCENES)
};
