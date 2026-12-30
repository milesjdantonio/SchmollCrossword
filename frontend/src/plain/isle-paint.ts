// The world islands, painted with the Atlas's brushes: each island's ground (a country of its own, with its road's
// verges and the shadows of what stands on it), the landmarks that stand upright on it, and the rock hanging under it.
// It paints in a worker, or in the page where a worker can't draw.
//   IslePaint.layout(seed, road)   where the landmarks and the small scenery stand, in % of the island's top
//   IslePaint.paint(job)           { top, under, marks: [picture] }   job: { world, seed, ground, hill, path, road, marks, props }
//   in a worker: postMessage({ id, ...job }) -> { id, top, under, marks } (ImageBitmaps)
declare function importScripts(...urls: string[]): void;      // (a worker's)
(() => {
    const worker = typeof window === "undefined";
    if (worker && !(self as any).AtlasKit) importScripts("atlas-paint.js");
    const TAU = Math.PI * 2, INK = "#3e2e1e", INK_SOFT = "rgba(62,46,30,.5)";
    const W = 1200, H = 1000;                       // the ground's picture; x and y in % of the island become W and H
    const SHARP = 1.5;                              // pixels painted per unit of it, so the road stays crisp when stretched
    const kit = () => ((worker ? self : window) as any).AtlasKit;

    // ---------------------------------------------------------------------------------------------------------
    // where things stand. road: points along the road, [x, y] in %; its last point is the boss's place
    // ---------------------------------------------------------------------------------------------------------
    function layout(seed, road) {
        const { rng } = kit();
        const R = rng(seed * 977 + 13), boss = road[road.length - 1];
        const clear = (x, y, d) => road.every(p => Math.hypot((p[0] - x) * 1.2, p[1] - y) > d) && Math.hypot((boss[0] - x) * 1.2, boss[1] - y) > d + 12;
        const inside = (x, y, r) => Math.hypot(x - 50, y - 50) < r;
        // the landmarks: the roomiest places toward the sides and back, where they hide nothing
        const spots = [[20, 22], [80, 22], [17, 36], [83, 36], [18, 70], [83, 70], [33, 16], [67, 16], [50, 93], [87, 62], [13, 62]] as [number, number][];
        const room = ([x, y]) => Math.min(...road.map(p => {
            const dx = Math.abs(p[0] - x), up = y - p[1];                 // (what's behind a tall thing is hidden by it)
            return up > 0 && up < 30 && dx < 14 ? dx : Math.hypot(dx * 1.2, up);
        }), Math.hypot((boss[0] - x) * 1.2, boss[1] - y) - 14);
        const marks = [];
        for (const s of spots.map(s => ({ s, v: room(s) + R() * 4 })).sort((a, b) => b.v - a.v)) {
            if (marks.length >= 4 || s.v < 13) break;
            const [x, y] = s.s;
            if (marks.every(m => Math.hypot(m.x - x, m.y - y) > 28)) marks.push({ x, y, kind: marks.length, k: marks.length === 0 ? 1 : marks.length === 3 ? 0.55 : 0.68 + R() * 0.1 });
        }
        const props = [];
        for (let t = 0; props.length < 28 && t < 1400; t++) {
            const x = r2(R() * 100), y = r2(R() * 100);
            if (!inside(x, y, 49) || !clear(x, y, 11)) continue;
            if (marks.some(m => Math.hypot(m.x - x, (m.y - y) * 1.5) < 15 * m.k) || props.some(p => Math.hypot(p.x - x, p.y - y) < 8)) continue;
            const edge = Math.hypot(x - 50, y - 50) / 50;
            props.push({ x, y, k: r2(0.55 + R() * 0.55 + (edge > 0.7 ? 0.25 : 0)) });
        }
        props.sort((a, b) => a.y - b.y);
        return { marks, props };
    }
    const r2 = v => Math.round(v * 10) / 10;

    // ---------------------------------------------------------------------------------------------------------
    // drawing helpers
    // ---------------------------------------------------------------------------------------------------------
    function tools(job) {
        const K = kit(), R = K.rng(job.seed * 131 + 7), noise = K.noiseMaker(job.seed * 17 + 3);
        const road = job.road.map(([x, y]) => [x * W / 100, y * H / 100]);
        const roadGap = (x, y) => road.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - y)), 1e9);
        const onIsle = (x, y, k = 0.95) => ((x - W / 2) / (W / 2 * k)) ** 2 + ((y - H / 2) / (H / 2 * k)) ** 2 < 1;
        const taken = [...job.marks, ...job.props].map(p => [p.x * W / 100, p.y * H / 100, p.kind !== undefined ? 90 : 26]);
        // n places on the island, away from the road (gap) and from each other (apart), painted back to front
        const scatter = (n, gap, apart, fn, k = 0.96) => {
            const found = [];
            for (let t = 0; found.length < n && t < n * 30; t++) {
                const x = R() * W, y = R() * H;
                if (!onIsle(x, y, k) || roadGap(x, y) < gap || found.some(p => Math.hypot(p[0] - x, p[1] - y) < apart)) continue;
                found.push([x, y]);
            }
            found.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => fn(x, y, i));
            return found;
        };
        const free = (n, gap, k = 0.8) => {                  // the roomiest of many tries: a place for something big
            let best = null, bv = -1;
            for (let t = 0; t < n; t++) {
                const x = R() * W, y = R() * H;
                if (!onIsle(x, y, k)) continue;
                const v = Math.min(roadGap(x, y), ...taken.map(q => Math.hypot(q[0] - x, q[1] - y) - q[2] + 40));
                if (v > bv) { bv = v; best = [x, y]; }
            }
            if (!best || bv < gap) return null;
            taken.push([best[0], best[1], gap]);
            return best;
        };
        return { ...K, R, noise, road, roadGap, onIsle, scatter, free, pick: list => list[Math.floor(R() * list.length)] };
    }
    const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const oval = (g, x, y, rx, ry, fill, stroke?, w = 2, rot = 0) => {
        g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
    };
    const poly = (g, pts, fill, stroke = INK, w = 3, closed = true) => {
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath();
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); }
    };
    const line = (g, pts, c, w, dash?) => { g.setLineDash(dash || []); poly(g, pts, null, c, w, false); g.setLineDash([]); };
    const rect = (g, x, y, w, h, fill, stroke = INK, lw = 3) => poly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, stroke, lw);
    const glow = (g, x, y, r, c0, c1 = "rgba(0,0,0,0)") => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    // a lake or pool, with a bank, a darker deep and glints
    function pool(g, T, x, y, rx, ry, water, deep, bank, shine = "rgba(255,255,255,.6)") {
        const pts = T.rough(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * TAU) * rx * (0.82 + T.R() * 0.36), y + Math.sin(i / 10 * TAU) * ry * (0.82 + T.R() * 0.36)]), T.R, 0.22, 3);
        const p = T.pathOf(pts);
        g.lineJoin = "round"; g.strokeStyle = bank; g.lineWidth = 18; g.stroke(p);
        g.fillStyle = water; g.fill(p);
        g.save(); g.clip(p); glow(g, x - rx * 0.1, y + ry * 0.2, rx, deep); g.restore();
        g.strokeStyle = INK_SOFT; g.lineWidth = 3; g.stroke(p);
        g.strokeStyle = shine; g.lineWidth = 3; g.lineCap = "round";
        for (let i = 0; i < 7; i++) { const sx = x + (T.R() - 0.5) * rx * 1.2, sy = y + (T.R() - 0.5) * ry * 1.1; g.beginPath(); g.moveTo(sx - 14, sy); g.quadraticCurveTo(sx, sy - 7, sx + 14, sy); g.stroke(); }
    }
    // a river across the island, passing under the road (the road is laid over it)
    function river(g, T, y0, water, bank, w = 30) {
        const pts = Array.from({ length: 9 }, (_, i) => [i / 8 * (W + 100) - 50, y0 + Math.sin(i * 1.5 + T.R() * 2) * 55 + (T.R() - 0.5) * 40]);
        const p = T.pathOf(pts, false);
        g.lineCap = "round"; g.strokeStyle = INK_SOFT; g.lineWidth = w + 16; g.stroke(p);
        g.strokeStyle = bank; g.lineWidth = w + 11; g.stroke(p);
        g.strokeStyle = water; g.lineWidth = w; g.stroke(p);
        g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = w * 0.18; g.setLineDash([40, 60]); g.stroke(p); g.setLineDash([]);
    }
    const cracks = (g, T, n, c, w, len = 90) => {
        g.lineCap = "round";
        T.scatter(n, 40, 60, (x, y) => {
            let a = T.R() * TAU, px = x, py = y;
            g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
            for (let k = 0; k < 5; k++) { a += (T.R() - 0.5) * 1.4; px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; g.lineTo(px, py); if (T.R() < 0.35) { g.lineTo(px + Math.cos(a + 1.1) * len / 5, py + Math.sin(a + 1.1) * len / 5); g.moveTo(px, py); } }
            g.stroke();
        });
    };
    const flowers = (g, T, n, colors, s = 5) => T.scatter(n, 34, 15, (x, y) => {
        const c = T.pick(colors);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; dot(g, x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.72, c); }
        dot(g, x, y, s * 0.6, "#ffcf3f");
    });
    const tufts = (g, T, n, c) => T.scatter(n, 30, 20, (x, y) => { g.strokeStyle = c; g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); for (const dx of [-6, 0, 6]) { g.moveTo(x + dx * 0.5, y); g.quadraticCurveTo(x + dx, y - 8, x + dx * 1.7, y - 13 - T.R() * 5); } g.stroke(); });
    const stones = (g, T, n, c, big = 11) => T.scatter(n, 32, 24, (x, y) => { const r = 4 + T.R() * big; oval(g, x + 3, y + 3, r, r * 0.7, "rgba(20,10,20,.22)"); oval(g, x, y, r, r * 0.72, c, INK_SOFT, 2); oval(g, x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.22, "rgba(255,255,255,.45)"); });
    const specks = (g, T, n, colors, a = 4, b = 3) => T.scatter(n, 26, 9, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); oval(g, 0, 0, a * (0.6 + T.R() * 0.7), b * (0.6 + T.R() * 0.6), T.pick(colors)); g.restore(); });
    const stars = (g, x, y, r, c, n = 4, inner = 0.3) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } poly(g, pts, c, null); };

    // ---------------------------------------------------------------------------------------------------------
    // each world's country
    // ---------------------------------------------------------------------------------------------------------
    const LAND = {
        paper(g, T) {
            g.strokeStyle = "rgba(80,135,215,.45)"; g.lineWidth = 3;
            for (let y = 60; y < H; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
            g.strokeStyle = "rgba(225,70,85,.6)"; g.lineWidth = 4; for (const x of [190, 204]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
            for (const y of [230, 500, 770]) oval(g, 120, y, 22, 22, "rgba(90,70,50,.35)", "rgba(90,70,50,.5)", 3);
            // coffee rings, ink blots, doodles, crossword squares, shavings
            for (let i = 0; i < 3; i++) { const p = T.free(60, 50); if (p) { g.strokeStyle = "rgba(150,100,45,.35)"; g.lineWidth = 9; g.beginPath(); g.arc(p[0], p[1], 58, 0.4, TAU - 0.3); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(p[0] + 5, p[1] + 3, 66, 1, 4.4); g.stroke(); } }
            T.scatter(5, 60, 150, (x, y) => { dot(g, x, y, 13 + T.R() * 9, "#2c3f7a"); for (let k = 0; k < 9; k++) dot(g, x + (T.R() - 0.5) * 70, y + (T.R() - 0.5) * 55, 2 + T.R() * 4, "#2c3f7a"); });
            T.scatter(8, 75, 150, (x, y, i) => {
                g.save(); g.translate(x, y); g.rotate((T.R() - 0.5) * 0.7);
                if (i % 4 === 0) { g.strokeStyle = "#555a70"; g.lineWidth = 3; g.beginPath(); for (const k of [-14, 14]) { g.moveTo(k, -42); g.lineTo(k, 42); g.moveTo(-42, k); g.lineTo(42, k); } g.stroke(); g.strokeStyle = "#e2483c"; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); g.strokeStyle = "#2f6fd6"; g.beginPath(); g.moveTo(-37, -37); g.lineTo(-19, -19); g.moveTo(-19, -37); g.lineTo(-37, -19); g.moveTo(19, 19); g.lineTo(37, 37); g.moveTo(37, 19); g.lineTo(19, 37); g.stroke(); }
                else if (i % 4 === 1) { g.strokeStyle = "#2f6fd6"; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU * 3, r = 3 + k * 0.75; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
                else if (i % 4 === 2) { const L = "WORD"; for (let k = 0; k < 4; k++) { rect(g, -62 + k * 31, -16, 31, 31, k === 1 ? "#ffe28a" : "#fffdf4", "#555a70", 3); g.fillStyle = "#2c2c44"; g.font = "700 23px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(L[k], -46.5 + k * 31, 1); } }
                else { stars(g, 0, 0, 34, null); g.strokeStyle = "#e2483c"; g.lineWidth = 3; const pts = []; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * TAU * 2 / 5; pts.push([Math.cos(a) * 34, Math.sin(a) * 34]); } line(g, pts, "#e2483c", 3); }
                g.restore();
            });
            T.scatter(16, 40, 70, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); g.strokeStyle = "#c9a066"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 9, 0, 4); g.stroke(); g.strokeStyle = T.pick(["#ffd23f", "#e2483c"]); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 13, 0, 4); g.stroke(); g.restore(); });
            specks(g, T, 90, ["rgba(90,100,130,.45)", "rgba(255,143,163,.8)"], 4, 2);
        },
        garden(g, T) {
            for (let i = 0; i < 6; i++) { const p = T.free(70, 55, 0.86); if (!p) continue; g.save(); g.translate(p[0], p[1]); g.rotate((T.R() - 0.5) * 0.5); const w = 150 + T.R() * 60, h = 105 + T.R() * 35;
                rect(g, -w / 2, -h / 2, w, h, T.pick(["#c99a5e", "#b5d97a", "#d9c36a"]), "#4a7a34", 7);
                for (let y = -h / 2 + 14; y < h / 2 - 6; y += 19) { line(g, [[-w / 2 + 8, y], [w / 2 - 8, y]], "rgba(90,55,20,.4)", 5); const c = T.pick(["#ff6fa0", "#ffd23f", "#ffffff", "#ff8a3d", "#b98cff", "#3f8a34"]); for (let x = -w / 2 + 14; x < w / 2 - 8; x += 17) { dot(g, x, y - 5, 6, "#4f9a3c"); dot(g, x, y - 8, 3.6, c); } }
                g.restore(); }
            const p = T.free(100, 70); if (p) { pool(g, T, p[0], p[1], 105, 72, "#6cc3dc", "rgba(25,110,150,.7)", "#cdbb8a"); for (let k = 0; k < 6; k++) { const x = p[0] + (T.R() - 0.5) * 130, y = p[1] + (T.R() - 0.5) * 80; g.fillStyle = "#4fa64a"; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 15, 0.5, TAU); g.closePath(); g.fill(); if (k % 2) { dot(g, x + 3, y - 3, 6, "#ff9fc4"); dot(g, x + 3, y - 4, 2.5, "#fff2a8"); } } }
            tufts(g, T, 230, "rgba(50,110,40,.6)"); flowers(g, T, 150, ["#ff7aa8", "#ffffff", "#c38bff", "#ff8a3d", "#7fd4ff"], 5.5); stones(g, T, 18, "#d9d2bd", 9);
        },
        squirrel(g, T) {
            river(g, T, 640, "#6fb9c9", "#b98a50", 28);
            for (let i = 0; i < 4; i++) { const p = T.free(60, 45); if (p) { const r = 36 + T.R() * 16; oval(g, p[0] + 6, p[1] + 8, r, r * 0.85, "rgba(40,20,5,.28)"); oval(g, p[0], p[1], r, r * 0.85, "#e6bd83", "#6e4429", 8); for (let k = 1; k < 4; k++) oval(g, p[0], p[1], r * k / 4.4, r * 0.85 * k / 4.4, null, "rgba(110,68,41,.6)", 2.5); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + T.R(); line(g, [[p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r], [p[0] + Math.cos(a + 0.2) * (r + 34), p[1] + Math.sin(a + 0.2) * (r + 28)], [p[0] + Math.cos(a - 0.1) * (r + 60), p[1] + Math.sin(a - 0.1) * (r + 50)]], "#7a4a2a", 7); } } }
            T.scatter(520, 24, 10, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); const c = T.pick(["#e8792b", "#d9542a", "#f2a93b", "#a9411f", "#c9862a", "#f6c75a"]); g.fillStyle = c; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -8, 10, 0); g.quadraticCurveTo(0, 8, -10, 0); g.fill(); line(g, [[-10, 0], [9, 0]], "rgba(80,35,10,.5)", 1.2); g.restore(); });
            T.scatter(34, 34, 45, (x, y) => { oval(g, x + 3, y + 4, 8, 7, "rgba(40,20,5,.25)"); oval(g, x, y, 7, 9, "#b9773e", INK_SOFT, 1.5); g.fillStyle = "#6e4429"; g.beginPath(); g.ellipse(x, y - 4, 9, 6, 0, Math.PI, TAU); g.fill(); });
            T.scatter(14, 40, 80, (x, y) => { for (let k = 0; k < 3; k++) { const px = x + k * 13 - 13, py = y + (k % 2) * 8; line(g, [[px, py], [px, py - 8]], "#f4ead2", 5); g.fillStyle = "#d9422e"; g.beginPath(); g.ellipse(px, py - 8, 10, 8, 0, Math.PI, TAU); g.fill(); dot(g, px - 3, py - 12, 2, "#fff"); dot(g, px + 4, py - 10, 1.6, "#fff"); } });
        },
        candy(g, T) {
            river(g, T, 610, "#7a4327", "#f7e0c0", 36);
            for (let i = 0; i < 4; i++) { const p = T.free(70, 55); if (!p) continue; const r = 52 + T.R() * 22; oval(g, p[0] + 6, p[1] + 9, r, r, "rgba(120,20,70,.2)"); oval(g, p[0], p[1], r, r, "#fff", INK_SOFT, 3); const c = T.pick(["#ff4b6e", "#4fc3e8", "#8fd04a", "#b46bff"]); g.fillStyle = c; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + Math.cos(a + 0.05) * r * 0.7, p[1] + Math.sin(a + 0.05) * r * 0.7, p[0] + Math.cos(a + 0.35) * r, p[1] + Math.sin(a + 0.35) * r); g.arc(p[0], p[1], r, a + 0.35, a + 0.75); g.quadraticCurveTo(p[0] + Math.cos(a + 0.5) * r * 0.65, p[1] + Math.sin(a + 0.5) * r * 0.65, p[0], p[1]); g.fill(); } oval(g, p[0], p[1], r * 0.16, r * 0.16, "#fff", INK_SOFT, 2); oval(g, p[0] - r * 0.35, p[1] - r * 0.4, r * 0.28, r * 0.13, "rgba(255,255,255,.65)", null, 0, -0.6); }
            T.scatter(26, 45, 62, (x, y) => { const r = 12 + T.R() * 10, c = T.pick(["#ff5fa2", "#7fd4ff", "#ffd23f", "#a6e36b", "#c48bff"]); oval(g, x + 4, y + 6, r, r * 0.7, "rgba(120,20,70,.22)"); g.fillStyle = c; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r, y - r * 1.5, x + r, y - r * 1.5, x + r, y); g.ellipse(x, y, r, r * 0.38, 0, 0, Math.PI); g.fill(); g.strokeStyle = INK_SOFT; g.lineWidth = 2; g.stroke(); for (let k = 0; k < 6; k++) dot(g, x + (T.R() - 0.5) * r * 1.5, y - T.R() * r * 0.8, 1.7, "#fff"); });
            T.scatter(420, 22, 11, (x, y) => { const a = T.R() * TAU; line(g, [[x, y], [x + Math.cos(a) * 11, y + Math.sin(a) * 11]], T.pick(["#ff3f7a", "#3fb6e8", "#ffc21f", "#6fcf4a", "#a35fe0", "#ffffff"]), 5); });
        },
        ocean(g, T) {
            for (let i = 0; i < 4; i++) { const p = T.free(70, 55, 0.84); if (p) pool(g, T, p[0], p[1], 85 + T.R() * 35, 58 + T.R() * 22, "#38b6d1", "rgba(8,90,140,.8)", "#ffe9b0"); }
            g.strokeStyle = "rgba(255,246,210,.55)"; g.lineWidth = 3; g.lineCap = "round";
            T.scatter(150, 30, 34, (x, y) => { g.beginPath(); g.moveTo(x - 22, y); g.quadraticCurveTo(x - 11, y - 8, x, y); g.quadraticCurveTo(x + 11, y + 8, x + 22, y); g.stroke(); });
            T.scatter(16, 40, 75, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); oval(g, 3, 4, 14, 14, "rgba(0,50,80,.15)"); stars(g, 0, 0, 20, T.pick(["#ff7a59", "#ffb03f", "#e8508a"]), 5, 0.42); dot(g, 0, 0, 3, "#fff2cf"); g.restore(); });
            T.scatter(20, 36, 65, (x, y) => { g.fillStyle = T.pick(["#fff2e2", "#ffc9d6", "#e6d4ff"]); g.beginPath(); g.moveTo(x, y + 8); g.arc(x, y + 8, 15, Math.PI * 1.15, Math.PI * 1.85); g.closePath(); g.fill(); g.strokeStyle = INK_SOFT; g.lineWidth = 2; g.stroke(); for (const a of [-1.9, -1.57, -1.24]) line(g, [[x, y + 8], [x + Math.cos(a) * 13, y + 8 + Math.sin(a) * 13]], INK_SOFT, 1.4); });
            T.scatter(24, 42, 55, (x, y) => { const c = T.pick(["#ff6a86", "#ff9f45", "#b46bff", "#ffd15c"]); for (let k = 0; k < 9; k++) dot(g, x + (T.R() - 0.5) * 34, y + (T.R() - 0.5) * 20, 4 + T.R() * 6, c); for (let k = 0; k < 5; k++) dot(g, x + (T.R() - 0.5) * 30, y + (T.R() - 0.5) * 16, 1.8, "rgba(255,255,255,.8)"); });
            stones(g, T, 14, "#8fb8c4", 10);
        },
        snow(g, T) {
            const p = T.free(120, 70); if (p) { pool(g, T, p[0], p[1], 130, 88, "#bfe4fb", "rgba(90,160,220,.55)", "#ffffff", "#ffffff"); g.save(); g.translate(p[0], p[1]); for (let k = 0; k < 5; k++) { let a = T.R() * TAU, x = (T.R() - 0.5) * 80, y = (T.R() - 0.5) * 50; const pts = [[x, y]]; for (let q = 0; q < 3; q++) { a += T.R() - 0.5; x += Math.cos(a) * 28; y += Math.sin(a) * 20; pts.push([x, y]); } line(g, pts, "rgba(70,130,190,.55)", 2); } g.restore(); }
            T.scatter(34, 45, 75, (x, y) => { const w = 36 + T.R() * 38; g.fillStyle = "rgba(120,160,215,.32)"; g.beginPath(); g.ellipse(x + 6, y + 6, w, w * 0.36, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x - w, y + 4); g.quadraticCurveTo(x - w * 0.2, y - w * 0.62, x + w, y + 4); g.quadraticCurveTo(x, y + w * 0.26, x - w, y + 4); g.fill(); });
            for (let i = 0; i < 4; i++) { const q = T.free(40, 20, 0.7); if (!q) continue; let [x, y] = q, a = T.R() * TAU; for (let k = 0; k < 13; k++) { a += (T.R() - 0.5) * 0.4; x += Math.cos(a) * 24; y += Math.sin(a) * 18; if (!T.onIsle(x, y) || T.roadGap(x, y) < 26) break; oval(g, x + (k % 2 ? 7 : -7) * Math.sin(a), y - (k % 2 ? 7 : -7) * Math.cos(a), 6, 3.6, "rgba(95,135,195,.55)", null, 0, a); } }
            T.scatter(150, 24, 20, (x, y) => stars(g, x, y, 3 + T.R() * 5, "#ffffff", 4, 0.2));
            stones(g, T, 14, "#a9bedb", 10);
        },
        rain(g, T) {
            for (let y = 14; y < H; y += 27) for (let x = (y / 27 % 2) * 22; x < W; x += 44) { const j = T.R(); oval(g, x + j * 5, y + T.R() * 4, 18, 10, `rgba(${60 + j * 90 | 0},${72 + j * 90 | 0},${92 + j * 90 | 0},.5)`, "rgba(30,38,52,.4)", 2); }
            river(g, T, 640, "#4d77a3", "#aab2c0", 36);
            for (let i = 0; i < 8; i++) { const p = T.free(40, 34); if (!p) continue; pool(g, T, p[0], p[1], 45 + T.R() * 28, 28 + T.R() * 16, "#6f93bb", "rgba(25,40,75,.75)", "#59677d", "rgba(255,255,255,.4)"); glow(g, p[0] + 10, p[1] - 4, 24, "rgba(255,214,90,.85)"); oval(g, p[0] - 12, p[1] + 6, 20, 9, null, "rgba(220,235,255,.65)", 2); oval(g, p[0] - 12, p[1] + 6, 9, 4, null, "rgba(220,235,255,.8)", 2); }
            T.scatter(11, 48, 110, (x, y) => { glow(g, x, y, 55, "rgba(255,206,90,.55)"); dot(g, x, y, 7, "#2c3445"); dot(g, x, y, 4, "#ffe28a"); });
            T.scatter(130, 20, 18, (x, y) => line(g, [[x, y], [x - 5, y + 15]], "rgba(215,232,255,.6)", 2));
        },
        sky(g, T) {
            for (let i = 0; i < 9; i++) { const p = T.free(50, 42, 0.86); if (!p) continue; const [x, y] = p; oval(g, x + 7, y + 11, 66, 38, "rgba(90,140,200,.22)"); oval(g, x, y, 64, 37, "#9bd978", "#5f9a48", 6); for (let k = 0; k < 12; k++) dot(g, x + (T.R() - 0.5) * 90, y + (T.R() - 0.5) * 42, 3, T.pick(["#fff", "#ffd23f", "#ff8fb4"])); }
            T.scatter(30, 42, 85, (x, y) => { const s = 17 + T.R() * 16; g.fillStyle = "rgba(110,160,215,.3)"; for (let k = -2; k <= 2; k++) dot(g, x + k * s * 0.8 + 6, y + 9, s * (1 - Math.abs(k) * 0.2), "rgba(110,160,215,.16)"); for (let k = -2; k <= 2; k++) dot(g, x + k * s * 0.8, y - (k % 2 ? 0 : 7), s * (1 - Math.abs(k) * 0.2), "#ffffff"); });
            const p = T.free(80, 60, 0.75); if (p) { g.lineCap = "butt"; ["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#9775fa"].forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.75; g.lineWidth = 10; g.beginPath(); g.arc(p[0], p[1] + 50, 120 - i * 10, Math.PI, TAU); g.stroke(); }); g.globalAlpha = 1; }
            g.strokeStyle = "rgba(120,175,235,.55)"; g.lineWidth = 3; g.lineCap = "round"; T.scatter(34, 30, 75, (x, y) => { g.beginPath(); for (let k = 0; k <= 26; k++) { const t = k / 26; g.lineTo(x + t * 60 + Math.sin(t * 7) * 5 * t, y + Math.cos(t * 7) * 7 * t); } g.stroke(); });
            flowers(g, T, 40, ["#ffd23f", "#ff9fc4"], 4);
        },
        desert(g, T) { dunes(g, T, 40); const p = T.free(100, 72); if (p) { pool(g, T, p[0], p[1], 98, 62, "#46bcc4", "rgba(10,100,120,.8)", "#8fbf5a"); tufts(g, T, 26, "#4f8a3a"); } cracks(g, T, 12, "rgba(140,85,35,.5)", 3, 80); stones(g, T, 22, "#c98f52", 12); tiles(g, T, 5); },
        carnival(g, T) {
            for (let i = 0; i < 4; i++) { const p = T.free(70, 55); if (!p) continue; const [x, y] = p, r = 60 + T.R() * 20; oval(g, x, y, r + 8, r * 0.8 + 7, "#7a4a2a"); for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? "#fff6e2" : "#e2483c"; g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, r, r * 0.8, 0, k / 14 * TAU, (k + 1) / 14 * TAU); g.closePath(); g.fill(); } oval(g, x, y, r * 0.42, r * 0.34, "#ffd23f", INK_SOFT, 3); stars(g, x, y, r * 0.28, "#e2483c", 5, 0.45); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; dot(g, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r * 0.8 + 3.5), 4, "#ffe98a"); } }
            for (let i = 0; i < 6; i++) { const a = T.free(30, 20, 0.85), b = T.free(30, 20, 0.85); if (!a || !b) continue; const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + 70; const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); } if (pts.some(([x, y]) => T.roadGap(x, y) < 30)) continue; line(g, pts, INK_SOFT, 2.5); pts.forEach(([x, y], k) => { if (k % 2) poly(g, [[x - 9, y], [x + 9, y], [x, y + 19]], ["#e2483c", "#3f7fd8", "#ffd23f", "#a35fd6"][k % 4], INK_SOFT, 1.5); }); }
            tufts(g, T, 130, "rgba(45,110,40,.55)"); specks(g, T, 430, ["#e2483c", "#3f7fd8", "#ffd23f", "#a35fd6", "#ffffff", "#ff8fc4"], 5, 3);
        },
        arcade(g, T) {
            g.lineWidth = 2; for (let x = 0; x <= W; x += 52) line(g, [[x, 0], [x, H]], x % 208 ? "rgba(255,43,214,.3)" : "rgba(255,43,214,.75)", x % 208 ? 2 : 4); for (let y = 0; y <= H; y += 52) line(g, [[0, y], [W, y]], y % 208 ? "rgba(43,240,255,.28)" : "rgba(43,240,255,.65)", y % 208 ? 2 : 4);
            const TELLY = ["..X...X..", "...X.X...", "XXXXXXXXX", "X.......X", "X.X...X.X", "X.......X", "X..XXX..X", "X.......X", "XXXXXXXXX", ".XX...XX."], HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
            T.scatter(10, 55, 135, (x, y, i) => { const art = i % 3 ? TELLY : HEART, s = 8, c = T.pick(["#7dff6b", "#ff2bd6", "#2bf0ff", "#ffe066"]); glow(g, x, y, 70, c + "55"); art.forEach((row, j) => [...row].forEach((ch, k) => { if (ch === "X") { g.fillStyle = c; g.fillRect(x - row.length * s / 2 + k * s, y - art.length * s / 2 + j * s, s - 1, s - 1); } })); });
            for (let i = 0; i < 26; i++) { const p = T.free(14, 14, 0.9); if (!p) continue; let [x, y] = p; const pts = [[x, y]]; for (let k = 0; k < 3; k++) { if (k % 2) y += (T.R() - 0.5) * 150; else x += (T.R() - 0.5) * 180; pts.push([x, y]); } if (pts.some(([a, b]) => T.roadGap(a, b) < 30)) continue; const c = T.pick(["#2bf0ff", "#ff2bd6", "#ffe066"]); line(g, pts, c, 4); for (const q of [pts[0], pts[pts.length - 1]]) { glow(g, q[0], q[1], 22, c + "aa"); dot(g, q[0], q[1], 6, "#fff"); } }
            T.scatter(110, 24, 24, (x, y) => { g.fillStyle = T.pick(["#2bf0ff", "#ff2bd6", "#ffe066", "#7dff6b"]); const s = 4 + (T.R() * 3 | 0) * 2; g.fillRect(x, y, s, s); });
        },
        // the Arcade past its limit: a scorched grid, glowing splits running out from the middle, blown tiles, warnings
        overdrive(g, T) {
            for (let x = 0; x <= W; x += 52) line(g, [[x, 0], [x, H]], x % 208 ? "rgba(255,42,77,.34)" : "rgba(255,42,77,.8)", x % 208 ? 2 : 4); for (let y = 0; y <= H; y += 52) line(g, [[0, y], [W, y]], y % 208 ? "rgba(246,255,58,.18)" : "rgba(35,240,255,.45)", y % 208 ? 2 : 4);
            T.scatter(26, 40, 70, (x, y) => rect(g, (x / 52 | 0) * 52 + 3, (y / 52 | 0) * 52 + 3, 46, 46, T.pick(["rgba(6,0,10,.85)", "rgba(255,42,77,.4)", "rgba(6,0,10,.6)", "rgba(35,240,255,.22)"]), null));
            for (let i = 0; i < 9; i++) {
                const p = T.free(40, 30); if (!p) continue;
                const pts = [p]; let [x, y] = p, a = T.R() * TAU;
                for (let k = 0; k < 7; k++) { a += (T.R() - 0.5) * 1.5; x += Math.cos(a) * 46; y += Math.sin(a) * 34; if (T.roadGap(x, y) < 44) break; pts.push([x, y]); }
                if (pts.length < 3) continue;
                const c = T.pick(["#f6ff3a", "#ff2a4d", "#23f0ff"]);
                for (const q of pts) glow(g, q[0], q[1], 38, c + "44");
                line(g, pts, INK, 13); line(g, pts, c, 7); line(g, pts, "#ffffff", 2);
            }
            for (let i = 0; i < 3; i++) { const p = T.free(70, 46); if (!p) continue; g.save(); g.translate(p[0], p[1]); g.rotate((T.R() - 0.5) * 0.7); rect(g, -66, -24, 132, 48, "#0a0210", "#f6ff3a", 5); g.fillStyle = "#ff2a4d"; g.font = "900 25px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(["999%", "ERR0R", "0VER"][i], 0, 1); g.restore(); }
            T.scatter(130, 22, 22, (x, y) => { g.fillStyle = T.pick(["#ff2a4d", "#f6ff3a", "#23f0ff", "#ffffff"]); const s = 4 + (T.R() * 4 | 0) * 2; g.fillRect(x, y, s, T.R() < 0.2 ? s / 2 : s); });
        },
        robot(g, T) {
            for (let y = 0; y < H; y += 112) for (let x = (y / 112 % 2) * 66; x < W + 132; x += 132) { const j = T.R() * 40 - 20; rect(g, x - 132, y, 130, 110, `rgba(${108 + j | 0},${118 + j | 0},${134 + j | 0},.65)`, "rgba(25,30,40,.55)", 3); for (const [dx, dy] of [[12, 12], [118, 12], [12, 98], [118, 98]]) { dot(g, x - 132 + dx, y + dy, 4.5, "#c9d2de"); dot(g, x - 131 + dx, y + dy + 1.5, 2.2, "#3f4855"); } }
            for (let i = 0; i < 3; i++) { const p = T.free(60, 45); if (!p) continue; g.save(); g.translate(p[0], p[1]); g.rotate((T.R() - 0.5) * 0.6); rect(g, -90, -26, 180, 52, "#ffc43d"); g.save(); g.beginPath(); g.rect(-88, -24, 176, 48); g.clip(); for (let k = -130; k < 120; k += 38) poly(g, [[k, 28], [k + 19, 28], [k + 57, -28], [k + 38, -28]], "#2a2f3a", null); g.restore(); g.restore(); }
            for (let i = 0; i < 6; i++) { const p = T.free(48, 38); if (!p) continue; const r = 32 + T.R() * 18, n = 10; const pts = []; for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * TAU, rr = r * ((k % 4 < 2) ? 1.22 : 0.98); pts.push([p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr]); } oval(g, p[0] + 6, p[1] + 8, r * 1.2, r * 1.1, "rgba(0,0,0,.28)"); poly(g, pts, T.pick(["#d9a05a", "#aab4c4", "#8a96a8"])); oval(g, p[0], p[1], r * 0.5, r * 0.5, "#4a5260", INK, 3); dot(g, p[0], p[1], r * 0.16, "#ffc43d"); }
            for (let i = 0; i < 3; i++) { const y = 150 + i * 330 + T.R() * 90, x = i % 2 ? W : 0, d = i % 2 ? -1 : 1; const pts = [[x, y], [x + d * (130 + T.R() * 120), y], [x + d * (260 + T.R() * 60), y + 80]]; line(g, pts, INK, 26); line(g, pts, "#b07a3a", 20); line(g, pts, "rgba(255,220,170,.6)", 5); for (const q of pts.slice(1)) oval(g, q[0], q[1], 17, 17, "#d9a05a", INK, 3); }
            T.scatter(28, 36, 60, (x, y) => { const c = T.pick(["#ff5c4a", "#5affa0", "#ffd23f"]); glow(g, x, y, 24, c + "aa"); oval(g, x, y, 6, 6, c, INK, 2.5); });
        },
        library(g, T) {
            for (let x = 0; x < W; x += 58) { const j = T.R() * 26 - 13; g.fillStyle = `rgba(${104 + j | 0},${66 + j | 0},${42 + j | 0},.8)`; g.fillRect(x, 0, 56, H); line(g, [[x, 0], [x, H]], "rgba(30,14,6,.7)", 3); for (let y = T.R() * 200; y < H; y += 190 + T.R() * 160) { line(g, [[x, y], [x + 56, y]], "rgba(30,14,6,.7)", 3); dot(g, x + 12, y + 10, 3, "#caa45a"); } g.strokeStyle = "rgba(40,20,8,.35)"; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const gx = x + 8 + T.R() * 40; g.beginPath(); g.moveTo(gx, 0); g.bezierCurveTo(gx + 10, H * 0.3, gx - 10, H * 0.65, gx + 4, H); g.stroke(); } }
            for (let i = 0; i < 2; i++) { const p = T.free(90, 62); if (!p) continue; const [x, y] = p; g.save(); g.translate(x, y); g.rotate((T.R() - 0.5) * 0.4); rect(g, -110, -74, 220, 148, i ? "#2f6a66" : "#8a2d44", INK, 4); rect(g, -96, -60, 192, 120, null, "#e8c37a", 5); oval(g, 0, 0, 60, 40, null, "#e8c37a", 4); stars(g, 0, 0, 34, "#e8c37a", 8, 0.45); for (let k = -105; k <= 105; k += 14) { line(g, [[k, -74], [k, -88]], "#e8c37a", 4); line(g, [[k, 74], [k, 88]], "#e8c37a", 4); } g.restore(); }
            T.scatter(34, 40, 62, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); rect(g, -15, -20, 30, 40, "#f4ead2", INK_SOFT, 2); for (let k = -12; k < 14; k += 6) line(g, [[-10, k], [10 - T.R() * 7, k]], "rgba(80,60,40,.6)", 1.6); g.restore(); });
            T.scatter(14, 44, 100, (x, y) => { glow(g, x, y, 80, "rgba(255,200,90,.45)"); oval(g, x, y, 9, 6, "#f4ead2", INK_SOFT, 2); dot(g, x, y - 4, 4, "#ffcf3f"); });
            T.scatter(7, 30, 150, (x, y) => glow(g, x, y, 120, "rgba(170,255,230,.2)"));
        },
        volcano(g, T) {
            basalt(g, T, "#ff8a2a", "rgba(255,90,20,.35)");
            for (let i = 0; i < 4; i++) { const p = T.free(65, 48); if (!p) continue; glow(g, p[0], p[1], 150, "rgba(255,110,20,.55)"); pool(g, T, p[0], p[1], 70 + T.R() * 30, 46 + T.R() * 18, "#ff7a14", "rgba(255,222,80,.95)", "#1a0c0a", "rgba(255,245,170,.9)"); }
            stones(g, T, 44, "#4a3330", 15); specks(g, T, 140, ["#ffb02e", "#ff5a14", "rgba(150,130,125,.7)"], 3.4, 2.4);
        },
        space(g, T) {
            for (let i = 0; i < 9; i++) { const p = [T.R() * W, T.R() * H]; glow(g, p[0], p[1], 170 + T.R() * 130, T.pick(["rgba(155,107,255,.34)", "rgba(80,200,240,.24)", "rgba(255,110,180,.22)"])); }
            T.scatter(430, 14, 8, (x, y) => dot(g, x, y, T.R() < 0.94 ? 0.8 + T.R() * 1.6 : 3, `rgba(255,248,230,${0.45 + T.R() * 0.55})`), 1);
            for (let i = 0; i < 15; i++) { const p = T.free(30, 26, 0.9); if (!p) continue; const r = 22 + T.R() * 42; oval(g, p[0], p[1], r, r * 0.86, "rgba(8,8,34,.75)", "rgba(150,140,230,.75)", 5); oval(g, p[0] + r * 0.08, p[1] + r * 0.14, r * 0.72, r * 0.58, "rgba(48,46,100,.85)"); g.strokeStyle = "rgba(225,220,255,.75)"; g.lineWidth = 3; g.beginPath(); g.ellipse(p[0], p[1], r, r * 0.86, 0, 0.3, 2.6); g.stroke(); }
            for (let i = 0; i < 4; i++) { const pts = T.scatter(5, 40, 40, () => {}).slice(0, 5); if (pts.length < 3) continue; const [cx, cy] = pts[0]; const near = pts.map(([x, y]) => [cx + (x - cx) * 0.2, cy + (y - cy) * 0.2]); line(g, near, "rgba(190,200,255,.55)", 2); near.forEach(([x, y]) => stars(g, x, y, 10, "#fff6cf", 4, 0.28)); }
        },
        rift(g, T) {
            for (let y = 0; y < H; y += 96) for (let x = (y / 96 % 2) * 60; x < W + 120; x += 120) { const j = T.R() * 30; rect(g, x - 120, y, 117, 93, `rgba(${62 + j | 0},${42 + j | 0},${104 + j | 0},.6)`, "rgba(232,198,106,.28)", 2); }
            for (let i = 0; i < 2; i++) { const p = T.free(80, 60); if (!p) continue; glow(g, p[0], p[1], 150, "rgba(255,215,120,.4)"); for (const r of [86, 66, 34]) oval(g, p[0], p[1], r, r * 0.84, null, "#e8c66a", 4); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; line(g, [[p[0] + Math.cos(a) * 66, p[1] + Math.sin(a) * 56], [p[0] + Math.cos(a) * 86, p[1] + Math.sin(a) * 72]], "#e8c66a", 3); } stars(g, p[0], p[1], 32, "#fff3c8", 7, 0.4); }
            cracks(g, T, 22, "rgba(255,200,90,.3)", 11, 120); cracks(g, T, 22, "#fff0c0", 2.6, 100);
            T.scatter(42, 32, 50, (x, y) => { g.save(); g.translate(x, y); g.rotate(T.R() * TAU); const c = T.R() < 0.55 ? "#ffffff" : "#120a24"; g.fillStyle = c; g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(-2, -11, 24, 0); g.quadraticCurveTo(-2, 11, -22, 0); g.fill(); line(g, [[-26, 0], [20, 0]], "#9b6bff", 1.6); g.restore(); });
            T.scatter(120, 22, 24, (x, y) => stars(g, x, y, 3 + T.R() * 6, "rgba(255,238,180,.9)", 4, 0.22));
        },
        hollow(g, T) {
            // the top of the oldest stump: rings, splits and moss
            for (let r = 40; r < 760; r += 24 + T.R() * 20) { g.strokeStyle = `rgba(${55 + T.R() * 40 | 0},28,10,${0.35 + T.R() * 0.3})`; g.lineWidth = 3 + T.R() * 6; g.beginPath(); for (let k = 0; k <= 90; k++) { const a = k / 90 * TAU, rr = r + (T.noise(Math.cos(a) * 3 + r / 90, Math.sin(a) * 3) - 0.5) * 60; g.lineTo(W * 0.46 + Math.cos(a) * rr, H * 0.52 + Math.sin(a) * rr * 0.84); } g.closePath(); g.stroke(); }
            cracks(g, T, 10, "rgba(40,18,6,.8)", 7, 130);
            T.scatter(30, 38, 55, (x, y) => { for (let k = 0; k < 14; k++) dot(g, x + (T.R() - 0.5) * 70, y + (T.R() - 0.5) * 38, 5 + T.R() * 10, T.pick(["#4f8a34", "#6fa63f", "#3a6e2c"])); });
            T.scatter(30, 34, 55, (x, y) => { const c = T.pick(["#7dffd4", "#ffd36b", "#9ff0ff"]); glow(g, x, y, 42, c + "66"); for (let k = 0; k < 3; k++) { const px = x + (k - 1) * 13, py = y + (k % 2) * 7; oval(g, px, py, 8 - k, 6 - k * 0.6, c, INK_SOFT, 2); dot(g, px - 2, py - 2, 1.7, "#fff"); } });
        },
        atlantis(g, T) {
            for (let y = 0; y < H; y += 34) for (let x = 0; x < W; x += 34) { const n = T.noise(x / 210, y / 210); g.fillStyle = n > 0.6 ? "rgba(47,143,184,.55)" : n < 0.38 ? "rgba(217,169,58,.4)" : `rgba(255,255,255,${T.R() * 0.28})`; g.fillRect(x + 2, y + 2, 31, 31); }
            for (let i = 0; i < 3; i++) { const p = T.free(80, 60); if (!p) continue; for (const [r, c] of [[88, "#1f6f9c"], [72, "#f1e6c4"], [52, "#2f8fb8"], [30, "#d9a93a"]] as any[]) oval(g, p[0], p[1], r, r * 0.82, c, INK_SOFT, 3); stars(g, p[0], p[1], 66, "rgba(255,255,255,.75)", 12, 0.5); dot(g, p[0], p[1], 13, "#12466a"); }
            for (let i = 0; i < 3; i++) { const p = T.free(55, 42); if (p) pool(g, T, p[0], p[1], 66, 44, "#2f9fc7", "rgba(8,60,100,.85)", "#d9a93a"); }
            g.strokeStyle = "rgba(255,255,255,.32)"; g.lineWidth = 4; T.scatter(130, 14, 40, (x, y) => { g.beginPath(); g.moveTo(x - 28, y); g.bezierCurveTo(x - 10, y - 20, x + 6, y + 14, x + 30, y - 6); g.stroke(); });
            T.scatter(16, 40, 75, (x, y) => { for (let k = 0; k < 5; k++) { g.strokeStyle = T.pick(["#2f9e6b", "#1f7f66"]); g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(x + k * 7 - 14, y); g.quadraticCurveTo(x + k * 7 - 24, y - 18, x + k * 7 - 12, y - 34); g.stroke(); } });
        },
        dunes(g, T) {
            dunes(g, T, 56);
            for (let i = 0; i < 2; i++) { const p = T.free(70, 50, 0.76); if (!p) continue; const [x, y] = p; line(g, [[x - 100, y + 20], [x - 30, y + 4], [x + 40, y + 12], [x + 105, y - 6]], "#f6ecd8", 12); for (let k = 0; k < 7; k++) { const rx = x - 84 + k * 28, s = 1 - Math.abs(k - 3) * 0.12; g.strokeStyle = INK_SOFT; g.lineWidth = 11; g.beginPath(); g.moveTo(rx, y + 12); g.quadraticCurveTo(rx - 26 * s, y - 34 * s, rx + 6, y - 58 * s); g.stroke(); g.strokeStyle = "#f6ecd8"; g.lineWidth = 7; g.stroke(); } }
            for (let i = 0; i < 2; i++) { const p = T.free(30, 20); if (!p) continue; const pts = []; for (let k = 0; k <= 50; k++) { const t = k / 50, x = p[0] + t * 300 - 150, y = p[1] + Math.sin(t * 10) * 26; if (T.onIsle(x, y) && T.roadGap(x, y) > 30) pts.push([x, y]); else if (pts.length) break; } if (pts.length > 4) { line(g, pts, "rgba(120,75,30,.5)", 22); line(g, pts, "rgba(255,226,165,.7)", 6, [12, 12]); } }
            tiles(g, T, 14); stones(g, T, 18, "#b9824a", 11);
        },
        cave(g, T) {
            basalt(g, T, "#ff6a1f", "rgba(255,70,10,.3)");
            for (let i = 0; i < 3; i++) { const p = T.free(65, 48); if (!p) continue; glow(g, p[0], p[1], 140, "rgba(255,100,20,.5)"); pool(g, T, p[0], p[1], 66, 44, "#ff5c10", "rgba(255,200,70,.95)", "#140806", "rgba(255,240,160,.85)"); }
            T.scatter(32, 36, 55, (x, y) => { const c = T.pick(["#b18cff", "#ff8a4a", "#6fd6ff"]); glow(g, x, y, 46, c + "55"); for (const [dx, s] of [[-13, 0.7], [2, 1.15], [15, 0.6]]) { poly(g, [[x + dx - 8 * s, y], [x + dx - 4 * s, y - 24 * s], [x + dx + 1, y - 34 * s], [x + dx + 8 * s, y - 19 * s], [x + dx + 6 * s, y + 3]], c, INK, 2.5); poly(g, [[x + dx + 1, y - 34 * s], [x + dx + 8 * s, y - 19 * s], [x + dx + 6 * s, y + 3], [x + dx, y]], "rgba(20,5,30,.4)", null); } });
            stones(g, T, 36, "#3a2420", 14);
        }
    };
    function dunes(g, T, n) {
        T.scatter(n, 38, 58, (x, y) => { const w = 46 + T.R() * 62; g.fillStyle = "rgba(255,230,170,.9)"; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.8, x + w, y); g.quadraticCurveTo(x, y - w * 0.3, x - w, y); g.fill(); g.fillStyle = "rgba(160,95,40,.45)"; g.beginPath(); g.moveTo(x, y - w * 0.4); g.quadraticCurveTo(x + w * 0.6, y - w * 0.35, x + w, y); g.quadraticCurveTo(x + w * 0.35, y - w * 0.14, x, y - w * 0.4); g.fill(); g.strokeStyle = "rgba(115,70,28,.65)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.8, x + w, y); g.stroke(); });
        g.strokeStyle = "rgba(135,85,35,.35)"; g.lineWidth = 2; T.scatter(120, 28, 34, (x, y) => { g.beginPath(); g.moveTo(x - 16, y); g.quadraticCurveTo(x, y - 6, x + 16, y); g.stroke(); });
    }
    function tiles(g, T, n) {                                   // broken carved blocks, half buried
        T.scatter(n, 48, 80, (x, y) => { g.save(); g.translate(x, y); g.rotate((T.R() - 0.5) * 1.2); rect(g, -17, -13, 34, 26, "#d9a766", INK, 2.5); rect(g, -9, -6, 18, 12, null, "rgba(90,55,20,.7)", 2); oval(g, 0, 0, 3, 3, "#2f8f9d"); g.restore(); });
    }
    function basalt(g, T, lava, halo) {                         // cracked black rock with fire in its seams
        const cells = [];
        for (let y = -20; y < H + 60; y += 78) for (let x = -20; x < W + 60; x += 88) cells.push([x + T.R() * 56, y + T.R() * 50]);
        for (const [x, y] of cells) { const j = T.R() * 22; poly(g, Array.from({ length: 6 }, (_, k) => [x + Math.cos(k / 6 * TAU) * (40 + T.R() * 12), y + Math.sin(k / 6 * TAU) * (34 + T.R() * 10)]), `rgba(${34 + j | 0},${22 + j * 0.7 | 0},${22 + j * 0.6 | 0},.82)`, "rgba(10,4,4,.8)", 3); }
        cracks(g, T, 26, halo, 14, 130); cracks(g, T, 26, lava, 3.5, 110);
    }

    // ---------------------------------------------------------------------------------------------------------
    // the ground
    // ---------------------------------------------------------------------------------------------------------
    // ---------------------------------------------------------------------------------------------------------
    // small life on each country: the creatures, drifts and odd bits that make it feel lived in (painted over the ground,
    // under the road's verge and the landmarks' shadows)
    // ---------------------------------------------------------------------------------------------------------
    const bug = (g, x, y, body, spots = "#2a1a1a", s = 1) => { oval(g, x, y, 7 * s, 5.5 * s, body, INK, 1.6); g.fillStyle = spots; g.beginPath(); g.arc(x - 2 * s, y - 1, 1.5 * s, 0, TAU); g.arc(x + 2 * s, y + 1, 1.5 * s, 0, TAU); g.fill(); dot(g, x + 7 * s, y, 3 * s, INK); };
    const wings = (g, x, y, c, s = 1) => { oval(g, x - 6 * s, y - 3 * s, 7 * s, 5 * s, c, INK, 1.4, -0.5); oval(g, x + 6 * s, y - 3 * s, 7 * s, 5 * s, c, INK, 1.4, 0.5); oval(g, x, y, 1.6 * s, 6 * s, INK); };
    const prints = (g, x, y, c, n = 5, dx = 16) => { for (let k = 0; k < n; k++) oval(g, x + k * dx, y + (k % 2 ? 6 : -6), 4, 2.6, c); };
    const bird = (g, x, y, c = "rgba(40,30,30,.7)", s = 1) => { g.strokeStyle = c; g.lineWidth = 2.2 * s; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 8 * s, y - 2 * s); g.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y); g.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 8 * s, y - 2 * s); g.stroke(); };
    const penguin = (g, x, y) => { oval(g, x, y + 2, 9, 5, "rgba(30,50,90,.25)"); oval(g, x, y - 10, 8, 12, "#26324a", INK, 1.6); oval(g, x, y - 7, 4.5, 8, "#fbfbff"); poly(g, [[x - 2, y - 15], [x + 5, y - 13], [x - 2, y - 11]], "#f6a52a", INK, 1, true); dot(g, x - 3, y - 16, 1.3, "#fff"); };
    const crab = (g, x, y) => { oval(g, x, y, 9, 6, "#e2573f", INK, 1.6); for (const s of [-1, 1]) { line(g, [[x + s * 8, y - 1], [x + s * 15, y - 8]], INK, 2.2); dot(g, x + s * 16, y - 9, 3.2, "#e2573f"); for (let k = 0; k < 3; k++) line(g, [[x + s * 6, y + 2 + k * 2], [x + s * 12, y + 6 + k * 2]], INK, 1.4); dot(g, x + s * 3, y - 6, 1.6, "#fff"); } };
    const star5 = (g, x, y, r, c) => stars(g, x, y, r, c, 5, 0.45);
    const LIFE = {
        paper(g, T) { T.scatter(8, 50, 110, (x, y) => bug(g, x, y, "#e2483c")); T.scatter(5, 50, 150, (x, y) => { g.strokeStyle = "#8a8f9c"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.moveTo(x - 14, y - 4); g.lineTo(x + 14, y - 4); g.stroke(); }); T.scatter(3, 60, 220, (x, y) => prints(g, x, y, "rgba(44,63,122,.5)", 6, 15)); },
        garden(g, T) { T.scatter(9, 40, 90, (x, y) => wings(g, x, y - 14, T.pick(["#ffd23f", "#ff8fa3", "#7fc4ff", "#c9a6ff"]), 1.1)); T.scatter(5, 50, 150, (x, y) => bug(g, x, y, "#e2483c")); T.scatter(2, 70, 300, (x, y) => { oval(g, x, y - 8, 11, 8, "#f1e6d6", INK, 1.8); oval(g, x + 9, y - 14, 4, 9, "#f1e6d6", INK, 1.6, 0.2); oval(g, x + 13, y - 13, 3.4, 8, "#f1e6d6", INK, 1.6, -0.2); dot(g, x - 11, y - 8, 3.4, "#fff"); }); },
        squirrel(g, T) { T.scatter(3, 70, 280, (x, y) => { oval(g, x - 10, y - 18, 8, 16, "#9a5a28", INK, 1.8, -0.4); oval(g, x, y - 8, 9, 7, "#b5712f", INK, 1.8); dot(g, x + 8, y - 12, 4.6, "#b5712f"); dot(g, x + 10, y - 13, 1.2, "#111"); }); T.scatter(9, 45, 90, (x, y) => { for (let k = 0; k < 3; k++) { oval(g, x + k * 6 - 6, y + (k % 2) * 4, 4.2, 5.4, "#a8662a", INK, 1.2); oval(g, x + k * 6 - 6, y + (k % 2) * 4 - 4, 4.6, 2.6, "#6a3e1a"); } }); },
        candy(g, T) { T.scatter(7, 45, 100, (x, y) => { const c = T.pick(["#e2483c", "#ffb21e", "#7ad04a", "#9b6bff"]); oval(g, x, y, 8, 6.5, c, INK, 1.6); oval(g, x - 2, y - 2, 3, 2, "rgba(255,255,255,.6)"); }); T.scatter(3, 60, 250, (x, y) => { oval(g, x, y - 8, 8, 9, "#c27a3a", INK, 1.8); dot(g, x, y - 20, 6, "#c27a3a"); dot(g, x - 2, y - 21, 1.2, "#fff"); dot(g, x + 2, y - 21, 1.2, "#fff"); line(g, [[x - 9, y - 10], [x - 15, y - 15]], "#c27a3a", 3.4); line(g, [[x + 9, y - 10], [x + 15, y - 15]], "#c27a3a", 3.4); line(g, [[x - 4, y - 5], [x + 4, y - 5]], "#fff", 2); }); },
        ocean(g, T) { T.scatter(7, 50, 110, (x, y) => star5(g, x, y, 9, T.pick(["#ff8a5a", "#f4a0c0", "#ffd05a"]))); T.scatter(4, 55, 170, (x, y) => crab(g, x, y)); T.scatter(7, 40, 90, (x, y) => { oval(g, x, y, 8, 6, "#f6e6d0", INK, 1.6); for (const k of [-3, 0, 3]) line(g, [[x + k, y + 5], [x + k * 0.6, y - 4]], "rgba(150,100,70,.6)", 1.2); }); },
        snow(g, T) { T.scatter(7, 55, 140, (x, y) => penguin(g, x, y)); T.scatter(3, 70, 260, (x, y) => prints(g, x, y, "rgba(90,120,170,.5)", 7, 14)); T.scatter(6, 40, 100, (x, y) => { dot(g, x, y, 7, "#fff"); g.strokeStyle = "rgba(100,130,180,.5)"; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 7, 0.3, 2.6); g.stroke(); }); },
        rain(g, T) { T.scatter(9, 40, 90, (x, y) => { for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(210,230,255,${0.6 - k * 0.15})`; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, 7 + k * 6, (7 + k * 6) * 0.4, 0, 0, TAU); g.stroke(); } });
            T.scatter(3, 60, 250, (x, y) => { oval(g, x, y, 12, 7, "#ffd34d", INK, 1.8); dot(g, x + 11, y - 6, 5.5, "#ffd34d"); poly(g, [[x + 15, y - 6], [x + 21, y - 4], [x + 15, y - 3]], "#f08a2a", INK, 1.2, true); dot(g, x + 12, y - 8, 1.3, "#111"); }); T.scatter(5, 45, 130, (x, y) => { oval(g, x, y, 9, 6, "#8ab07a", INK, 1.6); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(x + 1, y - 1, 3.4, 0, 5); g.stroke(); line(g, [[x + 9, y], [x + 13, y - 7]], INK, 1.6); }); },
        sky(g, T) { T.scatter(8, 40, 100, (x, y) => bird(g, x, y - 20, "rgba(255,255,255,.95)", 1.3)); T.scatter(10, 35, 80, (x, y) => stars(g, x, y, 6, "#fff3b0", 4, 0.3)); T.scatter(3, 60, 250, (x, y) => { poly(g, [[x, y - 36], [x + 12, y - 22], [x, y - 8], [x - 12, y - 22]], T.pick(["#ff7a59", "#7ad0ff", "#ffd23f"]), INK, 2); line(g, [[x, y - 8], [x + 6, y + 6], [x - 4, y + 14]], INK, 1.6); }); },
        desert(g, T) { T.scatter(5, 55, 140, (x, y) => { oval(g, x, y, 11, 3.6, "#7a8a3a", INK, 1.4); dot(g, x + 12, y, 3.4, "#7a8a3a"); line(g, [[x - 11, y], [x - 24, y + 5]], "#7a8a3a", 2.2); for (const d of [-5, 5]) line(g, [[x + d, y + 2], [x + d + 3, y + 7]], INK, 1.4); }); T.scatter(4, 60, 180, (x, y) => { g.strokeStyle = "rgba(120,80,30,.8)"; g.lineWidth = 1.6; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x, y - 9, 9 - k, 9, k * 0.5, 0, TAU); g.stroke(); } }); T.scatter(3, 70, 260, (x, y) => { oval(g, x, y, 14, 4, "#f6efe0", INK, 1.6, -0.2); dot(g, x - 14, y - 2, 4.4, "#f6efe0"); dot(g, x + 14, y + 1, 4.4, "#f6efe0"); }); },
        carnival(g, T) { T.scatter(9, 45, 100, (x, y) => { const c = T.pick(["#e2483c", "#ffd23f", "#3f9ef0", "#ff6fb5"]); line(g, [[x, y], [x + 4, y - 18], [x - 3, y - 34]], "rgba(60,40,30,.6)", 1.4); oval(g, x - 3, y - 44, 9, 11, c, INK, 1.8); oval(g, x - 6, y - 47, 2.6, 3.6, "rgba(255,255,255,.7)"); }); T.scatter(5, 45, 120, (x, y) => { rect(g, x - 7, y - 12, 14, 12, "#fff", INK, 1.6); for (const k of [-4, 0, 4]) line(g, [[x + k, y - 12], [x + k, y]], "#e2483c", 2); for (let k = 0; k < 3; k++) dot(g, x - 4 + k * 4, y - 14, 3.4, "#fff6c8"); }); },
        arcade(g, T) { T.scatter(12, 40, 90, (x, y) => { dot(g, x, y, 8, "#ffd23f"); dot(g, x, y, 5.5, "#ffb21e"); g.fillStyle = "#fff6c8"; g.fillRect(x - 1, y - 4, 2, 8); }); T.scatter(6, 45, 120, (x, y) => { g.fillStyle = T.pick(["#4aff9a", "#ff2bd6", "#2bf0ff"]); for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) g.fillRect(x + dx * 5, y + dy * 5, 4.4, 4.4); }); },
        overdrive(g, T) { T.scatter(12, 40, 90, (x, y) => { g.strokeStyle = "#f6ff3a"; g.lineWidth = 3; g.lineJoin = "miter"; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x - 6, y); g.lineTo(x + 2, y); g.lineTo(x - 4, y + 14); g.stroke(); g.strokeStyle = "rgba(255,42,77,.7)"; g.lineWidth = 6; g.globalAlpha = 0.4; g.stroke(); g.globalAlpha = 1; }); T.scatter(6, 55, 150, (x, y) => { oval(g, x, y, 10, 10, "#2a0712", "#ff2a4d", 2.4); dot(g, x, y, 3.4, "#ff2a4d"); }); },
        robot(g, T) { T.scatter(4, 60, 180, (x, y) => { rect(g, x - 9, y - 16, 18, 14, "#c0c8d4", INK, 2); dot(g, x - 3, y - 10, 2.4, "#ff7a1a"); dot(g, x + 3, y - 10, 2.4, "#ff7a1a"); rect(g, x - 6, y - 2, 12, 6, "#7a8494", INK, 1.6); line(g, [[x, y - 16], [x, y - 22]], INK, 1.6); dot(g, x, y - 23, 2, "#ff2a4d"); }); T.scatter(10, 35, 80, (x, y) => { oval(g, x, y, 6, 6, "#a8b0bc", INK, 1.6); dot(g, x, y, 2.2, "#4a5260"); }); T.scatter(3, 70, 260, (x, y) => oval(g, x, y, 26, 9, "rgba(10,10,20,.5)", "rgba(80,120,160,.5)", 1.4)); },
        library(g, T) { T.scatter(5, 50, 140, (x, y) => { for (let k = 0; k < 4; k++) dot(g, x + k * 8, y + Math.sin(k) * 2, 5, k ? "#9acd5a" : "#7ab040"); dot(g, x - 2, y - 2, 1.2, "#111"); }); T.scatter(6, 45, 110, (x, y) => { oval(g, x - 6, y, 6, 4, "#d9d0e6", INK, 1.2, -0.4); oval(g, x + 6, y, 6, 4, "#d9d0e6", INK, 1.2, 0.4); oval(g, x, y, 1.6, 5, INK); }); T.scatter(4, 55, 160, (x, y) => { rect(g, x - 3, y - 14, 6, 14, "#f6efe0", INK, 1.6); g.fillStyle = "#ffcf3f"; g.beginPath(); g.ellipse(x, y - 18, 3, 5, 0, 0, TAU); g.fill(); }); },
        volcano(g, T) { T.scatter(9, 45, 100, (x, y) => { dot(g, x, y, 7, "rgba(255,150,40,.35)"); dot(g, x, y, 3.6, "#ffcf3f"); }); T.scatter(5, 50, 150, (x, y) => { oval(g, x, y, 13, 3.6, "#c2402a", INK, 1.4); dot(g, x + 13, y, 3.4, "#c2402a"); line(g, [[x - 13, y], [x - 25, y - 4]], "#c2402a", 2.2); }); T.scatter(10, 35, 80, (x, y) => { dot(g, x, y, 5 + T.R() * 4, "rgba(40,30,30,.5)"); }); },
        space(g, T) { T.scatter(8, 45, 110, (x, y) => { const r = 6 + T.R() * 8; oval(g, x, y, r, r * 0.8, "#6a6f94", "#aab0d6", 1.6); dot(g, x - r * 0.3, y - 1, r * 0.25, "#4a4f72"); }); T.scatter(4, 55, 190, (x, y) => { line(g, [[x, y], [x + 40, y - 22]], "rgba(255,255,255,.85)", 2.4); line(g, [[x + 40, y - 22], [x + 74, y - 40]], "rgba(255,255,255,.2)", 5); dot(g, x, y, 3, "#fff"); }); T.scatter(3, 70, 280, (x, y) => { oval(g, x, y - 8, 10, 12, "#7ad04a", INK, 1.8); dot(g, x - 4, y - 12, 2.8, "#111"); dot(g, x + 4, y - 12, 2.8, "#111"); line(g, [[x - 3, y - 20], [x - 6, y - 26]], "#7ad04a", 2); line(g, [[x + 3, y - 20], [x + 6, y - 26]], "#7ad04a", 2); }); },
        rift(g, T) { T.scatter(8, 40, 100, (x, y) => { poly(g, [[x, y - 14], [x + 6, y - 2], [x, y + 8], [x - 6, y - 2]], "#b18cff", "#fff3b0", 1.6); glow(g, x, y - 3, 22, "rgba(177,140,255,.35)"); }); T.scatter(5, 50, 150, (x, y) => { g.strokeStyle = "rgba(255,208,107,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - 6, y + 4); g.lineTo(x, y - 7); g.lineTo(x + 6, y + 4); g.stroke(); }); },
        hollow(g, T) { T.scatter(10, 40, 90, (x, y) => { glow(g, x, y, 20, "rgba(120,255,200,.45)"); dot(g, x, y, 2.6, "#d6fff0"); }); T.scatter(5, 50, 150, (x, y) => { oval(g, x, y, 9, 5.5, "#2c2a24", INK, 1.4); line(g, [[x, y - 5], [x, y + 5]], "rgba(255,255,255,.3)", 1.2); for (const s of [-1, 1]) line(g, [[x + s * 8, y - 2], [x + s * 14, y - 7]], INK, 1.6); }); T.scatter(6, 45, 120, (x, y) => { oval(g, x, y - 6, 7, 5, T.pick(["#e2483c", "#f0e0c0"]), INK, 1.4); rect(g, x - 2, y - 4, 4, 8, "#f6efe0", INK, 1.2); }); },
        atlantis(g, T) { T.scatter(8, 40, 100, (x, y) => { oval(g, x, y, 10, 4.6, "#ff9a3a", INK, 1.4); poly(g, [[x - 10, y], [x - 17, y - 5], [x - 17, y + 5]], "#ff9a3a", INK, 1.2, true); dot(g, x + 5, y - 1, 1.2, "#111"); }); T.scatter(7, 40, 90, (x, y) => { for (let k = 0; k < 3; k++) { g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.4; g.beginPath(); g.arc(x + k * 4, y - k * 11, 3 + k, 0, TAU); g.stroke(); } }); T.scatter(4, 55, 160, (x, y) => star5(g, x, y, 9, "#f08ab0")); },
        dunes(g, T) { T.scatter(5, 55, 140, (x, y) => { oval(g, x, y, 11, 3.6, "#b8864a", INK, 1.4); dot(g, x + 12, y, 3.4, "#b8864a"); line(g, [[x - 11, y], [x - 22, y + 6]], "#b8864a", 2.2); }); T.scatter(3, 70, 260, (x, y) => { oval(g, x + 8, y + 3, 24, 7, "rgba(60,30,10,.25)"); }); T.scatter(7, 40, 90, (x, y) => { g.strokeStyle = "rgba(255,246,220,.9)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 10, y); g.quadraticCurveTo(x, y - 8, x + 10, y); g.stroke(); }); },
        cave(g, T) { T.scatter(7, 45, 110, (x, y) => { for (const dx of [-6, 6]) dot(g, x + dx, y, 2.4, "#ffe066"); glow(g, x, y, 18, "rgba(255,220,80,.2)"); }); T.scatter(6, 50, 130, (x, y) => { for (let k = 0; k < 3; k++) poly(g, [[x + k * 8 - 8, y], [x + k * 8 - 6, y - 14 - k * 4], [x + k * 8 - 2, y]], T.pick(["#b18cff", "#6fe0ff"]), INK, 1.2, true); }); T.scatter(4, 55, 170, (x, y) => { for (let k = 0; k < 5; k++) dot(g, x + k * 8, y + Math.sin(k * 1.3) * 3, 5.5 - k * 0.5, "#c9a0a0"); dot(g, x - 2, y - 2, 1.2, "#111"); }); }
    };

    function ground(job) {
        const T = tools(job), { hexRgb, rgba, mixC, canvas } = T;
        const c = canvas(W * SHARP, H * SHARP), g = c.getContext("2d");
        g.scale(SHARP, SHARP);
        const base = hexRgb(job.ground), side = hexRgb(job.hill), white = [255, 253, 240], dark = [26, 14, 34];
        const gr = g.createRadialGradient(W * 0.46, H * 0.36, 40, W / 2, H / 2, W * 0.62);
        gr.addColorStop(0, rgba(mixC(base, white, 0.2))); gr.addColorStop(0.55, rgba(base)); gr.addColorStop(1, rgba(mixC(base, side, 0.62)));
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        // painted unevenness and low hills, lit from the north-west
        const CELL = 12, gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL);
        const grid = canvas(gw, gh), gg = grid.getContext("2d"), img = gg.createImageData(gw, gh);
        const height = (x, y) => T.noise(x / 230, y / 230, 4), relief = { paper: 0.28, arcade: 0.45, overdrive: 0.45, space: 0.5, hollow: 0.55, library: 0.4, robot: 0.45, rain: 0.6 }[job.world] || 0.75;
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
            const x = i * CELL, y = j * CELL, slope = (height(x - CELL, y - CELL) - height(x + CELL, y + CELL)) * 700 + (T.noise(x / 70, y / 70, 3) - 0.5) * 60;
            const k = (j * gw + i) * 4, a = Math.min(92, Math.abs(slope) * 2) * relief, tone = slope > 0 ? white : dark;
            img.data[k] = tone[0]; img.data[k + 1] = tone[1]; img.data[k + 2] = tone[2]; img.data[k + 3] = a;
        }
        gg.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(grid, 0, 0, W, H);
        for (let i = 0; i < 2600; i++) { g.fillStyle = T.R() < 0.5 ? "rgba(40,20,20,.09)" : "rgba(255,250,230,.12)"; g.fillRect(T.R() * W, T.R() * H, 2 + T.R() * 4, 1.5 + T.R() * 2); }
        (LAND[job.world] || LAND.paper)(g, T);
        // (each creature is drawn small and enlarged about its own spot, so it reads from the Atlas)
        (LIFE[job.world] || (() => { }))(g, { ...T, scatter: (n, gap, apart, fn, k) => T.scatter(n, gap, apart, (x, y, i) => { g.save(); g.translate(x, y); g.scale(1.7, 1.7); g.translate(-x, -y); fn(x, y, i); g.restore(); }, k) });
        verge(g, T, job);
        // the shadows of what stands here
        for (const p of job.props) oval(g, p.x * W / 100 + 7, p.y * H / 100 + 3, 30 * p.k, 15 * p.k, "rgba(40,20,45,.18)");
        for (const m of job.marks) { const x = m.x * W / 100, y = m.y * H / 100; oval(g, x + 16, y + 6, 105 * m.k, 52 * m.k, "rgba(25,10,35,.2)"); oval(g, x + 8, y + 3, 76 * m.k, 34 * m.k, "rgba(25,10,35,.22)"); }
        // the lip of the island: a heavy inked band that falls into shade
        g.save();
        const rim = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
        g.translate(W / 2, H / 2); g.scale(1, H / W); g.translate(-W / 2, -W / 2);
        const lip = g.createRadialGradient(W / 2, W / 2, W * 0.38, W / 2, W / 2, W * 0.52);
        lip.addColorStop(0, "rgba(30,15,30,0)"); lip.addColorStop(1, "rgba(30,15,30,.34)");
        g.fillStyle = lip; g.fillRect(0, 0, W, W);
        g.restore();
        return c;
    }
    // along the road: a worn shoulder, edging stones and little markers
    function verge(g, T, job) {
        const { hexRgb, rgba, mixC } = T, path = hexRgb(job.path), side = hexRgb(job.hill), pts = T.road;
        const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
        g.lineCap = "round"; g.lineJoin = "round";
        g.strokeStyle = rgba(mixC(side, [20, 10, 20], 0.3), 0.32); g.lineWidth = 92; g.stroke(p);
        g.strokeStyle = rgba(mixC(path, side, 0.45), 0.85); g.lineWidth = 70; g.stroke(p);
        for (let i = 2; i < pts.length - 2; i += 3) {
            const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], [x, y] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
            for (const s of [-1, 1]) { const r = 4 + T.R() * 4, d = 41 + T.R() * 6; oval(g, x + nx * s * d, y + ny * s * d + 2, r, r * 0.75, "rgba(20,8,20,.25)"); oval(g, x + nx * s * d, y + ny * s * d, r, r * 0.75, rgba(mixC(path, [255, 255, 255], 0.2 + T.R() * 0.3)), INK_SOFT, 1.5); }
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // the rock hanging under the island (1400 x 790). It's drawn from the island's widest line down: its first 490 rows
    // lie behind the slab, whose front rim is the arc A(x), so what shows starts exactly at that rim and follows it round.
    // ---------------------------------------------------------------------------------------------------------
    const RIM = 490, DEEP = 790;
    const arcAt = x => RIM * Math.sqrt(Math.max(0, 1 - ((x - 700) / 700) ** 2));
    function under(job) {
        const T = tools({ ...job, seed: job.seed + 400 }), { hexRgb, rgba, mixC, canvas } = T;
        const c = canvas(1400, DEEP), g = c.getContext("2d");
        const side = hexRgb(job.hill), lip = mixC(side, [26, 16, 32], 0.4), mid = mixC(side, [44, 22, 36], 0.46), deep = mixC(side, [20, 8, 30], 0.76);
        // how far the rock hangs below the rim, from the left edge to the right: uneven spurs and one long point
        const tip = 640 + T.R() * 120;
        const spurs = [[0, 0], [30, 30], [110, 64], [190, 56], [270, 122], [350, 100], [450, 178], [540, 148], [tip - 70, 196], [tip, 292], [tip + 80, 188], [900, 160], [980, 196], [1070, 118], [1150, 132], [1250, 70], [1330, 52], [1400, 0]];
        const hangAt = x => { for (let i = 1; i < spurs.length; i++) if (x <= spurs[i][0]) { const [x0, h0] = spurs[i - 1], [x1, h1] = spurs[i]; return (h0 + (h1 - h0) * (x - x0) / Math.max(1, x1 - x0)) * 0.78; } return 0; };
        const xs = [...new Set([...Array.from({ length: 71 }, (_, i) => i * 20), ...spurs.map(p => Math.round(p[0]))])].sort((a, b) => a - b);
        const jag = xs.map(x => { const h = hangAt(x), edge = x < 20 || x > 1380; return [x, Math.min(DEEP - 4, arcAt(x) + h + (edge ? 0 : (T.R() - 0.5) * Math.min(26, h * 0.4)))]; });
        const along = (f, wob) => xs.map(x => [x, arcAt(x) + hangAt(x) * f + (T.R() - 0.5) * wob]);
        const outline = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, 0); for (let i = jag.length - 1; i >= 0; i--) g.lineTo(jag[i][0], jag[i][1]); g.closePath(); };
        const beneath = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(1400, DEEP); g.lineTo(0, DEEP); g.closePath(); };
        outline(); g.fillStyle = rgba(mid); g.fill();
        g.save(); outline(); g.clip();
        // strata that run round with the rim, darker the deeper they lie
        for (const f of [0.3, 0.54, 0.76]) {
            const pts = along(f, 14);
            beneath(pts); g.fillStyle = rgba(deep, 0.38); g.fill();
            line(g, pts, "rgba(10,0,20,.34)", 5); line(g, pts.map(([x, y]) => [x, y - 6]), "rgba(255,240,220,.15)", 3);
        }
        // cut faces, kept to the part that shows
        for (let i = 0; i < 110; i++) { const x = T.R() * 1400, y = arcAt(x) + T.R() * Math.max(24, hangAt(x)) - 20, w = 24 + T.R() * 62, h = 24 + T.R() * 56; poly(g, [[x, y], [x + w * 0.55, y + h * 0.2], [x + w * 0.2, y + h]], "rgba(255,240,220,.1)", null); poly(g, [[x + w * 0.55, y + h * 0.2], [x + w, y + h * 0.85], [x + w * 0.2, y + h]], "rgba(10,0,20,.2)", null); }
        const turn = g.createLinearGradient(0, 0, 1400, 0); turn.addColorStop(0, "rgba(255,235,215,.16)"); turn.addColorStop(0.34, "rgba(255,235,215,0)"); turn.addColorStop(0.66, "rgba(12,2,22,0)"); turn.addColorStop(1, "rgba(12,2,22,.42)");
        g.fillStyle = turn; g.fillRect(0, 0, 1400, DEEP);
        // the island's earth spilling over the join: the slab's own colour, in uneven tongues, with its shadow below
        const spill = xs.map((x, i) => [x, arcAt(x) + (x < 20 || x > 1380 ? 8 : 20 + (i % 2) * 14 + T.R() * 22)]);
        const cover = (dy, fill) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, 0); for (let i = spill.length - 1; i >= 0; i--) g.lineTo(spill[i][0], spill[i][1] + dy); g.closePath(); g.fillStyle = fill; g.fill(); };
        cover(14, "rgba(14,4,22,.38)"); cover(0, rgba(lip));
        line(g, spill, "rgba(255,240,220,.2)", 3);
        for (let i = 0; i < 80; i++) { const x = 20 + T.R() * 1360; dot(g, x, arcAt(x) + 4 + T.R() * 20, 2 + T.R() * 4, T.R() < 0.5 ? "rgba(255,240,220,.22)" : "rgba(14,4,22,.28)"); }
        g.restore();
        g.strokeStyle = "rgba(25,10,20,.65)"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); jag.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
        // loose rocks that came away
        for (const [x, drop, r] of [[120, 130, 28], [230, 190, 15], [1240, 150, 34], [1130, 232, 16], [380, 225, 10], [1000, 262, 9]]) { const y = Math.min(DEEP - r * 1.3, arcAt(x) + drop); poly(g, Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * TAU) * r * (0.7 + T.R() * 0.6), y + Math.sin(k / 7 * TAU) * r * (0.6 + T.R() * 0.55)]), rgba(mid), "rgba(25,10,20,.65)", 3); }
        const HANG = { paper: "paper", garden: "vine", squirrel: "root", hollow: "root", candy: "drip", ocean: "fall", atlantis: "fall", snow: "ice", sky: "fall", rain: "fall", desert: "sand", dunes: "sand", carnival: "bunting", arcade: "neon", overdrive: "surge", robot: "pipe", library: "chain", rift: "chain", volcano: "lava", cave: "lava", space: "crystal" }[job.world] || "root";
        for (let i = 0; i < 13; i++) {
            const x = 130 + i * 92 + T.R() * 50, rim = arcAt(x), y = rim + 22 + T.R() * 34, len = 50 + T.R() * 110;
            if (HANG === "vine" || HANG === "root") { const pts = []; for (let k = 0; k <= 12; k++) pts.push([x + Math.sin(k / 2 + i) * 11 * (k / 6), y + len * k / 12]); line(g, pts, HANG === "vine" ? "#3f7a34" : "#5a3418", HANG === "vine" ? 6 : 8); if (HANG === "vine") pts.forEach(([a, b], k) => { if (k % 2) oval(g, a + (k % 4 === 1 ? 10 : -10), b, 11, 6, "#6fbf52", "#2f6a2a", 2, k); }); else line(g, [pts[6], [pts[6][0] + 26, pts[6][1] + 30]], "#5a3418", 4); }
            else if (HANG === "drip" || HANG === "lava") { const col = HANG === "drip" ? T.pick(["#ff8fc4", "#fff0f7", "#7a4327"]) : "#ff7a14"; if (HANG === "lava") glow(g, x, y + len, 36, "rgba(255,130,30,.7)"); g.fillStyle = col; g.beginPath(); g.moveTo(x - 16, rim); g.quadraticCurveTo(x - 5, y + len * 0.5, x - 8, y + len); g.arc(x, y + len, 9, Math.PI, 0, true); g.quadraticCurveTo(x + 5, y + len * 0.5, x + 16, rim); g.closePath(); g.fill(); line(g, [[x - 3, y + 8], [x - 3, y + len]], "rgba(255,255,255,.55)", 3); if (i % 3 === 0) dot(g, x, y + len + 30, 6, col); }
            else if (HANG === "ice") poly(g, [[x - 16, rim + 8], [x + 16, rim + 8], [x + 2, y + len * 0.85]], "rgba(215,240,255,.95)", "rgba(90,140,190,.8)", 3);
            else if (HANG === "fall") { if (i % 3) continue; const w = 22 + T.R() * 20, fall = g.createLinearGradient(0, y, 0, DEEP); fall.addColorStop(0, "rgba(190,232,255,.95)"); fall.addColorStop(1, "rgba(190,232,255,0)"); g.fillStyle = fall; g.fillRect(x - w / 2, y, w, DEEP - y); for (let k = 0; k < 4; k++) line(g, [[x - w / 2 + 4 + k * w / 4, y + T.R() * 40], [x - w / 2 + 4 + k * w / 4, y + 120 + T.R() * 150]], "rgba(255,255,255,.6)", 2.5); }
            else if (HANG === "sand") { if (i % 2) continue; for (let k = 0; k < 70; k++) { const t = T.R(); dot(g, x + (T.R() - 0.5) * 26 * (0.3 + t), y + t * (DEEP - y), 1.6 + T.R() * 2, `rgba(245,205,125,${1 - t})`); } }
            else if (HANG === "chain") { if (i % 2) continue; for (let k = 0; k < len / 17; k++) oval(g, x + Math.sin(k / 3) * 5, y + k * 17, k % 2 ? 4 : 9, 12, null, "#caa45a", 4); glow(g, x, y + len + 22, 40, "rgba(255,220,130,.75)"); rect(g, x - 11, y + len + 8, 22, 28, "#ffe9a8", "#8a6a2a", 3); }
            else if (HANG === "pipe") { if (i % 2) continue; line(g, [[x, rim + 10], [x, y + len * 0.7]], INK, 22); line(g, [[x, rim + 10], [x, y + len * 0.7]], "#8a96a8", 16); rect(g, x - 15, y + len * 0.7, 30, 14, "#ffc43d"); for (let k = 0; k < 4; k++) dot(g, x + (T.R() - 0.5) * 30, y + len * 0.7 + 34 + k * 22, 9 + k * 3, `rgba(210,220,235,${0.55 - k * 0.12})`); }
            else if (HANG === "neon") { const col = T.pick(["#2bf0ff", "#ff2bd6", "#ffe066"]); line(g, [[x, 0], [x, y + len * 0.7], [x + (i % 2 ? 22 : -22), y + len * 0.7 + 24]], col, 4); glow(g, x + (i % 2 ? 22 : -22), y + len * 0.7 + 24, 26, col + "cc"); dot(g, x + (i % 2 ? 22 : -22), y + len * 0.7 + 24, 6, "#fff"); }
            else if (HANG === "surge") {                                     // torn cables, arcing
                const col = T.pick(["#ff2a4d", "#f6ff3a", "#23f0ff"]), ex = x + (i % 2 ? 26 : -26), ey = y + len * 0.72;
                line(g, [[x, 0], [x + (T.R() - 0.5) * 20, ey * 0.6], [ex, ey]], INK, 11); line(g, [[x, 0], [x + (T.R() - 0.5) * 20, ey * 0.6], [ex, ey]], "#4a1830", 6);
                const bolt = [[ex, ey]]; for (let k = 1; k <= 4; k++) bolt.push([ex + (T.R() - 0.5) * 44, ey + k * 17]);
                glow(g, ex, ey + 20, 48, col + "bb"); line(g, bolt, col, 6); line(g, bolt, "#fff", 2); dot(g, ex, ey, 7, "#fff");
            }
            else if (HANG === "crystal") { if (i % 2) continue; const col = T.pick(["#b18cff", "#6fd6ff", "#ffe066"]); glow(g, x, y + len * 0.6, 55, col + "66"); poly(g, [[x - 17, y], [x + 17, y], [x + 9, y + len * 0.6], [x, y + len * 0.8], [x - 9, y + len * 0.6]], col, INK, 3); poly(g, [[x, y], [x + 17, y], [x + 9, y + len * 0.6], [x, y + len * 0.8]], "rgba(30,10,60,.35)", null); }
            else if (HANG === "bunting") { if (i % 2) continue; const pts = []; for (let k = 0; k <= 8; k++) pts.push([x + k * 20, y + 20 + Math.sin(k / 8 * Math.PI) * 46]); line(g, pts, INK, 3); pts.forEach(([a, b], k) => poly(g, [[a - 9, b], [a + 9, b], [a, b + 23]], ["#e2483c", "#3f7fd8", "#ffd23f", "#a35fd6"][(i + k) % 4], INK, 2)); }
            else { g.save(); g.translate(x, y + len * 0.55); g.rotate((T.R() - 0.5) * 0.9); line(g, [[0, -len * 0.55], [0, -28]], "rgba(70,60,50,.6)", 2); rect(g, -22, -28, 44, 56, "#fffaf0", INK, 2.5); for (let k = -16; k < 24; k += 9) line(g, [[-15, k], [15 - T.R() * 9, k]], "rgba(80,135,215,.8)", 2); g.restore(); }
        }
        return c;
    }

    // ---------------------------------------------------------------------------------------------------------
    // the landmarks: each stands on (0,0), up to about 180 to each side and 400 tall (drawn 400 x 440)
    // ---------------------------------------------------------------------------------------------------------
    const windows = (g, x, y, cols, rows, w, h, gx, gy, c) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) rect(g, x + i * gx, y + j * gy, w, h, c, INK, 3); };
    const trunk = (g, w, h, c = "#7a4a2a") => { poly(g, [[-w, 0], [-w * 0.55, -h], [w * 0.55, -h], [w, 0]], c); line(g, [[-w * 0.2, -10], [-w * 0.1, -h + 20]], "rgba(0,0,0,.3)", 6); };
    const ball = (g, x, y, r, c, T) => { T.crown(g, x, y, r, T.hexRgb(c), false); oval(g, x, y, r, r, null, INK, 3); };
    const snowPine = (g, T, x, y, s) => { g.save(); T.pine(g, x, y, s, [47, 106, 78], true); g.restore(); };
    const palm = (g, x, y, h, lean) => { g.strokeStyle = INK; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); g.stroke(); g.strokeStyle = "#8a6038"; g.lineWidth = 16; g.stroke(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, ex = x + lean + Math.cos(a) * 82, ey = y - h + Math.sin(a) * 40 + 20; g.fillStyle = k % 2 ? "#3f9a52" : "#56b862"; g.beginPath(); g.moveTo(x + lean, y - h); g.quadraticCurveTo(x + lean + Math.cos(a) * 56, y - h + Math.sin(a) * 40 - 40, ex, ey); g.quadraticCurveTo(x + lean + Math.cos(a) * 40, y - h + Math.sin(a) * 18 - 8, x + lean, y - h); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); } dot(g, x + lean - 8, y - h + 10, 10, "#7a4a2a"); dot(g, x + lean + 10, y - h + 8, 10, "#8a5a34"); };
    const tower = (g, x, w, h, wall, roof, lit) => { rect(g, x - w / 2, -h, w, h, wall); rect(g, x, -h, w / 2, h, "rgba(10,0,20,.2)", null); poly(g, [[x - w / 2 - 10, -h], [x, -h - w * 1.15], [x + w / 2 + 10, -h]], roof); for (let y = -h + 26; y < -40; y += 54) { g.fillStyle = lit; g.beginPath(); g.moveTo(x - 9, y + 26); g.lineTo(x - 9, y + 8); g.arc(x, y + 8, 9, Math.PI, TAU); g.lineTo(x + 9, y + 26); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); } };
    const smoke = (g, x, y, c = "200,205,215") => { for (let k = 0; k < 6; k++) oval(g, x + k * 14, y - k * 25, 15 + k * 4.5, 13 + k * 4, `rgba(${c},${0.8 - k * 0.11})`); };
    // three for every world: a great one and two smaller
    const MARKS = {
        paper: [
            (g) => { g.save(); g.rotate(0.07); rect(g, -42, -318, 84, 262, "#ffd23f"); rect(g, -14, -318, 28, 262, "#ffe27a", null); rect(g, 14, -318, 28, 262, "#e8b01f", null); rect(g, -42, -346, 84, 30, "#c9ced8"); for (const y of [-340, -330]) line(g, [[-42, y], [42, y]], INK, 2); g.fillStyle = "#ff8fa3"; g.beginPath(); g.moveTo(-42, -346); g.lineTo(-42, -372); g.quadraticCurveTo(0, -406, 42, -372); g.lineTo(42, -346); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); poly(g, [[-42, -56], [0, 6], [42, -56], [21, -46], [0, -58], [-21, -46]], "#f2d2a2"); poly(g, [[-14, -15], [0, 6], [14, -15], [0, -10]], "#3a3a48"); g.restore(); },
            (g) => { poly(g, [[-150, -110], [150, -190], [-10, -10]], "#fffdf6"); poly(g, [[-10, -10], [150, -190], [20, -90]], "#d9e2f2"); poly(g, [[-10, -10], [20, -90], [38, -28]], "#aebbd8"); line(g, [[-170, -40], [-120, -70], [-80, -40], [-45, -50]], "#2f6fd6", 5, [10, 12]); },
            (g) => { for (let k = 0; k < 4; k++) { const y = -k * 52, dx = [0, 14, -10, 6][k]; rect(g, -105 + dx, y - 50, 210, 48, ["#e2483c", "#2f6fd6", "#4f9a5a", "#c9902f"][k]); rect(g, 70 + dx, y - 44, 30, 36, "#fff6e0"); line(g, [[-85 + dx, y - 27], [20 + dx, y - 27]], "#ffe9a8", 6); } }
        ],
        garden: [
            (g, T) => { poly(g, [[-86, 0], [-56, -232], [56, -232], [86, 0]], "#f3e6cc"); poly(g, [[8, -232], [56, -232], [86, 0], [30, 0]], "rgba(80,50,20,.18)", null); poly(g, [[-72, -232], [0, -306], [72, -232]], "#c8521f"); rect(g, -24, -68, 48, 68, "#8a5a34"); windows(g, -14, -172, 1, 2, 28, 30, 0, 48, "#7fd4ff"); g.save(); g.translate(0, -246); g.rotate(0.42); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); line(g, [[0, 0], [142, 0]], INK, 10); rect(g, 34, 6, 104, 32, "#fffaf0"); for (let x = 52; x < 138; x += 20) line(g, [[x, 6], [x, 38]], INK_SOFT, 2); } dot(g, 0, 0, 13, "#ffd23f"); g.restore(); for (let k = 0; k < 9; k++) ball(g, -105 + k * 27, -14 - (k % 2) * 10, 19, "#5fae4c", T); for (let k = 0; k < 16; k++) dot(g, -110 + T.R() * 220, -8 - T.R() * 30, 6, T.pick(["#ff6fa0", "#ffd23f", "#fff", "#b98cff"])); },
            (g, T) => { for (const [x, h, c] of [[-70, 190, "#ff5f98"], [12, 270, "#ffb21e"], [86, 150, "#9b6bff"]] as any[]) { line(g, [[x, 0], [x + 6, -h]], "#3f8a34", 12); oval(g, x + 26, -h * 0.42, 30, 13, "#5fae4c", INK, 3, -0.5); oval(g, x - 22, -h * 0.28, 28, 12, "#5fae4c", INK, 3, 0.5); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; oval(g, x + 6 + Math.cos(a) * 34, -h + Math.sin(a) * 34, 24, 16, c, INK, 3, a); } dot(g, x + 6, -h, 24, "#ffe066"); oval(g, x + 6, -h, 24, 24, null, INK, 3); dot(g, x - 2, -h - 6, 4, INK); dot(g, x + 14, -h - 6, 4, INK); line(g, [[x - 4, -h + 7], [x + 6, -h + 14], [x + 16, -h + 7]], INK, 3); } },
            (g, T) => { for (const x of [-105, 105]) { rect(g, x - 10, -190, 20, 190, "#fffaf0"); } g.strokeStyle = INK; g.lineWidth = 24; g.beginPath(); g.arc(0, -188, 105, Math.PI, TAU); g.stroke(); g.strokeStyle = "#fffaf0"; g.lineWidth = 17; g.stroke(); for (let k = 0; k < 30; k++) { const a = Math.PI + k / 29 * Math.PI; ball(g, Math.cos(a) * 108, -188 + Math.sin(a) * 108, 15, "#4f9a3c", T); dot(g, Math.cos(a) * (100 + (k % 3) * 10), -188 + Math.sin(a) * (100 + (k % 3) * 10), 8, k % 2 ? "#ff5f98" : "#fff"); } for (let k = 0; k < 7; k++) { ball(g, -105 + (k % 2) * 14, -25 - k * 25, 13, "#5fae4c", T); ball(g, 105 - (k % 2) * 14, -35 - k * 24, 13, "#5fae4c", T); } }
        ],
        squirrel: [
            (g, T) => { trunk(g, 70, 200); line(g, [[-20, -140], [-92, -230]], "#7a4a2a", 26); line(g, [[22, -160], [98, -246]], "#7a4a2a", 24); oval(g, 0, -78, 26, 40, "#3a2010", INK, 4); dot(g, -9, -82, 6, "#ffd23f"); dot(g, 9, -82, 6, "#ffd23f"); dot(g, -9, -82, 2.6, INK); dot(g, 9, -82, 2.6, INK); for (const [x, y, r] of [[-110, -240, 62], [108, -252, 66], [-56, -300, 70], [58, -312, 66], [0, -340, 60], [0, -244, 66]]) ball(g, x, y, r, T.pick(["#e8792b", "#d9542a", "#f2a93b"]), T); for (let k = 0; k < 40; k++) dot(g, (T.R() - 0.5) * 270, -220 - T.R() * 160, 5, T.pick(["#ffd27a", "#a9411f"])); },
            (g, T) => { trunk(g, 30, 110); for (const [x, y, r] of [[-44, -132, 50], [44, -138, 52], [0, -188, 58], [0, -120, 46]]) ball(g, x, y, r, "#d9542a", T); },
            (g) => { g.fillStyle = "#c98a45"; g.beginPath(); g.moveTo(-82, -90); g.bezierCurveTo(-92, 20, 92, 20, 82, -90); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = "#6e4429"; g.beginPath(); g.moveTo(-104, -84); g.bezierCurveTo(-104, -196, 104, -196, 104, -84); g.closePath(); g.fill(); g.stroke(); for (let y = -156; y < -90; y += 20) for (let x = -76; x < 80; x += 24) oval(g, x, y, 9, 6, null, "rgba(255,220,170,.5)", 3); line(g, [[0, -168], [12, -204]], "#6e4429", 13); rect(g, -24, -56, 48, 54, "#5a3418"); dot(g, 11, -28, 5, "#ffd27a"); for (const x of [-52, 52]) { oval(g, x, -48, 15, 15, "#ffe9a3", INK, 3.5); line(g, [[x - 15, -48], [x + 15, -48]], INK, 3); line(g, [[x, -63], [x, -33]], INK, 3); } }
        ],
        candy: [
            (g, T) => { rect(g, -108, -150, 216, 150, "#c8854a"); poly(g, [[-132, -142], [0, -270], [132, -142]], "#8a4a28"); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-132, -142); g.lineTo(0, -270); g.lineTo(132, -142); for (let k = 0; k < 10; k++) { const x = 132 - k * 26.4; g.quadraticCurveTo(x - 13, -108 + (k % 2) * 12, x - 26.4, -142); } g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); for (let k = 0; k < 14; k++) dot(g, -70 + T.R() * 140, -165 - T.R() * 55, 8, T.pick(["#ff4b6e", "#4fc3e8", "#8fd04a", "#ffd23f"])); g.fillStyle = "#ff6fb4"; g.beginPath(); g.moveTo(-30, 0); g.lineTo(-30, -56); g.arc(0, -56, 30, Math.PI, TAU); g.lineTo(30, 0); g.closePath(); g.fill(); g.stroke(); dot(g, 14, -34, 5, "#fff"); for (const x of [-72, 72]) { oval(g, x, -82, 23, 23, "#ffe9a3", "#fff", 8); line(g, [[x - 20, -82], [x + 20, -82]], "#fff", 5); line(g, [[x, -102], [x, -62]], "#fff", 5); } for (const x of [-124, 124]) { line(g, [[x, 0], [x, -112]], INK, 20); line(g, [[x, 0], [x, -112]], "#fff", 15); line(g, [[x, 0], [x, -112]], "#ff4b6e", 15, [14, 14]); } rect(g, 52, -258, 28, 62, "#a8663a"); smoke(g, 68, -280, "255,235,245"); },
            (g) => { rect(g, -9, -190, 18, 190, "#fff"); dot(g, 0, -262, 92, "#fff"); const cols = ["#ff6fb4", "#ffd23f", "#7ad7ff", "#a6e36b"]; for (let k = 40; k >= 0; k--) { const a = k * 0.55, r = k * 2.1; dot(g, Math.cos(a) * r * 0.75, -262 + Math.sin(a) * r * 0.75, 11 + k * 0.28, cols[k % 4]); } oval(g, 0, -262, 92, 92, null, INK, 4); oval(g, -34, -300, 24, 13, "rgba(255,255,255,.7)", null, 0, -0.7); poly(g, [[-6, -168], [-48, -186], [-44, -148]], "#ff4b6e"); poly(g, [[6, -168], [48, -186], [44, -148]], "#ff4b6e"); },
            (g, T) => { poly(g, [[-74, -90], [-54, 0], [54, 0], [74, -90]], "#e8b0d0"); for (let x = -56; x <= 56; x += 22) line(g, [[x * 1.25, -88], [x, -3]], "#b8608c", 5); for (const [y, r] of [[-102, 80], [-142, 62], [-178, 42]]) { oval(g, 0, y, r, 32, "#fff0f7", INK, 3.5); } for (let k = 0; k < 26; k++) { const x = (T.R() - 0.5) * 110, y = -102 - T.R() * 82; line(g, [[x, y], [x + 7, y + 4]], T.pick(["#ff3f7a", "#3fb6e8", "#ffc21f", "#6fcf4a"]), 5); } dot(g, 0, -220, 21, "#e2283c"); oval(g, 0, -220, 21, 21, null, INK, 3); line(g, [[2, -238], [22, -266]], "#3f8a34", 5); }
        ],
        ocean: [
            (g) => { poly(g, [[-70, 0], [-44, -270], [44, -270], [70, 0]], "#fffdf6"); for (const [a, b] of [[0.12, 0.28], [0.46, 0.62], [0.8, 0.94]]) { const w = t => 70 - 26 * t; poly(g, [[-w(a), -270 * a], [-w(b), -270 * b], [w(b), -270 * b], [w(a), -270 * a]], "#e2483c"); } poly(g, [[6, -270], [44, -270], [70, 0], [26, 0]], "rgba(20,20,60,.16)", null); rect(g, -58, -284, 116, 16, "#4a5a6a"); glow(g, 0, -316, 105, "rgba(255,236,150,.85)"); rect(g, -34, -340, 68, 56, "#ffe98a"); line(g, [[0, -340], [0, -284]], INK, 3); poly(g, [[-46, -340], [0, -390], [46, -340]], "#e2483c"); rect(g, -18, -54, 36, 54, "#6a4a2a"); windows(g, -10, -190, 1, 1, 20, 28, 0, 0, "#7fd4ff"); for (const [x, r] of [[-82, 24], [-40, 17], [72, 28], [108, 15]]) oval(g, x, -r * 0.5, r, r * 0.75, "#8fa8b8", INK, 3.5); },
            (g) => { palm(g, -30, 0, 230, -52); palm(g, 46, 0, 176, 60); oval(g, 4, -8, 100, 22, "#f2dca0", INK, 3); },
            (g) => { g.fillStyle = "#9a6538"; g.beginPath(); g.moveTo(-150, -80); g.quadraticCurveTo(-90, 18, 40, -4); g.quadraticCurveTo(128, -20, 154, -108); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); for (const y of [-58, -34]) line(g, [[-124, y], [128, y - 18]], "rgba(60,30,10,.55)", 4); for (const x of [-70, -14, 44]) { dot(g, x, -52, 11, "#2c1c10"); oval(g, x, -52, 11, 11, null, "#e8c37a", 3); } line(g, [[-24, -70], [-38, -296]], INK, 11); line(g, [[64, -84], [78, -216]], INK, 9); poly(g, [[-36, -282], [64, -232], [-28, -128]], "#fffaf0"); poly(g, [[77, -208], [138, -166], [68, -104]], "#fffaf0"); poly(g, [[-38, -296], [14, -282], [-37, -266]], "#e2483c"); }
        ],
        snow: [
            (g, T) => { poly(g, [[-180, 0], [-70, -218], [-34, -190], [8, -318], [62, -192], [88, -214], [180, 0]], "#a9c0e0"); poly(g, [[8, -318], [62, -192], [88, -214], [180, 0], [34, 0]], "#7f9ac4", null); poly(g, [[8, -318], [48, -226], [24, -240], [4, -212], [-16, -242], [-30, -230]], "#fff"); poly(g, [[-70, -218], [-44, -190], [-58, -196], [-72, -176], [-92, -186]], "#fff"); poly(g, [[-180, 0], [-70, -218], [-34, -190], [8, -318], [62, -192], [88, -214], [180, 0]], null); for (const [x, s] of [[-142, 80], [-96, 104], [102, 96], [150, 70], [-48, 64]]) snowPine(g, T, x, 0, s); },
            (g) => { g.fillStyle = "#f4faff"; g.beginPath(); g.arc(0, 0, 122, Math.PI, TAU); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.strokeStyle = "rgba(80,130,190,.7)"; g.lineWidth = 3; for (const r of [92, 62, 32]) { g.beginPath(); g.arc(0, 0, r, Math.PI, TAU); g.stroke(); } for (let k = 1; k < 7; k++) { const a = Math.PI + k * Math.PI / 7; line(g, [[Math.cos(a) * (k % 2 ? 122 : 92), Math.sin(a) * (k % 2 ? 122 : 92)], [Math.cos(a) * (k % 2 ? 92 : 62), Math.sin(a) * (k % 2 ? 92 : 62)]], "rgba(80,130,190,.7)", 3); } g.fillStyle = "#33465e"; g.beginPath(); g.moveTo(-34, 0); g.lineTo(-34, -30); g.arc(0, -30, 34, Math.PI, TAU); g.lineTo(34, 0); g.closePath(); g.fill(); g.strokeStyle = INK; g.stroke(); line(g, [[92, -88], [92, -174]], "#6a4a2a", 6); poly(g, [[92, -174], [142, -160], [92, -144]], "#e2483c"); },
            (g) => { for (const [y, r] of [[-62, 64], [-156, 46], [-224, 33]]) { dot(g, 0, y, r, "#fff"); oval(g, 0, y, r, r, null, INK, 4); } rect(g, -30, -300, 60, 48, "#33324a"); rect(g, -46, -256, 92, 11, "#33324a"); rect(g, -30, -272, 60, 10, "#e2483c", null); dot(g, -12, -232, 4.5, INK); dot(g, 12, -232, 4.5, INK); poly(g, [[0, -224], [42, -216], [0, -210]], "#ff9f2e"); rect(g, -34, -196, 68, 17, "#e2483c"); rect(g, 8, -190, 18, 46, "#e2483c"); for (const y of [-160, -138, -80, -52]) dot(g, 0, y, 5.5, INK); line(g, [[-42, -164], [-100, -206], [-112, -190]], "#6a4a2a", 7); line(g, [[42, -164], [100, -196], [118, -222]], "#6a4a2a", 7); }
        ],
        rain: [
            (g) => { tower(g, 0, 96, 262, "#c8c4cc", "#4a5a74", "#ffd86a"); oval(g, 0, -226, 31, 31, "#fffaf0", INK, 4); line(g, [[0, -226], [0, -248]], INK, 4); line(g, [[0, -226], [17, -218]], INK, 4); tower(g, -98, 62, 132, "#a8aab8", "#5a4a5a", "#ffd86a"); tower(g, 98, 66, 156, "#b4b0bc", "#6a4a4a", "#ffd86a"); },
            (g) => { for (const [x, w, h, c, rc] of [[-86, 84, 142, "#c98a6a", "#4a4a5a"], [4, 90, 188, "#8fa4b8", "#6a3f4a"], [92, 78, 118, "#d9c9a0", "#3f5a5a"]] as any[]) { rect(g, x - w / 2, -h, w, h, c); poly(g, [[x - w / 2 - 8, -h], [x, -h - 46], [x + w / 2 + 8, -h]], rc); windows(g, x - w / 2 + 12, -h + 18, 2, Math.floor((h - 70) / 40) + 1, 22, 24, w - 46, 40, "#ffd86a"); rect(g, x - 13, -34, 26, 34, "#4a3a3a"); } },
            (g) => { line(g, [[0, 0], [0, -240]], INK, 15); line(g, [[0, 0], [0, -240]], "#4a5266", 9); line(g, [[-52, -214], [52, -214]], INK, 8); for (const x of [-52, 52]) { glow(g, x, -192, 66, "rgba(255,214,90,.8)"); poly(g, [[x - 17, -210], [x + 17, -210], [x + 11, -172], [x - 11, -172]], "#ffe69a"); } g.fillStyle = "#e2483c"; g.beginPath(); g.moveTo(-98, -88); g.quadraticCurveTo(-48, -178, 6, -94); g.quadraticCurveTo(-46, -112, -98, -88); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); line(g, [[-46, -118], [-46, -12], [-34, -4]], INK, 5); }
        ],
        sky: [
            (g) => { tower(g, -86, 52, 190, "#fff4ea", "#ff8fa8", "#ffd86a"); tower(g, 86, 52, 190, "#fff4ea", "#7ab8ff", "#ffd86a"); tower(g, 0, 78, 248, "#ffffff", "#ffb84d", "#ffd86a"); rect(g, -112, -92, 224, 70, "#fdf0e2"); for (let x = -112; x < 100; x += 32) rect(g, x, -112, 20, 20, "#fdf0e2"); g.fillStyle = "#8a6a9a"; g.beginPath(); g.moveTo(-26, -22); g.lineTo(-26, -52); g.arc(0, -52, 26, Math.PI, TAU); g.lineTo(26, -22); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); line(g, [[0, -338], [0, -376]], INK, 4); poly(g, [[0, -376], [42, -366], [0, -354]], "#ff5c6c"); for (let k = -5; k <= 5; k++) dot(g, k * 27, -16 - (k % 2 ? 0 : 9), 31 - Math.abs(k) * 1.8, "#ffffff"); },
            (g) => { const r = 82; g.fillStyle = "#ff5c6c"; g.beginPath(); g.moveTo(0, -142); g.bezierCurveTo(-130, -210, -104, -356, 0, -356); g.bezierCurveTo(104, -356, 130, -210, 0, -142); g.fill(); g.save(); g.clip(); for (const [x, w, c] of [[-52, 26, "#ffd23f"], [0, 22, "#fff6e0"], [52, 26, "#7a5cff"]] as any[]) oval(g, x, -250, w / 2 + Math.abs(x) * 0.06, 120, c); g.restore(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -142); g.bezierCurveTo(-130, -210, -104, -356, 0, -356); g.bezierCurveTo(104, -356, 130, -210, 0, -142); g.stroke(); line(g, [[-24, -156], [-24, -106]], INK, 3); line(g, [[24, -156], [24, -106]], INK, 3); rect(g, -34, -108, 68, 46, "#b07a44"); for (let x = -20; x < 30; x += 18) line(g, [[x, -106], [x, -64]], INK_SOFT, 3); },
            (g, T) => { for (let k = -4; k <= 4; k++) { const x = k * 28, y = -44 - Math.cos(k / 3) * 20; dot(g, x, y, 40 - Math.abs(k) * 3, "#fff"); } rect(g, -130, -40, 260, 30, "#fff", null); line(g, [[0, -68], [0, -222]], INK, 12); line(g, [[0, -68], [0, -222]], "#d9a05a", 7); g.save(); g.translate(0, -228); for (let k = 0; k < 6; k++) { g.rotate(TAU / 6); poly(g, [[0, 0], [82, -14], [76, 24]], ["#ff5c6c", "#ffd23f", "#4fa3e8"][k % 3]); } dot(g, 0, 0, 12, "#fff"); g.restore(); }
        ],
        desert: [
            (g) => { poly(g, [[-180, 0], [-24, -256], [150, 0]], "#e8b868"); poly(g, [[-24, -256], [150, 0], [12, 0]], "#b8803a"); for (let k = 1; k < 8; k++) { const t = k / 8, y = -256 * (1 - t); line(g, [[-24 - 156 * t, y], [-24 + 36 * t, y]], "rgba(90,55,15,.45)", 3); line(g, [[-24 + 36 * t, y], [-24 + 174 * t, y]], "rgba(60,35,10,.55)", 3); } poly(g, [[-54, -206], [-24, -256], [10, -206]], "#ffd86a"); rect(g, -90, -48, 34, 48, "#4a2a14"); poly(g, [[48, 0], [130, -132], [180, 0]], "#d9a35a"); poly(g, [[130, -132], [180, 0], [136, 0]], "#a8732f"); },
            (g) => { palm(g, -46, 0, 220, -34); palm(g, 24, 0, 270, 30); palm(g, 66, 0, 150, 56); oval(g, 6, -6, 108, 20, "#46bcc4", INK, 3); },
            (g) => { poly(g, [[-110, 0], [0, -190], [110, 0]], "#c8503a"); poly(g, [[0, -190], [110, 0], [34, 0]], "#98362a"); for (const k of [0.34, 0.62]) line(g, [[-110 * k, -190 * (1 - k)], [34 * k, -190 * (1 - k)]], "#ffd86a", 9); poly(g, [[-30, 0], [0, -92], [34, 0]], "#3a1c14"); line(g, [[0, -188], [0, -232]], INK, 5); poly(g, [[0, -232], [48, -218], [0, -204]], "#2f8f9d"); for (const x of [-136, 132]) { g.fillStyle = "#b5602f"; g.beginPath(); g.moveTo(x - 12, -48); g.bezierCurveTo(x - 34, -22, x - 24, 0, x, 0); g.bezierCurveTo(x + 24, 0, x + 34, -22, x + 12, -48); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); rect(g, x - 16, -58, 32, 10, "#d98a4a"); } }
        ],
        carnival: [
            (g, T) => { poly(g, [[-142, 0], [-132, -120], [132, -120], [142, 0]], "#fff6e2"); for (let x = -132; x < 130; x += 53) poly(g, [[x, -120], [x + 26, -120], [x + 28, 0], [x, 0]], "#e2483c", null); poly(g, [[-142, 0], [-132, -120], [132, -120], [142, 0]], null); poly(g, [[-46, 0], [0, -104], [46, 0]], "#4a2038"); g.fillStyle = "#fff6e2"; g.beginPath(); g.moveTo(-158, -118); g.quadraticCurveTo(-60, -150, 0, -292); g.quadraticCurveTo(60, -150, 158, -118); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = "#e2483c"; for (const [a, b] of [[-158, -112], [-66, -22], [22, 66], [112, 158]]) { g.beginPath(); g.moveTo(0, -292); g.lineTo(a, -110); g.lineTo(b, -110); g.fill(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); for (let x = -145; x < 140; x += 29) { g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x + 14, -120, 14.5, 0, Math.PI); g.fill(); g.stroke(); } line(g, [[0, -292], [0, -352]], INK, 5); poly(g, [[0, -352], [56, -336], [0, -320]], "#3f7fd8"); },
            (g) => { const y = -208, r = 138; line(g, [[-72, 0], [0, y]], INK, 14); line(g, [[72, 0], [0, y]], INK, 14); for (const rr of [r, r * 0.62]) { oval(g, 0, y, rr, rr, null, INK, 9); oval(g, 0, y, rr, rr, null, "#ffd23f", 4); } for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.2, x = Math.cos(a) * r, yy = y + Math.sin(a) * r; line(g, [[0, y], [x, yy]], INK_SOFT, 5); rect(g, x - 17, yy - 4, 34, 28, ["#e2483c", "#3f7fd8", "#a35fd6", "#4fae5a"][k % 4]); poly(g, [[x - 21, yy - 4], [x, yy - 20], [x + 21, yy - 4]], "#fff6e2"); } dot(g, 0, y, 20, "#e2483c"); oval(g, 0, y, 20, 20, null, INK, 4); },
            (g) => { rect(g, -70, -112, 140, 92, "#3f7fd8"); for (let x = -70; x < 60; x += 35) rect(g, x, -112, 17, 92, "#fff6e2", null); rect(g, -70, -112, 140, 92, null); for (const x of [-48, 48]) { oval(g, x, -14, 21, 21, "#ffd23f", INK, 4); dot(g, x, -14, 5, INK); } line(g, [[-58, -112], [-58, -190]], INK, 6); line(g, [[58, -112], [58, -190]], INK, 6); poly(g, [[-86, -186], [0, -232], [86, -186]], "#e2483c"); for (let k = 0; k < 16; k++) dot(g, -48 + (k % 8) * 14, -128 - Math.floor(k / 8) * 14, 10, k % 3 ? "#fff3b8" : "#ffd23f"); for (const [x, yy, c] of [[104, -252, "#ff5c6c"], [132, -214, "#4fd36a"], [92, -200, "#b98cff"]] as any[]) { line(g, [[x, yy + 30], [64, -100]], INK_SOFT, 2.5); oval(g, x, yy, 24, 30, c, INK, 3.5); oval(g, x - 8, yy - 10, 6, 9, "rgba(255,255,255,.7)"); } }
        ],
        arcade: [
            (g) => { glow(g, 0, -180, 200, "rgba(255,43,214,.45)"); poly(g, [[-94, 0], [-94, -300], [-60, -334], [76, -334], [94, -296], [94, 0]], "#2a0e58"); poly(g, [[46, -334], [76, -334], [94, -296], [94, 0], [46, 0]], "rgba(0,0,0,.3)", null); rect(g, -76, -318, 138, 34, "#ff2bd6"); g.fillStyle = "#fff"; g.font = "900 24px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WORDS", -7, -300); rect(g, -72, -264, 132, 110, "#06021a", "#2bf0ff", 6); const art = ["XXXXXXX", "X.....X", "X.X.X.X", "X.....X", "XXXXXXX", "..XXX.."]; art.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "X") { g.fillStyle = "#7dff6b"; g.fillRect(-48 + i * 12, -246 + j * 12, 11, 11); } })); poly(g, [[-104, -118], [74, -118], [94, -140], [-80, -140]], "#4a1a8a"); line(g, [[-48, -130], [-54, -156]], INK, 7); dot(g, -54, -160, 12, "#ff4b4b"); for (const [x, c] of [[6, "#ffe066"], [34, "#2bf0ff"], [60, "#ff2bd6"]]) oval(g, x, -130, 10, 6, c, INK, 2.5); rect(g, -40, -82, 80, 52, "#16063a", "#ffe066", 4); rect(g, -6, -70, 12, 28, "#ffe066", null); },
            (g, T) => { for (const [x, w, h, c] of [[-92, 62, 190, "#ff2bd6"], [-16, 70, 288, "#2bf0ff"], [66, 58, 150, "#7dff6b"], [124, 44, 222, "#ffe066"]] as any[]) { glow(g, x, -h, 70, c + "66"); rect(g, x - w / 2, -h, w, h, "#1a0838", c, 5); for (let y = -h + 14; y < -14; y += 22) for (let xx = x - w / 2 + 10; xx < x + w / 2 - 12; xx += 17) if (T.R() < 0.65) { g.fillStyle = c; g.fillRect(xx, y, 9, 11); } line(g, [[x, -h], [x, -h - 26]], c, 4); dot(g, x, -h - 28, 5, "#fff"); } },
            // a claw machine, its prizes letter tiles, one just caught
            (g) => {
                glow(g, 0, -190, 190, "rgba(43,240,255,.4)");
                const tile = (x, y, a, ch, c) => { g.save(); g.translate(x, y); g.rotate(a); rect(g, -19, -19, 38, 38, c, INK, 3.5); g.fillStyle = "#2a1245"; g.font = "900 27px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 0, 2); g.restore(); };
                rect(g, -90, -292, 180, 190, "#12063a", "#2bf0ff", 6);
                for (const [x, y, a, ch, c] of [[-62, -152, 0.2, "L", "#fff6e2"], [-20, -158, -0.24, "E", "#ffe066"], [26, -150, 0.12, "T", "#fff6e2"], [64, -156, -0.3, "R", "#9ff0ff"], [-68, -124, -0.1, "A", "#ffb3e6"], [-26, -122, 0.16, "S", "#fff6e2"], [16, -120, -0.08, "O", "#9ff0ff"], [60, -122, 0.1, "D", "#ffe066"]] as any[]) tile(x, y, a, ch, c);
                line(g, [[-80, -272], [80, -272]], "#8a94b8", 7); rect(g, -2, -282, 34, 18, "#ff2bd6", INK, 3); line(g, [[15, -264], [15, -240]], "#c8d0e8", 5);
                tile(15, -210, 0.08, "W", "#ffffff"); for (const s of [-1, 1]) line(g, [[15, -242], [15 + s * 27, -228], [15 + s * 25, -204], [15 + s * 15, -194]], "#c8d0e8", 7); dot(g, 15, -242, 10, "#ff2bd6");
                g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.moveTo(-84, -286); g.lineTo(-40, -286); g.lineTo(-78, -108); g.lineTo(-84, -108); g.fill();
                poly(g, [[-98, 0], [-98, -104], [98, -104], [98, 0]], "#4a1a8a"); poly(g, [[56, 0], [56, -104], [98, -104], [98, 0]], "rgba(0,0,0,.28)", null); poly(g, [[-106, -88], [106, -88], [98, -108], [-98, -108]], "#6a2ab8");
                rect(g, -76, -70, 66, 52, "#12063a", "#ffe066", 5); line(g, [[32, -98], [26, -124]], INK, 7); dot(g, 26, -128, 12, "#ff4b4b"); for (const [x, c] of [[56, "#7dff6b"], [78, "#ffe066"]] as any[]) oval(g, x, -98, 9, 5, c, INK, 2.5);
                rect(g, 14, -66, 30, 40, "#2bf0ff", INK, 3); rect(g, 26, -56, 6, 20, INK, null);
                rect(g, -100, -336, 200, 46, "#ff2bd6", INK, 5); g.fillStyle = "#fff"; g.font = "900 25px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WORD GRAB", 0, -312); for (let k = 0; k < 9; k++) dot(g, -88 + k * 22, -338, 6, k % 2 ? "#ffe066" : "#fff");
            }
        ],
        // the cabinet that blew its top, the coil that feeds it, and the city leaning
        overdrive: [
            (g) => {
                glow(g, 0, -190, 210, "rgba(255,42,77,.55)");
                poly(g, [[-94, 0], [-100, -290], [-64, -330], [-30, -306], [0, -340], [24, -308], [74, -326], [96, -284], [94, 0]], "#33081c");
                poly(g, [[46, -310], [74, -326], [96, -284], [94, 0], [46, 0]], "rgba(0,0,0,.34)", null);
                rect(g, -76, -292, 138, 32, "#f6ff3a"); g.fillStyle = "#14020c"; g.font = "900 22px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("0VERL0AD", -7, -275);
                rect(g, -72, -240, 132, 108, "#0a0210", "#ff2a4d", 6); g.fillStyle = "#23f0ff"; g.font = "900 40px monospace"; g.fillText("999%", -8, -186);
                for (const [x, y, w, c] of [[-72, -222, 70, "#ff2a4d"], [-4, -160, 64, "#f6ff3a"], [-58, -146, 40, "#23f0ff"]]) rect(g, x, y, w, 7, c, null);
                line(g, [[18, -240], [-4, -204], [20, -190], [-10, -132]], "#ffffff", 4);
                poly(g, [[-104, -112], [104, -112], [118, -74], [-118, -74]], "#4a1028"); for (const [x, c] of [[-54, "#ff2a4d"], [2, "#23f0ff"], [34, "#f6ff3a"], [66, "#ff2a4d"]]) dot(g, x, -93, 9, c);
                for (const s of [-1, 1]) { const b = [[s * 28, -318], [s * 62, -362], [s * 44, -366], [s * 96, -398]]; line(g, b, INK, 13); line(g, b, "#f6ff3a", 7); line(g, b, "#fff", 2); }
            },
            (g, T) => {
                glow(g, 0, -262, 120, "rgba(35,240,255,.65)");
                poly(g, [[-70, 0], [-46, -36], [46, -36], [70, 0]], "#4a1028"); line(g, [[0, -34], [0, -232]], INK, 30); line(g, [[0, -34], [0, -232]], "#8a3a52", 20);
                for (let y = -58; y > -220; y -= 30) oval(g, 0, y, 34 + (y + 220) * -0.08, 9, "#d9964a", INK, 3.5);
                oval(g, 0, -256, 46, 34, "#e8ecff", INK, 4); dot(g, -14, -268, 9, "#fff");
                for (let k = 0; k < 6; k++) { const a = -Math.PI * (0.05 + k * 0.18), b = [[Math.cos(a) * 46, -256 + Math.sin(a) * 34]]; for (let n = 1; n <= 3; n++) b.push([Math.cos(a) * (46 + n * 30) + (T.R() - 0.5) * 28, -256 + Math.sin(a) * (34 + n * 28) + (T.R() - 0.5) * 22]); line(g, b, k % 2 ? "#23f0ff" : "#f6ff3a", 6); line(g, b, "#fff", 2); }
            },
            (g, T) => {
                for (const [x, w, h, c, lean] of [[-80, 60, 184, "#ff2a4d", -0.2], [-4, 70, 256, "#f6ff3a", 0.07], [82, 56, 150, "#23f0ff", 0.24]] as any[]) {
                    g.save(); g.translate(x, 0); g.rotate(lean); glow(g, 0, -h, 70, c + "66"); poly(g, [[-w / 2, 0], [-w / 2, -h], [-w / 6, -h - 20], [0, -h + 6], [w / 4, -h - 24], [w / 2, -h + 4], [w / 2, 0]], "#240714", c, 5);
                    for (let y = -h + 24; y < -14; y += 24) for (let xx = -w / 2 + 10; xx < w / 2 - 12; xx += 17) if (T.R() < 0.55) { g.fillStyle = T.R() < 0.15 ? "#fff" : c; g.fillRect(xx, y, 9, 11); }
                    g.restore();
                }
                for (let k = 0; k < 8; k++) { g.fillStyle = ["#ff2a4d", "#f6ff3a", "#23f0ff"][k % 3]; g.fillRect(-130 + T.R() * 260, -330 + T.R() * 90, 8 + (k % 2) * 6, 8 + (k % 2) * 6); }
            }
        ],
        robot: [
            (g) => { smoke(g, -70, -332); smoke(g, 6, -300); for (const [x, h] of [[-72, 308], [4, 276]]) { rect(g, x - 24, -h, 48, h - 90, "#8a5a4a"); for (const y of [-h + 8, -h + 38]) rect(g, x - 28, y, 56, 12, "#e8e2d0"); } poly(g, [[-142, 0], [-142, -112], [-94, -150], [-94, -112], [-46, -150], [-46, -112], [2, -150], [2, -112], [50, -150], [50, -112], [142, -112], [142, 0]], "#8a94a6"); windows(g, -122, -86, 4, 1, 34, 32, 52, 0, "#ffd86a"); rect(g, 88, -62, 38, 62, "#3f4855"); rect(g, -142, -24, 218, 14, "#ffc43d"); for (let x = -132; x < 66; x += 30) poly(g, [[x, -10], [x + 12, -24], [x + 22, -24], [x + 10, -10]], "#2a2f3a", null); },
            (g) => { line(g, [[0, 0], [0, -296]], INK, 30); line(g, [[0, 0], [0, -296]], "#ffc43d", 22); for (let y = -30; y > -290; y -= 40) line(g, [[-10, y], [10, y - 22]], INK, 4); line(g, [[-76, -290], [156, -290]], INK, 24); line(g, [[-76, -290], [156, -290]], "#ffc43d", 17); rect(g, -100, -304, 44, 36, "#4a5260"); line(g, [[0, -340], [-76, -292]], INK, 4); line(g, [[0, -340], [140, -292]], INK, 4); line(g, [[0, -296], [0, -340]], INK, 10); line(g, [[120, -280], [120, -176]], INK, 4); rect(g, 92, -176, 56, 48, "#8a96a8"); dot(g, 108, -156, 6, "#5affa0"); dot(g, 132, -156, 6, "#ff5c4a"); rect(g, -26, -22, 52, 22, "#4a5260"); },
            (g) => { rect(g, -54, -152, 108, 100, "#aab4c4"); rect(g, -34, -132, 68, 46, "#26303f", INK, 3.5); line(g, [[-26, -108], [-14, -108], [-4, -122], [8, -96], [16, -108], [28, -108]], "#5affa0", 4); rect(g, -40, -224, 80, 64, "#c9d2de"); for (const x of [-17, 17]) { glow(g, x, -194, 24, "rgba(255,196,61,.9)"); dot(g, x, -194, 9, "#ffc43d"); } line(g, [[0, -224], [0, -256]], INK, 5); dot(g, 0, -260, 10, "#ff5c4a"); for (const s of [-1, 1]) { line(g, [[s * 54, -136], [s * 94, -104], [s * 90, -72]], INK, 17); line(g, [[s * 54, -136], [s * 94, -104], [s * 90, -72]], "#8a96a8", 11); dot(g, s * 90, -68, 13, "#ffc43d"); rect(g, s * 28 - 15, -52, 30, 40, "#8a96a8"); rect(g, s * 28 - 24, -14, 48, 14, "#4a5260"); } }
        ],
        library: [
            (g, T) => { rect(g, -122, -322, 244, 322, "#6a3f2a"); rect(g, -106, -306, 212, 290, "#2a160e"); for (let row = 0; row < 4; row++) { const y = -24 - row * 72; let x = -102; while (x < 92) { const w = 12 + T.R() * 12, h = 36 + T.R() * 24; if (T.R() < 0.1) { oval(g, x + 16, y - 15, 14, 14, "#e8e2d0", INK, 3); dot(g, x + 11, y - 17, 3, INK); dot(g, x + 22, y - 17, 3, INK); x += 36; continue; } rect(g, x, y - h, w, h, T.pick(["#b8483a", "#3f6fb3", "#4f9a5a", "#c9902f", "#7a4fa3", "#8a2d44"]), INK, 2.5); line(g, [[x + 2, y - h + 9], [x + w - 2, y - h + 9]], "#ffe9a8", 2.5); x += w + 1; } rect(g, -108, y, 216, 11, "#8a5634"); } poly(g, [[-140, -322], [-96, -362], [96, -362], [140, -322]], "#8a5634"); glow(g, 0, -386, 56, "rgba(170,255,230,.8)"); oval(g, 0, -384, 19, 22, "#eafff7", INK, 3); dot(g, -7, -386, 3.5, INK); dot(g, 7, -386, 3.5, INK); },
            (g) => { tower(g, 0, 90, 252, "#5a4568", "#2c1c3c", "#7fe0c4"); tower(g, -76, 50, 150, "#4a3858", "#2c1c3c", "#7fe0c4"); tower(g, 74, 46, 118, "#4a3858", "#2c1c3c", "#ffd86a"); },
            (g) => { rect(g, -14, -176, 28, 160, "#d9a93a"); oval(g, 0, -10, 58, 15, "#d9a93a", INK, 3.5); for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(0, -112); g.quadraticCurveTo(s * 84, -102, s * 84, -166); g.stroke(); g.strokeStyle = "#d9a93a"; g.lineWidth = 9; g.stroke(); } for (const [x, y] of [[-84, -166], [0, -176], [84, -166]]) { rect(g, x - 11, y - 52, 22, 52, "#f4ead2"); glow(g, x, y - 76, 52, "rgba(255,200,80,.9)"); g.fillStyle = "#ffcf3f"; g.beginPath(); g.moveTo(x, y - 96); g.quadraticCurveTo(x + 14, y - 72, x, y - 58); g.quadraticCurveTo(x - 14, y - 72, x, y - 96); g.fill(); } }
        ],
        volcano: [
            (g) => { smoke(g, -4, -306, "120,100,98"); glow(g, 0, -252, 130, "rgba(255,130,30,.85)"); poly(g, [[-180, 0], [-104, -106], [-78, -110], [-48, -256], [48, -256], [76, -142], [100, -132], [180, 0]], "#5a3830"); poly(g, [[6, -256], [48, -256], [76, -142], [100, -132], [180, 0], [48, 0]], "#38201c", null); oval(g, 0, -256, 48, 13, "#ffb02e", INK, 3.5); for (const pts of [[[-26, -252], [-38, -184], [-66, -130], [-60, -62], [-92, 0]], [[16, -250], [30, -170], [18, -104], [56, -52], [62, 0]], [[40, -250], [66, -196], [96, -136], [128, -66]]]) { line(g, pts, "#ff5a14", 17); line(g, pts, "#ffd24a", 6); } poly(g, [[-180, 0], [-104, -106], [-78, -110], [-48, -256], [48, -256], [76, -142], [100, -132], [180, 0]], null); for (const [x, y, r] of [[-72, -320, 9], [58, -346, 7], [92, -296, 11]]) { glow(g, x, y, 28, "rgba(255,140,40,.9)"); dot(g, x, y, r, "#ffcf3f"); } },
            (g) => { rect(g, -50, -232, 100, 232, "#6a4a40"); rect(g, -64, -258, 128, 34, "#7a584a"); for (const x of [-22, 22]) { glow(g, x, -178, 34, "rgba(255,140,40,.95)"); poly(g, [[x - 16, -188], [x + 16, -178], [x - 12, -168]], "#ffb02e"); } poly(g, [[-9, -174], [14, -122], [-14, -122]], "#5a3c34"); rect(g, -32, -100, 64, 30, "#1a0c0a"); for (let x = -28; x < 24; x += 17) poly(g, [[x, -100], [x + 8, -86], [x + 16, -100]], "#f4e8d0", null); for (const y of [-52, -26]) line(g, [[-40, y], [40, y]], "#3a2420", 7); poly(g, [[-64, -258], [-34, -300], [0, -266], [34, -300], [64, -258]], "#c8503a"); },
            (g) => { for (const [x, w, h] of [[-62, 40, 142], [4, 56, 222], [66, 36, 116]]) { glow(g, x, -h * 0.5, 66, "rgba(255,110,30,.45)"); poly(g, [[x - w, 0], [x - w * 0.7, -h * 0.72], [x, -h], [x + w * 0.75, -h * 0.6], [x + w, 0]], "#33222c"); poly(g, [[x, -h], [x + w * 0.75, -h * 0.6], [x + w, 0], [x + w * 0.16, 0]], "#1e121c", null); line(g, [[x, -h], [x - w * 0.14, -h * 0.5], [x + w * 0.1, 0]], "#ff7a1f", 4); } }
        ],
        space: [
            (g) => { glow(g, 0, -20, 100, "rgba(255,150,60,.8)"); for (const s of [-1, 1]) poly(g, [[s * 40, -142], [s * 106, -40], [s * 96, -8], [s * 38, -62]], "#e2483c"); g.fillStyle = "#f4f6ff"; g.beginPath(); g.moveTo(-48, -50); g.bezierCurveTo(-68, -180, -44, -296, 0, -352); g.bezierCurveTo(44, -296, 68, -180, 48, -50); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = "rgba(60,60,130,.22)"; g.fillRect(12, -360, 70, 320); g.fillStyle = "#e2483c"; g.fillRect(-70, -360, 140, 66); g.restore(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-48, -50); g.bezierCurveTo(-68, -180, -44, -296, 0, -352); g.bezierCurveTo(44, -296, 68, -180, 48, -50); g.closePath(); g.stroke(); oval(g, 0, -214, 29, 29, "#6bd0ff", "#4a5278", 9); oval(g, -9, -224, 8, 5, "rgba(255,255,255,.85)", null, 0, -0.7); rect(g, -32, -50, 64, 20, "#7a82a8"); g.fillStyle = "#ffb02e"; g.beginPath(); g.moveTo(-26, -30); g.quadraticCurveTo(-20, 10, 0, 24); g.quadraticCurveTo(20, 10, 26, -30); g.fill(); },
            (g) => { line(g, [[0, 0], [0, -74]], INK, 14); line(g, [[0, 0], [0, -74]], "#aab4d8", 8); poly(g, [[-62, 0], [-18, -50], [18, -50], [62, 0]], "#7a82a8"); g.save(); g.translate(0, -150); g.rotate(-0.55); g.fillStyle = "#e8ecff"; g.beginPath(); g.ellipse(0, 0, 118, 76, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); oval(g, 0, 0, 118, 24, "#b8c0e8", INK, 4); line(g, [[0, 0], [0, -92]], INK, 6); glow(g, 0, -96, 36, "rgba(255,224,102,.95)"); dot(g, 0, -96, 11, "#ffe066"); g.restore(); },
            (g) => { glow(g, 0, -214, 150, "rgba(177,140,255,.55)"); const gr = g.createRadialGradient(-32, -248, 8, 0, -214, 90); gr.addColorStop(0, "#ffd9a8"); gr.addColorStop(1, "#c9507a"); g.fillStyle = gr; g.beginPath(); g.arc(0, -214, 84, 0, TAU); g.fill(); g.save(); g.clip(); for (const y of [-250, -212, -174]) oval(g, 0, y, 100, 11, "rgba(255,240,210,.4)", null, 0, -0.2); g.restore(); oval(g, 0, -214, 84, 84, null, INK, 4); g.strokeStyle = "#ffe066"; g.lineWidth = 9; g.beginPath(); g.ellipse(0, -214, 142, 32, -0.3, -0.35, Math.PI + 0.35); g.stroke(); line(g, [[0, -126], [0, -14]], "rgba(177,140,255,.6)", 4, [6, 12]); oval(g, 0, -4, 52, 12, "rgba(177,140,255,.7)"); }
        ],
        rift: [
            (g) => { glow(g, 0, -190, 190, "rgba(255,214,130,.6)"); for (const x of [-104, 104]) { rect(g, x - 28, -252, 56, 252, "#d9d0ee"); rect(g, x + 4, -252, 24, 252, "rgba(60,30,110,.22)", null); for (const dx of [-12, 8]) line(g, [[x + dx, -240], [x + dx, -22]], "#8a7cae", 4); rect(g, x - 38, -22, 76, 22, "#e8c66a"); rect(g, x - 38, -270, 76, 20, "#e8c66a"); } g.strokeStyle = INK; g.lineWidth = 36; g.beginPath(); g.arc(0, -268, 104, Math.PI, Math.PI * 1.4); g.stroke(); g.beginPath(); g.arc(0, -268, 104, Math.PI * 1.58, TAU); g.stroke(); g.strokeStyle = "#d9d0ee"; g.lineWidth = 29; g.beginPath(); g.arc(0, -268, 104, Math.PI, Math.PI * 1.4); g.stroke(); g.beginPath(); g.arc(0, -268, 104, Math.PI * 1.58, TAU); g.stroke(); line(g, [[8, -396], [-20, -306], [14, -240], [-14, -150], [4, -66]], "rgba(255,225,150,.55)", 26); line(g, [[8, -396], [-20, -306], [14, -240], [-14, -150], [4, -66]], "#fffbe6", 7); },
            (g) => { glow(g, 0, -150, 140, "rgba(155,107,255,.6)"); poly(g, [[0, -296], [58, -172], [0, -38], [-58, -172]], "#cfc0ff"); poly(g, [[0, -296], [58, -172], [0, -38], [6, -172]], "#9b7ae0", null); line(g, [[-58, -172], [6, -172], [58, -172]], INK_SOFT, 3); poly(g, [[0, -296], [58, -172], [0, -38], [-58, -172]], null); oval(g, 0, -172, 108, 28, null, "#e8c66a", 7, -0.25); for (const [x, y] of [[-96, -96], [88, -250]]) poly(g, [[x, y - 34], [x + 17, y], [x, y + 34], [x - 17, y]], "#b8a4f0"); oval(g, 0, -4, 54, 13, "rgba(20,8,50,.6)", "#e8c66a", 3); },
            (g) => { for (const [x, h] of [[-62, 196], [14, 122], [80, 244]]) { rect(g, x - 24, -h, 48, h, "#d9d0ee"); poly(g, [[x - 24, -h], [x - 8, -h - 26], [x + 4, -h - 6], [x + 24, -h - 32], [x + 24, -h]], "#d9d0ee"); rect(g, x + 4, -h, 20, h, "rgba(60,30,110,.22)", null); for (const dx of [-10, 8]) line(g, [[x + dx, -h + 12], [x + dx, -20]], "#8a7cae", 4); rect(g, x - 32, -18, 64, 18, "#e8c66a"); } line(g, [[-62, -150], [-20, -92], [14, -112]], "#caa45a", 6, [10, 8]); }
        ],
        hollow: [
            (g, T) => { glow(g, 0, -170, 180, "rgba(125,255,212,.4)"); for (const [x, y, r, h] of [[0, -232, 138, 232], [-110, -106, 64, 106], [108, -128, 70, 128]]) { poly(g, [[x - r * 0.24, 0], [x - r * 0.16, y], [x + r * 0.16, y], [x + r * 0.3, 0]], "#e8dcc8"); g.fillStyle = x ? "#2f9e7a" : "#d9704a"; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r, y - r * 1.12, x + r, y - r * 1.12, x + r, y); g.quadraticCurveTo(x, y + r * 0.24, x - r, y); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); for (let k = 0; k < 8; k++) { const dx = (T.R() - 0.5) * r * 1.4; oval(g, x + dx, y - r * 0.2 - T.R() * r * 0.42, r * 0.1, r * 0.075, "#fff2d8"); } } rect(g, -20, -72, 40, 72, "#6a4a2a"); oval(g, 0, -134, 19, 19, "#ffe28a", INK, 3.5); glow(g, 0, -134, 44, "rgba(255,226,138,.8)"); },
            (g) => { trunk(g, 74, 132, "#6a4224"); oval(g, 0, -134, 42, 16, "#e6bd83", INK, 4); oval(g, 0, -134, 23, 8, null, "#6e4429", 3); g.fillStyle = "#2c1608"; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-28, -42); g.arc(0, -42, 28, Math.PI, TAU); g.lineTo(28, 0); g.closePath(); g.fill(); g.strokeStyle = "#ffd27a"; g.lineWidth = 5; g.stroke(); line(g, [[52, -96], [108, -144], [104, -184]], "#6a4224", 12); glow(g, 104, -212, 50, "rgba(255,214,120,.9)"); rect(g, 88, -210, 32, 40, "#ffe9a8"); },
            (g, T) => { for (const [x, h, c] of [[-60, 156, "#7dffd4"], [8, 232, "#9ff0ff"], [70, 118, "#ffd36b"]] as any[]) { line(g, [[x, 0], [x - 8, -h * 0.6], [x + 6, -h]], "#3f7a34", 9); glow(g, x + 6, -h, 70, c + "aa"); g.fillStyle = c; g.beginPath(); g.moveTo(x - 30, -h + 24); g.quadraticCurveTo(x + 6, -h - 62, x + 42, -h + 24); g.quadraticCurveTo(x + 6, -h + 6, x - 30, -h + 24); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); for (let k = 0; k < 3; k++) dot(g, x - 12 + k * 18, -h + 34 + (k % 2) * 14, 5, c); } }
        ],
        atlantis: [
            (g) => { for (let k = 0; k < 3; k++) rect(g, -150 + k * 16, -(k + 1) * 18, 300 - k * 32, 18, "#e2edf4"); for (let x = -102; x <= 102; x += 51) { rect(g, x - 13, -212, 26, 158, "#f4f9fc"); line(g, [[x - 4, -206], [x - 4, -60]], "#9bb8c8", 3); line(g, [[x + 6, -206], [x + 6, -60]], "#9bb8c8", 3); rect(g, x - 19, -222, 38, 12, "#d9a93a"); } rect(g, -132, -244, 264, 22, "#e2edf4"); poly(g, [[-142, -244], [0, -322], [142, -244]], "#f4f9fc"); oval(g, 0, -272, 19, 19, "#2f8fb8", "#d9a93a", 6); line(g, [[0, -322], [0, -368]], "#d9a93a", 6); line(g, [[-22, -352], [-22, -374]], "#d9a93a", 5); line(g, [[22, -352], [22, -374]], "#d9a93a", 5); line(g, [[-22, -352], [22, -352]], "#d9a93a", 5); },
            (g) => { rect(g, -70, -114, 140, 114, "#e2edf4"); g.fillStyle = "#2f9fc7"; g.beginPath(); g.arc(0, -114, 82, Math.PI, TAU); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); for (const r of [54, 26]) { g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -114, r, 82, 0, Math.PI, TAU); g.stroke(); } dot(g, 0, -204, 12, "#d9a93a"); g.fillStyle = "#12466a"; g.beginPath(); g.moveTo(-24, 0); g.lineTo(-24, -52); g.arc(0, -52, 24, Math.PI, TAU); g.lineTo(24, 0); g.closePath(); g.fill(); g.strokeStyle = "#d9a93a"; g.lineWidth = 5; g.stroke(); for (const [x, y] of [[96, -170], [112, -212], [100, -248]]) oval(g, x, y, 11, 11, "rgba(255,255,255,.25)", "#fff", 3); },
            (g) => { for (const [x, c, h] of [[-70, "#ff7a8a", 190], [16, "#ffb04d", 250], [84, "#b98cff", 150]] as any[]) { const br = (x0, y0, a, l, w, d) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; line(g, [[x0, y0], [x1, y1]], INK, w + 5); line(g, [[x0, y0], [x1, y1]], c, w); if (d < 2) { br(x1, y1, a - 0.55, l * 0.72, w * 0.7, d + 1); br(x1, y1, a + 0.5, l * 0.68, w * 0.7, d + 1); } else dot(g, x1, y1, w * 0.8, c); }; br(x, 0, -Math.PI / 2, h * 0.42, 19, 0); } }
        ],
        dunes: [
            (g) => { rect(g, -86, -186, 172, 186, "#b0753a"); rect(g, -86, -186, 62, 186, "rgba(255,225,165,.25)", null); rect(g, -106, -220, 212, 34, "#9a6530"); poly(g, [[-70, -220], [-44, -308], [44, -308], [70, -220]], "#c68a48"); oval(g, 0, -262, 28, 28, "#2f8f9d", "#ffd86a", 7); dot(g, 0, -262, 9, "#ffd86a"); g.fillStyle = "#3a2008"; g.beginPath(); g.moveTo(-36, 0); g.lineTo(-36, -76); g.arc(0, -76, 36, Math.PI, TAU); g.lineTo(36, 0); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); for (const y of [-134, -156]) for (let x = -68; x < 70; x += 27) rect(g, x, y, 13, 11, "#6a4018", null); g.fillStyle = "rgba(240,196,120,.96)"; g.beginPath(); g.moveTo(-150, 2); g.quadraticCurveTo(-74, -66, 4, -8); g.quadraticCurveTo(84, -44, 152, 2); g.closePath(); g.fill(); },
            (g) => { for (let k = 0; k < 4; k++) { const x = -96 + k * 64, h = 150 + Math.sin((k + 1) * 0.8) * 90; g.strokeStyle = INK; g.lineWidth = 26 - k * 2; g.lineCap = "round"; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x - 52, -h * 0.7, x + 20, -h); g.stroke(); g.strokeStyle = "#f6ecd8"; g.lineWidth = 19 - k * 2; g.stroke(); } oval(g, 8, -4, 150, 16, "rgba(233,184,110,.95)"); },
            (g) => { poly(g, [[-40, 0], [-28, -262], [0, -304], [28, -262], [40, 0]], "#c68a48"); poly(g, [[0, -304], [28, -262], [40, 0], [4, 0]], "#9a6530", null); poly(g, [[-28, -262], [0, -304], [28, -262]], "#ffd86a"); for (let y = -228; y < -30; y += 44) { oval(g, 0, y, 11, 8, null, "#4a2a10", 3.5); line(g, [[-10, y + 18], [10, y + 18]], "#4a2a10", 4); } rect(g, -62, -20, 124, 20, "#a8702e"); }
        ],
        cave: [
            (g) => { glow(g, 0, -130, 190, "rgba(255,110,30,.5)"); for (const [x, w, h, c] of [[-84, 38, 190, "#6a4aa8"], [86, 34, 160, "#8a3a5a"], [0, 62, 330, "#4a3478"], [-40, 24, 120, "#a8582e"], [48, 28, 134, "#6a4aa8"]] as any[]) { poly(g, [[x - w, 0], [x - w * 0.8, -h * 0.76], [x + w * 0.12, -h], [x + w * 0.86, -h * 0.7], [x + w, 0]], c); poly(g, [[x + w * 0.12, -h], [x + w * 0.86, -h * 0.7], [x + w, 0], [x + w * 0.24, 0]], "rgba(15,0,30,.42)", null); line(g, [[x - w * 0.48, -h * 0.66], [x - w * 0.52, -h * 0.16]], "rgba(255,235,255,.65)", 5); } },
            (g) => { g.fillStyle = "#3a2420"; g.beginPath(); g.moveTo(-152, 0); g.bezierCurveTo(-150, -290, 150, -290, 152, 0); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); glow(g, 0, -60, 96, "rgba(255,150,40,.95)"); g.fillStyle = "#140604"; g.beginPath(); g.moveTo(-76, 0); g.bezierCurveTo(-76, -156, 76, -156, 76, 0); g.closePath(); g.fill(); g.strokeStyle = "#ff7a1f"; g.lineWidth = 6; g.stroke(); for (const x of [-48, -16, 18, 46]) poly(g, [[x - 11, -104 + Math.abs(x) * 0.5], [x + 11, -104 + Math.abs(x) * 0.5], [x, -62 + Math.abs(x) * 0.5]], "#5a3a30"); for (const x of [-26, 26]) { glow(g, x, -48, 22, "rgba(255,220,80,.9)"); oval(g, x, -48, 9, 6, "#ffe066"); } },
            (g) => { for (const [x, h] of [[-66, 152], [0, 222], [64, 118]]) { poly(g, [[x - 36, 0], [x - 8, -h * 0.55], [x, -h], [x + 11, -h * 0.5], [x + 34, 0]], "#5a3a32"); poly(g, [[x, -h], [x + 11, -h * 0.5], [x + 34, 0], [x + 4, 0]], "#33201c", null); glow(g, x, -h, 26, "rgba(255,140,40,.8)"); } oval(g, 0, -4, 112, 19, "#ff6a14", INK, 3); oval(g, -20, -6, 44, 7, "#ffd24a"); }
        ]
    };
    // a fourth landmark for every world, smaller than the first three (they stand in the roomiest places left over)
    const EXTRA = {
        paper: g => { g.save(); g.rotate(-0.12); rect(g, -60, -62, 120, 62, "#f7a8b8"); rect(g, -60, -62, 40, 62, "#4a6fd6"); g.restore(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(70, -52, 16, 40, 0.2, 0, TAU); g.stroke(); g.strokeStyle = "#c0c6d4"; g.lineWidth = 4; g.stroke(); },
        garden: g => { rect(g, -6, -170, 12, 170, "#8a5a2a"); line(g, [[-70, -128], [70, -128]], "#8a5a2a", 12); poly(g, [[-26, -128], [26, -128], [18, -64], [-18, -64]], "#e2b84a"); oval(g, 0, -158, 22, 22, "#f0d890", INK, 3); poly(g, [[-30, -168], [30, -168], [14, -206], [-14, -206]], "#6a4a2a"); for (const s of [-1, 1]) line(g, [[s * 70, -128], [s * 84, -112]], "#e2b84a", 6); },
        squirrel: g => { for (const [x, y] of [[-46, 0], [46, 0], [0, -46]]) { oval(g, x, y - 22, 46, 22, "#a8662a", INK, 3); oval(g, x + 30, y - 22, 12, 20, "#d9a56a", INK, 2.4); } },
        candy: g => { for (let k = 0; k < 4; k++) { const w = 74 - k * 14, y = -k * 52; poly(g, [[-w, y], [-w * 0.8, y - 56], [w * 0.8, y - 56], [w, y]], ["#ff6fb5", "#ffd23f", "#7ad04a", "#6fb8ff"][k]); oval(g, -w * 0.3, y - 36, 8, 12, "rgba(255,255,255,.55)"); } },
        ocean: g => { rect(g, -70, -50, 140, 50, "#f0d89a"); for (const x of [-60, 0, 60]) { rect(g, x - 22, -110, 44, 60, "#f6e2ae"); poly(g, [[x - 26, -110], [x, -150], [x + 26, -110]], "#e2573f"); } line(g, [[0, -150], [0, -190]], INK, 3); poly(g, [[0, -190], [28, -180], [0, -170]], "#ffd23f", INK, 2); },
        snow: g => { for (const [x, h, w] of [[-44, 120, 26], [0, 190, 34], [46, 100, 24]]) { poly(g, [[x - w, 0], [x - w * 0.4, -h], [x + w * 0.5, -h + 14], [x + w, 0]], "#bfe2fa", "#3f6fa8", 3); poly(g, [[x - w * 0.4, -h], [x + w * 0.5, -h + 14], [x + w * 0.1, -h * 0.4]], "rgba(255,255,255,.7)", null); } },
        rain: g => { for (const x of [-44, 44]) line(g, [[x, 0], [x, -150]], "#6d7d91", 10); oval(g, 0, -176, 78, 40, "#8a98ac", INK, 4); rect(g, -80, -160, 160, 18, "#6d7d91"); for (let k = 0; k < 6; k++) line(g, [[-60 + k * 24, -124], [-64 + k * 24, -86]], "rgba(190,220,255,.8)", 3); },
        sky: g => { rect(g, -5, -180, 10, 180, "#fff", INK, 3); poly(g, [[-5, -180], [64, -170], [-5, -150]], "#ff7a59", INK, 3); poly(g, [[-5, -146], [48, -136], [-5, -118]], "#ffd23f", INK, 3); oval(g, 0, 0, 40, 12, "rgba(255,255,255,.9)"); },
        desert: g => { rect(g, -20, -170, 40, 170, "#5ea05a", INK, 4); for (const [s, y] of [[-1, -90], [1, -120]]) { rect(g, s * 20 - (s < 0 ? 44 : 0), y, 44, 18, "#5ea05a", INK, 4); rect(g, s * 54 - (s < 0 ? 0 : 20), y - 54, 20, 62, "#5ea05a", INK, 4); } oval(g, 0, -176, 8, 5, "#ff6fb5"); },
        carnival: g => { oval(g, 0, 0, 96, 22, "#e2483c", INK, 4); rect(g, -6, -120, 12, 120, "#ffd23f", INK, 3); poly(g, [[-104, -118], [0, -170], [104, -118]], "#e2483c", INK, 4); for (const x of [-60, -20, 20, 60]) { line(g, [[x, -118], [x, -24]], "#c9a66b", 4); oval(g, x, -52, 18, 12, "#fff", INK, 2.4); } },
        arcade: g => { rect(g, -50, -30, 100, 30, "#4a1a8a", "#2bf0ff", 4); rect(g, -8, -150, 16, 120, "#ccd", INK, 3); dot(g, 0, -168, 28, "#ff2bd6"); oval(g, -9, -178, 9, 7, "rgba(255,255,255,.6)"); dot(g, -32, -16, 8, "#ffd23f"); dot(g, 32, -16, 8, "#2bf0ff"); },
        overdrive: g => { poly(g, [[-26, 0], [-12, -200], [12, -200], [26, 0]], "#2a0712", "#ff2a4d", 4); for (let k = 1; k < 5; k++) { g.strokeStyle = "#f6ff3a"; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -k * 40, 44 - k * 4, 12, 0, 0, TAU); g.stroke(); } glow(g, 0, -204, 60, "rgba(246,255,58,.55)"); },
        robot: g => { rect(g, -8, -180, 16, 180, "#a8b0bc", INK, 3); g.save(); g.translate(0, -180); g.rotate(-0.5); oval(g, 0, -22, 62, 24, "#d0d6de", INK, 4); line(g, [[0, 0], [0, -22]], INK, 5); g.restore(); rect(g, -40, -26, 80, 26, "#7a8494", INK, 4); dot(g, 0, -190, 7, "#ff2a4d"); },
        library: g => { oval(g, 0, -8, 56, 22, "#2c2438", INK, 4); rect(g, -40, -52, 80, 46, "#2c2438", INK, 4); poly(g, [[10, -52], [100, -170], [92, -178], [-4, -62]], "#f6efe0", INK, 3); poly(g, [[100, -170], [92, -178], [112, -204], [118, -188]], "#e2483c", INK, 2.4); },
        volcano: g => { for (const [x, h, w] of [[-52, 120, 22], [0, 190, 30], [50, 100, 20]]) { poly(g, [[x - w, 0], [x - 4, -h], [x + 4, -h + 8], [x + w, 0]], "#2a1c1c", INK, 3); line(g, [[x, -h + 14], [x + 4, -h * 0.5], [x - 2, -8]], "#ff8a2a", 4); } },
        space: g => { oval(g, 0, 0, 70, 16, "#4a4f72", INK, 4); g.beginPath(); g.moveTo(-60, 0); g.arc(0, 0, 60, Math.PI, TAU); g.closePath(); g.fillStyle = "#c8cde6"; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); rect(g, -9, -62, 18, 62, "#151b40", INK, 3); line(g, [[0, -62], [34, -100]], "#aab0d6", 14); },
        rift: g => { poly(g, [[-22, 0], [-14, -190], [0, -230], [14, -190], [22, 0]], "#cfc4ff", "#fff3b0", 3); g.strokeStyle = "#ffd06b"; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -130, 56, 14, -0.2, 0, TAU); g.stroke(); glow(g, 0, -130, 80, "rgba(255,208,107,.35)"); },
        hollow: g => { g.strokeStyle = "#5a3418"; g.lineWidth = 30; g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(-76, -170, 0, -150); g.quadraticCurveTo(76, -170, 70, 0); g.stroke(); g.strokeStyle = "#7a4a24"; g.lineWidth = 16; g.stroke(); for (const x of [-40, 0, 40]) { glow(g, x, -140 + Math.abs(x) * 0.4, 26, "rgba(120,255,200,.55)"); dot(g, x, -140 + Math.abs(x) * 0.4, 5, "#d6fff0"); } },
        atlantis: g => { rect(g, -14, -130, 28, 130, "#d9e6ee", INK, 4); rect(g, -34, -140, 68, 16, "#d9a93a", INK, 4); line(g, [[0, -140], [0, -230]], "#d9a93a", 10); for (const x of [-24, 24]) line(g, [[x, -190], [x, -226]], "#d9a93a", 8); line(g, [[-24, -190], [24, -190]], "#d9a93a", 8); },
        dunes: g => { rect(g, -50, -60, 40, 60, "#d9a95a", INK, 4); rect(g, -56, -72, 52, 14, "#e8be72", INK, 4); g.save(); g.rotate(1.3); rect(g, 10, -108, 36, 120, "#d9a95a", INK, 4); g.restore(); oval(g, 70, -20, 26, 20, "#d9a95a", INK, 4); },
        cave: g => { rect(g, -70, -4, 140, 8, "#8a6a5a", INK, 3); rect(g, -50, -54, 100, 46, "#6a5a52", INK, 4); for (const x of [-30, 30]) { dot(g, x, 0, 14, "#2a1a14"); } for (let k = 0; k < 4; k++) poly(g, [[-36 + k * 22, -54], [-30 + k * 22, -84 - (k % 2) * 10], [-22 + k * 22, -54]], k % 2 ? "#b18cff" : "#6fe0ff", INK, 2, true); }
    };
    function landmark(job, m) {
        const T = tools({ ...job, seed: job.seed + 900 + m.kind }), c = T.canvas(400, 440), g = c.getContext("2d");
        g.translate(200, 416); g.lineJoin = "round"; g.lineCap = "round";
        const list = [...(MARKS[job.world] || MARKS.paper), ...(EXTRA[job.world] ? [EXTRA[job.world]] : [])];
        list[m.kind % list.length](g, T);
        return c;
    }

    function paint(job) { return { top: ground(job), under: under(job), marks: job.marks.map(m => landmark(job, m)) }; }

    if (worker) {
        self.onmessage = e => {
            const { id, ...job } = e.data;
            try {
                const out = paint(job), top = out.top.transferToImageBitmap(), below = out.under.transferToImageBitmap(), marks = out.marks.map(c => c.transferToImageBitmap());
                (self as any).postMessage({ id, top, under: below, marks }, [top, below, ...marks]);
            } catch (err) { self.postMessage({ id, error: String(err && err.stack || err) }); }
        };
    } else {
        (window as any).IslePaint = { layout, paint };
    }
})();
