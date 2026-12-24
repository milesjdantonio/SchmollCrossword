// What the Fleet of the Deep looks like: the sea coming up over the board, seals swimming off with your letters,
// jellyfish with lightning between them, whales breaching, orcas surging along rows, and a blue whale bringing the tide.
import type { Make } from "./custom-views";
import { FLEET, type FleetShow, sealAt } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const FLEET_CSS = markCss("brine", "background:radial-gradient(circle at 30% 34%,rgba(220,255,255,.75) 0 9%,transparent 11%),radial-gradient(circle at 68% 62%,rgba(220,255,255,.6) 0 13%,transparent 15%),linear-gradient(180deg,rgba(60,190,210,.82),rgba(8,70,110,.92));box-shadow:inset 0 0 9px 2px rgba(150,240,255,.8)")
  + markCss("zap", "background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M15 2 6 13h5l-3 9 10-12h-5z' fill='%23fff8b0' stroke='%231b1626' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E\") center/78% no-repeat,radial-gradient(ellipse,rgba(120,210,255,.9),rgba(70,30,150,.94));box-shadow:inset 0 0 9px 3px rgba(190,240,255,.95)")
  + markCss("wash", "background:repeating-linear-gradient(170deg,rgba(120,230,240,.34) 0 5px,rgba(230,255,255,.5) 6px 7px,transparent 8px 12px);box-shadow:inset 0 0 0 2px rgba(90,210,230,.9)");

const AQUA = "#4fe3d0";

/** A spray of water thrown up. */
function splash(k: Kit<FleetShow>, x: number, y: number, power: number) {
  const c = k.board.cell;
  k.puff(x, y, Math.round(26 * power), "200,245,255", c * 4.5 * power, c * 0.16, "drop", 0.9, c * 10);
  k.puff(x, y, Math.round(8 * power), "220,250,255", c * 1.6, c * 0.4, "smoke", 0.9);
}

function seal(k: Kit<FleetShow>, x: number, y: number, s: number, face: number, tilt: number) {
  const { ctx } = k, coat = "#5d6f7e", belly = "#9fb2bf";
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1); ctx.rotate(tilt);
  k.shape([[-s * 0.55, 0], [-s * 0.86, -s * 0.24], [-s * 0.74, 0], [-s * 0.86, s * 0.2]], coat);
  k.shape([[-s * 0.6, -s * 0.05], [-s * 0.2, -s * 0.28], [s * 0.3, -s * 0.3], [s * 0.54, -s * 0.16], [s * 0.6, s * 0.02], [s * 0.36, s * 0.2], [-s * 0.2, s * 0.24], [-s * 0.6, s * 0.07]], coat);
  k.oval(s * 0.02, s * 0.1, s * 0.32, s * 0.09, belly, INK, 0);
  k.shape([[s * 0.04, s * 0.14], [-s * 0.14, s * 0.46], [s * 0.2, s * 0.22]], coat);
  k.oval(s * 0.36, -s * 0.13, s * 0.05, s * 0.06, INK, INK, 0); k.oval(s * 0.375, -s * 0.15, s * 0.018, s * 0.018, "#fff", INK, 0);
  k.oval(s * 0.62, -s * 0.02, s * 0.05, s * 0.04, INK, INK, 0);
  for (let i = -1; i <= 1; i++) k.line([[s * 0.52, s * 0.02 + i * s * 0.04], [s * 0.76, s * 0.03 + i * s * 0.11]], "#dfeaf0", 1.4);
  ctx.restore();
}

