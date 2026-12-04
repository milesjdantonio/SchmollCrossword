// The secret worlds' backgrounds, part one: the Great Hollow and Atlantis. Each scene draws its still parts once into
// offscreen canvases (layers that shift with the pointer for depth) and animates the rest. scene(W, H, opts) returns
// { draw(g, t, dt, input), resize(W, H) } like every world's background (see worlds.js).
const SecretScenes = window.SecretScenes || (window.SecretScenes = {});
(() => {
    const TAU = Math.PI * 2;
    const lerp = (a, b, k) => a + (b - a) * k;
    const lite = () => U.motion() === "lite";
    const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const rad = (g, x, y, r0, r1, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const layer = (w, h, fn) => { const c = Worlds.canvas(w, h); fn(c.getContext("2d")); return c; };
    SecretScenes.kit = { TAU, lerp, lite, lin, rad, layer };

    // =============================================================================================================
    // The Great Hollow: the inside of the oldest oak, a cathedral of bark rising to a hole of sky. Light pours down
    // onto the Giant Squirrel's hoard (acorns heaped with stolen letter tiles and pages); bracket fungi climb the walls
    // in a spiral, glowing; glow-worm threads hang from above; fireflies, falling leaves, eyes in the knotholes.
    // =============================================================================================================
    SecretScenes.hollow = function (W, H, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        const C = night
            ? { deep: "#0b0503", wallIn: "#5a3518", wallOut: "#160a04", grain: "rgba(0,0,0,.26)", ridge: "rgba(200,120,60,.16)", rim: "rgba(255,190,120,.4)", skyTop: "#0a1838", skyBot: "#27497e",
                beam: "170,200,255", fungus: ["#7dffd4", "#9ff0ff", "#ffd36b"], shelf: ["#6b4422", "#3e2412"], fly: "#d4ff7a", leaf: ["#a8492a", "#c8681c", "#e3a35a", "#6b8f3a"], nut: ["#7a4a24", "#3e2614"], tile: "#e8c66a", tileInk: "#3a2210" }
            : { deep: "#6a4422", wallIn: "#f0cf9a", wallOut: "#a0703e", grain: "rgba(90,50,15,.18)", ridge: "rgba(255,240,210,.35)", rim: "rgba(255,236,190,.65)", skyTop: "#6fbcff", skyBot: "#dff3ff",
                beam: "255,238,190", fungus: ["#ffefa8", "#ffd27a", "#fff6d8"], shelf: ["#c8955a", "#7a5230"], fly: "#fff2b0", leaf: ["#7bbf4a", "#c8a03a", "#e3a35a", "#5c8f3a"], nut: ["#b9773e", "#6e4429"], tile: "#ffe08a", tileInk: "#4a2e14" };
        let walls, holes, far, shelves, fungi, knots, threads, hoard, glints, motes, flies, leaves, drops = [], nextDrop = preview ? 999 : 4, sap = [], beam = null, skyFill = null;

        function ellipsePath(cx, cy, rx, ry, R, jag) {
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
            walls = holes.map((h, d) => layer(W, H, g => {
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
            hoard = layer(hw, hh, g => {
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
        function lerp01(a, b, k) {                                    // mix two #rrggbb colours
            const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b);
            return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join("");
        }
        function newLeaf(R = Math.random, initial = false) {
            const far = holes.far;
            return { x: far.cx + (R() - 0.5) * far.rx * 2, y: initial ? R() * H : far.cy, vy: 22 + R() * 26, ph: R() * TAU, sw: 0.8 + R() * 1.2, s: 4 + R() * 6, c: Math.floor(R() * 4), spin: 1.5 + R() * 2.5 };
        }
        setup();

        function drawShelf(g, sh) {
            const { x, y, s, side } = sh;
            g.save(); g.translate(x, y); g.scale(side, 1);
            g.fillStyle = C.shelf[1]; g.beginPath(); g.ellipse(-s * 0.3, s * 0.08, s * 0.95, s * 0.3, 0, 0, Math.PI); g.fill();
            g.fillStyle = C.shelf[0]; g.beginPath(); g.ellipse(-s * 0.3, 0, s, s * 0.32, 0, Math.PI, TAU); g.lineTo(s * 0.7, s * 0.04); g.ellipse(-s * 0.3, 0, s, s * 0.12, 0, 0, Math.PI); g.fill();
            g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.2;
            for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(-s * 0.3, 0, s * (1 - i * 0.2), s * (0.32 - i * 0.06), 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
            g.restore();
        }

        return {
            resize(w, h) { W = w; H = h; setup(); },
            draw(g, t, dt, inp) {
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
                if (!preview && sap.length < 6 && Math.random() < dt * 0.5 && shelves.length) { const sh = U.pick(shelves); sap.push({ x: sh.x + sh.side * sh.s * 0.6, y: sh.y + sh.s * 0.1, d: sh.d, v: 0, grow: 0 }); }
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
    // Atlantis: the city below the reef. Caustic light rippling down from the surface far above, rays turning slowly;
    // a far skyline of domes and towers with lit windows and a colossal statue of the sea king, his trident raised; the
    // great temple in front with a crystal at its peak that pulses with the city's heart; a broken arch; schools of
    // fish, a manta gliding, glowing jellyfish, kelp, coral, bubbles and marine snow.
    // =============================================================================================================
    SecretScenes.atlantis = function (W, H, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        const C = night
            ? { top: "#0a3a5e", mid: "#052440", bot: "#020c1c", caustic: "140,225,255", ray: "120,200,255", far: "#0c3a5e", far2: "#0a2d4c", mid1: "#14527c", mid2: "#0d3a5c", trim: "#e8c66a", win: "#ffe9a3", crystal: "#7fe8ff",
                coral: ["#ff6a8a", "#ff9a5a", "#c060e0", "#ffd36b"], kelp: ["#1f7a52", "#2f9e6b"], sand: ["#1a3a4a", "#0c2030"], fish: "#cfe8f5", glow: true }
            : { top: "#7fe2f2", mid: "#2a9ccc", bot: "#0e5486", caustic: "255,255,255", ray: "255,255,230", far: "#5ab4d4", far2: "#4aa2c6", mid1: "#e6f2f0", mid2: "#a8cfd6", trim: "#d9a93a", win: "#fff6d8", crystal: "#bff4ff",
                coral: ["#ff7a8a", "#ffa86a", "#d07ae8", "#ffe07a"], kelp: ["#2f9e6b", "#4fbf7b"], sand: ["#e9d6a8", "#c9b080"], fish: "#ffffff", glow: false };
        let water, farCity, floorArt, temple, arch, reef, crystalAt, kelp, schools, jellies, bubbles, snow, manta = null, nextManta = preview ? 999 : 8, rays = null;

        function setup() {
            const R = U.rng(7171), unit = Math.min(W, H), horizon = H * 0.64;
            water = null; rays = null;
            const INK = night ? "rgba(2,10,24,.8)" : "rgba(22,78,104,.65)";
            const shade = a => (night ? `rgba(0,6,20,${a})` : `rgba(20,86,120,${a})`);
            const light = a => (night ? `rgba(140,215,255,${a * 0.55})` : `rgba(255,255,255,${a})`);
            const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
            const shape = (g, pts, style, ink = 0, c = INK) => { trace(g, pts); g.closePath(); g.fillStyle = style; g.fill(); if (ink) { g.strokeStyle = c; g.lineWidth = ink; g.stroke(); } };
            const stroke = (g, pts, c, w) => { trace(g, pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
            const box = (g, x, y, w, h, style, ink = 0, c = INK) => { g.fillStyle = style; g.fillRect(x, y, w, h); if (ink) { g.strokeStyle = c; g.lineWidth = ink; g.strokeRect(x, y, w, h); } };
            const dot = (g, x, y, r, style) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fillStyle = style; g.fill(); };
            // an arched opening: dark, or lit from within at night
            const opening = (g, x, y, w, h, lit) => {
                g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, TAU); g.lineTo(x + w / 2, y); g.closePath();
                g.fillStyle = lit ? C.win : shade(0.5); g.fill(); g.strokeStyle = light(0.35); g.lineWidth = 1; g.stroke();
            };
            // blocks of stone, pitting and a few cracks over whatever is clipped
            const masonry = (g, x0, y0, w, h, row) => {
                for (let y = y0 + row, k = 0; y < y0 + h; y += row, k++) {
                    stroke(g, [[x0, y], [x0 + w, y]], shade(0.28), 1);
                    stroke(g, [[x0, y + 1.2], [x0 + w, y + 1.2]], light(0.2), 1);
                    for (let x = x0 + (k % 2 ? row : row * 2.1); x < x0 + w; x += row * 2.3) stroke(g, [[x, y - row], [x, y]], shade(0.24), 1);
                }
                for (let i = 0; i < w * h / 700 && i < 260; i++) dot(g, x0 + R() * w, y0 + R() * h, 0.6 + R() * R() * 2.4, R() < 0.5 ? shade(0.25) : light(0.28));
                for (let i = 0; i < w * h / 12000; i++) { let x = x0 + R() * w, y = y0 + R() * h; const pts = [[x, y]]; for (let k = 0; k < 4; k++) pts.push([x += R() * 14 - 7, y += R() * 11]); stroke(g, pts, shade(0.45), 1.1); }
            };
            // barnacles and weed clinging on
            const growth = (g, x, y, s) => {
                for (let i = 0; i < 9; i++) { const bx = x + (R() - 0.5) * s * 2.4, by = y + (R() - 0.5) * s, r = s * (0.12 + R() * 0.2); dot(g, bx, by, r, night ? "#4a7a86" : "#cfd8c4"); dot(g, bx, by - r * 0.2, r * 0.45, shade(0.7)); }
                for (let i = 0; i < 3; i++) { const bx = x + (R() - 0.5) * s * 2; g.beginPath(); g.moveTo(bx, y); g.bezierCurveTo(bx + s * 0.6, y + s, bx - s * 0.5, y + s * 1.8, bx + (R() - 0.5) * s, y + s * (2 + R() * 1.6)); g.strokeStyle = C.kelp[i % 2]; g.lineWidth = 2.2; g.stroke(); }
            };
            // ---- the far city and the statue of the sea king, hazed by the water ----
            farCity = layer(W * 1.1, H, g => {
                const w = W * 1.1;
                g.lineJoin = g.lineCap = "round";
                const haze = (a, b) => { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = lin(g, 0, H * 0.1, 0, horizon, [[0, night ? `rgba(10,58,94,${a})` : `rgba(127,226,242,${a})`], [1, night ? `rgba(5,36,64,${b})` : `rgba(42,156,204,${b})`]]); g.fillRect(0, 0, w, H); g.restore(); };
                // the drowned mountain the city climbs
                g.fillStyle = C.far; g.beginPath(); g.moveTo(0, horizon);
                for (let x = 0; x <= w; x += 26) g.lineTo(x, horizon - H * (0.07 + 0.13 * Math.pow(Math.sin(x / w * 5.3 + 0.6), 2)) - R() * 12);
                g.lineTo(w, horizon); g.closePath(); g.fill();
                // one building, its front lit on the left and its side in shade
                const wall = (x, y, bw, bh, tone) => {
                    box(g, x, y - bh, bw, bh, lin(g, x, 0, x + bw, 0, [[0, tone[0]], [1, tone[1]]]), 1.2);
                    box(g, x + bw, y - bh + bw * 0.08, bw * 0.22, bh - bw * 0.08, tone[2], 1.2);
                    g.save(); g.beginPath(); g.rect(x, y - bh, bw, bh); g.clip(); masonry(g, x, y - bh, bw, bh, Math.max(7, unit * 0.011)); g.restore();
                    box(g, x - bw * 0.07, y - bh - 4, bw * 1.36, 5, tone[0], 1);
                };
                const windows = (x, y, bw, bh) => {
                    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { if (R() < 0.35) continue; opening(g, x + bw * (0.22 + c * 0.28), y - bh * (0.12 + r * 0.26), bw * 0.13, bh * 0.14, R() < (night ? 0.6 : 0.12)); }
                };
                const building = (x, base, k, tone) => {
                    const kind = Math.floor(R() * 5), bw = unit * (0.05 + R() * 0.055) * k, bh = H * (0.07 + R() * 0.14) * k;
                    if (kind === 0) {                                   // a domed hall
                        wall(x, base, bw, bh * 0.6, tone); windows(x, base, bw, bh * 0.6);
                        const cx = x + bw / 2, cy = base - bh * 0.6 - 4, rx = bw * 0.52, ry = bh * 0.38;
                        g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, TAU); g.closePath(); g.fillStyle = rad(g, cx - rx * 0.4, cy - ry * 0.7, 2, rx * 1.4, [[0, tone[0]], [1, tone[2]]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke();
                        for (const q of [-0.66, -0.33, 0, 0.33, 0.66]) { g.beginPath(); g.ellipse(cx, cy, Math.abs(q) * rx + 0.5, ry, 0, q < 0 ? Math.PI : Math.PI * 1.5, q < 0 ? Math.PI * 1.5 : TAU); g.strokeStyle = q ? light(0.3) : light(0.45); g.stroke(); }
                        box(g, cx - 1.5, cy - ry - bh * 0.14, 3, bh * 0.14, C.trim); dot(g, cx, cy - ry - bh * 0.15, 3.5, C.trim);
                    } else if (kind === 1) {                            // a tower with a pointed roof and a balcony
                        const tw = bw * 0.56, x0 = x + bw * 0.2;
                        wall(x0, base, tw, bh, tone); box(g, x0 - tw * 0.2, base - bh * 0.72, tw * 1.55, 5, tone[0], 1);
                        for (let r = 0; r < 4; r++) opening(g, x0 + tw / 2, base - bh * (0.08 + r * 0.22), tw * 0.28, bh * 0.12, R() < (night ? 0.65 : 0.15));
                        shape(g, [[x0 - tw * 0.16, base - bh - 4], [x0 + tw * 0.55, base - bh * 1.36], [x0 + tw * 1.34, base - bh - 4]], lin(g, x0, 0, x0 + tw, 0, [[0, tone[0]], [1, tone[2]]]), 1.2);
                        stroke(g, [[x0 + tw * 0.55, base - bh * 1.36], [x0 + tw * 0.55, base - bh * 1.45]], C.trim, 2.5); dot(g, x0 + tw * 0.55, base - bh * 1.46, 3, C.trim);
                    } else if (kind === 2) {                            // a stepped pyramid with a stair and a shrine
                        for (let s = 0; s < 4; s++) { const sw = bw * 1.5 - s * bw * 0.32; wall(x + s * bw * 0.16, base - s * bh * 0.2, sw * 0.88, bh * 0.2, tone); }
                        const cx = x + bw * 0.66;
                        shape(g, [[cx - bw * 0.17, base], [cx - bw * 0.07, base - bh * 0.8], [cx + bw * 0.07, base - bh * 0.8], [cx + bw * 0.17, base]], tone[0], 1);
                        for (let y = base - 4; y > base - bh * 0.78; y -= 5) stroke(g, [[cx - bw * 0.15, y], [cx + bw * 0.15, y]], shade(0.3), 1);
                        box(g, cx - bw * 0.16, base - bh * 0.98, bw * 0.32, bh * 0.18, tone[1], 1.2); opening(g, cx, base - bh * 0.8, bw * 0.12, bh * 0.13, night);
                    } else if (kind === 3) {                            // an aqueduct on arches, broken off at one end
                        const n = 3, span = bw * 0.62, h = bh * 0.62;
                        wall(x, base, span * n, h, tone);
                        for (let a = 0; a < n; a++) opening(g, x + span * (a + 0.5), base, span * 0.64, h * 0.74, false);
                        shape(g, [[x + span * n * 0.78, base - h - 5], [x + span * n * 0.9, base - h - 20], [x + span * n, base - h - 8], [x + span * n + 4, base - h - 3]], tone[1], 1);
                    } else {                                            // a pillared house with a pediment
                        wall(x, base, bw * 1.2, bh * 0.55, tone);
                        for (let c = 0; c < 4; c++) { box(g, x + bw * (0.1 + c * 0.3), base - bh * 0.46, bw * 0.1, bh * 0.46, light(0.22), 0.8); }
                        shape(g, [[x - bw * 0.1, base - bh * 0.55 - 4], [x + bw * 0.6, base - bh * 0.82], [x + bw * 1.3, base - bh * 0.55 - 4]], tone[0], 1.2);
                        dot(g, x + bw * 0.6, base - bh * 0.66, bw * 0.07, C.trim);
                    }
                    return bw;
                };
                for (let x = -20; x < w; x += unit * (0.07 + R() * 0.05)) building(x, horizon - H * (0.05 + R() * 0.06), 0.72, night ? ["#123f66", "#0c3254", "#092946"] : ["#76c4da", "#5eaecb", "#4c9cbb"]);
                haze(0.5, 0.2);
                // the colossus: robed, bearded and crowned, his trident raised
                {
                    const sx = w * 0.755, sb = horizon + H * 0.02, sh = H * 0.55, sw = sh * 0.22;
                    const P = (x, y) => [sx + x * sw, sb - y * sh];
                    const stone = lin(g, sx - sw, 0, sx + sw, 0, night ? [[0, "#2f6c92"], [0.45, "#1c5076"], [1, "#0e3454"]] : [[0, "#b4e2e6"], [0.45, "#7cc0d0"], [1, "#4a94b2"]]);
                    wall(sx - sw * 0.82, sb + sh * 0.02, sw * 1.42, sh * 0.1, night ? ["#215a80", "#163f62", "#0e3050"] : ["#9ad4de", "#72b8cc", "#52a0bc"]);
                    // the raised arm and the trident
                    stroke(g, [P(0.34, 0.74), P(0.74, 0.71), P(0.86, 0.86)], INK, sw * 0.2); stroke(g, [P(0.34, 0.74), P(0.74, 0.71), P(0.86, 0.86)], stone, sw * 0.16);
                    stroke(g, [P(0.86, 0.2), P(0.86, 1.1)], C.trim, sw * 0.055);
                    for (const dx of [-0.2, 0.2]) { g.beginPath(); g.moveTo(...P(0.86, 1.04)); g.quadraticCurveTo(...P(0.86 + dx * 1.3, 1.045), ...P(0.86 + dx, 1.13)); g.strokeStyle = C.trim; g.lineWidth = sw * 0.05; g.stroke(); shape(g, [P(0.86 + dx - 0.055, 1.12), P(0.86 + dx * 1.08, 1.17), P(0.86 + dx + 0.055, 1.12)], C.trim, 1); }
                    shape(g, [P(0.8, 1.095), P(0.86, 1.2), P(0.92, 1.095)], C.trim, 1);
                    dot(g, ...P(0.86, 0.86), sw * 0.1, stone);
                    // the robe and its folds
                    const robe = [P(-0.62, 0.08), P(-0.48, 0.36), P(-0.36, 0.52), P(-0.5, 0.72), P(-0.3, 0.79), P(0.3, 0.79), P(0.48, 0.74), P(0.36, 0.52), P(0.46, 0.34), P(0.56, 0.08)];
                    shape(g, robe, stone, 1.6);
                    g.save(); trace(g, robe); g.closePath(); g.clip();
                    for (const [a, b, c] of [[-0.18, -0.36, -0.5], [-0.04, -0.12, -0.2], [0.1, 0.12, 0.1], [0.22, 0.3, 0.38]]) { g.beginPath(); g.moveTo(...P(a, 0.52)); g.quadraticCurveTo(...P(b + 0.06, 0.32), ...P(c, 0.08)); g.strokeStyle = shade(0.42); g.lineWidth = sw * 0.055; g.stroke(); g.beginPath(); g.moveTo(...P(a - 0.05, 0.52)); g.quadraticCurveTo(...P(b, 0.32), ...P(c - 0.06, 0.08)); g.strokeStyle = light(0.32); g.lineWidth = 2; g.stroke(); }
                    stroke(g, [P(-0.4, 0.74), P(0.34, 0.5)], shade(0.35), sw * 0.14); stroke(g, [P(-0.43, 0.76), P(0.32, 0.52)], light(0.3), 2);
                    masonry(g, sx - sw, sb - sh * 0.8, sw * 2, sh * 0.75, unit * 0.03);
                    g.restore();
                    box(g, sx - sw * 0.42, sb - sh * 0.535, sw * 0.84, sh * 0.032, C.trim, 1);
                    stroke(g, [P(-0.44, 0.72), P(-0.56, 0.56), P(-0.34, 0.44)], INK, sw * 0.17); stroke(g, [P(-0.44, 0.72), P(-0.56, 0.56), P(-0.34, 0.44)], stone, sw * 0.13);     // the other arm
                    // head, hair, beard and crown
                    dot(g, ...P(0, 0.87), sw * 0.24, shade(0.35)); dot(g, ...P(0, 0.875), sw * 0.19, stone);
                    shape(g, [P(-0.2, 0.862), P(-0.25, 0.79), P(-0.13, 0.755), P(-0.07, 0.715), P(0, 0.75), P(0.08, 0.72), P(0.13, 0.76), P(0.25, 0.8), P(0.2, 0.862), P(0.07, 0.84), P(0, 0.85), P(-0.07, 0.84)], stone, 1.2);
                    for (const k of [-0.13, -0.045, 0.045, 0.13]) { g.beginPath(); g.moveTo(...P(k, 0.835)); g.quadraticCurveTo(...P(k + 0.05, 0.8), ...P(k - 0.01, 0.765)); g.strokeStyle = light(0.4); g.lineWidth = 1.4; g.stroke(); }
                    stroke(g, [P(-0.14, 0.905), P(-0.03, 0.896)], INK, 2); stroke(g, [P(0.14, 0.905), P(0.03, 0.896)], INK, 2); stroke(g, [P(0, 0.894), P(-0.025, 0.862), P(0.02, 0.86)], INK, 1.2);
                    for (const k of [-0.08, 0.08]) { dot(g, ...P(k, 0.883), 2, night ? "#9ff4ff" : INK); if (night) dot(g, ...P(k, 0.883), 6, "rgba(127,232,255,.35)"); }
                    shape(g, [P(-0.2, 0.925), P(-0.25, 0.995), P(-0.13, 0.955), P(-0.07, 1.015), P(0, 0.965), P(0.07, 1.015), P(0.13, 0.955), P(0.25, 0.995), P(0.2, 0.925)], C.trim, 1.4);
                    dot(g, ...P(0, 0.945), sw * 0.03, C.crystal);
                    growth(g, sx - sw * 0.5, sb - sh * 0.7, sw * 0.12); growth(g, sx + sw * 0.2, sb - sh * 0.09, sw * 0.16);
                }
                for (let x = -20; x < w; ) {
                    if (x > w * 0.66 && x < w * 0.85) { x += unit * 0.05; continue; }       // (the king keeps his square clear)
                    const bw = building(x, horizon + H * 0.012, 1, night ? ["#1a4c72", "#11395c", "#0b2c4a"] : ["#9ed6e0", "#78bccf", "#589fbd"]);
                    x += bw * (1.35 + R() * 0.7);
                }
                haze(0.34, 0.05);
                if (night) for (let i = 0; i < 70; i++) { const x = R() * w, y = horizon - R() * H * 0.17; g.globalCompositeOperation = "source-atop"; box(g, x, y, 2.4, 3.4, C.win); g.globalCompositeOperation = "source-over"; }
            });
            // ---- the sea floor: an old processional road running to the temple, rocks and fallen stones ----
            floorArt = layer(W * 1.1, H * 0.4, g => {
                const w = W * 1.1, h = H * 0.4, top = h * 0.11;
                g.lineJoin = g.lineCap = "round";
                g.beginPath(); g.moveTo(0, h); g.lineTo(0, top + 14);
                for (let x = 0; x <= w; x += 24) g.lineTo(x, top + Math.sin(x * 0.008) * 9 + Math.sin(x * 0.027) * 5);
                g.lineTo(w, h); g.closePath();
                g.fillStyle = lin(g, 0, top - 10, 0, h, night ? [[0, "rgba(8,40,66,.96)"], [1, "#04162a"]] : [[0, "rgba(70,160,184,.94)"], [0.55, "#6aa6a4"], [1, "#8aa690"]]); g.fill();
                g.strokeStyle = light(0.3); g.lineWidth = 1.6; g.stroke();
                const mid = W * 0.35, road = u => [mid - lerp(W * 0.05, W * 0.2, u), mid + lerp(W * 0.05, W * 0.2, u), top + 8 + u * u * (h - top)];
                for (let i = 0; i < 9; i++) {
                    const [l0, r0, y0] = road(i / 9), [l1, r1, y1] = road((i + 1) / 9), n = 5;
                    for (let k = 0; k < n; k++) {
                        if (R() < 0.12) continue;
                        const a = k / n, b = (k + 1) / n, j = () => (R() - 0.5) * 6;
                        shape(g, [[lerp(l0, r0, a) + 2 + j(), y0 + 1], [lerp(l0, r0, b) - 2 + j(), y0 + 1], [lerp(l1, r1, b) - 3 + j(), y1 - 2], [lerp(l1, r1, a) + 3 + j(), y1 - 2]], night ? `rgba(${30 + R() * 20},${88 + R() * 24},${118 + R() * 26},.7)` : `rgba(${178 + R() * 42},${206 + R() * 30},${192 + R() * 26},.8)`, 1);
                    }
                }
                for (let i = 0; i < (preview ? 14 : 46); i++) {
                    const x = R() * w, u = R(), y = top + 14 + u * h * 0.75, s = 4 + u * 20 * R();
                    if (Math.abs(x - mid) < W * 0.2) continue;
                    const pts = Array.from({ length: 7 }, (_, k) => { const a = Math.PI + (k / 6) * Math.PI, j = 0.75 + R() * 0.45; return [x + Math.cos(a) * s * 1.4 * j, y + Math.sin(a) * s * j]; });
                    shape(g, pts, lin(g, 0, y - s, 0, y, night ? [[0, "#1c506e"], [1, "#081e34"]] : [[0, "#93bfb8"], [1, "#4a7e88"]]), 1);
                    if (R() < 0.3) growth(g, x, y - s * 0.7, s * 0.4);
                }
                // broken columns standing along the road
                for (const side of [-1, 1]) for (const [u, tall] of [[0.12, 0.62], [0.36, 1], [0.66, 0.5]]) {
                    const [l, r, y] = road(u), x = (side < 0 ? l - W * 0.025 : r + W * 0.025), s = unit * (0.012 + u * 0.018), ch = s * 6 * tall * (0.7 + R() * 0.5);
                    const st = lin(g, x - s, 0, x + s, 0, [[0, C.mid1], [1, C.mid2]]);
                    shape(g, [[x - s, y], [x - s * 0.86, y - ch], [x - s * 0.3, y - ch - s * 0.7], [x + s * 0.2, y - ch + s * 0.1], [x + s * 0.86, y - ch - s * 0.4], [x + s, y]], st, 1.3);
                    for (const k of [-0.45, 0, 0.45]) stroke(g, [[x + s * k, y - ch + s * 0.4], [x + s * k * 1.1, y - 2]], shade(0.3), 1);
                    box(g, x - s * 1.35, y - s * 0.5, s * 2.7, s * 0.6, st, 1.2);
                    if (R() < 0.6) growth(g, x, y - ch * 0.5, s * 0.8);
                }
            });
            // ---- the great temple: steps, a lit doorway, six fluted columns, a frieze and the gilded pediment ----
            const tw = Math.min(W * 0.42, unit * 0.9), th = tw * 0.62;
            temple = layer(tw, th * 1.3, g => {
                const base = th * 1.25, colH = th * 0.52, top = base - th * 0.18 - colH;
                g.lineJoin = g.lineCap = "round";
                const stone = lin(g, 0, 0, tw, 0, [[0, C.mid2], [0.4, C.mid1], [1, C.mid2]]);
                // the cella behind the columns, and the great door
                box(g, tw * 0.13, top, tw * 0.74, colH, lin(g, 0, top, 0, top + colH, night ? [[0, "#06223c"], [1, "#0b385a"]] : [[0, "#4f93ac"], [1, "#7fb8c6"]]), 1.4);
                g.save(); g.beginPath(); g.rect(tw * 0.13, top, tw * 0.74, colH); g.clip(); masonry(g, tw * 0.13, top, tw * 0.74, colH, th * 0.065); g.restore();
                const dw = tw * 0.13, dh = colH * 0.82, dx = tw * 0.5, dy = top + colH;
                if (night) { g.fillStyle = rad(g, dx, dy - dh * 0.4, 2, dh * 1.2, [[0, "rgba(127,232,255,.55)"], [1, "rgba(127,232,255,0)"]]); g.fillRect(tw * 0.13, top, tw * 0.74, colH); }
                g.beginPath(); g.moveTo(dx - dw / 2, dy); g.lineTo(dx - dw / 2, dy - dh + dw / 2); g.arc(dx, dy - dh + dw / 2, dw / 2, Math.PI, TAU); g.lineTo(dx + dw / 2, dy); g.closePath();
                g.fillStyle = lin(g, 0, dy - dh, 0, dy, night ? [[0, "#2a86b0"], [1, "#a6f2ff"]] : [[0, "#0e4666"], [1, "#2a7e9c"]]); g.fill(); g.strokeStyle = C.trim; g.lineWidth = Math.max(2, th * 0.016); g.stroke();
                stroke(g, [[dx, dy - dh + 3], [dx, dy]], shade(0.45), 1.5);
                // the steps, block by block
                for (let s = 0; s < 3; s++) {
                    const x = tw * (0.02 + s * 0.03), y = base - th * 0.06 * (s + 1), sw = tw * (0.96 - s * 0.06);
                    box(g, x, y, sw, th * 0.06, lin(g, 0, y, 0, y + th * 0.06, [[0, C.mid1], [1, C.mid2]]), 1.3);
                    for (let bx = x + tw * (0.04 + R() * 0.05); bx < x + sw; bx += tw * (0.07 + R() * 0.05)) stroke(g, [[bx, y], [bx + (R() - 0.5) * 3, y + th * 0.06]], shade(0.3), 1);
                    stroke(g, [[x, y + 1.5], [x + sw, y + 1.5]], light(0.5), 1.2);
                    for (let i = 0; i < 30; i++) dot(g, x + R() * sw, y + R() * th * 0.06, 0.6 + R() * 1.4, shade(0.3));
                }
                const n = 6, cw = tw * 0.072, floor = top + colH;
                for (let i = 0; i < n; i++) {
                    const x = tw * 0.115 + i * (tw * 0.77 - cw) / (n - 1), broken = i === 4, t0 = broken ? top + colH * 0.46 : top;
                    if (i === 2 || i === 3) { /* the doorway shows between these */ }
                    const col = lin(g, x, 0, x + cw, 0, [[0, C.mid2], [0.3, C.mid1], [0.52, C.mid1], [1, C.mid2]]);
                    if (broken) shape(g, [[x, floor], [x, t0], [x + cw * 0.3, t0 - th * 0.05], [x + cw * 0.5, t0 + th * 0.01], [x + cw * 0.78, t0 - th * 0.03], [x + cw, t0 + th * 0.015], [x + cw, floor]], col, 1.4);
                    else shape(g, [[x + cw * 0.06, t0], [x + cw * 0.94, t0], [x + cw, floor], [x, floor]], col, 1.4);
                    for (let f = 1; f < 5; f++) { const fx = x + cw * f / 5; stroke(g, [[fx, t0 + 6], [fx, floor - 5]], shade(0.28), 1.6); stroke(g, [[fx + 1.8, t0 + 6], [fx + 1.8, floor - 5]], light(0.4), 1); }
                    for (let y = t0 + colH * 0.24; y < floor - colH * 0.1; y += colH * 0.25) stroke(g, [[x + 1, y], [x + cw - 1, y + 1]], shade(0.32), 1.2);
                    box(g, x - cw * 0.14, floor - th * 0.024, cw * 1.28, th * 0.024, col, 1.2);
                    if (!broken) {                                      // an Ionic capital: a slab on two scrolls
                        box(g, x - cw * 0.08, top, cw * 1.16, th * 0.02, col, 1);
                        for (const k of [0.04, 0.96]) { dot(g, x + cw * k, top + th * 0.02, th * 0.022, C.mid1); g.strokeStyle = INK; g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.arc(x + cw * k, top + th * 0.02, th * 0.011, 0, TAU * 0.8); g.stroke(); }
                        box(g, x - cw * 0.22, top - th * 0.028, cw * 1.44, th * 0.028, col, 1.2);
                    }
                    if (i % 2 === 0) growth(g, x + cw * 0.5, t0 + colH * (0.25 + R() * 0.4), cw * 0.32);
                }
                box(g, tw * 0.07, top - th * 0.128, tw * 0.86, th * 0.1, stone, 1.4);
                box(g, tw * 0.07, top - th * 0.076, tw * 0.86, th * 0.012, C.trim);
                for (let i = 0; i < 19; i++) { const x = tw * 0.092 + i * tw * 0.044; box(g, x, top - th * 0.118, tw * 0.022, th * 0.034, C.trim, 1); stroke(g, [[x + tw * 0.007, top - th * 0.115], [x + tw * 0.007, top - th * 0.087]], INK, 1); stroke(g, [[x + tw * 0.015, top - th * 0.115], [x + tw * 0.015, top - th * 0.087]], INK, 1); }
                g.beginPath(); for (let x = tw * 0.075; x < tw * 0.925; x += 3) { const y = top - th * 0.047 + Math.sin(x / (tw * 0.012)) * th * 0.008; x === tw * 0.075 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = shade(0.4); g.lineWidth = 1.5; g.stroke();
                // the pediment: a gold rim, a trident in a roundel, a sea serpent to either side
                const py = top - th * 0.128, apex = py - th * 0.28;
                shape(g, [[tw * 0.045, py], [tw * 0.5, apex], [tw * 0.955, py]], lin(g, 0, apex, 0, py, [[0, C.mid1], [1, C.mid2]]), 1.4);
                shape(g, [[tw * 0.13, py - th * 0.022], [tw * 0.5, apex + th * 0.055], [tw * 0.87, py - th * 0.022]], shade(0.22), 1);
                stroke(g, [[tw * 0.05, py - 1], [tw * 0.5, apex], [tw * 0.95, py - 1]], C.trim, Math.max(3, th * 0.022));
                for (const side of [-1, 1]) {
                    const pts = Array.from({ length: 30 }, (_, i) => { const u = i / 29; return [tw * (0.5 + side * (0.09 + u * 0.24)), py - th * 0.05 - Math.sin(u * TAU * 1.6) * th * 0.028 * (1 - u * 0.5)]; });
                    for (let i = 0; i < 29; i++) stroke(g, [pts[i], pts[i + 1]], C.trim, th * 0.026 * (1 - i / 36));
                    dot(g, pts[0][0] - side * th * 0.008, pts[0][1], th * 0.022, C.trim); dot(g, pts[0][0] - side * th * 0.014, pts[0][1] - th * 0.006, 1.6, INK);
                }
                dot(g, tw * 0.5, py - th * 0.1, th * 0.073, C.mid2); g.strokeStyle = C.trim; g.lineWidth = th * 0.016; g.stroke();
                g.lineWidth = Math.max(1.6, th * 0.013); g.beginPath(); g.moveTo(tw * 0.5, py - th * 0.045); g.lineTo(tw * 0.5, py - th * 0.155); g.moveTo(tw * 0.474, py - th * 0.148); g.quadraticCurveTo(tw * 0.472, py - th * 0.112, tw * 0.5, py - th * 0.112); g.quadraticCurveTo(tw * 0.528, py - th * 0.112, tw * 0.526, py - th * 0.148); g.stroke();
                for (const x of [tw * 0.065, tw * 0.935]) { box(g, x - th * 0.022, py - th * 0.024, th * 0.044, th * 0.024, stone, 1); g.beginPath(); g.moveTo(x, py - th * 0.024); g.bezierCurveTo(x - th * 0.06, py - th * 0.06, x - th * 0.02, py - th * 0.11, x, py - th * 0.07); g.bezierCurveTo(x + th * 0.02, py - th * 0.11, x + th * 0.06, py - th * 0.06, x, py - th * 0.024); g.fillStyle = C.trim; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
                // weed draped over it
                for (let i = 0; i < 9; i++) { const x = tw * (0.1 + R() * 0.8), len = colH * (0.15 + R() * 0.36); g.beginPath(); g.moveTo(x, top - th * 0.03); g.bezierCurveTo(x + 10, top + len * 0.3, x - 10, top + len * 0.6, x + (R() - 0.5) * 8, top + len); g.strokeStyle = C.kelp[i % 2]; g.lineWidth = 2.6; g.stroke(); for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x + (k % 2 ? 5 : -5), top - th * 0.03 + len * k / 4, 5, 2, k % 2 ? 0.5 : -0.5, 0, TAU); g.fillStyle = C.kelp[(i + 1) % 2]; g.fill(); } }
                growth(g, tw * 0.2, py - th * 0.04, th * 0.04); growth(g, tw * 0.76, base - th * 0.15, th * 0.045);
                crystalAt = { x: tw * 0.5, y: apex };
            });
            temple.at = { x: W * 0.35, y: H * 0.86 };
            // ---- a broken arch on the right, built of wedge stones ----
            const aw = Math.min(W * 0.24, unit * 0.46), ah = aw * 1.12;
            arch = layer(aw, ah, g => {
                g.lineJoin = g.lineCap = "round";
                const st = lin(g, 0, 0, aw, 0, [[0, C.mid2], [0.45, C.mid1], [1, C.mid2]]), cx = aw / 2, cy = aw * 0.53, R1 = aw * 0.485, R0 = aw * 0.28;
                for (const x of [aw * 0.015, cx + R0]) {
                    const pw = R1 - R0;
                    box(g, x, cy, pw, ah - cy, st, 1.5);
                    g.save(); g.beginPath(); g.rect(x, cy, pw, ah - cy); g.clip(); masonry(g, x, cy, pw, ah - cy, ah * 0.085); g.restore();
                    box(g, x - aw * 0.012, cy - ah * 0.025, pw + aw * 0.024, ah * 0.04, st, 1.4);
                    box(g, x - aw * 0.014, ah * 0.93, pw + aw * 0.028, ah * 0.07, st, 1.4);
                }
                const n = 13;
                for (let i = 0; i < n; i++) {
                    if (i >= 8 && i <= 9) continue;                     // two stones have fallen out
                    const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI, out = i === 6 ? R1 * 1.07 : R1 * (0.99 + R() * 0.02);
                    g.beginPath(); g.arc(cx, cy, out, a0, a1); g.arc(cx, cy, i === 6 ? R0 * 0.93 : R0, a1, a0, true); g.closePath();
                    g.fillStyle = i === 6 ? C.mid1 : st; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
                    for (let k = 0; k < 12; k++) { const a = a0 + R() * (a1 - a0), r = R0 + R() * (R1 - R0); dot(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.6 + R() * 1.8, R() < 0.5 ? shade(0.3) : light(0.3)); }
                }
                for (const [r, c0, c1] of [[(R0 + R1) / 2, Math.PI * 1.02, Math.PI * 1.6], [(R0 + R1) / 2, Math.PI * 1.8, Math.PI * 1.98]]) { g.beginPath(); g.arc(cx, cy, r, c0, c1); g.strokeStyle = C.trim; g.lineWidth = 2.4; g.setLineDash([aw * 0.035, aw * 0.02]); g.stroke(); g.setLineDash([]); }
                const ky = cy - (R0 + R1) / 2 * 1.02;
                dot(g, cx - 1, ky, aw * 0.045, C.trim); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke(); dot(g, cx - 1, ky, aw * 0.022, C.crystal); g.stroke();
                growth(g, aw * 0.11, cy - aw * 0.18, aw * 0.036); growth(g, aw * 0.1, ah * 0.68, aw * 0.032); growth(g, aw * 0.9, cy + ah * 0.04, aw * 0.036);
                for (let i = 0; i < 6; i++) { const a = Math.PI * (1.12 + R() * 0.42), x = cx + Math.cos(a) * R0, y = cy + Math.sin(a) * R0, len = ah * (0.1 + R() * 0.22); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + len * 0.35, x - 9, y + len * 0.65, x + (R() - 0.5) * 8, y + len); g.strokeStyle = C.kelp[i % 2]; g.lineWidth = 2.4; g.stroke(); }
            });
            // ---- the reef in front: rock, branching coral, fans, tube sponges, anemones, shells and a spilled chest ----
            reef = layer(W, H * 0.3, g => {
                const h = H * 0.3, ground = x => h * (0.6 + Math.sin(x * 0.01) * 0.055 + Math.sin(x * 0.033) * 0.028);
                g.lineJoin = g.lineCap = "round";
                g.beginPath(); g.moveTo(0, h); g.lineTo(0, ground(0));
                for (let x = 0; x <= W; x += 16) g.lineTo(x, ground(x));
                g.lineTo(W, h); g.closePath(); g.fillStyle = lin(g, 0, h * 0.5, 0, h, [[0, C.sand[0]], [1, C.sand[1]]]); g.fill(); g.strokeStyle = light(0.5); g.lineWidth = 2; g.stroke();
                for (let r = 0; r < (preview ? 3 : 7); r++) { g.beginPath(); for (let x = 0; x <= W; x += 14) { const y = ground(x) + 12 + r * h * 0.052 + Math.sin(x * 0.045 + r * 2.2) * 3.5; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = shade(night ? 0.3 : 0.1); g.lineWidth = 1.4; g.stroke(); }
                for (let i = 0; i < (preview ? 60 : 320); i++) { const x = R() * W; dot(g, x, ground(x) + 5 + R() * (h - ground(x)), 0.6 + R() * 1.8, R() < 0.5 ? light(0.45) : shade(0.28)); }
                const rock = (x, y, rw, rh) => {
                    const pts = Array.from({ length: 11 }, (_, k) => { const a = Math.PI + (k / 10) * Math.PI, j = k % 10 ? 0.76 + R() * 0.42 : 1; return [x + Math.cos(a) * rw * j, y + Math.sin(a) * rh * j]; });
                    shape(g, pts, lin(g, 0, y - rh, 0, y, night ? [[0, "#2a4a68"], [1, "#0c1a30"]] : [[0, "#a89ab0"], [1, "#5e6a82"]]), 1.6);
                    for (let i = 0; i < 16; i++) { const rx = x + (R() - 0.5) * rw * 1.4, ry = y - R() * rh * 0.6; dot(g, rx, ry, 1 + R() * 3, R() < 0.5 ? shade(0.3) : light(0.25)); }
                };
                const branching = (x, y, s, c) => {
                    const grow = (x0, y0, a, l, d, wid) => {
                        if (d > 3) { dot(g, x0, y0, wid * 0.8, c); dot(g, x0 - wid * 0.2, y0 - wid * 0.25, wid * 0.3, "rgba(255,255,255,.75)"); return; }
                        const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
                        stroke(g, [[x0, y0], [x1, y1]], INK, wid + 2); stroke(g, [[x0, y0], [x1, y1]], c, wid); stroke(g, [[x0 - wid * 0.22, y0], [x1 - wid * 0.22, y1]], "rgba(255,255,255,.32)", wid * 0.28);
                        grow(x1, y1, a - 0.34 - R() * 0.24, l * 0.74, d + 1, wid * 0.74); grow(x1, y1, a + 0.3 + R() * 0.24, l * 0.72, d + 1, wid * 0.74);
                    };
                    grow(x, y, -Math.PI / 2 + (R() - 0.5) * 0.5, s, 0, s * 0.24);
                };
                const fan = (x, y, s, c, lean) => {
                    g.save(); g.translate(x, y); g.rotate(lean);
                    g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 18; i++) { const a = -Math.PI * 0.9 + (i / 18) * Math.PI * 0.8, r = s * (0.9 + (i % 2) * 0.1 + R() * 0.07); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
                    g.globalAlpha = 0.78; g.fillStyle = rad(g, 0, 0, 2, s, [[0, c], [1, "rgba(255,255,255,.6)"]]); g.fill(); g.fillStyle = c; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke();
                    for (let i = 0; i <= 9; i++) { const a = -Math.PI * 0.86 + (i / 9) * Math.PI * 0.72; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.14) * s * 0.5, Math.sin(a + 0.14) * s * 0.5, Math.cos(a) * s * 0.88, Math.sin(a) * s * 0.88); g.strokeStyle = shade(0.5); g.lineWidth = 1.2; g.stroke(); }
                    for (const k of [0.4, 0.62, 0.8]) { g.beginPath(); g.arc(0, 0, s * k, -Math.PI * 0.88, -Math.PI * 0.12); g.strokeStyle = shade(0.3); g.stroke(); }
                    g.restore();
                };
                const tubes = (x, y, s, c) => {
                    for (const [dx, k, a] of [[-0.55, 0.7, -0.22], [0.5, 0.82, 0.2], [0, 1.2, 0.02]]) {
                        g.save(); g.translate(x + dx * s * 0.5, y); g.rotate(a);
                        const tw2 = s * 0.2, th2 = s * k;
                        g.beginPath(); g.moveTo(-tw2, 2); g.quadraticCurveTo(-tw2 * 0.7, -th2 * 0.5, -tw2 * 1.1, -th2); g.lineTo(tw2 * 1.1, -th2); g.quadraticCurveTo(tw2 * 0.7, -th2 * 0.5, tw2, 2); g.closePath();
                        g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
                        stroke(g, [[-tw2 * 0.45, -th2 * 0.85], [-tw2 * 0.4, -4]], "rgba(255,255,255,.4)", tw2 * 0.3);
                        g.beginPath(); g.ellipse(0, -th2, tw2 * 1.1, tw2 * 0.45, 0, 0, TAU); g.fillStyle = shade(0.75); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke();
                        for (let i = 0; i < 9; i++) dot(g, (R() - 0.5) * tw2 * 1.3, -R() * th2 * 0.85, 1.3, shade(0.35));
                        g.restore();
                    }
                };
                const anemone = (x, y, s, c) => {
                    for (let i = 0; i < 17; i++) { const a = -Math.PI * (0.04 + (i / 16) * 0.92), l = s * (0.75 + R() * 0.45), ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l * 0.85; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.2, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.6, y + Math.sin(a + 0.4) * l * 0.6, ex, ey); g.strokeStyle = INK; g.lineWidth = s * 0.14 + 1.6; g.stroke(); g.strokeStyle = c; g.lineWidth = s * 0.14; g.stroke(); dot(g, ex, ey, s * 0.085, "#fff2d0"); }
                    g.beginPath(); g.ellipse(x, y + 2, s * 0.42, s * 0.24, 0, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
                };
                const brain = (x, y, s) => {
                    g.beginPath(); g.ellipse(x, y, s, s * 0.72, 0, Math.PI, TAU); g.closePath(); g.fillStyle = rad(g, x - s * 0.35, y - s * 0.5, 2, s * 1.2, [[0, "#fff3c0"], [0.4, C.coral[3]], [1, "#a8702a"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
                    g.save(); g.clip(); for (let i = 0; i < 6; i++) { g.beginPath(); const yy = y - s * 0.68 + i * s * 0.13; for (let k = -10; k <= 10; k++) { const xx = x + k * s * 0.1, wy = yy + Math.sin(k * 1.9 + i * 2) * s * 0.05 + (k * k) * s * 0.0026; k === -10 ? g.moveTo(xx, wy) : g.lineTo(xx, wy); } g.strokeStyle = "rgba(120,60,20,.55)"; g.lineWidth = 1.6; g.stroke(); } g.restore();
                };
                const clump = (x, s, k) => {
                    const y = ground(x) + 10;
                    rock(x, y + 8, s * 1.05, s * 0.42);
                    fan(x - s * 0.55, y - s * 0.14, s * 0.85, C.coral[(k + 2) % 4], -0.3);
                    branching(x - s * 0.05, y - s * 0.22, s * 0.34, C.coral[k % 4]);
                    tubes(x + s * 0.55, y - s * 0.06, s * 0.5, C.coral[(k + 1) % 4]);
                    branching(x + s * 0.9, y + 6, s * 0.22, C.coral[(k + 3) % 4]);
                    brain(x - s * 0.62, y + 12, s * 0.27);
                    anemone(x + s * 0.18, y + 8, s * 0.24, C.coral[(k + 2) % 4]);
                };
                clump(W * 0.055, unit * 0.15, 0); clump(W * 0.94, unit * 0.17, 1); clump(W * 0.57, unit * 0.075, 3);
                // a toppled column
                g.save(); g.translate(W * 0.71, ground(W * 0.76) + 6); g.rotate(0.07);
                const cl = unit * 0.22, cr = unit * 0.028, drum = lin(g, 0, -cr, 0, cr, [[0, C.mid1], [1, C.mid2]]);
                box(g, 0, -cr, cl, cr * 2, drum, 1.6);
                for (const k of [-0.55, -0.1, 0.35, 0.72]) stroke(g, [[3, cr * k], [cl - 3, cr * k]], shade(0.35), 1.4);
                for (const x of [cl * 0.34, cl * 0.68]) stroke(g, [[x, -cr], [x + 4, 0], [x - 2, cr]], INK, 1.6);
                g.beginPath(); g.ellipse(cl, 0, cr * 0.45, cr, 0, 0, TAU); g.fillStyle = C.mid1; g.fill(); g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(cl, 0, cr * 0.2, cr * 0.45, 0, 0, TAU); g.stroke();
                box(g, -cr * 0.8, -cr * 1.25, cr, cr * 2.5, drum, 1.5);
                growth(g, cl * 0.5, -cr * 0.7, cr * 0.7);
                g.restore();
                // amphorae, and a chest that has burst and spilled its gold
                for (const [x, s, a] of [[W * 0.41, unit * 0.03, -0.12], [W * 0.447, unit * 0.022, 0.9]]) {
                    g.save(); g.translate(x, ground(x) + 8); g.rotate(a);
                    g.beginPath(); g.moveTo(-s * 0.2, -s * 1.5); g.bezierCurveTo(-s * 0.85, -s * 1.15, -s * 0.8, s * 0.1, -s * 0.2, s * 0.35); g.lineTo(s * 0.2, s * 0.35); g.bezierCurveTo(s * 0.8, s * 0.1, s * 0.85, -s * 1.15, s * 0.2, -s * 1.5); g.lineTo(s * 0.32, -s * 1.82); g.lineTo(-s * 0.32, -s * 1.82); g.closePath();
                    g.fillStyle = lin(g, -s, 0, s, 0, night ? [[0, "#a8603c"], [1, "#4a2420"]] : [[0, "#eb9454"], [1, "#a04e24"]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
                    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.28, -s * 1.75); g.quadraticCurveTo(k * s * 0.85, -s * 1.55, k * s * 0.55, -s * 0.9); g.stroke(); }
                    stroke(g, [[-s * 0.6, -s * 0.72], [-s * 0.3, -s * 0.55], [0, -s * 0.74], [s * 0.3, -s * 0.55], [s * 0.6, -s * 0.72]], "#ffe0a0", 1.6);
                    g.restore();
                }
                {
                    const x = W * 0.3, y = ground(x) + 14, s = unit * 0.036;
                    const wood = lin(g, 0, y - s * 1.6, 0, y, [[0, "#a86a38"], [1, "#5a3418"]]);
                    g.beginPath(); g.moveTo(x - s, y - s * 0.9); g.quadraticCurveTo(x - s * 1.15, y - s * 2.1, x - s * 0.7, y - s * 2.15); g.lineTo(x + s * 0.85, y - s * 2.15); g.quadraticCurveTo(x + s * 1.1, y - s * 1.9, x + s, y - s * 0.9); g.closePath(); g.fillStyle = wood; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
                    for (let i = 0; i < 46; i++) { const cx2 = x + (R() - 0.5) * s * 2.1, cy2 = y - s * 0.95 - R() * s * 0.45 * (1 - Math.abs(cx2 - x) / (s * 1.2)); g.beginPath(); g.ellipse(cx2, cy2, s * 0.17, s * 0.11, R() - 0.5, 0, TAU); g.fillStyle = R() < 0.5 ? "#ffd65a" : "#e8a822"; g.fill(); g.strokeStyle = "rgba(110,66,8,.7)"; g.lineWidth = 0.9; g.stroke(); }
                    box(g, x - s * 1.1, y - s * 0.9, s * 2.2, s * 1.05, wood, 1.6);
                    for (const k of [-0.8, 0.62]) box(g, x + s * k, y - s * 0.9, s * 0.18, s * 1.05, "#d9a93a", 1);
                    box(g, x - s * 0.17, y - s * 0.76, s * 0.34, s * 0.38, "#ffd65a", 1.2); dot(g, x, y - s * 0.57, s * 0.07, INK);
                    for (let i = 0; i < 22; i++) { const cx2 = x + (R() - 0.35) * s * 5, cy2 = y + s * (0.15 + R() * 0.6); g.beginPath(); g.ellipse(cx2, cy2, s * 0.17, s * 0.08, 0, 0, TAU); g.fillStyle = i % 3 ? "#ffd65a" : "#e8a822"; g.fill(); g.stroke(); }
                    for (let i = 0; i < 7; i++) dot(g, x + s * (1.4 + i * 0.3), y + s * 0.25 + Math.sin(i * 0.9) * s * 0.25, s * 0.13, "#f6f2ff");
                }
                // starfish and shells on the sand
                for (let i = 0; i < (preview ? 3 : 9); i++) {
                    const x = W * (0.12 + R() * 0.76), y = ground(x) + 18 + R() * h * 0.22, s = 6 + R() * 9;
                    if (i % 2) { const pts = Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * TAU + i, r = k % 2 ? s * 0.42 : s * 1.15; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62]; }); shape(g, pts, C.coral[i % 2 ? 1 : 0], 1.3); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; dot(g, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.34, 1.2, "#fff2d0"); } }
                    else { g.beginPath(); g.moveTo(x, y + s * 0.4); g.arc(x, y + s * 0.4, s, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); g.fillStyle = night ? "#c8a8b8" : "#ffe4ec"; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); for (let k = 0; k < 5; k++) { const a = Math.PI * (1.2 + k * 0.15); stroke(g, [[x, y + s * 0.4], [x + Math.cos(a) * s * 0.92, y + s * 0.4 + Math.sin(a) * s * 0.92]], shade(0.4), 1); } }
                }
            });
            kelp = Array.from({ length: preview ? 6 : 18 }, (_, i) => ({ x: (i / 18) * W + R() * 30, h: H * (0.2 + R() * 0.32) * (i > 2 && i < 12 ? 0.5 : 1), ph: R() * TAU, w: 5 + R() * 6, c: Math.floor(R() * 2), front: R() < 0.4 }));
            schools = Array.from({ length: preview ? 1 : 3 }, (_, i) => ({ x: R() * W, y: H * (0.25 + i * 0.15), dir: i % 2 ? -1 : 1, sp: 30 + R() * 30, ph: R() * TAU, fish: Array.from({ length: 9 + Math.floor(R() * 8) }, () => ({ dx: (R() - 0.5) * 120, dy: (R() - 0.5) * 50, ph: R() * TAU })) }));
            jellies = Array.from({ length: preview ? 2 : 5 }, () => ({ x: R() * W, y: H * (0.2 + R() * 0.5), ph: R() * TAU, s: unit * (0.018 + R() * 0.02), c: R() < 0.5 ? "#f09aff" : "#9ff0ff" }));
            bubbles = Array.from({ length: preview ? 12 : lite() ? 30 : 60 }, () => ({ x: R() * W, y: R() * H, r: 1 + R() * 3.5, v: 20 + R() * 40, ph: R() * TAU }));
            snow = Array.from({ length: preview ? 20 : lite() ? 40 : 90 }, () => ({ x: R() * W, y: R() * H, v: 5 + R() * 10, s: 0.6 + R() * 1.4, ph: R() * TAU }));
        }
        setup();
        function fishAt(g, x, y, s, dir, t, ph) {
            const wag = Math.sin(t * 10 + ph) * 0.25;
            g.save(); g.translate(x, y); g.scale(dir, 1);
            g.fillStyle = C.fish; g.beginPath(); g.ellipse(0, 0, s, s * 0.38, 0, 0, TAU); g.fill();
            g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(-s * 1.5, -s * (0.4 + wag)); g.lineTo(-s * 1.5, s * (0.4 - wag)); g.closePath(); g.fill();
            g.fillStyle = "rgba(0,40,70,.5)"; g.fillRect(s * 0.4, -s * 0.1, s * 0.15, s * 0.15);
            g.restore();
        }

        return {
            resize(w, h) { W = w; H = h; setup(); },
            draw(g, t, dt, inp) {
                const px = inp.px || 0, py = inp.py || 0;
                if (!water) water = lin(g, 0, 0, 0, H, [[0, C.top], [0.45, C.mid], [1, C.bot]]);
                g.fillStyle = water; g.fillRect(0, 0, W, H);
                // the surface far above: caustic light rippling
                g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 1.6;
                for (let i = 0; i < 12; i++) {
                    const base = H * (0.02 + i * 0.03), a = (night ? 0.05 : 0.09) * (1 - i / 12);
                    g.strokeStyle = `rgba(${C.caustic},${a.toFixed(3)})`;
                    g.beginPath();
                    for (let x = -10; x <= W + 10; x += 16) { const y = base + Math.sin(x * 0.012 + t * (0.6 + i * 0.07) + i) * 10 + Math.sin(x * 0.031 - t * 0.9 + i * 2) * 5; x === -10 ? g.moveTo(x, y) : g.lineTo(x, y); }
                    g.stroke();
                }
                // rays turning slowly from the surface
                if (!rays) rays = lin(g, 0, 0, 0, H * 0.9, [[0, `rgba(${C.ray},${night ? 0.1 : 0.2})`], [1, `rgba(${C.ray},0)`]]);
                g.fillStyle = rays;
                for (let i = 0; i < 7; i++) {
                    const x = W * (0.1 + i * 0.14) + Math.sin(t * 0.15 + i) * 40 - px * 10, sw = 30 + (i % 3) * 25, lean = 80 + Math.sin(t * 0.2 + i * 2) * 40;
                    g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.4 + i * 1.3);
                    g.beginPath(); g.moveTo(x - sw * 0.4, 0); g.lineTo(x + sw * 0.4, 0); g.lineTo(x + lean + sw, H * 0.9); g.lineTo(x + lean - sw, H * 0.9); g.closePath(); g.fill();
                }
                g.globalAlpha = 1; g.restore();
                // the far city and its statue, then marine snow drifting in front of it
                g.drawImage(farCity, -W * 0.05 - px * 6, -py * 4);
                if (night) for (let i = 0; i < 10; i++) { const x = (W * 0.05 + i * W * 0.1 + Math.sin(i * 3) * 30) - px * 6; Worlds.glow(g, x, H * 0.6 + Math.sin(i * 7) * 10, 18, C.win, 0.12 + 0.08 * Math.sin(t + i)); }
                // the manta, now and then gliding across the middle distance
                nextManta -= dt;
                if (!manta && nextManta <= 0) manta = { x: -120, y: H * U.rand(0.3, 0.45), dir: 1, s: Math.min(W, H) * U.rand(0.05, 0.08) };
                if (manta) {
                    manta.x += 55 * dt;
                    const flap = Math.sin(t * 2) * 0.35, s = manta.s, x = manta.x - px * 8, y = manta.y + Math.sin(t * 0.8) * 8;
                    g.fillStyle = night ? "rgba(6,30,52,.85)" : "rgba(20,80,120,.7)";
                    g.beginPath(); g.moveTo(x + s * 0.9, y); g.quadraticCurveTo(x, y - s * (1.2 + flap), x - s * 0.4, y - s * (1.5 + flap)); g.quadraticCurveTo(x - s * 0.2, y, x - s * 0.4, y + s * (1.5 + flap)); g.quadraticCurveTo(x, y + s * (1.2 + flap), x + s * 0.9, y); g.fill();
                    g.lineWidth = 2; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x - s * 0.3, y); g.lineTo(x - s * 1.6, y + Math.sin(t * 3) * 6); g.stroke();
                    if (manta.x > W + 160) { manta = null; nextManta = U.rand(14, 24); }
                }
                g.drawImage(floorArt, -W * 0.05 - px * 9, H - floorArt.height - py * 5);
                // the broken arch and the temple, the temple's crystal pulsing with the city's heart
                g.drawImage(arch, W * 0.785 - px * 12, H * 0.86 - arch.height - py * 6);
                const tx = temple.at.x - temple.width / 2 - px * 14, ty = temple.at.y - temple.height - py * 7;
                g.drawImage(temple, tx, ty);
                const cx = tx + crystalAt.x, cy = ty + crystalAt.y - 14, pulse = 0.65 + 0.35 * Math.sin(t * 1.4) + 0.1 * Math.sin(t * 4.3);
                g.save(); g.globalCompositeOperation = "lighter";
                for (let i = 0; i < 8; i++) {
                    const a = t * 0.2 + i * TAU / 8, len = Math.min(W, H) * (0.18 + 0.05 * Math.sin(t + i));
                    g.strokeStyle = `rgba(${night ? "127,232,255" : "255,255,240"},${(0.08 * pulse).toFixed(3)})`; g.lineWidth = 6;
                    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
                }
                g.restore();
                Worlds.glow(g, cx, cy, 70 * pulse, C.crystal, night ? 0.75 : 0.5);
                g.save(); g.translate(cx, cy); g.rotate(Math.sin(t * 0.5) * 0.1);
                const cs = Math.min(W, H) * 0.018;
                g.fillStyle = C.crystal; g.beginPath(); g.moveTo(0, -cs * 2); g.lineTo(cs, 0); g.lineTo(0, cs * 1.4); g.lineTo(-cs, 0); g.closePath(); g.fill();
                g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.moveTo(0, -cs * 2); g.lineTo(cs, 0); g.lineTo(0, 0); g.closePath(); g.fill();
                g.restore();
                Worlds.glint(g, cx, cy - cs, cs * 1.6, pulse, "#ffffff");
                // schools of fish sweeping across, each fish wiggling in its place
                for (const sc of schools) {
                    sc.x += sc.dir * sc.sp * dt;
                    if (sc.x > W + 200) sc.x = -200; if (sc.x < -200) sc.x = W + 200;
                    const yy = sc.y + Math.sin(t * 0.5 + sc.ph) * 30 - py * 8;
                    for (const f of sc.fish) fishAt(g, sc.x + f.dx + Math.sin(t * 1.5 + f.ph) * 6 - px * 14, yy + f.dy + Math.cos(t * 1.2 + f.ph) * 5, 5, sc.dir, t, f.ph);
                }
                // jellyfish drifting up and sinking, glowing at night
                for (const j of jellies) {
                    const pulse = Math.max(0, Math.sin(t * 1.8 + j.ph)); j.y -= pulse * 22 * dt - 4 * dt;
                    if (j.y < -60) j.y = H + 40;
                    const x = j.x + Math.sin(t * 0.3 + j.ph) * 20 - px * 18, s = j.s * (1 + pulse * 0.12);
                    if (night) Worlds.glow(g, x, j.y, s * 4, j.c, 0.45);
                    g.fillStyle = night ? j.c : "rgba(255,200,255,.7)"; g.globalAlpha = 0.75;
                    g.beginPath(); g.ellipse(x, j.y, s, s * (0.8 - pulse * 0.2), 0, Math.PI, TAU); g.fill();
                    g.strokeStyle = g.fillStyle; g.lineWidth = 1.2;
                    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * s * 0.35, j.y); g.quadraticCurveTo(x + k * s * 0.35 + Math.sin(t * 2 + k) * 5, j.y + s * 1.5, x + k * s * 0.3, j.y + s * 2.6); g.stroke(); }
                    g.globalAlpha = 1;
                }
                // kelp behind the reef, the reef, kelp in front
                const sway = k => { g.save(); g.lineCap = "round"; for (const kp of kelp) if (kp.front === k) {
                    const x = kp.x - px * (k ? 26 : 18), base = H + 10;
                    g.strokeStyle = C.kelp[kp.c]; g.lineWidth = kp.w;
                    g.beginPath(); g.moveTo(x, base);
                    for (let s = 1; s <= 8; s++) { const u = s / 8; g.lineTo(x + Math.sin(t * 0.8 + kp.ph + u * 3) * 18 * u, base - kp.h * u); }
                    g.stroke();
                    g.fillStyle = C.kelp[1 - kp.c];
                    for (let s = 2; s <= 7; s += 2) { const u = s / 8, lx = x + Math.sin(t * 0.8 + kp.ph + u * 3) * 18 * u, ly = base - kp.h * u; g.beginPath(); g.ellipse(lx + 7, ly, 9, 3.5, -0.5 + Math.sin(t + s) * 0.2, 0, TAU); g.fill(); }
                } g.restore(); };
                sway(false);
                g.drawImage(reef, -px * 20, H - reef.height - py * 6);
                sway(true);
                // bubbles rising, marine snow sinking
                for (const b of bubbles) {
                    b.y -= b.v * dt; if (b.y < -10) { b.y = H + 10; b.x = Math.random() * W; }
                    const x = b.x + Math.sin(t * 2 + b.ph) * 4 - px * 16;
                    g.strokeStyle = night ? "rgba(190,240,255,.55)" : "rgba(255,255,255,.75)"; g.lineWidth = 1;
                    g.beginPath(); g.arc(x, b.y, b.r, 0, TAU); g.stroke();
                    g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(x - b.r * 0.4, b.y - b.r * 0.5, 1.2, 1.2);
                }
                g.fillStyle = night ? "rgba(200,230,255,.45)" : "rgba(255,255,255,.55)";
                for (const s of snow) {
                    s.y += s.v * dt; if (s.y > H + 5) { s.y = -5; s.x = Math.random() * W; }
                    g.fillRect(s.x + Math.sin(t * 0.6 + s.ph) * 8 - px * 10, s.y, s.s, s.s);
                }
            }
        };
    };
})();
