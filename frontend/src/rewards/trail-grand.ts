// The epic and legendary typing trails (trail-scenes.ts has the rest).
import type { C, Pt, SceneOf, Trail } from "./trail-stage";
import { ball, bird, clamp, cloud, curve, die, DOVE, E, edge, edgeAt, flame, flower, gift, INK, jag, lerp, letterOf, line, paint, petal, PHOENIX, pick, rand, seg, skull, spring, star4, taper, TAU } from "./trail-art";

const RAINBOW = ["#f0384a", "#ff8a1e", "#ffc81e", "#35b85a", "#2a94ee", "#6a4ad8", "#d84ab8"];
const UP = -Math.PI / 2;
/** the way in from the last square, or in from above and behind */
const wayIn = (t: Trail, solo: Pt): Pt => t.from ?? solo;

export const GRAND: Record<string, SceneOf> = {
  // ---- epic ----
  "Hearts": { needs: ["heart"], play(t) {
    t.put(0, 0.98, (c, _k, now) => {
      const up = E.back(clamp(now / 0.2)), beat = [0.32, 0.56].reduce((s, w) => s + Math.exp(-(((now - w) / 0.055) ** 2)), 0), gone = seg(now, 0.8, 0.98), y = -0.4 - up * 0.42;
      t.glow(c, "#ff3a6a", 0, y, (0.6 + beat * 0.3) * (1 - gone), 0.5); t.pic(c, "heart", 0, y, 0.9 * up * (1 + beat * 0.24 + gone * 0.35), Math.sin(now * 5) * 0.06, 1 - gone);
    });
    [0.32, 0.56].forEach(w => t.put(w, 0.36, (c, k) => { const r = 0.46 + E.out(k) * 0.32; c.globalAlpha = 1 - k; for (const s of [-1, 1]) { c.beginPath(); c.arc(0, -0.82, r, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6); c.lineWidth = 0.06 * (1 - k * 0.6); c.strokeStyle = "#ff3a6a"; c.stroke(); } }));
    // it breaks into little ones, that float up
    [-0.62, -0.28, 0.06, 0.34, 0.6].slice(0, t.few < 1 ? 3 : 5).forEach((x, i) => t.put(0.8, 0.62, (c, k) => t.pic(c, "heart", x * E.out(k) * 1.15 + Math.sin(k * 7 + i) * 0.05, -0.86 - E.out(k) * (0.4 + (i % 2) * 0.28), 0.3 * E.back(clamp(k * 5)), x * 0.7 + Math.sin(k * 8 + i) * 0.2, Math.min(1, (1 - k) * 2.6))));
  } },
  "Embers": { play(t) {
    // the square's edge catches like paper, and the fire runs both ways round it
    const start = t.back < 0 ? 0.87 : 0.38, spots = Array.from({ length: 26 }, () => rand(0.6, 1.3)), ash = Array.from({ length: Math.round(9 * t.few) }, () => ({ x: rand(-0.45, 0.45), p: rand(0, 6), v: rand(0.8, 1.4), s: rand(0.05, 0.09), wait: rand(0.1, 0.6) }));
    t.put(0, 1.2, (c, k, now) => {
      const far = E.both(clamp(now / 0.55)) * 0.5, a = Math.min(1, (1 - k) * 3);
      c.globalAlpha = a; for (const [tone, w] of [["#2a1a18", 0.13], ["#c0300a", 0.075], ["#ffa01e", 0.032]] as const) line(c, edge(start - far, start + far, 0.48), tone, w * (0.92 + 0.08 * Math.sin(now * 23)), null);
      spots.forEach((h, i) => { const o = (i / 25 - 0.5), near = 1 - Math.abs(Math.abs(o) - far) * 7; if (near <= 0) return; const p = edgeAt(start + o, 0.48); flame(c, p[0], p[1] + 0.05, 0.19, 0.42 * h * near * a, Math.sin(now * 21 + i * 2)); });
      for (const f of ash) { const q = seg(now, f.wait, f.wait + 0.6); if (q <= 0 || q >= 1) continue; const x = f.x + Math.sin(q * 6 + f.p) * 0.2, y = -0.3 - q * f.v; c.save(); c.translate(x, y); c.rotate(f.p + q * 5); c.scale(1, Math.cos(q * 9 + f.p)); c.globalAlpha = 1 - q; c.fillStyle = "#4a3a3a"; c.fillRect(-f.s, -f.s * 0.6, f.s * 2, f.s * 1.2); c.restore(); }
    });
    t.every(0.08, 0.85, 0.07 / t.few, () => { const p = edgeAt(rand(0, 1), 0.46); t.bits({ shape: "spark", colors: ["#ff6a12", "#ffb020", "#e2380c"], n: 2, angle: UP, spread: 0.6, speed: [0.9, 2.6], gravity: -1.5, size: [0.024, 0.045], life: [0.4, 0.8] }, p); });
  } },
  "Tiny Ghosts": { needs: ["ghost"], play(t) {
    const b = t.back;
    t.put(0, 1.3, (c, _k, now) => {
      // peeks, looks both ways, then jumps up with a boo
      const peek = E.out(clamp(now / 0.18)) * 0.42, jump = E.back(seg(now, 0.5, 0.7)), fade = seg(now, 0.92, 1.3), y = -0.1 - peek - jump * 0.62 - fade * 0.4, x = Math.sin(seg(now, 0.16, 0.5) * TAU) * 0.16 * b;
      c.save(); if (jump < 0.05) { c.beginPath(); c.rect(-2, -3, 4, 2.52); c.clip(); }
      t.glow(c, "#8a7af0", x, y, 0.75 * (0.4 + jump * 0.6), 0.5 * (1 - fade)); t.pic(c, "ghost", x, y, 0.9 * (1 + jump * 0.16 + fade * 0.3), x * 0.7 + Math.sin(now * 9) * 0.07 * jump, 1 - fade, 1 + Math.sin(now * 12) * 0.05, 1 - Math.sin(now * 12) * 0.05); c.restore();
      if (jump > 0.05) { c.globalAlpha = 1 - fade; for (let i = 0; i < 6; i++) { const a = -2.75 + i * 0.47, r = 0.6 + jump * 0.1; line(c, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + 0.15), y + Math.sin(a) * (r + 0.15)]], "#6a5ad0", 0.05, null); } }
    });
    [0, 1].forEach(i => t.put(0.58 + i * 0.08, 0.75, (c, k) => { const s = i ? 1 : -1, x = s * (0.25 + E.out(k) * 0.6) + Math.sin(k * 9) * 0.06, y = -0.75 - k * 0.65; t.glow(c, "#8a7af0", x, y, 0.28, 0.5 * (1 - k)); t.pic(c, "ghost", x, y, 0.38, s * 0.3 + Math.sin(k * 9) * 0.2, Math.min(1, k * 6, (1 - k) * 2.2), s); }));
  } },
  "Tiny Rockets": { needs: ["rocket"], play(t) {
    [[-0.95, 0, 1.5], [0.02, 0.09, 1.8], [0.85, 0.18, 1.4]].forEach(([lean, wait, high], i) => {
      const b: Pt = [lean! * 0.86, -high!], way = (k: number) => curve([lean! * 0.2, -0.3], [lean! * 0.25, -high! * 0.75], b, E.in(k) * 0.55 + k * 0.45), go = 0.48;
      t.put(wait!, go + 0.4, (c, _k, now) => { for (let q = 0; q < 6; q++) { const u = q / 6; if (u * go > now) break; const age = now - u * go, p = way(u); t.puff(c, "#f2f2f8", "#9aa4bc", p[0], p[1] + age * 0.12, 0.07 + age * 0.17, 1 - age * 1.7, q); } });
      t.put(wait!, go, (c, k, now) => { const p = way(k), q = way(Math.min(1, k + 0.02)), a = Math.atan2(q[1] - p[1], q[0] - p[0]); c.save(); c.translate(p[0], p[1]); c.rotate(a - Math.PI / 2); flame(c, 0, -0.12, 0.17, 0.4 * (0.8 + 0.2 * Math.sin(now * 60)), Math.sin(now * 40)); c.restore(); t.pic(c, "rocket", p[0], p[1], 0.52, a + Math.PI / 2); });
      t.cue(wait! + go, () => t.bits({ shape: "star", colors: [["#f0384a", "#ffc81e"], ["#2a94ee", "#6ae0d0"], ["#a04ad8", "#ff8ac8"]][i]!, n: 11, speed: [1.4, 3.2], gravity: 3.4, size: [0.05, 0.09], life: [0.4, 0.75] }, b));
      t.put(wait! + go, 0.32, (c, k) => { c.globalAlpha = 1 - k; c.beginPath(); c.arc(b[0], b[1], 0.1 + E.out(k) * 0.36, 0, 7); c.lineWidth = 0.09 * (1 - k); c.strokeStyle = ["#f0384a", "#2a94ee", "#a04ad8"][i]!; c.stroke(); });
    });
  } },
  "Tiny Planets": { play(t) {
    const list = [{ r: 0.19, c: "#ff9a4a", s: "#b0481a", ring: "#ffd88a", p: 0 }, { r: 0.145, c: "#4ac0f0", s: "#1a6ab8", ring: "", p: TAU / 3 }, { r: 0.12, c: "#c07af0", s: "#6a2ab0", ring: "", p: TAU * 2 / 3 }], tilt = -0.32 * t.back;
    // (what's behind the square is hidden by it)
    t.put(0, 1.35, (c, k, now) => {
      const on = Math.min(E.back(clamp(now / 0.25)), (1 - k) * 4), R = 0.88 * (0.55 + 0.45 * E.out(clamp(now / 0.4))) + E.in(seg(k, 0.75, 1)) * 0.6, turn = 1.1 + now * 5;
      c.rotate(tilt); c.globalAlpha = Math.min(1, on) * 0.5; c.setLineDash([0.05, 0.09]); c.beginPath(); c.ellipse(0, 0, R, R * 0.36, 0, 0, Math.PI); c.lineWidth = 0.03; c.strokeStyle = "#6a5ad0"; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      list.map(p => ({ p, a: p.p + turn })).sort((x, y) => Math.sin(x.a) - Math.sin(y.a)).forEach(({ p, a }) => {
        const x = Math.cos(a) * R, z = Math.sin(a), y = z * R * 0.36, size = p.r * (1 + z * 0.28) * on; if (z < 0 && Math.abs(x) < 0.47) return;
        c.globalAlpha = 0.45; taper(c, Array.from({ length: 8 }, (_, i) => { const q = a - 0.75 + i / 7 * 0.75; return [Math.cos(q) * R, Math.sin(q) * R * 0.36] as Pt; }).filter(q => q[1] > 0 || Math.abs(q[0]) > 0.47), p.c, size * 1.3); c.globalAlpha = 1;
        if (p.ring) { c.beginPath(); c.ellipse(x, y, size * 1.75, size * 0.5, 0.35, Math.PI, TAU); c.lineWidth = 0.075; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.04; c.strokeStyle = p.ring; c.stroke(); }
        ball(c, x, y, size, p.c, p.s, 0.028); c.beginPath(); c.arc(x + size * 0.25, y + size * 0.2, size * 0.2, 0, 7); c.fillStyle = p.s; c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1;
        if (p.ring) { c.beginPath(); c.ellipse(x, y, size * 1.75, size * 0.5, 0.35, 0, Math.PI); c.lineWidth = 0.075; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.04; c.strokeStyle = p.ring; c.stroke(); }
      });
    });
  } },
  "Little Glitches": { needs: ["glitchling"], play(t) {
    const step = t.calm ? 0.2 : 0.075, hops: Pt[] = [[-0.38, -0.82], [0.2, -0.95], [0.42, -0.72], [-0.05, -1.12], [t.back * 0.5, -0.9]]; let f = -1, bars: number[][] = [];
    t.put(0, 1.05, (c, k, now) => {
      const n = Math.floor(now / step), hop = pick(hops, Math.floor(now / 0.21)), ink = now % 0.21 < 0.04;
      if (n !== f) { f = n; bars = Array.from({ length: 6 }, () => [rand(-0.7, 0.1), rand(-0.5, 0.45), rand(0.25, 0.75), rand(0.03, 0.09), Math.floor(rand(0, 3))]); }
      const a = Math.min(1, (1 - k) * 4) * Math.max(0, 1 - now * 1.6); if (a > 0) for (const [x, y, w, h, i] of bars) { c.globalAlpha = a * 0.75; c.fillStyle = ["#ff2e7a", "#12c8e8", "#6a2af0"][i!]!; c.fillRect(x!, y!, w!, h!); }
      const x = hop[0], y = hop[1], size = 0.8, gone = seg(k, 0.82, 1); c.globalAlpha = 0.85;
      // it's two colours out of line, and breaks up into blocks as it goes
      if (ink || gone > 0) { for (let i = 0; i < 9; i++) { c.globalAlpha = 1 - gone; c.fillStyle = ["#ff2e7a", "#12c8e8", "#6a2af0"][i % 3]!; const o = 0.1 + gone * 0.5; c.fillRect(x + Math.round((i % 3 - 1) * (0.2 + o) * 9) / 9 - 0.06, y + Math.round((Math.floor(i / 3) - 1) * (0.2 + o) * 9) / 9 - 0.06, 0.12, 0.12); } if (gone > 0.3) return; }
      const off = 0.045 + (n % 3 === 0 ? 0.05 : 0); t.glow(c, "#ff2e7a", x - off * 2, y, size * 0.55, 0.45); t.glow(c, "#12c8e8", x + off * 2, y, size * 0.55, 0.45); t.pic(c, "glitchling", x, y, size, 0, 1 - gone, ink ? 1.35 : 1, ink ? 0.6 : 1);
    });
  } },
  "Ink Pals": { needs: ["octopus"], play(t) {
    const b = t.back, blobs = Array.from({ length: 9 }, () => ({ a: rand(-2.5, -0.64), far: rand(0.35, 0.95), r: rand(0.13, 0.25) }));
    t.put(0.4, 0.8, (c, k) => { const e = E.out(k); c.globalAlpha = Math.min(1, (1 - k) * 2.2); c.fillStyle = "#2c2c8c"; c.beginPath(); for (const q of blobs) { const x = b * 0.12 + Math.cos(q.a) * q.far * e, y = -0.72 + Math.sin(q.a) * q.far * e * 0.8, r = q.r * E.back(clamp(k * 4)) * (1 - k * 0.3); c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.fillStyle = "#6a6ad8"; c.beginPath(); for (const q of blobs.slice(0, 5)) { const x = b * 0.12 + Math.cos(q.a) * q.far * e - q.r * 0.3, y = -0.72 + Math.sin(q.a) * q.far * e * 0.8 - q.r * 0.35; c.moveTo(x + q.r * 0.22, y); c.arc(x, y, q.r * 0.22, 0, 7); } c.fill(); });
    t.put(0, 1.15, (c, _k, now) => {
      c.beginPath(); c.rect(-2, -3, 4, 2.53); c.clip();
      const up = now < 0.72 ? E.back(clamp(now / 0.22)) : 1 - E.in(seg(now, 0.72, 0.95)), sq = Math.exp(-(((now - 0.38) / 0.05) ** 2)), y = -0.28 - up * 0.52;
      t.pic(c, "octopus", Math.sin(now * 7) * 0.05, y + sq * 0.12, 0.98, Math.sin(now * 8) * 0.08, 1, 1 + sq * 0.25 + Math.sin(now * 14) * 0.03, 1 - sq * 0.25);
    });
    t.cue(0.42, () => t.bits({ shape: "circle", colors: ["#2c2c8c", "#5252c4"], n: 11, angle: UP, spread: 1.2, speed: [1.6, 3.8], gravity: 8, size: [0.03, 0.06], life: [0.4, 0.75] }, [0, -0.7]));
  } },
  "Peace Doves": { needs: ["leaf"], play(t) {
    const b = t.back, a: Pt = [-b * 0.15, -0.35], mid: Pt = [-b * 0.4, -1.4], d: Pt = [b * 1.55, -1.95], p = rand(0, 6), at = (now: number) => curve(a, mid, d, clamp(now / 1.05) ** 1.25);
    t.put(0, 1.12, (c, _k, now) => { const q = at(now), flap = Math.sin(now * 24), on = Math.min(1, now * 9, (1.12 - now) * 5); t.glow(c, "#7ab0f0", q[0], q[1], 0.72, 0.55 * on); c.globalAlpha = on; c.translate(q[0], q[1] - flap * 0.045); c.scale(b, 1); c.rotate(-0.3); bird(c, 0.95 * (0.65 + 0.35 * clamp(now / 0.2)), flap * 0.75 + 0.2, DOVE);
      // the olive branch in its beak
      c.translate(0.47, -0.08); line(c, [[0, 0], [0.12, 0.05], [0.24, 0.04]], "#5a7a2a", 0.028, INK, 0.015); for (const [x, y, r] of [[0.08, -0.03, -0.9], [0.13, 0.12, 0.8], [0.2, -0.02, -0.6], [0.25, 0.09, 0.5]] as const) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.ellipse(0.04, 0, 0.065, 0.028, 0, 0, 7); paint(c, "#7ab83a", 0.014); c.restore(); } });
    [0.3, 0.55].forEach((w, i) => { const q = at(w); t.put(w, 0.8, (c, k) => { const x = q[0] + Math.sin(k * 6 + p + i) * 0.16, y = q[1] + k * 0.85; if (i) { t.glow(c, "#7ab0f0", x, y, 0.16, 0.5 * (1 - k)); c.translate(x, y); c.rotate(Math.sin(k * 6 + p) * 0.8); c.globalAlpha = Math.min(1, (1 - k) * 3); petal(c, 0.26, 0.12, "#ffffff", "#c4d4ea", "#5a78a8"); } else t.pic(c, "leaf", x, y, 0.26, Math.sin(k * 6 + p) * 0.9, Math.min(1, (1 - k) * 3)); }); });
  } },
  "Snow Pals": { needs: ["tophat"], play(t) {
    const b = t.back;
    t.put(0, 1.45, (c, _k, now) => {
      const melt = E.in(seg(now, 1.15, 1.45)), sway = Math.sin(now * 8) * 0.04 * (now > 0.5 ? 1 : 0); c.translate(0, -0.48); c.scale(1 + melt * 0.5, 1 - melt); c.globalAlpha = Math.min(1, (1 - melt) * 3); c.rotate(sway);
      const drop = (wait: number, rest: number) => lerp(-1.6, rest, Math.min(1, E.land(seg(now, wait, wait + 0.24)))), ink = "#4a6a9a", snow = (y: number, r: number) => { c.beginPath(); c.arc(0, y, r, 0, 7); paint(c, "#c4d8f0", 0.03, ink); c.beginPath(); c.arc(-r * 0.1, y - r * 0.1, r * 0.86, 0, 7); c.fillStyle = "#ffffff"; c.fill(); };
      const y1 = drop(0, -0.25), y2 = now > 0.12 ? drop(0.12, -0.64) : null, y3 = now > 0.24 ? drop(0.24, -0.93) : null, hat = now > 0.38 ? drop(0.38, -1.19) : null;
      // one stick arm waves
      if (y2 !== null && now > 0.45) { const w = Math.sin(now * 17) * 0.4; line(c, [[-b * 0.18, y2], [-b * 0.4, y2 - 0.05]], "#7a4a2a", 0.04, null); line(c, [[b * 0.18, y2], [b * 0.4, y2 - 0.16], [b * (0.44 + w * 0.13), y2 - 0.4]], "#7a4a2a", 0.04, null); }
      snow(y1, 0.27); if (y2 !== null) { snow(y2, 0.2); c.fillStyle = INK; for (const o of [-0.07, 0.05]) { c.beginPath(); c.arc(0, y2 + o, 0.024, 0, 7); c.fill(); } }
      if (y3 !== null) { snow(y3, 0.16); c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.055, y3 - 0.035, 0.021, 0, 7); c.fill(); } c.beginPath(); c.moveTo(0, y3 - 0.012); c.lineTo(b * 0.17, y3 + 0.03); c.lineTo(0, y3 + 0.045); c.closePath(); paint(c, "#ff8a2a", 0.014); c.beginPath(); c.roundRect(-0.15, y3 + 0.11, 0.3, 0.065, 0.03); paint(c, "#e8384a", 0.018); }
      if (hat !== null) t.pic(c, "tophat", 0, hat, 0.44, sway * 2);
    });
    [0.11, 0.23, 0.35].forEach((w, i) => t.cue(w, () => t.bits({ shape: "circle", colors: ["#b4d0f0", "#8ab4e0"], n: 5, speed: [0.8, 2], gravity: 5, size: [0.025, 0.05], life: [0.3, 0.5] }, [0, -0.5 - i * 0.35])));
  } },
  "Presents": { needs: ["star"], play(t) {
    const hit = 0.18, open = 0.42, b = t.back;
    t.put(open, 0.72, (c, k, now) => { const p = E.out(clamp(k * 1.6)), y = -0.85 - p * 0.55; if (k < 0.75) spring(c, 0, -0.78, y + 0.1, 0.17); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + now * 1.6; c.globalAlpha = (1 - k) * 0.8; line(c, [[Math.cos(a) * 0.36, y + Math.sin(a) * 0.36], [Math.cos(a) * 0.52, y + Math.sin(a) * 0.52]], "#ffb01e", 0.05, null); } t.pic(c, "star", 0, y, 0.6 * E.back(clamp(k * 5)), Math.sin(now * 11) * 0.25, Math.min(1, (1 - k) * 4)); });
    t.put(0, 1.2, (c, _k, now) => {
      const y = now < hit ? lerp(-2, -0.8, (now / hit) ** 2) : -0.8, sq = Math.exp(-(((now - 0.21) / 0.05) ** 2)), shake = now > 0.28 && now < open ? Math.sin(now * 90) * 0.035 : 0, gone = seg(now, 1.0, 1.2), pop = seg(now, open, 1.0);
      c.globalAlpha = 1 - gone; c.translate(shake, y + sq * 0.08 + 0.02); c.scale(1 + sq * 0.2, 1 - sq * 0.22); gift(c, 0.66, 0, 0, now < open);
      if (now >= open && pop < 1) { c.save(); c.translate(b * pop * 0.95, -Math.sin(pop * Math.PI * 0.9) * 0.75 + pop * pop * 0.5 - 0.13); c.rotate(b * pop * 4); c.globalAlpha = 1 - pop ** 3; c.beginPath(); c.roundRect(-0.33, -0.07, 0.66, 0.14, 0.03); paint(c, "#ff5a68", 0.032); c.fillStyle = "#ffe27a"; c.fillRect(-0.07, -0.07, 0.14, 0.14); c.restore(); }
    });
    t.cue(open, () => t.bits({ shape: "rect", colors: ["#ffc81e", "#35b85a", "#2a94ee", "#f0384a"], n: 14, angle: UP, spread: 0.85, speed: [2.4, 5.4], gravity: 9, size: [0.045, 0.08], life: [0.5, 0.9] }, [0, -0.95]));
  } },
  "Dice Toss": { play(t) {
    const b = t.back, last = 1 + Math.floor(rand(0, 6)), hops = [[0, 0.24, 0.85], [0.24, 0.46, 0.45], [0.46, 0.6, 0.18]] as const;
    t.put(0, 1.2, (c, _k, now) => {
      const go = clamp(now / 0.6), x = lerp(-b * 0.3, b * 0.34, E.out(go)), h = hops.find(q => now < q[1]), y0 = -0.79, y = h ? y0 - h[2] * 4 * ((now - h[0]) / (h[1] - h[0])) * (1 - (now - h[0]) / (h[1] - h[0])) : y0, rest = now > 0.6, face = rest ? last : 1 + (Math.floor(now * 15) * 5 + t.n) % 6;
      const flip = rest ? 1 : 0.62 + 0.38 * Math.abs(Math.cos(now * 47)), land = Math.exp(-(((now - 0.63) / 0.045) ** 2)); c.globalAlpha = Math.min(1, now * 14, (1.2 - now) * 5);
      c.save(); c.globalAlpha *= 0.28; c.beginPath(); c.ellipse(x, -0.485, 0.26 * (1 - (y0 - y) * 0.6), 0.035, 0, 0, 7); c.fillStyle = INK; c.fill(); c.restore();
      c.translate(x, y); c.rotate(rest ? 0 : (1 - go) * -b * 9); die(c, 0.6, face, 1 + land * 0.12, flip * (1 - land * 0.15));
    });
    [0.24, 0.46].forEach((w, i) => t.put(w, 0.28, (c, k) => { const x = lerp(-b * 0.3, b * 0.34, E.out(w / 0.6)); for (const s of [-1, 1]) t.puff(c, "#d8d0e0", "#8a82a0", x + s * (0.16 + E.out(k) * 0.22), -0.5, 0.06 + k * 0.05, (1 - k) * (1.2 - i * 0.4)); }));
    t.put(0.63, 0.5, (c, k) => { c.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = -2.75 + i * 0.47, r = 0.42 + E.out(k) * 0.14; line(c, [[b * 0.34 + Math.cos(a) * r, -0.79 + Math.sin(a) * r], [b * 0.34 + Math.cos(a) * (r + 0.14), -0.79 + Math.sin(a) * (r + 0.14)]], "#ffb01e", 0.05, INK, 0.018); } });
  } },
  "Shockwave": { play(t) {
    const cracks = Array.from({ length: 7 }, (_, i) => { const a = i * TAU / 7 + rand(-0.25, 0.25), r = rand(0.68, 0.92); return jag([Math.cos(a) * 0.44, Math.sin(a) * 0.44], [Math.cos(a) * r, Math.sin(a) * r], 4, 0.09); }), rocks = Array.from({ length: Math.round(9 * t.few) }, () => ({ a: rand(-2.7, -0.44), v: rand(1.8, 3.4), r: rand(0.05, 0.1), w: rand(-9, 9) }));
    t.shove(0.03, t.calm ? 0.05 : 0.12, 40);
    t.put(0.03, 1, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 2.2); for (const p of cracks) { const n = Math.max(2, Math.ceil(E.out(clamp(k * 7)) * p.length)); taper(c, p.slice(0, n).reverse(), "#2b2233", 0.11); taper(c, p.slice(0, n).reverse(), "#ff9a2e", 0.045); } });
    t.put(0.03, 0.42, (c, k) => { const r = 0.48 + E.out(k) * 0.42, w = 0.19 * (1 - k); c.globalAlpha = Math.min(1, (1 - k) * 2.4); for (const [tone, q] of [["#2b2233", w + 0.05], ["#ff7a1e", w], ["#ffd86a", w * 0.4]] as const) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = q; c.strokeStyle = tone; c.stroke(); } });
    t.put(0.03, 0.75, (c, _k, now) => { for (const q of rocks) { const x = Math.cos(q.a) * (0.45 + q.v * now * 0.7), y = Math.sin(q.a) * (0.45 + q.v * now) + 4.2 * now * now; c.save(); c.globalAlpha = Math.min(1, (0.75 - now) * 5); c.translate(x, y); c.rotate(q.w * now); c.beginPath(); c.moveTo(-q.r, q.r * 0.4); c.lineTo(-q.r * 0.3, -q.r); c.lineTo(q.r, -q.r * 0.4); c.lineTo(q.r * 0.5, q.r * 0.9); c.closePath(); paint(c, "#9a90a8", 0.02); c.restore(); } });
  } },
  "Letter Shatter": { play(t) {
    const img = letterOf(t.letter, "#5ad0f0", "#1a5a88"), hub: Pt = [rand(-0.1, 0.1), rand(-0.1, 0.1)], n = 9, cut = Array.from({ length: n }, (_, i) => i / n * TAU + rand(-0.2, 0.2)), hit = 0.08;
    const bits = cut.map((a, i) => { const b = cut[(i + 1) % n]! + (i === n - 1 ? TAU : 0), m = (a + b) / 2; return { a, b, vx: Math.cos(m) * rand(0.9, 1.6) + t.back * 0.7, vy: Math.sin(m) * rand(0.7, 1.4) - 2.5, w: rand(-7, 7), cx: Math.cos(m) * 0.25, cy: Math.sin(m) * 0.25 }; });
    t.put(0, 1.05, (c, k, now) => {
      if (now < hit) { t.glow(c, "#3ab0e8", 0, 0, 0.7, 0.5); c.drawImage(img, -0.62, -0.62, 1.24, 1.24); for (const a of cut) line(c, [hub, [Math.cos(a) * 0.5 * now / hit, Math.sin(a) * 0.5 * now / hit]], "#ffffff", 0.022, "#1a5a88", 0.01); return; }
      const s = now - hit; for (const p of bits) { c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3.5); c.translate(p.cx + p.vx * s, p.cy + p.vy * s + 3.9 * s * s); c.rotate(p.w * s); c.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.w * s * 1.4))); c.translate(-p.cx, -p.cy);
        c.beginPath(); c.moveTo(hub[0], hub[1]); c.lineTo(Math.cos(p.a) * 0.55, Math.sin(p.a) * 0.55); c.lineTo(Math.cos(p.b) * 0.55, Math.sin(p.b) * 0.55); c.closePath(); c.fillStyle = "rgba(120,205,240,.38)"; c.fill(); c.lineWidth = 0.02; c.strokeStyle = "#2a7ab0"; c.stroke(); c.clip(); c.drawImage(img, -0.62, -0.62, 1.24, 1.24); c.restore(); }
    });
    t.cue(hit, () => t.bits({ shape: "glint", colors: ["#3ab0e8", "#8adcf8", "#1a78b8"], n: 13, speed: [1.2, 3.8], gravity: 7, size: [0.025, 0.05], life: [0.4, 0.8] }));
  } },
  "Coin Toss": { needs: ["coin"], play(t) {
    const top = 0.5, b = t.back;
    t.put(0, 1.3, (c, _k, now) => {
      const air = clamp(now / top), y = -0.82 - 4 * air * (1 - air) * 1.05, spin = now < top ? Math.cos(now * 25) : 1, x = b * 0.05, wob = seg(now, top, 0.98), lean = now > top ? Math.sin(now * 31) * 0.3 * (1 - wob) : 0, w = Math.max(0.1, Math.abs(spin)), land = Math.exp(-(((now - top - 0.02) / 0.04) ** 2));
      c.save(); c.globalAlpha = 0.3 * Math.min(1, (1.3 - now) * 5); c.beginPath(); c.ellipse(x, -0.485, 0.24 * (1 - 0.6 * 4 * air * (1 - air)), 0.035, 0, 0, 7); c.fillStyle = INK; c.fill(); c.restore();
      t.glow(c, "#ffb01e", x, y, 0.6, 0.5 * Math.min(1, (1.3 - now) * 4));
      // the coin has an edge, that shows as it turns
      if (w < 0.96) { c.beginPath(); c.ellipse(x, y + 0.045, 0.3, 0.3 * w, lean, 0, 7); paint(c, "#a8640a", 0.03); }
      t.pic(c, "coin", x, y + land * 0.05, 0.72, lean, Math.min(1, now * 12, (1.3 - now) * 5), 1 + land * 0.12, w * (1 - land * 0.14));
    });
    t.put(0.92, 0.36, (c, k) => star4(c, b * 0.05 + 0.2, -1.0, 0.27 * Math.sin(Math.PI * k), k * 1.7, "#ffffff", "#c07a0a"));
    t.cue(top, () => t.bits({ shape: "glint", colors: ["#ffb81e", "#ffd86a"], n: 9, angle: UP, spread: 1.2, speed: [1, 2.8], gravity: 6, size: [0.025, 0.045], life: [0.35, 0.6] }, [0, -0.55]));
  } },
  "Instant Garden": { play(t) {
    const list = [{ x: -0.36, h: 0.42, w: 0, c: "#ff8ab8", b: "#e0406a", o: "#ffd23f", n: 5, r: 0.21, ink: "#a83a68" }, { x: 0.02, h: 0.66, w: 0.1, c: "#ffce2e", b: "#ff9a1e", o: "#7a4a1a", n: 9, r: 0.25, ink: "#a8620a" }, { x: 0.36, h: 0.36, w: 0.19, c: "#a88af8", b: "#6a3ad0", o: "#fff0a0", n: 6, r: 0.19, ink: "#4a2a98" }];
    t.put(0, 1.45, (c, k, now) => {
      const down = E.in(seg(k, 0.84, 1)); c.beginPath(); c.rect(-2, -3, 4, 2.6); c.clip(); c.translate(0, down * 0.95);
      for (const f of list) { const g = E.back(seg(now, f.w + 0.05, f.w + 0.36)), sway = Math.sin(now * 5 + f.x * 5) * 0.045, y = -0.5 - f.h * g; if (g <= 0.02) continue;
        line(c, [[f.x, -0.45], [f.x + sway * 0.4, (y - 0.45) / 2], [f.x + sway, y]], "#3f9a3a", 0.05, INK, 0.022);
        for (const s of [-1, 1]) { c.save(); c.translate(f.x + sway * 0.3, -0.5 - f.h * g * (s > 0 ? 0.3 : 0.5)); c.rotate(s > 0 ? -0.5 : Math.PI + 0.5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.08, -0.09, 0.19 * g, 0); c.quadraticCurveTo(0.08, 0.07, 0, 0); paint(c, "#5cc04a", 0.018); c.restore(); }
        c.save(); c.translate(f.x + sway, y); flower(c, f.r, seg(now, f.w + 0.22, f.w + 0.6), f.c, f.b, f.o, f.n, f.ink); c.restore(); }
      // the soil they push up through
      const s = E.back(clamp(now / 0.16)); c.beginPath(); c.moveTo(-0.54, -0.42); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-0.45 + i * 0.18, -0.46 - (0.11 + (i % 2) * 0.05) * s, -0.36 + i * 0.18, -0.47); c.lineTo(0.54, -0.42); c.closePath(); paint(c, "#7a4a2a", 0.022);
    });
    t.cue(0.04, () => t.bits({ shape: "circle", colors: ["#7a4a2a", "#a06a3e"], n: 9, angle: UP, spread: 1.1, speed: [1.2, 2.8], gravity: 9, size: [0.025, 0.05], life: [0.35, 0.6] }, [0, -0.5]));
    // and a bee comes to see
    t.put(0.5, 0.95, (c, k, now) => { const x = t.back * (1.0 - E.out(clamp(k * 1.7)) * 0.98) + Math.sin(now * 13) * 0.04 - t.back * E.in(seg(k, 0.72, 1)) * 0.8, y = -1.42 + Math.sin(now * 9) * 0.07 - E.in(seg(k, 0.72, 1)) * 0.5; c.globalAlpha = Math.min(1, k * 8, (1 - k) * 5); c.translate(x, y); c.scale(-t.back, 1); for (const s of [0, 1]) { c.beginPath(); c.ellipse(-0.02 + s * 0.06, -0.1, 0.05, 0.095, -0.35 + s * 0.6 + Math.sin(now * 90) * 0.35, 0, 7); paint(c, "#d8ecfa", 0.014, "#5a7aa0"); } c.beginPath(); c.ellipse(0, 0, 0.13, 0.09, 0, 0, 7); paint(c, "#ffc81e", 0.022); c.fillStyle = INK; for (const o of [-0.055, 0.015]) c.fillRect(o - 0.015, -0.083, 0.034, 0.166); c.beginPath(); c.arc(0.085, -0.02, 0.018, 0, 7); c.fill(); });
  } },
  "Dove Pair": { play(t) {
    // two doves whose flight draws a heart
    const at = (k: number, s: number): Pt => { const a = Math.PI * (1 - k); return [s * 0.052 * 16 * Math.sin(a) ** 3, -1.12 - 0.05 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }, go = 0.85;
    t.put(0, 1.35, (c, k, now) => {
      const far = E.both(clamp(now / go)), beat = now > go ? 1 + Math.sin(seg(now, go, 1.1) * Math.PI) * 0.1 : 1; c.translate(0, -1.1); c.scale(beat, beat); c.translate(0, 1.1);
      for (const s of [-1, 1]) { const pts = Array.from({ length: 18 }, (_, i) => at(far * i / 17, s)); c.globalAlpha = Math.min(1, (1 - k) * 3.5); line(c, pts, "#ff4a7a", 0.085, "#8a1a48", 0.022); c.globalAlpha *= 0.7; line(c, pts, "#ffc0d0", 0.026, null); }
    });
    t.put(0, 1.2, (c, _k, now) => { const k = E.both(clamp(now / go)), out = E.in(seg(now, go, 1.2)); for (const s of [-1, 1]) { const p = at(k, s), q = at(Math.min(1, k + 0.02), s), dir = k < 0.97 ? Math.sign(q[0] - p[0]) || s : -s, flap = Math.sin(now * 27 + s); c.save(); c.globalAlpha = Math.min(1, now * 9) * (1 - out); t.glow(c, "#7ab0f0", p[0], p[1], 0.46, 0.45 * (1 - out)); c.globalAlpha = Math.min(1, now * 9) * (1 - out); c.translate(p[0] + s * 0.14 * k * k, p[1] - out * 0.7); c.scale(dir, 1); c.rotate(clamp((q[1] - p[1]) * 9, -0.6, 0.6)); bird(c, 0.56, flap * 0.75 + 0.2, DOVE); c.restore(); } });
    t.cue(go, () => t.bits({ shape: "glint", colors: ["#ff4a7a", "#ff9ab8"], n: 9, speed: [0.9, 2.4], gravity: 2, size: [0.03, 0.05], life: [0.4, 0.7] }, [0, -1.35]));
  } },
  "Octopus Hop": { needs: ["octopus"], play(t) {
    // back over the squares already typed
    const n = 3, hop = 0.36, b = t.back, side: Pt = t.down ? [0, -1] : [b, 0], at = (now: number): { p: Pt; q: number } => { const i = Math.min(n, now / hop), f = Math.floor(i), q = i - f; return { p: [side[0] * i, side[1] * i - 0.06 - (i >= n ? 0 : 4 * q * (1 - q) * 0.72)], q: i >= n ? 0 : q }; };
    [1, 2, 3].forEach(i => { if (i > n) return; const x = side[0] * i, y = side[1] * i;
      t.put(i * hop, 0.6, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 2.2); for (const [o, z] of [[-0.2, 0.2], [0.02, 0.29], [0.22, 0.18]] as Pt[]) { c.beginPath(); c.ellipse(x + o, y + z, 0.085, 0.05, 0, 0, 7); c.lineWidth = 0.032; c.strokeStyle = "#8a4ad0"; c.stroke(); } c.beginPath(); c.ellipse(x, y + 0.24, 0.3 + E.out(k) * 0.24, 0.1 + E.out(k) * 0.07, 0, 0, 7); c.lineWidth = 0.055 * (1 - k); c.strokeStyle = "#3aa0e0"; c.stroke(); });
      t.cue(i * hop, () => t.bits({ shape: "drop", colors: ["#4ab4f0", "#8ad4ff"], n: 6, angle: UP, spread: 1.1, speed: [1.2, 2.8], gravity: 9, size: [0.035, 0.06], life: [0.3, 0.5] }, [x, y + 0.2])); });
    t.put(0, n * hop + 0.22, (c, _k, now) => { const { p, q } = at(now), sq = now < 0.02 ? 0 : Math.max(0, 1 - Math.min(q, 1 - q) * 9), out = seg(now, n * hop, n * hop + 0.22); t.pic(c, "octopus", p[0], p[1] + sq * 0.12 - 0.12, 0.92, t.down ? 0 : b * Math.sin(q * TAU) * 0.18, Math.min(1, now * 12, (1 - out) * 1.4), 1 + sq * 0.28, 1 - sq * 0.28 + (1 - sq) * 0.08); });
  } },
  "Paper Airmail": { needs: ["plane"], play(t) {
    const b = t.back, way = (k: number): Pt => {
      if (k < 0.3) { const q = E.out(k / 0.3); return [b * -0.1 * q, -0.15 - q * 0.62]; }
      if (k < 0.68) { const a = Math.PI / 2 - (k - 0.3) / 0.38 * TAU; return [b * (-0.1 + Math.cos(a) * -0.42), -1.19 + Math.sin(a) * 0.42]; }
      const q = (k - 0.68) / 0.32; return [b * (-0.1 + q * 1.9), -0.77 - q * q * 0.75];
    };
    // a sheet comes off the square and folds itself up
    t.put(0, 0.26, (c, k) => { c.translate(0, -0.1 - k * 0.5); c.rotate(b * -k * 0.7); c.scale(1 - k * 0.55, 1 - k * 0.72); c.globalAlpha = Math.min(1, (1 - k) * 4); c.beginPath(); c.rect(-0.36, -0.36, 0.72, 0.72); paint(c, "#ffffff", 0.03, "#5a6a94"); c.beginPath(); c.moveTo(0, -0.36); c.lineTo(0, 0.36); c.moveTo(-0.36, -0.36 + k * 0.3); c.lineTo(0, 0); c.lineTo(0.36, -0.36 + k * 0.3); c.strokeStyle = "#9ab0d8"; c.lineWidth = 0.025; c.stroke(); });
    t.put(0.12, 1.12, (c, k) => {
      const done = Math.max(0, k - 0.34), pts: Pt[] = []; for (let q = done; q <= k; q += 0.02) pts.push(way(q));
      c.setLineDash([0.07, 0.085]); c.globalAlpha = Math.min(1, (1 - k) * 4); if (pts.length > 1) line(c, pts, "#4a86e8", 0.035, null); c.setLineDash([]);
      const p = way(k), q = way(Math.min(1, k + 0.012)), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      t.pic(c, "plane", p[0], p[1], 0.62 * Math.min(1, k * 7), a + 0.72, Math.min(1, (1 - k) * 5));
    });
  } },
  "Skull Pop": { play(t) {
    const lean = (n: number) => Math.sin(n * 21) * 0.22 * Math.exp(-n * 3.2);
    t.put(0, 1.05, (c, k, now) => {
      const up = k < 0.8 ? E.back(clamp(now / 0.2)) : 1 - E.in((k - 0.8) / 0.2), y = -0.5 - up * 0.52, a = lean(now), chat = now > 0.26 && now < 0.8 ? Math.max(0, Math.sin((now - 0.26) * 35)) : 0;
      c.save(); c.beginPath(); c.rect(-1.2, -3, 2.4, 2.52); c.clip();
      spring(c, a * 0.4, -0.44, y + 0.2, 0.2);
      c.translate(a * 0.8, y); c.rotate(a); skull(c, 0.78, chat); c.restore();
      // the flap it came out of
      const open = Math.min(1, now / 0.1, (1.05 - now) / 0.1); c.save(); c.translate(0.3, -0.49); c.rotate(open * 2.6); c.beginPath(); c.rect(-0.46, -0.03, 0.46, 0.06); paint(c, "#8a4ad0", 0.03); c.restore();
    });
    t.cue(0.03, () => t.bits({ shape: "rect", colors: ["#8a4ad0", "#ffc81e", "#35b85a"], n: 9, angle: UP, spread: 0.9, speed: [2, 4.4], gravity: 9, size: [0.05, 0.085], life: [0.5, 0.8] }, [0, -0.6]));
  } },
  // ---- legendary ----
  "Rainbow": { needs: ["cloud"], play(t) {
    // an arch from the last square to this one, so a word is typed under a row of them
    const a: Pt = t.from ?? [t.back * 1.0, 0], b: Pt = [0, 0], flat = Math.abs(a[1]) < 0.5, mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = Math.hypot(a[0], a[1]) / 2, turn = Math.atan2(b[1] - a[1], b[0] - a[0]), side = flat ? (a[0] < 0 ? 1 : -1) : t.back;
    t.put(0, 1.25, (c, k, now) => {
      const draw = E.both(seg(now, 0, 0.32)), gone = E.in(seg(k, 0.72, 1));
      c.save(); c.translate(mid[0], mid[1] - (flat ? 0.42 : 0)); c.rotate(turn); c.scale(1, side); c.lineCap = "butt"; c.globalAlpha = 0.96 * (1 - gone * 0.4);
      const from = Math.PI + Math.PI * gone, to = Math.PI + Math.PI * draw;
      if (to > from) {
        c.beginPath(); c.arc(0, 0, R + 0.01, from, to); c.lineWidth = 0.4; c.strokeStyle = INK; c.stroke();
        RAINBOW.slice(0, 6).forEach((tone, i) => { c.beginPath(); c.arc(0, 0, R + 0.155 - i * 0.058, from, to); c.lineWidth = 0.062; c.strokeStyle = tone; c.stroke(); });
        c.beginPath(); c.arc(0, 0, R + 0.16, from, to); c.lineWidth = 0.022; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke();
      }
      c.restore();
      const puff = (p: Pt, s: number) => { if (s > 0) t.puff(c, "#ffffff", "#a8bcdc", p[0], p[1] - (flat ? 0.44 : 0), 0.25 * s, 1 - gone); };
      puff([a[0], a[1]], E.back(clamp(now / 0.16))); puff(b, E.back(seg(now, 0.26, 0.44)));
      if (draw < 1) { const q = Math.PI + Math.PI * draw, x = Math.cos(q) * R, y = Math.sin(q) * R * side; star4(c, mid[0] + x * Math.cos(turn) - y * Math.sin(turn), mid[1] - (flat ? 0.42 : 0) + x * Math.sin(turn) + y * Math.cos(turn), 0.24, now * 9, "#ffffff", "#e0a010"); }
    });
    t.cue(0.32, () => t.bits({ shape: "star", colors: RAINBOW, n: 9, angle: UP, spread: 1.1, speed: [1.2, 3.2], gravity: 5, size: [0.05, 0.085], life: [0.5, 0.85] }, [0, -0.5]));
  } },
  "Comet Tail": { play(t) {
    const a = wayIn(t, [t.back * 1.7, -1.25]), hit = 0.2, mid: Pt = t.from ? [a[0] / 2, a[1] / 2 - (t.down ? 0 : 0.62)] : [t.back * 0.7, -0.9], way = (k: number) => curve(a, mid, [0, -0.38], k);
    const tail = (c: C, from: number, to: number, fat: number, alpha: number) => {
      const pts = Array.from({ length: 13 }, (_, i) => way(lerp(from, to, i / 12)));
      c.globalAlpha = alpha; taper(c, pts, "#2a3ab8", 0.42 * fat); taper(c, pts, "#4a8af0", 0.29 * fat); taper(c, pts, "#a8e4ff", 0.13 * fat); c.globalAlpha = 1;
    };
    t.put(0, 1.05, (c, _k, now) => {
      const k = E.in(clamp(now / hit)) * 0.6 + clamp(now / hit) * 0.4, die = seg(now, 0.42, 1.05), [x, y] = way(k), beat = 1 + Math.sin(now * 26) * 0.05;
      t.glow(c, "#4a7cf0", x, y, 0.62 * (1 - die), 0.55);
      tail(c, E.out(seg(now, hit, 0.95)), k, 1 - die * 0.35, 1 - die);
      const r = 0.17 * beat * (1 - E.in(die));
      c.beginPath(); c.arc(x, y, r + 0.05 * (1 - die), 0, 7); c.fillStyle = "#1c2a90"; c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "#8ad4ff"; c.fill(); c.beginPath(); c.arc(x - r * 0.2, y - r * 0.24, r * 0.55, 0, 7); c.fillStyle = "#ffffff"; c.fill();
      t.at = [x, y];
    }, true);
    // (what it leaves along the way goes on burning after it has moved on)
    t.every(0.02, hit, 0.035 / t.few, k => t.bits({ shape: "circle", colors: ["#3a6ae8", "#7ac8ff", "#8a6af0"], n: 2, speed: [0.1, 0.8], gravity: 1.2, size: [0.028, 0.06], life: [0.5, 1] }, way(k)));
    t.cue(hit, () => t.bits({ shape: "circle", colors: ["#5aa8ff", "#c8b4ff", "#3a5ae0"], n: 11, speed: [1.2, 3.6], gravity: 4, size: [0.03, 0.06], life: [0.4, 0.8] }, [0, -0.38]));
    t.put(hit, 0.42, (c, k) => { c.globalAlpha = 1 - k; c.strokeStyle = "#3a5ae0"; c.lineWidth = 0.07 * (1 - k); c.beginPath(); c.ellipse(0, -0.38, 0.2 + E.out(k) * 0.55, (0.2 + E.out(k) * 0.55) * 0.42, 0, 0, TAU); c.stroke(); });
  } },
  "Phoenix Feathers": { play(t) {
    const a = wayIn(t, [t.back * 1.9, -1.5]), b: Pt = [t.back * -0.02, -0.98], mid: Pt = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + (t.from ? 0.18 : 0.3)], go = t.from ? 0.26 : 0.34, away: Pt = [t.back * 0.5, -2.9], face = -t.back;
    t.put(0, 1.3, (c, _k, now) => {
      const inn = E.both(clamp(now / go)), out = E.in(seg(now, 0.78, 1.3)), p = now < 0.78 ? curve(a, mid, b, inn) : curve(b, [t.back * -0.3, -1.6], away, out), flap = Math.sin(now * 19), y = p[1] - flap * 0.05;
      t.glow(c, "#ff7a1a", p[0], y, 0.95 * (1 - out), 0.55);
      c.save(); c.translate(p[0], y); c.scale(face * (1 - out * 0.3), 1 - out * 0.3); c.rotate(now < go ? 0.25 * (1 - inn) : -0.12 - out * 0.7); c.globalAlpha = Math.min(1, (1 - out) * 3);
      for (const [x, z, h] of [[-0.62, 0.12, 0.34], [-0.44, 0.2, 0.26], [-0.8, 0.02, 0.24]] as const) { c.save(); c.translate(x, z); c.rotate(-1.35); flame(c, 0, 0, 0.17, h * (0.8 + 0.2 * Math.sin(now * 33 + x * 9)), Math.sin(now * 22 + x * 7)); c.restore(); }
      bird(c, 1.02, flap * 0.55 + 0.45, PHOENIX); c.restore();
      t.at = [p[0], p[1]];
    }, true);
    // the square it passes catches, and a feather of it comes down
    t.put(go * 0.7, 0.72, (c, k, now) => { [-0.36, -0.12, 0.13, 0.36].forEach((x, i) => flame(c, x, -0.47, 0.25, [0.26, 0.42, 0.38, 0.24][i]! * Math.min(1, k * 7, (1 - k) * 2.2), Math.sin(now * 19 + i * 2))); });
    const f = rand(0, 6); t.put(go, 0.95, (c, k) => { const x = t.back * (0.2 + k * 0.45) + Math.sin(k * 7 + f) * 0.17, y = -0.85 + k * 0.95; t.glow(c, "#ff8a1a", x, y, 0.28 * (1 - k), 0.7); c.save(); c.translate(x, y); c.rotate(Math.PI / 2 + Math.sin(k * 7 + f) * 0.7); c.globalAlpha = Math.min(1, (1 - k) * 2.5); petal(c, 0.42, 0.17, "#ff6a14", "#ffd84a", "#7a1a08"); line(c, [[-0.09, 0], [0.32, 0]], "#ffe49a", 0.02, null); c.restore(); });
    t.every(0.04, 0.6, 0.07 / t.few, () => t.at && t.bits({ shape: "spark", colors: ["#ff5a12", "#ffb020", "#e2380c"], n: 2, size: [0.028, 0.05], speed: [0.3, 1.4], gravity: 2, life: [0.4, 0.8] }, t.at));
  } },
  "Winners": { needs: ["trophy"], play(t) {
    const a = wayIn(t, [t.back * 1.5, -0.9]), b: Pt = [0, -0.93], go = 0.28, mid: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - (t.from && !t.down ? 0.75 : 0.35)], way = (k: number) => curve(a, mid, b, k), tones = ["#ffc81e", "#ffe88a", "#f0384a", "#2a94ee"];
    t.put(0, 1.35, (c, k, now) => {
      const q = E.both(clamp(now / go)), p = way(q), sq = Math.exp(-(((now - go - 0.02) / 0.045) ** 2)), bob = now > go ? Math.sin((now - go) * 7) * 0.035 : 0, on = Math.min(1, (1 - k) * 5);
      // the ribbon it trails
      const tail = seg(now, go * 0.8, go + 0.5); if (tail < 1) { const pts = Array.from({ length: 14 }, (_, i) => { const u = lerp(tail, q, i / 13), z = way(u); return [z[0], z[1] + 0.12 + Math.sin(i * 0.9 - now * 14) * 0.06] as Pt; }); c.globalAlpha = 1 - tail; taper(c, pts, "#a8640a", 0.27); taper(c, pts, "#ffb81e", 0.2); taper(c, pts, "#ffe88a", 0.07); c.globalAlpha = 1; }
      if (now > go) for (let i = 0; i < 10; i++) { const r = i * TAU / 10 + now * 0.8, e = E.out(seg(now, go, go + 0.25)); c.save(); c.translate(0, p[1] + bob); c.rotate(r); c.globalAlpha = on * 0.85; c.beginPath(); c.moveTo(0.4, -0.02); c.lineTo(0.42 + 0.34 * e, -0.075); c.lineTo(0.42 + 0.34 * e, 0.075); c.lineTo(0.4, 0.02); c.closePath(); c.fillStyle = i % 2 ? "#ffc81e" : "#ff9a1e"; c.fill(); c.restore(); }
      t.pic(c, "trophy", p[0], p[1] + bob + sq * 0.08, 0.98, (1 - q) * t.back * -0.7 + Math.sin(now * 5) * 0.04, on, 1 + sq * 0.2, 1 - sq * 0.2);
      t.at = [p[0], p[1] + bob];
    }, true);
    t.cue(go, () => { t.bits({ shape: "rect", colors: tones, n: 14, angle: UP, spread: 1.2, speed: [2, 4.8], gravity: 8, size: [0.045, 0.08], life: [0.6, 1] }, [0, -0.7]); });
    t.put(go, 0.75, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 2); line(c, edge(0.125 - E.out(k) * 0.5, 0.125 + E.out(k) * 0.5, 0.49), "#ffb81e", 0.065 * (1 - k * 0.4), "#8a5a0a", 0.014); });
  } },
  "Prism Rings": { play(t) {
    const a = wayIn(t, [t.back * 1.7, -1.3]), y0 = -0.86, go = 0.16, fan = t.back < 0 ? 1 : -1;
    t.put(0, 1.3, (c, k, now) => {
      const on = Math.min(1, (1 - k) * 4), inn = E.out(clamp(now / go)), split = E.out(seg(now, go, go + 0.28)), beam = 1 - seg(now, 0.5, 0.75);
      // white light comes in from the last crystal, and leaves this one as colours
      if (beam > 0) { const e: Pt = [lerp(a[0], 0, inn), lerp(a[1], y0, inn)]; c.globalAlpha = beam; taper(c, [a, e], "#5a6ab0", 0.19); taper(c, [a, e], "#ffffff", 0.12); }
      if (split > 0) { c.save(); c.beginPath(); c.rect(-3, -4, 6, 3.48); c.clip(); RAINBOW.slice(0, 6).forEach((tone, i) => { const an = -Math.PI / 2 + fan * -0.15 + (i - 2.5) * 0.23 + Math.sin(now * 2.2) * 0.1, L = 0.2 + split * 0.85; c.globalAlpha = on * 0.92; c.beginPath(); c.moveTo(0, y0); c.lineTo(Math.cos(an - 0.105) * L, y0 + Math.sin(an - 0.105) * L); c.lineTo(Math.cos(an + 0.105) * L, y0 + Math.sin(an + 0.105) * L); c.closePath(); c.fillStyle = tone; c.fill(); }); c.restore(); }
      // three rings turning round the crystal
      [["#f0388a", 0.62, 0.3, 0.5], ["#2a94ee", 0.54, 0.24, -0.6], ["#35b85a", 0.46, 0.2, 0.05]].forEach(([tone, rx, ry, turn], i) => { const e = E.back(seg(now, go + i * 0.06, go + 0.25 + i * 0.06)); if (e <= 0.02) return; c.globalAlpha = on; c.beginPath(); c.ellipse(0, y0, (rx as number) * e, (ry as number) * e * (0.4 + 0.6 * Math.abs(Math.sin(now * 3.4 + i))), (turn as number) + now * (i % 2 ? -1.7 : 1.7), 0, 7); c.lineWidth = 0.085; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.05; c.strokeStyle = tone as string; c.stroke(); });
      const s = E.back(clamp(now / 0.14)) * (1 + Math.exp(-(((now - go) / 0.05) ** 2)) * 0.2); c.globalAlpha = on; c.translate(0, y0); c.rotate(Math.sin(now * 3) * 0.12); c.scale(s, s);
      const f = (d: Pt[], tone: string) => { c.beginPath(); d.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = tone; c.fill(); };
      c.beginPath(); ([[0, -0.36], [0.22, -0.13], [0.17, 0.2], [0, 0.36], [-0.17, 0.2], [-0.22, -0.13]] as Pt[]).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); paint(c, "#c4ecff", 0.035);
      f([[0, -0.36], [0.22, -0.13], [0.05, -0.08]], "#ffffff"); f([[0.22, -0.13], [0.17, 0.2], [0.05, -0.08]], "#8ac8f4"); f([[0.17, 0.2], [0, 0.36], [0.05, -0.08]], "#b49af4"); f([[-0.22, -0.13], [-0.17, 0.2], [0.05, -0.08]], "#e4f8ff"); f([[-0.17, 0.2], [0, 0.36], [0.05, -0.08]], "#f4b4e4");
      t.at = [0, y0];
    }, true);
    t.cue(go, () => t.bits({ shape: "glint", colors: RAINBOW, n: 14, speed: [1.4, 3.6], gravity: 3, size: [0.03, 0.055], life: [0.4, 0.8] }, [0, y0]));
  } },
  "Fairy Wand": { play(t) {
    const a = wayIn(t, [t.back * 1.5, -1.0]), b: Pt = [0.02, -0.62], go = 0.24, mid: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.6], way = (k: number) => curve(a, mid, b, k), pink = ["#ff5ab0", "#ffc81e", "#8a5af0", "#3ac8e8"], ring = Array.from({ length: 7 }, (_, i) => ({ a: -Math.PI + i * Math.PI / 6, r: rand(0.75, 1.02), s: rand(0.12, 0.19), w: i * 0.02 }));
    t.put(0, 1.25, (c, k, now) => {
      const q = E.both(clamp(now / go)), p = way(q), tail = seg(now, go * 0.7, 0.75), tap = Math.exp(-(((now - go - 0.02) / 0.05) ** 2)), on = Math.min(1, now * 12, (1 - k) * 4), up = E.both(seg(now, go + 0.06, 0.6)) * 0.42;
      if (tail < 1) { const pts = Array.from({ length: 15 }, (_, i) => way(lerp(tail, q, i / 14))); c.globalAlpha = 1 - tail; taper(c, pts, "#b03a9a", 0.32); taper(c, pts, "#ff7ac8", 0.24); taper(c, pts, "#ffe0f4", 0.08); for (let i = 2; i < 15; i += 3) star4(c, pts[i]![0], pts[i]![1] + Math.sin(i * 3 + now * 9) * 0.13, 0.1 * (i / 14 + 0.3), now * 6 + i, "#ffe88a", "#b0700a"); c.globalAlpha = 1; }
      const x = p[0], y = p[1] - up + tap * 0.06; c.globalAlpha = on; c.translate(x, y); c.rotate(0.45 + tap * 0.4 + Math.sin(now * 6) * 0.08 - up * 0.7);
      line(c, [[0, 0.05], [0, 0.72]], "#ffffff", 0.075); line(c, [[0, 0.2], [0, 0.3]], "#ff7ac8", 0.075, null); line(c, [[0, 0.45], [0, 0.55]], "#ff7ac8", 0.075, null);
      t.glow(c, "#ffb01e", 0, -0.08, 0.5, 0.6 * on); c.globalAlpha = on; c.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * TAU / 10 , r = i % 2 ? 0.115 : 0.27; c.lineTo(Math.cos(an) * r, -0.08 + Math.sin(an) * r); } c.closePath(); paint(c, "#ffd23f", 0.035); c.beginPath(); c.arc(-0.06, -0.13, 0.05, 0, 7); c.fillStyle = "#fff8d0"; c.fill();
      t.at = [p[0], p[1] - up];
    }, true);
    // what it taps bursts into stars
    ring.slice(0, t.few < 1 ? 5 : 7).forEach((s, i) => t.put(go + s.w, 0.75, (c, k) => { const e = E.out(k); c.globalAlpha = Math.min(1, (1 - k) * 2.5); star4(c, Math.cos(s.a) * s.r * e, -0.42 + Math.sin(s.a) * s.r * e, s.s * E.back(clamp(k * 5)), k * 3 + i, pink[i % 4]!, "#5a2a88"); }));
    t.cue(go, () => t.bits({ shape: "glint", colors: pink, n: 13, speed: [1.2, 3.4], gravity: 3, size: [0.03, 0.055], life: [0.4, 0.8] }, [0, -0.45]));
    t.put(go, 0.7, (c, k) => { const e = E.out(k); c.globalAlpha = Math.min(1, (1 - k) * 2); line(c, edge(0.125 - e * 0.5, 0.125 + e * 0.5, 0.49), "#ff7ac8", 0.06, "#8a2a78", 0.012); });
  } },
  "Galaxy Dust": { needs: ["galaxy"], play(t) {
    const a = wayIn(t, [t.back * 1.5, -0.95]), y0 = -0.84, go = 0.26, mid: Pt = [(a[0] + 0) / 2, Math.min(a[1], y0) - 0.42], way = (k: number) => curve(a, mid, [0, y0], k), river = Array.from({ length: Math.round(18 * t.few) }, (_, i) => ({ k: i / 18, o: rand(-0.12, 0.12), r: rand(0.03, 0.065), c: pick(["#8a6af0", "#4ab0f8", "#ff7ac8", "#ffe08a"], i) }));
    t.put(0, 1.4, (c, k, now) => {
      const q = E.both(clamp(now / go)), tail = seg(now, 0.3, 0.95), open = E.back(seg(now, 0.1, 0.46)), on = Math.min(1, (1 - k) * 4);
      if (tail < 1) { const pts = Array.from({ length: 13 }, (_, i) => way(lerp(tail, q, i / 12))); c.globalAlpha = 0.85 * (1 - tail); taper(c, pts, "#2a1a6a", 0.38); taper(c, pts, "#6a4ad8", 0.2); for (const s of river) { if (s.k > q || s.k < tail) continue; const p = way(s.k); c.globalAlpha = (1 - tail) * (0.6 + 0.4 * Math.sin(now * 15 + s.k * 40)); c.beginPath(); c.arc(p[0], p[1] + s.o, s.r, 0, 7); c.fillStyle = s.c; c.fill(); } c.globalAlpha = 1; }
      if (open > 0.02) { t.glow(c, "#2a1470", 0, y0, 0.86 * open, 0.95 * on); t.glow(c, "#3a1a8a", 0, y0, 0.66 * open, 0.9 * on); c.save(); c.translate(0, y0); c.scale(1, 0.78); c.rotate(now * 2.6 * -t.back); t.pic(c, "galaxy", 0, 0, 1.36 * open * (1 + seg(k, 0.8, 1) * 0.3), 0, on); c.restore(); for (let i = 0; i < 4; i++) { const an = i * TAU / 4 - now * 2.2 * t.back + 0.5, r = 0.52 * open; c.globalAlpha = on; star4(c, Math.cos(an) * r * 1.15, y0 + Math.sin(an) * r * 0.85, 0.095 * (0.7 + 0.3 * Math.sin(now * 13 + i * 2)), 0, "#fff4c8", "#4a2aa8"); } }
      t.at = [0, y0];
    }, true);
    t.cue(0.3, () => t.bits({ shape: "circle", colors: ["#8a6af0", "#4ab0f8", "#ff7ac8", "#ffc81e"], n: 15, speed: [0.9, 2.8], gravity: 1.2, size: [0.024, 0.05], life: [0.6, 1.1] }, [0, y0]));
  } },
  "Pocket Launch": { needs: ["rocket"], play(t) {
    const hop = !!t.from, a = t.from ?? [0, -0.98], b: Pt = [0, -0.98], go = hop ? 0.36 : 0.2, mid: Pt = t.down ? [t.back * 1.1, (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.95], way = (k: number) => curve(a, mid, b, k), blast = 0.98;
    const smoke = Array.from({ length: 8 }, (_, i) => ({ s: i % 2 ? 1 : -1, r: rand(0.12, 0.2), far: rand(0.25, 0.62), w: i * 0.014 }));
    if (hop) t.put(0, go + 0.35, (c, _k, now) => { for (let i = 0; i < 8; i++) { const u = i / 8, age = now - u * go; if (age < 0) break; const p = way(E.both(u)); t.puff(c, "#f4f4fa", "#98a2bc", p[0], p[1] + 0.2, 0.09 + age * 0.2, 1 - age * 2.4, i); } });
    t.put(go * 0.75, 0.75, (c, _k, now) => { for (const s of smoke) { const q = seg(now, s.w, 0.72); if (q > 0) t.puff(c, "#f4f4fa", "#98a2bc", s.s * (0.08 + E.out(q) * s.far), -0.5 - q * 0.06, s.r * (0.5 + E.out(q) * 0.6), (1 - q) * 1.5, q * s.s); } });
    t.put(0, 1.45, (c, _k, now) => {
      const q = E.both(clamp(now / go)), off = E.in(seg(now, blast, 1.45)), p = way(q), n = way(Math.min(1, q + 0.03)), lean = hop && q < 0.97 ? clamp((n[0] - p[0]) * 7, -0.9, 0.9) * Math.sin(Math.PI * Math.min(1, q * 1.2 + 0.1)) : 0, sq = Math.exp(-(((now - go - 0.02) / 0.05) ** 2)), y = p[1] - off * 2.6, shake = now > blast - 0.16 && off < 0.4 ? Math.sin(now * 110) * 0.018 : 0, burn = now < go + 0.12 || now > blast - 0.12 ? 1 : 0.3, pop = hop ? 1 : E.back(clamp(now / 0.18));
      c.save(); c.translate(p[0] + shake, y); c.rotate(lean + Math.PI); flame(c, 0, -0.22, 0.32, (0.5 + off * 0.35) * burn * (0.82 + 0.18 * Math.sin(now * 70)), Math.sin(now * 43)); c.restore();
      t.pic(c, "rocket", p[0] + shake, y + sq * 0.05, 0.98 * pop, lean, Math.min(1, (1 - off) * 4)); t.at = [p[0], p[1]];
    }, true);
    t.cue(go, () => t.bits({ shape: "spark", colors: ["#ff8a1a", "#ffc83a", "#f05010"], n: 10, angle: UP, spread: 1.4, speed: [1.4, 3.4], gravity: 9, size: [0.028, 0.05], life: [0.3, 0.6] }, [0, -0.5]));
  } },
  "Moonlet": { needs: ["moon"], play(t) {
    const a0 = t.from ? Math.atan2(t.from[1], t.from[0]) : t.back < 0 ? Math.PI : 0, dir = t.back < 0 ? 1 : -1, go = 0.18, R = 0.84, at = (now: number): Pt => { const a = a0 + dir * now * 6.2, o: Pt = [Math.cos(a) * R, Math.sin(a) * R * 0.92]; if (now >= go || !t.from) return o; const k = E.both(now / go); return [lerp(t.from[0], o[0], k), lerp(t.from[1], o[1], k)]; };
    t.put(0, 1.4, (c, k, now) => {
      const on = Math.min(1, now * 10 + (t.from ? 1 : 0), (1 - k) * 4), p = at(now), pts = Array.from({ length: 16 }, (_, i) => at(Math.max(0, now - 0.42 * (1 - i / 15))));
      c.globalAlpha = on * 0.8; taper(c, pts, "#3a3a9a", 0.36); taper(c, pts, "#7a8af0", 0.24); taper(c, pts, "#e8ecff", 0.09); c.globalAlpha = 1;
      t.glow(c, "#6a7af0", p[0], p[1], 0.56, 0.7 * on); t.pic(c, "moon", p[0], p[1], 0.56 * (t.from ? 1 : E.back(clamp(now / 0.2))), now * 2.4 * dir, on); t.at = p;
    }, true);
    t.every(0.08, 1.1, 0.1 / t.few, k => { if (t.at) t.bits({ shape: "glint", colors: ["#7a8af0", "#ffd86a", "#b4bcff"], n: 1, speed: [0.1, 0.7], gravity: 1, size: [0.035, 0.06], life: [0.4, 0.8] }, at(k * 1.02 + 0.08)); });
    // stars come out round the square it circles
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([x, y], i) => t.put(0.12 + i * 0.09, 0.95, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 3); star4(c, x!, y!, 0.14 * E.back(clamp(k * 5)) * (0.8 + 0.2 * Math.sin(k * 20 + i)), 0, "#fff0b0", "#5a5ab8"); }));
  } },
  "Bolt From Above": { play(t) {
    const y0 = -1.42, a: Pt = t.from ? [t.from[0], t.from[1]] : [t.back * 1.2, y0], go = 0.2, hit = 0.25, bolt = jag([0.04, y0 + 0.25], [0, -0.47], 5, 0.17), fork = jag(bolt[2]!, [t.back * 0.42, -0.62], 3, 0.09), marks = Array.from({ length: 5 }, (_, i) => { const x = -0.3 + i * 0.15; return jag([x * 0.5, -0.48], [x * 1.4, -0.32 + Math.abs(i - 2) * -0.04], 2, 0.03); });
    t.put(0, 1.35, (c, k, now) => {
      const q = E.out(clamp(now / go)), x = lerp(a[0], 0, q), y = lerp(a[1], y0, q), on = Math.min(1, now * 12 + (t.from ? 1 : 0), (1 - k) * 4), jolt = Math.exp(-(((now - hit) / 0.05) ** 2));
      const l = now - hit, lit = l >= 0 && l < 0.34 ? (t.calm ? Math.min(1, l * 9, (0.34 - l) * 6) : l < 0.12 || (l > 0.16 && l < 0.26) ? 1 : 0.35) : 0;
      if (lit > 0) { t.glow(c, "#5a6aff", 0, -0.75, 0.9, lit * (t.calm ? 0.3 : 0.6)); c.globalAlpha = lit; line(c, fork, "#4a5af0", 0.1, null); line(c, fork, "#fff0a0", 0.045, null); line(c, bolt, "#2a2a8a", 0.25, null); line(c, bolt, "#ffd23f", 0.16, null); line(c, bolt, "#ffffff", 0.06, null); c.globalAlpha = 1; }
      c.globalAlpha = on; c.save(); c.translate(x, y - jolt * 0.06); c.scale(1 + jolt * 0.12, 1 - jolt * 0.08); cloud(c, 1.18, lit > 0.5 && !t.calm ? "#b4bce0" : "#8a94b4"); c.restore();
      t.at = [x, y];
    }, true);
    // the edge it struck is scorched, and smokes
    t.put(hit, 1.05, (c, k, now) => { c.globalAlpha = Math.min(1, (1 - k) * 2.5); for (const m of marks) taper(c, m.slice().reverse(), "#2b2233", 0.07); line(c, edge(0.055, 0.195, 0.49), k < 0.4 ? "#ff8a1a" : "#5a3a3a", 0.05, "#2b2233", 0.02); for (let i = 0; i < 3; i++) { const q = seg(now, i * 0.09, 0.95); if (q > 0 && q < 1) t.puff(c, "#b4b0c4", "#6a6480", -0.18 + i * 0.18 + Math.sin(q * 6 + i) * 0.07, -0.52 - q * 0.55, 0.07 + q * 0.12, (1 - q) * 0.9, q * 2); } });
    t.cue(hit, () => t.bits({ shape: "spark", colors: ["#ffc81e", "#5a6aff", "#ff9a1e"], n: 15, angle: UP, spread: 1.35, speed: [1.8, 4.8], gravity: 11, size: [0.028, 0.05], life: [0.3, 0.65] }, [0, -0.48]));
  } }
};
