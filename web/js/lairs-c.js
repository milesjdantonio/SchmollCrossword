// The lairs of the showmen and the keepers: the Sphinx's hall of riddles, the Ringmaster's centre ring, the inside of
// Glitch's broken machine, Mega Unit X's shredding floor and the Phantom Librarian's backwards stacks.

// ---- The Sphinx: a roofless hall of riddles at night, a great hourglass running ----
Lairs.register("desert", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#080a2c"], [0.45, "#1d1c58"], [0.75, "#5a3060"], [1, "#3a1e30"]]);
        k.stars(210, 620, "#ffeec8");
        // the disc of gold behind it all
        k.glow(1200, 330, 520, "#ffb84a", 0.5);
        k.circle(1200, 330, 218, k.lin([[0, "#fff0b0"], [0.55, "#e8ac3c"], [1, "#9a5a18"]]));
        [236, 262].forEach(R => k.circle(1200, 330, R, "none", { stroke: "#e8ac3c", "stroke-width": R > 250 ? 3 : 7, opacity: 0.8 }));
        for (let i = 0; i < 48; i++) k.at(1200, 330, () => k.poly([[-7, -276], [0, -276 - (i % 2 ? 42 : 88)], [7, -276]], "#d8962c", { opacity: 0.75 }), { r: i * 7.5 });
        k.circle(1200, 330, 172, "none", { stroke: "#8a4e14", "stroke-width": 5, opacity: 0.7 });
        // questions written in the stars
        const mark = (x, y, s) => k.at(x, y, () => { const pts = [[-28, -34], [-6, -52], [24, -44], [32, -18], [12, 0], [0, 18], [0, 36]]; k.line("M" + pts.map(p => p.join(" ")).join("L"), "#c8d4ff", 2, { opacity: 0.5 }); pts.forEach(([a, b]) => k.glint(a, b, 8, "#fff")); k.glint(0, 62, 11, "#fff"); }, { s });
        mark(520, 150, 1.2); mark(840, 220, 0.8); mark(270, 90, 0.7);
        // pyramids and dunes beyond the hall
        [[640, 280, 250], [900, 200, 360], [420, 190, 420]].forEach(([x, w, y]) => { k.poly([[x - w, 760], [x, 760 - w * 1.05], [x + w, 760]], "#3a2250"); k.poly([[x, 760 - w * 1.05], [x + w, 760], [x + w * 0.25, 760]], "#241438"); });
        k.ridge(720, 26, 8, "#4a2a48", { smooth: true });
        // the columns, near and tall, cut with signs
        const sign = (x, y, i) => k.at(x, y, () => { const g = { stroke: "#4a2c10", "stroke-width": 5 };
            if (i % 6 === 0) { k.path("M-16 0Q0 -17 16 0Q0 17 -16 0Z", "none", g); k.circle(0, 0, 5, "#4a2c10"); }
            else if (i % 6 === 1) k.line("M-16 -10l8 8l8 -8l8 8l8 -8M-16 8l8 8l8 -8l8 8l8 -8", "#4a2c10", 4.5);
            else if (i % 6 === 2) { k.circle(0, -8, 9, "none", g); k.line("M0 1V19M-12 7H12", "#4a2c10", 5); }
            else if (i % 6 === 3) k.line("M-14 16C-14 -4 14 8 12 -10C10 -22 -8 -18 -6 -8", "#4a2c10", 5);
            else if (i % 6 === 4) k.line("M-14 14V-8L0 -18L14 -8V14M-5 14V0H5V14", "#4a2c10", 4.5);
            else k.line("M-15 12Q-4 -20 4 -2L16 -16M-8 12H14", "#4a2c10", 5); });
        const column = (x, w, top, tone) => {
            const body = k.lin([[0, tone[0]], [0.35, tone[1]], [1, tone[2]]], 0, 0, 1, 0);
            k.rect(x - w / 2, top, w, 960 - top, body);
            for (let i = -1; i <= 1; i++) k.line(`M${x + i * w * 0.28} ${top + 60}V900`, tone[2], 4, { opacity: 0.55 });
            k.path(`M${x - w * 0.52} ${top + 6}Q${x - w * 1.05} ${top - 60} ${x - w * 0.8} ${top - 78}H${x + w * 0.8}Q${x + w * 1.05} ${top - 60} ${x + w * 0.52} ${top + 6}Z`, body, { stroke: "#3a2010", "stroke-width": 5 });
            for (let i = -3; i <= 3; i++) k.path(`M${x + i * w * 0.15} ${top + 2}Q${x + i * w * 0.27} ${top - 36} ${x + i * w * 0.24} ${top - 70}`, "none", { stroke: i % 2 ? "#2c7a8a" : "#a8442c", "stroke-width": w * 0.08 });
            k.rect(x - w * 0.86, top - 100, w * 1.72, 24, body, { stroke: "#3a2010", "stroke-width": 5 });
            [top + 22, top + 46, 790, 814].forEach((y, i) => k.rect(x - w / 2 - 5, y, w + 10, 13, i % 2 ? "#2c7a8a" : "#a8442c"));
            for (let y = top + 110, i = Math.floor(r(0, 6)); y < 760; y += 66, i += 1 + Math.floor(r(0, 3))) sign(x + (i % 2 ? 13 : -13), y, i);
        };
        column(420, 56, 360, ["#8a6440", "#a87e50", "#4a3028"]); column(700, 40, 440, ["#6a4c40", "#80603e", "#3a2630"]);
        column(62, 122, 190, ["#d8a860", "#f0c880", "#6a4420"]); column(1545, 112, 150, ["#c8904c", "#e8b868", "#58341c"]);
        // two seated cats of stone keeping the way
        const cat = (x, flip) => k.group(`translate(${x} 800) scale(${flip} 1)`, () => { k.path("M-76 0L-70 -26H-48C-62 -96 -30 -128 -6 -140C-20 -158 -22 -190 -14 -216L6 -194Q20 -200 34 -194L54 -218C62 -186 56 -160 42 -142C66 -122 62 -60 56 -26H88L92 0Z", k.lin([[0, "#4a4a6a"], [1, "#16162c"]]), { stroke: "#c89a50", "stroke-width": 3 }); [4, 36].forEach(e => k.oval(e, -170, 6, 4, "#ffd23f")); k.line("M-8 -134Q20 -116 44 -134", "#c89a50", 8); k.circle(18, -118, 8, "#c89a50"); });
        cat(205, 1); cat(1410, -1);
        // the hourglass, running
        k.at(318, 556, () => {
            k.rect(-118, -198, 236, 28, "#c89038", { rx: 8, stroke: "#4a2c10", "stroke-width": 5 }); k.rect(-118, 170, 236, 28, "#c89038", { rx: 8, stroke: "#4a2c10", "stroke-width": 5 });
            [-100, 100].forEach(x => k.line(`M${x} -170V170`, "#a8722c", 15));
            const glass = "M-82 -170C-82 -80 -12 -40 -7 0C-12 40 -82 80 -82 170H82C82 80 12 40 7 0C12 -40 82 -80 82 -170Z";
            k.path(glass, "#bfe4ff", { opacity: 0.2 });
            k.path("M-60 -92Q0 -70 60 -92C42 -52 12 -34 5 -4H-5C-12 -34 -42 -52 -60 -92Z", "#ffcf6a");
            k.path("M-80 168Q-30 90 0 76Q30 90 80 168Z", "#ffcf6a");
            k.line("M0 -4V80", "#ffe0a0", 4);
            k.path(glass, "none", { stroke: "#d8f0ff", "stroke-width": 5, opacity: 0.85 }); k.path("M-66 -156C-66 -96 -32 -62 -20 -38", "none", { stroke: "#fff", "stroke-width": 6, opacity: 0.6, "stroke-linecap": "round" });
        });
        // the floor, laid out as a crossword
        k.rect(-120, 800, 1840, 220, k.lin([[0, "#b8804a"], [1, "#4a2a18"]]));
        for (let row = 0; row < 4; row++) { const y0 = 800 + row * 22 + row * row * 5, y1 = 800 + (row + 1) * 22 + (row + 1) * (row + 1) * 5; for (let i = -12; i < 12; i++) { const f = (v, j) => 800 + j * 112 * (1 + (v - 800) / 170); const black = (i * 5 + row * 3 + 100) % 7 === 0; k.poly([[f(y0, i), y0], [f(y0, i + 1), y0], [f(y1, i + 1), y1], [f(y1, i), y1]], black ? "#2a1810" : "none", { stroke: "#6a421e", "stroke-width": 3 }); if (!black && (i + row * 4 + 80) % 9 === 0) k.text((f(y0, i) + f(y1, i + 1)) / 2, y1 - 5, k.pick("RIDDLESAND".split("")), (y1 - y0) * 0.85, "#3a2010", { opacity: 0.75 }); } }
        k.line("M-100 800H1700", "#e8bc70", 6);
        // sand drifted in
        [[60, 330], [1560, 300], [700, 200]].forEach(([x, w]) => k.path(`M${x - w} 920Q${x - w * 0.3} ${820 + r(-14, 20)} ${x} ${830 + r(-14, 20)}Q${x + w * 0.4} 830 ${x + w} 920Z`, k.lin([[0, "#e8b868"], [1, "#8a5828"]])));
        // the bowls of fire
        [470, 1050].forEach(x => { k.line(`M${x - 28} 812L${x - 6} 722M${x + 28} 812L${x + 6} 722`, "#8a6030", 11); k.path(`M${x - 56} 690Q${x - 46} 742 ${x} 744Q${x + 46} 742 ${x + 56} 690Z`, "#c89038", { stroke: "#4a2c10", "stroke-width": 5 }); k.path(`M${x - 38} 692C${x - 50} 640 ${x - 12} 648 ${x - 12} 598C${x + 6} 628 ${x + 12} 640 ${x + 10} 654C${x + 22} 648 ${x + 26} 628 ${x + 26} 628C${x + 52} 658 ${x + 44} 684 ${x + 38} 692Z`, k.lin([[0, "#ff6a1f"], [1, "#ffd23f"]])); k.path(`M${x - 18} 692C${x - 24} 666 ${x} 668 ${x - 2} 642C${x + 22} 664 ${x + 22} 684 ${x + 16} 692Z`, "#fff2a8"); });
    },
    air(k) {
        const r = k.r;
        // tablets of riddles hanging in the air
        [[150, 150, -10], [560, 300, 8], [760, 90, -6], [1440, 120, 12], [1010, 640, -8], [120, 520, 7], [1500, 520, -12]].forEach(([x, y, t]) => k.at(x, y, () => { k.glow(0, 0, 86, "#ffd878", 0.4); k.path("M-34 -44L30 -48L38 40L-32 46Z", k.lin([[0, "#f0cc84"], [1, "#a8743c"]]), { stroke: "#5a3814", "stroke-width": 4 }); k.text(2, 18, k.pick(["?", "?", "A", "W", "R"]), 54, "#4a2c10"); }, { r: t, s: r(0.7, 1) }));
        k.each(60, () => k.circle(r(0, 1600), r(150, 860), r(1.2, 3.6), "#ffdc96", { opacity: r(0.3, 0.8) }));
    },
    light(k) {
        [470, 1050].forEach(x => { k.glow(x, 660, 250, "#ff9a2e", 0.65); k.glow(x, 806, 160, "#ffc060", 0.4, 46); });
        k.glow(1200, 330, 300, "#ffd46a", 0.35); k.glow(318, 630, 190, "#ffcf6a", 0.35); k.glow(205, 630, 40, "#ffd23f", 0.8, 26); k.glow(1410, 630, 40, "#ffd23f", 0.8, 26);
    },
    wild(k) {
        const r = k.r;
        // the riddle turns on you: sand pours from the dark, and the stone eyes burn
        [[250, 40], [640, 24], [900, 32], [1360, 46], [1020, 16]].forEach(([x, w]) => { k.path(`M${x - w / 2} -100C${x - w * 0.3} 300 ${x - w * 0.9} 560 ${x - w * 1.6} 880H${x + w * 1.6}C${x + w * 0.8} 560 ${x + w * 0.4} 300 ${x + w / 2} -100Z`, k.lin([[0, "#ffe0a0", 0.85], [1, "#d89a48", 0.9]])); k.each(36, () => k.circle(x + r(-w * 2, w * 2), r(0, 880), r(1.5, 5), "#fff0c4", { opacity: r(0.4, 1) })); k.oval(x, 880, w * 3.4, 30, "#e8b868"); });
        [[205, 1], [1410, -1]].forEach(([x, f]) => [4, 36].forEach(e => { k.glow(x + e * f, 630, 56, "#ff2a2a", 1); k.oval(x + e * f, 630, 9, 6, "#ffe0d0"); }));
        k.crack(62, 300, 1.5, 420, "#ff7a3a", 7, 2); k.crack(1545, 260, 1.7, 460, "#ff7a3a", 7, 2); k.crack(1200, 330, 2.4, 330, "#fff2c0", 6, 2);
        k.glow(1200, 330, 430, "#ff5a2a", 0.4);
        k.each(22, () => { const x = r(0, 1600), y = r(0, 520); k.text(x, y, "?", r(40, 92), "#ffe0a0", { opacity: r(0.4, 0.85), transform: `rotate(${k.n(r(-35, 35))} ${k.n(x)} ${k.n(y)})` }); });
    }
});

