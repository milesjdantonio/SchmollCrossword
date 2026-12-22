// What Factory Overload looks like: red alarm beacons, cogs and belts beside the board, steel presses on pistons with
// hazard stripes, power cables to cut, welding arms, and one press as wide as the board with its breaker box.
import type { Make } from "./custom-views";
import { FACTORY, type FactoryShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const FACTORY_CSS = markCss("dent", "background:linear-gradient(48deg,transparent 40%,rgba(210,224,232,.75) 41% 45%,transparent 46%),linear-gradient(-36deg,transparent 52%,rgba(20,26,32,.9) 53% 58%,transparent 59%),radial-gradient(ellipse at 40% 38%,rgba(120,138,150,.75),rgba(30,38,46,.9));box-shadow:inset 3px 3px 6px rgba(10,14,18,.8),inset -2px -2px 5px rgba(220,235,245,.5)")
  + markCss("weld", "background:linear-gradient(105deg,transparent 42%,rgba(255,240,190,.98) 46% 50%,rgba(255,130,30,.9) 51% 56%,transparent 60%),radial-gradient(ellipse,rgba(70,44,30,.6),rgba(28,20,18,.85));box-shadow:inset 0 0 9px 2px rgba(255,140,40,.8)");

const STEEL = "#8b9aa8", DARK = "#46535f", AMBER = "#ffb02e", RED = "#e8452f";

function cog(k: Kit<FactoryShow>, x: number, y: number, r: number, turn: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + turn, rr = r * (i % 4 < 2 ? 1 : 0.8); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  k.shape(pts, DARK, INK, 2.6);
  k.oval(x, y, r * 0.34, r * 0.34, STEEL, INK, 2.4);
}

function stripes(k: Kit<FactoryShow>, x: number, y: number, w: number, h: number) {
  const { ctx } = k;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = AMBER; ctx.fillRect(x, y, w, h);
  for (let i = -h; i < w + h; i += h * 1.3) k.shape([[x + i, y + h], [x + i + h * 0.65, y + h], [x + i + h * 1.65, y], [x + i + h, y]], INK, INK, 0);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(x, y, w, h);
}

// a press: a ram hanging on a piston, its face at `bottom`
function press(k: Kit<FactoryShow>, x: number, bottom: number, w: number, h: number) {
  const top = bottom - h;
  k.line([[x, -20], [x, top]], INK, w * 0.2); k.line([[x, -20], [x, top]], STEEL, w * 0.13);
  k.line([[x - w * 0.02, -20], [x - w * 0.02, top]], "#c9d4dd", w * 0.03);
  const g = k.ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, DARK); g.addColorStop(0.4, "#b3c0cc"); g.addColorStop(1, DARK);
  k.shape([[x - w * 0.3, top], [x + w * 0.3, top], [x + w / 2, top + h * 0.3], [x + w / 2, bottom], [x - w / 2, bottom], [x - w / 2, top + h * 0.3]], g, INK, 3.4);
  stripes(k, x - w / 2 + 3, bottom - h * 0.28, w - 6, h * 0.22);
  for (let i = 0; i < 4; i++) k.oval(x - w * 0.36 + i * w * 0.24, top + h * 0.45, w * 0.03, w * 0.03, "#dbe4ec", INK, 1.6);
}

// a power cable from the wall with a live plug on its end
function cable(k: Kit<FactoryShow>, from: [number, number], to: [number, number], cut: boolean, t: number) {
  const sag = Math.sin(t * 3) * 6;
  const mx = (from[0] + to[0]) / 2, my = Math.max(from[1], to[1]) + 34 + sag;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14, a = 1 - u; pts.push([a * a * from[0] + 2 * a * u * mx + u * u * to[0], a * a * from[1] + 2 * a * u * my + u * u * to[1]]); }
  const run = cut ? pts.slice(0, 8) : pts;
  k.line(run, INK, 10); k.line(run, cut ? "#55606a" : "#2f3a44", 6);
  if (!cut) { const i = Math.floor((t * 22) % 14); k.glow(pts[i]![0], pts[i]![1], 14, "255,230,120", 0.95); k.shape([[to[0] - 13, to[1] - 11], [to[0] + 13, to[1] - 11], [to[0] + 13, to[1] + 11], [to[0] - 13, to[1] + 11]], AMBER, INK, 3); }
}

