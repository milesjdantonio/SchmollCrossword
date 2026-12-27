// Campaign powers: every boss-fight ability and every boss move, each with
// its own effect, its own animation and its own synthesized sound. The rule: no two abilities do the
// same thing, and no ability is just a stronger copy of another one. The same goes for the bosses' moves.
//
//   Powers.ABILITIES   48 abilities, 3 per world (the secret world too): { id, world, name, icon, kind, flavor, desc, fx, sound }
//   Powers.MOVES       each boss's moves:         { world: [{ name, icon, kind, d, desc, fx, charge, sound }] }
//   Powers.cast(...)   the animation for using an ability (or a boss move landing on you)
//   Powers.threat(si)  how hard a world's boss fights (attacks, wind-ups, time, rage), from 0 (world 1) to 1
//
// What each ability KIND does is coded in campaign.js (useAbility); this file holds what they are, how they look
// and how they sound.

export function startPowers() {
    // ---- sound helpers (all synthesized, see sound.js; noise shorter than 0.25 s is skipped there) ----
    const T = (f: number, f2: number, type = "sine", t = 0, d = 0.2, v = 0.12, x = {}) => Sound.tone({ f, f2, type, t, d, v, ...x, boss: true });
    const N = (f: number, f2: number, t = 0, d = 0.4, v = 0.15, x = {}) => Sound.noise({ f, f2, t, d, v, ...x, boss: true });
    const M = (n: number) => Sound.midi(n);
    const arp = (notes: number[], step: number, type: string, d: number, v: number, x = {}) => notes.forEach((n, i) => T(M(n), null, type, i * step, d, v, x));

    // every ability's sound
    const SND = {
        junk: () => { T(220, 90, "sawtooth", 0, 0.3, 0.08, { filt: { f: 900 } }); N(300, 120, 0.05, 0.45, 0.2, { type: "lowpass" }); T(120, 60, "sine", 0.12, 0.3, 0.3); },
        erase: () => { for (let i = 0; i < 4; i++) N(900 + i * 200, 500, i * 0.09, 0.3, 0.12, { q: 3 }); T(660, 990, "triangle", 0.36, 0.15, 0.06); },
        shield: () => { N(500, 2200, 0, 0.35, 0.12, { q: 1.5 }); arp([67, 74, 79], 0.06, "triangle", 0.3, 0.07); },
        stutter: () => { T(500, 900, "sine", 0, 0.25, 0.08); T(900, 300, "triangle", 0.32, 0.12, 0.12); N(1800, 700, 0.32, 0.3, 0.2, { q: 2 }); },
        vines: () => { [0, 0.12, 0.24, 0.36].forEach((t, i) => T(160 + i * 40, 320 + i * 60, "triangle", t, 0.22, 0.09)); N(500, 200, 0, 0.6, 0.12, { type: "lowpass" }); },
        sun: () => { arp([72, 76, 79, 84, 88], 0.07, "sine", 0.6, 0.06, { echo: 0.4 }); T(M(60), null, "triangle", 0, 1, 0.05); },
        knock: () => { T(900, 500, "square", 0, 0.06, 0.06); T(300, 140, "sine", 0.05, 0.25, 0.35); T(1200, 1800, "triangle", 0.3, 0.12, 0.05); },
        bury: () => { for (let i = 0; i < 5; i++) N(1400 - i * 150, 400, i * 0.08, 0.3, 0.12, { q: 1 }); T(180, 110, "sine", 0.4, 0.3, 0.2); },
        hint: () => { arp([79, 83, 86], 0.08, "triangle", 0.25, 0.08, { echo: 0.3 }); T(M(91), null, "sine", 0.3, 0.5, 0.05, { echo: 0.5 }); },
        slow: () => { T(400, 90, "sawtooth", 0, 1.1, 0.06, { filt: { f: 700 }, vib: 6 }); N(300, 100, 0, 0.9, 0.1, { type: "lowpass" }); },
        super: () => { for (let i = 0; i < 8; i++) T(M(60 + i * 3), null, "square", i * 0.04, 0.1, 0.03); T(M(84), M(96), "triangle", 0.32, 0.4, 0.08); },
        reflect: () => { T(300, 900, "sine", 0, 0.15, 0.2); T(900, 450, "sine", 0.14, 0.2, 0.15); T(450, 1100, "triangle", 0.3, 0.25, 0.08); },
        cleanse: () => { N(2400, 400, 0, 0.9, 0.12, { q: 0.6 }); arp([72, 79, 84, 91], 0.1, "sine", 0.5, 0.05, { echo: 0.4 }); },
        bubble: () => { [0, 0.07, 0.14, 0.21, 0.3].forEach((t, i) => T(300 + i * 120, 900 + i * 200, "sine", t, 0.09, 0.12)); T(200, 500, "sine", 0.4, 0.4, 0.1, { vib: 20 }); },
        undo: () => { T(1200, 200, "triangle", 0, 0.7, 0.07); N(800, 200, 0.1, 0.8, 0.14, { type: "lowpass" }); T(M(55), M(48), "sine", 0.5, 0.4, 0.1); },
        freeze: () => { arp([96, 91, 88, 84, 79], 0.05, "triangle", 0.35, 0.05, { echo: 0.3 }); N(3000, 800, 0, 0.6, 0.09, { q: 4 }); },
        delay: () => { N(400, 1600, 0, 1.2, 0.16, { q: 0.5 }); N(1500, 300, 0.5, 1, 0.12, { q: 0.5 }); T(M(84), null, "sine", 0.2, 0.8, 0.03, { echo: 0.5 }); },
        armor: () => { T(M(48), null, "triangle", 0, 0.6, 0.12); T(M(55), null, "triangle", 0.05, 0.6, 0.1); T(2400, 3000, "sine", 0.1, 0.3, 0.04); T(3200, 2600, "sine", 0.25, 0.3, 0.03); },
        wash: () => { N(300, 2000, 0, 0.5, 0.18, { q: 0.7 }); N(2000, 200, 0.4, 0.8, 0.16, { q: 0.6 }); T(160, 80, "sine", 0.3, 0.4, 0.15); },
        counter: () => { T(80, 40, "sawtooth", 0, 0.5, 0.25, { crush: true }); N(1200, 100, 0, 1.1, 0.3, { type: "lowpass" }); T(M(76), M(88), "square", 0.1, 0.15, 0.04); },
        lucky: () => { arp([72, 74, 76, 79, 81, 84, 86, 88], 0.045, "triangle", 0.2, 0.05); T(M(96), null, "sine", 0.4, 0.6, 0.04, { echo: 0.5 }); },
        scatter: () => { N(200, 3000, 0, 0.7, 0.18, { q: 0.8 }); for (let i = 0; i < 5; i++) T(800 + i * 150, 1200, "triangle", 0.15 + i * 0.07, 0.06, 0.04); },
        silver: () => { Sound.chord(0, [64, 68, 71, 76], { type: "sine", d: 1.1, v: 0.035, echo: 0.4 }); T(M(88), null, "triangle", 0.3, 0.5, 0.04); },
        time: () => { N(250, 900, 0, 0.8, 0.14, { q: 0.7 }); arp([67, 72, 76, 79], 0.09, "triangle", 0.3, 0.07); },
        sand: () => { N(600, 1800, 0, 1.2, 0.18, { q: 0.4 }); N(1800, 500, 0.6, 0.9, 0.12, { q: 0.4 }); T(220, 180, "sawtooth", 0, 1, 0.025, { filt: { f: 500 } }); },
        quicksand: () => { T(300, 60, "sine", 0, 1.2, 0.18, { vib: 8 }); N(500, 80, 0.2, 1, 0.14, { type: "lowpass" }); T(M(43), M(36), "triangle", 0.6, 0.6, 0.08); },
        check: () => { T(M(84), null, "sine", 0, 0.4, 0.05, { vib: 30, echo: 0.4 }); T(M(91), null, "sine", 0.15, 0.4, 0.04, { vib: 30, echo: 0.4 }); N(900, 1600, 0, 0.7, 0.06, { q: 6 }); },
        blind: () => { T(200, 70, "sine", 0, 0.25, 0.4); N(700, 150, 0, 0.5, 0.25, { type: "lowpass" }); T(500, 600, "triangle", 0.25, 0.2, 0.05, { vib: 40 }); },
        hypno: () => { for (let i = 0; i < 6; i++) T(i % 2 ? 660 : 440, null, "sine", i * 0.15, 0.2, 0.06, { vib: 15 }); T(M(48), null, "triangle", 0, 1.1, 0.05); },
        crash: () => { T(300, 1600, "sawtooth", 0, 0.5, 0.05, { filt: { f: 2000 } }); T(1600, 80, "sawtooth", 0.5, 0.8, 0.07, { filt: { f: 1200 } }); T(120, 40, "sine", 1.1, 0.4, 0.3); },
        chomp: () => { for (let i = 0; i < 8; i++) T(i % 2 ? 300 : 500, i % 2 ? 200 : 700, "square", i * 0.1, 0.08, 0.05); },
        cheat: () => { [76, 76, 72, 76, 79, 67].forEach((n, i) => T(M(n), null, "square", i * 0.08, 0.07, 0.04)); },
        extralife: () => { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => T(M(n), null, "square", i * 0.07, 0.08, 0.05)); T(M(96), null, "triangle", 0.5, 0.5, 0.05); },
        autofill: () => { for (let i = 0; i < 4; i++) { T(200, 600, "sawtooth", i * 0.12, 0.08, 0.04, { filt: { f: 1500 } }); T(1200, null, "triangle", i * 0.12 + 0.08, 0.04, 0.05); } T(M(84), null, "sine", 0.55, 0.3, 0.06); },
        overclock: () => { T(100, 2400, "sawtooth", 0, 0.9, 0.05, { filt: { f: 3000 }, crush: true }); for (let i = 0; i < 6; i++) T(2000, 3000, "square", 0.3 + i * 0.08, 0.03, 0.02); },
        firewall: () => { T(M(50), null, "square", 0, 0.5, 0.04, { filt: { f: 900 } }); T(M(57), null, "square", 0.08, 0.5, 0.04, { filt: { f: 900 } }); N(300, 900, 0, 0.8, 0.1, { q: 3 }); },
        calm: () => { T(1200, 600, "sine", 0, 0.9, 0.04, { echo: 0.5 }); N(4000, 1500, 0, 1, 0.1, { q: 0.4, type: "lowpass" }); },
        haunt: () => { T(400, 800, "sine", 0, 1.2, 0.08, { vib: 25, echo: 0.5 }); T(600, 300, "triangle", 0.3, 1, 0.04, { vib: 18, echo: 0.5 }); },
        ghost: () => { arp([62, 65, 69, 72], 0.14, "sine", 0.6, 0.05, { vib: 14, echo: 0.6 }); },
        hot: () => { N(200, 1500, 0, 0.8, 0.2, { type: "lowpass" }); T(110, 220, "sawtooth", 0, 0.8, 0.05, { filt: { f: 800 } }); T(M(76), null, "triangle", 0.5, 0.3, 0.06); },
        lavafloor: () => { T(70, 50, "sawtooth", 0, 1.4, 0.12, { filt: { f: 300 } }); N(150, 400, 0, 1.3, 0.25, { type: "lowpass" }); for (let i = 0; i < 4; i++) T(300, 900, "sine", 0.3 + i * 0.22, 0.08, 0.06); },
        fireup: () => { N(300, 3000, 0, 0.6, 0.18, { q: 0.6 }); arp([60, 67, 72, 79], 0.06, "sawtooth", 0.3, 0.03, { filt: { f: 2500 } }); },
        blackhole: () => { T(900, 40, "sine", 0, 1.6, 0.25); T(1800, 60, "triangle", 0, 1.4, 0.05, { echo: 0.4 }); N(2000, 60, 0, 1.4, 0.2, { type: "lowpass" }); },
        reverse: () => { [84, 81, 77, 74, 72, 69, 65].forEach((n, i) => T(M(n), M(n) * 0.97, "triangle", i * 0.07, 0.12, 0.06, { echo: 0.2 })); T(1200, 200, "sine", 0, 0.6, 0.04); },
        wormhole: () => { for (let i = 0; i < 4; i++) T(200 + i * 100, 1600 - i * 200, "sine", i * 0.15, 0.4, 0.05, { echo: 0.5 }); T(60, 30, "sine", 0.5, 0.8, 0.2); },
        // the Celestial Rift: star chimes joining up, a wish's rising shimmer, a clean light, and a choir
        constellation: () => { [84, 88, 91, 96, 100].forEach((n, i) => T(M(n), null, "sine", i * 0.11, 0.7, 0.045, { echo: 0.5 })); T(M(60), M(72), "triangle", 0, 0.9, 0.04); },
        wish: () => { T(400, 2400, "sine", 0, 0.9, 0.05, { echo: 0.5, vib: 8 }); [79, 86, 91, 98].forEach((n, i) => T(M(n), null, "triangle", 0.5 + i * 0.08, 0.5, 0.04, { echo: 0.4 })); },
        purify: () => { Sound.chord(0, [64, 68, 71, 76], { type: "sine", d: 1.2, v: 0.03, echo: 0.45 }); [88, 92, 95, 100].forEach((n, i) => T(M(n), null, "triangle", 0.2 + i * 0.07, 0.4, 0.035, { echo: 0.3 })); },
        chorus: () => { Sound.chord(0, [60, 64, 67, 72], { type: "sine", d: 1.8, v: 0.03, echo: 0.5 }); Sound.chord(0.45, [62, 65, 69, 74], { type: "sine", d: 1.6, v: 0.025, echo: 0.5 }); T(M(84), M(88), "sine", 0.2, 1.2, 0.02, { vib: 5 }); },
    };
    // every boss move's sound, when it lands on you (charge sounds are shared by kind of attack)
    const BSND = {
        // Mega Unit X
        autocorrect: () => { [0, 0.09, 0.18].forEach((t, i) => T(M(72 - i * 5), null, "triangle", t, 0.07, 0.09)); T(M(55), M(67), "sine", 0.3, 0.35, 0.14); },
        lasers: () => { T(300, 1400, "triangle", 0, 0.7, 0.06, { vib: 26 }); T(1400, 200, "sine", 0.7, 0.35, 0.12); T(70, 40, "sine", 0.72, 0.4, 0.25); },
        captcha: () => { [76, 76, 83].forEach((n, i) => T(M(n), null, "sine", i * 0.13, 0.1, 0.1)); N(500, 500, 0.42, 0.25, 0.08, { q: 6 }); },
        powerdrain: () => { T(520, 40, "triangle", 0, 1.3, 0.13, { vib: 9 }); N(900, 80, 0.1, 1.1, 0.1, { type: "lowpass" }); },
        factory: () => { [0, 0.14, 0.28, 0.42].forEach((t, i) => { N(420 - i * 60, 140, t, 0.1, 0.14, { q: 2 }); T(130 - i * 18, 60, "sine", t, 0.16, 0.22); }); T(M(79), M(43), "sine", 0.6, 0.6, 0.09); },
        // Magma Wyrm
        gaze: () => { T(52, 62, "sine", 0, 1.5, 0.3, { vib: 4 }); T(M(51), M(50), "triangle", 0.15, 1.2, 0.08, { vib: 6 }); T(M(75), M(76), "sine", 0.5, 0.8, 0.035, { echo: 0.4 }); },
        wildfire: () => { N(300, 1100, 0, 0.8, 0.16, { type: "lowpass" }); for (let i = 0; i < 9; i++) N(700 + Math.random() * 900, 350, 0.15 + i * 0.09, 0.04, 0.09, { q: 3 }); },
        eggs: () => { [0, 0.2, 0.4].forEach((t, i) => { T(190 - i * 25, 85, "sine", t, 0.18, 0.28); N(600, 220, t + 0.03, 0.12, 0.1, { q: 2 }); }); },
        devour: () => { T(95, 38, "triangle", 0, 0.7, 0.2, { vib: 22 }); N(1100, 180, 0.35, 0.2, 0.2, { q: 1 }); T(160, 45, "sine", 0.36, 0.4, 0.35); N(500, 120, 0.55, 0.3, 0.14, { type: "lowpass" }); },
        rubout: () => { for (let i = 0; i < 3; i++) N(700 + i * 300, 300, i * 0.12, 0.3, 0.16, { q: 2 }); T(150, 70, "sine", 0.3, 0.3, 0.3); },
        crumple: () => { for (let i = 0; i < 6; i++) N(1500 + Math.random() * 1500, 600, i * 0.06, 0.3, 0.12, { q: 1.5 }); T(90, 50, "sine", 0.35, 0.3, 0.25); },
        thorns: () => { [0, 0.1, 0.2].forEach(t => T(1400, 300, "sawtooth", t, 0.12, 0.05, { filt: { f: 2000 } })); T(120, 60, "sine", 0.25, 0.4, 0.3); },
        petals: () => { N(800, 3000, 0, 1.2, 0.12, { q: 0.4 }); arp([79, 76, 72, 67], 0.12, "sine", 0.4, 0.05, { echo: 0.4 }); },
        hoot: () => { T(420, 380, "sine", 0, 0.28, 0.2, { vib: 10 }); T(420, 360, "sine", 0.35, 0.4, 0.2, { vib: 10 }); },
        acorns: () => { [0, 0.18].forEach(t => { T(1000, 500, "square", t, 0.05, 0.06); T(260, 120, "sine", t + 0.04, 0.2, 0.3); }); },
        sour: () => { T(300, 900, "sawtooth", 0, 0.3, 0.06, { filt: { f: 1500 } }); N(1500, 300, 0.1, 0.6, 0.2, { q: 1 }); T(180, 120, "square", 0.3, 0.3, 0.05, { filt: { f: 600 } }); },
        sticky: () => { T(200, 140, "sine", 0, 0.6, 0.2, { vib: 30 }); T(600, 300, "triangle", 0.4, 0.4, 0.06, { vib: 40 }); },
        ink: () => { N(600, 200, 0, 0.7, 0.3, { type: "lowpass" }); T(240, 80, "sine", 0, 0.5, 0.3); },
        whirl: () => { for (let i = 0; i < 5; i++) N(300 + i * 300, 1800 - i * 200, i * 0.12, 0.4, 0.1, { q: 3 }); T(150, 60, "sine", 0.4, 0.8, 0.2, { vib: 6 }); },
        freeze: () => { arp([91, 86, 84, 79], 0.04, "square", 0.25, 0.04); N(3000, 600, 0, 0.6, 0.15, { q: 2 }); T(100, 50, "sine", 0.1, 0.4, 0.3); },
        whiteout: () => { N(200, 1500, 0, 1.4, 0.22, { q: 0.4 }); N(1200, 300, 0.7, 1, 0.18, { q: 0.4 }); },
        lightning: () => { T(2000, 60, "sawtooth", 0, 0.3, 0.12, { crush: true }); N(2000, 80, 0.05, 1.3, 0.4, { type: "lowpass" }); },
        downpour: () => { N(1200, 900, 0, 1.6, 0.18, { q: 0.4 }); N(400, 300, 0, 1.6, 0.14, { type: "lowpass" }); [0.2, 0.5, 0.9, 1.2].forEach(t => T(1500, 2500, "sine", t, 0.05, 0.03)); },
        gale: () => { N(150, 1200, 0, 0.8, 0.22, { q: 0.6 }); N(1200, 200, 0.6, 0.8, 0.18, { q: 0.6 }); },
        twister: () => { for (let i = 0; i < 4; i++) N(400, 2000, i * 0.25, 0.3, 0.12, { q: 2 }); T(200, 400, "sine", 0, 1, 0.1, { vib: 20 }); },
        riddle: () => { T(M(62), null, "triangle", 0, 0.3, 0.08); T(M(66), null, "triangle", 0.2, 0.3, 0.08); T(M(61), null, "triangle", 0.4, 0.5, 0.08, { vib: 8 }); },
        sandblast: () => { N(900, 2500, 0, 1, 0.24, { q: 0.5 }); T(110, 60, "sine", 0, 0.5, 0.25); },
        mirror: () => { T(M(84), M(72), "sine", 0, 0.5, 0.08, { echo: 0.5 }); T(M(72), M(84), "sine", 0, 0.5, 0.08, { echo: 0.5 }); },
        confetti: () => { T(100, 50, "sine", 0, 0.3, 0.4); N(500, 3000, 0, 0.5, 0.2, { q: 0.6 }); arp([79, 84, 88], 0.08, "square", 0.1, 0.03); },
        glitch: () => { for (let i = 0; i < 7; i++) T(200 + Math.random() * 1200, null, "square", i * 0.05, 0.05, 0.05, { crush: true }); },
        lag: () => { [76, 74, 72, 69].forEach((n, i) => T(M(n), M(n) * 0.9, "square", i * 0.14, 0.12, 0.04)); T(400, 100, "sawtooth", 0.5, 0.4, 0.04, { filt: { f: 800 } }); },
        static: () => { N(2500, 2400, 0, 1.2, 0.12, { q: 0.3 }); T(60, 60, "sawtooth", 0, 1.2, 0.04, { filt: { f: 300 } }); },
        haunting: () => { T(300, 600, "sine", 0, 1.4, 0.07, { vib: 30, echo: 0.6 }); T(310, 200, "sine", 0.4, 1.2, 0.05, { vib: 25, echo: 0.6 }); },
        graveyard: () => { T(M(40), M(38), "sine", 0, 1.4, 0.2, { echo: 0.5 }); T(M(52), M(51), "triangle", 0.02, 1.0, 0.07); T(M(33), M(31), "sine", 0.7, 1.2, 0.18); },
        gravity: () => { T(500, 40, "sine", 0, 1.2, 0.3); T(250, 30, "triangle", 0.1, 1, 0.08); },
        flare: () => { T(400, 3000, "sine", 0, 0.5, 0.06); N(500, 4000, 0, 0.8, 0.2, { q: 0.4 }); T(3000, 300, "triangle", 0.5, 0.8, 0.04, { echo: 0.5 }); },
        collapse: () => { T(200, 30, "sawtooth", 0, 1.1, 0.12, { filt: { f: 400 } }); for (let i = 0; i < 5; i++) T(900 - i * 120, 300, "square", 0.2 + i * 0.12, 0.06, 0.04); },
        // the moves added when every boss got 5
        inkblot: () => { N(400, 120, 0, 0.6, 0.3, { type: "lowpass" }); T(180, 60, "sine", 0, 0.4, 0.3); T(900, 300, "triangle", 0.15, 0.2, 0.05); },
        nobackspace: () => { T(1200, 1100, "sawtooth", 0, 0.5, 0.03, { filt: { f: 2000 } }); N(2500, 1800, 0, 0.6, 0.08, { q: 4 }); T(300, 200, "square", 0.5, 0.2, 0.05); },
        fakecheck: () => { T(M(76), M(74), "square", 0, 0.1, 0.05); T(M(70), M(68), "square", 0.12, 0.2, 0.05); N(1800, 900, 0.1, 0.4, 0.1, { q: 3 }); },
        minion: () => { for (let i = 0; i < 6; i++) T(500 + Math.random() * 400, 300, "square", i * 0.07, 0.05, 0.04); T(160, 120, "sine", 0.4, 0.3, 0.2); },
        drain: () => { T(1200, 80, "sawtooth", 0, 1, 0.06, { filt: { f: 1500 } }); N(1500, 100, 0, 1, 0.12, { q: 1 }); },
        seal: () => { for (let i = 0; i < 4; i++) N(300 + i * 100, 900, i * 0.1, 0.3, 0.1, { q: 2 }); T(M(40), null, "triangle", 0.4, 0.5, 0.15); },
        darkcreep: () => { T(M(45), M(33), "sine", 0, 1.6, 0.18, { vib: 3 }); T(M(52), M(40), "triangle", 0.2, 1.4, 0.05, { echo: 0.4 }); },
        ambush: () => { N(500, 3000, 0, 0.3, 0.15, { q: 1 }); T(90, 50, "sine", 0.25, 0.3, 0.35); },
        steal: () => { T(900, 1500, "triangle", 0, 0.1, 0.08); T(1500, 600, "triangle", 0.1, 0.2, 0.06); N(1200, 3000, 0.1, 0.3, 0.1, { q: 2 }); },
        jitter: () => { for (let i = 0; i < 10; i++) T(800 + (i % 2) * 400, null, "square", i * 0.05, 0.04, 0.03); },
        bubble: () => { T(200, 700, "sine", 0, 0.5, 0.15, { vib: 10 }); T(600, 800, "sine", 0.4, 0.3, 0.08, { vib: 25 }); },
        fumble: () => { T(700, 200, "sine", 0, 0.3, 0.15, { vib: 40 }); T(400, 900, "triangle", 0.25, 0.2, 0.05); },
        tidal: () => { N(150, 1500, 0, 0.8, 0.25, { q: 0.5 }); N(1500, 150, 0.6, 1, 0.22, { q: 0.5 }); },
        backwards: () => { [79, 76, 72, 67].forEach((n, i) => T(M(n), M(n) * 0.95, "triangle", i * 0.09, 0.12, 0.06)); N(500, 1500, 0, 0.5, 0.1, { q: 1 }); },
        shrink: () => { T(800, 200, "sine", 0, 0.7, 0.1); T(600, 150, "triangle", 0.1, 0.6, 0.05); N(300, 120, 0, 0.6, 0.15, { type: "lowpass" }); },
        avalanche: () => { N(120, 400, 0, 1.6, 0.35, { type: "lowpass" }); T(55, 40, "sine", 0, 1.4, 0.35); },
        slowmo: () => { T(400, 100, "sine", 0, 1.2, 0.12, { vib: 2 }); T(300, 75, "triangle", 0.1, 1.1, 0.05); },
        shatter: () => { for (let i = 0; i < 6; i++) T(2000 + Math.random() * 1500, 1200, "triangle", i * 0.04, 0.12, 0.04); N(3000, 900, 0, 0.5, 0.12, { q: 3 }); },
        halffog: () => { N(200, 800, 0, 1.2, 0.2, { q: 0.6 }); T(110, 90, "sine", 0, 1, 0.15, { vib: 4 }); },
        quake: () => { T(45, 35, "sawtooth", 0, 1.2, 0.2, { filt: { f: 200 } }); N(200, 80, 0, 1.2, 0.3, { type: "lowpass" }); },
        ward: () => { T(500, 800, "triangle", 0, 0.15, 0.08); N(1200, 2400, 0, 0.4, 0.1, { q: 2 }); T(M(84), null, "sine", 0.15, 0.4, 0.04); },
        upside: () => { for (let i = 0; i < 8; i++) T(400 + i * 120, null, "sine", i * 0.05, 0.08, 0.05); for (let i = 0; i < 8; i++) T(1400 - i * 120, null, "sine", 0.4 + i * 0.05, 0.08, 0.05); },
        flicker: () => { N(400, 900, 0, 1, 0.12, { q: 0.5 }); T(M(72), null, "sine", 0.2, 0.6, 0.03, { echo: 0.5 }); },
        haste: () => { T(200, 2000, "sawtooth", 0, 0.5, 0.05, { filt: { f: 2500 } }); N(400, 4000, 0, 0.5, 0.15, { q: 0.8 }); },
        mirageclue: () => { T(M(84), M(86), "sine", 0, 0.8, 0.05, { vib: 20, echo: 0.5 }); T(M(79), M(77), "sine", 0.2, 0.8, 0.04, { vib: 20, echo: 0.5 }); },
        shift: () => { N(500, 1200, 0, 0.6, 0.18, { q: 0.8 }); T(200, 300, "triangle", 0, 0.5, 0.08); },
        curse: () => { T(M(62), M(61), "sawtooth", 0, 0.4, 0.05, { filt: { f: 1200 } }); T(M(68), M(67), "sawtooth", 0.3, 0.6, 0.05, { filt: { f: 1200 } }); },
        clueswap: () => { for (let i = 0; i < 6; i++) T(i % 2 ? 900 : 600, null, "triangle", i * 0.08, 0.06, 0.05); },
        bomb: () => { T(300, 100, "sine", 0, 0.3, 0.3); for (let i = 0; i < 4; i++) T(1500, null, "square", 0.3 + i * 0.25, 0.03, 0.04); },
        taunt: () => { [60, 64, 67, 72].forEach((n, i) => T(M(n), null, "square", i * 0.1, 0.12, 0.05)); T(M(84), null, "triangle", 0.45, 0.4, 0.06); },
        comboban: () => { T(400, 120, "square", 0, 0.3, 0.08, { crush: true }); T(300, 90, "square", 0.25, 0.3, 0.08, { crush: true }); },
        echo: () => { for (let i = 0; i < 4; i++) T(M(76), null, "square", i * 0.15, 0.08, 0.06 * (1 - i * 0.2), { echo: 0.4 }); },
        mask: () => { for (let i = 0; i < 8; i++) T(200 + Math.random() * 2000, null, "square", i * 0.04, 0.04, 0.04, { crush: true }); },
        snowfight: () => { T(300, 180, "sine", 0, 0.5, 0.05); T(1200, 500, "sine", 0.4, 0.2, 0.03); },
        spears: () => { T(1500, 800, "triangle", 0, 0.6, 0.04); T(900, 300, "sawtooth", 0.5, 0.4, 0.04); },
        blizzard: () => { T(260, 140, "sine", 0, 1.2, 0.05); T(500, 300, "triangle", 0.4, 0.8, 0.03); },
        forks: () => { T(300, 900, "sine", 0, 1.2, 0.04); T(90, 160, "sawtooth", 0, 0.6, 0.05); },
        storm: () => { T(200, 110, "sine", 0, 1.4, 0.05); T(900, 300, "triangle", 0.5, 0.6, 0.025); },
        drains: () => { T(220, 90, "sine", 0, 1, 0.05); T(500, 150, "triangle", 0.3, 0.7, 0.03); },
        shock: () => { T(80, 50, "sawtooth", 0, 0.8, 0.06); T(300, 120, "square", 0.3, 0.4, 0.03); },
        lanes: () => { T(240, 560, "sawtooth", 0, 1.3, 0.04); T(1200, 700, "sine", 0.3, 0.8, 0.025); },
        cyclone: () => { T(110, 340, "sawtooth", 0, 1.1, 0.06); T(700, 220, "sine", 0.2, 0.8, 0.03); },
        turb: () => { T(90, 130, "square", 0, 0.9, 0.04); T(400, 220, "triangle", 0.4, 0.5, 0.03); },
        dogfight: () => { T(160, 650, "sawtooth", 0, 0.9, 0.05); T(1300, 500, "square", 0.3, 0.3, 0.03); },
        hoard: () => { T(620, 320, "sawtooth", 0, 1.1, 0.04); T(1700, 1100, "sine", 0.4, 0.5, 0.025); },
        cartouche: () => { T(180, 260, "triangle", 0, 1, 0.05); T(900, 1300, "sine", 0.4, 0.5, 0.025); },
        tunnel: () => { T(70, 110, "sawtooth", 0, 1.2, 0.05); T(300, 140, "triangle", 0.3, 0.6, 0.025); },
        guards: () => { T(100, 160, "sawtooth", 0, 1.2, 0.05); T(400, 300, "square", 0.3, 0.4, 0.03); },
        sandstorm: () => { T(120, 70, "sawtooth", 0, 1.6, 0.05); T(600, 250, "sine", 0.3, 0.8, 0.02); },
        poison: () => { T(130, 90, "sawtooth", 0, 1, 0.04); T(260, 180, "sine", 0.4, 0.6, 0.03); },
        carouselx: () => { [0, 0.15, 0.3, 0.45, 0.6, 0.75].forEach((t, i) => T(M([72, 76, 79, 84, 79, 76][i]), null, "triangle", t, 0.18, 0.05, { echo: 0.35 })); T(M(41), null, "sawtooth", 0, 1.1, 0.03, { filt: { f: 600 }, vib: 7 }); },
        bomber: () => { T(700, 1400, "sine", 0, 0.5, 0.05, { vib: 11 }); T(220, 110, "sawtooth", 0.4, 0.5, 0.045); N(3000, 1200, 0.5, 0.3, 0.04, { q: 4 }); },
        cards: () => { [0, 0.1, 0.2, 0.3].forEach((t, i) => { N(2600 - i * 300, 1500, t, 0.05, 0.07, { q: 6 }); }); T(M(67), M(72), "square", 0.4, 0.25, 0.04); T(M(60), null, "triangle", 0.65, 0.3, 0.04); },
        fireworks: () => { T(260, 1600, "sawtooth", 0, 0.8, 0.04); N(2500, 600, 0.8, 0.35, 0.06, { q: 2 }); T(M(88), M(95), "sine", 0.85, 0.4, 0.04, { echo: 0.4 }); },
        scanline: () => { T(150, 1200, "sawtooth", 0, 0.9, 0.04); [0.9, 1.0, 1.1].forEach((t, i) => T(M(88 + i * 3), null, "square", t, 0.08, 0.04)); N(5000, 2000, 0.9, 0.4, 0.03, { q: 5 }); },
        inputlag: () => { T(900, 120, "square", 0, 0.7, 0.04, { vib: 14 }); T(M(55), M(52), "sawtooth", 0.2, 0.7, 0.04, { filt: { f: 500 } }); },
        stuckkey: () => { [0, 0.09, 0.18, 0.27].forEach(t => T(200, 190, "square", t, 0.05, 0.06)); T(M(40), null, "sawtooth", 0.35, 0.5, 0.04, { filt: { f: 400 } }); },
        snake: () => { T(M(60), M(72), "square", 0, 0.14, 0.045); T(M(64), M(76), "square", 0.14, 0.14, 0.045); T(M(67), M(79), "square", 0.28, 0.14, 0.045); T(M(72), M(60), "sawtooth", 0.5, 0.6, 0.04, { vib: 6 }); },
        pickgrid: () => { [76, 79, 83].forEach((n, i) => T(M(n), null, "sine", i * 0.12, 0.14, 0.05)); N(3000, 3000, 0.4, 0.06, 0.05, { q: 8 }); T(M(55), M(52), "square", 0.5, 0.3, 0.035); },
        surge: () => { T(70, 400, "sawtooth", 0, 0.8, 0.05, { vib: 22 }); [0.5, 0.62, 0.74].forEach(t => N(5500, 5500, t, 0.05, 0.06, { q: 3 })); T(M(36), null, "square", 0.85, 0.3, 0.05); },
        haze: () => { T(60, 95, "sine", 0, 1.0, 0.1); T(M(50), M(52), "triangle", 0.2, 0.8, 0.03, { vib: 9 }); N(1500, 600, 0.4, 0.5, 0.04, { q: 2 }); },
        sparks: () => { N(3500, 1500, 0, 0.5, 0.05, { q: 4 }); [0.1, 0.22, 0.34, 0.5].forEach((t, i) => T(M(88 - i * 3), null, "sine", t, 0.12, 0.035)); T(M(38), null, "sawtooth", 0.4, 0.7, 0.04); },
        brood: () => { [0, 0.12, 0.24].forEach((t, i) => T(500 + i * 120, 900 + i * 100, "triangle", t, 0.14, 0.05)); T(M(43), M(50), "sawtooth", 0.4, 0.5, 0.04); },
        dragonfire: () => { T(80, 34, "sawtooth", 0, 1.5, 0.12, { vib: 16 }); N(800, 3000, 0.3, 1.0, 0.07, { q: 1 }); T(M(31), null, "square", 0.6, 0.8, 0.04); },
        horizon: () => { T(50, 28, "sine", 0, 1.6, 0.12, { vib: 7 }); [0.2, 0.5, 0.8, 1.1].forEach((t, i) => T(900 - i * 150, 100, "sine", t, 0.4, 0.035)); },
        mooncrush: () => { T(M(36), M(34), "sawtooth", 0, 1.4, 0.07, { filt: { f: 500 } }); [0.4, 0.8, 1.2].forEach(t => N(300, 120, t, 0.18, 0.08, { q: 1 })); T(M(60), M(48), "triangle", 1.3, 0.5, 0.04); },
        wormhole: () => { T(M(48), M(84), "sine", 0, 1.3, 0.05, { vib: 5, echo: 0.4 }); [0, 0.15, 0.3].forEach((t, i) => T(M(72 + i * 7), null, "triangle", 0.9 + t, 0.2, 0.04)); },
        vents: () => { for (let i = 0; i < 5; i++) N(500 + i * 120, 200, i * 0.16, 0.3, 0.05, { q: 1.2 }); T(M(33), M(40), "sawtooth", 0, 1.1, 0.06, { vib: 9 }); },
        magmarocks: () => { T(M(48), M(30), "sawtooth", 0, 0.7, 0.06); [0.7, 0.95, 1.15].forEach(t => N(250, 70, t, 0.3, 0.08, { q: 1 })); },
        lavarise: () => { T(M(30), M(22), "sawtooth", 0, 1.6, 0.09, { vib: 16 }); N(300, 80, 0.4, 1.4, 0.06, { q: 0.8 }); T(M(40), M(50), "triangle", 1.6, 0.6, 0.05); },
        lavashield: () => { T(M(55), M(67), "sawtooth", 0, 0.8, 0.05); T(M(70), M(50), "square", 0.9, 0.5, 0.05); [1.5, 1.7, 1.9].forEach(t => T(M(43), null, "sine", t, 0.2, 0.05)); },
        minions: () => { for (let i = 0; i < 6; i++) T(M(34 + (i % 3) * 3), M(32), "square", i * 0.17, 0.12, 0.05); N(400, 120, 0, 1, 0.04, { q: 1 }); },
        cursorheat: () => { T(M(60), M(84), "sine", 0, 1.4, 0.05, { vib: 10 }); N(900, 1800, 0.2, 1, 0.025, { q: 3 }); },
        anchor: () => { T(M(30), M(24), "sawtooth", 0, 0.5, 0.07); [0.5, 0.7, 0.9].forEach(t => N(2200, 900, t, 0.1, 0.05, { q: 4 })); T(M(55), M(70), "triangle", 1.2, 0.9, 0.05, { vib: 5 }); },
        sirens: () => { [0, 0.3, 0.6, 0.9].forEach((t, i) => T(M(79 + (i % 2) * 5), M(81 + (i % 2) * 5), "sine", t, 0.4, 0.04, { vib: 6, echo: 0.3 })); },
        waterball: () => { T(M(48), M(72), "sine", 0, 1.1, 0.05, { vib: 7 }); N(700, 1500, 0, 1, 0.03, { q: 3 }); T(M(40), M(28), "sawtooth", 1.3, 0.35, 0.07); N(500, 100, 1.3, 0.4, 0.07, { q: 1 }); },
        crosscur: () => { for (let i = 0; i < 6; i++) T(M(50 - i), M(46 - i), "sine", i * 0.14, 0.3, 0.035); N(400, 900, 0, 0.9, 0.025, { q: 2 }); },
        spout: () => { for (let i = 0; i < 7; i++) T(M(50 + i * 2), M(56 + i * 2), "sawtooth", i * 0.11, 0.22, 0.04, { vib: 8 }); N(900, 300, 0, 0.9, 0.04, { q: 2 }); },
        burrowline: () => { T(M(31), M(40), "sawtooth", 0, 1.1, 0.07, { vib: 11 }); [0.5, 0.8, 1.1].forEach(t => N(240, 90, t, 0.25, 0.06, { q: 1.4 })); T(M(26), M(22), "triangle", 1.2, 0.6, 0.06); },
        sandpit: () => { T(M(38), M(28), "sine", 0, 1.5, 0.07, { vib: 4, echo: 0.3 }); [0, 0.3, 0.6, 0.9].forEach(t => N(500, 120, t, 0.3, 0.035, { q: 0.8 })); },
        sandroar: () => { T(M(34), M(24), "sawtooth", 0, 1.2, 0.08, { vib: 20 }); T(M(46), M(33), "square", 0.1, 0.9, 0.04, { vib: 16 }); N(1200, 200, 0.2, 1.2, 0.05, { q: 1 }); T(M(22), M(20), "triangle", 1.5, 0.7, 0.07); },
        shaky: () => { for (let i = 0; i < 10; i++) T(M(28 + (i % 3)), M(26), "triangle", i * 0.09, 0.14, 0.05); N(180, 80, 0, 1, 0.04, { q: 1 }); },
        acorntoss: () => { T(M(64), M(52), "triangle", 0, 0.3, 0.05); [0.2, 0.34].forEach(t => T(M(48), M(44), "square", t, 0.14, 0.04)); },
        alarm: () => { [0, 0.16, 0.32].forEach(t => T(2200, 3000, "sawtooth", t, 0.14, 0.04, { vib: 40 })); },
        forgetful: () => { T(M(55), M(52), "triangle", 0, 0.25, 0.05); T(M(52), M(47), "triangle", 0.25, 0.4, 0.05); N(600, 200, 0, 0.5, 0.04, { q: 1 }); },
        stampede: () => { for (let i = 0; i < 6; i++) T(M(38 + (i % 2) * 2), M(34), "sawtooth", i * 0.12, 0.16, 0.05); N(300, 100, 0, 0.9, 0.05, { q: 1 }); },
        treehole: () => { T(M(34), M(40), "sawtooth", 0, 1.4, 0.07, { vib: 6 }); [0.3, 0.6, 0.9].forEach(t => T(M(60 + t * 8), null, "sine", t, 0.4, 0.03)); },
        arrows: () => { [0, 0.1, 0.2].forEach((t, i) => T(1800 - i * 200, 400, "sawtooth", t, 0.4, 0.035)); T(M(88), M(95), "sine", 0.45, 0.6, 0.04); },
        holyspears: () => { T(M(40), M(33), "sawtooth", 0, 0.5, 0.06); [0.15, 0.3, 0.45].forEach((t, i) => T(M(76 + i * 4), null, "square", t, 0.2, 0.03)); },
        bookread: () => { Sound.chord(0, [57, 61, 64, 69], { type: "triangle", d: 1.6, v: 0.04 }); N(2400, 900, 0.2, 0.5, 0.05, { q: 3 }); },
        pull: () => { T(90, 60, "sawtooth", 0, 0.7, 0.07); T(200, 110, "sine", 0.3, 0.4, 0.04); },
        net: () => { T(500, 900, "sine", 0, 0.4, 0.04); T(900, 500, "sine", 0.25, 0.3, 0.03); },
        implode: () => { T(110, 55, "sine", 0, 1, 0.07); T(260, 90, "sawtooth", 0.5, 0.5, 0.05); },
        fizz: () => { T(380, 900, "sine", 0, 0.5, 0.05); T(1200, 700, "triangle", 0.15, 0.4, 0.03); },
        paw: () => { T(200, 300, "sine", 0, 0.45, 0.06); T(140, 90, "triangle", 0.3, 0.4, 0.05); },
        river: () => { T(150, 110, "sine", 0, 0.7, 0.06); T(220, 130, "triangle", 0.25, 0.5, 0.04); },
        quiz: () => { T(330, 270, "sine", 0, 0.3, 0.06); T(300, 240, "sine", 0.3, 0.35, 0.06); },
        peck: () => { T(900, 400, "square", 0, 0.05, 0.06); T(900, 400, "square", 0.12, 0.05, 0.06); T(900, 400, "square", 0.24, 0.05, 0.06); },
        fireflies: () => { T(200, 60, "sine", 0, 0.8, 0.06); T(900, 1300, "sine", 0.3, 0.3, 0.025); },
        barrage: () => { T(340, 270, "sine", 0, 0.4, 0.05); T(140, 60, "square", 0.3, 0.3, 0.07); },
        trellis: () => { T(180, 330, "triangle", 0, 0.5, 0.06); T(660, 990, "sine", 0.3, 0.2, 0.04); },
        fig: () => { T(80, 140, "sawtooth", 0, 0.6, 0.08); T(130, 90, "square", 0.2, 0.4, 0.05); },
        erasers: () => { T(520, 160, "triangle", 0, 0.3, 0.07); T(200, 90, "square", 0.3, 0.14, 0.08); },
        underline: () => { T(420, 300, "sawtooth", 0, 0.45, 0.05); T(300, 240, "sawtooth", 0.2, 0.4, 0.04); },
        chase: () => { T(200, 140, "square", 0, 0.12, 0.08); T(260, 90, "sawtooth", 0.12, 0.3, 0.09); },
        creases: () => { T(140, 90, "triangle", 0, 0.4, 0.1); T(900, 300, "sawtooth", 0.05, 0.25, 0.05); },
        blotter: () => { T(110, 60, "sine", 0, 0.7, 0.14); T(220, 90, "triangle", 0.1, 0.5, 0.05); },
        circles: () => { T(330, 220, "sawtooth", 0, 0.5, 0.06); T(300, 200, "sawtooth", 0.15, 0.4, 0.05); },
        appeal: () => { T(800, 500, "square", 0, 0.12, 0.06); T(600, 300, "square", 0.14, 0.2, 0.07); },
        splat: () => { N(300, 100, 0, 0.4, 0.15, { type: "lowpass" }); T(250, 120, "sawtooth", 0, 0.3, 0.06); },
        honey: () => { T(140, 90, "sine", 0, 0.6, 0.1); T(180, 100, "triangle", 0.2, 0.4, 0.05); },
        gumdrops: () => { for (let i = 0; i < 5; i++) T(500 + (i % 3) * 180, null, "triangle", i * 0.07, 0.06, 0.05); },
        bloat: () => { T(200, 700, "sine", 0, 0.8, 0.07); },
        butter: () => { T(200, 120, "sine", 0, 0.4, 0.08); T(500, 250, "triangle", 0.15, 0.3, 0.04); },
        tentacle: () => { T(90, 60, "sawtooth", 0, 0.7, 0.08, { filt: { f: 400 } }); N(200, 80, 0, 0.5, 0.1, { type: "lowpass" }); },
        plughole: () => { T(300, 60, "sine", 0, 0.9, 0.08); N(800, 100, 0, 0.8, 0.1, { q: 1 }); },
        crabs: () => { for (let i = 0; i < 6; i++) T(900 + (i % 2) * 400, null, "square", i * 0.06, 0.03, 0.04); },
        current: () => { T(180, 420, "sine", 0, 0.6, 0.07); N(400, 1200, 0.1, 0.5, 0.08, { q: 1 }); },
        crush: () => { T(120, 45, "sine", 0, 0.9, 0.1); T(300, 100, "sawtooth", 0.1, 0.6, 0.04, { filt: { f: 500 } }); },
        cubes: () => { T(1500, 700, "triangle", 0, 0.4, 0.05); T(2100, 900, "triangle", 0.1, 0.3, 0.04); },
        drifts: () => { N(300, 100, 0, 0.6, 0.12, { type: "lowpass" }); T(150, 100, "sine", 0, 0.5, 0.08); },
        icicles: () => { for (let i = 0; i < 4; i++) T(1700 - i * 200, null, "triangle", i * 0.08, 0.1, 0.04); },
        cold: () => { T(1500, 500, "triangle", 0, 0.5, 0.05); T(1000, 400, "sine", 0.2, 0.4, 0.04); },
        plates: () => { T(160, 50, "sawtooth", 0, 0.7, 0.08); N(100, 800, 0.1, 0.4, 0.1, { q: 1 }); },
        acornhaul: () => { [72, 76, 79, 83].forEach((n, i) => T(M(n), null, "triangle", i * 0.1, 0.08, 0.06)); },
        walnuts: () => { [0, 0.14, 0.28, 0.42].forEach((t, i) => { N(900, 1600, t, 0.08, 0.06, { q: 2 }); T(i % 2 ? 320 : 400, null, "triangle", t, 0.1, 0.05); }); },
        tuner: () => { N(2500, 2400, 0, 0.9, 0.1, { q: 0.3 }); T(220, 880, "sawtooth", 0.1, 0.8, 0.04, { filt: { f: 900 } }); },
        hedge: () => { T(120, 220, "sawtooth", 0, 0.5, 0.06); T(300, 500, "triangle", 0.2, 0.3, 0.05); },
        brush: () => { N(700, 3000, 0, 0.6, 0.12, { q: 1.5 }); },
        aphids: () => { for (let i = 0; i < 6; i++) T(500 + Math.random() * 500, null, "square", i * 0.07, 0.04, 0.04); },
        vine: () => { T(90, 180, "sawtooth", 0, 0.7, 0.07, { filt: { f: 500 } }); },
        weeds: () => { N(300, 900, 0, 0.5, 0.15, { q: 1 }); T(220, 330, "triangle", 0.1, 0.35, 0.05); },
        jumble: () => { for (let i = 0; i < 4; i++) T([523, 392, 659, 440][i], null, "triangle", i * 0.09, 0.1, 0.05); },
        pinball: () => { for (let i = 0; i < 4; i++) T(300 + i * 180, null, "square", i * 0.08, 0.05, 0.05); },
        lantern: () => { T(220, 55, "sine", 0, 1, 0.09); N(120, 60, 0, 0.9, 0.1, { type: "lowpass" }); },
        swoop: () => { N(1500, 300, 0, 0.5, 0.12, { q: 1 }); T(400, 150, "sawtooth", 0.1, 0.4, 0.04); },
        raid: () => { for (let i = 0; i < 5; i++) T(700 + (i % 2) * 300, null, "triangle", i * 0.07, 0.05, 0.05); },
        banshee: () => { T(500, 1700, "sawtooth", 0, 1.2, 0.05, { vib: 40, echo: 0.6 }); T(520, 1100, "sine", 0.1, 1.1, 0.06, { vib: 55, echo: 0.6 }); T(250, 180, "sine", 0.6, 0.9, 0.05); },
        books: () => { N(300, 2000, 0, 0.4, 0.2, { q: 1 }); T(220, 90, "sine", 0.3, 0.3, 0.3); T(1200, 500, "triangle", 0.4, 0.3, 0.05); },
        scraps: () => { for (let i = 0; i < 3; i++) N(2500, 900, i * 0.12, 0.3, 0.15, { q: 2 }); },
        powerup: () => { T(80, 300, "sawtooth", 0, 1.2, 0.08, { filt: { f: 600 } }); N(100, 800, 0, 1.2, 0.2, { type: "lowpass" }); },
        snapfinish: () => { T(100, 3000, "sawtooth", 0, 0.4, 0.06, { filt: { f: 3000 } }); T(3000, 200, "sine", 0.4, 0.4, 0.06, { echo: 0.5 }); },
        vowels: () => { T(600, 50, "sine", 0, 1.4, 0.25); N(2500, 80, 0, 1.3, 0.2, { type: "lowpass" }); },
        // the Cursed Angel: a falling choir chord as the rays drop, wings beating, a holy hum, pages snatched, coins taken
        judgment: () => { Sound.chord(0, [57, 64, 69, 72, 76], { type: "sine", d: 1.2, v: 0.035, echo: 0.4 }); T(2400, 300, "sine", 0.1, 0.6, 0.06); T(120, 60, "sine", 0.35, 0.6, 0.3); N(3000, 600, 0.3, 0.7, 0.12, { q: 1 }); },
        wings: () => { for (let i = 0; i < 4; i++) N(300, 1200, i * 0.22, 0.28, 0.14, { q: 0.8 }); T(M(45), M(44), "sawtooth", 0, 1.2, 0.03, { filt: { f: 700 } }); },
        holylight: () => { Sound.chord(0, [72, 76, 79, 84], { type: "sine", d: 1.6, v: 0.03, echo: 0.5 }); T(1800, 2400, "sine", 0, 1.2, 0.03, { vib: 6 }); },
        scripture: () => { N(1800, 700, 0, 0.35, 0.16, { q: 2 }); N(1400, 500, 0.18, 0.35, 0.14, { q: 2 }); T(M(62), M(57), "triangle", 0.3, 0.6, 0.06); },
        tithe: () => { [88, 84, 81].forEach((n, i) => T(M(n), null, "square", i * 0.1, 0.12, 0.03)); T(M(57), M(50), "sine", 0.35, 0.7, 0.08, { echo: 0.4 }); },
        // its second five: a lance of light, a decree, an ascension, a trumpet, penance
        lance: () => { Sound.chord(0, [52, 59, 64, 71, 76], { type: "sine", d: 1.4, v: 0.03, echo: 0.5 }); T(3200, 200, "sawtooth", 0.2, 0.5, 0.025, { filt: { f: 2600 } }); T(90, 40, "sine", 0.45, 0.8, 0.3); N(4000, 500, 0.45, 0.8, 0.12, { q: 0.6 }); },
        decree: () => { T(M(40), null, "triangle", 0, 0.5, 0.14); N(400, 120, 0, 0.3, 0.16, { q: 1.5 }); Sound.chord(0.25, [62, 65, 69, 74], { type: "sine", d: 1.4, v: 0.028, echo: 0.4 }); },
        ascend: () => { [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => T(M(n), null, "triangle", i * 0.05, 0.4, 0.035, { echo: 0.3 })); T(400, 1600, "sine", 0, 1, 0.03, { vib: 4 }); },
        trumpet: () => { [[67, 0], [67, 0.14], [72, 0.28], [76, 0.5]].forEach(([n, t]) => { T(M(n), null, "sawtooth", t, t === 0.5 ? 0.9 : 0.12, 0.05, { filt: { f: 2200 } }); T(M(n - 12), null, "square", t, t === 0.5 ? 0.9 : 0.12, 0.02, { filt: { f: 900 } }); }); N(200, 1600, 0.5, 0.6, 0.1, { q: 0.7 }); },
        penance: () => { for (let i = 0; i < 3; i++) N(2400, 1200, i * 0.11, 0.12, 0.14, { q: 4 }); T(M(38), null, "sine", 0.3, 1.4, 0.16, { echo: 0.5 }); T(M(45), null, "sine", 0.3, 1.4, 0.06, { echo: 0.5 }); },
    };
    // recorded sounds (CC0, Kenney.nl, see audio/CREDITS.txt) layered under the synthesized ones: [file, speed]
    const SMP = { junk: ["ink"], erase: ["scratch"], shield: ["field"], stutter: ["pluck"], vines: ["creak"], sun: ["confirm"], knock: ["plank"], bury: ["grass"],
        hint: ["glass"], slow: ["goo"], super: ["laser"], reflect: ["bong"], cleanse: ["drop"], bubble: ["bubble"], undo: ["rewind"], freeze: ["ice"],
        delay: ["snowstep"], armor: ["iceheavy"], wash: ["splash"], counter: ["rumble"], lucky: ["lucky"], scatter: ["cloth"], silver: ["chime"], time: ["rise"],
        sand: ["sand"], quicksand: ["goo", 0.7], check: ["question"], blind: ["punch"], hypno: ["pluck2"], crash: ["crunch"], chomp: ["retro"], cheat: ["retro2"],
        extralife: ["jingle-life"], autofill: ["click"], overclock: ["zap"], firewall: ["field2"], calm: ["back"], haunt: ["creak2"], ghost: ["page"], hot: ["thruster"],
        lavafloor: ["rumble2"], fireup: ["thruster2"], blackhole: ["engine"], reverse: ["rewind2"], wormhole: ["warp"],
        constellation: ["glass", 1.5], wish: ["lucky", 1.2], purify: ["chime", 1.3], chorus: ["bell", 1.2] };
    const BSMP = { rubout: ["scratch2"], crumple: ["grass"], thorns: ["knife"], petals: ["cloth4"], acorns: ["plank2"], sour: ["goo", 1.3], sticky: ["goo", 0.6],
        ink: ["punch2"], whirl: ["drop3"], freeze: ["ice2"], whiteout: ["snowstep2"], lightning: ["crunch2"], downpour: ["splash", 0.8], gale: ["sand", 1.3], twister: ["switch"],
        riddle: ["question2"], sandblast: ["step"], mirror: ["glass4"], confetti: ["punch", 1.4], glitch: ["glitch"], lag: ["glitch2"], static: ["noise"],
        haunting: ["creak3"], graveyard: ["door", 0.8], gravity: ["engine2"], flare: ["laser3"], collapse: ["metal"],
        inkblot: ["ink"], nobackspace: ["scratch"], fakecheck: ["question", 0.8], minion: ["goo", 1.6], drain: ["rewind2", 0.8], seal: ["creak"], darkcreep: ["engine", 0.7],
        ambush: ["plank"], steal: ["coin"], jitter: ["glitch2", 1.3], bubble: ["bubble", 0.8], fumble: ["goo", 1.1], tidal: ["splash", 0.7], backwards: ["rewind"],
        shrink: ["engine2", 1.3], avalanche: ["rumble"], slowmo: ["ice", 0.6], shatter: ["iceheavy"], halffog: ["splash"], quake: ["rumble2"], ward: ["field"],
        upside: ["rise"], flicker: ["chime", 0.8], haste: ["thruster2", 1.3], mirageclue: ["chime"], shift: ["sand"], curse: ["knife", 0.8], clueswap: ["click"],
        bomb: ["latch"], taunt: ["bell", 1.2], comboban: ["pluck", 0.7], echo: ["retro2", 0.8], mask: ["cloth", 0.7], 
        banshee: ["creak2", 1.3], books: ["punch"], scraps: ["page"], powerup: ["thruster", 0.6], 
        snapfinish: ["warp", 1.4], vowels: ["engine", 0.5],
        judgment: ["laser3", 0.7], wings: ["cloth4", 0.6], holylight: ["chime", 0.5], scripture: ["page2"], tithe: ["coin", 0.7],
        lance: ["laser3", 0.5], decree: ["bell", 0.6], ascend: ["rise", 1.3], trumpet: ["bong", 0.8], penance: ["latch", 0.7] };
    const smp = ([name, rate = 1] = [], v = 0.55) => name && Sound.sample(name, { v, rate, boss: true });
    // every recorded sound a fight can use, so they're loaded before they're needed
    const ALL_SAMPLES = [...new Set([...Object.values(SMP), ...Object.values(BSMP)].map(x => x[0]).concat(["hit", "bell", "ko", "jingle-block", "jingle-win", "coin"]))];

    // How loud each boss move and ability may play. Every one was measured in the browser (its sound, recording
    // and scene together, K-weighted momentary loudness), and the ones louder than the music were turned down to just
    // under it: a move to its own world's quietest song, an ability to the typical song. 1 when not listed.
    const MOVE_LEVEL = {
        ambush: 0.5, avalanche: 0.45, bomb: 0.83, confetti: 0.74, curse: 0.67, darkcreep: 0.51, echo: 0.52,
        fakecheck: 0.48, flare: 0.75, gravity: 0.47, ink: 0.87, lightning: 0.75,
        graveyard: 0.58, mask: 0.46, mirror: 0.56, nobackspace: 0.91, quake: 0.47, riddle: 0.41,
        shrink: 0.49, snapfinish: 0.25, static: 0.44, upside: 0.42, vowels: 0.3, ward: 0.44, books: 0.69,
        judgment: 0.55, wings: 0.6, holylight: 0.6, scripture: 0.7, tithe: 0.65, lance: 0.5, decree: 0.6, ascend: 0.65, trumpet: 0.55, penance: 0.6,
        overload: 0.7, bitflip: 0.65, overvolt: 0.55, remote: 0.7, keyswap: 0.7, sweep: 0.7, download: 0.65, reels: 0.65, frags: 0.65
    };
    const ABILITY_LEVEL = {
        "arcade-cheat": 0.56, "arcade-chomp": 0.99, "arcade-extralife": 0.57, "candy-rush": 0.94,
        "carnival-cotton": 0.82, "carnival-pie": 0.77, "desert-mirage": 0.57, "garden-sun": 0.71,
        "paper-rub": 0.93, "paper-wall": 0.49, "rain-thunder": 0.53, "robot-firewall": 0.5, "sky-tailwind": 0.48,
        "space-blackhole": 0.3, "space-wormhole": 0.32, "volcano-lava": 0.53, "rift-constellation": 0.75, "rift-wish": 0.7, "rift-purify": 0.7, "rift-chorus": 0.65,
        "overdrive-fracture": 0.7, "overdrive-backlash": 0.7, "overdrive-critical": 0.7, "overdrive-meltdown": 0.6
    };
    // Still too loud: the measure above
    // weighs low notes down (K-weighting), so the rumbles (fire, lava, engines, quakes: low noise and the thruster
    // and rumble recordings) measured quieter than they sound. Those play at half that level, and everything else
    // at 80% of it.
    const RUMBLE = new Set(["volcano-hot", "volcano-lava", "volcano-fireup", "space-blackhole", "powerup", 
        "gravity", "vowels", "quake", "avalanche", "collapse", "boulder", "faultline"]);
    const levelOf = (id, table) => (table[id] ?? 1) * (RUMBLE.has(id) ? 0.5 : 0.8);
    // a boss winding up: a rising alarm, pitched to the boss's world
    const charge = (pitch = 0) => { for (let i = 0; i < 3; i++) T(M(57 + pitch + i * 4), M(60 + pitch + i * 4), "sawtooth", i * 0.18, 0.15, 0.04, { filt: { f: 1600 } }); T(M(45 + pitch), M(57 + pitch), "triangle", 0, 0.6, 0.08); };

    // ---------------------------------------------------------------------------------------------
    // The abilities: world, id, name, icon, kind, flavor (in the world's words), what it does, and how it looks:
    //   proj: what flies over (an emoji) and how (arc, line, spiral, drop from above, rise, zigzag, none)
    //   aura: emojis that swarm the target, and how they move (fall, swirl, rise, pop, orbit, drift, spark)
    //   on:   "boss" (it hits the boss's board) or "me" (it helps you, on your board)
    // ---------------------------------------------------------------------------------------------
    // the secret worlds' abilities sound like their nearest cousins
    Object.assign(SND, { rootnet: SND.vines, cache: SND.hint, hibernate: SND.freeze, sapling: SND.sun, diver: SND.autofill, tidechart: SND.check, conch: SND.chorus || SND.lucky,
        kelp: SND.vines, sandclock: SND.time, oasis: SND.cleanse, tumble: SND.scatter, bake: SND.fireup || SND.hot });
    // the Lava Cave hero's own
    Object.assign(SND, {
        core: () => { [48, 55, 60, 64].forEach((n, i) => T(M(n), M(n) * 1.01, "triangle", i * 0.13, 0.5, 0.07 + i * 0.012)); T(55, 110, "sine", 0, 0.8, 0.16); },
        embers: () => { for (let i = 0; i < 9; i++) T(M(81 + (i * 5) % 14), M(79 + (i * 5) % 14), "sine", i * 0.07, 0.12, 0.03, { echo: 0.25 }); N(2600, 4200, 0, 0.6, 0.025, { q: 1.8 }); },
        vent: () => { N(300, 2600, 0, 0.35, 0.1, { q: 0.7 }); N(2600, 700, 0.35, 0.65, 0.09, { q: 0.6 }); [0.4, 0.55, 0.72].forEach((t, i) => T(260 + i * 90, 540 + i * 90, "sine", t, 0.1, 0.06)); },
        lamp: () => { [0, 0.22, 0.4, 0.62, 0.78].forEach((t, i) => T(M(55 + [0, 7, 4, 12, 9][i]), M(62 + [0, 7, 4, 12, 9][i]), "sine", t, 0.34, 0.09, { echo: 0.3 })); }
    });
    // Supercharged Glitch's own: a cracking pane, a capacitor snapping back, a rising whine, a core going up
    Object.assign(SND, {
        fracture: () => { N(5200, 900, 0, 0.18, 0.18, { q: 3 }); [0.05, 0.11, 0.16].forEach((t, i) => T(2400 - i * 500, 600, "square", t, 0.07, 0.035)); T(160, 60, "sine", 0.05, 0.3, 0.18); },
        backlash: () => { T(90, 900, "sawtooth", 0, 0.5, 0.045, { filt: { f: 2200 } }); N(900, 4200, 0.4, 0.18, 0.13, { q: 2 }); T(M(81), M(69), "square", 0.5, 0.25, 0.035); },
        critical: () => { arp([57, 64, 69, 76, 81], 0.07, "square", 0.16, 0.035); T(110, 440, "triangle", 0, 0.5, 0.1); },
        meltdown: () => { T(60, 700, "sawtooth", 0, 0.8, 0.05, { filt: { f: 1800 }, vib: 14 }); T(100, 30, "sine", 0.75, 1, 0.3); N(3000, 120, 0.75, 1.1, 0.2, { q: 0.7 }); }
    });
    const A = (world: string, id: string, name: string, icon: string, kind: string, flavor: string, desc: string, fx) => ({ id: world + "-" + id, world, name, icon, kind, flavor, desc, fx, sound: SND[kind] });
    const ABILITIES = [
        A("paper", "ink", "Ink Splat", "🖋️", "junk", "Flick a fat blot of ink onto the boss's page.", "The boss's next 5 letters come out as ink blots. It has to rub each one out and write it again.",
            { proj: "🖋️", path: "arc", aura: ["⚫", "💧"], motion: "pop", color: "#2b2233", on: "boss" }),
        A("paper", "rub", "Eraser Rub", "🩹", "erase", "Rub out the last word the boss wrote.", "Wipes the boss's last finished word.",
            { proj: "🩹", path: "zig", aura: ["✨", "〰️"], motion: "drift", color: "#ff9fb2", on: "boss" }),
        A("paper", "wall", "Paper Wall", "📄", "shield", "Fold a wall of paper in front of your board.", "Blocks the boss's next attack completely.",
            { proj: null, aura: ["📄", "📃"], motion: "orbit", color: "#ffffff", on: "me" }),
        A("garden", "pollen", "Pollen Puff", "🌼", "stutter", "A sneezy cloud of pollen in the boss's face.", "For 20s the boss keeps sneezing: it stops for a moment every 3 seconds.",
            { proj: "🌼", path: "spiral", aura: ["🌼", "🟡", "✨"], motion: "swirl", color: "#ffd23f", on: "boss" }),
        A("garden", "vine", "Vine Snare", "🌿", "vines", "Vines grow over the boss's board.", "Vines cover 4 empty squares on the boss's board for 20s. It can't write any word through them.",
            { proj: "🌱", path: "line", aura: ["🌿", "🍃"], motion: "rise", color: "#3fbf6b", on: "boss" }),
        A("garden", "sun", "Sunny Hour", "☀️", "sun", "Sunshine makes everything grow.", "For 30s, every word you finish grows a right letter somewhere else on your board.",
            { proj: null, aura: ["☀️", "✨", "🌟"], motion: "rise", color: "#ffb21e", on: "me" }),
        A("squirrel", "acorn", "Acorn Toss", "🌰", "knock", "Bonk! A hard acorn to the boss's board.", "Knocks 3 random letters off the boss's board.",
            { proj: "🌰", path: "arc", aura: ["🌰", "💫"], motion: "pop", color: "#a0652c", on: "boss" }),
        A("squirrel", "leaves", "Leaf Pile", "🍂", "bury", "Bury the boss's clues under a heap of leaves.", "The boss's next 3 words each start with a 4-second dig to find the clue.",
            { proj: "🍂", path: "drop", aura: ["🍂", "🍁"], motion: "fall", color: "#e07a2e", on: "boss" }),
        A("squirrel", "stash", "Stash Peek", "🐿️", "hint", "Peek into the squirrels' secret stash.", "2 right letters appear in random squares of your puzzle.",
            { proj: null, aura: ["🌰", "✨"], motion: "pop", color: "#c98a4b", on: "me" }),
        A("candy", "taffy", "Sticky Taffy", "🍬", "slow", "Gooey taffy all over the boss's pencil.", "The boss writes at a third of its speed for 10s.",
            { proj: "🍬", path: "arc", aura: ["🍬", "🩷"], motion: "drift", color: "#ff6fb5", on: "boss" }),
        A("candy", "rush", "Sugar Rush", "🍭", "super", "Sugar-coated hints.", "The first letter of 3 of your unfinished words appears, locked in.",
            { proj: null, aura: ["🍭", "⚡", "✨"], motion: "spark", color: "#ff5fa2", on: "me" }),
        A("candy", "gumdrop", "Gumdrop Bounce", "🧁", "reflect", "A bouncy gumdrop that sends things straight back.", "The boss's next attack bounces back at it: the boss is frozen instead of you.",
            { proj: null, aura: ["🧁", "🟣"], motion: "orbit", color: "#b46cff", on: "me" }),
        A("ocean", "clear", "Clear Water", "💧", "cleanse", "A splash of clean sea water.", "Washes off everything the boss is doing to you right now.",
            { proj: null, aura: ["💧", "🫧"], motion: "rise", color: "#3fb8e0", on: "me" }),
        A("ocean", "bubble", "Bubble Trap", "🫧", "bubble", "Trap the boss in a big floating bubble.", "The boss can't write until you finish your next word (up to 15s).",
            { proj: "🫧", path: "rise", aura: ["🫧", "○"], motion: "rise", color: "#8fe3ff", on: "boss" }),
        A("ocean", "tide", "Tide Pull", "🌊", "undo", "The tide pulls back everything that washed in last.", "Takes back the last 4 letters the boss wrote, newest first.",
            { proj: "🌊", path: "line", aura: ["🌊", "💦"], motion: "drift", color: "#2a8fd6", on: "boss" }),
        A("snow", "snowball", "Snowball", "⛄", "freeze", "A snowball, right in the face.", "Freezes the boss solid for 6s.",
            { proj: "⚪", path: "arc", aura: ["❄️", "✳️"], motion: "pop", color: "#9fd8ff", on: "boss" }),
        A("snow", "blizzard", "Blizzard", "🌨️", "delay", "A storm that grows with every right letter you write.", "For 15s, every right letter you type in a row piles snow on the boss's pencil: half a second frozen each, up to 8s. One wrong letter melts it all.",
            { proj: null, aura: ["🌨️", "❄️"], motion: "fall", color: "#cfe9ff", on: "boss" }),
        A("snow", "armor", "Frost Armor", "🧊", "armor", "A thin coat of ice over your whole board.", "For 40s the boss's attacks last half as long, and erasing attacks take fewer letters.",
            { proj: null, aura: ["🧊", "❄️"], motion: "orbit", color: "#7cc7ff", on: "me" }),
        A("rain", "puddle", "Puddle Splash", "💦", "wash", "Soak the boss's paper.", "Washes away up to 6 letters from the boss's unfinished words, newest first. Finished words stay.",
            { proj: "💦", path: "drop", aura: ["💦", "💧"], motion: "fall", color: "#4d8fd6", on: "boss" }),
        A("rain", "thunder", "Thunderclap", "⚡", "counter", "A crack of thunder at exactly the right moment.", "Cancels an attack that's winding up and stuns the boss for 4s (2s if nothing was coming).",
            { proj: "⚡", path: "drop", aura: ["⚡", "💥"], motion: "spark", color: "#ffe066", on: "boss" }),
        A("rain", "rainbow", "Lucky Rainbow", "🌈", "lucky", "Something lucky waits at the end of the rainbow.", "Your combo jumps up by 2 and can't run out for 30s.",
            { proj: null, aura: ["🌈", "🍀", "✨"], motion: "rise", color: "#ff7b9c", on: "me" }),
        A("sky", "gust", "Gust", "🌬️", "scatter", "A sharp gust across the boss's board.", "Blows one letter out of each of the last 4 words the boss finished.",
            { proj: "🌬️", path: "line", aura: ["💨", "🍃"], motion: "drift", color: "#bfe4ff", on: "boss" }),
        A("sky", "cloud", "Silver Lining", "☁️", "silver", "Every cloud has a silver lining.", "For 40s, each attack that hits you gives you 2 right letters.",
            { proj: null, aura: ["☁️", "🥈"], motion: "orbit", color: "#d9e2ef", on: "me" }),
        A("sky", "tailwind", "Tailwind", "🪁", "time", "The wind at your back holds your letters in place.", "For 30s, every right letter you type locks in place: the boss's attacks can't erase it.",
            { proj: null, aura: ["🪁", "💨"], motion: "rise", color: "#76c7ff", on: "me" }),
        A("desert", "sandstorm", "Sandstorm", "🏜️", "sand", "Sand blows across the boss's page.", "For 12s, half of the letters the boss writes are blown away as soon as it writes them.",
            { proj: null, aura: ["🟫", "🟤", "💨"], motion: "drift", color: "#d9a35c", on: "boss" }),
        A("desert", "quicksand", "Quicksand", "⏳", "quicksand", "The more it struggles, the deeper it sinks.", "For 20s, every letter the boss writes makes its next one slower.",
            { proj: "⏳", path: "drop", aura: ["⏳", "🟤"], motion: "fall", color: "#b9823e", on: "boss" }),
        A("desert", "mirage", "Truth Mirage", "🪞", "check", "In the shimmer, the wrong answers show themselves.", "Your wrong letters glow red, without the Check penalty.",
            { proj: null, aura: ["🪞", "✨"], motion: "pop", color: "#ffcf7a", on: "me" }),
        A("carnival", "pie", "Pie in the Face", "🥧", "blind", "Splat! A cream pie, right in the face.", "The boss can't see for 8s and loses the word it was writing.",
            { proj: "🥧", path: "arc", aura: ["⚪", "🤍"], motion: "pop", color: "#fff3d6", on: "boss" }),
        A("carnival", "juggle", "Juggling Act", "🤹", "hypno", "The boss can't take its eyes off your juggling.", "For 12s the boss stops writing whenever you type.",
            { proj: null, aura: ["🔴", "🔵", "🟡"], motion: "orbit", color: "#ff4d6d", on: "boss" }),
        A("carnival", "cotton", "Sugar Crash", "🍡", "crash", "Give the boss a giant cotton candy, and wait.", "The boss goes twice as fast for 3s, then crashes and can't write for 12s.",
            { proj: "🍡", path: "arc", aura: ["🍡", "💤"], motion: "rise", color: "#ff9ed2", on: "boss" }),
        A("arcade", "chomp", "Chomper", "👾", "chomp", "Release a hungry little pixel monster.", "It chomps along the boss's board in a zigzag, eating up to 5 letters.",
            { proj: "👾", path: "line", aura: ["🟨", "🟦"], motion: "pop", color: "#ffd23f", on: "boss" }),
        A("arcade", "cheat", "Cheat Code", "🎮", "cheat", "Up, up, down, down, left, right...", "Flashes the answer to your selected word for 2.5 seconds. Remember it!",
            { proj: null, aura: ["🎮", "⭐"], motion: "spark", color: "#5ce1e6", on: "me" }),
        A("arcade", "extralife", "Extra Life", "🕹️", "extralife", "1-UP! Saved for when you need it most.", "If the boss finishes first, you come back once: it loses its last 3 words and the race goes on.",
            { proj: null, aura: ["💚", "🕹️"], motion: "rise", color: "#4fdf6b", on: "me" }),
        A("robot", "autofill", "Auto-Fill", "🦾", "autofill", "A robot arm finishes the job.", "Fills in the last missing letter of every word that's one letter from done (up to 4).",
            { proj: null, aura: ["🔩", "⚙️"], motion: "spark", color: "#9aa7b8", on: "me" }),
        A("robot", "overclock", "Overclock", "⚡", "overclock", "Push your circuits past their limit.", "For 15s, every right letter you type also knocks a letter off the boss's board (up to 5).",
            { proj: null, aura: ["⚡", "🔋"], motion: "spark", color: "#38e0ff", on: "me" }),
        A("robot", "firewall", "Firewall", "🧱", "firewall", "A wall of code the boss's attacks have to break through.", "For 30s the boss's attacks take twice as long to wind up, so they're easier to block.",
            { proj: null, aura: ["🧱", "🔥"], motion: "orbit", color: "#ff7a3d", on: "me" }),
        A("library", "shush", "Shush!", "🤫", "calm", "SHHH! This is a library.", "Calms the boss down: it stops being enraged (and can't get angry) for 30s.",
            { proj: "🤫", path: "line", aura: ["💤", "🤫"], motion: "drift", color: "#b9a6e8", on: "boss" }),
        A("library", "haunt", "Haunted Page", "👻", "haunt", "A ghost hides in the boss's next page.", "The next word the boss finishes vanishes as soon as it's done.",
            { proj: "👻", path: "spiral", aura: ["👻", "🕯️"], motion: "drift", color: "#cfc6ff", on: "boss" }),
        A("library", "ghostwriter", "Ghost Writer", "🖊️", "ghost", "A ghost copies the boss's homework for you.", "For 12s, every letter the boss writes, a right letter appears in your puzzle too (up to 6).",
            { proj: null, aura: ["👻", "🖊️"], motion: "swirl", color: "#a99bff", on: "both" }),
        A("volcano", "hot", "Hot Streak", "🔥", "hot", "You're on fire. Literally.", "For 20s, every word you finish stuns the boss for 2s.",
            { proj: null, aura: ["🔥", "✨"], motion: "rise", color: "#ff5a1f", on: "me" }),
        A("volcano", "lava", "Lava Floor", "🌋", "lavafloor", "The floor is lava, and the boss is standing on it.", "For 15s, every word the boss finishes loses its first letter to the lava.",
            { proj: null, aura: ["🔥", "🟧"], motion: "rise", color: "#ff3d00", on: "boss" }),
        A("volcano", "fireup", "Fire Up", "🧨", "fireup", "Hot enough to burn your mistakes.", "For 20s, any wrong letter you type burns away at once, so you know straight away.",
            { proj: null, aura: ["🧨", "💥"], motion: "spark", color: "#ff9f1c", on: "me" }),
        A("space", "blackhole", "Black Hole", "🕳️", "blackhole", "A tiny black hole opens in the middle of the boss's board.", "Swallows the 5 letters nearest the middle of the boss's board.",
            { proj: "🕳️", path: "spiral", aura: ["✦", "·"], motion: "swirl", color: "#6b4dff", on: "boss" }),
        A("space", "reverse", "Time Reversal", "⏪", "reverse", "Turn the boss's clock backwards.", "For 8s the boss un-writes instead: it erases one of its own letters every second.",
            { proj: null, aura: ["⏪", "🌀"], motion: "swirl", color: "#58d6ff", on: "boss" }),
        A("space", "wormhole", "Wormhole", "🌀", "wormhole", "Open a wormhole right under the boss's pencil.", "Everything the boss writes in the next 10s falls into the wormhole when it closes.",
            { proj: "🌀", path: "spiral", aura: ["🌀", "✨"], motion: "swirl", color: "#c06bff", on: "boss" }),
        // the secret world: the light the angel was locked away with, on your side now
        A("rift", "constellation", "Constellation", "✨", "constellation", "Join the stars and the hidden letters shine.", "Lights up the squares where two unfinished words cross: up to 4 right letters.",
            { proj: null, aura: ["✨", "⭐"], motion: "spark", color: "#ffd06b", on: "me" }),
        A("rift", "wish", "Wish Upon a Star", "🌠", "wish", "Make a wish on the next word you write.", "The next word you finish knocks as many letters off the boss's board as it has letters.",
            { proj: null, aura: ["⭐", "✨"], motion: "rise", color: "#fff3c4", on: "me" }),
        // (the rift has four abilities, one for each of its four levels)
        A("rift", "purify", "Purifying Light", "🕯️", "purify", "A clean light burns the mistakes out of your page.", "Up to 3 of your wrong letters turn into the right ones.",
            { proj: null, aura: ["✨", "🕯️"], motion: "rise", color: "#fff1c4", on: "me" }),
        A("rift", "chorus", "Angel Chorus", "🎶", "chorus", "A choir sings every right note back to you.", "For 20s, every right letter you type is sung into another square that needs the same letter (up to 6).",
            { proj: null, aura: ["🎶", "✨"], motion: "orbit", color: "#ffd06b", on: "me" }),
        // the four other secret worlds: one ability for each of their four levels, like the Rift, and none of them
        // does what another ability does
        A("hollow", "roots", "Root Network", "🌳", "rootnet", "The old oak's roots hold everything near you in place.", "Every right letter in the words crossing yours locks in place.",
            { proj: null, aura: ["🌳", "🌿"], motion: "orbit", color: "#5f8f3a", on: "me" }),
        A("hollow", "cache", "Acorn Cache", "🌰", "cache", "A squirrel never loses what it's buried.", "For 30s, the next 4 letters the boss takes or changes on your board snap straight back.",
            { proj: null, aura: ["🌰", "✨"], motion: "pop", color: "#c8681c", on: "me" }),
        A("hollow", "hibernate", "Hibernate", "💤", "hibernate", "Sing the boss a winter lullaby.", "The boss falls asleep and writes nothing until you type a wrong letter (up to 15s).",
            { proj: "💤", path: "arc", aura: ["💤", "❄️"], motion: "drift", color: "#9fc6e8", on: "boss" }),
        A("hollow", "sapling", "Sapling", "🌱", "sapling", "Plant a seed in your word and wait.", "Six seconds later, your word grows up to 4 of its right letters.",
            { proj: null, aura: ["🌱", "✨"], motion: "rise", color: "#7be36b", on: "me" }),
        A("atlantis", "diver", "Pearl Diver", "🦪", "diver", "Dive for the letter you need most.", "The letter you still need most appears in every square that needs it (up to 5).",
            { proj: null, aura: ["🦪", "🫧"], motion: "pop", color: "#f4fbff", on: "me" }),
        A("atlantis", "chart", "Tide Chart", "🗺️", "tidechart", "The sea's old chart of where you stand.", "For 10s every clue shows how many of its letters are still wrong or missing.",
            { proj: null, aura: ["🗺️", "✨"], motion: "pop", color: "#d9a93a", on: "me" }),
        A("atlantis", "conch", "Conch Call", "🐚", "conch", "Blow the conch and your companion swims in to help.", "For 15s, your companion types a right letter into your word every 3 seconds.",
            { proj: null, aura: ["🐚", "🎵"], motion: "orbit", color: "#ffb0c0", on: "me" }),
        A("atlantis", "kelp", "Kelp Forest", "🌿", "kelp", "Grow kelp across the boss's path.", "Kelp grows in 5 empty squares of the boss's next words: each one takes it 3 seconds to cut through.",
            { proj: "🌿", path: "arc", aura: ["🌿", "🫧"], motion: "drift", color: "#2f9e6b", on: "boss" }),
        A("dunes", "clock", "Sand Clock", "⏳", "sandclock", "Every grain you get right slows the boss's sand.", "For 20s, each right letter in a row slows the boss by 10% more (up to 60%). A wrong letter starts it over.",
            { proj: null, aura: ["⏳", "✨"], motion: "orbit", color: "#f6d48f", on: "me" }),
        A("dunes", "oasis", "Oasis", "🌴", "oasis", "Rest in the shade and it's as if it never happened.", "Undoes the last attack that hit you: the letters it took or changed come back.",
            { proj: null, aura: ["🌴", "💧"], motion: "rise", color: "#2f8f9d", on: "me" }),
        A("dunes", "tumble", "Tumbleweed", "🌾", "tumble", "A tumbleweed rolls across the boss's board.", "Clears the fullest row of the boss's board.",
            { proj: "🌾", path: "line", aura: ["🌾", "💨"], motion: "drift", color: "#c9a25c", on: "boss" }),
        A("dunes", "bake", "Sun Bake", "☀️", "bake", "The desert sun bakes your word hard.", "Your word's right letters lock in place and its wrong letters crumble away.",
            { proj: null, aura: ["☀️", "✨"], motion: "pop", color: "#ffcf3f", on: "me" }),
        A("cave", "core", "Magma Core", "🌋", "core", "Heat builds with every right letter.", "For 30s, your 5th right letter erupts on the boss's board and wipes out the word it's on.",
            { proj: null, aura: ["🌋", "🔥"], motion: "rise", color: "#ff6a1f", on: "me" }),
        A("cave", "embers", "Ember Trail", "🔥", "embers", "Every letter you write is hot enough to burn.", "For 15s, each letter you type burns away the boss's letter in the same square of its board.",
            { proj: null, aura: ["🔥", "✨"], motion: "spark", color: "#ff8a2a", on: "me" }),
        A("cave", "vent", "Vent", "♨️", "vent", "Let all that pressure out at once.", "Spends your combo: the boss's board loses 2 letters for each point of it (up to 10).",
            { proj: "♨️", path: "line", aura: ["♨️", "💨"], motion: "rise", color: "#ffb02e", on: "boss" }),
        A("cave", "lamp", "Lava Lamp", "🪔", "lamp", "What doesn't belong floats up and finds where it does.", "Up to 8 of your wrong letters float up their column like wax: one that finds a square above needing it settles there, locked, and the rest melt away. With nothing wrong, it fills 2 squares.",
            { proj: null, aura: ["🪔", "✨"], motion: "pop", color: "#ffd03e", on: "me" }),
        // Neon Overdrive: the machine's own current, turned on it. Against Supercharged Glitch
        // everything that hits its board hits twice as hard.
        A("overdrive", "fracture", "Fracture", "💥", "fracture", "One crack, right across the screen.", "Knocks a letter out of every row of the boss's board.",
            { proj: "💥", path: "line", aura: ["💥", "✨"], motion: "pop", color: "#23f0ff", on: "boss" }),
        A("overdrive", "backlash", "Backlash", "⚡", "backlash", "Wire its own power back into it.", "For 30s, every attack that hits you costs the boss 4 letters.",
            { proj: null, aura: ["⚡", "✨"], motion: "orbit", color: "#f6ff3a", on: "me" }),
        A("overdrive", "critical", "Critical Hit", "🎯", "critical", "Find the weak spot and keep hitting it.", "For 20s, every word you finish knocks 3 more letters off the boss's board.",
            { proj: null, aura: ["🎯", "✨"], motion: "spark", color: "#ff2a4d", on: "me" }),
        A("overdrive", "meltdown", "Meltdown", "🔥", "meltdown", "Push its core past the red line, and stand back.", "Wipes out a quarter of the boss's board. The blast takes 2 of your letters with it.",
            { proj: "🔥", path: "spiral", aura: ["🔥", "💥"], motion: "swirl", color: "#ff7a1f", on: "boss" })
    ];

    // ---------------------------------------------------------------------------------------------
    // The bosses' moves: what they do to you. d = how long it lasts (seconds) or how strong it is.
    // ---------------------------------------------------------------------------------------------
    // the secret bosses' own moves sound like their nearest cousins
    Object.assign(BSND, { sinkhole: BSND.quake });
    Object.assign(BSND, {
        lavacols: () => { N(240, 900, 0, 1.1, 0.2, { type: "lowpass" }); T(62, 92, "sine", 0, 1.1, 0.22, { vib: 8 }); [0.45, 0.75].forEach(t => T(210, 90, "triangle", t, 0.16, 0.12)); },
        heatrise: () => { T(150, 520, "sine", 0, 1.5, 0.11, { vib: 13 }); T(225, 780, "triangle", 0.2, 1.3, 0.04, { vib: 17 }); },
        molten: () => { for (let i = 0; i < 7; i++) T(150 + (i * 37) % 130, 300 + (i * 53) % 200, "sine", i * 0.12, 0.09, 0.15); T(70, 55, "sine", 0, 0.95, 0.14); },
        slag: () => { [0, 0.22].forEach(t => { T(1680, 1640, "sine", t, 0.3, 0.05); T(2510, 2480, "sine", t, 0.18, 0.03); T(180, 80, "sine", t, 0.2, 0.22); }); },
        crust: () => { N(1300, 400, 0, 0.1, 0.16, { q: 2 }); T(2090, 2060, "triangle", 0.08, 0.55, 0.045); T(3140, 3110, "sine", 0.1, 0.4, 0.025); T(130, 70, "sine", 0, 0.3, 0.26); },
        barnacles: () => { [0, 0.1, 0.17, 0.31, 0.36, 0.5].forEach((t, i) => { N(900 + (i % 3) * 350, 500, t, 0.035, 0.11, { q: 5 }); T(260 + i * 18, 420 + i * 24, "sine", t + 0.01, 0.06, 0.09); }); },
        hourglass: () => { [0, 0.28, 0.56, 0.84].forEach((t, i) => T(i % 2 ? 880 : 1175, null, "triangle", t, 0.04, 0.08)); N(2600, 1800, 0, 1.1, 0.035, { q: 1.5 }); }
    });
    // Poseidon's
    Object.assign(BSND, {
        trident: () => { N(300, 2600, 0, 0.4, 0.09, { q: 1.4 }); T(1900, 420, "sawtooth", 0.4, 0.14, 0.07); T(95, 40, "sine", 0.42, 0.5, 0.32); [0.55, 0.68, 0.74, 0.9].forEach(t => N(3200, 1400, t, 0.05, 0.08, { q: 3 })); [523, 784].forEach(f => T(f, f * 0.995, "triangle", 0.45, 0.9, 0.035)); },
        breath: () => { T(520, 90, "sine", 0, 1.1, 0.16, { vib: 9 }); for (let i = 0; i < 9; i++) T(240 + i * 55, 520 + i * 80, "sine", 0.25 + i * 0.1, 0.07, 0.09); N(500, 120, 0, 1.2, 0.07, { q: 0.7 }); },
        tsunami: () => { N(90, 700, 0, 1.4, 0.13, { q: 0.7 }); T(46, 88, "sine", 0, 1.4, 0.24); [50, 57].forEach(n => T(M(n), M(n) * 1.03, "sawtooth", 0.2, 1.1, 0.03)); },
        stormeye: () => { N(1400, 300, 0, 0.9, 0.08, { q: 0.9 }); N(500, 1900, 0.5, 0.8, 0.06, { q: 1.2 }); [0.12, 0.2].forEach(t => N(180, 60, t, 0.3, 0.18, { q: 0.8 })); T(880, 440, "sine", 0.9, 0.6, 0.04, { vib: 6 }); },
        clam: () => { T(210, 340, "triangle", 0, 0.3, 0.09); T(160, 70, "square", 0.34, 0.12, 0.09); N(700, 200, 0.34, 0.09, 0.14, { q: 2 }); [84, 88, 91].forEach((n, i) => T(M(n), null, "sine", 0.55 + i * 0.09, 0.3, 0.045)); },
        maelstrom: () => { for (let i = 0; i < 5; i++) { N(220 + i * 90, 900 + i * 120, i * 0.2, 0.26, 0.08, { q: 2.2 }); T(130 + i * 26, 190 + i * 30, "sine", i * 0.2, 0.22, 0.09); } },
        undertow: () => { T(1100, 950, "triangle", 0, 0.12, 0.08); [0.1, 0.2, 0.3].forEach(t => N(2600, 1900, t, 0.04, 0.07, { q: 6 })); T(200, 38, "sine", 0.4, 0.9, 0.26); N(600, 90, 0.45, 0.8, 0.07, { q: 1 }); },
        siren: () => { [[72, 0, 0.5], [76, 0.42, 0.4], [79, 0.76, 0.4], [75, 1.1, 0.7]].forEach(([n, t, d]) => { T(M(n), M(n) * 1.012, "sine", t, d, 0.085, { vib: 6 }); T(M(n + 12), null, "sine", t + 0.04, d, 0.018, { vib: 6 }); }); },
        drown: () => { T(740, 130, "triangle", 0, 0.8, 0.08, { vib: 11 }); for (let i = 0; i < 6; i++) T(480 - i * 55, 640 - i * 60, "sine", 0.15 + i * 0.13, 0.09, 0.08); N(350, 80, 0.6, 0.6, 0.1, { q: 0.8 }); }
    });
    // the Sandworm's
    Object.assign(BSND, {
        tornado: () => { for (let i = 0; i < 8; i++) N(400 + i * 130, 1500 - i * 80, i * 0.17, 0.22, 0.05 + (i % 2) * 0.03, { q: 3.5 }); T(95, 240, "sine", 0, 1.5, 0.09, { vib: 11 }); },
        sanddive: () => { N(3200, 500, 0, 0.7, 0.07, { q: 0.7 }); [0.45, 0.72, 0.99].forEach((t, i) => { T(105 - i * 14, 48, "sine", t, 0.22, 0.28); N(500, 120, t, 0.18, 0.09, { q: 1 }); }); },
        sandball: () => { for (let i = 0; i < 14; i++) { const t = i * i * 0.0062; N(260 + i * 20, 140, t, 0.05, 0.1, { q: 2 }); } T(60, 90, "triangle", 0, 1.1, 0.14); T(140, 45, "sine", 1.12, 0.3, 0.28); },
        quicksand: () => { [0, 0.24, 0.43, 0.7, 0.86].forEach((t, i) => { T(190 - (i % 3) * 30, 90, "sine", t, 0.16, 0.2); T(320 + i * 25, 560, "sine", t + 0.11, 0.06, 0.07); }); N(300, 80, 0, 1.1, 0.06, { q: 1.4 }); },
        tremor: () => { [0, 0.34, 0.6, 0.8, 0.95].forEach((t, i) => { T(52 + i * 5, 34, "sine", t, 0.25, 0.14 + i * 0.045); }); N(120, 300, 0.2, 1.1, 0.07, { q: 1.1 }); },
        excavate: () => { [0, 0.2, 0.4, 0.6].forEach((t, i) => N(i % 2 ? 4200 : 2300, i % 2 ? 2200 : 4300, t, 0.17, 0.065, { q: 2.4 })); [79, 86].forEach((n, i) => T(M(n), null, "sine", 0.85 + i * 0.14, 0.45, 0.04)); },
        scales: () => { [0, 0.09, 0.16].forEach(t => N(3600, 2800, t, 0.03, 0.07, { q: 7 })); [[196, 0.3], [233, 0.72]].forEach(([f, t]) => { T(f, f * 0.99, "triangle", t, 1, 0.09); T(f * 2.76, f * 2.74, "sine", t, 0.5, 0.03); }); },
        wraps: () => { [0, 0.22, 0.4, 0.55, 0.68].forEach((t, i) => N(700 + i * 120, 2100 + i * 160, t, 0.19 - i * 0.02, 0.075, { q: 1.6 })); T(160, 150, "triangle", 0.78, 0.5, 0.05, { vib: 4 }); }
    });
    // the Giant Squirrel's
    Object.assign(BSND, {
        cluster: () => { T(1500, 320, "sine", 0, 0.7, 0.07); T(120, 45, "sine", 0.7, 0.35, 0.32); N(900, 250, 0.7, 0.25, 0.14, { q: 1 }); [0, 1, 2, 3, 4, 5].forEach(i => T(520 + i * 95, 300 + i * 60, "triangle", 0.84 + i * 0.07, 0.07, 0.06)); },
        thieves: () => { for (let i = 0; i < 10; i++) N(1600 + (i % 3) * 300, 900, i * 0.055 + (i > 4 ? 0.2 : 0), 0.025, 0.08, { q: 4 }); [0.15, 0.62, 0.74].forEach(t => T(1250, 1750, "triangle", t, 0.07, 0.055)); },
        pinecones: () => { [0, 0.13, 0.27, 0.38].forEach((t, i) => { N(2400 - i * 250, 800, t, 0.07, 0.09, { q: 2.5 }); T(230 - i * 18, 110, "sine", t + 0.02, 0.11, 0.2); }); },
        hoardcount: () => { [67, 69, 71, 72, 74, 76].forEach((n, i) => { T(M(n), null, "triangle", i * 0.11, 0.05, 0.08); N(1900, 1500, i * 0.11, 0.025, 0.05, { q: 8 }); }); },
        sentry: () => { T(M(81), null, "sine", 0, 0.12, 0.08); T(M(86), M(87), "sine", 0.16, 0.45, 0.08, { vib: 7 }); },
        rootbind: () => { T(95, 140, "sawtooth", 0, 0.9, 0.07, { vib: 19, filt: { f: 520 } }); for (let i = 0; i < 6; i++) N(480 + i * 70, 300, 0.1 + i * 0.12, 0.06, 0.09, { q: 5 }); T(70, 48, "sine", 0.75, 0.4, 0.22); },
        stash: () => { [0, 0.2, 0.4].forEach(t => { N(1100, 500, t, 0.16, 0.12, { q: 0.8 }); T(150, 80, "sine", t + 0.1, 0.12, 0.18); }); },
        splinter: () => { N(2600, 1200, 0, 0.05, 0.14, { q: 2 }); T(900, 240, "triangle", 0.01, 0.09, 0.08); N(1800, 900, 0.14, 0.04, 0.1, { q: 3 }); N(2200, 700, 0.23, 0.04, 0.09, { q: 3 }); },
        shellgame: () => { [0, 0.16, 0.32, 0.46, 0.58].forEach((t, i) => { N(700, 1500, t, 0.09, 0.07, { q: 2 }); T(i % 2 ? 340 : 410, null, "sine", t + 0.09, 0.05, 0.12); }); },
        nibble: () => { for (let i = 0; i < 8; i++) { N(1400 + (i % 2) * 500, 700, i * 0.075, 0.03, 0.1, { q: 3 }); } T(900, 1300, "triangle", 0.68, 0.09, 0.05); }
    });
    Object.assign(BSND, {
        overload: () => { T(330, 1320, "triangle", 0, 0.34, 0.06); T(1320, 330, "triangle", 0.12, 0.34, 0.06); N(2400, 500, 0.4, 0.3, 0.09, { q: 1.2 }); T(98, 41, "sine", 0.42, 0.55, 0.28); },
        remote: () => { [0, 0.2, 0.36, 0.48, 0.57].forEach((s, i) => T(740 + i * 70, null, "sine", s, 0.06, 0.1)); T(180, 360, "triangle", 0.64, 0.4, 0.07, { vib: 14 }); N(1500, 2600, 0.64, 0.25, 0.04, { q: 6 }); },
        keyswap: () => { [0, 0.09, 0.3, 0.39].forEach((s, i) => { N(i % 2 ? 2100 : 1300, 800, s, 0.04, 0.11, { q: 4 }); T(i % 2 ? 392 : 587, null, "triangle", s + 0.02, 0.09, 0.07); }); T(587, 392, "sine", 0.55, 0.3, 0.07); T(392, 587, "sine", 0.55, 0.3, 0.07); },
        sweep: () => { T(220, 880, "sine", 0, 1.1, 0.09, { vib: 5 }); [0.15, 0.55, 0.95].forEach((s, i) => { T(1568, null, "sine", s, 0.22, 0.06 - i * 0.014); T(1568, null, "sine", s + 0.13, 0.18, 0.022); }); },
        download: () => { let s = 0; for (let i = 0; i < 9; i++) { T(330 + i * 74, null, "sine", s, 0.07, 0.09); s += 0.15 - i * 0.012; } T(1047, 523, "triangle", s + 0.04, 0.4, 0.07); T(110, 55, "sine", s + 0.04, 0.4, 0.2); },
        reels: () => { let s = 0; for (let i = 0; i < 11; i++) { N(1700, 1100, s, 0.025, 0.09, { q: 5 }); s += 0.045 + i * 0.008; } [784, 1175].forEach((f, i) => T(f, f * 0.996, "sine", s + 0.05 + i * 0.09, 0.45, 0.06)); },
        frags: () => { N(3400, 900, 0, 0.16, 0.12, { q: 1.6 }); [1568, 1244, 988, 784, 622].forEach((f, i) => { T(f, f * 0.97, "triangle", 0.1 + i * 0.1, 0.16, 0.065); N(f * 2, f, 0.1 + i * 0.1, 0.03, 0.05, { q: 7 }); }); T(82, 46, "sine", 0.62, 0.45, 0.2); },
        bitflip: () => { [0, 1, 2, 3, 4].forEach(i => { T(i % 2 ? 1320 : 660, null, "square", i * 0.08, 0.05, 0.04); T(i % 2 ? 330 : 990, null, "square", i * 0.08 + 0.04, 0.03, 0.03); }); N(6000, 1500, 0.4, 0.2, 0.09, { q: 4 }); },
        overvolt: () => { T(50, 1200, "sawtooth", 0, 0.9, 0.045, { filt: { f: 2400 } }); N(500, 5000, 0.1, 0.75, 0.1, { q: 1.5 }); T(90, 40, "sine", 0.9, 0.5, 0.22); }
    });
    // Thunderhead's reworked moves
    Object.assign(BSND, {
        rod: () => { T(1800, 3400, "sine", 0, 0.5, 0.03, { vib: 30 }); N(2200, 700, 0.5, 0.2, 0.1, { q: 3 }); T(70, 30, "sine", 0.52, 0.7, 0.3); },
        hail: () => { for (let i = 0; i < 7; i++) { N(3200 + (i % 3) * 600, 1800, i * 0.07, 0.05, 0.07, { q: 4 }); T(1500 - i * 90, null, "triangle", i * 0.07 + 0.01, 0.05, 0.04); } },
    });
    // Sir Squall's reworked moves
    Object.assign(BSND, {
        vane: () => { T(220, 880, "sawtooth", 0, 0.8, 0.04, { filt: { f: 1800 }, vib: 7 }); N(500, 2600, 0.05, 0.7, 0.1, { q: 1.2 }); T(1320, 990, "triangle", 0.7, 0.2, 0.04); },
        barrel: () => { T(120, 520, "sawtooth", 0, 0.5, 0.05, { filt: { f: 900 }, vib: 28 }); T(520, 160, "sawtooth", 0.5, 0.6, 0.05, { filt: { f: 900 }, vib: 28 }); N(900, 2400, 0.2, 0.7, 0.07, { q: 0.8 }); },
        clouds: () => { N(250, 700, 0, 1.1, 0.12, { q: 0.4 }); T(M(55), M(52), "sine", 0.1, 0.9, 0.05, { echo: 0.4 }); T(M(62), null, "sine", 0.3, 0.7, 0.03, { echo: 0.5 }); },
        drones: () => { for (let i = 0; i < 3; i++) T(1100 + i * 140, 1000 + i * 140, "sawtooth", i * 0.14, 0.4, 0.025, { vib: 60, filt: { f: 2600 } }); T(300, 900, "square", 0.45, 0.12, 0.04); },
    });
    // the Sphinx's reworked moves
    Object.assign(BSND, {
        enigma: () => { T(M(57), null, "triangle", 0, 0.7, 0.07, { echo: 0.4 }); T(M(60), null, "triangle", 0.3, 0.7, 0.06, { echo: 0.4 }); T(M(63), null, "triangle", 0.6, 1, 0.06, { echo: 0.5 }); N(300, 900, 0, 0.6, 0.06, { q: 1 }); },
        scarabs: () => { for (let i = 0; i < 9; i++) N(2800 + (i % 3) * 500, 1500, i * 0.06, 0.04, 0.06, { q: 5 }); T(180, 120, "square", 0.1, 0.5, 0.025, { vib: 40 }); },
        twin: () => { T(M(76), M(77), "sine", 0, 0.7, 0.05, { vib: 15, echo: 0.5 }); T(M(76) * 1.03, M(77) * 1.03, "sine", 0.05, 0.7, 0.05, { vib: 17, echo: 0.5 }); T(M(64), null, "triangle", 0.4, 0.4, 0.04); },
        sandwall: () => { N(150, 600, 0, 1.4, 0.2, { type: "lowpass" }); T(60, 90, "sawtooth", 0, 1.2, 0.06, { filt: { f: 300 } }); N(1800, 500, 0.5, 0.8, 0.06, { q: 0.5 }); },
        stinger: () => { for (let i = 0; i < 5; i++) T(700 + i * 90, 650 + i * 90, "square", i * 0.05, 0.04, 0.03); T(M(90), M(80), "sawtooth", 0.35, 0.3, 0.04, { filt: { f: 3000 } }); },
    });
    // the Ringmaster's reworked moves
    Object.assign(BSND, {
        carousel: () => { [0, 0.18, 0.36, 0.54, 0.72].forEach((t, i) => T(M([72, 76, 79, 76, 72][i]), null, "triangle", t, 0.2, 0.05, { echo: 0.3 })); T(M(48), null, "sawtooth", 0, 0.9, 0.03, { filt: { f: 700 }, vib: 6 }); },
        balloons: () => { T(500, 1100, "sine", 0, 0.5, 0.05, { vib: 9 }); for (let i = 0; i < 4; i++) T(M(84 + i * 2), null, "sine", 0.2 + i * 0.1, 0.12, 0.04); N(4000, 2500, 0.1, 0.4, 0.04, { q: 3 }); },
        shells: () => { [0, 0.12, 0.24].forEach((t, i) => { N(900, 500, t, 0.07, 0.08, { q: 2 }); T(300 + i * 60, 180, "triangle", t + 0.05, 0.09, 0.07); }); T(M(79), M(83), "sine", 0.4, 0.3, 0.04); },
    });
    // Glitch's reworked moves
    Object.assign(BSND, {
        deadpix: () => { N(3000, 800, 0, 0.35, 0.06, { q: 2 }); [0, 0.07, 0.15, 0.26].forEach((t, i) => T(900 - i * 180, 120, "square", t, 0.06, 0.05)); T(M(36), null, "sawtooth", 0.3, 0.5, 0.04, { filt: { f: 500 } }); },
        idle: () => { [0, 0.25, 0.5].forEach(t => { T(880, 880, "square", t, 0.12, 0.05); T(660, 660, "square", t + 0.12, 0.1, 0.05); }); },
        beat: () => { [0, 0.16, 0.32, 0.48].forEach((t, i) => { T(i === 0 ? 1500 : 1100, 700, "square", t, 0.05, 0.07); N(2500, 2500, t, 0.03, 0.04, { q: 4 }); }); },
    });
    // the Magma Wyrm's reworked move
    Object.assign(BSND, {
        lavabomb: () => { T(M(31), M(24), "sawtooth", 0, 0.8, 0.07, { filt: { f: 500 }, vib: 4 }); N(700, 200, 0, 0.6, 0.06, { q: 1 }); T(900, 120, "triangle", 0.5, 0.3, 0.05); T(M(26), M(22), "square", 0.9, 0.3, 0.05); },
    });
    // the Void's reworked moves
    Object.assign(BSND, {
        flareburst: () => { T(400, 2200, "sine", 0, 0.7, 0.05, { vib: 5 }); N(5000, 1500, 0.55, 0.5, 0.07, { q: 1 }); T(M(96), null, "triangle", 0.6, 0.5, 0.04, { echo: 0.4 }); },
        orbit: () => { for (let i = 0; i < 6; i++) T(M(60 + i * 2), M(52 + i), "sine", i * 0.12, 0.3, 0.04, { vib: 7 }); T(M(31), M(24), "sine", 0, 1, 0.06, { echo: 0.3 }); },
    });
    const B = (name: string, icon: string, kind: string, d: number, desc: string, fx) => ({ name, icon, kind, d, desc, fx, sound: BSND[kind] });
    // the Lava Beast's
    Object.assign(BSND, {
        boulder: () => { [0, 0.28].forEach((t, i) => { N(700, 200, t, 0.22, 0.06, { q: 1.2 }); T(95 - i * 18, 34, "sine", t + 0.18, 0.34, 0.3); N(220, 90, t + 0.2, 0.3, 0.1, { q: 1 }); }); },
        prism: () => { [76, 83, 88, 95].forEach((n, i) => { T(M(n), null, "sine", i * 0.12, 0.7, 0.05, { echo: 0.45 }); T(M(n) * 2.01, null, "sine", i * 0.12 + 0.02, 0.25, 0.015); }); },
        heart: () => { [0, 0.16, 0.7, 0.86].forEach((t, i) => T(i % 2 ? 52 : 68, 36, "sine", t, 0.2, i % 2 ? 0.2 : 0.3)); N(180, 520, 0.9, 0.7, 0.05, { q: 1.5 }); },
        faultline: () => { [0, 0.07, 0.12, 0.22, 0.27].forEach((t, i) => N(1400 - i * 180, 300, t, 0.07, 0.09, { q: 3 })); T(46, 30, "triangle", 0.15, 1.1, 0.28, { vib: 9 }); N(130, 70, 0.2, 1, 0.1, { q: 0.9 }); },
        fuse: () => { for (let i = 0; i < 12; i++) N(3400 + (i % 3) * 700, 2600, i * 0.085, 0.045, 0.045, { q: 3 }); T(180, 300, "sine", 0.1, 0.9, 0.05); }
    });
    const MOVES = {
        paper: [B("Eraser Rain", "🧽", "erasers", 12, "erasers fall down two columns, three drops each, and rub out the top letter they land on: finish that letter's word to keep it", { proj: "🧽", aura: ["〰️", "✨"], motion: "fall" }),
            B("Fold Lines", "🗞️", "creases", 14, "creases fold whole lines of your board shut: drag along each crease to flatten it", { proj: "🗞️", aura: ["📃", "〰️"], motion: "pop" }),
            B("Ink Blot", "🖋️", "inkblot", 8, "drops a huge ink blot over the middle of your board", { proj: "⚫", aura: ["⚫", "💧"], motion: "pop" }),
            B("Red Underline", "🖊️", "underline", 14, "the red pen underlines three words: each underlined word loses its last letter every few seconds until you finish it", { proj: "🖊️", aura: ["✒️", "〰️"], motion: "drift" }),
            B("Appeal", "🖍️", "appeal", 6, "the red pen marks four right letters with a fuse: click each mark to appeal before it burns out", { proj: "🖍️", aura: ["❌", "✏️"], motion: "pop" })],
        garden: [B("Rose Trellis", "🌹", "trellis", 13, "a braided vine grows along a row or column and sets a rose on every square: each bud opens after a few seconds and takes its letter, unless its word is finished", { proj: "🌹", aura: ["🌹", "🌿"], motion: "rise" }),
            B("Petal Storm", "🌸", "brush", 12, "petals bury your clue list: brush them away with the pointer", { proj: "🌸", aura: ["🌸", "🌺"], motion: "fall" }),
            B("Aphid Swarm", "🐛", "aphids", 18, "an aphid lands on a letter and eats it, and keeps hatching more onto empty squares: type on an aphid's square to squash it before they spread", { proj: "🐛", aura: ["🐛", "🍃"], motion: "drift" }),
            B("Strangler Fig", "🌱", "fig", 16, "roots climb the columns from the bottom edge, coil round the lowest letter they reach and take it: click each root's pale tip to cut it", { proj: "🌱", aura: ["🍂", "🌱"], motion: "rise" }),
            B("Weed Wrap", "🌿", "weeds", 14, "weeds grow over your abilities: drag each one off to use it again", { proj: "🌿", aura: ["🌿", "🌱"], motion: "rise" })],
        squirrel: [B("Hoot Quiz", "❓", "quiz", 46, "the owl hoots a clue and hides all the others: finish its word before the time is up or it loses its first letter", { proj: "🦉", aura: ["❓", "🪶"], motion: "pop" }),
            B("Woodpecker", "🌳", "peck", 14, "a woodpecker hammers a marked column and drives its top letter out with every peck: finished words can't be pecked", { proj: "🌳", aura: ["🌳", "💨"], motion: "drift" }),
            B("Fireflies", "💡", "fireflies", 18, "the board goes dark and only squares near a firefly can be read or typed: follow the lights, or finish a word to settle a firefly on it", { proj: "🌑", aura: ["🌙", "✨"], motion: "drift" }),
            B("Talon Swoop", "🪶", "swoop", 12, "shadows grow over your squares: click each before the owl lands, or its talons clamp a 3 by 3 of letters and carry them off", { proj: "🪶", aura: ["🪶", "💨"], motion: "fall" }),
            B("Owl Barrage", "🦉", "barrage", 14, "a flock of owls drops sticks, acorns, rocks and pinecones over your board: each lands in a cloud of smoke and destroys the letter it hits", { proj: "🪨", aura: ["🪶", "💨"], motion: "fall" })],
        candy: [B("Fizzing Patch", "🍋", "fizz", 16, "a patch of sour fizz grows across your board and eats the letter in every square it covers: hit the green core in its heart to stop it", { proj: "🍋", aura: ["🟢", "💦"], motion: "pop" }),
            B("Bear Paw", "🧸", "paw", 26, "a gummy bear sweeps its honeyed paw along your rows: coated squares are held and then take their letters, so click the bear to send it away", { proj: "🍯", aura: ["🍯", "🟤"], motion: "drift" }),
            B("Gumdrop Rain", "🍭", "gumdrops", 20, "gumdrops fall and crush the letter they land on: pop them in the air, or rub off the ones that land", { proj: "🍭", aura: ["🍬", "🍭"], motion: "fall" }),
            B("Gum Bubble", "🫧", "bloat", 16, "seals your word in a bubble that swells on its own and with every letter you type elsewhere: finish the word first, or it bursts over a 3x3 of your board", { proj: "🫧", aura: ["🩷", "🫧"], motion: "rise" }),
            B("Chocolate River", "🍯", "river", 20, "a river of chocolate pours down one column and takes a letter at a time: type the right letter at its front to dam it for a few seconds", { proj: "🧈", aura: ["🧈", "💦"], motion: "drift" })],
        ocean: [B("Sucker Pull", "🦑", "pull", 20, "two tentacles reach in from the sides and haul a row of your letters toward the edge a square at a time: a letter dragged off the edge is lost, so type each square's right letter to anchor it", { proj: "🦑", aura: ["⚫", "🫧"], motion: "pop" }),
            B("Whirlpool Drain", "🌀", "plughole", 16, "a whirlpool spreads from the middle of the board and pulls every letter in its reach down the drain: drag the cork into its eye", { proj: "🌀", aura: ["🌊", "🫧"], motion: "swirl" }),
            B("Bubble Net", "🫧", "net", 18, "bubbles lift your letters off the board one at a time and carry them up into a net: pop a bubble before it gets there and its letter drops back", { proj: "🐚", aura: ["🐚", "💦"], motion: "drift" }),
            B("Riptide", "↩️", "current", 14, "a current drags one of your rows sideways every few seconds: finish the row to anchor it", { proj: "🐚", aura: ["↩️", "🌊"], motion: "swirl" }),
            B("Implosion", "🌊", "implode", 22, "the pressure closes in on your board ring by ring and crushes letters in the ring it reaches: finish the outer words to keep them safe", { proj: "🐙", aura: ["🫧", "⚫"], motion: "pop" })],
        snow: [B("Ice Cubes", "🧊", "cubes", 18, "six squares freeze in ice: press the right letter three times to crack each one", { proj: "🧊", aura: ["🧊", "❄️"], motion: "pop" }),
            B("Snowball Fight", "🌨️", "snowfight", 28, "snowballs arc in at squares you can see marked and knock their letter off, leaving a pile that freezes the square: bat a ball away by typing its square's right letter, or click a pile to dig it out before it melts", { proj: "🌨️", aura: ["❄️", "⚪"], motion: "fall" }),
            B("Ice Spears", "🏔️", "spears", 14, "spears grow down over three columns, a stage every second, and when they are full they drop and wipe every letter in their column: finish a word through the column to shatter a spear", { proj: "🏔️", aura: ["❄️", "🧊"], motion: "fall" }),
            B("Whiteout", "🥶", "blizzard", 22, "a blizzard hides every square except the word you are in, and snow buries any square that stays hidden too long: keep moving through your words", { proj: "🧤", aura: ["❄️", "🥶"], motion: "drift" }),
            B("Ice Plates", "❄️", "plates", 18, "the board cracks into four plates that drift apart: drag each one back", { proj: "❄️", aura: ["🧊", "✳️"], motion: "spark" })],
        rain: [B("Forked Strike", "⚡", "forks", 20, "three rings tighten on three squares at once, then forked bolts fall and wipe each square and the ones beside it: finish a word through a ringed square to ground its bolt", { proj: "⚡", aura: ["⚡", "💥"], motion: "spark" }),
            B("Twin Bolts", "🗲", "storm", 22, "two lightning bolts fall one after the other; each picks the word you are in, hits its middle and arcs along every unfinished letter, so finish the word or move to another one before it falls", { proj: "⚡", aura: ["⚡", "✨"], motion: "fall" }),
            B("Storm Drain", "🌊", "drains", 18, "three drains open under the board and pull the lowest letter of their column down into the water: finish a word through a drain's column to plug it", { proj: "🌊", aura: ["💧", "🌊"], motion: "rise" }),
            B("Shock Wave", "🌩️", "shock", 14, "a wave of thunder crosses a marked row and every unfinished letter it passes hops one square along (the last one falls off the edge): finish the row to anchor it", { proj: "🌩️", aura: ["⚡", "💥"], motion: "spark" }),
            B("Hailstorm", "🧊", "hail", 16, "hailstones fall one after another and knock out the letter they land on: click each one in the air", { proj: "🧊", aura: ["🧊", "💧"], motion: "fall" })],
        sky: [B("Wind Lane", "🌪️", "lanes", 16, "two lanes of wind cross the board, marked first: any letter you type inside one is blown away and never lands, so stay out of them, or finish a word through a lane to close it", { proj: "🌪️", aura: ["💨", "🍃"], motion: "drift" }),
            B("Twister", "🌀", "cyclone", 20, "a twister wanders your board, flipping your Across and Down and lifting the letters it passes over into the air to drop them in the wrong squares: every right letter you type wears it down", { proj: "🌀", aura: ["🌀", "💨"], motion: "swirl" }),
            B("Turbulence", "💨", "turb", 14, "the board rocks from side to side, and any letter you type while it is tilted lands a square to the side: type only when the bubble is level", { proj: "✈️", aura: ["💨", "☁️"], motion: "swirl" }),
            B("Dogfight", "🛩️", "dogfight", 22, "biplanes loop over the board and strafe three letters at a time and fire missiles that wipe four: click each plane twice to shoot it down, or click a missile to blow it up", { proj: "☁️", aura: ["☁️", "🌫️"], motion: "drift" }),
            B("Drone Hoard", "👾", "hoard", 22, "five drones arrive: four work through words letter by letter with red lasers and one shoots the square your cursor is on: click each drone to shoot it down", { proj: "🛩️", aura: ["💨", "⚡"], motion: "drift" })],
        desert: [B("Cartouche", "🐪", "cartouche", 22, "a golden seal closes round one word: nothing can be typed in it, and every couple of seconds a stone glyph is stamped onto it and wipes a letter: finish a crossing word through the seal to break it", { proj: "📜", aura: ["❓", "🔄"], motion: "swirl" }),
            B("Beetle Tunnel", "🏜️", "tunnel", 20, "a beetle ploughs a ridge of sand under a row, and when the tunnel is done it falls in and takes every letter above it: finish the row, or type a right letter on the ridge to cave it in early", { proj: "🏜️", aura: ["🟫", "💨"], motion: "drift" }),
            B("Skeleton Guard", "💀", "guards", 26, "two skeleton riders gallop across two rows and wipe them, then dismount and stab letters one by one: take the sword that appears and cut them down before the sands take them", { proj: "🌅", aura: ["🪞", "✨"], motion: "pop" }),
            B("Sandstorm", "💨", "sandstorm", 20, "a storm of sand blots out half the board and tears letters out of it: type through it, because finished words are safe", { proj: "🟫", aura: ["🟫", "➡️"], motion: "drift" }),
            B("Scorpion Poison", "🦂", "poison", 22, "three scorpions poison three words: every letter in them melts, and any letter you type there melts for 15 seconds: click each scorpion before it stings", { proj: "🦂", aura: ["🦂", "☠️"], motion: "pop" })],
        carnival: [B("Carousel Row", "🔁", "carouselx", 22, "a row of your board spins round like a carousel: after five seconds a signal lights up, then click the row to stop it, timed so the letters come round to their own squares, or they stay where it stopped", { proj: "🎪", aura: ["🎪", "✨"], motion: "orbit" }),
            B("Balloon Bunch", "🎈", "bomber", 22, "balloons rise over your board: pop them all, because any left turn into bombs and dive into your squares", { proj: "🎈", aura: ["🎈", "🎊"], motion: "rise" }),
            B("Card Trick", "🎩", "cards", 24, "three cards are dealt, one is the ace, and they are shuffled: pick the ace, or the clown is fired from the cannon along that row and wipes it", { proj: "🥜", aura: ["🔀", "❓"], motion: "swirl" }),
            B("Cannonball", "💣", "bomb", 8, "fires a bomb onto a square that blows a 5×5 area: type the square's right letter to defuse it", { proj: "💣", aura: ["💥", "🎪"], motion: "pop" }),
            B("Fireworks", "✨", "fireworks", 14, "rockets rise from the bottom of the board and burst over your squares, wiping a 3 by 3 each: click a rocket to put it out", { proj: "🎩", aura: ["🎪", "✨"], motion: "orbit" })],
        arcade: [B("Scan Line", "👾", "scanline", 24, "a line of static sweeps a row, then a column, then a row, then a column, wiping every unfinished letter it crosses: click a square in its path to raise a firewall that stops it", { proj: "👾", aura: ["▦", "▩"], motion: "spark" }),
            B("Input Delay", "📶", "inputlag", 10, "for a few seconds every key lands a second after you press it, and the letter fades in glitching while you wait: slow down and let each letter land", { proj: "📶", aura: ["⏪", "⌛"], motion: "drift" }),
            B("Stuck Key", "⌨️", "stuckkey", 20, "a key jams and types itself along a row, then the next, then down two columns: click each yellow square to put your letter back", { proj: "💢", aura: ["💢", "❌"], motion: "pop" }),
            B("Pixel Snake", "🐍", "snake", 16, "a neon snake slithers in through a glitch portal and eats every letter it reaches, growing with each one: click it three times to stop it", { proj: "🐍", aura: ["🐍", "▦"], motion: "spark" }),
            B("Beat Gate", "🎵", "beat", 10, "a metronome ticks: only keys pressed on the beat count", { proj: "🎵", aura: ["🎵", "▩"], motion: "spark" })],
        robot: [B("Autocorrect", "🔧", "autocorrect", 14, "\"corrects\" every other letter you type into a wrong one", { proj: "🔧", aura: ["⚙️", "🔣"], motion: "spark" }),
            B("Laser Grid", "🎯", "lasers", 20, "beams are aimed in a line, a cross or a comb and burn the letters off your fullest lines, and a tally counts what they take: finish words to shut the grid down", { proj: "🎯", aura: ["⚡", "✦"], motion: "spark" }),
            B("Captcha", "🔍", "pickgrid", 16, "nine squares light up: click every one that shows a vowel, but a consonant gets its row or column burned by a laser, and any vowel left costs a letter", { proj: "🔍", aura: ["👾", "❓"], motion: "pop" }),
            B("Surge", "🔋", "surge", 14, "the lights flicker on a beat: type while they are out and the surge fries three letters", { proj: "🔋", aura: ["⚡", "·"], motion: "swirl" }),
            B("Factory Reset", "⚙️", "factory", 8, "unlocks everything and scraps your two longest finished words, square by square", { proj: "⚙️", aura: ["💾", "⚙️"], motion: "swirl" })],
        library: [B("Haunted Word", "👻", "haunting", 18, "a ghost takes one of your words and shuffles its letters: type the whole word right, letter by letter. A slip sends you two letters back, and if time runs out the word goes dark", { proj: "👻", aura: ["👻", "🕯️"], motion: "drift" }),
            B("Banshee", "🌫️", "banshee", 22, "a banshee sweeps a path she shows first and wipes the letters she crosses: drag salt onto the path and she turns back at each pile", { proj: "🌫️", aura: ["👻", "💨"], motion: "swirl" }),
            B("Graveyard", "💀", "graveyard", 14, "gravestones rise on your right letters and slow your hands with every stone: finish a word to clear its stones", { proj: "💀", aura: ["💀", "💨"], motion: "pop" }),
            B("Poltergeist", "📚", "books", 12, "books fly across the room and knock out the letters they cross: swipe them out of the air", { proj: "📚", aura: ["📚", "💨"], motion: "drift" }),
            B("Torn Pages", "📜", "scraps", 14, "rips clues off your list and sets them fluttering: drag each scrap back onto its clue", { proj: "📜", aura: ["📄", "✂️"], motion: "fall" })],
        volcano: [B("Heat Haze", "👀", "haze", 22, "the Wyrm's eye opens and the squares round your cursor shimmer, then burn their letters away after a second: keep your cursor moving", { proj: "👀", aura: ["🔥", "👀"], motion: "orbit" }),
            B("Wildfire", "🔥", "sparks", 22, "embers rain on your squares and each starts a fire that spreads and burns fast: type a burning square's right letter to snuff it", { proj: "🔥", aura: ["🔥", "✨"], motion: "rise" }),
            B("Lava Bomb", "🌋", "lavabomb", 12, "molten bombs arc over the screen and land on your squares after two and a half seconds: click each one in the air, or it burns four squares away", { proj: "🌋", aura: ["🔥", "💥"], motion: "fall" }),
            B("Dragon Brood", "🥚", "brood", 26, "red hatchlings fly over your board breathing fire at your letters, many at first and fewer as they tire: click each one to cool it for good", { proj: "🪨", aura: ["🪨", "🔥"], motion: "fall" }),
            B("Dragon Fire", "🐉", "dragonfire", 22, "the Wyrm roars and calls great dragons that sweep your board with fire and drop fireballs: click the fireballs, finished words are safe", { proj: null, aura: ["🔥", "☠️"], motion: "pop" })],
        space: [B("Event Horizon", "🪐", "horizon", 26, "a black hole opens in the middle of your board and drags your letters in, then bursts and flings them and rocks over the board: click the hole 5 times to collapse it first", { proj: "🪐", aura: ["🪐", "·"], motion: "swirl" }),
            B("Solar Flare", "☀️", "flare", 3, "a blinding flash: you can't see anything", { proj: "☀️", aura: ["✴️", "✨"], motion: "spark" }),
            B("Orbit Catch", "🌀", "orbit", 16, "a black hole pulls letters off your board and they circle it, slowly falling in: click each as it passes to put it back", { proj: "🌀", aura: ["✦", "💫"], motion: "swirl" }),
            B("Moon Crush", "🌙", "mooncrush", 18, "the Void conjures a moon, crushes it in its claws and crushes it to pieces that rain down on your board, wiping a ton of letters and leaving smoke: click each piece as it falls to break it", { proj: null, aura: ["🚀", "✨"], motion: "drift" }),
            B("Wormhole", "🕳️", "wormhole", 24, "a wormhole opens over your board: click it to fly a ship through it, dodging what the Void throws for ten seconds. Survive and your longest word is filled in and locked, get hit and the Void takes a word", { proj: "🕳️", aura: ["·", "✦"], motion: "swirl" })],
        // the Cursed Angel
        rift: [B("Judgment Rays", "☀️", "judgment", 2, "drops rays of light that clear three whole rows of your board, locked letters too (it shows which ones while it winds up)", { proj: "☀️", aura: ["✨", "⭐"], motion: "fall" }),
            B("Heaven's Arrows", "💫", "arrows", 14, "three golden arrows fly into your board and stick: click each one three times to break it, or it bursts into a blinding explosion that clears the squares around it", { proj: null, aura: ["·", "✦"], motion: "drift" }),
            B("The Forbidden Verse", "📖", "bookread", 9, "the angel reads the stolen book and casts two spells from other bosses at once, chosen by how you are playing: click the book three times to slam it shut", { proj: "☀️", aura: ["✨", "⭐"], motion: "pop" }),
            B("Holy Spears", "🔱", "holyspears", 26, "glowing spears are hurled into your board, cracking it more and more: break them with two clicks each, or the whole board shatters and falls away, the angel takes three words, and the board glows back after five seconds", { proj: "📜", aura: ["📄", "✨"], motion: "swirl" }),
            B("Tithe of Light", "🪙", "tithe", 12, "turns every third right letter you type into a coin that flies to its board: click the coin to catch it and get the letter back", { proj: null, aura: ["✨", "⭐"], motion: "orbit" }),
            // five more
            B("Seraph's Lance", "⚡", "lance", 2, "drives beams of angelic light down three whole columns, clearing them (it shows which ones first)", { proj: "🔱", aura: ["✨", "⭐"], motion: "fall" }),
            B("Divine Decree", "⚜️", "decree", 10, "forbids the letter you need most for 10 seconds: you can't type it", { proj: "⚜️", aura: ["✨", "📜"], motion: "pop" }),
            B("Ascension", "🕊️", "ascend", 10, "sends angel birds to carry off 5 of your letters (click a bird to get its letter back), and every 2 seconds another floats up", { proj: null, aura: ["🕊️", "✨"], motion: "rise" }),
            B("Trumpet Blast", "📯", "trumpet", 1, "blows three blasts that each scramble the letters inside two of your unfinished words", { proj: "📯", aura: ["🎵", "✨"], motion: "spark" }),
            B("Penance", "⛓️", "penance", 12, "makes every wrong letter you type cost you one of your right ones", { proj: "⛓️", aura: ["⛓️", "✨"], motion: "orbit" })],
        // the secret worlds' bosses: each has its own signature moves (cluster, thieves, trident, tornado, sanddive,
        // sandball, lavacols: see campaign.js hitMe) and borrows the rest
        hollow: [B("Acorn Bomb", "💣", "cluster", 8, "drops a giant acorn that bursts into 6 small ones: click each before it blows a 3×3 hole", { proj: "🌰", aura: ["🌰", "💥"], motion: "fall" }),
            B("Thieving Squirrels", "🐿️", "thieves", 14, "sends squirrels running off with 5 of your letters: chase one down and click it twice", { proj: null, aura: ["🐿️", "🌰"], motion: "drift" }),
            B("Pinecone Barrage", "🌲", "pinecones", 6, "knocks a letter out of 4 different words, and the squares stay too prickly to type in for a while", { proj: "🌲", aura: ["🌲", "💥"], motion: "fall" }),
            B("Acorn Toss", "🌰", "acorntoss", 14, "acorns are thrown at your board and each one catches a letter, then rolls back to the boss with it: click the acorn to break it and get your letter back", { proj: "🌰", aura: ["🌰", "🧮"], motion: "drift" }),
            B("Alarm Call", "👀", "alarm", 16, "a sentry watches your board: every wrong letter makes it shriek, and a squirrel runs in and steals one of your right letters. Click the sentry once to silence it", { proj: "🐿️", aura: ["👀", "🌰"], motion: "drift" }),
            B("Root Bind", "🌱", "rootbind", 12, "roots you to your word: you can't leave it until you type 2 right letters in it", { proj: "🌳", aura: ["🌿", "🌳"], motion: "rise" }),
            B("Forgetful Squirrel", "🍂", "forgetful", 18, "it buries three of your letters under five leaf mounds and forgets which: dig them up, a wrong mound only holds a pinecone that blocks a square", { proj: "🌰", aura: ["🍂", "🌰"], motion: "pop" }),
            B("Splinters", "🌿", "splinter", 10, "fills your keys with splinters: one Backspace tears out the whole word", { proj: "🌿", aura: ["🍂", "💥"], motion: "spark" }),
            B("Stampede", "💥", "stampede", 9, "a hoard of squirrels charges across your board, kicking letters into the air, jumbling and destroying them", { proj: "🥜", aura: ["🥜", "🌀"], motion: "swirl" }),
            B("Hollow Tree", "🌳", "treehole", 40, "a tree grows over your board with a hole in it: go in, and swipe five squirrels off your board in ten seconds, or they nibble your words and feed the giant squirrel", { proj: null, aura: ["🐿️", "📜"], motion: "drift" })],

        atlantis: [B("The Trident", "🔱", "trident", 6, "hurls its own trident into your board, charging 5 of your letters: click it 3 times to break it, or they're dragged down to its board", { proj: null, aura: ["🔱", "⚡"], motion: "fall" }),
            B("Sunken Anchor", "⛓️", "anchor", 14, "an anchor drops on a chain into your board: break the chain with 3 clicks, or in a few seconds it turns magnetic and drags its column and the two beside it up the chain", { proj: "🐚", aura: ["🐚", "🫧"], motion: "pop" }),
            B("Hold Your Breath", "🫧", "breath", 15, "drags you under: every letter costs air, so catch the rising bubbles, or you gasp and lose letters", { proj: "🌊", aura: ["🫧", "🌊"], motion: "rise" }),
            B("Tsunami", "🌊", "tsunami", 7, "raises a wave over your board: click up to 4 letters to anchor them before it breaks and washes others away", { proj: null, aura: ["🌊", "💧"], motion: "fall" }),
            B("Eye of the Storm", "🌩️", "stormeye", 14, "wraps your board in its storm: you can only type inside the moving eye, and lightning tears two letters from outside it every two seconds", { proj: null, aura: ["🌩️", "💨"], motion: "swirl" }),
            B("Giant Clam", "🦪", "clam", 1, "locks 4 of your best letters in a giant clam: click it while it's open to take them back, or it keeps them", { proj: "🦪", aura: ["🦪", "✨"], motion: "pop" }),
            B("Maelstrom", "🌀", "maelstrom", 12, "sets a whirlpool turning under your board that sucks the letters on the board's rim into its eye, one at a time, until you finish 2 words", { proj: "🌊", aura: ["🌊", "🌀"], motion: "swirl" }),
            B("Cross Current", "↔️", "crosscur", 14, "a current runs through the row and column of your cursor: you cannot type in either until you finish a word, and it drags your cursor to its end", { proj: "🌊", aura: ["🌊", "💧"], motion: "fall" }),
            B("Siren Song", "🎵", "sirens", 16, "two sirens sing: they call your highlight away to other words, then slowly drag your cursor to their rocks until you reach one and click her", { proj: "🎵", aura: ["🎵", "🫧"], motion: "orbit" }),
            B("Water Ball", "💦", "waterball", 12, "the boss gathers a ball of water and throws it at your cursor: it bursts over 5 by 5 squares, washing out the letters and flooding the squares for a few seconds (click the ball 3 times to burst it first)", { proj: "🌊", aura: ["🌊", "💧"], motion: "drift" })],

        dunes: [B("Chasing Spout", "🌪️", "spout", 16, "a sand spout drifts over your board toward the square you last typed in, flinging every letter it crosses (click it 3 times to break it)", { proj: null, aura: ["🟫", "💨"], motion: "swirl" }),
            B("Burrow Line", "🪱", "burrowline", 9, "the worm lands on your board, tunnels along a line destroying every letter on it, then bursts out and throws sand over the rest", { proj: "🪱", aura: ["🟫", "💥"], motion: "fall" }),
            B("Sand Ball", "🟤", "sandball", 0, "rolls a ball of sand over two rows of your board and turns their letters into letters on its board: break it first and they stay yours", { proj: "🟤", aura: ["🟫", "✨"], motion: "orbit" }),
            B("Sandpit", "🕳️", "sandpit", 14, "a sandpit opens over your board and grows from one square to five wide, swallowing every letter inside (click it 5 times to fill it)", { proj: "🕳️", aura: ["🟫", "💥"], motion: "fall" }),
            B("Tremor Sense", "〰️", "tremor", 16, "listens through the sand: letters typed less than a second apart send ripples through it, and at three ripples it breaches under your cursor, swallowing your word", { proj: null, aura: ["🟫", "〰️"], motion: "drift" }),
            B("Excavation", "🔍", "excavate", 15, "buries your letters in sand: sweep your pointer back and forth over each one to brush it clean, or it stays buried", { proj: null, aura: ["🟫", "✨"], motion: "fall" }),
            B("Quicksand", "🟫", "quicksand", 14, "turns your board soft: a letter sinks 5 seconds after you type it unless its word is finished", { proj: "🟤", aura: ["🟫", "💨"], motion: "fall" }),
            B("The Pharaoh's Scales", "🏛️", "scales", 12, "weighs the two halves of your board: have as many letters on one side as the other when time is up, or the heavy side crumbles", { proj: null, aura: ["🏛️", "✨"], motion: "orbit" }),
            B("Sand Roar", "🔊", "sandroar", 14, "the worm roars: sand flies up and tears letters out, then three columns of sand drop on your board, destroying everything in them and blocking typing for ten seconds", { proj: "🕰️", aura: ["🟫", "✨"], motion: "orbit" }),
            B("Shaky Ground", "📶", "shaky", 15, "the worm moves under your board and shakes it: your cursor and highlighted word keep slipping away", { proj: "📜", aura: ["📜", "💨"], motion: "swirl" })],

        cave: [B("Lava Columns", "🌋", "lavacols", 14, "pours lava down three columns of your board: you can't type or click there, and any column still hot when it ends burns your letters (finish a word through one to cool it)", { proj: "🌋", aura: ["🔥", "🟥"], motion: "fall" }),
            B("Thermal Vents", "♨️", "vents", 14, "vents open under three squares of your board and blow the letters above them upward, one square a second, losing the top one: type a vent square's right letter to cap it", { proj: null, aura: ["♨️", "🔥"], motion: "rise" }),
            B("Magma Rocks", "🪨", "magmarocks", 13, "magma rocks fall on your letters, exploding on impact and throwing fragments that burn other letters (click a rock before it lands)", { proj: "🪨", aura: ["🪨", "💥"], motion: "fall" }),
            B("Molten Letters", "🫠", "molten", 1, "melts 6 of your right letters: retype each within 7 seconds or it's gone", { proj: "🫠", aura: ["🔥", "💧"], motion: "pop" }),
            B("Crystal Prism", "💎", "prism", 18, "raises a prism: every letter you type is copied into the opposite square too (finish 2 words to shatter it)", { proj: "💎", aura: ["💎", "✨"], motion: "spark" }),
            B("Magma Heart", "❤️", "heart", 18, "hangs a magma heart over your board that burns letters as it beats: strike it on the beat to shatter it", { proj: null, aura: ["🔥", "❤️"], motion: "pop" }),
            B("Lava Rise", "🌅", "lavarise", 12, "roars, and lava floods the bottom rows of your board: it burns every letter there and blocks typing for ten seconds", { proj: "🟥", aura: ["🔥", "💥"], motion: "fall" }),
            B("Lava Shield", "🛡️", "lavashield", 14, "wraps the boss in a lava barrier that wastes your next attack, then fires a lava laser across a row and lets it drip down the columns", { proj: null, aura: ["🪨", "💥"], motion: "pop" }),
            B("Rock Minions", "😡", "minions", 15, "rock minions climb onto your board, find the busiest 4 by 4 area and blow up after two seconds: click one while it glows to smash it", { proj: "🪨", aura: ["🔥", "✨"], motion: "pop" }),
            B("Cursor Overheat", "🔥", "cursorheat", 15, "your cursor overheats if it stays still for two seconds, then explodes over 3 by 3 squares and leaves a column of lava", { proj: "🔥", aura: ["🔥", "✨"], motion: "spark" })],

        // Supercharged Glitch: everything it does is fast and hard
        overdrive: [B("Overload Cross", "🎯", "overload", 2, "fires two crossing beams that wipe both diagonals through a square (it shows them while it winds up)", { proj: "🎯", aura: ["⚡", "💥"], motion: "spark" }),
            B("Bit Flip", "🔣", "bitflip", 5, "flips 5 of your right letters into the next letter along", { proj: "🔣", aura: ["0", "1"], motion: "pop" }),
            B("Hard Defrag", "🧩", "frags", 14, "tears 5 of your right letters into shards: drag each one back onto its square", { proj: "🧩", aura: ["▦", "▩"], motion: "swirl" }),
            B("Overvolt", "⚡", "overvolt", 7, "writes 7 letters in a flash, then burns out for 3 seconds", { proj: null, aura: ["⚡", "🔥"], motion: "rise" }),
            B("Remote Access", "🖱️", "remote", 15, "takes over a second cursor that locks onto your word: switch words before it fires", { proj: "🖱️", aura: ["⚡", "▦"], motion: "drift" }),
            B("Key Swap", "⌨️", "keyswap", 14, "swaps keys on your keyboard in pairs: finish 2 words to get them back", { proj: "⌨️", aura: ["▦", "✨"], motion: "orbit" }),
            B("Virus Scan", "🦠", "sweep", 14, "sweeps a scan line down your board: type a right letter in a row before the line gets there, or it deletes from that row", { proj: "🦠", aura: ["▩", "✨"], motion: "drift" }),
            B("Forced Download", "📥", "download", 12, "starts downloading your letters to itself: every right letter you type pushes the bar back", { proj: "📥", aura: ["▦", "⚡"], motion: "rise" }),
            B("Slot Reels", "🎰", "reels", 12, "sets 4 of your letters spinning: click each one while it shows the right letter", { proj: "🎰", aura: ["✨", "▩"], motion: "pop" }),
            B("Tune the Dial", "📺", "tuner", 20, "static drowns your board: drag the dial until the picture holds", { proj: "📺", aura: ["⚡", "▒"], motion: "spark" })]
    };
    const WORLD_PITCH = { paper: 0, garden: 2, squirrel: -2, candy: 5, ocean: -3, snow: 7, rain: -5, sky: 4, desert: -1, carnival: 3, arcade: 6, robot: -4, library: -6, volcano: -7, space: -8, rift: 9, hollow: -3, atlantis: -4, dunes: -2, cave: -9, overdrive: 8 };

    // ---------------------------------------------------------------------------------------------
    // How hard each boss fights.
    // k goes from 0 (world 1) to 1 (world 15); everything scales smoothly between the two ends.
    //   every     seconds between attacks              windup  seconds of warning before an attack lands
    //   power     how long its effects last (x)        rageSpeed  how much faster it writes when enraged
    //   (how fast it solves is campaign.js's botTimeFor; it gets enraged when you've done RAGE_RATIO times as much as it has)
    //   double    enraged, it chains two moves at once  first   seconds before its first attack
    // ---------------------------------------------------------------------------------------------
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    function threat(si, n = 15) {
        const k = Math.max(0, Math.min(1, si / Math.max(1, n - 1)));
        return {
            k, every: lerp(34, 15, k), windup: lerp(4.2, 2.2, k), power: lerp(0.8, 1.35, k),
            rageSpeed: lerp(1.1, 1.4, k), double: k >= 0.6, first: lerp(20, 8, k),
            stars: 1 + Math.round(k * 4)          // 1 to 5 skulls on the level sheet
        };
    }

    // ---------------------------------------------------------------------------------------------
    // Animations
    // ---------------------------------------------------------------------------------------------
    const layer = () => document.getElementById("overlay") || document.body;
    const still = () => U.motion() === "still";

    // ---- the physical look ----
    // Every shot and swarm is drawn on the spells canvas: comets, embers, leaves, drops, flakes, sparks. The emoji a
    // caller names only picks WHAT is drawn (fire = embers, leaves = leaves, water = drops...), never the emoji itself.
    const KIT = () => (typeof Spells !== "undefined" && Spells.kit && Spells.kit.spray ? Spells.kit : null);
    const LOOK = {
        "🔥": ["ember", ["#ffcf3f", "#ff7a1f", "#ff3d00"]], "♨️": ["glow", ["rgba(255,160,90,.7)", "rgba(200,190,190,.6)"]], "🌋": ["ember", ["#ff6a00", "#ffcf3f"]], "🪨": ["crumb", ["#8d6f60", "#c9ab98", "#57413a"]], "💎": ["star", ["#e0faff", "#7fd8ff"]], "❤️": ["heart", ["#ff5a1f", "#ff9a5a"]], "🟥": ["square", ["#c8301a", "#3a1a14", "#ff7a1f"]], "🫠": ["drop", ["#ff8a2a", "#ffcf6a"]],
        "🍂": ["leaf", ["#e07a2e", "#c4561f", "#f2b53c"]], "🍁": ["leaf", ["#d9542a", "#a8452a"]], "🌱": ["leaf", ["#7be36b", "#3fbf6b"]], "🌿": ["leaf", ["#3f8f3a", "#6fbf4a"]],
        "🌼": ["petal", ["#ffd23f", "#fff3a0"]], "🌸": ["petal", ["#ffc1d9", "#ff8fb8"]], "🌹": ["petal", ["#e2283c", "#a8152a"]], "🥀": ["petal", ["#8a4a4a", "#5a2a2a"]],
        "💧": ["drop", ["#7fb2ff", "#c9e0ff"]], "🌊": ["drop", ["#4fa3e8", "#c9ecff"]], "💦": ["drop", ["#7fd0ff", "#ffffff"]], "🫧": ["bubble", ["#ffffff"]],
        "❄️": ["flake", ["#ffffff", "#cfeeff"]], "🧊": ["crumb", ["#cfeeff", "#9fd8ff"]], "🧤": ["flake", ["#cfeeff", "#ffffff"]], "🌨️": ["flake", ["#ffffff"]],
        "⚡": ["streak", ["#ffe066", "#ffffff"]], "💥": ["star", ["#ffcf3f", "#ff7a1f", "#ffffff"]], "✨": ["star", ["#fff8d0", "#ffd23f"]], "⭐": ["star", ["#ffd23f"]],
        "💨": ["streak", ["rgba(255,255,255,.85)", "rgba(220,235,255,.8)"]], "🌀": ["ring", ["#7ae0ff", "#b48cff"]], "☁️": ["glow", ["rgba(255,255,255,.8)"]],
        "👻": ["glow", ["rgba(191,243,228,.8)", "rgba(239,255,250,.8)"]], "🩷": ["heart", ["#ff6fb5", "#ffb3d6"]], "🧁": ["heart", ["#c08bff", "#ff9ccf"]],
        "🟫": ["dot", ["#d9a35c", "#c48a45", "#ecc68e"]], "✂️": ["streak", ["#d0d6de", "#ffffff"]], "🐛": ["dot", ["#7be36b"]], "🍬": ["square", ["#ff5fa2", "#7ad7ff", "#ffd23f"]],
        "🎉": ["square", ["#e2483c", "#ffd23f", "#4fa3e8", "#7dff6b"]], "▒": ["square", ["#c8c8c8", "#ffffff", "#888888"]], "🦂": ["drop", ["#9be36b", "#5fbf2a"]],
        "☠️": ["glow", ["rgba(150,255,100,.6)"]], "🕳️": ["ring", ["#2b2233", "#5a4a7a"]], "☂️": ["drop", ["#c9e0ff"]], "☀️": ["star", ["#ffe066", "#fff8d0"]],
        "🌑": ["glow", ["rgba(60,20,110,.75)", "rgba(155,107,255,.6)"]], "💫": ["star", ["#fff6d8", "#ffd06b"]], "📜": ["square", ["#f6ecd2", "#e8c66a"]], "🪙": ["star", ["#ffd06b", "#c9902f"]], "🌠": ["star", ["#fff6d8", "#c49bff"]]
    };
    const lookOf = (emojis, color: string) => {
        const looks = (emojis || []).map(e => LOOK[e]).filter(Boolean);
        if (looks.length) return looks;
        return [["star", [color || "#ffd23f", "#ffffff"]]];
    };
    // a drawn shot from one point to another along a path (a glowing comet in the power's colour); resolves when it lands
    function fly(from, to, emoji, path = "arc", ms = 560, color: string) {
        const K = KIT();
        if (still() || !K) return Promise.resolve();
        const [shape, cols] = lookOf([emoji], color)[0], c = color || cols[0], trail = [];
        K.add({ life: ms / 1000, draw(ctx: CanvasRenderingContext2D, k: number) {
            let x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
            if (path === "arc") y -= Math.sin(k * Math.PI) * 140;
            if (path === "zig") y += Math.sin(k * Math.PI * 6) * 26 * (1 - k);
            if (path === "spiral") { const a = k * Math.PI * 5, rr = 60 * (1 - k); x += Math.cos(a) * rr; y += Math.sin(a) * rr; }
            if (path === "rise") { x += Math.sin(k * 9) * 18; y -= Math.sin(k * Math.PI) * 60; }
            trail.push([x, y]); while (trail.length > U.inFrames(16)) trail.shift();
            ctx.globalCompositeOperation = "lighter";
            // the tail: a ribbon of light that thins out behind it, with glows along it
            ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = c;
            for (const [from_, w, al] of [[0, 3, 0.25], [Math.floor(trail.length / 2), 7, 0.45]]) {
                if (trail.length - from_ < 2) continue;
                ctx.globalAlpha = al; ctx.lineWidth = w;
                ctx.beginPath(); trail.slice(from_).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
            }
            ctx.globalAlpha = 1;
            trail.forEach(([px, py], i) => { if (i % 3 === 0) K.haloAt(ctx, px, py, 4 + i * 0.9, c, (i / trail.length) * 0.6); });
            K.haloAt(ctx, x, y, 30, c, 1);
            K.haloAt(ctx, x, y, 12, "#ffffff", 1);
            ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
            const tw = Math.sin(k * 40);
            if (tw > 0.5) { ctx.globalAlpha = (tw - 0.5) * 2; ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x, y - 2); ctx.lineTo(x + 22, y); ctx.lineTo(x, y + 2); ctx.closePath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 2, y); ctx.lineTo(x, y + 18); ctx.lineTo(x - 2, y); ctx.closePath(); ctx.fill(); }
            if (U.chance(0.5)) K.spray({ x, y }, 1, { color: cols, shape, speed: [20, 80], size: [2, 4], g: 120, life: [0.3, 0.6] });
        } });
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    // a swarm of drawn particles over an element for a while (what they are comes from the emojis named)
    //   motion: pop (burst out), fall (from above), rise (from below), drift (sideways), swirl (spiral in), spark, orbit
    function aura(target, emojis, motion = "pop", n = 14, ms = 1600, color: string) {
        const K = KIT();
        if (still() || !K || !target) return;
        const r = target.getBoundingClientRect();
        if (!r.width) return;
        const looks = lookOf(emojis, color), life = ms / 1000, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const count = Math.round(n * (U.motion() === "lite" ? 1 : 2));
        if (motion === "orbit") {                            // energy circling something that's charging up
            const cols = color ? [color, "#ffffff"] : looks[0][1], R = Math.max(r.width, r.height) * 0.55;
            K.add({ life, draw(ctx: CanvasRenderingContext2D, k: number, t: number) {
                ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, k * 4) * (k > 0.85 ? (1 - k) / 0.15 : 1);
                const al = ctx.globalAlpha;
                for (let i = 0; i < 6; i++) { const a = t * (3 + k * 6) + i * 1.047, rr = R * (1 - k * 0.35), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; K.haloAt(ctx, x, y, 14, cols[i % cols.length], 0.9); ctx.globalAlpha = al; ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
                for (let i = 0; i < 4; i++) { const a = -t * (2 + k * 4) + i * 1.571, rr = R * 0.7 * (1 - k * 0.3); K.haloAt(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.6, 9, cols[0], 0.6); }
                ctx.globalAlpha = al;
                ctx.strokeStyle = cols[0]; ctx.lineWidth = 2; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(cx, cy, R * (1 - k * 0.35), t * 4, t * 4 + 2); ctx.stroke();
            } });
            return;
        }
        for (let i = 0; i < count; i++) {
            const [shape, cols] = looks[i % looks.length];
            const o = { color: cols, shape, life: [life * 0.5, life], size: shape === "glow" ? [8, 16] : [3, 7], delay: life * 0.3, spin: 5 };
            let at = { x: r.left + Math.random() * r.width, y: r.top + Math.random() * r.height };
            if (motion === "fall") { Object.assign(o, { angle: Math.PI / 2, spread: 0.4, speed: [30, 110], g: 160 }); at.y = r.top - 10; }
            else if (motion === "rise") { Object.assign(o, { angle: -Math.PI / 2, spread: 0.5, speed: [40, 140], g: -60 }); at.y = r.bottom; }
            else if (motion === "drift") Object.assign(o, { angle: 0, spread: 0.5, speed: [60, 160], g: 0, wob: [4, 60] });
            else if (motion === "swirl") Object.assign(o, { angle: Math.atan2(cy - at.y, cx - at.x) + 1.2, spread: 0.3, speed: [100, 200], g: 0, drag: 1.5 });
            else if (motion === "spark") Object.assign(o, { speed: [160, 400], g: 300, add: true });
            else { Object.assign(o, { speed: [80, 260], g: 250 }); at = { x: cx + (Math.random() - 0.5) * r.width * 0.4, y: cy + (Math.random() - 0.5) * r.height * 0.4 }; }
            K.spray(at, 1, o);
        }
    }
    // the drawn charge-up before a cast: energy rushing in to a point in the power's colour, then a flash ring
    function chargeUp(at, color: string, ms = 320) {
        const K = KIT();
        if (still() || !K) return Promise.resolve();
        const motes = Array.from({ length: U.motion() === "lite" ? 8 : 18 }, () => ({ a: Math.random() * 6.283, d: 90 + Math.random() * 70, s: 2 + Math.random() * 2.5, w: Math.random() }));
        K.add({ life: ms / 1000, draw(ctx: CanvasRenderingContext2D, k: number) {
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + k * 2, rr = 120 * (1 - k); ctx.strokeStyle = color; ctx.globalAlpha = k; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(at.x + Math.cos(a) * rr, at.y + Math.sin(a) * rr); ctx.lineTo(at.x + Math.cos(a) * (rr + 26), at.y + Math.sin(a) * (rr + 26)); ctx.stroke(); }
            for (const m of motes) { const e = Math.min(1, k * (1.1 + m.w * 0.5)), rr = m.d * (1 - e), a = m.a + e * 2.2; ctx.globalAlpha = 1; K.haloAt(ctx, at.x + Math.cos(a) * rr, at.y + Math.sin(a) * rr, m.s * 3, color, 0.8 * (1 - e * 0.5)); }
            ctx.globalAlpha = 1;
            K.haloAt(ctx, at.x, at.y, 20 + 46 * k, color, k * 0.8);
            K.haloAt(ctx, at.x, at.y, 8 + 22 * k, "#ffffff", k);
        } });
        return new Promise<void>(resolve => setTimeout(() => {
            K.ring(at, { color, r: 110, width: 7, life: 0.45 });
            K.glow && K.glow(at, { color, r: 70, life: 0.35 });
            resolve();
        }, ms));
    }
    // a glowing ring that sits on an element while an effect lasts (removed by the caller)
    function halo(target, cls, ms: number) {
        if (!target) return null;
        const el = U.el("div", { class: "pw-halo " + cls, "aria-hidden": "true" });
        target.appendChild(el);
        if (ms) setTimeout(() => el.remove(), ms);
        return el;
    }

    // Using an ability: the banner, the sound, and a drawn charge-up at your board; the ability's own scene
    // (spells-abilities.js) then plays the rest: what's thrown, poured or cast, and where it lands
    //   fromEl: your board, bossEl: the boss's portrait, bossBoard: the boss's board
    async function cast(a, { fromEl, bossEl, bossBoard }) {
        const fx = a.fx, color = fx.color;
        Sound.bossLevel(levelOf(a.id, ABILITY_LEVEL), 4500, "ability");       // its sound, recording and scene, no louder than the music
        Sound.custom(a.sound);
        smp(SMP[a.kind]);
        await chargeUp(U.center(fromEl), color);
    }
    // A boss move landing on you: the boss charges it up (drawn), its sound plays, then the move's own scene
    // (spells-moves.js) carries it from the boss to you
    async function strike(world, move, { fromEl, toEl }) {
        const B = typeof Bosses !== "undefined" ? Bosses.info(world) : null;
        await chargeUp(U.center(fromEl), B ? B.color : "#ff5c6c", 280);
        Sound.bossLevel(levelOf(move.kind, MOVE_LEVEL), 4500);     // its sound, recording and scene, no louder than the music
        Sound.custom(move.sound);
        smp(BSMP[move.kind]);
    }
    const chargeSound = (world) => Sound.custom(charge, WORLD_PITCH[world] || 0);

    return { ABILITIES, MOVES, threat, cast, strike, aura, halo, fly, chargeSound, ALL_SAMPLES };
}
