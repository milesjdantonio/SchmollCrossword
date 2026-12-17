// Neon Overdrive's background (overdrive.js uses it): the reactor chamber inside Glitch's machine, running far past
// its limit.
//   An eight-sided shaft of armoured plate runs back to the core: a ball of white-hot current inside three tumbling
//   containment rings, throwing arcs at them. Heavy conduits run in from the walls with charges racing down them to
//   the core; server towers stand at both sides, their lamps chattering; two great coolant fans spin over a grated
//   deck edged in hazard stripes; gauges lie in the red, warning beacons sweep, sparks rise and vents let off steam.
//   Night: black violet steel lit crimson. Day: the same chamber overheated to white, in cream plate and rose steel.
//   OverdriveScene(W, H, opts)
export function OverdriveScene(W, H, opts) {
    const day = opts.theme === "light", preview = !!opts.preview, TAU = Math.PI * 2;
    const P = day
        ? { air: ["#fffaf0", "#ffdccb", "#d9929f"], plate: [[255, 235, 224], [196, 134, 152]], seam: "rgba(120,30,60,.28)", rim: ["214,20,70", "20,120,150"], bolt: "#a85a6e",
            pipe: ["#7a2c48", "#c96a80", "#ffd8d0"], collar: "#e0a400", blade: "#7a2c48", rack: ["#e8b4b8", "#b8707e"], slot: "#8a4256", deck: ["#d99aa0", "#8f4c60"], grate: "rgba(90,16,44,.4)",
            hazard: ["#f2b400", "#4a1424"], sign: "#fff6ea", signInk: "#c0103c", core: ["#ffffff", "#fff3a0", "#ff6a3a", "rgba(255,60,90,0)"], ring: ["#6a1c38", "#ff3a62"],
            arcs: ["#d6003c", "#0a8fb0"], lamp: ["#d6003c", "#e0a400", "#0a8fb0"], spark: ["#d6003c", "#e89400", "#0a8fb0"], steam: "255,255,255", beam: "255,60,90" }
        : { air: ["#4a0a22", "#18051c", "#04020a"], plate: [[52, 16, 44], [9, 6, 20]], seam: "rgba(0,0,0,.55)", rim: ["255,42,77", "35,240,255"], bolt: "#6a3a68",
            pipe: ["#0c0612", "#40183c", "#a83a6a"], collar: "#f6c832", blade: "#40183c", rack: ["#1c0c24", "#08040e"], slot: "#2e1438", deck: ["#2a0e26", "#070309"], grate: "rgba(255,42,77,.2)",
            hazard: ["#e8b820", "#14040a"], sign: "#14040c", signInk: "#f6ff3a", core: ["#ffffff", "#f6ff3a", "#ff2a4d", "rgba(180,10,60,0)"], ring: ["#200a1c", "#ff5a7a"],
            arcs: ["#f6ff3a", "#23f0ff"], lamp: ["#ff2a4d", "#f6ff3a", "#23f0ff"], spark: ["#ff2a4d", "#f6ff3a", "#23f0ff", "#ffffff"], steam: "190,170,220", beam: "255,42,77" };
    let w = W, h = H, back = null, cx: number, cy: number, R: number, conduits: number[][][], lamps, fans: number[][], gauges: number[][], sparks, puffs, strikes = [], next = 1.4, vent = 0.6;

    const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
    const bez = (c: number[][], u: number) => { const v = 1 - u; return [0, 1].map(i => v * v * v * c[0][i] + 3 * v * v * u * c[1][i] + 3 * v * u * u * c[2][i] + u * u * u * c[3][i]); };
    const octagon = (g: CanvasRenderingContext2D, r: number, squash = 0.9) => {
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = TAU / 16 + i * TAU / 8; g[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r * squash); }
        g.closePath();
    };
    // a jagged bolt from a to b, the same one for the same seed
    function arc(g: CanvasRenderingContext2D, [x0, y0], [x1, y1], seed: number, jag: number, wide: number, color) {
        const Q = U.rng(seed), n = 8, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
        const pts = [[x0, y0]];
        for (let i = 1; i < n; i++) { const k = i / n, o = (Q() - 0.5) * 2 * jag * Math.sin(k * Math.PI); pts.push([x0 + dx * k - dy / len * o, y0 + dy * k + dx / len * o]); }
        pts.push([x1, y1]);
        const base = g.globalAlpha;
        for (const [lw, c, a] of [[wide * 3.6, color, 0.24], [wide * 1.6, color, 0.85], [wide * 0.6, "#ffffff", 1]]) {
            g.globalAlpha = base * a; g.strokeStyle = c; g.lineWidth = lw;
            g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.stroke();
        }
        g.globalAlpha = base;
    }

    // ---- the chamber that holds still: painted once ----
    function paint() {
        const c = Worlds.canvas(w, h), g = c.getContext("2d"), Q = U.rng(1999), u = Math.min(w, h);
        cx = w / 2; cy = h * 0.43; R = u * (preview ? 0.17 : 0.13);
        const far = Math.hypot(w, h) * 0.62;
        const air = g.createRadialGradient(cx, cy, 0, cx, cy, far);
        air.addColorStop(0, P.air[0]); air.addColorStop(0.45, P.air[1]); air.addColorStop(1, P.air[2]);
        g.fillStyle = air; g.fillRect(0, 0, w, h);
        // the shaft: ring after ring of plate, the far ones small and lit by the core
        const rings = []; for (let r = R * 1.75; r < far * 1.5; r *= 1.36) rings.push(r);
        for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i], k = i / (rings.length - 1);
            octagon(g, r);
            g.fillStyle = mix(P.plate[0], P.plate[1], Math.min(1, k * 1.15 + (i % 2) * 0.12));
            g.fill();
            g.lineWidth = Math.max(2, r * 0.016); g.strokeStyle = P.seam; g.stroke();
            octagon(g, r * 0.975);
            g.lineWidth = Math.max(1, r * 0.004); g.strokeStyle = `rgba(${P.rim[i % 2]},${0.55 - k * 0.35})`; g.stroke();
            for (let j = 0; j < 8; j++) {
                const a = TAU / 16 + j * TAU / 8, b = a + TAU / 8, inner = rings[i - 1] || R * 1.2;
                // the seam running back at each corner, and bolts along each plate
                g.strokeStyle = P.seam; g.lineWidth = Math.max(1, r * 0.007);
                g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9); g.lineTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner * 0.9); g.stroke();
                const mid = (r + inner) / 2;
                for (const q of [0.12, 0.88]) {
                    const x = cx + (Math.cos(a) * (1 - q) + Math.cos(b) * q) * mid, y = cy + (Math.sin(a) * (1 - q) + Math.sin(b) * q) * mid * 0.9;
                    g.fillStyle = P.bolt; g.beginPath(); g.arc(x, y, Math.max(1, r * 0.007), 0, TAU); g.fill();
                }
                // a lit slit or a vent on some plates
                if (Q() < 0.3) {
                    const x = cx + (Math.cos(a) + Math.cos(b)) / 2 * mid, y = cy + (Math.sin(a) + Math.sin(b)) / 2 * mid * 0.9, len = (r - inner) * 1.1, turn = a + TAU / 16 + Math.PI / 2;
                    g.save(); g.translate(x, y); g.rotate(turn);
                    if (Q() < 0.5) { g.fillStyle = `rgba(${P.rim[Q() < 0.65 ? 0 : 1]},.5)`; g.fillRect(-len / 2, -1.5, len, 3); g.fillStyle = `rgba(${P.rim[0]},.12)`; g.fillRect(-len / 2, -7, len, 14); }
                    else { g.fillStyle = P.seam; for (let s = -2; s <= 2; s++) g.fillRect(-len / 2, s * r * 0.013, len, Math.max(1, r * 0.006)); }
                    g.restore();
                }
            }
        }
        // the mouth of the core's housing
        octagon(g, R * 1.75); g.lineWidth = R * 0.14; g.strokeStyle = P.pipe[1]; g.stroke();
        octagon(g, R * 1.75); g.lineWidth = R * 0.03; g.strokeStyle = P.collar; g.setLineDash([R * 0.22, R * 0.2]); g.stroke(); g.setLineDash([]);
        const halo = g.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 4.2);
        halo.addColorStop(0, `rgba(${P.beam},.5)`); halo.addColorStop(1, `rgba(${P.beam},0)`);
        g.fillStyle = halo; g.fillRect(cx - R * 4.2, cy - R * 4.2, R * 8.4, R * 8.4);
        // the conduits, from the walls in to the housing
        conduits = [
            [[-40, h * 0.04], [w * 0.2, h * 0.02], [w * 0.28, h * 0.3], [cx - R * 1.6, cy - R * 0.75]],
            [[-40, h * 0.52], [w * 0.16, h * 0.62], [w * 0.28, h * 0.4], [cx - R * 1.75, cy + R * 0.1]],
            [[w * 0.14, h + 40], [w * 0.2, h * 0.72], [w * 0.36, h * 0.74], [cx - R * 1.05, cy + R * 1.3]],
            [[w + 40, h * 0.04], [w * 0.8, h * 0.02], [w * 0.72, h * 0.3], [cx + R * 1.6, cy - R * 0.75]],
            [[w + 40, h * 0.52], [w * 0.84, h * 0.62], [w * 0.72, h * 0.4], [cx + R * 1.75, cy + R * 0.1]],
            [[w * 0.86, h + 40], [w * 0.8, h * 0.72], [w * 0.64, h * 0.74], [cx + R * 1.05, cy + R * 1.3]],
            [[w * 0.36, -40], [w * 0.4, h * 0.1], [cx - R * 0.5, h * 0.1], [cx - R * 0.5, cy - R * 1.55]],
            [[w * 0.64, -40], [w * 0.6, h * 0.1], [cx + R * 0.5, h * 0.1], [cx + R * 0.5, cy - R * 1.55]]
        ];
        conduits.forEach((p, i) => {
            const fat = u * (i > 5 ? 0.018 : i % 3 === 0 ? 0.026 : 0.034);
            const path = (dx = 0, dy = 0) => { g.beginPath(); g.moveTo(p[0][0] + dx, p[0][1] + dy); g.bezierCurveTo(p[1][0] + dx, p[1][1] + dy, p[2][0] + dx, p[2][1] + dy, p[3][0] + dx, p[3][1] + dy); };
            g.lineCap = "round";
            path(0, fat * 0.6); g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = fat * 1.25; g.stroke();
            path(); g.strokeStyle = P.pipe[0]; g.lineWidth = fat; g.stroke();
            path(-fat * 0.06, -fat * 0.08); g.strokeStyle = P.pipe[1]; g.lineWidth = fat * 0.62; g.stroke();
            path(-fat * 0.12, -fat * 0.2); g.strokeStyle = P.pipe[2]; g.lineWidth = fat * 0.12; g.stroke();
            for (const q of [0.22, 0.48, 0.74, 0.985]) {
                const [x, y] = bez(p, q), [x2, y2] = bez(p, q - 0.015), a = Math.atan2(y - y2, x - x2);
                g.save(); g.translate(x, y); g.rotate(a);
                g.fillStyle = P.pipe[0]; g.fillRect(-fat * 0.3, -fat * 0.72, fat * 0.6, fat * 1.44);
                g.fillStyle = P.collar; g.fillRect(-fat * 0.12, -fat * 0.72, fat * 0.24, fat * 1.44);
                g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(-fat * 0.3, fat * 0.2, fat * 0.6, fat * 0.52);
                g.restore();
            }
        });
        // the server towers at both sides
        lamps = [];
        for (const side of [-1, 1]) {
            for (const [off, wide, top, shade] of [[0.092, 0.05, 0.3, 1], [0, 0.082, 0.17, 0]]) {
                const rw = w * wide * (preview ? 1.3 : 1), x = side < 0 ? w * off : w - w * off - rw, y = h * top;
                const body = g.createLinearGradient(x, 0, x + rw, 0);
                body.addColorStop(side < 0 ? 0 : 1, P.rack[1]); body.addColorStop(side < 0 ? 1 : 0, P.rack[0]);
                g.fillStyle = body;
                g.beginPath(); g.moveTo(x, y + (side < 0 ? 0 : rw * 0.3)); g.lineTo(x + rw, y + (side < 0 ? rw * 0.3 : 0)); g.lineTo(x + rw, h); g.lineTo(x, h); g.closePath(); g.fill();
                g.strokeStyle = `rgba(${P.rim[shade]},.55)`; g.lineWidth = 2; g.stroke();
                const step = Math.max(8, h * (shade ? 0.026 : 0.034));
                for (let sy = y + rw * 0.45; sy < h * 0.84; sy += step) {
                    g.fillStyle = P.slot; g.fillRect(x + rw * 0.1, sy, rw * 0.8, step * 0.64);
                    g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(x + rw * 0.1, sy, rw * 0.8, 1.5);
                    if (Q() < 0.3) { g.fillStyle = "rgba(0,0,0,.35)"; for (let v = 0; v < 6; v++) g.fillRect(x + rw * (0.44 + v * 0.07), sy + step * 0.14, rw * 0.03, step * 0.36); }
                    for (let n = 0; n < 3; n++) if (Q() < 0.75) lamps.push({ x: x + rw * (0.17 + n * 0.09), y: sy + step * 0.24, s: Math.max(2, step * 0.16), c: P.lamp[Math.floor(Q() * 3)], k: Q() * 97 });
                }
            }
        }
        // the deck, with its hazard edge
        const dy = h * 0.84;
        const deck = g.createLinearGradient(0, dy, 0, h);
        deck.addColorStop(0, P.deck[0]); deck.addColorStop(1, P.deck[1]);
        g.fillStyle = deck; g.fillRect(0, dy, w, h - dy);
        g.strokeStyle = P.grate; g.lineWidth = 2;
        for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * w * 0.05, dy); g.lineTo(cx + i * w * 0.12, h); g.stroke(); }
        for (let q = 0.18; q < 1; q += q * 0.42) { g.beginPath(); g.moveTo(0, dy + (h - dy) * q); g.lineTo(w, dy + (h - dy) * q); g.stroke(); }
        const shine = g.createRadialGradient(cx, dy + 8, 0, cx, dy + 8, w * 0.3);
        shine.addColorStop(0, `rgba(${P.beam},.42)`); shine.addColorStop(1, `rgba(${P.beam},0)`);
        g.save(); g.translate(0, dy); g.scale(1, 0.4); g.translate(0, -dy); g.fillStyle = shine; g.fillRect(0, dy - w * 0.3, w, w * 0.6); g.restore();
        const hz = Math.max(7, h * 0.022);
        g.save(); g.beginPath(); g.rect(0, dy - hz / 2, w, hz); g.clip();
        g.fillStyle = P.hazard[0]; g.fillRect(0, dy - hz / 2, w, hz);
        g.fillStyle = P.hazard[1];
        for (let x = -hz; x < w + hz; x += hz * 2.2) { g.beginPath(); g.moveTo(x, dy - hz / 2); g.lineTo(x + hz * 1.1, dy - hz / 2); g.lineTo(x + hz * 0.1, dy + hz / 2); g.lineTo(x - hz, dy + hz / 2); g.closePath(); g.fill(); }
        g.restore();
        // the fans' housings, the gauges, the warning plates
        fans = [[w * 0.215, h * 0.9, u * 0.12], [w * 0.785, h * 0.9, u * 0.12]];
        for (const [x, y, r] of fans) {
            g.fillStyle = P.rack[1]; g.beginPath(); g.arc(x, y, r * 1.2, 0, TAU); g.fill();
            g.strokeStyle = P.pipe[1]; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x, y, r * 1.12, 0, TAU); g.stroke();
            g.strokeStyle = `rgba(${P.rim[0]},.6)`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * 1.02, 0, TAU); g.stroke();
            for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = P.collar; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12, r * 0.04, 0, TAU); g.fill(); }
        }
        gauges = [[w * 0.235, h * 0.17, u * 0.045, 0], [w * 0.765, h * 0.17, u * 0.045, 2.4]];
        for (const [x, y, r] of gauges) {
            g.fillStyle = P.pipe[0]; g.beginPath(); g.arc(x, y, r * 1.18, 0, TAU); g.fill();
            g.fillStyle = P.sign; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
            g.strokeStyle = "#ff2a4d"; g.lineWidth = r * 0.2; g.beginPath(); g.arc(x, y, r * 0.76, -Math.PI * 0.28, Math.PI * 0.16); g.stroke();
            g.strokeStyle = P.signInk; g.lineWidth = 1.5;
            for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.84 + i * 0.132); g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64); g.lineTo(x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88); g.stroke(); }
        }
        const plate = (x: number, y: number, tilt: number, big: string, small: string) => {
            const s = u * (preview ? 0.05 : 0.026);
            g.save(); g.translate(x, y); g.rotate(tilt);
            g.fillStyle = P.sign; g.fillRect(-s * 3.1, -s * 1.35, s * 6.2, s * 2.7);
            g.strokeStyle = P.collar; g.lineWidth = s * 0.18; g.strokeRect(-s * 3.1, -s * 1.35, s * 6.2, s * 2.7);
            g.fillStyle = P.signInk; g.textAlign = "center"; g.textBaseline = "middle";
            g.font = `900 ${s * 1.05}px "Courier New", monospace`; g.fillText(big, 0, -s * 0.38);
            g.font = `700 ${s * 0.62}px "Courier New", monospace`; g.fillText(small, 0, s * 0.68);
            g.restore();
        };
        if (!preview) { plate(w * 0.31, h * 0.795, -0.03, "DANGER", "LIVE CORE"); plate(w * 0.69, h * 0.795, 0.03, "999%", "CORE LOAD"); }
        sparks = Array.from({ length: preview ? 14 : 38 }, () => ({ x: Q() * w, y: Q() * h, v: 18 + Q() * 62, s: 1.5 + Q() * 3.5, c: P.spark[Math.floor(Q() * P.spark.length)], k: Q() * TAU }));
        puffs = [];
        return c;
    }

    // ---- what moves ----
    return {
        resize(nw, nh) { w = nw; h = nh; back = null; strikes = []; },
        draw(g, t: number, dt: number, input) {
            if (!back) back = paint();
            const still = U.motion() === "still", T = still ? 0 : t, u = Math.min(w, h);
            g.drawImage(back, 0, 0, w, h);
            g.save();
            g.lineCap = "round"; g.lineJoin = "round";
            // the lamps on the towers
            const beat = Math.floor(T * 5);
            for (const l of lamps) {
                const v = Math.sin((beat + l.k) * 12.9898 + l.k * 78.233) * 43758.5453;
                if (v - Math.floor(v) < 0.42) continue;
                g.fillStyle = l.c; g.fillRect(l.x, l.y, l.s * 1.5, l.s);
            }
            // the beacons' light sweeping down from the roof
            if (!still && !preview) {
                for (const side of [-1, 1]) {
                    const x = cx + side * w * 0.2, a = Math.PI / 2 + Math.sin(t * 0.9 + side) * 0.75;
                    g.fillStyle = `rgba(${P.beam},.08)`;
                    g.beginPath(); g.moveTo(x, -10); g.lineTo(x + Math.cos(a - 0.09) * h, Math.sin(a - 0.09) * h); g.lineTo(x + Math.cos(a + 0.09) * h, Math.sin(a + 0.09) * h); g.closePath(); g.fill();
                    Worlds.glow(g, x, 4, u * 0.07, P.lamp[0], 0.7);
                }
            }
            // charges racing down the conduits to the core
            conduits.forEach((p, i: number) => {
                for (let n = 0; n < 2; n++) {
                    const q = still ? 0.35 + n * 0.3 : (t * (0.22 + (i % 3) * 0.06) + i * 0.137 + n * 0.5) % 1;
                    const [x, y] = bez(p, q), [x2, y2] = bez(p, Math.max(0, q - 0.045)), c = P.arcs[(i + n) % 2];
                    g.strokeStyle = c; g.lineWidth = u * 0.007; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
                    Worlds.glow(g, x, y, u * 0.028, c, day ? 0.55 : 0.75);
                }
            });
            // the containment rings, tumbling: the far half of each first, then the core, then the near half
            const rings = [0, 1, 2].map(i => ({ rx: R * (1.2 + i * 0.17), ry: R * (1.2 + i * 0.17) * (0.12 + 0.72 * Math.abs(Math.cos(T * (0.5 + i * 0.23) + i * 2.1))), tilt: i * TAU / 6 + T * (0.18 - i * 0.14) }));
            const half = (o, from: number) => {
                for (const [lw, c] of [[R * 0.13, P.ring[0]], [R * 0.035, P.ring[1]]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(cx, cy, o.rx, o.ry, o.tilt, from, from + Math.PI); g.stroke(); }
            };
            rings.forEach(o => half(o, Math.PI));
            const beatR = R * (0.78 + (still ? 0 : Math.sin(t * 5.3) * 0.025 + Math.sin(t * 13.7) * 0.015));
            Worlds.glow(g, cx, cy, R * 2.6, P.lamp[0], day ? 0.4 : 0.6);
            const core = g.createRadialGradient(cx - beatR * 0.12, cy - beatR * 0.14, 0, cx, cy, beatR * 1.25);
            core.addColorStop(0, P.core[0]); core.addColorStop(0.34, P.core[1]); core.addColorStop(0.72, P.core[2]); core.addColorStop(1, P.core[3]);
            g.fillStyle = core; g.beginPath(); g.arc(cx, cy, beatR * 1.25, 0, TAU); g.fill();
            // current crawling over the ball
            const step = Math.floor(T * 11);
            for (let i = 0; i < 4; i++) {
                const a = i * TAU / 4 + step * 0.71, b = a + 1.5 + (i % 2) * 0.9;
                arc(g, [cx + Math.cos(a) * beatR * 0.95, cy + Math.sin(a) * beatR * 0.95], [cx + Math.cos(b) * beatR * 0.7, cy + Math.sin(b) * beatR * 0.7], step * 13 + i, beatR * 0.3, preview ? 0.7 : 1.3, "#ffffff");
            }
            rings.forEach((o, i) => {
                half(o, 0);
                // a knot on each ring, and the arc the core throws at it
                const a = T * (1.4 + i * 0.5) + i * 2.4, ex = Math.cos(a) * o.rx, ey = Math.sin(a) * o.ry;
                const x = cx + ex * Math.cos(o.tilt) - ey * Math.sin(o.tilt), y = cy + ex * Math.sin(o.tilt) + ey * Math.cos(o.tilt);
                if ((step + i * 3) % 7 < 3 && !still) arc(g, [cx, cy], [x, y], step * 5 + i, R * 0.22, preview ? 0.8 : 1.7, P.arcs[i % 2]);
                Worlds.glow(g, x, y, R * 0.3, P.arcs[i % 2], 0.85);
                g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, R * 0.05, 0, TAU); g.fill();
            });
            // now and then the core lashes out at the walls
            next -= dt;
            if (next <= 0 && !still) {
                next = preview ? 2.6 : U.rand(2.2, 5.5);
                const p = U.pick(conduits), to = bez(p, U.rand(0.1, 0.5));
                strikes.push({ t: 0, to, seed: Math.floor(Math.random() * 1e6) });
            }
            strikes = strikes.filter(s => (s.t += dt) < 0.4);
            for (const s of strikes) {
                g.globalAlpha = s.t < 0.1 || (s.t > 0.15 && s.t < 0.21) ? 0.95 : Math.max(0, 1 - (s.t - 0.21) / 0.19) * 0.45;
                arc(g, [cx, cy], s.to, s.seed + Math.floor(s.t * 20), u * 0.06, preview ? 1 : 2.4, P.arcs[s.seed % 2]);
                Worlds.glow(g, s.to[0], s.to[1], u * 0.09, P.arcs[s.seed % 2], g.globalAlpha * 0.7);
                g.globalAlpha = 1;
            }
            // the fans
            fans.forEach(([x, y, r], i) => {
                const spin = T * (i ? -7.4 : 7.4);
                for (let b = 0; b < 5; b++) {
                    const a = spin + b * TAU / 5;
                    g.fillStyle = P.blade; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - 0.1) * r * 1.05, y + Math.sin(a - 0.1) * r * 1.05, x + Math.cos(a + 0.42) * r * 0.96, y + Math.sin(a + 0.42) * r * 0.96);
                    g.quadraticCurveTo(x + Math.cos(a + 0.7) * r * 0.55, y + Math.sin(a + 0.7) * r * 0.55, x, y); g.fill();
                }
                g.fillStyle = P.collar; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill();
                g.fillStyle = P.pipe[0]; g.beginPath(); g.arc(x, y, r * 0.08, 0, TAU); g.fill();
            });
            // the gauges' needles, trembling in the red
            for (const [x, y, r, k] of gauges) {
                const a = -0.12 + (still ? 0 : Math.sin(t * 17 + k) * 0.05 + Math.sin(t * 2.3 + k) * 0.16);
                g.strokeStyle = P.signInk; g.lineWidth = Math.max(1.5, r * 0.09); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); g.stroke();
                g.fillStyle = P.pipe[0]; g.beginPath(); g.arc(x, y, r * 0.13, 0, TAU); g.fill();
            }
            // steam off the deck
            vent -= dt;
            if (vent <= 0 && !still && !preview) { vent = U.rand(0.35, 1.1); const x = U.pick([0.31, 0.69, 0.13, 0.87]) * w; puffs.push({ x, y: h * 0.845, t: 0, d: U.rand(-20, 20) }); }
            puffs = puffs.filter(q => (q.t += dt) < 2.4);
            for (const q of puffs) {
                const k = q.t / 2.4, r = u * (0.015 + k * 0.07), x = q.x + q.d * k, y = q.y - k * h * 0.2;
                const gr = g.createRadialGradient(x, y, 0, x, y, r);
                gr.addColorStop(0, `rgba(${P.steam},${0.3 * (1 - k)})`); gr.addColorStop(1, `rgba(${P.steam},0)`);
                g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
            }
            // sparks rising
            for (const p of sparks) {
                if (!still) { p.y -= p.v * dt; if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; } }
                const x = p.x + Math.sin(T * 1.7 + p.k) * 14;
                g.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(T * 3 + p.k));
                g.fillStyle = p.c; g.fillRect(x, p.y, p.s, p.s * 1.6);
            }
            g.restore();
            g.globalAlpha = 1;
        }
    };
}