// ---- The Ringmaster: the centre ring under the big top, every light on you ----
Lairs.register("carnival", {
    move: "sway",
    pivot: [800, -200],
    back(k) {
        const r = k.r;
        k.sky([[0, "#2a0818"], [1, "#12040e"]]);
        // the canvas of the tent, striped to its peak
        const peak = [800, -190];
        for (let i = -11; i < 11; i++) { const a = i * 165, b = (i + 1) * 165; k.path(`M${peak[0]} ${peak[1]}Q${800 + a * 0.5} 190 ${800 + a * 1.25} 640H${800 + b * 1.25}Q${800 + b * 0.5} 190 ${peak[0]} ${peak[1]}Z`, i % 2 ? k.lin([[0, "#6a1020"], [1, "#a81e30"]]) : k.lin([[0, "#8a6a52"], [1, "#d8b88a"]])); }
        k.fill(k.rad([[0, "#12040e", 0], [0.6, "#12040e", 0.35], [1, "#12040e", 0.85]], 0.62, 0.42, 0.62));
        // the king poles
        [[360, -1], [1500, 1]].forEach(([x, d]) => { k.line(`M${x} 900L${x - d * 90} -80`, "#1c0a0c", 34); k.line(`M${x} 900L${x - d * 90} -80`, "#c8923c", 20); for (let y = 100; y < 800; y += 130) k.circle(x - (d * 90 * (900 - y)) / 980, y, 17, "#ffd878"); });
        // the crowd, row on row, in the dark
        for (let row = 0; row < 4; row++) {
            const y = 560 + row * 50, tone = ["#1c0a18", "#240d1c", "#2c1022", "#34122a"][row];
            k.path(`M-120 ${y - 6}Q800 ${y + 62} 1720 ${y - 6}V960H-120Z`, tone);
            for (let x = -40 + (row % 2) * 26; x < 1660; x += 52) { const cy = y + Math.sin(((x + 120) / 1840) * Math.PI) * 33 - 10 + r(-7, 7); k.circle(x + r(-8, 8), cy, r(14, 19), tone, { stroke: "#52203c", "stroke-width": 2.5 }); if (r() < 0.2) [-6, 6].forEach(e => k.circle(x + e, cy - 2, 2.6, "#ffd878", { opacity: 0.85 })); }
        }
        // the ring
        k.oval(800, 900, 860, 180, k.lin([[0, "#d8a468"], [1, "#8a5428"]]));
        k.oval(800, 900, 860, 180, "none", { stroke: "#e8404c", "stroke-width": 44 }); k.oval(800, 900, 860, 180, "none", { stroke: "#fff0d8", "stroke-width": 44, "stroke-dasharray": "70 70" }); k.oval(800, 874, 862, 178, "none", { stroke: "#ffd23f", "stroke-width": 9 });
        k.at(800, 858, () => { const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? 0.45 : 1; pts.push([Math.cos(a) * 150 * d, Math.sin(a) * 36 * d]); } k.poly(pts, "#a8283c", { opacity: 0.8 }); });
        // the flying trapeze platforms and the high wire
        k.line("M262 250Q860 292 1424 214", "#e8d4b0", 3);
        [[272, 250], [1414, 216]].forEach(([x, y]) => { k.rect(x - 54, y, 108, 16, "#e8404c", { stroke: "#ffd23f", "stroke-width": 4 }); k.line(`M${x - 44} ${y + 16}L${x} ${y + 66}L${x + 44} ${y + 16}`, "#c8923c", 5); });
        // bunting
        [[-60, 118, 520, 80], [520, 80, 1080, 128], [1080, 128, 1660, 92]].forEach(([x0, y0, x1, y1]) => { const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 90; k.line(`M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`, "#f0dcb8", 3); for (let i = 1; i < 14; i++) { const t = i / 14, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1; k.poly([[x - 15, y], [x + 15, y + 2], [x, y + 40]], ["#ffd23f", "#e8404c", "#4fb0e8", "#7ad86a"][i % 4]); } });
        // the cannon
        k.at(210, 770, () => { k.at(0, 0, () => { k.path("M-70 -42L170 -58Q188 0 170 58L-70 46Q-104 0 -70 -42Z", k.lin([[0, "#5a7ad8"], [1, "#1c2858"]]), { stroke: "#0c1030", "stroke-width": 6 }); [-20, 60, 138].forEach(x => k.line(`M${x} ${-50 - x * 0.04}V${52 + x * 0.03}`, "#ffd23f", 14)); k.oval(176, 0, 18, 55, "#0a0614", { stroke: "#ffd23f", "stroke-width": 8 }); k.text(26, 22, "★", 60, "#fff0a0"); }, { r: -27 }); k.circle(-26, 56, 70, "#a8283c", { stroke: "#ffd23f", "stroke-width": 10 }); for (let i = 0; i < 8; i++) k.at(-26, 56, () => k.line("M0 0V-66", "#ffd23f", 7), { r: i * 45 }); k.circle(-26, 56, 15, "#ffd23f"); });
        [[470, 856], [506, 842], [490, 878]].forEach(([x, y]) => k.circle(x, y, 22, k.rad([[0, "#6a6a8a"], [1, "#141424"]], 0.35, 0.3)));
        // the shell game, with the page under one of them
        k.at(1235, 800, () => { k.path("M-190 0H190L212 108H-212Z", "#4a1c5a", { stroke: "#ffd23f", "stroke-width": 5 }); for (let i = -4; i <= 4; i++) k.path(`M${i * 44 - 22} 4q22 34 44 0Z`, "#ffd23f"); [[-110, 0], [8, -56], [122, 0]].forEach(([x, y]) => k.path(`M${x - 46} ${y}Q${x - 38} ${y - 96} ${x} ${y - 98}Q${x + 38} ${y - 96} ${x + 46} ${y}Z`, k.lin([[0, "#ff6a74"], [1, "#8a1428"]]), { stroke: "#3a0814", "stroke-width": 5 })); k.at(8, -22, () => { k.rect(-30, -22, 60, 40, "#f4ecd2"); for (let i = -12; i < 14; i += 10) k.line(`M-20 ${i}H18`, "#7a6a44", 3); }, { r: -8 }); });
        // juggling pins and a strongman's bar
        [[1490, 790, -16], [1540, 812, 22], [1446, 822, 70]].forEach(([x, y, t]) => k.at(x, y, () => { k.path("M-9 -62Q-6 -86 0 -86Q6 -86 9 -62L7 -38Q28 0 18 44H-18Q-28 0 -7 -38Z", "#fff4e0", { stroke: "#3a0814", "stroke-width": 4 }); k.rect(-20, -4, 40, 18, "#e8404c"); }, { r: t }));
        k.line("M560 868H760", "#8a8aa8", 13); [558, 764].forEach(x => k.circle(x, 868, 36, k.rad([[0, "#5a5a7a"], [1, "#101020"]], 0.35, 0.3)));
    },
    air(k) {
        const r = k.r;
        // trapezes swinging, balloons loose in the roof
        [[520, 330], [1000, 250], [720, 140]].forEach(([x, y]) => { k.line(`M${x - 46} -80V${y}M${x + 46} -80V${y}`, "#f0dcb8", 3.5); k.line(`M${x - 58} ${y}H${x + 58}`, "#ffd23f", 11); });
        [[120, 260], [186, 330], [1310, 120], [1472, 330], [1560, 250], [880, 420]].forEach(([x, y]) => { const c = k.pick(["#e8404c", "#ffd23f", "#4fb0e8", "#7ad86a", "#c87ae8"]); k.line(`M${x} ${y + 42}q-18 40 6 76t-4 70`, "#e8d4b0", 2, { opacity: 0.8 }); k.oval(x, y, 33, 42, c); k.poly([[x - 7, y + 48], [x + 7, y + 48], [x, y + 38]], c); k.oval(x - 12, y - 15, 7, 12, "#fff", { opacity: 0.55 }); });
        k.each(60, () => k.at(r(0, 1600), r(0, 860), () => k.rect(-7, -3.5, 14, 7, k.pick(["#e8404c", "#ffd23f", "#4fb0e8", "#fff", "#7ad86a"]), { opacity: 0.85 }), { r: r(-90, 90) }));
    },
    light(k) {
        const r = k.r;
        // the spotlights crossing on the ring, and the bulbs round the roof
        k.shaft(120, -80, -38, 1160, 46, 380, "#fff2c0", 0.3); k.shaft(1520, -80, 28, 1120, 46, 360, "#c8e4ff", 0.28); k.shaft(800, -190, 0, 1100, 40, 560, "#ffd8a0", 0.17);
        k.glow(830, 860, 430, "#fff0c0", 0.5, 110);
        for (let x = -40; x <= 1660; x += 54) { const y = 548 + Math.sin(((x + 120) / 1840) * Math.PI) * 33; k.glow(x, y, 22, "#ffd878", 0.95); k.circle(x, y, 4.5, "#fffbe8"); }
        [[272, 236], [1414, 202]].forEach(([x, y]) => k.glow(x, y, 80, "#ffb04a", 0.7));
    },
    wild(k) {
        const r = k.r;
        // the show goes wrong: hoops alight, red lamps, knives in the canvas
        [[150, 380, 112], [1480, 560, 128], [640, 180, 84]].forEach(([x, y, R]) => { k.glow(x, y, R * 1.9, "#ff6a1f", 0.55); k.circle(x, y, R, "none", { stroke: "#8a1c10", "stroke-width": 16 }); k.each(38, () => { const a = r(0, 6.28), bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R, l = r(28, 74); k.path(`M${k.n(bx - 13)} ${k.n(by)}Q${k.n(bx - 14)} ${k.n(by - l * 0.5)} ${k.n(bx + r(-14, 14))} ${k.n(by - l)}Q${k.n(bx + 15)} ${k.n(by - l * 0.4)} ${k.n(bx + 13)} ${k.n(by)}Q${k.n(bx)} ${k.n(by + 14)} ${k.n(bx - 13)} ${k.n(by)}Z`, k.pick(["#ff6a1f", "#ffb02e", "#ffe27a"]), { opacity: 0.88 }); }); });
        k.shaft(400, -80, -18, 1100, 40, 300, "#ff2a4a", 0.35); k.shaft(1200, -80, 14, 1100, 40, 300, "#ff2a4a", 0.35);
        [[420, 90, 140], [1190, 330, 214], [90, 120, 120], [1380, 70, 196], [900, 60, 168]].forEach(([x, y, t]) => k.at(x, y, () => { k.path("M0 -64L13 0L-13 0Z", "#e8f0ff", { stroke: "#4a4a6a", "stroke-width": 3 }); k.rect(-18, 0, 36, 8, "#ffd23f"); k.rect(-7, 8, 14, 34, "#7a2430"); }, { r: t }));
        k.each(80, () => { const x = r(0, 1600), y = r(0, 880); k.glint(x, y, r(7, 22), k.pick(["#ffd23f", "#ff6a74", "#fff"]), r(0.6, 1)); });
    }
});

