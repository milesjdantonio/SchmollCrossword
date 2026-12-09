// The painted props of the arenas' chaos (chaos.js): acorns, gears, snowballs, clouds, lollipops, rocks, creatures.
// Each is painted once into its own small canvas, with shading, texture and an ink edge, and then only placed, so a
// screenful of them costs no more than a screenful of dots.
export function startChaosArt() {
    const TAU = Math.PI * 2, SCALE = 1.6;
    const cache = new Map();
    const INK = "rgba(28,14,30,.82)";

    // a seeded random, so a prop looks the same every time it's painted
    function seeded(key: string) {
        let s = 7;
        for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
        return () => (s = (s * 48271) % 2147483647) / 2147483647;
    }
    // a sprite of w x h units with its middle at (0, 0)
    function make(key: string, w: number, h: number, paint) {
        let c = cache.get(key);
        if (c) return c;
        c = document.createElement("canvas");
        c.width = Math.ceil(w * SCALE);
        c.height = Math.ceil(h * SCALE);
        c.w = w;
        c.h = h;
        const g = c.getContext("2d");
        g.scale(SCALE, SCALE);
        g.translate(w / 2, h / 2);
        g.lineJoin = "round";
        g.lineCap = "round";
        paint(g, seeded(key));
        cache.set(key, c);
        return c;
    }
    // place a sprite by its middle, k times its painted size
    const put = (g: CanvasRenderingContext2D, s, x: number, y: number, k = 1, ky = k) => g.drawImage(s, x - (s.w * k) / 2, y - (s.h * ky) / 2, s.w * k, s.h * ky);

    const lin = (g, x0: number, y0: number, x1: number, y1: number, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const rad = (g, x: number, y: number, r0: number, r1: number, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const path = (g: CanvasRenderingContext2D, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    const fill = (g: CanvasRenderingContext2D, pts: number[][], style: string, ink = 0) => { path(g, pts); g.fillStyle = style; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
    const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, style: string) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fillStyle = style; g.fill(); };
    const oval = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number, style: string, ink = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fillStyle = style; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
    const line = (g: CanvasRenderingContext2D, pts: number[][], style: string, w: number) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = style; g.lineWidth = w; g.stroke(); };
    // a lumpy round outline
    const lumps = (R: () => number, r: number, n: number, jag: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = r * (1 - jag / 2 + R() * jag); return [Math.cos(a) * k, Math.sin(a) * k]; });

    const acorn = (body, cap) => make("acorn" + body + cap, 64, 80, (g: CanvasRenderingContext2D, R: () => number) => {
        g.beginPath(); g.moveTo(-21, -8); g.bezierCurveTo(-23, 18, -8, 30, 0, 36); g.bezierCurveTo(8, 30, 23, 18, 21, -8); g.closePath();
        g.fillStyle = rad(g, -9, 0, 2, 40, [[0, "#ffe0a8"], [0.25, body], [1, "#3c2010"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
        for (let i = -2; i <= 2; i++) line(g, [[i * 7, -6], [i * 5, 16], [i * 1.5, 31]], "rgba(60,28,8,.28)", 1);
        oval(g, -10, 3, 3.5, 9, 0.2, "rgba(255,255,255,.55)");
        g.beginPath(); g.ellipse(0, -9, 26, 20, 0, Math.PI, TAU); g.quadraticCurveTo(0, 1, -26, -9); g.closePath();
        g.fillStyle = lin(g, 0, -29, 0, 0, [[0, "#a8763c"], [1, cap]]); g.fill(); g.strokeStyle = INK; g.stroke();
        g.save(); g.clip();
        for (let row = 0; row < 4; row++) for (let i = -4; i <= 4; i++) { const x = i * 7 + (row % 2) * 3.5, y = -25 + row * 6.5; g.beginPath(); g.arc(x, y, 4, 0.15, Math.PI - 0.15); g.strokeStyle = "rgba(40,18,4,.6)"; g.lineWidth = 1.3; g.stroke(); dot(g, x, y + 1, 1, "rgba(255,220,160,.35)"); }
        g.restore();
        line(g, [[0, -28], [1, -35], [6, -38]], "#5b3a1a", 4);
    });

    const gumball = c => make("gum" + c, 56, 56, (g: CanvasRenderingContext2D) => {
        dot(g, 0, 0, 25, rad(g, -9, -10, 2, 34, [[0, "#ffffff"], [0.28, c], [0.82, c], [1, "#3a1440"]]));
        g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
        g.beginPath(); g.arc(0, 0, 19, 0.35, 1.9); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 3; g.stroke();
        oval(g, -10, -12, 7.5, 4.5, -0.7, "rgba(255,255,255,.92)");
        dot(g, -1, -18, 2, "rgba(255,255,255,.8)");
    });

    const paperBall = () => make("paperball", 72, 72, (g: CanvasRenderingContext2D, R: () => number) => {
        const pts = lumps(R, 31, 15, 0.3);
        fill(g, pts, rad(g, -10, -12, 4, 42, [[0, "#ffffff"], [0.6, "#e3e6ee"], [1, "#a4aac0"]]), 2.2);
        g.save(); path(g, pts); g.clip();
        for (let i = 0; i < 13; i++) {
            const a = [(R() - 0.5) * 56, (R() - 0.5) * 56], b = [a[0] + (R() - 0.5) * 30, a[1] + (R() - 0.5) * 30], c = [a[0] + (R() - 0.5) * 30, a[1] + (R() - 0.5) * 30];
            fill(g, [a, b, c], R() < 0.5 ? "rgba(90,100,140,.22)" : "rgba(255,255,255,.6)");
            line(g, [a, b], "rgba(70,78,112,.45)", 1);
        }
        for (let y = -28; y < 30; y += 9) line(g, [[-32, y + 5], [32, y - 7]], "rgba(70,110,200,.3)", 1);
        g.restore();
    });

    const iceShard = () => make("ice", 52, 92, (g: CanvasRenderingContext2D) => {
        const crystal = (x: number, y: number, w: number, h: number, a: number) => {
            g.save(); g.translate(x, y); g.rotate(a);
            fill(g, [[0, h / 2], [-w / 2, -h * 0.12], [-w * 0.2, -h / 2], [0, -h * 0.36]], lin(g, -w / 2, 0, 0, 0, [[0, "#ffffff"], [1, "#bfeaff"]]), 1.5);
            fill(g, [[0, h / 2], [0, -h * 0.36], [w * 0.25, -h / 2], [w / 2, -h * 0.14]], lin(g, 0, 0, w / 2, 0, [[0, "#8fd4ff"], [1, "#4a8fcf"]]), 1.5);
            line(g, [[0, h * 0.46], [0, -h * 0.34]], "rgba(255,255,255,.95)", 1.4);
            g.restore();
        };
        crystal(-12, -12, 15, 46, -0.4);
        crystal(12, -15, 13, 40, 0.45);
        crystal(0, 4, 26, 80, 0);
    });

    const marble = () => make("marble", 84, 66, (g: CanvasRenderingContext2D, R: () => number) => {
        const pts = [[-34, -16], [-8, -27], [30, -22], [37, 2], [22, 24], [-12, 27], [-37, 10]];
        fill(g, pts, lin(g, -30, -26, 26, 28, [[0, "#ffffff"], [0.5, "#dbe6ee"], [1, "#8ea5ba"]]), 2.4);
        g.save(); path(g, pts); g.clip();
        for (let x = -24; x < 40; x += 11) { line(g, [[x, -30], [x + 9, 30]], "rgba(70,100,130,.35)", 4); line(g, [[x + 3.5, -30], [x + 12.5, 30]], "rgba(255,255,255,.7)", 1.4); }
        for (let i = 0; i < 4; i++) { let x = -30 + R() * 55, y = -24 + R() * 20; const p = [[x, y]]; for (let k = 0; k < 4; k++) { x += R() * 12 - 4; y += R() * 11; p.push([x, y]); } line(g, p, "rgba(96,120,150,.5)", 0.9); }
        g.restore();
        line(g, [[-32, -15], [-8, -25], [28, -21]], "#e8c66a", 3.5);
    });

    const stalactite = v => make("stal" + v, 70, 170, (g: CanvasRenderingContext2D, R: () => number) => {
        const side = (k: number) => Array.from({ length: 8 }, (_, i) => { const u = i / 8; return [k * 30 * Math.pow(1 - u, 1.25) * (0.75 + R() * 0.5), -82 + u * 162]; });
        const l = side(-1), r = side(1), all = [[-31, -83], ...l.slice(1), [R() * 6 - 3, 82], ...r.slice(1).reverse(), [31, -83]];
        fill(g, all, lin(g, -30, 0, 30, 0, [[0, "#1a0c10"], [0.45, "#5a3a38"], [0.7, "#38201f"], [1, "#14080a"]]));
        g.save(); path(g, all); g.clip();
        for (let i = 0; i < 26; i++) { const x = R() * 54 - 27, y = R() * 160 - 80, s = 4 + R() * 9; fill(g, [[x, y], [x + s, y + s * 0.3], [x + s * 0.3, y + s * 1.2]], R() < 0.5 ? "rgba(255,180,130,.13)" : "rgba(0,0,0,.35)"); }
        for (let y = -64; y < 70; y += 17 + R() * 10) line(g, [[-32, y], [-4, y + 5], [32, y - 2]], "rgba(0,0,0,.45)", 2);
        g.fillStyle = lin(g, 0, 10, 0, 84, [[0, "rgba(255,106,31,0)"], [1, "rgba(255,150,40,.95)"]]); g.fillRect(-35, 10, 70, 75);
        g.restore();
        path(g, all); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
        line(g, l.slice(1), "rgba(255,130,60,.85)", 1.6);
    });

    const snowball = () => make("snowball", 148, 148, (g: CanvasRenderingContext2D, R: () => number) => {
        const pts = lumps(R, 68, 34, 0.09);
        fill(g, pts, rad(g, -24, -28, 6, 100, [[0, "#ffffff"], [0.5, "#e6f4ff"], [1, "#7ba9d6"]]), 2.6);
        g.save(); path(g, pts); g.clip();
        for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 60, x = Math.cos(a) * d, y = Math.sin(a) * d, s = 4 + R() * 11; dot(g, x + 2, y + 3, s, "rgba(90,140,190,.2)"); dot(g, x, y, s, "rgba(255,255,255,.55)"); }
        for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(R() * 20 - 10, R() * 20 - 10, 22 + R() * 36, R() * TAU, R() * TAU + 1.1); g.strokeStyle = "rgba(100,150,200,.35)"; g.lineWidth = 2; g.stroke(); }
        // things it has picked up on the way
        for (let i = 0; i < 5; i++) { const a = R() * TAU, d = 24 + R() * 36, x = Math.cos(a) * d, y = Math.sin(a) * d; line(g, [[x, y], [x + 13, y - 7], [x + 17, y - 14]], "#5b3a22", 3); line(g, [[x + 13, y - 7], [x + 21, y - 6]], "#5b3a22", 2); }
        g.restore();
        for (let i = 0; i < 40; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 60; dot(g, Math.cos(a) * d, Math.sin(a) * d, 0.9, "#ffffff"); }
    });

    // a clod of packed snow, as an avalanche throws them: rough, softly edged, lit from above
    const snowClod = v => make("snowclod" + v, 148, 148, (g: CanvasRenderingContext2D, R: () => number) => {
        const pts = lumps(R, 62, 15, 0.3);
        path(g, pts); g.fillStyle = rad(g, -22, -30, 6, 104, [[0, "#ffffff"], [0.45, "#edf7ff"], [1, "#8fb4dc"]]); g.fill(); g.strokeStyle = "rgba(70,110,160,.6)"; g.lineWidth = 2.5; g.stroke();
        g.save(); path(g, pts); g.clip();
        for (let i = 0; i < 12; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 52, x = Math.cos(a) * d, y = Math.sin(a) * d, s = 9 + R() * 17; dot(g, x + 3, y + 6, s, "rgba(100,145,200,.28)"); dot(g, x, y, s, rad(g, x - s * 0.35, y - s * 0.4, 1, s * 1.2, [[0, "#ffffff"], [1, "#d3e7fa"]])); }
        g.restore();
        for (let i = 0; i < 30; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 56; dot(g, Math.cos(a) * d, Math.sin(a) * d, 1.1, "#ffffff"); }
    });

    function sandWall(g: CanvasRenderingContext2D, R: () => number) {
        for (let i = 0; i < 64; i++) {
            const u = R(), x = -150 + u * 300, big = Math.sin(u * Math.PI), y = 44 - R() * R() * 100 * big, r = 18 + R() * 34 * (0.4 + big);
            const c = R() < 0.4 ? "255,226,168" : R() < 0.6 ? "214,152,82" : "150,96,48";
            dot(g, x, y, r, rad(g, x - r * 0.2, y - r * 0.3, r * 0.1, r, [[0, `rgba(${c},.62)`], [0.65, `rgba(${c},.3)`], [1, `rgba(${c},0)`]]));
        }
        for (let i = 0; i < 70; i++) { const x = -165 + R() * 310, y = -35 + R() * 100, l = 8 + R() * 38; line(g, [[x, y], [x + l / 2, y - 2], [x + l, y + R() * 5]], R() < 0.5 ? "rgba(255,240,200,.45)" : "rgba(120,70,26,.35)", 0.8 + R()); }
        for (let i = 0; i < 260; i++) dot(g, -175 + R() * 350, -55 + R() * 130, 0.5 + R() * 1.5, R() < 0.5 ? "rgba(255,236,190,.7)" : "rgba(110,64,24,.55)");
    }

    // a heaped cloud: shadow underneath, lit tops. kind: "day", "snow", "storm" or "sand" (a wall of blown sand)
    const cloud = (kind: string, v) => make("cloud" + kind + v, 380, 190, (g: CanvasRenderingContext2D, R: () => number) => {
        if (kind === "sand") return sandWall(g, R);
        const tone = { day: ["#ffffff", "#e4efff", "#a9c2e4"], snow: ["#ffffff", "#eaf6ff", "#bad2ea"], storm: ["#8fa4c0", "#546782", "#232d40"] }[kind];
        const puffs = [];
        for (let i = 0; i < 26; i++) { const u = i / 25, x = -150 + u * 300 + R() * 20 - 10, big = Math.sin(u * Math.PI); puffs.push([x, 24 - big * 48 * R(), 18 + big * 34 + R() * 10]); }
        puffs.sort((a, b) => a[1] - b[1]);
        for (const [x, y, r] of puffs) dot(g, x, y + 11, r, tone[2]);
        for (const [x, y, r] of puffs) dot(g, x, y, r * 0.96, rad(g, x - r * 0.35, y - r * 0.45, r * 0.1, r * 1.15, [[0, tone[0]], [0.65, tone[1]], [1, tone[2]]]));
        for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r * 0.9, Math.PI * 1.08, Math.PI * 1.68); g.strokeStyle = kind === "storm" ? "rgba(190,215,255,.4)" : "rgba(255,255,255,.95)"; g.lineWidth = 2.5; g.stroke(); }
        g.globalCompositeOperation = "destination-out";
        g.fillStyle = lin(g, 0, 44, 0, 80, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]]); g.fillRect(-190, 44, 380, 52);
        g.globalCompositeOperation = "source-over";
    });

    const lolly = c => make("lolly" + c, 150, 280, (g: CanvasRenderingContext2D) => {
        // the stick and its bow
        fill(g, [[-6, -10], [6, -10], [6, 134], [-6, 134]], lin(g, -6, 0, 6, 0, [[0, "#ffffff"], [0.6, "#f2e4d8"], [1, "#b9a294"]]), 1.8);
        for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 74); g.quadraticCurveTo(k * 36, 52, k * 34, 76); g.quadraticCurveTo(k * 34, 98, 0, 80); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); line(g, [[k * 3, 80], [k * 17, 112], [k * 25, 104]], c, 6); }
        dot(g, 0, 77, 7, c); g.stroke();
        // the swirl
        g.save(); g.translate(0, -68);
        dot(g, 0, 0, 68, "#fff6fb");
        for (let arm = 0; arm < 4; arm++) {
            const at = (u: number, off: number) => { const a = arm * TAU / 4 + off + u * 4.2, r = u * 69; return [Math.cos(a) * r, Math.sin(a) * r]; };
            const outer = Array.from({ length: 25 }, (_, i) => at(i / 24, 0)), inner = Array.from({ length: 25 }, (_, i) => at(i / 24, 0.82)).reverse();
            g.save(); g.beginPath(); g.arc(0, 0, 68, 0, TAU); g.clip(); fill(g, outer.concat(inner), arm % 2 ? c : "#ffd23f"); line(g, outer, "rgba(255,255,255,.75)", 2); g.restore();
        }
        dot(g, 0, 0, 68, rad(g, -18, -22, 8, 78, [[0, "rgba(255,255,255,.35)"], [0.55, "rgba(255,255,255,0)"], [1, "rgba(70,10,60,.45)"]]));
        g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
        g.beginPath(); g.arc(0, 0, 57, Math.PI * 1.05, Math.PI * 1.5); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 6; g.stroke();
        dot(g, 24, -50, 3.5, "#ffffff");
        g.restore();
    });

    const cane = () => make("cane", 64, 128, (g: CanvasRenderingContext2D) => {
        const hook = () => { g.beginPath(); g.moveTo(-13, 54); g.lineTo(-13, -26); g.arc(5, -26, 18, Math.PI, 0); g.lineTo(23, -14); };
        hook(); g.strokeStyle = INK; g.lineWidth = 19; g.stroke();
        hook(); g.strokeStyle = "#fff4f4"; g.lineWidth = 15; g.stroke();
        g.setLineDash([9, 11]); g.lineCap = "butt"; hook(); g.strokeStyle = "#e2283c"; g.stroke();
        g.setLineDash([2, 18]); g.lineDashOffset = -12; hook(); g.strokeStyle = "#2f9e5a"; g.stroke();
        g.setLineDash([]); g.lineDashOffset = 0; g.lineCap = "round";
        g.save(); g.translate(-3.5, -1); hook(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 3; g.stroke(); g.restore();
    });

    const gear = (v, teeth = 10 + v * 3) => make("gear" + v, 128, 128, (g: CanvasRenderingContext2D, R: () => number) => {
        const metal = [["#e8eef5", "#8b98a8", "#3d4654"], ["#ffe0a0", "#c08a3c", "#5a3a14"]][v % 2];
        const pts = [];
        for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU, s = TAU / teeth; for (const [da, r] of [[0, 48], [0.14, 61], [0.42, 61], [0.56, 48]]) pts.push([Math.cos(a + da * s) * r, Math.sin(a + da * s) * r]); }
        fill(g, pts, lin(g, -50, -50, 50, 50, [[0, metal[0]], [0.5, metal[1]], [1, metal[2]]]), 2.4);
        dot(g, 0, 0, 41, lin(g, -40, -40, 40, 40, [[0, metal[2]], [1, metal[0]]]));
        dot(g, 0, 0, 36, lin(g, -36, -36, 36, 36, [[0, metal[1]], [1, metal[2]]]));
        // windows between the spokes
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.arc(0, 0, 31, a + 0.22, a + 1.04); g.arc(0, 0, 18, a + 0.9, a + 0.36, true); g.closePath(); g.fillStyle = "rgba(12,16,24,.82)"; g.fill(); g.strokeStyle = metal[0]; g.lineWidth = 1; g.stroke(); }
        dot(g, 0, 0, 14, rad(g, -4, -5, 1, 17, [[0, metal[0]], [1, metal[2]]])); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
        dot(g, 0, 0, 5.5, "#141a24");
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.63; dot(g, Math.cos(a) * 24.5, Math.sin(a) * 24.5, 2.6, metal[0]); dot(g, Math.cos(a) * 24.5 + 0.6, Math.sin(a) * 24.5 + 0.6, 1.3, metal[2]); }
        for (let i = 0; i < 24; i++) { const a = R() * TAU, d = 20 + R() * 36; dot(g, Math.cos(a) * d, Math.sin(a) * d, 0.7 + R() * 1.8, "rgba(120,60,20,.35)"); }
        g.beginPath(); g.arc(0, 0, 45, Math.PI * 1.05, Math.PI * 1.55); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2.5; g.stroke();
    });

    const owlBody = () => make("owlbody", 96, 116, (g: CanvasRenderingContext2D, R: () => number) => {
        for (const k of [-1, 1]) { line(g, [[k * 12, 40], [k * 14, 52]], "#c8862a", 7); for (let i = -1; i <= 1; i++) line(g, [[k * 14, 51], [k * 14 + i * 7, 56]], "#3a2410", 2.4); }
        fill(g, [[-16, 38], [0, 56], [16, 38]], "#3a2216", 2);
        oval(g, 0, 8, 31, 40, 0, rad(g, -8, -8, 4, 52, [[0, "#a8744a"], [0.6, "#6b4228"], [1, "#2e1a0e"]]), 2.4);
        oval(g, 0, 18, 20, 28, 0, lin(g, 0, -8, 0, 46, [[0, "#f2d8ac"], [1, "#b98c5a"]]));
        for (let row = 0; row < 6; row++) for (let i = -2; i <= 2; i++) { const x = i * 7 + (row % 2) * 3.5, y = 1 + row * 7; if (Math.abs(x) < 19 - row) line(g, [[x - 3, y], [x, y + 4], [x + 3, y]], "#7a4a24", 1.3); }
        // ear tufts and the face
        for (const k of [-1, 1]) fill(g, [[k * 8, -36], [k * 33, -56], [k * 29, -20]], "#4a2c18", 2);
        oval(g, 0, -24, 31, 24, 0, "#5b3820", 2.4);
        for (const k of [-1, 1]) {
            oval(g, k * 13, -23, 15, 16, 0, "#f6e2bc");
            for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; line(g, [[k * 13 + Math.cos(a) * 10, -23 + Math.sin(a) * 11], [k * 13 + Math.cos(a) * 15, -23 + Math.sin(a) * 16]], "rgba(120,80,40,.5)", 1); }
            dot(g, k * 13, -22, 9, rad(g, k * 13, -22, 1, 9, [[0, "#fff6a0"], [0.6, "#ffbf1f"], [1, "#d96a00"]])); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
            dot(g, k * 12, -21, 4.2, "#140a04"); dot(g, k * 12 - 1.8, -23.5, 1.6, "#ffffff");
            line(g, [[k * 3, -33], [k * 26, -42]], "#2e1a0e", 4.5);
        }
        fill(g, [[-6, -16], [6, -16], [0, -3]], lin(g, 0, -16, 0, -3, [[0, "#ffd27a"], [1, "#a8601a"]]), 1.6);
    });
    // one wing, reaching to the right from its shoulder (the sprite's left edge)
    const owlWing = () => make("owlwing", 220, 130, (g: CanvasRenderingContext2D, R: () => number) => {
        g.translate(-104, 0);
        const feather = (x: number, y: number, a: number, l: number, w: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * 0.75, -w * 1.1, l, 0); g.quadraticCurveTo(l * 0.75, w * 1.1, 0, w); g.closePath(); g.fillStyle = lin(g, 0, 0, l, 0, [[0, c], [0.7, "#6b4228"], [1, "#24140a"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(); line(g, [[2, 0], [l * 0.86, 0]], "rgba(255,225,180,.4)", 1); for (let k = 0.35; k < 0.8; k += 0.18) line(g, [[l * k, -w * 0.7], [l * k + 4, w * 0.7]], "rgba(30,14,4,.35)", 2); g.restore(); };
        for (let i = 0; i < 9; i++) { const u = i / 8; feather(30 + u * 96, -14 + Math.sin(u * 3) * -8, 1.35 - u * 1.25, 40 + u * 42, 8, "#8a5a34"); }
        for (let i = 0; i < 8; i++) { const u = i / 7; feather(10 + u * 100, -18 + Math.sin(u * 3) * -9, 1.1 - u * 0.8, 24 + u * 18, 9, "#b9844e"); }
        g.beginPath(); g.moveTo(-4, -6); g.quadraticCurveTo(54, -52, 138, -24); g.quadraticCurveTo(70, -14, 6, 12); g.closePath(); g.fillStyle = lin(g, 0, -40, 0, 10, [[0, "#c8945c"], [1, "#5b3820"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke();
        for (let i = 0; i < 26; i++) { const x = 10 + R() * 100, y = -32 + R() * 22; line(g, [[x - 3, y], [x, y + 3], [x + 3, y]], "rgba(255,230,190,.45)", 1.1); }
    });

    // the Giant Squirrel's tail, curling up from its root at the left: thousands of hairs over a shaded plume
    const tail = () => make("tail", 600, 400, (g: CanvasRenderingContext2D, R: () => number) => {
        const spine = (u: number) => { const a = 1 - u; return [a * a * a * -270 + 3 * a * a * u * -150 + 3 * a * u * u * 230 + u * u * u * 40, a * a * a * 150 + 3 * a * a * u * 190 + 3 * a * u * u * -30 + u * u * u * -110]; };
        const girth = (u: number) => 16 + Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.86) * 98;
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= 46; i++) { const u = i / 46, [x, y] = spine(u), r = girth(u); dot(g, x, y, r * (pass ? 0.62 : 0.84), pass ? rad(g, x - r * 0.2, y - r * 0.35, r * 0.1, r * 0.75, [[0, "rgba(246,170,92,.9)"], [1, "rgba(206,112,40,0)"]]) : "#8a3c12"); }
        const tones = ["#7a320e", "#a84c18", "#cf6e24", "#e8903c", "#f7b66a", "#ffe0b4"];
        for (let i = 0; i < 1500; i++) {
            const u = R(), [x, y] = spine(u), [nx, ny] = spine(Math.min(1, u + 0.02)), along = Math.atan2(ny - y, nx - x), side = R() < 0.5 ? -1 : 1, d = R(), r = girth(u);
            const px = x + Math.cos(along + side * Math.PI / 2) * r * d, py = y + Math.sin(along + side * Math.PI / 2) * r * d;
            const a = along + side * (0.45 + d * 0.5) + (R() - 0.5) * 0.35, l = 15 + R() * 28 * (0.4 + d);
            const t = Math.min(5, Math.floor(d * d * 4.2 + R() * 2));
            g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l * 0.6, py + Math.sin(a) * l * 0.6, px + Math.cos(a - side * 0.3) * l, py + Math.sin(a - side * 0.3) * l);
            g.strokeStyle = tones[t]; g.lineWidth = 1 + R() * 2.2; g.stroke();
        }
    });

    // one segment of the sandworm, and its head: plates, ridges, spines and a ringed maw
    const wormSeg = v => make("wormseg" + v, 84, 84, (g: CanvasRenderingContext2D, R: () => number) => {
        for (const k of [-1, 1]) fill(g, [[-9, k * 29], [0, k * 41], [9, k * 29]], "#f2d9a4", 1.8);
        dot(g, 0, 0, 33, rad(g, -8, -12, 3, 44, [[0, v ? "#f4c87c" : "#e0a560"], [0.6, v ? "#c07c38" : "#a8662a"], [1, "#4a2810"]])); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
        for (const x of [-15, 4, 21]) { g.beginPath(); g.ellipse(x, 0, 10, 31 - Math.abs(x) * 0.5, 0, -1.35, 1.35); g.strokeStyle = "rgba(60,28,6,.5)"; g.lineWidth = 3; g.stroke(); g.beginPath(); g.ellipse(x - 3, 0, 10, 31 - Math.abs(x) * 0.5, 0, -1.3, 1.3); g.strokeStyle = "rgba(255,232,180,.45)"; g.lineWidth = 1.4; g.stroke(); }
        for (let i = 0; i < 30; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 28; dot(g, Math.cos(a) * d, Math.sin(a) * d, 0.8 + R() * 1.8, R() < 0.5 ? "rgba(70,34,10,.45)" : "rgba(255,236,190,.4)"); }
    });
    // facing right
    const wormHead = () => make("wormhead", 130, 120, (g: CanvasRenderingContext2D) => {
        for (const [a, l] of [[-1.25, 54], [-0.75, 62], [0.75, 62], [1.25, 54]]) fill(g, [[Math.cos(a - 0.17) * 36, Math.sin(a - 0.17) * 36], [Math.cos(a * 0.75) * l, Math.sin(a * 0.75) * l], [Math.cos(a + 0.17) * 36, Math.sin(a + 0.17) * 36]], "#f2d9a4", 2);
        dot(g, -5, 0, 43, rad(g, -16, -17, 4, 58, [[0, "#f4c87c"], [0.6, "#b87434"], [1, "#43230d"]])); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke();
        oval(g, 20, 0, 24, 36, 0, "#c0504a", 2.6);
        oval(g, 22, 0, 18, 29, 0, rad(g, 24, 0, 2, 30, [[0, "#ffb347"], [0.25, "#8a1c10"], [1, "#240402"]]));
        for (const [rx, ry, n, s] of [[19, 31, 18, 8], [11, 19, 12, 6]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = 21 + Math.cos(a) * rx, y = Math.sin(a) * ry, ex = 22 + Math.cos(a) * (rx - s), ey = Math.sin(a) * (ry - s); fill(g, [[x - Math.sin(a) * 2.6, y + Math.cos(a) * 2.6], [ex, ey], [x + Math.sin(a) * 2.6, y - Math.cos(a) * 2.6]], "#fff3d4"); }
        g.beginPath(); g.arc(-5, 0, 36, Math.PI * 1.02, Math.PI * 1.48); g.strokeStyle = "rgba(255,236,190,.65)"; g.lineWidth = 3; g.stroke();
        for (const [x, y] of [[-12, -27], [-27, -11], [-22, 18]]) { dot(g, x, y, 4.6, "#2a1206"); dot(g, x, y, 2.6, "#ffcf4a"); }
    });

    // a bee and a scarab, facing right (their wings and legs are drawn live)
    const bee = () => make("bee", 56, 40, (g: CanvasRenderingContext2D) => {
        fill(g, [[-24, 1], [-15, -4], [-15, 6]], "#241608");
        oval(g, -3, 2, 15, 11, 0, rad(g, -7, -4, 1, 20, [[0, "#fff09a"], [0.55, "#ffc21f"], [1, "#b86e00"]]), 2);
        g.save(); g.beginPath(); g.ellipse(-3, 2, 15, 11, 0, 0, TAU); g.clip(); for (const x of [-12, -3]) fill(g, [[x, -12], [x + 4.5, -12], [x + 2.5, 16], [x - 2, 16]], "#2b1c10"); g.restore();
        dot(g, 13, -1, 8.5, "#3a2410"); dot(g, 16, -3, 2.8, "#fff"); dot(g, 17, -3, 1.4, "#000");
        line(g, [[14, -8], [18, -15], [22, -15]], "#241608", 1.4); line(g, [[11, -8], [12, -16], [15, -18]], "#241608", 1.4);
        for (let i = 0; i < 12; i++) line(g, [[-14 + i * 2, -7 - Math.sin(i / 11 * Math.PI) * 2], [-15 + i * 2, -11 - Math.sin(i / 11 * Math.PI) * 2]], "rgba(255,230,140,.8)", 0.8);
    });
    const scarab = () => make("scarab", 66, 48, (g: CanvasRenderingContext2D) => {
        oval(g, -5, 0, 21, 17, 0, rad(g, -12, -8, 2, 28, [[0, "#9af2e4"], [0.35, "#22a0a8"], [0.75, "#12586b"], [1, "#062630"]]), 2);
        line(g, [[-25, 0], [13, 0]], "#04202a", 1.8);
        for (const k of [-1, 1]) { g.beginPath(); g.ellipse(-6, k * 5, 14, 7, 0, k > 0 ? 0.2 : Math.PI + 0.2, k > 0 ? Math.PI - 0.2 : TAU - 0.2); g.strokeStyle = "#ffd86a"; g.lineWidth = 1.2; g.stroke(); }
        oval(g, 15, 0, 8, 12, 0, rad(g, 12, -5, 1, 14, [[0, "#ffe7a0"], [1, "#a8741c"]]), 1.8);
        oval(g, 24, 0, 6, 7, 0, "#0a323c", 1.6);
        for (const k of [-1, 1]) { line(g, [[27, k * 4], [31, k * 9], [28, k * 13]], "#ffd86a", 2); dot(g, 25, k * 3.5, 1.4, "#ff6a3a"); }
        oval(g, -14, -8, 6, 2.6, -0.4, "rgba(255,255,255,.7)");
    });

    // a spectre: a hooded wisp with hollow eyes, its tail trailing off
    const ghost = () => make("ghost", 120, 150, (g: CanvasRenderingContext2D) => {
        const body = () => { g.beginPath(); g.moveTo(-34, -10); g.bezierCurveTo(-38, -68, 38, -68, 34, -10); g.bezierCurveTo(32, 22, 46, 30, 40, 44); g.bezierCurveTo(30, 40, 30, 32, 22, 34); g.bezierCurveTo(24, 54, 14, 60, 4, 70); g.bezierCurveTo(4, 54, -2, 46, -10, 50); g.bezierCurveTo(-12, 62, -24, 60, -30, 66); g.bezierCurveTo(-22, 48, -34, 36, -42, 42); g.bezierCurveTo(-38, 24, -32, 18, -34, -10); g.closePath(); };
        g.shadowColor = "rgba(150,255,220,.95)"; g.shadowBlur = 26; body(); g.fillStyle = lin(g, 0, -55, 0, 70, [[0, "rgba(246,255,252,.98)"], [0.55, "rgba(190,244,228,.88)"], [1, "rgba(110,210,200,.06)"]]); g.fill(); g.shadowBlur = 0;
        g.strokeStyle = "rgba(60,140,130,.55)"; g.lineWidth = 2; g.stroke();
        for (const k of [-1, 1]) { line(g, [[k * 30, -2], [k * 48, 8], [k * 52, 22]], "rgba(215,255,242,.85)", 9); for (let i = -1; i <= 1; i++) line(g, [[k * 52, 22], [k * 52 + i * 6, 32 - Math.abs(i) * 3]], "rgba(215,255,242,.8)", 3); }
        for (const k of [-1, 1]) { oval(g, k * 13, -22, 8, 11, k * 0.35, "#10252e"); dot(g, k * 12, -20, 3, "#7dffd4"); line(g, [[k * 3, -38], [k * 23, -33]], "rgba(40,100,96,.7)", 3); }
        oval(g, 0, 4, 9, 14, 0, "#10252e");
        g.beginPath(); g.arc(0, -16, 33, Math.PI * 1.1, Math.PI * 1.55); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3; g.stroke();
    });

    const candle = () => make("candle", 70, 110, (g: CanvasRenderingContext2D, R: () => number) => {
        oval(g, 0, 44, 26, 8, 0, lin(g, -26, 0, 26, 0, [[0, "#6b4a14"], [0.4, "#f2cf6a"], [1, "#7a5418"]]), 2);
        g.beginPath(); g.arc(27, 38, 8, -1.4, 2.2); g.strokeStyle = "#c89a36"; g.lineWidth = 4; g.stroke();
        fill(g, [[-9, -18], [9, -18], [10, 42], [-10, 42]], lin(g, -10, 0, 10, 0, [[0, "#c9b894"], [0.45, "#fff8e4"], [1, "#a8946e"]]), 1.8);
        for (let i = 0; i < 6; i++) { const x = -8 + R() * 16, l = 6 + R() * 26; line(g, [[x, -17], [x + R() * 2 - 1, -17 + l]], "#fff4da", 4); dot(g, x, -17 + l, 3, "#fff4da"); }
        oval(g, 0, -18, 9, 3.2, 0, "#fff2cc", 1.4);
        line(g, [[0, -18], [1, -25]], "#2b2233", 2);
    });

    return { make, put, acorn, gumball, paperBall, iceShard, marble, stalactite, snowball, snowClod, cloud, lolly, cane, gear, owlBody, owlWing, tail, wormSeg, wormHead, bee, scarab, ghost, candle };
}
