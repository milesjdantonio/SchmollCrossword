// What the Sandworm's ride looks like: sand jumping, a thumper beating, a ringed worm as tall as three rows ploughing
// across the screen, hooded riders dropping off it with fused sand bombs and picks, and the dunes pouring away.
import type { Make } from "./custom-views";
import { RIDE, type RideShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const RIDE_CSS = markCss("grit", "background:radial-gradient(circle at 24% 30%,rgba(255,224,160,.95) 0 6%,transparent 8%),radial-gradient(circle at 70% 56%,rgba(150,100,40,.9) 0 7%,transparent 9%),radial-gradient(circle at 46% 76%,rgba(255,214,140,.9) 0 5%,transparent 7%),linear-gradient(165deg,rgba(214,162,84,.95),rgba(150,96,40,.96));box-shadow:inset 0 0 8px 2px rgba(92,58,20,.8)")
  + markCss("blast", "background:radial-gradient(ellipse,rgba(40,22,10,.95) 0 34%,rgba(130,76,28,.9) 52%,rgba(214,162,84,.75));box-shadow:inset 0 0 9px 3px rgba(255,160,70,.75)");

const SKIN = "#b87a42", DEEP = "#7a4a26", CLOTH = "#5c4a36";

// the worm: ringed segments from the tail forward, and a ring of teeth at its mouth
function worm(k: Kit<RideShow>, head: number, y: number, r: number, dir: number, t: number) {
  const n = 16, gap = r * 0.62;
  for (let i = n - 1; i >= 0; i--) {
    const x = head - dir * i * gap, yy = y + Math.sin(t * 7 - i * 0.7) * r * 0.12, size = r * (1 - (i / n) ** 2 * 0.55);
    if (x < -size * 2 || x > k.board.w + size * 2) continue;
    const g = k.ctx.createLinearGradient(0, yy - size, 0, yy + size);
    g.addColorStop(0, "#d99a58"); g.addColorStop(0.5, SKIN); g.addColorStop(1, DEEP);
    k.oval(x, yy, size * 0.6, size, g, INK, 3.4);
    k.line([[x - dir * size * 0.3, yy - size * 0.82], [x - dir * size * 0.44, yy], [x - dir * size * 0.3, yy + size * 0.82]], "rgba(92,54,26,.75)", 3);
    for (let j = 0; j < 3; j++) k.oval(x + (hash(i, j) - 0.5) * size * 0.7, yy + (hash(i, j + 5) - 0.5) * size * 1.4, size * 0.05, size * 0.04, "rgba(92,54,26,.6)", INK, 0);
  }
  const yy = y + Math.sin(t * 7) * r * 0.12, gape = 0.82 + Math.sin(t * 5) * 0.1;
  k.oval(head + dir * r * 0.32, yy, r * 0.46, r * gape, "#d99a58", INK, 3.4);
  k.oval(head + dir * r * 0.42, yy, r * 0.32, r * gape * 0.8, "#3a0e12", INK, 3);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + t * 0.6, ex = head + dir * r * 0.42 + Math.cos(a) * r * 0.3, ey = yy + Math.sin(a) * r * gape * 0.76;
    const ix = head + dir * r * 0.42 + Math.cos(a) * r * 0.13, iy = yy + Math.sin(a) * r * gape * 0.36;
    k.shape([[ex - Math.sin(a) * r * 0.05, ey + Math.cos(a) * r * 0.07], [ix, iy], [ex + Math.sin(a) * r * 0.05, ey - Math.cos(a) * r * 0.07]], "#f6ecd2", INK, 1.6);
  }
}