// ---- Glitch: inside the broken machine, the picture tearing itself apart ----
Lairs.register("arcade", {
    move: "drift",
    back(k) {
        const r = k.r;
        k.sky([[0, "#07021a"], [0.55, "#1c0740"], [1, "#05010f"]]);
        const vx = 1130, vy = 360;
        k.glow(vx, vy, 560, "#7a2aff", 0.55);
        // the tunnel of the machine: frame inside frame, down to where it lives
        for (let i = 12; i >= 1; i--) { const s = Math.pow(1.36, i) * 0.075, x0 = vx - vx * s * 1.1 - 40 * s, y0 = vy - vy * s * 1.15, w = 1700 * s * 1.1, h = 1050 * s * 1.15; k.rect(x0, y0, w, h, "none", { stroke: i % 2 ? "#ff2bd6" : "#2bf0ff", "stroke-width": 1.5 + s * 5, opacity: Math.min(0.75, 0.2 + s) * 0.8, rx: 20 * s }); }
        for (const [x, y] of [[-100, -100], [400, -100], [1000, -100], [1700, -100], [-100, 360], [1700, 330], [-100, 940], [330, 940], [800, 940], [1250, 940], [1700, 940]]) k.line(`M${vx} ${vy}L${x} ${y}`, "#5a2ad8", 3, { opacity: 0.55 });
        k.rect(vx - 66, vy - 46, 132, 92, "#02000a", { stroke: "#fff", "stroke-width": 4 });
        // the circuit board underfoot
        k.rect(-120, 770, 1840, 250, k.lin([[0, "#12063a"], [1, "#04020e"]]));
        for (let x = -1500; x <= 3100; x += 150) k.line(`M${vx + (x - vx) * 0.26} 770L${x} 940`, "#8a2aff", 2.5, { opacity: 0.8 });
        [772, 790, 816, 850, 896].forEach(y => k.line(`M-100 ${y}H1700`, "#8a2aff", 2.5, { opacity: 0.8 }));
        k.each(34, () => { let x = r(-60, 1660), y = r(782, 890), d = `M${k.n(x)} ${k.n(y)}`; for (let i = 0; i < 3; i++) { const run = r(24, 90) * (r() > 0.5 ? 1 : -1); x += run; d += `H${k.n(x)}`; y += r(6, 22); d += `L${k.n(x + 12)} ${k.n(y)}`; x += 12; } const c = k.pick(["#2bf0ff", "#ff2bd6", "#7dff6b"]); k.line(d, c, 3, { opacity: 0.75 }); k.circle(x, y, 5, c); });
        // broken cabinets, their screens spilling
        const cabinet = (x, y, s, turn, body, word, screen) => k.at(x, y, () => {
            k.path("M-96 220V-120L-66 -222H88L96 -120L60 -62L96 -34V220Z", body, { stroke: "#02000a", "stroke-width": 8 });
            k.rect(-70, -208, 150, 46, "#ffd23f", { rx: 6 }); k.text(5, -173, "ARCADE", 30, "#3a0d6b");
            k.path("M-80 -146H66L52 -66H-80Z", "#02000a", { stroke: screen, "stroke-width": 6 }); k.text(-10, -92, word, 40, screen);
            for (let i = 0; i < 5; i++) k.rect(r(-76, 20), r(-140, -76), r(16, 60), r(3, 8), k.pick(["#ff2bd6", "#2bf0ff", "#fff"]), { opacity: 0.8 });
            k.path("M-96 -34H96L80 4H-82Z", "#1c0c3a"); k.line("M-46 -12V-34", "#c8c8e8", 7); k.circle(-46, -40, 12, "#ff3a5a"); [8, 36, 64].forEach(b => k.circle(b, -14, 9, k.pick(["#2bf0ff", "#7dff6b", "#ffd23f"])));
            k.line("M-60 40V190M60 40V190", screen, 5, { opacity: 0.6 }); k.crack(-20, -120, 0.6, 90, "#fff", 2.5, 1);
        }, { s, r: turn });
        cabinet(130, 640, 1.1, -7, "#5a1a9a", "ERR0R", "#7dff6b"); cabinet(1490, 650, 1, 11, "#1a4a9a", "404", "#2bf0ff"); cabinet(380, 720, 0.62, 14, "#9a1a6a", "????", "#ff2bd6");
        // the high scores, ruined
        k.at(340, 235, () => { k.rect(-180, -108, 360, 216, "#0a0420", { stroke: "#2bf0ff", "stroke-width": 6, rx: 10 }); k.text(0, -62, "HIGH SC0RE", 38, "#ffd23f"); ["1ST  ######", "2ND  W%RD$", "3RD  --!--", "YOU  000000"].forEach((t, i) => k.text(0, -16 + i * 34, t, 28, ["#7dff6b", "#ff2bd6", "#2bf0ff", "#fff"][i])); k.line("M-186 22H196", "#ff2bd6", 7, { opacity: 0.7 }); }, { r: -5 });
        // invaders
        const bug = (x, y, p, c) => ["0010000100", "0001001000", "0011111100", "0110110110", "1111111111", "1011111101", "1010000101", "0001001000"].forEach((row, j) => [...row].forEach((b, i) => { if (b === "1") k.rect(x + i * p, y + j * p, p + 0.5, p + 0.5, c); }));
        bug(660, 90, 8, "#7dff6b"); bug(60, 70, 6, "#ff2bd6"); bug(1450, 120, 9, "#2bf0ff"); bug(900, 640, 5, "#ffd23f");
        // scan lines over all of it
        for (let y = 0; y < 900; y += 8) k.rect(-100, y, 1800, 2.4, "#000", { opacity: 0.2 });
    },
    air(k) {
        const r = k.r;
        // data come loose: blocks, hearts, letters in boxes
        k.each(46, () => { const x = r(0, 1600), y = r(40, 840), p = r(8, 30), c = k.pick(["#2bf0ff", "#ff2bd6", "#ffe066", "#7dff6b"]); k.rect(x, y, p, p, c, { opacity: r(0.35, 0.85) }); k.rect(x + p * 0.5, y - p * 0.4, p, p, "none", { stroke: c, "stroke-width": 2, opacity: 0.5 }); });
        [[200, 460], [610, 700], [790, 200], [1370, 440], [1010, 110]].forEach(([x, y]) => { k.rect(x - 28, y - 28, 56, 56, "#12063a", { stroke: "#2bf0ff", "stroke-width": 4 }); k.text(x, y + 16, k.pick(["#", "?", "&amp;", "0", "1", "%"]), 44, "#fff"); });
        const heart = (x, y, p, c) => ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"].forEach((row, j) => [...row].forEach((b, i) => { if (b === "1") k.rect(x + i * p, y + j * p, p + 0.5, p + 0.5, c); }));
        heart(470, 90, 8, "#ff3a7a"); heart(530, 90, 8, "#ff3a7a"); heart(590, 90, 8, "#3a1a4a");
    },
    light(k) {
        const r = k.r;
        k.glow(1130, 360, 300, "#c86aff", 0.6); k.glow(340, 235, 300, "#2bf0ff", 0.25); k.glow(130, 540, 220, "#7dff6b", 0.3); k.glow(1490, 540, 220, "#2bf0ff", 0.35); k.glow(800, 850, 800, "#ff2bd6", 0.22, 110);
        k.each(36, () => k.glow(r(0, 1600), r(776, 890), r(10, 22), k.pick(["#2bf0ff", "#ff2bd6", "#7dff6b"]), 0.95));
    },
    wild(k) {
        const r = k.r;
        // the picture tears into bars
        k.each(28, () => { const y = r(0, 880), h = r(6, 34), x = r(-100, 1100), w = r(200, 900) * (y > 120 && y < 780 && x > 150 && x < 1000 ? 0.35 : 1), c = k.pick(["#ff2bd6", "#2bf0ff", "#7dff6b", "#fff"]); k.rect(x, y, w, h, c, { opacity: r(0.2, 0.55) }); k.rect(x + r(-40, 40), y + h, w * 0.6, h * 0.4, "#000", { opacity: 0.6 }); });
        k.each(120, () => { const side = r() > 0.5, x = side ? r(-20, 220) : r(1390, 1620); k.rect(x, r(0, 890), r(8, 30), r(8, 30), k.pick(["#ff2bd6", "#2bf0ff", "#02000a", "#fff"]), { opacity: r(0.5, 1) }); });
        [[800, 90, "FATAL ERR0R", 72], [320, 520, "SYSTEM FAILURE", 44], [1180, 860, "C0RRUPTED", 58]].forEach(([x, y, t, s]) => { k.text(x - 7, y, t, s, "#2bf0ff", { opacity: 0.9 }); k.text(x + 7, y + 3, t, s, "#ff2bd6", { opacity: 0.9 }); k.text(x, y, t, s, "#fff"); });
    }
});

