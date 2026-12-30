// The stage a typing trail plays on. A trail belongs to the word, not to a square: it starts at the first letter typed,
// grows from square to square as the rest follow, and draws back from where it began once the typing stops.
//   trailStage.play(item, cell, letter)   a letter was typed here: the trail grows to it, or a new one starts
//   trailStage.show(item, host, x, y, w)  a short one over three squares, inside a picture in the Collection
//   trailStage.hide()                     takes that one away at once
//   trailStage.warm(item)                 gets its pictures ready before the first letter
//   trailStage.done()                     the trails out now draw back
// It's drawn in squares: u runs along the word (0 is the middle of its first square, 1 the next), v across it (-0.5 is
// the top edge of an Across word, 0.5 its foot; for a Down word they're its right and left side). What stays keeps to the
// lines between the squares, or weaves between the letters, so no letter is covered for longer than a moment.
import { clamp, E } from "./trail-art";
import { drawn, load, picture } from "./pictures";
import { SCENES } from "./trail-scenes";
import type { Burst } from "./win-stage";

export type C = CanvasRenderingContext2D;
export type Pt = [number, number];
type Range = [number, number];
/** where a path is at u: how far across, or a point of its own (for loops) */
export type Lane = number | (((u: number) => number | Pt) & { step?: number });
export interface SceneOf {
  needs?: string[];
  /** how far past the middle of the last square it reaches: 0 for something that comes to rest on it */
  reach?: number;
  /** a Down word gets the whole picture turned a quarter, so what stands in the gaps still reaches across the word */
  lies?: boolean;
  /** sets one up; what it gives back draws it, every frame */
  play(s: Strand): (c: C, now: number) => void;
  /** a square was reached (u: 0, 1, 2...) */
  at?(s: Strand, u: number): void;
}

const BACK = 0.75;                       // how long it takes to draw back
const FINE = 16;                         // when it passed is remembered this many times a square

export class Strand {
  /** where it's got to, and where what's left of it begins */
  head = -0.5; tail = -0.5;
  t = 0;
  letters: string[] = [];
  readonly lite = U.motion() === "lite";
  readonly calm = U.calm();
  /** fewer pieces on a small screen */
  readonly few = FX.W < 620 ? 0.6 : 1;
  /** typing fast: nothing but the trail itself */
  hurry = U.rushing();
  /** 0 until it leaves, 1 when the last of it goes */
  bye = 0;
  last = 0;
  ending = false;
  /** how long it waits for the next letter (seconds) */
  hold = 1.75;
  /** in a small picture: nothing loose flies off it */
  small = false;
  /** which way is up in the drawing: a quarter turn while it's drawn lying down */
  up = 0;
  private quiet = 0;
  private from = 0;
  private readonly passed: number[] = [0];
  private readonly seed = Math.floor(Math.random() * 1000);
  private readonly draw: (c: C, now: number) => void;

  /** x, y and s: the first square's middle and width on the page */
  constructor(readonly scene: SceneOf, readonly x: number, readonly y: number, readonly s: number, letter: string, public down: boolean, public cell?: HTMLElement) {
    this.letters[0] = letter;
    this.draw = scene.play(this);
  }
  /** the next letter, u squares from the first */
  grow(u: number, letter: string, cell?: HTMLElement): void { this.last = u; this.letters[u] = letter; this.cell = cell; this.quiet = 0; }
  /** no more letters are coming */
  end(): void { if (!this.ending) { this.ending = true; this.from = this.t; } }

