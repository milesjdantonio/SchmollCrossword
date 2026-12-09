// The last lairs: the heart of Magma Wyrm's volcano, the edge of the Void, the Cursed Angel's broken prison, and the
// four secret ones: the Giant Squirrel's hoard, Poseidon's drowned throne, the Sandworm's swallowing sands and the
// Lava Beast's heart of the mountain.

import { Lairs, lairFlicker } from "./lairs";
import { lairWeed, lairBubbles } from "./lairs-b";


// ---- Magma Wyrm: the floor of the crater, looking up at the only patch of sky ----
// (smoke rolling up, and a bubble swelling in the lake of fire)
const lairSmoke = (x: number, y: number, rise: number, t: number, delay: number) => ({ move: "rise", at: [x, y], box: [-150, -130, 150, 130], t, a: rise, delay, soft: true, paint: k => k.each(7, () => k.blob(k.r(-75, 75), k.r(-60, 60), k.r(34, 66), 0.3, k.pick(["#8a5a60", "#6a3a44", "#a87060"]), { opacity: 0.3 })) });
const lairPop = (x: number, y: number, s: number, t: number, delay: number) => ({ move: "pop", at: [x, y], box: [-s - 6, -s - 6, s + 6, 10], t, delay, paint(k) { k.path(`M${-s} 0A${s} ${s} 0 0 1 ${s} 0Z`, "#ffb02e", { stroke: "#ffe27a", "stroke-width": 3 }); k.circle(-s * 0.35, -s * 0.55, s * 0.18, "#fff2a8"); } });
const lairFlow = (x: number, y0: number, y1: number, w: number, t: number) => ({ move: "pour", at: [x, y0], box: [-w, -4, w, y1 - y0], t, a: 60, soft: true, paint: k => k.line(`M0 -60C${-w * 0.3} ${(y1 - y0) * 0.3} ${w * 0.3} ${(y1 - y0) * 0.65} 0 ${y1 - y0}`, "#fff2a8", w * 0.4, { "stroke-dasharray": "22 38", opacity: 0.85 }) });
Lairs.register("volcano", {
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
        const stack = (x0: number, count: number, w: number, tops, tone: string) => { for (let i = 0; i < count; i++) { const x = x0 + i * w, y = tops(i) + r(-30, 30); k.rect(x, y, w - 3, 960 - y, k.lin([[0, tone], [1, "#140406"]])); k.poly([[x, y], [x + w * 0.24, y - 18], [x + w * 0.76, y - 18], [x + w - 3, y], [x + w * 0.76, y + 10], [x + w * 0.24, y + 10]], "#5a2420", { stroke: "#ff8a3a", "stroke-width": 2, "stroke-opacity": 0.6 }); k.rect(x + w * 0.24, y + 10, 4, 900 - y, "#ff8a3a", { opacity: 0.16 }); } };
        stack(-60, 6, 62, (i: number) => 300 + i * 78, "#34121a"); stack(1300, 6, 64, (i: number) => 690 - i * 82, "#34121a");
        // lava falling from the walls
        const fall = (x: number, y: number, w: number) => { k.path(`M${x - w / 2} ${y}C${x - w} ${y + 150} ${x + w * 0.2} ${y + 300} ${x - w * 0.8} 780H${x + w * 0.9}C${x + w * 0.5} ${y + 300} ${x + w} ${y + 140} ${x + w / 2} ${y}Z`, k.lin([[0, "#ffb02e"], [0.5, "#ff6a1a"], [1, "#ffd23f"]])); k.line(`M${x - 4} ${y + 12}C${x - w * 0.4} ${y + 180} ${x + w * 0.2} ${y + 320} ${x - 8} 760`, "#fff0a0", w * 0.22); k.oval(x, 780, w * 1.8, 20, "#ffe27a"); };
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
    parts: [
        lairFlow(318, 350, 760, 26, 1.5), lairFlow(1100, 450, 765, 20, 1.3),
        lairSmoke(170, 330, 210, 12, 0), lairSmoke(1460, 380, 240, 14, -6), lairSmoke(520, 190, 140, 11, -3),
        lairPop(250, 812, 24, 2.6, 0), lairPop(640, 846, 18, 3.4, -1.2), lairPop(820, 862, 28, 3, -2), lairPop(1560, 836, 22, 2.8, -0.7),
        lairFlicker(800, 830, 500, "#ff8a1f", 0.45, 4.2)
    ]
});

