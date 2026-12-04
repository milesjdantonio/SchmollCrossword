// The last lairs: the heart of Magma Wyrm's volcano, the edge of the Void, the Cursed Angel's broken prison, and the
// four secret ones: the Giant Squirrel's hoard, Poseidon's drowned throne, the Sandworm's swallowing sands and the
// Lava Beast's heart of the mountain.

// (a jet of lava thrown up from y: a thin ragged column opening into a crown whose drops fall away)
const lairJet = (k, x, y, h) => {
    const r = k.r, top = y - h;
    k.glow(x, top + h * 0.3, h * 0.55, "#ffb02e", 0.55);
    k.path(`M${x - 46} ${y}Q${x - 10} ${y - 30} ${x - 13} ${y - h * 0.45}T${x - 20} ${top + 26}Q${x} ${top - 22} ${x + 20} ${top + 26}Q${x + 6} ${y - h * 0.55} ${x + 14} ${y - h * 0.4}Q${x + 10} ${y - 28} ${x + 50} ${y}Z`, k.lin([[0, "#fff2a0"], [0.5, "#ff9a1f"], [1, "#e8420c"]]));
    for (let i = -3; i <= 3; i++) {
        if (!i) continue;
        const reach = i * r(24, 40), fall = r(50, 150) + Math.abs(i) * 18;
        k.line(`M${x} ${k.n(top + 22)}Q${k.n(x + reach * 0.7)} ${k.n(top - r(26, 70))} ${k.n(x + reach * 1.5)} ${k.n(top + fall * 0.6)}`, "#ff9a1f", r(6, 12));
        k.circle(x + reach * 1.62, top + fall * 0.6 + r(6, 26), r(6, 12), "#ffd23f");
    }
    for (let i = 0; i < 20; i++) k.circle(x + r(-120, 120), top + r(-70, h * 0.55), r(3, 9), k.pick(["#ffd23f", "#ff7a1a", "#fff0a0"]));
    k.oval(x, y, 78, 16, "#ffe27a");
};

