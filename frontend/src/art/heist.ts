// The page thefts. Beating the boss of a world that hides a secret world doesn't win its page: as the boss lets go,
// something else takes it, and the secret world is where it went. Each theft is its own scene:
//
//   The Great Hollow   a swarm of little squirrels mobs the page, carries it off and up into the oldest oak; two eyes
//                      open in the knothole and the Giant Squirrel leans out holding it
//   Atlantis           a golden trident streaks through the sea, spears the page and drags it down a trench to a
//                      drowned city, where its king rises
//   The Sunken Dunes   the sand under the page starts to turn; the Sandworm erupts, swallows it whole and dives
//   The Lava Cave      the ground splits and a hand of black glass bursts up, closes on the page and pulls it under
//   Neon Overdrive     the arcade's machines feed the beaten Glitch until it bursts out supercharged and tears the
//                      page out of the hero's hands (Heist.play(c, "overdrive", "arcade", look): campaign.js REMIX)
//
//   Heist.play(c, secretWorld, parentWorld, look)    c comes from FX.cinematic (skippable)
//
// The scenes run on the arrival scenes' player (travel.js: Travel.perform, with its camera and particles), which must
// be loaded first.
export const Heist = (() => {
    // each theft's sky: the parent world's, turning into the secret world's when the thief shows itself
    const SKIES = {
        hollow: [["#ff9f5c", "#ffe0b4"], ["#3a1e12", "#a85a22"]],
        atlantis: [["#2a93d6", "#0a3a6a"], ["#06304f", "#010a18"]],
        dunes: [["#ff8f45", "#ffdd9c"], ["#5a2430", "#e0803a"]],
        cave: [["#7a2a24", "#ff9a52"], ["#140605", "#7a1e0a"]],
        overdrive: [["#1a0638", "#c8205e"], ["#10010a", "#8a0a22"]]
    };
    const TITLES = { hollow: "The Great Hollow", atlantis: "Atlantis", dunes: "The Sunken Dunes", cave: "The Lava Cave" };
    const T = 10.5;
    const PAGE_AT = [0.7, 2.0];          // when the beaten boss's page floats free

    function play(c, secret, parent, look) {
        const K = Travel.kit, world = (id) => (Worlds.byId[id] ? Worlds.byId[id].name : id);
        const info = { loser: Bosses.info(parent), thief: Bosses.info(secret), parent, secret, page: world(parent), title: Worlds.byId[secret] ? Worlds.byId[secret].name : TITLES[secret] };
        const scene = SCENES[secret](K, info);
        const was = Worlds.covered;                                      // (already so, behind the Atlas)
        const rest = setTimeout(() => Worlds.cover(true), 700);          // (the page's world behind needn't draw meanwhile)
        c.cleanup(() => { clearTimeout(rest); Worlds.cover(was); });
        const inner = scene.frame;
        scene.T = scene.T || T;
        scene.cue = "scene/reveal-" + secret;               // its own soundtrack, timed to the picture
        scene.backdrop = backdrop(secret, parent);
        scene.skyAt = (t) => K.seg(t, 5.6, 7.6);
        scene.frame = (t: number, s) => {
            if (!scene.ownLines) {
                if (t > 0.4 && t < 2.6) s.say(`${info.loser.name} lets go of the ${info.page} page…`);
                if (t > 7.5) s.say(`${info.thief.name} has the ${info.page} page now.`);
            }
            inner(t, s);
        };
        return Travel.perform(c, scene, { id: "heist-" + secret, from: SKIES[secret][0], to: SKIES[secret][1], look, seed: 90 + Object.keys(SCENES).indexOf(secret),
            kicker: scene.kicker || "A Secret World Has Opened", title: info.title });
    }

    // ---- the paintings behind: the parent world's own scene, then the secret world's (without its boss, who is acting
    // in front of it). Atlantis is dived down to; the others change as the sky does. ----
    function backdrop(secret, parent) {
        return host => {
            const w = innerWidth, h = innerHeight, d = 1;                  // (two soft paintings: one pixel per CSS pixel is enough)
            const spare = document.createElement("canvas").getContext("2d");
            const input = { px: 0, py: 0, W: w, H: h, scroll: 0 };
            const paint = (id, opts) => {
                try {
                    const world = Worlds.byId[id], cv = document.createElement("canvas"), g = cv.getContext("2d");
                    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
                    const scene = (world as any).scene(w, h, { ...opts, theme: world.modes.includes(opts.theme) ? opts.theme : world.modes[0] });
                    host.appendChild(cv);
                    // redrawn thirty times a second at most (the camera still moves it every frame)
                    const p = { cv, t: 0, owed: 1, step(dt: number) { this.t += dt; this.owed += dt; if (this.owed < 0.031) return; g.setTransform(d, 0, 0, d, 0, 0); scene.draw(g, this.t, Math.min(0.1, this.owed), input); this.owed = 0; } };
                    // warmed up into a spare pixel, so the first frame isn't empty and nothing is painted for it
                    for (let i = 0, t0 = performance.now(); i < 24 && performance.now() - t0 < 12; i++) { p.t += 0.05; scene.draw(spare, p.t, 0.05, input); }
                    p.step(0.05);
                    return p;
                } catch (err) { console.error("heist backdrop", id, err); return null; }
            };
            const from = paint(parent, { theme: Settings.get("theme") }), to = paint(secret, { theme: "dark", bare: true });
            const dive = secret === "atlantis";
            let masked: boolean = null;
            if (dive) host.style.background = "#0a3358";                     // (the deep water between the two paintings)
            const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
            return {
                draw(t, dt: number, cam, sky) {
                    const k = dive ? clamp((cam.y - 520) / 860, 0, 1) : clamp(sky, 0, 1);
                    // the backdrop follows the camera at a distance
                    const s = 1.1 + (cam.z - 1) * 0.5, room = (s - 1) / 2;
                    const x = clamp(-(cam.x - 800) / 1600 * 0.4, -room, room) * w, y = clamp(-(cam.y - (dive && cam.y > 900 ? 1430 : 480)) / 900 * 0.3, -room, room) * h;
                    const move = (p, down: number) => { p.cv.style.transform = `translate(${x.toFixed(1)}px, ${(y + down * h).toFixed(1)}px) scale(${s.toFixed(4)})`; };
                    if (from && k < 1) { from.step(dt); move(from, dive ? -k * 0.6 : 0); }
                    if (from) from.cv.style.visibility = k < 1 || !to ? "visible" : "hidden";
                    if (!to) return;
                    to.cv.style.visibility = k > 0 ? "visible" : "hidden";
                    if (k <= 0) return;
                    to.step(dt);
                    move(to, dive ? (1 - k) * 0.35 : 0);
                    to.cv.style.opacity = String(dive ? clamp(k * 1.6, 0, 1) : k);
                    // (while the dive goes on, the two paintings' edges melt into the water between them)
                    const soft = dive && k < 1;
                    if (soft !== masked) { masked = soft; to.cv.style.maskImage = soft ? "linear-gradient(transparent, #000 30%)" : "none"; if (from) from.cv.style.maskImage = soft ? "linear-gradient(#000 62%, transparent)" : "none"; }
                }
            };
        };
    }

    // ---- painted foreground ----
    // a mass of ground or rock in the paintings' manner: shaded from top to bottom, with strata, pebbles, a lit rim
    function bank(D, K, R: () => number, id: string, d: string, [top, mid, low], rim: string, { box = [-500, 700, 2600, 600], stones = 60, strata = 9, line = 5, edge = null } = {}) {
        const [x0, y0, w, h] = box, f = K.f;
        D.raw(`<clipPath id="heist-${id}"><path d="${d}"/></clipPath>`);
        let s = `<path d="${d}" fill="${D.lin(id, [[0, top], [0.28, mid], [1, low]])}"/><g clip-path="url(#heist-${id})">`;
        for (let i = 0; i < strata; i++) {
            const y = y0 + (i + R() * 0.7) / strata * h * 0.75;
            let p = `M${x0} ${f(y)}`;
            for (let x = x0 + 160; x <= x0 + w; x += 160) p += ` Q${f(x - 80)} ${f(y - 16 + R() * 32)} ${x} ${f(y - 6 + R() * 12)}`;
            s += `<path d="${p}" fill="none" stroke="${low}" stroke-width="${f(3 + R() * 5)}" opacity=".45"/><path d="${p}" transform="translate(0 5)" fill="none" stroke="${rim}" stroke-width="2" opacity=".28"/>`;
        }
        for (let i = 0; i < stones; i++) {
            const x = x0 + R() * w, y = y0 + R() * R() * h * 0.8, r = 3 + R() * R() * 15;
            s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.55)}" fill="${low}" opacity=".6"/><ellipse cx="${f(x - r * 0.25)}" cy="${f(y - r * 0.2)}" rx="${f(r * 0.55)}" ry="${f(r * 0.24)}" fill="${rim}" opacity=".5"/>`;
        }
        s += `<path d="${d}" transform="translate(0 7)" fill="none" stroke="${rim}" stroke-width="6" opacity=".75"/></g>`;
        return s + `<path d="${d}" fill="none" stroke="${edge || K.INK}" stroke-width="${line}" stroke-linejoin="round"/>`;
    }
    // the outline of rolling ground along y
    function ridge(y: number, amp: number, seed: number, bottom = 1300) {
        let d = "";
        for (let x = -500; x <= 2100; x += 50) d += `${x === -500 ? "M" : "L"}${x} ${(y + Math.sin(x / 210 + seed) * amp + Math.sin(x / 71 + seed * 2) * amp * 0.35).toFixed(1)} `;
        return d + `L2100 ${bottom} L-500 ${bottom}Z`;
    }

    // ---- shared pieces ----
    // the page of the Everbook: torn parchment with the world's name in its boss's colour, lines and a glow
    function page(K, D, name: string, color) {
        return `<g data-k="page" style="opacity:0"><g data-k="pageIn">${K.glow(D, "pg", 0, 0, 190, "#ffe9a8", 0.85)}` +
            `<path d="M-58 -78 H60 V78 H-58 L-50 62 L-62 48 L-52 30 L-64 10 L-53 -8 L-63 -28 L-52 -46 L-62 -62Z" fill="#fff3d2" ${K.st(5)}/>` +
            `<rect x="-44" y="-66" width="94" height="26" rx="5" fill="${color}" ${K.st(3)}/>` +
            `<text x="3" y="-48" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="${name.length > 11 ? 11.5 : 14}" fill="#fff">${U.esc(name)}</text>` +
            [-24, -10, 4, 18, 32, 46, 60].map((y, i) => `<path d="M-40 ${y} H${[44, 36, 46, 28, 42, 40, 14][i]}" stroke="#a8875a" stroke-width="4" stroke-linecap="round"/>`).join("") +
            K.sparkle(48, -72, 1.1) + K.sparkle(-48, 70, 0.8) + `</g></g>`;
    }
    // a boss's drawing with its feet at (x, y)
    const bossAt = (x: number, y: number, s: number, rot = 0) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)}) translate(-120 -216)`;
    // the beaten boss, slumped and drained of colour, with stars going round its head
    function loser(K, info, x: number, y: number, s = 1.45) {
        return `<ellipse cx="${x}" cy="${y + 8}" rx="${110 * s}" ry="${16 * s}" fill="#000" opacity=".22"/>` +
            `<g data-k="loser" transform="${bossAt(x, y, s, -17)}" style="filter:saturate(.35) brightness(.82)">${Bosses.inner(info.parent)}</g>` +
            `<g data-k="dizzy">${[0, 1, 2].map(i => `<g data-k="dz${i}"><path d="${K.star5(0, 0, 15, 6.5)}" fill="#ffd23f" ${K.st(3)}/></g>`).join("")}</g>`;
    }
    function dizzy(t: number, s, x: number, y: number) {
        for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.09; s.set("dz" + i, `translate(${(x + Math.cos(a) * 90).toFixed(1)} ${(y + Math.sin(a) * 24).toFixed(1)}) rotate(${(t * 90).toFixed(0)})`); }
    }
    const placePage = (s, x: number, y: number, sc = 1, rot = 0, alpha = 1) => {
        s.set("page", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${Math.max(0, sc).toFixed(3)})`);
        s.setStyle("page", "opacity", alpha);
    };
    // the camera: on a wide screen it only leans toward the action; on a phone it follows it
    const look = (s, K, x: number, y: number, z = 1.05) => s.cam(s.span < 900 ? x : K.lerp(800, x, 0.3), y, z, 0);
    // a quadratic path, and its heading in degrees
    const bez = (a: number[], b: number[], c: number[], u: number) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
    // a point along a chain of straight legs, u from 0 to 1, with the leg's angle
    function along(pts: number[][], u: number) {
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

    const SCENES: Record<string, any> = {};

    // =============================================================================================
    // The Great Hollow: the squirrels
    // =============================================================================================
    // a little squirrel running right, its feet at (0, 0)
    const squirrel = (K, i: number) => {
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
        build: (D, R: () => number) => {
            const { glow, st, f } = K;
            const trunk = "M900 900 C990 780 1010 600 990 420 C975 270 960 160 900 20 L1420 20 C1350 170 1330 300 1320 430 C1305 620 1340 780 1440 900Z";
            let b = glow(D, "sun", 330, 260, 330, "#fff0c0", 0.5);
            b += bank(D, K, R, "far", ridge(748, 16, 4), ["#d2a860", "#9a6c34", "#4e3016"], "#ffe6a8", { box: [-500, 730, 2600, 500], stones: 50 });
            // the oldest oak: a crown of leaf clusters, each with its own light, and single leaves round them
            const tones = [["#f08a34", "#b5461a"], ["#ffab44", "#cc6420"], ["#d0602a", "#7c2c14"]];
            tones.forEach(([lit, dark], i) => D.rad("leaf" + i, [[0, lit], [0.62, lit], [1, dark]], 0.38, 0.3, 0.75));
            for (let i = 0; i < 26; i++) {
                const x = 880 + R() * 680, y = -110 + R() * 215, r = 62 + R() * 66;
                b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#tv-heist-hollow-leaf${i % 3})" ${st(4)}/>`;
                for (let k = 0; k < 13; k++) { const a = R() * 6.283, d = r * (0.25 + R() * 0.85), lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d, c = R() < 0.5 ? "#ffd070" : "#8a3416"; b += `<path d="M${f(lx - 11)} ${f(ly)} q11 -10 22 0 q-11 10 -22 0Z" fill="${c}" opacity=".75" transform="rotate(${f(R() * 360)} ${f(lx)} ${f(ly)})"/>`; }
            }
            D.raw(`<clipPath id="heist-trunk"><path d="${trunk}"/></clipPath>`);
            b += `<path d="${trunk}" fill="${D.lin("bark", [[0, "#2e1a0c"], [0.2, "#704526"], [0.42, "#a06c3e"], [0.7, "#6b4226"], [1, "#241308"]], 0, 0, 1, 0)}"/><g clip-path="url(#heist-trunk)">`;
            for (let i = 0; i < 34; i++) { const x = 890 + i * 16 + R() * 10, d = `M${f(x - 20 + R() * 10)} 920 C${f(x + 10)} 660 ${f(x - 22 + R() * 16)} 420 ${f(x + 2)} 10`; b += `<path d="${d}" fill="none" stroke="#1f1006" stroke-width="${f(2 + R() * 6)}" opacity=".6"/><path d="${d}" transform="translate(6 0)" fill="none" stroke="#e2a566" stroke-width="2" opacity=".3"/>`; }
            for (let i = 0; i < 70; i++) { const x = 920 + R() * 500, y = 40 + R() * 840; b += `<path d="M${f(x)} ${f(y)} q${f(8 + R() * 14)} ${f(-4 + R() * 8)} ${f(18 + R() * 24)} 0" fill="none" stroke="#1f1006" stroke-width="3" opacity=".55" stroke-linecap="round"/>`; }
            for (let i = 0; i < 90; i++) { const x = 910 + R() * 520, y = 560 + R() * R() * 340; b += `<circle cx="${f(x)}" cy="${f(900 - (y - 560))}" r="${f(2 + R() * 7)}" fill="${R() < 0.5 ? "#7c9a34" : "#5a7424"}" opacity=".8"/>`; }
            b += `</g><path d="${trunk}" fill="none" stroke="${K.INK}" stroke-width="8"/>`;
            // glowing bracket fungi climbing it
            [[985, 640, 1], [1010, 560, 0.7], [1345, 560, 1.1], [1325, 470, 0.7], [970, 760, 0.8], [1370, 760, 0.9]].forEach(([x, y, k], i) => {
                b += glow(D, "fun" + i, x, y + 6, 60 * k, "#ffd36b", 0.55) + `<path d="M${x - 46 * k} ${y} Q${x} ${y - 42 * k} ${x + 46 * k} ${y} Q${x} ${y + 12 * k} ${x - 46 * k} ${y}Z" fill="#c8955a" ${st(4)}/><path d="M${x - 30 * k} ${y - 11 * k} Q${x} ${y - 26 * k} ${x + 30 * k} ${y - 11 * k}" fill="none" stroke="#ffe9b8" stroke-width="3" opacity=".8"/><ellipse cx="${x}" cy="${y + 6 * k}" rx="${26 * k}" ry="${4 * k}" fill="#ffe9a8"/>`;
            });
            b += `<path d="M990 300 C900 250 860 190 760 180" fill="none" stroke="${K.INK}" stroke-width="48" stroke-linecap="round"/><path d="M990 300 C900 250 860 190 760 180" fill="none" stroke="#6b4226" stroke-width="34" stroke-linecap="round"/>`;
            [[780, 150, 52], [740, 196, 40], [826, 140, 40]].forEach(([x, y, r], i) => {
                b += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#tv-heist-hollow-leaf${i % 3})" ${st(4)}/>`;
                for (let k = 0; k < 11; k++) { const a = R() * 6.283, d = r * (0.2 + R() * 0.95), lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d; b += `<path d="M${f(lx - 10)} ${f(ly)} q10 -9 20 0 q-10 9 -20 0Z" fill="${R() < 0.5 ? "#ffd070" : "#8a3416"}" opacity=".8" transform="rotate(${f(R() * 360)} ${f(lx)} ${f(ly)})"/>`; }
            });
            b += `<path d="M940 860 Q850 880 760 905 L960 905Z M1400 860 Q1500 880 1600 905 L1380 905Z" fill="#6b4226" ${st(6)}/>`;
            b += `<ellipse cx="1155" cy="370" rx="124" ry="156" fill="#8a5a36" ${st(7)}/><ellipse cx="1155" cy="374" rx="100" ry="132" fill="#170a03" ${st(5)}/>`;
            b += `<g data-k="eyes" style="opacity:0">${glow(D, "eyeg", 1155, 340, 120, "#ffb21e", 0.7)}<g data-k="lids"><path d="M-62 0 Q-36 -30 -10 4 Q-36 18 -62 0Z M62 0 Q36 -30 10 4 Q36 18 62 0Z" fill="#ffd23f"/><ellipse cx="-34" cy="-2" rx="5" ry="12" fill="#3a1200"/><ellipse cx="34" cy="-2" rx="5" ry="12" fill="#3a1200"/></g></g>`;
            b += bank(D, K, R, "near", ridge(850, 13, 6), ["#b98634", "#7a4c1e", "#2c1808"], "#ffdc8c", { box: [-500, 835, 2600, 400], stones: 90, strata: 6 });
            // grass, fallen leaves and the odd acorn along it
            for (let i = 0; i < 60; i++) { const x = -80 + R() * 1760, y = 862 + R() * R() * 90; b += `<path d="M${f(x)} ${f(y)} l-6 -${f(12 + R() * 14)} M${f(x)} ${f(y)} l3 -${f(15 + R() * 16)} M${f(x)} ${f(y)} l11 -${f(9 + R() * 12)}" stroke="${R() < 0.5 ? "#e8b04a" : "#6e5a1e"}" stroke-width="3" stroke-linecap="round" fill="none"/>`; }
            for (let i = 0; i < 46; i++) { const x = -80 + R() * 1760, y = 872 + R() * 90, c = ["#e8692a", "#f2a93b", "#b53c1c"][i % 3]; b += `<path d="M${f(x - 13)} ${f(y)} q13 -11 26 0 q-13 11 -26 0Z" fill="${c}" ${st(2)} transform="rotate(${f(R() * 70 - 35)} ${f(x)} ${f(y)})"/>`; }
            b += loser(K, info, 330, 840);
            const front = `<g data-k="thief" style="opacity:0">${Bosses.inner("hollow")}</g>` + page(K, D, info.page, info.loser.color) +
                Array.from({ length: 18 }, (_, i) => squirrel(K, i)).join("");
            return { back: b, front };
        },
        frame(t: number, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 285, 520);
            // the page floats free and the hero reaches for it
            const free = seg(t, ...PAGE_AT);
            let [px, py] = bez([380, 620], [520, 330], [660, 480], free);
            py += Math.sin(t * 4) * 9 * free;
            const path = [[670, 770], [840, 850], [1030, 830], [1070, 720], [1090, 560], [1155, 390]];
            const mob = seg(t, 3.3, 4.1), run = seg(t, 4.3, 6.0, (x) => x);
            if (t < 4.3) placePage(s, lerp(px, 670, mob), lerp(py, 690, mob), lerp(0.2, 1, free), Math.sin(t * 3) * 8 - mob * 70, seg(t, 0.7, 0.9));
            else { const [x, y] = along(path, run); placePage(s, x, y - 80 + Math.sin(t * 18) * 6, lerp(1, 0.55, run), -70 + Math.sin(t * 15) * 10, run > 0.99 ? 0 : 1); }
            // (how far along the way squirrel i is: three carry the page, the rest string out behind them)
            const place = (at: number, i: number) => Math.max(0, (at - 4.3) / 1.7 - (i < 3 ? 0 : 0.022 * (i - 2)));
            // eighteen squirrels: in from both sides, up in a heap under the page, then off in a line up the trunk
            for (let i = 0; i < 18; i++) {
                const side = i % 2 ? 1 : -1, tx = 575 + (i * 53) % 200, ty = 790 + (i * 29) % 80, start = 1.9 + (i % 9) * 0.1;
                const come = seg(t, start, start + 1.15, (x: number) => 1 - Math.pow(1 - x, 2));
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
            if (t > 1.9 && !s.once("rustle")) { s.emit("leafpuff", 22, [80, 760]); s.emit("leafpuff", 22, [1250, 800]); }
            if (t > 2.7 && t < 5.2) s.say("…but the squirrels were watching.");
            if (t > 3.4 && !s.once("mob")) { s.shake(7); s.emit("leaf", 26, [670, 800]); }
            if (run > 0 && run < 1 && Math.random() < 0.35) s.emit("leafpuff", 3, along(path, run));
            // the knothole: quiet, eyes, then the cry
            if (t > 5.3 && t < 7.3) s.say("");
            s.tint("#120600", seg(t, 6.3, 7.0) * (1 - seg(t, 7.4, 7.9)) * 0.45);
            s.setStyle("eyes", "opacity", t > 6.7 && t < 7.55 ? 1 : 0);
            s.set("lids", `translate(1155 340) scale(1 ${Math.max(0.05, seg(t, 6.75, 7.0)).toFixed(2)})`);
            const burst = seg(t, 7.4, 7.85, (x: number) => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(lerp(1155, 1090, burst), lerp(420, 820, burst) + Math.sin(t * 2.5) * 6, lerp(0.35, 2.15, burst), Math.sin(t * 9) * 3 * (1 - seg(t, 8.2, 9))));
            s.setStyle("thief", "opacity", t >= 7.4 ? 1 : 0);
            if (t >= 7.7) placePage(s, 880, 640 + Math.sin(t * 2.5) * 6, 1.05 * seg(t, 7.7, 8.0), -18, 1);
            if (t > 7.4 && !s.once("cry")) {
                s.shake(24); s.flash("#ffcf7a", 0.55); s.emit("leaf", 110, [1155, 380]); s.emit("ring", 2, [1155, 560]);
                // the Giant Squirrel's cry: a rattle that gathers pace, breaking into a roar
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
        build: (D, R: () => number) => {
            const { glow, st, f } = K;
            let b = `<g data-k="rays" opacity=".55">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${i * 300 - 40} -200 L${i * 300 + 70} -200 L${i * 300 + 330} 900 L${i * 300 + 150} 900Z" fill="#cdf6ff" opacity=".17"/>`).join("")}</g>`;
            // the walls of the trench's far side
            b += bank(D, K, R, "wall", "M1920 760 Q1620 800 1580 1000 Q1530 1300 1700 1500 L1720 2200 H2200 V760Z", ["#2a7a86", "#124456", "#041a28"], "#8fe8dc", { box: [1500, 780, 700, 1500], stones: 70, strata: 16, line: 6 });
            // the reef's seabed, ending at the lip of the trench
            b += bank(D, K, R, "reef", "M-500 800 Q-100 760 300 810 Q700 850 960 815 Q1060 830 1070 920 Q1050 1000 940 1060 Q820 1180 840 1400 Q800 1700 600 1900 L-500 2100Z", ["#3d9a8c", "#1d5a68", "#051b2a"], "#a8f0d8", { box: [-500, 790, 1600, 1250], stones: 130, strata: 14, line: 6 });
            b += `<path d="M-500 860 Q-100 820 300 870 Q700 905 940 875" fill="none" stroke="#5fb8a4" stroke-width="9" opacity=".6" stroke-linecap="round"/>`;
            for (let i = 0; i < 17; i++) { const x = -60 + i * 66 + R() * 30, h = 70 + R() * 190, c = ["#2f9e6b", "#1f7f5a", "#47b57a"][i % 3]; if (x > 230 && x < 480) continue; b += `<path d="M${f(x)} 830 q-26 ${f(-h * 0.3)} 4 ${f(-h * 0.55)} t-2 ${f(-h * 0.45)}" fill="none" stroke="${c}" stroke-width="${f(8 + R() * 6)}" stroke-linecap="round"/>`; }
            [[90, 826, "#ff6f91"], [560, 842, "#b57aff"], [640, 850, "#ffa24a"], [930, 828, "#ff6f91"]].forEach(([x, y, c]) => { b += `<g transform="translate(${x} ${y})">${[[-30, -50], [0, -72], [28, -44]].map(([dx, dy]) => `<path d="M0 0 Q${dx * 0.3} ${dy * 0.4} ${dx} ${dy}" fill="none" stroke="${K.INK}" stroke-width="18" stroke-linecap="round"/><path d="M0 0 Q${dx * 0.3} ${dy * 0.4} ${dx} ${dy}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`).join("")}</g>`; });
            // down the wall of the trench: layers of rock, ledges with glowing weed and crystals, a fallen column
            for (let i = 0; i < 11; i++) { const y = 990 + i * 96 + R() * 30; b += `<path d="M-500 ${f(y)} Q${f(-100 + R() * 200)} ${f(y - 34 + R() * 30)} ${f(300 + R() * 150)} ${f(y + R() * 30)} T${f(930 - i * 24 - R() * 60)} ${f(y + 6)}" fill="none" stroke="${i % 2 ? "#4d9a96" : "#031019"}" stroke-width="${f(4 + R() * 6)}" opacity="${i % 2 ? 0.28 : 0.5}" stroke-linecap="round"/>`; }
            ([[760, 1190, "#7dffd4"], [610, 1380, "#c49bff"], [790, 1560, "#7ae9ff"], [520, 1690, "#ff9ad0"], [880, 1075, "#7ae9ff"], [330, 1500, "#7dffd4"]] as any[]).forEach(([x, y, c], i) => {
                b += glow(D, "cr" + i, x, y - 30, 130, c, 0.5) + `<path d="M${x - 96} ${y + 8} Q${x} ${y - 22} ${x + 92} ${y + 4} L${x + 60} ${y + 34} H${x - 66}Z" fill="#12404c" ${st(5)}/>`;
                b += ([[-34, -52, 15], [-4, -88, 19], [30, -60, 14], [54, -34, 10]] as any[]).map(([dx, dy, w]) => `<path d="M${x + dx - w} ${y - 4} L${x + dx - w * 0.5} ${y + dy * 0.8} L${x + dx} ${y + dy} L${x + dx + w * 0.6} ${y + dy * 0.74} L${x + dx + w} ${y - 4}Z" fill="${c}" ${st(3)}/>` +
                    `<path d="M${x + dx} ${y + dy} L${x + dx + w * 0.6} ${y + dy * 0.74} L${x + dx + w} ${y - 4} H${x + dx}Z" fill="#041e30" opacity=".42"/><path d="M${x + dx - w * 0.5} ${y + dy * 0.8} L${x + dx} ${y + dy} V${y - 8}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".75"/>`).join("");
            });
            // drowned stonework caught on the way down: fallen column drums, broken capitals, weed hanging off them
            [[170, 1130, -14, 1], [430, 1290, 11, 0.8], [90, 1560, 22, 0.9], [620, 1100, -28, 0.65], [560, 1880, 8, 1.1], [180, 1840, -9, 0.7]].forEach(([x, y, a, k], n) => {
                b += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><rect x="-92" y="-30" width="184" height="60" rx="9" fill="${D.lin("drum" + n, [[0, "#8fd0c8"], [0.35, "#3f8288"], [1, "#0c2c3c"]])}" ${st(5)}/>` +
                    [-20, -7, 7, 20].map(v => `<path d="M-88 ${v} H88" stroke="#0a2a38" stroke-width="3" opacity=".55"/><path d="M-88 ${v + 3} H88" stroke="#bff0e0" stroke-width="1.5" opacity=".35"/>`).join("") +
                    `<rect x="-108" y="-38" width="22" height="76" rx="6" fill="#4a949a" ${st(4)}/><rect x="86" y="-38" width="22" height="76" rx="6" fill="#2a6a76" ${st(4)}/>` +
                    [-60, -8, 46].map(v => `<path d="M${v} 28 q-12 26 4 46 t-4 40" fill="none" stroke="#3fae78" stroke-width="7" stroke-linecap="round" opacity=".85"/>`).join("") + `</g>`;
            });
            b += loser(K, info, 340, 820);
            const front = `<g data-k="thief" style="opacity:0">${Bosses.inner("atlantis")}</g>` + page(K, D, info.page, info.loser.color) +
                `<g data-k="streak" style="opacity:0"><path d="M-900 0 L-120 -26 L-120 26Z" fill="${D.lin("str", [[0, "#bff6ff", 0], [1, "#ffffff", 0.9]], 0, 0, 1, 0)}"/></g>` + trident(K);
            return { back: b, front };
        },
        frame(t: number, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 295, 500);
            s.set("rays", `translate(${(Math.sin(t * 0.8) * 40).toFixed(1)} 0)`);
            const free = seg(t, ...PAGE_AT);
            let [px, py] = bez([390, 610], [470, 360], [690, 450], free);
            px += Math.sin(t * 2.2) * 14 * free; py += Math.cos(t * 2.9) * 12 * free;
            if (t > 2.8 && t < 5) s.say("…but something far below wants it more.");
            // the throw: from off the top corner into the page
            const hit = [690, 455], from = [1900, -190], ang = Math.atan2(hit[1] - from[1], hit[0] - from[0]) * 180 / Math.PI;
            const thrown = seg(t, 3.45, 3.8, (x: number) => x * x);
            if (t > 3.0 && !s.once("glint")) { s.emit("sparkle", 6, [1330, 90]); }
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
            }
            // down there: the city wakes and its king comes up to meet his prize
            if (t > 5.3 && t < 7.3) s.say("");
            const rise = seg(t, 6.45, 7.45, (x: number) => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(1270, lerp(2150, 1660, rise) + Math.sin(t * 1.9) * 8, 1.95, Math.sin(t * 1.2) * 2));
            s.setStyle("thief", "opacity", t > 6.4 ? 1 : 0);
            if (t >= 6.75) placePage(s, 1030, 1420 + Math.sin(t * 2.2) * 10, lerp(0.75, 1.05, seg(t, 6.75, 7.4)), -12 + Math.sin(t * 1.6) * 5, 1);
            if (t > 6.7 && !s.once("catch")) { s.emit("bubble", 22, [1060, 1470]); s.emit("ring", 2, [1060, 1430]); s.emit("sparkle", 14, [1060, 1400]); s.shake(10); }
            if (t > 7.4 && !s.once("horn")) {
                s.shake(14); s.flash("#8ff6ff", 0.35);
                // a conch horn, two long notes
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
        build: (D, R: () => number) => {
            const { glow, palm, st, f } = K;
            let b = glow(D, "sun", 1240, 230, 360, "#fff1b0", 0.35);
            b += bank(D, K, R, "mid", ridge(704, 30, 42), ["#e8ae62", "#b87436", "#6a3a18"], "#ffe4a8", { box: [-500, 670, 2600, 500], stones: 24, strata: 12, line: 4 });
            b += palm(1420, 720, 0.9, -1) + palm(1500, 735, 0.65);
            // a leaning obelisk, carved and lit
            b += `<g transform="translate(1180 730) rotate(8)"><path d="M-30 40 V-120 L0 -146 L30 -120 V40Z" fill="${D.lin("obe", [[0, "#e8b878"], [0.5, "#b87a3e"], [1, "#6a3c18"]], 0, 0, 1, 0)}" ${st(5)}/><path d="M-30 -120 L0 -146 L30 -120 L0 -110Z" fill="#ffd86a" ${st(4)}/>` +
                `<path d="M0 -110 V40" stroke="#7a4a1c" stroke-width="3" opacity=".5"/>${[-96, -66, -36, -6].map((y, i) => `<path d="M-18 ${y} h14 M-12 ${y + 12} h10 M${i % 2 ? 8 : 14} ${y} a5 5 0 1 0 .1 0 M8 ${y + 14} l8 -6 l6 8" fill="none" stroke="#5a3210" stroke-width="3.5"/>`).join("")}</g>`;
            b += bank(D, K, R, "front", ridge(766, 13, 43), ["#f6c880", "#d09048", "#84501f"], "#fff0c0", { box: [-500, 752, 2600, 450], stones: 40, strata: 15, line: 4 });
            b += loser(K, info, 320, 830);
            // the sand turning under the page
            b += `<g data-k="swirl" style="opacity:0"><g transform="translate(700 840)"><g data-k="funnel"><ellipse rx="250" ry="62" fill="${D.rad("fun", [[0, "#3a1c08"], [0.45, "#8a5222"], [1, "#d6964c", 0]])}"/></g>` +
                [[270, 66], [205, 50], [140, 34], [82, 20]].map(([rx, ry], i) => `<ellipse data-k="rg${i}" rx="${rx}" ry="${ry}" fill="none" stroke="${i % 2 ? "#fbe0a8" : "#9a6026"}" stroke-width="${9 - i}" stroke-dasharray="${90 - i * 16} ${46 - i * 7}" stroke-linecap="round"/>`).join("") + `</g></g>`;
            const under = page(K, D, info.page, info.loser.color) + `<g data-k="thief" style="opacity:0">${Bosses.inner("dunes")}</g>` +
                `<g data-k="mound" style="opacity:0"><path d="M-110 20 Q-60 -58 0 -50 Q66 -60 112 20Z" fill="#d6964c" ${st(5)}/><path d="M-56 -22 Q0 -48 60 -20" fill="none" stroke="#fbe0a8" stroke-width="6" stroke-linecap="round"/></g>`;
            let fore = `<g data-k="pit" style="opacity:0"><g transform="translate(1130 866)"><g data-k="pitIn"><ellipse rx="300" ry="66" fill="#2a1206" ${st(7)}/><ellipse rx="220" ry="40" fill="#120602"/></g></g></g>`;
            fore += bank(D, K, R, "lipl", "M-300 884 Q100 856 440 888 Q620 904 760 890 L800 1200 H-300Z", ["#dc9a4c", "#a8662a", "#4e2a10"], "#ffdc98", { box: [-300, 868, 1100, 300], stones: 45, strata: 10, line: 6 });
            fore += bank(D, K, R, "lipr", "M1500 892 Q1660 862 1900 884 V1200 H1420Z", ["#dc9a4c", "#a8662a", "#4e2a10"], "#ffdc98", { box: [1420, 870, 480, 300], stones: 20, strata: 10, line: 6 });
            // gold and bones the sand has given up
            [[110, 940, 1], [1620, 948, 0.8]].forEach(([x, y, k], n) => { for (let i = 0; i < 26; i++) { const dx = (R() - 0.5) * 150 * k, dy = -Math.max(0, 1 - Math.abs(dx) / (75 * k)) * 34 * k * R(); fore += `<ellipse cx="${f(x + dx)}" cy="${f(y + dy)}" rx="${f(10 * k)}" ry="${f(5.5 * k)}" fill="${["#ffe08a", "#e8b030", "#a8741a"][i % 3]}" ${st(2)}/>`; } fore += K.sparkle(x + 12, y - 30 * k, 0.8); });
            fore += [0, 1, 2, 3].map(i => `<path d="M${505 + i * 34} 962 q${-14 - i * 2} -${74 - i * 11} ${24} -${96 - i * 15}" fill="none" stroke="${K.INK}" stroke-width="15" stroke-linecap="round"/><path d="M${505 + i * 34} 962 q${-14 - i * 2} -${74 - i * 11} ${24} -${96 - i * 15}" fill="none" stroke="#f2e2c0" stroke-width="8" stroke-linecap="round"/>`).join("");
            for (let i = 0; i < 26; i++) fore += `<path d="M${f(-60 + R() * 1750)} ${f(912 + R() * 120)} q34 -9 68 2" fill="none" stroke="#a8682a" stroke-width="4" stroke-linecap="round"/>`;
            return { back: b, under, front: `<g data-k="fore">${fore}</g>` };
        },
        frame(t: number, s) {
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
            const circ = seg(t, 3.0, 4.75, (x: number) => x * x), a = circ * Math.PI * 5.2;
            s.set("mound", `translate(${(700 + Math.cos(a) * lerp(420, 150, circ)).toFixed(1)} ${(848 + Math.sin(a) * lerp(60, 26, circ)).toFixed(1)}) scale(${(Math.sin(a) < 0 ? 0.72 : 0.95).toFixed(2)})`);
            s.setStyle("mound", "opacity", t > 3.0 && t < 4.8 ? 1 : 0);
            if (t > 3.0 && t < 4.75) { s.shake(1 + circ * 6); if (!s.once("rum" + Math.floor(t * 4))) { s.emit("sandpuff", 3, [700 + Math.cos(a) * 280, 856]); } }
            const sink = seg(t, 3.4, 4.8);
            if (t < 4.8) placePage(s, px + Math.cos(turn * 6) * 30 * sink, py + sink * 18, lerp(0.2, 1, drop) * (1 - sink * 0.2), (drop < 1 ? Math.sin(t * 4) * 20 : 12) + turn * turn * 34 * sink, seg(t, 0.7, 0.9));
            else if (t < 5.4) { const up = seg(t, 4.8, 5.25, (x: number) => 1 - (1 - x) * (1 - x)); placePage(s, 700, lerp(830, 190, up) + seg(t, 5.22, 5.4) * 150, 0.82 * (1 - seg(t, 5.24, 5.4)), (t - 4.8) * 900, 1); }
            // the worm: straight up under the page, a gulp, then over in an arc and back under
            if (t > 4.8 && !s.once("boom")) {
                s.shake(28); s.flash("#ffe3a8", 0.65); s.emit("sandpuff", 80, [700, 850]); s.emit("ring", 3, [700, 860]); s.emit("dust", 40, [700, 850]);
            }
            if (t > 5.38 && !s.once("gulp")) { s.shake(9); }
            let wx = 700, wy = 1500, ws = 2.3, wr = 0, on = false;
            if (t >= 4.8 && t < 5.7) { on = true; wy = lerp(1500, 800, seg(t, 4.8, 5.32, (x: number) => 1 - Math.pow(1 - x, 3))); wr = Math.sin(t * 14) * 2.5; }
            else if (t >= 5.7 && t < 6.75) { on = true; const k = seg(t, 5.7, 6.75, (x) => x); const [x, y] = bez([700, 800], [980, 190], [1180, 1500], k); wx = x; wy = y; wr = lerp(0, 112, k); ws = lerp(2.3, 2, k); }
            else if (t >= 7.35) { on = true; wx = 1130; ws = lerp(1.5, 2.25, seg(t, 7.35, 7.95)); wy = lerp(1480, 930, seg(t, 7.35, 7.95, (x: number) => 1 - Math.pow(1 - x, 3))) + Math.sin(t * 2.4) * 8; wr = Math.sin(t * 1.7) * 3; }
            s.set("thief", bossAt(wx, wy, ws, wr));
            s.setStyle("thief", "opacity", on ? 1 : 0);
            if (t > 6.5 && !s.once("dive")) { s.emit("sandpuff", 70, [1130, 860]); s.emit("ring", 2, [1130, 866]); s.shake(18); }
            s.setStyle("pit", "opacity", t > 6.6 ? 1 : 0);
            s.set("pitIn", `scale(${seg(t, 6.6, 7.2).toFixed(3)})`);
            if (t > 5.9 && t < 7.4) s.say("");
            if (t > 7.4 && !s.once("rise")) { s.shake(20); s.flash("#ffb86b", 0.35); s.emit("sandpuff", 50, [1130, 870]); }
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
    const finger = (K, i: number, x: number, len: number) => `<g transform="translate(${x} -70)"><g data-k="fg${i}"><path d="M-27 14 L-31 ${-len * 0.52} L-20 ${-len * 0.62} L-24 ${-len * 0.9} L0 ${-len - 28} L22 ${-len * 0.9} L18 ${-len * 0.62} L30 ${-len * 0.5} L27 14Z" fill="#2a1c26" ${K.st(6)}/>` +
        `<path d="M-14 ${-len * 0.9} L0 ${-len - 14} L-2 ${-len * 0.66}Z M-22 ${-len * 0.45} L-4 ${-len * 0.5} L-16 -4Z" fill="#6a4a6a" opacity=".85"/><path d="M-22 ${-len * 0.56} L4 ${-len * 0.5} L24 ${-len * 0.57} M-4 -2 L8 ${-len * 0.28} L-2 ${-len * 0.5}" fill="none" stroke="#ff8a2a" stroke-width="6" stroke-linecap="round"/></g></g>`;
    SCENES.cave = (K, info) => ({
        build: (D, R: () => number) => {
            const { glow, st, f } = K;
            let b = glow(D, "mouth", 820, 170, 380, "#ff8a2a", 0.3);
            // the river of lava, bright at its heart, with rafts of crust riding it
            b += glow(D, "river", 800, 790, 520, "#ff7a1f", 0.55);
            b += `<path d="M-500 760 Q200 730 700 756 Q1200 780 2100 748 V850 H-500Z" fill="${D.lin("lv", [[0, "#fff0a0"], [0.3, "#ffb02e"], [0.7, "#e8480e"], [1, "#8a1c06"]])}" ${st(4)}/>`;
            for (let i = 0; i < 46; i++) { const x = -200 + R() * 2000, y = 764 + R() * 38, w = 18 + R() * 52; b += `<path d="M${f(x - w)} ${f(y)} L${f(x - w * 0.4)} ${f(y - 8)} L${f(x + w * 0.5)} ${f(y - 6)} L${f(x + w)} ${f(y + 2)} L${f(x + w * 0.3)} ${f(y + 8)} L${f(x - w * 0.6)} ${f(y + 7)}Z" fill="#35130e" stroke="#ff8a2a" stroke-width="2.5"/>`; }
            for (let i = 0; i < 18; i++) { const x = -150 + R() * 1900, y = 760 + R() * 36; b += `<path d="M${f(x)} ${f(y)} q22 -7 46 0" fill="none" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" opacity=".8"/>`; }
            b += bank(D, K, R, "shore", ridge(806, 9, 52), ["#5a2c22", "#2c1614", "#10080a"], "#ff8a3a", { box: [-500, 792, 2600, 450], stones: 90, strata: 8 });
            // clusters of black glass along the shore
            for (let i = 0; i < 20; i++) {
                const x = -80 + i * 92 + R() * 40, h = 34 + R() * 90; if (x > 520 && x < 920) continue;
                for (const [dx, k, w] of [[-22, 0.55, 15], [20, 0.68, 16], [0, 1, 24]]) b += `<path d="M${f(x + dx - w)} 826 L${f(x + dx - w * 0.2)} ${f(826 - h * k)} L${f(x + dx)} 826Z" fill="#4a2838" ${st(3)}/><path d="M${f(x + dx)} 826 L${f(x + dx - w * 0.2)} ${f(826 - h * k)} L${f(x + dx + w)} 826Z" fill="#1a0c16" ${st(3)}/><path d="M${f(x + dx - w * 0.2)} ${f(826 - h * k)} L${f(x + dx - w)} 826" stroke="#ff9a52" stroke-width="2" opacity=".8"/>`;
            }
            b += loser(K, info, 300, 850);
            const crack = ["M720 868 L640 846 L586 862 L500 838 L430 856", "M720 868 L810 892 L866 874 L950 900 L1050 882 L1120 904", "M720 868 L700 832 L728 806 L706 792", "M720 868 L668 900 L690 930 L620 962", "M720 868 L790 842 L846 850 L900 818", "M720 868 L748 912 L730 950 L764 996"];
            b += `<g data-k="cracks">${glow(D, "crg", 720, 868, 330, "#ff8a2a", 0.65, "crglow")}${crack.map((d, i) => `<path data-k="cr${i}" d="${d}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" fill="none" stroke="#ff6a1f" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path data-k="crc${i}" d="${d}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" fill="none" stroke="#ffe27a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</g>`;
            b += `<g data-k="pit" style="opacity:0"><g transform="translate(720 872)"><g data-k="pitIn"><ellipse rx="270" ry="58" fill="#ff6a1f" ${st(7)}/><ellipse rx="214" ry="40" fill="#ffd04a"/><ellipse rx="130" ry="22" fill="#fff0a8"/></g></g></g>`;
            const hand = `<g data-k="hand" style="opacity:0"><path d="M-70 460 L-96 200 L-70 120 L-92 40 L-100 -40 L-70 -86 L74 -86 L106 -30 L88 60 L68 130 L96 220 L78 460Z" fill="#2a1c26" ${st(7)}/>` +
                `<path d="M-70 -70 L-20 -40 L-50 60 L-86 20Z M30 100 L60 200 L10 300Z" fill="#6a4a6a" opacity=".8"/><path d="M-60 330 L-20 220 L-44 130 L4 60 L-16 -12 L30 -60 M4 60 L56 22 L86 -30 M-20 220 L40 180" fill="none" stroke="#ff8a2a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
                finger(K, 0, -74, 128) + finger(K, 1, -24, 176) + finger(K, 2, 30, 184) + finger(K, 3, 80, 134) +
                `<g transform="translate(-96 -6)"><g data-k="fg4"><path d="M0 24 L-58 -6 L-76 -52 L-62 -108 L-36 -60 L-22 -36 L14 -28Z" fill="#2a1c26" ${st(6)}/><path d="M-56 -40 L-30 -26 L2 -4" fill="none" stroke="#ff8a2a" stroke-width="6" stroke-linecap="round"/></g></g></g>`;
            const under = page(K, D, info.page, info.loser.color) + hand + `<g data-k="thief" style="opacity:0">${Bosses.inner("cave")}</g>`;
            let fore = bank(D, K, R, "ledge", "M-300 904 Q60 880 330 912 Q480 930 560 918 Q720 944 880 928 Q1080 940 1300 906 Q1600 876 1900 900 V1200 H-300Z", ["#3c1e1c", "#1d1013", "#090406"], "#ff7a2a", { box: [-300, 885, 2200, 300], stones: 70, strata: 7, line: 6 });
            for (let i = 0; i < 16; i++) { const x = -40 + R() * 1700; fore += `<path d="M${f(x)} ${f(938 + R() * 90)} l${f(20 + R() * 30)} ${f(-6 + R() * 14)} l${f(16 + R() * 26)} ${f(-8 + R() * 14)}" fill="none" stroke="#ff6a1f" stroke-width="4" stroke-linecap="round" opacity=".8"/>`; }
            return { back: b, under, front: `<g>${fore}</g>` };
        },
        frame(t: number, s) {
            const { seg, lerp, rnd } = K;
            dizzy(t, s, 255, 530);
            const drop = seg(t, ...PAGE_AT);
            const [px, py] = bez([350, 640], [540, 320], [720, 826], drop);
            if (t > 2.0 && !s.once("set")) s.emit("dust", 8, [720, 862]);
            if (t > 2.7 && t < 4.7) s.say("…and the ground splits open.");
            for (let i = 0; i < 6; i++) { const k = seg(t, 2.75 + i * 0.2, 3.65 + i * 0.2); s.attr("cr" + i, "stroke-dashoffset", (100 - k * 100).toFixed(1)); s.attr("crc" + i, "stroke-dashoffset", (100 - k * 100).toFixed(1)); if (k > 0 && !s.once("snap" + i)) { s.shake(5 + i); s.emit("ember", 7, [720, 866]); } }
            s.setStyle("crglow", "opacity", seg(t, 2.8, 4.3) * (0.8 + Math.sin(t * 13) * 0.2));
            if (t > 3.2 && t < 4.35) s.shake(2 + seg(t, 3.2, 4.35) * 7);
            // the page is blown up into the air; the hand follows it, closes, and takes it down
            const up = seg(t, 4.4, 5.05, (x: number) => 1 - Math.pow(1 - x, 2)), grab = seg(t, 5.15, 5.45, (x: number) => x * x), down = seg(t, 5.95, 6.7, (x: number) => x * x * x);
            const wrist = lerp(lerp(1400, 700, seg(t, 4.55, 5.2, (x: number) => 1 - Math.pow(1 - x, 3))), 1420, down);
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
            }
            if (t > 5.4 && !s.once("clench")) { s.shake(13); s.emit("spark", 30, [720, 450]); }
            if (t > 6.5 && !s.once("splash")) { s.shake(18); s.emit("ember", 70, [720, 868]); s.emit("ring", 2, [720, 872]); s.emit("smoke", 14, [720, 850]); }
            s.setStyle("pit", "opacity", t > 4.4 ? 1 : 0);
            s.set("pitIn", `scale(${(seg(t, 4.4, 4.6) * lerp(0.72, 1.16, seg(t, 6.7, 7.4)) * (1 + Math.sin(t * 9) * 0.015)).toFixed(3)})`);
            if (t > 5.9 && t < 7.4) s.say("");
            const rise = seg(t, 7.35, 8.0, (x: number) => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(720, lerp(1520, 912, rise) + Math.sin(t * 2.2) * 6, lerp(1.7, 2.3, rise), Math.sin(t * 1.5) * 2));
            s.setStyle("thief", "opacity", t >= 7.35 ? 1 : 0);
            if (t >= 7.95) placePage(s, 475, 600 + Math.sin(t * 2.2) * 8, 0.95 * seg(t, 7.95, 8.2), -16, 1);
            if (t > 7.4 && !s.once("roar")) {
                s.shake(26); s.flash("#ff6a1f", 0.5); s.emit("ember", 60, [720, 840]);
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

    // =============================================================================================
    // Neon Overdrive: Glitch comes back for its page. The hero holds the Neon Arcade page, safe at last, when the
    // arcade's machines wake and feed their power into the beaten Glitch until it bursts out supercharged.
    // =============================================================================================
    const jag = (a: number[], b, seed: number, amp: number, n = 9) => {
        let d = `M${a[0].toFixed(0)} ${a[1].toFixed(0)}`;
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        for (let i = 1; i < n; i++) {
            const k = i / n, o = Math.sin(seed * 91.7 + i * 47.3) * amp * Math.sin(k * Math.PI);
            d += ` L${(a[0] + dx * k - dy / len * o).toFixed(0)} ${(a[1] + dy * k + dx / len * o).toFixed(0)}`;
        }
        return d + ` L${b[0].toFixed(0)} ${b[1].toFixed(0)}`;
    };
    const CABS = [[250, 1.05, "#ff2bd6"], [420, 0.92, "#2bf0ff"], [1190, 0.92, "#f9c80e"], [1370, 1.05, "#3dfc8a"]];
    const GLITCH_AT = [800, 860];
    SCENES.overdrive = (K, info) => ({
        T: 12, kicker: "Glitch Is Back", ownLines: true,
        build: (D, R: () => number) => {
            const { glow, st, f } = K;
            let b = bank(D, K, R, "floor", ridge(846, 5, 7), ["#3a1260", "#1c0834", "#0a0216"], "#ff5ae0", { box: [-500, 830, 2600, 450], stones: 30, strata: 6 });
            for (let i = -10; i <= 10; i++) b += `<path d="M${800 + i * 60} 848 L${800 + i * 220} 1200" stroke="#2bf0ff" stroke-width="2" opacity=".35"/>`;
            for (const y of [868, 904, 960, 1050]) b += `<path d="M-500 ${y} H2100" stroke="#2bf0ff" stroke-width="2" opacity=".3"/>`;
            // the arcade's cabinets, asleep; each one's screen lights when it wakes
            CABS.forEach(([x, k, c], i) => {
                b += `<g transform="translate(${x} 852) scale(${k})">` +
                    `<path d="M-70 0 V-250 L-58 -330 H58 L70 -250 V0Z" fill="${D.lin("cab" + i, [[0, "#3a2458"], [1, "#150a26"]], 0, 0, 1, 0)}" ${st(6)}/>` +
                    `<rect x="-52" y="-312" width="104" height="34" rx="5" fill="${c}" opacity=".35" ${st(3)}/>` +
                    `<path d="M-52 -262 H52 L46 -172 H-46Z" fill="#05020c" ${st(4)}/>` +
                    `<path d="M-66 -160 H66 L74 -128 H-74Z" fill="#241438" ${st(4)}/><circle cx="-26" cy="-146" r="8" fill="#ff2a4d" ${st(2)}/><circle cx="18" cy="-146" r="7" fill="#2bf0ff" ${st(2)}/><circle cx="40" cy="-146" r="7" fill="#f9c80e" ${st(2)}/>` +
                    `<g data-k="scr${i}" style="opacity:0">${glow(D, "sg" + i, 0, -217, 120, c, 0.8)}<path d="M-46 -256 H46 L41 -178 H-41Z" fill="${c}"/>` +
                    `<text x="0" y="-208" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="24" fill="#10021c">${["ERR0R", "0V3R", "L0AD", "999%"][i]}</text></g>` +
                    `<g data-k="mq${i}" style="opacity:0"><rect x="-52" y="-312" width="104" height="34" rx="5" fill="${c}"/></g></g>`;
            });
            // cables creeping from the cabinets to Glitch, and the current running along them
            CABS.forEach(([x, k, c]: any, i) => {
                const side = x < 800 ? 1 : -1, d = `M${x + side * 60 * k} ${852 - 90 * k} C${x + side * 170} 940 ${800 - side * (120 + i * 12)} ${935 - (i % 2) * 40} ${800 - side * 60} ${790 + (i % 2) * 34}`;
                b += `<g data-k="cbl${i}" style="opacity:0"><path data-k="cb${i}a" d="${d}" pathLength="100" stroke-dasharray="100" fill="none" stroke="${K.INK}" stroke-width="17" stroke-linecap="round"/>` +
                    `<path data-k="cb${i}b" d="${d}" pathLength="100" stroke-dasharray="100" fill="none" stroke="#4a2a6a" stroke-width="9" stroke-linecap="round"/>` +
                    `<path data-k="cb${i}c" d="${d}" pathLength="100" stroke-dasharray="3 14" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" style="opacity:0"/></g>`;
            });
            b += glow(D, "charge", 800, 760, 300, "#ff2a4d", 0.75, "charge");
            b += `<g data-k="old" style="filter:saturate(.3) brightness(.7)">${Bosses.inner("arcade")}</g>`;
            const bolts = Array.from({ length: 6 }, (_, i) => `<g data-k="bw${i}" style="opacity:0"><path data-k="bl${i}a" fill="none" stroke="${i % 2 ? "#23f0ff" : "#f6ff3a"}" stroke-width="17" opacity=".4" stroke-linejoin="round"/><path data-k="bl${i}b" fill="none" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></g>`).join("");
            const under = bolts + `<g data-k="thief" style="opacity:0">${Bosses.inner("overdrive")}</g>` +
                `<g data-k="tether" style="opacity:0"><path data-k="tea" fill="none" stroke="#ff2a4d" stroke-width="20" opacity=".5" stroke-linejoin="round"/><path data-k="teb" fill="none" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/></g>` +
                page(K, D, info.page, info.loser.color);
            return { back: b, under, front: "" };
        },
        frame(t: number, s) {
            const { seg, lerp, rnd } = K;
            const [gx, gy] = GLITCH_AT, tick = Math.floor(t * 18);
            if (t > 0.4 && t < 2.4) s.say(`The ${info.page} page is safe. Isn't it?`);
            if (t > 2.7 && t < 4.6) s.say("The old machines are waking up…");
            if (t > 4.8 && t < 6.5) s.say(`${info.loser.name} is drinking in all of it.`);
            if (t > 6.5 && t < 7.9) s.say("");
            if (t > 9.2) s.say(`${info.thief.name} has taken the ${info.page} page back.`);
            // the cabinets wake one by one, their cables creep out and start to pump
            CABS.forEach((c, i) => {
                const at = 2.2 + [0, 0.45, 0.7, 0.25][i], grow = seg(t, at + 0.25, at + 1.25);
                s.setStyle("scr" + i, "opacity", t > at ? (t < at + 0.35 ? (tick % 2 ? 1 : 0.2) : t > 7.2 ? 0.25 : 1) : 0);
                s.setStyle("mq" + i, "opacity", t > at + 0.15 && t < 7.2 ? 1 : 0);
                s.setStyle("cbl" + i, "opacity", t > at + 0.25 ? 1 : 0);
                for (const k of ["a", "b"]) s.attr("cb" + i + k, "stroke-dashoffset", (100 - grow * 100).toFixed(1));
                s.setStyle("cb" + i + "c", "opacity", grow >= 1 && t < 6.5 ? 1 : 0);
                s.attr("cb" + i + "c", "stroke-dashoffset", (-t * 60 % 17).toFixed(1));
                if (t > at && !s.once("wake" + i)) { s.emit("spark", 14, [CABS[i][0], 640]); s.shake(4); }
            });
            // the old Glitch: dim and slumped, then colour floods back, it swells and shudders
            const feed = seg(t, 3.4, 6.5), jit = feed * feed * 16;
            const oldS = lerp(0.95, 1.75, feed * feed);
            s.set("old", bossAt(gx + (tick % 2 ? jit : -jit), gy, oldS, t < 3.4 ? -14 : lerp(-14, 0, seg(t, 3.4, 4))));
            s.setStyle("old", "filter", `saturate(${lerp(0.3, 1.8, feed).toFixed(2)}) brightness(${lerp(0.7, 1.35, feed).toFixed(2)})`);
            s.setStyle("old", "opacity", t < 6.5 ? 1 : 0);
            s.setStyle("charge", "opacity", t < 6.5 ? feed : lerp(1, 0.55, seg(t, 6.6, 8)));
            // lightning pours into it from the sky, faster and faster; afterwards it crackles off the new body
            for (let i = 0; i < 6; i++) {
                const feeding = t > 4.2 + i * 0.3 && t < 6.5 && (tick + i * 5) % 7 < 3, crackle = t > 6.8 && (tick + i * 3) % 11 < 2;
                s.setStyle("bw" + i, "opacity", feeding || crackle ? 1 : 0);
                if (!(feeding || crackle)) continue;
                const a = i / 6 * Math.PI * 2 + tick;
                const from = feeding ? [150 + i * 260 + Math.sin(tick + i) * 80, -80] : [gx + Math.cos(a) * 130, 610 + Math.sin(a) * 120];
                const to = feeding ? [gx + Math.sin(tick * 3 + i) * 50, 700] : [gx + Math.cos(a) * 340, 610 + Math.sin(a) * 280];
                const d = jag(from, to, tick + i, feeding ? 90 : 55);
                s.attr("bl" + i + "a", "d", d); s.attr("bl" + i + "b", "d", d);
            }
            if (t > 4.2 && t < 6.5) { s.shake(2 + feed * 9); if (Math.random() < feed) s.emit("spark", 3, [gx + rnd(-90, 90), 760 + rnd(-90, 60)]); }
            // it bursts out supercharged
            const born = seg(t, 6.5, 7.1, (x: number) => 1 - Math.pow(1 - x, 3));
            s.set("thief", bossAt(gx, lerp(860, 850, born) + (t > 7.1 ? Math.sin(t * 5) * 7 : 0), lerp(1.5, 2.5, born) + (born < 1 ? Math.sin(born * Math.PI) * 0.35 : 0), t > 7.1 && tick % 13 === 0 ? 3 : 0));
            s.setStyle("thief", "opacity", t >= 6.5 ? 1 : 0);
            if (t > 6.5 && !s.once("burst")) { s.flash("#ffffff", 1); s.shake(38); s.emit("pixel", 140, [gx, 690]); s.emit("ring", 4, [gx, 720]); s.emit("spark", 80, [gx, 690]); s.emit("smoke", 18, [gx, 820]); }
            if (t > 7.5 && !s.once("roar")) { s.flash("#ff2a4d", 0.45); s.shake(22); s.emit("ring", 2, [gx, 600]); }
            // the hero, pleased with the page; shocked; then it's torn out of its hands
            const walk = seg(t, 0.5, 2.0), shock = seg(t, 6.5, 7.1), pull = seg(t, 8.35, 9.1, (x: number) => x * x);
            const hx = lerp(lerp(lerp(1240, 1030, walk), 1190, shock), 1330, seg(t, 8.5, 9.1));
            const hy = 872 - Math.sin(shock * Math.PI) * 190 - Math.sin(seg(t, 8.5, 9.15) * Math.PI) * 120 - (walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 11)) * 12 : 0);
            s.hero(hx, hy, 1.15, t > 6.5 && shock < 1 ? shock * -360 : 0, -1);
            s.shadow(hx, 874, 1.1, 0.25);
            // the tether of current that reaches for the page
            const reach = seg(t, 7.95, 8.35), held = [hx - 100, hy - 150 - Math.sin(t * 3) * 6];
            const boss = [gx + 120, 560], goal = [1090, 450];
            const at = t < 8.35 ? held : [lerp(held[0], goal[0], pull), lerp(held[1], goal[1], pull) - Math.sin(pull * Math.PI) * 120];
            const tip = [lerp(boss[0], at[0], reach), lerp(boss[1], at[1], reach)], on = t > 7.95 && t < 9.6;
            s.setStyle("tether", "opacity", on ? 1 : 0);
            if (on) { const d = jag(boss, t < 8.35 ? tip : at, tick, 34); s.attr("tea", "d", d); s.attr("teb", "d", d); }
            if (t > 8.35 && !s.once("snatch")) { s.emit("spark", 40, held); s.flash("#f6ff3a", 0.35); s.shake(16); }
            const show = seg(t, 0.2, 0.9);
            if (t < 9.1) placePage(s, at[0], at[1], lerp(0.85, 0.9, pull), t < 8.35 ? -6 + (t > 4.4 && t < 6.5 ? Math.sin(t * 47) * 5 : 0) : pull * 380, show);
            else placePage(s, goal[0], goal[1] + Math.sin(t * 3) * 10, 0.95, 14, 1);
            if (t > 9.1 && !s.once("grab")) { s.emit("pixel", 50, goal); s.shake(10); s.emit("ring", 1, goal); }
            if (t < 2.4) look(s, K, lerp(1080, 940, seg(t, 0.5, 2.2)), 640, 1.22);
            else if (t < 6.5) look(s, K, lerp(940, 800, seg(t, 2.4, 3.4)), lerp(640, 600, seg(t, 3.4, 6.4)), lerp(1.22, 1.38, seg(t, 3.8, 6.4)) - (1 - seg(t, 2.4, 3.4)) * 0.2 * seg(t, 2.4, 2.8));
            else look(s, K, lerp(800, 880, seg(t, 7.9, 9)), lerp(600, 520, seg(t, 6.5, 7.4)), lerp(1.38, 1.03, seg(t, 6.5, 7.3)));
            if (Math.random() < (t > 6.5 ? 0.7 : 0.2)) s.emit("pixel", 1, [rnd(0, 1600), rnd(200, 860)]);
        }
    });

    return { play, WORLDS: Object.keys(SCENES) };
})();
