// What the Last Chapter looks like: a dark library by candlelight, books flying off the shelves, ink pouring down the
// rows under a flying quill, violet ghost hands taking words into books that snap shut, and one book over everything.
import type { Make } from "./custom-views";
import { CHAPTER, type ChapterShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss } from "./kit";

export const CHAPTER_CSS = markCss("ink", "background:radial-gradient(circle at 36% 40%,#12081f 0 30%,transparent 31%),radial-gradient(circle at 70% 66%,#160a26 0 24%,transparent 25%),radial-gradient(circle at 74% 24%,#1b0d30 0 11%,transparent 12%),radial-gradient(ellipse,rgba(30,12,52,.94),rgba(14,6,26,.97));box-shadow:inset 0 0 9px 2px rgba(150,100,220,.75)");

const PAPER = "#f2e6c8", VIOLET = "#c9a6ff", COVERS = ["#7a2f3a", "#2f5a4a", "#3b3f7a", "#7a5a24"];

// a book flapping like a bird: two covers about a spine, pages fanned
function flap(k: Kit<ChapterShow>, x: number, y: number, s: number, open: number, colour: string, tilt: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  for (const side of [-1, 1]) {
    const lift = -open * s * 0.45;
    k.shape([[0, -s * 0.26], [side * s * 0.62, -s * 0.34 + lift], [side * s * 0.62, s * 0.24 + lift], [0, s * 0.32]], colour, INK, 2.4);
    k.shape([[0, -s * 0.2], [side * s * 0.52, -s * 0.27 + lift * 0.9], [side * s * 0.52, s * 0.16 + lift * 0.9], [0, s * 0.24]], PAPER, INK, 1.6);
    for (let i = 0; i < 3; i++) k.line([[side * s * 0.12, -s * 0.08 + i * s * 0.1 + lift * 0.2], [side * s * 0.42, -s * 0.13 + i * s * 0.1 + lift * 0.75]], "rgba(90,70,40,.6)", 1.2);
  }
  ctx.restore();
}

function candle(k: Kit<ChapterShow>, x: number, y: number, s: number, gutter: number, seed: number) {
  k.shape([[x - s * 0.14, y], [x + s * 0.14, y], [x + s * 0.12, y - s * 0.6], [x - s * 0.12, y - s * 0.6]], "#e9dcc0", INK, 2.2);
  k.line([[x - s * 0.08, y - s * 0.55], [x - s * 0.1, y - s * 0.32]], "#cbbd9c", 3);
  const flick = (Math.sin(k.t * 17 + seed) * 0.5 + Math.sin(k.t * 29 + seed * 3) * 0.5) * gutter, h = s * (0.34 - gutter * 0.12) * (1 + flick * 0.35), lean = flick * s * 0.14;
  k.glow(x, y - s * 0.8, s * 1.3, "255,190,90", 0.35 * (1 - gutter * 0.5));
  k.shape([[x, y - s * 0.6], [x - s * 0.09, y - s * 0.72], [x + lean, y - s * 0.6 - h], [x + s * 0.09, y - s * 0.72]], "#ffb347", INK, 1.4);
  k.oval(x + lean * 0.2, y - s * 0.7, s * 0.035, s * 0.07, "#fff3c4", INK, 0);
}

function quill(k: Kit<ChapterShow>, x: number, y: number, s: number, tilt: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  k.shape([[0, s * 0.5], [-s * 0.24, 0], [-s * 0.18, -s * 0.36], [s * 0.04, -s * 0.6], [s * 0.24, -s * 0.34], [s * 0.2, s * 0.04]], "#f4eefc", INK, 2.4);
  k.line([[0, s * 0.68], [s * 0.04, -s * 0.52]], INK, 2);
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) k.line([[s * 0.02, -s * 0.3 + i * s * 0.18], [s * 0.02 + side * s * 0.17, -s * 0.42 + i * s * 0.18]], "#b9a7d6", 1.4);
  k.shape([[0, s * 0.74], [-s * 0.06, s * 0.56], [s * 0.07, s * 0.55]], "#1c0f30", INK, 1);
  ctx.restore();
}

