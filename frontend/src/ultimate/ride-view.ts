// What the Sandworm's ride looks like: a ringed worm with hooded riders roped to its back, ploughing across the board.
// If the apple isn't thrown, the riders leap off and fight with a maul, sand bombs, a blade and a bow; lured off course,
// they stay aboard and shoot from its back while it circles.
import { chance } from "./chance";
import type { Make } from "./custom-views";
import { RIDE, type RideShow, SEATS, wormAt } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const RIDE_CSS = markCss("grit", "background:radial-gradient(circle at 24% 30%,rgba(255,224,160,.95) 0 6%,transparent 8%),radial-gradient(circle at 70% 56%,rgba(150,100,40,.9) 0 7%,transparent 9%),radial-gradient(circle at 46% 76%,rgba(255,214,140,.9) 0 5%,transparent 7%),linear-gradient(165deg,rgba(214,162,84,.95),rgba(150,96,40,.96));box-shadow:inset 0 0 8px 2px rgba(92,58,20,.8)")
  + markCss("blast", "background:radial-gradient(ellipse,rgba(40,22,10,.95) 0 34%,rgba(130,76,28,.9) 52%,rgba(214,162,84,.75));box-shadow:inset 0 0 9px 3px rgba(255,160,70,.75)");

const SKIN = "#b87a42", DEEP = "#7a4a26";
// each rider's own wrap, so they read apart: maul, bomber, blade, bow
const CLOTHS = ["#5c4a36", "#8a3f2a", "#2f4a63", "#4d5c33"];

interface Ring { x: number; y: number; r: number; a: number }

/** The head and each ring behind it, in pixels, following the path the head has taken. */
function rings(k: Kit<RideShow>, t: number): Ring[] {
  const { board: b, state: s } = k, c = b.cell;
  const at = (when: number) => {
    // before it turns up again the far side of the board is where it comes from
    if (!s.lured && t >= RIDE.back && when < RIDE.back) { const w = wormAt(RIDE.back, s.passes, s.lured, s.size); return { x: w.x + (RIDE.back - when) / RIDE.backStep, y: w.y, r: w.r }; }
    return wormAt(when, s.passes, s.lured, s.size);
  };
  const px = (w: { x: number; y: number }) => ({ x: b.left + (w.x + 0.5) * c, y: b.top + (w.y + 0.5) * c });
  const head = at(t), first = px(head), before = px(at(t - 0.02));
  const out: Ring[] = [{ ...first, r: head.r * c, a: Math.atan2(first.y - before.y, first.x - before.x) }];
  let last = first, gone = 0, when = t;
  while (out.length < 16 && when > t - 9) {
    when -= 0.025;
    const w = at(when), p = px(w);
    gone += Math.hypot(p.x - last.x, p.y - last.y);
    const gap = out[0]!.r * 0.6;
    if (gone >= gap) { out.push({ ...p, r: head.r * c, a: Math.atan2(last.y - p.y, last.x - p.x) }); gone -= gap; }
    last = p;
  }
  return out;
}

function worm(k: Kit<RideShow>, body: Ring[], t: number) {
  const { ctx } = k, n = body.length;
  for (let i = n - 1; i >= 1; i--) {
    const g = body[i]!, size = g.r * (1 - (i / 17) ** 2 * 0.55);
    if (g.x < -size * 2 || g.x > k.board.w + size * 2) continue;
    ctx.save(); ctx.translate(g.x, g.y + Math.sin(t * 7 - i * 0.7) * size * 0.1); ctx.rotate(g.a);
    const fill = ctx.createLinearGradient(0, -size, 0, size);
    fill.addColorStop(0, "#d99a58"); fill.addColorStop(0.5, SKIN); fill.addColorStop(1, DEEP);
    k.oval(0, 0, size * 0.6, size, fill, INK, 3.4);
    k.line([[-size * 0.3, -size * 0.82], [-size * 0.44, 0], [-size * 0.3, size * 0.82]], "rgba(92,54,26,.75)", 3);
    for (let j = 0; j < 3; j++) k.oval((hash(i, j) - 0.5) * size * 0.7, (hash(i, j + 5) - 0.5) * size * 1.4, size * 0.05, size * 0.04, "rgba(92,54,26,.6)", INK, 0);
    ctx.restore();
  }
  const head = body[0]!, r = head.r, gape = 0.82 + Math.sin(t * 5) * 0.1;
  ctx.save(); ctx.translate(head.x, head.y + Math.sin(t * 7) * r * 0.1); ctx.rotate(head.a);
  k.oval(r * 0.32, 0, r * 0.46, r * gape, "#d99a58", INK, 3.4);
  k.oval(r * 0.42, 0, r * 0.32, r * gape * 0.8, "#3a0e12", INK, 3);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + t * 0.6, ex = r * 0.42 + Math.cos(a) * r * 0.3, ey = Math.sin(a) * r * gape * 0.76;
    const ix = r * 0.42 + Math.cos(a) * r * 0.13, iy = Math.sin(a) * r * gape * 0.36;
    k.shape([[ex - Math.sin(a) * r * 0.05, ey + Math.cos(a) * r * 0.07], [ix, iy], [ex + Math.sin(a) * r * 0.05, ey - Math.cos(a) * r * 0.07]], "#f6ecd2", INK, 1.6);
  }
  ctx.restore();
}