// ---- The Void: the brink, where everything the Everbook held is going in ----
// (a shard of rock adrift, and the letters wheeling into the hole)
const lairRock = (x: number, y: number, s: number, turn: number, t: number, delay: number) => ({ move: "bob", at: [x, y], box: [-80 * s, -60 * s, 84 * s, 74 * s], t, a: 13, delay, paint: k => k.at(0, 0, () => k.poly([[-60, -6], [-20, -26], [48, -16], [66, 4], [18, 44], [-10, 26], [-32, 34]], k.lin([[0, "#4a3080"], [1, "#140a30"]]), { stroke: "#b48cff", "stroke-width": 3, "stroke-opacity": 0.7 }), { s, r: turn }) });
const lairWheel = k => { for (let i = 0; i < 30; i++) { const a = i * 0.83, d = 215 + (i / 30) * 260 + k.r(-18, 18), x = Math.cos(a) * d, y = Math.sin(a) * d; k.text(x, y, k.pick("EVERBOOKWORDS".split("")), k.r(18, 36), "#e8dcff", { transform: `rotate(${k.n((a * 180) / Math.PI + 90)} ${k.n(x)} ${k.n(y)})`, opacity: k.n(k.r(0.45, 0.85)) }); } };
Lairs.register("space", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#05031a"], [0.5, "#140a38"], [1, "#030210"]]);
        ([[260, 200, 460, "#5a2ac8"], [700, 700, 420, "#c82a8a"], [1450, 760, 380, "#2a6ac8"], [900, 60, 330, "#2ac8c0"]] as any[]).forEach(([x, y, s, c]) => k.each(7, () => k.glow(x + r(-220, 220), y + r(-120, 120), r(s * 0.35, s * 0.75), c, r(0.14, 0.3))));
        k.stars(380, 960, "#fff", 1.8);
        // the hole, and its disk of fire seen aslant
        k.glow(1170, 330, 580, "#b46aff", 0.6);
        const disk = (a0: number, a1: number, R: number, w: number, c: string, o: number) => { const p = (a: number) => [1170 + Math.cos(a) * R, 330 + Math.sin(a) * R * 0.28 - Math.cos(a) * R * 0.1]; const [x0, y0] = p(a0), [x1, y1] = p(a1); k.path(`M${k.n(x0)} ${k.n(y0)}A${R} ${k.n(R * 0.28)} -5.7 0 1 ${k.n(x1)} ${k.n(y1)}`, "none", { stroke: c, "stroke-width": w, opacity: o, "stroke-linecap": "round" }); };
        const rings = [[520, 14, "#5a2ac8", 0.55], [450, 26, "#8a3ae8", 0.7], [385, 30, "#e84ad8", 0.8], [325, 34, "#ff8a8a", 0.9], [272, 30, "#ffd08a", 0.95], [232, 20, "#fff4d8", 1]];
        rings.forEach(([R, w, c, o]: any) => { disk(3.1416, 4.71, R, w, c, o * 0.85); disk(4.71, 6.2831, R, w, c, o * 0.85); });
        // the light bent right round it
        [[196, 40, "#8a3ae8", 0.55], [178, 22, "#ff9ac8", 0.85], [162, 9, "#fff2d8", 1]].forEach(([R, w, c, o]) => k.circle(1170, 330, R, "none", { stroke: c, "stroke-width": w, opacity: o }));
        k.circle(1170, 330, 154, "#000004");
        rings.forEach(([R, w, c, o]: any) => { disk(0, 1.571, R, w, c, o); disk(1.571, 3.1415, R, w, c, o); });
        [[560, 0.5], [610, 0.3]].forEach(([R, o]) => disk(0.1, 3.0, R, 4, "#b48cff", o));
        // pages being drawn in, longer and thinner the nearer they come
        const page = (x: number, y: number, s: number) => { const a = Math.atan2(330 - y, 1170 - x), d = Math.hypot(1170 - x, 330 - y), pull = Math.max(0, 1 - d / 900); k.at(x, y, () => k.group(`scale(${k.n(1 + pull * 2.4)} ${k.n(1 - pull * 0.68)})`, () => { k.path("M-32 -40L30 -44L34 38L-28 44Z", "#efe8ff", { opacity: 0.92 }); for (let i = -22; i < 30; i += 14) k.line(`M-20 ${i}H${k.n(r(6, 22))}`, "#5a4a8a", 4); }), { r: (a * 180) / Math.PI, s }); k.line(`M${k.n(x - Math.cos(a) * 120 * s)} ${k.n(y - Math.sin(a) * 120 * s)}L${k.n(x - Math.cos(a) * 46 * s)} ${k.n(y - Math.sin(a) * 46 * s)}`, "#c8a8ff", 3, { opacity: 0.5 }); };
        [[130, 130, 1.2], [330, 400, 0.9], [560, 130, 0.8], [690, 330, 0.65], [840, 560, 0.7], [1030, 700, 0.6], [1450, 650, 0.8], [1520, 90, 0.7], [450, 640, 1], [920, 160, 0.45]].forEach(([x, y, s]) => page(x, y, s));
        // a planet broken open
        k.at(190, 640, () => { k.path("M-30 -150A154 154 0 0 0 -60 142L-18 76L-66 28L6 -20L-42 -74Z", k.rad([[0, "#8a6ac0"], [1, "#2a1850"]], 0.3, 0.3, 0.8)); k.path("M44 -144A154 154 0 0 1 26 150L52 84L2 36L74 -18L22 -76Z", k.rad([[0, "#6a4aa0"], [1, "#1c0e3c"]], 0.5, 0.3, 0.8), { transform: "translate(46 8) rotate(9)" }); k.line("M-30 -150L-42 -74L6 -20L-66 28L-18 76L-60 142", "#ff8a4a", 7); k.glow(10, 0, 110, "#ff7a3a", 0.7); k.each(18, () => k.blob(r(-30, 80), r(-170, 170), r(5, 20), 0.4, "#6a4aa0")); [[-80, -60, 24], [-96, 50, 16], [150, -92, 18]].forEach(([x, y, s]) => k.circle(x, y, s, "#1c0e3c", { opacity: 0.8 })); });
        // the last ledge of rock you stand on, and shards of others
        k.path("M-120 960V838Q80 790 270 832L420 806L560 858L760 824L900 880L1050 960Z", k.lin([[0, "#3a2468"], [1, "#0c0620"]]), { stroke: "#b48cff", "stroke-width": 4, "stroke-opacity": 0.8 });
    },
    parts: [
        { move: "spin", at: [1170, 330], box: [-505, -505, 505, 505], t: 70, soft: true, paint: lairWheel },
        lairFlicker(1170, 330, 300, "#ff9ad8", 0.32, 5),
        lairRock(640, 770, 1, -12, 6, 0), lairRock(880, 800, 0.7, 16, 5, -2), lairRock(1380, 850, 1.3, -6, 7, -4), lairRock(1130, 880, 0.9, 18, 5.6, -1), lairRock(1540, 620, 0.6, -20, 6.4, -3)
    ]
});