// ---- Magma Wyrm: the floor of the crater, looking up at the only patch of sky ----
Lairs.register("volcano", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#2a0a14"], [0.45, "#5a1610"], [0.78, "#a83212"], [1, "#ff7a1f"]]);
        // the mouth of the crater, far overhead
        k.oval(800, 40, 620, 250, k.rad([[0, "#0c1030"], [0.6, "#241a48"], [1, "#7a2a3a"]]));
        k.each(80, () => { const a = r(0, 6.28), d = Math.sqrt(r()); k.circle(800 + Math.cos(a) * 540 * d, 40 + Math.sin(a) * 200 * d, r(0.7, 2), "#ffeede", { opacity: r(0.3, 0.9) }); });
        k.each(14, () => k.blob(800 + r(-520, 520), r(-30, 190), r(60, 130), 0.3, k.pick(["#4a2438", "#6a2c34", "#3a1c34"]), { opacity: 0.6 }, r(22, 44)));
        // the walls, closing round it
        const rim = (inset, tone, lit) => { const pts = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (i / 22), x = 800 - Math.cos(a) * (650 + inset), y = 40 + Math.sin(a) * (250 + inset * 0.7); pts.push([x + r(-34, 34), y + r(-34, 34)]); } k.poly([[-120, -120], [-120, 960], [1720, 960], [1720, -120], [1480, -120], ...pts.slice().reverse(), [120, -120]], "none"); k.path(`M-120 -120H${150 - inset}L${pts.map(p => p.map(k.n).join(" ")).join("L")}L${1450 + inset} -120H1720V960H-120Z`, tone, { "fill-rule": "evenodd", stroke: lit, "stroke-width": 5, "stroke-opacity": 0.6 }); };
        k.path("M-120 -120H180C130 330 420 470 800 480C1180 470 1470 330 1420 -120H1720V560H-120Z", "#3a100e");
        [[-60, 120, 420], [1660, 90, 430], [330, 400, 260], [1270, 400, 270]].forEach(([x, y, w]) => k.poly([[x - w * 0.6, 700], [x - w * 0.34, y + r(-30, 30)], [x - w * 0.05, y + 90], [x + w * 0.22, y - 20], [x + w * 0.6, 700]], "#2a0a0c"));
        for (const [x, y, a] of [[60, 120, 1.4], [200, 330, 1.2], [1540, 160, 1.8], [1390, 350, 2.0], [620, 500, 1.5], [1010, 510, 1.6]]) k.crack(x, y, a, 260, "#ff6a1f", 5, 1);
        // columns of black stone in steps
        const stack = (x0, count, w, tops, tone) => { for (let i = 0; i < count; i++) { const x = x0 + i * w, y = tops(i) + r(-30, 30); k.rect(x, y, w - 3, 960 - y, k.lin([[0, tone], [1, "#140406"]])); k.poly([[x, y], [x + w * 0.24, y - 18], [x + w * 0.76, y - 18], [x + w - 3, y], [x + w * 0.76, y + 10], [x + w * 0.24, y + 10]], "#5a2420", { stroke: "#ff8a3a", "stroke-width": 2, "stroke-opacity": 0.6 }); k.rect(x + w * 0.24, y + 10, 4, 900 - y, "#ff8a3a", { opacity: 0.16 }); } };
        stack(-60, 6, 62, i => 300 + i * 78, "#34121a"); stack(1300, 6, 64, i => 690 - i * 82, "#34121a");
        // lava falling from the walls
        const fall = (x, y, w) => { k.path(`M${x - w / 2} ${y}C${x - w} ${y + 150} ${x + w * 0.2} ${y + 300} ${x - w * 0.8} 780H${x + w * 0.9}C${x + w * 0.5} ${y + 300} ${x + w} ${y + 140} ${x + w / 2} ${y}Z`, k.lin([[0, "#ffb02e"], [0.5, "#ff6a1a"], [1, "#ffd23f"]])); k.line(`M${x - 4} ${y + 12}C${x - w * 0.4} ${y + 180} ${x + w * 0.2} ${y + 320} ${x - 8} 760`, "#fff0a0", w * 0.22); k.oval(x, 780, w * 1.8, 20, "#ffe27a"); };
        fall(320, 330, 36); fall(1100, 430, 28);
        // the lake of fire
        k.rect(-120, 770, 1840, 250, k.lin([[0, "#ffd23f"], [0.25, "#ff7a1a"], [1, "#a81a08"]]));
        k.each(60, () => { const y = r(782, 896), x = r(-60, 1660), s = (y - 760) / 140; k.blob(x, y, 20 + s * 70, 0.35, "#4a0e0a", { opacity: 0.85 }, 4 + s * 12); });
        k.each(34, () => { const x = r(0, 1600), y = r(780, 890); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(r(20, 60))} ${k.n(r(-10, 10))} ${k.n(r(70, 130))} 0`, "#fff2a0", r(2, 5), { opacity: 0.8 }); });
        // the Wyrm's bed: a heap of obsidian and gold, the page under a claw mark, great shed scales and eggs
        k.path("M880 830Q1000 640 1190 620Q1390 636 1520 830Q1200 884 880 830Z", k.lin([[0, "#4a1a20"], [1, "#16060a"]]), { stroke: "#ff9a3a", "stroke-width": 4, "stroke-opacity": 0.7 });
        k.each(190, () => { const x = 1200 + r(-300, 300), top = 628 + Math.pow((x - 1200) / 300, 2) * 190, y = r(top, 840); k.oval(x, y, r(8, 15), r(4, 7), k.pick(["#ffd23f", "#e8a81e", "#fff0a0", "#c87a10"]), { stroke: "#6a3a08", "stroke-width": 1.5 }); });
        k.at(1190, 632, () => { k.rect(-58, -40, 116, 82, "#f4ecd2", { stroke: "#6a4a20", "stroke-width": 4 }); for (let i = -22; i < 30; i += 16) k.line(`M-40 ${i}H${k.n(r(14, 40))}`, "#7a5a34", 4); [-26, -2, 22].forEach(x => k.line(`M${x + 20} -46L${x - 6} 48`, "#2a0a0c", 5)); }, { r: -9 });
        [[950, 770, -16, 1], [1440, 772, 18, 1.15], [1030, 812, 6, 0.8]].forEach(([x, y, t, s]) => k.at(x, y, () => { k.path("M0 -58C34 -48 44 28 0 40C-44 28 -34 -48 0 -58Z", k.rad([[0, "#ffb060"], [0.5, "#a8321a"], [1, "#2a0a0c"]], 0.4, 0.35, 0.75), { stroke: "#ffd23f", "stroke-width": 3 }); k.line("M-18 -18l12 10l-6 14l16 8", "#ffe27a", 3); }, { r: t, s }));
        [[430, 810], [520, 850], [600, 802]].forEach(([x, y]) => k.at(x, y, () => k.path("M-34 18Q-30 -40 6 -52Q34 -20 30 18Q0 4 -34 18Z", "#7a2418", { stroke: "#ff9a3a", "stroke-width": 3 }), { r: r(-24, 24) }));
        // bones of those who came before
        k.at(160, 822, () => { k.oval(0, 0, 38, 30, "#e8d8c0"); k.rect(-20, 18, 40, 20, "#e8d8c0", { rx: 6 }); [-14, 14].forEach(e => k.oval(e, -2, 9, 11, "#2a0a0c")); k.line("M-8 22v12M2 22v13M12 22v11", "#2a0a0c", 3); k.line("M44 26L128 6M52 -4L120 40", "#e8d8c0", 11); }, { r: -8 });
    },
    air(k) {
        const r = k.r;
        // smoke rolling, ash coming down
        [[150, 170], [1470, 240], [470, 60], [1100, 120], [300, 620], [1560, 560]].forEach(([x, y]) => k.each(7, () => k.blob(x + r(-100, 100), y + r(-80, 80), r(40, 92), 0.3, k.pick(["#6a3a40", "#4a2430", "#8a5040"]), { opacity: 0.2 })));
        k.each(90, () => k.at(r(0, 1600), r(0, 760), () => k.path("M-5 -3L4 -5L6 4L-3 5Z", k.pick(["#3a2024", "#c8a8a0", "#ffb060"]), { opacity: r(0.35, 0.85) }), { r: r(0, 180), s: r(0.6, 1.4) }));
    },
    light(k) {
        const r = k.r;
        k.glow(800, 830, 860, "#ff8a1f", 0.6, 220); k.glow(320, 520, 190, "#ffb02e", 0.55, 320); k.glow(1100, 600, 160, "#ffb02e", 0.5, 260); k.glow(1190, 700, 300, "#ffd23f", 0.4, 180);
        k.each(44, () => { const x = r(0, 1600), y = r(380, 800); k.glow(x, y, r(7, 17), "#ffc040", 1); });
        k.each(16, () => k.glint(1200 + r(-270, 270), r(660, 830), r(7, 15), "#fff8c0"));
    },
    wild(k) {
        const r = k.r;
        // it erupts: the walls split, the lake leaps
        [[40, 760, -1.3], [230, 780, -1.8], [1560, 760, -1.9], [1380, 760, -1.35], [680, 480, -2.2], [960, 480, -0.9]].forEach(([x, y, a]) => { k.crack(x, y, a, 520, "#ff5a10", 15, 2); });
        [[190, 330], [610, 210], [940, 170], [1470, 370]].forEach(([x, h]) => lairJet(k, x, 830, h));
        k.each(16, () => { const x = r(0, 1600), y = r(0, 480), s = r(14, 34); k.line(`M${k.n(x - s * 3.4)} ${k.n(y - s * 4)}L${k.n(x)} ${k.n(y)}`, "#ff8a1f", s * 0.9, { opacity: 0.55 }); k.blob(x, y, s, 0.3, "#3a1010", { stroke: "#ffb02e", "stroke-width": 4 }); });
    }
});

// ---- The Void: the brink, where everything the Everbook held is going in ----
Lairs.register("space", {
    move: "turn",
    pivot: [1170, 330],
    reach: 700,
    back(k) {
        const r = k.r;
        k.sky([[0, "#05031a"], [0.5, "#140a38"], [1, "#030210"]]);
        [[260, 200, 460, "#5a2ac8"], [700, 700, 420, "#c82a8a"], [1450, 760, 380, "#2a6ac8"], [900, 60, 330, "#2ac8c0"]].forEach(([x, y, s, c]) => k.each(7, () => k.glow(x + r(-220, 220), y + r(-120, 120), r(s * 0.35, s * 0.75), c, r(0.14, 0.3))));
        k.stars(380, 960, "#fff", 1.8);
        // the hole, and its disk of fire seen aslant
        k.glow(1170, 330, 580, "#b46aff", 0.6);
        const disk = (a0, a1, R, w, c, o) => { const p = a => [1170 + Math.cos(a) * R, 330 + Math.sin(a) * R * 0.28 - Math.cos(a) * R * 0.1]; const [x0, y0] = p(a0), [x1, y1] = p(a1); k.path(`M${k.n(x0)} ${k.n(y0)}A${R} ${k.n(R * 0.28)} -5.7 0 1 ${k.n(x1)} ${k.n(y1)}`, "none", { stroke: c, "stroke-width": w, opacity: o, "stroke-linecap": "round" }); };
        const rings = [[520, 14, "#5a2ac8", 0.55], [450, 26, "#8a3ae8", 0.7], [385, 30, "#e84ad8", 0.8], [325, 34, "#ff8a8a", 0.9], [272, 30, "#ffd08a", 0.95], [232, 20, "#fff4d8", 1]];
        rings.forEach(([R, w, c, o]) => { disk(3.1416, 4.71, R, w, c, o * 0.85); disk(4.71, 6.2831, R, w, c, o * 0.85); });
        // the light bent right round it
        [[196, 40, "#8a3ae8", 0.55], [178, 22, "#ff9ac8", 0.85], [162, 9, "#fff2d8", 1]].forEach(([R, w, c, o]) => k.circle(1170, 330, R, "none", { stroke: c, "stroke-width": w, opacity: o }));
        k.circle(1170, 330, 154, "#000004");
        rings.forEach(([R, w, c, o]) => { disk(0, 1.571, R, w, c, o); disk(1.571, 3.1415, R, w, c, o); });
        [[560, 0.5], [610, 0.3]].forEach(([R, o]) => disk(0.1, 3.0, R, 4, "#b48cff", o));
        // pages being drawn in, longer and thinner the nearer they come
        const page = (x, y, s) => { const a = Math.atan2(330 - y, 1170 - x), d = Math.hypot(1170 - x, 330 - y), pull = Math.max(0, 1 - d / 900); k.at(x, y, () => k.group(`scale(${k.n(1 + pull * 2.4)} ${k.n(1 - pull * 0.68)})`, () => { k.path("M-32 -40L30 -44L34 38L-28 44Z", "#efe8ff", { opacity: 0.92 }); for (let i = -22; i < 30; i += 14) k.line(`M-20 ${i}H${k.n(r(6, 22))}`, "#5a4a8a", 4); }), { r: (a * 180) / Math.PI, s }); k.line(`M${k.n(x - Math.cos(a) * 120 * s)} ${k.n(y - Math.sin(a) * 120 * s)}L${k.n(x - Math.cos(a) * 46 * s)} ${k.n(y - Math.sin(a) * 46 * s)}`, "#c8a8ff", 3, { opacity: 0.5 }); };
        [[130, 130, 1.2], [330, 400, 0.9], [560, 130, 0.8], [690, 330, 0.65], [840, 560, 0.7], [1030, 700, 0.6], [1450, 650, 0.8], [1520, 90, 0.7], [450, 640, 1], [920, 160, 0.45]].forEach(([x, y, s]) => page(x, y, s));
        // a planet broken open
        k.at(190, 640, () => { k.path("M-30 -150A154 154 0 0 0 -60 142L-18 76L-66 28L6 -20L-42 -74Z", k.rad([[0, "#8a6ac0"], [1, "#2a1850"]], 0.3, 0.3, 0.8)); k.path("M44 -144A154 154 0 0 1 26 150L52 84L2 36L74 -18L22 -76Z", k.rad([[0, "#6a4aa0"], [1, "#1c0e3c"]], 0.5, 0.3, 0.8), { transform: "translate(46 8) rotate(9)" }); k.line("M-30 -150L-42 -74L6 -20L-66 28L-18 76L-60 142", "#ff8a4a", 7); k.glow(10, 0, 110, "#ff7a3a", 0.7); k.each(18, () => k.blob(r(-30, 80), r(-170, 170), r(5, 20), 0.4, "#6a4aa0")); [[-80, -60, 24], [-96, 50, 16], [150, -92, 18]].forEach(([x, y, s]) => k.circle(x, y, s, "#1c0e3c", { opacity: 0.8 })); });
        // the last ledge of rock you stand on, and shards of others
        k.path("M-120 960V838Q80 790 270 832L420 806L560 858L760 824L900 880L1050 960Z", k.lin([[0, "#3a2468"], [1, "#0c0620"]]), { stroke: "#b48cff", "stroke-width": 4, "stroke-opacity": 0.8 });
        [[640, 770, 1], [880, 800, 0.7], [1380, 850, 1.3], [1130, 880, 0.9], [1540, 620, 0.6]].forEach(([x, y, s]) => k.at(x, y, () => { k.poly([[-60, -6], [-20, -26], [48, -16], [66, 4], [18, 44], [-10, 26], [-32, 34]], k.lin([[0, "#4a3080"], [1, "#140a30"]]), { stroke: "#b48cff", "stroke-width": 3, "stroke-opacity": 0.7 }); }, { s, r: r(-22, 22) }));
    },
    air(k) {
        const r = k.r;
        // letters and rubble wheeling in, tighter all the way
        k.each(70, i => { const a = i * 0.47, d = 220 + (i / 70) * 460 + r(-24, 24), x = 1170 + Math.cos(a) * d, y = 330 + Math.sin(a) * d; if (i % 2) k.text(x, y, k.pick("EVERBOOKWORDS".split("")), r(18, 40), "#e8dcff", { transform: `rotate(${k.n((a * 180) / Math.PI + 90)} ${k.n(x)} ${k.n(y)})`, opacity: r(0.45, 0.9) }); else k.blob(x, y, r(4, 12), 0.45, k.pick(["#8a6ac0", "#c8a8ff", "#ff9ac8"]), { opacity: r(0.5, 0.95) }); });
        for (let i = 0; i < 40; i++) { const R = r(200, 690), a = r(0, 6.28), b = a + r(0.15, 0.6); k.path(`M${k.n(1170 + Math.cos(a) * R)} ${k.n(330 + Math.sin(a) * R)}A${k.n(R)} ${k.n(R)} 0 0 1 ${k.n(1170 + Math.cos(b) * R)} ${k.n(330 + Math.sin(b) * R)}`, "none", { stroke: k.pick(["#c8a8ff", "#ff9ac8", "#fff"]), "stroke-width": r(1.5, 4), opacity: r(0.15, 0.4), "stroke-linecap": "round" }); }
    },
    light(k) {
        const r = k.r;
        k.glow(1170, 330, 330, "#ff9ad8", 0.4); k.glow(900, 400, 200, "#ffd08a", 0.45, 60); k.glow(1440, 270, 200, "#ffd08a", 0.45, 60); k.glow(200, 640, 170, "#ff7a3a", 0.55);
        k.each(30, () => { const x = r(0, 1600), y = r(0, 880); if (Math.hypot(x - 1170, y - 330) > 230) k.glint(x, y, r(6, 20), k.pick(["#fff", "#c8a8ff", "#7ae8ff"]), r(0.6, 1)); });
    },
    wild(k) {
        const r = k.r;
        // space itself splits, and eyes look through
        [[-40, 60, 0.5], [1660, 760, 3.7], [300, 940, -1.0], [820, -40, 1.9], [1650, 40, 2.7]].forEach(([x, y, a]) => { k.crack(x, y, a, 560, "#7a2aff", 26, 2); });
        [[-40, 60, 0.5], [1660, 760, 3.7], [300, 940, -1.0], [820, -40, 1.9], [1650, 40, 2.7]].forEach(([x, y, a]) => { k.crack(x, y, a, 540, "#f0d8ff", 6, 1); });
        [[200, 330], [1480, 560], [620, 810], [450, 90]].forEach(([x, y]) => { k.glow(x, y, 130, "#c84aff", 0.7); [-36, 36].forEach(e => { k.path(`M${x + e - 28} ${y}Q${x + e} ${y - 22} ${x + e + 28} ${y}Q${x + e} ${y + 14} ${x + e - 28} ${y}Z`, "#f4e8ff"); k.oval(x + e, y - 2, 5, 11, "#1a0440"); }); });
        [330, 440].forEach(R => k.circle(1170, 330, R, "none", { stroke: "#ff4ad8", "stroke-width": 7, opacity: 0.35 }));
        k.letters(60, 0, 0, 1600, 900, 46, "#ff9ae8");
    }
});

// ---- The Cursed Angel: the broken prison at the edge of the sky ----
// (one feathered wing, hanging down: used for the angel's shadows)
const lairWing = (k, x, y, s, turn, fill, flip = 1) => k.group(`translate(${x} ${y}) rotate(${turn}) scale(${flip * s} ${s})`, () => {
    for (let i = 0; i < 11; i++) k.at(i * 30, i * -9 + i * i * 2.4, () => k.path(`M0 0Q-34 ${90 + i * 14} 6 ${190 + i * 22}Q40 ${90 + i * 12} 26 0Z`, fill), { r: -i * 4 });
    k.path("M-30 6Q110 -90 320 150Q200 40 130 40Q60 20 -10 50Z", fill);
});
Lairs.register("rift", {
    move: "sway",
    pivot: [800, -100],
    back(k) {
        const r = k.r;
        k.sky([[0, "#080320"], [0.4, "#2a1258"], [0.72, "#6a3a8a"], [1, "#d89ab8"]]);
        k.stars(200, 560, "#ffeec8");
        // the tear where heaven's light pours through
        k.glow(1150, 250, 620, "#ffd97a", 0.55);
        k.path("M1110 -120L1166 40L1126 92L1196 180L1150 236L1214 330L1176 372L1230 520L1128 390L1150 330L1076 246L1126 196L1050 96L1100 44L1040 -120Z", k.lin([[0, "#fff"], [0.5, "#fff2c0"], [1, "#ffbf4a"]]), { stroke: "#ffd97a", "stroke-width": 9 });
        for (let i = 0; i < 14; i++) k.shaft(1140, 190, -105 + i * 16 + r(-5, 5), 950, 8, r(60, 150), "#ffe6a0", r(0.08, 0.17));
        // islands of the old cloisters, adrift
        const ruin = (x, y, s, turn) => k.at(x, y, () => { k.path("M-120 0H124L88 36L62 30L34 110L8 66L-18 92L-40 34L-90 40Z", k.lin([[0, "#7a68a0"], [1, "#241440"]])); k.rect(-130, -14, 262, 18, "#d8cce8"); [[-96, 120], [-50, 78], [34, 134], [86, 56]].forEach(([cx, h]) => { k.rect(cx - 12, -14 - h, 24, h, k.lin([[0, "#f0e8f8"], [1, "#6a5890"]], 0, 0, 1, 0)); k.rect(cx - 18, -24 - h, 36, 12, "#e8dcf4"); k.poly([[cx - 18, -24 - h], [cx - 4, -42 - h], [cx + 4, -28 - h], [cx + 18, -36 - h], [cx + 18, -24 - h]], "#c8b8e0"); }); k.path("M-96 -134Q-70 -184 -30 -164", "none", { stroke: "#d8cce8", "stroke-width": 14 }); }, { s, r: turn });
        ruin(190, 560, 1.25, -7); ruin(620, 250, 0.55, 9); ruin(1500, 620, 0.9, 11); ruin(80, 200, 0.5, -14); ruin(780, 690, 0.65, 4);
        // the great rose window, cracked out of its wall
        k.at(260, 230, () => { k.circle(0, 0, 150, "#1c0e38", { stroke: "#cfc0e4", "stroke-width": 20 }); for (let i = 0; i < 12; i++) k.at(0, 0, () => { if (i !== 2 && i !== 3) k.path("M0 -24C-34 -60 -32 -112 0 -134C32 -112 34 -60 0 -24Z", ["#e8607a", "#ffc24a", "#5ab0e8", "#9a6ae8"][i % 4], { stroke: "#cfc0e4", "stroke-width": 6, opacity: 0.86 }); }, { r: i * 30 }); k.circle(0, 0, 30, "#ffe9a0", { stroke: "#cfc0e4", "stroke-width": 8 }); k.crack(40, -40, -0.8, 160, "#08031c", 8, 2); }, { r: -8 });
        k.poly([[420, 118], [452, 96], [470, 132]], "#5ab0e8", { opacity: 0.85 }); k.poly([[452, 190], [488, 176], [482, 214]], "#ffc24a", { opacity: 0.85 });
        // the cage that held it, burst open
        k.at(1150, 760, () => {
            const gold = k.lin([[0, "#fff0b0"], [0.5, "#d8a838"], [1, "#7a5014"]], 0, 0, 1, 0);
            const bar = d => { k.line(d, "#2a1608", 25); k.line(d, "#d8a838", 17); k.line(d, "#fff0b0", 4, { opacity: 0.8 }); };
            bar("M-290 20C-292 -190 -262 -300 -180 -380C-150 -408 -148 -430 -170 -452"); bar("M-212 24C-214 -170 -190 -300 -96 -392"); bar("M-126 28C-130 -120 -120 -230 -150 -270L-212 -300");
            bar("M290 20C292 -190 262 -300 180 -380C150 -408 176 -452 214 -462"); bar("M212 24C214 -170 190 -300 96 -392"); bar("M126 28C130 -120 120 -230 158 -274L228 -286");
            bar("M-44 30V-96L-70 -140"); bar("M44 30V-76L84 -110");
            k.line("M-292 -150Q-210 -128 -134 -134M292 -150Q210 -128 130 -134", "#d8a838", 15);
            k.rect(-322, 10, 644, 44, gold, { rx: 12, stroke: "#2a1608", "stroke-width": 7 }); k.rect(-270, 54, 540, 30, "#7a5014", { rx: 8, stroke: "#2a1608", "stroke-width": 6 });
            for (let x = -290; x <= 290; x += 58) { k.circle(x, 32, 10, "#2a1608"); k.text(x, 38, k.pick("ΑΩΨΦΣΔ".split("")), 17, "#fff0b0"); }
        });
        k.at(1330, 250, () => { k.path("M-110 20Q-90 -100 20 -112Q100 -100 118 -30L84 -44L60 -10L24 -40L-8 -2L-46 -28L-70 18Z", "none", { stroke: "#d8a838", "stroke-width": 17 }); k.line("M20 -112V-152M-44 -90Q-30 -40 -42 -26M60 -94Q76 -50 68 -22", "#d8a838", 13); k.circle(20, -166, 17, "none", { stroke: "#d8a838", "stroke-width": 11 }); }, { r: 22 });
        // chains, snapped
        k.chain(1344, -100, 1356, 80, "#8a7ab0", 24); k.chain(880, -100, 960, 250, "#8a7ab0", 22); k.chain(1630, 300, 1430, 520, "#8a7ab0", 20); k.chain(640, 960, 820, 770, "#8a7ab0", 22);
        // the broken floor of the cloisters and the sea of mist
        k.path("M-120 960V850L60 830L190 862L330 836L470 876L560 960Z", k.lin([[0, "#a894c8"], [1, "#2a1a48"]]), { stroke: "#f0e8f8", "stroke-width": 4 });
        k.at(240, 800, () => { k.rect(-130, -22, 260, 44, k.lin([[0, "#f0e8f8"], [1, "#6a5890"]]), { rx: 6 }); for (let x = -100; x < 120; x += 34) k.line(`M${x} -20V20`, "#6a5890", 4); }, { r: -9 });
        for (let x = -60; x < 1700; x += 120) k.blob(x + r(-40, 40), 912 + r(-20, 24), r(70, 120), 0.2, k.pick(["#d8b8e0", "#b898d0", "#f0d0d8"]), { opacity: 0.8 }, r(36, 62));
    },
    air(k) {
        const r = k.r;
        // the broken chains still swinging, and feathers of both colours
        [[430, 300], [560, 120], [1000, 150], [1530, 380], [60, 430]].forEach(([x, l]) => { k.chain(x, -80, x + r(-14, 14), l, "#b8a8d8", 18); k.at(x, l + 28, () => k.path("M-13 -20L13 -20L19 8L0 26L-19 8Z", "#d8a838", { stroke: "#2a1608", "stroke-width": 4 })); });
        k.each(40, () => { const dark = r() < 0.45; k.at(r(0, 1600), r(0, 860), () => { k.path("M0 -30Q17 -6 7 28Q-14 6 0 -30Z", dark ? "#1c1034" : "#fffaf0", { stroke: dark ? "#8a5ae0" : "#d8c08a", "stroke-width": 1.5 }); k.line("M0 -24L8 40", dark ? "#8a5ae0" : "#c8a86a", 2); }, { r: r(-100, 100), s: r(0.5, 1.2) }); });
    },
    light(k) {
        const r = k.r;
        k.glow(1140, 190, 300, "#fff6d0", 0.6); k.glow(1150, 680, 260, "#ffd97a", 0.35); k.glow(260, 230, 220, "#c8a8ff", 0.3);
        k.each(44, () => { const x = 1140 + r(-420, 420), y = r(20, 800); k.glow(x, y, r(5, 13), "#ffe9a0", 1); });
        k.each(14, () => k.glint(r(0, 1600), r(0, 600), r(8, 20), "#fff6d8"));
    },
    wild(k) {
        const r = k.r;
        // the angel's wings darken the sky, and the cracks run red-gold
        k.glow(40, 120, 520, "#160428", 0.85); k.glow(1580, 120, 480, "#160428", 0.75);
        lairWing(k, -70, 20, 1.6, -34, "#14081f", 1); lairWing(k, 1670, 40, 1.5, 34, "#14081f", -1); lairWing(k, -80, 520, 0.9, -62, "#220c34", 1); lairWing(k, 1680, 520, 0.95, 62, "#220c34", -1);
        [[1140, 200, 0.4], [1140, 200, 2.6], [1100, 360, 1.9], [1180, 40, -0.5]].forEach(([x, y, a]) => { k.crack(x, y, a, 520, "#ff4a6a", 12, 2); k.crack(x, y, a, 380, "#ffe9a0", 4, 1); });
        k.each(60, () => { const x = r(0, 1600), y = r(0, 880); k.at(x, y, () => k.path("M0 -34Q19 -6 8 32Q-16 6 0 -34Z", "#12061e", { stroke: "#ff5a7a", "stroke-width": 2 }), { r: r(-80, 80), s: r(0.7, 1.5) }); });
    }
});

// ---- The Giant Squirrel: the vault under the roots, where a hundred winters of hoarding are heaped ----
// (an acorn, with or without a hoarded letter on it)
const lairAcorn = (k, x, y, s, turn, letter) => k.at(x, y, () => {
    k.path("M-26 -8C-30 22 -12 40 0 47C12 40 30 22 26 -8Z", k.lin([[0, "#f0b45a"], [0.55, "#c8742a"], [1, "#6a3410"]], 0, 0, 1, 0), { stroke: "#2a1406", "stroke-width": 3 });
    k.path("M-31 -6C-34 -32 34 -32 31 -6Q0 4 -31 -6Z", "#6a4220", { stroke: "#2a1406", "stroke-width": 3 });
    k.line("M-24 -14l8 -8M-12 -9l12 -15M4 -8l13 -15M18 -9l8 -9M-18 -20l20 15M2 -24l22 16", "#b8884a", 2);
    k.line("M0 -25q1 -10 10 -13", "#6a4220", 6); k.oval(-11, 9, 4, 12, "#ffe0a8", { opacity: 0.6 });
    if (letter) k.text(2, 28, letter, 27, "#3a1a06");
}, { s, r: turn });
Lairs.register("hollow", {
    move: "sway",
    pivot: [800, -100],
    back(k) {
        const r = k.r;
        k.sky([[0, "#150a04"], [0.4, "#3a1e0a"], [0.75, "#6a3c12"], [1, "#2a1606"]]);
        k.glow(1180, 560, 620, "#ffb24a", 0.5);
        // the far side of the cavern: galleries dug into the earth, each stuffed full
        [[170, 360, 105], [400, 250, 74], [620, 420, 92], [790, 190, 60], [180, 590, 70]].forEach(([x, y, s]) => { k.blob(x, y, s * 1.14, 0.12, "#7a4a1c", {}, s * 0.86); k.blob(x, y + 3, s, 0.12, "#140803", {}, s * 0.74); k.glow(x, y + 14, s, "#ffb24a", 0.4, s * 0.6); for (let i = 0; i < 9; i++) lairAcorn(k, x + r(-s * 0.6, s * 0.6), y + s * 0.34 + r(-18, 12), s / 170, r(-60, 60)); });
        // the mountain of the hoard
        k.path("M720 900Q900 640 1050 470Q1160 340 1230 350Q1340 380 1450 580Q1560 760 1720 800V900Z", k.lin([[0, "#7a4416"], [1, "#2a1404"]]));
        const heap = (cx, top, w, base, count, s) => { const list = []; for (let i = 0; i < count; i++) { const x = cx + r(-w, w), edge = top + Math.pow(Math.abs(x - cx) / w, 1.5) * (base - top); list.push([x, r(edge, base)]); } list.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => lairAcorn(k, x, y, s * r(0.75, 1.2), r(-75, 75), r() < 0.13 ? k.pick("WORDSNUT".split("")) : "")); };
        heap(1215, 370, 400, 840, 250, 0.95); heap(180, 700, 250, 880, 60, 1);
        // the greatest acorn of all, on the summit, the page rolled up inside it
        k.glow(1215, 280, 240, "#ffe08a", 0.65);
        lairAcorn(k, 1215, 262, 3.1, 4);
        k.at(1222, 290, () => { k.line("M-30 -46L-8 -16L-26 4L4 30L-6 58", "#fff4c0", 9); k.rect(-8, -14, 46, 34, "#f4ecd2", { stroke: "#6a4a20", "stroke-width": 3, transform: "rotate(12)" }); k.line("M2 -2h24M0 8h18", "#7a5a34", 3, { transform: "rotate(12)" }); });
        // the roots: the whole oak's weight overhead
        const root = (p, w0, w1) => { k.limb(p, w0, w1, "#2a1408"); k.limb(p.map(([x, y]) => [x - w0 * 0.16, y - w0 * 0.08]), w0 * 0.26, 2, "#8a5426", { opacity: 0.85 }); };
        k.ridge(34, 40, 14, "#1c0c04", { up: true, smooth: true });
        root([[-80, 960], [40, 560], [-60, 280], [210, -60]], 190, 60); root([[1690, 960], [1500, 640], [1700, 320], [1440, -60]], 180, 56);
        root([[130, -60], [250, 220], [520, 40], [690, 250]], 74, 8); root([[1480, -40], [1330, 150], [1000, -10], [880, 190]], 66, 8); root([[560, -60], [620, 90], [500, 140], [545, 300]], 44, 5); root([[-40, 420], [180, 380], [190, 560], [400, 590]], 48, 5); root([[1660, 130], [1520, 200], [1580, 380], [1440, 430]], 40, 5); root([[960, -60], [930, 80], [1040, 100], [1000, 240]], 30, 4);
        k.each(46, () => { const x = r(0, 1600), y = r(-10, 80), l = r(30, 130); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(r(-22, 22))} ${k.n(l * 0.6)} ${k.n(r(-16, 16))} ${k.n(l)}`, "#8a5c30", r(1.5, 3.5), { opacity: 0.75 }); });
        // the ground, and the sorting floor: baskets, a barrel, a ladder up the heap
        k.ridge(850, 18, 12, k.lin([[0, "#5a3410"], [1, "#180a02"]]), { smooth: true });
        const basket = (x, y, s) => k.at(x, y, () => { heap(0, -62, 62, -24, 22, 0.5); k.path("M-82 -28H82L62 50H-62Z", "#a8762e", { stroke: "#3a2008", "stroke-width": 5 }); for (let i = -60; i < 70; i += 20) k.line(`M${i} -26L${i * 0.8} 48`, "#5a3a10", 4); for (let j = -12; j < 44; j += 18) k.line(`M${-76 + j * 0.28} ${j}H${76 - j * 0.28}`, "#d8a048", 7); }, { s });
        basket(470, 840, 1); basket(640, 866, 0.72); basket(330, 868, 0.6);
        k.at(850, 822, () => { k.path("M-52 -66Q-72 0 -52 66H52Q72 0 52 -66Z", "#7a4a1c", { stroke: "#2a1406", "stroke-width": 5 }); [-40, 36].forEach(y => k.line(`M-60 ${y}Q0 ${y + 12} 60 ${y}`, "#c8a868", 8)); k.text(0, 14, "NUTS", 32, "#f0d49a"); k.oval(0, -66, 52, 13, "#2a1406"); for (let i = 0; i < 7; i++) lairAcorn(k, r(-34, 34), r(-86, -66), 0.55, r(-50, 50)); });
        k.line("M940 862L1090 510M1010 874L1150 526", "#d8a860", 11); for (let i = 1; i < 9; i++) k.line(`M${940 + i * 16.7} ${862 - i * 39}l68 13`, "#b8864a", 8);
        // toadstools
        [[110, 790, 1.2], [185, 836, 0.7], [1520, 806, 1], [1450, 860, 0.7], [720, 868, 0.55], [330, 250, 0.4], [560, 540, 0.45]].forEach(([x, y, s]) => k.at(x, y, () => { k.path("M-13 46Q-18 6 -10 -8H10Q18 6 13 46Z", "#f0e0c0"); k.path("M-56 0C-50 -62 50 -62 56 0Q0 18 -56 0Z", k.lin([[0, "#7dffd4"], [1, "#2a8a7a"]]), { stroke: "#0c3a30", "stroke-width": 4 }); [[-26, -22, 8], [8, -34, 10], [30, -14, 6]].forEach(([a, b, c]) => k.circle(a, b, c, "#eafff6")); }, { s }));
    },
    air(k) {
        const r = k.r;
        // the dangling root ends, with nuts strung on them
        [[300, 330], [480, 190], [760, 120], [1100, 90], [1360, 240], [70, 520]].forEach(([x, l]) => { const p = [[x, -60], [x + r(-50, 50), l * 0.4], [x + r(-50, 50), l * 0.7], [x + r(-30, 30), l]]; k.limb(p, 11, 3, "#8a5c30"); const e = k.along(p, 1); lairAcorn(k, e.x, e.y + 26, 0.7, r(-20, 20)); });
        k.each(24, () => k.at(r(0, 1600), r(60, 780), () => k.path("M0 -17C13 -12 14 6 0 19C-14 6 -13 -12 0 -17Z", k.pick(["#e8852b", "#c2652b", "#f2c13b", "#8a4a1c"]), { opacity: 0.85 }), { r: r(-180, 180), s: r(0.5, 1.1) }));
    },
    light(k) {
        const r = k.r;
        k.glow(1215, 280, 190, "#fff0b0", 0.55);
        [[110, 770], [1520, 790], [330, 240], [560, 530], [185, 825]].forEach(([x, y]) => k.glow(x, y, 150, "#6affd0", 0.55));
        k.each(46, () => k.glow(r(0, 1600), r(80, 820), r(6, 15), "#ffd86a", 0.95));
        k.each(16, () => k.glint(1215 + r(-380, 380), r(360, 800), r(7, 17), "#fff4c8"));
    },
    wild(k) {
        const r = k.r;
        // the hoard comes down, the roots grind, and the great eyes open in the dark
        k.each(70, () => { const x = r(-40, 1640), y = r(-40, 700), s = r(0.7, 1.7); k.line(`M${k.n(x)} ${k.n(y - 150 * s)}V${k.n(y - 44 * s)}`, "#ffd88a", 5 * s, { opacity: 0.35 }); lairAcorn(k, x, y, s, r(-140, 140), r() < 0.15 ? "?" : ""); });
        k.crack(210, -40, 1.7, 420, "#ff6a2a", 12, 2); k.crack(1440, -40, 1.4, 420, "#ff6a2a", 12, 2); k.crack(-40, 640, 0.4, 330, "#ff6a2a", 9, 1);
        [[620, 140], [90, 300]].forEach(([x, y]) => [-52, 52].forEach(e => { k.glow(x + e, y, 100, "#ff5a1a", 0.85); k.oval(x + e, y, 32, 24, "#ffcf3f"); k.oval(x + e, y, 8, 21, "#200a02"); k.line(e < 0 ? `M${x - 98} ${y - 52}L${x - 16} ${y - 20}` : `M${x + 98} ${y - 52}L${x + 16} ${y - 20}`, "#200a02", 15); }));
    }
});