// a see-through hand of bone and violet light
function ghost(k: Kit<ChapterShow>, from: [number, number], to: [number, number], s: number, shut: number) {
  const { ctx } = k;
  ctx.save();
  ctx.globalAlpha *= 0.88;
  const bend: [number, number] = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - s * 0.7];
  k.line([from, bend, to], INK, s * 0.3); k.line([from, bend, to], "#8f6cc4", s * 0.21); k.line([from, bend, to], "rgba(226,208,255,.75)", s * 0.07);
  const dir = Math.atan2(to[1] - bend[1], to[0] - bend[0]);
  k.glow(to[0], to[1], s * 0.9, "190,140,255", 0.45);
  for (let i = -2; i <= 2; i++) {
    const a = dir + i * 0.36, len = s * (0.56 - Math.abs(i) * 0.06), mx = to[0] + Math.cos(a) * len * 0.62, my = to[1] + Math.sin(a) * len * 0.62;
    const c = a - i * shut * 0.5 + (i <= 0 ? shut * 0.9 : -shut * 0.9);
    const tip: [number, number] = [mx + Math.cos(c) * len * 0.55, my + Math.sin(c) * len * 0.55];
    k.line([to, [mx, my], tip], INK, s * 0.14); k.line([to, [mx, my], tip], "#dcc8ff", s * 0.085);
  }
  k.oval(to[0], to[1], s * 0.2, s * 0.2, "#c3a3f2");
  ctx.restore();
}

