// What the Pharaoh's Curse looks like: a golden sarcophagus, sand running, bandaged hands closing on squares, swarms
// of scarabs, a sun disk that fires crosses of light, and three ankh seals that hold it back.
import type { Make } from "./custom-views";
import { CURSE, type CurseShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const CURSE_CSS = markCss("wrap", "background:repeating-linear-gradient(-28deg,rgba(236,218,170,.96) 0 6px,rgba(176,150,100,.96) 6px 8px,rgba(222,200,150,.96) 8px 13px,rgba(120,96,60,.9) 13px 14px);box-shadow:inset 0 0 7px 2px rgba(96,70,30,.75)")
  + markCss("glass", "background:linear-gradient(130deg,rgba(255,244,190,.85),rgba(255,196,60,.55) 45%,rgba(190,120,20,.7));box-shadow:inset 0 0 10px 3px rgba(255,214,110,.9)");

const GOLD = "#e8b23a", DEEP = "#9a6a14", LAPIS = "#24508f", LINEN = "#e6d3a4";

function ankh(k: Kit<CurseShow>, x: number, y: number, s: number, colour: string) {
  const { ctx } = k;
  for (const [stroke, width] of [[INK, s * 0.3], [colour, s * 0.16]] as const) {
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.26, s * 0.17, s * 0.24, 0, 0, TAU); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
    k.line([[x, y], [x, y + s * 0.46]], stroke, width);
    k.line([[x - s * 0.28, y + s * 0.04], [x + s * 0.28, y + s * 0.04]], stroke, width);
  }
}

// the sarcophagus, lying on its back under the board (w long), its face to the left
function coffin(k: Kit<CurseShow>, x: number, y: number, w: number, h: number, awake: number) {
  const body: [number, number][] = [[x - w / 2, y - h * 0.3], [x - w * 0.34, y - h / 2], [x + w * 0.3, y - h * 0.4], [x + w / 2, y - h * 0.22], [x + w / 2, y + h * 0.22], [x + w * 0.3, y + h * 0.4], [x - w * 0.34, y + h / 2], [x - w / 2, y + h * 0.3]];
  const gold = k.ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  gold.addColorStop(0, "#ffe08a"); gold.addColorStop(0.45, GOLD); gold.addColorStop(1, DEEP);
  k.glow(x, y, w * 0.6, "255,190,70", 0.22 + 0.2 * awake);
  k.shape(body, gold, INK, 4);
  for (let i = 0; i < 8; i++) { const bx = x - w * 0.16 + i * w * 0.078; k.line([[bx, y - h * 0.4 + i * h * 0.012], [bx, y + h * 0.4 - i * h * 0.012]], i % 2 ? LAPIS : DEEP, w * 0.02); }
  // the head: striped headdress and a face
  const hx = x - w * 0.34;
  k.oval(hx, y, h * 0.42, h * 0.42, LAPIS, INK, 3);
  for (let i = -2; i <= 2; i++) k.line([[hx - h * 0.34, y + i * h * 0.15], [hx + h * 0.3, y + i * h * 0.15]], GOLD, h * 0.06);
  k.oval(hx, y, h * 0.22, h * 0.27, "#f4c96a", INK, 2.6);
  for (const side of [-1, 1]) {
    if (awake > 0.5) k.glow(hx + side * h * 0.08, y - h * 0.05, h * 0.14, "80,255,200", 0.95);
    k.oval(hx + side * h * 0.08, y - h * 0.05, h * 0.055, h * 0.028, awake > 0.5 ? "#c9fff0" : INK, INK, 1.4);
  }
  k.line([[hx - h * 0.07, y + h * 0.13], [hx + h * 0.07, y + h * 0.13]], INK, 2);
}

