// What each typing trail is made of (trail-stage.ts plays them; the epic and legendary ones are in trail-grand.ts). Each is
// one thing that runs along the word, never the same puff on every square: it grows as the letters are typed. The rarer
// it is, the more there is to it: a common one is a line with something on it, an uncommon one something that flows,
// grows or burns, a rare one a bigger thing with something moving along it.
import type { C, Pt, SceneOf, Strand } from "./trail-stage";
import { ball, bank, clamp, crown, E, flame, flower, jag, leaf, lerp, letterOf, line, paint, petal, pick, seg, star4, stripes, taper } from "./trail-art";
import { GRAND } from "./trail-grand";

const UP = -Math.PI / 2, TAU = Math.PI * 2;
/** something that travels fades in, and goes with the last of the trail */
const leaving = (s: Strand) => Math.min(1, s.t * 9, (1 - s.bye) * 3);
/** hangs down between the letters like a string of lights */
const swag = (u: number, sag = 0.13) => { const f = u + 0.5 - Math.floor(u + 0.5); return -0.58 + sag * 4 * f * (1 - f); };
/** an outlined shape through points */
const shape = (c: C, pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };

export const SCENES: Record<string, SceneOf> = {
  // ---- common ----
  // a gold thread that sews round the letters, with a star at every stitch
  "Sparkle": { play(s) { const lane = (u: number) => s.weave(u); return (c, now) => {
    line(c, s.path(lane), "#ffd23f", 0.03, "#b0700a", 0.016);
    s.each(0.5, (u, i, k) => { const p = s.on(lane, u); star4(c, p[0], p[1], (i % 2 ? 0.1 : 0.17) * k * (0.82 + 0.18 * Math.sin(now * 6 - u * 4)), now * 0.8 + i, i % 2 ? "#fff3b8" : "#ffd23f", "#b0700a"); }, -0.5);
    const p = s.on(lane, s.head); star4(c, p[0], p[1], 0.2 * leaving(s), now * 4, "#fffbe0", "#b0700a");
  }; }, at(s, u) { s.bits({ shape: "glint", colors: ["#f0a818", "#ffd23f"], n: 4, speed: [0.6, 1.8], gravity: 3, size: [0.02, 0.035] }, s.on(q => s.weave(q), u)); } },
  // something small ran along the foot of the word, and the dust hangs in one long cloud
  "Dust": { play(s) { return (c, now) => {
    const balls: [number, number, number][] = [];
    s.each(0.125, (u, i, k, age) => { const p = s.p(u, 0.5), soft = 1 + Math.exp(-age * 5) * 0.55; balls.push([p[0] + Math.sin(now * 1.4 + i) * 0.015, p[1] - s.r(i) * 0.05 - Math.exp(-age * 5) * 0.05, (0.06 + s.r(i, 1) * 0.055) * k * soft]); });
    c.globalAlpha = 0.95; bank(c, balls, "#a8875a", "#cdb084", "#eadcc0", "#8a6a42", 0.016);
    c.globalAlpha = 1; c.fillStyle = "#8a6a42"; c.beginPath(); s.each(0.21, (u, i, k) => { const p = s.p(u, 0.36 - s.r(i, 2) * 0.05 + Math.sin(now * 2 + i * 2) * 0.03), r = 0.014 * k; c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); }); c.fill();
  }; }, at(s, u) { s.bits({ shape: "circle", colors: ["#a8875a", "#c8a878"], n: 6, angle: UP, spread: 1.1, speed: [0.8, 2], gravity: 8, size: [0.015, 0.03], life: [0.3, 0.5] }, s.p(u, 0.44)); } },
  // a breeze that winds between the letters, carrying leaves
  "Leaf Litter": { play(s) { const lane = (u: number) => s.weave(u, 0.46); return (c, now) => {
    c.globalAlpha = 0.75; for (const [o, w] of [[-0.05, 0.028], [0.05, 0.02]] as Pt[]) line(c, s.path(u => lane(u) + o + Math.sin(u * 6 - now * 4) * 0.025), "#8ac47a", w, null); c.globalAlpha = 1;
    s.each(0.21, (u, i, k) => { const q = u + Math.sin(now * 2.2 + i) * 0.03, p = s.on(lane, q); leaf(c, p[0], p[1] + Math.sin(now * 3 + i * 2) * 0.03, 0.2 * k, s.turn(lane, u) + Math.sin(now * 2.6 + i * 1.7) * 0.6 + (i % 2 ? 0.5 : -0.5), i % 3 ? "#4fb04a" : "#8ad05a", "#d8f4a8", 0.4); });
  }; } },
  // a string of autumn leaves hung from square to square
  "Autumn Bits": { needs: ["leafAutumn", "maple"], play(s) { return (c, now) => {
    line(c, s.path(u => swag(u)), "#8a6a48", 0.028, "#4a3420", 0.012);
    s.each(0.25, (u, i, k) => { const p = s.on(q => swag(q), u), a = Math.sin(now * 3 + i * 1.3) * 0.28; s.pic(c, i % 2 ? "maple" : "leafAutumn", p[0] - Math.sin(a) * 0.09, p[1] + 0.08, (i % 2 ? 0.29 : 0.24) * k, a + (i % 2 ? 0 : 2.4)); }, -0.375);
  }; } },
  // one wet stroke of ink under the word, that blots and runs
  "Ink Drops": { play(s) { const lane = (u: number) => 0.47 + Math.sin(u * 2.3) * 0.025; return (c) => {
    const pts = s.path(lane), ink = "#3d3dcc", rim = "#8080f2";
    const drops: [number, number, number, number][] = []; s.each(0.31, (u, i, k, age) => { const p = s.on(lane, u); drops.push([p[0], p[1], 0.022 + s.r(i) * 0.014, (0.06 + s.r(i, 1) * 0.16) * E.out(clamp(age / 0.8)) * Math.min(1, k)]); }, -0.4);
    const blots: [number, number, number][] = []; s.stops((u, i, k) => { const p = s.on(lane, u + (s.r(i) - 0.5) * 0.5); for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + i, far = (0.07 + s.r(i * 9 + j) * 0.05) * k; blots.push([p[0] + Math.cos(a) * far, p[1] + Math.sin(a) * far * 0.8, (0.022 + s.r(i * 7 + j, 2) * 0.02) * k]); } blots.push([p[0], p[1], 0.095 * k]); });
    for (const [tone, more] of [[rim, 0.018], [ink, 0]] as const) { line(c, pts, tone, 0.07 + more * 2, null); c.beginPath(); for (const [x, y, w, l] of drops) { c.roundRect(x - w - more, y, w * 2 + more * 2, l + more, w + more); c.moveTo(x + w * 1.35 + more, y + l); c.arc(x, y + l, w * 1.35 + more, 0, 7); } for (const [x, y, r] of blots) { if (r <= 0) continue; c.moveTo(x + r + more, y); c.arc(x, y, r + more, 0, 7); } c.fill(); c.fillStyle = tone; c.fill(); }
    line(c, s.path(u => lane(u) - 0.018), "#a8a8ff", 0.012, null);
  }; }, at(s, u) { s.bits({ shape: "circle", colors: ["#3d3dcc", "#6464e0"], n: 5, speed: [0.8, 2.2], gravity: 7, size: [0.015, 0.035], life: [0.3, 0.5] }, s.p(u, 0.46)); } },
  // gold dust poured along the word: it streams between the letters
  "Gold Dust": { play(s) { const lane = (u: number) => s.weave(u, 0.46); return (c, now) => {
    for (const q of [-0.4, 0]) { const p = s.on(lane, s.head + q); if (s.head + q > s.tail) s.glow(c, "#ffc81e", p[0], p[1], 0.28, 0.5 * leaving(s)); }
    c.globalAlpha = 0.35; line(c, s.path(lane), "#f0a010", 0.1, null); c.globalAlpha = 1;
    s.each(0.085 / Math.max(0.75, s.few), (u, i, k) => {
      // (the flakes drift on toward the front, and start again)
      const q = Math.min(s.head, u + ((now * 0.5 + s.r(i)) % 1) * 0.12), p = s.on(lane, q), r = (0.026 + s.r(i, 1) * 0.024) * k, a = now * (4 + s.r(i, 2) * 5) + i;
      c.save(); c.translate(p[0] + (s.r(i, 3) - 0.5) * 0.13, p[1] + (s.r(i, 4) - 0.5) * 0.13); c.rotate(a * 0.4); c.scale(1, Math.abs(Math.sin(a)) * 0.8 + 0.2); c.beginPath(); c.moveTo(-r, 0); c.lineTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.closePath(); paint(c, pick(["#ffce2e", "#f0a010", "#ffe88a"], i), 0.009, "#8a4f04"); c.restore(); });
  }; }, at(s, u) { s.bits({ shape: "glint", colors: ["#ffce2e", "#f0a010"], n: 5, speed: [0.4, 1.5], gravity: 4, size: [0.018, 0.032], life: [0.4, 0.7] }, s.on(q => s.weave(q), u)); } },
  // mist that drifts through the word in one long scarf
  "Lilac Mist": { play(s) { return (c, now) => {
    const lane = (o: number) => (u: number) => s.weave(u, 0.42) + Math.sin(u * 4 - now * 2.6 + o) * 0.06;
    s.each(0.17, (u, i, k) => { const p = s.on(lane(0), u); s.glow(c, i % 3 ? "#a06ae8" : "#c89af8", p[0], p[1], 0.21 * k, 0.55); });
    for (const [o, tone, w, a] of [[0, "#8a5ad8", 0.075, 0.5], [1.4, "#b48af0", 0.05, 0.85], [2.6, "#eadcff", 0.024, 0.95]] as const) { c.globalAlpha = a; taper(c, s.path(lane(o)), tone, w * 1.4); } c.globalAlpha = 1;
  }; } },

  // ---- uncommon ----
  // a paper streamer that unrolls in curls, a new color on every square
  "Confetti": { needs: ["party"], reach: 0.45, play(s) { const tones = ["#f0384a", "#ffb81e", "#35b85a", "#2a94ee", "#a04ad8", "#ff6ab8"], darks = ["#8a1420", "#a86a08", "#1a6a30", "#14548e", "#5a1f80", "#a82a6a"]; return (c, now) => {
    const lane = (u: number): Pt => { const a = u * 15 - now * 1.2; return [u + Math.cos(a) * 0.05, -0.52 + Math.sin(a) * 0.115]; };
    for (let q = Math.floor(s.tail); q <= s.head; q += 0.5) { const i = Math.round(q * 2 + 2); line(c, s.path(lane, q, q + 0.5, 0.03), pick(tones, i), 0.055, pick(darks, i), 0.014); }
    s.each(0.2, (u, i, k) => { const p = s.p(u, (i % 2 ? 0.5 : -0.42) + Math.sin(now * 3 + i) * 0.05 + (i % 2 ? (s.r(i) - 0.5) * 0.12 : 0)), a = now * (3 + s.r(i) * 4) + i; c.save(); c.translate(p[0], p[1]); c.rotate(a * 0.5); c.scale(1, Math.abs(Math.sin(a)) * 0.8 + 0.2); c.fillStyle = pick(tones, i * 5 + 1); c.fillRect(-0.035 * k, -0.022 * k, 0.07 * k, 0.044 * k); c.restore(); });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#f0384a", "#ffb81e", "#35b85a", "#2a94ee", "#a04ad8"], n: 9, angle: UP, spread: 0.9, speed: [1.8, 4], gravity: 9, drag: 2, size: [0.035, 0.065], life: [0.5, 0.85] }, s.p(u, -0.5)); } },
  // bubbles that cling together in a string, and pop one after another
  "Bubbles": { needs: ["bubble"], play(s) { return (c, now) => {
    s.each(0.165, (u, i, _k, age) => { const g = E.back(clamp(age / 0.24)), out = s.gone(u), p = s.p(u, -0.5 + Math.sin(i * 2.1) * 0.08 + Math.sin(now * 2.4 + i) * 0.025), size = 0.17 + s.r(i) * 0.16, w = 1 + Math.sin(now * 7 + i) * 0.04;
      if (out < 0.35) { if (i % 2) s.glow(c, "#4ab4f0", p[0], p[1], size * 0.6, 0.35); s.pic(c, "bubble", p[0], p[1], size * g * (1 + out * 0.5), 0, 1, w, 2 - w); }
      else if (out < 1) { const k = (out - 0.35) / 0.65; c.globalAlpha = 1 - k; c.beginPath(); for (let a = 0; a < 6; a++) { const q = a / 6 * TAU + i, r = size * (0.4 + k * 0.35); c.moveTo(p[0] + Math.cos(q) * r * 0.75, p[1] + Math.sin(q) * r * 0.75); c.lineTo(p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r); } c.strokeStyle = "#3a9ae0"; c.lineWidth = 0.025; c.stroke(); c.globalAlpha = 1; }
    }, undefined, 9);
  }; }, at(s, u) { s.bits({ shape: "bubble", colors: ["#a8dcff", "#d0f0ff"], n: 4, angle: UP, spread: 0.5, speed: [0.4, 1.1], gravity: -0.8, size: [0.03, 0.06], life: [0.6, 1], jitter: 0.25 }, s.p(u, -0.6)); } },
  // an oak branch that grows over the word, with acorns that swing from it
  "Acorns": { needs: ["acorn"], play(s) { const lane = (u: number) => -0.57 + Math.sin(u * 4.1) * 0.035; return (c, now) => {
    const pts = s.path(lane); line(c, pts, "#8a5a34", 0.07, "#3a2416", 0.022); line(c, s.path(u => lane(u) - 0.018), "#b8824e", 0.018, null);
    s.each(0.25, (u, i, k) => { const p = s.on(lane, u), side = i % 2 ? 1 : -1; if (i % 4 !== 1) for (const o of [-0.35, 0.35]) leaf(c, p[0], p[1], 0.17 * k, UP * side * 0.6 + o + s.way + Math.sin(now * 2.4 + i) * 0.1, i % 3 ? "#5aa83e" : "#c88a2a", "#e0f0a8", 0.46); }, -0.375);
    s.stops((u, i, k, age) => { const p = s.on(lane, u + (i % 2 ? 0.16 : -0.1)), a = Math.sin(now * 3.4 + i) * 0.16 + Math.sin(age * 16) * Math.exp(-age * 4) * 0.7; line(c, [p, [p[0] - Math.sin(a) * 0.1, p[1] + 0.1]], "#5a3a20", 0.022, null); s.pic(c, "acorn", p[0] - Math.sin(a) * 0.17, p[1] + 0.17, 0.27 * k, a); });
  }; } },
  // fireflies strung along a line of light, that glow one after another
  "Fireflies": { play(s) { return (c, now) => {
    const lane = (u: number) => s.weave(u, 0.45) + Math.sin(u * 5 + now * 1.6) * 0.03;
    c.globalAlpha = 0.6; line(c, s.path(lane), "#a8c81e", 0.05, null); c.globalAlpha = 1; line(c, s.path(lane), "#f4ff9a", 0.018, null);
    s.each(0.5, (u, i, k) => { const q = s.on(lane, u), x = q[0] + Math.cos(now * 2.6 + i * 2) * 0.05, y = q[1] + Math.sin(now * 3.4 + i * 1.7) * 0.045, beat = 0.5 + 0.5 * Math.max(0, Math.sin(now * 4.4 - u * 2.4)); s.glow(c, "#b4e01e", x, y, 0.27 * k * (0.7 + beat * 0.5), 0.45 + beat * 0.5);
      c.save(); c.translate(x, y); c.scale(1.3 * k, 1.3 * k); const flap = Math.sin(now * 70 + i) * 0.4; c.fillStyle = "rgba(190,215,235,.9)"; for (const o of [-1, 1]) { c.beginPath(); c.ellipse(o * 0.05, -0.05, 0.07, 0.027, o * (-0.5 + flap), 0, 7); c.fill(); }
      c.beginPath(); c.ellipse(0, -0.012, 0.032, 0.052, 0, 0, 7); c.fillStyle = "#3a2a22"; c.fill(); c.beginPath(); c.ellipse(0, 0.04, 0.038, 0.048, 0, 0, 7); c.fillStyle = beat > 0.6 ? "#fbffb0" : "#d8f03a"; c.fill(); c.restore(); }, -0.25);
  }; } },
  // a neon tube bent round every letter, with a light that runs through it
  "Neon Dots": { play(s) { const tones = ["#ff2e9a", "#12c8f0", "#1fd06a"], lane = (u: number) => s.weave(u, 0.48); return (c, now) => {
    for (let q = -1; q <= s.head; q++) { const pts = s.path(lane, q + 0.5, q + 1.5, 0.05), tone = pick(tones, q + 1); if (pts.length < 2) continue; c.globalAlpha = 0.28; line(c, pts, tone, 0.2, null); c.globalAlpha = 1; line(c, pts, tone, 0.08, null); line(c, pts, "#ffffff", 0.026, null); }
    const span = Math.max(0.5, s.head - s.tail), at = s.tail + (now * 2.4) % (span + 0.6); for (let j = 0; j < 4; j++) { const u = at - j * 0.07; if (u > s.tail && u < s.head) { const p = s.on(lane, u); s.glow(c, "#ffffff", p[0], p[1], 0.2 - j * 0.03, 0.9 - j * 0.2); } }
    s.each(1, (u, i, k) => { const p = s.on(lane, u); ball(c, p[0], p[1], 0.075 * k, "#ffffff", pick(tones, i), 0.02); }, -0.5);
  }; } },
  // frost that creeps along the line and branches out like ferns
  "Frost": { play(s) { const lane = (u: number) => -0.5 + Math.sin(u * 7) * 0.02; return (c, now) => {
    const main = s.path(lane), arms: [Pt, Pt][] = [];
    s.each(0.125, (u, i, k) => { const p = s.on(lane, u), side = i % 2 ? 1 : -1, a = s.way + side * 1.0, L = (0.13 + s.r(i) * 0.12) * Math.min(1, k), end: Pt = [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L]; arms.push([p, end]); for (const w of [0.4, 0.7]) for (const o of [-0.75, 0.75]) { const x = p[0] + Math.cos(a) * L * w, y = p[1] + Math.sin(a) * L * w, l = L * 0.42 * (1.1 - w); arms.push([[x, y], [x + Math.cos(a + o) * l, y + Math.sin(a + o) * l]]); } }, -0.45, 0.45);
    for (const [tone, w] of [["#2f86d0", 0.05], ["#e4f6ff", 0.02]] as const) { line(c, main, tone, w * 1.35, null); c.beginPath(); for (const [a, b] of arms) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.strokeStyle = tone; c.lineWidth = w; c.stroke(); }
    s.each(0.5, (u, i, k) => { const p = s.on(lane, u); star4(c, p[0], p[1], 0.1 * k * Math.max(0, Math.sin(now * 3 + i * 2)), 0, "#ffffff", "#4a9ae0"); });
  }; }, at(s, u) { s.bits({ shape: "flake", colors: ["#6ab8f0", "#a8dcff"], n: 4, speed: [0.3, 1], gravity: 1.4, size: [0.05, 0.08], life: [0.6, 1] }, s.p(u, -0.5)); } },
  // one long weld, that's white at the torch and cools to steel behind it
  "Welding": { reach: 0.5, play(s) { const cool = ["#fff6c8", "#ffe07a", "#ffb02e", "#f07010", "#c03a10", "#7a4038", "#6a6a78", "#8a90a0"]; return (c, now) => {
    line(c, s.path(0.5), "#3a3a46", 0.13, null);
    s.each(0.075, (u, i, k, age) => { const p = s.p(u, 0.5), hot = Math.min(7, age * 6.5), a = cool[Math.floor(hot)]!; c.beginPath(); c.ellipse(p[0], p[1], 0.055 * Math.min(1, k), 0.062 * Math.min(1, k), s.way, 0, 7); c.fillStyle = a; c.fill(); c.lineWidth = 0.012; c.strokeStyle = hot > 5 ? "#4a4a58" : "#a8300a"; c.beginPath(); c.arc(p[0], p[1], 0.05 * Math.min(1, k), s.way - 1.2, s.way + 1.2); c.stroke(); if (hot < 4 && i % 2) s.glow(c, "#ff8a1a", p[0], p[1], 0.2, 0.5 * (1 - hot / 4)); });
    if (!s.bye && s.head < s.last + 0.49) { const p = s.p(s.head, 0.5), f = 0.85 + 0.15 * Math.sin(now * 50); s.glow(c, "#ff9a2a", p[0], p[1], 0.42 * f, 0.8); s.glow(c, "#8ac4ff", p[0], p[1], 0.24 * f, 0.8); c.beginPath(); c.arc(p[0], p[1], 0.07, 0, 7); c.fillStyle = "#fff"; c.fill(); s.bits({ shape: "spark", colors: ["#ff9a1e", "#ffc83a", "#f06010"], n: 1, angle: UP, spread: 1.4, speed: [1.2, 3.4], gravity: 11, size: [0.02, 0.036], life: [0.25, 0.55] }, p); }
  }; } },
  // rain runs along the foot of the word in a little stream
  "Raindrops": { needs: ["drop"], play(s) { return (c, now) => {
    const lane = (o: number) => (u: number) => 0.48 + o + Math.sin(u * 8 - now * 7) * 0.02;
    line(c, s.path(lane(0)), "#4ab0f4", 0.1, "#1f6cc0", 0.02); line(c, s.path(lane(0.012)), "#8ad4ff", 0.045, null);
    s.each(0.22, (u, i, k) => { const q = u + ((now * 0.7 + s.r(i)) % 1) * 0.22; if (q < s.head - 0.05) { const a = s.on(lane(-0.02), q), b = s.on(lane(-0.02), q + 0.06); line(c, [a, b], "#ffffff", 0.016 * k, null); } });
    // drops keep falling into it, and splash
    s.each(0.5, (u, i, k, age) => { const T = 1.15, w = age - 0.1 + s.r(i) * 0.3, q = ((w % T) + T) % T, p = s.p(u, 0.44); if (w < 0 || k < 0.6) return; if (q < 0.2) s.pic(c, "drop", p[0], p[1] - 0.05 - (1 - (q / 0.2) ** 2) * 0.85, 0.24, 0, Math.min(1, q * 14), 0.84, 1.16); else if (q < 0.6) { const e = (q - 0.2) / 0.4; c.globalAlpha = Math.min(1, (1 - e) * 2.4); crown(c, p[0], p[1], 0.2, e, "#6cc4ff", "#1f6cc0"); c.globalAlpha = 1; } }, -0.25);
  }; } },
  // a stave that runs along the word, and the tune on it
  "Music Notes": { needs: ["note", "notes"], play(s) { return (c, now) => {
    const wave = (u: number) => Math.sin(u * 3.2 - now * 4) * 0.035, row = (l: number) => (u: number) => -0.64 + l * 0.068 + wave(u);
    for (let l = 0; l < 5; l++) line(c, s.path(row(l)), "#7a6ac8", 0.017, null);
    s.each(1, (u, _i, k) => line(c, [s.on(row(0), u), s.on(row(4), u)], "#7a6ac8", 0.017 * k, null), -0.5);
    s.each(0.5, (u, i, k) => { const p = s.on(row([3, 1, 2, 0, 2, 4][i % 6]!), u), hop = Math.max(0, Math.sin(now * 6 - u * 2.6)) ** 2 * 0.09; s.pic(c, i % 3 === 1 ? "notes" : "note", p[0], p[1] - 0.06 - hop, 0.3 * k * (1 + hop), Math.sin(now * 6 - i) * 0.12); }, -0.25);
  }; } },

  // ---- rare ----
  // two ropes of petals that twist round each other
  "Petals": { play(s) { return (c, now) => {
    const lane = (o: number) => (u: number) => -0.5 + Math.sin(u * 5.5 - now * 1.8 + o) * 0.12;
    for (const o of [0, Math.PI]) line(c, s.path(lane(o)), "#f0a0c0", 0.022, null);
    s.each(0.1 / Math.max(0.8, s.few), (u, i, k) => { const o = i % 2 ? 0 : Math.PI, l = lane(o), p = s.on(l, u), deep = Math.cos(u * 5.5 - now * 1.8 + o), z = 0.17 * k * (0.85 + deep * 0.2); c.save(); c.translate(p[0], p[1]); c.rotate(s.turn(l, u) + (s.r(i) - 0.5) * 1.5 + Math.sin(now * 3 + i) * 0.2); c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(now * 2 + i))); c.translate(-z / 2, 0); petal(c, z, z * 0.85, pick(["#ff9ac0", "#ffc4d8", "#ff7aa8"], i), "#f0588a"); c.restore(); });
  }; }, at(s, u) { s.bits({ shape: "petal", colors: ["#ff9ac0", "#ffc4d8"], n: 4, speed: [0.5, 1.5], gravity: 2, size: [0.05, 0.08], life: [0.7, 1.1] }, s.p(u, -0.5)); } },
  // snow settles along the whole word, with icicles under it
  "Snow": { play(s) { const top = (u: number) => -0.585 - Math.abs(Math.sin(u * 4.3)) * 0.07 - Math.abs(Math.sin(u * 2.1 + 1)) * 0.03; return (c, now) => {
    const near = (u: number) => clamp((s.head - u) * 5) * clamp((u - s.tail) * 5), up = s.path(u => lerp(-0.47, top(u), near(u)), undefined, undefined, 0.05); if (up.length < 2) return;
    if (!s.down) { const tips: [number, number, number][] = []; s.each(0.17, (u, i, k) => { const p = s.p(u, -0.46), l = (0.07 + s.r(i) * 0.12) * Math.min(1, k); tips.push([p[0], p[1], l]); }); for (const [tone, more] of [["#4a8ac8", 0.014], ["#d4eeff", 0]] as const) { c.beginPath(); for (const [x, y, l] of tips) { c.moveTo(x - 0.03 - more, y - 0.02); c.lineTo(x, y + l + more * 1.6); c.lineTo(x + 0.03 + more, y - 0.02); } c.fillStyle = tone; c.fill(); } }
    const all = [...up, ...s.path(u => -0.44 + Math.sin(u * 9) * 0.018).reverse()]; shape(c, all); paint(c, "#ffffff", 0.02, "#6a94c8"); line(c, s.path(u => -0.475 + Math.sin(u * 9) * 0.014, s.tail + 0.05, s.head - 0.05), "#c4dcf4", 0.045, null);
    s.each(0.36, (u, i, k) => { const p = s.on(q => top(q) + 0.05, u); star4(c, p[0], p[1], 0.07 * k * Math.max(0, Math.sin(now * 3.4 + i * 2.2)), 0, "#ffffff", "#6ab0f0"); });
  }; }, at(s, u) { s.bits({ shape: "flake", colors: ["#8ac4f0", "#c4e4ff"], n: 7, angle: UP, spread: 1.4, speed: [0.8, 2.2], gravity: 3, size: [0.05, 0.09], life: [0.6, 1] }, s.p(u, -0.6)); } },
  // a pixel snake that slithers round the letters, eating as it goes
  "Pixels": { reach: 0.3, play(s) { const lane = (u: number): Pt => { const f = u + 0.5 - Math.floor(u + 0.5), n = Math.round(u - 0.0001), side = n % 2 ? -1 : 1; return f < 0.12 ? [n - 0.5, lerp(0, side * 0.48, f / 0.12)] : f > 0.88 ? [n + 0.5, lerp(side * 0.48, 0, (f - 0.88) / 0.12)] : [n - 0.5 + (f - 0.12) / 0.76, side * 0.48]; }; return (c, now) => {
    const g = 0.125, seen = new Set<number>(), body: Pt[] = []; for (const p of s.path(lane, undefined, undefined, 0.03)) { const x = Math.round(p[0] / g), y = Math.round(p[1] / g), id = x * 99 + y; if (!seen.has(id)) { seen.add(id); body.push([x * g, y * g]); } }
    const z = g / 2, wave = Math.floor(now * 10); c.fillStyle = "#123a24"; for (const [x, y] of body) c.fillRect(x - z - 0.018, y - z - 0.018, g + 0.036, g + 0.036);
    body.forEach(([x, y], i) => { c.fillStyle = (i + wave) % 6 < 2 ? "#a8f06a" : i % 2 ? "#3ac85a" : "#2fb04e"; c.fillRect(x - z, y - z, g, g); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x - z, y - z, g, g * 0.25); });
    const h = body[body.length - 1]; if (h) { const q = g * 0.85; c.fillStyle = "#123a24"; c.fillRect(h[0] - q - 0.02, h[1] - q - 0.02, q * 2 + 0.04, q * 2 + 0.04); c.fillStyle = "#4ae06a"; c.fillRect(h[0] - q, h[1] - q, q * 2, q * 2); c.fillStyle = "#fff"; c.fillRect(h[0] - 0.07, h[1] - 0.07, 0.055, 0.055); c.fillRect(h[0] + 0.02, h[1] - 0.07, 0.055, 0.055); c.fillStyle = "#111"; c.fillRect(h[0] - 0.045, h[1] - 0.05, 0.03, 0.03); c.fillRect(h[0] + 0.045, h[1] - 0.05, 0.03, 0.03); if (wave % 6 < 2) { c.fillStyle = "#ff3a5a"; c.fillRect(h[0] - 0.02, h[1] + q, 0.04, 0.09); } }
  }; }, at(s, u) { s.bits({ shape: "pixel", colors: ["#ff3ca0", "#ffe14a", "#3ac8f0"], n: 7, speed: [1, 2.4], gravity: 5, size: [0.03, 0.045], life: [0.3, 0.5] }, s.p(u, u % 2 ? -0.48 : 0.48)); } },
  // a cherry branch that blossoms as it grows
  "Blossoms": { play(s) { const lane = (u: number) => -0.52 + Math.sin(u * 3.3) * 0.05; return (c, now) => {
    line(c, s.path(lane), "#6a4034", 0.06, "#2f1a18", 0.02);
    s.each(0.33, (u, i, k) => { const p = s.on(lane, u), a = s.way + (i % 2 ? 0.9 : -0.9), q = Math.min(1, k) * 0.17, e: Pt = [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; line(c, [p, e], "#6a4034", 0.03, "#2f1a18", 0.012); ball(c, e[0], e[1], 0.042 * k, "#ff9ac0", "#e0588a", 0.014); }, -0.4);
    s.each(0.5, (u, i, k, age) => { const p = s.on(lane, u), big = i % 2 === 1; c.save(); c.translate(p[0], p[1]); c.rotate(i + Math.sin(now * 2 + i) * 0.12); c.scale(Math.min(1, k), Math.min(1, k)); flower(c, big ? 0.19 : 0.135, clamp((age - 0.05) / 0.5), pick(["#ffd4e4", "#ffb4d0", "#ff9ec4"], i), "#f0588a", "#ffd23f"); c.restore(); }, -0.5);
  }; }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffb4d0", "#ffd4e4"], n: 3, speed: [0.3, 0.9], gravity: 1.6, size: [0.045, 0.075], life: [0.8, 1.3] }, s.p(u, -0.45)); } },
  // a clover chain, each stem looped through the last
  "Lucky Clovers": { play(s) { const lane = (u: number): Pt => { const a = (u + 0.5) * TAU; return [u - Math.sin(a) * 0.1, -0.5 - Math.cos(a) * 0.1]; }; return (c, now) => {
    line(c, s.path(lane, undefined, undefined, 0.035), "#4fa83e", 0.045, "#1f5a24", 0.018);
    s.each(0.5, (u, i, _k, age) => { const p = s.on(lane, u), lucky = i % 2 === 1, n = lucky ? 4 : 3, r = lucky ? 0.62 : 0.4, out = 1 - s.gone(u); c.save(); c.translate(p[0], p[1]); c.rotate(Math.sin(now * 2.2 + i) * 0.16 + i); c.scale(r * out, r * out);
      for (let j = 0; j < n; j++) { const q = E.back(seg(age, 0.04 + j * 0.06, 0.24 + j * 0.06)); if (q <= 0.02) continue; c.save(); c.rotate(j * TAU / n); c.scale(q, q); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.1, -0.3, 0.38, -0.26, 0.31, -0.02); c.bezierCurveTo(0.38, 0.26, 0.1, 0.3, 0, 0); c.closePath(); paint(c, lucky ? "#4fc04a" : "#7ad05a", 0.035, "#1f5a24"); c.beginPath(); c.moveTo(0.05, 0); c.lineTo(0.24, 0); c.strokeStyle = "#c4f4a8"; c.lineWidth = 0.035; c.stroke(); c.restore(); } c.restore();
      if (lucky) star4(c, p[0] + 0.16, p[1] - 0.12, 0.08 * Math.max(0, Math.sin(now * 3 + i)) * out, 0, "#fff3a8", "#a8780a"); }, -0.5);
  }; } },
  // a candy cane that twists between the letters, hung with sweets
  "Sweet Tooth": { needs: ["lolly", "candy"], play(s) { const lane = (u: number) => s.weave(u, 0.46); return (c, now) => {
    const pts = s.path(lane, undefined, undefined, 0.04); line(c, pts, "#ffffff", 0.11, "#8a1a3a", 0.022); stripes(c, pts, "#f0384a", 0.11, 0.13, now * 0.25, 0.55, 0.42); line(c, s.path(u => lane(u) - 0.02), "rgba(255,255,255,.7)", 0.018, null);
    s.stops((u, i, k) => { const p = s.on(lane, u), a = Math.sin(now * 3 + i * 1.6) * 0.22; s.pic(c, i % 2 ? "lolly" : "candy", p[0], p[1], (i % 2 ? 0.4 : 0.36) * k, a); });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#ff5a9a", "#3ac8f0", "#ffd23f", "#8ae05a"], n: 7, speed: [0.9, 2.6], gravity: 8, size: [0.022, 0.04], life: [0.4, 0.7] }, s.on(q => s.weave(q), u)); } },
  // a lemon that rolls along the word and leaves its peel behind it in one long curl
  "Little Lemons": { needs: ["lemon"], reach: 0.1, play(s) { return (c, now) => {
    const f = 11, lane = (u: number) => -0.5 + Math.sin(u * f) * 0.13, run = (front: boolean) => { for (let j = Math.floor((s.tail * f / Math.PI) - 0.5); j * Math.PI / f <= s.head + 0.3; j++) { const a = (j - 0.5) * Math.PI / f, b = (j + 0.5) * Math.PI / f; if (((j % 2) + 2) % 2 === (front ? 0 : 1)) { const pts = s.path(lane, a, b, 0.035); if (pts.length > 1) { line(c, pts, front ? "#ffd81e" : "#fff6c8", front ? 0.085 : 0.06, front ? "#b07a08" : "#d0b060", 0.016); if (front) line(c, pts, "#ffee7a", 0.022, null); } } } };
    run(false); run(true);
    s.each(0.5, (u, i, k) => { const p = s.p(u, i % 2 ? 0.46 : -0.36), y = p[1] + Math.sin(now * 3 + i) * 0.02, r = 0.028 * k; c.beginPath(); c.moveTo(p[0], y - r * 1.9); c.quadraticCurveTo(p[0] + r * 1.5, y, p[0], y + r); c.quadraticCurveTo(p[0] - r * 1.5, y, p[0], y - r * 1.9); paint(c, "#ffe23a", 0.012, "#c08a0a"); });
    const p = s.p(Math.max(-0.3, s.head), -0.6); s.pic(c, "lemon", p[0], p[1] - E.in(s.bye) * 0.4, 0.5, s.head * 4.5, leaving(s));
  }; }, at(s, u) { s.bits({ shape: "drop", colors: ["#ffd81e", "#ffec7a"], n: 6, angle: UP, spread: 1.2, speed: [1.2, 3], gravity: 9, size: [0.03, 0.055], life: [0.35, 0.6] }, s.p(u, -0.5)); } },
  "Seashells": { needs: ["shell", "oyster"], play(s) {
    // the tide runs along the foot of the word, and turns shells up as it goes
    return (c, now) => {
      const run = (o: number, amp: number, f: number, v: number) => (u: number) => 0.47 + o - 0.06 * Math.min(1, (s.head - u) * 3) + Math.sin(u * f - now * v) * amp;
      for (const [o, amp, f, v, tone, a] of [[-0.085, 0.045, 7, 5, "#1f7ab0", 0.95], [-0.03, 0.04, 8.5, 6.5, "#37a8d8", 1], [0.035, 0.032, 10, 8, "#74d0ee", 1]] as const) {
        const top = s.path(run(o, amp, f, v)); if (top.length < 2) return;
        const foot = s.path(u => 0.64 + Math.sin(u * 9 + now * 3) * 0.03).reverse(); c.beginPath(); [...top, ...foot].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.globalAlpha = a; c.fillStyle = tone; c.fill(); c.globalAlpha = 1;
        line(c, top, "#ffffff", o < -0.05 ? 0.05 : 0.024, o < -0.05 ? "#1a6a9c" : null, 0.014);
      }
      s.each(0.19, (u, i, k) => { const p = s.on(run(-0.085, 0.045, 7, 5), u); c.beginPath(); c.arc(p[0], p[1], (0.022 + s.r(i) * 0.024) * k, 0, 7); c.fillStyle = "#fff"; c.fill(); });
      s.stops((u, i, k, age) => { const p = s.on(run(-0.02, 0.04, 8.5, 6.5), u + 0.44), hop = Math.sin(clamp(age / 0.3) * Math.PI) * 0.28; s.pic(c, i % 2 ? "oyster" : "shell", p[0], p[1] - hop, 0.33 * Math.min(1.1, k), (1 - clamp(age / 0.3)) * 3 + Math.sin(now * 3 + i) * 0.14); });
      // it breaks at the front
      if (!s.bye) { const h = s.on(run(-0.09, 0.04, 7, 5), s.head); for (let i = 0; i < 4; i++) s.puff(c, "#ffffff", "#8ac8e8", h[0] + 0.02 - i * 0.055, h[1] - 0.01 + Math.sin(now * 12 + i * 2) * 0.03, 0.075 - i * 0.008); }
    };
  }, at(s, u) { s.bits({ shape: "bubble", colors: ["#bfe8ff", "#7ac8f0"], n: 4, angle: UP, spread: 0.8, speed: [0.8, 1.9], gravity: 3, size: [0.03, 0.055], life: [0.4, 0.7], jitter: 0.2 }, s.p(u + 0.3, 0.36)); } },
  "Quills": { needs: ["quill"], reach: 0.4, play(s) {
    // one line of ink with a loop under every letter
    const pen = (u: number): Pt => { const a = (u + 0.5) * TAU * 2.5; return [u - Math.sin(a) * 0.16, 0.47 + Math.cos(a) * 0.115]; };
    return (c, now) => {
      const pts = s.path(pen, s.tail, s.head, 0.025); line(c, pts, "#3434b8", 0.036, "#8c8cf6", 0.012);
      const p = s.on(pen, s.head), up = E.in(s.bye), busy = Math.min(1, (s.last + 0.42 - s.head) * 6);
      s.pic(c, "quill", p[0] + 0.24 + up * 0.5, p[1] - 0.33 - up * 0.9, 0.8, 0.06 + Math.sin(now * 40) * 0.05 * busy + Math.sin(now * 2.5) * 0.03, leaving(s));
    };
  } },
  // a wall of fire that runs along the word like a lit fuse
  "Little Flames": { play(s) { return (c, now) => {
    line(c, s.path(-0.46), "#c0300a", 0.07, "#4a1408", 0.014); line(c, s.path(-0.46), "#ffb02e", 0.026, null);
    const all: [number, number, number, number][] = []; s.each(0.1 / Math.max(0.8, s.few), (u, i, k) => { const p = s.p(u, -0.45), near = Math.exp(-(((s.head - 0.15 - u) / 0.28) ** 2)) * (s.bye ? 0.4 : 1); all.push([p[0], p[1], (0.17 + s.r(i) * 0.12 + near * 0.3) * Math.min(1, k) * (0.8 + 0.2 * Math.sin(now * 21 + i * 2.3)), Math.sin(now * 12 + i * 1.7) * 0.85]); }, -0.46, 0.18);
    for (const [x, y, h, w] of all) flame(c, x, y, 0.2, h, w);
  }; }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffc23a"], n: 5, size: [0.02, 0.04], speed: [0.6, 1.8], angle: UP, spread: 0.6, gravity: -1.5, life: [0.4, 0.75] }, s.p(u, -0.6)); } },
  // a live wire: the current runs back and forth between the first letter and the last
  "Static": { play(s) { return (c, now) => {
    const f = Math.floor(now / (s.calm ? 0.26 : 0.07)), strand = (o: number, far: number): Pt[] => { const out: Pt[] = []; for (let u = s.tail, i = Math.round(s.tail * 8); u <= s.head; u += 0.125, i++) { const v = s.weave(u, 0.45), k = (s.r(i * 3 + f * 17, o) - 0.5) * far; out.push(s.p(u + (s.r(i + f * 5, o + 1) - 0.5) * 0.06, v + k)); } return out; };
    for (const [o, far, w] of [[2, 0.22, 0.03], [5, 0.13, 0.05]] as const) { const pts = strand(o, far); if (pts.length < 2) continue; line(c, pts, "#2448e8", w * 2.1, null); line(c, pts, o === 5 ? "#ffe23a" : "#9ac4ff", w * 0.8, null); }
    s.each(0.5, (u, i, k) => { const p = s.on(q => s.weave(q, 0.45), u); s.glow(c, "#5a8aff", p[0], p[1], 0.2 * k, s.calm ? 0.5 : 0.35 + s.r(i + f, 7) * 0.55); });
    const h = Math.round(s.tail) + (f % Math.max(1, Math.ceil(s.head - s.tail))); if (h > s.tail && h < s.head) { const a = s.on(q => s.weave(q, 0.45), h), b = s.on(q => -s.weave(q, 0.5), h + 0.5 > s.head ? h : h + 0.44); if (!s.calm) line(c, jag(a, [lerp(a[0], b[0], 0.5), a[1] * 1.25], 3, 0.05), "#ffe23a", 0.022, "#2448e8", 0.014); }
  }; }, at(s, u) { s.bits({ shape: "spark", colors: ["#3a7af0", "#ffd23f"], n: 5, speed: [0.8, 2.4], gravity: 3, size: [0.018, 0.034], life: [0.25, 0.45] }, s.on(q => s.weave(q), u)); } },
  // the moon crosses the word on a silver path, and leaves its phases along the way
  "Moonlight": { needs: ["icon:moon"], reach: 0, play(s) { const lane = (u: number) => -0.52 - 0.1 * Math.abs(Math.sin(u * Math.PI)); return (c, now) => {
    s.each(0.25, (u, i, k) => { const p = s.on(lane, u); if (i % 2) s.glow(c, "#6a7ae0", p[0], p[1], 0.24 * k, 0.45); });
    line(c, s.path(lane), "#dce4ff", 0.03, "#5a6ad0", 0.018);
    s.each(0.25, (u, i, k) => { if (i % 4 === 1) return; const p = s.on(lane, u); star4(c, p[0], p[1] + (i % 2 ? 0.1 : -0.09), 0.055 * k * (0.7 + 0.3 * Math.sin(now * 5 + i * 2)), 0.4, "#fff6c8", "#8a7ae0"); }, -0.25);
    s.stops((u, i, k) => { if (u > s.head - 0.35 && !s.bye) return; const p = s.on(lane, u), r = 0.12 * k, ph = (i % 5) / 4; if (r <= 0.01) return; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); paint(c, "#3a4488", 0.018, "#dce4ff"); c.beginPath(); c.arc(p[0], p[1], r, UP, -UP); c.ellipse(p[0], p[1], r * Math.abs(1 - ph * 2), r, 0, -UP, UP, ph <= 0.5); c.closePath(); c.fillStyle = "#ffe9a0"; c.fill(); });
    const p = s.on(lane, Math.max(-0.3, s.head)), a = leaving(s), y = p[1] - 0.1 - E.in(s.bye) * 0.5; s.glow(c, "#6a7ae0", p[0], y, 0.5, 0.55 * a); s.glow(c, "#ffe08a", p[0], y, 0.32, 0.6 * a); s.pic(c, "icon:moon", p[0], y, 0.5, Math.sin(now * 2.6) * 0.14, a);
  }; } },
  // sunrise along the word: rays stand up behind the sun as it goes
  "Sunshine": { needs: ["sun"], reach: 0, play(s) { return (c, now) => {
    const rays: [Pt, Pt, number][] = []; s.each(0.125, (u, i, k) => { const h = (i % 2 ? 0.2 : 0.13) * k * (0.8 + 0.2 * Math.sin(now * 4 - u * 5)), a = s.p(u, -0.5), b = s.p(u, -0.5 - h); rays.push([a, b, 0.045 * k]); });
    for (const [tone, more] of [["#b86a08", 0.016], ["#ffc21e", 0]] as const) { c.beginPath(); for (const [a, b, w] of rays) { const q = w + more, dx = s.down ? 0 : q, dy = s.down ? q : 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / L * more * 1.6, ey = (b[1] - a[1]) / L * more * 1.6; c.moveTo(a[0] - dx, a[1] - dy); c.lineTo(b[0] + ex, b[1] + ey); c.lineTo(a[0] + dx, a[1] + dy); } c.fillStyle = tone; c.fill(); }
    line(c, s.path(-0.48), "#ffb01e", 0.085, "#b86a08", 0.018); line(c, s.path(-0.495), "#fff0a0", 0.028, null);
    const p = s.p(Math.max(-0.3, s.head), -0.56), a = leaving(s), y = p[1] - E.in(s.bye) * 0.5; s.glow(c, "#ffb01e", p[0], y, 0.55, 0.6 * a); c.save(); c.translate(p[0], y); c.rotate(now * 1.2); c.globalAlpha = a; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0.2, -0.045); c.lineTo((i % 2 ? 0.36 : 0.3) + Math.sin(now * 6 + i) * 0.015, 0); c.lineTo(0.2, 0.045); c.closePath(); paint(c, "#ffc21e", 0.014, "#b86a08"); } c.restore(); s.pic(c, "sun", p[0], y, 0.46, 0, a);
  }; } },
  // icing piped along the word, with sprinkles and a cherry on every letter
  "Cupcake Crumbs": { play(s) { return (c, now) => {
    line(c, s.path(-0.46), "#ff8ab8", 0.07, "#a83a68", 0.02);
    s.each(0.135, (u, i, k, age) => { const p = s.p(u, -0.5), set = 1 + Math.exp(-age * 9) * 0.35; c.save(); c.translate(p[0], p[1]); c.rotate(s.way); c.scale(Math.min(1.05, k), Math.min(1.05, k) * set); c.rotate(-0.55); c.beginPath(); c.ellipse(0, 0, 0.125, 0.08, 0, 0, 7); paint(c, i % 2 ? "#ffb4d4" : "#ff9ac4", 0.016, "#a83a68"); c.beginPath(); c.ellipse(-0.02, -0.03, 0.075, 0.024, 0, 0, 7); c.fillStyle = "#fff0f6"; c.fill(); c.restore(); });
    s.each(0.09, (u, i, k) => { const p = s.p(u, -0.5 + (s.r(i) - 0.5) * 0.14), a = s.r(i, 1) * 3; line(c, [[p[0] - Math.cos(a) * 0.022 * k, p[1] - Math.sin(a) * 0.022 * k], [p[0] + Math.cos(a) * 0.022 * k, p[1] + Math.sin(a) * 0.022 * k]], pick(["#3ac8f0", "#ffd23f", "#8ae05a", "#a04ad8", "#ffffff"], i), 0.02, null); });
    s.stops((u, i, k, age) => { const p = s.p(u, -0.63), y = p[1] - (1 - E.land(clamp(age / 0.4))) * 0.6, a = Math.sin(now * 3 + i) * 0.1; line(c, [[p[0], y - 0.05], [p[0] + 0.05 + a * 0.2, y - 0.15 * k]], "#4a8a3a", 0.022, null); ball(c, p[0], y, 0.082 * Math.min(1, k), "#f0384a", "#a81428", 0.02); });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#3ac8f0", "#ffd23f", "#8ae05a", "#ff5a9a"], n: 6, angle: UP, spread: 1.1, speed: [1, 2.6], gravity: 8, size: [0.02, 0.035], life: [0.4, 0.65] }, s.p(u, -0.55)); } },
  // the letters' ghosts float off in a line, holding hands
  "Letter Ghost": { reach: 0.2, play(s) { return (c, now) => {
    const at = (u: number): Pt => { const p = s.p(u, -0.52); return [p[0] + Math.sin(now * 2 + u * 2) * 0.02, p[1] + Math.sin(now * 4.4 - u * 1.8) * 0.055]; }, seen: { p: Pt; k: number; i: number; age: number }[] = [];
    s.stops((u, i, k, age) => seen.push({ p: at(u), k: Math.min(1.05, k), i, age })); const span = s.path((u: number): Pt => { const a = at(Math.floor(u)), b = at(Math.min(Math.floor(u) + 1, s.last)), f = u - Math.floor(u), v = lerp(a[s.down ? 0 : 1], b[s.down ? 0 : 1], f); return [u, (s.down ? -v : v) + 0.06 + Math.sin(f * Math.PI) * 0.07]; }, Math.max(0, s.tail));
    for (const q of seen) s.glow(c, "#6a8af0", q.p[0], q.p[1], 0.3 * q.k, 0.6); line(c, span, "#dfe8ff", 0.04, "#5a6ad8", 0.018);
    for (const { p, k, i, age } of seen) { const img = letterOf(s.letters[i] ?? s.letters[i - 1] ?? "A", "#e4ecff", "#5a6ad8"), z = 0.46 * k * (1 + Math.exp(-age * 7) * 0.7); c.save(); c.translate(p[0], p[1] - Math.exp(-age * 7) * 0.15); c.rotate(Math.sin(now * 3 + i) * 0.12); c.drawImage(img, -z / 2, -z / 2, z, z); c.fillStyle = "#2a2f6a"; const blink = Math.sin(now * 1.7 + i * 2) > 0.95 ? 0.15 : 1; for (const o of [-1, 1]) { c.beginPath(); c.ellipse(o * 0.052 * k, -0.03 * k, 0.026 * k, 0.04 * k * blink, 0, 0, 7); c.fill(); } c.restore(); }
  }; } },
  // three square waves that step round every letter, out of time with each other
  "Square Waves": { play(s) { const lane = (far: number, o: number) => (u: number): Pt => { const x = u + o, f = x + 0.5 - Math.floor(x + 0.5), n = Math.floor(x + 0.5), side = n % 2 ? -1 : 1; return f < 0.06 ? [n - 0.5 - o, lerp(-side, side, (f + 0.06) / 0.12) * far] : f > 0.94 ? [n + 0.5 - o, lerp(side, -side, (f - 0.94) / 0.12) * far] : [n - 0.5 - o + (f - 0.06) / 0.88, side * far]; }; return (c, now) => {
    c.lineJoin = "miter"; for (const [far, o, tone, dark] of [[0.57, 0.07, "#ff4a9a", "#8a1a4a"], [0.5, 0, "#ffb01e", "#8a5a08"], [0.43, -0.07, "#2a94ee", "#14487e"]] as const) { const l = lane(far, o); line(c, s.path(l, undefined, undefined, 0.03), tone, 0.04, dark, 0.012); const span = Math.max(1, s.head - s.tail); for (let j = 0; j < 2; j++) { const u = s.tail + ((now * 1.7 + far * 9 + j * span / 2) % span); if (u < s.head) { const p = s.on(l, u); c.fillStyle = dark; c.fillRect(p[0] - 0.055, p[1] - 0.055, 0.11, 0.11); c.fillStyle = "#fff"; c.fillRect(p[0] - 0.036, p[1] - 0.036, 0.072, 0.072); } } } c.lineJoin = "round";
  }; } },
  // a spring that shoves the squares along, one into the next
  "Neighbor Nudge": { play(s) { return (c, now) => {
    const lane = (u: number): Pt => { const push = Math.sin(u * 3 - now * 7) * 0.05 * Math.min(1, s.head - s.tail), a = u * 34; return [u + push + Math.cos(a) * 0.035, -0.5 + Math.sin(a) * 0.1]; };
    line(c, s.path(lane, undefined, undefined, 0.016), "#4ac4f4", 0.036, "#14608e", 0.014);
    s.each(1, (u, _i, k) => { const p = s.p(u, -0.5); c.save(); c.translate(p[0], p[1]); c.rotate(s.way); c.beginPath(); c.roundRect(-0.045 * k, -0.17 * k, 0.09 * k, 0.34 * k, 0.03); paint(c, "#ffc81e", 0.018, "#8a5a08"); c.restore(); }, -0.5);
    // the shove, as it lands
    s.stops((u, _i, _k, age) => { const e = clamp(age / 0.45); if (e >= 1) return; c.globalAlpha = 1 - e; for (const q of [0, 0.09]) { const w = 0.52 + E.out(e) * 0.12 + q; for (const side of [-1, 1]) { const a = s.p(u + 0.18, side * w), b = s.p(u - 0.18, side * w); line(c, [a, b], "#2a94ee", 0.035, null); } } c.globalAlpha = 1; });
  }; }, at(s) { s.shove(0.09, 0); } },

  ...GRAND
};