// ---- Mega Unit X: the floor of the factory, where the page goes into the shredder line by line ----
Lairs.register("robot", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#10151f"], [0.6, "#2a3446"], [1, "#12161e"]]);
        // the walls: plate on plate, riveted
        for (let x = -100; x < 1700; x += 200) for (let y = -60; y < 700; y += 190) { k.rect(x + 3, y + 3, 194, 184, k.pick(["#1d2534", "#232d3e", "#1a2130"]), { stroke: "#0a0e16", "stroke-width": 3 }); [[16, 16], [178, 16], [16, 168], [178, 168]].forEach(([a, b]) => k.circle(x + a + 3, y + b + 3, 5, "#56647e")); }
        // windows onto the foundry's fire
        [[560, 330], [760, 330]].forEach(([x, y]) => { k.rect(x - 78, y - 120, 156, 240, k.lin([[0, "#5a1c14"], [1, "#ff9a2e"]]), { stroke: "#0a0e16", "stroke-width": 14, rx: 8 }); k.line(`M${x} ${y - 120}v240M${x - 78} ${y - 38}h156M${x - 78} ${y + 44}h156`, "#0a0e16", 8); });
        // great gears
        const gear = (x, y, R, teeth, body, edge) => { let d = ""; for (let i = 0; i < teeth * 4; i++) { const a = (i / (teeth * 4)) * Math.PI * 2, f = i % 4 < 2 ? 1.16 : 0.96; d += (i ? "L" : "M") + `${k.n(x + Math.cos(a) * R * f)} ${k.n(y + Math.sin(a) * R * f)}`; } k.path(d + "Z", body, { stroke: edge, "stroke-width": 5 }); k.circle(x, y, R * 0.7, "none", { stroke: edge, "stroke-width": 7, opacity: 0.6 }); for (let i = 0; i < 6; i++) k.at(x, y, () => k.oval(0, -R * 0.46, R * 0.13, R * 0.18, "#10151f"), { r: i * 60 }); k.circle(x, y, R * 0.18, edge); k.circle(x, y, R * 0.08, "#10151f"); };
        gear(60, 220, 190, 16, "#3a465c", "#7a8aa8"); gear(318, 390, 92, 10, "#6a5028", "#c89a50"); gear(1580, 120, 170, 14, "#3a465c", "#7a8aa8"); gear(1390, -10, 90, 10, "#6a5028", "#c89a50"); gear(820, -40, 120, 12, "#2e384c", "#5a6a88");
        // pipes with their gauges
        const pipe = (d, w, c) => { k.line(d, "#0a0e16", w + 10); k.line(d, c, w); k.line(d, "#fff", w * 0.16, { opacity: 0.3, transform: `translate(0 ${-w * 0.22})` }); };
        pipe("M-100 520H150Q196 520 196 566V800", 42, "#54627c"); pipe("M-100 82H430Q480 82 480 130V200", 28, "#8a5a38"); pipe("M1700 430H1530Q1488 430 1488 476V800", 36, "#54627c"); pipe("M1700 290H1560", 24, "#8a5a38");
        [[196, 640], [1488, 570], [480, 214]].forEach(([x, y]) => { k.circle(x, y, 36, "#e8ecf4", { stroke: "#c89a50", "stroke-width": 9 }); for (let i = -4; i <= 4; i++) k.at(x, y, () => k.line("M0 -26V-19", "#222a38", 3), { r: i * 28 }); k.line(`M${x} ${y}l${k.n(r(8, 20))} ${k.n(r(-20, -8))}`, "#e2483c", 5); k.circle(x, y, 5, "#222a38"); });
        // the shredder
        k.at(1170, 0, () => {
            k.path("M-300 232H300L252 420H-252Z", k.lin([[0, "#8a98ac"], [1, "#3a4458"]]), { stroke: "#0a0e16", "stroke-width": 9 });
            k.rect(-322, 190, 644, 48, "#a8b6cc", { rx: 10, stroke: "#0a0e16", "stroke-width": 8 });
            for (let x = -292; x < 290; x += 60) k.poly([[x, 194], [x + 30, 194], [x + 8, 234], [x - 22, 234]], "#ffc22a");
            k.rect(-262, 416, 524, 150, "#10141c", { stroke: "#0a0e16", "stroke-width": 8 });
            for (let i = 0; i < 9; i++) { const x = -250 + i * 58; k.poly([[x, 418], [x + 56, 418], [x + 28, 490]], "#d8e2f0", { stroke: "#4a5670", "stroke-width": 3 }); k.poly([[x + 28, 564], [x + 84 > 262 ? 262 : x + 84, 564], [x + 56, 496]], "#b8c4da", { stroke: "#4a5670", "stroke-width": 3 }); }
            k.rect(-286, 564, 572, 90, k.lin([[0, "#6a768c"], [1, "#2a3244"]]), { stroke: "#0a0e16", "stroke-width": 8, rx: 8 });
            [-196, -66, 66, 196].forEach((x, i) => { k.circle(x, 608, 24, "#10141c", { stroke: "#c8d4e8", "stroke-width": 5 }); k.circle(x, 608, 11, ["#7ae0ff", "#ffb02a", "#ff4a3a", "#7dff6b"][i]); });
            [-232, 232].forEach(x => { k.rect(x - 26, 654, 52, 150, "#54627c", { stroke: "#0a0e16", "stroke-width": 6 }); });
            // what comes out: the page, in strips
            for (let x = -190; x < 200; x += 21) { const l = r(60, 168); k.path(`M${x} 654q${k.n(r(-22, 22))} ${k.n(l * 0.5)} ${k.n(r(-16, 16))} ${k.n(l)}h13q${k.n(r(-12, 12))} ${k.n(-l * 0.5)} 0 ${k.n(-l)}Z`, "#f0ead8", { opacity: 0.94 }); k.line(`M${x + 4} ${k.n(690 + r(0, 40))}v${k.n(r(8, 30))}`, "#4a5670", 3); }
        });
        // the belt carrying the page to its end
        const belt = "M-100 372L560 372L892 440";
        k.line(belt, "#0a0e16", 40); k.line(belt, "#5a687e", 24); k.line(belt, "#0a0e16", 5, { "stroke-dasharray": "5 34" });
        [[40, 372], [250, 372], [460, 372], [720, 405]].forEach(([x, y]) => { k.circle(x, y + 30, 19, "#8a98ac", { stroke: "#0a0e16", "stroke-width": 5 }); k.line(`M${x} ${y + 48}V720`, "#2a3244", 15); });
        [[110, 0, "W"], [300, 0, "O"], [488, 0, "R"], [700, 36, "D"]].forEach(([x, dy, ch]) => k.at(x, 322 + dy, () => { k.rect(-36, -34, 72, 68, "#f0ead8", { stroke: "#6a7690", "stroke-width": 4 }); k.text(0, 19, ch, 54, "#222a38"); }, { r: dy ? 12 : r(-4, 4) }));
        // crushers from the roof
        [[330, 200], [600, 120]].forEach(([x, y]) => { k.rect(x - 22, -80, 44, y + 80, "#8a98ac", { stroke: "#0a0e16", "stroke-width": 6 }); k.rect(x - 66, y, 132, 44, "#54627c", { stroke: "#0a0e16", "stroke-width": 7, rx: 6 }); for (let i = -56; i < 50; i += 30) k.poly([[x + i, y + 4], [x + i + 15, y + 4], [x + i + 3, y + 40], [x + i - 12, y + 40]], "#ffc22a"); });
        // the floor, hazard striped, strewn with bolts and shreds
        k.rect(-120, 796, 1840, 220, k.lin([[0, "#384256"], [1, "#10141c"]])); k.rect(-120, 796, 1840, 26, "#ffc22a"); for (let x = -120; x < 1720; x += 64) k.poly([[x, 796], [x + 32, 796], [x + 12, 822], [x - 20, 822]], "#10141c");
        k.each(150, () => k.at(1170 + r(-420, 420) * r(0.2, 1), r(832, 896), () => k.rect(-4, -16, 7, r(14, 40), "#e8e2d0", { opacity: 0.9 }), { r: r(-100, 100) }));
        k.each(22, () => { const x = r(0, 700), y = r(838, 890), s = r(8, 15); k.poly([0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * 1.047) * s, y + Math.sin(i * 1.047) * s * 0.7]), "#8a98ac", { stroke: "#0a0e16", "stroke-width": 3 }); k.circle(x, y, s * 0.35, "#10141c"); });
    },
    air(k) {
        const r = k.r;
        // arms from the rafters, and paper dust in the air
        [[660, 150, 1], [1500, 270, -1]].forEach(([x, y, d]) => { k.line(`M${x} -80V40L${x + 70 * d} ${y - 20}L${x + 20 * d} ${y + 62}`, "#0a0e16", 38); k.line(`M${x} -80V40L${x + 70 * d} ${y - 20}L${x + 20 * d} ${y + 62}`, "#e89a2a", 24); [[x, 40], [x + 70 * d, y - 20]].forEach(([a, b]) => { k.circle(a, b, 24, "#54627c", { stroke: "#0a0e16", "stroke-width": 6 }); k.circle(a, b, 8, "#c8d4e8"); }); k.line(`M${x + 20 * d} ${y + 62}q-34 6 -30 46M${x + 20 * d} ${y + 62}q34 14 18 50`, "#c8d4e8", 13); });
        k.each(46, () => k.at(r(0, 1600), r(60, 780), () => k.rect(-3, -13, 6, r(10, 28), "#f0ead8", { opacity: r(0.25, 0.65) }), { r: r(-100, 100) }));
    },
    light(k) {
        const r = k.r;
        k.glow(660, 330, 320, "#ff8a2a", 0.4); k.glow(1170, 490, 330, "#ff3a2a", 0.35, 130);
        [[90, 40], [1050, 150], [1290, 150], [1545, 350]].forEach(([x, y]) => { k.glow(x, y, 130, "#ffb02a", 0.75); k.oval(x, y, 20, 16, "#ffe27a", { stroke: "#6a4a10", "stroke-width": 4 }); k.shaft(x, y, 58, 330, 14, 130, "#ffb02a", 0.35); k.shaft(x, y, -58, 330, 14, 130, "#ffb02a", 0.35); });
        [-196, -66, 66, 196].forEach((x, i) => k.glow(1170 + x, 608, 52, ["#7ae0ff", "#ffb02a", "#ff4a3a", "#7dff6b"][i], 0.9));
    },
    wild(k) {
        const r = k.r;
        // red alert: the lamps spin red, wires arc and the sparks pour
        [[90, 40], [1050, 150], [1290, 150], [1545, 350], [760, 40]].forEach(([x, y]) => { k.glow(x, y, 280, "#ff1f1f", 0.6); k.shaft(x, y, 38, 560, 16, 200, "#ff2a2a", 0.4); k.shaft(x, y, -112, 560, 16, 200, "#ff2a2a", 0.4); });
        [[0, 650, 330, 560], [1340, 40, 1620, 250], [620, 140, 900, 200], [1420, 660, 1640, 520]].forEach(([x0, y0, x1, y1]) => { let d = `M${x0} ${y0}`; for (let i = 1; i < 9; i++) d += `L${k.n(x0 + ((x1 - x0) * i) / 9 + r(-30, 30))} ${k.n(y0 + ((y1 - y0) * i) / 9 + r(-30, 30))}`; d += `L${x1} ${y1}`; k.line(d, "#3ab8ff", 16, { opacity: 0.3 }); k.line(d, "#aeeaff", 6); k.line(d, "#fff", 2); k.glow(x0, y0, 70, "#7ae0ff", 0.9); k.glow(x1, y1, 70, "#7ae0ff", 0.9); });
        k.each(150, () => { const x = 1170 + r(-300, 300), y = 480 + r(-60, 60), a = r(-2.9, -0.2), d = r(40, 320); k.line(`M${k.n(x + Math.cos(a) * d)} ${k.n(y + Math.sin(a) * d + (d * d) / 700)}l${k.n(Math.cos(a) * 26)} ${k.n(Math.sin(a) * 26)}`, k.pick(["#ffcf3f", "#ff9f2e", "#fff3a0"]), r(2.5, 5)); });
        k.rect(-120, 826, 1840, 90, "#ff1f1f", { opacity: 0.18 });
    }
});

