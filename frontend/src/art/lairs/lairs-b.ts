// The lairs of the deep and the weather: the Kraken's trench, the Yeti's glacier vault, the eye of Thunderhead's storm
// and Sir Squall's keep in the clouds. (See lairs.js for the stage and the brushes.)

import { Lairs, lairFlicker, lairTwinkle } from "./lairs";

// ---- The Kraken: a galleon broken on the floor of the deepest trench, arms coming up out of the dark ----
// (an arm of the deep: a tapering curl with suckers down one side)
const lairArm = (k, p: number[][], w0: number, skin: string, under: string, o = {}) => {
    k.limb(p, w0, 6, skin, o);
    for (let i = 1; i < 24; i++) {
        const t = i / 24.5, q = k.along(p, t), w = (w0 + (6 - w0) * t) / 2;
        k.circle(q.x + q.nx * w * 0.55, q.y + q.ny * w * 0.55, w * 0.3 + 1.5, under, o);
        k.circle(q.x + q.nx * w * 0.55, q.y + q.ny * w * 0.55, w * 0.12, skin, o);
    }
};
// (weed rooted at (x, 900), h tall, and a bubble column)
export const lairWeed = (x: number, h: number, t: number, delay: number, stem = "#10524c", leaf = "#1a7466") => ({ move: "swing", at: [x, 900], box: [-125, -h - 40, 125, 30], t, a: 3, delay, paint(k) {
    const r = k.r, p = [[0, 60], [r(-90, 90), -h * 0.4], [r(-90, 90), -h * 0.7], [r(-70, 70), -h]];
    k.limb(p, 22, 4, stem, { opacity: 0.92 });
    for (let j = 2; j < 10; j++) { const q = k.along(p, j / 10); k.at(q.x, q.y, () => k.path("M0 0C16 -18 40 -14 48 -2C32 12 14 12 0 0Z", leaf, { opacity: 0.85 }), { r: j % 2 ? -26 + r(-16, 16) : 206 + r(-16, 16) }); }
} });
export const lairBubbles = (x: number, y: number, rise: number, t: number, delay: number) => ({ move: "rise", at: [x, y], box: [-40, -90, 40, 40], t, a: rise, delay, paint(k) {
    [[0, 0, 13], [-18, -34, 7], [14, -52, 9], [-4, -74, 5]].forEach(([a, b, s]) => { k.circle(a, b, s, "#bfefff", { opacity: 0.16, stroke: "#bfefff", "stroke-width": 2 }); k.circle(a - s * 0.35, b - s * 0.35, s * 0.2, "#fff", { opacity: 0.8 }); });
} });
Lairs.register("ocean", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#0e4a62"], [0.3, "#102a52"], [0.7, "#160f33"], [1, "#07040f"]]);
        k.shaft(760, -140, 18, 900, 90, 420, "#7fe8e0", 0.2); k.shaft(960, -140, -4, 1000, 60, 300, "#7fe8e0", 0.16); k.shaft(560, -140, 34, 800, 40, 240, "#7fe8e0", 0.12);
        k.each(7, () => k.at(r(200, 1400), r(60, 330), () => k.path("M-22 0Q0 -13 22 0Q0 13 -22 0ZM-20 0L-36 -10V10Z", "#0a2438"), { s: r(0.5, 1.1) }));
        // the walls of the trench
        const wall = (side: number, color: string, reach: number) => {
            let d = `M${side < 0 ? -120 : 1720} -120`;
            for (let y = -120; y <= 960; y += 90) d += `L${k.n((side < 0 ? 0 : 1600) - side * (reach * (0.45 + Math.max(0, y) / 1100) + r(-50, 50)))} ${y}`;
            k.path(d + `L${side < 0 ? -120 : 1720} 960Z`, color);
        };
        wall(-1, "#171038", 300); wall(1, "#171038", 280); wall(-1, "#0c0822", 170); wall(1, "#0c0822", 150);
        // coral and anemones glowing on them
        k.each(38, (i: number) => {
            const left = i % 2 === 0, x = left ? r(0, 190) : r(1420, 1600), y = r(150, 840), c = k.pick(["#ff5fa8", "#3fe0c8", "#a77bff", "#ff9a52"]);
            for (let j = -2; j <= 2; j++) { const a = j * 0.45 + (left ? 0.7 : -0.7), l = r(18, 46); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(Math.sin(a) * l * 0.4)} ${k.n(-l * 0.5)} ${k.n(Math.sin(a) * l)} ${k.n(-Math.cos(a) * l)}`, c, r(3, 7), { opacity: 0.75 }); k.circle(x + Math.sin(a) * l, y - Math.cos(a) * l, r(3, 5), "#fff", { opacity: 0.55 }); }
        });
        // the floor, and the galleon broken across it
        k.ridge(780, 30, 12, "#1b1440", { smooth: true });
        const plank = "#34233a", rail = "#6a4a58";
        const mast = (x: number, y: number, len: number, turn: number) => k.at(x, y, () => {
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
        lairArm(k, [[420, 970], [380, 800], [620, 860], [600, 730]], 66, "#3a1a58", "#8d5ab4");
        // treasure and bones in the silt; the page, caught under a crate
        k.ridge(862, 12, 14, "#0b0720", { smooth: true });
        k.each(80, () => k.oval(720 + r(-150, 150) * r(), r(842, 884), r(7, 13), r(3, 6), k.pick(["#ffd23f", "#c9961e", "#ffe88a"])));
        k.at(720, 826, () => { k.rect(-56, -34, 112, 60, "#5a3428", { rx: 7, stroke: "#1c0e10", "stroke-width": 4 }); k.path("M-56 -34Q0 -86 56 -34Z", "#7a4a34", { stroke: "#1c0e10", "stroke-width": 4 }); k.line("M-56 -10H56M-28 -56V26M28 -56V26", "#d8ac4a", 6); k.circle(0, -10, 8, "#ffe27a"); }, { r: -6 });
        k.at(842, 852, () => { k.rect(-40, -26, 80, 52, "#cfe4de", { opacity: 0.9 }); for (let y = -14; y < 20; y += 11) k.line(`M-30 ${y}H${k.n(r(8, 30))}`, "#3a6a78", 3); }, { r: 17 });
    },
    parts: [
        { move: "swing", at: [60, 960], box: [-180, -700, 340, -85], t: 8.5, a: 1.7, paint: (k) => lairArm(k, [[0, 0], [-100, -340], [270, -400], [130, -630]], 108, "#4c2470", "#b377d8") },
        { move: "swing", at: [1580, 960], box: [-260, -780, 180, -85], t: 10, a: 1.6, delay: -4, paint: (k) => lairArm(k, [[0, 0], [120, -320], [-190, -440], [-60, -710]], 96, "#4c2470", "#b377d8") },
        lairWeed(150, 330, 6, 0), lairWeed(1470, 300, 7, -3), lairWeed(520, 160, 5, -1), lairWeed(1010, 140, 5.6, -4),
        lairBubbles(230, 760, 300, 9, 0), lairBubbles(1450, 780, 340, 11, -5), lairBubbles(1010, 720, 220, 8, -2)
    ]
});

// ---- The Yeti: a vault inside the glacier, his page of the Everbook frozen into the great block ----
Lairs.register("snow", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#07132e"], [0.4, "#16386a"], [0.75, "#4c88b8"], [1, "#a8d8ee"]]);
        k.stars(90, 260);
        // far peaks through the crevasse
        for (const [x, y, w] of [[430, 330, 330], [820, 270, 380], [1180, 360, 300]]) { k.poly([[x - w, 700], [x, y], [x + w, 700]], "#3b6a9c"); k.poly([[x - w * 0.27, y + 100], [x, y], [x + w * 0.27, y + 100], [x + 40, y + 70], [x, y + 112], [x - 46, y + 76]], "#e8f6ff", { opacity: 0.9 }); }
        // the walls of ice, facet by facet
        const wall = (side: number, reach: number) => {
            const edge = [];
            for (let y = -120; y <= 960; y += 108) edge.push([(side < 0 ? 0 : 1600) - side * (reach + r(-80, 80) - Math.sin((y / 900) * 3.1) * 90), y]);
            const out = side < 0 ? -120 : 1720;
            k.poly([[out, -120], ...edge, [out, 960]], "#1d4674");
            for (let i = 1; i < edge.length; i++) { const [x0, y0] = edge[i - 1], [x1, y1] = edge[i]; k.poly([[x0, y0], [x1, y1], [(x0 + out) / 2 + r(-60, 60), (y0 + y1) / 2 + r(-30, 30)]], k.pick(["#3a74a8", "#2c5a8c", "#5a98c8", "#244e80"]), { stroke: "#bfe8ff", "stroke-width": 2.5, "stroke-opacity": 0.45 }); }
        };
        wall(-1, 250); wall(1, 170);
        // columns of ice
        const column = (x: number, w: number) => { k.path(`M${x - w} -60Q${x - w * 0.2} 260 ${x - w * 0.45} 470Q${x - w * 0.3} 700 ${x - w * 1.2} 900H${x + w * 1.2}Q${x + w * 0.3} 700 ${x + w * 0.4} 450Q${x + w * 0.2} 230 ${x + w} -60Z`, k.lin([[0, "#6aaed8"], [0.35, "#d8f4ff"], [0.6, "#7ec0e4"], [1, "#2e6090"]], 0, 0, 1, 0), { opacity: 0.9 }); k.line(`M${x - w * 0.15} -40Q${x - w * 0.02} 300 ${x - w * 0.18} 520`, "#fff", 4, { opacity: 0.7 }); };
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
    parts: [
        lairFlicker(1210, 470, 330, "#9ae4ff", 0.34, 5),
        lairTwinkle([[1060, 300], [1390, 260], [1240, 690], [1450, 560]], 3.4, 0), lairTwinkle([[330, 230], [300, 520], [640, 170], [880, 130]], 4.1, -2), lairTwinkle([[1520, 380], [1180, 170], [430, 700], [180, 330]], 3.8, -1)
    ]
});

// ---- Thunderhead: inside the storm itself, its wall wheeling around the eye, the city small and far below ----
// (a sign torn loose, swinging from its last wire; an umbrella swept up; a far bolt)
const lairSign = (x: number, y: number, w: number, word: string, color: string, turn: number, t: number, delay: number) => ({ move: "swing", at: [x - 4, y - 80], box: [-w / 2 - 50, -20, w / 2 + 50, 250], t, a: 5, delay, paint(k) {
    const r = k.r;
    k.at(4, 80, () => {
        k.rect(-w / 2, -36, w, 72, "#141a2c", { rx: 9, stroke: color, "stroke-width": 5 }); k.text(0, 17, word, 46, color);
        [...word].forEach((c, i) => { if (r() > 0.35) { const dx = -w / 2 + 26 + (i * (w - 52)) / Math.max(1, word.length - 1); k.line(`M${k.n(dx)} 24v${k.n(r(26, 92))}`, color, 5, { opacity: 0.65 }); k.circle(dx, 24 + r(96, 124), 4.5, color, { opacity: 0.8 }); } });
        k.line(`M${-w / 2 + 18} -36L-4 -80L${w / 2 - 18} -36`, "#5a6a8c", 4);
    }, { r: turn });
} });
const lairBrolly = (x: number, y: number, s: number, turn: number, color: string, t: number, delay: number) => ({ move: "tumble", at: [x, y], box: [-100 * s, -100 * s, 100 * s, 100 * s], t, a: 14, delay, paint: k => k.at(0, 0, () => {
    k.path("M-70 0C-66 -78 66 -78 70 0Q52 -16 35 0Q18 -16 0 0Q-18 -16 -35 0Q-52 -16 -70 0Z", color, { stroke: "#0b0e19", "stroke-width": 4 }); k.line("M-35 0Q-24 -54 0 -58Q24 -54 35 0M0 -58V0", "#0b0e19", 2.5); k.line("M0 0V72q0 18 -19 14", "#c8d4ec", 6); k.line("M0 -58v-11", "#c8d4ec", 5);
}, { s, r: turn }) });
const lairBolt = (x: number, y: number, len: number, a: number, t: number, delay: number) => { const ex = Math.cos(a) * len, ey = Math.sin(a) * len; return { move: "flash", at: [x, y], box: [Math.min(0, ex) - 110, Math.min(0, ey) - 110, Math.max(0, ex) + 110, Math.max(0, ey) + 110], t, delay, paint(k) {
    const r = k.r, d = ["0 0"];
    for (let i = 1; i <= 9; i++) d.push(`${k.n(ex * i / 9 + r(-30, 30))} ${k.n(ey * i / 9 + r(-12, 12))}`);
    const path = "M" + d.join("L");
    k.line(path, "#7a9cff", 24, { opacity: 0.25 }); k.line(path, "#bcd4ff", 9, { opacity: 0.8 }); k.line(path, "#fff", 3.5); k.glow(ex, ey, 80, "#cfe0ff", 0.8);
} }; };
Lairs.register("rain", {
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
    },
    parts: [
        lairSign(130, 150, 220, "OPEN", "#ff7ab0", -9, 4.4, 0), lairSign(1460, 650, 180, "CAFE", "#7ae8ff", 8, 3.8, -2), lairSign(600, 74, 170, "BOOKS", "#ffd86a", 4, 4.1, -1),
        lairBrolly(420, 250, 1, -38, "#e8505a", 3.4, 0), lairBrolly(1510, 150, 0.8, 52, "#ffd23f", 2.8, -1), lairBrolly(780, 700, 0.6, 130, "#4fc0a0", 3.1, -2), lairBrolly(80, 520, 1.15, -74, "#7a8af0", 3.9, -3), lairBrolly(1340, 800, 0.5, -20, "#e87ab8", 2.6, -1),
        lairBolt(255, 300, 330, -1.9, 7, 0), lairBolt(1180, 420, 380, 1.5, 9, -4)
    ]
});

// ---- Sir Squall: his keep on an island of cloud, every banner blown flat ----
// (the windmill's sails, a pennant on a spire, an isle of stone adrift)
const lairSails = k => { for (let i = 0; i < 4; i++) k.group(`rotate(${i * 90 + 24})`, () => { k.line("M0 0L0 -146", "#6a4a38", 8); k.path("M5 -34L46 -40L52 -140L5 -144Z", "#f8f0e0", { stroke: "#6a4a38", "stroke-width": 4, opacity: 0.95 }); k.line("M5 -70L48 -74M5 -108L50 -110", "#6a4a38", 3); }); k.circle(0, 0, 18, "#ffd23f", { stroke: "#6a4a38", "stroke-width": 5 }); };
const lairPennant = (x: number, y: number, t: number, delay: number) => ({ move: "flutter", at: [x, y], box: [-148, -22, 6, 42], t, delay, paint: k => k.path("M0 0Q-50 -12 -132 8L-100 16L-138 32Q-56 16 0 32Z", "#e8505a", { stroke: "#3a2c5c", "stroke-width": 3 }) });
const lairIsle = (k, x: number, y: number, s: number, tree?: boolean) => k.at(x, y, () => { k.path("M-80 0H84L50 36L28 34L12 90L-6 52L-24 66L-46 24Z", k.lin([[0, "#8a6a8c"], [1, "#4a3668"]])); k.path("M-86 2Q-40 -20 0 -14Q50 -22 90 2Q40 16 -86 2Z", "#78b060"); if (tree) { k.line("M30 -14V-50", "#6a4a38", 7); k.circle(30, -60, 26, "#4f9058"); k.circle(12, -50, 17, "#68aa68"); } }, { s });
const lairAdrift = (x: number, y: number, s: number, t: number, delay: number) => ({ move: "bob", at: [x, y], box: [-96 * s, -96 * s, 100 * s, 98 * s], t, a: 14 * s, delay, paint: (k) => lairIsle(k, 0, 0, s, true) });
Lairs.register("sky", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#15347a"], [0.4, "#3f7ac4"], [0.68, "#e8a0a0"], [0.82, "#ffd090"], [1, "#fff0d0"]]);
        k.stars(50, 200, "#fff", 1.4);
        k.glow(420, 640, 520, "#ffe7a8", 0.85); k.circle(420, 650, 108, "#fff6d8");
        const cloud = (x: number, y: number, s: number, top: string, under: string) => { const puffs = [[-120, 20, 62], [-60, -18, 76], [22, -34, 90], [100, -6, 70], [150, 28, 48], [0, 26, 80], [-90, 40, 54]]; k.at(x, y, () => { puffs.forEach(([a, b, c]) => k.circle(a, b + 12, c, under)); puffs.forEach(([a, b, c]) => k.circle(a - 5, b - 4, c * 0.88, top)); k.rect(-150, 28, 300, 40, under, { rx: 20 }); }, { s }); };
        cloud(180, 330, 0.55, "#ffd8cc", "#c87aa0"); cloud(760, 200, 0.45, "#ffe2d8", "#a874b0"); cloud(690, 600, 0.7, "#fff0dc", "#dc96a0"); cloud(60, 130, 0.65, "#cfd8ff", "#7a78c0");
        // the keep
        const stone = k.lin([[0, "#f4eee8"], [0.5, "#c8bcd4"], [1, "#6a5a90"]], 0, 0, 1, 0), roof = k.lin([[0, "#5a86d8"], [1, "#26367a"]], 0, 0, 1, 0), line = "#3a2c5c";
        const tower = (x: number, base: number, top: number, w: number, spire: number) => { k.rect(x - w / 2, top, w, base - top, stone, { stroke: line, "stroke-width": 4 }); k.rect(x - w / 2 - 9, top - 14, w + 18, 20, stone, { stroke: line, "stroke-width": 4 }); for (let i = -1; i <= 1; i++) k.rect(x + i * (w / 2.4) - 8, top - 30, 16, 18, stone, { stroke: line, "stroke-width": 3 }); k.path(`M${x - w / 2 - 4} ${top - 30}Q${x - w * 0.18} ${top - spire * 0.45} ${x} ${top - spire}Q${x + w * 0.18} ${top - spire * 0.45} ${x + w / 2 + 4} ${top - 30}Z`, roof, { stroke: line, "stroke-width": 4 }); for (let y = top + 38; y < base - 50; y += 76) k.path(`M${x - 10} ${y + 30}V${y + 6}a10 10 0 0 1 20 0V${y + 30}Z`, "#ffd878", { stroke: line, "stroke-width": 3 }); k.line(`M${x} ${top - spire}v-46`, line, 5); };
        tower(1050, 700, 440, 86, 150); tower(1470, 700, 400, 92, 168);
        k.rect(1070, 520, 380, 180, stone, { stroke: line, "stroke-width": 4 }); for (let x = 1090; x < 1430; x += 44) k.rect(x, 498, 26, 24, stone, { stroke: line, "stroke-width": 3 });
        tower(1265, 540, 320, 128, 214);
        k.path("M1205 700V610a60 60 0 0 1 120 0V700Z", "#3a2450", { stroke: line, "stroke-width": 5 }); k.line("M1235 700V562M1265 700V550M1295 700V562M1205 620H1325M1205 660H1325", "#b8946a", 5);
        for (let y = 540; y < 695; y += 30) for (let x = 1085 + ((y / 30) % 2) * 22; x < 1440; x += 46) if (x < 1190 || x > 1340) k.line(`M${x} ${y}h24`, line, 3, { opacity: 0.35 });
        // a great windmill wheel on the gatehouse
        // the isle of the windmill, out in the open on the left (its sails turn)
        lairIsle(k, 205, 556, 1.2);
        k.path("M170 546L184 428H226L240 546Z", k.lin([[0, "#f4eee8"], [1, "#8a78a8"]], 0, 0, 1, 0), { stroke: "#3a2c5c", "stroke-width": 4 });
        k.path("M178 432Q205 392 232 432Z", "#e8505a", { stroke: "#3a2c5c", "stroke-width": 4 });
        k.path("M196 546V522a9 9 0 0 1 18 0V546Z", "#3a2450");
        // the island of cloud it all stands on, and the sea of cloud below
        cloud(1060, 726, 1.15, "#fff", "#c4acd8"); cloud(1330, 742, 1.4, "#fff", "#c4acd8"); cloud(1560, 716, 1.05, "#fff", "#c4acd8"); cloud(890, 752, 0.75, "#fff", "#c4acd8");
        for (let x = -60; x < 1700; x += 150) cloud(x + r(-30, 30), 858 + r(-16, 22), r(0.75, 1.05), "#fff4ec", "#d8a4bc");
        // jousting lances and shields by the edge
        [[70, -14, "#e8505a"], [120, 5, "#4f86d9"], [168, 17, "#ffd23f"]].forEach(([x, t, c]) => k.at(x, 900, () => { k.line("M0 0V-258", "#8a6040", 11); k.path("M-11 -250L0 -312L11 -250Z", "#e8eef8", { stroke: line, "stroke-width": 3 }); k.path("M0 -246l50 12l-30 8l28 13l-48 4Z", c); }, { r: t }));
        k.at(128, 806, () => { k.path("M-52 -52H52V4Q44 52 0 70Q-44 52 -52 4Z", "#4f86d9", { stroke: "#ffe9a0", "stroke-width": 8 }); k.line("M-30 -12q34 -28 48 0t-18 18M-34 22q40 -16 62 6", "#fff", 8); });
    },
    parts: [
        { move: "spin", at: [205, 430], box: [-134, -134, 134, 134], t: 11, paint: k => k.at(0, 0, () => lairSails(k), { s: 0.82 }) },
        lairPennant(1050, 244, 1.5, 0), lairPennant(1470, 186, 1.7, -0.6), lairPennant(1265, 60, 1.4, -1),
        lairAdrift(590, 300, 0.6, 5, -2), lairAdrift(80, 680, 0.75, 7, -4)
    ]
});
