// The Atlas's map, painted: the lands of the Everbook as one illustrated fantasy map. It runs in a worker (so painting
// it never stalls the page) or, where workers can't draw, in the page itself (AtlasPaint.paint). Everything is drawn
// once into one picture; atlas.js lays the locations, the road and the fog over it.
//   in a worker: postMessage({ W, H, SPOT, regions, scale }) -> an ImageBitmap back
(() => {
    const TAU = Math.PI * 2;
    const INK = "#3e2e1e", INK_SOFT = "rgba(62,46,30,.55)";

    // ---------------------------------------------------------------------------------------------------------
    // helpers: random numbers, noise, shapes, colours
    // ---------------------------------------------------------------------------------------------------------
    function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
    function noiseMaker(seed) {
        const p = new Uint8Array(512), R = rng(seed);
        for (let i = 0; i < 256; i++) p[i] = i;
        for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
        for (let i = 0; i < 256; i++) p[i + 256] = p[i];
        const fade = t => t * t * (3 - 2 * t), h = (x, y) => p[p[x & 255] + (y & 255)] / 255;
        const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = fade(xf), v = fade(yf);
            const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
        return (x, y, oct = 4) => { let s = 0, amp = 1, f = 1, tot = 0; for (let o = 0; o < oct; o++) { s += n(x * f, y * f) * amp; tot += amp; amp *= 0.5; f *= 2; } return s / tot; };
    }
    function rough(points, R, amount, levels = 4) {
        let pts = points.map(p => p.slice());
        for (let lvl = 0; lvl < levels; lvl++) {
            const out = [];
            for (let i = 0; i < pts.length; i++) {
                const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, off = (R() - 0.5) * len * amount;
                out.push(a, [(a[0] + b[0]) / 2 - dy / len * off, (a[1] + b[1]) / 2 + dx / len * off]);
            }
            pts = out; amount *= 0.6;
        }
        return pts;
    }
    function pathOf(pts, closed = true) {
        const p = new Path2D(), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (closed) { let m = mid(pts[n - 1], pts[0]); p.moveTo(m[0], m[1]); for (let i = 0; i < n; i++) { const m2 = mid(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], m2[0], m2[1]); } p.closePath(); }
        else { p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) { const m2 = mid(pts[i], pts[i + 1]); p.quadraticCurveTo(pts[i][0], pts[i][1], m2[0], m2[1]); } p.lineTo(pts[n - 1][0], pts[n - 1][1]); }
        return p;
    }
    // a closed outline moved out (d > 0) or in along its normals, for the coast's contour lines
    function offset(pts, d) {
        const n = pts.length, out = [];
        for (let i = 0; i < n; i++) {
            const a = pts[(i - 2 + n) % n], b = pts[(i + 2) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
            out.push([pts[i][0] + ty / l * d, pts[i][1] - tx / l * d]);
        }
        return out;
    }
    const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    const mixC = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    // In a worker the canvases are kept off the graphics chip (willReadFrequently): the page's own frames go through that
    // chip, and painting the map on it froze Home for up to half a second at a time. The worker has time to spare.
    const away = typeof document === "undefined";
    function canvas(w, h) {
        const c = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(Math.max(1, w), Math.max(1, h)) : Object.assign(document.createElement("canvas"), { width: Math.max(1, w), height: Math.max(1, h) });
        if (away) c.getContext("2d", { willReadFrequently: true });
        return c;
    }

    // ---------------------------------------------------------------------------------------------------------
    // the geography (in map units; the map is W x H)
    // ---------------------------------------------------------------------------------------------------------
    const COAST = [[250, 2630], [520, 2720], [800, 2690], [1180, 2740], [1500, 2700], [1700, 2760], [2050, 2710], [2330, 2560], [2440, 2390], [2360, 2160],
        [2470, 2020], [2490, 1820], [2430, 1640], [2480, 1470], [2400, 1260], [2310, 1070], [2140, 950], [1990, 880], [1960, 760], [1760, 640], [1540, 540],
        [1300, 450], [1050, 470], [860, 560], [640, 600], [450, 700], [270, 880], [170, 1110], [140, 1360], [105, 1620], [140, 1880], [100, 2150], [150, 2420]];
    const ISLE = [[2060, 520], [2120, 400], [2260, 330], [2420, 300], [2580, 360], [2600, 500], [2520, 640], [2340, 700], [2160, 660]];
    const ISLETS = [[[2620, 2470], 60], [[2560, 2620], 40], [[60, 2700], 70], [[1950, 2840], 50], [[2640, 980], 70], [[60, 1000], 50]];
    const RIVERS = [
        { name: "The Quill River", pts: [[1380, 1130], [1460, 1300], [1560, 1440], [1640, 1600], [1790, 1760], [1960, 1900], [2150, 2010], [2380, 2080]], w: 14 },
        { name: "", pts: [[2160, 1220], [2100, 1110], [2040, 990], [2010, 890]], w: 10 },
        { name: "The Long Ink", pts: [[1060, 1270], [900, 1310], [720, 1270], [560, 1340], [380, 1370], [140, 1390]], w: 12 },
        { name: "", pts: [[2180, 2310], [2240, 2250], [2300, 2200], [2360, 2150]], w: 9, choc: true }
    ];

    // ---------------------------------------------------------------------------------------------------------
    // the little drawings
    // ---------------------------------------------------------------------------------------------------------
    function peak(g, x, y, w, h, c, snow, R) {
        const light = rgba(mixC(c, [255, 250, 235], 0.35)), dark = rgba(mixC(c, [40, 30, 50], 0.35));
        const lx = x - w / 2, rx = x + w / 2, tx = x + (R() - 0.5) * w * 0.15, ty = y - h;
        g.fillStyle = light; g.beginPath(); g.moveTo(lx, y); g.lineTo(tx - w * 0.1, ty + h * 0.2); g.lineTo(tx, ty); g.lineTo(tx + w * 0.04, y); g.closePath(); g.fill();
        g.fillStyle = dark; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + w * 0.16, ty + h * 0.28); g.lineTo(rx, y); g.lineTo(tx + w * 0.04, y); g.closePath(); g.fill();
        // shadow-side hatching
        g.strokeStyle = "rgba(40,28,20,.35)"; g.lineWidth = 1.2; g.beginPath();
        for (let k = 1; k < 6; k++) { const yy = ty + h * (0.25 + k * 0.13), xx = tx + w * 0.05 + k * w * 0.06; g.moveTo(xx, yy); g.lineTo(xx + w * 0.1, yy + h * 0.1); }
        g.stroke();
        if (snow) { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + w * 0.14, ty + h * 0.24); g.lineTo(tx + w * 0.05, ty + h * 0.2); g.lineTo(tx - w * 0.02, ty + h * 0.3); g.lineTo(tx - w * 0.1, ty + h * 0.2); g.closePath(); g.fill(); }
        g.strokeStyle = INK; g.lineWidth = 2.2; g.lineJoin = "round"; g.beginPath(); g.moveTo(lx, y); g.lineTo(tx - w * 0.1, ty + h * 0.2); g.lineTo(tx, ty); g.lineTo(tx + w * 0.16, ty + h * 0.28); g.lineTo(rx, y); g.stroke();
    }
    function hill(g, x, y, w, c) {
        g.fillStyle = rgba(mixC(c, [255, 250, 235], 0.2)); g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.55, x + w / 2, y); g.closePath(); g.fill();
        g.fillStyle = rgba(mixC(c, [40, 30, 30], 0.2)); g.beginPath(); g.moveTo(x + w * 0.05, y - w * 0.27); g.quadraticCurveTo(x + w * 0.3, y - w * 0.18, x + w / 2, y); g.lineTo(x + w * 0.1, y); g.closePath(); g.fill();
        g.strokeStyle = INK_SOFT; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.55, x + w / 2, y); g.stroke();
    }
    function crown(g, x, y, r, c, outline = true) {
        g.fillStyle = rgba(mixC(c, [30, 20, 10], 0.25)); g.beginPath(); g.arc(x + r * 0.15, y + r * 0.12, r, 0, TAU); g.fill();
        g.fillStyle = rgba(c); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        g.fillStyle = rgba(mixC(c, [255, 250, 220], 0.35)); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, TAU); g.fill();
        if (outline) { g.strokeStyle = INK_SOFT; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, Math.PI * 0.1, Math.PI * 1.1); g.stroke(); }
    }
    function pine(g, x, y, s, c, snow) {
        g.fillStyle = rgba(c); g.strokeStyle = INK; g.lineWidth = 1.3;
        for (let k = 0; k < 3; k++) { const yy = y - s * (0.25 + k * 0.28), ww = s * (0.42 - k * 0.1); g.beginPath(); g.moveTo(x, yy - s * 0.38); g.lineTo(x + ww, yy); g.lineTo(x - ww, yy); g.closePath(); g.fill(); g.stroke(); if (snow) { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x, yy - s * 0.38); g.lineTo(x + ww * 0.35, yy - s * 0.24); g.lineTo(x - ww * 0.35, yy - s * 0.24); g.closePath(); g.fill(); g.fillStyle = rgba(c); } }
        g.fillStyle = "#5a3a20"; g.fillRect(x - s * 0.05, y - s * 0.25, s * 0.1, s * 0.25);
    }
    function house(g, x, y, s, wall, roof, R) {
        const h = s * (0.55 + R() * 0.4);
        g.fillStyle = wall; g.strokeStyle = INK; g.lineWidth = 1.3; g.fillRect(x - s / 2, y - h, s, h); g.strokeRect(x - s / 2, y - h, s, h);
        g.fillStyle = roof; g.beginPath(); g.moveTo(x - s * 0.6, y - h); g.lineTo(x, y - h - s * 0.5); g.lineTo(x + s * 0.6, y - h); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = "#ffe9a3"; for (let k = 0; k < 2; k++) g.fillRect(x - s * 0.3 + k * s * 0.38, y - h * 0.7, s * 0.18, s * 0.18);
    }
    function textOnArc(g, text, cx, cy, r, mid, size, color, spacing = 1.15) {
        g.save(); g.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
        const widths = [...text].map(ch => g.measureText(ch).width * spacing), total = widths.reduce((a, b) => a + b, 0);
        let a = mid - total / r / 2;
        for (let i = 0; i < text.length; i++) { const w = widths[i]; a += w / 2 / r; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(text[i], 0, 0); g.restore(); a += w / 2 / r; }
        g.restore();
    }
    function textAlong(g, text, pts, size, color, at = 0.5) {               // a name written along a line (a river)
        g.save(); g.font = `italic 600 ${size}px Georgia, serif`; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "bottom";
        const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const L = lens[lens.length - 1], total = g.measureText(text).width * 1.1;
        let d = L * at - total / 2;
        const pointAt = dd => { let i = 1; while (i < lens.length - 1 && lens[i] < dd) i++; const k = (dd - lens[i - 1]) / (lens[i] - lens[i - 1] || 1), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
        for (const ch of text) { const w = g.measureText(ch).width * 1.1, [x, y, ang] = pointAt(d + w / 2); g.save(); g.translate(x, y); g.rotate(ang > Math.PI / 2 || ang < -Math.PI / 2 ? ang + Math.PI : ang); g.fillText(ch, 0, -6); g.restore(); d += w; }
        g.restore();
    }
    const label = (g, text, x, y, size, color = "rgba(50,36,22,.75)", rot = 0, weight = 700) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `italic ${weight} ${size}px Georgia, serif`; g.textAlign = "center"; g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); };

    // ---------------------------------------------------------------------------------------------------------
    // the map
    // ---------------------------------------------------------------------------------------------------------
    function paint({ W, H, SPOT, regions, scale = 1 }) {
        const c = canvas(Math.round(W * scale), Math.round(H * scale)), g = c.getContext("2d");
        const probe = canvas(4, 4).getContext("2d");
        g.scale(scale, scale);
        const R = rng(4242), noise = noiseMaker(77), noise2 = noiseMaker(91);
        const coastPts = rough(COAST, R, 0.2), islePts = rough(ISLE, R, 0.24);
        const land = pathOf(coastPts), isle = pathOf(islePts);
        const islets = (ISLETS as any[]).map(([[x, y], r]) => { const pts = rough(Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 9 * TAU) * r * (0.7 + R() * 0.5), y + Math.sin(i / 9 * TAU) * r * (0.6 + R() * 0.4)]), R, 0.25, 3); return { pts, path: pathOf(pts) }; });
        const allLand = [land, isle, ...islets.map(i => i.path)];
        const onLand = (x, y) => allLand.some(p => probe.isPointInPath(p, x, y));
        const onMain = (x, y) => probe.isPointInPath(land, x, y) || probe.isPointInPath(isle, x, y);
        const col = new Map(regions.map(r => [r.world, r]));
        // each country's colour on the map: a cartographer's palette, not the worlds' own darker colours
        const MAPC = { paper: "#f6f1e2", garden: "#b9d98c", squirrel: "#e2b06a", hollow: "#c98f4e", candy: "#f6c6dc", ocean: "#ecdca8", snow: "#eef3f8",
            rain: "#c4cdbc", sky: "#cfe2bc", desert: "#ecd08f", dunes: "#e2b66c", carnival: "#c6e09a", arcade: "#cdbbe6", overdrive: "#c9808e", library: "#bcb0a8", robot: "#bfc3ca",
            volcano: "#8a6a5a", cave: "#7a5a4a" };
        const ground = w => hexRgb(MAPC[w] || ((col.get(w) || {}) as any).ground || "#cfc29a");
        const SKY_EDGE = 352;

        // ---- 1. the sea: deep where it's far from land, paler in the shallows, the sky above the world's edge ----
        const small = canvas(Math.ceil(W / 16), Math.ceil(H / 16)), sg = small.getContext("2d");
        sg.scale(1 / 16, 1 / 16); sg.fillStyle = "#fff"; for (const p of allLand) sg.fill(p);
        const blur = canvas(small.width, small.height), bg = blur.getContext("2d");
        bg.filter = "blur(5px)"; bg.drawImage(small, 0, 0);
        g.fillStyle = "#2e6584"; g.fillRect(0, 0, W, H);
        g.save(); g.globalAlpha = 0.9; g.globalCompositeOperation = "source-over";
        const tint = canvas(blur.width, blur.height), tg = tint.getContext("2d");
        tg.drawImage(blur, 0, 0); tg.globalCompositeOperation = "source-in"; tg.fillStyle = "#7cc3cc"; tg.fillRect(0, 0, tint.width, tint.height);
        g.imageSmoothingEnabled = true; g.drawImage(tint, 0, 0, W, H);
        g.restore();
        // the sea's own texture: slow swirls of colour
        for (let i = 0; i < 2600; i++) { const x = R() * W, y = SKY_EDGE + R() * (H - SKY_EDGE), n = noise(x / 300, y / 300); g.fillStyle = n > 0.55 ? "rgba(255,255,255,.035)" : "rgba(10,30,50,.05)"; g.beginPath(); g.ellipse(x, y, 30 + R() * 60, 10 + R() * 20, n * 3, 0, TAU); g.fill(); }
        // compass lines across the water, from the rose in the south-east and one in the west (an old sea chart)
        for (const [cx, cy] of [[2470, 2560], [70, 2080]]) { g.strokeStyle = "rgba(255,240,210,.07)"; g.lineWidth = 1.2; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 3600, cy + Math.sin(a) * 3600); g.stroke(); } }
        // the coast's contour lines, rippling out from every shore
        for (const [d, a, dash] of [[22, 0.55, null], [44, 0.35, null], [72, 0.25, [10, 10]], [108, 0.16, [4, 12]]] as any[]) {
            g.strokeStyle = `rgba(235,250,250,${a})`; g.lineWidth = 2.2; g.setLineDash(dash || []);
            for (const pts of [coastPts, islePts, ...islets.map(i => i.pts)]) g.stroke(pathOf(offset(pts, d)));
        }
        g.setLineDash([]);
        // wind curls and wave marks on the open sea
        g.strokeStyle = "rgba(220,240,245,.5)"; g.lineWidth = 2.4; g.lineCap = "round";
        for (let i = 0; i < 40; i++) {
            const x = R() * W, y = SKY_EDGE + 60 + R() * (H - SKY_EDGE - 100);
            if (onLand(x, y) || onLand(x + 120, y) || onLand(x - 120, y) || onLand(x, y + 80) || onLand(x, y - 80)) continue;
            g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * TAU * 1.4, r = 6 + t * 34; g.lineTo(x + Math.cos(a) * r + t * 60, y + Math.sin(a) * r * 0.6); } g.stroke();
        }
        g.strokeStyle = "rgba(15,45,65,.45)"; g.lineWidth = 2;
        for (let i = 0; i < 1100; i++) {
            const x = R() * W, y = SKY_EDGE + 40 + R() * (H - SKY_EDGE - 40);
            if (onLand(x, y) || onLand(x, y - 40) || onLand(x - 50, y) || onLand(x + 50, y) || onLand(x, y + 40)) continue;
            const s = 9 + R() * 8; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); g.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); g.stroke();
        }
        // depth: the far sea darkens, a bright shelf of shallows hugs every shore, with sandbars and reefs just off it
        {
            const R2 = rng(515), SC = 48;
            const far = canvas(Math.ceil(W / SC), Math.ceil(H / SC)), fgx = far.getContext("2d");
            fgx.scale(1 / SC, 1 / SC); fgx.fillStyle = "#fff"; for (const p of allLand) fgx.fill(p);
            const fb = canvas(far.width, far.height), fbg = fb.getContext("2d"); fbg.filter = "blur(2.2px)"; fbg.drawImage(far, 0, 0);
            const dark = canvas(far.width, far.height), dg = dark.getContext("2d");
            dg.fillStyle = "rgba(6,28,58,.55)"; dg.fillRect(0, 0, dark.width, dark.height);
            dg.globalCompositeOperation = "destination-out"; for (let k = 0; k < 3; k++) dg.drawImage(fb, 0, 0);
            g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(dark, 0, 0, W, H); g.restore();
            const sh = canvas(Math.ceil(W / 12), Math.ceil(H / 12)), shg = sh.getContext("2d");
            shg.scale(1 / 12, 1 / 12); shg.fillStyle = "#fff"; for (const p of allLand) shg.fill(p);
            const sb = canvas(sh.width, sh.height), sbg = sb.getContext("2d"); sbg.filter = "blur(1.7px)"; sbg.drawImage(sh, 0, 0);
            sbg.globalCompositeOperation = "source-in"; sbg.fillStyle = "#b8f0e0"; sbg.fillRect(0, 0, sb.width, sb.height);
            g.save(); g.globalAlpha = 0.55; g.imageSmoothingEnabled = true; g.drawImage(sb, 0, 0, W, H); g.restore();
            // sandbars and reefs: out beyond the shore, never over the sunken city or a boat's lane
            const near = (x, y, d) => Object.values(SPOT).some(([sx, sy]) => Math.hypot(x - sx, y - sy) < d);
            const spots = [];
            for (let i = 0; i < coastPts.length; i += 3) {
                const p = coastPts[i], q = coastPts[(i + 2) % coastPts.length], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1;
                for (const d of [70 + R2() * 70, -(70 + R2() * 70)]) { const x = p[0] + ty / l * d, y = p[1] - tx / l * d; if (y > SKY_EDGE + 30 && x > 40 && x < W - 40 && y < H - 40 && !onLand(x, y) && !near(x, y, 160)) spots.push([x, y]); }
            }
            spots.forEach(([x, y], i) => {
                if (i % 3 === 0) {                                                     // a sandbar with a ripple ring
                    g.fillStyle = "rgba(240,224,160,.7)"; g.beginPath(); g.ellipse(x, y, 26 + R2() * 20, 8 + R2() * 5, R2() * 0.6 - 0.3, 0, TAU); g.fill();
                    g.strokeStyle = "rgba(235,250,250,.45)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, 40, 14, 0, 0, TAU); g.stroke();
                } else if (i % 3 === 1) {                                              // a coral reef: dark water, bright heads
                    g.fillStyle = "rgba(20,90,100,.35)"; g.beginPath(); g.ellipse(x, y, 40, 17, 0, 0, TAU); g.fill();
                    for (let k = 0; k < 7; k++) { g.fillStyle = ["#f08aa0", "#f6b05a", "#d487e0", "#ff9a7a"][k % 4]; g.beginPath(); g.arc(x + (R2() - 0.5) * 56, y + (R2() - 0.5) * 18, 3 + R2() * 4, 0, TAU); g.fill(); }
                } else {                                                               // kelp: swaying dark fronds
                    g.strokeStyle = "rgba(20,90,60,.55)"; g.lineWidth = 2.4; g.lineCap = "round";
                    for (let k = 0; k < 5; k++) { const bx = x + (k - 2) * 7; g.beginPath(); g.moveTo(bx, y + 8); g.quadraticCurveTo(bx + 7, y - 4, bx - 2, y - 14 - R2() * 6); g.stroke(); }
                }
            });
        }
        // the sky above the world's edge: stars, a moon, nebulae, constellations, planets
        const sky = g.createLinearGradient(0, 0, 0, SKY_EDGE + 40);
        sky.addColorStop(0, "#07061a"); sky.addColorStop(0.7, "#1d1748"); sky.addColorStop(1, "#33306a");
        g.fillStyle = sky; g.fillRect(0, 0, W, SKY_EDGE + 10);
        const neb = (x, y, r, c1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
        g.save(); g.beginPath(); g.rect(0, 0, W, SKY_EDGE); g.clip();
        neb(SPOT.space[0], SPOT.space[1], 460, "rgba(155,107,255,.38)"); neb(SPOT.space[0] + 330, 110, 260, "rgba(95,200,230,.25)"); neb(SPOT.rift[0], SPOT.rift[1], 280, "rgba(255,210,120,.28)"); neb(2350, 160, 300, "rgba(255,120,180,.15)");
        for (let i = 0; i < 900; i++) { const x = R() * W, y = R() * SKY_EDGE, r = R() < 0.95 ? 0.6 + R() * 1.4 : 2 + R() * 1.6; g.fillStyle = `rgba(255,248,230,${0.35 + R() * 0.65})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
        // constellations: a quill and an open book
        for (const shape of [[[300, 90], [360, 140], [420, 170], [470, 230], [520, 280]], [[1900, 70], [1960, 120], [2040, 110], [2100, 70], [2040, 160], [1960, 160], [1900, 70]]]) {
            g.strokeStyle = "rgba(220,230,255,.45)"; g.lineWidth = 1.5; g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
            for (const [x, y] of shape) { g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); }
        }
        for (const [x, y, r, c1, ring] of [[1060, 110, 38, "#e07a5a", true], [1700, 80, 22, "#7fd4ff", false], [2520, 250, 40, "#c9a6ff", true], [180, 150, 26, "#ffd36b", false]] as any[]) {
            const pg = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); pg.addColorStop(0, rgba(mixC(hexRgb(c1), [255, 255, 255], 0.4))); pg.addColorStop(1, rgba(mixC(hexRgb(c1), [20, 10, 40], 0.4)));
            g.fillStyle = pg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
            if (ring) { g.strokeStyle = "rgba(255,240,210,.75)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.42, -0.3, 0, TAU); g.stroke(); }
        }
        { const x = 2620, y = 90, r = 60; g.fillStyle = "#fbf6e6"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = "#1d1748"; g.beginPath(); g.arc(x + 26, y - 12, r * 0.9, 0, TAU); g.fill(); }
        g.restore();
        // the world's edge: the sea pours off the rim into the stars, in falls and mist
        const rimY = x => SKY_EDGE + Math.sin(x * 0.011) * 10 + Math.sin(x * 0.004 + 1) * 14;
        g.save(); g.globalCompositeOperation = "lighter";
        for (let i = 0; i < 380; i++) { const x = R() * W, y = rimY(x), l = 30 + R() * 110; const gr = g.createLinearGradient(x, y, x, y - l); gr.addColorStop(0, "rgba(200,235,255,.35)"); gr.addColorStop(1, "rgba(200,235,255,0)"); g.strokeStyle = gr; g.lineWidth = 2 + R() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y - l); g.stroke(); }
        g.restore();
        g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.moveTo(0, rimY(0)); for (let x = 0; x <= W; x += 12) g.lineTo(x, rimY(x) - 3 - Math.abs(Math.sin(x * 0.07)) * 5); for (let x = W; x >= 0; x -= 12) g.lineTo(x, rimY(x) + 5); g.closePath(); g.fill();
        for (let i = 0; i < 70; i++) { const x = R() * W, y = rimY(x); const gr = g.createRadialGradient(x, y, 0, x, y, 50); gr.addColorStop(0, "rgba(230,245,255,.35)"); gr.addColorStop(1, "rgba(230,245,255,0)"); g.fillStyle = gr; g.fillRect(x - 50, y - 50, 100, 100); }

        // ---- 2. the land: each world's country (borders that wander), shaded hills, painted texture ----
        // a coarse grid: each cell belongs to the nearest world (with noise, so borders meander), then the grid is
        // smoothed up to full size, which blends the countries softly into each other
        const CELL = 14, gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL);
        const grid = canvas(gw, gh), gg = grid.getContext("2d"), img = gg.createImageData(gw, gh);
        // (Neon Overdrive stands where the Neon Arcade was: only one of the two is on the map)
        const surged = col.has("overdrive"), replaced = surged ? "arcade" : "overdrive";
        const lands = Object.entries(SPOT as Record<string, any>).filter(([w]) => !["space", "rift", "atlantis", replaced].includes(w)).map(([w, [x, y]]) => ({ w, x, y, c: ground(w), weight: ["hollow", "dunes", "cave"].includes(w) ? 0.55 : 1 }));
        const BASE = [214, 196, 150];
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
            const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, nx = (noise(x / 260, y / 260) - 0.5) * 260, ny = (noise2(x / 260, y / 260) - 0.5) * 260;
            let best = null, bd = 1e9;
            for (const L of lands) { const d = Math.hypot(x + nx - L.x, y + ny - L.y) / L.weight; if (d < bd) { bd = d; best = L; } }
            const fall = Math.min(1, Math.max(0, (bd - 260) / 360));
            let cc = mixC(best.c, BASE, 0.12 + fall * 0.45);
            const shade = (noise(x / 90, y / 90, 3) - 0.5) * 22;                        // painted variation
            cc = cc.map(v => Math.max(0, Math.min(255, v + shade)));
            const k = (j * gw + i) * 4; img.data[k] = cc[0]; img.data[k + 1] = cc[1]; img.data[k + 2] = cc[2]; img.data[k + 3] = 255;
        }
        gg.putImageData(img, 0, 0);
        const soft = canvas(gw, gh), sfg = soft.getContext("2d"); sfg.filter = "blur(2.5px)"; sfg.drawImage(grid, 0, 0);
        g.save(); for (const p of allLand) { g.save(); g.clip(p); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(soft, 0, 0, W, H); g.restore(); }
        // hill shading: light from the north-west on a noise height field
        const hs = canvas(gw, gh), hg = hs.getContext("2d"), himg = hg.createImageData(gw, gh);
        const height = (x, y) => noise(x / 420, y / 420, 5);
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
            const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, s = (height(x - CELL, y - CELL) - height(x + CELL, y + CELL)) * 900;
            const k = (j * gw + i) * 4, a = Math.min(90, Math.abs(s) * 2.2);
            if (s > 0) { himg.data[k] = 255; himg.data[k + 1] = 250; himg.data[k + 2] = 230; } else { himg.data[k] = 50; himg.data[k + 1] = 35; himg.data[k + 2] = 25; }
            himg.data[k + 3] = a;
        }
        hg.putImageData(himg, 0, 0);
        const hsoft = canvas(gw, gh), hsg = hsoft.getContext("2d"); hsg.filter = "blur(2px)"; hsg.drawImage(hs, 0, 0);
        for (const p of allLand) { g.save(); g.clip(p); g.globalAlpha = 0.55; g.drawImage(hsoft, 0, 0, W, H); g.restore(); }
        // paper grain over the land
        for (let i = 0; i < 7000; i++) { const x = R() * W, y = SKY_EDGE + R() * (H - SKY_EDGE); if (!onMain(x, y)) continue; g.fillStyle = R() < 0.5 ? "rgba(70,50,25,.07)" : "rgba(255,250,230,.08)"; g.fillRect(x, y, 2 + R() * 4, 1 + R() * 2); }
        g.restore();
        // beaches along the warm south and east, cliffs hatched along the cold north and west
        g.save(); g.clip(land);
        g.strokeStyle = "rgba(246,226,170,.95)"; g.lineWidth = 26; g.save(); g.beginPath(); g.rect(300, 2250, 2300, 600); g.rect(2250, 1500, 400, 900); g.clip(); g.stroke(land); g.restore();
        g.restore();
        g.strokeStyle = INK; g.lineWidth = 1.6;
        for (let i = 0; i < coastPts.length; i += 2) {
            const [x, y] = coastPts[i]; if (!(y < 1000 || x < 400)) continue;
            const [ax, ay] = coastPts[(i + 1) % coastPts.length], dx = ax - x, dy = ay - y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x - nx * 16, y - ny * 16); g.stroke();
        }

        // ---- 3. rivers (ink banks, water, a shine), with their names ----
        g.lineCap = "round"; g.lineJoin = "round";
        for (const r of RIVERS) {
            const pts = rough(r.pts.concat([r.pts[r.pts.length - 1]]), R, 0.1, 3).slice(0, -2).concat([r.pts[r.pts.length - 1]]), p = pathOf(pts, false);
            g.strokeStyle = INK; g.lineWidth = r.w + 5; g.stroke(p);
            g.strokeStyle = r.choc ? "#7a4a2a" : "#6fb4cc"; g.lineWidth = r.w; g.stroke(p);
            g.strokeStyle = r.choc ? "rgba(255,220,180,.4)" : "rgba(255,255,255,.45)"; g.lineWidth = r.w * 0.25; g.stroke(p);
            if (r.name) textAlong(g, r.name, r.pts, 26, "rgba(30,70,100,.8)", 0.45);
        }
        // the beaches: a strip of pale sand, then wet sand, just inside the shore (snow and ice countries stay white)
        g.save(); g.clip(land); g.lineJoin = "round";
        g.strokeStyle = "rgba(246,228,172,.8)"; g.lineWidth = 34; g.stroke(land);
        g.strokeStyle = "rgba(200,170,110,.55)"; g.lineWidth = 14; g.stroke(land);
        g.restore();
        // the coast: a heavy ink line, a fine inner line
        g.strokeStyle = INK; g.lineWidth = 4.5; for (const p of allLand) g.stroke(p);
        g.save(); g.clip(land); g.strokeStyle = "rgba(255,250,230,.55)"; g.lineWidth = 9; g.stroke(land); g.restore();
        // surf: broken white foam along every shore, and rocks just off it
        {
            const R3 = rng(808);
            g.save(); g.lineCap = "round";
            for (const [d, w, a, dash] of [[7, 3.4, 0.85, [16, 7, 4, 9]], [16, 2, 0.5, [8, 14, 3, 12]]] as [number, number, number, number[]][]) {
                g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.setLineDash(dash);
                for (const pts of [coastPts, islePts, ...islets.map(i => i.pts)]) g.stroke(pathOf(offset(pts, d)));
            }
            g.setLineDash([]); g.restore();
            const stacks = [];
            for (let i = 1; i < coastPts.length; i += 5) {
                const p = coastPts[i], q = coastPts[(i + 2) % coastPts.length], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1, d = 34 + R3() * 40;
                const x = p[0] + ty / l * d, y = p[1] - tx / l * d;
                if (y > SKY_EDGE + 40 && x > 50 && x < W - 50 && y < H - 50 && !onLand(x, y) && !Object.values(SPOT).some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 150)) stacks.push([x, y]);
            }
            for (const [x, y] of stacks) {
                g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, y + 4, 24, 8, 0, 0, TAU); g.stroke();
                for (let k = 0; k < 2 + (R3() * 2 | 0); k++) { const rx = x + (k - 0.5) * 11, rh = 14 + R3() * 18; g.fillStyle = k % 2 ? "#7c7468" : "#9a9084"; g.strokeStyle = INK; g.lineWidth = 2;
                    g.beginPath(); g.moveTo(rx - 9, y + 4); g.lineTo(rx - 5, y - rh); g.lineTo(rx + 3, y - rh - 5); g.lineTo(rx + 9, y + 4); g.closePath(); g.fill(); g.stroke(); }
                g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(x - 12, y + 3, 8, 3, 0, 0, TAU); g.fill();
            }
        }

        // ---- the open country between the worlds: rolling hills, grass, copses, hamlets ----
        {
            const spots = Object.values(SPOT), free = (x, y, d) => spots.every(([sx, sy]) => Math.hypot(x - sx, y - sy) > d);
            const items = [];
            for (let y = SKY_EDGE + 120; y < H - 60; y += 64) for (let x = 60; x < W - 60; x += 64) {
                const px = x + (R() - 0.5) * 50, py = y + (R() - 0.5) * 50;
                if (!onMain(px, py) || !free(px, py, 300)) continue;
                const n = noise(px / 220, py / 220), r = R();
                if (n > 0.62 && r < 0.55) items.push(["copse", px, py]);
                else if (n < 0.38 && r < 0.45) items.push(["hill", px, py]);
                else if (r < 0.04 && free(px, py, 420)) items.push(["hamlet", px, py]);
                else if (r < 0.6) items.push(["tuft", px, py]);
            }
            items.sort((a, b) => a[2] - b[2]).forEach(([k, x, y]) => {
                if (k === "hill") hill(g, x, y, 60 + R() * 40, [176, 168, 120]);
                else if (k === "copse") for (let q = 0; q < 4; q++) crown(g, x + (R() - 0.5) * 40, y + (R() - 0.5) * 20, 10 + R() * 6, [96, 140, 70]);
                else if (k === "tuft") { g.strokeStyle = "rgba(80,100,50,.55)"; g.lineWidth = 1.6; g.beginPath(); for (const dx of [-5, 0, 5]) { g.moveTo(x + dx, y); g.lineTo(x + dx * 1.6, y - 9); } g.stroke(); }
                else { for (let q = 0; q < 4; q++) house(g, x + q * 22 - 30, y + (q % 2) * 10, 20, "#efe6d0", ["#a8492a", "#5a6a80", "#7a4a4a"][q % 3], R);
                    if (R() < 0.5) { g.fillStyle = "#d9d0c0"; g.strokeStyle = INK; g.lineWidth = 1.5; g.fillRect(x + 60, y - 50, 16, 50); g.strokeRect(x + 60, y - 50, 16, 50); g.beginPath(); g.moveTo(x + 58, y - 50); g.lineTo(x + 68, y - 66); g.lineTo(x + 78, y - 50); g.closePath(); g.fillStyle = "#5a6a80"; g.fill(); g.stroke(); } }
            });
        }

        // life on the land: ponds, grazing flocks, deer, and birds going over
        {
            const R5 = rng(3131), spots = Object.values(SPOT), free = (x, y, d) => spots.every(([sx, sy]) => Math.hypot(x - sx, y - sy) > d);
            const place = (n, d, fn) => { let got = 0, tries = 0; while (got < n && tries++ < 3000) { const x = 120 + R5() * (W - 240), y = SKY_EDGE + 140 + R5() * (H - SKY_EDGE - 260); if (onMain(x, y) && onMain(x + 40, y) && onMain(x - 40, y) && onMain(x, y + 30) && onMain(x, y - 30) && free(x, y, d)) { fn(x, y); got++; } } };
            place(14, 260, (x, y) => { g.fillStyle = "rgba(60,40,20,.35)"; g.beginPath(); g.ellipse(x + 2, y + 3, 34, 15, 0, 0, TAU); g.fill();
                g.fillStyle = "#79bcd0"; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.ellipse(x, y, 32, 13, 0.1, 0, TAU); g.fill(); g.stroke();
                g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x - 5, y - 2, 14, 4, 0, 3.4, 5.6); g.stroke();
                g.strokeStyle = "rgba(70,100,50,.8)"; g.lineWidth = 1.8; for (const dx of [-30, 26]) { g.beginPath(); g.moveTo(x + dx, y + 8); g.lineTo(x + dx + 1, y - 6); g.stroke(); } });
            place(13, 300, (x, y) => { for (let k = 0; k < 6; k++) { const sx = x + (R5() - 0.5) * 70, sy = y + (R5() - 0.5) * 30;                    // a flock of sheep
                g.fillStyle = "#fbf8ee"; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.ellipse(sx, sy, 6.5, 4.6, 0, 0, TAU); g.fill(); g.stroke();
                g.fillStyle = "#3e2e1e"; g.beginPath(); g.arc(sx + 6, sy - 1, 2.4, 0, TAU); g.fill(); } });
            place(8, 300, (x, y) => { for (let k = 0; k < 3; k++) { const dx = x + k * 22 + (R5() - 0.5) * 8, dy = y + (R5() - 0.5) * 12;                  // deer at the wood's edge
                g.fillStyle = "#a8683a"; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.ellipse(dx, dy, 7, 4, 0, 0, TAU); g.fill(); g.stroke();
                g.beginPath(); g.moveTo(dx + 5, dy - 2); g.lineTo(dx + 9, dy - 9); g.lineTo(dx + 12, dy - 8); g.stroke(); g.beginPath(); g.moveTo(dx - 4, dy + 3); g.lineTo(dx - 4, dy + 9); g.moveTo(dx + 3, dy + 3); g.lineTo(dx + 3, dy + 9); g.stroke();
                g.strokeStyle = "#6a4020"; g.beginPath(); g.moveTo(dx + 10, dy - 8); g.lineTo(dx + 12, dy - 14); g.moveTo(dx + 11, dy - 11); g.lineTo(dx + 15, dy - 13); g.stroke(); } });
            place(10, 240, (x, y) => { g.fillStyle = "rgba(60,40,20,.4)"; g.beginPath(); g.ellipse(x, y + 4, 12, 4, 0, 0, TAU); g.fill(); g.fillStyle = "#e2602a"; g.strokeStyle = INK; g.lineWidth = 1.6;    // a campfire with its tent
                g.beginPath(); g.moveTo(x - 4, y + 2); g.quadraticCurveTo(x - 6, y - 10, x, y - 14); g.quadraticCurveTo(x + 6, y - 8, x + 4, y + 2); g.closePath(); g.fill(); g.stroke();
                g.fillStyle = "#e8d8b0"; g.beginPath(); g.moveTo(x + 14, y + 4); g.lineTo(x + 28, y - 18); g.lineTo(x + 42, y + 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#3e2e1e"; g.beginPath(); g.moveTo(x + 24, y + 4); g.lineTo(x + 28, y - 8); g.lineTo(x + 32, y + 4); g.fill(); });
            g.strokeStyle = "rgba(50,40,30,.8)"; g.lineWidth = 2; g.lineCap = "round";                                                                      // birds going over
            for (let f = 0; f < 9; f++) { const bx = 160 + R5() * (W - 320), by = SKY_EDGE + 200 + R5() * (H - SKY_EDGE - 400); if (!onMain(bx, by)) continue;
                for (let k = 0; k < 5; k++) { const x = bx + k * 16, y = by + Math.abs(k - 2) * 7; g.beginPath(); g.moveTo(x - 6, y - 2); g.quadraticCurveTo(x - 3, y - 6, x, y); g.quadraticCurveTo(x + 3, y - 6, x + 6, y - 2); g.stroke(); } }
        }

        // ---- 4. each country's own landmarks ----
        const near = (w, rad, n, clear, fn, test = onMain) => {
            const [cx, cy] = SPOT[w], pts = [];
            for (let t = 0; pts.length < n && t < n * 25; t++) { const a = R() * TAU, d = clear + Math.sqrt(R()) * (rad - clear), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8; if (test(x, y)) pts.push([x, y]); }
            pts.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => fn(x, y));
        };
        const CLEAR = 150;                                     // (the location itself stands in the middle)
        // ---- the landmarks' style sheet: every country is drawn with these rules, so the atlas reads as one painting ----
        // ink: INK for every outline (1.4 to 2.6 px, round joins and caps). Light: from the north-west, so a lit face is its colour
        // mixed a third of the way to cream and a shaded face a third of the way to violet-brown (lit()/shade()). Things on the
        // ground cast a soft shadow ellipse to the south-east (cast()). Windows are lamp yellow (#ffe9a3), glows are radial gradients
        // that fade to nothing (glow()), snow is #fdfeff over #cfdcee, stone is blue-grey, timber warm brown. Each country keeps one
        // accent colour of its own (the Library's teal, the Volcano's orange, the Factory's yellow-green) and nothing else shouts.
        const LIT = [255, 250, 235], SHADE = [40, 30, 50];
        const lit = (c, k = 0.35) => rgba(mixC(c, LIT, k)), shade = (c, k = 0.35) => rgba(mixC(c, SHADE, k));
        const cast = (x, y, rx, ry) => { g.fillStyle = "rgba(60,40,20,.26)"; g.beginPath(); g.ellipse(x + rx * 0.22, y + ry * 0.25, rx, ry, 0, 0, TAU); g.fill(); };
        const ink = (w = 1.8) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; };
        const poly = (pts, fill, stroke = true) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) g.stroke(); };
        const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
        const mid = (a, b, k) => a + (b - a) * k;
        const smoke = (x, y, n, s, col = "255,255,255", a = 0.55) => { for (let k = 0; k < n; k++) { g.fillStyle = `rgba(${col},${a * (1 - k / n)})`; g.beginPath(); g.arc(x + k * s * 0.35 + Math.sin(k * 1.7) * s * 0.2, y - k * s * 0.8, s * (0.5 + k * 0.18), 0, TAU); g.fill(); } };
        const windowAt = (wx, wy, ww, wh, arch = false) => { g.fillStyle = "#ffe9a3"; g.beginPath(); if (arch) { g.moveTo(wx - ww / 2, wy + wh); g.lineTo(wx - ww / 2, wy + ww / 2); g.arc(wx, wy + ww / 2, ww / 2, Math.PI, TAU); g.lineTo(wx + ww / 2, wy + wh); g.closePath(); } else g.rect(wx - ww / 2, wy, ww, wh); g.fill(); g.strokeStyle = "rgba(62,46,30,.8)"; g.lineWidth = 1; g.stroke(); };

        // ---- Snow Day ----
        // a snow summit: a lit rock face and a shaded one, a snow cap with a dripping edge, a glacier tongue and crags
        const snowSummit = (tx, ty, yb, hw) => {
            const l = tx - hw, r = tx + hw, h = yb - ty;
            ink(2);
            const warm = R() * 0.5; poly([[l, yb], [mid(l, tx, 0.5) - 4, ty + h * 0.38], [tx, ty], [tx + hw * 0.05, yb]], rgba(mixC([170, 184, 207], [196, 178, 170], warm)));
            poly([[tx, ty], [mid(tx, r, 0.42) + 3, ty + h * 0.3], [r, yb], [tx + hw * 0.05, yb]], rgba(mixC([111, 126, 155], [128, 112, 118], warm)));
            g.strokeStyle = "rgba(38,48,80,.38)"; g.lineWidth = 1.5; g.beginPath();
            for (let k = 0; k < 5; k++) { const sx = tx + hw * (0.12 + k * 0.17), sy = ty + h * (0.42 + R() * 0.1); g.moveTo(sx, sy); g.lineTo(sx + hw * 0.08, yb - h * 0.05 * R()); }
            g.stroke();
            const f = 0.44, edge = [[tx - hw * f * 0.95, ty + h * f]];
            for (let k = 1; k <= 6; k++) edge.push([mid(tx - hw * f * 0.95, tx + hw * f * 0.95, k / 6), ty + h * (f + (k % 2 ? 0.07 : -0.01) + R() * 0.03)]);
            g.fillStyle = "#fdfeff"; g.beginPath(); g.moveTo(tx, ty); edge.forEach(([ex, ey]) => g.lineTo(ex, ey)); g.closePath(); g.fill();
            g.save(); g.beginPath(); g.rect(tx, ty - 2, hw, h); g.clip(); g.fillStyle = "#cfdcee"; g.beginPath(); g.moveTo(tx, ty); edge.forEach(([ex, ey]) => g.lineTo(ex, ey)); g.closePath(); g.fill(); g.restore();
            g.beginPath(); g.moveTo(tx - hw * f * 0.95, ty + h * f); edge.forEach(([ex, ey]) => g.lineTo(ex, ey)); g.lineTo(tx, ty); g.lineTo(tx - hw * f * 0.95, ty + h * f); g.strokeStyle = "rgba(62,46,30,.7)"; g.lineWidth = 1.4; g.stroke();
            ink(2); g.beginPath(); g.moveTo(l, yb); g.lineTo(mid(l, tx, 0.5) - 4, ty + h * 0.38); g.lineTo(tx, ty); g.lineTo(mid(tx, r, 0.42) + 3, ty + h * 0.3); g.lineTo(r, yb); g.stroke();
            if (hw > 38) { g.fillStyle = "#bfe3f4"; g.strokeStyle = "rgba(62,46,30,.6)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx + hw * 0.1, ty + h * 0.5); g.quadraticCurveTo(tx + hw * 0.3, ty + h * 0.75, tx + hw * 0.34, yb); g.lineTo(tx + hw * 0.16, yb); g.quadraticCurveTo(tx + hw * 0.1, ty + h * 0.75, tx + hw * 0.1, ty + h * 0.5); g.closePath(); g.fill(); g.stroke(); }
        };
        const snowMassif = (x, y, s) => {
            const w = s * 0.62, tall = R();
            cast(x, y, w * 1.3, s * 0.12);
            const tops = tall < 0.34 ? [[0, 1, 0.62]] : tall < 0.7 ? [[-0.55, 0.72, 0.46], [0.1, 1, 0.6], [0.7, 0.6, 0.42]] : [[-0.32, 0.9, 0.5], [0.42, 0.66, 0.44]];
            tops.sort((a, b) => a[1] - b[1]).forEach(([ox, hh, hw]) => snowSummit(x + ox * w, y - hh * s, y, hw * w));
        };
        const drift = (x, y, w) => {
            g.fillStyle = "#fdfeff"; g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * 0.3, y - w * 0.34, x + w * 0.1, y - w * 0.3, x + w / 2, y); g.closePath(); g.fill();
            g.fillStyle = "#cfdcee"; g.beginPath(); g.moveTo(x + w * 0.05, y - w * 0.2); g.bezierCurveTo(x + w * 0.3, y - w * 0.16, x + w * 0.45, y - w * 0.08, x + w / 2, y); g.lineTo(x + w * 0.1, y); g.closePath(); g.fill();
            g.strokeStyle = "rgba(95,135,180,.75)"; g.lineWidth = 1.5; g.lineCap = "round"; g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * 0.3, y - w * 0.34, x + w * 0.1, y - w * 0.3, x + w / 2, y); g.stroke();
            g.strokeStyle = "rgba(120,160,200,.55)"; g.lineWidth = 1.1; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(x - w * 0.1 + k * w * 0.18, y - w * 0.04 - k * 3, w * 0.12, Math.PI * 1.1, Math.PI * 1.85); g.stroke(); }
        };
        const igloo = (x, y, s, door) => {
            cast(x, y, s * 0.62, s * 0.16);
            g.save(); g.beginPath(); g.moveTo(x - s * 0.55, y); g.bezierCurveTo(x - s * 0.55, y - s * 0.78, x + s * 0.55, y - s * 0.78, x + s * 0.55, y); g.closePath(); g.fillStyle = "#f6fbff"; g.fill(); g.clip();
            g.fillStyle = "rgba(150,180,215,.5)"; g.beginPath(); g.ellipse(x + s * 0.45, y - s * 0.2, s * 0.5, s * 0.7, 0, 0, TAU); g.fill();
            g.strokeStyle = "rgba(100,140,185,.7)"; g.lineWidth = 1.1;
            for (let row = 1; row < 5; row++) { const yy = y - row * s * 0.15; g.beginPath(); g.moveTo(x - s * 0.6, yy); g.lineTo(x + s * 0.6, yy); g.stroke(); for (let k = -4; k <= 4; k++) { const xx = x + (k + (row % 2) * 0.5) * s * 0.2; if (Math.abs(xx - x) < s * (0.58 - row * 0.1)) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy - s * 0.15); g.stroke(); } } }
            g.restore();
            ink(2); g.beginPath(); g.moveTo(x - s * 0.55, y); g.bezierCurveTo(x - s * 0.55, y - s * 0.78, x + s * 0.55, y - s * 0.78, x + s * 0.55, y); g.stroke();
            const dx = x + door * s * 0.34; g.fillStyle = "#f6fbff"; g.beginPath(); g.ellipse(dx, y - s * 0.02, s * 0.2, s * 0.16, 0, Math.PI, TAU); g.rect(dx - s * 0.2, y - s * 0.02, s * 0.4, s * 0.05); g.fill(); ink(1.8); g.stroke();
            g.fillStyle = "#26304a"; g.beginPath(); g.ellipse(dx, y - s * 0.01, s * 0.11, s * 0.1, 0, Math.PI, TAU); g.rect(dx - s * 0.11, y - s * 0.01, s * 0.22, s * 0.03); g.fill();
        };
        const chalet = (x, y, s, wall, roof, tall = 1) => {
            const h = s * 0.62 * tall, w = s, rise = s * 0.6;
            cast(x, y, w * 0.62, s * 0.12);
            ink(1.8);
            g.fillStyle = lit(wall, 0.1); g.fillRect(x - w / 2, y - h, w, h); g.strokeRect(x - w / 2, y - h, w, h);
            g.fillStyle = shade(wall, 0.35); g.fillRect(x + w * 0.1, y - h, w * 0.4, h);
            g.strokeStyle = "rgba(62,46,30,.35)"; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - w / 2, y - h * k / 4); g.lineTo(x + w / 2, y - h * k / 4); g.stroke(); }
            ink(1.8);
            poly([[x - w * 0.62, y - h], [x, y - h - rise], [x + w * 0.62, y - h]], lit(roof, 0.05));
            g.fillStyle = shade(roof, 0.3); g.beginPath(); g.moveTo(x, y - h - rise); g.lineTo(x + w * 0.62, y - h); g.lineTo(x + w * 0.05, y - h); g.closePath(); g.fill();
            g.fillStyle = "#fdfeff"; g.beginPath(); g.moveTo(x - w * 0.65, y - h + 2); g.lineTo(x - w * 0.02, y - h - rise - 3); g.lineTo(x + w * 0.65, y - h + 2); g.lineTo(x + w * 0.56, y - h - 3); g.lineTo(x + w * 0.4, y - h + 3); g.lineTo(x + w * 0.2, y - h - 2); g.lineTo(x, y - h + 4); g.lineTo(x - w * 0.2, y - h - 1); g.lineTo(x - w * 0.4, y - h + 4); g.lineTo(x - w * 0.55, y - h - 2); g.closePath(); g.fill(); ink(1.5); g.stroke();
            g.fillStyle = "#7a5a46"; g.fillRect(x + w * 0.2, y - h - rise * 0.75, w * 0.14, rise * 0.55); g.strokeRect(x + w * 0.2, y - h - rise * 0.75, w * 0.14, rise * 0.55);
            windowAt(x - w * 0.25, y - h * 0.72, w * 0.2, w * 0.2); windowAt(x + w * 0.28, y - h * 0.72, w * 0.18, w * 0.18);
            g.fillStyle = "#6a4630"; g.fillRect(x - w * 0.1, y - h * 0.48, w * 0.2, h * 0.48); g.strokeRect(x - w * 0.1, y - h * 0.48, w * 0.2, h * 0.48);
        };
        const snowCountry = () => {
            const [x, y] = SPOT.snow;
            // dense pines on the outer slopes, a few bare birches among them
            near("snow", 400, 80, CLEAR + 10, (px, py) => { const t = R(); if (t < 0.12) { g.strokeStyle = "#e8e2d6"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 26); g.stroke(); g.strokeStyle = "#5a4a40"; g.lineWidth = 1.5; for (const [dx, dy] of [[-8, -34], [7, -38], [-4, -44]]) { g.beginPath(); g.moveTo(px, py - 22); g.lineTo(px + dx, py + dy); g.stroke(); } } else pine(g, px, py, 28 + R() * 22, [[47, 106, 74], [38, 92, 66], [58, 118, 84]][Math.floor(R() * 3)], true); });
            near("snow", 340, 24, 150, (px, py) => drift(px, py, 48 + R() * 52));
            // the frozen lake: ice with a highlight, cracks, a snow rim, an ice-fishing hut and two skaters
            const lx = x - 215, ly = y + 150;
            g.fillStyle = "#fdfeff"; g.beginPath(); g.ellipse(lx, ly + 2, 112, 54, 0.18, 0, TAU); g.fill();
            g.fillStyle = "#cfe9f7"; ink(2); g.beginPath(); g.ellipse(lx, ly, 100, 44, 0.18, 0, TAU); g.fill(); g.stroke();
            g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(lx - 28, ly - 12, 46, 9, 0.18, 0, TAU); g.fill();
            g.strokeStyle = "rgba(90,140,190,.7)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(lx - 70, ly + 10); g.lineTo(lx - 30, ly + 2); g.lineTo(lx - 8, ly + 18); g.moveTo(lx - 30, ly + 2); g.lineTo(lx - 20, ly - 14); g.moveTo(lx + 30, ly - 8); g.lineTo(lx + 55, ly + 8); g.lineTo(lx + 80, ly + 2); g.stroke();
            g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.1; g.beginPath(); g.ellipse(lx + 20, ly + 10, 34, 12, 0.1, 0.4, 5.2); g.stroke(); g.beginPath(); g.ellipse(lx + 34, ly + 8, 22, 8, 0.1, 3.6, 8.2); g.stroke();
            g.fillStyle = "#26304a"; g.beginPath(); g.ellipse(lx + 52, ly + 12, 6, 2.5, 0, 0, TAU); g.fill();
            for (const [sx, sy] of [[lx + 12, ly + 6], [lx + 44, ly + 16]]) { g.fillStyle = "#c8432f"; g.fillRect(sx - 2, sy - 11, 4, 9); g.fillStyle = "#26304a"; g.fillRect(sx - 1.5, sy - 2, 3, 6); g.fillStyle = "#f2d2b0"; g.beginPath(); g.arc(sx, sy - 14, 2.6, 0, TAU); g.fill(); }
            g.save(); g.translate(lx - 62, ly - 20); ink(1.5); g.fillStyle = "#8a6a4a"; g.fillRect(-12, -14, 24, 14); g.strokeRect(-12, -14, 24, 14); poly([[-15, -14], [0, -24], [15, -14]], "#6a4a34"); g.fillStyle = "#fdfeff"; g.fillRect(-14, -16, 28, 3); g.restore();
            // an igloo village with a camp fire and a sled
            const ix = x + 190, iy = y + 135;
            igloo(ix, iy, 78, -1); igloo(ix + 74, iy + 26, 54, 1); igloo(ix - 22, iy + 62, 46, -1);
            g.fillStyle = "#6a4a34"; g.fillRect(ix + 28, iy + 44, 18, 3); g.fillRect(ix + 31, iy + 41, 12, 3); glow(ix + 38, iy + 40, 28, "255,170,70", 0.6); g.fillStyle = "#ffb43a"; g.beginPath(); g.moveTo(ix + 33, iy + 41); g.quadraticCurveTo(ix + 38, iy + 22, ix + 43, iy + 41); g.closePath(); g.fill();
            smoke(ix + 38, iy + 24, 4, 5, "230,236,245", 0.5);
            // a hamlet of timber chalets and a church in the valley mouth
            const hx = x - 40, hy = y + 238;
            chalet(hx - 74, hy + 8, 44, [186, 140, 96], [168, 72, 54]); chalet(hx - 18, hy - 6, 52, [200, 160, 110], [70, 96, 130]); chalet(hx + 40, hy + 12, 42, [176, 128, 90], [150, 62, 50]);
            { const cx = hx + 98, cy = hy - 2; cast(cx, cy, 30, 8); ink(1.8); g.fillStyle = "#e9e2d2"; g.fillRect(cx - 14, cy - 40, 28, 40); g.strokeRect(cx - 14, cy - 40, 28, 40); g.fillStyle = shade([233, 226, 210], 0.3); g.fillRect(cx + 2, cy - 40, 12, 40); poly([[cx - 18, cy - 40], [cx, cy - 78], [cx + 18, cy - 40]], "#5a6a8a"); g.fillStyle = "#fdfeff"; g.fillRect(cx - 20, cy - 43, 40, 4); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, cy - 78); g.lineTo(cx, cy - 92); g.moveTo(cx - 5, cy - 86); g.lineTo(cx + 5, cy - 86); g.stroke(); windowAt(cx, cy - 32, 8, 14, true); }
            smoke(hx - 8, hy - 52, 4, 5, "235,238,245", 0.5);
            // icebergs drifting off the east coast, most of each one under the water
            for (const [bx, by, bs] of [[x + 330, y - 40, 40], [x + 360, y + 110, 52], [x + 330, y + 250, 34], [x + 300, y - 160, 30]]) {
                if (onLand(bx, by)) continue;
                g.fillStyle = "rgba(140,205,225,.5)"; g.beginPath(); g.ellipse(bx, by + 8, bs * 0.9, bs * 0.32, 0, 0, TAU); g.fill();
                ink(1.7); poly([[bx - bs * 0.6, by + 2], [bx - bs * 0.35, by - bs * 0.5], [bx - bs * 0.1, by - bs * 0.32], [bx + bs * 0.12, by - bs * 0.8], [bx + bs * 0.42, by - bs * 0.4], [bx + bs * 0.62, by + 2]], "#f3fbff");
                g.fillStyle = "#c2dcee"; g.beginPath(); g.moveTo(bx + bs * 0.12, by - bs * 0.8); g.lineTo(bx + bs * 0.42, by - bs * 0.4); g.lineTo(bx + bs * 0.62, by + 2); g.lineTo(bx + bs * 0.1, by + 2); g.closePath(); g.fill();
                g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, by + 4, bs * 0.8, bs * 0.18, 0, 0, TAU); g.stroke();
            }
        };

        // ---- the Haunted Library ----
        const libraryCountry = () => {
            const [x, y] = SPOT.library;
            // a dead wood, with mist between the trunks
            near("library", 330, 26, 190, (tx, ty) => { g.strokeStyle = "#3a2a3a"; g.lineCap = "round"; const br = (x0, y0, a, l, d) => { if (d > 3) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; g.lineWidth = Math.max(1, 5 - d * 1.2); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); br(x1, y1, a - 0.5 + (R() - 0.5) * 0.3, l * 0.65, d + 1); br(x1, y1, a + 0.45 + (R() - 0.5) * 0.3, l * 0.6, d + 1); }; cast(tx, ty, 14, 4); br(tx, ty, -Math.PI / 2 + (R() - 0.5) * 0.3, 28 + R() * 8, 0); });
            // the Library itself: a long gothic hall with a bell tower, round corner towers, buttresses, lit arched windows and a book carved over the door
            const bx = x + 215, by = y + 120, S = 1;
            cast(bx, by, 170, 26);
            const stone = [150, 142, 168], slate = [74, 62, 96];
            ink(2);
            // the wings
            for (const sx of [-1, 1]) {
                const wx = bx + sx * 104;
                g.fillStyle = lit(stone, 0.12); g.fillRect(wx - 46, by - 74, 92, 74); g.strokeRect(wx - 46, by - 74, 92, 74);
                g.fillStyle = shade(stone, 0.25); g.fillRect(wx + (sx > 0 ? 10 : 0), by - 74, 36, 74);
                poly([[wx - 52, by - 74], [wx - 38, by - 100], [wx + 38, by - 100], [wx + 52, by - 74]], lit(slate, 0.05));
                g.strokeStyle = "rgba(20,14,40,.45)"; g.lineWidth = 1; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(wx + k * 11, by - 100); g.lineTo(wx + k * 13, by - 74); g.stroke(); } ink(2);
                for (const k of [-1, 0, 1]) { windowAt(wx + k * 26, by - 60, 11, 30, true); }
                for (const bxx of [-46, 46]) { g.fillStyle = lit(stone, 0); poly([[wx + bxx - 4, by], [wx + bxx - 4, by - 56], [wx + bxx + 4, by - 70], [wx + bxx + 4, by]], g.fillStyle); }
            }
            // round corner towers with cone roofs
            for (const sx of [-1, 1]) {
                const tx = bx + sx * 168, ty = by;
                g.fillStyle = lit(stone, 0.1); g.fillRect(tx - 20, ty - 118, 40, 118); g.strokeRect(tx - 20, ty - 118, 40, 118);
                g.fillStyle = shade(stone, 0.3); g.fillRect(tx + 2, ty - 118, 18, 118);
                poly([[tx - 26, ty - 118], [tx, ty - 176], [tx + 26, ty - 118]], lit(slate, 0.0)); g.fillStyle = shade(slate, 0.2); g.beginPath(); g.moveTo(tx, ty - 176); g.lineTo(tx + 26, ty - 118); g.lineTo(tx + 3, ty - 118); g.closePath(); g.fill();
                g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(tx, ty - 176); g.lineTo(tx, ty - 192); g.stroke(); poly([[tx, ty - 192], [tx + 12, ty - 187], [tx, ty - 182]], "#7fe0c4");
                windowAt(tx, ty - 98, 9, 22, true); windowAt(tx, ty - 58, 9, 22, true);
            }
            // the central hall with its gable, a rose window, the great doors and steps
            g.fillStyle = lit(stone, 0.18); g.fillRect(bx - 56, by - 112, 112, 112); ink(2); g.strokeRect(bx - 56, by - 112, 112, 112);
            g.fillStyle = shade(stone, 0.25); g.fillRect(bx + 14, by - 112, 42, 112);
            poly([[bx - 62, by - 112], [bx, by - 156], [bx + 62, by - 112]], lit(slate, 0.1)); g.fillStyle = shade(slate, 0.25); g.beginPath(); g.moveTo(bx, by - 156); g.lineTo(bx + 62, by - 112); g.lineTo(bx + 6, by - 112); g.closePath(); g.fill(); ink(2); g.beginPath(); g.moveTo(bx - 62, by - 112); g.lineTo(bx, by - 156); g.lineTo(bx + 62, by - 112); g.stroke();
            g.fillStyle = "#7fe0c4"; g.beginPath(); g.arc(bx, by - 92, 15, 0, TAU); g.fill(); ink(2); g.stroke(); g.strokeStyle = "rgba(20,40,60,.7)"; g.lineWidth = 1.3; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.moveTo(bx, by - 92); g.lineTo(bx + Math.cos(a) * 15, by - 92 + Math.sin(a) * 15); g.stroke(); } g.beginPath(); g.arc(bx, by - 92, 7, 0, TAU); g.stroke();
            glow(bx, by - 92, 40, "127,224,196", 0.35);
            g.fillStyle = "#3a2a4a"; g.beginPath(); g.moveTo(bx - 17, by); g.lineTo(bx - 17, by - 36); g.arc(bx, by - 36, 17, Math.PI, TAU); g.lineTo(bx + 17, by); g.closePath(); g.fill(); ink(2); g.stroke();
            g.strokeStyle = "rgba(255,233,163,.8)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx, by - 52); g.lineTo(bx, by); g.stroke(); glow(bx, by - 18, 26, "255,233,163", 0.3);
            // the open book carved over the doors
            g.fillStyle = "#f3e8c8"; ink(1.4); g.beginPath(); g.moveTo(bx, by - 62); g.quadraticCurveTo(bx - 10, by - 68, bx - 20, by - 62); g.lineTo(bx - 20, by - 50); g.quadraticCurveTo(bx - 10, by - 56, bx, by - 50); g.quadraticCurveTo(bx + 10, by - 56, bx + 20, by - 50); g.lineTo(bx + 20, by - 62); g.quadraticCurveTo(bx + 10, by - 68, bx, by - 62); g.closePath(); g.fill(); g.stroke();
            for (let k = 0; k < 4; k++) { g.fillStyle = "#c9bfa4"; g.fillRect(bx - 28 - k * 3, by - k * 3 - 3, 56 + k * 6, 3); }
            // the bell tower above the hall
            g.fillStyle = lit(stone, 0.2); g.fillRect(bx - 18, by - 214, 36, 62); ink(2); g.strokeRect(bx - 18, by - 214, 36, 62); g.fillStyle = shade(stone, 0.28); g.fillRect(bx + 3, by - 214, 15, 62);
            poly([[bx - 24, by - 214], [bx, by - 262], [bx + 24, by - 214]], lit(slate, 0.0)); g.fillStyle = shade(slate, 0.22); g.beginPath(); g.moveTo(bx, by - 262); g.lineTo(bx + 24, by - 214); g.lineTo(bx + 4, by - 214); g.closePath(); g.fill();
            g.fillStyle = "#f3e8c8"; g.beginPath(); g.arc(bx, by - 190, 11, 0, TAU); g.fill(); ink(1.6); g.stroke(); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx, by - 190); g.lineTo(bx, by - 197); g.moveTo(bx, by - 190); g.lineTo(bx + 5, by - 188); g.stroke();
            g.fillStyle = "#2a1c3a"; g.fillRect(bx - 7, by - 228, 14, 12); g.beginPath(); g.moveTo(bx - 9, by - 228); g.lineTo(bx, by - 240); g.lineTo(bx + 9, by - 228); g.fill();
            g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, by - 262); g.lineTo(bx, by - 282); g.stroke(); poly([[bx, by - 282], [bx + 14, by - 277], [bx, by - 272]], "#7fe0c4");
            // lamp posts along the path, books floating over the roofs, bats
            for (const lxp of [bx - 74, bx + 74]) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(lxp, by + 18); g.lineTo(lxp, by - 12); g.stroke(); glow(lxp, by - 16, 22, "127,224,196", 0.55); g.fillStyle = "#c9fff0"; g.beginPath(); g.arc(lxp, by - 15, 4, 0, TAU); g.fill(); }
            for (const [fx, fy, rot] of [[bx - 120, by - 210, -0.3], [bx + 130, by - 235, 0.25], [bx + 40, by - 300, 0.1], [bx - 66, by - 285, -0.2], [bx + 190, by - 170, 0.35]]) {
                g.save(); g.translate(fx, fy); g.rotate(rot); glow(0, 0, 30, "127,224,196", 0.28); g.fillStyle = "#f3e8c8"; ink(1.3); g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(-9, -9, -18, -3); g.lineTo(-18, 8); g.quadraticCurveTo(-9, 2, 0, 8); g.quadraticCurveTo(9, 2, 18, 8); g.lineTo(18, -3); g.quadraticCurveTo(9, -9, 0, -3); g.closePath(); g.fill(); g.stroke(); g.restore();
            }
            g.fillStyle = "#2a1c3a"; for (const [ax, ay] of [[bx - 150, by - 250], [bx + 160, by - 270], [bx + 100, by - 215]]) { g.beginPath(); g.moveTo(ax - 9, ay - 2); g.quadraticCurveTo(ax - 4, ay - 8, ax, ay); g.quadraticCurveTo(ax + 4, ay - 8, ax + 9, ay - 2); g.quadraticCurveTo(ax + 4, ay + 3, ax, ay + 2); g.quadraticCurveTo(ax - 4, ay + 3, ax - 9, ay - 2); g.fill(); }
            // a leaning stack of giant books, and a hedge maze in front of the hall
            const sbx = x - 195, sby = y + 80; cast(sbx, sby, 50, 10);
            ([[44, 14, "#7a3a4a", 0], [38, 12, "#3a5a7a", 2], [42, 13, "#5a7a3a", -3], [30, 11, "#8a6a2a", 4], [34, 10, "#6a3a7a", -2]] as [number, number, string, number][]).forEach(([bw, bh, c, off], i, arr) => { const yy = sby - arr.slice(0, i).reduce((a, b) => a + b[1], 0); g.fillStyle = c; ink(1.6); g.fillRect(sbx - bw / 2 + off, yy - bh, bw, bh); g.strokeRect(sbx - bw / 2 + off, yy - bh, bw, bh); g.fillStyle = "#f3e8c8"; g.fillRect(sbx - bw / 2 + off + 3, yy - bh + 3, bw - 6, 2); });
            g.strokeStyle = "#2f4a3a"; g.lineWidth = 5; g.lineCap = "square"; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(bx - 150 + k * 18, by + 52 - (k % 2) * 4); g.lineTo(bx - 150 + k * 18, by + 80); } g.moveTo(bx - 150, by + 80); g.lineTo(bx - 82, by + 80); g.moveTo(bx - 132, by + 66); g.lineTo(bx - 100, by + 66); g.stroke(); g.lineCap = "round";
            // the graveyard behind an iron fence, with crosses, a crypt and a few ghosts
            const gx = x - 250, gy = y + 150;
            g.strokeStyle = "#3a3a4a"; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(gx + k * 16, gy + 30); g.lineTo(gx + k * 16, gy + 8); g.stroke(); g.fillStyle = "#3a3a4a"; g.beginPath(); g.moveTo(gx + k * 16 - 3, gy + 8); g.lineTo(gx + k * 16, gy + 2); g.lineTo(gx + k * 16 + 3, gy + 8); g.fill(); } g.beginPath(); g.moveTo(gx - 2, gy + 20); g.lineTo(gx + 130, gy + 20); g.stroke();
            for (let k = 0; k < 7; k++) { const px = gx + 8 + k * 18, py = gy + 4 - (k % 3) * 12 - 6; cast(px, py + 2, 8, 2.5); g.fillStyle = "#9a9aa8"; ink(1.4); g.beginPath(); if (k % 3 === 1) { g.rect(px - 2, py - 18, 4, 18); g.rect(px - 7, py - 13, 14, 4); } else { g.moveTo(px - 7, py); g.lineTo(px - 7, py - 14); g.arc(px, py - 14, 7, Math.PI, TAU); g.lineTo(px + 7, py); g.closePath(); } g.fill(); g.stroke(); }
            { const cx = gx + 150, cy = gy - 6; cast(cx, cy, 24, 6); g.fillStyle = lit([130, 126, 146], 0.1); ink(1.8); g.fillRect(cx - 18, cy - 24, 36, 24); g.strokeRect(cx - 18, cy - 24, 36, 24); poly([[cx - 22, cy - 24], [cx, cy - 40], [cx + 22, cy - 24]], lit([100, 94, 120], 0)); g.fillStyle = "#15101e"; g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx - 6, cy - 12); g.arc(cx, cy - 12, 6, Math.PI, TAU); g.lineTo(cx + 6, cy); g.fill(); }
            for (const [px, py] of [[gx + 40, gy - 42], [gx + 96, gy - 56]]) { glow(px, py, 22, "200,235,255", 0.3); g.fillStyle = "rgba(235,245,255,.75)"; g.beginPath(); g.arc(px, py, 7, Math.PI, TAU); g.lineTo(px + 7, py + 12); g.lineTo(px + 3.5, py + 9); g.lineTo(px, py + 13); g.lineTo(px - 3.5, py + 9); g.lineTo(px - 7, py + 12); g.closePath(); g.fill(); g.fillStyle = "#26304a"; g.fillRect(px - 3, py - 2, 1.6, 3); g.fillRect(px + 2, py - 2, 1.6, 3); }
            glow(x, y, 330, "220,220,240", 0.16);
        };

        // ---- the Robot Factory ----
        const robotCountry = () => {
            const [x, y] = SPOT.robot;
            g.strokeStyle = INK; g.lineWidth = 3; for (const off of [0, 14]) { g.beginPath(); g.moveTo(x - 300, y + 170 + off); g.lineTo(x + 260, y + 120 + off); g.stroke(); }
            g.lineWidth = 2; for (let k = 0; k < 28; k++) { const t = k / 27, rx = x - 300 + t * 560, ry = y + 170 - t * 50; g.beginPath(); g.moveTo(rx, ry - 3); g.lineTo(rx, ry + 17); g.stroke(); }
            const steel = [122, 133, 148], brick = [160, 98, 80];
            const tank = (tx, ty, w, h, c) => { cast(tx, ty, w * 0.6, 6); ink(1.8); g.fillStyle = lit(c, 0.2); g.fillRect(tx - w / 2, ty - h, w, h); g.strokeRect(tx - w / 2, ty - h, w, h); g.fillStyle = shade(c, 0.3); g.fillRect(tx + w * 0.1, ty - h, w * 0.4, h); g.beginPath(); g.ellipse(tx, ty - h, w / 2, 5, 0, 0, TAU); g.fillStyle = lit(c, 0.4); g.fill(); g.stroke(); g.strokeStyle = "rgba(40,30,50,.35)"; g.lineWidth = 1; for (const q of [0.3, 0.65]) { g.beginPath(); g.moveTo(tx - w / 2, ty - h * q); g.lineTo(tx + w / 2, ty - h * q); g.stroke(); } };
            const stack = (sx, sy, h, w) => { cast(sx, sy, w, 5); ink(1.8); poly([[sx - w / 2, sy], [sx - w * 0.36, sy - h], [sx + w * 0.36, sy - h], [sx + w / 2, sy]], lit(brick, 0.1)); g.fillStyle = shade(brick, 0.3); g.beginPath(); g.moveTo(sx + w * 0.05, sy); g.lineTo(sx + w * 0.05, sy - h); g.lineTo(sx + w * 0.36, sy - h); g.lineTo(sx + w / 2, sy); g.closePath(); g.fill(); g.fillStyle = "#e8d34a"; for (const q of [0.55, 0.75]) g.fillRect(sx - w * (0.46 - (1 - q) * 0.1), sy - h * q - 2, w * 0.9 * (0.82 + q * 0.1), 4); smoke(sx, sy - h - 4, 5, w * 0.35, "150,150,160", 0.55); };
            const cooler = (cx, cy, w, h) => { cast(cx, cy, w * 0.6, 6); ink(1.8); g.beginPath(); g.moveTo(cx - w / 2, cy); g.quadraticCurveTo(cx - w * 0.28, cy - h * 0.55, cx - w * 0.34, cy - h); g.lineTo(cx + w * 0.34, cy - h); g.quadraticCurveTo(cx + w * 0.28, cy - h * 0.55, cx + w / 2, cy); g.closePath(); g.fillStyle = lit([200, 196, 190], 0.1); g.fill(); g.stroke(); g.save(); g.clip(); g.fillStyle = shade([200, 196, 190], 0.3); g.fillRect(cx + w * 0.05, cy - h, w, h); g.restore(); g.beginPath(); g.ellipse(cx, cy - h, w * 0.34, 5, 0, 0, TAU); g.fillStyle = "#4a4a58"; g.fill(); g.stroke(); smoke(cx, cy - h - 4, 5, w * 0.3, "245,245,250", 0.6); };
            const hall = (hx, hy, w, h, n) => {
                cast(hx, hy, w * 0.58, 8); ink(1.8); g.fillStyle = lit(steel, 0.15); g.fillRect(hx - w / 2, hy - h, w, h); g.strokeRect(hx - w / 2, hy - h, w, h); g.fillStyle = shade(steel, 0.25); g.fillRect(hx + w * 0.34, hy - h, w * 0.16, h);
                const sw = w / n; for (let k = 0; k < n; k++) { const x0 = hx - w / 2 + k * sw; poly([[x0, hy - h], [x0, hy - h - 18], [x0 + sw, hy - h]], lit([150, 100, 90], 0.05)); g.fillStyle = "#cfe6f2"; g.fillRect(x0 + 2, hy - h - 15 + (k % 2), 4, 8); }
                for (let k = 0; k < n; k++) { g.fillStyle = "#ffe9a3"; g.fillRect(hx - w / 2 + sw * (k + 0.5) - 6, hy - h * 0.72, 12, 9); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(hx - w / 2 + sw * (k + 0.5) - 6, hy - h * 0.72, 12, 9); }
                g.fillStyle = "#4a5260"; g.fillRect(hx - w * 0.14, hy - h * 0.45, w * 0.28, h * 0.45); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(hx - w * 0.14, hy - h * 0.45, w * 0.28, h * 0.45); g.strokeStyle = "#e8d34a"; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(hx - w * 0.14 + k * w * 0.07, hy); g.lineTo(hx - w * 0.14 + k * w * 0.07 + 8, hy - 7); g.stroke(); }
            };
            const gear = (cx, cy, r, n, c) => { g.save(); g.translate(cx, cy); g.fillStyle = lit(c, 0.2); ink(1.8); g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = k / (n * 2) * TAU, rr = k % 2 ? r * 0.82 : r; g.lineTo(Math.cos(a - 0.14) * rr, Math.sin(a - 0.14) * rr); g.lineTo(Math.cos(a + 0.14) * rr, Math.sin(a + 0.14) * rr); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#4a5260"; g.beginPath(); g.arc(0, 0, r * 0.32, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#e8d34a"; g.beginPath(); g.arc(0, 0, r * 0.12, 0, TAU); g.fill(); g.restore(); };
            const fx = x - 215, fy = y + 70;
            tank(fx - 150, fy + 20, 34, 46, [150, 160, 170]); tank(fx - 112, fy + 30, 30, 36, [190, 150, 90]);
            stack(fx - 60, fy - 10, 100, 24); stack(fx - 28, fy - 20, 128, 24);
            hall(fx + 70, fy + 10, 170, 66, 4);
            cooler(fx + 196, fy - 6, 58, 80); cooler(fx + 252, fy + 6, 50, 64);
            // a crane arm over the dock, a conveyor from the hall down to the rails, a half-buried gear and pipes
            ink(2); g.strokeStyle = "#e8d34a"; g.lineWidth = 4; g.beginPath(); g.moveTo(fx + 80, fy + 40); g.lineTo(fx + 80, fy - 110); g.lineTo(fx + 150, fy - 94); g.stroke(); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx + 80, fy - 110); g.lineTo(fx + 20, fy - 100); g.stroke(); g.beginPath(); g.moveTo(fx + 40, fy - 102); g.lineTo(fx + 40, fy - 70); g.stroke(); g.fillStyle = "#c8432f"; g.fillRect(fx + 34, fy - 70, 12, 10); g.strokeRect(fx + 34, fy - 70, 12, 10);
            g.strokeStyle = "#4a5260"; g.lineWidth = 9; g.beginPath(); g.moveTo(fx + 120, fy + 48); g.lineTo(fx + 250, fy + 110); g.stroke(); g.strokeStyle = "#8a96a6"; g.lineWidth = 5; g.stroke(); g.strokeStyle = INK; g.lineWidth = 1; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]);
            for (const [bxx, byy] of [[fx + 160, fy + 76], [fx + 205, fy + 96]]) { g.fillStyle = "#e8d34a"; ink(1.4); g.fillRect(bxx - 6, byy - 9, 12, 9); g.strokeRect(bxx - 6, byy - 9, 12, 9); }
            gear(fx - 20, fy + 80, 44, 10, [160, 170, 180]); gear(fx + 22, fy + 96, 26, 8, [190, 160, 90]);
            g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(fx - 150, fy + 20); g.lineTo(fx - 120, fy + 10); g.lineTo(fx - 100, fy + 4); g.stroke(); g.strokeStyle = "#7a8594"; g.lineWidth = 4; g.stroke();
            // robots going about their work, a lit sign, a few more sheds at the edge of the works
            for (const [rx, ry, dir] of [[x + 30, y + 120, 1], [x - 120, y + 150, -1], [x + 120, y + 98, 1]]) { cast(rx, ry, 11, 3); ink(1.5); g.fillStyle = lit([180, 190, 205], 0.1); g.fillRect(rx - 7, ry - 22, 14, 14); g.strokeRect(rx - 7, ry - 22, 14, 14); g.fillStyle = lit([210, 215, 225], 0.1); g.fillRect(rx - 5, ry - 33, 10, 10); g.strokeRect(rx - 5, ry - 33, 10, 10); g.fillStyle = "#7fe08a"; g.fillRect(rx - 3, ry - 30, 2.4, 3); g.fillRect(rx + 1, ry - 30, 2.4, 3); g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(rx, ry - 33); g.lineTo(rx, ry - 39); g.stroke(); g.fillStyle = "#e8d34a"; g.beginPath(); g.arc(rx, ry - 40, 2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(rx - 4, ry - 8); g.lineTo(rx - 4 - dir * 2, ry); g.moveTo(rx + 4, ry - 8); g.lineTo(rx + 4 + dir * 2, ry); g.stroke(); g.beginPath(); g.moveTo(rx - 7, ry - 18); g.lineTo(rx - 12, ry - 12); g.moveTo(rx + 7, ry - 18); g.lineTo(rx + 12, ry - 14); g.stroke(); }
            near("robot", 330, 7, 200, (sx, sy) => hall(sx, sy, 62, 34, 2), (px, py) => onMain(px, py) && ranges.every(q => Math.hypot(q[0] - px, q[1] - py) > 120) && Math.hypot(px - SPOT.library[0] - 215, py - SPOT.library[1] - 120) > 260);
        };

        // ---- the Sky Kingdom ----
        const cloud = (cx, cy, s) => {
            const puffs = [[-0.7, 0.1, 0.42], [-0.28, -0.16, 0.58], [0.28, -0.1, 0.52], [0.74, 0.1, 0.4], [0.02, 0.14, 0.5]];
            g.fillStyle = "rgba(160,178,212,.92)"; for (const [dx, dy, r] of puffs) { g.beginPath(); g.arc(cx + dx * s, cy + dy * s + s * 0.13, r * s, 0, TAU); g.fill(); }
            g.fillStyle = "#ffffff"; for (const [dx, dy, r] of puffs) { g.beginPath(); g.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU); g.fill(); }
            g.strokeStyle = "rgba(110,130,175,.5)"; g.lineWidth = 1.5; for (const [dx, dy, r] of puffs) { g.beginPath(); g.arc(cx + dx * s, cy + dy * s, r * s, Math.PI * 1.05, Math.PI * 1.9); g.stroke(); }
        };
        const turret = (tx, ty, w, h, roof) => {
            ink(1.7); g.fillStyle = lit([226, 220, 238], 0.1); g.fillRect(tx - w / 2, ty - h, w, h); g.strokeRect(tx - w / 2, ty - h, w, h); g.fillStyle = shade([226, 220, 238], 0.28); g.fillRect(tx + w * 0.1, ty - h, w * 0.4, h);
            poly([[tx - w * 0.7, ty - h], [tx, ty - h - w * 1.3], [tx + w * 0.7, ty - h]], lit(roof, 0.05)); g.fillStyle = shade(roof, 0.28); g.beginPath(); g.moveTo(tx, ty - h - w * 1.3); g.lineTo(tx + w * 0.7, ty - h); g.lineTo(tx + w * 0.06, ty - h); g.closePath(); g.fill();
            g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(tx, ty - h - w * 1.3); g.lineTo(tx, ty - h - w * 1.3 - 12); g.stroke(); poly([[tx, ty - h - w * 1.3 - 12], [tx + 11, ty - h - w * 1.3 - 8], [tx, ty - h - w * 1.3 - 4]], "#e2483c");
            windowAt(tx, ty - h * 0.62, w * 0.28, h * 0.26, true);
        };
        const floatIsle = (fx, fy, s, castle) => {
            ink(2);
            const rock = [138, 104, 76];
            poly([[fx - s, fy], [fx - s * 0.74, fy + s * 0.5], [fx - s * 0.3, fy + s * 0.92], [fx, fy + s * 1.3], [fx + s * 0.28, fy + s * 0.85], [fx + s * 0.72, fy + s * 0.48], [fx + s, fy]], lit(rock, 0.05));
            g.fillStyle = shade(rock, 0.3); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + s, fy); g.lineTo(fx + s * 0.72, fy + s * 0.48); g.lineTo(fx + s * 0.28, fy + s * 0.85); g.lineTo(fx, fy + s * 1.3); g.closePath(); g.fill();
            g.strokeStyle = "rgba(40,26,20,.4)"; g.lineWidth = 1.4; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(fx - s * (1 - k * 0.2), fy + s * 0.22 * k); g.lineTo(fx + s * (1 - k * 0.24), fy + s * 0.22 * k); g.stroke(); }
            g.strokeStyle = "#4f8a3a"; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const rx = fx - s * 0.8 + k * s * 0.3; g.beginPath(); g.moveTo(rx, fy + s * 0.08); g.quadraticCurveTo(rx + 3, fy + s * 0.3, rx - 2, fy + s * (0.3 + 0.12 * (k % 3))); g.stroke(); }
            g.fillStyle = "#9fe0ff"; ink(1.3); poly([[fx - 4, fy + s * 0.86], [fx, fy + s * 0.7], [fx + 5, fy + s * 0.86], [fx + 1, fy + s * 1.02]], "#9fe0ff");
            ink(2); g.fillStyle = "#86c862"; g.beginPath(); g.ellipse(fx, fy, s, s * 0.3, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,230,.35)"; g.beginPath(); g.ellipse(fx - s * 0.25, fy - s * 0.06, s * 0.6, s * 0.16, 0, 0, TAU); g.fill();
            // a waterfall pouring off the rim into the clouds
            g.fillStyle = "rgba(150,215,245,.85)"; g.fillRect(fx + s * 0.62, fy + s * 0.2, s * 0.1, s * 1.0); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(fx + s * 0.66, fy + s * 0.2, s * 0.025, s * 1.0); g.beginPath(); g.ellipse(fx + s * 0.67, fy + s * 1.2, s * 0.2, s * 0.07, 0, 0, TAU); g.fill();
            if (castle) { turret(fx - s * 0.5, fy + s * 0.04, s * 0.2, s * 0.62, [60, 100, 190]); turret(fx + s * 0.46, fy + s * 0.06, s * 0.2, s * 0.5, [190, 64, 70]); ink(1.8); g.fillStyle = lit([232, 226, 242], 0.08); g.fillRect(fx - s * 0.36, fy - s * 0.52, s * 0.72, s * 0.58); g.strokeRect(fx - s * 0.36, fy - s * 0.52, s * 0.72, s * 0.58); g.fillStyle = shade([232, 226, 242], 0.28); g.fillRect(fx + s * 0.06, fy - s * 0.52, s * 0.3, s * 0.58); for (let k = 0; k < 5; k++) g.fillRect(fx - s * 0.36 + k * s * 0.18, fy - s * 0.52 - s * 0.07, s * 0.1, s * 0.07); turret(fx, fy - s * 0.5, s * 0.26, s * 0.5, [240, 190, 70]); windowAt(fx - s * 0.2, fy - s * 0.38, s * 0.1, s * 0.18, true); windowAt(fx + s * 0.2, fy - s * 0.38, s * 0.1, s * 0.18, true); g.fillStyle = "#6a4630"; g.beginPath(); g.moveTo(fx - s * 0.08, fy + s * 0.06); g.lineTo(fx - s * 0.08, fy - s * 0.12); g.arc(fx, fy - s * 0.12, s * 0.08, Math.PI, TAU); g.lineTo(fx + s * 0.08, fy + s * 0.06); g.fill(); }
            else { g.fillStyle = "#f3e6cc"; ink(1.6); poly([[fx - s * 0.12, fy], [fx - s * 0.08, fy - s * 0.5], [fx + s * 0.08, fy - s * 0.5], [fx + s * 0.12, fy]], "#f3e6cc"); poly([[fx - s * 0.14, fy - s * 0.5], [fx, fy - s * 0.66], [fx + s * 0.14, fy - s * 0.5]], "#c8521f"); g.strokeStyle = "#6a4a2a"; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.5; g.beginPath(); g.moveTo(fx, fy - s * 0.52); g.lineTo(fx + Math.cos(a) * s * 0.38, fy - s * 0.52 + Math.sin(a) * s * 0.38); g.stroke(); } }
            for (const [dx, dy, r] of [[-0.86, 0.02, 0.1], [0.84, 0.04, 0.09], [-0.7, 0.1, 0.08]]) crown(g, fx + dx * s, fy + dy * s - s * 0.05, r * s, [86 + R() * 20, 150, 70]);
        };
        const skyCountry = () => {
            const [x, y] = SPOT.sky;
            const islesAt = [[x - 250, y - 135, 64, true], [x + 220, y - 160, 74, true], [x + 5, y - 262, 46, false]];
            for (const [cx, cy, s] of [[x - 330, y + 70, 70], [x - 190, y + 100, 84], [x - 40, y + 80, 96], [x + 120, y + 106, 88], [x + 270, y + 80, 74], [x + 60, y + 20, 64]]) cloud(cx, cy, s);
            // rope bridges between the islands, a pennant flying from each
            g.strokeStyle = "#6a4a2a"; g.lineWidth = 2.2; g.lineCap = "round";
            for (const [a, b] of [[0, 2], [2, 1]]) { const [ax, ay, as] = islesAt[a], [bx, by, bs] = islesAt[b]; const sx = ax + as * 0.8 * (bx > ax ? 1 : -1), ex = bx - bs * 0.8 * (bx > ax ? 1 : -1); g.beginPath(); g.moveTo(sx, ay); g.quadraticCurveTo((sx + ex) / 2, Math.max(ay, by) + 46, ex, by); g.stroke(); for (let k = 1; k < 9; k++) { const t = k / 9, px = mid(sx, ex, t), py = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * (Math.max(ay, by) + 46) + t * t * by; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 8); g.stroke(); } }
            islesAt.forEach(([fx, fy, s, castle]) => floatIsle(fx, fy, s, castle));
            // a little airship drifting between the islands
            { const ax = x + 112, ay = y - 70; cast(ax, ay + 70, 40, 5); ink(1.8); g.fillStyle = "#e2483c"; g.beginPath(); g.ellipse(ax, ay - 20, 38, 22, 0, 0, TAU); g.fill(); g.stroke(); g.save(); g.beginPath(); g.ellipse(ax, ay - 20, 38, 22, 0, 0, TAU); g.clip(); g.fillStyle = "#fff"; for (let k = -2; k <= 2; k += 2) g.fillRect(ax + k * 12 - 5, ay - 44, 10, 48); g.fillStyle = "rgba(40,30,50,.28)"; g.fillRect(ax + 6, ay - 44, 40, 48); g.restore(); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ax - 14, ay - 2); g.lineTo(ax - 8, ay + 10); g.moveTo(ax + 14, ay - 2); g.lineTo(ax + 8, ay + 10); g.stroke(); g.fillStyle = "#8a6a4a"; g.fillRect(ax - 12, ay + 10, 24, 11); g.strokeRect(ax - 12, ay + 10, 24, 11); poly([[ax + 12, ay + 14], [ax + 26, ay + 10], [ax + 26, ay + 22]], "#f3e8c8"); }
            // sunlight pouring through the clouds
            g.save(); g.globalCompositeOperation = "lighter"; for (const k of [-2, 0, 2]) { const gr = g.createLinearGradient(x + k * 90, y - 250, x + k * 90 + 60, y + 100); gr.addColorStop(0, "rgba(255,240,190,.22)"); gr.addColorStop(1, "rgba(255,240,190,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(x + k * 90 - 10, y - 250); g.lineTo(x + k * 90 + 30, y - 250); g.lineTo(x + k * 90 + 110, y + 100); g.lineTo(x + k * 90 + 10, y + 100); g.closePath(); g.fill(); } g.restore();
        };

        // ---- shared pieces for the next countries ----
        const flag = (fx, fy, c, s = 1) => { ink(1.3); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 16 * s); g.stroke(); poly([[fx, fy - 16 * s], [fx + 12 * s, fy - 12 * s], [fx, fy - 8 * s]], c); };
        const palm = (px, py, s, lean = 1) => {
            g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 9 * s * lean, py - 30 * s, px + 5 * s * lean, py - 56 * s); g.stroke();
            g.strokeStyle = "#8a6038"; g.lineWidth = 3.6 * s; g.stroke();
            const tx = px + 5 * s * lean, ty = py - 56 * s;
            for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.95 + k * (Math.PI * 0.9 / 6); g.fillStyle = k % 2 ? "#3f9a5a" : "#56b36a"; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * 22 * s, ty + Math.sin(a) * 22 * s - 8 * s, tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 18 * s + 12 * s); g.quadraticCurveTo(tx + Math.cos(a) * 20 * s, ty + Math.sin(a) * 12 * s, tx, ty); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
            g.fillStyle = "#7a5030"; for (const dx of [-3, 3]) { g.beginPath(); g.arc(tx + dx * s, ty + 4 * s, 3 * s, 0, TAU); g.fill(); }
        };
        // the road from the Great Hollow to Candy Hills is kept clear of small scenery
        const offLane = (px, py) => { const [ax, ay] = SPOT.hollow, [bx, by] = SPOT.candy, dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - (ax + dx * u), py - (ay + dy * u)) > 80; };
        const keepOff = list => (px, py) => onMain(px, py) && offLane(px, py) && list.every(([qx, qy, qr]) => Math.hypot(px - qx, py - qy) > qr);

        // ---- the Carnival ----
        const bigTop = (bx, by, s) => {
            cast(bx, by + 4, 90 * s, 12 * s);
            const apex = by - 118 * s, wall = by - 40 * s;
            const outline = () => { g.beginPath(); g.moveTo(bx - 76 * s, by); g.lineTo(bx - 76 * s, wall); g.quadraticCurveTo(bx - 56 * s, wall - 56 * s, bx, apex); g.quadraticCurveTo(bx + 56 * s, wall - 56 * s, bx + 76 * s, wall); g.lineTo(bx + 76 * s, by); g.closePath(); };
            g.save(); outline(); g.clip();
            g.fillStyle = "#fff6e6"; g.fillRect(bx - 80 * s, apex, 160 * s, 130 * s);
            for (let k = -6; k < 6; k += 2) { g.fillStyle = "#d8443a"; g.beginPath(); g.moveTo(bx, apex); g.lineTo(bx + k * 14 * s, by); g.lineTo(bx + (k + 1) * 14 * s, by); g.closePath(); g.fill(); }
            g.fillStyle = "rgba(60,30,60,.26)"; g.fillRect(bx + 8 * s, apex, 80 * s, 130 * s); g.fillStyle = "rgba(255,255,235,.22)"; g.fillRect(bx - 80 * s, apex, 30 * s, 130 * s); g.restore();
            ink(2.1); outline(); g.stroke();
            for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#d8443a" : "#fff6e6"; g.beginPath(); g.arc(bx - 66 * s + k * 19 * s, wall + 1, 9.5 * s, 0, Math.PI); g.fill(); ink(1.3); g.stroke(); }
            g.fillStyle = "#3a1c34"; g.beginPath(); g.moveTo(bx - 18 * s, by); g.lineTo(bx - 18 * s, by - 26 * s); g.quadraticCurveTo(bx, by - 46 * s, bx + 18 * s, by - 26 * s); g.lineTo(bx + 18 * s, by); g.fill();
            g.fillStyle = "rgba(255,210,110,.75)"; g.beginPath(); g.moveTo(bx - 11 * s, by); g.lineTo(bx - 11 * s, by - 22 * s); g.quadraticCurveTo(bx, by - 34 * s, bx + 11 * s, by - 22 * s); g.lineTo(bx + 11 * s, by); g.fill();
            flag(bx, apex + 2, "#ffd23f", 1.5); flag(bx - 76 * s, wall, "#3f7fd8", 1); flag(bx + 76 * s, wall, "#a35fd6", 1);
            glow(bx, by - 20 * s, 70 * s, "255,210,110", 0.22);
        };
        const wheel = (wx, wy, r) => {
            cast(wx, wy + r * 1.5, r * 0.8, 8); ink(3); g.strokeStyle = "#6a4a2a"; g.beginPath(); g.moveTo(wx - r * 0.7, wy + r * 1.45); g.lineTo(wx, wy); g.lineTo(wx + r * 0.7, wy + r * 1.45); g.stroke();
            ink(2.4); g.strokeStyle = "#d8443a"; g.beginPath(); g.arc(wx, wy, r, 0, TAU); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = INK; g.beginPath(); g.arc(wx, wy, r * 0.62, 0, TAU); g.stroke();
            g.lineWidth = 1.5; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.strokeStyle = k % 2 ? "#d8443a" : "#fff6e6"; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * r, wy + Math.sin(a) * r); g.stroke(); }
            for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.26, gx = wx + Math.cos(a) * r, gy = wy + Math.sin(a) * r; g.fillStyle = ["#e2483c", "#3f7fd8", "#ffd23f", "#6cc85a", "#a35fd6", "#ff8fb8"][k % 6]; ink(1.3); g.beginPath(); g.moveTo(gx - 6, gy + 3); g.lineTo(gx - 6, gy + 11); g.arc(gx, gy + 11, 6, Math.PI, 0, true); g.lineTo(gx + 6, gy + 3); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#ffe9a3"; g.beginPath(); g.arc(wx + Math.cos(a - 0.13) * r, wy + Math.sin(a - 0.13) * r, 1.6, 0, TAU); g.fill(); }
            g.fillStyle = "#ffd23f"; ink(1.6); g.beginPath(); g.arc(wx, wy, 6, 0, TAU); g.fill(); g.stroke();
        };
        const carousel = (cx, cy, s) => {
            cast(cx, cy + 6, 46 * s, 9 * s); ink(1.8); g.fillStyle = lit([150, 110, 80], 0.1); g.beginPath(); g.ellipse(cx, cy, 44 * s, 11 * s, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#e9d3a8"; g.fillRect(cx - 44 * s, cy - 10 * s, 88 * s, 10 * s); g.strokeRect(cx - 44 * s, cy - 10 * s, 88 * s, 10 * s);
            for (let k = -3; k <= 3; k++) { g.strokeStyle = "#d9b44a"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + k * 12 * s, cy - 10 * s); g.lineTo(cx + k * 12 * s, cy - 34 * s); g.stroke(); if (k % 2) { g.fillStyle = "#fff6e6"; ink(1); g.beginPath(); g.ellipse(cx + k * 12 * s, cy - 18 * s, 5 * s, 3.5 * s, 0, 0, TAU); g.fill(); g.stroke(); } }
            ink(1.8); poly([[cx - 52 * s, cy - 34 * s], [cx, cy - 74 * s], [cx + 52 * s, cy - 34 * s]], "#d8443a");
            g.save(); g.beginPath(); g.moveTo(cx - 52 * s, cy - 34 * s); g.lineTo(cx, cy - 74 * s); g.lineTo(cx + 52 * s, cy - 34 * s); g.closePath(); g.clip();
            for (let k = -4; k < 4; k += 2) { g.fillStyle = "#fff6e6"; g.beginPath(); g.moveTo(cx, cy - 74 * s); g.lineTo(cx + k * 13 * s, cy - 34 * s); g.lineTo(cx + (k + 1) * 13 * s, cy - 34 * s); g.closePath(); g.fill(); }
            g.fillStyle = "rgba(60,30,60,.25)"; g.fillRect(cx + 4 * s, cy - 76 * s, 52 * s, 44 * s); g.restore(); flag(cx, cy - 73 * s, "#ffd23f", 1);
        };
        const stall = (sx, sy, c) => {
            cast(sx, sy + 2, 20, 5); ink(1.5); g.fillStyle = lit([180, 140, 100], 0.15); g.fillRect(sx - 15, sy - 16, 30, 16); g.strokeRect(sx - 15, sy - 16, 30, 16); g.fillStyle = shade([180, 140, 100], 0.3); g.fillRect(sx + 3, sy - 16, 12, 16);
            for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? "#fff6e6" : c; g.beginPath(); g.moveTo(sx - 18 + k * 7.2, sy - 32); g.lineTo(sx - 18 + (k + 1) * 7.2, sy - 32); g.lineTo(sx - 20 + (k + 1) * 8, sy - 22); g.lineTo(sx - 20 + k * 8, sy - 22); g.closePath(); g.fill(); }
            ink(1.4); poly([[sx - 18, sy - 32], [sx + 18, sy - 32], [sx + 20, sy - 22], [sx - 20, sy - 22]], null); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(sx, sy - 9, 3, 0, TAU); g.fill();
        };
        const carnivalCountry = () => {
            const [x, y] = SPOT.carnival;
            // a roller coaster: a looping rail on trestles
            { const gy = y - 6, ptsAt = t => [x + 40 + t * 300, gy - 20 - 62 * Math.abs(Math.sin(t * Math.PI * 2.5)) * (0.6 + 0.4 * t)];
                g.strokeStyle = "#6a4a2a"; g.lineWidth = 1.6; for (let k = 0; k <= 28; k++) { const [px, py] = ptsAt(k / 28); g.beginPath(); g.moveTo(px, py); g.lineTo(px, gy); g.stroke(); }
                const rail = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 80; k++) { const [px, py] = ptsAt(k / 80); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
                rail(6, INK); rail(3.2, "#e2483c"); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(x + 230, gy - 54, 22, 0, TAU); g.stroke(); g.strokeStyle = "#3f7fd8"; g.lineWidth = 3.2; g.stroke();
                g.fillStyle = "#ffd23f"; ink(1.2); const [cx0, cy0] = ptsAt(0.37); g.fillRect(cx0 - 9, cy0 - 10, 18, 8); g.strokeRect(cx0 - 9, cy0 - 10, 18, 8); }
            const taken = [[x - 130, y - 4, 100], [x + 40, y + 120, 60], [x + 190, y + 112, 110]];
            wheel(x - 130, y - 4, 64); carousel(x + 40, y + 128, 1); bigTop(x + 190, y + 118, 1);
            // bunting strung between poles
            { const poles = [[x - 60, y + 100], [x + 40, y + 70], [x + 120, y + 108]]; ink(1.4); g.strokeStyle = "#6a4a2a"; for (const [px, py] of poles) { g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 30); g.stroke(); }
                for (let q = 0; q < poles.length - 1; q++) { const [ax, ay] = poles[q], [bx2, by2] = poles[q + 1]; for (let k = 0; k < 9; k++) { const t = k / 8, px = mid(ax, bx2, t), py = mid(ay, by2, t) - 30 + Math.sin(t * Math.PI) * 10; g.fillStyle = ["#e2483c", "#ffd23f", "#3f7fd8", "#6cc85a"][k % 4]; g.beginPath(); g.moveTo(px - 4, py); g.lineTo(px + 4, py); g.lineTo(px, py + 9); g.closePath(); g.fill(); } } }
            near("carnival", 330, 7, 120, (sx, sy) => stall(sx, sy, ["#3f7fd8", "#e2483c", "#a35fd6", "#2fa57a"][Math.floor(R() * 4)]), keepOff(taken));
            near("carnival", 360, 20, 90, (cx, cy) => { g.fillStyle = ["#e2483c", "#ffd23f", "#3f7fd8", "#ff8fb8"][Math.floor(R() * 4)]; g.beginPath(); g.arc(cx, cy, 2.4, 0, TAU); g.fill(); }, keepOff(taken));
        };

        // ---- the Desert ----
        const pyramid = (px, py, s) => {
            g.fillStyle = "rgba(90,50,20,.28)"; g.beginPath(); g.moveTo(px + s, py); g.lineTo(px, py - s * 0.95); g.lineTo(px + s * 1.9, py + s * 0.12); g.lineTo(px + s * 0.9, py + s * 0.16); g.closePath(); g.fill();
            ink(2); poly([[px - s, py], [px, py - s * 0.95], [px + s * 0.1, py + s * 0.12]], lit([232, 184, 104], 0.28)); poly([[px, py - s * 0.95], [px + s, py], [px + s * 0.1, py + s * 0.12]], shade([232, 184, 104], 0.3));
            g.strokeStyle = "rgba(90,50,20,.35)"; g.lineWidth = 1.2; for (let k = 1; k < 6; k++) { const t = k / 6; g.beginPath(); g.moveTo(px - s * (1 - t), py - s * 0.95 * t + s * 0.06 * (1 - t)); g.lineTo(px + s * 0.1 * (1 - t), py - s * 0.95 * t + s * 0.12 * (1 - t)); g.lineTo(px + s * (1 - t), py - s * 0.95 * t); g.stroke(); }
            poly([[px - s * 0.08, py - s * 0.84], [px, py - s * 0.95], [px + s * 0.08, py - s * 0.84]], "#ffd86a");
        };
        const sphinx = (sx, sy, s) => {
            cast(sx, sy + 2, 54 * s, 9 * s); ink(1.8); const body = [232, 190, 116];
            poly([[sx - 52 * s, sy], [sx - 48 * s, sy - 18 * s], [sx - 20 * s, sy - 24 * s], [sx + 22 * s, sy - 22 * s], [sx + 34 * s, sy - 12 * s], [sx + 52 * s, sy - 10 * s], [sx + 54 * s, sy]], lit(body, 0.2));
            g.fillStyle = shade(body, 0.28); g.fillRect(sx - 10 * s, sy - 9 * s, 64 * s, 9 * s); g.strokeRect(sx - 10 * s, sy - 9 * s, 64 * s, 9 * s);
            poly([[sx - 52 * s, sy - 18 * s], [sx - 56 * s, sy - 48 * s], [sx - 44 * s, sy - 60 * s], [sx - 30 * s, sy - 48 * s], [sx - 26 * s, sy - 22 * s]], lit(body, 0.12));
            poly([[sx - 58 * s, sy - 46 * s], [sx - 44 * s, sy - 62 * s], [sx - 28 * s, sy - 46 * s], [sx - 34 * s, sy - 30 * s], [sx - 52 * s, sy - 30 * s]], "#3f6fb0");
            g.fillStyle = lit(body, 0.2); g.beginPath(); g.ellipse(sx - 43 * s, sy - 42 * s, 8 * s, 10 * s, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(sx - 46 * s, sy - 44 * s, 1.3, 0, TAU); g.arc(sx - 40 * s, sy - 44 * s, 1.3, 0, TAU); g.fill();
        };
        const camel = (cx, cy, s) => {
            g.save(); g.translate(cx, cy); g.scale(s, s); cast(0, 2, 17, 3); const c = lit([200, 150, 90], 0.12);
            for (const [w, col] of [[3.4, INK], [1.8, c]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; for (const lx of [-11, -6, 6, 11]) { g.beginPath(); g.moveTo(lx, -10); g.lineTo(lx + (lx > 0 ? 1 : -1), 0); g.stroke(); } }
            g.fillStyle = c; ink(1.3); g.beginPath(); g.ellipse(0, -15, 15, 7, 0, 0, TAU); g.fill(); g.stroke(); for (const hx of [-5, 5]) { g.beginPath(); g.ellipse(hx, -22, 4.5, 5, 0, 0, TAU); g.fill(); g.stroke(); }
            g.beginPath(); g.moveTo(11, -17); g.quadraticCurveTo(18, -26, 19, -33); g.lineTo(24, -34); g.lineTo(23, -29); g.quadraticCurveTo(21, -22, 15, -12); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#c8442a"; g.fillRect(-9, -21, 18, 4); g.restore();
        };
        const cactus = (kx, ky, s) => {
            cast(kx, ky, 8 * s, 2.5 * s); g.lineCap = "round"; const arms = [[-9, 14, 8], [9, 18, 12]];
            const draw = (w, col) => { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx, ky - 30 * s); g.stroke(); for (const [dx, h, up] of arms) { g.lineWidth = (w - 1.6) * s; g.beginPath(); g.moveTo(kx, ky - h * s * 0.5); g.lineTo(kx + dx * s, ky - h * s * 0.5); g.lineTo(kx + dx * s, ky - (h + up) * s * 0.7); g.stroke(); } };
            draw(7, INK); draw(4.6, "#5a9a50");
        };
        const desertCountry = () => {
            const [x, y] = SPOT.desert; const ox = x + 235, oy = y + 130;
            pyramid(x - 270, y + 196, 46); pyramid(x - 205, y + 160, 82); pyramid(x - 98, y + 204, 56); sphinx(x + 10, y + 214, 1);
            // a ruined temple: broken columns on a plinth
            { const tx = x + 120, ty = y - 120; cast(tx, ty + 4, 70, 9); ink(1.6); poly([[tx - 64, ty], [tx - 56, ty - 10], [tx + 60, ty - 10], [tx + 68, ty]], lit([222, 190, 140], 0.2));
                for (const [dx, h] of [[-48, 46], [-26, 30], [-4, 52], [18, 22], [40, 44]]) { g.fillStyle = lit([232, 206, 160], 0.2); g.fillRect(tx + dx - 5, ty - 10 - h, 10, h); g.strokeRect(tx + dx - 5, ty - 10 - h, 10, h); g.fillStyle = shade([232, 206, 160], 0.28); g.fillRect(tx + dx + 1, ty - 10 - h, 4, h); }
                poly([[tx - 54, ty - 60], [tx - 4, ty - 66], [tx + 2, ty - 58], [tx - 52, ty - 52]], lit([232, 206, 160], 0.2)); }
            // the oasis: a pool ringed with reeds and palms, a caravan arriving
            g.fillStyle = "rgba(70,130,60,.5)"; g.beginPath(); g.ellipse(ox, oy + 2, 66, 31, 0, 0, TAU); g.fill(); g.fillStyle = "#4fa4c6"; ink(2); g.beginPath(); g.ellipse(ox, oy, 52, 24, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(ox - 12, oy - 6, 24, 6, 0, 0, TAU); g.fill();
            g.strokeStyle = "#5a8a3a"; g.lineWidth = 1.8; for (let k = 0; k < 16; k++) { const a = Math.PI * (1.15 + k * 0.07), rx = ox + Math.cos(a) * 50, ry = oy + Math.sin(a) * 23 + 4; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 2, ry - 12 - (k % 3) * 3); g.stroke(); }
            palm(ox - 40, oy - 8, 1.1, -1); palm(ox + 6, oy - 16, 1.25, 1); palm(ox + 44, oy - 6, 1, 1);
            for (let i = 0; i < 3; i++) camel(x + 120 + i * 30, y + 70 + i * 4, 0.9);
            const occ = [[x - 205, y + 190, 130], [x + 10, y + 214, 70], [ox, oy, 80], [x + 120, y - 120, 80], [x + 150, y + 74, 70]];
            near("desert", 420, 9, 150, (kx, ky) => cactus(kx, ky, 0.8 + R() * 0.5), keepOff(occ));
            near("desert", 440, 5, 150, (kx, ky) => { g.fillStyle = "#f2e8d0"; ink(1); g.beginPath(); g.arc(kx, ky - 4, 5, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(kx - 3, ky - 5, 2, 2); g.fillRect(kx + 1, ky - 5, 2, 2); }, keepOff(occ));
        };

        // ---- Coral Reef ----
        const staghorn = (cx, cy, len, ang, c, depth = 0) => { if (depth > 3 || len < 4) return; const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 5 - depth; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = c; g.lineWidth = 3 - depth * 0.6; g.stroke(); staghorn(ex, ey, len * 0.7, ang - 0.5, c, depth + 1); staghorn(ex, ey, len * 0.66, ang + 0.45, c, depth + 1); };
        const brainCoral = (cx, cy, r, c) => { ink(1.5); g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, r, r * 0.7, 0, Math.PI, TAU); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = "rgba(60,20,40,.4)"; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(cx - r * 0.8, cy - k * r * 0.17); g.bezierCurveTo(cx - r * 0.3, cy - k * r * 0.17 - 4, cx + r * 0.2, cy - k * r * 0.17 + 4, cx + r * 0.8, cy - k * r * 0.17); g.stroke(); } };
        const fanCoral = (cx, cy, r, c) => { g.fillStyle = c; ink(1.4); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1; for (let k = 0; k < 6; k++) { const a = Math.PI * (1.2 + k * 0.1); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); } };
        const hut = (hx, hy, s) => {
            cast(hx, hy + 2, 24 * s, 5 * s); g.lineCap = "round"; g.strokeStyle = "#6a4a2a"; g.lineWidth = 2.2; for (const dx of [-14, 14]) { g.beginPath(); g.moveTo(hx + dx * s, hy); g.lineTo(hx + dx * s, hy - 12 * s); g.stroke(); }
            ink(1.6); g.fillStyle = lit([196, 150, 96], 0.15); g.fillRect(hx - 17 * s, hy - 32 * s, 34 * s, 22 * s); g.strokeRect(hx - 17 * s, hy - 32 * s, 34 * s, 22 * s); g.fillStyle = shade([196, 150, 96], 0.3); g.fillRect(hx + 2 * s, hy - 32 * s, 15 * s, 22 * s);
            poly([[hx - 24 * s, hy - 30 * s], [hx, hy - 52 * s], [hx + 24 * s, hy - 30 * s]], lit([200, 160, 70], 0.12)); windowAt(hx - 5 * s, hy - 28 * s, 8 * s, 10 * s, true);
        };
        const coralCountry = () => {
            const [x, y] = SPOT.ocean; const sea = (px, py) => !onLand(px, py) && px < 2650 && px > 2480;
            hut(x + 36, y + 70, 1); hut(x - 6, y + 132, 0.85); hut(x + 50, y + 156, 0.9);
            [[x - 60, y + 40], [x - 90, y + 104], [x - 20, y + 170]].forEach(([ux, uy], i) => { ink(1.2); g.strokeStyle = "#6a4a2a"; g.lineWidth = 2; g.beginPath(); g.moveTo(ux, uy); g.lineTo(ux + 3, uy - 22); g.stroke(); g.fillStyle = i % 2 ? "#e2483c" : "#3f7fd8"; g.beginPath(); g.moveTo(ux - 18, uy - 20); g.quadraticCurveTo(ux + 3, uy - 40, ux + 24, uy - 20); g.closePath(); g.fill(); ink(1.3); g.stroke(); });
            { const wx = x - 30, wy = y + 214; cast(wx, wy + 4, 40, 7); ink(1.8); poly([[wx - 38, wy - 6], [wx + 40, wy - 14], [wx + 28, wy + 4], [wx - 28, wy + 6]], lit([120, 84, 56], 0.1)); g.strokeStyle = "#6a4a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(wx + 2, wy - 10); g.lineTo(wx - 6, wy - 54); g.stroke(); ink(1.4); poly([[wx - 4, wy - 50], [wx - 30, wy - 36], [wx - 8, wy - 24]], "#e9dfc4"); }
            const hues = ["#ff7a8a", "#ffa86a", "#d07ae8", "#ffe07a", "#6fd8c8"];
            for (let k = 0; k < 16; k++) { const px = 2490 + R() * 160, py = 1790 + R() * 270; if (!sea(px, py) || Math.abs(py - 1976) < 36 || (py < 1850 && px > 2520)) continue; const c = hues[Math.floor(R() * hues.length)], r = R(); if (r < 0.4) { for (let b = 0; b < 3; b++) staghorn(px + b * 5, py, 16 + R() * 6, -Math.PI / 2 + (b - 1) * 0.5, c); } else if (r < 0.7) brainCoral(px, py, 12 + R() * 6, c); else fanCoral(px, py, 16 + R() * 6, c); }
        };

        // ---- the Notebook ----
        const notebookCountry = () => {
            const [x, y] = SPOT.paper; g.save(); g.clip(land); g.beginPath(); g.ellipse(x, y, 380, 300, 0, 0, TAU); g.clip();
            g.fillStyle = "rgba(60,40,20,.28)"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x - 330, y - 200 + k * 100, 8, 0, TAU); g.fill(); }
            g.strokeStyle = "rgba(140,90,40,.32)"; g.lineWidth = 6; g.beginPath(); g.arc(x + 60, y - 70, 38, 0.3, TAU - 0.5); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(x + 62, y - 68, 36, 1, 5); g.stroke();
            // pencil sketches of towers, doodled in the margin
            g.strokeStyle = "rgba(70,70,90,.6)"; g.lineWidth = 1.6; g.lineJoin = "round"; const sx = x - 200, sy = y + 50;
            for (const [dx, h, w] of [[0, 90, 26], [34, 130, 30], [72, 76, 22], [100, 104, 26]]) { g.strokeRect(sx + dx, sy - h, w, h); g.beginPath(); g.moveTo(sx + dx - 4, sy - h); g.lineTo(sx + dx + w / 2, sy - h - 22); g.lineTo(sx + dx + w + 4, sy - h); g.stroke(); for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(sx + dx + 3, sy - h + k * 18); g.lineTo(sx + dx + w - 3, sy - h + k * 18 + 3); g.stroke(); } }
            g.beginPath(); g.moveTo(sx - 12, sy); g.lineTo(sx + 140, sy); g.stroke();
            // a paper boat on an ink puddle
            g.fillStyle = "rgba(40,50,110,.4)"; g.beginPath(); g.ellipse(x + 150, y + 150, 70, 22, 0, 0, TAU); g.fill();
            ink(1.5); poly([[x + 112, y + 138], [x + 188, y + 138], [x + 172, y + 158], [x + 128, y + 158]], "#fffdf6"); poly([[x + 150, y + 90], [x + 150, y + 138], [x + 120, y + 138]], "#f0ead6"); poly([[x + 150, y + 90], [x + 182, y + 138], [x + 150, y + 138]], "#d9d2bc");
            g.strokeStyle = "rgba(60,60,80,.55)"; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU * 2.5, r = 4 + k * 0.9; g.lineTo(x - 120 + Math.cos(a) * r, y + 230 + Math.sin(a) * r); } g.stroke();
            g.restore();
            // a giant pencil, an inkwell with its quill, a ruler
            g.save(); g.translate(x + 215, y - 150); g.rotate(-0.5); cast(0, 20, 120, 8); ink(2); const pc = [255, 207, 63];
            g.fillStyle = lit(pc, 0.12); g.fillRect(-92, -12, 168, 24); g.fillStyle = shade(pc, 0.3); g.fillRect(-92, 3, 168, 9); g.strokeRect(-92, -12, 168, 24); g.fillStyle = "#c8c8d0"; g.fillRect(-106, -12, 14, 24); g.strokeRect(-106, -12, 14, 24); g.fillStyle = "#ff9fb4"; g.fillRect(-124, -12, 18, 24); g.strokeRect(-124, -12, 18, 24);
            poly([[76, -12], [112, 0], [76, 12]], "#e9c99a"); poly([[100, -4], [112, 0], [100, 4]], "#44444c"); g.restore();
            { const ix = x - 40, iy = y + 190; cast(ix, iy + 4, 34, 7); ink(1.8); g.fillStyle = lit([40, 50, 110], 0.18); g.beginPath(); g.moveTo(ix - 22, iy); g.quadraticCurveTo(ix - 28, iy - 30, ix - 10, iy - 38); g.lineTo(ix + 10, iy - 38); g.quadraticCurveTo(ix + 28, iy - 30, ix + 22, iy); g.closePath(); g.fill(); g.stroke(); g.fillStyle = shade([40, 50, 110], 0.3); g.fillRect(ix + 6, iy - 36, 14, 34); g.fillStyle = "#d9d2bc"; g.fillRect(ix - 9, iy - 46, 18, 9); g.strokeRect(ix - 9, iy - 46, 18, 9);
                g.fillStyle = "#fffdf6"; g.beginPath(); g.moveTo(ix + 4, iy - 44); g.quadraticCurveTo(ix + 30, iy - 96, ix + 56, iy - 112); g.quadraticCurveTo(ix + 40, iy - 74, ix + 8, iy - 42); g.closePath(); g.fill(); g.stroke(); }
            { const rx = x + 70, ry = y + 250; g.save(); g.translate(rx, ry); g.rotate(-0.04); ink(1.6); g.fillStyle = "rgba(240,220,150,.95)"; g.fillRect(-120, -9, 240, 18); g.strokeRect(-120, -9, 240, 18); g.lineWidth = 1; for (let k = 0; k <= 24; k++) { g.beginPath(); g.moveTo(-120 + k * 10, 9); g.lineTo(-120 + k * 10, 9 - (k % 5 ? 4 : 8)); g.stroke(); } g.restore(); }
            ink(2); g.strokeStyle = "#8a93a0"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 270, y - 130); g.lineTo(x - 270, y - 78); g.arc(x - 258, y - 78, 12, Math.PI, 0, true); g.lineTo(x - 246, y - 126); g.arc(x - 258, y - 126, 12, 0, Math.PI, true); g.lineTo(x - 270, y - 84); g.stroke();
        };

        // ---- the Garden ----
        const windmill = (mx, my, s) => {
            cast(mx, my + 3, 36 * s, 7 * s); ink(2); const w = [238, 226, 200];
            poly([[mx - 24 * s, my], [mx - 14 * s, my - 78 * s], [mx + 14 * s, my - 78 * s], [mx + 24 * s, my]], lit(w, 0.15)); g.fillStyle = shade(w, 0.28); g.beginPath(); g.moveTo(mx + 2 * s, my - 78 * s); g.lineTo(mx + 14 * s, my - 78 * s); g.lineTo(mx + 24 * s, my); g.lineTo(mx + 4 * s, my); g.closePath(); g.fill();
            g.beginPath(); g.moveTo(mx - 14 * s, my - 78 * s); g.lineTo(mx - 24 * s, my); g.moveTo(mx + 14 * s, my - 78 * s); g.lineTo(mx + 24 * s, my); g.stroke();
            poly([[mx - 18 * s, my - 78 * s], [mx, my - 104 * s], [mx + 18 * s, my - 78 * s]], lit([190, 80, 40], 0.1)); g.fillStyle = "#6a4630"; g.beginPath(); g.moveTo(mx - 7 * s, my); g.lineTo(mx - 7 * s, my - 14 * s); g.arc(mx, my - 14 * s, 7 * s, Math.PI, TAU); g.lineTo(mx + 7 * s, my); g.fill(); windowAt(mx, my - 52 * s, 9 * s, 14 * s, true);
            for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.5, hx = mx, hy = my - 80 * s, ex = hx + Math.cos(a) * 58 * s, ey = hy + Math.sin(a) * 58 * s, nx = -Math.sin(a), ny = Math.cos(a); g.strokeStyle = "#6a4a2a"; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke(); g.fillStyle = "rgba(250,244,226,.95)"; ink(1.2); g.beginPath(); g.moveTo(hx + Math.cos(a) * 14 * s, hy + Math.sin(a) * 14 * s); g.lineTo(ex, ey); g.lineTo(ex + nx * 16 * s, ey + ny * 16 * s); g.lineTo(hx + Math.cos(a) * 14 * s + nx * 16 * s, hy + Math.sin(a) * 14 * s + ny * 16 * s); g.closePath(); g.fill(); g.stroke(); }
            g.fillStyle = "#6a4a2a"; g.beginPath(); g.arc(mx, my - 80 * s, 4 * s, 0, TAU); g.fill();
        };
        const barn = (bx, by, s) => {
            cast(bx, by + 3, 44 * s, 8 * s); ink(2); const c = [186, 66, 54];
            poly([[bx - 34 * s, by], [bx - 34 * s, by - 32 * s], [bx - 20 * s, by - 52 * s], [bx + 20 * s, by - 52 * s], [bx + 34 * s, by - 32 * s], [bx + 34 * s, by]], lit(c, 0.1)); g.fillStyle = shade(c, 0.3); g.fillRect(bx + 8 * s, by - 52 * s, 26 * s, 52 * s);
            poly([[bx - 38 * s, by - 32 * s], [bx, by - 66 * s], [bx + 38 * s, by - 32 * s], [bx + 34 * s, by - 52 * s]], "#6a4630");
            g.fillStyle = "#fff6e6"; g.fillRect(bx - 12 * s, by - 28 * s, 24 * s, 28 * s); g.strokeRect(bx - 12 * s, by - 28 * s, 24 * s, 28 * s); g.beginPath(); g.moveTo(bx - 12 * s, by - 28 * s); g.lineTo(bx + 12 * s, by); g.moveTo(bx + 12 * s, by - 28 * s); g.lineTo(bx - 12 * s, by); g.stroke();
            g.fillStyle = lit([200, 200, 205], 0.15); g.fillRect(bx + 44 * s, by - 56 * s, 18 * s, 56 * s); g.strokeRect(bx + 44 * s, by - 56 * s, 18 * s, 56 * s); g.beginPath(); g.ellipse(bx + 53 * s, by - 56 * s, 9 * s, 5 * s, 0, Math.PI, TAU); g.fill(); g.stroke();
        };
        const scarecrow = (sx, sy) => { g.lineCap = "round"; g.strokeStyle = "#6a4a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx, sy - 34); g.moveTo(sx - 16, sy - 26); g.lineTo(sx + 16, sy - 26); g.stroke(); g.fillStyle = "#c26a3a"; g.fillRect(sx - 7, sy - 30, 14, 16); g.fillStyle = "#f0d8a8"; g.beginPath(); g.arc(sx, sy - 38, 6, 0, TAU); g.fill(); ink(1.3); g.stroke(); poly([[sx - 10, sy - 41], [sx, sy - 54], [sx + 10, sy - 41]], "#7a5030"); };
        const greenhouse = (gx, gy, s) => {
            cast(gx, gy + 3, 40 * s, 7 * s); ink(1.8); g.fillStyle = "rgba(200,240,235,.8)"; g.fillRect(gx - 32 * s, gy - 28 * s, 64 * s, 28 * s); poly([[gx - 34 * s, gy - 28 * s], [gx, gy - 52 * s], [gx + 34 * s, gy - 28 * s]], "rgba(200,240,235,.8)"); g.strokeRect(gx - 32 * s, gy - 28 * s, 64 * s, 28 * s);
            g.lineWidth = 1.1; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(gx - 32 * s + k * 12.8 * s, gy - 28 * s); g.lineTo(gx - 32 * s + k * 12.8 * s, gy); g.stroke(); }
            g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(gx - 28 * s, gy - 26 * s); g.lineTo(gx - 14 * s, gy - 26 * s); g.lineTo(gx - 22 * s, gy - 4 * s); g.lineTo(gx - 28 * s, gy - 4 * s); g.fill(); g.fillStyle = "#4fa04a"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(gx - 24 * s + k * 12 * s, gy - 6 * s, 5 * s, 0, TAU); g.fill(); }
        };
        const gardenCountry = () => {
            const [x, y] = SPOT.garden; const taken = [[x + 230, y - 100, 90], [x - 200, y + 190, 100], [x + 130, y + 175, 80], [x - 70, y + 120, 60], [x - 20, y + 40, 40]];
            windmill(x + 230, y - 100, 1.1); barn(x - 200, y + 195, 1); greenhouse(x + 130, y + 175, 1); scarecrow(x - 70, y + 120);
            for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const px = x + 30 + k * 26, py = y - 170 + r * 24; if (onMain(px, py)) { cast(px, py + 8, 9, 3); crown(g, px, py, 10, [86 + (k % 2) * 20, 150, 70]); g.fillStyle = "#e2483c"; g.beginPath(); g.arc(px + 3, py + 1, 1.7, 0, TAU); g.arc(px - 3, py + 4, 1.7, 0, TAU); g.fill(); } }
            near("garden", 380, 6, 120, (hx, hy) => { cast(hx, hy + 2, 14, 4); ink(1.4); g.fillStyle = lit([226, 190, 96], 0.1); g.beginPath(); g.ellipse(hx, hy - 8, 12, 11, 0, Math.PI, TAU); g.lineTo(hx + 12, hy); g.lineTo(hx - 12, hy); g.closePath(); g.fill(); g.stroke(); }, (px, py) => keepOff(taken)(px, py) && Math.hypot(px - SPOT.paper[0], py - SPOT.paper[1]) > 430);
            { const wx = x - 20, wy = y + 40; cast(wx, wy + 2, 14, 4); ink(1.6); g.fillStyle = lit([160, 160, 170], 0.15); g.beginPath(); g.ellipse(wx, wy - 6, 13, 6, 0, 0, TAU); g.fill(); g.stroke(); g.fillRect(wx - 13, wy - 6, 26, 8); g.strokeRect(wx - 13, wy - 6, 26, 8); g.strokeStyle = "#6a4a2a"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(wx - 11, wy - 6); g.lineTo(wx - 11, wy - 26); g.moveTo(wx + 11, wy - 6); g.lineTo(wx + 11, wy - 26); g.stroke(); poly([[wx - 16, wy - 26], [wx, wy - 36], [wx + 16, wy - 26]], "#c8521f"); }
        };

        // ---- Acorn Woods ----
        const acornHut = (hx, hy, s) => {
            cast(hx, hy + 2, 20 * s, 5 * s); ink(1.6); g.fillStyle = lit([190, 130, 70], 0.12); g.beginPath(); g.ellipse(hx, hy - 12 * s, 15 * s, 14 * s, 0, 0, TAU); g.fill(); g.stroke();
            g.fillStyle = "#7a4a22"; g.beginPath(); g.ellipse(hx, hy - 24 * s, 18 * s, 10 * s, 0, Math.PI, TAU); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(hx, hy - 34 * s); g.lineTo(hx + 2, hy - 40 * s); g.stroke(); windowAt(hx, hy - 10 * s, 7 * s, 10 * s, true);
        };
        const mushroom = (mx, my, s, c) => { cast(mx, my + 1, 8 * s, 2 * s); ink(1.2); g.fillStyle = "#f3e8cc"; g.fillRect(mx - 2.5 * s, my - 8 * s, 5 * s, 8 * s); g.strokeRect(mx - 2.5 * s, my - 8 * s, 5 * s, 8 * s); g.fillStyle = c; g.beginPath(); g.ellipse(mx, my - 8 * s, 8 * s, 6 * s, 0, Math.PI, TAU); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.85)"; for (const [dx, dy] of [[-3, -11], [2, -12], [4, -9]]) { g.beginPath(); g.arc(mx + dx * s, my + dy * s, 1.2 * s, 0, TAU); g.fill(); } };
        const acornCountry = () => {
            const [sx, sy] = SPOT.squirrel; const [ox, oy] = SPOT.hollow;
            // the squirrels' clearing: acorn-cap huts round a fire and a stump
            [[-70, 20, 1], [64, 12, 0.95], [-6, -52, 1.05], [-48, 74, 0.85], [60, 70, 0.9]].forEach(([dx, dy, s]) => acornHut(sx + dx, sy + dy, s));
            { cast(sx, sy + 28, 20, 5); ink(1.5); g.fillStyle = "#8a5a30"; g.beginPath(); g.ellipse(sx, sy + 22, 17, 6, 0, 0, TAU); g.fill(); g.stroke(); g.fillRect(sx - 17, sy + 22, 34, 10); g.strokeRect(sx - 17, sy + 22, 34, 10); glow(sx + 4, sy + 6, 36, "255,170,70", 0.4); g.fillStyle = "#ff9a3a"; g.beginPath(); g.moveTo(sx - 5, sy + 4); g.quadraticCurveTo(sx, sy - 10, sx + 5, sy + 4); g.fill(); g.fillStyle = "#ffe08a"; g.beginPath(); g.moveTo(sx - 2, sy + 4); g.quadraticCurveTo(sx, sy - 4, sx + 2, sy + 4); g.fill(); }
            // the Great Hollow's oak: bark, a lit doorway, lanterns and a ladder
            ink(1.5); g.strokeStyle = "rgba(40,20,5,.45)"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(ox + k * 14, oy - 120); g.quadraticCurveTo(ox + k * 18, oy - 40, ox + k * 24, oy + 36); g.stroke(); }
            g.fillStyle = "#3a1c0a"; g.beginPath(); g.moveTo(ox - 20, oy + 40); g.lineTo(ox - 20, oy - 16); g.quadraticCurveTo(ox, oy - 46, ox + 20, oy - 16); g.lineTo(ox + 20, oy + 40); g.closePath(); g.fill(); ink(2); g.stroke();
            g.fillStyle = "rgba(255,200,100,.7)"; g.beginPath(); g.moveTo(ox - 13, oy + 40); g.lineTo(ox - 13, oy - 12); g.quadraticCurveTo(ox, oy - 34, ox + 13, oy - 12); g.lineTo(ox + 13, oy + 40); g.closePath(); g.fill(); glow(ox, oy, 70, "255,190,90", 0.3);
            windowAt(ox - 4, oy - 96, 9, 14, true); for (const [lx, ly] of [[ox - 40, oy - 20], [ox + 42, oy - 8]]) { g.fillStyle = "#ffe9a3"; g.beginPath(); g.arc(lx, ly, 3.4, 0, TAU); g.fill(); glow(lx, ly, 16, "255,226,150", 0.5); }
            g.lineCap = "round"; g.strokeStyle = "#8a5a30"; g.lineWidth = 3; g.beginPath(); g.moveTo(ox + 36, oy + 40); g.lineTo(ox + 70, oy - 60); g.stroke(); g.lineWidth = 1.6; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(ox + 38 + k * 6, oy + 30 - k * 16); g.lineTo(ox + 52 + k * 6, oy + 27 - k * 16); g.stroke(); }
            near("squirrel", 480, 26, 110, (mx, my) => mushroom(mx, my, 0.9 + R() * 0.5, ["#d8443a", "#e8a23a", "#b868d8"][Math.floor(R() * 3)]), (px, py) => onMain(px, py) && Math.hypot(px - ox, py - oy) > 80);
        };

        // ---- Candy Hills ----
        const gingerbread = (hx, hy, s) => {
            cast(hx, hy + 3, 30 * s, 6 * s); ink(1.8); const gb = [176, 112, 60]; g.fillStyle = lit(gb, 0.1); g.fillRect(hx - 24 * s, hy - 26 * s, 48 * s, 26 * s); g.strokeRect(hx - 24 * s, hy - 26 * s, 48 * s, 26 * s); g.fillStyle = shade(gb, 0.3); g.fillRect(hx + 4 * s, hy - 26 * s, 20 * s, 26 * s);
            poly([[hx - 30 * s, hy - 26 * s], [hx, hy - 54 * s], [hx + 30 * s, hy - 26 * s]], "#fff6ea"); g.strokeStyle = "#ff5fa2"; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(hx - 24 * s + k * 8 * s, hy - 26 * s + (k % 2 ? 4 : 0)); g.stroke();
            g.fillStyle = "#6a3a20"; g.beginPath(); g.moveTo(hx - 6 * s, hy); g.lineTo(hx - 6 * s, hy - 12 * s); g.arc(hx, hy - 12 * s, 6 * s, Math.PI, TAU); g.lineTo(hx + 6 * s, hy); g.fill();
            for (const [dx, dy, c] of [[-16, -16, "#e2483c"], [14, -16, "#6cc85a"], [-12, -40, "#3f7fd8"]] as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(hx + dx * s, hy + dy * s, 3.2 * s, 0, TAU); g.fill(); }
        };
        const iceCream = (cx, cy, s) => {
            cast(cx, cy + 2, 12 * s, 3 * s); ink(1.5); poly([[cx - 11 * s, cy - 44 * s], [cx + 11 * s, cy - 44 * s], [cx, cy]], "#e0a860");
            for (const [dy, c] of [[-46, "#ff9ec8"], [-58, "#fff6ea"], [-69, "#9fe0c8"]] as [number, string][]) { g.fillStyle = c; ink(1.5); g.beginPath(); g.ellipse(cx, cy + dy * s, 13 * s, 8 * s, 0, 0, TAU); g.fill(); g.stroke(); }
            g.fillStyle = "#e2483c"; g.beginPath(); g.arc(cx, cy - 80 * s, 4.5 * s, 0, TAU); g.fill(); ink(1.2); g.stroke();
        };
        const candyCastle = (cx, cy, s) => {
            cast(cx, cy + 3, 60 * s, 9 * s); ink(1.8); const w = [255, 225, 236];
            g.fillStyle = lit(w, 0.1); g.fillRect(cx - 38 * s, cy - 44 * s, 76 * s, 44 * s); g.strokeRect(cx - 38 * s, cy - 44 * s, 76 * s, 44 * s); g.fillStyle = shade(w, 0.28); g.fillRect(cx + 4 * s, cy - 44 * s, 34 * s, 44 * s);
            g.strokeStyle = "rgba(255,95,152,.6)"; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(cx - 38 * s, cy - 44 * s + k * 9 * s); g.lineTo(cx + 38 * s, cy - 44 * s + k * 9 * s); g.stroke(); }
            ([[-46, 62, "#ff5fa2"], [46, 56, "#7fd4ff"], [0, 82, "#ffd23f"]] as [number, number, string][]).forEach(([dx, h, c]) => { ink(1.8); g.fillStyle = lit([255, 240, 244], 0.1); g.fillRect(cx + dx * s - 10 * s, cy - h * s, 20 * s, h * s); g.strokeRect(cx + dx * s - 10 * s, cy - h * s, 20 * s, h * s); poly([[cx + dx * s - 13 * s, cy - h * s], [cx + dx * s, cy - h * s - 28 * s], [cx + dx * s + 13 * s, cy - h * s]], c); g.fillStyle = "#fff"; g.beginPath(); g.arc(cx + dx * s, cy - h * s - 31 * s, 3.4 * s, 0, TAU); g.fill(); windowAt(cx + dx * s, cy - h * s * 0.6, 6 * s, 10 * s, true); });
            g.fillStyle = "#7a3a4a"; g.beginPath(); g.moveTo(cx - 8 * s, cy); g.lineTo(cx - 8 * s, cy - 16 * s); g.arc(cx, cy - 16 * s, 8 * s, Math.PI, TAU); g.lineTo(cx + 8 * s, cy); g.fill();
        };
        const caneFence = (fx, fy, n) => { for (let k = 0; k < n; k++) { const px = fx + k * 14; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 5.2; g.beginPath(); g.moveTo(px, fy); g.lineTo(px, fy - 18); g.arc(px + 4, fy - 18, 4, Math.PI, 0); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 3.2; g.stroke(); g.strokeStyle = "#ff3f7f"; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(px, fy); g.lineTo(px, fy - 18); g.stroke(); g.setLineDash([]); } };
        const candyCountry = () => {
            const [x, y] = SPOT.candy; const taken = [[x + 30, y - 30, 80], [x - 90, y + 40, 60], [x + 110, y + 40, 60], [x - 20, y + 130, 80]];
            candyCastle(x + 30, y - 24, 1.05); gingerbread(x - 94, y + 44, 1); gingerbread(x + 124, y + 52, 0.85); caneFence(x - 150, y + 90, 9);
            g.fillStyle = "rgba(120,60,40,.8)"; ink(1.8); g.beginPath(); g.ellipse(x - 20, y + 130, 62, 22, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,200,140,.45)"; g.beginPath(); g.ellipse(x - 32, y + 124, 26, 6, 0, 0, TAU); g.fill();
            near("candy", 340, 5, 110, (cx, cy) => iceCream(cx, cy, 0.7 + R() * 0.3), keepOff(taken));
            near("candy", 360, 22, 90, (cx, cy) => { g.fillStyle = ["#ff5fa2", "#7fd4ff", "#ffd23f", "#a6e36b", "#c38bff"][Math.floor(R() * 5)]; ink(1.2); g.beginPath(); g.arc(cx, cy - 5, 5 + R() * 3, Math.PI, TAU); g.lineTo(cx + 6, cy); g.lineTo(cx - 6, cy); g.fill(); g.stroke(); }, keepOff(taken));
        };

        // ---- Atlantis ----
        const atlantisArt = () => {
            const [x, y] = SPOT.atlantis; g.save(); g.globalAlpha = 0.62; glow(x, y - 40, 170, "170,240,255", 0.5);
            const stone = [214, 236, 244]; g.strokeStyle = "rgba(60,110,140,.7)"; g.lineWidth = 1.6; g.lineJoin = "round";
            g.fillStyle = lit(stone, 0.12); for (let k = 0; k < 3; k++) { g.fillRect(x - 118 + k * 8, y + 10 - k * 9, 236 - k * 16, 9); g.strokeRect(x - 118 + k * 8, y + 10 - k * 9, 236 - k * 16, 9); }
            for (let k = 0; k < 7; k++) { const cx = x - 84 + k * 28, h = k === 2 ? 50 : 72; g.fillStyle = k % 2 ? shade(stone, 0.18) : lit(stone, 0.18); g.fillRect(cx - 6, y - 17 - h, 12, h); g.strokeRect(cx - 6, y - 17 - h, 12, h); }
            g.fillStyle = lit(stone, 0.2); g.beginPath(); g.moveTo(x - 100, y - 92); g.lineTo(x, y - 132); g.lineTo(x + 100, y - 92); g.closePath(); g.fill(); g.stroke(); g.fillRect(x - 100, y - 92, 200, 8); g.strokeRect(x - 100, y - 92, 200, 8);
            g.fillStyle = "rgba(190,236,255,.7)"; g.beginPath(); g.arc(x, y - 132, 36, Math.PI, TAU); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y - 168); g.lineTo(x, y - 190); g.stroke(); g.fillStyle = "#ffe9a3"; g.beginPath(); g.arc(x, y - 192, 4, 0, TAU); g.fill();
            for (const [dx, h] of [[-150, 100], [150, 120]]) { g.fillStyle = lit(stone, 0.15); g.fillRect(x + dx - 11, y - h, 22, h + 10); g.strokeRect(x + dx - 11, y - h, 22, h + 10); g.beginPath(); g.moveTo(x + dx - 14, y - h); g.lineTo(x + dx, y - h - 34); g.lineTo(x + dx + 14, y - h); g.closePath(); g.fillStyle = "rgba(150,220,235,.9)"; g.fill(); g.stroke(); windowAt(x + dx, y - h * 0.65, 7, 12, true); }
            g.fillStyle = shade(stone, 0.2); g.fillRect(x - 170, y + 6, 40, 11); g.strokeRect(x - 170, y + 6, 40, 11);
            g.restore(); g.save(); g.globalAlpha = 0.7; for (let k = 0; k < 4; k++) fanCoral(x - 130 + k * 80 + R() * 20, y + 24 + R() * 8, 9 + R() * 6, ["#ff7a8a", "#d07ae8", "#ffa86a"][k % 3]);
            g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.2; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(x - 90 + R() * 200, y - 150 - R() * 80, 2 + R() * 3.5, 0, TAU); g.stroke(); } g.restore();
            g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y - 30, 90 * k, 34 * k, 0, 0, TAU); g.stroke(); }
        };

        // ---- Volcano Island ----
        const volcanoCountry = () => {
            const [x, y] = SPOT.volcano, [cx, cy] = SPOT.cave;
            g.save(); g.clip(isle);
            g.fillStyle = "rgba(48,26,22,.7)"; g.fillRect(1900, 200, 800, 600);
            // ash and cinder fields spreading from the cone, black sand and boulders
            for (let k = 0; k < 140; k++) { const px = x + (R() - 0.5) * 520, py = y + 20 + R() * 190; if (!probe.isPointInPath(isle, px, py)) continue; g.fillStyle = R() < 0.5 ? "rgba(20,12,10,.35)" : "rgba(110,86,76,.3)"; g.beginPath(); g.ellipse(px, py, 3 + R() * 9, 2 + R() * 4, R(), 0, TAU); g.fill(); }
            for (let k = 0; k < 26; k++) { const px = x - 250 + R() * 520, py = y + 40 + R() * 180; if (!probe.isPointInPath(isle, px, py)) continue; cast(px, py, 8, 2.5); g.fillStyle = lit([70, 56, 52], 0.15); ink(1.4); poly([[px - 7, py], [px - 5, py - 6], [px + 2, py - 8], [px + 7, py - 2], [px + 6, py]], lit([70, 56, 52], 0.15)); }
            // a smaller cinder cone to the east with a plume of its own, and one to the west
            const cinder = (kx, ky, kw, kh) => { cast(kx, ky, kw * 0.6, 8); ink(2); poly([[kx - kw / 2, ky], [kx - kw * 0.12, ky - kh], [kx + kw * 0.12, ky - kh], [kx + kw / 2, ky]], lit([84, 56, 48], 0.1)); g.fillStyle = shade([84, 56, 48], 0.35); g.beginPath(); g.moveTo(kx + kw * 0.04, ky - kh); g.lineTo(kx + kw * 0.12, ky - kh); g.lineTo(kx + kw / 2, ky); g.lineTo(kx + kw * 0.08, ky); g.closePath(); g.fill(); g.fillStyle = "#ff7a22"; g.beginPath(); g.ellipse(kx, ky - kh, kw * 0.12, 4, 0, 0, TAU); g.fill(); glow(kx, ky - kh, 30, "255,120,30", 0.55); };
            cinder(x + 235, y + 60, 100, 56); cinder(x - 215, y + 90, 80, 42);
            // the great cone: a wide ash skirt, strata bands, gullies down its flanks, a jagged rim and a lava lake in the crater
            const bx0 = x - 205, bx1 = x + 205, by0 = y + 100, ty0 = y - 150, rimL = x - 84, rimR = x + 84;
            cast(x, by0 + 4, 215, 22);
            ink(3);
            g.beginPath(); g.moveTo(bx0 - 40, by0 + 6); g.quadraticCurveTo(x - 160, by0 - 40, rimL, ty0); g.lineTo(rimR, ty0); g.quadraticCurveTo(x + 160, by0 - 40, bx1 + 40, by0 + 6); g.closePath();
            const cone = g.createLinearGradient(x - 200, 0, x + 200, 0); cone.addColorStop(0, rgba(mixC([92, 66, 58], LIT, 0.22))); cone.addColorStop(0.5, rgba([74, 50, 44])); cone.addColorStop(1, rgba(mixC([54, 36, 34], SHADE, 0.2)));
            g.fillStyle = cone; g.fill(); g.stroke();
            g.save(); g.beginPath(); g.moveTo(bx0 - 40, by0 + 6); g.quadraticCurveTo(x - 160, by0 - 40, rimL, ty0); g.lineTo(rimR, ty0); g.quadraticCurveTo(x + 160, by0 - 40, bx1 + 40, by0 + 6); g.closePath(); g.clip();
            for (let k = 1; k < 6; k++) { const yy = ty0 + (by0 - ty0) * k / 6; g.strokeStyle = k % 2 ? "rgba(255,226,190,.14)" : "rgba(20,10,10,.32)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 260, yy + 14); g.quadraticCurveTo(x, yy - 16, x + 260, yy + 14); g.stroke(); }
            g.strokeStyle = "rgba(20,10,10,.55)"; g.lineWidth = 2.2; for (let k = 0; k < 11; k++) { const a = (k - 5) / 5, sx = x + a * 50, ex = x + a * 190; g.beginPath(); g.moveTo(sx, ty0 + 6); g.quadraticCurveTo(mid(sx, ex, 0.4) + a * 8, mid(ty0, by0, 0.5), ex, by0); g.stroke(); }
            g.restore();
            // lava running down from the crater in four tapering rivers, bright at the heart, with a crust at the edges
            const river = (sx, sy, pts, w) => { const path = [[sx, sy], ...pts]; const stroke = (lw, col) => { g.beginPath(); path.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); }; g.lineCap = "round"; g.lineJoin = "round"; stroke(w + 8, "rgba(30,14,12,.7)"); stroke(w + 3, "#c8321f"); stroke(w, "#ff7a1f"); stroke(w * 0.45, "#ffd35a"); };
            river(x - 8, ty0 + 6, [[x - 30, y - 70], [x - 48, y - 20], [x - 96, y + 40], [x - 130, by0 + 6]], 11);
            river(x + 8, ty0 + 6, [[x + 26, y - 80], [x + 40, y - 10], [x + 70, y + 50], [x + 86, by0 + 12]], 10);
            river(x + 30, ty0 + 10, [[x + 70, y - 90], [x + 120, y - 20], [x + 150, y + 30], [x + 186, by0 + 8]], 8);
            river(x - 24, ty0 + 10, [[x - 76, y - 90], [x - 130, y - 30], [x - 168, y + 40]], 7);
            glow(x, ty0 + 4, 170, "255,110,30", 0.5);
            g.beginPath(); g.moveTo(rimL - 10, ty0 + 12); for (let k = 0; k <= 8; k++) g.lineTo(mid(rimL - 10, rimR + 10, k / 8), ty0 - 4 - (k % 2 ? 10 : 0) - R() * 5); g.lineTo(rimR + 10, ty0 + 12); g.closePath(); g.fillStyle = lit([66, 44, 40], 0.12); g.fill(); ink(2.4); g.stroke();
            const lake = g.createRadialGradient(x, ty0 + 2, 2, x, ty0 + 2, 84); lake.addColorStop(0, "#fff0a0"); lake.addColorStop(0.35, "#ffb02e"); lake.addColorStop(0.8, "#e0481a"); lake.addColorStop(1, "#8a2410");
            g.fillStyle = lake; g.beginPath(); g.ellipse(x, ty0 + 2, 80, 19, 0, 0, TAU); g.fill(); ink(2.2); g.stroke();
            g.strokeStyle = "rgba(255,246,200,.7)"; g.lineWidth = 1.6; for (const k of [-30, -8, 18, 36]) { g.beginPath(); g.moveTo(x + k - 8, ty0 + 3); g.quadraticCurveTo(x + k, ty0 - 3, x + k + 8, ty0 + 3); g.stroke(); }
            // fire fountains and lava bombs arcing out of the crater
            g.strokeStyle = "#ffb02e"; g.lineWidth = 3; for (const [dx, hh] of [[-26, 46], [4, 60], [30, 40]]) { g.beginPath(); g.moveTo(x + dx, ty0); g.quadraticCurveTo(x + dx * 1.6, ty0 - hh, x + dx * 2.6, ty0 - hh * 0.3); g.stroke(); g.fillStyle = "#ff7a1f"; g.beginPath(); g.arc(x + dx * 2.6, ty0 - hh * 0.3, 4, 0, TAU); g.fill(); }
            // lava deltas where the rivers meet the sea, with steam
            for (const [dx, dy] of [[-130, by0 + 6], [86, by0 + 12], [186, by0 + 8]]) { glow(x + dx, y + dy - y + 0, 34, "255,120,40", 0.55); smoke(x + dx, dy - 8, 3, 7, "235,235,240", 0.45); }
            g.restore();
            // the plume of ash: dark and heavy, lit orange from below, drifting off to the north-west
            for (let k = 0; k < 11; k++) { const px = x - 10 - k * 32, py = ty0 - 40 - k * 24, r = 32 + k * 9; g.fillStyle = `rgba(${70 - k * 2},${58 - k * 2},${58 - k * 2},${0.72 - k * 0.04})`; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill(); g.fillStyle = `rgba(255,140,50,${Math.max(0, 0.22 - k * 0.03)})`; g.beginPath(); g.arc(px + r * 0.15, py + r * 0.3, r * 0.7, 0, TAU); g.fill(); g.fillStyle = `rgba(255,245,235,${0.1})`; g.beginPath(); g.arc(px - r * 0.3, py - r * 0.3, r * 0.5, 0, TAU); g.fill(); }
            // the Lava Cave: a glowing mouth in a cliff, with a river of lava flowing from it
            glow(cx, cy + 30, 96, "255,140,40", 0.7);
            g.fillStyle = lit([74, 52, 46], 0.1); ink(2.4); g.beginPath(); g.moveTo(cx - 72, cy + 60); g.quadraticCurveTo(cx - 70, cy - 20, cx - 20, cy - 30); g.quadraticCurveTo(cx + 30, cy - 36, cx + 70, cy - 10); g.lineTo(cx + 74, cy + 60); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = "#1a0804"; g.beginPath(); g.ellipse(cx, cy + 42, 48, 36, 0, Math.PI, TAU); g.fill(); g.fillStyle = "#ff7a1f"; g.beginPath(); g.ellipse(cx, cy + 42, 34, 24, 0, Math.PI, TAU); g.fill(); g.fillStyle = "#ffd35a"; g.beginPath(); g.ellipse(cx, cy + 42, 18, 12, 0, Math.PI, TAU); g.fill();
            g.fillStyle = "#1a0804"; for (const [sx, sy] of [[-60, 54], [58, 50]]) { g.beginPath(); g.moveTo(cx + sx - 6, cy + sy); g.lineTo(cx + sx, cy + sy - 22); g.lineTo(cx + sx + 6, cy + sy); g.closePath(); g.fill(); ink(1.5); g.stroke(); }
        };
        // the Notebook: ruled lowlands with a margin, pencil doodles, a giant pencil, a paper plane
        { const [x, y] = SPOT.paper; g.save(); g.clip(land); g.beginPath(); g.ellipse(x, y, 380, 300, 0, 0, TAU); g.clip();
            g.fillStyle = "rgba(255,253,244,.55)"; g.fillRect(x - 400, y - 320, 800, 640);
            g.strokeStyle = "rgba(90,140,210,.4)"; g.lineWidth = 2; for (let yy = y - 300; yy < y + 300; yy += 30) { g.beginPath(); g.moveTo(x - 400, yy); g.lineTo(x + 400, yy); g.stroke(); }
            g.strokeStyle = "rgba(220,80,90,.55)"; g.beginPath(); g.moveTo(x - 260, y - 320); g.lineTo(x - 260, y + 320); g.stroke(); g.restore();
        }
        notebookCountry();
        // the Garden: patchwork fields, hedges, a windmill, flowers
        { const [x, y] = SPOT.garden; const fields = ["#b8d98a", "#9fcc6a", "#e6d98a", "#c8e0a0", "#f0c8d8"];
            for (let k = 0; k < 26; k++) { const fx = x - 330 + R() * 660, fy = y - 250 + R() * 500; if (Math.hypot(fx - x, fy - y) < 170 || !onMain(fx, fy)) continue; g.save(); g.translate(fx, fy); g.rotate(-0.25 + R() * 0.1); g.fillStyle = fields[k % fields.length]; g.fillRect(-55, -32, 110, 64); g.strokeStyle = "rgba(60,90,40,.5)"; g.lineWidth = 1; for (let l = -24; l < 32; l += 10) { g.beginPath(); g.moveTo(-55, l); g.lineTo(55, l); g.stroke(); } g.strokeStyle = "#4a7a3a"; g.lineWidth = 4; g.strokeRect(-55, -32, 110, 64); g.restore(); }
            near("garden", 380, 140, 120, (fx, fy) => { g.fillStyle = ["#ff7aa8", "#ffd23f", "#ffffff", "#c38bff"][Math.floor(R() * 4)]; g.beginPath(); g.arc(fx, fy, 4, 0, TAU); g.fill(); }); }
        // Acorn Woods: a great autumn forest of canopy, and the Great Hollow's oldest oak deep in it
        { const AUT = [[217, 119, 43], [200, 82, 31], [227, 163, 90], [184, 134, 42], [170, 100, 40]];
            const trees = [];
            for (let t = 0; t < 5000 && trees.length < 620; t++) { const x = 1100 + R() * 1100, y = 2180 + R() * 560; if (!onMain(x, y)) continue; const d = Math.min(Math.hypot(x - SPOT.squirrel[0], y - SPOT.squirrel[1]), Math.hypot(x - SPOT.hollow[0], y - SPOT.hollow[1]) * 1.4); if (d < 140) continue; if (noise(x / 160, y / 160) < 0.42) continue; trees.push([x, y]); }
            trees.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => crown(g, x, y, 13 + R() * 7, AUT[Math.floor(R() * AUT.length)]));
            const [ox, oy] = SPOT.hollow; g.fillStyle = "#5a3418"; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ox - 60, oy + 40); g.quadraticCurveTo(ox - 36, oy - 60, ox - 26, oy - 130); g.lineTo(ox + 26, oy - 130); g.quadraticCurveTo(ox + 36, oy - 60, ox + 60, oy + 40); g.closePath(); g.fill(); g.stroke();
            for (const [cx, cy, r] of [[ox - 60, oy - 170, 70], [ox + 60, oy - 175, 75], [ox, oy - 230, 90], [ox - 20, oy - 150, 60]]) crown(g, cx, cy, r, [138, 90, 42]); }
        acornCountry();
        gardenCountry();
        // Candy Hills: peppermint-striped hills, gumdrops, lollipop trees
        near("candy", 380, 14, CLEAR, (x, y) => { const w = 90 + R() * 50; g.save(); g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.6, x + w / 2, y); g.closePath(); g.fillStyle = "#ffd6ea"; g.fill(); g.clip(); g.strokeStyle = "#ff5f98"; g.lineWidth = 9; for (let k = -w; k < w; k += 22) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k + w * 0.4, y - w * 0.6); g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.6, x + w / 2, y); g.stroke(); }, (px, py) => onMain(px, py) && offLane(px, py));
        near("candy", 360, 26, CLEAR, (x, y) => { const c1 = ["#ff5fa2", "#7fd4ff", "#ffd23f", "#a6e36b"][Math.floor(R() * 4)]; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 40); g.stroke(); g.fillStyle = c1; g.beginPath(); g.arc(x, y - 44, 15, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 44, 8, 0, 4.6); g.stroke(); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 44, 15, 0, TAU); g.stroke(); }, (px, py) => onMain(px, py) && offLane(px, py));
        candyCountry();
        // Coral Reef: a reef in the shallows, palms on the beach, a lighthouse
        { const [x, y] = SPOT.ocean; for (let k = 0; k < 120; k++) { const a = -1.2 + R() * 2.4, d = 190 + R() * 70, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d; if (onLand(cx, cy)) continue; g.fillStyle = ["#ff7a8a", "#ffa86a", "#d07ae8", "#ffe07a"][Math.floor(R() * 4)]; g.beginPath(); g.arc(cx, cy, 4 + R() * 5, 0, TAU); g.fill(); }
            near("ocean", 260, 12, 130, (px, py) => { g.strokeStyle = "#6a4a2a"; g.lineWidth = 5; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 10, py - 34, px + 4, py - 62); g.stroke(); g.fillStyle = "#3f9a5a"; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.ellipse(px + 4 + Math.cos(a) * 20, py - 64 + Math.sin(a) * 7, 22, 6, a, 0, TAU); g.fill(); } });
            const lx = x + 70, ly = y - 230; g.fillStyle = "#fffdf6"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(lx - 16, ly); g.lineTo(lx - 10, ly - 80); g.lineTo(lx + 10, ly - 80); g.lineTo(lx + 16, ly); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = "#e2483c"; g.fillRect(lx - 13, ly - 30, 26, 14); g.fillRect(lx - 11, ly - 62, 22, 12); g.fillStyle = "#ffe08a"; g.fillRect(lx - 10, ly - 96, 20, 16); g.strokeRect(lx - 10, ly - 96, 20, 16);
            const beam = g.createRadialGradient(lx, ly - 88, 0, lx, ly - 88, 120); beam.addColorStop(0, "rgba(255,240,180,.55)"); beam.addColorStop(1, "rgba(255,240,180,0)"); g.fillStyle = beam; g.beginPath(); g.moveTo(lx, ly - 88); g.lineTo(lx + 160, ly - 150); g.lineTo(lx + 160, ly - 30); g.closePath(); g.fill(); }
        coralCountry();
        // the central mountains (under the Sky Kingdom), Snow Day's range, the grey north
        const ranges = [];
        const along = (pts, n, size, kind) => { for (let k = 0; k < n; k++) { const t = k / (n - 1), i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - i, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u + (R() - 0.5) * 70, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u + (R() - 0.5) * 60; if (onMain(x, y) && Math.hypot(x - SPOT.sky[0], y - SPOT.sky[1]) > 150 && Math.hypot(x - SPOT.snow[0], y - SPOT.snow[1]) > 140) ranges.push([x, y, size * (0.7 + R() * 0.6), kind]); } };
        along([[880, 1420], [1050, 1330], [1250, 1300], [1420, 1180], [1560, 1080], [1720, 1000], [1880, 1050]], 34, 120, "rock");
        along([[1900, 1180], [2050, 1240], [2200, 1180], [2330, 1300], [2300, 1450], [2150, 1520]], 26, 130, "snow");
        along([[1080, 720], [1400, 780], [1600, 880]], 14, 80, "grey");
        const foot = [];
        for (const [x, y, s, k] of ranges) for (let q = 0; q < 2; q++) { const fx = x + (R() - 0.5) * 160, fy = y + 40 + R() * 60; if (onMain(fx, fy)) foot.push([fx, fy, s * 0.6, k]); }
        foot.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => k === "snow" ? drift(x, y, s * 1.3) : hill(g, x, y, s, k === "grey" ? [150, 150, 160] : [176, 160, 120]));
        ranges.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => k === "snow" ? snowMassif(x, y, s) : peak(g, x, y, s * 1.2, s, k === "snow" ? [200, 214, 236] : k === "grey" ? [128, 126, 140] : [168, 150, 112], k !== "grey" && s > 110 || k === "snow", R));
        label(g, "The Spine of Pages", 1420, 1395, 30, "rgba(60,44,28,.8)", -0.28);
        // Snow Day: snowy pines, a frozen lake, an igloo
        snowCountry();
        // Rainy City: a walled city on the river, its bridges, a cathedral spire, rain clouds
        { const [x, y] = SPOT.rain; g.strokeStyle = INK; g.lineWidth = 6; g.setLineDash([16, 6]); g.beginPath(); g.ellipse(x, y, 250, 170, 0, 0, TAU); g.stroke(); g.setLineDash([]);
            for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, tx = x + Math.cos(a) * 250, ty = y + Math.sin(a) * 170; g.fillStyle = "#a8aab4"; g.fillRect(tx - 12, ty - 26, 24, 30); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(tx - 12, ty - 26, 24, 30); g.fillStyle = "#5a6a80"; g.beginPath(); g.moveTo(tx - 15, ty - 26); g.lineTo(tx, ty - 44); g.lineTo(tx + 15, ty - 26); g.closePath(); g.fill(); g.stroke(); }
            near("rain", 235, 46, 120, (hx, hy) => house(g, hx, hy, 26, "#d4d6dc", ["#5a6a80", "#7a4a4a", "#4a5a6a"][Math.floor(R() * 3)], R), (hx, hy) => onMain(hx, hy) && ((hx - x) / 240) ** 2 + ((hy - y) / 160) ** 2 < 1);
            const cx = x + 120, cy = y - 60; g.fillStyle = "#c8c4cc"; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(cx - 26, cy - 60, 52, 60); g.strokeRect(cx - 26, cy - 60, 52, 60); g.beginPath(); g.moveTo(cx - 14, cy - 60); g.lineTo(cx, cy - 140); g.lineTo(cx + 14, cy - 60); g.closePath(); g.fillStyle = "#5a6a80"; g.fill(); g.stroke();
            for (const bx of [-40, 60]) { g.fillStyle = "#b8a888"; g.fillRect(x + bx * 2.4 - 30, y + bx * 1.6 + 20, 60, 12); }
            for (let k = 0; k < 3; k++) { const rx = x - 120 + k * 120, ry = y - 230; g.fillStyle = "rgba(110,120,140,.75)"; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(rx + q * 22 - 33, ry - (q % 2) * 10, 24, 0, TAU); g.fill(); } g.strokeStyle = "rgba(90,130,190,.7)"; g.lineWidth = 2; for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(rx - 40 + q * 15, ry + 20); g.lineTo(rx - 48 + q * 15, ry + 46); g.stroke(); } } }
        // the Sky Kingdom: a bank of cloud with floating islands over the mountains
        skyCountry();
        // the Desert: crescent dunes, an oasis, pyramids; the Sunken Dunes deeper in, a giant's ribs and a worm's trail
        const dune = (x, y, w) => { g.fillStyle = "rgba(255,226,160,.9)"; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.45, x + w / 2, y); g.quadraticCurveTo(x, y - w * 0.18, x - w / 2, y); g.fill(); g.fillStyle = "rgba(170,110,50,.5)"; g.beginPath(); g.moveTo(x, y - w * 0.22); g.quadraticCurveTo(x + w * 0.3, y - w * 0.2, x + w / 2, y); g.quadraticCurveTo(x + w * 0.15, y - w * 0.08, x, y - w * 0.22); g.fill(); g.strokeStyle = "rgba(110,70,30,.6)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - w * 0.45, x + w / 2, y); g.stroke(); };
        near("desert", 420, 46, CLEAR, (x, y) => dune(x, y, 60 + R() * 50));
        near("dunes", 260, 26, 110, (x, y) => dune(x, y, 70 + R() * 60));
        desertCountry();
        { const [x, y] = SPOT.dunes; g.strokeStyle = "#f6ecd8"; g.lineCap = "round"; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 120, y + 80); g.quadraticCurveTo(x, y + 60, x + 120, y + 90); g.stroke(); g.lineWidth = 6; for (let k = 0; k < 6; k++) { const rx = x - 100 + k * 40; g.beginPath(); g.moveTo(rx, y + 74); g.quadraticCurveTo(rx - 24, y + 10, rx + 6, y - 30); g.stroke(); }
            g.strokeStyle = "rgba(110,70,30,.55)"; g.lineWidth = 10; g.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60; g.lineTo(x + 60 + t * 260, y - 140 + Math.sin(t * 9) * 26 - t * 80); } g.stroke(); }
        label(g, "The Sunken Sands", SPOT.dunes[0] + 20, SPOT.dunes[1] - 170, 28, "rgba(110,60,20,.75)", -0.1);
        // the Carnival: a big top, a ferris wheel, tents, bunting
        carnivalCountry();
        // the Arcade: a neon city of glowing towers on a grid
        if (!surged) { const [x, y] = SPOT.arcade; g.save(); g.clip(land); g.beginPath(); g.ellipse(x, y, 300, 220, 0, 0, TAU); g.clip(); g.fillStyle = "rgba(34,10,72,.42)"; g.fillRect(x - 320, y - 240, 640, 480); g.strokeStyle = "rgba(255,43,214,.45)"; g.lineWidth = 2; for (let k = -320; k <= 320; k += 36) { g.beginPath(); g.moveTo(x + k, y - 240); g.lineTo(x + k, y + 240); g.moveTo(x - 320, y + k); g.lineTo(x + 320, y + k); g.stroke(); } g.restore();
            near("arcade", 280, 22, 140, (tx, ty) => { const h = 40 + R() * 70, w = 22 + R() * 14, c1 = ["#ff2bd6", "#2bf0ff", "#7bff5c"][Math.floor(R() * 3)]; g.fillStyle = "#1a0838"; g.strokeStyle = c1; g.lineWidth = 2; g.fillRect(tx - w / 2, ty - h, w, h); g.strokeRect(tx - w / 2, ty - h, w, h); g.fillStyle = c1; for (let yy = ty - h + 6; yy < ty - 6; yy += 10) for (let xx = tx - w / 2 + 4; xx < tx + w / 2 - 4; xx += 8) if (R() < 0.6) g.fillRect(xx, yy, 4, 5); }); }
        // Neon Overdrive, where the Arcade was: scorched country, glowing splits running out into the lands around,
        // towers leaning round the overload
        if (surged) {
            const [x, y] = SPOT.overdrive;
            g.save(); g.clip(land);
            const burn = g.createRadialGradient(x, y, 40, x, y, 430); burn.addColorStop(0, "rgba(70,0,20,.82)"); burn.addColorStop(0.6, "rgba(110,8,34,.55)"); burn.addColorStop(1, "rgba(110,8,34,0)");
            g.fillStyle = burn; g.beginPath(); g.ellipse(x, y, 430, 330, 0, 0, TAU); g.fill();
            g.beginPath(); g.ellipse(x, y, 300, 220, 0, 0, TAU); g.clip(); g.strokeStyle = "rgba(255,42,77,.55)"; g.lineWidth = 2; for (let k = -320; k <= 320; k += 36) { g.beginPath(); g.moveTo(x + k, y - 240); g.lineTo(x + k, y + 240); g.moveTo(x - 320, y + k); g.lineTo(x + 320, y + k); g.stroke(); }
            g.restore();
            g.save(); g.clip(land); g.lineJoin = "round";
            for (let k = 0; k < 11; k++) {
                let a = k / 11 * TAU + R() * 0.3, px = x + Math.cos(a) * 130, py = y + Math.sin(a) * 100;
                const pts = [[px, py]], n = 5 + Math.floor(R() * 5);
                for (let i = 0; i < n; i++) { const b = a + (R() - 0.5) * 1.6; px += Math.cos(b) * 38; py += Math.sin(b) * 30; pts.push([px, py]); }
                const stroke = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.stroke(); };
                stroke("rgba(255,42,77,.35)", 16); stroke("#20040c", 7); stroke(k % 3 ? "#f6ff3a" : "#23f0ff", 3);
            }
            g.restore();
            near("overdrive", 290, 22, 140, (tx, ty) => { const h = 42 + R() * 72, w = 22 + R() * 14, c1 = ["#ff2a4d", "#f6ff3a", "#23f0ff"][Math.floor(R() * 3)]; g.save(); g.translate(tx, ty); g.rotate((R() - 0.5) * 0.5); g.fillStyle = "#240714"; g.strokeStyle = c1; g.lineWidth = 2; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h); g.lineTo(-w / 8, -h - 8); g.lineTo(w / 6, -h + 5); g.lineTo(w / 2, -h - 5); g.lineTo(w / 2, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = c1; for (let yy = -h + 12; yy < -6; yy += 10) for (let xx = -w / 2 + 4; xx < w / 2 - 4; xx += 8) if (R() < 0.5) g.fillRect(xx, yy, 4, 5); g.restore(); });
            for (let k = 0; k < 70; k++) { const a = R() * TAU, d = 150 + R() * 230, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75; if (!onLand(px, py)) continue; const s = 4 + Math.floor(R() * 4) * 3; g.fillStyle = ["#ff2a4d", "#f6ff3a", "#23f0ff", "#20040c"][Math.floor(R() * 4)]; g.fillRect(px, py, s, s); }
            label(g, "The Overload", x, y - 205, 30, "rgba(150,10,40,.9)", -0.07);
        }
        // the Haunted Library: gothic towers in a misty dead wood, graves
        libraryCountry();
        // the Robot Factory: works and chimneys and smoke, gears, rails
        robotCountry();
        // Volcano Island: the volcano, its lava, its plume of ash; the Lava Cave's glowing mouth
        volcanoCountry();
        // Atlantis under the water off the reef: columns and domes shimmering up through the sea
        atlantisArt();

        // ---- 5. the sea's names, its creatures and ships, the compass, the title, the scale ----
        label(g, "The Painted Sea", 330, 560, 40, "rgba(225,240,245,.8)", -0.12);
        label(g, "The Sea of Lost Words", 2610, 1560, 40, "rgba(225,240,245,.8)", Math.PI / 2);
        textOnArc(g, "The Northern Deep", 1520, 920, 530, -Math.PI / 2, 34, "rgba(225,240,245,.75)");
        label(g, "The Edge of the World", 360, 320, 30, "rgba(255,240,210,.85)");
        label(g, "The Western Shallows", 52, 1600, 32, "rgba(225,240,245,.75)", -Math.PI / 2);
        label(g, "Inkwell Bay", 2575, 2320, 24, "rgba(225,240,245,.85)", -0.12);
        // a sea serpent off the west coast
        { const x = 2390, y = 1150; g.fillStyle = "#3f8a6a"; g.strokeStyle = INK; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + 40 + k * 60, y, 24, 34, 0, Math.PI, TAU); g.fill(); g.stroke(); g.fillStyle = "#6fbf9a"; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x + 30 + k * 60 + q * 8, y - 26); g.lineTo(x + 34 + k * 60 + q * 8, y - 40); g.lineTo(x + 38 + k * 60 + q * 8, y - 26); g.fill(); } g.fillStyle = "#3f8a6a"; }
            g.beginPath(); g.moveTo(x + 210, y); g.quadraticCurveTo(x + 225, y - 70, x + 260, y - 64); g.quadraticCurveTo(x + 280, y - 56, x + 270, y - 40); g.quadraticCurveTo(x + 240, y - 44, x + 236, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 258, y - 56, 4, 0, TAU); g.fill(); }
        // the Kraken's tentacles off Coral Reef, a whale spouting in the south, ships with wakes
        { const x = 2590, y = 1760; g.strokeStyle = "#8a4fd1"; g.lineCap = "round"; for (const [dx, dir] of [[-40, 1], [10, -1], [60, 1]]) { g.lineWidth = 12; g.beginPath(); g.moveTo(x + dx, y + 30); g.quadraticCurveTo(x + dx + dir * 30, y - 30, x + dx - dir * 10, y - 60); g.stroke(); g.lineWidth = 4; g.strokeStyle = "#c9a6ff"; g.stroke(); g.strokeStyle = "#8a4fd1"; } }
        { const x = 2620, y = 1380; if (!onLand(x - 70, y) && !onLand(x + 70, y)) { g.fillStyle = "#4a6a8a"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 70, 24, 0, Math.PI, TAU); g.fill(); g.stroke(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, y - 24); g.quadraticCurveTo(x - 30, y - 60, x - 50, y - 64); g.moveTo(x - 20, y - 24); g.quadraticCurveTo(x - 10, y - 60, x + 10, y - 64); g.stroke(); } }
        const ship = (x, y, s, flip) => { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
            g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-50 - k * 30, 14 + k * 6); g.lineTo(-40 - k * 20, 10); g.moveTo(-50 - k * 30, 6 - k * 4); g.lineTo(-40 - k * 20, 10); g.stroke(); }
            g.fillStyle = "#8a5a2a"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-50, -6); g.lineTo(54, -6); g.lineTo(38, 14); g.lineTo(-38, 14); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = "#fffaf0"; for (const [mx, h] of [[-14, 80], [18, 96]]) { g.beginPath(); g.moveTo(mx, -6); g.lineTo(mx, -h); g.stroke(); g.beginPath(); g.moveTo(mx - 26, -h + 14); g.quadraticCurveTo(mx, -h + 30, mx + 26, -h + 14); g.lineTo(mx + 24, -16); g.quadraticCurveTo(mx, -6, mx - 24, -16); g.closePath(); g.fill(); g.stroke(); }
            g.fillStyle = "#e2483c"; g.beginPath(); g.moveTo(18, -96); g.lineTo(40, -90); g.lineTo(18, -84); g.fill(); g.restore(); };
        ship(230, 640, 0.8, false); ship(1960, 490, 0.75, true);
        // small life on the water: fishing boats, dolphins, shoals under the surface, a whirlpool, gulls over the shore
        {
            const R4 = rng(1717), clear = (x, y, r) => !(x > 2330 && y > 1480 && y < 2300) && y > SKY_EDGE + 50 && x > 50 && x < W - 50 && y < H - 50 && ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dy]) => onLand(x + dx, y + dy));
            const free = (x, y, d) => Object.values(SPOT).every(([sx, sy]) => Math.hypot(x - sx, y - sy) > d);
            const water = (n, r, d, fn) => { let got = 0, tries = 0; while (got < n && tries++ < 4000) { const x = 60 + R4() * (W - 120), y = SKY_EDGE + 60 + R4() * (H - SKY_EDGE - 110); if (clear(x, y, r) && free(x, y, d)) { fn(x, y); got++; } } };
            water(16, 50, 190, (x, y) => {                                              // a shoal: dark fish shapes just under the surface
                for (let k = 0; k < 9; k++) { const fx = x + (R4() - 0.5) * 60, fy = y + (R4() - 0.5) * 26; g.fillStyle = "rgba(10,50,80,.33)"; g.beginPath(); g.ellipse(fx, fy, 6, 2.4, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(fx - 5, fy); g.lineTo(fx - 10, fy - 3); g.lineTo(fx - 10, fy + 3); g.fill(); }
            });
            water(7, 60, 230, (x, y) => {                                              // a small sailing boat with a wake
                const f = R4() < 0.5 ? -1 : 1; g.save(); g.translate(x, y); g.scale(f * 0.5, 0.5);
                g.strokeStyle = "rgba(255,255,255,.65)"; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-34 - k * 22, 10 + k * 5); g.quadraticCurveTo(-26 - k * 14, 6, -28, 8); g.stroke(); }
                g.fillStyle = "#b5732f"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-32, -2); g.lineTo(34, -2); g.lineTo(22, 12); g.lineTo(-22, 12); g.closePath(); g.fill(); g.stroke();
                g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -58); g.stroke(); g.fillStyle = ["#fffaf0", "#f4d36a", "#f0a08a"][(R4() * 3) | 0]; g.beginPath(); g.moveTo(3, -56); g.quadraticCurveTo(26, -34, 22, -6); g.lineTo(3, -6); g.closePath(); g.fill(); g.stroke(); g.restore();
            });
            water(6, 40, 200, (x, y) => {                                              // dolphins arcing out of the water
                for (let k = 0; k < 2; k++) { const dx = x + k * 38, f = k ? -1 : 1; g.save(); g.translate(dx, y + k * 8); g.rotate(-0.4 * f);
                    g.fillStyle = "#6f8fa8"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-16, 4); g.quadraticCurveTo(-4, -16, 16, -4); g.quadraticCurveTo(20, -2, 24, -8); g.quadraticCurveTo(22, 2, 17, 2); g.quadraticCurveTo(0, 6, -16, 4); g.fill(); g.stroke();
                    g.beginPath(); g.moveTo(-2, -10); g.lineTo(2, -18); g.lineTo(6, -8); g.fill(); g.stroke(); g.restore();
                    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; g.beginPath(); g.ellipse(dx, y + k * 8 + 8, 18, 5, 0, 0, TAU); g.stroke(); }
            });
            water(1, 150, 260, (x, y) => {                                             // a whirlpool
                for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(235,250,255,${0.55 - k * 0.1})`; g.lineWidth = 3.2 - k * 0.5; g.beginPath(); for (let s = 0; s <= 60; s++) { const t = s / 60, a = t * TAU * 2.4 + k * 1.5, r = 8 + t * 56; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55); } g.stroke(); }
                g.fillStyle = "rgba(6,28,58,.7)"; g.beginPath(); g.ellipse(x, y, 11, 6, 0, 0, TAU); g.fill();
            });
            // gulls: little white vees over the coast
            g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 2.4; g.lineCap = "round";
            for (let i = 0; i < coastPts.length; i += 2) { const p = coastPts[i]; if (p[1] < SKY_EDGE + 60 || R4() < 0.45) continue;
                for (let k = 0; k < 3; k++) { const x = p[0] + (R4() - 0.5) * 120, y = p[1] + (R4() - 0.5) * 80; if (onLand(x, y) && R4() < 0.5) continue; g.beginPath(); g.moveTo(x - 7, y - 2); g.quadraticCurveTo(x - 3, y - 6, x, y); g.quadraticCurveTo(x + 3, y - 6, x + 7, y - 2); g.stroke(); } }
        }
        // the compass rose
        { const x = 2470, y = 2560, r = 130; g.save(); g.translate(x, y);
            const disc = g.createRadialGradient(0, 0, 0, 0, 0, r); disc.addColorStop(0, "rgba(246,236,210,.95)"); disc.addColorStop(1, "rgba(230,214,176,.95)");
            g.fillStyle = disc; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.fill();
            g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, r * 0.7, 0, TAU); g.stroke();
            for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); g.lineTo(Math.cos(a) * r * (k % 4 ? 0.74 : 0.78), Math.sin(a) * r * (k % 4 ? 0.74 : 0.78)); g.stroke(); }
            for (let k = 0; k < 16; k++) { const a = k / 16 * TAU - Math.PI / 2, len = k % 4 === 0 ? 1.02 : k % 2 === 0 ? 0.62 : 0.42, w = k % 4 === 0 ? 0.14 : 0.09;
                for (const side of [-1, 1]) { g.fillStyle = side < 0 ? (k % 4 === 0 ? "#3e2e1e" : "#8a6a3a") : (k % 4 === 0 ? "#c8321f" : "#e8d6a8"); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * len, Math.sin(a) * r * len); g.lineTo(Math.cos(a + side * Math.PI / 2) * r * w, Math.sin(a + side * Math.PI / 2) * r * w); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); } }
            g.fillStyle = "#c9a64a"; g.beginPath(); g.arc(0, 0, r * 0.08, 0, TAU); g.fill(); g.stroke();
            g.font = `700 ${r * 0.24}px Georgia, serif`; g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
            g.fillText("N", 0, -r * 1.18); g.fillText("S", 0, r * 1.14); g.fillText("E", r * 1.12, 0); g.fillText("W", -r * 1.14, 0); g.restore(); }
        // the title on a ribbon, in the south sea
        { const x = 2130, y = 230, w = 640; g.save(); g.translate(x, y);
            g.fillStyle = "#c9a66b"; g.strokeStyle = INK; g.lineWidth = 2.5;
            for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * w / 2, -18); g.lineTo(s * (w / 2 + 70), -18); g.lineTo(s * (w / 2 + 44), 6); g.lineTo(s * (w / 2 + 70), 30); g.lineTo(s * w / 2, 30); g.closePath(); g.fill(); g.stroke(); }
            g.fillStyle = "#f3e2b8"; g.beginPath(); g.moveTo(-w / 2, -34); g.quadraticCurveTo(0, -52, w / 2, -34); g.lineTo(w / 2, 22); g.quadraticCurveTo(0, 4, -w / 2, 22); g.closePath(); g.fill(); g.stroke();
            g.font = `italic 700 44px Georgia, "Times New Roman", serif`; g.fillStyle = "#3e2e1e"; g.textAlign = "center"; g.textBaseline = "middle"; if (g.letterSpacing !== undefined) g.letterSpacing = "4px"; g.fillText("The Lands of the Everbook", 0, -12); g.restore(); }
        // a scale of leagues
        { const x = 250, y = 262; g.strokeStyle = "#f3e2b8"; g.lineWidth = 2; g.fillStyle = "#f3e2b8"; for (let k = 0; k < 5; k++) { if (k % 2 === 0) g.fillRect(x + k * 50, y, 50, 10); g.strokeRect(x + k * 50, y, 50, 10); } g.font = "italic 600 20px Georgia, serif"; g.textAlign = "left"; g.fillText("Leagues of Story", x, y - 10); }

        // ---- 6. the sheet: aged edges, a patterned border, corners ----
        const vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.76);
        vig.addColorStop(0, "rgba(60,40,20,0)"); vig.addColorStop(1, "rgba(60,40,20,.45)"); g.fillStyle = vig; g.fillRect(0, 0, W, H);
        g.fillStyle = "#e9dcb6"; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 26, W, 26); g.fillRect(0, 0, 26, H); g.fillRect(W - 26, 0, 26, H);
        g.strokeStyle = "#3a2a18"; g.lineWidth = 4; g.strokeRect(26, 26, W - 52, H - 52); g.lineWidth = 2; g.strokeRect(8, 8, W - 16, H - 16);
        g.fillStyle = "#3a2a18"; for (let x = 26; x < W - 26; x += 60) { g.fillRect(x, 10, 30, 14); g.fillRect(x + 30, H - 24, 30, 14); } for (let y = 26; y < H - 26; y += 60) { g.fillRect(10, y, 14, 30); g.fillRect(W - 24, y + 30, 14, 30); }
        for (const [x, y] of [[26, 26], [W - 26, 26], [26, H - 26], [W - 26, H - 26]]) { g.fillStyle = "#c9a66b"; g.strokeStyle = "#3a2a18"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#3a2a18"; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, rr = k % 2 ? 9 : 22; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
        return c;
    }

    // the brushes, shared with the world islands (isle-paint.js)
    ((typeof window === "undefined" ? self : window) as any).AtlasKit = { rng, noiseMaker, rough, pathOf, offset, hexRgb, rgba, mixC, canvas, peak, hill, crown, pine, house };
    if (typeof window === "undefined") {
        // (the finished map goes back in strips with a pause between them: one 30 MB message would stall the page for half a second)
        self.onmessage = async (e: any) => {
            try {
                const c: any = paint(e.data), n = 8, sh = Math.ceil(c.height / n);
                for (let i = 0; i < n; i++) {
                    const y = i * sh, h = Math.min(sh, c.height - y), s = canvas(c.width, h);
                    s.getContext("2d").drawImage(c, 0, -y);
                    const bmp = s.transferToImageBitmap();
                    (self as any).postMessage({ strip: i, n, y, width: c.width, height: c.height, bitmap: bmp }, [bmp]);
                    if (i < n - 1) await new Promise(r => setTimeout(r, 40));
                }
            } catch (err: any) { (self as any).postMessage({ error: String(err && err.stack || err) }); }
        };
    } else {
        (window as any).AtlasPaint = { paint };
    }
})();
