// The lairs of the deep and the weather: the Kraken's trench, the Yeti's glacier vault, the eye of Thunderhead's storm
// and Sir Squall's keep in the clouds. (See lairs.js for the stage and the brushes.)

// ---- The Kraken: a galleon broken on the floor of the deepest trench, arms coming up out of the dark ----
// (an arm of the deep: a tapering curl with suckers down one side)
const lairArm = (k, p, w0, skin, under, o = {}) => {
    k.limb(p, w0, 6, skin, o);
    for (let i = 1; i < 24; i++) {
        const t = i / 24.5, q = k.along(p, t), w = (w0 + (6 - w0) * t) / 2;
        k.circle(q.x + q.nx * w * 0.55, q.y + q.ny * w * 0.55, w * 0.3 + 1.5, under, o);
        k.circle(q.x + q.nx * w * 0.55, q.y + q.ny * w * 0.55, w * 0.12, skin, o);
    }
};
Lairs.register("ocean", {
    move: "sway",
    pivot: [800, 900],
    back(k) {
        const r = k.r;
        k.sky([[0, "#0e4a62"], [0.3, "#102a52"], [0.7, "#160f33"], [1, "#07040f"]]);
        k.shaft(760, -140, 18, 900, 90, 420, "#7fe8e0", 0.2); k.shaft(960, -140, -4, 1000, 60, 300, "#7fe8e0", 0.16); k.shaft(560, -140, 34, 800, 40, 240, "#7fe8e0", 0.12);
        k.each(7, () => k.at(r(200, 1400), r(60, 330), () => k.path("M-22 0Q0 -13 22 0Q0 13 -22 0ZM-20 0L-36 -10V10Z", "#0a2438"), { s: r(0.5, 1.1) }));
        // the walls of the trench
        const wall = (side, color, reach) => {
            let d = `M${side < 0 ? -120 : 1720} -120`;
            for (let y = -120; y <= 960; y += 90) d += `L${k.n((side < 0 ? 0 : 1600) - side * (reach * (0.45 + Math.max(0, y) / 1100) + r(-50, 50)))} ${y}`;
            k.path(d + `L${side < 0 ? -120 : 1720} 960Z`, color);
        };
        wall(-1, "#171038", 300); wall(1, "#171038", 280); wall(-1, "#0c0822", 170); wall(1, "#0c0822", 150);
        // coral and anemones glowing on them
        k.each(38, i => {
            const left = i % 2 === 0, x = left ? r(0, 190) : r(1420, 1600), y = r(150, 840), c = k.pick(["#ff5fa8", "#3fe0c8", "#a77bff", "#ff9a52"]);
            for (let j = -2; j <= 2; j++) { const a = j * 0.45 + (left ? 0.7 : -0.7), l = r(18, 46); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(Math.sin(a) * l * 0.4)} ${k.n(-l * 0.5)} ${k.n(Math.sin(a) * l)} ${k.n(-Math.cos(a) * l)}`, c, r(3, 7), { opacity: 0.75 }); k.circle(x + Math.sin(a) * l, y - Math.cos(a) * l, r(3, 5), "#fff", { opacity: 0.55 }); }
        });
        // the floor, and the galleon broken across it
        k.ridge(780, 30, 12, "#1b1440", { smooth: true });
        const plank = "#34233a", rail = "#6a4a58";
        const mast = (x, y, len, turn) => k.at(x, y, () => {
            k.line(`M0 0V${-len}`, "#2a1c30", 16); k.line(`M-78 ${-len * 0.72}H78M-52 ${-len * 0.94}H52`, "#2a1c30", 9);
            k.path(`M-72 ${-len * 0.72}Q-40 ${-len * 0.62} -58 ${-len * 0.36}L-30 ${-len * 0.44}L-14 ${-len * 0.28}Q30 ${-len * 0.5} 8 ${-len * 0.38}L72 ${-len * 0.72}Z`, "#8d8aa8", { opacity: 0.55 });
            k.line(`M0 ${-len}L-120 0M0 ${-len}L112 0`, "#57426a", 2.5);
        }, { r: turn });
        mast(1130, 672, 420, -14); mast(1420, 690, 350, 22);
        k.at(1070, 740, () => { k.path("M-260 -76Q-250 70 -70 96L74 78L40 22L82 -14L44 -52L70 -74Z", plank, { stroke: "#120a1c", "stroke-width": 5 }); k.path("M-286 -128H-130L-124 -74H-262Z", plank, { stroke: "#120a1c", "stroke-width": 5 }); for (let y = -46; y < 80; y += 28) k.line(`M-250 ${y}Q-100 ${y + 16} 52 ${y - 4}`, "#150d20", 4); k.line("M-286 -128H-130M-266 -76H70", rail, 9); for (let x = -200; x < 20; x += 62) { k.circle(x, -26, 17, "#120a1c", { stroke: rail, "stroke-width": 6 }); k.circle(x, -26, 8, "#7fffd0"); } [-262, -218, -176].forEach(x => k.rect(x, -114, 24, 24, "#ffd27a", { opacity: 0.8 })); }, { r: -9 });
        k.at(1410, 748, () => { k.path("M-118 -62L-90 -32L-126 6L-84 46L-110 80Q120 86 190 -80L150 -110Z", plank, { stroke: "#120a1c", "stroke-width": 5 }); for (let y = -30; y < 60; y += 28) k.line(`M-96 ${y}Q40 ${y + 8} 150 ${y - 40}`, "#150d20", 4); k.line("M-118 -64L152 -112", rail, 9); [-40, 40].forEach(x => { k.circle(x, -26 - x * 0.2, 15, "#120a1c", { stroke: rail, "stroke-width": 5 }); k.circle(x, -26 - x * 0.2, 7, "#7fffd0"); }); }, { r: 13 });
        // the anchor, its chain running up into the dark
        k.chain(320, -40, 236, 650, "#4a5578", 24);
        k.at(230, 724, () => { k.line("M0 -62V92M-52 -28H52M-92 34Q-70 112 0 100Q70 112 92 34", "#59668e", 24); k.circle(0, -80, 22, "none", { stroke: "#59668e", "stroke-width": 13 }); k.path("M-112 52L-90 6L-62 46ZM112 52L90 6L62 46Z", "#59668e"); }, { r: -18 });
        // the arms
        lairArm(k, [[60, 960], [-40, 620], [330, 560], [190, 330]], 108, "#4c2470", "#b377d8");
        lairArm(k, [[1580, 960], [1700, 640], [1390, 520], [1520, 250]], 96, "#4c2470", "#b377d8");
        lairArm(k, [[420, 970], [380, 800], [620, 860], [600, 730]], 66, "#3a1a58", "#8d5ab4");
        // treasure and bones in the silt; the page, caught under a crate
        k.ridge(862, 12, 14, "#0b0720", { smooth: true });
        k.each(80, () => k.oval(720 + r(-150, 150) * r(), r(842, 884), r(7, 13), r(3, 6), k.pick(["#ffd23f", "#c9961e", "#ffe88a"])));
        k.at(720, 826, () => { k.rect(-56, -34, 112, 60, "#5a3428", { rx: 7, stroke: "#1c0e10", "stroke-width": 4 }); k.path("M-56 -34Q0 -86 56 -34Z", "#7a4a34", { stroke: "#1c0e10", "stroke-width": 4 }); k.line("M-56 -10H56M-28 -56V26M28 -56V26", "#d8ac4a", 6); k.circle(0, -10, 8, "#ffe27a"); }, { r: -6 });
        k.at(842, 852, () => { k.rect(-40, -26, 80, 52, "#cfe4de", { opacity: 0.9 }); for (let y = -14; y < 20; y += 11) k.line(`M-30 ${y}H${k.n(r(8, 30))}`, "#3a6a78", 3); }, { r: 17 });
    },
    air(k) {
        const r = k.r;
        [90, 150, 1470, 1545, 520, 1010].forEach((x, i) => { const h = r(180, 380) * (i > 3 ? 0.45 : 1), p = [[x, 960], [x + r(-90, 90), 900 - h * 0.4], [x + r(-90, 90), 900 - h * 0.7], [x + r(-70, 70), 900 - h]]; k.limb(p, 22, 4, "#10524c", { opacity: 0.92 }); for (let j = 2; j < 10; j++) { const q = k.along(p, j / 10); k.at(q.x, q.y, () => k.path("M0 0C16 -18 40 -14 48 -2C32 12 14 12 0 0Z", "#1a7466", { opacity: 0.85 }), { r: j % 2 ? -26 + r(-16, 16) : 206 + r(-16, 16) }); } });
        k.each(46, () => { const x = r(40, 1560), y = r(20, 850), s = r(4, 14); k.circle(x, y, s, "#bfefff", { opacity: 0.12, stroke: "#bfefff", "stroke-width": 2 }); k.circle(x - s * 0.35, y - s * 0.35, s * 0.2, "#fff", { opacity: 0.8 }); });
    },
    light(k) {
        const r = k.r;
        // anglerfish waiting with their lamps, and drifting plankton
        [[250, 230, 1, 1], [1380, 150, 0.85, -1], [620, 620, 0.55, 1]].forEach(([x, y, s, d]) => k.at(x, y, () => { k.glow(66 * d, -46, 100, "#bfff9a", 0.85); k.circle(66 * d, -46, 10, "#efffd0"); k.line(`M${8 * d} -38Q${40 * d} -86 ${66 * d} -50`, "#6a8a8a", 4); k.circle(20 * d, -10, 8, "#d8ff8a"); k.line(`M${6 * d} 22l${9 * d} 15l${8 * d} -13l${9 * d} 15l${8 * d} -14l${9 * d} 12`, "#cfeee0", 3); }, { s }));
        k.glow(780, 830, 210, "#ffd86a", 0.35, 90); k.glow(1000, 700, 190, "#6affc8", 0.3); k.glow(1380, 730, 140, "#6affc8", 0.28);
        k.each(70, () => { const x = r(0, 1600), y = r(120, 860); k.glow(x, y, r(5, 14), k.pick(["#6af0e0", "#b48cff", "#8affb0"]), 0.85); });
    },
    wild(k) {
        const r = k.r;
        [[1800, 330, 1330, 120, 1440, 460, 1150, 360], [-200, 200, 220, 60, 140, 420, 460, 330], [1780, 800, 1280, 860, 1330, 560, 1080, 610], [-180, 640, 260, 760, 190, 470, 430, 560], [720, -180, 620, 150, 940, 100, 860, 300]].forEach(a => lairArm(k, [[a[0], a[1]], [a[2], a[3]], [a[4], a[5]], [a[6], a[7]]], 120, "#7a2e9c", "#f0a8ff"));
        k.each(16, () => k.blob(r(0, 1600), r(0, 900), r(40, 130), 0.35, "#0a0316", { opacity: 0.45 }));
        [[330, 120], [1270, 800]].forEach(([x, y]) => [-40, 40].forEach(d => { k.glow(x + d, y, 70, "#ff4a8a", 0.8); k.oval(x + d, y, 24, 13, "#ffd24a"); k.rect(x + d - 18, y - 3, 36, 6, "#240820"); }));
    }
});

// ---- The Yeti: a vault inside the glacier, his page of the Everbook frozen into the great block ----
Lairs.register("snow", {
    move: "drift",
    back(k) {
        const r = k.r;
        k.sky([[0, "#07132e"], [0.4, "#16386a"], [0.75, "#4c88b8"], [1, "#a8d8ee"]]);
        k.stars(90, 260);
        // far peaks through the crevasse
        for (const [x, y, w] of [[430, 330, 330], [820, 270, 380], [1180, 360, 300]]) { k.poly([[x - w, 700], [x, y], [x + w, 700]], "#3b6a9c"); k.poly([[x - w * 0.27, y + 100], [x, y], [x + w * 0.27, y + 100], [x + 40, y + 70], [x, y + 112], [x - 46, y + 76]], "#e8f6ff", { opacity: 0.9 }); }
        // the walls of ice, facet by facet
        const wall = (side, reach) => {
            const edge = [];
            for (let y = -120; y <= 960; y += 108) edge.push([(side < 0 ? 0 : 1600) - side * (reach + r(-80, 80) - Math.sin((y / 900) * 3.1) * 90), y]);
            const out = side < 0 ? -120 : 1720;
            k.poly([[out, -120], ...edge, [out, 960]], "#1d4674");
            for (let i = 1; i < edge.length; i++) { const [x0, y0] = edge[i - 1], [x1, y1] = edge[i]; k.poly([[x0, y0], [x1, y1], [(x0 + out) / 2 + r(-60, 60), (y0 + y1) / 2 + r(-30, 30)]], k.pick(["#3a74a8", "#2c5a8c", "#5a98c8", "#244e80"]), { stroke: "#bfe8ff", "stroke-width": 2.5, "stroke-opacity": 0.45 }); }
        };
        wall(-1, 250); wall(1, 170);
        // columns of ice
        const column = (x, w) => { k.path(`M${x - w} -60Q${x - w * 0.2} 260 ${x - w * 0.45} 470Q${x - w * 0.3} 700 ${x - w * 1.2} 900H${x + w * 1.2}Q${x + w * 0.3} 700 ${x + w * 0.4} 450Q${x + w * 0.2} 230 ${x + w} -60Z`, k.lin([[0, "#6aaed8"], [0.35, "#d8f4ff"], [0.6, "#7ec0e4"], [1, "#2e6090"]], 0, 0, 1, 0), { opacity: 0.9 }); k.line(`M${x - w * 0.15} -40Q${x - w * 0.02} 300 ${x - w * 0.18} 520`, "#fff", 4, { opacity: 0.7 }); };
        column(330, 56); column(1520, 72);
        // the great block, and what is frozen in it
        const block = [[990, 330], [1080, 224], [1300, 206], [1440, 300], [1470, 750], [960, 768]];
        k.poly(block, k.lin([[0, "#cdeeff", 0.92], [0.5, "#7cb8e4", 0.85], [1, "#38709f", 0.95]], 0, 0, 1, 1), { stroke: "#e8faff", "stroke-width": 5 });
        k.at(1210, 470, () => { k.rect(-112, -146, 224, 292, "#f4ecd2", { opacity: 0.72 }); for (let y = -112; y < 120; y += 30) k.line(`M-84 ${y}H${k.n(r(20, 86))}`, "#52708a", 7, { opacity: 0.65 }); k.rect(-84, 84, 38, 38, "none", { stroke: "#52708a", "stroke-width": 5, opacity: 0.65 }); k.rect(-46, 84, 38, 38, "#52708a", { opacity: 0.55 }); }, { r: -7 });
        k.poly([[1080, 224], [1130, 330], [990, 330]], "#fff", { opacity: 0.35 }); k.poly([[1300, 206], [1360, 420], [1440, 300]], "#fff", { opacity: 0.22 }); k.poly([[960, 768], [1070, 560], [1150, 760]], "#fff", { opacity: 0.2 });
        k.line("M1015 380L1070 300L1085 380M1430 640L1390 560L1425 500M1045 710L1120 640", "#fff", 3.5, { opacity: 0.75 });
        // icicles from the vault
        k.ridge(40, 40, 18, "#183a66", { up: true }); k.spikes(-60, 1660, 30, 34, 210, 62, k.lin([[0, "#5a98cc"], [1, "#e8fbff"]]), { o: { opacity: 0.94 } }); k.spikes(-60, 1660, 6, 26, 110, 44, "#2e6296");
        // drifts, and what else the cold has kept: skis, a sled, the ribs of something huge
        k.ridge(760, 30, 9, k.lin([[0, "#d8f0ff"], [1, "#6a98c4"]]), { smooth: true });
        for (let i = 0; i < 6; i++) k.line(`M${470 + i * 52} 816Q${450 + i * 52} ${674 + Math.abs(i - 2.5) * 22} ${512 + i * 52} ${668 + Math.abs(i - 2.5) * 22}`, "#e4dcc4", 17);
        k.line("M440 816Q600 786 792 818", "#c8bda0", 22);
        k.line("M150 850L250 620M214 852L196 612", "#c0483c", 14); k.line("M250 620q4 -20 -14 -24M196 612q-4 -20 14 -26", "#c0483c", 14);
        k.at(880, 832, () => { k.line("M-70 20H56Q90 18 92 -12", "#7a4a2c", 10); k.line("M-52 18V-14H48V18M-30 -14V18M8 -14V18", "#a86a3c", 9); }, { r: -5 });
        k.ridge(858, 16, 11, k.lin([[0, "#f4fbff"], [1, "#9cc4e0"]]), { smooth: true });
        // his tracks
        [[300, 884, -14], [430, 856, 8], [560, 886, -10], [690, 862, 10]].forEach(([x, y, t]) => k.at(x, y, () => { k.oval(0, 0, 30, 17, "#7aa4cc"); [-22, -8, 8, 22].forEach(d => k.circle(d, -22 + Math.abs(d) * 0.2, 7, "#7aa4cc")); }, { r: t }));
    },
    air(k) {
        const r = k.r;
        // the northern lights across the top of the crevasse
        [["#5affb0", 70, 0.34], ["#7ad8ff", 140, 0.24], ["#c08aff", 40, 0.2]].forEach(([c, y, a]) => { let d = `M-150 ${y + 90}`; for (let x = -150; x <= 1750; x += 190) d += `Q${x + 95} ${k.n(y + r(-80, 80))} ${x + 190} ${k.n(y + r(10, 130))}`; k.line(d, c, 76, { opacity: a * 0.5 }); k.line(d, c, 30, { opacity: a }); k.each(70, () => { const x = r(-100, 1700); k.line(`M${k.n(x)} ${k.n(y + r(20, 100))}v${k.n(-r(30, 130))}`, c, r(3, 9), { opacity: a * 0.55 }); }); });
        k.each(90, () => { const x = r(0, 1600), y = r(0, 900); k.circle(x, y, r(2, 6), "#fff", { opacity: r(0.35, 0.85) }); });
    },
    light(k) {
        const r = k.r;
        k.glow(1210, 470, 420, "#9ae4ff", 0.5); k.glow(330, 450, 220, "#c8f4ff", 0.3); k.glow(800, 880, 700, "#e8f8ff", 0.2, 160);
        k.each(26, () => { const x = r(30, 1570), y = r(40, 850); k.glint(x, y, r(6, 17), "#fff", r(0.5, 1)); });
    },
    wild(k) {
        const r = k.r;
        // the glacier cracks and the frost closes in
        [[1210, 470, 0], [1210, 470, 2.1], [1210, 470, 4.2], [1000, 340, 3.8], [1440, 720, 0.9]].forEach(([x, y, a]) => { k.crack(x, y, a, 330, "#eafaff", 7, 2); });
        k.crack(-20, 120, 0.5, 420, "#fff", 8, 2); k.crack(1640, 60, 2.5, 380, "#fff", 8, 2); k.crack(200, 920, -1.1, 360, "#fff", 8, 2);
        [[-40, -40], [1640, -40], [-40, 940], [1640, 940]].forEach(([x, y]) => { k.glow(x, y, 460, "#f4fcff", 0.85); k.each(26, () => { const a = Math.atan2(450 - y, 800 - x) + r(-0.8, 0.8), l = r(90, 330); k.line(`M${x} ${y}l${k.n(Math.cos(a) * l)} ${k.n(Math.sin(a) * l)}`, "#fff", r(2, 5), { opacity: 0.7 }); k.glint(x + Math.cos(a) * l, y + Math.sin(a) * l, r(8, 22), "#fff"); }); });
        k.spikes(0, 1600, -20, 16, 330, 80, "#dff6ff", { o: { opacity: 0.9 } });
    }
});

// ---- Thunderhead: inside the storm itself, its wall wheeling around the eye, the city small and far below ----
Lairs.register("rain", {
    move: "turn",
    pivot: [1150, 300],
    reach: 1400,
    back(k) {
        const r = k.r;
        k.sky([[0, "#0d111d"], [0.5, "#273249"], [0.82, "#3c4a66"], [1, "#151a28"]]);
        // the eye: clear night straight up through the middle of it
        k.glow(1150, 300, 360, "#a8d0ff", 0.42);
        k.circle(1150, 300, 130, k.rad([[0, "#0a1230"], [0.8, "#1c2c58"], [1, "#6a8ac0"]]));
        k.each(36, () => { const a = r(0, 6.28), d = Math.sqrt(r()) * 112; k.circle(1150 + Math.cos(a) * d, 300 + Math.sin(a) * d, r(0.8, 2), "#fff"); });
        // the wall of cloud: ring on ring of it
        for (let ring = 9; ring >= 1; ring--) {
            const R = 132 + ring * ring * 9 + ring * 30, count = 12 + ring * 4, tone = ["#8496bc", "#6d7ea4", "#5a698e", "#495678", "#3b4664", "#303a54", "#262e46", "#1e2438", "#181d2c"][ring - 1];
            for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2 + ring * 0.7 + r(-0.12, 0.12), x = 1150 + Math.cos(a) * R, y = 300 + Math.sin(a) * R * 0.74, s = 22 + ring * 13; k.at(x, y, () => k.blob(0, 0, s * 1.7, 0.22, tone, { opacity: 0.82 }, s * 0.62), { r: (a * 180) / Math.PI + 112 }); }
        }
        // the city, a long way down
        k.rect(-120, 760, 1840, 240, "#0c101c");
        for (let x = -40; x < 1640; x += r(26, 54)) { const h = r(26, 108) * (x > 380 && x < 560 ? 1.7 : 1), w = r(24, 50); k.rect(x, 842 - h, w, h + 70, k.pick(["#111728", "#161d33", "#0e1322"])); for (let wy = 848 - h; wy < 836; wy += 13) for (let wx = x + 5; wx < x + w - 6; wx += 11) if (r() < 0.34) k.rect(wx, wy, 5, 6, k.pick(["#ffd86a", "#ffd86a", "#8ad8ff", "#ff9ac0"]), { opacity: 0.9 }); }
        k.rect(-120, 862, 1840, 140, "#070a13"); k.each(50, () => { const x = r(0, 1600); k.line(`M${k.n(x)} ${k.n(r(866, 890))}h${k.n(r(14, 60))}`, k.pick(["#ffd86a", "#8ad8ff"]), 2.5, { opacity: 0.45 }); });
        // the tallest spire, its lightning rod
        k.path("M196 900L214 560H232V500H244V420H252V300H258V420H266V500H278V560H296L314 900Z", "#0b0e19", { stroke: "#4a5a80", "stroke-width": 3 });
        k.circle(255, 296, 9, "#dff4ff"); for (let y = 590; y < 850; y += 34) k.rect(236, y, 38, 9, "#ffd86a", { opacity: 0.75 });
        // signs torn loose, their letters running off in the wet
        const sign = (x, y, w, word, color, turn) => k.at(x, y, () => { k.rect(-w / 2, -36, w, 72, "#141a2c", { rx: 9, stroke: color, "stroke-width": 5 }); k.text(0, 17, word, 46, color); [...word].forEach((c, i) => { if (r() > 0.35) { const dx = -w / 2 + 26 + (i * (w - 52)) / Math.max(1, word.length - 1); k.line(`M${k.n(dx)} 24v${k.n(r(26, 92))}`, color, 5, { opacity: 0.65 }); k.circle(dx, 24 + r(96, 124), 4.5, color, { opacity: 0.8 }); } }); k.line(`M${-w / 2 + 18} -36l-30 -46M${w / 2 - 18} -36l12 -30`, "#5a6a8c", 4); }, { r: turn });
        sign(130, 150, 220, "OPEN", "#ff7ab0", -17); sign(1460, 650, 180, "CAFE", "#7ae8ff", 14); sign(600, 74, 170, "BOOKS", "#ffd86a", 8);
        // umbrellas swept up
        const brolly = (x, y, s, turn, color) => k.at(x, y, () => { k.path("M-70 0C-66 -78 66 -78 70 0Q52 -16 35 0Q18 -16 0 0Q-18 -16 -35 0Q-52 -16 -70 0Z", color, { stroke: "#0b0e19", "stroke-width": 4 }); k.line("M-35 0Q-24 -54 0 -58Q24 -54 35 0M0 -58V0", "#0b0e19", 2.5); k.line("M0 0V72q0 18 -19 14", "#c8d4ec", 6); k.line("M0 -58v-11", "#c8d4ec", 5); }, { s, r: turn });
        brolly(420, 250, 1, -38, "#e8505a"); brolly(1510, 150, 0.8, 52, "#ffd23f"); brolly(780, 700, 0.6, 130, "#4fc0a0"); brolly(80, 520, 1.15, -74, "#7a8af0"); brolly(1340, 800, 0.5, -20, "#e87ab8");
    },
    air(k) {
        const r = k.r;
        // the wind itself, wheeling round the eye
        for (let i = 0; i < 110; i++) {
            const R = r(180, 1390), a = r(0, 6.28), span = r(0.18, 0.62), at = t => [1150 + Math.cos(t) * R, 300 + Math.sin(t) * R];
            const [x0, y0] = at(a), [x1, y1] = at(a + span);
            k.path(`M${k.n(x0)} ${k.n(y0)}A${k.n(R)} ${k.n(R)} 0 0 1 ${k.n(x1)} ${k.n(y1)}`, "none", { stroke: "#b8d0f4", "stroke-width": r(2, 9), "stroke-linecap": "round", opacity: r(0.07, 0.22) });
            if (i % 5 === 0) k.text(x1, y1, k.pick("RAINSTORMWET".split("")), r(20, 44), "#cfe0ff", { opacity: 0.5, transform: `rotate(${k.n(((a + span) * 180) / Math.PI + 90)} ${k.n(x1)} ${k.n(y1)})` });
        }
    },
    light(k) {
        const r = k.r;
        k.glow(1150, 300, 210, "#cfe6ff", 0.4); k.glow(255, 296, 130, "#bfe8ff", 0.75); k.glow(800, 850, 780, "#ffcf7a", 0.18, 130);
        [[560, 430, 190], [1420, 470, 220], [840, 150, 150], [200, 330, 130]].forEach(([x, y, s]) => { k.glow(x, y, s, "#a8c8ff", 0.55); });
        k.each(60, () => { const x = r(-40, 1640), y = r(-40, 860); k.line(`M${k.n(x)} ${k.n(y)}l-9 ${k.n(r(22, 46))}`, "#a8ccff", 2, { opacity: r(0.25, 0.65) }); });
    },
    wild(k) {
        const r = k.r;
        const bolt = (x, y, len, a) => { const d = []; let px = x, py = y; for (let i = 0; i < 9; i++) { d.push(`${k.n(px)} ${k.n(py)}`); px += Math.cos(a) * len / 9 + r(-38, 38); py += Math.sin(a) * len / 9 + r(-14, 14); } const path = "M" + d.join("L"); k.line(path, "#7a9cff", 26, { opacity: 0.22 }); k.line(path, "#bcd4ff", 11, { opacity: 0.75 }); k.line(path, "#fff", 4); k.glow(px, py, 90, "#cfe0ff", 0.8); };
        bolt(120, -40, 620, 1.35); bolt(255, 300, 330, -1.9); bolt(1550, -20, 560, 1.95); bolt(680, -40, 340, 1.4); bolt(1180, 420, 450, 1.7); bolt(1640, 420, 420, 2.6);
        k.glow(60, 40, 420, "#b34aff", 0.4); k.glow(1560, 820, 460, "#b34aff", 0.35);
        k.each(110, () => { const x = r(-40, 1700), y = r(-40, 860); k.line(`M${k.n(x)} ${k.n(y)}l-36 ${k.n(r(70, 130))}`, "#cfe4ff", r(2, 4), { opacity: r(0.35, 0.8) }); });
    }
});

// ---- Sir Squall: his keep on an island of cloud, every banner blown flat ----
Lairs.register("sky", {
    move: "drift",
    back(k) {
        const r = k.r;
        k.sky([[0, "#15347a"], [0.4, "#3f7ac4"], [0.68, "#e8a0a0"], [0.82, "#ffd090"], [1, "#fff0d0"]]);
        k.stars(50, 200, "#fff", 1.4);
        k.glow(420, 640, 520, "#ffe7a8", 0.85); k.circle(420, 650, 108, "#fff6d8");
        const cloud = (x, y, s, top, under) => { const puffs = [[-120, 20, 62], [-60, -18, 76], [22, -34, 90], [100, -6, 70], [150, 28, 48], [0, 26, 80], [-90, 40, 54]]; k.at(x, y, () => { puffs.forEach(([a, b, c]) => k.circle(a, b + 12, c, under)); puffs.forEach(([a, b, c]) => k.circle(a - 5, b - 4, c * 0.88, top)); k.rect(-150, 28, 300, 40, under, { rx: 20 }); }, { s }); };
        cloud(180, 330, 0.55, "#ffd8cc", "#c87aa0"); cloud(760, 200, 0.45, "#ffe2d8", "#a874b0"); cloud(690, 600, 0.7, "#fff0dc", "#dc96a0"); cloud(60, 130, 0.65, "#cfd8ff", "#7a78c0");
        // isles of stone adrift
        const isle = (x, y, s) => k.at(x, y, () => { k.path("M-80 0H84L50 36L28 34L12 90L-6 52L-24 66L-46 24Z", k.lin([[0, "#8a6a8c"], [1, "#4a3668"]])); k.path("M-86 2Q-40 -20 0 -14Q50 -22 90 2Q40 16 -86 2Z", "#78b060"); k.line("M30 -14V-50", "#6a4a38", 7); k.circle(30, -60, 26, "#4f9058"); k.circle(12, -50, 17, "#68aa68"); }, { s });
        isle(250, 510, 1); isle(590, 300, 0.6); isle(80, 650, 0.75);
        // the keep
        const stone = k.lin([[0, "#f4eee8"], [0.5, "#c8bcd4"], [1, "#6a5a90"]], 0, 0, 1, 0), roof = k.lin([[0, "#5a86d8"], [1, "#26367a"]], 0, 0, 1, 0), line = "#3a2c5c";
        const tower = (x, base, top, w, spire) => { k.rect(x - w / 2, top, w, base - top, stone, { stroke: line, "stroke-width": 4 }); k.rect(x - w / 2 - 9, top - 14, w + 18, 20, stone, { stroke: line, "stroke-width": 4 }); for (let i = -1; i <= 1; i++) k.rect(x + i * (w / 2.4) - 8, top - 30, 16, 18, stone, { stroke: line, "stroke-width": 3 }); k.path(`M${x - w / 2 - 4} ${top - 30}Q${x - w * 0.18} ${top - spire * 0.45} ${x} ${top - spire}Q${x + w * 0.18} ${top - spire * 0.45} ${x + w / 2 + 4} ${top - 30}Z`, roof, { stroke: line, "stroke-width": 4 }); for (let y = top + 38; y < base - 50; y += 76) k.path(`M${x - 10} ${y + 30}V${y + 6}a10 10 0 0 1 20 0V${y + 30}Z`, "#ffd878", { stroke: line, "stroke-width": 3 }); k.line(`M${x} ${top - spire}v-46`, line, 5); k.path(`M${x} ${top - spire - 46}Q${x - 50} ${top - spire - 58} ${x - 132} ${top - spire - 38}L${x - 100} ${top - spire - 30}L${x - 138} ${top - spire - 14}Q${x - 56} ${top - spire - 30} ${x} ${top - spire - 14}Z`, "#e8505a", { stroke: line, "stroke-width": 3 }); };
        tower(1050, 700, 440, 86, 150); tower(1470, 700, 400, 92, 168);
        k.rect(1070, 520, 380, 180, stone, { stroke: line, "stroke-width": 4 }); for (let x = 1090; x < 1430; x += 44) k.rect(x, 498, 26, 24, stone, { stroke: line, "stroke-width": 3 });
        tower(1265, 540, 320, 128, 214);
        k.path("M1205 700V610a60 60 0 0 1 120 0V700Z", "#3a2450", { stroke: line, "stroke-width": 5 }); k.line("M1235 700V562M1265 700V550M1295 700V562M1205 620H1325M1205 660H1325", "#b8946a", 5);
        for (let y = 540; y < 695; y += 30) for (let x = 1085 + ((y / 30) % 2) * 22; x < 1440; x += 46) if (x < 1190 || x > 1340) k.line(`M${x} ${y}h24`, line, 3, { opacity: 0.35 });
        // a great windmill wheel on the gatehouse
        k.at(895, 520, () => { k.line("M0 0V196", "#8a6a54", 18); for (let i = 0; i < 4; i++) k.group(`rotate(${i * 90 + 24})`, () => { k.line("M0 0L0 -146", "#6a4a38", 8); k.path("M5 -34L46 -40L52 -140L5 -144Z", "#f8f0e0", { stroke: "#6a4a38", "stroke-width": 4, opacity: 0.95 }); k.line("M5 -70L48 -74M5 -108L50 -110", "#6a4a38", 3); }); k.circle(0, 0, 18, "#ffd23f", { stroke: "#6a4a38", "stroke-width": 5 }); });
        // the island of cloud it all stands on, and the sea of cloud below
        cloud(1060, 726, 1.15, "#fff", "#c4acd8"); cloud(1330, 742, 1.4, "#fff", "#c4acd8"); cloud(1560, 716, 1.05, "#fff", "#c4acd8"); cloud(890, 752, 0.75, "#fff", "#c4acd8");
        for (let x = -60; x < 1700; x += 150) cloud(x + r(-30, 30), 858 + r(-16, 22), r(0.75, 1.05), "#fff4ec", "#d8a4bc");
        // jousting lances and shields by the edge
        [[70, -14, "#e8505a"], [120, 5, "#4f86d9"], [168, 17, "#ffd23f"]].forEach(([x, t, c]) => k.at(x, 900, () => { k.line("M0 0V-258", "#8a6040", 11); k.path("M-11 -250L0 -312L11 -250Z", "#e8eef8", { stroke: line, "stroke-width": 3 }); k.path("M0 -246l50 12l-30 8l28 13l-48 4Z", c); }, { r: t }));
        k.at(128, 806, () => { k.path("M-52 -52H52V4Q44 52 0 70Q-44 52 -52 4Z", "#4f86d9", { stroke: "#ffe9a0", "stroke-width": 8 }); k.line("M-30 -12q34 -28 48 0t-18 18M-34 22q40 -16 62 6", "#fff", 8); });
    },
    air(k) {
        const r = k.r;
        const cloud = (x, y, s) => k.at(x, y, () => { [[-90, 14, 40], [-36, -12, 54], [32, -18, 60], [90, 10, 38]].forEach(([a, b, c]) => k.circle(a, b, c, "#fff", { opacity: 0.5 })); k.rect(-126, 12, 250, 36, "#fff", { rx: 18, opacity: 0.45 }); }, { s });
        cloud(200, 190, 1); cloud(1420, 130, 0.85); cloud(960, 80, 0.55); cloud(520, 780, 0.8);
        // the gale: curling strokes of wind, feathers and loose letters riding it
        [[80, 250], [320, 440], [700, 130], [980, 330], [160, 740], [1230, 90], [620, 700], [1480, 560]].forEach(([x, y]) => k.line(`M${x - 190} ${y}C${x - 40} ${k.n(y - r(10, 36))} ${x + 60} ${y + 8} ${x + 110} ${y - 14}c42 -22 18 -62 -12 -42c-18 14 -6 32 10 28`, "#fff", r(3, 7), { opacity: 0.55 }));
        k.each(20, () => k.at(r(0, 1600), r(60, 820), () => { k.path("M0 -24Q13 -4 5 22Q-11 4 0 -24Z", "#fff", { opacity: 0.92 }); k.line("M0 -18L7 32", "#8aa0d0", 2); }, { r: r(48, 130), s: r(0.6, 1.2) }));
        k.letters(10, 0, 60, 1600, 800, 36, "#fff", { opacity: 0.6 });
    },
    light(k) {
        k.glow(420, 650, 240, "#fff4c0", 0.7);
        for (let i = 0; i < 9; i++) k.shaft(420, 650, 108 + i * 18, 900, 14, 150, "#fff2c0", 0.17);
        k.glow(1265, 620, 130, "#ffc868", 0.55); k.glow(1265, 120, 200, "#fff", 0.2);
    },
    wild(k) {
        const r = k.r;
        // the gale breaks: dark thunder heads and two funnels, with the banners torn away
        [[80, 30], [380, -20], [700, 10], [1560, 40], [1700, 300], [-60, 360]].forEach(([x, y]) => k.each(7, () => k.blob(x + r(-150, 150), y + r(-60, 80), r(60, 125), 0.18, k.pick(["#33315e", "#46427a", "#26244a"]), { opacity: 0.9 })));
        const funnel = (x, y, h, w) => { for (let i = 0; i < 26; i++) { const t = i / 26, yy = y + t * h, ww = w * (1 - t * 0.86), off = Math.sin(t * 5.5) * 46 * t; k.oval(x + off, yy, ww, 15 + (1 - t) * 11, "#6a66a0", { opacity: 0.5 }); k.line(`M${k.n(x + off - ww)} ${k.n(yy)}Q${k.n(x + off)} ${k.n(yy + 28)} ${k.n(x + off + ww)} ${k.n(yy - 5)}`, "#d8d4ff", 3.5, { opacity: 0.6 }); } };
        funnel(160, 20, 820, 190); funnel(1520, 40, 720, 150);
        [[-50, 200], [200, 520], [520, 150], [900, 640], [1100, 220], [380, 820]].forEach(([x, y]) => k.line(`M${x} ${y}c160 -50 290 30 420 -24c70 -30 40 -90 -6 -66`, "#fff", r(8, 14), { opacity: 0.55 }));
        k.each(44, () => k.at(r(0, 1600), r(0, 900), () => k.path("M0 -26Q15 -4 6 24Q-12 4 0 -26Z", "#fff"), { r: r(50, 130), s: r(0.6, 1.5) }));
    }
});
