// NEON OVERDRIVE: the Neon Arcade past its limit, once Glitch has supercharged (campaign.js REMIX).
//   Background: the arcade's night drive in red and electric yellow (ArcadeScene with surge), lightning forking down
//   behind the mountains, arcs crawling round the sun, cracks in the glass of the screen and slices of it jumping.
//   Board: a bolt, a chip or a spark in each typed square; a live circuit runs along every finished word.
//   Win: the overload is pulled out of the board square by square, the screen's glass bursts, SYSTEM RESTORED.
//   Mascot: Bit, still. Sounds: the arcade's.
(() => {
    const TAU = Math.PI * 2;
    const A = Worlds.byId.arcade;
    const HOT = ["#ff2a4d", "#f6ff3a", "#23f0ff", "#ffffff"];

    // a jagged bolt from a to b: the same one for the same seed
    function bolt(g, [x0, y0], [x1, y1], seed, jag, wide, color) {
        const R = U.rng(seed), n = 11, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        const pts = [[x0, y0]];
        for (let i = 1; i < n; i++) { const k = i / n, o = (R() - 0.5) * 2 * jag * Math.sin(k * Math.PI); pts.push([x0 + dx * k + nx * o, y0 + dy * k + ny * o]); }
        pts.push([x1, y1]);
        g.lineJoin = "miter";
        for (const [w, c, a] of [[wide * 4, color, 0.22], [wide * 1.8, color, 0.8], [wide * 0.7, "#ffffff", 1]]) {
            g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w;
            g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.stroke();
            g.globalAlpha /= a;
        }
        return pts;
    }

    function scene(W, H, opts) {
        const base = ArcadeScene(W, H, { ...opts, surge: true });
        const day = opts.theme === "light", preview = !!opts.preview;
        let cracks = null, w = W, h = H, next = 1.2, strikes = [], jumps = [];
        // the cracked screen: painted once
        function paintCracks() {
            const c = Worlds.canvas(w, h), g = c.getContext("2d"), R = U.rng(404);
            for (const [cx, cy, size] of [[w * 0.06, h * 0.1, 1], [w * 0.95, h * 0.78, 0.8], [w * 0.9, h * 0.08, 0.5]]) {
                const reach = Math.min(w, h) * 0.34 * size, arms = [];
                for (let i = 0; i < 11; i++) {
                    let a = i / 11 * TAU + R() * 0.4, x = cx, y = cy;
                    const pts = [[x, y]];
                    for (let k = 0; k < 4; k++) { a += (R() - 0.5) * 0.5; x += Math.cos(a) * reach * (0.18 + R() * 0.12); y += Math.sin(a) * reach * (0.18 + R() * 0.12); pts.push([x, y]); }
                    arms.push(pts);
                }
                g.lineCap = "round";
                for (const [col, lw, off] of [[day ? "rgba(90,0,20,.22)" : "rgba(0,0,0,.45)", 3, 1.5], [day ? "rgba(255,255,255,.75)" : "rgba(220,250,255,.35)", 1.1, 0]]) {
                    g.strokeStyle = col; g.lineWidth = lw;
                    for (const pts of arms) { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + off, y + off)); g.stroke(); }
                    for (let ring = 1; ring < 4; ring++) { g.beginPath(); arms.forEach((pts, i) => { const p = pts[ring]; g[i ? "lineTo" : "moveTo"](p[0] + off, p[1] + off); }); g.closePath(); g.stroke(); }
                }
            }
            return c;
        }
        return {
            resize(nw, nh) { w = nw; h = nh; cracks = null; if (base.resize) base.resize(nw, nh); },
            draw(g, t, dt, input) {
                base.draw(g, t, dt, input);
                const hz = h * 0.6, sr = Math.min(w, h) * (preview ? 0.3 : 0.2), still = U.motion() === "still";
                g.save();
                // arcs crawling round the sun, changing a few times a second
                g.globalCompositeOperation = day ? "source-over" : "lighter";
                const step = Math.floor(t * (still ? 0 : 9));
                for (let i = 0; i < 3; i++) {
                    const a = Math.PI + ((i * 1.13 + step * 0.37) % Math.PI), b = a + 0.35 + (i % 2) * 0.2;
                    g.globalAlpha = 0.65;
                    bolt(g, [w / 2 + Math.cos(a) * sr, hz - sr * 0.45 + Math.sin(a) * sr], [w / 2 + Math.cos(b) * sr * 1.12, hz - sr * 0.45 + Math.sin(b) * sr * 1.12], step * 7 + i, sr * 0.16, preview ? 0.8 : 1.6, i % 2 ? "#23f0ff" : "#f6ff3a");
                }
                // lightning forking down behind the mountains
                next -= dt;
                if (next <= 0 && !still) {
                    next = preview ? 2.4 : U.rand(1.6, 4.2);
                    const x = Math.random() * w;
                    strikes.push({ t: 0, from: [x, -20], to: [x + U.rand(-0.16, 0.16) * w, hz * U.rand(0.55, 0.9)], seed: Math.floor(Math.random() * 1e6) });
                }
                strikes = strikes.filter(s => (s.t += dt) < 0.42);
                for (const s of strikes) {
                    const on = s.t < 0.09 || (s.t > 0.14 && s.t < 0.2) ? 1 : Math.max(0, 1 - (s.t - 0.2) / 0.22) * 0.5;
                    g.globalAlpha = on * 0.9;
                    const pts = bolt(g, s.from, s.to, s.seed, w * 0.04, preview ? 1 : 2.2, "#f6ff3a");
                    bolt(g, pts[5], [pts[5][0] + (s.seed % 2 ? 1 : -1) * w * 0.09, pts[5][1] + hz * 0.2], s.seed + 1, w * 0.02, preview ? 0.6 : 1.2, "#ff2a4d");
                    Worlds.glow(g, s.to[0], s.to[1], Math.min(w, h) * 0.12, "#ff2a4d", on * 0.4);
                }
                g.globalCompositeOperation = "source-over";
                g.globalAlpha = 1;
                // slices of the screen jumping sideways
                if (!still && !preview && Math.random() < dt * 1.5) jumps.push({ t: 0, y: Math.random() * h, h: U.rand(3, 22), c: U.pick(HOT) });
                jumps = jumps.filter(j => (j.t += dt) < 0.16);
                for (const j of jumps) {
                    g.globalAlpha = 0.16; g.fillStyle = j.c; g.fillRect(0, j.y, w, j.h);
                    g.globalAlpha = 0.55; g.fillRect((j.y * 7.3) % w, j.y + j.h * 0.4, w * 0.18, 2);
                }
                g.globalAlpha = 1;
                if (!preview) { if (!cracks) cracks = paintCracks(); g.drawImage(cracks, 0, 0, w, h); }
                g.restore();
            }
        };
    }

    // ---- the board ----
    const board = Worlds.decoBoard({
        id: "overdrive",
        mark: r => [
            `<path d="M.012 -.05L-.026 .006H-.002L-.012 .05L.028 -.012H.004Z" class="od-bolt"/>`,
            `<rect x="-.022" y="-.022" width=".044" height=".044" class="od-chip"/><path d="M-.04 -.01H-.022M-.04 .012H-.022M.022 -.01H.04M.022 .012H.04" class="od-pin"/>`,
            `<path d="M0 -.04L.009 -.009L.04 0L.009 .009L0 .04L-.009 .009L-.04 0L-.009 -.009Z" class="od-spark"/>`
        ][Math.floor(r(0) * 3)],
        word(entry, cells, rnd, g, across) {
            const [r0, c0] = cells[0], n = cells.length;
            const path = off => {
                let u = 0.08, v = off, d = "";
                const at = (a, b) => (across ? (c0 + a).toFixed(3) + " " + (r0 + b).toFixed(3) : (c0 + b).toFixed(3) + " " + (r0 + a).toFixed(3));
                d = "M" + at(u, v);
                for (let i = 0; i < n; i++) {
                    const mid = i + 0.35 + rnd(i) * 0.25, high = off - 0.045 * (rnd(i, 1) < 0.5 ? 1 : -0.6);
                    d += "L" + at(mid, off) + "L" + at(mid + 0.06, high) + "L" + at(mid + 0.2, high) + "L" + at(mid + 0.26, off);
                }
                return d + "L" + at(n - 0.08, v);
            };
            U.svg("path", { d: path(0.91), class: "od-wire", pathLength: "1" }, g);
            U.svg("path", { d: path(0.955), class: "od-wire thin", pathLength: "1" }, g);
            for (const u of [0.08, n - 0.08]) U.svg("rect", { x: ((across ? c0 + u : c0 + 0.91) - 0.025).toFixed(3), y: ((across ? r0 + 0.91 : r0 + u) - 0.025).toFixed(3), width: ".05", height: ".05", class: "od-node" }, g);
        },
        type(cell) {
            const p = U.center(cell);
            FX.burst({ x: p.x, y: p.y, n: 14, colors: HOT, shape: "pixel", speed: [100, 280], gravity: 420, drag: 1.6, life: [0.25, 0.55], size: [2, 5], fade: false });
        },
        wordDone(entry, cells) {
            cells.forEach(([r, c], i) => setTimeout(() => {
                const cell = Game.cellEl(r, c);
                if (!cell) return;
                const p = U.center(cell);
                FX.burst({ x: p.x, y: p.y, n: 8, colors: ["#f6ff3a", "#ffffff", "#23f0ff"], shape: "spark", speed: [120, 300], gravity: 200, life: [0.3, 0.6], size: [2, 4] });
            }, i * 45));
        }
    });

    // ---- the win ----
    async function celebrate(c, info) {
        const boardEl = info.boardEl || document.getElementById("board");
        if (U.motion() === "still" || !boardEl) return;
        const cells = [...boardEl.querySelectorAll(".cell:not(.block)")];
        let t = 0, alive = true;
        const END = 5.6, DRAIN = 2.6;
        FX.add({
            fixed: true,
            update(dt) { t += dt; return alive && t < END; },
            draw(g) {
                const q = boardEl.getBoundingClientRect(), cx = q.left + q.width / 2, core = Math.max(90, q.top - 70), fade = t > END - 0.5 ? Math.max(0, (END - t) / 0.5) : 1;
                g.save();
                // the overload gathers into a core above the board: a bolt from each square, one after another
                const step = Math.floor(t * 24);
                cells.forEach((el, i) => {
                    const k = (t - i / cells.length * DRAIN) / 0.28;
                    if (k < 0 || k > 1) return;
                    const r = el.getBoundingClientRect();
                    g.globalAlpha = (1 - k) * fade;
                    bolt(g, [r.left + r.width / 2, r.top + r.height / 2], [cx, core], step + i * 13, 34, 2, i % 3 ? "#ff2a4d" : "#f6ff3a");
                });
                if (t < DRAIN + 0.5) {
                    const grow = Math.min(1, t / DRAIN), size = 14 + 52 * grow + Math.sin(t * 40) * 4 * grow;
                    g.globalAlpha = fade;
                    Worlds.glow(g, cx, core, size * 3, "#ff2a4d", 0.7);
                    Worlds.glow(g, cx, core, size * 1.5, "#f6ff3a", 0.8);
                    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(cx, core, size * 0.45, 0, TAU); g.fill();
                    for (let i = 0; i < 5; i++) { const a = t * 5 + i * TAU / 5; g.globalAlpha = 0.8 * fade; bolt(g, [cx, core], [cx + Math.cos(a) * size * 2.2, core + Math.sin(a) * size * 2.2], step * 3 + i, 14, 1.4, "#23f0ff"); }
                }
                // it bursts: rings of cool light roll out over the screen
                for (let i = 0; i < 3; i++) {
                    const k = (t - DRAIN - 0.45 - i * 0.18) / 1.1;
                    if (k < 0 || k > 1) continue;
                    g.globalAlpha = (1 - k) * fade; g.strokeStyle = i === 1 ? "#ffffff" : "#23f0ff"; g.lineWidth = 14 * (1 - k) + 2;
                    g.strokeRect(cx - k * innerWidth * 0.7, core - k * innerHeight * 0.7, k * innerWidth * 1.4, k * innerHeight * 1.4);
                }
                g.restore();
            }
        });
        c.cleanup(() => { alive = false; });
        const jolts = cells.map((el, i) => el.animate([{ transform: "none" }, { transform: "translate(3px,-2px) scale(1.1)", offset: 0.35 }, { transform: "translate(-2px,1px) scale(.92)", offset: 0.65 }, { transform: "none" }],
            { duration: 280, delay: i / cells.length * DRAIN * 1000 }));
        c.cleanup(() => jolts.forEach(a => a.cancel()));
        for (let i = 0; i < 9; i++) c.later(() => Sound.tone && Sound.tone({ f: 180 + i * 130, f2: 400 + i * 180, type: "sawtooth", d: 0.2, v: 0.025 }), i * DRAIN / 9 * 1000);
        await c.wait((DRAIN + 0.45) * 1000);
        if (c.skipped) return;
        const q = boardEl.getBoundingClientRect(), x = q.left + q.width / 2, y = Math.max(90, q.top - 70);
        FX.burst({ x, y, n: 140, colors: HOT, shape: "pixel", speed: [180, 720], even: true, gravity: 260, drag: 1.1, life: [0.9, 1.8], size: [3, 8], fade: false });
        FX.burst({ x, y, n: 40, colors: ["#d8faff", "#ffffff"], shape: "confetti", speed: [160, 520], gravity: 520, life: [1, 1.7], size: [5, 11], spin: 8 });
        Sound.play("firework");
        const wave = cells.map((el, i) => el.animate([{ transform: "none" }, { transform: "scale(1.18)", offset: 0.4 }, { transform: "none" }], { duration: 420, delay: (i % 9 + Math.floor(i / 9)) * 40 }));
        c.cleanup(() => wave.forEach(a => a.cancel()));
        const banner = U.el("div", { class: "od-restore", "aria-hidden": "true", html: `<b>SYSTEM RESTORED</b><span>TIME ${U.fmtTime(info.seconds || 0)} &nbsp; POWER 100%</span>` });
        document.getElementById("overlay").appendChild(banner);
        c.cleanup(() => banner.remove());
        Sound.play("fanfare");
        await c.wait(2300);
        if (c.skipped) return;
        banner.classList.add("out");
        await c.wait(300);
    }

    async function titleCard(c, info) {
        const card = U.el("div", { class: "tc tc-arcade tc-overdrive", "aria-hidden": "true", html:
            `<div class="tca-band"><div class="tca-stage">${U.esc(info.stage || "OVERLOAD")}</div><div class="tca-title">${U.esc(info.title)}</div><div class="tca-ready">WARNING</div></div>` });
        document.getElementById("overlay").appendChild(card);
        c.cleanup(() => card.remove());
        Sound.play("title");
        await c.wait(1250);
        if (c.skipped) return;
        const ready = card.querySelector(".tca-ready");
        ready.textContent = "SURGE!";
        ready.classList.add("go");
        Sound.play("go");
        const p = U.center(card.querySelector(".tca-band"));
        FX.burst({ x: p.x, y: p.y, n: 60, colors: HOT, shape: "pixel", speed: [200, 560], even: true, life: [0.4, 0.9], size: [3, 7], fade: false });
        await c.wait(520);
        if (c.skipped) return;
        card.classList.add("out");
        await c.wait(300);
    }

    // Bit, charged up: the same critter with sparks jumping off it
    function drawBit(g, s) {
        A.mascot.draw(g, s);
        const step = Math.floor(s.t * 10);
        if (step % 3 === 0) return;
        g.save();
        for (let i = 0; i < 2; i++) {
            const a = (step * 2.4 + i * 3.1) % TAU, r = 58 + (step % 4) * 3;
            bolt(g, [80 + Math.cos(a) * r * 0.75, 80 + Math.sin(a) * r * 0.7], [80 + Math.cos(a + 0.3) * r, 80 + Math.sin(a + 0.3) * r * 0.92], step * 5 + i, 7, 1.2, i ? "#23f0ff" : "#f6ff3a");
        }
        g.restore();
    }

    Worlds.register({
        id: "overdrive", name: "Neon Overdrive", icon: "⚡", tagline: "The Arcade, Past Its Limit.",
        modes: ["dark", "light"], secret: true,
        scene, board, celebrate, titleCard, sounds: A.sounds, keepSynth: true, transition: "surge",
        mascot: { name: A.mascot.name, draw: drawBit },
        lines: {
            hello: ["Bit here. Everything is VERY bright right now.", "Player 1, the voltage is up. Pick a stage!", "I'm running at 300 percent. Is that bad?"],
            start: ["Type fast. This whole place is overheating!", "Chain your words and the circuits stay cool."],
            word: ["ZAP!", "Circuit closed!", "That one's grounded!", "Power drained!", "Clean signal!"],
            win: ["SYSTEM RESTORED! For a second, anyway.", "You pulled the plug on it. Beautiful.", "Back to safe voltage!"],
            wrong: ["Static on the line. Check the red squares.", "Short circuit! Some letters are off."],
            right: ["Signal's clean!", "Not a spark out of place."],
            idle: ["Stuck? Reroute through a crossing word.", "Don't leave it idle, it keeps charging."],
            reveal: ["Emergency override..."]
        },
        introFlourish(stage) {
            const p = U.center(stage);
            for (let i = 0; i < 4; i++) setTimeout(() => FX.burst({ x: p.x + U.rand(-1, 1) * p.w * 0.6, y: p.y + U.rand(-1, 1) * p.h * 0.4, n: 50, colors: HOT, shape: "pixel", speed: [140, 440], even: true, life: [0.6, 1.2], size: [3, 7] }), i * 170);
        }
    });
})();