/** A whale seen from the side, nose first along +x. `blue` is the pale spotted giant. */
function whale(k: Kit<FleetShow>, x: number, y: number, len: number, angle: number, blue: boolean, tail: number) {
  const { ctx } = k, coat = blue ? "#3f6f96" : "#35566e", belly = blue ? "#bfe0ea" : "#d5e6ec";
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const L = len, H = len * 0.3;
  k.shape([[-L * 0.38, 0], [-L * 0.56, -H * 0.55 + tail * H * 0.2], [-L * 0.5, tail * H * 0.1], [-L * 0.57, H * 0.5 + tail * H * 0.2]], coat, INK, 3.4);
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, -H * 0.06);
  ctx.bezierCurveTo(-L * 0.12, -H * 0.56, L * 0.34, -H * 0.66, L * 0.5, -H * 0.06);
  ctx.bezierCurveTo(L * 0.44, H * 0.52, -L * 0.04, H * 0.5, -L * 0.42, H * 0.08);
  ctx.closePath(); ctx.fillStyle = coat; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(L * 0.48, H * 0.02); ctx.bezierCurveTo(L * 0.4, H * 0.44, -L * 0.04, H * 0.44, -L * 0.34, H * 0.12); ctx.quadraticCurveTo(L * 0.1, H * 0.16, L * 0.48, H * 0.02);
  ctx.fillStyle = belly; ctx.fill();
  for (let i = 0; i < 4; i++) k.line([[L * 0.36 - i * L * 0.06, H * (0.1 + i * 0.07)], [-L * 0.02 - i * L * 0.04, H * (0.16 + i * 0.06)]], "rgba(60,100,120,.55)", 1.6);
  k.shape([[L * 0.08, H * 0.14], [-L * 0.14, H * (0.78 + tail * 0.1)], [-L * 0.06, H * 0.24]], coat, INK, 3);
  k.oval(L * 0.31, -H * 0.06, H * 0.055, H * 0.065, INK, INK, 0); k.oval(L * 0.316, -H * 0.085, H * 0.018, H * 0.018, "#fff", INK, 0);
  k.line([[L * 0.49, H * 0.0], [L * 0.33, H * 0.12], [L * 0.22, H * 0.11]], INK, 2.4);
  if (blue) for (let i = 0; i < 26; i++) k.oval(-L * 0.3 + hash(i) * L * 0.6, -H * 0.36 + hash(i, 2) * H * 0.4, H * 0.025 + hash(i, 3) * H * 0.03, H * 0.02, "rgba(190,225,240,.4)", INK, 0);
  ctx.restore();
}

/** An orca swimming right (dir 1) or left (dir -1): mirrored, so its fin is always on top. */
function orca(k: Kit<FleetShow>, x: number, y: number, len: number, dir: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const L = len, H = len * 0.34;
  k.shape([[-L * 0.38, 0], [-L * 0.56, -H * 0.5], [-L * 0.48, 0], [-L * 0.56, H * 0.5]], "#151b26", INK, 2.8);
  k.shape([[-L * 0.02, -H * 0.36], [-L * 0.16, -H * 1.1], [L * 0.14, -H * 0.4]], "#151b26", INK, 2.8);
  k.shape([[-L * 0.42, -H * 0.08], [-L * 0.1, -H * 0.46], [L * 0.26, -H * 0.42], [L * 0.5, -H * 0.04], [L * 0.34, H * 0.3], [-L * 0.06, H * 0.38], [-L * 0.42, H * 0.08]], "#151b26", INK, 3);
  k.shape([[L * 0.46, H * 0.02], [L * 0.32, H * 0.27], [-L * 0.06, H * 0.33], [-L * 0.3, H * 0.12], [L * 0.04, H * 0.14], [L * 0.24, H * 0.06]], "#eef6fa", INK, 0);
  k.oval(L * 0.27, -H * 0.16, L * 0.075, H * 0.1, "#eef6fa", INK, 0, -0.3);
  k.oval(L * 0.34, -H * 0.04, H * 0.04, H * 0.045, "#8fd8ff", INK, 1);
  k.shape([[L * 0.06, H * 0.24], [-L * 0.08, H * 0.72], [-L * 0.1, H * 0.26]], "#151b26", INK, 2.4);
  ctx.restore();
}

function jelly(k: Kit<FleetShow>, x: number, y: number, s: number, beat: number) {
  const { ctx } = k, squash = 1 + Math.sin(beat) * 0.12;
  k.glow(x, y, s * 0.9, "255,150,230", 0.4);
  for (let i = -2; i <= 2; i++) {
    const pts: [number, number][] = [];
    for (let j = 0; j <= 5; j++) pts.push([x + i * s * 0.12 + Math.sin(beat * 1.3 + j + i) * s * 0.06 * j * 0.4, y + j * s * 0.12]);
    k.line(pts, "rgba(255,180,235,.85)", s * 0.045);
  }
  ctx.beginPath();
  ctx.moveTo(x - s * 0.38 / squash, y + s * 0.05);
  ctx.bezierCurveTo(x - s * 0.4 / squash, y - s * 0.52 * squash, x + s * 0.4 / squash, y - s * 0.52 * squash, x + s * 0.38 / squash, y + s * 0.05);
  for (let i = 3; i >= 0; i--) ctx.quadraticCurveTo(x - s * 0.285 + i * s * 0.19 / squash, y + s * 0.14, x - s * 0.38 / squash + i * s * 0.19 / squash, y + s * 0.05);
  ctx.closePath(); ctx.fillStyle = "rgba(226,110,200,.82)"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  k.oval(x - s * 0.12, y - s * 0.2, s * 0.09, s * 0.05, "rgba(255,255,255,.65)", INK, 0, -0.5);
  for (const side of [-1, 1]) k.oval(x + side * s * 0.1, y - s * 0.07, s * 0.04, s * 0.05, INK, INK, 0);
}

