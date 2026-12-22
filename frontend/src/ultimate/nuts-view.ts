// What the Nut Meteor Shower looks like: squirrels on two wooden catapults, burning acorns, pinecones and walnuts that
// arc over and burst, leaves coming down, and one walnut far too big.
import type { Make } from "./custom-views";
import { NUTS, type NutShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const NUTS_CSS = markCss("shell", "background:linear-gradient(130deg,transparent 38%,rgba(214,158,88,.95) 39% 52%,transparent 53%),linear-gradient(40deg,transparent 56%,rgba(150,96,44,.95) 57% 70%,transparent 71%),radial-gradient(ellipse,rgba(96,58,24,.55),rgba(52,30,12,.8));box-shadow:inset 0 0 8px 2px rgba(255,178,90,.7)");

function squirrel(k: Kit<NutShow>, x: number, y: number, s: number, face: number, hop: number) {
  const fur = "#c8763a", pale = "#f0c48c";
  k.ctx.save();
  k.ctx.translate(x, y - Math.abs(Math.sin(hop * 7)) * s * 0.12); k.ctx.scale(face, 1);
  k.shape([[-s * 0.2, s * 0.2], [-s * 0.62, s * 0.08], [-s * 0.7, -s * 0.32], [-s * 0.46, -s * 0.58], [-s * 0.26, -s * 0.46], [-s * 0.42, -s * 0.26], [-s * 0.34, -s * 0.02]], fur);
  k.oval(0, 0, s * 0.22, s * 0.3, fur);
  k.oval(s * 0.06, s * 0.05, s * 0.11, s * 0.19, pale, INK, 0);
  k.shape([[s * 0.02, -s * 0.46], [s * 0.04, -s * 0.64], [s * 0.14, -s * 0.48]], fur);
  k.oval(s * 0.12, -s * 0.34, s * 0.19, s * 0.17, fur);
  k.oval(s * 0.18, -s * 0.38, s * 0.035, s * 0.045, INK, INK, 0);
  k.oval(s * 0.31, -s * 0.31, s * 0.035, s * 0.03, INK, INK, 0);
  k.line([[s * 0.1, -s * 0.06], [s * 0.3, -s * 0.12]], INK, s * 0.09);
  k.line([[s * 0.1, -s * 0.06], [s * 0.3, -s * 0.12]], fur, s * 0.05);
  k.ctx.restore();
}

// a wooden catapult: wheels, a frame, and the arm that swings over
function catapult(k: Kit<NutShow>, x: number, y: number, s: number, face: number, swing: number) {
  const wood = "#8a5a2c", dark = "#5a3818";
  const a = lerp(-2.7, -1.0, swing), px = x, py = y - s * 0.55;
  const tip: [number, number] = [px + Math.cos(a) * s * 1.05 * face, py + Math.sin(a) * s * 1.05];
  k.line([[x - s * 0.55, y - s * 0.1], [px, py], [x + s * 0.55, y - s * 0.1]], INK, s * 0.2);
  k.line([[x - s * 0.55, y - s * 0.1], [px, py], [x + s * 0.55, y - s * 0.1]], dark, s * 0.12);
  k.line([[px, py], tip], INK, s * 0.18);
  k.line([[px, py], tip], wood, s * 0.11);
  k.oval(tip[0], tip[1], s * 0.2, s * 0.13, dark, INK, 2.4, a * face);
  k.line([[x - s * 0.7, y - s * 0.08], [x + s * 0.7, y - s * 0.08]], INK, s * 0.22);
  k.line([[x - s * 0.7, y - s * 0.08], [x + s * 0.7, y - s * 0.08]], wood, s * 0.14);
  for (const side of [-1, 1]) { k.oval(x + side * s * 0.48, y, s * 0.2, s * 0.2, dark, INK, 3); k.oval(x + side * s * 0.48, y, s * 0.06, s * 0.06, "#c9a06a"); }
}

/** One nut: 0 an acorn, 1 a pinecone, 2 a walnut. */
function nut(k: Kit<NutShow>, x: number, y: number, s: number, kind: number, turn: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  if (kind === 0) {
    k.shape([[-s * 0.38, -s * 0.1], [s * 0.38, -s * 0.1], [s * 0.3, s * 0.28], [0, s * 0.56], [-s * 0.3, s * 0.28]], "#c9853c", INK, 3);
    k.shape([[-s * 0.46, -s * 0.08], [-s * 0.36, -s * 0.36], [0, -s * 0.46], [s * 0.36, -s * 0.36], [s * 0.46, -s * 0.08]], "#6e431c", INK, 3);
    k.line([[0, -s * 0.44], [s * 0.06, -s * 0.62]], INK, s * 0.1);
    for (let i = -2; i <= 2; i++) k.line([[i * s * 0.14, -s * 0.34], [i * s * 0.18, -s * 0.12]], "#43270f", 2);
  } else if (kind === 1) {
    k.oval(0, 0, s * 0.38, s * 0.52, "#7a4a22", INK, 3);
    for (let row = 0; row < 4; row++) for (let i = -1; i <= 1; i++) {
      const px = i * s * 0.22 + (row % 2) * s * 0.1, py = -s * 0.32 + row * s * 0.21;
      k.shape([[px - s * 0.12, py - s * 0.04], [px + s * 0.12, py - s * 0.04], [px, py + s * 0.14]], "#a8692f", INK, 1.6);
    }
  } else {
    k.oval(0, 0, s * 0.46, s * 0.46, "#a8743c", INK, 3.2);
    k.line([[0, -s * 0.45], [-s * 0.06, -s * 0.15], [s * 0.05, s * 0.15], [0, s * 0.45]], "#5e3a16", 3.4);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) k.line([[side * s * 0.1, -s * 0.26 + i * s * 0.24], [side * s * 0.34, -s * 0.2 + i * s * 0.2 + (hash(i, side) - 0.5) * s * 0.16]], "#70481d", 2.6);
  }
  ctx.restore();
}

