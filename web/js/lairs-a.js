// The first lairs: the Big Eraser's half-rubbed page, Queen Thistle's thorn court, Old Grumbleowl's moonlit perch and
// King Sourgum's sour works. (See lairs.js for the stage and the brushes.)

// ---- The Big Eraser: a giant notebook under a desk lamp, being rubbed out from the right ----
Lairs.register("paper", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#141c3c"], [0.55, "#27325c"], [1, "#171a34"]]);
        // the page, standing like a wall
        k.at(800, 440, () => {
            k.rect(-690, -380, 1380, 720, "#000", { opacity: 0.35, transform: "translate(22 26)", rx: 18 });
            k.rect(-690, -380, 1380, 720, k.lin([[0, "#8291bc"], [0.5, "#6a78a6"], [1, "#4b567f"]]), { rx: 18 });
            for (let y = -312; y < 330; y += 46) k.line(`M-676 ${y}H676`, "#46619e", 3, { opacity: 0.55 });
            k.line("M-560 -376V336", "#c4546c", 5, { opacity: 0.75 });
            for (let y = -300; y < 330; y += 120) { k.circle(-632, y, 21, "#141c3c"); k.circle(-632, y, 21, "none", { stroke: "#aab6dc", "stroke-width": 4, opacity: 0.5 }); k.line(`M-645 ${y - 8}C-710 ${y - 40} -724 ${y + 14} -676 ${y + 20}`, "#b7c0da", 9); }
            const ink = "#1e2750";
            // doodles: a sun, a house, a stick figure, a spiral, a half-finished crossword
            k.circle(-420, -225, 46, "none", { stroke: ink, "stroke-width": 6 });
            for (let i = 0; i < 12; i++) k.at(-420, -225, () => k.line("M0 -62L0 -88", ink, 6), { r: i * 30 + r(-6, 6) });
            k.line("M-470 215V90L-380 15L-290 90V215ZM-405 215V150H-355V215M-335 55V25H-310V75", ink, 6);
            k.line("M-210 215L-185 150L-160 215M-185 150V70M-225 105L-185 92L-148 62", ink, 6); k.circle(-185, 46, 24, "none", { stroke: ink, "stroke-width": 6 });
            let spiral = "M-60 -230";
            for (let i = 1; i < 60; i++) spiral += `L${k.n(-60 + Math.cos(i / 4) * i * 1.2)} ${k.n(-230 + Math.sin(i / 4) * i * 1.2)}`;
            k.line(spiral, ink, 4, { opacity: 0.8 });
            for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) if ((row * 7 + col * 3) % 5 !== 4) k.rect(-300 + col * 52, 60 + row * 52 - 190, 52, 52, "none", { stroke: ink, "stroke-width": 4, opacity: 0.75 });
            "WORDS".split("").forEach((ch, i) => k.text(-274 + i * 52, -93, ch, 38, ink, { opacity: 1 - i * 0.2 }));
            // scribbled lines of writing that fade where the eraser has been
            for (let row = 0; row < 6; row++) {
                let x = r(40, 120);
                const y = -268 + row * 92;
                while (x < 520) { const w = r(26, 80); k.line(`M${k.n(x)} ${y}q${k.n(w * 0.25)} -16 ${k.n(w * 0.5)} 0t${k.n(w * 0.5)} 0`, ink, 5, { opacity: Math.max(0.06, 0.8 - (x - 40) / 560) }); x += w + r(16, 30); }
            }
            // where it has rubbed: blank, ragged, and spreading
            let edge = "M700 -392H430";
            for (let y = -392; y <= 350; y += 38) edge += `L${k.n(r(150, 330) + Math.max(0, y) * 0.35)} ${y}`;
            k.path(edge + "L700 350Z", k.lin([[0, "#c9d0e6", 0.35], [0.45, "#e3e7f4", 0.8], [1, "#f6f8ff", 0.92]], 0, 0, 1, 0), {});
            k.each(26, () => { const x = r(180, 480), y = r(-340, 310); k.line(`M${k.n(x)} ${k.n(y)}l${k.n(r(60, 170))} ${k.n(r(-46, -16))}`, "#eef1fb", r(8, 26), { opacity: r(0.18, 0.5) }); });
        }, { r: -1.2 });
        // the desk lamp, leaning in
        k.line("M60 900L120 420L330 150", "#10142a", 34); k.line("M60 900L120 420L330 150", "#4a5890", 12);
        k.circle(120, 420, 30, "#232c52"); k.circle(120, 420, 10, "#8d9ad0");
        k.at(352, 132, () => { k.path("M-70 -66Q20 -118 96 -34L132 70Q32 104 -66 40Z", k.lin([[0, "#5a6aa8"], [1, "#1c2444"]]), { stroke: "#0e1226", "stroke-width": 6 }); k.oval(34, 58, 100, 30, "#ffe9a8", { transform: "rotate(16 34 58)" }); }, { r: -6 });
        k.shaft(386, 188, -24, 900, 150, 900, "#ffe6a0", 0.2);
        // the desk: shavings heaped like hills, broken pencils standing in them
        k.ridge(790, 26, 16, k.lin([[0, "#a8647e"], [1, "#3c1e34"]]), { smooth: true });
        k.each(150, () => { const x = r(-40, 1640), y = r(786, 900); k.at(x, y, () => k.path("M-12 0q4 -9 14 -6t12 6q-8 2 -13 6t-13 -6Z", k.pick(["#f49ab2", "#ffc4d2", "#c4708c", "#e6e0ec"])), { r: r(-180, 180), s: r(0.5, 1.5) }); });
        const pencil = (x, y, len, turn, body, shade) => k.at(x, y, () => {
            k.rect(-26, -len, 52, len, body); k.rect(-26, -len, 17, len, shade);
            k.path(`M-26 ${-len}L0 ${-len - 66}L26 ${-len}L13 ${-len + 10}L0 ${-len - 4}L-13 ${-len + 10}Z`, "#e8cfa4"); k.path(`M-9 ${-len - 43}L0 ${-len - 66}L9 ${-len - 43}Z`, "#26283c");
        }, { r: turn });
        pencil(96, 905, 270, -9, "#e8b03c", "#b07e20"); pencil(176, 910, 150, 12, "#4f78c8", "#2e4c8c"); pencil(1520, 912, 330, 8, "#d8574c", "#9a332c"); pencil(1432, 915, 140, -16, "#58a86a", "#33703f");
        k.at(1250, 856, () => { k.rect(-190, -22, 380, 44, "#c8a45e", { rx: 4 }); for (let i = -176; i < 180; i += 18) k.line(`M${i} -22v${(i + 176) % 90 ? 12 : 22}`, "#4a3818", 3); }, { r: -5 });
    },
    air(k) {
        const r = k.r;
        // torn scraps of pages drifting down the room
        [[130, 190, 1], [1500, 150, 1.2], [1440, 500, 0.8], [250, 640, 0.7], [800, 70, 0.6], [1080, 840, 0.7], [40, 380, 0.6], [1570, 720, 0.9]].forEach(([x, y, s]) => k.at(x, y, () => {
            k.path("M-62 -44L58 -52L66 -8L48 6L64 40L-4 48L-22 34L-58 46L-52 4L-68 -14Z", "#dfe4f4", { stroke: "#7c86ac", "stroke-width": 2 });
            for (let i = -26; i < 34; i += 17) k.line(`M-46 ${i}H${k.n(r(10, 46))}`, "#5a688f", 3, { opacity: 0.75 });
        }, { s, r: r(-34, 34) }));
        k.letters(12, 0, 40, 1600, 760, 40, "#eef1ff", { opacity: 0.35 });
    },
    light(k) {
        k.glow(390, 190, 250, "#ffe29a", 0.65); k.glow(560, 600, 560, "#ffd98a", 0.16, 380); k.glow(1320, 380, 420, "#ffffff", 0.12);
    },
    wild(k) {
        const r = k.r;
        // the blankness takes bites out of the whole room
        [[1560, 90, 230], [1630, 520, 200], [-40, 760, 170], [900, -60, 160], [1180, 930, 190]].forEach(([x, y, s]) => { k.blob(x, y, s, 0.32, "#f4f6ff", { opacity: 0.88 }); k.each(9, () => k.line(`M${k.n(x + r(-s, s))} ${k.n(y + r(-s, s))}l${k.n(r(90, 220))} ${k.n(r(-70, -20))}`, "#fff", r(10, 30), { opacity: r(0.2, 0.55) })); });
        k.each(40, () => k.at(r(0, 1600), r(0, 900), () => k.path("M-14 0q5 -10 16 -7t14 7q-9 2 -15 7t-15 -7Z", "#ff9fb4"), { r: r(-180, 180), s: r(0.6, 1.6) }));
    }
});

