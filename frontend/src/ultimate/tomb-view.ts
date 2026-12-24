// What the Sand Tomb looks like: two carved walls that grind in from the sides over the columns they've buried, a
// tablet showing the order of the hieroglyphs, stone keys to press, and scarabs crawling out of pits.
import { chance } from "./chance";
import type { Make } from "./custom-views";
import { TOMB, type TombShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const TOMB_CSS = markCss("stone", "background:linear-gradient(160deg,#d9b36a,#a9803f 55%,#7a5a2a);box-shadow:inset 0 0 0 2px #4a3415,inset 0 0 8px 3px rgba(60,40,12,.75)")
  // pop-ups wait at the bottom, so they never cover the order while it is being learnt
  + "body:has(> .uk-tomb) .toasts{top:auto;bottom:16px;pointer-events:none}body:has(> .uk-tomb) .toasts .toast{pointer-events:none}";

const SAND = "#d9b36a", LIGHT = "#f2d79a", SHADE = "#8a6630", DARK = "#4a3415", GOLD = "#ffcf4a", LIT = "#7dffd8";

// how far each wall is drawn, easing towards how far it is; kept per fight
const drawn = new WeakMap<object, [number, number]>();

/** A hieroglyph: 0 ankh, 1 eye, 2 bird, 3 water, 4 sun, 5 pyramid. */
function glyph(k: Kit<TombShow>, kind: number, x: number, y: number, s: number, colour: string, width = s * 0.11) {
  const { ctx } = k;
  const oval = (ox: number, oy: number, rx: number, ry: number) => { ctx.beginPath(); ctx.ellipse(x + ox * s, y + oy * s, rx * s, ry * s, 0, 0, TAU); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
  const path = (pts: [number, number][]) => k.line(pts.map(([a, b]) => [x + a * s, y + b * s]), colour, width);
  if (kind === 0) { oval(0, -0.24, 0.15, 0.2); path([[0, -0.04], [0, 0.46]]); path([[-0.27, 0.04], [0.27, 0.04]]); }
  else if (kind === 1) {
    path([[-0.46, -0.04], [-0.2, -0.24], [0.14, -0.24], [0.46, -0.02], [0.12, 0.14], [-0.18, 0.12], [-0.46, -0.04]]);
    oval(0, -0.05, 0.09, 0.09); path([[-0.4, -0.36], [0, -0.46], [0.44, -0.3]]); path([[-0.08, 0.14], [-0.16, 0.46]]); path([[0.12, 0.14], [0.26, 0.36], [0.44, 0.3]]);
  } else if (kind === 2) {
    path([[-0.3, -0.3], [-0.04, -0.44], [0.14, -0.28], [0.08, -0.08], [0.36, 0.1], [0.44, 0.28], [0.04, 0.24], [-0.14, 0.08], [-0.1, -0.24], [-0.46, -0.16]]);
    path([[0, 0.24], [-0.04, 0.46], [-0.18, 0.46]]); path([[0.16, 0.25], [0.16, 0.46], [0.04, 0.46]]);
  } else if (kind === 3) for (const row of [-0.2, 0.16]) path([[-0.44, row + 0.08], [-0.26, row - 0.08], [-0.08, row + 0.08], [0.1, row - 0.08], [0.28, row + 0.08], [0.44, row - 0.06]]);
  else if (kind === 5) { path([[-0.46, 0.36], [0, -0.42], [0.46, 0.36], [-0.46, 0.36]]); path([[-0.24, 0], [0.24, 0]]); path([[0, 0], [0, 0.36]]); }
  else { oval(0, 0, 0.3, 0.3); oval(0, 0, 0.07, 0.07); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; path([[Math.cos(a) * 0.37, Math.sin(a) * 0.37], [Math.cos(a) * 0.48, Math.sin(a) * 0.48]]); } }
}

/** A slab of cut stone with a bevel. */
function slab(k: Kit<TombShow>, x: number, y: number, w: number, h: number, face: string | CanvasGradient, edge = 2.6) {
  const { ctx } = k;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.14);
  ctx.fillStyle = face; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
  k.line([[x + 4, y + h - 5], [x + 4, y + 4], [x + w - 5, y + 4]], "rgba(255,240,190,.7)", 2);
  k.line([[x + 6, y + h - 4], [x + w - 4, y + h - 4], [x + w - 4, y + 6]], "rgba(70,45,10,.55)", 2.4);
}

