// Every boss move's own big effect. The boss's moves come FROM the boss (its portrait) and land ON you: your board, the squares they
// changed, your clue list, your abilities, your Super meter, your items. Each one is staged like the abilities in
// spells-abilities.js: a source, something that travels, the hit, the letters reacting, physical particles.
// Moves that power the boss up (Umbrella, Jet Stream...) play on the boss instead.
// c = { cells: [{el, ch}] (your squares it changed, with their old letters), area, from (the boss), to }
export function startSpellsMoves() {
    const K = Spells.kit;
    const { add, wait, rect, mid, rnd, jag, stroke, bolt, glow, splat, vine, vortex, letterGhosts, leave, TAU, pick, $, lerp, ease,
        portrait, bossBoard, myBoard, pts, cellsOf, sim, burst, spray, ring, lob, flash, drawEraser, drawAcorn, drawSnowball, drawPie } = K;
    const D = Spells.define;
    const settle = () => wait(60);                     // let the move's own classes land on the squares first
    const from = c => (portrait() ? mid(portrait()) : c.from);
    const board = () => rect(myBoard());
    const boardMid = () => mid(myBoard());
    const els = (sel: string) => cellsOf(sel).map(mid);
    const clues = () => $(".clues") || myBoard();
    const tone = o => Sound.tone({ ...o, boss: true });           // (at the move's or ability's level: Sound.bossLevel)
    const fade = (k: number, from = 0.8) => (k > from ? (1 - k) / (1 - from) : 1);
    // a straight shot from a to b with a glowing head and a trail (beams, jets, darts)
    function shot(a, b, { color = "#fff", size = 8, life = 0.45, trail = 18 } = {}) {
        return new Promise(res => {
            const path = [];
            add({ life, draw(ctx: CanvasRenderingContext2D, k) {
                const q = ease(k), x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q);
                path.push([x, y]); if (path.length > trail) path.shift();
                ctx.globalCompositeOperation = "lighter";
                path.forEach(([px, py], i) => { ctx.globalAlpha = i / path.length * 0.7; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, size * (0.3 + 0.7 * i / path.length), 0, TAU); ctx.fill(); });
                ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.shadowColor = color; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(x, y, size * 0.7, 0, TAU); ctx.fill();
            } });
            setTimeout(res, K.still() ? 0 : life * 1000);
        });
    }
    // a cloud of soft puffs that billows out from a point (ink, smoke, steam, dust)
    function cloud(p, { colors, n = 30, r = 120, life = 1.6, rise = 0 }: any = {}) {
        burst(Array.from({ length: K.lite() ? n / 2 : n }, () => { const a = rnd(0, TAU), v = rnd(30, r); return { x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rise, life: rnd(life * 0.7, life), size: rnd(14, 30), grow: 1.2, color: pick(colors), shape: "glow", drag: 1.4, alpha: 0.75 }; }));
    }
    // a ring of light that shrinks inward (pressure, suction)
    function implode(p, { color = "#fff", r = 200, life = 0.8, width = 5 } = {}) {
        add({ life, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = k; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r * (1 - ease(k))), 0, TAU); ctx.stroke(); } });
    }
    // draws a simple pen/marker/brush tip at x,y
    function drawPen(ctx: CanvasRenderingContext2D, x: number, y: number, body: string, tip: string, ang = -0.7) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(Spells.unit(), Spells.unit()); ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2;
        ctx.fillStyle = tip; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -16); ctx.lineTo(-7, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = body; ctx.fillRect(-8, -90, 16, 74); ctx.strokeRect(-8, -90, 16, 74); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(-5, -86, 4, 66);
        ctx.restore();
    }

    // =========================================================================================
    // Notebook: The Big Eraser
    // =========================================================================================
    // Rub Out: the boss's own eraser flies over and scrubs out your letters one by one, crumbs everywhere
    D("m-rubout", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c).length ? pts(c) : [boardMid()];
        let i = 0;
        await lob(from(c), ps[0], { life: 0.5, height: 120, drawFn: (ctx, x, y, k: number) => drawEraser(ctx, x, y, k * 6) });
        for (const p of ps) {
            await new Promise(res => { add({ life: 0.42, draw(ctx, k, t: number) { drawEraser(ctx, p.x + Math.sin(t * 40) * 12, p.y - 4, -0.2 + Math.sin(t * 40) * 0.15); } }); setTimeout(res, K.still() ? 0 : 420); });
            spray(p, 14, { color: ["#ff9fb4", "#f6e9ee", "#e7c4cc"], shape: "crumb", speed: [80, 220], size: [2, 4], g: 700, life: [0.4, 0.8] });
            if (ghosts[i]) leave([ghosts[i]], "smear");
            i++;
        }
        await leave(ghosts.slice(i), "smear");
    });
    // Crumple: a giant hand of creases folds your board: crease lines shoot across it, the paper buckles, scraps fly
    D("m-crumple", async c => {
        await settle();
        const b = board(), o = boardMid(), lines = Array.from({ length: 12 }, () => { const a = rnd(0, TAU); return jag(o, { x: o.x + Math.cos(a) * b.width, y: o.y + Math.sin(a) * b.height }, 0.25, 4); });
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
            const grow = ease(Math.min(1, k * 2.5));
            ctx.save(); ctx.beginPath(); ctx.rect(b.left, b.top, b.width, b.height); ctx.clip(); ctx.globalAlpha = fade(k);
            for (const l of lines) { const n = Math.max(2, Math.floor(l.length * grow)); stroke(ctx, l.slice(0, n), 3, "rgba(255,255,255,.9)", "rgba(0,0,0,.3)"); ctx.save(); ctx.translate(2, 2); stroke(ctx, l.slice(0, n), 2, "rgba(60,50,70,.35)"); ctx.restore(); }
            ctx.restore();
        } });
        myBoard().animate([{ transform: "none" }, { transform: "scale(.94, .9) rotate(-1.5deg)", filter: "brightness(.92)" }, { transform: "scale(.98) rotate(.8deg)" }, { transform: "none" }], { duration: 700, easing: "ease-in-out" });
        tone({ f: 900, f2: 200, d: 0.25, v: 0.06, type: "sawtooth" });
        spray(o, 22, { color: ["#fffdf6", "#e6e8ef"], shape: "square", speed: [120, 340], size: [5, 10], g: 500, life: [0.6, 1.1], spin: 8 });
        await wait(900);
    });
    // Ink Blot: a fat drop of ink falls from above and bursts across the middle of your board
    D("m-inkblot", async c => {
        const o = boardMid(), b = board();
        await new Promise(res => { add({ life: 0.45, draw(ctx: CanvasRenderingContext2D, k: number) { const y = lerp(-40, o.y, k * k); ctx.fillStyle = "#1a1424"; ctx.beginPath(); ctx.moveTo(o.x, y - 40); ctx.quadraticCurveTo(o.x + 22, y, o.x, y + 16); ctx.quadraticCurveTo(o.x - 22, y, o.x, y - 40); ctx.fill(); } }); setTimeout(res, K.still() ? 0 : 450); });
        FX.shake(8, 300);
        splat(o, { color: "#1a1424", r: Math.min(b.width, b.height) * 0.3, drips: 7, life: 2.4 });
        for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), d = rnd(60, 140); splat({ x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d }, { color: "#1a1424", r: rnd(8, 16), drips: 1, life: 2.2 }); }
        spray(o, 40, { color: ["#1a1424", "#2e2547"], shape: "drop", speed: [200, 520], size: [3, 6], g: 800, life: [0.5, 1] });
        tone({ f: 120, f2: 40, d: 0.3, v: 0.25 });
        await wait(700);
    });
    // Permanent Marker: a huge black marker scrawls a "no erasing" sign across your board, squeaking as it goes
    D("m-nobackspace", async c => {
        const o = boardMid(), r = Math.min(board().width, board().height) * 0.36;
        const path = [];
        for (let a = 0; a <= TAU; a += 0.12) path.push([o.x + Math.cos(a - 2) * r, o.y + Math.sin(a - 2) * r]);
        for (let s = 0; s <= 1; s += 0.06) path.push([o.x - r * 0.7 + r * 1.4 * s, o.y - r * 0.7 + r * 1.4 * s]);
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const n = Math.max(2, Math.floor(path.length * Math.min(1, k * 1.6)));
            ctx.globalAlpha = fade(k, 0.7) * 0.85; ctx.strokeStyle = "#151020"; ctx.lineWidth = r * 0.095; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath(); path.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
            ctx.globalAlpha = 1; const [x, y] = path[n - 1]; if (k < 0.65) drawPen(ctx, x, y, "#2b2233", "#151020");
        } });
        for (let i = 0; i < 4; i++) setTimeout(() => tone({ f: 1400 + i * 120, f2: 900, d: 0.08, v: 0.03, type: "square" }), K.still() ? 0 : i * 260);
        await wait(1400);
    });
    // Red Pen: a red pen darts around your board, circling your RIGHT letters and slashing them with fake marks
    D("m-fakecheck", async c => {
        await settle();
        const marks = els("#board .cell.wrong").slice(0, 8), list = marks.length ? marks : [boardMid()];
        for (let i = 0; i < list.length; i++) {
            const p = list[i], start = i ? list[i - 1] : from(c);
            await new Promise(res => { add({ life: 0.32, draw(ctx, k) { drawPen(ctx, lerp(start.x, p.x, ease(k)), lerp(start.y, p.y, ease(k)), "#e2283c", "#c42536", -0.5); } }); setTimeout(res, K.still() ? 0 : 280); });
            add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k: number) { const g2 = ease(Math.min(1, k * 4)); ctx.globalAlpha = fade(k); const u = Spells.unit(); ctx.strokeStyle = "#e2283c"; ctx.lineWidth = 3.5 * u; ctx.lineCap = "round"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 34 * u, 28 * u, -0.3, 0, TAU * g2); ctx.stroke(); if (g2 >= 1) { ctx.beginPath(); ctx.moveTo(p.x - 20 * u, p.y + 17 * u); ctx.lineTo(p.x + 20 * u, p.y - 17 * u); ctx.stroke(); } } });
            tone({ f: 1800, f2: 1200, d: 0.06, v: 0.04, type: "triangle" });
        }
        await wait(500);
    });

    // =========================================================================================
    // Garden: Queen Thistle
    // =========================================================================================
    // Thorn Tangle: black brambles burst out of the ground and coil around 3 of your empty squares
    D("m-thorns", async c => {
        await settle();
        const b = board(), targets = els("#board .cell.thorny"), list = targets.length ? targets : [boardMid()];
        list.forEach((p, i: number) => {
            const edge = [{ x: b.left - 10, y: rnd(b.top, b.bottom) }, { x: b.right + 10, y: rnd(b.top, b.bottom) }, { x: rnd(b.left, b.right), y: b.bottom + 10 }][i % 3];
            vine(edge, p, { color: "#3b2a1a", leaf: "#7a1f2a", life: 2.2 });
            setTimeout(() => add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
                const g2 = ease(Math.min(1, k * 2.5)); ctx.globalAlpha = fade(k);
                ctx.strokeStyle = "#3b2a1a"; ctx.lineWidth = 4; ctx.beginPath(); for (let s = 0; s < TAU * 2 * g2; s += 0.2) ctx.lineTo(p.x + Math.cos(s * 2) * 18, p.y + Math.sin(s * 3) * 14); ctx.stroke();
                ctx.fillStyle = "#1d140c"; for (let s = 0; s < 10 * g2; s++) { const a = s * 0.63, x = p.x + Math.cos(a) * 20, y = p.y + Math.sin(a) * 17; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.lineTo(x + Math.cos(a + 0.5) * 3, y + Math.sin(a + 0.5) * 3); ctx.fill(); }
            } }), K.still() ? 0 : 650);
        });
        await wait(800);
        list.forEach(p => spray(p, 8, { color: ["#7a1f2a", "#3b2a1a"], shape: "leaf", speed: [60, 160], size: [4, 7], g: 300, life: [0.5, 0.9] }));
        await wait(500);
    });
    // Petal Storm: a whirl of petals pours out of the queen and piles up over your clue list
    D("m-petals", async c => {
        const a = rect(clues()), f = from(c), list = [];
        for (let i = 0; i < (K.lite() ? 60 : 120); i++) { const tx = rnd(a.left, a.right), ty = rnd(a.top, a.bottom); list.push({ x: f.x + rnd(-30, 30), y: f.y + rnd(-30, 30), tx, ty, d: rnd(0, 0.5), c: pick(["#ffc1d9", "#ff8fb8", "#ffffff", "#e3b8ff"]), s: rnd(5, 9), r: rnd(0, 6) }); }
        add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = fade(k, 0.85);
            for (const p of list) { const q = Math.max(0, Math.min(1, (k * 1.4 - p.d) / 0.6)), e = ease(q); const x = lerp(p.x, p.tx, e) + Math.sin(q * 9 + p.r) * 60 * (1 - q), y = lerp(p.y, p.ty, e) - Math.sin(q * Math.PI) * 120;
                ctx.save(); ctx.translate(x, y); ctx.rotate(p.r + t * 4 * (1 - q)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        } });
        await wait(1500);
    });
    // Aphid Swarm: a buzzing cloud of little green bugs streams out of the queen; one lands on your board
    D("m-minion", async c => {
        const f = from(c), b = boardMid(), list = [];
        for (let i = 0; i < 26; i++) list.push({ ph: rnd(0, TAU), sp: rnd(6, 12), off: rnd(20, 70), d: rnd(0, 0.3) });
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = fade(k, 0.75);
            for (const p of list) { const q = Math.max(0, Math.min(1, k * 1.4 - p.d)), x = lerp(f.x, b.x, ease(q)) + Math.cos(t * p.sp + p.ph) * p.off * (1 - q * 0.6), y = lerp(f.y, b.y, ease(q)) + Math.sin(t * p.sp * 1.3 + p.ph) * p.off * 0.6 - Math.sin(q * Math.PI) * 80;
                ctx.fillStyle = "#7be36b"; ctx.beginPath(); ctx.ellipse(x, y, 4, 3, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(x - 1, y - 3, 2.5, 1.5, Math.sin(t * 40) * 0.6, 0, TAU); ctx.fill(); }
        } });
        for (let i = 0; i < 6; i++) setTimeout(() => tone({ f: 220 + Math.random() * 40, f2: 240, d: 0.12, v: 0.03, type: "sawtooth" }), K.still() ? 0 : i * 120);
        await wait(1300);
        spray(b, 12, { color: ["#7be36b", "#3fbf6b"], shape: "dot", speed: [40, 140], size: [2, 3], g: 200, life: [0.3, 0.6] });
    });
    // Wilt: dark tendrils reach out of the queen and suck the colour out of your board; dead petals fall
    D("m-drain", async c => {
        const m = boardMid(), f = from(c);
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = fade(k); ctx.strokeStyle = "#4a3a2a"; ctx.lineWidth = 3; ctx.lineCap = "round";
            for (let i = 0; i < 4; i++) { const reach = ease(Math.min(1, k * 2)); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.bezierCurveTo(f.x + 60 * Math.sin(t * 3 + i), f.y + 80, m.x - 40 + i * 20, m.y - 60, lerp(f.x, m.x, reach), lerp(f.y, m.y, reach)); ctx.stroke(); }
        } });
        await wait(500);
        burst(Array.from({ length: 30 }, () => ({ x: m.x + rnd(-30, 30), y: m.y + rnd(-30, 30), vx: (f.x - m.x) * rnd(0.6, 1.1), vy: (f.y - m.y) * rnd(0.6, 1.1), life: 1, size: rnd(3, 6), color: pick(["#ff5fa2", "#ffd23f", "#7ad7ff"]), shape: "glow", add: true, delay: rnd(0, 0.4) })));
        spray({ x: m.x, y: m.y - 20 }, 16, { color: ["#8a6a4a", "#6b4a2a", "#a08060"], shape: "petal", speed: [20, 80], angle: Math.PI / 2, spread: 1, size: [5, 8], g: 120, life: [1, 1.6], wob: [4, 60], delay: 0.3 });
        await wait(1000);
    });
    // Weed Wrap: weeds spiral up around each of your ability buttons and knot shut
    D("m-seal", async c => {
        const btns = cellsOf(".bp-ab").map(rect);
        btns.forEach((r, i: number) => setTimeout(() => add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const g2 = ease(Math.min(1, k * 2)); ctx.globalAlpha = fade(k, 0.85);
            ctx.strokeStyle = "#3f7a2c"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath();
            for (let s = 0; s < g2; s += 0.01) { const x = r.left + r.width * (0.5 + Math.sin(s * TAU * 3) * 0.48), y = r.bottom - r.height * s; ctx.lineTo(x, y); }
            ctx.stroke(); ctx.fillStyle = "#6fbf4a"; for (let s = 0.1; s < g2; s += 0.14) { const x = r.left + r.width * (0.5 + Math.sin(s * TAU * 3) * 0.48), y = r.bottom - r.height * s; ctx.beginPath(); ctx.ellipse(x, y, 7, 3.5, s * 9, 0, TAU); ctx.fill(); }
        } }), K.still() ? 0 : i * 120));
        await wait(1500);
    });

    // =========================================================================================
    // Acorn Woods: Old Grumbleowl
    // =========================================================================================
    // Hoot Hoot: the owl's hoot rolls out in sound rings over your clue list; feathers fly and the clue letters jumble
    D("m-hoot", async c => {
        const f = from(c), a = rect(clues()), o = mid(clues());
        for (let i = 0; i < 4; i++) setTimeout(() => add({ life: 1, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#e8792b"; ctx.lineWidth = 4; const x = lerp(f.x, o.x, k), y = lerp(f.y, o.y, k); ctx.beginPath(); ctx.arc(x, y, 30 + k * 90, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 30 + k * 90, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke(); } }), K.still() ? 0 : i * 180);
        await wait(700);
        spray(o, 14, { color: ["#8a5a2b", "#c9a07a", "#f6ecd2"], shape: "leaf", speed: [60, 200], size: [6, 10], g: 80, life: [1, 1.6], wob: [5, 100], jitter: a.width / 3 });
        burst(Array.from({ length: 24 }, () => ({ x: rnd(a.left, a.right), y: rnd(a.top, a.bottom), vx: rnd(-80, 80), vy: rnd(-80, 80), life: 0.9, size: 16, color: "rgba(43,34,51,.8)", shape: "text", text: pick("ABCDEFGHIKLMNOPRSTUW".split("")), vr: rnd(-6, 6), drag: 2 })));
        await wait(700);
    });
    // Acorn Drop: a shower of acorns rains onto your board and knocks your letters into the wrong squares
    D("m-acorns", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c).length ? pts(c) : [boardMid()];
        await Promise.all(ps.map((p, i: number) => new Promise<void>(async res => {
            await wait(i * 110);
            await new Promise(r2 => { add({ life: 0.45, draw(ctx, k: number) { drawAcorn(ctx, p.x + (1 - k) * 30, lerp(-30, p.y, k * k), 13 * Spells.unit(), k * 10); } }); setTimeout(r2, K.still() ? 0 : 450); });
            ring(p, { color: "#fff3d6", r: 34, width: 5 });
            spray(p, 10, { color: ["#c9a07a", "#8a5a2b"], shape: "crumb", speed: [80, 220], size: [2, 4], g: 700, life: [0.4, 0.7] });
            const dir = Math.random() < 0.5 ? -1 : 1;
            add({ life: 0.7, draw(ctx, k, t: number) { drawAcorn(ctx, p.x + dir * 150 * t, p.y - 260 * t + 700 * t * t, 13 * Spells.unit(), t * 16); } });
            if (ghosts[i]) leave([ghosts[i]], "pop");
            tone({ f: 380 + i * 50, f2: 180, d: 0.07, v: 0.15, type: "square" });
            res();
        })));
        await leave(ghosts.slice(ps.length), "pop");
    });
    // Nightfall: night creeps in from the edges of the screen; stars come out and a cold moon rises over your board
    D("m-darkcreep", async c => {
        const b = board(), o = boardMid(), stars = Array.from({ length: 40 }, () => ({ x: rnd(0, innerWidth), y: rnd(0, innerHeight), s: rnd(0.8, 2), ph: rnd(0, 6) }));
        add({ life: 2.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const close = ease(Math.min(1, k * 1.6)), a = fade(k, 0.75);
            const g = ctx.createRadialGradient(o.x, o.y, Math.max(1, (1 - close) * innerWidth * 0.9), o.x, o.y, innerWidth); g.addColorStop(0, "rgba(10,8,30,0)"); g.addColorStop(1, `rgba(10,8,30,${0.85 * a})`);
            ctx.fillStyle = g; ctx.fillRect(0, 0, innerWidth, innerHeight);
            ctx.globalAlpha = a * close; ctx.fillStyle = "#fff"; for (const s of stars) { ctx.globalAlpha = a * close * (0.5 + Math.sin(t * 4 + s.ph) * 0.5); ctx.fillRect(s.x, s.y, s.s, s.s); }
            ctx.globalAlpha = a; const my = lerp(b.top + 40, b.top - 50, close); ctx.fillStyle = "#f6f0d0"; ctx.shadowColor = "#f6f0d0"; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(b.right - 30, my, 26, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(10,8,30,.9)"; ctx.beginPath(); ctx.arc(b.right - 18, my - 8, 24, 0, TAU); ctx.fill();
        } });
        await wait(1600);
    });
    // Silent Wings: (on the boss) a great shadow of wings sweeps silently past; feathers drift down, then nothing
    D("m-ambush", async c => {
        const p = from(c), r = rect(portrait() || c.area);
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const x = lerp(r.left - 160, r.right + 160, ease(k)), flap = Math.sin(t * 9) * 0.4;
            ctx.globalAlpha = Math.sin(k * Math.PI) * 0.75; ctx.fillStyle = "rgba(30,20,40,.9)";
            ctx.save(); ctx.translate(x, p.y - 20); ctx.scale(2.2, 2.2);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-40, -30 - flap * 30, -90, -5 + flap * 20); ctx.quadraticCurveTo(-40, 6, 0, 8); ctx.fill();
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(40, -30 - flap * 30, 90, -5 + flap * 20); ctx.quadraticCurveTo(40, 6, 0, 8); ctx.fill(); ctx.restore();
        } });
        spray({ x: p.x, y: p.y - 40 }, 12, { color: ["#5a4a5a", "#8a7a8a"], shape: "leaf", speed: [20, 80], angle: Math.PI / 2, spread: 1.2, size: [6, 10], g: 60, life: [1.4, 2], wob: [3, 80], delay: 0.5 });
        await wait(1500);
    });
    // Stash Raid: a squirrel paw darts down, snatches a glowing acorn out of one of your ability buttons and runs off
    D("m-steal", async c => {
        const btn = pick(cellsOf(".bp-ab")) || myBoard(), b = mid(btn), f = from(c);
        await lob(f, b, { life: 0.4, height: 60, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number) => { ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(x, y, 14, 10, 0, 0, TAU); ctx.fill(); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(x + i * 7, y + 10, 3, 6, 0, 0, TAU); ctx.fill(); } } });
        btn.animate && btn.animate([{ transform: "none" }, { transform: "translateY(4px) scale(.93)" }, { transform: "none" }], { duration: 300 });
        spray(b, 14, { color: ["#ffe066", "#fff"], shape: "star", speed: [80, 200], size: [2, 4], g: 200, life: [0.3, 0.6], add: true });
        tone({ f: 900, f2: 1400, d: 0.1, v: 0.08, type: "triangle" });
        await lob(b, f, { life: 0.6, height: 140, trail: "rgba(255,220,100,.7)", drawFn: (ctx: CanvasRenderingContext2D, x, y, k: number) => { ctx.shadowColor = "#ffd23f"; ctx.shadowBlur = 16; drawAcorn(ctx, x, y, 11 * Spells.unit(), k * 10); } });
        glow(f, { color: "#ffd23f", r: 60 });
    });

    // =========================================================================================
    // Candy Hills: King Sourgum
    // =========================================================================================
    // Sour Splash: the king squeezes a giant lemon: sour juice sprays over your board, fizzing, and your letters fade out
    D("m-sour", async c => {
        const f = from(c), o = boardMid(), b = board(), ghosts = letterGhosts(c.cells);
        add({ life: 0.5, draw(ctx: CanvasRenderingContext2D, k: number) { const s = 1 - k * 0.4; ctx.save(); ctx.translate(f.x, f.y - 20); ctx.scale(1 + k * 0.3, s); ctx.fillStyle = "#f5e642"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 36, 26, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); } });
        await wait(300);
        burst(Array.from({ length: K.lite() ? 50 : 100 }, () => { const tx = rnd(b.left, b.right), ty = rnd(b.top, b.bottom), t = rnd(0.5, 0.8); return { x: f.x, y: f.y, vx: (tx - f.x) / t, vy: (ty - f.y) / t - 300, g: 600 / t, life: t + 0.4, size: rnd(2.5, 5), color: pick(["#d6f04a", "#f5e642", "#b8e04a", "#fff8a0"]), shape: "drop", delay: rnd(0, 0.25) }; }));
        await wait(700);
        for (let i = 0; i < 5; i++) spray({ x: rnd(b.left, b.right), y: rnd(b.top, b.bottom) }, 6, { shape: "bubble", color: "#fff", speed: [10, 50], angle: -Math.PI / 2, spread: 1, size: [2, 5], g: -80, life: [0.6, 1] });
        await leave(ghosts, "smear", { stagger: 25 });
    });
    // Sticky Floor: thick honey pours down over your board in glossy drips that pool at the bottom
    D("m-sticky", async c => {
        const b = board(), drips = Array.from({ length: 7 }, (_, i) => ({ x: b.left + (i + 0.5) * b.width / 7 + rnd(-14, 14), w: rnd(0.022, 0.04) * b.width, len: rnd(0.2, 0.72), sp: rnd(0.8, 1.3), lip: rnd(0.5, 1.5) }));
        add({ life: 2.4, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = fade(k, 0.8) * 0.92;
            const g = ctx.createLinearGradient(0, b.top, 0, b.top + b.height * 0.75); g.addColorStop(0, "#ffc54a"); g.addColorStop(1, "#cf7f14");
            ctx.fillStyle = g; ctx.strokeStyle = "rgba(122,66,6,.85)"; ctx.lineWidth = 2;
            // one poured sheet along the top edge, running down into necks that swell to fat drops
            ctx.beginPath(); ctx.moveTo(b.left - 8, b.top - 12); ctx.lineTo(b.right + 8, b.top - 12); ctx.lineTo(b.right + 8, b.top + 10);
            let x = b.right + 8;
            for (let i = drips.length - 1; i >= 0; i--) {
                const d = drips[i], h = 14 + b.height * d.len * ease(Math.min(1, k * d.sp * 1.4)), r = d.w * 0.85, neck = d.w * 0.42, root = d.w * 1.5, y = b.top;
                ctx.quadraticCurveTo((x + d.x + root) / 2, y + 8 + d.lip * 14, d.x + root, y + 14);
                ctx.bezierCurveTo(d.x + neck, y + 22, d.x + neck, y + h * 0.55, d.x + neck, Math.max(y + 18, y + h - r * 2));
                ctx.bezierCurveTo(d.x + neck, y + h - r, d.x + r, y + h - r, d.x + r, y + h);
                ctx.arc(d.x, y + h, r, 0, Math.PI);
                ctx.bezierCurveTo(d.x - r, y + h - r, d.x - neck, y + h - r, d.x - neck, Math.max(y + 18, y + h - r * 2));
                ctx.bezierCurveTo(d.x - neck, y + h * 0.55, d.x - neck, y + 22, d.x - root, y + 14);
                x = d.x - root;
            }
            ctx.quadraticCurveTo((x + b.left - 8) / 2, b.top + 22, b.left - 8, b.top + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "rgba(255,244,200,.85)"; ctx.lineCap = "round";
            ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.left, b.top - 4); ctx.lineTo(b.right, b.top - 4); ctx.stroke();
            for (const d of drips) {
                const h = 14 + b.height * d.len * ease(Math.min(1, k * d.sp * 1.4)), r = d.w * 0.85;
                ctx.lineWidth = Math.max(2, d.w * 0.18); ctx.beginPath(); ctx.moveTo(d.x - d.w * 0.18, b.top + 24); ctx.lineTo(d.x - d.w * 0.18, Math.max(b.top + 24, b.top + h - r * 2)); ctx.stroke();
                ctx.beginPath(); ctx.arc(d.x, b.top + h, r * 0.62, Math.PI * 0.8, Math.PI * 1.35); ctx.stroke();
            }
        } });
        await wait(1500);
    });
    // Sugar Rush (the king's): candy shrapnel bursts out of your board in zigzags while it shakes
    D("m-jitter", async c => {
        const o = boardMid();
        for (let i = 0; i < 3; i++) {
            const p = { x: o.x + rnd(-80, 80), y: o.y + rnd(-60, 60) };
            spray(p, 26, { color: ["#ff5fa2", "#7ad7ff", "#ffd23f", "#7dff6b", "#c08bff"], shape: "square", speed: [200, 480], size: [3, 6], g: 400, life: [0.5, 0.9], spin: 12 });
            add({ life: 0.4, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = pick(["#ff5fa2", "#7ad7ff", "#ffd23f"]); ctx.lineWidth = 3; ctx.beginPath(); for (let j = 0; j < 12; j++) ctx.lineTo(p.x - 80 + j * 14, p.y + (j % 2 ? -12 : 12) * (1 + k)); ctx.stroke(); } });
            FX.shake(7, 200);
            tone({ f: 600 + i * 200, f2: 1200, d: 0.08, v: 0.08, type: "square" });
            await wait(220);
        }
        await wait(300);
    });
    // Gum Bubble: a pink bubble of gum blows up out of your current word, wobbles... and sticks over it
    D("m-bubble", async c => {
        await settle();
        const cells = els("#board .cell.gummed"), list = cells.length ? cells : els("#board .cell.in-word");
        const p = list.length ? { x: list.reduce((s, q) => s + q.x, 0) / list.length, y: list.reduce((s, q) => s + q.y, 0) / list.length } : boardMid();
        sim(1.8, (ctx: CanvasRenderingContext2D, dt, t: number, k: number) => {
            const grow = Math.min(1, t / 0.7), r = 90 * ease(grow) * (1 + (grow >= 1 ? Math.sin((t - 0.7) * 20) * 0.06 * Math.exp(-(t - 0.7) * 4) : 0));
            ctx.globalAlpha = fade(k, 0.8) * 0.8;
            const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 0, p.x, p.y, Math.max(1, r)); g.addColorStop(0, "rgba(255,220,240,.9)"); g.addColorStop(0.6, "rgba(255,120,190,.6)"); g.addColorStop(1, "rgba(230,70,150,.8)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, r * 1.3), Math.max(1, r), 0, 0, TAU); ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.ellipse(p.x - r * 0.5, p.y - r * 0.45, r * 0.18, r * 0.09, -0.6, 0, TAU); ctx.fill();
        });
        await wait(700);
        tone({ f: 140, f2: 90, d: 0.15, v: 0.2 });
        await wait(800);
    });
    // Butterfingers: pats of butter slap onto your board and smear into greasy, glistening streaks
    D("m-fumble", async c => {
        const f = from(c), b = board();
        for (let i = 0; i < 5; i++) {
            const p = { x: rnd(b.left + 20, b.right - 20), y: rnd(b.top + 20, b.bottom - 20) };
            lob(f, p, { life: 0.45, height: 120, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(k * 6); ctx.fillStyle = "#ffe48a"; ctx.strokeStyle = "#c9a43a"; ctx.lineWidth = 2; ctx.fillRect(-12, -8, 24, 16); ctx.strokeRect(-12, -8, 24, 16); ctx.restore(); } })
                .then(() => { add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = fade(k, 0.6) * 0.6; ctx.fillStyle = "#ffe48a"; ctx.beginPath(); ctx.ellipse(p.x + k * 20, p.y, 16 + k * 26, 8, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(p.x - 8 + k * 30, p.y - 3, 10, 2); } }); spray(p, 5, { color: "#fff", shape: "star", speed: [20, 60], size: [1.5, 3], g: 0, life: [0.5, 0.9], add: true }); });
            await wait(120);
        }
        await wait(1000);
    });

    // =========================================================================================
    // Coral Reef: The Kraken
    // =========================================================================================
    // Ink Jet: the Kraken blasts a jet of ink across the screen; it billows into a cloud over your board
    D("m-ink", async c => {
        const f = from(c), o = boardMid();
        burst(Array.from({ length: K.lite() ? 40 : 80 }, () => { const t = rnd(0.35, 0.6); return { x: f.x, y: f.y, vx: (o.x - f.x) / t + rnd(-60, 60), vy: (o.y - f.y) / t + rnd(-60, 60), drag: 1.2, life: t + 0.8, size: rnd(10, 22), grow: 1.5, color: pick(["rgba(26,20,36,.8)", "rgba(46,37,71,.7)", "rgba(20,15,30,.85)"]), shape: "glow" }; }));
        await wait(450);
        cloud(o, ({ colors: ["rgba(26,20,36,.75)", "rgba(46,37,71,.6)"], n: 40, r: 180, life: 1.8 } as any));
        tone({ f: 200, f2: 60, d: 0.4, v: 0.18, type: "sawtooth" });
        await wait(900);
    });
    // Whirlpool: the water over your board starts to turn: foaming arms spiral faster and faster, bubbles sucked in
    D("m-whirl", async c => {
        const o = boardMid(), R0 = Math.max(board().width, board().height) * 0.6;
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85;
            for (let arm = 0; arm < 5; arm++) { ctx.strokeStyle = arm % 2 ? "rgba(140,220,255,.8)" : "rgba(230,250,255,.9)"; ctx.lineWidth = 4; ctx.beginPath(); for (let s = 0; s < 1; s += 0.02) { const a = arm * TAU / 5 + s * 7 + t * (3 + k * 6), r = R0 * (1 - s); ctx.lineTo(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r * 0.8); } ctx.stroke(); }
            const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 40); g.addColorStop(0, "rgba(10,40,80,.9)"); g.addColorStop(1, "transparent"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, 40, 0, TAU); ctx.fill();
        } });
        burst(Array.from({ length: 30 }, () => { const a = rnd(0, TAU), r = rnd(R0 * 0.6, R0); return { x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 0.7 - Math.sin(a) * 200, vy: -Math.sin(a) * r * 0.7 + Math.cos(a) * 200, life: 1.3, size: rnd(3, 7), color: "#fff", shape: "bubble", drag: 0.4 }; }));
        await wait(1300);
    });
    // Tidal Wave: a towering wave curls in from the side and crashes over your board in a blast of spray
    D("m-tidal", async c => {
        const b = board(), ghosts = letterGhosts(c.cells);
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number, t) {
            const x = lerp(b.left - 200, b.right + 220, ease(Math.min(1, k * 1.3))), h = b.height * 1.25, base = b.bottom + 20;
            ctx.globalAlpha = fade(k, 0.75);
            const g = ctx.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, "rgba(120,220,255,.9)"); g.addColorStop(1, "rgba(20,90,170,.9)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b.left - 300, base); ctx.lineTo(b.left - 300, base - h * 0.5);
            ctx.bezierCurveTo(x - 200, base - h * 0.7, x - 60, base - h * 1.05, x + 40, base - h * 0.8); ctx.quadraticCurveTo(x - 10, base - h * 0.62, x + 10, base - h * 0.48); ctx.bezierCurveTo(x + 80, base - h * 0.3, x + 120, base - 10, x + 160, base); ctx.fill();
            ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 60, base - h * 1.0); ctx.quadraticCurveTo(x + 10, base - h * 1.02, x + 40, base - h * 0.8); ctx.stroke();
            if (U.chance(0.6)) spray({ x: x + 30, y: base - h * 0.85 }, 3, { color: ["#ffffff", "#c9ecff"], shape: "drop", speed: [100, 300], angle: -0.6, spread: 0.8, size: [2, 5], g: 900, life: [0.5, 0.9] });
        } });
        await wait(600);
        FX.shake(10, 400);
        await leave(ghosts, "wash", { stagger: 30 });
    });
    // Riptide: a current rips backwards across your board: flowing lines and little fish swept the wrong way
    D("m-backwards", async c => {
        const b = board();
        burst(Array.from({ length: 36 }, () => ({ x: b.right + rnd(0, 200), y: rnd(b.top, b.bottom), vx: -rnd(500, 800), vy: 0, life: 1.4, size: rnd(30, 70), color: "rgba(200,240,255,.7)", shape: "streak", wob: [6, 120], ph: rnd(0, 6) })));
        for (let i = 0; i < 6; i++) { const y = rnd(b.top + 10, b.bottom - 10); add({ life: 1.3, draw(ctx: CanvasRenderingContext2D, k: number) { const x = lerp(b.right + 40, b.left - 60, k); ctx.save(); ctx.translate(x, y + Math.sin(k * 20) * 6); ctx.fillStyle = pick(["#ff9f2e", "#ffd23f", "#4fd2ff"]); ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(16, -6); ctx.lineTo(16, 6); ctx.fill(); ctx.restore(); } }); }
        await wait(1200);
    });
    // Deep Pressure: the ocean presses in: dark rings close on your board from all sides, bubbles squashed flat
    D("m-shrink", async c => {
        const o = boardMid(), R0 = Math.max(board().width, board().height);
        for (let i = 0; i < 4; i++) setTimeout(() => implode(o, { color: "rgba(80,160,230,.9)", r: R0 * (1.1 - i * 0.1), life: 0.9, width: 8 }), K.still() ? 0 : i * 200);
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) { const g = ctx.createRadialGradient(o.x, o.y, Math.max(1, R0 * (1 - k * 0.5) * 0.4), o.x, o.y, R0); g.addColorStop(0, "rgba(5,20,50,0)"); g.addColorStop(1, `rgba(5,20,50,${0.7 * Math.sin(k * Math.PI)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, innerWidth, innerHeight); } });
        tone({ f: 80, f2: 50, d: 0.8, v: 0.25 });
        await wait(1200);
    });

    // =========================================================================================
    // Snow Day: The Yeti
    // =========================================================================================
    // Deep Freeze: the Yeti's icy breath roars across the screen; frost locks over your board in crystals
    D("m-freeze", async c => {
        const f = from(c), o = boardMid();
        burst(Array.from({ length: K.lite() ? 40 : 80 }, () => { const t = rnd(0.4, 0.7); return { x: f.x, y: f.y, vx: (o.x - f.x) / t + rnd(-80, 80), vy: (o.y - f.y) / t + rnd(-80, 80), drag: 0.8, life: t + 0.4, size: rnd(8, 18), grow: 1, color: pick(["rgba(230,248,255,.7)", "rgba(190,230,255,.6)"]), shape: "glow" }; }));
        await wait(500);
        K.frost(o, board(), { life: 2 });
        spray(o, 30, { color: "#ffffff", shape: "flake", speed: [80, 260], size: [5, 9], g: 40, life: [1, 1.6], spin: 3 });
        flash("#e8f8ff", 200, 0.4);
        tone({ f: 2400, f2: 800, d: 0.5, v: 0.05, type: "triangle" });
        await wait(800);
    });
    // Whiteout: a white blizzard roars in, and snow drifts pile up over half your squares
    D("m-whiteout", async c => {
        await settle();
        const b = board(), piles = els("#board .cell.snowed");
        K.stream(b, { colors: ["#ffffff", "#e8f4ff"], n: 260, size: [2, 5], wobble: 2, life: 1.6 });
        burst(Array.from({ length: K.lite() ? 30 : 60 }, () => ({ x: b.left - rnd(0, 200), y: rnd(b.top - 40, b.bottom + 40), vx: rnd(600, 1000), vy: rnd(-20, 80), life: 1.3, size: rnd(5, 9), color: "#fff", shape: "flake", vr: rnd(-6, 6) })));
        piles.forEach((p, i: number) => setTimeout(() => add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k: number) { const g2 = ease(Math.min(1, k * 2)); ctx.globalAlpha = fade(k, 0.7); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 14 - 10 * g2, 26, 14 * g2, 0, Math.PI, TAU); ctx.fill(); } }), K.still() ? 0 : 500 + i * 30));
        await wait(1500);
    });
    // Avalanche: a rumbling wall of snow and boulders tumbles down over your board from the top
    D("m-avalanche", async c => {
        const b = board(), w = b.width, clods = [0, 1, 2].map(v => ChaosArt.snowClod(v)), snow = clods[0], n = K.lite() ? 24 : 46;
        // the slide's boulders: some race ahead of the front, most tumble in the thick of it, a few trail behind
        const lumps = Array.from({ length: n }, (_, i) => ({ x: b.left - 20 + (w + 40) * ((i * 0.618) % 1), lag: rnd(-0.12, 1) ** 2, size: rnd(0.13, 0.3) * w / snow.w, spin: rnd(-5, 5), a: rnd(0, TAU), bob: rnd(0, 6) })).sort((p, q) => q.lag - p.lag);
        const rocks = Array.from({ length: 6 }, () => ({ x: rnd(b.left, b.right), lag: rnd(0.05, 0.6), r: rnd(0.025, 0.045) * w, spin: rnd(-8, 8), k: Array.from({ length: 7 }, () => rnd(0.7, 1.15)) }));
        add({ life: 2.1, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const front = lerp(b.top - w * 0.25, b.bottom + w * 0.75, Math.min(1, k * 1.12) ** 1.5), tail = b.height * 0.75, alpha = fade(k, 0.72);
            // the powder it throws up: thick just behind the front, thinning to nothing above
            const g = ctx.createLinearGradient(0, front - tail * 1.5, 0, front + 20);
            g.addColorStop(0, "rgba(235,246,255,0)"); g.addColorStop(0.65, "rgba(228,241,255,.7)"); g.addColorStop(0.93, "rgba(250,253,255,.92)"); g.addColorStop(1, "rgba(250,253,255,0)");
            ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(b.left - 14, front - tail * 1.5, w + 28, tail * 1.5 + 20);
            for (const l of lumps) {
                const x = l.x + Math.sin(t * 3 + l.bob) * 10, y = front - l.lag * tail + Math.sin(t * 11 + l.bob) * 7;
                ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(l.a + t * l.spin); ChaosArt.put(ctx, clods[(l.bob * 7 | 0) % 3], 0, 0, l.size * (1 - l.lag * 0.35)); ctx.restore();
            }
            for (const r of rocks) {
                ctx.save(); ctx.globalAlpha = alpha; ctx.translate(r.x + Math.sin(t * 4 + r.lag * 9) * 14, front - r.lag * tail - Math.abs(Math.sin(t * 6 + r.lag * 20)) * 26); ctx.rotate(t * r.spin);
                ctx.beginPath(); r.k.forEach((j, i) => { const q = (i / r.k.length) * TAU, x = Math.cos(q) * r.r * j, y = Math.sin(q) * r.r * j; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
                ctx.fillStyle = "#6f7d94"; ctx.fill(); ctx.strokeStyle = "rgba(28,30,48,.8)"; ctx.lineWidth = 2; ctx.stroke();
                ctx.beginPath(); ctx.arc(-r.r * 0.2, -r.r * 0.3, r.r * 0.55, Math.PI * 0.9, Math.PI * 1.9); ctx.strokeStyle = "#f2f8ff"; ctx.lineWidth = r.r * 0.35; ctx.stroke();
                ctx.restore();
            }
        } });
        burst(Array.from({ length: K.lite() ? 20 : 44 }, () => ({ x: rnd(b.left, b.right), y: b.top - rnd(20, 160), vx: rnd(-90, 90), vy: rnd(220, 460), g: 700, life: 1.6, size: rnd(3, 8), color: "#f4faff", shape: Math.random() < 0.4 ? "flake" : "dot", vr: rnd(-4, 4), delay: rnd(0, 0.7) })));
        setTimeout(() => cloud({ x: b.left + w / 2, y: b.bottom }, ({ colors: ["rgba(245,251,255,.7)", "rgba(205,225,248,.6)"], n: 26, r: w * 0.55, life: 1.1, rise: 40 } as any)), K.still() ? 0 : 800);
        for (let i = 0; i < 5; i++) setTimeout(() => FX.shake(5, 150), K.still() ? 0 : i * 200);
        tone({ f: 60, f2: 40, d: 1.2, v: 0.3 });
        await wait(1500);
    });
    // Numb Fingers: frost creeps over the edges of the screen, an icy breath clouds it, snow falls slow as treacle
    D("m-slowmo", async c => {
        add({ life: 2.4, draw(ctx: CanvasRenderingContext2D, k: number) {
            const g2 = ease(Math.min(1, k * 2)), a = fade(k, 0.75), W = innerWidth, H = innerHeight;
            const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.6 - g2 * 0.15), W / 2, H / 2, Math.max(W, H) * 0.75); gr.addColorStop(0, "rgba(200,235,255,0)"); gr.addColorStop(1, `rgba(200,235,255,${0.75 * a})`);
            ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        } });
        const b = board();
        burst(Array.from({ length: 40 }, () => ({ x: rnd(b.left, b.right), y: b.top - rnd(0, 100), vx: rnd(-10, 10), vy: rnd(20, 50), life: 2.4, size: rnd(4, 7), color: "#fff", shape: "flake", vr: rnd(-1, 1), wob: [1, 20], ph: rnd(0, 6) })));
        cloud(boardMid(), ({ colors: ["rgba(240,250,255,.6)"], n: 16, r: 90, life: 1.6, rise: 30 } as any));
        await wait(1800);
    });
    // Ice Crack: the Yeti stamps: cracks race out from the impact across your board and ice chips fly
    D("m-shatter", async c => {
        const b = board(), o = { x: rnd(b.left + b.width * 0.3, b.right - b.width * 0.3), y: rnd(b.top + b.height * 0.3, b.bottom - b.height * 0.3) };
        const cracks = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + rnd(-0.2, 0.2); return jag(o, { x: o.x + Math.cos(a) * b.width, y: o.y + Math.sin(a) * b.height }, 0.3, 5); });
        FX.shake(12, 350);
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) {
            const g2 = ease(Math.min(1, k * 4));
            ctx.save(); ctx.beginPath(); ctx.rect(b.left, b.top, b.width, b.height); ctx.clip(); ctx.globalAlpha = fade(k, 0.7);
            for (const l of cracks) { const n = Math.max(2, Math.floor(l.length * g2)); stroke(ctx, l.slice(0, n), 2.5, "#ffffff", "#8fd8ff"); }
            ctx.restore();
        } });
        spray(o, 30, { color: ["#cfeeff", "#ffffff", "#9fd8ff"], shape: "crumb", speed: [150, 420], size: [3, 7], g: 800, life: [0.5, 1], spin: 10 });
        ring(o, { color: "#cfeeff", r: 120, width: 6 });
        tone({ f: 3000, f2: 600, d: 0.25, v: 0.07, type: "square" });
        await wait(1000);
    });

    // =========================================================================================
    // Rainy City: Thunderhead (Lightning is the reference effect in spells.js: it stays)
    // =========================================================================================
    // Downpour: a black cloud opens over your board: sheets of rain, splashes on every square, and the letters start to run
    D("m-downpour", async c => {
        const b = board();
        add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number, t) {
            ctx.globalAlpha = fade(k, 0.8);
            for (const [dx, dy, r] of [[0, 0, 50], [-60, 10, 38], [60, 8, 40], [-110, 18, 26], [110, 16, 28]]) { ctx.fillStyle = "#4a5568"; ctx.beginPath(); ctx.arc((b.left + b.right) / 2 + dx, b.top - 40 + dy, r, 0, TAU); ctx.fill(); }
        } });
        burst(Array.from({ length: K.lite() ? 60 : 130 }, () => ({ x: rnd(b.left - 40, b.right + 40), y: b.top - rnd(0, 60), vx: -80, vy: rnd(800, 1100), life: rnd(0.3, 0.6), size: rnd(3, 6), color: "rgba(160,200,255,.8)", shape: "streak", delay: rnd(0, 1.6) })));
        for (let i = 0; i < 14; i++) setTimeout(() => { const p = { x: rnd(b.left, b.right), y: rnd(b.top, b.bottom) }; ring(p, { color: "rgba(160,200,255,.9)", r: 24, width: 2, life: 0.6 }); spray(p, 4, { color: "#c9e0ff", shape: "drop", speed: [60, 140], angle: -Math.PI / 2, spread: 0.8, size: [1.5, 3], g: 700, life: [0.3, 0.5] }); }, K.still() ? 0 : 300 + i * 110);
        await wait(1800);
    });
    // Flash Flood: muddy water surges up from below your board, junk swirling in it (then keeps rising, see campaign.js applyMe)
    D("m-halffog", async c => {
        const b = board();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const top = b.bottom - b.height * 0.25 * ease(Math.min(1, k * 2));
            ctx.save(); ctx.beginPath(); ctx.rect(b.left - 10, b.top, b.width + 20, b.height + 20); ctx.clip(); ctx.globalAlpha = fade(k, 0.8) * 0.85;
            const g = ctx.createLinearGradient(0, top, 0, b.bottom); g.addColorStop(0, "rgba(110,150,170,.85)"); g.addColorStop(1, "rgba(60,80,90,.95)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b.left - 10, b.bottom + 20); for (let x = b.left - 10; x <= b.right + 10; x += 8) ctx.lineTo(x, top + Math.sin(x / 16 + t * 6) * 6); ctx.lineTo(b.right + 10, b.bottom + 20); ctx.fill();
            ctx.fillStyle = "#8a6a4a"; for (let i = 0; i < 5; i++) { const x = b.left + ((i * 71 + t * 60) % b.width); ctx.save(); ctx.translate(x, top + 6 + Math.sin(t * 3 + i) * 4); ctx.rotate(t + i); ctx.fillRect(-8, -2, 16, 4); ctx.restore(); }
            ctx.restore();
        } });
        spray({ x: (b.left + b.right) / 2, y: b.bottom }, 24, { color: ["#9fc4d8", "#ffffff"], shape: "drop", speed: [200, 400], angle: -Math.PI / 2, spread: 1, size: [2, 5], g: 900, life: [0.5, 0.9] });
        await wait(1500);
    });
    // Thunder Roll: thunder rolls across the sky above your board in shockwaves; the board rumbles and a letter shakes loose
    D("m-quake", async c => {
        const b = board();
        for (let i = 0; i < 3; i++) setTimeout(() => {
            add({ life: 0.7, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#9fb4d8"; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); for (let y = b.top - 30; y <= b.bottom + 30; y += 10) ctx.lineTo((b.left + b.right) / 2 + s * k * b.width * 0.7 + Math.sin(y / 9) * 6, y); ctx.stroke(); } } });
            FX.shake(9, 300);
            tone({ f: 70, f2: 40, d: 0.5, v: 0.25 });
        }, K.still() ? 0 : i * 350);
        flash("#cfd8e8", 180, 0.25);
        spray({ x: (b.left + b.right) / 2, y: b.bottom }, 20, { color: ["#a8a0a0", "#c8c0b8"], shape: "glow", speed: [40, 160], angle: -Math.PI / 2, spread: 1.2, size: [6, 12], g: -20, life: [0.8, 1.2] });
        await wait(1200);
    });
    // Umbrella: (on the boss) a big umbrella snaps open over the cloud; rain bounces off it in sprays
    D("m-ward", async c => {
        const p = from(c), r = rect(portrait() || c.area), top = r.top + 10;
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) {
            const open = ease(Math.min(1, k * 3)), w = r.width * 0.42 * open;
            ctx.globalAlpha = fade(k, 0.8);
            ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, top); ctx.lineTo(p.x, top + 90); ctx.arc(p.x + 8, top + 90, 8, Math.PI, 0, true); ctx.stroke();
            for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#ff5c6c" : "#ffffff"; ctx.beginPath(); ctx.moveTo(p.x, top - 26); ctx.lineTo(p.x - w + i * w / 3, top); ctx.quadraticCurveTo(p.x - w + (i + 0.5) * w / 3, top - 10, p.x - w + (i + 1) * w / 3, top); ctx.closePath(); ctx.fill(); }
        } });
        burst(Array.from({ length: 40 }, () => ({ x: p.x + rnd(-r.width * 0.4, r.width * 0.4), y: top - rnd(100, 260), vx: 0, vy: rnd(500, 700), life: 0.4, size: rnd(2, 4), color: "rgba(160,200,255,.8)", shape: "streak", delay: rnd(0.3, 1.3) })));
        for (let i = 0; i < 5; i++) setTimeout(() => spray({ x: p.x + rnd(-r.width * 0.35, r.width * 0.35), y: top - 6 }, 5, { color: "#c9e0ff", shape: "drop", speed: [80, 200], angle: -Math.PI / 2, spread: 1.2, size: [1.5, 3], g: 700, life: [0.3, 0.6] }), K.still() ? 0 : 500 + i * 200);
        await wait(1500);
    });

    // =========================================================================================
    // Sky Kingdom: Sir Squall
    // =========================================================================================
    // Gale: a howling gale tears across your board, leaves and paper scraps tumbling end over end
    D("m-gale", async c => {
        const b = board();
        for (let i = 0; i < 9; i++) { const y = b.top + b.height * (i + 0.5) / 9; setTimeout(() => add({ life: 0.8, draw(ctx: CanvasRenderingContext2D, k) { const x = lerp(b.left - 120, b.right + 160, k), len = 140; const g = ctx.createLinearGradient(x - len, 0, x, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.85)"); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - len, y); ctx.bezierCurveTo(x - len / 2, y - 20, x - 20, y + 20, x, y); ctx.stroke(); } }), K.still() ? 0 : i * 60); }
        burst(Array.from({ length: 30 }, () => ({ x: b.left - rnd(0, 200), y: rnd(b.top, b.bottom), vx: rnd(600, 900), vy: rnd(-100, 100), life: 1.2, size: rnd(5, 9), color: pick(["#7be36b", "#e8792b", "#fffdf6"]), shape: Math.random() < 0.7 ? "leaf" : "square", vr: rnd(-12, 12), wob: [6, 300], ph: rnd(0, 6) })));
        await wait(1100);
    });
    // Twister: a little tornado dances across your board, sucking up dust; arrows spin around inside it
    D("m-twister", async c => {
        const b = board(), parts = Array.from({ length: 50 }, () => ({ k: Math.random(), a: rnd(0, TAU) }));
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const x = lerp(b.left + 20, b.right - 20, (Math.sin(k * Math.PI * 2 - Math.PI / 2) + 1) / 2), base = b.bottom, h = b.height * 1.1;
            ctx.globalAlpha = Math.sin(k * Math.PI);
            for (const p of parts) { p.a += (0.25 + (1 - p.k) * 0.2) * U.beat(); const y = base - p.k * h, r = 10 + p.k * p.k * 70; ctx.fillStyle = Math.sin(p.a) > 0 ? "rgba(220,230,245,.9)" : "rgba(160,175,200,.7)"; ctx.beginPath(); ctx.arc(x + Math.cos(p.a) * r, y, 4 + p.k * 4, 0, TAU); ctx.fill(); }
            ctx.drawImage(Glyph.sprite(Math.floor(t * 4) % 2 ? "arrowUD" : "arrowLR", 48), x - 12, base - h * 0.5 - 12, 24, 24);
        } });
        await wait(1500);
    });
    // Loop the Loop: a paper plane zooms round your board in a huge loop, leaving a smoke ring, and the board flips
    D("m-upside", async c => {
        const o = boardMid(), R0 = Math.max(board().width, board().height) * 0.62, path = [];
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) {
            const a = -Math.PI / 2 + ease(Math.min(1, k * 1.2)) * TAU * 1.05, x = o.x + Math.cos(a) * R0, y = o.y + Math.sin(a) * R0 * 0.85;
            path.push([x, y]);
            ctx.globalAlpha = fade(k, 0.8); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 6; ctx.setLineDash([4, 10]); ctx.beginPath(); path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); ctx.setLineDash([]);
            if (k < 0.85) { ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = "#fff"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-16, -12); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-16, 10); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
        } });
        await wait(1500);
    });
    // Cloud Cover: fat clouds roll in over your board one after another and settle there
    D("m-flicker", async c => {
        const b = board();
        for (let i = 0; i < 5; i++) {
            const y = b.top + b.height * (0.15 + i * 0.18), dir = i % 2 ? -1 : 1, s = rnd(30, 46), tx = rnd(b.left + 30, b.right - 30);
            add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number) {
                const x = lerp(dir > 0 ? b.left - 160 : b.right + 160, tx, ease(Math.min(1, k * 2))); ctx.globalAlpha = fade(k, 0.75) * 0.95;
                for (const [dx, dy, r] of [[0, 0, 1], [-s, s * 0.3, 0.75], [s, s * 0.3, 0.8], [s * 1.8, s * 0.45, 0.5], [-s * 1.8, s * 0.45, 0.5]]) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x + dx, y + dy, s * r, 0, TAU); ctx.fill(); }
                ctx.fillStyle = "rgba(170,190,215,.4)"; ctx.beginPath(); ctx.ellipse(x, y + s * 0.6, s * 2.2, s * 0.3, 0, 0, TAU); ctx.fill();
            } });
        }
        await wait(1500);
    });
    // Jet Stream: (on the boss) a roaring jet stream wraps around the knight in speed lines and contrails
    D("m-haste", async c => {
        const p = from(c), r = rect(portrait() || c.area);
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI); ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 6; i++) { const a = t * 8 + i * TAU / 6; ctx.strokeStyle = "rgba(200,230,255,.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, r.width * 0.45, r.height * 0.2, i * 0.3, a, a + 1.4); ctx.stroke(); }
        } });
        burst(Array.from({ length: 30 }, () => ({ x: r.left - rnd(0, 100), y: rnd(r.top, r.bottom), vx: rnd(900, 1400), vy: 0, life: 0.6, size: rnd(5, 10), color: "rgba(255,255,255,.8)", shape: "streak", add: true, delay: rnd(0, 0.8) })));
        await wait(1300);
    });

    // =========================================================================================
    // Desert Caravan: The Sphinx
    // =========================================================================================
    // Riddle: glowing hieroglyphs pour out of the Sphinx's eyes and swirl into your clues, turning them backwards
    D("m-riddle", async c => {
        const f = from(c), a = rect(clues()), glyphs = ["𓂀", "𓆣", "𓋹", "𓃭", "𓅓", "𓁹", "𓊽", "𓏏", "𓆓"];
        burst(Array.from({ length: K.lite() ? 18 : 36 }, () => { const tx = rnd(a.left, a.right), ty = rnd(a.top, a.bottom), t = rnd(0.7, 1.1); return { x: f.x, y: f.y, vx: (tx - f.x) / t, vy: (ty - f.y) / t, life: t + 0.4, size: rnd(18, 28), color: "#ffe8a8", glow: "#ffcf6b", shape: "text", text: pick(glyphs), font: "serif", vr: rnd(-2, 2), delay: rnd(0, 0.5) }; }));
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = Math.sin(k * Math.PI) * 0.3; ctx.fillStyle = "#ffcf6b"; ctx.fillRect(a.left, a.top, a.width, a.height); } });
        await wait(1500);
    });
    // Sand Blast: jets of sand fire in from both sides and sandblast your board, grains ricocheting off the squares
    D("m-sandblast", async c => {
        const b = board();
        for (const side of [-1, 1]) burst(Array.from({ length: K.lite() ? 50 : 100 }, () => ({ x: side < 0 ? b.left - 100 : b.right + 100, y: rnd(b.top, b.bottom), vx: -side * rnd(700, 1100), vy: rnd(-80, 80), life: 0.6, size: rnd(1.5, 3), color: pick(["#d9a35c", "#c48a45", "#ecc68e"]), shape: "dot", delay: rnd(0, 1) })));
        for (let i = 0; i < 10; i++) setTimeout(() => spray({ x: rnd(b.left, b.right), y: rnd(b.top, b.bottom) }, 6, { color: ["#ecc68e", "#d9a35c"], shape: "dot", speed: [100, 260], size: [1.5, 2.5], g: 400, life: [0.2, 0.5] }), K.still() ? 0 : i * 100);
        await wait(1200);
    });
    // Mirage: heat haze shimmers over your clue bar, and a ghostly oasis floats up out of it (it's lying to you)
    D("m-mirageclue", async c => {
        const bar = rect($("#clue-bar") || clues()), cx = (bar.left + bar.right) / 2;
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI);
            ctx.strokeStyle = "rgba(255,210,140,.6)"; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let x = bar.left; x <= bar.right; x += 8) ctx.lineTo(x, bar.top + 6 + i * bar.height / 4 + Math.sin(x / 10 + t * 12 + i) * 3); ctx.stroke(); }
            const y = bar.top - 30 - k * 30; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.6;
            ctx.fillStyle = "#4fd2ff"; ctx.beginPath(); ctx.ellipse(cx, y + 10, 60, 10, 0, 0, TAU); ctx.fill();
            ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx + 30, y + 6); ctx.quadraticCurveTo(cx + 36, y - 20, cx + 30, y - 44); ctx.stroke();
            ctx.fillStyle = "#3f8f3a"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(cx + 30 + Math.cos(i * 1.26) * 16, y - 44 + Math.sin(i * 1.26) * 6, 16, 4, i * 1.26, 0, TAU); ctx.fill(); }
        } });
        await wait(1500);
    });
    // Dune Shift: a little dune of sand slides along one of your words and shoves its letters over by one
    D("m-shift", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c);
        if (ps.length > 1) {
            const a = ps[0], b2 = ps[ps.length - 1];
            add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) { const x = lerp(a.x - 30, b2.x + 30, ease(k)), y = lerp(a.y, b2.y, ease(k)); ctx.globalAlpha = fade(k); ctx.fillStyle = "#d9a35c"; ctx.beginPath(); ctx.ellipse(x, y + 16, 34, 14, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = "#ecc68e"; ctx.beginPath(); ctx.ellipse(x - 6, y + 14, 20, 6, 0, Math.PI, TAU); ctx.fill(); if (Math.random() < 0.6) spray({ x, y: y + 10 }, 3, { color: ["#ecc68e", "#d9a35c"], shape: "dot", speed: [40, 120], size: [1.5, 2.5], g: 300, life: [0.3, 0.5] }); } });
        }
        await wait(300);
        await Promise.all(ghosts.map(({ ghost, r }, i: number) => new Promise<void>(res => { const nx = ps[i + 1] ? ps[i + 1].x - (r.left + r.width / 2) : r.width, ny = ps[i + 1] ? ps[i + 1].y - (r.top + r.height / 2) : 0; const anim = ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${nx}px, ${ny}px)`, opacity: 0.2 }], { duration: 800, easing: "ease-in-out", fill: "forwards" }); anim.onfinish = () => { ghost.remove(); res(); }; })));
    });
    // Scorpion Sting: a scorpion's tail whips down out of the sky and stabs your board; green poison splashes and drips
    D("m-curse", async c => {
        const p = { x: boardMid().x + rnd(-60, 60), y: boardMid().y + rnd(-40, 40) };
        add({ life: 1, draw(ctx: CanvasRenderingContext2D, k: number) {
            const strike = k < 0.4 ? ease(k / 0.4) : 1 - (k - 0.4) * 0.6, n = 9;
            ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath();
            for (let i = 0; i <= n; i++) { const q = i / n, x = p.x + Math.sin(q * 3) * 60 * (1 - strike) + 80 * (1 - q), y = lerp(-40, p.y - 20, strike) - (1 - q) * 160 * (1 - strike * 0.6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
            ctx.stroke(); ctx.fillStyle = "#2b1a0a"; ctx.beginPath(); ctx.moveTo(p.x - 6, lerp(-40, p.y - 22, strike)); ctx.lineTo(p.x, lerp(-20, p.y, strike)); ctx.lineTo(p.x + 6, lerp(-40, p.y - 22, strike)); ctx.fill();
        } });
        await wait(420);
        FX.shake(8, 250);
        splat(p, { color: "rgba(120,220,60,.85)", r: 30, drips: 4, life: 2 });
        spray(p, 24, { color: ["#9be36b", "#5fbf2a", "#d6ff8a"], shape: "drop", speed: [120, 320], size: [2.5, 5], g: 700, life: [0.5, 0.9] });
        spray(p, 8, { color: "rgba(150,255,100,.6)", shape: "glow", speed: [10, 40], angle: -Math.PI / 2, spread: 0.6, size: [8, 14], g: -40, life: [1, 1.6] });
        tone({ f: 1200, f2: 300, d: 0.15, v: 0.1, type: "sawtooth" });
        await wait(700);
    });

    // =========================================================================================
    // Big Top Carnival: The Ringmaster
    // =========================================================================================
    // Funhouse Mirror: a gilded funhouse mirror swings down in front of your board, rippling everything in it
    D("m-mirror", async c => {
        const b = board();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const drop = ease(Math.min(1, k * 2.5)), y = lerp(b.top - b.height, b.top, drop), sw = Math.sin(t * 5) * 0.06 * (1 - k);
            ctx.globalAlpha = fade(k, 0.8); ctx.save(); ctx.translate((b.left + b.right) / 2, y); ctx.rotate(sw);
            ctx.fillStyle = "rgba(200,230,255,.35)"; ctx.strokeStyle = "#d4a93a"; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, b.height / 2, b.width * 0.55, b.height * 0.55, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = -b.width * 0.45; x <= b.width * 0.45; x += 8) ctx.lineTo(x, b.height * (0.15 + i * 0.18) + Math.sin(x / 14 + t * 8 + i) * 8); ctx.stroke(); }
            ctx.restore();
        } });
        for (let i = 0; i < 4; i++) setTimeout(() => spray({ x: rnd(b.left, b.right), y: b.top + rnd(0, b.height) }, 6, { color: ["#fff", "#ffe066"], shape: "star", speed: [20, 80], size: [2, 4], g: 0, life: [0.5, 0.8], add: true }), K.still() ? 0 : 600 + i * 150);
        await wait(1500);
    });
    // Confetti Cannon: two cannons on either side of your board fire BOOM, and confetti rains down and piles up
    D("m-confetti", async c => {
        const b = board();
        for (const side of [-1, 1]) {
            const x = side < 0 ? b.left - 30 : b.right + 30, y = b.bottom;
            add({ life: 0.9, draw(ctx: CanvasRenderingContext2D, k) { ctx.save(); ctx.translate(x, y); ctx.rotate(side < 0 ? -0.8 : 0.8 + Math.PI); ctx.fillStyle = "#2b2233"; ctx.fillRect(-8, -14, 54, 28); ctx.fillStyle = "#e2483c"; ctx.fillRect(40, -16, 10, 32); ctx.restore(); } });
            setTimeout(() => { FX.shake(6, 200); burst(Array.from({ length: K.lite() ? 40 : 80 }, () => { const a = (side < 0 ? -1.1 : -2.04) + rnd(-0.35, 0.35), v = rnd(500, 900); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 600, drag: 1.2, life: rnd(1.6, 2.4), size: rnd(5, 9), color: pick(["#e2483c", "#ffd23f", "#4fa3e8", "#ffffff", "#7dff6b", "#c08bff"]), shape: "square", vr: rnd(-12, 12), wob: [5, 120], ph: rnd(0, 6) }; })); tone({ f: 140, f2: 50, d: 0.25, v: 0.3 }); }, K.still() ? 0 : 250);
        }
        await wait(1600);
    });
    // Shell Game: three cups slide around over your clue list faster and faster, and the clues come out shuffled
    D("m-clueswap", async c => {
        const a = rect(clues()), cx = (a.left + a.right) / 2, cy = a.top + 60;
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = fade(k, 0.85);
            for (let i = 0; i < 3; i++) { const ph = t * (3 + k * 10) + i * TAU / 3, x = cx + Math.cos(ph) * a.width * 0.3, y = cy + Math.sin(ph) * 14;
                ctx.fillStyle = "#e2483c"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.lineTo(x - 18, y - 20); ctx.lineTo(x + 18, y - 20); ctx.lineTo(x + 26, y + 30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffd23f"; ctx.fillRect(x - 22, y + 14, 44, 6); }
        } });
        await wait(1500);
        spray({ x: cx, y: cy }, 20, { color: ["#ffd23f", "#fff"], shape: "star", speed: [80, 220], size: [2, 4], g: 200, life: [0.4, 0.8], add: true });
    });
    // Cannonball: a cannon by the Ringmaster BOOMS and lobs a sizzling bomb onto one of your squares
    D("m-bomb", async c => {
        await settle();
        const target = els("#board .cell.bombed")[0] || boardMid(), f = from(c);
        flash("#fff3d6", 120, 0.25);
        cloud(f, ({ colors: ["rgba(200,190,180,.7)", "rgba(150,140,130,.6)"], n: 14, r: 80, life: 1 } as any));
        tone({ f: 120, f2: 40, d: 0.3, v: 0.35 });
        await lob(f, target, { life: 0.8, height: 260, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k) => { ctx.fillStyle = "#2b2233"; ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.arc(x - 4, y - 4, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y - 10); ctx.quadraticCurveTo(x + 14, y - 20, x + 10, y - 24); ctx.stroke(); if (U.chance(1)) spray({ x: x + 10, y: y - 24 }, 1, { color: ["#ffcf3f", "#ff7a1f"], shape: "ember", speed: [20, 80], size: [1, 2], g: 0, life: [0.2, 0.4] }); } });
        FX.shake(6, 200);
        ring(target, { color: "#ff9f1c", r: 50, width: 6 });
        spray(target, 12, { color: ["#ffcf3f", "#ff7a1f"], shape: "ember", speed: [60, 180], size: [1, 2.5], g: 100, life: [0.4, 0.8] });
    });
    // Ringmaster's Call: a spotlight swings round and slams onto the word you're stuck on; a top hat drops on it
    D("m-taunt", async c => {
        await settle();
        const cells = els("#board .cell.in-word"), p = cells.length ? { x: cells.reduce((s, q) => s + q.x, 0) / cells.length, y: cells.reduce((s, q) => s + q.y, 0) / cells.length } : boardMid();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const sweep = ease(Math.min(1, k * 2)), sx = innerWidth * 0.1, tx = lerp(innerWidth * 0.9, p.x, sweep), ty = lerp(innerHeight * 0.2, p.y, sweep);
            ctx.globalAlpha = fade(k, 0.8); ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = "rgba(255,240,180,.35)"; ctx.beginPath(); ctx.moveTo(sx, -20); ctx.lineTo(tx - 80, ty + 40); ctx.lineTo(tx + 80, ty + 40); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.ellipse(tx, ty, 90, 40, 0, 0, TAU); ctx.fill();
        } });
        await wait(900);
        await lob({ x: p.x, y: p.y - 300 }, { x: p.x, y: p.y - 30 }, { life: 0.4, height: 0, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number) => { ctx.fillStyle = "#2b2233"; ctx.fillRect(x - 18, y - 30, 36, 30); ctx.fillRect(x - 28, y - 2, 56, 6); ctx.fillStyle = "#e2483c"; ctx.fillRect(x - 18, y - 10, 36, 6); } });
        spray({ x: p.x, y: p.y - 30 }, 16, { color: ["#ffd23f", "#fff"], shape: "star", speed: [80, 200], size: [2, 4], g: 200, life: [0.4, 0.8], add: true });
        tone({ f: 600, f2: 900, d: 0.12, v: 0.08, type: "triangle" });
        await wait(400);
    });

    // =========================================================================================
    // Neon Arcade: Glitch
    // =========================================================================================
    // Glitch: your letters corrupt: RGB-split blocks tear across them and they break into pixels
    D("m-glitch", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c).length ? pts(c) : [boardMid()];
        add({ life: 0.9, draw(ctx: CanvasRenderingContext2D, k) {
            for (const p of ps) for (let i = 0; i < 4; i++) { ctx.globalAlpha = rnd(0.3, 0.9); ctx.fillStyle = pick(["#ff2bd6", "#00f0ff", "#ffffff", "#7bff5c"]); ctx.fillRect(p.x - 28 + rnd(-10, 10), p.y - 20 + rnd(0, 40), rnd(20, 60), rnd(3, 10)); }
        } });
        myBoard().animate([{ filter: "none" }, { filter: "hue-rotate(90deg) contrast(1.6)", transform: "translateX(-5px)" }, { filter: "none", transform: "translateX(4px)" }, { filter: "none" }], { duration: 400 });
        ps.forEach(p => spray(p, 14, { color: ["#ff2bd6", "#00f0ff", "#7bff5c"], shape: "square", speed: [100, 300], size: [3, 6], g: 300, life: [0.4, 0.8] }));
        tone({ f: 80, f2: 2000, d: 0.12, v: 0.06, type: "square" });
        await leave(ghosts, "pixel", { stagger: 40 });
    });
    // Lag Spike: a spinning loading wheel takes over the screen, the board stutters, your last letters rewind away
    D("m-lag", async c => {
        const o = boardMid(), ghosts = letterGhosts(c.cells);
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI);
            for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.floor(t * 12) / 10 * TAU; ctx.fillStyle = `rgba(43,240,255,${0.15 + (i / 10) * 0.85})`; ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * 40, o.y + Math.sin(a) * 40, 7, 0, TAU); ctx.fill(); }
            ctx.font = "800 16px monospace"; ctx.fillStyle = "#2bf0ff"; ctx.textAlign = "center"; ctx.fillText(`PING ${900 + Math.floor(t * 500)}ms`, o.x, o.y + 72);
        } });
        for (let i = 0; i < 4; i++) setTimeout(() => myBoard().animate([{ transform: "translateX(0)" }, { transform: `translateX(${rnd(-8, 8)}px)` }, { transform: "translateX(0)" }], { duration: 120, easing: "steps(2)" }), K.still() ? 0 : i * 180);
        await wait(500);
        await leave(ghosts, "suck", { to: o, stagger: 80 });
    });
    // Combo Breaker: a big red X slams through your combo, and its chain shatters into links
    D("m-comboban", async c => {
        const chip = $('.ms-chip[data-k="combo"]') || $(".hud-row"), p = mid(chip);
        add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k: number) { const s = k < 0.2 ? 2 - k * 5 : 1; ctx.globalAlpha = fade(k, 0.7); ctx.strokeStyle = "#ff2d55"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.shadowColor = "#ff2d55"; ctx.shadowBlur = 20; ctx.beginPath(); ctx.moveTo(p.x - 40 * s, p.y - 40 * s); ctx.lineTo(p.x + 40 * s, p.y + 40 * s); ctx.moveTo(p.x + 40 * s, p.y - 40 * s); ctx.lineTo(p.x - 40 * s, p.y + 40 * s); ctx.stroke(); } });
        FX.shake(8, 250);
        burst(Array.from({ length: 12 }, () => { const a = rnd(0, TAU), v = rnd(150, 350); return { x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 100, g: 700, life: 1, size: 7, color: "#c0c8d0", shape: "ring", vr: rnd(-8, 8) }; }));
        tone({ f: 400, f2: 80, d: 0.25, v: 0.15, type: "square" });
        await wait(900);
    });
    // Echo Bug: a pixel bug scuttles across your board and every letter it touches rings with ghostly echoes
    D("m-echo", async c => {
        const b = board(), path = [];
        for (let i = 0; i <= 20; i++) path.push({ x: lerp(b.left, b.right, i / 20), y: b.top + b.height * (0.5 + Math.sin(i * 0.9) * 0.35) });
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number, t) {
            const i = Math.min(path.length - 1, Math.floor(k * path.length * 1.1)), p = path[i];
            ctx.globalAlpha = fade(k, 0.85);
            ctx.fillStyle = "#7bff5c"; for (const [dx, dy] of [[0, 0], [-4, -4], [4, -4], [-6, 2], [6, 2], [-4, 6], [4, 6]]) ctx.fillRect(p.x + dx - 2, p.y + dy - 2, 4, 4);
            if (i % 2 === 0) for (let j = 1; j <= 3; j++) { ctx.globalAlpha = (0.5 / j) * fade(k, 0.85); ctx.strokeStyle = "#7bff5c"; ctx.lineWidth = 2; ctx.strokeRect(p.x - 10 - j * 6, p.y - 10 - j * 6, 20 + j * 12, 20 + j * 12); }
        } });
        await wait(1500);
    });
    // Corrupted Font: your letters dissolve into a flicker of random symbols, matrix-like, then come back wrong-looking
    D("m-mask", async c => {
        await settle();
        const cells = els("#board .cell.masked").slice(0, 30), list = cells.length ? cells : els("#board .cell").slice(0, 20);
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI); ctx.font = "800 18px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            for (const p of list) { ctx.fillStyle = pick(["#ff2bd6", "#00f0ff", "#7bff5c"]); ctx.fillText(pick("#$%&@!?*¤§Ø¥Ξ".split("")), p.x + rnd(-3, 3), p.y + rnd(-3, 3)); }
        } });
        await wait(1300);
    });

    // =========================================================================================
    // Haunted Library: The Phantom Librarian
    // =========================================================================================
    // Haunted Word: little ghost wisps fly out of the Librarian and sink into the word it takes
    D("m-haunting", async c => {
        const f = from(c), targets = pts(c).slice(0, 12);
        await Promise.all((targets.length ? targets : [boardMid()]).map((p, i: number) => new Promise<void>(async res => {
            await wait(i * 60);
            await lob(f, p, { life: 0.7, height: 120, trail: "rgba(191,243,228,.6)", drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number) => { ctx.fillStyle = "rgba(239,255,250,.9)"; ctx.shadowColor = "#bff3e4"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.lineTo(x + 8, y + 10); ctx.lineTo(x, y + 6); ctx.lineTo(x - 8, y + 10); ctx.fill(); } });
            spray(p, 6, { color: "#bff3e4", shape: "glow", speed: [10, 50], size: [5, 9], g: -30, life: [0.5, 0.9], add: true });
            res();
        })));
    });
    // Banshee: a pale shape rushes out of the Librarian over your board, wailing; rings of sound roll off it
    D("m-banshee", async c => {
        await settle();
        const f = from(c), b = board();
        add({ life: 1.6, draw(ctx, k) { for (let i = 0; i < 3; i++) { const t = (k * 1.4 - i * 0.22); if (t < 0 || t > 1) continue; ctx.globalAlpha = (1 - t) * 0.7; ctx.strokeStyle = "#e6d9ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 30 + t * Math.max(b.width, b.height), 0, TAU); ctx.stroke(); } } });
        burst(Array.from({ length: K.lite() ? 16 : 32 }, () => { const t = rnd(0.7, 1.1); return { x: f.x, y: f.y, vx: (b.left + rnd(0, b.width) - f.x) / t, vy: (b.top + rnd(0, b.height) - f.y) / t, drag: 0.3, life: t + 0.4, size: rnd(8, 16), color: pick(["#ffffff", "#d9c8ff", "#b9a6f0"]), shape: "glow", add: true }; }));
        tone({ f: 500, f2: 1700, d: 1, v: 0.05, type: "sawtooth" });
        await wait(1200);
    });
    // Graveyard: a bell tolls over your board and grave dust drifts down onto it
    D("m-graveyard", async c => {
        await settle();
        const f = from(c), b = board();
        add({ life: 1.4, draw(ctx, k) { ctx.globalAlpha = Math.sin(k * Math.PI) * 0.35; ctx.fillStyle = "#1d2a1e"; ctx.fillRect(b.left, b.top, b.width, b.height); } });
        burst(Array.from({ length: K.lite() ? 14 : 28 }, () => ({ x: rnd(b.left, b.right), y: b.top - 10, vx: rnd(-20, 20), vy: rnd(40, 120), g: 40, drag: 0.4, life: rnd(1, 1.6), size: rnd(5, 10), color: pick(["#8a8f9c", "#b8bcc8", "#4a8a4a"]), shape: "square", vr: rnd(-3, 3) })));
        tone({ f: 98, f2: 92, d: 1.2, v: 0.08, type: "sine" });
        await wait(1100);
    });
    // Poltergeist: the Librarian flings a flock of books out into the room
    D("m-books", async c => {
        const f = from(c);
        burst(Array.from({ length: K.lite() ? 14 : 28 }, () => { const a = rnd(0, TAU), v = rnd(220, 520); return { x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, drag: 0.5, life: rnd(0.8, 1.4), size: rnd(10, 18), color: pick(["#fff6e0", "#e8dcc0", "#c8433f", "#3f7fc8"]), shape: "square", vr: rnd(-6, 6) }; }));
        tone({ f: 300, f2: 700, d: 0.4, v: 0.05, type: "triangle" });
        await wait(700);
    });
    // Torn Pages: your clue list gets ripped: torn strips of paper peel away and flutter off
    D("m-scraps", async c => {
        const a = rect(clues());
        burst(Array.from({ length: K.lite() ? 12 : 24 }, () => ({ x: rnd(a.left + a.width * 0.4, a.right), y: rnd(a.top, a.bottom), vx: rnd(100, 300), vy: rnd(-200, 0), g: 300, drag: 0.6, life: 1.6, size: rnd(16, 26), color: "#f6ecd2", shape: "square", vr: rnd(-6, 6), wob: [5, 80], ph: rnd(0, 6) })));
        add({ life: 1, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2; ctx.beginPath(); for (let y = a.top; y <= a.bottom; y += 10) ctx.lineTo(a.left + a.width * 0.4 + rnd(-8, 8), y); ctx.stroke(); } });
        tone({ f: 3000, f2: 500, d: 0.3, v: 0.05, type: "sawtooth" });
        await wait(1300);
    });

    // =========================================================================================
    // Robot Factory: Mega Unit X
    // =========================================================================================
    // Static: a wall of TV static floods your board with scan lines rolling and crackling
    D("m-static", async c => {
        const b = board();
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
            for (let i = 0; i < (K.lite() ? 250 : 600); i++) { const v = Math.floor(rnd(80, 255)); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(rnd(b.left, b.right), rnd(b.top, b.bottom), 3, 2); }
            const sy = b.top + ((t * 300) % b.height); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(b.left, sy, b.width, 12);
        } });
        await wait(1500);
    });
    // Autocorrect: the robot "helpfully" squiggles under your letters and flings its suggestions at them
    D("m-autocorrect", async c => {
        await settle();
        const f = from(c), cells = els("#board .cell").sort(() => Math.random() - 0.5).slice(0, 7), b = board();
        cells.forEach((p, i: number) => setTimeout(() => {
            bolt(f, p, { color: "#ff5c6c", width: 1.5, life: 0.3, branches: 0 });
            add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = fade(k, 0.6); ctx.strokeStyle = "#ff3b5c"; ctx.lineWidth = 2.5; ctx.beginPath();
                for (let x = -16; x <= 16; x += 2) ctx.lineTo(p.x + x, p.y + 15 + Math.sin(x * 0.8) * 3);
                ctx.stroke(); } });
        }, K.still() ? 0 : i * 90));
        add({ life: 1.7, draw(ctx: CanvasRenderingContext2D, k: number) {
            const y = b.top - 22 - ease(Math.min(1, k * 3)) * 8; ctx.globalAlpha = fade(k, 0.75);
            ctx.fillStyle = "#fff"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect((b.left + b.right) / 2 - 78, y - 15, 156, 30, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#2b2233"; ctx.font = "800 14px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Did you mean…?", (b.left + b.right) / 2, y + 1);
        } });
        await wait(1500);
    });
    // Laser Grid: two emitters unfold at the board's corners and rake red targeting beams across it
    D("m-lasers", async c => {
        const b = board();
        add({ life: 1.9, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const open = ease(Math.min(1, k * 3)), a = fade(k, 0.8); ctx.globalAlpha = a;
            for (const [ex, ey, dir] of [[b.left - 16, b.top - 16, 1], [b.right + 16, b.top - 16, -1]]) {
                ctx.fillStyle = "#6d7888"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ex, ey, 14 * open, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#ff2b3b"; ctx.beginPath(); ctx.arc(ex, ey, 5 * open, 0, TAU); ctx.fill();
                if (open >= 1) { const tx = lerp(b.left, b.right, (Math.sin(t * 4 * dir) + 1) / 2), ty = lerp(b.top, b.bottom, (Math.cos(t * 3.1 * dir) + 1) / 2);
                    ctx.save(); ctx.globalCompositeOperation = "lighter"; stroke(ctx, [[ex, ey], [tx, ty]], 2, "#ff8a93", "#ff1f33"); ctx.beginPath(); ctx.arc(tx, ty, 6, 0, TAU); ctx.stroke(); ctx.restore(); }
            }
        } });
        tone({ f: 600, f2: 1300, d: 0.5, v: 0.04, type: "triangle" });
        await wait(1500);
    });
    // Captcha: the robot deals a fan of test tiles that slam down over your board
    D("m-captcha", async c => {
        const f = from(c), o = boardMid(), b = board(), s = Math.min(b.width, b.height) / 4;
        await Promise.all(Array.from({ length: 9 }, (_, i) => new Promise<void>(async res => {
            await wait(i * 55);
            const p = { x: o.x + (i % 3 - 1) * s, y: o.y + (Math.floor(i / 3) - 1) * s }, ch = String.fromCharCode(65 + Math.floor(rnd(0, 26)));
            await lob(f, p, { life: 0.4, height: 70, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * 5); ctx.fillStyle = "#eef2f7"; ctx.strokeStyle = "#3f6fd8"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#2b2233"; ctx.font = "900 20px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ch, 0, 1); ctx.restore(); } });
            ring(p, { color: "#3f6fd8", r: 28, width: 3 });
            res();
        })));
        FX.shake(5, 200);
        await wait(250);
    });
    // Power Drain: the charge is sucked out of your board into the robot, and the light goes with it
    D("m-powerdrain", async c => {
        const f = from(c), cells = els("#board .cell").sort(() => Math.random() - 0.5).slice(0, 14);
        flash("#000", 700, 0.45);
        await Promise.all(cells.map((p, i: number) => new Promise<void>(async res => { await wait(i * 55); await shot(p, f, { color: "#8dff6b", size: 5, life: 0.5, trail: 12 }); res(); })));
        implode(f, { color: "#8dff6b", r: 120, life: 0.5 });
        await wait(400);
    });
    // Factory Reset: a great cog winds down over your board, a progress bar fills, and your finished words are scrapped
    D("m-factory", async c => {
        const o = boardMid(), b = board(), ghosts = letterGhosts(c.cells), r = Math.min(b.width, b.height) * 0.28;
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI);
            ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(-t * 2.4); ctx.fillStyle = "rgba(120,140,165,.92)"; ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 3; ctx.beginPath();
            for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, d = Math.floor(i / 2) % 2 ? r : r * 1.22; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
            ctx.closePath(); ctx.moveTo(r * 0.45, 0); ctx.arc(0, 0, r * 0.45, 0, TAU, true); ctx.fill(); ctx.stroke(); ctx.restore();
            ctx.fillStyle = "#12161f"; ctx.fillRect(b.left, o.y + r * 1.4, b.width, 12); ctx.fillStyle = "#7ae0ff"; ctx.fillRect(b.left + 2, o.y + r * 1.4 + 2, (b.width - 4) * Math.min(1, k * 1.8), 8);
        } });
        await wait(1000);
        FX.shake(9, 300); flash("#bfefff", 180, 0.5);
        pts(c).forEach(p => spray(p, 8, { color: ["#9aa7b8", "#7ae0ff"], shape: "crumb", speed: [120, 300], size: [3, 5], g: 700, life: [0.5, 0.9] }));
        await leave(ghosts, "zap", { stagger: 50 });
    });

    // =========================================================================================
    // Volcano Island: Magma Wyrm
    // =========================================================================================
    // Pressure Build: (on the boss) magma pressure builds inside the wyrm: glowing cracks spread, rings close in, it rumbles
    D("m-powerup", async c => {
        const p = from(c), r = rect(portrait() || c.area), cracks = Array.from({ length: 7 }, () => { const a = rnd(0, TAU); return jag(p, { x: p.x + Math.cos(a) * r.width * 0.45, y: p.y + Math.sin(a) * r.height * 0.45 }, 0.3, 4); });
        for (let i = 0; i < 4; i++) setTimeout(() => implode(p, { color: "#ff7a1f", r: r.width * 0.7, life: 0.7, width: 6 }), K.still() ? 0 : i * 250);
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) { const g2 = ease(Math.min(1, k * 1.6)); ctx.globalAlpha = fade(k, 0.85); ctx.globalCompositeOperation = "lighter"; for (const l of cracks) stroke(ctx, l.slice(0, Math.max(2, Math.floor(l.length * g2))), 3, "#ffcf3f", "#ff3d00"); } });
        tone({ f: 50, f2: 120, d: 1.4, v: 0.2, type: "sawtooth" });
        await wait(1400);
        glow(p, { color: "#ff6a00", r: 160 });
    });
    // Wyrm's Gaze: a vast slit-pupilled eye heaves open over your board and looks straight down at it
    const wyrmEye = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, open: number, look: number) => {
        const h = w * 0.46 * open;
        ctx.save(); ctx.translate(x, y);
        ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, -h, w / 2, 0); ctx.quadraticCurveTo(0, h, -w / 2, 0); ctx.closePath();
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, w / 2); g.addColorStop(0, "#fff08a"); g.addColorStop(0.45, "#ff9f1c"); g.addColorStop(1, "#7a1500");
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#2b120a"; ctx.stroke(); ctx.clip();
        ctx.fillStyle = "#120500"; ctx.beginPath(); ctx.ellipse(look, 0, w * 0.045, w * 0.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(look + w * 0.07, -w * 0.06, w * 0.018, 0, TAU); ctx.fill();
        ctx.restore();
    };
    D("m-gaze", async c => {
        const o = boardMid(), b = board();
        add({ life: 2.1, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const open = Math.min(1, ease(Math.min(1, k * 2.4)) * (k > 0.82 ? (1 - k) / 0.18 : 1));
            ctx.globalAlpha = fade(k, 0.85); wyrmEye(ctx, o.x, o.y, b.width * 1.1, Math.max(0.03, open), Math.sin(t * 3.4) * b.width * 0.09);
        } });
        setTimeout(() => FX.shake(5, 400), K.still() ? 0 : 500);
        await wait(1700);
    });
    // Wildfire: the wyrm spits sparks that catch on your letters
    D("m-wildfire", async c => {
        await settle();
        const f = from(c), lit = els("#board .cell.wildfire"), ps = lit.length ? lit : [boardMid()];
        await Promise.all(ps.map((p, i: number) => new Promise<void>(async res => {
            await wait(i * 160);
            await lob(f, p, { life: 0.55, height: 150, trail: "rgba(255,150,40,.8)", drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number) => { ctx.fillStyle = "#fff3a0"; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); } });
            glow(p, { color: "#ff7a1f", r: 70 }); spray(p, 22, { color: ["#ffd23f", "#ff6a00", "#ff3d00"], shape: "ember", speed: [60, 220], angle: -Math.PI / 2, spread: 1.6, size: [2, 4], g: -80, life: [0.5, 1.1] });
            res();
        })));
        await wait(500);
    });
    // Wyrm Eggs: scaly eggs arc out of the wyrm and thud down onto your board
    D("m-eggs", async c => {
        await settle();
        const f = from(c), nest = els("#board .cell.egg"), ps = nest.length ? nest : [boardMid()];
        const egg = (ctx: CanvasRenderingContext2D, x: number, y: number, a: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "#c8452a"; ctx.strokeStyle = "#2b120a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#ffb04a"; ctx.lineWidth = 2; for (const dy of [-7, 1, 9]) { ctx.beginPath(); ctx.arc(-5, dy, 5, 0, Math.PI); ctx.arc(5, dy, 5, 0, Math.PI); ctx.stroke(); } ctx.restore(); };
        await Promise.all(ps.map((p, i: number) => new Promise<void>(async res => {
            await wait(i * 220);
            await lob(f, p, { life: 0.75, height: 240, drawFn: (ctx, x: number, y: number, k: number) => egg(ctx, x, y, k * 7) });
            FX.shake(8, 220); ring(p, { color: "#ff9f1c", r: 48, width: 5 }); spray(p, 14, { color: ["#8a5a3a", "#c9a06a"], shape: "crumb", speed: [80, 220], size: [2, 4], g: 700, life: [0.4, 0.8] });
            res();
        })));
        await wait(300);
    });
    // Devour: a pair of jaws opens round your word, hangs a moment, and crashes shut on it
    D("m-devour", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c), b = board();
        const xs = ps.map(p => p.x), ys = ps.map(p => p.y), o = ps.length ? { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 } : boardMid();
        const w = Math.min(b.width * 1.15, Math.max(170, ps.length ? Math.max(...xs) - Math.min(...xs) + 150 : b.width * 0.7));
        const jaw = (ctx: CanvasRenderingContext2D, y: number, up: number) => {
            ctx.save(); ctx.translate(o.x, y); ctx.scale(1, up);
            ctx.fillStyle = "#b8361c"; ctx.strokeStyle = "#2b120a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(-w * 0.3, -w * 0.3, 0, -w * 0.32); ctx.quadraticCurveTo(w * 0.3, -w * 0.3, w / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fff6e0"; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = -w / 2 + (i + 0.5) * w / 9; ctx.beginPath(); ctx.moveTo(x - w / 22, -2); ctx.lineTo(x, (i % 2 ? 22 : 34)); ctx.lineTo(x + w / 22, -2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
            ctx.restore();
        };
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
            const shut = k < 0.45 ? 0 : Math.min(1, (k - 0.45) / 0.12), gap = lerp(w * 0.38, 4, ease(shut)) + (k < 0.45 ? Math.sin(k * 18) * 4 : 0);
            ctx.globalAlpha = Math.min(1, k * 5) * fade(k, 0.8); jaw(ctx, o.y - gap, 1); jaw(ctx, o.y + gap, -1);
        } });
        await wait(850);
        FX.shake(14, 450); flash("#ff5a1f", 140, 0.35);
        spray(o, 34, { color: ["#fff6e0", "#ff6a00", "#2b120a"], shape: "crumb", speed: [180, 460], size: [3, 6], g: 800, life: [0.5, 1] });
        await leave(ghosts, "burn", { stagger: 25 });
    });

    // =========================================================================================
    // Deep Space: The Void
    // =========================================================================================
    // Gravity Well: space bends: the grid of your board warps into a funnel and dust spirals down into it
    D("m-gravity", async c => {
        const b = board(), o = boardMid();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const pull = Math.sin(k * Math.PI);
            ctx.globalAlpha = pull * 0.8; ctx.strokeStyle = "rgba(170,140,255,.8)"; ctx.lineWidth = 1.5;
            const warp = (x: number, y: number) => { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1, s = 1 - pull * 0.5 * Math.exp(-d / 160); return [o.x + dx * s, o.y + dy * s]; };
            for (let x = b.left - 40; x <= b.right + 40; x += 24) { ctx.beginPath(); for (let y = b.top - 40; y <= b.bottom + 40; y += 8) { const [wx, wy] = warp(x, y); ctx.lineTo(wx, wy); } ctx.stroke(); }
            for (let y = b.top - 40; y <= b.bottom + 40; y += 24) { ctx.beginPath(); for (let x = b.left - 40; x <= b.right + 40; x += 8) { const [wx, wy] = warp(x, y); ctx.lineTo(wx, wy); } ctx.stroke(); }
        } });
        burst(Array.from({ length: 40 }, () => { const a = rnd(0, TAU), r = rnd(150, 300); return { x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 0.8 - Math.sin(a) * 150, vy: -Math.sin(a) * r * 0.8 + Math.cos(a) * 150, life: 1.4, size: rnd(1.5, 3), color: pick(["#c6b8ff", "#fff"]), shape: "streak", add: true }; }));
        tone({ f: 60, f2: 30, d: 1.2, v: 0.25 });
        await wait(1500);
    });
    // Solar Flare: a star flares white-hot over your board: blinding rays, lens-flare rings, then white
    D("m-flare", async c => {
        const o = boardMid();
        add({ life: 1.6, draw(ctx, k: number, t: number) {
            const a = Math.sin(k * Math.PI); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a;
            for (let i = 0; i < 16; i++) { const ang = i / 16 * TAU + t * 0.5, len = 400 + Math.sin(t * 6 + i) * 120; const g = ctx.createLinearGradient(o.x, o.y, o.x + Math.cos(ang) * len, o.y + Math.sin(ang) * len); g.addColorStop(0, "rgba(255,250,220,.9)"); g.addColorStop(1, "rgba(255,200,100,0)"); ctx.strokeStyle = g; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + Math.cos(ang) * len, o.y + Math.sin(ang) * len); ctx.stroke(); }
            const g2 = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 160); g2.addColorStop(0, "#fff"); g2.addColorStop(0.3, "rgba(255,240,180,.9)"); g2.addColorStop(1, "rgba(255,180,60,0)"); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(o.x, o.y, 160, 0, TAU); ctx.fill();
            for (const [d, r, col] of [[0.4, 30, "rgba(120,200,255,.5)"], [0.8, 18, "rgba(255,120,200,.4)"], [1.3, 40, "rgba(160,255,160,.3)"]]) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x + (innerWidth / 2 - o.x) * (d as any), o.y + (innerHeight / 2 - o.y) * (d as any), r, 0, TAU); ctx.stroke(); }
        } });
        await wait(500);
        flash("#ffffff", 400, 0.7);
        await wait(900);
    });
    // Collapse: tiny collapsing stars appear on your finished words and each one swallows a letter as it implodes
    D("m-collapse", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c).length ? pts(c) : [boardMid()];
        ps.forEach((p, i: number) => setTimeout(() => { implode(p, { color: "#c6b8ff", r: 50, life: 0.6, width: 3 }); glow(p, { color: "#8a6bff", r: 40, life: 0.6 }); }, K.still() ? 0 : i * 90));
        await wait(400);
        await Promise.all(ghosts.map(({ ghost }, i: number) => new Promise<void>(res => { const anim = ghost.animate([{ transform: "none", opacity: 1 }, { transform: "scale(1.3)", opacity: 1, offset: 0.3 }, { transform: "scale(0) rotate(360deg)", opacity: 0 }], { duration: 600, delay: K.still() ? 0 : i * 90, fill: "forwards", easing: "ease-in" }); anim.onfinish = () => { ghost.remove(); res(); }; })));
        ps.forEach(p => spray(p, 6, { color: ["#fff", "#c6b8ff"], shape: "star", speed: [60, 160], size: [1.5, 3], g: 0, life: [0.3, 0.6], add: true }));
    });
    // Warp Speed: (on the boss's board) stars stretch into hyperspace streaks around it as it jumps ahead
    D("m-snapfinish", async c => {
        const bb = rect(bossBoard()), o = { x: (bb.left + bb.right) / 2, y: (bb.top + bb.bottom) / 2 };
        burst(Array.from({ length: K.lite() ? 50 : 100 }, () => { const a = rnd(0, TAU), r = rnd(10, 60); return { x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, vx: Math.cos(a) * rnd(600, 1200), vy: Math.sin(a) * rnd(600, 1200), life: 0.7, size: rnd(3, 8), color: pick(["#ffffff", "#c6e0ff", "#b48cff"]), shape: "streak", add: true, delay: rnd(0, 0.6) }; }));
        glow(o, { color: "#b48cff", r: 120, life: 0.8 });
        tone({ f: 200, f2: 2400, d: 0.5, v: 0.08, type: "sawtooth" });
        await wait(1200);
    });
    // Event Horizon: a black ring sweeps over your board and the vowels fall into it, stretched thin
    D("m-vowels", async c => {
        const b = board(), o = boardMid();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const r = Math.max(b.width, b.height) * 0.6 * (0.3 + ease(Math.min(1, k * 1.5)) * 0.7), a = Math.sin(k * Math.PI);
            ctx.globalAlpha = a; ctx.strokeStyle = "#0a0614"; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, TAU); ctx.stroke();
            ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(255,190,120,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, r + 14, t * 2, t * 2 + 4.5); ctx.stroke(); ctx.beginPath(); ctx.arc(o.x, o.y, Math.max(0, r - 14), -t * 2, -t * 2 + 3.5); ctx.stroke();
        } });
        const vowels = cellsOf("#board .cell").filter((el: HTMLElement) => /[AEIOU]/.test((el.querySelector(".ltr") || {}).textContent || "")).map(mid);
        vowels.forEach((p, i: number) => setTimeout(() => { const ang = Math.atan2(p.y - o.y, p.x - o.x); burst([{ x: p.x, y: p.y, vx: Math.cos(ang) * 300, vy: Math.sin(ang) * 300, life: 0.6, size: 14, color: "rgba(255,255,255,.8)", shape: "text", text: "•", vr: 0 }]); spray(p, 4, { color: "#c6b8ff", shape: "streak", speed: [100, 200], size: [1.5, 2.5], g: 0, life: [0.3, 0.5], add: true }); }, K.still() ? 0 : 500 + i * 40));
        await wait(1600);
    });

    // =========================================================================================
    // The Celestial Rift: The Cursed Angel
    // =========================================================================================
    // Judgment Rays: a column of holy light drops out of the sky onto every square of each row it aimed at, one
    // after another; the row flashes white along its length and the letters burn away upward as light
    D("m-judgment", async c => {
        const ghosts = letterGhosts(c.cells);
        const rows = (Campaign.fight && Campaign.fight.raysHit) || [];
        const n = Game.state.puzzle ? Game.state.puzzle.size : 5;
        const targets = [];
        rows.forEach((r) => { for (let col = 0; col < n; col++) { const el = Game.cellEl(r, col); if (el && !el.classList.contains("block")) targets.push({ r, el }); } });
        if (!targets.length) targets.push(...pts(c).map(p => ({ r: 0, p })));
        targets.forEach((t, i) => {
            const p = t.p || mid(t.el), w = t.el ? rect(t.el).width : 30, delay = K.still() ? 0 : i * 45 + (rows.indexOf(t.r) > 0 ? 220 : 0);
            setTimeout(() => {
                add({ life: 0.9, draw(ctx: CanvasRenderingContext2D, k: number) {
                    const drop = Math.min(1, k / 0.18), fade = k > 0.35 ? Math.max(0, 1 - (k - 0.35) / 0.65) : 1, bw = w * (0.32 + 0.18 * Math.sin(k * 30)) * fade;
                    ctx.globalCompositeOperation = "lighter";
                    const g = ctx.createLinearGradient(p.x - bw, 0, p.x + bw, 0);
                    g.addColorStop(0, "rgba(255,214,120,0)"); g.addColorStop(0.3, `rgba(255,214,120,${0.6 * fade})`); g.addColorStop(0.5, `rgba(255,252,236,${fade})`); g.addColorStop(0.7, `rgba(255,214,120,${0.6 * fade})`); g.addColorStop(1, "rgba(255,214,120,0)");
                    ctx.fillStyle = g; ctx.fillRect(p.x - bw, 0, bw * 2, p.y * drop);
                    K.haloAt(ctx, p.x, p.y * drop, w * 0.8, "#fff6d8", fade);
                    if (k > 0.16) K.haloAt(ctx, p.x, p.y, w * 1.5, "#ffd06b", fade * 0.8);
                } });
                setTimeout(() => {
                    spray(p, 10, { color: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "star", speed: [80, 240], size: [2, 4], g: -60, life: [0.4, 0.8], add: true });
                    tone({ f: 1600 + (i % 6) * 120, f2: 900, type: "sine", d: 0.12, v: 0.025 });
                }, K.still() ? 0 : 160);
            }, delay);
        });
        // each row flashes along its whole length as its rays land
        rows.forEach((r, j) => setTimeout(() => {
            const cells = targets.filter(t => t.r === r && t.el).map(t => rect(t.el));
            if (!cells.length) return;
            const left = Math.min(...cells.map(b => b.left)), right = Math.max(...cells.map(b => b.right)), top = cells[0].top, h = cells[0].height;
            add({ life: 0.6, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - k; ctx.fillStyle = "rgba(255,246,216,.85)"; ctx.fillRect(left - 10 * k, top + h * 0.1, right - left + 20 * k, h * 0.8); } });
            flash("#fff6d8", 220, 0.25);
        }, K.still() ? 0 : 260 + j * 260 + n * 45));
        await wait(320);
        await leave(ghosts, "zap", { color: "#ffd06b", stagger: 35 });
        await wait(400);
    });
    // Wings of Night: two vast dark wings sweep in from the edges of the screen and fold over your board, shedding black feathers
    D("m-wings", async c => {
        const b = board(), o = boardMid();
        const wing = (ctx: CanvasRenderingContext2D, side: number, k: number) => {
            const reach = lerp(innerWidth * 0.75, b.width * 0.32, ease(Math.min(1, k * 1.4))), x0 = o.x + side * reach, sway = Math.sin(k * 12) * 6;
            ctx.save(); ctx.translate(x0, o.y); ctx.scale(-side, 1);
            for (let i = 0; i < 7; i++) {
                const y = -b.height * 0.55 + i * b.height * 0.18, len = b.width * (0.55 - Math.abs(i - 3) * 0.05);
                ctx.fillStyle = i % 2 ? "#1c1230" : "#2a1850"; ctx.strokeStyle = "#9b6bff"; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(len * 0.6, y - 24 + sway, len, y + 10); ctx.quadraticCurveTo(len * 0.55, y + 30, 0, y + b.height * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
            wing(ctx, -1, k); wing(ctx, 1, k);
            K.haloAt(ctx, o.x - b.width * 0.5, o.y, 90, "#7a3cff", 0.4); K.haloAt(ctx, o.x + b.width * 0.5, o.y, 90, "#7a3cff", 0.4);
        } });
        for (const side of [-1, 1]) setTimeout(() => burst(Array.from({ length: K.lite() ? 10 : 22 }, () => ({ x: o.x + side * b.width * rnd(0.4, 0.7), y: o.y + rnd(-b.height / 2, b.height / 2), vx: -side * rnd(60, 220), vy: rnd(-80, 40), life: rnd(1, 1.6), size: rnd(8, 13), color: pick(["#1c1230", "#2a1850", "#ffffff"]), shape: "petal", g: 90, vr: rnd(-4, 4), drag: 0.6 }))), K.still() ? 0 : 700);
        tone({ f: 120, f2: 70, type: "sine", d: 0.9, v: 0.1 });
        await wait(1500);
    });
    // Holy Light: a pillar of light comes down onto the middle of your board and spreads into a blinding disc
    D("m-holylight", async c => {
        const o = boardMid(), b = board();
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
            const drop = Math.min(1, k / 0.3), fade = k > 0.7 ? (1 - k) / 0.3 : 1, w = 30 + 60 * Math.min(1, k * 2);
            ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = fade;
            const g = ctx.createLinearGradient(o.x - w, 0, o.x + w, 0);
            g.addColorStop(0, "rgba(255,236,170,0)"); g.addColorStop(0.5, "rgba(255,252,236,.95)"); g.addColorStop(1, "rgba(255,236,170,0)");
            ctx.fillStyle = g; ctx.fillRect(o.x - w, 0, w * 2, o.y * drop);
            if (k > 0.3) { const r = Math.max(b.width, b.height) * 0.5 * ease(Math.min(1, (k - 0.3) / 0.4)); K.haloAt(ctx, o.x, o.y, r, "#fff6d8", fade); K.haloAt(ctx, o.x, o.y, r * 0.5, "#ffffff", fade); }
            for (let i = 0; i < 8; i++) { const a = k * 6 + i * 0.785, rr = 120 * (1 - k); K.haloAt(ctx, o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr * 0.6, 8, "#ffd06b", fade); }
        } });
        await wait(500);
        flash("#fff6d8", 300, 0.45);
        await wait(1100);
    });
    // Stolen Scripture: the pages of one clue list tear free and fly up to the angel, chained shut behind them
    D("m-scripture", async c => {
        const f = Campaign.fight, col = [...document.querySelectorAll(".clues .clue-col")][f && f.stolenDir === "down" ? 1 : 0] || clues(), r = rect(col), to = from(c);
        sim(1.6, (ctx: CanvasRenderingContext2D, dt, t: number, k: number) => {
            ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
            for (let i = 0; i < 9; i++) {
                const kk = Math.max(0, Math.min(1, (k - i * 0.05) * 1.6)), sx = r.left + r.width * (0.2 + (i % 3) * 0.3), sy = r.top + r.height * (0.2 + Math.floor(i / 3) * 0.3);
                const x = lerp(sx, to.x, ease(kk)), y = lerp(sy, to.y, ease(kk)) - Math.sin(kk * Math.PI) * 120;
                ctx.save(); ctx.translate(x, y); ctx.rotate(kk * 6 + i); ctx.scale(1 - kk * 0.6, (1 - kk * 0.6) * Math.cos(t * 8 + i));
                ctx.fillStyle = "#f6ecd2"; ctx.strokeStyle = "#c9902f"; ctx.lineWidth = 1.5; ctx.fillRect(-14, -18, 28, 36); ctx.strokeRect(-14, -18, 28, 36);
                ctx.fillStyle = "rgba(42,29,63,.4)"; for (let l = 0; l < 5; l++) ctx.fillRect(-10, -12 + l * 6, 20, 1.5);
                ctx.restore();
            }
        });
        setTimeout(() => add({ life: 0.9, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = Math.sin(k * Math.PI); ctx.strokeStyle = "#e8c66a"; ctx.lineWidth = 5; ctx.shadowColor = "#ffd06b"; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.moveTo(r.left, r.top); ctx.lineTo(r.right, r.bottom); ctx.moveTo(r.right, r.top); ctx.lineTo(r.left, r.bottom); ctx.stroke(); } }), K.still() ? 0 : 900);
        await wait(1700);
    });
    // Tithe of Light: golden coins of light rise off your board, circle it once, and stream away to the angel
    D("m-tithe", async c => {
        const o = boardMid(), b = board(), to = from(c);
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
            for (let i = 0; i < 10; i++) {
                const a = i / 10 * TAU + t * 3, ring = Math.min(1, k * 2.2), away = Math.max(0, (k - 0.55) / 0.45);
                let x = o.x + Math.cos(a) * b.width * 0.55 * ring, y = o.y + Math.sin(a) * b.height * 0.2 * ring - k * 30;
                x = lerp(x, to.x, ease(away)); y = lerp(y, to.y, ease(away));
                ctx.save(); ctx.translate(x, y); ctx.scale(Math.cos(t * 7 + i), 1);
                ctx.fillStyle = "#ffd06b"; ctx.strokeStyle = "#8a5a1a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.arc(-2, -2, 3, 0, TAU); ctx.fill();
                ctx.restore();
                K.haloAt(ctx, x, y, 16, "#ffd06b", 0.5);
            }
        } });
        await wait(1800);
    });
    // ---- its second five ----
    // Seraph's Lance: a spear of light with little wings on its head falls out of the sky straight down the column;
    // each square it passes flashes and burns away. Then a pillar of light stands on the column, rings of light
    // running down it and feathers spiralling round it, before it narrows to a thread and goes out
    const lanceOne = async (c, col) => {
        const f = Campaign.fight, n = Game.state.puzzle ? Game.state.puzzle.size : 5, colEls = new Set();
        for (let r = 0; r < n; r++) { const el0 = Game.cellEl(r, col); if (el0) colEls.add(el0); }
        const ghosts = letterGhosts(c.cells.filter(x => colEls.has(x.el)));
        const cells = [];
        for (let r = 0; r < n; r++) { const el = Game.cellEl(r, col); if (el) cells.push({ r, el, b: rect(el) }); }
        const b = board(), first = cells[0] ? cells[0].b : b, x = first.left + first.width / 2, w = first.width;
        const top = b.top - 40, bottom = b.bottom + 30, fall = K.still() ? 0.05 : 0.42;
        // the lance falls
        add({ life: fall + 0.15, draw(ctx: CanvasRenderingContext2D, k: number) {
            const q = Math.min(1, k * (fall + 0.15) / fall), y = lerp(-120, bottom, q * q);
            ctx.globalCompositeOperation = "lighter";
            // its trail of light above it
            const tg = ctx.createLinearGradient(0, y - innerHeight * 0.6, 0, y);
            tg.addColorStop(0, "rgba(255,214,120,0)"); tg.addColorStop(1, "rgba(255,246,216,.9)");
            ctx.fillStyle = tg; ctx.fillRect(x - w * 0.12, y - innerHeight * 0.6, w * 0.24, innerHeight * 0.6);
            // the shaft, the winged spearhead
            ctx.globalCompositeOperation = "source-over";
            ctx.save(); ctx.translate(x, y);
            ctx.fillStyle = "#fff6d8"; ctx.strokeStyle = "#c9902f"; ctx.lineWidth = 2;
            ctx.fillRect(-3, -w * 2.6, 6, w * 2.2); ctx.strokeRect(-3, -w * 2.6, 6, w * 2.2);
            for (const s of [-1, 1]) {                                 // little wings where the head meets the shaft
                ctx.beginPath(); ctx.moveTo(0, -w * 0.55);
                ctx.quadraticCurveTo(s * w * 0.55, -w * 0.95, s * w * 0.62, -w * 0.5);
                ctx.quadraticCurveTo(s * w * 0.35, -w * 0.5, s * w * 0.3, -w * 0.32);
                ctx.quadraticCurveTo(s * w * 0.15, -w * 0.42, 0, -w * 0.38); ctx.closePath();
                ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.stroke();
            }
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.18, -w * 0.42); ctx.lineTo(0, -w * 0.6); ctx.lineTo(-w * 0.18, -w * 0.42); ctx.closePath();
            const hg = ctx.createLinearGradient(0, -w * 0.6, 0, 0); hg.addColorStop(0, "#ffd06b"); hg.addColorStop(1, "#ffffff");
            ctx.fillStyle = hg; ctx.fill(); ctx.stroke();
            ctx.restore();
            K.haloAt(ctx, x, y - w * 0.3, w * 1.4, "#fff6d8", 0.9);
        } });
        // each square flashes as the head goes by
        cells.forEach(({ b: cb }, i) => setTimeout(() => {
            const p = { x: cb.left + cb.width / 2, y: cb.top + cb.height / 2 };
            add({ life: 0.5, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - k; ctx.fillStyle = "rgba(255,246,216,.9)"; ctx.fillRect(cb.left - 4 * k, cb.top - 4 * k, cb.width + 8 * k, cb.height + 8 * k); } });
            spray(p, 10, { color: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "star", angle: i % 2 ? 0 : Math.PI, spread: 0.6, speed: [120, 320], size: [2, 4], g: 120, life: [0.35, 0.7], add: true });
            tone({ f: 1400 + i * 110, f2: 2200 + i * 110, type: "sine", d: 0.1, v: 0.022 });
        }, K.still() ? 0 : Math.max(0, (Math.sqrt(Math.max(0, (cb.top + cb.height / 2 + 120) / (bottom + 120))) * fall) * 1000)));
        await wait(fall * 1000);
        // it lands: the pillar of light
        flash("#fff6d8", 260, 0.4);
        FX.shake(10, 380);
        spray({ x, y: bottom - 20 }, 26, { color: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "glow", angle: -Math.PI / 2, spread: 1.4, speed: [160, 420], size: [3, 6], g: 260, life: [0.5, 1], add: true });
        add({ life: 1.7, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const grow = Math.min(1, k * 6), fadeK = k > 0.55 ? (1 - k) / 0.45 : 1, bw = w * (0.62 + 0.06 * Math.sin(t * 40)) * grow * (0.35 + 0.65 * fadeK);
            ctx.globalCompositeOperation = "lighter";
            const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
            g.addColorStop(0, "rgba(255,214,120,0)"); g.addColorStop(0.25, `rgba(255,214,120,${0.45 * fadeK})`); g.addColorStop(0.5, `rgba(255,255,248,${0.95 * fadeK})`);
            g.addColorStop(0.75, `rgba(255,214,120,${0.45 * fadeK})`); g.addColorStop(1, "rgba(255,214,120,0)");
            ctx.fillStyle = g; ctx.fillRect(x - bw, 0, bw * 2, bottom);
            // rings of light running down the pillar
            for (let i = 0; i < 4; i++) {
                const yy = top + (((t * 1.4 + i / 4) % 1)) * (bottom - top);
                ctx.globalAlpha = fadeK * 0.8; ctx.strokeStyle = "#fff6d8"; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.ellipse(x, yy, bw * 1.25, bw * 0.3, 0, 0, TAU); ctx.stroke();
            }
            ctx.globalAlpha = 1;
            // feathers spiralling round it, and glints up and down its length
            for (let i = 0; i < 10; i++) {
                const a = t * 3 + i * 0.63, yy = top + ((i * 0.13 + t * 0.35) % 1) * (bottom - top), xx = x + Math.cos(a) * w * 0.95;
                if (Math.sin(a) < 0) continue;                          // round the back of the pillar
                K.haloAt(ctx, xx, yy, 7, "#ffd06b", fadeK * 0.8);
                ctx.save(); ctx.translate(xx, yy); ctx.rotate(a); ctx.globalAlpha = fadeK; ctx.globalCompositeOperation = "source-over";
                ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c9a0ff"; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
                ctx.globalCompositeOperation = "lighter";
            }
            K.haloAt(ctx, x, bottom - 10, w * 2.2, "#fff6d8", fadeK * 0.7);
        } });
        await leave(ghosts, "zap", { color: "#ffd06b", stagger: 30 });
        await wait(900);
    };
    D("m-lance", async c => {
        const f0 = Campaign.fight, cols = f0 && f0.lanceHits && f0.lanceHits.length ? f0.lanceHits : [f0 && f0.lanceHit != null ? f0.lanceHit : 0];
        await Promise.all(cols.map((col, i) => new Promise(res => setTimeout(() => lanceOne(c, col).then(res, res), K.still() ? 0 : i * 420))));
    });

    // Divine Decree: a golden stone tablet comes down from the angel and slams over your board, the forbidden letter
    // carved into it with light, a ring of dust and gold flakes where it lands
    D("m-decree", async c => {
        const f = Campaign.fight, letter = (f && f.decree) || "?", b = board(), to = { x: b.left + b.width / 2, y: b.top + 6 }, src = from(c);
        const W = 92, H = 112;
        const tablet = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number, glowK: number) => {
            ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
            ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
            ctx.beginPath(); ctx.moveTo(-W / 2, H / 2); ctx.lineTo(-W / 2, -H / 2 + 26); ctx.arc(-W / 4, -H / 2 + 26, W / 4, Math.PI, 0); ctx.arc(W / 4, -H / 2 + 26, W / 4, Math.PI, 0); ctx.lineTo(W / 2, H / 2); ctx.closePath();
            const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, "#fff0c0"); g.addColorStop(0.5, "#e8c66a"); g.addColorStop(1, "#b88a2e");
            ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = "transparent"; ctx.lineWidth = 4; ctx.strokeStyle = "#8a5a1a"; ctx.stroke();
            ctx.strokeStyle = "rgba(138,90,26,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -H / 2 + 6); ctx.lineTo(0, H / 2 - 4); ctx.stroke();
            ctx.font = "700 58px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.shadowColor = "#fff6d8"; ctx.shadowBlur = 20 * glowK; ctx.fillStyle = "#4a2a08"; ctx.fillText(letter, 0, 12);
            ctx.strokeStyle = "#c62d3a"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.globalAlpha = glowK;
            ctx.beginPath(); ctx.moveTo(-28, -16); ctx.lineTo(28, 40); ctx.stroke();               // the line through it: forbidden
            ctx.restore();
        };
        add({ life: 1.1, draw(ctx: CanvasRenderingContext2D, k: number) {
            const fly = Math.min(1, k / 0.55), q = fly * fly, x = lerp(src.x, to.x, ease(fly)), y = lerp(src.y, to.y + H * 0.2, q) - Math.sin(fly * Math.PI) * 120;
            ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
            K.haloAt(ctx, x, y, 110, "#ffd06b", 0.45);
            tablet(ctx, x, y, 0.6 + 0.4 * fly, Math.max(0, (k - 0.5) * 2));
        } });
        await wait(600);
        FX.shake(8, 300);
        ring({ x: to.x, y: to.y + H * 0.35 }, { color: "#e8c66a", r: 170, life: 0.7, width: 10 });
        spray({ x: to.x, y: to.y + H * 0.45 }, 24, { color: ["#e8c66a", "#fff6d8", "#b88a2e"], shape: "square", angle: -Math.PI / 2, spread: 1.5, speed: [100, 320], size: [2, 5], g: 500, life: [0.5, 0.9] });
        spray({ x: to.x, y: to.y + H * 0.2 }, 16, { color: ["#fff6d8", "#ffffff"], shape: "star", speed: [60, 200], size: [2, 4], g: -40, life: [0.5, 0.9], add: true });
        tone({ f: 70, f2: 45, type: "sine", d: 0.5, v: 0.2 });
        await wait(600);
    });

    // Ascension: light rises from under your board, and white feathers and motes stream upward out of it
    D("m-ascend", async c => {
        const b = board(), o = boardMid();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const a = Math.sin(Math.min(1, k * 1.2) * Math.PI);
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 6; i++) {                                // shafts of light, rising
                const x = b.left + b.width * (0.1 + i * 0.16) + Math.sin(t * 2 + i) * 6, wid = b.width * 0.06;
                const g = ctx.createLinearGradient(0, b.bottom + 30, 0, b.top - 160);
                g.addColorStop(0, `rgba(255,236,170,${0.55 * a})`); g.addColorStop(1, "rgba(255,236,170,0)");
                ctx.fillStyle = g; ctx.fillRect(x - wid, b.top - 160, wid * 2, b.height + 190);
            }
            K.haloAt(ctx, o.x, b.bottom, b.width * 0.7, "#fff6d8", a * 0.6);
        } });
        for (let i = 0; i < (K.lite() ? 3 : 6); i++) setTimeout(() => {
            spray({ x: b.left + Math.random() * b.width, y: b.bottom }, 8, { color: ["#ffffff", "#f6f0ff"], shape: "petal", angle: -Math.PI / 2, spread: 0.35, speed: [140, 300], size: [5, 9], g: -60, drag: 0.4, life: [1.2, 1.8], spin: 2, wob: 1 });
            spray({ x: b.left + Math.random() * b.width, y: b.bottom }, 8, { color: ["#ffd06b", "#fff6d8"], shape: "glow", angle: -Math.PI / 2, spread: 0.3, speed: [180, 360], size: [2, 4], g: -80, life: [0.8, 1.4], add: true });
        }, K.still() ? 0 : i * 180);
        await wait(2000);
    });

    // Trumpet Blast: a golden trumpet swings up beside the angel and blows; rings of sound roll across to your board,
    // notes tumble out of the bell, and the squares it scrambled spin round as their letters swap places
    D("m-trumpet", async c => {
        const src = from(c), o = boardMid(), b = board(), ang = Math.atan2(o.y - src.y, o.x - src.x), bell = { x: src.x + Math.cos(ang) * 70, y: src.y + Math.sin(ang) * 70 };
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const lift = ease(Math.min(1, k / 0.25)), blow = Math.max(0, (k - 0.25) / 0.75), a = k > 0.85 ? (1 - k) / 0.15 : 1;
            ctx.save(); ctx.globalAlpha = a; ctx.translate(src.x + Math.cos(ang) * 30, src.y + Math.sin(ang) * 30 + (1 - lift) * 30); ctx.rotate(ang);
            ctx.scale(lift * (1 + Math.sin(t * 50) * 0.02 * (blow > 0 ? 1 : 0)), lift);
            const g = ctx.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, "#fff0b0"); g.addColorStop(0.5, "#ffd06b"); g.addColorStop(1, "#b07a1e");
            ctx.fillStyle = g; ctx.strokeStyle = "#7a4a10"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-30, -4); ctx.lineTo(18, -4); ctx.quadraticCurveTo(34, -6, 44, -22); ctx.lineTo(48, -22); ctx.lineTo(48, 22); ctx.lineTo(44, 22); ctx.quadraticCurveTo(34, 6, 18, 4); ctx.lineTo(-30, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#7a4a10"; ctx.fillRect(-4, 4, 3, 9); ctx.fillRect(4, 4, 3, 9); ctx.fillRect(12, 4, 3, 9);
            // a banner of light hanging from it
            ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(16, 4); ctx.lineTo(12, 26 + Math.sin(t * 9) * 3); ctx.lineTo(1, 20); ctx.lineTo(-10, 26 + Math.sin(t * 9 + 1) * 3); ctx.closePath(); ctx.fill();
            ctx.restore();
            if (blow > 0) {                                                       // rings of sound rolling toward your board
                ctx.globalCompositeOperation = "lighter";
                const dist = Math.hypot(o.x - bell.x, o.y - bell.y);
                for (let i = 0; i < 5; i++) {
                    const p = (blow * 1.6 - i * 0.18); if (p < 0 || p > 1) continue;
                    const cx = lerp(bell.x, o.x, p), cy = lerp(bell.y, o.y, p), r = 18 + p * Math.max(b.width, b.height) * 0.45;
                    ctx.globalAlpha = (1 - p) * a; ctx.strokeStyle = "#ffd06b"; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(cx - Math.cos(ang) * r * 0.6, cy - Math.sin(ang) * r * 0.6, r, ang - 0.7, ang + 0.7); ctx.stroke();
                }
                ctx.globalAlpha = 1;
                if (dist) K.haloAt(ctx, bell.x, bell.y, 40, "#fff6d8", a * 0.8);
            }
        } });
        await wait(420);
        spray(bell, 14, { color: ["#ffd06b", "#fff6d8"], shape: "text", text: ["♪", "♫", "♩"], angle: ang, spread: 0.7, speed: [140, 320], size: [14, 22], g: 80, life: [0.8, 1.3], spin: 2 });
        await wait(380);
        FX.shake(10, 500);
        pts(c).forEach((p, i: number) => setTimeout(() => {
            ring(p, { color: "#ffd06b", r: 34, life: 0.45, width: 4 });
            spray(p, 8, { color: ["#fff6d8", "#ffd06b"], shape: "star", speed: [60, 160], size: [2, 4], g: 40, life: [0.3, 0.6], add: true });
        }, K.still() ? 0 : i * 40));
        c.cells.forEach(x => x.el && x.el.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg) scale(.85)" }, { transform: "rotate(720deg)" }], { duration: K.still() ? 1 : 600, easing: "ease-in-out" }));
        await wait(700);
    });

    // Penance: golden chains whip out from the angel and wrap your board on all four sides, a padlock snaps shut at
    // the bottom, and the links glow for a moment before they fade into the board's edge
    D("m-penance", async c => {
        const src = from(c), b = board(), pad = 10;
        const path = [[b.left - pad, b.top - pad], [b.right + pad, b.top - pad], [b.right + pad, b.bottom + pad], [b.left - pad, b.bottom + pad], [b.left - pad, b.top - pad]];
        const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = lens.reduce((s, l) => s + l, 0);
        const at = (d: number) => { for (let i = 0; i < lens.length; i++) { if (d <= lens[i]) { const k = d / lens[i]; return [lerp(path[i][0], path[i + 1][0], k), lerp(path[i][1], path[i + 1][1], k), i % 2 === 0]; } d -= lens[i]; } return [...path[path.length - 1], true]; };
        const link = (ctx: CanvasRenderingContext2D, x: number, y: number, flat: boolean, i: number) => {
            ctx.save(); ctx.translate(x, y); if (!flat) ctx.rotate(Math.PI / 2);
            ctx.strokeStyle = i % 2 ? "#b88a2e" : "#ffd06b"; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(0, 0, 8, i % 2 ? 2.5 : 5, 0, 0, TAU); ctx.stroke(); ctx.restore();
        };
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t) {
            const wrap = ease(Math.min(1, k / 0.45)), a = k > 0.8 ? (1 - k) / 0.2 : 1, step = 12;
            ctx.globalAlpha = a;
            // the chain flying in from the angel
            const start = at(0);
            if (k < 0.3) { const q = k / 0.3; for (let i = 0; i < 12; i++) { const kk = i / 12 * q; link(ctx, lerp(src.x, start[0], kk), lerp(src.y, start[1], kk) - Math.sin(kk * Math.PI) * 60, true, i); } }
            for (let d = 0, i = 0; d < total * wrap; d += step, i++) { const [x, y, flat] = at(d); link(ctx, x, y, flat, i); }
            ctx.globalCompositeOperation = "lighter";
            const head = at(total * wrap); K.haloAt(ctx, head[0], head[1], 30, "#ffd06b", a);
            if (k > 0.45) {                                                    // the padlock at the bottom
                const lk = Math.min(1, (k - 0.45) / 0.12), x = (b.left + b.right) / 2, y = b.bottom + pad;
                ctx.globalCompositeOperation = "source-over";
                ctx.save(); ctx.translate(x, y); ctx.scale(lk, lk);
                ctx.strokeStyle = "#8a5a1a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -8, 9, Math.PI, 0); ctx.stroke();
                ctx.fillStyle = "#e8c66a"; ctx.strokeStyle = "#8a5a1a"; ctx.lineWidth = 2; ctx.fillRect(-13, -8, 26, 22); ctx.strokeRect(-13, -8, 26, 22);
                ctx.fillStyle = "#4a2a08"; ctx.beginPath(); ctx.arc(0, 1, 3, 0, TAU); ctx.fill(); ctx.fillRect(-1.2, 1, 2.4, 7);
                ctx.restore();
                ctx.globalCompositeOperation = "lighter"; K.haloAt(ctx, x, y, 50, "#fff6d8", a * (1 - lk * 0.5));
            }
        } });
        await wait(980);
        FX.shake(6, 250);
        spray({ x: (b.left + b.right) / 2, y: b.bottom + pad }, 14, { color: ["#ffd06b", "#fff6d8"], shape: "star", speed: [80, 220], size: [2, 4], g: 120, life: [0.4, 0.8], add: true });
        tone({ f: 2600, f2: 1800, type: "square", d: 0.06, v: 0.03 });
        await wait(1000);
    });
    // =========================================================================================
    // Neon Overdrive: Supercharged Glitch
    // =========================================================================================
    // Overload Cross: it charges at the four corners of your board, then two beams cross it corner to corner, white
    // hot, with arcs crackling along them; where they meet, the board goes white
    D("m-overload", async c => {
        const ghosts = letterGhosts(c.cells), b = board(), ps = pts(c);
        // the square both diagonals ran through: the one that lines up best with what was hit
        const size = Game.state.puzzle ? Game.state.puzzle.size : 9, w = b.width / size;
        let at = { x: b.left + b.width / 2, y: b.top + b.height / 2 }, best = -1;
        for (let r = 0; r < size; r++) for (let col = 0; col < size; col++) {
            const el = Game.cellEl(r, col);
            if (!el) continue;
            const p = mid(el), n = ps.filter(q => Math.abs(Math.abs(q.x - p.x) - Math.abs(q.y - p.y)) < w * 0.45).length;
            if (n > best) { best = n; at = p; }
        }
        const reach = b.width + 50, lines = [[{ x: at.x - reach, y: at.y - reach }, { x: at.x + reach, y: at.y + reach }], [{ x: at.x + reach, y: at.y - reach }, { x: at.x - reach, y: at.y + reach }]];
        const clip = (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.rect(b.left - 34, b.top - 34, b.width + 68, b.height + 68); ctx.clip(); };
        const corners = [[b.left - 24, b.top - 24], [b.right + 24, b.top - 24], [b.left - 24, b.bottom + 24], [b.right + 24, b.bottom + 24]].map(([x, y]) => ({ x, y })), charge = K.still() ? 0.02 : 0.45;
        corners.forEach(p => implode(p, { color: "#f6ff3a", r: 70, life: charge, width: 4 }));
        add({ life: charge, draw(ctx, k: number) { for (const p of corners) K.haloAt(ctx, p.x, p.y, 16 + 34 * k, "#ff2a4d", k); } });
        await wait(charge * 1000);
        flash("#fff6d0", 220, 0.4);
        FX.shake(12, 380);
        add({ life: 1, draw(ctx, k: number, t: number) {
            ctx.save(); clip(ctx);
            const grow = Math.min(1, k * 6), out = k > 0.45 ? (1 - k) / 0.55 : 1;
            ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
            for (const [p, q] of lines) {
                const e = { x: lerp(p.x, q.x, grow), y: lerp(p.y, q.y, grow) };
                for (const [lw, col, al] of [[w * 0.9, "#ff2a4d", 0.35], [w * 0.48, "#f6ff3a", 0.75], [w * 0.18, "#ffffff", 1]]) {
                    ctx.globalAlpha = (al as any) * out; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, (lw as any) * out * (1 + 0.12 * Math.sin(t * 60)));
                    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(e.x, e.y); ctx.stroke();
                }
                ctx.globalAlpha = out;
                stroke(ctx, jag(p, e, 0.05, 5), 1.6, "#23f0ff", "rgba(35,240,255,.4)");
            }
            K.haloAt(ctx, at.x, at.y, w * 2.4 * out, "#ffffff", out);
            ctx.restore();
        } });
        spray(at, 44, { color: ["#ffffff", "#f6ff3a", "#ff2a4d", "#23f0ff"], shape: "square", speed: [140, 520], size: [2, 6], g: 260, life: [0.45, 1] });
        await wait(300);
        await leave(ghosts, "zap");
        await wait(350);
    });
    // Bit Flip: packets of ones and zeroes stream from the machine into the squares; each square flickers through
    // the wrong letters and settles on one
    D("m-bitflip", async c => {
        await settle();
        const ps = pts(c).length ? pts(c) : [boardMid()], src = from(c);
        await Promise.all(ps.map((p, i: number) => wait(K.still() ? 0 : i * 110).then(() => shot(src, p, { color: i % 2 ? "#23f0ff" : "#f6ff3a", size: 7, life: 0.42 }))
            .then(() => {
                const el = c.cells[i] && c.cells[i].el, r = el ? rect(el) : null;
                if (r) add({ life: 0.6, draw(ctx: CanvasRenderingContext2D, k: number) {
                    const n = Math.floor(k * 12);
                    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
                    ctx.fillStyle = "#14040c"; ctx.fillRect(r.left + 2, r.top + 2, r.width - 4, r.height - 4);
                    ctx.fillStyle = n % 2 ? "#f6ff3a" : "#23f0ff"; ctx.font = `900 ${r.height * 0.55}px "Courier New", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText(n % 2 ? "1" : "0", r.left + r.width / 2 + (n % 3 - 1) * 3, r.top + r.height / 2);
                    ctx.fillStyle = "rgba(255,42,77,.8)"; ctx.fillRect(r.left, r.top + (n * 7) % r.height, r.width, 3);
                } });
                spray(p, 8, { color: ["#ffffff", "#23f0ff", "#ff2a4d"], shape: "square", speed: [60, 180], size: [2, 4], g: 200, life: [0.3, 0.6] });
                tone({ f: i % 2 ? 1320 : 880, type: "square", d: 0.06, v: 0.03 });
            })));
        await wait(650);
    });
    // Overvolt (on itself): arcs crawl in from all round, the machine swells white, then smoke pours off it
    D("m-overvolt", async c => {
        const o = from(c), life = K.still() ? 0.05 : 0.9;
        implode(o, { color: "#f6ff3a", r: 260, life, width: 6 });
        add({ life, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 4, far = { x: o.x + Math.cos(a) * 190 * (1 - k * 0.4), y: o.y + Math.sin(a) * 190 * (1 - k * 0.4) }; ctx.globalAlpha = k; stroke(ctx, jag(far, o, 0.22, 4), 2.4, "#ffffff", "rgba(246,255,58,.55)"); }
            K.haloAt(ctx, o.x, o.y, 40 + 100 * k, "#f6ff3a", k);
        } });
        await wait(life * 1000);
        flash("#f6ff3a", 220, 0.3);
        ring(o, { color: "#ffffff", r: 200, width: 6, life: 0.5 });
        spray(o, 34, { color: ["#ffffff", "#f6ff3a", "#ff2a4d"], shape: "square", speed: [160, 460], size: [2, 5], g: 300, life: [0.4, 0.9] });
        await wait(300);
        cloud(o, ({ colors: ["rgba(90,70,90,.8)", "rgba(40,20,40,.8)"], n: 22, r: 70, life: 1.6, rise: 60 } as any));
        await wait(700);
    });
    // Hard Defrag: the letters crack like panes; their pieces tumble out and drift apart
    D("m-frags", async c => {
        const ghosts = letterGhosts(c.cells), life = K.still() ? 0.05 : 1.1;
        for (const { r } of ghosts) {
            const p = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            const bits = Array.from({ length: 6 }, (_, i) => ({ a: i / 6 * TAU + rnd(-0.4, 0.4), v: rnd(26, 70), spin: rnd(-7, 7), s: r.width * rnd(0.18, 0.34), col: pick(["#23f0ff", "#f6ff3a", "#ff2a4d"]) }));
            add({ life, draw(ctx: CanvasRenderingContext2D, k: number) {
                ctx.globalAlpha = fade(k, 0.6);
                if (k < 0.18) stroke(ctx, jag({ x: r.left, y: r.top }, { x: r.right, y: r.bottom }, 0.35, 3), 3, "#ffffff", "rgba(35,240,255,.6)");
                for (const q of bits) {
                    const d = ease(k) * q.v;
                    ctx.save(); ctx.translate(p.x + Math.cos(q.a) * d, p.y + Math.sin(q.a) * d + k * k * 20); ctx.rotate(q.spin * k);
                    ctx.fillStyle = q.col; ctx.strokeStyle = "#14020c"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-q.s / 2, -q.s / 3); ctx.lineTo(q.s / 2, -q.s / 6); ctx.lineTo(-q.s / 8, q.s / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
                }
            } });
        }
        FX.shake(7, 260);
        await leave(ghosts, "pixel", { stagger: 50 });
        await wait(500);
    });
    // Remote Access: a cable snakes from the machine to your board and a second pointer rides down it
    D("m-remote", async c => {
        const a = from(c), z = boardMid(), life = K.still() ? 0.05 : 1.3;
        const path = (k: number) => { const q = ease(k); return { x: lerp(a.x, z.x, q) + Math.sin(q * Math.PI * 3) * 46 * (1 - q), y: lerp(a.y, z.y, q) - Math.sin(q * Math.PI) * 90 }; };
        add({ life, draw(ctx, k: number) {
            const upto = Math.min(1, k * 1.5);
            ctx.globalAlpha = fade(k, 0.75); ctx.lineCap = "round"; ctx.lineJoin = "round";
            for (const [lw, col] of [[9, "#14020c"], [5, "#ff2a4d"], [1.6, "#ffd8e0"]]) {
                ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
                for (let i = 0; i <= 40; i++) { const p = path(upto * i / 40); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
                ctx.stroke();
            }
            const p = path(upto), s = 1.3 + (k > 0.66 ? Math.sin((k - 0.66) * 18) * 0.3 : 0);
            ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.fillStyle = "#fff"; ctx.strokeStyle = "#14020c"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(8, 23); ctx.lineTo(13, 35); ctx.lineTo(19, 32); ctx.lineTo(14, 21); ctx.lineTo(24, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        } });
        await wait(life * 640);
        ring(z, { color: "#ff2a4d", r: 150, width: 5, life: 0.6 });
        spray(z, 20, { color: ["#ffffff", "#ff2a4d"], shape: "square", speed: [90, 280], size: [2, 4], g: 200, life: [0.3, 0.7] });
        await wait(600);
    });
    // Key Swap: keycaps pop off a keyboard under your board and trade places in pairs, over each other
    D("m-keyswap", async c => {
        const b = board(), f = Campaign.fight, pairs = Object.entries((f && f.swap) || { E: "R", R: "E", T: "A", A: "T" }).filter(([x, y]) => x < y), life = K.still() ? 0.05 : 1.7;
        const wide = Math.min(110, b.width / pairs.length), y = b.top + b.height * 0.55;
        const cap = (ctx: CanvasRenderingContext2D, x: number, yy: number, ch, col: string) => { ctx.fillStyle = "#14020c"; ctx.fillRect(x - 23, yy - 20, 46, 46); ctx.fillStyle = col; ctx.fillRect(x - 21, yy - 22, 42, 40); ctx.fillStyle = "#14020c"; ctx.font = "800 24px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ch, x, yy - 1); };
        add({ life, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = fade(k, 0.8);
            pairs.forEach(([p, q], i) => {
                const cx = b.left + b.width / 2 + (i - (pairs.length - 1) / 2) * wide, turn = ease(Math.min(1, Math.max(0, (k - 0.2 - i * 0.07) * 2.4))) * Math.PI, rise = Math.min(1, k * 5);
                const yy = y + (1 - rise) * 120;
                cap(ctx, cx - Math.cos(turn) * 25, yy - Math.sin(turn) * 56, p, "#f6ff3a");
                cap(ctx, cx + Math.cos(turn) * 25, yy + Math.sin(turn) * 56, q, "#23f0ff");
            });
        } });
        await wait(life * 450);
        tone({ f: 523, f2: 784, type: "triangle", d: 0.12, v: 0.05 });
        FX.shake(6, 220);
        await wait(life * 450);
    });
    // Virus Scan: bugs crawl down both sides of your board and string the scan line between them
    D("m-sweep", async c => {
        const b = board(), life = K.still() ? 0.05 : 1.4;
        add({ life, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            ctx.globalAlpha = fade(k, 0.8);
            const y = b.top + ease(Math.min(1, k * 1.4)) * 6;
            for (const side of [-1, 1]) {
                const x = side < 0 ? b.left - 20 : b.right + 20, yy = lerp(b.bottom, y, ease(Math.min(1, k * 1.6)));
                ctx.save(); ctx.translate(x, yy); ctx.strokeStyle = "#14020c"; ctx.lineWidth = 3;
                for (let i = -1; i <= 1; i++) { const sw = Math.sin(t * 30 + i * 2) * 4; ctx.beginPath(); ctx.moveTo(-18, i * 10 - sw); ctx.lineTo(18, i * 10 + sw); ctx.stroke(); }
                ctx.fillStyle = "#7be36b"; ctx.beginPath(); ctx.ellipse(0, 0, 12, 16, 0, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#4fbf4a"; ctx.beginPath(); ctx.arc(0, -18, 8, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#ff2a4d"; for (const e of [-3.5, 3.5]) { ctx.beginPath(); ctx.arc(e, -20, 2.4, 0, TAU); ctx.fill(); }
                ctx.restore();
            }
            if (k > 0.65) { ctx.globalCompositeOperation = "lighter"; stroke(ctx, jag({ x: b.left - 14, y }, { x: b.right + 14, y }, 0.015, 5), 3, "#ffffff", "rgba(123,227,107,.7)"); }
        } });
        await wait(life * 850);
    });
    // Forced Download: packets lift out of your board in a long line and file into the machine
    D("m-download", async c => {
        const b = board(), to = from(c), life = K.still() ? 0.02 : 0.7;
        for (let i = 0; i < 12; i++) {
            const a = { x: b.left + rnd(0.1, 0.9) * b.width, y: b.top + rnd(0.15, 0.85) * b.height }, col = i % 3 ? "#23f0ff" : "#f6ff3a";
            setTimeout(() => add({ life, draw(ctx: CanvasRenderingContext2D, k: number) {
                const q = k * k, x = lerp(a.x, to.x, q), y = lerp(a.y, to.y, q) - Math.sin(k * Math.PI) * 70, s = 9 * (1 - k * 0.5);
                ctx.globalAlpha = fade(k, 0.85); ctx.fillStyle = col; ctx.strokeStyle = "#14020c"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.rect(x - s, y - s, s * 2, s * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#14020c"; ctx.beginPath(); ctx.moveTo(x - s * 0.55, y - s * 0.1); ctx.lineTo(x + s * 0.55, y - s * 0.1); ctx.lineTo(x, y + s * 0.6); ctx.fill(); ctx.fillRect(x - s * 0.18, y - s * 0.65, s * 0.36, s * 0.6);
            } }), K.still() ? 0 : i * 65);
        }
        await wait(1100);
        ring(to, { color: "#23f0ff", r: 90, width: 5, life: 0.5 });
        await wait(400);
    });
    // Slot Reels: a lever on the board's side is yanked and coins of light burst from the squares that start to spin
    D("m-reels", async c => {
        await settle();
        const b = board(), life = K.still() ? 0.05 : 1.2, cells = c.cells.filter(x => x.el);
        add({ life, draw(ctx, k: number) {
            const pull = k < 0.35 ? ease(k / 0.35) : 1 - ease(Math.min(1, (k - 0.35) * 2.2)), x = b.right + 24, y = b.top + b.height * 0.5, a = -1.15 + pull * 2.1;
            ctx.globalAlpha = fade(k, 0.8); ctx.lineCap = "round";
            const tip = { x: x + Math.cos(a) * 62, y: y + Math.sin(a) * 62 };
            for (const [lw, col] of [[11, "#14020c"], [6, "#c8d4e4"]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tip.x, tip.y); ctx.stroke(); }
            ctx.fillStyle = "#ff2a4d"; ctx.strokeStyle = "#14020c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tip.x, tip.y, 13, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#f6ff3a"; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); ctx.stroke();
        } });
        await wait(life * 380);
        cells.forEach(({ el }, i: number) => setTimeout(() => spray(mid(el), 12, { color: ["#f6ff3a", "#ffffff", "#ff2a4d"], shape: "star", speed: [80, 230], size: [3, 6], g: 380, life: [0.4, 0.8] }), K.still() ? 0 : i * 110));
        await wait(life * 620);
    });
    // the first ten bosses' reworked moves bring their own pieces onto the page (campaign.js); this is the cast that leaves the boss
    const MV_CASTS = {
        lanes: "#dff0ff", vents: "#ff9a2a", magmarocks: "#ff7a1a", lavarise: "#ff5a1a", lavashield: "#ffb347", minions: "#a8682a", cursorheat: "#ff7a1a", anchor: "#9fd8ff", sirens: "#f0a8e0", waterball: "#7fd4ff", crosscur: "#4fb8e8", spout: "#e0b878", burrowline: "#c99a52", sandpit: "#8a6228", sandroar: "#f2d594", shaky: "#b98745", acorntoss: "#b8742f", alarm: "#ffe38a", forgetful: "#d9732c", stampede: "#a1581f", treehole: "#2f7d3a", arrows: "#ffe08a", holyspears: "#ffd25a", bookread: "#b38cff", horizon: "#7a4cff", mooncrush: "#d9d4c4", wormhole: "#b38cff", haze: "#ff9a3d", sparks: "#ff7a1a", brood: "#e24a24", dragonfire: "#c2371f", pickgrid: "#4a8cff", surge: "#7ad8ff", lasers: "#ff2b3b", factory: "#9aa6b8", scanline: "#ff4de1", inputlag: "#3fe0d0", stuckkey: "#ffd23f", snake: "#3fe08a", carouselx: "#ffd23f", bomber: "#ff4d5e", cards: "#b52a3c", fireworks: "#ffb02e", cartouche: "#f4cf64", tunnel: "#d4b270", guards: "#e6d3a0", sandstorm: "#d6b070", poison: "#6fbf3a", cyclone: "#cfd8e6", turb: "#9ac8f0", dogfight: "#ffb02e", hoard: "#ff2d3d", forks: "#ffe14a", storm: "#9ab6e8", drains: "#7ac8ff", shock: "#ffe14a", snowfight: "#d8eafb", spears: "#9fd2f5", blizzard: "#e9f4ff", pull: "#8a4fb0", net: "#9fe0ff", implode: "#2b5a86", fizz: "#b4ee3c", paw: "#e92a42", river: "#6a3318", quiz: "#e8a020", peck: "#c8843a", fireflies: "#eaff7a", barrage: "#8e949c", trellis: "#d93a5a", fig: "#8a6038", erasers: "#f4a6b8", underline: "#d94a5a", chase: "#f4a6b8", creases: "#e8dcc0", blotter: "#6a4ab0", circles: "#d94a5a", appeal: "#d94a5a",
        hedge: "#4aa83f", brush: "#f7a1c4", aphids: "#7ed957", vine: "#3f9a45", weeds: "#4aa84e", jumble: "#c8a3ff", pinball: "#c8843a", lantern: "#6a58c8", swoop: "#e9d9b8", raid: "#c8843a",
        splat: "#9be23a", honey: "#f2a516", gumdrops: "#ff5d8f", bloat: "#ff96c8", butter: "#ffe27a", tentacle: "#8a4fb0", plughole: "#3a7ed8", crabs: "#ff7358", current: "#78c8ff", crush: "#2b5a86", cubes: "#bfe8ff", drifts: "#f2f8ff", icicles: "#bfe8ff", cold: "#7fd4ff", plates: "#bfe8ff",
        acornhaul: "#d9a05a", walnuts: "#a9763a", tuner: "#7fe0ff",
        /*casts*/
    };
    for (const [kind, color] of Object.entries(MV_CASTS)) D("m-" + kind, async c => {
        spray(from(c), 10, { color, shape: "glow", speed: [40, 160], size: [5, 9], g: 0, life: [0.4, 0.8], add: true });
        await wait(300);
    });
    // Thunderhead, Sir Squall, the Sphinx, the Ringmaster, Glitch, the Magma Wyrm and the Void: the cast that leaves the boss
    const MV_CASTS_B = {
        rod: "#ffe14a", hail: "#bfe8ff",
        vane: "#bfe8ff", barrel: "#ff7a3d", clouds: "#eef4ff", drones: "#ff4d5e",
        enigma: "#e8c070", scarabs: "#1f8fb0", twin: "#c8e8ff", sandwall: "#d9a850", stinger: "#d9822b",
        carousel: "#ffd23f", balloons: "#ff4d5e", shells: "#ff8a3d",
        deadpix: "#3ff", idle: "#ff3b5c", beat: "#ffd23f",
        lavabomb: "#ff6a1a",
        flareburst: "#fff6c0", orbit: "#9b6bff",
    };
    for (const [kind, color] of Object.entries(MV_CASTS_B)) D("m-" + kind, async c => {
        spray(from(c), 10, { color, shape: "glow", speed: [40, 160], size: [5, 9], g: 0, life: [0.4, 0.8], add: true });
        await wait(300);
    });
}