// ---- The Phantom Librarian: stacks that bend over you, a page bound into a book read backwards ----
Lairs.register("library", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#0c0820"], [0.5, "#261644"], [1, "#100a1c"]]);
        // the great window and its moon
        const arch = "M965 640V280Q965 90 1190 20Q1415 90 1415 280V640Z";
        k.glow(1190, 300, 520, "#7a6ae8", 0.45);
        k.path(arch, k.lin([[0, "#101a52"], [1, "#4a8a98"]]), { stroke: "#0a0614", "stroke-width": 34 });
        k.circle(1190, 235, 104, k.rad([[0, "#f4fff4"], [1, "#a8e4cc"]])); [[1160, 210, 19], [1218, 262, 26], [1210, 195, 10]].forEach(([x, y, s]) => k.circle(x, y, s, "#8accb8", { opacity: 0.55 }));
        k.path(arch, "none", { stroke: "#58449a", "stroke-width": 15 });
        k.line("M1190 26V640M1078 110V640M1302 110V640M968 330H1412M968 470H1412", "#0a0614", 9);
        k.circle(1190, 235, 150, "none", { stroke: "#0a0614", "stroke-width": 9 });
        k.each(40, () => k.circle(r(990, 1390), r(120, 600), r(1, 2.4), "#fff", { opacity: 0.8 }));
        // the stacks: tall cases bending in toward the middle
        const books = ["#7a2438", "#2c5a6a", "#6a5224", "#4a2c72", "#245c40", "#8a4a24", "#5a1c52"];
        const shelves = (x0, x1, yTop, step, count, lean, upside = false) => {
            for (let row = 0; row < count; row++) {
                const base = yTop + row * step;
                let x = x0;
                while (x < x1 - 10) {
                    const w = r(13, 30), h = r(step * 0.52, step * 0.84), sag = lean * Math.pow((x - (x0 + x1) / 2) / (x1 - x0), 2);
                    if (r() < 0.09) { x += w; continue; }
                    const tilt = r() < 0.07 ? r(-16, 16) : 0;
                    k.group(`translate(${k.n(x)} ${k.n(base + sag)}) rotate(${k.n(tilt)})`, () => { const y = upside ? 0 : -h; k.rect(0, y, w - 2, h, k.pick(books), { stroke: "#0c0714", "stroke-width": 2 }); k.rect(1, y + h * 0.16, w - 4, 4, "#d8b45a", { opacity: 0.75 }); k.rect(1, y + h * 0.74, w - 4, 3, "#d8b45a", { opacity: 0.6 }); k.rect(1, y, 4, h, "#fff", { opacity: 0.13 }); });
                    x += w;
                }
                let d = `M${x0} ${k.n(base + lean * 0.25)}`;
                for (let i = 1; i <= 8; i++) d += `L${k.n(x0 + ((x1 - x0) * i) / 8)} ${k.n(base + lean * Math.pow(i / 8 - 0.5, 2))}`;
                k.line(d, "#1c1008", 18); k.line(d, "#6a4428", 8, { transform: "translate(0 -4)" });
            }
        };
        k.rect(-120, -60, 440, 940, "#150c20"); shelves(-110, 305, 150, 118, 7, 56);
        k.rect(1470, -60, 250, 940, "#150c20"); shelves(1480, 1710, 130, 118, 7, 40);
        k.rect(430, 300, 430, 460, "#120a1e", { opacity: 0.85 }); shelves(436, 854, 400, 100, 4, -30);
        // overhead, a shelf hung the wrong way up: this is the backwards stacks
        k.path("M300 -120H1000V20Q650 120 300 20Z", "#150c20"); shelves(312, 990, 14, 90, 1, -96, true);
        [[320, -80], [1480, -80]].forEach(([x, y]) => { k.line(`M${x - 8} ${y}V900`, "#0c0714", 30); k.line(`M${x - 8} ${y}V900`, "#4a3070", 12); });
        // a ladder against the stacks
        k.line("M262 880L388 150M344 884L462 160", "#a8763c", 13); for (let i = 1; i < 13; i++) k.line(`M${262 + i * 9.7} ${880 - i * 56}l82 4`, "#8a5c2c", 8);
        // the floor and the reading desk, the bound page on it
        k.rect(-120, 790, 1840, 230, k.lin([[0, "#3a2418"], [1, "#0c0806"]]));
        for (let x = -1400; x <= 3000; x += 130) k.line(`M${800 + (x - 800) * 0.42} 790L${x} 920`, "#0c0806", 4);
        k.oval(780, 862, 560, 56, "#5a1c3a", { opacity: 0.85 }); k.oval(780, 862, 500, 46, "none", { stroke: "#d8b45a", "stroke-width": 4, "stroke-dasharray": "22 16", opacity: 0.75 });
        k.at(690, 786, () => {
            k.path("M-24 90L-12 -4H12L24 90ZM-80 92H80L66 70H-66Z", "#4a2c1c", { stroke: "#0c0806", "stroke-width": 5 });
            k.path("M-170 -22Q-80 -66 0 -26Q80 -66 170 -22L158 6Q80 -28 0 8Q-80 -28 -158 6Z", "#5a1c52", { stroke: "#0c0806", "stroke-width": 5 });
            k.path("M-158 -34Q-80 -78 -4 -40V-6Q-80 -42 -152 -8ZM158 -34Q80 -78 4 -40V-6Q80 -42 152 -8Z", "#e8f4e4", { stroke: "#4a6a5a", "stroke-width": 3 });
            for (let i = 0; i < 4; i++) { k.line(`M${-136 + i * 6} ${-38 + i * 8}Q-80 ${-62 + i * 8} -22 ${-36 + i * 8}`, "#3a5a4a", 3); k.line(`M22 ${-36 + i * 8}Q80 ${-62 + i * 8} ${136 - i * 6} ${-38 + i * 8}`, "#3a5a4a", 3); }
            k.group("translate(0 -112) scale(-1 1)", () => k.text(0, 0, "WORDS", 46, "#bfffe4", { opacity: 0.85 }));
        });
        k.chain(530, 764, 330, 862, "#8a8aa0", 18); k.chain(852, 764, 1090, 866, "#8a8aa0", 18);
        // stacks of books on the floor
        [[110, 880, 8], [200, 884, 5], [1330, 878, 9], [1425, 886, 4], [1545, 880, 7]].forEach(([x, y, count]) => { for (let i = 0; i < count; i++) k.at(x + r(-12, 12), y - i * 19, () => { const w = r(70, 108); k.rect(-w / 2, -18, w, 18, k.pick(books), { stroke: "#0c0714", "stroke-width": 3, rx: 3 }); k.rect(-w / 2 + 6, -13, w - 12, 5, "#e8dcc0", { opacity: 0.8 }); }); });
    },
    air(k) {
        const r = k.r;
        // books flying like birds, and their loose leaves
        [[470, 150, 1, -14], [830, 250, 0.8, 18], [150, 90, 0.7, 8], [1400, 560, 0.85, -20], [1060, 90, 0.55, 12], [250, 520, 0.6, -8], [1545, 180, 0.65, 16]].forEach(([x, y, s, t]) => k.at(x, y, () => { const c = k.pick(["#7a2438", "#2c5a6a", "#4a2c72", "#245c40"]); k.path("M0 10Q-46 -50 -96 -22L-84 10Q-44 -8 0 30Q44 -8 84 10L96 -22Q46 -50 0 10Z", c, { stroke: "#0c0714", "stroke-width": 4 }); k.path("M0 6Q-44 -56 -88 -32L-80 -2Q-42 -22 0 20Q42 -22 80 -2L88 -32Q44 -56 0 6Z", "#efe8d4"); for (let i = 1; i < 4; i++) k.line(`M${-70} ${-24 + i * 6}Q-42 ${-36 + i * 8} -12 ${-6 + i * 5}M70 ${-24 + i * 6}Q42 ${-36 + i * 8} 12 ${-6 + i * 5}`, "#7a6a8a", 2); }, { s, r: t }));
        k.each(26, () => k.at(r(0, 1600), r(40, 760), () => { k.rect(-13, -17, 26, 34, "#efe8d4", { opacity: 0.8 }); k.line("M-8 -8H8M-8 0H8M-8 8H3", "#7a6a8a", 2); }, { r: r(-70, 70), s: r(0.6, 1.1) }));
    },
    light(k) {
        const r = k.r;
        k.shaft(1190, 300, 26, 760, 220, 560, "#a8c8ff", 0.2);
        k.glow(690, 674, 220, "#8affd8", 0.5, 130);
        [[470, 756, 1], [920, 760, 0.9], [1010, 790, 0.7], [300, 790, 0.8], [1480, 640, 0.75], [180, 700, 0.6], [640, 250, 0.7], [900, 150, 0.55]].forEach(([x, y, s]) => k.at(x, y, () => { k.glow(0, -44, 110, "#ffb858", 0.75); k.rect(-9, -26, 18, 62, "#efe4c8", { rx: 3 }); k.path("M-9 -26q4 14 -3 26M9 -26q-2 20 3 32", "none", { stroke: "#fffaf0", "stroke-width": 5 }); k.path("M0 -66Q17 -40 0 -28Q-17 -40 0 -66Z", "#ffd23f"); k.path("M0 -52Q8 -38 0 -31Q-8 -38 0 -52Z", "#fff8d8"); }, { s }));
        k.each(30, () => k.glow(r(0, 1600), r(100, 840), r(5, 12), "#bfffe4", 0.7));
    },
    wild(k) {
        const r = k.r;
        // the shushing: faces in the dark between the books, and a whirl of pages
        [[130, 210, 1.2], [180, 640, 0.9], [1580, 330, 1], [640, 460, 0.8], [1420, 760, 0.75], [560, 70, 0.7]].forEach(([x, y, s]) => k.at(x, y, () => { k.glow(0, 0, 120, "#7fffd0", 0.65); k.path("M-46 6C-50 -60 50 -60 46 6L38 62L22 42L6 70L-10 44L-26 66L-40 42Z", "#bfffe4", { opacity: 0.62 }); [-18, 18].forEach(e => k.oval(e, -12, 10, 14, "#0c1c18")); k.oval(0, 24, 8, 12, "#0c1c18"); k.line("M0 16V46", "#e8fff4", 7); }, { s }));
        for (let i = 0; i < 90; i++) { const a = i * 0.33, d = 150 + i * 9.5, x = 1190 + Math.cos(a) * d, y = 330 + Math.sin(a) * d * 0.6; k.at(x, y, () => { k.rect(-15, -20, 30, 40, "#f4ffe8", { opacity: 0.85 }); k.line("M-9 -9H9M-9 1H9M-9 11H4", "#4a7a6a", 2.5); }, { r: (a * 180) / Math.PI + r(-20, 20), s: 0.45 + i / 110 }); }
        k.each(14, () => { const x = r(0, 1600), y = r(40, 860); k.group(`translate(${k.n(x)} ${k.n(y)}) scale(-1 1)`, () => k.text(0, 0, k.pick(["SHHH", "SHH", "HUSH"]), r(34, 68), "#bfffe4", { opacity: r(0.35, 0.8) })); });
    }
});
