// The painted covers a boss lays over your board: snow, sand and confetti heaps, clouds, crumpled folds, gum, the ink
// blot, flood water, rain, dripping honey, barnacles, sinkholes, stone columns, lava and live coals. Each is painted once, the first time a fight needs them, and handed to
// the stylesheet as an image on the puzzle screen (campaign.css reads --art-...).
export const CoverArt = (() => {
    const TAU = Math.PI * 2;
    let done = false;
    function seeded(n: number) { let s = n; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
    function paint(w: number, h: number, seed: number, draw) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        g.lineJoin = g.lineCap = "round";
        draw(g, seeded(seed));
        return `url("${c.toDataURL()}")`;
    }
    const lin = (g, x0: number, y0: number, x1: number, y1: number, stops: (string | number)[][]) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const rad = (g, x: number, y: number, r0: number, r1: number, stops: (string | number)[][]) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fillStyle = fill; g.fill(); };
    const line = (g: CanvasRenderingContext2D, pts: number[][], style: string, w: number) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = style; g.lineWidth = w; g.stroke(); };
    const poly = (g: CanvasRenderingContext2D, pts: number[][], fill: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
    function sparkle(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) { line(g, [[x - r, y], [x + r, y]], c, 1.4); line(g, [[x, y - r], [x, y + r]], c, 1.4); dot(g, x, y, r * 0.28, c); }

    // a square heaped over: a drift with a lumpy skyline filling the square. tones: light, middle, shade
    function heap(seed: number, tones: string[], grit: string[]) {
        return paint(128, 128, seed, (g: CanvasRenderingContext2D, R: () => number) => {
            g.fillStyle = lin(g, 0, 0, 0, 128, [[0, tones[1]], [1, tones[2]]]);
            g.fillRect(0, 0, 128, 128);
            for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
                const x = i * 25 + R() * 20 - 4, y = 14 + row * 33 + R() * 14, r = 16 + R() * 12;
                dot(g, x + 3, y + 5, r, "rgba(60,60,110,.13)");
                dot(g, x, y, r, rad(g, x - r * 0.35, y - r * 0.45, 2, r * 1.2, [[0, tones[0]], [0.7, tones[1]], [1, tones[2]]]));
            }
            for (let i = 0; i < 90; i++) dot(g, R() * 128, R() * 128, 0.7 + R() * 1.4, grit[i % grit.length]);
            for (let i = 0; i < 7; i++) sparkle(g, 8 + R() * 112, 8 + R() * 112, 3 + R() * 4, "rgba(255,255,255,.95)");
        });
    }
    const confetti = () => paint(128, 128, 811, (g: CanvasRenderingContext2D, R: () => number) => {
        g.fillStyle = "#fff3d6";
        g.fillRect(0, 0, 128, 128);
        const c = ["#ff4d6d", "#ffc021", "#2fb4f0", "#5fd05a", "#a96bff", "#ff8a3a"];
        for (let i = 0; i < 150; i++) {
            const x = R() * 128, y = R() * 128, a = R() * TAU;
            g.save(); g.translate(x, y); g.rotate(a);
            g.fillStyle = "rgba(60,30,60,.22)"; g.fillRect(-6, -2, 14, 8);
            g.fillStyle = c[i % c.length]; g.fillRect(-8, -4, 14, 8);
            g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(-8, -4, 14, 2.6);
            g.restore();
        }
        for (let i = 0; i < 6; i++) { g.beginPath(); const x = R() * 100, y = R() * 100; g.moveTo(x, y); g.bezierCurveTo(x + 40, y - 14, x - 6, y + 34, x + 34, y + 30); g.strokeStyle = c[(i + 2) % c.length]; g.lineWidth = 3.5; g.stroke(); }
    });
    const cloud = () => paint(160, 160, 97, (g: CanvasRenderingContext2D, R: () => number) => {
        const puffs = [[80, 80, 48], [42, 92, 32], [118, 92, 32], [56, 56, 32], [106, 54, 34], [80, 108, 36], [34, 66, 22], [128, 68, 22]];
        for (const [x, y, r] of puffs) dot(g, x, y + 8, r, "#9fb6d8");
        for (const [x, y, r] of puffs) dot(g, x, y, r, rad(g, x - r * 0.35, y - r * 0.45, 2, r * 1.15, [[0, "#ffffff"], [0.65, "#eaf2fd"], [1, "#b9cdea"]]));
        for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r * 0.86, Math.PI * 1.1, Math.PI * 1.6); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3; g.stroke(); }
    });
    const fold = () => paint(128, 128, 53, (g: CanvasRenderingContext2D, R: () => number) => {
        g.fillStyle = "#d8d1c2";
        g.fillRect(0, 0, 128, 128);
        const hub = [52 + R() * 24, 52 + R() * 24], rim = [[0, 0], [46, 0], [96, 0], [128, 0], [128, 54], [128, 128], [70, 128], [0, 128], [0, 74]];
        rim.forEach((p, i) => {
            const q = rim[(i + 1) % rim.length], tone = ["#f4efe3", "#b9b09c", "#e2dbcb", "#9d9481", "#eee8da"][i % 5];
            poly(g, [hub, p, q], lin(g, p[0], p[1], q[0], q[1], [[0, tone], [1, "#cfc7b5"]]));
            line(g, [hub, p], "rgba(90,78,60,.55)", 2); line(g, [[hub[0] + 2, hub[1] + 2], [p[0] + 2, p[1] + 2]], "rgba(255,255,255,.6)", 1.2);
        });
        for (let y = 12; y < 128; y += 20) line(g, [[0, y + R() * 8], [128, y - 6 + R() * 8]], "rgba(80,120,200,.22)", 1.4);
    });
    const gum = () => paint(128, 128, 29, (g: CanvasRenderingContext2D, R: () => number) => {
        g.fillStyle = "rgba(255,120,190,.82)";
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 12; i++) { const x = R() * 128, y = R() * 128; line(g, [[x, y], [64 + (x - 64) * 0.4, 64 + (y - 64) * 0.4]], "rgba(255,200,230,.75)", 3 + R() * 6); }
        dot(g, 64, 64, 46, rad(g, 46, 42, 3, 62, [[0, "#ffe0f1"], [0.35, "#ff86c4"], [0.85, "#e8459a"], [1, "#a8206a"]]));
        g.beginPath(); g.arc(64, 64, 46, 0, TAU); g.strokeStyle = "rgba(120,10,70,.8)"; g.lineWidth = 3; g.stroke();
        g.beginPath(); g.arc(64, 64, 35, Math.PI * 1.05, Math.PI * 1.5); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 8; g.stroke();
        dot(g, 88, 44, 4.5, "#ffffff"); dot(g, 78, 92, 7, "rgba(255,255,255,.25)");
    });
    // a great splash of ink: a ragged pool, thrown arms and drops, wet and shining
    const blot = () => paint(480, 440, 1213, (g: CanvasRenderingContext2D, R: () => number) => {
        const ink = "#17102a", cx = 240, cy = 220;
        for (let i = 0; i < 26; i++) {
            const a = R() * TAU, d = 120 + R() * 95, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9, r = 3 + R() * 13;
            if (i < 12) line(g, [[cx + Math.cos(a) * 90, cy + Math.sin(a) * 82], [x, y]], ink, r * 0.75);
            dot(g, x, y, r, ink);
            dot(g, x - r * 0.3, y - r * 0.35, r * 0.24, "rgba(180,160,255,.75)");
        }
        const edge = Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU, k = i % 2 ? 1.02 + R() * 0.2 : 0.88 + R() * 0.1; return [cx + Math.cos(a) * 150 * k, cy + Math.sin(a) * 136 * k]; });
        g.beginPath();
        edge.forEach((p, i) => { const n = edge[(i + 1) % edge.length], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; if (!i) { const l = edge[edge.length - 1]; g.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } g.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
        g.closePath();
        g.fillStyle = rad(g, cx - 50, cy - 60, 10, 220, [[0, "#3c2c68"], [0.45, "#221840"], [1, ink]]); g.fill();
        g.strokeStyle = "#0a0614"; g.lineWidth = 5; g.stroke();
        for (let i = 0; i < 6; i++) { const x = 140 + R() * 200, len = 30 + R() * 80; line(g, [[x, 300], [x, 300 + len]], ink, 7 + R() * 7); dot(g, x, 302 + len, 7 + R() * 6, ink); }
        g.beginPath(); g.ellipse(cx - 48, cy - 58, 66, 38, -0.55, Math.PI * 0.95, Math.PI * 1.75); g.strokeStyle = "rgba(205,190,255,.85)"; g.lineWidth = 13; g.stroke();
        dot(g, cx - 92, cy - 26, 8, "rgba(230,220,255,.85)"); dot(g, cx + 70, cy + 52, 17, "rgba(140,120,220,.28)"); dot(g, cx + 64, cy + 46, 5, "rgba(235,228,255,.8)");
    });
    // the surface of the flood: a rolling crest with foam, the same at both ends so it repeats
    const waves = () => paint(480, 60, 71, (g: CanvasRenderingContext2D, R: () => number) => {
        const crest = (x: number, lift: number, amp: number) => lift + Math.sin((x / 480) * TAU * 3) * amp + Math.sin((x / 480) * TAU * 7) * amp * 0.35;
        const body = (lift: number, amp: number, fill: string) => { g.beginPath(); g.moveTo(0, 60); for (let x = 0; x <= 480; x += 6) g.lineTo(x, crest(x, lift, amp)); g.lineTo(480, 60); g.closePath(); g.fillStyle = fill; g.fill(); };
        body(18, 9, "rgba(150,215,250,.75)");
        body(26, 7, lin(g, 0, 18, 0, 60, [[0, "rgba(70,160,225,.95)"], [1, "rgba(47,110,185,.92)"]]));
        g.beginPath(); for (let x = -4; x <= 484; x += 6) g.lineTo(x, crest(x, 26, 7)); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3.5; g.stroke();
        for (let i = 0; i < 80; i++) { const x = 8 + R() * 464, y = crest(x, 28, 7) + R() * R() * 18; dot(g, x, y, 0.8 + R() * 2.6, "rgba(255,255,255,.8)"); }
    });
    const deep = () => paint(240, 200, 17, (g: CanvasRenderingContext2D, R: () => number) => {
        for (let i = 0; i < 26; i++) { const x = R() * 200, y = R() * 180, w = 18 + R() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8, x + w, y); g.strokeStyle = "rgba(190,235,255,.22)"; g.lineWidth = 2 + R() * 2; g.stroke(); }
        for (let i = 0; i < 26; i++) { const x = 6 + R() * 228, y = 6 + R() * 188, r = 1.5 + R() * 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = "rgba(220,245,255,.6)"; g.lineWidth = 1.2; g.stroke(); dot(g, x - r * 0.3, y - r * 0.35, r * 0.25, "#fff"); }
    });
    // rain on the pane: streaks and beaded drops
    const rain = () => paint(200, 240, 313, (g: CanvasRenderingContext2D, R: () => number) => {
        for (let i = 0; i < 30; i++) { const x = R() * 220, y = R() * 200, l = 16 + R() * 34; line(g, [[x, y], [x - l * 0.24, y + l]], lin(g, x, y, x - l * 0.24, y + l, [[0, "rgba(90,140,230,0)"], [1, "rgba(90,140,230,.75)"]]), 1.2 + R() * 1.6); }
        for (let i = 0; i < 13; i++) {
            const x = 12 + R() * 176, y = 12 + R() * 216, r = 2.6 + R() * 4;
            g.beginPath(); g.moveTo(x, y - r * 2); g.quadraticCurveTo(x + r * 1.25, y, x, y + r); g.quadraticCurveTo(x - r * 1.25, y, x, y - r * 2);
            g.fillStyle = "rgba(130,180,245,.5)"; g.fill(); g.strokeStyle = "rgba(50,90,170,.55)"; g.lineWidth = 1; g.stroke();
            dot(g, x - r * 0.3, y - r * 0.1, r * 0.3, "rgba(255,255,255,.95)");
        }
    });
    // honey running down from the top edge, the same at both ends so it repeats
    const honey = () => paint(360, 200, 223, (g: CanvasRenderingContext2D, R: () => number) => {
        const drips = [[26, 70], [74, 134], [122, 48], [170, 180], [222, 92], [268, 58], [318, 150]];
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24);
        let x = 0;
        for (const [at, len] of drips) { const w = 9 + R() * 5; g.quadraticCurveTo((x + at - w) / 2, 12 + R() * 20, at - w, 26); g.bezierCurveTo(at - w * 0.55, len * 0.5, at - w * 1.1, len, at, len + w * 0.4); g.bezierCurveTo(at + w * 1.1, len, at + w * 0.55, len * 0.5, at + w, 26); x = at + w; }
        g.quadraticCurveTo((x + 360) / 2, 14, 360, 24); g.lineTo(360, 0); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, 200, [[0, "rgba(255,196,64,.96)"], [0.5, "rgba(230,150,30,.9)"], [1, "rgba(190,112,16,.86)"]]); g.fill();
        g.strokeStyle = "rgba(128,70,8,.85)"; g.lineWidth = 2.5; g.stroke();
        for (const [at, len] of drips) { line(g, [[at - 4, 24], [at - 4, len - 16]], "rgba(255,244,200,.85)", 3); dot(g, at - 3, len - 3, 3.4, "rgba(255,250,225,.95)"); }
        line(g, [[6, 8], [354, 8]], "rgba(255,240,180,.7)", 3.5);
    });

    // a crust of barnacles: ribbed little cones with dark mouths, and a strand of weed
    const barnacle = () => paint(128, 128, 137, (g: CanvasRenderingContext2D, R: () => number) => {
        line(g, [[4, 122], [18, 104], [12, 90], [26, 76]], "rgba(60,130,90,.85)", 5);
        const shells = [[96, 100, 27], [60, 108, 19], [108, 62, 17], [76, 78, 13], [34, 114, 11], [24, 22, 14], [44, 14, 8], [116, 30, 7]];
        for (const [x, y, r] of shells) {
            g.beginPath(); g.ellipse(x + 3, y + 5, r * 1.08, r * 0.86, 0, 0, TAU); g.fillStyle = "rgba(20,40,60,.35)"; g.fill();
            const rim = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU, k = 0.86 + R() * 0.28; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.84 * k]; });
            poly(g, rim, rad(g, x - r * 0.35, y - r * 0.5, 1, r * 1.3, [[0, "#fbf6ea"], [0.55, "#c2bfae"], [1, "#6c7478"]]));
            line(g, [...rim, rim[0]], "rgba(40,50,60,.85)", 1.6);
            for (const q of rim) line(g, [q, [x + (q[0] - x) * 0.42, y - r * 0.22 + (q[1] - y) * 0.3]], "rgba(70,76,80,.55)", 1.2);
            g.beginPath(); g.ellipse(x, y - r * 0.22, r * 0.42, r * 0.27, 0, 0, TAU); g.fillStyle = "#2a2f3a"; g.fill(); g.strokeStyle = "#e9e3d2"; g.lineWidth = 2; g.stroke();
            line(g, [[x - r * 0.2, y - r * 0.24], [x, y - r * 0.12], [x + r * 0.2, y - r * 0.26]], "#d98a6a", 2);
        }
        for (let i = 0; i < 26; i++) dot(g, R() * 128, 66 + R() * 60, 0.8 + R() * 1.6, "rgba(220,235,240,.85)");
    });
    // a sinkhole: a funnel of sand sliding round into the dark
    const sink = () => paint(128, 128, 61, (g: CanvasRenderingContext2D, R: () => number) => {
        dot(g, 64, 64, 63, rad(g, 64, 64, 3, 63, [[0, "#140b04"], [0.24, "#3a220e"], [0.55, "#93602c"], [0.82, "#d9a85c"], [1, "rgba(226,184,112,0)"]]));
        for (let arm = 0; arm < 7; arm++) {
            const pts = (off: number) => Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = (arm / 7) * TAU + t * 3.1 + off, r = 61 - t * 50; return [64 + Math.cos(a) * r, 64 + Math.sin(a) * r]; });
            line(g, pts(0), "rgba(60,34,10,.55)", 3.4); line(g, pts(0.13), "rgba(255,226,170,.55)", 2);
        }
        for (let i = 0; i < 80; i++) { const a = R() * TAU, r = 14 + R() * 46; dot(g, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 0.7 + R() * 1.5, R() < 0.5 ? "rgba(255,232,180,.9)" : "rgba(70,40,14,.8)"); }
    });
    // a drum of a sandstone column, stacking on itself: fluting, a carved band and weathering, thin enough to read through
    const pillar = () => paint(128, 128, 83, (g: CanvasRenderingContext2D, R: () => number) => {
        g.fillStyle = lin(g, 0, 0, 128, 0, [[0, "rgba(120,72,30,.85)"], [0.14, "rgba(214,160,92,.62)"], [0.45, "rgba(252,224,164,.42)"], [0.82, "rgba(204,146,80,.64)"], [1, "rgba(100,58,22,.88)"]]);
        g.fillRect(0, 0, 128, 128);
        for (const x of [22, 42, 86, 106]) { line(g, [[x, 0], [x, 128]], "rgba(112,66,26,.4)", 3); line(g, [[x + 3.5, 0], [x + 3.5, 128]], "rgba(255,238,196,.55)", 2); }
        g.fillStyle = "rgba(176,116,54,.85)"; g.fillRect(0, 2, 128, 13);
        line(g, [[0, 2], [128, 2]], "rgba(255,236,190,.9)", 2.4); line(g, [[0, 16], [128, 16]], "rgba(80,44,14,.75)", 3);
        for (let x = 6; x < 128; x += 15) line(g, [[x, 12], [x, 6], [x + 8, 6], [x + 8, 10], [x + 4, 10]], "rgba(90,50,18,.8)", 1.8);
        for (let i = 0; i < 4; i++) { let x = R() * 120, y = 24 + R() * 80; const pts = [[x, y]]; for (let k = 0; k < 3; k++) pts.push([x += R() * 18 - 9, y += 6 + R() * 8]); line(g, pts, "rgba(88,48,16,.6)", 1.6); }
        for (let i = 0; i < 110; i++) dot(g, R() * 128, R() * 128, 0.6 + R() * 1.3, R() < 0.5 ? "rgba(255,238,196,.8)" : "rgba(104,62,26,.6)");
    });
    // a falling column of lava: dark plates of crust riding on the bright flow (stacks on itself)
    const lava = () => paint(128, 256, 191, (g: CanvasRenderingContext2D, R: () => number) => {
        g.fillStyle = lin(g, 0, 0, 128, 0, [[0, "#d8360a"], [0.25, "#ff8a1e"], [0.5, "#ffd45a"], [0.75, "#ff861c"], [1, "#cc2e08"]]);
        g.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 16; i++) { const x = R() * 128, y = R() * 256; for (const dy of [-256, 0, 256]) line(g, [[x, y + dy], [x + R() * 10 - 5, y + dy + 22 + R() * 36]], "rgba(255,244,170,.75)", 2 + R() * 5); }
        for (let i = 0; i < 13; i++) {
            const x = i % 2 ? 4 + R() * 40 : 84 + R() * 40, y = (i * 256) / 13 + R() * 14, r = 11 + R() * 15, k = Array.from({ length: 8 }, () => 0.65 + R() * 0.6);
            for (const dy of [-256, 0, 256]) {
                const pts = k.map((j, n) => [x + Math.cos((n / 8) * TAU) * r * j, y + dy + Math.sin((n / 8) * TAU) * r * 1.25 * j]);
                poly(g, pts, lin(g, x, y + dy - r, x, y + dy + r, [[0, "#9a2c0c"], [1, "#5e1405"]])); line(g, [...pts, pts[0]], "#ffb52e", 2.6);
            }
        }
    });
    // live coals: black lumps split with fire, and the flame standing off them
    const coal = () => paint(128, 128, 101, (g: CanvasRenderingContext2D, R: () => number) => {
        dot(g, 64, 72, 62, rad(g, 64, 78, 4, 62, [[0, "rgba(255,220,100,.95)"], [0.45, "rgba(255,104,20,.55)"], [1, "rgba(255,70,10,0)"]]));
        for (const [x, w, h, c] of [[64, 24, 66, "rgba(255,120,26,.9)"], [48, 14, 40, "rgba(255,160,40,.85)"], [82, 14, 46, "rgba(255,150,36,.85)"], [64, 12, 38, "rgba(255,236,130,.95)"]] as any[]) {
            g.beginPath(); g.moveTo(x - w, 90); g.bezierCurveTo(x - w * 1.2, 66, x + w * 0.2, 90 - h * 0.65, x - w * 0.1, 90 - h); g.bezierCurveTo(x + w * 0.5, 90 - h * 0.6, x + w * 1.4, 68, x + w, 90); g.closePath(); g.fillStyle = c; g.fill();
        }
        for (const [x, y, r] of [[42, 96, 18], [84, 98, 17], [64, 106, 20]]) {
            const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, k = 0.75 + R() * 0.45; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.72 * k]; });
            poly(g, pts, rad(g, x - 5, y - 8, 1, r * 1.2, [[0, "#6e4438"], [1, "#1d0e0c"]])); line(g, [...pts, pts[0]], "#120706", 2);
            line(g, [[x - r * 0.6, y - 2], [x - 3, y + 3], [x + 2, y - 5], [x + r * 0.6, y + 1]], "#ffb12e", 2.6); line(g, [[x - 3, y + 3], [x + 1, y + r * 0.5]], "#ff7a1e", 2);
        }
        for (let i = 0; i < 16; i++) dot(g, 24 + R() * 80, 8 + R() * 70, 1 + R() * 1.8, "rgba(255,214,96,.95)");
    });

    // paint them (once) and give them to the puzzle screen
    function use(el: HTMLElement) {
        if (done || !el) return;
        done = true;
        const art = {
            snow: heap(41, ["#ffffff", "#e9f5ff", "#bcd8f0"], ["rgba(255,255,255,.95)", "rgba(150,190,225,.5)"]),
            sand: heap(67, ["#ffe9b6", "#e8b768", "#ab7338"], ["rgba(255,240,200,.9)", "rgba(120,74,26,.55)"]),
            confetti: confetti(), cloud: cloud(), fold: fold(), gum: gum(), blot: blot(), waves: waves(), deep: deep(), rain: rain(), honey: honey(),
            barnacle: barnacle(), sink: sink(), pillar: pillar(), lava: lava(), coal: coal()
        };
        for (const [name, url] of Object.entries(art)) el.style.setProperty("--art-" + name, url);
    }
    return { use };
})();