// ---- The Cursed Angel: the broken prison at the edge of the sky ----
// (an island of the old cloisters, a broken chain with its lock, a falling feather)
const lairRuin = (k, x: number, y: number, s: number, turn: number) => k.at(x, y, () => { k.path("M-120 0H124L88 36L62 30L34 110L8 66L-18 92L-40 34L-90 40Z", k.lin([[0, "#7a68a0"], [1, "#241440"]])); k.rect(-130, -14, 262, 18, "#d8cce8"); [[-96, 120], [-50, 78], [34, 134], [86, 56]].forEach(([cx, h]) => { k.rect(cx - 12, -14 - h, 24, h, k.lin([[0, "#f0e8f8"], [1, "#6a5890"]], 0, 0, 1, 0)); k.rect(cx - 18, -24 - h, 36, 12, "#e8dcf4"); k.poly([[cx - 18, -24 - h], [cx - 4, -42 - h], [cx + 4, -28 - h], [cx + 18, -36 - h], [cx + 18, -24 - h]], "#c8b8e0"); }); k.path("M-96 -134Q-70 -184 -30 -164", "none", { stroke: "#d8cce8", "stroke-width": 14 }); }, { s, r: turn });
const lairIsleRuin = (x: number, y: number, s: number, turn: number, t: number, delay: number) => ({ move: "bob", at: [x, y], box: [-150 * s, -205 * s, 150 * s, 125 * s], t, a: 12, delay, soft: true, paint: (k) => lairRuin(k, 0, 0, s, turn) });
const lairLock = (x: number, l: number, t: number, delay: number) => ({ move: "swing", at: [x, -80], box: [-45, 0, 45, l + 120], t, a: 3.5, delay, soft: true, paint(k) { k.chain(0, 0, 0, l + 80, "#b8a8d8", 18); k.at(0, l + 108, () => k.path("M-13 -20L13 -20L19 8L0 26L-19 8Z", "#d8a838", { stroke: "#2a1608", "stroke-width": 4 })); } });
const lairFeather = (x: number, y: number, dark: boolean, fall: number, t: number, delay: number) => ({ move: "fall", at: [x, y], box: [-34, -40, 34, 44], t, a: fall, delay, paint: k => { k.path("M0 -30Q17 -6 7 28Q-14 6 0 -30Z", dark ? "#1c1034" : "#fffaf0", { stroke: dark ? "#8a5ae0" : "#d8c08a", "stroke-width": 1.5 }); k.line("M0 -24L8 40", dark ? "#8a5ae0" : "#c8a86a", 2); } });
Lairs.register("rift", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#080320"], [0.4, "#2a1258"], [0.72, "#6a3a8a"], [1, "#d89ab8"]]);
        k.stars(200, 560, "#ffeec8");
        // the tear where heaven's light pours through
        k.glow(1150, 250, 620, "#ffd97a", 0.55);
        k.path("M1110 -120L1166 40L1126 92L1196 180L1150 236L1214 330L1176 372L1230 520L1128 390L1150 330L1076 246L1126 196L1050 96L1100 44L1040 -120Z", k.lin([[0, "#fff"], [0.5, "#fff2c0"], [1, "#ffbf4a"]]), { stroke: "#ffd97a", "stroke-width": 9 });
        for (let i = 0; i < 14; i++) k.shaft(1140, 190, -105 + i * 16 + r(-5, 5), 950, 8, r(60, 150), "#ffe6a0", r(0.08, 0.17));
        // islands of the old cloisters, adrift
        const ruin = (x: number, y: number, s: number, turn: number) => lairRuin(k, x, y, s, turn);
        ruin(190, 560, 1.25, -7); ruin(1500, 620, 0.9, 11);
        // the great rose window, cracked out of its wall
        k.at(260, 230, () => { k.circle(0, 0, 150, "#1c0e38", { stroke: "#cfc0e4", "stroke-width": 20 }); for (let i = 0; i < 12; i++) k.at(0, 0, () => { if (i !== 2 && i !== 3) k.path("M0 -24C-34 -60 -32 -112 0 -134C32 -112 34 -60 0 -24Z", ["#e8607a", "#ffc24a", "#5ab0e8", "#9a6ae8"][i % 4], { stroke: "#cfc0e4", "stroke-width": 6, opacity: 0.86 }); }, { r: i * 30 }); k.circle(0, 0, 30, "#ffe9a0", { stroke: "#cfc0e4", "stroke-width": 8 }); k.crack(40, -40, -0.8, 160, "#08031c", 8, 2); }, { r: -8 });
        k.poly([[420, 118], [452, 96], [470, 132]], "#5ab0e8", { opacity: 0.85 }); k.poly([[452, 190], [488, 176], [482, 214]], "#ffc24a", { opacity: 0.85 });
        // the cage that held it, burst open
        k.at(1150, 760, () => {
            const gold = k.lin([[0, "#fff0b0"], [0.5, "#d8a838"], [1, "#7a5014"]], 0, 0, 1, 0);
            const bar = (d: string) => { k.line(d, "#2a1608", 25); k.line(d, "#d8a838", 17); k.line(d, "#fff0b0", 4, { opacity: 0.8 }); };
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
    parts: [
        lairIsleRuin(620, 250, 0.55, 9, 6, 0), lairIsleRuin(80, 200, 0.5, -14, 5.4, -2), lairIsleRuin(780, 690, 0.65, 4, 7, -4),
        lairLock(430, 300, 5.4, 0), lairLock(560, 120, 4.2, -2), lairLock(1000, 150, 4.6, -1), lairLock(1530, 380, 6, -3), lairLock(60, 430, 6.4, -4),
        lairFeather(300, 380, true, 260, 10, 0), lairFeather(900, 90, false, 300, 12, -5), lairFeather(1460, 200, true, 280, 11, -8),
        lairFlicker(1140, 190, 270, "#fff6d0", 0.5, 4.4)
    ]
});

// ---- The Giant Squirrel: the vault under the roots, where a hundred winters of hoarding are heaped ----
// (an acorn, with or without a hoarded letter on it)
const lairAcorn = (k, x: number, y: number, s: number, turn: number, letter?) => k.at(x, y, () => {
    k.path("M-26 -8C-30 22 -12 40 0 47C12 40 30 22 26 -8Z", k.lin([[0, "#f0b45a"], [0.55, "#c8742a"], [1, "#6a3410"]], 0, 0, 1, 0), { stroke: "#2a1406", "stroke-width": 3 });
    k.path("M-31 -6C-34 -32 34 -32 31 -6Q0 4 -31 -6Z", "#6a4220", { stroke: "#2a1406", "stroke-width": 3 });
    k.line("M-24 -14l8 -8M-12 -9l12 -15M4 -8l13 -15M18 -9l8 -9M-18 -20l20 15M2 -24l22 16", "#b8884a", 2);
    k.line("M0 -25q1 -10 10 -13", "#6a4220", 6); k.oval(-11, 9, 4, 12, "#ffe0a8", { opacity: 0.6 });
    if (letter) k.text(2, 28, letter, 27, "#3a1a06");
}, { s, r: turn });
// (a root end dangling from the oak, a nut strung on it, and a leaf coming down)
const lairRoot = (x: number, l: number, t: number, delay: number) => ({ move: "swing", at: [x, -60], box: [-95, 0, 95, l + 130], t, a: 3, delay, paint(k) {
    const r = k.r, p = [[0, 0], [r(-50, 50), (l + 60) * 0.4], [r(-50, 50), (l + 60) * 0.7], [r(-30, 30), l + 60]];
    k.limb(p, 11, 3, "#8a5c30"); const e = k.along(p, 1); lairAcorn(k, e.x, e.y + 26, 0.7, r(-20, 20));
} });
const lairLeaf = (x: number, y: number, c: string, fall: number, t: number, delay: number) => ({ move: "fall", at: [x, y], box: [-22, -24, 22, 24], t, a: fall, delay, paint: k => k.path("M0 -17C13 -12 14 6 0 19C-14 6 -13 -12 0 -17Z", c) });
Lairs.register("hollow", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#150a04"], [0.4, "#3a1e0a"], [0.75, "#6a3c12"], [1, "#2a1606"]]);
        k.glow(1180, 560, 620, "#ffb24a", 0.5);
        // the far side of the cavern: galleries dug into the earth, each stuffed full
        [[170, 360, 105], [400, 250, 74], [620, 420, 92], [790, 190, 60], [180, 590, 70]].forEach(([x, y, s]) => { k.blob(x, y, s * 1.14, 0.12, "#7a4a1c", {}, s * 0.86); k.blob(x, y + 3, s, 0.12, "#140803", {}, s * 0.74); k.glow(x, y + 14, s, "#ffb24a", 0.4, s * 0.6); for (let i = 0; i < 9; i++) lairAcorn(k, x + r(-s * 0.6, s * 0.6), y + s * 0.34 + r(-18, 12), s / 170, r(-60, 60)); });
        // the mountain of the hoard
        k.path("M720 900Q900 640 1050 470Q1160 340 1230 350Q1340 380 1450 580Q1560 760 1720 800V900Z", k.lin([[0, "#7a4416"], [1, "#2a1404"]]));
        const heap = (cx: number, top: number, w: number, base: number, count: number, s: number) => { const list = []; for (let i = 0; i < count; i++) { const x = cx + r(-w, w), edge = top + Math.pow(Math.abs(x - cx) / w, 1.5) * (base - top); list.push([x, r(edge, base)]); } list.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => lairAcorn(k, x, y, s * r(0.75, 1.2), r(-75, 75), r() < 0.13 ? k.pick("WORDSNUT".split("")) : "")); };
        heap(1215, 370, 400, 840, 250, 0.95); heap(180, 700, 250, 880, 60, 1);
        // the greatest acorn of all, on the summit, the page rolled up inside it
        k.glow(1215, 280, 240, "#ffe08a", 0.65);
        lairAcorn(k, 1215, 262, 3.1, 4);
        k.at(1222, 290, () => { k.line("M-30 -46L-8 -16L-26 4L4 30L-6 58", "#fff4c0", 9); k.rect(-8, -14, 46, 34, "#f4ecd2", { stroke: "#6a4a20", "stroke-width": 3, transform: "rotate(12)" }); k.line("M2 -2h24M0 8h18", "#7a5a34", 3, { transform: "rotate(12)" }); });
        // the roots: the whole oak's weight overhead
        const root = (p: number[][], w0: number, w1: number) => { k.limb(p, w0, w1, "#2a1408"); k.limb(p.map(([x, y]) => [x - w0 * 0.16, y - w0 * 0.08]), w0 * 0.26, 2, "#8a5426", { opacity: 0.85 }); };
        k.ridge(34, 40, 14, "#1c0c04", { up: true, smooth: true });
        root([[-80, 960], [40, 560], [-60, 280], [210, -60]], 190, 60); root([[1690, 960], [1500, 640], [1700, 320], [1440, -60]], 180, 56);
        root([[130, -60], [250, 220], [520, 40], [690, 250]], 74, 8); root([[1480, -40], [1330, 150], [1000, -10], [880, 190]], 66, 8); root([[560, -60], [620, 90], [500, 140], [545, 300]], 44, 5); root([[-40, 420], [180, 380], [190, 560], [400, 590]], 48, 5); root([[1660, 130], [1520, 200], [1580, 380], [1440, 430]], 40, 5); root([[960, -60], [930, 80], [1040, 100], [1000, 240]], 30, 4);
        k.each(46, () => { const x = r(0, 1600), y = r(-10, 80), l = r(30, 130); k.line(`M${k.n(x)} ${k.n(y)}q${k.n(r(-22, 22))} ${k.n(l * 0.6)} ${k.n(r(-16, 16))} ${k.n(l)}`, "#8a5c30", r(1.5, 3.5), { opacity: 0.75 }); });
        // the ground, and the sorting floor: baskets, a barrel, a ladder up the heap
        k.ridge(850, 18, 12, k.lin([[0, "#5a3410"], [1, "#180a02"]]), { smooth: true });
        const basket = (x: number, y: number, s: number) => k.at(x, y, () => { heap(0, -62, 62, -24, 22, 0.5); k.path("M-82 -28H82L62 50H-62Z", "#a8762e", { stroke: "#3a2008", "stroke-width": 5 }); for (let i = -60; i < 70; i += 20) k.line(`M${i} -26L${i * 0.8} 48`, "#5a3a10", 4); for (let j = -12; j < 44; j += 18) k.line(`M${-76 + j * 0.28} ${j}H${76 - j * 0.28}`, "#d8a048", 7); }, { s });
        basket(470, 840, 1); basket(640, 866, 0.72); basket(330, 868, 0.6);
        k.at(850, 822, () => { k.path("M-52 -66Q-72 0 -52 66H52Q72 0 52 -66Z", "#7a4a1c", { stroke: "#2a1406", "stroke-width": 5 }); [-40, 36].forEach(y => k.line(`M-60 ${y}Q0 ${y + 12} 60 ${y}`, "#c8a868", 8)); k.text(0, 14, "NUTS", 32, "#f0d49a"); k.oval(0, -66, 52, 13, "#2a1406"); for (let i = 0; i < 7; i++) lairAcorn(k, r(-34, 34), r(-86, -66), 0.55, r(-50, 50)); });
        k.line("M940 862L1090 510M1010 874L1150 526", "#d8a860", 11); for (let i = 1; i < 9; i++) k.line(`M${940 + i * 16.7} ${862 - i * 39}l68 13`, "#b8864a", 8);
        // toadstools
        [[110, 790, 1.2], [185, 836, 0.7], [1520, 806, 1], [1450, 860, 0.7], [720, 868, 0.55], [330, 250, 0.4], [560, 540, 0.45]].forEach(([x, y, s]) => k.at(x, y, () => { k.path("M-13 46Q-18 6 -10 -8H10Q18 6 13 46Z", "#f0e0c0"); k.path("M-56 0C-50 -62 50 -62 56 0Q0 18 -56 0Z", k.lin([[0, "#7dffd4"], [1, "#2a8a7a"]]), { stroke: "#0c3a30", "stroke-width": 4 }); [[-26, -22, 8], [8, -34, 10], [30, -14, 6]].forEach(([a, b, c]) => k.circle(a, b, c, "#eafff6")); }, { s }));
    },
    parts: [
        lairRoot(300, 330, 7, 0), lairRoot(480, 190, 5.6, -2), lairRoot(760, 120, 4.8, -1), lairRoot(1100, 90, 4.4, -3), lairRoot(1360, 240, 6.2, -4), lairRoot(70, 520, 8, -5),
        lairLeaf(620, 160, "#e8852b", 330, 9, 0), lairLeaf(940, 320, "#f2c13b", 300, 11, -4), lairLeaf(180, 220, "#c2652b", 320, 10, -7),
        lairFlicker(1215, 280, 220, "#ffe08a", 0.5, 4), lairFlicker(110, 770, 140, "#6affd0", 0.5, 3.2), lairFlicker(1520, 790, 140, "#6affd0", 0.5, 3.7)
    ]
});