export const createFactoryView: Make = kitView<FactoryShow>("factory", AMBER, k => {
  const { ctx, board: b, t, state: s } = k, c = b.cell, floor = b.top + b.side, mid = b.left + b.side / 2;
  const up = ease(clamp(t / 2)), done = clamp((t - s.great.land - 1) / 1.6), pulse = 0.5 + 0.5 * Math.sin(t * 7);
  // alarms
  const edge = ctx.createRadialGradient(mid, b.top + b.side / 2, b.side * 0.6, mid, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.62);
  edge.addColorStop(0, "rgba(30,40,50,0)"); edge.addColorStop(1, `rgba(${Math.round(30 + 110 * pulse * (t < 4 ? 1 : 0.4))},30,36,${0.62 * up * (1 - done)})`);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
  for (const side of [0, 1]) {
    const x = side ? b.w - 40 : 40, a = t * 4 * (side ? -1 : 1);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = up * (1 - done);
    const g = ctx.createLinearGradient(x, 46, x + Math.cos(a) * 320, 46 + Math.sin(a) * 320);
    g.addColorStop(0, "rgba(255,60,40,.6)"); g.addColorStop(1, "rgba(255,60,40,0)");
    k.shape([[x, 46], [x + Math.cos(a - 0.2) * 320, 46 + Math.sin(a - 0.2) * 320], [x + Math.cos(a + 0.2) * 320, 46 + Math.sin(a + 0.2) * 320]], g, INK, 0);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = up * (1 - done); k.glow(x, 46, 50, "255,80,50", 0.5 + 0.4 * pulse); k.oval(x, 46, 15, 15, RED, INK, 3); stripes(k, x - 20, 60, 40, 9); ctx.restore();
  }
  if (k.once("alarm")) for (let i = 0; i < 4; i++) { k.tone(620, 620, 0.22, "square", i * 0.6, 0.05); k.tone(440, 440, 0.22, "square", i * 0.6 + 0.3, 0.05); }
  if (!k.still && Math.random() < k.dt * 5 * (1 - done)) k.puff(Math.random() < 0.5 ? b.left - c * 1.2 : b.left + b.side + c * 1.2, floor + c * 0.6, 3, "210,220,230", c * 0.8, c * 0.45, "smoke", 1.4);

  // the belt the rows ride: rollers and cogs beside each row
  const belt = clamp((t - FACTORY.belt.from + 0.8) / 0.8) * clamp((FACTORY.belt.to + 1 - t) / 0.8);
  if (belt > 0) {
    ctx.save(); ctx.globalAlpha = belt;
    const rows = Math.round(b.side / c);
    for (let r = 0; r < rows; r++) for (const side of [0, 1]) cog(k, side ? b.left + b.side + c * 0.3 : b.left - c * 0.3, k.cy(r), c * 0.28, t * (r % 2 ? 4 : -4));
    for (let r = 0; r < rows; r++) {
      const dir = r % 2 ? 1 : -1;
      for (const x of [b.left - c * 0.82, b.left + b.side + c * 0.82]) k.line([[x - dir * 8, k.cy(r) - 9], [x + dir * 6, k.cy(r)], [x - dir * 8, k.cy(r) + 9]], AMBER, 4);
    }
    ctx.restore();
  }

  // presses, and the cables that feed them
  for (const [i, p] of s.presses.entries()) {
    const age = t - p.land, x = k.cx(p.c + 1), w = c * 2.9;
    if (t < p.from || age > 1) continue;
    const u = clamp((t - p.from) / (p.land - p.from)), side = i % 2;
    const wall: [number, number] = [side ? b.w + 10 : -10, k.cy(p.r)], plug: [number, number] = [side ? b.left + b.side + c * 0.95 : b.left - c * 0.95, k.cy(p.r + 1) + (side ? 0 : c * 0.2)];
    if (k.once("press:" + p.id)) { k.tone(70, 130, 1.6, "sawtooth", 0, 0.05); }
    if (age < 0) {
      ctx.fillStyle = `rgba(232,69,47,${(0.12 + 0.18 * pulse) * u})`; ctx.fillRect(b.left + p.c * c, b.top + p.r * c, c * 3, c * 3);
      ctx.strokeStyle = `rgba(255,176,46,${u})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.26, c * 0.16]); ctx.strokeRect(b.left + p.c * c + 2, b.top + p.r * c + 2, c * 3 - 4, c * 3 - 4); ctx.setLineDash([]);
    }
    cable(k, wall, plug, p.cut, t);
    if (!p.cut && age < 0) k.hit(p.id, plug[0], plug[1], Math.max(58, c), "Cut the power cable");
    if (p.cut && k.once("cut:" + p.id)) { k.puff(plug[0], plug[1], 26, "255,230,120", c * 4, c * 0.1, "spark", 0.6, c * 7); k.tone(1400, 120, 0.3, "square", 0, 0.07); }
    // it waits high, drops in the last tenth, and lifts away
    const high = b.top + p.r * c - c * 0.25, low = p.cut ? b.top + (p.r + 2) * c : b.top + (p.r + 3) * c;
    const bottom = age < -0.18 ? lerp(-c, high, ease(clamp(u * 1.8))) + (p.cut ? 0 : Math.sin(t * 30) * clamp(u - 0.7) * 6) : age < 0 ? lerp(high, low, clamp((age + 0.18) / 0.18)) : lerp(low, -c, ease(clamp((age - 0.35) / 0.65)));
    press(k, x, bottom, p.cut && age > -0.18 ? c * 1.1 : w, c * 1.25);
    if (age >= 0 && k.once("slam:" + p.id)) {
      k.shake(p.cut ? 4 : 13, p.cut ? 200 : 420); k.tone(p.cut ? 180 : 58, 26, p.cut ? 0.25 : 0.8, "sawtooth", 0, p.cut ? 0.07 : 0.17);
      if (!p.cut) { k.puff(x - w / 2, low, 12, "255,200,110", c * 6, c * 0.1, "spark", 0.5, c * 6); k.puff(x + w / 2, low, 12, "255,200,110", c * 6, c * 0.1, "spark", 0.5, c * 6); k.puff(x, low, 8, "190,200,210", c * 3, c * 0.45, "smoke", 1); }
    }
  }

  // welding arms
  for (const w of s.welds) {
    const age = t - w.burn, x = k.cx(w.c), y = k.cy(w.r);
    if (t < w.from || age > 0.5) continue;
    const u = clamp((t - w.from) / 0.45), back = clamp(age / 0.5), side = w.side ? 1 : -1;
    const base: [number, number] = [w.side ? b.w + 20 : -20, y - c * 2], elbow: [number, number] = [x + side * c * 1.6, y - c * 1.5];
    const reach = w.stopped ? 0 : ease(u) * (1 - back);
    const tip: [number, number] = [lerp(base[0], x + side * c * 0.3, reach || 0), lerp(base[1], y - c * 0.3, reach || 0)];
    if (w.stopped) { if (k.once("stop:" + w.id)) { k.puff(x, y - c * 0.3, 16, "200,215,225", c * 3, c * 0.12, "chunk", 0.8, c * 9); k.tone(360, 90, 0.3, "square", 0, 0.06); } continue; }
    const joint: [number, number] = [lerp(base[0], elbow[0], reach), lerp(base[1], elbow[1], reach)];
    k.line([base, joint, tip], INK, c * 0.24); k.line([base, joint, tip], "#d98a1e", c * 0.15);
    k.oval(joint[0], joint[1], c * 0.13, c * 0.13, DARK);
    k.oval(tip[0], tip[1], c * 0.16, c * 0.16, STEEL);
    if (age < 0 && u >= 1) {
      k.glow(x, y, c * (0.5 + Math.random() * 0.25), "180,225,255", 0.9);
      if (!k.still && Math.random() < k.dt * 50) k.puff(x, y, 2, Math.random() < 0.5 ? "255,220,140" : "190,230,255", c * 3.5, c * 0.08, "spark", 0.45, c * 9);
      if (k.once("zap:" + w.id)) k.tone(2000, 1500, FACTORY.spark - 0.45, "square", 0, 0.015);
    }
    if (age < 0) k.hit(w.id, tip[0], tip[1], Math.max(58, c * 1.1), "Knock the welder away");
  }

  // the great press, and the breaker that can stop it
  const g = s.great, age = t - g.land;
  if (t >= g.from && age < 1.4) {
    const u = clamp((t - g.from) / (g.land - g.from)), w = b.side + c * 0.9, h = c * 1.5;
    if (k.once("great")) { k.tone(40, 70, FACTORY.lower, "sawtooth", 0, 0.14); k.shake(6, 1200); }
    const whole = !g.halted, low = whole ? floor + c * 0.1 : b.top + (g.row + 1) * c, high = b.top - c * 0.35;
    if (age < 0) {
      ctx.fillStyle = `rgba(232,69,47,${(0.1 + 0.16 * pulse) * u})`;
      ctx.fillRect(b.left, whole ? b.top : b.top + g.row * c, b.side, whole ? b.side : c);
    }
    const bottom = age < -0.2 ? lerp(-c, high, ease(clamp(u * 1.3))) : age < 0 ? lerp(high, low, clamp((age + 0.2) / 0.2)) : lerp(low, -c * 2, ease(clamp((age - 0.5) / 0.9)));
    for (const dx of [-w * 0.34, w * 0.34]) { k.line([[mid + dx, -20], [mid + dx, bottom - h]], INK, c * 0.34); k.line([[mid + dx, -20], [mid + dx, bottom - h]], STEEL, c * 0.22); }
    ctx.save(); ctx.globalAlpha = whole && age > -0.2 && age < 0.5 ? 0.82 : 1;
    press(k, mid, bottom, whole ? w : w * 0.98, whole ? h : c);
    ctx.restore();
    if (age >= 0 && k.once("boom")) {
      k.shake(whole ? 22 : 10, 800); k.flash(whole ? 1 : 0.45); k.tone(36, 18, 1.8, "sawtooth", 0, whole ? 0.26 : 0.12);
      for (let i = 0; i < 9; i++) k.puff(b.left + b.side * i / 8, low, whole ? 7 : 2, "255,190,90", c * 7, c * 0.12, "spark", 0.7, c * 7);
      k.puff(mid, low, whole ? 24 : 6, "170,180,190", c * 6, c * 0.6, "smoke", 1.6);
    }
    // the breaker box
    const bx = mid, by = Math.min(b.h - c * 0.75, floor + c * 0.95), size = Math.max(62, c * 1.2);
    const open = s.targets.find(x => x.id === "breaker");
    if (age < 0) {
      k.shape([[bx - size * 0.55, by - size * 0.55], [bx + size * 0.55, by - size * 0.55], [bx + size * 0.55, by + size * 0.55], [bx - size * 0.55, by + size * 0.55]], DARK, INK, 3.4);
      stripes(k, bx - size * 0.5, by - size * 0.5, size, size * 0.18);
      const pulled = g.halted ? 1 : open ? 1 - open.hp / open.max : 0, a = lerp(-2.2, -0.9, pulled);
      const knob: [number, number] = [bx + Math.cos(a) * size * 0.45, by + size * 0.18 + Math.sin(a) * size * 0.45];
      k.line([[bx, by + size * 0.18], knob], INK, size * 0.14); k.line([[bx, by + size * 0.18], knob], "#c9d4dd", size * 0.08);
      k.oval(knob[0], knob[1], size * 0.13, size * 0.13, g.halted ? "#3fd07a" : RED);
      if (!g.halted) k.hit("breaker", bx, by, size * 1.15, "Throw the main breaker");
    }
  }
  // cogs in the corners, always turning
  ctx.save(); ctx.globalAlpha = up * (1 - done);
  cog(k, 26, b.h - 26, 62, t * 1.3); cog(k, 108, b.h - 4, 40, -t * 2);
  cog(k, b.w - 26, b.h - 26, 62, -t * 1.3); cog(k, b.w - 108, b.h - 4, 40, t * 2);
  ctx.restore();
  if (done > 0 && k.once("off")) { k.tone(300, 40, 1.6, "sawtooth", 0, 0.08); for (let i = 0; i < 8; i++) k.puff(b.left + hash(i) * b.side, floor, 4, "220,230,238", c, c * 0.5, "smoke", 1.6); }
});
