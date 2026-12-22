// What Core Meltdown looks like: a cave lit red, a floor of cracks, lava climbing the board with a crust on it, obsidian
// fists with magma in their seams, little rock golems climbing for a letter, red valve wheels, and the core under it all.
import type { Make } from "./custom-views";
import { MELT, type MeltShow } from "./effects-new";
import { clamp, ease, hash, INK, type Kit, kitView, lerp, markCss, TAU } from "./kit";

export const MELT_CSS = markCss("molten", "background:radial-gradient(ellipse at 50% 70%,rgba(255,214,90,.55),rgba(255,98,20,.5) 55%,rgba(130,22,4,.55));box-shadow:inset 0 0 12px 3px rgba(255,120,30,.85)")
  + markCss("smash", "background:linear-gradient(115deg,transparent 46%,rgba(255,120,30,.9) 47% 49%,transparent 50%),linear-gradient(60deg,transparent 56%,rgba(255,150,40,.75) 57% 58%,transparent 59%),radial-gradient(ellipse,rgba(40,24,24,.55),rgba(20,10,12,.78));box-shadow:inset 0 0 8px 2px rgba(255,100,30,.7)");

// an obsidian fist: faceted rock, four knuckles, magma showing through the seams
function fist(k: Kit<MeltShow>, x: number, bottom: number, w: number, crumble: number) {
  const { ctx } = k, h = w * 0.86, top = bottom - h;
  ctx.save();
  ctx.globalAlpha = 1 - crumble;
  const rock = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  rock.addColorStop(0, "#1b1018"); rock.addColorStop(0.45, "#4a333c"); rock.addColorStop(1, "#150c13");
  k.shape([[x - w * 0.34, -40], [x + w * 0.34, -40], [x + w * 0.3, top + h * 0.2], [x + w * 0.42, top + h * 0.34], [x - w * 0.42, top + h * 0.34], [x - w * 0.3, top + h * 0.2]], rock, "#0b0509", 4);
  k.shape([[x - w / 2, top + h * 0.4], [x - w * 0.36, top + h * 0.22], [x + w * 0.36, top + h * 0.24], [x + w / 2, top + h * 0.44], [x + w * 0.47, bottom - h * 0.2], [x - w * 0.47, bottom - h * 0.2]], rock, "#0b0509", 4);
  for (let i = 0; i < 4; i++) {
    const kx = x - w * 0.36 + i * w * 0.24;
    k.shape([[kx - w * 0.11, bottom - h * 0.26], [kx + w * 0.11, bottom - h * 0.27], [kx + w * 0.12, bottom - h * 0.07], [kx + w * 0.03, bottom], [kx - w * 0.09, bottom - h * 0.05]], rock, "#0b0509", 3.5);
  }
  ctx.globalCompositeOperation = "lighter";
  const beat = 0.65 + 0.35 * Math.sin(k.t * 9);
  for (const seam of [[[-0.3, 0.3], [-0.1, 0.46], [-0.18, 0.62]], [[0.26, 0.28], [0.12, 0.5], [0.3, 0.68]], [[-0.02, 0.24], [0.04, 0.4], [-0.02, 0.56], [0.08, 0.72]]] as const) {
    const points = seam.map(([a, b]) => [x + a * w, top + b * h] as [number, number]);
    k.line(points, `rgba(255,90,20,${0.5 * beat})`, 7);
    k.line(points, `rgba(255,214,110,${0.95 * beat})`, 2.4);
  }
  ctx.restore();
}

// a rock golem: boulders stacked into a body, two glowing eyes, arms out as it climbs
function golem(k: Kit<MeltShow>, x: number, y: number, s: number, step: number) {
  const sway = Math.sin(step * 9) * s * 0.06;
  const stone = "#56404a", dark = "#2b1c25";
  for (const side of [-1, 1]) {
    k.line([[x + side * s * 0.22, y - s * 0.05], [x + side * s * 0.42 + sway * side, y - s * 0.2 - Math.sin(step * 9) * s * 0.12 * side]], INK, s * 0.17);
    k.line([[x + side * s * 0.22, y - s * 0.05], [x + side * s * 0.42 + sway * side, y - s * 0.2 - Math.sin(step * 9) * s * 0.12 * side]], stone, s * 0.11);
    k.oval(x + side * s * 0.16, y + s * 0.3, s * 0.13, s * 0.1, dark);
  }
  k.shape([[x - s * 0.3, y - s * 0.08], [x - s * 0.14, y - s * 0.24], [x + s * 0.18, y - s * 0.22], [x + s * 0.3, y + s * 0.02], [x + s * 0.2, y + s * 0.24], [x - s * 0.2, y + s * 0.24]], stone);
  k.shape([[x - s * 0.18 + sway, y - s * 0.4], [x + s * 0.02 + sway, y - s * 0.5], [x + s * 0.2 + sway, y - s * 0.36], [x + s * 0.12 + sway, y - s * 0.2], [x - s * 0.14 + sway, y - s * 0.2]], stone);
  k.line([[x - s * 0.1, y - s * 0.1], [x + s * 0.02, y + s * 0.05], [x - s * 0.04, y + s * 0.18]], "#ff8a2b", 2);
  for (const side of [-1, 1]) { k.glow(x + side * s * 0.07 + sway, y - s * 0.34, s * 0.14, "255,180,60", 0.9); k.oval(x + side * s * 0.07 + sway, y - s * 0.34, s * 0.045, s * 0.035, "#ffe9a0", INK, 0); }
}