function trident(k: Kit<FleetShow>, x: number, y: number, s: number, lit: number) {
  const gold = lit > 0.5 ? "#fff0a8" : "#e8b83a";
  const parts: [number, number][][] = [[[x, y + s * 0.6], [x, y - s * 0.3]], [[x - s * 0.3, y - s * 0.56], [x - s * 0.3, y - s * 0.2], [x, y - s * 0.08], [x + s * 0.3, y - s * 0.2], [x + s * 0.3, y - s * 0.56]], [[x, y - s * 0.3], [x, y - s * 0.64]]];
  for (const p of parts) k.line(p, INK, s * 0.16);
  for (const p of parts) k.line(p, gold, s * 0.085);
  for (const dx of [-0.3, 0, 0.3]) k.shape([[x + dx * s, y - s * (dx ? 0.78 : 0.88)], [x + dx * s - s * 0.1, y - s * (dx ? 0.52 : 0.6)], [x + dx * s + s * 0.1, y - s * (dx ? 0.52 : 0.6)]], gold, INK, 2);
}

// a jagged bolt from one place to another: a soft wide light under a thin white core
function bolt(k: Kit<FleetShow>, x0: number, y0: number, x1: number, y1: number, seed: number, strength: number) {
  const c = k.board.cell, len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(4, Math.round(len / (c * 0.28))), pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, off = i === 0 || i === n ? 0 : (hash(seed + i, seed * 3 + 1) - 0.5) * c * 0.62;
    pts.push([lerp(x0, x1, u) - ((y1 - y0) / len) * off, lerp(y0, y1, u) + ((x1 - x0) / len) * off]);
  }
  k.line(pts, `rgba(120,200,255,${0.35 * strength})`, c * 0.3);
  k.line(pts, `rgba(150,225,255,${0.95 * strength})`, c * 0.11);
  k.line(pts, `rgba(255,255,255,${strength})`, c * 0.045);
  // forks
  for (let i = 2; i < pts.length - 1; i += 3) {
    const [x, y] = pts[i]!;
    k.line([[x, y], [x + (hash(seed, i) - 0.5) * c, y + (hash(i, seed) - 0.5) * c], [x + (hash(seed, i + 9) - 0.5) * c * 1.5, y + (hash(i + 9, seed) - 0.5) * c * 1.5]], `rgba(170,230,255,${0.7 * strength})`, c * 0.035);
  }
}

