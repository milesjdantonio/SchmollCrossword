// The journey: the scene behind a campaign level (the play stage, levels 1-4). You're travelling through the level's
// world toward the boss, who waits on the horizon holding its page of the Everbook.
//
//   - the land scrolls past sideways in layers (far hills, scenery, the road, things close to the camera), always
//     moving, faster while you type; your hero travels the way that world is travelled (MODES: on foot along a road,
//     a mine cart on rails, a submarine, a sled, a boat, a balloon, a flying carpet, a hoverboard, a flying book,
//     a rocket through open space with no ground at all...)
//   - every finished word throws you forward: a surge of speed lines from the page, and its letters fly to the page
//     as light
//   - the boss and the page come closer as the squares fill (--solve on .jr, 0 to 1, set by game.js)
//   - the Void's shadow trails behind you with torn pages in it, and falls back as you solve
//   - loose letters blow across the sky
// It is only a scene: nothing here can lose the level, and nothing tells you whether a letter is right.

export function startJourney() {
    const root = document.documentElement, view = document.getElementById("game-view");
    const TILE = 2600;                                     // px: a layer's scenery repeats after this far
    const el = U.el("div", { class: "jr", "aria-hidden": "true", hidden: true });
    view.prepend(el);
    let world = "", mode = null, layers = [], goal = null, hero = null, rider = null, zoom = null, streaks = null, sg = null;
    let canvases = [], plans: any = {}, stopFrame = null, last = 0, x = 0, boost = 0, surge = 0, lines = [], halfSaid = false, heroFor = "";
    const TAU = Math.PI * 2, INK = "#2b2233";

    // How each world is travelled. ride: what the hero travels in or on (drawn over the hero, in units where the hero
    // is the 100x100 box at 40,80); ground: what the road is; fly: the hero is up in the air ("high" or "low");
    // open: there's no land at all (space), so the scenery drifts at every height and stars streak by.
    const cart = (body, trim) => `<rect x="42" y="148" width="96" height="30" rx="7" fill="${body}" stroke="${INK}" stroke-width="3"/><rect x="42" y="148" width="96" height="8" rx="4" fill="${trim}"/>` +
        [62, 118].map(cx => `<circle cx="${cx}" cy="184" r="10" fill="${INK}"/><circle cx="${cx}" cy="184" r="4" fill="${trim}"/>`).join("");
    const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return (cx + Math.cos(a) * q).toFixed(1) + "," + (cy + Math.sin(a) * q).toFixed(1); }).join(" ");
    const RIDES = {
        sub: `<circle cx="90" cy="126" r="54" fill="rgba(190,235,255,.3)" stroke="#e8f8ff" stroke-width="3"/><path d="M26 150Q90 196 154 150Q150 186 90 190Q30 186 26 150Z" fill="#ffc93a" stroke="${INK}" stroke-width="3"/>` +
            [60, 90, 120].map((cx, i) => `<circle cx="${cx}" cy="${i === 1 ? 177 : 171}" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join("") +
            `<g class="jr-spin" style="transform-origin:20px 162px"><path d="M20 146v32M8 162h24" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g><path d="M124 76v-18h14" fill="none" stroke="#ffc93a" stroke-width="6" stroke-linecap="round"/>`,
        sled: `<path d="M34 188h100q16 0 18-16" fill="none" stroke="#7a4a2a" stroke-width="5" stroke-linecap="round"/><rect x="44" y="173" width="84" height="8" rx="3" fill="#c0392b" stroke="${INK}" stroke-width="2.5"/><path d="M56 181v7M116 181v7" stroke="#7a4a2a" stroke-width="4"/>`,
        boat: `<path d="M30 156h120l-16 30H48z" fill="#b9773e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M32 157h116" stroke="#f2d2a2" stroke-width="5"/>`,
        balloon: `<path d="M64 150L58 76M116 150l6-74" stroke="${INK}" stroke-width="2"/><ellipse cx="90" cy="38" rx="46" ry="42" fill="#ff5c6c" stroke="${INK}" stroke-width="3"/><path d="M90-4c-18 14-18 70 0 84c18-14 18-70 0-84z" fill="#ffd23f"/><rect x="60" y="150" width="60" height="30" rx="5" fill="#b9773e" stroke="${INK}" stroke-width="3"/><path d="M60 160h60M60 170h60" stroke="#7a4a2a" stroke-width="2"/>`,
        carpet: `<path d="M26 176q16-9 32 0t32 0t32 0t32 0v10q-16 9-32 0t-32 0t-32 0t-32 0z" fill="#8e44ad" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M34 181q12-6 24 0t24 0t24 0t24 0t16 0" fill="none" stroke="#ffd23f" stroke-width="3"/>`,
        board: `<ellipse cx="90" cy="198" rx="50" ry="7" fill="#2bf0ff" opacity=".4"/><rect x="38" y="175" width="104" height="10" rx="5" fill="#ff2bd6" stroke="#2bf0ff" stroke-width="3"/>`,
        book: `<path d="M90 192L34 178v-8l56 12 56-12v8z" fill="#7a3b2e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M90 182L38 170v-6l52 12 52-12v6z" fill="#f6ecd2" stroke="${INK}" stroke-width="2"/>`,
        rocket: `<g transform="translate(0 16)"><g class="jr-flick" style="transform-origin:24px 158px"><path d="M24 144Q-22 158 24 172Q8 158 24 144Z" fill="#ffb21e"/><path d="M26 150Q0 158 26 166Z" fill="#fff3c4"/></g><path d="M24 138l-14-16h26zM24 178l-14 16h26z" fill="#e2483c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
            `<path d="M24 136h96q40 6 54 22q-14 16-54 22H24z" fill="#f4f6fb" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M134 138q28 6 40 20q-12 14-40 20z" fill="#e2483c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M46 136a44 54 0 0 1 88 0z" fill="rgba(190,235,255,.28)" stroke="#e8f8ff" stroke-width="3"/></g>`,
        // the Sunken Dunes: a camel at a walk, its legs swinging, its neck nodding, its tail swishing
        camel: (() => {
            const leg = (x, d) => `<g class="jr-leg" style="transform-origin:${x}px 176px;animation-delay:${d}s"><path d="M${x} 174v28" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${x} 174v26" stroke="#a8742f" stroke-width="5" stroke-linecap="round"/><ellipse cx="${x + 1}" cy="203" rx="6" ry="3" fill="#6a4420" stroke="${INK}" stroke-width="2"/></g>`;
            return leg(52, -0.23) + leg(70, 0) + leg(120, -0.23) + leg(138, 0) +
                `<g class="jr-tail" style="transform-origin:34px 160px"><path d="M36 160q-16 4-20 26" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M16 182q-6 8 0 12q6-4 0-12z" fill="#6a4420" stroke="${INK}" stroke-width="2"/></g>` +
                `<path d="M70 156q8-24 24-24q16 0 22 24z" fill="#c9964e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
                `<path d="M30 170q0-24 24-24h70q24 0 26 24q0 18-24 20H54q-24 0-24-20z" fill="#c9964e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M42 182q40 8 90 0" fill="none" stroke="#a8742f" stroke-width="4" stroke-linecap="round"/>` +
                `<path d="M72 150q20-10 42 0l-4 26H76z" fill="#c0392b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M74 160h38M75 168h36" stroke="#ffd23f" stroke-width="3"/>` +
                `<g class="jr-nod" style="transform-origin:138px 164px"><path d="M138 160q16-6 20-34q2-12 14-12" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M138 160q16-6 20-34q2-12 14-12" fill="none" stroke="#c9964e" stroke-width="11" stroke-linecap="round"/><ellipse cx="176" cy="112" rx="14" ry="9.5" fill="#c9964e" stroke="${INK}" stroke-width="3"/><circle cx="172" cy="108" r="2.4" fill="${INK}"/><circle cx="187" cy="113" r="1.6" fill="${INK}"/><path d="M164 104l-3-9 8 5z" fill="#a8742f" stroke="${INK}" stroke-width="2"/><path d="M158 120q2 6 8 7" fill="none" stroke="#e2573f" stroke-width="3" stroke-linecap="round"/></g>`;
        })(),
        // Neon Overdrive: a low neon car, glowing wheels turning, headlights flaring, thrusters flickering
        car: (() => {
            const wheel = cx => `<circle cx="${cx}" cy="187" r="15" fill="#12040e" stroke="#2bf0ff" stroke-width="4"/><g class="jr-spin" style="transform-origin:${cx}px 187px"><path d="M${cx - 10} 187h20M${cx} 177v20" stroke="#f6ff3a" stroke-width="3" stroke-linecap="round"/></g><circle cx="${cx}" cy="187" r="3.5" fill="#ff2a4d"/>`;
            return `<ellipse cx="94" cy="203" rx="82" ry="6" fill="#f6ff3a" opacity=".3"/>` +
                `<g class="jr-flick" style="transform-origin:10px 176px"><path d="M12 170Q-26 176 12 184Q2 177 12 170z" fill="#ff7a1a"/><path d="M12 173Q-8 177 12 181z" fill="#fff3c4"/></g>` +
                `<path d="M14 168L2 144l36 14z" fill="#ff2a4d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
                `<path d="M12 186v-18q30-8 60-10l62-6q34 4 44 26l2 8z" fill="#7a0c2a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 176q70-12 150 0" fill="none" stroke="#f6ff3a" stroke-width="3.5" stroke-linecap="round"/><path d="M26 184h110" stroke="#2bf0ff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>` +
                wheel(48) + wheel(142) +
                `<path d="M120 154l16-24 6 24z" fill="rgba(160,240,255,.5)" stroke="#2bf0ff" stroke-width="2.5" stroke-linejoin="round"/>` +
                `<g class="jr-flick" style="transform-origin:178px 176px"><path d="M178 170l40-12v36l-40-12z" fill="#f6ff3a" opacity=".3"/></g><ellipse cx="178" cy="176" rx="6" ry="4" fill="#f6ff3a" stroke="${INK}" stroke-width="2"/>`;
        })(),
        // Atlantis: a golden shell chariot drawn by a seahorse, its fin fluttering, its tail swishing, a turbine turning behind
        shell: (() => {
            const rib = (x) => `<path d="M90 196L${x} 148" stroke="#d9a93a" stroke-width="2.5"/>`;
            return `<g class="jr-spin" style="transform-origin:22px 172px"><path d="M22 158v28M8 172h28M12 162l20 20M32 162l-20 20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="172" r="4" fill="#1f8fb8"/></g>` +
                `<path d="M90 198L26 160q0-22 28-26q14 8 36 0q22 8 36 0q28 4 28 26z" fill="#ffd9e0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
                [40, 60, 90, 120, 140].map(rib).join("") + `<path d="M28 160q62 14 124 0" fill="none" stroke="#d9a93a" stroke-width="4" stroke-linecap="round"/><circle cx="90" cy="176" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
                `<path d="M184 164L148 168" stroke="#d9a93a" stroke-width="2.5"/>` +
                `<g transform="translate(380 0) scale(-1 1)"><g class="jr-tail" style="transform-origin:176px 198px"><path d="M178 190q-10 12 2 16q8-2 4-10" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M178 190q-10 12 2 16q8-2 4-10" fill="none" stroke="#ff9a3a" stroke-width="7" stroke-linecap="round"/></g>` +
                `<path d="M176 146q12-6 18 2q2 8-8 10q-6 2-6 10q8 8 6 22" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M176 146q12-6 18 2q2 8-8 10q-6 2-6 10q8 8 6 22" fill="none" stroke="#ff9a3a" stroke-width="8" stroke-linecap="round"/>` +
                `<path d="M192 146l12 4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="188" cy="146" r="2.4" fill="${INK}"/><path d="M178 144l-4-10 8 4z" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>` +
                `<g class="jr-flick" style="transform-origin:170px 170px"><path d="M172 160q-14 4-8 24q10-6 8-24z" fill="#ffd23f" stroke="${INK}" stroke-width="2"/></g></g>`;
        })(),
        star: `<path d="M62 186H4" stroke="#ffe7a3" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="M70 196H24" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/><polygon points="${starPts(90, 186, 32, 14)}" fill="#ffd06b" stroke="#fff3c4" stroke-width="3" stroke-linejoin="round"/>`
    };
    const MODES = {
        paper: { ground: "road" }, garden: { ground: "road" }, squirrel: { ground: "road" },
        candy: { ground: "rail", ride: cart("#ff6fb4", "#ffffff") },
        ocean: { ground: "none", fly: "high", ride: RIDES.sub, bubbles: true },
        snow: { ground: "snow", ride: RIDES.sled },
        rain: { ground: "water", ride: RIDES.boat },
        sky: { ground: "none", fly: "high", ride: RIDES.balloon },
        desert: { ground: "none", fly: "low", ride: RIDES.carpet },
        carnival: { ground: "rail", ride: cart("#e2483c", "#ffd23f") },
        arcade: { ground: "grid", fly: "low", ride: RIDES.board },
        overdrive: { ground: "road", ride: RIDES.car },
        library: { ground: "none", fly: "high", ride: RIDES.book },
        robot: { ground: "rail", ride: cart("#8a95a3", "#ff7a1a") },
        volcano: { ground: "lava", ride: cart("#5a3a34", "#ff8a2a") },
        space: { ground: "none", fly: "high", ride: RIDES.rocket, open: true },
        rift: { ground: "none", fly: "high", ride: RIDES.star, open: true },
        dunes: { ground: "road", ride: RIDES.camel },
        atlantis: { ground: "none", fly: "high", ride: RIDES.shell, bubbles: true }
    };

    // The land is drawn once, then only slid along. Each layer is one picture TILE wide (hills, scenery and stars
    // written as one SVG, filters included, and decoded into an offscreen canvas); every frame copies it onto the
    // scene's few canvases at its own speed, twice, side by side, so it joins up with itself. (As hundreds of SVG
    // elements in big moving layers, the same scene cost typing about ten frames a second.)
    // a strip of hills that joins up with itself after TILE
    function hills(base, amp, seed, fill, opacity = 1) {
        let d = `M0 400`;
        for (let px = 0; px <= TILE; px += 26) {
            const t = px / TILE * TAU, y = base - amp * (0.55 * Math.sin(t * 3 + seed) + 0.3 * Math.sin(t * 7 + seed * 2.1) + 0.15 * Math.sin(t * 13 + seed * 0.7));
            d += `L${px} ${y.toFixed(1)}`;
        }
        return { d: d + `L${TILE} 400Z`, fill, opacity };
    }
    function layer(cls, k, parts) {
        const half = () => U.el("div", { class: "jr-half", style: { width: TILE + "px" }, html: parts });
        const run = U.el("div", { class: "jr-run", style: { width: TILE * 2 + "px" } }, half(), half());
        layers.push({ run, k });
        return U.el("div", { class: "jr-layer " + cls }, run);
    }
    // scenery for a layer: n of the world's own pieces along the strip (kind: how its picture is finished)
    function scenery(r, n, width, bottom, spread, kind) {
        const out = [];
        for (let i = 0; i < n; i++) {
            const px = (i + 0.15 + r() * 0.7) / n * TILE, w = width * (0.75 + r() * 0.6), at = mode.open ? r() * 92 : bottom + (r() - 0.5) * spread;
            out.push({ kind, px, at, w, svg: Campaign.prop(world, r) });
        }
        return out;
    }
    // stars for a layer in open space
    function stars(r, n) {
        const out = [];
        for (let i = 0; i < n; i++) out.push({ kind: "star", px: r() * TILE, at: r() * 100, w: 0.5 + r() * 1.6 });
        return out;
    }
    const FILTERS = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
        `<filter id="near" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="4" stdDeviation="1.5" flood-color="#000" flood-opacity=".22"/></filter>` +
        `<filter id="mid" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".8"/><feComponentTransfer><feFuncR type="linear" slope=".94"/><feFuncG type="linear" slope=".94"/><feFuncB type="linear" slope=".94"/></feComponentTransfer></filter>` +
        `<filter id="front" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.5"/><feComponentTransfer><feFuncR type="linear" slope=".8"/><feFuncG type="linear" slope=".8"/><feFuncB type="linear" slope=".8"/></feComponentTransfer></filter>` +
        `</defs>`;
    // one layer as an SVG W x H (CSS px) drawn at pixel size tw x th
    function layerSvg(plan, W, H, tw, th) {
        let body = "";
        if (plan.hills) body += `<g transform="scale(1 ${(H / 400).toFixed(4)})"><path d="${plan.hills.d}" fill="${plan.hills.fill}" opacity="${plan.hills.opacity}"/></g>`;
        for (const it of plan.items) {
            // a piece near an edge is drawn again on the other side, so what hangs over the join shows there too
            const at = [it.px];
            if (it.px > TILE - it.w) at.push(it.px - TILE);
            if (it.px < it.w) at.push(it.px + TILE);
            for (const cx of at) {
                const cy = it.kind === "star" ? it.at / 100 * H : H - it.at / 100 * H;
                if (it.kind === "star") {
                    const sc = it.w;
                    body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(5 * sc).toFixed(2)}" fill="url(#glow)"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(1.5 * sc).toFixed(2)}" fill="#fff"/><circle cx="${(cx - 14 * sc).toFixed(1)}" cy="${cy.toFixed(1)}" r="${sc.toFixed(2)}" fill="#fff" opacity=".35"/>`;
                    continue;
                }
                const s = it.w / 80;
                body += `<g filter="url(#${it.kind})"${it.kind === "front" ? ` opacity=".9"` : ""}><g transform="translate(${cx.toFixed(1)} ${(cy - 4 * s).toFixed(2)}) scale(${s.toFixed(4)})">${it.svg}</g></g>`;
            }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${th}" viewBox="0 0 ${TILE} ${H.toFixed(1)}">${FILTERS}${body}</svg>`;
    }
    const decode = svg => new Promise<HTMLImageElement | null>(resolve => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
    let bakeToken = 0, bakedAt = "";
    // draws every layer's picture for the canvases' current size (once per size; later frames only copy)
    async function bake(force = false) {
        if (!canvases.length) return;
        const W = canvases[0].cv.offsetWidth, H = canvases[0].cv.offsetHeight;
        if (W < 10 || H < 10) return;
        const sc = Math.min(window.devicePixelRatio || 1, 1.25), key = world + "|" + W + "x" + H + "|" + sc;
        if (!force && key === bakedAt) return;
        const my = ++bakeToken, tw = Math.round(TILE * sc), th = Math.round(H * sc);
        const done = [];
        for (const c of canvases) {
            c.cv.width = Math.round(W * sc); c.cv.height = th;
            c.ctx = c.cv.getContext("2d");
            for (const l of c.layers) {
                const img = await decode(layerSvg(l.plan, W, H, tw, th));
                if (my !== bakeToken) return;                         // another size or world began meanwhile
                if (!img) { console.warn("journey: a layer picture did not load"); continue; }
                const tile = document.createElement("canvas");
                tile.width = tw; tile.height = th;
                const t = tile.getContext("2d");
                if (!t) return;
                t.drawImage(img, 0, 0, tw, th);
                done.push([l, tile]);
            }
        }
        for (const [l, tile] of done) l.tile = tile;
        bakedAt = key;
        paint();
    }
    // copies each layer's picture onto its canvas, shifted by how far the land has travelled
    function paint() {
        for (const c of canvases) {
            if (!c.ctx) continue;
            c.ctx.clearRect(0, 0, c.cv.width, c.cv.height);
            for (const l of c.layers) {
                if (!l.tile) continue;
                const tw = l.tile.width, off = ((x * l.k) % TILE) / TILE * tw;
                c.ctx.drawImage(l.tile, -off, 0);
                c.ctx.drawImage(l.tile, tw - off, 0);
            }
        }
    }
    function build(id) {
        world = id;
        mode = MODES[id] || MODES.paper;
        layers = [];
        el.className = "jr jr-g-" + mode.ground + (mode.fly ? " jr-fly jr-" + mode.fly : "") + (mode.open ? " jr-open" : "") + (mode.ride ? " jr-riding" : "");
        const b = Campaign.biome(id), r = U.rng(U.hash(id) % 9973 + 11), boss = Bosses.info(id);
        el.style.setProperty("--ground", b.ground);
        el.style.setProperty("--hill", b.hill);
        el.style.setProperty("--path", b.path);
        // loose letters blowing across the sky, torn out of the book
        const sky = U.el("div", { class: "jr-sky" });
        for (let i = 0; i < 12; i++) sky.append(U.el("i", { class: "jr-letter", text: String.fromCharCode(65 + Math.floor(r() * 26)),
            style: { "--t": (4 + r() * 46).toFixed(0) + "%", "--d": (16 + r() * 22).toFixed(1) + "s", "--dl": (-r() * 38).toFixed(1) + "s", "--s": (0.7 + r() * 1.3).toFixed(2), "--spin": (r() < 0.5 ? -1 : 1) * (180 + r() * 360) + "deg" } }));
        // the boss on the horizon with the page it holds, and its beam of light
        goal = U.el("div", { class: "jr-goal" }, U.el("i", { class: "jr-crag" }), U.el("div", { class: "jr-boss", html: Bosses.svg(id) }), U.el("span", { class: "ws-leaf" }));
        // the hero, and what it travels in or on (drawn over it)
        rider = U.el("div", { class: "jr-rider" });
        hero = U.el("div", { class: "jr-hero" }, rider);
        if (mode.ride) hero.insertAdjacentHTML("beforeend", `<svg class="jr-ride" viewBox="0 0 180 205" aria-hidden="true">${mode.ride}</svg>`);
        if (mode.bubbles) for (let i = 0; i < 5; i++) hero.append(U.el("i", { class: "jr-bubble", style: { "--dl": (-i * 0.5) + "s", "--x": (i * 9 - 10) + "px" } }));
        const land = (base, amp, seed, fill, opacity?) => (mode.open ? null : hills(base, amp, seed, fill, opacity));
        heroFor = "";
        plans = {
            far: { hills: land(120, 70, 1.3, b.hill, 0.42), items: mode.open ? stars(r, 90) : [] },
            mid: { hills: land(215, 42, 4.1, b.hill), items: scenery(r, 11, 48, 44, 5, "mid") },
            ground: { hills: land(292, 9, 2.2, b.ground), items: [] },
        };
        plans.props = { hills: null, items: scenery(r, 9, 96, 23, 3, "near").concat(mode.open ? stars(r, 40) : []) };
        const cv = (cls: string) => U.el("canvas", { class: "jr-cv " + cls });
        const [cFar, cMid, cNear, cFront] = [cv("far"), cv("mid"), cv("near"), cv("front")];
        const layer_ = (plan: any, k: number) => ({ plan, k, tile: null });
        canvases = [
            { cv: cFar, ctx: null, layers: [layer_(plans.far, 0.1)] },
            { cv: cMid, ctx: null, layers: [layer_(plans.mid, 0.3), layer_(plans.ground, 1)] },
            { cv: cNear, ctx: null, layers: [layer_(plans.props, 1)] },
            { cv: cFront, ctx: null, layers: [] },
        ];
        bakedAt = "";
        zoom = U.el("div", { class: "jr-zoom" }, cFar, goal, cMid, layer("road", 1, `<i class="jr-road"></i>`), cNear, hero);
        streaks = U.el("canvas", { class: "jr-streaks" });
        sg = streaks.getContext("2d");
        // the Void's shadow behind you, with pages it has torn out
        const shadow = U.el("div", { class: "jr-shadow" });
        for (let i = 0; i < 7; i++) shadow.append(U.el("i", { class: "jr-page", style: { "--t": (8 + r() * 78).toFixed(0) + "%", "--l": (2 + r() * 20).toFixed(0) + "%", "--d": (5 + r() * 6).toFixed(1) + "s", "--dl": (-r() * 8).toFixed(1) + "s" } }));
        plans.front = { hills: null, items: scenery(r, 3, 230, -9, 0, "front") };
        canvases[3].layers.push(layer_(plans.front, 2.1));
        el.replaceChildren(sky, U.el("div", { class: "jr-band" }, zoom), streaks, U.el("div", { class: "jr-band jr-front" }, cFront), shadow);
    }
    function drawHero() {
        const look = Campaign.hero();
        hero.hidden = !look;
        if (!look) return;
        const key = JSON.stringify(look);
        if (key !== heroFor) { heroFor = key; rider.innerHTML = Hero.svg(look); }
    }

    // (whether CSS hides the scene is read at most twice a second: reading it every frame restyled the whole page)
    let shownAt = 0, shownCss = false;
    const showing = () => {
        if (el.hidden || root.dataset.view !== "game" || view.hidden) return false;
        const now = performance.now();
        if (now - shownAt > 500) { shownAt = now; shownCss = getComputedStyle(el).display !== "none"; }
        return shownCss;
    };
    function frame(now) {
        if (!showing() || document.hidden || U.motion() === "still") { stopFrame = null; return false; }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        boost *= Math.exp(-dt * 1.5);
        x += (30 + boost) * dt;
        for (const l of layers) l.run.style.transform = `translate3d(${(-((x * l.k) % TILE)).toFixed(1)}px,0,0)`;
        paint();
        hero.classList.toggle("run", boost > 70);
        if (surge > 0) drawSurge(dt);
        return true;
    }
    function wake() {
        if (stopFrame || U.motion() === "still" || !showing()) return;
        last = performance.now();
        stopFrame = U.frames.add(frame, U.motion() === "lite" ? 30 : U.TOP, 2, "journey");
    }
    const goalSpot = () => { const r = goal.querySelector(".ws-leaf").getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top, sx: r.left + r.width / 2, sy: r.top + r.height / 2 }; };

    // The surge: a finished word throws you forward. Lines of light rush out from the page, and the land swells.
    function startSurge() {
        if (U.motion() !== "full") return;
        const g = goalSpot(), b = el.getBoundingClientRect();
        streaks.width = b.width; streaks.height = b.height;
        lines = Array.from({ length: 80 }, () => ({ a: Math.random() * TAU, r: 30 + Math.random() * 120, v: 500 + Math.random() * 1300, len: 40 + Math.random() * 150, w: 1 + Math.random() * 2.4 }));
        surge = 1;
        streaks.dataset.x = g.x; streaks.dataset.y = g.y;
        zoom.style.transformOrigin = `${g.x.toFixed(0)}px ${(g.y - (b.height - zoom.parentElement.getBoundingClientRect().height)).toFixed(0)}px`;
        zoom.animate([{ scale: 1 }, { scale: 1.1, offset: 0.28 }, { scale: 1 }], { duration: 1150, easing: "cubic-bezier(.2,.8,.3,1)" });
    }
    function drawSurge(dt) {
        surge -= dt / 1.05;
        const gx = +streaks.dataset.x, gy = +streaks.dataset.y;
        sg.clearRect(0, 0, streaks.width, streaks.height);
        if (surge <= 0) { surge = 0; return; }
        sg.lineCap = "round";
        for (const l of lines) {
            l.r += l.v * dt;
            const c = Math.cos(l.a), s = Math.sin(l.a);
            sg.strokeStyle = `rgba(255, 238, 180, ${(surge * 0.75).toFixed(3)})`;
            sg.lineWidth = l.w;
            sg.beginPath();
            sg.moveTo(gx + c * l.r, gy + s * l.r);
            sg.lineTo(gx + c * (l.r + l.len * (0.4 + (1 - surge))), gy + s * (l.r + l.len * (0.4 + (1 - surge))));
            sg.stroke();
        }
    }
    // a finished word's letters leave the board as light and fly to the page
    function wisps(cells) {
        if (U.motion() !== "full") return;
        const g = goalSpot(), letters = Game.state.letters;
        // read every square's position first, then write: reading between writes forces a layout per letter
        const spots = cells.map(([r, c]) => { const cell = Game.cellEl(r, c); if (!cell || !letters[r] || !letters[r][c]) return null; const from = cell.getBoundingClientRect(); return [from.left + from.width / 2, from.top + from.height / 2]; });
        cells.forEach(([r, c], i) => {
            if (!spots[i]) return;
            const [fx, fy] = spots[i];
            const w = U.el("span", { class: "jr-wisp", text: letters[r][c], style: { left: fx + "px", top: fy + "px" } });
            document.body.append(w);
            const dx = g.sx - fx, dy = g.sy - fy;
            w.animate([{ translate: "0 0", scale: 1, opacity: 0 }, { translate: `${dx * 0.3}px ${dy * 0.3 - 90}px`, scale: 1.25, opacity: 1, offset: 0.3 }, { translate: `${dx}px ${dy}px`, scale: 0.3, opacity: 0.9 }],
                { duration: 950, delay: i * 70, easing: "cubic-bezier(.4,0,.6,1)", fill: "both" }).onfinish = () => { w.remove(); U.restart(goal, "got"); };
        });
    }
    // the boss has something to say now and then
    const LINES = ["Stay back!", "That page is mine!", "You'll never read it!", "Stop writing!", "Not one more word!"];
    function bossSay(text) {
        if (!goal || goal.querySelector(".jr-say")) return;
        const say = U.el("span", { class: "jr-say", text });
        goal.append(say);
        setTimeout(() => say.remove(), 2900);
    }

    function show(id) {
        if (world !== id || !el.firstChild) build(id);
        drawHero();
        halfSaid = false;
        el.hidden = false;
        el.classList.remove("arrived");
        view.classList.add("jr-on");
        wake();
        requestAnimationFrame(() => { if (!el.hidden) bake(); });
    }
    // a new size (the window, the Zoom setting) needs the pictures drawn again, once it settles
    let settle = 0;
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { clearTimeout(settle); settle = window.setTimeout(() => { if (!el.hidden) bake(); }, 150); }).observe(el);
    function hide() {
        el.hidden = true;
        view.classList.remove("jr-on");
    }
    // which puzzles have a journey: a campaign level that isn't a boss fight
    function sync({ puzzle }: any = {}) {
        const p = puzzle || Game.state.puzzle;
        if (p && p.mode === "campaign" && !p.special && !Campaign.isBossLevel(p) && p.world && Worlds.byId[p.world]) show(p.world);
        else hide();
    }
    Bus.on("puzzle", sync);
    Bus.on("resume", sync);
    Bus.on("type", () => { if (el.hidden) return; boost = Math.min(340, boost + 95); wake(); });
    Bus.on("word", ({ cells }) => {
        if (el.hidden || !showing()) return;
        boost = Math.min(520, boost + 260);
        wake();
        // (they measure squares: done at the start of the next frame, so the layout is not forced in the middle of the keypress)
        if (!U.rushing()) requestAnimationFrame(() => { if (el.hidden) return; startSurge(); wisps(cells); });
        U.restart(hero, "hop");
        // (how many squares are FILLED, never how many are right)
        const filled = Game.state.letters.flat().filter(Boolean).length, half = filled / Math.max(1, Game.progress().total) >= 0.5;
        if (half && !halfSaid) { halfSaid = true; setTimeout(() => bossSay("You're getting too close!"), 700); }
        else if (Math.random() < 0.3) setTimeout(() => bossSay(U.pick(LINES)), 700);
    });
    Bus.on("win", () => { if (el.hidden) return; el.classList.add("arrived"); boost = 600; wake(); startSurge(); });
    addEventListener("hashchange", () => setTimeout(wake, 60));
    document.addEventListener("visibilitychange", () => { if (document.hidden) { if (stopFrame) stopFrame(); stopFrame = null; } else wake(); });
    if (typeof Settings !== "undefined" && Settings.on) Settings.on(key => {
        if (key !== "effects") return;
        if (U.motion() === "still") { if (stopFrame) stopFrame(); stopFrame = null; }
        else wake();
    });

    return { sync };
}
