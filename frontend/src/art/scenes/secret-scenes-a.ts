// The secret worlds' backgrounds, part one: the Great Hollow and Atlantis. Each scene draws its still parts once into
// offscreen canvases (layers that shift with the pointer for depth) and animates the rest. scene(W, H, opts) returns
// { draw(g, t, dt, input), resize(W, H) } like every world's background (see worlds.js).
export const SecretScenes: Record<string, any> = {};
(() => {
    const TAU = Math.PI * 2;
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const lite = () => U.motion() === "lite";
    const lin = (g, x0: number, y0: number, x1: number, y1: number, stops: (string | number)[][]) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const rad = (g, x: number, y: number, r0: number, r1: number, stops: (string | number)[][]) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const layer = (w: number, h: number, fn) => { const c = Worlds.canvas(w, h); fn(c.getContext("2d")); return c; };
    SecretScenes.kit = { TAU, lerp, lite, lin, rad, layer };

    // =============================================================================================================
    // The Great Hollow: the inside of the oldest oak, a cathedral of bark rising to a hole of sky. Light pours down
    // onto the Giant Squirrel's hoard (acorns heaped with stolen letter tiles and pages); bracket fungi climb the walls
    // in a spiral, glowing; glow-worm threads hang from above; fireflies, falling leaves, eyes in the knotholes.
    // =============================================================================================================
    SecretScenes.hollow = function (W: number, H: number, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        const C = night
            ? { deep: "#0b0503", wallIn: "#5a3518", wallOut: "#160a04", grain: "rgba(0,0,0,.26)", ridge: "rgba(200,120,60,.16)", rim: "rgba(255,190,120,.4)", skyTop: "#0a1838", skyBot: "#27497e",
                beam: "170,200,255", fungus: ["#7dffd4", "#9ff0ff", "#ffd36b"], shelf: ["#6b4422", "#3e2412"], fly: "#d4ff7a", leaf: ["#a8492a", "#c8681c", "#e3a35a", "#6b8f3a"], nut: ["#7a4a24", "#3e2614"], tile: "#e8c66a", tileInk: "#3a2210" }
            : { deep: "#6a4422", wallIn: "#f0cf9a", wallOut: "#a0703e", grain: "rgba(90,50,15,.18)", ridge: "rgba(255,240,210,.35)", rim: "rgba(255,236,190,.65)", skyTop: "#6fbcff", skyBot: "#dff3ff",
                beam: "255,238,190", fungus: ["#ffefa8", "#ffd27a", "#fff6d8"], shelf: ["#c8955a", "#7a5230"], fly: "#fff2b0", leaf: ["#7bbf4a", "#c8a03a", "#e3a35a", "#5c8f3a"], nut: ["#b9773e", "#6e4429"], tile: "#ffe08a", tileInk: "#4a2e14" };
        let walls, holes, far, shelves, fungi, knots, threads, hoard, glints, motes, flies, leaves, drops = [], nextDrop = preview ? 999 : 4, sap = [], beam = null, skyFill = null;

        function ellipsePath(cx: number, cy: number, rx: number, ry: number, R: number, jag: number) {
            const p = new Path2D(), n = 72;
            for (let i = 0; i <= n; i++) {
                const a = (i / n) * TAU, j = 1 + (Math.sin(a * 7 + R * 13) * 0.5 + Math.sin(a * 17 + R * 5) * 0.3) * jag;
                const x = cx + Math.cos(a) * rx * j, y = cy + Math.sin(a) * ry * j;
                i ? p.lineTo(x, y) : p.moveTo(x, y);
            }
            p.closePath();
            return p;
        }
        function setup() {
            const R = U.rng(4141), unit = Math.min(W, H), depth = 5;
            skyFill = null; beam = null;
            holes = Array.from({ length: depth }, (_, d) => {
                const k = d / (depth - 1);
                return { cx: W / 2 + (k - 0.5) * W * 0.05, cy: lerp(H * 0.62, H * 0.14, k), rx: lerp(W * 0.46, W * 0.085, Math.pow(k, 0.8)), ry: lerp(H * 0.7, H * 0.11, Math.pow(k, 0.8)), z: 1 - k * 0.8, seed: R() };
            });
            const far = holes[depth - 1];
            holes.far = far;
            far.path = ellipsePath(far.cx, far.cy, far.rx, far.ry, far.seed, 0.06);
            knots = [];
            // each ring of the trunk, from the far end to the near end: a wall with a hole in it, bark rings round the hole
            walls = holes.map((h, d) => layer(W, H, (g: CanvasRenderingContext2D) => {
                const k = d / (depth - 1);
                g.fillStyle = rad(g, h.cx, h.cy, Math.min(h.rx, h.ry) * 0.9, Math.max(W, H) * (1.1 - k * 0.4), [[0, C.wallIn], [0.35, lerp01(C.wallIn, C.wallOut, 0.45 + k * 0.2)], [1, C.wallOut]]);
                g.fillRect(0, 0, W, H);
                // bark: rings round the hole, ridges running out from it
                g.lineCap = "round";
                for (let j = 1; j < 14; j++) {
                    g.strokeStyle = j % 3 ? C.grain : C.ridge; g.lineWidth = 0.8 + (j % 4) * 0.45;
                    g.stroke(ellipsePath(h.cx, h.cy, h.rx * (1 + j * 0.07), h.ry * (1 + j * 0.06), h.seed + j, 0.04));
                }
                g.strokeStyle = C.grain; g.lineWidth = 1.2;
                for (let i = 0; i < 60; i++) {
                    const a = R() * TAU, r0 = 1.05 + R() * 0.2, r1 = r0 + 0.2 + R() * 0.7;
                    g.beginPath(); g.moveTo(h.cx + Math.cos(a) * h.rx * r0, h.cy + Math.sin(a) * h.ry * r0);
                    g.quadraticCurveTo(h.cx + Math.cos(a + 0.05) * h.rx * (r0 + r1) / 2, h.cy + Math.sin(a + 0.05) * h.ry * (r0 + r1) / 2, h.cx + Math.cos(a) * h.rx * r1, h.cy + Math.sin(a) * h.ry * r1);
                    g.stroke();
                }
                // knotholes on the nearer rings (eyes blink in some of them)
                if (d < 2) for (let i = 0; i < 3; i++) {
                    const a = Math.PI * (0.85 + R() * 0.25) + (i % 2 ? Math.PI * 0.95 : 0), rr = 1.25 + R() * 0.25, x = h.cx + Math.cos(a) * h.rx * rr, y = h.cy + Math.sin(a) * h.ry * rr * 0.8;
                    if (x < 20 || x > W - 20 || y < 30 || y > H - 40) continue;
                    const s = unit * (0.022 + R() * 0.015);
                    g.fillStyle = C.wallOut; g.beginPath(); g.ellipse(x, y, s * 1.6, s * 2, 0, 0, TAU); g.fill();
                    g.strokeStyle = C.ridge; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, s * 1.9, s * 2.4, 0, 0, TAU); g.stroke();
                    g.fillStyle = "#050200"; g.beginPath(); g.ellipse(x, y, s, s * 1.4, 0, 0, TAU); g.fill();
                    knots.push({ x, y, s, d, ph: R() * TAU });
                }
                // the hole's lit rim, then cut the hole
                const hole = d === depth - 1 ? far.path : ellipsePath(h.cx, h.cy, h.rx, h.ry, h.seed, 0.05);
                h.path = hole;
                g.lineWidth = Math.max(3, unit * 0.012); g.strokeStyle = C.rim; g.stroke(hole);
                g.lineWidth = Math.max(8, unit * 0.03); g.strokeStyle = "rgba(0,0,0,.35)";
                g.save(); g.translate(0, unit * 0.012); g.stroke(hole); g.restore();
                g.globalCompositeOperation = "destination-out"; g.fill(hole); g.globalCompositeOperation = "source-over";
            }));
            // bracket fungi climbing the walls in a spiral, each with a few glowing caps under it
            shelves = []; fungi = [];
            for (let i = 0; i < 9; i++) {
                const d = Math.min(depth - 2, Math.floor(i / 3)), h = holes[d], side = i % 2 ? 1 : -1, a = side > 0 ? -0.15 + R() * 0.5 : Math.PI + 0.15 - R() * 0.5;
                const x = h.cx + Math.cos(a) * h.rx * 1.02, y = h.cy + Math.sin(a) * h.ry * 0.9 - (i % 3) * h.ry * 0.25, s = unit * (0.05 + R() * 0.04) * (1 - d * 0.2);
                if (x < -40 || x > W + 40) continue;
                shelves.push({ x, y, s, side, d });
                for (let k = 0; k < 3; k++) fungi.push({ x: x + side * -s * (0.2 + k * 0.35), y: y + s * 0.28, s: s * (0.14 + R() * 0.1), c: Math.floor(R() * 3), ph: R() * TAU, d });
            }
            // glow-worm threads (night) or hanging roots (day) from the top
            threads = Array.from({ length: preview ? 10 : 34 }, () => ({ x: R() * W, len: H * (0.08 + R() * 0.3), ph: R() * TAU, beads: 3 + Math.floor(R() * 5) }));
            // the hoard: a hill of acorns with stolen letter tiles and torn pages in it
            glints = [];
            const hw = Math.min(W * 0.62, 900), hh = Math.min(H * 0.3, 280);
            hoard = layer(hw, hh, (g: CanvasRenderingContext2D) => {
                const pts = [];
                for (let i = 0; i < 420; i++) {
                    const u = R() * 2 - 1, top = hh * (1 - Math.pow(Math.abs(u), 1.6) * 0.92);
                    pts.push({ x: hw / 2 + u * hw * 0.5, y: hh - R() * top * 0.95, s: hh * (0.045 + R() * 0.03), r: R() * TAU, tile: R() < 0.07, page: R() < 0.02 });
                }
                pts.sort((a, b) => a.y - b.y);
                for (const p of pts) {
                    if (p.page) {
                        g.save(); g.translate(p.x, p.y); g.rotate(p.r * 0.3 - 0.15);
                        g.fillStyle = "#f6ecd2"; g.fillRect(-p.s * 1.6, -p.s, p.s * 3.2, p.s * 2.2);
                        g.strokeStyle = "rgba(120,90,50,.5)"; g.lineWidth = 1; for (let l = 0; l < 4; l++) { g.beginPath(); g.moveTo(-p.s * 1.3, -p.s * 0.5 + l * p.s * 0.45); g.lineTo(p.s * 1.3, -p.s * 0.5 + l * p.s * 0.45); g.stroke(); }
                        g.restore();
                    } else if (p.tile) {
                        g.save(); g.translate(p.x, p.y); g.rotate(p.r * 0.4 - 0.2);
                        g.fillStyle = C.tile; g.strokeStyle = C.tileInk; g.lineWidth = 1.5;
                        g.fillRect(-p.s, -p.s, p.s * 2, p.s * 2); g.strokeRect(-p.s, -p.s, p.s * 2, p.s * 2);
                        g.fillStyle = C.tileInk; g.font = `800 ${Math.round(p.s * 1.4)}px "Patua One", serif`; g.textAlign = "center"; g.textBaseline = "middle";
                        g.fillText(String.fromCharCode(65 + Math.floor(R() * 26)), 0, p.s * 0.08);
                        g.restore();
                        glints.push({ x: p.x - hw / 2, y: p.y - hh, ph: R() * TAU });
                    } else {
                        const s = p.s;
                        g.save(); g.translate(p.x, p.y); g.rotate(p.r);
                        g.fillStyle = C.nut[0]; g.beginPath(); g.ellipse(0, s * 0.15, s * 0.55, s * 0.68, 0, 0, TAU); g.fill();
                        g.fillStyle = C.nut[1]; g.beginPath(); g.ellipse(0, -s * 0.3, s * 0.7, s * 0.38, 0, Math.PI, TAU); g.fill();
                        g.fillRect(-s * 0.06, -s * 0.85, s * 0.12, s * 0.3);
                        g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.ellipse(-s * 0.2, s * 0.05, s * 0.12, s * 0.25, -0.3, 0, TAU); g.fill();
                        g.restore();
                    }
                }
                // shade it from below so it sits on the floor
                g.globalCompositeOperation = "source-atop";
                g.fillStyle = lin(g, 0, 0, 0, hh, [[0, "rgba(255,230,170,.12)"], [0.6, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.45)"]]);
                g.fillRect(0, 0, hw, hh);
            });
            motes = Array.from({ length: preview ? 18 : lite() ? 40 : 90 }, () => ({ x: R(), y: R(), v: 4 + R() * 12, s: 0.6 + R() * 1.8, ph: R() * TAU }));
            flies = Array.from({ length: preview ? 6 : 22 }, () => ({ x: R() * W, y: H * (0.25 + R() * 0.6), vx: 0, vy: 0, ph: R() * TAU }));
            leaves = Array.from({ length: preview ? 4 : 14 }, () => newLeaf(R, true));
        }
        function lerp01(a: string, b: string, k: number) {                                    // mix two #rrggbb colours
            const p = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b);
            return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join("");
        }
        function newLeaf(R = Math.random, initial = false) {
            const far = holes.far;
            return { x: far.cx + (R() - 0.5) * far.rx * 2, y: initial ? R() * H : far.cy, vy: 22 + R() * 26, ph: R() * TAU, sw: 0.8 + R() * 1.2, s: 4 + R() * 6, c: Math.floor(R() * 4), spin: 1.5 + R() * 2.5 };
        }
        setup();

        function drawShelf(g: CanvasRenderingContext2D, sh) {
            const { x, y, s, side } = sh;
            g.save(); g.translate(x, y); g.scale(side, 1);
            g.fillStyle = C.shelf[1]; g.beginPath(); g.ellipse(-s * 0.3, s * 0.08, s * 0.95, s * 0.3, 0, 0, Math.PI); g.fill();
            g.fillStyle = C.shelf[0]; g.beginPath(); g.ellipse(-s * 0.3, 0, s, s * 0.32, 0, Math.PI, TAU); g.lineTo(s * 0.7, s * 0.04); g.ellipse(-s * 0.3, 0, s, s * 0.12, 0, 0, Math.PI); g.fill();
            g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.2;
            for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(-s * 0.3, 0, s * (1 - i * 0.2), s * (0.32 - i * 0.06), 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
            g.restore();
        }

        return {
            resize(w: number, h: number) { W = w; H = h; setup(); },
            draw(g: CanvasRenderingContext2D, t: number, dt: number, inp) {
                const px = inp.px || 0, py = inp.py || 0, far = holes.far;
                g.fillStyle = C.deep; g.fillRect(0, 0, W, H);
                // the sky through the far opening: clouds drifting past, the moon or the sun
                const fx = far.cx - px * 2, fy = far.cy - py * 2;
                g.save(); g.translate(-px * 2, -py * 2); g.clip(far.path);
                if (!skyFill) skyFill = lin(g, 0, far.cy - far.ry, 0, far.cy + far.ry, [[0, C.skyTop], [1, C.skyBot]]);
                g.fillStyle = skyFill; g.fillRect(far.cx - far.rx * 1.3, far.cy - far.ry * 1.3, far.rx * 2.6, far.ry * 2.6);
                if (night) {
                    for (let i = 0; i < 14; i++) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i)); g.fillStyle = `rgba(255,250,230,${tw.toFixed(2)})`; g.fillRect(far.cx + Math.sin(i * 7.1) * far.rx * 0.9, far.cy + Math.cos(i * 3.7) * far.ry * 0.8, 1.6, 1.6); }
                    Worlds.glow(g, far.cx + far.rx * 0.35, far.cy - far.ry * 0.25, far.rx * 0.9, "#cfe0ff", 0.6);
                    g.fillStyle = "#fbf6e6"; g.beginPath(); g.arc(far.cx + far.rx * 0.35, far.cy - far.ry * 0.25, far.rx * 0.2, 0, TAU); g.fill();
                } else {
                    Worlds.glow(g, far.cx - far.rx * 0.2, far.cy - far.ry * 0.3, far.rx * 1.4, "#fff6c0", 0.9);
                }
                for (let i = 0; i < 3; i++) {
                    const cx = far.cx - far.rx * 1.3 + ((t * (6 + i * 3) + i * far.rx) % (far.rx * 2.6)), cy = far.cy + (i - 1) * far.ry * 0.4;
                    g.fillStyle = night ? "rgba(90,110,160,.5)" : "rgba(255,255,255,.85)";
                    for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx + k * far.rx * 0.12, cy - (k % 2) * far.ry * 0.06, far.rx * 0.16, far.ry * 0.09, 0, 0, TAU); g.fill(); }
                }
                g.restore();
                // the rings of the trunk, far to near, each shifting a little more with the pointer
                for (let d = walls.length - 1; d >= 0; d--) {
                    const z = holes[d].z;
                    g.drawImage(walls[d], -px * 16 * z, -py * 10 * z);
                    // the fungus shelves on this ring, with their caps glowing
                    for (const sh of shelves) if (sh.d === d) { g.save(); g.translate(-px * 16 * z, -py * 10 * z); drawShelf(g, sh); g.restore(); }
                    for (const f of fungi) if (f.d === d) {
                        const k = 0.6 + 0.4 * Math.sin(t * 1.3 + f.ph), x = f.x - px * 16 * z, y = f.y - py * 10 * z, col = C.fungus[f.c];
                        Worlds.glow(g, x, y, f.s * 5, col, (night ? 0.55 : 0.25) * k);
                        g.fillStyle = col; g.beginPath(); g.ellipse(x, y, f.s, f.s * 0.5, 0, Math.PI, TAU); g.fill();
                        g.fillStyle = night ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.7)"; g.fillRect(x - f.s * 0.12, y, f.s * 0.24, f.s * 0.8);
                    }
                }
                // the eyes in the knotholes: they blink, and look toward the pointer
                for (const kn of knots) {
                    const z = holes[kn.d].z, x = kn.x - px * 16 * z, y = kn.y - py * 10 * z, cyc = (t * 0.25 + kn.ph) % 6;
                    if (cyc > 4.5) continue;                                  // (sometimes nobody's home)
                    const blink = (t * 0.7 + kn.ph) % 4 < 0.12 ? 0.1 : 1, lx = px * kn.s * 0.25;
                    for (const sd of [-1, 1]) {
                        Worlds.glow(g, x + sd * kn.s * 0.45, y, kn.s * 0.9, night ? "#ffd36b" : "#ffe9a3", night ? 0.5 : 0.25);
                        g.fillStyle = night ? "#ffe9a3" : "#fff6d8"; g.beginPath(); g.ellipse(x + sd * kn.s * 0.45 + lx, y, kn.s * 0.24, kn.s * 0.3 * blink, 0, 0, TAU); g.fill();
                        g.fillStyle = "#1a0c04"; g.beginPath(); g.ellipse(x + sd * kn.s * 0.45 + lx * 1.4, y, kn.s * 0.1, kn.s * 0.2 * blink, 0, 0, TAU); g.fill();
                    }
                }
                // the shaft of light from the opening down to the hoard, with rays that breathe
                g.save(); g.globalCompositeOperation = "lighter";
                if (!beam) beam = lin(g, 0, far.cy, 0, H, [[0, `rgba(${C.beam},${night ? 0.07 : 0.1})`], [0.6, `rgba(${C.beam},${night ? 0.03 : 0.05})`], [1, `rgba(${C.beam},0)`]]);
                g.fillStyle = beam;
                for (const k of [1, 0.78, 0.56, 0.36]) {
                    g.beginPath(); g.moveTo(fx - far.rx * 0.8 * k, fy); g.lineTo(fx + far.rx * 0.8 * k, fy); g.lineTo(W * 0.5 + W * 0.26 * k - px * 8, H); g.lineTo(W * 0.5 - W * 0.28 * k - px * 8, H); g.closePath(); g.fill();
                }
                for (let i = 0; i < 6; i++) {
                    const a = (Math.sin(t * 0.3 + i * 1.7) * 0.5 + 0.5) * (night ? 0.035 : 0.05), x0 = fx + (i - 2.5) * far.rx * 0.25, x1 = W * 0.5 + (i - 2.5) * W * 0.08 - px * 8;
                    g.fillStyle = `rgba(${C.beam},${a.toFixed(3)})`;
                    g.beginPath(); g.moveTo(x0 - 6, fy); g.lineTo(x0 + 6, fy); g.lineTo(x1 + 30, H); g.lineTo(x1 - 30, H); g.closePath(); g.fill();
                }
                g.restore();
                // dust motes turning in the light
                for (const m of motes) {
                    m.y += m.v * dt / H * 0.5; if (m.y > 1) m.y = 0;
                    const yy = lerp(fy, H, m.y), half = lerp(far.rx * 0.7, W * 0.25, m.y), x = W * 0.5 + (m.x - 0.5) * 2 * half + Math.sin(t * 0.5 + m.ph) * 12 - px * 8;
                    const k = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + m.ph));
                    g.fillStyle = `rgba(${C.beam},${(0.55 * k).toFixed(2)})`; g.fillRect(x, yy, m.s, m.s);
                }
                // threads of glow-worms (night) or hanging roots (day)
                g.lineCap = "round";
                for (const th of threads) {
                    const sw = Math.sin(t * 0.5 + th.ph) * 6, x = th.x - px * 20;
                    if (night) {
                        g.strokeStyle = "rgba(180,230,255,.22)"; g.lineWidth = 1;
                        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + sw, th.len); g.stroke();
                        for (let b = 1; b <= th.beads; b++) { const k = b / th.beads, bx = x + sw * k, by = th.len * k, tw = 0.5 + 0.5 * Math.sin(t * 2 + th.ph + b); Worlds.glow(g, bx, by, 6, "#9ff0ff", 0.4 * tw); g.fillStyle = "#dffaff"; g.fillRect(bx - 0.8, by - 0.8, 1.6, 1.6); }
                    } else {
                        g.strokeStyle = "rgba(60,36,16,.75)"; g.lineWidth = 2.5;
                        g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + sw, th.len * 0.6, x + sw * 1.4, th.len); g.stroke();
                        g.fillStyle = "#5c8f3a"; for (let b = 1; b <= th.beads; b++) { const k = b / (th.beads + 1); g.beginPath(); g.ellipse(x + sw * k * 1.2 + 4, th.len * k, 4, 2, 0.6, 0, TAU); g.fill(); }
                    }
                }
                // the hoard, glowing gold where the stolen tiles catch the light
                const hx = W * 0.5 - hoard.width / 2 - px * 6, hy = H - hoard.height + 8 - py * 3;
                g.save(); g.globalCompositeOperation = "lighter";
                g.fillStyle = rad(g, W * 0.5 - px * 6, H, 0, hoard.width * 0.6, [[0, night ? "rgba(255,170,70,.3)" : "rgba(255,226,150,.35)"], [1, "rgba(0,0,0,0)"]]);
                g.fillRect(0, H - hoard.height * 1.6, W, hoard.height * 1.6);
                g.restore();
                g.drawImage(hoard, hx, hy);
                for (const gl of glints) { const k = Math.max(0, Math.sin(t * 1.6 + gl.ph)); if (k > 0.6) Worlds.glint(g, hx + hoard.width / 2 + gl.x, hy + hoard.height + gl.y - 4, 7 * k, (k - 0.6) / 0.4, "#fff6c0"); }
                // now and then an acorn drops from on high and bounces into the hoard
                nextDrop -= dt;
                if (nextDrop <= 0) { nextDrop = U.rand(3, 7); drops.push({ x: W * (0.4 + Math.random() * 0.2), y: far.cy, v: 0, r: Math.random() * TAU, vr: U.rand(-4, 4), b: 0 }); }
                drops = drops.filter(d => {
                    d.v += 700 * dt; d.y += d.v * dt; d.r += d.vr * dt;
                    const floor = H - hoard.height * 0.72;
                    if (d.y > floor && d.b < 2) { d.y = floor; d.v *= -0.32; d.b++; d.x += U.rand(-20, 20); }
                    const s = Math.min(W, H) * 0.02;
                    g.save(); g.translate(d.x - px * 6, d.y); g.rotate(d.r);
                    g.fillStyle = C.nut[0]; g.beginPath(); g.ellipse(0, s * 0.15, s * 0.55, s * 0.68, 0, 0, TAU); g.fill();
                    g.fillStyle = C.nut[1]; g.beginPath(); g.ellipse(0, -s * 0.3, s * 0.7, s * 0.38, 0, Math.PI, TAU); g.fill();
                    g.restore();
                    return d.b < 2 || d.y < H;
                }).slice(-6);
                // leaves drifting down through the light, turning over as they go
                for (let i = 0; i < leaves.length; i++) {
                    const l = leaves[i];
                    l.y += l.vy * dt;
                    if (l.y > H + 20) leaves[i] = newLeaf();
                    const x = l.x + Math.sin(t * l.sw + l.ph) * 40 - px * 12, flip = Math.cos(t * l.spin + l.ph);
                    g.save(); g.translate(x, l.y); g.rotate(Math.sin(t * l.sw + l.ph) * 0.8); g.scale(flip, 1);
                    g.fillStyle = C.leaf[l.c]; g.beginPath(); g.moveTo(-l.s, 0); g.quadraticCurveTo(0, -l.s * 0.6, l.s, 0); g.quadraticCurveTo(0, l.s * 0.6, -l.s, 0); g.fill();
                    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-l.s, 0); g.lineTo(l.s, 0); g.stroke();
                    g.restore();
                }
                // fireflies (night) or pollen (day), wandering
                for (const f of flies) {
                    f.vx += (Math.sin(t * 0.7 + f.ph * 3) * 18 - f.vx) * dt; f.vy += (Math.cos(t * 0.5 + f.ph * 2) * 12 - f.vy) * dt;
                    f.x = (f.x + f.vx * dt + W) % W; f.y = Math.min(H * 0.92, Math.max(H * 0.15, f.y + f.vy * dt));
                    const k = night ? Math.max(0, Math.sin(t * 2.2 + f.ph)) : 0.6, x = f.x - px * 14;
                    if (k > 0.05) { Worlds.glow(g, x, f.y, night ? 12 : 5, C.fly, (night ? 0.8 : 0.4) * k); g.fillStyle = night ? "#f4ffd0" : "#fffbe0"; g.fillRect(x - 1, f.y - 1, 2, 2); }
                }
                // sap beading on the shelves' edges, falling as amber drops
                if (!preview && sap.length < 6 && Math.random() < dt * 0.5 && shelves.length) { const sh = U.pick(shelves) as any; sap.push({ x: sh.x + sh.side * sh.s * 0.6, y: sh.y + sh.s * 0.1, d: sh.d, v: 0, grow: 0 }); }
                sap = sap.filter(s => {
                    const z = holes[s.d].z;
                    if (s.grow < 1) s.grow += dt * 0.4; else { s.v += 500 * dt; s.y += s.v * dt; }
                    const x = s.x - px * 16 * z, y = s.y - py * 10 * z, r = 2 + s.grow * 1.6;
                    g.fillStyle = "rgba(255,170,50,.85)"; g.beginPath(); g.ellipse(x, y, r * 0.8, r * (s.grow < 1 ? 1 : 1.6), 0, 0, TAU); g.fill();
                    Worlds.glint(g, x - r * 0.3, y - r * 0.3, r, 0.6, "#fff2c0");
                    return s.y < H;
                });
            }
        };
    };

    // =============================================================================================================
    // Atlantis: the court of the drowned city. At its heart the sea king rises waist deep from a glowing abyss, his
    // beard and hair moving with the water, a great trident in one fist and a pearl of light over the other, before a
    // turning ring gate carved with signs. Temple colonnades stand at both sides, columns of bubbles pour up from
    // vents, broken aqueducts hung with pearl lamps reach toward him, slabs of the fallen floor drift over the abyss,
    // and coral, crystal, clams and gold frame it. Fish, jellyfish and a whale pass; now and then he strikes.
    // =============================================================================================================
    SecretScenes.atlantis = function (W: number, H: number, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        let aside = 0;                                                  // the clear space beside a puzzle, if any (worlds.js)
        const C = night
            ? { water: ["#12527e", "#0a2e5a", "#05153a", "#01061a"], ray: "110,200,255", far: ["#0e3a60", "#082448"], window: "#8ff4ff", stone: ["#4c8294", "#24465e", "#0e2038"],
                skin: ["#6ab4ae", "#2c6674", "#0e2a42"], beard: ["#b4f0ea", "#4e9cac", "#18486a"], gold: ["#ffe6a0", "#c8922e", "#5a3a14"], glow: "#7ff6ff", rim: "130,230,255",
                abyss: ["#e8ffff", "#52e8ee", "#0f8ab0", "#08325c", "#02081c"], coral: [["#ff5c9c", "#7a1c56"], ["#a46cff", "#38207a"], ["#ff9250", "#7a2c30"]], weed: ["#146a56", "#0a3a3a"] }
            : { water: ["#c4f4fc", "#42c0da", "#1676ac", "#083264"], ray: "255,255,240", far: ["#3a9cc0", "#2276a4"], window: "#fff6b0", stone: ["#f2fbf4", "#94c6c2", "#356e84"],
                skin: ["#cdeeda", "#58a894", "#1a525e"], beard: ["#fbfffd", "#9cd6cc", "#3a848e"], gold: ["#fff6b8", "#f0b834", "#9a6414"], glow: "#aefcff", rim: "255,252,224",
                abyss: ["#ffffff", "#9efcf2", "#2cc8cc", "#127a9c", "#0a3866"], coral: [["#ff7a9a", "#c2305c"], ["#c48cff", "#6a3cb4"], ["#ffb45a", "#d2582a"]], weed: ["#2ea86c", "#146a52"] };
        let water = null, far, back, mid, front, torso, face, gate, orbArt, slabArt, slabs, columns, chains, kelp, fish, jellies, snow, bubbles, vents, king, abyssY: number, whale = null, nextWhale = preview ? 1e9 : 6, whaleArt,
            strike = -9, nextStrike = preview ? 1e9 : 4.5, bolts = [];
        const INK = night ? "rgba(3,14,30,.8)" : "rgba(14,66,82,.72)";
        const trace = (g: CanvasRenderingContext2D, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
        const shape = (g: CanvasRenderingContext2D, pts, fill: string, ink = 0) => { trace(g, pts); g.closePath(); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
        const stroke = (g: CanvasRenderingContext2D, pts, c: string, w: number) => { trace(g, pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
        const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, a = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
        const path = (g: CanvasRenderingContext2D, d: string, fill: string, ink = 0) => { const p = new Path2D(d); g.fillStyle = fill; g.fill(p); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(p); } return p; };
        // age on stone: pits, barnacles, moss and cracks (inside whatever is clipped)
        function weather(g: CanvasRenderingContext2D, R, x0: number, y0: number, w: number, h: number, n: number, barnacles = true) {
            for (let i = 0; i < n; i++) {
                const x = x0 + R() * w, y = y0 + R() * h, r = 0.8 + R() * R() * 3.4;
                blob(g, x, y, r, r, "rgba(6,40,56,.28)"); blob(g, x - r * 0.35, y - r * 0.35, r * 0.5, r * 0.5, `rgba(${C.rim},.35)`);
            }
            for (let i = 0; i < n / 24; i++) {
                let x = x0 + R() * w, y = y0 + R() * h; const pts = [[x, y]];
                for (let k = 0; k < 4; k++) pts.push([x += (R() - 0.5) * w * 0.12, y += R() * h * 0.08]);
                stroke(g, pts, "rgba(4,30,44,.5)", 1.2);
            }
            if (barnacles) for (let i = 0; i < n / 34; i++) {
                const x = x0 + R() * w, y = y0 + R() * h;
                for (let k = 0; k < 7; k++) { const a = x + (R() - 0.5) * 18, b = y + (R() - 0.5) * 12, r = 1.4 + R() * 2.6; blob(g, a, b, r, r * 0.8, night ? "#6a9aa0" : "#e6f4e0"); blob(g, a, b - r * 0.15, r * 0.4, r * 0.3, "#0e3a4a"); }
            }
        }
        const goldFill = (g: CanvasRenderingContext2D, x0: number, x1: number) => lin(g, x0, 0, x1, 0, [[0, C.gold[2]], [0.35, C.gold[0]], [0.6, C.gold[1]], [1, C.gold[2]]]);
        const stoneFill = (g: CanvasRenderingContext2D, x0: number, x1: number) => lin(g, x0, 0, x1, 0, [[0, C.stone[2]], [0.3, C.stone[1]], [0.52, C.stone[0]], [1, C.stone[2]]]);
        // a fluted temple column with a base, a capital and a band of signs; broken ones end in a jagged top
        function column(g: CanvasRenderingContext2D, R, x: number, base: number, w: number, h: number, broken: boolean) {
            const top = base - h;
            const pts = broken ? [[x - w / 2, base], [x - w * 0.44, top + w * 0.3], [x - w * 0.2, top - w * 0.1], [x - w * 0.04, top + w * 0.35], [x + w * 0.2, top - w * 0.25], [x + w * 0.44, top + w * 0.15], [x + w / 2, base]]
                : [[x - w / 2, base], [x - w * 0.43, top], [x + w * 0.43, top], [x + w / 2, base]];
            shape(g, pts, stoneFill(g, x - w / 2, x + w / 2), 2);
            g.save(); trace(g, pts); g.clip();
            for (const f of [-0.32, -0.16, 0, 0.16, 0.32]) { stroke(g, [[x + f * w, top], [x + f * w * 1.12, base]], "rgba(8,44,62,.42)", w * 0.045); stroke(g, [[x + f * w + w * 0.04, top], [x + f * w * 1.12 + w * 0.04, base]], `rgba(${C.rim},.35)`, 1.2); }
            for (let y = base - w * 1.5; y > top + w; y -= w * (1.2 + R())) stroke(g, [[x - w / 2, y], [x + w / 2, y + R() * 4]], "rgba(6,34,50,.5)", 1.6);
            weather(g, R, x - w / 2, top, w, h, preview ? 20 : 80);
            g.fillStyle = lin(g, 0, base - h * 0.5, 0, base, [[0, "rgba(40,220,220,0)"], [1, `rgba(60,230,220,.4)`]]); g.fillRect(x - w, base - h * 0.5, w * 2, h * 0.5);
            g.restore();
            shape(g, [[x - w * 0.72, base + 4], [x - w * 0.64, base - w * 0.3], [x + w * 0.64, base - w * 0.3], [x + w * 0.72, base + 4]], stoneFill(g, x - w * 0.7, x + w * 0.7), 2);
            if (broken) return;
            shape(g, [[x - w * 0.43, top + w * 0.5], [x - w * 0.43, top + w * 0.22], [x + w * 0.43, top + w * 0.22], [x + w * 0.43, top + w * 0.5]], goldFill(g, x - w / 2, x + w / 2), 1.5);
            shape(g, [[x - w * 0.45, top + 2], [x - w * 0.78, top - w * 0.34], [x + w * 0.78, top - w * 0.34], [x + w * 0.45, top + 2]], stoneFill(g, x - w * 0.7, x + w * 0.7), 2);
            for (const k of [-1, 1]) { g.strokeStyle = C.gold[1]; g.lineWidth = w * 0.09; g.beginPath(); g.arc(x + k * w * 0.64, top - w * 0.2, w * 0.15, 0, Math.PI * 1.7); g.stroke(); }
            shape(g, [[x - w * 0.86, top - w * 0.34], [x - w * 0.86, top - w * 0.6], [x + w * 0.86, top - w * 0.6], [x + w * 0.86, top - w * 0.34]], C.stone[1], 2);
        }
        // a branching coral
        function coral(g: CanvasRenderingContext2D, R, x: number, y: number, s: number, tones: string[], a = -Math.PI / 2, depth = 0) {
            const ex = x + Math.cos(a) * s, ey = y + Math.sin(a) * s;
            g.strokeStyle = lin(g, x, y, ex, ey, [[0, tones[1]], [1, tones[0]]]); g.lineWidth = Math.max(2, s * 0.2); g.lineCap = "round";
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - 0.35) * s * 0.5, y + Math.sin(a - 0.35) * s * 0.5, ex, ey); g.stroke();
            if (depth >= (preview ? 2 : 3)) { blob(g, ex, ey, s * 0.13, s * 0.13, tones[0]); blob(g, ex - 1, ey - 1, s * 0.05, s * 0.05, "rgba(255,255,255,.75)"); return; }
            for (const k of [-1, 1]) coral(g, R, ex, ey, s * (0.66 + R() * 0.16), tones, a + k * (0.3 + R() * 0.35), depth + 1);
        }
        function crystal(g: CanvasRenderingContext2D, x: number, y: number, s: number, R) {
            for (let i = 0; i < 6; i++) {
                const a = (i - 2.5) * 0.28 + (R() - 0.5) * 0.15, l = s * (1.3 - Math.abs(i - 2.5) * 0.24) * (0.75 + R() * 0.4), w = s * (0.1 + R() * 0.06);
                g.save(); g.translate(x + (i - 2.5) * s * 0.12, y); g.rotate(a);
                shape(g, [[-w, 4], [-w * 0.9, -l * 0.76], [0, -l], [0, 4]], lin(g, 0, -l, 0, 0, [[0, "#f0ffff"], [1, "#38c8d8"]]));
                shape(g, [[0, 4], [0, -l], [w, -l * 0.72], [w, 4]], lin(g, 0, -l, 0, 0, [[0, "#8ae8f4"], [1, "#145a8a"]]));
                stroke(g, [[-w * 0.9, -l * 0.76], [0, -l], [w, -l * 0.72]], "rgba(255,255,255,.85)", 1.2); stroke(g, [[0, -l], [0, 0]], "rgba(255,255,255,.6)", 1);
                g.restore();
            }
        }
        function clam(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
            const half = (flip: number, lift: number) => {
                g.save(); g.translate(x, y + lift); g.scale(1, flip);
                g.beginPath(); g.moveTo(-s, 0);
                for (let i = 0; i < 8; i++) { const a0 = Math.PI + i * Math.PI / 8, a1 = a0 + Math.PI / 8; g.quadraticCurveTo(Math.cos((a0 + a1) / 2) * s * 1.18, Math.sin((a0 + a1) / 2) * s * 0.92, Math.cos(a1) * s, Math.sin(a1) * s * 0.74); }
                g.closePath(); g.fillStyle = lin(g, 0, -s * 0.8, 0, 0, night ? [[0, "#8a7ac8"], [1, "#3a2c6a"]] : [[0, "#ffd8ee"], [1, "#d06aa8"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
                for (let i = 1; i < 8; i++) { const a = Math.PI + i * Math.PI / 8; stroke(g, [[Math.cos(a) * s * 0.12, 0], [Math.cos(a) * s * 0.94, Math.sin(a) * s * 0.7]], "rgba(255,255,255,.4)", 1.5); }
                g.restore();
            };
            half(1, -s * 0.1); half(-0.42, s * 0.05);
            blob(g, x, y - s * 0.08, s * 0.24, s * 0.24, rad(g, x - s * 0.08, y - s * 0.16, 1, s * 0.3, [[0, "#ffffff"], [1, "#9ad8e8"]]));
        }
        function treasure(g: CanvasRenderingContext2D, R, x: number, y: number, s: number) {
            for (let i = 0; i < (preview ? 30 : 110); i++) {
                const a = R() * TAU, d = Math.sqrt(R()), cx = x + Math.cos(a) * d * s, cy = y - Math.max(0, 1 - Math.abs(Math.cos(a) * d)) * s * 0.38 * R() + Math.sin(a) * d * s * 0.16, r = s * (0.05 + R() * 0.035);
                blob(g, cx, cy, r, r * 0.55, [C.gold[0], C.gold[1], C.gold[2]][i % 3], R() - 0.5);
            }
        }
        // ---- the sea king ----
        function paintTorso(g: CanvasRenderingContext2D, R) {                                    // drawn with its origin at the middle of the face
            const s = king.s, bottom = king.floor - king.y + s * 0.5;
            const skin = (x0: number, x1: number) => lin(g, x0, 0, x1, 0, [[0, C.skin[2]], [0.28, C.skin[1]], [0.5, C.skin[0]], [0.74, C.skin[1]], [1, C.skin[2]]]);
            g.lineJoin = g.lineCap = "round";
            const body = new Path2D();
            body.moveTo(-s * 0.55, s * 0.5); body.bezierCurveTo(-s * 0.8, s * 1.05, -s * 1.5, s * 0.95, -s * 2.05, s * 1.35); body.bezierCurveTo(-s * 2.35, s * 2.0, -s * 1.7, s * 2.4, -s * 1.38, s * 2.75); body.lineTo(-s * 1.6, bottom);
            body.lineTo(s * 1.6, bottom); body.lineTo(s * 1.38, s * 2.75); body.bezierCurveTo(s * 1.7, s * 2.4, s * 2.35, s * 2.0, s * 2.05, s * 1.35); body.bezierCurveTo(s * 1.5, s * 0.95, s * 0.8, s * 1.05, s * 0.55, s * 0.5); body.closePath();
            g.fillStyle = skin(-s * 2.2, s * 2.2); g.fill(body);
            g.save(); g.clip(body);
            for (const k of [-1, 1]) {                                     // the chest and ribs in planes
                g.beginPath(); g.moveTo(k * s * 0.05, s * 1.35); g.bezierCurveTo(k * s * 0.5, s * 1.15, k * s * 1.4, s * 1.35, k * s * 1.45, s * 1.9); g.bezierCurveTo(k * s * 1.1, s * 2.35, k * s * 0.35, s * 2.28, k * s * 0.05, s * 2.1); g.closePath();
                g.fillStyle = lin(g, 0, s * 1.2, 0, s * 2.35, [[0, C.skin[0]], [1, C.skin[2]]]); g.fill(); g.strokeStyle = INK; g.lineWidth = s * 0.025; g.stroke();
                for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * s * 0.07, s * (2.45 + i * 0.38)); g.quadraticCurveTo(k * s * 0.45, s * (2.38 + i * 0.38), k * s * (0.8 - i * 0.08), s * (2.6 + i * 0.38)); g.strokeStyle = INK; g.lineWidth = s * 0.03; g.stroke(); }
            }
            stroke(g, [[0, s * 1.3], [0, bottom]], "rgba(6,36,50,.45)", s * 0.03);
            for (let row = 0; row < 12; row++) {                           // scales climbing from the waist
                const y = s * 3.15 + row * s * 0.17;
                for (let x = -s * 1.7 + (row % 2) * s * 0.11; x < s * 1.7; x += s * 0.22) { g.beginPath(); g.arc(x, y, s * 0.12, 0.1, Math.PI - 0.1); g.fillStyle = C.skin[2]; g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.strokeStyle = row % 3 ? C.skin[0] : C.gold[1]; g.lineWidth = 1.5; g.stroke(); }
            }
            weather(g, R, -s * 2.3, s * 0.8, s * 4.6, bottom - s * 0.8, preview ? 60 : 300);
            g.fillStyle = lin(g, 0, s * 2.2, 0, bottom, [[0, "rgba(60,240,230,0)"], [1, night ? "rgba(120,255,235,.55)" : "rgba(150,255,235,.35)"]]); g.fillRect(-s * 2.5, s * 2.2, s * 5, bottom - s * 2.2);      // lit from the abyss
            g.restore();
            g.strokeStyle = INK; g.lineWidth = s * 0.035; g.stroke(body);
            g.strokeStyle = `rgba(${C.rim},.65)`; g.lineWidth = s * 0.018; g.beginPath(); g.moveTo(-s * 0.7, s * 0.95); g.bezierCurveTo(-s * 1.1, s * 1.02, -s * 1.55, s * 1.05, -s * 1.98, s * 1.36); g.moveTo(s * 0.7, s * 0.95); g.bezierCurveTo(s * 1.1, s * 1.02, s * 1.55, s * 1.05, s * 1.98, s * 1.36); g.stroke();
            // the great collar and its gem
            for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? C.glow : goldFill(g, -s, s); g.lineWidth = s * (i === 1 ? 0.045 : 0.13); g.beginPath(); g.ellipse(0, s * 0.62, s * (0.82 + i * 0.17), s * (0.72 + i * 0.17), 0, 0.24, Math.PI - 0.24); g.stroke(); }
            // the arms: upper arm, bent forearm, fist or open hand
            const limb = (pts: number[][], w0: number, w1: number) => {
                const [a, b, c, d] = pts, L = [], Rr = [];
                for (let i = 0; i <= 18; i++) {
                    const u = i / 18, v = 1 - u, x = v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], y = v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1];
                    const dx = 3 * v * v * (b[0] - a[0]) + 6 * v * u * (c[0] - b[0]) + 3 * u * u * (d[0] - c[0]), dy = 3 * v * v * (b[1] - a[1]) + 6 * v * u * (c[1] - b[1]) + 3 * u * u * (d[1] - c[1]), n = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, u) * (1 + 0.14 * Math.sin(u * Math.PI * 2));
                    L.push([x - dy / n * w, y + dx / n * w]); Rr.push([x + dy / n * w, y - dx / n * w]);
                }
                shape(g, [...L, ...Rr.reverse()], lin(g, a[0], a[1] - s * 0.4, d[0], d[1] + s * 0.4, [[0, C.skin[0]], [0.55, C.skin[1]], [1, C.skin[2]]]), s * 0.032);
            };
            for (const k of [-1, 1]) {
                const sh = [k * s * 1.85, s * 1.6], elbow = [k * s * 2.62, s * 2.5], hand = k > 0 ? [s * 2.72, s * 1.38] : [-s * 2.78, s * 1.62];
                limb([sh, [k * s * 2.3, s * 1.7], [k * s * 2.55, s * 2.1], elbow], s * 0.36, s * 0.27);
                limb([elbow, [k * s * 2.8, s * 2.35], [hand[0] + k * s * 0.1, hand[1] + s * 0.55], hand], s * 0.28, s * 0.18);
                for (const f of [0.55, 0.72]) { const x = lerp(elbow[0], hand[0], f) + k * s * 0.05, y = lerp(elbow[1], hand[1], f); g.save(); g.translate(x, y); g.rotate(k > 0 ? 0.1 : -0.2); shape(g, [[-s * 0.27, -s * 0.055], [s * 0.27, -s * 0.055], [s * 0.27, s * 0.055], [-s * 0.27, s * 0.055]], goldFill(g, -s * 0.27, s * 0.27), 1.6); g.restore(); }
                // a pauldron like a great shell
                g.save(); g.translate(k * s * 1.8, s * 1.46); g.rotate(k * 0.5);
                g.beginPath(); g.moveTo(-s * 0.55, s * 0.2);
                for (let i = 0; i < 7; i++) { const a0 = Math.PI + i * Math.PI / 7, a1 = a0 + Math.PI / 7; g.quadraticCurveTo(Math.cos((a0 + a1) / 2) * s * 0.74, Math.sin((a0 + a1) / 2) * s * 0.66 + s * 0.12, Math.cos(a1) * s * 0.58, Math.sin(a1) * s * 0.5 + s * 0.16); }
                g.quadraticCurveTo(0, s * 0.5, -s * 0.55, s * 0.2); g.closePath();
                g.fillStyle = lin(g, 0, -s * 0.45, 0, s * 0.4, [[0, C.gold[0]], [0.55, C.gold[1]], [1, C.gold[2]]]); g.fill(); g.strokeStyle = INK; g.lineWidth = s * 0.03; g.stroke();
                for (let i = 1; i < 7; i++) { const a = Math.PI + i * Math.PI / 7; stroke(g, [[0, s * 0.3], [Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.47 + s * 0.16]], "rgba(90,50,8,.6)", s * 0.022); }
                blob(g, 0, s * 0.26, s * 0.1, s * 0.1, C.glow);
                g.restore();
                if (k < 0) {                                           // the open hand under the pearl
                    g.save(); g.translate(hand[0], hand[1]);
                    path(g, `M${-s * 0.34} ${-s * 0.02}Q${-s * 0.1} ${s * 0.3} ${s * 0.26} ${s * 0.1}L${s * 0.18} ${-s * 0.04}Q${-s * 0.06} ${s * 0.1} ${-s * 0.34} ${-s * 0.02}Z`, skin(-s * 0.35, s * 0.3), s * 0.028);
                    for (const [x, y, a, l] of [[-0.32, -0.02, -1.95, 0.34], [-0.17, 0.03, -1.75, 0.2], [0.2, 0.05, -1.25, 0.24], [0.27, 0.1, -0.7, 0.28]]) { g.strokeStyle = INK; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(x * s, y * s); g.lineTo(x * s + Math.cos(a) * l * s, y * s + Math.sin(a) * l * s); g.stroke(); g.strokeStyle = C.skin[0]; g.lineWidth = s * 0.075; g.stroke(); }
                    g.restore();
                }
            }
            // the trident, and the fist closed round it
            const tx = s * 2.72, top = s * -0.85;
            const shaft = [[tx - s * 0.075, bottom], [tx - s * 0.065, top], [tx + s * 0.065, top], [tx + s * 0.075, bottom]];
            shape(g, shaft, goldFill(g, tx - s * 0.08, tx + s * 0.08), 1.8);
            for (const y of [s * 0.2, s * 0.35, s * 2.3, s * 2.45, -s * 0.4]) shape(g, [[tx - s * 0.12, y], [tx + s * 0.12, y], [tx + s * 0.12, y + s * 0.07], [tx - s * 0.12, y + s * 0.07]], goldFill(g, tx - s * 0.12, tx + s * 0.12), 1.4);
            g.save(); g.translate(tx, top);
            const prong = (k: number) => path(g, `M${k * s * 0.08} ${s * 0.1}C${k * s * 0.62} ${s * 0.08} ${k * s * 0.68} ${-s * 0.32} ${k * s * 0.54} ${-s * 0.78}L${k * s * 0.7} ${-s * 0.7}L${k * s * 0.55} ${-s * 1.2}L${k * s * 0.34} ${-s * 0.72}L${k * s * 0.44} ${-s * 0.74}C${k * s * 0.5} ${-s * 0.36} ${k * s * 0.42} ${-s * 0.13} ${k * s * 0.06} ${-s * 0.12}Z`, goldFill(g, -s * 0.7, s * 0.7), s * 0.028);
            prong(-1); prong(1);
            path(g, `M${-s * 0.08} ${s * 0.1}L${-s * 0.07} ${-s * 1.0}L${-s * 0.2} ${-s * 0.92}L0 ${-s * 1.6}L${s * 0.2} ${-s * 0.92}L${s * 0.07} ${-s * 1.0}L${s * 0.08} ${s * 0.1}Z`, goldFill(g, -s * 0.2, s * 0.2), s * 0.028);
            blob(g, 0, 0, s * 0.17, s * 0.19, goldFill(g, -s * 0.17, s * 0.17)); blob(g, 0, 0, s * 0.09, s * 0.11, C.glow);
            g.restore();
            for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(tx - s * 0.02, s * (1.08 + i * 0.145), s * 0.21, s * 0.082, -0.12, 0, TAU); g.fillStyle = lin(g, tx - s * 0.2, 0, tx + s * 0.2, 0, [[0, C.skin[0]], [1, C.skin[2]]]); g.fill(); g.strokeStyle = INK; g.lineWidth = s * 0.026; g.stroke(); }
            path(g, `M${tx + s * 0.12} ${s * 1.04}Q${tx - s * 0.12} ${s * 0.9} ${tx - s * 0.2} ${s * 1.12}Q${tx - s * 0.04} ${s * 1.06} ${tx + s * 0.1} ${s * 1.2}Z`, C.skin[0], s * 0.024);
        }
        function paintFace(g: CanvasRenderingContext2D, R) {
            const s = king.s;
            g.lineJoin = g.lineCap = "round";
            const head = path(g, `M${-s * 0.62} ${-s * 0.4}C${-s * 0.62} ${-s * 0.95} ${s * 0.62} ${-s * 0.95} ${s * 0.62} ${-s * 0.4}C${s * 0.66} ${s * 0.1} ${s * 0.56} ${s * 0.5} ${s * 0.26} ${s * 0.74}Q0 ${s * 0.86} ${-s * 0.26} ${s * 0.74}C${-s * 0.56} ${s * 0.5} ${-s * 0.66} ${s * 0.1} ${-s * 0.62} ${-s * 0.4}Z`,
                lin(g, -s * 0.65, 0, s * 0.65, 0, [[0, C.skin[2]], [0.24, C.skin[1]], [0.5, C.skin[0]], [0.76, C.skin[1]], [1, C.skin[2]]]), s * 0.032);
            g.save(); g.clip(head);
            for (const k of [-1, 1]) {
                blob(g, k * s * 0.29, -s * 0.18, s * 0.23, s * 0.15, "rgba(4,34,52,.55)", k * -0.12);                     // sockets
                blob(g, k * s * 0.36, s * 0.14, s * 0.18, s * 0.11, `rgba(${C.rim},.28)`, k * -0.5);                        // cheekbones
                path(g, `M${k * s * 0.5} ${s * 0.08}Q${k * s * 0.4} ${s * 0.42} ${k * s * 0.18} ${s * 0.5}L${k * s * 0.62} ${s * 0.5}Z`, "rgba(4,34,52,.32)");
            }
            for (const y of [-0.62, -0.53]) { g.beginPath(); g.moveTo(-s * 0.34, s * y); g.quadraticCurveTo(0, s * (y - 0.07), s * 0.34, s * y); g.strokeStyle = "rgba(4,34,52,.4)"; g.lineWidth = s * 0.018; g.stroke(); }
            weather(g, R, -s * 0.65, -s * 0.9, s * 1.3, s * 1.7, preview ? 30 : 110, false);
            g.restore();
            shape(g, [[-s * 0.065, -s * 0.3], [s * 0.065, -s * 0.3], [s * 0.15, s * 0.18], [0, s * 0.26], [-s * 0.15, s * 0.18]], C.skin[0], s * 0.022);           // the nose
            shape(g, [[0, -s * 0.3], [s * 0.065, -s * 0.3], [s * 0.15, s * 0.18], [0, s * 0.26]], C.skin[1]);
            for (const k of [-1, 1]) {
                path(g, `M${k * s * 0.04} ${-s * 0.28}Q${k * s * 0.24} ${-s * 0.52} ${k * s * 0.68} ${-s * 0.5}Q${k * s * 0.5} ${-s * 0.4} ${k * s * 0.52} ${-s * 0.3}Q${k * s * 0.32} ${-s * 0.36} ${k * s * 0.07} ${-s * 0.2}Z`, lin(g, 0, -s * 0.52, 0, -s * 0.2, [[0, C.beard[0]], [1, C.beard[1]]]), s * 0.022);       // heavy brows
                // the great moustache sweeping out into curls
                path(g, `M${k * s * 0.02} ${s * 0.3}C${k * s * 0.28} ${s * 0.18} ${k * s * 0.52} ${s * 0.4} ${k * s * 0.72} ${s * 0.62}C${k * s * 0.92} ${s * 0.84} ${k * s * 1.14} ${s * 0.72} ${k * s * 1.08} ${s * 0.54}C${k * s * 1.3} ${s * 0.76} ${k * s * 1.04} ${s * 1.12} ${k * s * 0.7} ${s * 0.92}C${k * s * 0.46} ${s * 0.78} ${k * s * 0.3} ${s * 0.52} ${k * s * 0.02} ${s * 0.5}Z`,
                    lin(g, 0, s * 0.2, 0, s * 1.0, [[0, C.beard[0]], [0.6, C.beard[1]], [1, C.beard[2]]]), s * 0.026);
                for (const f of [0, 0.07]) { g.beginPath(); g.moveTo(k * s * 0.08, s * (0.36 + f)); g.bezierCurveTo(k * s * 0.36, s * (0.34 + f), k * s * 0.55, s * (0.7 + f), k * s * 0.94, s * (0.8 + f)); g.strokeStyle = "rgba(20,80,100,.45)"; g.lineWidth = s * 0.016; g.stroke(); }
                // ears like fins
                path(g, `M${k * s * 0.6} ${-s * 0.2}L${k * s * 1.0} ${-s * 0.48}L${k * s * 0.9} ${-s * 0.22}L${k * s * 1.04} ${-s * 0.14}L${k * s * 0.86} ${0}L${k * s * 0.94} ${s * 0.14}L${k * s * 0.58} ${s * 0.16}Z`, lin(g, k * s * 0.58, 0, k * s * 1.04, 0, [[0, C.skin[1]], [1, C.gold[1]]]), s * 0.024);
            }
            path(g, `M${-s * 0.2} ${s * 0.52}Q0 ${s * 0.44} ${s * 0.2} ${s * 0.52}Q0 ${s * 0.6} ${-s * 0.2} ${s * 0.52}Z`, C.skin[2], s * 0.018);
            // the crown: a band of gold, tall points like waves and shells, a blazing gem
            const spikes = [[-0.58, -0.98, -1.34], [-0.34, -1.1, -1.5], [0, -1.18, -1.92], [0.34, -1.1, -1.5], [0.58, -0.98, -1.34]];
            for (const [x, y0, y1] of spikes) {
                const k = Math.sign(x);
                path(g, `M${(x - 0.16) * s} ${-s * 0.74}C${(x - 0.12) * s} ${y0 * s} ${(x - 0.03 + k * 0.06) * s} ${y0 * s} ${(x + k * 0.1) * s} ${y1 * s}C${(x + 0.03 + k * 0.1) * s} ${y0 * s} ${(x + 0.13) * s} ${y0 * s} ${(x + 0.16) * s} ${-s * 0.74}Z`, goldFill(g, (x - 0.18) * s, (x + 0.18) * s), s * 0.026);
                blob(g, (x + k * 0.1) * s, y1 * s, s * 0.05, s * 0.05, C.glow);
            }
            path(g, `M${-s * 0.74} ${-s * 0.6}Q0 ${-s * 1.02} ${s * 0.74} ${-s * 0.6}L${s * 0.72} ${-s * 0.44}Q0 ${-s * 0.82} ${-s * 0.72} ${-s * 0.44}Z`, goldFill(g, -s * 0.74, s * 0.74), s * 0.028);
            for (const x of [-0.46, -0.24, 0.24, 0.46]) blob(g, x * s, -s * (0.735 - x * x * 0.5), s * 0.042, s * 0.042, C.glow);
            path(g, `M0 ${-s * 0.99}L${s * 0.13} ${-s * 0.79}L0 ${-s * 0.6}L${-s * 0.13} ${-s * 0.79}Z`, lin(g, -s * 0.13, -s, s * 0.13, -s * 0.6, [[0, "#ffffff"], [0.5, C.glow], [1, "#1a8ac0"]]), s * 0.024);
        }
        // one lock of hair or beard, waving with the water
        function lock(g: CanvasRenderingContext2D, x: number, y: number, ex: number, ey: number, w: number, bend: number, t: number, ph: number, tone: string) {
            const sw = Math.sin(t * 1.25 + ph) * w * 0.85, sw2 = Math.sin(t * 1.25 + ph + 1.4) * w * 1.25;
            const mx = lerp(x, ex, 0.5) + bend + sw, my = lerp(y, ey, 0.5), tx = ex + sw2, ty = ey + Math.sin(t * 0.9 + ph) * w * 0.4;
            g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w + bend * 0.6, lerp(y, my, 0.6), mx - w * 0.85, my, tx, ty); g.bezierCurveTo(mx + w * 0.85, my + w * 0.4, x + w + bend * 0.6, lerp(y, my, 0.5), x + w, y); g.closePath();
            g.fillStyle = tone; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
            g.beginPath(); g.moveTo(x - w * 0.3, y + w); g.quadraticCurveTo(mx - w * 0.25 + bend * 0.2, my, tx, ty - w * 0.4); g.strokeStyle = `rgba(${C.rim},.55)`; g.lineWidth = 1.2; g.stroke();
        }
        function setup() {
            const R = U.rng(8282), unit = Math.min(W, H), full = Math.min(unit * 0.145, H * 0.135, W * 0.15);
            const s = aside ? full * U.clamp(aside * 1.12 / (full * 6.8), 0.5, 1) : full;
            water = null; abyssY = H * 0.78;
            const floor = abyssY + H * 0.06;
            king = { x: aside ? aside / 2 : W * 0.5, y: floor - (floor - Math.max(H * 0.34, full * 2.55)) * (s / full), s, floor };
            // the ring gate behind him (turned as a whole)
            const gr = s * 2.45;
            gate = layer(gr * 2.3, gr * 2.3, (g: CanvasRenderingContext2D) => {
                g.translate(gr * 1.15, gr * 1.15); g.lineJoin = "round";
                const ring = (r0: number, r1: number, fill: string) => { g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0, 0, TAU, true); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.stroke(); };
                ring(gr * 0.8, gr, rad(g, 0, 0, gr * 0.8, gr, [[0, C.stone[2]], [0.5, C.stone[1]], [1, C.stone[2]]]));
                ring(gr * 0.74, gr * 0.79, C.gold[1]); ring(gr * 1.01, gr * 1.05, C.gold[1]);
                for (let i = 0; i < 24; i++) {
                    g.save(); g.rotate(i / 24 * TAU);
                    stroke(g, [[gr * 0.8, 0], [gr, 0]], INK, 2);
                    g.rotate(TAU / 48); g.translate(gr * 0.9, 0); g.rotate(Math.PI / 2); g.strokeStyle = C.glow; g.lineWidth = 2.4; g.lineCap = "round";
                    const q = gr * 0.045, k = i % 4;
                    g.beginPath();
                    if (k === 0) { g.moveTo(0, q); g.lineTo(0, -q); g.moveTo(-q * 0.8, -q); g.quadraticCurveTo(-q * 0.8, 0, 0, 0); g.quadraticCurveTo(q * 0.8, 0, q * 0.8, -q); }
                    else if (k === 1) { for (const dy of [-0.45, 0.45]) { g.moveTo(-q, dy * q); g.quadraticCurveTo(-q / 2, dy * q - q * 0.55, 0, dy * q); g.quadraticCurveTo(q / 2, dy * q + q * 0.55, q, dy * q); } }
                    else if (k === 2) { g.arc(0, 0, q * 0.75, 0, Math.PI * 1.6); g.moveTo(q * 0.25, 0); g.arc(0, 0, q * 0.25, 0, TAU); }
                    else { g.moveTo(-q, q * 0.7); g.lineTo(0, -q); g.lineTo(q, q * 0.7); g.closePath(); }
                    g.stroke(); g.restore();
                }
                weather(g, R, -gr * 1.05, -gr * 1.05, gr * 2.1, gr * 2.1, preview ? 30 : 160, false);
            });
            // far off: the drowned city climbing both ways from him
            const hz = H * 0.7;
            far = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                for (let row = 0; row < 2; row++) {
                    for (let x = -W * 0.03; x < W * 1.03; x += unit * (0.035 + R() * 0.05)) {
                        const mid2 = Math.abs(x / W - 0.5), h = H * (0.05 + R() * 0.12 + mid2 * 0.26) * (row ? 0.7 : 1), w = unit * (0.02 + R() * 0.035), y = hz + row * H * 0.05, tone = C.far[row];
                        shape(g, [[x - w, y + H * 0.1], [x - w, y - h], [x + w, y - h], [x + w, y + H * 0.1]], tone);
                        const kind = R();
                        if (kind < 0.35) { g.fillStyle = tone; g.beginPath(); g.arc(x, y - h, w * 1.15, Math.PI, TAU); g.fill(); shape(g, [[x - 2, y - h - w], [x, y - h - w * 2.2], [x + 2, y - h - w]], tone); }
                        else if (kind < 0.65) shape(g, [[x - w * 1.3, y - h], [x, y - h - w * 1.3], [x + w * 1.3, y - h]], tone);
                        else for (let q = -1; q <= 1; q++) shape(g, [[x + q * w * 0.7 - w * 0.2, y - h], [x + q * w * 0.7 - w * 0.2, y - h - w * (0.4 + R())], [x + q * w * 0.7 + w * 0.2, y - h - w * (0.4 + R())], [x + q * w * 0.7 + w * 0.2, y - h]], tone);
                        for (let yy = y - h + 8; yy < y - 4; yy += 11) for (let xx = x - w + 4; xx < x + w - 5; xx += 8) if (R() < (night ? 0.2 : 0.09)) { g.fillStyle = C.window; g.globalAlpha = 0.35 + R() * 0.55; g.fillRect(xx, yy, 2.5, 4.5); g.globalAlpha = 1; }
                    }
                }
                g.globalCompositeOperation = "source-atop"; g.fillStyle = lin(g, 0, H * 0.35, 0, hz + H * 0.1, [[0, "rgba(0,0,0,0)"], [1, `rgba(${C.rim},.32)`]]); g.fillRect(-W * 0.05, 0, W * 1.1, H);
            });
            // the temple colonnades at both sides, the sea floor, the mouths of the vents
            vents = [{ x: W * 0.255, w: unit * 0.026 }, { x: W * 0.748, w: unit * 0.03 }, { x: W * 0.035, w: unit * 0.018 }, { x: W * 0.968, w: unit * 0.02 }];
            columns = [];
            back = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                const cw = Math.min(unit * 0.052, W * 0.036);
                for (const k of [0, 1]) {
                    const X = (u: number) => (k ? W - u * W : u * W);
                    // a stepped terrace
                    for (let i = 0; i < 3; i++) shape(g, [[X(-0.06), H * (0.715 + i * 0.04)], [X(0.225 + i * 0.022), H * (0.715 + i * 0.04)], [X(0.235 + i * 0.022), H * (0.757 + i * 0.04)], [X(-0.06), H * (0.757 + i * 0.04)]], lin(g, 0, H * (0.715 + i * 0.04), 0, H * (0.757 + i * 0.04), [[0, C.stone[1]], [1, C.stone[2]]]), 2);
                    // the roof over the outer columns
                    const roof = H * 0.17;
                    column(g, R, X(0.052), H * 0.718, cw * 1.15, H * 0.718 - roof - cw * 0.6, false);
                    column(g, R, X(0.128), H * 0.718, cw * 1.15, H * 0.718 - roof - cw * 0.6, false);
                    column(g, R, X(0.202), H * 0.718, cw, H * (k ? 0.36 : 0.29), true);
                    shape(g, [[X(-0.06), roof], [X(0.165), roof], [X(0.152), roof - H * 0.052], [X(-0.06), roof - H * 0.052]], lin(g, 0, roof - H * 0.05, 0, roof, [[0, C.stone[0]], [1, C.stone[1]]]), 2);
                    for (let u = -0.04; u < 0.14; u += 0.022) { g.fillStyle = C.gold[1]; g.beginPath(); g.arc(X(u), roof - H * 0.026, H * 0.012, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
                    shape(g, [[X(-0.06), roof - H * 0.052], [X(0.152), roof - H * 0.052], [X(0.045), roof - H * 0.14], [X(-0.06), roof - H * 0.165]], lin(g, 0, roof - H * 0.16, 0, roof - H * 0.05, [[0, C.stone[0]], [1, C.stone[2]]]), 2);
                    stroke(g, [[X(0.13), roof - H * 0.062], [X(0.043), roof - H * 0.127], [X(-0.04), roof - H * 0.147]], C.gold[1], 4);
                    columns.push({ x: X(0.09), y: roof - H * 0.09 });
                }
                for (const v of vents) { const y = H * 0.8; shape(g, [[v.x - v.w * 2.6, y + v.w * 2.2], [v.x - v.w * 1.1, y - v.w * 0.5], [v.x + v.w * 1.1, y - v.w * 0.4], [v.x + v.w * 2.7, y + v.w * 2.2]], lin(g, 0, y - v.w, 0, y + v.w * 2, [[0, C.stone[1]], [1, C.stone[2]]]), 2); blob(g, v.x, y - v.w * 0.45, v.w, v.w * 0.32, C.abyss[1]); }
            });
            // broken aqueducts reaching toward him
            const bh = H * 0.2;
            mid = layer(W * 1.1, bh, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                const y = bh * 0.2;
                for (const k of [0, 1]) {
                    const a = k ? king.x + s * 3.35 : W * 0.215, b = k ? W * 0.785 : king.x - s * 3.3, len = b - a;
                    if (len < 40) continue;
                    const n = Math.max(1, Math.round(len / (unit * 0.1))), span = len / n, pier = span * 0.24, pts = [[a, y], [b, y]];
                    if (!k) pts.push([b - 14, y + bh * 0.12], [b - 3, y + bh * 0.24]);
                    pts.push([b - (k ? 0 : 18), y + bh * 0.76]);
                    for (let i = n - 1; i >= 0; i--) {
                        const x0 = a + i * span;
                        pts.push([x0 + span - pier / 2 - 3, y + bh * 0.76], [x0 + span - pier / 2 - 3, y + bh * 0.42]);
                        for (let q = 1; q < 10; q++) { const u = q / 10; pts.push([x0 + span - pier / 2 - u * (span - pier), y + bh * 0.42 - Math.sin(Math.PI * u) * bh * 0.25]); }
                        pts.push([x0 + pier / 2 + 3, y + bh * 0.42], [x0 + pier / 2 + 3, y + bh * 0.76]);
                    }
                    pts.push([a, y + bh * 0.76]);
                    if (k) pts.push([a + 16, y + bh * 0.34], [a + 2, y + bh * 0.2]);
                    shape(g, pts, lin(g, 0, y, 0, y + bh * 0.76, [[0, C.stone[0]], [0.4, C.stone[1]], [1, C.stone[2]]]), 2);
                    g.save(); trace(g, pts); g.clip(); weather(g, R, a, y, len, bh * 0.76, preview ? 15 : 80); g.restore();
                    shape(g, [[a - 3, y - 8], [b + 3, y - 8], [b + 3, y + 3], [a - 3, y + 3]], C.stone[0], 1.6);
                    stroke(g, [[a, y - 3], [b, y - 3]], C.gold[1], 2.5);
                }
            });
            mid.y = H * 0.495;
            chains = [[W * 0.255, H * 0.05, 0.6], [king.x - s * 3.55, H * 0.085, 2.7], [king.x + s * 3.6, H * 0.075, 4.4], [W * 0.745, H * 0.055, 1.6]].map(([x, len, ph]) => ({ x, len, ph }));
            torso = layer(s * 7.2, king.floor - king.y + s * 4.6, (g: CanvasRenderingContext2D) => { g.translate(s * 3.6, s * 3.7); paintTorso(g, R); });
            torso.ax = s * 3.6; torso.ay = s * 3.7;
            face = layer(s * 2.7, s * 3.4, (g: CanvasRenderingContext2D) => { g.translate(s * 1.35, s * 2.05); paintFace(g, R); });
            face.ax = s * 1.35; face.ay = s * 2.05;
            // the pearl of light over his open hand
            orbArt = layer(s * 1.1, s * 1.1, (g: CanvasRenderingContext2D) => {
                g.translate(s * 0.55, s * 0.55); g.lineCap = "round";
                for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.strokeStyle = "rgba(230,255,255,.8)"; g.lineWidth = s * 0.026; g.beginPath(); g.arc(s * 0.07, 0, s * 0.38, -1.2, 0.9); g.stroke(); g.lineWidth = s * 0.012; g.beginPath(); g.arc(0, s * 0.05, s * 0.49, -0.6, 0.4); g.stroke(); }
            });
            // slabs of the fallen floor, drifting over the abyss
            slabArt = Array.from({ length: 4 }, () => layer(220, 100, (g: CanvasRenderingContext2D) => {
                const top = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU + 0.3; return [110 + Math.cos(a) * (74 + R() * 28), 34 + Math.sin(a) * (17 + R() * 9)]; });
                shape(g, [...top.filter(p => p[1] >= 30).sort((a, b) => b[0] - a[0]), [24, 40], [70, 80 + R() * 14], [140, 74 + R() * 16], [196, 40]], lin(g, 0, 40, 0, 96, [[0, C.stone[2]], [1, C.abyss[2]]]), 2);
                shape(g, top, lin(g, 0, 14, 0, 58, [[0, C.stone[0]], [1, C.stone[1]]]), 2.5);
                g.save(); trace(g, top); g.clip();
                for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? C.glow : C.gold[1]; g.lineWidth = 2.5; g.beginPath(); g.ellipse(110, 34, 26 + i * 22, 7 + i * 6, 0, 0, TAU); g.stroke(); }
                for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke(g, [[110 + Math.cos(a) * 26, 34 + Math.sin(a) * 7], [110 + Math.cos(a) * 110, 34 + Math.sin(a) * 30]], "rgba(8,48,66,.4)", 1.4); }
                weather(g, R, 14, 10, 190, 50, 30, false);
                g.restore();
            }));
            const slot = [[0.2, 0.84, 0.75], [0.35, 0.81, 0.5], [0.66, 0.815, 0.55], [0.81, 0.855, 0.8], [0.38, 0.925, 0.95], [0.6, 0.945, 1.1], [0.5, 0.995, 0.8], [0.29, 0.975, 0.6]];
            slabs = (preview ? slot.slice(0, 5) : slot).map(([x, y, k], i) => ({ x, y, k, art: i % 4, ph: R() * TAU }));
            // the near frame: rock, coral, crystal, clams, gold, fallen drums
            front = layer(W * 1.1, H, (g: CanvasRenderingContext2D) => {
                g.translate(W * 0.05, 0);
                for (const k of [0, 1]) {
                    const X = (u: number) => (k ? W - u * W : u * W);
                    for (const [u, y, q, c] of [[0.02, 0.9, 0.06, k], [0.088, 0.935, 0.045, 1 - k + 1], [0.205, 1.0, 0.038, k ? 0 : 2], [0.15, 0.98, 0.026, 1]]) coral(g, R, X(u), H * y, unit * q, C.coral[c % 3]);
                    const rock = [[X(-0.06), H * 0.865], [X(0.035), H * 0.885], [X(0.075), H * 0.935], [X(0.13), H * 0.945], [X(0.18), H * 0.985], [X(0.27), H * 1.02], [X(0.27), H + 30], [X(-0.06), H + 30]];
                    shape(g, rock, lin(g, 0, H * 0.86, 0, H, [[0, C.stone[2]], [1, night ? "#04101e" : "#123e58"]]));
                    g.save(); trace(g, rock); g.clip(); weather(g, R, k ? W * 0.72 : -W * 0.05, H * 0.86, W * 0.34, H * 0.16, preview ? 20 : 90); g.restore();
                    stroke(g, rock.slice(0, 6), `rgba(${C.rim},.6)`, 2);
                    crystal(g, X(0.052), H * 0.96, unit * (k ? 0.1 : 0.12), R);
                }
                clam(g, W * 0.165, H * 0.94, unit * 0.062); clam(g, W * 0.795, H * 0.985, unit * 0.04);
                treasure(g, R, W * 0.855, H * 0.945, unit * 0.082); treasure(g, R, W * 0.11, H * 0.99, unit * 0.055);
                for (const [x, y, d, a] of [[0.74, 0.97, 0.042, -0.24], [0.255, 0.995, 0.03, 0.2]]) {
                    g.save(); g.translate(W * x, H * y); g.rotate(a); const q = unit * d;
                    shape(g, [[-q, -q * 0.5], [q, -q * 0.5], [q, q * 0.5], [-q, q * 0.5]], lin(g, 0, -q / 2, 0, q / 2, [[0, C.stone[0]], [1, C.stone[2]]]), 2);
                    for (const f of [-0.28, 0, 0.28]) stroke(g, [[-q, f * q], [q, f * q]], "rgba(8,48,66,.45)", 1.4);
                    g.beginPath(); g.ellipse(q, 0, q * 0.22, q * 0.5, 0, 0, TAU); g.fillStyle = C.stone[1]; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
                    g.restore();
                }
            });
            whaleArt = layer(420, 150, (g: CanvasRenderingContext2D) => {
                path(g, "M10 78C60 30 180 22 270 56C310 70 340 70 366 52C372 32 392 22 414 20C400 40 398 56 402 66C408 78 412 92 416 108C396 100 380 92 368 76C340 92 300 106 240 110C150 124 50 112 10 78Z", night ? "#2a6a90" : "#2c86ac");
                path(g, "M150 104Q170 148 230 144Q196 130 196 106Z", night ? "#245c80" : "#26769c");
                for (let i = 0; i < 9; i++) stroke(g, [[24 + i * 7, 86 + i * 2], [90 + i * 13, 100 + i * 1.4]], "rgba(200,245,255,.28)", 1.6);
                blob(g, 62, 70, 4, 3, "#e8ffff");
            });
            kelp = Array.from({ length: preview ? 8 : 18 }, (_, i) => { const side = i % 2; return { x: W * (side ? 1 - R() * 0.24 : R() * 0.24), y: H * (0.9 + R() * 0.12), h: H * (0.14 + R() * 0.26), w: 4 + R() * 7, ph: R() * TAU, tone: i % 3 ? 0 : 1 }; });
            fish = Array.from({ length: preview ? 2 : lite() ? 3 : 5 }, (_, i) => ({ x: R() * W, y: H * (0.1 + R() * 0.5), v: (i % 2 ? -1 : 1) * (18 + R() * 30), n: 7 + Math.floor(R() * 10), s: 2.5 + R() * 3.5, ph: R() * TAU, c: i % 3 }));
            jellies = Array.from({ length: preview ? 2 : lite() ? 3 : 6 }, (_, i) => ({ x: W * (i % 2 ? 0.68 + R() * 0.28 : 0.04 + R() * 0.28), y: R() * H * 0.8, r: unit * (0.016 + R() * 0.022), v: 7 + R() * 11, ph: R() * TAU, c: ["#e29aff", "#8ff4ff", "#ff9ad0"][i % 3] }));
            snow = Array.from({ length: preview ? 20 : lite() ? 40 : 95 }, () => ({ x: R() * W, y: R() * H, v: 4 + R() * 12, s: 0.8 + R() * 1.8, ph: R() * TAU }));
            bubbles = vents.flatMap((v, i) => Array.from({ length: preview ? 8 : lite() ? 14 : i < 2 ? 34 : 22 }, () => ({ vent: i, u: R(), v: 0.09 + R() * 0.1, r: 1.5 + R() * R() * 7, ph: R() * TAU })));
        }
        setup();
        function drawBubble(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
            g.strokeStyle = `rgba(224,255,255,${a.toFixed(2)})`; g.lineWidth = Math.max(1, r * 0.18); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
            g.fillStyle = `rgba(255,255,255,${(a * 0.85).toFixed(2)})`; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.24, 0, TAU); g.fill();
        }
        function makeBolt(x0: number, y0: number, x1: number, y1: number) {
            const pts = [[x0, y0]];
            for (let i = 1; i <= 9; i++) { const u = i / 9; pts.push([lerp(x0, x1, u) + (i < 9 ? U.rand(-24, 24) : 0), lerp(y0, y1, u) + (i < 9 ? U.rand(-24, 24) : 0)]); }
            return { pts, age: 0 };
        }

        return {
            resize(w: number, h: number) { W = w; H = h; setup(); },
            draw(g: CanvasRenderingContext2D, t: number, dt: number, inp) {
                if ((inp.stage || 0) !== aside) { aside = inp.stage || 0; setup(); }
                const px = inp.px || 0, py = inp.py || 0, unit = Math.min(W, H), s = king.s, pulse = 0.75 + 0.25 * Math.sin(t * 1.5);
                if (!preview && t > nextStrike) {
                    strike = t; nextStrike = t + 10 + Math.random() * 6;
                    const tx = king.x + s * 2.72, ty = king.y - s * 2.3;
                    bolts = [makeBolt(tx, ty, tx + U.rand(60, 260), H * U.rand(0.02, 0.4)), makeBolt(tx, ty, W * U.rand(0.55, 0.8), -20), makeBolt(tx, ty, W * U.rand(0.1, 0.4), H * U.rand(0.02, 0.2)), makeBolt(tx, ty, tx + U.rand(80, 300), H * U.rand(0.45, 0.7))];
                }
                const st = Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - strike) / 2.2)) * Math.PI));
                if (!water) water = lin(g, 0, 0, 0, H, [[0, C.water[0]], [0.28, C.water[1]], [0.62, C.water[2]], [1, C.water[3]]]);
                g.fillStyle = water; g.fillRect(0, 0, W, H);
                // the surface far above, and the light falling from it behind him
                g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
                for (let i = 0; i < (preview ? 14 : 34); i++) {
                    const y = H * 0.008 + (i % 5) * H * 0.016, x = ((i * 173.3 + t * (9 + (i % 4) * 5)) % (W + 240)) - 120, w = 30 + (i % 7) * 12;
                    g.strokeStyle = `rgba(${C.ray},${(0.1 + 0.08 * Math.sin(t * 1.4 + i)).toFixed(3)})`; g.lineWidth = 2 + (i % 3);
                    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w / 2, y + 9 * Math.sin(t + i), x, y); g.quadraticCurveTo(x + w / 2, y - 9 * Math.sin(t + i), x + w, y); g.stroke();
                }
                g.translate(king.x, -H * 0.2);
                for (let i = 0; i < 11; i++) {
                    const a = (i - 5) * 0.15 + Math.sin(t * 0.23 + i * 1.9) * 0.035;
                    g.save(); g.rotate(a); g.fillStyle = `rgba(${C.ray},${((night ? 0.035 : 0.06) + 0.028 * Math.sin(t * 0.7 + i * 2.3) + st * 0.03).toFixed(3)})`;
                    g.beginPath(); g.moveTo(-6, 0); g.lineTo(-W * 0.028, H * 1.15); g.lineTo(W * 0.028, H * 1.15); g.lineTo(6, 0); g.closePath(); g.fill(); g.restore();
                }
                g.restore();
                const hx = king.x - px * 15, hy = king.y - py * 6 + Math.sin(t * 0.7) * s * 0.035;
                // the ring gate turning behind him
                {
                    const x = king.x - px * 6, y = king.y - py * 3 + s * 0.1;
                    Worlds.glow(g, x, y, s * 4.4, C.glow, (night ? 0.42 : 0.3) * (0.85 + 0.15 * pulse) + st * 0.25);
                    g.save(); g.translate(x, y); g.rotate(t * 0.045 + st * 0.5); g.drawImage(gate, -gate.width / 2, -gate.height / 2); g.restore();
                    for (let i = 0; i < 6; i++) { const a = t * 0.045 + st * 0.5 + i * TAU / 6 + TAU / 48; Worlds.glow(g, x + Math.cos(a) * s * 2.2, y + Math.sin(a) * s * 2.2, s * 0.4, C.glow, 0.35 + 0.35 * Math.max(0, Math.sin(t * 1.8 - i)) + st * 0.3); }
                }
                // a whale passing far off
                nextWhale -= dt;
                if (!whale && nextWhale <= 0) { const dir = Math.random() < 0.5 ? 1 : -1; whale = { x: dir > 0 ? -420 : W + 420, y: H * U.rand(0.07, 0.3), dir, k: U.rand(0.75, 1.15) }; }
                if (whale) {
                    whale.x += whale.dir * 46 * dt;
                    g.save(); g.translate(whale.x, whale.y + Math.sin(t * 0.8) * 8); g.scale(-whale.dir * whale.k, whale.k); g.globalAlpha = 0.72; g.drawImage(whaleArt, -210, -75); g.restore();
                    if (whale.x < -480 || whale.x > W + 480) { whale = null; nextWhale = U.rand(14, 24); }
                }
                g.drawImage(far, -W * 0.05 - px * 8, -py * 4);
                // schools of fish
                for (const f of fish) {
                    f.x += f.v * dt; if (f.x > W + 160) f.x = -160; if (f.x < -160) f.x = W + 160;
                    g.fillStyle = ["#fff0b0", "#d8ffff", "#ffc4d8"][f.c]; g.globalAlpha = night ? 0.65 : 0.9;
                    for (let i = 0; i < f.n; i++) {
                        const x = f.x - Math.sign(f.v) * (i % 4) * f.s * 5 + Math.sin(i * 7.7) * f.s * 6, y = f.y + Math.sin(i * 4.3) * f.s * 7 + Math.sin(t * 2.4 + f.ph + i) * 3, d = Math.sign(f.v), wag = Math.sin(t * 11 + i * 2) * f.s * 0.35;
                        g.beginPath(); g.ellipse(x, y, f.s * 1.25, f.s * 0.55, 0, 0, TAU); g.fill();
                        g.beginPath(); g.moveTo(x - d * f.s, y); g.lineTo(x - d * f.s * 2.2, y - f.s * 0.7 + wag); g.lineTo(x - d * f.s * 2.2, y + f.s * 0.7 + wag); g.closePath(); g.fill();
                    }
                    g.globalAlpha = 1;
                }
                const bx = -px * 15, by = -py * 6;
                g.drawImage(back, -W * 0.05 + bx, by);
                for (const c of columns) Worlds.glow(g, c.x + bx, c.y + by, unit * 0.075, C.glow, 0.35 + 0.2 * Math.sin(t * 1.3 + c.x));
                const mx = -px * 20, my = mid.y - py * 8;
                g.drawImage(mid, -W * 0.05 + mx, my);
                for (const c of chains) {
                    const x = c.x + mx, deck = my + H * 0.2 * 0.2 + 3, sw = Math.sin(t * 0.75 + c.ph) * 8;
                    g.strokeStyle = C.gold[2]; g.lineWidth = 2;
                    for (let q = 0; q < c.len; q += 9) { g.beginPath(); g.ellipse(x + sw * q / c.len, deck + q, (q / 9) % 2 ? 1.4 : 3.2, 5, 0, 0, TAU); g.stroke(); }
                    const lx = x + sw, yy = deck + c.len + 8, f = 0.7 + 0.3 * Math.sin(t * 2.2 + c.ph);
                    Worlds.glow(g, lx, yy, unit * 0.08, C.glow, 0.75 * f);
                    blob(g, lx, yy, 9, 9, "#f4ffff");
                    g.strokeStyle = C.gold[1]; g.lineWidth = 3; g.beginPath(); g.arc(lx, yy, 12, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.arc(lx, yy, 12, Math.PI + 0.7, TAU - 0.7); g.stroke();
                }
                // ---- the sea king ----
                if (!(opts.bare || inp.bare)) {
                Worlds.glow(g, hx, king.floor, s * 4.2, C.abyss[1], (night ? 0.6 : 0.34) + st * 0.2);
                // his hair, streaming behind
                const tones = [lin(g, 0, hy - s, 0, hy + s * 2, [[0, C.beard[1]], [1, C.beard[2]]]), lin(g, 0, hy, 0, hy + s * 3, [[0, C.beard[0]], [0.6, C.beard[1]], [1, C.beard[2]]])];
                for (const k of [-1, 1]) for (let i = 0; i < 6; i++) lock(g, hx + k * s * (0.36 + i * 0.045), hy - s * (0.62 - i * 0.14), hx + k * s * (1.85 - i * 0.12 + (i % 2) * 0.22), hy - s * 0.15 + i * s * 0.36, s * 0.14, k * s * 0.55, t, i * 1.1 + k * 2, tones[0]);
                g.drawImage(torso, hx - torso.ax, hy - torso.ay);
                // eyes, gems and the trident alive
                // the beard
                for (const [ox, oy, ex, ey, w, bend] of [[-0.46, 0.3, -1.12, 1.75, 0.17, -0.2], [0.46, 0.3, 1.12, 1.75, 0.17, 0.2], [-0.38, 0.46, -0.78, 2.3, 0.18, -0.12], [0.38, 0.46, 0.78, 2.3, 0.18, 0.12], [-0.22, 0.56, -0.44, 2.72, 0.2, -0.06], [0.22, 0.56, 0.44, 2.72, 0.2, 0.06], [0, 0.6, 0, 3.05, 0.24, 0],
                    [-0.3, 0.52, -0.52, 1.7, 0.13, 0.1], [0.3, 0.52, 0.52, 1.7, 0.13, -0.1], [-0.1, 0.62, -0.18, 2.15, 0.14, 0.08], [0.1, 0.62, 0.18, 2.15, 0.14, -0.08]])
                    lock(g, hx + ox * s, hy + oy * s, hx + ex * s, hy + ey * s, w * s, bend * s, t, ox * 7 + ey, tones[1]);
                g.drawImage(face, hx - face.ax, hy - face.ay);
                for (const k of [-1, 1]) {
                    const x = hx + k * s * 0.28, y = hy - s * 0.18, f = pulse * (0.9 + 0.1 * Math.sin(t * 7 + k)) + st * 0.5;
                    Worlds.glow(g, x, y, s * (0.46 + st * 0.35), C.glow, Math.min(1, 0.85 * f));
                    g.fillStyle = "#f6ffff"; g.beginPath(); g.ellipse(x, y, s * 0.135, s * 0.052 * (1 + st * 0.35), k * -0.2, 0, TAU); g.fill();
                }
                Worlds.glow(g, hx, hy - s * 0.79, s * 0.42, C.glow, 0.55 + 0.3 * pulse + st * 0.15);
                Worlds.glint(g, hx, hy - s * 0.79, s * 0.32, 0.4 + 0.5 * Math.max(0, Math.sin(t * 0.9)) + st * 0.1, "#ffffff");
                Worlds.glow(g, hx, hy + s * 1.54, s * 0.5, C.glow, 0.35 + 0.2 * pulse);
                {   // the pearl over his hand
                    const ox = hx - s * 2.8, oy = hy + s * 0.92 + Math.sin(t * 1.4) * s * 0.07;
                    Worlds.glow(g, ox, oy, s * (1.15 + st * 0.5), C.glow, 0.75 + 0.15 * pulse);
                    blob(g, ox, oy, s * 0.24, s * 0.24, rad(g, ox - s * 0.08, oy - s * 0.08, 1, s * 0.27, [[0, "#ffffff"], [0.6, "#c8ffff"], [1, "#3ac8dc"]]));
                    g.save(); g.translate(ox, oy); g.rotate(t * (1.1 + st * 3)); g.drawImage(orbArt, -orbArt.width / 2, -orbArt.height / 2); g.restore();
                    for (let i = 0; i < 5; i++) { const a = t * 1.7 + i * TAU / 5; blob(g, ox + Math.cos(a) * s * 0.52, oy + Math.sin(a) * s * 0.2, s * 0.028, s * 0.028, "#ffffff"); }
                }
                {   // light on the trident's points; the strike
                    const tx = hx + s * 2.72, ty = hy - s * 2.4;
                    Worlds.glow(g, tx, hy - s * 0.85, s * 0.5, C.glow, 0.6 + st * 0.3);
                    Worlds.glow(g, tx, ty, s * (0.55 + st * 1.6), C.glow, 0.55 + 0.25 * Math.sin(t * 3.1) + st * 0.4);
                    for (const [dx, dy] of [[0, 0], [-0.55, 0.4], [0.55, 0.4]]) Worlds.glint(g, tx + dx * s, ty + dy * s, s * (0.22 + st * 0.3), 0.35 + 0.5 * Math.max(0, Math.sin(t * 2.2 + dx * 5)) + st * 0.15, "#ffffff");
                    if (st > 0) for (let i = 0; i < 3; i++) { const k = ((t - strike) * 0.8 + i * 0.2) % 1; g.strokeStyle = `rgba(220,255,255,${(0.55 * st * (1 - k)).toFixed(3)})`; g.lineWidth = 2 + 6 * (1 - k); g.beginPath(); g.arc(tx, ty + s * 0.5, s * (0.4 + k * 4), 0, TAU); g.stroke(); }
                }
                if (bolts.length) {
                    g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.lineCap = "round";
                    bolts = bolts.filter(b => { b.age += dt; const k = 1 - b.age / 0.7; if (k <= 0) return false; const flick = Math.sin(b.age * 60 + b.pts[9][0]) > -0.35 ? 1 : 0.35; g.globalAlpha = k * flick; stroke(g, b.pts, "rgba(110,230,255,.45)", 9); stroke(g, b.pts, "#ffffff", 2.4); Worlds.glow(g, b.pts[9][0], b.pts[9][1], 36, C.glow, 0.6); return true; });
                    g.restore();
                }
                }
                // columns of bubbles pouring up from the vents
                for (const v of vents) Worlds.glow(g, v.x + bx, H * 0.79 + by, v.w * 4.5, C.abyss[1], 0.55 + st * 0.35);
                for (const b of bubbles) {
                    const v = vents[b.vent];
                    b.u += b.v * dt * (1 + st * 1.8); if (b.u > 1) b.u -= 1;
                    const y = H * 0.79 - b.u * H * 0.86, x = v.x + Math.sin(t * 2.1 + b.ph + b.u * 11) * v.w * (0.35 + b.u * 1.5);
                    drawBubble(g, x + bx, y + by, b.r * (0.55 + b.u * 0.7), 0.9 - b.u * 0.45);
                }
                // jellyfish
                for (const j of jellies) {
                    j.y -= j.v * dt * (0.5 + Math.max(0, Math.sin(t * 2 + j.ph))); if (j.y < -j.r * 5) j.y = H * 0.82;
                    const x = j.x + Math.sin(t * 0.5 + j.ph) * 20 - px * 18, k = 1 + Math.sin(t * 2 + j.ph) * 0.17;
                    Worlds.glow(g, x, j.y, j.r * 3.4, j.c, night ? 0.6 : 0.35);
                    g.fillStyle = j.c; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, j.y, j.r * k, j.r * 0.85 / k, 0, Math.PI, TAU); g.quadraticCurveTo(x, j.y + j.r * 0.4, x - j.r * k, j.y); g.fill();
                    g.strokeStyle = j.c; g.lineWidth = 1.6;
                    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * j.r * 0.27, j.y + 2); for (let q = 1; q <= 4; q++) g.lineTo(x + i * j.r * 0.27 + Math.sin(t * 3 + j.ph + q + i) * 4, j.y + q * j.r * 0.55); g.stroke(); }
                    g.globalAlpha = 1;
                }
                // ---- the abyss he rises from, and the floor's slabs drifting over it ----
                const ay = abyssY - py * 7;
                g.beginPath(); g.moveTo(-10, ay + H * 0.03);
                for (let i = 0; i <= 24; i++) { const x = i / 24 * (W + 20) - 10, y = ay + H * 0.028 * Math.pow(Math.abs(i / 24 - 0.5) * 2, 2) + Math.sin(t * 1.6 + i * 1.1) * 3.5; g.lineTo(x, y); }
                g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.closePath();
                g.fillStyle = lin(g, 0, ay, 0, H, [[0, C.abyss[1]], [0.14, C.abyss[2]], [0.48, C.abyss[3]], [1, C.abyss[4]]]); g.fill();
                g.save(); g.globalCompositeOperation = "lighter";
                Worlds.glow(g, hx, ay + H * 0.015, s * 3.6, C.abyss[1], (night ? 0.7 : 0.32) + 0.2 * pulse);
                g.lineCap = "round";
                for (let i = 0; i < (preview ? 8 : 26); i++) {
                    const d = (i * 0.618) % 1, y = ay + 8 + d * d * (H - ay), w = 22 + d * 100, x = ((i * 241.3 + t * (8 + d * 26) + Math.sin(t * 0.8 + i) * 22) % (W + 240)) - 120;
                    g.strokeStyle = `rgba(170,255,250,${(0.22 + 0.18 * Math.sin(t * 1.9 + i)).toFixed(3)})`; g.lineWidth = 1 + d * 3;
                    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.35, y - 5 - d * 5, x, y); g.quadraticCurveTo(x + w * 0.35, y + 5 + d * 5, x + w, y); g.stroke();
                }
                for (let i = 0; i < 5; i++) { const k = (t * 0.34 + i / 5) % 1; g.strokeStyle = `rgba(200,255,250,${(0.4 * (1 - k)).toFixed(3)})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(hx, ay + H * 0.055, s * (1.5 + k * 3.4), H * (0.016 + k * 0.075), 0, 0, TAU); g.stroke(); }
                g.restore();
                for (const sl of slabs) {
                    const w = unit * 0.17 * sl.k, h = w * 100 / 220, x = W * sl.x + Math.sin(t * 0.28 + sl.ph) * 18 - px * (14 + sl.k * 18), y = H * sl.y + Math.sin(t * 0.9 + sl.ph) * 6 * sl.k - py * 9;
                    Worlds.glow(g, x, y + h * 0.35, w * 0.7, C.abyss[1], 0.45);
                    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.55 + sl.ph) * 0.045); g.drawImage(slabArt[sl.art], -w / 2, -h * 0.34, w, h); g.restore();
                }
                // the near frame and the weed in front of it
                const fx = -px * 32, fy = -py * 12;
                for (const k of kelp) {
                    g.strokeStyle = C.weed[k.tone]; g.lineCap = "round";
                    const pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [k.x + fx + Math.sin(t * 1.1 + k.ph + u * 3.4) * 20 * u, k.y + fy - k.h * u]; });
                    g.lineWidth = k.w; trace(g, pts); g.stroke();
                    g.fillStyle = C.weed[k.tone];
                    for (let i = 2; i < 9; i += 1) { const [x, y] = pts[i], d = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(x + d * k.w * 1.4, y, k.w * 1.5, k.w * 0.5, d * -0.55 + Math.sin(t * 1.5 + i + k.ph) * 0.25, 0, TAU); g.fill(); }
                }
                g.drawImage(front, -W * 0.05 + fx, fy);
                for (const [cx, cy, r, ph] of [[0.052, 0.9, 0.17, 0], [0.948, 0.91, 0.15, 2.4]]) Worlds.glow(g, W * cx + fx, H * cy + fy, unit * r, C.glow, (night ? 0.55 : 0.35) * (0.7 + 0.3 * Math.sin(t + ph)));
                for (const [cx, cy, r] of [[0.165, 0.935, 0.06], [0.795, 0.982, 0.04]]) { Worlds.glow(g, W * cx + fx, H * cy + fy, unit * r * 1.5, "#ffffff", 0.45 + 0.25 * pulse); }
                for (const [cx, cy, ph] of [[0.055, 0.82, 0.4], [0.945, 0.84, 2.2], [0.855, 0.915, 4.1], [0.11, 0.97, 1.3], [0.165, 0.915, 3.2]]) { const k = Math.sin(t * 1.2 + ph * 2.3); if (k > 0.72) Worlds.glint(g, W * cx + fx, H * cy + fy, unit * 0.025, (k - 0.72) * 3.6, "#ffffff"); }
                // marine snow, and loose bubbles near the glass
                for (const q of snow) {
                    q.y += q.v * dt; if (q.y > H + 5) { q.y = -5; q.x = Math.random() * W; }
                    g.fillStyle = "rgba(225,255,250,.55)"; g.fillRect(q.x + Math.sin(t * 0.6 + q.ph) * 13 - px * 22, q.y, q.s, q.s);
                }
                if (st > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(120,230,255,${(0.09 * st).toFixed(3)})`; g.fillRect(0, 0, W, H); g.restore(); }
            }
        };
    };
})();
