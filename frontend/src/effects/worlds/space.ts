// The SPACE world: solve among the stars.
//   Background: three layers of parallax stars, drifting nebulae, a ringed gas giant with a moon, shooting stars,
//   a passing satellite, and a black hole with a spinning accretion disk that bends the starlight around it
//   (gravitational lensing: stars passing behind it smear into arcs and show up twice).
//   Board: holographic glass squares; completed words become constellations.
//   Win: a black hole opens, swallows the board, collapses into a supernova, then a warp jump brings it back.

import { spaceParts } from "../../art/scenes/space-scene";

export function startWorldSpace() {
    const TAU = Math.PI * 2;
    const { tone, noise, midi, chord } = Sound;

    const { scene, drawBlackHole, prepare, makeDust, stepDust } = spaceParts();

    // ---------------------------------------------------------------------------------------------
    // The board: holographic squares; finished words become constellations
    // ---------------------------------------------------------------------------------------------
    const board = (() => {
        // Two SVG layers, so the stars can twinkle in two alternating groups by fading the whole layer: an animation on
        // every star repainted the glowing layer (a drop-shadow) every frame, slower the more words were done.
        let layers = null, stars = new Map(), seed = 1;
        const rnd = (...k) => { let h = seed; for (const v of k) { h = Math.imul(h ^ v, 2654435761); h ^= h >>> 13; } return (h >>> 0) / 4294967296; };
        // each square's star sits at a random (but fixed) spot around its letter
        function spot(r: number, c) {
            const a = rnd(r, c, 1) * TAU, d = 0.3 + rnd(r, c, 2) * 0.1;
            return [c + 0.5 + Math.cos(a) * d, r + 0.52 + Math.sin(a) * d];
        }
        function update(game, boardEl) {
            const size = game.puzzle.size;
            if (!layers || !boardEl.contains(layers[0])) {
                layers = [0, 1].map(k => {
                    const l = U.svg("svg", { class: "space-const tw" + k, viewBox: `0 0 ${size} ${size}`, preserveAspectRatio: "none", "aria-hidden": "true" });
                    boardEl.appendChild(l);
                    return l;
                });
                stars = new Map();
                seed = U.hash(game.puzzle.seed + game.puzzle.mode);
            }
            const filled = (r: number, c) => game.letters[r][c] !== "";
            const full = new Set();
            for (const entry of [...game.puzzle.across, ...game.puzzle.down]) {
                const cells = Game.cellsOf(entry);
                if (!cells.every(([r, c]) => filled(r, c))) continue;
                const key = entry.direction + entry.number;
                full.add(key);
                if (stars.has(key)) continue;
                const pts = cells.map(([r, c]) => spot(r, c));
                const gEl = U.svg("g", { class: "const grow" }, layers[stars.size % 2]);
                U.svg("polyline", { points: pts.map(p => p.join(",")).join(" "), pathLength: 1, class: "const-line" }, gEl);
                pts.forEach(([x, y], i: number) => {
                    const st = U.svg("g", { transform: `translate(${x} ${y})` }, gEl);
                    U.svg("path", { d: "M0,-.09 L.02,-.02 L.09,0 L.02,.02 L0,.09 L-.02,.02 L-.09,0 L-.02,-.02Z", class: "const-star", style: `animation-delay:${(0.12 + i * 0.07).toFixed(2)}s` }, st);
                });
                stars.set(key, gEl);
            }
            for (const [key, node] of stars) if (!full.has(key)) { node.remove(); stars.delete(key); }
        }
        function type(cell) {
            const c = U.center(cell);
            FX.burst({ x: c.x, y: c.y, n: 10, colors: ["#7ffbff", "#ffffff", "#b48cff"], shape: "spark", speed: [60, 170], gravity: 0, drag: 3, life: [0.25, 0.5], size: [1.2, 2.2], glow: true });
        }
        function wordDone(entry, cells, boardEl) {
            cells.forEach(([r, c], i: number) => setTimeout(() => {
                const cell = Game.cellEl(r, c);
                if (!cell) return;
                const p = U.center(cell);
                FX.ring({ x: p.x, y: p.y, color: "#7ffbff", r0: 4, r1: p.w * 0.7, dur: 0.5, width: 3 });
            }, i * 55));
        }
        function clear() { if (layers) layers.forEach(l => l.remove()); layers = null; stars = new Map(); }
        return { update, type, wordDone, clear };
    })();

    // ---------------------------------------------------------------------------------------------
    // The win: a black hole swallows the board, then a supernova and a warp jump bring it back
    // ---------------------------------------------------------------------------------------------
    async function celebrate(c, { boardEl }) {
        if (U.motion() === "still") return;
        const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
        const b = U.center(boardEl);
        boardEl.classList.add("sp-charge");
        c.cleanup(() => boardEl.classList.remove("sp-charge"));
        Sound.play("rumble");
        for (let i = 0; i < 13; i++) { await c.wait(50); if (c.skipped) return; prepare(1.25); }      // (the hole's pictures, one at a time)

        // the black hole opens in the middle of the screen, pulling glowing debris from every square
        const hole = { r: 0, target: Math.min(W, H) * 0.09, t: 0, phase: "grow", alive: true, dust: makeDust(U.touch() ? 60 : 110), debris: [] };
        for (const cell of Game.openCells()) {
            const p = U.center(cell);
            for (let i = 0; i < 5; i++) {
                const dx = p.x + U.rand(-p.w / 2, p.w / 2) - cx, dy = p.y + U.rand(-p.h / 2, p.h / 2) - cy;
                hole.debris.push({ a: Math.atan2(dy, dx), d: Math.hypot(dx, dy), s: U.rand(1.5, 3.5), c: U.pick(["#7ffbff", "#b48cff", "#ffffff", "#ffd27a"]), delay: U.rand(0, 0.9) });
            }
        }
        FX.add({
            fixed: true,                                        // full-screen: the hole sits in the middle of the screen, not on the board
            update(dt: number) {
                hole.t += dt;
                if (hole.phase === "grow") hole.r += (hole.target - hole.r) * Math.min(1, dt * 2.6);
                if (hole.phase === "collapse") { hole.r *= Math.pow(0.002, dt); if (hole.r < 0.6) return false; }
                stepDust(hole.dust, dt * 2.5);
                for (const d of hole.debris) {
                    if (hole.t < d.delay) continue;
                    d.a += dt * (260 / Math.max(30, d.d));
                    d.d = Math.max(0, d.d - dt * (60 + 9000 / Math.max(40, d.d)));
                }
                return hole.alive;
            },
            draw(g: CanvasRenderingContext2D) {
                // space darkens toward the hole: a soft falloff, no edge (a small picture drawn once by the processor, faded
                // in with alpha: a see-through gradient drawn by the graphics chip holds up the first win in a new browser)
                const dim = Math.min(0.78, hole.t * 0.7), far = Math.hypot(W, H) * 0.75;
                if (!(hole as any).vg) {
                    (hole as any).vg = Worlds.canvas(1, 1);
                    (hole as any).vg.width = (hole as any).vg.height = 256;
                    const x = (hole as any).vg.getContext("2d", { willReadFrequently: true }), vg = x.createRadialGradient(128, 128, 0, 128, 128, 102.4);
                    vg.addColorStop(0, "rgba(2,0,10,1)"); vg.addColorStop(0.55, "rgba(4,0,16,.85)"); vg.addColorStop(1, "rgba(6,2,22,.55)");
                    x.fillStyle = vg;
                    x.fillRect(0, 0, 256, 256);
                }
                g.globalAlpha = dim;
                g.drawImage((hole as any).vg, cx - far, cy - far, far * 2, far * 2);
                g.globalAlpha = 1;
                g.globalCompositeOperation = "lighter";
                for (const d of hole.debris) {
                    if (d.d < hole.r * 1.05) continue;
                    g.fillStyle = d.c;
                    g.globalAlpha = Math.min(1, d.d / 120);
                    g.fillRect(cx + Math.cos(d.a) * d.d, cy + Math.sin(d.a) * d.d * 0.75, d.s, d.s);
                }
                g.globalAlpha = 1;
                g.globalCompositeOperation = "source-over";
                drawBlackHole(g, cx, cy, hole.r, hole.t * 2.4, { tilt: 0.3, spin: 1.5, glow: 1.25, dust: hole.dust });
            }
        });
        c.cleanup(() => { hole.alive = false; });
        // once space has gone dark around the hole, the scene behind waits (it can't be seen; drawing it under the
        // hole made the win stutter), and comes back for the supernova
        const pause = setTimeout(() => Worlds.cover(true), 1100);
        c.cleanup(() => { clearTimeout(pause); Worlds.cover(false); });
        const swallow = boardEl.animate([
            { transform: "none" },
            { transform: `translate(${(cx - b.x) * 0.4}px, ${(cy - b.y) * 0.4}px) rotate(90deg) scale(.75)`, offset: 0.45 },
            { transform: `translate(${cx - b.x}px, ${cy - b.y}px) rotate(560deg) scale(0)` }
        ], { duration: 1600, delay: 450, easing: "cubic-bezier(.5,0,.85,.4)", fill: "forwards" });
        c.cleanup(() => swallow.cancel());
        await c.wait(2150);
        if (c.skipped) return;

        // collapse... and a supernova
        hole.phase = "collapse";
        Worlds.cover(false);
        Sound.play("implode");
        await c.wait(380);
        if (c.skipped) return;
        FX.flash("#eaf6ff", 700, 0.95);
        Sound.play("supernova");
        FX.shake(16, 600);
        const R = Math.hypot(W, H) * 0.62;
        FX.ring({ x: cx, y: cy, color: "#7ffbff", r1: R, dur: 1.1, width: 28 });
        FX.ring({ x: cx, y: cy, color: "#c9a0ff", r1: R * 0.8, dur: 1.4, width: 16 });
        FX.ring({ x: cx, y: cy, color: "#ffd27a", r1: R * 0.55, dur: 1.6, width: 8 });
        FX.burst({ x: cx, y: cy, n: U.touch() ? 110 : 240, colors: ["#ffffff", "#7ffbff", "#b48cff", "#ffd27a"], shape: "spark", speed: [250, 1200], gravity: 0, drag: 0.8, life: [0.8, 1.9], size: [1.5, 3.2], glow: true });
        FX.burst({ x: cx, y: cy, n: 46, colors: ["#ffffff", "#ffd27a", "#7ffbff"], shape: "star", speed: [150, 650], gravity: 0, drag: 1, life: [1.2, 2.2], size: [4, 10], glow: true, spin: 3 });
        // the warp jump: stars streak out from the middle
        const streaks = Array.from({ length: U.touch() ? 110 : 260 }, () => ({ a: Math.random() * TAU, d: U.rand(0, 1), sp: U.rand(0.5, 1.6) }));
        let wt = 0;
        FX.add({
            fixed: true,                                        // full-screen warp streaks
            update: (dt) => (wt += dt) < 1.8,
            draw(g: CanvasRenderingContext2D) {
                const k = wt / 1.8, fade = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85, Rr = Math.hypot(W, H) / 2;
                g.globalCompositeOperation = "lighter";
                for (const s of streaks) {
                    const d = ((s.d + wt * s.sp * 0.9) % 1) * Rr, len = 30 + 220 * s.sp * fade;
                    g.strokeStyle = `rgba(170,225,255,${(0.7 * fade).toFixed(2)})`;
                    g.lineWidth = 1 + s.sp;
                    g.beginPath();
                    g.moveTo(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d);
                    g.lineTo(cx + Math.cos(s.a) * (d + len), cy + Math.sin(s.a) * (d + len));
                    g.stroke();
                }
                g.globalCompositeOperation = "source-over";
            }
        });
        swallow.cancel();
        const rocket = Anim.play("space-win", { ms: 2400, fadeMs: 250, rect: { x: 0, y: 0, w: W, h: H } });           // the whole screen: it flies off the edge
        c.cleanup(() => rocket.stop());
        Anim.motion().then(({ animate, stagger }) => {
            if (c.skipped) return;
            const cells = Game.openCells();
            const run = animate(cells, { scale: [1, 1.08, 1] }, { duration: 0.6, delay: stagger(0.025, { from: "center" }), ease: "easeOut" });
            c.cleanup(() => { try { run.complete(); } catch (err) { /* done */ } cells.forEach((el: HTMLElement) => { el.style.transform = ""; el.style.filter = ""; }); });
        }).catch(() => null);
        boardEl.animate([
            { transform: "scale(.15) rotate(-140deg)", opacity: 0 },
            { transform: "scale(1.07) rotate(4deg)", opacity: 1, offset: 0.65 },
            { transform: "none", opacity: 1 }
        ], { duration: 1000, easing: "cubic-bezier(.2,.8,.3,1)" });
        await c.wait(2300);                                       // until the rocket has flown off the screen
    }

    // ---------------------------------------------------------------------------------------------
    // Title card: an incoming transmission
    // ---------------------------------------------------------------------------------------------
    async function titleCard(c, info) {
        const card = U.el("div", { class: "tc tc-space", "aria-hidden": "true", html: `
            <div class="tcs-scan"></div>
            <div class="tcs-frame">
                <i class="tcs-c tl"></i><i class="tcs-c tr"></i><i class="tcs-c bl"></i><i class="tcs-c br"></i>
                <div class="tcs-line">&#9656; INCOMING TRANSMISSION</div>
                <div class="tcs-title">${U.esc(info.title)}</div>
                <div class="tcs-sub">${U.esc(info.sub)}</div>
                <div class="tcs-bar"><i></i></div>
                <div class="tcs-line dim">STARDATE ${U.esc(info.stardate)} &middot; SIGNAL LOCKED</div>
            </div>` });
        document.getElementById("overlay").appendChild(card);
        c.cleanup(() => card.remove());
        Sound.play("title");
        await c.wait(1750);
        if (c.skipped) return;
        card.classList.add("out");
        Sound.play("whoosh");
        await c.wait(420);
    }

    // ---------------------------------------------------------------------------------------------
    // The mascot: Nova, a little robot astronaut
    // ---------------------------------------------------------------------------------------------
    function drawNova(g: CanvasRenderingContext2D, s) {
        const bob = Math.sin(s.t * 2.1) * 4 - s.hop * 10;
        g.save();
        g.translate(80, 82 + bob);
        // jet flame
        const fl = 1 + Math.sin(s.t * 30) * 0.15 + s.excite * 0.6;
        const fg = g.createLinearGradient(0, 40, 0, 40 + 26 * fl);
        fg.addColorStop(0, "rgba(255,255,255,.95)");
        fg.addColorStop(0.3, "rgba(127,251,255,.85)");
        fg.addColorStop(1, "rgba(124,92,255,0)");
        g.fillStyle = fg;
        g.beginPath();
        g.moveTo(-9, 40); g.quadraticCurveTo(0, 40 + 34 * fl, 9, 40); g.closePath();
        g.fill();
        // body
        g.lineWidth = 3;
        g.strokeStyle = "#1d2340";
        g.fillStyle = "#e8ecff";
        g.beginPath(); g.roundRect(-24, 6, 48, 36, 14); g.fill(); g.stroke();
        const pulse = 0.5 + 0.5 * Math.sin(s.t * 3);
        g.fillStyle = `rgba(41,230,255,${0.5 + pulse * 0.5})`;
        g.beginPath(); g.arc(0, 24, 6, 0, TAU); g.fill();
        g.fillStyle = "#ff4d8d"; g.fillRect(-15, 16, 6, 4); g.fillStyle = "#ffd166"; g.fillRect(-15, 23, 6, 4);
        // arms (they wave when it's happy)
        const wave = s.mood === "happy" || s.mood === "wow" ? Math.sin(s.t * 9) * 0.5 : 0.15;
        for (const side of [-1, 1]) {
            g.save();
            g.translate(side * 24, 16);
            g.rotate(side * (0.5 + (side > 0 ? wave : 0)));
            g.fillStyle = "#e8ecff";
            g.beginPath(); g.roundRect(-5, -4, 10, 22, 5); g.fill(); g.stroke();
            g.restore();
        }
        // helmet
        const hg = g.createRadialGradient(-12, -32, 4, 0, -18, 38);
        hg.addColorStop(0, "#ffffff");
        hg.addColorStop(1, "#c3cbff");
        g.fillStyle = hg;
        g.beginPath(); g.arc(0, -18, 34, 0, TAU); g.fill(); g.stroke();
        // antenna with a blinking light
        g.beginPath(); g.moveTo(14, -48); g.lineTo(20, -62); g.stroke();
        g.fillStyle = Math.sin(s.t * 4) > 0 ? "#ff4d5e" : "#7a1f2b";
        g.beginPath(); g.arc(20, -64, 4.5, 0, TAU); g.fill(); g.stroke();
        // visor
        g.fillStyle = "#121735";
        g.beginPath(); g.roundRect(-25, -34, 50, 30, 13); g.fill();
        // eyes
        const ex = s.look * 4;
        g.fillStyle = "#29e6ff";
        g.shadowColor = "#29e6ff";
        g.shadowBlur = 10;
        for (const side of [-1, 1]) {
            const x = side * 10 + ex, y = -20;
            if (s.blink > 0.5) { g.fillRect(x - 6, y, 12, 2.5); continue; }
            if (s.mood === "happy") {
                g.lineWidth = 3; g.strokeStyle = "#29e6ff";
                g.beginPath(); g.arc(x, y + 3, 5.5, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
            } else if (s.mood === "wow") {
                g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill();
            } else if (s.mood === "sad") {
                g.fillRect(x - 5, y - 1, 10, 4);
            } else {
                g.beginPath(); g.roundRect(x - 4, y - 6, 8, 11, 4); g.fill();
            }
        }
        // mouth (it moves while talking)
        const mw = 6 + s.talk * 6;
        g.fillRect(-mw / 2, -10 + (s.mood === "sad" ? 1 : 0), mw, 2 + s.talk * 3);
        g.shadowBlur = 0;
        // visor shine
        g.strokeStyle = "rgba(255,255,255,.35)";
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, -18, 28, Math.PI * 1.15, Math.PI * 1.45); g.stroke();
        g.restore();
    }

    // ---------------------------------------------------------------------------------------------
    // Sounds: soft sines through an echo, deep rumbles for the big moments
    // ---------------------------------------------------------------------------------------------
    const sounds = {
        type: () => { const f = U.rand(880, 1400); tone({ f, f2: f * 1.5, type: "sine", d: 0.09, v: 0.06, echo: 0.25 }); },
        erase: () => tone({ f: 520, f2: 300, type: "sine", d: 0.12, v: 0.06, echo: 0.15 }),
        move: () => {},
        word: () => [0, 4, 7, 11, 14].forEach((n, i) => tone({ t: i * 0.055, f: midi(74 + n), type: "sine", d: 0.4, v: 0.055, echo: 0.45 })),
        wrong: () => { tone({ f: 240, f2: 120, type: "sawtooth", d: 0.32, v: 0.05, filt: { f: 900 } }); tone({ t: 0.12, f: 200, f2: 100, type: "sawtooth", d: 0.3, v: 0.04, filt: { f: 700 } }); },
        right: () => [0, 7, 12, 19].forEach((n, i) => tone({ t: i * 0.07, f: midi(79 + n), type: "sine", d: 0.5, v: 0.05, echo: 0.5 })),
        reveal: () => { tone({ f: 2400, f2: 600, type: "sine", d: 0.3, v: 0.06, echo: 0.3 }); noise({ f: 3000, f2: 800, d: 0.25, v: 0.05, q: 2 }); },
        flip: () => tone({ f: 1800, f2: 900, type: "sine", d: 0.08, v: 0.04 }),
        rumble: () => { tone({ f: 55, f2: 32, d: 2.6, v: 0.45, a: 0.7 }); noise({ type: "lowpass", f: 180, f2: 700, d: 2.4, v: 0.22, a: 0.9 }); tone({ f: 110, f2: 220, type: "sawtooth", d: 2.4, v: 0.02, a: 1.6, filt: { f: 500 } }); },
        implode: () => { tone({ f: 900, f2: 60, type: "sine", d: 0.4, v: 0.12 }); noise({ f: 4000, f2: 200, d: 0.38, v: 0.12, q: 1.5 }); },
        supernova: () => {
            tone({ f: 90, f2: 26, d: 1.8, v: 0.7 });
            noise({ type: "lowpass", f: 3000, f2: 80, d: 2, v: 0.5 });
            chord(0.05, [57, 64, 69, 73, 76, 81], { type: "sawtooth", d: 2.6, v: 0.022, a: 0.05, filt: { f: 2600 }, echo: 0.3 });
            [88, 91, 95, 100].forEach((n, i) => tone({ t: 0.3 + i * 0.09, f: midi(n), type: "sine", d: 0.9, v: 0.04, echo: 0.6 }));
        },
        win: () => {},
        streak: () => [72, 79, 84, 91].forEach((n, i) => tone({ t: i * 0.08, f: midi(n), type: "sine", d: 0.6, v: 0.05, echo: 0.5 })),
        achievement: () => { [76, 83, 88].forEach((n, i) => tone({ t: i * 0.09, f: midi(n), type: "sine", d: 0.7, v: 0.06, echo: 0.5 })); noise({ type: "highpass", f: 6000, d: 0.6, v: 0.04 }); },
        title: () => { [0, 0.12, 0.24].forEach((t, i) => tone({ t, f: [1200, 1500, 1800][i], type: "square", d: 0.05, v: 0.025 })); noise({ t: 0.3, f: 300, f2: 4000, d: 0.5, v: 0.08, q: 0.8 }); tone({ t: 0.35, f: midi(69), type: "sine", d: 1.2, v: 0.06, echo: 0.4 }); },
        tile: (i: number) => tone({ f: midi(76 + (i % 6) * 2), type: "sine", d: 0.18, v: 0.05, echo: 0.35 }),
        start: () => { noise({ f: 200, f2: 7000, d: 0.9, v: 0.12, q: 0.9 }); tone({ f: 80, f2: 900, type: "sawtooth", d: 0.9, v: 0.03, filt: { f: 1800 } }); tone({ t: 0.85, f: 60, f2: 30, d: 0.8, v: 0.5 }); },
        select: () => tone({ f: 1760, f2: 2200, type: "sine", d: 0.06, v: 0.05, echo: 0.2 }),
        nav: () => { noise({ f: 600, f2: 3000, d: 0.25, v: 0.07, q: 1 }); tone({ f: 660, f2: 990, type: "sine", d: 0.18, v: 0.05, echo: 0.3 }); }
    };

    Worlds.register({
        id: "space", name: "Deep Space", icon: "\u{1FA90}", tagline: "A Blazing Sun. A Black Hole.",
        modes: ["light", "dark"],
        scene, rive: "space-win", board, celebrate, titleCard, sounds, transition: "warp",
        mascot: { name: "NOVA", draw: drawNova },
        lines: {
            hello: ["Systems online. Ready to solve, Commander?", "Welcome aboard! Today's puzzles are in orbit.", "Scanning the grid... all systems go."],
            start: ["Tap a square and start typing. Space flips Across and Down!", "Launch sequence ready. Pick a square!"],
            word: ["Locked in!", "Stellar!", "That word is in orbit.", "Constellation complete!", "Out of this world!", "Nice trajectory!"],
            win: ["Mission complete! You just bent spacetime with words.", "Supernova solve!", "Houston, we have a winner!"],
            wrong: ["Hmm, a few readings are off.", "Houston, we have a couple of typos."],
            right: ["All readings nominal!", "Every letter checks out!"],
            idle: ["Scanning... try a crossing word for a hint.", "Even astronauts get stuck. Try the shortest clue!"],
            reveal: ["Revealing coordinates...", "Sensor sweep complete."]
        },
        introFlourish(stage) {
            const p = U.center(stage);
            FX.ring({ x: p.x, y: p.y, color: "#7ffbff", r1: Math.max(innerWidth, innerHeight) * 0.6, dur: 1.2, width: 18 });
            FX.burst({ x: p.x, y: p.y, n: 120, colors: ["#ffffff", "#7ffbff", "#b48cff"], shape: "spark", speed: [200, 900], gravity: 0, drag: 1, life: [0.6, 1.4], size: [1.2, 2.6], glow: true });
        },
        drawBlackHole
    });
}
