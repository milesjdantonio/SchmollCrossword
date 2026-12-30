// What each typing trail does (trail-stage.ts plays them). The rarer it is, the more there is to it: a common one is a
// puff of something, an uncommon one falls, splashes or bounces, a rare one has something performing on the square, an
// epic one a creature or a machine, and a legendary one travels from square to square along the word.
import type { C, Pt, SceneOf, Trail } from "./trail-stage";
import { clamp, crown, E, edge, edgeAt, flame, flower, INK, jag, lerp, letterOf, line, paint, petal, pick, rand, seg, star4, taper, TAU } from "./trail-art";
import { GRAND } from "./trail-grand";

const UP = -Math.PI / 2;

/** things kicked up from the foot of the square, that rock their way down again */
function kicked(t: Trail, names: string[], n: number, size: number): void {
  const list = Array.from({ length: Math.round(n * t.few) + 1 }, (_, i) => ({ name: pick(names, i), vx: t.back * rand(0.1, 0.9) + rand(-0.35, 0.35), top: rand(0.55, 1.15), p: rand(0, 6), v: rand(4, 7), s: size * rand(0.8, 1.2), wait: i * 0.025 }));
  t.put(0, 1.15, (c, _k, now) => {
    for (const l of list) {
      const a = Math.max(0, now - l.wait), up = Math.min(1, a / 0.28), down = Math.max(0, a - 0.28), y = 0.25 - E.out(up) * (l.top + 0.35) + down * 0.95, x = l.vx * E.out(Math.min(1, a / 0.5)) * 0.8 + Math.sin(down * l.v + l.p) * 0.13 * Math.min(1, down * 4);
      if (a > 0) t.pic(c, l.name, x, y, l.s, l.p + (up < 1 ? up * 4 : 4 + Math.sin(down * l.v + l.p) * 0.8), Math.min(1, (1.1 - now) * 3.5), 1, 0.45 + 0.55 * Math.abs(Math.cos(a * l.v + l.p)));
    }
  });
}

