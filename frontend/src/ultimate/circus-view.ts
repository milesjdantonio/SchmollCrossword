// What the Greatest Show looks like: red curtains and spotlights, lions leaping through burning hoops, popcorn
// cannons, a tightrope walker dropping things, fireworks over the board, and a man fired from a cannon at a net.
import type { Make } from "./custom-views";
import { SHOW, type CircusShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const CIRCUS_CSS = markCss("claw", "background:linear-gradient(112deg,transparent 22%,rgba(150,20,30,.95) 25% 31%,transparent 34%,transparent 45%,rgba(150,20,30,.95) 48% 54%,transparent 57%,transparent 68%,rgba(150,20,30,.95) 71% 77%,transparent 80%),radial-gradient(ellipse,rgba(70,30,30,.55),rgba(36,12,14,.8));box-shadow:inset 0 0 8px 2px rgba(255,110,80,.7)")
  + markCss("corn", "background:radial-gradient(circle at 28% 34%,#fff6d8 0 17%,#c8962f 19%,transparent 21%),radial-gradient(circle at 68% 30%,#ffe9a8 0 15%,#c8962f 17%,transparent 19%),radial-gradient(circle at 48% 66%,#fffaea 0 20%,#c8962f 22%,transparent 24%),radial-gradient(circle at 80% 74%,#ffe9a8 0 13%,#c8962f 15%,transparent 17%),radial-gradient(circle at 16% 76%,#fff3c8 0 14%,#c8962f 16%,transparent 18%),rgba(214,150,50,.86);box-shadow:inset 0 0 6px 2px rgba(150,96,20,.7)");

const RED = "#c92f3c", CREAM = "#fff1d6", GOLD = "#ffcf3f", BLUE = "#2f74c9";

function curtain(k: Kit<CircusShow>, side: number, open: number, t: number) {
  const { board: b } = k, w = Math.max(70, Math.min(170, b.left * 0.55)) + (1 - open) * b.w * 0.5;
  const x0 = side < 0 ? -10 : b.w + 10, dir = side < 0 ? 1 : -1;
  for (let i = 4; i >= 0; i--) {
    const a = x0 + dir * w * i / 5, z = x0 + dir * w * (i + 1.15) / 5, sway = Math.sin(t * 1.4 + i) * 7;
    const g = k.ctx.createLinearGradient(a, 0, z, 0);
    g.addColorStop(0, "#6e0f1c"); g.addColorStop(0.5, i % 2 ? "#b52a38" : RED); g.addColorStop(1, "#5a0a16");
    k.shape([[a, -10], [z, -10], [z + dir * sway, b.h * 0.55], [z - dir * 10 + dir * sway, b.h + 10], [a, b.h + 10]], g, INK, 2);
  }
  k.line([[x0 + dir * w * 0.2, b.h * 0.56], [x0 + dir * w, b.h * 0.6]], GOLD, 9);
}

function lion(k: Kit<CircusShow>, x: number, y: number, s: number, face: number, stretch: number) {
  const { ctx } = k, coat = "#e3a13c", mane = "#9a4a1a";
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  const tail: [number, number][] = [[-s * 0.5, 0], [-s * 0.82, -s * 0.12], [-s * 0.96, -s * 0.34]];
  k.line(tail, INK, s * 0.11); k.line(tail, coat, s * 0.06); k.oval(-s * 0.97, -s * 0.37, s * 0.08, s * 0.1, mane);
  for (const [lx, out] of [[-0.34, -1], [-0.2, -0.6], [0.2, 0.7], [0.32, 1]] as const) {
    const foot: [number, number] = [s * (lx + out * 0.2 * stretch), s * (0.42 - 0.14 * stretch)];
    k.line([[s * lx, s * 0.08], foot], INK, s * 0.14); k.line([[s * lx, s * 0.08], foot], coat, s * 0.085);
  }
  k.oval(-s * 0.08, 0, s * 0.46, s * 0.24, coat, INK, 3);
  const mx = s * 0.4, my = -s * 0.14;
  const pts: [number, number][] = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, rr = s * (i % 2 ? 0.28 : 0.38); pts.push([mx + Math.cos(a) * rr, my + Math.sin(a) * rr]); }
  k.shape(pts, mane, INK, 2.6);
  k.oval(mx + s * 0.03, my, s * 0.21, s * 0.21, coat, INK, 2.4);
  for (const side of [-1, 1]) k.oval(mx + s * 0.03 + side * s * 0.09, my - s * 0.06, s * 0.028, s * 0.038, INK, INK, 0);
  k.oval(mx + s * 0.04, my + s * 0.07, s * 0.13, s * 0.09, CREAM, INK, 1.6);
  k.shape([[mx, my + s * 0.02], [mx + s * 0.09, my + s * 0.02], [mx + s * 0.045, my + s * 0.08]], "#5a2416", INK, 1.2);
  k.oval(mx + s * 0.045, my + s * 0.125, s * 0.05, s * 0.035 * (1 + stretch), "#7a1420", INK, 1.4);
  ctx.restore();
}