// a bandaged hand reaching down on a square; `shut` 0 open, 1 closed
function hand(k: Kit<CurseShow>, x: number, y: number, s: number, shut: number) {
  for (let i = 0; i < 4; i++) {
    const fx = x + (i - 1.5) * s * 0.19, bend = shut * s * 0.22;
    const pts: [number, number][] = [[fx, y - s * 0.1], [fx + (i - 1.5) * s * 0.06 * (1 - shut), y + s * 0.2], [fx - (i - 1.5) * bend * 0.5, y + s * 0.42 - bend * 0.7]];
    k.line(pts, INK, s * 0.18); k.line(pts, LINEN, s * 0.12);
    k.line([[pts[1]![0] - s * 0.07, pts[1]![1] - s * 0.04], [pts[1]![0] + s * 0.07, pts[1]![1] + s * 0.03]], "#a58c58", 2);
  }
  const thumb: [number, number][] = [[x - s * 0.34, y - s * 0.2], [x - s * 0.52 + shut * s * 0.2, y + s * 0.06], [x - s * 0.44 + shut * s * 0.3, y + s * 0.26]];
  k.line(thumb, INK, s * 0.2); k.line(thumb, LINEN, s * 0.14);
  k.shape([[x - s * 0.38, y - s * 0.34], [x + s * 0.36, y - s * 0.36], [x + s * 0.34, y - s * 0.02], [x - s * 0.36, y]], LINEN, INK, 3);
  k.shape([[x - s * 0.26, y - s * 0.34], [x - s * 0.2, y - s * 1.1], [x + s * 0.2, y - s * 1.1], [x + s * 0.26, y - s * 0.36]], "#d3bd8a", INK, 3);
  for (let i = 0; i < 5; i++) k.line([[x - s * 0.34, y - s * (0.1 + i * 0.2)], [x + s * 0.3, y - s * (0.2 + i * 0.2)]], "#a58c58", 2.4);
}

function scarab(k: Kit<CurseShow>, x: number, y: number, s: number, turn: number, leg: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) k.line([[side * s * 0.2, i * s * 0.22], [side * s * (0.48 + Math.sin(leg + i * 2 + side) * 0.06), i * s * 0.36 + Math.cos(leg + i) * s * 0.06]], INK, s * 0.09);
  k.oval(0, s * 0.06, s * 0.3, s * 0.38, "#1d7a72", INK, 2.6);
  k.line([[0, -s * 0.2], [0, s * 0.42]], INK, 2);
  k.oval(-s * 0.11, -s * 0.04, s * 0.07, s * 0.16, "rgba(190,255,235,.6)", INK, 0);
  k.oval(0, -s * 0.36, s * 0.17, s * 0.13, "#12514c", INK, 2.4);
  ctx.restore();
}

