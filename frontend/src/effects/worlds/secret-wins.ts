// The wins of the four secret worlds found off the campaign's road. Each is drawn on the effects canvas around the
// board (measured again every frame, so it follows a scroll or a resize), lasts about six seconds and can be skipped.
//   Hollow    the oldest oak wakes: roots climb round the board, glowing toadstools pop open on them, a face opens its
//             eyes in the bark overhead and breathes out a swirl of fireflies
//   Atlantis  the city rises: a marble temple comes up round the board, its lamps light, golden fish circle it, and a
//             great trident drops into the pediment and rings the sea
//   Dunes     the worm breaches: the sand ripples, a vast worm leaps clean over the board and dives, and the sun disc
//             it was guarding rises behind
//   Cave      the forge: the answers run molten, crystals burst up beside the board, beam into a point overhead and
//             forge a star that shatters
export function startWorldSecretWins() {
    const TAU = Math.PI * 2;
    const clamp = (k: number) => Math.max(0, Math.min(1, k));
    const out = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
    const io = (k: number) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    const back = (k: number) => { k = clamp(k) - 1; return 1 + k * k * (2.70158 * k + 1.70158); };
    const span = (t: number, at: number, d: number) => clamp((t - at) / d);
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };

    // The common stage: a shade over everything but the board, the drawing (draw(g, t, m, fade)), the beats
    // ([seconds, what]) and a glow on the board. m: the board now (x, y: its middle; w, h; l, t, r, b; R: half its size)
    async function stage(c, boardEl, { end, shade, beats = [], glow, draw }) {
        if (U.motion() === "still" || !boardEl) return;
        const m = {};
        const measure = () => {
            const q = boardEl.getBoundingClientRect();
            Object.assign(m, { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width || 1, h: q.height || 1, x: q.left + q.width / 2, y: q.top + q.height / 2, R: Math.max(q.width, q.height) / 2 || 1, W: innerWidth, H: innerHeight });
        };
        measure();
        let t = 0, alive = true;
        FX.add({
            fixed: true,
            update(dt) { t += dt; return alive && t < end + 0.1; },
            draw(g: CanvasRenderingContext2D) {
                measure();
                const fade = t > end - 0.6 ? clamp((end - t) / 0.6) : 1;
                g.save();
                g.fillStyle = shade; g.globalAlpha = clamp(t / 0.6) * fade;
                g.beginPath(); g.rect(0, 0, (m as any).W, (m as any).H); g.roundRect((m as any).l - 6, (m as any).t - 6, (m as any).w + 12, (m as any).h + 12, 14); g.fill("evenodd");
                g.globalAlpha = 1;
                draw(g, t, m, fade);
                g.restore();
            }
        });
        c.cleanup(() => { alive = false; });
        if (glow) {
            const own = getComputedStyle(boardEl).boxShadow, under = own && own !== "none" ? ", " + own : "";
            const a = boardEl.animate([{ boxShadow: "0 0 0 0 transparent" + under }, { boxShadow: `0 0 40px 9px ${glow.color}` + under, offset: 0.5 }, { boxShadow: "0 0 0 0 transparent" + under }],
                { duration: glow.d * 1000, delay: glow.at * 1000, easing: "ease-in-out" });
            c.cleanup(() => a.cancel());
        }
        for (const [at, fn] of beats) c.later(() => { measure(); fn(m); }, at * 1000);
        await c.wait(end * 1000);
    }
    // (draw something behind the board: everywhere but over it)
    function behind(g: CanvasRenderingContext2D, m, fn) {
        g.save(); g.beginPath(); g.rect(-50, -50, m.W + 100, m.H + 100); g.roundRect(m.l - 3, m.t - 3, m.w + 6, m.h + 6, 11); g.clip("evenodd"); fn(); g.restore();
    }
    const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); g.fill(); };
    const note = (f: number, d = 0.5, v = 0.04, type = "triangle", t = 0) => Sound.tone && Sound.tone({ t, f, type, d, v, echo: 0.3 });
    const chime = (base: number, steps: number[], gap = 0.07) => steps.forEach((k, i) => note(base * Math.pow(2, k / 12), 0.55, 0.035, "triangle", i * gap));

    // ------------------------------------------------------------------------------------------------------------
    // The Great Hollow: the oldest oak wakes
    // ------------------------------------------------------------------------------------------------------------
    function hollow(c, { boardEl }) {
        // each root: from the foot of the screen up one side of the board and over the top, as points in board terms
        const rootAt = (m, side: number, k: number, u: number) => {
            const p0 = [m.x + side * (m.w * 0.5 + 60 + k * 36), m.b + 90], p1 = [m.x + side * (m.w * 0.5 + 95 + k * 30), m.y + m.h * 0.05 - k * 30],
                p2 = [m.x + side * (m.w * 0.5 + 52 + k * 22), m.t - 74 - k * 18], p3 = [m.x + side * (m.w * (0.14 + k * 0.1)), m.t - 20 - k * 14];
            const v = 1 - u, at = (i: number) => v * v * v * p0[i] + 3 * v * v * u * p1[i] + 3 * v * u * u * p2[i] + u * u * u * p3[i];
            const wob = Math.sin(u * 17 + k * 2 + side) * 6 * (1 - u * 0.5);
            return [at(0) + wob, at(1) + wob * 0.4];
        };
        const root = (g, m, side: number, k: number, grown: number) => {
            if (grown <= 0) return;
            const n = Math.ceil(40 * grown);
            for (const [col, wide, off] of [["#2a170c", 1, 0], ["#6a4426", 0.68, -1.5], ["#9a6a3a", 0.2, -4]]) {
                g.strokeStyle = col; g.lineCap = "round";
                for (let i = 0; i < n; i++) {
                    const a = rootAt(m, side, k, Math.min(grown, i / 40)), z = rootAt(m, side, k, Math.min(grown, (i + 1) / 40));
                    g.lineWidth = Math.max(1, (26 - k * 8) * (1 - i / 48) * (wide as any));
                    g.beginPath(); g.moveTo((a[0] as any) + off, (a[1] as any) + off); g.lineTo((z[0] as any) + off, (z[1] as any) + off); g.stroke();
                }
            }
        };
        const shroom = (g: CanvasRenderingContext2D, x: number, y: number, s: number, k: number, hue: string, t: number) => {
            if (k <= 0) return;
            const z = s * back(k), pulse = 0.75 + 0.25 * Math.sin(t * 4 + x);
            Worlds.glow(g, x, y - z * 0.8, z * 2.6, hue, 0.55 * pulse * clamp(k));
            g.fillStyle = "#f2e6cc"; g.beginPath(); g.moveTo(x - z * 0.18, y); g.quadraticCurveTo(x - z * 0.08, y - z * 0.6, x - z * 0.14, y - z * 0.85); g.lineTo(x + z * 0.14, y - z * 0.85); g.quadraticCurveTo(x + z * 0.1, y - z * 0.5, x + z * 0.2, y); g.fill();
            g.fillStyle = hue; g.strokeStyle = "#2a170c"; g.lineWidth = 2;
            g.beginPath(); g.moveTo(x - z * 0.7, y - z * 0.78); g.bezierCurveTo(x - z * 0.55, y - z * 1.65, x + z * 0.55, y - z * 1.65, x + z * 0.7, y - z * 0.78); g.quadraticCurveTo(x, y - z * 0.62, x - z * 0.7, y - z * 0.78); g.fill(); g.stroke();
            for (const [dx, dy, r] of [[-0.3, -1.1, 0.1], [0.12, -1.3, 0.085], [0.38, -0.98, 0.065]]) blob(g, x + dx * z, y + dy * z, r * z, r * z * 0.7, "rgba(255,255,255,.85)");
        };
        // the oak's face: bark brows, two lids that open on amber eyes, a knot of a nose and a mouth that blows
        const face = (g: CanvasRenderingContext2D, x: number, y: number, s: number, k: number, open: number, blow: number, t: number) => {
            if (k <= 0) return;
            g.save(); g.translate(x, y + (1 - out(k)) * 30); g.scale(s, s); g.globalAlpha *= clamp(k * 1.4);
            g.fillStyle = "#4a2e18"; g.strokeStyle = "#241308"; g.lineWidth = 4;
            g.beginPath(); g.moveTo(-132, 8); g.bezierCurveTo(-140, -70, -70, -66, -46, -92); g.bezierCurveTo(-20, -74, 14, -104, 40, -84); g.bezierCurveTo(70, -100, 134, -64, 134, 4);
            g.bezierCurveTo(120, 48, 78, 64, 40, 62); g.bezierCurveTo(12, 78, -22, 74, -42, 62); g.bezierCurveTo(-90, 66, -124, 46, -132, 8); g.closePath(); g.fill(); g.stroke();
            g.strokeStyle = "#6e4829"; g.lineWidth = 3;
            for (let i = 0; i < 9; i++) { const bx = -104 + i * 26; g.beginPath(); g.moveTo(bx, -62 + rnd(i) * 14); g.quadraticCurveTo(bx + 12 * (rnd(i + 3) - 0.5), -34, bx + 4, -14 - rnd(i + 7) * 12); g.stroke(); }
            for (const side of [-1, 1]) {
                const ex = side * 50, ey = -6, h = Math.max(1.2, 17 * out(open));
                blob(g, ex, ey, 31, 22, "#1c0e05");
                if (open > 0.05) { Worlds.glow(g, ex, ey, 56, "#ffc04a", 0.85 * open); blob(g, ex, ey, 24, h, "#ffcf4a"); blob(g, ex + Math.sin(t * 1.3) * 3, ey, 8, Math.min(h, 10), "#6a2f06"); blob(g, ex - 7, ey - h * 0.35, 4, Math.min(4, h * 0.3), "#fff8dc"); }
                g.strokeStyle = "#9a6a3a"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(side * 16, -30 + open * -6); g.quadraticCurveTo(side * 52, -50 - open * 9, side * 88, -26 - open * 4); g.stroke();
            }
            g.fillStyle = "#6e4829"; g.strokeStyle = "#241308"; g.lineWidth = 3; g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-22, 28, 0, 28); g.quadraticCurveTo(22, 28, 9, -6); g.fill(); g.stroke();
            blob(g, 0, 45, 40 - blow * 21, 6 + blow * 12, "#1c0e05");
            if (blow > 0.1) Worlds.glow(g, 0, 45, 46, "#7dffd4", 0.7 * blow);
            // a mossy beard
            for (let i = 0; i < 15; i++) { const mx = -84 + i * 12, len = 16 + rnd(i + 20) * 26 + Math.sin(t * 2 + i) * 3; g.strokeStyle = i % 2 ? "#5f8a3a" : "#7aa84a"; g.lineWidth = 6; g.beginPath(); g.moveTo(mx, 62 - Math.abs(mx) * 0.12); g.quadraticCurveTo(mx + 5, 62 + len * 0.6, mx - 3, 62 + len - Math.abs(mx) * 0.12); g.stroke(); }
            g.restore();
        };
        const n = U.motion() === "lite" ? 45 : 95;
        return stage(c, boardEl, {
            end: 6.2, shade: "rgba(14,8,3,.72)", glow: { at: 3.3, d: 2.4, color: "rgba(255,196,90,.95)" },
            beats: [
                [0.05, () => { Sound.play("rustle"); FX.shake(3, 900); }],
                ...Array.from({ length: 6 }, (_, i) => [1.15 + i * 0.17, () => note(392 * Math.pow(2, [0, 3, 7, 10, 12, 15][i] / 12), 0.5, 0.04)]),
                [2.55, () => { Sound.play("title"); FX.shake(5, 500); }],
                [3.4, () => { Sound.play("rustle"); chime(523, [0, 4, 7, 11, 16], 0.09); }],
                [5.0, m => { Sound.play("right"); FX.ring({ x: m.x, y: m.y, color: "#ffc04a", r1: m.R * 1.7, width: 12, dur: 1 }); FX.burst({ x: m.x, y: m.t, n: 44, colors: ["#ffd36b", "#7dffd4", "#c8681c"], shape: "leaf", speed: [150, 450], gravity: 180, drag: 1.4, life: [1.2, 2], size: [7, 12], spin: 4 }); }]
            ],
            draw(g: CanvasRenderingContext2D, t: number, m, fade) {
                g.globalAlpha = fade;
                behind(g, m, () => {
                    const s = Math.max(0.55, Math.min(1.35, m.w / 380));
                    face(g, m.x, Math.max(78 * s, m.t - 46 * s), s, span(t, 1.7, 0.8), span(t, 2.55, 0.35) * (t > 3.05 && t < 3.2 ? 0.1 : 1), span(t, 3.3, 0.3) - span(t, 4.7, 0.4), t);
                });
                behind(g, m, () => { for (const side of [-1, 1]) for (const k of [1, 0]) root(g, m, side, k, io(span(t, 0.1 + k * 0.25, 1.5)) * (1 - io(span(t, 5.5, 0.7)))); });
                for (let i = 0; i < 12; i++) {
                    const side = i % 2 ? 1 : -1, u = 0.2 + Math.floor(i / 2) * 0.135, p = rootAt(m, side, i % 4 < 2 ? 0 : 1, u);
                    shroom(g, Math.max(18, Math.min(m.W - 18, p[0] + side * 6)), p[1], 31 - i % 3 * 5, span(t, 1.15 + i * 0.09, 0.4) * (1 - span(t, 5.4, 0.4)), ["#7dffd4", "#ffb347", "#d99cff"][i % 3], t);
                }
                // the fireflies: out of the oak's mouth, round and round the board, then up and away
                const from = Math.max(78, m.t - 46);
                for (let i = 0; i < n; i++) {
                    const k = span(t, 3.35 + rnd(i) * 0.9, 0.9);
                    if (k <= 0) continue;
                    const a = rnd(i + 9) * TAU + (t - 3.3) * (1.5 + rnd(i + 2)) * (i % 2 ? 1 : -1), rx = m.w * (0.56 + rnd(i + 4) * 0.34), ry = m.h * (0.56 + rnd(i + 5) * 0.3);
                    const away = io(span(t, 5.0 + rnd(i + 6) * 0.5, 0.8));
                    const x = lerp(m.x, m.x + Math.cos(a) * rx, out(k)) + Math.sin(t * 7 + i) * 4, y = lerp(from + 40, m.y + Math.sin(a) * ry, out(k)) - away * m.H * (0.4 + rnd(i + 8) * 0.4);
                    const tw = 0.55 + 0.45 * Math.sin(t * 9 + i * 1.7);
                    Worlds.glow(g, x, y, 11 + rnd(i) * 8, i % 3 ? "#e8ff7a" : "#7dffd4", tw * fade);
                    blob(g, x, y, 1.8, 1.8, "#fffde0");
                }
            }
        });
    }

    // ------------------------------------------------------------------------------------------------------------
    // Atlantis: the city rises
    // ------------------------------------------------------------------------------------------------------------
    function atlantis(c, { boardEl }) {
        const marble = (g: CanvasRenderingContext2D, x: number, w: number) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, "#8fb8c8"); gr.addColorStop(0.35, "#f4fbf8"); gr.addColorStop(0.7, "#c8e0e0"); gr.addColorStop(1, "#6a96ac"); return gr; };
        const slab = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill?: string) => { g.fillStyle = fill || marble(g, x, w); g.strokeStyle = "#2a5a74"; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill(); g.stroke(); };
        const column = (g: CanvasRenderingContext2D, x: number, top: number, bottom: number, w: number) => {
            slab(g, x - w / 2, top + 14, w, bottom - top - 26);
            g.strokeStyle = "rgba(42,90,116,.45)"; g.lineWidth = 1.5;
            for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - w / 2 + i * w / 4, top + 20); g.lineTo(x - w / 2 + i * w / 4, bottom - 18); g.stroke(); }
            slab(g, x - w * 0.72, top, w * 1.44, 9); slab(g, x - w * 0.6, top + 8, w * 1.2, 8, "#e0b85a");
            slab(g, x - w * 0.6, bottom - 14, w * 1.2, 8, "#e0b85a"); slab(g, x - w * 0.75, bottom - 7, w * 1.5, 11);
            for (const [dx, dy] of [[-0.2, 0.7], [0.25, 0.45]]) blob(g, x + dx * w, lerp(top, bottom, dy), w * 0.14, w * 0.22, "rgba(60,150,120,.45)", 0.6);
        };
        const flame = (g, x: number, y: number, s: number, k: number, t: number) => {
            if (k <= 0) return;
            Worlds.glow(g, x, y - s, s * 4.5, "#5fe0ff", 0.8 * k);
            g.fillStyle = "#e0b85a"; g.strokeStyle = "#7a5a1a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - s, y - 2); g.quadraticCurveTo(x, y + s, x + s, y - 2); g.closePath(); g.fill(); g.stroke();
            for (const [col, z] of [["#2fb8e8", 1], ["#a8f4ff", 0.6]]) {
                const h = s * 2.3 * (z as any) * back(k) * (1 + Math.sin(t * 13 + x + (z as any) * 9) * 0.13), lean = Math.sin(t * 7 + x) * s * 0.35;
                g.fillStyle = col; g.beginPath(); g.moveTo(x - s * 0.7 * (z as any), y - 3); g.quadraticCurveTo(x - s * 0.8 * (z as any), y - h * 0.6, x + lean, y - h); g.quadraticCurveTo(x + s * 0.8 * (z as any), y - h * 0.6, x + s * 0.7 * (z as any), y - 3); g.fill();
            }
        };
        const fish = (g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, t: number, i: number) => {
            g.save(); g.translate(x, y); g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1);
            const wag = Math.sin(t * 12 + i) * 0.35;
            g.fillStyle = "#ffb82e"; g.strokeStyle = "#8a4a08"; g.lineWidth = 1.2;
            g.save(); g.translate(-s * 0.8, 0); g.rotate(wag); g.beginPath(); g.moveTo(0, 0); g.lineTo(-s * 0.8, -s * 0.55); g.quadraticCurveTo(-s * 0.55, 0, -s * 0.8, s * 0.55); g.closePath(); g.fill(); g.stroke(); g.restore();
            g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(0, 0, s, s * 0.52, 0, 0, TAU); g.fill(); g.stroke();
            blob(g, s * 0.1, s * 0.16, s * 0.55, s * 0.2, "#fff1a0"); blob(g, s * 0.55, -s * 0.12, s * 0.12, s * 0.12, "#2a1a06");
            g.restore();
        };
        const trident = (g, x, y: number, s: number) => {
            g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = "round"; g.lineJoin = "round";
            for (const [col, w] of [["#6a4a08", 15], ["#f2c14a", 9], ["#fff1b0", 3]]) {
                g.strokeStyle = col; g.lineWidth = w;
                g.beginPath(); g.moveTo(0, -170); g.lineTo(0, 0); g.moveTo(-36, -4); g.lineTo(-36, -36); g.bezierCurveTo(-36, -62, -18, -64, 0, -64); g.bezierCurveTo(18, -64, 36, -62, 36, -36); g.lineTo(36, -4); g.stroke();
            }
            g.fillStyle = "#ffd85a"; g.strokeStyle = "#6a4a08"; g.lineWidth = 3;
            for (const dx of [-36, 0, 36]) { const tip = dx ? 22 : 40; g.beginPath(); g.moveTo(dx - 11, -2); g.lineTo(dx, tip); g.lineTo(dx + 11, -2); g.closePath(); g.fill(); g.stroke(); }
            blob(g, 0, -172, 11, 11, "#5fe0ff"); g.restore();
        };
        const lite = U.motion() === "lite", fishes = lite ? 10 : 20;
        return stage(c, boardEl, {
            end: 6.2, shade: "rgba(2,22,44,.7)", glow: { at: 3.9, d: 1.9, color: "rgba(95,224,255,.95)" },
            beats: [
                [0.05, () => { Sound.play("bubbles"); FX.shake(3, 1100); }],
                [1.45, () => chime(330, [0, 7, 12], 0.1)],
                [1.9, () => { Sound.play("bubbles"); chime(440, [0, 4, 7, 12, 16], 0.08); }],
                [3.75, m => { Sound.play("treasure"); FX.shake(9, 550); FX.flash("#bff4ff", 380, 0.45);
                    [0, 1, 2].forEach(i => c.later(() => FX.ring({ x: m.x, y: m.y, color: ["#5fe0ff", "#ffd85a", "#ffffff"][i], r0: 20, r1: m.R * (1.7 + i * 0.55), width: 12 - i * 3, dur: 1.1 }), i * 150));
                    FX.burst({ x: m.x, y: m.t, n: 50, colors: ["#bff4ff", "#ffffff", "#ffd85a"], shape: "bubble", speed: [150, 520], gravity: -120, drag: 1.3, life: [1.2, 2.2], size: [6, 14] }); }]
            ],
            draw(g: CanvasRenderingContext2D, t: number, m, fade) {
                g.globalAlpha = fade;
                // light from the surface
                g.save(); g.globalCompositeOperation = "lighter";
                for (let i = 0; i < 7; i++) {
                    const x = m.W * (i + 0.5) / 7 + Math.sin(t * 0.7 + i * 2) * 40, gr = g.createLinearGradient(0, 0, 0, m.H);
                    gr.addColorStop(0, `rgba(110,220,255,${0.16 * span(t, 0.3, 1)})`); gr.addColorStop(1, "rgba(110,220,255,0)");
                    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 20, 0); g.lineTo(x - 70, m.H); g.lineTo(x - 150, m.H); g.fill();
                }
                g.restore();
                // the temple comes up out of the deep, shuddering
                const rise = io(span(t, 0.15, 1.5)), sink = io(span(t, 5.5, 0.7)), dy = (1 - rise + sink) * (m.H - m.t + 120) + (rise < 1 ? Math.sin(t * 46) * 2.5 : 0);
                const w = Math.max(18, Math.min(38, m.w * 0.075)), gap = Math.max(w * 0.95, Math.min(m.w * 0.17, (m.W - m.w) / 2 - w));
                const top = m.t - 18 + dy, bottom = m.b + 26 + dy, left = Math.max(w * 0.85, m.l - gap * 0.62), right = Math.min(m.W - w * 0.85, m.r + gap * 0.62);
                slab(g, left - w, bottom, right - left + w * 2, 13); slab(g, left - w * 1.5, bottom + 12, right - left + w * 3, 15);
                const ridge = Math.max(30, Math.min(m.w * 0.2, m.t - 28));
                slab(g, left - w, top - 15, right - left + w * 2, 15);
                g.fillStyle = marble(g, left - w, right - left + w * 2); g.strokeStyle = "#2a5a74"; g.lineWidth = 2.5;
                g.beginPath(); g.moveTo(left - w * 1.2, top - 15); g.lineTo(m.x, top - 15 - ridge); g.lineTo(right + w * 1.2, top - 15); g.closePath(); g.fill(); g.stroke();
                g.strokeStyle = "#e0b85a"; g.lineWidth = 3; g.beginPath(); g.moveTo(left - w * 0.2, top - 19); g.lineTo(m.x, top - 9 - ridge); g.lineTo(right + w * 0.2, top - 19); g.stroke();
                // the shell in the pediment, lit when the trident strikes
                const lit = span(t, 3.75, 0.2), sy = top - 18 - ridge * 0.22, sr = ridge * 0.42;
                Worlds.glow(g, m.x, sy - sr * 0.4, sr * 3.4, "#5fe0ff", 0.3 + lit * 0.7);
                g.fillStyle = "#ffd85a"; g.strokeStyle = "#8a6a1a"; g.lineWidth = 1.5;
                for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(m.x, sy); g.ellipse(m.x + Math.cos(a) * sr * 0.55, sy + Math.sin(a) * sr * 0.55, sr * 0.45, sr * 0.19, a, 0, TAU); g.fill(); g.stroke(); }
                for (const [i, x] of [left, right].entries()) { behind(g, m, () => column(g, x, top, bottom, w)); flame(g, x, top - 17, w * 0.42, span(t, 1.8 + i * 0.18, 0.35) * (1 - sink), t); }
                // golden fish circle the temple, behind the board on the far side of the circle
                const school = (front: boolean) => {
                    for (let i = 0; i < fishes; i++) {
                        const k = out(span(t, 2.0 + i * 0.035, 0.9)), leave = io(span(t, 5.15, 0.9)), a = i / fishes * TAU + (t - 2) * 1.7, deep = Math.sin(a);
                        if (k <= 0 || (deep > 0) !== front) continue;
                        const rx = Math.min(m.W * 0.47, m.w * 0.82) * (1 + (1 - k) * 1.4 + leave * 1.5), x = m.x + Math.cos(a) * rx, y = m.y + deep * m.h * 0.26 + (i % 3 - 1) * m.h * 0.24 + Math.sin(t * 3 + i) * 7;
                        const s = (9 + (i % 4) * 2) * (1 + deep * 0.22);
                        Worlds.glow(g, x, y, s * 2.4, "#ffc94a", 0.35 * fade);
                        fish(g, x, y, s, Math.atan2(Math.cos(a) * m.h * 0.26, -Math.sin(a) * rx), t, i);
                    }
                };
                behind(g, m, () => school(false)); school(true);
                // the trident falls into the pediment
                const fall = span(t, 3.2, 0.55);
                if (fall > 0 && t < 5.8) {
                    const s = Math.max(0.42, Math.min(0.85, m.w / 540)), y = lerp(-90, top - 16 - ridge * 0.72, fall * fall * fall) + sink * m.H;
                    if (fall < 1) { const gr = g.createLinearGradient(0, y - 260, 0, y); gr.addColorStop(0, "rgba(255,230,140,0)"); gr.addColorStop(1, "rgba(255,230,140,.75)"); g.fillStyle = gr; g.fillRect(m.x - 30 * s, y - 260, 60 * s, 250); }
                    Worlds.glow(g, m.x, y - 40 * s, 150 * s, "#ffd85a", 0.75 * fade);
                    trident(g, m.x, y + (t > 3.75 ? Math.sin((t - 3.75) * 60) * 6 * Math.exp(-(t - 3.75) * 7) : 0), s);
                }
                // bubbles streaming up all the while
                for (let i = 0; i < (lite ? 22 : 48); i++) {
                    const life = (t * (0.28 + rnd(i) * 0.35) + rnd(i + 5)) % 1, x = rnd(i + 11) * m.W + Math.sin(t * 2 + i) * 9, y = m.H * (1.05 - life * 1.15), r = 2 + rnd(i + 3) * 6;
                    if (x > m.l && x < m.r && y > m.t && y < m.b) continue;
                    g.strokeStyle = `rgba(200,246,255,${0.65 * fade * clamp(t)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); blob(g, x - r * 0.35, y - r * 0.35, r * 0.2, r * 0.2, "rgba(255,255,255,.8)");
                }
            }
        });
    }

    // ------------------------------------------------------------------------------------------------------------
    // The Sunken Dunes: the worm breaches
    // ------------------------------------------------------------------------------------------------------------
    function dunes(c, { boardEl }) {
        // the leap: out of the sand on the left, clean over the board, back in on the right
        const leap = (m, u: number) => {
            const x0 = Math.max(24, m.l - m.w * 0.34), x1 = Math.min(m.W - 24, m.r + m.w * 0.34), ground = Math.min(m.H - 22, m.b + 34);
            const peak = Math.max(54, m.t - m.h * 0.16), v = 2 * u - 1;
            return { x: lerp(x0, x1, u), y: u < 0 || u > 1 ? ground + (Math.abs(v) - 1) * m.h * 0.5 : ground - (ground - peak) * (1 - v * v * v * v), ground, x0, x1 };
        };
        const segment = (g: CanvasRenderingContext2D, p, a: number, r: number, i: number) => {
            g.save(); g.translate(p.x, p.y); g.rotate(a);
            const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, "#f2c98a"); gr.addColorStop(0.45, "#c98a4a"); gr.addColorStop(1, "#6e3f1e");
            g.fillStyle = gr; g.strokeStyle = "#3a1e0c"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, r * 0.66, r, 0, 0, TAU); g.fill(); g.stroke();
            g.strokeStyle = "rgba(58,30,12,.5)"; g.lineWidth = 2; g.beginPath(); g.ellipse(r * 0.16, 0, r * 0.36, r * 0.9, 0, -1.4, 1.4); g.stroke();
            if (i % 2 === 0) for (const side of [-1, 1]) { g.fillStyle = "#f6e2b8"; g.beginPath(); g.moveTo(-r * 0.2, side * r * 0.92); g.lineTo(-r * 0.55, side * r * 1.34); g.lineTo(r * 0.16, side * r * 0.96); g.fill(); g.stroke(); }
            g.restore();
        };
        // the head: a round maw opening toward where it's going, three rings of teeth round a hot throat
        const head = (g: CanvasRenderingContext2D, p, a: number, r: number, t: number) => {
            segment(g, p, a, r * 1.1, 0);
            g.save(); g.translate(p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55); g.rotate(a);
            blob(g, 0, 0, r * 0.62, r * 1.04, "#8a3a20"); g.strokeStyle = "#3a1e0c"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, r * 0.62, r * 1.04, 0, 0, TAU); g.stroke();
            Worlds.glow(g, r * 0.1, 0, r * 1.3, "#ff7a2a", 0.8);
            blob(g, r * 0.04, 0, r * 0.42, r * 0.72, "#2a0a04"); blob(g, r * 0.1, 0, r * 0.18, r * 0.3, "#ff9a3a");
            for (const [k, count] of [[1, 14], [0.66, 10]]) for (let i = 0; i < count; i++) {
                const q = i / count * TAU + (k < 1 ? t * 1.5 : -t), cx = Math.cos(q) * r * 0.5 * k, cy = Math.sin(q) * r * 0.86 * k;
                g.fillStyle = "#fff4d8"; g.beginPath(); g.moveTo(cx - Math.sin(q) * r * 0.09, cy + Math.cos(q) * r * 0.09); g.lineTo(cx * 0.62, cy * 0.62); g.lineTo(cx + Math.sin(q) * r * 0.09, cy - Math.cos(q) * r * 0.09); g.fill();
            }
            g.restore();
        };
        const lite = U.motion() === "lite", GRAIN = ["#f6d48f", "#e0a95f", "#c47f3e", "#fff0c8"];
        const spray = (m, x: number, y: number, n = 55) => FX.burst({ x, y, n: lite ? n / 2 : n, colors: GRAIN, shape: "circle", angle: -Math.PI / 2, spread: 0.85, speed: [220, 720], gravity: 900, drag: 0.5, life: [0.9, 1.6], size: [2.5, 6] });
        const SEGS = lite ? 18 : 28;
        return stage(c, boardEl, {
            end: 6.2, shade: "rgba(40,18,4,.66)", glow: { at: 3.6, d: 2.2, color: "rgba(255,200,90,.95)" },
            beats: [
                [0.05, () => { Sound.play("wind"); FX.shake(3, 1100); }],
                [1.25, m => { const p = leap(m, 0); Sound.play("thud"); FX.shake(11, 500); spray(m, p.x0, p.ground, 80); }],
                [1.9, m => { const p = leap(m, 0.5); FX.burst({ x: p.x, y: p.y, n: 22, colors: GRAIN, shape: "circle", speed: [40, 200], gravity: 600, life: [0.8, 1.3], size: [2, 5] }); }],
                [2.65, m => { const p = leap(m, 1); Sound.play("thud"); FX.shake(11, 500); spray(m, p.x1, p.ground, 80); }],
                [3.55, m => { Sound.play("treasure"); FX.flash("#ffe8a8", 400, 0.45); FX.ring({ x: m.x, y: m.t, color: "#ffd85a", r1: m.R * 1.6, width: 14, dur: 1.1 }); }],
                [4.3, () => chime(294, [0, 4, 7, 12, 16, 19], 0.09)]
            ],
            draw(g, t: number, m, fade) {
                g.globalAlpha = fade;
                // the sun disc the worm was guarding rises behind the board, rays turning
                const up = back(span(t, 3.2, 0.9)) - io(span(t, 5.5, 0.7));
                if (t > 3.2 && up > 0) behind(g, m, () => {
                    const R = m.R * 0.66, y = lerp(m.y + m.h * 0.2, Math.max(R * 0.55, m.t - R * 0.12), up);
                    g.save(); g.translate(m.x, y); g.globalCompositeOperation = "lighter";
                    for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * TAU + t * 0.35); const len = R * (i % 2 ? 2.1 : 2.7), gr = g.createLinearGradient(R, 0, len, 0); gr.addColorStop(0, `rgba(255,210,110,${0.5 * fade})`); gr.addColorStop(1, "rgba(255,210,110,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(R * 0.9, -R * 0.07); g.lineTo(len, 0); g.lineTo(R * 0.9, R * 0.07); g.fill(); g.restore(); }
                    g.globalCompositeOperation = "source-over";
                    const gold = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R); gold.addColorStop(0, "#fff4b8"); gold.addColorStop(0.55, "#f2bc3a"); gold.addColorStop(1, "#9a640a");
                    blob(g, 0, 0, R, R, gold);
                    g.strokeStyle = "#6a4406"; g.lineWidth = 3; for (const k of [1, 0.84, 0.56]) { g.beginPath(); g.arc(0, 0, R * k, 0, TAU); g.stroke(); }
                    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - t * 0.5; g.save(); g.rotate(a); g.fillStyle = i % 2 ? "#6a4406" : "#2a8a8a"; g.beginPath(); g.moveTo(R * 0.6, -R * 0.045); g.lineTo(R * 0.8, 0); g.lineTo(R * 0.6, R * 0.045); g.fill(); g.restore(); }
                    // an eye in the middle of the disc, opening
                    const o = out(span(t, 4.0, 0.4)), ey = -R * 0.42;
                    g.strokeStyle = "#6a4406"; g.lineWidth = 4; g.beginPath(); g.moveTo(-R * 0.3, ey); g.quadraticCurveTo(0, ey - R * 0.2 * o, R * 0.3, ey); g.quadraticCurveTo(0, ey + R * 0.2 * o, -R * 0.3, ey); g.stroke();
                    if (o > 0.2) { Worlds.glow(g, 0, ey, R * 0.4, "#5fe0d0", o * fade); blob(g, 0, ey, R * 0.075, R * 0.085 * o, "#1a6a6a"); }
                    g.restore();
                });
                // the sand itself: a bank across the foot of the board, rippling toward where the worm comes up
                const base = leap(m, 0), bank = out(span(t, 0.05, 0.7)) * (1 - io(span(t, 5.6, 0.6)));
                const sand = (lift: number, colour: string, amp: number, speed: number) => {
                    g.fillStyle = colour; g.beginPath(); g.moveTo(0, m.H);
                    for (let x = 0; x <= m.W + 12; x += 12) {
                        const near = Math.exp(-Math.pow((x - lerp(0, base.x0, io(span(t, 0.2, 1.0)))) / 60, 2)) * (t < 1.3 ? 34 * span(t, 0.2, 0.4) : 0);
                        g.lineTo(x, lerp(m.H + 40, base.ground + lift, bank) + Math.sin(x * 0.021 + t * speed) * amp + Math.sin(x * 0.007 - t) * amp * 0.7 - near);
                    }
                    g.lineTo(m.W, m.H); g.fill();
                };
                // the worm: its head leads along the leap and each ring follows a step behind
                const along = (t - 1.2) / 1.5;
                const worm = () => {
                    const r = Math.max(17, Math.min(42, m.w * 0.085)), gap = r * 0.46;
                    // walk back from the head along the path, a ring every "gap" pixels
                    const rings = [along];
                    for (let u = along, last = leap(m, along), walked = 0; rings.length <= SEGS && u > -0.5;) {
                        u -= 0.004;
                        const at = leap(m, u);
                        walked += Math.hypot(at.x - last.x, at.y - last.y); last = at;
                        if (walked >= gap) { rings.push(u); walked -= gap; }
                    }
                    for (let i = rings.length - 1; i >= 0; i--) {
                        const u = rings[i];
                        if (u < -0.18 || u > 1.25) continue;
                        const p = leap(m, u), q = leap(m, u + 0.012), a = Math.atan2(q.y - p.y, q.x - p.x), size = r * (1 - 0.6 * i / SEGS) * (1 + Math.sin(t * 14 - i * 0.7) * 0.045);
                        if (i) segment(g, p, a, size, i); else head(g, p, a, r, t);
                    }
                };
                if (along > -0.1 && along < 2.2) worm();
                behind(g, m, () => { sand(-6, "#9a6226", 7, 2.2); sand(8, "#c98a42", 6, -1.6); sand(22, "#e5b062", 4, 1.2); });
                // sand streaming on the wind
                for (let i = 0; i < (lite ? 30 : 80); i++) {
                    const life = (t * (0.5 + rnd(i) * 0.6) + rnd(i + 7)) % 1, x = m.W * (1.1 - life * 1.2), y = rnd(i + 2) * m.H + Math.sin(t * 3 + i) * 12;
                    if (x > m.l && x < m.r && y > m.t && y < m.b) continue;
                    g.strokeStyle = `rgba(246,212,143,${0.5 * fade * clamp(t)})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd(i + 4) * 16, y - 2); g.stroke();
                }
                if (t > 3.9) for (let i = 0; i < 22; i++) Worlds.glint(g, m.x + (rnd(i + 31) - 0.5) * m.w * 2, m.t - m.h * 0.25 + (rnd(i + 41) - 0.5) * m.h * 0.7, (6 + rnd(i) * 8) * Math.max(0, Math.sin(t * 5 + i * 2.1)), fade, "#fff4c0");
            }
        });
    }

    // ------------------------------------------------------------------------------------------------------------
    // The Lava Cave: the forge
    // ------------------------------------------------------------------------------------------------------------
    function cave(c, { boardEl }) {
        const p = Game.state.puzzle;
        // each answer as places on the board, in board sizes from its corner
        let veins = [];
        if (p && boardEl) {
            const q = boardEl.getBoundingClientRect();
            veins = [...p.across, ...p.down].map((e, i, all) => ({ at: 0.15 + i * 1.5 / all.length, pts: Game.cellsOf(e).map(([r, col]) => { const el = Game.cellEl(r, col); if (!el) return null; const z = el.getBoundingClientRect(); return [(z.left + z.width / 2 - q.left) / q.width, (z.top + z.height / 2 - q.top) / q.height]; }).filter(Boolean) })).filter(v => v.pts.length > 1);
        }
        const forge = 2.6;
        const HUES = [["#ffb02e", "#ff5a1f", "#fff1a0"], ["#c89cff", "#6a3ad0", "#f4e8ff"], ["#ff7a4a", "#c22a10", "#ffd8b0"]];
        // a faceted crystal standing on (0,0), pointing up
        const shard = (g: CanvasRenderingContext2D, x: number, y: number, h: number, w: number, a: number, hue: string[], k: number) => {
            if (k <= 0) return null;
            const H = h * back(k), [lit, dark, tip] = hue;
            g.save(); g.translate(x, y); g.rotate(a);
            Worlds.glow(g, 0, -H * 0.55, H * 0.75, lit, 0.45 * clamp(k));
            g.lineJoin = "round"; g.strokeStyle = "#1c0a14"; g.lineWidth = 2.5;
            g.fillStyle = dark; g.beginPath(); g.moveTo(-w, 8); g.lineTo(-w * 0.85, -H * 0.74); g.lineTo(0, -H); g.lineTo(w * 0.85, -H * 0.7); g.lineTo(w, 8); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = lit; g.beginPath(); g.moveTo(-w * 0.25, 8); g.lineTo(-w * 0.2, -H * 0.66); g.lineTo(0, -H); g.lineTo(w * 0.85, -H * 0.7); g.lineTo(w, 8); g.closePath(); g.fill();
            g.fillStyle = tip; g.beginPath(); g.moveTo(-w * 0.2, -H * 0.66); g.lineTo(0, -H); g.lineTo(w * 0.28, -H * 0.76); g.closePath(); g.fill();
            g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * 0.55, -4); g.lineTo(-w * 0.52, -H * 0.62); g.stroke();
            g.restore();
            return [x + Math.sin(a) * H, y - Math.cos(a) * H];
        };
        const lite = U.motion() === "lite";
        return stage(c, boardEl, {
            end: 6.4, shade: "rgba(18,3,10,.74)", glow: { at: 3.4, d: 2.3, color: "rgba(255,120,40,.95)" },
            beats: [
                [0.05, () => { Sound.play("rumble"); FX.shake(4, 800); }],
                ...Array.from({ length: 4 }, (_, i) => [forge - 0.55 + i * 0.2, () => { note(196 * Math.pow(2, [0, 3, 7, 10][i] / 12), 0.4, 0.05); FX.shake(5, 200); }]),
                [forge + 0.55, () => chime(392, [0, 3, 7, 12], 0.12)],
                [forge + 1.2, () => note(1568, 0.8, 0.05, "square")],
                [forge + 2.05, m => { const y = Math.max(70, m.t - m.h * 0.2); Sound.play("erupt"); FX.flash("#ffd9a0", 420, 0.55); FX.shake(13, 600);
                    FX.ring({ x: m.x, y, color: "#ff7a1f", r1: m.R * 2, width: 16, dur: 1.1 }); FX.ring({ x: m.x, y, color: "#c89cff", r1: m.R * 1.35, width: 7, dur: 0.9 });
                    FX.burst({ x: m.x, y, n: lite ? 45 : 100, colors: ["#ffb02e", "#fff1a0", "#ff5a1f", "#c89cff"], shape: "spark", speed: [220, 780], gravity: 420, drag: 0.7, life: [1.1, 2], size: [3, 7], glow: true });
                    FX.burst({ x: m.x, y, n: 18, colors: ["#c89cff", "#ffb02e"], shape: "star", speed: [120, 420], gravity: 240, life: [1.2, 1.9], size: [7, 13], spin: 6 }); }]
            ],
            draw(g, t: number, m, fade) {
                g.globalAlpha = fade;
                // the lava lake rising at the foot of the screen
                const lake = out(span(t, 0.2, 1.4)) * (1 - io(span(t, 5.7, 0.7))), level = m.H - lake * Math.max(46, Math.min(m.H - m.b + 10, 120));
                const molten = (lift: number, colour: string, amp: number, sp: number) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, m.H); for (let x = 0; x <= m.W + 14; x += 14) g.lineTo(x, level + lift + Math.sin(x * 0.018 + t * sp) * amp + Math.sin(x * 0.043 - t * sp * 1.4) * amp * 0.5); g.lineTo(m.W, m.H); g.fill(); };
                behind(g, m, () => {
                    // crystals burst up beside the board and their tips aim at the point overhead
                    const fy = Math.max(70, m.t - m.h * 0.2), tips = [];
                    const side = Math.max(46, Math.min(m.w * 0.42, (m.W - m.w) / 2));
                    for (let i = 0; i < 10; i++) {
                        const s = i % 2 ? 1 : -1, j = Math.floor(i / 2);
                        const x = m.x + s * (m.w / 2 + side * (0.12 + j * 0.21)), y = m.b + 40 + (j % 2) * 26, h = m.h * (0.92 - j * 0.13 + rnd(i) * 0.12);
                        const tip = shard(g, Math.max(10, Math.min(m.W - 10, x)), y, h, 13 + rnd(i + 3) * 9 + (j < 2 ? 7 : 0), -s * (0.06 - j * 0.07), HUES[(j + (i % 2)) % 3], span(t, forge - 0.6 + j * 0.2, 0.42) - io(span(t, 5.5, 0.6)));
                        if (tip && j < 3) tips.push(tip);
                    }
                    // their beams meet, and a star is forged there
                    const beam = span(t, forge + 0.5, 0.55), burst = forge + 2.05;
                    if (beam > 0 && t < burst) {
                        g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
                        tips.forEach(([x, y], i) => { for (const [col, wd] of [["rgba(255,120,40,.35)", 12], ["rgba(255,220,150,.9)", 3]]) { g.strokeStyle = col; g.lineWidth = (wd as any) * (1 + Math.sin(t * 30 + i) * 0.2); g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, m.x, out(beam)), lerp(y, fy, out(beam))); g.stroke(); } });
                        g.restore();
                    }
                    const made = back(span(t, forge + 0.95, 0.8));
                    if (made > 0 && t < burst) {
                        const R = Math.max(26, m.R * 0.27) * made, spin = (t - forge) * (1 + span(t, forge + 1.4, 0.65) * 3), shake = span(t, forge + 1.5, 0.55) * 4;
                        g.save(); g.translate(m.x + Math.sin(t * 71) * shake, fy + Math.cos(t * 63) * shake); g.rotate(spin);
                        Worlds.glow(g, 0, 0, R * 3.4, "#ff8a2a", 0.95);
                        for (const [col, z, turn] of [["#ff5a1f", 1.5, 0], ["#ffb02e", 1.05, Math.PI / 8], ["#fff1a0", 0.62, 0]]) {
                            g.save(); g.rotate(turn); g.fillStyle = col; g.strokeStyle = "#6a1a06"; g.lineWidth = 2; g.beginPath();
                            for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = R * (z as any) * (i % 2 ? 0.36 : i % 4 ? 0.72 : 1); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
                            g.closePath(); g.fill(); g.stroke(); g.restore();
                        }
                        blob(g, 0, 0, R * 0.2, R * 0.2, "#ffffff"); g.restore();
                    }
                });
                behind(g, m, () => { molten(-8, "#7a1606", 7, 1.8); molten(8, "#e0440e", 6, -2.3); molten(24, "#ff8a1f", 5, 1.5); });
                if (lake > 0.1) Worlds.glow(g, m.x, m.H, m.W * 0.5, "#ff5a1f", 0.5 * lake * fade);
                // the answers run molten across the board
                const cool = 1 - span(t, forge - 0.5, 0.8);
                if (cool > 0) {
                    g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
                    for (const v of veins) {
                        const k = span(t, v.at, 0.4);
                        if (k <= 0) continue;
                        const n = v.pts.length - 1, upto = k * n, at = (i: number) => [m.l + v.pts[i][0] * m.w, m.t + v.pts[i][1] * m.h];
                        for (const [col, wd] of [[`rgba(255,80,20,${0.16 * cool * fade})`, m.w * 0.022], [`rgba(255,200,100,${0.55 * cool * fade})`, 1.6]]) {
                            g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...at(0));
                            for (let i = 1; i <= Math.ceil(upto); i++) { const a = at(i - 1), z = at(i), f = Math.min(1, upto - i + 1); g.lineTo(lerp(a[0], z[0], f), lerp(a[1], z[1], f)); }
                            g.stroke();
                        }
                        const head = Math.min(n, upto), i = Math.min(n - 1, Math.floor(head)), a = at(i), z = at(i + 1);
                        if (k < 1) Worlds.glow(g, lerp(a[0], z[0], head - i), lerp(a[1], z[1], head - i), 18, "#ffd36b", fade);
                    }
                    g.restore();
                }
                // embers climbing
                for (let i = 0; i < (lite ? 26 : 70); i++) {
                    const life = (t * (0.22 + rnd(i) * 0.3) + rnd(i + 5)) % 1, x = rnd(i + 11) * m.W + Math.sin(t * 2.4 + i) * 16, y = m.H * (1.02 - life * 1.1);
                    if (x > m.l && x < m.r && y > m.t && y < m.b) continue;
                    Worlds.glow(g, x, y, 4 + rnd(i + 3) * 7, i % 4 ? "#ff8a2a" : "#ffd36b", (1 - life) * fade * clamp(t));
                }
            }
        });
    }

    return { hollow, atlantis, dunes, cave };
}