export const SCENES: Record<string, SceneOf> = {
  // ---- common ----
  "Sparkle": { play(t) {
    [[t.back * 0.42, -0.5, 0.34, 0], [-t.back * 0.4, -0.38, 0.24, 0.1], [t.back * 0.02, -0.82, 0.22, 0.2], [t.back * 0.56, 0.2, 0.17, 0.16]].forEach(([x, y, r, wait], i) =>
      t.put(wait!, 0.42, (c, k) => star4(c, x!, y! - k * 0.08, r! * Math.sin(Math.PI * Math.sqrt(k)), i + k * 1.3, i % 2 ? "#fff3b8" : "#ffd23f", "#b0700a")));
    t.cue(0.05, () => t.bits({ shape: "glint", colors: ["#f0a818", "#ffd23f"], n: 6, speed: [0.8, 2.2], gravity: 3, size: [0.02, 0.04] }, [0, -0.45]));
  } },
  "Dust": { play(t) {
    const list = Array.from({ length: 8 }, (_, i) => ({ s: i % 2 ? 1 : -1, far: rand(0.25, 0.62) * (i % 2 === (t.back < 0 ? 1 : 0) ? 0.72 : 1), r: rand(0.13, 0.21), up: rand(0.02, 0.2), turn: rand(-1, 1), wait: i * 0.012 }));
    t.put(0, 0.62, (c, _k, now) => { for (const d of list) { const k = seg(now, d.wait, 0.6), e = E.out(k); if (k > 0) t.puff(c, "#dcc49c", "#9a7c52", d.s * (0.1 + e * d.far), 0.44 - e * d.up, d.r * (0.45 + e * 0.6), (1 - k) * 1.6, d.turn * e); } });
    t.cue(0, () => t.bits({ shape: "circle", colors: ["#a8875a", "#c8a878"], n: 6, angle: UP, spread: 1.2, speed: [1, 2.4], gravity: 9, size: [0.018, 0.035], life: [0.3, 0.5] }, [0, 0.42]));
  } },
  "Leaf Litter": { needs: ["leaf"], play(t) { kicked(t, ["leaf"], 5, 0.36); } },
  "Autumn Bits": { needs: ["leafAutumn", "maple"], play(t) {
    const list = Array.from({ length: 5 }, (_, i) => ({ a: i * TAU / 5, name: i % 2 ? "maple" : "leafAutumn", r: rand(0.5, 0.66), v: rand(5, 9) }));
    t.put(0, 0.95, (c, k, now) => {
      // the little whirlwind that carries them
      c.globalAlpha = Math.min(1, k * 5, (1 - k) * 2) * 0.7;
      for (const [h, w] of [[0.36, 0.3], [0.05, 0.42], [-0.3, 0.56], [-0.62, 0.68]] as Pt[]) { const a = now * 11 + h * 3, pts: Pt[] = Array.from({ length: 9 }, (_, i) => [Math.cos(a + i * 0.32) * w + t.back * k * 0.35, h - k * 0.25 + Math.sin(a + i * 0.32) * w * 0.24]); taper(c, pts, "#a08468", 0.07); }
      for (const l of list) { const a = l.a + now * 9, up = 0.3 - k * 1.15, w = l.r * (0.55 + k * 0.6); t.pic(c, l.name, Math.cos(a) * w + t.back * k * 0.35, up + Math.sin(a) * w * 0.32, 0.44 * Math.min(1, k * 6), now * l.v, Math.min(1, (1 - k) * 3), Math.cos(now * l.v * 1.3)); }
    });
  } },
  "Ink Drops": { play(t) {
    const blot = (n: number) => { const p = Array.from({ length: n }, (_, i) => ({ a: i / n * TAU, r: i % 2 ? rand(0.95, 1.5) : rand(0.6, 0.75) })); return (c: C, x: number, y: number, r: number) => { c.beginPath(); p.forEach((q, i) => { const m = p[(i + 1) % n]!, x1 = x + Math.cos(q.a) * q.r * r, y1 = y + Math.sin(q.a) * q.r * r, x2 = x + Math.cos(m.a) * m.r * r, y2 = y + Math.sin(m.a) * m.r * r; if (!i) c.moveTo((x1 + x2) / 2, (y1 + y2) / 2); else c.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2); }); const q = p[0]!, m = p[1]!; c.quadraticCurveTo(x + Math.cos(q.a) * q.r * r, y + Math.sin(q.a) * q.r * r, x + (Math.cos(q.a) * q.r + Math.cos(m.a) * m.r) * r / 2, y + (Math.sin(q.a) * q.r + Math.sin(m.a) * m.r) * r / 2); c.closePath(); c.fill(); }; };
    const big = blot(12), small = blot(12), b = t.back;
    t.put(0, 0.85, (c, k, now) => {
      c.globalAlpha = Math.min(1, (1 - k) * 2.6); c.fillStyle = "#3d3dcc"; c.strokeStyle = "#8080f2"; c.lineWidth = 0.022;      // (a lighter rim, for dark boards)
      big(c, b * 0.44, -0.46, 0.21 * E.back(clamp(now / 0.13))); c.stroke(); small(c, -b * 0.4, 0.38, 0.12 * E.back(seg(now, 0.06, 0.19))); c.stroke();
      for (const [x, len, w] of [[b * 0.5, 0.66, 0.05], [b * 0.37, 0.4, 0.038], [b * 0.6, 0.3, 0.03]] as const) { const e = E.both(seg(now, 0.08, 0.6)) * len; c.beginPath(); c.roundRect(x - w / 2, -0.44, w, e, w / 2); c.fill(); c.beginPath(); c.arc(x, -0.44 + e, w * 0.95, 0, 7); c.fill(); }
      c.fillStyle = "#b4b4ff"; c.beginPath(); c.ellipse(b * 0.44 - 0.07, -0.53, 0.05 * Math.min(1, now / 0.13), 0.026, -0.6, 0, 7); c.fill();
    });
    t.cue(0, () => t.bits({ shape: "circle", colors: ["#3d3dcc", "#6464e0"], n: 7, speed: [1.2, 3], gravity: 7, size: [0.02, 0.045], life: [0.3, 0.55] }, [b * 0.44, -0.46]));
  } },
  "Gold Dust": { play(t) {
    const b = t.back, flakes = Array.from({ length: Math.round(16 * t.few) + 4 }, (_, i) => ({ t: i * 0.016, x: rand(-0.12, 0.12), y: rand(-0.1, 0.1), r: rand(0.035, 0.07), v: rand(6, 14), tone: pick(["#ffce2e", "#f0a010", "#ffe27a"], i), fall: rand(0.5, 1.3) }));
    t.put(0, 0.75, (c, _k, now) => {
      for (const f of flakes) {
        const k = seg(now, f.t, f.t + 0.5);
        if (k <= 0 || k >= 1) continue;
        const a = -0.5 + k * 2.9, x = -b * Math.cos(a) * (0.42 + k * 0.2) + f.x, y = -0.36 - Math.sin(a) * 0.36 + k * k * f.fall + f.y;
        c.save(); c.translate(x, y); c.rotate(a * 2); c.scale(1, Math.abs(Math.sin(k * f.v)) * 0.85 + 0.15);
        c.globalAlpha = Math.min(1, (1 - k) * 3); c.beginPath(); c.moveTo(-f.r, 0); c.lineTo(0, -f.r); c.lineTo(f.r, 0); c.lineTo(0, f.r); c.closePath(); paint(c, f.tone, 0.014, "#8a4f04"); c.restore();
      }
    });
    t.put(0.12, 0.4, (c, k) => { star4(c, b * 0.44, -0.6, 0.2 * Math.sin(Math.PI * k), k * 1.5, "#ffe27a", "#a8660a"); });
  } },
  "Lilac Mist": { play(t) {
    const list = [-0.32, 0, 0.32].map((x, i) => ({ x, p: rand(0, 6), h: rand(1.0, 1.35), wait: i * 0.07 }));
    t.put(0, 1, (c, _k, now) => {
      for (const w of list) {
        const k = seg(now, w.wait, 0.98); if (k <= 0) continue;
        const pts: Pt[] = Array.from({ length: 12 }, (_, i) => { const u = i / 11, h = u * w.h * E.out(Math.min(1, k * 1.5)); return [w.x + Math.sin(u * 6 + w.p + now * 5) * 0.17 * u, 0.36 - h - k * 0.3]; });
        const a = Math.min(1, k * 5, (1 - k) * 1.7); pts.forEach((p, i) => { if (i % 2) t.glow(c, "#a06ae8", p[0], p[1], 0.2 + i * 0.012, a * 0.42); });
        c.globalAlpha = a * 0.9; taper(c, pts.slice().reverse(), "#b48af0", 0.085); taper(c, pts.slice().reverse(), "#e8d8ff", 0.034);
      }
    });
  } },
  // ---- uncommon ----
  "Confetti": { needs: ["party"], play(t) {
    const b = t.back, tones = ["#f0384a", "#ffb81e", "#35b85a", "#2a94ee", "#a04ad8", "#ff6ab8"];
    t.put(0, 0.6, (c, k) => t.pic(c, "party", b * (0.52 + Math.sin(Math.min(1, k * 5) * Math.PI) * 0.1), 0.34 + Math.sin(Math.min(1, k * 5) * Math.PI) * 0.07, 0.72 * Math.min(1, k * 14), 0, Math.min(1, (1 - k) * 4), b < 0 ? 1 : -1));
    t.cue(0.05, () => { t.bits({ shape: "rect", colors: tones, n: 20, angle: UP - b * 0.5, spread: 0.42, speed: [3.2, 7], gravity: 9, drag: 2.4, size: [0.06, 0.11], life: [0.7, 1.1] }, [b * 0.32, 0.12]); });
    // streamers that curl as they go
    [0, 1, 2].forEach(i => t.put(0.05, 0.8, (c, k) => { const a = -1.15 - i * 0.42, far = E.out(k) * (1.05 + i * 0.1), pts: Pt[] = Array.from({ length: 14 }, (_, j) => { const u = j / 13 * far; return [b * 0.32 - b * Math.cos(a) * u + Math.sin(j * 1.5 + k * 6) * 0.05, 0.12 + Math.sin(a) * u + k * k * 0.75 + Math.cos(j * 1.5) * 0.04]; }); c.globalAlpha = Math.min(1, (1 - k) * 2.5); line(c, pts.slice(Math.floor(k * 6)), tones[i * 2]!, 0.045, null); }));
  } },
  "Bubbles": { needs: ["bubble"], play(t) {
    [[-0.3, 0.34, 0, 0.62], [0.2, 0.46, 0.09, 0.8], [-0.04, 0.25, 0.24, 0.55]].forEach(([x, size, wait, life], i) => {
      const at = (k: number): Pt => [x! + Math.sin(k * 6 + i * 2) * 0.09, -0.4 - E.both(k) * 0.72];
      t.put(wait!, life!, (c, k) => { const p = at(k), w = 1 + Math.sin(k * 22 + i) * 0.07; t.glow(c, "#4ab4f0", p[0], p[1], size! * 0.62, 0.3); t.pic(c, "bubble", p[0], p[1], size! * E.back(clamp(k * 3.4)), 0, 1, w, 2 - w); });
      t.put(wait! + life!, 0.2, (c, k) => { const p = at(1); c.globalAlpha = 1 - k; for (let a = 0; a < 7; a++) { const q = a / 7 * TAU + i, r = size! * (0.4 + E.out(k) * 0.35); line(c, [[p[0] + Math.cos(q) * r * 0.8, p[1] + Math.sin(q) * r * 0.8], [p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r]], "#3a9ae0", 0.035, null); } });
    });
  } },
  "Acorns": { needs: ["acorn"], play(t) {
    const b = t.back, one = (wait: number, size: number, x0: number, dir: number) => { const floor = -0.48 - size * 0.42; t.put(wait, 1.0, (c, k, now) => {
      const fall = 0.21; let y: number, x = x0; const r = dir * now * 5;
      if (now < fall) y = lerp(-1.75, floor, (now / fall) ** 2); else { const a = now - fall; x += dir * a * 0.95; y = a < 0.34 ? floor - 0.5 * (1 - ((a - 0.17) / 0.17) ** 2) : a < 0.54 ? floor - 0.16 * (1 - ((a - 0.44) / 0.1) ** 2) : floor + Math.max(0, a - 0.54) ** 2 * 7; }
      const hit = Math.exp(-(((now - fall) / 0.035) ** 2)); t.pic(c, "acorn", x, y + hit * size * 0.1, size, now < fall ? 0.2 : r, Math.min(1, (1 - k) * 5), 1 + hit * 0.25, 1 - hit * 0.28); }); };
    one(0, 0.52, b * 0.02, b); if (t.few === 1) one(0.13, 0.34, -b * 0.3, b);
    t.put(0.2, 0.34, (c, k) => { for (const s of [-1, 1]) t.puff(c, "#d8c4a0", "#94784e", s * (0.12 + E.out(k) * 0.26), -0.5, 0.07 + k * 0.07, (1 - k) * 1.3); });
  } },
  "Fireflies": { play(t) {
    const list = [0, 1, 2].map(i => ({ p: i * 2.1 + rand(0, 0.6), a: rand(0.44, 0.6), v: rand(3.4, 4.6) * (i % 2 ? -1 : 1), up: rand(0.05, 0.4) })), at = (f: typeof list[0], now: number, k: number): Pt => [Math.cos(f.p + now * f.v) * f.a, -0.28 - k * f.up * 1.4 + Math.sin((f.p + now * f.v) * 2) * 0.22];
    t.put(0, 1.15, (c, k, now) => { for (const f of list) {
      const a = Math.min(1, k * 6, (1 - k) * 3), [x, y] = at(f, now, k), beat = 0.65 + 0.35 * Math.sin(now * 7 + f.p);
      for (let q = 5; q > 0; q--) { const [px, py] = at(f, now - q * 0.028, k); t.glow(c, "#9ad01a", px, py, 0.13 - q * 0.014, a * 0.3); }
      t.glow(c, "#a8d818", x, y, 0.34, a * beat * 0.75);
      c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(1.6, 1.6); c.translate(-x, -y); const flap = Math.sin(now * 70 + f.p) * 0.4; c.fillStyle = "rgba(190,215,235,.85)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 0.05, y - 0.055, 0.075, 0.028, s * (-0.5 + flap), 0, 7); c.fill(); }
      c.beginPath(); c.ellipse(x, y - 0.012, 0.034, 0.055, 0, 0, 7); c.fillStyle = "#3a2a22"; c.fill(); c.beginPath(); c.ellipse(x, y + 0.042, 0.04, 0.05, 0, 0, 7); c.fillStyle = "#f4ff6a"; c.fill(); c.restore();
    } });
  } },
  "Neon Dots": { play(t) {
    const tones = ["#ff2e9a", "#12c8f0", "#1fd06a"];
    t.put(0, 0.95, (c, k, now) => { tones.forEach((tone, i) => {
      const head = E.both(seg(now, 0, 0.42)) * 0.42 + i / 3 + now * 0.35, tailEnd = head - 0.3 * Math.min(1, now / 0.18) * (1 - E.in(seg(k, 0.55, 1))), pts = edge(tailEnd, head, 0.5), p = edgeAt(head, 0.5), a = Math.min(1, (1 - k) * 4);
      c.globalAlpha = a * 0.28; line(c, pts, tone, 0.2, null); c.globalAlpha = a; line(c, pts, tone, 0.085, null); line(c, pts, "#ffffff", 0.026, null);
      t.glow(c, tone, p[0], p[1], 0.26, a * 0.8); c.globalAlpha = a; c.beginPath(); c.arc(p[0], p[1], 0.075, 0, 7); c.fillStyle = tone; c.fill(); c.beginPath(); c.arc(p[0], p[1], 0.035, 0, 7); c.fillStyle = "#fff"; c.fill();
    }); });
  } },
  "Frost": { play(t) {
    const ferns = [[-0.5, -0.5, 0.79], [0.5, -0.5, 2.36], [0.5, 0.5, -2.36], [-0.5, 0.5, -0.79]].map(([x, y, a], i) => ({ x: x!, y: y!, wait: i * 0.035, arms: [-0.62, 0, 0.62].map((o, j) => ({ a: a! + o, len: (j === 1 ? 0.4 : 0.46) * rand(0.85, 1.1) })) }));
    t.put(0, 0.95, (c, k, now) => { c.globalAlpha = Math.min(1, (1 - k) * 3); for (const [tone, w] of [["#2f86d0", 0.062], ["#dff4ff", 0.026]] as const) { c.strokeStyle = tone; c.lineWidth = w; c.beginPath(); for (const f of ferns) { const g = E.out(seg(now, f.wait, f.wait + 0.3)); for (const m of f.arms) { const L = m.len * g; c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(m.a) * L, f.y + Math.sin(m.a) * L); for (const u of [0.4, 0.66, 0.86]) { if (g < u) continue; const bx = f.x + Math.cos(m.a) * L * u, by = f.y + Math.sin(m.a) * L * u, q = (1 - u * 0.75) * 0.24 * seg(g, u, 1); for (const s of [-0.85, 0.85]) { c.moveTo(bx, by); c.lineTo(bx + Math.cos(m.a + s) * q, by + Math.sin(m.a + s) * q); } } } } c.stroke(); } });
    t.cue(0.1, () => t.bits({ shape: "flake", colors: ["#6ab8f0", "#a8dcff"], n: 5, speed: [0.5, 1.6], gravity: 1.6, size: [0.07, 0.11], life: [0.6, 0.9] }, [0, -0.5]));
    t.cue(0.68, () => ferns.forEach(f => t.bits({ shape: "glint", colors: ["#8accf8", "#4a9ae0"], n: 4, speed: [0.5, 1.6], gravity: 7, size: [0.025, 0.045], life: [0.3, 0.5] }, [f.x * 0.8, f.y * 0.8])));
  } },
  "Welding": { play(t) {
    const go = 0.46, cool = ["#fff6c8", "#ffd84a", "#ff9a1e", "#e8500e", "#8a3a2a", "#5a5260"], steps = 24, flip = t.back;
    t.put(0, 1, (c, k, now) => {
      const tip = E.both(clamp(now / go));
      c.save(); c.scale(flip, 1);
      for (let i = 0; i < steps * tip; i++) { const age = now - (i / steps) * go, a = clamp((1 - k) * 4); c.globalAlpha = a; line(c, edge(i / steps, Math.min(tip, (i + 1.2) / steps), 0.485), pick(cool, Math.min(cool.length - 1, Math.floor(age * 11))), 0.075, null); }
      c.restore();
      if (now < go + 0.04) { const p = edgeAt(tip, 0.485); p[0] *= flip; t.glow(c, "#ff8a1a", p[0], p[1], 0.42, 0.75); c.beginPath(); c.arc(p[0], p[1], 0.075, 0, 7); c.fillStyle = "#fff"; c.fill(); }
    });
    t.every(0, go, 0.035 / t.few, k => { const p = edgeAt(E.both(k), 0.485); t.bits({ shape: "spark", colors: ["#ff9a1e", "#ffc83a", "#f06010"], n: 3, speed: [1.4, 3.8], gravity: 11, size: [0.025, 0.045], life: [0.3, 0.6] }, [p[0] * flip, p[1]]); });
  } },
  "Raindrops": { needs: ["drop"], play(t) {
    [[-0.3, 0, 0.44], [0.27, 0.1, 0.38], [0.02, 0.2, 0.47]].forEach(([x, wait, floor]) => {
      t.put(wait!, 0.2, (c, k) => t.pic(c, "drop", x!, lerp(-1.05, floor! - 0.14, k * k), 0.34, 0, 1, 0.84, 1.16));
      t.put(wait! + 0.2, 0.42, (c, k) => {
        c.globalAlpha = 1 - k; c.strokeStyle = "#1f7ad0";
        for (const q of [0, 0.3]) { const e = clamp((k - q) / (1 - q)); if (e > 0) { c.lineWidth = 0.035 * (1 - e); c.beginPath(); c.ellipse(x!, floor!, 0.1 + e * 0.27, 0.035 + e * 0.085, 0, 0, TAU); c.stroke(); } }
        c.globalAlpha = Math.min(1, (1 - k) * 2.4); crown(c, x!, floor!, 0.27, k, "#6cc4ff", "#1f6cc0");
      });
    });
  } },
  "Music Notes": { needs: ["note", "notes"], play(t) {
    const b = t.back, wave = (x: number, now: number) => Math.sin(x * 4.4 - now * 7) * 0.11 * (0.3 + x);
    t.put(0, 1.15, (c, k, now) => {
      const long = E.out(clamp(now / 0.35)) * 1.5, a = Math.min(1, (1 - k) * 2.6);
      c.globalAlpha = a * 0.85;
      for (let l = 0; l < 5; l++) line(c, Array.from({ length: 12 }, (_, i) => { const x = i / 11 * long; return [b * (x - 0.42), -0.62 - l * 0.105 - x * 0.2 + wave(x, now)] as Pt; }), "#6a5ab0", 0.024, null);
      [[0.12, 1, "note"], [0.58, 3, "notes"], [1.04, 2, "note"]].forEach(([x0, l, name], i) => { const x = (x0 as number) + now * 0.12; if (x > long) return; const hop = Math.abs(Math.sin(now * 8 - i * 0.9)) * 0.13; t.pic(c, name as string, b * (x - 0.42), -0.62 - (l as number) * 0.105 - x * 0.2 + wave(x, now) - 0.06 - hop, 0.46 * E.back(seg(now, i * 0.09, i * 0.09 + 0.18)), Math.sin(now * 8 - i) * 0.2, a); });
    });
  } },
  // ---- rare ----
  "Petals": { play(t) {
    const b = t.back, list = Array.from({ length: Math.round(9 * t.few) + 1 }, (_, i) => ({ wait: i * 0.06, o: rand(-0.3, 0.3), p: rand(0, 6), v: rand(5, 8), size: rand(0.2, 0.29), tone: pick(["#ff9ac0", "#ffc4d8", "#ff7aa8"], i) }));
    const way = (k: number): Pt => [b * (1.25 - k * 1.55), -0.15 - Math.sin(k * 5.4) * 0.42 - k * 0.5];
    t.put(0, 1.2, (c, k, now) => {
      c.globalAlpha = Math.min(1, k * 6, (1 - k) * 2) * 0.55; for (const o of [-0.13, 0.12]) taper(c, Array.from({ length: 12 }, (_, i) => { const p = way(clamp(now * 1.15 - 0.5 + i / 11 * 0.5)); return [p[0], p[1] + o]; }), "#f4a8c4", 0.045);
      for (const f of list) { const q = seg(now, f.wait, f.wait + 0.82); if (q <= 0 || q >= 1) continue; const p = way(q); c.save(); c.globalAlpha = Math.min(1, q * 7, (1 - q) * 4); c.translate(p[0] + f.o, p[1] + f.o * Math.sin(now * 6 + f.p)); c.rotate(f.p + now * f.v * 0.6); c.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(now * f.v + f.p))); c.translate(-f.size / 2, 0); petal(c, f.size, f.size * 0.85, f.tone, "#f0588a"); c.restore(); }
    });
  } },
  "Snow": { play(t) {
    const b = t.back, hit = 0.2, lumps = Array.from({ length: 7 }, (_, i) => 0.09 + 0.07 * Math.sin(i * 1.9) ** 2);
    t.put(0, hit, (c, k) => { const x = b * lerp(1.7, 0.02, k), y = lerp(-0.9, -0.62, k) - Math.sin(Math.PI * k) * 0.45; for (let q = 1; q < 4; q++) t.puff(c, "#ffffff", "#9ab8dc", x + b * q * 0.13, y - 0.02 * q, 0.1 - q * 0.02, 0.6 - q * 0.12); t.puff(c, "#eef6ff", "#5a80b8", x, y, 0.24, 1, k * 9); });
    // it bursts, and leaves a cap of snow that slides off the back
    t.put(hit, 1, (c, k, now) => {
      const slide = E.in(seg(now, 0.5, 1)), grow = E.back(clamp(now / 0.14));
      c.save(); c.translate(b * slide * 0.5, slide * 0.75); c.rotate(b * slide * 0.7); c.globalAlpha = Math.min(1, (1 - k) * 4);
      c.beginPath(); c.moveTo(-0.52, -0.46); lumps.forEach((h, i) => { const x = -0.52 + (i + 0.5) / 7 * 1.04; c.quadraticCurveTo(x - 0.05, -0.5 - h * 1.9 * grow, x + 0.075, -0.5 - h * grow); }); c.lineTo(0.52, -0.46); for (let i = 5; i >= 0; i--) c.quadraticCurveTo(-0.52 + (i + 0.5) / 6 * 1.04, -0.46 + (i % 2 ? 0.17 : 0.07) * grow, -0.52 + i / 6 * 1.04, -0.46); c.closePath(); paint(c, "#ffffff", 0.026, "#7a9cc8"); c.restore();
      if (now < 0.45) { const e = E.out(now / 0.45); for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.44; t.puff(c, "#ffffff", "#a4c0e0", Math.cos(a) * e * 0.62, -0.62 + Math.sin(a) * e * 0.44, 0.13 * (1 - e * 0.5), 1.3 * (1 - e), i); } }
    });
    t.cue(hit, () => t.bits({ shape: "flake", colors: ["#8ac4f0", "#c4e4ff"], n: 8, angle: UP, spread: 1.4, speed: [1, 3], gravity: 3.4, size: [0.07, 0.12], life: [0.6, 1] }, [0, -0.6]));
  } },
  "Pixels": { play(t) {
    const g = 0.125, tones = ["#ffffff", "#ffe14a", "#ff9a1e", "#ff3ca0", "#8a3af0", "#3a3a8a"], cells: { x: number; y: number; d: number; r: number }[] = [];
    for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d <= 6.3) cells.push({ x, y, d, r: Math.random() }); }
    // drawn like an old arcade explosion: a new picture twelve times a second
    t.put(0, 0.6, (c, k) => { const f = Math.floor(k * 8), out = [1.2, 2.6, 4, 5.2, 6, 6.4, 6.4, 6.4][f]!, inn = [-1, -1, 1.6, 3.2, 4.3, 4.6, 4.9, 5.2][f]!, thin = [0, 0, 0.05, 0.2, 0.4, 0.62, 0.8, 0.92][f]!;
      for (const p of cells) { if (p.d > out || p.d < inn || p.r < thin) continue; const x = p.x * g - g / 2, y = -0.5 + p.y * g - g / 2, tone = tones[Math.min(5, Math.floor((p.d - inn) / Math.max(1, out - inn) * 2.2 + f * 0.55))]!; c.fillStyle = tone; c.fillRect(x, y, g * 0.96, g * 0.96); c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(x, y, g * 0.96, g * 0.2); c.fillStyle = "rgba(20,10,50,.3)"; c.fillRect(x, y + g * 0.76, g * 0.96, g * 0.2); } });
    [[-0.6, -1], [0.45, -1.25], [-0.2, -1.5]].forEach(([x, y], i) => t.put(0.22 + i * 0.07, 0.4, (c, k) => { const s = 0.15, f = Math.floor(k * 5); if (f === 3) return; const X = Math.round(x! / g) * g, Y = Math.round((y! + k * 0.45) / g) * g; c.fillStyle = "#2a2060"; c.fillRect(X - s / 2 - 0.03, Y - s / 2 - 0.03, s + 0.06, s + 0.06); c.fillStyle = pick(["#39e08a", "#3ac8f0", "#ff3ca0"], i); c.fillRect(X - s / 2, Y - s / 2, s, s); c.fillStyle = "#fff"; c.fillRect(X - s / 2, Y - s / 2, s * 0.35, s * 0.35); }));
  } },
  "Blossoms": { play(t) {
    const b = t.back;
    t.put(0, 1.2, (c, k, now) => { for (const [x, y, r, wait, tone] of [[b * 0.4, -0.58, 0.4, 0, "#ffb4d0"], [-b * 0.22, -0.72, 0.28, 0.12, "#ffd4e4"], [b * 0.06, -0.98, 0.21, 0.22, "#ff94bc"]] as const) { c.save(); c.globalAlpha = Math.min(1, (1 - k) * 4); c.translate(x, y); c.rotate(b * (0.4 - now * 0.35)); flower(c, r, seg(now, wait, wait + 0.42), tone, "#f0588a", "#ffd23f"); c.restore(); } });
    [0, 1, 2].forEach(i => { const p = rand(0, 6); t.put(0.6 + i * 0.09, 0.75, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 3); c.translate(b * (0.42 - i * 0.26 + k * 0.3) + Math.sin(k * 7 + p) * 0.1, -0.6 + k * 0.95); c.rotate(p + k * 4); c.scale(1, Math.abs(Math.cos(k * 8 + p)) * 0.8 + 0.2); petal(c, 0.2, 0.17, "#ffb4d0", "#f0588a"); }); });
  } },
  "Lucky Clovers": { play(t) {
    t.put(0, 1.2, (c, k, now) => {
      const up = E.back(clamp(now / 0.24)), spin = E.both(seg(now, 0.5, 0.95)) * TAU, y = -0.5 - up * 0.52, lean = Math.sin(now * 5) * 0.08 * t.back;
      c.globalAlpha = Math.min(1, (1 - k) * 4); line(c, [[0, -0.48], [lean * 0.6, (y - 0.48) / 2], [lean, y]], "#3f9a3a", 0.06);
      c.translate(lean, y); c.scale(Math.cos(spin) || 0.01, 1);
      for (let i = 0; i < 4; i++) { const q = E.back(seg(now, 0.13 + i * 0.075, 0.32 + i * 0.075)); if (q <= 0.02) continue; c.save(); c.rotate(-Math.PI * 0.75 + i * Math.PI / 2); c.scale(q, q); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.1, -0.3, 0.38, -0.26, 0.31, -0.02); c.bezierCurveTo(0.38, 0.26, 0.1, 0.3, 0, 0); c.closePath(); paint(c, "#4fc04a", 0.03); c.beginPath(); c.moveTo(0.05, 0); c.lineTo(0.25, 0); c.strokeStyle = "#b4f098"; c.lineWidth = 0.03; c.stroke(); c.restore(); }
    });
    t.put(0.86, 0.36, (c, k) => star4(c, t.back * -0.28, -1.26, 0.25 * Math.sin(Math.PI * k), k * 1.6, "#fff3a8", "#a8780a"));
    t.cue(0.42, () => t.bits({ shape: "glint", colors: ["#ffc81e", "#6ad05a"], n: 8, speed: [0.9, 2.2], gravity: 3, size: [0.025, 0.045], life: [0.4, 0.7] }, [0, -1]));
  } },
  "Sweet Tooth": { needs: ["lolly", "candy"], play(t) {
    const b = t.back;
    if (t.n % 2) { t.put(0, 1.05, (c, k, now) => { c.beginPath(); c.rect(-2, -3, 4, 2.52); c.clip(); const up = k < 0.78 ? E.back(clamp(now / 0.24)) : 1 - E.in((k - 0.78) / 0.22), rock = Math.sin(now * 11) * 0.24 * (1 - k); t.pic(c, "lolly", rock * 0.4, -0.5 + 0.42 - up * 0.84, 0.94, rock); }); }
    else t.put(0, 1.05, (c, k, now) => { const y = -0.72 - Math.abs(Math.sin(now * 7.5)) * 0.5 * (1 - k), sq = Math.max(0, 1 - Math.abs(Math.sin(now * 7.5)) * 4); t.pic(c, "candy", b * now * 0.3, y, 0.74 * Math.min(1, now / 0.1), b * now * 5, Math.min(1, (1 - k) * 5), 1 + sq * 0.18, 1 - sq * 0.2); });
    t.cue(0.06, () => t.bits({ shape: "rect", colors: ["#ff5a9a", "#3ac8f0", "#ffd23f", "#8ae05a"], n: 12, angle: UP, spread: 1.1, speed: [1.6, 3.8], gravity: 9, size: [0.03, 0.055], life: [0.5, 0.8] }, [0, -0.55]));
  } },
  "Little Lemons": { needs: ["lemon"], play(t) {
    const b = t.back, hit = 0.2, floor = -0.76;
    t.put(0, 1.05, (c, k, now) => {
      const a = now - hit, sq = Math.exp(-(((a - 0.03) / 0.055) ** 2)), y = now < hit ? lerp(-2, floor, (now / hit) ** 2) : a < 0.09 ? floor : floor - 0.72 * (1 - ((a - 0.35) / 0.26) ** 2) , x = a > 0.09 ? b * (a - 0.09) * 0.95 : 0;
      t.pic(c, "lemon", x, y + sq * 0.12, 0.7, a > 0.09 ? b * (a - 0.09) * 7 : 0.2, Math.min(1, (1 - k) * 5), 1 + sq * 0.42, 1 - sq * 0.45);
    });
    t.put(hit, 0.55, (c, k) => { c.globalAlpha = Math.min(1, (1 - k) * 2); c.beginPath(); c.ellipse(0, -0.48, 0.16 + E.out(k) * 0.32, 0.055, 0, 0, TAU); paint(c, "#ffe23a", 0.018, "#c08a0a"); crown(c, 0, -0.5, 0.36, k, "#ffe23a", "#c08a0a"); });
    t.cue(hit, () => t.bits({ shape: "drop", colors: ["#ffd81e", "#ffec7a"], n: 9, angle: UP, spread: 1.25, speed: [2, 4.6], gravity: 11, size: [0.05, 0.085], life: [0.4, 0.7] }, [0, -0.55]));
  } },
  "Seashells": { needs: ["shell", "oyster"], play(t) {
    const b = t.back, name = t.n % 2 ? "shell" : "oyster";
    // a wave runs in over the foot of the square, and leaves a shell behind
    t.put(0, 1.25, (c, k, now) => {
      c.save(); c.beginPath(); c.rect(-0.5, -0.5, 1, 1); c.clip();
      const rise = k < 0.35 ? E.out(k / 0.35) : 1 - E.both((k - 0.35) / 0.65), top = 0.5 - rise * 0.4, pts = (o: number): Pt[] => Array.from({ length: 11 }, (_, i) => [-0.5 + i / 10, top + o + Math.sin(i * 1.1 + now * 9 * -b) * 0.035]);
      for (const [o, tone, a] of [[-0.05, "#ffffff", 0.95], [0.015, "#3ab4d8", 0.8], [0.12, "#1f86b8", 0.75]] as const) { c.globalAlpha = a; c.beginPath(); pts(o).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineTo(0.5, 0.6); c.lineTo(-0.5, 0.6); c.closePath(); c.fillStyle = tone; c.fill(); }
      c.restore();
      if (now > 0.24) { const q = E.back(seg(now, 0.24, 0.46)); t.pic(c, name, b * 0.34, 0.36 - Math.sin(seg(now, 0.24, 0.5) * Math.PI) * 0.4, 0.5 * q, b * (1 - q) * 3 + Math.sin(now * 4) * 0.06, Math.min(1, (1 - k) * 5)); }
    });
    t.cue(0.08, () => t.bits({ shape: "bubble", colors: ["#bfe8ff", "#7ac8f0"], n: 5, angle: UP, spread: 0.7, speed: [0.8, 2], gravity: 2.5, size: [0.035, 0.07], life: [0.5, 0.8], jitter: 0.35 }, [0, 0.3]));
  } },
  "Quills": { needs: ["quill"], play(t) {
    const way = (k: number): Pt => { const x = -0.5 + k * 1.0; return [x, 0.4 + Math.sin(k * TAU) * 0.075 - (k > 0.86 ? (k - 0.86) * 0.7 : 0)]; };
    t.put(0, 1.15, (c, k, now) => {
      const e = E.both(clamp(now / 0.46)), pts: Pt[] = []; for (let q = 0; q <= e; q += 0.05) pts.push(way(q)); pts.push(way(e));
      c.globalAlpha = Math.min(1, (1 - k) * 3); taper(c, pts, "#2c2c8c", 0.085); if (now > 0.42) { c.beginPath(); c.arc(-0.42, 0.3, 0.035, 0, 7); c.arc(-0.31, 0.27, 0.026, 0, 7); c.fillStyle = "#2c2c8c"; c.fill(); }
      const p = way(e), lift = E.in(seg(now, 0.52, 1.1)), wig = Math.sin(now * 38) * 0.05 * (now < 0.46 ? 1 : 0);
      t.pic(c, "quill", p[0] - 0.3 - lift * 0.4, p[1] - 0.42 - lift * 0.8, 1.02, wig - lift * 0.4, Math.min(1, now * 14, (1 - lift) * 3), -1);
    });
  } },
  "Little Flames": { play(t) {
    const list = [-0.4, -0.21, 0, 0.2, 0.39].map((x, i) => ({ x, wait: Math.abs(i - 2) * 0.045, h: [0.42, 0.66, 0.9, 0.62, 0.4][i]!, p: rand(0, 6) }));
    t.put(0, 0.85, (c, _k, now) => {
      for (const f of list) { const k = seg(now, f.wait, 0.8), h = f.h * Math.min(1, k / 0.18) * Math.min(1, (1 - k) / 0.4) * (0.86 + 0.14 * Math.sin(now * 31 + f.p)); flame(c, f.x, -0.47, 0.3, h, Math.sin(now * 17 + f.p) * 0.9); }
    });
    t.every(0.08, 0.5, 0.11, () => t.bits({ shape: "spark", colors: ["#ff8a1a", "#ffc23a"], n: 2, size: [0.03, 0.05], speed: [0.6, 1.6], angle: UP, spread: 0.5, gravity: -1.5, life: [0.35, 0.6] }, [rand(-0.35, 0.35), -0.9]));
    t.put(0.6, 0.5, (c, k) => { for (const x of [-0.18, 0.14]) t.puff(c, "#b8b2be", "#7a7486", x + Math.sin(k * 5 + x * 9) * 0.05, -0.7 - k * 0.5, 0.09 + k * 0.09, (1 - k) * 0.55); });
  } },
  "Static": { play(t) {
    const step = t.calm ? 0.24 : 0.07; let drawnAt = -1, arcs: Pt[][] = [];
    t.put(0, 0.72, (c, k, now) => {
      const f = Math.floor(now / step);
      if (f !== drawnAt) { drawnAt = f; arcs = Array.from({ length: 4 }, (_, i) => { const p = (i * 0.25 + f * 0.17) % 1, a = edgeAt(p, 0.5), b = edgeAt(p + rand(0.17, 0.27), 0.5); return jag(a, b, 5, 0.12); }); arcs.push(jag(edgeAt(f * 0.31, 0.5), [rand(-0.7, 0.7), rand(-1.15, -0.8)], 5, 0.13)); }
      const a = Math.min(1, (1 - k) * 3); c.globalAlpha = a; for (const p of arcs) { line(c, p, "#2448e8", 0.115, null); line(c, p, "#ffe23a", 0.042, null); } for (const p of arcs) t.glow(c, "#5a8aff", p[0]![0], p[0]![1], 0.17, a * 0.8);
    });
    t.every(0, 0.45, 0.1 / t.few, (_k, i) => t.bits({ shape: "spark", colors: ["#3a7af0", "#ffd23f"], n: 2, speed: [0.8, 2.4], gravity: 3, size: [0.022, 0.04], life: [0.25, 0.45] }, edgeAt(i * 0.29, 0.5)));
  } },
  "Moonlight": { needs: ["icon:moon"], play(t) {
    const b = t.back, stars = [[-0.52, -1.12, 0.12], [0.5, -1.0, 0.16], [0.24, -1.42, 0.1], [-0.2, -1.52, 0.13]].map(([x, y, r], i) => ({ x: x! * -b, y: y!, r: r!, wait: 0.14 + i * 0.09 }));
    t.put(0, 1.25, (c, k, now) => {
      const a = Math.PI * (1.05 - E.both(clamp(now / 0.55)) * 0.52 - seg(k, 0.62, 1) ** 2 * 0.45), x = b * Math.cos(a) * -0.72, y = -0.32 - Math.sin(a) * 0.7, on = Math.min(1, now * 7, (1 - k) * 3.4);
      t.glow(c, "#6a7ae0", x, y, 0.72, on * 0.6); t.glow(c, "#ffe08a", x, y, 0.42, on * 0.7); t.pic(c, "icon:moon", x, y, 0.66, Math.sin(now * 3) * 0.12, on);
      for (const s of stars) { const q = seg(now, s.wait, s.wait + 0.2); c.globalAlpha = on; star4(c, s.x, s.y, s.r * E.back(q) * (0.8 + 0.2 * Math.sin(now * 12 + s.wait * 40)), 0, "#fff3b8", "#5a62b8"); }
    });
  } },
  "Sunshine": { needs: ["sun"], play(t) {
    t.put(0, 1.2, (c, k, now) => {
      c.beginPath(); c.rect(-3, -4, 6, 3.52); c.clip();
      const up = k < 0.68 ? E.back(clamp(now / 0.34)) : 1 - E.both((k - 0.68) / 0.32), y = -0.2 - up * 0.62;
      t.glow(c, "#ff9a1e", 0, y, 1.15 * up, 0.5);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + now * 0.9, r0 = 0.5, r1 = (i % 2 ? 0.72 : 0.92) * up; if (r1 < r0) continue; c.save(); c.translate(0, y); c.rotate(a); c.beginPath(); c.moveTo(r0, -0.06); c.lineTo(r1, 0); c.lineTo(r0, 0.06); c.closePath(); paint(c, i % 2 ? "#ffb01e" : "#ffd84a", 0.018, "#c0600a"); c.restore(); }
      t.pic(c, "sun", 0, y, 0.98 * (0.6 + up * 0.4), now * 0.5);
    });
  } },
  "Cupcake Crumbs": { needs: ["cupcake"], play(t) {
    const b = t.back, floor = -0.86, bites: [number, number, number][] = [[-b * 0.36, floor - 0.28, 0.3], [b * 0.34, floor - 0.1, 0.32], [-b * 0.05, floor + 0.12, 0.6]], when = [0.36, 0.6, 0.84];
    t.put(0, 1.05, (c, _k, now) => {
      const y = now < 0.18 ? lerp(-2, floor, (now / 0.18) ** 2) : floor, sq = Math.exp(-(((now - 0.2) / 0.05) ** 2)), shake = when.reduce((s, w) => s + Math.exp(-(((now - w) / 0.05) ** 2)), 0) * 0.05;
      c.beginPath(); c.rect(-3, -4, 6, 8); bites.forEach(([x, y0, r], i) => { if (now < when[i]!) return; for (let q = 0; q < 5; q++) { const a = q * TAU / 5; c.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.55, y0 + Math.sin(a) * r * 0.55); c.arc(x + Math.cos(a) * r * 0.55, y0 + Math.sin(a) * r * 0.55, r * 0.55, 0, TAU, true); } });
      c.clip("nonzero"); if (now < when[2]!) t.pic(c, "cupcake", shake, y + sq * 0.12, 0.84, 0, 1, 1 + sq * 0.25, 1 - sq * 0.28);
    });
    when.forEach((w, i) => t.cue(w, () => t.bits({ shape: "circle", colors: ["#e07a4a", "#ff9ac8", "#ffffff", "#c05a30"], n: i === 2 ? 13 : 7, speed: [0.8, 2.6], gravity: 9, size: [0.03, 0.065], life: [0.4, 0.7] }, [bites[i]![0] * 0.7, bites[i]![1]])));
  } },
  "Letter Ghost": { play(t) {
    const img = letterOf(t.letter, "#b8ccff", "#3a4aa8"), n = 12, side = rand(0, 1) < 0.5 ? 1 : -1;
    t.put(0, 1.15, (c, k, now) => {
      const y = -E.both(clamp(k * 1.25)) * 1.05, x = Math.sin(now * 4.4) * 0.13 * side, size = 0.86 + k * 0.4, a = Math.min(1, k * 7, (1 - k) * 2.6);
      t.glow(c, "#7a90f0", x, y - 0.05, 0.75, a * 0.4); c.globalAlpha = a * 0.95;
      // it ripples from the feet up, like cloth
      for (let i = 0; i < n; i++) { const u = i / n, sway = Math.sin(now * 9 - u * 5) * 0.1 * u * u; c.drawImage(img, 0, u * 128, 128, 128 / n + 1, x - size / 2 + sway, y - size / 2 + u * size, size, size / n + 0.012); }
      const blink = now % 0.55 > 0.48 ? 0.15 : 1; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 0.12 * size, y - 0.07 * size, 0.062 * size, 0.09 * size * blink, 0, 0, 7); paint(c, "#ffffff", 0.018, "#26307a"); c.beginPath(); c.arc(x + s * 0.12 * size + t.back * 0.02, y - 0.05 * size, 0.032 * size * blink, 0, 7); c.fillStyle = "#26307a"; c.fill(); }
      c.beginPath(); c.ellipse(x, y + 0.1 * size, 0.05 * size, 0.06 * size * (0.6 + 0.4 * Math.sin(now * 8)), 0, 0, 7); c.fillStyle = "#26307a"; c.fill();
    });
  } },
  "Square Waves": { play(t) {
    ["#ff4a90", "#ffb01e", "#2a94ee", "#35b85a"].forEach((tone, i) => t.put(i * 0.085, 0.62, (c, k) => {
      const e = E.out(k), h = 0.48 + e * (0.36 - i * 0.03), w = 0.13 * (1 - k) ** 1.3; c.rotate((i % 2 ? -1 : 1) * e * 0.4); c.globalAlpha = Math.min(1, (1 - k) * 3);
      c.beginPath(); c.roundRect(-h, -h, h * 2, h * 2, 0.12 + e * 0.1); c.lineWidth = w + 0.045; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = tone; c.stroke();
    }));
    t.put(0.05, 0.7, (c, k) => { for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + Math.PI / 4 + k * 0.7, r = 0.5 + E.out(k) * 0.75, s = 0.2 * (1 - k); c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(k * 6); c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, 0.03); paint(c, ["#ffb01e", "#2a94ee", "#ff4a90", "#35b85a"][i]!, 0.022); c.restore(); } });
  } },
  "Neighbor Nudge": { play(t) {
    t.shove(0.12, 0);
    t.put(0, 0.5, (c, k) => { const e = E.out(k); c.globalAlpha = Math.min(1, (1 - k) * 2.6); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); for (const o of [0, 0.15]) { const r = 0.5 + o + e * 0.24; c.beginPath(); c.arc(0, 0, r, -0.36 + o * 0.6, 0.36 - o * 0.6); c.lineWidth = 0.105 * (1 - k * 0.5); c.strokeStyle = "#0e5a80"; c.stroke(); c.lineWidth = 0.06 * (1 - k * 0.5); c.strokeStyle = "#4ad0ff"; c.stroke(); } c.restore(); } });
    t.put(0, 0.42, (c, k) => { for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as Pt[]) { const r = 0.52 + E.out(k) * 0.24; star4(c, x * r, y * r, 0.17 * Math.sin(Math.PI * Math.sqrt(k)), k * 2, "#ffe95a", "#a8780a"); } });
  } },
  ...GRAND
};