// ---- Poseidon: the throne hall of the drowned city, the whole sea standing over its dome ----
// (a shoal passing the dome)
const lairShoal = (x: number, y: number, c: string, way: number, across: number, t: number, delay: number) => ({ move: "cross", at: [x, y], box: [-190, -100, 190, 100], t, a: across * way, delay, paint: k => k.each(11, () => k.at(k.r(-130, 130), k.r(-70, 70), () => { k.path("M-28 0Q0 -19 28 0Q0 19 -28 0ZM-24 0L-46 -14L-40 0L-46 14Z", c); k.circle(14, -3, 3.5, "#04202c"); }, { s: k.r(0.45, 0.85) * way })) });
Lairs.register("atlantis", {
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
        const column = (x: number, w: number, top: number, base: number, broken?: boolean) => { k.rect(x - w / 2, top, w, base - top, marble); for (let i = -2; i <= 2; i++) k.line(`M${x + i * w * 0.19} ${top + 12}V${base - 12}`, "#5a9aa4", 3, { opacity: 0.6 }); k.rect(x - w * 0.75, base - 4, w * 1.5, 22, marble); if (broken) k.poly([[x - w / 2, top + 2], [x - w * 0.2, top - 34], [x, top - 6], [x + w * 0.26, top - 44], [x + w / 2, top + 2]], marble); else { k.rect(x - w * 0.8, top - 26, w * 1.6, 28, gold, { rx: 5 }); [-1, 1].forEach(d => { k.circle(x + d * w * 0.62, top + 4, w * 0.2, "none", { stroke: "#e0b040", "stroke-width": 6 }); }); } k.line(`M${x - w / 2} ${k.n((top + base) / 2 + r(-90, 90))}l${k.n(w * 0.6)} ${k.n(r(14, 40))}`, "#2e6a7a", 3, { opacity: 0.8 }); };
        column(420, 40, 330, 700); column(540, 32, 430, 700, true); column(750, 34, 380, 700, true);
        column(66, 96, 170, 822); column(250, 70, 250, 800); column(1560, 100, 140, 822); column(1400, 60, 300, 790);
        // the pediment over the throne, and the dais in steps
        k.poly([[880, 262], [1180, 120], [1480, 262]], marble, { stroke: "#e0b040", "stroke-width": 9 }); k.rect(872, 262, 616, 34, gold); k.circle(1180, 210, 34, "#7af0e0", { stroke: "#e0b040", "stroke-width": 8 });
        column(920, 54, 322, 700); column(1440, 54, 322, 700);
        for (let i = 0; i < 5; i++) k.rect(940 - i * 52, 676 + i * 38, 480 + i * 104, 40, k.lin([[0, "#e8fff8"], [1, "#4a8a9a"]]), { stroke: "#2e6a7a", "stroke-width": 3 });
        // the throne: a great shell and a seat of coral
        k.at(1180, 560, () => { for (let i = -7; i <= 7; i++) k.at(0, 80, () => k.path("M-28 0Q-34 -180 0 -260Q34 -180 28 0Z", k.lin([[0, i % 2 ? "#ffd8c8" : "#ffb8b0"], [1, "#b86a7a"]]), { stroke: "#8a4a5a", "stroke-width": 4 }), { r: i * 11.5 }); k.rect(-92, -20, 184, 140, gold, { rx: 14, stroke: "#6a4210", "stroke-width": 6 }); k.rect(-62, 6, 124, 96, "#12687a", { rx: 8 }); [-118, 118].forEach(x => { k.rect(x - 24, 30, 48, 96, gold, { rx: 10, stroke: "#6a4210", "stroke-width": 5 }); k.circle(x, 22, 22, "#e8fff8", { stroke: "#6a4210", "stroke-width": 4 }); }); });
        // two tridents of gold standing guard
        const trident = (x: number, turn: number) => k.at(x, 830, () => { k.line("M0 0V-430", "#6a4210", 22); k.line("M0 0V-430", "#e0b040", 13); k.line("M-62 -520Q-70 -430 0 -420Q70 -430 62 -520M0 -420V-540", "#6a4210", 24); k.line("M-62 -520Q-70 -430 0 -420Q70 -430 62 -520M0 -420V-540", "#ffd86a", 14); [[-62, -520], [62, -520], [0, -540]].forEach(([a, b]) => k.poly([[a - 17, b + 6], [a, b - 40], [a + 17, b + 6]], "#fff0b0", { stroke: "#6a4210", "stroke-width": 4 })); k.circle(0, -418, 17, "#7af0e0", { stroke: "#6a4210", "stroke-width": 5 }); }, { r: turn });
        trident(848, -7); trident(1512, 7);
        // the floor: mosaic of waves, the drowned page among the pearls
        k.rect(-120, 866, 1840, 150, "#0a3a58");
        for (let x = -100; x < 1700; x += 90) { k.path(`M${x} 884q22 -26 45 0t45 0`, "none", { stroke: "#e0b040", "stroke-width": 5 }); k.circle(x + 22, 902, 5, "#7af0e0"); }
        k.ridge(846, 12, 14, "#12607a", { smooth: true, o: { opacity: 0.75 } });
        [[360, 842], [610, 872], [760, 848]].forEach(([x, y]) => { k.path(`M${x - 46} ${y}Q${x} ${y + 34} ${x + 46} ${y}Q${x} ${y + 10} ${x - 46} ${y}Z`, "#ffb8b0"); for (let i = -3; i <= 3; i++) k.path(`M${x} ${y + 4}L${x + i * 15 - 8} ${y - 36 + Math.abs(i) * 5}L${x + i * 15 + 8} ${y - 36 + Math.abs(i) * 5}Z`, "#ffd8c8"); k.circle(x, y - 3, 13, k.rad([[0, "#fff"], [1, "#a8d8e8"]], 0.35, 0.3)); });
        k.at(500, 850, () => { k.rect(-44, -30, 88, 60, "#e8f8e8"); for (let i = -16; i < 22; i += 12) k.line(`M-32 ${i}H${k.n(r(8, 30))}`, "#2e6a7a", 3.5); }, { r: -14 });
        // sea growth on the stones
        k.each(30, (i: number) => { const x = i % 2 ? r(0, 330) : r(1330, 1600), y = r(806, 870), c = k.pick(["#ff7a9a", "#ffb04a", "#c87ae8", "#5ae0a8"]); for (let j = -2; j <= 2; j++) { const l = r(26, 66); k.line(`M${k.n(x)} ${k.n(y)}q${j * 8} ${k.n(-l * 0.5)} ${j * 17} ${k.n(-l)}`, c, r(5, 9)); } });
    },
    parts: [
        lairShoal(460, 170, "#ffd23f", 1, 420, 16, 0), lairShoal(1180, 90, "#ff8a6a", -1, 460, 19, -9), lairShoal(520, 540, "#e8fff8", 1, 300, 14, -5),
        lairWeed(30, 320, 6, 0, "#1f9a6a", "#1f9a6a"), lairWeed(150, 240, 5, -2, "#1f9a6a", "#1f9a6a"), lairWeed(1460, 300, 6.6, -3, "#1f9a6a", "#1f9a6a"), lairWeed(1580, 220, 5.4, -1, "#1f9a6a", "#1f9a6a"),
        lairBubbles(330, 760, 320, 9, 0), lairBubbles(850, 700, 330, 11, -6), lairBubbles(1520, 640, 300, 10, -3),
        lairFlicker(1180, 210, 110, "#7af0e0", 0.8, 3.4), lairFlicker(1180, 560, 270, "#fff0c0", 0.36, 5.2)
    ]
});