// ---- Queen Thistle: a throne room woven out of briar ----
Lairs.register("garden", {
    move: "sway",
    pivot: [800, 0],
    back(k) {
        const r = k.r;
        k.sky([[0, "#141a2e"], [0.45, "#1f4036"], [1, "#0e1f17"]]);
        k.glow(1180, 260, 430, "#b676e8", 0.5);
        // a window of petals high behind the throne
        for (let i = 0; i < 18; i++) k.at(1180, 262, () => k.path("M0 0C-48 -80 -46 -190 0 -250C46 -190 48 -80 0 0Z", i % 2 ? "#7b46a8" : "#a35fd6", { stroke: "#1a1230", "stroke-width": 7, opacity: 0.62 }), { r: i * 20 });
        k.circle(1180, 262, 92, k.rad([[0, "#f3d8ff"], [1, "#8d4fc4"]]), { stroke: "#1a1230", "stroke-width": 10 });
        // far brambles
        k.each(26, () => { const x = r(-60, 1660), y = r(560, 800); k.limb([[x, 900], [x + r(-90, 90), y + 130], [x + r(-130, 130), y + 40], [x + r(-90, 90), y - r(0, 140)]], r(16, 30), 3, "#16342a"); });
        k.ridge(720, 40, 12, "#122a20", { smooth: true });
        // a thorny limb: the limb, then its thorns
        const briar = (p, w0, w1, color, thorn, count) => {
            k.limb(p, w0, w1, color);
            for (let i = 1; i < count; i++) {
                const t = i / count, q = k.along(p, t), side = i % 2 ? 1 : -1, w = (w0 + (w1 - w0) * t) / 2;
                const bx = q.x + q.nx * w * side, by = q.y + q.ny * w * side, l = w * 1.35 + 10;
                k.at(bx, by, () => k.path(`M-${k.n(w * 0.45 + 4)} 0L${k.n(w * 0.3)} -${k.n(l)}L${k.n(w * 0.45 + 4)} 0Z`, thorn), { r: Math.atan2(q.nx * side, -q.ny * side) * 180 / Math.PI });
            }
        };
        // the arches over the court
        briar([[-60, 910], [-20, 300], [260, -40], [800, 6]], 92, 20, "#2d2036", "#b9a2c8", 22);
        briar([[1660, 910], [1640, 280], [1330, -60], [780, 22]], 92, 20, "#2d2036", "#b9a2c8", 22);
        briar([[70, 910], [200, 480], [-40, 300], [330, 130]], 52, 8, "#3c2c46", "#cbb6d8", 16);
        briar([[1530, 910], [1420, 520], [1680, 330], [1340, 150]], 52, 8, "#3c2c46", "#cbb6d8", 16);
        // the throne: a fan of spines, a high seat of woven briar, two great thistle heads
        for (let i = -7; i <= 7; i++) k.at(1200, 640, () => k.path(`M-26 0Q-12 -${230 - Math.abs(i) * 8} 0 -${360 - Math.abs(i) * 17}Q12 -${230 - Math.abs(i) * 8} 26 0Z`, k.lin([[0, "#8d63b4"], [1, "#271a3a"]]), { stroke: "#150f24", "stroke-width": 4 }), { r: i * 9.5 });
        k.path("M1040 800L1075 520Q1200 400 1325 520L1360 800Z", k.lin([[0, "#4d3460"], [1, "#1d1428"]]), { stroke: "#120c1e", "stroke-width": 6 });
        for (let i = 0; i < 7; i++) briar([[1050 + i * 8, 560 + i * 36], [1140, 520 + i * 40], [1260, 620 + i * 26], [1350 - i * 6, 540 + i * 38]], 15, 8, i % 2 ? "#5b4170" : "#432f56", "#9e86b0", 7);
        const thistle = (x, y, s) => k.at(x, y, () => {
            for (let i = -11; i <= 11; i++) k.at(0, 0, () => k.path("M-7 0Q-9 -52 0 -96Q9 -52 7 0Z", i % 2 ? "#e08cf8" : "#a94ed0"), { r: i * 8 });
            k.path("M-48 -6Q-54 66 0 80Q54 66 48 -6Q0 20 -48 -6Z", k.lin([[0, "#4f8a4c"], [1, "#1f4426"]]));
            for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) k.path(`M${i * 19 - 8} ${14 + row * 19}l8 -17l8 17Z`, "#88b878", { opacity: 0.8 });
        }, { s });
        briar([[1000, 880], [960, 760], [920, 700], [942, 610]], 24, 16, "#2e5234", "#a4c490", 8);
        briar([[1400, 880], [1450, 760], [1490, 700], [1470, 596]], 24, 16, "#2e5234", "#a4c490", 8);
        thistle(942, 572, 1.15); thistle(1470, 552, 1.3);
        // wilted flowers hanging their heads, and the path of roots to the throne
        const wilt = (x, h, lean, color) => {
            briar([[x, 880], [x - 10, 880 - h * 0.7], [x + lean * 0.4, 880 - h], [x + lean, 880 - h + 46]], 12, 6, "#4a5c38", "#8a9a70", 5);
            k.at(x + lean, 880 - h + 46, () => { for (let i = -3; i <= 3; i++) k.at(0, 0, () => k.path("M0 0C-26 18 -22 56 0 70C22 56 26 18 0 0Z", color, { stroke: "#2a1a24", "stroke-width": 2 }), { r: i * 20 }); k.circle(0, 0, 15, "#5a4326"); });
        };
        wilt(250, 260, 80, "#b86a86"); wilt(390, 170, -60, "#c09058"); wilt(720, 120, 50, "#8a6a9c"); wilt(1570, 230, -74, "#b86a86");
        k.ridge(850, 14, 14, k.lin([[0, "#1c3a24"], [1, "#07130c"]]), { smooth: true });
        k.each(9, i => briar([[420 + i * 20, 900], [600 + i * 50, 830 + r(-20, 30)], [860 + i * 30, 880], [1090 + i * 28, 800]], 20, 7, "#241a1e", "#6e585a", 6));
        k.each(80, () => k.at(r(-20, 1620), r(840, 900), () => k.path("M0 0C-12 -10 -12 -26 0 -34C12 -26 12 -10 0 0Z", k.pick(["#8d4fc4", "#6a8f4a", "#b86a86", "#4a7040"]), { opacity: 0.85 }), { r: r(-110, 110) }));
    },
    air(k) {
        const r = k.r;
        // vines hanging from the vault, with their buds
        [[140, 250], [330, 170], [520, 130], [720, 90], [940, 150], [1380, 200], [1520, 290]].forEach(([x, l]) => {
            const p = [[x, -40], [x + r(-60, 60), l * 0.4], [x + r(-60, 60), l * 0.8], [x + r(-50, 50), l]];
            k.limb(p, 13, 3, "#2f4d30");
            for (let i = 1; i < 8; i++) { const q = k.along(p, i / 8); k.at(q.x, q.y, () => k.path("M0 0C14 -14 34 -12 42 0C30 14 12 14 0 0Z", k.pick(["#47753f", "#5e8f4c"])), { r: (i % 2 ? 20 : 150) + r(-25, 25), s: r(0.5, 1) }); }
            const end = k.along(p, 1);
            k.oval(end.x, end.y + 12, 11, 17, "#b366dc"); k.path(`M${k.n(end.x - 12)} ${k.n(end.y + 4)}q12 -18 24 0Z`, "#47753f");
        });
        k.each(24, () => k.at(r(0, 1600), r(120, 760), () => k.path("M0 -12C9 -6 9 6 0 12C-9 6 -9 -6 0 -12Z", k.pick(["#e3b8ff", "#ffb3d9"]), { opacity: 0.55 }), { r: r(-80, 80), s: r(0.5, 1.2) }));
    },
    light(k) {
        const r = k.r;
        k.glow(1180, 262, 270, "#e6bcff", 0.55); k.glow(942, 560, 150, "#e08cf8", 0.55); k.glow(1470, 540, 170, "#e08cf8", 0.55);
        k.shaft(1180, 300, 28, 700, 120, 460, "#c898ff", 0.16); k.shaft(1180, 300, -22, 700, 100, 380, "#c898ff", 0.12);
        k.each(34, () => { const x = r(40, 1560), y = r(300, 850); k.glow(x, y, r(8, 22), "#d8ff8a", 0.8); });
    },
    wild(k) {
        const r = k.r;
        // red-thorned brambles bursting in from every side
        [[[-80, 120], [260, 160], [160, 420], [420, 470]], [[1700, 80], [1380, 190], [1500, 420], [1230, 520]], [[-80, 640], [200, 560], [300, 800], [560, 700]], [[1700, 700], [1450, 600], [1300, 820], [1060, 760]], [[620, -80], [650, 130], [880, 60], [900, 230]]].forEach(p => {
            k.limb(p, 54, 6, "#3a1428");
            for (let i = 1; i < 18; i++) { const t = i / 18, q = k.along(p, t), side = i % 2 ? 1 : -1, w = (54 - 48 * t) / 2; k.at(q.x + q.nx * w * side, q.y + q.ny * w * side, () => k.path(`M-8 0L4 -${k.n(w * 1.5 + 14)}L8 0Z`, "#ff5a7a"), { r: Math.atan2(q.nx * side, -q.ny * side) * 180 / Math.PI }); }
            const e = k.along(p, 1);
            k.glow(e.x, e.y, 70, "#ff3c6e", 0.7); k.glint(e.x, e.y, r(18, 30), "#ffd0dc");
        });
    }
});