function hoop(k: Kit<CircusShow>, x: number, y: number, r: number, front: boolean) {
  const { ctx } = k, from = front ? -Math.PI / 2 : Math.PI / 2, to = from + Math.PI;
  for (const [col, w] of [[INK, 11], [GOLD, 6]] as const) { ctx.beginPath(); ctx.ellipse(x, y, r * 0.34, r, 0, from, to); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
  for (let i = 0; i < 7; i++) {
    const a = from + (i + 0.5) / 7 * Math.PI, fx = x + Math.cos(a) * r * 0.34, fy = y + Math.sin(a) * r, h = r * (0.24 + 0.1 * Math.sin(k.t * 16 + i * 2.6));
    k.shape([[fx - r * 0.09, fy], [fx + Math.sin(k.t * 11 + i) * r * 0.06, fy - h], [fx + r * 0.09, fy]], i % 2 ? "#ffb02e" : "#ff6a2a", INK, 1.2);
  }
}

// a cannon on a painted carriage, pointing along `angle`
function cannon(k: Kit<CircusShow>, x: number, y: number, s: number, angle: number, kick: number, stripe: string) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.translate(-kick * s * 0.2, 0);
  k.shape([[-s * 0.45, -s * 0.28], [s * 0.7, -s * 0.2], [s * 0.7, s * 0.2], [-s * 0.45, s * 0.28]], stripe, INK, 3);
  for (let i = 0; i < 3; i++) k.shape([[-s * 0.28 + i * s * 0.32, -s * 0.26 + i * s * 0.02], [-s * 0.12 + i * s * 0.32, -s * 0.25 + i * s * 0.02], [-s * 0.12 + i * s * 0.32, s * 0.25 - i * s * 0.02], [-s * 0.28 + i * s * 0.32, s * 0.26 - i * s * 0.02]], CREAM, INK, 1.4);
  k.oval(s * 0.7, 0, s * 0.1, s * 0.24, GOLD, INK, 2.6);
  ctx.restore();
  k.oval(x, y + s * 0.34, s * 0.28, s * 0.28, "#8a5a2c", INK, 3);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; k.line([[x - Math.cos(a) * s * 0.26, y + s * 0.34 - Math.sin(a) * s * 0.26], [x + Math.cos(a) * s * 0.26, y + s * 0.34 + Math.sin(a) * s * 0.26]], GOLD, 3); }
  k.oval(x, y + s * 0.34, s * 0.07, s * 0.07, GOLD);
}

function performer(k: Kit<CircusShow>, x: number, y: number, s: number, suit: string, spin: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  for (const side of [-1, 1]) { k.line([[side * s * 0.08, s * 0.1], [side * s * 0.2, s * 0.42]], INK, s * 0.13); k.line([[side * s * 0.08, s * 0.1], [side * s * 0.2, s * 0.42]], suit, s * 0.08); k.line([[side * s * 0.1, -s * 0.12], [side * s * 0.38, -s * 0.26]], INK, s * 0.11); k.line([[side * s * 0.1, -s * 0.12], [side * s * 0.38, -s * 0.26]], suit, s * 0.065); }
  k.oval(0, -s * 0.02, s * 0.14, s * 0.2, suit, INK, 2.6);
  k.oval(0, -s * 0.32, s * 0.13, s * 0.13, "#f2c9a0", INK, 2.4);
  k.shape([[-s * 0.15, -s * 0.36], [0, -s * 0.5], [s * 0.15, -s * 0.36]], GOLD, INK, 2);
  ctx.restore();
}

