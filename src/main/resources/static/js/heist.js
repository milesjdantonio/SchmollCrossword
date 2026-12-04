// The page thefts. Beating the boss of a world that hides a secret world doesn't win its page: as the boss lets go,
// something else takes it, and the secret world is where it went. Each theft is its own scene:
//
//   The Great Hollow   a swarm of little squirrels mobs the page, carries it off and up into the oldest oak; two eyes
//                      open in the knothole and the Giant Squirrel leans out holding it
//   Atlantis           a golden trident streaks through the sea, spears the page and drags it down a trench to a
//                      drowned city, where its king rises
//   The Sunken Dunes   the sand under the page starts to turn; the Sandworm erupts, swallows it whole and dives
//   The Lava Cave      the ground splits and a hand of black glass bursts up, closes on the page and pulls it under
//
//   Heist.play(c, secretWorld, parentWorld, look)    c comes from FX.cinematic (skippable)
//
// The scenes run on the arrival scenes' player (travel.js: Travel.perform, with its camera and particles), which must
// be loaded first.
const Heist = (() => {
    // each theft's sky: the parent world's, turning into the secret world's when the thief shows itself
    const SKIES = {
        hollow: [["#ff9f5c", "#ffe0b4"], ["#3a1e12", "#a85a22"]],
        atlantis: [["#2a93d6", "#0a3a6a"], ["#06304f", "#010a18"]],
        dunes: [["#ff8f45", "#ffdd9c"], ["#5a2430", "#e0803a"]],
        cave: [["#7a2a24", "#ff9a52"], ["#140605", "#7a1e0a"]]
    };
    const TITLES = { hollow: "The Great Hollow", atlantis: "Atlantis", dunes: "The Sunken Dunes", cave: "The Lava Cave" };
    const T = 10.5;
    const PAGE_AT = [0.7, 2.0];          // when the beaten boss's page floats free

    function play(c, secret, parent, look) {
        const K = Travel.kit, world = id => (Worlds.byId[id] ? Worlds.byId[id].name : id);
        const info = { loser: Bosses.info(parent), thief: Bosses.info(secret), parent, secret, page: world(parent), title: Worlds.byId[secret] ? Worlds.byId[secret].name : TITLES[secret] };
        const scene = SCENES[secret](K, info), song = "secret-" + secret;
        c.cleanup(() => { if (Sound.musicPlaying === song) Sound.stopMusic(1.8); });
        const inner = scene.frame;
        scene.T = T;
        scene.skyAt = t => K.seg(t, 5.6, 7.6);
        scene.frame = (t, s) => {
            if (t > 0.4 && t < 2.6) s.say(`${info.loser.name} lets go of the ${info.page} page…`);
            if (t > 7.5) s.say(`${info.thief.name} has the ${info.page} page now.`);
            // the secret world's own music comes in as the thief shows itself
            if (t > 7.3 && !s.once("song")) Sound.music(song, { v: 0.3, fade: 0.2 });
            inner(t, s);
        };
        return Travel.perform(c, scene, { id: "heist-" + secret, from: SKIES[secret][0], to: SKIES[secret][1], look, seed: 90 + Object.keys(SCENES).indexOf(secret),
            kicker: "A Secret World Has Opened", title: info.title });
    }

    // ---- shared pieces ----
    // the page of the Everbook: torn parchment with the world's name in its boss's colour, lines and a glow
    function page(K, D, name, color) {
        return `<g data-k="page" style="opacity:0"><g data-k="pageIn">${K.glow(D, "pg", 0, 0, 190, "#ffe9a8", 0.85)}` +
            `<path d="M-58 -78 H60 V78 H-58 L-50 62 L-62 48 L-52 30 L-64 10 L-53 -8 L-63 -28 L-52 -46 L-62 -62Z" fill="#fff3d2" ${K.st(5)}/>` +
            `<rect x="-44" y="-66" width="94" height="26" rx="5" fill="${color}" ${K.st(3)}/>` +
            `<text x="3" y="-48" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="${name.length > 11 ? 11.5 : 14}" fill="#fff">${U.esc(name)}</text>` +
            [-24, -10, 4, 18, 32, 46, 60].map((y, i) => `<path d="M-40 ${y} H${[44, 36, 46, 28, 42, 40, 14][i]}" stroke="#a8875a" stroke-width="4" stroke-linecap="round"/>`).join("") +
            K.sparkle(48, -72, 1.1) + K.sparkle(-48, 70, 0.8) + `</g></g>`;
    }
    // a boss's drawing with its feet at (x, y)
    const bossAt = (x, y, s, rot = 0) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)}) translate(-120 -216)`;
    // the beaten boss, slumped and drained of colour, with stars going round its head
    function loser(K, info, x, y, s = 1.45) {
        return `<ellipse cx="${x}" cy="${y + 8}" rx="${110 * s}" ry="${16 * s}" fill="#000" opacity=".22"/>` +
            `<g data-k="loser" transform="${bossAt(x, y, s, -17)}" style="filter:saturate(.35) brightness(.82)">${Bosses.inner(info.parent)}</g>` +
            `<g data-k="dizzy">${[0, 1, 2].map(i => `<g data-k="dz${i}"><path d="${K.star5(0, 0, 15, 6.5)}" fill="#ffd23f" ${K.st(3)}/></g>`).join("")}</g>`;
    }
    function dizzy(t, s, x, y) {
        for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.09; s.set("dz" + i, `translate(${(x + Math.cos(a) * 90).toFixed(1)} ${(y + Math.sin(a) * 24).toFixed(1)}) rotate(${(t * 90).toFixed(0)})`); }
    }
    const placePage = (s, x, y, sc = 1, rot = 0, alpha = 1) => {
        s.set("page", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${Math.max(0, sc).toFixed(3)})`);
        s.setStyle("page", "opacity", alpha);
    };
    // the camera: on a wide screen it only leans toward the action; on a phone it follows it
    const look = (s, K, x, y, z = 1.05) => s.cam(s.span < 900 ? x : K.lerp(800, x, 0.3), y, z, 0);
    // a quadratic path, and its heading in degrees
    const bez = (a, b, c, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
    // a point along a chain of straight legs, u from 0 to 1, with the leg's angle
    function along(pts, u) {
        const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = len.reduce((a, b) => a + b, 0);
        let d = Math.max(0, Math.min(1, u)) * total;
        for (let i = 0; i < len.length; i++) {
            if (d <= len[i] || i === len.length - 1) {
                const k = len[i] ? d / len[i] : 0, a = pts[i], b = pts[i + 1];
                return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI];
            }
            d -= len[i];
        }
        return [pts[0][0], pts[0][1], 0];
    }

    const SCENES = {};

    // =============================================================================================
    // The Great Hollow: the squirrels
    // =============================================================================================
    // a little squirrel running right, its feet at (0, 0)
    const squirrel = (K, i) => {
        const fur = ["#c9772d", "#a85e22", "#dd8f42", "#8f4a1c"][i % 4], light = "#ffe0b0";
        return `<g data-k="sq${i}" style="opacity:0"><g data-k="sqt${i}"><path d="M-24 -18 C-74 -14 -82 -86 -34 -96 C-6 -100 0 -70 -22 -64 C-40 -58 -36 -40 -16 -30Z" fill="${fur}" ${K.st(4)}/>` +
            `<path d="M-30 -30 C-58 -36 -60 -74 -34 -82" fill="none" stroke="${light}" stroke-width="6" stroke-linecap="round" opacity=".8"/></g>` +
            `<ellipse cx="-2" cy="-24" rx="26" ry="19" fill="${fur}" ${K.st(4)}/><ellipse cx="6" cy="-18" rx="13" ry="11" fill="${light}"/>` +
            `<circle cx="24" cy="-46" r="17" fill="${fur}" ${K.st(4)}/><path d="M14 -58 l3 -17 l11 11Z M28 -61 l9 -13 l3 17Z" fill="${fur}" ${K.st(3)}/>` +
            `<circle cx="30" cy="-49" r="4.5" fill="${K.INK}"/><circle cx="31.5" cy="-50.5" r="1.6" fill="#fff"/><path d="M22 -58 L38 -53" stroke="${K.INK}" stroke-width="3" stroke-linecap="round"/>` +
            `<circle cx="41" cy="-43" r="3" fill="${K.INK}"/><path d="M33 -36 h8 l-1 7 h-6Z" fill="#fff" ${K.st(2)}/>` +
            `<path d="M12 -22 q14 -2 18 -14 M-16 -8 l-6 9 h10 M10 -8 l4 9 h10" fill="none" stroke="${K.INK}" stroke-width="5" stroke-linecap="round"/></g>`;
    };
    SCENES.hollow = (K, info) => ({
        build: (D, R) => {
            const { glow, hills, tree, st, f } = K;
            let b = glow(D, "sun", 330, 260, 330, "#fff0c0", 0.9) + `<circle cx="330" cy="260" r="70" fill="#ffe9a8"/>`;
            b += `<g opacity=".7">${Array.from({ length: 13 }, (_, i) => tree(i * 140 - 80 + R() * 40, 650, 0.7 + R() * 0.3, ["#f2b07a", "#e8946a", "#f5c48a"][i % 3], "#b8846a")).join("")}</g>`;
            b += [70, 240, 1500, 1640].map((x, i) => tree(x, 770, 1.15 + R() * 0.25, ["#e8792b", "#d9542a", "#f2a93b"][i % 3], "#7a4a2c")).join("");
            b += hills(750, 14, "#c8a46a", 4, 1.4, { tufts: 14 });
            // the oldest oak: crown, trunk, bark, roots and the knothole
            for (let i = 0; i < 22; i++) { const x = 900 + R() * 640, y = -90 + R() * 190, r = 70 + R() * 70; b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${["#c9561f", "#e0722a", "#a8461c"][i % 3]}" ${st(5)}/>`; }
            b += `<path d="M900 900 C990 780 1010 600 990 420 C975 270 960 160 900 20 L1420 20 C1350 170 1330 300 1320 430 C1305 620 1340 780 1440 900Z" fill="#6b4226" ${st(8)}/>`;
            b += `<path d="M990 300 C900 250 860 190 760 180" fill="none" stroke="${K.INK}" stroke-width="48" stroke-linecap="round"/><path d="M990 300 C900 250 860 190 760 180" fill="none" stroke="#6b4226" stroke-width="34" stroke-linecap="round"/>`;
            b += [[780, 150, 52], [740, 196, 40], [826, 140, 40]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e0722a" ${st(5)}/>`).join("");
            for (let i = 0; i < 12; i++) { const x = 1010 + i * 26; b += `<path d="M${f(x - 20 + R() * 10)} 900 C${f(x + 6)} 660 ${f(x - 14 + R() * 12)} 420 ${f(x + 2)} 30" fill="none" stroke="#4a2c18" stroke-width="${f(3 + R() * 4)}" opacity=".65"/>`; }
            b += `<path d="M940 860 Q850 880 760 905 L960 905Z M1400 860 Q1500 880 1600 905 L1380 905Z" fill="#6b4226" ${st(6)}/>`;
            b += `<ellipse cx="1155" cy="370" rx="124" ry="156" fill="#8a5a36" ${st(7)}/><ellipse cx="1155" cy="374" rx="100" ry="132" fill="#170a03" ${st(5)}/>`;
            b += `<g data-k="eyes" style="opacity:0">${glow(D, "eyeg", 1155, 340, 120, "#ffb21e", 0.7)}<g data-k="lids"><path d="M-62 0 Q-36 -30 -10 4 Q-36 18 -62 0Z M62 0 Q36 -30 10 4 Q36 18 62 0Z" fill="#ffd23f"/><ellipse cx="-34" cy="-2" rx="5" ry="12" fill="#3a1200"/><ellipse cx="34" cy="-2" rx="5" ry="12" fill="#3a1200"/></g></g>`;
            b += hills(850, 12, "#a8782f", 6, 1.3, { tufts: 22 });
            b += loser(K, info, 330, 840);
            const front = `<g data-k="thief" style="opacity:0">${Bosses.inner("hollow")}</g>` + page(K, D, info.page, info.loser.color) +
                Array.from({ length: 18 }, (_, i) => squirrel(K, i)).join("");
            return { back: b, front };
        },
        frame(t, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 285, 520);
            // the page floats free and the hero reaches for it
            const free = seg(t, ...PAGE_AT);
            let [px, py] = bez([380, 620], [520, 330], [660, 480], free);
            py += Math.sin(t * 4) * 9 * free;
            const path = [[670, 770], [840, 850], [1030, 830], [1070, 720], [1090, 560], [1155, 390]];
            const mob = seg(t, 3.3, 4.1), run = seg(t, 4.3, 6.0, x => x);
            if (t < 4.3) placePage(s, lerp(px, 670, mob), lerp(py, 690, mob), lerp(0.2, 1, free), Math.sin(t * 3) * 8 - mob * 70, seg(t, 0.7, 0.9));
            else { const [x, y] = along(path, run); placePage(s, x, y - 80 + Math.sin(t * 18) * 6, lerp(1, 0.55, run), -70 + Math.sin(t * 15) * 10, run > 0.99 ? 0 : 1); }
            // (how far along the way squirrel i is: three carry the page, the rest string out behind them)
            const place = (at, i) => Math.max(0, (at - 4.3) / 1.7 - (i < 3 ? 0 : 0.022 * (i - 2)));
            // eighteen squirrels: in from both sides, up in a heap under the page, then off in a line up the trunk
            for (let i = 0; i < 18; i++) {
                const side = i % 2 ? 1 : -1, tx = 575 + (i * 53) % 200, ty = 790 + (i * 29) % 80, start = 1.9 + (i % 9) * 0.1;
                const come = seg(t, start, start + 1.15, x => 1 - Math.pow(1 - x, 2));
                let x = lerp(670 + side * (1100 + i * 20), tx, come), y = ty - Math.abs(Math.sin(t * 13 + i)) * (come < 1 ? 28 : 5), flip = -side, rot = 0;
                const leap = t > 3.2 && t < 4.3 ? Math.max(0, Math.sin((t - 3.2 - (i % 6) * 0.07) * 7)) : 0;
                y -= leap * (60 + (i % 5) * 30);
                x = lerp(x, 670 + (tx - 675) * 0.55, leap);
                rot = -side * leap * 35;
                if (t >= 4.3) {
                    // each follows the page, a little behind the one in front
                    const own = place(t, i), join = seg(t, 4.3, 4.75), [ax, ay, ang] = along(path, own);
                    x = lerp(x, ax + (i < 3 ? (i - 1) * 46 : 0), join);
                    y = lerp(y, ay - Math.abs(Math.sin(t * 17 + i)) * 16, join);
                    flip = Math.abs(ang) > 95 ? -1 : 1;
                    rot = ang < -40 && ang > -140 ? ang * join : 0;
                    if (rot) flip = 1;
                }
                const gone = t > 4.3 && place(t, i) >= 0.97;                            // in at the knothole
                const sc = (0.95 + (i % 4) * 0.12) * (t > 5.2 ? lerp(1, 0.6, seg(t, 5.2, 6.6)) : 1);
                s.set("sq" + i, `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(sc * flip).toFixed(3)} ${sc.toFixed(3)})`);
                s.setStyle("sq" + i, "opacity", t > start && !gone ? 1 : 0);
                s.set("sqt" + i, `rotate(${(Math.sin(t * 12 + i * 2) * 9).toFixed(1)} -20 -24)`);
            }
            if (t > 1.9 && !s.once("rustle")) { s.emit("leafpuff", 22, [80, 760]); s.emit("leafpuff", 22, [1250, 800]); s.tone({ f: 1900, f2: 1300, type: "triangle", d: 0.07, v: 0.05 }); s.tone({ t: 0.25, f: 2100, f2: 1500, type: "triangle", d: 0.07, v: 0.05 }); }
            if (t > 2.2 && t < 3.6 && !s.once("chit" + Math.floor(t * 7))) s.tone({ f: 1200 + rnd(-250, 400), f2: 800, type: "square", d: 0.045, v: 0.018 });
            if (t > 2.7 && t < 5.2) s.say("…but the squirrels were watching.");
            if (t > 3.4 && !s.once("mob")) { s.shake(7); s.emit("leaf", 26, [670, 800]); }
            if (run > 0 && run < 1 && Math.random() < 0.35) s.emit("leafpuff", 3, along(path, run));
            // the knothole: quiet, eyes, then the cry
            if (t > 5.3 && t < 7.3) s.say("");
            s.tint("#120600", seg(t, 6.3, 7.0) * (1 - seg(t, 7.4, 7.9)) * 0.45);
            s.setStyle("eyes", "opacity", t > 6.7 && t < 7.55 ? 1 : 0);
            s.set("lids", `translate(1155 340) scale(1 ${Math.max(0.05, seg(t, 6.75, 7.0)).toFixed(2)})`);
            if (t > 6.72 && !s.once("eyes")) s.tone({ f: 70, f2: 48, type: "sine", d: 0.9, v: 0.16 });
            const burst = seg(t, 7.4, 7.85, x => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(lerp(1155, 1090, burst), lerp(420, 820, burst) + Math.sin(t * 2.5) * 6, lerp(0.35, 2.15, burst), Math.sin(t * 9) * 3 * (1 - seg(t, 8.2, 9))));
            s.setStyle("thief", "opacity", t >= 7.4 ? 1 : 0);
            if (t >= 7.7) placePage(s, 880, 640 + Math.sin(t * 2.5) * 6, 1.05 * seg(t, 7.7, 8.0), -18, 1);
            if (t > 7.4 && !s.once("cry")) {
                s.shake(24); s.flash("#ffcf7a", 0.55); s.emit("leaf", 110, [1155, 380]); s.emit("ring", 2, [1155, 560]);
                // the Giant Squirrel's cry: a rattle that gathers pace, breaking into a roar
                for (let i = 0; i < 11; i++) s.tone({ t: i * 0.062 - i * i * 0.0016, f: 760 + i * 60, f2: 430 + i * 30, type: "square", d: 0.05, v: 0.05 });
                s.tone({ t: 0.55, f: 420, f2: 105, type: "sawtooth", d: 1.15, v: 0.12, vib: 14 });
                s.tone({ t: 0.55, f: 633, f2: 160, type: "square", d: 1.0, v: 0.045, vib: 18 });
            }
            // the hero: reaching, knocked back by the mob, and then staring up
            const back = seg(t, 3.25, 3.85), hop = Math.sin(back * Math.PI) * 190, shock = seg(t, 7.4, 7.65);
            const hx = lerp(lerp(930, 830, seg(t, 1.0, 2.4)), 540, back) - shock * 50;      // (leaping clear of the mob)
            s.hero(hx, 862 - hop - Math.sin(shock * Math.PI) * 60, 1.2, -hop * 0.1 - shock * 6, t < 3.6 ? -1 : 1);
            s.shadow(hx, 864, 1.2, 0.25);
            if (t < 6.5) look(s, K, lerp(lerp(520, 720, seg(t, 0.6, 3)), 1110, seg(t, 4.4, 6.4)), lerp(470, 430, seg(t, 4.6, 6.4)), lerp(1.06, 1.22, seg(t, 4.6, 6.6)));
            else if (t < 7.4) look(s, K, 1155, 400, lerp(1.22, 1.5, seg(t, 6.5, 7.35)));
            else look(s, K, 950, 470, lerp(1.5, 1.03, seg(t, 7.4, 8.1)));
            if (Math.random() < 0.15) s.emit("leaf", 1, [rnd(0, 1600), -30]);
        }
    });

    // =============================================================================================
    // Atlantis: the trident
    // =============================================================================================
    // a golden trident lying along +x, its middle prong's point at (0, 0)
    const trident = K => `<g data-k="tri" style="opacity:0"><path d="M-430 0 H-90" stroke="${K.INK}" stroke-width="24" stroke-linecap="round"/><path d="M-430 0 H-90" stroke="#f0c24a" stroke-width="13" stroke-linecap="round"/>` +
        `<path d="M-430 -3 H-90" stroke="#fff1b0" stroke-width="4" stroke-linecap="round"/>${[-390, -300, -210].map(x => `<rect x="${x}" y="-13" width="18" height="26" rx="5" fill="#c9902f" ${K.st(4)}/>`).join("")}` +
        `<path d="M-100 -70 Q-96 -16 -64 -12 L-30 -12 L0 0 L-30 12 L-64 12 Q-96 16 -100 70 L-76 66 L-34 84 L-66 44 Q-72 30 -62 28 L-62 -28 Q-72 -30 -66 -44 L-34 -84 L-76 -66Z" fill="#f0c24a" ${K.st(5)}/>` +
        `<circle cx="-82" cy="0" r="15" fill="#7ae9ff" ${K.st(4)}/><circle cx="-86" cy="-4" r="4" fill="#fff"/></g>`;
    SCENES.atlantis = (K, info) => ({
        build: (D, R) => {
            const { glow, st, f } = K;
            let b = `<g data-k="rays" opacity=".55">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${i * 300 - 40} -200 L${i * 300 + 70} -200 L${i * 300 + 330} 900 L${i * 300 + 150} 900Z" fill="#cdf6ff" opacity=".17"/>`).join("")}</g>`;
            // the abyss below the reef, and the drowned city at the bottom of it
            b += `<rect x="-500" y="880" width="2600" height="1500" fill="${D.lin("deep", [[0, "#0a3a6a", 0], [0.18, "#052444"], [1, "#010812"]])}"/>`;
            b += glow(D, "citylight", 1260, 1720, 600, "#3fe0ff", 0.4);
            let wins = "";
            for (let x = 640; x < 1900; x += 96) {
                const w = 60 + R() * 40, h = 170 + R() * 240, y = 1830 - h, dome = R() < 0.45;
                b += `<path d="M${f(x)} 2100 V${f(y)} ${dome ? `a${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(w)} 0` : `L${f(x + w / 2)} ${f(y - 46)} L${f(x + w)} ${f(y)}`} V2100Z" fill="${["#0d4560", "#115272", "#0a3850"][Math.floor(R() * 3)]}" ${st(4)}/>`;
                for (let j = 0; j < 5; j++) wins += `<rect x="${f(x + 10 + R() * (w - 28))}" y="${f(y + 24 + R() * (h - 60))}" width="10" height="16" rx="3" fill="${R() < 0.5 ? "#ffe08a" : "#8ff6ff"}"/>`;
            }
            b += `<g data-k="wins" style="opacity:.12">${wins}</g>`;
            b += `<path d="M1920 760 Q1620 800 1580 1000 Q1530 1300 1700 1500 L1720 2200 H2200 V760Z" fill="#134a60" ${st(6)}/>`;
            // the reef's seabed, ending at the lip of the trench
            b += `<path d="M-500 800 Q-100 760 300 810 Q700 850 960 815 Q1060 830 1070 920 Q1050 1000 940 1060 Q820 1180 840 1400 Q800 1700 600 1900 L-500 2100Z" fill="${D.lin("reef", [[0, "#2c7d78"], [0.2, "#1d5f68"], [0.55, "#0d3548"], [1, "#051724"]])}" ${st(7)}/>`;
            b += `<path d="M-500 860 Q-100 820 300 870 Q700 905 940 875" fill="none" stroke="#5fb8a4" stroke-width="9" opacity=".6" stroke-linecap="round"/>`;
            for (let i = 0; i < 17; i++) { const x = -60 + i * 66 + R() * 30, h = 70 + R() * 190, c = ["#2f9e6b", "#1f7f5a", "#47b57a"][i % 3]; if (x > 230 && x < 480) continue; b += `<path d="M${f(x)} 830 q-26 ${f(-h * 0.3)} 4 ${f(-h * 0.55)} t-2 ${f(-h * 0.45)}" fill="none" stroke="${c}" stroke-width="${f(8 + R() * 6)}" stroke-linecap="round"/>`; }
            [[90, 826, "#ff6f91"], [560, 842, "#b57aff"], [640, 850, "#ffa24a"], [930, 828, "#ff6f91"]].forEach(([x, y, c]) => { b += `<g transform="translate(${x} ${y})">${[[-30, -50], [0, -72], [28, -44]].map(([dx, dy]) => `<path d="M0 0 Q${dx * 0.3} ${dy * 0.4} ${dx} ${dy}" fill="none" stroke="${K.INK}" stroke-width="18" stroke-linecap="round"/><path d="M0 0 Q${dx * 0.3} ${dy * 0.4} ${dx} ${dy}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`).join("")}</g>`; });
            // down the wall of the trench: layers of rock, ledges with glowing weed and crystals, a fallen column
            for (let i = 0; i < 11; i++) { const y = 990 + i * 96 + R() * 30; b += `<path d="M-500 ${f(y)} Q${f(-100 + R() * 200)} ${f(y - 34 + R() * 30)} ${f(300 + R() * 150)} ${f(y + R() * 30)} T${f(930 - i * 24 - R() * 60)} ${f(y + 6)}" fill="none" stroke="${i % 2 ? "#4d9a96" : "#031019"}" stroke-width="${f(4 + R() * 6)}" opacity="${i % 2 ? 0.28 : 0.5}" stroke-linecap="round"/>`; }
            [[760, 1190, "#7dffd4"], [610, 1380, "#c49bff"], [790, 1560, "#7ae9ff"], [520, 1690, "#ff9ad0"], [880, 1075, "#7ae9ff"], [330, 1500, "#7dffd4"]].forEach(([x, y, c], i) => {
                b += glow(D, "cr" + i, x, y - 30, 130, c, 0.5) + `<path d="M${x - 96} ${y + 8} Q${x} ${y - 22} ${x + 92} ${y + 4} L${x + 60} ${y + 34} H${x - 66}Z" fill="#12404c" ${st(5)}/>`;
                b += [[-34, -52, 15], [-4, -88, 19], [30, -60, 14], [54, -34, 10]].map(([dx, dy, w]) => `<path d="M${x + dx - w} ${y - 4} L${x + dx - w * 0.5} ${y + dy * 0.8} L${x + dx} ${y + dy} L${x + dx + w * 0.6} ${y + dy * 0.74} L${x + dx + w} ${y - 4}Z" fill="${c}" ${st(3)}/>`).join("");
            });
            // the city's great arch round the place the king comes up, with pearl lamps
            b += `<path d="M900 2100 V1560 C900 1180 1640 1180 1640 1560 V2100 H1570 V1570 C1570 1270 970 1270 970 1570 V2100Z" fill="#14556e" ${st(6)}/>`;
            for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10), x = 1270 + Math.cos(a) * 335, y = 1560 - Math.sin(a) * 255; b += glow(D, "pl" + i, x, y, 34, "#bff6ff", 0.7) + `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="#eafcff" ${st(3)}/>`; }
            [935, 1605].forEach(x => { for (let y = 1620; y < 2000; y += 76) b += `<rect x="${x - 48}" y="${y}" width="96" height="16" rx="5" fill="#2a7d92" ${st(4)}/>`; });
            b += loser(K, info, 340, 820);
            const front = `<g data-k="thief" style="opacity:0">${Bosses.inner("atlantis")}</g>` + page(K, D, info.page, info.loser.color) +
                `<g data-k="streak" style="opacity:0"><path d="M-900 0 L-120 -26 L-120 26Z" fill="${D.lin("str", [[0, "#bff6ff", 0], [1, "#ffffff", 0.9]], 0, 0, 1, 0)}"/></g>` + trident(K);
            return { back: b, front };
        },
        frame(t, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 295, 500);
            s.set("rays", `translate(${(Math.sin(t * 0.8) * 40).toFixed(1)} 0)`);
            const free = seg(t, ...PAGE_AT);
            let [px, py] = bez([390, 610], [470, 360], [690, 450], free);
            px += Math.sin(t * 2.2) * 14 * free; py += Math.cos(t * 2.9) * 12 * free;
            if (t > 2.8 && t < 5) s.say("…but something far below wants it more.");
            // the throw: from off the top corner into the page
            const hit = [690, 455], from = [1900, -190], ang = Math.atan2(hit[1] - from[1], hit[0] - from[0]) * 180 / Math.PI;
            const thrown = seg(t, 3.45, 3.8, x => x * x);
            if (t > 3.0 && !s.once("glint")) { s.emit("sparkle", 6, [1330, 90]); s.tone({ f: 1760, f2: 2200, type: "sine", d: 0.35, v: 0.05 }); }
            if (t > 3.45 && !s.once("whoosh")) s.tone({ f: 260, f2: 1500, type: "sawtooth", d: 0.34, v: 0.04 });
            const drag = seg(t, 4.5, 6.5), way = [hit, [1360, 330], [1270, 1470]];
            let tx = lerp(from[0], hit[0], thrown), ty = lerp(from[1], hit[1], thrown), ta = ang;
            if (t >= 3.8) {
                const quiver = Math.sin(t * 60) * 7 * (1 - seg(t, 3.8, 4.4));
                tx = hit[0] - 30; ty = hit[1] + 14; ta = ang + quiver;
                if (t >= 4.5) {
                    const [x, y] = bez(way[0], way[1], way[2], drag), [nx, ny] = bez(way[0], way[1], way[2], Math.min(1, drag + 0.02)), [ox, oy] = bez(way[0], way[1], way[2], Math.max(0, drag - 0.02));
                    tx = x; ty = y;
                    // it wheels round to dive head first
                    const head = Math.atan2(ny - oy, nx - ox) * 180 / Math.PI, wheel = seg(t, 4.5, 4.95);
                    ta = lerp(ang - 360, head, wheel);
                    if (Math.random() < 0.8) s.emit("bubble", 1, [x + rnd(-40, 40), y + rnd(-40, 40)]);
                }
            }
            s.set("tri", `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${ta.toFixed(1)}) scale(${lerp(1, 0.9, drag).toFixed(3)})`);
            s.setStyle("tri", "opacity", t > 3.45 && t < 6.75 ? 1 : 0);
            s.set("streak", `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${ang.toFixed(1)})`);
            s.setStyle("streak", "opacity", t > 3.45 && t < 4.15 ? 1 - seg(t, 3.8, 4.15) : 0);
            if (t < 4.5) { if (t >= 3.8) { px = hit[0] - 40; py = hit[1] + 18; } placePage(s, px, py, lerp(0.2, 1, free), Math.sin(t * 2.4) * 9 + (t >= 3.8 ? -26 : 0), seg(t, 0.7, 0.9)); }
            else if (t < 6.75) { const [x, y] = bez(way[0], way[1], way[2], drag); placePage(s, x - 8, y - 6, lerp(1, 0.75, drag), t * 240, 1); }
            if (t > 3.8 && !s.once("impact")) {
                s.shake(22); s.flash("#d6fbff", 0.75); s.emit("ring", 3, hit); s.emit("bubble", 55, hit); s.emit("sparkle", 22, hit);
                s.tone({ f: 1250, f2: 620, type: "triangle", d: 0.7, v: 0.12 }); s.tone({ f: 1880, f2: 930, type: "sine", d: 0.9, v: 0.05 }); s.tone({ f: 90, f2: 40, type: "sine", d: 0.5, v: 0.22 });
            }
            if (t > 4.5 && !s.once("yank")) s.tone({ f: 520, f2: 70, type: "sawtooth", d: 1.7, v: 0.05 });
            // down there: the city wakes and its king comes up to meet his prize
            if (t > 5.3 && t < 7.3) s.say("");
            s.setStyle("wins", "opacity", 0.12 + 0.88 * seg(t, 6.0, 7.5));
            const rise = seg(t, 6.45, 7.45, x => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(1270, lerp(2150, 1660, rise) + Math.sin(t * 1.9) * 8, 1.95, Math.sin(t * 1.2) * 2));
            s.setStyle("thief", "opacity", t > 6.4 ? 1 : 0);
            if (t >= 6.75) placePage(s, 1030, 1420 + Math.sin(t * 2.2) * 10, lerp(0.75, 1.05, seg(t, 6.75, 7.4)), -12 + Math.sin(t * 1.6) * 5, 1);
            if (t > 6.7 && !s.once("catch")) { s.emit("bubble", 22, [1060, 1470]); s.emit("ring", 2, [1060, 1430]); s.emit("sparkle", 14, [1060, 1400]); s.shake(10); }
            if (t > 7.4 && !s.once("horn")) {
                s.shake(14); s.flash("#8ff6ff", 0.35);
                // a conch horn, two long notes
                s.tone({ f: 146.8, type: "sawtooth", d: 1.15, v: 0.075, a: 0.12, vib: 5 }); s.tone({ f: 220, type: "triangle", d: 1.15, v: 0.06, a: 0.12, vib: 5 });
                s.tone({ t: 1.0, f: 196, type: "sawtooth", d: 1.7, v: 0.085, a: 0.1, vib: 6 }); s.tone({ t: 1.0, f: 293.7, type: "triangle", d: 1.7, v: 0.065, a: 0.1, vib: 6 });
            }
            // the hero: swimming up to the page, thrown back by the strike, then following it down to the lip
            const reach = seg(t, 1.1, 3.0), knock = seg(t, 3.8, 4.4), peek = seg(t, 5.4, 6.4);
            const hx = lerp(lerp(lerp(950, 845, reach), 1000, knock), 900, peek), hy = lerp(lerp(lerp(800, 660, reach), 770, knock), 818, peek);
            s.hero(hx, hy + Math.sin(t * 2.6) * 7 * (1 - peek), 1.1, Math.sin(knock * Math.PI) * 38, t < 4.9 ? -1 : 1);
            if (t < 4.5) look(s, K, lerp(500, 740, seg(t, 0.6, 3.2)), 460, lerp(1.1, 1.02, seg(t, 3.0, 3.6)));
            else { const [x, y] = bez(way[0], way[1], way[2], seg(t, 4.55, 6.7)); look(s, K, lerp(x, 1180, seg(t, 6.2, 7.2)), lerp(Math.max(460, y - 40), 1430, seg(t, 6.3, 7.3)), lerp(1.02, 1.08, seg(t, 6.5, 7.6))); }
            s.tint("#010b16", seg(t, 4.8, 6.2) * 0.3 * (1 - seg(t, 7.3, 7.9)));
            if (Math.random() < 0.45) s.emit("bubble", 1, [rnd(0, 1700), t > 5.5 ? 1900 : 920]);
        }
    });

    // =============================================================================================
    // The Sunken Dunes: the worm
    // =============================================================================================
    SCENES.dunes = (K, info) => ({
        build: (D, R) => {
            const { glow, hills, palm, st, f } = K;
            let b = glow(D, "sun", 1240, 230, 360, "#fff1b0", 0.9) + `<circle cx="1240" cy="230" r="96" fill="#fff6c8"/>`;
            b += `<path d="M70 640 L290 350 L510 640Z M390 640 L540 440 L690 640Z" fill="#c9823f" ${st(5)}/><path d="M290 350 L510 640 L330 640Z M540 440 L690 640 L564 640Z" fill="#a8642c" opacity=".8"/>`;
            b += hills(630, 40, "#e3a95e", 41, 1.3) + hills(700, 26, "#d6964c", 42, 1.1) + palm(1420, 720, 0.9, -1) + palm(1500, 735, 0.65);
            b += `<g transform="translate(1180 730) rotate(8)"><path d="M-30 40 V-120 L0 -146 L30 -120 V40Z" fill="#b87a3e" ${st(5)}/>${[-96, -66, -36, -6].map(y => `<path d="M-14 ${y} h28 M-8 ${y + 12} h16" stroke="#7a4a1c" stroke-width="4"/>`).join("")}</g>`;
            b += hills(760, 12, "#eab56c", 43, 1.5);
            b += loser(K, info, 320, 830);
            // the sand turning under the page
            b += `<g data-k="swirl" style="opacity:0"><g transform="translate(700 840)"><g data-k="funnel"><ellipse rx="250" ry="62" fill="${D.rad("fun", [[0, "#3a1c08"], [0.45, "#8a5222"], [1, "#d6964c", 0]])}"/></g>` +
                [[270, 66], [205, 50], [140, 34], [82, 20]].map(([rx, ry], i) => `<ellipse data-k="rg${i}" rx="${rx}" ry="${ry}" fill="none" stroke="${i % 2 ? "#fbe0a8" : "#9a6026"}" stroke-width="${9 - i}" stroke-dasharray="${90 - i * 16} ${46 - i * 7}" stroke-linecap="round"/>`).join("") + `</g></g>`;
            const under = page(K, D, info.page, info.loser.color) + `<g data-k="thief" style="opacity:0">${Bosses.inner("dunes")}</g>` +
                `<g data-k="mound" style="opacity:0"><path d="M-110 20 Q-60 -58 0 -50 Q66 -60 112 20Z" fill="#d6964c" ${st(5)}/><path d="M-56 -22 Q0 -48 60 -20" fill="none" stroke="#fbe0a8" stroke-width="6" stroke-linecap="round"/></g>`;
            let fore = `<g data-k="pit" style="opacity:0"><g transform="translate(1130 866)"><g data-k="pitIn"><ellipse rx="300" ry="66" fill="#2a1206" ${st(7)}/><ellipse rx="220" ry="40" fill="#120602"/></g></g></g>`;
            fore += `<path d="M-300 884 Q100 856 440 888 Q620 904 760 890 L800 1200 H-300Z" fill="#c9843c" ${st(6)}/><path d="M1500 892 Q1660 862 1900 884 V1200 H1420Z" fill="#c9843c" ${st(6)}/>`;
            for (let i = 0; i < 26; i++) fore += `<path d="M${f(-60 + R() * 1750)} ${f(912 + R() * 120)} q34 -9 68 2" fill="none" stroke="#a8682a" stroke-width="4" stroke-linecap="round"/>`;
            return { back: b, under, front: `<g data-k="fore">${fore}</g>` };
        },
        frame(t, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 275, 510);
            const drop = seg(t, ...PAGE_AT);
            let [px, py] = bez([370, 620], [560, 300], [700, 826], drop);
            if (t > 2.0 && !s.once("set")) s.emit("sandpuff", 8, [700, 852]);
            if (t > 2.7 && t < 4.8) s.say("…but the sand under it starts to turn.");
            const spin = seg(t, 2.7, 3.5);
            s.setStyle("swirl", "opacity", spin * (1 - seg(t, 5.2, 5.9)));
            s.set("funnel", `scale(${lerp(0.3, 1, seg(t, 2.8, 4.6)).toFixed(3)})`);
            const turn = Math.max(0, t - 2.7);
            for (let i = 0; i < 4; i++) s.attr("rg" + i, "stroke-dashoffset", (-(turn * turn * 150 + turn * 80) * (1 + i * 0.25)).toFixed(0));
            // a back circling under the sand, closing in
            const circ = seg(t, 3.0, 4.75, x => x * x), a = circ * Math.PI * 5.2;
            s.set("mound", `translate(${(700 + Math.cos(a) * lerp(420, 150, circ)).toFixed(1)} ${(848 + Math.sin(a) * lerp(60, 26, circ)).toFixed(1)}) scale(${(Math.sin(a) < 0 ? 0.72 : 0.95).toFixed(2)})`);
            s.setStyle("mound", "opacity", t > 3.0 && t < 4.8 ? 1 : 0);
            if (t > 3.0 && t < 4.75) { s.shake(1 + circ * 6); if (!s.once("rum" + Math.floor(t * 4))) { s.tone({ f: 46 + circ * 26, f2: 38, type: "sine", d: 0.34, v: 0.14 }); s.emit("sandpuff", 3, [700 + Math.cos(a) * 280, 856]); } }
            const sink = seg(t, 3.4, 4.8);
            if (t < 4.8) placePage(s, px + Math.cos(turn * 6) * 30 * sink, py + sink * 18, lerp(0.2, 1, drop) * (1 - sink * 0.2), (drop < 1 ? Math.sin(t * 4) * 20 : 12) + turn * turn * 34 * sink, seg(t, 0.7, 0.9));
            else if (t < 5.4) { const up = seg(t, 4.8, 5.25, x => 1 - (1 - x) * (1 - x)); placePage(s, 700, lerp(830, 190, up) + seg(t, 5.22, 5.4) * 150, 0.82 * (1 - seg(t, 5.24, 5.4)), (t - 4.8) * 900, 1); }
            // the worm: straight up under the page, a gulp, then over in an arc and back under
            if (t > 4.8 && !s.once("boom")) {
                s.shake(28); s.flash("#ffe3a8", 0.65); s.emit("sandpuff", 80, [700, 850]); s.emit("ring", 3, [700, 860]); s.emit("dust", 40, [700, 850]);
                s.tone({ f: 118, f2: 46, type: "sawtooth", d: 1.5, v: 0.14, vib: 7 }); s.tone({ f: 176, f2: 70, type: "square", d: 1.2, v: 0.05, vib: 11 }); s.tone({ f: 55, f2: 30, type: "sine", d: 1.4, v: 0.24 });
            }
            if (t > 5.38 && !s.once("gulp")) { s.tone({ f: 300, f2: 80, type: "sine", d: 0.22, v: 0.2 }); s.tone({ t: 0.16, f: 90, f2: 220, type: "sine", d: 0.18, v: 0.14 }); s.shake(9); }
            let wx = 700, wy = 1500, ws = 2.3, wr = 0, on = false;
            if (t >= 4.8 && t < 5.7) { on = true; wy = lerp(1500, 800, seg(t, 4.8, 5.32, x => 1 - Math.pow(1 - x, 3))); wr = Math.sin(t * 14) * 2.5; }
            else if (t >= 5.7 && t < 6.75) { on = true; const k = seg(t, 5.7, 6.75, x => x); const [x, y] = bez([700, 800], [980, 190], [1180, 1500], k); wx = x; wy = y; wr = lerp(0, 112, k); ws = lerp(2.3, 2, k); }
            else if (t >= 7.35) { on = true; wx = 1130; ws = lerp(1.5, 2.25, seg(t, 7.35, 7.95)); wy = lerp(1480, 930, seg(t, 7.35, 7.95, x => 1 - Math.pow(1 - x, 3))) + Math.sin(t * 2.4) * 8; wr = Math.sin(t * 1.7) * 3; }
            s.set("thief", bossAt(wx, wy, ws, wr));
            s.setStyle("thief", "opacity", on ? 1 : 0);
            if (t > 6.5 && !s.once("dive")) { s.emit("sandpuff", 70, [1130, 860]); s.emit("ring", 2, [1130, 866]); s.shake(18); s.tone({ f: 60, f2: 28, type: "sine", d: 0.9, v: 0.22 }); }
            s.setStyle("pit", "opacity", t > 6.6 ? 1 : 0);
            s.set("pitIn", `scale(${seg(t, 6.6, 7.2).toFixed(3)})`);
            if (t > 5.9 && t < 7.4) s.say("");
            if (t > 7.4 && !s.once("rise")) { s.shake(20); s.flash("#ffb86b", 0.35); s.emit("sandpuff", 50, [1130, 870]); s.tone({ f: 92, f2: 52, type: "sawtooth", d: 1.8, v: 0.13, vib: 9 }); s.tone({ t: 0.1, f: 138, f2: 64, type: "square", d: 1.4, v: 0.045, vib: 13 }); }
            // the page's corner, still sticking out of its smile
            if (t >= 7.95) placePage(s, 960, 700 + Math.sin(t * 2.4) * 8, 0.8 * seg(t, 7.95, 8.2), -34, 1);
            // the hero: strolls over to pick it up, and thinks again
            const walk = seg(t, 1.6, 2.7), hopk = seg(t, 3.05, 3.55), flung = seg(t, 4.8, 5.4), shock = seg(t, 7.4, 7.65);
            const hx = lerp(lerp(lerp(1130, 915, walk), 1030, hopk), 1260, flung) + shock * 190;
            const hy = 872 - Math.sin(hopk * Math.PI) * 80 - Math.sin(flung * Math.PI) * 190 - Math.sin(shock * Math.PI) * 130 - (walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 11)) * 12 : 0);
            s.hero(hx, hy, 1.15, flung > 0 && flung < 1 ? flung * 360 : 0, -1);
            s.shadow(hx, 874, 1.1, 0.22);
            if (t < 4.7) look(s, K, lerp(500, 760, seg(t, 0.6, 3)), lerp(450, 560, seg(t, 2.8, 4.6)), lerp(1.06, 1.2, seg(t, 2.8, 4.6)));
            else if (t < 7.3) look(s, K, lerp(760, 1110, seg(t, 5.7, 6.7)), lerp(560, 440, seg(t, 4.7, 5.2)) + seg(t, 6.1, 6.8) * 160, lerp(1.2, 1.05, seg(t, 4.7, 5.1)));
            else look(s, K, 1090, 510, lerp(1.2, 1.03, seg(t, 7.4, 8.1)));
            if (Math.random() < 0.35) s.emit("sand", 1, [-30, rnd(420, 900)]);
        }
    });

    // =============================================================================================
    // The Lava Cave: the hand of black glass
    // =============================================================================================
    const finger = (K, i, x, len) => `<g transform="translate(${x} -70)"><g data-k="fg${i}"><path d="M-27 14 L-31 ${-len * 0.52} L-20 ${-len * 0.62} L-24 ${-len * 0.9} L0 ${-len - 28} L22 ${-len * 0.9} L18 ${-len * 0.62} L30 ${-len * 0.5} L27 14Z" fill="#2a1c26" ${K.st(6)}/>` +
        `<path d="M-14 ${-len * 0.9} L0 ${-len - 14} L-2 ${-len * 0.66}Z M-22 ${-len * 0.45} L-4 ${-len * 0.5} L-16 -4Z" fill="#6a4a6a" opacity=".85"/><path d="M-22 ${-len * 0.56} L4 ${-len * 0.5} L24 ${-len * 0.57} M-4 -2 L8 ${-len * 0.28} L-2 ${-len * 0.5}" fill="none" stroke="#ff8a2a" stroke-width="6" stroke-linecap="round"/></g></g>`;
    SCENES.cave = (K, info) => ({
        build: (D, R) => {
            const { glow, hills, st, f } = K;
            let b = glow(D, "mouth", 820, 170, 380, "#ff8a2a", 0.7);
            b += `<path d="M150 720 L650 190 Q720 150 760 196 Q820 160 880 194 Q930 150 990 188 L1480 720Z" fill="#5a302c" ${st(6)}/>`;
            b += `<path d="M760 198 Q770 340 700 470 Q650 590 690 720 M880 196 Q900 320 970 420 Q1030 540 1010 720" fill="none" stroke="#ff7a1f" stroke-width="22" stroke-linecap="round"/><path d="M760 198 Q770 340 700 470 Q650 590 690 720 M880 196 Q900 320 970 420 Q1030 540 1010 720" fill="none" stroke="#ffd04a" stroke-width="8" stroke-linecap="round"/>`;
            b += hills(690, 26, "#43241f", 51, 1.2);
            b += `<path d="M-300 760 Q200 730 700 756 Q1200 780 1900 748 V820 H-300Z" fill="${D.lin("lv", [[0, "#ffd04a"], [1, "#e0400e"]])}" ${st(5)}/>`;
            b += hills(795, 10, "#2f1c1d", 52, 1.4);
            for (let i = 0; i < 20; i++) { const x = -80 + i * 92 + R() * 40, h = 30 + R() * 80; if (x > 520 && x < 920) continue; b += `<path d="M${f(x - 26)} 812 L${f(x - 6)} ${f(812 - h)} L${f(x + 8)} ${f(812 - h * 0.7)} L${f(x + 30)} 812Z" fill="#241418" ${st(4)}/>`; }
            b += loser(K, info, 300, 850);
            const crack = ["M720 868 L640 846 L586 862 L500 838 L430 856", "M720 868 L810 892 L866 874 L950 900 L1050 882 L1120 904", "M720 868 L700 832 L728 806 L706 792", "M720 868 L668 900 L690 930 L620 962", "M720 868 L790 842 L846 850 L900 818", "M720 868 L748 912 L730 950 L764 996"];
            b += `<g data-k="cracks">${glow(D, "crg", 720, 868, 330, "#ff8a2a", 0.65, "crglow")}${crack.map((d, i) => `<path data-k="cr${i}" d="${d}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" fill="none" stroke="#ff6a1f" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path data-k="crc${i}" d="${d}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" fill="none" stroke="#ffe27a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>`;
            b += `<g data-k="pit" style="opacity:0"><g transform="translate(720 872)"><g data-k="pitIn"><ellipse rx="270" ry="58" fill="#ff6a1f" ${st(7)}/><ellipse rx="214" ry="40" fill="#ffd04a"/><ellipse rx="130" ry="22" fill="#fff0a8"/></g></g></g>`;
            const hand = `<g data-k="hand" style="opacity:0"><path d="M-70 460 L-96 200 L-70 120 L-92 40 L-100 -40 L-70 -86 L74 -86 L106 -30 L88 60 L68 130 L96 220 L78 460Z" fill="#2a1c26" ${st(7)}/>` +
                `<path d="M-70 -70 L-20 -40 L-50 60 L-86 20Z M30 100 L60 200 L10 300Z" fill="#6a4a6a" opacity=".8"/><path d="M-60 330 L-20 220 L-44 130 L4 60 L-16 -12 L30 -60 M4 60 L56 22 L86 -30 M-20 220 L40 180" fill="none" stroke="#ff8a2a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
                finger(K, 0, -74, 128) + finger(K, 1, -24, 176) + finger(K, 2, 30, 184) + finger(K, 3, 80, 134) +
                `<g transform="translate(-96 -6)"><g data-k="fg4"><path d="M0 24 L-58 -6 L-76 -52 L-62 -108 L-36 -60 L-22 -36 L14 -28Z" fill="#2a1c26" ${st(6)}/><path d="M-56 -40 L-30 -26 L2 -4" fill="none" stroke="#ff8a2a" stroke-width="6" stroke-linecap="round"/></g></g></g>`;
            const under = page(K, D, info.page, info.loser.color) + hand + `<g data-k="thief" style="opacity:0">${Bosses.inner("cave")}</g>`;
            let fore = `<path d="M-300 904 Q60 880 330 912 Q480 930 560 918 L600 1200 H-300Z M880 928 Q1080 940 1300 906 Q1600 876 1900 900 V1200 H840Z" fill="#1d1013" ${st(6)}/><path d="M560 918 Q720 944 880 928 L840 1200 H600Z" fill="#1d1013" ${st(6)}/>`;
            for (let i = 0; i < 16; i++) { const x = -40 + R() * 1700; fore += `<path d="M${f(x)} ${f(938 + R() * 90)} l${f(20 + R() * 30)} ${f(-6 + R() * 14)} l${f(16 + R() * 26)} ${f(-8 + R() * 14)}" fill="none" stroke="#ff6a1f" stroke-width="4" stroke-linecap="round" opacity=".8"/>`; }
            return { back: b, under, front: `<g>${fore}</g>` };
        },
        frame(t, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 255, 530);
            const drop = seg(t, ...PAGE_AT);
            const [px, py] = bez([350, 640], [540, 320], [720, 826], drop);
            if (t > 2.0 && !s.once("set")) s.emit("dust", 8, [720, 862]);
            if (t > 2.7 && t < 4.7) s.say("…and the ground splits open.");
            for (let i = 0; i < 6; i++) { const k = seg(t, 2.75 + i * 0.2, 3.65 + i * 0.2); s.attr("cr" + i, "stroke-dashoffset", (100 - k * 100).toFixed(1)); s.attr("crc" + i, "stroke-dashoffset", (100 - k * 100).toFixed(1)); if (k > 0 && !s.once("snap" + i)) { s.shake(5 + i); s.tone({ f: 210 - i * 18, f2: 60, type: "square", d: 0.09, v: 0.08 }); s.emit("ember", 7, [720, 866]); } }
            s.setStyle("crglow", "opacity", seg(t, 2.8, 4.3) * (0.8 + Math.sin(t * 13) * 0.2));
            if (t > 3.2 && t < 4.35) s.shake(2 + seg(t, 3.2, 4.35) * 7);
            // the page is blown up into the air; the hand follows it, closes, and takes it down
            const up = seg(t, 4.4, 5.05, x => 1 - Math.pow(1 - x, 2)), grab = seg(t, 5.15, 5.45, x => x * x), down = seg(t, 5.95, 6.7, x => x * x * x);
            const wrist = lerp(lerp(1400, 700, seg(t, 4.55, 5.2, x => 1 - Math.pow(1 - x, 3))), 1420, down);
            s.set("hand", `translate(${(720 + Math.sin(t * 31) * 5 * grab * (1 - down)).toFixed(1)} ${wrist.toFixed(1)}) scale(1.12)`);
            s.setStyle("hand", "opacity", t > 4.5 && t < 6.75 ? 1 : 0);
            const close = [34, 20, -20, -34], open = [-32, -12, 12, 32];
            for (let i = 0; i < 4; i++) s.set("fg" + i, `rotate(${lerp(open[i], close[i], grab).toFixed(1)})`);
            s.set("fg4", `rotate(${lerp(-26, 62, grab).toFixed(1)})`);
            if (t < 4.4) placePage(s, px, py, lerp(0.2, 1, drop), drop < 1 ? Math.sin(t * 4) * 20 : -6 + (t > 3 ? Math.sin(t * 40) * 3 : 0), seg(t, 0.7, 0.9));
            else if (t < 5.4) placePage(s, 720, lerp(826, 450, up), 0.95, Math.sin((t - 4.4) * 9) * 26, 1);
            else if (t < 6.75) placePage(s, 720, wrist - 250, lerp(0.95, 0.7, grab), -8, 1);
            if (t > 4.4 && !s.once("erupt")) {
                s.shake(28); s.flash("#ffb04a", 0.75); s.emit("ember", 90, [720, 862]); s.emit("ring", 3, [720, 868]); s.emit("smoke", 20, [720, 860]);
                s.tone({ f: 62, f2: 31, type: "sawtooth", d: 1.4, v: 0.18, vib: 6 }); s.tone({ f: 330, f2: 70, type: "square", d: 0.5, v: 0.08 });
            }
            if (t > 5.4 && !s.once("clench")) { s.shake(13); s.emit("spark", 30, [720, 450]); s.tone({ f: 140, f2: 52, type: "square", d: 0.28, v: 0.14 }); s.tone({ f: 1050, f2: 280, type: "triangle", d: 0.2, v: 0.07 }); }
            if (t > 6.5 && !s.once("splash")) { s.shake(18); s.emit("ember", 70, [720, 868]); s.emit("ring", 2, [720, 872]); s.emit("smoke", 14, [720, 850]); s.tone({ f: 48, f2: 26, type: "sine", d: 1.1, v: 0.24 }); }
            s.setStyle("pit", "opacity", t > 4.4 ? 1 : 0);
            s.set("pitIn", `scale(${(seg(t, 4.4, 4.6) * lerp(0.72, 1.16, seg(t, 6.7, 7.4)) * (1 + Math.sin(t * 9) * 0.015)).toFixed(3)})`);
            if (t > 5.9 && t < 7.4) s.say("");
            const rise = seg(t, 7.35, 8.0, x => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(720, lerp(1520, 912, rise) + Math.sin(t * 2.2) * 6, lerp(1.7, 2.3, rise), Math.sin(t * 1.5) * 2));
            s.setStyle("thief", "opacity", t >= 7.35 ? 1 : 0);
            if (t >= 7.95) placePage(s, 475, 600 + Math.sin(t * 2.2) * 8, 0.95 * seg(t, 7.95, 8.2), -16, 1);
            if (t > 7.4 && !s.once("roar")) {
                s.shake(26); s.flash("#ff6a1f", 0.5); s.emit("ember", 60, [720, 840]);
                s.tone({ f: 98, f2: 49, type: "sawtooth", d: 2.0, v: 0.16, vib: 8 }); s.tone({ f: 147, f2: 70, type: "sawtooth", d: 1.7, v: 0.08, vib: 12 }); s.tone({ t: 0.05, f: 440, f2: 130, type: "square", d: 0.9, v: 0.035, vib: 22 });
            }
            const walk = seg(t, 1.6, 2.8), back = seg(t, 3.15, 3.65), flung = seg(t, 4.4, 5.1), shock = seg(t, 7.4, 7.65);
            const hx = lerp(lerp(lerp(1160, 945, walk), 1060, back), 1140, flung) + shock * 90;
            const hy = 878 - Math.sin(back * Math.PI) * 70 - Math.sin(flung * Math.PI) * 170 - Math.sin(shock * Math.PI) * 80 - (walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 11)) * 12 : 0);
            s.hero(hx, hy, 1.15, flung > 0 && flung < 1 ? flung * 360 : 0, -1);
            s.shadow(hx, 880, 1.1, 0.25);
            if (t < 4.35) look(s, K, lerp(480, 760, seg(t, 0.6, 3)), lerp(450, 580, seg(t, 2.8, 4.2)), lerp(1.06, 1.24, seg(t, 2.8, 4.3)));
            else if (t < 7.35) look(s, K, 760, lerp(580, 440, seg(t, 4.35, 4.8)) + seg(t, 5.95, 6.7) * 140, lerp(1.24, 1.08, seg(t, 4.35, 4.7)) + seg(t, 6.8, 7.3) * 0.2);
            else look(s, K, 760, 500, lerp(1.28, 1.02, seg(t, 7.4, 8.1)));
            if (Math.random() < 0.45) s.emit("ember", 1, [rnd(0, 1600), 790]);
        }
    });

    return { play, WORLDS: Object.keys(SCENES) };
})();