/** A letter something has made off with. */
function tile(k: Kit<FleetShow>, x: number, y: number, s: number, letter: string, tilt: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  k.shape([[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]], "#fbf6e8", INK, 2.6);
  ctx.fillStyle = INK; ctx.font = `800 ${Math.round(s * 0.66)}px system-ui,sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(letter, 0, s * 0.04);
  ctx.restore();
}

export const createFleetView: Make = kitView<FleetShow>("fleet", AQUA, k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 4)), drain = ease(clamp((t - s.blue.land - 0.8) / 2.2));
  if (k.once("omen")) { k.tone(82, 110, 2.4, "sine", 0, 0.14); k.tone(164, 123, 2, "triangle", 0.7, 0.07); }
  // the sea, up over the whole board (thin enough to read through), then draining away
  const level = lerp(b.h + 20, Math.max(8, b.top - c * 0.8), up * (1 - drain));
  const swell = (x: number, o = 0) => level + Math.sin(x * 0.017 + t * 2 + o) * c * 0.14 + Math.sin(x * 0.043 - t * 3 + o) * c * 0.07;
  const sea = ctx.createLinearGradient(0, level, 0, b.h);
  sea.addColorStop(0, "rgba(64,200,214,.3)"); sea.addColorStop(0.45, "rgba(14,104,150,.32)"); sea.addColorStop(1, "rgba(5,36,66,.72)");
  const surface: [number, number][] = [];
  for (let x = -10; x <= b.w + 20; x += 14) surface.push([x, swell(x)]);
  k.shape([...surface, [b.w + 20, b.h + 10], [-10, b.h + 10]], sea, INK, 0);
  k.line(surface, "rgba(215,252,255,.9)", 3.4);
  k.line(surface.map(([x]) => [x, swell(x, 1.8) + 10] as [number, number]), "rgba(150,235,245,.4)", 2);
  // shafts of light and bubbles under it
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) { const x = b.w * (i + 0.5) / 5 + Math.sin(t * 0.5 + i) * 60; k.shape([[x - 16, level], [x + 16, level], [x + 110, b.h], [x + 30, b.h]], "rgba(130,230,235,.05)", INK, 0); }
  ctx.restore();
  for (let i = 0; i < 40; i++) {
    const y = b.h - ((hash(i) * b.h + t * (40 + hash(i, 2) * 70)) % Math.max(1, b.h - level)), x = hash(i, 3) * b.w + Math.sin(t * 2 + i) * 8, r = 2 + hash(i, 4) * 5;
    if (y < level) continue;
    ctx.strokeStyle = "rgba(210,250,255,.55)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  }

  for (const sl of s.seals) {
    if (t < sl.from || t > sl.land + 0.5) continue;
    const y0 = k.cy(sl.r), face = sl.side ? -1 : 1, x = k.cx(sealAt(sl, t, s.size)), u = (t - sl.from) / FLEET.swim;
    if (k.once("seal:" + sl.id)) k.tone(380, 620, 0.25, "square", 0, 0.05);
    for (const [i, h] of sl.held.entries()) {
      if (k.once(`steal:${sl.id}:${i}`)) { splash(k, k.cx(h.c), y0, 0.5); k.tone(520, 900, 0.14, "triangle", 0, 0.08); }
    }
    if (sl.shooed) {
      // the ones it drops fly back to where they came from
      const v = clamp((t - sl.shooed) / 0.55);
      if (k.once("shoo:" + sl.id)) { splash(k, x, y0, 0.9); k.tone(700, 240, 0.3, "triangle", 0, 0.1); }
      if (v < 1) for (const h of sl.held.slice(1)) tile(k, lerp(k.cx(sealAt(sl, sl.shooed, s.size)) + face * c * 0.6, k.cx(h.c), ease(v)), y0 - Math.sin(v * Math.PI) * c * 1.1, c * 0.6, h.letter, v * TAU);
      const flee = x + face * (t - sl.shooed) * c * 4;
      if (v < 1) { ctx.save(); ctx.globalAlpha = 1 - v; seal(k, flee, y0 - v * c * 0.6, c * 1.05, face, -0.5); ctx.restore(); }
      if (sl.held[0] && v < 1) tile(k, flee + face * c * 0.7, y0 - c * 0.5 - v * c * 0.6, c * 0.5, sl.held[0].letter, 0.2);
      continue;
    }
    const y = y0 - Math.abs(Math.sin(u * Math.PI * 4)) * c * 0.45;
    const rising = Math.cos(u * Math.PI * 4) * Math.sign(Math.sin(u * Math.PI * 4));
    seal(k, x, y, c * 1.15, face, -rising * 0.4);
    sl.held.forEach((h, i) => {
      // taken letters ride on its nose, one on the next
      const v = clamp((t - h.at) / 0.3), tx = x + face * c * 0.72 + Math.sin(t * 9 + i) * c * 0.05 * (i + 1), ty = y - c * (0.45 + i * 0.5);
      tile(k, lerp(k.cx(h.c), tx, ease(v)), lerp(y0, ty, ease(v)) - Math.sin(v * Math.PI) * c * 0.5, c * 0.54, h.letter, Math.sin(t * 6 + i * 2) * 0.18);
    });
    if (Math.abs(Math.sin(u * Math.PI * 4)) < 0.2 && k.once(`hop:${sl.id}:${Math.round(u * 4)}`)) splash(k, x, y0, 0.4);
    k.hit(sl.id, x, y, c * 1.25, "Shoo the seal");
  }

  // jellyfish: they drift down, charge, and throw lightning to each other
  for (const j of s.jellies) {
    if (t < j.from || t > j.land + 0.9) continue;
    const u = clamp((t - j.from) / FLEET.settle), tx = k.cx(j.c), ty = k.cy(j.r), age = t - j.land;
    if (j.popped) { if (k.once("pop:" + j.id)) { k.puff(tx, lerp(level, ty, u), 16, "255,170,230", c * 2.5, c * 0.1, "drop", 0.6, c * 3); k.tone(900, 1500, 0.1, "sine", 0, 0.08); } continue; }
    const x = tx + Math.sin(t * 2 + j.r + j.c) * c * 0.5 * (1 - u), y = lerp(Math.max(c * 0.5, level - c), ty, ease(u));
    const charge = clamp((t - j.from - FLEET.settle) / (FLEET.charge - FLEET.settle));
    ctx.save(); ctx.globalAlpha = clamp(1 - (age - 0.4) * 2);
    k.glow(x, y, c * (0.8 + charge * 0.7), "120,210,255", 0.25 + charge * 0.6);
    jelly(k, x, y, c * 0.95, t * 6 + j.c);
    // sparks gathering round it
    if (charge > 0 && age < 0) for (let i = 0; i < 3; i++) {
      const a = hash(Math.floor(t * 14) + i, j.c + j.r) * TAU, rad = c * (0.48 + charge * 0.16);
      bolt(k, x + Math.cos(a) * c * 0.3, y + Math.sin(a) * c * 0.3, x + Math.cos(a) * rad, y + Math.sin(a) * rad, Math.floor(t * 18) + i * 7 + j.r, charge * 0.8);
    }
    ctx.restore();
    if (age < 0) k.hit(j.id, x, y, c * 1.05, "Pop the jellyfish");
  }
  for (const [i, arc] of s.arcs.entries()) {
    const age = t - arc.at;
    if (age > 4) continue;
    const x0 = k.cx(arc.a[1]), y0 = k.cy(arc.a[0]), x1 = k.cx(arc.b[1]), y1 = k.cy(arc.b[0]);
    if (k.once("zap:" + arc.at)) { k.shake(9, 450); k.flash(0.5); k.tone(2400, 140, 0.5, "sawtooth", 0, 0.09); k.tone(1800, 90, 0.7, "square", 0.08, 0.06); }
    if (age < 1.1) {
      const fade = clamp((1.1 - age) / 0.4);
      for (let n = 0; n < 2; n++) bolt(k, x0, y0, x1, y1, Math.floor(t * 22) * 5 + i * 31 + n * 97, fade * (n ? 0.6 : 1));
      if (!k.still && Math.random() < k.dt * 30) { const [r, col] = arc.cells[Math.floor(Math.random() * arc.cells.length)] ?? arc.a; k.puff(k.cx(col), k.cy(r), 4, "180,235,255", c * 4, c * 0.08, "spark", 0.35); }
    } else {
      // the squares it fried keep crackling
      for (const [r, col] of arc.cells) {
        const n = Math.floor(t * 9) + r * 17 + col * 5;
        if (hash(n, r) < 0.55) continue;
        bolt(k, k.cx(col) + (hash(n, 1) - 0.5) * c * 0.8, k.cy(r) + (hash(n, 2) - 0.5) * c * 0.8, k.cx(col) + (hash(n, 3) - 0.5) * c * 0.8, k.cy(r) + (hash(n, 4) - 0.5) * c * 0.8, n, clamp((4 - age) / 2) * 0.8);
      }
    }
  }

  for (const w of s.whales) {
    const u = (t - w.from) / (w.land - w.from), age = t - w.land;
    if (u < 0 || age > 1.1) continue;
    const x = k.cx(w.c + 1), y = k.cy(w.r + 1);
    if (k.once("whale:" + w.id)) { k.tone(160, 340, 1.3, "sine", 0, 0.12); k.tone(340, 130, 1, "sine", 1.1, 0.09); }
    if (age < 0) {
      // a great shadow under the squares, and its blowhole spouting
      ctx.fillStyle = `rgba(4,40,70,${0.2 + 0.25 * u})`; ctx.fillRect(b.left + w.c * c, b.top + w.r * c, c * 3, c * 3);
      k.oval(x, y, c * 1.5 * u, c * 0.75 * u, "rgba(2,24,46,.5)", INK, 0, Math.sin(t * 2) * 0.2);
      ctx.strokeStyle = `rgba(190,250,255,${0.9 * u})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.26, c * 0.18]); ctx.lineDashOffset = t * c; ctx.strokeRect(b.left + w.c * c + 2, b.top + w.r * c + 2, c * 3 - 4, c * 3 - 4); ctx.setLineDash([]);
      if (!k.still && Math.random() < k.dt * 12) k.puff(x, y, 2, "220,250,255", c * 2, c * 0.1, "drop", 0.6, c * 8);
      if (!w.turned) k.hit(w.id, x, y, c * 1.5, "Click the blowhole");
    } else {
      // up it comes, over, and down
      const v = clamp(age / 1), big = w.turned ? c * 2 : c * 4;
      ctx.save(); ctx.globalAlpha = clamp((1.1 - age) / 0.35);
      whale(k, x + lerp(-c * 1.3, c * 1.3, v), y - Math.sin(v * Math.PI) * c * (w.turned ? 1 : 2.2) + c * 0.4, big, lerp(-1.2, 1.2, v), false, Math.sin(t * 9));
      ctx.restore();
      if (k.once("breach:" + w.id)) { splash(k, x, y + c * 0.5, w.turned ? 0.8 : 2.2); k.shake(w.turned ? 5 : 13, w.turned ? 250 : 500); k.tone(70, 30, 0.9, "sawtooth", 0, w.turned ? 0.07 : 0.15); }
      if (v > 0.9 && k.once("down:" + w.id)) splash(k, x + c * 1.3, y + c * 0.4, w.turned ? 0.6 : 1.4);
    }
  }

  for (const o of s.orcas) {
    const age = t - o.land;
    if (t < o.from || age > 0.9) continue;
    const y = k.cy(o.r), dir = o.side ? -1 : 1, edge = o.side ? b.left + b.side : b.left, start = edge - dir * c * 1.6;
    if (k.once("orca:" + o.id)) k.tone(1100, 500, 0.5, "sine", 0, 0.08);
    if (o.turned) {
      if (k.once("turn:" + o.id)) { splash(k, start, y, 1); k.tone(420, 900, 0.4, "sine", 0, 0.09); }
    } else if (age < -0.25) {
      // it lines up at the end of the row, and the row shows where it will go
      const u = clamp((t - o.from) / (FLEET.surge - 0.25));
      ctx.fillStyle = `rgba(20,130,170,${0.12 + 0.2 * u})`; ctx.fillRect(b.left, y - c / 2, b.side, c);
      for (let i = 0; i < 4; i++) { const x = b.left + ((((t * 1.6 + i / 4) % 1) + 1) % 1) * b.side, at = dir > 0 ? x : b.left + b.side - (x - b.left); k.line([[at - dir * c * 0.2, y - c * 0.28], [at + dir * c * 0.08, y], [at - dir * c * 0.2, y + c * 0.28]], `rgba(200,250,255,${0.85 * u})`, 3.4); }
      const x = start - dir * (1 - ease(u)) * c * 3;
      orca(k, x, y + Math.sin(t * 8) * c * 0.08, c * 2.2, dir);
      if (!k.still && Math.random() < k.dt * 20) k.puff(x - dir * c, y, 2, "210,250,255", c * 2, c * 0.1, "drop", 0.5, c * 4);
      k.hit(o.id, x, y, c * 1.35, "Turn the orca");
    } else {
      // and through: a crest of water ahead of it carries the letters along
      const v = clamp((age + 0.25) / 0.8), x = lerp(start, edge + dir * (b.side + c * 2), ease(v)), crest = x + dir * c * 1.5;
      ctx.save(); ctx.globalAlpha = clamp((0.9 - age) / 0.3);
      k.shape([[crest - dir * c * 3, y + c * 0.55], [crest - dir * c * 1.2, y - c * 0.25], [crest - dir * c * 0.3, y - c * 0.85], [crest + dir * c * 0.45, y - c * 0.45], [crest + dir * c * 0.1, y - c * 0.35], [crest + dir * c * 0.5, y + c * 0.55]], "rgba(70,205,225,.82)", INK, 3);
      k.line([[crest - dir * c * 1.1, y - c * 0.3], [crest - dir * c * 0.3, y - c * 0.82], [crest + dir * c * 0.4, y - c * 0.47]], "#eaffff", 4);
      orca(k, x, y - Math.sin(v * Math.PI * 3) * c * 0.2, c * 2.4, dir);
      ctx.restore();
      if (!k.still) k.puff(crest, y - c * 0.4, 2, "220,250,255", c * 2.6, c * 0.11, "drop", 0.5, c * 6);
      if (k.once("surge:" + o.id)) { k.shake(10, 450); splash(k, edge, y, 1.1); k.tone(90, 40, 0.7, "sawtooth", 0, 0.13); }
    }
  }

  // the blue whale, and the trident that turns it aside
  const bw = s.blue, age = t - bw.land;
  if (t >= bw.from && age < 1.8) {
    const u = clamp((t - bw.from) / (bw.land - bw.from));
    if (k.once("blue")) { k.tone(110, 62, 2, "sine", 0, 0.18); k.tone(70, 140, 1.8, "sine", 1.8, 0.16); k.shake(5, 1500); }
    const aimX = bw.parted ? k.cx(bw.c + 1) : mid, aimY = bw.parted ? k.cy(bw.r + 1) : b.top + b.side / 2;
    const big = Math.max(b.side * 1.7, c * 8);
    if (age < 0) {
      // it swims across far below, turns, and rises
      const sx = lerp(-big, b.w + big * 0.2, clamp(u / 0.7));
      ctx.save(); ctx.globalAlpha = 0.34;
      if (u < 0.7) whale(k, sx, b.h - big * 0.14, big, -0.05, true, Math.sin(t * 2.4));
      else k.oval(aimX, aimY, b.side * 0.62 * ((u - 0.7) / 0.3), b.side * 0.42 * ((u - 0.7) / 0.3), "rgba(2,20,44,.9)", INK, 0);
      ctx.restore();
      const tx = mid, ty = Math.min(b.h - c, floor + c * 1.1), open = s.targets.find(x => x.id === "trident");
      const lit = bw.parted ? 1 : open ? 1 - open.hp / open.max : 0;
      k.glow(tx, ty, c * 1.4, "255,220,110", 0.3 + lit * 0.5 + 0.15 * Math.sin(t * 7));
      trident(k, tx, ty, c * 1.3, lit);
      if (!bw.parted) k.hit("trident", tx, ty, c * 1.4, "Turn the trident");
    } else {
      const v = clamp(age / 1.6), size = bw.parted ? big * 0.55 : big;
      // the tide: a wall of water crossing the board, taking each column as it reaches it
      const front = b.left + (age / FLEET.tide + 0.5) * c;
      if (!bw.parted && front < b.left + b.side + c * 3) {
        const top = b.top - c * 0.8, bottom = floor + c * 0.5, wave: [number, number][] = [[front - c * 4, bottom]];
        for (let i = 0; i <= 8; i++) wave.push([front - c * 0.9 + Math.sin((i / 8) * Math.PI) * c * 1.1 + Math.sin(t * 14 + i) * c * 0.12, lerp(top, bottom, i / 8)]);
        k.shape([[front - c * 4, top + c * 0.9], ...wave.slice(1), wave[0]!], "rgba(52,190,215,.62)", INK, 3.4);
        k.line(wave.slice(1), "#eaffff", c * 0.16);
        if (!k.still) for (let i = 0; i < 3; i++) k.puff(front, lerp(top, bottom, Math.random()), 1, "225,252,255", c * 3, c * 0.13, "drop", 0.5, c * 5);
      }
      const x = aimX + lerp(-b.side * 0.3, b.side * 0.35, v), y = aimY + c * 1.4 - Math.sin(v * Math.PI) * b.side * 0.55 + v * b.side * 0.3;
      ctx.save(); ctx.globalAlpha = 0.9 * clamp((1.8 - age) / 0.5); whale(k, x, y, size, lerp(-1.05, 1.0, v), true, Math.sin(t * 7)); ctx.restore();
      if (k.once("land")) {
        const whole = !bw.parted;
        k.shake(whole ? 22 : 11, 900); k.flash(whole ? 0.9 : 0.4); k.tone(46, 22, 1.8, "sawtooth", 0, whole ? 0.24 : 0.12);
        for (let i = 0; i < (whole ? 7 : 3); i++) splash(k, whole ? b.left + b.side * i / 6 : aimX + (i - 1) * c, aimY + (whole ? (i % 2 - 0.5) * b.side * 0.4 : 0), whole ? 2 : 1.2);
        if (bw.parted) k.line([[tx0(), floor], [aimX, aimY]], "#ffe27a", 8);
      }
      if (age > 0.9 && k.once("tail")) { splash(k, x + size * 0.3, y, 1.6); k.shake(7, 400); }
    }
    function tx0() { return mid; }
  }
});