// a coolant valve: a red wheel on a pipe
function valve(k: Kit<MeltShow>, x: number, y: number, s: number, turn: number, shut: boolean) {
  k.line([[x, y + s * 0.3], [x, y + s * 0.75]], INK, s * 0.26);
  k.line([[x, y + s * 0.3], [x, y + s * 0.75]], "#6d7b86", s * 0.18);
  const colour = shut ? "#3fc7e8" : "#e8452f";
  k.ctx.save();
  k.ctx.translate(x, y); k.ctx.rotate(turn);
  k.oval(0, 0, s * 0.42, s * 0.42, "rgba(0,0,0,0)", INK, s * 0.16);
  k.oval(0, 0, s * 0.42, s * 0.42, "rgba(0,0,0,0)", colour, s * 0.09);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; k.line([[-Math.cos(a) * s * 0.4, -Math.sin(a) * s * 0.4], [Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4]], colour, s * 0.07); }
  k.oval(0, 0, s * 0.11, s * 0.11, "#ffd23f");
  k.ctx.restore();
}

export const createMeltView: Make = (...args) => {
  let shown = 0;
  return kitView<MeltShow>("meltdown", "#ff8a2b", k => {
    const { ctx, board: b, t, state: s } = k, c = b.cell;
    const up = ease(clamp(t / 2.5)), cool = clamp((t - MELT.erupt - 2) / 2);
    // the cave turns red
    const edge = ctx.createRadialGradient(b.left + b.side / 2, b.top + b.side / 2, b.side * 0.55, b.left + b.side / 2, b.top + b.side / 2, Math.hypot(b.w, b.h) * 0.6);
    edge.addColorStop(0, "rgba(120,20,0,0)"); edge.addColorStop(1, `rgba(96,14,2,${0.62 * up * (1 - cool * 0.6)})`);
    ctx.fillStyle = edge; ctx.fillRect(0, 0, b.w, b.h);
    if (k.once("omen")) { k.tone(48, 30, 3, "sawtooth", 0, 0.14); k.shake(9, 900); }
    // cracks in the floor, running out from under the board
    const floor = b.top + b.side + 6;
    for (let i = 0; i < 11; i++) {
      const x0 = b.left + b.side * (i / 10), dir = (i - 5) * 0.34;
      const pts: [number, number][] = [[x0, floor]];
      for (let j = 1; j <= 6; j++) pts.push([x0 + dir * j * c * 0.5 * up + (hash(i, j) - 0.5) * c * 0.5, floor + (b.h - floor) * (j / 6) * up]);
      k.line(pts, `rgba(255,96,20,${0.5 * (1 - cool)})`, 7);
      k.line(pts, `rgba(255,206,100,${0.9 * (1 - cool)})`, 2);
    }
    if (!k.still && Math.random() < k.dt * 26 * (1 - cool)) k.puff(b.left - c + Math.random() * (b.side + c * 2), b.h, 1, "255,150,50", 90, 5, "spark", 2.2, -260);

    // the lava
    shown = lerp(shown, s.level, clamp(k.dt * 2.4));
    const height = (shown + 0.22 * up) * c * (1 - cool), top = b.top + b.side - height, left = b.left - c * 0.35, right = b.left + b.side + c * 0.35, bottom = b.top + b.side + 12;
    if (height > 2) {
      const wave = (x: number) => Math.sin(x * 0.045 + t * 2.1) * c * 0.06 + Math.sin(x * 0.1 - t * 1.4) * c * 0.03;
      const surface: [number, number][] = [];
      for (let x = left; x <= right; x += 9) surface.push([x, top + wave(x)]);
      const body = ctx.createLinearGradient(0, top, 0, bottom);
      body.addColorStop(0, "rgba(255,196,70,.62)"); body.addColorStop(0.18, "rgba(255,110,22,.56)"); body.addColorStop(1, "rgba(120,16,4,.72)");
      k.shape([...surface, [right, bottom], [left, bottom]], body, INK, 0);
      k.line(surface, "rgba(255,230,140,.95)", 4);
      k.line(surface, "rgba(255,110,20,.45)", 11);
      // plates of crust drifting, and bubbles bursting
      for (let i = 0; i < 9; i++) {
        const x = left + ((hash(i) * (right - left) + t * c * 0.14 * (i % 2 ? 1 : -1)) % (right - left) + (right - left)) % (right - left), y = top + 10 + hash(i, 2) * Math.max(0, height - 18);
        k.oval(x, y, c * (0.12 + hash(i, 3) * 0.16), c * 0.05, "rgba(52,18,14,.7)", "rgba(255,120,30,.8)", 1.5);
      }
      if (!k.still && Math.random() < k.dt * 9) k.puff(left + Math.random() * (right - left), top + 6, 3, "255,170,60", c * 1.6, c * 0.1, "drop", 0.7, c * 6);
    }

    // the valves that hold the next row back
    for (const [i, v] of s.valves.entries()) {
      const side = i % 2, x = side ? b.left + b.side + c * 0.55 : b.left - c * 0.55, y = b.top + b.side - c * (i + 1.5);
      const live = !v.shut && t < v.at;
      if (t > v.at + 1.4 && !v.shut) continue;
      if (k.once("valve:" + v.id)) { k.tone(420, 700, 0.3, "square", 0, 0.04); k.puff(x, y, 12, "230,240,255", c * 2, c * 0.3, "smoke", 0.8); }
      valve(k, x, y, c * 0.85, v.shut ? 1.6 + Math.sin(t * 2) * 0.05 : Math.sin(t * 7) * 0.12, v.shut);
      if (v.shut && !k.still && Math.random() < k.dt * 8) k.puff(x, y - c * 0.3, 1, "200,236,255", c, c * 0.35, "smoke", 1.1);
      k.hit(v.id, x, y, c * 1.15, "Shut the coolant valve");
      if (live) { ctx.strokeStyle = "rgba(255,214,150,.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, c * 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((v.at - t) / MELT.valve)); ctx.stroke(); }
    }

    // golems climbing up out of the floor for a letter
    for (const g of s.golems) {
      const u = clamp((t - g.born) / (g.arrive - g.born)), tx = k.cx(g.c), ty = k.cy(g.r);
      if (g.dead) { if (k.once("dead:" + g.id)) { k.puff(tx, lerp(floor + c, ty, u), 14, "110,86,96", c * 4, c * 0.14, "chunk", 0.9, c * 10); k.tone(300, 80, 0.35, "square", 0, 0.06); } continue; }
      if (t > g.arrive + 0.5) continue;
      if (k.once("golem:" + g.id)) k.tone(90, 160, 0.6, "sawtooth", 0, 0.06);
      const x = lerp(tx + (hash(g.r, g.c) - 0.5) * c * 3, tx, ease(u)), y = lerp(floor + c * 0.9, ty, u);
      golem(k, x, y, c * 1.05, t);
      k.hit(g.id, x, y, c * 1.1, "Crumble the golem");
      if (u >= 1 && k.once("grab:" + g.id)) { k.puff(tx, ty, 10, "255,150,50", c * 3, c * 0.12, "spark", 0.5); k.tone(700, 200, 0.2, "square", 0, 0.05); }
    }

    // the obsidian fists
    for (const f of s.fists) {
      const age = t - f.land, x = k.cx(f.c + 1), y = k.cy(f.r + 1), w = c * 2.7;
      if (t < f.from || age > 1.3) continue;
      if (k.once("warn:" + f.id)) { k.tone(120, 70, 1.4, "sawtooth", 0, 0.07); }
      if (age < 0) {
        const u = clamp((t - f.from) / (f.land - f.from)), pulse = 0.5 + 0.5 * Math.sin(t * 14);
        ctx.fillStyle = `rgba(255,70,20,${(0.14 + 0.16 * pulse) * u})`;
        ctx.fillRect(b.left + f.c * c, b.top + f.r * c, c * 3, c * 3);
        ctx.strokeStyle = `rgba(255,190,90,${0.9 * u})`; ctx.lineWidth = 3; ctx.setLineDash([c * 0.28, c * 0.18]); ctx.lineDashOffset = t * c * 2;
        ctx.strokeRect(b.left + f.c * c + 2, b.top + f.r * c + 2, c * 3 - 4, c * 3 - 4); ctx.setLineDash([]);
        const bottom = lerp(-c, b.top + f.r * c - c * 0.15, ease(clamp(u * 1.6)));
        fist(k, x, bottom, w, f.crumbled ? clamp(u) : 0);
        if (f.crumbled && k.once("crumble:" + f.id)) { k.puff(x, bottom - w * 0.3, 26, "96,70,84", c * 6, c * 0.2, "chunk", 1.1, c * 11); k.tone(220, 60, 0.6, "square", 0, 0.08); }
        if (!f.crumbled) k.hit(f.id, x, bottom - w * 0.34, c * 1.3, "Break the fist");
      } else {
        if (!f.crumbled) fist(k, x, age < 0.1 ? lerp(b.top + f.r * c, y + c * 1.5, age / 0.1) : y + c * 1.5 - ease(clamp((age - 0.6) / 0.7)) * (y + c * 3), w, clamp((age - 0.9) / 0.4));
        if (k.once("slam:" + f.id)) {
          const big = !f.crumbled;
          k.shake(big ? 16 : 6, big ? 600 : 250); if (big) k.flash(0.7);
          k.tone(big ? 52 : 200, 24, big ? 1.2 : 0.3, "sawtooth", 0, big ? 0.2 : 0.08);
          k.puff(x, y, big ? 34 : 10, "255,150,50", c * 8, c * 0.14, "spark", 0.7, c * 6);
          k.puff(x, y + (big ? c : 0), big ? 20 : 6, "80,56,66", c * 5, c * 0.2, "chunk", 1, c * 12);
          k.puff(x, y, big ? 8 : 2, "70,50,56", c * 1.4, c * 0.6, "smoke", 1.4);
        }
      }
    }

    // the core, under the board: it cracks open, and unless vented it sends rings of fire across
    if (t >= s.core.from - 0.6 && t < s.core.fire + 2.6) {
      const x = b.left + b.side / 2, y = Math.min(b.h - c * 0.75, floor + c * 0.85), u = ease(clamp((t - s.core.from + 0.6) / 1.2)), r = c * 0.62 * u * (1 + 0.08 * Math.sin(t * 11));
      k.glow(x, y, r * 3, "255,130,30", 0.7 * u);
      k.oval(x, y, r, r, s.core.vented ? "#5a3a40" : "#3a0d06", INK, 4);
      const hot = s.core.vented ? "150,220,255" : "255,214,100";
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; k.line([[x, y], [x + Math.cos(a) * r * 0.55 + (hash(i) - 0.5) * r * 0.3, y + Math.sin(a) * r * 0.55], [x + Math.cos(a + 0.2) * r * 0.96, y + Math.sin(a + 0.2) * r * 0.96]], `rgba(${hot},.95)`, 3); }
      if (t < s.core.fire) { if (!s.core.vented) k.hit("core", x, y, c * 1.35, "Vent the core"); }
      else {
        const age = t - s.core.fire, cx = b.left + b.side / 2, cy = b.top + b.side / 2;
        if (k.once("erupt")) { k.shake(s.core.vented ? 7 : 20, 900); k.flash(s.core.vented ? 0.3 : 1); k.tone(40, 20, 2, "sawtooth", 0, s.core.vented ? 0.1 : 0.24); k.puff(cx, cy, s.core.vented ? 16 : 60, "255,190,80", c * 9, c * 0.16, "spark", 0.9, c * 4); }
        const reach = s.core.vented ? 1.2 : b.side / c;
        const R = c * Math.min(reach, age / MELT.ring + 0.3), a = clamp(1 - (age - reach * MELT.ring) / 0.8);
        if (a > 0 && R > 0) {
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = `rgba(255,120,30,${0.5 * a})`; ctx.lineWidth = c * 0.7; ctx.strokeRect(cx - R, cy - R, R * 2, R * 2);
          ctx.strokeStyle = `rgba(255,226,140,${0.95 * a})`; ctx.lineWidth = c * 0.18; ctx.strokeRect(cx - R, cy - R, R * 2, R * 2);
          ctx.restore();
          if (!k.still) for (let i = 0; i < 3; i++) { const side = Math.random() * 4 | 0, o = (Math.random() * 2 - 1) * R; k.puff(side < 2 ? cx + o : cx + (side === 2 ? -R : R), side < 2 ? cy + (side ? R : -R) : cy + o, 1, "255,150,40", c * 2, c * 0.3, "glow", 0.5); }
        }
      }
    }
  })(...args);
};
