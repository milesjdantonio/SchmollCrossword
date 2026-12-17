// The Celestial Rift's background (effects/worlds/rift.ts uses it, and so does the scene worker, art/lazy/scene-worker.ts).
const TAU = Math.PI * 2;

export function RiftScene(W: number, H: number, opts) {
        const night = opts.theme !== "light", preview = !!opts.preview;
        let sky: CanvasGradient, nebula, stars, ruins, shards, feathers, motes, mist, tear, sparks = [], shooters = [], nextShoot = 2;

        // the old prison's ruins, drawn once: a broken fluted column, an arch, a tiled floor slab, a stone wing
        const MARBLE = night ? ["#cfc4e6", "#8a7cae", "#5e5286"] : ["#fffaf0", "#e2d6c2", "#bfae94"];
        const TRIM = night ? "#e8c66a" : "#d9a640";
        function sprite(kind: string, s: number) {
            const w = Math.ceil(s * 2.4), h = Math.ceil(s * (kind === "column" ? 3.4 : 3)), cv = Worlds.canvas(w, h), g = cv.getContext("2d");   // (the column's rock base reaches lower)
            const lg = g.createLinearGradient(0, 0, w, 0);
            lg.addColorStop(0, MARBLE[1]); lg.addColorStop(0.35, MARBLE[0]); lg.addColorStop(1, MARBLE[2]);
            g.translate(w / 2, h * 0.55);
            g.lineJoin = "round";
            if (kind === "column") {
                const cw = s * 0.42, top = -s * 1.1, bot = s * 0.9;
                g.fillStyle = lg;
                g.beginPath(); g.moveTo(-cw / 2, bot); g.lineTo(-cw / 2, top + s * 0.1); g.lineTo(-cw * 0.2, top - s * 0.08); g.lineTo(cw * 0.05, top + s * 0.06); g.lineTo(cw * 0.3, top - s * 0.16); g.lineTo(cw / 2, top + s * 0.05); g.lineTo(cw / 2, bot); g.closePath(); g.fill();
                g.strokeStyle = "rgba(60,40,90,.25)"; g.lineWidth = Math.max(1, s * 0.02);
                for (let i = 1; i < 5; i++) { const x = -cw / 2 + (cw * i) / 5; g.beginPath(); g.moveTo(x, bot - s * 0.05); g.lineTo(x, top + s * 0.12); g.stroke(); }
                g.fillStyle = MARBLE[0]; g.fillRect(-cw * 0.75, bot, cw * 1.5, s * 0.16); g.fillStyle = MARBLE[2]; g.fillRect(-cw * 0.75, bot + s * 0.12, cw * 1.5, s * 0.06);
                g.strokeStyle = TRIM; g.lineWidth = Math.max(1, s * 0.035); g.beginPath(); g.moveTo(-cw * 0.75, bot + s * 0.02); g.lineTo(cw * 0.75, bot + s * 0.02); g.stroke();
                // a jagged rock base it was torn out with
                g.fillStyle = night ? "#3a2f5a" : "#9a8a72";
                g.beginPath(); g.moveTo(-cw, bot + s * 0.18); g.lineTo(cw, bot + s * 0.18); g.lineTo(cw * 0.6, bot + s * 0.55); g.lineTo(cw * 0.1, bot + s * 0.42); g.lineTo(-cw * 0.3, bot + s * 0.7); g.lineTo(-cw * 0.8, bot + s * 0.4); g.closePath(); g.fill();
            } else if (kind === "arch") {
                g.fillStyle = lg;
                g.beginPath(); g.moveTo(-s, s * 0.8); g.lineTo(-s, -s * 0.1); g.arc(0, -s * 0.1, s, Math.PI, 0); g.lineTo(s, s * 0.8); g.lineTo(s * 0.7, s * 0.8); g.lineTo(s * 0.7, -s * 0.1); g.arc(0, -s * 0.1, s * 0.7, 0, Math.PI, true); g.lineTo(-s * 0.7, s * 0.8); g.closePath(); g.fill();
                // a chunk broken off the right side
                g.globalCompositeOperation = "destination-out";
                g.beginPath(); g.moveTo(s * 1.1, -s * 0.4); g.lineTo(s * 0.55, -s * 0.2); g.lineTo(s * 0.8, s * 0.2); g.lineTo(s * 1.1, s * 0.3); g.fill();
                g.globalCompositeOperation = "source-over";
                g.strokeStyle = TRIM; g.lineWidth = Math.max(1, s * 0.04);
                g.beginPath(); g.arc(0, -s * 0.1, s * 0.85, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
                g.fillStyle = TRIM; g.beginPath(); g.moveTo(0, -s * 1.18); g.lineTo(s * 0.08, -s * 1.06); g.lineTo(0, -s * 0.96); g.lineTo(-s * 0.08, -s * 1.06); g.fill();
            } else if (kind === "slab") {
                g.fillStyle = night ? "#3a2f5a" : "#a8977c";
                g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.lineTo(s * 0.5, s * 0.75); g.lineTo(-s * 0.1, s * 0.55); g.lineTo(-s * 0.7, s * 0.85); g.closePath(); g.fill();
                g.fillStyle = lg; g.fillRect(-s, -s * 0.16, s * 2, s * 0.18);
                for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? (night ? "#6b4fb3" : "#7aa8d6") : TRIM; g.fillRect(-s + i * s / 3 + s * 0.03, -s * 0.13, s / 3 - s * 0.06, s * 0.11); }
                // a little broken pillar stump and a fallen stone ball on it
                g.fillStyle = lg; g.fillRect(-s * 0.55, -s * 0.62, s * 0.24, s * 0.48);
                g.fillStyle = MARBLE[0]; g.beginPath(); g.arc(s * 0.45, -s * 0.3, s * 0.15, 0, TAU); g.fill();
            } else {                                            // a stone wing, fallen from a statue
                g.fillStyle = lg;
                g.beginPath(); g.moveTo(-s * 0.9, s * 0.4);
                for (let i = 0; i <= 5; i++) { const a = Math.PI * (1.05 + i * 0.13), r = s * (0.9 + (i % 2) * 0.12); g.quadraticCurveTo(Math.cos(a - 0.08) * r * 1.1, Math.sin(a - 0.08) * r * 1.1 - s * 0.1, Math.cos(a) * r, Math.sin(a) * r - s * 0.1); }
                g.lineTo(s * 0.4, s * 0.1); g.closePath(); g.fill();
                g.strokeStyle = "rgba(60,40,90,.3)"; g.lineWidth = Math.max(1, s * 0.025);
                for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(s * 0.3, s * 0.05); g.quadraticCurveTo(-s * 0.2, -s * (0.2 + i * 0.15), -s * (0.75 - i * 0.05), -s * (0.25 + i * 0.22)); g.stroke(); }
                g.strokeStyle = TRIM; g.lineWidth = Math.max(1, s * 0.04); g.beginPath(); g.moveTo(-s * 0.9, s * 0.4); g.lineTo(s * 0.4, s * 0.1); g.stroke();
            }
            return cv;
        }
        // a puff of cloud (day) or mist (night), drawn once
        function puff(w: number, h: number) {
            const cv = Worlds.canvas(w, h), g = cv.getContext("2d"), R = U.rng(w + h);
            for (let i = 0; i < 26; i++) {
                const x = R() * w, y = h * (0.35 + R() * 0.5), r = h * (0.2 + R() * 0.3);
                const gr = g.createRadialGradient(x, y, 0, x, y, r);
                const c = night ? "120,80,200" : "255,250,240";
                gr.addColorStop(0, `rgba(${c},${night ? 0.32 : 0.95})`); gr.addColorStop(1, `rgba(${c},0)`);
                g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
            }
            if (!night) {                                       // warm light on the cloud tops
                g.globalCompositeOperation = "source-atop";
                const lg = g.createLinearGradient(0, 0, 0, h);
                lg.addColorStop(0, "rgba(255,214,150,.55)"); lg.addColorStop(0.6, "rgba(255,255,255,0)"); lg.addColorStop(1, "rgba(200,170,230,.35)");
                g.fillStyle = lg; g.fillRect(0, 0, w, h);
            }
            return cv;
        }
        function setup() {
            const R = U.rng(1616), unit = Math.min(W, H);
            sky = null;
            stars = Array.from({ length: preview ? 50 : night ? 240 : 70 }, () => ({ x: R() * W, y: R() * H * 0.9, r: 0.5 + R() * 1.6, tw: R() * TAU, z: 0.3 + R() * 0.7 }));
            // the nebula: soft clouds of colour, drawn once, larger than the screen so it can drift
            nebula = Worlds.canvas(W * 1.3, H * 1.3);
            {
                const g = nebula.getContext("2d"), cols = night ? ["107,63,214", "214,95,168", "63,200,214", "155,107,255"] : ["201,168,255", "255,207,158", "255,179,217", "255,236,180"];
                for (let i = 0; i < (preview ? 14 : 40); i++) {
                    const x = R() * W * 1.3, y = R() * H * 1.1, r = unit * (0.12 + R() * 0.32), c = cols[i % cols.length];
                    const gr = g.createRadialGradient(x, y, 0, x, y, r);
                    gr.addColorStop(0, `rgba(${c},${night ? 0.13 : 0.2})`); gr.addColorStop(1, `rgba(${c},0)`);
                    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
                }
            }
            // THE TEAR: a jagged wound across the upper sky, wide in the middle, with little side cracks
            const N = 34, x0 = W * 0.5, y0 = -H * 0.04, x1 = W * 1.06, y1 = H * 0.5, wMax = unit * 0.055;
            const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang);
            const top = [], bot = [], mid = [];
            for (let i = 0; i <= N; i++) {
                // the middle line wanders; the edges sit either side of it along the normal (n = nx, ny), jagged
                const u = i / N, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * 7.3) * unit * 0.025;
                const w = wMax * Math.pow(Math.sin(Math.PI * u), 0.85) * (0.75 + R() * 0.5) + 1;
                top.push([x - nx * w + (R() - 0.5) * 8, y - ny * w + (R() - 0.5) * 6]);
                bot.push([x + nx * w * 0.9 + (R() - 0.5) * 8, y + ny * w * 0.9 + (R() - 0.5) * 6]);
                mid.push([x, y]);
            }
            const path = new Path2D();
            top.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
            for (let i = bot.length - 1; i >= 0; i--) path.lineTo(bot[i][0], bot[i][1]);
            path.closePath();
            const edge = (list: number[][]) => { const p = new Path2D(); list.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };
            const branches = new Path2D();
            for (let i = 3; i < N - 3; i += 3) {
                const side = i % 2 ? top : bot, [x, y] = side[i], dir = side === top ? -1 : 1;
                let px = x, py = y;
                branches.moveTo(px, py);
                for (let k = 0; k < 3; k++) { px += (R() - 0.5) * unit * 0.05; py += dir * unit * (0.015 + R() * 0.02); branches.lineTo(px, py); }
            }
            const c = mid[Math.floor(N / 2)];
            tear = { path, top: edge(top), bot: edge(bot), branches, mid, pts: [...top, ...bot], cx: c[0], cy: c[1], nx, ny, wMax, inner: null };
            ruins = [
                { kind: "column", x: W * 0.12, y: H * 0.62, s: unit * 0.12, z: 0.9, ph: 0, lantern: true, rot: -0.12 },
                { kind: "arch", x: W * 0.84, y: H * 0.58, s: unit * 0.1, z: 0.75, ph: 1.4, lantern: true, rot: 0.08 },
                { kind: "slab", x: W * 0.62, y: H * 0.76, s: unit * 0.09, z: 1.05, ph: 2.2, lantern: false, rot: -0.04 },
                { kind: "wing", x: W * 0.34, y: H * 0.5, s: unit * 0.07, z: 0.55, ph: 3.3, lantern: true, rot: 0.2 },
                { kind: "column", x: W * 0.5, y: H * 0.46, s: unit * 0.05, z: 0.4, ph: 4.1, lantern: false, rot: 0.3 }
            ].map(r => ({ ...r, img: sprite(r.kind, r.s) }));
            shards = Array.from({ length: preview ? 4 : 8 }, (_, i) => ({ a: (i / 8) * TAU, r: unit * (0.1 + R() * 0.14), sp: (0.1 + R() * 0.15) * (i % 2 ? 1 : -1), s: unit * (0.012 + R() * 0.014), h: R() * TAU }));
            feathers = Array.from({ length: preview ? 6 : 26 }, () => newFeather(R, true));
            motes = Array.from({ length: preview ? 14 : 60 }, () => ({ x: R() * W, y: R() * H, sp: 10 + R() * 26, ph: R() * TAU, r: 0.8 + R() * 1.8 }));
            mist = [puff(Math.max(400, W * 0.7), Math.max(140, H * 0.22)), puff(Math.max(400, W * 0.9), Math.max(160, H * 0.26))];
            sparks = [];
        }
        function newFeather(R = Math.random, initial = false) {
            const dark = night ? (R() < 0.45) : false;
            return { x: R() * W, y: initial ? R() * H : -30, vy: 18 + R() * 22, sway: 0.6 + R() * 1.2, ph: R() * TAU, s: 0.7 + R() * 0.8, rot: R() * TAU, dark, gold: !night && R() < 0.3 };
        }
        setup();

        function drawFeather(g: CanvasRenderingContext2D, f, x: number, y: number, t: number) {
            const a = Math.sin(t * f.sway + f.ph) * 0.9 + f.rot;
            g.save(); g.translate(x, y); g.rotate(a); g.scale(f.s, f.s);
            g.fillStyle = f.dark ? "#2a1d3f" : f.gold ? "#ffe2a0" : "#ffffff";
            g.globalAlpha = f.dark ? 0.85 : 0.9;
            g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(7, -6, 4, 10); g.lineTo(0, 14); g.lineTo(-4, 10); g.quadraticCurveTo(-7, -6, 0, -14); g.fill();
            g.strokeStyle = f.dark ? "rgba(155,107,255,.6)" : "rgba(180,150,110,.6)"; g.lineWidth = 0.8;
            g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 16); g.stroke();
            for (let i = -8; i < 10; i += 4) { g.beginPath(); g.moveTo(0, i); g.lineTo(5, i - 3); g.moveTo(0, i); g.lineTo(-5, i - 3); g.stroke(); }
            g.globalAlpha = 1;
            g.restore();
        }
        // where each ruin's lantern hangs from, in its own size: the tip of the column's rock base, the underside of
        // the arch's crown, the wing's lower edge
        const HOOK = { column: [0.25, 1.42], arch: [0.22, -0.74], wing: [-0.2, 0.22], slab: [0, 0.6] };
        // a crystal lantern of starlight hanging off a ruin on a thin golden cord, swaying
        function drawLantern(g: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, ph) {
            const sway = Math.sin(t * 0.9 + ph) * 0.18, len = s * 0.8;
            const ex = x + Math.sin(sway) * len, ey = y + Math.cos(sway) * len;
            g.strokeStyle = TRIM; g.lineWidth = Math.max(1, s * 0.02);
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(sway) * len * 0.3, y + len * 0.55, ex, ey); g.stroke();
            const w = s * 0.1, h = s * 0.26, lit = 0.55 + 0.25 * Math.sin(t * 2 + ph);
            g.save(); g.translate(ex, ey); g.rotate(-sway);
            Worlds.glow(g, 0, h * 0.45, h * 1.5, night ? "#c49bff" : "#ffd06b", lit);
            g.fillStyle = TRIM; g.fillRect(-w * 0.45, -h * 0.06, w * 0.9, h * 0.08);       // its little gold cap
            g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h * 0.35); g.lineTo(0, h); g.lineTo(-w, h * 0.35); g.closePath();
            const cg = g.createLinearGradient(-w, 0, w, h);
            cg.addColorStop(0, "#fff6d8"); cg.addColorStop(0.5, night ? "#c49bff" : "#ffd06b"); cg.addColorStop(1, night ? "#6b3fd6" : "#e8a840");
            g.fillStyle = cg; g.fill(); g.lineWidth = Math.max(1, s * 0.015); g.strokeStyle = TRIM; g.stroke();
            g.beginPath(); g.moveTo(0, 0); g.lineTo(0, h); g.moveTo(-w, h * 0.35); g.lineTo(w, h * 0.35); g.strokeStyle = "rgba(255,255,255,.5)"; g.stroke();
            g.restore();
            Worlds.glint(g, ex, ey + h * 0.35, s * 0.1, 0.5 + 0.5 * Math.sin(t * 3 + ph), "#fff3c4");
        }

        return {
            resize(w: number, h: number) { W = w; H = h; setup(); },
            draw(g: CanvasRenderingContext2D, t: number, dt: number, inp) {
                if (!sky) {
                    sky = g.createLinearGradient(0, 0, 0, H);
                    if (night) { sky.addColorStop(0, "#04020f"); sky.addColorStop(0.45, "#140834"); sky.addColorStop(0.8, "#28104a"); sky.addColorStop(1, "#3a1a5a"); }
                    else { sky.addColorStop(0, "#f9ecff"); sky.addColorStop(0.4, "#ffeedd"); sky.addColorStop(0.75, "#ffe1b8"); sky.addColorStop(1, "#ffd6a6"); }
                    tear.inner = g.createLinearGradient(tear.cx + tear.nx * -tear.wMax, tear.cy - tear.ny * tear.wMax, tear.cx - tear.nx * -tear.wMax, tear.cy + tear.ny * tear.wMax);
                    if (night) { tear.inner.addColorStop(0, "#ffb86b"); tear.inner.addColorStop(0.45, "#fff6d8"); tear.inner.addColorStop(0.55, "#ffe7a3"); tear.inner.addColorStop(1, "#c46bff"); }
                    else { tear.inner.addColorStop(0, "#2a0f5a"); tear.inner.addColorStop(0.45, "#7a3cff"); tear.inner.addColorStop(0.55, "#4a1f9a"); tear.inner.addColorStop(1, "#14062e"); }
                }
                g.fillStyle = sky; g.fillRect(0, 0, W, H);
                const px = inp.px, py = inp.py;
                // stars, nearer ones drifting more with the pointer
                for (const s of stars) {
                    const tw = Math.abs(Math.sin(t * (0.6 + s.z) + s.tw)), x = s.x - px * 6 * s.z, y = s.y - py * 4 * s.z;
                    g.fillStyle = night ? `rgba(255,248,230,${(0.25 + 0.75 * tw).toFixed(2)})` : `rgba(255,190,120,${(0.15 + 0.45 * tw).toFixed(2)})`;
                    g.fillRect(x, y, s.r, s.r);
                    if (s.r > 1.3) Worlds.twinkle(g, x + s.r / 2, y + s.r / 2, s.r, tw, night ? "rgb(255,240,200)" : "rgb(255,200,140)");
                }
                g.drawImage(nebula, -W * 0.15 - px * 14 + Math.sin(t * 0.03) * W * 0.05, -H * 0.12 - py * 10);
                // light pouring out of the tear: slow god rays (day: the dawn sun's rays from the top left too)
                const pulse = 0.8 + 0.2 * Math.sin(t * 1.3) + 0.08 * Math.sin(t * 3.7);
                g.save();
                g.globalCompositeOperation = "lighter";
                const ox = tear.cx - px * 10, oy = tear.cy - py * 8;
                for (let i = 0; i < 9; i++) {
                    const a = Math.PI * 0.55 + i * 0.13 + Math.sin(t * 0.15 + i) * 0.05, len = Math.hypot(W, H);
                    const grd = g.createLinearGradient(ox, oy, ox + Math.cos(a) * len * 0.8, oy + Math.sin(a) * len * 0.8);
                    grd.addColorStop(0, night ? `rgba(255,220,150,${(0.08 * pulse).toFixed(3)})` : `rgba(155,90,255,${(0.06 * pulse).toFixed(3)})`); grd.addColorStop(1, "rgba(255,220,150,0)");
                    g.fillStyle = grd;
                    g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a - 0.05) * len, oy + Math.sin(a - 0.05) * len); g.lineTo(ox + Math.cos(a + 0.05) * len, oy + Math.sin(a + 0.05) * len); g.closePath(); g.fill();
                }
                g.restore();
                // the tear itself
                g.save();
                g.translate(-px * 10, -py * 8);
                g.save();
                g.globalCompositeOperation = night ? "lighter" : "source-over";
                g.strokeStyle = night ? `rgba(255,190,110,${(0.14 * pulse).toFixed(3)})` : `rgba(122,60,255,${(0.12 * pulse).toFixed(3)})`;
                g.lineWidth = tear.wMax * 1.2; g.lineJoin = "round"; g.stroke(tear.path);
                g.lineWidth = tear.wMax * 0.5; g.strokeStyle = night ? `rgba(255,230,170,${(0.24 * pulse).toFixed(3)})` : `rgba(90,30,200,${(0.18 * pulse).toFixed(3)})`; g.stroke(tear.path);
                g.restore();
                g.globalAlpha = night ? 0.88 : 0.92; g.fillStyle = tear.inner; g.fill(tear.path); g.globalAlpha = 1;
                // inside: the light of the other side, clouds of glow drifting through it and stars
                g.save();
                g.clip(tear.path);
                g.globalCompositeOperation = "lighter";
                for (let i = 0; i < 7; i++) {
                    const m = tear.mid[Math.floor(((i / 7) + t * 0.01) % 1 * (tear.mid.length - 1))];
                    Worlds.glow(g, m[0] + Math.sin(t * 0.4 + i) * 30, m[1], tear.wMax * (1.4 + Math.sin(t * 0.7 + i * 2) * 0.4), night ? "#fff2c4" : "#b48cff", 0.55 * pulse);
                }
                for (let i = 0; i < 24; i++) {
                    const m = tear.mid[(i * 7) % tear.mid.length], tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
                    Worlds.glint(g, m[0] + Math.sin(i * 3.1) * tear.wMax * 0.5, m[1] + Math.cos(i * 2.3) * tear.wMax * 0.35, 4 + tw * 5, tw, night ? "#ffffff" : "#e3c8ff");
                }
                g.restore();
                // the burning edges and the little cracks off them
                g.save();
                g.globalCompositeOperation = night ? "lighter" : "source-over";
                g.lineJoin = "round";
                g.strokeStyle = night ? "#ffe7a3" : "#4a1f9a"; g.lineWidth = 2.4;
                g.stroke(tear.top); g.stroke(tear.bot);
                g.strokeStyle = night ? `rgba(255,214,120,${(0.5 * pulse).toFixed(3)})` : `rgba(90,40,180,${(0.45 * pulse).toFixed(3)})`; g.lineWidth = 1.3; g.stroke(tear.branches);
                g.restore();
                g.restore();
                // sparks of light (night) or drops of violet corruption (day) shed from the edges
                if (!preview && sparks.length < 60 && Math.random() < dt * 22) {
                    const p = U.pick(tear.pts);
                    sparks.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 30, life: 1.2 + Math.random() * 1.4, age: 0 });
                }
                for (const s of sparks) {
                    s.age += dt; s.vy += 28 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
                    const k = 1 - s.age / s.life, x = s.x - px * 10, y = s.y - py * 8;
                    if (night) { Worlds.glow(g, x, y, 6, "#ffd06b", k); g.fillStyle = `rgba(255,246,214,${k.toFixed(2)})`; g.fillRect(x - 1, y - 1, 2, 2); }
                    else { g.fillStyle = `rgba(110,50,220,${(0.75 * k).toFixed(2)})`; g.beginPath(); g.ellipse(x, y, 1.6, 2.8, 0, 0, TAU); g.fill(); }
                }
                sparks = sparks.filter(s => s.age < s.life);
                // crystal shards circling the tear's heart
                for (const sh of shards) {
                    const a = sh.a + t * sh.sp, x = tear.cx + Math.cos(a) * sh.r * 1.6 - px * 18, y = tear.cy + Math.sin(a) * sh.r * 0.55 - py * 12, s = sh.s;
                    const front = Math.sin(a) > 0;
                    g.save(); g.translate(x, y); g.rotate(a * 2 + sh.h);
                    g.fillStyle = night ? (front ? "#d9c4ff" : "#8a6bd6") : (front ? "#c9a8ff" : "#9a7ad6");
                    g.beginPath(); g.moveTo(0, -s * 2); g.lineTo(s, 0); g.lineTo(0, s * 2); g.lineTo(-s, 0); g.closePath(); g.fill();
                    g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(0, -s * 2); g.lineTo(s, 0); g.lineTo(0, 0); g.closePath(); g.fill();
                    g.restore();
                    if (front) Worlds.glint(g, x, y - s, s * 1.6, 0.5 + 0.5 * Math.sin(t * 5 + sh.h), "#ffffff");
                }
                // the prison's ruins, bobbing at their depths, lanterns hanging
                for (const r of ruins) {
                    const x = r.x - px * 24 * r.z, y = r.y + Math.sin(t * 0.5 + r.ph) * 10 * r.z - py * 10 * r.z;
                    g.save(); g.translate(x, y); g.rotate(r.rot + Math.sin(t * 0.3 + r.ph) * 0.03);
                    g.globalAlpha = 0.55 + r.z * 0.4;
                    g.drawImage(r.img, -r.img.width / 2, -r.img.height * 0.55);
                    g.globalAlpha = 1;
                    if (r.lantern) {                            // hung from a point on the stone itself, the cord straight down
                        const [hx, hy] = HOOK[r.kind];
                        g.translate(r.s * hx, r.s * hy); g.rotate(-(r.rot + Math.sin(t * 0.3 + r.ph) * 0.03));
                        g.strokeStyle = TRIM; g.lineWidth = Math.max(1, r.s * 0.025);
                        g.beginPath(); g.arc(0, r.s * 0.03, r.s * 0.035, 0, TAU); g.stroke();
                        drawLantern(g, 0, r.s * 0.065, r.s, t, r.ph);
                    }
                    g.restore();
                }
                // feathers falling, black ones too at night (the angel's)
                for (let i = 0; i < feathers.length; i++) {
                    const f = feathers[i];
                    f.y += f.vy * dt;
                    if (f.y > H + 30) feathers[i] = newFeather();
                    drawFeather(g, f, f.x + Math.sin(t * f.sway + f.ph) * 30 - px * 16, f.y - py * 8, t);
                }
                // golden motes rising
                for (const m of motes) {
                    m.y -= m.sp * dt; if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
                    const x = m.x + Math.sin(t * 0.8 + m.ph) * 14 - px * 10, k = 0.5 + 0.5 * Math.sin(t * 2 + m.ph);
                    Worlds.glow(g, x, m.y, m.r * 5, night ? "#ffd06b" : "#ffb347", 0.35 + 0.4 * k);
                    g.fillStyle = night ? "#fff6d8" : "#fff2c4"; g.beginPath(); g.arc(x, m.y, m.r * 0.7, 0, TAU); g.fill();
                }
                // a shooting star now and then
                nextShoot -= dt;
                if (!preview && nextShoot <= 0) { shooters.push({ x: W * U.rand(0.2, 1.1), y: H * U.rand(0, 0.3), vx: -U.rand(380, 600), vy: U.rand(160, 260), age: 0 }); nextShoot = U.rand(5, 11); }
                for (const s of shooters) {
                    s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
                    const k = Math.max(0, 1 - s.age / 1.4), lg = g.createLinearGradient(s.x, s.y, s.x - s.vx * 0.18, s.y - s.vy * 0.18);
                    lg.addColorStop(0, night ? `rgba(255,250,230,${k})` : `rgba(255,170,90,${k * 0.8})`); lg.addColorStop(1, "rgba(255,250,230,0)");
                    g.strokeStyle = lg; g.lineWidth = 2.2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.18, s.y - s.vy * 0.18); g.stroke();
                    Worlds.glow(g, s.x, s.y, 10, night ? "#ffffff" : "#ffcf8a", k);
                }
                shooters = shooters.filter(s => s.age < 1.4);
                // the sea of mist (night) or clouds (day) below
                for (let i = 0; i < 2; i++) {
                    const m = mist[i], speed = i ? 9 : 5, off = ((t * speed) % m.width), y = H - m.height * (i ? 0.85 : 1.15) - py * (6 + i * 6);
                    for (let x = -off - px * (10 + i * 14); x < W + m.width; x += m.width) g.drawImage(m, x, y);
                }
            }
        };
    }