export const createNutsView: Make = kitView<NutShow>("nutstorm", "#e0a25c", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side;
  const up = ease(clamp(t / 2)), after = clamp((t - NUTS.land - 0.8) / 1.5);
  const edge = ctx.createRadialGradient(b.left + b.side / 2, b.top + b.side / 2, b.side * 0.6, b.left + b.side / 2, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(74,42,16,0)"); edge.addColorStop(1, `rgba(64,34,10,${0.6 * up * (1 - after)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("omen")) { k.tone(180, 70, 1.6, "square", 0, 0.05); k.tone(90, 60, 2, "sawtooth", 0.3, 0.07); }
  // leaves shaken loose
  for (let i = 0; i < 22; i++) {
    const x = hash(i) * b.w + Math.sin(t * 1.3 + i) * 30, y = ((hash(i, 2) * b.h + t * (40 + hash(i, 3) * 60)) % (b.h + 40)) - 20;
    ctx.save(); ctx.globalAlpha = up * (1 - after); ctx.translate(x, y); ctx.rotate(t * (1 + hash(i, 4) * 2) + i);
    k.shape([[-9, 0], [0, -5], [9, 0], [0, 5]], i % 3 ? "#d9892f" : "#8fae3a", INK, 1.4);
    ctx.restore();
  }

  // the two catapults and their crews, rolled in from the sides
  const size = c * 1.25;
  const home = (side: number): [number, number] => [side ? Math.min(b.w - size, b.left + b.side + c * 1.5) : Math.max(size, b.left - c * 1.5), Math.min(b.h - size * 0.4, floor + c * 0.55)];
  for (const side of [0, 1]) {
    const [hx, hy] = home(side), face = side ? -1 : 1, x = lerp(side ? b.w + size : -size, hx, up);
    const last = s.nuts.filter(n => n.side === side).at(-1), since = last ? t - last.from : 99;
    ctx.save(); ctx.globalAlpha = 1 - after;
    catapult(k, x, hy, size, face, since < 0.18 ? since / 0.18 : clamp(1 - (since - 0.5) / 0.8));
    squirrel(k, x - face * size * 0.95, hy - size * 0.15, size * 0.75, face, since < 1 ? since : t * 0.25);
    ctx.restore();
  }

  for (const n of s.nuts) {
    const u = clamp((t - n.from) / (n.land - n.from)), age = t - n.land, span = n.giant ? Math.min(5, Math.round(b.side / c)) : 3;
    if (age > 1.2) continue;
    const tx = b.left + (n.c + span / 2) * c, ty = b.top + (n.r + span / 2) * c;
    const [hx, hy] = home(n.side), sx = hx, sy = hy - size * 1.5;
    const high = n.giant ? 0 : c * 3.2;
    // the giant drops from the sky; the rest are slung
    const x = n.giant ? tx + (1 - u) * c * 1.2 : lerp(sx, tx, u);
    const big = n.giant ? c * lerp(2.6, 3.8, u) : c * (0.95 + Math.sin(Math.PI * u) * 0.45);
    // the giant shoulders into view at the top at once, so there's something to click, then comes down
    const y = !n.giant ? lerp(sy, ty, u) - Math.sin(Math.PI * u) * high
      : u < 0.12 ? lerp(-big, big * 0.55, u / 0.12) : lerp(big * 0.55, ty, ((u - 0.12) / 0.88) ** 2);
    if (k.once("fling:" + n.id)) { k.tone(n.giant ? 320 : 220, n.giant ? 46 : 640, n.giant ? 3.9 : 0.35, "sawtooth", 0, 0.06); if (!n.giant) k.puff(sx, sy, 8, "210,180,140", c * 1.5, c * 0.25, "smoke", 0.6); }
    if (age < 0) {
      // where it'll burst
      const pulse = 0.5 + 0.5 * Math.sin(t * 13), shrink = n.cracked && n.giant ? c : 0;
      const bx = b.left + n.c * c + shrink, by = b.top + n.r * c + shrink, w = span * c - shrink * 2;
      if (!n.cracked || n.giant) {
        ctx.fillStyle = `rgba(214,120,40,${(0.1 + 0.14 * pulse) * u})`; ctx.fillRect(bx, by, w, w);
        ctx.strokeStyle = `rgba(255,196,110,${0.85 * u})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.3, c * 0.18]); ctx.lineDashOffset = -t * c * 1.6; ctx.strokeRect(bx + 2, by + 2, w - 4, w - 4); ctx.setLineDash([]);
        k.oval(tx, ty, w * 0.34 * u, w * 0.14 * u, "rgba(30,16,6,.35)", INK, 0);
      }
      if (n.cracked && !n.giant) {
        if (k.once("split:" + n.id)) { k.puff(x, y, 18, "176,116,60", c * 5, c * 0.16, "chunk", 1, c * 10); k.puff(x, y, 8, "255,220,150", c * 3, c * 0.1, "spark", 0.5); k.tone(520, 130, 0.25, "square", 0, 0.08); }
        continue;
      }
      // the fire is behind the nut and trails back the way it came: particles are drawn on top, so none start on it
      const vx = n.giant ? -c * 1.2 : tx - sx, vy = n.giant ? ty + c * 3 : ty - sy - Math.PI * Math.cos(Math.PI * u) * high, v = Math.hypot(vx, vy) || 1;
      k.glow(x, y, big * 0.95, "255,150,50", 0.8);
      if (!k.still) {
        const back = big * 0.68, tail = [x - (vx / v) * back, y - (vy / v) * back] as const;
        // no sparks of light off the giant: that many on one spot turn into a white ball of their own
        if (!n.giant && Math.random() < k.dt * 30) k.puff(tail[0], tail[1], 1, "255,150,50", c * 0.6, big * 0.16, "glow", 0.35);
        if (Math.random() < k.dt * 24) k.puff(tail[0], tail[1], 1, "90,70,60", c * 0.4, big * 0.22, "smoke", 0.8);
      }
      nut(k, x, y, big, n.giant ? 2 : n.kind, n.giant ? Math.sin(t * 3) * 0.18 : t * (n.side ? -6 : 6));
      if (n.giant && n.cracked) k.line([[x - big * 0.3, y - big * 0.3], [x, y], [x - big * 0.1, y + big * 0.38]], "#ffe2a0", 4);
      if (!n.giant || u > 0.08) k.hit(n.id, x, y, Math.max(66, big * 1.05), n.giant ? "Crack the giant walnut" : "Knock the nut down");
    } else if (k.once("burst:" + n.id)) {
      const whole = !n.cracked;
      k.shake(n.giant ? (whole ? 20 : 11) : whole ? 9 : 3, n.giant ? 800 : 350);
      if (n.giant) k.flash(whole ? 1 : 0.5);
      k.tone(n.giant ? 46 : 110, 24, n.giant ? 1.4 : 0.45, "sawtooth", 0, n.giant ? 0.22 : whole ? 0.12 : 0.05);
      const many = n.giant ? 70 : whole ? 26 : 6;
      k.puff(tx, ty, many, "164,104,50", c * (n.giant ? 9 : 5), c * 0.18, "chunk", 1.1, c * 11);
      k.puff(tx, ty, many / 2, "255,190,90", c * 6, c * 0.12, "spark", 0.6, c * 4);
      k.puff(tx, ty, n.giant ? 14 : 4, "150,120,90", c * 1.6, c * (n.giant ? 1 : 0.55), "smoke", 1.5);
    }
    // a ring of dust where it came down
    if (age >= 0 && age < 0.6 && (!n.cracked || n.giant)) { ctx.strokeStyle = `rgba(255,214,150,${0.8 * (1 - age / 0.6)})`; ctx.lineWidth = c * 0.2 * (1 - age / 0.6) + 1; ctx.beginPath(); ctx.arc(tx, ty, c * (0.6 + age * (n.giant ? 8 : 4)), 0, TAU); ctx.stroke(); }
  }
});
