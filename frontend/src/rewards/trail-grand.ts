import type { C, Lane, Pt, SceneOf, Strand } from "./trail-stage";
import { ball, bank, beside, bird, clamp, curve, die, dots, DOVE, E, flame, flower, gift, heart, INK, jag, leaf, lerp, line, paint, PHOENIX, put, skull, star4, stripes, taper, TAU } from "./trail-art";
import { aged, cells, fromGap, hill, route, sway } from "./trail-routes";

const UP = -Math.PI / 2;
/** where something that travels stands: at the head, and up and away when the trail goes */
const front = (s: Strand, v = -0.62): Pt => { const p = s.p(Math.max(0, s.head), v); return [p[0], p[1] - E.in(s.bye) * 0.5]; };
const leaving = (s: Strand) => Math.min(1, s.t * 9, (1 - s.bye) * 3);
/** every gap beside a letter, the one before the first included */
const gaps = (s: Strand, draw: (u: number, i: number, size: number, age: number) => void, grows = 0.34, first = -0.5) => s.each(1, draw, first, grows);

const CUP = route([[-0.5, -0.34], [-0.46, 0], [-0.36, 0.38], [0, 0.6], [0.36, 0.38], [0.46, 0]]);
const BOX = route([[-0.43, 0.46], [-0.43, -0.48], [0.43, -0.48], [0.43, 0.46], [-0.43, 0.46]], { sharp: true, open: true });
const ROLL = route([[-0.2, -0.53], [0.15, -0.54], [0.5, -0.6], [0.7, -0.78], [0.62, -1.02], [0.42, -1.04], [0.31, -0.84], [0.44, -0.62]]);
const LOBES = route([[-0.5, -0.14], [-0.42, -0.42], [-0.22, -0.57], [0, -0.44], [0.22, -0.57], [0.42, -0.42]]), POINT = route([[-0.5, -0.14], [-0.43, 0.14], [-0.24, 0.42], [0, 0.64], [0.24, 0.42], [0.43, 0.14]]);
const WRAP = route([[-0.52, 0.6], [-0.1, 0.52], [0.33, 0.42], [0.47, 0], [0.34, -0.43], [0, -0.54], [-0.34, -0.43], [-0.47, 0], [-0.38, 0.42], [-0.05, 0.64], [0.28, 0.66]]);
const ARCH = route([[-0.385, 0.52], [-0.395, 0.1], [-0.35, -0.3], [-0.2, -0.52], [0, -0.58], [0.2, -0.52], [0.35, -0.3], [0.395, 0.1], [0.385, 0.52]], { open: true });
const ORBIT = route([[-0.5, -0.58], [0, -0.63], [0.6, -0.68], [1.1, -0.66], [1.42, -0.4], [1.49, 0.02], [1.34, 0.43], [1, 0.57], [0.66, 0.43], [0.51, 0.02], [0.64, -0.36], [1, -0.52], [1.5, -0.55], [2, -0.57]], { every: 3 });
const PLUME = route([[-0.4, 0.54], [0, 0.57], [0.32, 0.5], [0.45, 0.22], [0.47, -0.2], [0.49, -0.6], [0.55, -0.9], [0.66, -1.08]], { open: true });
const EIGHT = route([[0, -0.56], [0.27, -0.52], [0.39, -0.24], [0.52, 0.02], [0.65, 0.24], [0.5, 0.45], [0.35, 0.24], [0.48, 0.02], [0.61, -0.24], [0.73, -0.52]]);
const SWIRL = route([[-0.38, -0.57], [0, -0.61], [0.36, -0.57], [0.63, -0.38], [0.68, -0.06], [0.51, 0.13], [0.34, 0], [0.35, -0.2], [0.49, -0.28], [0.58, -0.16], [0.51, -0.07]], { open: true });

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
    const lane = (u: number) => -0.53 - hill(u, 0.2) * 0.24 + Math.sin(u * 5) * 0.02; let jump: Pt[] = [], leapt = -1;
    return (c, now) => {
      // the light inside, that jumps from cloud to cloud
      const beat = s.calm ? 1.1 : 0.62, k = (now % beat) / beat, n = Math.floor(now / beat), here = -0.3 + s.r(n, 4) * Math.max(0.4, s.head - s.tail - 0.4) + Math.max(0, s.tail), lit = k < 0.3 ? (s.calm ? Math.sin(k / 0.3 * Math.PI) * 0.4 : k < 0.12 || k > 0.18 ? 1 : 0.35) : 0;
      // rain from the whole of it
      c.beginPath(); s.each(0.13, (u, i, size) => { const q = (now * 2.6 + s.r(i, 2)) % 1, p = s.on(lane, u); if (size < 0.8) return; const y = p[1] + 0.12 + q * 0.34; c.moveTo(p[0] + 0.05 - q * 0.05, y); c.lineTo(p[0] + 0.035 - q * 0.05, y + 0.075); }); c.strokeStyle = "#4a9af0"; c.lineWidth = 0.022; c.stroke();
      // a bolt stands in every gap, dim until its turn comes, and earths along the foot of the word
      const f = Math.floor(now / (s.calm ? 0.5 : 0.09)); gaps(s, (u, i, size, age) => { const q = (now * 0.75 + s.r(i, 6)) % 1, hot = age < 0.3 || q < 0.2, on = (s.calm ? 0.55 + 0.2 * Math.sin(now * 2 + i) : hot ? 1 : 0.42) * Math.min(1, size), b: Pt[] = Array.from({ length: 7 }, (_, j) => s.p(u + (j % 2 ? 0.085 : -0.085) + (s.r(i * 9 + j + (hot ? f * 7 : 0), 8) - 0.5) * 0.1, -0.62 + j * 0.19)), e = b[6]!;
        c.globalAlpha = on; line(c, [b[3]!, s.p(u + 0.17, 0.16), s.p(u + 0.14, 0.34)], "#ffe86a", 0.026, "#4a5af0", 0.018); line(c, b, "#fff6b0", 0.055, "#4a5af0", 0.03); c.globalAlpha = 1; s.glow(c, "#6a7aff", e[0], e[1], 0.26, on * 0.8); });
      const earth: Pt[] = []; for (let u = s.tail, n = 0; u <= s.head; u += 0.1, n++) earth.push(s.p(u, 0.53 + (s.r(n + f * 5, 9) - 0.5) * 0.07)); if (earth.length > 1) { c.globalAlpha = 0.8; line(c, earth, "#ffe86a", 0.022, "#4a5af0", 0.018); c.globalAlpha = 1; }
      const balls: [number, number, number][] = [];
      s.each(0.115, (u, i, size) => { const p = s.on(lane, u); balls.push([p[0], p[1] + (i % 2 ? 0.035 : -0.045) + Math.sin(now * 2 + i) * 0.012, (0.115 + s.r(i) * 0.045 + (i % 3 === 1 ? 0.035 : 0)) * size]); }, -0.45);
      bank(c, balls, "#3a4264", "#5c6890", "#8e9ac0");
      if (lit > 0) { for (const o of [-0.35, 0, 0.35]) { const p = s.on(lane, here + o); if (here + o > s.tail && here + o < s.head) s.glow(c, "#a8b4ff", p[0], p[1], 0.32, lit * 0.75); }
        if (leapt !== n) { leapt = n; const a = s.on(lane, here - 0.4), b = s.on(lane, Math.min(s.head, here + 0.75)); jump = jag(a, b, 7, 0.09); } c.globalAlpha = lit; line(c, jump, "#ffe86a", 0.035, "#4a5af0", 0.022); c.globalAlpha = 1; }
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ffc81e", "#5a6aff"], n: 6, angle: UP, spread: 1.3, speed: [1, 2.8], gravity: 10, size: [0.022, 0.04], life: [0.25, 0.5] }, s.p(u + 0.5, 0.48)); } },

  "Dice Toss": { reach: 0, play(s) {
    const top = -0.6, face = (i: number) => 1 + Math.floor(s.r(i, 3) * 6);
    return (c, now) => {
      // the pips it leaves where it bounced, and every throw so far
      s.each(0.125, (u, i, k) => { const f = u - Math.floor(u), v = -0.5 - 2.1 * f * (1 - f), p = s.p(u, v); c.beginPath(); c.arc(p[0], p[1], 0.028 * k, 0, 7); paint(c, i % 2 ? "#e0303a" : "#ffffff", 0.016); }, 0.125);
      const h = Math.max(0, s.head), at = Math.floor(h + 0.02), f = h - at;
      s.stops((u, i, k) => { if (i >= at && !s.bye) return; const p = s.p(u, -0.5); c.save(); c.translate(p[0], p[1]); c.rotate((s.r(i, 5) - 0.5) * 0.35); const q = Math.min(1, k); die(c, 0.3 * q, face(i)); c.restore(); });
      if (s.bye) return;
      const p = s.p(h, 0), hop = 4 * f * (1 - f) * 0.5, moving = f > 0.03 && f < 0.98, land = moving ? 0 : Math.exp(-((s.age(at) / 0.07) ** 2)), big = lerp(0.3, 0.5, moving ? 1 : Math.exp(-((s.age(at) / 0.25) ** 2)));
      c.save(); c.translate(s.down ? p[0] + 0.5 : p[0], (s.down ? p[1] : top + 0.1) - hop); c.rotate(moving ? f * Math.PI : (s.r(at, 5) - 0.5) * 0.35); die(c, big, moving ? 1 + Math.floor(now * 14) % 6 : face(at), 1 + land * 0.16, 1 - land * 0.2); c.restore();
    };
  }, at(s, u) { const p = s.p(u, -0.44); s.bits({ shape: "circle", colors: ["#d8d0e0", "#a89ab8"], n: 5, angle: UP, spread: 1.4, speed: [0.6, 1.8], gravity: 6, size: [0.02, 0.04], life: [0.25, 0.45] }, p); } },

  // ---- epic ----
  "Hearts": { play(s) {
    // a heartbeat: flat over the letters, and a beat as tall as the squares between them
    const beat: Pt[] = [[-0.24, 0], [-0.17, -0.1], [-0.12, 0.05], [-0.05, -0.62], [0.04, 0.9], [0.11, 0], [0.17, -0.08], [0.23, 0]];
    const lane = (u: number) => { const d = u - 0.5 - Math.round(u - 0.5); for (let i = 1; i < beat.length; i++) { const a = beat[i - 1]!, b = beat[i]!; if (d >= a[0] && d < b[0]) return -0.5 + lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0])); } return -0.5; };
    return (c, now) => {
      line(c, s.path(lane, s.tail, s.head, 0.016), "#ff3a5e", 0.05, "#7a1030", 0.022);
      // the pulse that runs along it, again and again
      const span = s.head + 1.1, run = (now * 3.4) % Math.max(1.6, span) - 0.5;
      line(c, s.path(lane, run - 0.45, run, 0.016), "#ffd0da", 0.034, null);
      s.stops((u, i, k, age) => { const near = Math.exp(-(((run - u) / 0.3) ** 2)), p = s.p(u, -0.53); s.glow(c, "#ff5a7a", p[0], p[1], 0.32 * k, 0.55 * near + 0.15); put(c, p, Math.sin(now * 3 + i) * 0.08, k * (1 + near * 0.28 + Math.max(0, 0.25 - age) * 1.2), () => heart(c, 0.15)); });
      const p = s.on(lane, s.head); if (!s.bye) { s.glow(c, "#ff2a50", p[0], p[1], 0.2, 0.8); ball(c, p[0], p[1], 0.05, "#fff", "#ff8aa0", 0.018); }
    };
  }, at(s, u) { s.bits({ shape: "bubble", colors: ["#ff5a7a", "#ff9ab0"], n: 3, angle: UP, spread: 0.9, speed: [0.5, 1.4], gravity: -0.6, size: [0.05, 0.08], life: [0.5, 0.8] }, s.p(u, -0.6)); } },

  "Embers": { play(s) {
    const tones: [string, string][] = [["#fff6b0", "#ff9a1a"], ["#ffb02a", "#e0480c"], ["#ff7a1a", "#a8280a"], ["#d8480e", "#6a1c10"], ["#a83a1a", "#3a1a18"]];
    // the paper burns in from both edges, and furthest at the gaps, so every letter is left in a hole with a glowing rim
    const rough = (u: number, d: number) => (s.r(Math.floor(u * 11) + 40, d + 5) - 0.5) * 0.055 + Math.sin(u * 23 + d) * 0.014, rim = (d: number) => Object.assign((u: number): Pt => [u, d * (0.475 - hill(u, 0.15) * 0.3 + rough(u, d))], { step: 0.045 }), out = (d: number) => (u: number) => d * (0.565 + rough(u + 7, d) * 0.7);
    return (c, now) => {
      for (const d of [-1, 1]) { const a = s.path(rim(d)), b = s.path(out(d), s.tail, s.head, 0.045); if (a.length < 2) continue; c.beginPath(); [...a, ...b.reverse()].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); paint(c, "#3a2624", 0.014, "#6a4a44"); }
      for (const d of [-1, 1]) aged(s, rim(d), [0.2, 0.5, 0.95, 1.6], (pts, k) => line(c, pts, tones[k]![0], k < 2 ? 0.056 : 0.042, tones[k]![1], 0.018));
      // specks still alight in the char
      s.each(0.05, (u, i, k) => { const d = i % 2 ? 1 : -1, v = 0.55 - s.r(i, 1) * (0.04 + hill(u, 0.13) * 0.27), p = s.p(u, d * v); c.globalAlpha = 0.45 + 0.55 * Math.sin(now * (3 + s.r(i) * 4) + i * 2); if (c.globalAlpha < 0.05) return; c.beginPath(); c.arc(p[0], p[1], (0.011 + s.r(i, 2) * 0.014) * k, 0, 7); c.fillStyle = i % 3 ? "#ff7a1a" : "#ffd05a"; c.fill(); }); c.globalAlpha = 1;
      gaps(s, (u, i, k) => { const m = s.p(u, 0); s.glow(c, "#ff6a1a", m[0], m[1], 0.3 * k, 0.4 + 0.15 * Math.sin(now * 5 + i)); for (let j = 0; j < 4; j++) { const n = i * 5 + j, q = (now * (0.5 + s.r(n, 3) * 0.4) + s.r(n, 4)) % 1; c.globalAlpha = Math.sin(q * Math.PI) * Math.min(1, k); c.beginPath(); c.arc(m[0] + (s.r(n, 5) - 0.5) * 0.2 + Math.sin(q * 5 + n) * 0.05, m[1] + 0.2 - q * 0.95, 0.026 * (1 - q * 0.5), 0, 7); c.fillStyle = n % 3 ? "#ff7a1a" : "#ffc02a"; c.fill(); } });
      c.globalAlpha = 1; if (s.bye) return;
      for (const d of [-1, 1]) { const p = s.on(rim(d), s.head); s.glow(c, "#ff6a1a", p[0], p[1], 0.26, 0.7); flame(c, p[0], p[1] + 0.05, 0.15, 0.27 * (0.85 + 0.15 * Math.sin(now * 40 + d)), Math.sin(now * 17 + d) * 0.5); }
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffd05a"], n: 5, angle: UP, spread: 1.2, speed: [0.8, 2.2], gravity: 3, size: [0.02, 0.035], life: [0.3, 0.6] }, s.p(u + 0.5, 0)); } },
  "Tiny Ghosts": { play(s) {
    return (c, now) => {
      // a parade that goes right round the word, along the top and back underneath, hand in hand
      const a = Math.max(-0.5, s.tail), b = Math.max(a + 0.05, s.head), V = 0.56, R = 0.2, top = Math.max(0, b - a - R * 2), side = V * 2 - R * 2, bend = R * Math.PI / 2, P = 2 * (top + side) + 4 * bend;
      const at = (far: number): { p: Pt; back: boolean } => { let q = ((far % P) + P) % P; const turn = (cu: number, cv: number, from: number): { p: Pt; back: boolean } => { const w = from + q / R; return { p: s.p(cu + Math.cos(w) * R, cv + Math.sin(w) * R), back: cv > 0 }; };
        if (q < top) return { p: s.p(a + R + q, -V), back: false }; q -= top; if (q < bend) return turn(b - R, -V + R, UP); q -= bend; if (q < side) return { p: s.p(b, -V + R + q), back: false }; q -= side; if (q < bend) return turn(b - R, V - R, 0); q -= bend;
        if (q < top) return { p: s.p(b - R - q, V), back: true }; q -= top; if (q < bend) return turn(a + R, V - R, Math.PI / 2); q -= bend; if (q < side) return { p: s.p(a, V - R - q), back: true }; q -= side; return turn(a + R, -V + R, Math.PI); };
      const gap = s.few < 1 ? 0.6 : 0.46, n = Math.max(1, Math.floor(P / gap)), go = now * 0.5, k = Math.min(1, s.t * 5) * (1 - E.in(s.bye)), hands: Pt[] = []; for (let q = 0; q <= n * gap - gap + 0.01; q += gap / 6) { const { p } = at(go + q); hands.push([p[0], p[1] + Math.sin(q / gap * TAU) * 0.014 + 0.02]); }
      if (hands.length > 1) { c.globalAlpha = k; line(c, hands, "#ffffff", 0.042, "#4a3a8a", 0.02); c.globalAlpha = 1; }
      for (let i = 0; i < n; i++) {
        const { p, back } = at(go + i * gap), big = i % 3 === 1 ? 0.78 : 0.95; if (s.few === 1) s.glow(c, "#8a7af0", p[0], p[1], 0.24 * k, 0.4);
        put(c, [p[0], p[1] + Math.sin(now * 5 - i * 1.1) * 0.025], Math.sin(now * 3.4 - i * 1.1) * 0.16, k * big, () => {
          if (back) c.scale(-1, 1);
          const w = Math.sin(now * 8 + i) * 0.012; c.beginPath(); c.moveTo(-0.135, 0.15); c.bezierCurveTo(-0.15, -0.12, -0.11, -0.2, 0, -0.2); c.bezierCurveTo(0.11, -0.2, 0.15, -0.12, 0.135, 0.15); c.quadraticCurveTo(0.1, 0.1 + w, 0.067, 0.145); c.quadraticCurveTo(0.034, 0.18 - w, 0, 0.13); c.quadraticCurveTo(-0.034, 0.1 + w, -0.067, 0.145); c.quadraticCurveTo(-0.1, 0.18 - w, -0.135, 0.15); c.closePath(); paint(c, "#ffffff", 0.022, "#4a3a8a");
          c.beginPath(); c.moveTo(0.06, -0.17); c.bezierCurveTo(0.12, -0.14, 0.13, -0.05, 0.125, 0.12); c.quadraticCurveTo(0.09, 0.07, 0.06, 0.12); c.bezierCurveTo(0.09, 0, 0.1, -0.1, 0.06, -0.17); c.fillStyle = "#cfc8f4"; c.fill();
          c.fillStyle = INK; for (const x of [-0.048, 0.048]) { c.beginPath(); c.ellipse(x, -0.06, 0.021, 0.032, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(0, 0.02, 0.02, i % 2 ? 0.014 : 0.03, 0, 0, 7); c.fill(); c.fillStyle = "#ffb0d0"; for (const x of [-0.085, 0.085]) { c.beginPath(); c.arc(x, -0.012, 0.017, 0, 7); c.fill(); }
        });
      }
    };
  } },
  "Tiny Rockets": { needs: ["rocket"], play(s) {
    // side by side over a letter, then a display in every gap: one climbs, one dives and one goes straight through
    const lanes = [["#ff5a5a", "#8a1a2a", (u: number) => -0.6 - hill(u, 0.15) * 0.46], ["#ffc82e", "#8a5a0a", (u: number) => -0.53 + Math.sin(fromGap(u) * 9) * 0.004], ["#4aa8ff", "#1a4a98", (u: number) => -0.46 + hill(u, 0.13) * 0.66]] as const;
    return (c, now) => {
      for (const [color, ink, lane] of lanes) line(c, s.path(lane, s.tail, s.head, 0.028), color, 0.062, ink, 0.016);
      for (const [n, l] of lanes.entries()) { c.fillStyle = "#fff"; c.globalAlpha = 0.8; c.beginPath(); s.each(0.16, (u, _i, k) => { const p = s.on(l[2], u + n * 0.05); c.moveTo(p[0] + 0.015 * k, p[1]); c.arc(p[0], p[1], 0.015 * k, 0, 7); }); c.fill(); } c.globalAlpha = 1;
      gaps(s, (u, i, k) => { const p = s.p(u, -0.2 + Math.sin(now * 3 + i) * 0.03); star4(c, p[0], p[1], 0.1 * k * (0.7 + 0.3 * Math.sin(now * 7 + i)), now + i, "#fff6c8", "#c8780a"); });
      const on = leaving(s), off = E.in(s.bye) * 1.4;
      lanes.forEach(([, , lane], i) => {
        const u = Math.max(-0.3, s.head), q = s.on(lane, u), w = s.p(off, 0), p: Pt = [q[0] + w[0], q[1] + w[1]], a = s.bye ? s.way : lerp(s.way, s.turn(lane, u), 0.6);
        c.globalAlpha = on; put(c, p, a - Math.PI / 2, 1, () => flame(c, 0, -0.1, 0.12, (0.18 + i * 0.04) * (0.75 + 0.25 * Math.sin(now * 50 + i)), Math.sin(now * 30 + i) * 0.5)); c.globalAlpha = 1; s.pic(c, "rocket", p[0], p[1], 0.38, a + Math.PI / 2, on);
      });
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#ff5a5a", "#ffc82e", "#4aa8ff"], n: 4, speed: [0.6, 1.8], gravity: 3, size: [0.03, 0.055], life: [0.35, 0.6] }, s.p(u + 0.5, -0.2)); } },
  "Tiny Planets": { play(s) {
    const list = [["#ff9a4a", "#b0481a", 0.14, "#ffd88a"], ["#4ac0f0", "#1a6ab8", 0.12, ""], ["#ff6a7a", "#a82a48", 0.105, ""], ["#c08af8", "#6a2ab0", 0.135, "#9adcff"], ["#7ad07a", "#2a7a4a", 0.115, ""]] as const, A = 0.63, B = 0.47;
    return (c, now) => {
      // every letter is a sun: a planet goes round it on an orbit that leans the other way from the last
      const orbit = (u: number, i: number, a: number): Pt => { const tilt = (i % 2 ? -1 : 1) * 0.42 + s.way, m = s.p(u, 0), x = Math.cos(a) * A, y = Math.sin(a) * B; return [m[0] + x * Math.cos(tilt) - y * Math.sin(tilt), m[1] + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
      s.stops((u, i, k) => { const far = TAU * Math.min(1, k); line(c, Array.from({ length: 41 }, (_, j) => orbit(u, i, Math.PI + far * j / 40)), "#8a7af4", 0.026, "#2a1f6a", 0.014); c.fillStyle = "#ffe08a"; c.beginPath(); for (let j = 0; j < 16; j++) { const p = orbit(u, i, Math.PI + far * j / 16), r = 0.012 + 0.012 * (0.5 + 0.5 * Math.sin(now * 7 - j * 0.9)); c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); } c.fill(); }, 0.55);
      s.stops((u, i, k) => {
        const [color, shade, r, ring] = list[i % 5]!, a = Math.PI + now * (1.9 - (i % 3) * 0.3) + i * 1.7, p = orbit(u, i, a), m = orbit(u, i, a + Math.PI);
        const band = (from: number, to: number) => { c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.5, 0, from, to); c.lineWidth = 0.066; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.034; c.strokeStyle = ring; c.stroke(); };
        put(c, p, -0.35, k, () => { if (ring) band(Math.PI, TAU); ball(c, 0, 0, r, color, shade, 0.022); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.globalAlpha = 0.5; c.fillStyle = shade; for (let q = 0; q < 3; q++) { const x = ((now * 0.32 + q * r * 1.1 + i * 0.07) % (r * 3.3)) - r * 1.65; c.beginPath(); c.ellipse(x, (q - 1) * r * 0.5, r * 0.34, r * 0.14, 0, 0, 7); c.fill(); } c.restore(); if (ring) band(0, Math.PI); });
        ball(c, m[0], m[1], 0.042 * k, "#f4f0ff", "#a8a0c8", 0.014);
      }, 0.35);
    };
  } },
  "Little Glitches": { needs: ["glitchling"], play(s) {
    const tones = ["#ff2e7a", "#12c8e8", "#6a2af0", "#ffe03a"], step = s.calm ? 0.4 : 0.11, side = (i: number, now: number) => (s.r(i, 60 + Math.floor(now / (s.calm ? 2.2 : 0.95) + s.r(i, 61)) % 40) > 0.5 ? 1 : -1);
    return (c, now) => {
      // a strip of the screen come loose: each length of it jumps from over a letter to under it and back, and the gaps fill with noise
      const n = Math.floor(now / step), cell = 0.1;
      s.each(cell, (u, i, k) => {
        const at = Math.round(u), v = side(at, now) * 0.52, z = cell * k * 1.04, block = (row: number, wide: number) => { const q = s.r(i, row * 7 + (Math.floor((n + i * 3 + row) / 4) % 11)); if (q < wide) return; const p = s.p(u + (s.r(i + row, n % 13 + 20) > 0.93 ? 0.05 : 0), v + (row - 1) * cell * 0.92); c.fillStyle = row === 1 && q < 0.55 ? INK : tones[Math.floor(q * 3.99) % 4]!; c.fillRect(p[0] - z / 2, p[1] - z / 2, z, z); };
        if (fromGap(u) < 0.13) { for (let j = -5; j <= 5; j++) { const q = s.r(i * 13 + j, n % 17); if (q < 0.52) continue; const p = s.p(u, j * cell); c.fillStyle = q > 0.86 ? INK : tones[Math.floor(q * 31) % 4]!; c.fillRect(p[0] - z / 2, p[1] - z * 0.3, z, z * 0.6); } }
        else { block(0, 0.36); block(1, -1); block(2, 0.36); }
      });
      s.stops((u, i, k) => { const d = side(i, now), hop = s.r(i, Math.floor(n / 3) + 40), p = s.p(u + (hop - 0.5) * 0.2, d * 0.56), off = 0.025 + (s.r(i, n % 9) > 0.7 ? 0.03 : 0); s.glow(c, "#ff2e7a", p[0] - off * 3, p[1], 0.2 * k, 0.5); s.glow(c, "#12c8e8", p[0] + off * 3, p[1], 0.2 * k, 0.5); s.pic(c, "glitchling", p[0], p[1], 0.33 * Math.min(1.15, k), 0, 1, hop > 0.9 ? 1.25 : 1, hop > 0.9 ? 0.75 : 1); });
    };
  }, at(s, u) { s.bits({ shape: "pixel", colors: ["#ff2e7a", "#12c8e8", "#6a2af0"], n: 6, speed: [0.8, 2.2], gravity: 4, size: [0.035, 0.06], life: [0.25, 0.5] }, s.p(u + 0.5, 0)); } },
  "Ink Pals": { play(s) {
    const tones = [["#8a8af4", "#4a3ab8"], ["#ff9ab8", "#c0406a"], ["#6ad4c8", "#1f7a80"]] as const;
    return (c, now) => {
      // they hang in the gaps by their arms, each holding on to the next one's over the letter between
      const swing = (i: number) => Math.sin(now * 2.6 - i * 0.9) * 0.05, low = (i: number) => 0.04 + Math.sin(now * 5.2 - i * 1.8) * 0.02;
      gaps(s, (u, i, k) => { const [color, shade] = tones[i % 3]!, q = Math.min(1, k); for (const d of [-1, 1]) { if (d > 0 && u + 0.52 > s.head + 0.3 && !s.bye) continue; const pts: Pt[] = Array.from({ length: 11 }, (_, j) => { const w = curve([swing(i) + d * 0.07, low(i) - 0.04], [d * 0.13, -0.66], [d * 0.52 * q, -0.555], j / 10); return s.p(u + w[0], w[1]); }); line(c, pts, color, 0.06, shade, 0.022); c.fillStyle = "#fff"; c.beginPath(); for (let j = 2; j < 10; j += 2) { c.moveTo(pts[j]![0] + 0.013, pts[j]![1]); c.arc(pts[j]![0], pts[j]![1], 0.013, 0, 7); } c.fill(); } });
      gaps(s, (u, i, k) => { const [color, shade] = tones[i % 3]!, p = s.p(u + swing(i), low(i)), sq = Math.sin(now * 5.2 - i * 1.8) * 0.05; for (const d of [-1, 0, 1]) line(c, Array.from({ length: 6 }, (_, j) => { const q = j / 5 * Math.min(1, k); return [p[0] + d * 0.075 + Math.sin(q * 5 + now * 4 + d + i) * 0.028 * q * 2, p[1] + 0.08 + q * 0.24] as Pt; }), color, 0.042, shade, 0.018); put(c, p, -swing(i) * 3, k, () => { c.scale(1 + sq, 1 - sq); octo(c, 0.15, color, shade, (now + s.r(i) * 3) % 2.4 < 0.12); }); });
    };
  }, at(s, u) { s.bits({ shape: "bubble", colors: ["#8ac8ff", "#b8b0ff"], n: 4, angle: UP, spread: 0.8, speed: [0.4, 1.1], gravity: -0.8, size: [0.035, 0.06], life: [0.5, 0.8] }, s.p(u + 0.5, -0.2)); } },
  "Peace Doves": { play(s) {
    return (c, now) => {
      // an olive garland slung under every letter, held up by a dove at each gap
      const slung = sway(CUP, u => [Math.sin(now * 1.8 + u) * 0.012, Math.sin(now * 3 + u * 2) * 0.012]); line(c, s.path(slung), "#8a9a4a", 0.036, "#3a4a22", 0.016);
      s.each(s.few < 1 ? 0.1 : 0.062, (u, i, k) => { const p = s.on(slung, u), d = i % 2 ? 1 : -1; leaf(c, p[0], p[1], (s.few < 1 ? 0.185 : 0.155) * k, s.turn(CUP, u) + d * (0.72 + Math.sin(now * 4 + i) * 0.08), i % 3 ? "#8ab86a" : "#b8d49a", "#eef8d8", 0.32, 0.015); });
      s.stops((u, _i, k) => { const p = s.p(u, 0.62); ball(c, p[0] + 0.05, p[1], 0.045 * k, "#6a8a3a", "#3a5220", 0.016); ball(c, p[0] - 0.05, p[1] + 0.01, 0.038 * k, "#5a4a8a", "#33285a", 0.016); });
      const up = E.in(s.bye); gaps(s, (u, i, k) => { const flap = Math.sin(now * 15 + i * 1.7), p = s.p(u, -0.43), z = Math.min(1.05, k); c.save(); c.translate(p[0] + up * (i % 2 ? -0.4 : 0.4), p[1] - flap * 0.02 - up * 0.6); c.scale(i % 2 ? -z : z, z); c.rotate(-0.08); bird(c, 0.47, flap * 0.5 + 0.45, DOVE); c.restore(); });
    };
  }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffffff", "#d8e4f4", "#a8c88a"], n: 3, speed: [0.3, 1], gravity: 1.4, size: [0.04, 0.07], life: [0.6, 0.9] }, s.p(u + 0.5, -0.5)); } },
  "Snow Pals": { play(s) {
    const hats = ["#3a4ab8", "#d8384a", "#2a8a5a"], Z = 1.32;
    return (c, now) => {
      // a pal stands in every gap, and one long scarf goes from neck to neck under the letters
      const lean = (i: number) => Math.sin(now * 2.6 + i * 1.3) * 0.08, pals: { u: number; i: number; k: number; b: Pt; n: Pt }[] = [], snow: [number, number, number][] = [];
      s.each(0.12, (u, i, k) => { const p = s.p(u, s.foot + (s.down ? -0.04 : 0.06)); snow.push([p[0], p[1] + (i % 2) * 0.02, (0.055 + s.r(i) * 0.025) * k]); }); bank(c, snow, "#a8c8ec", "#dcecfb", "#ffffff", "#5a7ab0", 0.018);
      gaps(s, (u, i, k) => { const b = s.stand(u), a = lean(i); pals.push({ u, i, k, b, n: [b[0] + Math.sin(a) * 0.19 * Z, b[1] - Math.cos(a) * 0.19 * Z] }); });
      for (const { i, k, b } of pals) put(c, b, lean(i), k * Z, () => { ball(c, 0, -0.08, 0.125, "#ffffff", "#b4cdec", 0.022); ball(c, 0, -0.285, 0.098, "#ffffff", "#b4cdec", 0.022); c.fillStyle = INK; for (const [x, y, r] of [[-0.034, -0.305, 0.014], [0.034, -0.305, 0.014], [0, -0.07, 0.013], [0, -0.02, 0.013]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
          c.beginPath(); c.moveTo(0, -0.285); c.lineTo(0.09, -0.268); c.lineTo(0, -0.255); c.closePath(); paint(c, "#ff8a2a", 0.01); c.beginPath(); c.arc(0, -0.365, 0.075, Math.PI, 0); c.closePath(); paint(c, hats[i % 3]!, 0.018); c.beginPath(); c.arc(0, -0.45, 0.028, 0, 7); paint(c, "#fff", 0.014); });
      const pts: Pt[] = []; pals.forEach(({ n }, i) => { const next = pals[i + 1]?.n; if (!i) pts.push([n[0] - 0.14, n[1] + 0.16 + Math.sin(now * 5) * 0.03]); if (!next) { pts.push(n, [n[0] + 0.15, n[1] + 0.05], [n[0] + 0.19, n[1] + 0.2 + Math.sin(now * 6) * 0.03]); return; } for (let j = 0; j < 14; j++) { const q = j / 14, sag = Math.sin(q * Math.PI) ** 0.55 * (0.3 + Math.sin(now * 2.4 + i) * 0.015); pts.push([lerp(n[0], next[0], q) + (s.down ? sag * 0.6 : 0), lerp(n[1], next[1], q) + (s.down ? 0 : sag)]); } });
      if (pts.length > 2) { line(c, pts, "#e8384a", 0.08, "#7a1426", 0.02); stripes(c, pts, "#ffffff", 0.076, 0.13, 0, 0.2, 0.36); }
    };
  }, at(s, u) { s.bits({ shape: "flake", colors: ["#a8d0f8", "#ffffff"], n: 4, angle: UP, spread: 1.2, speed: [0.5, 1.4], gravity: 2, size: [0.05, 0.08], life: [0.5, 0.8] }, s.p(u + 0.5, 0)); } },
  "Presents": { play(s) {
    return (c, now) => {
      // every letter is wrapped: the ribbon goes all the way round it and ends in a bow
      cells(s, BOX, pts => { line(c, pts, "#e8384a", 0.1, "#7a1426", 0.018); line(c, beside(pts, 0.034), "#ffd23f", 0.014, null); line(c, beside(pts, -0.034), "#ffd23f", 0.014, null); });
      const shine = (now * 0.8) % 0.9; cells(s, BOX, (_p, i) => { const l = s.path(BOX, i - 0.5 + shine, i - 0.42 + shine); if (l.length > 1) line(c, l, "#ff9aa4", 0.055, null); });
      s.stops((u, i, k) => { const p = s.p(u, -0.5), a = s.way, f = Math.sin(now * 3.4 + i) * 0.06;
        put(c, p, a, k, () => { for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.13, 0.17 + f * 0.3); c.lineTo(d * 0.17, 0.11); c.lineTo(d * 0.21, 0.125 + f * 0.3); c.closePath(); paint(c, "#d8a010", 0.016, "#6a4a08"); }
          for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 0.06, -0.2 - f, d * 0.27, -0.19 - f, d * 0.23, -0.02); c.quadraticCurveTo(d * 0.18, 0.09, 0, 0); c.closePath(); paint(c, "#ffc81e", 0.02, "#6a4a08"); c.beginPath(); c.moveTo(d * 0.04, -0.02); c.bezierCurveTo(d * 0.08, -0.12 - f, d * 0.2, -0.12 - f, d * 0.18, -0.03); c.quadraticCurveTo(d * 0.14, 0.03, d * 0.04, -0.02); c.fillStyle = "#e09a10"; c.fill(); }
          c.beginPath(); c.arc(0, 0, 0.05, 0, 7); paint(c, "#ffe27a", 0.02, "#6a4a08"); }); });
      // and a present hops along to the next one
      const h = Math.max(0, s.head) + 0.05, hop = Math.abs(Math.sin(now * 7)) * 0.07, w = Math.sin(now * 7) * 0.1, p = s.p(h, s.down ? -0.55 : -0.6); c.globalAlpha = leaving(s); put(c, [p[0], p[1] - hop - E.in(s.bye) * 0.4], w, 1, () => gift(c, 0.32, hop * 0.5, -w)); c.globalAlpha = 1;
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
    // it breaks out from one point, opens round the letters, and throws a bigger crack across every gap; then a new one starts
    const n3 = (u: number) => Math.floor((u + 0.5) / 3), edge = (d: number) => (u: number) => { const x = u + 0.5 - n3(u) * 3, q = u * 8, i = Math.floor(q); return d * (0.5 * (1 - (1 - Math.min(1, x / 0.3)) ** 2.4) + x * 0.035) + lerp(s.r(i, 1 + d) - 0.5, s.r(i + 1, 1 + d) - 0.5, q - i) * 0.1 * Math.min(1, x * 4); };
    return (c, now) => {
      const cracks: { pts: Pt[]; w: number }[] = [], fork = (a: Pt, b: Pt, w: number) => { cracks.push({ pts: [s.p(b[0], b[1]), s.p((a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.14, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.14), s.p(a[0], a[1])], w }); };
      gaps(s, (u, i, k) => { const step = i % 3, q = E.out(Math.min(1, k)); if (!step) { for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + s.r(i, 3), L = (j % 2 ? 0.17 : 0.3) * q; fork([u, 0], [u + Math.cos(a) * L * 0.75, Math.sin(a) * L], 0.8); } if (!i) return; }
        const tall = (step === 1 ? 0.56 : step === 2 ? 0.78 : 1.02) * q, bow = (v: number) => u - (step ? 0.05 : 0.2) + 0.15 * (1 - (v / tall) ** 2), N = 9, pts: Pt[] = Array.from({ length: N * 2 + 1 }, (_, j) => { const v = (j / N - 1) * tall; return s.p(bow(v) + (s.r(i * 31 + j, 4) - 0.5) * 0.055, v); }); cracks.push({ pts: pts.slice(0, N + 1), w: 1 }, { pts: pts.slice(N).reverse(), w: 1 }); for (const v of [-0.72, -0.35, 0.3, 0.68]) fork([bow(v * tall), v * tall], [bow(v * tall) + 0.13 * q, v * tall + Math.sign(v) * 0.12 * q], 0.5); }, 0.4);
      const runs: Pt[][] = []; for (let n = Math.max(0, n3(s.tail)); n * 3 - 0.5 < s.head; n++) for (const d of [-1, 1]) runs.push(s.path(edge(d), n * 3 - 0.5, n * 3 + 2.499, 0.05));
      const beat = 0.5 + 0.5 * Math.sin(now * 7); for (const [tone, w, t2] of [[INK, 0.15, 0.115], ["#d8400e", 0.09, 0.07], ["#ffb02e", 0.045 + beat * 0.012, 0.04 + beat * 0.012]] as const) { for (const r of cracks) taper(c, r.pts, tone, w * r.w); for (const r of runs) if (r.length > 1) line(c, r, tone, t2, null); }
      // stones shaken loose along it
      s.each(0.3 / s.few, (u, i, k) => { const q = (now * 2.6 + s.r(i, 5)) % 1, h = 4 * q * (1 - q) * (0.09 + s.r(i, 6) * 0.08), p = s.p(u, 0.44), r = 0.036 * k; if (((u + 0.5) % 3) < 0.4) return; put(c, [p[0], p[1] - h], now * 5 + i, 1, () => { c.beginPath(); c.moveTo(-r, r * 0.4); c.lineTo(-r * 0.3, -r); c.lineTo(r, -r * 0.4); c.lineTo(r * 0.5, r * 0.9); c.closePath(); paint(c, "#a89eb4", 0.014); }); });
      // the wave itself, out from the newest letter
      const at = Math.floor(s.head), age = at >= 0 ? s.age(at) : 9; if (age < 0.4 && !s.bye) { const k = age / 0.4, p = s.p(at, 0), R = 0.44 + E.out(k) * 0.4; c.globalAlpha = 1 - k; for (const [tone, w] of [[INK, 0.13], ["#ff7a1e", 0.09], ["#ffe08a", 0.035]] as const) { c.beginPath(); c.arc(p[0], p[1], R, 0, 7); c.lineWidth = w * (1 - k * 0.8); c.strokeStyle = tone; c.stroke(); } c.globalAlpha = 1; }
    };
  }, at(s, u) { s.shove(0.03, s.calm ? 0.04 : 0.1, 20); s.bits({ shape: "circle", colors: ["#a89eb4", "#6a6078", "#ff8a1e"], n: 6, angle: UP, spread: 1.2, speed: [1.2, 2.8], gravity: 10, size: [0.02, 0.04], life: [0.3, 0.5] }, s.p(u, 0.46)); } },

  "Letter Shatter": { play(s) {
    const tones = [["#a8ecff", "#2a7ab0"], ["#6ad4f8", "#1f6298"], ["#d4f6ff", "#3a8ac0"], ["#8ab8ff", "#2a4aa0"], ["#c8b8ff", "#5a4ab0"]] as const, N = s.few < 1 ? 10 : 15;
    return (c, now) => {
      // a letter breaks, and its pieces stop in the air all round it, pointing out
      s.stops((u, i, _k, age) => { const m = s.p(u, 0), g = s.gone(u); if (g >= 1) return; for (let j = 0; j < N; j++) {
        const n = i * N + j, a = (j + s.r(n) * 0.5) / N * TAU + Math.sin(now * 0.7 + i) * 0.05, late = age - s.r(n, 2) * 0.1; if (late < 0) continue;
        const k = E.back(clamp(late / 0.3)), x = Math.cos(a), y = Math.sin(a), edge = 0.4 / Math.max(Math.abs(x), Math.abs(y)) ** 0.55, far = edge * k + Math.sin(now * 3 - j * 0.8) * 0.014 + g * g * 0.5, long = 0.12 + s.r(n, 3) * 0.13, wide = 0.055 + s.r(n, 4) * 0.03, [color, ink] = tones[Math.floor(s.r(n, 5) * 5) % 5]!;
        c.save(); c.globalAlpha = Math.min(1, late * 14) * (1 - g); c.translate(m[0] + x * far, m[1] + y * far + g * g * 0.4); c.rotate(a + (1 - clamp(late / 0.3)) * 5 + g * (s.r(n, 6) - 0.5) * 6); c.scale(Math.min(1, k), Math.min(1, k));
        c.beginPath(); c.moveTo(long, 0); c.lineTo(-0.02, -wide); c.lineTo(-0.045, wide * 0.7); c.closePath(); paint(c, color, 0.015, ink); c.beginPath(); c.moveTo(long * 0.8, 0); c.lineTo(-0.01, -wide * 0.7); c.lineTo(0.01, 0); c.closePath(); c.fillStyle = "rgba(255,255,255,.7)"; c.fill(); c.restore();
      } });
      c.globalAlpha = 1;
      // light that runs round the glass
      s.stops((u, i, k) => { const a = now * 2.4 + i * 2, p = s.p(u, 0); star4(c, p[0] + Math.cos(a) * 0.52, p[1] + Math.sin(a) * 0.52, 0.1 * k, now * 2, "#ffffff", "#5ab4e0"); });
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#3ab0e8", "#8adcf8", "#1a78b8"], n: 8, speed: [1, 3], gravity: 6, size: [0.022, 0.045], life: [0.35, 0.65] }, s.p(u, -0.1)); } },
  "Paper Airmail": { play(s) {
    // over the letters, with a loop-the-loop at every gap
    const lane = ROLL;
    return (c, now) => {
      const pts = s.path(lane); line(c, pts, "#ffffff", 0.07, "#5a6a94", 0.018); stripes(c, pts, "#e0384a", 0.07, 0.24, 0, 0.55, 0.28); stripes(c, pts, "#2a6ad8", 0.07, 0.24, 0.12, 0.55, 0.28);
      gaps(s, (u, i, k, age) => { const p = s.p(u, 0.06 + Math.sin(now * 2 + i) * 0.03), a = Math.sin(now * 3 + i * 2) * 0.14, open = clamp(1 - age * 2.4); put(c, p, a, k, () => { c.beginPath(); c.roundRect(-0.15, -0.1, 0.3, 0.2, 0.018); paint(c, "#fffdf4", 0.02, "#4a5a84"); c.beginPath(); c.moveTo(-0.15, 0.1); c.lineTo(-0.03, -0.005); c.moveTo(0.15, 0.1); c.lineTo(0.03, -0.005); c.lineWidth = 0.012; c.strokeStyle = "#9ab0d8"; c.stroke(); c.beginPath(); c.moveTo(-0.15, -0.1); c.lineTo(0, 0.035 - open * 0.24); c.lineTo(0.15, -0.1); c.closePath(); paint(c, "#e8eefa", 0.014, "#4a5a84"); if (open < 0.4) { c.save(); c.translate(0, 0.025); heart(c, 0.036, "#f0304e", "#b01a3a", 0.01); c.restore(); } }); });
      // the plane that flew it
      const h = Math.max(-0.4, s.head), out = E.in(s.bye) * 1.8, q = s.on(lane, h), w = s.p(out, -out * 0.35), a = s.bye ? s.way - 0.2 : s.turn(lane, h); c.globalAlpha = leaving(s);
      put(c, [q[0] + w[0], q[1] + w[1]], a + Math.sin(now * 5) * 0.07, 1, () => { c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.2, -0.19); c.lineTo(-0.11, -0.01); c.lineTo(-0.2, 0.15); c.closePath(); paint(c, "#ffffff", 0.024, "#3a4a78"); c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.11, -0.01); c.lineTo(-0.2, 0.15); c.closePath(); c.fillStyle = "#c4d4f0"; c.fill(); c.beginPath(); c.moveTo(0.3, 0); c.lineTo(-0.11, -0.01); c.lineTo(-0.1, 0.075); c.closePath(); c.fillStyle = "#8aa4d4"; c.fill(); }); c.globalAlpha = 1;
    };
  } },

  "Coin Toss": { play(s) {
    const coin = (c: C, p: Pt, r: number, flip: number, turn = 0) => { const w = Math.max(0.12, Math.abs(Math.cos(flip))), d = Math.cos(flip) < 0; put(c, p, turn, 1, () => { c.beginPath(); c.ellipse(0.022 * (1 - w), 0, r * w + 0.012, r, 0, 0, 7); paint(c, "#a8640a", 0.022, "#4a2a08"); c.beginPath(); c.ellipse(0, 0, r * w, r, 0, 0, 7); c.fillStyle = "#ffc81e"; c.fill(); if (w < 0.3) return; c.beginPath(); c.ellipse(0, 0, r * w * 0.72, r * 0.72, 0, 0, 7); c.lineWidth = r * 0.12; c.strokeStyle = "#d8920a"; c.stroke(); c.save(); c.scale(w, 1); if (d) star4(c, 0, 0, r * 0.5, UP, "#fff0a0", "#c07a08"); else { c.beginPath(); c.roundRect(-r * 0.13, -r * 0.44, r * 0.26, r * 0.88, r * 0.05); c.fillStyle = "#b8740a"; c.fill(); } c.restore(); c.beginPath(); c.ellipse(-r * w * 0.42, -r * 0.42, r * 0.16 * w, r * 0.13, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.85)"; c.fill(); }); };
    const high = (i: number) => 3 + Math.floor(s.r(i, 12) * 5), tops = (i: number) => (s.down ? -0.52 : 0.45 - high(i) * 0.078);
    // the way over a letter, from one stack to the next
    const arc = (u: number) => { const i = Math.floor(u + 0.5), f = u + 0.5 - i, d = Math.abs(f - 0.5) * 2; return lerp(-0.68, lerp(tops(i), tops(i + 1), f), d ** 4); };
    return (c, now) => {
      // coins pile up in the gaps, no two piles as high
      gaps(s, (u, i, _k, age) => { const b = s.stand(u), n = high(i); for (let j = 0; j < n; j++) { const f = clamp((age - j * 0.06) / 0.22); if (f <= 0) continue; const y = b[1] - 0.035 - j * 0.078 - (1 - E.land(f)) * 0.5, x = b[0] + (s.r(i * 9 + j, 13) - 0.5) * 0.045, z = 1 - s.gone(u); c.beginPath(); c.ellipse(x, y + 0.034, 0.165 * z, 0.055 * z, 0, 0, 7); c.rect(x - 0.165 * z, y, 0.33 * z, 0.034); paint(c, "#d8920a", 0.018, "#5a3408"); c.beginPath(); c.ellipse(x, y, 0.165 * z, 0.055 * z, 0, 0, 7); paint(c, "#ffc81e", 0.01, "#8a5208"); c.beginPath(); c.ellipse(x, y, 0.105 * z, 0.031 * z, 0, 0, 7); c.fillStyle = j === n - 1 ? "#fff0a0" : "#ffda5a"; c.fill(); } });
      s.each(0.1, (u, i, k) => { if (fromGap(u) < 0.09 || (u > s.head - 0.1 && !s.bye)) return; const p = s.on(arc, u); star4(c, p[0], p[1], 0.055 * k * (0.7 + 0.3 * Math.sin(now * 8 - i)), now * 2 + i, "#ffe27a", "#b8740a"); }, -0.4);
      if (s.bye) return;
      const h = Math.max(-0.4, s.head), p = s.on(arc, h), idle = clamp((s.age(s.head) + s.t * 0) * 9), y = p[1] - 0.16 - Math.abs(Math.sin(now * 5)) * 0.12 * idle; s.glow(c, "#ffb01e", p[0], y, 0.34, 0.5); coin(c, [p[0], y], 0.18, now * 15, Math.sin(now * 6) * 0.1);
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#ffc81e", "#ff9a1e"], n: 6, angle: UP, spread: 1.4, speed: [0.8, 2.2], gravity: 5, size: [0.022, 0.04], life: [0.3, 0.6] }, s.p(u + 0.5, 0)); } },
  "Dove Pair": { play(s) {
    const a = LOBES, b = POINT;
    return (c, now) => {
      // two ribbons that draw a heart round every letter, one the top of it and one the point
      const A = s.path(a), B = s.path(b); line(c, B, "#8ac4ff", 0.065, "#2a5aa0", 0.02); line(c, beside(B, 0.014), "#dff0ff", 0.016, null); line(c, A, "#ff8ab8", 0.065, "#a8305e", 0.02); line(c, beside(A, 0.014), "#ffe0ec", 0.016, null);
      gaps(s, (u, i, k, age) => put(c, s.p(u, -0.13), Math.sin(now * 3 + i) * 0.12, k * (1 + Math.sin(now * 5 + i) * 0.06 + Math.max(0, 0.2 - age)), () => heart(c, 0.09)), 0.35);
      const on = leaving(s), off = E.in(s.bye), h = Math.max(-0.35, s.head); c.globalAlpha = on;
      [[b, 2.2, 0], [a, 0, 1]].forEach(([lane, wait, first]) => { const p = s.on(lane as Lane, h), f = Math.sin(now * 18 + (wait as number)); c.save(); c.translate(p[0] + off * 0.9, p[1] - f * 0.03 - off * (first ? 1.1 : 0.7)); c.rotate(s.down ? 0.6 : clamp(s.turn(lane as Lane, h) * 0.35, -0.4, 0.4)); bird(c, 0.5, f * 0.55 + 0.42, first ? DOVE : { body: "#eef4ff", wing: "#dce8fb", shade: "#9ab4dc", beak: "#f2a03a" }); c.restore(); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffffff", "#ffc0d8", "#c0dcff"], n: 4, speed: [0.3, 1.2], gravity: 1.2, size: [0.04, 0.07], life: [0.6, 1] }, s.p(u, -0.5)); } },

  "Octopus Hop": { play(s) {
    return (c, now) => {
      // one arm, as long as the word, that takes a turn round every letter on its way
      const lane = sway(WRAP, u => [Math.sin(u * 17 - now * 4) * 0.012, Math.cos(u * 17 - now * 4) * 0.012]), pts = s.path(lane), grow = Math.min(1, pts.length / 40); if (pts.length > 1) { taper(c, pts, "#5a2a98", 0.03 + 0.155 * grow); taper(c, pts, "#a86af0", 0.14 * grow); taper(c, beside(pts, 0.012), "#c89aff", 0.05 * grow); }
      c.fillStyle = "#ffd8f0"; c.beginPath(); s.each(0.04, (u, _i, k) => { const w = clamp((u - s.tail) / Math.max(1.4, s.head - s.tail)), p = s.on(lane, u), a = s.turn(WRAP, u) - Math.PI / 2, o = 0.036 * w, r = (0.009 + 0.017 * w) * k, x = p[0] + Math.cos(a) * o, y = p[1] + Math.sin(a) * o; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }, -0.46); c.fill(); c.lineWidth = 0.008; c.strokeStyle = "#8a4ad0"; c.stroke();
      const p = s.on(lane, s.head), up = E.in(s.bye) * 0.6, sq = Math.sin(now * 6) * 0.05; if (up > 0.04) line(c, [p, [p[0], p[1] - up]], "#a86af0", 0.11, "#5a2a98", 0.022);
      c.globalAlpha = leaving(s); put(c, [p[0], p[1] - up - 0.06], Math.sin(now * 5) * 0.08, 1, () => { c.scale(1 + sq, 1 - sq); octo(c, 0.21, "#a86af0", "#5a2a98", (now + 1) % 2.2 < 0.12); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "drop", colors: ["#4ab4f0", "#8ad4ff"], n: 6, angle: UP, spread: 1.2, speed: [1, 2.4], gravity: 8, size: [0.03, 0.055], life: [0.3, 0.5] }, s.p(u, 0.55)); } },
  // ---- legendary ----
  "Rainbow": { play(s) {
    const tones = ["#f0384a", "#ff8a1e", "#ffd21e", "#3ac05a", "#2a9af0", "#5a5ae8", "#b04ae0"];
    return (c, now) => {
      // a rainbow over every letter, from cloud to cloud
      cells(s, ARCH, (pts, i) => { line(c, pts, "#ffffff", 0.185, INK, 0.018); c.lineCap = "butt"; tones.forEach((tone, n) => line(c, beside(pts, (n - 3) * 0.025), tone, 0.027, null)); c.lineCap = "round"; const run = (now * 0.9 + i * 0.3) % 1.3, l = s.path(ARCH, i - 0.5 + run, i - 0.38 + run); if (run < 0.88 && l.length > 1) { c.globalAlpha = 0.65; line(c, l, "#ffffff", 0.08, null); c.globalAlpha = 1; } });
      s.each(0.22, (u, i, k) => { const p = s.on(ARCH, u), tw = Math.max(0, Math.sin(now * 5 + i * 1.9)); star4(c, p[0] + (s.r(i, 1) - 0.5) * 0.24, p[1] + (s.r(i, 2) - 0.5) * 0.24, 0.075 * tw * k, 0, "#ffffff", "#c89a2a"); });
      const puffs: [number, number, number][] = []; gaps(s, (u, i, k) => { const p = s.p(u, 0.52); for (const [n, [x, y, r]] of ([[-0.21, 0.04, 0.085], [-0.09, -0.04, 0.12], [0.08, -0.055, 0.125], [0.21, 0.035, 0.09], [0, 0.05, 0.11]] as const).entries()) puffs.push([p[0] + x * k, p[1] + y * k + Math.sin(now * 3 + n + i) * 0.008, r * k]); }); bank(c, puffs, "#a8c0e8", "#e4eefb", "#ffffff", "#5a7ab0", 0.02);
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#f0384a", "#ffd21e", "#3ac05a", "#2a9af0", "#b04ae0"], n: 9, speed: [0.9, 2.6], gravity: 3, size: [0.035, 0.065], life: [0.45, 0.8] }, s.p(u, -0.55)); } },
  "Winners": { needs: ["trophy"], play(s) {
    const T = 2.62, spot = (u: number, d: number, t: number): Pt => s.p(u + d * 0.47 * Math.sin(t), 0.04 + 0.54 * Math.cos(t)), tones = [["#ffd23f", "#c8860a"], ["#e4e8f2", "#8a94ac"], ["#f0a060", "#a0522a"]] as const;
    return (c, now) => {
      // a laurel wreath grows up both sides of every letter, tied with a medal
      s.stops((u, i, k) => { const q = T * Math.min(1, k); for (const d of [-1, 1]) { line(c, Array.from({ length: 15 }, (_, j) => spot(u, d, q * j / 14)), "#c8860a", 0.034, "#5a3408", 0.016); for (let j = 1; j < 13; j++) { const t = q * j / 12, p = spot(u, d, t), n = spot(u, d, t + 0.06), a = Math.atan2(n[1] - p[1], n[0] - p[0]), z = i * 24 + j, lit = Math.max(0, Math.sin(now * 5 - j * 0.45 - i * 0.8)) ** 6; leaf(c, p[0], p[1], (0.18 - j * 0.004) * Math.min(1, k), a + (j % 2 ? 1 : -1) * (0.6 + Math.sin(now * 3 + z) * 0.05), lit > 0.4 ? "#fff2a0" : j % 3 ? "#ffc81e" : "#ffda5a", "#d8920a", 0.36, 0.015); } } }, 0.5);
      s.stops((u, i, k, age) => { const p = s.p(u, 0.52), [color, shade] = tones[i % 3]!, a = Math.sin(now * 3.6 + i) * 0.14 + Math.exp(-age * 5) * Math.sin(age * 22) * 0.6; put(c, p, a, k * 0.82, () => { c.beginPath(); c.moveTo(-0.07, -0.08); c.lineTo(0.07, -0.08); c.lineTo(0.04, 0.07); c.lineTo(-0.04, 0.07); c.closePath(); paint(c, i % 2 ? "#e0384a" : "#2a7ae0", 0.018); c.fillStyle = "#fff"; c.fillRect(-0.014, -0.08, 0.028, 0.15); ball(c, 0, 0.12, 0.092, color, shade, 0.022); star4(c, 0, 0.12, 0.062, UP, "#fffbe0", shade); }); });
      const p = front(s, s.down ? -0.6 : -0.74), on = leaving(s), b = Math.sin(now * 6) * 0.03;
      c.save(); c.translate(p[0], p[1] + b); c.globalAlpha = 0.9 * on; c.rotate(now * 0.9); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.moveTo(Math.cos(a - 0.05) * 0.22, Math.sin(a - 0.05) * 0.22); c.lineTo(Math.cos(a - 0.12) * 0.46, Math.sin(a - 0.12) * 0.46); c.lineTo(Math.cos(a + 0.12) * 0.46, Math.sin(a + 0.12) * 0.46); c.lineTo(Math.cos(a + 0.05) * 0.22, Math.sin(a + 0.05) * 0.22); } c.fillStyle = "#ffc22e"; c.fill(); c.restore();
      s.pic(c, "trophy", p[0], p[1] + b, 0.62 * E.back(clamp(s.t / 0.25)), Math.sin(now * 5) * 0.07, on);
    };
  }, at(s, u) { s.bits({ shape: "rect", colors: ["#ffc81e", "#e0384a", "#2a7ae0", "#5ac85a"], n: 12, angle: UP, spread: 1.1, speed: [1.4, 3.6], gravity: 6, size: [0.035, 0.065], life: [0.55, 0.95] }, s.p(u, -0.7)); } },

  "Comet Tail": { play(s) {
    return (c, now) => {
      // it sweeps over a letter, is caught by the next and swung right round it, and flies on
      const lane = (o: number) => sway(ORBIT, u => { const w = Math.sin(u * 9 - now * 7 + o * 30) * 0.018 * clamp(s.head - u, 0.2, 1.4); return [w, w]; }), full = clamp((s.head - s.tail) / 2, 0.35, 1), base = s.path(lane(0));
      for (const [by, color, w] of [[0, "#1a2a88", 0.3], [-0.035, "#2f5ad8", 0.19], [0.04, "#3a7af0", 0.17], [0, "#6ac0ff", 0.13], [-0.075, "#a8e4ff", 0.035], [0.08, "#a8e4ff", 0.03], [0, "#e4f8ff", 0.06]] as const) taper(c, by ? beside(base, by) : base, color, w * full);
      // ice that breaks off and is left behind
      s.each(0.12 / s.few, (u, i, k, age) => { const q = (age * 0.8 + s.r(i, 1)) % 1, p = s.on(ORBIT, u); star4(c, p[0] + (s.r(i, 2) - 0.5) * (0.2 + q * 0.26), p[1] + (s.r(i, 4) - 0.5) * (0.2 + q * 0.26), (0.03 + s.r(i, 3) * 0.045) * k * Math.sin(q * Math.PI), now + i, "#ffffff", "#3a7af0"); });
      const h = s.on(ORBIT, s.head), off = s.p(E.in(s.bye) * 2.4, 0), p: Pt = [h[0] + off[0], h[1] + off[1]], on = leaving(s), beat = 0.86 + Math.sin(now * 22) * 0.04;
      s.glow(c, "#2a6af0", p[0], p[1], 0.56 * beat, 0.7 * on); c.globalAlpha = on;
      put(c, p, s.bye ? s.way : s.turn(ORBIT, s.head), beat, () => { c.beginPath(); c.moveTo(-0.44, 0); c.quadraticCurveTo(-0.12, -0.27, 0.06, -0.225); c.quadraticCurveTo(0.27, -0.16, 0.27, 0); c.quadraticCurveTo(0.27, 0.16, 0.06, 0.225); c.quadraticCurveTo(-0.12, 0.27, -0.44, 0); paint(c, "#5ab4ff", 0.026, "#1a2a88"); ball(c, 0.05, 0, 0.165, "#e8f8ff", "#8accf8", 0); c.fillStyle = "#6ab4e8"; for (const [x, y, r] of [[0.1, 0.05, 0.035], [0.0, -0.07, 0.024], [0.0, 0.07, 0.02], [0.13, -0.05, 0.018]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#6ac0ff", "#ffffff", "#3a7af0"], n: 12, speed: [0.8, 2.8], gravity: 1.6, size: [0.025, 0.05], life: [0.5, 0.95] }, s.on(ORBIT, u)); } },
  "Phoenix Feathers": { play(s) {
    return (c, now) => {
      // a tail feather stands up in every gap, with an eye at its tip, all grown from one quill along the ground
      const lane = sway(PLUME, u => { const q = Math.max(0, u + 0.5 - Math.floor(u + 0.5) - 0.4); return [Math.sin(now * 2.6 + Math.floor(u + 0.5)) * 0.07 * q, 0]; });
      cells(s, lane, (pts, n) => { const k = Math.min(1, pts.length / 30); const vane = (wide: number, tone: string, ink: number) => { const L: Pt[] = [], R: Pt[] = [], from = Math.floor(pts.length * 0.3); for (let i = from; i < pts.length; i++) { const p = pts[i]!, q = pts[Math.min(pts.length - 1, i + 1)]!, o = pts[i - 1] ?? p, a = Math.atan2(q[1] - o[1], q[0] - o[0]), f = (i - from) / Math.max(1, pts.length - 1 - from), w = wide * (Math.sin(Math.min(1, f * 1.05) * Math.PI * 0.8) ** 0.6 * 0.55 + f * 0.6) * (1 + Math.sin(now * 5 - i * 0.35 + n) * 0.05) * k; if (!(w >= 0)) continue; L.push([p[0] + Math.sin(a) * w, p[1] - Math.cos(a) * w]); R.push([p[0] - Math.sin(a) * w, p[1] + Math.cos(a) * w]); } if (L.length < 3) return; c.beginPath(); [...L, ...R.reverse()].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); if (ink) paint(c, tone, ink, "#8a1408"); else { c.fillStyle = tone; c.fill(); } }; taper(c, pts, "#8a1408", 0.05 + 0.07 * k); vane(0.135, n % 2 ? "#ff5a14" : "#ff8a1e", 0.022); vane(0.075, "#ffb42e", 0); c.beginPath(); for (let i = Math.floor(pts.length * 0.36); i < pts.length - 2; i += 2) { const p = pts[i]!, q = pts[i + 1]!, a = Math.atan2(q[1] - p[1], q[0] - p[0]), f = (i / pts.length - 0.3) / 0.7, L = (0.09 + f * 0.09) * k; for (const d of [-1, 1]) { const b = a + d * 0.85; c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + Math.cos(b) * L * 0.6, p[1] + Math.sin(b) * L * 0.6, p[0] + Math.cos(a + d * 0.45) * L * 1.25, p[1] + Math.sin(a + d * 0.45) * L * 1.25); } } c.lineWidth = 0.013; c.strokeStyle = "#a82408"; c.stroke(); taper(c, pts, "#d8400c", 0.03 + 0.03 * k); taper(c, pts, "#ffe05a", 0.035 * k + 0.01);
        const z = pts[pts.length - 1]!, y = pts[pts.length - 2]!, e = clamp((s.age(n + 0.42)) / 0.25); if (e > 0 && pts.length > 20) { s.glow(c, "#ff7a1a", z[0], z[1], 0.3 * e, 0.55); put(c, z, Math.atan2(z[1] - y[1], z[0] - y[0]), E.back(e), () => { for (const [r, tone] of [[0.17, "#a82408"], [0.142, "#ffb81a"], [0.098, "#2a9ab8"], [0.052, "#1a2a68"]] as const) { c.beginPath(); c.moveTo(r * 1.15, 0); c.quadraticCurveTo(r * 0.3, -r * 1.05, -r * 0.75, -r * 0.5); c.quadraticCurveTo(-r * 1.05, 0, -r * 0.75, r * 0.5); c.quadraticCurveTo(r * 0.3, r * 1.05, r * 1.15, 0); c.fillStyle = tone; c.fill(); } c.beginPath(); c.arc(-0.02, -0.03, 0.019, 0, 7); c.fillStyle = "#fff"; c.fill(); }); } });
      s.each(0.26 / s.few, (u, i, k) => { const q = (now * (0.6 + s.r(i, 3) * 0.4) + s.r(i, 4)) % 1, p = s.p(u, 0.5); c.globalAlpha = Math.sin(q * Math.PI) * k; c.beginPath(); c.arc(p[0] + Math.sin(q * 5 + i) * 0.08, p[1] - q * 0.4, 0.026 * (1 - q * 0.4), 0, 7); c.fillStyle = i % 3 ? "#ff8a1a" : "#ffd84a"; c.fill(); }); c.globalAlpha = 1;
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
    return (c, now) => {
      // the wand writes an 8 in the air at every gap, in dust that goes on sparkling
      const lane = sway(EIGHT, u => [Math.sin(now * 2 + u * 4) * 0.01, Math.cos(now * 2.4 + u * 4) * 0.01]), pts = s.path(lane); c.globalAlpha = 0.35; line(c, pts, "#ff9ae0", 0.13, null); c.globalAlpha = 1; line(c, pts, "#ffd8f4", 0.034, "#b04ad0", 0.018);
      const dust: [number, number, number, string][] = []; s.each(0.036 / Math.max(0.7, s.few), (u, i, k) => { const p = s.on(lane, u), a = s.r(i) * TAU, far = 0.03 + s.r(i, 1) * 0.045; dust.push([p[0] + Math.cos(a) * far, p[1] + Math.sin(a) * far, (0.013 + s.r(i, 2) * 0.017) * k * (0.6 + 0.4 * Math.sin(now * 9 + i * 2)), ["#ff7ac8", "#ffc81e", "#a86af8", "#3ac8e8", "#ff5ab0"][i % 5]!]); }); dots(c, dust);
      gaps(s, (u, i, k) => { const p = s.p(u, 0.02); star4(c, p[0], p[1], 0.13 * k * (0.82 + 0.18 * Math.sin(now * 7 + i * 2)), now * 0.9 + i, "#ffe88a", "#b0700a"); }); s.stops((u, i, k) => { const p = s.p(u, -0.56); star4(c, p[0], p[1], 0.11 * k * (0.8 + 0.2 * Math.sin(now * 6 + i)), -now + i, "#ffe88a", "#b0700a"); });
      // falling dust
      s.each(0.2 / s.few, (u, i, k) => { const q = (now * 0.75 + s.r(i, 1)) % 1, p = s.p(u, 0); c.globalAlpha = Math.sin(q * Math.PI); const y = (s.down ? p[1] : -0.42) + q * 0.3, x = (s.down ? p[0] + 0.45 : p[0]) + Math.sin(q * 6 + i) * 0.04; star4(c, x, y, 0.035 * k, now * 2, "#fff0b0", "#e08ac0"); }); c.globalAlpha = 1;
      const h = s.on(EIGHT, s.head), p: Pt = [h[0], h[1] - E.in(s.bye) * 0.5], tap = Math.exp(-(((s.age(Math.max(0, Math.floor(s.head)))) / 0.12) ** 2)); s.glow(c, "#ffa01e", p[0], p[1], 0.45, 0.6 * leaving(s)); c.globalAlpha = leaving(s);
      put(c, p, -0.62 + tap * 0.35 + Math.sin(now * 6) * 0.09, 1, () => { line(c, [[0, 0.05], [0, 0.56]], "#ffffff", 0.06, "#7a3a98", 0.022); for (const y of [0.24, 0.4]) line(c, [[0, y], [0, y + 0.06]], "#ff7ac8", 0.06, null); c.beginPath(); for (let i = 0; i < 10; i++) { const a = UP + i * TAU / 10, r = i % 2 ? 0.1 : 0.235; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); paint(c, "#ffd23f", 0.03, "#8a5a0a"); c.beginPath(); c.arc(-0.05, -0.05, 0.04, 0, 7); c.fillStyle = "#fff8d0"; c.fill(); }); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "star", colors: ["#ff7ac8", "#ffc81e", "#a86af8", "#3ac8e8"], n: 11, speed: [0.8, 2.4], gravity: 2.2, size: [0.035, 0.065], life: [0.5, 0.9] }, s.p(u, -0.52)); } },

  "Galaxy Dust": { needs: ["galaxy"], play(s) {
    return (c, now) => {
      // a river of night that's drawn down into a whirlpool at every gap
      const lane = sway(SWIRL, u => [0, Math.sin(u * 5 + now * 1.4) * 0.012]);
      cells(s, lane, pts => { const back = [...pts].reverse(), k = Math.min(1, pts.length / 24); for (const [by, tone, w] of ([[0, "#5a3ac8", 0.31], [0, "#1c0f4a", 0.255], [0, "#ff7ac8", 0.036], [-0.03, "#8a4af0", 0.09], [0.035, "#2a7af0", 0.075]] as const).slice(0, s.few < 1 ? 3 : 5)) taper(c, by ? beside(back, by) : back, tone, w * k); });
      const stars: [number, number, number, string][] = []; s.each(s.few < 1 ? 0.06 : 0.024, (u, i, k) => { const q = u + ((now * 0.12 + s.r(i, 6)) % 1) * 0.1, f = q + 0.5 - Math.floor(q + 0.5), p = s.on(lane, Math.min(s.head, q)), w = 0.2 * (1 - f * 0.75), tw = 0.55 + 0.45 * Math.sin(now * (4 + s.r(i, 2) * 6) + i); stars.push([p[0] + (s.r(i, 1) - 0.5) * w, p[1] + (s.r(i, 7) - 0.5) * w, (0.008 + s.r(i, 3) * 0.013) * k * tw, i % 4 ? "#ffffff" : i % 8 ? "#ffe08a" : "#8ae0ff"]); }); dots(c, stars);
      s.each(0.17, (u, i, k) => { const p = s.on(lane, u); star4(c, p[0] + (s.r(i, 5) - 0.5) * 0.12, p[1] + (s.r(i, 8) - 0.5) * 0.12, 0.075 * k * (0.6 + 0.4 * Math.sin(now * 6 + i * 2)), 0, "#fff8dc", "#6a4ad8"); });
      // a galaxy turns in the middle of each, and the newest is the brightest
      const on = leaving(s); gaps(s, (u, i, k) => { const p = s.p(u, -0.08), near = Math.exp(-(((s.head - u) / 0.3) ** 2)), z = (0.42 + near * 0.32) * Math.min(1.1, k); if (z <= 0.01) return; if (s.few < 1 && s.head - u > 1.8) { star4(c, p[0], p[1], z * 0.36, now + i, "#e8d8ff", "#6a4ad8"); return; } s.glow(c, "#2a1470", p[0], p[1], 0.6 * z, 0.9 * on); put(c, p, 0, 1, () => { c.scale(1, 0.82); c.rotate(now * 2.4 + i); s.pic(c, "galaxy", 0, 0, z, 0, on); }); });
    };
  }, at(s, u) { s.bits({ shape: "circle", colors: ["#8a6af0", "#4ab0f8", "#ff7ac8", "#ffc81e"], n: 12, speed: [0.7, 2.4], gravity: 1, size: [0.02, 0.045], life: [0.55, 1] }, s.p(u, -0.53)); } },

  "Pocket Launch": { lies: true, needs: ["rocket"], play(s) {
    return (c, now) => {
      // one launch in four pictures: on the pad, lifting off, climbing, and clear of the tower
      const high = [0.56, 0.82, 1.08, 1.36] as const;
      const balls: [number, number, number][] = [], hot: [number, number, number][] = [], ships: { x: number; y: number; k: number; i: number; away: number }[] = [], away = E.in(s.bye);
      s.each(0.1, (u, i, k) => { const p = s.p(u, s.foot), near = Math.max(0, 1 - fromGap(u) * 2.4); balls.push([p[0], p[1] + Math.sin(now * 2.2 + i) * 0.012 - near * 0.03, (0.026 + s.r(i) * 0.012 + near * 0.085) * k]); });
      gaps(s, (u, i, _k, age) => { const b = s.stand(u), tall = high[i % 4]!, rise = E.out(clamp(age / 0.75)) * tall + Math.sin(now * 2.4 + i) * 0.02, left = 1 - s.gone(u), n = Math.round(tall * 12); for (let j = 0; j < n; j++) { const q = j / (n - 1), y = b[1] - q * (rise - 0.2); if (rise < 0.2) break; balls.push([b[0] + (j % 2 ? 1 : -1) * (0.022 + 0.02 * (1 - q)) + Math.sin(now * 3 - j * 0.7 + i) * 0.014, y, (0.1 - q * 0.042) * left]); if (q > 0.62) hot.push([b[0], y, 0.055 * (q - 0.35) * left * 1.6]); } ships.push({ x: b[0], y: b[1] - rise - away * 1.6, k: Math.min(1, age * 9), i, away }); });
      bank(c, balls, "#98a2bc", "#dfe4f0", "#ffffff", "#4a5470", 0.022);
      for (const [tone, z] of [["#ffb43a", 1], ["#ffe88a", 0.5]] as const) { c.fillStyle = tone; c.beginPath(); for (const [x, y, r] of hot) { c.moveTo(x + r * z, y); c.arc(x, y, r * z, 0, 7); } c.fill(); }
      for (const { x, y, k, i } of ships) { const on = k * leaving(s), burn = 0.85 + 0.15 * Math.sin(now * 60 + i); s.glow(c, "#ff8a1a", x, y + 0.2, 0.3, 0.6 * on); c.globalAlpha = on; put(c, [x, y], Math.PI, 1, () => flame(c, 0, -0.1, 0.19, 0.36 * burn * (1 + away), Math.sin(now * 37 + i) * 0.6)); c.globalAlpha = 1; s.pic(c, "rocket", x + Math.sin(now * 80 + i) * 0.005, y, 0.47, 0, on); }
    };
  }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffd05a", "#ff4a1a"], n: 11, speed: [1.2, 3.6], gravity: 7, size: [0.024, 0.042], life: [0.35, 0.65] }, s.stand(u + 0.5)); } },
  "Moonlet": { needs: ["moon"], play(s) {
    // a crescent hugs one side of every letter
    const crescent = (c: C, k: number) => { const far = 1.92 * k, r = 0.6; c.beginPath(); c.arc(0, 0, r, Math.PI - far / 1.5, Math.PI + far / 1.5); const y = Math.sin(far / 1.5) * r, x = -Math.cos(far / 1.5) * r, m = 0.34, R = Math.hypot(m - x, y); c.arc(m, 0, R, Math.PI + Math.atan2(y, m - x), Math.PI - Math.atan2(y, m - x), true); c.closePath(); };
    return (c, now) => {
      // a thread of stars goes from the foot of each to the top of the next
      const thread: Pt[] = []; s.stops((u, _i, k) => { if (k < 0.4) return; thread.push(s.p(u - 0.12, -0.58), s.p(u - 0.1, 0.6), s.p(u + 0.24, 0.55)); }); if (thread.length > 2) for (let n = 0; n < thread.length; n += 3) { const d = thread[n + 3], a = [thread[n + 1]!, thread[n + 2]!, ...(d ? [d] : [])]; line(c, a, "#c4ccff", 0.024, "#2c2c80", 0.016); }
      s.stops((u, i, k) => put(c, s.p(u, 0), s.way + Math.sin(now * 1.8 + i) * 0.05, 1, () => { const q = Math.min(1, k) * (1 - s.gone(u)); if (q < 0.05) return; s.glow(c, "#6a7af0", -0.42, 0, 0.42 * q, 0.55); crescent(c, q); paint(c, "#ffd86a", 0.024, "#4a3a98"); c.save(); crescent(c, q); c.clip(); c.fillStyle = "#fff4c0"; c.beginPath(); c.arc(-0.035, -0.03, 0.572, 0, 7); c.arc(0.3, 0, 0.8, 0, 7, true); c.fill("evenodd"); c.fillStyle = "#e0a83a"; for (const [a, z, r] of [[2.75, 0.55, 0.024], [3.2, 0.53, 0.032], [3.62, 0.56, 0.02]] as const) { c.beginPath(); c.arc(Math.cos(a) * z, Math.sin(a) * z, r, 0, 7); c.fill(); } c.restore(); }), 0.5);
      const run = (now * 2.4) % (s.last * 3 + 5); s.each(1 / 3, (u, i, k) => { const n = Math.floor(u + 0.5), f = ((i % 3) + 3) % 3, p = f === 0 ? s.p(n - 0.12, 0.6) : f === 1 ? s.p(n + 0.24, 0.55) : s.p(n + 0.5, -0.03), lit = Math.exp(-((run - i) ** 2) * 2); star4(c, p[0], p[1], (f === 1 ? 0.12 : 0.085) * k * (1 + lit * 0.5), Math.sin(now + i) * 0.2, lit > 0.4 ? "#ffffff" : "#ffeaa0", "#4a4ab0"); }, -0.3);
      const h = s.p(Math.max(-0.2, s.head) + 0.02, 0), p: Pt = [h[0], h[1] - E.in(s.bye) * 0.5 + Math.sin(now * 2.4) * 0.03], on = leaving(s), z = E.back(clamp(s.t / 0.25)); s.glow(c, "#5a6af0", p[0], p[1], 0.5 * z, 0.75 * on); s.pic(c, "moon", p[0], p[1], 0.46 * z, Math.sin(now * 2) * 0.16, on);
      const a = now * 3.6, o: Pt = [p[0] + Math.cos(a) * 0.32, p[1] + Math.sin(a) * 0.17]; c.globalAlpha = on; star4(c, o[0], o[1], 0.065 * z, now * 3, "#ffffff", "#4a4ab0"); c.globalAlpha = 1;
    };
  }, at(s, u) { s.bits({ shape: "glint", colors: ["#7a8af0", "#ffd86a", "#b4bcff"], n: 11, speed: [0.6, 2], gravity: 0.8, size: [0.028, 0.055], life: [0.55, 1] }, s.p(u - 0.4, 0)); } }
};
