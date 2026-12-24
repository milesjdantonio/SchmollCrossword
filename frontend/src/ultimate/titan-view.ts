// What the Obsidian Titan looks like: a giant of black rock with magma in its seams, its head and shoulders behind
// the board, a hand that tears squares out, claws that sweep a row, a tail that splits the floor, and its breath.
import { chance } from "./chance";
import type { Make } from "./custom-views";
import { type Blow, TITAN, type TitanShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const TITAN_CSS = markCss("pit", "background:radial-gradient(ellipse at 50% 55%,#060203 0 38%,#24101a 62%,rgba(255,112,30,.85) 100%);box-shadow:inset 0 3px 9px 3px rgba(0,0,0,.85)")
  + markCss("claw", "background:linear-gradient(115deg,transparent 26%,#ffb347 28%,#3a1210 32%,transparent 34% 47%,#ffb347 49%,#3a1210 54%,transparent 56% 68%,#ffb347 70%,#3a1210 74%,transparent 76%)")
  + markCss("crack", "background:linear-gradient(64deg,transparent 44%,#ffd23f 47% 51%,#ff5a14 55%,transparent 58%),linear-gradient(150deg,transparent 56%,#ff8a2b 58% 61%,transparent 64%),radial-gradient(ellipse,rgba(46,22,26,.85),rgba(20,8,12,.95));box-shadow:inset 0 0 9px 3px rgba(255,100,30,.8)");

type P = [number, number];
type K = Kit<TitanShow>;
// when a blow was first seen stopped, so the limb can flinch from that moment
const flinch = new WeakMap<Blow, number>();

const mix = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** A lumpy lump of obsidian with a facet of light and a crack of magma. */
function boulder(k: K, x: number, y: number, r: number, seed: number, seam = 1) {
  const pts: P[] = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, d = r * (0.84 + hash(seed, i) * 0.34); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
  const rock = k.ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  rock.addColorStop(0, "#5d4152"); rock.addColorStop(0.45, "#2c1d29"); rock.addColorStop(1, "#140b12");
  k.shape(pts, rock, "#07030a", 3.6);
  k.shape([pts[5]!, pts[6]!, pts[7]!, [x - r * 0.12, y - r * 0.2]], "rgba(190,150,190,.3)", "rgba(0,0,0,0)", 0);
  if (seam > 0) {
    const crack: P[] = [[x - r * 0.5, y - r * 0.1 + hash(seed, 21) * r * 0.3], [x - r * 0.1, y + r * 0.2], [x + r * 0.1, y - r * 0.05], [x + r * 0.55, y + r * 0.3 * hash(seed, 22)]];
    magma(k, crack, r * 0.09, seam);
  }
}

/** A glowing seam. */
function magma(k: K, pts: P[], width: number, strength = 1) {
  const beat = 0.75 + 0.25 * Math.sin(k.t * 7 + pts[0]![0] * 0.05);
  k.line(pts, `rgba(255,80,16,${0.55 * strength * beat})`, width * 2.6);
  k.line(pts, `rgba(255,196,80,${Math.min(1, strength * beat)})`, width);
}

/** A thick jagged length of rock from a to b. */
function segment(k: K, a: P, b: P, w1: number, w2: number, seed: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const n = 4, one: P[] = [], two: P[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = lerp(w1, w2, u) / 2, x = a[0] + dx * u, y = a[1] + dy * u;
    const j1 = 0.82 + hash(seed, i) * 0.4, j2 = 0.82 + hash(seed + 7, i) * 0.4;
    one.push([x + nx * w * j1, y + ny * w * j1]);
    two.unshift([x - nx * w * j2, y - ny * w * j2]);
  }
  const rock = k.ctx.createLinearGradient(a[0] + nx * w1, a[1] + ny * w1, a[0] - nx * w1, a[1] - ny * w1);
  rock.addColorStop(0, "#150c13"); rock.addColorStop(0.35, "#4c3445"); rock.addColorStop(0.6, "#2b1c28"); rock.addColorStop(1, "#100810");
  k.shape([...one, ...two], rock, "#07030a", 3.8);
  magma(k, Array.from({ length: 5 }, (_, i) => { const u = 0.12 + i * 0.19, off = (hash(seed + 3, i) - 0.5) * lerp(w1, w2, u) * 0.5; return [a[0] + dx * u + nx * off, a[1] + dy * u + ny * off] as P; }), Math.max(2, w2 * 0.07), 0.85);
}

/** A hand of claws pointing along `angle`; `open` spreads them. */
function hand(k: K, x: number, y: number, s: number, angle: number, open: number) {
  for (let i = -1; i <= 2; i++) {
    const a = angle + (i - 0.5) * (0.28 + open * 0.34), base: P = [x + Math.cos(a) * s * 0.34, y + Math.sin(a) * s * 0.34];
    const knuckle: P = [x + Math.cos(a) * s * 0.72, y + Math.sin(a) * s * 0.72];
    const bend = a - (i - 0.5) * (1 - open) * 0.7, tip: P = [knuckle[0] + Math.cos(bend) * s * 0.46, knuckle[1] + Math.sin(bend) * s * 0.46];
    segment(k, base, knuckle, s * 0.3, s * 0.22, 40 + i);
    const nx = -Math.sin(bend) * s * 0.1, ny = Math.cos(bend) * s * 0.1;
    k.shape([[knuckle[0] + nx, knuckle[1] + ny], tip, [knuckle[0] - nx, knuckle[1] - ny]], "#0d070e", "#07030a", 2.6);
    k.line([[knuckle[0], knuckle[1]], tip], "rgba(255,150,60,.55)", 1.6);
  }
  boulder(k, x, y, s * 0.46, 61, 1);
}

// where everything is this frame
function places(k: K) {
  const { board: b, t } = k, c = b.cell, right = b.left + b.side, floor = b.top + b.side, mid = b.left + b.side / 2;
  const sink = k.still ? 0 : (1 - ease(clamp(t / 3))) + ease(clamp((t - 27.2) / 1.8));
  const lean = ease(clamp((t - TITAN.breath) / 1.2)) * (1 - ease(clamp((t - TITAN.fire - 1.6) / 0.8)));
  const head: P = [mid, Math.max(c * 1.1, b.top - c * 1.2) + sink * c * 3.4 + lean * c * 0.45];
  const shoulder = (side: -1 | 1): P => [side > 0 ? right + c * 0.55 : b.left - c * 0.55, b.top + c * 0.1 + sink * c * 4];
  const rest = (side: -1 | 1): P => [clamp(side > 0 ? right + c * 1.35 : b.left - c * 1.35, c * 0.6, b.w - c * 0.6), b.top + b.side * 0.66 + Math.sin(t * 1.7 + side) * c * 0.18 + sink * c * 6];
  return { c, right, floor, mid, sink, lean, head, shoulder, rest };
}
type Places = ReturnType<typeof places>;

const centre = (k: K, cells: [number, number][]): P => [cells.reduce((n, [, col]) => n + k.cx(col), 0) / (cells.length || 1), cells.reduce((n, [r]) => n + k.cy(r), 0) / (cells.length || 1)];

/** The hand of an arm this frame, and how open its claws are. */
function reach(k: K, at: Places, limb: "right" | "left"): { hand: P; open: number; blow: Blow | null } {
  const side = limb === "right" ? 1 : -1, t = k.t, c = at.c, home = at.rest(side);
  const blow = [...k.state.blows].reverse().find(b => b.limb === limb && t >= b.from && t < b.at + 1.5) ?? null;
  if (!blow || !blow.cells.length) return { hand: home, open: 0.3, blow: null };
  const age = t - blow.at, up = ease(clamp((t - blow.from) / 0.7));
  const stopped = blow.stopped ? t - (flinch.get(blow) ?? t) : -1;
  if (limb === "right") {
    const [wx, wy] = centre(k, blow.cells), over: P = [wx, wy - c * 1.25], lifted: P = [wx + c * 0.8, k.board.top - c * 0.2];
    let spot = mix(home, over, up);
    if (age >= -0.18) spot = mix(over, [wx, wy - c * 0.2], clamp((age + 0.18) / 0.18));
    if (age >= 0.12) spot = blow.stopped ? mix([wx, wy - c * 0.2], home, ease(clamp((age - 0.12) / 0.6))) : age < 0.6 ? mix([wx, wy - c * 0.2], lifted, ease(clamp((age - 0.12) / 0.48))) : mix(lifted, home, ease(clamp((age - 0.6) / 0.8)));
    if (stopped >= 0 && age < 0) spot = [spot[0] + Math.sin(stopped * 40) * c * 0.2 * Math.max(0, 1 - stopped * 2), spot[1]];
    return { hand: spot, open: age < -0.18 ? 1 : age < 0.6 ? 0.1 : 0.4, blow };
  }
  const y = k.cy(blow.cells[0]![0]), start: P = [k.board.left - c * 0.7, y - c * 0.15], end: P = [blow.stopped ? k.board.left + c * 1.2 : at.right + c * 0.4, y];
  let spot = mix(home, [start[0], start[1] - c * 0.7], up);
  if (age >= -0.12) spot = mix([start[0], start[1] - c * 0.7], start, clamp((age + 0.12) / 0.12));
  if (age >= 0) spot = age < 0.42 ? mix(start, end, ease(age / 0.42)) : mix(end, home, ease(clamp((age - 0.6) / 0.8)));
  if (stopped >= 0 && age < 0) spot = [spot[0] + Math.sin(stopped * 40) * c * 0.2 * Math.max(0, 1 - stopped * 2), spot[1]];
  return { hand: spot, open: 0.9, blow };
}

// the tail: its points from where it comes in to its tip
function tailSpine(k: K, at: Places): { pts: P[]; blow: Blow | null } {
  const { board: b, t } = k, c = at.c;
  const blow = [...k.state.blows].reverse().find(x => x.limb === "tail" && t >= x.from && t < x.at + 1.6) ?? null;
  const base: P = [b.left - c * 3.4, at.floor + c * 0.9 + at.sink * c * 4];
  let tip: P = [clamp(b.left - c * 0.9, c * 0.5, b.w), at.floor - c * 1.3 + Math.sin(t * 2.3) * c * 0.25 + at.sink * c * 5];
  let lift = 1.2;
  if (blow && blow.cells.length) {
    const age = t - blow.at, start: P = [k.cx(blow.cells[0]![1]), k.cy(blow.cells[0]![0])], high: P = [b.left - c * 0.2, at.floor - c * 3.6];
    const up = ease(clamp((t - blow.from) / 0.8));
    tip = mix(tip, high, up);
    lift += up * 2.4;
    if (age >= -0.14) { tip = mix(high, start, clamp((age + 0.14) / 0.14)); lift = lerp(3.6, 0.6, clamp((age + 0.14) / 0.14)); }
    if (age > 0.7) { const back = ease(clamp((age - 0.7) / 0.8)); tip = mix(start, [clamp(b.left - c * 0.9, c * 0.5, b.w), at.floor - c * 1.3], back); lift = lerp(0.6, 1.2, back); }
  }
  const ctrl: P = [(base[0] + tip[0]) / 2 - c * 0.4, Math.min(base[1], tip[1]) - c * lift];
  const pts: P[] = Array.from({ length: 10 }, (_, i) => { const u = i / 9; return mix(mix(base, ctrl, u), mix(ctrl, tip, u), u); });
  return { pts, blow };
}

function stump(k: K, x: number, y: number, c: number) {
  boulder(k, x, y, c * 0.55, 91, 1.4);
  for (let i = 0; i < 3; i++) {
    const fall = (k.t * 1.4 + i / 3) % 1;
    k.glow(x + (i - 1) * c * 0.18, y + c * 0.45 + fall * c * 1.3, c * 0.2 * (1 - fall), "255,150,40", 1 - fall);
  }
}

/** A limb that has just broken off, coming down in pieces. */
function falling(k: K, pts: P[], since: number, c: number) {
  if (since > 1.6) return;
  k.ctx.save(); k.ctx.globalAlpha = clamp(1.6 - since);
  for (let i = 0; i < 9; i++) {
    const u = i / 8 * (pts.length - 1), a = pts[Math.floor(u)]!, z = pts[Math.min(pts.length - 1, Math.floor(u) + 1)]!, p = mix(a, z, u % 1);
    boulder(k, p[0] + (hash(i, 1) - 0.5) * c * 3 * since, p[1] + (-1.5 - hash(i, 2) * 2) * c * since + c * 8 * since * since, c * (0.2 + hash(i, 3) * 0.22), i + 3);
  }
  k.ctx.restore();
}

function jointGlow(k: K, id: string, p: P, label: string) {
  const target = k.state.targets.find(x => x.id === id);
  if (!target?.on) return;
  const c = k.board.cell, pulse = 0.5 + 0.5 * Math.sin(k.t * 11), hurt = 1 - target.hp / target.max;
  k.glow(p[0], p[1], c * (1.1 + pulse * 0.25), "255,140,30", 0.85);
  k.oval(p[0], p[1], c * 0.33, c * 0.33, "#ffd76a", INK, 3);
  k.glow(p[0], p[1], c * 0.3, "255,255,230", 0.8);
  for (let i = 0; i < 6; i++) if (hurt > i / 6) { const a = i / 6 * TAU + 0.4; magma(k, [p, [p[0] + Math.cos(a) * c * 0.5, p[1] + Math.sin(a + 0.3) * c * 0.5], [p[0] + Math.cos(a) * c * 0.85, p[1] + Math.sin(a) * c * 0.85]], 2.4); }
  k.hit(id, p[0], p[1], Math.max(62, c * 1.35), label);
}

export const createTitanView: Make = kitView<TitanShow>("titan", "#ff9a3b", k => {
  const { ctx, board: b, t, state: s } = k, at = places(k), { c, right, floor, mid, sink, head } = at;
  const up = ease(clamp(t / 2.4)), over = clamp((t - 27.6) / 1.4);
  if (k.once("omen")) { k.tone(54, 40, 3, "sawtooth", 0, 0.14); k.tone(90, 45, 2.4, "square", 0.4, 0.05); k.shake(9, 2600); }

  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.6, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(60,10,6,0)"); edge.addColorStop(1, `rgba(34,4,6,${0.74 * up * (1 - over)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  // the floor has opened under the board
  const pool = ctx.createLinearGradient(0, b.h, 0, b.h - c * 3);
  pool.addColorStop(0, `rgba(255,96,16,${0.55 * up * (1 - over)})`); pool.addColorStop(1, "rgba(255,96,16,0)");
  ctx.fillStyle = pool; ctx.fillRect(0, b.h - c * 3, b.w, c * 3);
  for (let i = 0; i < 40; i++) {
    const u = (t * (0.1 + hash(i) * 0.22) + hash(i, 2)) % 1, x = hash(i, 3) * b.w + Math.sin(t * 2 + i) * 14, y = b.h - u * b.h;
    k.glow(x, y, 3 + hash(i, 4) * 5, "255,150,50", (1 - u) * up * (1 - over));
  }
  ctx.restore();

  ctx.save(); ctx.globalAlpha = clamp(t / 0.6) * (1 - over);
  // chest, neck, head: behind the board, so only what's above it shows
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, b.w, b.top + 1); ctx.clip();
  const drop = sink * c * 3.4;
  const chest: P[] = [[b.left - c * 0.6, b.top + c + drop], [b.left - c * 0.2, b.top - c * 0.55 + drop], [mid - c * 1.7, b.top - c * 0.95 + drop], [mid + c * 1.7, b.top - c * 0.95 + drop], [right + c * 0.2, b.top - c * 0.55 + drop], [right + c * 0.6, b.top + c + drop]];
  const hide = ctx.createLinearGradient(0, b.top - c, 0, b.top);
  hide.addColorStop(0, "#3d2838"); hide.addColorStop(1, "#160c15");
  k.shape(chest, hide, "#07030a", 4);
  k.glow(mid, b.top, c * 2.4, "255,110,30", 0.7);
  magma(k, [[mid - c * 2.6, b.top - c * 0.1 + drop], [mid - c * 1.4, b.top - c * 0.45 + drop], [mid - c * 0.7, b.top + drop]], 4);
  magma(k, [[mid + c * 2.7, b.top - c * 0.15 + drop], [mid + c * 1.5, b.top - c * 0.5 + drop], [mid + c * 0.6, b.top + drop]], 4);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = mid + side * (c * 2.2 + i * c * 0.95), y = b.top - c * (0.6 - i * 0.08) + drop;
    k.shape([[x - c * 0.3, y + c * 0.25], [x + side * c * (0.3 + i * 0.1), y - c * (0.95 - i * 0.18)], [x + c * 0.32, y + c * 0.25]], "#1a0e18", "#07030a", 3);
  }
  ctx.restore();

  const open = clamp((t - TITAN.breath) / 2.4) * (1 - clamp((t - TITAN.fire - 1.4) / 0.5));
  const roar = t < 3.4 ? Math.sin(clamp((t - 1.8) / 1.4) * Math.PI) : 0;
  const gape = Math.max(open, roar);
  const [hx, hy] = head, hs = c * 1.1;
  for (const side of [-1, 1]) {
    // horns
    k.shape([[hx + side * hs * 0.55, hy - hs * 0.55], [hx + side * hs * 1.35, hy - hs * 0.9], [hx + side * hs * 1.6, hy - hs * 1.75], [hx + side * hs * 1.08, hy - hs * 1.2], [hx + side * hs * 0.85, hy - hs * 0.15]], "#1d1019", "#07030a", 3.6);
    magma(k, [[hx + side * hs * 0.8, hy - hs * 0.6], [hx + side * hs * 1.22, hy - hs * 1.0], [hx + side * hs * 1.45, hy - hs * 1.5]], 2.4, 0.7);
  }
  boulder(k, hx, hy - hs * 0.08, hs, 5, 0);
  // the lower jaw drops to show the furnace in it
  const jawY = hy + hs * 0.5 + gape * hs * 0.55;
  if (gape > 0.02) { k.oval(hx, hy + hs * 0.48 + gape * hs * 0.22, hs * 0.52, hs * 0.16 + gape * hs * 0.34, "#ff7a1a", INK, 3); k.glow(hx, hy + hs * 0.6, hs * (0.6 + gape * 0.9), "255,190,70", 0.9 * gape); }
  k.shape([[hx - hs * 0.66, jawY - hs * 0.05], [hx - hs * 0.3, jawY + hs * 0.08], [hx + hs * 0.3, jawY + hs * 0.08], [hx + hs * 0.66, jawY - hs * 0.05], [hx + hs * 0.42, jawY + hs * 0.45], [hx - hs * 0.42, jawY + hs * 0.45]], "#2a1b26", "#07030a", 3.6);
  for (let i = -2; i <= 2; i++) {
    k.shape([[hx + i * hs * 0.2 - hs * 0.08, jawY], [hx + i * hs * 0.2, jawY - hs * 0.2], [hx + i * hs * 0.2 + hs * 0.08, jawY]], "#e9d9c8", INK, 1.6);
    k.shape([[hx + i * hs * 0.2 - hs * 0.08, hy + hs * 0.36], [hx + i * hs * 0.2, hy + hs * 0.55], [hx + i * hs * 0.2 + hs * 0.08, hy + hs * 0.36]], "#e9d9c8", INK, 1.6);
  }
  // brow and eyes
  k.shape([[hx - hs * 0.9, hy - hs * 0.42], [hx - hs * 0.08, hy - hs * 0.12], [hx + hs * 0.08, hy - hs * 0.12], [hx + hs * 0.9, hy - hs * 0.42], [hx + hs * 0.7, hy - hs * 0.66], [hx, hy - hs * 0.36], [hx - hs * 0.7, hy - hs * 0.66]], "#160c15", "#07030a", 3);
  for (const side of [-1, 1]) {
    const awake = clamp((t - 1.2) / 0.6);
    k.glow(hx + side * hs * 0.4, hy - hs * 0.08, hs * 0.5, "255,170,40", 0.95 * awake);
    k.shape([[hx + side * hs * 0.17, hy - hs * 0.06], [hx + side * hs * 0.62, hy - hs * 0.25], [hx + side * hs * 0.56, hy + hs * 0.04]], awake > 0.5 ? "#fff2b0" : "#3a2410", INK, 2);
  }
  magma(k, [[hx - hs * 0.05, hy - hs], [hx + hs * 0.12, hy - hs * 0.65], [hx - hs * 0.06, hy - hs * 0.45]], 3);

  // arms
  const arms: { limb: "right" | "left"; side: -1 | 1 }[] = [{ limb: "right", side: 1 }, { limb: "left", side: -1 }];
  for (const { limb, side } of arms) {
    const shoulder = at.shoulder(side), pose = reach(k, at, limb), gone = s.broken[limb];
    const elbow: P = [clamp((shoulder[0] + pose.hand[0]) / 2 + side * c * 0.95, c * 0.5, b.w - c * 0.5), (shoulder[1] + pose.hand[1]) / 2 + c * 0.25];
    boulder(k, shoulder[0], shoulder[1], c * 0.95, side + 12);
    if (gone !== undefined && t >= gone) {
      stump(k, shoulder[0] + side * c * 0.45, shoulder[1] + c * 0.55, c);
      falling(k, [shoulder, elbow, at.rest(side)], t - gone, c);
      if (k.once("broke:" + limb)) { k.shake(13, 700); k.flash(0.3); k.tone(160, 40, 0.9, "sawtooth", 0, 0.18); k.tone(700, 100, 0.4, "square", 0, 0.06); k.puff(elbow[0], elbow[1], 30, "255,160,60", c * 5, c * 0.16, "spark", 0.9, c * 8); k.puff(elbow[0], elbow[1], 12, "70,50,66", c * 2, c * 0.5, "smoke", 1.2); }
      continue;
    }
    segment(k, shoulder, elbow, c * 1.15, c * 0.78, side * 5 + 8);
    segment(k, elbow, pose.hand, c * 0.82, c * 1.0, side * 5 + 9);
    boulder(k, elbow[0], elbow[1], c * 0.48, side + 30, s.blows.some(x => x.limb === limb && x.stopped) ? 1.6 : 0.6);
    hand(k, pose.hand[0], pose.hand[1], c * 1.15, Math.atan2(pose.hand[1] - elbow[1], pose.hand[0] - elbow[0]), pose.open);
    jointGlow(k, limb, elbow, "Crack the elbow");
  }

  // the tail
  const tail = tailSpine(k, at), snapped = s.broken.tail;
  if (snapped !== undefined && t >= snapped) {
    falling(k, tail.pts.slice(3), t - snapped, c);
    if (k.once("broke:tail")) { k.shake(13, 700); k.flash(0.3); k.tone(160, 40, 0.9, "sawtooth", 0, 0.18); k.puff(tail.pts[5]![0], tail.pts[5]![1], 30, "255,160,60", c * 5, c * 0.16, "spark", 0.9, c * 8); }
  } else {
    for (let i = 0; i < tail.pts.length - 1; i++) segment(k, tail.pts[i]!, tail.pts[i + 1]!, c * (0.95 - i * 0.075), c * (0.87 - i * 0.075), 70 + i);
    const tip = tail.pts[tail.pts.length - 1]!, before = tail.pts[tail.pts.length - 3]!, a = Math.atan2(tip[1] - before[1], tip[0] - before[0]);
    k.shape([[tip[0] + Math.cos(a) * c * 0.9, tip[1] + Math.sin(a) * c * 0.9], [tip[0] + Math.cos(a + 2.1) * c * 0.45, tip[1] + Math.sin(a + 2.1) * c * 0.45], tip, [tip[0] + Math.cos(a - 2.1) * c * 0.45, tip[1] + Math.sin(a - 2.1) * c * 0.45]], "#140a12", "#07030a", 3);
    k.glow(tip[0] + Math.cos(a) * c * 0.45, tip[1] + Math.sin(a) * c * 0.45, c * 0.5, "255,130,40", 0.7);
    jointGlow(k, "tail", tail.pts[5]!, "Crack the tail");
  }
  ctx.restore();

  s.blows.forEach((blow, i) => {
    if (!blow.cells.length) return;
    if (blow.stopped && !flinch.has(blow)) {
      flinch.set(blow, t);
      const joint: P = blow.limb === "tail" ? tail.pts[5]! : reach(k, at, blow.limb).hand;
      k.tone(880, 160, 0.35, "square", 0, 0.08); k.shake(6, 250); k.puff(joint[0], joint[1], 22, "255,200,90", c * 4, c * 0.13, "spark", 0.6, c * 6);
    }
    const age = t - blow.at, u = clamp((t - blow.from) / (blow.at - blow.from));
    if (k.once("wind:" + i)) k.tone(60, 120, TITAN.warn, "sawtooth", 0, 0.06);
    // where it's about to land
    if (age < 0) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (8 + u * 14));
      for (const [r, col] of blow.cells) {
        ctx.fillStyle = `rgba(255,96,20,${(0.14 + 0.2 * pulse) * (0.3 + u)})`; ctx.fillRect(k.cx(col) - c / 2 + 1, k.cy(r) - c / 2 + 1, c - 2, c - 2);
        ctx.strokeStyle = `rgba(255,190,80,${0.4 + 0.5 * u})`; ctx.lineWidth = 2; ctx.strokeRect(k.cx(col) - c / 2 + 2, k.cy(r) - c / 2 + 2, c - 4, c - 4);
      }
      return;
    }
    if (k.once("land:" + i)) {
      k.tone(70, 30, 0.8, "sawtooth", 0, 0.18); k.tone(150, 60, 0.25, "square", 0, 0.08); k.shake(blow.stopped ? 6 : 14, blow.stopped ? 300 : 600);
      if (blow.limb === "left" && !blow.stopped) k.tone(1500, 200, 0.45, "sawtooth", 0, 0.07);
      if (blow.limb === "right" && !blow.stopped) k.tone(520, 90, 0.7, "triangle", 0.3, 0.09);
      for (const [r, col] of blow.stopped ? blow.cells.filter((_, n) => n % 3 === 0) : blow.cells) {
        k.puff(k.cx(col), k.cy(r), 5, "90,62,80", c * 3, c * 0.15, "chunk", 0.8, c * 10);
        k.puff(k.cx(col), k.cy(r), 3, "255,150,50", c * 2.5, c * 0.1, "spark", 0.5, c * 5);
        k.puff(k.cx(col), k.cy(r), 1, "60,40,52", c, c * 0.45, "smoke", 1);
      }
    }
    if (blow.stopped) return;
    // the slab the right hand tore out, held and then flung
    if (blow.limb === "right" && age > 0.12 && age < 1.5) {
      const side = Math.round(Math.sqrt(blow.cells.length)), size = Math.max(2, side) * c * 0.9;
      const held = reach(k, at, "right").hand, thrown = age - 0.6;
      const [wx] = centre(k, blow.cells);
      const px = thrown < 0 ? held[0] : wx + c * 0.8 + thrown * c * 9, py = thrown < 0 ? held[1] + size * 0.45 : b.top - c * 0.2 + size * 0.45 - thrown * c * 6 + thrown * thrown * c * 10;
      ctx.save(); ctx.translate(px, py); ctx.rotate(Math.max(0, thrown) * 7);
      ctx.globalAlpha = clamp((1.5 - age) / 0.4);
      k.shape([[-size / 2, -size / 2], [size * 0.1, -size * 0.55], [size / 2, -size / 2], [size * 0.55, size * 0.1], [size / 2, size / 2], [-size * 0.1, size * 0.42], [-size / 2, size / 2], [-size * 0.56, 0]], "#d9c7a0", INK, 4);
      for (let r = 1; r < Math.max(2, side); r++) { const o = -size / 2 + r * size / Math.max(2, side); k.line([[o, -size / 2], [o, size / 2]], "rgba(60,30,30,.8)", 2.4); k.line([[-size / 2, o], [size / 2, o]], "rgba(60,30,30,.8)", 2.4); }
      magma(k, [[-size * 0.5, size * 0.5], [-size * 0.15, size * 0.38], [size * 0.2, size * 0.52], [size * 0.5, size * 0.46]], 4);
      ctx.restore();
    }
    // the claws' three burning furrows
    if (blow.limb === "left" && age < 1.2) {
      const y = k.cy(blow.cells[0]![0]), x = lerp(b.left - c * 0.3, right + c * 0.3, ease(clamp(age / 0.42)));
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const off of [-0.3, 0, 0.3]) {
        const pts: P[] = Array.from({ length: 7 }, (_, n) => [lerp(b.left - c * 0.3, x, n / 6), y + off * c + Math.sin(n * 2 + off * 9) * c * 0.08]);
        magma(k, pts, c * 0.09, clamp(1.2 - age));
      }
      ctx.restore();
    }
    // the crack the tail drives across the board
    if (blow.limb === "tail" && age < 1.8) {
      const run = clamp(age / 0.45) * blow.cells.length, pts: P[] = blow.cells.slice(0, Math.ceil(run)).map(([r, col], n) => [k.cx(col) + (hash(n, 4) - 0.5) * c * 0.35, k.cy(r) + (hash(n, 5) - 0.5) * c * 0.35]);
      ctx.save(); ctx.globalAlpha = clamp((1.8 - age) / 0.6);
      k.line(pts, "#12070a", c * 0.3); magma(k, pts, c * 0.13);
      ctx.globalCompositeOperation = "lighter";
      for (let n = 0; n < pts.length; n += 2) k.glow(pts[n]![0], pts[n]![1] - c * 0.2 * clamp(1 - age), c * 0.7, "255,110,30", clamp(1 - age));
      ctx.restore();
    }
  });

  // the breath
  const br = s.breath, mouth: P = [head[0], head[1] + c * 0.75];
  const x0 = b.left + br.col * c, width = br.width * c;
  if (t >= TITAN.breath && t < TITAN.fire) {
    const u = clamp((t - TITAN.breath) / (TITAN.fire - TITAN.breath)), pulse = 0.5 + 0.5 * Math.sin(t * (7 + u * 15));
    ctx.fillStyle = `rgba(255,100,20,${(0.12 + 0.2 * pulse) * (0.3 + u)})`; ctx.fillRect(x0, b.top, width, b.side);
    ctx.setLineDash([c * 0.22, c * 0.14]); ctx.lineDashOffset = -t * c * 2; ctx.strokeStyle = "rgba(255,200,90,.95)"; ctx.lineWidth = 3; ctx.strokeRect(x0 + 2, b.top + 2, width - 4, b.side - 4); ctx.setLineDash([]);
    if (k.once("inhale")) k.tone(80, 340, TITAN.fire - TITAN.breath, "sawtooth", 0, 0.09);
    if (!k.still && chance(0.6)) { const a = Math.random() * TAU; k.puff(mouth[0] + Math.cos(a) * c * 1.6, mouth[1] + Math.sin(a) * c * 1.6, 1, "255,190,80", c * 0.3, c * 0.18, "glow", 0.35); }
    k.glow(mouth[0], mouth[1], c * (0.5 + u * 1.2), "255,230,150", 0.8 * u);
    jointGlow(k, "jaws", [mouth[0], mouth[1] + c * 0.35], "Choke its jaws");
  }
  if (br.choked && k.once("choked")) { k.shake(9, 500); k.tone(520, 90, 0.6, "square", 0, 0.1); k.puff(mouth[0], mouth[1], 26, "110,90,100", c * 3, c * 0.4, "smoke", 1.2); }
  const fired = t - TITAN.fire;
  if (fired >= 0 && fired < 2.2) {
    if (k.once("fire")) { k.shake(18, 1700); k.flash(0.55); k.tone(62, 36, 2, "sawtooth", 0, 0.22); k.tone(210, 90, 1.5, "square", 0, 0.07); }
    const front = Math.min(1, fired / (s.size * TITAN.pour)), end = lerp(mouth[1], floor + c * 0.4, front), fade = clamp((2.2 - fired) / 0.6);
    ctx.save(); ctx.globalAlpha = fade;
    for (const [scale, colour] of [[1.18, "rgba(150,28,4,.95)"], [0.92, "rgba(255,106,16,.95)"], [0.58, "rgba(255,196,60,.95)"], [0.24, "rgba(255,250,215,.98)"]] as const) {
      const half = width * scale / 2, neck = c * 0.34 * scale + (br.width > 1 ? c * 0.12 : 0), pts: P[] = [];
      for (let n = 0; n <= 10; n++) { const u = n / 10, y = lerp(mouth[1], end, u), w = lerp(neck, half, ease(clamp(u * 2.6))) + Math.sin(n * 2.1 - t * 26) * c * 0.11; pts.push([mid + (x0 + width / 2 - mid) * u - w, y]); }
      for (let n = 10; n >= 0; n--) { const u = n / 10, y = lerp(mouth[1], end, u), w = lerp(neck, half, ease(clamp(u * 2.6))) + Math.sin(n * 2.7 - t * 22 + 2) * c * 0.11; pts.push([mid + (x0 + width / 2 - mid) * u + w, y]); }
      k.shape(pts, colour, "rgba(0,0,0,0)", 0);
    }
    ctx.globalCompositeOperation = "lighter";
    k.glow(mouth[0], mouth[1], c * 1.5, "255,220,120", 0.9);
    k.glow(x0 + width / 2, end, width * 0.9, "255,150,40", 0.9);
    ctx.restore();
    if (!k.still && fired < 1.5) {
      k.puff(x0 + Math.random() * width, end, 3, "255,170,50", c * 4, c * 0.13, "spark", 0.6, c * 8);
      k.puff(x0 + (Math.random() < 0.5 ? 0 : width), lerp(mouth[1], end, Math.random()), 2, "255,120,30", c * 2.4, c * 0.16, "drop", 0.6, c * 9);
    }
  }
  // as it goes down, the rock steams
  if (t > 27.2 && !k.still && chance(0.6)) k.puff(b.left + Math.random() * b.side, b.top, 1, "90,70,84", c, c * 0.6, "smoke", 1.4);
});
