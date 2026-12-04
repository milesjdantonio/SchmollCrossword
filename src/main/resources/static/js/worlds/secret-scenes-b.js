// The secret worlds' backgrounds, part two: the Sunken Dunes and the Lava Cave (see secret-scenes-a.js).
(() => {
    const { TAU, lerp, lite, lin, rad, layer } = SecretScenes.kit;

    // =============================================================================================================
    // The Sunken Dunes: a vast desert under a huge sky (night: the milky way and an enormous moon; day: a blazing
    // sun). Dunes in layers with lit crests and shadowed faces; a colossal stone face half sunk in the sand, a tilted
    // obelisk with glowing glyphs, the ribcage of some ancient beast. And the Sandworm: now and then it breaches far
    // off, arcing out of the dunes and diving back in a cascade of sand; between times a ridge travels under the sand.
    // =============================================================================================================
    SecretScenes.dunes = function (W, H, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        const C = night
            ? { sky: ["#03061a", "#141238", "#3a2448", "#7a4a4a"], dune: [["#4a3a5a", "#2a2040"], ["#6a4a4a", "#3a2836"], ["#8a5e44", "#4a3028"], ["#a8744c", "#5a3a24"]], lit: "rgba(200,210,255,.22)", mesa: "#24182e",
                stone: ["#6a5a6a", "#3a2e3e"], glyph: "#7fe8ff", worm: ["#5a3a2a", "#2e1c14", "#8a5a3a"], sand: ["#a8744c", "#d9a868", "#6a4a34"], dust: "200,160,120" }
            : { sky: ["#1f5fc4", "#6aaee8", "#bfe0f2", "#ffe2a8"], dune: [["#e8b878", "#c99050"], ["#e0a860", "#b87a3a"], ["#d89850", "#a86a2a"], ["#f0b868", "#b8783a"]], lit: "rgba(255,246,210,.45)", mesa: "#c98a58",
                stone: ["#e0c49a", "#a8865c"], glyph: "#ff8a3a", worm: ["#9a6a44", "#5a3a22", "#c8945a"], sand: ["#e0b872", "#f2d39a", "#c9974f"], dust: "240,210,160" };
        let sky, stars, band, mesas, dunes, ruins, ribs, horizon, worm = null, nextWorm = preview ? 999 : 5, ridge, grains = [], streaks, devil = null, nextDevil = preview ? 999 : 9, shooters = [], nextShoot = 3;

        function crest(R, base, amp, n) {                         // a dune line: a few long swells and sharp ridges
            const k = Array.from({ length: 4 }, () => ({ f: (0.6 + R() * 2.4) * TAU / W, p: R() * TAU, a: amp * (0.3 + R() * 0.7) }));
            return Array.from({ length: n + 1 }, (_, i) => { const x = (i / n) * W * 1.2 - W * 0.1; return [x, base - k.reduce((s, q) => s + Math.abs(Math.sin(x * q.f + q.p)) * q.a, 0) * 0.7]; });
        }
        function setup() {
            const R = U.rng(9191), unit = Math.min(W, H);
            horizon = H * 0.5; sky = null;
            stars = Array.from({ length: preview ? 40 : night ? 260 : 0 }, () => ({ x: R() * W, y: R() * horizon * 1.05, r: 0.4 + R() * 1.5, ph: R() * TAU }));
            // the milky way: a soft band of light and dust across the night sky (drawn once)
            band = night ? layer(W, horizon, g => {
                g.translate(W * 0.5, horizon * 0.5); g.rotate(-0.42);
                for (let i = 0; i < (preview ? 30 : 120); i++) {
                    const x = (R() - 0.5) * W * 1.4, y = (R() - 0.5) * horizon * 0.25, r = unit * (0.04 + R() * 0.12), c = R() < 0.3 ? "200,170,255" : R() < 0.5 ? "255,220,200" : "220,230,255";
                    g.fillStyle = rad(g, x, y, 0, r, [[0, `rgba(${c},.09)`], [1, `rgba(${c},0)`]]); g.fillRect(x - r, y - r, r * 2, r * 2);
                }
                for (let i = 0; i < (preview ? 200 : 900); i++) { const x = (R() - 0.5) * W * 1.4, y = (R() - 0.5) * horizon * 0.22 * (0.4 + R()), a = R() * 0.7; g.fillStyle = `rgba(255,250,240,${a.toFixed(2)})`; g.fillRect(x, y, 1, 1); }
            }) : null;
            // flat-topped mesas on the far horizon
            mesas = layer(W * 1.2, H, g => {
                g.fillStyle = C.mesa;
                for (let x = -20; x < W * 1.2; x += unit * (0.12 + R() * 0.2)) {
                    if (R() < 0.35) continue;
                    const w = unit * (0.08 + R() * 0.16), h = H * (0.03 + R() * 0.06);
                    g.beginPath(); g.moveTo(x - w * 0.3, horizon); g.lineTo(x, horizon - h); g.lineTo(x + w, horizon - h * (0.9 + R() * 0.2)); g.lineTo(x + w * 1.3, horizon); g.closePath(); g.fill();
                }
                g.globalCompositeOperation = "source-atop";
                g.fillStyle = lin(g, 0, horizon - H * 0.1, 0, horizon, [[0, night ? "rgba(122,74,74,.5)" : "rgba(255,226,168,.6)"], [1, "rgba(0,0,0,0)"]]);
                g.fillRect(0, 0, W * 1.2, H);
            });
            // four layers of dunes, far to near, each with its sunlit side and its shadow side
            dunes = [0, 1, 2, 3].map(i => {
                const base = lerp(horizon + H * 0.03, H * 0.86, i / 3), amp = H * lerp(0.05, 0.14, i / 3), pts = crest(R, base, amp, 60);
                const img = layer(W * 1.2, H, g => {
                    g.translate(W * 0.1, 0);
                    const path = new Path2D(); path.moveTo(pts[0][0], H); pts.forEach(([x, y]) => path.lineTo(x, y)); path.lineTo(pts[pts.length - 1][0], H); path.closePath();
                    g.fillStyle = lin(g, 0, base - amp, 0, H, [[0, C.dune[i][0]], [1, C.dune[i][1]]]); g.fill(path);
                    // the shadow side of each ridge (the light comes from the left)
                    g.save(); g.clip(path);
                    g.fillStyle = night ? "rgba(10,6,30,.35)" : "rgba(120,60,20,.28)";
                    for (let j = 1; j < pts.length - 1; j++) {
                        const [x0, y0] = pts[j], [x1, y1] = pts[j + 1];
                        if (y1 > y0) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + (x1 - x0) * 0.6, H); g.lineTo(x0 + (x1 - x0) * 0.3, H); g.closePath(); g.fill(); }
                    }
                    // wind ripples across the sand
                    g.strokeStyle = night ? "rgba(255,255,255,.05)" : "rgba(120,70,20,.14)"; g.lineWidth = 1;
                    for (let k = 0; k < 40; k++) { const x = R() * W * 1.2, y = base - amp * R() + H * 0.05 * (i + 1) * R(), w = unit * (0.04 + R() * 0.1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke(); }
                    g.restore();
                    // the lit crest line
                    g.strokeStyle = C.lit; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
                });
                return { img, pts, z: 0.3 + i * 0.25 };
            });
            // the colossal half-buried face, the tilted obelisk, the ribcage (each drawn once, set into the dunes)
            const fs = unit * 0.2;
            ruins = {
                face: layer(fs * 2.4, fs * 2, g => {
                    g.translate(fs * 1.2, fs * 1.4);
                    g.fillStyle = lin(g, -fs, 0, fs, 0, [[0, C.stone[1]], [0.4, C.stone[0]], [1, C.stone[1]]]);
                    g.beginPath(); g.moveTo(-fs * 1.1, fs * 0.6); g.lineTo(-fs * 1.1, -fs * 0.6); g.quadraticCurveTo(-fs, -fs * 1.3, 0, -fs * 1.35); g.quadraticCurveTo(fs, -fs * 1.3, fs * 1.1, -fs * 0.6); g.lineTo(fs * 1.1, fs * 0.6); g.closePath(); g.fill();
                    g.fillStyle = "rgba(0,0,0,.18)"; for (let i = 0; i < 7; i++) g.fillRect(-fs * 1.1, -fs * 0.6 + i * fs * 0.17, fs * 0.32, fs * 0.08), g.fillRect(fs * 0.78, -fs * 0.6 + i * fs * 0.17, fs * 0.32, fs * 0.08);
                    g.fillStyle = C.stone[0]; g.beginPath(); g.ellipse(0, -fs * 0.15, fs * 0.62, fs * 0.8, 0, 0, TAU); g.fill();
                    g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = fs * 0.04; g.lineCap = "round";
                    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * fs * 0.42, -fs * 0.32); g.quadraticCurveTo(s * fs * 0.25, -fs * 0.22, s * fs * 0.08, -fs * 0.3); g.stroke(); }    // closed eyes
                    g.beginPath(); g.moveTo(0, -fs * 0.2); g.lineTo(-fs * 0.06, fs * 0.12); g.lineTo(fs * 0.06, fs * 0.14); g.stroke();
                    g.beginPath(); g.moveTo(-fs * 0.18, fs * 0.32); g.quadraticCurveTo(0, fs * 0.38, fs * 0.18, fs * 0.32); g.stroke();
                    g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(fs * 0.3, -fs * 0.9); g.lineTo(fs * 0.12, -fs * 0.5); g.lineTo(fs * 0.25, -fs * 0.2); g.stroke();   // a crack
                }),
                obelisk: layer(fs * 0.6, fs * 2.8, g => {
                    const w = fs * 0.4, h = fs * 2.5;
                    g.translate(fs * 0.3, fs * 2.7);
                    g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, C.stone[0]], [1, C.stone[1]]]);
                    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w * 0.38, -h); g.lineTo(0, -h - w * 0.4); g.lineTo(w * 0.38, -h); g.lineTo(w / 2, 0); g.closePath(); g.fill();
                }),
                ribs: layer(unit * 0.7, unit * 0.4, g => {
                    const w = unit * 0.7, h = unit * 0.4;
                    g.strokeStyle = night ? "#c8b8a8" : "#f6ecd8"; g.lineCap = "round";
                    g.lineWidth = unit * 0.012; g.beginPath(); g.moveTo(w * 0.05, h * 0.92); g.quadraticCurveTo(w * 0.5, h * 0.82, w * 0.95, h * 0.95); g.stroke();   // the spine
                    for (let i = 0; i < 8; i++) {
                        const x = w * (0.1 + i * 0.11), top = h * (0.12 + Math.abs(i - 3.5) * 0.06);
                        g.lineWidth = unit * (0.01 - i * 0.0005);
                        g.beginPath(); g.moveTo(x, h * 0.9); g.quadraticCurveTo(x - w * 0.08, top, x + w * 0.03, top * 0.9); g.stroke();
                    }
                    g.fillStyle = night ? "#c8b8a8" : "#f6ecd8"; g.beginPath(); g.ellipse(w * 0.96, h * 0.86, w * 0.06, h * 0.08, 0.3, 0, TAU); g.fill();
                })
            };
            ridge = { x: -0.1, sp: 0.03 + R() * 0.02 };
            streaks = Array.from({ length: preview ? 6 : lite() ? 14 : 30 }, () => ({ x: R() * W, y: horizon + R() * (H - horizon), l: 30 + R() * 90, v: 160 + R() * 220, a: 0.1 + R() * 0.2 }));
        }
        setup();
        function crestAt(d, x) { const pts = dunes[d].pts, u = (x + W * 0.1) / (W * 1.2) * (pts.length - 1), i = Math.max(0, Math.min(pts.length - 2, Math.floor(u))), k = u - i; return lerp(pts[i][1], pts[i + 1][1], k); }
        function dust(x, y, n, up = 160, spread = 60) {
            for (let i = 0; i < n; i++) grains.push({ x: x + (Math.random() - 0.5) * spread, y, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * up, life: 1 + Math.random() * 1.6, age: 0, s: 1 + Math.random() * 2.5, puff: Math.random() < 0.3 });
        }

        return {
            resize(w, h) { W = w; H = h; setup(); },
            draw(g, t, dt, inp) {
                const px = inp.px || 0, py = inp.py || 0, unit = Math.min(W, H);
                if (!sky) sky = lin(g, 0, 0, 0, horizon * 1.05, [[0, C.sky[0]], [0.45, C.sky[1]], [0.8, C.sky[2]], [1, C.sky[3]]]);
                g.fillStyle = sky; g.fillRect(0, 0, W, H);
                if (night) {
                    g.drawImage(band, -px * 4, -py * 3);
                    for (const s of stars) { const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + s.ph)); g.fillStyle = `rgba(255,248,235,${tw.toFixed(2)})`; g.fillRect(s.x - px * 4, s.y - py * 3, s.r, s.r); if (s.r > 1.5) Worlds.twinkle(g, s.x - px * 4, s.y - py * 3, s.r, tw, "rgb(255,240,220)"); }
                    // the moon, huge and low, with its halo
                    const mx = W * 0.22 - px * 6, my = horizon * 0.42 - py * 4, mr = unit * 0.11;
                    Worlds.glow(g, mx, my, mr * 4, "#cfd8ff", 0.35); Worlds.glow(g, mx, my, mr * 1.8, "#f0f2ff", 0.5);
                    g.fillStyle = rad(g, mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mr, [[0, "#fffdf4"], [1, "#d8d6e8"]]); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
                    g.fillStyle = "rgba(150,150,180,.35)"; for (const [cx, cy, cr] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.24], [-0.1, 0.4, 0.12], [0.4, -0.35, 0.1]]) { g.beginPath(); g.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, TAU); g.fill(); }
                    nextShoot -= dt;
                    if (!preview && nextShoot <= 0) { shooters.push({ x: W * U.rand(0.3, 1), y: horizon * U.rand(0, 0.4), age: 0 }); nextShoot = U.rand(4, 9); }
                    shooters = shooters.filter(s => { s.age += dt; const k = 1 - s.age / 1.1, x = s.x - s.age * 520, y = s.y + s.age * 200; g.strokeStyle = `rgba(255,250,230,${Math.max(0, k).toFixed(2)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 35); g.stroke(); return s.age < 1.1; });
                } else {
                    // the sun, blazing, with a slow corona
                    const sx = W * 0.72 - px * 6, sy = horizon * 0.35 - py * 4, sr = unit * 0.07;
                    Worlds.glow(g, sx, sy, sr * 9, "#fff2c0", 0.55); Worlds.glow(g, sx, sy, sr * 3.5, "#ffffff", 0.75);
                    g.save(); g.globalCompositeOperation = "lighter"; g.translate(sx, sy); g.rotate(t * 0.04);
                    for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = `rgba(255,240,190,${(0.05 + 0.03 * Math.sin(t + i)).toFixed(3)})`; g.beginPath(); g.moveTo(0, -sr); g.lineTo(sr * 0.25, -sr * 5.5); g.lineTo(-sr * 0.25, -sr * 5.5); g.closePath(); g.fill(); }
                    g.restore();
                    g.fillStyle = "#fffdf0"; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
                }
                g.drawImage(mesas, -W * 0.1 - px * 5, -py * 3);
                // dunes far to near; the worm breaches between the first and second; the ruins set into them
                const off = d => [-W * 0.1 - px * 30 * dunes[d].z, -py * 10 * dunes[d].z];
                g.drawImage(dunes[0].img, ...off(0));
                // ---- the Sandworm ----
                nextWorm -= dt;
                if (!worm && nextWorm <= 0) {
                    const x = W * U.rand(0.25, 0.75), span = unit * U.rand(0.35, 0.5);
                    worm = { age: 0, life: 7.5, ax: x - span / 2, bx: x + span / 2, top: H * U.rand(0.12, 0.2), r: unit * U.rand(0.045, 0.06), dir: Math.random() < 0.5 ? 1 : -1, warned: false };
                }
                if (worm) {
                    const w = worm; w.age += dt;
                    const ox = -px * 30 * dunes[1].z, oy = -py * 10 * dunes[1].z, ground = x => crestAt(1, x) + 6;
                    const head = w.age / (w.life * 0.62), len = 0.55;                      // how far along the arc its head is, and its length (of the arc)
                    const along = u => { const x = w.dir > 0 ? lerp(w.ax, w.bx, u) : lerp(w.bx, w.ax, u), gy = ground(x); return [x + ox, lerp(gy, w.top, Math.sin(Math.PI * Math.min(1, Math.max(0, u)))) + oy + (u < 0 || u > 1 ? Math.abs(u < 0 ? u : u - 1) * w.r * 6 : 0)]; };
                    if (w.age < 0.9) { const [x, y] = along(0); if (Math.random() < 0.6) dust(x, y, 3, 120, w.r * 2); }     // the sand boils where it will come up
                    const n = 30;
                    g.save();
                    for (let i = n; i >= 0; i--) {
                        const u = head - (i / n) * len;
                        if (u < -0.02 || u > 1.02) continue;
                        const [x, y] = along(u), gy = ground(w.dir > 0 ? lerp(w.ax, w.bx, u) : lerp(w.bx, w.ax, u)) + oy;
                        if (y > gy) continue;
                        const r = w.r * (i === 0 ? 1.05 : 0.85 + 0.15 * Math.sin(i * 0.9)) * (1 - (i / n) * 0.25);
                        g.fillStyle = i % 2 ? C.worm[0] : C.worm[1];
                        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
                        g.strokeStyle = C.worm[2]; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r * 0.85, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
                        if (i === 0) {                                                // its maw, ringed with teeth, facing the way it's going
                            const [x2, y2] = along(u + 0.02), a = Math.atan2(y2 - y, x2 - x);
                            g.save(); g.translate(x, y); g.rotate(a);
                            g.fillStyle = "#1a0804"; g.beginPath(); g.ellipse(r * 0.5, 0, r * 0.45, r * 0.8, 0, 0, TAU); g.fill();
                            g.fillStyle = "#f3e6cc";
                            for (let k = 0; k < 10; k++) { const ta = (k / 10) * TAU; g.beginPath(); g.moveTo(r * 0.5 + Math.cos(ta) * r * 0.42, Math.sin(ta) * r * 0.76); g.lineTo(r * 0.5 + Math.cos(ta) * r * 0.2, Math.sin(ta) * r * 0.4); g.lineTo(r * 0.5 + Math.cos(ta + 0.3) * r * 0.42, Math.sin(ta + 0.3) * r * 0.76); g.fill(); }
                            g.restore();
                        }
                        if (Math.random() < 0.08) grains.push({ x, y: y + r * 0.6, vx: (Math.random() - 0.5) * 30, vy: 0, life: 1.2, age: 0, s: 1.5 + Math.random() * 2, fall: true });
                    }
                    g.restore();
                    const [ex, ey] = along(0), [dx, dy] = along(1);
                    if (head > 0 && head - len < 0.05 && Math.random() < 0.5) dust(ex, ey, 2, 180, w.r * 2);
                    if (head > 0.95 && head - len < 1 && Math.random() < 0.6) dust(dx, dy, 3, 220, w.r * 2.4);
                    if (head - len > 1.05) { worm = null; nextWorm = U.rand(14, 22); }      // gone once its tail is under the sand
                }
                g.drawImage(dunes[1].img, ...off(1));
                const [o1x, o1y] = off(1), [o2x, o2y] = off(2);
                g.drawImage(ruins.ribs, W * 0.62 + o1x + W * 0.1, crestAt(1, W * 0.7) - ruins.ribs.height * 0.85 + o1y + 10);
                // the obelisk, its glyphs glowing (night) or glinting (day)
                const obx = W * 0.14 + o2x + W * 0.1, oby = crestAt(2, W * 0.2) - ruins.obelisk.height * 0.88 + o2y;
                g.save(); g.translate(obx + ruins.obelisk.width / 2, oby + ruins.obelisk.height); g.rotate(-0.12);
                g.drawImage(ruins.obelisk, -ruins.obelisk.width / 2, -ruins.obelisk.height);
                const gl = 0.45 + 0.4 * Math.sin(t * 1.1);
                for (let i = 0; i < 7; i++) { const yy = -ruins.obelisk.height * (0.25 + i * 0.09), sz = ruins.obelisk.width * 0.16; if (night) Worlds.glow(g, 0, yy, sz * 2.5, C.glyph, gl * 0.6); g.fillStyle = night ? C.glyph : "rgba(90,50,20,.6)"; g.globalAlpha = night ? gl : 0.8; g.fillRect(-sz / 2, yy - sz / 2, sz, sz * (i % 3 ? 1 : 0.4)); g.globalAlpha = 1; }
                g.restore();
                g.drawImage(dunes[2].img, ...off(2));
                g.drawImage(ruins.face, W * 0.58 + o2x + W * 0.1 - ruins.face.width / 2, crestAt(2, W * 0.62) - ruins.face.height * 0.6 + o2y + 20);
                // a ridge travelling under the near sand: the worm between breaches
                ridge.x += ridge.sp * dt; if (ridge.x > 1.15) ridge.x = -0.15;
                const [o3x, o3y] = off(3), rx = ridge.x * W, ry = crestAt(3, rx) + o3y;
                g.drawImage(dunes[3].img, o3x, o3y);
                g.fillStyle = C.dune[3][0];
                g.beginPath(); g.ellipse(rx + o3x + W * 0.1, ry + 4, unit * 0.09, unit * 0.022, 0, Math.PI, TAU); g.fill();
                if (Math.random() < 0.5) dust(rx + o3x + W * 0.1 - unit * 0.06, ry, 1, 60, 20);
                // grains: dust thrown up by the worm, and sand pouring off its back
                g.fillStyle = `rgba(${C.dust},.8)`;
                grains = grains.filter(p => {
                    p.age += dt; p.vy += (p.fall ? 300 : 120) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                    const k = 1 - p.age / p.life;
                    if (p.puff) { g.globalAlpha = 0.25 * k; g.beginPath(); g.arc(p.x, p.y, p.s * 6 * (1 + p.age), 0, TAU); g.fill(); }
                    else { g.globalAlpha = k; g.fillRect(p.x, p.y, p.s, p.s); }
                    return p.age < p.life;
                }).slice(-500);
                g.globalAlpha = 1;
                // wind blowing sand across the dunes, and a dust devil now and then
                g.lineCap = "round";
                for (const s of streaks) {
                    s.x += s.v * dt; if (s.x > W + s.l) { s.x = -s.l; s.y = horizon + Math.random() * (H - horizon); }
                    g.strokeStyle = `rgba(${C.dust},${s.a.toFixed(2)})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.l, s.y + 3); g.stroke();
                }
                nextDevil -= dt;
                if (!devil && nextDevil <= 0) devil = { x: -60, y: H * U.rand(0.62, 0.8), age: 0 };
                if (devil) {
                    devil.age += dt; devil.x += 70 * dt;
                    for (let i = 0; i < 26; i++) {
                        const u = i / 26, a = t * 8 + i * 0.7, r = lerp(6, 40, u), y = devil.y - u * H * 0.22, x = devil.x + Math.sin(t * 2 + u * 3) * 10 + Math.cos(a) * r;
                        g.fillStyle = `rgba(${C.dust},${(0.35 * (1 - u * 0.5)).toFixed(2)})`; g.beginPath(); g.arc(x, y, 2 + u * 3, 0, TAU); g.fill();
                    }
                    if (devil.x > W + 80) { devil = null; nextDevil = U.rand(12, 20); }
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
    SecretScenes.cave = function (W, H, opts) {
        const night = opts.theme === "dark", preview = !!opts.preview;
        // (a cave in both: "light" is the same cave lit hard by its lava)
        const C = night
            ? { air: ["#050102", "#170405", "#481006", "#8a2408"], far: ["#4a1c14", "#2a0e0c"], mid: ["#2a100e", "#150808"], near: ["#120807", "#050202"], rim: "255,112,36", head: ["#7a4434", "#452019", "#1e0c0b"],
                lava: ["#fff4b0", "#ffb62a", "#ff5a12", "#a81e06", "#4a0a04"], crust: ["#2c1210", "#160807"], crystal: ["#d4bcff", "#8a62f0", "#35207a"], ash: "190,175,172", haze: .05 }
            : { air: ["#2a0a0a", "#5a160c", "#a83a10", "#ee7a1c"], far: ["#8a3820", "#5c2014"], mid: ["#582216", "#34120d"], near: ["#2e120e", "#160807"], rim: "255,156,60", head: ["#b86c48", "#7a3a28", "#3c1a12"],
                lava: ["#fffbd8", "#ffd23e", "#ff7a16", "#d2320a", "#7a1806"], crust: ["#4e2016", "#2c100c"], crystal: ["#ecdcff", "#a884ff", "#4c30a0"], ash: "120,80,70", haze: .08 };
        let back, mid, front, air, lake, plates, plateArt, falls, bubbles = [], embers, ash, drips = [], dripFrom, rocks = [], nextRock = preview ? 1e9 : 3, geyser = null, nextGeyser = preview ? 1e9 : 6, chains, lakeY, head, veins;

        // a ragged outline through points: each stretch broken into small uneven steps
        function ragged(R, pts, step, rough) {
            const out = [pts[0]];
            for (let i = 1; i < pts.length; i++) {
                const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
                for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0.3 : 1; out.push([lerp(x0, x1, u) + (R() - 0.5) * rough * j, lerp(y0, y1, u) + (R() - 0.5) * rough * j]); }
            }
            return out;
        }
        const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
        const shape = (g, pts, fill) => { trace(g, pts); g.fillStyle = fill; g.fill(); };
        // a mass of rock: shaded top to bottom, cut into facets and strata, lit from the lake along its lower part
        function rock(g, R, pts, tones, o = {}) {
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
                const draw = (dy, c) => { g.beginPath(); seam.forEach(([a, b], i) => (i ? g.lineTo(a, b + dy) : g.moveTo(a, b + dy))); g.strokeStyle = c; g.stroke(); };
                draw(0, "rgba(0,0,0,.3)"); draw(2.5, "rgba(255,150,90,.07)");
            }
            if (o.glow !== false) { g.fillStyle = lin(g, 0, lakeY - H * 0.3, 0, lakeY + 8, [[0, `rgba(${C.rim},0)`], [1, `rgba(${C.rim},${o.glow || 0.34})`]]); g.fillRect(x0, lakeY - H * 0.3, x1 - x0, H * 0.3 + 8); }
            g.restore();
            if (o.edge) { g.lineJoin = "round"; trace(g, pts); g.strokeStyle = `rgba(${C.rim},${o.edge})`; g.lineWidth = 1.6; g.stroke(); }
        }
        // a wall of basalt columns, tallest at the edge of the screen: each with a lit face, a shaded face and a six-sided cap
        function columns(g, R, from, dir, count) {
            const w = Math.min(W, H) * 0.042;
            const list = Array.from({ length: count }, (_, i) => ({ x: from + dir * i * w * 0.82 + (R() - 0.5) * 6, h: H * (0.5 - 0.4 * Math.pow(i / count, 0.75)) * (0.75 + R() * 0.5), d: i % 3, w: w * (0.85 + R() * 0.35) }));
            list.sort((a, b) => b.h - a.h);
            for (const c of list) {
                const top = lakeY - c.h + c.d * 8, base = lakeY + 14 + c.d * 7, half = c.w / 2, cap = c.w * 0.2;
                const face = (xa, xb, tone) => { g.fillStyle = lin(g, 0, top, 0, base, [[0, C.near[tone]], [0.62, C.mid[tone]], [1, `rgb(${C.rim})`]]); g.fillRect(xa, top, xb - xa, base - top); };
                face(c.x - half, c.x - half * 0.1, dir < 0 ? 0 : 1); face(c.x - half * 0.1, c.x + half * 0.55, 0); face(c.x + half * 0.55, c.x + half, dir > 0 ? 0 : 1);
                g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1.5;
                for (let y = top + c.w * (0.7 + R()); y < base - 20; y += c.w * (0.8 + R() * 1.4)) { g.beginPath(); g.moveTo(c.x - half, y); g.lineTo(c.x - half * 0.1, y + 3); g.lineTo(c.x + half * 0.55, y + 2); g.lineTo(c.x + half, y - 1); g.stroke(); }
                shape(g, [[c.x - half, top], [c.x - half * 0.45, top - cap], [c.x + half * 0.5, top - cap], [c.x + half, top], [c.x + half * 0.55, top + cap * 0.7], [c.x - half * 0.1, top + cap * 0.8]], C.far[0]);
                g.strokeStyle = `rgba(${C.rim},.45)`; g.lineWidth = 1.2; g.stroke();
            }
        }
        // the beast's head, carved from the rock: horns, a heavy brow, burning sockets, a snout, fangs and an open jaw
        function carveHead(g) {
            const { x, y, s } = head;
            g.save(); g.translate(x, y);
            const ink = "rgba(10,2,2,.75)";
            const scaled = pts => pts.map(([a, b]) => [a * s, b * s]);
            const stone = (pts, tone = 1) => { shape(g, scaled(pts), lin(g, -s * 0.6, -s, s * 0.5, s, [[0, C.head[tone]], [0.55, C.head[1]], [1, C.head[2]]])); g.strokeStyle = ink; g.lineWidth = s * 0.022; g.lineJoin = "round"; g.stroke(); };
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
            const fang = (fx, fy, w, h) => { shape(g, scaled([[fx - w, fy], [fx, fy + h], [fx + w, fy]]), lin(g, 0, fy * s, 0, (fy + h) * s, [[0, C.head[0]], [1, "#e8c8a0"]])); g.strokeStyle = ink; g.lineWidth = s * 0.014; g.stroke(); };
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
        function rift(g, R, f) {
            const w = f.w;
            rock(g, R, ragged(R, [[f.x - w * 2.2, f.top - w * 0.2], [f.x - w * 0.9, f.top - w * 1.7], [f.x + w * 0.7, f.top - w * 1.4], [f.x + w * 2.3, f.top - w * 0.1], [f.x + w * 1.2, f.top + w * 1.1], [f.x - w * 1.3, f.top + w]], w * 0.6, w * 0.5), C.mid, { glow: false, edge: 0.35 });
            shape(g, ragged(R, [[f.x - w * 1.15, f.top], [f.x - w * 0.3, f.top - w * 0.75], [f.x + w * 1.1, f.top - w * 0.15], [f.x + w * 0.45, f.top + w * 0.38], [f.x - w * 0.5, f.top + w * 0.34]], w * 0.4, w * 0.2), rad(g, f.x, f.top + w * 0.2, 0, w * 1.2, [[0, C.lava[0]], [0.35, C.lava[2]], [1, "#120302"]]));
        }
        function crystalCluster(g, R, x, y, s) {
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
        function spike(g, R, x, base, w, h, dir, tones) {
            const flank = k => Array.from({ length: 6 }, (_, i) => { const u = i / 6, ww = w * Math.pow(1 - u, 1.35) * (1 + (R() - 0.5) * 0.45); return [x + k * ww, base + dir * h * u]; });
            const left = flank(-1), right = flank(1), tip = [x + (R() - 0.5) * w * 0.4, base + dir * h];
            shape(g, [...left, tip, ...right.slice().reverse()], lin(g, 0, base, 0, base + dir * h, [[0, tones[1]], [1, tones[0]]]));
            const inner = x < W * 0.5 ? right : left;
            shape(g, [...inner, tip, [x + (x < W * 0.5 ? 1 : -1) * w * 0.18, base]], "rgba(255,130,60,.13)");
            g.strokeStyle = `rgba(${C.rim},${dir > 0 ? 0.28 : 0.45})`; g.lineWidth = 1.3; g.beginPath(); inner.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineTo(tip[0], tip[1]); g.stroke();
        }

        function setup() {
            const R = U.rng(5353), unit = Math.min(W, H);
            lakeY = H * 0.76; air = null; lake = null;
            head = { x: W * 0.5, y: Math.max(H * 0.34, unit * 0.34), s: Math.min(unit * 0.2, H * 0.19) };
            falls = [{ x: head.x, top: head.y + head.s * 0.86, w: head.s * 0.2, mouth: true }, { x: W * 0.175, top: H * 0.31, w: unit * 0.03 }, { x: W * 0.835, top: H * 0.24, w: unit * 0.036 }];
            veins = [];
            for (let i = 0; i < (preview ? 4 : 9); i++) {
                let x = R() * W, y = H * 0.12 + R() * H * 0.45; const p = new Path2D(); p.moveTo(x, y);
                for (let k = 0; k < 5; k++) { const cx = x + (R() - 0.5) * unit * 0.09, cy = y + unit * 0.03; x += (R() - 0.5) * unit * 0.1; y += unit * (0.025 + R() * 0.05); p.quadraticCurveTo(cx, cy, x, y); }
                veins.push({ p, ph: R() * TAU, w: 0.8 + R() * 1.4 });
            }
            // ---- the back layer: the far wall, tunnels, the head, falls' rifts, the side walls and columns ----
            back = layer(W * 1.1, H, g => {
                g.translate(W * 0.05, 0);
                rock(g, R, [[-W * 0.06, -4], [W * 1.06, -4], [W * 1.06, lakeY + 20], [-W * 0.06, lakeY + 20]], C.far, { glow: 0.5 });
                for (const [cx, rw, rh] of [[0.3, 0.075, 0.2], [0.7, 0.09, 0.25]]) {          // tunnels, each with a far-off fire
                    const x = W * cx, w = unit * rw * 1.5, h = H * rh;
                    shape(g, ragged(R, [[x - w, lakeY + 10], [x - w * 0.86, lakeY - h * 0.55], [x - w * 0.3, lakeY - h], [x + w * 0.42, lakeY - h * 0.9], [x + w * 0.9, lakeY - h * 0.45], [x + w, lakeY + 10]], 30, 16), lin(g, 0, lakeY - h, 0, lakeY, [[0, "#0c0203"], [0.7, "#3a0c06"], [1, C.lava[2]]]));
                    for (let k = 0; k < 6; k++) spike(g, R, x + (R() - 0.5) * w * 1.1, lakeY - h * (0.78 + R() * 0.12), 4 + R() * 8, h * (0.14 + R() * 0.2), 1, C.far);
                }
                const { x: hx, y: hy, s } = head;
                rock(g, R, ragged(R, [[hx - s * 2.5, lakeY + 12], [hx - s * 2.1, hy + s * 0.1], [hx - s * 1.85, hy - s * 1.5], [hx - s * 0.5, hy - s * 2.05], [hx + s * 0.8, hy - s * 1.9], [hx + s * 1.95, hy - s * 1.25], [hx + s * 2.2, hy + s * 0.3], [hx + s * 2.6, lakeY + 12]], 34, 22), C.mid, { glow: 0.42, edge: 0.25 });
                carveHead(g);
                for (const k of [-1, 1]) rock(g, R, ragged(R, [[hx + k * s * 0.35, lakeY + 12], [hx + k * s * 0.55, hy + s * 1.42], [hx + k * s * 1.2, hy + s * 1.38], [hx + k * s * 1.35, hy + s * 1.75], [hx + k * s * 2.0, hy + s * 1.8], [hx + k * s * 2.2, lakeY + 12]], 24, 10), C.mid, { glow: 0.55, edge: 0.4 });
                rift(g, R, falls[1]); rift(g, R, falls[2]);
                for (const k of [0, 1]) {                                                     // the side walls closing in
                    const X = u => (k ? W - u * W : u * W);
                    rock(g, R, ragged(R, [[X(-0.06), -4], [X(0.2), -4], [X(0.13), H * 0.15], [X(0.11), H * 0.34], [X(0.06), H * 0.45], [X(0.085), H * 0.62], [X(0.04), lakeY + 20], [X(-0.06), lakeY + 20]], 30, 20), C.mid, { glow: 0.3, edge: 0.3 });
                }
                columns(g, R, W * 0.008, 1, preview ? 7 : 12); columns(g, R, W * 0.992, -1, preview ? 7 : 12);
                g.fillStyle = lin(g, 0, 0, 0, lakeY, [[0, "rgba(0,0,0,.72)"], [0.42, "rgba(0,0,0,.12)"], [0.75, `rgba(${C.rim},0)`], [1, `rgba(${C.rim},.4)`]]); g.fillRect(-W * 0.06, 0, W * 1.12, lakeY + 20);
            });
            // ---- the middle layer: a bridge of stone arches, broken where the head looks out ----
            const bh = H * 0.34;
            mid = layer(W * 1.1, bh, g => {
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
            front = layer(W * 1.1, H, g => {
                g.translate(W * 0.05, 0);
                for (const [n, maxH, tones, wide] of [[preview ? 10 : 34, 0.16, C.mid, 0.022], [preview ? 6 : 16, 0.25, C.near, 0.034]]) {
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
                    const X = u => (k ? W - u * W : u * W);
                    rock(g, R, ragged(R, [[X(-0.06), H * 0.84], [X(0.035), H * 0.88], [X(0.1), H * 0.945], [X(0.2), H * 0.975], [X(0.26), H + 6], [X(-0.06), H + 6]], 22, 14), C.near, { glow: false, edge: 0.55 });
                    for (let i = 0; i < 5; i++) spike(g, R, X(0.015 + i * 0.045 + R() * 0.02), H + 4, unit * (0.018 + R() * 0.022), H * (0.2 - i * 0.026) * (0.7 + R() * 0.5), -1, C.near);
                }
            });
            // ---- the lake's crust: a few plates painted once, drifting at the size their distance gives them ----
            plateArt = Array.from({ length: 6 }, () => layer(220, 70, g => {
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

        const spark = (x, y, v, vx) => embers.push({ x, y, v, vx, s: 1.4 + Math.random() * 2.2, ph: Math.random() * TAU, splash: true });
        function drawFall(g, t, f, x, top, bottom) {
            const w = f.w, len = bottom - top, sway = k => Math.sin(t * 2.2 + k * 7 + f.x) * w * 0.07;
            Worlds.glow(g, x, (top + bottom) / 2, Math.max(w * 4, len * 0.42), "#ff5a12", 0.34);
            const edge = (k, u) => [x + k * w * (0.5 + 0.36 * u * u) + sway(u + k), top + len * u];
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
        function drawGeyser(g, t, x, y, h, w) {
            Worlds.glow(g, x, y - h * 0.5, h * 0.75, "#ff7a16", 0.7);
            for (const [ww, tall, col, wobble] of [[1.5, 1, C.lava[2], 13], [1, 0.95, C.lava[1], 11], [0.45, 0.9, C.lava[0], 9]]) {
                const side = (k, i) => { const u = i / 7; return [x + k * w * ww * (1.3 - u) + Math.sin(t * wobble + i * 2.3 + k) * w * 0.3, y - h * tall * u]; };
                g.fillStyle = col; g.beginPath(); g.moveTo(...side(-1, 0));
                for (let i = 1; i <= 7; i++) g.lineTo(...side(-1, i));
                for (let i = 7; i >= 0; i--) g.lineTo(...side(1, i));
                g.closePath(); g.fill();
            }
        }

        return {
            resize(w, h) { W = w; H = h; setup(); },
            draw(g, t, dt, inp) {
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
                for (const k of [-1, 1]) {                                    // the head's eyes
                    const x = head.x + k * head.s * 0.33 + bx, y = head.y - head.s * 0.28 + by, f = pulse * (0.88 + 0.12 * Math.sin(t * 8 + k));
                    Worlds.glow(g, x, y, head.s * 0.52, "#ff5a12", 0.75 * f);
                    g.fillStyle = C.lava[1]; g.beginPath(); g.ellipse(x, y, head.s * 0.15, head.s * 0.075 * f, k * -0.34, 0, TAU); g.fill();
                    g.fillStyle = C.lava[0]; g.beginPath(); g.ellipse(x - k * head.s * 0.02, y, head.s * 0.028, head.s * 0.066 * f, 0, 0, TAU); g.fill();
                }
                Worlds.glow(g, head.x + bx, head.y + head.s * 0.78 + by, head.s * 0.95, "#ff8a1f", 0.5 * pulse);
                for (const f of falls) drawFall(g, t, f, f.x + bx, f.top + by, f.mouth ? ly + 6 : ly + 4);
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
                if (!preview && dripFrom.length && drips.length < 4 && Math.random() < dt * 0.7) { const d = U.pick(dripFrom); drips.push({ x: d.x, y: d.y, v: 0 }); }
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