// ---- Old Grumbleowl: a perch in the crown of the oldest oak, under a harvest moon ----
Lairs.register("squirrel", {
    move: "sway",
    pivot: [800, 0],
    back(k) {
        const r = k.r;
        k.sky([[0, "#080d28"], [0.5, "#1c2352"], [0.8, "#4a2f52"], [1, "#6a3a3a"]]);
        k.stars(170, 640, "#fff3d8");
        // the moon
        k.glow(1190, 250, 480, "#ffb865", 0.5);
        k.circle(1190, 250, 196, k.rad([[0, "#fff6d4"], [0.7, "#ffd88a"], [1, "#eaa650"]], 0.4, 0.38, 0.65));
        [[1130, 190, 34], [1252, 290, 48], [1160, 330, 18], [1262, 170, 22], [1105, 262, 14]].forEach(([x, y, s]) => k.blob(x, y, s, 0.2, "#d99a52", { opacity: 0.4 }));
        k.each(5, i => k.oval(r(900, 1500), 190 + i * 52 + r(-20, 20), r(120, 260), r(7, 15), "#3a2a58", { opacity: 0.65 }));
        // the forest far below
        k.ridge(742, 34, 26, "#241c42", { smooth: true }); k.each(46, i => { const x = i * 38 + r(-20, 20); k.blob(x, 786 + r(-22, 26), r(34, 62), 0.25, "#191432"); });
        const bark = "#1c1016", lit = "#6d4030";
        const limb = (p, w0, w1) => { k.limb(p, w0, w1, bark); k.limb(p.map(([x, y]) => [x, y - w0 * 0.2]), w0 * 0.2, 2, lit, { opacity: 0.75 }); };
        // the great trunk on the left, with its knot hole
        k.path("M-120 -60H150C90 160 200 330 120 520C70 660 200 780 250 960H-120Z", bark);
        k.each(15, i => k.line(`M${-60 + i * 17} -40C${k.n(r(-20, 200))} ${k.n(r(180, 300))} ${k.n(r(-60, 180))} ${k.n(r(480, 640))} ${k.n(-20 + i * 16 + r(-30, 30))} 920`, i % 3 ? "#3d2220" : "#5a342a", r(3, 8), { opacity: 0.8 }));
        k.oval(44, 400, 62, 92, "#0a0508", { stroke: "#6d4030", "stroke-width": 11 });
        // the limbs
        limb([[60, 190], [360, 150], [520, 40], [900, -30]], 96, 24);
        limb([[100, 700], [420, 720], [640, 880], [1000, 850]], 118, 44);
        limb([[900, 852], [1180, 820], [1380, 700], [1720, 650]], 150, 100);
        limb([[1680, 60], [1480, 120], [1440, 300], [1330, 330]], 78, 8);
        limb([[400, 112], [520, 190], [600, 150], [690, 215]], 30, 5); limb([[1500, 150], [1400, 90], [1320, 110], [1210, 52]], 34, 5); limb([[1350, 748], [1340, 640], [1430, 570], [1400, 480]], 34, 5);
        // the perch: a nest of sticks on the low bough
        k.at(1215, 792, () => {
            k.oval(0, 24, 215, 56, "#150b0c");
            k.each(150, () => { const x = r(-205, 205), y = r(-12, 62) + Math.abs(x) * -0.1, a = r(-26, 26) + x * 0.1; k.at(x, y, () => k.line(`M-${k.n(r(24, 62))} 0Q0 ${k.n(r(-9, 9))} ${k.n(r(24, 62))} 0`, k.pick(["#7a5030", "#a2723e", "#4e301c", "#c0904e"]), r(3, 7)), { r: a }); });
        });
        // clumps of leaves
        const leaf = ["#2e1c22", "#53301f", "#7d4521", "#a9621f"];
        const clump = (x, y, s, count) => k.each(count, () => { const a = r(0, 6.28), d = Math.sqrt(r()) * s; k.at(x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d * 0.8, () => k.path("M0 -17C13 -12 15 5 0 18C-15 5 -13 -12 0 -17Z", k.pick(leaf)), { r: r(-180, 180), s: r(0.6, 1.5) }); });
        clump(150, 40, 190, 130); clump(520, -20, 150, 90); clump(930, -50, 140, 70); clump(1560, 60, 190, 130); clump(1250, -40, 150, 60); clump(30, 860, 150, 80); clump(1580, 840, 170, 90); clump(1660, 440, 110, 55); clump(640, 900, 130, 45);
        // pairs of eyes in the dark leaves, watching
        [[245, 86], [96, 168], [1530, 130], [1592, 468], [90, 828], [560, 22]].forEach(([x, y]) => [-12, 12].forEach(d => { k.circle(x + d, y, 8, "#ffd23f"); k.oval(x + d, y, 2.4, 6, "#1c1016"); }));
    },
    air(k) {
        const r = k.r;
        // the clues he has hooted into nonsense, hung up on strings
        [[300, 150, 190], [470, 96, 330], [655, 205, 118], [1430, 300, 150], [1300, 108, 62], [105, 215, 420]].forEach(([x, y, len]) => {
            k.line(`M${x} ${y}q${k.n(r(-16, 16))} ${len / 2} 0 ${len}`, "#c9a877", 2.5);
            k.at(x, y + len, () => {
                k.rect(-34, 0, 68, 86, k.lin([[0, "#efd9a8"], [1, "#bb955f"]]));
                k.rect(-40, -7, 80, 13, "#8d6a3e", { rx: 6 }); k.rect(-40, 82, 80, 13, "#8d6a3e", { rx: 6 });
                k.letters(4, -22, 20, 22, 52, 22, "#4a2c18", { opacity: 0.85 });
                k.line("M-22 66q9 -9 18 0t18 0", "#4a2c18", 2.5);
            }, { r: r(-7, 7) });
        });
        k.each(30, () => k.at(r(0, 1600), r(40, 820), () => k.path("M0 -14C11 -10 12 4 0 15C-12 4 -11 -10 0 -14Z", k.pick(["#e8852b", "#c2652b", "#f2b23b"]), { opacity: 0.8 }), { r: r(-180, 180), s: r(0.5, 1.1) }));
    },
    light(k) {
        k.glow(1190, 250, 290, "#ffe0a0", 0.45);
        // lanterns on the limbs
        [[760, 52], [238, 706], [1478, 548]].forEach(([x, y]) => { k.glow(x, y + 62, 130, "#ffb246", 0.75); k.line(`M${x} ${y}v34`, "#d8b070", 3); k.path(`M${x - 20} ${y + 40}Q${x - 31} ${y + 66} ${x - 18} ${y + 90}H${x + 18}Q${x + 31} ${y + 66} ${x + 20} ${y + 40}Z`, "#ffd878", { stroke: "#3a2414", "stroke-width": 4 }); k.line(`M${x} ${y + 40}v50M${x - 25} ${y + 65}h50`, "#3a2414", 3); k.rect(x - 24, y + 31, 48, 11, "#3a2414", { rx: 3 }); });
    },
    wild(k) {
        const r = k.r;
        // the whole crown wakes: great eyes open in the dark, and the words go flying
        [[360, 330, 1.5], [1500, 380, 1.2], [800, 78, 1], [180, 575, 1], [1420, 660, 0.9], [960, 870, 0.8]].forEach(([x, y, s]) => k.at(x, y, () => [-34, 34].forEach(d => { k.glow(d, 0, 66, "#ffcf3f", 0.75); k.circle(d, 0, 23, "#ffe27a", { stroke: "#c86a14", "stroke-width": 5 }); k.oval(d, 0, 6, 17, "#160a08"); k.line(d < 0 ? "M-62 -40L-8 -18" : "M62 -40L8 -18", "#160a08", 10); }), { s }));
        k.letters(46, 0, 0, 1600, 900, 54, "#ffd878");
        k.each(5, i => k.line(`M-80 ${170 + i * 150}q300 ${k.n(r(-120, 120))} 600 0t620 0t560 -30`, "#ffe9b8", 3, { opacity: 0.35 }));
    }
});