/** A great wooden maul with an iron head, from the hands along an angle. */
function maul(k: Kit<RideShow>, x: number, y: number, s: number, a: number) {
  const tx = x + Math.cos(a) * s * 0.95, ty = y + Math.sin(a) * s * 0.95, nx = -Math.sin(a), ny = Math.cos(a), fx = Math.cos(a), fy = Math.sin(a);
  k.line([[x, y], [tx, ty]], INK, s * 0.13); k.line([[x, y], [tx, ty]], "#8a5a2c", s * 0.075);
  k.shape([[tx + nx * s * 0.3 - fx * s * 0.14, ty + ny * s * 0.3 - fy * s * 0.14], [tx + nx * s * 0.3 + fx * s * 0.16, ty + ny * s * 0.3 + fy * s * 0.16], [tx - nx * s * 0.3 + fx * s * 0.16, ty - ny * s * 0.3 + fy * s * 0.16], [tx - nx * s * 0.3 - fx * s * 0.14, ty - ny * s * 0.3 - fy * s * 0.14]], "#8c99a6", INK, 3);
}

/** A curved blade, bright along its edge. */
function blade(k: Kit<RideShow>, x: number, y: number, s: number, a: number) {
  const fx = Math.cos(a), fy = Math.sin(a), nx = -fy, ny = fx;
  const p = (along: number, across: number): [number, number] => [x + fx * s * along + nx * s * across, y + fy * s * along + ny * s * across];
  k.line([p(0, 0), p(0.2, 0)], INK, s * 0.14);
  k.shape([p(0.18, -0.08), p(0.45, -0.13), p(0.7, -0.04), p(0.84, 0.14), p(0.58, 0.07), p(0.18, 0.08)], "#f4ecd6", INK, 2.4);
  k.line([p(0.24, 0), p(0.5, -0.05), p(0.74, 0.07)], "#fff", 1.6);
}

function bow(k: Kit<RideShow>, x: number, y: number, s: number, a: number, drawn: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  k.line([[0, -s * 0.46], [s * 0.16, -s * 0.28], [s * 0.2, 0], [s * 0.16, s * 0.28], [0, s * 0.46]], INK, s * 0.11);
  k.line([[0, -s * 0.46], [s * 0.16, -s * 0.28], [s * 0.2, 0], [s * 0.16, s * 0.28], [0, s * 0.46]], "#a8642c", s * 0.06);
  k.line([[0, -s * 0.46], [-s * 0.3 * drawn, 0], [0, s * 0.46]], "#f4ecd6", 1.8);
  if (drawn > 0.05) arrow(k, -s * 0.3 * drawn + s * 0.62, 0, 0, s * 0.62);
  ctx.restore();
}

/** An arrow whose point is at x,y. */
function arrow(k: Kit<RideShow>, x: number, y: number, a: number, s: number) {
  const fx = Math.cos(a), fy = Math.sin(a), nx = -fy, ny = fx;
  const p = (back: number, side: number): [number, number] => [x - fx * s * back + nx * s * side, y - fy * s * back + ny * s * side];
  k.line([p(0.1, 0), p(1, 0)], INK, Math.max(3, s * 0.11)); k.line([p(0.1, 0), p(1, 0)], "#d9b377", Math.max(1.5, s * 0.055));
  k.shape([p(0, 0), p(0.24, 0.11), p(0.18, 0), p(0.24, -0.11)], "#cfd9e2", INK, 2);
  for (const side of [-1, 1]) k.shape([p(0.82, 0), p(1.06, side * 0.14), p(1, 0)], "#c5432c", INK, 1.6);
}

function bombBall(k: Kit<RideShow>, x: number, y: number, s: number, spin: number, fuse: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  k.oval(0, 0, s * 0.34, s * 0.32, "#8a6a3a", INK, 3);
  k.line([[-s * 0.3, -s * 0.02], [s * 0.3, -s * 0.02]], "#c9a86a", 4);
  k.line([[0, -s * 0.3], [0, s * 0.3]], "#c9a86a", 3);
  const tip: [number, number] = [s * 0.2 * fuse, -s * (0.3 + 0.24 * fuse)];
  k.line([[0, -s * 0.3], [s * 0.04, -s * 0.42], tip], INK, 4);
  k.glow(tip[0], tip[1], s * 0.3, "255,190,70", 0.95);
  ctx.restore();
  if (!k.still && chance(0.6)) k.puff(x, y - s * 0.3, 1, "255,220,130", s * 1.6, s * 0.06, "spark", 0.3, s * 5);
}