// one wall: `side` 0 left, 1 right; `reach` columns of the board covered; `away` how far it is still off its place
function wall(k: Kit<TombShow>, side: number, reach: number, away: number, shake: number, hot: number) {
  const { ctx, board: b } = k, c = b.cell, dir = side ? -1 : 1, edge = side ? b.left + b.side : b.left;
  const thick = c * 1.8, top = b.top - c * 0.35, height = b.side + c * 0.7;
  const inner = edge + dir * (reach * c - away + shake), outer = edge - dir * (thick + away);
  const x0 = Math.min(inner, outer), w = Math.abs(inner - outer);
  // its shadow on the squares in front
  const shadow = ctx.createLinearGradient(inner, 0, inner + dir * c * 0.55, 0);
  shadow.addColorStop(0, "rgba(40,24,4,.6)"); shadow.addColorStop(1, "rgba(40,24,4,0)");
  ctx.fillStyle = shadow; ctx.fillRect(Math.min(inner, inner + dir * c * 0.55), top, c * 0.55, height);
  const stone = ctx.createLinearGradient(outer, 0, inner, 0);
  stone.addColorStop(0, SHADE); stone.addColorStop(0.55, SAND); stone.addColorStop(1, LIGHT);
  ctx.fillStyle = stone; ctx.fillRect(x0, top, w, height);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, top, w, height); ctx.clip();
  // courses of blocks, measured from the moving face so the carving travels with the wall
  for (let r = -1; r <= k.state.size; r++) {
    const y = b.top + r * c;
    k.line([[x0, y], [x0 + w, y]], DARK, 2.4);
    k.line([[x0, y + 2.4], [x0 + w, y + 2.4]], "rgba(255,238,185,.5)", 1.4);
    const stagger = (r & 1 ? 0.5 : 0) * c;
    for (let i = 0; i * c < w + c; i++) {
      const x = inner - dir * (c * 0.3 + stagger + i * c * 1.05);
      k.line([[x, y], [x, y + c]], DARK, 2);
      const mx = x - dir * c * 0.52, seed = hash(r + side * 31, i);
      if (seed < 0.6) {
        glyph(k, Math.floor(seed * 10) % 6, mx + 1.4, y + c * 0.5 + 1.4, c * 0.52, "rgba(255,236,180,.75)", c * 0.055);
        glyph(k, Math.floor(seed * 10) % 6, mx, y + c * 0.5, c * 0.52, "rgba(92,62,20,.85)", c * 0.055);
      } else for (let n = 0; n < 4; n++) k.oval(mx + (hash(n, seed * 50) - 0.5) * c * 0.7, y + hash(seed * 90, n) * c, c * 0.025, c * 0.018, "rgba(96,68,26,.6)", INK, 0);
    }
  }
  ctx.restore();
  // the face that does the crushing: a gilded jamb with blunt stone teeth
  const jamb = c * 0.24, jx = Math.min(inner, inner - dir * jamb);
  ctx.fillStyle = SHADE; ctx.fillRect(jx, top, jamb, height);
  k.line([[inner - dir * jamb, top], [inner - dir * jamb, top + height]], GOLD, c * 0.07);
  for (let r = 0; r < k.state.size; r++) {
    const y = b.top + r * c;
    k.shape([[inner, y + c * 0.18], [inner + dir * c * 0.14, y + c * 0.34], [inner + dir * c * 0.14, y + c * 0.66], [inner, y + c * 0.82]], SAND, INK, 2);
  }
  if (hot > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; k.line([[inner, top], [inner, top + height]], `rgba(255,150,40,${0.8 * hot})`, c * 0.16); ctx.restore(); }
  // capital and base
  for (const y of [top - c * 0.3, top + height]) slab(k, x0 - 3, y, w + 6, c * 0.3, SAND);
  for (let i = 0; i * c * 0.5 < w - c * 0.3; i++) k.oval(x0 + c * 0.3 + i * c * 0.5, top - c * 0.15, c * 0.07, c * 0.07, i % 2 ? GOLD : "#2f6fb0", INK, 1.6);
  return inner;
}

function scarab(k: Kit<TombShow>, x: number, y: number, s: number, turn: number, leg: number) {
  const { ctx } = k;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) k.line([[side * s * 0.2, i * s * 0.22], [side * s * (0.5 + Math.sin(leg + i * 2 + side) * 0.07), i * s * 0.36 + Math.cos(leg + i) * s * 0.07]], INK, s * 0.09);
  k.oval(0, s * 0.06, s * 0.3, s * 0.38, "#1d7a72", INK, 2.6);
  k.line([[0, -s * 0.2], [0, s * 0.42]], INK, 2);
  k.oval(-s * 0.11, -s * 0.04, s * 0.07, s * 0.16, "rgba(190,255,235,.6)", INK, 0);
  k.oval(0, -s * 0.36, s * 0.17, s * 0.13, "#12514c", INK, 2.4);
  ctx.restore();
}