// a hooded rider with bright blue eyes
function rider(k: Kit<RideShow>, x: number, y: number, s: number, swing: number, tool: number) {
  k.line([[x - s * 0.12, y + s * 0.2], [x - s * 0.18, y + s * 0.46]], INK, s * 0.14); k.line([[x + s * 0.12, y + s * 0.2], [x + s * 0.18, y + s * 0.46]], INK, s * 0.14);
  k.shape([[x - s * 0.26, y + s * 0.26], [x - s * 0.16, y - s * 0.18], [x + s * 0.16, y - s * 0.18], [x + s * 0.26, y + s * 0.26]], CLOTH, INK, 2.6);
  k.line([[x - s * 0.14, y], [x + s * 0.14, y + s * 0.08]], "#8a6f4c", 3);
  k.shape([[x - s * 0.2, y - s * 0.14], [x - s * 0.18, y - s * 0.44], [x, y - s * 0.56], [x + s * 0.18, y - s * 0.44], [x + s * 0.2, y - s * 0.14]], "#7a6244", INK, 2.6);
  k.oval(x, y - s * 0.28, s * 0.12, s * 0.12, "#2a1c12", INK, 1.6);
  for (const side of [-1, 1]) { k.glow(x + side * s * 0.05, y - s * 0.3, s * 0.09, "90,190,255", 0.9); k.oval(x + side * s * 0.05, y - s * 0.3, s * 0.025, s * 0.022, "#bfe8ff", INK, 0); }
  if (tool < 0) return;
  const a = -1.9 + swing * 1.7, hx = x + s * 0.16, hy = y - s * 0.06, tx = hx + Math.cos(a) * s * 0.55, ty = hy + Math.sin(a) * s * 0.55;
  k.line([[hx, hy], [tx, ty]], INK, s * 0.11); k.line([[hx, hy], [tx, ty]], "#8a5a2c", s * 0.06);
  if (tool === 0) { k.line([[tx - Math.sin(a) * s * 0.22, ty + Math.cos(a) * s * 0.22], [tx, ty], [tx + Math.sin(a) * s * 0.22, ty - Math.cos(a) * s * 0.22]], INK, s * 0.13); k.line([[tx - Math.sin(a) * s * 0.2, ty + Math.cos(a) * s * 0.2], [tx, ty], [tx + Math.sin(a) * s * 0.2, ty - Math.cos(a) * s * 0.2]], "#b9c4cc", s * 0.07); }
  else if (tool === 1) k.shape([[tx - s * 0.14, ty - s * 0.1], [tx + s * 0.14, ty - s * 0.1], [tx + s * 0.1, ty + s * 0.14], [tx - s * 0.1, ty + s * 0.14]], "#b9c4cc", INK, 2.2);
  else k.shape([[tx - Math.sin(a) * s * 0.08, ty + Math.cos(a) * s * 0.08], [tx + Math.cos(a) * s * 0.34, ty + Math.sin(a) * s * 0.34], [tx + Math.sin(a) * s * 0.08, ty - Math.cos(a) * s * 0.08]], "#f2e6c8", INK, 2.2);
}