export const createCircusView: Make = kitView<CircusShow>("circus", "#ff6a7a", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const open = ease(clamp((t - 1) / 2.2)), done = clamp((t - s.ball.land - 1) / 1.6);
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.6, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(60,8,30,0)"); edge.addColorStop(1, `rgba(46,6,30,${0.7 * clamp(t / 1.4) * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("fanfare")) [523, 659, 784, 1047, 784, 1047].forEach((f, i) => k.tone(f, f, 0.2, "square", 0.5 + i * 0.17, 0.05));
  // spotlights sweeping
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) { const x = b.w * (0.18 + i * 0.32), to = mid + Math.sin(t * (0.9 + i * 0.3) + i * 2) * b.w * 0.34; k.shape([[x - 8, -10], [x + 8, -10], [to + 90, b.h], [to - 90, b.h]], `rgba(255,236,170,${0.055 * (1 - done)})`, INK, 0); }
  ctx.restore();
  // bunting and bulbs
  ctx.save(); ctx.globalAlpha = open * (1 - done);
  for (let i = 0; i * 46 < b.w; i++) { const x = i * 46, sag = 12 + Math.sin(i * 0.9) * 8; k.shape([[x + 4, sag], [x + 42, sag], [x + 23, sag + 30]], [RED, CREAM, BLUE, GOLD][i % 4]!, INK, 2); const lit = (Math.floor(t * 4) + i) % 3 === 0; if (lit) k.glow(x + 23, sag - 4, 13, "255,230,140", 0.9); k.oval(x + 23, sag - 4, 4, 4, lit ? "#fff6c8" : "#a8884a", INK, 1.4); }
  ctx.restore();

  for (const l of s.lions) {
    const u = (t - l.from) / (l.land - l.from), age = t - l.land, y = k.cy(l.r);
    if (u < 0 || age > 0.8) continue;
    const face = l.side ? -1 : 1, start = l.side ? b.left + b.side + c * 2.4 : b.left - c * 2.4, stop = l.side ? b.left - c * 2.4 : b.left + b.side + c * 2.4;
    const a = l.side ? b.left + b.side + c * 0.55 : b.left - c * 0.55, z = l.side ? b.left - c * 0.55 : b.left + b.side + c * 0.55;
    if (k.once("lion:" + l.id)) { k.tone(120, 70, 0.9, "sawtooth", 0, 0.13); k.tone(190, 80, 0.6, "sawtooth", 0.15, 0.08); }
    ctx.fillStyle = `rgba(255,120,40,${0.08 + 0.1 * Math.abs(Math.sin(t * 9))})`;
    if (age < 0 && !l.tamed) ctx.fillRect(b.left, y - c / 2, b.side, c);
    ctx.save(); ctx.globalAlpha = clamp((0.8 - age) / 0.3);
    hoop(k, a, y, c * 0.8, false); hoop(k, z, y, c * 0.8, false);
    // it crouches, then leaps the row
    const p = clamp((u - 0.45) / 0.55), x = l.tamed ? lerp(start, a, 0.5) : u < 0.45 ? lerp(start, a - face * c * 0.6, ease(clamp(u / 0.4))) : lerp(a - face * c * 0.6, stop, p);
    const ly = y - (l.tamed || u < 0.45 ? 0 : Math.sin(Math.PI * p) * c * 0.45);
    lion(k, x, ly, c * 1.3, face, l.tamed || u < 0.45 ? 0 : 1);
    hoop(k, a, y, c * 0.8, true); hoop(k, z, y, c * 0.8, true);
    ctx.restore();
    if (l.tamed && k.once("tame:" + l.id)) { k.puff(x, ly, 18, "255,220,140", c * 3, c * 0.12, "spark", 0.6); k.tone(600, 900, 0.3, "triangle", 0, 0.08); }
    if (age < 0 && !l.tamed) k.hit(l.id, x, ly - c * 0.1, c * 1.4, "Crack the whip");
    if (age >= 0 && !l.tamed && k.once("pounce:" + l.id)) { k.shake(10, 380); k.tone(80, 34, 0.6, "sawtooth", 0, 0.16); for (let i = 0; i < 6; i++) k.puff(b.left + b.side * i / 5, y, 5, "255,140,60", c * 3, c * 0.12, "spark", 0.6, c * 4); }
  }

  for (const n of s.cannons) {
    const age = t - n.fire, u = clamp((t - n.from) / (n.fire - n.from)), tx = k.cx(n.c + 1), ty = k.cy(n.r + 1);
    if (t < n.from || age > 1.2) continue;
    const x = n.side ? Math.min(b.w - c, b.left + b.side + c * 1.7) : Math.max(c, b.left - c * 1.7), y = floor - c * 0.2, angle = Math.atan2(ty - y - c * 1.4, tx - x);
    if (k.once("cannon:" + n.id)) k.tone(200, 700, SHOW.load, "triangle", 0, 0.04);
    ctx.save(); ctx.globalAlpha = clamp((1.2 - age) / 0.4);
    cannon(k, x, y, c * 1.25, angle, age > 0 ? clamp(1 - age * 3) : 0, RED);
    ctx.restore();
    if (age < 0) {
      if (!n.jammed) { ctx.fillStyle = `rgba(255,220,120,${0.1 + 0.14 * u})`; ctx.fillRect(b.left + n.c * c, b.top + n.r * c, c * 3, c * 3); k.hit(n.id, x, y, c * 1.35, "Jam the cannon"); }
      else if (k.once("jam:" + n.id)) { k.puff(x, y, 16, "190,190,200", c * 2, c * 0.35, "smoke", 1); k.tone(160, 60, 0.4, "square", 0, 0.08); }
    } else {
      if (k.once("fire:" + n.id)) {
        k.shake(n.jammed ? 3 : 9, 300); k.tone(n.jammed ? 160 : 72, 28, 0.5, "sawtooth", 0, n.jammed ? 0.05 : 0.15);
        k.puff(x + Math.cos(angle) * c, y + Math.sin(angle) * c, 14, "255,240,200", c * 3, c * 0.35, "smoke", 0.7);
      }
      const v = clamp(age / 0.45), many = n.jammed ? 5 : 44;
      if (v < 1) for (let i = 0; i < many; i++) {
        const px = lerp(x, tx + (hash(i) - 0.5) * c * 2.6, v), py = lerp(y, ty + (hash(i, 2) - 0.5) * c * 2.6, v) - Math.sin(Math.PI * v) * c * (0.8 + hash(i, 3));
        k.oval(px, py, c * 0.1, c * 0.09, i % 3 ? "#fff6d8" : "#ffd45e", INK, 1.6);
        k.oval(px + c * 0.07, py - c * 0.05, c * 0.07, c * 0.07, "#fffaea", INK, 1.4);
      } else if (k.once("popped:" + n.id)) k.puff(tx, ty, n.jammed ? 6 : 28, "255,240,190", c * 4, c * 0.13, "chunk", 0.9, c * 9);
    }
  }

  // the tightrope, high over the board
  if (t > SHOW.drops[0]! - 1.6 && t < SHOW.drops.at(-1)! + SHOW.fall + 1.4) {
    const y = Math.max(c * 1.1, b.top - c * 0.9), a = ease(clamp((t - SHOW.drops[0]! + 1.6) / 1)), walk = b.left + ((Math.sin(t * 0.9) + 1) / 2) * b.side;
    ctx.save(); ctx.globalAlpha = a;
    k.line([[-10, y - c * 0.5], [walk, y + c * 0.12], [b.w + 10, y - c * 0.5]], INK, 5); k.line([[-10, y - c * 0.5], [walk, y + c * 0.12], [b.w + 10, y - c * 0.5]], CREAM, 2);
    const tip = Math.sin(t * 4) * 0.16;
    performer(k, walk, y - c * 0.42, c, BLUE, tip);
    k.line([[walk - c * 1.2, y - c * 0.55 - tip * c * 2], [walk + c * 1.2, y - c * 0.55 + tip * c * 2]], INK, 5);
    ctx.restore();
  }
  for (const d of s.drops) {
    const u = (t - d.from) / (d.land - d.from), age = t - d.land, tx = k.cx(d.c), ty = k.cy(d.r);
    if (u < 0 || age > 0.5) continue;
    const y = lerp(Math.max(c * 0.6, b.top - c * 1.2), ty, u * u), x = tx + Math.sin(u * 5 + d.c) * c * 0.5 * (1 - u), spin = t * 7;
    if (k.once("drop:" + d.id)) k.tone(900, 260, SHOW.fall, "sine", 0, 0.06);
    if (d.caught) { if (k.once("catch:" + d.id)) { k.puff(x, y, 14, "255,230,150", c * 2.5, c * 0.1, "spark", 0.5); k.tone(880, 1320, 0.15, "triangle", 0, 0.08); } continue; }
    if (age < 0) {
      k.oval(tx, ty, c * 0.34 * u, c * 0.18 * u, "rgba(30,8,14,.45)", INK, 0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
      if (d.thing === 0) { k.oval(0, c * 0.14, c * 0.17, c * 0.24, CREAM, INK, 2.6); k.shape([[-c * 0.06, -c * 0.34], [c * 0.06, -c * 0.34], [c * 0.09, -c * 0.04], [-c * 0.09, -c * 0.04]], RED, INK, 2); }
      else if (d.thing === 1) { k.oval(0, 0, c * 0.3, c * 0.3, BLUE, INK, 3); k.shape([[0, -c * 0.22], [c * 0.07, -c * 0.06], [c * 0.22, 0], [c * 0.07, c * 0.07], [0, c * 0.22], [-c * 0.07, c * 0.07], [-c * 0.22, 0], [-c * 0.07, -c * 0.06]], GOLD, INK, 1.4); }
      else { k.shape([[-c * 0.3, c * 0.1], [c * 0.3, c * 0.1], [c * 0.22, c * 0.24], [-c * 0.22, c * 0.24]], "#2a2430", INK, 2.4); k.shape([[-c * 0.18, c * 0.12], [-c * 0.16, -c * 0.3], [c * 0.16, -c * 0.3], [c * 0.18, c * 0.12]], "#2a2430", INK, 2.4); k.line([[-c * 0.17, c * 0.02], [c * 0.17, c * 0.02]], RED, 5); }
      ctx.restore();
      k.hit(d.id, x, y, c * 1.05, "Catch it");
    } else if (k.once("thud:" + d.id)) { k.shake(6, 250); k.tone(130, 50, 0.3, "square", 0, 0.1); k.puff(tx, ty, 14, "255,210,140", c * 3.5, c * 0.12, "chunk", 0.7, c * 9); }
  }

  for (const r of s.rockets) {
    const u = (t - r.from) / (r.burst - r.from), age = t - r.burst, tx = k.cx(r.c), ty = k.cy(r.r);
    if (u < 0 || age > 0.9) continue;
    const sx = tx + (hash(r.r, r.c) - 0.5) * c * 7, y = lerp(b.h + 20, ty, ease(u)), x = lerp(sx, tx, u) + Math.sin(u * 9) * c * 0.2 * (1 - u);
    if (k.once("rocket:" + r.id)) k.tone(400, 1500, SHOW.climb * 0.8, "sine", 0, 0.035);
    if (r.snuffed) { if (k.once("snuff:" + r.id)) { k.puff(x, y, 10, "200,200,215", c * 1.4, c * 0.3, "smoke", 0.8); k.tone(300, 80, 0.25, "square", 0, 0.05); } continue; }
    if (age < 0) {
      ctx.strokeStyle = "rgba(255,220,140,.8)"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(tx, ty, c * (0.62 - u * 0.22), 0, TAU); ctx.stroke();
      if (!k.still) k.puff(x, y + c * 0.3, 2, "255,200,100", c * 1.2, c * 0.08, "spark", 0.4, c * 3);
      k.shape([[x, y - c * 0.34], [x + c * 0.13, y - c * 0.08], [x + c * 0.11, y + c * 0.26], [x - c * 0.11, y + c * 0.26], [x - c * 0.13, y - c * 0.08]], [RED, BLUE, GOLD][r.c % 3]!, INK, 2.6);
      k.hit(r.id, x, y, c * 0.95, "Snuff the rocket");
    } else {
      if (k.once("boom:" + r.id)) { k.flash(0.25); k.shake(4, 180); k.tone(160, 50, 0.4, "sawtooth", 0, 0.09); }
      const hue = ["255,110,130", "110,200,255", "255,215,90"][r.c % 3]!, reach = c * 1.3 * ease(clamp(age / 0.5)), a = clamp(1 - age / 0.9);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; k.line([[tx + Math.cos(an) * reach * 0.55, ty + Math.sin(an) * reach * 0.55 + age * age * c], [tx + Math.cos(an) * reach, ty + Math.sin(an) * reach + age * age * c]], `rgba(${hue},${a})`, 3.4); }
      ctx.restore();
      k.glow(tx, ty, reach, hue, a * 0.6);
    }
  }

  // the human cannonball, and the net
  const bl = s.ball, age = t - bl.land;
  if (t >= bl.from && age < 1.4) {
    const u = clamp((t - bl.from) / (bl.land - bl.from)), sx = Math.max(c * 1.2, b.left - c * 2.2), sy = floor + c * 0.2;
    const aim = bl.netted ? [k.cx(bl.c + 1), k.cy(bl.r + 1)] : [mid, b.top + b.side / 2];
    const lit = clamp(u / 0.42), fired = u > 0.42;
    if (k.once("drum")) for (let i = 0; i < 18; i++) k.tone(90, 70, 0.07, "square", i * 0.09, 0.04);
    cannon(k, sx, sy, c * 1.9, -1.0, fired ? clamp(1 - (u - 0.42) * 6) : 0, BLUE);
    if (!fired) {
      k.glow(sx - c * 0.7, sy - c * 0.1, c * (0.2 + 0.2 * Math.random()), "255,200,80", 1);
      performer(k, sx + c * 0.8, sy - c * 1.2, c * 0.9, RED, 0.9);
      ctx.strokeStyle = "rgba(255,214,120,.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sx, sy, c * 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - lit)); ctx.stroke();
    } else if (k.once("bang")) { k.shake(12, 500); k.flash(0.6); k.tone(56, 24, 1, "sawtooth", 0, 0.2); k.puff(sx + c, sy - c * 1.4, 24, "255,230,190", c * 4, c * 0.6, "smoke", 1.2); }
    // the net
    const nx = Math.min(b.w - c * 1.8, b.left + b.side + c * 1.9), ny = floor - c * 0.3, open = s.targets.find(x => x.id === "net"), raised = bl.netted ? 1 : open ? 1 - open.hp / open.max : 0;
    const top = ny + c * 0.7 - raised * c * 1.5;
    for (const side of [-1, 1]) { k.line([[nx + side * c * 0.95, ny + c * 1.1], [nx + side * c * 0.95, top]], INK, 9); k.line([[nx + side * c * 0.95, ny + c * 1.1], [nx + side * c * 0.95, top]], GOLD, 4); }
    for (let i = 0; i <= 6; i++) { const x = nx - c * 0.95 + i * c * 0.317; k.line([[x, top], [x + Math.sin(i) * 3, top + c * 0.55]], CREAM, 2); }
    for (let j = 0; j <= 3; j++) k.line([[nx - c * 0.95, top + j * c * 0.18], [nx, top + j * c * 0.18 + c * 0.14], [nx + c * 0.95, top + j * c * 0.18]], CREAM, 2);
    if (age < 0 && !bl.netted) k.hit("net", nx, ny + c * 0.2, c * 1.5, "Raise the net");
    if (fired && age < 0) {
      const v = clamp((u - 0.42) / 0.58), x = lerp(sx + c, aim[0]!, v), y = lerp(sy - c * 1.4, aim[1]!, v) - Math.sin(Math.PI * v) * c * 4;
      if (!k.still) k.puff(x, y, 2, "255,200,110", c, c * 0.16, "glow", 0.5);
      performer(k, x, y, c * 1.3, RED, t * 11);
    } else if (age >= 0) {
      if (k.once("land")) {
        const whole = !bl.netted;
        k.shake(whole ? 22 : 9, 800); k.flash(whole ? 1 : 0.35); k.tone(44, 20, 1.6, "sawtooth", 0, whole ? 0.25 : 0.1);
        for (let i = 0; i < 6; i++) k.puff(whole ? b.left + b.side * i / 5 : aim[0]!, aim[1]!, whole ? 16 : 5, ["255,110,130", "110,200,255", "255,215,90"][i % 3]!, c * 7, c * 0.12, "chunk", 1.4, c * 6);
        if (whole) k.puff(mid, b.top + b.side / 2, 24, "255,220,180", c * 6, c * 0.6, "smoke", 1.4);
      }
      const v = clamp(age / 0.8), to = bl.netted ? [nx, top] : [aim[0]!, aim[1]!];
      performer(k, lerp(aim[0]!, to[0]!, v), lerp(aim[1]!, to[1]!, v) - Math.sin(Math.PI * v) * c, c * 1.2, RED, bl.netted ? (1 - v) * 6 : 0);
    }
  }
  // confetti for the bow
  if (age > 0 && age < 2 && !k.still) for (let i = 0; i < 3; i++) k.puff(Math.random() * b.w, 0, 1, ["255,110,130", "110,200,255", "255,215,90", "150,230,140"][Math.random() * 4 | 0]!, c * 1.5, c * 0.12, "chunk", 2.4, c * 4);
  curtain(k, -1, open * (1 - done), t);
  curtain(k, 1, open * (1 - done), t);
});
