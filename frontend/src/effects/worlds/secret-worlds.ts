// The four secret worlds found off the campaign's road (campaign.js SECRETS), each with its own scene in light and
// dark. Each has its own companion (secret-companions.js), win (secret-wins.js), title card (below) and screen
// transition (fx.js); its interface sounds are its parent world's.
//   The Great Hollow (off Acorn Woods): inside a giant hollow oak, glowing fungi, hanging roots, a hoard of acorns
//   Atlantis (off the Coral Reef): a drowned city that still keeps its lights on, kelp, caustics, a sea king's statue
//   The Sunken Dunes (off the Desert): dunes swallowing ruins, sand streaming off the crests, something long beneath
//   The Lava Cave (off Volcano Island): a cavern of stalactites over a river of lava, lava falls, embers, obsidian
export function startWorldSecretWorlds() {
    const TAU = Math.PI * 2;
    const lerp = (a: number, b, k: number) => a + (b - a) * k;
    const grad = (g: CanvasRenderingContext2D, y0: number, y1: number, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const radial = (g: CanvasRenderingContext2D, x: number, y: number, r: number, stops) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    const lite = () => U.motion() === "lite";

    // The board: a mark in each typed square and a trim along each finished word (Worlds.decoBoard), plus a little
    // burst as you type and as a word finishes. line() and wavy() are paths along a word at an offset from its top or left.
    const line = (cells, across, off: number, pad = 0.06) => { const [r0, c0] = cells[0], n = cells.length; return across ? `M${c0 + pad} ${r0 + off}H${c0 + n - pad}` : `M${c0 + off} ${r0 + pad}V${r0 + n - pad}`; };
    const wavy = (cells, across, off: number, amp: number, waves: number) => {
        const [r0, c0] = cells[0], n = cells.length, steps = n * 8, pts = [];
        for (let i = 0; i <= steps; i++) { const u = 0.08 + i / steps * (n - 0.16), w = Math.sin(i / steps * waves * TAU) * amp; pts.push(across ? [c0 + u, r0 + off + w] : [c0 + off + w, r0 + u]); }
        return "M" + pts.map(([x, y]) => x.toFixed(3) + " " + y.toFixed(3)).join("L");
    };
    function deco(id: string, { marks, word, typeColors, typeShape = "circle", doneColors, doneShape = "star", rise = false }) {
        return Worlds.decoBoard({
            id,
            mark: r => marks[Math.floor(r(0) * marks.length)],
            word,
            type(cell) {
                const p = U.center(cell);
                FX.burst({ x: p.x, y: p.y + p.h * 0.25, n: 7, colors: typeColors, shape: typeShape, angle: -Math.PI / 2, spread: 1.4, speed: [40, 120], gravity: rise ? -80 : 300, drag: 1.5, life: [0.35, 0.6], size: [1.5, 3] });
            },
            wordDone(entry, cells) {
                cells.forEach(([r, c], i: number) => setTimeout(() => {
                    const cell = Game.cellEl(r, c);
                    if (!cell) return;
                    const p = U.center(cell);
                    FX.burst({ x: p.x, y: p.y, n: 5, colors: doneColors, shape: doneShape, speed: [40, 120], gravity: rise ? -60 : 100, life: [0.5, 0.8], size: [3, 5], spin: 4 });
                }, i * 60));
            }
        });
    }

    // The card shown as a puzzle starts: each world's own object (art is its drawing, the styles are .tc-<id> in
    // worlds.css) arrives, and leaves in a burst of its own bits
    const card = ({ id, art, burst }) => async function (c, info) {
        const el = U.el("div", { class: `tc tc-secret tc-${id}`, "aria-hidden": "true", html: `
            <div class="tcx-thing">${art}<div class="tcx-text"><small>${U.esc(info.kicker)}</small><h2>${U.esc(info.title)}</h2><p>${U.esc(info.sub)}</p></div></div>` });
        document.getElementById("overlay").appendChild(el);
        c.cleanup(() => el.remove());
        Sound.play("title");
        await c.wait(2100);
        if (c.skipped) return;
        const p = U.center(el.querySelector(".tcx-thing"));
        el.classList.add("out");
        FX.burst({ x: p.x, y: p.y, n: 28, speed: [140, 400], life: [0.6, 1.1], size: [4, 9], spin: 5, ...burst });
        Sound.play("pop");
        await c.wait(520);
    };
    const svg = (box: string, body: string) => `<svg viewBox="${box}" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
    const times = (n: number, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
    // a knot-hole in the old oak: rings of bark around a dark heart, toadstools glowing on the rim
    const HOLLOW_ART = svg("0 0 400 300", `
        <ellipse cx="200" cy="150" rx="196" ry="146" fill="#4a2c16"/>
        ${times(5, (i: number) => `<ellipse cx="${200 + (i % 2 ? 4 : -4)}" cy="${150 + i}" rx="${184 - i * 11}" ry="${135 - i * 9}" fill="none" stroke="${i % 2 ? "#8a5a2e" : "#6b4120"}" stroke-width="7" stroke-dasharray="${90 + i * 23} ${14 + i * 3}"/>`)}
        <ellipse cx="200" cy="152" rx="132" ry="96" fill="#1c0f08"/>
        ${[[44, 214, 1.2], [72, 244, .8], [338, 222, 1], [362, 196, .7], [60, 78, .7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="26" fill="#7dffd4" opacity=".22"/><path d="M-5 18V0H5V18Z" fill="#f4e6c8"/><path d="M-20 4Q0 -30 20 4Z" fill="#7dffd4"/><circle cx="-6" cy="-7" r="3" fill="#fff"/></g>`).join("")}`);
    // a marble tablet with a golden key-pattern border, crowned by a trident
    const ATLANTIS_ART = svg("0 0 400 300", `
        <path d="M30 56Q200 8 370 56V284H30Z" fill="#cfe8e4"/><path d="M46 68Q200 24 354 68V270H46Z" fill="#0c3a56"/>
        <path d="M30 56Q200 8 370 56V284H30Z" fill="none" stroke="#e8c66a" stroke-width="6"/>
        ${times(11, (i: number) => `<path d="M${50 + i * 28} 280h20v-9h-12v5h6" fill="none" stroke="#b8912f" stroke-width="3"/>`)}
        <path d="M200 52V6M178 12Q178 34 200 34Q222 34 222 12" fill="none" stroke="#ffd98a" stroke-width="7" stroke-linecap="round"/>
        <path d="M194 10L200 -2L206 10ZM172 16L178 4L184 16ZM216 16L222 4L228 16Z" fill="#ffd98a"/>`);
    // a carved stone half sunk in a dune, sand still pouring off its shoulders
    const DUNES_ART = svg("0 0 400 300", `
        <path d="M58 270V70Q70 26 200 20Q330 26 342 70V270Z" fill="#b98a55"/><path d="M76 260V80Q88 44 200 38Q312 44 324 80V260Z" fill="#6f4a2a"/>
        <circle cx="200" cy="48" r="9" fill="none" stroke="#f6d48f" stroke-width="4"/>
        <path class="tcx-pour" d="M70 72Q62 150 66 262M330 72Q340 150 334 262" fill="none" stroke="#f2d39a" stroke-width="7" stroke-dasharray="3 9" stroke-linecap="round"/>
        <path d="M0 262Q70 214 150 258T300 250T400 240V300H0Z" fill="#e0b872"/><path d="M0 284Q110 252 220 282T400 270V300H0Z" fill="#c9974f"/>`);
    // a slab of black glass split by seams of lava
    const CAVE_ART = svg("0 0 400 300", `
        <path d="M44 34L190 12L356 40L378 168L344 276L186 290L40 262L20 140Z" fill="#171018" stroke="#3a2a3e" stroke-width="6"/>
        <path d="M60 52L190 32L338 56L356 166L326 258L186 270L58 244L40 142Z" fill="#241826"/>
        <path class="tcx-seam" d="M20 140L58 152L78 132L108 138M378 168L338 160L322 188L292 184M190 12L182 44L204 60M186 290L196 252L174 236M356 40L326 66M40 262L72 236" fill="none" stroke="#ff7a1f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
    function register(o) {
        const P = Worlds.byId[o.parent] || {}, mate = SecretCompanions[o.id];
        Worlds.register({
            modes: ["dark", "light"], secret: true, board: {},
            sounds: { ...P.sounds, mascot: mate.voice }, mascot: mate.mascot, lines: mate.lines,
            ...o
        });
    }

    // ------------------------------------------------------------------------------------------------------------
    // The Great Hollow
    // ------------------------------------------------------------------------------------------------------------
    // The board: an acorn, a toadstool or an oak leaf in each typed square; a root runs along every finished word
    const hollowBoard = deco("hw", {
        marks: [
            `<ellipse cy=".012" rx=".026" ry=".032" class="hw-nut"/><path d="M-.034 -.006Q0 -.05 .034 -.006Z" class="hw-cap"/><path d="M0 -.03V-.045" class="hw-line"/>`,
            `<path d="M-.006 .04V.005H.006V.04Z" class="hw-stem"/><path d="M-.04 .008Q0 -.05 .04 .008Z" class="hw-shroom"/><circle cx="-.012" cy="-.01" r=".006" class="hw-spot"/><circle cx=".014" cy="-.004" r=".005" class="hw-spot"/>`,
            `<path d="M0 -.045Q.035 -.02 .02 .02Q0 .045 0 .045Q0 .045 -.02 .02Q-.035 -.02 0 -.045Z" class="hw-leaf"/><path d="M0 -.035V.05" class="hw-line"/>`
        ],
        word(entry, cells, rnd, g: CanvasRenderingContext2D, across) {
            U.svg("path", { d: wavy(cells, across, 0.92, 0.012, cells.length * 0.7), class: "hw-root", pathLength: "1" }, g);
            const [r0, c0] = cells[0];
            for (let i = 0; i < cells.length; i++) {
                if (rnd(i) < 0.45) continue;
                const u = i + 0.5, x = across ? c0 + u : c0 + 0.92, y = across ? r0 + 0.92 : r0 + u;
                U.svg("path", { d: across ? `M${x} ${y}q.03 .03 .06 .02` : `M${x} ${y}q.03 .03 .02 .06`, class: "hw-root thin", pathLength: "1" }, g);
                U.svg("ellipse", { cx: (across ? x + 0.06 : x + 0.02).toFixed(3), cy: (across ? y + 0.02 : y + 0.06).toFixed(3), rx: ".018", ry: ".01", class: "hw-sprout" }, g);
            }
        },
        typeColors: ["#8a5a2b", "#c8681c", "#e3a35a"],
        doneColors: ["#ffd36b", "#7dffd4", "#e3a35a"]
    });
    register({
        id: "hollow", name: "The Great Hollow", icon: "🌰", tagline: "Inside the Oldest Oak.", parent: "squirrel",
        scene: SecretScenes.hollow, board: hollowBoard, celebrate: SecretWins.hollow, transition: "knothole",
        titleCard: card({ id: "hollow", art: HOLLOW_ART, burst: { colors: ["#7dffd4", "#ffd36b", "#c8681c"], shape: "petal", gravity: 260 } })
    });

    // ------------------------------------------------------------------------------------------------------------
    // Atlantis
    // ------------------------------------------------------------------------------------------------------------
    // The board: a pearl, a coral sprig or a little trident in each typed square; a golden wave band along finished words
    const atlantisBoard = deco("at", {
        marks: [
            `<circle r=".026" class="at-pearl"/><circle cx="-.009" cy="-.009" r=".007" class="at-shine"/>`,
            `<path d="M0 .045V0M0 .01L-.025 -.02M-.025 -.02V-.04M0 0L.022 -.028M.022 -.028V-.045M-.012 -.01L-.03 .002" class="at-coral"/>`,
            `<path d="M0 .045V-.03M-.024 -.012V-.04M.024 -.012V-.04M-.024 -.012H.024M0 -.03L0 -.048" class="at-tri"/>`
        ],
        word(entry, cells, rnd, g: CanvasRenderingContext2D, across) {
            U.svg("path", { d: wavy(cells, across, 0.915, 0.014, cells.length * 1.5), class: "at-band", pathLength: "1" }, g);
            U.svg("path", { d: line(cells, across, 0.955), class: "at-band thin", pathLength: "1" }, g);
            const [r0, c0] = cells[0];
            for (let i = 0; i < cells.length; i++) {
                const u = i + 0.5;
                U.svg("circle", { cx: (across ? c0 + u : c0 + 0.955).toFixed(3), cy: (across ? r0 + 0.955 : r0 + u).toFixed(3), r: ".014", class: "at-bead" }, g);
            }
        },
        typeColors: ["#bfe8ff", "#ffffff", "#7fd4ff"], rise: true,
        doneColors: ["#ffd98a", "#ffffff", "#5fd0e8"]
    });
    register({
        id: "atlantis", name: "Atlantis", icon: "🔱", tagline: "The City Below the Reef.", parent: "ocean",
        scene: SecretScenes.atlantis, board: atlantisBoard, celebrate: SecretWins.atlantis, aside: true, transition: "whirlpool",
        titleCard: card({ id: "atlantis", art: ATLANTIS_ART, burst: { colors: ["#bfe8ff", "#ffffff", "#7fd4ff"], shape: "circle", gravity: -240, drag: 1.4 } })
    });

    // ------------------------------------------------------------------------------------------------------------
    // The Sunken Dunes
    // ------------------------------------------------------------------------------------------------------------
    // The board: a worm's track, a buried ring or a scatter of grains in each typed square; sand ripples along finished words
    const dunesBoard = deco("dn", {
        marks: [
            `<path d="M-.045 .02Q-.03 -.02 -.012 .01T.022 0T.048 -.03" class="dn-track"/>`,
            `<circle r=".022" class="dn-ring"/><circle r=".008" class="dn-grain"/>`,
            `<circle cx="-.02" cy=".01" r=".007" class="dn-grain"/><circle cx=".012" cy="-.015" r=".006" class="dn-grain"/><circle cx=".022" cy=".018" r=".008" class="dn-grain"/><circle cx="-.004" cy="-.03" r=".005" class="dn-grain"/>`
        ],
        word(entry, cells, rnd, g: CanvasRenderingContext2D, across) {
            U.svg("path", { d: wavy(cells, across, 0.895, 0.01, cells.length * 2), class: "dn-ripple", pathLength: "1" }, g);
            U.svg("path", { d: wavy(cells, across, 0.94, 0.01, cells.length * 2), class: "dn-ripple thin", pathLength: "1" }, g);
        },
        typeColors: ["#e0b872", "#c9974f", "#f2d39a"],
        doneColors: ["#f6d48f", "#ffffff", "#e0a95f"]
    });
    register({
        id: "dunes", name: "The Sunken Dunes", icon: "🪱", tagline: "Something Swims Beneath the Sand.", parent: "desert",
        scene: SecretScenes.dunes, board: dunesBoard, celebrate: SecretWins.dunes, aside: true, transition: "sinksand",
        titleCard: card({ id: "dunes", art: DUNES_ART, burst: { colors: ["#e0b872", "#c9974f", "#f2d39a"], shape: "circle", gravity: 620, size: [2, 6], n: 60 } })
    });

    // ------------------------------------------------------------------------------------------------------------
    // The Lava Cave
    // ------------------------------------------------------------------------------------------------------------
    // The board: a crystal, an ember or a drop of magma in each typed square; a glowing lava vein along finished words
    const caveBoard = deco("lc", {
        marks: [
            `<path d="M0 -.045L.018 -.012L.012 .035H-.012L-.018 -.012Z" class="lc-crystal"/><path d="M0 -.045V.035" class="lc-facet"/>`,
            `<circle r=".02" class="lc-ember"/><circle r=".008" class="lc-core"/>`,
            `<path d="M0 -.04Q.026 -.002 .02 .018A.02 .02 0 0 1 -.02 .018Q-.026 -.002 0 -.04Z" class="lc-drop"/>`
        ],
        word(entry, cells, rnd, g: CanvasRenderingContext2D, across) {
            const [r0, c0] = cells[0], n = cells.length, pts = [];
            for (let i = 0; i <= n * 3; i++) { const u = 0.08 + i / (n * 3) * (n - 0.16), j = (rnd(i) - 0.5) * 0.05; pts.push(across ? [c0 + u, r0 + 0.92 + j] : [c0 + 0.92 + j, r0 + u]); }
            const d = "M" + pts.map(([x, y]) => x.toFixed(3) + " " + y.toFixed(3)).join("L");
            U.svg("path", { d, class: "lc-vein-glow", pathLength: "1" }, g);
            U.svg("path", { d, class: "lc-vein", pathLength: "1" }, g);
        },
        typeColors: ["#ff6a1f", "#ffb02e", "#ffe08a"], typeShape: "spark", rise: true,
        doneColors: ["#ff5a1f", "#ffb02e", "#fff1a0"], doneShape: "spark"
    });

    register({
        id: "cave", name: "The Lava Cave", icon: "🌋", tagline: "Under the Volcano, Something Burns.", parent: "volcano",
        scene: SecretScenes.cave, board: caveBoard, celebrate: SecretWins.cave, aside: true, transition: "obsidian",
        titleCard: card({ id: "cave", art: CAVE_ART, burst: { colors: ["#ff6a1f", "#ffb02e", "#fff1a0"], shape: "spark", gravity: 380 } })
    });
}