export const createRideView: Make = kitView<RideShow>("ride", "#ffab5e", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 2.4)), done = clamp((t - RIDE.back - 3) / 1.8);
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.58, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(150,90,30,0)"); edge.addColorStop(1, `rgba(120,66,18,${0.6 * up * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("omen")) { k.tone(36, 70, RIDE.pass, "sawtooth", 0, 0.14); k.shake(4, 2800); }
  // grains hopping on the ground
  const near = s.passes.some(p => t > p.from - 3 && t < p.from + 3);
  for (let i = 0; i < 90; i++) {
    const x = hash(i) * b.w, hop = near ? Math.abs(Math.sin(t * (9 + hash(i, 2) * 6) + i)) * (10 + hash(i, 3) * 40) : Math.abs(Math.sin(t * 3 + i)) * 4;
    k.oval(x, b.h - 6 - hash(i, 4) * 30 - hop, 2.6, 2.6, `rgba(255,214,140,${0.85 * up * (1 - done)})`, INK, 0);
  }
  const rise = up * (1 - done) * c * 0.75;
  const dune: [number, number][] = [[-10, b.h + 10]];
  for (let x = -10; x <= b.w + 40; x += 48) dune.push([x, b.h - rise - Math.sin(x * 0.009 + 2) * c * 0.3 * up]);
  dune.push([b.w + 40, b.h + 10]);
  k.shape(dune, "rgba(196,138,62,.92)", "#6e4a1a", 3);

  // the thumper
  if (t >= RIDE.omen && t < RIDE.pass) {
    const x = mid, y = Math.min(b.h - c * 0.9, floor + c * 1.1), beat = Math.abs(Math.sin(t * 7)), size = Math.max(62, c * 1.15);
    k.line([[x, y + size * 0.55], [x, y - size * 0.2]], INK, size * 0.3); k.line([[x, y + size * 0.55], [x, y - size * 0.2]], "#8a94a0", size * 0.2);
    const head = y - size * 0.5 + beat * size * 0.24;
    k.shape([[x - size * 0.34, head - size * 0.16], [x + size * 0.34, head - size * 0.16], [x + size * 0.26, head + size * 0.12], [x - size * 0.26, head + size * 0.12]], "#d9a441", INK, 3);
    for (const side of [-1, 1]) k.line([[x, y + size * 0.3], [x + side * size * 0.45, y + size * 0.6]], INK, size * 0.11);
    if (beat > 0.94 && k.once("beat:" + Math.floor(t * 7 / Math.PI))) { k.tone(120, 60, 0.12, "square", 0, 0.05); k.puff(x, y + size * 0.55, 8, "230,180,110", c * 2, c * 0.3, "smoke", 0.7); }
    if (!s.thumped) k.hit("thumper", x, y, size * 1.2, "Work the thumper");
    else k.glow(x, y, size, "150,255,200", 0.6);
  }

  // the worm's passes
  for (const [i, p] of s.passes.entries()) {
    const dir = p.back ? -1 : 1, rows = p.rows.length, y = b.top + (p.rows[0]! + rows / 2) * c, r = c * Math.max(0.72, rows * 0.52);
    const first = p.back ? b.left + b.side - c / 2 : b.left + c / 2;
    const head = first + dir * (t - p.from - RIDE.reach) / RIDE.step * c, tail = head - dir * 16 * r * 0.62;
    if (t < p.from) {
      // the sand bulges along its path
      const u = clamp(1 - (p.from - t) / 3), pulse = 0.5 + 0.5 * Math.sin(t * 12);
      ctx.fillStyle = `rgba(255,170,70,${(0.08 + 0.14 * pulse) * u})`; ctx.fillRect(b.left - c * 0.3, b.top + p.rows[0]! * c, b.side + c * 0.6, rows * c);
      for (let j = 0; j < 7; j++) { const x = ((dir > 0 ? t * 90 : -t * 90) + j * (b.side / 6)) % (b.side + c) ; k.oval(b.left + (x + b.side + c) % (b.side + c) - c / 2, y + Math.sin(j * 2.4) * rows * c * 0.3, c * 0.26 * u, c * 0.12 * u, "rgba(130,84,36,.55)", INK, 0); }
      continue;
    }
    if ((dir > 0 && tail > b.w + r) || (dir < 0 && tail < -r)) continue;
    if (k.once("pass:" + i)) { k.tone(48, 32, 3, "sawtooth", 0, 0.22); k.tone(160, 60, 1.2, "square", 0.4, 0.05); }
    if (k.once("quake:" + i + ":" + Math.floor(t * 3))) k.shake(11, 340);
    ctx.save(); ctx.globalAlpha = 0.93; worm(k, head, y, r, dir, t); ctx.restore();
    if (!k.still) for (let j = 0; j < 4; j++) k.puff(head - dir * Math.random() * r * 6, y + (Math.random() < 0.5 ? r : -r), 1, "230,180,108", c * 3, c * 0.35, "smoke", 0.8);
    if (!k.still) k.puff(head + dir * r * 0.6, y + (Math.random() - 0.5) * r * 2, 3, "200,140,68", c * 5, c * 0.14, "chunk", 0.7, c * 8);
  }

  // riders and their work
  for (const d of s.diggers) {
    const age = t - d.done, jump = clamp((t - d.from) / 0.6), tx = k.cx(d.c), ty = k.cy(d.r) - c * 0.18;
    if (age > 0.9) continue;
    const sx = tx + (hash(d.r, d.c) - 0.5) * c * 5, sy = b.top - c * 1.6;
    if (k.once("dig:" + d.id)) k.tone(520, 760, 0.2, "square", 0, 0.04);
    let x = lerp(sx, tx, jump), y = lerp(sy, ty, jump) - Math.sin(Math.PI * jump) * c * 1.2;
    if (d.chased) {
      if (k.once("chase:" + d.id)) { k.puff(x, y, 14, "230,180,108", c * 2.5, c * 0.3, "smoke", 0.7); k.tone(900, 260, 0.3, "triangle", 0, 0.07); }
      continue;
    }
    if (age > 0) { x += age * c * 4 * (d.c % 2 ? 1 : -1); y -= Math.abs(Math.sin(age * 9)) * c * 0.4; }
    ctx.save(); ctx.globalAlpha = clamp(1 - (age - 0.5) / 0.4);
    rider(k, x, y, c * 0.95, jump < 1 || age > 0 ? 0.3 : Math.abs(Math.sin(t * 9)), d.tool);
    ctx.restore();
    if (jump >= 1 && age < 0) {
      if (Math.abs(Math.sin(t * 9)) > 0.95 && k.once(`chip:${d.id}:${Math.floor(t * 9 / Math.PI)}`)) { k.puff(tx + c * 0.3, ty + c * 0.3, 5, "255,214,140", c * 2.4, c * 0.08, "chunk", 0.5, c * 9); k.tone(1500, 700, 0.06, "square", 0, 0.03); }
      ctx.strokeStyle = "rgba(255,214,140,.95)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tx, ty + c * 0.18, c * 0.52, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(age / -RIDE.dig)); ctx.stroke();
    }
    if (age < 0) k.hit(d.id, x, y, c * 1.15, "Chase the rider off");
  }
  for (const bm of s.bombs) {
    const age = t - bm.blow, land = clamp((t - bm.from) / 0.6), tx = k.cx(bm.c), ty = k.cy(bm.r);
    if (age > 0.7) continue;
    const x = lerp(tx - c * 2, tx, land), y = lerp(b.top - c * 1.6, ty, land) - Math.sin(Math.PI * land) * c * 1.5;
    if (age < 0) {
      if (k.once("bomb:" + bm.id)) k.tone(300, 500, 0.4, "square", 0, 0.05);
      const u = clamp((t - bm.from) / RIDE.fuse), pulse = 0.5 + 0.5 * Math.sin(t * (8 + u * 20));
      if (!bm.dud) { ctx.fillStyle = `rgba(255,90,30,${(0.08 + 0.18 * pulse) * u})`; ctx.fillRect(b.left + (bm.c - 1) * c, b.top + (bm.r - 1) * c, c * 3, c * 3); }
      if (bm.dud) { if (k.once("dud:" + bm.id)) { k.puff(x, y, 12, "200,210,220", c * 1.5, c * 0.3, "smoke", 0.9); k.tone(400, 90, 0.35, "triangle", 0, 0.08); } continue; }
      k.oval(x, y + c * 0.08, c * 0.34, c * 0.32, "#8a6a3a", INK, 3);
      k.line([[x - c * 0.2, y - c * 0.16], [x + c * 0.2, y - c * 0.16]], "#c9a86a", 4);
      const fuse: [number, number][] = [[x, y - c * 0.22], [x + c * 0.14 * (1 - u), y - c * (0.22 + 0.26 * (1 - u))], [x + c * 0.26 * (1 - u), y - c * (0.22 + 0.4 * (1 - u))]];
      k.line(fuse, INK, 4);
      const tip = fuse[2]!;
      k.glow(tip[0], tip[1], c * 0.26, "255,190,70", 0.95);
      if (!k.still) k.puff(tip[0], tip[1], 1, "255,220,130", c * 1.4, c * 0.06, "spark", 0.3, c * 5);
      k.hit(bm.id, x, y, c * 1.15, "Pull the fuse");
    } else if (!bm.dud && k.once("blow:" + bm.id)) {
      k.shake(14, 450); k.flash(0.6); k.tone(64, 24, 0.9, "sawtooth", 0, 0.2);
      k.puff(tx, ty, 34, "214,160,84", c * 7, c * 0.16, "chunk", 1, c * 10);
      k.puff(tx, ty, 18, "255,170,70", c * 6, c * 0.1, "spark", 0.5, c * 4);
      k.puff(tx, ty, 12, "224,176,104", c * 2.4, c * 0.6, "smoke", 1.4);
    }
    if (!bm.dud && age >= 0) { ctx.strokeStyle = `rgba(255,200,110,${1 - age / 0.7})`; ctx.lineWidth = c * 0.18; ctx.beginPath(); ctx.arc(tx, ty, c * (0.5 + age * 3), 0, TAU); ctx.stroke(); }
  }
  // sand pouring off the board at the end
  if (t > RIDE.back + 2.4 && done < 1 && !k.still) for (let i = 0; i < 6; i++) k.puff(b.left + Math.random() * b.side, floor, 1, "230,180,108", c * 0.3, c * 0.08, "drop", 0.9, c * 12);
});