export const createTombView: Make = kitView<TombShow>("tomb", "#ffd66a", k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 2.4)), gone = ease(clamp((t - 27.4) / 1.4));
  let shown = drawn.get(s.depth);
  if (!shown) drawn.set(s.depth, (shown = [0, 0]));
  for (const side of [0, 1] as const) shown[side] = k.still ? s.depth[side] : lerp(shown[side], s.depth[side], Math.min(1, k.dt * 9));

  if (k.once("omen")) { k.tone(70, 55, 2.4, "sawtooth", 0, 0.1); k.tone(110, 82, 2, "triangle", 0.3, 0.08); k.shake(5, 1500); }
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.62, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(80,52,14,0)"); edge.addColorStop(1, `rgba(56,34,6,${0.66 * up * (1 - gone)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  // sand sifting down from the ceiling
  for (let i = 0; i < 46; i++) {
    const x = b.left - c * 1.5 + hash(i) * (b.side + c * 3), y = (hash(i, 2) * b.h + t * (130 + hash(i, 3) * 200)) % b.h;
    k.line([[x, y], [x, y - 5 - hash(i, 4) * 9]], `rgba(255,224,150,${(0.25 + hash(i, 5) * 0.4) * up * (1 - gone)})`, 1.5);
  }

  const lit = s.pushes.find(p => t >= p.from && t < p.at && !p.stopped);
  const hot = lit ? clamp((t - lit.from) / (lit.at - lit.from)) : 0;
  // the column about to be buried
  if (lit) for (const side of [0, 1] as const) {
    if (!lit.final && lit.side !== side) continue;
    const x = side ? b.left + b.side - (s.depth[1] + 1) * c : b.left + s.depth[0] * c, pulse = 0.5 + 0.5 * Math.sin(t * (6 + hot * 14));
    ctx.fillStyle = `rgba(255,120,30,${(0.12 + 0.2 * pulse) * (0.35 + hot)})`; ctx.fillRect(x, b.top, c, b.side);
    ctx.setLineDash([c * 0.22, c * 0.14]); ctx.lineDashOffset = -t * c * 1.6;
    ctx.strokeStyle = "rgba(255,190,80,.95)"; ctx.lineWidth = 3; ctx.strokeRect(x + 2, b.top + 2, c - 4, b.side - 4);
    ctx.setLineDash([]);
  }

  ctx.save(); ctx.globalAlpha = clamp(t / 0.8) * (1 - gone * gone);
  const faces: number[] = [];
  for (const side of [0, 1] as const) {
    const mine = lit && (lit.final || lit.side === side);
    const shake = mine && !k.still ? Math.sin(t * 46 + side * 2) * hot * c * 0.05 : 0;
    faces[side] = wall(k, side, shown[side], (1 - up) * c * 3 + gone * (shown[side] * c + c * 2.5), shake, mine ? hot : 0);
    if (mine && !k.still && chance(0.3 + hot * 0.5)) k.puff(faces[side]!, b.top + Math.random() * b.side, 1, "226,190,120", c * 0.7, c * 0.09, "chunk", 0.6, c * 7);
  }
  ctx.restore();

  s.pushes.forEach((p, i) => {
    const sides = p.final ? [0, 1] : [p.side];
    if (p.stopped) {
      if (k.once("held:" + i)) { k.tone(520, 130, 0.45, "square", 0, 0.08); k.tone(1400, 700, 0.25, "triangle", 0, 0.05); for (const side of sides) for (let n = 0; n < s.size; n += 2) k.puff(faces[side]!, b.top + (n + 0.5) * c, 7, "125,255,216", c * 3, c * 0.09, "spark", 0.6, c * 4); }
      // golden wedges jam the wall until the push is spent
      if (t < p.at + 0.5) for (const side of sides) for (const y of [b.top + c * 0.8, floor - c * 0.8]) {
        const x = faces[side]!, dir = side ? -1 : 1;
        k.glow(x, y, c * 0.6, "125,255,216", 0.55);
        k.shape([[x, y - c * 0.3], [x + dir * c * 0.55, y], [x, y + c * 0.3]], GOLD, INK, 2.6);
      }
    }
    if (t >= p.at && k.once("push:" + i)) {
      if (p.stopped) {
        k.shake(4, 300);
        for (const [r, col] of p.shaken ?? []) { k.puff(k.cx(col), k.cy(r), 10, "214,178,112", c * 2.2, c * 0.13, "chunk", 0.8, c * 9); k.puff(k.cx(col), k.cy(r), 3, "214,178,112", c, c * 0.35, "smoke", 0.8); }
        return;
      }
      k.shake(p.final ? 18 : 10, p.final ? 900 : 500); k.flash(p.final ? 0.5 : 0.15);
      k.tone(62, 30, p.final ? 1.3 : 0.7, "sawtooth", 0, 0.2); k.tone(180, 60, 0.3, "square", 0, 0.07);
      for (const side of sides) for (let n = 0; n < s.size; n++) {
        const x = p.final ? mid : faces[side]!, y = b.top + (n + 0.5) * c;
        k.puff(x, y, 3, "214,178,112", c * 2.2, c * 0.45, "smoke", 1.1);
        k.puff(x, y, 3, "150,110,55", c * 3.5, c * 0.12, "chunk", 0.8, c * 10);
      }
    }
  });
  // where the walls meet, light bursts out of the seam
  const met = s.depth[0] + s.depth[1] >= s.size;
  if (met && gone < 1) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const a = (0.5 + 0.2 * Math.sin(t * 9)) * (1 - gone), x = (faces[0]! + faces[1]!) / 2; k.line([[x, b.top - c * 0.4], [x, floor + c * 0.4]], `rgba(255,214,110,${a})`, c * 0.22); k.glow(x, b.top + b.side / 2, b.side * 0.6, "255,200,90", a * 0.45); ctx.restore(); }

  const tab = s.tablet, n = tab.keys.length;
  if (n) {
    // the tablet: what to press, in order. The keys go under the board, or above it when the screen ends there
    const keyboard = document.getElementById("keyboard")?.getBoundingClientRect(), ground = keyboard?.height ? keyboard.top : b.h;
    const ks = Math.min(clamp(c * 1.3, 62, 88), (b.w - 12) / (n * 1.25)), under = floor + ks + 14 <= ground, ky = under ? floor + 10 + ks / 2 : b.top - ks * 0.62;
    const gs = Math.min(clamp(c, 46, 64), (b.w - 12) / (n * 1.3 + 0.4)), w = n * gs * 1.3 + gs * 0.4, h = gs * 1.45, y = Math.max(h / 2 + 6, (under ? b.top - c * 0.5 : ky - ks / 2 - 14) - h / 2);
    const wrong = t - tab.wrong < 0.4, jolt = wrong && !k.still ? Math.sin(t * 60) * 6 : 0, x = mid - w / 2 + jolt;
    k.glow(mid, y, w * 0.7, wrong ? "255,90,60" : "255,205,100", 0.45);
    slab(k, x, y - h / 2, w, h, wrong ? "#c9704a" : SAND, 3.4);
    for (let i = 0; i < n; i++) {
      const gx = x + gs * 0.2 + (i + 0.5) * gs * 1.3, done = i < tab.done, next = i === tab.done;
      slab(k, gx - gs * 0.52, y - gs * 0.6, gs * 1.04, gs * 1.2, done ? "#1f5a4c" : next ? "#fff0bf" : "#e8c988", 2.2);
      if (done) k.glow(gx, y, gs * 0.8, "125,255,216", 0.55);
      if (next) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3 + Math.sin(t * 9) * 1.2; ctx.strokeRect(gx - gs * 0.62, y - gs * 0.7, gs * 1.24, gs * 1.4); }
      // sand slides over the order: it has to be remembered
      const hid = done ? 0 : ease(clamp((t - tab.seen) / 0.25));
      if (hid < 1) { ctx.save(); ctx.globalAlpha *= 1 - hid; glyph(k, tab.order[i]!, gx, y, gs * 0.86, done ? LIT : DARK); ctx.restore(); }
      if (hid > 0) {
        const top = y - gs * 0.55, tall = gs * 1.1 * hid;
        ctx.fillStyle = "#c99a4e"; ctx.fillRect(gx - gs * 0.48, top, gs * 0.96, tall);
        for (let j = 1; j < 5; j++) { const wy = top + (j / 5) * gs * 1.1; if (wy < top + tall - 2) k.line([[gx - gs * 0.4, wy], [gx - gs * 0.12, wy - gs * 0.05], [gx + gs * 0.14, wy + gs * 0.04], [gx + gs * 0.4, wy]], "rgba(110,72,20,.5)", 1.6); }
      }
      if (i < n - 1) k.shape([[gx + gs * 0.57, y - gs * 0.14], [gx + gs * 0.75, y], [gx + gs * 0.57, y + gs * 0.14]], GOLD, INK, 1.6);
    }
    // sand running out on it
    const left = clamp((tab.until - t) / (tab.until - tab.from));
    ctx.fillStyle = "rgba(30,18,4,.75)"; ctx.fillRect(x + 6, y + h / 2 + 5, w - 12, 8);
    ctx.fillStyle = left < 0.33 ? "#ff7a3c" : GOLD; ctx.fillRect(x + 7, y + h / 2 + 6, (w - 14) * left, 6);
    if (k.once("lit:" + tab.from)) { k.tone(660, 660, 0.2, "triangle", 0, 0.07); k.tone(880, 880, 0.25, "triangle", 0.14, 0.06); }
    // the keys
    for (let i = 0; i < n; i++) {
      const gx = mid + (i - (n - 1) / 2) * ks * 1.25, pressed = tab.order.indexOf(tab.keys[i]!) < tab.done, sink = pressed ? 5 : 0;
      slab(k, gx - ks * 0.48, ky - ks * 0.4 + 7, ks * 0.96, ks * 0.9, DARK);
      slab(k, gx - ks * 0.48, ky - ks * 0.48 + sink, ks * 0.96, ks * 0.9, pressed ? "#1f5a4c" : LIGHT, 3);
      glyph(k, tab.keys[i]!, gx, ky - ks * 0.03 + sink, ks * 0.62, pressed ? LIT : DARK);
      if (!pressed) k.hit("key:" + i, gx, ky, ks * 1.08, s.want === String(i) ? "Press this key" : "Another key");
    }
  }
  if (tab.wrong > 0 && k.once("wrong:" + tab.wrong)) { k.tone(140, 90, 0.3, "sawtooth", 0, 0.09); k.shake(3, 200); }

  s.scarabs.forEach((bug, i) => {
    const u = clamp((t - bug.from) / (bug.land - bug.from)), age = t - bug.land, tx = k.cx(bug.c), ty = k.cy(bug.r);
    if (t < bug.from - 0.4 || age > 0.8) return;
    const side = Math.floor((bug.from - TOMB.scarabs[0]!) / 3) % 2 === 0 ? 0 : 1;
    const px = clamp(side ? b.left + b.side + c * 2.3 : b.left - c * 2.3, c * 0.8, b.w - c * 0.8), py = Math.min(b.h - c * 0.5, floor + c * 0.5);
    // the pit it crawls from
    if (age < 0) {
      k.oval(px, py, c * 0.75, c * 0.26, "#2a1a06", SHADE, 5);
      k.oval(px, py + c * 0.03, c * 0.5, c * 0.14, "#0d0802", INK, 0);
    }
    if (t < bug.from) return;
    if (k.once("bug:" + i)) k.tone(1200, 800, 0.35, "square", 0, 0.02);
    const wob = Math.sin(t * 11 + i) * c * 0.2 * (1 - u), x = lerp(px, tx, ease(u)) + wob, y = lerp(py, ty, ease(u)) - Math.sin(u * Math.PI) * c * 0.9;
    const nx = lerp(px, tx, ease(clamp(u + 0.03))), ny = lerp(py, ty, ease(clamp(u + 0.03))) - Math.sin(clamp(u + 0.03) * Math.PI) * c * 0.9;
    if (bug.squashed) { if (k.once("squash:" + bug.id)) { k.puff(x, y, 18, "60,190,170", c * 3, c * 0.12, "chunk", 0.7, c * 8); k.puff(x, y, 3, "214,178,112", c, c * 0.35, "smoke", 0.8); k.tone(500, 140, 0.2, "square", 0, 0.06); } return; }
    if (age < 0) {
      for (let j = 1; j < 5; j++) { const back = clamp(u - j * 0.06); ctx.save(); ctx.globalAlpha = 0.75; scarab(k, lerp(px, tx, ease(back)) + Math.sin(t * 9 + j * 2) * c * 0.22, lerp(py, ty, ease(back)) - Math.sin(back * Math.PI) * c * 0.9 + Math.cos(j * 3) * c * 0.18, c * 0.3, Math.atan2(ny - y, nx - x || 0.001) + Math.PI / 2, t * 24 + j); ctx.restore(); }
      scarab(k, x, y, c * 0.72, Math.atan2(ny - y, nx - x || 0.001) + Math.PI / 2, t * 24 + i);
      k.hit(bug.id, x, y, Math.max(56, c * 1.05), "Squash the scarab");
    } else if (k.once("bite:" + bug.id)) { k.puff(x, y, 9, "150,110,55", c * 2.5, c * 0.11, "chunk", 0.6, c * 9); k.tone(300, 120, 0.2, "square", 0, 0.05); }
  });
});
