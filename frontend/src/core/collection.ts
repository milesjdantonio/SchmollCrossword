// The Collection: looks for you and your board, won from the quests' boxes (quests.js, boxes.js) or bought with coins.
//   Player icons and banners: your look on your account and the leaderboard (drawn by cosmetics.js).
//   Board colours: 100 of them, for any world's board (its squares, the lines between them, the black squares and
//   the letters), in families, each common, uncommon, rare, epic or legendary. Coins buy only common and uncommon rewards.
//   Letter styles: the lettering on the board, in the game's own fonts.
//   Win effects: a burst over the board when you solve. Typing trails: a puff from each letter you type.
//   Highlights: the colours of the square and the word you're on.
//   The hero parts that only boxes give (hero.js QUEST_PARTS) are owned here too.
// Collection.open() is the menu (from Home's Quests card and Settings): every colour and style, a preview of each,
// Use / Buy / where to win it. The beta's Unlock All (campaign.js) opens everything.
//   Saved in this browser: schmoll.rewards { owned: [ids], badges: [weeks], boxes: [unopened], and the id in use of
//   each kind: icon, banner, finish, letters, effect, trail, highlight }
export function startCollection() {
    const RARITY = { c: "common", u: "uncommon", r: "rare", e: "epic", l: "legendary" };
    const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];
    const PRICE = { common: 80, uncommon: 130, rare: null, epic: null, legendary: null };     // (null: only from boxes)
    const RARITY_NAME = { common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic", legendary: "Legendary" };
    const RARITY_COLOR = { common: "#8a8f98", uncommon: "#3aa860", rare: "#2f7ad8", epic: "#8a4fd0", legendary: "#e0a020" };
    // (the plainer half of the commons are uncommon)
    const UNCOMMON = new Set(["Lagoon", "Brick", "Olive", "Denim", "Clay", "Stone", "Teal", "Plum", "Mustard", "Navy", "Iron", "Moss", "Bamboo", "Wheat",
        "Pine", "Blueberry", "Caramel", "Vanilla", "Raspberry", "Honey", "Newsprint", "Poster", "Slab", "Geometric", "Chunky"]);
    const rank = x => RARITIES.indexOf(x.rarity);

    // name, family, rarity, square, lines, letters
    const COLOUR_ROWS = [
        ["Paper", "Classics", "c", "#fffdf6", "#2b2b33", "#1e1e24"], ["Ink", "Classics", "c", "#f4f1ea", "#1d2a44", "#1d2a44"],
        ["Slate", "Classics", "c", "#eef1f4", "#4a5562", "#1f2933"], ["Charcoal", "Classics", "c", "#2a2b30", "#111215", "#f1f1f3"],
        ["Cream", "Classics", "c", "#fff8e6", "#8a6a3a", "#3a2a10"], ["Sky", "Classics", "c", "#eef7ff", "#3a86d6", "#12345a"],
        ["Grass", "Classics", "c", "#f1fbe9", "#4a9a3a", "#183a10"], ["Sunflower", "Classics", "c", "#fffbe0", "#e0a800", "#3a2e00"],
        ["Tomato", "Classics", "c", "#fff1ee", "#d6412f", "#4a120a"], ["Grape", "Classics", "c", "#f6f0ff", "#6a3fc0", "#2a1450"],
        ["Lagoon", "Classics", "c", "#eaf8fb", "#1b7a8c", "#0d3440"], ["Brick", "Classics", "c", "#fbefe8", "#a2462d", "#401808"],
        ["Olive", "Classics", "c", "#f7f7e6", "#6b7a2a", "#2a3010"], ["Denim", "Classics", "c", "#eef2fb", "#3a5a9a", "#182848"],
        ["Clay", "Classics", "c", "#fbf0e6", "#b06a3a", "#40220e"], ["Stone", "Classics", "c", "#f2f0ec", "#7a756d", "#2a2826"],
        ["Teal", "Classics", "c", "#e8faf6", "#188a78", "#0a3a32"], ["Plum", "Classics", "c", "#fbeff6", "#8a2a64", "#3a0a2a"],
        ["Mustard", "Classics", "c", "#fdf6dc", "#b8901a", "#3a2e08"], ["Navy", "Classics", "c", "#eef0f8", "#1e2a5a", "#141c40"],
        ["Ruby", "Gems", "r", "#fff0f2", "#b0102e", "#4a0010"], ["Emerald", "Gems", "r", "#ecfbf2", "#0f8a4a", "#063a1e"],
        ["Sapphire", "Gems", "r", "#eef3ff", "#1f4fc8", "#0e2260"], ["Amethyst", "Gems", "r", "#f6effd", "#8a4fd0", "#361460"],
        ["Topaz", "Gems", "r", "#fff6e6", "#e08a10", "#4a2a00"], ["Garnet", "Gems", "r", "#fbeef0", "#7a1428", "#3a0812"],
        ["Jade", "Gems", "r", "#eefaf2", "#3a9a6a", "#143a26"], ["Aquamarine", "Gems", "r", "#ecfbfb", "#3abcc0", "#0e4446"],
        ["Citrine", "Gems", "r", "#fffbe2", "#d8b400", "#3e3400"], ["Peridot", "Gems", "r", "#f6fde6", "#7ab81a", "#2a4206"],
        ["Turquoise", "Gems", "r", "#e8fbf8", "#1ab0a0", "#08403a"], ["Lapis", "Gems", "r", "#eef0fb", "#26389a", "#121a4a"],
        ["Opal", "Gems", "e", "#f8f6ff", "#9aa8d8", "#2e3456"], ["Onyx", "Gems", "e", "#1a1a1e", "#000000", "#e8e8ee"],
        ["Pearl", "Gems", "e", "#fffefa", "#d8d0c2", "#3a362e"], ["Moonstone", "Gems", "e", "#f2f4fb", "#8a94b8", "#262c44"],
        ["Obsidian", "Gems", "e", "#15121c", "#2e2540", "#e6def8"], ["Tanzanite", "Gems", "e", "#f2efff", "#4a3ab8", "#1e1650"],
        ["Rose Quartz", "Gems", "r", "#fff2f5", "#e090a8", "#4a1e2a"], ["Malachite", "Gems", "r", "#e8f8ee", "#1a7a4a", "#08301c"],
        ["Gold", "Metals", "e", "#fff4cf", "#b8860b", "#3a2a00"], ["Silver", "Metals", "r", "#f6f7f9", "#9aa0aa", "#2a2e36"],
        ["Bronze", "Metals", "r", "#fbefe2", "#a8682a", "#3a220a"], ["Copper", "Metals", "r", "#fff0e8", "#c0603a", "#401c0c"],
        ["Platinum", "Metals", "e", "#fbfbfd", "#c0c6d0", "#2c3038"], ["Rose Gold", "Metals", "e", "#fff2ee", "#d88a78", "#4a221a"],
        ["Iron", "Metals", "c", "#e8e9ec", "#4e5258", "#1c1e22"], ["Brass", "Metals", "r", "#fdf6e0", "#b89a3a", "#3a300e"],
        ["Chrome", "Metals", "e", "#f4f8fb", "#5a6a7a", "#10181e"],
        ["Forest", "Nature", "c", "#eef6ec", "#2f5a2a", "#142a10"], ["Meadow", "Nature", "c", "#f6fbea", "#8ab83a", "#2a3a0e"],
        ["Autumn", "Nature", "c", "#fff3e6", "#c0582a", "#401a08"], ["Glacier", "Nature", "c", "#f0fbff", "#7ac0d8", "#12384a"],
        ["Desert", "Nature", "c", "#fdf3e2", "#c89a5a", "#44300e"], ["Volcano", "Nature", "r", "#2a1410", "#6a1a0a", "#ffd8b8"],
        ["Coral", "Nature", "r", "#fff0ec", "#f07a5a", "#4a1a0e"], ["Moss", "Nature", "c", "#f0f4e6", "#5a6a2a", "#222a0a"],
        ["Bamboo", "Nature", "c", "#f8fbe8", "#9ab04a", "#2e3812"], ["Lavender", "Nature", "r", "#f8f2ff", "#a07ad8", "#3a2260"],
        ["Cherry Blossom", "Nature", "r", "#fff4f8", "#f0a0bc", "#4a1a2c"], ["Wheat", "Nature", "c", "#fffaea", "#d0b060", "#403408"],
        ["Pine", "Nature", "c", "#eaf3ee", "#1e4a3a", "#0a2018"], ["Storm", "Nature", "r", "#e6eaf0", "#3a4a5e", "#141c26"],
        ["Sunset", "Nature", "e", "#fff1e8", "#e8603a", "#4a1808"], ["Dawn", "Nature", "r", "#fff6f2", "#f0a090", "#4a2218"],
        ["Dusk", "Nature", "e", "#2a2440", "#141024", "#ffd8e8"], ["Aurora", "Nature", "l", "#0f1e2a", "#1ac090", "#d8fff2"],
        ["Deep Sea", "Nature", "e", "#0e2236", "#041220", "#bfe8ff"], ["Rose", "Nature", "r", "#fff0f4", "#c2456b", "#4a1020"],
        ["Mint", "Sweets", "c", "#eefbf3", "#2f8f63", "#10301f"], ["Bubblegum", "Sweets", "c", "#fff0f8", "#ff6fb5", "#4a0a2a"],
        ["Lemon", "Sweets", "c", "#fffde0", "#f0d020", "#3a3200"], ["Lime", "Sweets", "c", "#f6ffe6", "#7ad020", "#263a00"],
        ["Peach", "Sweets", "c", "#fff4ec", "#f0a070", "#4a2210"], ["Blueberry", "Sweets", "c", "#eef0ff", "#4a5ad0", "#161e50"],
        ["Licorice", "Sweets", "r", "#1c1418", "#000000", "#ffd0e0"], ["Caramel", "Sweets", "c", "#fdf2e0", "#b8742a", "#40240a"],
        ["Cocoa", "Sweets", "r", "#3a2418", "#1e120a", "#ffe8d0"], ["Vanilla", "Sweets", "c", "#fffcf0", "#e0d0a0", "#3a3218"],
        ["Raspberry", "Sweets", "c", "#fff0f4", "#d0305a", "#4a0a1c"], ["Cotton Candy", "Sweets", "r", "#fdf2ff", "#a8c8ff", "#3a2a5a"],
        ["Matcha", "Sweets", "r", "#f2f8e6", "#6a8a3a", "#22300e"], ["Honey", "Sweets", "c", "#fff8e0", "#e0a020", "#3e2a00"],
        ["Watermelon", "Sweets", "r", "#fff0f0", "#2f9a4a", "#3a0810"],
        ["Blueprint", "Retro", "r", "#1e4a8c", "#cfe2ff", "#ffffff"], ["Chalkboard", "Retro", "r", "#2c3a30", "#c8d0c4", "#f4f6ee"],
        ["Newsprint", "Retro", "c", "#f2f0e8", "#3a3a3a", "#1a1a1a"], ["Sepia", "Retro", "r", "#f4e8d0", "#7a5a3a", "#3a2818"],
        ["Terminal", "Retro", "e", "#0a140a", "#1a3a1a", "#5aff7a"], ["Pocket Console", "Retro", "e", "#c4cfa1", "#4a5a2a", "#1f2a10"],
        ["Synthwave", "Retro", "e", "#1a0f2e", "#ff3ca0", "#ffd8f8"], ["Vaporwave", "Retro", "e", "#fde8ff", "#46c8e0", "#6a2a8a"],
        ["Neon Pink", "Retro", "r", "#1a0a16", "#ff2a9a", "#ffd0ee"], ["Neon Green", "Retro", "r", "#0a1a10", "#2aff7a", "#d8ffe6"],
        ["Arcade", "Retro", "r", "#0e0e2a", "#ffd000", "#ffffff"],
        ["Midnight", "Legends", "e", "#1e2546", "#0a0d1c", "#eef1ff"], ["Royal", "Legends", "l", "#2a1450", "#e0b020", "#fff2c8"],
        ["Starlight", "Legends", "l", "#0a0a24", "#8a7aff", "#fff8d8"], ["Phoenix", "Legends", "l", "#2a0a06", "#ff7a1a", "#ffe0a0"],
        ["Eclipse", "Legends", "l", "#08080c", "#ffb020", "#ffe8b0"],
        // the ones that move (living-boards.css), by the name of their motion
        ["Aurora Veil", "Living", "l", "#0e1c2c", "#1b4a58", "#eafff8", "aurora"],
        ["Ocean Swell", "Living", "e", "#0f4a6e", "#07263c", "#eafaff", "ocean"],
        ["Lava Heart", "Living", "l", "#2a100c", "#7a1e08", "#ffeacb", "lava"],
        ["Starfall", "Living", "e", "#141a3a", "#2e3870", "#f2f4ff", "starfall"],
        ["Snow Globe", "Living", "r", "#a9cdea", "#38628c", "#0e2640", "snow"],
        ["Fireflies", "Living", "r", "#14281c", "#2c5034", "#f4ffe0", "fireflies"],
        ["Cloudburst", "Living", "e", "#2a3550", "#141a2c", "#eef3ff", "storm"],
        ["Petal Storm", "Living", "r", "#fff2f6", "#c85a84", "#4a0e28", "petals"],
        ["Bubble Soda", "Living", "r", "#ffc27a", "#b0561a", "#3c1800", "soda"],
        ["Code Rain", "Living", "e", "#06140c", "#12401f", "#d4ffe2", "code"],
        ["Neon Orbit", "Living", "e", "#150a26", "#4a1a72", "#fbe8ff", "neon"],
        ["Rainbow Tide", "Living", "l", "#ffffff", "#34304a", "#18142a", "rainbow"],
        ["Molten Gold", "Living", "l", "#e8b62a", "#7a5204", "#2e1e00", "gold"],
        ["Deep Nebula", "Living", "l", "#120a2a", "#3a2270", "#f4ecff", "nebula"],
        ["Dance Floor", "Living", "e", "#221648", "#0c0620", "#ffffff", "disco"],
        ["Pinwheel", "Living", "r", "#fffafc", "#d8407a", "#4a0a24", "pinwheel"],
        ["Party Popper", "Living", "r", "#fffdf4", "#4a4468", "#1e1a34", "confetti"]
    ];
    // the colours that aren't living are painted too: each is made of what it's named after, and what moves on it is what the
    // painting shows (its clouds, its lemons, its stars). The painting is in up to three pieces that lie on one another: the
    // ground (img/bd/<name>.webp), and the things in it that move (-b and -c). In a line: how the ground moves, if it does,
    // then how each piece does, as how:own. A surface with nothing in it to move (brick, cloth, paper) has only a light or
    // a shadow pass over it (how:shade..., img/bd/mv-<what>.webp)
    const GEM = "phase phase:own phase:own", DAPPLED = "wind:shade", CLOTH = "wave:folds2", POLISHED = "shine:shine";
    const MOVES = {
        "Paper": DAPPLED, "Ink": "bleed:own bleed:own", "Slate": POLISHED, "Charcoal": "rub:own rub:own", "Cream": DAPPLED, "Sky": "cross:own", "Grass": "sway sway:own", "Sunflower": "fall",
        "Tomato": "fall", "Grape": "fall", "Lagoon": "cross back:own", "Brick": DAPPLED, "Olive": "swing swing:own", "Denim": CLOTH, "Clay": DAPPLED, "Stone": "cross:own", "Teal": CLOTH, "Plum": "flow",
        "Mustard": CLOTH, "Navy": "swing:own swing:own", "Ruby": GEM, "Emerald": GEM, "Sapphire": GEM, "Amethyst": GEM, "Topaz": GEM, "Garnet": GEM, "Jade": "cross:own", "Aquamarine": GEM,
        "Citrine": GEM, "Peridot": GEM, "Turquoise": POLISHED, "Lapis": "wheel:own twinkle:own", "Opal": GEM, "Onyx": "gleam:own twinkle:own", "Pearl": "swim:own swing:own", "Moonstone": "cross:own twinkle:own",
        "Obsidian": "gleam:own pulse:own", "Tanzanite": "pulse:own twinkle:own", "Rose Quartz": "gleam:own twinkle:own", "Malachite": "flow", "Gold": "gleam:own", "Silver": "gleam:own", "Bronze": "gleam:own",
        "Copper": "gleam:own", "Platinum": "beam:own twinkle:own", "Rose Gold": "gleam:own twinkle:own", "Iron": POLISHED, "Brass": "gear:own cog:own", "Chrome": "flow swim:own twinkle:own", "Forest": "sway sway:own cross:own",
        "Meadow": "sway flit:own", "Autumn": "fall", "Glacier": "pulse:own pulse:own", "Desert": "cross:own glide:own", "Volcano": "pulse:own pulse:own", "Coral": "sway sway:own", "Moss": DAPPLED,
        "Bamboo": "sway sway:own", "Lavender": "sway sway:own", "Cherry Blossom": "roll:own swing:own", "Wheat": "sway sway:own", "Pine": "swing swing:own", "Storm": "cross:own bolt:own",
        "Sunset": "cross:own shimmer:own", "Dawn": "cross:own glide:own", "Dusk": "cross:own rest:own", "Aurora": "drape:own drape:own", "Deep Sea": "swim:own sway:own", "Rose": "fall", "Mint": "fall",
        "Bubblegum": "rise", "Lemon": "fall", "Lime": "fall", "Peach": "fall", "Blueberry": "fall", "Licorice": "rise roll:own", "Caramel": "drip:own", "Cocoa": POLISHED, "Vanilla": "turn",
        "Raspberry": "fall", "Cotton Candy": "cross:own twinkle:own", "Matcha": "turn", "Honey": "pulse:own pulse:own", "Watermelon": "swim:own rest:own", "Blueprint": "cross rest:own", "Chalkboard": "boil:own",
        "Newsprint": "rise", "Sepia": DAPPLED, "Terminal": "type:own", "Pocket Console": "march:own step:own", "Synthwave": "grid:own twinkle:own", "Vaporwave": "floor:own sway:own",
        "Neon Pink": "hum:own hum:own", "Neon Green": "pulse:own pulse:own", "Arcade": "march", "Midnight": "cross:own rest:own", "Royal": "beam:own hover:own",
        "Starlight": "turn twinkle:own meteor:own", "Phoenix": "rise flap:own hover:own", "Eclipse": "beam:own twinkle:own"
    };
    // (two rewards were renamed: their ids stay the old ones, so whoever owns one keeps it)
    const KEPT = { "pixel-glitch": "space-invader", "little-glitches": "little-invaders", "neighbor-nudge": "neighbour-nudge" };
    const slug = s => { const id = s.toLowerCase().replace(/[^a-z0-9]+/g, "-"); return KEPT[id] || id; };
    const COLOURS = COLOUR_ROWS.map(([name, family, r, cell, grid, ink, live]) => ({ id: (live ? "board-live-" : "board-") + slug(name), kind: "colour", name, family, rarity: UNCOMMON.has(name) ? "uncommon" : RARITY[r], cell, grid, ink, live, ...(live ? {} : { mat: slug(name), moves: MOVES[name] }) }))
        .map((x, i) => ({ ...x, i })).sort((a, b) => rank(a) - rank(b) || a.i - b.i);            // common first, legendary last
    const FAMILIES = [...new Set(COLOURS.map(c => c.family))];

    // name, font, weight, size (1 = the board's usual), rarity
    const LETTER_ROWS = [
        ["Handwritten", "'Patrick Hand', cursive", 400, 1.05, "c"], ["Rounded", "'Quicksand', sans-serif", 700, 1, "c"], ["Friendly", "'Nunito', sans-serif", 800, 1, "c"],
        ["Bubbly", "'Fredoka', sans-serif", 600, 1, "c"], ["Soft", "'Comfortaa', sans-serif", 700, .95, "c"], ["Poster", "'Lilita One', sans-serif", 400, 1, "c"],
        ["Slab", "'Patua One', serif", 400, 1, "c"], ["Geometric", "'Josefin Sans', sans-serif", 700, 1.05, "c"], ["Chunky", "'Baloo 2', sans-serif", 800, 1, "c"],
        ["Typewriter", "'Courier Prime', monospace", 700, 1.05, "r"], ["Terminal", "'VT323', monospace", 400, 1.3, "r"], ["Robot", "'Share Tech Mono', monospace", 400, 1.05, "r"],
        ["Futuristic", "'Orbitron', sans-serif", 700, .85, "r"], ["Sporty", "'Russo One', sans-serif", 400, .95, "r"], ["Scribble", "'Caveat', cursive", 700, 1.25, "r"],
        ["Tech", "'Exo 2', sans-serif", 800, 1, "r"], ["Pixel", "'Press Start 2P', monospace", 400, .62, "e", "arcade"], ["Marquee", "'Bungee', sans-serif", 400, .85, "e", "bulbs"],
        ["Western", "'Rye', serif", 400, .9, "e", "leather"], ["Royal", "'Cinzel', serif", 700, .95, "e", "sapphire"], ["Storybook", "'IM Fell English SC', serif", 400, 1.05, "e", "tale"],
        ["Script", "'Pacifico', cursive", 400, .85, "l", "velvet"], ["Retro Script", "'Shrikhand', cursive", 400, .85, "l", "chrome"]
    ];
    const LETTERS = LETTER_ROWS.map(([name, font, weight, scale, r, fx]) => ({ id: "letters-" + slug(name), kind: "letters", name, font, weight, scale, ...(fx ? { fx } : {}), rarity: UNCOMMON.has((name as any)) ? "uncommon" : RARITY[r] }))
        .map((x, i) => ({ ...x, i })).sort((a, b) => rank(a) - rank(b) || a.i - b.i);

    // win effects: name, rarity, the burst (FX.burst options; several for the grand ones)
    const RAINBOW = ["#ff4a5a", "#ffcf3a", "#3aa0ff", "#3ac47a", "#b06aff", "#ff8a2a"];
    const EFFECT_ROWS = [
        ["Confetti", "c", [{ shape: "rect", colors: RAINBOW, n: 90, speed: [260, 620], gravity: 520, size: [6, 10] }]],
        ["Stars", "c", [{ shape: "star", colors: ["#ffe27a", "#ffffff", "#ffd23f"], n: 50, speed: [200, 520], gravity: 220, size: [6, 11] }]],
        ["Bubbles", "u", [{ shape: "bubble", colors: ["#bfe8ff", "#e0f7ff", "#ffffff"], n: 40, speed: [140, 520], gravity: -140, drag: 1.6, size: [8, 16], life: [1.4, 2.2] }]],
        ["Petals", "u", [{ shape: "petal", colors: ["#ffb3c8", "#ff8fb0", "#fff0f4"], n: 60, speed: [160, 420], gravity: 140, drag: 1.8, size: [8, 12], life: [1.6, 2.4], wobble: 2 }]],
        ["Autumn Leaves", "u", [{ shape: "leaf", colors: ["#e0702a", "#c8401a", "#f0b030"], n: 50, speed: [160, 420], gravity: 160, drag: 1.8, size: [9, 13], life: [1.6, 2.4], wobble: 2 }]],
        ["Snowfall", "r", [{ shape: "flake", colors: ["#ffffff", "#d8f0ff"], n: 60, speed: [120, 520], gravity: 60, drag: 1.5, size: [6, 12], life: [2, 3] }]],
        ["Pixels", "r", [{ shape: "pixel", colors: ["#39ff88", "#ff3ca0", "#3ae0ff", "#ffd000"], n: 70, speed: [220, 560], gravity: 500, size: [6, 9] }]],
        ["Sparks", "r", [{ shape: "spark", colors: ["#ffb020", "#ff6a1a", "#ffe08a"], n: 60, speed: [300, 700], gravity: 400, glow: true, size: [3, 5] }]],
        ["Hearts", "r", [{ shape: "text", text: "♥", colors: ["#ff4a7a", "#ff8fb0", "#e0203a"], n: 34, speed: [180, 460], gravity: 260, size: [14, 22] }]],
        ["Music", "e", [{ shape: "text", text: ["♪", "♫", "♬"], colors: ["#8a5ad8", "#3aa0ff", "#ff6aa8"], n: 34, speed: [160, 420], gravity: -40, drag: 1.4, size: [16, 24], life: [1.6, 2.2], wobble: 2 }]],
        ["Gold Rush", "e", [{ shape: "coin", colors: ["#ffd23f", "#f0a800", "#f6c63a"], n: 54, speed: [260, 640], gravity: 700, size: [8, 13] }, { shape: "star", colors: ["#ffffff"], n: 16, speed: [100, 300], gravity: 0, size: [5, 8] }]],
        ["Fireworks", "l", [[["#ff4a5a", "#ffd23f"], [-0.3, -0.25], 0.55], [["#3aa0ff", "#ffffff"], [0.3, -0.3], 0.9], [["#3ac47a", "#ffe27a"], [0, -0.05], 1.25]].flatMap(([colors, at, delay]: any, i) => [
            { shape: "spark", colors, n: 50 + i * 5, speed: [340, 640], gravity: 220, glow: true, size: [3, 5], at, delay, lift: 0.7 },
            { ring: true, color: colors[0], r0: 6, r1: 90, dur: 0.5, width: 5, at, delay },
            { shape: "glint", colors: [colors[1], "#ffffff"], n: 14, speed: [90, 330], gravity: 90, size: [2, 3], life: [0.7, 1.2], at, delay: delay + 0.3 }])],
        ["Galaxy", "l", [{ shape: "star", colors: ["#c8b8ff", "#8a7aff", "#ffffff"], n: 70, speed: [120, 520], gravity: 0, drag: 1.2, size: [5, 10], life: [1.6, 2.4], glow: true },
            { shape: "spark", colors: ["#6a4aff", "#3ae0ff"], n: 40, speed: [300, 600], gravity: 0, glow: true, size: [2, 4] }]]
    ];
    const EFFECTS = EFFECT_ROWS.map(([name, r, bursts]) => ({ id: "effect-" + slug(name), kind: "effect", name, rarity: RARITY[r as any], bursts }));
    // typing trails: a small puff from the square (the same particles, smaller)
    const TRAIL_ROWS = [
        ["Sparkle", "c", { shape: "star", colors: ["#ffe27a", "#ffffff"], n: 6, speed: [60, 150], gravity: 80, size: [3, 5], life: [0.4, 0.6] }],
        ["Dust", "c", { shape: "mist", colors: ["#c8b89a", "#e6dcc8"], n: 8, speed: [40, 120], gravity: -20, size: [6, 11], life: [0.4, 0.7] }],
        ["Confetti", "u", { shape: "rect", colors: RAINBOW, n: 7, speed: [80, 180], gravity: 380, size: [3, 5], life: [0.4, 0.65] }],
        ["Bubbles", "u", { shape: "bubble", colors: ["#bfe8ff", "#ffffff"], n: 4, speed: [30, 90], gravity: -120, size: [4, 7], life: [0.6, 0.9] }],
        ["Petals", "r", { shape: "petal", colors: ["#ffb3c8", "#ff8fb0"], n: 5, speed: [50, 130], gravity: 90, size: [5, 7], life: [0.6, 0.9] }],
        ["Snow", "r", { shape: "flake", colors: ["#b4dcfa", "#ffffff"], n: 6, speed: [60, 190], gravity: 50, size: [4, 7], life: [0.6, 0.9] }],
        ["Pixels", "r", { shape: "pixel", colors: ["#39ff88", "#ff3ca0", "#3ae0ff"], n: 7, speed: [70, 170], gravity: 300, size: [3, 5], life: [0.4, 0.6] }],
        ["Hearts", "e", { shape: "text", text: "♥", colors: ["#ff4a7a", "#ff8fb0"], n: 4, speed: [50, 120], gravity: -60, size: [9, 13], life: [0.6, 0.9] }],
        ["Embers", "e", { shape: "spark", colors: ["#ffb020", "#ff6a1a"], n: 7, speed: [80, 200], gravity: -80, glow: true, size: [2, 3], life: [0.4, 0.7] }],
        ["Rainbow", "l", { shape: "star", colors: RAINBOW, n: 10, speed: [70, 190], gravity: 60, glow: true, size: [3, 6], life: [0.5, 0.8] }]
    ];
    const TRAILS = TRAIL_ROWS.map(([name, r, burst]) => ({ id: "trail-" + slug(name), kind: "trail", name, rarity: RARITY[r as any], burst }));
    // highlights: the square you're on, the word you're on
    const HIGHLIGHT_ROWS = [
        ["Lemon", "c", "#ffd54a", "#fff2a8"], ["Mint", "c", "#7ee0b0", "#d6f7e8"], ["Sky", "c", "#7fc4ff", "#d8ecff"], ["Peach", "c", "#ffb08a", "#ffe3d6"],
        ["Lilac", "u", "#c8a8ff", "#ece2ff"], ["Rose", "u", "#ff8fb0", "#ffe0ea"], ["Lime", "u", "#c8f05a", "#f0fbd0"],
        ["Aqua", "r", "#5ae0e0", "#d6f8f8"], ["Coral", "r", "#ff7a6a", "#ffe0db"], ["Gold", "r", "#f0c020", "#fff1c0"],
        ["Neon", "e", "#39ff88", "#d8ffe8"], ["Electric", "e", "#5a7aff", "#dfe5ff"], ["Sunset", "e", "#ff9a3a", "#ffe1c4"],
        ["Aurora", "l", "#3ae0b0", "#e6dcff"], ["Royal", "l", "#b080ff", "#ffe7a0"]
    ];
    const HIGHLIGHTS = HIGHLIGHT_ROWS.map(([name, r, sel, word]) => ({ id: "highlight-" + slug(name), kind: "highlight", name, rarity: RARITY[r], sel, word }));
    // what's on the end of a picture's address: it changes when the pictures do, so a kept copy of the old one is never shown
    // (written by frontend/scripts/art-stamps.mjs)
    const ART = { bd: "613b1c", hl: "c92b34", fx: "1fa45d" };
    // a highlight with no motion of its own is painted as what it's named after (img/hl/v), and what's in the painting moves:
    // how it goes (cosmetics.css .hlfx-...), and the seconds one round takes
    const TRAVEL: Record<string, string> = {
        Lemon: "fall 10", Lime: "fall 11", Tangerine: "fall 10", Citrus: "fall 8", Peach: "fall 12", Mango: "fall 11", Cherry: "fall 10", Pistachio: "fall 9",
        Mint: "leaf 12", Sage: "leaf 10", Lilac: "leaf 13", Periwinkle: "leaf 14", Orchid: "leaf 13", Rose: "leaf 14",
        Sky: "cross 12", Sunset: "cross 8", Butter: "cross 10", Blush: "cross 11", Steel: "cross 3.2", Sandstone: "cross 5", Tsunami: "film 3.2",
        Seafoam: "rise 9", "Grape Soda": "rise 6", Bubblegum: "rise 7",
        Electric: "film 1.4", "Ocean Drift": "film 2.4", Aqua: "film 2.2", Neon: "film 2.2", Gold: "film 2.6", Raspberry: "film 2.6", Emerald: "film 2.4", Ruby: "film 2.4", Cobalt: "film 2.4",
        Coral: "film 2.6", Ultraviolet: "film 2.6", Amber: "film 2.6", "Glacier Blue": "film 3", Royal: "film 2.4", Aurora: "film 3"
    };
    const REELS = ["Tsunami"];                // (a film four times as long, one strip of five squares: tools draw a whole wave, start to end)
    const SPLIT = ["Steel", "Sandstone", "Sunset", "Sky"];         // (these cross over a ground of their own, as fruit and leaves do)
    const painted = h => {
        if (h.fx) return h;
        const [fx, t] = TRAVEL[h.name].split(" "), at = (piece = "") => `url("/img/hl/v/${slug(h.name)}${piece}.webp?${ART.hl}")`;
        return { ...h, fx, secs: t + "s", reel: REELS.includes(h.name), still: at(), pic: `${at("-a")}, ${at(fx === "film" || fx === "cross" && !SPLIT.includes(h.name) ? "" : "-g")}` };
    };
    // every square's highlight runs on one clock, so a picture that crosses several squares never breaks where they meet
    // (and on a phone, or a computer that draws less, the clock stops while you type: the picture waits where it is and goes on after)
    const lit = new Set<any>(), clock = { lost: 0, held: null as number | null, timer: 0 }, REST = 700;
    const beat = () => (clock.held == null ? performance.now() - clock.lost : clock.held);
    function keepTime(els: any[]) {
        // (all of them are found before any is moved: moving one makes the next look-up work the styles out again)
        const fresh = els.flatMap(el => (el.getAnimations ? el.getAnimations() : [])).filter(a => /^hl-/.test(a.animationName || "") && !lit.has(a));
        if (!fresh.length) return;
        if (lit.size > 60) for (const old of lit) if (old.playState === "idle") lit.delete(old);
        for (const a of fresh) { lit.add(a); set(a); }
    }
    // one start for every square, to the thousandth: a film's squares must all turn to the next picture together
    function set(a: any) {
        if (clock.held == null) a.startTime = clock.lost;
        else { a.pause(); a.currentTime = clock.held; }
    }
    // a square that has just been lit starts from the beginning: it's put in time before it's drawn, not a moment after
    const lighting = typeof MutationObserver === "undefined" ? null : new MutationObserver(list => {
        if (document.documentElement.dataset.hlfx) keepTime([...new Set(list.map(m => m.target))].filter((c: any) => c.classList.contains("in-word") || c.classList.contains("selected")));
    });
    const follow = board => { if (lighting && board) lighting.observe(board, { subtree: true, attributes: true, attributeFilter: ["class"] }); };
    follow(document.getElementById("board"));
    document.addEventListener("animationstart", (e: any) => { if (/^hl-/.test(e.animationName || "")) keepTime([e.target]); });
    // where a painting has got to in its round, as steps across and down (cosmetics.css --hx, --hy)
    function placeNow(fx: string, secs: string) {
        const p = (beat() / (parseFloat(secs) * 1000)) % 1, k = Math.floor(p * 16), S = 55.5556, F = 26.31579;
        return { fall: [0, S * (1 - p)], rise: [0, S * p], cross: [S * (1 - p), 0], leaf: [S * p, S * (1 - p)], film: [k % 4 * F, Math.floor(k / 4) * F] }[fx];
    }
    function restLights() {
        const board: any = document.getElementById("board"), h = ITEMS[equipped("highlight")];
        if (!h || !h.fx || !board || !U.light()) return;
        clearTimeout(clock.timer);
        clock.timer = window.setTimeout(() => {
            clock.lost = performance.now() - clock.held; clock.held = null;
            for (const a of lit) if (a.playState === "idle") lit.delete(a); else set(a);
            for (const b of document.querySelectorAll(".hl-rest")) {
                b.classList.remove("hl-rest");
                keepTime([...b.querySelectorAll(".cell.selected, .cell.in-word")]);
            }
        }, REST);
        if (clock.held != null) return;
        clock.held = beat();
        const at = h.secs && !h.reel && placeNow(h.fx, h.secs);
        if (at) { board.style.setProperty("--hx", at[0].toFixed(3) + "%"); board.style.setProperty("--hy", at[1].toFixed(3) + "%"); board.classList.add("hl-rest"); }
        else for (const a of lit) if (a.playState === "idle") lit.delete(a); else set(a);
    }
    // the rarest are set in a frame: silver-edged in their own colour, or gold
    const FRAMED = ["epic", "legendary"];
    const framed = h => FRAMED.includes(h.rarity) && !["Rising Tide", "Tsunami"].includes(h.name);       // (a frame would cover the tops of their waves)
    const byRank = list => list.map((x, i) => ({ ...x, i })).sort((a, b) => rank(a) - rank(b) || a.i - b.i);
    EFFECTS.splice(0, EFFECTS.length, ...byRank(EFFECTS));
    TRAILS.splice(0, TRAILS.length, ...byRank(TRAILS));
    HIGHLIGHTS.splice(0, HIGHLIGHTS.length, ...byRank(HIGHLIGHTS));

    // ---- the rest of each list, and the player icons and banners (cosmetics.js) ----
    const more = (kind, prefix, rows) => rows.map(x => ({ id: prefix + "-" + slug(x.name), kind, ...x, rarity: RARITY[x.r] }));
    const join = (list, extra) => list.splice(0, list.length, ...byRank([...list, ...extra]));
    join(LETTERS, more("letters", "letters", Cosmetics.LETTERS.map(([name, font, weight, scale, fx, r]) => ({ name, font, weight, scale, fx, r }))));
    join(HIGHLIGHTS, more("highlight", "highlight", Cosmetics.HIGHLIGHTS.map(([name, r, sel, word, fx]) => ({ name, sel, word, fx, r }))));
    HIGHLIGHTS.splice(0, HIGHLIGHTS.length, ...HIGHLIGHTS.map(painted));
    join(EFFECTS, more("effect", "effect", Cosmetics.EFFECTS.map(([name, r, bursts]) => ({ name, bursts, r }))));
    join(EFFECTS, more("effect", "effect", Cosmetics.SHOW_FX.map(([name, r, show, bursts]) => ({ name, show, bursts: bursts.flat(), r }))));
    join(TRAILS, more("trail", "trail", Cosmetics.TRAILS.map(([name, r, burst]) => ({ name, burst, r }))));
    join(TRAILS, more("trail", "trail", Cosmetics.TRAIL_ACTS.map(([name, r, act, burst]) => ({ name, act, burst, r }))));
    // every boss, as an icon and as a banner of its lair
    const bossLook = (kind, name) => Cosmetics.BOSS_WORLDS.map(([world, r]) => ({ id: `${kind}-boss-${world}`, kind, boss: world, name: name(Bosses.info(world).name), rarity: RARITY[r] }));
    // and every companion, as an icon and as a banner of its hideout
    const mateLook = (kind, name) => Cosmetics.MATE_WORLDS.map(([world, r, who]) => ({ id: `${kind}-mate-${world}`, kind, mate: world, name: name(who), rarity: RARITY[r] }));
    const ICONS = byRank([...more("icon", "icon", Cosmetics.ICONS), ...mateLook("icon", n => n), ...bossLook("icon", n => n)]);
    const BANNERS = byRank([...more("banner", "banner", Cosmetics.BANNERS), ...mateLook("banner", n => n + "'s Hideout"), ...bossLook("banner", n => n + "'s Lair")]);

    const HERO = (typeof Hero !== "undefined" ? Hero.QUEST_PARTS : []).map(p => ({ id: p.id, kind: "hero", name: p.name, key: p.key, index: p.index, rarity: "epic" }));
    const ALL = () => [...ICONS, ...BANNERS, ...COLOURS, ...LETTERS, ...EFFECTS, ...TRAILS, ...HIGHLIGHTS, ...HERO];
    const ITEMS = Object.fromEntries(ALL().map(x => [x.id, x]));
    // a secret world's boss and companion aren't listed, counted or won until you've found it
    const secret = x => !!(x.boss || x.mate) && typeof BossLooks !== "undefined" && BossLooks.hidden(x.boss || x.mate);
    const shown = list => list.filter(x => !secret(x));
    const EVERYTHING = () => shown(ALL());
    // what each kind is called, and which saved field says the one in use
    const KIND = {
        icon: { tab: "Player Icons", field: "icon", list: ICONS, suffix: "Icon" },
        banner: { tab: "Banners", field: "banner", list: BANNERS, suffix: "Banner" },
        colour: { tab: "Board Colors", field: "finish", list: COLOURS, suffix: "Board" },
        letters: { tab: "Fonts", field: "letters", list: LETTERS, suffix: "Font" },
        effect: { tab: "Win Effects", field: "effect", list: EFFECTS, suffix: "Win Effect" },
        trail: { tab: "Typing Trails", field: "trail", list: TRAILS, suffix: "Typing Trail" },
        highlight: { tab: "Highlights", field: "highlight", list: HIGHLIGHTS, suffix: "Highlight" }
    };
    const nameOf = x => (KIND[x.kind] ? `${x.name} ${KIND[x.kind].suffix}` : x.name);

    // ---- what you own ----
    function store() {
        const r = U.store.get("rewards", null) || {};
        const str = k => (typeof r[k] === "string" ? r[k] : "");
        return { owned: Array.isArray(r.owned) ? r.owned : [], badges: Array.isArray(r.badges) ? r.badges : [], mastered: Array.isArray(r.mastered) ? r.mastered : [], boxes: Array.isArray(r.boxes) ? r.boxes : [],
            icon: str("icon"), banner: str("banner"), finish: str("finish"), letters: str("letters"), effect: str("effect"), trail: str("trail"), highlight: str("highlight"),
            ink: /^#[0-9a-f]{6}$/i.test(r.ink) ? r.ink : "" };          // ink: your own letter colour ("" = the font's)
    }
    // what you own, as a set rebuilt only when the saved record changes (the Collection asks about hundreds of items a
    // draw, and each ask used to read and parse the whole record)
    let ownedRaw: string | null = null, ownedSet: Set<string> | null = null;
    function ownedNow(): Set<string> {
        let raw: string | null = null;
        try { raw = localStorage.getItem("schmoll.rewards"); } catch (err) { return new Set(store().owned); }
        if (!ownedSet || raw !== ownedRaw) { ownedRaw = raw; ownedSet = new Set(store().owned); }
        return ownedSet;
    }
    const save = r => { ownedSet = null; return U.store.set("rewards", r); };
    const beta = () => typeof Campaign !== "undefined" && !!Campaign.betaUnlocked;
    const owns = id => beta() || ownedNow().has(id);
    function give(id) {
        const r = store();
        if (!r.owned.includes(id)) { r.owned.push(id); save(r); }
    }
    // what a box can still give: everything you don't own yet (a box never gives a repeat)
    const unowned = () => { const have = ownedNow(); return EVERYTHING().filter(x => !have.has(x.id)); };

    // ---- putting them on ----
    // the board, and the one in a full-screen preview (features/collection/see.ts)
    const BOARD = ":is(#board, .try-board)";
    let styleEl = null;
    let fxWorn: any[] = [];
    function apply() {
        const r = store(), root = document.documentElement;
        const dark = isDark(), c0 = ITEMS[equipped("colour")] || null, c = c0 ? forMode(c0, dark) : null, l = ITEMS[equipped("letters")] || null;
        if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "collection-style"; document.head.appendChild(styleEl); }
        let css = "";
        if (c) {
            const block = mix(c.grid, "#000000", luminance(c.cell) < 0.35 ? 0.5 : 0.35);
            css += `html[data-finish] ${BOARD}{--cell:${c.cell};--cell-ink:${c.ink};--grid:${c.grid};--block:repeating-linear-gradient(45deg,${block} 0 2.2px,${c.grid} 2.2px 6px);--solved:${mix(c.cell, c.grid, 0.2)}}` +
                `html[data-finish] ${BOARD} .cell .num{color:${mix(c.ink, c.cell, 0.35)}}`;
            root.dataset.finish = c.id;
        } else delete root.dataset.finish;
        if (l) { css += `html[data-letters] ${BOARD}{--font-cell:${l.font};--cell-weight:${l.weight};--letter-scale:${l.scale}}`; root.dataset.letters = l.id; }
        else delete root.dataset.letters;
        if (l && l.fx) root.dataset.letterfx = l.fx; else delete root.dataset.letterfx;
        const h0 = ITEMS[equipped("highlight")] || null, deep = c ? luminance(c.cell) < 0.35 : dark, h = h0 ? forHighlight(h0, deep) : null;
        if (h) { css += `html[data-highlight] ${BOARD}{--sel:${h.sel};--word:${h.word}${h.pic ? `;--pic:${h.pic}` : ""}}` + (h.secs ? `html[data-highlight]{--t:${h.secs}}` : ""); root.dataset.highlight = h.id; }
        else delete root.dataset.highlight;
        if (h && h.fx) root.dataset.hlfx = h.fx; else delete root.dataset.hlfx;
        if (h && framed(h)) root.dataset.hlr = h.rarity; else delete root.dataset.hlr;
        root.classList.toggle("board-deep", deep && !!c); root.classList.toggle("hl-deep", !!h && deep);                             // (a painted highlight under light letters)
        // (the finished stylesheet asks for these two as classes: scripts/css-keys.mjs)
        for (const c of fxWorn) root.classList.remove(c);
        fxWorn = [l && l.fx && "on-letterfx-" + l.fx, h && h.fx && "on-hlfx-" + h.fx].filter(Boolean);
        for (const c of fxWorn) root.classList.add(c);
        // light letters on a painting get a thin dark edge, so they read over its bright parts
        if (c && c.mat && deep && !r.ink && !(l && l.fx)) css += `html[data-finish] ${BOARD} .cell .ltr{text-shadow:0 0 .07em ${mix(c.cell, "#000000", 0.7)},0 0 .14em ${mix(c.cell, "#000000", 0.7)},0 .04em .1em rgba(8, 6, 14, .7)}`;
        // your own letter colour: over whatever colours the font brings, never its shape (cosmetics.css, "your own letter
        // colour"); a pale one gets a dark edge so it still reads on a pale square
        if (r.ink) {
            css += `html[data-ink] ${BOARD}{--letter-ink:${r.ink};--letter-halo:${luminance(r.ink) > 0.55 ? "0 0 .06em #16121f, 0 0 .1em #16121f, 0 .04em .12em rgba(22, 18, 31, .8)" : "none"}}`;
            root.dataset.ink = r.ink;
        } else delete root.dataset.ink;
        // a dark board has light letters: with no highlight chosen its own are darkened to suit (a chosen one already has
        // a dark version in dark mode, see forHighlight)
        if (c && luminance(c.cell) < 0.35 && !h) css += `html[data-finish] ${BOARD}{--sel:${mix(c.cell, "#ffc83a", 0.52)};--word:${mix(mix(c.cell, "#ffffff", 0.17), "#ffc83a", 0.05)}}`;
        // a light painted board: the word is lit, so it stands out of the picture
        else if (c && c.mat && !h) css += `html[data-finish] ${BOARD}{--sel:#ffd54a;--word:${mix(mix(c.cell, "#ffffff", 0.78), "#ffd54a", 0.16)}}`;
        if (styleEl.textContent !== css) styleEl.textContent = css;
        if (typeof WinStage !== "undefined") WinStage.warm(ITEMS[equipped("effect")]);      // (its pictures, ready before the win)
        liven();
        wear();
    }
    // ---- living boards: the moving layer over the board's squares, under its letters (living-boards.css) ----
    let watching = false;
    function liveLayer(motion) {
        return U.el("div", { class: "board-live bv-" + motion, "aria-hidden": "true" }, U.el("i", { class: "a" }), U.el("i", { class: "b" }), U.el("i", { class: "c" }));
    }
    // the painting a plain board is made of, in its pieces, or with a light over it. A light board in dark mode wears it fainter
    // drawn in dark ink on a light board: in dark mode the same drawing is in light ink
    const NIGHT = ["ink", "navy", "newsprint", "pocket-console", "stone", "pine", "olive", "grass"];
    // paintings with a bright subject: in dark mode the same painting in deep colours, worn in full
    const BRIGHT = ["pearl", "moonstone", "platinum", "chrome", "rose-gold", "rose-quartz", "cherry-blossom", "cotton-candy", "tanzanite"];
    function matLayer(x) {
        const layer = liveLayer("mat");
        const pale = isDark() && luminance(x.cell) >= 0.35, deep = isDark() || luminance(x.cell) < 0.35, how = x.moves.split(" "), faint = BRIGHT.includes(x.mat) ? 1 : 0.44;
        layer.style.setProperty("--k-a", String(faint));
        const night = isDark() && (NIGHT.includes(x.mat) || BRIGHT.includes(x.mat)) ? "-n" : "";
        const wear = (s, file) => { layer.dataset[s] = `/img/bd/${file}.webp?${ART.bd}`; layer.style.setProperty("--tile-" + s, `url("/img/bd/s/${file}.webp?${ART.bd}")`); };
        wear("a", x.mat + night);
        for (const w of how) if (!w.includes(":")) layer.classList.add("go-" + w);
        how.filter(w => w.includes(":")).map(w => w.split(":")).forEach(([way, what], i) => {
            const s = "bc"[i], own = what === "own";
            layer.classList.add(s + "-" + way);
            wear(s, own ? x.mat + "-" + s + night : "mv-" + what + (deep && what === "shade" ? "_n" : ""));
            layer.style.setProperty("--k-" + s, String(own ? (pale ? faint : 1) : deep ? 0.5 : 1));
        });
        layer.classList.toggle("dim", pale);
        return layer;
    }
    // the little boards move while they're on the screen; one that scrolls in starts once the scrolling stops,
    // two at a time (all at once is a long pause)
    const waiting = new Set<any>(); let settle: any = 0;
    function startSome() {
        let n = 0;
        for (const box of waiting) { box.classList.add("seen"); waiting.delete(box); if (++n === 2) break; }
        if (waiting.size) settle = setTimeout(startSome, 50);
    }
    function startSoon() { clearTimeout(settle); settle = setTimeout(startSome, 160); }
    const onScreen = typeof IntersectionObserver === "function" ? new IntersectionObserver(list => {
        for (const e of list) {
            if (e.isIntersecting) waiting.add(e.target);
            else { waiting.delete(e.target); e.target.classList.remove("seen"); }
        }
        if (waiting.size) startSoon();
    }) : null;
    if (onScreen) document.addEventListener("scroll", () => { if (waiting.size) startSoon(); }, { capture: true, passive: true });
    function onSight(box) { if (onScreen) onScreen.observe(box); else box.classList.add("seen"); }
    // a full-size board shows the small painting (the Collection has it already) until the sharp one is here. One that
    // doesn't arrive is asked for again: a stylesheet never would, and the board would stay soft until the next visit
    const arrived = new Set<string>();
    function sharpen(layer: any) {
        for (const s of ["a", "b", "c"]) {
            const at: string = layer.dataset[s];
            if (!at) continue;
            const put = () => { arrived.add(at); layer.style.setProperty("--mat-" + s, `url("${at}")`); };
            if (arrived.has(at)) { put(); continue; }
            const ask = (left: any) => {
                const pic: any = new Image();
                pic.onload = () => (pic.decode ? pic.decode().catch(() => {}).then(put) : put());
                pic.onerror = () => { if (left) setTimeout(() => ask(left - 1), 1500); };
                pic.src = at;
            };
            ask(3);
        }
    }
    // what lies on a board of this colour (null: nothing does)
    function boardLayer(x) {
        const layer = x && x.mat ? matLayer(x) : x && x.live ? liveLayer(x.live) : null;
        if (layer) layer.dataset.of = x.id + (layer.classList.contains("dim") ? " dim" : layer.classList.contains("deep") ? " deep" : "");
        return layer;
    }
    function liven() {
        const board = typeof document !== "undefined" && document.getElementById("board");
        if (!board) return;
        const next = boardLayer(ITEMS[equipped("colour")]);
        let layer = null;
        for (const el of board.children) if (el.classList.contains("board-live")) layer = el;
        if (layer && (!next || layer.dataset.of !== next.dataset.of)) { layer.remove(); layer = null; }
        if (next && !layer && board.children.length) { board.append(next); sharpen(next); }
        // a new puzzle empties the board: lay it down again
        if (!watching && typeof MutationObserver !== "undefined") { watching = true; new MutationObserver(liven).observe(board, { childList: true }); }
    }
    // it feels what happens on the board
    function stir(cls, ms?) {
        const layer = typeof document !== "undefined" && document.querySelector("#board > .board-live");
        if (!layer) return;
        layer.classList.remove("surge");
        if (cls === "surge") void (layer as any).offsetWidth;
        layer.classList.add(cls);
        if (ms) setTimeout(() => layer.classList.remove(cls), ms);
    }
    Bus.on("word", info => { if (!info || info.right) stir("surge", 950); });
    Bus.on("win", () => stir("won"));
    function equip(kind, id) {
        const r = store();
        if (id && !owns(id)) return;
        if (!KIND[kind]) return;
        r[KIND[kind].field] = id || "";
        save(r);
        apply();
    }
    // your letter colour, chosen with the highlights ("" puts the font's own back)
    function setInk(hex) {
        const r = store();
        r.ink = hex;
        save(r);
        apply();
    }
    const INKS = [["#16121f", "Black"], ["#ffffff", "White"], ["#17357a", "Navy"], ["#b3101f", "Red"], ["#0f6a38", "Green"], ["#5a24b0", "Purple"], ["#a84300", "Orange"], ["#b01c66", "Pink"], ["#ffd23f", "Yellow"]];
    // your icon on your banner, in the account card beside the top bar (the game's logo until you choose)
    let logo = null, worn = null;
    function wear() {
        const card = document.getElementById("account-btn");
        if (!card) return;
        const i = ITEMS[equipped("icon")], b = ITEMS[equipped("banner")], key = [i, b].map(x => (x ? x.id + (secret(x) ? "?" : "") : "")).join("|");
        if (key === worn) return;
        worn = key;
        const face = card.querySelector(".me-icon"), back = card.querySelector(".me-banner");
        if (!logo) logo = face.innerHTML;
        if (i) face.replaceChildren(Cosmetics.icon(i, { live: true })); else face.innerHTML = logo;
        face.classList.toggle("worn", !!i);
        back.replaceChildren(...(b ? [Cosmetics.banner(b, { live: true })] : []));
        document.dispatchEvent(new CustomEvent("schmoll:look"));
    }
    // what you're wearing, as elements: null for a kind you haven't chosen
    const look = () => ({ icon: ITEMS[equipped("icon")] || null, banner: ITEMS[equipped("banner")] || null });
    // while a preview is open, what it shows is worn over your own (never saved; null puts yours back)
    let trying: Record<string, string> | null = null;
    function rehearse(looks: Record<string, string> | null) { trying = looks; apply(); }
    const equipped = kind => { if (trying && kind in trying) return trying[kind]; const id = KIND[kind] ? store()[KIND[kind].field] : ""; return id && owns(id) ? id : ""; };
    // a rocket that climbs to a burst and gets there as it goes off
    function lift(b, at, height) {
        const T = 0.55, G = 500;
        FX.burst({ shape: "meteor", colors: [b.colors[1]], n: 2, even: true, angle: -Math.PI / 2, spread: 0, speed: height / T + G * T / 2, gravity: G, drag: 0, life: T, fade: false, size: 6,
            x: at.x, y: at.y + height, over: true, delay: Math.max(0, (b.delay || 0) - T) });
    }
    // the win effect and the typing trail, played (game.js's "win" and "type")
    function fire(list, x, y, width) {
        for (const b of list) {
            const at = { x: x + (b.at ? b.at[0] * width : 0), y: y + (b.at ? b.at[1] * width : 0) };
            if (b.lift) lift(b, at, b.lift * width);
            if (!b.ring) { FX.burst({ ...b, ...at, over: true, delay: b.delay || 0 }); continue; }
            const ring = () => FX.ring({ ...b, ...at });
            if (b.delay) setTimeout(ring, b.delay * 1000); else ring();
        }
    }
    function playEffect(item, x, y, width = 420) { if (item && typeof FX !== "undefined") fire(item.bursts, x, y, width); }
    const playTrail = (item, x, y) => { if (item && typeof FX !== "undefined") fire([].concat(item.burst), x, y, 60); };
    // a trail at a square: an acted one performs there (trail-acts.js), the rest puff out of it
    function trailAt(item, cell, letter) {
        if (!item || !cell) return;
        if (item.act) TrailActs.run(item.act, cell, letter); else (playTrail as any)(item, ...center(cell));
    }
    function center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    // the win effect worn, going off over a solved board
    function winAt(board) {
        const e = ITEMS[equipped("effect")];
        if (!e || !board) return;
        if (!board.isConnected) return;
        if (e.show) BoardShows.run(board, e.show);
        if (typeof WinStage !== "undefined" && WinStage.play(e, board)) return;
        (playEffect as any)(e, ...center(board), U.clamp(board.getBoundingClientRect().width, 320, 760));
    }
    Bus.on("win", () => { const board = document.getElementById("board"); if (board) setTimeout(() => { if (!document.querySelector(".results")) winAt(board); }, 350); });      // (not over the results, if the win was skipped)
    Bus.on("type", ({ row, col, letter }) => {
        restLights();
        const t = ITEMS[equipped("trail")];
        if (t && typeof Game !== "undefined" && !U.rushing()) trailAt(t, Game.cellEl(row, col), letter);
    });
    function buy(id) {
        const x = ITEMS[id], price = x && PRICE[x.rarity];
        if (!x || !price || owns(id) || typeof Campaign === "undefined" || !Campaign.spendCoins(price)) return false;
        give(id);
        return true;
    }

    // ---- dark and light: every board colour and highlight has a version for each mode ----
    // The game's mode is the page's data-theme. A colour made for the other mode is turned into this one's: a light board
    // becomes a deep one tinted with its own lines' colour, a dark board a pale one, and a highlight is deepened in dark mode.
    const isDark = () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";
    function forMode(c, dark) {
        const night = luminance(c.cell) < 0.35;
        if (c.live || night) return c;               // (a living board, or one painted dark, is a scene: it stays as it is)
        if (dark) {
            const cell = mix("#14141a", c.grid, 0.16);
            return { ...c, cell, grid: mix(cell, "#ffffff", 0.2), ink: mix("#f3efe6", c.grid, 0.12) };
        }
        return { ...c, cell: mix(c.cell, c.grid, luminance(c.grid) < 0.25 ? 0.06 : 0.17) };       // (its squares take some of its own colour)
    }
    function forHighlight(h, dark) {
        return dark ? { ...h, sel: mix(h.sel, "#0b0b10", 0.55), word: mix(h.word, "#0b0b10", 0.72) } : h;
    }

    // ---- small colour helpers ----
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    function mix(a, b, t) { const pa = rgb(a), pb = rgb(b); return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
    function luminance(h) { const [r, g, b] = rgb(h).map(v => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

    // ---- the pictures ----
    // a board colour: a little 3x3 board with a black square and three letters
    // (over: only its letters, to lie on top of a painted one)
    function colourPreview(c, over = false) {
        const block = mix(c.grid, "#000000", luminance(c.cell) < 0.35 ? 0.5 : 0.35);
        const cells = ["C", "A", "T", "", "#", "O", "", "", "P"].map((ch, i) => ch === "#"
            ? (over ? "" : `<rect x="${3 + (i % 3) * 19}" y="${3 + Math.floor(i / 3) * 19}" width="17" height="17" rx="2.5" fill="${block}"/>`)
            : (over ? "" : `<rect x="${3 + (i % 3) * 19}" y="${3 + Math.floor(i / 3) * 19}" width="17" height="17" rx="2.5" fill="${c.cell}"/>`) + (ch ? `<text x="${11.5 + (i % 3) * 19}" y="${16.5 + Math.floor(i / 3) * 19}" text-anchor="middle" font-size="11" font-weight="800" fill="${c.ink}">${ch}</text>` : ""));
        return `<svg viewBox="0 0 62 62" aria-hidden="true">${over ? "" : `<rect width="62" height="62" rx="6" fill="${c.grid}"/>`}${cells.join("")}</svg>`;
    }
    function lettersPreview(l) {
        const box = U.el("span", { class: "cl-letters", "aria-hidden": "true" }, U.el("span", { text: "Ab" }));
        if (l) Object.assign(box.style, { fontFamily: l.font, fontWeight: l.weight, fontSize: `calc(2.2rem * ${l.scale})` });
        if (l && l.fx) box.firstChild.className = "lfx lfx-" + l.fx;
        return box;
    }
    // the shapes on an acted trail's badge
    const SHAPE = {
        rect: c => `<rect x="-5" y="-2.5" width="10" height="5" rx="1" fill="${c}"/>`,
        pixel: c => `<rect x="-3.5" y="-3.5" width="7" height="7" fill="${c}"/>`,
        star: c => `<path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="${c}"/>`,
        spark: c => `<path d="M-6 0 L6 0" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><circle cx="6" r="1.6" fill="#fff"/>`,
        bubble: c => `<circle r="4.5" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="-1.6" cy="-1.6" r="1" fill="#fff"/>`,
        petal: c => `<ellipse rx="3" ry="5.5" fill="${c}"/>`,
        leaf: c => `<path d="M0 -6 Q5 0 0 6 Q-5 0 0 -6Z" fill="${c}"/><path d="M0 -5 V5" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`,
        flake: c => `<path d="M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
        circle: c => `<circle r="3.4" fill="${c}"/>`,
        acorn: c => `<ellipse cy="1.5" rx="3.6" ry="4.4" fill="${c}"/><path d="M-4.4 -1 Q0 -7 4.4 -1Z" fill="#6a4420"/>`,
        heart: c => `<path d="M0 5 C-7 0 -5 -6 0 -2.5 C5 -6 7 0 0 5Z" fill="${c}"/>`,
        note: c => `<path d="M1 -6 V3" stroke="${c}" stroke-width="1.8"/><ellipse cx="-1.2" cy="3.6" rx="2.6" ry="2" fill="${c}"/><path d="M1 -6 Q5 -5 4 -2" fill="none" stroke="${c}" stroke-width="1.6"/>`
    };
    // the particle drawn for one bit: its shape, or the icon it throws
    function bitArt(b, color, i) {
        if (b.shape !== "text") return (SHAPE[b.shape] || SHAPE.circle)(color);
        const text = [].concat(b.text)[i % [].concat(b.text).length];
        if (text === "♥") return SHAPE.heart(color);
        if (/[♪♫♬]/.test(text)) return SHAPE.note(color);
        return Glyph.has(text) ? Glyph.svg(text).replace("<svg ", '<svg x="-7.5" y="-7.5" width="15" height="15" ') : SHAPE.circle(color);
    }
    // a win effect or a typing trail: a picture of it going off (img/fx, one each), and for a trail the square it comes from
    function burstPreview(x) {
        const middle = x.kind === "trail" ? `<svg viewBox="0 0 62 62"><rect x="22" y="23.2" width="18" height="18" rx="3" fill="#0b0816" opacity=".35"/><rect x="22" y="22" width="18" height="18" rx="3" fill="#fffdf6"/><text x="31" y="35.5" text-anchor="middle" font-size="11" font-weight="800" fill="#2b2233">A</text></svg>` : "";
        return U.el("span", { class: "cl-burst shot", "aria-hidden": "true", html: middle, style: { "background-image": `url("/img/fx/${x.id}.webp?${ART.fx}")` } });
    }
    // an acted trail: a square with what comes out of it (press it, or point at it, to watch). The acts that throw
    // no icon are drawn round the square instead
    const shard = (x, y, turn) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M-6 -4 L6 -2 L-1 7Z" fill="#fffdf6"/>`;
    const AROUND = {
        ghost: `<g fill="none" stroke="#c8d8ff" font-size="20" font-weight="900" text-anchor="middle"><text x="7" y="-5" stroke-width="1.2" opacity=".9">A</text><text x="14" y="-13" stroke-width=".8" opacity=".45">A</text></g>`,
        stamp: `<g fill="none" stroke-width="2"><rect x="-17" y="-17" width="34" height="34" rx="6" stroke="#ff5a9a"/><rect x="-23" y="-23" width="46" height="46" rx="8" stroke="#ffb81a" transform="rotate(13)"/><rect x="-26" y="-26" width="52" height="52" rx="9" stroke="#3aa0ff" opacity=".6" transform="rotate(-9)"/></g>`,
        nudge: `<g fill="none" stroke="#7ae0ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M-5 -21 L0 -26 L5 -21 M21 -5 L26 0 L21 5 M-5 21 L0 26 L5 21 M-21 -5 L-26 0 L-21 5"/></g>`,
        shatter: shard(-19, -17, 20) + shard(19, -19, 115) + shard(-20, 18, 250) + shard(20, 19, -40)
    };
    function actPreview(x) {
        if (AROUND[x.act]) {
            const art = U.el("span", { class: "ta-around" });
            art.innerHTML = `<svg viewBox="-31 -31 62 62">${AROUND[x.act]}</svg>`;
            return U.el("span", { class: "cl-burst ta-view ta-mid", "aria-hidden": "true" }, art, U.el("span", { class: "ta-cell", text: "A" }));
        }
        const part = [].concat(x.burst)[0], text = [].concat(part.text || [])[0];
        const badge = U.el("span", { class: "ta-badge" });
        badge.innerHTML = `<svg viewBox="-8 -8 16 16">${bitArt(part, part.shape === "text" ? "#ffffff" : part.colors[0], 0)}</svg>`;
        return U.el("span", { class: "cl-burst ta-view" + (text ? " ta-icon" : ""), "aria-hidden": "true" }, U.el("span", { class: "ta-cell", text: "A" }), badge);
    }
    // the highlights that draw over a square need real squares to draw on
    const DRAWN = ["rainbow", "aurora", "pulse", "fire", "breathe", "stripes", "disco", "twinkle", "lava", "sweep", "holo", "beat", "sunset", "ants", "brackets", "sonar", "chevrons", "scan", "fizz", "tide", "radar", "comet", "target", "zapline", "fall", "leaf", "rise", "cross", "film"];
    function drawnPreview(h) {
        const box = U.el("span", { class: "cl-board hl-live hlfx-" + h.fx + (framed(h) ? " hlr-" + h.rarity : "") + (h.name === "Electric" ? " hl-bolt" : "") + (h.reel ? " hl-reel" : ""), "aria-hidden": "true", style: { "--sel": h.sel, "--word": h.word, ...(h.pic ? { "--pic": h.pic, "--still": h.still, "--t": h.secs } : {}), color: store().ink || "" } },
            ...Array.from({ length: 9 }, (_, i) => U.el("span", { class: "hc" + (i === 4 ? " sel" : i === 3 || i === 5 ? " word" : ""), text: i === 4 ? "A" : "", style: { "--c": i % 3 + 1, "--r": 2 } })));
        if (h.pic) setTimeout(() => { if (box.closest(".bx-prize")) ready(box); }, 0);
        return box;
    }
    // a tile's moving pictures are fetched when it's pointed at, and it starts once they're here
    function ready(box: any) {
        if (!box || box.classList.contains("go") || !box.style.getPropertyValue("--still")) return;
        const urls = [...box.style.getPropertyValue("--pic").matchAll(/url\("([^"]+)"\)/g)].map(m => m[1]);
        Promise.all(urls.map(u => { const im = new Image(); im.src = u; return im.decode(); })).then(() => box.classList.add("go"), () => {});
    }
    for (const on of ["pointerover", "focusin"]) document.addEventListener(on, (e: any) => { const tile = e.target.closest && e.target.closest(".cl-tile"); if (tile) ready(tile.querySelector(".hl-live")); }, { passive: true });
    // a highlight: a little board with the word and the square you're on lit
    function highlightPreview(h) {
        const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => {
            const fill = i === 4 ? h.sel : i === 3 || i === 5 ? h.word : "#ffffff";
            return `<rect${i === 4 ? ' class="hl-sel"' : i === 3 || i === 5 ? ' class="hl-word"' : ""} x="${3 + (i % 3) * 19}" y="${3 + Math.floor(i / 3) * 19}" width="17" height="17" rx="2.5" fill="${fill}"/>`;
        });
        return `<svg viewBox="0 0 62 62" aria-hidden="true"><rect width="62" height="62" rx="6" fill="#3a3448"/>${cells.join("")}<text x="31" y="36" text-anchor="middle" font-size="11" font-weight="800" fill="${store().ink || "#2b2233"}">A</text></svg>`;
    }
    function preview(x) {
        if (x.kind === "colour") {
            const c = forMode(x, isDark()), box = U.el("span", { class: "cl-board live-board", html: colourPreview(c) });
            box.append(boardLayer(x), U.el("span", { class: "cl-over", html: colourPreview(c, true) }));
            onSight(box);
            return box;
        }
        if (x.kind === "letters") return lettersPreview(x);
        if (x.show) return U.el("span", { class: "cl-burst bs", "aria-hidden": "true" }, BoardShows.mini(x.show));
        if (x.act) return actPreview(x);
        if (x.kind === "effect" || x.kind === "trail") return burstPreview(x);
        if (x.kind === "highlight" && DRAWN.includes(x.fx)) return drawnPreview(x);
        if (x.kind === "highlight") return U.el("span", { class: "cl-board" + (x.fx ? " hlfx-" + x.fx : ""), html: highlightPreview(x) });
        if (x.kind === "icon") return U.el("span", { class: "cl-icon", "aria-hidden": "true" }, Cosmetics.icon(x));
        if (x.kind === "banner") return U.el("span", { class: "cl-banner", "aria-hidden": "true" }, Cosmetics.banner(x));
        return null;
    }
    const DEFAULT_PICTURE = {
        icon: () => U.el("span", { class: "cl-icon none", "aria-hidden": "true" }, U.el("span", { class: "logo-mark" }, U.el("i", { text: "S" }), U.el("i", { text: "C" }), U.el("i", { class: "b" }), U.el("i", { text: "R" }))),
        banner: () => U.el("span", { class: "cl-banner none", "aria-hidden": "true" }),
        colour: () => U.el("span", { class: "cl-world", "aria-hidden": "true", html: colourPreview({ cell: "#ffffff", grid: "#c8ccd4", ink: "#2b2233" }) }),
        letters: () => lettersPreview(null),
        effect: () => U.el("span", { class: "cl-burst none", "aria-hidden": "true" }, U.el("b", { text: "None" })),
        trail: () => U.el("span", { class: "cl-burst none trail", "aria-hidden": "true" }, U.el("b", { text: "None" })),
        highlight: () => U.el("span", { class: "cl-world", "aria-hidden": "true", html: highlightPreview({ sel: "#ffd54a", word: "#fff2a8" }) })
    };

    // ---- a full-screen preview (features/collection/see.ts puts its own in) ----
    const see = { open: (id: string, ids?: string[], changed?: () => void) => {} };

    // ---- the menu ----
    let tab = "colour", show = "All", rarity = "All", layer = null, drawn = 0;
    function open(which = "colour") {
        tab = which;
        if (layer) layer.remove();
        layer = U.el("div", { class: "results in coll-layer", role: "dialog", "aria-modal": "true", "aria-label": "Collection" });
        const close = () => { if (!layer) return; layer.remove(); layer = null; document.removeEventListener("keydown", onKey, true); Bus.emit("collection"); };
        const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
        document.addEventListener("keydown", onKey, true);
        layer.addEventListener("pointerdown", e => { if (e.target === layer) close(); });
        const card = U.el("div", { class: "coll-card" });
        layer.appendChild(card);
        document.getElementById("overlay").appendChild(layer);
        const draw = () => {
            const coins = typeof Campaign !== "undefined" ? Campaign.coins : 0;
            const head = U.el("header", { class: "coll-head" },
                U.el("h2", { text: "Collection" }),
                U.el("span", { class: "coll-coins", title: "Coins: earned in the campaign and the quests" }, U.icon("coin"), U.el("b", { text: String(coins) })),
                U.el("button", { type: "button", class: "coll-close", "aria-label": "Close", onclick: close }, U.icon("close")));
            const tabs = U.el("div", { class: "coll-tabs", role: "tablist" },
                ...Object.entries(KIND).map(([k, info]) => U.el("button", { type: "button", role: "tab", "aria-selected": String(tab === k), class: tab === k ? "on" : "", onclick: () => { Sound.play("select"); tab = k; draw(); } },
                    U.el("b", { text: info.tab }), U.el("small", { text: `${shown(info.list).filter(x => owns(x.id)).length} of ${shown(info.list).length}` }))));
            // the list (common first, legendary last), All / Owned on top, and down the right side a button for each rarity
            const all = shown(KIND[tab].list);
            const byRarity = list => (show === "Owned" ? list.filter(x => owns(x.id)) : list).filter(x => rarity === "All" || x.rarity === rarity);
            const main = U.el("div", { class: "coll-main" });
            main.appendChild(U.el("div", { class: "coll-filters" }, ...["All", "Owned"].map(f =>
                U.el("button", { type: "button", class: "coll-chip" + (show === f ? " on" : ""), "aria-pressed": String(show === f), text: f, onclick: () => { Sound.play("select"); show = f; draw(); } }))));
            if (tab === "highlight" || tab === "letters") main.appendChild(inkPicker(draw));
            const list = byRarity(all), on = equipped(tab);
            // the tiles come in time slices (a tab can hold a hundred pictures: all at once was a half-second freeze)
            const grid = U.el("div", { class: "coll-grid " + tab },
                rarity === "All" && show === "All" ? tile({ id: "", name: tab === "effect" || tab === "trail" ? "None" : tab === "icon" || tab === "banner" ? "The Logo" : "World's Own", rarity: "" }, DEFAULT_PICTURE[tab](), on === "", true, tab) : null);
            main.appendChild(grid);
            const queue = list.slice(), mine = ++drawn;
            const fill = () => {
                if (mine !== drawn || !layer) return;
                const start = performance.now();
                do { const x = queue.shift(); grid.append(tile(x, preview(x), on === x.id, owns(x.id), tab)); } while (queue.length && performance.now() - start < 6);
                if (queue.length) requestAnimationFrame(fill);
            };
            if (queue.length) fill();
            if (!list.length) main.appendChild(U.el("p", { class: "coll-empty", text: "Nothing here yet." }));
            const rail = U.el("nav", { class: "coll-rail", "aria-label": "Rarity" }, ...["All", ...RARITIES].map(r => {
                const of = r === "All" ? all : all.filter(x => x.rarity === r), n = of.length, have = of.filter(x => owns(x.id)).length;
                return U.el("button", { type: "button", class: "coll-rarity" + (rarity === r ? " on" : ""), "aria-pressed": String(rarity === r), style: RARITY_COLOR[r] ? { "--rc": RARITY_COLOR[r] } : {},
                    onclick: () => { Sound.play("select"); rarity = r; draw(); } },
                    U.el("b", { text: RARITY_NAME[r] || r }), U.el("small", { text: `${have} of ${n}` }));
            }));
            card.replaceChildren(head, tabs, U.el("div", { class: "coll-body" }, main, rail));
        };
        function inkPicker(redraw) {
            const now = store().ink.toLowerCase();
            const choose = hex => { Sound.play("select"); setInk(hex); redraw(); };
            const swatch = (hex, name) => U.el("button", { type: "button", class: "ink-swatch" + (now === hex ? " on" : "") + (hex ? "" : " auto"), "aria-pressed": String(now === hex), title: name, "aria-label": name,
                style: hex ? { "--ink-c": hex } : {}, text: hex ? "A" : "Font's Own", onclick: () => choose(hex) });
            const mine = now && !INKS.some(([hex]) => hex === now);
            const any = U.el("input", { type: "color", class: "ink-any", value: now || "#16121f", "aria-label": "Any color" });
            any.addEventListener("change", () => choose(any.value));
            return U.el("div", { class: "ink-row", role: "group", "aria-label": "Letter color" }, U.el("b", { text: "Letter Color" }), swatch("", "Font's Own"),
                ...INKS.map(([hex, name]) => swatch(hex, name)), U.el("label", { class: "ink-custom" + (mine ? " on" : ""), title: "Any Color" }, any, U.el("span", { text: "Any" })));
        }
        function tile(x, picture, on, have, kind) {
            const price = PRICE[x.rarity];
            const action = on ? U.el("span", { class: "cl-state on", text: "In Use" })
                : have ? U.el("button", { type: "button", class: "btn small", text: "Use", onclick: () => { Sound.play("select"); equip(kind, x.id); draw(); } })
                : price ? U.el("button", { type: "button", class: "btn small buy", onclick: () => {
                    if (buy(x.id)) { Sound.play("coin"); equip(kind, x.id); draw(); } else { Sound.play("wrong"); FX.toast({ icon: "🪙", kicker: "COLLECTION", title: "Not Enough Coins", text: `${x.name} costs ${price}. Earn coins in the campaign and the quests.`, ms: 2600 }); }
                } }, U.icon("coin"), " " + price)
                : U.el("span", { class: "cl-state", text: "From Boxes" });
            // a win effect or a trail plays when its picture is pressed
            if (x.id && (kind === "effect" || kind === "trail")) {
                picture = U.el("button", { type: "button", class: "cl-play", title: "See it", "aria-label": `See ${x.name}` }, picture);
                picture.addEventListener("click", () => {
                    const [cx, cy] = center(picture);
                    if (x.act) TrailActs.run(x.act, picture.querySelector(".ta-cell"), "A");
                    else if (kind === "effect") { if (typeof WinStage === "undefined" || !WinStage.play(x)) playEffect(x, cx, cy); }
                    else for (let i = 0; i < 3; i++) setTimeout(() => playTrail(x, cx, cy), i * 120);
                    if (x.show) BoardShows.run(picture.querySelector(".bs-mini"), x.show);
                });
                // a show rehearses on its little board when pointed at
                if (x.show) picture.addEventListener("pointerenter", () => BoardShows.run(picture.querySelector(".bs-mini"), x.show));
                if (x.act) picture.addEventListener("pointerenter", () => TrailActs.run(x.act, picture.querySelector(".ta-cell"), "A"));
            }
            // an icon or a banner shows off when its picture is pressed, and watches the pointer
            if (x.id && (kind === "icon" || kind === "banner")) {
                picture = U.el("button", { type: "button", class: "cl-play look", title: x.boss ? "Press for its attack" : x.mate ? "Press for its trick" : "Press it", "aria-label": `See ${x.name} move` }, picture);
                const host = picture;
                host.addEventListener("click", () => Cosmetics.burst(host.querySelector(".pi, .bn")));
                Cosmetics.follow(host);
            }
            return U.el("div", { class: "cl-tile" + (on ? " on" : "") + (have ? "" : " locked") + (x.rarity ? " r-" + x.rarity : ""), style: x.rarity ? { "--rc": RARITY_COLOR[x.rarity] } : {} },
                picture,
                U.el("span", { class: "cl-name" }, U.el("b", { text: x.name }), x.rarity ? U.el("small", { text: RARITY_NAME[x.rarity] }) : U.el("small", { text: "Default" })),
                U.el("span", { class: "cl-acts" }, x.id ? U.el("button", { type: "button", class: "btn small cl-see", text: "Preview", "aria-label": `Preview ${x.name}`, onclick: () => { Sound.play("select"); see.open(x.id); } }) : null, action));
        }
        draw();
        const first = card.querySelector(".coll-close");
        if (first) first.focus({ preventScroll: true });
    }

    apply();
    // the game's dark or light mode changing (or a world with its own mode): dress again
    if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    // the campaign (and which secret worlds and Unlock All it knows of) loads after this: dress again once it has
    if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("DOMContentLoaded", apply);
    return { ICONS, BANNERS, look, COLOURS, LETTERS, EFFECTS, TRAILS, HIGHLIGHTS, HERO, ITEMS, KIND, FAMILIES, RARITIES, RARITY_NAME, RARITY_COLOR, owns, give, equip, equipped, setInk, apply, open, store, save, unowned,
        colourPreview, lettersPreview, preview, see, rehearse, liveLayer, boardLayer, trailAt, winAt, nameOf, playEffect, playTrail, PRICE, followLights: follow, sharpen, everything: EVERYTHING };
}