type Hold = { tool: number; angle: number; drawn?: number } | null;

/** A hooded rider with bright blue eyes, standing or sitting astride. */
function rider(k: Kit<RideShow>, x: number, y: number, s: number, kind: number, sitting: boolean, lean: number, hold: Hold) {
  const { ctx } = k, cloth = CLOTHS[kind] ?? CLOTHS[0]!;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean);
  if (sitting) for (const side of [-1, 1]) k.line([[side * s * 0.1, s * 0.16], [side * s * 0.34, s * 0.26], [side * s * 0.36, s * 0.46]], INK, s * 0.13);
  else for (const side of [-1, 1]) k.line([[side * s * 0.12, s * 0.2], [side * s * 0.2, s * 0.46]], INK, s * 0.14);
  // the cloak flaps behind
  k.shape([[-s * 0.14, -s * 0.16], [-s * 0.52 - Math.sin(k.t * 9 + kind) * s * 0.08, s * 0.12], [-s * 0.18, s * 0.2]], cloth, INK, 2.4);
  k.shape([[-s * 0.26, s * 0.26], [-s * 0.17, -s * 0.18], [s * 0.17, -s * 0.18], [s * 0.26, s * 0.26]], cloth, INK, 2.8);
  k.line([[-s * 0.15, s * 0.02], [s * 0.15, s * 0.1]], "#d9b377", 3.4);
  k.shape([[-s * 0.21, -s * 0.14], [-s * 0.19, -s * 0.45], [0, -s * 0.58], [s * 0.19, -s * 0.45], [s * 0.21, -s * 0.14]], cloth, INK, 2.8);
  k.oval(0, -s * 0.29, s * 0.125, s * 0.125, "#2a1c12", INK, 1.6);
  k.shape([[-s * 0.13, -s * 0.24], [s * 0.13, -s * 0.24], [s * 0.1, -s * 0.13], [-s * 0.1, -s * 0.13]], "#c9a86a", INK, 1.6);
  for (const side of [-1, 1]) { k.glow(side * s * 0.055, -s * 0.31, s * 0.1, "90,190,255", 0.95); k.oval(side * s * 0.055, -s * 0.31, s * 0.028, s * 0.024, "#d8f4ff", INK, 0); }
  if (hold) {
    const hx = s * 0.18, hy = -s * 0.04;
    k.line([[s * 0.1, -s * 0.1], [hx, hy]], INK, s * 0.13);
    if (hold.tool === 0) maul(k, hx, hy, s, hold.angle);
    else if (hold.tool === 1) bombBall(k, hx + Math.cos(hold.angle) * s * 0.45, hy + Math.sin(hold.angle) * s * 0.45, s * 0.8, hold.angle, 0.8);
    else if (hold.tool === 2) blade(k, hx, hy, s, hold.angle);
    else bow(k, hx + Math.cos(hold.angle) * s * 0.14, hy + Math.sin(hold.angle) * s * 0.14, s * 0.85, hold.angle, hold.drawn ?? 0);
  }
  ctx.restore();
}

/** Where a thing lobbed from one place to another is, part of the way. */
const lob = (x0: number, y0: number, x1: number, y1: number, u: number, high: number): [number, number] => [lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(Math.PI * u) * high];

function blastAt(k: Kit<RideShow>, x: number, y: number, power: number) {
  const c = k.board.cell;
  k.shake(12 * power, 420); k.flash(0.5 * power); k.tone(64, 24, 0.9, "sawtooth", 0, 0.18 * power);
  k.puff(x, y, Math.round(28 * power), "214,160,84", c * 7 * power, c * 0.16, "chunk", 1, c * 10);
  k.puff(x, y, Math.round(20 * power), "255,170,70", c * 6 * power, c * 0.11, "spark", 0.55, c * 4);
  k.puff(x, y, Math.round(8 * power), "255,140,50", c * 1.6, c * 0.75, "glow", 0.45);
  k.puff(x, y, Math.round(9 * power), "150,110,70", c * 2.2, c * 0.6, "smoke", 1.3);
}

function ringOut(k: Kit<RideShow>, x: number, y: number, age: number, far: number, rgb: string) {
  const { ctx } = k, c = k.board.cell, u = age / 0.7;
  if (u < 0 || u > 1) return;
  ctx.strokeStyle = `rgba(${rgb},${1 - u})`; ctx.lineWidth = c * 0.26 * (1 - u) + 2;
  ctx.beginPath(); ctx.ellipse(x, y, c * (0.3 + u * far), c * (0.2 + u * far * 0.72), 0, 0, TAU); ctx.stroke();
}