// ---- The Sandworm: the desert pouring into its pit, the old road going down with it ----
// (another of its kind breaching far out, and the wind taking the top off a dune)
const lairBreach = k => { k.path("M-80 80Q-100 -110 0 -118Q100 -114 96 80L52 80Q60 -62 -2 -68Q-60 -62 -34 80Z", "#7a2c24"); for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI; k.line(`M${k.n(Math.cos(a) * 58)} ${k.n(Math.sin(a) * 66)}L${k.n(Math.cos(a) * 100)} ${k.n(Math.sin(a) * 116)}`, "#a8452c", 6); } };
const lairGust = (x: number, y: number, t: number, delay: number) => ({ move: "cross", at: [x, y], box: [-230, -50, 230, 50], t, a: 520, delay, soft: true, paint: k => k.each(5, () => { const a = k.r(-220, 0), b = k.r(-30, 30); k.line(`M${k.n(a)} ${k.n(b)}c60 -22 140 12 210 -8`, "#ffe4b0", k.r(2, 5), { opacity: k.n(k.r(0.3, 0.6)) }); }) });
Lairs.register("dunes", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#5a1c38"], [0.25, "#b8402c"], [0.52, "#f2923a"], [0.62, "#ffd478"], [1, "#e8a050"]]);
        // two suns
        k.glow(380, 250, 360, "#ffe9a0", 0.8); k.circle(380, 250, 118, k.lin([[0, "#fffbe0"], [1, "#ffc84a"]])); k.glow(640, 160, 160, "#ffb090", 0.8); k.circle(640, 160, 48, k.lin([[0, "#ffe0c8"], [1, "#ff6a4a"]]));
        k.each(5, (i: number) => k.oval(r(100, 1500), 120 + i * 56, r(140, 300), r(5, 12), "#7a2434", { opacity: 0.45 }));
        // far mesas and the dunes in their ranks
        [[130, 330, 130], [830, 260, 90], [1330, 400, 180]].forEach(([x, w, h]) => k.poly([[x - w / 2 - 40, 500], [x - w / 2, 500 - h], [x - w / 5, 500 - h - 14], [x, 500 - h + 8], [x + w / 2, 500 - h], [x + w / 2 + 40, 500]], "#8a3a34"));
        k.ridge(486, 24, 8, k.lin([[0, "#d8743a"], [1, "#a84a24"]]), { smooth: true });
        // another of its kind far out, breaching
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
        const signpost = (x: number, y: number, turn: number, word: string) => k.at(x, y, () => { k.line("M0 40V-96", "#5a3418", 14); k.path("M-72 -112H56L80 -90L56 -68H-72Z", "#a8744a", { stroke: "#3a1c0c", "stroke-width": 5 }); k.text(-4, -79, word, 31, "#2a1004"); k.oval(4, 42, 46, 13, "#e09444"); }, { r: turn });
        signpost(180, 640, -19, "WORD"); signpost(560, 706, 27, "ROAD"); signpost(1480, 668, 16, "TOWN");
        const pillar = (x: number, y: number, h: number, turn: number) => k.at(x, y, () => { k.rect(-24, -h, 48, h, k.lin([[0, "#f0cc90"], [0.4, "#c8985c"], [1, "#6a4426"]], 0, 0, 1, 0)); for (let yy = -h + 24; yy < 0; yy += 36) k.line(`M-24 ${yy}H24`, "#6a4426", 3); k.rect(-34, -h - 17, 68, 19, "#e8bc7c"); k.oval(0, 2, 56, 15, "#d8843a"); }, { r: turn });
        pillar(120, 770, 190, -13); pillar(250, 742, 120, 9); pillar(1380, 730, 220, 18); pillar(1520, 800, 150, -8);
        k.at(1190, 690, () => { k.path("M-90 52C-110 -60 -70 -130 4 -134C80 -128 108 -56 88 52Z", k.lin([[0, "#e8bc7c"], [1, "#8a5c34"]], 0, 0, 1, 0), { stroke: "#4a2a12", "stroke-width": 5 }); k.path("M-96 -70Q-104 -150 4 -152Q104 -146 100 -66L82 -96Q4 -120 -74 -98Z", "#a8703c", { stroke: "#4a2a12", "stroke-width": 5 }); [-40, 34].forEach(e => { k.oval(e, -56, 20, 9, "#4a2a12"); k.line(`M${e - 24} -76q24 -10 48 0`, "#4a2a12", 6); }); k.line("M-4 -52L-14 0H12", "#4a2a12", 7); k.line("M-34 26Q0 16 34 26", "#4a2a12", 7); k.oval(0, 56, 124, 28, "#e09444"); }, { r: -22 });
        // the ribs of the last thing it ate, arching over the near edge
        for (let i = 0; i < 5; i++) { k.line(`M${1330 + i * 70} 960Q${1300 + i * 66} ${760 + i * 24} ${1400 + i * 66} ${722 + i * 36}`, "#f4e4c4", 25 - i * 2); k.line(`M${270 - i * 70} 960Q${300 - i * 66} ${784 + i * 22} ${200 - i * 66} ${748 + i * 34}`, "#f4e4c4", 24 - i * 2); }
        k.each(140, () => k.circle(r(-40, 1640), r(560, 896), r(1.5, 4.5), "#7a3814", { opacity: 0.6 }));
    },
    parts: [
        { move: "bob", at: [1232, 446], box: [-116, -124, 116, 86], t: 7, a: 15, paint: lairBreach },
        lairGust(360, 470, 7, 0), lairGust(1080, 580, 8.5, -3), lairGust(560, 760, 6.4, -5), lairGust(1240, 230, 9, -1),
        lairFlicker(966, 856, 190, "#ff5a1f", 0.65, 2.6), lairFlicker(380, 250, 200, "#fff6c0", 0.45, 6)
    ]
});

