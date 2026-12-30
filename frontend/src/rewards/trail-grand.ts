import type { C, Lane, Pt, SceneOf, Strand } from "./trail-stage";
import { ball, bank, bird, clamp, die, DOVE, E, flame, flower, gift, INK, jag, leaf, lerp, line, paint, PHOENIX, skull, star4, stripes, taper, TAU } from "./trail-art";

const UP = -Math.PI / 2;
/** where something that travels stands: at the head, and up and away when the trail goes */
const front = (s: Strand, v = -0.62): Pt => { const p = s.p(Math.max(0, s.head), v); return [p[0], p[1] - E.in(s.bye) * 0.5]; };
const leaving = (s: Strand) => Math.min(1, s.t * 9, (1 - s.bye) * 3);
/** draws at a point, turned and sized, and puts everything back */
function put(c: C, p: Pt, turn: number, size: number, draw: () => void): void { if (size <= 0.01) return; c.save(); c.translate(p[0], p[1]); c.rotate(turn); c.scale(size, size); draw(); c.restore(); }
/** strands wound round one another: `deep` says how near each one is at u, and the nearest is drawn last */
function wound(c: C, s: Strand, lanes: { lane: Lane; deep: (u: number) => number; color: string; ink: string }[], width: number, piece: number): void {
  c.lineCap = "butt";
  for (let a = Math.floor(s.tail / piece) * piece; a < s.head; a += piece) for (const l of [...lanes].sort((x, y) => x.deep(a + piece / 2) - y.deep(a + piece / 2))) line(c, s.path(l.lane, a - 0.012, a + piece + 0.012, 0.05), l.color, width, l.ink, 0.02);
  c.lineCap = "round";
}
/** round dots, all of one colour in one go: x, y, r, colour */
function dots(c: C, list: [number, number, number, string][]): void {
  for (const color of new Set(list.map(d => d[3]))) { c.beginPath(); for (const [x, y, r, k] of list) if (k === color && r > 0) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fillStyle = color; c.fill(); }
}
/** a path moved sideways, by its own direction */
const beside = (pts: Pt[], by: number): Pt[] => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * by, p[1] + (b[0] - a[0]) / l * by]; });
/** a heart, r wide each way */
function heart(c: C, r: number, color = "#f0304e", shade = "#b01a3a", ink = 0.024): void {
  c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.5, r * 0.1, -r * 1.05, -r * 1.05, 0, -r * 0.35); c.bezierCurveTo(r * 1.05, -r * 1.05, r * 1.5, r * 0.1, 0, r); c.closePath(); paint(c, shade, ink);
  c.beginPath(); c.moveTo(-r * 0.06, r * 0.74); c.bezierCurveTo(-r * 1.25, r * 0.05, -r * 0.92, -r * 0.88, -r * 0.03, -r * 0.24); c.bezierCurveTo(r * 0.76, -r * 0.86, r * 1.05, r * 0.02, -r * 0.06, r * 0.74); c.fillStyle = color; c.fill();
  c.beginPath(); c.arc(-r * 0.42, -r * 0.3, r * 0.17, 0, 7); c.fillStyle = "rgba(255,255,255,.8)"; c.fill();
}
/** an octopus's head, looking at you */
function octo(c: C, r: number, color: string, shade: string, blink: boolean, happy = true): void {
  c.beginPath(); c.moveTo(-r * 0.82, r * 0.62); c.bezierCurveTo(-r * 1.35, -r * 0.5, -r * 0.8, -r * 1.25, 0, -r * 1.25); c.bezierCurveTo(r * 0.8, -r * 1.25, r * 1.35, -r * 0.5, r * 0.82, r * 0.62);
  for (let i = 0; i < 4; i++) { const x = r * (0.82 - i * 0.41); c.quadraticCurveTo(x - r * 0.1, r * 1.02, x - r * 0.205, r * 0.8); c.quadraticCurveTo(x - r * 0.3, r * 0.66, x - r * 0.41, r * 0.62); }
  c.closePath(); paint(c, shade, 0.024);
  c.beginPath(); c.ellipse(-r * 0.08, -r * 0.42, r * 0.84, r * 0.72, 0, 0, 7); c.fillStyle = color; c.fill();
  c.beginPath(); c.ellipse(-r * 0.4, -r * 0.82, r * 0.24, r * 0.13, -0.6, 0, 7); c.fillStyle = "rgba(255,255,255,.6)"; c.fill();
  for (const x of [-0.36, 0.36]) { c.beginPath(); c.ellipse(x * r, -r * 0.14, r * 0.24, r * (blink ? 0.05 : 0.29), 0, 0, 7); c.fillStyle = blink ? INK : "#fff"; c.fill(); if (!blink) { c.beginPath(); c.arc(x * r + r * 0.06, -r * 0.1, r * 0.14, 0, 7); c.fillStyle = INK; c.fill(); } }
  if (happy) { c.beginPath(); c.arc(0, r * 0.2, r * 0.17, 0.2, Math.PI - 0.2); c.lineWidth = r * 0.09; c.strokeStyle = INK; c.stroke(); }
}