/** When the apple was flung, for each ride (its passes list stands for it). */
const flung = new WeakMap<object, number>();

/** A shiny red apple with a leaf. */
function apple(k: Kit<RideShow>, x: number, y: number, r: number, turn: number) {
  if (r <= 0) return;
  const { ctx } = k;
  k.glow(x, y, r * 1.9, "255,120,90", 0.3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  ctx.beginPath(); ctx.moveTo(0, -r * 0.62);
  ctx.bezierCurveTo(r * 0.55, -r * 1.12, r * 1.25, -r * 0.55, r * 0.98, r * 0.2); ctx.bezierCurveTo(r * 0.8, r * 0.95, r * 0.3, r * 1.12, 0, r * 0.86);
  ctx.bezierCurveTo(-r * 0.3, r * 1.12, -r * 0.8, r * 0.95, -r * 0.98, r * 0.2); ctx.bezierCurveTo(-r * 1.25, -r * 0.55, -r * 0.55, -r * 1.12, 0, -r * 0.62);
  ctx.closePath(); ctx.fillStyle = "#e23b3b"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  k.oval(-r * 0.46, -r * 0.24, r * 0.17, r * 0.3, "rgba(255,255,255,.6)", INK, 0, 0.45);
  k.line([[0, -r * 0.62], [r * 0.1, -r * 1.12]], INK, r * 0.2);
  k.shape([[r * 0.1, -r * 0.92], [r * 0.45, -r * 1.3], [r * 0.85, -r * 1.12], [r * 0.5, -r * 0.84]], "#6cc04a", INK, 2);
  ctx.restore();
}

export const createRideView: Make = kitView<RideShow>("ride", "#ffab5e", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 2.4)), done = clamp((t - RIDE.back - 3.4) / 1.8);
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.58, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(150,90,30,0)"); edge.addColorStop(1, `rgba(120,66,18,${0.6 * up * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("omen")) { k.tone(36, 70, RIDE.pass, "sawtooth", 0, 0.14); k.shake(4, 2800); }
  // grains hopping on the ground
  const near = s.passes.some(p => t > p.from - 3 && t < p.from + 3);
  for (let i = 0; i < 70; i++) {
    const x = hash(i) * b.w, hop = near ? Math.abs(Math.sin(t * (9 + hash(i, 2) * 6) + i)) * (10 + hash(i, 3) * 40) : Math.abs(Math.sin(t * 3 + i)) * 4;
    k.oval(x, b.h - 6 - hash(i, 4) * 30 - hop, 2.6, 2.6, `rgba(255,214,140,${0.85 * up * (1 - done)})`, INK, 0);
  }
  const rise = up * (1 - done) * c * 0.75;
  const dune: [number, number][] = [[-10, b.h + 10]];
  for (let x = -10; x <= b.w + 40; x += 48) dune.push([x, b.h - rise - Math.sin(x * 0.009 + 2) * c * 0.3 * up]);
  dune.push([b.w + 40, b.h + 10]);
  k.shape(dune, "rgba(196,138,62,.92)", "#6e4a1a", 3);

  // the bait: a big red apple swinging from a rod stuck in the sand. Each click swings it wider, until it flies off
  // to one side and the worm turns after it
  if (t >= RIDE.omen && t < RIDE.pass + 0.6) {
    const size = Math.max(62, c * 1.15), foot = Math.min(b.h - c * 0.2, floor + c * 1.75), x0 = mid - size * 0.95;
    const bait = s.targets.find(x => x.id === "bait"), hits = bait ? 1 - bait.hp / bait.max : 0, grow = ease(clamp((t - RIDE.omen) / 0.35));
    const tip: [number, number] = [mid, foot - size * 1.55 * grow];
    const rod: [number, number][] = [[x0, foot + size * 0.2], [x0 + size * 0.12, foot - size * 0.75 * grow], [x0 + size * 0.45, foot - size * 1.4 * grow], tip];
    k.line(rod, INK, size * 0.13); k.line(rod, "#a8703a", size * 0.075);
    const swing = k.still ? 0 : Math.sin(t * 5.2) * (0.14 + hits * 0.75), long = size * 0.72;
    let ax = tip[0] + Math.sin(swing) * long, ay = tip[1] + Math.cos(swing) * long, spin = -swing;
    if (s.lured) {
      if (k.once("fling")) { flung.set(s.passes, t); k.tone(300, 1100, 0.4, "triangle", 0, 0.1); k.puff(ax, ay, 14, "255,220,150", c * 3, c * 0.1, "spark", 0.5); }
      const u = t - (flung.get(s.passes) ?? t);
      ax = tip[0] + long * 0.6 + u * b.w * 0.55; ay = tip[1] + long * 0.5 - u * size * 5 + u * u * size * 5; spin = u * 14;
    } else {
      k.line([tip, [ax, ay]], "#f4ead0", 2);
      if (t < RIDE.pass) k.hit("bait", ax, ay, size * 1.05, "Swing the apple");
    }
    apple(k, ax, ay, size * 0.36 * grow, spin);
    if (hits > 0 && k.once("swing:" + hits)) k.tone(380 + hits * 420, 620 + hits * 420, 0.12, "triangle", 0, 0.08);
  }

  // the sand bulges along the lanes it is about to take
  for (const p of s.passes) {
    if (t >= p.from || !p.rows.length) continue;
    const u = clamp(1 - (p.from - t) / 2.6), pulse = 0.5 + 0.5 * Math.sin(t * 12), dir = p.back ? -1 : 1, rows = p.rows.length;
    ctx.fillStyle = `rgba(255,170,70,${(0.08 + 0.14 * pulse) * u})`; ctx.fillRect(b.left - c * 0.3, b.top + p.rows[0]! * c, b.side + c * 0.6, rows * c);
    for (let j = 0; j < 7; j++) { const x = (((dir * t * 90 + j * (b.side / 6)) % (b.side + c)) + b.side + c) % (b.side + c); k.oval(b.left + x - c / 2, b.top + (p.rows[0]! + rows / 2) * c + Math.sin(j * 2.4) * rows * c * 0.3, c * 0.26 * u, c * 0.12 * u, "rgba(130,84,36,.55)", INK, 0); }
  }

  // ---- the worm ----
  const there = t >= RIDE.pass - 0.1 && s.passes.length > 0 && done < 1;
  const body = there ? rings(k, t) : [];
  const circling = s.lured && t > RIDE.pass + 3 && t < RIDE.back;
  if (there) {
    if (k.once("pass")) { k.tone(48, 32, 3, "sawtooth", 0, 0.22); k.tone(160, 60, 1.2, "square", 0.4, 0.05); }
    if (t >= RIDE.back && k.once("again")) { k.tone(48, 32, 3, "sawtooth", 0, 0.22); }
    const onScreen = body[0]!.x > -c * 2 && body[0]!.x < b.w + c * 2;
    if (onScreen && !circling && k.once("quake:" + Math.floor(t * 3))) k.shake(9, 340);
    ctx.save(); ctx.globalAlpha = circling ? 0.96 : 0.93; worm(k, body, t); ctx.restore();
    const head = body[0]!;
    if (!k.still && onScreen) {
      for (let j = 0; j < 3; j++) { const g = body[Math.floor(Math.random() * body.length)]!; k.puff(g.x, g.y + g.r * 0.8, 1, "230,180,108", c * 2.4, c * 0.32, "smoke", 0.7); }
      if (!circling) k.puff(head.x + Math.cos(head.a) * head.r * 0.6, head.y + (Math.random() - 0.5) * head.r * 2, 3, "200,140,68", c * 5, c * 0.14, "chunk", 0.7, c * 8);
    }
  }
  /** Where a rider sits just now: on top of its ring. */
  const seat = (i: number): [number, number] | null => {
    const g = body[SEATS[i]!];
    return g ? [g.x, g.y - g.r * 0.98] : null;
  };
  const size = c * 1.2;
  const astride = (i: number, hold: Hold) => {
    const at = seat(i);
    if (!at) return;
    const g = body[SEATS[i]!]!;
    // a rope from their hands to the ring ahead
    const ahead = body[SEATS[i]! - 1];
    if (ahead) k.line([[at[0], at[1] + size * 0.1], [ahead.x, ahead.y - ahead.r * 0.7]], "#e8d3a4", 2.4);
    rider(k, at[0], at[1] - size * 0.14 + Math.sin(t * 9 + i) * size * 0.04, size, i, true, clamp(Math.sin(g.a) * 0.4, -0.4, 0.4), hold);
  };

  // ---- riders ----
  for (const [i, m] of s.riders.entries()) {
    const gone = !s.lured && m.leap > 0 && t >= m.leap;
    if (!gone) {
      if (!there) continue;
      // still aboard: whoever is about to shoot has their weapon up
      const shot = s.shots.find(x => x.rider === i && t >= x.from - 0.5 && t < x.from + 0.25);
      const hold: Hold = shot ? (shot.bomb ? { tool: 1, angle: -2.1 } : { tool: 3, angle: Math.atan2(k.cy(shot.r) - (seat(i)?.[1] ?? 0), k.cx(shot.c) - (seat(i)?.[0] ?? 0)), drawn: clamp((t - shot.from + 0.5) / 0.5) }) : { tool: s.lured ? 3 : m.kind, angle: s.lured ? 0 : -1.9 };
      astride(i, hold);
      continue;
    }
    const tx = k.cx(m.c), ty = k.cy(m.r) - c * 0.2;
    if (m.down) {
      // knocked off their feet, tumbling away
      const u = (t - m.down) / 0.9;
      if (k.once("down:" + m.id)) { k.puff(tx, ty, 16, "230,180,108", c * 2.5, c * 0.3, "smoke", 0.8); k.tone(900, 260, 0.3, "triangle", 0, 0.08); }
      if (u < 1) { ctx.save(); ctx.globalAlpha = 1 - u * u; ctx.translate(tx + (i % 2 ? 1 : -1) * u * c * 3, ty - Math.sin(u * Math.PI) * c * 1.6 + u * c); ctx.rotate(u * 7 * (i % 2 ? 1 : -1)); rider(k, 0, 0, size, m.kind, false, 0, null); ctx.restore(); }
      continue;
    }
    const jump = clamp((t - m.leap) / RIDE.flight), from = seat(i) ?? [tx - c * 3, ty - c * 2];
    // at the end, the worm comes back for them
    const home = t - (RIDE.back + 0.4 + i * 0.28);
    if (home > 0) {
      const to = seat(i);
      if (home < 0.55 && to) { const [x, y] = lob(tx, ty, to[0], to[1], ease(home / 0.55), c * 1.8); rider(k, x, y, size, m.kind, false, -0.4, null); }
      else astride(i, { tool: m.kind, angle: -1.9 });
      continue;
    }
    if (jump < 1) {
      const [x, y] = lob(from[0], from[1], tx, ty, ease(jump), c * 2.2);
      rider(k, x, y, size, m.kind, false, (1 - jump) * -0.7, { tool: m.kind, angle: -1.9 });
      continue;
    }
    if (k.once("landed:" + m.id)) { k.puff(tx, ty + c * 0.4, 14, "230,180,108", c * 2.6, c * 0.3, "smoke", 0.7); k.tone(220, 90, 0.18, "square", 0, 0.06); }

    // their strikes
    const strike = s.strikes.find(x => x.rider === i && !x.off && t >= x.from && t < x.at + 0.9);
    let x = tx, y = ty + Math.sin(t * 3 + i) * c * 0.03, hold: Hold = { tool: m.kind, angle: m.kind === 3 ? 0 : -0.7 }, lean = 0;
    if (strike) {
      const u = clamp((t - strike.from) / (strike.at - strike.from)), age = t - strike.at, ax = k.cx(strike.c), ay = k.cy(strike.r);
      if (age < 0) {
        // the squares in danger pulse
        const pulse = 0.5 + 0.5 * Math.sin(t * (10 + u * 14));
        ctx.strokeStyle = `rgba(255,120,40,${0.35 + 0.6 * u * pulse})`; ctx.lineWidth = 3.4;
        for (const [r, col] of strike.cells) ctx.strokeRect(b.left + col * c + 4, b.top + r * c + 4, c - 8, c - 8);
      }
      if (k.once(`wind:${i}:${strike.from}`)) k.tone(260 + i * 70, 620 + i * 90, strike.at - strike.from, "triangle", 0, 0.05);
      if (m.kind === 0) {
        hold = { tool: 0, angle: age < 0 ? lerp(-0.6, -2.5, ease(u)) : lerp(-2.5, 1.1, clamp(age / 0.1)) };
        lean = age < 0 ? -0.3 * u : 0.35;
        y -= age < 0 ? Math.sin(u * Math.PI * 0.5) * c * 0.35 : 0;
        if (age >= 0) {
          if (k.once(`slam:${strike.from}`)) { blastAt(k, ax, ay, 0.9); k.shake(18, 550); k.tone(52, 20, 1.2, "sawtooth", 0, 0.22); }
          ringOut(k, ax, ay, age, 3.4, "255,226,160");
          ringOut(k, ax, ay, age - 0.16, 2.6, "255,160,70");
          // jagged cracks run out along the cross
          if (age < 0.9) for (const [r, col] of strike.cells) {
            const ex = k.cx(col), ey = k.cy(r);
            if (ex === ax && ey === ay) continue;
            const pts: [number, number][] = [[ax, ay]];
            for (let n = 1; n <= 4; n++) pts.push([lerp(ax, ex, n / 4) + (hash(n, r + col) - 0.5) * c * 0.34, lerp(ay, ey, n / 4) + (hash(r + col, n) - 0.5) * c * 0.34]);
            ctx.save(); ctx.globalAlpha = clamp((0.9 - age) / 0.5); k.line(pts, INK, 6); k.line(pts, "#ffd28a", 2.4); ctx.restore();
            if (k.once(`pillar:${strike.from}:${r}:${col}`)) k.puff(ex, ey, 6, "230,180,108", c * 3.4, c * 0.2, "chunk", 0.7, c * 12);
          }
        }
      } else if (m.kind === 1) {
        const thrown = clamp((u - 0.35) / 0.65);
        hold = thrown > 0 ? null : { tool: 1, angle: -2 - u * 3 };
        lean = thrown > 0 ? 0.3 : -0.25;
        if (thrown > 0 && age < 0) { const [px, py] = lob(tx + c * 0.2, ty - c * 0.4, ax, ay, thrown, c * 2.4); bombBall(k, px, py, c * 1.05, t * 11, 1 - thrown); }
        if (age >= 0 && k.once(`boom:${strike.from}`)) { blastAt(k, ax, ay, 1.4); for (const [r, col] of strike.cells) k.puff(k.cx(col), k.cy(r), 3, "255,150,60", c * 2.5, c * 0.3, "glow", 0.5); }
        ringOut(k, ax, ay, age, 3, "255,190,90");
      } else if (m.kind === 2) {
        const ends = strike.cells, first = ends[0] ?? [strike.r, strike.c], last = ends[ends.length - 1] ?? first;
        const x0 = k.cx(first[1]), y0 = k.cy(first[0]), x1 = k.cx(last[1]), y1 = k.cy(last[0]), dash = Math.atan2(y1 - y0, x1 - x0);
        if (u > 0.55 && age < 0) { const v = ease((u - 0.55) / 0.45); x = lerp(tx, x0, v); y = lerp(ty, y0, v) - Math.sin(Math.PI * v) * c; lean = -0.4; hold = { tool: 2, angle: -2.3 }; }
        else if (age < 0) hold = { tool: 2, angle: -0.5 + Math.sin(t * 16) * 0.2 };
        else {
          const v = ease(clamp(age / 0.24)), back = ease(clamp((age - 0.45) / 0.4));
          x = lerp(lerp(x0, x1, v), tx, back); y = lerp(lerp(y0, y1, v), ty, back) - Math.sin(Math.PI * back) * c;
          hold = { tool: 2, angle: dash + 0.4 }; lean = 0.45;
          if (k.once(`dash:${strike.from}`)) { k.shake(10, 300); k.flash(0.35); k.tone(2200, 500, 0.22, "sawtooth", 0, 0.1); k.tone(1500, 300, 0.2, "square", 0.08, 0.06); }
          // afterimages along the dash, and two crescents where it cut
          if (age < 0.45) for (let n = 1; n <= 3; n++) { ctx.save(); ctx.globalAlpha = 0.3 - n * 0.08; rider(k, lerp(x0, x1, clamp(v - n * 0.16)), lerp(y0, y1, clamp(v - n * 0.16)), size, 2, false, 0.45, null); ctx.restore(); }
          if (age < 0.8) {
            const fade = clamp((0.8 - age) / 0.45), nx = -Math.sin(dash), ny = Math.cos(dash);
            for (const side of [-1, 1]) {
              const bend = side * c * (0.55 + age * 0.7);
              const arc: [number, number][] = [];
              for (let n = 0; n <= 10; n++) { const w = (n / 10) * v, bulge = Math.sin((n / 10) * Math.PI) * bend; arc.push([lerp(x0, x1, w) + nx * bulge, lerp(y0, y1, w) + ny * bulge]); }
              k.line(arc, `rgba(120,200,255,${0.6 * fade})`, c * 0.22);
              k.line(arc, `rgba(255,255,255,${fade})`, c * 0.08);
            }
          }
          for (const [n, [r, col]] of strike.cells.entries()) if (age > n * 0.03 && k.once(`cut:${strike.from}:${n}`)) k.puff(k.cx(col), k.cy(r), 7, "255,240,200", c * 4, c * 0.1, "spark", 0.35);
        }
      } else {
        const aim = Math.atan2(ay - ty, ax - tx), loosed = u > 0.62;
        hold = { tool: 3, angle: loosed ? aim : lerp(0, -1.2, u), drawn: loosed ? 0 : u / 0.62 };
        lean = loosed ? 0.1 : -0.15;
        if (loosed && k.once(`loose:${strike.from}`)) { k.tone(700, 1600, 0.12, "square", 0, 0.06); k.tone(900, 1900, 0.1, "square", 0.09, 0.05); }
        for (const [n, [r, col]] of strike.cells.entries()) {
          const v = clamp((u - 0.62 - n * 0.02) / 0.32);
          if (v <= 0) continue;
          const ex = k.cx(col), ey = k.cy(r), [px, py] = lob(tx, ty - c * 0.2, ex, ey, v, c * (1.4 + n * 0.4)), [qx, qy] = lob(tx, ty - c * 0.2, ex, ey, Math.max(0, v - 0.05), c * (1.4 + n * 0.4));
          ctx.save(); ctx.globalAlpha = age < 0.55 ? 1 : clamp((0.9 - age) / 0.35);
          if (v < 1) k.line([[lob(tx, ty, ex, ey, Math.max(0, v - 0.28), c * (1.4 + n * 0.4))[0], lob(tx, ty - c * 0.2, ex, ey, Math.max(0, v - 0.28), c * (1.4 + n * 0.4))[1]], [qx, qy]], "rgba(255,236,190,.6)", 3);
          arrow(k, px, py, v < 1 ? Math.atan2(py - qy, px - qx) : Math.PI / 2.3 + (n - 1) * 0.25, c * 0.8);
          ctx.restore();
          if (v >= 1 && k.once(`stuck:${strike.from}:${n}`)) { k.puff(ex, ey, 12, "230,180,108", c * 3, c * 0.1, "chunk", 0.6, c * 9); k.shake(5, 160); k.tone(300, 110, 0.12, "square", 0, 0.07); }
          if (age >= 0) ringOut(k, ex, ey, age - n * 0.03, 1.1, "255,226,160");
        }
      }
    }
    rider(k, x, y, size, m.kind, false, lean, hold);
    k.hit(m.id, x, y, c * 1.6, "Knock the rider off");
  }

  // ---- shots from its back ----
  for (const shot of s.shots) {
    const age = t - shot.land;
    if (t < shot.from || age > 0.9) continue;
    const u = clamp((t - shot.from) / (shot.land - shot.from)), tx = k.cx(shot.c), ty = k.cy(shot.r);
    // where it left from: the rider's seat at the moment they let go
    const left = rings(k, shot.from)[SEATS[shot.rider]!];
    const x0 = left?.x ?? b.left - c, y0 = left ? left.y - left.r : b.top - c, high = c * (shot.bomb ? 2.8 : 1.3);
    if (k.once("shot:" + shot.id)) k.tone(shot.bomb ? 300 : 800, shot.bomb ? 520 : 1700, shot.bomb ? 0.35 : 0.12, "square", 0, 0.05);
    const [x, y] = lob(x0, y0, tx, ty, u, high), [px, py] = lob(x0, y0, tx, ty, Math.max(0, u - 0.04), high);
    if (age < 0) {
      // where it is coming down
      ctx.strokeStyle = `rgba(255,120,40,${0.4 + 0.5 * u})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.18, c * 0.12]); ctx.lineDashOffset = -t * c;
      ctx.beginPath(); ctx.arc(tx, ty, c * (shot.bomb ? 0.9 - u * 0.35 : 0.6 - u * 0.25), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    if (shot.stopped) {
      if (k.once("broke:" + shot.id)) { k.puff(x, y, 14, shot.bomb ? "214,160,84" : "240,220,180", c * 3, c * 0.12, "chunk", 0.7, c * 8); k.tone(1400, 300, 0.18, "triangle", 0, 0.08); }
      continue;
    }
    if (age < 0) {
      if (shot.bomb) bombBall(k, x, y, c, t * 9, 1 - u);
      else {
        const [qx, qy] = lob(x0, y0, tx, ty, Math.max(0, u - 0.16), high);
        k.line([[qx, qy], [px, py]], "rgba(255,236,190,.6)", 3);
        arrow(k, x, y, Math.atan2(y - py, x - px), c * 0.85);
      }
      k.hit(shot.id, x, y, c * (shot.bomb ? 1.1 : 0.95), shot.bomb ? "Shoot down the bomb" : "Break the arrow");
    } else if (shot.bomb) {
      if (k.once("boom:" + shot.id)) blastAt(k, tx, ty, 1.1);
      ringOut(k, tx, ty, age, 2.4, "255,190,90");
    } else {
      if (k.once("thud:" + shot.id)) { k.puff(tx, ty, 12, "230,180,108", c * 3, c * 0.1, "chunk", 0.6, c * 9); k.shake(5, 160); k.tone(300, 110, 0.12, "square", 0, 0.07); }
      ctx.save(); ctx.globalAlpha = clamp((0.9 - age) / 0.4); arrow(k, tx, ty, Math.PI / 2.4, c * 0.85); ctx.restore();
    }
  }
  // sand pouring off the board at the end
  if (t > RIDE.back + 2.4 && done < 1 && !k.still) for (let i = 0; i < 6; i++) k.puff(b.left + Math.random() * b.side, floor, 1, "230,180,108", c * 0.3, c * 0.08, "drop", 0.9, c * 12);
});