// ---- The Lava Beast: the heart of the mountain, a cave of black glass round a core of fire ----
// (a shard of crystal standing on (x, y), `turn` degrees off upright)
const lairShard = (k, x: number, y: number, h: number, w: number, turn: number, face: string, side: string, edge: string) => k.at(x, y, () => {
    k.poly([[-w / 2, 0], [-w * 0.56, -h * 0.72], [0, -h], [0, 0]], face, { stroke: edge, "stroke-width": 2.5 });
    k.poly([[0, 0], [0, -h], [w * 0.52, -h * 0.76], [w / 2, 0]], side, { stroke: edge, "stroke-width": 2.5 });
    k.line(`M${-w * 0.26} ${-h * 0.12}L${-w * 0.31} ${-h * 0.62}`, "#fff", 3, { opacity: 0.4 });
}, { r: turn });
// (a shard hanging in the heat, and embers going up)
const lairHung = (x: number, y: number, s: number, turn: number, t: number, delay: number) => ({ move: "bob", at: [x, y], box: [-56 * s, -80 * s, 56 * s, 80 * s], t, a: 14, delay, paint: k => k.at(0, 0, () => { lairShard(k, 0, 0, 66, 36, 0, "#a86ae8", "#4a1c70", "#e8c8ff"); lairShard(k, 0, -1, 40, 36, 180, "#6a34a0", "#2a0c48", "#c8a0f0"); }, { s, r: turn }) });
const lairEmbers = (x: number, y: number, rise: number, t: number, delay: number) => ({ move: "rise", at: [x, y], box: [-90, -80, 90, 80], t, a: rise, delay, paint: k => k.each(9, () => k.at(k.r(-80, 80), k.r(-70, 70), () => k.path("M0 -7L5 0L0 9L-5 0Z", k.pick(["#ff9a3a", "#ffd23f", "#ff4a1a"])), { s: k.r(0.5, 1.2) })) });
Lairs.register("cave", {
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
        const claw = (p: number[][]) => { k.limb(p, 96, 14, "#140610"); k.limb(p.map(([x, y]) => [x, y - 18]), 14, 2, "#ff6a1f", { opacity: 0.65 }); };
        claw([[840, 900], [860, 640], [880, 460], [1010, 420]]); claw([[1520, 900], [1490, 640], [1460, 460], [1330, 430]]); claw([[880, -60], [900, 80], [960, 150], [1080, 170]]); claw([[1480, -60], [1450, 90], [1380, 150], [1270, 160]]);
        // crystals, violet and black
        const cluster = (x: number, y: number, s: number, turn: number) => { const f = k.lin([[0, "#c88aff"], [1, "#3a1460"]]), g = k.lin([[0, "#8a4ac8"], [1, "#1c0830"]]); [[-70, 110, 36, -34], [-32, 170, 48, -14], [18, 240, 62, 4], [66, 150, 44, 24], [104, 90, 32, 46]].forEach(([a, h, w, t]) => lairShard(k, x + a * s, y, h * s, w * s, t + turn, f, g, "#e8c8ff")); };
        cluster(110, 800, 1.35, 8); cluster(1520, 790, 1.15, -12); cluster(520, 800, 0.62, -4); cluster(30, 330, 0.85, 82); cluster(1580, 270, 0.8, -84); cluster(390, 66, 0.7, 168);
        // the roof's stone teeth
        k.ridge(34, 30, 16, "#0c040c", { up: true }); k.spikes(-60, 1660, 20, 26, 260, 100, k.lin([[0, "#160816"], [1, "#4a1c24"]])); k.spikes(-60, 1660, -4, 20, 120, 80, "#0c040c");
        // falls of lava down both sides
        const fall = (x: number, w: number) => { k.path(`M${x - w / 2} -80C${x - w * 0.9} 210 ${x + w * 0.1} 460 ${x - w * 0.75} 812H${x + w * 0.85}C${x + w * 0.3} 470 ${x + w * 0.95} 220 ${x + w / 2} -80Z`, k.lin([[0, "#e8420c"], [0.55, "#ff8a1a"], [1, "#ffe27a"]])); k.line(`M${x - 5} -60C${x - w * 0.4} 220 ${x + w * 0.2} 480 ${x - 10} 800`, "#fff2a8", w * 0.24); k.line(`M${x + w * 0.26} 0C${x} 260 ${x + w * 0.4} 520 ${x + w * 0.2} 790`, "#ffd23f", w * 0.1); k.oval(x, 812, w * 2, 22, "#ffe27a"); };
        fall(270, 62); fall(760, 34);
        // the floor: plates of cooling rock on the fire
        k.rect(-120, 802, 1840, 220, k.lin([[0, "#ffd23f"], [0.3, "#ff5a14"], [1, "#8a1204"]]));
        for (let row = 0; row < 3; row++) { let x = -90 + r(-40, 40); const y = 810 + row * 36; while (x < 1680) { const w = r(90, 220) * (1 + row * 0.3); k.poly([[x, y + r(0, 8)], [x + w * 0.5, y - r(2, 8)], [x + w - 9, y + r(0, 8)], [x + w - 18, y + 27 + row * 4], [x + w * 0.35, y + 31 + row * 4], [x + 8, y + 24]], k.pick(["#1c0a0c", "#2a1010", "#140608"]), { stroke: "#ff8a2a", "stroke-width": 2.5, "stroke-opacity": 0.75 }); x += w + r(8, 20); } }
        k.spikes(-60, 1660, 812, 17, 130, 64, k.lin([[0, "#4a1c20"], [1, "#140608"]]), { up: true });
        // the anvil of rock, and the page smouldering on it
        k.path("M430 880L470 792L448 752H680L652 794L694 880Z", "#1c0a10", { stroke: "#ff8a3a", "stroke-width": 4 });
        k.at(560, 728, () => { k.path("M-62 -36L58 -42L64 32L-56 38Z", "#f4e4c4"); for (let i = -18; i < 24; i += 15) k.line(`M-40 ${i}H${k.n(r(10, 40))}`, "#7a4a24", 4); k.path("M-56 38L-36 12L-20 30L-4 8L14 28L36 6L48 22L64 32Z", "#ff7a1f"); k.path("M-30 38L-18 22L-6 32L10 20L24 34Z", "#ffe27a"); }, { r: -8 });
    },
    parts: [
        lairHung(180, 220, 0.9, -20, 5, 0), lairHung(620, 130, 0.65, 26, 4.4, -2), lairHung(880, 600, 0.55, -12, 5.6, -1), lairHung(1500, 520, 0.8, 18, 6, -3), lairHung(400, 480, 0.6, -30, 4.8, -4),
        lairFlow(270, -20, 790, 44, 1.6), lairFlow(760, -20, 780, 24, 1.4),
        lairEmbers(500, 700, 300, 6, 0), lairEmbers(940, 720, 340, 7.5, -3), lairEmbers(130, 620, 280, 6.8, -5), lairEmbers(1420, 740, 300, 7, -2),
        { move: "beat", at: [1170, 360], box: [-320, -320, 320, 320], t: 2.2, soft: true, paint: k => k.glow(0, 0, 310, "#ffb02e", 0.55) }
    ]
});

