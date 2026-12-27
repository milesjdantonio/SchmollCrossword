// Companion icons and banners: every world's companion, drawn by its own rig (Worlds.byId[w].mascot) and put
// through an act of its own on a loop: it looks over, winds up, does its trick, and on a banner writes a word into
// three crossword squares. A press gets everything at once; the pointer turns its eyes and tilts it.
//   MateLooks.icon(world, rarity)  MateLooks.banner(world, rarity)  MateLooks.burst(el)  MateLooks.follow(host)
// Canvases move only while "live", pressed or pointed at, and one shared loop draws them; it stops when nothing
// that should move is on screen. Everything else keeps one still picture.
export function startMateLooks() {
    const TAU = Math.PI * 2, LOOP = 4.4;
    // banner gradient (light, dark), accent, how it moves, what flies, its pattern, particle colours, word
    const M = {
        paper: ["#7fa8e0", "#2a4478", "#ffd54a", "spin", "spark", "burst", ["#ffd54a", "#ff8a9a", "#ffffff"], "INK"],
        space: ["#4a3a9a", "#0a0826", "#7ffbff", "jump", "star", "rings", ["#7ffbff", "#b48cff", "#ffffff"], "SKY"],
        garden: ["#9ad86a", "#2f6a3a", "#ffe03a", "loop", "dot", "trail", ["#ffe03a", "#fff6b0", "#ffb020"], "BEE"],
        squirrel: ["#e0a05a", "#6a3a1a", "#ffd89a", "jump", "acorn", "juggle", ["#c8843f", "#a8662a", "#e0a860"], "OAK"],
        candy: ["#ff9ac8", "#8a2a6a", "#ffd0e8", "grow", "candy", "bubble", ["#ffc8e6", "#7ae0ff", "#fff0a0"], "YUM"],
        ocean: ["#3ac0d0", "#0a3a66", "#bfefff", "loop", "bubble", "rise", ["#bfefff", "#ffffff", "#7ae0ff"], "FIN"],
        snow: ["#a8d8ff", "#2a5a8a", "#ffffff", "shake", "flake", "burst", ["#ffffff", "#d8f0ff", "#a8d8ff"], "BRR"],
        rain: ["#7a9ac0", "#1e2c48", "#a8d8ff", "jump", "drop", "splash", ["#a8d8ff", "#6ab0f0", "#e0f4ff"], "WET"],
        sky: ["#8ad0ff", "#2a6ac0", "#ffffff", "dash", "feather", "swirl", ["#ffffff", "#ffe27a", "#d8f0ff"], "FLY"],
        desert: ["#ffc870", "#a8501a", "#fff0c0", "spin", "dot", "swirl", ["#ffe0a0", "#e8b060", "#fff4d0"], "SUN"],
        carnival: ["#e8505a", "#5a0e2a", "#ffe27a", "jump", "popcorn", "fountain", ["#fff8e0", "#ffe27a", "#ffffff"], "FUN"],
        arcade: ["#8a2ac8", "#160630", "#39ff88", "shake", "pixel", "fountain", ["#39ff88", "#ff3ca0", "#3ae0ff"], "TOP"],
        robot: ["#8a98a8", "#222a38", "#ffb02a", "shake", "gear", "arcs", ["#7ae0ff", "#ffb02a", "#ffffff"], "FIX"],
        library: ["#7a68b8", "#1c1238", "#d8c8ff", "peek", "page", "orbit", ["#fff6e0", "#e8dcff", "#ffffff"], "BOO"],
        volcano: ["#ff8a3a", "#4a0e08", "#ffd23f", "grow", "spark", "fountain", ["#fff6b0", "#ffd23f", "#ffffff"], "HOT"],
        rift: ["#8a6ae0", "#150a32", "#ffe9a0", "spin", "star", "orbit", ["#ffe9a0", "#ffffff", "#c8a8ff"], "KEY"],
        hollow: ["#4a8a6a", "#0c1e18", "#c8ff8a", "grow", "glow", "swarm", ["#c8ff8a", "#fff6a0", "#8affc8"], "LIT"],
        atlantis: ["#2ac8b8", "#062e48", "#ffe9a0", "jump", "pearl", "rise", ["#fff4e0", "#bfefff", "#ffe9a0"], "OAR"],
        dunes: ["#f0b860", "#7a3a1a", "#ffe9b0", "dig", "dot", "fountain", ["#f4dca0", "#d8a85a", "#fff0c8"], "DIG"],
        cave: ["#a8483a", "#1e0c10", "#ff9a3a", "shake", "ember", "splash", ["#ff9a3a", "#ffd23f", "#ff4a1a"], "ORE"],
        overdrive: ["#e8203f", "#1c0209", "#f6ff3a", "shake", "bolt", "arcs", ["#f6ff3a", "#ff6a8a", "#23f0ff"], "ZAP"]
    };
    for (const w in M) { const [a, b, c, move, shape, pattern, colors, word] = M[w]; M[w] = { a, b, c, move, shape, pattern, colors, word }; }
    const SECRET = { rift: 1, hollow: 1, atlantis: 1, dunes: 1, cave: 1, overdrive: 1 };
    const hidden = (world: string) => !!SECRET[world] && !(typeof Campaign !== "undefined" && Campaign.secretOpen && Campaign.secretOpen(world));

    // ---- the act's timing ----
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const span = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
    const REST = .1, DONE = .87;
    // wind: how far it's wound up; act: 0 to 1 through the trick (-1 when it isn't doing it)
    const stage = (u: number) => ({ wind: u < .4 ? ease(span(u, .2, .38)) : 1 - ease(span(u, .4, .46)), act: u >= .4 && u < .82 ? span(u, .4, .82) : -1 });

    // where the companion is during its trick, in the rig's own 160 x 160
    function move(kind: string, a: number) {
        const s = (n = 1) => Math.sin(Math.PI * Math.min(1, a * n));
        const p = { x: 0, y: 0, r: 0, k: 1, alpha: 1 };
        if (a < 0) return p;
        if (kind === "jump") p.y = -s(1.5) * 21;
        else if (kind === "spin") { p.r = TAU * ease(Math.min(1, a * 1.7)); p.y = -s(1.7) * 16; }
        else if (kind === "loop") { const t = TAU * ease(Math.min(1, a * 1.4)); p.x = -Math.sin(t) * 24; p.y = (Math.cos(t) - 1) * 17; p.r = -t; }
        else if (kind === "dash") { p.x = -s(1.5) * 40; p.r = -s(1.5) * .3; p.y = -s(3) * 8; }
        else if (kind === "grow") { p.k = 1 + s(1.3) * .26; p.y = -s(1.3) * 6; }
        else if (kind === "shake") { p.x = Math.sin(a * 55) * 7 * (1 - a); p.k = 1 + s(1.5) * .14; p.r = Math.sin(a * 38) * .12 * (1 - a); }
        else if (kind === "peek") { p.alpha = 1 - s(1.8) * .92; p.y = s(1.8) * 18; p.k = a > .55 ? 1 + Math.sin(Math.PI * span(a, .55, .9)) * .22 : 1; }
        else if (kind === "dig") { p.y = a < .5 ? s(2) * 62 : -Math.sin(Math.PI * span(a, .5, .85)) * 22; }
        return p;
    }

    // ---- what flies ----
    function shape(g: CanvasRenderingContext2D, kind: string, x: number, y: number, r: number, color: string, rot = 0) {
        if (r <= .2) return;
        g.save(); g.translate(x, y); g.rotate(rot);
        g.fillStyle = color; g.strokeStyle = color; g.lineWidth = Math.max(1, r * .28); g.lineJoin = g.lineCap = "round";
        const path = (pts: number[][]) => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a * r, b * r) : g.moveTo(a * r, b * r)); g.closePath(); };
        const oval = (cx: number, cy: number, rx: number, ry: number, a = 0) => { g.beginPath(); g.ellipse(cx * r, cy * r, rx * r, ry * r, a, 0, TAU); };
        if (kind === "star") { path(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, k = i % 2 ? .45 : 1.15; return [Math.cos(a) * k, Math.sin(a) * k]; })); g.fill(); }
        else if (kind === "spark") { path(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU, k = i % 2 ? .24 : 1.4; return [Math.cos(a) * k, Math.sin(a) * k]; })); g.fill(); }
        else if (kind === "bubble") { oval(0, 0, 1, 1); g.globalAlpha *= .25; g.fill(); g.globalAlpha *= 4; g.stroke(); oval(-.35, -.35, .22, .22); g.fill(); }
        else if (kind === "flake") { g.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; g.moveTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); g.lineTo(-Math.cos(a) * r * 1.2, -Math.sin(a) * r * 1.2); } g.stroke(); }
        else if (kind === "drop") { g.beginPath(); g.moveTo(0, -r * 1.4); g.bezierCurveTo(r * 1.1, 0, r, r, 0, r); g.bezierCurveTo(-r, r, -r * 1.1, 0, 0, -r * 1.4); g.fill(); }
        else if (kind === "acorn") { oval(0, .3, .75, .9); g.fill(); g.fillStyle = "#6a3e1e"; oval(0, -.4, .95, .55); g.fill(); g.fillRect(-r * .1, -r * 1.35, r * .2, r * .5); }
        else if (kind === "candy") { oval(0, 0, .85, .7); g.fill(); path([[-.8, 0], [-1.5, -.55], [-1.5, .55]]); g.fill(); path([[.8, 0], [1.5, -.55], [1.5, .55]]); g.fill(); g.strokeStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.moveTo(-r * .3, -r * .5); g.lineTo(r * .3, r * .5); g.stroke(); }
        else if (kind === "feather") { oval(0, 0, .45, 1.35); g.fill(); g.strokeStyle = "rgba(60,80,120,.6)"; g.lineWidth = r * .14; g.beginPath(); g.moveTo(0, -r * 1.2); g.lineTo(0, r * 1.7); g.stroke(); }
        else if (kind === "popcorn") { for (const [a, b, k] of [[-.5, .2, .65], [.5, .2, .65], [0, -.45, .75], [0, .4, .6]]) { oval(a, b, k, k); g.fill(); } g.fillStyle = "#e8a828"; oval(0, .1, .25, .25); g.fill(); }
        else if (kind === "pixel") g.fillRect(-r * .8, -r * .8, r * 1.6, r * 1.6);
        else if (kind === "bolt") { path([[.2, -1.4], [-.8, .2], [-.1, .2], [-.3, 1.4], [.8, -.3], [.1, -.3]]); g.fill(); }
        else if (kind === "gear") { path(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * TAU, k = i % 4 < 2 ? 1.25 : .9; return [Math.cos(a) * k, Math.sin(a) * k]; })); g.fill(); g.fillStyle = "#222a38"; oval(0, 0, .4, .4); g.fill(); }
        else if (kind === "page") { g.fillRect(-r * .8, -r, r * 1.6, r * 2); g.strokeStyle = "#8a78b0"; g.lineWidth = r * .16; g.beginPath(); for (const b of [-.5, 0, .5]) { g.moveTo(-r * .5, b * r); g.lineTo(r * .5, b * r); } g.stroke(); }
        else if (kind === "glow") { g.globalAlpha *= .28; oval(0, 0, 2.2, 2.2); g.fill(); g.globalAlpha /= .28; oval(0, 0, .75, .75); g.fill(); }
        else if (kind === "pearl") { oval(0, 0, 1, 1); g.fill(); g.fillStyle = "#ffffff"; oval(-.3, -.35, .3, .3); g.fill(); g.strokeStyle = "rgba(20,60,90,.45)"; g.lineWidth = r * .15; oval(0, 0, 1, 1); g.stroke(); }
        else if (kind === "ember") { path([[0, -1.5], [.75, 0], [.3, 1], [-.5, .8], [-.7, -.1]]); g.fill(); }
        else { oval(0, 0, 1, 1); g.fill(); }
        g.restore();
    }

    // the trick's own flying things, round a companion at (80, 80); n of them, a from 0 to 1
    function effect(g: CanvasRenderingContext2D, m, a: number, n = 14) {
        if (a < 0) return;
        const fade = Math.min(1, a * 6, (1 - a) * 3), col = (i: number) => m.colors[i % m.colors.length];
        g.save(); g.globalAlpha *= clamp(fade, 0, 1);
        const put = (i: number, x: number, y: number, r: number, rot = 0) => shape(g, m.shape, x, y, r, col(i), rot);
        if (m.pattern === "burst") for (let i = 0; i < n; i++) { const t = i / n * TAU + .3, d = 24 + ease(a) * (46 + (i % 3) * 12); put(i, 80 + Math.cos(t) * d, 80 + Math.sin(t) * d + a * a * 20, 5 + (i % 3) * 2, a * 5 + i); }
        else if (m.pattern === "orbit") for (let i = 0; i < n; i++) { const t = i / n * TAU + a * 5, d = 54 + Math.sin(a * 9 + i) * 7; put(i, 80 + Math.cos(t) * d, 80 + Math.sin(t) * d * .62, 4 + (Math.sin(t) + 1) * 2.4, t); }
        else if (m.pattern === "swirl") for (let i = 0; i < n * 1.4; i++) { const k = i / (n * 1.4), t = k * 14 + a * 11, d = 16 + k * 62 * ease(Math.min(1, a * 1.6)); put(i, 80 + Math.cos(t) * d, 128 - k * 96 + Math.sin(t) * d * .22, 3 + k * 5, t); }
        else if (m.pattern === "rise") for (let i = 0; i < n; i++) { const k = clamp(a * 1.7 - i / n * .7, 0, 1); if (k <= 0 || k >= 1) continue; put(i, 18 + (i * 47) % 128 + Math.sin(k * 9 + i) * 7, 152 - k * 148, 4 + (i % 4) * 2 * (.4 + k), k); }
        else if (m.pattern === "fountain") for (let i = 0; i < n * 1.3; i++) { const k = clamp(a * 1.6 - (i % 7) / 14, 0, 1); if (k <= 0 || k >= 1) continue; const vx = ((i * 37) % 21 - 10) * 7.4; put(i, 80 + vx * k, 138 - (150 + (i * 13) % 70) * k + 190 * k * k, 4 + (i % 3) * 2, k * 8 + i); }
        else if (m.pattern === "juggle") for (let i = 0; i < 5; i++) { const k = (a * 2.2 + i / 5) % 1; put(i, 22 + k * 116, 76 - Math.sin(k * Math.PI) * 66, 9, k * TAU * 2); }
        else if (m.pattern === "trail") for (let i = 0; i < n * 1.5; i++) { const k = a * 1.4 - i * .022; if (k < 0 || k > 1) continue; const t = TAU * ease(k); put(i, 80 - Math.sin(t) * 52 + ((i * 17) % 9 - 4), 80 + (Math.cos(t) - 1) * 34 + 22 + ((i * 29) % 9 - 4), 5 - i * .16, i); }
        else if (m.pattern === "swarm") for (let i = 0; i < n; i++) { const t = a * 6 + i * 2.4, d = ease(Math.min(1, a * 2)) * (34 + (i * 19) % 44); put(i, 80 + Math.cos(t * (i % 2 ? 1 : -1) + i) * d, 80 + Math.sin(t * 1.4 + i * 3) * d * .8, 3 + (i % 3) * 1.4 + Math.sin(t * 4) * .8, 0); }
        else if (m.pattern === "rings") {
            for (let i = 0; i < 3; i++) { const k = clamp(a * 1.7 - i * .22, 0, 1); if (k <= 0 || k >= 1) continue; g.strokeStyle = col(i); g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.ellipse(80, 132, 14 + k * 74, 5 + k * 22, 0, 0, TAU); g.stroke(); }
            for (let i = 0; i < n; i++) { const k = clamp(a * 1.5 - (i % 5) / 12, 0, 1); put(i, 80 + ((i * 23) % 40 - 20) * (1 + k * 2.6), 130 + k * 26 - ((i * 7) % 12), 5 * (1 - k * .5), k * 4); }
        } else if (m.pattern === "splash") {
            g.strokeStyle = col(2); for (let i = 0; i < 2; i++) { const k = clamp(a * 1.8 - .35 - i * .2, 0, 1); if (k <= 0 || k >= 1) continue; g.lineWidth = 4 * (1 - k) + 1; g.beginPath(); g.ellipse(80, 142, 12 + k * 70, 4 + k * 14, 0, 0, TAU); g.stroke(); }
            const k = span(a, .3, 1);
            if (k > 0) for (let i = 0; i < n * 1.3; i++) { const vx = ((i * 41) % 19 - 9) * 8.6; put(i, 80 + vx * k, 140 - (70 + (i * 31) % 80) * k + 100 * k * k, 4 + (i % 3) * 1.6, vx * .006); }
        } else if (m.pattern === "arcs") {
            g.lineJoin = "round";
            for (let i = 0; i < 6; i++) {
                if (Math.sin(a * 46 + i * 2.7) < -.25) continue;
                const t = i / 6 * TAU + Math.floor(a * 14) * .37;
                g.strokeStyle = col(i); g.lineWidth = 3.5; g.beginPath(); g.moveTo(80 + Math.cos(t) * 30, 80 + Math.sin(t) * 30);
                for (let j = 1; j <= 4; j++) { const d = 30 + j * 12, o = ((i * 7 + j * 11 + Math.floor(a * 22) * 5) % 9 - 4) * .075; g.lineTo(80 + Math.cos(t + o) * d, 80 + Math.sin(t + o) * d); }
                g.stroke();
            }
            for (let i = 0; i < 6; i++) { const t = i * 1.9, d = 40 + a * 48; put(i, 80 + Math.cos(t) * d, 80 + Math.sin(t) * d + a * a * 28, 7, a * 9 * (i % 2 ? 1 : -1)); }
        } else if (m.pattern === "bubble") {
            if (a < .62) { const k = ease(a / .62); shape(g, "bubble", 80 + 34 * k, 96 - 22 * k, 5 + k * 33 + Math.sin(a * 40) * k, col(0)); }
            else { const k = (a - .62) / .38; for (let i = 0; i < n; i++) { const t = i / n * TAU, d = 20 + k * 62; put(i, 114 + Math.cos(t) * d, 74 + Math.sin(t) * d + k * k * 30, 6 * (1 - k * .4), t + k * 4); } }
        }
        g.restore();
    }

    // ---- one frame ----
    const blank = () => ({ t: 0, blink: 0, mood: "idle", look: 0, talk: 0, excite: 0, hop: 0 });
    function companion(g: CanvasRenderingContext2D, world: string, u: number, t: number, v, cx: number, cy: number, size: number) {
        const w = typeof Worlds !== "undefined" ? Worlds.byId[world] : null, m = M[world];
        if (!w || !w.mascot) return;
        const { wind, act } = stage(u), p = move(m.move, act), st = blank(), k = size / 160;
        st.t = t;
        st.blink = (t % 3.1) < .14 ? Math.sin((t % 3.1) / .14 * Math.PI) : 0;
        st.look = v.lx != null ? clamp(v.lx * 2.4, -1, 1) : -wind + (act >= 0 ? Math.sin(act * 9) * .4 : Math.sin(t * .9) * .25);
        st.mood = act >= 0 ? (act < .35 ? "wow" : "happy") : u >= .82 ? "happy" : "idle";
        st.excite = act >= 0 ? 1 - act * .4 : 0;
        st.hop = act >= 0 ? Math.sin(Math.PI * Math.min(1, act * 2)) : 0;
        st.talk = act >= 0 ? .5 + .5 * Math.sin(t * 20) : 0;
        g.save();
        g.translate(cx, cy); g.scale(k, k);
        // the ground under it
        g.fillStyle = "rgba(0,0,0,.24)"; g.beginPath(); g.ellipse(0, 70, Math.max(10, 40 + p.y * .35), 8, 0, 0, TAU); g.fill();
        g.translate(p.x, p.y);
        g.rotate(p.r + (v.lx || 0) * .16);
        g.scale(p.k * (1 + wind * .1), p.k * (1 - wind * .13));
        g.translate(-80, -80 + wind * 14);
        g.globalAlpha *= p.alpha;
        try { w.mascot.draw(g, st); } catch (err) { /* a rig that can't be drawn leaves its picture empty */ }
        g.restore();
    }
    // the shadow of one you haven't met
    const shade = document.createElement("canvas");
    function silhouette(g: CanvasRenderingContext2D, world: string, cx: number, cy: number, size: number) {
        const n = Math.max(2, Math.ceil(size * g.getTransform().a));
        shade.width = shade.height = n;
        const s = shade.getContext("2d");
        companion(s, world, REST, 1, {}, n / 2, n / 2, n);
        s.globalCompositeOperation = "source-in"; s.fillStyle = "#0c0a14"; s.fillRect(0, 0, n, n);
        g.drawImage(shade, cx - size / 2, cy - size / 2, size, size);
        g.fillStyle = "#ffffff"; g.font = `900 ${size * .46}px Nunito, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", cx, cy);
    }

    function drawIcon(g: CanvasRenderingContext2D, v, W: number, H: number, u: number, t: number, pop) {
        const m = M[v.world], size = Math.min(W, H);
        g.save();
        g.translate((W - size) / 2, (H - size) / 2);
        if (v.hidden) { silhouette(g, v.world, size / 2, size / 2, size * .92); g.restore(); return; }
        const { act } = stage(u), k = size / 160;
        // light turning behind it while it performs
        if (act >= 0) {
            g.save(); g.translate(size / 2, size / 2); g.rotate(act * 1.6); g.globalAlpha = Math.sin(act * Math.PI) * .4; g.fillStyle = m.c;
            for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(size, -size * .09); g.lineTo(size, size * .09); g.fill(); }
            g.restore();
        }
        companion(g, v.world, u, t, v, size / 2, size / 2 + size * .015, size * .98);
        g.scale(k, k);
        effect(g, m, act);
        if (pop >= 0) effect(g, { shape: m.shape, colors: m.colors, pattern: "burst" }, pop, 22);
        g.restore();
    }

    function squares(g: CanvasRenderingContext2D, v, W: number, H: number, u: number, from) {
        const m = M[v.world], q = Math.min(H * .46, W * .105), gap = q * .16, x0 = W * .45 - (q * 3 + gap * 2) / 2, y = H / 2 - q / 2;
        const gone = span(u, .93, .99);
        for (let i = 0; i < 3; i++) {
            const x = x0 + i * (q + gap), start = .43 + i * .09, land = start + .13, flying = u >= start && u < land, in_ = u >= land && u < .99;
            const bump = in_ ? Math.sin(Math.PI * span(u, land, land + .08)) : 0, solved = Math.sin(Math.PI * span(u, .76 + i * .025, .84 + i * .025));
            g.save();
            g.translate(x + q / 2, y + q / 2 - bump * q * .2 - solved * q * .26);
            g.scale(1 + bump * .18, 1 + bump * .18);
            g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(-q / 2 + 1.5, -q / 2 + 2.5, q, q);
            g.fillStyle = in_ && gone < 1 ? (u > .76 ? m.c : "#ffffff") : "rgba(255,255,255,.86)";
            g.fillRect(-q / 2, -q / 2, q, q);
            g.lineWidth = Math.max(1, q * .08); g.strokeStyle = "#1e1e28"; g.strokeRect(-q / 2, -q / 2, q, q);
            if (in_) { g.globalAlpha = 1 - gone; g.fillStyle = "#1e1e28"; g.font = `900 ${q * .7}px Nunito, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m.word[i], 0, q * .05); }
            g.restore();
            if (flying) {
                // the letter on its way over, with a tail of the companion's own things
                const k = ease(span(u, start, land)), tx = x + q / 2, ty = y + q / 2;
                const at = (j: number) => ({ x: from.x + (tx - from.x) * j, y: from.y + (ty - from.y) * j - Math.sin(Math.PI * j) * H * .42 });
                for (let s = 5; s > 0; s--) { const j = k - s * .055; if (j > 0) { const p = at(j); shape(g, m.shape, p.x, p.y, q * (.2 - s * .026), m.colors[s % m.colors.length], j * 8 + s); } }
                const p = at(k);
                g.save(); g.translate(p.x, p.y); g.rotate((1 - k) * 5); g.fillStyle = "#ffffff"; g.strokeStyle = "#1e1e28"; g.lineWidth = q * .14; g.font = `900 ${q * .75}px Nunito, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
                g.strokeText(m.word[i], 0, 0); g.fillText(m.word[i], 0, 0); g.restore();
            }
            const ping = span(u, land, land + .11);
            if (ping > 0 && ping < 1) for (let s = 0; s < 6; s++) { const a = s / 6 * TAU + i, d = q * (.5 + ping * .7); shape(g, m.shape, x + q / 2 + Math.cos(a) * d, y + q / 2 + Math.sin(a) * d, q * .15 * (1 - ping), m.colors[s % m.colors.length], a); }
        }
    }
    function drawBanner(g: CanvasRenderingContext2D, v, W: number, H: number, u: number, t: number, pop: number) {
        const m = M[v.world], size = H * 1.22, cx = W - Math.max(H * .72, W * .13), cy = H * .53;
        // the companion's own things drifting across its patch
        const n = clamp(Math.round(W / 34), 5, 14);
        g.save(); g.globalAlpha = .34;
        for (let i = 0; i < n; i++) { const k = (t * (.018 + (i % 3) * .008) + i / n) % 1; shape(g, m.shape, W * (1.05 - k * 1.1), H * (.14 + ((i * .37) % .74)) + Math.sin(t * 1.3 + i * 2) * H * .07, H * (.04 + (i % 3) * .02), m.colors[i % m.colors.length], t * (i % 2 ? .6 : -.5) + i); }
        g.restore();
        if (v.hidden) { silhouette(g, v.world, cx, cy, size * .86); return; }
        const { act } = stage(u);
        const glow = g.createRadialGradient(cx, cy, 0, cx, cy, H * 1.5);
        glow.addColorStop(0, m.c); glow.addColorStop(1, "rgba(0,0,0,0)");
        g.save(); g.globalAlpha = .22 + (act >= 0 ? Math.sin(act * Math.PI) * .38 : 0); g.fillStyle = glow; g.fillRect(0, 0, W, H); g.restore();
        companion(g, v.world, u, t, v, cx, cy, size);
        const around = (a: number, mm, count: number) => { g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 160, size / 160); effect(g, mm, a, count); g.restore(); };
        around(act, m, 14);
        if (!v.small) squares(g, v, W, H, u, { x: cx - size * .18, y: cy - size * .05 });
        if (pop >= 0) {
            around(pop, { shape: m.shape, colors: m.colors, pattern: "burst" }, 22);
            for (let i = 0; i < 26; i++) { const k = clamp(pop * 1.3 - (i % 6) / 20, 0, 1); if (k <= 0 || k >= 1) continue; g.save(); g.globalAlpha = 1 - k; shape(g, m.shape, cx - k * W * (.25 + (i * .137) % .72), H * ((i * .31) % 1) + Math.sin(k * 7 + i) * H * .16, H * (.07 + (i % 3) * .035), m.colors[i % m.colors.length], k * 9 + i); g.restore(); }
        }
    }

    // ---- the pictures, and the one loop that moves them ----
    const HOVER = ".lb-row:hover, #account-btn:hover, #account-btn:focus-visible, .look-card:hover, .cl-tile:hover, .cl-tile:focus-within, .cl-tile.on, .bx-prize";
    const still = () => typeof U !== "undefined" && U.motion && U.motion() === "still";
    const wants = el => {
        const v = el._mate;
        if (!v || !v.seen || still() || (typeof document !== "undefined" && document.hidden)) return false;
        if (v.popAt != null) return true;
        return !v.hidden && (el.classList.contains("live") || !!el.closest(HOVER));
    };
    function paint(el, now?: number) {
        const v = el._mate, cv = v && v.cv;
        if (!v || !v.w) return;
        const dpr = Math.min(1.5, window.devicePixelRatio || 1), bw = Math.round(v.w * dpr), bh = Math.round(v.h * dpr);
        if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
        const g = cv.getContext("2d");
        g.setTransform(bw / v.w, 0, 0, bh / v.h, 0, 0);
        g.clearRect(0, 0, v.w, v.h);
        const moving = now != null;
        let t = moving ? now / 1000 + v.offset : 1, u = moving ? (t / LOOP) % 1 : v.banner ? DONE : REST, pop = -1;
        if (v.popAt != null) {
            const k = (performance.now() - v.popAt) / 1300;
            if (k >= 1) v.popAt = null;
            else { pop = k; u = .4 + k * .45; t = k * LOOP + 1; }
        }
        v.small = v.banner && !!el.closest(".me-banner, .lb-who");
        (v.banner ? drawBanner : drawIcon)(g, v, v.w, v.h, u, t, pop);
    }
    let raf = 0, idle = 0;
    const visible = new Set<any>(), pace = typeof U !== "undefined" && U.pacer ? U.pacer() : () => true;
    function frame(now: number) {
        if (!pace(now)) { raf = requestAnimationFrame(frame); return; }
        let busy = 0;
        const items = sights ? visible : document.getElementsByClassName("mate");
        for (const el of items) {
            if (!el.isConnected) { visible.delete(el); continue; }
            if (wants(el)) { busy++; el._mate.moving = true; paint(el, now); }
            else if (el._mate && el._mate.moving) { el._mate.moving = false; paint(el); }
        }
        idle = busy ? 0 : idle + 1;
        raf = idle < 20 ? requestAnimationFrame(frame) : 0;
    }
    function wake() {
        if (still() || (typeof document !== "undefined" && document.hidden)) return;
        idle = 0; if (!raf) raf = requestAnimationFrame(frame);
    }
    // a picture is painted when it gets a size, and watched while it's on screen
    const sizes = typeof ResizeObserver !== "undefined" ? new ResizeObserver(list => {
        for (const e of list) {
            const el = e.target as any, v = el._mate;
            v.w = e.contentRect.width; v.h = e.contentRect.height;
            if (v.w && v.h) { paint(el); wake(); }
        }
    }) : null;
    const sights = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(list => {
        for (const e of list) {
            (e.target as any)._mate.seen = e.isIntersecting;
            if (e.isIntersecting) { visible.add(e.target); wake(); }
            else { visible.delete(e.target); if ((e.target as any)._mate.moving) { (e.target as any)._mate.moving = false; paint(e.target); } }
        }
    }) : null;
    if (typeof document !== "undefined" && document.addEventListener) {
        const over = e => { if (e.target instanceof Element && e.target.closest(HOVER)) wake(); };
        document.addEventListener("pointerover", over, { passive: true });
        document.addEventListener("focusin", over);
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
            else wake();
        });
        if (typeof Settings !== "undefined" && Settings.on) Settings.on(key => {
            if (key !== "effects") return;
            if (still()) { cancelAnimationFrame(raf); raf = 0; }
            else wake();
        });
        // companions drawn before their fonts and worlds were ready are painted again
        document.addEventListener("schmoll:look", () => wake());
    }

    function make(world: string, rarity: string, banner: boolean) {
        const m = M[world], secret = hidden(world);
        const cv = U.el("canvas", { class: "mt-cv" });
        const el = U.el("span", { class: (banner ? `bn bn-mate` : `pi pi-mate`) + ` mate mt-${world} r-${rarity}` + (secret ? " mt-secret" : ""), "aria-hidden": "true", style: { "--a": m.a, "--b": m.b, "--c": m.c } }, cv);
        if (banner && !secret) el.style.setProperty("--back", `url("/img/bn/home-${world}.webp")`);     // (its own world, behind it)
        let seed = 0; for (const c of world) seed = (seed * 31 + c.charCodeAt(0)) % 997;
        (el as any)._mate = { world, banner, cv, hidden: secret, offset: seed / 997 * LOOP, w: 0, h: 0, seen: !sights, popAt: null, lx: null };
        if (sizes) sizes.observe(cv.parentNode as Element);
        if (sights) sights.observe(el);
        return el;
    }
    const icon = (world: string, rarity = "r") => make(world, rarity, false);
    const banner = (world: string, rarity = "r") => make(world, rarity, true);

    // a press: the whole trick at once
    function burst(el) {
        const v = el && el._mate;
        if (!v || v.hidden || v.popAt != null) return;
        v.popAt = performance.now(); v.seen = true;
        el.classList.add("ult");
        setTimeout(() => el.classList.remove("ult"), 700);
        if (typeof Sound !== "undefined") Sound.play("sparkle");
        wake();
    }
    // it watches the pointer and leans toward it
    function follow(host) {
        const el = host.querySelector(".mate");
        if (!el) return;
        let rect = null, lastX = "", lastY = "", observer: ResizeObserver = null;
        const measure = () => { const r = host.getBoundingClientRect(); rect = { left: r.left, top: r.top, width: r.width, height: r.height }; };
        host.addEventListener("pointerenter", () => {
            measure();
            if (!observer && typeof ResizeObserver === "function") { observer = new ResizeObserver(measure); observer.observe(host); }
        }, { passive: true });
        host.addEventListener("pointermove", e => {
            if (!el._mate) return;
            if (!rect || !rect.width || !rect.height) measure();
            if (!rect || !rect.width || !rect.height) return;
            const x = (e.clientX - rect.left) / rect.width - .5, y = (e.clientY - rect.top) / rect.height - .5;
            const sx = x.toFixed(2), sy = y.toFixed(2);
            if (sx === lastX && sy === lastY) return;
            lastX = sx; lastY = sy;
            el._mate.lx = x;
            el.style.setProperty("--lx", sx); el.style.setProperty("--ly", sy);
            wake();
        }, { passive: true });
        host.addEventListener("pointerleave", () => {
            if (observer) { observer.disconnect(); observer = null; }
            rect = null; lastX = lastY = "";
            if (el._mate) { el._mate.lx = null; el.style.removeProperty("--lx"); el.style.removeProperty("--ly"); }
        });
    }

    return { MATES: M, icon, banner, burst, follow, hidden, wake, paint };
}