// ---- King Sourgum: the works where he boils the sour syrup, the page going under in the great vat ----
Lairs.register("candy", {
    move: "bob",
    back(k) {
        const r = k.r;
        k.sky([[0, "#381032"], [0.55, "#6b2452"], [1, "#2e0d2a"]]);
        // the factory wall: tall arched windows onto a green night
        [[150, 170], [430, 150], [710, 170]].forEach(([x, y]) => { k.path(`M${x - 90} 600V${y + 90}a90 90 0 0 1 180 0V600Z`, k.lin([[0, "#27504a"], [1, "#552a58"]]), { stroke: "#2a0c28", "stroke-width": 16 }); k.line(`M${x} ${y}V600M${x - 90} ${y + 150}H${x + 90}M${x - 90} ${y + 300}H${x + 90}`, "#2a0c28", 9); });
        k.each(16, i => k.circle(r(80, 800), r(220, 470), r(6, 17), "#c8ff8a", { opacity: 0.25 }));
        // striped pipes across the ceiling and down the walls
        const pipe = (d, w) => { k.line(d, "#1e0a1c", w + 12); k.line(d, "#f5e8ee", w); k.line(d, "#e2487e", w, { "stroke-dasharray": `${w * 0.9} ${w * 0.9}`, "stroke-linecap": "butt" }); k.line(d, "#fff", w * 0.18, { opacity: 0.45, transform: `translate(0 ${-w * 0.24})` }); };
        pipe("M-100 76H520Q580 76 580 130V190", 46); pipe("M-100 180H210", 30); pipe("M1700 54H1060Q990 54 990 124V230", 58); pipe("M1700 210H1490Q1430 210 1430 270V356", 38); pipe("M1596 54V900", 34); pipe("M34 -100V620Q34 676 90 676H128", 30);
        // taps drooling green
        const drip = (x, y, len) => { k.path(`M${x - 17} ${y}Q${x - 7} ${y + len * 0.4} ${x - 9} ${y + len}a12 12 0 0 0 20 0Q${x + 8} ${y + len * 0.4} ${x + 17} ${y}Z`, k.lin([[0, "#b8f04a"], [1, "#4f9a14"]])); k.oval(x - 3, y + len - 5, 3, 8, "#eaffb8"); };
        drip(580, 190, 90); drip(990, 230, 150); drip(210, 180, 56); drip(1430, 356, 70);
        // the gumball machines
        const gum = (x, y, s) => k.at(x, y, () => {
            k.path("M-52 160L-36 70H36L52 160Z", "#b8305a", { stroke: "#240a1e", "stroke-width": 6 }); k.rect(-62, 156, 124, 26, "#7a1c40", { rx: 9 }); k.rect(-17, 96, 34, 26, "#ffd0e0", { rx: 5 });
            k.circle(0, 0, 82, "#d8f4ff", { opacity: 0.22 });
            k.each(40, () => { const a = r(0, 3.14), d = Math.sqrt(r()) * 66; k.circle(Math.cos(a) * d * (r() > 0.5 ? 1 : -1), Math.abs(Math.sin(a)) * d - 2 + r(-14, 10), r(12, 15), k.pick(["#ff6fa8", "#ffd23f", "#7ad7ff", "#9be84a", "#c08aff"]), { stroke: "#431636", "stroke-width": 2 }); });
            k.circle(0, 0, 82, "none", { stroke: "#cfeaff", "stroke-width": 6, opacity: 0.75 }); k.path("M-60 -28A68 68 0 0 1 -22 -66", "none", { stroke: "#fff", "stroke-width": 9, "stroke-linecap": "round", opacity: 0.8 }); k.rect(-34, -98, 68, 22, "#b8305a", { rx: 9 });
        }, { s });
        gum(170, 650, 1.15); gum(345, 716, 0.8);
        // the floor, in checks, running away from us
        k.rect(-120, 780, 1840, 240, "#8c3862");
        for (let row = 0; row < 4; row++) {
            const y0 = 780 + row * row * 8 + row * 12, y1 = 780 + (row + 1) * (row + 1) * 8 + (row + 1) * 12;
            for (let i = -14; i < 14; i++) if ((i + row) % 2 === 0) { const f = v => 800 + i * 130 * (1 + (v - 780) / 150), f2 = v => 800 + (i + 1) * 130 * (1 + (v - 780) / 150); k.poly([[f(y0), y0], [f2(y0), y0], [f2(y1), y1], [f(y1), y1]], "#f0b6d0", { opacity: 0.5 }); }
        }
        k.line("M-100 780H1700", "#2a0c28", 10);
        // the great copper vat, boiling, with the page going under
        k.oval(1210, 838, 350, 42, "#16060f", { opacity: 0.55 });
        k.path("M920 520Q910 810 1030 832H1390Q1510 810 1500 520Z", k.lin([[0, "#7a3a24"], [0.28, "#e89a5c"], [0.45, "#b8643a"], [1, "#4a1f18"]], 0, 0, 1, 0), { stroke: "#24090c", "stroke-width": 9 });
        [600, 760].forEach(y => { k.line(`M${922 + (y - 600) * 0.06} ${y}Q1210 ${y + 34} ${1498 - (y - 600) * 0.06} ${y}`, "#4a1f18", 24); for (let x = 960; x < 1480; x += 58) k.circle(x, y + 17 - Math.abs(x - 1210) * Math.abs(x - 1210) * 0.0002, 6.5, "#ffd0a0"); });
        k.oval(1210, 520, 308, 62, "#b8643a", { stroke: "#24090c", "stroke-width": 9 });
        k.oval(1210, 522, 278, 47, k.rad([[0, "#f2ff9a"], [0.55, "#9ade2a"], [1, "#3f7a10"]]));
        k.at(1285, 512, () => { k.path("M-52 20L-30 -82L66 -64L54 26Q4 4 -52 20Z", "#f4ecd2", { stroke: "#6a5a30", "stroke-width": 4 }); for (let i = 0; i < 4; i++) k.line(`M${-24 + i * -4} ${-58 + i * 18}l${66} ${12}`, "#7a6a44", 4); }, { r: 8 });
        k.path("M1120 553q14 40 12 66a14 14 0 0 1 -28 0q-2 -22 -4 -70ZM1350 548q4 60 12 96a13 13 0 0 1 -26 0q-4 -34 -10 -92Z", "#8ed02a");
        k.each(22, () => { const x = r(975, 1445), y = 522 + r(-30, 30), s = r(6, 19); k.circle(x, y, s, "#d8ff70", { stroke: "#5a9a14", "stroke-width": 3 }); k.circle(x - s * 0.35, y - s * 0.35, s * 0.25, "#fff"); });
        // a ladder up its side, and spilled sweets
        k.line("M1545 830L1495 540M1602 826L1546 538", "#e8c9a0", 13); for (let i = 0; i < 6; i++) k.line(`M${1500 + i * 8.5} ${568 + i * 48}l54 -2`, "#e8c9a0", 10);
        k.each(34, () => { const x = r(400, 900) * (r() > 0.7 ? 1.7 : 1), y = r(806, 890), c = k.pick(["#9be84a", "#ff6fa8", "#ffd23f", "#7ad7ff"]); k.at(x, y, () => { k.path("M-14 0L-30 -12V12ZM14 0L30 -12V12Z", c); k.oval(0, 0, 17, 13, c, { stroke: "#3a1030", "stroke-width": 2.5 }); k.line("M-7 -8L7 8", "#fff", 3, { opacity: 0.8 }); }, { r: r(-40, 40), s: r(0.7, 1.15) }); });
    },
    air(k) {
        const r = k.r;
        // sour fumes and bubbles rising off the vat, and lollipops hung from the pipes
        k.each(9, i => k.blob(1210 + r(-190, 190), 440 - i * 36 + r(-20, 20), r(34, 74), 0.25, "#c4f46a", { opacity: 0.14 }));
        k.each(30, () => { const x = 1210 + r(-300, 300), y = r(90, 470), s = r(6, 20); k.circle(x, y, s, "#c8ff6a", { opacity: 0.28, stroke: "#eaffa8", "stroke-width": 2.5 }); k.circle(x - s * 0.35, y - s * 0.35, s * 0.22, "#fff", { opacity: 0.8 }); });
        [[300, 90, 130, "#ff6fa8"], [470, 90, 76, "#7ad7ff"], [1530, 70, 70, "#ffd23f"], [745, -10, 90, "#c08aff"]].forEach(([x, y, l, c]) => { k.line(`M${x} ${y}v${l}`, "#f2e4ea", 5); k.circle(x, y + l + 36, 38, c, { stroke: "#2a0c28", "stroke-width": 5 }); let d = `M${x} ${y + l + 36}`; for (let i = 1; i < 44; i++) d += `L${k.n(x + Math.cos(i / 3) * i * 0.75)} ${k.n(y + l + 36 + Math.sin(i / 3) * i * 0.75)}`; k.line(d, "#fff", 5, { opacity: 0.85 }); });
    },
    light(k) {
        k.glow(1210, 505, 430, "#b6f43c", 0.55, 270); k.glow(1210, 520, 190, "#f6ffb0", 0.55, 60); k.glow(430, 330, 360, "#8aeaca", 0.2); k.glow(170, 640, 170, "#ff8fc8", 0.3);
    },
    wild(k) {
        const r = k.r;
        // it boils over: syrup down the walls and across the floor
        let top = "M-100 -100H1700V40";
        for (let x = 1700; x > -100; x -= 90) top += `Q${k.n(x - 26)} ${k.n(r(50, 96))} ${k.n(x - 40)} ${k.n(r(40, 60))}Q${k.n(x - 54)} ${k.n(r(110, 290))} ${k.n(x - 68)} ${k.n(r(40, 70))}Q${k.n(x - 78)} 30 ${k.n(x - 90)} ${k.n(r(26, 50))}`;
        k.path(top + "L-100 -100Z", k.lin([[0, "#d4ff5a"], [1, "#5aa812"]]), { opacity: 0.92 });
        k.ridge(836, 22, 13, k.lin([[0, "#c8f84a", 0.95], [1, "#3f7a10", 0.98]]), { smooth: true });
        k.each(34, () => { const x = r(0, 1600), y = r(842, 896), s = r(7, 22); k.circle(x, y, s, "#e8ff90", { stroke: "#5a9a14", "stroke-width": 3 }); });
        k.path("M940 536q-60 140 -40 330h90q-26 -170 24 -318ZM1480 536q66 150 44 330h-96q30 -170 -22 -316Z", "#9ade2a", { opacity: 0.95 });
        k.each(26, () => { const x = 1210 + r(-380, 380), y = r(300, 500); k.path(`M${k.n(x)} ${k.n(y - 20)}Q${k.n(x + 14)} ${k.n(y + 4)} ${k.n(x)} ${k.n(y + 8)}Q${k.n(x - 14)} ${k.n(y + 4)} ${k.n(x)} ${k.n(y - 20)}Z`, "#c8ff4a", { transform: `rotate(${k.n((x - 1210) / 8)} ${k.n(x)} ${k.n(y)})` }); });
    }
});