export const createCurseView: Make = kitView<CurseShow>("curse", "#ffcf4a", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 2.6)), done = clamp((t - CURSE.beams[2]! - 1.2) / 2);
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.58, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(150,100,30,0)"); edge.addColorStop(1, `rgba(96,62,14,${0.62 * up * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  if (k.once("omen")) { k.tone(96, 150, 2.4, "sawtooth", 0, 0.07); k.tone(144, 108, 2.2, "triangle", 0.5, 0.09); }
  // sand on the wind, and a dune rising along the bottom
  for (let i = 0; i < 80; i++) {
    const x = (hash(i) * b.w + t * (120 + hash(i, 2) * 260)) % (b.w + 20) - 10, y = hash(i, 3) * b.h + Math.sin(t * 2 + i) * 12;
    k.line([[x, y], [x - 10 - hash(i, 4) * 12, y - 2]], `rgba(255,222,150,${(0.2 + hash(i, 5) * 0.35) * up * (1 - done)})`, 1.6);
  }
  const rise = up * (1 - done) * c * 0.9;
  const dune: [number, number][] = [[-10, b.h + 10]];
  for (let x = -10; x <= b.w + 40; x += 48) dune.push([x, b.h - rise - Math.sin(x * 0.011 + 1) * c * 0.3 * up]);
  dune.push([b.w + 40, b.h + 10]);
  k.shape(dune, "rgba(201,148,66,.9)", "#7a551c", 3);

  // the sarcophagus: up out of the middle of the board, then down to lie under it
  const move = ease(clamp((t - 1.8) / 1.8)), lie = Math.min(b.h - c * 0.95, floor + c * 1.15);
  const w = Math.max(c * 4.6, 250), h = w * 0.3, cy = lerp(b.top + b.side / 2, lie, move) + (t < 1.8 ? (1 - up) * c * 2 : 0) + done * c * 3;
  ctx.save(); ctx.globalAlpha = clamp(t / 1.2) * (1 - done);
  if (t < 3.6) k.glow(mid, cy, w * 0.7, "255,210,100", 0.6 * (1 - move));
  coffin(k, mid, cy, w, h, clamp((t - 2) / 1));
  ctx.restore();
  if (k.once("rise")) { k.shake(7, 1400); k.puff(mid, b.top + b.side / 2, 30, "222,180,100", c * 3, c * 0.45, "smoke", 1.4); }
  // the seals on its lid
  if (t >= 4.5) for (let i = 0; i < 3; i++) {
    const id = "ankh" + i, x = mid - w * 0.04 + i * w * 0.18, open = s.targets.find(x => x.id === id);
    if (done > 0.2) break;
    const on = !!open?.on, broken = !!open && open.hp <= 0;
    ankh(k, x, cy, h * 0.62, broken ? "#6a6a74" : "#7dffd8");
    if (on) { k.glow(x, cy, h * 0.5, "100,255,210", 0.45 + 0.25 * Math.sin(t * 6 + i)); k.hit(id, x, cy, Math.max(54, h * 0.62), "Break the ankh seal"); }
    if (broken && k.once("broke:" + id)) { k.puff(x, cy, 20, "125,255,216", c * 4, c * 0.12, "spark", 0.7, c * 5); k.tone(880, 220, 0.4, "square", 0, 0.06); }
  }

  for (const hnd of s.hands) {
    const age = t - hnd.shut, x = k.cx(hnd.c), y = k.cy(hnd.r);
    if (t < hnd.from || age > 0.7) continue;
    const u = clamp((t - hnd.from) / (hnd.shut - hnd.from));
    if (k.once("hand:" + hnd.id)) { k.tone(150, 95, 0.7, "sawtooth", 0, 0.04); }
    if (hnd.slapped) { if (k.once("slap:" + hnd.id)) { k.puff(x, y - c * 0.3, 18, "214,190,140", c * 3, c * 0.14, "chunk", 0.8, c * 9); k.puff(x, y - c * 0.3, 4, "222,190,130", c, c * 0.4, "smoke", 0.9); } continue; }
    ctx.save(); ctx.globalAlpha = age > 0.3 ? clamp(1 - (age - 0.3) / 0.4) : clamp(u * 4);
    ctx.strokeStyle = `rgba(255,214,110,${0.8 * u})`; ctx.lineWidth = 2.6; ctx.strokeRect(x - c / 2 + 2, y - c / 2 + 2, c - 4, c - 4);
    const drop = age < 0 ? lerp(c * 0.95, c * 0.42, ease(u)) : c * 0.16;
    hand(k, x, y - drop, c * 0.95, age < 0 ? clamp((u - 0.7) / 0.3) * 0.3 : clamp(age / 0.12));
    ctx.restore();
    if (age < 0) k.hit(hnd.id, x, y - drop - c * 0.15, c * 1.15, "Slap the hand away");
    else if (k.once("shut:" + hnd.id)) { k.puff(x, y, 10, "230,208,160", c * 2, c * 0.2, "smoke", 0.7); k.tone(260, 90, 0.3, "square", 0, 0.05); }
  }

  for (const bug of s.scarabs) {
    const u = clamp((t - bug.from) / (bug.land - bug.from)), age = t - bug.land, tx = k.cx(bug.c), ty = k.cy(bug.r);
    if (t < bug.from || age > 1) continue;
    const sx = bug.side ? b.left + b.side + c * 2.2 : b.left - c * 2.2, sy = floor - hash(bug.r, bug.c) * b.side * 0.6;
    if (k.once("bugs:" + bug.id)) k.tone(1200, 900, 0.5, "square", 0, 0.018);
    if (bug.squashed) { if (k.once("squash:" + bug.id)) { k.puff(lerp(sx, tx, u), lerp(sy, ty, u), 16, "60,190,170", c * 3, c * 0.12, "chunk", 0.7, c * 8); k.tone(500, 140, 0.2, "square", 0, 0.05); } continue; }
    const x = lerp(sx, tx, ease(u)), y = lerp(sy, ty, ease(u)), turn = Math.atan2(ty - sy, tx - sx) + Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const lag = i * 0.6, ox = Math.sin(t * 5 + lag * 3) * c * 0.22 + (hash(i, 7) - 0.5) * c * 0.6, oy = Math.cos(t * 4 + lag * 2) * c * 0.18 + (hash(i, 9) - 0.5) * c * 0.5;
      const fly = age > 0 ? age * c * 3 : 0;
      ctx.save(); ctx.globalAlpha = clamp(1 - age);
      scarab(k, x + ox + (hash(i) - 0.5) * fly * 2, y + oy - fly, c * 0.4, turn + Math.sin(t * 7 + i) * 0.3, t * 24 + i);
      ctx.restore();
    }
    if (age < 0) k.hit(bug.id, x, y, c * 1.2, "Squash the scarabs");
  }

  // the sun disk over the board, and its beams
  const sunY = Math.max(c * 0.85, b.top - c * 1.05), sunUp = ease(clamp((t - 3) / 2)) * (1 - done);
  if (sunUp > 0) {
    const coming = s.beams.find(x => t < x.fire), charge = coming ? clamp(1 - (coming.fire - t) / CURSE.charge) : 0, r = c * (0.46 + charge * 0.14) * sunUp;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.35, far = r * (1.6 + (i % 2) * 0.4 + charge * 0.7); k.line([[mid + Math.cos(a) * r * 1.15, sunY + Math.sin(a) * r * 1.15], [mid + Math.cos(a) * far, sunY + Math.sin(a) * far]], `rgba(255,214,100,${0.75 * sunUp})`, 3); }
    ctx.restore();
    k.glow(mid, sunY, r * 3, "255,196,70", (0.35 + charge * 0.5) * sunUp);
    k.oval(mid, sunY, r, r, "#ffd54a", INK, 3.4);
    k.oval(mid, sunY, r * 0.62, r * 0.62, "#ffefb0", "#c98a18", 2.4);
    ankh(k, mid, sunY, r * 0.9, "#c98a18");
    // wings
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) k.shape([[mid + side * r * 0.9, sunY + i * r * 0.22 - r * 0.15], [mid + side * r * (2.9 - i * 0.45), sunY + i * r * 0.3 - r * 0.45], [mid + side * r * (2.4 - i * 0.45), sunY + i * r * 0.3], [mid + side * r * 0.9, sunY + i * r * 0.22 + r * 0.12]], i % 2 ? LAPIS : GOLD, INK, 2);
  }
  for (const [i, beam] of s.beams.entries()) {
    const age = t - beam.fire, x = k.cx(beam.c), y = k.cy(beam.r);
    if (t < beam.from || age > 0.9) continue;
    if (k.once("charge:" + i)) k.tone(180, 720, CURSE.charge, "triangle", 0, 0.06);
    if (age < 0) {
      const u = clamp((t - beam.from) / CURSE.charge), pulse = 0.5 + 0.5 * Math.sin(t * 16);
      ctx.fillStyle = `rgba(255,200,60,${(0.1 + 0.16 * pulse) * u})`;
      ctx.fillRect(b.left, y - c / 2, b.side, c); ctx.fillRect(x - c / 2, b.top, c, b.side);
      ctx.setLineDash([c * 0.2, c * 0.14]); ctx.lineDashOffset = -t * c * 2;
      k.line([[mid, sunY], [x, b.top]], `rgba(255,224,130,${u})`, 2.4);
      ctx.setLineDash([]);
    } else {
      if (k.once("fire:" + i)) { k.shake(12, 500); k.flash(0.75); k.tone(70, 30, 1, "sawtooth", 0, 0.18); k.tone(900, 200, 0.5, "square", 0, 0.05); }
      // after the seals the stored beam is only a flicker
      const sealed = beam.sealed, a = clamp(1 - age / 0.8), wide = c * (sealed ? 0.4 : 0.92) * (0.6 + 0.4 * a);
      const x0 = sealed ? x - c * 1.5 : b.left - c * 0.3, x1 = sealed ? x + c * 1.5 : b.left + b.side + c * 0.3, y1 = sealed ? y : b.top + b.side + c * 0.3;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const [mult, col] of [[1.35, `rgba(255,160,30,${0.4 * a})`], [0.8, `rgba(255,214,90,${0.75 * a})`], [0.34, `rgba(255,250,220,${a})`]] as const) {
        k.line([[mid, sunY], [x, b.top], [x, y1]], col, wide * mult);
        k.line([[x0, y], [x1, y]], col, wide * mult);
      }
      ctx.restore();
      if (!k.still && age < 0.4) { k.puff(x0 + Math.random() * (x1 - x0), y, 3, "255,220,120", c * 2.5, c * 0.1, "spark", 0.5, c * 5); k.puff(x, b.top + Math.random() * b.side, 3, "255,220,120", c * 2.5, c * 0.1, "spark", 0.5, c * 5); }
    }
  }
});