export const GRAND: Record<string, SceneOf> = {
  "Instant Garden": { play(s) {
    const kinds = [["#ff8ab8", "#e0406a", "#ffd23f", 5, 0.2, "#a83a68"], ["#ffce2e", "#ff9a1e", "#7a4a1a", 9, 0.21, "#a8620a"], ["#a88af8", "#6a3ad0", "#fff0a0", 6, 0.19, "#4a2a98"], ["#ffffff", "#b8d0f0", "#ffc81e", 8, 0.19, "#5a78a8"]] as const;
    const main = (u: number) => s.weave(u, 0.45), other = (u: number) => -s.weave(u, 0.47) * 0.98;
    return (c, now) => {
      // two vines wind round the letters and each other
      line(c, s.path(other), "#7ac45a", 0.035, "#2a5a24", 0.018); line(c, s.path(main), "#3f9a3a", 0.06, "#1f4a22", 0.022);
      s.each(0.25, (u, i, k) => { const q = i % 2 ? main : other, p = s.on(q, u), side = s.r(i) > 0.5 ? 1 : -1; leaf(c, p[0], p[1], 0.19 * k * (0.85 + s.r(i, 1) * 0.35), s.turn(q, u) + side * (0.75 + Math.sin(now * 3 + i) * 0.12), i % 3 ? "#5cc04a" : "#7ad05a"); }, -0.44);
      // curls
      s.each(1, (u, _i, k) => { const p = s.on(main, u), a = s.turn(main, u) - 1.2; line(c, Array.from({ length: 9 }, (_, j) => { const q = j / 8 * k, r = 0.13 * (1 - q * 0.75); return [p[0] + Math.cos(a) * 0.09 * q * 2 + Math.cos(a + q * 7) * r - Math.cos(a) * r, p[1] + Math.sin(a) * 0.09 * q * 2 + Math.sin(a + q * 7) * r - Math.sin(a) * r] as Pt; }), "#4aa83e", 0.022, null); }, 0.3, 0.4);
      // a flower opens over (or under) every letter, and a bud on the other vine
      s.stops((u, i, k, age) => { const f = kinds[i % 4]!, p = s.on(main, u), o = s.on(other, u); c.save(); c.translate(o[0], o[1]); c.scale(k, k); flower(c, 0.095, clamp(age * 2 - 0.3), "#ffd8e8", "#ff8ab8", "#ffd23f", 5); c.restore();
        c.save(); c.translate(p[0], p[1]); c.rotate(Math.sin(now * 2.4 + i) * 0.14); c.scale(Math.min(1, k), Math.min(1, k)); flower(c, f[4], clamp(age / 0.5), f[0], f[1], f[2], f[3], f[5]); c.restore(); });
      // the bee that goes ahead
      const h = Math.max(-0.4, s.head - 0.1), b = s.p(h + Math.sin(now * 5) * 0.12, -0.72 + Math.sin(now * 8) * 0.07); c.save(); c.globalAlpha = leaving(s); c.translate(b[0] + E.in(s.bye) * 0.8, b[1] - E.in(s.bye) * 0.7); c.scale(1.15, 1.15); c.rotate(Math.sin(now * 8) * 0.15);
      for (const q of [0, 1]) { c.beginPath(); c.ellipse(-0.02 + q * 0.06, -0.1, 0.05, 0.095, -0.35 + q * 0.6 + Math.sin(now * 80) * 0.3, 0, 7); c.fillStyle = "rgba(215,236,255,.92)"; c.fill(); c.lineWidth = 0.014; c.strokeStyle = "#5a7a9a"; c.stroke(); }
      c.beginPath(); c.ellipse(0, 0, 0.13, 0.09, 0, 0, 7); paint(c, "#ffc81e", 0.022); c.fillStyle = INK; for (const x of [-0.055, 0.02]) c.fillRect(x, -0.082, 0.035, 0.164); c.beginPath(); c.arc(0.092, -0.018, 0.017, 0, 7); c.fill(); c.restore();
    };
  }, at(s, u) { if (u % 2 === 0) s.bits({ shape: "glint", colors: ["#ffd23f", "#8ae05a"], n: 4, speed: [0.5, 1.5], gravity: 2, size: [0.02, 0.035], life: [0.4, 0.7] }, s.on(q => s.weave(q, 0.45), u)); } },

  "Bolt From Above": { play(s) {
    const lane = (u: number) => -0.55 + Math.sin(u * 5) * 0.025; let struck = -1, bolt: Pt[] = [], fork: Pt[] = [], jump: Pt[] = [], leapt = -1;
    return (c, now) => {
      // the light inside, that jumps from cloud to cloud
      const beat = s.calm ? 1.1 : 0.62, k = (now % beat) / beat, n = Math.floor(now / beat), here = -0.3 + s.r(n, 4) * Math.max(0.4, s.head - s.tail - 0.4) + Math.max(0, s.tail), lit = k < 0.3 ? (s.calm ? Math.sin(k / 0.3 * Math.PI) * 0.4 : k < 0.12 || k > 0.18 ? 1 : 0.35) : 0;
      // rain from the whole of it
      c.beginPath(); s.each(0.13, (u, i, size) => { const q = (now * 2.6 + s.r(i, 2)) % 1, p = s.on(lane, u); if (size < 0.8) return; const y = p[1] + 0.12 + q * 0.34; c.moveTo(p[0] + 0.05 - q * 0.05, y); c.lineTo(p[0] + 0.035 - q * 0.05, y + 0.075); }); c.strokeStyle = "#4a9af0"; c.lineWidth = 0.022; c.stroke();
      const balls: [number, number, number][] = [];
      s.each(0.15, (u, i, size) => { const p = s.on(lane, u); balls.push([p[0], p[1] + (i % 2 ? 0.035 : -0.045) + Math.sin(now * 2 + i) * 0.012, (0.115 + s.r(i) * 0.045 + (i % 3 === 1 ? 0.035 : 0)) * size]); }, -0.45);
      bank(c, balls, "#3a4264", "#5c6890", "#8e9ac0");
      if (lit > 0) { for (const o of [-0.35, 0, 0.35]) { const p = s.on(lane, here + o); if (here + o > s.tail && here + o < s.head) s.glow(c, "#a8b4ff", p[0], p[1], 0.32, lit * 0.75); }
        if (leapt !== n) { leapt = n; const a = s.on(lane, here - 0.4), b = s.on(lane, Math.min(s.head, here + 0.75)); jump = jag(a, b, 7, 0.09); } c.globalAlpha = lit; line(c, jump, "#ffe86a", 0.035, "#4a5af0", 0.022); c.globalAlpha = 1; }
      // and a bolt comes down beside each letter as it's typed
      const last = Math.floor(s.head + 0.001), age = last >= 0 ? s.age(last) : 9;
      if (age >= 0 && age < 0.34 && !s.bye) { if (struck !== last) { struck = last; const a = s.p(last + 0.46, -0.5), b = s.p(last + 0.5, 0.5); bolt = jag(a, b, 5, 0.07); fork = jag(bolt[2]!, s.p(last + 0.72, 0.2), 3, 0.05); }
        const on = s.calm ? Math.sin(age / 0.34 * Math.PI) * 0.7 : age < 0.1 || (age > 0.15 && age < 0.24) ? 1 : 0.3; c.globalAlpha = on; line(c, fork, "#ffe86a", 0.03, "#4a5af0", 0.02); line(c, bolt, "#fff6b0", 0.06, "#4a5af0", 0.034); c.globalAlpha = 1; const e = bolt[bolt.length - 1]!; s.glow(c, "#6a7aff", e[0], e[1], 0.3, on * 0.8); }
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ffc81e", "#5a6aff"], n: 6, angle: UP, spread: 1.3, speed: [1, 2.8], gravity: 10, size: [0.022, 0.04], life: [0.25, 0.5] }, s.p(u + 0.5, 0.48)); } },

  "Dice Toss": { reach: 0, play(s) {
    const top = -0.6, face = (i: number) => 1 + Math.floor(s.r(i, 3) * 6);
    return (c, now) => {
      // the pips it leaves where it bounced, and every throw so far
      s.each(0.125, (u, i, k) => { const f = u - Math.floor(u), v = -0.5 - 0.62 * f * (1 - f), p = s.p(u, v); c.beginPath(); c.arc(p[0], p[1], 0.03 * k, 0, 7); paint(c, i % 2 ? "#e0303a" : "#ffffff", 0.016); }, 0.125);
      const h = Math.max(0, s.head), at = Math.floor(h + 0.02), f = h - at;
      s.stops((u, i, k) => { if (i >= at && !s.bye) return; const p = s.p(u, -0.5); c.save(); c.translate(p[0], p[1]); c.rotate((s.r(i, 5) - 0.5) * 0.35); const q = Math.min(1, k); die(c, 0.3 * q, face(i)); c.restore(); });
      if (s.bye) return;
      const p = s.p(h, 0), hop = 4 * f * (1 - f) * 0.55, moving = f > 0.03 && f < 0.98, land = moving ? 0 : Math.exp(-((s.age(at) / 0.07) ** 2)), big = lerp(0.3, 0.5, moving ? 1 : Math.exp(-((s.age(at) / 0.25) ** 2)));
      c.save(); c.translate(s.down ? p[0] + 0.5 : p[0], (s.down ? p[1] : top + 0.1) - hop); c.rotate(moving ? f * Math.PI : (s.r(at, 5) - 0.5) * 0.35); die(c, big, moving ? 1 + Math.floor(now * 14) % 6 : face(at), 1 + land * 0.16, 1 - land * 0.2); c.restore();
    };
  }, at(s, u) { const p = s.p(u, -0.44); s.bits({ shape: "circle", colors: ["#d8d0e0", "#a89ab8"], n: 5, angle: UP, spread: 1.4, speed: [0.6, 1.8], gravity: 6, size: [0.02, 0.04], life: [0.25, 0.45] }, p); } },

  // ---- epic ----
  "Hearts": { play(s) {
    // a heartbeat: flat over the letters, with a beat between them
    const beat: Pt[] = [[-0.24, 0], [-0.17, -0.07], [-0.11, 0.02], [-0.05, -0.27], [0.03, 0.17], [0.09, 0], [0.16, -0.05], [0.23, 0]];
    const lane = (u: number) => { const d = u - 0.5 - Math.round(u - 0.5); for (let i = 1; i < beat.length; i++) { const a = beat[i - 1]!, b = beat[i]!; if (d >= a[0] && d < b[0]) return -0.5 + lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0])); } return -0.5; };
    return (c, now) => {
      line(c, s.path(lane, s.tail, s.head, 0.025), "#ff3a5e", 0.05, "#7a1030", 0.022);
      // the pulse that runs along it, again and again
      const span = s.head + 1.1, run = (now * 3.4) % Math.max(1.6, span) - 0.5;
      line(c, s.path(lane, run - 0.45, run, 0.025), "#ffd0da", 0.034, null);
      s.stops((u, i, k, age) => { const near = Math.exp(-(((run - u) / 0.3) ** 2)), p = s.p(u, -0.53); s.glow(c, "#ff5a7a", p[0], p[1], 0.32 * k, 0.55 * near + 0.15); put(c, p, Math.sin(now * 3 + i) * 0.08, k * (1 + near * 0.28 + Math.max(0, 0.25 - age) * 1.2), () => heart(c, 0.15)); });
      const p = s.on(lane, s.head); if (!s.bye) { s.glow(c, "#ff2a50", p[0], p[1], 0.2, 0.8); ball(c, p[0], p[1], 0.05, "#fff", "#ff8aa0", 0.018); }
    };
  }, at(s, u) { s.bits({ shape: "bubble", colors: ["#ff5a7a", "#ff9ab0"], n: 3, angle: UP, spread: 0.9, speed: [0.5, 1.4], gravity: -0.6, size: [0.05, 0.08], life: [0.5, 0.8] }, s.p(u, -0.6)); } },

  "Embers": { play(s) {
    const lane = (u: number) => s.weave(u, 0.46), tones: [number, string, string][] = [[0.16, "#fff0a0", "#ff9a1a"], [0.42, "#ffb02a", "#d8400c"], [0.85, "#ff6a1a", "#8a1c0a"], [1.5, "#c8300e", "#3a1410"], [99, "#8a7a7c", "#2c2224"]];
    return (c, now) => {
      // a fuse that has burnt past each letter: white hot at the front, then red, then ash with a glow left in it
      const pts = s.path(lane), n = pts.length, from = Math.max(-0.5, s.tail); let i = 0;
      while (i < n - 1) { const u0 = from + (s.head - from) * i / (n - 1), t = tones.findIndex(x => s.age(u0) < x[0]); let j = i + 1; while (j < n - 1 && tones.findIndex(x => s.age(from + (s.head - from) * j / (n - 1)) < x[0]) === t) j++; const q = tones[Math.max(0, t)]!; line(c, pts.slice(i, j + 1), q[1], t < 2 ? 0.075 : 0.06, q[2], 0.022); i = j; }
      s.each(0.12, (u, i, k, age) => { const a = 0.5 + 0.5 * Math.sin(now * (3 + s.r(i) * 4) + i * 2); if (age < 0.5) return; const p = s.on(lane, u); c.globalAlpha = a; c.beginPath(); c.arc(p[0] + (s.r(i, 1) - 0.5) * 0.03, p[1] + (s.r(i, 2) - 0.5) * 0.03, 0.022 * k, 0, 7); c.fillStyle = "#ff9a2a"; c.fill(); });
      c.globalAlpha = 1;
      // sparks that float up off the whole of it
      s.each(0.21 / s.few, (u, i, k) => { const q = (now * (0.55 + s.r(i, 3) * 0.4) + s.r(i, 4)) % 1, p = s.on(lane, u); c.globalAlpha = Math.sin(q * Math.PI) * k; c.beginPath(); c.arc(p[0] + Math.sin(q * 5 + i) * 0.07, p[1] - q * 0.42, 0.024 * (1 - q * 0.5), 0, 7); c.fillStyle = i % 3 ? "#ff7a1a" : "#ffc02a"; c.fill(); });
      c.globalAlpha = 1; if (s.bye) return;
      const p = s.on(lane, s.head), big = 0.6 + 0.4 * Math.exp(-((s.age(s.head) + Math.max(0, now % 9 - 9)) ** 2)); s.glow(c, "#ff6a1a", p[0], p[1], 0.34, 0.7);
      flame(c, p[0], p[1] + 0.06, 0.2, 0.36 * big * (0.85 + 0.15 * Math.sin(now * 40)), Math.sin(now * 17) * 0.5);
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffd05a"], n: 5, angle: UP, spread: 1.2, speed: [0.8, 2.2], gravity: 3, size: [0.02, 0.035], life: [0.3, 0.6] }, s.on(q => s.weave(q, 0.46), u)); } },

  "Tiny Ghosts": { play(s) {
    const y = (i: number, now: number) => -0.56 + Math.sin(now * 3.4 - i * 1.1) * 0.045;
    return (c, now) => {
      // hand in hand, in a row that dances
      const hands: Pt[] = [];
      s.each(0.5, (u, i, k) => { if (k < 0.7) return; hands.push(s.p(u - 0.25, (y(i, now) + y(i - 1, now)) / 2 + 0.02), s.p(u, y(i, now) - 0.01)); }, 0);
      if (hands.length > 1) line(c, hands, "#ffffff", 0.05, "#4a3a8a", 0.022);
      s.each(0.5, (u, i, k) => {
        const p = s.p(u, y(i, now)), big = i % 2 ? 0.8 : 1; s.glow(c, "#8a7af0", p[0], p[1], 0.26 * k, 0.4);
        put(c, p, Math.sin(now * 3.4 - i * 1.1) * 0.16, k * big, () => {
          const w = Math.sin(now * 8 + i) * 0.012; c.beginPath(); c.moveTo(-0.135, 0.15); c.bezierCurveTo(-0.15, -0.12, -0.11, -0.2, 0, -0.2); c.bezierCurveTo(0.11, -0.2, 0.15, -0.12, 0.135, 0.15); c.quadraticCurveTo(0.1, 0.1 + w, 0.067, 0.145); c.quadraticCurveTo(0.034, 0.18 - w, 0, 0.13); c.quadraticCurveTo(-0.034, 0.1 + w, -0.067, 0.145); c.quadraticCurveTo(-0.1, 0.18 - w, -0.135, 0.15); c.closePath(); paint(c, "#ffffff", 0.022, "#4a3a8a");
          c.beginPath(); c.moveTo(0.06, -0.17); c.bezierCurveTo(0.12, -0.14, 0.13, -0.05, 0.125, 0.12); c.quadraticCurveTo(0.09, 0.07, 0.06, 0.12); c.bezierCurveTo(0.09, 0, 0.1, -0.1, 0.06, -0.17); c.fillStyle = "#cfc8f4"; c.fill();
          c.fillStyle = INK; for (const x of [-0.048, 0.048]) { c.beginPath(); c.ellipse(x, -0.06, 0.021, 0.032, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(0, 0.02, 0.02, i % 2 ? 0.014 : 0.03, 0, 0, 7); c.fill(); c.fillStyle = "#ffb0d0"; for (const x of [-0.085, 0.085]) { c.beginPath(); c.arc(x, -0.012, 0.017, 0, 7); c.fill(); }
        });
      }, 0, 0.3);
    };
  } },

  "Tiny Rockets": { needs: ["rocket"], reach: 0.3, play(s) {
    const lane = (i: number) => (u: number) => -0.52 + Math.sin(u * 3.6 + i * TAU / 3) * 0.15, deep = (i: number) => (u: number) => Math.cos(u * 3.6 + i * TAU / 3), tones = [["#ff5a5a", "#8a1a2a"], ["#ffc82e", "#8a5a0a"], ["#4aa8ff", "#1a4a98"]] as const, lanes = tones.map(([color, ink], i) => ({ lane: lane(i), deep: deep(i), color, ink }));
    return (c, now) => {
      // three streams of smoke plaited together, and the three rockets that make them
      wound(c, s, lanes, 0.085, TAU / 6 / 3.6);                // (they change places six times a turn)
      s.each(0.29, (u, i, k) => { const p = s.on(lanes[i % 3]!.lane, u); c.globalAlpha = 0.75; c.beginPath(); c.arc(p[0], p[1] - 0.018, 0.02 * k, 0, 7); c.fillStyle = "#fff"; c.fill(); c.globalAlpha = 1; });
      const on = leaving(s), off = E.in(s.bye) * 1.4;
      [0, 1, 2].map(i => ({ i, d: deep(i)(s.head) })).sort((a, b) => a.d - b.d).forEach(({ i }) => {
        const u = Math.max(-0.3, s.head) + [0.02, 0.36, 0.19][i]!, q = s.on(lane(i), u), w = s.p(off, 0), p: Pt = [q[0] + w[0], q[1] + w[1]], a = s.bye ? s.way : s.turn(lane(i), u);
        c.globalAlpha = on; put(c, p, a + Math.PI / 2 + Math.PI, 1, () => flame(c, 0, -0.1, 0.12, (0.16 + [0.04, 0.3, 0.17][i]!) * (0.75 + 0.25 * Math.sin(now * 50 + i)), Math.sin(now * 30 + i) * 0.5)); c.globalAlpha = 1;
        s.pic(c, "rocket", p[0], p[1], 0.42, a + Math.PI / 2, on);
      });
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#ff5a5a", "#ffc82e", "#4aa8ff"], n: 4, speed: [0.6, 1.8], gravity: 3, size: [0.03, 0.055], life: [0.35, 0.6] }, s.p(u, -0.55)); } },

  "Tiny Planets": { reach: 0.3, play(s) {
    const lane = (u: number) => -0.52 + Math.sin(u * 1.9) * 0.05, list = [["#ff9a4a", "#b0481a", 0.17, "#ffd88a"], ["#4ac0f0", "#1a6ab8", 0.14, ""], ["#ff6a7a", "#a82a48", 0.12, ""], ["#c08af8", "#6a2ab0", 0.165, "#9adcff"], ["#7ad07a", "#2a7a4a", 0.135, ""]] as const;
    return (c, now) => {
      // one orbit, all along the word: a line of light with the planets rolling on it
      line(c, s.path(lane), "#7a6af0", 0.03, "#2a1f6a", 0.014);
      s.each(0.115, (u, i, k) => { const p = s.on(lane, u); c.beginPath(); c.arc(p[0], p[1], (0.012 + 0.014 * (0.5 + 0.5 * Math.sin(now * 7 - i * 0.7))) * k, 0, 7); c.fillStyle = "#ffe08a"; c.fill(); });
      s.stops((u, i, k, age) => {
        const [color, shade, r, ring] = list[i % 5]!, roll = 1 - E.out(clamp(age / 0.6)), at = Math.max(-0.4, u - roll * 0.4 + Math.sin(now * 1.6 + i) * 0.045), p = s.on(lane, at), turn = -0.35;
        const band = (a: number, b: number) => { c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.5, 0, a, b); c.lineWidth = 0.075; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.04; c.strokeStyle = ring; c.stroke(); };
        put(c, p, turn, k, () => {
          if (ring) band(Math.PI, TAU); ball(c, 0, 0, r, color, shade, 0.024);
          // its markings go by as it turns
          c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.globalAlpha = 0.5; c.fillStyle = shade; for (let q = 0; q < 3; q++) { const x = ((now * 0.32 + q * r * 1.1 + i * 0.07) % (r * 3.3)) - r * 1.65; c.beginPath(); c.ellipse(x, (q - 1) * r * 0.5, r * 0.34, r * 0.14, 0, 0, 7); c.fill(); } c.restore();
          if (ring) band(0, Math.PI);
        });
        const a = now * (3.4 - (i % 3) * 0.6) + i * 2, m: Pt = [p[0] + Math.cos(a) * r * 1.7, p[1] + Math.sin(a) * r * 1.2]; ball(c, m[0], m[1], 0.034 * k, "#f4f0ff", "#a8a0c8", 0.014);
      }, 0.35);
    };
  } },

  "Little Glitches": { needs: ["glitchling"], play(s) {
    const tones = ["#ff2e7a", "#12c8e8", "#6a2af0", "#ffe03a"], step = s.calm ? 0.4 : 0.11;
    return (c, now) => {
      // a strip of the screen that has come loose: blocks of colour that keep changing places
      const n = Math.floor(now / step), cell = 0.1;
      for (let row = 0; row < 3; row++) s.each(cell, (u, i, k) => {
        const q = s.r(i, row * 7 + (Math.floor((n + i * 3 + row) / 4) % 11)), wide = row === 1 ? 1 : q; if (wide < 0.36) return;
        const p = s.p(u, -0.5 + (row - 1) * cell * 0.92), slip = s.r(i, n % 13 + 20) > 0.93 ? 0.05 : 0, z = cell * k * 1.04;
        c.fillStyle = row === 1 && q < 0.55 ? INK : tones[Math.floor(q * 3.99) % 4]!; c.fillRect(p[0] - z / 2 + (s.down ? 0 : slip), p[1] - z / 2 + (s.down ? slip : 0), z, z);
      });
      s.stops((u, i, k) => { const hop = s.r(i, Math.floor(n / 3) + 40), p = s.p(u + (hop - 0.5) * 0.2, -0.56 - (hop > 0.6 ? 0.05 : 0)), off = 0.025 + (s.r(i, n % 9) > 0.7 ? 0.03 : 0); s.glow(c, "#ff2e7a", p[0] - off * 3, p[1], 0.2 * k, 0.5); s.glow(c, "#12c8e8", p[0] + off * 3, p[1], 0.2 * k, 0.5); s.pic(c, "glitchling", p[0], p[1], 0.33 * Math.min(1.15, k), 0, 1, hop > 0.9 ? 1.25 : 1, hop > 0.9 ? 0.75 : 1); });
    };
  }, at(s, u) { s.bits({ shape: "pixel", colors: ["#ff2e7a", "#12c8e8", "#6a2af0"], n: 6, speed: [0.8, 2.2], gravity: 4, size: [0.035, 0.06], life: [0.25, 0.5] }, s.p(u, -0.5)); } },

  "Ink Pals": { play(s) {
    const tones = [["#8a8af4", "#4a3ab8"], ["#ff9ab8", "#c0406a"], ["#6ad4c8", "#1f7a80"]] as const, y = (i: number, now: number) => -0.6 + Math.abs(Math.sin(now * 3 - i * 0.8)) * -0.05;
    return (c, now) => {
      const reach = (from: number, to: number, i: number) => Array.from({ length: 12 }, (_, j) => { const q = j / 11, u = lerp(from, to, q); return s.p(u, lerp(y(i, now), y(i + 1, now), q) + 0.13 + Math.sin(q * Math.PI) * 0.09 + Math.sin(now * 4 + q * 9 + i) * 0.014); });
      // each holds on to the next, arm in arm
      s.stops((u, i, k) => { if (u - 0.4 < s.tail - 0.4) return; const [color, shade] = tones[i % 3]!, far = Math.min(1, Math.max(0, s.head - u) + (i ? 0 : 0)); if (far > 0.12 && k > 0.6) { const all = reach(u, u + far, i), half = Math.max(2, Math.ceil(all.length * (far > 0.9 ? 0.56 : 1))); if (far > 0.9) line(c, all.slice(half - 2), tones[(i + 1) % 3]![0], 0.062, tones[(i + 1) % 3]![1], 0.024); line(c, all.slice(0, half), color, 0.062, shade, 0.024); for (let j = 1; j < all.length - 1; j += 2) { c.beginPath(); c.arc(all[j]![0], all[j]![1] + 0.008, 0.015, 0, 7); c.fillStyle = "#fff"; c.fill(); } }
        const o = s.p(u - 0.24, y(i, now) + 0.12), h = s.p(u, y(i, now) + 0.08); if (!i) line(c, [h, [(o[0] + h[0]) / 2, (o[1] + h[1]) / 2 + 0.05], [o[0], o[1] - 0.05 + Math.sin(now * 9) * 0.03]], color, 0.055, shade, 0.022); });
      s.stops((u, i, k) => { const [color, shade] = tones[i % 3]!, p = s.p(u, y(i, now)), sq = Math.sin(now * 6 - i * 1.6) * 0.06; c.save(); c.translate(p[0], p[1]); c.rotate(Math.sin(now * 3 + i) * 0.1); c.scale(k * (1 + sq), k * (1 - sq)); octo(c, 0.155, color, shade, (now + s.r(i) * 3) % 2.4 < 0.12); c.restore(); }, 0.34);
    };
  }, at(s, u) { s.bits({ shape: "bubble", colors: ["#8ac8ff", "#b8b0ff"], n: 4, angle: UP, spread: 0.8, speed: [0.4, 1.1], gravity: -0.8, size: [0.035, 0.06], life: [0.5, 0.8] }, s.p(u, -0.7)); } },

  "Peace Doves": { play(s) {
    const lane = (u: number) => -0.5 + Math.abs(Math.sin(u * Math.PI + Math.PI / 2)) * 0.11 - 0.05;
    return (c, now) => {
      // an olive garland, carried at both ends
      const sway = (u: number) => lane(u) + Math.sin(now * 3 + u * 2) * 0.012; line(c, s.path(sway), "#8a9a4a", 0.04, "#3a4a22", 0.018);
      s.each(0.115, (u, i, k) => { const p = s.on(sway, u), side = i % 2 ? 1 : -1; leaf(c, p[0], p[1], 0.17 * k, s.turn(sway, u) + side * (0.72 + Math.sin(now * 4 + i) * 0.08), i % 3 ? "#8ab86a" : "#b8d49a", "#eef8d8", 0.3, 0.016); });
      s.each(0.5, (u, _i, k) => { const p = s.on(sway, u); ball(c, p[0] + 0.02, p[1] + 0.055, 0.042 * k, "#6a8a3a", "#3a5220", 0.016); ball(c, p[0] - 0.045, p[1] + 0.035, 0.034 * k, "#5a4a8a", "#33285a", 0.016); }, 0);
      const on = leaving(s), flap = Math.sin(now * 17), tip = s.on(sway, s.head), up = E.in(s.bye);
      c.globalAlpha = on; c.save(); c.translate(tip[0] + (s.down ? 0.2 : -0.06) + up * 0.7, tip[1] - 0.12 - flap * 0.03 - up * 0.8); c.rotate(s.down ? 0.55 : -0.06); bird(c, 0.58, flap * 0.55 + 0.42, DOVE); c.restore();
      if (s.head > 0.6 || s.bye) { const b = s.on(sway, Math.max(-0.5, s.tail)), f = Math.sin(now * 17 + 2); c.globalAlpha = Math.min(1, (s.head - 0.6) * 3) * (s.bye ? Math.min(1, (1 - s.bye) * 4) : 1); c.save(); c.translate(b[0] + (s.down ? 0.16 : -0.04), b[1] - 0.14 - f * 0.02); c.scale(-1, 1); c.rotate(-0.05); bird(c, 0.44, f * 0.5 + 0.45, DOVE); c.restore(); }
      c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffffff", "#d8e4f4", "#a8c88a"], n: 3, speed: [0.3, 1], gravity: 1.4, size: [0.04, 0.07], life: [0.6, 0.9] }, s.p(u, -0.7)); } },

  "Snow Pals": { play(s) {
    const hats = ["#3a4ab8", "#d8384a", "#2a8a5a"];
    return (c, now) => {
      // the snow they stand on, then the pals, then the one scarf round all their necks
      const foot = -0.44, lean = (i: number) => Math.sin(now * 2.6 + i * 1.3) * 0.09, neck = (u: number, i: number): Pt => { const p = s.p(u, foot), a = lean(i); return [p[0] + Math.sin(a) * 0.185, p[1] - Math.cos(a) * 0.185]; }, balls: [number, number, number][] = [];
      s.each(0.12, (u, i, k) => { const p = s.p(u, -0.45); balls.push([p[0], p[1] + (i % 2) * 0.02, (0.06 + s.r(i) * 0.025) * k]); }); bank(c, balls, "#a8c8ec", "#dcecfb", "#ffffff", "#5a7ab0", 0.02);
      const necks: { u: number; i: number; k: number; p: Pt }[] = [];
      s.stops((u, i, k) => necks.push({ u, i, k, p: neck(u, i) }), 0.34);
      const men = () => necks.forEach(({ u, i, k }) => { const p = s.p(u, foot);
        put(c, p, lean(i), k, () => { ball(c, 0, -0.08, 0.125, "#ffffff", "#b4cdec", 0.022); ball(c, 0, -0.285, 0.098, "#ffffff", "#b4cdec", 0.022); c.fillStyle = INK; for (const [x, y, r] of [[-0.034, -0.305, 0.014], [0.034, -0.305, 0.014], [0, -0.07, 0.013], [0, -0.02, 0.013]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
          c.beginPath(); c.moveTo(0, -0.285); c.lineTo(0.09, -0.268); c.lineTo(0, -0.255); c.closePath(); paint(c, "#ff8a2a", 0.01); c.beginPath(); c.arc(0, -0.365, 0.075, Math.PI, 0); c.closePath(); paint(c, hats[i % 3]!, 0.018); c.beginPath(); c.arc(0, -0.45, 0.028, 0, 7); paint(c, "#fff", 0.014); }); });
      if (!s.down) men();
      const pts: Pt[] = []; necks.forEach((n, i) => { const next = necks[i + 1]; if (!i) { const e = s.p(n.u - 0.3, 0); pts.push([s.down ? n.p[0] - 0.05 : e[0], (s.down ? e[1] - 0.2 : n.p[1] + 0.05) + Math.sin(now * 5) * 0.03]); } const to: Pt = next ? next.p : (() => { const e = s.p(Math.min(s.head, n.u + 0.42), 0); return [s.down ? n.p[0] + 0.05 : e[0], (s.down ? e[1] - 0.2 : n.p[1]) + Math.sin(now * 6) * 0.03] as Pt; })(); for (let j = 0; j <= 8; j++) { const q = j / 8; pts.push([lerp(n.p[0], to[0], q), lerp(n.p[1], to[1], q) + Math.sin(q * Math.PI) * 0.075 + Math.sin(now * 3 + q * 6 + i) * 0.008]); } });
      if (pts.length > 2) { line(c, pts, "#e8384a", 0.075, "#7a1426", 0.02); stripes(c, pts, "#ffffff", 0.072, 0.13, 0, 0.2, 0.36); }
      if (s.down) men();
    };
  }, at(s, u) { s.bits({ shape: "flake", colors: ["#a8d0f8", "#ffffff"], n: 4, angle: UP, spread: 1.2, speed: [0.5, 1.4], gravity: 2, size: [0.05, 0.08], life: [0.5, 0.8] }, s.p(u, -0.6)); } },

  "Presents": { reach: 0.2, play(s) {
    const lane = (u: number) => -0.5 + Math.sin(u * 5.2) * 0.035;
    return (c, now) => {
      // one ribbon ties the whole word up, with a bow on every letter
      const pts = s.path(lane, s.tail, s.head, 0.05); line(c, pts, "#e8384a", 0.13, "#7a1426", 0.02); line(c, beside(pts, 0.043), "#ffd23f", 0.018, null); line(c, beside(pts, -0.043), "#ffd23f", 0.018, null);
      const shine = (now * 2.2) % (s.head + 2) - 0.6; line(c, s.path(lane, shine, shine + 0.22), "#ff9aa4", 0.07, null);
      s.stops((u, i, k) => { if (u > s.head - 0.12 && !s.bye) return; const p = s.on(lane, u), a = s.turn(lane, u), f = Math.sin(now * 3.4 + i) * 0.06;
        put(c, p, a, k, () => { for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.13, 0.17 + f * 0.3); c.lineTo(d * 0.17, 0.11); c.lineTo(d * 0.21, 0.125 + f * 0.3); c.closePath(); paint(c, "#d8a010", 0.016, "#6a4a08"); }
          for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 0.06, -0.2 - f, d * 0.27, -0.19 - f, d * 0.23, -0.02); c.quadraticCurveTo(d * 0.18, 0.09, 0, 0); c.closePath(); paint(c, "#ffc81e", 0.02, "#6a4a08"); c.beginPath(); c.moveTo(d * 0.04, -0.02); c.bezierCurveTo(d * 0.08, -0.12 - f, d * 0.2, -0.12 - f, d * 0.18, -0.03); c.quadraticCurveTo(d * 0.14, 0.03, d * 0.04, -0.02); c.fillStyle = "#e09a10"; c.fill(); }
          c.beginPath(); c.arc(0, 0, 0.05, 0, 7); paint(c, "#ffe27a", 0.02, "#6a4a08"); }); });
      // the present that pulls it along, hopping
      const h = Math.max(0, s.head), hop = Math.abs(Math.sin(now * 7)) * 0.07, w = Math.sin(now * 7) * 0.1, p = s.p(h, s.down ? -0.55 : -0.68); c.globalAlpha = leaving(s); put(c, [p[0], p[1] - hop - E.in(s.bye) * 0.4], w, 1, () => gift(c, 0.36, hop * 0.5, -w)); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "rect", colors: ["#ffc81e", "#e8384a", "#3aa8f0", "#5ac85a"], n: 6, angle: UP, spread: 1, speed: [1, 2.6], gravity: 7, size: [0.03, 0.055], life: [0.4, 0.7] }, s.p(u, -0.7)); } },

  "Skull Pop": { play(s) {
    const lane = (u: number) => s.weave(u, 0.47) + Math.sin(u * 9) * 0.012;
    return (c, now) => {
      // a backbone that winds between the letters after its own skull
      line(c, s.path(lane), "#c8bfa8", 0.03, INK, 0.016);
      s.each(0.15, (u, i, k) => { const wag = (q: number) => lane(q) + Math.sin(now * 6 - q * 5) * 0.012, p = s.on(wag, u), a = s.turn(wag, u), z = k * (0.86 + 0.14 * clamp((u - s.tail) * 1.5)); put(c, p, a, z, () => {
        c.beginPath(); c.moveTo(-0.022, -0.04); c.lineTo(-0.045, -0.115); c.lineTo(0.02, -0.05); c.lineTo(0.03, 0.05); c.lineTo(-0.045, 0.115); c.lineTo(-0.022, 0.04); c.closePath(); paint(c, "#e8e0cc", 0.018); c.beginPath(); c.roundRect(-0.052, -0.056, 0.104, 0.112, 0.036); paint(c, i % 2 ? "#fbf7ea" : "#f0e8d4", 0.02); c.beginPath(); c.ellipse(0.012, 0.012, 0.026, 0.03, 0, 0, 7); c.fillStyle = "#cfc6ae"; c.fill(); }); }, -0.44);
      const p = s.on(lane, s.head), up = E.in(s.bye); s.glow(c, "#ff5a4a", p[0], p[1], 0.34, 0.35 * leaving(s)); c.globalAlpha = leaving(s); put(c, [p[0], p[1] - up * 0.5], Math.sin(now * 13) * 0.1, 1, () => skull(c, 0.4, Math.max(0, Math.sin(now * 19)) * 0.9)); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "circle", colors: ["#fbf7ea", "#c8bfa8"], n: 4, speed: [0.6, 1.8], gravity: 7, size: [0.02, 0.035], life: [0.3, 0.55] }, s.on(q => s.weave(q, 0.47), u)); } },

  "Shockwave": { play(s) {
    const lane = (u: number) => { const q = u * 7, i = Math.floor(q); return 0.5 + lerp(s.r(i, 1) - 0.5, s.r(i + 1, 1) - 0.5, q - i) * 0.15; };
    return (c, now) => {
      // the ground splits along the word, and what's under it glows
      const side = (u: number, i: number, k: number): Pt[] => { const p = s.on(lane, u), d = i % 2 ? 1 : -1, L = (0.1 + s.r(i, 2) * 0.12) * k, a = s.p(u + 0.07 * L * 5, lane(u) + d * L * 0.6), b = s.p(u + 0.02, lane(u) + d * L); return [b, a, p]; }, forks: Pt[][] = [];
      s.each(0.21, (u, i, k) => forks.push(side(u, i, Math.min(1, k)))); for (const f of forks) taper(c, f, INK, 0.07); for (const f of forks) taper(c, f, "#ff7a1e", 0.03);
      const pts = s.path(lane, s.tail, s.head, 0.04), beat = 0.5 + 0.5 * Math.sin(now * 7); line(c, pts, INK, 0.13, null); line(c, pts, "#c8300e", 0.085, null); line(c, pts, "#ff8a1e", 0.055 + beat * 0.012, null); line(c, pts, "#ffe88a", 0.02 + beat * 0.01, null);
      // stones shaken loose along it
      s.each(0.3 / s.few, (u, i, k) => { const q = (now * 2.6 + s.r(i, 5)) % 1, h = 4 * q * (1 - q) * (0.09 + s.r(i, 6) * 0.08), p = s.p(u, 0.42), r = 0.036 * k; put(c, [p[0], p[1] - h], now * 5 + i, 1, () => { c.beginPath(); c.moveTo(-r, r * 0.4); c.lineTo(-r * 0.3, -r); c.lineTo(r, -r * 0.4); c.lineTo(r * 0.5, r * 0.9); c.closePath(); paint(c, "#a89eb4", 0.014); }); });
      // the wave itself, out from the newest letter
      const at = Math.floor(s.head), age = at >= 0 ? s.age(at) : 9; if (age < 0.4 && !s.bye) { const k = age / 0.4, p = s.p(at, 0), R = 0.44 + E.out(k) * 0.4; c.globalAlpha = 1 - k; for (const [tone, w] of [[INK, 0.13], ["#ff7a1e", 0.09], ["#ffe08a", 0.035]] as const) { c.beginPath(); c.arc(p[0], p[1], R, 0, 7); c.lineWidth = w * (1 - k * 0.8); c.strokeStyle = tone; c.stroke(); } c.globalAlpha = 1; }
    };
  }, at(s, u) { s.shove(0.03, s.calm ? 0.04 : 0.1, 20); s.bits({ shape: "circle", colors: ["#a89eb4", "#6a6078", "#ff8a1e"], n: 6, angle: UP, spread: 1.2, speed: [1.2, 2.8], gravity: 10, size: [0.02, 0.04], life: [0.3, 0.5] }, s.p(u, 0.46)); } },

  "Letter Shatter": { play(s) {
    const tones = [["#a8ecff", "#2a7ab0"], ["#6ad4f8", "#1f6298"], ["#d4f6ff", "#3a8ac0"], ["#8ab8ff", "#2a4aa0"], ["#c8b8ff", "#5a4ab0"]] as const, gap = 0.125;
    return (c, now) => {
      // the letters break, and the pieces fly together into a bridge of glass
      for (let i = 0, u = -0.42; u <= s.head + 0.2; u = -0.42 + ++i * gap) {
        const from = Math.max(0, Math.round(u - 0.1)), age = s.age(Math.min(from, s.head)) - s.r(i, 2) * 0.12; if (age < 0) continue;
        const k = E.back(clamp(age / 0.3)), q = E.out(clamp(age / 0.26)), g = s.gone(u), a = s.p(from + (s.r(i, 3) - 0.5) * 0.3, (s.r(i, 4) - 0.5) * 0.3), b = s.p(u, -0.5 + (i % 2 ? 0.03 : -0.03) + Math.sin(now * 2.4 + u * 3) * 0.012), [color, edge] = tones[Math.floor(s.r(i, 5) * 5) % 5]!; if (g >= 1) continue;
        c.save(); c.globalAlpha = Math.min(1, age * 14) * (1 - g); c.translate(lerp(a[0], b[0], q) + g * (s.r(i, 6) - 0.5) * 0.4, lerp(a[1], b[1], q) + g * g * 0.75); c.rotate(s.way + (1 - q) * (s.r(i, 7) - 0.5) * 9 + (s.r(i, 8) - 0.5) * 0.4 + g * (s.r(i, 6) - 0.5) * 6); c.scale(k, k);
        const d = i % 2 ? 1 : -1, h = 0.1 + s.r(i, 9) * 0.07, w = 0.1; c.beginPath(); c.moveTo(-w, d * h * 0.62); c.lineTo(w * (s.r(i, 10) - 0.5), -d * h); c.lineTo(w, d * h * 0.5); c.closePath(); paint(c, color, 0.017, edge);
        c.beginPath(); c.moveTo(-w * 0.72, d * h * 0.44); c.lineTo(w * (s.r(i, 10) - 0.5), -d * h * 0.75); c.lineTo(-w * 0.05, d * h * 0.4); c.closePath(); c.fillStyle = "rgba(255,255,255,.62)"; c.fill(); c.restore();
      }
      c.globalAlpha = 1;
      // light that runs through the glass
      const run = (now * 3) % (s.head + 1.8) - 0.6; for (const o of [0, -0.16]) { const u = run + o; if (u > s.tail && u < s.head) { const p = s.p(u, -0.52); star4(c, p[0], p[1], 0.1 + o * 0.25, now * 2, "#ffffff", "#5ab4e0"); } }
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#3ab0e8", "#8adcf8", "#1a78b8"], n: 8, speed: [1, 3], gravity: 6, size: [0.022, 0.045], life: [0.35, 0.65] }, s.p(u, -0.1)); } },

  "Paper Airmail": { play(s) {
    // between the letters, with a loop in the air at every other square's end
    const lane = (u: number) => s.weave(u, 0.47);
    return (c, now) => {
      const pts = s.path(lane, s.tail, s.head, 0.05); line(c, pts, "#ffffff", 0.07, "#5a6a94", 0.018); stripes(c, pts, "#e0384a", 0.07, 0.24, 0, 0.55, 0.28); stripes(c, pts, "#2a6ad8", 0.07, 0.24, 0.12, 0.55, 0.28);
      s.stops((u, i, k, age) => { const v = -s.weave(u, 0.47), p = s.p(u, v), a = Math.sin(now * 3 + i * 2) * 0.14, open = clamp(1 - age * 2.4); put(c, p, a, k, () => { c.beginPath(); c.roundRect(-0.15, -0.1, 0.3, 0.2, 0.018); paint(c, "#fffdf4", 0.02, "#4a5a84"); c.beginPath(); c.moveTo(-0.15, 0.1); c.lineTo(-0.03, -0.005); c.moveTo(0.15, 0.1); c.lineTo(0.03, -0.005); c.lineWidth = 0.012; c.strokeStyle = "#9ab0d8"; c.stroke(); c.beginPath(); c.moveTo(-0.15, -0.1); c.lineTo(0, 0.035 - open * 0.24); c.lineTo(0.15, -0.1); c.closePath(); paint(c, "#e8eefa", 0.014, "#4a5a84"); if (open < 0.4) { c.save(); c.translate(0, 0.025); heart(c, 0.036, "#f0304e", "#b01a3a", 0.01); c.restore(); } }); });
      // the plane that lays it down
      const h = Math.max(-0.4, s.head), out = E.in(s.bye) * 1.8, q = s.on(lane, h), w = s.p(out, -out * 0.35), a = s.bye ? s.way - 0.2 : s.turn(lane, h); c.globalAlpha = leaving(s);
      put(c, [q[0] + w[0], q[1] + w[1]], a + Math.sin(now * 5) * 0.07, 1, () => { c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.2, -0.19); c.lineTo(-0.11, -0.01); c.lineTo(-0.2, 0.15); c.closePath(); paint(c, "#ffffff", 0.024, "#3a4a78"); c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.11, -0.01); c.lineTo(-0.2, 0.15); c.closePath(); c.fillStyle = "#c4d4f0"; c.fill(); c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.11, -0.01); c.lineTo(-0.1, 0.075); c.closePath(); c.fillStyle = "#8aa4d4"; c.fill(); }); c.globalAlpha = 1;
    };
  } },

  "Coin Toss": { reach: 0, play(s) {
    const coin = (c: C, p: Pt, r: number, flip: number, turn = 0) => { const w = Math.max(0.12, Math.abs(Math.cos(flip))), d = Math.cos(flip) < 0; put(c, p, turn, 1, () => { c.beginPath(); c.ellipse(0.022 * (1 - w), 0, r * w + 0.012, r, 0, 0, 7); paint(c, "#a8640a", 0.022, "#4a2a08"); c.beginPath(); c.ellipse(0, 0, r * w, r, 0, 0, 7); c.fillStyle = "#ffc81e"; c.fill(); if (w < 0.3) return; c.beginPath(); c.ellipse(0, 0, r * w * 0.72, r * 0.72, 0, 0, 7); c.lineWidth = r * 0.12; c.strokeStyle = "#d8920a"; c.stroke(); c.save(); c.scale(w, 1); if (d) star4(c, 0, 0, r * 0.5, UP, "#fff0a0", "#c07a08"); else { c.beginPath(); c.roundRect(-r * 0.13, -r * 0.44, r * 0.26, r * 0.88, r * 0.05); c.fillStyle = "#b8740a"; c.fill(); } c.restore(); c.beginPath(); c.ellipse(-r * w * 0.42, -r * 0.42, r * 0.16 * w, r * 0.13, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.85)"; c.fill(); }); };
    return (c, now) => {
      // a row of coins on edge, and a turn that runs through them like a wave
      s.each(0.2, (u, i, k, age) => { if (u > s.head - 0.05 && !s.bye) return; const p = s.p(u, -0.5); coin(c, [p[0], p[1] - Math.max(0, 0.2 - age) * 0.8], 0.115 * k, now * 3.2 - i * 0.55 + Math.max(0, 0.5 - age) * 12); }, -0.4);
      if (s.bye) return;
      // the one in the air: it goes up from one letter and comes down on the next
      const h = Math.max(0, s.head), at = Math.floor(h + 0.02), f = h - at, moving = f > 0.03 && f < 0.98, rest = s.age(at), hop = moving ? 4 * f * (1 - f) * 0.62 : Math.max(0, Math.sin(Math.min(1, rest / 0.5) * Math.PI)) * 0.42, p = s.p(h, s.down ? -0.5 : -0.62);
      s.glow(c, "#ffb01e", p[0], p[1] - hop, 0.34, 0.5); coin(c, [p[0], p[1] - hop], 0.2, moving || rest < 0.5 ? now * 17 : 0.25 * Math.sin(now * 4), Math.sin(now * 6) * 0.1);
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#ffc81e", "#ff9a1e"], n: 6, angle: UP, spread: 1.4, speed: [0.8, 2.2], gravity: 5, size: [0.022, 0.04], life: [0.3, 0.6] }, s.p(u, -0.5)); } },

  "Dove Pair": { reach: 0.06, play(s) {
    const a = (u: number) => s.weave(u, 0.46), b = (u: number) => -s.weave(u, 0.46);
    return (c, now) => {
      // two ribbons that cross between every two letters, and a heart where they do
      const A = s.path(a, s.tail, s.head, 0.05), B = s.path(b, s.tail, s.head, 0.05); line(c, B, "#8ac4ff", 0.065, "#2a5aa0", 0.02); line(c, beside(B, 0.014), "#dff0ff", 0.016, null); line(c, A, "#ff8ab8", 0.065, "#a8305e", 0.02); line(c, beside(A, 0.014), "#ffe0ec", 0.016, null);
      s.each(1, (u, i, k, age) => put(c, s.p(u, 0), Math.sin(now * 3 + i) * 0.12, k * (1 + Math.sin(now * 5 + i) * 0.06 + Math.max(0, 0.2 - age)), () => heart(c, 0.105)), 0.5, 0.35);
      const on = leaving(s), off = E.in(s.bye), h = Math.max(-0.35, s.head); c.globalAlpha = on;
      [[b, 2.2, 0], [a, 0, 1]].forEach(([lane, wait, first]) => { const p = s.on(lane as Lane, h), f = Math.sin(now * 18 + (wait as number)); c.save(); c.translate(p[0] + off * 0.9, p[1] - f * 0.03 - off * (first ? 1.1 : 0.7)); c.rotate(s.down ? 0.6 : clamp(s.turn(lane as Lane, h) * 0.35, -0.4, 0.4)); bird(c, 0.5, f * 0.55 + 0.42, first ? DOVE : { body: "#eef4ff", wing: "#dce8fb", shade: "#9ab4dc", beak: "#f2a03a" }); c.restore(); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffffff", "#ffc0d8", "#c0dcff"], n: 4, speed: [0.3, 1.2], gravity: 1.2, size: [0.04, 0.07], life: [0.6, 1] }, s.p(u, -0.5)); } },

  "Octopus Hop": { reach: 0.1, play(s) {
    const lane = (now: number) => (u: number) => s.weave(u, 0.47) + Math.sin(u * 7 - now * 5) * 0.022;
    return (c, now) => {
      // one arm, as long as the word, that thins to its tip
      const q = lane(now), pts = s.path(q, s.tail, s.head, 0.05), grow = Math.min(1, pts.length / 14); if (pts.length > 1) { const tip = pts[0]!; taper(c, pts, "#5a2a98", 0.03 + 0.2 * grow); c.beginPath(); c.arc(tip[0], tip[1], 0.022, 0, 7); c.fillStyle = "#5a2a98"; c.fill(); taper(c, pts, "#a86af0", 0.155 * grow); taper(c, beside(pts, 0.012), "#c89aff", 0.06 * grow); }
      s.each(0.135, (u, _i, k) => { const w = clamp((u - s.tail) / Math.max(1.4, s.head - s.tail)), p = s.on(q, u), a = s.turn(q, u) + Math.PI / 2, o = 0.05 * w; c.beginPath(); c.arc(p[0] + Math.cos(a) * o, p[1] + Math.sin(a) * o, (0.014 + 0.022 * w) * k, 0, 7); c.fillStyle = "#ffd8f0"; c.fill(); c.lineWidth = 0.009; c.strokeStyle = "#8a4ad0"; c.stroke(); }, -0.4);
      const h = Math.max(0, s.head), f = h % 1, hop = f > 0.02 && f < 0.98 ? Math.sin(f * Math.PI) * 0.4 : 0, land = Math.exp(-((s.age(Math.max(0, Math.floor(h))) / 0.09) ** 2)) * (hop ? 0 : 1), p = s.on(q, h), up = E.in(s.bye) * 0.6; if (hop + up > 0.04) line(c, [p, [p[0], p[1] - hop - up]], "#a86af0", 0.13, "#5a2a98", 0.022);
      c.globalAlpha = leaving(s); c.save(); c.translate(p[0], p[1] - hop - up - 0.02); c.rotate(Math.sin(now * 5) * 0.08); c.scale(1 + land * 0.25, 1 - land * 0.25 + hop * 0.2); octo(c, 0.235, "#a86af0", "#5a2a98", (now + 1) % 2.2 < 0.12); c.restore(); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "drop", colors: ["#4ab4f0", "#8ad4ff"], n: 6, angle: UP, spread: 1.2, speed: [1, 2.4], gravity: 8, size: [0.03, 0.055], life: [0.3, 0.5] }, s.on(q => s.weave(q, 0.47), u)); } },

  // ---- legendary ----
  "Rainbow": { play(s) {
    const tones = ["#f0384a", "#ff8a1e", "#ffd21e", "#3ac05a", "#2a9af0", "#5a5ae8", "#b04ae0"], lane = (u: number) => s.weave(u, 0.49);
    return (c, now) => {
      const pts = s.path(lane, s.tail, s.head, 0.05); if (pts.length < 2) return;
      line(c, pts, "#ffffff", 0.26, INK, 0.02); c.lineCap = "butt"; tones.forEach((tone, i) => line(c, beside(pts, (i - 3) * 0.035), tone, 0.038, null)); c.lineCap = "round";
      // light that runs along it
      const run = (now * 2.6) % (s.head + 2) - 0.7; c.globalAlpha = 0.6; line(c, s.path(lane, run, run + 0.3, 0.05), "#ffffff", 0.09, null); c.globalAlpha = 1;
      s.each(0.34, (u, i, k) => { const p = s.on(lane, u), tw = Math.max(0, Math.sin(now * 5 + i * 1.9)); star4(c, p[0] + (s.r(i, 1) - 0.5) * 0.28, p[1] + (s.r(i, 2) - 0.5) * 0.28, 0.075 * tw * k, 0, "#ffffff", "#c89a2a"); });
      // a cloud at each end
      const puffs = (p: Pt, z: number): [number, number, number][] => [[-0.2, 0.04, 0.1], [-0.08, -0.05, 0.14], [0.09, -0.07, 0.15], [0.22, 0.03, 0.105], [0, 0.06, 0.12]].map(([x, y, r], i) => [p[0] + x! * z, p[1] + y! * z + Math.sin(now * 3 + i) * 0.008, r! * z]);
      const z = Math.min(1, s.t * 6) * (1 - E.in(s.bye) * 0.9); bank(c, [...puffs(pts[0]!, 0.85 * z), ...puffs(pts[pts.length - 1]!, 1.2 * z)], "#a8c0e8", "#e4eefb", "#ffffff", "#5a7ab0", 0.022);
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#f0384a", "#ffd21e", "#3ac05a", "#2a9af0", "#b04ae0"], n: 9, speed: [0.9, 2.6], gravity: 3, size: [0.035, 0.065], life: [0.45, 0.8] }, s.on(q => s.weave(q, 0.49), u)); } },

  "Winners": { needs: ["trophy"], play(s) {
    const lane = (u: number) => -0.52 + Math.abs(Math.cos(u * Math.PI)) * -0.04, tones = [["#ffd23f", "#c8860a"], ["#e4e8f2", "#8a94ac"], ["#f0a060", "#a0522a"]] as const;
    return (c, now) => {
      // a wreath of gold leaves all along, with a medal hung on every letter
      line(c, s.path(lane), "#c8860a", 0.04, "#5a3408", 0.018);
      s.each(0.1, (u, i, k) => { const p = s.on(lane, u), d = i % 2 ? 1 : -1, lit = Math.max(0, Math.sin(now * 5 - u * 3.4)) ** 6; leaf(c, p[0], p[1], 0.2 * k, s.turn(lane, u) + d * (0.62 + Math.sin(now * 3 + i) * 0.05), lit > 0.4 ? "#fff2a0" : i % 3 ? "#ffc81e" : "#ffda5a", "#d8920a", 0.34, 0.017); });
      s.stops((u, i, k, age) => { const p = s.on(lane, u), [color, shade] = tones[i % 3]!, a = Math.sin(now * 3.6 + i) * 0.14 + Math.exp(-age * 5) * Math.sin(age * 22) * 0.6; if (u > s.head - 0.1 && !s.bye) return; put(c, p, a, k, () => { c.beginPath(); c.moveTo(-0.07, -0.08); c.lineTo(0.07, -0.08); c.lineTo(0.04, 0.07); c.lineTo(-0.04, 0.07); c.closePath(); paint(c, i % 2 ? "#e0384a" : "#2a7ae0", 0.018); c.fillStyle = "#fff"; c.fillRect(-0.014, -0.08, 0.028, 0.15); ball(c, 0, 0.12, 0.092, color, shade, 0.022); star4(c, 0, 0.12, 0.062, UP, "#fffbe0", shade); }); });
      const p = front(s, s.down ? -0.6 : -0.84), on = leaving(s), b = Math.sin(now * 6) * 0.03;
      c.save(); c.translate(p[0], p[1] + b); c.globalAlpha = 0.9 * on; c.rotate(now * 0.9); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.moveTo(Math.cos(a - 0.05) * 0.22, Math.sin(a - 0.05) * 0.22); c.lineTo(Math.cos(a - 0.12) * 0.46, Math.sin(a - 0.12) * 0.46); c.lineTo(Math.cos(a + 0.12) * 0.46, Math.sin(a + 0.12) * 0.46); c.lineTo(Math.cos(a + 0.05) * 0.22, Math.sin(a + 0.05) * 0.22); } c.fillStyle = "#ffc22e"; c.fill(); c.restore();
      s.pic(c, "trophy", p[0], p[1] + b, 0.7 * E.back(clamp(s.t / 0.25)), Math.sin(now * 5) * 0.07, on);
    };
  }, at(s, u) { s.bits({ shape: "rect", colors: ["#ffc81e", "#e0384a", "#2a7ae0", "#5ac85a"], n: 12, angle: UP, spread: 1.1, speed: [1.4, 3.6], gravity: 6, size: [0.035, 0.065], life: [0.55, 0.95] }, s.p(u, -0.7)); } },

  "Comet Tail": { play(s) {
    return (c, now) => {
      // one tail, streaming back from the comet over every letter so far
      const lane = (o: number, amp: number) => (u: number) => -0.54 + o + Math.sin(u * 4.2 - now * 7 + o * 30) * amp * clamp(s.head - u, 0.2, 1.4), full = clamp((s.head - s.tail) / 2, 0.35, 1), draw = (o: number, amp: number, color: string, w: number) => taper(c, s.path(lane(o, amp), s.tail, s.head, 0.06), color, w * full);
      draw(0, 0.022, "#1a2a88", 0.44); draw(-0.05, 0.034, "#2f5ad8", 0.27); draw(0.06, 0.034, "#3a7af0", 0.24); draw(0, 0.03, "#6ac0ff", 0.2); draw(-0.09, 0.05, "#a8e4ff", 0.05); draw(0.1, 0.05, "#a8e4ff", 0.045); draw(0, 0.026, "#e4f8ff", 0.09);
      // ice that breaks off and is left behind
      s.each(0.16 / s.few, (u, i, k, age) => { const q = (age * 0.8 + s.r(i, 1)) % 1, p = s.p(u - q * 0.24, -0.54 + (s.r(i, 2) - 0.5) * (0.3 + q * 0.3)); star4(c, p[0], p[1], (0.03 + s.r(i, 3) * 0.05) * k * Math.sin(q * Math.PI), now + i, "#ffffff", "#3a7af0"); });
      const h = s.p(Math.max(-0.3, s.head), -0.54), off = s.p(E.in(s.bye) * 2.4, 0), p: Pt = [h[0] + off[0], h[1] + off[1]], on = leaving(s), beat = 1 + Math.sin(now * 22) * 0.05;
      s.glow(c, "#2a6af0", p[0], p[1], 0.62 * beat, 0.7 * on); c.globalAlpha = on;
      put(c, p, s.way, beat, () => { c.beginPath(); c.moveTo(-0.44, 0); c.quadraticCurveTo(-0.12, -0.27, 0.06, -0.225); c.quadraticCurveTo(0.27, -0.16, 0.27, 0); c.quadraticCurveTo(0.27, 0.16, 0.06, 0.225); c.quadraticCurveTo(-0.12, 0.27, -0.44, 0); paint(c, "#5ab4ff", 0.026, "#1a2a88"); ball(c, 0.05, 0, 0.165, "#e8f8ff", "#8accf8", 0); c.fillStyle = "#6ab4e8"; for (const [x, y, r] of [[0.1, 0.05, 0.035], [0.0, -0.07, 0.024], [0.0, 0.07, 0.02], [0.13, -0.05, 0.018]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#6ac0ff", "#ffffff", "#3a7af0"], n: 12, speed: [0.8, 2.8], gravity: 1.6, size: [0.025, 0.05], life: [0.5, 0.95] }, s.p(u, -0.54)); } },

  "Phoenix Feathers": { play(s) {
    return (c, now) => {
      // its three tail plumes, as long as the word, with an eye in each feather
      const mid = (u: number) => s.weave(u, 0.47) + Math.sin(u * 5 - now * 5) * 0.012, high = (u: number) => -0.52 + Math.sin(u * 3.1 - now * 4) * 0.05, full = clamp((s.head - s.tail) / 1.6, 0.3, 1);
      [[high, "#f0400e", "#8a1408", "#ffb81a"], [mid, "#ff7a1a", "#a82408", "#ffe05a"]].forEach(([lane, color, ink, core], n) => {
        const l = lane as Lane, pts = s.path(l, s.tail, s.head, 0.05); taper(c, pts, ink as string, 0.24 * full); taper(c, pts, color as string, 0.19 * full);
        // barbs that lick like fire
        c.beginPath(); s.each(0.085, (u, i, k) => { const w = clamp((u - s.tail) / Math.max(1.2, s.head - s.tail)) ** 0.6, a = s.turn(l, u), p = s.on(l, u), L = (0.1 + 0.05 * Math.sin(now * 12 + i * 1.7)) * w * k; for (const d of [-1, 1]) { const q = a + Math.PI - d * 0.75; c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(q) * L * 1.35, p[1] + Math.sin(q) * L * 1.35); } }, -0.45 + n * 0.04); c.lineWidth = 0.03; c.strokeStyle = n ? "#ffa82a" : "#ff6a1a"; c.stroke();
        taper(c, pts, core as string, 0.06 * full);
      });
      s.stops((u, _i, k) => { const p = s.on(mid, u), a = s.turn(mid, u); if (u > s.head - 0.2 && !s.bye) return; s.glow(c, "#ff7a1a", p[0], p[1], 0.3 * k, 0.55); put(c, p, a, k, () => { for (const [r, tone] of [[0.15, "#a82408"], [0.125, "#ffb81a"], [0.085, "#2a9ab8"], [0.045, "#1a2a68"]] as const) { c.beginPath(); c.moveTo(r * 1.15, 0); c.quadraticCurveTo(r * 0.3, -r * 1.05, -r * 0.75, -r * 0.5); c.quadraticCurveTo(-r * 1.05, 0, -r * 0.75, r * 0.5); c.quadraticCurveTo(r * 0.3, r * 1.05, r * 1.15, 0); c.fillStyle = tone; c.fill(); } c.beginPath(); c.arc(-0.02, -0.03, 0.017, 0, 7); c.fillStyle = "#fff"; c.fill(); }); });
      s.each(0.26 / s.few, (u, i, k) => { const q = (now * (0.6 + s.r(i, 3) * 0.4) + s.r(i, 4)) % 1, p = s.on(i % 2 ? mid : high, u); c.globalAlpha = Math.sin(q * Math.PI) * k; c.beginPath(); c.arc(p[0] + Math.sin(q * 5 + i) * 0.08, p[1] - q * 0.45, 0.026 * (1 - q * 0.4), 0, 7); c.fillStyle = i % 3 ? "#ff8a1a" : "#ffd84a"; c.fill(); }); c.globalAlpha = 1;
      const flap = Math.sin(now * 14), off = E.in(s.bye), p = front(s, s.down ? -0.35 : -0.72); s.glow(c, "#ff6a12", p[0], p[1], 0.75, 0.55 * leaving(s)); c.globalAlpha = leaving(s); c.save(); c.translate(p[0] + off * 1.1, p[1] - flap * 0.045 - off * 0.9); c.rotate(s.down ? 0.6 : -0.12); bird(c, 0.86, flap * 0.55 + 0.45, PHOENIX); c.restore(); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "flame", colors: ["#ff5a12", "#ffb81a"], n: 9, angle: UP, spread: 1.3, speed: [0.7, 2.2], gravity: -1, size: [0.045, 0.08], life: [0.4, 0.75] }, s.p(u, -0.5)); } },

  "Prism Rings": { play(s) {
    const tones = ["#f0388a", "#ff7a2a", "#ffc81e", "#3ac06a", "#22b8e0", "#4a6af0", "#a04ae8"], R = 0.565, n = 14;
    return (c, now) => {
      // a ring of colour round every letter, each linked through the next
      const list: { x: number; y: number; r: number; i: number }[] = []; s.stops((u, i, k) => { const p = s.p(u, 0); list.push({ x: p[0], y: p[1], r: R * (0.55 + 0.45 * k), i }); if (k < 0.3) list.pop(); }, 0.4);
      const arcs = (q: { x: number; y: number; r: number; i: number }, from: number, to: number) => { c.lineCap = "butt"; c.beginPath(); c.arc(q.x, q.y, q.r, from, to); c.lineWidth = 0.115; c.strokeStyle = INK; c.stroke(); const step = TAU / n, turn = now * 1.3 * (q.i % 2 ? -1 : 1); for (let j = Math.floor((from - turn) / step); j * step + turn < to; j++) { const a = Math.max(from, j * step + turn), b = Math.min(to, (j + 1) * step + turn + 0.02); if (b <= a) continue; c.beginPath(); c.arc(q.x, q.y, q.r, a, b); c.lineWidth = 0.078; c.strokeStyle = tones[((j % 7) + 7) % 7]!; c.stroke(); } c.beginPath(); c.arc(q.x, q.y, q.r + 0.018, from, to); c.lineWidth = 0.014; c.strokeStyle = "rgba(255,255,255,.75)"; c.stroke(); c.lineCap = "round"; };
      for (const q of list) arcs(q, 0, TAU);
      list.forEach((q, i) => { if (list[i + 1] && list[i + 1]!.r > R * 0.9) { const m = s.way + 0.485; arcs(q, m - 0.27, m + 0.27); } });
      // the crystal at the end of the chain, and the light it splits
      const p = s.p(Math.max(0, s.head), -0.6), on = leaving(s), a = now * 1.4; c.globalAlpha = on; for (let i = 0; i < 6; i++) { const an = s.way + (i - 2.5) * 0.17 + Math.sin(now * 2.5) * 0.05, L = 0.36 + Math.sin(now * 5 + i) * 0.03; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(an - 0.08) * L, p[1] + Math.sin(an - 0.08) * L); c.lineTo(p[0] + Math.cos(an + 0.08) * L, p[1] + Math.sin(an + 0.08) * L); c.fillStyle = tones[i]!; c.fill(); }
      put(c, p, Math.sin(now * 3) * 0.14, E.back(clamp(s.t / 0.25)), () => { const w = 0.115, t = Math.sin(a) * 0.05; c.beginPath(); c.moveTo(0, -0.24); c.lineTo(w, -0.08); c.lineTo(w, 0.09); c.lineTo(0, 0.24); c.lineTo(-w, 0.09); c.lineTo(-w, -0.08); c.closePath(); paint(c, "#c8ecff", 0.024); c.beginPath(); c.moveTo(0, -0.24); c.lineTo(t, -0.05); c.lineTo(-w, -0.08); c.closePath(); c.fillStyle = "#ffffff"; c.fill(); c.beginPath(); c.moveTo(t, -0.05); c.lineTo(w, -0.08); c.lineTo(w, 0.09); c.lineTo(t, 0.11); c.closePath(); c.fillStyle = "#8ac8f4"; c.fill(); c.beginPath(); c.moveTo(t, 0.11); c.lineTo(w, 0.09); c.lineTo(0, 0.24); c.closePath(); c.fillStyle = "#6a9ae8"; c.fill(); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#f0388a", "#ffc81e", "#3ac06a", "#22b8e0", "#a04ae8"], n: 11, speed: [1, 3], gravity: 2, size: [0.025, 0.05], life: [0.45, 0.8] }, s.p(u, -0.56)); } },

  "Fairy Wand": { play(s) {
    const wave = (u: number, now: number, n: number) => u * 5.2 - now * 3.4 + n * Math.PI;
    return (c, now) => {
      // two strands of dust that turn round each other, with stars between them
      const strand = (n: number) => (u: number) => -0.52 + Math.sin(wave(u, now, n)) * 0.17;
      for (const n of [0, 1]) { c.globalAlpha = 0.9; line(c, s.path(strand(n), s.tail, s.head, 0.06), n ? "#ffc0ec" : "#d8b4ff", 0.03, n ? "#d84aa8" : "#8a4ad8", 0.016); } c.globalAlpha = 1;
      c.beginPath(); s.each(0.16, u => { const a = s.on(strand(0), u), b = s.on(strand(1), u); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); c.globalAlpha = 0.5; c.lineWidth = 0.014; c.strokeStyle = "#ffb0e0"; c.stroke(); c.globalAlpha = 1;
      const dust: [number, number, number, string][] = [];
      s.each(0.08, (u, i, k) => { for (const n of [0, 1]) { const z = Math.cos(wave(u, now, n)), p = s.on(strand(n), u), r = (0.024 + 0.014 * z) * k * (0.75 + 0.25 * Math.sin(now * 9 + i * 2)); dust.push([p[0], p[1], r, [["#ff7ac8", "#ffc81e", "#ff5ab0"], ["#a86af8", "#3ac8e8", "#c89aff"]][n]![i % 3]!]); } });
      dots(c, dust);
      s.each(0.5, (u, i, k) => { const p = s.p(u, -0.52 + Math.sin(now * 2 + i) * 0.03); star4(c, p[0], p[1], 0.125 * k * (0.82 + 0.18 * Math.sin(now * 7 + i * 2)), now * 0.9 + i, "#ffe88a", "#b0700a"); }, 0);
      // falling dust
      s.each(0.2 / s.few, (u, i, k) => { const q = (now * 0.75 + s.r(i, 1)) % 1, p = s.p(u, 0); c.globalAlpha = Math.sin(q * Math.PI); const y = (s.down ? p[1] : -0.42) + q * 0.3, x = (s.down ? p[0] + 0.45 : p[0]) + Math.sin(q * 6 + i) * 0.04; star4(c, x, y, 0.035 * k, now * 2, "#fff0b0", "#e08ac0"); }); c.globalAlpha = 1;
      const p = front(s, -0.52), tap = Math.exp(-(((s.age(Math.max(0, Math.floor(s.head)))) / 0.12) ** 2)); s.glow(c, "#ffa01e", p[0], p[1], 0.45, 0.6 * leaving(s)); c.globalAlpha = leaving(s);
      put(c, p, -0.62 + tap * 0.35 + Math.sin(now * 6) * 0.09, 1, () => { line(c, [[0, 0.05], [0, 0.56]], "#ffffff", 0.06, "#7a3a98", 0.022); for (const y of [0.24, 0.4]) line(c, [[0, y], [0, y + 0.06]], "#ff7ac8", 0.06, null); c.beginPath(); for (let i = 0; i < 10; i++) { const a = UP + i * TAU / 10, r = i % 2 ? 0.1 : 0.235; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); paint(c, "#ffd23f", 0.03, "#8a5a0a"); c.beginPath(); c.arc(-0.05, -0.05, 0.04, 0, 7); c.fillStyle = "#fff8d0"; c.fill(); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#ff7ac8", "#ffc81e", "#a86af8", "#3ac8e8"], n: 11, speed: [0.8, 2.4], gravity: 2.2, size: [0.035, 0.065], life: [0.5, 0.9] }, s.p(u, -0.52)); } },

  "Galaxy Dust": { needs: ["galaxy"], play(s) {
    return (c, now) => {
      // a river of night, edged with coloured cloud, with stars going down it
      const lane = (o: number, a: number, f: number) => (u: number) => -0.53 + o + Math.sin(u * f + now * 1.1 + o * 40) * a, base = s.path(lane(0, 0.03, 2.3), s.tail, s.head, 0.06);
      line(c, base, "#5a3ac8", 0.4, null); line(c, base, "#1c0f4a", 0.34, null);
      c.globalAlpha = 0.75; line(c, s.path(lane(-0.07, 0.045, 3.6)), "#8a4af0", 0.1, null); line(c, s.path(lane(0.07, 0.045, 3.1)), "#2a7af0", 0.085, null); c.globalAlpha = 0.8; line(c, s.path(lane(0.01, 0.055, 4.4)), "#ff7ac8", 0.05, null); line(c, s.path(lane(0, 0.04, 2.9)), "#e8d8ff", 0.022, null); c.globalAlpha = 1;
      const stars: [number, number, number, string][] = [];
      s.each(0.062 / s.few, (u, i, k) => { const p = s.p(u, -0.53 + (s.r(i, 1) - 0.5) * 0.31), tw = 0.55 + 0.45 * Math.sin(now * (4 + s.r(i, 2) * 6) + i); stars.push([p[0], p[1], (0.008 + s.r(i, 3) * 0.014) * k * tw, i % 4 ? "#ffffff" : i % 8 ? "#ffe08a" : "#8ae0ff"]); });
      dots(c, stars);
      s.each(0.34, (u, i, k) => { const p = s.p(u, -0.53 + (s.r(i, 5) - 0.5) * 0.3); star4(c, p[0], p[1], 0.085 * k * (0.6 + 0.4 * Math.sin(now * 6 + i * 2)), 0, "#fff8dc", "#6a4ad8"); });
      const p = front(s, s.down ? -0.53 : -0.62), on = leaving(s), z = E.back(clamp(s.t / 0.35)) * (1 + E.in(s.bye) * 0.4); s.glow(c, "#2a1470", p[0], p[1], 0.62 * z, 0.95 * on); s.glow(c, "#3a1a8a", p[0], p[1], 0.48 * z, 0.9 * on); c.save(); c.translate(p[0], p[1]); c.scale(1, 0.78); c.rotate(now * 2.4); s.pic(c, "galaxy", 0, 0, 1.0 * z, 0, on); c.restore();
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + now * 1.8, r = 0.42 * z; c.globalAlpha = on; star4(c, p[0] + Math.cos(a) * r * 1.1, p[1] + Math.sin(a) * r * 0.8, 0.07, 0, "#fff4c8", "#4a2aa8"); } c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "circle", colors: ["#8a6af0", "#4ab0f8", "#ff7ac8", "#ffc81e"], n: 12, speed: [0.7, 2.4], gravity: 1, size: [0.02, 0.045], life: [0.55, 1] }, s.p(u, -0.53)); } },

  "Pocket Launch": { needs: ["rocket"], play(s) {
    return (c, now) => {
      // one column of smoke behind it, that swells and rolls as it's left
      const balls: [number, number, number][] = [], hot: [number, number, number][] = [];
      s.each(0.115, (u, i, k, age) => { const g = E.out(clamp(age / 1.1)), d = i % 2 ? 1 : -1, p = s.p(u - 0.03, -0.54 + d * (0.03 + g * 0.05) + Math.sin(now * 2.2 + i) * 0.012), r = (0.062 + g * (0.075 + s.r(i) * 0.05)) * k; if (u > s.head - 0.12 && !s.bye) return; balls.push([p[0], p[1], r]); if (age < 0.4 && !s.bye) hot.push([p[0], p[1], r * (1 - age * 1.7)]); });
      bank(c, balls, "#98a2bc", "#dfe4f0", "#ffffff", "#4a5470", 0.024);
      if (hot.length) { c.fillStyle = "#ffb43a"; c.beginPath(); for (const [x, y, r] of hot) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.fillStyle = "#ffe88a"; c.beginPath(); for (const [x, y, r] of hot) { c.moveTo(x + r * 0.5, y); c.arc(x, y, r * 0.5, 0, 7); } c.fill(); }
      // sparks that drop out of the smoke
      s.each(0.24 / s.few, (u, i, k, age) => { const q = (now * 1.3 + s.r(i, 2)) % 1; if (age > 0.9) return; const p = s.p(u, -0.46); c.globalAlpha = 1 - q; c.beginPath(); c.arc(p[0] + (s.r(i, 3) - 0.5) * 0.12, p[1] + q * 0.3, 0.02 * k, 0, 7); c.fillStyle = "#ff9a1e"; c.fill(); }); c.globalAlpha = 1;
      const away = E.in(s.bye) * 3.4, q = s.p(Math.max(-0.2, s.head) + 0.06, -0.54), w = s.p(away, -away * 0.3), shake = Math.sin(now * 80) * 0.01, p: Pt = [q[0] + w[0], q[1] + w[1] + shake], a = s.way - (s.bye ? 0.29 : 0), burn = 0.85 + 0.15 * Math.sin(now * 60);
      s.glow(c, "#ff8a1a", p[0] - Math.cos(a) * 0.3, p[1] - Math.sin(a) * 0.3, 0.5, 0.65); put(c, p, a - Math.PI / 2, 1, () => { flame(c, 0, -0.2, 0.3, (0.5 + away * 0.1) * burn, Math.sin(now * 37) * 0.6); }); s.pic(c, "rocket", p[0], p[1], 0.78 * E.back(clamp(s.t / 0.2)), a + Math.PI / 2, leaving(s) * (s.bye ? 1.6 : 1));
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffd05a", "#ff4a1a"], n: 11, speed: [1.2, 3.6], gravity: 7, size: [0.024, 0.042], life: [0.35, 0.65] }, s.p(u - 0.25, -0.5)); } },

  "Moonlet": { needs: ["moon"], play(s) {
    // over one letter and under the next, with a second line of stars that mirrors it
    const spot = (i: number, other: boolean): Pt => { const u = i / 2, side = Math.floor(i / 2) % 2 ? 1 : -1, v = i % 2 ? (s.r(i, 1) - 0.5) * 0.16 : side * (0.46 + s.r(i, 2) * 0.06); return s.p(u + (i % 2 ? 0 : (s.r(i, 3) - 0.5) * 0.14), other ? -v : v); };
    return (c, now) => {
      const last = Math.min(Math.floor(s.head * 2 + 0.001), s.last * 2 + 1);
      for (const other of [true, false]) {
        const pts: { p: Pt; i: number; k: number }[] = []; for (let i = -1; i <= last; i++) { const u = i / 2, g = s.gone(u); if (g >= 1) continue; pts.push({ p: spot(i, other), i, k: E.back(clamp(s.age(Math.max(-0.5, u)) / 0.3)) * (1 - g) }); }
        const line2: Pt[] = pts.map(x => x.p); if (!s.bye && !other) line2.push(s.on(q => s.weave(q, 0.47), s.head)); if (line2.length > 1) line(c, line2, other ? "#8a9af8" : "#c4ccff", other ? 0.018 : 0.03, "#2c2c80", other ? 0.012 : 0.02);
        // light that hops from star to star
        const run = (now * 2.4) % (pts.length + 2); pts.forEach(({ p, i, k }, n) => { const lit = Math.exp(-((run - n) ** 2) * 3), r = (other ? 0.06 : i % 2 ? 0.085 : 0.135) * k * (1 + lit * 0.45); if (!other) s.glow(c, "#6a7af0", p[0], p[1], r * 2.1, 0.35 + lit * 0.5); star4(c, p[0], p[1], r, Math.sin(now + i) * 0.2, lit > 0.4 ? "#ffffff" : "#ffeaa0", "#4a4ab0"); });
      }
      const p = front(s, s.weave(Math.max(0, s.head), 0.5)), on = leaving(s), z = E.back(clamp(s.t / 0.25)); s.glow(c, "#5a6af0", p[0], p[1], 0.58 * z, 0.75 * on); s.pic(c, "moon", p[0], p[1], 0.58 * z, Math.sin(now * 2) * 0.16, on);
      const a = now * 3.6, o: Pt = [p[0] + Math.cos(a) * 0.4, p[1] + Math.sin(a) * 0.2]; c.globalAlpha = on; star4(c, o[0], o[1], 0.07 * z, now * 3, "#ffffff", "#4a4ab0"); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#7a8af0", "#ffd86a", "#b4bcff"], n: 11, speed: [0.6, 2], gravity: 0.8, size: [0.028, 0.055], life: [0.55, 1] }, s.on(q => s.weave(q, 0.47), u)); } }
};