// ---- Supercharged Glitch: the great glass tube it feeds from, wired to every machine it could reach, and cracking ----
// (a screen wired in, a thick cable, a warning lamp turning, a piece of the tube hanging loose)
const lairScreen = (k, x: number, y: number, s: number, turn: number, glow: string, word: string) => k.at(x, y, () => {
    k.rect(-86, -66, 172, 132, k.lin([[0, "#4a1428"], [1, "#16040c"]]), { rx: 14, stroke: "#02000a", "stroke-width": 8 });
    k.rect(-68, -50, 136, 96, "#0a0206", { rx: 12, stroke: glow, "stroke-width": 5 });
    for (let y2 = -40; y2 < 40; y2 += 11) k.rect(-62, y2, 124, 3, glow, { opacity: 0.16 });
    k.text(0, 14, word, 38, glow);
    k.crack(k.r(-50, 50), -48, 1.4, 76, "#ffd8e0", 2, 1);
    [-52, -32].forEach(b => k.circle(b, 57, 5, k.pick(["#f6ff3a", "#ff2a4d", "#2bf0ff"])));
}, { s, r: turn });
const lairCable = (k, p: number[][], w: number, hot?: string) => { k.limb(p, w, w * 0.82, "#0c0208"); k.limb(p.map(([x, y]) => [x, y - w * 0.18]), w * 0.34, w * 0.3, "#5a1830", { opacity: 0.9 }); if (hot) k.line(`M${p[0]}C${p[1]} ${p[2]} ${p[3]}`, hot, w * 0.14, { "stroke-dasharray": "26 44", opacity: 0.9 }); };
const lairBeacon = (x: number, y: number, t: number) => ({ move: "spin", at: [x, y], box: [-230, -230, 230, 230], t, soft: true, paint(k) { [0, 180].forEach(a => k.at(0, 0, () => k.poly([[0, 0], [-66, -225], [66, -225]], k.lin([[0, "#ff2a4d", 0], [1, "#ff2a4d", 0.6]])), { r: a })); k.circle(0, 0, 22, "#ffd0d8"); } });
const lairSliver = (x: number, y: number, s: number, turn: number, t: number, delay: number) => ({ move: "bob", at: [x, y], box: [-60 * s, -70 * s, 60 * s, 70 * s], t, a: 11, delay, paint: k => k.at(0, 0, () => { k.poly([[-38, -52], [34, -30], [46, 34], [-6, 58], [-24, 8]], k.lin([[0, "#ffd8e8", 0.75], [1, "#ff2a4d", 0.22]], 0, 0, 1, 1), { stroke: "#fff", "stroke-width": 3 }); k.line("M-26 -38L22 30", "#fff", 5, { opacity: 0.55 }); }, { s, r: turn }) });
const lairSpark = (x: number, y: number, fall: number, t: number, delay: number) => ({ move: "drip", at: [x, y], box: [-14, -26, 14, 16], t, a: fall, delay, paint(k) { k.line("M0 -22V2", "#f6ff3a", 3, { opacity: 0.7 }); k.glint(0, 6, 11, "#fffbe0"); } });
// (the power gauge, its needle shuddering hard against the end of the red)
const lairNeedleBig = (x: number, y: number, t: number, delay: number) => ({ move: "swing", at: [x, y], box: [-80, -80, 80, 22], t, a: 7, delay, paint(k) { k.line("M0 0L60 -34", "#fff", 7); k.line("M0 0L60 -34", "#ff2a4d", 3); k.circle(0, 0, 11, "#16040c", { stroke: "#fff", "stroke-width": 3 }); } });
Lairs.register("overdrive", {
    back(k) {
        const r = k.r;
        k.sky([[0, "#0c0108"], [0.45, "#3a0616"], [0.75, "#5a0a1e"], [1, "#12020a"]]);
        const tx = 1290;
        k.glow(tx, 430, 640, "#ff2a4d", 0.55);
        // the wall behind: riveted plates, split by the heat
        for (let x = -100; x < 1700; x += 205) { k.rect(x, -100, 199, 900, "#000", { opacity: k.n(r(0.1, 0.3)) }); for (let y = 40; y < 760; y += 120) [16, 184].forEach(d => k.circle(x + d, y, 4, "#8a2a40", { opacity: 0.6 })); }
        k.crack(560, -40, 1.9, 260, "#ff6a3a", 4, 2); k.crack(1660, 220, 2.8, 230, "#ff6a3a", 4, 1);
        // every machine it could reach, stacked and wired in
        lairScreen(k, 120, 700, 1.15, -6, "#2bf0ff", "OVER"); lairScreen(k, 320, 760, 0.9, 7, "#f6ff3a", "L0AD"); lairScreen(k, 90, 548, 0.86, 5, "#ff2a4d", "!!!!");
        lairScreen(k, 480, 812, 0.66, -9, "#ff2a4d", "H0T"); 
        // the breaker, thrown past its stop
        k.at(150, 300, () => {
            k.rect(-92, -150, 184, 300, k.lin([[0, "#5a2030"], [1, "#1c060e"]], 0, 0, 1, 0), { rx: 16, stroke: "#02000a", "stroke-width": 8 });
            for (let y = -138; y < -96; y += 21) k.rect(-80, y, 160, 11, "#f6ff3a", { opacity: 0.9 });
            for (let x = -76; x < 70; x += 32) k.poly([[x, -139], [x + 13, -139], [x - 5, -97], [x - 18, -97]], "#16040c");
            k.rect(-20, -66, 40, 170, "#06000a", { rx: 20 });
            k.line("M0 64L58 128", "#b8a0a8", 19); k.circle(62, 134, 27, "#ff2a4d", { stroke: "#02000a", "stroke-width": 6 });
            k.text(0, -74, "MAX", 26, "#f6ff3a"); k.text(0, 136, "OFF", 22, "#8a6a74", { transform: "translate(-44 0)" });
        }, { r: -3 });
        // the dial, pegged
        k.at(430, 250, () => {
            k.circle(0, 0, 104, "#16040c", { stroke: "#c8a8b0", "stroke-width": 9 });
            for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; k.line(`M${k.n(Math.cos(a) * 68)} ${k.n(Math.sin(a) * 68)}L${k.n(Math.cos(a) * 88)} ${k.n(Math.sin(a) * 88)}`, i > 6 ? "#ff2a4d" : "#f6ff3a", 7); }
            k.text(0, 52, "999%", 34, "#f6ff3a"); k.crack(-70, -60, 0.9, 80, "#fff", 2, 1);
        });
        // the plug board overhead
        k.rect(-120, -110, 1840, 150, k.lin([[0, "#06000a"], [1, "#2a0612"]]));
        for (let x = -40; x < 1660; x += 96) { k.rect(x, -8, 44, 34, "#16040c", { rx: 6, stroke: "#6a1c30", "stroke-width": 3 }); k.rect(x + 11, 2, 6, 14, "#f6ff3a", { opacity: 0.55 }); k.rect(x + 27, 2, 6, 14, "#f6ff3a", { opacity: 0.55 }); }
        // the great tube: its plinth, its glass, the filament burning inside
        const glass = k.lin([[0, "#ffd8e8", 0.34], [0.22, "#ff6a8a", 0.1], [0.8, "#ff2a4d", 0.12], [1, "#ffd8e8", 0.3]], 0, 0, 1, 0);
        const bulb = `M${tx - 190} 740V330C${tx - 190} 190 ${tx - 130} 110 ${tx - 44} 92L${tx - 22} 46H${tx + 22}L${tx + 44} 92C${tx + 130} 110 ${tx + 190} 190 ${tx + 190} 330V740Z`;
        k.path(bulb, "#160208", { opacity: 0.55 });
        k.glow(tx, 400, 230, "#ffb24a", 0.65, 300);
        k.line(`M${tx - 96} 740V560M${tx + 96} 740V560M${tx} 740V610`, "#8a6a74", 12);
        [tx - 96, tx + 96].forEach(x => k.rect(x - 26, 548, 52, 20, "#c8a8b0", { rx: 5 }));
        let coil = `M${tx - 96} 550L${tx - 96} 330`;
        for (let i = 0; i <= 16; i++) coil += `L${tx - 96 + i * 12} ${i % 2 ? 226 + r(-16, 16) : 330 + r(-16, 16)}`;
        coil += `L${tx + 96} 550`;
        k.line(coil, "#ff6a2a", 17, { opacity: 0.45 }); k.line(coil, "#ffd86a", 7); k.line(coil, "#fff8e0", 2.5);
        k.path(bulb, glass, { stroke: "#ffc8d8", "stroke-width": 6, "stroke-opacity": 0.8 });
        k.line(`M${tx - 160} 690V340C${tx - 158} 240 ${tx - 116} 170 ${tx - 66} 142`, "#fff", 13, { opacity: 0.4 });
        k.line(`M${tx + 150} 640V420`, "#fff", 7, { opacity: 0.28 });
        // where it's giving way
        k.crack(tx + 188, 330, 2.7, 180, "#fff", 4, 2); k.crack(tx - 190, 600, -0.5, 130, "#fff", 3, 1); k.crack(tx + 70, 108, 1.9, 110, "#fff", 2.5, 1);
        k.poly([[tx + 190, 300], [tx + 150, 336], [tx + 172, 352], [tx + 138, 392], [tx + 190, 410]], "#1c0208", { stroke: "#fff", "stroke-width": 3 });
        k.rect(tx - 224, 728, 448, 58, k.lin([[0, "#d8a848"], [1, "#4a2a0c"]]), { rx: 12, stroke: "#1c0a04", "stroke-width": 7 });
        k.rect(tx - 252, 784, 504, 46, "#3a1018", { rx: 8, stroke: "#02000a", "stroke-width": 6 });
        for (let x = tx - 230; x < tx + 220; x += 54) k.poly([[x, 788], [x + 24, 788], [x + 4, 826], [x - 20, 826]], "#f6ff3a", { opacity: 0.85 });
        lairScreen(k, 1570, 748, 0.9, 8, "#f6ff3a", "999%"); lairScreen(k, 1580, 596, 0.6, -12, "#2bf0ff", "MAX");
        // the floor, and the cables that feed it
        k.rect(-120, 826, 1840, 200, k.lin([[0, "#2a0612"], [1, "#06000a"]]));
        [832, 852, 884].forEach(y => k.line(`M-100 ${y}H1700`, "#7a1830", 3, { opacity: 0.7 }));
        lairCable(k, [[150, 740], [260, 940], [760, 760], [990, 806]], 40, "#f6ff3a");
        lairCable(k, [[320, 800], [520, 900], [800, 920], [985, 842]], 30, "#2bf0ff");
        lairCable(k, [[-80, 840], [200, 780], [420, 960], [760, 940]], 46);
        lairCable(k, [[1700, 690], [1620, 890], [1580, 780], [1521, 806]], 32, "#f6ff3a");
        lairCable(k, [[160, 450], [10, 520], [-60, 600], [-110, 600]], 30);
        lairCable(k, [[150, 150], [200, 60], [330, 130], [350, 10]], 24);
        lairCable(k, [[tx, 52], [tx - 20, -30], [tx - 190, 120], [tx - 330, 6]], 34, "#ff8a2a");
        lairCable(k, [[tx + 6, 52], [tx + 80, -10], [tx + 240, 110], [tx + 300, 8]], 28, "#f6ff3a");
        // plugs jammed into one another, past all sense
        k.at(640, 868, () => { k.rect(-130, -24, 260, 48, "#e8d8dc", { rx: 10, stroke: "#2a0612", "stroke-width": 5 }); for (let x = -104; x < 110; x += 52) { k.rect(x - 15, -52, 30, 34, k.pick(["#ff2a4d", "#16040c", "#f6ff3a"]), { rx: 7, stroke: "#02000a", "stroke-width": 3 }); k.line(`M${x} -50q${k.n(r(-26, 26))} -22 ${k.n(r(-50, 50))} ${k.n(r(-40, -12))}`, "#16040c", 8); } k.glow(30, -34, 70, "#fff6a0", 0.6); k.glint(30, -40, 26, "#fff"); }, { r: -4 });
        // scorch marks
        k.each(9, () => k.blob(r(40, 1560), r(842, 896), r(30, 76), 0.35, "#000", { opacity: 0.35 }, r(8, 16)));
        for (let y = 0; y < 900; y += 9) k.rect(-100, y, 1800, 2.4, "#000", { opacity: 0.14 });
    },
    parts: [
        lairBeacon(1510, 140, 5.6),
        lairFlicker(1290, 330, 210, "#ffd86a", 0.55, 0.8), lairFlicker(1290, 770, 280, "#ff2a4d", 0.4, 2.6), lairFlicker(120, 690, 150, "#2bf0ff", 0.35, 1.7), lairFlicker(1570, 748, 140, "#f6ff3a", 0.3, 1.2),
        lairNeedleBig(430, 250, 0.9, 0),
        lairSliver(1537, 300, 0.8, 18, 4.8, 0), lairSliver(1562, 420, 0.5, -40, 3.9, -1.6), lairSliver(1043, 190, 0.45, 70, 5.4, -3),
        lairSpark(1473, 396, 340, 2.2, 0), lairSpark(1053, 608, 200, 2.9, -1.3), lairSpark(692, 150, 330, 3.7, -2),
        lairSmoke(1085, 770, 130, 6.5, -2),
        { move: "blink", at: [760, 70], box: [-150, -22, 150, 22], t: 1.6, paint(k) { for (let x = -132; x <= 132; x += 44) { k.glow(x, 0, 21, "#f6ff3a", 0.9); k.circle(x, 0, 7, "#fffbd0"); } } },
        { move: "glitch", at: [120, 700], box: [-110, -70, 110, 70], t: 4.1, paint(k) { k.rect(-92, -8, 190, 8, "#ff2a4d", { opacity: 0.85 }); k.text(9, 15, "OVER", 44, "#fff", { opacity: 0.8 }); k.rect(-60, 28, 120, 4, "#2bf0ff"); } }
    ]
});