// ---- Poseidon: the throne hall of the drowned city, the whole sea standing over its dome ----
Lairs.register("atlantis", {
    move: "drift",
    back(k) {
        const r = k.r;
        k.sky([[0, "#7af0e0"], [0.3, "#1c9ab8"], [0.7, "#0b4a7a"], [1, "#042038"]]);
        for (let i = 0; i < 9; i++) k.shaft(120 + i * 180 + r(-50, 50), -150, r(-20, 20), 1000, r(30, 80), r(160, 340), "#e8fff4", r(0.1, 0.22));
        // the city beyond the glass: domes and spires in the blue
        for (let i = 0; i < 13; i++) { const x = 40 + i * 128 + r(-30, 30), h = r(110, 250), w = r(60, 100); k.rect(x, 660 - h, w, h + 60, "#0f6a90", { opacity: 0.75 }); if (i % 2) k.path(`M${x} ${662 - h}a${w / 2} ${w * 0.55} 0 0 1 ${w} 0Z`, "#0f6a90", { opacity: 0.75 }); else k.poly([[x - 4, 662 - h], [x + w / 2, 600 - h], [x + w + 4, 662 - h]], "#0f6a90", { opacity: 0.75 }); for (let y = 690 - h; y < 640; y += 36) k.rect(x + w * 0.4, y, 11, 15, "#c8fff0", { opacity: 0.45 }); }
        // the ribs of the great dome
        [[800, 760, 880], [800, 760, 700]].forEach(([cx, cy, R], n) => { k.path(`M${cx - R} ${cy}A${R} ${R * 0.95} 0 0 1 ${cx + R} ${cy}`, "none", { stroke: "#c89a3c", "stroke-width": n ? 5 : 13, opacity: n ? 0.55 : 0.85 }); });
        for (let i = 1; i < 10; i++) { const a = Math.PI + (i / 10) * Math.PI; k.line(`M800 ${760 - 840}Q${k.n(800 + Math.cos(a) * 560)} ${k.n(760 + Math.sin(a) * 700)} ${k.n(800 + Math.cos(a) * 880)} 760`, "#c89a3c", 4.5, { opacity: 0.5 }); }
        // colonnades of white marble
        const marble = k.lin([[0, "#f4fffa"], [0.4, "#b8e0dc"], [1, "#3a7a8a"]], 0, 0, 1, 0), gold = k.lin([[0, "#fff0b0"], [0.5, "#e0b040"], [1, "#8a5a14"]], 0, 0, 1, 0);
        const column = (x, w, top, base, broken) => { k.rect(x - w / 2, top, w, base - top, marble); for (let i = -2; i <= 2; i++) k.line(`M${x + i * w * 0.19} ${top + 12}V${base - 12}`, "#5a9aa4", 3, { opacity: 0.6 }); k.rect(x - w * 0.75, base - 4, w * 1.5, 22, marble); if (broken) k.poly([[x - w / 2, top + 2], [x - w * 0.2, top - 34], [x, top - 6], [x + w * 0.26, top - 44], [x + w / 2, top + 2]], marble); else { k.rect(x - w * 0.8, top - 26, w * 1.6, 28, gold, { rx: 5 }); [-1, 1].forEach(d => { k.circle(x + d * w * 0.62, top + 4, w * 0.2, "none", { stroke: "#e0b040", "stroke-width": 6 }); }); } k.line(`M${x - w / 2} ${k.n((top + base) / 2 + r(-90, 90))}l${k.n(w * 0.6)} ${k.n(r(14, 40))}`, "#2e6a7a", 3, { opacity: 0.8 }); };
        column(420, 40, 330, 700); column(540, 32, 430, 700, true); column(750, 34, 380, 700, true);
        column(66, 96, 170, 822); column(250, 70, 250, 800); column(1560, 100, 140, 822); column(1400, 60, 300, 790);
        // the pediment over the throne, and the dais in steps
        k.poly([[880, 262], [1180, 120], [1480, 262]], marble, { stroke: "#e0b040", "stroke-width": 9 }); k.rect(872, 262, 616, 34, gold); k.circle(1180, 210, 34, "#7af0e0", { stroke: "#e0b040", "stroke-width": 8 });
        column(920, 54, 322, 700); column(1440, 54, 322, 700);
        for (let i = 0; i < 5; i++) k.rect(940 - i * 52, 676 + i * 38, 480 + i * 104, 40, k.lin([[0, "#e8fff8"], [1, "#4a8a9a"]]), { stroke: "#2e6a7a", "stroke-width": 3 });
        // the throne: a great shell and a seat of coral
        k.at(1180, 560, () => { for (let i = -7; i <= 7; i++) k.at(0, 80, () => k.path("M-28 0Q-34 -180 0 -260Q34 -180 28 0Z", k.lin([[0, i % 2 ? "#ffd8c8" : "#ffb8b0"], [1, "#b86a7a"]]), { stroke: "#8a4a5a", "stroke-width": 4 }), { r: i * 11.5 }); k.rect(-92, -20, 184, 140, gold, { rx: 14, stroke: "#6a4210", "stroke-width": 6 }); k.rect(-62, 6, 124, 96, "#12687a", { rx: 8 }); [-118, 118].forEach(x => { k.rect(x - 24, 30, 48, 96, gold, { rx: 10, stroke: "#6a4210", "stroke-width": 5 }); k.circle(x, 22, 22, "#e8fff8", { stroke: "#6a4210", "stroke-width": 4 }); }); });
        // two tridents of gold standing guard
        const trident = (x, turn) => k.at(x, 830, () => { k.line("M0 0V-430", "#6a4210", 22); k.line("M0 0V-430", "#e0b040", 13); k.line("M-62 -520Q-70 -430 0 -420Q70 -430 62 -520M0 -420V-540", "#6a4210", 24); k.line("M-62 -520Q-70 -430 0 -420Q70 -430 62 -520M0 -420V-540", "#ffd86a", 14); [[-62, -520], [62, -520], [0, -540]].forEach(([a, b]) => k.poly([[a - 17, b + 6], [a, b - 40], [a + 17, b + 6]], "#fff0b0", { stroke: "#6a4210", "stroke-width": 4 })); k.circle(0, -418, 17, "#7af0e0", { stroke: "#6a4210", "stroke-width": 5 }); }, { r: turn });
        trident(848, -7); trident(1512, 7);
        // the floor: mosaic of waves, the drowned page among the pearls
        k.rect(-120, 866, 1840, 150, "#0a3a58");
        for (let x = -100; x < 1700; x += 90) { k.path(`M${x} 884q22 -26 45 0t45 0`, "none", { stroke: "#e0b040", "stroke-width": 5 }); k.circle(x + 22, 902, 5, "#7af0e0"); }
        k.ridge(846, 12, 14, "#12607a", { smooth: true, o: { opacity: 0.75 } });
        [[360, 842], [610, 872], [760, 848]].forEach(([x, y]) => { k.path(`M${x - 46} ${y}Q${x} ${y + 34} ${x + 46} ${y}Q${x} ${y + 10} ${x - 46} ${y}Z`, "#ffb8b0"); for (let i = -3; i <= 3; i++) k.path(`M${x} ${y + 4}L${x + i * 15 - 8} ${y - 36 + Math.abs(i) * 5}L${x + i * 15 + 8} ${y - 36 + Math.abs(i) * 5}Z`, "#ffd8c8"); k.circle(x, y - 3, 13, k.rad([[0, "#fff"], [1, "#a8d8e8"]], 0.35, 0.3)); });
        k.at(500, 850, () => { k.rect(-44, -30, 88, 60, "#e8f8e8"); for (let i = -16; i < 22; i += 12) k.line(`M-32 ${i}H${k.n(r(8, 30))}`, "#2e6a7a", 3.5); }, { r: -14 });
        // sea growth on the stones
        k.each(30, i => { const x = i % 2 ? r(0, 330) : r(1330, 1600), y = r(806, 870), c = k.pick(["#ff7a9a", "#ffb04a", "#c87ae8", "#5ae0a8"]); for (let j = -2; j <= 2; j++) { const l = r(26, 66); k.line(`M${k.n(x)} ${k.n(y)}q${j * 8} ${k.n(-l * 0.5)} ${j * 17} ${k.n(-l)}`, c, r(5, 9)); } });
    },
    air(k) {
        const r = k.r;
        // shoals of fish passing, and the weed
        const fish = (x, y, s, c) => k.at(x, y, () => { k.path("M-28 0Q0 -19 28 0Q0 19 -28 0ZM-24 0L-46 -14L-40 0L-46 14Z", c); k.circle(14, -3, 3.5, "#04202c"); }, { s });
        [[300, 170, "#ffd23f", 1], [1320, 90, "#ff8a6a", -1], [640, 540, "#e8fff8", 1], [100, 430, "#7ae0ff", 1]].forEach(([x, y, c, d]) => k.each(11, () => fish(x + r(-130, 130), y + r(-70, 70), r(0.45, 0.85) * (d < 0 ? 1 : 1), c)));
        [30, 150, 330, 1330, 1460, 1580].forEach(x => { const h = r(190, 340), p = [[x, 940], [x + r(-80, 80), 900 - h * 0.35], [x + r(-80, 80), 900 - h * 0.7], [x + r(-60, 60), 900 - h]]; k.limb(p, 18, 3, "#1f9a6a", { opacity: 0.92 }); });
        k.each(40, () => { const x = r(0, 1600), y = r(0, 860), s = r(3, 13); k.circle(x, y, s, "#fff", { opacity: 0.1, stroke: "#e8fff8", "stroke-width": 2, "stroke-opacity": 0.75 }); k.circle(x - s * 0.35, y - s * 0.35, s * 0.22, "#fff"); });
    },
    light(k) {
        const r = k.r;
        k.glow(1180, 560, 300, "#fff0c0", 0.4); k.glow(1180, 210, 110, "#7af0e0", 0.9); k.glow(800, -40, 700, "#e8fff4", 0.35, 260);
        // the net of light the surface throws on everything
        k.each(110, () => { const x = r(-50, 1650), y = r(560, 900); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(r(14, 40))} ${k.n(r(-18, 18))} ${k.n(r(46, 90))} ${k.n(r(-8, 8))}`, "#d8fff4", r(1.5, 4), { opacity: r(0.18, 0.5) }); });
        [[848, 292], [1512, 292], [360, 836], [610, 866], [760, 842]].forEach(([x, y]) => k.glow(x, y, 70, "#fff6c8", 0.8));
    },
    wild(k) {
        const r = k.r;
        // the dome gives way: the sea bursts in and a whirlpool opens
        k.fill("#02122a", { opacity: 0.28 });
        [[120, 130, 0.5], [660, -30, 1.7], [1500, 130, 2.6], [1000, -40, 1.3]].forEach(([x, y, a]) => { k.crack(x, y, a, 300, "#e8fffa", 8, 2); for (let i = 0; i < 3; i++) { const s = a + r(-0.4, 0.4), l = r(260, 440); k.path(`M${x} ${y}Q${k.n(x + Math.cos(s) * l * 0.6)} ${k.n(y + Math.sin(s) * l * 0.4)} ${k.n(x + Math.cos(s) * l)} ${k.n(y + Math.sin(s) * l + 140)}`, "none", { stroke: "#d8fff8", "stroke-width": r(12, 34), "stroke-linecap": "round", opacity: 0.55 }); } k.glow(x, y, 120, "#fff", 0.8); });
        const whirl = (cx, cy, R) => { for (let i = 0; i < 26; i++) { const rr = R * (1 - i / 29), a = i * 0.9; k.path(`M${k.n(cx + Math.cos(a) * rr)} ${k.n(cy + Math.sin(a) * rr * 0.42)}A${k.n(rr)} ${k.n(rr * 0.42)} 0 0 1 ${k.n(cx + Math.cos(a + 3.6) * rr)} ${k.n(cy + Math.sin(a + 3.6) * rr * 0.42)}`, "none", { stroke: i % 2 ? "#e8fffa" : "#3ac8d8", "stroke-width": k.n(14 - i * 0.4), "stroke-linecap": "round", opacity: 0.65 }); } };
        whirl(140, 720, 300); whirl(1540, 380, 220);
        k.each(110, () => { const x = r(0, 1600), y = r(0, 890), s = r(4, 17); k.circle(x, y, s, "#fff", { opacity: 0.18, stroke: "#fff", "stroke-width": 2.5 }); });
    }
});

// ---- The Sandworm: the desert pouring into its pit, the old road going down with it ----
Lairs.register("dunes", {
    move: "drift",
    back(k) {
        const r = k.r;
        k.sky([[0, "#5a1c38"], [0.25, "#b8402c"], [0.52, "#f2923a"], [0.62, "#ffd478"], [1, "#e8a050"]]);
        // two suns
        k.glow(380, 250, 360, "#ffe9a0", 0.8); k.circle(380, 250, 118, k.lin([[0, "#fffbe0"], [1, "#ffc84a"]])); k.glow(640, 160, 160, "#ffb090", 0.8); k.circle(640, 160, 48, k.lin([[0, "#ffe0c8"], [1, "#ff6a4a"]]));
        k.each(5, i => k.oval(r(100, 1500), 120 + i * 56, r(140, 300), r(5, 12), "#7a2434", { opacity: 0.45 }));
        // far mesas and the dunes in their ranks
        [[130, 330, 130], [830, 260, 90], [1330, 400, 180]].forEach(([x, w, h]) => k.poly([[x - w / 2 - 40, 500], [x - w / 2, 500 - h], [x - w / 5, 500 - h - 14], [x, 500 - h + 8], [x + w / 2, 500 - h], [x + w / 2 + 40, 500]], "#8a3a34"));
        k.ridge(486, 24, 8, k.lin([[0, "#d8743a"], [1, "#a84a24"]]), { smooth: true });
        // another of its kind far out, breaching
        k.path("M1150 520Q1130 330 1230 322Q1330 326 1326 520L1282 520Q1290 378 1228 372Q1170 378 1196 520Z", "#7a2c24"); for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI; k.line(`M${k.n(1230 + Math.cos(a) * 58)} ${k.n(440 + Math.sin(a) * 66)}L${k.n(1230 + Math.cos(a) * 100)} ${k.n(440 + Math.sin(a) * 116)}`, "#a8452c", 6); }
        k.ridge(560, 30, 7, k.lin([[0, "#eda650"], [1, "#a85828"]]), { smooth: true });
        // the pit: ring inside ring, all of it sliding down
        const px = 900, py = 790;
        k.oval(px, py, 900, 262, k.lin([[0, "#d8843a"], [1, "#8a4018"]]));
        for (let i = 0; i < 13; i++) { const f = 1 - i / 13.6; k.oval(px + i * 5, py + i * 6, 860 * f, 248 * f, ["#e09444", "#b8662a", "#c8742e", "#9a4e1e"][i % 4], {}); }
        for (let i = 0; i < 60; i++) { const f = r(0.14, 0.95), a = r(0, 6.28), x = px + (1 - f) * 70 + Math.cos(a) * 860 * f, y = py + (1 - f) * 80 + Math.sin(a) * 248 * f; k.path(`M${k.n(x)} ${k.n(y)}Q${k.n(px + Math.cos(a + 0.3) * 760 * f * 0.9)} ${k.n(py + Math.sin(a + 0.3) * 220 * f * 0.9)} ${k.n(px + Math.cos(a + 0.55) * 640 * f * 0.8)} ${k.n(py + Math.sin(a + 0.55) * 190 * f * 0.8)}`, "none", { stroke: "#ffd890", "stroke-width": r(2, 6), "stroke-linecap": "round", opacity: 0.55 }); }
        k.oval(px + 66, py + 76, 150, 44, k.rad([[0, "#0c0302"], [0.7, "#2a0c04"], [1, "#8a4018"]]));
        // teeth ringing the dark
        for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = px + 66 + Math.cos(a) * 128, y = py + 76 + Math.sin(a) * 37; k.at(x, y, () => k.poly([[-11, 0], [0, 34], [11, 0]], "#f4e4c4", { stroke: "#5a2408", "stroke-width": 2.5 }), { r: (a * 180) / Math.PI + 90 }); }
        // what's going down with it: the old road, its signs, pillars, a great head of stone
        k.at(330, 690, () => { k.poly([[-300, -34], [120, 30], [150, 66], [-300, 16]], "#7a5038", { stroke: "#3a1c0c", "stroke-width": 5 }); for (let x = -270; x < 100; x += 62) k.line(`M${x} ${-9 + (x + 270) * 0.155}l34 6`, "#f4d89a", 7); }, { r: 3 });
        const signpost = (x, y, turn, word) => k.at(x, y, () => { k.line("M0 40V-96", "#5a3418", 14); k.path("M-72 -112H56L80 -90L56 -68H-72Z", "#a8744a", { stroke: "#3a1c0c", "stroke-width": 5 }); k.text(-4, -79, word, 31, "#2a1004"); k.oval(4, 42, 46, 13, "#e09444"); }, { r: turn });
        signpost(180, 640, -19, "WORD"); signpost(560, 706, 27, "ROAD"); signpost(1480, 668, 16, "TOWN");
        const pillar = (x, y, h, turn) => k.at(x, y, () => { k.rect(-24, -h, 48, h, k.lin([[0, "#f0cc90"], [0.4, "#c8985c"], [1, "#6a4426"]], 0, 0, 1, 0)); for (let yy = -h + 24; yy < 0; yy += 36) k.line(`M-24 ${yy}H24`, "#6a4426", 3); k.rect(-34, -h - 17, 68, 19, "#e8bc7c"); k.oval(0, 2, 56, 15, "#d8843a"); }, { r: turn });
        pillar(120, 770, 190, -13); pillar(250, 742, 120, 9); pillar(1380, 730, 220, 18); pillar(1520, 800, 150, -8);
        k.at(1190, 690, () => { k.path("M-90 52C-110 -60 -70 -130 4 -134C80 -128 108 -56 88 52Z", k.lin([[0, "#e8bc7c"], [1, "#8a5c34"]], 0, 0, 1, 0), { stroke: "#4a2a12", "stroke-width": 5 }); k.path("M-96 -70Q-104 -150 4 -152Q104 -146 100 -66L82 -96Q4 -120 -74 -98Z", "#a8703c", { stroke: "#4a2a12", "stroke-width": 5 }); [-40, 34].forEach(e => { k.oval(e, -56, 20, 9, "#4a2a12"); k.line(`M${e - 24} -76q24 -10 48 0`, "#4a2a12", 6); }); k.line("M-4 -52L-14 0H12", "#4a2a12", 7); k.line("M-34 26Q0 16 34 26", "#4a2a12", 7); k.oval(0, 56, 124, 28, "#e09444"); }, { r: -22 });
        // the ribs of the last thing it ate, arching over the near edge
        for (let i = 0; i < 5; i++) { k.line(`M${1330 + i * 70} 960Q${1300 + i * 66} ${760 + i * 24} ${1400 + i * 66} ${722 + i * 36}`, "#f4e4c4", 25 - i * 2); k.line(`M${270 - i * 70} 960Q${300 - i * 66} ${784 + i * 22} ${200 - i * 66} ${748 + i * 34}`, "#f4e4c4", 24 - i * 2); }
        k.each(140, () => k.circle(r(-40, 1640), r(560, 896), r(1.5, 4.5), "#7a3814", { opacity: 0.6 }));
    },
    air(k) {
        const r = k.r;
        // the wind taking the tops off the dunes
        k.each(34, () => { const x = r(-200, 1500), y = r(100, 820); k.line(`M${k.n(x)} ${k.n(y)}c${k.n(r(60, 130))} ${k.n(r(-40, 10))} ${k.n(r(160, 250))} ${k.n(r(10, 40))} ${k.n(r(280, 420))} ${k.n(r(-30, 16))}`, "#ffe4b0", r(2, 7), { opacity: r(0.2, 0.55) }); });
        k.each(150, () => k.circle(r(-60, 1660), r(40, 880), r(1.5, 4), k.pick(["#ffe4b0", "#fff4d8", "#c87830"]), { opacity: r(0.35, 0.85) }));
        k.letters(9, 0, 420, 1600, 840, 38, "#fff0c8", { opacity: 0.65 });
    },
    light(k) {
        k.glow(380, 250, 220, "#fff6c0", 0.65); k.glow(640, 160, 100, "#ff9a7a", 0.7); k.glow(966, 866, 230, "#ff5a1f", 0.75, 84); k.glow(1150, 634, 40, "#ffb02e", 0.9, 22); k.glow(1220, 614, 40, "#ffb02e", 0.9, 22);
    },
    wild(k) {
        const r = k.r;
        // the storm of sand rises, and more of its coils break the surface
        [[-60, 300], [1660, 260]].forEach(([x, y]) => k.each(26, () => k.blob(x + r(-170, 170), y + r(-320, 380), r(70, 170), 0.25, k.pick(["#c8742e", "#e8a050", "#9a4e1e"]), { opacity: 0.6 })));
        const coil = (x, y, R, t) => k.at(x, y, () => { k.path(`M${-R} 0Q${-R * 1.1} ${-R * 1.7} 0 ${-R * 1.75}Q${R * 1.1} ${-R * 1.7} ${R} 0L${R * 0.52} 0Q${R * 0.55} ${-R * 1.05} 0 ${-R * 1.08}Q${-R * 0.55} ${-R * 1.05} ${-R * 0.52} 0Z`, k.lin([[0, "#d8603a"], [1, "#6a2014"]]), { stroke: "#2a0a04", "stroke-width": 6 }); for (let i = 0; i < 11; i++) { const a = Math.PI + (i + 0.5) / 11 * Math.PI; k.line(`M${k.n(Math.cos(a) * R * 0.56)} ${k.n(Math.sin(a) * R * 1.1)}L${k.n(Math.cos(a) * R * 0.96)} ${k.n(Math.sin(a) * R * 1.68)}`, "#3a1008", 5); k.poly([[Math.cos(a) * R, Math.sin(a) * R * 1.72], [Math.cos(a) * R * 1.26, Math.sin(a) * R * 2.06], [Math.cos(a + 0.1) * R, Math.sin(a + 0.1) * R * 1.72]], "#f4d49a"); } k.each(30, () => k.circle(r(-R * 1.5, R * 1.5), r(-R * 0.6, 10), r(3, 13), "#ffd890")); }, { r: t });
        coil(130, 720, 170, -9); coil(1500, 660, 145, 13); coil(640, 640, 70, 6);
        k.crack(966, 870, 3.5, 520, "#ff6a1f", 11, 2); k.crack(966, 870, -0.35, 480, "#ff6a1f", 11, 2); k.crack(966, 866, -1.9, 240, "#ff9a3a", 8, 1);
        k.glow(966, 866, 330, "#ff3a0a", 0.6, 130);
    }
});

// ---- The Lava Beast: the heart of the mountain, a cave of black glass round a core of fire ----
// (a shard of crystal standing on (x, y), `turn` degrees off upright)
const lairShard = (k, x, y, h, w, turn, face, side, edge) => k.at(x, y, () => {
    k.poly([[-w / 2, 0], [-w * 0.56, -h * 0.72], [0, -h], [0, 0]], face, { stroke: edge, "stroke-width": 2.5 });
    k.poly([[0, 0], [0, -h], [w * 0.52, -h * 0.76], [w / 2, 0]], side, { stroke: edge, "stroke-width": 2.5 });
    k.line(`M${-w * 0.26} ${-h * 0.12}L${-w * 0.31} ${-h * 0.62}`, "#fff", 3, { opacity: 0.4 });
}, { r: turn });
Lairs.register("cave", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#0a0310"], [0.5, "#24081a"], [1, "#4a1008"]]);
        // facets of black glass lining the vault
        for (let y = -100; y < 800; y += 130) for (let x = -120; x < 1720; x += 150) { const a = x + r(-40, 40) + ((y / 130) % 2) * 70, b = y + r(-30, 30); k.poly([[a, b], [a + r(110, 190), b + r(-40, 40)], [a + r(40, 110), b + r(100, 180)]], k.pick(["#1c0a22", "#2a0e2c", "#160616", "#32121e"]), { stroke: "#5a2438", "stroke-width": 2, "stroke-opacity": 0.55 }); }
        // the core: the mountain's heart, veins running out of it into the rock
        const cx = 1170, cy = 360;
        k.glow(cx, cy, 620, "#ff5a14", 0.65);
        [-3.0, -2.3, -1.6, -0.9, -0.2, 0.5, 1.2, 1.9, 2.6].forEach(a => { k.crack(cx + Math.cos(a) * 150, cy + Math.sin(a) * 180, a, 430, "#8a1c08", 19, 2); });
        [-3.0, -2.3, -1.6, -0.9, -0.2, 0.5, 1.2, 1.9, 2.6].forEach(a => { k.crack(cx + Math.cos(a) * 150, cy + Math.sin(a) * 180, a, 300, "#ff8a22", 7, 1); });
        k.path(`M${cx} ${cy - 252}L${cx + 150} ${cy - 130}L${cx + 188} ${cy + 66}L${cx + 66} ${cy + 238}L${cx - 96} ${cy + 214}L${cx - 190} ${cy + 20}L${cx - 130} ${cy - 160}Z`, k.rad([[0, "#fffbd0"], [0.25, "#ffd23f"], [0.6, "#ff5a14"], [1, "#6a0e08"]], 0.5, 0.46, 0.58), { stroke: "#ffb04a", "stroke-width": 7 });
        k.line(`M${cx} ${cy - 252}L${cx - 30} ${cy - 40}L${cx - 130} ${cy - 160}M${cx - 30} ${cy - 40}L${cx + 150} ${cy - 130}M${cx - 30} ${cy - 40}L${cx + 188} ${cy + 66}M${cx - 30} ${cy - 40}L${cx + 66} ${cy + 238}M${cx - 30} ${cy - 40}L${cx - 190} ${cy + 20}L${cx - 96} ${cy + 214}`, "#ffe9a0", 3.5, { opacity: 0.7 });
        // ribs of rock holding it
        const claw = (p) => { k.limb(p, 96, 14, "#140610"); k.limb(p.map(([x, y]) => [x, y - 18]), 14, 2, "#ff6a1f", { opacity: 0.65 }); };
        claw([[840, 900], [860, 640], [880, 460], [1010, 420]]); claw([[1520, 900], [1490, 640], [1460, 460], [1330, 430]]); claw([[880, -60], [900, 80], [960, 150], [1080, 170]]); claw([[1480, -60], [1450, 90], [1380, 150], [1270, 160]]);
        // crystals, violet and black
        const cluster = (x, y, s, turn) => { const f = k.lin([[0, "#c88aff"], [1, "#3a1460"]]), g = k.lin([[0, "#8a4ac8"], [1, "#1c0830"]]); [[-70, 110, 36, -34], [-32, 170, 48, -14], [18, 240, 62, 4], [66, 150, 44, 24], [104, 90, 32, 46]].forEach(([a, h, w, t]) => lairShard(k, x + a * s, y, h * s, w * s, t + turn, f, g, "#e8c8ff")); };
        cluster(110, 800, 1.35, 8); cluster(1520, 790, 1.15, -12); cluster(520, 800, 0.62, -4); cluster(30, 330, 0.85, 82); cluster(1580, 270, 0.8, -84); cluster(390, 66, 0.7, 168);
        // the roof's stone teeth
        k.ridge(34, 30, 16, "#0c040c", { up: true }); k.spikes(-60, 1660, 20, 26, 260, 100, k.lin([[0, "#160816"], [1, "#4a1c24"]])); k.spikes(-60, 1660, -4, 20, 120, 80, "#0c040c");
        // falls of lava down both sides
        const fall = (x, w) => { k.path(`M${x - w / 2} -80C${x - w * 0.9} 210 ${x + w * 0.1} 460 ${x - w * 0.75} 812H${x + w * 0.85}C${x + w * 0.3} 470 ${x + w * 0.95} 220 ${x + w / 2} -80Z`, k.lin([[0, "#e8420c"], [0.55, "#ff8a1a"], [1, "#ffe27a"]])); k.line(`M${x - 5} -60C${x - w * 0.4} 220 ${x + w * 0.2} 480 ${x - 10} 800`, "#fff2a8", w * 0.24); k.line(`M${x + w * 0.26} 0C${x} 260 ${x + w * 0.4} 520 ${x + w * 0.2} 790`, "#ffd23f", w * 0.1); k.oval(x, 812, w * 2, 22, "#ffe27a"); };
        fall(270, 62); fall(760, 34);
        // the floor: plates of cooling rock on the fire
        k.rect(-120, 802, 1840, 220, k.lin([[0, "#ffd23f"], [0.3, "#ff5a14"], [1, "#8a1204"]]));
        for (let row = 0; row < 3; row++) { let x = -90 + r(-40, 40); const y = 810 + row * 36; while (x < 1680) { const w = r(90, 220) * (1 + row * 0.3); k.poly([[x, y + r(0, 8)], [x + w * 0.5, y - r(2, 8)], [x + w - 9, y + r(0, 8)], [x + w - 18, y + 27 + row * 4], [x + w * 0.35, y + 31 + row * 4], [x + 8, y + 24]], k.pick(["#1c0a0c", "#2a1010", "#140608"]), { stroke: "#ff8a2a", "stroke-width": 2.5, "stroke-opacity": 0.75 }); x += w + r(8, 20); } }
        k.spikes(-60, 1660, 812, 17, 130, 64, k.lin([[0, "#4a1c20"], [1, "#140608"]]), { up: true });
        // the anvil of rock, and the page smouldering on it
        k.path("M430 880L470 792L448 752H680L652 794L694 880Z", "#1c0a10", { stroke: "#ff8a3a", "stroke-width": 4 });
        k.at(560, 728, () => { k.path("M-62 -36L58 -42L64 32L-56 38Z", "#f4e4c4"); for (let i = -18; i < 24; i += 15) k.line(`M-40 ${i}H${k.n(r(10, 40))}`, "#7a4a24", 4); k.path("M-56 38L-36 12L-20 30L-4 8L14 28L36 6L48 22L64 32Z", "#ff7a1f"); k.path("M-30 38L-18 22L-6 32L10 20L24 34Z", "#ffe27a"); }, { r: -8 });
    },
    air(k) {
        const r = k.r;
        // loose shards hanging in the heat, and embers rising
        [[180, 220, 0.9], [620, 130, 0.65], [880, 600, 0.55], [1500, 520, 0.8], [400, 480, 0.6], [1380, 80, 0.5], [90, 590, 0.55]].forEach(([x, y, s]) => k.at(x, y, () => { lairShard(k, 0, 0, 66, 36, 0, "#a86ae8", "#4a1c70", "#e8c8ff"); lairShard(k, 0, -1, 40, 36, 180, "#6a34a0", "#2a0c48", "#c8a0f0"); }, { s, r: r(-34, 34) }));
        k.each(80, () => k.at(r(0, 1600), r(40, 800), () => k.path("M0 -7L5 0L0 9L-5 0Z", k.pick(["#ff9a3a", "#ffd23f", "#ff4a1a"]), { opacity: r(0.5, 1) }), { r: r(-40, 40), s: r(0.5, 1.3) }));
    },
    light(k) {
        const r = k.r;
        k.glow(1170, 360, 330, "#ffb02e", 0.6); k.glow(1170, 340, 130, "#fff8d0", 0.65); k.glow(270, 520, 170, "#ff8a1a", 0.55, 420); k.glow(760, 640, 110, "#ff8a1a", 0.55, 280); k.glow(800, 860, 880, "#ff5a14", 0.45, 150); k.glow(110, 700, 220, "#b46aff", 0.45); k.glow(1520, 700, 200, "#b46aff", 0.45);
        k.each(24, () => { const x = r(0, 1600), y = r(60, 780); k.glint(x, y, r(6, 15), k.pick(["#e8c8ff", "#ffe9a0"]), r(0.6, 1)); });
    },
    wild(k) {
        const r = k.r;
        // the heart beats hard: every vein lights, rock falls, the floor throws fire
        const cx = 1170, cy = 360;
        for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; k.crack(cx + Math.cos(a) * 170, cy + Math.sin(a) * 210, a, r(520, 900), "#ffb02e", 12, 2); }
        [268, 340].forEach(R => k.circle(cx, cy, R, "none", { stroke: "#ffd23f", "stroke-width": 9, opacity: 0.4 }));
        k.glow(cx, cy, 460, "#ffe27a", 0.5);
        k.each(18, () => { const x = r(0, 1600), y = r(60, 640), s = r(18, 46); k.line(`M${k.n(x)} ${k.n(y - s * 4)}V${k.n(y - s)}`, "#ff7a2a", s * 0.5, { opacity: 0.4 }); k.blob(x, y, s, 0.4, "#1c0a10", { stroke: "#ff8a2a", "stroke-width": 4 }); });
        [[130, 280], [640, 190], [980, 150], [1480, 300]].forEach(([x, h]) => lairJet(k, x, 850, h));
    }
});
