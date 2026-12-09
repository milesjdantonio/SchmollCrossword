// The secret worlds' backgrounds, part two: the Sunken Dunes and the Lava Cave (see secret-scenes-a.js).
import { SecretScenes } from "./secret-scenes-a";

(() => {
    const { TAU, lerp, lite, lin, rad, layer } = SecretScenes.kit;

    // =============================================================================================================
    // The Sunken Dunes: the desert is falling into itself. At its heart the colossal Sandworm rears out of a whirlpool
    // of sand, its four jaws opening on ring after ring of teeth, before a black eclipsed sun (night: a copper blood
    // moon). Two stone kings sit in temple cliffs at the sides, sand pours from split rock, broken arcades hung with
    // fire bowls reach toward the beast, a storm wall flickers on the horizon, and ruins, bones and gold lie in the
    // near sand while the whirlpool drags the rest down. Now and then the worm roars.
    // =============================================================================================================
    SecretScenes.dunes = function (W: number, H: number, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        let aside = 0;                                                  // the clear space beside a puzzle, if any (worlds.js)
        const C = night
            ? { sky: ["#05030f", "#180c34", "#4a1a46", "#a04a38"], disc: ["#ffd0a0", "#e0703a", "#8a2c20"], halo: "#ff6a3a", storm: ["#2a1438", "#58283e"], far: ["#341a36", "#1e0e24"],
                rock: ["#4a2c46", "#22122a"], stone: ["#7a6272", "#3c2a40"], glyph: "#6fe8ff", rim: "255,150,96", dune: [["#7a4a48", "#34203a"], ["#5e3640", "#1e1028"]], lit: "rgba(255,186,140,.5)",
                sand: ["#c07a52", "#8a4e40", "#4a2834"], fall: ["#7a4640", "#c8845a", "#f0b880"], skin: ["#b0694a", "#6a3238", "#2c1220"], plate: ["#d89468", "#8a4a3c"], gum: ["#8a2030", "#3a0814"],
                throat: ["#fff2c0", "#ffa83a", "#d2401a", "#4a0a12"], tooth: ["#fff4dc", "#b89a90"], dust: "190,120,110" }
            : { sky: ["#fff0cc", "#f6b45e", "#d8661e", "#ffe09a"], disc: ["#fff8d8", "#ffd45a", "#ff8a24"], halo: "#ffc24a", storm: ["#9a4a24", "#d8843a"], far: ["#a8562a", "#7a3820"],
                rock: ["#c8783a", "#6e3418"], stone: ["#ecc890", "#a8743e"], glyph: "#2fd0c8", rim: "255,214,130", dune: [["#f0b45a", "#a85e24"], ["#d8903c", "#7a3c16"]], lit: "rgba(255,240,190,.75)",
                sand: ["#f6cc7a", "#d8963e", "#8a4e1e"], fall: ["#c07a30", "#f2bc62", "#ffe8b0"], skin: ["#e8a05a", "#a85a30", "#4e2214"], plate: ["#ffd290", "#c07a3a"], gum: ["#b02c24", "#52100c"],
                throat: ["#fffbe0", "#ffc84a", "#ee5a14", "#6a0e08"], tooth: ["#fffdf0", "#e0bc8a"], dust: "246,200,130" };
        let sky, storm, far, back, mid, front, fs: number, worm, rings, jaw, disc, vortex, falls, chains, grains, streaks, stars, debris, rocks = [], nextRock = preview ? 1e9 : 4,
            roar = -9, nextRoar = preview ? 1e9 : 3.5, bolt = null, nextBolt = preview ? 1e9 : 2, rise = [];
        const INK = night ? "rgba(16,6,22,.8)" : "rgba(70,28,10,.75)";
        const from = night ? -1 : 1;                                   // which side the stone is lit from
        const trace = (g: CanvasRenderingContext2D, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
        const shape = (g: CanvasRenderingContext2D, pts, fill: string, ink = 0) => { trace(g, pts); g.closePath(); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
        const stroke = (g: CanvasRenderingContext2D, pts, c: string, w: number) => { trace(g, pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
        const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, a = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
        function ragged(R, pts, step: number, rough: number) {
            const out = [pts[0]];
            for (let i = 1; i < pts.length; i++) {
                const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
                for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0.3 : 1; out.push([lerp(x0, x1, u) + (R() - 0.5) * rough * j, lerp(y0, y1, u) + (R() - 0.5) * rough * j]); }
            }
            return out;
        }
        // weathering on stone: pits, grains and hairline cracks (inside whatever is clipped)
        function weather(g: CanvasRenderingContext2D, R: () => number, x0: number, y0: number, w: number, h: number, n: number) {
            for (let i = 0; i < n; i++) {
                const x = x0 + R() * w, y = y0 + R() * h, r = 0.7 + R() * R() * 3.2;
                blob(g, x, y, r, r, night ? "rgba(10,4,20,.38)" : "rgba(110,60,24,.3)");
                blob(g, x - from * r * 0.4, y + r * 0.6, r * 0.55, r * 0.55, night ? "rgba(220,180,200,.2)" : "rgba(255,244,210,.55)");
            }
            for (let i = 0; i < n / 22; i++) {
                let x = x0 + R() * w, y = y0 + R() * h; const pts = [[x, y]];
                for (let k = 0; k < 4; k++) pts.push([x += (R() - 0.5) * w * 0.12, y += R() * h * 0.08]);
                stroke(g, pts, night ? "rgba(8,2,18,.55)" : "rgba(100,52,20,.55)", 1.2);
            }
        }
        // a cliff of banded sandstone: strata, ledges, hollows, and the sky's light along its edge
        function cliff(g: CanvasRenderingContext2D, R, pts, tones: string[], edge = 0.5) {
            const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.min(W, H) * 0.03;
            shape(g, pts, lin(g, 0, y0, 0, y1, [[0, tones[0]], [1, tones[1]]]));
            g.save(); trace(g, pts); g.closePath(); g.clip();
            for (let y = y0 + 6; y < y1; y += s * (0.5 + R() * 1.1)) {
                const seam = ragged(R, [[x0, y], [(x0 + x1) / 2, y + (R() - 0.5) * s], [x1, y + (R() - 0.5) * s]], 30, 8);
                stroke(g, seam, night ? "rgba(10,2,22,.35)" : "rgba(96,40,10,.32)", 1.5 + R() * 3);
                stroke(g, seam.map(([a, b]) => [a, b - 3]), `rgba(${C.rim},.16)`, 1.5);
            }
            for (let i = 0; i < (preview ? 14 : 70); i++) {
                const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), a = s * (0.4 + R()), b = s * (0.5 + R() * 1.6);
                shape(g, [[x, y], [x + a, y + b * 0.2], [x + a * 0.4, y + b]], `rgba(${C.rim},${(0.04 + R() * 0.08).toFixed(3)})`);
                shape(g, [[x + a, y + b * 0.2], [x + a * 1.35, y + b * 1.1], [x + a * 0.4, y + b]], `rgba(30,4,20,${(0.12 + R() * 0.18).toFixed(3)})`);
            }
            weather(g, R, x0, y0, x1 - x0, y1 - y0, preview ? 20 : 120);
            g.restore();
            g.lineJoin = "round"; trace(g, pts); g.closePath(); g.strokeStyle = `rgba(${C.rim},${edge})`; g.lineWidth = 1.8; g.stroke();
        }
        // a stone king's head: a striped royal headdress, a face cut in planes, the cobra on its brow
        function carveFace(g: CanvasRenderingContext2D, R: () => number, u: number) {
            g.translate(u * 1.2, u * 1.4);
            const lit = C.stone[0], dark = C.stone[1];
            const at = (pts: number[][]) => pts.map(([x, y]) => [x * u, y * u]);
            const mirror = fn => { for (const k of [-1, 1]) { g.save(); g.scale(k, 1); fn(k === from); g.restore(); } };
            g.lineJoin = g.lineCap = "round";
            mirror(bright => {                                              // the headdress, its lappets falling past the jaw
                const wing = new Path2D(); wing.moveTo(0, -u * 1.32); wing.bezierCurveTo(u * 0.5, -u * 1.34, u * 0.78, -u * 1.05, u * 0.82, -u * 0.68); wing.lineTo(u * 1.14, u * 0.12); wing.lineTo(u * 1.04, u * 0.6); wing.lineTo(u * 0.42, u * 0.6); wing.lineTo(u * 0.5, -u * 0.1); wing.lineTo(0, -u * 0.6); wing.closePath();
                g.fillStyle = lin(g, 0, -u * 1.3, u * 1.1, u * 0.4, [[0, lit], [1, dark]]); g.fill(wing);
                g.save(); g.clip(wing);
                for (let i = 0; i < 13; i++) {
                    const y = -u * 1.34 + i * u * 0.155;
                    shape(g, [[0, y], [u * 1.3, y + u * 0.2], [u * 1.3, y + u * 0.265], [0, y + u * 0.065]], night ? "rgba(40,60,130,.55)" : "rgba(30,110,130,.55)");
                    stroke(g, [[0, y - 1.5], [u * 1.3, y + u * 0.2 - 1.5]], "rgba(255,240,205,.45)", 1.6);
                }
                if (!bright) { g.fillStyle = night ? "rgba(8,4,26,.4)" : "rgba(110,54,20,.32)"; g.fillRect(0, -u * 1.4, u * 1.3, u * 2.1); }
                weather(g, R, 0, -u * 1.3, u * 1.15, u * 1.9, preview ? 30 : 90);
                g.restore();
                g.strokeStyle = INK; g.lineWidth = u * 0.022; g.stroke(wing);
            });
            const head = new Path2D(); head.moveTo(-u * 0.58, -u * 0.74); head.quadraticCurveTo(0, -u * 0.94, u * 0.58, -u * 0.74); head.bezierCurveTo(u * 0.62, -u * 0.18, u * 0.52, u * 0.26, u * 0.28, u * 0.5); head.quadraticCurveTo(0, u * 0.66, -u * 0.28, u * 0.5); head.bezierCurveTo(-u * 0.52, u * 0.26, -u * 0.62, -u * 0.18, -u * 0.58, -u * 0.74); head.closePath();
            g.fillStyle = lin(g, from * u * 0.6, -u * 0.6, -from * u * 0.6, u * 0.4, [[0, lit], [0.55, lit], [1, dark]]); g.fill(head);
            g.save(); g.clip(head);
            g.fillStyle = night ? "rgba(10,5,30,.34)" : "rgba(120,60,24,.26)";           // the side turned from the light
            g.beginPath(); g.moveTo(0, -u); g.lineTo(-from * u * 0.7, -u); g.lineTo(-from * u * 0.7, u * 0.7); g.lineTo(0, u * 0.7); g.bezierCurveTo(-from * u * 0.34, u * 0.34, -from * u * 0.3, -u * 0.1, 0, -u * 0.24); g.fill();
            mirror(bright => {
                shape(g, at([[0.08, -0.5], [0.27, -0.6], [0.52, -0.5], [0.5, -0.43], [0.27, -0.5], [0.09, -0.4]]), bright ? lit : dark, u * 0.014);
                blob(g, u * 0.29, -u * 0.31, u * 0.19, u * 0.12, "rgba(40,16,24,.55)", 0.06);
                g.strokeStyle = INK; g.lineWidth = u * 0.026; g.beginPath(); g.moveTo(u * 0.11, -u * 0.3); g.quadraticCurveTo(u * 0.29, -u * 0.22, u * 0.47, -u * 0.31); g.lineTo(u * 0.58, -u * 0.34); g.stroke();
                blob(g, u * 0.33, -u * 0.06, u * 0.13, u * 0.085, bright ? "rgba(255,240,205,.3)" : "rgba(80,34,20,.18)", -0.45);
            });
            shape(g, at([[-0.045, -0.46], [0.045, -0.46], [0.115, 0.04], [0, 0.1], [-0.115, 0.04]]), lit);            // the nose
            shape(g, at([[0, -0.46], [-from * 0.045, -0.46], [-from * 0.125, 0.05], [0, 0.1]]), dark);
            stroke(g, at([[-0.12, 0.045], [-0.05, 0.1], [0, 0.085], [0.05, 0.1], [0.12, 0.045]]), INK, u * 0.022);
            shape(g, at([[-0.22, 0.245], [-0.07, 0.19], [0, 0.215], [0.07, 0.19], [0.22, 0.245], [0, 0.265]]), dark, u * 0.014);
            shape(g, at([[-0.22, 0.25], [0, 0.272], [0.22, 0.25], [0.11, 0.335], [-0.11, 0.335]]), lit, u * 0.014);
            weather(g, R, -u * 0.6, -u * 0.85, u * 1.2, u * 1.4, preview ? 40 : 130);
            g.restore();
            g.strokeStyle = INK; g.lineWidth = u * 0.026; g.stroke(head);
            const gold = lin(g, -u * 0.6, 0, u * 0.6, 0, night ? [[0, "#8a6a42"], [0.35, "#e0c078"], [1, "#6a4a30"]] : [[0, "#c98a1e"], [0.65, "#ffe68a"], [1, "#b87814"]]);
            g.beginPath(); g.moveTo(-u * 0.6, -u * 0.78); g.quadraticCurveTo(0, -u * 0.98, u * 0.6, -u * 0.78); g.lineTo(u * 0.59, -u * 0.67); g.quadraticCurveTo(0, -u * 0.87, -u * 0.59, -u * 0.67); g.closePath(); g.fillStyle = gold; g.fill(); g.strokeStyle = INK; g.lineWidth = u * 0.016; g.stroke();
            g.beginPath(); g.moveTo(-u * 0.05, -u * 0.84); g.bezierCurveTo(-u * 0.2, -u * 1.02, -u * 0.12, -u * 1.2, 0, -u * 1.2); g.bezierCurveTo(u * 0.12, -u * 1.2, u * 0.2, -u * 1.02, u * 0.05, -u * 0.84); g.closePath(); g.fillStyle = gold; g.fill(); g.stroke();
            blob(g, 0, -u * 1.24, u * 0.055, u * 0.07, gold);
        }
        // a seated king, cut whole from the cliff: throne, shoulders, collar, crossed crook and flail, knees
        function carveKing(g: CanvasRenderingContext2D, R, s: number) {
            const lit = C.stone[0], dark = C.stone[1];
            const body = (pts: number[][], flip: boolean) => { shape(g, pts.map(([x, y]) => [x * s, y * s]), lin(g, -s, 0, s, 0, flip === (from > 0) ? [[0, dark], [1, lit]] : [[0, lit], [1, dark]]), s * 0.03); };
            g.lineJoin = g.lineCap = "round";
            body([[-1.25, -0.9], [1.25, -0.9], [1.35, 3.4], [-1.35, 3.4]], true);                       // the throne's back
            body([[-0.45, 0.2], [0.45, 0.2], [1.12, 0.62], [1.02, 1.55], [0.55, 1.6], [0.5, 2.1], [-0.5, 2.1], [-0.55, 1.6], [-1.02, 1.55], [-1.12, 0.62]], false);   // shoulders and arms
            body([[-0.95, 2.05], [-0.1, 2.05], [-0.18, 3.3], [-0.9, 3.3]], false); body([[0.1, 2.05], [0.95, 2.05], [0.9, 3.3], [0.18, 3.3]], true);               // knees and legs
            const gold = night ? "#c8a060" : "#ffd65a", blue = night ? "#31508a" : "#1f8a9a";
            for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? blue : gold; g.lineWidth = s * 0.1; g.beginPath(); g.arc(0, s * 0.05, s * (0.42 + i * 0.11), 0.32, Math.PI - 0.32); g.stroke(); }   // the collar
            for (const k of [-1, 1]) { stroke(g, [[-k * s * 0.5, s * 1.55], [k * s * 0.42, s * 0.78]], INK, s * 0.15); stroke(g, [[-k * s * 0.5, s * 1.55], [k * s * 0.42, s * 0.78]], gold, s * 0.085); }
            g.strokeStyle = gold; g.lineWidth = s * 0.085; g.beginPath(); g.arc(-s * 0.52, s * 0.72, s * 0.15, 0, Math.PI * 1.5, true); g.stroke();
            for (const k of [-0.15, 0, 0.15]) stroke(g, [[s * 0.43, s * 0.78], [s * (0.62 + k), s * 0.55]], blue, s * 0.045);
            for (const k of [-1, 1]) blob(g, k * s * 0.4, s * 1.5, s * 0.17, s * 0.13, lit);
            weather(g, R, -s * 1.3, 0, s * 2.6, s * 3.3, preview ? 40 : 160);
            const head = layer(s * 2.4, s * 2.06, h => carveFace(h, R, s));
            g.drawImage(head, -s * 1.2, -s * 1.55);
        }
        // the obelisk: a lit face and a shaded face, a gilded point, a column of carved signs
        function carveObelisk(g: CanvasRenderingContext2D, R, w: number, h: number) {
            g.lineJoin = "round";
            shape(g, [[-w / 2, 0], [-w * 0.36, -h], [w * 0.1, -h], [w * 0.14, 0]], from < 0 ? C.stone[0] : C.stone[1]);
            shape(g, [[w * 0.14, 0], [w * 0.1, -h], [w * 0.36, -h], [w / 2, 0]], from < 0 ? C.stone[1] : C.stone[0]);
            weather(g, R, -w * 0.36, -h, w * 0.72, h, preview ? 20 : 80);
            for (let i = 0; i < 11; i++) {
                const y = -h * (0.89 - i * 0.075), k = Math.floor(R() * 3), q = w * 0.13;
                g.save(); g.translate(-w * 0.14, y); g.strokeStyle = C.glyph; g.lineWidth = 2; g.lineCap = "round";
                if (k === 0) { g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q, q, 0); g.quadraticCurveTo(0, q, -q, 0); g.stroke(); blob(g, 0, 0, q * 0.3, q * 0.3, C.glyph); }
                else if (k === 1) for (const dy of [-0.4, 0.4]) stroke(g, [[-q, dy * q], [-q / 2, dy * q - q * 0.4], [0, dy * q], [q / 2, dy * q - q * 0.4], [q, dy * q]], C.glyph, 1.8);
                else { g.beginPath(); g.arc(0, 0, q * 0.62, 0, TAU); g.stroke(); blob(g, 0, 0, q * 0.18, q * 0.18, C.glyph); }
                g.restore();
            }
            shape(g, [[-w * 0.36, -h], [0, -h - w * 0.62], [w * 0.36, -h]], night ? "#d8b878" : "#ffe07a", 1.6);
            trace(g, [[-w / 2, 0], [-w * 0.36, -h], [w * 0.36, -h], [w / 2, 0]]); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke();
        }
        // the bones of something vast: ribs curving up out of the sand
        function carveBones(g: CanvasRenderingContext2D, s: number, dir: number) {
            const bone = night ? ["#e0cac0", "#7a5c6c"] : ["#fff6dc", "#c09a66"];
            g.lineCap = "round";
            for (let i = 4; i >= 0; i--) {
                const x = dir * i * s * 0.34, h = s * (1.35 - i * 0.17), w = s * (0.13 - i * 0.013);
                const L = [], Rr = [];
                for (let k = 0; k <= 18; k++) {
                    const t = k / 18, px = x + dir * (Math.sin(t * 2.5) * s * 0.55 - t * s * 0.1), py = -h * Math.sin(t * 1.9) / 0.946, tw = w * (1 - t * 0.92);
                    L.push([px - tw, py]); Rr.push([px + tw, py + tw * 0.6]);
                }
                shape(g, [...L, ...Rr.reverse()], lin(g, x - s * 0.2, 0, x + s * 0.5, -h, [[0, bone[1]], [1, bone[0]]]), 1.6);
            }
        }
        // a heap of gold: coins, a few jewels, a fallen mask
        function treasure(g: CanvasRenderingContext2D, R, x: number, y: number, s: number) {
            blob(g, x, y + 4, s * 1.2, s * 0.3, "rgba(40,10,10,.35)");
            for (let i = 0; i < (preview ? 40 : 150); i++) {
                const a = R() * TAU, d = Math.sqrt(R()), cx = x + Math.cos(a) * d * s, cy = y - Math.max(0, 1 - Math.abs(Math.cos(a) * d)) * s * 0.4 * R() + Math.sin(a) * d * s * 0.16, r = s * (0.045 + R() * 0.035);
                blob(g, cx, cy, r, r * 0.55, ["#ffe27a", "#f0b429", "#c8821a"][i % 3], R() - 0.5);
                if (i % 4 === 0) blob(g, cx - r * 0.3, cy - r * 0.2, r * 0.35, r * 0.2, "#fffbe0");
            }
            for (const [dx, dy, c] of [[-0.35, -0.2, "#e0405a"], [0.28, -0.26, "#2fd0c8"], [0.05, -0.05, "#7a62f0"]] as any[]) shape(g, [[x + dx * s, y + dy * s - s * 0.12], [x + dx * s + s * 0.08, y + dy * s], [x + dx * s, y + dy * s + s * 0.08], [x + dx * s - s * 0.08, y + dy * s]], c, 1.2);
        }
        // one near dune: its body, ripples, its crest lit by the sky
        function duneBank(g: CanvasRenderingContext2D, R, pts: number[][], tones: string[]) {
            const ys = pts.map(p => p[1]), top = Math.min(...ys);
            g.beginPath(); g.moveTo(pts[0][0], H + 30);
            g.lineTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; g.bezierCurveTo(a + (c - a) * 0.5, b, a + (c - a) * 0.5, d, c, d); }
            g.lineTo(pts[pts.length - 1][0], H + 30); g.closePath();
            g.fillStyle = lin(g, 0, top, 0, H, [[0, tones[0]], [1, tones[1]]]); g.fill();
            g.save(); g.clip();
            for (let r = 1; r < (preview ? 5 : 14); r++) {
                g.beginPath();
                for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], q = r * r * 0.5 + r * 6; if (i === 1) g.moveTo(a, b + q); g.bezierCurveTo(a + (c - a) * 0.5, b + q + Math.sin(r * 3 + i) * 4, a + (c - a) * 0.5, d + q, c, d + q + Math.sin(r + i * 2) * 3); }
                g.strokeStyle = r % 2 ? "rgba(70,20,16,.22)" : `rgba(${C.rim},.2)`; g.lineWidth = 1.5; g.stroke();
            }
            for (let i = 0; i < (preview ? 60 : 420); i++) { const x = pts[0][0] + R() * (pts[pts.length - 1][0] - pts[0][0]), y = top + R() * (H - top); g.fillStyle = R() < 0.5 ? `rgba(${C.rim},.5)` : "rgba(50,14,14,.35)"; g.fillRect(x, y, 1.5, 1.5); }
            g.restore();
            g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; g.bezierCurveTo(a + (c - a) * 0.5, b, a + (c - a) * 0.5, d, c, d); }
            g.strokeStyle = C.lit; g.lineWidth = 2.5; g.stroke();
        }
        // ---- the Sandworm: its body (a stack of armoured rings from the whirlpool up to the head) and the head's collar
        function paintWorm(g: CanvasRenderingContext2D, R) {
            const { s } = worm, base = [0, worm.base - worm.y];
            const N = 18, at = (u: number) => { const v = 1 - u; return [v * v * v * (s * 0.55) + 3 * v * v * u * (s * 1.55) + 3 * v * u * u * (-s * 0.2) + u * u * u * 0, v * v * v * (base[1] + s * 0.35) + 3 * v * v * u * (base[1] * 0.45) + 3 * v * u * u * (s * 1.25) + u * u * u * (s * 0.1)]; };
            g.lineJoin = g.lineCap = "round";
            for (let i = 0; i <= N; i++) {                              // from the sand up: each ring overlaps the one below
                const u = i / N, [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.03)), [x1, y1] = at(Math.max(0, u - 0.03)), a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, r = s * (0.86 + 0.2 * Math.sin(u * Math.PI) + 0.12 * u);
                g.save(); g.translate(x, y); g.rotate(a);
                for (const k of [-1, 1]) {                              // the hooked bristles at its sides
                    shape(g, [[k * r * 0.88, -r * 0.14], [k * r * 1.34, -r * 0.34], [k * r * 1.12, -r * 0.02], [k * r * 0.9, r * 0.16]], lin(g, k * r, 0, k * r * 1.35, -r * 0.3, [[0, C.skin[1]], [1, C.tooth[1]]]), s * 0.014);
                }
                const ring = new Path2D(); ring.ellipse(0, 0, r, r * 0.42, 0, 0, TAU);
                g.fillStyle = lin(g, -r, 0, r, 0, [[0, C.skin[2]], [0.18, C.skin[1]], [0.5, C.skin[0]], [0.8, C.skin[1]], [1, C.skin[2]]]); g.fill(ring);
                g.save(); g.clip(ring);
                g.fillStyle = lin(g, 0, -r * 0.42, 0, r * 0.42, [[0, `rgba(${C.rim},.35)`], [0.45, "rgba(0,0,0,0)"], [1, "rgba(30,4,12,.6)"]]); g.fillRect(-r, -r, r * 2, r * 2);
                for (let k = -3; k <= 3; k++) {                          // the belly's plates
                    const px = k * r * 0.2, pw = r * 0.085;
                    g.beginPath(); g.ellipse(px, r * 0.1 - Math.abs(k) * r * 0.035, pw, r * 0.2, k * 0.12, 0, TAU);
                    g.fillStyle = lin(g, 0, -r * 0.1, 0, r * 0.3, [[0, C.plate[0]], [1, C.plate[1]]]); g.globalAlpha = 0.85 - Math.abs(k) * 0.13; g.fill(); g.globalAlpha = 1;
                }
                for (let k = 0; k < (preview ? 14 : 60); k++) { const px = (R() - 0.5) * r * 2, py = (R() - 0.5) * r * 0.84, q = 1 + R() * s * 0.025; blob(g, px, py, q, q * 0.7, R() < 0.6 ? "rgba(40,8,16,.4)" : `rgba(${C.rim},.45)`); }
                g.restore();
                g.strokeStyle = INK; g.lineWidth = s * 0.022; g.stroke(ring);
                g.strokeStyle = `rgba(${C.rim},.55)`; g.lineWidth = s * 0.016; g.beginPath(); g.ellipse(0, -r * 0.03, r * 0.97, r * 0.4, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
                g.restore();
            }
            // the head: a thick armoured collar round the open mouth
            for (let i = 0; i < 22; i++) {
                const a = i / 22 * TAU;
                g.save(); g.rotate(a);
                shape(g, [[s * 0.98, -s * 0.15], [s * 1.34, -s * 0.03], [s * 1.3, s * 0.08], [s * 0.98, s * 0.15]], lin(g, s, 0, s * 1.34, 0, [[0, C.skin[1]], [1, C.tooth[1]]]), s * 0.016);
                g.restore();
            }
            const disc2 = (r: number, fill: string, ink: number) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = s * ink; g.stroke(); } };
            disc2(s * 1.14, rad(g, -from * s * 0.25, -s * 0.4, s * 0.1, s * 1.35, [[0, C.skin[0]], [0.6, C.skin[1]], [1, C.skin[2]]]), 0.028);
            for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; stroke(g, [[Math.cos(a) * s * 0.93, Math.sin(a) * s * 0.93], [Math.cos(a + 0.05) * s * 1.13, Math.sin(a + 0.05) * s * 1.13]], "rgba(30,4,14,.65)", s * 0.018); }
            for (let i = 0; i < (preview ? 30 : 130); i++) { const a = R() * TAU, d = s * (0.94 + R() * 0.18), q = s * (0.008 + R() * 0.018); blob(g, Math.cos(a) * d, Math.sin(a) * d, q, q, R() < 0.5 ? "rgba(40,8,16,.45)" : `rgba(${C.rim},.55)`); }
            disc2(s * 0.93, C.gum[1], 0.035);
            g.strokeStyle = `rgba(${C.rim},.8)`; g.lineWidth = s * 0.018; g.beginPath(); g.arc(0, 0, s * 1.15, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        }
        // a ring of teeth on its gum, to be turned about the middle of the mouth
        const toothRing = (s: number, r: number, n: number, len: number, gum: string) => layer(s * 2, s * 2, (g: CanvasRenderingContext2D) => {
            g.translate(s, s); g.lineJoin = "round";
            g.beginPath(); g.arc(0, 0, r, 0, TAU); g.arc(0, 0, r - s * 0.14, 0, TAU, true);
            g.fillStyle = rad(g, 0, 0, r - s * 0.14, r, [[0, gum], [1, C.gum[1]]]); g.fill();
            for (let i = 0; i < n; i++) {
                g.save(); g.rotate(i / n * TAU);
                const w = r * Math.PI / n * 0.72, l = len * (i % 2 ? 0.72 : 1);
                g.beginPath(); g.moveTo(r - s * 0.04, -w); g.quadraticCurveTo(r - l * 0.55, -w * 0.45, r - l, w * 0.12); g.quadraticCurveTo(r - l * 0.45, w * 0.5, r - s * 0.04, w); g.closePath();
                g.fillStyle = lin(g, r, 0, r - l, 0, [[0, C.tooth[1]], [0.55, C.tooth[0]], [1, "#ffffff"]]); g.fill();
                g.strokeStyle = INK; g.lineWidth = s * 0.012; g.stroke();
                g.restore();
            }
        });
        // one of the four jaws: a hooked petal of hide and bone, hinged at its left edge, toothed along both lips
        const jawArt = (s: number) => layer(s * 1.2, s * 1.2, (g: CanvasRenderingContext2D) => {
            g.translate(s * 0.06, s * 0.6); g.lineJoin = "round";
            const out = new Path2D(); out.moveTo(0, -s * 0.5); out.bezierCurveTo(s * 0.5, -s * 0.5, s * 0.82, -s * 0.28, s * 1.06, 0); out.bezierCurveTo(s * 0.82, s * 0.28, s * 0.5, s * 0.5, 0, s * 0.5); out.quadraticCurveTo(s * 0.2, 0, 0, -s * 0.5); out.closePath();
            g.fillStyle = lin(g, 0, -s * 0.5, s * 0.4, s * 0.5, [[0, C.skin[0]], [0.55, C.skin[1]], [1, C.skin[2]]]); g.fill(out);
            const inner = new Path2D(); inner.moveTo(s * 0.12, -s * 0.34); inner.bezierCurveTo(s * 0.46, -s * 0.33, s * 0.72, -s * 0.18, s * 0.92, 0); inner.bezierCurveTo(s * 0.72, s * 0.18, s * 0.46, s * 0.33, s * 0.12, s * 0.34); inner.quadraticCurveTo(s * 0.3, 0, s * 0.12, -s * 0.34); inner.closePath();
            g.fillStyle = lin(g, s * 0.1, 0, s * 0.95, 0, [[0, C.throat[2]], [0.3, C.gum[0]], [1, C.gum[1]]]); g.fill(inner);
            for (const f of [-0.22, 0, 0.22]) { g.beginPath(); g.moveTo(s * 0.22, f * s * 0.9); g.quadraticCurveTo(s * 0.55, f * s * 0.75, s * 0.86, f * s * 0.12); g.strokeStyle = "rgba(255,170,130,.35)"; g.lineWidth = s * 0.022; g.stroke(); }
            g.strokeStyle = INK; g.lineWidth = s * 0.022; g.stroke(inner); g.stroke(out);
            for (const k of [-1, 1]) for (let i = 0; i < 7; i++) {
                const u = 0.1 + i * 0.125, v = 1 - u, x = v * v * v * s * 0.12 + 3 * v * v * u * s * 0.46 + 3 * v * u * u * s * 0.72 + u * u * u * s * 0.92, y = k * (v * v * v * s * 0.34 + 3 * v * v * u * s * 0.33 + 3 * v * u * u * s * 0.18), q = s * 0.045 * (1 - u * 0.4);
                shape(g, [[x - q, y], [x + q, y - k * q * 0.3], [x + q * 0.7, y - k * q * 3.3]], C.tooth[0], s * 0.01);
            }
            shape(g, [[s * 0.9, -s * 0.12], [s * 1.18, s * 0.02], [s * 0.9, s * 0.12], [s * 0.98, 0]], C.tooth[0], s * 0.018);          // the hook at its tip
            g.strokeStyle = `rgba(${C.rim},.7)`; g.lineWidth = s * 0.018; g.beginPath(); g.moveTo(0, -s * 0.49); g.bezierCurveTo(s * 0.5, -s * 0.49, s * 0.81, -s * 0.27, s * 1.04, 0); g.stroke();
        });
        function setup() {
            const R = U.rng(9191), unit = Math.min(W, H), full = Math.min(unit * 0.185, H * 0.175);
            const s = aside ? full * U.clamp(aside * 1.12 / (full * 3.4), 0.55, 1) : full, base = H * 0.8;
            sky = null;
            worm = { x: aside ? aside / 2 : W * 0.5, y: base - (base - Math.max(H * 0.37, full * 2.05)) * (s / full), s, base };
            stars = Array.from({ length: night ? (preview ? 40 : 190) : 0 }, () => ({ x: R() * W, y: R() * H * 0.45, r: 0.5 + R() * 1.4, ph: R() * TAU }));
            // the storm wall rolling along the horizon: heaped billows, lit along their tops
            storm = layer(W * 1.2, H * 0.62, (g: CanvasRenderingContext2D) => {
                for (let row = 0; row < 3; row++) for (let x = -40; x < W * 1.2 + 40; x += unit * (0.05 + R() * 0.05)) {
                    const edge = Math.pow(Math.abs(x / (W * 1.2) - 0.5) * 2, 1.5), y = H * 0.56 - H * (0.04 + 0.27 * edge) * (1 - row * 0.28) + R() * 20, r = unit * (0.05 + R() * 0.07) * (0.6 + edge);
                    g.fillStyle = rad(g, x - r * 0.2 * from, y - r * 0.45, r * 0.1, r, [[0, C.storm[1]], [0.6, C.storm[0]], [1, C.storm[0] + "00"]]); g.fillRect(x - r, y - r, r * 2, r * 2);
                    blob(g, x, y + r * 1.2, r * 0.8, r, C.storm[0]);
                }
                g.globalCompositeOperation = "source-atop"; g.fillStyle = lin(g, 0, H * 0.2, 0, H * 0.6, [[0, "rgba(0,0,0,0)"], [1, `rgba(${C.rim},.45)`]]); g.fillRect(0, 0, W * 1.2, H * 0.62);
            });
            // far off: pyramids and the broken towers of a swallowed city
            const hz = H * 0.6;
            far = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                for (const [px, ph] of [[0.265, 0.2], [0.325, 0.12], [0.715, 0.17], [0.775, 0.095]]) {
                    const x = W * px, h = H * ph;
                    shape(g, [[x - h * 1.2, hz + 6], [x, hz - h], [x + h * 0.15, hz + 6]], from < 0 ? C.far[0] : C.far[1]);
                    shape(g, [[x + h * 0.15, hz + 6], [x, hz - h], [x + h * 1.2, hz + 6]], from < 0 ? C.far[1] : C.far[0]);
                    for (let y = hz - h * 0.84; y < hz; y += h * 0.085) { const k = (y - (hz - h)) / h; stroke(g, [[x - h * 1.2 * k, y], [x + h * 0.15 * k, y + 1], [x + h * 1.2 * k, y]], "rgba(30,8,14,.3)", 1); }
                    shape(g, [[x - h * 0.14, hz - h * 0.86], [x, hz - h], [x + h * 0.14, hz - h * 0.86]], night ? "#ffb060" : "#ffe89a");
                }
                for (let i = 0; i < (preview ? 8 : 26); i++) {
                    const x = R() * W * 1.06 - W * 0.03, w = unit * (0.008 + R() * 0.018), h = H * (0.025 + R() * 0.075);
                    shape(g, [[x - w, hz + 8], [x - w * 0.8, hz - h], [x - w * 0.2, hz - h - w], [x + w * 0.2, hz - h + w * 0.5], [x + w * 0.8, hz - h - w * 0.4], [x + w, hz + 8]], C.far[1]);
                }
                g.fillStyle = lin(g, 0, hz - H * 0.12, 0, hz + 8, [[0, `rgba(${C.rim},0)`], [1, `rgba(${C.rim},.35)`]]); g.globalCompositeOperation = "source-atop"; g.fillRect(-W * 0.05, 0, W * 1.1, H);
            });
            // the temple cliffs at both sides, the kings seated in them, the rock the sand pours from; the desert floor
            const ks = Math.min(unit * 0.082, W * 0.052);
            falls = [{ x: W * 0.265, top: H * 0.43, w: unit * 0.022 }, { x: W * 0.74, top: H * 0.38, w: unit * 0.027 }, { x: W * 0.045, top: H * 0.2, w: unit * 0.018 }, { x: W * 0.955, top: H * 0.24, w: unit * 0.02 }];
            back = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                duneBank(g, R, [[-W * 0.06, H * 0.64], [W * 0.18, H * 0.6], [W * 0.4, H * 0.655], [W * 0.62, H * 0.605], [W * 0.84, H * 0.65], [W * 1.06, H * 0.6]], C.dune[0]);
                for (const k of [0, 1]) {
                    const X = (u: number) => (k ? W - u * W : u * W);
                    cliff(g, R, ragged(R, [[X(-0.06), H * 0.1], [X(0.035), H * 0.13], [X(0.06), H * 0.22], [X(0.2), H * 0.25], [X(0.215), H * 0.44], [X(0.285), H * 0.43], [X(0.3), H * 0.56], [X(0.265), H * 0.7], [X(0.31), H * 0.78], [X(-0.06), H * 0.82]], 30, 14), C.rock);
                    const x = X(0.128), top = H * 0.345;
                    shape(g, [[x - ks * 1.75, H * 0.74], [x - ks * 1.75, top - ks * 1.35], [x - ks * 1.1, top - ks * 2.05], [x + ks * 1.1, top - ks * 2.05], [x + ks * 1.75, top - ks * 1.35], [x + ks * 1.75, H * 0.74]], lin(g, 0, top - ks * 2, 0, H * 0.74, [[0, "rgba(30,6,24,.85)"], [1, "rgba(60,20,20,.45)"]]), 3);   // the niche
                    shape(g, [[x - ks * 2.1, top - ks * 1.95], [x - ks * 1.55, top - ks * 2.4], [x + ks * 1.55, top - ks * 2.4], [x + ks * 2.1, top - ks * 1.95]], C.stone[0], 2);                         // the lintel
                    for (let i = -5; i <= 5; i++) { g.fillStyle = i % 2 ? C.glyph : (night ? "#c8a060" : "#ffd65a"); g.fillRect(x + i * ks * 0.29 - ks * 0.07, top - ks * 2.3, ks * 0.14, ks * 0.22); }
                    for (const q of [-1, 1]) {                                     // fluted pillars either side of the niche
                        const px = x + q * ks * 1.95, pw = ks * 0.42;
                        shape(g, [[px - pw / 2, H * 0.76], [px - pw / 2, top - ks * 1.9], [px + pw / 2, top - ks * 1.9], [px + pw / 2, H * 0.76]], lin(g, px - pw / 2, 0, px + pw / 2, 0, [[0, C.stone[1]], [0.45, C.stone[0]], [1, C.stone[1]]]), 2);
                        for (const f of [-0.22, 0, 0.22]) stroke(g, [[px + f * pw, top - ks * 1.7], [px + f * pw, H * 0.75]], "rgba(60,24,20,.4)", 1.4);
                        shape(g, [[px - pw * 0.8, top - ks * 1.9], [px - pw * 0.55, top - ks * 1.62], [px + pw * 0.55, top - ks * 1.62], [px + pw * 0.8, top - ks * 1.9]], C.stone[0], 1.6);
                    }
                    g.save(); g.translate(x, top); carveKing(g, R, ks); g.restore();
                    cliff(g, R, ragged(R, [[x - ks * 2.4, H * 0.83], [x - ks * 2.2, top + ks * 3.2], [x + ks * 2.2, top + ks * 3.15], [x + ks * 2.5, H * 0.83]], 24, 8), C.rock, 0.65);                // the plinth
                }
                for (const f of falls) { cliff(g, R, ragged(R, [[f.x - f.w * 2.3, f.top + f.w], [f.x - f.w * 1.4, f.top - f.w * 1.5], [f.x + f.w * 1.3, f.top - f.w * 1.3], [f.x + f.w * 2.4, f.top + f.w * 0.8]], 14, 7), C.rock, 0.7); blob(g, f.x, f.top + f.w * 0.15, f.w * 1.05, f.w * 0.42, "#1c0610"); }
                duneBank(g, R, [[-W * 0.06, H * 0.74], [W * 0.14, H * 0.755], [W * 0.32, H * 0.72], [W * 0.5, H * 0.75], [W * 0.68, H * 0.72], [W * 0.86, H * 0.755], [W * 1.06, H * 0.735]], C.dune[1]);
            });
            // broken arcades reaching toward the beast, hung with fire bowls
            const bh = H * 0.24;
            mid = layer(W * 1.1, bh, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                const y = bh * 0.14;
                for (const k of [0, 1]) {
                    const a = k ? worm.x + s * 1.85 : W * 0.215, b = k ? W * 0.785 : worm.x - s * 1.85, len = b - a;
                    if (len < 40) continue;
                    const n = Math.max(1, Math.round(len / (unit * 0.11))), span = len / n, pier = span * 0.24, pts = [[a, y], [b, y]];
                    if (!k) pts.push([b - 14, y + bh * 0.1], [b - 2, y + bh * 0.2], [b - 18, y + bh * 0.3]);
                    pts.push([b - (k ? 0 : 20), y + bh * 0.8]);
                    for (let i = n - 1; i >= 0; i--) {
                        const x0 = a + i * span;
                        pts.push([x0 + span - pier / 2 - 3, y + bh * 0.8], [x0 + span - pier / 2 - 3, y + bh * 0.42]);
                        for (let q = 1; q < 10; q++) { const u = q / 10; pts.push([x0 + span - pier / 2 - u * (span - pier), y + bh * 0.42 - Math.sin(Math.PI * u) * bh * 0.25]); }
                        pts.push([x0 + pier / 2 + 3, y + bh * 0.42], [x0 + pier / 2 + 3, y + bh * 0.8]);
                    }
                    pts.push([a, y + bh * 0.8]);
                    if (k) pts.push([a + 16, y + bh * 0.34], [a + 2, y + bh * 0.22], [a + 20, y + bh * 0.09]);
                    cliff(g, R, pts, C.stone, 0.75);
                    shape(g, [[a - 3, y - 9], [b + 3, y - 9], [b + 3, y + 1], [a - 3, y + 1]], C.stone[0], 1.5);
                    for (let x = a + 8; x < b - 14; x += unit * 0.035) { if (R() < 0.3) continue; shape(g, [[x, y - 9], [x, y - 17 - R() * 7], [x + 9, y - 17 - R() * 7], [x + 9, y - 9]], C.stone[1], 1.2); }
                }
            });
            mid.y = H * 0.545;
            chains = [[worm.x - s * 2.15, H * 0.07, 0], [worm.x + s * 2.2, H * 0.085, 2.4], [W * 0.255, H * 0.045, 4.1], [W * 0.74, H * 0.055, 1.2]].map(([x, len, ph]) => ({ x, len, ph }));
            // the whirlpool of sand, painted as seen from straight above (it is drawn squashed flat, and turns)
            const vr = preview ? 128 : 420;
            vortex = layer(vr * 2, vr * 2, (g: CanvasRenderingContext2D) => {
                g.translate(vr, vr);
                g.fillStyle = rad(g, 0, 0, 0, vr, [[0, "#14040a"], [0.14, C.sand[2]], [0.42, C.dune[1][0]], [0.8, C.dune[1][0]], [1, C.dune[1][0] + "00"]]); g.beginPath(); g.arc(0, 0, vr, 0, TAU); g.fill();
                g.lineCap = "round";
                for (let i = 0; i < (preview ? 50 : 230); i++) {
                    const r0 = vr * (0.1 + Math.pow(R(), 0.8) * 0.82), a0 = R() * TAU, sweep = 0.4 + R() * 1.3, kind = R();
                    g.beginPath();
                    for (let q = 0; q <= 14; q++) { const u = q / 14, a = a0 + u * sweep, r = r0 * (1 - u * 0.24); q ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
                    g.strokeStyle = kind < 0.42 ? `rgba(${C.rim},${(0.2 + R() * 0.45).toFixed(2)})` : `rgba(60,16,14,${(0.2 + R() * 0.4).toFixed(2)})`; g.lineWidth = 1 + R() * vr * 0.02; g.stroke();
                }
                for (let i = 0; i < (preview ? 30 : 160); i++) { const a = R() * TAU, r = vr * (0.12 + R() * 0.8); blob(g, Math.cos(a) * r, Math.sin(a) * r, 1 + R() * 4, 1 + R() * 3, R() < 0.5 ? C.sand[0] : C.sand[2], R() * 3); }
            });
            // the near frame: banks of sand, a leaning obelisk, bones, drums of fallen columns, gold
            front = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                g.save(); g.translate(W * 0.915, H * 0.925); carveBones(g, unit * 0.2, -1); g.restore();
                g.save(); g.translate(W * 0.082, H * 0.93); g.rotate(-0.17); carveObelisk(g, R, unit * 0.075, H * 0.44); g.restore();
                duneBank(g, R, [[-W * 0.06, H * 0.84], [W * 0.09, H * 0.87], [W * 0.2, H * 0.945], [W * 0.34, H * 0.985], [W * 0.4, H * 1.04]], C.dune[1]);
                duneBank(g, R, [[W * 0.6, H * 1.04], [W * 0.68, H * 0.975], [W * 0.82, H * 0.93], [W * 0.93, H * 0.87], [W * 1.06, H * 0.855]], C.dune[1]);
                const drum = (x: number, y: number, d: number, a: number) => {
                    g.save(); g.translate(x, y); g.rotate(a);
                    shape(g, [[-d, -d * 0.5], [d, -d * 0.5], [d, d * 0.5], [-d, d * 0.5]], lin(g, 0, -d / 2, 0, d / 2, [[0, C.stone[0]], [1, C.stone[1]]]), 2);
                    for (const f of [-0.28, 0, 0.28]) stroke(g, [[-d, f * d], [d, f * d]], "rgba(60,24,20,.4)", 1.4);
                    g.beginPath(); g.ellipse(d, 0, d * 0.22, d * 0.5, 0, 0, TAU); g.fillStyle = C.stone[0]; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
                    g.restore();
                    blob(g, x - d * 0.2, y + d * 0.55, d * 1.2, d * 0.22, C.dune[1][0]);
                };
                drum(W * 0.205, H * 0.935, unit * 0.045, -0.2); drum(W * 0.79, H * 0.945, unit * 0.035, 0.28); drum(W * 0.285, H * 0.985, unit * 0.025, 0.1);
                treasure(g, R, W * 0.145, H * 0.955, unit * 0.075);
                treasure(g, R, W * 0.865, H * 0.945, unit * 0.09);
                treasure(g, R, W * 0.72, H * 0.998, unit * 0.045);
            });
            fs = ks;
            const bodyW = s * 6, bodyTop = s * 1.5, bodyH = worm.base - worm.y + bodyTop + s * 1.2;
            worm.art = layer(bodyW, bodyH, (g: CanvasRenderingContext2D) => { g.translate(bodyW / 2, bodyTop); paintWorm(g, R); });
            worm.ax = bodyW / 2; worm.ay = bodyTop;
            rings = [toothRing(s, s * 0.9, 34, s * 0.25, C.gum[0]), toothRing(s, s * 0.68, 24, s * 0.22, C.gum[0]), toothRing(s, s * 0.47, 16, s * 0.18, C.throat[2])];
            jaw = jawArt(s);
            disc = { x: worm.x, y: worm.y - s * 0.55, r: s * 1.95 };
            debris = Array.from({ length: preview ? 6 : 16 }, (_, i) => ({ a: R() * TAU, r: 0.25 + R() * 0.7, s: 0.6 + R() * 0.8, kind: i % 3, spin: R() * TAU }));
            grains = []; rise = Array.from({ length: preview ? 12 : lite() ? 24 : 56 }, () => ({ x: R() * W, y: R() * H, v: 10 + R() * 30, s: 1 + R() * 2.2, ph: R() * TAU }));
            streaks = Array.from({ length: preview ? 6 : lite() ? 12 : 28 }, () => ({ x: R() * W, y: H * (0.35 + R() * 0.65), l: 40 + R() * 120, v: 220 + R() * 320, a: 0.1 + R() * 0.2 }));
        }
        setup();
        const grain = (x: number, y: number, vx: number, vy: number, size: number, life: number, puff: boolean) => grains.push({ x, y, vx, vy, s: size, life, age: 0, puff });
        function burst(x: number, y: number, n: number, up: number, spread: number) {
            for (let i = 0; i < n; i++) grain(x + (Math.random() - 0.5) * spread, y, (Math.random() - 0.5) * up * 1.2, -Math.random() * up, 1.5 + Math.random() * 3, 0.9 + Math.random() * 1.4, Math.random() < 0.22);
        }
        // sand pouring from a mouth in the rock down to the desert floor
        function drawFall(g, t: number, f, x: number, top: number, bottom: number) {
            const w = f.w, len = bottom - top, sway = (k: number) => Math.sin(t * 1.7 + k * 6 + f.x) * w * 0.1;
            const edge = (k: number, u: number) => [x + k * w * (0.42 + 0.75 * u * u) + sway(u + k), top + len * u];
            g.beginPath(); g.moveTo(...edge(-1, 0)); for (let i = 1; i <= 8; i++) g.lineTo(...edge(-1, i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(...edge(1, i / 8)); g.closePath();
            g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, C.fall[0]], [0.4, C.fall[1]], [0.55, C.fall[2]], [0.75, C.fall[1]], [1, C.fall[0]]]); g.fill();
            for (let i = 0; i < 16; i++) {
                const u = (t * (0.6 + (i % 4) * 0.13) + i * 0.0731) % 1, y = top + u * u * len * 0.4 + u * len * 0.6, off = Math.sin(i * 12.9) * w * 0.5 * (0.7 + u);
                blob(g, x + off + sway(u), y, w * 0.05, w * (0.35 + u * 0.5), i % 3 ? C.fall[2] : C.fall[0]);
            }
            for (let i = 0; i < 6; i++) { const k = (t * 0.55 + i / 6) % 1; g.globalAlpha = 0.55 * (1 - k); blob(g, x + (i - 2.5) * w * 0.7 * (0.6 + k), bottom - k * w * 1.3, w * (0.5 + k * 1.2), w * (0.34 + k * 0.7), `rgb(${C.dust})`); }
            g.globalAlpha = 1;
        }
        function drawBolt(g: CanvasRenderingContext2D, b) {
            g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.lineCap = "round";
            const k = 1 - b.age / 0.45, flick = Math.sin(b.age * 70) > -0.2 ? 1 : 0.3;
            Worlds.glow(g, b.pts[2][0], b.pts[2][1], H * 0.22, night ? "#c8a0ff" : "#fff0c0", 0.55 * k * flick);
            for (const [w, c] of [[7, night ? "rgba(180,140,255,.35)" : "rgba(255,220,150,.4)"], [2, "#ffffff"]] as any[]) { g.globalAlpha = k * flick; stroke(g, b.pts, c, w); stroke(g, b.fork, c, w * 0.6); }
            g.restore();
        }

        return {
            resize(w: number, h: number) { W = w; H = h; setup(); },
            draw(g: CanvasRenderingContext2D, t: number, dt: number, inp) {
                if ((inp.stage || 0) !== aside) { aside = inp.stage || 0; setup(); }
                const px = inp.px || 0, py = inp.py || 0, unit = Math.min(W, H), s = worm.s;
                if (!preview && t > nextRoar) { roar = t; nextRoar = t + 9 + Math.random() * 6; }
                const ro = Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - roar) / 2.6)) * Math.PI)), open = 0.5 + 0.5 * Math.sin(t * 0.85), pulse = 0.75 + 0.25 * Math.sin(t * 2.1);
                if (!sky) sky = lin(g, 0, 0, 0, H * 0.64, [[0, C.sky[0]], [0.4, C.sky[1]], [0.72, C.sky[2]], [1, C.sky[3]]]);
                g.fillStyle = sky; g.fillRect(0, 0, W, H);
                for (const st of stars) { const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.8 + st.ph)); g.fillStyle = `rgba(255,236,220,${tw.toFixed(2)})`; g.fillRect(st.x - px * 3, st.y - py * 2, st.r, st.r); }
                // the eclipsed sun (night: the blood moon), enormous behind the worm's head, its rays turning
                {
                    const x = disc.x - px * 4, y = disc.y - py * 3, r = disc.r;
                    Worlds.glow(g, x, y, r * 2.7, C.halo, 0.6);
                    g.save(); g.translate(x, y); g.rotate(t * 0.025); g.globalCompositeOperation = "lighter";
                    for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = `rgba(${C.rim},${(0.07 + 0.045 * Math.sin(t * 0.9 + i * 2.1)).toFixed(3)})`; g.beginPath(); g.moveTo(r * 0.9, -r * 0.045); g.lineTo(r * (i % 2 ? 2.3 : 3.2), 0); g.lineTo(r * 0.9, r * 0.045); g.closePath(); g.fill(); }
                    g.restore();
                    g.fillStyle = rad(g, x - r * 0.2, y - r * 0.3, r * 0.1, r, [[0, C.disc[0]], [0.65, C.disc[1]], [1, C.disc[2]]]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
                    if (night) { for (const [cx, cy, cr] of [[-0.5, -0.3, 0.16], [0.42, -0.5, 0.11], [0.6, 0.15, 0.2], [-0.66, 0.28, 0.12], [0.08, -0.74, 0.09], [-0.18, -0.6, 0.06]]) blob(g, x + cx * r, y + cy * r, cr * r, cr * r * 0.9, "rgba(90,20,24,.32)"); }
                    else {                                                    // the shadow across the sun, leaving a blazing ring
                        g.fillStyle = rad(g, x, y - r * 0.05, r * 0.2, r * 0.9, [[0, "#220a1e"], [1, "#4a1620"]]); g.beginPath(); g.arc(x + r * 0.02, y - r * 0.035, r * 0.9, 0, TAU); g.fill();
                        Worlds.glow(g, x - r * 0.62, y + r * 0.7, r * 0.55, "#fffbe0", 0.9);
                    }
                    g.strokeStyle = `rgba(255,240,200,${(0.45 + 0.35 * pulse).toFixed(2)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.stroke();
                }
                const drift = ((t * 3) % (W * 0.04));
                g.drawImage(storm, -W * 0.1 - px * 5 + Math.sin(t * 0.07) * W * 0.02, H * 0.02 - py * 3);
                nextBolt -= dt;
                if (!bolt && nextBolt <= 0) {
                    let x = W * (Math.random() < 0.5 ? U.rand(0.04, 0.3) : U.rand(0.7, 0.96)), y = H * U.rand(0.14, 0.26);
                    const pts = [[x, y]]; for (let i = 0; i < 8; i++) pts.push([x += U.rand(-28, 28), y += H * U.rand(0.025, 0.05)]);
                    let fx = pts[3][0], fy = pts[3][1]; const fork = [[fx, fy]]; const side = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 4; i++) fork.push([fx += side * U.rand(8, 30), fy += U.rand(8, 30)]);
                    bolt = { pts, fork, age: 0 }; nextBolt = U.rand(2.5, 7);
                }
                if (bolt) { bolt.age += dt; if (bolt.age > 0.45) bolt = null; else drawBolt(g, bolt); }
                g.drawImage(far, -W * 0.05 - px * 9 + drift * 0, -py * 4);
                const bx = -px * 15, by = -py * 6;
                g.drawImage(back, -W * 0.05 + bx, by);
                // the kings' eyes and their brows' stones burning
                for (const k of [0.128, 0.872]) for (const q of [-1, 1]) {
                    const x = W * k + q * fs * 0.29 + bx, y = H * 0.345 - fs * 0.46 + by, f = 0.7 + 0.3 * Math.sin(t * 1.4 + k * 9) + ro * 0.4;
                    Worlds.glow(g, x, y, fs * 0.5, C.glyph, Math.min(1, 0.7 * f));
                    blob(g, x, y, fs * 0.13, fs * 0.045, "#e8fffc", q * -0.08);
                }
                for (const f of falls) drawFall(g, t, f, f.x + bx, f.top + by, H * 0.745 + by);
                const mx = -px * 20, my = mid.y - py * 8;
                g.drawImage(mid, -W * 0.05 + mx, my);
                g.lineWidth = 2;
                for (const c of chains) {
                    const x = c.x + mx, deck = my + H * 0.24 * 0.14 + 4, sw = Math.sin(t * 0.9 + c.ph) * 7;
                    g.strokeStyle = "#3a1c18";
                    for (let q = 0; q < c.len; q += 9) { g.beginPath(); g.ellipse(x + sw * q / c.len, deck + q, (q / 9) % 2 ? 1.4 : 3.2, 5, 0, 0, TAU); g.stroke(); }
                    const lx = x + sw, yy = deck + c.len;
                    Worlds.glow(g, lx, yy - 6, unit * 0.075, "#ffb02e", 0.65 + 0.2 * Math.sin(t * 7 + c.ph));
                    g.fillStyle = "#3a1c18"; g.beginPath(); g.arc(lx, yy, 11, 0, Math.PI); g.fill();
                    for (const [w, h, col] of [[9, 22, "#ff7a1a"], [5, 14, "#ffe27a"]] as any[]) { g.fillStyle = col; g.beginPath(); g.moveTo(lx - w, yy); g.quadraticCurveTo(lx - w, yy - h * 0.55, lx + Math.sin(t * 9 + c.ph + h) * 4, yy - h); g.quadraticCurveTo(lx + w, yy - h * 0.5, lx + w, yy); g.closePath(); g.fill(); }
                }
                // ---- the whirlpool, turning ----
                const vx = worm.x - px * 22, vy = worm.base - py * 8, vrx = Math.max(unit * 0.62, W * 0.36), vry = H * 0.17;
                g.save(); g.translate(vx, vy + H * 0.035); g.scale(vrx / (vortex.width / 2), vry / (vortex.height / 2)); g.rotate(-t * 0.16 - ro * 0.3); g.drawImage(vortex, -vortex.width / 2, -vortex.height / 2); g.restore();
                Worlds.glow(g, vx, vy, s * 2.4, C.halo, 0.28 + ro * 0.2);
                // what the sand is taking: blocks, jars and drums circling in
                const piece = (d, front2: boolean) => {
                    const x = vx + Math.cos(d.a) * d.r * vrx, y = vy + H * 0.035 + Math.sin(d.a) * d.r * vry;
                    if ((Math.sin(d.a) > 0.12) !== front2) return;
                    const q = unit * 0.017 * d.s * (0.45 + d.r * 0.75);
                    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.8 + d.spin) * 0.5 + d.spin * 0.2);
                    if (d.kind === 0) { shape(g, [[-q, -q * 0.6], [q * 0.7, -q], [q, q * 0.2], [-q * 0.8, q * 0.5]], C.stone[0], 1.6); shape(g, [[q * 0.7, -q], [q, q * 0.2], [q * 0.3, q * 0.35]], C.stone[1]); }
                    else if (d.kind === 1) { blob(g, 0, -q * 0.3, q * 0.6, q * 0.8, night ? "#a86048" : "#d8743a"); g.fillStyle = C.stone[1]; g.fillRect(-q * 0.3, -q * 1.35, q * 0.6, q * 0.4); }
                    else { shape(g, [[-q * 1.4, -q * 0.35], [q * 1.2, -q * 0.4], [q * 1.2, q * 0.35], [-q * 1.4, q * 0.4]], C.stone[0], 1.4); blob(g, q * 1.2, 0, q * 0.2, q * 0.38, C.stone[1]); }
                    g.restore();
                    blob(g, x, y + q * 0.55, q * 1.4, q * 0.3, `rgba(${C.dust},.55)`);
                };
                for (const d of debris) { d.a += (0.16 + 0.12 / (d.r + 0.2)) * dt; d.r -= dt * 0.012; if (d.r < 0.17) d.r = 0.95; piece(d, false); }
                // ---- the Sandworm ----
                if (!(opts.bare || inp.bare)) {
                const sway = Math.sin(t * 0.55) * 0.032, breathe = Math.sin(t * 1.15) * s * 0.035, shake = ro * Math.sin(t * 46) * s * 0.018;
                const wx = worm.x - px * 18, wy = worm.base - py * 8;
                const hole = { x: wx + s * 0.55, y: wy + s * 0.14, rx: s * 1.55, ry: s * 0.34 };
                blob(g, hole.x, hole.y, hole.rx * 1.12, hole.ry * 1.25, "rgba(30,6,14,.55)");          // the hole it comes out of
                g.save();
                g.beginPath(); g.moveTo(-W, -H); g.lineTo(W * 2, -H); g.lineTo(W * 2, hole.y); g.lineTo(hole.x + hole.rx, hole.y); g.ellipse(hole.x, hole.y, hole.rx, hole.ry, 0, 0, Math.PI); g.lineTo(-W, hole.y); g.closePath(); g.clip();
                g.translate(wx, worm.y - py * 8); g.rotate(sway * 0.6); g.translate(shake + Math.sin(sway) * s * 0.7, breathe - ro * s * 0.09);
                g.drawImage(worm.art, -worm.ax, -worm.ay);
                // the throat: fire far down it
                const mouth = g.createRadialGradient(0, s * 0.04, s * 0.02, 0, 0, s * 0.92);
                mouth.addColorStop(0, C.throat[0]); mouth.addColorStop(0.16 + ro * 0.1, C.throat[1]); mouth.addColorStop(0.36 + ro * 0.12, C.throat[2]); mouth.addColorStop(0.68, C.throat[3]); mouth.addColorStop(1, C.gum[1]);
                g.fillStyle = mouth; g.beginPath(); g.arc(0, 0, s * 0.92, 0, TAU); g.fill();
                [0, 1, 2].forEach(i => {
                    g.save(); g.rotate((i % 2 ? -1 : 1) * (t * (0.07 + i * 0.05) + ro * 0.35));
                    const k = 1 + Math.sin(t * 2.3 + i * 1.7) * 0.016 + ro * 0.035 * (i + 1);
                    g.scale(k, k); g.drawImage(rings[i], -s, -s); g.restore();
                });
                Worlds.glow(g, 0, 0, s * (0.55 + ro * 0.55), C.throat[1], 0.55 + 0.25 * pulse + ro * 0.2);
                // the four jaws, spreading and closing; wide when it roars
                for (let i = 0; i < 4; i++) {
                    const a = -Math.PI * 0.75 + i * Math.PI / 2, spread = 0.72 + open * 0.14 + ro * 0.3;
                    g.save(); g.rotate(a + Math.sin(t * 1.3 + i * 1.9) * 0.035); g.translate(s * (0.98 + ro * 0.06), 0); g.scale(spread, 0.82 + open * 0.08 + ro * 0.12); g.drawImage(jaw, -s * 0.06, -s * 0.6); g.restore();
                }
                if (ro > 0.05) {                                        // the roar rolls out
                    for (let i = 0; i < 3; i++) { const k = ((t - roar) * 0.75 + i * 0.22) % 1; g.strokeStyle = `rgba(255,236,190,${(0.5 * ro * (1 - k)).toFixed(3)})`; g.lineWidth = 2 + 7 * (1 - k); g.beginPath(); g.arc(0, 0, s * (1 + k * 3), 0, TAU); g.stroke(); }
                }
                g.restore();                                            // (out of the clip: the sand's edge)
                if (ro > 0.3 && !preview) burst(wx + (Math.random() - 0.5) * s * 2.6, wy, 5, 330, s * 1.2);
                // sand boiling over the lip of the hole, and pouring off the head
                g.lineCap = "round";
                for (const [grow, col, w] of [[1.04, C.sand[1], 0.12], [1.0, C.dune[1][0], 0.07], [0.97, `rgba(${C.rim},.85)`, 0.018]] as any[]) {
                    g.strokeStyle = col; g.lineWidth = s * w;
                    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, j = 1 + Math.sin(i * 2.7 + t * 6) * 0.025 + Math.sin(i * 1.3 - t * 4) * 0.02, x = hole.x + Math.cos(a) * hole.rx * grow * j, y = hole.y + Math.sin(a) * hole.ry * grow * j; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
                }
                for (let i = 0; i < 26; i++) {
                    const a = (i * 0.618 % 1) * Math.PI, k = (t * (0.9 + (i % 5) * 0.12) + i * 0.37) % 1, x = hole.x + Math.cos(a) * hole.rx * (1 + k * 0.22), y = hole.y + Math.sin(a) * hole.ry - Math.sin(k * Math.PI) * s * (0.1 + (i % 4) * 0.06);
                    blob(g, x, y, s * 0.022 * (1.2 - k), s * 0.018 * (1.2 - k), i % 3 ? C.sand[0] : C.sand[1]);
                }
                for (const d of debris) piece(d, true);
                if (!preview) {
                    if (Math.random() < 0.8) { const side = Math.random() < 0.5 ? -1 : 1; grain(wx + side * s * U.rand(0.75, 1.15), worm.y + s * U.rand(0.35, 0.95) - py * 8, side * U.rand(0, 18), U.rand(20, 70), 1.4 + Math.random() * 2, 1.5, false); }
                    if (Math.random() < 0.5) burst(hole.x + (Math.random() - 0.5) * s * 2.6, hole.y + s * 0.05, 1, 150, 10);
                }
                }
                g.fillStyle = `rgb(${C.dust})`;
                grains = grains.filter(p => {
                    p.age += dt; p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                    const k = Math.max(0, 1 - p.age / p.life);
                    if (p.puff) { g.globalAlpha = 0.28 * k; g.beginPath(); g.arc(p.x, p.y, p.s * 5 * (1 + p.age), 0, TAU); g.fill(); }
                    else { g.globalAlpha = k; g.fillRect(p.x, p.y, p.s, p.s * 1.8); }
                    return p.age < p.life;
                }).slice(-420);
                g.globalAlpha = 1;
                // blocks of the cliffs coming loose
                if (t > nextRock) { nextRock = t + 5 + Math.random() * 6; const side = Math.random() < 0.5; rocks.push({ x: W * (side ? U.rand(0.2, 0.33) : U.rand(0.67, 0.8)), y: H * U.rand(0.2, 0.4), v: 20, r: 6 + Math.random() * 9, a: 0, to: H * U.rand(0.76, 0.84) }); }
                rocks = rocks.filter(o => {
                    o.v += 520 * dt; o.y += o.v * dt; o.a += dt * 3.5;
                    if (o.y >= o.to) { burst(o.x, o.to, 26, 220, 24); return false; }
                    g.save(); g.translate(o.x, o.y); g.rotate(o.a); shape(g, [[-o.r, -o.r * 0.7], [o.r * 0.8, -o.r], [o.r, o.r * 0.7], [-o.r * 0.6, o.r]], C.stone[0], 1.6); g.restore();
                    return true;
                });
                // the near frame, its signs and gold alight
                const fx = -px * 32, fy = -py * 12;
                g.drawImage(front, -W * 0.05 + fx, fy);
                g.save(); g.translate(W * 0.082 + fx, H * 0.93 + fy); g.rotate(-0.17);
                for (let i = 0; i < 6; i++) Worlds.glow(g, -unit * 0.011, -H * 0.44 * (0.2 + i * 0.12), unit * 0.03, C.glyph, (night ? 0.75 : 0.45) * (0.6 + 0.4 * Math.sin(t * 1.8 - i * 0.7)));
                Worlds.glow(g, 0, -H * 0.44 - unit * 0.03, unit * 0.065, "#ffe08a", 0.55 + 0.3 * pulse);
                g.restore();
                for (const [cx, cy, r] of [[0.145, 0.93, 0.11], [0.865, 0.915, 0.13], [0.72, 0.99, 0.06]]) {
                    Worlds.glow(g, W * cx + fx, H * cy + fy, unit * r, "#ffc83a", 0.3 + 0.12 * pulse);
                    for (let i = 0; i < 3; i++) { const k = Math.sin(t * 1.6 + i * 2.2 + cx * 20); if (k > 0.7) Worlds.glint(g, W * cx + fx + (i - 1) * unit * r * 0.45, H * cy + fy - unit * r * (0.08 + i % 2 * 0.14), unit * 0.022, (k - 0.7) * 3.3, "#fff6c8"); }
                }
                // sand lifting on the wind, and long streaks of it racing past
                for (const e of rise) {
                    e.y -= e.v * dt; e.x += (34 + e.v) * dt;
                    if (e.y < -10) e.y = H + 10; if (e.x > W + 10) e.x = -10;
                    g.fillStyle = `rgba(${C.dust},.75)`; g.fillRect(e.x + Math.sin(t * 2 + e.ph) * 7, e.y, e.s, e.s);
                }
                g.lineCap = "round";
                for (const st of streaks) {
                    st.x += st.v * dt; if (st.x > W + st.l) { st.x = -st.l; st.y = H * (0.35 + Math.random() * 0.65); }
                    g.strokeStyle = `rgba(${C.dust},${st.a.toFixed(2)})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(st.x, st.y); g.lineTo(st.x - st.l, st.y + 5); g.stroke();
                }
            }
        };
    };

    // =============================================================================================================
    // The Lava Cave: a cavern under the volcano, deep in three layers of rock. At its heart the colossal horned head
    // of some ancient beast is carved from the far wall, its eyes burning and a river of lava pouring from its jaws.
    // Walls of basalt columns stand at both sides, more lava falls from split rock, a ruined bridge of stone arches
    // reaches across on either side with chains and fire bowls, and the lake below is covered in drifting plates of
    // crust. Glowing crystals, stalactites and stalagmites frame it; embers rise, ash falls, bubbles burst, rocks
    // drop in, and now and then the lake erupts. Everything that stands still is painted once into three layers.
    // =============================================================================================================
    SecretScenes.cave = function (W: number, H: number, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        let hidden = !!opts.bare;
        let aside = 0;                                                  // the clear space beside a puzzle, if any (worlds.js)
        // (a cave in both: "light" is the same cave lit hard by its lava)
        const C = night
            ? { air: ["#050102", "#170405", "#481006", "#8a2408"], far: ["#4a1c14", "#2a0e0c"], mid: ["#2a100e", "#150808"], near: ["#120807", "#050202"], rim: "255,112,36", head: ["#7a4434", "#452019", "#1e0c0b"],
                lava: ["#fff4b0", "#ffb62a", "#ff5a12", "#a81e06", "#4a0a04"], crust: ["#2c1210", "#160807"], crystal: ["#d4bcff", "#8a62f0", "#35207a"], ash: "190,175,172", haze: .05 }
            : { air: ["#2a0a0a", "#5a160c", "#a83a10", "#ee7a1c"], far: ["#8a3820", "#5c2014"], mid: ["#582216", "#34120d"], near: ["#2e120e", "#160807"], rim: "255,156,60", head: ["#b86c48", "#7a3a28", "#3c1a12"],
                lava: ["#fffbd8", "#ffd23e", "#ff7a16", "#d2320a", "#7a1806"], crust: ["#4e2016", "#2c100c"], crystal: ["#ecdcff", "#a884ff", "#4c30a0"], ash: "120,80,70", haze: .08 };
        let back, mid, front, air, lake, plates, plateArt, falls, bubbles = [], embers, ash, drips = [], dripFrom, rocks = [], nextRock = preview ? 1e9 : 3, geyser = null, nextGeyser = preview ? 1e9 : 6, chains, lakeY: number, head, veins;

        // a ragged outline through points: each stretch broken into small uneven steps
        function ragged(R, pts, step: number, rough: number) {
            const out = [pts[0]];
            for (let i = 1; i < pts.length; i++) {
                const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
                for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0.3 : 1; out.push([lerp(x0, x1, u) + (R() - 0.5) * rough * j, lerp(y0, y1, u) + (R() - 0.5) * rough * j]); }
            }
            return out;
        }
        const trace = (g: CanvasRenderingContext2D, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
        const shape = (g: CanvasRenderingContext2D, pts, fill: string) => { trace(g, pts); g.fillStyle = fill; g.fill(); };
        // a mass of rock: shaded top to bottom, cut into facets and strata, lit from the lake along its lower part
        function rock(g: CanvasRenderingContext2D, R, pts, tones: string[], o: any = {}) {
            const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
            shape(g, pts, lin(g, 0, y0, 0, y1, [[0, tones[1]], [1, tones[0]]]));
            g.save(); trace(g, pts); g.clip();
            const n = Math.min(preview ? 30 : 260, Math.round((x1 - x0) * (y1 - y0) / 2600)), s = Math.min(W, H) * 0.03;
            for (let i = 0; i < n; i++) {
                const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), a = s * (0.5 + R()), b = s * (0.4 + R() * 1.2);
                shape(g, [[x, y], [x + a, y + b * 0.25], [x + a * 0.35, y + b]], `rgba(255,170,110,${(0.025 + R() * 0.05).toFixed(3)})`);
                shape(g, [[x + a, y + b * 0.25], [x + a * 1.35, y + b * 1.1], [x + a * 0.35, y + b]], `rgba(0,0,0,${(0.1 + R() * 0.18).toFixed(3)})`);
            }
            g.lineWidth = 2;
            for (let y = y0 + 14; y < y1; y += s * (1.2 + R() * 1.6)) {
                const seam = ragged(R, [[x0, y], [(x0 + x1) / 2, y + (R() - 0.5) * s], [x1, y + (R() - 0.5) * s]], 36, 9);
                const draw = (dy: number, c: string) => { g.beginPath(); seam.forEach(([a, b], i) => (i ? g.lineTo(a, b + dy) : g.moveTo(a, b + dy))); g.strokeStyle = c; g.stroke(); };
                draw(0, "rgba(0,0,0,.3)"); draw(2.5, "rgba(255,150,90,.07)");
            }
            if (o.glow !== false) { g.fillStyle = lin(g, 0, lakeY - H * 0.3, 0, lakeY + 8, [[0, `rgba(${C.rim},0)`], [1, `rgba(${C.rim},${o.glow || 0.34})`]]); g.fillRect(x0, lakeY - H * 0.3, x1 - x0, H * 0.3 + 8); }
            g.restore();
            if (o.edge) { g.lineJoin = "round"; trace(g, pts); g.strokeStyle = `rgba(${C.rim},${o.edge})`; g.lineWidth = 1.6; g.stroke(); }
        }
        // a wall of basalt columns, tallest at the edge of the screen: each with a lit face, a shaded face and a six-sided cap
        function columns(g: CanvasRenderingContext2D, R, from: number, dir: number, count: number) {
            const w = Math.min(W, H) * 0.042;
            const list = Array.from({ length: count }, (_, i) => ({ x: from + dir * i * w * 0.82 + (R() - 0.5) * 6, h: H * (0.5 - 0.4 * Math.pow(i / count, 0.75)) * (0.75 + R() * 0.5), d: i % 3, w: w * (0.85 + R() * 0.35) }));
            list.sort((a, b) => b.h - a.h);
            for (const c of list) {
                const top = lakeY - c.h + c.d * 8, base = lakeY + 14 + c.d * 7, half = c.w / 2, cap = c.w * 0.2;
                const face = (xa: number, xb: number, tone: number) => { g.fillStyle = lin(g, 0, top, 0, base, [[0, C.near[tone]], [0.62, C.mid[tone]], [1, `rgb(${C.rim})`]]); g.fillRect(xa, top, xb - xa, base - top); };
                face(c.x - half, c.x - half * 0.1, dir < 0 ? 0 : 1); face(c.x - half * 0.1, c.x + half * 0.55, 0); face(c.x + half * 0.55, c.x + half, dir > 0 ? 0 : 1);
                g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1.5;
                for (let y = top + c.w * (0.7 + R()); y < base - 20; y += c.w * (0.8 + R() * 1.4)) { g.beginPath(); g.moveTo(c.x - half, y); g.lineTo(c.x - half * 0.1, y + 3); g.lineTo(c.x + half * 0.55, y + 2); g.lineTo(c.x + half, y - 1); g.stroke(); }
                shape(g, [[c.x - half, top], [c.x - half * 0.45, top - cap], [c.x + half * 0.5, top - cap], [c.x + half, top], [c.x + half * 0.55, top + cap * 0.7], [c.x - half * 0.1, top + cap * 0.8]], C.far[0]);
                g.strokeStyle = `rgba(${C.rim},.45)`; g.lineWidth = 1.2; g.stroke();
            }
        }
        // the beast's head, carved from the rock: horns, a heavy brow, burning sockets, a snout, fangs and an open jaw
        function carveHead(g: CanvasRenderingContext2D) {
            const { x, y, s } = head;
            g.save(); g.translate(x, y);
            const ink = "rgba(10,2,2,.75)";
            const scaled = (pts: number[][]) => pts.map(([a, b]) => [a * s, b * s]);
            const stone = (pts: number[][], tone = 1) => { shape(g, scaled(pts), lin(g, -s * 0.6, -s, s * 0.5, s, [[0, C.head[tone]], [0.55, C.head[1]], [1, C.head[2]]])); g.strokeStyle = ink; g.lineWidth = s * 0.022; g.lineJoin = "round"; g.stroke(); };
            const both = fn => { for (const k of [-1, 1]) { g.save(); g.scale(k, 1); fn(k); g.restore(); } };
            g.fillStyle = rad(g, 0, 0, s * 0.3, s * 1.9, [[0, "rgba(0,0,0,.65)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(-s * 2, -s * 2, s * 4, s * 4);
            both(() => {                                                       // the great ringed horns, the ears, the hinges
                g.beginPath(); g.moveTo(s * 0.5, -s * 0.62); g.bezierCurveTo(s * 1.25, -s * 0.72, s * 1.72, -s * 1.0, s * 1.5, -s * 1.72); g.bezierCurveTo(s * 1.38, -s * 1.28, s * 1.02, -s * 1.1, s * 0.42, -s * 0.96); g.closePath();
                g.fillStyle = lin(g, s * 0.4, -s * 0.6, s * 1.5, -s * 1.7, [[0, C.head[2]], [0.6, C.head[1]], [1, C.head[0]]]); g.fill(); g.strokeStyle = ink; g.lineWidth = s * 0.022; g.stroke();
                g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = s * 0.03;
                for (const [a, b, c, d] of [[0.74, -0.68, 0.66, -0.99], [0.98, -0.75, 0.9, -1.05], [1.2, -0.87, 1.11, -1.13], [1.39, -1.04, 1.26, -1.23], [1.5, -1.25, 1.36, -1.37]]) { g.beginPath(); g.moveTo(a * s, b * s); g.quadraticCurveTo((a + c) * s / 2 + s * 0.06, (b + d) * s / 2, c * s, d * s); g.stroke(); }
                stone([[0.62, -0.2], [1.16, -0.34], [1.38, -0.72], [1.28, -0.26], [0.92, 0.04], [0.66, 0.08]]);
                stone([[0.5, 0.52], [0.74, 0.3], [0.86, 0.72], [0.62, 1.06], [0.5, 0.82]]);
            });
            stone([[-0.72, -0.34], [-0.62, -0.84], [-0.3, -1.04], [0, -1.1], [0.3, -1.04], [0.62, -0.84], [0.72, -0.34], [0.64, 0.2], [0.44, 0.56], [-0.44, 0.56], [-0.64, 0.2]], 0);
            both(() => {
                shape(g, scaled([[0.1, -0.36], [0.58, -0.54], [0.54, -0.2], [0.34, -0.06], [0.15, -0.1]]), "#0a0202");
                stone([[0.02, -0.4], [0.2, -0.46], [0.66, -0.72], [0.76, -0.5], [0.58, -0.5], [0.12, -0.28]], 0);        // brow
                stone([[0.38, 0.06], [0.64, -0.06], [0.58, 0.28], [0.4, 0.4]]);                                          // cheek
            });
            stone([[-0.18, -0.34], [0, -0.52], [0.18, -0.34], [0.3, 0.2], [0.18, 0.36], [-0.18, 0.36], [-0.3, 0.2]], 0); // snout
            both(() => { g.fillStyle = "#0a0202"; g.beginPath(); g.ellipse(s * 0.13, s * 0.24, s * 0.06, s * 0.04, -0.5, 0, TAU); g.fill(); });
            // the mouth, glowing from inside; fangs above and below
            shape(g, scaled([[-0.44, 0.54], [0.44, 0.54], [0.54, 0.82], [0.34, 1.0], [-0.34, 1.0], [-0.54, 0.82]]), rad(g, 0, s * 0.74, 0, s * 0.62, [[0, C.lava[0]], [0.35, C.lava[1]], [0.7, C.lava[3]], [1, "#1a0402"]]));
            const fang = (fx: number, fy: number, w: number, h: number) => { shape(g, scaled([[fx - w, fy], [fx, fy + h], [fx + w, fy]]), lin(g, 0, fy * s, 0, (fy + h) * s, [[0, C.head[0]], [1, "#e8c8a0"]])); g.strokeStyle = ink; g.lineWidth = s * 0.014; g.stroke(); };
            for (const [fx, w, h] of [[-0.37, 0.065, 0.3], [-0.2, 0.05, 0.16], [0.2, 0.05, 0.16], [0.37, 0.065, 0.3]]) fang(fx, 0.54, w, h);
            stone([[-0.58, 0.86], [-0.36, 1.0], [0.36, 1.0], [0.58, 0.86], [0.44, 1.24], [0.18, 1.34], [-0.18, 1.34], [-0.44, 1.24]], 0);
            for (const [fx, w, h] of [[-0.34, 0.055, -0.24], [0.34, 0.055, -0.24], [-0.19, 0.04, -0.12], [0.19, 0.04, -0.12]]) fang(fx, 1.0, w, h);
            // cracks that glow
            g.lineCap = "round";
            for (const path of [[[-0.1, -1.08], [-0.18, -0.86], [-0.08, -0.72], [-0.16, -0.54]], [[0.5, -0.86], [0.4, -0.7], [0.46, -0.62]], [[-0.66, 0.0], [-0.5, 0.1], [-0.52, 0.28]], [[0.3, 1.12], [0.22, 1.2], [0.26, 1.32]]]) {
                g.beginPath(); scaled(path).forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
                g.strokeStyle = `rgba(${C.rim},.4)`; g.lineWidth = s * 0.05; g.stroke(); g.strokeStyle = C.lava[1]; g.lineWidth = s * 0.016; g.stroke();
            }
            g.restore();
        }
        // a rift in the wall that a lava fall comes out of: a jagged mouth in a boss of rock, glowing from inside
        function rift(g: CanvasRenderingContext2D, R, f) {
            const w = f.w;
            rock(g, R, ragged(R, [[f.x - w * 2.2, f.top - w * 0.2], [f.x - w * 0.9, f.top - w * 1.7], [f.x + w * 0.7, f.top - w * 1.4], [f.x + w * 2.3, f.top - w * 0.1], [f.x + w * 1.2, f.top + w * 1.1], [f.x - w * 1.3, f.top + w]], w * 0.6, w * 0.5), C.mid, { glow: false, edge: 0.35 });
            shape(g, ragged(R, [[f.x - w * 1.15, f.top], [f.x - w * 0.3, f.top - w * 0.75], [f.x + w * 1.1, f.top - w * 0.15], [f.x + w * 0.45, f.top + w * 0.38], [f.x - w * 0.5, f.top + w * 0.34]], w * 0.4, w * 0.2), rad(g, f.x, f.top + w * 0.2, 0, w * 1.2, [[0, C.lava[0]], [0.35, C.lava[2]], [1, "#120302"]]));
        }
        function crystalCluster(g: CanvasRenderingContext2D, R, x: number, y: number, s: number) {
            for (let i = 0; i < 7; i++) {
                const a = (i - 3) * 0.27 + (R() - 0.5) * 0.16, l = s * (1.35 - Math.abs(i - 3) * 0.22) * (0.75 + R() * 0.4), w = s * (0.1 + R() * 0.07);
                g.save(); g.translate(x + (i - 3) * s * 0.11, y); g.rotate(a);
                shape(g, [[-w, 4], [-w * 0.95, -l * 0.76], [-w * 0.1, -l], [-w * 0.1, 4]], lin(g, 0, -l, 0, 0, [[0, C.crystal[0]], [1, C.crystal[1]]]));
                shape(g, [[-w * 0.1, 4], [-w * 0.1, -l], [w, -l * 0.72], [w, 4]], lin(g, 0, -l, 0, 0, [[0, C.crystal[1]], [1, C.crystal[2]]]));
                g.strokeStyle = "rgba(255,245,255,.75)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-w * 0.95, -l * 0.76); g.lineTo(-w * 0.1, -l); g.lineTo(w, -l * 0.72); g.moveTo(-w * 0.1, -l); g.lineTo(-w * 0.1, 0); g.stroke();
                g.restore();
            }
            rock(g, R, ragged(R, [[x - s * 0.85, y + 14], [x - s * 0.55, y - s * 0.16], [x - s * 0.1, y - s * 0.06], [x + s * 0.5, y - s * 0.2], [x + s * 0.9, y + 14]], s * 0.2, s * 0.08), C.near, { glow: false, edge: 0.4 });
        }
        // a stalactite (dir 1) or stalagmite (dir -1): knobbly, its flank toward the middle lit
        function spike(g: CanvasRenderingContext2D, R, x: number, base: number, w: number, h: number, dir: number, tones: string[]) {
            const flank = (k: number) => Array.from({ length: 6 }, (_, i) => { const u = i / 6, ww = w * Math.pow(1 - u, 1.35) * (1 + (R() - 0.5) * 0.45); return [x + k * ww, base + dir * h * u]; });
            const left = flank(-1), right = flank(1), tip = [x + (R() - 0.5) * w * 0.4, base + dir * h];
            shape(g, [...left, tip, ...right.slice().reverse()], lin(g, 0, base, 0, base + dir * h, [[0, tones[1]], [1, tones[0]]]));
            const inner = x < W * 0.5 ? right : left;
            shape(g, [...inner, tip, [x + (x < W * 0.5 ? 1 : -1) * w * 0.18, base]], "rgba(255,130,60,.13)");
            g.strokeStyle = `rgba(${C.rim},${dir > 0 ? 0.28 : 0.45})`; g.lineWidth = 1.3; g.beginPath(); inner.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineTo(tip[0], tip[1]); g.stroke();
        }

        function setup() {
            const R = U.rng(5353), unit = Math.min(W, H);
            lakeY = H * 0.76; air = null; lake = null;
            const full = Math.min(unit * 0.2, H * 0.19), hs = aside ? full * U.clamp(aside * 1.1 / (full * 3.6), 0.55, 1) : full;
            head = { x: aside ? aside / 2 : W * 0.5, y: lakeY - (lakeY - Math.max(H * 0.34, unit * 0.34)) * (hs / full), s: hs };
            falls = [{ x: head.x, top: head.y + head.s * 0.86, w: head.s * 0.2, mouth: true }, { x: W * 0.175, top: H * 0.31, w: unit * 0.03 }, { x: W * 0.835, top: H * 0.24, w: unit * 0.036 }];
            veins = [];
            for (let i = 0; i < (preview ? 4 : 9); i++) {
                let x = R() * W, y = H * 0.12 + R() * H * 0.45; const p = new Path2D(); p.moveTo(x, y);
                for (let k = 0; k < 5; k++) { const cx = x + (R() - 0.5) * unit * 0.09, cy = y + unit * 0.03; x += (R() - 0.5) * unit * 0.1; y += unit * (0.025 + R() * 0.05); p.quadraticCurveTo(cx, cy, x, y); }
                veins.push({ p, ph: R() * TAU, w: 0.8 + R() * 1.4 });
            }
            // ---- the back layer: the far wall, tunnels, the head, falls' rifts, the side walls and columns ----
            back = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                rock(g, R, [[-W * 0.06, -4], [W * 1.06, -4], [W * 1.06, lakeY + 20], [-W * 0.06, lakeY + 20]], C.far, { glow: 0.5 });
                for (const [cx, rw, rh] of [[0.3, 0.075, 0.2], [0.7, 0.09, 0.25]]) {          // tunnels, each with a far-off fire
                    const x = W * cx, w = unit * rw * 1.5, h = H * rh;
                    shape(g, ragged(R, [[x - w, lakeY + 10], [x - w * 0.86, lakeY - h * 0.55], [x - w * 0.3, lakeY - h], [x + w * 0.42, lakeY - h * 0.9], [x + w * 0.9, lakeY - h * 0.45], [x + w, lakeY + 10]], 30, 16), lin(g, 0, lakeY - h, 0, lakeY, [[0, "#0c0203"], [0.7, "#3a0c06"], [1, C.lava[2]]]));
                    for (let k = 0; k < 6; k++) spike(g, R, x + (R() - 0.5) * w * 1.1, lakeY - h * (0.78 + R() * 0.12), 4 + R() * 8, h * (0.14 + R() * 0.2), 1, C.far);
                }
                const { x: hx, y: hy, s } = head;
                rock(g, R, ragged(R, [[hx - s * 2.5, lakeY + 12], [hx - s * 2.1, hy + s * 0.1], [hx - s * 1.85, hy - s * 1.5], [hx - s * 0.5, hy - s * 2.05], [hx + s * 0.8, hy - s * 1.9], [hx + s * 1.95, hy - s * 1.25], [hx + s * 2.2, hy + s * 0.3], [hx + s * 2.6, lakeY + 12]], 34, 22), C.mid, { glow: 0.42, edge: 0.25 });
                if (!hidden && !aside) carveHead(g);
                for (const k of [-1, 1]) rock(g, R, ragged(R, [[hx + k * s * 0.35, lakeY + 12], [hx + k * s * 0.55, hy + s * 1.42], [hx + k * s * 1.2, hy + s * 1.38], [hx + k * s * 1.35, hy + s * 1.75], [hx + k * s * 2.0, hy + s * 1.8], [hx + k * s * 2.2, lakeY + 12]], 24, 10), C.mid, { glow: 0.55, edge: 0.4 });
                rift(g, R, falls[1]); rift(g, R, falls[2]);
                for (const k of [0, 1]) {                                                     // the side walls closing in
                    const X = (u: number) => (k ? W - u * W : u * W);
                    rock(g, R, ragged(R, [[X(-0.06), -4], [X(0.2), -4], [X(0.13), H * 0.15], [X(0.11), H * 0.34], [X(0.06), H * 0.45], [X(0.085), H * 0.62], [X(0.04), lakeY + 20], [X(-0.06), lakeY + 20]], 30, 20), C.mid, { glow: 0.3, edge: 0.3 });
                }
                columns(g, R, W * 0.008, 1, preview ? 7 : 12); columns(g, R, W * 0.992, -1, preview ? 7 : 12);
                if (!hidden && aside) carveHead(g);                        // (beside a puzzle, in front of that side's walls)
                g.fillStyle = lin(g, 0, 0, 0, lakeY, [[0, "rgba(0,0,0,.72)"], [0.42, "rgba(0,0,0,.12)"], [0.75, `rgba(${C.rim},0)`], [1, `rgba(${C.rim},.4)`]]); g.fillRect(-W * 0.06, 0, W * 1.12, lakeY + 20);
            });
            // ---- the middle layer: a bridge of stone arches, broken where the head looks out ----
            const bh = H * 0.34;
            mid = layer(W * 1.1, bh, (g: CanvasRenderingContext2D) => {
                const y = bh * 0.12, gap0 = head.x - head.s * 1.25 + W * 0.05, gap1 = head.x + head.s * 1.25 + W * 0.05;
                for (const [a, b] of [[-10, gap0], [gap1, W * 1.1 + 10]]) {
                    const len = b - a, arches = Math.max(1, Math.round(len / (unit * 0.2))), span = len / arches, pier = span * 0.2, pts = [[a, y], [b, y], [b, y + bh * 0.62]];
                    for (let i = arches - 1; i >= 0; i--) {
                        const x0 = a + i * span;
                        pts.push([x0 + span - pier / 2, y + bh * 0.62], [x0 + span - pier / 2, y + bh * 0.34]);
                        for (let k = 1; k < 10; k++) { const u = k / 10; pts.push([x0 + span - pier / 2 - u * (span - pier), y + bh * 0.34 - Math.sin(Math.PI * u) * bh * 0.2]); }
                        pts.push([x0 + pier / 2, y + bh * 0.34], [x0 + pier / 2, y + bh * 0.62]);
                    }
                    pts.push([a, y + bh * 0.62]);
                    rock(g, R, pts, C.near, { glow: false, edge: 0.5 });
                    g.strokeStyle = "rgba(255,140,70,.22)"; g.lineWidth = 1.4;       // the stones of each arch
                    for (let i = 0; i < arches; i++) { const x0 = a + i * span; for (let k = 0; k <= 9; k++) { const u = k / 9, ax = x0 + pier / 2 + u * (span - pier), ay = y + bh * 0.34 - Math.sin(Math.PI * u) * bh * 0.2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (u - 0.5) * 12, ay - 13); g.stroke(); } }
                    g.fillStyle = C.mid[0]; g.fillRect(a, y - 6, len, 8); g.fillStyle = `rgba(${C.rim},.35)`; g.fillRect(a, y + 2, len, 1.5);
                    for (let x = a + 14; x < b - 8; x += unit * 0.045) { if (R() < 0.22) continue; const ph = 12 + R() * 12; g.fillStyle = C.near[0]; g.fillRect(x, y - 6 - ph, 6, ph); g.fillStyle = C.mid[0]; g.fillRect(x - 2, y - 9 - ph, 10, 4); }
                }
                for (const [x, k] of [[gap0, 1], [gap1, -1]]) for (let i = 0; i < 5; i++) shape(g, ragged(R, [[x + k * (4 + R() * 20), y + i * 9], [x + k * (14 + R() * 22), y + 10 + i * 9], [x + k * (2 + R() * 8), y + 13 + i * 10]], 6, 3), C.mid[1]);
            });
            mid.y = H * 0.58;
            chains = Array.from({ length: preview ? 4 : 8 }, (_, i) => { const x = i % 2 ? head.x + head.s * 1.45 + R() * Math.max(10, W - head.x - head.s * 1.8) : W * 0.04 + R() * Math.max(10, head.x - head.s * 1.8); return { x, len: H * (0.05 + R() * 0.09), ph: R() * TAU, lamp: i < 4 }; });
            // ---- the front layer: stalactites, crystals on the shores, rocks and stalagmites ----
            dripFrom = [];
            front = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                for (const [n, maxH, tones, wide] of [[preview ? 10 : 34, 0.16, C.mid, 0.022], [preview ? 6 : 16, 0.25, C.near, 0.034]] as any[]) {
                    for (let i = 0; i < n; i++) {
                        const x = (i + R()) / n * W * 1.1 - W * 0.05, clear = 1 - 0.55 * Math.max(0, 1 - Math.abs(x - head.x) / (head.s * 2.4)), h = H * maxH * (0.25 + R() * 0.75) * clear, w = unit * wide * (0.4 + R() * 0.8);
                        spike(g, R, x, -4, w, h, 1, tones);
                        if (dripFrom.length < 10 && R() < 0.3) dripFrom.push({ x, y: h - 6 });
                    }
                    rock(g, R, ragged(R, [[-W * 0.06, -6], [W * 1.06, -6], [W * 1.06, H * 0.025], [W * 0.5, H * 0.012], [-W * 0.06, H * 0.03]], 26, 12), tones, { glow: false });
                }
                crystalCluster(g, R, W * 0.075, H * 0.9, unit * 0.12);
                crystalCluster(g, R, W * 0.925, H * 0.87, unit * 0.15);
                crystalCluster(g, R, W * 0.74, H * 0.985, unit * 0.075);
                crystalCluster(g, R, W * 0.27, H, unit * 0.06);
                for (const k of [0, 1]) {
                    const X = (u: number) => (k ? W - u * W : u * W);
                    rock(g, R, ragged(R, [[X(-0.06), H * 0.84], [X(0.035), H * 0.88], [X(0.1), H * 0.945], [X(0.2), H * 0.975], [X(0.26), H + 6], [X(-0.06), H + 6]], 22, 14), C.near, { glow: false, edge: 0.55 });
                    for (let i = 0; i < 5; i++) spike(g, R, X(0.015 + i * 0.045 + R() * 0.02), H + 4, unit * (0.018 + R() * 0.022), H * (0.2 - i * 0.026) * (0.7 + R() * 0.5), -1, C.near);
                }
            });
            // ---- the lake's crust: a few plates painted once, drifting at the size their distance gives them ----
            plateArt = Array.from({ length: 6 }, () => layer(220, 70, (g: CanvasRenderingContext2D) => {
                const pts = Array.from({ length: 11 }, (_, k) => { const a = k / 11 * TAU; return [110 + Math.cos(a) * (70 + R() * 30), 35 + Math.sin(a) * (17 + R() * 11)]; });
                g.lineJoin = "round"; trace(g, pts); g.strokeStyle = `rgba(${C.rim},.45)`; g.lineWidth = 9; g.stroke(); g.strokeStyle = C.lava[0]; g.lineWidth = 3.5; g.stroke();
                shape(g, pts, lin(g, 0, 8, 0, 64, [[0, C.crust[1]], [1, C.crust[0]]]));
                g.save(); trace(g, pts); g.clip();
                for (let i = 0; i < 26; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,150,100,.1)" : "rgba(0,0,0,.32)"; g.beginPath(); g.ellipse(20 + R() * 180, 8 + R() * 54, 4 + R() * 13, 1.5 + R() * 4, 0, 0, TAU); g.fill(); }
                g.strokeStyle = C.lava[2]; g.lineWidth = 1.6;
                for (let i = 0; i < 3; i++) { let x = 40 + R() * 130, y = 14 + R() * 40; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 34; y += (R() - 0.5) * 14; g.lineTo(x, y); } g.stroke(); }
                g.restore();
            }));
            plates = Array.from({ length: preview ? 16 : 56 }, () => { const d = R(); return { x: R() * W * 1.3, d: d * d, s: 0.7 + R() * 0.7, art: Math.floor(R() * 6), v: 0.6 + R() * 0.7, ph: R() * TAU }; }).sort((a, b) => a.d - b.d);
            embers = Array.from({ length: preview ? 14 : lite() ? 26 : 60 }, () => ({ x: R() * W, y: R() * H, v: 18 + R() * 48, s: 1 + R() * 2.2, ph: R() * TAU }));
            ash = Array.from({ length: preview ? 10 : lite() ? 18 : 44 }, () => ({ x: R() * W, y: R() * H, v: 8 + R() * 14, s: 1 + R() * 2, ph: R() * TAU }));
        }
        setup();

        const spark = (x: number, y: number, v: number, vx: number) => embers.push({ x, y, v, vx, s: 1.4 + Math.random() * 2.2, ph: Math.random() * TAU, splash: true });
        function drawFall(g, t: number, f, x: number, top: number, bottom: number) {
            const w = f.w, len = bottom - top, sway = (k: number) => Math.sin(t * 2.2 + k * 7 + f.x) * w * 0.07;
            Worlds.glow(g, x, (top + bottom) / 2, Math.max(w * 4, len * 0.42), "#ff5a12", 0.34);
            const edge = (k: number, u: number) => [x + k * w * (0.5 + 0.36 * u * u) + sway(u + k), top + len * u];
            g.beginPath(); g.moveTo(...edge(-1, 0)); for (let i = 1; i <= 8; i++) g.lineTo(...edge(-1, i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(...edge(1, i / 8)); g.closePath();
            g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, C.lava[3]], [0.22, C.lava[2]], [0.45, C.lava[1]], [0.56, C.lava[0]], [0.76, C.lava[2]], [1, C.lava[3]]]); g.fill();
            for (let i = 0; i < 9; i++) {                                     // clots and bright threads running down
                const u = (t * (0.55 + (i % 3) * 0.16) + i * 0.137) % 1, yy = top + u * u * len * 0.35 + u * len * 0.65, off = Math.sin(i * 12.9) * w * 0.42 * (1 + u * 0.5);
                g.fillStyle = i % 3 ? "rgba(255,248,190,.75)" : "rgba(130,20,4,.65)";
                g.beginPath(); g.ellipse(x + off + sway(u), yy, w * (i % 3 ? 0.055 : 0.12), w * (0.3 + u * 0.35), 0, 0, TAU); g.fill();
            }
            Worlds.glow(g, x, bottom, w * 3.4 * (1 + Math.sin(t * 6 + f.x) * 0.08), "#ffb02e", 0.85);    // where it lands
            g.fillStyle = C.lava[0];
            for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + (i - 2) * w * 0.52, bottom + Math.abs(i - 2) * 2, w * (0.34 - Math.abs(i - 2) * 0.06) * (1 + Math.sin(t * 9 + i * 2) * 0.25), Math.PI, TAU); g.fill(); }
            if (!preview && Math.random() < 0.3) spark(x + (Math.random() - 0.5) * w * 2, bottom - 2, 70 + Math.random() * 130, (Math.random() - 0.5) * 130);
        }
        // the column of fire the lake throws up: three tongues, one inside another
        function drawGeyser(g, t: number, x: number, y: number, h: number, w: number) {
            Worlds.glow(g, x, y - h * 0.5, h * 0.75, "#ff7a16", 0.7);
            for (const [ww, tall, col, wobble] of [[1.5, 1, C.lava[2], 13], [1, 0.95, C.lava[1], 11], [0.45, 0.9, C.lava[0], 9]] as any[]) {
                const side = (k: number, i: number) => { const u = i / 7; return [x + k * w * ww * (1.3 - u) + Math.sin(t * wobble + i * 2.3 + k) * w * 0.3, y - h * tall * u]; };
                g.fillStyle = col; g.beginPath(); g.moveTo(...side(-1, 0));
                for (let i = 1; i <= 7; i++) g.lineTo(...side(-1, i));
                for (let i = 7; i >= 0; i--) g.lineTo(...side(1, i));
                g.closePath(); g.fill();
            }
        }

        return {
            resize(w: number, h: number) { W = w; H = h; setup(); },
            draw(g: CanvasRenderingContext2D, t: number, dt: number, inp) {
                if ((inp.stage || 0) !== aside || !!(opts.bare || inp.bare) !== hidden) { aside = inp.stage || 0; hidden = !!(opts.bare || inp.bare); setup(); }
                const px = inp.px || 0, py = inp.py || 0, unit = Math.min(W, H), pulse = 0.75 + 0.25 * Math.sin(t * 1.2), ly = lakeY - py * 7;
                if (!air) air = lin(g, 0, 0, 0, H, [[0, C.air[0]], [0.38, C.air[1]], [0.7, C.air[2]], [1, C.air[3]]]);
                g.fillStyle = air; g.fillRect(0, 0, W, H);
                g.drawImage(back, -W * 0.05 - px * 7, -py * 5);
                const bx = -px * 7, by = -py * 5;
                g.save(); g.translate(bx, by); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.lineCap = "round";
                for (const v of veins) {                                      // veins of magma breathing in the wall
                    const k = 0.5 + 0.5 * Math.sin(t * 1.3 + v.ph);
                    g.strokeStyle = `rgba(${C.rim},${(0.05 + 0.11 * k).toFixed(3)})`; g.lineWidth = v.w * 6; g.stroke(v.p);
                    g.strokeStyle = `rgba(255,206,120,${(0.16 + 0.34 * k).toFixed(3)})`; g.lineWidth = v.w; g.stroke(v.p);
                }
                g.restore();
                for (const k of hidden ? [] : [-1, 1]) {                   // the head's eyes
                    const x = head.x + k * head.s * 0.33 + bx, y = head.y - head.s * 0.28 + by, f = pulse * (0.88 + 0.12 * Math.sin(t * 8 + k));
                    Worlds.glow(g, x, y, head.s * 0.52, "#ff5a12", 0.75 * f);
                    g.fillStyle = C.lava[1]; g.beginPath(); g.ellipse(x, y, head.s * 0.15, head.s * 0.075 * f, k * -0.34, 0, TAU); g.fill();
                    g.fillStyle = C.lava[0]; g.beginPath(); g.ellipse(x - k * head.s * 0.02, y, head.s * 0.028, head.s * 0.066 * f, 0, 0, TAU); g.fill();
                }
                if (!hidden) Worlds.glow(g, head.x + bx, head.y + head.s * 0.78 + by, head.s * 0.95, "#ff8a1f", 0.5 * pulse);
                for (const f of falls) if (!(hidden && f.mouth)) drawFall(g, t, f, f.x + bx, f.top + by, f.mouth ? ly + 6 : ly + 4);
                // the bridge, its chains and the fire bowls hanging from some
                const mx = -px * 13, my = mid.y - py * 8, deck = my + H * 0.34 * 0.12 + 4;
                g.drawImage(mid, -W * 0.05 + mx, my);
                g.lineWidth = 2.5;
                for (const c of chains) {
                    const x = c.x + mx, sw = Math.sin(t * 0.8 + c.ph) * 6;
                    g.strokeStyle = "#2a120c";
                    for (let k = 0; k < c.len; k += 9) { g.beginPath(); g.ellipse(x + sw * k / c.len, deck + k, (k / 9) % 2 ? 1.5 : 3.4, 5, 0, 0, TAU); g.stroke(); }
                    if (!c.lamp) continue;
                    const lx = x + sw, yy = deck + c.len;
                    Worlds.glow(g, lx, yy, unit * 0.05, "#ffb02e", 0.6 + 0.2 * Math.sin(t * 7 + c.ph));
                    g.fillStyle = "#1c0b08"; g.beginPath(); g.arc(lx, yy, 10, 0, Math.PI); g.fill();
                    g.fillStyle = C.lava[1]; g.beginPath(); g.moveTo(lx - 8, yy); g.quadraticCurveTo(lx - 7, yy - 10, lx + Math.sin(t * 9 + c.ph) * 3, yy - 18); g.quadraticCurveTo(lx + 8, yy - 9, lx + 8, yy); g.closePath(); g.fill();
                }
                // drips falling from the roof
                if (!preview && dripFrom.length && drips.length < 4 && Math.random() < dt * 0.7) { const d = U.pick(dripFrom) as any; drips.push({ x: d.x, y: d.y, v: 0 }); }
                drips = drips.filter(d => {
                    d.v += 520 * dt; d.y += d.v * dt;
                    const x = d.x - px * 24;
                    Worlds.glow(g, x, d.y, 10, "#ff8a1f", 0.8); g.fillStyle = "#ffe08a"; g.beginPath(); g.ellipse(x, d.y, 1.6, 4.5, 0, 0, TAU); g.fill();
                    if (d.y < ly + 10) return true;
                    for (let i = 0; i < 4; i++) spark(d.x, ly + 8, 50 + Math.random() * 60, (Math.random() - 0.5) * 80);
                    return false;
                });
                // the lake
                g.fillStyle = rad(g, W / 2, ly + 30, 0, W * 0.75, [[0, `rgba(${C.rim},.34)`], [1, `rgba(${C.rim},0)`]]); g.fillRect(0, ly - H * 0.28, W, H * 0.28);
                if (!lake) lake = lin(g, 0, lakeY, 0, H, [[0, C.lava[2]], [0.07, C.lava[1]], [0.22, C.lava[2]], [0.58, C.lava[3]], [1, C.lava[4]]]);
                g.save(); g.translate(0, -py * 7); g.fillStyle = lake; g.fillRect(0, lakeY, W, H - lakeY + 10); g.restore();
                g.lineCap = "round";
                for (let i = 0; i < (preview ? 8 : 22); i++) {                // currents on it
                    const d = (i * 0.618) % 1, y = ly + 6 + d * d * (H - lakeY), w = 20 + d * 90, x = ((i * 233.7 + t * (7 + d * 22) + Math.sin(t * 0.7 + i) * 20) % (W + 220)) - 110;
                    g.strokeStyle = i % 3 ? `rgba(255,240,160,${(0.22 + 0.2 * Math.sin(t * 1.7 + i)).toFixed(2)})` : "rgba(140,24,4,.4)"; g.lineWidth = 1.2 + d * 4;
                    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3, y - 4 - d * 5, x, y); g.quadraticCurveTo(x + w * 0.35, y + 4 + d * 5, x + w, y); g.stroke();
                }
                for (const p of plates) {
                    p.x += p.v * (5 + p.d * 20) * dt; if (p.x > W * 1.2) p.x = -W * 0.12;
                    const w = (46 + p.d * unit * 0.24) * p.s, h = w * 70 / 220 * (0.45 + p.d * 0.55), y = ly + 8 + p.d * (H - lakeY - 14) + Math.sin(t * 0.9 + p.ph) * (1 + p.d * 2);
                    g.drawImage(plateArt[p.art], p.x - w / 2 - px * (10 + p.d * 18), y - h / 2, w, h);
                }
                // bubbles swelling and bursting
                if (!preview && bubbles.length < 7 && Math.random() < dt * 1.6) bubbles.push({ x: Math.random() * W, d: Math.random(), age: 0, life: 0.9 + Math.random() });
                bubbles = bubbles.filter(b => {
                    b.age += dt; const k = b.age / b.life, y = ly + 10 + b.d * (H - lakeY - 12), r = (2 + k * 9) * (0.5 + b.d), x = b.x - px * 20;
                    if (k >= 1) { for (let i = 0; i < 5; i++) spark(b.x, y - r, 60 + Math.random() * 110, (Math.random() - 0.5) * 130); return false; }
                    Worlds.glow(g, x, y - r * 0.5, r * 2.4, "#ffd23e", 0.5);
                    g.fillStyle = C.lava[1]; g.beginPath(); g.ellipse(x, y, r, r * 0.9, 0, Math.PI, TAU); g.fill();
                    g.strokeStyle = C.lava[0]; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.65, Math.PI * 1.15, Math.PI * 1.55); g.stroke();
                    return true;
                });
                // rocks shaken loose from the roof, splashing in
                if (t > nextRock) { nextRock = t + 4 + Math.random() * 6; rocks.push({ x: W * (Math.random() < 0.5 ? 0.12 + Math.random() * 0.2 : 0.68 + Math.random() * 0.2), y: -20, v: 40, r: 6 + Math.random() * 10, a: 0, to: ly + 14 + Math.random() * (H - lakeY) * 0.3 }); }
                rocks = rocks.filter(o => {
                    o.v += 560 * dt; o.y += o.v * dt; o.a += dt * 4;
                    if (o.y >= o.to) { for (let i = 0; i < 18; i++) spark(o.x, o.to, 70 + Math.random() * 220, (Math.random() - 0.5) * 220); return false; }
                    g.save(); g.translate(o.x - px * 20, o.y); g.rotate(o.a); g.fillStyle = C.mid[0]; g.beginPath();
                    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = o.r * (k % 2 ? 0.7 : 1.1); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
                    g.closePath(); g.fill(); g.strokeStyle = `rgba(${C.rim},.7)`; g.lineWidth = 1.5; g.stroke(); g.restore();
                    return true;
                });
                // now and then the lake throws up a column of fire
                if (!geyser && t > nextGeyser) geyser = { x: W * (Math.random() < 0.5 ? 0.27 + Math.random() * 0.08 : 0.64 + Math.random() * 0.08), at: t };
                if (geyser) {
                    const k = (t - geyser.at) / 2.4;
                    if (k >= 1) { geyser = null; nextGeyser = t + 9 + Math.random() * 8; }
                    else {
                        const h = H * 0.3 * Math.sin(Math.PI * Math.min(1, k * 1.15)), w = unit * 0.022, y = ly + H * 0.045;
                        if (h > 2) { drawGeyser(g, t, geyser.x - px * 18, y, h, w); if (Math.random() < 0.8) spark(geyser.x + (Math.random() - 0.5) * w, y - h, 40 + Math.random() * 170, (Math.random() - 0.5) * 190); }
                    }
                }
                // the foreground, its crystals breathing light
                const fx = -px * 24, fy = -py * 11;
                for (const [cx, cy, r, ph] of [[0.075, 0.9, 0.22, 0], [0.925, 0.87, 0.27, 2], [0.74, 0.985, 0.13, 4], [0.27, 1, 0.11, 1]]) Worlds.glow(g, W * cx + fx, H * cy - unit * r * 0.35 + fy, unit * r, C.crystal[1], (night ? 0.55 : 0.4) * (0.7 + 0.3 * Math.sin(t * 0.9 + ph)));
                g.drawImage(front, -W * 0.05 + fx, fy);
                for (const [cx, cy, ph] of [[0.06, 0.78, 0.3], [0.945, 0.69, 2.1], [0.9, 0.76, 4.4], [0.745, 0.91, 1.2]]) { const k = Math.sin(t * 1.1 + ph * 2); if (k > 0.75) Worlds.glint(g, W * cx + fx, H * cy + fy, unit * 0.025, (k - 0.75) * 4, "#f2e6ff"); }
                // embers rising (and sparks thrown from the lake), ash drifting down
                for (const e of embers) {
                    e.y -= e.v * dt; if (e.vx) e.x += e.vx * dt;
                    if (e.splash) e.v -= 270 * dt;
                    else if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; }
                    const x = e.x + Math.sin(t * 2 + e.ph) * 6 - px * 20;
                    Worlds.glow(g, x, e.y, e.s * 4, "#ff8a1f", 0.6); g.fillStyle = "#fff0c0"; g.fillRect(x - e.s / 2, e.y - e.s / 2, e.s, e.s);
                }
                embers = embers.filter(e => !e.splash || (e.v > -120 && e.y < H));
                if (embers.length > 150) embers.splice(embers.findIndex(e => e.splash), embers.length - 150);
                g.fillStyle = `rgba(${C.ash},.5)`;
                for (const a of ash) {
                    a.y += a.v * dt; if (a.y > H + 5) { a.y = -5; a.x = Math.random() * W; }
                    g.fillRect(a.x + Math.sin(t * 0.7 + a.ph) * 14 - px * 16, a.y, a.s, a.s);
                }
                g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(${C.rim},${(C.haze * pulse).toFixed(3)})`; g.fillRect(0, ly - H * 0.12, W, H * 0.16); g.restore();    // the heat
            }
        };
    };
})();
