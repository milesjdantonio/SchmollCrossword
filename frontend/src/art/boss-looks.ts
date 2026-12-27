// The bosses as player icons and banners: each one acts out an attack of its own on a four-second loop.
//   BossLooks.icon(world, rarity)    the boss in a square, attacking whoever is looking
//   BossLooks.banner(world, rarity)  the boss on the right of its lair, attacking three letter squares
//   BossLooks.burst(el)              the big version, once (a press on its picture)
// The boss picture is Bosses.inner; what's new is the attack: the body's move, its limbs, what it throws and what
// happens to the squares it hits (boss-looks.css, one block of keyframes per boss).
// Every loop starts at rest, so a paused look is a still portrait.
export const BossLooks = (() => {
    const INK = "#2b2233";
    const st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const times = (n: number, f) => Array.from({ length: n }, (_, i) => f(i, n)).join("");
    // a piece of an effect: placed by x/y, moved by its class (--i staggers copies, --dx/--dy aim them)
    const bit = (cls: string, x: number | string, y: number | string, art: string, i = 0, vars = "") => `<g transform="translate(${x} ${y})"><g class="${cls}" style="--i:${i};${vars}">${art}</g></g>`;
    // pieces flung out from a point, evenly round it
    const spray = (cls: string, x: number, y: number, n: number, reach: number, art, from = 0, arc = 360) => times(n, (i: number) => {
        const a = (from + (arc / n) * i) * Math.PI / 180, r = reach * (i % 2 ? 0.75 : 1);
        return bit(cls, x, y, art(i), i, `--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r).toFixed(0)}px`);
    });
    const tile = (letter: string, x: number, y: number, s = 40) => `<g transform="translate(${x} ${y})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="7" fill="#fffdf6" ${st(3.5)}/>` +
        `<text y="${s * 0.26}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${s * 0.72}" fill="${INK}">${letter}</text></g>`;
    const blob = (fill: string, r: number) => `<path d="M${-r} 0 C${-r} ${-r * 0.7} ${-r * 0.3} ${-r * 1.15} ${r * 0.2} ${-r * 0.85} C${r * 0.9} ${-r} ${r * 1.15} ${-r * 0.2} ${r * 0.9} ${r * 0.25} C${r * 1.1} ${r * 0.85} ${r * 0.35} ${r * 1.1} ${-r * 0.1} ${r * 0.85} C${-r * 0.75} ${r * 1.05} ${-r * 1.05} ${r * 0.55} ${-r} 0Z" fill="${fill}"/>`;

    // a ragged splash: long and short points round a middle, with drops thrown clear of it
    const splash = (fill: string, r: number) => {
        const n = 11, pt = (i: number, k: number) => { const a = i / n * Math.PI * 2; return `${(Math.cos(a) * r * k).toFixed(1)} ${(Math.sin(a) * r * k).toFixed(1)}`; };
        let d = "M" + pt(0, .62);
        for (let i = 0; i < n; i++) d += `Q${pt(i + .5, i % 3 === 0 ? 1.75 : i % 3 === 1 ? 1.25 : .95)} ${pt(i + 1, .6 + (i % 2) * .1)}`;
        return `<path d="${d}Z" fill="${fill}"/>` + [[.4, 1.55, .13], [2.3, 1.45, .1], [4.1, 1.65, .15], [5.4, 1.4, .08]].map(([a, k, s]) => `<circle cx="${(Math.cos(a) * r * k).toFixed(1)}" cy="${(Math.sin(a) * r * k).toFixed(1)}" r="${(r * s).toFixed(1)}" fill="${fill}"/>`).join("");
    };

    // ---- the scenes ----
    // word: the three squares it attacks on its banner. hit: what happens to them. throw: how the attack crosses the
    // banner (shot, arc, beam, drop, ground, charge). y: the height it leaves the boss, in banner percent.
    // back / front: the icon's effects, drawn in the boss picture's own coordinates (26 18 to 214 206).
    const S: Record<string, any> = {};

    // The Big Eraser charges a letter and rubs it out of the world
    S.paper = {
        attack: "Rub Out", word: "PEN", hit: "erase", throw: "charge", y: 60,
        back: () => times(5, (i: number) => bit("fx-speed", 196, 60 + i * 30, `<path d="M0 0h34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`, i)),
        front: () => bit("fx-tile", 62, 170, tile("A", 0, 0, 46)) +
            bit("fx-rub", 62, 170, `<path d="M-30 6 L30 -10 M-26 16 L28 2" stroke="#ffc9d5" stroke-width="9" stroke-linecap="round"/>`) +
            spray("fx-fly", 62, 170, 11, 74, (i: number) => `<path d="M-6 0 q6 -7 12 0 q-6 7 -12 0" fill="${["#ff9fb4", "#ffc9d5", "#fffdf6"][i % 3]}" ${st(2)}/>`, 150, 250),
        ammo: `<svg viewBox="-60 -14 90 28"><rect x="-34" y="-8" width="56" height="16" fill="#ffd23f" ${st()}/><path d="M-34 -8 L-56 0 -34 8Z" fill="#f2d2a2" ${st()}/><path d="M-49 -3 L-56 0 -49 3Z" fill="${INK}"/><rect x="22" y="-8" width="8" height="16" rx="3" fill="#ff8fa8" ${st()}/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 9, 22, () => `<path d="M-5 0 q5 -6 10 0 q-5 6 -10 0" fill="#ffc9d5" ${st(1.5)}/>`)}</svg>`
    };

    // The Kraken slams a tentacle down and fires a cannon of ink that floods the glass
    S.ocean = {
        attack: "Ink Cannon", word: "SEA", hit: "ink", throw: "arc", y: 62,
        back: () => times(9, (i: number) => bit("fx-bubble", 38 + (i * 47) % 170, 205, `<circle r="${3 + (i % 3) * 2}" fill="none" stroke="#d6f6ff" stroke-width="2.4"/>`, i)),
        front: () => bit("fx-glob", 120, 140, blob("#170a2e", 14) + `<circle cx="-4" cy="-5" r="3.5" fill="#8a6fd1"/>`) +
            bit("fx-splat", 120, 112, blob("#170a2e", 74) + times(9, (i: number) => { const a = i / 9 * Math.PI * 2 + 0.3, r = 82 + (i % 3) * 12; return `<circle cx="${(Math.cos(a) * r).toFixed(0)}" cy="${(Math.sin(a) * r).toFixed(0)}" r="${6 + (i % 4) * 2.5}" fill="#170a2e"/>`; }) +
                `<path d="M-38 -40 q18 -18 40 -12" stroke="#8a6fd1" stroke-width="7" fill="none" stroke-linecap="round"/>`) +
            times(4, (i: number) => bit("fx-drip", 74 + i * 31, 150 + (i % 2) * 12, `<path d="M-5 0 Q-4 24 0 30 Q4 24 5 0Z" fill="#170a2e"/>`, i)) +
            // the splat clears from the middle so its eyes glare through
            bit("fx-glare", 120, 118, times(2, (i) => `<g transform="translate(${i ? 26 : -26} 0)"><circle r="13" fill="#ffd23f" opacity=".35"/><ellipse rx="9" ry="6" fill="#ffe97a"/><ellipse rx="2.4" ry="5.5" fill="${INK}"/></g>`)),
        ammo: `<svg viewBox="-24 -20 56 40">${blob("#170a2e", 16)}<circle cx="-5" cy="-6" r="4" fill="#8a6fd1"/><circle cx="21" cy="4" r="5" fill="#170a2e"/><circle cx="29" cy="-3" r="2.5" fill="#170a2e"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${blob("#170a2e", 19)}<circle cx="23" cy="-16" r="4" fill="#170a2e"/><circle cx="-22" cy="18" r="5" fill="#170a2e"/><circle cx="24" cy="15" r="3" fill="#170a2e"/></svg>`
    };

    // The Giant Squirrel hauls up an enormous acorn and pitches it straight into the glass, which cracks
    const acorn = (s = 1) => `<g transform="scale(${s})"><path d="M-17 -4 C-18 18 -6 28 0 30 C6 28 18 18 17 -4Z" fill="#c8843f" ${st()}/><path d="M-21 -2 C-20 -22 20 -22 21 -2 C8 3 -8 3 -21 -2Z" fill="#6e4429" ${st()}/><path d="M0 -18 q1 -8 7 -9" fill="none" ${st()}/><path d="M-12 -9 l6 6 M-2 -13 l6 6 M9 -12 l5 5 M-8 6 q0 10 5 15" stroke="#a87249" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
    S.hollow = {
        attack: "Acorn Pitch", word: "NUT", hit: "crush", throw: "arc", y: 52,
        back: () => times(6, (i: number) => bit("fx-hoard", 40 + (i * 53) % 165, 12, acorn(0.36 + (i % 3) * 0.08), i)),
        front: () => bit("fx-acorn", 120, 150, acorn(1.25)) +
            bit("fx-crack", 112, 126, `<path d="M0 0 L-46 -34 -58 -62 M0 0 L38 -48 62 -56 M0 0 L58 14 86 6 M0 0 L24 52 20 78 M0 0 L-52 30 -82 34 M-26 -19 L-34 4 -52 30 M20 -25 L40 4 M12 26 L-16 40" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/><circle r="9" fill="none" stroke="#fff" stroke-width="3"/>`) +
            spray("fx-fly", 112, 126, 10, 80, (i: number) => i % 3 ? `<path d="M-6 3 L0 -7 6 4Z" fill="#a87249" ${st(2)}/>` : acorn(0.3)),
        ammo: `<svg viewBox="-26 -32 52 66">${acorn(1)}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 8, 22, (i: number) => `<path d="M-6 3 L0 -7 6 4Z" fill="${i % 2 ? "#a87249" : "#c8843f"}" ${st(1.5)}/>`)}</svg>`
    };

    // Queen Thistle draws herself in, then looses every spike in her crown while thorn vines tear up from below
    const dart = (c = "#8e44c9") => `<path d="M-13 -3.5 L7 -3.5 7 -7 18 0 7 7 7 3.5 -13 3.5Z" fill="${c}" ${st(2.4)}/>`;
    const vine = `<path d="M0 0 C-12 -22 12 -40 0 -62 C-8 -76 4 -86 2 -92" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M0 0 C-12 -22 12 -40 0 -62 C-8 -76 4 -86 2 -92" fill="none" stroke="#4a9a38" stroke-width="6" stroke-linecap="round"/><path d="M-5 -16 l-11 -5 9 -4Z M6 -38 l12 -4 -8 -6Z M-4 -62 l-12 -3 9 -6Z" fill="#7cc862" ${st(2)}/>`;
    S.garden = {
        attack: "Crown Volley", word: "BUD", hit: "tangle", throw: "ground", y: 78,
        back: () => spray("g-launch", 120, 100, 18, 150, (i: number) => `<g transform="rotate(${i * 20})">${dart(i % 2 ? "#e3b8ff" : "#8e44c9")}</g>`),
        front: () => [[44, 214, 1.1], [78, 220, .72], [168, 220, .8], [198, 214, 1.15]].map(([x, y, s], i) => bit("g-grow", x, y, `<g transform="scale(${i % 2 ? -s : s} ${s})">${vine}</g>`, i)).join("") +
            spray("g-out", 120, 104, 12, 88, (i: number) => `<ellipse rx="9" ry="5" fill="${["#ff8fc8", "#ffd1ea", "#e3b8ff"][i % 3]}" ${st(2)}/>`),
        ammo: `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M100 30 C86 6 74 40 60 26 C46 10 36 40 22 28 C14 22 8 30 0 26" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M100 30 C86 6 74 40 60 26 C46 10 36 40 22 28 C14 22 8 30 0 26" fill="none" stroke="#4a9a38" stroke-width="6" stroke-linecap="round"/><path d="M82 17 l-4 -11 9 6Z M52 21 l-2 -12 10 7Z M26 29 l-5 -12 10 5Z" fill="#7cc862" ${st(2)}/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 10, 22, (i: number) => `<ellipse rx="7" ry="4" fill="${i % 2 ? "#ff8fc8" : "#e3b8ff"}" ${st(1.4)}/>`)}</svg>`
    };

    // Old Grumbleowl throws its wings wide and hoots so hard the air rings
    const feather = (c = "#a87249") => `<path d="M0 -11 C8 -5 7 6 0 12 C-7 6 -8 -5 0 -11Z" fill="${c}" ${st(2)}/><path d="M0 -8 V10" stroke="${INK}" stroke-width="1.4"/>`;
    const wave = (r: number, c = "#fff3c4") => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="${r * 1.7} ${r * .39}"/>`;
    S.squirrel = {
        attack: "Great Hoot", word: "NAP", hit: "fly", throw: "shot", y: 48,
        back: () => spray("g-launch", 120, 120, 10, 120, (i: number) => feather(i % 2 ? "#6e4429" : "#a87249")),
        front: () => times(4, (i) => bit("g-ring", 120, 122, wave(30), i)) + spray("g-out", 120, 130, 12, 96, (i: number) => feather(["#a87249", "#6e4429", "#efd6ab"][i % 3])) +
            bit("g-shout", 120, 52, `<text text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="44" fill="#fff3c4" stroke="${INK}" stroke-width="7" paint-order="stroke">HOO!</text>`),
        ammo: `<svg viewBox="0 -24 54 48"><g fill="none" stroke="#fff3c4" stroke-linecap="round"><path d="M44 -20 Q26 0 44 20" stroke-width="6"/><path d="M30 -15 Q16 0 30 15" stroke-width="5"/><path d="M17 -10 Q8 0 17 10" stroke-width="4"/></g></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 7, 21, (i: number) => `<g transform="rotate(${i * 51}) scale(.8)">${feather()}</g>`)}</svg>`
    };

    // King Sourgum puckers up and spits a volley of sour gumballs that leave the glass dripping green
    const gum = (c: string, r = 11) => `<circle r="${r}" fill="${c}" ${st(2.6)}/><circle cx="${-r * .35}" cy="${-r * .35}" r="${r * .26}" fill="#fff"/>`;
    S.candy = {
        attack: "Sour Volley", word: "YUM", hit: "sour", throw: "arc", y: 66,
        back: () => times(4, (i) => bit("g-ring", 120, 140, wave(30, "#d8ff8a"), i)),
        front: () => bit("g-cover", 120, 112, `<rect x="-100" y="-100" width="200" height="200" fill="#9be32a" opacity=".34"/>`) +
            spray("g-spit", 120, 146, 9, 76, (i: number) => gum(["#9be32a", "#ff5c8a", "#ffd23f"][i % 3], 12)) +
            [[66, 66, 26], [172, 82, 20], [146, 178, 30], [72, 160, 17]].map(([x, y, r], i) => bit("g-splat", x, y, `<g transform="rotate(${i * 77})">${splash("#8fd62a", r)}</g>` + `<circle cx="${-r * .3}" cy="${-r * .35}" r="${r * .2}" fill="#e4ffb0"/><path d="M-4 ${r * .6} q0 ${r} 4 ${r * 1.1} q4 -3 4 -${r * 1.1}Z" fill="#8fd62a"/>`, i)).join(""),
        ammo: `<svg viewBox="-18 -18 36 36">${gum("#9be32a", 15)}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${splash("#8fd62a", 17)}<circle cx="22" cy="-17" r="5" fill="#8fd62a"/><circle cx="-23" cy="15" r="4" fill="#ff5c8a"/><circle cx="-6" cy="-7" r="4" fill="#e4ffb0"/></svg>`
    };

    // The Yeti beats its chest and roars a blizzard that frosts the glass over
    const flake = (s = 9, c = "#fff") => `<path d="M0 ${-s}V${s}M${-s * .87} ${-s / 2}L${s * .87} ${s / 2}M${-s * .87} ${s / 2}L${s * .87} ${-s / 2}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
    S.snow = {
        attack: "Blizzard Roar", word: "ICE", hit: "freeze", throw: "shot", y: 54,
        back: () => times(10, (i: number) => bit("g-gust", 30 + (i * 61) % 180, 24 + (i * 37) % 170, flake(4 + (i % 3) * 2), i)),
        front: () => times(4, (i) => bit("g-ring", 120, 128, `<ellipse rx="22" ry="17" fill="#eaf6ff" opacity=".75"/><ellipse rx="22" ry="17" fill="none" stroke="#fff" stroke-width="3"/>`, i)) +
            spray("g-out", 120, 128, 12, 96, (i: number) => flake(i % 2 ? 11 : 8, i % 3 ? "#fff" : "#bfe6ff")) +
            bit("g-cover", 120, 112, `<path fill="#e4f5ff" fill-rule="evenodd" opacity=".92" d="M-100 -100H100V100H-100Z M-58 -52 L-34 -70 L-20 -56 L8 -74 L26 -58 L56 -66 L58 -36 L76 -20 L62 4 L74 34 L52 46 L58 70 L26 58 L6 74 L-16 60 L-46 70 L-52 46 L-76 30 L-62 6 L-74 -22 L-56 -30Z"/>` +
                [-70, -42, -14, 14, 42, 70].map((x, i) => `<path d="M${x - 9} -96 L${x} ${-52 + (i % 3) * 9} L${x + 9} -96Z" fill="#bfe6ff" stroke="#5a9ac8" stroke-width="2.4" stroke-linejoin="round"/>`).join("")),
        ammo: `<svg viewBox="-24 -22 60 44"><ellipse rx="19" ry="15" fill="#eaf6ff"/><circle cx="18" cy="-7" r="9" fill="#cfeaff"/><circle cx="22" cy="9" r="7" fill="#cfeaff"/>${flake(11, "#5a9ac8")}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 8, 21, () => flake(6, "#fff"))}${flake(12, "#bfe6ff")}</svg>`
    };

    // Thunderhead goes black, raises its bolt and brings the whole sky down
    const bolt = (s = 1) => `<g transform="scale(${s})"><path d="M10 -62 L-24 6 L-3 6 L-16 62 L28 -12 L6 -12 L28 -62Z" fill="#ffe14a" ${st(4)}/><path d="M13 -54 L-12 0 L4 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
    S.rain = {
        attack: "Sky Strike", word: "DRY", hit: "zap", throw: "drop", y: 50,
        back: () => bit("g-dark", 120, 112, `<rect x="-100" y="-100" width="200" height="200" fill="#0a0c22" opacity=".55"/>`) + times(12, (i: number) => bit("g-fall", 32 + (i * 47) % 178, 10, `<path d="M3 0 L-3 20" stroke="#8ac8ff" stroke-width="3.5" stroke-linecap="round"/>`, i)),
        front: () => bit("g-bolt", 70, 124, bolt(1.35)) + bit("g-bolt", 176, 150, `<g transform="scale(-1 1)">${bolt(.9)}</g>`, 1) +
            spray("g-out", 72, 186, 11, 70, (i: number) => i % 2 ? `<path d="M-8 0 L0 -3 8 0 0 3Z" fill="#fff6a0"/>` : `<circle r="3.5" fill="#8ac8ff"/>`),
        ammo: `<svg viewBox="-32 -66 64 132" preserveAspectRatio="xMidYMax meet">${bolt(1)}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 9, 22, (i: number) => `<path d="M-6 0 L0 -3 7 0 0 3Z" fill="${i % 2 ? "#fff6a0" : "#8ac8ff"}"/>`)}</svg>`
    };

    // Sir Squall fills its cheeks and blows a gale that tumbles everything away
    const swirl = (c = "#fff") => `<path d="M-30 0 H8 C24 0 26 -22 10 -22 C-2 -22 -2 -8 8 -8" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
    const leaf = (c = "#8fd05a") => `<path d="M0 -9 Q9 0 0 10 Q-9 0 0 -9Z" fill="${c}" ${st(2)}/>`;
    S.sky = {
        attack: "Gale Force", word: "HAT", hit: "fly", throw: "shot", y: 56,
        back: () => times(7, (i: number) => bit("g-wind", 150 + (i % 3) * 24, 40 + i * 24, swirl(i % 2 ? "#fff" : "#d6f0ff"), i)),
        front: () => times(4, (i) => bit("g-ring", 120, 138, `<circle r="19" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="30 12"/>`, i)) +
            spray("g-launch", 120, 138, 12, 120, (i: number) => leaf(["#8fd05a", "#ffd23f", "#fff"][i % 3])),
        ammo: `<svg viewBox="-36 -30 72 44">${swirl()}<path d="M-18 10 H22" stroke="#d6f0ff" stroke-width="4" stroke-linecap="round"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 8, 22, (i: number) => `<g transform="rotate(${i * 45}) scale(.75)">${leaf(i % 2 ? "#8fd05a" : "#fff")}</g>`)}</svg>`
    };

    // The Sphinx rises, its eyes fill with the noon sun, and the gaze turns all it meets to sand
    const flare = (r: number, c: string) => `<circle r="${r}" fill="${c}" opacity=".45"/><circle r="${r * .5}" fill="#fff3a0"/><path d="M0 ${-r * 2.1} L${r * .22} ${-r * .22} L${r * 2.1} 0 L${r * .22} ${r * .22} L0 ${r * 2.1} L${-r * .22} ${r * .22} L${-r * 2.1} 0 L${-r * .22} ${-r * .22}Z" fill="#fffbe0"/>`;
    S.desert = {
        attack: "Noon Gaze", word: "OLD", hit: "sand", throw: "beam", y: 34,
        back: () => bit("g-sun", 120, 80, times(14, (i: number) => `<path d="M0 -42 L6 -112 -6 -112Z" fill="#ffd84a" transform="rotate(${i * 360 / 14})"/>`)),
        front: () => spray("g-in", 120, 80, 12, 84, () => `<circle r="4" fill="#ffe27a"/>`) +
            [108, 131].map((x, i) => bit("g-beam", x, 80, `<path d="M-5 0 L${i ? 4 : -62} 140 L${i ? 62 : -4} 140 L5 0Z" fill="#ffe14a" opacity=".85"/><path d="M-2 0 L${i ? 22 : -44} 140 L${i ? 44 : -22} 140 L2 0Z" fill="#fffbe0"/>`, i)).join("") +
            [108, 131].map((x, i) => bit("g-eye", x, 80, flare(9, "#ffb01a"), i)).join("") +
            spray("g-out", 120, 188, 12, 80, (i: number) => `<circle r="${3 + (i % 3) * 2}" fill="${i % 2 ? "#e8c070" : "#c89a4a"}"/>`, 180, 180),
        ammo: `<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 0 L100 8 100 12 0 20Z" fill="#ffd23f" opacity=".85"/><path d="M0 6 L100 9.4 100 10.6 0 14Z" fill="#fffbe0"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 12, 23, (i: number) => `<circle r="${2.5 + (i % 3) * 1.6}" fill="${i % 2 ? "#e8c070" : "#c89a4a"}"/>`)}</svg>`
    };

    // The Ringmaster levels his horn and fires the whole show at once
    const ribbon = (c: string) => `<path d="M-10 0 q5 -8 10 0 t10 0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    const party = ["#ff5c6a", "#ffd23f", "#4ac8ff", "#7ad07a", "#c88aff"];
    const confetti = (i: number) => i % 3 === 0 ? ribbon(party[i % 5]) : i % 3 === 1 ? `<rect x="-5" y="-3" width="10" height="6" rx="1.5" fill="${party[i % 5]}" ${st(1.6)}/>` : `<path d="M0 -8 L2.4 -2.4 8 0 2.4 2.4 0 8 -2.4 2.4 -8 0 -2.4 -2.4Z" fill="${party[i % 5]}" ${st(1.6)}/>`;
    S.carnival = {
        attack: "Grand Finale", word: "ACT", hit: "fly", throw: "arc", y: 40,
        back: () => times(2, (i) => bit("g-spot", i ? 196 : 44, 10, `<path d="M-5 0 L-34 200 L34 200 L5 0Z" fill="#fff6c0" opacity=".42"/>`, i)) +
            [[56, 52], [184, 44], [120, 26]].map(([x, y], k) => bit("g-firework", x, y, times(10, (i: number) => `<path d="M0 -9 V-26" stroke="${party[(i + k) % 5]}" stroke-width="4" stroke-linecap="round" transform="rotate(${i * 36})"/>`), k)).join(""),
        front: () => spray("g-spit", 206, 86, 20, 128, confetti, 90, 170) + bit("g-muzzle", 206, 86, flare(12, "#ff8a3a")),
        ammo: `<svg viewBox="-24 -20 48 40"><circle r="14" fill="#ff5c6a" ${st()}/><path d="M-14 -2 Q0 8 14 -2" fill="none" stroke="#fff" stroke-width="4"/><path d="M12 -8 L22 -14 M13 6 L23 10 M3 -14 L6 -20" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 12, 22, confetti)}</svg>`
    };

    // Glitch marches, tears the picture apart and rains pixel lasers
    const px = (c: string, w = 8, h = 8) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${c}"/>`;
    const laser = `<rect x="-4" y="-16" width="8" height="32" fill="#39ff9a"/><rect x="-1.5" y="-16" width="3" height="32" fill="#fff"/><rect x="-4" y="20" width="8" height="6" fill="#39ff9a" opacity=".6"/>`;
    S.arcade = {
        attack: "Pixel Barrage", word: "WIN", hit: "glitch", throw: "shot", y: 58,
        back: () => times(14, (i: number) => bit("g-block", 36 + (i * 59) % 170, 28 + (i * 43) % 164, px(["#2ae8ff", "#ff2bd6", "#ffe14a"][i % 3], 10 + (i % 4) * 7, 7), i)),
        front: () => [68, 96, 144, 172].map((x, i) => bit("g-laser", x, 130, laser, i)).join("") +
            spray("g-out", 120, 190, 14, 84, (i: number) => px(["#39ff9a", "#fff", "#2ae8ff"][i % 3]), 180, 180) +
            bit("g-bars", 120, 112, [[-74, 9, "#2ae8ff"], [-30, 5, "#ff2bd6"], [8, 13, "#2ae8ff"], [44, 4, "#ffe14a"], [66, 8, "#ff2bd6"]].map(([y, h, c]) => `<rect x="-100" y="${y}" width="200" height="${h}" fill="${c}" opacity=".6"/>`).join("")),
        ammo: `<svg viewBox="-24 -14 56 28"><rect x="-18" y="-9" width="26" height="6" fill="#39ff9a"/><rect x="-6" y="3" width="30" height="6" fill="#39ff9a"/><rect x="-18" y="-8" width="9" height="3" fill="#fff"/><rect x="-6" y="4" width="9" height="3" fill="#fff"/><rect x="14" y="-8" width="6" height="4" fill="#2ae8ff"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 12, 22, (i: number) => px(["#39ff9a", "#ff2bd6", "#2ae8ff"][i % 3], 7, 7))}</svg>`
    };

    // Mega Unit X locks on, drinks in power and empties its core at you
    S.robot = {
        attack: "Core Cannon", word: "BUG", hit: "burn", throw: "beam", y: 52,
        back: () => bit("g-hazard", 120, 112, `<circle r="92" fill="none" stroke="#ff4a3a" stroke-width="12" stroke-dasharray="18 14" opacity=".75"/>`),
        front: () => spray("g-in", 120, 128, 14, 94, (i: number) => `<rect x="-3" y="-3" width="6" height="6" fill="${i % 2 ? "#ffb01a" : "#fff3a0"}"/>`) +
            bit("g-lock", 120, 128, `<g fill="none" stroke="#ff2a2a" stroke-width="5" stroke-linecap="round"><circle r="38"/><path d="M0 -56 V-28 M0 28 V56 M-56 0 H-28 M28 0 H56"/></g>`) +
            bit("g-blast", 120, 128, flare(30, "#ff7a1a")) + times(3, (i) => bit("g-ring", 120, 128, `<circle r="22" fill="none" stroke="#ffb01a" stroke-width="6"/>`, i)) +
            spray("g-out", 120, 128, 12, 96, (i: number) => `<path d="M-6 -4 L7 -2 2 6Z" fill="${i % 2 ? "#ffb01a" : "#9aa3b5"}" ${st(1.8)}/>`),
        ammo: `<svg viewBox="0 0 100 20" preserveAspectRatio="none"><rect y="3" width="100" height="14" rx="6" fill="#ff7a1a" opacity=".85"/><rect y="7" width="100" height="6" rx="3" fill="#fff3a0"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60"><circle r="15" fill="#ff7a1a"/><circle r="8" fill="#fff3a0"/>${spray("", 0, 0, 8, 23, () => `<circle r="3.5" fill="#ffb01a"/>`)}</svg>`
    };

    // The Phantom Librarian calls the books into orbit, then silences the room and flings them
    const book = (c: string) => `<path d="M-14 -9 Q-7 -13 0 -8 Q7 -13 14 -9 V9 Q7 5 0 10 Q-7 5 -14 9Z" fill="${c}" ${st(2.4)}/><path d="M0 -8 V10 M-9 -5 L-4 -4 M4 -4 L9 -5 M-9 0 L-4 1 M4 1 L9 0" stroke="#fff" stroke-width="2"/>`;
    const BOOKS = ["#c0453a", "#3a6ac0", "#3a9a55", "#a0589a", "#d8962a"];
    S.library = {
        attack: "Silence", word: "PSS", hit: "lift", throw: "shot", y: 50,
        back: () => bit("g-cover", 120, 112, `<rect x="-100" y="-100" width="200" height="200" fill="#062a26" opacity=".5"/>`) + times(4, (i) => bit("g-ring", 120, 116, `<circle r="30" fill="none" stroke="#a8ffe4" stroke-width="3.5"/>`, i)),
        front: () => times(7, (i: number) => bit("g-orbit", 120, 118, book(BOOKS[i % 5]), i, `--a:${(i * 360 / 7).toFixed(0)}deg`)) +
            bit("g-shout", 120, 190, `<text text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="40" fill="#e8fff6" stroke="${INK}" stroke-width="6" paint-order="stroke">Shhh!</text>`),
        ammo: `<svg viewBox="-18 -15 36 30">${book("#c0453a")}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 6, 22, (i: number) => `<rect x="-5" y="-6" width="10" height="12" fill="#fff8e0" ${st(1.4)} transform="rotate(${i * 40})"/>`)}</svg>`
    };

    // Magma Wyrm rears back and breathes a wall of fire
    const flame = (s = 1) => `<g transform="scale(${s})"><path d="M0 -17 C9 -6 13 0 11 8 C9 17 -9 17 -11 8 C-13 0 -6 -3 -5 -9 C-1 -6 -2 -11 0 -17Z" fill="#ff6a1a" ${st(2.2)}/><path d="M0 -3 C5 3 6 6 5 9 C3 14 -3 14 -5 9 C-6 5 -2 2 0 -3Z" fill="#ffe14a"/></g>`;
    S.volcano = {
        attack: "Inferno", word: "ASH", hit: "burn", throw: "beam", y: 42,
        back: () => times(12, (i: number) => bit("g-ember", 36 + (i * 53) % 172, 206, `<circle r="${2.5 + (i % 3)}" fill="${i % 2 ? "#ffb01a" : "#ff5a1a"}"/>`, i)),
        front: () => spray("g-breath", 120, 108, 18, 84, (i: number) => flame(.8 + (i % 3) * .28), 18, 150) +
            bit("g-wall", 120, 206, times(9, (i: number) => `<g transform="translate(${-96 + i * 24} ${-18 - (i % 3) * 14})">${flame(1.9 + (i % 2) * .7)}</g>`)) +
            bit("g-muzzle", 120, 108, flare(13, "#ff6a1a")),
        ammo: `<svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M100 12 C74 12 52 -2 30 3 C18 -3 6 4 2 10 C10 11 4 17 0 18 C8 22 14 30 28 25 C54 32 74 18 100 18Z" fill="#ff6a1a"/><path d="M100 13.5 C74 14 52 8 28 11 C18 10 12 15 10 16 C24 21 60 22 100 16.5Z" fill="#ffe14a"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 7, 17, () => flame(.8))}${flame(1.2)}</svg>`
    };

    // The Void opens its eye wide and a singularity swallows the stars
    const star4 = (c = "#fff", s = 7) => `<path d="M0 ${-s} L${s * .27} ${-s * .27} L${s} 0 L${s * .27} ${s * .27} L0 ${s} L${-s * .27} ${s * .27} L${-s} 0 L${-s * .27} ${-s * .27}Z" fill="${c}"/>`;
    S.space = {
        attack: "Singularity", word: "SUN", hit: "pull", throw: "shot", y: 52,
        back: () => bit("g-disc", 120, 114, [94, 76, 60].map((r, i) => `<ellipse rx="${r}" ry="${r * .5}" fill="none" stroke="${["#6a3ad0", "#b06aff", "#ffb8f0"][i]}" stroke-width="${9 - i * 2}" stroke-dasharray="${r} ${r * .4}"/>`).join("")),
        front: () => spray("g-in", 120, 114, 20, 108, (i: number) => star4(["#fff", "#c8a8ff", "#ffe27a"][i % 3], 6 + (i % 3) * 2)) +
            bit("g-hole", 120, 114, `<circle r="35" fill="#b06aff" opacity=".6"/><circle r="27" fill="#05010f"/><circle r="30" fill="none" stroke="#ffd8ff" stroke-width="3"/>`) +
            times(3, (i) => bit("g-ring", 120, 114, `<circle r="30" fill="none" stroke="#e0b8ff" stroke-width="5"/>`, i)) +
            spray("g-out", 120, 114, 14, 100, (i: number) => star4(i % 2 ? "#fff" : "#b06aff", 9)),
        ammo: `<svg viewBox="-22 -20 56 40"><circle r="17" fill="#b06aff" opacity=".55"/><circle r="12" fill="#05010f" stroke="#ffd8ff" stroke-width="2.5"/><path d="M14 -9 H28 M17 0 H32 M14 9 H28" stroke="#b06aff" stroke-width="3" stroke-linecap="round"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60"><circle r="20" fill="#b06aff" opacity=".5"/><circle r="13" fill="#05010f"/>${spray("", 0, 0, 8, 24, () => star4("#fff", 5))}</svg>`
    };

    // The Cursed Angel lifts both wings and calls down a pillar of judgment
    const plume = (c) => `<path d="M0 -14 C9 -6 8 8 0 15 C-8 8 -9 -6 0 -14Z" fill="${c}" ${st(2)}/><path d="M0 -10 V13" stroke="${INK}" stroke-width="1.3"/>`;
    S.rift = {
        attack: "Judgment", word: "VOW", hit: "holy", throw: "drop", y: 50,
        back: () => bit("g-halo", 120, 82, `<circle r="74" fill="none" stroke="#ffd861" stroke-width="5"/><circle r="62" fill="none" stroke="#fff3b0" stroke-width="2.5" stroke-dasharray="6 10"/>` + times(12, (i: number) => `<path d="M0 -80 L4 -104 -4 -104Z" fill="#ffd861" transform="rotate(${i * 30})"/>`)),
        front: () => bit("g-pillar", 120, 112, `<rect x="-46" y="-100" width="92" height="200" fill="#ffe9a0" opacity=".28"/><rect x="-24" y="-100" width="48" height="200" fill="#fff7d0" opacity=".34"/><rect x="-7" y="-100" width="14" height="200" fill="#fff" opacity=".7"/>`) +
            times(10, (i: number) => bit("g-drift", 38 + (i * 47) % 168, 26, plume(i % 2 ? "#fff" : "#4a2a7a"), i)) +
            times(3, (i) => bit("g-ring", 120, 188, `<ellipse rx="30" ry="9" fill="none" stroke="#ffd861" stroke-width="5"/>`, i)),
        ammo: `<svg viewBox="0 0 40 100" preserveAspectRatio="none"><rect x="4" width="32" height="100" fill="#ffe9a0" opacity=".55"/><rect x="12" width="16" height="100" fill="#fff7d0"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 8, 21, (i: number) => `<g transform="rotate(${i * 45}) scale(.65)">${plume(i % 2 ? "#fff" : "#ffd861")}</g>`)}</svg>`
    };

    // Poseidon drives the trident down: lightning runs off the points and a wave takes the glass
    const trident = `<path d="M40 0 H-16 M-16 -13 V13 M-16 -13 H-34 M-16 0 H-38 M-16 13 H-34" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 0 H-16 M-16 -13 V13 M-16 -13 H-34 M-16 0 H-38 M-16 13 H-34" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const surf = `<path d="M-110 10 C-92 -28 -70 -28 -62 -4 C-48 -36 -18 -36 -10 -6 C6 -40 34 -36 42 -8 C56 -32 88 -30 96 -2 C100 -12 106 -14 112 -12 V130 H-110Z" fill="#1f9ad0" ${st(3.5)}/><path d="M-96 -6 Q-84 -22 -70 -16 M-44 -12 Q-32 -28 -18 -20 M10 -14 Q22 -30 36 -22 M62 -12 Q74 -24 88 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="-50" cy="26" r="6" fill="#bff0ff"/><circle cx="30" cy="40" r="8" fill="#bff0ff"/><circle cx="66" cy="20" r="4" fill="#bff0ff"/>`;
    S.atlantis = {
        attack: "Tidal Wrath", word: "MAP", hit: "fly", throw: "shot", y: 52,
        back: () => times(4, (i) => bit("g-ring", 190, 42, `<circle r="17" fill="none" stroke="#bff6ff" stroke-width="4"/>`, i)),
        front: () => [[150, 74, .78, 35], [196, 108, .95, -8], [112, 40, .6, 80]].map(([x, y, s, r], i) => bit("g-bolt", x, y, `<g transform="rotate(${r}) scale(${s})">${bolt(1)}</g>`, i)).join("") +
            bit("g-surf", 120, 206, surf) + spray("g-out", 120, 150, 12, 92, (i: number) => `<circle r="${3 + (i % 3) * 2}" fill="${i % 2 ? "#bff6ff" : "#fff"}"/>`, 180, 180),
        ammo: `<svg viewBox="-44 -22 90 44">${trident}</svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 11, 22, (i: number) => `<circle r="${3 + (i % 3) * 1.8}" fill="${i % 2 ? "#bff6ff" : "#1f9ad0"}"/>`)}<circle r="11" fill="#e8fbff"/></svg>`
    };

    // The Sandworm dives under, then comes up mouth first and swallows the lot
    const grain = (i: number) => `<circle r="${3 + (i % 3) * 2.4}" fill="${["#e8c070", "#c89a4a", "#f4dca0"][i % 3]}" ${st(1.4)}/>`;
    S.dunes = {
        attack: "Devour", word: "EAT", hit: "swallow", throw: "charge", y: 56,
        back: () => times(12, (i: number) => bit("g-gust", 30 + (i * 61) % 180, 40 + (i * 37) % 150, `<path d="M0 0 h16" stroke="#f4dca0" stroke-width="3" stroke-linecap="round"/>`, i)),
        front: () => bit("g-mound", 120, 180, `<path d="M-66 18 C-48 14 -34 -26 0 -28 C34 -26 48 14 66 18Z" fill="#d8a85a" ${st(3.5)}/><path d="M-4 -26 L-12 -8 2 0 -6 16 M-4 -26 L12 -10 8 4 20 16 M-34 -4 L-22 6 M34 -4 L24 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
                [-46, -18, 22, 50].map((x, i) => `<circle cx="${x}" cy="${-34 - (i % 2) * 16}" r="${4 + (i % 3) * 2}" fill="#f4dca0" ${st(1.6)}/>`).join("")) +
            spray("g-geyser", 112, 200, 18, 96, grain, 196, 148) +
            bit("g-maw", 120, 112, `<circle r="92" fill="#8a4a22"/><circle r="74" fill="#3a1206"/><circle r="26" fill="#ffb01a"/><circle r="13" fill="#fff3a0"/>` +
                [[74, 22, 15], [52, 16, 12], [34, 12, 10]].map(([r, h, n], k) => times(n, (i: number) => `<path d="M-7 ${-r} L0 ${-r + h} L7 ${-r}Z" fill="#fff6e0" ${st(1.8)} transform="rotate(${i * 360 / n + k * 17})"/>`)).join("")),
        ammo: `<svg viewBox="-20 -16 40 32"><circle r="9" fill="#f4dca0" ${st(1.6)}/><circle cx="12" cy="6" r="5" fill="#e8c070"/><circle cx="-11" cy="-7" r="4" fill="#c89a4a"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 13, 22, grain)}</svg>`
    };

    // The Lava Beast heaves both fists up and brings the mountain down on the floor
    const rock = (i: number) => `<path d="M-8 3 L-4 -8 6 -6 9 3 0 9Z" fill="${i % 2 ? "#4a3038" : "#ff6a1a"}" ${st(2)}/>`;
    S.cave = {
        attack: "Magma Slam", word: "GEM", hit: "burn", throw: "ground", y: 80,
        back: () => times(5, (i: number) => bit("g-erupt", 40 + i * 40, 206, `<path d="M-12 0 C-8 -40 -16 -70 0 -${110 + (i % 2) * 36} C16 -70 8 -40 12 0Z" fill="#ff6a1a"/><path d="M-5 0 C-3 -34 -7 -56 0 -${80 + (i % 2) * 30} C7 -56 3 -34 5 0Z" fill="#ffe14a"/>`, i)),
        front: () => bit("g-quake", 120, 194, `<path d="M0 -6 L-30 4 -44 -4 -74 8 -96 4 M0 -6 L26 6 48 -2 70 10 96 6 M0 -6 L-12 12 -4 22 M26 6 L22 20 M-44 -4 L-56 -18 M48 -2 L62 -16" fill="none" stroke="#ffe14a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`) +
            spray("g-geyser", 120, 192, 16, 104, rock, 194, 152) + bit("g-blast", 120, 192, flare(24, "#ff6a1a")),
        ammo: `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M100 34 L84 28 L72 36 L56 24 L42 34 L26 22 L14 32 L0 28" fill="none" stroke="#ff6a1a" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M100 34 L84 28 L72 36 L56 24 L42 34 L26 22 L14 32 L0 28" fill="none" stroke="#ffe14a" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60">${spray("", 0, 0, 7, 21, () => flame(.7))}${spray("", 0, 0, 6, 13, rock, 30)}</svg>`
    };

    // Supercharged Glitch draws every volt it can reach, fires it all at once and cracks its own glass doing it
    const zap = (c, w = 5) => `<path d="M-6 -26 L9 -6 -1 -3 8 24 -12 -1 -2 -4Z" fill="${c}" stroke="${INK}" stroke-width="${w / 2}" stroke-linejoin="round"/>`;
    const shardArt = (c = "#ffd8e8") => `<path d="M-8 -10 L9 -4 3 12 -5 5Z" fill="${c}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
    S.overdrive = {
        attack: "Overload Cannon", word: "AMP", hit: "burn", throw: "beam", y: 56,
        back: () => times(8, (i: number) => { const a = i / 8 * Math.PI * 2; return bit("g-surge", (120 + Math.cos(a) * 82).toFixed(0), (116 + Math.sin(a) * 76).toFixed(0), zap(i % 2 ? "#23f0ff" : "#f6ff3a"), i); }),
        front: () => spray("g-in", 120, 128, 16, 96, (i: number) => `<rect x="-4" y="-4" width="8" height="8" fill="${["#f6ff3a", "#ff2a4d", "#23f0ff"][i % 3]}"/>`) +
            bit("g-blast", 120, 132, flare(36, "#ff2a4d")) + times(3, (i) => bit("g-ring", 120, 132, `<circle r="24" fill="none" stroke="#f6ff3a" stroke-width="7"/>`, i)) +
            bit("g-glass", 120, 112, `<path d="M0 0 L-34 -42 -30 -66 -54 -88 M0 0 L46 -28 52 -52 82 -62 M0 0 L40 38 70 42 84 66 M0 0 L-48 22 -62 52 -90 60 M-34 -42 L-62 -38 M46 -28 L74 -16 M40 38 L34 70 M-48 22 L-78 10" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>`) +
            spray("g-out", 120, 128, 12, 100, (i: number) => shardArt(i % 3 ? "#ffd8e8" : "#ff6a8a")),
        ammo: `<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 10 L12 1 24 14 38 3 52 17 66 4 80 15 100 8 V13 L80 20 66 10 52 20 38 9 24 20 12 8 0 15Z" fill="#f6ff3a"/><rect y="6" width="100" height="8" rx="4" fill="#ff2a4d" opacity=".85"/><rect y="8.5" width="100" height="3" fill="#fff"/></svg>`,
        puff: `<svg viewBox="-30 -30 60 60"><circle r="14" fill="#ff2a4d"/><circle r="7" fill="#fff6a0"/>${spray("", 0, 0, 9, 23, (i) => `<g transform="scale(.6)">${shardArt()}</g>`)}</svg>`
    };

    // ---- putting a scene together ----
    const SECRET = ["rift", "hollow", "atlantis", "dunes", "cave", "overdrive"];
    // a secret boss stays a shadow until you've found its world, even on someone else's row
    const hidden = (world: string) => SECRET.includes(world) && !(typeof Campaign !== "undefined" && Campaign.secretOpen && Campaign.secretOpen(world));

    // the boss picture, with its limbs numbered so each scene can move them
    function actor(world: string, box: string) {
        const el = U.el("span", { class: "bl-actor", html: `<svg class="boss-art" ${box} aria-hidden="true">${Bosses.inner(world)}</svg>` });
        el.querySelectorAll(".bz-sway").forEach((limb, i: number) => limb.classList.add("bl-l" + (i + 1)));
        return el;
    }
    const layer = (cls: string, art, box: string) => U.el("span", { class: cls, html: `<svg ${box} aria-hidden="true">${art}</svg>` });
    const look = (world: string, kind: string, rarity) => {
        const b = Bosses.info(world), secret = hidden(world), s = S[world];
        return U.el("span", { class: `${kind} r-${rarity} bl bl-${world}` + (secret ? " bl-secret" : s ? "" : " bl-plain"), "aria-hidden": "true",
            style: { "--a": b.arena[0], "--b": b.arena[1], "--c": b.color } });
    };

    function icon(world: string, rarity) {
        const el = look(world, "pi pi-boss", rarity), s = S[world], secret = hidden(world);
        const stage = U.el("span", { class: "bl-stage" });
        const box = Bosses.box(world, 6);                // (the whole boss, with its effects in the same square)
        if (s && !secret) stage.append(layer("bl-fx bl-back", s.back(), box), actor(world, box), layer("bl-fx bl-front", s.front(), box));
        else stage.append(actor(world, box));
        el.append(U.el("i", { class: "bl-aura" }), stage, U.el("i", { class: "bl-flash" }));
        if (!secret) el.style.setProperty("--back", `url("/img/bn/lair-${world}.webp")`);
        if (secret) el.append(U.el("b", { class: "bl-q", text: "?" }));
        return el;
    }

    const squares = (word) => [...word].map((ch, i) => U.el("i", { class: "bl-sq", style: { "--n": i }, html: `<svg viewBox="-24 -24 48 48">${tile(ch, 0, 0, 40)}</svg><em></em>` }));
    function banner(world: string, rarity) {
        const el = look(world, "bn bn-lair", rarity), s = S[world], secret = hidden(world);
        el.append(U.el("i", { class: "bn-1" }), U.el("i", { class: "bn-2" }));
        const stage = U.el("span", { class: "bl-stage" });
        const boss = actor(world, Bosses.box(world, 3));
        boss.classList.add("bn-boss");
        if (!secret) el.style.setProperty("--back", `url("/img/bn/lair-${world}.webp")`);      // (its own lair, painted)
        if (s && !secret) {
            el.style.setProperty("--y", s.y + "%");
            el.classList.add("th-" + s.throw, "hit-" + s.hit);
            stage.append(U.el("span", { class: "bl-word" }, ...squares(s.word)),
                U.el("span", { class: "bl-flight" }, U.el("span", { class: "bl-ammo", html: s.ammo })),
                U.el("span", { class: "bl-puff", html: s.puff }), boss);
        } else stage.append(boss);
        el.append(stage, U.el("i", { class: "bl-flash" }));
        if (secret) el.append(U.el("b", { class: "bl-q", text: "?" }));
        return el;
    }

    // a press: everything it has, at once
    function burst(el: HTMLElement) {
        const world = (el.className.match(/\bbl-(?!actor|stage|secret|plain)([a-z]+)\b/) || [])[1], s = S[world];
        if (!s || el.classList.contains("bl-secret") || el.classList.contains("ult")) return;
        const ring = U.el("span", { class: "bl-ult" });
        for (let i = 0; i < 12; i++) ring.append(U.el("i", { style: { "--a": i * 30 + "deg", "--i": i }, html: s.ammo }));
        el.append(ring);
        el.classList.add("ult");
        if (typeof Sound !== "undefined") Sound.play("slam");
        setTimeout(() => { ring.remove(); el.classList.remove("ult"); }, 1100);
    }
    // the boss leans after the pointer while it's over the picture
    function follow(host) {
        const el = host.querySelector(".bl");
        if (!el) return;
        let rect = null, lastX = "", lastY = "", observer: ResizeObserver = null;
        const measure = () => { const r = host.getBoundingClientRect(); rect = { left: r.left, top: r.top, width: r.width, height: r.height }; };
        host.addEventListener("pointerenter", () => {
            measure();
            if (!observer && typeof ResizeObserver === "function") { observer = new ResizeObserver(measure); observer.observe(host); }
        }, { passive: true });
        host.addEventListener("pointermove", e => {
            if (!rect || !rect.width || !rect.height) measure();
            if (!rect || !rect.width || !rect.height) return;
            const sx = ((e.clientX - rect.left) / rect.width - .5).toFixed(2);
            const sy = ((e.clientY - rect.top) / rect.height - .5).toFixed(2);
            if (sx === lastX && sy === lastY) return;
            lastX = sx; lastY = sy;
            el.style.setProperty("--lx", sx); el.style.setProperty("--ly", sy);
        }, { passive: true });
        host.addEventListener("pointerleave", () => {
            if (observer) { observer.disconnect(); observer = null; }
            rect = null; lastX = lastY = "";
            el.style.removeProperty("--lx"); el.style.removeProperty("--ly");
        });
    }

    return { SCENES: S, icon, banner, burst, follow, hidden };
})();
