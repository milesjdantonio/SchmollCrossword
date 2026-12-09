// The secret worlds' own big effects: the Great Hollow, Atlantis, the Sunken Dunes and the Lava Cave. Every boss move
// and ability is staged like the rest (spells-abilities.js, spells-moves.js): a source, something that travels, the
// hit aimed at the real squares, the letters reacting, physical particles. Drawn with the shared kit (Spells.kit).
export function startSpellsSecret() {
    const K = Spells.kit;
    const { add, wait, rect, mid, rnd, splat, vine, vortex, letterGhosts, leave, TAU, pick, $, lerp, ease,
        portrait, bossBoard, myBoard, pts, cellsOf, sim, spray, ring, lob, flash, drawAcorn } = K;
    const D = Spells.define;
    const F = () => Campaign.fight || {};
    const from = c => (portrait() ? mid(portrait()) : c.from);
    const board = () => rect(myBoard());
    const boardMid = () => mid(myBoard());
    const still = () => K.still();
    const hold = (s: number) => new Promise(res => setTimeout(res, still() ? 0 : s * 1000));
    const size = () => (Game.state.puzzle ? Game.state.puzzle.size : 5);
    const cellAt = (r: number, c: number) => Game.cellEl(r, c);
    const idEls = keys => [...(keys || [])].map((k) => { const [r, c] = String(k).split(",").map(Number); return cellAt(r, c); }).filter(Boolean);
    const word = () => cellsOf("#board .cell.in-word");
    const bossCells = () => cellsOf(".bp-cell");
    const bossCell = (r: number, c) => { const all = bossCells(), n = Math.round(Math.sqrt(all.length)); return all[r * n + c]; };
    const spots = (c, fallback) => { const p = pts(c); return p.length ? p : fallback(); };

    // ---- drawn props ----
    function drawPinecone(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) for (let j = -i; j <= i; j += 2) {
            const yy = -s + i * s * 0.42, xx = j * s * 0.2;
            ctx.fillStyle = i % 2 ? "#8a5a2b" : "#a8713a";
            ctx.beginPath(); ctx.ellipse(xx, yy, s * 0.24, s * 0.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = "#5c8f3a"; ctx.fillRect(-1.5, -s * 1.35, 3, s * 0.3);
        ctx.restore();
    }
    function drawTrident(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        const g = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0); g.addColorStop(0, "#c79a2e"); g.addColorStop(0.5, "#ffe9a3"); g.addColorStop(1, "#a87a1c");
        ctx.fillStyle = g; ctx.strokeStyle = "#5a3e0c"; ctx.lineWidth = 1.5;
        ctx.fillRect(-2.5, -s * 0.2, 5, s * 1.8); ctx.strokeRect(-2.5, -s * 0.2, 5, s * 1.8);
        ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.2); ctx.lineTo(s * 0.42, -s * 0.2); ctx.lineTo(s * 0.42, -s * 0.32); ctx.lineTo(-s * 0.42, -s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (const px of [-s * 0.38, 0, s * 0.38]) {
            ctx.beginPath(); ctx.moveTo(px - 3, -s * 0.3); ctx.lineTo(px, -s * (px ? 0.82 : 1)); ctx.lineTo(px + 3, -s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }
    function drawShell(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = "#6b4a3a"; ctx.lineWidth = 1.4;
        ctx.fillStyle = "#e9d6c0"; ctx.beginPath(); ctx.moveTo(-s, s * 0.4); ctx.lineTo(0, -s * 0.9); ctx.lineTo(s, s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff4e6"; ctx.beginPath(); ctx.ellipse(0, -s * 0.7, s * 0.22, s * 0.18, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(107,74,58,.55)";
        for (const k of [-0.6, -0.2, 0.2, 0.6]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(k * s, s * 0.38); ctx.stroke(); }
        ctx.restore();
    }
    function drawOyster(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, open: number) {
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = "#3e3550"; ctx.lineWidth = 2;
        ctx.fillStyle = "#8f86a8"; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.rotate(-open * 0.9); ctx.fillStyle = "#a69dc0"; ctx.beginPath(); ctx.ellipse(s * 0.02, 0, s, s * 0.45, 0, Math.PI, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
        if (open > 0.2) { ctx.fillStyle = "#f4c7d6"; ctx.beginPath(); ctx.ellipse(0, 2, s * 0.8, s * 0.25, 0, 0, Math.PI); ctx.fill(); }
        ctx.restore();
    }
    function drawHourglass(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, k: number) {
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = "#5a3e1c"; ctx.lineWidth = 2;
        ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-s * 0.7, -s * 1.1, s * 1.4, s * 0.18); ctx.fillRect(-s * 0.7, s * 0.92, s * 1.4, s * 0.18);
        ctx.fillStyle = "rgba(220,240,255,.35)";
        ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.92); ctx.lineTo(s * 0.55, -s * 0.92); ctx.lineTo(s * 0.06, 0); ctx.lineTo(s * 0.55, s * 0.92); ctx.lineTo(-s * 0.55, s * 0.92); ctx.lineTo(-s * 0.06, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f2c66b";
        const top = (1 - k) * 0.8, bot = k * 0.8;
        ctx.beginPath(); ctx.moveTo(-s * 0.5 * top, -s * 0.05 - s * 0.85 * top); ctx.lineTo(s * 0.5 * top, -s * 0.05 - s * 0.85 * top); ctx.lineTo(0, -s * 0.03); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.9); ctx.lineTo(s * 0.5, s * 0.9); ctx.lineTo(0, s * 0.9 - s * 0.8 * bot); ctx.closePath(); ctx.fill();
        if (k < 0.98) ctx.fillRect(-1, 0, 2, s * 0.9 - s * 0.8 * bot);
        ctx.restore();
    }
    function drawTumbleweed(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = "#a07a3c"; ctx.lineWidth = 1.6;
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(0, 0, s, s * (0.3 + (i % 3) * 0.25), i * 0.7, 0, TAU); ctx.stroke(); }
        ctx.strokeStyle = "#7a5a26"; ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.stroke();
        ctx.restore();
    }
    function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, hot = 1) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.fillStyle = "#3a2a26"; ctx.strokeStyle = "#1a1210"; ctx.lineWidth = 1.5;
        ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = s * (0.75 + (i * 37 % 10) / 30); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = `rgba(255,120,30,${0.8 * hot})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.2); ctx.lineTo(0, s * 0.1); ctx.lineTo(s * 0.35, -s * 0.15); ctx.moveTo(0, s * 0.1); ctx.lineTo(s * 0.05, s * 0.5); ctx.stroke();
        ctx.restore();
        K.haloAt(ctx, x, y, s * 2.2, "#ff6a1f", 0.5 * hot);
    }
    function drawEyes(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, open: number) {
        for (const side of [-1, 1]) {
            ctx.save(); ctx.translate(x + side * s * 0.9, y); ctx.scale(1, Math.max(0.05, open));
            ctx.fillStyle = "#fff8e0"; ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 0.45, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#2b1a0e"; ctx.beginPath(); ctx.arc(side * s * 0.08, s * 0.05, s * 0.26, 0, TAU); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(side * s * 0.08 - s * 0.08, -s * 0.05, s * 0.08, 0, TAU); ctx.fill();
            ctx.restore();
        }
    }
    // a sandy, lumpy mound line (a worm burrowing just under the surface)
    function mound(ctx: CanvasRenderingContext2D, path, color: string, k: number) {
        if (path.length < 2) return;
        ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.lineWidth = 16; ctx.globalAlpha = 0.75 * (1 - k * 0.5);
        ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        ctx.lineWidth = 5; ctx.strokeStyle = "rgba(255,240,200,.6)";
        ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 4) : ctx.moveTo(x, y - 4))); ctx.stroke();
        ctx.globalAlpha = 1;
    }
    const SAND = ["#e0b872", "#c9974f", "#f2d39a", "#a87a3c"];
    const LAVA = ["#ff6a1f", "#ffb02e", "#ffe08a", "#d93a12"];
    const SEA = ["#bfe8ff", "#7fd4ff", "#ffffff", "#4fb3e0"];
    const WOOD = ["#8a5a2b", "#c8681c", "#e3a35a", "#5c8f3a"];

    // =========================================================================================
    // The Great Hollow: the Giant Squirrel
    // =========================================================================================
    // Acorn Bomb: one enormous acorn drops on the middle of your board and bursts, throwing six little ones across it
    D("m-cluster", async c => {
        const o = boardMid(), b = board(), s = b.width * 0.17;
        add({ life: 0.62, draw(ctx: CanvasRenderingContext2D, k: number) {
            const y = lerp(-s * 2, o.y, k * k);
            ctx.globalAlpha = 0.35 * k; ctx.fillStyle = "#241406"; ctx.beginPath(); ctx.ellipse(o.x, o.y + s * 0.9, s * (0.4 + k * 0.7), s * 0.22 * (0.4 + k), 0, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1; drawAcorn(ctx, o.x, y, s, Math.sin(k * 9) * 0.25);
        } });
        await hold(0.6);
        FX.shake(14, 450); flash("#ffd98a", 150, 0.4);
        ring(o, { color: "#e3a35a", r: b.width * 0.5, width: 9, life: 0.55 });
        spray(o, 46, { color: ["#c8681c", "#e3a35a", "#8a5a2b", "#5a3a18"], shape: "crumb", speed: [180, 520], size: [4, 8], g: 650, life: [0.5, 1.1] });
        const to = idEls(((F().nuts) || []).map(n => n.r + "," + n.c)).map(mid);
        await Promise.all(to.map(p => lob(o, p, { life: 0.45, height: 130, drawFn: (ctx: CanvasRenderingContext2D, x, y, k: number) => drawAcorn(ctx, x, y, 10 * Spells.unit(), k * 12) })));
        to.forEach(p => ring(p, { color: "#ffb04a", r: 30, width: 4, life: 0.3 }));
        await hold(0.2);
    });
    // one of the little ones going off: a 3×3 bang of bark and fire
    D("nutblast", async c => {
        const p = pts(c)[0] || mid(c.area), r = (rect(myBoard()).width / size()) * 1.7;
        FX.shake(11, 350);
        ring(p, { color: "#ff9f1c", r, width: 8, life: 0.4 });
        flash("#ffb04a", 110, 0.22);
        spray(p, 34, { color: ["#ffcf3f", "#ff7a1f", "#8a5a2b", "#3a2410"], shape: "crumb", speed: [160, 420], size: [3, 7], g: 600, life: [0.4, 0.9] });
        spray(p, 14, { color: ["rgba(120,90,60,.6)", "rgba(180,150,110,.5)"], shape: "glow", speed: [30, 100], size: [10, 18], g: -50, life: [0.6, 1] });
        await hold(0.4);
    });
    // Thieving Squirrels: a gust of leaves and acorn shells sweeps out of the boss toward your board, the thieves inside it
    D("m-thieves", async c => {
        const a = from(c), b = boardMid();
        spray(a, 40, { color: WOOD, shape: "leaf", angle: Math.atan2(b.y - a.y, b.x - a.x), spread: 0.5, speed: [200, 480], size: [4, 8], g: 80, drag: 0.8, life: [0.9, 1.4], wob: [5, 120] });
        for (let i = 0; i < 5; i++) setTimeout(() => lob(a, { x: b.x + rnd(-120, 120), y: b.y + rnd(-90, 90) }, { life: 0.55, height: 120, drawFn: (ctx: CanvasRenderingContext2D, x, y, k: number) => drawAcorn(ctx, x, y, 9 * Spells.unit(), k * 8) }), still() ? 0 : i * 90);
        await hold(0.9);
    });
    // Pinecone Barrage: pinecones lobbed into four words; each one thumps in and throws needles
    D("m-pinecones", async c => {
        const ghosts = letterGhosts(c.cells), ps = spots(c, () => idEls(F().prickly).map(mid)), a = from(c);
        ps.forEach((p, i: number) => setTimeout(async () => {
            await lob(a, p, { life: 0.55, height: 170, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => drawPinecone(ctx, x, y, 13 * Spells.unit(), k * 9) });
            ring(p, { color: "#7a5a26", r: 46, width: 6, life: 0.45 });
            spray(p, 16, { color: ["#2f6b2a", "#5c8f3a", "#8a5a2b"], shape: "streak", speed: [140, 340], size: [2, 3.5], g: 400, life: [0.35, 0.7] });
            if (ghosts[i]) leave([ghosts[i]], "pop");
        }, still() ? 0 : i * 140));
        await hold(1.2);
    });
    // Hoard Count: an abacus of acorns: one flies from each unfinished word to the boss's board, counted aloud
    D("m-hoardcount", async c => {
        const g = Game.state, all = g.puzzle ? [...g.puzzle.across, ...g.puzzle.down] : [];
        const words = all.filter(e => Game.cellsOf(e).some(([r, cc]) => g.letters[r][cc] !== g.puzzle.solution[r][cc])).slice(0, 6).map(e => { const [r, cc] = Game.cellsOf(e)[0]; return cellAt(r, cc); }).filter(Boolean), to = bossBoard() ? mid(bossBoard()) : from(c);
        words.forEach((el: HTMLElement, i) => setTimeout(async () => {
            const p = mid(el);
            spray(p, 1, { color: "#ffe08a", shape: "text", text: [String(i + 1)], speed: [30, 60], angle: -Math.PI / 2, spread: 0.2, size: [22, 22], g: -40, life: [0.8, 0.8] });
            await lob(p, to, { life: 0.6, height: 140, drawFn: (ctx: CanvasRenderingContext2D, x, y, k: number) => drawAcorn(ctx, x, y, 8 * Spells.unit(), k * 10), trail: "#ffcf6b" });
            spray(to, 8, { color: ["#ffcf6b", "#fff"], shape: "star", speed: [60, 180], size: [2, 4], g: 0, life: [0.3, 0.6], add: true });
        }, still() ? 0 : i * 160));
        await hold(1.6);
    });
    // Squirrel Sentry: two big eyes open over your board and a beam of attention sweeps across it
    D("m-sentry", async c => {
        const b = board(), x = b.left + b.width / 2, y = b.top - 34, s = 22 * Spells.unit();
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const open = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : (Math.abs(k - 0.5) < 0.03 ? 0.1 : 1);
            const sweep = Math.sin(k * Math.PI * 2) * 0.7, tx = x + Math.sin(sweep) * b.width * 0.6, ty = b.bottom;
            ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.18 * open;
            ctx.fillStyle = "#ffe9a3"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx - b.width * 0.18, ty); ctx.lineTo(tx + b.width * 0.18, ty); ctx.closePath(); ctx.fill();
            ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
            drawEyes(ctx, x, y, s, open);
        } });
        await hold(2);
    });
    // Root Bind: roots burst out of the board's edges and wrap around your word
    D("m-rootbind", async c => {
        const b = board(), cells = word().map(mid), edges = [{ x: b.left - 10, y: b.bottom + 10 }, { x: b.right + 10, y: b.bottom + 10 }, { x: b.left - 10, y: b.top - 10 }, { x: b.right + 10, y: b.top - 10 }];
        (cells.length ? cells : [boardMid()]).forEach((p, i: number) => setTimeout(() => {
            vine(edges[i % edges.length], p, { color: "#5a3a1c", leaf: "#6b8f3a", life: 2.2 });
            spray(p, 8, { color: ["#5a3a1c", "#8a5a2b"], shape: "crumb", speed: [60, 160], size: [2, 3], g: 500, life: [0.4, 0.8] });
        }, still() ? 0 : i * 110));
        await hold(1.6);
    });

    // =========================================================================================
    // Atlantis: the Kraken King
    // =========================================================================================
    // The Trident: Poseidon hurls it, turning as it flies, and it bites into the side of your board
    D("m-trident", async c => {
        const b = board(), a = from(c), p = { x: b.left + b.width * 0.03, y: b.top + b.height * 0.42 }, s = 46 * Spells.unit();
        add({ life: 0.55, draw(ctx: CanvasRenderingContext2D, k: number) {
            const e = k * k, x = lerp(a.x, p.x, e), y = lerp(a.y, p.y, e) - Math.sin(k * Math.PI) * 90;
            drawTrident(ctx, x, y, s, lerp(-Math.PI * 1.9, Math.PI * 0.73, ease(k)));
            if (Math.random() < 0.8) spray({ x, y }, 2, { color: SEA, shape: "drop", speed: [30, 110], size: [2, 4], g: 300, life: [0.25, 0.5] });
        } });
        await hold(0.55);
        FX.shake(12, 420);
        ring(p, { color: "#ffe9a3", r: b.width * 0.55, width: 7, life: 0.55 });
        spray(p, 26, { color: SEA, shape: "bubble", speed: [60, 240], size: [3, 8], g: -90, life: [0.5, 1.1] });
        await hold(0.9);
    });
    // Barnacles: shells clatter onto your letters and crust over them
    D("m-barnacles", async c => {
        const els = idEls(F().barn && F().barn.keys()), a = from(c);
        els.forEach((el: HTMLElement, i) => setTimeout(async () => {
            const p = mid(el);
            await lob(a, p, { life: 0.5, height: 120, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => drawShell(ctx, x, y, 10 * Spells.unit(), k * 12) });
            ring(p, { color: "#e9d6c0", r: 34, width: 4, life: 0.35 });
            spray(p, 10, { color: ["#e9d6c0", "#b8a48c", "#fff4e6"], shape: "crumb", speed: [60, 180], size: [2, 3.5], g: 500, life: [0.3, 0.6] });
        }, still() ? 0 : i * 120));
        await hold(1.1);
    });
    // Hold Your Breath: the water closes over you and your air streams away upward
    D("m-breath", async c => {
        const b = board();
        add({ life: 1.7, draw(ctx: CanvasRenderingContext2D, k: number) {
            const top = lerp(b.bottom + 20, b.top - 30, ease(Math.min(1, k * 2.2)));
            ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
            ctx.fillStyle = "rgba(14,78,130,.45)"; ctx.beginPath(); ctx.moveTo(b.left - 24, b.bottom + 24);
            for (let x = b.left - 24; x <= b.right + 24; x += 14) ctx.lineTo(x, top + Math.sin(x * 0.045 + k * 18) * 7);
            ctx.lineTo(b.right + 24, b.bottom + 24); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
        } });
        for (let i = 0; i < 6; i++) setTimeout(() => spray({ x: b.left + rnd(0, b.width), y: b.bottom }, 6, { color: SEA, shape: "bubble", angle: -Math.PI / 2, spread: 0.25, speed: [120, 260], size: [4, 10], g: -80, life: [0.9, 1.5] }), still() ? 0 : i * 160);
        await hold(1.7);
    });
    // Tsunami: the sea draws back off the board toward the side the wave is rising on
    D("m-tsunami", async c => {
        const b = board(), p = { x: b.left - 10, y: b.top + b.height / 2 };
        for (let i = 0; i < 22; i++) setTimeout(() => spray({ x: b.left + rnd(0, b.width), y: b.top + rnd(0, b.height) }, 2, { color: SEA, shape: "drop", angle: Math.PI, spread: 0.2, speed: [180, 380], size: [2, 4], g: 0, life: [0.4, 0.7] }), still() ? 0 : i * 45);
        for (let i = 0; i < 3; i++) setTimeout(() => ring(p, { color: "#bfe8ff", r: b.height * 0.5, width: 6, life: 0.7 }), still() ? 0 : i * 320);
        await hold(1.4);
    });
    // Eye of the Storm: the clouds wheel in over the board, spitting rain
    D("m-stormeye", async c => {
        const b = board(), p = boardMid(), u = Spells.unit();
        add({ life: 1.7, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI);
            for (let i = 0; i < 9; i++) {
                const a = i * TAU / 9 + ease(k) * 4, r = b.width * lerp(1.1, 0.45, ease(k)), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.8;
                ctx.fillStyle = i % 2 ? "rgba(40,56,86,.85)" : "rgba(78,98,130,.8)";
                for (const [dx, dy, q] of [[0, 0, 30], [24, 8, 22], [-22, 9, 20], [6, -14, 21]]) { ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u, q * u, 0, TAU); ctx.fill(); }
            }
            ctx.globalAlpha = 1;
            if (Math.random() < 0.8) spray({ x: b.left + rnd(0, b.width), y: b.top - 10 }, 3, { color: ["#bfe8ff", "#7fd4ff"], shape: "drop", angle: Math.PI * 0.62, spread: 0.1, speed: [300, 480], size: [2, 3], g: 200, life: [0.3, 0.55] });
        } });
        await hold(1.8);
    });
    // Giant Clam: your letters tumble down into its shell, and it snaps shut
    D("m-clam", async c => {
        const ghosts = letterGhosts(c.cells), b = board(), o = { x: b.left + b.width / 2, y: b.bottom + 24 };
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1; drawOyster(ctx, o.x, o.y, 54 * Spells.unit(), k < 0.65 ? 1 : Math.max(0, 1 - (k - 0.65) * 8)); ctx.globalAlpha = 1; } });
        await leave(ghosts, "suck", { to: o, color: "#fff0f6", stagger: 110 });
        await hold(0.5);
        FX.shake(7, 250);
        spray(o, 14, { color: ["#fff6ee", "#f4c7d6"], shape: "bubble", speed: [60, 170], size: [3, 6], g: -80, life: [0.5, 0.9] });
        await hold(0.6);
    });
    // Siren Song: her voice crosses the water to your board in slow rings of notes
    D("m-siren", async c => {
        const a = from(c), b = boardMid(), s = 7 * Spells.unit();
        for (let i = 0; i < 5; i++) setTimeout(async () => {
            const to = { x: b.x + rnd(-90, 90), y: b.y + rnd(-90, 90) };
            await lob(a, to, { life: 0.9, height: 70, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => {
                const w = x + Math.sin(k * 14) * 4;
                ctx.fillStyle = "#ffd6f2"; ctx.strokeStyle = "#ffd6f2"; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.ellipse(w, y, s, s * 0.75, -0.4, 0, TAU); ctx.fill();
                ctx.beginPath(); ctx.moveTo(w + s * 0.85, y); ctx.lineTo(w + s * 0.85, y - s * 2.6); ctx.quadraticCurveTo(w + s * 2, y - s * 1.8, w + s * 1.6, y - s); ctx.stroke();
            } });
            ring(to, { color: "#f0a8e0", r: 90, width: 3, life: 0.6 });
        }, still() ? 0 : i * 200);
        await hold(1.9);
    });

    // =========================================================================================
    // The Sunken Dunes: the Great Sandworm
    // =========================================================================================
    // Sand Tornado: the sand lifts off the board and winds itself into the funnel
    D("m-tornado", async c => {
        const b = board(), p = boardMid();
        add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.lineCap = "round";
            for (let i = 0; i < 22; i++) {
                const q = (i / 22 + k * 1.7) % 1, a = i * 2.4 + k * 13, r = b.width * 0.62 * (1 - ease(k)) * (0.35 + q * 0.65);
                ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85; ctx.strokeStyle = SAND[i % SAND.length]; ctx.lineWidth = 2 + q * 4;
                ctx.beginPath(); ctx.ellipse(p.x, p.y + (q - 0.5) * 50, r, r * 0.42, 0, a, a + 0.9); ctx.stroke();
            }
            ctx.globalAlpha = 1;
        } });
        await hold(0.7);
        FX.shake(6, 300);
        spray(p, 40, { color: SAND, shape: "crumb", speed: [120, 320], size: [1.5, 3.5], g: 160, life: [0.4, 0.9] });
        await hold(0.6);
    });
    // Tremor Sense: rings run through the sand under your board, listening
    D("m-tremor", async c => {
        const b = board(), p = { x: b.left + b.width / 2, y: b.bottom - 10 };
        for (let i = 0; i < 4; i++) setTimeout(() => {
            add({ life: 0.8, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#f2c24e"; ctx.lineWidth = 7 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, ease(k) * b.width * 0.8, ease(k) * b.width * 0.22, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } });
            spray(p, 14, { color: SAND, shape: "crumb", angle: -Math.PI / 2, spread: 1.3, speed: [80, 200], size: [1.5, 3], g: 600, life: [0.4, 0.7], jitter: b.width / 3 });
            FX.shake(3 + i * 2, 160);
        }, still() ? 0 : i * 320);
        await hold(1.7);
    });
    // the worm's maw bursts up out of the square it heard, gapes, and snaps shut
    D("breach", async c => {
        const p = c.cells.length ? pts(c)[0] : boardMid(), s = 62 * Spells.unit();
        const disc = (ctx: CanvasRenderingContext2D, r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, Math.max(0, r), 0, TAU); ctx.fill(); };
        add({ life: 1.1, draw(ctx: CanvasRenderingContext2D, k: number) {
            const up = Math.sin(Math.min(1, k * 3.2) * Math.PI / 2) * (1 + Math.sin(Math.min(1, k * 3.2) * Math.PI) * 0.22);
            const shut = k < 0.5 ? 0 : Math.min(1, (k - 0.5) * 7), R = s * up * (k > 0.74 ? 1 - (k - 0.74) / 0.26 : 1);
            if (R <= 1) return;
            ctx.save(); ctx.translate(p.x, p.y);
            ctx.fillStyle = "#a8702e"; ctx.beginPath(); ctx.ellipse(0, R * 0.78, R * 1.7, R * 0.52, 0, 0, TAU); ctx.fill();
            ctx.rotate(shut * 0.5 - k * 0.4);
            for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * TAU / 12); ctx.translate(R, 0); ctx.fillStyle = i % 2 ? "#c4621e" : "#e08a34"; ctx.strokeStyle = "#3a1c0a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.3, R * 0.27, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
            disc(ctx, R * 1.04, "#d9742a"); disc(ctx, R * 0.86, "#6a1c10"); disc(ctx, R * 0.56, "#3a0c08");
            if (shut < 1) disc(ctx, R * 0.24 * (1 - shut), "#ffd35a");
            ctx.fillStyle = "#fff4dc"; ctx.strokeStyle = "#5a2c10"; ctx.lineWidth = 1.5;
            [[10, 0.86, 0.34, 0.62, 0.2], [7, 0.52, 0.24, 0.34, 0.24]].forEach(([n, rim, len, bite, w], ring) => {
                for (let i = 0; i < n; i++) {
                    const a = i * TAU / n + ring * 0.3, tip = R * (rim - len - (bite - len) * shut);
                    ctx.beginPath(); ctx.moveTo(Math.cos(a - w) * R * rim, Math.sin(a - w) * R * rim); ctx.lineTo(Math.cos(a) * Math.max(0, tip), Math.sin(a) * Math.max(0, tip)); ctx.lineTo(Math.cos(a + w) * R * rim, Math.sin(a + w) * R * rim); ctx.closePath(); ctx.fill(); ctx.stroke();
                }
            });
            ctx.restore();
        } });
        spray(p, 46, { color: SAND, shape: "crumb", speed: [140, 420], size: [2, 4.5], g: 700, life: [0.5, 1] });
        ring(p, { color: "#e8a24a", r: s * 3, width: 9, life: 0.5 });
        await hold(0.6);
        FX.shake(9, 220);
        spray(p, 22, { color: SAND, shape: "crumb", speed: [90, 260], size: [2, 3.5], g: 700, life: [0.4, 0.8] });
        await hold(0.6);
    });
    // Excavation: the sand pours over your letters
    D("m-excavate", async c => {
        const b = board();
        for (let i = 0; i < 20; i++) setTimeout(() => spray({ x: b.left + rnd(0, b.width), y: b.top - 14 }, 10, { color: SAND, shape: "dot", angle: Math.PI / 2, spread: 0.2, speed: [220, 420], size: [1.5, 3], g: 500, life: [0.5, 0.9] }), still() ? 0 : i * 45);
        await hold(1.5);
    });
    // The Pharaoh's Scales: a golden light draws a line down the middle of your board
    D("m-scales", async c => {
        const b = board(), x = b.left + b.width / 2;
        add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k: number) {
            const y = lerp(b.top - 60, b.bottom + 20, ease(Math.min(1, k * 1.8)));
            ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
            const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, "rgba(242,194,78,0)"); g.addColorStop(0.5, "rgba(255,240,180,.95)"); g.addColorStop(1, "rgba(242,194,78,0)");
            ctx.fillStyle = g; ctx.fillRect(x - 26, b.top - 60, 52, y - b.top + 60);
            ctx.globalAlpha = 1;
            if (k < 0.55 && Math.random() < 0.8) spray({ x, y }, 3, { color: ["#ffe08a", "#fff6d0"], shape: "star", speed: [60, 200], size: [2, 4], g: 100, life: [0.3, 0.7] });
        } });
        await hold(1.5);
    });
    // Sand Dive: sand pours over your board and the worm arcs through it, swallowing letters
    D("m-sanddive", async c => {
        const ghosts = letterGhosts(c.cells), b = board();
        spray({ x: b.left + b.width / 2, y: b.top - 30 }, 80, { color: SAND, shape: "dot", angle: Math.PI / 2, spread: 0.4, speed: [100, 260], size: [1.5, 3.5], g: 600, life: [0.6, 1.1], jitter: b.width / 2 });
        await hold(0.5);
        const ps = pts(c).sort((p, q) => p.x - q.x);
        const path = [];
        add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const x = lerp(b.left - 30, b.right + 30, k), y = b.top + b.height / 2 + Math.sin(k * Math.PI * 3) * b.height * 0.3;
            path.push([x, y]); if (path.length > 30) path.shift();
            mound(ctx, path, "#b8894a", k);
        } });
        ps.forEach((p, i: number) => setTimeout(() => { spray(p, 10, { color: SAND, shape: "crumb", angle: -Math.PI / 2, spread: 0.7, speed: [120, 260], size: [2, 3.5], g: 700, life: [0.4, 0.7] }); if (ghosts[i]) leave([ghosts[i]], "blow"); }, still() ? 0 : 150 + i * 220));
        await hold(1.3);
    });
    // Sand Ball: nobody broke it, so it rolls off to the boss's board and bursts into five letters there
    D("m-sandball", async c => {
        const a = boardMid(), to = bossBoard() ? mid(bossBoard()) : from(c);
        await lob(a, to, { life: 0.8, height: 120, drawFn: (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => {
            const g = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, 22); g.addColorStop(0, "#f2d39a"); g.addColorStop(1, "#a87a3c");
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.fill();
            ctx.strokeStyle = "rgba(90,60,20,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14, k * 20, k * 20 + 2); ctx.stroke();
        } });
        ring(to, { color: "#e0b872", r: 90, width: 8 });
        spray(to, 40, { color: SAND, shape: "crumb", speed: [120, 320], size: [2, 4], g: 500, life: [0.5, 0.9] });
        await hold(0.6);
    });
    // Sinkhole: the sand at one square starts to turn and fall away, cracks running out from it
    D("m-sinkhole", async c => {
        const key = F().sinkCenter, el = key ? idEls([key])[0] : null, p = el ? mid(el) : boardMid();
        vortex(p, { color: "#a87a3c", r: 70, life: 1.6, arms: 4 });
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.strokeStyle = "#5a3e1c"; ctx.lineWidth = 2; ctx.globalAlpha = 1 - k * 0.6;
            for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, r = 70 * ease(Math.min(1, k * 2)); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * r * 0.5 + 6, p.y + Math.sin(a) * r * 0.5); ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); ctx.stroke(); }
        } });
        spray(p, 30, { color: SAND, shape: "dot", speed: [60, 140], size: [1.5, 3], g: 0, drag: 2, life: [0.6, 1.2], jitter: 40 });
        await hold(1.6);
    });

    // =========================================================================================
    // The Lava Cave: the Lava Beast
    // =========================================================================================
    // Lava Columns: lava pours from the top of the board down two columns, glowing and dripping
    D("m-lavacols", async c => {
        const b = board(), cols = [...(F().lava || [])];
        for (const col of cols) {
            const el = cellAt(0, col), r = el ? rect(el) : b, x = r.left + r.width / 2, w = r.width * 0.8;
            add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
                const y = lerp(b.top - 30, b.bottom, ease(Math.min(1, k * 1.6)));
                const g = ctx.createLinearGradient(0, b.top, 0, y); g.addColorStop(0, "#ffe08a"); g.addColorStop(0.4, "#ff8a1f"); g.addColorStop(1, "#d93a12");
                ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 0.85; ctx.fillStyle = g;
                ctx.beginPath(); ctx.moveTo(x - w / 2, b.top - 30);
                for (let yy = b.top - 30; yy <= y; yy += 10) ctx.lineTo(x - w / 2 + Math.sin(yy * 0.08 + t * 6) * 3, yy);
                ctx.lineTo(x, y + 14);
                for (let yy = y; yy >= b.top - 30; yy -= 10) ctx.lineTo(x + w / 2 + Math.sin(yy * 0.08 + t * 6 + 1) * 3, yy);
                ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
                K.haloAt(ctx, x, y, w, "#ff6a1f", 0.6);
                for (let i = 0; i < 4; i++) {                                // crusts of rock riding down inside the pour
                    const ry = b.top - 30 + ((t * 330 + i * (y - b.top + 30) / 4 + i * 17) % Math.max(1, y - b.top + 30)), rx = x + Math.sin(i * 2.4) * w * 0.24, s = w * (0.1 + (i % 2) * 0.05);
                    ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 0.95; ctx.fillStyle = "#6a1c08"; ctx.strokeStyle = "#ffb52e"; ctx.lineWidth = 1.5;
                    ctx.beginPath(); for (let n = 0; n < 6; n++) { const an = n / 6 * TAU + i, rr = s * (0.8 + ((n * 7 + i) % 3) * 0.22); n ? ctx.lineTo(rx + Math.cos(an) * rr, ry + Math.sin(an) * rr * 1.3) : ctx.moveTo(rx + Math.cos(an) * rr, ry + Math.sin(an) * rr * 1.3); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
                }
                if (Math.random() < 0.5) spray({ x: x + rnd(-w / 2, w / 2), y }, 1, { color: LAVA, shape: "ember", speed: [60, 160], angle: Math.PI / 2, spread: 0.5, size: [2, 3.5], g: 500, life: [0.4, 0.7] });
            } });
            await hold(0.25);
        }
        await hold(1.4);
    });
    // Rising Heat: the air above the board ripples and glows from the bottom up
    D("m-heatrise", async c => {
        const b = board();
        add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const a = Math.sin(k * Math.PI);
            const g = ctx.createLinearGradient(0, b.bottom, 0, b.top); g.addColorStop(0, `rgba(255,106,31,${0.45 * a})`); g.addColorStop(1, "rgba(255,176,46,0)");
            ctx.fillStyle = g; ctx.fillRect(b.left - 20, b.top - 20, b.width + 40, b.height + 40);
            ctx.strokeStyle = `rgba(255,224,138,${0.35 * a})`; ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) { const y = b.bottom - ((t * 120 + i * b.height / 6) % b.height); ctx.beginPath(); for (let x = b.left; x <= b.right; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.05 + t * 5 + i) * 5); ctx.stroke(); }
        } });
        spray({ x: b.left + b.width / 2, y: b.bottom }, 30, { color: LAVA, shape: "ember", angle: -Math.PI / 2, spread: 0.3, speed: [60, 160], size: [2, 3.5], g: -40, life: [0.8, 1.6], jitter: b.width / 2, delay: 1 });
        await hold(2.2);
    });
    // Molten Letters: four right letters glow red-hot and start to drip
    D("m-molten", async c => {
        const els = cellsOf("#board .cell.molten");
        add({ life: 2.4, draw(ctx: CanvasRenderingContext2D, k: number) {
            for (const el of els) { const r = rect(el); K.haloAt(ctx, r.left + r.width / 2, r.top + r.height / 2, r.width * 0.9, "#ff6a1f", 0.55 * Math.sin(k * Math.PI)); }
        } });
        els.forEach((el: HTMLElement, i: number) => { const r = rect(el); for (let j = 0; j < 3; j++) setTimeout(() => spray({ x: r.left + rnd(r.width * 0.2, r.width * 0.8), y: r.bottom - 2 }, 1, { color: LAVA, shape: "drop", angle: Math.PI / 2, spread: 0.1, speed: [20, 50], size: [2.5, 4], g: 400, life: [0.6, 0.9] }), still() ? 0 : i * 100 + j * 600); });
        await hold(2.4);
    });

    // =========================================================================================
    // The abilities
    // =========================================================================================
    // Root Network: roots run out from your word along every word that crosses it; the letters they reach set like wood
    D("rootnet", async c => {
        const cur = word().map(mid), locked = cellsOf("#board .cell.locked").map(mid);
        const hub = cur.length ? cur[Math.floor(cur.length / 2)] : boardMid();
        locked.forEach((p, i: number) => setTimeout(() => { vine(hub, p, { color: "#6b4a2a", leaf: "#7bbf4a", life: 1.8 }); }, still() ? 0 : i * 40));
        await hold(0.8);
        locked.forEach(p => spray(p, 4, { color: ["#9fd26b", "#ffe9a3"], shape: "star", speed: [30, 90], size: [2, 3.5], g: 0, life: [0.4, 0.8], add: true }));
        await hold(0.8);
    });
    // Acorn Cache: acorns drop into the corners of your board and are buried with a puff of earth
    D("cache", async c => {
        const b = board(), corners = [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]];
        corners.forEach(([x, y], i) => setTimeout(async () => {
            await lob({ x: x + rnd(-120, 120), y: y - 260 }, { x, y }, { life: 0.5, height: 60, drawFn: (ctx: CanvasRenderingContext2D, xx, yy, k: number) => drawAcorn(ctx, xx, yy, 11 * Spells.unit(), k * 6) });
            spray({ x, y }, 12, { color: ["#6b4219", "#8a5a2b", "#3a2410"], shape: "crumb", angle: -Math.PI / 2, spread: 0.9, speed: [80, 200], size: [2, 4], g: 600, life: [0.4, 0.7] });
            ring({ x, y }, { color: "#ffcf6b", r: 40, width: 4, life: 0.5 });
        }, still() ? 0 : i * 120));
        await hold(1.2);
        ring(boardMid(), { color: "#c8681c", r: Math.max(b.width, b.height) * 0.75, width: 6, life: 0.8 });
        await hold(0.6);
    });
    // Hibernate: a winter lullaby: a moon rises over the boss, frosty mist drifts in, Zzz float up
    D("hibernate", async c => {
        const p = portrait() ? mid(portrait()) : mid(c.area);
        add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = Math.sin(k * Math.PI);
            const x = p.x + 60, y = p.y - 70 - k * 20;
            K.haloAt(ctx, x, y, 50, "#cfe6ff", 0.6);
            ctx.fillStyle = "#f4f8ff"; ctx.beginPath(); ctx.arc(x, y, 18, 0, TAU); ctx.fill();
            ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(x + 8, y - 5, 15, 0, TAU); ctx.fill();
            ctx.globalCompositeOperation = "source-over";
        } });
        spray(p, 20, { color: ["#dff1ff", "#ffffff"], shape: "flake", speed: [30, 90], size: [3, 6], g: 30, drag: 1, life: [1.2, 2], jitter: 60, wob: [3, 60] });
        for (let i = 0; i < 4; i++) setTimeout(() => spray({ x: p.x + 20, y: p.y - 20 }, 1, { color: "#9fc6e8", shape: "text", text: ["Z"], angle: -Math.PI / 3, spread: 0.2, speed: [40, 60], size: [16 + i * 6, 16 + i * 6], g: -20, life: [1.2, 1.2] }), still() ? 0 : i * 350);
        await hold(2.2);
    });
    // Sapling: a seed drops into your word and a little sapling sprouts out of it, leaf by leaf
    D("sapling", async c => {
        const cells = word().map(rect), r = cells.length ? cells[Math.floor(cells.length / 2)] : board(), x = r.left + r.width / 2, y = r.top + r.height * 0.8;
        await lob({ x, y: y - 220 }, { x, y }, { life: 0.4, height: 20, drawFn: (ctx: CanvasRenderingContext2D, xx, yy) => { ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(xx, yy, 4, 6, 0.4, 0, TAU); ctx.fill(); } });
        spray({ x, y }, 8, { color: ["#6b4219", "#8a5a2b"], shape: "crumb", angle: -Math.PI / 2, spread: 0.8, speed: [60, 140], size: [1.5, 3], g: 500, life: [0.3, 0.6] });
        add({ life: 2.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const h = r.height * 1.1 * ease(Math.min(1, k * 1.8)), a = k > 0.85 ? (1 - k) / 0.15 : 1;
            ctx.globalAlpha = a; ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 3; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - h * 0.5, x, y - h); ctx.stroke();
            for (const [q, side] of [[0.45, -1], [0.7, 1], [0.95, -1]]) {
                if (h < r.height * q) continue;
                const ly = y - r.height * q, s = 9 * Math.min(1, (h - r.height * q) / 12 + 0.2);
                ctx.fillStyle = "#7be36b"; ctx.beginPath(); ctx.ellipse(x + side * s, ly, s, s * 0.45, side * -0.5, 0, TAU); ctx.fill();
            }
            ctx.globalAlpha = 1;
        } });
        await hold(2.2);
    });
    // Pearl Diver: pearls dive down through a trail of bubbles into every square that needed the letter
    D("diver", async c => {
        const ps = pts(c);
        ps.forEach((p, i: number) => setTimeout(() => {
            add({ life: 0.5, draw(ctx: CanvasRenderingContext2D, k) { const y = lerp(p.y - 240, p.y, ease(k)); K.haloAt(ctx, p.x, y, 16, "#ffffff", 0.9); ctx.fillStyle = "#f8f4ff"; ctx.beginPath(); ctx.arc(p.x, y, 6, 0, TAU); ctx.fill(); } });
            spray({ x: p.x, y: p.y - 120 }, 6, { color: SEA, shape: "bubble", angle: -Math.PI / 2, spread: 0.4, speed: [30, 80], size: [2, 5], g: -120, life: [0.6, 1] });
            setTimeout(() => { ring(p, { color: "#bfe8ff", r: 36, width: 4, life: 0.45 }); spray(p, 8, { color: SEA, shape: "drop", angle: -Math.PI / 2, spread: 0.9, speed: [80, 180], size: [2, 3], g: 600, life: [0.3, 0.6] }); }, still() ? 0 : 500);
        }, still() ? 0 : i * 130));
        await hold(1.3);
    });
    // Tide Chart: an old sea chart unrolls over the clues, a compass rose spinning in its corner
    D("tidechart", async c => {
        const cl = $(".clues"), r = cl ? rect(cl) : board();
        add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
            const open = ease(Math.min(1, k * 2.5)), a = k > 0.75 ? (1 - k) / 0.25 : 1, w = r.width * open;
            ctx.globalAlpha = 0.35 * a; ctx.fillStyle = "#f3e2b8"; ctx.fillRect(r.left, r.top, w, r.height);
            ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = "#a07a3c"; ctx.lineWidth = 1;
            for (let y = r.top + 20; y < r.bottom; y += 26) { ctx.beginPath(); for (let x = r.left; x < r.left + w; x += 10) ctx.lineTo(x, y + Math.sin(x * 0.06) * 4); ctx.stroke(); }
            const cx = r.right - 36, cy = r.top + 36;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * 6); ctx.fillStyle = "#d9a93a"; ctx.strokeStyle = "#5a3e1c"; ctx.lineWidth = 1.5;
            for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
            ctx.restore(); ctx.globalAlpha = 1;
        } });
        await hold(1.6);
    });
    // Conch Call: a conch sounds beside your board; rings of music roll out of it
    D("conch", async c => {
        const b = board(), p = { x: b.left - 40, y: b.top + b.height / 2 };
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) { ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1; drawShell(ctx, p.x, p.y, 22 * Spells.unit(), -Math.PI / 2 + Math.sin(k * 20) * 0.05); } });
        for (let i = 0; i < 4; i++) setTimeout(() => {
            ring(p, { color: "#ffb0c0", r: b.width * 0.9, width: 5, life: 1 });
            spray(p, 3, { color: ["#ffb0c0", "#fff", "#7fd4ff"], shape: "text", text: ["♪", "♫"], angle: 0, spread: 0.6, speed: [80, 160], size: [16, 22], g: -30, life: [1, 1.4] });
        }, still() ? 0 : i * 300);
        await hold(1.8);
    });
    // Kelp Forest: ribbons of kelp shoot up out of the squares the boss is about to write, and stay swaying
    function drawKelp(ctx: CanvasRenderingContext2D, x: number, base: number, h: number, t: number, grow: number, seed: number) {
        const H = h * grow;
        if (H < 4) return;
        const sway = (u: number) => Math.sin(t * 2.2 + seed + u * 3.4) * h * 0.13 * u;
        ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
        const stem = () => { ctx.beginPath(); ctx.moveTo(x, base); for (let u = 0.1; u <= 1.001; u += 0.1) ctx.lineTo(x + sway(u), base - H * u); };
        stem(); ctx.strokeStyle = "#17402a"; ctx.lineWidth = 7; ctx.stroke();
        for (let i = 1; i <= 6; i++) {                                   // long wavy blades, each off a gas bladder
            const u = i / 6.6, side = i % 2 ? 1 : -1, ox = x + sway(u), oy = base - H * u, len = h * (0.5 - u * 0.17) * grow;
            const wave = (q: number) => Math.sin(t * 3 + seed + i + q * 7) * len * 0.1 * q;
            ctx.beginPath(); ctx.moveTo(ox, oy);
            for (let q = 0.1; q <= 1.001; q += 0.1) ctx.lineTo(ox + side * (len * 0.42 * q + Math.sin(q * 3.1) * len * 0.13) + wave(q), oy - len * q);
            for (let q = 1; q >= -0.001; q -= 0.1) ctx.lineTo(ox + side * (len * 0.42 * q - Math.sin(q * 3.1) * len * 0.1) + wave(q) + side * Math.sin(q * 25) * 1.3, oy - len * q);
            ctx.closePath(); ctx.fillStyle = i % 3 ? "#5b7f24" : "#7d9a2c"; ctx.strokeStyle = "#23360f"; ctx.lineWidth = 1.3; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + side * len * 0.28, oy - len * 0.45, ox + side * len * 0.42 + wave(1), oy - len * 0.95); ctx.strokeStyle = "rgba(214,232,128,.65)"; ctx.lineWidth = 1; ctx.stroke();
            ctx.beginPath(); ctx.ellipse(ox + side * 3.5, oy - 3, 3.6, 5, side * 0.7, 0, TAU); ctx.fillStyle = "#c2b03c"; ctx.strokeStyle = "#4c4410"; ctx.fill(); ctx.stroke();
        }
        stem(); ctx.strokeStyle = "#4e7a2a"; ctx.lineWidth = 3.6; ctx.stroke();
        ctx.restore();
    }
    D("kelp", async c => {
        const kelp = F().boss && F().boss.kelp, els = kelp ? [...kelp].map(k => { const [r, cc] = k.split(",").map(Number); return bossCell(r, cc); }).filter(Boolean) : [];
        els.forEach((el: HTMLElement, i) => setTimeout(() => {
            const r = rect(el), x = r.left + r.width / 2, base = r.bottom + 2, h = Math.max(54, r.height * 3.1), seed = rnd(0, 9);
            add({ life: 2.4, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
                ctx.globalAlpha = k > 0.82 ? (1 - k) / 0.18 : 1;
                for (const [dx, s, o] of [[-r.width * 0.28, 0.66, 2.1], [r.width * 0.3, 0.76, 4.3], [0, 1, 0]]) drawKelp(ctx, x + dx, base, h * s, t, ease(Math.min(1, k * 2.6)), seed + o);
                ctx.globalAlpha = 1;
            } });
            spray({ x, y: base }, 7, { color: SEA, shape: "bubble", angle: -Math.PI / 2, spread: 0.4, speed: [20, 60], size: [2, 4], g: -80, life: [0.6, 1.1] });
        }, still() ? 0 : i * 120));
        await hold(2.2);
    });
    // The boss hacking at the kelp on one square: it thrashes, and torn lengths of kelp drift away
    D("kelpcut", async c => {
        const el = c.cells[0] && c.cells[0].el;
        if (!el) return;
        const r = rect(el), x = r.left + r.width / 2, base = r.bottom + 2, h = Math.max(48, r.height * 2.8), seed = rnd(0, 9);
        add({ life: 3, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            const thrash = (Math.floor(k * 6) !== Math.floor((k - 0.02) * 6) ? 1 : 0) * 3, left = 1 - Math.floor(k * 4) * 0.22;   // shorter after every cut
            ctx.globalAlpha = k > 0.9 ? (1 - k) / 0.1 : 1;
            drawKelp(ctx, x - r.width * 0.2 + thrash, base, h * 0.75, t * 2.4, left, seed + 3);
            drawKelp(ctx, x + r.width * 0.12 - thrash, base, h, t * 2.4, left, seed);
            ctx.strokeStyle = "rgba(235,255,255,.95)"; ctx.lineWidth = 3; const q = (k * 4) % 1;
            if (q < 0.3 && k < 0.97) { const y = base - h * left * 0.55; ctx.beginPath(); ctx.moveTo(x - r.width * 0.8 + q * r.width * 4, y - 10 + q * 40); ctx.lineTo(x - r.width * 0.5 + q * r.width * 4, y - 4 + q * 40); ctx.stroke(); }
            ctx.globalAlpha = 1;
        } });
        for (let i = 1; i <= 3; i++) setTimeout(() => {                    // a cut length floats off, tumbling
            const sx = x + rnd(-8, 8), sy = base - h * (1 - i * 0.22), dir = i % 2 ? 1 : -1, s2 = rnd(0, 9);
            add({ life: 1.1, draw(ctx: CanvasRenderingContext2D, k: number, t: number) { ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(sx + dir * k * 50, sy + k * k * 55); ctx.rotate(dir * k * 2.6); drawKelp(ctx, 0, h * 0.12, h * 0.34, t, 1, s2); ctx.restore(); ctx.globalAlpha = 1; } });
            spray({ x: sx, y: sy }, 6, { color: SEA, shape: "bubble", speed: [30, 90], size: [2, 3.5], g: -70, life: [0.5, 0.9] });
        }, still() ? 0 : i * 680);
        await hold(3);
    });
    // Sand Clock: an hourglass appears over the boss and the sand starts to run slow and gold
    D("sandclock", async c => {
        const p = portrait() ? mid(portrait()) : mid(c.area), at = { x: p.x, y: p.y - 80 };
        add({ life: 2.4, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalAlpha = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
            K.haloAt(ctx, at.x, at.y, 60, "#f6d48f", 0.5);
            ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(k < 0.2 ? (1 - k / 0.2) * Math.PI : 0); drawHourglass(ctx, 0, 0, 26 * Spells.unit(), Math.max(0, (k - 0.2) / 0.8)); ctx.restore();
            ctx.globalAlpha = 1;
        } });
        spray(at, 20, { color: ["#f6d48f", "#fff4c0"], shape: "star", speed: [40, 120], size: [2, 3.5], g: 0, life: [0.6, 1.2], add: true, delay: 0.6 });
        await hold(2.4);
    });
    // Oasis: spring water wells up where the attack hit, palm fronds shade the board, the letters come back with a ripple
    D("oasis", async c => {
        const ps = spots(c, () => [boardMid()]), b = board();
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
            const grow = ease(Math.min(1, k * 3)), a = k > 0.75 ? (1 - k) / 0.25 : 1, y = b.bottom - b.height * 0.04, x = b.left + b.width / 2, w = b.width * 0.46 * grow;
            ctx.globalAlpha = 0.9 * a;
            ctx.fillStyle = "#d8b06a"; ctx.beginPath(); ctx.ellipse(x, y + 4, w * 1.12, w * 0.2, 0, 0, TAU); ctx.fill();
            const g = ctx.createLinearGradient(0, y - w * 0.16, 0, y + w * 0.16); g.addColorStop(0, "#a8ecf2"); g.addColorStop(1, "#1f86b8");
            ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.15, 0, 0, TAU); ctx.fill();
            ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x + (i - 1) * w * 0.4, y + (i % 2) * 5 - 3, w * 0.2 * ((k * 2 + i * 0.3) % 1), w * 0.035 * ((k * 2 + i * 0.3) % 1), 0, 0, TAU); ctx.stroke(); }
            for (const side of [-1, 1]) {
                const bx = x + side * w * 1.04, h = b.height * 0.34 * grow, tx = bx + side * h * 0.18, ty = y - h;
                ctx.strokeStyle = "#7a5228"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx - side * h * 0.08, y - h * 0.55, tx, ty); ctx.stroke();
                for (let i = 0; i < 6; i++) {
                    const q = -Math.PI / 2 + (i - 2.5) * 0.62 + Math.sin(k * 9 + i) * 0.05, len = h * 0.62 * grow, ex = tx + Math.cos(q) * len, ey = ty + Math.sin(q) * len * 0.6 + len * 0.28;
                    ctx.fillStyle = i % 2 ? "#2f8f4a" : "#57b866"; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - len * 0.32, ex, ey); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - len * 0.04, tx, ty); ctx.fill();
                }
            }
            ctx.globalAlpha = 1;
        } });
        spray({ x: b.left + b.width / 2, y: b.top - 10 }, 14, { color: ["#2f8f4a", "#4fb36a", "#7be36b"], shape: "leaf", angle: Math.PI / 2, spread: 1.2, speed: [60, 160], size: [8, 14], g: 120, drag: 1.2, life: [1, 1.6], wob: [3, 80] });
        ps.forEach((p, i: number) => setTimeout(() => {
            for (let j = 0; j < 3; j++) setTimeout(() => ring(p, { color: "#7fd4ff", r: 34 + j * 10, width: 3, life: 0.6 }), still() ? 0 : j * 140);
            spray(p, 8, { color: SEA, shape: "drop", angle: -Math.PI / 2, spread: 0.5, speed: [100, 200], size: [2, 3.5], g: 700, life: [0.4, 0.7] });
        }, still() ? 0 : i * 90));
        await hold(1.4);
    });
    // Tumbleweed: a tumbleweed bounces along the boss's fullest row and blows its letters away
    D("tumble", async c => {
        const ghosts = letterGhosts(c.cells), ps = pts(c).sort((p, q) => p.x - q.x), area = rect(c.area);
        const y = ps.length ? ps[0].y : area.top + area.height / 2, s = ps.length ? rect(c.cells[0].el).height * 0.45 : 16;
        add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const x = lerp(area.left - 40, area.right + 40, k), bounce = Math.abs(Math.sin(k * Math.PI * 4)) * s;
            drawTumbleweed(ctx, x, y - bounce, s, k * 16);
            if (Math.random() < 0.5) spray({ x, y: y + s * 0.6 }, 2, { color: SAND, shape: "dot", angle: Math.PI, spread: 0.6, speed: [40, 120], size: [1.5, 3], g: 100, life: [0.4, 0.8] });
        } });
        ghosts.forEach((gh, i: number) => setTimeout(() => leave([gh], "blow"), still() ? 0 : 1200 * (i + 0.5) / Math.max(1, ghosts.length)));
        await hold(1.4);
    });
    // Sun Bake: the sun beats down on your word: its right letters set hard and gold, its wrong ones crack and crumble
    D("bake", async c => {
        const cells = word().map(rect), ghosts = letterGhosts(c.cells);
        if (cells.length) {
            const l = Math.min(...cells.map(r => r.left)), r = Math.max(...cells.map(r => r.right)), t = Math.min(...cells.map(r => r.top)), bt = Math.max(...cells.map(r => r.bottom));
            const sun = { x: (l + r) / 2, y: t - 140 };
            add({ life: 1.6, draw(ctx: CanvasRenderingContext2D, k: number) {
                const a = Math.sin(k * Math.PI);
                K.haloAt(ctx, sun.x, sun.y, 60, "#ffcf3f", a);
                ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.25 * a; ctx.fillStyle = "#ffe08a";
                ctx.beginPath(); ctx.moveTo(sun.x - 20, sun.y); ctx.lineTo(sun.x + 20, sun.y); ctx.lineTo(r + 10, bt); ctx.lineTo(l - 10, bt); ctx.closePath(); ctx.fill();
                ctx.globalAlpha = 0.3 * a; ctx.fillRect(l - 4, t - 4, r - l + 8, bt - t + 8);
            } });
        }
        await hold(0.6);
        leave(ghosts, "smear");
        pts(c).forEach(p => spray(p, 10, { color: ["#c9974f", "#e0b872", "#8a5a2b"], shape: "crumb", speed: [60, 160], size: [2, 3.5], g: 600, life: [0.4, 0.7] }));
        await hold(1);
    });
    // Magma Core: a molten core lights up under your board and starts to pulse
    D("core", async c => {
        const b = board(), p = boardMid(), R = Math.max(b.width, b.height) * 0.7;
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) { ctx.globalAlpha = Math.sin(k * Math.PI) * (0.7 + Math.sin(t * 10) * 0.3); K.haloAt(ctx, p.x, p.y, R, "#ff6a1f", 0.45); ctx.globalAlpha = 1; } });
        for (let i = 0; i < 3; i++) setTimeout(() => ring(p, { color: "#ff8a1f", r: R, width: 7, life: 0.8 }), still() ? 0 : i * 500);
        spray({ x: p.x, y: b.bottom }, 24, { color: LAVA, shape: "ember", angle: -Math.PI / 2, spread: 0.5, speed: [80, 200], size: [2, 4], g: -30, life: [0.7, 1.3], jitter: b.width / 2 });
        await hold(2);
    });
    // Ember Trail: a ring of embers runs round your board and stays hot
    D("embers", async c => {
        const b = board();
        add({ life: 1.4, draw(ctx: CanvasRenderingContext2D, k) {
            const per = 2 * (b.width + b.height), d = per * ease(k);
            const at = (d2: number) => { let q = d2 % per; if (q < b.width) return [b.left + q, b.top]; q -= b.width; if (q < b.height) return [b.right, b.top + q]; q -= b.height; if (q < b.width) return [b.right - q, b.bottom]; q -= b.width; return [b.left, b.bottom - q]; };
            for (let i = 0; i < 24; i++) { const [x, y] = at(d - i * 8); K.haloAt(ctx, x, y, 30 - i, "#ff8a2a", 0.9 - i * 0.035); if (i % 3 === 0) { ctx.fillStyle = "#ffe9a0"; ctx.beginPath(); ctx.arc(x + Math.sin(i * 7 + d * 0.1) * 6, y + Math.cos(i * 5 + d * 0.1) * 6, Math.max(1, 6 - i * 0.22), 0, TAU); ctx.fill(); } }
            if (Math.random() < 0.8) { const [x, y] = at(d); spray({ x, y }, 2, { color: LAVA, shape: "ember", speed: [30, 90], size: [1.5, 3], g: -40, life: [0.4, 0.8] }); }
        } });
        await hold(1.4);
    });
    // Vent: your combo blasts out as a jet of steam onto the boss's board, scalding letters off it
    D("vent", async c => {
        const ghosts = letterGhosts(c.cells), a = boardMid(), to = mid(c.area), ang = Math.atan2(to.y - a.y, to.x - a.x);
        spray(a, 50, { color: ["rgba(255,255,255,.85)", "rgba(230,230,240,.7)", "#ffd9a8"], shape: "glow", angle: ang, spread: 0.18, speed: [500, 900], size: [8, 18], g: -40, drag: 0.6, life: [0.6, 1], grow: 1.5 });
        await hold(0.45);
        ring(to, { color: "#ffb02e", r: 120, width: 8 });
        await leave(ghosts, "burn", { stagger: 40 });
    });
    // Lava Lamp: blobs of wax swell up off the board, drift, and drop into the squares they belong in
    D("lamp", async c => {
        const b = board(), homes = cellsOf("#board .cell.waxed").map(rect);
        const blobs = Array.from({ length: Math.max(6, homes.length) }, (_, i) => ({ x: b.left + rnd(0.08, 0.92) * b.width, y: b.top + rnd(0.7, 1) * b.height, top: b.top + rnd(0.05, 0.4) * b.height, home: homes[i], r: rnd(13, 22), phase: rnd(0, TAU) }));
        add({ life: 2, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
            blobs.forEach((q, i) => {
                const up = ease(Math.min(1, k * 1.7)), down = ease(Math.max(0, (k - 0.6) / 0.4));
                let x = q.x + Math.sin(t * 2.6 + q.phase) * 14, y = lerp(q.y, q.top, up);
                if (q.home) { x = lerp(x, q.home.left + q.home.width / 2, down); y = lerp(y, q.home.top + q.home.height / 2, down); }
                const size = q.r * (q.home ? 1 : 1 - down), squash = 1 + Math.sin(t * 7 + q.phase) * 0.16;
                if (size < 1) return;
                K.haloAt(ctx, x, y, size * 2, i % 2 ? "#ff6a8a" : "#ffb02e", 0.45);
                ctx.fillStyle = i % 2 ? "#ff7a5f" : "#ffc03e"; ctx.beginPath(); ctx.ellipse(x, y, size / squash, size * squash, 0, 0, TAU); ctx.fill();
                ctx.fillStyle = "rgba(255,246,200,.85)"; ctx.beginPath(); ctx.ellipse(x - size * 0.3, y - size * 0.35, size * 0.24, size * 0.16, -0.6, 0, TAU); ctx.fill();
            });
        } });
        await hold(1.9);
        homes.forEach(r => spray({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 8, { color: ["#ffd03e", "#ff9a5a"], shape: "dot", speed: [40, 140], size: [2, 4], g: 160, life: [0.3, 0.6] }));
        await hold(0.4);
    });
    // ---- the secret bosses' second set of moves ----
    // (one thing thrown from the boss to each spot, then what it does when it gets there)
    async function volley(c, spots, draw, hit, { gap = 120, life = 0.5, height = 130 } = {}) {
        const a = from(c);
        await Promise.all(spots.map((p, i: number) => new Promise<void>(done => setTimeout(async () => {
            await lob(a, p, { life, height, drawFn: draw });
            hit(p, i);
            done();
        }, still() ? 0 : i * gap))));
    }
    const marked = (c, cls: string) => { const els = [...document.querySelectorAll("#board .cell." + cls)]; return els.length ? els.map(mid) : spots(c, () => [boardMid()]); };
    const burst = (p, colors: string[], shape: string, n = 14, g = 300) => spray(p, n, { color: colors, shape, speed: [60, 220], size: [2.5, 5], g, life: [0.4, 0.8] });
    const acornAt = (s: number, spin: number) => (ctx: CanvasRenderingContext2D, x, y, k: number) => drawAcorn(ctx, x, y, s * Spells.unit(), k * spin);

    // Winter Stash: acorns come down on your letters and the leaves heap over them
    D("m-stash", async c => {
        await volley(c, marked(c, "buried"), acornAt(11, 7), p => { burst(p, WOOD, "leaf", 22, 200); ring(p, { color: "#8a5a2b", r: 38, width: 6, life: 0.4 }); });
        await hold(0.6);
    });
    // Splinters: shards of bark fan out of the squirrel and stick all over your board
    D("m-splinter", async c => {
        const a = from(c), b = board();
        const ps = Array.from({ length: 9 }, () => ({ x: b.left + rnd(10, b.width - 10), y: b.top + rnd(10, b.height - 10) }));
        await volley(c, ps, (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - a.y, x - a.x) + Math.sin(k * 20) * 0.15); ctx.fillStyle = "#c8934f"; ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-18, -4); ctx.lineTo(-8, 0); ctx.lineTo(-20, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); },
            p => burst(p, ["#c8934f", "#8a5a2b"], "crumb", 8, 500), { gap: 45, life: 0.32, height: 40 });
        FX.shake(7, 320);
        await hold(0.7);
    });
    // Shell Game: walnut shells slide round one another over the squares that trade letters
    D("m-shellgame", async c => {
        const ps = spots(c, () => [boardMid()]), s = 17 * Spells.unit();
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
            ps.forEach((p, i: number) => {
                const q = ps[i % 2 ? i - 1 : Math.min(i + 1, ps.length - 1)], w = Math.max(0, Math.min(1, (k - 0.2) / 0.55)), e = ease(w);
                const x = lerp(p.x, q.x, e), y = lerp(p.y, q.y, e) + Math.sin(w * Math.PI) * (i % 2 ? 36 : -36);
                ctx.globalAlpha = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
                ctx.fillStyle = "#a8713a"; ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.8, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x - s * 0.6, y - s * 0.25); ctx.quadraticCurveTo(x, y - s, x + s * 0.6, y - s * 0.25); ctx.stroke();
                ctx.globalAlpha = 1;
            });
        } });
        await hold(1.6);
    });
    // Nibbled Clues: crumbs fly off each clue as something works its way down the list
    D("m-nibble", async c => {
        const lines = [...document.querySelectorAll(".clues li")].slice(0, 10).map(mid);
        lines.forEach((p, i) => setTimeout(() => { for (const dx of [-40, 10, 55]) burst({ x: (p as any).x + dx, y: (p as any).y }, ["#fff6dc", "#c8934f", "#8a5a2b"], "crumb", 6, 520); }, still() ? 0 : i * 110));
        await volley(c, lines.slice(0, 3), acornAt(7, 12), () => {}, { gap: 260 });
        await hold(0.9);
    });
    // Maelstrom: a spiral of foam drags itself round the edge of your board
    D("m-maelstrom", async c => {
        const b = board(), p = boardMid(), r = b.width * 0.52;
        vortex(p, { color: "#7fd4ff", r, life: 1.7 });
        add({ life: 1.5, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.strokeStyle = "rgba(230,250,255,.85)"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.globalAlpha = Math.sin(k * Math.PI);
            for (let i = 0; i < 4; i++) { const a = k * 7 + i * TAU / 4; ctx.beginPath(); ctx.arc(p.x, p.y, r, a, a + 0.8); ctx.stroke(); }
            ctx.globalAlpha = 1;
        } });
        const ghosts = letterGhosts(c.cells);
        await hold(0.3);
        await leave(ghosts, "wash", { stagger: 30 });
        await hold(0.7);
    });
    // Undertow: an iron anchor drops through your board on its chain, silt thrown up where it lands
    D("m-undertow", async c => {
        const b = board(), p = { x: b.left + b.width / 2, y: b.top + b.height * 0.6 }, s = 34 * Spells.unit();
        add({ life: 1.8, draw(ctx: CanvasRenderingContext2D, k: number) {
            const drop = Math.min(1, k / 0.35), y = lerp(b.top - 220, p.y, drop * drop);
            ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
            ctx.strokeStyle = "#8aa0b4"; ctx.lineWidth = 3; for (let q = y - s * 1.3; q > y - 260; q -= 11) { ctx.beginPath(); ctx.ellipse(p.x, q, 3.5, 6.5, 0, 0, TAU); ctx.stroke(); }
            ctx.strokeStyle = "#35465a"; ctx.lineWidth = 8; ctx.lineCap = "round";
            ctx.beginPath(); ctx.arc(p.x, y - s * 1.1, s * 0.2, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(p.x, y - s * 0.9); ctx.lineTo(p.x, y + s * 0.6); ctx.moveTo(p.x - s * 0.55, y - s * 0.55); ctx.lineTo(p.x + s * 0.55, y - s * 0.55); ctx.stroke();
            ctx.beginPath(); ctx.arc(p.x, y - s * 0.15, s * 0.8, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
            ctx.globalAlpha = 1;
        } });
        await hold(0.62);
        FX.shake(10, 380);
        ring(p, { color: "#bfe8ff", r: b.width * 0.5, width: 8, life: 0.6 });
        spray(p, 36, { color: SEA, shape: "bubble", speed: [60, 220], angle: -Math.PI / 2, spread: 1.4, size: [3, 8], g: -160, life: [0.8, 1.4] });
        await hold(1.2);
    });
    // Drowned Words: a column of water falls on each word and takes a letter down with it
    D("m-drown", async c => {
        const ghosts = letterGhosts(c.cells), ps = spots(c, () => [boardMid()]);
        ps.forEach((p, i: number) => setTimeout(() => {
            add({ life: 0.7, draw(ctx: CanvasRenderingContext2D, k: number) {
                const w = 15 * Math.sin(k * Math.PI) + 2, g = ctx.createLinearGradient(0, p.y - 240, 0, p.y);
                g.addColorStop(0, "rgba(60,150,210,0)"); g.addColorStop(1, "rgba(140,220,250,.85)");
                ctx.fillStyle = g; ctx.fillRect(p.x - w, p.y - 240, w * 2, 240);
            } });
            setTimeout(() => { burst(p, SEA, "bubble", 16, 380); if (ghosts[i]) leave([ghosts[i]], "wash"); }, still() ? 0 : 280);
        }, still() ? 0 : i * 280));
        await hold(1.6);
    });
    // Quicksand: the whole board softens: sand pours in from above and rings spread where it settles
    D("m-quicksand", async c => {
        const b = board();
        for (let i = 0; i < 16; i++) setTimeout(() => spray({ x: b.left + rnd(0, b.width), y: b.top - 8 }, 12, { color: SAND, shape: "crumb", angle: Math.PI / 2, spread: 0.18, speed: [180, 360], size: [2, 3.5], g: 520, life: [0.6, 1.1] }), still() ? 0 : i * 70);
        for (let i = 0; i < 3; i++) setTimeout(() => ring(boardMid(), { color: "#c9974f", r: b.width * 0.55, width: 10, life: 0.8 }), still() ? 0 : 350 + i * 260);
        await hold(1.5);
    });
    // The Hourglass: a great glass drops in over the board, turns itself over and starts to run
    D("m-hourglass", async c => {
        const p = boardMid(), s = 52 * Spells.unit();
        add({ life: 1.9, draw(ctx: CanvasRenderingContext2D, k: number) {
            const turn = Math.max(0, Math.min(1, (k - 0.25) / 0.25));
            ctx.save(); ctx.globalAlpha = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1;
            ctx.translate(p.x, p.y); ctx.rotate((1 - ease(turn)) * Math.PI);
            drawHourglass(ctx, 0, 0, s, Math.max(0, (k - 0.5) * 1.6));
            ctx.restore();
        } });
        await hold(0.9);
        ring(p, { color: "#f2c66b", r: s * 2.4, width: 6, life: 0.6 });
        await hold(1);
    });
    // Mummy Wraps: strips of linen whip across to your clues and wind round them
    D("m-wraps", async c => {
        const lines = [...document.querySelectorAll(".clues li.wrapped")].map(el => el.getBoundingClientRect()), a = from(c);
        (lines.length ? lines : [board()]).forEach((r, i) => add({ life: 1.3 + i * 0.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            const out = Math.min(1, k * 2.2), y = r.top + r.height / 2;
            ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
            ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 7; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + r.left) / 2, y - 120, lerp(a.x, r.left + 40, out), lerp(a.y, y, out)); ctx.stroke();
            if (k > 0.42) { const wind = Math.min(1, (k - 0.42) / 0.3); ctx.lineWidth = 4; for (let x = r.left + 40; x < r.left + 40 + (r.width - 50) * wind; x += 22) { ctx.beginPath(); ctx.moveTo(x, r.top + 6); ctx.lineTo(x + 16, r.bottom - 6); ctx.stroke(); } }
            ctx.globalAlpha = 1;
        } }));
        await hold(1.5);
    });
    // Obsidian Crust: globs of lava arc over and set hard and black on the squares
    D("m-crust", async c => {
        await volley(c, marked(c, "crusted"), (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => drawRock(ctx, x, y, 12 * Spells.unit(), k * 9, 1 - k * 0.5),
            p => { burst(p, LAVA, "spark", 16, 400); ring(p, { color: "#3a2a3e", r: 36, width: 8, life: 0.4 }); }, { gap: 160, height: 190 });
        await hold(0.6);
    });
    // False Slag: cooling lumps drop into empty squares and each takes the shape of a letter
    D("m-slag", async c => {
        await volley(c, marked(c, "slagged"), (ctx: CanvasRenderingContext2D, x: number, y: number, k: number) => drawRock(ctx, x, y, 9 * Spells.unit(), -k * 12),
            p => { burst(p, ["#9aa0a8", "#ffb02e"], "crumb", 12, 420); ring(p, { color: "#d9d2c4", r: 30, width: 3, life: 0.5 }); }, { gap: 200, height: 90 });
        await hold(0.7);
    });
    // Long Fuse: a spark races along the word, spitting as it goes
    D("m-fuse", async c => {
        const ps = marked(c, "fusing");
        await volley(c, ps.slice(0, 1), (ctx: CanvasRenderingContext2D, x, y) => K.haloAt(ctx, x, y, 18, "#ffb02e", 1), p => burst(p, LAVA, "spark", 18, 300));
        for (const p of ps) { burst({ x: p.x, y: p.y + 14 }, LAVA, "spark", 10, 260); ring(p, { color: "#ff7a1f", r: 26, width: 3, life: 0.35 }); await hold(0.13); }
        await hold(0.6);
    });

    // Boulder Drop: grit and shadows fall ahead of the rocks
    D("m-boulder", async c => {
        const b = board();
        for (let i = 0; i < 3; i++) setTimeout(() => {
            spray({ x: b.left + rnd(0.15, 0.85) * b.width, y: b.top - 20 }, 16, { color: ["#8d6f60", "#c9ab98", "#57413a"], shape: "crumb", angle: Math.PI / 2, spread: 0.35, speed: [200, 420], size: [2, 5], g: 700, life: [0.5, 0.9] });
        }, still() ? 0 : i * 180);
        await hold(0.7);
        FX.shake(14, 450);
        ring({ x: b.left + b.width / 2, y: b.top + b.height / 2 }, { color: "#c9ab98", r: b.width * 0.55, width: 10, life: 0.55 });
        await hold(0.6);
    });
    // Crystal Prism: shards fly in from the corners and knit together over the board
    D("m-prism", async c => {
        const b = board(), mid = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
        add({ life: 1.2, draw(ctx: CanvasRenderingContext2D, k: number) {
            for (let i = 0; i < 12; i++) {
                const a = i * TAU / 12 + k * 1.4, far = (1 - ease(Math.min(1, k * 1.5))) * b.width * 0.8 + 18;
                ctx.save(); ctx.translate(mid.x + Math.cos(a) * far, mid.y + Math.sin(a) * far); ctx.rotate(a);
                ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; ctx.fillStyle = i % 2 ? "#e0faff" : "#7fd8ff"; ctx.strokeStyle = "#0e5a7a"; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(0, 5); ctx.lineTo(-16, 0); ctx.lineTo(0, -5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
            }
            ctx.globalAlpha = 1;
        } });
        await hold(0.85);
        spray(mid, 30, { color: ["#e0faff", "#7fd8ff"], shape: "star", speed: [100, 300], size: [2, 5], g: 60, life: [0.4, 0.9] });
        await hold(0.5);
    });
    // the line of light from the square you typed in to its opposite
    D("prismbeam", async c => {
        const p = pts(c);
        if (p.length < 2) return;
        add({ life: 0.45, draw(ctx, k: number) {
            ctx.lineCap = "round"; ctx.globalAlpha = 1 - k;
            [["#ff9ad0", -4], ["#fff7b0", 0], ["#8fe8ff", 4]].forEach(([col, off]) => { ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y + off); ctx.lineTo(lerp(p[0].x, p[1].x, ease(Math.min(1, k * 2.4))), lerp(p[0].y, p[1].y, ease(Math.min(1, k * 2.4))) + off); ctx.stroke(); });
            ctx.globalAlpha = 1;
        } });
        await hold(0.35);
        spray(p[1], 10, { color: ["#e0faff", "#7fd8ff"], shape: "star", speed: [50, 160], size: [2, 4], g: 80, life: [0.3, 0.6] });
    });
    // Magma Heart: lava is drawn up out of the board into one beating knot
    D("m-heart", async c => {
        const b = board(), to = { x: b.right - 20, y: b.top + 14 };
        for (let i = 0; i < 22; i++) setTimeout(() => {
            const from = { x: b.left + rnd(0, b.width), y: b.top + rnd(b.height * 0.4, b.height) }, bend = rnd(-70, 70);
            add({ life: 0.7, draw(ctx: CanvasRenderingContext2D, k: number) { const q = ease(k); K.haloAt(ctx, lerp(from.x, to.x, q) + Math.sin(q * Math.PI) * bend, lerp(from.y, to.y, q), 20 * (1 - k * 0.5), i % 2 ? "#ff5a1f" : "#ffb02e", 0.9); } });
        }, still() ? 0 : i * 35);
        await hold(1.3);
        ring(to, { color: "#ff5a1f", r: 90, width: 10, life: 0.5 });
        FX.shake(8, 260);
        await hold(0.4);
    });
    // Fault Line: a glowing crack tears across the middle, and rock flies out of it both ways
    D("m-faultline", async c => {
        const b = board(), y = b.top + b.height / 2, zig = Array.from({ length: 15 }, (_, i) => ({ x: b.left - 20 + i * (b.width + 40) / 14, y: y + (i % 2 ? 9 : -9) + rnd(-5, 5) }));
        add({ life: 1.3, draw(ctx, k: number) {
            const upto = Math.max(2, Math.ceil(Math.min(1, k * 3.4) * zig.length));
            ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
            [["#2a0e06", 20], ["#ff6a1f", 11], ["#fff1b0", 3.5]].forEach(([col, w]) => { ctx.strokeStyle = col; ctx.lineWidth = (w as any) * (1 - Math.max(0, k - 0.5)); ctx.beginPath(); zig.slice(0, upto).forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); });
            ctx.globalAlpha = 1;
        } });
        await hold(0.4);
        FX.shake(18, 520);
        zig.forEach((p, i) => { if (i % 2) spray(p, 6, { color: ["#8d6f60", "#ff8a2a", "#57413a"], shape: "crumb", angle: i % 4 === 1 ? -Math.PI / 2 : Math.PI / 2, spread: 1, speed: [100, 300], size: [2, 5], g: 600, life: [0.4, 0.9] }); });
        await hold(0.8);
    });

}
