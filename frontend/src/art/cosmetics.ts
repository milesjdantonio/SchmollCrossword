// What the Collection (collection.js) is made of, apart from its board colours: player icons and banners (your look
// on the leaderboard), letter treatments, highlights, win effects and typing trails.
//   Cosmetics.icon(item, opts)     a player icon as an element; Cosmetics.banner(item, opts) a banner
// Rows end in a rarity: c common, u uncommon, r rare, e epic, l legendary.
// Icons and banners move only inside an element with the class "live" (the previews, your own row, the top three),
// so a long leaderboard stays still and smooth.
export const Cosmetics = (() => {
    // ---- player icons ----
    // name, drawn icon (glyphs.js), disc: light, dark, what turns behind it ("" nothing), rarity
    const ICONS = [
        ["Gold Star", "star", "#7fc4ff", "#2f5fb0", "", "c"], ["Sprout", "seedling", "#fff3c4", "#e0b85a", "", "c"], ["Lucky Clover", "clover", "#e8f8d8", "#7ab85a", "", "c"],
        ["Raindrop", "drop", "#e8f6ff", "#8ac0e8", "", "c"], ["Green Leaf", "leaf", "#fff6d8", "#d8a83a", "", "c"], ["Acorn", "acorn", "#ffe6c0", "#e09a4a", "", "c"],
        ["Cupcake", "cupcake", "#ffe0ee", "#e8709a", "", "c"], ["Lemon", "lemon", "#c8f0ff", "#3aa0d0", "", "c"], ["Cactus", "cactus", "#ffe8c8", "#e0905a", "", "c"],
        ["Evergreen", "pine", "#e0f0ff", "#6a9ad0", "", "c"], ["Wrapped Candy", "candy", "#e8dcff", "#8a6ad0", "", "c"], ["Good Book", "book", "#fff0d0", "#c8944a", "", "c"],
        ["Pencil", "pencil", "#d8e8ff", "#5a7ac8", "", "c"], ["Mitten", "mitten", "#d8f4ff", "#4a90c0", "", "c"], ["Seashell", "shell", "#d0f4f0", "#3aa8a0", "", "c"],
        ["Snowman", "snowman", "#8ac8ff", "#28508a", "", "u"], ["Lightning", "bolt", "#6a5ac8", "#241c60", "", "u"], ["Snowflake", "snowflake", "#3a6ab0", "#102450", "", "u"],
        ["Ringed Planet", "planet", "#4a3a8a", "#140c30", "", "u"], ["Globe", "globe", "#2a3a6a", "#0a1028", "", "u"], ["Night Owl", "owl", "#5a4a9a", "#1c1440", "", "u"],
        ["Octopus", "octopus", "#7fe0e8", "#1a6a8a", "", "u"], ["Camel", "camel", "#ffd890", "#c8642a", "", "u"], ["Umbrella", "umbrella", "#a8bcd8", "#3a4a6a", "", "u"],
        ["Lollipop", "lolly", "#b8f0d8", "#2a9a78", "", "u"], ["Palm Tree", "palm", "#ffc890", "#e05a6a", "", "u"], ["Present", "gift", "#a8e0a0", "#2a7a4a", "", "u"],
        ["Lucky Die", "die", "#ff9a8a", "#a82a3a", "", "u"],
        ["Campfire", "flame", "#4a2a5a", "#120818", "", "r"], ["Friendly Ghost", "ghost", "#6a5aa8", "#18102e", "", "r"], ["Crescent Moon", "moon", "#3a4a8a", "#0a0e26", "", "r"],
        ["Bright Sun", "sun", "#8ad8ff", "#2a78c0", "rays", "r"], ["Gamer", "gamepad", "#ff7ac8", "#5a1a6a", "", "r"], ["Champion", "trophy", "#c84a5a", "#4a0e24", "shine", "r"],
        ["Pixel Glitch", "glitchling", "#2a1a4a", "#07030f", "", "r"], ["Trident", "trident", "#2ac8c0", "#08404a", "shine", "r"], ["Rainbow", "rainbow", "#d8f0ff", "#6ab0e8", "", "r"],
        ["White Dove", "dove", "#7ab8ff", "#3a4ab0", "", "r"], ["Robot Arm", "robotArm", "#ffb04a", "#6a3208", "", "r"],
        ["Shooting Star", "shooting", "#3a2a7a", "#0a0620", "orbit", "e"], ["Volcano", "volcano", "#ff8a3a", "#4a0e08", "", "e"], ["Jolly Skull", "skull", "#4ae0a0", "#06342a", "", "e"],
        ["Stardust", "sparkle", "#c85ae8", "#33106a", "rays", "e"], ["Big Heart", "heart", "#ffd0e0", "#e0508a", "", "e"], ["Crossed Swords", "swords", "#8a9ab8", "#1c2238", "shine", "e"],
        ["Magician", "magichat", "#a86ae8", "#26104a", "orbit", "e"], ["Fleur de Lis", "fleur", "#3a5ae0", "#0a1250", "rays", "e"],
        ["Gold Medal", "goldMedal", "#ffe88a", "#c8780a", "rays", "l"], ["Cosmic Swirl", "galaxy", "#6a4aff", "#12063a", "rainbow", "l"], ["Firework", "firework", "#2a1450", "#05020f", "rainbow", "l"]
    ].map(([name, glyph, a, b, move, r]) => ({ name, glyph, a, b, move, r }));
    // what an icon does while it plays (by its drawn icon): "own", its picture moves as the thing itself does
    // (icon-acts.js), and any loose pieces that come off it besides, and how they go
    const ICON_PLAY = {
        star: ["own", "sparkle", "none"], seedling: ["own", "leaf", "none"], clover: ["own", "clover", "none"], drop: ["own", "drop", "none"],
        leaf: ["own", "leafAutumn", "none"], acorn: ["own", "acorn", "none"], cupcake: ["own", "candy", "none"], lemon: ["own", "drop", "none"],
        cactus: ["own", "sun", "none"], pine: ["own", "snowflake", "none"], candy: ["own", "sparkle", "none"], book: ["own", "page", "none"],
        pencil: ["own", "sparkle", "none"], mitten: ["own", "snowflake", "fall"], shell: ["own", "bubble", "rise"], snowman: ["own", "snowflake", "none"],
        bolt: ["own", "bolt", "none"], snowflake: ["own", "snowflake", "fall"], planet: ["own", "star", "twinkle"], owl: ["own", "moon", "none"],
        globe: ["turn", "star", "none"], octopus: ["own", "bubble", "rise"], camel: ["own", "sun", "none"], umbrella: ["own", "drop", "none"],
        lolly: ["own", "candy", "none"], palm: ["own", "sun", "none"], gift: ["own", "confetti", "none"], die: ["own", "sparkle", "none"],
        flame: ["own", "flame", "none"], ghost: ["own", "sparkle", "none"], moon: ["own", "star", "none"], sun: ["own", "sparkle", "none"],
        gamepad: ["own", "symbols", "none"], trophy: ["own", "star", "none"], glitchling: ["own", "symbols", "none"], trident: ["own", "wave", "none"],
        rainbow: ["own", "cloud", "none"], dove: ["own", "heartWhite", "none"], robotArm: ["own", "gear", "none"], shooting: ["own", "star", "none"],
        volcano: ["own", "flame", "none"], skull: ["own", "steam", "none"], sparkle: ["own", "sparkle", "none"], heart: ["own", "heart", "rise"],
        swords: ["own", "sparkle", "none"], tophat: ["own", "star", "none"], magichat: ["own", "star", "none"], fleur: ["own", "sparkle", "twinkle"],
        goldMedal: ["own", "star", "none"], galaxy: ["own", "star", "twinkle"], firework: ["own", "sparkle", "none"]
    };
    // the banners are paintings (img/bn/<name>.webp). What moves in each one, as it plays: how (cosmetics.css .mv-…), the
    // seconds it takes, how far in it starts, and the point it turns round
    const BANNER_ART = {
        "lava-flow": [["pulse", 3.2], ["pulse", 3.2, -1.6], ["rise", 7]], "rainy-night": [["fall-r", 0.95], ["fall-r", 0.6], ["flicker", 5]], "pinstripe": [["sweep", 5]], "polka": [["sweep", 5]],
        "checkmate": [["sweep", 6]], "zigzag": [["sweep", 6]], "argyle": [["sweep", 6]], "candy-cane": [["fall", 9], ["sweep", 5]],
        "crossword": [["pulse", 2.6]], "honeycomb": [["bob", 2.4]], "circuit-board": [["pulse", 1.8], ["pulse", 1.8, -0.9]], "gumdrops": [["pulse", 2.4], ["pulse", 2.4, -1.2]],
        "tartan": [["sweep", 5.5]], "brick-wall": [["flicker", 5]], "bubble-wrap": [["sweep", 5]], "diamonds": [["pulse", 2.2], ["pulse", 2.2, -1.1]],
        "mermaid-scales": [["sweep", 4.5]], "retro-rings": [["sweep", 6]], "barber-pole": [["slide", 14], ["still", 1]], "golden-shimmer": [["pulse", 1.9], ["pulse", 1.9, -0.95], ["sweep", 4]],
        "holographic": [["slide", 9], ["sweep", 3.4]], "rainbow-flow": [["pulse", 2], ["slide", 7], ["sweep", 4.4]], "daybreak": [["pulse", 4]], "lagoon-fade": [["sway", 5]],
        "dusk": [["pulse", 3]], "meadow-stripes": [["sweep", 6]], "seaside": [["sway", 4.2]], "graph-paper": [["write", 3]],
        "rolling-hills": [["spin", 9, 0, "73.2% 37.1%"]], "sunburst": [["pulse", 3]], "mountain-range": [["slide", 38]], "snowfall": [["fall", 11], ["fall", 6]],
        "rising-bubbles": [["rise", 9], ["rise", 5.6]], "starfield": [["pulse", 2.6], ["pulse", 2.6, -1.3]], "drifting-clouds": [["slide", 44], ["slide", 26]], "petal-breeze": [["fall-l", 12], ["fall-l", 7.5]],
        "ocean-tide": [["slide", 15], ["slider", 11]], "fireflies": [["wander", 6], ["wander", 7.5, -2.5], ["wander", 9, -5]], "confetti-fall": [["fall", 9], ["fall", 5.4]], "aurora": [["pulse", 6], ["pulse", 6, -3]],
        "rising-embers": [["rise", 8], ["rise", 5], ["flicker", 2.4]], "neon-grid": [["pulse", 1.6], ["pulse", 1.6, -0.8]], "falling-code": [["fall", 5], ["fall", 3.2]], "disco-floor": [["blink", 1.2], ["blink", 1.2, -0.6], ["pulse", 1.4]],
        "comet-pass": [["pulse", 2.8], ["pulse", 2.2, -1], ["shoot", 6]], "deep-nebula": [["drift", 14], ["pulse", 2.6]], "thunderstorm": [["fall-r", 0.7], ["flash", 5]]
    };
    // every boss, as an icon that attacks (boss-looks.js); the secret worlds' show only once you've found them
    const BOSS_WORLDS = [["paper", "e"], ["garden", "e"], ["squirrel", "e"], ["candy", "e"], ["ocean", "e"], ["snow", "e"], ["rain", "e"], ["sky", "e"], ["desert", "e"], ["carnival", "e"],
        ["arcade", "l"], ["robot", "l"], ["library", "l"], ["volcano", "l"], ["space", "l"],
        ["rift", "l"], ["hollow", "l"], ["atlantis", "l"], ["dunes", "l"], ["cave", "l"], ["overdrive", "l"]];

    // every world's companion, as an icon that performs (mate-looks.js): world, rarity, name
    const MATE_WORLDS = [["paper", "r", "Pencil Pip"], ["space", "r", "Nova"], ["garden", "r", "Bumble"], ["squirrel", "r", "Hazel"], ["candy", "r", "Gummy"],
        ["ocean", "r", "Otto"], ["snow", "r", "Pebble"], ["rain", "r", "Puddles"], ["sky", "r", "Cloud Pip"], ["desert", "r", "Sandy"],
        ["carnival", "e", "Kernel"], ["arcade", "e", "Bit"], ["robot", "e", "Bolt"], ["library", "e", "Boo"], ["volcano", "e", "Ember"],
        ["rift", "e", "Vigil"], ["hollow", "e", "Glim"], ["atlantis", "e", "Marlow"], ["dunes", "e", "Kip"], ["cave", "e", "Pumice"], ["overdrive", "e", "Supercharged Bit"]];

    function icon(item, { live = false } = {}) {
        if (!item || !item.id) return U.el("span", { class: "pi pi-none", "aria-hidden": "true" });
        if (item.boss) { const el = BossLooks.icon(item.boss, item.rarity); el.classList.toggle("live", live); return el; }
        if (item.mate) { const el = MateLooks.icon(item.mate, item.rarity); el.classList.toggle("live", live); return el; }
        const [act, bit, how] = ICON_PLAY[item.glyph] || ["own", "sparkle", "burst"];
        return U.el("span", { class: `pi r-${item.rarity}${item.move ? " pi-" + item.move : ""} act-${act} how-${how}${live ? " live" : ""}`, "aria-hidden": "true", "data-bit": bit, "data-art": item.glyph, style: { "--a": item.a, "--b": item.b } },
            U.el("i", { class: "pi-g", style: { "background-image": `url("/img/bn/i-${item.glyph}.webp")` } }),
            item.move === "rays" || item.move === "orbit" || item.move === "shine" ? U.el("i", { class: "pi-fx" }) : null,
            item.glyph === "globe" ? spinningGlobe() : U.el("span", { class: "pi-art", html: moving(item.glyph) }),
            how === "none" ? null : pieces("pi-bits", Glyph.svg(bit), 6));
    }
    // a drawn icon with its moving parts, where it has them, lit from the top left: each colour runs from its light
    // to its shade across the shape, in place of the flat colour and white dab a small icon has
    const lit = new Map<string, string>();
    const mix = (hex: string, to: number[], k: number) => "#" + [1, 3, 5].map((at, i) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - k) + to[i] * k).toString(16).padStart(2, "0")).join("");
    function moving(key: string) {
        if (!lit.has(key)) lit.set(key, light((typeof IconModels !== "undefined" && IconModels.svg(key)) || (typeof IconActs !== "undefined" && IconActs.svg(key)) || Glyph.svg(key)));
        return lit.get(key)!;
    }
    function light(plain: string) {
        const used = new Set<string>();
        const art = plain.replace(/<path d="[^"]*" fill="rgba\(255,255,255,\.7\)"[^>]*\/>/g, "")
            .replace(/fill="(#[0-9a-f]{3}(?:[0-9a-f]{3})?)"/gi, (all, c: string) => {
                const hex = (c.length === 4 ? "#" + [...c.slice(1)].map(x => x + x).join("") : c).toLowerCase();
                if (hex === "#2b2233") return all;                          // (the ink)
                used.add(hex);
                return `fill="url(#lit-${hex.slice(1)})"`;
            });
        const defs = [...used].map(hex => `<linearGradient id="lit-${hex.slice(1)}" x1=".28" y1="0" x2=".72" y2="1"><stop stop-color="${mix(hex, [255, 250, 225], 0.42)}"/><stop offset=".45" stop-color="${hex}"/><stop offset="1" stop-color="${mix(hex, [48, 14, 74], 0.36)}"/></linearGradient>`).join("");
        return art.replace(/(<svg[^>]*>)/, `$1<defs>${defs}</defs>`);
    }
    // the Globe icon: a ball whose continents travel across it (two copies of the world side by side, so it never ends)
    const LANDS = ["M4 6C8 3.5 14 6 12.5 9.5C10.500 11.500 9 10.500 10 12.500C12 15 15.500 16 13.500 19.500C12 21.500 12 25 9 28C6.500 25 8 21.500 6.500 19.500C4 18 5 15.500 3.500 13.500C2.500 11 2.500 8 4 6Z",
        "M20 6C24 4 30 5.500 29 9C27 10 29.500 12 30 14C29 17 26.500 16 26 19C25.500 22 23.500 25 21.500 22.500C21.500 19.500 18.500 18 19 15C19.500 12.500 22.500 13 21 11C19 9.500 18.500 7.500 20 6Z",
        "M14 26.500C16 25 19 25.500 18.500 27C17 28.500 14.500 28.500 14 26.500Z", "M15.500 3.500C17.500 2.500 20 3 19 4.500C17.500 5.500 15.500 5 15.500 3.500Z"].join("");
    const spinningGlobe = () => U.el("span", { class: "pi-art pi-globe" }, U.el("span", { class: "pg-ball" },
        U.el("span", { class: "pg-land", html: `<svg viewBox="0 0 64 32" preserveAspectRatio="none" aria-hidden="true"><path d="${LANDS}"/><path d="${LANDS}" transform="translate(32 0)"/></svg>` })));
    const pieces = (cls: string, art, n: number) => U.el("span", { class: cls }, ...Array.from({ length: n }, (_, i) => U.el("i", { style: { "--i": i }, html: art })));

    // ---- banners ----
    // name, pattern or movement (cosmetics.css .bn-…), three colours, rarity
    const BANNERS = [
        ["Daybreak", "fade", "#ffb36b", "#ff6f91", "#845ec2", "c"], ["Lagoon Fade", "fade", "#43cea2", "#2a8ab0", "#185a9d", "c"], ["Dusk", "fade", "#41295a", "#2f0743", "#8a3a6a", "c"],
        ["Meadow Stripes", "stripes", "#6fbf57", "#59a844", "#fff2a0", "c"], ["Pinstripe", "pins", "#1f2a44", "#33426a", "#8fa8e0", "c"], ["Polka", "dots", "#e85a71", "#c93a55", "#ffe3e8", "c"],
        ["Checkmate", "checks", "#2b2b33", "#45454f", "#d8b45a", "c"], ["Seaside", "waves", "#2a7fb8", "#5ab0d8", "#e8f8ff", "c"], ["Zigzag", "zigzag", "#f0a830", "#c8641e", "#fff0c0", "c"],
        ["Graph Paper", "grid", "#2f6f8f", "#245a76", "#a8e0f0", "c"], ["Brick Wall", "bricks", "#a8462d", "#8a3420", "#e0b89a", "c"], ["Tartan", "plaid", "#8a1f32", "#1f4a38", "#e8d080", "c"],
        ["Rolling Hills", "hills", "#8ad0ff", "#4a9a4a", "#2f7a3a", "c"], ["Diamonds", "diamonds", "#3a3a8a", "#52529e", "#c8c8ff", "c"], ["Bubble Wrap", "wrap", "#4a9ad0", "#3a80b8", "#e0f4ff", "c"],
        ["Sunburst", "sunburst", "#ffb82a", "#ff8a1f", "#fff2a8", "u"], ["Mermaid Scales", "scales", "#1f9a9a", "#116a7a", "#a8fff0", "u"], ["Candy Cane", "cane", "#e2343e", "#ffffff", "#2f9a4a", "u"],
        ["Mountain Range", "peaks", "#ffb08a", "#6a4a8a", "#3a2a5a", "u"], ["Crossword", "crossword", "#fffdf6", "#2b2b33", "#ffd54a", "u"], ["Honeycomb", "honey", "#e8a812", "#c88408", "#ffe58a", "u"],
        ["Circuit Board", "circuit", "#0f3a2a", "#0a281e", "#5aff9a", "u"], ["Gumdrops", "gumdrops", "#6a3a8a", "#ff7ab0", "#7af0d0", "u"], ["Argyle", "argyle", "#26486a", "#7a2a3a", "#e8d8a8", "u"],
        ["Retro Rings", "rings", "#e86a3a", "#2a6a6a", "#f8e0a0", "u"],
        ["Snowfall", "snow", "#2a4a7a", "#5a82b8", "#ffffff", "r"], ["Rising Bubbles", "bubbles", "#0b5a8a", "#041e36", "#bfefff", "r"], ["Starfield", "stars", "#1a1440", "#050310", "#ffffff", "r"],
        ["Drifting Clouds", "clouds", "#4aa8f0", "#8ad0ff", "#ffffff", "r"], ["Petal Breeze", "petals", "#7a3a6a", "#e87aa0", "#ffd0e0", "r"], ["Barber Pole", "barber", "#d83a4a", "#ffffff", "#2a5ad0", "r"],
        ["Ocean Tide", "tide", "#073a5a", "#1a8ab0", "#7ae0f0", "r"], ["Fireflies", "fireflies", "#0f2a1e", "#06140e", "#e8ff7a", "r"], ["Rainy Night", "rainfall", "#2a3448", "#0e1320", "#a8c8f0", "r"],
        ["Confetti Fall", "confetti", "#2a1a4a", "#4a2a7a", "#ffd23f", "r"],
        ["Aurora", "aurora", "#06141f", "#1ae0a0", "#8a5aff", "e"], ["Rising Embers", "embers", "#3a0e06", "#120402", "#ffb03a", "e"], ["Neon Grid", "neongrid", "#1a0630", "#3a0a5a", "#ff3ca0", "e"],
        ["Falling Code", "code", "#021006", "#06240e", "#4aff7a", "e"], ["Lava Flow", "lava", "#4a0a02", "#ff5a0a", "#ffd23f", "e"], ["Golden Shimmer", "shimmer", "#8a5a06", "#e0a81a", "#fff6c0", "e"],
        ["Disco Floor", "disco", "#2a1458", "#ff4aa0", "#3ae0ff", "e"], ["Comet Pass", "comet", "#101a40", "#030512", "#a8e8ff", "e"],
        ["Rainbow Flow", "rainbow", "#ff4a6a", "#3ac47a", "#4a7aff", "l"], ["Holographic", "holo", "#c8f0ff", "#ffc8f0", "#fff8c0", "l"], ["Deep Nebula", "nebula", "#080418", "#c84ae0", "#3a8aff", "l"],
        ["Thunderstorm", "storm", "#2a2e48", "#0a0c18", "#e8f0ff", "l"]
    ].map(([name, style, a, b, c, r]) => ({ name, style, a, b, c, r }));

    // a small picture for a tile; the whole painting and its moving parts are fetched only once it plays
    const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    function banner(item, { live = false } = {}) {
        if (!item || !item.id) return U.el("span", { class: "bn bn-none", "aria-hidden": "true" });
        if (item.boss) { const el = BossLooks.banner(item.boss, item.rarity); el.classList.toggle("live", live); return el; }
        if (item.mate) { const el = MateLooks.banner(item.mate, item.rarity); el.classList.toggle("live", live); return el; }
        const s = slug(item.name), pic = (n: string) => `url("/img/bn/${s}${n}.webp")`;
        return U.el("span", { class: `bn bn-art r-${item.rarity}${live ? " live" : ""}`, "aria-hidden": "true", "data-art": s, style: { "--a": item.a, "--tile": pic("-s"), "--whole": pic("") } },
            U.el("span", { class: "bn-w" }, U.el("i", { class: "bn-p" }), U.el("i", { class: "bn-q" }), ...(BANNER_ART[s] || []).map(([how, time, from, at], i) =>
                U.el("i", { class: "bn-l mv-" + how, style: { "--pic": how === "sweep" ? "none" : pic("-" + i), "--t": time + "s", "--d": (from || 0) + "s", "--at": at || "50% 50%" } }))));
    }

    // ---- shown large ----
    // The paintings are made for tiles. One shown bigger than it was painted gets the big painting (img/bn/big) in its
    // place, once that's here. Nothing is fetched when the small one is sharp enough.
    const PAINTED = /url\("\/img\/bn\/(?!big\/)([^"]+)"\)/;
    function sharpen(host: Element | null) {
        const el = host && (host.matches(".pi, .bn") ? host : lookIn(host)) as HTMLElement;
        if (!el) return;
        const wide = el.offsetWidth * (window.devicePixelRatio || 1);
        if (wide <= (el.classList.contains("pi") ? 250 : el.classList.contains("bn-art") ? 1200 : 950)) return;
        for (const [at, prop] of [[el, "--whole"], [el, "--back"], ...[...el.querySelectorAll<HTMLElement>(".bn-l")].map(l => [l, "--pic"]), ...[...el.querySelectorAll<HTMLElement>(".pi-g")].map(g => [g, "background-image"])] as [HTMLElement, string][]) {
            const name = PAINTED.exec(at.style.getPropertyValue(prop))?.[1];
            if (!name) continue;
            const big = new Image();
            big.src = `/img/bn/big/${name}`;
            big.decode().then(() => at.style.setProperty(prop, `url("${big.src}")`), () => {});
        }
    }

    // ---- pressing and pointing, for every icon and banner ----
    const lookIn = host => host.querySelector(".pi, .bn");
    // a press: what each one does is in press.ts
    function burst(el: HTMLElement) {
        if (el && !el.classList.contains("pi-none") && !el.classList.contains("bn-none") && typeof Press !== "undefined") Press.play(el, light);
    }
    // it tilts toward the pointer while it's over the picture
    function follow(host) {
        const el = lookIn(host);
        if (el && el.classList.contains("bl")) return BossLooks.follow(host);
        if (el && el.classList.contains("mate")) return MateLooks.follow(host);
        const x = lookIn(host);
        if (!x) return;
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
            x.style.setProperty("--lx", sx); x.style.setProperty("--ly", sy);
        }, { passive: true });
        host.addEventListener("pointerleave", () => {
            if (observer) { observer.disconnect(); observer = null; }
            rect = null; lastX = lastY = "";
            x.style.removeProperty("--lx"); x.style.removeProperty("--ly");
        });
    }

    // ---- letter treatments: name, font, weight, size, treatment (cosmetics.css .lfx-…), rarity ----
    const F = { hand: "'Patrick Hand', cursive", round: "'Quicksand', sans-serif", bubble: "'Fredoka', sans-serif", soft: "'Comfortaa', sans-serif", poster: "'Lilita One', sans-serif",
        slab: "'Patua One', serif", geo: "'Josefin Sans', sans-serif", chunky: "'Baloo 2', sans-serif", type: "'Courier Prime', monospace", term: "'VT323', monospace", orbit: "'Orbitron', sans-serif",
        sporty: "'Russo One', sans-serif", scribble: "'Caveat', cursive", pixel: "'Press Start 2P', monospace", marquee: "'Bungee', sans-serif", western: "'Rye', serif", royal: "'Cinzel', serif",
        story: "'IM Fell English SC', serif", script: "'Pacifico', cursive", retro: "'Shrikhand', cursive" };
    const LETTERS = [
        ["Outlined Poster", F.poster, 400, 1, "outline", "u"], ["Shadow Slab", F.slab, 400, 1, "shadow", "u"], ["Inked Typewriter", F.type, 700, 1.05, "stamp", "u"],
        ["Embossed Rounded", F.round, 700, 1, "emboss", "u"], ["Outlined Bubble", F.bubble, 600, 1.05, "outline", "u"], ["Offset Geometric", F.geo, 700, 1.05, "shadow", "u"],
        ["Chalk Scribble", F.scribble, 700, 1.25, "chalk", "u"], ["Stamped Hand", F.hand, 400, 1.1, "stamp", "u"],
        ["Deep Chunky", F.chunky, 800, 1, "deep", "r"], ["Neon Sporty", F.sporty, 400, .95, "neon", "r"], ["Neon Script", F.script, 400, .85, "neon", "r"],
        ["Candy Bubble", F.bubble, 600, 1.05, "candy", "r"], ["Frosted Soft", F.soft, 700, .95, "ice", "r"], ["Sunset Poster", F.poster, 400, 1.05, "sunset", "r"],
        ["Silver Futurist", F.orbit, 700, .88, "silver", "r"], ["Deep Western", F.western, 400, .9, "deep", "r"], ["Outlined Marquee", F.marquee, 400, .85, "outline", "r"],
        ["Gilded Royal", F.royal, 700, .95, "gold", "e"], ["Gilded Storybook", F.story, 400, 1.1, "gold", "e"], ["Glowing Terminal", F.term, 400, 1.3, "neon", "e"],
        ["Flickering Marquee", F.marquee, 400, .85, "fire", "e"], ["Bobbing Bubbles", F.bubble, 600, 1.05, "wave", "e"], ["Glitching Pixel", F.pixel, 400, .62, "glitch", "e"],
        ["Gleaming Slab", F.slab, 400, 1.05, "shimmer", "e"], ["Frozen Futurist", F.orbit, 700, .88, "ice", "e"],
        ["Rainbow Chunky", F.chunky, 800, 1.05, "rainbow", "l"], ["Rainbow Pixel", F.pixel, 400, .62, "rainbow", "l"], ["Molten Retro", F.retro, 400, .88, "fire", "l"],
        ["Prism Script", F.script, 400, .85, "shimmer", "l"],
        // these move as they land, and fidget afterwards
        ["Jelly Letters", F.bubble, 600, 1.05, "jelly", "r"], ["Skydiving Rounded", F.round, 700, 1.05, "drop", "r"], ["Hopping Chunky", F.chunky, 800, 1.05, "hop", "r"],
        ["Hanging Signs", F.western, 400, .9, "swing", "e"], ["Flipping Slab", F.slab, 400, 1.05, "coin", "e"], ["Slamming Poster", F.poster, 400, 1.05, "slam", "e"],
        ["Heartbeat Hand", F.hand, 400, 1.15, "throb", "e"], ["Dizzy Geometric", F.geo, 700, 1.05, "dizzy", "e"], ["Slot Reel Sporty", F.sporty, 400, .95, "reel", "e"],
        ["Hologram", F.orbit, 700, .88, "holo", "l"], ["Phantom Script", F.script, 400, .85, "spook", "l"], ["Party Marquee", F.marquee, 400, .85, "party", "l"]
    ];

    // ---- highlights: name, rarity, the square you're on, the word you're on, movement (cosmetics.css .hlfx-…) ----
    const HIGHLIGHTS = [
        ["Cherry", "c", "#ff8a9a", "#ffdde2"], ["Tangerine", "c", "#ffa64a", "#ffe6c8"], ["Butter", "c", "#ffe680", "#fff7cf"], ["Sage", "c", "#a8c896", "#e4efdc"],
        ["Seafoam", "c", "#8ae8c8", "#dcf8ee"], ["Periwinkle", "c", "#a8b4ff", "#e2e6ff"], ["Orchid", "u", "#e08ae8", "#f8e0fa"], ["Blush", "u", "#ffb8c0", "#ffe9ec"],
        ["Sandstone", "u", "#e0c088", "#f4ead2"], ["Steel", "u", "#a8bccc", "#e4ecf2"], ["Grape Soda", "u", "#b494f0", "#e8defc"], ["Mango", "u", "#ffc03a", "#ffedc0"],
        ["Pistachio", "u", "#c4e07a", "#edf6d0"], ["Glacier Blue", "r", "#8ae0ff", "#daf5ff"], ["Raspberry", "r", "#f4608a", "#fcd6e2"], ["Cobalt", "r", "#6a9aff", "#d6e2ff"],
        ["Emerald", "r", "#4ad890", "#d0f4e2"], ["Ruby", "r", "#ff5a64", "#ffd4d6"], ["Bubblegum", "r", "#ff84d0", "#ffdcf2"], ["Citrus", "r", "#d8f030", "#f4fcc4"],
        ["Amber", "e", "#ffae00", "#ffe49a"], ["Ultraviolet", "e", "#c06aff", "#ebd4ff"],
        ["Rainbow River", "l", "#ffd23f", "#e8f0ff", "rainbow"], ["Northern Lights", "l", "#4ae8b8", "#d8f4ff", "aurora"], ["Gold Pulse", "e", "#ffc81e", "#fff0b0", "pulse"],
        ["Ocean Drift", "e", "#4ac0ff", "#d4f2ff"], ["Campfire Flicker", "e", "#ff9a2a", "#ffe0a8", "fire"], ["Neon Breath", "e", "#4aff9a", "#dcffe9", "breathe"],
        ["Candy Stripes", "e", "#ff7ab0", "#ffe0ee", "stripes"], ["Disco", "e", "#ff5ac8", "#e8e0ff", "disco"], ["Starry Twinkle", "e", "#8a9aff", "#dfe4ff", "twinkle"],
        ["Lava Lamp", "l", "#ff6a3a", "#ffd8c0", "lava"], ["Silver Sweep", "e", "#c8d4e4", "#eef3fa", "sweep"], ["Holo Foil", "l", "#a8f0e8", "#f4e0ff", "holo"],
        ["Heartbeat", "e", "#ff6a8a", "#ffdae2", "beat"], ["Sunset Slide", "e", "#ff8a5a", "#ffe0d0", "sunset"],
        // these draw something that moves over the square
        ["Marching Ants", "r", "#ffe27a", "#fff6cc", "ants"], ["Focus Brackets", "r", "#9ad8ff", "#def2ff", "brackets"], ["Sonar Ping", "r", "#7ae8d0", "#d8f8f0", "sonar"],
        ["Chevron Rush", "e", "#ffb84a", "#ffe6bc", "chevrons"], ["Scanner Beam", "e", "#8affa8", "#dcffe6", "scan"], ["Bubble Column", "e", "#7ac8ff", "#d6eeff", "fizz"],
        ["Rising Tide", "e", "#8ad0ff", "#e0f2ff", "tide"], ["Tsunami", "l", "#3f9fb4", "#cfe8ee"], ["Radar Dish", "e", "#b8f07a", "#e8fad2", "radar"], ["Orbiting Comet", "l", "#c8b8ff", "#e9e3ff", "comet"],
        ["Target Lock", "l", "#ff9a9a", "#ffe2e2", "target"], ["Electric Fence", "l", "#fff27a", "#fffad0", "zapline"]
    ];

    // ---- win effects and typing trails ----
    const RAIN7 = ["#ff4a5a", "#ffcf3a", "#3aa0ff", "#3ac47a", "#b06aff", "#ff8a2a"];
    // a particle recipe: a shape, or drawn icons ("text") thrown as particles
    const bits = (shape: string, colors: string[], more = {}) => ({ shape, colors, size: [6, 10], ...more });
    const icons = (text: string[] | string, more = {}) => ({ shape: "text", text, colors: ["#ffffff"], size: [20, 30], spin: 1.6, tilt: .4, n: 16, ...more });
    // the ways an effect can go off: each takes a recipe and gives the bursts (at: where, in board widths from the middle)
    const HOW = {
        burst: p => [{ n: 60, speed: [220, 560], gravity: 360, ...p }],
        fountain: p => [0, .22, .44].map(delay => ({ n: 26, speed: [520, 860], angle: -Math.PI / 2, spread: .42, gravity: 900, drag: .8, life: [1.4, 2.1], at: [0, .42], delay, ...p })),
        cannons: p => [[-.62, -1.02], [.62, -2.12]].map(([x, angle]) => ({ n: 40, speed: [560, 920], angle, spread: .3, gravity: 620, drag: .9, life: [1.4, 2.1], at: [x, .45], ...p })),
        shower: p => [0, .3, .6, .9].map(delay => ({ n: 18, speed: [60, 160], angle: Math.PI / 2, spread: .25, gravity: 190, drag: 1, jitter: 300, jitterY: 20, life: [2, 2.8], at: [0, -.75], delay, ...p })),
        rise: p => [0, .25, .5].map(delay => ({ n: 16, speed: [140, 300], angle: -Math.PI / 2, spread: .3, gravity: -110, drag: .8, jitter: 220, jitterY: 20, life: [1.8, 2.6], at: [0, .6], delay, ...p })),
        spiral: p => Array.from({ length: 14 }, (_, i) => { const a = i / 7 * Math.PI * 2, d = .08 + i * .036; return { n: 6, speed: [40, 130], gravity: 40, drag: 1.4, life: [1.1, 1.6], at: [Math.cos(a) * d, Math.sin(a) * d], delay: i * .07, ...p }; }),
        sweep: p => Array.from({ length: 7 }, (_, i) => ({ n: 13, speed: [90, 300], angle: -.35, spread: .9, gravity: 260, life: [1.1, 1.8], at: [-.6 + i * .2, Math.sin(i * 1.5) * .16], delay: i * .11, ...p })),
        corners: p => [[-.58, -.58], [.58, -.58], [.58, .58], [-.58, .58]].map(([x, y], i) => ({ n: 24, speed: [360, 620], angle: Math.atan2(-y, -x), spread: .35, gravity: 60, drag: 1.5, life: [1.1, 1.7], at: [x, y], delay: i * .14, ...p })),
        implode: p => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return { n: 6, speed: [430, 520], even: true, angle: a + Math.PI, spread: .08, gravity: 0, drag: 1.7, life: [.7, .95], at: [Math.cos(a) * .62, Math.sin(a) * .62], ...p }; }),
        rings: p => [0, .22, .44].map((delay, i) => ({ ring: true, color: p.colors[i % p.colors.length], r1: 230 + i * 90, delay })).concat([{ n: 34, speed: [180, 420], gravity: 120, ...p }])
    };
    // (each burst remembers its motion, so the Collection can draw it)
    for (const [name, make] of Object.entries(HOW)) HOW[name] = p => make(p).map(b => ({ ...b, how: name }));
    const later = (list, s: number) => list.map(b => ({ ...b, delay: (b.delay || 0) + s }));
    const fx = (name: string, r: string, ...parts) => [name, r, parts.flat()];
    const EFFECTS = [
        fx("Streamers", "c", HOW.cannons(bits("ribbon", RAIN7, { size: [10, 15], n: 24, spin: 3 }))), fx("Pop Fountain", "c", HOW.fountain(bits("drop", ["#3ac8ff", "#8ae8ff"], { size: [5, 9] })), HOW.fountain(bits("bubble", ["#ffffff"], { n: 7, size: [6, 11] }))),
        fx("Leaf Shower", "c", HOW.shower(bits("leaf", ["#6ab84a", "#a8d85a", "#3a8a3a"], { size: [9, 13], wobble: 30, depth: true }))), fx("Soap Rise", "c", HOW.rise(bits("bubble", ["#bfe8ff", "#ffffff"], { size: [8, 17] }))),
        fx("Star Shower", "c", HOW.shower(bits("star", ["#ffe27a", "#ffffff"], { depth: true, glow: true }))),
        fx("Acorn Rain", "u", HOW.shower(bits("acorn", ["#c8843f", "#a8662a"], { size: [9, 13], gravity: 420, depth: true, n: 13 })), HOW.shower(bits("leaf", ["#e0702a", "#f0b030", "#c8401a"], { n: 7, size: [8, 12], wobble: 40, depth: true }))), fx("Flower Crown", "u", HOW.spiral(bits("petal", ["#ffb3c8", "#fff0a0", "#c8a8ff"], { n: 9 }))),
        fx("Candy Cannons", "u", HOW.cannons(icons(["🍬", "🍭"], { n: 14 }))), fx("Cupcake Party", "u", HOW.burst(icons("🧁", { n: 18 })), HOW.burst(bits("rect", ["#ff8fc8", "#fff0a0"], { n: 30 }))),
        fx("Flurry", "u", HOW.sweep(bits("flake", ["#ffffff", "#bfe0ff"], { size: [7, 13], depth: true })), HOW.sweep(bits("mist", ["#dcefff"], { n: 3, size: [22, 34] }))), fx("Ripple", "u", HOW.rings(bits("drop", ["#3aa0ff", "#7ae0ff"], { n: 26, size: [5, 9] }))),
        fx("Lemon Squeeze", "u", HOW.fountain(icons("🍋", { n: 6 })), HOW.burst(bits("drop", ["#ffe23f", "#fff0a0"], { n: 40, size: [5, 9] }))),
        fx("Lift Off", "r", HOW.rise(icons("🚀", { n: 5, spin: 0, tilt: .12 })), HOW.rise(bits("flame", ["#ff8a2a", "#ffc04a"], { n: 12, size: [10, 16], life: [.6, 1.1] })), HOW.rise(bits("spark", ["#ffb020", "#ff6a1a"], { glow: true, size: [2, 4] }))),
        fx("Ghost Parade", "r", HOW.rise(icons("👻", { n: 8, spin: 1, wobble: 40 }))), fx("Clover Luck", "r", HOW.spiral(icons("🍀", { n: 3 }))),
        fx("Snow Day", "r", HOW.burst(icons("⛄", { n: 10 })), HOW.shower(bits("flake", ["#ffffff"], { n: 14 }))), fx("Page Flurry", "r", HOW.fountain(icons(["📖", "📄"], { n: 8 }))),
        fx("Thunderclap", "r", HOW.sweep(bits("bolt", ["#8ab8ff", "#ffe98a"], { n: 2, size: [30, 52], gravity: 0, spin: 0, tilt: 1.5, jitter: 60, life: [.35, .6], speed: [10, 60] })), HOW.sweep(bits("spark", ["#fff6a0", "#8ab8ff"], { glow: true, size: [2, 4] }))),
        fx("Eruption", "r", HOW.fountain(bits("flame", ["#ff5a14", "#ff9a2a"], { n: 30, size: [14, 26], gravity: 420, life: [.7, 1.3] })), HOW.fountain(bits("meteor", ["#ff6a1a"], { n: 4, size: [4, 6] })), HOW.fountain(bits("spark", ["#ff6a1a", "#ffd23f"], { glow: true, size: [3, 5] }))),
        fx("High Tide", "r", HOW.sweep(bits("drop", ["#2a90e0", "#5ac8f0", "#d8f6ff"], { n: 22, size: [5, 11], angle: -.8, speed: [180, 460], gravity: 520 })), HOW.sweep(bits("mist", ["#dff6ff"], { n: 5, size: [18, 32] })), HOW.sweep(bits("bubble", ["#bfefff"], { n: 5 }))),
        fx("Dove Release", "r", HOW.rise(icons("🕊", { n: 6, spin: .5, wobble: 30 })), HOW.rise(bits("petal", ["#ffffff"], { n: 12 }))), fx("Gift Drop", "r", HOW.shower(icons("🎁", { n: 5, gravity: 380 }))),
        fx("Heart Spiral", "e", HOW.spiral(bits("text", ["#ff4a7a", "#ff8fb0", "#ffd0dc"], { text: "♥", size: [16, 26], n: 6 }))),
        fx("Pixel Implosion", "e", HOW.implode(bits("pixel", ["#39ff88", "#3ae0ff", "#ff3ca0"])), later(HOW.burst(bits("pixel", ["#ffffff", "#ffd000"], { n: 40 })), .7)),
        fx("Comet Corners", "e", HOW.corners(bits("meteor", ["#7ac8ff", "#ffd27a"], { n: 6, size: [4, 7], gravity: 0, speed: [420, 720] })), HOW.corners(bits("spark", ["#a8e8ff", "#ffffff"], { glow: true, size: [2, 4] }))),
        fx("Planet Parade", "e", HOW.spiral(icons("🪐", { n: 2 })), HOW.burst(bits("star", ["#ffffff", "#c8b8ff"], { gravity: 0, drag: 1.4 }))),
        fx("Trophy Time", "e", HOW.fountain(icons("🏆", { n: 5 })), HOW.fountain(bits("star", ["#ffd23f", "#fff0a0"], { n: 20 }))),
        fx("Invasion", "e", HOW.sweep(icons("👾", { n: 4, spin: 0 })), HOW.sweep(bits("pixel", ["#39ff88"], { n: 8 }))),
        fx("Lucky Roll", "e", HOW.cannons(icons("🎲", { n: 10, spin: 9 })), HOW.cannons(bits("rect", ["#ffffff", "#ff4a5a"], { n: 20 }))),
        fx("Diamond Collapse", "e", HOW.implode(bits("star", ["#bff6ff", "#ffffff"], { glow: true })), later(HOW.rings(bits("rect", ["#bff6ff", "#7ac8ff"], { n: 40 })), .7)),
        fx("Sunrise", "e", HOW.rings(bits("spark", ["#ffd23f", "#ff9a3a", "#fff0a0"], { glow: true, size: [3, 5], n: 70, speed: [380, 640] }))),
        fx("Supernova", "l", HOW.implode(bits("spark", ["#c8b8ff", "#ffffff"], { glow: true, size: [2, 4] })), later(HOW.rings(bits("star", ["#ffffff", "#8a7aff", "#ff8ad8"], { glow: true, n: 90, speed: [300, 760], gravity: 0, drag: 1.5 })), .75)),
        fx("Dragon Fire", "l", HOW.cannons(bits("spark", ["#ff3a0a", "#ffb020", "#fff0a0"], { glow: true, n: 70, size: [3, 6] })), HOW.cannons(bits("flame", ["#ff4a10", "#ff9a2a"], { n: 60, size: [16, 30], life: [.6, 1.2], gravity: 60 })), later(HOW.rings(bits("circle", ["#ff6a1a", "#ffd23f"], { glow: true })), .6)),
        fx("Rainbow Salute", "l", HOW.cannons(bits("ribbon", RAIN7, { n: 34, size: [10, 16], spin: 3 })), HOW.cannons(bits("rect", RAIN7, { n: 40, size: [7, 12] })), later(HOW.corners(bits("star", RAIN7, { glow: true })), .45), later(HOW.rings(bits("circle", RAIN7, {})), 1)),
        fx("Meteor Storm", "l", HOW.shower(bits("meteor", ["#ff7a2a", "#ffb04a"], { n: 9, size: [4, 7], gravity: 300, speed: [420, 700], angle: 1.95, spread: .06, depth: true, life: [1.1, 1.6] })), HOW.shower(bits("spark", ["#ffb020", "#ff6a1a", "#ffffff"], { glow: true, n: 24, speed: [400, 700], size: [3, 5] })), later(HOW.rings(bits("spark", ["#ffd23f"], { glow: true })), .8)),
        fx("Quill Storm", "e", HOW.spiral(icons("🪶", { n: 3 })), HOW.shower(bits("drop", ["#3a3a92", "#6a6ac0"], { n: 20, size: [5, 9], gravity: 420, depth: true }))),
        fx("Royal Fanfare", "l", HOW.corners(icons("⚜", { n: 4 })), HOW.fountain(bits("coin", ["#f0b428", "#ffd23f"], { size: [9, 14], n: 18 })), later(HOW.burst(bits("rect", ["#b080ff", "#ffd23f"], { n: 60 })), .8))
    ];
    // board shows: win effects where the solved squares themselves perform (board-shows.js): name, rarity, the show,
    // and what goes off round it
    const SHOW_FX = [
        ["Stadium Wave", "r", "wave", later(HOW.sweep(bits("star", ["#ffe27a", "#ffffff"], { n: 8 })), .1)],
        ["Domino Run", "r", "domino", later(HOW.cannons(bits("rect", RAIN7, { n: 30 })), 1.2)],
        ["Jelly Quake", "r", "jelly", HOW.rings(bits("bubble", ["#ffb3e0", "#ffffff"], { n: 18 }))],
        ["Marquee Lights", "r", "chase", later(HOW.corners(bits("spark", ["#ffd23f", "#3ae0ff"], { glow: true, size: [2, 4] })), 1.1)],
        ["Gravity Drop", "e", "cascade", later(HOW.rise(bits("circle", ["#ffffff", "#c8d8ff"], { n: 14 })), .8)],
        ["Letter Liftoff", "e", "liftoff", later(HOW.fountain(bits("spark", ["#ffb020", "#fff0a0"], { glow: true, size: [2, 4] })), .15)],
        ["Whirlpool", "e", "whirl", later(HOW.spiral(bits("bubble", ["#bfefff", "#5ac8ff"], { n: 6 })), .1)],
        ["Love Pulse", "e", "heart", HOW.rise(bits("text", ["#ff4a7a", "#ff8fb0"], { text: "♥", size: [14, 24], n: 12 }))],
        ["Card Shuffle", "e", "shuffle", later(HOW.burst(bits("rect", ["#ffffff", "#ff4a5a", "#2b2233"], { n: 50 })), 1.15)],
        ["Prism Wave", "e", "spectrum", later(HOW.rings(bits("star", RAIN7, { glow: true, n: 30 })), .5)],
        ["Big Bang", "l", "bang", later(HOW.rings(bits("star", ["#ffffff", "#c8b8ff", "#ffd23f"], { glow: true, n: 90, speed: [300, 760] })), .75)],
        ["Topsy Turvy", "l", "tumble", later(HOW.cannons(bits("rect", RAIN7, { n: 60 })), .9)]
    ];

    // typing trails: one small puff from the square
    const puff = (shape: string, colors: string[], more = {}) => ({ shape, colors, n: 6, speed: [60, 160], gravity: 120, size: [3, 6], life: [.45, .7], ...more });
    const icon1 = (text: string | string[], more = {}) => puff("text", ["#ffffff"], { text, n: 2, size: [13, 18], spin: 1.6, tilt: .35, ...more });
    const UP = { angle: -Math.PI / 2, spread: .7, gravity: -90 }, DOWN = { angle: -Math.PI / 2, spread: 1.2, gravity: 420 };
    const TRAILS = [
        ["Leaf Litter", "c", puff("leaf", ["#6ab84a", "#a8d85a"], { size: [5, 8] })], ["Autumn Bits", "c", puff("leaf", ["#e0702a", "#c8401a", "#f0b030"], { size: [5, 8], ...DOWN })],
        ["Ink Drops", "c", puff("drop", ["#33338a", "#5a5ab4"], { ...DOWN, n: 6, size: [3.5, 6], splash: true, fade: false })], ["Gold Dust", "c", puff("glint", ["#ffc21a", "#ffe27a"], { n: 11, size: [1.4, 2.8], life: [.55, .9] })],
        ["Lilac Mist", "c", puff("mist", ["#b88aff", "#dcc0ff"], { ...UP, n: 8, size: [9, 15], life: [.6, .95] })],
        ["Acorns", "u", puff("acorn", ["#c8843f"], { ...DOWN, n: 3, size: [6, 9] })], ["Fireflies", "u", puff("circle", ["#e8ff7a", "#a8ff5a"], { ...UP, glow: true, wobble: 40, size: [2, 3.5], life: [.7, 1.1] })],
        ["Neon Dots", "u", puff("circle", ["#ff3ca0", "#3ae0ff", "#39ff88"], { glow: true, gravity: 0, size: [2.5, 4] })], ["Frost", "u", puff("flake", ["#8ccfff", "#d8f0ff"], { ...UP, speed: [80, 220], size: [5, 8] })],
        ["Welding", "u", puff("spark", ["#fff0a0", "#ffb020"], { speed: [180, 360], gravity: 600, size: [1.5, 3], glow: true })], ["Raindrops", "u", puff("drop", ["#3a9cf0", "#7ac8ff"], { ...DOWN, n: 7, size: [3.5, 6.5], splash: true, fade: false, life: [.5, .75] })],
        ["Music Notes", "u", puff("text", ["#8a5ad8", "#3aa0ff", "#ff6aa8"], { text: ["♪", "♫"], ...UP, n: 3, size: [12, 17], spin: 1 })],
        ["Blossoms", "r", icon1("🌸")], ["Lucky Clovers", "r", icon1("🍀")], ["Sweet Tooth", "r", icon1(["🍬", "🍭"], DOWN)], ["Little Lemons", "r", icon1("🍋", DOWN)],
        ["Seashells", "r", icon1(["🐚", "🦪"], DOWN)], ["Quills", "r", icon1("🪶", { gravity: 70, wobble: 30, life: [.7, 1] })], ["Little Flames", "r", [puff("flame", ["#ff6a1a", "#ffa02a"], { ...UP, n: 9, size: [8, 14], life: [.4, .75], jitter: 9 }), puff("spark", ["#ffb020"], { ...UP, n: 3, size: [1.5, 2.5], glow: true })]],
        ["Static", "r", [puff("bolt", ["#6ab0ff", "#ffe27a"], { n: 3, size: [13, 21], tilt: 3.1, speed: [90, 170], gravity: 0, spin: 0, life: [.25, .45] }), puff("spark", ["#bfe0ff"], { n: 4, size: [1.5, 2.5], glow: true, gravity: 0 })]], ["Moonlight", "r", icon1("🌙", UP)], ["Sunshine", "r", icon1("☀", { gravity: 0 })], ["Cupcake Crumbs", "r", icon1("🧁", DOWN)],
        ["Tiny Ghosts", "e", icon1("👻", { ...UP, wobble: 40, life: [.7, 1] })], ["Tiny Rockets", "e", icon1("🚀", { ...UP, speed: [180, 300], spin: 0 })], ["Tiny Planets", "e", icon1("🪐", { gravity: 0 })],
        ["Little Glitches", "e", icon1("👾", { ...DOWN, spin: 0 })], ["Ink Pals", "e", icon1("🐙", DOWN)], ["Peace Doves", "e", icon1("🕊", { ...UP, wobble: 30, spin: .3 })],
        ["Snow Pals", "e", icon1("⛄", DOWN)], ["Presents", "e", icon1("🎁", DOWN)], ["Dice Toss", "e", icon1("🎲", { ...DOWN, spin: 9 })], ["Skull Pop", "e", icon1("💀", { spin: 4 })],
        ["Shockwave", "e", [puff("circle", ["#7ae0ff"], { n: 4, size: [2, 3] }), { ring: true, color: "#7ae0ff", r0: 6, r1: 62, dur: .45, width: 4 }]],
        ["Winners", "l", [icon1("🏆", { n: 1, ...UP }), puff("star", ["#ffd23f", "#fff0a0"], { n: 7, glow: true })]],
        ["Comet Tail", "l", [puff("meteor", ["#7ac8ff", "#c8a8ff"], { n: 3, size: [3, 4.5], speed: [220, 340], gravity: 60 }), puff("spark", ["#a8e8ff", "#ffffff"], { n: 9, glow: true, speed: [120, 280] })]],
        ["Phoenix Feathers", "l", [icon1("🪶", { n: 1, ...UP }), puff("flame", ["#ff4a10", "#ffa02a"], { ...UP, n: 7, size: [9, 15], jitter: 8 }), puff("spark", ["#ff3a0a", "#ffb020"], { n: 6, glow: true, ...UP })]],
        ["Prism Rings", "l", [puff("star", RAIN7, { n: 8, glow: true }), { ring: true, color: "#ff8ad8", r0: 6, r1: 70, dur: .5, width: 5 }, { ring: true, color: "#7ae0ff", r0: 4, r1: 46, dur: .4, width: 3, delay: .08 }]],
        ["Fairy Wand", "l", [puff("star", ["#fff0a0", "#ff9ad8", "#a8e8ff"], { n: 12, glow: true, speed: [40, 190], gravity: 30, life: [.6, 1] }), icon1("✨", { n: 1, ...UP })]],
        ["Galaxy Dust", "l", [puff("star", ["#c8b8ff", "#8a7aff", "#ffffff"], { n: 9, glow: true, gravity: 0 }), icon1("🪐", { n: 1, gravity: 0 })]]
    ];

    // acted typing trails (trail-acts.js): name, rarity, the act, and the bits shown on its tile
    const TRAIL_ACTS = [
        ["Letter Ghost", "r", "ghost", puff("star", ["#c8d8ff", "#ffffff"])], ["Square Waves", "r", "stamp", puff("rect", ["#3aa0ff", "#ff6aa8", "#ffd23f"])],
        ["Neighbor Nudge", "r", "nudge", puff("circle", ["#7ae0ff", "#ffffff"])], ["Letter Shatter", "e", "shatter", puff("rect", ["#ffffff", "#ffd23f"])],
        ["Paper Airmail", "e", "plane", icon1("✈")], ["Coin Toss", "e", "toss", icon1("🪙")], ["Instant Garden", "e", "bloom", icon1("🌸")],
        ["Dove Pair", "e", "flutter", icon1("🕊")], ["Octopus Hop", "e", "hop", icon1("🐙")], ["Pocket Launch", "l", "rocket", icon1("🚀")],
        ["Moonlet", "l", "orbit", icon1("🌙")], ["Bolt From Above", "l", "zap", icon1("⚡")]
    ];

    return { TRAIL_ACTS, SHOW_FX, ICON_PLAY, BANNER_ART, burst, follow, sharpen, ICONS, BOSS_WORLDS, MATE_WORLDS, BANNERS, LETTERS, HIGHLIGHTS, EFFECTS, TRAILS, icon, banner };
})();
