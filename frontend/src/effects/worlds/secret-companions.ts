// The companions you meet in the four secret worlds (their stories are in companions.js; the Celestial Rift's, Vigil,
// is in rift.js). Each is drawn on the mascot's 160x160 canvas from the mascot's state (blink, mood, look, talk,
// excite, hop), and has its own voice and its own things to say while you solve.
//   Glim     the Great Hollow: a little glowcap mushroom that grew from a buried word
//   Marlow   Atlantis: a seahorse, once the king's herald
//   Kip      the Sunken Dunes: a scarab beetle who looked after the road's signs
//   Pumice   the Lava Cave: a chip off the Lava Beast's heart that cooled first
//   SecretCompanions[world] = { mascot: { name, draw }, voice(), lines }
export function startWorldSecretCompanions() {
    const TAU = Math.PI * 2;
    const ball = (g, x: number, y: number, rx: number | string | number, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); };
    const radial = (g, x: number, y: number, r0: number, r1: number | string | number, stops: (string | number)[][]) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const paint = (g, fill: string | string | number, ink: string, width = 3) => { g.fillStyle = fill; g.fill(); g.lineWidth = width; g.strokeStyle = ink; g.lineJoin = "round"; g.stroke(); };

    // two eyes and a mouth that follow the mascot's state
    function face(g: CanvasRenderingContext2D, s, { x = 0, y = 0, gap = 12, r = 5, ink = "#2a1d2f", iris = null, mouthY = 13, mouthW = 5, cheeks = "rgba(255,120,130,.4)" } = {}) {
        const happy = s.mood === "happy", wow = s.mood === "wow", sad = s.mood === "sad";
        if (cheeks) { g.fillStyle = cheeks; ball(g, x - gap - 7, y + 8, 5.5, 3.5); g.fill(); ball(g, x + gap + 7, y + 8, 5.5, 3.5); g.fill(); }
        for (const side of [-1, 1]) {
            const ex = x + side * gap + s.look * 2.5;
            g.lineCap = "round"; g.strokeStyle = ink; g.lineWidth = 2.6;
            if (s.blink > 0.5) { g.beginPath(); g.moveTo(ex - r, y + 1); g.lineTo(ex + r, y + 1); g.stroke(); continue; }
            if (happy) { g.beginPath(); g.arc(ex, y + 3, r, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); continue; }
            g.fillStyle = iris || ink; ball(g, ex, y, wow ? r * 1.2 : r * 0.95, wow ? r * 1.5 : sad ? r * 0.95 : r * 1.25); g.fill();
            if (iris) { g.fillStyle = ink; ball(g, ex, y + 0.5, r * 0.45, r * 0.7); g.fill(); }
            g.fillStyle = "#ffffff"; ball(g, ex + r * 0.35, y - r * 0.5, r * 0.38); g.fill();
            if (sad) { g.beginPath(); g.moveTo(ex - r, y - r - 4 - side * 2); g.lineTo(ex + r, y - r - 4 + side * 2); g.stroke(); }
        }
        const open = Math.max(s.talk, wow ? 0.8 : 0);
        g.strokeStyle = ink; g.lineWidth = 2.4; g.lineCap = "round";
        if (open > 0.15) { g.fillStyle = "#7a2a3a"; ball(g, x, y + mouthY, mouthW * 0.9, 2 + open * 4); g.fill(); g.stroke(); }
        else { g.beginPath(); if (sad) g.arc(x, y + mouthY + 4, mouthW, Math.PI * 1.2, Math.PI * 1.8); else g.arc(x, y + mouthY - 3, mouthW, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
    }

    // ---------------------------------------------------------------------------------------------
    // Glim, a glowcap
    // ---------------------------------------------------------------------------------------------
    function drawGlim(g, s) {
        const ink = "#14382f", t = s.t;
        const squash = Math.sin(s.hop * Math.PI) * 0.14, bob = Math.sin(t * 2.2) * 2.5 - s.hop * 14;
        g.save();
        g.translate(80, 128);
        g.fillStyle = radial(g, 0, -58 + bob, 6, 80, [[0, `rgba(125,255,212,${0.5 + Math.sin(t * 2.4) * 0.14})`], [1, "rgba(125,255,212,0)"]]);
        ball(g, 0, -58 + bob, 80); g.fill();
        // the clump of moss it stands on, and its feet
        for (const [x, r] of [[-30, 11], [-12, 14], [10, 13], [29, 10]]) { ball(g, x, 6, r, r * 0.6); paint(g, "#4f7a3a", ink, 2.5); }
        g.translate(0, bob);
        g.scale(1 + squash, 1 - squash);
        for (const side of [-1, 1]) { ball(g, side * 12, 0, 9, 6); paint(g, "#e9dcc0", ink, 2.5); }
        // the stem
        g.beginPath(); g.moveTo(-22, 0); g.bezierCurveTo(-30, -22, -18, -34, -20, -52); g.lineTo(20, -52); g.bezierCurveTo(18, -34, 30, -22, 22, 0); g.quadraticCurveTo(0, 8, -22, 0); g.closePath();
        paint(g, radial(g, -6, -30, 4, 46, [[0, "#fffaf0"], [1, "#e4d2ac"]]), ink);
        // arms: one waves, one holds a little acorn lantern
        const wave = Math.sin(t * (s.mood === "happy" ? 11 : 2.4)) * (s.mood === "happy" ? 7 : 2);
        g.lineCap = "round";
        for (const [w, c] of [[9, ink], [4.5, "#ecdcba"]]) {
            g.lineWidth = w; g.strokeStyle = c;
            g.beginPath(); g.moveTo(-21, -22); g.quadraticCurveTo(-34, -24, -37, -36 + wave); g.moveTo(21, -22); g.quadraticCurveTo(34, -22, 38, -17); g.stroke();
        }
        g.save(); g.translate(39, -15); g.rotate(Math.sin(t * 1.9) * 0.25);
        g.fillStyle = radial(g, 0, 15, 2, 26, [[0, "rgba(255,214,110,.75)"], [1, "rgba(255,214,110,0)"]]); ball(g, 0, 15, 26); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 7); g.stroke();
        ball(g, 0, 17, 8, 10); paint(g, radial(g, 0, 17, 1, 11, [[0, "#fff2b0"], [1, "#e2922f"]]), ink, 2);
        g.beginPath(); g.ellipse(0, 11, 10, 6, 0, Math.PI, TAU); g.closePath(); paint(g, "#7a4a24", ink, 2);
        g.restore();
        face(g, s, { y: -30, gap: 9, r: 4.6, ink, mouthY: 14, mouthW: 4.5 });
        // the cap, tipping with the look
        g.save(); g.translate(0, -52); g.rotate(Math.sin(t * 1.3) * 0.05 + s.look * 0.05);
        g.beginPath(); g.ellipse(0, 0, 48, 9, 0, 0, TAU); paint(g, "#cdfbe6", ink, 2.5);
        g.strokeStyle = "rgba(20,90,70,.55)"; g.lineWidth = 1.4;
        for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * 4, -1); g.lineTo(i * 8.4, 6.5 - Math.abs(i) * 0.5); g.stroke(); }
        g.beginPath(); g.moveTo(-52, -1); g.bezierCurveTo(-52, -38, -24, -56, 2, -56); g.bezierCurveTo(28, -56, 52, -36, 52, -1); g.quadraticCurveTo(26, 6, 0, 1); g.quadraticCurveTo(-26, 6, -52, -1); g.closePath();
        paint(g, radial(g, -14, -38, 4, 66, [[0, "#c9ffe9"], [0.45, "#4fe0b4"], [1, "#1c8a72"]]), ink);
        for (const [x, y, r, ph] of [[-24, -26, 8, 0], [14, -38, 10, 1.7], [32, -14, 5.5, 3.1], [-38, -9, 4, 4.4], [-1, -16, 4.5, 2.4]]) {
            const k = 0.65 + Math.sin(t * 2.6 + ph) * 0.35;
            g.fillStyle = radial(g, x, y, 0, r * 2.1, [[0, `rgba(240,255,250,${k})`], [1, "rgba(240,255,250,0)"]]); ball(g, x, y, r * 2.1); g.fill();
            g.fillStyle = "#f0fff8"; ball(g, x, y, r, r * 0.8); g.fill();
        }
        // a fallen leaf stuck on top
        g.translate(-6, -56); g.rotate(-0.4 + Math.sin(t * 3) * 0.08);
        g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(-18, -4, -24, -14); g.quadraticCurveTo(-6, -17, 0, 2); paint(g, "#d97b2b", ink, 2);
        g.restore();
        g.restore();
        // spores drifting up
        for (let i = 0; i < 7; i++) {
            const k = (t * 0.22 + i / 7) % 1, x = 80 + Math.sin(i * 2.4 + t) * (30 + i * 5), y = 110 - k * 100;
            g.fillStyle = `rgba(190,255,230,${Math.sin(k * Math.PI) * (0.6 + s.excite * 0.4)})`; ball(g, x, y, 1.8 + (i % 3) * 0.6); g.fill();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Marlow, a seahorse
    // ---------------------------------------------------------------------------------------------
    // the body runs down from the neck and curls: points with their thickness
    const SPINE = [[76, 66, 15], [70, 80, 18], [68, 94, 19], [71, 108, 16], [79, 119, 13], [90, 126, 10.5], [101, 124, 9], [107, 115, 7.5], [103, 106, 6], [95, 107, 5], [94, 114, 4]];
    function drawMarlow(g: CanvasRenderingContext2D, s) {
        const ink = "#4a1c26", t = s.t;
        const bob = Math.sin(t * 1.8) * 5 - s.hop * 14, sway = Math.sin(t * 1.2) * 0.05;
        g.save();
        g.fillStyle = radial(g, 80, 80 + bob, 8, 78, [[0, "rgba(120,220,255,.42)"], [1, "rgba(120,220,255,0)"]]); ball(g, 80, 80 + bob, 78); g.fill();
        g.translate(80, 86 + bob); g.rotate(sway); g.translate(-80, -86);
        // the fin on its back, rippling
        g.beginPath(); g.moveTo(58, 74);
        for (let i = 0; i <= 5; i++) { const a = i / 5, w = Math.sin(t * 12 + i * 1.5) * 3; g.lineTo(38 - Math.sin(a * Math.PI) * 10 + w, 70 + a * 40); }
        g.lineTo(56, 104); g.closePath(); paint(g, "rgba(255,214,120,.92)", ink, 2.5);
        g.strokeStyle = "rgba(150,90,30,.7)"; g.lineWidth = 1.4;
        for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(56, 78 + i * 5); g.lineTo(37 + Math.sin(t * 12 + i * 1.5) * 3, 70 + i * 8); g.stroke(); }
        // the body: beads along the spine, outlined then filled
        const wag = (i: number) => (i < 4 ? 0 : Math.sin(t * 2.2 + i * 0.4) * (i - 3) * 0.35);
        const beads = [];
        for (let i = 0; i < SPINE.length - 1; i++) {
            const [x0, y0, r0] = SPINE[i], [x1, y1, r1] = SPINE[i + 1];
            for (let k = 0; k < 4; k++) { const u = k / 4; beads.push([x0 + (x1 - x0) * u + wag(i + u), y0 + (y1 - y0) * u, r0 + (r1 - r0) * u]); }
        }
        g.fillStyle = ink; for (const [x, y, r] of beads) { ball(g, x, y, r + 2.8); g.fill(); }
        g.fillStyle = "#ff8266"; for (const [x, y, r] of beads) { ball(g, x, y, r); g.fill(); }
        g.fillStyle = "#ffa584"; for (const [x, y, r] of beads) { ball(g, x - r * 0.2, y - r * 0.2, r * 0.55); g.fill(); }
        // belly plates and ridges
        g.strokeStyle = "#ffd9a0"; g.lineWidth = 5; g.lineCap = "round";
        for (const [x, y, w] of [[85, 74, 5], [83, 83, 7], [81, 93, 7], [81, 103, 6]]) { g.beginPath(); g.moveTo(x - w, y + 1); g.quadraticCurveTo(x, y + 5, x + w * 0.4, y - 1); g.stroke(); }
        g.fillStyle = "#ffd36b"; for (const [x, y] of [[55, 88], [56, 101], [64, 117], [78, 131]]) { ball(g, x + (y > 110 ? 1 : 0), y, 3); g.fill(); }
        // the crest
        g.beginPath(); g.moveTo(58, 40); g.lineTo(46, 22); g.lineTo(65, 29); g.lineTo(66, 8 + Math.sin(t * 3) * 1.5); g.lineTo(79, 26); g.lineTo(92, 15); g.lineTo(90, 32); g.closePath();
        paint(g, radial(g, 70, 28, 2, 30, [[0, "#fff0a8"], [1, "#eaa12f"]]), ink, 2.5);
        // the snout, pointing the way it looks, and the head
        const nose = 118 + s.look * 4;
        g.beginPath(); g.moveTo(90, 47); g.quadraticCurveTo(104, 52, nose, 55); g.quadraticCurveTo(nose + 7, 61, nose, 67); g.quadraticCurveTo(103, 66, 88, 70); g.closePath();
        paint(g, "#ff8f70", ink);
        ball(g, nose + 2, 61, 3.4, 5 + s.talk * 2); paint(g, "#7a2a3a", ink, 2);
        ball(g, 76, 48, 26, 24); paint(g, radial(g, 68, 40, 4, 32, [[0, "#ffb596"], [1, "#fb775c"]]), ink);
        // face: big eyes, mouth under the snout
        face(g, { ...s, talk: 0, mood: s.mood === "wow" ? "idle" : s.mood }, { x: 78, y: 44, gap: 10, r: 5.6, ink, mouthY: 17, mouthW: 4 });
        // the herald's collar, with a pearl, and the old scroll tucked under it
        g.beginPath(); g.moveTo(58, 66); g.quadraticCurveTo(74, 80, 94, 70); g.lineTo(92, 78); g.quadraticCurveTo(74, 89, 57, 74); g.closePath(); paint(g, "#ffd36b", ink, 2.5);
        ball(g, 77, 81, 5.5); paint(g, radial(g, 75, 79, 0, 6, [[0, "#ffffff"], [1, "#b9d8f0"]]), ink, 2);
        g.save(); g.translate(98, 90); g.rotate(-0.35 + Math.sin(t * 2) * 0.1);
        g.beginPath(); g.roundRect(-7, -15, 14, 30, 4); paint(g, "#f6ecd2", ink, 2.2);
        g.strokeStyle = "#a89468"; g.lineWidth = 1.3; for (let k = -8; k <= 8; k += 4) { g.beginPath(); g.moveTo(-3, k); g.lineTo(3, k); g.stroke(); }
        for (const y of [-15, 15]) { ball(g, 0, y, 9, 3.4); paint(g, "#d9a93a", ink, 2); }
        g.restore();
        g.restore();
        // bubbles
        for (let i = 0; i < 5; i++) {
            const k = (t * (0.18 + (i % 2) * 0.05) + i / 5) % 1, x = [128, 24, 138, 34, 122][i] + Math.sin(t * 2 + i) * 4, y = 140 - k * 135, r = 2.5 + (i % 3) * 1.6;
            g.strokeStyle = `rgba(225,248,255,${Math.sin(k * Math.PI) * 0.9})`; g.lineWidth = 1.6; ball(g, x, y, r); g.stroke();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Kip, a scarab
    // ---------------------------------------------------------------------------------------------
    function drawKip(g, s) {
        const ink = "#10242a", t = s.t;
        const bob = Math.sin(t * 3) * 1.8 - s.hop * 18, tilt = Math.sin(s.hop * Math.PI * 2) * 0.1;
        g.save();
        g.fillStyle = radial(g, 80, 86, 8, 76, [[0, "rgba(255,206,110,.4)"], [1, "rgba(255,206,110,0)"]]); ball(g, 80, 86, 76); g.fill();
        // the sand it stands on, and its shadow
        g.beginPath(); g.moveTo(12, 146); g.quadraticCurveTo(52, 126, 90, 136); g.quadraticCurveTo(122, 142, 150, 136); g.quadraticCurveTo(128, 156, 80, 156); g.quadraticCurveTo(32, 156, 12, 146); g.closePath();
        paint(g, "#e8b66d", "#8a5424", 2.5);
        g.fillStyle = "rgba(90,50,15,.3)"; ball(g, 76, 138, 36 - s.hop * 12, 6); g.fill();
        g.save(); g.translate(76, 90 + bob); g.rotate(tilt);
        // legs
        g.lineCap = "round"; g.lineJoin = "round";
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
            const step = Math.sin(t * (s.excite > 0.1 ? 14 : 2.5) + i * 2 + side) * (1 + s.excite * 4);
            for (const [w, c] of [[8, ink], [3.4, "#2f6f73"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(side * 24, -4 + i * 14); g.lineTo(side * (44 - i * 2), 2 + i * 15 + step); g.lineTo(side * (42 - i * 5), 18 + i * 14 + step * 1.4 - bob * 0.5); g.stroke(); }
        }
        // the shell, with its shine sliding round
        ball(g, 0, 10, 36, 36);
        const shell = g.createLinearGradient(-34, -22, 34, 44);
        shell.addColorStop(0, "#7ff0d0"); shell.addColorStop(0.38, "#1f9fa0"); shell.addColorStop(0.68, "#3a4f9a"); shell.addColorStop(1, "#d9a93a");
        paint(g, shell, ink, 3.2);
        g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 46); g.stroke();
        g.strokeStyle = `rgba(235,255,248,${0.55 + Math.sin(t * 1.4) * 0.25})`; g.lineWidth = 5;
        g.beginPath(); g.arc(0, 10, 28, Math.PI * (0.72 + Math.sin(t * 0.9) * 0.08), Math.PI * (1.05 + Math.sin(t * 0.9) * 0.08)); g.stroke();
        // the gold mark of the road's keeper
        for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * 8, 20); g.quadraticCurveTo(side * 26, 18, side * 24, 34); g.quadraticCurveTo(side * 14, 28, side * 8, 20); paint(g, "#ffd36b", ink, 1.6); }
        // the red neckerchief
        g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(0, 14, 24, 0); g.lineTo(6, 20); g.lineTo(0, 12); g.lineTo(-8, 22); g.closePath(); paint(g, "#d9483a", ink, 2.2);
        // antennae ending in little fans
        for (const side of [-1, 1]) {
            const w = Math.sin(t * 2.6 + side) * 0.12 + (s.mood === "sad" ? 0.5 : s.mood === "wow" ? -0.2 : 0);
            g.save(); g.translate(side * 12, -38); g.rotate(side * (0.35 + w));
            g.strokeStyle = ink; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(side * 2, -14, side * 8, -22); g.stroke();
            for (let k = -1; k <= 1; k++) { g.save(); g.translate(side * 8, -22); g.rotate(side * 0.5 + k * 0.55); ball(g, 0, -6, 3.2, 7.5); paint(g, "#ffb84d", ink, 1.8); g.restore(); }
            g.restore();
        }
        // the head
        ball(g, 0, -20, 28, 22); paint(g, radial(g, -8, -28, 3, 34, [[0, "#6fd9c4"], [1, "#1d6a72"]]), ink, 3);
        ball(g, 0, -16, 21, 15); g.fillStyle = "#f6e3bd"; g.fill();
        face(g, s, { y: -20, gap: 9, r: 4.8, ink, mouthY: 12, mouthW: 4.5 });
        g.restore();
        // the ball of sand it never lets go of, with a letter in it
        const roll = Math.sin(t * 1.5) * 0.9;
        g.save(); g.translate(128 + Math.sin(t * 1.5) * 5, 122); g.rotate(roll);
        ball(g, 0, 0, 19); paint(g, radial(g, -6, -7, 2, 24, [[0, "#ffe2a8"], [1, "#b9803f"]]), "#6a3e18", 2.5);
        g.fillStyle = "rgba(106,62,24,.45)"; for (const [x, y] of [[-9, 4], [7, -9], [10, 7], [-3, 12], [-11, -5]]) { ball(g, x, y, 1.7); g.fill(); }
        g.fillStyle = "#6a3e18"; g.font = "800 18px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("K", 0, 1);
        g.restore();
        // blown sand
        for (let i = 0; i < 8; i++) { const k = (t * 0.45 + i / 8) % 1; g.fillStyle = `rgba(255,230,170,${Math.sin(k * Math.PI) * 0.8})`; ball(g, 6 + k * 150, 40 + i * 12 + Math.sin(k * 9 + i) * 4, 1.3); g.fill(); }
        g.restore();
    }

    // ---------------------------------------------------------------------------------------------
    // Pumice, a little stone
    // ---------------------------------------------------------------------------------------------
    const ROCK = [[-6, -50], [20, -44], [40, -24], [44, 6], [34, 32], [8, 42], [-22, 38], [-42, 18], [-44, -14], [-30, -38]];
    function rock(g: CanvasRenderingContext2D, pts: number[][], k = 1) { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * k, y * k)); g.closePath(); }
    function drawPumice(g, s) {
        const ink = "#1c0f12", t = s.t;
        const bob = Math.sin(t * 1.9) * 5 - s.hop * 14, hot = 0.6 + Math.sin(t * 2.8) * 0.2 + s.excite * 0.35;
        g.save();
        // the heat under it
        g.fillStyle = radial(g, 80, 148, 4, 70, [[0, `rgba(255,120,30,${0.75 * hot})`], [1, "rgba(255,90,20,0)"]]); ball(g, 80, 148, 70, 34); g.fill();
        g.fillStyle = radial(g, 80, 80 + bob, 10, 72, [[0, `rgba(255,150,60,${0.3 * hot})`], [1, "rgba(255,150,60,0)"]]); ball(g, 80, 80 + bob, 72); g.fill();
        g.translate(80, 82 + bob);
        g.rotate(Math.sin(t * 1.1) * 0.05 + s.look * 0.04);
        // the crystals growing on its head
        for (const [x, y, w, h, a, c] of [[-14, -44, 8, 24, -0.35, "#b98cff"], [4, -48, 10, 32, 0.08, "#ffb02e"], [19, -40, 7, 20, 0.5, "#ff7ac8"]]) {
            g.save(); g.translate(x, y); g.rotate(a);
            g.fillStyle = radial(g, 0, -h / 2, 1, h, [[0, c + "aa"], [1, c + "00"]]); ball(g, 0, -h / 2, h); g.fill();
            g.beginPath(); g.moveTo(-w / 2, 4); g.lineTo(-w / 2, -h * 0.65); g.lineTo(0, -h); g.lineTo((w as any) / 2, -h * 0.65); g.lineTo((w as any) / 2, 4); g.closePath(); paint(g, c, ink, 2.2);
            g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(-w / 2 + 2, -h * 0.6, 2, (h as any) * 0.45);
            g.restore();
        }
        // the body: porous stone
        rock(g, ROCK); paint(g, radial(g, -14, -18, 6, 68, [[0, "#9a8288"], [0.55, "#675056"], [1, "#3a2830"]]), ink, 3.5);
        g.save(); rock(g, ROCK); g.clip();
        // its glowing seams
        for (const [w, c] of [[6.5, `rgba(255,90,20,${0.55 * hot})`], [2.4, `rgba(255,220,120,${Math.min(1, hot + 0.2)})`]]) {
            g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
            g.moveTo(-46, 8); g.lineTo(-30, 12); g.lineTo(-26, 25); g.lineTo(-12, 30); g.lineTo(-9, 44);
            g.moveTo(46, -8); g.lineTo(31, -12); g.lineTo(27, -27); g.lineTo(15, -34);
            g.moveTo(26, 40); g.lineTo(22, 27); g.lineTo(34, 18);
            g.stroke();
        }
        for (const [x, y, r] of [[-30, -22, 4.5], [-19, -35, 2.6], [32, 4, 3.8], [11, 31, 3], [-36, -2, 2.4], [6, -39, 2.2]]) {
            ball(g, x, y, r, r * 0.85); g.fillStyle = "#2a1a20"; g.fill();
            g.strokeStyle = "rgba(255,220,210,.35)"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
        }
        g.restore();
        // a smoother patch for its face
        ball(g, 0, 0, 27, 22); g.fillStyle = "rgba(40,22,26,.82)"; g.fill();
        face(g, s, { y: -4, gap: 10, r: 5.4, ink: "#ffd98a", mouthY: 13, mouthW: 5, cheeks: "rgba(255,110,50,.45)" });
        g.restore();
        // two floating stone hands
        for (const side of [-1, 1]) {
            const wave = s.mood === "happy" && side > 0 ? Math.sin(t * 11) * 8 - 18 : Math.sin(t * 1.9 + side * 1.3) * 5;
            g.save(); g.translate(80 + side * 59, 100 + bob * 0.6 + wave); g.rotate(side * 0.3);
            rock(g, [[-8, -9], [7, -10], [12, 1], [5, 11], [-9, 8], [-12, -1]]); paint(g, "#6f565c", ink, 2.6);
            g.strokeStyle = `rgba(255,160,60,${hot})`; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 2); g.lineTo(0, -2); g.lineTo(6, 3); g.stroke();
            g.restore();
        }
        // embers
        for (let i = 0; i < 8; i++) {
            const k = (t * (0.3 + (i % 3) * 0.06) + i / 8) % 1, x = 80 + Math.sin(i * 1.9) * 56 + Math.sin(t * 2 + i) * 5, y = 152 - k * 120;
            g.fillStyle = `rgba(255,${150 + (i % 3) * 40},60,${Math.sin(k * Math.PI)})`; ball(g, x, y, 1.4 + (i % 2)); g.fill();
        }
    }

    // each one's voice, when you click it
    const tone = o => Sound.tone(o);
    const note = (n: number) => Sound.midi(n);

    return {
        hollow: {
            mascot: { name: "GLIM", draw: drawGlim },
            voice: () => [84, 91, 88].forEach((n, i) => tone({ t: i * 0.07, f: note(n), type: "sine", d: 0.22, v: 0.05, echo: 0.4 })),
            lines: {
                hello: ["Oh! Light! I mean, hello. I'm the light.", "You're back! My cap's gone all glowy.", "Watch the roots. And the tail. Mostly the tail."],
                start: ["Tap a square and type. Space flips Across and Down.", "Every word we dig up makes it brighter down here."],
                word: ["Dug up!", "That one was buried deep!", "Glowing!", "Oh, I remember that word!", "Another one saved!", "Bright!"],
                win: ["Look at the whole Hollow light up!", "You dug it all up!", "I haven't been this glowy in years."],
                wrong: ["Some of those have gone a bit mouldy.", "A few letters aren't quite ripe."],
                right: ["All fresh! Every letter!", "Not a bad nut in there."],
                idle: ["Stuck? Dig at a crossing.", "I grow when it's quiet. Take your time."],
                reveal: ["Here, I'll shine on it.", "A bit of glow on that one."]
            }
        },
        atlantis: {
            mascot: { name: "MARLOW", draw: drawMarlow },
            voice: () => [72, 79, 84].forEach((n, i) => tone({ t: i * 0.09, f: note(n), f2: note(n) * 1.06, type: "triangle", d: 0.2, v: 0.06, echo: 0.3 })),
            lines: {
                hello: ["Hear ye! Sorry. Old habits. Hello!", "Marlow, formerly royal herald. At your service.", "Announcing: you!"],
                start: ["Tap a square and type. Space flips Across and Down.", "Proclaim your first word whenever you're ready."],
                word: ["Hear ye, a word!", "Splendidly announced!", "Pearl of an answer!", "I'd put that on a scroll!", "Swimmingly done!", "Proclaimed!"],
                win: ["Let it be known across the seven seas!", "A proclamation: you were magnificent!", "The whole city's lights just flickered. That's applause."],
                wrong: ["I couldn't announce a few of those.", "Some letters there are a touch soggy."],
                right: ["Every letter fit for a king!", "Flawless. I checked twice."],
                idle: ["Stuck? Try a crossing word. Drift a little.", "I once waited three tides for a messenger. Take your time."],
                reveal: ["From the royal archive, just for you.", "I'm allowed to tell you this one."]
            }
        },
        dunes: {
            mascot: { name: "KIP", draw: drawKip },
            voice: () => { [620, 760, 690].forEach((f, i) => tone({ t: i * 0.05, f, f2: f * 1.3, type: "square", d: 0.04, v: 0.025 })); tone({ t: 0.17, f: 190, f2: 120, type: "sine", d: 0.14, v: 0.09 }); },
            lines: {
                hello: ["Kip here! Careful where you put your feet.", "Hi! Roll with me.", "You made it! The sand didn't."],
                start: ["Tap a square and type. Space flips Across and Down.", "One letter at a time. That's how you roll a ball."],
                word: ["Signposted!", "That one goes back on the road!", "Nicely rolled!", "Solid as a milestone!", "Dug it right up!", "Straight and true!"],
                win: ["The whole road's showing again!", "You did it! I'm doing my happy shuffle.", "That's going on a sign. A big one."],
                wrong: ["A few of those signs point the wrong way.", "Some sand got into those letters."],
                right: ["Every sign points true!", "Not one wrong turn!"],
                idle: ["Stuck? Take the crossroad.", "Slow rolling is still rolling."],
                reveal: ["Here, I painted that sign myself.", "Shortcut! Don't tell the camels."]
            }
        },
        cave: {
            mascot: { name: "PUMICE", draw: drawPumice },
            voice: () => { tone({ f: 130, f2: 95, type: "triangle", d: 0.18, v: 0.14 }); tone({ t: 0.1, f: note(76), type: "sine", d: 0.3, v: 0.05, echo: 0.35 }); },
            lines: {
                hello: ["...Oh. Hello. I was being a rock.", "Pumice. I float. It's my whole thing.", "You came back. My seams are all warm."],
                start: ["Tap a square and type. Space flips Across and Down.", "One word. Then another. Rocks are patient."],
                word: ["Solid.", "Rock solid!", "That cooled it down.", "Set in stone!", "A gem!", "That one stays."],
                win: ["The whole cave just sighed. In a good way.", "You did it. I might crack. Happily.", "Solid work. The solidest."],
                wrong: ["Some of those are still molten.", "A few letters haven't set."],
                right: ["All set solid.", "Not one crack in it."],
                idle: ["Stuck? Chip at a crossing word.", "I sat still for a thousand years once. No rush."],
                reveal: ["Here. I'll light that one up.", "Cracked it open for you."]
            }
        }
    };
}