  tick(dt: number): boolean {
    this.t += dt; this.quiet += dt;
    this.hurry = U.rushing();
    const to = this.last + (this.scene.reach ?? 0.5), was = this.head;
    if (was < to) {
      this.head = Math.min(to, was + dt * Math.max(2.4, (to - was) * 8));
      for (let i = this.passed.length; i <= (this.head + 0.5) * FINE; i++) this.passed[i] = this.t;
      if (this.scene.at) for (let u = Math.max(0, Math.ceil(was)); u <= this.head; u++) if (u > was || !u && was < 0) this.scene.at(this, u);
    }
    if (this.quiet > this.hold) this.end();
    if (!this.ending) return true;
    this.bye = clamp((this.t - this.from) / BACK);
    this.tail = -0.5 + E.both(this.bye) * (this.head + 1.1);
    return this.bye < 1;
  }
  render(c: C): void {
    c.translate(this.x, this.y); c.scale(this.s, this.s);
    c.lineJoin = c.lineCap = "round";
    if (!this.scene.lies || !this.down) { this.draw(c, this.t); return; }
    c.rotate(Math.PI / 2); this.down = false; this.up = -Math.PI / 2;
    try { this.draw(c, this.t); } finally { this.down = true; this.up = 0; }
  }

  // ---- along the word ----
  /** a point beside the word */
  p(u: number, v: number): Pt { return this.down ? [-v, u] : [u, v]; }
  /** the way it goes, as an angle */
  get way(): number { return this.down ? Math.PI / 2 : 0; }
  /** the lane that goes over one letter and under the next */
  weave(u: number, far = 0.47): number { const k = Math.cos(Math.PI * u); return Math.sign(k) * far * (1 - (1 - Math.abs(k)) ** 3); }
  on(lane: Lane, u: number): Pt { const v = typeof lane === "number" ? lane : lane(u); return typeof v === "number" ? this.p(u, v) : this.p(v[0], v[1]); }
  /** the edge that things stand on, or hang from, in a word going this way (as v) */
  get foot(): number { return this.down && !this.scene.lies ? -0.5 : 0.5; }
  /** where something upright stands in the gap at u: at its foot, or beside it for a Down word. It has about 0.9 above it */
  stand(u: number): Pt { return this.scene.lies ? this.p(u, 0.5) : this.down ? [0.5, u + 0.4] : [u, 0.5]; }
  /** where something hangs from in the gap at u, with as much below it */
  hang(u: number): Pt { return this.down ? [0.5, u - 0.42] : [u, -0.5]; }
  /** which way a lane is heading at u */
  turn(lane: Lane, u: number): number { const e = Math.min(0.04, (typeof lane === "number" ? 1 : lane.step ?? 1) * 0.8), a = this.on(lane, u - e), b = this.on(lane, u + e); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  /** a lane, as far as the trail has got */
  path(lane: Lane, a = this.tail, b = this.head, step = (typeof lane === "number" ? 0 : lane.step) || 0.07): Pt[] {
    const from = Math.max(a, this.tail), to = Math.min(b, this.head), out: Pt[] = [];
    if (to - from < 0.01) return out;
    // (its points stay where they are while it grows, the same in every square, or corners and spikes would shimmer)
    const n = 2 * Math.ceil(0.5 / (this.hurry || this.few < 1 ? step * 1.5 : step));
    out.push(this.on(lane, from));
    for (let i = Math.floor((from + 0.5) * n + 0.02) + 1; i / n - 0.5 < to - 0.02 / n; i++) out.push(this.on(lane, i / n - 0.5));
    out.push(this.on(lane, to));
    return out;
  }
  /** how long ago it passed u; below 0: not yet */
  age(u: number): number { const w = this.passed[Math.max(0, Math.round((u + 0.5) * FINE))]; return w === undefined || u > this.head ? -1 : this.t - w; }
  /** how much of what grew at u has gone again */
  gone(u: number): number { return this.ending ? clamp((this.tail - u + 0.1) / 0.5) : 0; }
  /** a number of its own for the i-th piece, the same every frame: 0 to 1 */
  r(i: number, salt = 0): number { const x = Math.sin((i + 1) * 127.1 + salt * 311.7 + this.seed) * 43758.5453; return x - Math.floor(x); }
  /** the pieces along it, one every `gap` squares: size grows from 0 to 1 when it's passed and shrinks as it draws back */
  each(gap: number, draw: (u: number, i: number, size: number, age: number) => void, first = -0.5 + gap / 2, grows = 0.24): void {
    for (let i = 0, u = first; u <= this.head; u = first + ++i * gap) {
      const age = this.age(u), size = E.back(clamp(age / grows)) * (1 - E.in(this.gone(u)));
      if (age >= 0 && size > 0.01) draw(u, i, size, age);
    }
  }
  /** the squares it has reached */
  stops(draw: (u: number, i: number, size: number, age: number) => void, grows = 0.3): void { this.each(1, draw, 0, grows); }

  /** the squares round the newest one jump out of the way (by, in squares), or hop up */
  shove(by: number, hop: number, wait = 0): void {
    const board = this.cell?.parentElement;
    if (this.hurry || !board || !this.cell?.animate) return;
    const all = [...board.children] as HTMLElement[], n = Math.round(Math.sqrt(all.length)), i = all.indexOf(this.cell);
    if (n * n !== all.length || i < 0) return;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const col = i % n + dx, other = all[i + dy * n + dx], d = Math.hypot(dx, dy);
      if (!d || col < 0 || col >= n || !other?.classList.contains("cell")) continue;
      other.animate([{ transform: "none" }, { transform: `translate(${(dx / d * by * this.s).toFixed(1)}px, ${((dy / d * by - hop) * this.s).toFixed(1)}px) scale(${by ? 0.93 : 1})`, offset: 0.35 }, { transform: `translate(${(-dx / d * by * 0.2 * this.s).toFixed(1)}px, 0)`, offset: 0.7 }, { transform: "none" }], { duration: 340, delay: wait + d * 30, easing: "ease-out" });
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
    if (this.hurry || this.small) return;
    const by = (r: Range | undefined, d: Range): Range => { const v = r ?? d; return [v[0] * this.s, v[1] * this.s]; };
    FX.burst({ ...o, ...(o.angle !== undefined && this.scene.lies && this.down ? { angle: o.angle + Math.PI / 2 } : {}), n: Math.max(1, Math.round((o.n ?? 6) * this.few)), trail: o.trail ?? 0, over: true, x: this.x + at[0] * this.s, y: this.y + at[1] * this.s,
      size: by(o.size, [0.05, 0.09]), speed: by(o.speed, [1, 3]), gravity: (o.gravity ?? 6) * this.s, jitter: (o.jitter ?? 0) * this.s, jitterY: (o.jitterY ?? 0) * this.s, life: o.life ?? [0.35, 0.65], wobble: (o.wobble ?? 0) * this.s } as never);
  }
}

// ---- playing them ----
let shown: (() => void) | null = null;          // takes away the one in a picture
let alive: Strand[] = [];
let now: { strand: Strand; name: string; first: HTMLElement; cell: HTMLElement; col: number; row: number } | null = null;

const place = (cell: HTMLElement): [number, number] => [Number(cell.style.getPropertyValue("--c")), Number(cell.style.getPropertyValue("--r"))];
/** no black square between two squares of the same row or column */
function open(a: HTMLElement, steps: number, by: number): boolean {
  const all = a.parentElement!.children, i = [...all].indexOf(a);
  for (let k = 1; k <= steps; k++) { const e = all[i + k * by]; if (!e || !e.classList.contains("cell") || e.classList.contains("block")) return false; }
  return true;
}

function start(strand: Strand): void {
  strand.scene.needs?.forEach(n => load(n, true));
  for (const old of alive) old.end();
  alive.push(strand);
  let looked = 0;
  FX.add({
    update: (dt: number) => {
      // (a board that has left the screen takes its trail with it)
      if (strand.cell && ++looked % 12 === 0 && !strand.cell.getClientRects().length) { alive = alive.filter(s => s !== strand); return false; }
      const more = strand.tick(dt);
      if (!more) alive = alive.filter(s => s !== strand);
      return more;
    },
    draw: (c: C) => strand.render(c)
  });
}

export const trailStage = {
  play(item: { name: string }, cell: HTMLElement, letter = "A"): boolean {
    const scene = SCENES[item.name];
    if (!scene) return false;
    if (U.motion() === "still") return true;
    const [col, row] = place(cell), was = now;
    // the same square again, a letter put right: the trail waits there
    if (was && was.name === item.name && was.cell === cell && !was.strand.ending) { was.strand.grow(was.strand.last, letter, cell); return true; }
    // further along the same row or column, over squares filled in earlier: the same trail goes on
    if (was && was.name === item.name && was.cell !== cell && !was.strand.ending && was.cell.parentElement === cell.parentElement) {
      const dx = col - was.col, dy = row - was.row, across = !dy && dx > 0, down = !dx && dy > 0;
      if (!was.strand.last && (across || down)) was.strand.down = down;                    // (its second letter says which way it goes)
      if (was.strand.down ? down : across) {
        const n = Math.round(Math.sqrt(cell.parentElement!.children.length));
        if (open(was.cell, dx + dy, down ? n : 1)) {
          was.strand.grow(was.strand.last + dx + dy, letter, cell);
          Object.assign(was, { cell, col, row });
          return true;
        }
      }
    }
    const r = cell.getBoundingClientRect();
    if (!r.width) return true;
    const near = (e: Element | null) => !!e?.classList.contains("in-word");
    // (squares can stand a little apart: from one middle to the next is what counts)
    const beside = [cell.nextElementSibling, cell.previousElementSibling].map(e => e ? Math.abs(e.getBoundingClientRect().left - r.left) : 0).find(d => d > r.width * 0.9 && d < r.width * 1.4);
    const strand = new Strand(scene, r.left + r.width / 2, r.top + r.height / 2, beside ?? r.width, letter || "A", !near(cell.previousElementSibling) && !near(cell.nextElementSibling), cell);
    now = { strand, name: item.name, first: cell, cell, col, row };
    start(strand);
    return true;
  },
  show(item: { name: string }, host: HTMLElement, x: number, y: number, w: number, over?: () => void): boolean {
    const scene = SCENES[item.name];
    if (!scene) return false;
    trailStage.hide();
    if (U.motion() === "still") return true;
    // it's drawn in the picture itself, so it scrolls, is cut off and goes away with it
    const { width, height } = host.getBoundingClientRect(), wide = host.offsetWidth || width, k = wide / (width || 1), dpr = Math.min(2.5, (window.devicePixelRatio || 1) / k) || 1;
    const page = document.createElement("canvas"), c = page.getContext("2d")!;
    page.width = Math.ceil(wide * dpr); page.height = Math.ceil(height * k * dpr); page.className = "trail-shown";
    host.append(page);
    scene.needs?.forEach(n => load(n, true));
    const s = wide * w, strand = new Strand(scene, wide * x - s, height * k * y, s, "A", false);
    strand.small = true; strand.grow(1, "B"); strand.grow(2, "C"); strand.hold = 1.3;
    let last = performance.now(), stop: () => void = () => {};
    const end = () => { if (shown !== end) return; shown = null; stop(); page.remove(); over?.(); };
    shown = end;
    stop = U.frames.add((now: number) => {
      if (shown !== end) return false;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (!page.isConnected || !strand.tick(dt)) { end(); return false; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, page.width, page.height);
      c.save();
      try { strand.render(c); } catch (err) { console.error(err); end(); return false; }
      c.restore();
      return true;
    }, U.TOP, 1, "trail-shown");
    return true;
  },
  hide(): void { shown?.(); },
  warm(item: { name: string } | null | undefined): void { if (item) SCENES[item.name]?.needs?.forEach(n => load(n, true)); },
  done(): void { for (const s of alive) s.end(); },
  names: (): string[] => Object.keys(SCENES)
};
