// What each typing trail is made of (trail-stage.ts plays them; the epic and legendary ones are in trail-grand.ts). Each is
// one thing that runs along the word as the letters are typed, and no two go the same way: one hangs in the gaps, one
// loops, one climbs, one rings every letter (the routes are drawn with trail-routes.ts). What needs the ground stands on
// it in a Down word too, beside the letters.
import type { C, Pt, SceneOf, Strand } from "./trail-stage";
import { ball, bank, clamp, E, flame, flower, leaf, lerp, letterOf, line, paint, petal, pick, put, star4, stripes, taper } from "./trail-art";
import { aged, cells, hill, route, sway } from "./trail-routes";
import { GRAND } from "./trail-grand";

const UP = -Math.PI / 2, TAU = Math.PI * 2;
/** something that travels fades in, and goes with the last of the trail */
const leaving = (s: Strand) => Math.min(1, s.t * 9, (1 - s.bye) * 3);
/** an outlined shape through points */
const shape = (c: C, pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
/** every gap beside a letter, the one before the first included */
const gaps = (s: Strand, draw: (u: number, i: number, size: number, age: number) => void, grows = 0.34, first = -0.5) => s.each(1, draw, first, grows);
/** thick where it starts, a point at its end */
const stroke = (c: C, pts: Pt[], color: string, width: number) => taper(c, [...pts].reverse(), color, width);

const HOOK = route([[-0.6, 0.47], [-0.2, 0.53], [0.2, 0.52], [0.52, 0.4], [0.67, 0.12], [0.58, -0.16], [0.42, -0.14], [0.37, 0.06], [0.5, 0.14]], { open: true });
const SWAG = route([[-0.5, 0.26], [-0.41, 0], [-0.32, -0.36], [-0.1, -0.55], [0.1, -0.55], [0.32, -0.36], [0.41, 0]]);
const TICK = route([[-0.36, 0.34], [-0.2, 0.48], [-0.04, 0.6], [0.16, 0.55], [0.35, 0.36], [0.47, 0.05], [0.53, -0.3], [0.57, -0.66]], { open: true });
const WANDER = route([[-0.5, -0.1], [-0.3, -0.46], [0, -0.55], [0.36, -0.47], [0.62, -0.26], [0.62, -0.02], [0.47, 0.06], [0.36, -0.08], [0.47, -0.2], [0.62, 0.12], [0.74, 0.46], [1, 0.55], [1.3, 0.46], [1.4, 0.22], [1.56, 0.12], [1.62, -0.04]], { every: 2 });
const NOTCH = route([[-0.36, -0.47], [0.36, -0.47], [0.36, 0.3], [0.64, 0.3]], { sharp: true });
const LAZY = route([[-0.5, 0], [-0.3, -0.42], [0, -0.53], [0.5, -0.6], [1, -0.53], [1.3, -0.42], [1.5, 0], [1.7, 0.42], [2, 0.54], [2.3, 0.42]], { every: 3 });
const TOWERS = route([[-0.375, 0.5], [0.375, 0.5], [0.375, -0.5], [0.625, -0.5], [0.625, 0.5], [1.375, 0.5], [1.375, -1.125], [1.625, -1.125], [1.625, 0.5], [2.375, 0.5], [2.375, 0], [2.625, 0]], { every: 3, sharp: true });
const BOUGH = route([[0, 0.57], [0.28, 0.51], [0.45, 0.32], [0.49, 0], [0.54, -0.3], [0.7, -0.5], [0.92, -0.57]], { open: true });
const CANE = route([[-0.5, 0.52], [-0.5, 0.1], [-0.5, -0.32], [-0.41, -0.54], [-0.22, -0.63], [-0.04, -0.57], [0.02, -0.42]], { open: true });
const PEEL = route([[-0.34, -0.52], [0, -0.56], [0.34, -0.5], [0.66, -0.35], [0.34, -0.18], [0.66, 0], [0.34, 0.18], [0.66, 0.36], [0.74, 0.52], [1, 0.56], [1.34, 0.5], [1.66, 0.35], [1.34, 0.18], [1.66, 0], [1.34, -0.18], [1.66, -0.36]], { every: 2 });
const CURL = route([[-0.55, 0.46], [-0.1, 0.53], [0.2, 0.46], [0.36, 0.16], [0.42, -0.2], [0.56, -0.4], [0.7, -0.27], [0.67, -0.07], [0.55, -0.08]], { open: true });
const SCRIPT = route([[-0.05, 0.52], [0.28, 0.46], [0.5, 0.1], [0.63, -0.36], [0.5, -0.62], [0.37, -0.36], [0.5, 0.1], [0.72, 0.46]]);
const TIDES = route([[-0.5, 0], [-0.3, -0.42], [0, -0.55], [0.5, -0.62], [1, -0.55], [1.3, -0.42], [1.5, 0], [1.7, 0.42], [2, 0.55], [2.5, 0.62], [3, 0.55], [3.3, 0.42]], { every: 4 });

const DAY = route([[-0.5, 0.42], [-0.49, 0.05], [-0.42, -0.34], [-0.2, -0.53], [0.4, -0.64], [1, -0.68], [1.6, -0.64], [2.2, -0.53], [2.42, -0.34], [2.49, 0.05]], { every: 3 });
/** a drop round a letter, from its point and back */
const DROP = route([[0, -0.68], [0.2, -0.47], [0.38, -0.2], [0.47, 0.1], [0.38, 0.42], [0, 0.6], [-0.38, 0.42], [-0.47, 0.1], [-0.38, -0.2], [-0.2, -0.47], [0, -0.68]], { open: true });
/** a line round a letter that ties a loop at each corner */
const KNOT4 = (() => { const b = 0.35, a = 0.42, r = 0.095, d = r * 0.71, out: Pt[] = []; for (let k = 0; k <= 4; k++) { const turn = k % 4, [x, y] = turn % 2 ? [a, b] : [b, a]; for (const [px, py] of [...(k === 4 ? [[-0.1, -y]] : [[k ? -x * 0.6 : 0, -y], [x * 0.5, -y], [x + r, -y], [x + r + d, -y - r + d], [x + r * 2, -y - r], [x + r, -y - r * 2], [x + r - d, -y - r - d], [x, -y - r]])] as Pt[]) { const c = [1, 0, -1, 0][turn]!, s = [0, 1, 0, -1][turn]!; out.push([px * c - py * s, px * s + py * c]); } } return route(out, { open: true }); })();

export const SCENES: Record<string, SceneOf> = {
  // ---- common ----
  // a string of cut diamonds, one round every letter, with a star at every point
  "Sparkle": { play(s) { const side = (d: number) => (u: number) => d * 0.7 * (1 - Math.abs(u - Math.round(u)) * 2); return (c, now) => {
    for (const d of [-1, 1]) line(c, s.path(side(d), s.tail, s.head, 0.0625), "#ffd23f", 0.034, "#b0700a", 0.016);
    const run = (now * 3) % (s.last + 3); for (const d of [-1, 1]) { const l = s.path(side(d), run - 0.3, run, 0.05); if (l.length > 1) line(c, l, "#fffbe0", 0.022, null); }
    gaps(s, (u, i, k) => { const p = s.p(u, 0); star4(c, p[0], p[1], 0.19 * k * (0.85 + 0.15 * Math.sin(now * 6 - u * 4)), now * 0.8 + i, "#fff3b8", "#b0700a"); });
    s.stops((u, i, k) => { for (const d of [-1, 1]) { const p = s.p(u, d * 0.68); star4(c, p[0], p[1], 0.105 * k * (0.8 + 0.2 * Math.sin(now * 5 + i + d)), -now + i, "#ffd23f", "#b0700a"); } });
    const on = leaving(s); for (const d of [-1, 1]) { const p = s.on(side(d), s.head); star4(c, p[0], p[1], 0.16 * on, now * 4 * d, "#fffbe0", "#b0700a"); }
  }; }, at(s, u) { s.bits({ shape: "glint", colors: ["#f0a818", "#ffd23f"], n: 4, speed: [0.6, 1.8], gravity: 3, size: [0.02, 0.035] }, s.p(u + 0.5, 0)); } },
  // a whirl of dust that rolls along the foot of the word, wider wherever there's room
  "Dust": { lies: true, play(s) { return (c, now) => {
    const coil = Object.assign((u: number): Pt => { const a = u * TAU * 3 - now * 5, w = 0.075 + hill(u, 0.22) * 0.17 + Math.sin(u * 5.1 + now) * 0.015; return [u + Math.cos(a) * w * 0.9, 0.5 - hill(u, 0.22) * 0.16 + Math.sin(a) * w]; }, { step: 0.018 });
    const balls: [number, number, number][] = []; s.each(0.11, (u, i, k) => { const p = s.p(u, 0.55); balls.push([p[0], p[1] - s.r(i) * 0.03 - hill(u, 0.16) * 0.07, (0.035 + s.r(i, 1) * 0.03 + hill(u, 0.16) * 0.03) * k]); });
    c.globalAlpha = 0.85; bank(c, balls, "#a8875a", "#cdb084", "#eadcc0", "#8a6a42", 0.015); c.globalAlpha = 1;
    const pts = s.path(coil); c.globalAlpha = 0.45; line(c, pts, "#cdb084", 0.075, null); c.globalAlpha = 1; line(c, pts, "#a07c4c", 0.024, null);
    c.fillStyle = "#8a6a42"; c.beginPath(); gaps(s, (u, i, k) => { for (let j = 0; j < 5; j++) { const q = (now * (0.5 + s.r(i * 5 + j) * 0.3) + s.r(i * 5 + j, 1)) % 1, p = s.p(u + Math.sin(q * 6 + j) * 0.1, 0.25 - q * 0.6), r = 0.022 * Math.sin(q * Math.PI) * k; c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); } }); c.fill();
  }; }, at(s, u) { s.bits({ shape: "circle", colors: ["#a8875a", "#c8a878"], n: 6, angle: UP, spread: 1.1, speed: [0.8, 2], gravity: 8, size: [0.015, 0.03], life: [0.3, 0.5] }, s.stand(u + 0.5)); } },
  // gusts that run under a letter, then curl back on themselves in the gap with the leaves they picked up
  "Leaf Litter": { play(s) { const lane = (u: number) => HOOK(u); return (c, now) => {
    for (const [o, w, a] of [[0, 0.05, 0.85], [0.07, 0.026, 0.6]] as const) { c.globalAlpha = a; cells(s, sway(HOOK, u => [0, o + Math.sin(u * 9 - now * 4) * 0.012]), pts => stroke(c, pts, "#6ab45a", w * 1.8)); } c.globalAlpha = 1;
    s.each(0.17, (u, i, k) => { const p = s.on(lane, Math.min(s.head, u + Math.sin(now * 2.2 + i) * 0.02)); leaf(c, p[0], p[1], 0.19 * k, s.turn(HOOK, u) + Math.sin(now * 2.6 + i * 1.7) * 0.6 + (i % 2 ? 0.6 : -0.6), i % 3 ? "#4fb04a" : "#8ad05a", "#d8f4a8", 0.4); }, -0.42);
  }; } },
  // a garland pinned over each letter, that sags deep into the gaps between them
  "Autumn Bits": { needs: ["leafAutumn", "maple"], play(s) { const lane = sway(SWAG, () => [0, 0]); return (c, now) => {
    line(c, s.path(lane), "#8a6a48", 0.03, "#4a3420", 0.012);
    s.each(0.143, (u, i, k) => { const p = s.on(lane, u), a = Math.sin(now * 3 + i * 1.3) * 0.28; s.pic(c, i % 2 ? "maple" : "leafAutumn", p[0], p[1] + 0.03, (i % 2 ? 0.27 : 0.22) * k, a + (i % 2 ? 0 : 2.4)); }, -0.5);
    s.stops((u, _i, k) => { const p = s.p(u, -0.55); ball(c, p[0], p[1], 0.035 * k, "#d8a45a", "#8a5a24", 0.014); });
  }; } },
  // a brush ticks off every letter: heavy under it, then flicked up through the gap
  "Ink Drops": { play(s) { return (c) => {
    const ink = "#3d3dcc", rim = "#8080f2";
    cells(s, TICK, (pts, i) => { const far = Math.min(1, pts.length / 12), a = pts[0]!; for (const [tone, more] of [[rim, 0.03], [ink, 0]] as const) { stroke(c, pts, tone, (0.17 + more) * far); c.beginPath(); c.arc(a[0], a[1], (0.075 + more / 2) * far, 0, 7); c.fillStyle = tone; c.fill(); }
      line(c, pts.slice(1, Math.ceil(pts.length * 0.55)).map(p => [p[0] - 0.012, p[1] - 0.03] as Pt), "#a8a8ff", 0.014, null);
      // what the flick threw off, and what ran down
      const g = 1 - s.gone(i + 0.3), k = E.out(clamp((s.age(i + 0.45)) / 0.25)) * g; if (s.age(i + 0.45) >= 0) for (let j = 0; j < 4; j++) { const p = s.p(i + 0.5 + (s.r(i * 5 + j) - 0.3) * 0.3 * k, -0.7 - s.r(i * 5 + j, 1) * 0.3 * k), r = (0.018 + s.r(i * 5 + j, 2) * 0.022) * k; c.beginPath(); c.arc(p[0], p[1], r + 0.012, 0, 7); c.fillStyle = rim; c.fill(); c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = ink; c.fill(); } });
  }; }, at(s, u) { s.bits({ shape: "circle", colors: ["#3d3dcc", "#6464e0"], n: 5, speed: [0.8, 2.2], gravity: 7, size: [0.015, 0.035], life: [0.3, 0.5] }, s.p(u, 0.55)); } },
  // an hourglass in every gap, and the gold that's run out of it lying between them
  "Gold Dust": { play(s) { return (c, now) => {
    s.each(0.075 / Math.max(0.75, s.few), (u, i, k) => { const p = s.p(u, i % 3 ? s.foot : -s.foot), r = (0.022 + s.r(i, 1) * 0.022) * k, a = now * (2 + s.r(i, 2) * 3) + i; c.save(); c.translate(p[0] + (s.r(i, 3) - 0.5) * 0.05, p[1] + (s.r(i, 4) - 0.5) * 0.08); c.rotate(i); c.scale(1, Math.abs(Math.sin(a)) * 0.7 + 0.3); c.beginPath(); c.moveTo(-r, 0); c.lineTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.closePath(); paint(c, pick(["#ffce2e", "#f0a010", "#ffe88a"], i), 0.009, "#8a4f04"); c.restore(); });
    gaps(s, (u, i, k) => put(c, s.down && i % 2 ? [-0.5, u + 0.4] : s.stand(u), Math.sin(now * 2 + i) * 0.03, k, () => {
      const q = (now * 0.32 + s.r(i)) % 1, w = 0.16, glass = () => { c.beginPath(); c.moveTo(-w, -0.96); c.lineTo(w, -0.96); c.bezierCurveTo(w, -0.68, 0.025, -0.62, 0.025, -0.5); c.bezierCurveTo(0.025, -0.38, w, -0.32, w, -0.02); c.lineTo(-w, -0.02); c.bezierCurveTo(-w, -0.32, -0.025, -0.38, -0.025, -0.5); c.bezierCurveTo(-0.025, -0.62, -w, -0.68, -w, -0.96); c.closePath(); };
      glass(); paint(c, "#fff6d8", 0.02, "#b07a10"); c.save(); glass(); c.clip(); c.fillStyle = "#ffc21e"; c.fillRect(-w, -0.9 + q * 0.34, w * 2, 0.4 - q * 0.34); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -0.04 - q * 0.12); c.lineTo(0, -0.14 - q * 0.2); c.lineTo(w, -0.04 - q * 0.12); c.lineTo(w, 0); c.fill(); c.fillStyle = "#f0a010"; c.fillRect(-0.012, -0.5, 0.024, 0.4); c.restore();
      line(c, [[-w - 0.02, -0.97], [w + 0.02, -0.97]], "#d8920a", 0.05, "#6a4208", 0.014); line(c, [[-w - 0.02, 0], [w + 0.02, 0]], "#d8920a", 0.05, "#6a4208", 0.014);
    }));
  }; }, at(s, u) { s.bits({ shape: "glint", colors: ["#ffce2e", "#f0a010"], n: 5, speed: [0.4, 1.5], gravity: 4, size: [0.018, 0.032], life: [0.4, 0.7] }, s.p(u + 0.5, 0)); } },
  // a bank of mist rolls over the whole word, with curls coming off its edges
  "Lilac Mist": { play(s) { return (c, now) => {
    const round = (x: number) => Math.sqrt(1 - (1 - clamp(x / 0.45)) ** 2);
    const edge = (d: number, o: number) => (u: number) => d * (0.5 + o + Math.sin(u * (d > 0 ? 3.1 : 4.3) - now * 1.5 + o * 14) * 0.075) * round(s.head - u) * round(u - Math.max(-0.5, s.tail) + 0.2);
    for (const [o, tone, a] of [[0.12, "#a06ae8", 0.11], [0.02, "#b48af0", 0.12], [-0.1, "#d8c0fa", 0.1]] as const) { const pts = [...s.path(edge(-1, o)), ...s.path(edge(1, o)).reverse()]; if (pts.length < 6) continue; shape(c, pts); c.globalAlpha = a; c.fillStyle = tone; c.fill(); } c.globalAlpha = 1;
    for (const d of [-1, 1]) { const pts = s.path(edge(d, 0.02)); if (pts.length > 1) { line(c, pts, "#a47ae8", 0.045, null); line(c, pts.map(p => [p[0], p[1] - 0.012] as Pt), "#eadcff", 0.016, null); } }
    s.each(0.75, (u, i, k) => { const d = i % 2 ? 1 : -1, m = s.p(u, d * (0.55 + Math.sin(now * 1.3 + i) * 0.02)), turn = s.way + (d > 0 ? Math.PI : 0), pts: Pt[] = Array.from({ length: 22 }, (_, j) => { const q = j / 21 * Math.min(1, k), a = 2.6 - q * 7.4 + Math.sin(now * 1.6 + i) * 0.25, r = 0.17 * (1 - q * 0.82), x = Math.cos(a) * r - 0.02, y = Math.sin(a) * r - 0.06; return [m[0] + x * Math.cos(turn) - y * Math.sin(turn), m[1] + x * Math.sin(turn) + y * Math.cos(turn)]; }); stroke(c, pts, "#8a5ad8", 0.085); stroke(c, pts, "#cfb0fa", 0.042); }, -0.2, 0.6);
  }; } },

  // ---- uncommon ----
  // bunting over the letters, and a paper curl let down through every gap
  "Confetti": { play(s) { const tones = ["#f0384a", "#ffb81e", "#35b85a", "#2a94ee", "#a04ad8", "#ff6ab8"], darks = ["#8a1420", "#a86a08", "#1a6a30", "#14548e", "#5a1f80", "#a82a6a"]; return (c, now) => {
    line(c, s.path(-0.56), "#ffffff", 0.022, "#5a4a7a", 0.012);
    s.each(0.2, (u, i, k) => { const f = u - Math.floor(u), out = f > 0.35 && f < 0.65; if (out) return; const b = 0.075 * k, tip = s.p(u + Math.sin(now * 4 + i) * 0.02, -0.55 + 0.17 * k); shape(c, [s.p(u - b, -0.56), s.p(u + b, -0.56), tip]); paint(c, pick(tones, i), 0.013, pick(darks, i)); }, -0.4);
    gaps(s, (u, i, k) => { const all: Pt[] = Array.from({ length: 40 }, (_, j) => { const q = j / 39 * Math.min(1, k), a = q * 27 - now * 2.4 + i; return s.p(u + Math.sin(a) * (0.13 - q * 0.05), -0.56 + q * 1.05 + Math.cos(a) * 0.025); }); line(c, all, pick(tones, i * 2 + 1), 0.055, pick(darks, i * 2 + 1), 0.014); line(c, all.filter((_, j) => j % 1 === 0), "rgba(255,255,255,.4)", 0.014, null); });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#f0384a", "#ffb81e", "#35b85a", "#2a94ee", "#a04ad8"], n: 9, angle: UP, spread: 0.9, speed: [1.8, 4], gravity: 9, drag: 2, size: [0.035, 0.065], life: [0.5, 0.85] }, s.p(u, -0.5)); } },
  // every other letter is caught in one big bubble, and the ones between sit in foam
  "Bubbles": { needs: ["bubble"], play(s) { return (c, now) => {
    const pop = (n: number, x: number, y: number, z: number) => s.pic(c, "bubble", x, y, z, 0, 1, 1 + Math.sin(now * 6 + n) * 0.04, 1 - Math.sin(now * 6 + n) * 0.04);
    s.each(s.few < 1 ? 0.17 : 0.11, (u, i, k) => { const at = Math.round(u); if (((at % 2) + 2) % 2 === 0) return; const d = i % 2 ? 1 : -1, near = Math.abs(u - at) * 2, p = s.p(u, d * (0.55 - near * 0.05) + Math.sin(now * 2.4 + i * 1.7) * 0.018), z = (0.13 + s.r(i) * 0.11 + near * 0.05) * k; if (s.few === 1) s.glow(c, "#4ab4f0", p[0], p[1], z * 0.6, 0.4); pop(i, p[0], p[1], z); });
    s.stops((u, i, k) => { if (i % 2) return; const m = s.p(u, 0), y = m[1] + Math.sin(now * 2 + i) * 0.02, w = Math.sin(now * 3.1 + i) * 0.018, R = 0.57 * k, g = s.gone(u); if (R < 0.02) return; c.globalAlpha = 1 - g; c.beginPath(); c.ellipse(m[0], y, R * (1 + w), R * (1 - w), 0, 0, 7); c.fillStyle = "rgba(90,190,250,.13)"; c.fill(); for (const [tone, q] of [["#2a8ad0", 0.05], ["#8adcff", 0.026]] as const) { c.strokeStyle = tone; c.lineWidth = q; c.stroke(); }
      for (const [r, from, to, tone, q] of [[0.88, 3.4, 4.5, "#ffffff", 0.05], [0.88, 4.7, 4.85, "#ffffff", 0.05], [0.9, 0.35, 1.25, "#f0a8f0", 0.03], [0.82, 0.5, 1.05, "#a8f0d0", 0.022]] as const) { c.beginPath(); c.ellipse(m[0], y, R * r * (1 + w), R * r * (1 - w), 0, from, to); c.strokeStyle = tone; c.lineWidth = q; c.stroke(); } c.globalAlpha = 1; }, 0.45);
    // little ones break off and float up through the gaps
    gaps(s, (u, i, k) => { const p = s.stand(u); for (let j = 0; j < 2; j++) { const n = i * 9 + j, q = (now * (0.42 + s.r(n) * 0.16) + s.r(n, 1)) % 1, z = (0.08 + s.r(n, 3) * 0.06) * k * Math.min(1, q * 6, (1 - q) * 9); pop(n, p[0] + Math.sin(q * 8 + n) * 0.06, p[1] - 0.1 - q * 1.05, z); } });
  }; }, at(s, u) { s.bits({ shape: "bubble", colors: ["#a8dcff", "#d0f0ff"], n: 4, angle: UP, spread: 0.5, speed: [0.4, 1.1], gravity: -0.8, size: [0.03, 0.06], life: [0.6, 1], jitter: 0.2 }, s.stand(u + 0.5)); } },
  // a root runs under the word, and an oak comes up out of it in every gap
  "Acorns": { lies: true, needs: ["acorn"], play(s) { const root = (u: number) => s.foot + Math.sin(u * 9) * 0.02; return (c, now) => {
    line(c, s.path(root), "#8a5a34", 0.055, "#3a2416", 0.02);
    gaps(s, (u, i, k, age) => put(c, s.stand(u), Math.sin(now * 1.8 + i) * 0.035, k, () => {
      line(c, [[0, 0], [0.012, -0.25], [0, -0.52]], "#8a5a34", 0.075, "#3a2416", 0.02); for (const d of [-1, 1]) line(c, [[0, -0.4], [d * 0.07, -0.54], [d * 0.12, -0.7]], "#8a5a34", 0.035, "#3a2416", 0.014);
      for (let j = 0; j < 11; j++) { const a = j / 11 * TAU + i, r = j % 2 ? 0.1 : 0.04; leaf(c, Math.cos(a) * r, -0.74 + Math.sin(a) * r * 1.1, 0.17, a + Math.sin(now * 2.6 + j) * 0.14, j % 4 ? "#5aa83e" : "#c88a2a", "#e0f0a8", 0.52, 0.015); }
      for (const d of [-1, 1]) { const a = Math.sin(now * 3.2 + i + d) * 0.16 + Math.sin(age * 16) * Math.exp(-age * 4) * 0.6; line(c, [[d * 0.11, -0.62], [d * 0.11 - Math.sin(a) * 0.08, -0.5]], "#5a3a20", 0.018, null); s.pic(c, "acorn", d * 0.11 - Math.sin(a) * 0.12, -0.44, 0.21, a); }
    }), 0.45);
  }; } },
  // fireflies out wandering: a dotted light that dawdles, loops and doubles back
  "Fireflies": { play(s) { const lane = sway(WANDER, () => [0, 0]); return (c, now) => {
    c.fillStyle = "#94b410"; c.beginPath(); s.each(0.045, (u, i, k) => { const p = s.on(lane, u), r = (i % 2 ? 0.017 : 0.024) * k; c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); }); c.fill();
    c.fillStyle = "#e8ff6a"; c.beginPath(); s.each(0.045, (u, i, k) => { const p = s.on(lane, u), r = (i % 2 ? 0.009 : 0.015) * k; c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); }); c.fill();
    s.each(0.4, (u, i, k) => { const q = s.on(lane, u), x = q[0] + Math.cos(now * 2.6 + i * 2) * 0.03, y = q[1] + Math.sin(now * 3.4 + i * 1.7) * 0.03, beat = 0.5 + 0.5 * Math.max(0, Math.sin(now * 4.4 - u * 2.4)); s.glow(c, "#b4e01e", x, y, 0.27 * k * (0.7 + beat * 0.5), 0.45 + beat * 0.5);
      c.save(); c.translate(x, y); c.scale(1.35 * k, 1.35 * k); const flap = Math.sin(now * 70 + i) * 0.4; c.fillStyle = "rgba(190,215,235,.9)"; for (const o of [-1, 1]) { c.beginPath(); c.ellipse(o * 0.05, -0.05, 0.07, 0.027, o * (-0.5 + flap), 0, 7); c.fill(); }
      c.beginPath(); c.ellipse(0, -0.012, 0.032, 0.052, 0, 0, 7); c.fillStyle = "#3a2a22"; c.fill(); c.beginPath(); c.ellipse(0, 0.04, 0.038, 0.048, 0, 0, 7); c.fillStyle = beat > 0.6 ? "#fbffb0" : "#d8f03a"; c.fill(); c.restore(); }, -0.15);
  }; } },
  // a sign: neon arrows in the gaps, that point the way, and bulbs that chase along both edges
  "Neon Dots": { play(s) { const tones = ["#ff2e9a", "#12c8f0", "#1fd06a"]; return (c, now) => {
    for (const v of [-0.51, 0.51]) s.each(0.145, (u, i, k) => { const f = u - Math.floor(u); if (f > 0.36 && f < 0.64) return; const on = ((i - Math.floor(now * 9)) % 4 + 4) % 4 === 0, p = s.p(u, v); if (on) s.glow(c, "#ffc81e", p[0], p[1], 0.11, 0.9); ball(c, p[0], p[1], 0.032 * k, on ? "#fff8d0" : "#ffb81e", on ? "#ffc81e" : "#b06a08", 0.012); }, -0.43);
    gaps(s, (u, i, k) => { const lit = 0.5 + 0.5 * Math.sin(now * 6 - i * 1.3), tone = pick(tones, i); for (const [x, w] of [[-0.04, 1], [0.08, 0.6]] as const) { const q = k * w, pts = [s.p(u + x - 0.11 * q, -0.42 * q), s.p(u + x + 0.09 * q, 0), s.p(u + x - 0.11 * q, 0.42 * q)]; c.globalAlpha = 0.16 + lit * 0.3; line(c, pts, tone, 0.2 * w, null); c.globalAlpha = 1; line(c, pts, tone, 0.075 * w, null); line(c, pts, "#ffffff", 0.024 * w, null); } });
  }; } },
  // window frost: it feathers out from the corners of every square
  "Frost": { play(s) { return (c, now) => {
    const arms: [Pt, Pt][] = [];
    gaps(s, (u, i, k, age) => { for (const d of [-1, 1]) { const q = E.out(clamp((age - (d > 0 ? 0.08 : 0)) / 0.5)) * Math.min(1, k), at = (x: number, y: number): Pt => s.p(u + x, d * (0.5 - y));
      for (const [a, far] of [[0, 0.36], [Math.PI, 0.36], [Math.PI / 2, 0.4], [-Math.PI / 2, 0.3], [0.62, 0.3], [Math.PI - 0.62, 0.3]] as const) { const L = far * q * (0.82 + s.r(i * 7 + Math.round(a * 3), d + 4) * 0.3), x = Math.cos(a), y = Math.sin(a); arms.push([at(0, 0), at(x * L, y * L)]); for (const w of [0.4, 0.62, 0.84]) for (const o of [-0.85, 0.85]) { const l = L * 0.36 * (1.25 - w); arms.push([at(x * L * w, y * L * w), at(x * L * w + Math.cos(a + o) * l, y * L * w + Math.sin(a + o) * l)]); } } } }, 0.5);
    c.beginPath(); for (const [a, b] of arms) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } for (const [tone, w] of [["#2f86d0", 0.05], ["#e4f6ff", 0.02]] as const) { c.strokeStyle = tone; c.lineWidth = w; c.stroke(); }
    gaps(s, (u, i, k) => { for (const d of [-1, 1]) { const p = s.p(u, d * 0.5); star4(c, p[0], p[1], 0.12 * k * (0.7 + 0.3 * Math.sin(now * 3 + i * 2 + d)), 0, "#ffffff", "#4a9ae0"); } });
  }; }, at(s, u) { s.bits({ shape: "flake", colors: ["#6ab8f0", "#a8dcff"], n: 4, speed: [0.3, 1], gravity: 1.4, size: [0.05, 0.08], life: [0.6, 1] }, s.p(u + 0.5, 0)); } },
  // one weld that steps down into every gap and out again, white at the torch and cooling to steel behind it
  "Welding": { play(s) { const cool = ["#fff6c8", "#ffd04a", "#ff9a1e", "#e0500c", "#a03414", "#7a7a8a"]; return (c, now) => {
    line(c, s.path(NOTCH), "#33333f", 0.145, null);
    aged(s, NOTCH, [0.12, 0.3, 0.55, 0.85, 1.25], (pts, k) => { line(c, pts, cool[k]!, 0.1, null); });
    c.beginPath(); s.each(0.028, u => { const p = s.on(NOTCH, u), a = s.turn(NOTCH, u); c.moveTo(p[0] + Math.cos(a - 1.2) * 0.048, p[1] + Math.sin(a - 1.2) * 0.048); c.arc(p[0], p[1], 0.048, a - 1.2, a + 1.2); }); c.strokeStyle = "rgba(40,24,24,.5)"; c.lineWidth = 0.012; c.stroke();
    if (!s.bye && s.head < s.last + 0.49) { const p = s.on(NOTCH, s.head), f = 0.85 + 0.15 * Math.sin(now * 50); s.glow(c, "#ff9a2a", p[0], p[1], 0.42 * f, 0.8); s.glow(c, "#8ac4ff", p[0], p[1], 0.24 * f, 0.8); c.beginPath(); c.arc(p[0], p[1], 0.07, 0, 7); c.fillStyle = "#fff"; c.fill(); s.bits({ shape: "spark", colors: ["#ff9a1e", "#ffc83a", "#f06010"], n: 1, angle: UP, spread: 1.4, speed: [1.2, 3.4], gravity: 11, size: [0.02, 0.036], life: [0.25, 0.55] }, p); }
  }; } },
  // one big drop hangs round every letter, and little ones run down it
  "Raindrops": { play(s) { return (c, now) => {
    // (they hang point up in a Down word too)
    const upright = (pts: Pt[], i: number): Pt[] => { if (!s.down) return pts; const m = s.p(i, 0.03); return pts.map(p => [m[0] + (p[1] - m[1]), m[1] - (p[0] - m[0]) * 0.86] as Pt); };
    cells(s, DROP, (raw, i) => { const pts = upright(raw, i), m = s.p(i, 0), wob = Math.sin(now * 3.4 + i) * 0.012; for (const p of pts) p[0] += wob * (p[1] - m[1]) * 2;
      if (raw.length > 20) { shape(c, pts); c.globalAlpha = 0.16; c.fillStyle = "#3aa0f0"; c.fill(); c.globalAlpha = 1; }
      line(c, pts, "#4ab0f4", 0.07, "#1f6cc0", 0.02); line(c, pts, "#a4dcff", 0.02, null);
      const n = pts.length; if (n > 20) { line(c, pts.slice(Math.round(n * 0.62), Math.round(n * 0.76)).map(p => [p[0] + (m[0] - p[0]) * 0.13, p[1] + (m[1] - p[1]) * 0.13] as Pt), "#ffffff", 0.034, null);
        for (const [k, d] of [[0, 1], [0.5, -1]] as const) { const q = (now * 0.75 + i * 0.37 + k) % 1, at = pts[Math.min(n - 1, Math.floor((d > 0 ? q * 0.5 : 1 - q * 0.5) * (n - 1)))]!; ball(c, at[0], at[1], 0.05 * Math.sin(q * Math.PI), "#dff3ff", "#7ac4f4", 0.012); } } });
    s.stops((u, i, k) => { const p = s.p(u, 0), q = (now * 0.9 + s.r(i)) % 1, y = p[1] + (s.down ? 0.55 : 0.62) + q * q * 0.32; c.globalAlpha = 1 - q; c.beginPath(); c.moveTo(p[0], y - 0.08 * k); c.quadraticCurveTo(p[0] + 0.05 * k, y + 0.01, p[0], y + 0.04 * k); c.quadraticCurveTo(p[0] - 0.05 * k, y + 0.01, p[0], y - 0.08 * k); paint(c, "#6cc4ff", 0.014, "#1f6cc0"); c.globalAlpha = 1; });
  }; }, at(s, u) { s.bits({ shape: "drop", colors: ["#6cc4ff", "#a8dcff"], n: 5, angle: UP, spread: 1, speed: [0.8, 2], gravity: 8, size: [0.025, 0.045], life: [0.3, 0.5] }, s.p(u, 0.55)); } },
  // a stave that leaps between the letters, with the tune riding over the hills
  "Music Notes": { needs: ["note", "notes"], play(s) { return (c, now) => {
    const row = (l: number) => (u: number) => -0.66 + l * 0.05 - hill(u, 0.15) * (0.5 - l * 0.035) + Math.sin(u * 3.2 - now * 4) * 0.02;
    for (let l = 0; l < 5; l++) line(c, s.path(row(l), s.tail, s.head, 0.035), "#7a6ac8", 0.017, null);
    s.each(0.5, (u, i, k) => { const p = s.on(row(i % 2 ? 1 : 0), u), hop = Math.max(0, Math.sin(now * 6 - u * 2.6)) ** 2 * 0.08; s.pic(c, i % 3 === 1 ? "notes" : "note", p[0], p[1] - 0.05 - hop, 0.31 * k * (1 + hop), Math.sin(now * 6 - i) * 0.12); }, 0);
  }; } },

  // ---- rare ----
  // petals on a long lazy breeze: over two letters, under the next
  "Petals": { play(s) { const lanes = [0, 1].map(n => (now: number) => sway(LAZY, u => { const o = Math.sin(u * 7 - now * 1.8 + n * Math.PI) * 0.055; return [o * 0.7, o]; })); return (c, now) => {
    for (const l of lanes) line(c, s.path(l(now)), "#f0a0c0", 0.02, null);
    s.each(0.075 / Math.max(0.8, s.few), (u, i, k) => { const l = lanes[i % 2]!(now), p = s.on(l, u), deep = Math.cos(u * 7 - now * 1.8 + (i % 2) * Math.PI), z = 0.18 * k * (0.85 + deep * 0.2); put(c, p, s.turn(l, u) + (s.r(i) - 0.5) * 1.5 + Math.sin(now * 3 + i) * 0.2, 1, () => { c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(now * 2 + i))); c.translate(-z / 2, 0); petal(c, z, z * 0.85, pick(["#ff9ac0", "#ffc4d8", "#ff7aa8"], i), "#f0588a"); }); });
  }; }, at(s, u) { s.bits({ shape: "petal", colors: ["#ff9ac0", "#ffc4d8"], n: 4, speed: [0.5, 1.5], gravity: 2, size: [0.05, 0.08], life: [0.7, 1.1] }, s.on(LAZY, u)); } },
  // snow drifts up between the letters
  "Snow": { play(s) { return (c, now) => {
    if (!s.down) {
      const top = (u: number) => 0.46 - hill(u, 0.17) * (0.62 + s.r(Math.round(u + 0.5)) * 0.16) * (1 - s.gone(Math.floor(u) + 0.5)), up = s.path(top, s.tail, s.head, 0.03); if (up.length < 2) return;
      const under = s.path(0.6).reverse(); shape(c, [...up, ...under]); paint(c, "#ffffff", 0.022, "#6a94c8"); line(c, s.path(0.555, s.tail + 0.05, s.head - 0.05), "#c4dcf4", 0.06, null);
      gaps(s, (u, i, k) => { const p = s.p(u, 0); line(c, [[p[0] + 0.05, p[1] + 0.02], [p[0] + 0.1, p[1] + 0.26]], "#c4dcf4", 0.045 * k, null); star4(c, p[0] - 0.05, p[1] + 0.1, 0.075 * k * Math.max(0, Math.sin(now * 3.4 + i * 2.2)), 0, "#ffffff", "#6ab0f0"); });
      // icicles over the letters
      const tips: [number, number, number][] = []; s.each(0.13, (u, i, k) => { const f = u - Math.floor(u); if (f < 0.32 || f > 0.68) { const p = s.p(u, -0.53); tips.push([p[0], p[1], (0.07 + s.r(i) * 0.11) * Math.min(1, k)]); } }, -0.27);
      for (const [tone, more] of [["#4a8ac8", 0.014], ["#d4eeff", 0]] as const) { c.beginPath(); for (const [x, y, l] of tips) { c.moveTo(x - 0.036 - more, y); c.lineTo(x, y + l + more * 1.6); c.lineTo(x + 0.036 + more, y); } c.fillStyle = tone; c.fill(); }
    } else gaps(s, (u, i, k) => {
      // (going down, it settles on every line, deepest at the sides)
      const y = u + 0.03, pts: Pt[] = []; for (let j = 0; j <= 24; j++) { const x = -0.54 + j * 0.045; pts.push([x, y - (0.07 + 0.42 * Math.exp(-(((Math.abs(x) - 0.47) / 0.12) ** 2)) + s.r(j + i * 7) * 0.02) * k]); }
      shape(c, [...pts, [0.54, y + 0.02], [-0.54, y + 0.02]]); paint(c, "#ffffff", 0.022, "#6a94c8"); line(c, [[-0.48, y - 0.015], [0.48, y - 0.015]], "#c4dcf4", 0.035, null); star4(c, 0.44, y - 0.2 * k, 0.07 * k * Math.max(0, Math.sin(now * 3.4 + i)), 0, "#ffffff", "#6ab0f0");
    });
  }; }, at(s, u) { s.bits({ shape: "flake", colors: ["#8ac4f0", "#c4e4ff"], n: 7, angle: UP, spread: 1.4, speed: [0.8, 2.2], gravity: 3, size: [0.05, 0.09], life: [0.6, 1] }, s.p(u + 0.5, 0)); } },
  // a pixel snake that climbs over walls: short ones, tall ones and low ones
  "Pixels": { play(s) { return (c, now) => {
    const g = 0.125, seen = new Set<number>(), body: Pt[] = []; for (const p of s.path(TOWERS)) { const x = Math.round(p[0] / g), y = Math.round(p[1] / g), id = x * 199 + y; if (!seen.has(id)) { seen.add(id); body.push([x * g, y * g]); } }
    const z = g / 2, wave = Math.floor(now * 10); c.fillStyle = "#123a24"; for (const [x, y] of body) c.fillRect(x - z - 0.018, y - z - 0.018, g + 0.036, g + 0.036);
    body.forEach(([x, y], i) => { c.fillStyle = (i + wave) % 6 < 2 ? "#a8f06a" : i % 2 ? "#3ac85a" : "#2fb04e"; c.fillRect(x - z, y - z, g, g); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x - z, y - z, g, g * 0.25); });
    const h = body[body.length - 1]; if (h) { const q = g * 0.85; c.fillStyle = "#123a24"; c.fillRect(h[0] - q - 0.02, h[1] - q - 0.02, q * 2 + 0.04, q * 2 + 0.04); c.fillStyle = "#4ae06a"; c.fillRect(h[0] - q, h[1] - q, q * 2, q * 2); c.fillStyle = "#fff"; c.fillRect(h[0] - 0.07, h[1] - 0.07, 0.055, 0.055); c.fillRect(h[0] + 0.02, h[1] - 0.07, 0.055, 0.055); c.fillStyle = "#111"; c.fillRect(h[0] - 0.045, h[1] - 0.05, 0.03, 0.03); c.fillRect(h[0] + 0.045, h[1] - 0.05, 0.03, 0.03); if (wave % 6 < 2) { c.fillStyle = "#ff3a5a"; c.fillRect(h[0] - 0.02, h[1] + q, 0.04, 0.09); } }
  }; }, at(s, u) { s.bits({ shape: "pixel", colors: ["#ff3ca0", "#ffe14a", "#3ac8f0"], n: 7, speed: [1, 2.4], gravity: 5, size: [0.03, 0.045], life: [0.3, 0.5] }, s.p(u, 0.48)); } },
  // sprays of cherry that frame each letter: from under one, up through the gap and over the next
  "Blossoms": { play(s) { return (c, now) => {
    cells(s, BOUGH, pts => line(c, pts, "#6a4034", 0.05, "#2f1a18", 0.018));
    s.each(s.few < 1 ? 0.25 : 0.125, (u, i, k) => { const p = s.on(BOUGH, u), a = s.turn(BOUGH, u) + (i % 2 ? 0.8 : -0.8), q = Math.min(1, k) * 0.12, e: Pt = [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; line(c, [p, e], "#6a4034", 0.022, "#2f1a18", 0.01); ball(c, e[0], e[1], 0.034 * k, "#ff9ac0", "#e0588a", 0.012); }, -0.44);
    s.each(s.few < 1 ? 1 / 3 : 0.25, (u, i, k, age) => { const p = s.on(BOUGH, u); put(c, p, i + Math.sin(now * 2 + i) * 0.12, Math.min(1, k), () => flower(c, i % 2 ? 0.17 : 0.13, clamp((age - 0.05) / 0.5), pick(["#ffd4e4", "#ffb4d0", "#ff9ec4"], i), "#f0588a", "#ffd23f")); }, -0.49);
  }; }, at(s, u) { s.bits({ shape: "petal", colors: ["#ffb4d0", "#ffd4e4"], n: 3, speed: [0.3, 0.9], gravity: 1.6, size: [0.045, 0.075], life: [0.8, 1.3] }, s.p(u + 0.5, 0)); } },
  // one stem ties a lucky knot round every letter, with a loop at each corner and a clover where two meet
  "Lucky Clovers": { play(s) { return (c, now) => {
    const clover = (p: Pt, r: number, n: number, turn: number, age: number, lucky: boolean) => put(c, p, turn, r, () => { for (let j = 0; j < n; j++) { const q = E.back(clamp((age - 0.04 - j * 0.06) / 0.2)); if (q <= 0.02) continue; c.save(); c.rotate(j * TAU / n); c.scale(q, q); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.1, -0.3, 0.38, -0.26, 0.31, -0.02); c.bezierCurveTo(0.38, 0.26, 0.1, 0.3, 0, 0); c.closePath(); paint(c, lucky ? "#4fc04a" : "#7ad05a", 0.035, "#1f5a24"); c.beginPath(); c.moveTo(0.05, 0); c.lineTo(0.24, 0); c.strokeStyle = "#c4f4a8"; c.lineWidth = 0.035; c.stroke(); c.restore(); } });
    const lane = sway(KNOT4, u => [Math.sin(now * 2 + u * 9) * 0.008, Math.cos(now * 2.3 + u * 7) * 0.008]);
    cells(s, lane, pts => { line(c, pts, "#4fa83e", 0.04, "#1f5a24", 0.016); line(c, pts, "#a8e07a", 0.011, null); });
    gaps(s, (u, i, k, age) => { clover(s.p(u, 0), 0.62 * (1 - s.gone(u)), 4, Math.PI / 4 + Math.sin(now * 2 + i) * 0.14, age, true); const p = s.p(u + 0.12, -0.12); star4(c, p[0], p[1], 0.08 * Math.max(0, Math.sin(now * 3 + i)) * k, 0, "#fff3a8", "#a8780a"); });
    s.stops((u, i, _k, age) => { for (const d of [-1, 1]) clover(s.p(u, d * 0.5), 0.27 * (1 - s.gone(u)), 3, i + d + Math.sin(now * 2.4 + i) * 0.2, age - 0.1, false); });
  }; } },
  // a candy cane hooked over the corner of every letter, and a sweet at its feet
  "Sweet Tooth": { needs: ["lolly", "candy"], play(s) { return (c, now) => {
    cells(s, CANE, pts => { line(c, pts, "#ffffff", 0.115, "#8a1a3a", 0.022); stripes(c, pts, "#f0384a", 0.115, 0.13, now * 0.2, 0.55, 0.42); line(c, pts.map(p => [p[0] - 0.024, p[1] - 0.008] as Pt), "rgba(255,255,255,.7)", 0.016, null); });
    s.each(0.14, (u, i, k) => { const p = s.p(u, 0.56); ball(c, p[0], p[1], 0.036 * k, pick(["#3ac8f0", "#ffd23f", "#8ae05a", "#ff7ab8"], i), pick(["#1a7aa0", "#b0800a", "#3a8a2a", "#b02a6a"], i), 0.014); }, -0.3);
    s.stops((u, i, k) => { const p = s.p(u, 0.52), a = Math.sin(now * 3 + i * 1.6) * 0.22; s.pic(c, i % 2 ? "lolly" : "candy", p[0], p[1], (i % 2 ? 0.36 : 0.33) * k, a); });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#ff5a9a", "#3ac8f0", "#ffd23f", "#8ae05a"], n: 7, speed: [0.9, 2.6], gravity: 8, size: [0.022, 0.04], life: [0.4, 0.7] }, s.p(u - 0.4, -0.5)); } },
  // a lemon peeled in one go: the peel springs down one gap and up the next
  "Little Lemons": { needs: ["lemon"], play(s) { const lane = (now: number) => sway(PEEL, u => { const w = Math.sin(now * 3 + u * 3) * 0.02; return [0, w]; }); return (c, now) => {
    const l = lane(now), pts = s.path(l), runs: { front: boolean; pts: Pt[] }[] = [];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, k = s.down ? 1 : 0, front = b[k] >= a[k], last = runs[runs.length - 1]; if (last && last.front === front) last.pts.push(b); else runs.push({ front, pts: [a, b] }); }
    for (const front of [false, true]) for (const r of runs) if (r.front === front) { line(c, r.pts, front ? "#ffd81e" : "#fff6c8", front ? 0.095 : 0.075, front ? "#b07a08" : "#d0b060", 0.016); if (front) line(c, r.pts, "#ffee7a", 0.026, null); }
    const p = s.on(l, s.head); s.pic(c, "lemon", p[0], p[1] - E.in(s.bye) * 0.4, 0.46, s.head * 4.5, leaving(s));
  }; }, at(s, u) { s.bits({ shape: "drop", colors: ["#ffd81e", "#ffec7a"], n: 6, angle: UP, spread: 1.2, speed: [1.2, 3], gravity: 9, size: [0.03, 0.055], life: [0.35, 0.6] }, s.on(PEEL, u)); } },
  // breakers: a wave rears up in every gap and curls over, and leaves shells behind it
  "Seashells": { needs: ["shell", "oyster"], play(s) { return (c, now) => {
    const lane = sway(CURL, u => { const k = Math.max(0, u + 0.5 - Math.floor(u + 0.5) - 0.3); return [Math.sin(now * 2.4 + Math.floor(u + 0.5)) * 0.03 * k, Math.sin(now * 2.4 + Math.floor(u + 0.5)) * 0.05 * k]; }), foam: [number, number, number][] = [], under = (p: Pt): Pt => (s.down ? [-0.64, p[1]] : [p[0], 0.64]);
    cells(s, lane, (pts, i) => { const z = pts[pts.length - 1]!, body = (dx: number, dy: number, tone: string, ink = 0) => { const f = s.p(Math.min(s.head, i + 0.62), 0.64), a = under(pts[0]!); shape(c, [...pts.map(p => [p[0] + dx, p[1] + dy] as Pt), f, a]); if (ink) paint(c, tone, ink, "#14507e"); else { c.fillStyle = tone; c.fill(); } }; body(0, 0, "#2a8fc8", 0.022); c.save(); shape(c, [...pts, s.p(Math.min(s.head, i + 0.62), 0.64), under(pts[0]!)]); c.clip(); const d = s.p(0.05, 0.13), e = s.p(0.09, 0.25); body(d[0], d[1], "#4fb8e4"); body(e[0], e[1], "#8cdcf2"); c.restore(); line(c, pts, "#ffffff", 0.045, "#14507e", 0.012);
      if (pts.length > 24) for (let j = 0; j < 6; j++) { const p = pts[Math.round(pts.length * (0.58 + j * 0.08)) - 1] ?? z; foam.push([p[0], p[1] + Math.sin(now * 9 + j * 2 + i) * 0.012, 0.05 - Math.abs(j - 2.5) * 0.006]); } });
    bank(c, foam, "#a8d8f0", "#ffffff", "#ffffff", "#14507e", 0.012);
    s.stops((u, i, k, age) => { const p = s.p(u, 0.55), hop = Math.sin(clamp(age / 0.3) * Math.PI) * 0.28; s.pic(c, i % 2 ? "oyster" : "shell", p[0], p[1] - hop, 0.3 * Math.min(1.1, k), (1 - clamp(age / 0.3)) * 3 + Math.sin(now * 3 + i) * 0.14); });
  }; }, at(s, u) { s.bits({ shape: "bubble", colors: ["#bfe8ff", "#7ac8f0"], n: 4, angle: UP, spread: 0.8, speed: [0.8, 1.9], gravity: 3, size: [0.03, 0.055], life: [0.4, 0.7], jitter: 0.12 }, s.p(u + 0.5, -0.3)); } },
  // joined-up handwriting: a tall looped stroke between every two letters
  "Quills": { needs: ["quill"], play(s) { return (c, now) => {
    line(c, s.path(SCRIPT), "#3434b8", 0.04, "#8c8cf6", 0.012);
    const p = s.on(SCRIPT, s.head), up = E.in(s.bye), busy = Math.min(1, (s.last + 0.5 - s.head) * 6);
    s.pic(c, "quill", p[0] + 0.24 + up * 0.5, p[1] - 0.33 - up * 0.9, 0.8, 0.06 + Math.sin(now * 40) * 0.05 * busy + Math.sin(now * 2.5) * 0.03, leaving(s));
  }; } },
  // a crown of fire: low over the letters, and leaping up between them
  "Little Flames": { play(s) { return (c, now) => {
    // (in a Down word the fire goes from side to side, where it has room to burn upwards)
    const lane = (u: number) => (s.down ? s.weave(u, 0.5) : -0.46); line(c, s.path(lane), "#c0300a", 0.07, "#4a1408", 0.014); line(c, s.path(lane), "#ffb02e", 0.026, null);
    const all: [number, number, number, number, number][] = []; s.each(0.083 / Math.max(0.8, s.few), (u, i, k) => { const p = s.on(lane, u), tall = s.down ? hill(u + 0.5, 0.2) * 0.75 : hill(u, 0.13); all.push([p[0], p[1], (0.12 + s.r(i) * 0.05 + tall * (0.52 + s.r(i, 1) * 0.16)) * Math.min(1, k) * (0.86 + 0.14 * Math.sin(now * 19 + i * 2.3)), Math.sin(now * 11 + i * 1.7) * 0.6, 0.15 + tall * 0.1]); }, -0.5, 0.22);
    all.sort((a, b) => b[2] - a[2]); for (const [x, y, h, w, z] of all) flame(c, x, y, z, h, w);
  }; }, at(s, u) { s.bits({ shape: "spark", colors: ["#ff8a1a", "#ffc23a"], n: 5, size: [0.02, 0.04], speed: [0.6, 1.8], angle: UP, spread: 0.6, gravity: -1.5, life: [0.4, 0.75] }, s.p(u + 0.5, -0.8)); } },
  // a current loose on the board: it jumps along the lines between the squares, never the same way for long
  "Static": { play(s) { return (c, now) => {
    const beat = s.calm ? 1.3 : 0.42, f = Math.floor(now / (s.calm ? 0.3 : 0.07)), side = (i: number) => (s.r(i, Math.floor(now / beat + s.r(i, 90)) % 50) > 0.5 ? -0.5 : 0.5), pts: Pt[] = [], twigs: Pt[][] = [];
    const add = (u: number, v: number, n: number, far: number) => { if (u >= s.tail && u <= s.head) pts.push(s.p(u + (s.r(n + f * 17, 3) - 0.5) * far, v + (s.r(n + f * 13, 4) - 0.5) * far)); };
    for (let i = 0; i - 0.5 <= s.head; i++) { const v = side(i), w = i ? side(i - 1) : 0; for (let j = 1; j < 5; j++) if (v !== w) add(i - 0.5, lerp(w, v, j / 5), i * 40 + j, 0.13); for (let j = 0; j < 7; j++) add(i - 0.5 + j / 7, v, i * 40 + 10 + j, 0.1);
      if (i - 0.5 >= s.tail && i - 0.5 <= s.head) { const d = v < 0 ? -1 : 1, L = 0.3 + s.r(i + f, 6) * 0.35; twigs.push(Array.from({ length: 6 }, (_, j) => s.p(i - 0.5 + (j ? s.r(i * 9 + j + f * 7, 5) - 0.5 : 0) * 0.16, v + d * L * j / 5))); } }
    if (pts.length < 2) return; for (const t of twigs) { stroke(c, t, "#2448e8", 0.07); stroke(c, t, "#9ac4ff", 0.03); }
    line(c, pts, "#2448e8", 0.1, null); line(c, pts, "#ffe23a", 0.042, null); line(c, pts, "#ffffff", 0.014, null);
    for (let i = 0; i - 0.5 <= s.head; i++) { const u = i - 0.5; if (u < s.tail) continue; const p = s.p(u, side(i)); s.glow(c, "#5a8aff", p[0], p[1], 0.22, s.calm ? 0.5 : 0.35 + s.r(i + f, 7) * 0.55); }
  }; }, at(s, u) { s.bits({ shape: "spark", colors: ["#3a7af0", "#ffd23f"], n: 5, speed: [0.8, 2.4], gravity: 3, size: [0.018, 0.034], life: [0.25, 0.45] }, s.p(u + 0.5, 0)); } },
  // the moon takes its time: over two letters, under two, with a phase left at every gap
  "Moonlight": { needs: ["icon:moon"], play(s) { return (c, now) => {
    s.each(0.3 / s.few, (u, _i, k) => { const p = s.on(TIDES, u); s.glow(c, "#6a7ae0", p[0], p[1], 0.27 * k, 0.45); });
    line(c, s.path(TIDES), "#dce4ff", 0.034, "#5a6ad0", 0.018);
    s.each(s.few < 1 ? 0.24 : 0.17, (u, i, k) => { const p = s.on(TIDES, u), a = s.turn(TIDES, u) + (i % 2 ? 1 : -1) * Math.PI / 2; star4(c, p[0] + Math.cos(a) * 0.09, p[1] + Math.sin(a) * 0.09, 0.05 * k * (0.7 + 0.3 * Math.sin(now * 5 + i * 2)), 0.4, "#fff6c8", "#8a7ae0"); }, -0.3);
    s.each(1, (u, i, k) => { if (u > s.head - 0.35 && !s.bye) return; const p = s.on(TIDES, u), r = 0.135 * k, ph = (i % 5) / 4; if (r <= 0.01) return; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); paint(c, "#3a4488", 0.018, "#dce4ff"); c.beginPath(); c.arc(p[0], p[1], r, UP, -UP); c.ellipse(p[0], p[1], r * Math.abs(1 - ph * 2), r, 0, -UP, UP, ph <= 0.5); c.closePath(); c.fillStyle = "#ffe9a0"; c.fill(); }, -0.5);
    const p = s.on(TIDES, s.head), a = leaving(s), y = p[1] - E.in(s.bye) * 0.5; s.glow(c, "#6a7ae0", p[0], y, 0.5, 0.55 * a); s.glow(c, "#ffe08a", p[0], y, 0.32, 0.6 * a); s.pic(c, "icon:moon", p[0], y, 0.46, Math.sin(now * 2.6) * 0.14, a);
  }; } },
  // the sun's day over every three letters: up out of one gap, across the sky, and down into another
  "Sunshine": { lies: true, play(s) { return (c, now) => {
    const pts = s.path(DAY); line(c, pts, "#ff9a1e", 0.085, "#a8500a", 0.018); line(c, pts, "#ffd23f", 0.045, null); line(c, pts, "#fff3b0", 0.016, null);
    const run = (now * 1.7) % (s.last + 3) - 0.5, ray = s.path(DAY, run, run + 0.3); if (ray.length > 1) line(c, ray, "#ffffff", 0.03, null);
    const sun = (p: Pt, r: number, low: boolean, i: number, on = 1) => put(c, p, 0, 1, () => {
      s.glow(c, "#ffb01e", 0, low ? -0.12 : 0, r * 2.6, 0.6 * on); c.globalAlpha = on; const n = low ? 9 : 14, all = low ? Math.PI : TAU; c.beginPath();
      for (let j = 0; j < n; j++) { const a = Math.PI + (j + 0.5) / n * all + (low ? 0 : now * 0.7), up = Math.abs(Math.sin(a)) ** 3, L = low ? r * (1.6 + up * 3.1) : r * (j % 2 ? 1.65 : 1.95), w = low ? 0.09 : 0.15; c.moveTo(Math.cos(a - w) * r, Math.sin(a - w) * r); c.lineTo(Math.cos(a) * (L + Math.sin(now * 5 + j * 2 + i) * 0.015), Math.sin(a) * (L + Math.sin(now * 5 + j * 2 + i) * 0.015)); c.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); }
      c.closePath(); paint(c, "#ffc21e", 0.015, "#b86a08"); c.beginPath(); c.arc(0, 0, r, Math.PI, low ? 0 : Math.PI * 3); c.closePath(); paint(c, "#ff9a1e", 0.02, "#a8500a"); c.beginPath(); c.arc(0, 0, r * 0.7, Math.PI, low ? 0 : Math.PI * 3); c.closePath(); c.fillStyle = "#ffdc5a"; c.fill(); c.globalAlpha = 1; });
    gaps(s, (u, i, k) => { const low = i % 3 === 0; sun(s.p(u, low ? 0.52 : -0.68), (low ? 0.17 : 0.125) * k, low, i); }, 0.45);
    const on = leaving(s); if (on > 0.02) sun(s.on(DAY, s.head), 0.13 * on, false, 9, on);
  }; } },
  // icing poured over the word: it runs down every gap, some further than others, with a cherry on top
  "Cupcake Crumbs": { play(s) { return (c, now) => {
    const long = (i: number, k: number) => (0.3 + s.r(i, 2) * 0.5) * E.out(clamp(k)) , sprinkle = (x: number, y: number, i: number, k: number) => { const a = s.r(i, 1) * 3; line(c, [[x - Math.cos(a) * 0.022 * k, y - Math.sin(a) * 0.022 * k], [x + Math.cos(a) * 0.022 * k, y + Math.sin(a) * 0.022 * k]], pick(["#3ac8f0", "#ffd23f", "#8ae05a", "#a04ad8", "#ffffff"], i), 0.02, null); }, cherry = (x: number, y: number, k: number, i: number, age: number) => { const h = y - (1 - E.land(clamp(age / 0.4))) * 0.6, a = Math.sin(now * 3 + i) * 0.1; line(c, [[x, h - 0.05], [x + 0.05 + a * 0.2, h - 0.17 * k]], "#4a8a3a", 0.022, null); ball(c, x, h, 0.095 * Math.min(1, k), "#f0384a", "#a81428", 0.02); };
    if (!s.down) {
      const drops = new Map<number, number>(); gaps(s, (_u, i, _k, age) => drops.set(i, long(i, age / 0.9) * (1 - s.gone(i - 0.5))));
      const low = (u: number) => { const i = Math.round(u + 0.5), d = Math.abs(u - (i - 0.5)); return -0.43 + Math.sin(u * 13) * 0.02 + (drops.get(i) ?? 0) * (d < 0.075 ? Math.sqrt(1 - (d / 0.075) ** 2) * 0.12 + 0.88 : Math.exp(-(((d - 0.075) / 0.045) ** 2)) * 0.88); }, foot = s.path(low, s.tail, s.head, 0.022), top = s.path(u => -0.62 + Math.sin(u * 9) * 0.015).reverse(); if (foot.length < 2) return;
      shape(c, [...foot, ...top]); paint(c, "#ff9ac4", 0.024, "#a83a68"); line(c, s.path(-0.575, s.tail + 0.06, s.head - 0.06), "#ffd4e6", 0.03, null);
      gaps(s, (u, i, k) => { const d = drops.get(i) ?? 0; if (d > 0.1) line(c, [[u - 0.035, -0.42], [u - 0.035, -0.45 + d * 0.8]], "#ffd4e6", 0.024 * Math.min(1, k), null); });
      s.each(0.07, (u, i, k) => sprinkle(u, -0.51 + (s.r(i) - 0.5) * 0.13, i, k));
      gaps(s, (u, i, k, age) => cherry(u, -0.66, k, i, age));
    } else gaps(s, (u, i, k, age) => {
      const y = u, pts: Pt[] = []; for (let j = 0; j <= 36; j++) { const x = -0.54 + j * 0.03, d = Math.abs(Math.abs(x) - 0.42), l = long(i * 2 + (x > 0 ? 1 : 0), age / 0.9) * (1 - s.gone(u)); pts.push([x, y + 0.05 + l * Math.exp(-((d / 0.07) ** 4))]); }
      shape(c, [[-0.54, y - 0.07 * k], [0.54, y - 0.07 * k], ...pts.reverse()]); paint(c, "#ff9ac4", 0.024, "#a83a68"); line(c, [[-0.48, y - 0.03], [0.48, y - 0.03]], "#ffd4e6", 0.026, null); for (let j = 0; j < 12; j++) sprinkle(-0.45 + j * 0.082, y + (s.r(j + i * 12) - 0.5) * 0.07, j, k); cherry(0.46, y - 0.12, k, i, age);
    });
  }; }, at(s, u) { s.bits({ shape: "rect", colors: ["#3ac8f0", "#ffd23f", "#8ae05a", "#ff5a9a"], n: 6, angle: UP, spread: 1.1, speed: [1, 2.6], gravity: 8, size: [0.02, 0.035], life: [0.4, 0.65] }, s.p(u, -0.55)); } },
  // the letters' ghosts bob on a line over the word: one floats up from it, the next hangs down
  "Letter Ghost": { lies: true, play(s) { return (c, now) => {
    const lane = (u: number) => -0.5 + Math.cos(u * Math.PI) * 0.03 + Math.sin(u * 6 + now * 2) * 0.012; line(c, s.path(lane), "#dfe8ff", 0.034, "#5a6ad8", 0.016);
    gaps(s, (u, i, k, age) => {
      const up = i % 2 === 0, b = s.on(lane, u), far = E.out(clamp(age / 0.7)) * (1 - s.gone(u)) * (up ? -0.62 : 0.6), x = b[0] + Math.sin(now * 1.7 + i * 1.4) * 0.05, y = b[1] + far + Math.sin(now * 2.6 + i) * 0.035;
      line(c, Array.from({ length: 11 }, (_, j) => { const q = j / 10; return [lerp(b[0], x, q * q) + Math.sin(q * 7 + now * 3 + i) * 0.03 * Math.sin(q * Math.PI), lerp(b[1], y - Math.sign(far) * 0.1, q)] as Pt; }), "#dfe8ff", 0.026, "#5a6ad8", 0.014); ball(c, b[0], b[1], 0.045 * k, "#dfe8ff", "#8a9af0", 0.016);
      s.glow(c, "#6a8af0", x, y, 0.3 * k, 0.6); const img = letterOf(s.letters[i] ?? s.letters[i - 1] ?? "A", "#e4ecff", "#5a6ad8"), z = (up ? 0.52 : 0.44) * Math.min(1.05, k) * (1 + Math.exp(-age * 7) * 0.5); put(c, [x, y], s.up + Math.sin(now * 1.7 + i * 1.4) * 0.16, 1, () => { c.drawImage(img, -z / 2, -z / 2, z, z); c.fillStyle = "#2a2f6a"; const blink = Math.sin(now * 1.7 + i * 2) > 0.95 ? 0.15 : 1; for (const o of [-1, 1]) { c.beginPath(); c.ellipse(o * 0.055 * k, -0.03 * k, 0.026 * k, 0.04 * k * blink, 0, 0, 7); c.fill(); } }); }, 0.3, 0.5);
  }; } },
  // three square waves that step round every letter, out of time with each other
  "Square Waves": { play(s) { const lane = (far: number, o: number) => (u: number): Pt => { const x = u + o, f = x + 0.5 - Math.floor(x + 0.5), n = Math.floor(x + 0.5), side = n % 2 ? -1 : 1; return f < 0.06 ? [n - 0.5 - o, lerp(-side, side, (f + 0.06) / 0.12) * far] : f > 0.94 ? [n + 0.5 - o, lerp(side, -side, (f - 0.94) / 0.12) * far] : [n - 0.5 - o + (f - 0.06) / 0.88, side * far]; }; return (c, now) => {
    c.lineJoin = "miter"; for (const [far, o, tone, dark] of [[0.57, 0.07, "#ff4a9a", "#8a1a4a"], [0.5, 0, "#ffb01e", "#8a5a08"], [0.43, -0.07, "#2a94ee", "#14487e"]] as const) { const l = lane(far, o); line(c, s.path(l, undefined, undefined, 0.03), tone, 0.04, dark, 0.012); const span = Math.max(1, s.head - s.tail); for (let j = 0; j < 2; j++) { const u = s.tail + ((now * 1.7 + far * 9 + j * span / 2) % span); if (u < s.head) { const p = s.on(l, u); c.fillStyle = dark; c.fillRect(p[0] - 0.055, p[1] - 0.055, 0.11, 0.11); c.fillStyle = "#fff"; c.fillRect(p[0] - 0.036, p[1] - 0.036, 0.072, 0.072); } } } c.lineJoin = "round";
  }; } },
  // a boxing glove on a scissor arm, that reaches along the word and jabs at the next square
  "Neighbor Nudge": { play(s) { return (c, now) => {
    const jab = Math.max(0, Math.sin(now * 3.4)) ** 8 * 0.16 * (1 - s.bye), wide = 0.13 - jab * 0.18;
    const cross = (d: number) => (u: number) => { const q = (u + 0.5) * 3, i = Math.floor(q), f = q - i; return -0.52 + d * wide * (i % 2 ? 2 * f - 1 : 1 - 2 * f); };
    line(c, s.path(cross(-1), s.tail, s.head, 1 / 12), "#8a94b0", 0.05, "#2f3850", 0.018); line(c, s.path(cross(1), s.tail, s.head, 1 / 12), "#e0e6f4", 0.05, "#2f3850", 0.018);
    s.each(1 / 3, (u, i, k) => { const m = s.p(u, -0.52); ball(c, m[0], m[1], 0.036 * k, "#ffd23f", "#c8860a", 0.014); if (i % 2) return; for (const d of [-1, 1]) { const p = s.p(u + 1 / 6, -0.52 + d * wide); if (u + 1 / 6 < s.head) ball(c, p[0], p[1], 0.028 * k, "#ffd23f", "#c8860a", 0.012); } }, -0.5 + 1 / 6);
    const on = leaving(s), p = s.p(s.head + 0.1 + jab, -0.52), z = E.back(clamp(s.t / 0.25)); c.globalAlpha = on; put(c, p, s.way, z, () => {
      c.beginPath(); c.roundRect(-0.15, -0.115, 0.13, 0.23, 0.03); paint(c, "#ffffff", 0.018, "#2f3850"); line(c, [[-0.085, -0.09], [-0.085, 0.09]], "#ffb0b8", 0.025, null);
      c.beginPath(); c.moveTo(-0.02, -0.15); c.bezierCurveTo(0.12, -0.23, 0.3, -0.17, 0.3, 0.0); c.bezierCurveTo(0.3, 0.17, 0.14, 0.2, -0.02, 0.15); c.closePath(); paint(c, "#f0384a", 0.022, "#5a0e1c"); c.beginPath(); c.ellipse(0.07, -0.13, 0.095, 0.055, -0.25, 0, 7); paint(c, "#ff6a78", 0.018, "#5a0e1c"); line(c, [[0.17, -0.09], [0.225, -0.035]], "#ffd0d6", 0.03, null); }); c.globalAlpha = 1;
    s.stops((u, _i, _k, age) => { const e = clamp(age / 0.45); if (e >= 1) return; const m = s.p(u + 0.62, -0.52); c.globalAlpha = 1 - e; for (let j = -1; j <= 1; j++) { const a = s.way + j * 0.7, r = 0.2 + E.out(e) * 0.12; line(c, [[m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r], [m[0] + Math.cos(a) * (r + 0.1), m[1] + Math.sin(a) * (r + 0.1)]], "#ffb01e", 0.035, "#8a5a08", 0.01); } c.globalAlpha = 1; });
  }; }, at(s) { s.shove(0.09, 0); } },

  ...GRAND
};