export const createChapterView: Make = kitView<ChapterShow>("chapter", VIOLET, k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2, my = b.top + b.side / 2;
  const up = ease(clamp(t / 2.4)), done = clamp((t - CHAPTER.close - 1) / 2);
  const edge = ctx.createRadialGradient(mid, my, b.side * 0.56, mid, my, Math.hypot(b.w, b.h) * 0.6);
  edge.addColorStop(0, "rgba(24,8,40,0)"); edge.addColorStop(1, `rgba(20,6,34,${0.8 * up * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("omen")) { k.tone(70, 55, 3, "triangle", 0, 0.12); k.tone(466, 440, 2, "sine", 0.6, 0.05); }
  // candles on the floor, guttering
  ctx.save(); ctx.globalAlpha = up * (1 - done);
  for (let i = 0; i < 4; i++) { const x = i < 2 ? 34 + i * 48 : b.w - 82 + (i - 2) * 48; candle(k, x, b.h - 8, 56 + hash(i) * 24, clamp((t - 3) / 6) * (0.4 + hash(i, 2) * 0.6), i * 2.1); }
  ctx.restore();
  // books off the shelves, circling
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, size = 34 + hash(i, 3) * 26;
    const base = side < 0 ? b.left * (0.2 + hash(i) * 0.55) : b.left + b.side + (b.w - b.left - b.side) * (0.25 + hash(i) * 0.55);
    const x = base + Math.sin(t * (0.6 + hash(i, 4)) + i) * 36, y = lerp(b.h + 60, 70 + hash(i, 5) * (b.h * 0.7), ease(clamp((t - hash(i, 6) * 1.5) / 2))) + Math.sin(t * 1.7 + i * 2) * 16 + done * b.h;
    const shake = t < 3 ? Math.sin(t * 40 + i) * 4 : 0;
    flap(k, x + shake, y, size, t < 2.4 ? 0.1 : Math.abs(Math.sin(t * (4 + hash(i, 7) * 3) + i)), COVERS[i % 4]!, Math.sin(t + i) * 0.2);
  }
  // loose pages
  for (let i = 0; i < 16; i++) {
    const x = (hash(i, 11) * b.w + Math.sin(t + i) * 40), y = ((hash(i, 12) * b.h + t * (30 + hash(i, 13) * 50)) % (b.h + 40)) - 20;
    ctx.save(); ctx.globalAlpha = 0.6 * up * (1 - done); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.5 + i) * 1.2);
    k.shape([[-9, -12], [9, -12], [9, 12], [-9, 12]], PAPER, INK, 1.2);
    for (let j = -1; j <= 1; j++) k.line([[-5, j * 6], [5, j * 6]], "rgba(90,70,40,.5)", 1);
    ctx.restore();
  }

  // ink pouring along a row, and the quill writing it
  for (const row of s.rows) {
    const age = t - row.pour, y = k.cy(row.r), u = clamp((t - row.from) / (row.pour - row.from));
    if (t < row.from || age > 1.1) continue;
    if (k.once("row:" + row.id)) k.tone(1500, 1100, 0.3, "triangle", 0, 0.03);
    const pot = b.left - c * 0.5, head = lerp(b.left, b.left + b.side, u);
    if (age < 0) {
      // the threat: a wet line across the row, and a stream from above
      ctx.fillStyle = `rgba(90,40,150,${0.12 + 0.2 * u})`; ctx.fillRect(b.left, y - c / 2, head - b.left, c);
      const wave: [number, number][] = [];
      for (let x = b.left; x <= head; x += 7) wave.push([x, y - c * 0.46 + Math.sin(x * 0.07 + t * 8) * 3]);
      k.line(wave, "#1b0b2e", 7); k.line(wave, "#8a5fd0", 2);
      k.line([[pot, -10], [pot + Math.sin(t * 9) * 4, y - c * 0.4], [b.left + 4, y - c * 0.44]], "#150826", c * 0.14 * (0.4 + u));
      const qx = head + Math.sin(t * 9) * c * 0.2, qy = y - c * 0.75 + Math.cos(t * 7) * c * 0.18;
      quill(k, qx, qy, c * 0.95, 0.5 + Math.sin(t * 12) * 0.18);
      if (!row.crossed) k.hit(row.id, qx, qy, c * 1.15, "Catch the quill");
      else k.line([[b.left, y], [b.left + b.side, y]], "#ff5a5a", 4);
    } else if (k.once("pour:" + row.id)) {
      k.shake(row.crossed ? 3 : 8, 300); k.tone(row.crossed ? 500 : 140, 60, 0.5, "sawtooth", 0, row.crossed ? 0.05 : 0.12);
      const n = row.crossed ? 8 : 40;
      for (let i = 0; i < 8; i++) k.puff(b.left + b.side * i / 7, y, Math.ceil(n / 8), "34,14,58", c * 3.5, c * 0.14, "drop", 0.9, c * 9);
      if (row.crossed) k.puff(b.left + b.side, y - c * 0.6, 14, "244,238,252", c * 2.5, c * 0.14, "chunk", 1, c * 3);
    }
  }

  // ghost hands dragging squares away into books
  for (const h of s.hands) {
    const age = t - h.grab, u = clamp((t - h.from) / (h.grab - h.from)), tx = k.cx(h.c), ty = k.cy(h.r);
    if (t < h.from || age > 1.2) continue;
    const bx = h.side ? Math.min(b.w - c, b.left + b.side + c * 1.8) : Math.max(c, b.left - c * 1.8), byy = ty - c * 0.4;
    if (k.once("hand:" + h.id)) k.tone(300, 190, 1, "sine", 0, 0.07);
    if (h.slapped) {
      if (k.once("slap:" + h.id)) { k.puff(lerp(bx, tx, u), lerp(byy, ty, u), 24, "200,160,255", c * 3.5, c * 0.14, "glow", 0.7); k.tone(700, 160, 0.3, "square", 0, 0.07); }
      continue;
    }
    ctx.save(); ctx.globalAlpha = clamp(1 - (age - 0.6) / 0.5);
    flap(k, bx, byy, c * 1.3, age < 0 ? 0.3 : clamp(1 - age / 0.1) * 0.3 - clamp(age / 0.1) * 0.9, "#4a1f5c", 0);
    if (age < 0.5) {
      const reach = age < 0 ? ease(clamp(u / 0.7)) : 1 - ease(clamp(age / 0.45));
      const tip: [number, number] = [lerp(bx, tx, reach), lerp(byy, ty, reach) - (age < 0 ? Math.sin(t * 6) * 4 : 0)];
      if (age >= 0) for (const [i, [r, col]] of h.took.entries()) { const p = clamp(age / 0.45 - i * 0.05); k.glow(lerp(k.cx(col), bx, p), lerp(k.cy(r), byy, p), c * 0.45 * (1 - p * 0.6), "200,160,255", 0.9); }
      if (reach > 0.04) ghost(k, [bx, byy], tip, c * 0.95, age < 0 ? clamp((u - 0.75) / 0.25) : 1);
      if (age < 0) k.hit(h.id, tip[0], tip[1], c * 1.25, "Slap the hand");
    }
    ctx.restore();
    if (age >= 0 && k.once("shut:" + h.id)) { k.shake(5, 200); k.tone(130, 50, 0.3, "square", 0, 0.1); k.puff(bx, byy, 10, "242,230,200", c * 2, c * 0.1, "chunk", 0.8, c * 5); }
  }

  // the last book: two great pages closing over the board from either side
  const bk = s.book, age = t - bk.close;
  if (t >= bk.from && age < 1.8) {
    const u = clamp((t - bk.from) / (bk.close - bk.from)), rise = ease(clamp(u * 3));
    if (k.once("book")) { k.tone(55, 90, CHAPTER.close - CHAPTER.book, "sawtooth", 0, 0.09); k.shake(5, 1000); }
    // how shut it is: it creeps, then snaps; held by the ribbon it stops part way
    const snap = age < -0.25 ? ease(u) * 0.34 : age < 0 ? lerp(0.34, 1, (age + 0.25) / 0.25) : 1;
    const openAgain = ease(clamp((age - 0.8) / 1));
    const shut = (bk.held ? Math.min(snap, 0.34) : snap) * (1 - openAgain);
    const half = b.side / 2 + c * 0.55, h = b.side + c * 1.1, top = b.top - c * 0.55 + (1 - rise) * b.h;
    for (const side of [-1, 1]) {
      const spine = mid + side * half, reach = half * clamp(0.14 + shut * 0.86, 0, 1), inner = spine - side * reach, tip = (1 - shut) * c * 0.7;
      ctx.save(); ctx.globalAlpha = age > -0.25 && !bk.held ? 0.93 : 0.82 - (shut < 0.5 ? 0.1 : 0);
      k.shape([[spine + side * c * 0.3, top - c * 0.15], [inner - side * c * 0.05, top - c * 0.15 - tip], [inner - side * c * 0.05, top + h + c * 0.15 + tip], [spine + side * c * 0.3, top + h + c * 0.15]], "#4a1f5c", INK, 4);
      k.shape([[spine, top], [inner, top - tip], [inner, top + h + tip], [spine, top + h]], PAPER, INK, 2.4);
      for (let i = 1; i < 12; i++) { const y = top + h * i / 12; k.line([[spine - side * reach * 0.12, y], [spine - side * reach * (0.7 + hash(i, side) * 0.22), y + tip * (i / 6 - 1)]], "rgba(90,70,40,.55)", 2.6); }
      ctx.restore();
    }
    // the ribbon that holds it
    if (age < 0) {
      const rx = mid, ry = Math.min(b.h - c, floor + c * 1.05), open = s.targets.find(x => x.id === "ribbon");
      const sway = Math.sin(t * 3) * 6, pulled = bk.held ? 1 : open ? 1 - open.hp / open.max : 0;
      k.line([[mid, b.top - c * 0.5], [mid + sway * 0.5, floor], [rx + sway, ry + pulled * c * 0.25]], INK, c * 0.24);
      k.line([[mid, b.top - c * 0.5], [mid + sway * 0.5, floor], [rx + sway, ry + pulled * c * 0.25]], "#d8344f", c * 0.15);
      const end: [number, number] = [rx + sway, ry + pulled * c * 0.25];
      k.shape([[end[0] - c * 0.2, end[1] - c * 0.1], [end[0] + c * 0.2, end[1] - c * 0.1], [end[0] + c * 0.2, end[1] + c * 0.5], [end[0], end[1] + c * 0.3], [end[0] - c * 0.2, end[1] + c * 0.5]], "#d8344f", INK, 2.6);
      if (!bk.held) k.hit("ribbon", end[0], end[1] + c * 0.15, c * 1.25, "Hold the bookmark ribbon");
      else k.glow(end[0], end[1], c * 1.2, "255,120,140", 0.6);
    } else if (k.once("slam")) {
      const held = bk.held;
      k.shake(held ? 9 : 22, held ? 400 : 850); k.flash(held ? 0.35 : 0.9); k.tone(held ? 90 : 40, 20, held ? 0.5 : 1.6, "sawtooth", 0, held ? 0.11 : 0.26);
      for (let i = 0; i < 8; i++) k.puff(held ? k.cx(bk.column) : mid, b.top + b.side * i / 7, held ? 2 : 5, "242,230,200", c * (held ? 2 : 6), c * 0.15, "chunk", 1.2, c * 5);
      if (held) k.line([[k.cx(bk.column), b.top], [k.cx(bk.column), floor]], "#1b0b2e", c * 0.7);
      else k.puff(mid, my, 26, "34,14,58", c * 6, c * 0.6, "smoke", 1.5);
    }
  }
});
