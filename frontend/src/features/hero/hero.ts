// The player's own hero. Drawn like the bosses (bosses.js): an SVG character on a 240 x 240 canvas,
// ink outlines, gradients, and the same animated parts (bz-float, bz-eyes, bz-sway), built from parts you pick.
//
//   Hero.svg(look, cls, { still })   an <svg> of the hero (each copy gets its own gradient ids)
//   Hero.inner(look, { still })      the same without the <svg> wrapper, to place inside another SVG (the map)
//   Hero.maker({ look, first, beaten })  the editor: resolves with the new look (or null if it was closed); beaten =
//                                    the bosses you've beaten (each one's hat, outfit and item are yours to pick)
//   Hero.giftNames(world)            the names of the parts that world's boss gives (a hat, an outfit, an item, a plush)
//   Hero.random()                    a random look; Hero.fix(look) fills in anything missing
//
// look = { name, body, color, eyes, mouth, face, top, topColor, outfit, outfitColor, item, shirt, shirtColor, pants, pantsColor }
// (numbers pick a part; the shirt and pants are only worn by the plush bodies, which bosses give)
// New parts are only ever added at the END of a list, so a saved hero keeps the parts it was made with.
export interface Look {
    name: string; body: number; color: string; eyes: number; mouth: number; face: number; top: number; topColor: string;
    outfit: number; outfitColor: string; item: number; shirt: number; shirtColor: string; pants: number; pantsColor: string;
}
type PartKey = "body" | "eyes" | "mouth" | "face" | "top" | "outfit" | "item" | "shirt" | "pants";
type GiftKey = "top" | "outfit" | "item";
type ColourKey = "color" | "topColor" | "outfitColor" | "shirtColor" | "pantsColor";
/** A body: its outline, where the head's top, eyes and mouth sit, its half-widths, and a fruit's own colour and extras. */
export interface Shape {
    d: string; top: number; eyeY: number; mouthY: number; w: number; hw: number; bw?: number; fruit?: string; deco?: () => string;
    /** A plush: its own face, things behind it (ears, wings), legs and fin colours, where its arms join, and where clothes sit. */
    own?: () => string; back?: () => string; legs?: string; fin?: string; armY?: number; neck?: number; nw?: number; shirtY?: number; waist?: number; bib?: number;
}
type Top = (t: number, c: string, S: Shape) => string;
type Outfit = { back?: (c: string, S: Shape) => string; front?: (c: string, S: Shape) => string };
type Item = () => string;
export interface HeroOptions { still?: boolean }

export const hero = (() => {
    const INK = "#2b2233";
    let counter = 0;
    const st = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const f1 = (v: number) => (Math.round(v * 10) / 10).toString();

    // ---- the parts you can pick ----
    const COLORS = ["#ffb84d", "#ff7f98", "#7fd1ff", "#8be38b", "#c49bff", "#ffd84d", "#ff8a5c", "#5fd4c4", "#f5efe3", "#a6b3c6", "#d6a77a", "#7b8cff",
        "#ffcf9e", "#b07a52", "#7a5236", "#ff5f5f", "#3fa66b", "#e0e0ff", "#2f6fb5", "#6b4fa0", "#b8f0a0"];
    const ACCENTS = ["#e5484d", "#ff9f1c", "#ffd23f", "#3fbf5f", "#2f8fe0", "#7a4fd6", "#ff6fb5", "#ffffff", "#5a5f6e", "#2b2233",
        "#7a4a2a", "#f2c56b", "#c8572a", "#00a6a6", "#9be15d", "#ff4d94", "#8b5cf6"];
    // (fruit bodies wear their own colours, so the Colour row hides for them)
    const BODIES = ["Round", "Bean", "Block", "Pear", "Tall", "Blob", "Strawberry", "Watermelon Slice", "Apple", "Orange", "Lemon", "Peach"];
    const EYES = ["Dots", "Big", "Happy", "Starry", "Glasses", "Sleepy", "Wink", "Shades", "Determined", "Hearts", "Dizzy", "One Eye"];
    const MOUTHS = ["Smile", "Grin", "Surprised", "Cheeky", "Cat", "Fangs", "Tongue", "Big Smile", "Whistle", "Flat", "Buck Teeth", "Worried", "Zigzag"];
    const FACES = ["Blush", "Nothing", "Freckles", "Mustache", "Bandage", "Star Cheeks", "Whiskers", "Sweat Drop", "Face Paint"];
    const TOPS = ["Nothing", "Tuft", "Beanie", "Cap", "Crown", "Bow", "Wizard Hat", "Headphones", "Sprout", "Spiky", "Top Hat", "Pirate Hat", "Flower", "Horns", "Halo", "Bandana", "Cowboy Hat", "Chef Hat", "Viking Helmet",
        // the bosses' gifts (GIFT below)
        "Pencil Crown", "Thistle Crown", "Acorn Cap", "Gumdrop Crown", "Octopus Hat", "Fur Hat", "Storm Cloud", "Aviator Cap", "Pharaoh Headdress", "Jester Hat", "Pixel Crown", "Candle Crown", "Antenna", "Flame Crown", "Space Helmet", "Cursed Halo",
        "Squirrel Ears", "Coral Crown", "Sand Goggles", "Miner's Helmet",
        // won from quest boxes (QUEST_PARTS below)
        "Laurel Wreath", "Explorer Hat",
        // Supercharged Glitch's gift (REMIX_GIFT below)
        "Surge Spikes"];
    const OUTFITS = ["Nothing", "Scarf", "Cape", "Bow Tie", "Backpack", "Medal", "Belt", "Wings", "Overalls", "Necklace", "Tie", "Apron", "Sash",
        "Paper Ruff", "Vine Sash", "Leaf Scarf", "Candy Sash", "Life Ring", "Fur Collar", "Raincoat", "Jetpack", "Broad Collar", "Striped Vest", "Pixel Armor", "Ghost Shroud", "Robo Armor", "Scale Armor", "Planet Ring", "Fallen Wings",
        "Fluffy Tail", "Pearl Necklace", "Desert Wrap", "Ember Cloak",
        "Star Sash", "Quest Satchel", "Cable Harness"];
    const ITEMS = ["Nothing", "Pencil", "Book", "Star Wand", "Lantern", "Magnifier", "Sword", "Shield", "Balloon", "Umbrella", "Key", "Flag", "Ice Cream", "Fishing Rod", "Trophy",
        "Giant Eraser", "Watering Can", "Owl Plush", "Lollipop", "Trident", "Ice Axe", "Lightning Bolt", "Kite", "Ankh Staff", "Popcorn", "Game Controller", "Ghost Friend", "Wrench", "Torch", "Telescope", "Feather Quill",
        "Giant Acorn", "Conch Shell", "Hourglass", "Pickaxe",
        "Golden Pencil", "Compass", "Volt Blaster"];
    // the plushes' wardrobe (PLUSH_SHAPES below): a shirt and trousers, each in a colour from CLOTH (each starts in its usual one)
    const SHIRTS = ["Nothing", "Collar Shirt", "Button-Up", "Hawaiian Shirt", "Striped Tee", "Hoodie", "Sweater Vest", "Varsity Jacket", "Tuxedo"];
    const PANTS = ["Nothing", "Khakis", "Overalls", "Jeans", "Cargo Shorts", "Sweatpants", "Swim Trunks", "Suit Pants"];
    const SHIRT_HUES = ["", "#8fc6ee", "#f4f1ea", "#e8603c", "#2f3e66", "#9aa0a8", "#3f7a4f", "#d94848", "#2e2a33"];
    const PANT_HUES = ["", "#d8c39a", "#4a6fa5", "#3d5a8a", "#7d8a4e", "#9aa0a8", "#f08a3c", "#2e2a33"];
    const CLOTH = ["#f4f1ea", "#d8c39a", "#8fc6ee", "#4a6fa5", "#3d5a8a", "#2f3e66", "#d94848", "#e8603c", "#f08a3c", "#e3b43c", "#3f7a4f", "#7d8a4e", "#f2a6c1", "#7a5ab0", "#8a5a3c", "#9aa0a8", "#2e2a33"];
    const PARTS: Record<PartKey, string[]> = { body: BODIES, eyes: EYES, mouth: MOUTHS, face: FACES, top: TOPS, outfit: OUTFITS, item: ITEMS, shirt: SHIRTS, pants: PANTS };


    // ---------------------------------------------------------------------------------------------
    // The bosses' gifts:
    // each boss you beat unlocks a hat, an outfit and something to hold, in its world's style. They're the last 16 of
    // each list (so saved heroes keep their parts), in the map's order; the editor only offers the ones you've won.
    // ---------------------------------------------------------------------------------------------
    const GIFT_WORLDS = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "hollow", "atlantis", "dunes", "cave"];
    const GIFT_TOPS: Top[] = [
        // The Big Eraser: a crown of pencils
        (t, c) => [-28, 0, 28].map(a => `<g transform="rotate(${a} 120 ${t + 12})"><rect x="113" y="${t - 26}" width="14" height="34" fill="${c}" ${st(3)}/><path d="M113 ${t - 26} L120 ${t - 38} L127 ${t - 26}Z" fill="#f2d2a2" ${st(3)}/><path d="M118 ${t - 34} L120 ${t - 38} L122 ${t - 34}Z" fill="${INK}"/><rect x="112" y="${t + 4}" width="16" height="8" rx="2" fill="#ff8fa8" ${st(3)}/></g>`).join(""),
        // Queen Thistle: a crown of thistles
        (t, c, S) => [-1, 0, 1].map(k => { const x = 120 + k * S.hw * 0.62, y = t + 2 - (k ? 0 : 6); return `<path d="M${x} ${y + 14} V${y + 4}" stroke="#3f8a34" stroke-width="4"/><ellipse cx="${x}" cy="${y + 2}" rx="9" ry="8" fill="#5fae4a" ${st(3)}/><path d="M${x - 6} ${y - 1} l4 4 M${x + 6} ${y - 1} l-4 4 M${x} ${y - 4} v5" stroke="#2f6a2a" stroke-width="1.5"/>` +
            Array.from({ length: 7 }, (_, i) => { const a = -Math.PI * (0.15 + i * 0.7 / 6); return `<path d="M${x} ${y - 4} L${f1(x + Math.cos(a) * 15)} ${f1(y - 4 + Math.sin(a) * 15)}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y - 4} L${f1(x + Math.cos(a) * 15)} ${f1(y - 4 + Math.sin(a) * 15)}" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`; }).join(""); }).join("") +
            `<path d="M${120 - S.hw * 0.75} ${t + 14} Q120 ${t + 4} ${120 + S.hw * 0.75} ${t + 14}" fill="none" stroke="#3f8a34" stroke-width="5" stroke-linecap="round"/>`,
        // Old Grumbleowl: an acorn cap
        (t, _c, S) => { const w = Math.min(S.hw + 8, 60); return `<path d="M${120 - w} ${t + 18} Q${120 - w} ${t - 18} 120 ${t - 20} Q${120 + w} ${t - 18} ${120 + w} ${t + 18} Q120 ${t + 28} ${120 - w} ${t + 18}Z" fill="#8a5a2b" ${st(4)}/>` +
            Array.from({ length: 5 }, (_, i) => `<path d="M${120 - w + 10 + i * (w - 5) / 2} ${t + 16} Q${120 - w + 18 + i * (w - 5) / 2} ${t - 2} ${120 - w + 26 + i * (w - 5) / 2} ${t + 16}" fill="none" stroke="#5e3a1a" stroke-width="2"/>`).join("") +
            `<path d="M${120 - w + 6} ${t + 2} Q120 ${t - 14} ${120 + w - 6} ${t + 2}" fill="none" stroke="#5e3a1a" stroke-width="2"/><path d="M120 ${t - 20} Q124 ${t - 32} 132 ${t - 34}" fill="none" ${st(6)}/><path d="M120 ${t - 20} Q124 ${t - 32} 132 ${t - 34}" fill="none" stroke="#6b4219" stroke-width="3" stroke-linecap="round"/>`; },
        // King Sourgum: a crown of gumdrops
        (t, c, S) => { const w = Math.min(S.hw + 4, 56); return `<rect x="${120 - w}" y="${t + 4}" width="${w * 2}" height="14" rx="7" fill="${c}" ${st(3.5)}/>` +
            ["#ff5fa2", "#7ad7ff", "#ffd23f", "#7dff6b", "#c08bff"].map((g, i) => { const x = 120 - w * 0.8 + i * w * 0.4; return `<path d="M${x - 10} ${t + 6} Q${x - 10} ${t - 14} ${x} ${t - 14} Q${x + 10} ${t - 14} ${x + 10} ${t + 6}Z" fill="${g}" ${st(3)}/><circle cx="${x - 3}" cy="${t - 6}" r="1.4" fill="#fff"/><circle cx="${x + 3}" cy="${t - 1}" r="1.2" fill="#fff"/><circle cx="${x - 1}" cy="${t + 2}" r="1" fill="#fff"/>`; }).join(""); },
        // The Kraken: a little octopus sitting on its head
        (t, c) => `<g>${[-1, 1].map(k => `<path d="M${120 + k * 14} ${t + 6} Q${120 + k * 40} ${t + 4} ${120 + k * 44} ${t + 24} Q${120 + k * 46} ${t + 34} ${120 + k * 38} ${t + 32}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${120 + k * 14} ${t + 6} Q${120 + k * 40} ${t + 4} ${120 + k * 44} ${t + 24} Q${120 + k * 46} ${t + 34} ${120 + k * 38} ${t + 32}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`).join("")}
            <path d="M96 ${t + 8} C96 ${t - 26} 144 ${t - 26} 144 ${t + 8} Q120 ${t + 14} 96 ${t + 8}Z" fill="${c}" ${st(4)}/><circle cx="110" cy="${t - 6}" r="5" fill="#fff" ${st(2)}/><circle cx="130" cy="${t - 6}" r="5" fill="#fff" ${st(2)}/><circle cx="111" cy="${t - 5}" r="2.4" fill="${INK}"/><circle cx="131" cy="${t - 5}" r="2.4" fill="${INK}"/><circle cx="106" cy="${t - 16}" r="3" fill="#fff" opacity=".5"/></g>`,
        // The Yeti: a fur hat with ear flaps
        (t, c, S) => { const w = Math.min(S.hw + 6, 58); return [-1, 1].map(k => `<path d="M${120 + k * (w - 6)} ${t + 14} Q${120 + k * (w + 4)} ${t + 30} ${120 + k * (w - 2)} ${t + 52} Q${120 + k * (w - 16)} ${t + 46} ${120 + k * (w - 18)} ${t + 18}Z" fill="#f5efe3" ${st(3.5)}/>`).join("") +
            `<path d="M${120 - w + 6} ${t + 10} C${120 - w + 6} ${t - 24} ${120 + w - 6} ${t - 24} ${120 + w - 6} ${t + 10}Z" fill="${c}" ${st(4)}/><path d="${fuzzy(120, t + 12, w, 11, 26)}" fill="#ffffff" ${st(3.5)}/>`; },
        // Thunderhead: a little storm cloud floating over its head
        (t) => `<g class="bz-float"><g fill="#8a95a3" ${st(3.5)}><circle cx="102" cy="${t - 14}" r="13"/><circle cx="120" cy="${t - 22}" r="16"/><circle cx="140" cy="${t - 14}" r="13"/><rect x="96" y="${t - 18}" width="48" height="16" rx="8"/></g><g fill="#a6b0bd"><circle cx="117" cy="${t - 26}" r="7"/></g>
            <path d="M118 ${t - 4} L112 ${t + 8} H120 L114 ${t + 20} L128 ${t + 2} H120 L124 ${t - 4}Z" fill="#ffe066" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M100 ${t} v6 M140 ${t} v6" stroke="#7fb2ff" stroke-width="3" stroke-linecap="round"/></g>`,
        // Sir Squall: an aviator's cap with goggles
        (t, c, S) => { const w = Math.min(S.hw + 6, 60); return `<path d="M${120 - w} ${t + 26} C${120 - w} ${t - 18} ${120 + w} ${t - 18} ${120 + w} ${t + 26} L${120 + w - 8} ${t + 40} L${120 + w - 14} ${t + 26} Q120 ${t + 10} ${120 - w + 14} ${t + 26} L${120 - w + 8} ${t + 40}Z" fill="#8a5a3c" ${st(4)}/>` +
            `<path d="M120 ${t - 12} V${t + 14}" stroke="#6b4429" stroke-width="2"/>` + [-1, 1].map(k => `<circle cx="${120 + k * 17}" cy="${t + 14}" r="11" fill="#bfe6ff" stroke="${c}" stroke-width="5"/><circle cx="${120 + k * 17}" cy="${t + 14}" r="11" fill="none" ${st(2)}/><path d="M${120 + k * 17 - 5} ${t + 10} q3 -3 7 -2" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join("") +
            `<path d="M114 ${t + 14} H126" stroke="${c}" stroke-width="5"/>`; },
        // The Sphinx: a pharaoh's striped headdress with a cobra
        (t, c, S) => { const w = Math.min(S.hw + 10, 62); return `<path d="M${120 - w + 10} ${t + 20} C${120 - w + 10} ${t - 20} ${120 + w - 10} ${t - 20} ${120 + w - 10} ${t + 20} L${120 + w} ${t + 66} L${120 + w - 18} ${t + 66} L${120 + w - 22} ${t + 24} Q120 ${t + 14} ${120 - w + 22} ${t + 24} L${120 - w + 18} ${t + 66} L${120 - w} ${t + 66}Z" fill="#ffd23f" ${st(4)}/>` +
            [0, 1, 2, 3].map(i => `<path d="M${120 - w + 8 + i * 0} ${t + 30 + i * 9} L${120 - w + 2} ${t + 34 + i * 9} M${120 + w - 8} ${t + 30 + i * 9} L${120 + w - 2} ${t + 34 + i * 9}" stroke="${c}" stroke-width="5"/>`).join("") +
            `<path d="M${120 - w + 16} ${t + 4} Q120 ${t - 10} ${120 + w - 16} ${t + 4}" fill="none" stroke="${c}" stroke-width="5"/><path d="M120 ${t + 18} C110 ${t + 6} 112 ${t - 8} 120 ${t - 8} C128 ${t - 8} 130 ${t + 6} 120 ${t + 18}Z" fill="#3fbf5f" ${st(2.5)}/><circle cx="118" cy="${t - 2}" r="1.5" fill="${INK}"/>`; },
        // The Ringmaster: a jester's hat with bells
        (t, c) => { const dk = shade(c, -0.35); return `<path d="M82 ${t + 16} Q76 ${t - 12} 56 ${t - 18} Q78 ${t - 34} 100 ${t - 6} Z" fill="${c}" ${st(3.5)}/><path d="M158 ${t + 16} Q164 ${t - 12} 184 ${t - 18} Q162 ${t - 34} 140 ${t - 6} Z" fill="${dk}" ${st(3.5)}/>` +
            `<path d="M96 ${t + 10} Q104 ${t - 30} 120 ${Math.max(8, t - 40)} Q136 ${t - 30} 144 ${t + 10}Z" fill="#ffd23f" ${st(3.5)}/><path d="M80 ${t + 12} Q120 ${t - 2} 160 ${t + 12} L160 ${t + 22} Q120 ${t + 8} 80 ${t + 22}Z" fill="${INK}"/>` +
            [[56, t - 18], [184, t - 18], [120, Math.max(8, t - 40)]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ffd23f" ${st(2.5)}/><path d="M${x - 3} ${y + 1} H${x + 3}" stroke="${INK}" stroke-width="1.5"/>`).join(""); },
        // Glitch: an 8-bit crown
        (t, c) => `<g ${st(3)}><path d="M88 ${t + 14} V${t - 10} H96 V${t - 2} H104 V${t - 18} H112 V${t - 2} H128 V${t - 18} H136 V${t - 2} H144 V${t - 10} H152 V${t + 14}Z" fill="#ffd23f"/></g>
            <rect x="94" y="${t + 2}" width="8" height="8" fill="${c}"/><rect x="116" y="${t + 2}" width="8" height="8" fill="#2bf0ff"/><rect x="138" y="${t + 2}" width="8" height="8" fill="${c}"/><rect x="88" y="${t - 10}" width="8" height="4" fill="#fff6a0"/>`,
        // The Phantom Librarian: a ring of three dripping candles
        (t, c, S) => { const w = Math.min(S.hw, 50); return `<path d="M${120 - w} ${t + 12} Q120 ${t + 2} ${120 + w} ${t + 12}" fill="none" stroke="#c9902f" stroke-width="6" stroke-linecap="round"/>` +
            [-1, 0, 1].map(k => { const x = 120 + k * w * 0.62, h = k ? 20 : 26, y = t + 8 - (k ? 0 : 4); return `<rect x="${x - 6}" y="${y - h}" width="12" height="${h}" rx="2" fill="#f6ecd2" ${st(3)}/><path d="M${x - 6} ${y - h + 4} q3 6 0 10" fill="none" stroke="#e6d8b8" stroke-width="3"/><path d="M${x} ${y - h - 2} Q${x - 6} ${y - h - 10} ${x} ${y - h - 20} Q${x + 6} ${y - h - 10} ${x} ${y - h - 2}Z" fill="${c === "#2b2233" ? "#7fe0c4" : "#ffcf3f"}" class="bz-glow" stroke="${INK}" stroke-width="1.5"/>`; }).join(""); },
        // Mega Unit X: a springy antenna with a blinking light
        (t, c, S) => `<path d="M${120 - S.hw * 0.6} ${t + 12} Q120 ${t - 4} ${120 + S.hw * 0.6} ${t + 12}" fill="none" stroke="#8a95a3" stroke-width="7" stroke-linecap="round"/><path d="M${120 - S.hw * 0.6} ${t + 12} Q120 ${t - 4} ${120 + S.hw * 0.6} ${t + 12}" fill="none" ${st(2)}/>
            <path d="M120 ${t + 4} q-8 -6 0 -10 q8 -4 0 -10 q-8 -4 0 -10 q8 -4 0 -8" fill="none" stroke="#5a6470" stroke-width="3"/><circle cx="120" cy="${t - 36}" r="8" fill="${c}" ${st(3)} class="bz-glow"/><circle cx="117" cy="${t - 39}" r="2.5" fill="#fff"/>`,
        // Magma Wyrm: a crown of flames
        (t, c, S) => { const w = Math.min(S.hw + 2, 54); return `<g class="bz-glow">` + [-2, -1, 0, 1, 2].map(k => { const x = 120 + k * w * 0.42, h = 28 - Math.abs(k) * 6; return `<path d="M${x - 9} ${t + 8} Q${x - 12} ${t - h * 0.4} ${x} ${t - h} Q${x + 12} ${t - h * 0.4} ${x + 9} ${t + 8}Z" fill="#ff7a1f" ${st(3)}/><path d="M${x - 4} ${t + 6} Q${x - 5} ${t - h * 0.2} ${x} ${t - h * 0.55} Q${x + 5} ${t - h * 0.2} ${x + 4} ${t + 6}Z" fill="#ffe066"/>`; }).join("") + `</g><rect x="${120 - w}" y="${t + 4}" width="${w * 2}" height="10" rx="5" fill="${c}" ${st(3)}/>`; },
        // The Void: a glass space helmet with an antenna
        (t, c, S) => { const rx = Math.min(S.w + 14, 92), ry = S.eyeY - t + 30, cy = S.eyeY - 2; return `<ellipse cx="120" cy="${cy}" rx="${rx}" ry="${ry}" fill="#bfe6ff" fill-opacity=".18" ${st(4)}/><path d="M${120 - rx * 0.62} ${cy - ry * 0.55} Q${120 - rx * 0.4} ${cy - ry * 0.85} ${120 - rx * 0.1} ${cy - ry * 0.92}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>` +
            `<path d="M${120 - rx} ${cy + 4} Q120 ${cy + ry * 0.4} ${120 + rx} ${cy + 4}" fill="none" stroke="${c}" stroke-width="7"/><path d="M${120 + rx * 0.5} ${cy - ry * 0.86} L${120 + rx * 0.66} ${Math.max(10, cy - ry - 16)}" ${st(3)}/><circle cx="${120 + rx * 0.66}" cy="${Math.max(10, cy - ry - 16)}" r="5" fill="#ffe066" ${st(2)} class="bz-glow"/>`; },
        // The Cursed Angel: a cracked halo, glowing violet through the cracks
        (t) => `<g class="bz-glow"><ellipse cx="120" cy="${t - 16}" rx="32" ry="8.5" fill="none" stroke="#b48cff" stroke-width="12" opacity=".35"/>
            <path d="M88 ${t - 16} A32 8.5 0 0 1 142 ${t - 23}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M146 ${t - 20} A32 8.5 0 0 1 96 ${t - 9}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
            <path d="M88 ${t - 16} A32 8.5 0 0 1 142 ${t - 23}" fill="none" stroke="#ffd06b" stroke-width="5" stroke-linecap="round"/><path d="M146 ${t - 20} A32 8.5 0 0 1 96 ${t - 9}" fill="none" stroke="#ffd06b" stroke-width="5" stroke-linecap="round"/>
            <path d="M152 ${t - 30} l6 -2 l-2 6Z" fill="#ffd06b" stroke="${INK}" stroke-width="1.5"/><path d="M118 ${t - 26} l3 4 l-4 3" stroke="#7a3cff" stroke-width="2" fill="none"/></g>`,
        // The Giant Squirrel: furry ears with tufts
        (t, _c, S) => { const w = Math.min(S.hw, 52); return [-1, 1].map(k => `<path d="M${120 + k * (w - 18)} ${t + 14} L${120 + k * (w - 4)} ${t - 26} L${120 + k * (w + 8)} ${t + 10}Z" fill="#c8681c" ${st(3.5)}/><path d="M${120 + k * (w - 10)} ${t + 8} L${120 + k * (w - 3)} ${t - 14} L${120 + k * (w + 3)} ${t + 6}Z" fill="#ffb0a0"/><path d="M${120 + k * (w - 4)} ${t - 26} q${k * 4} -10 ${k * 10} -12 M${120 + k * (w - 4)} ${t - 26} q${k * -2} -10 ${k * 2} -14" stroke="#a8521a" stroke-width="3" stroke-linecap="round" fill="none"/>`).join(""); },
        // Poseidon: a crown of coral with a pearl
        (t, _c, S) => { const w = Math.min(S.hw + 2, 54); return `<path d="M${120 - w} ${t + 14} H${120 + w}" ${st(9)}/><path d="M${120 - w} ${t + 14} H${120 + w}" stroke="#d9a93a" stroke-width="5" stroke-linecap="round"/>` +
            [-0.7, -0.25, 0.25, 0.7].map((k, i) => `<path d="M${f1(120 + k * w)} ${t + 12} V${t - 6 - (i % 3 ? 10 : 0)} M${f1(120 + k * w)} ${t} l${i % 2 ? 8 : -8} -10" stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M${f1(120 + k * w)} ${t + 12} V${t - 6 - (i % 3 ? 10 : 0)} M${f1(120 + k * w)} ${t} l${i % 2 ? 8 : -8} -10" stroke="#ff7a8a" stroke-width="4" stroke-linecap="round" fill="none"/>`).join("") +
            `<circle cx="120" cy="${t + 6}" r="6" fill="#f4fbff" ${st(2.5)}/>`; },
        // The Sandworm: sand goggles pushed up on the head
        (t, _c, S) => { const w = Math.min(S.hw + 4, 56); return `<path d="M${120 - w} ${t + 18} Q120 ${t + 8} ${120 + w} ${t + 18}" fill="none" ${st(9)}/><path d="M${120 - w} ${t + 18} Q120 ${t + 8} ${120 + w} ${t + 18}" fill="none" stroke="#8a5424" stroke-width="5"/>` +
            [-1, 1].map(k => `<circle cx="${120 + k * 17}" cy="${t + 12}" r="12" fill="#ffd27a" stroke="${INK}" stroke-width="3.5"/><circle cx="${120 + k * 17}" cy="${t + 12}" r="7" fill="#5fd0d8" opacity=".85"/><circle cx="${117 + k * 17}" cy="${t + 9}" r="2.4" fill="#fff"/>`).join(""); },
        // The Lava Beast: a miner's helmet with a glowing lamp
        (t, _c, S) => { const w = Math.min(S.hw + 6, 58); return `<path d="M${120 - w} ${t + 22} C${120 - w} ${t - 18} ${120 + w} ${t - 18} ${120 + w} ${t + 22}Z" fill="#3a2a2e" ${st(4)}/><path d="M${120 - w - 6} ${t + 22} H${120 + w + 6}" ${st(8)}/><path d="M${120 - w - 6} ${t + 22} H${120 + w + 6}" stroke="#5a4448" stroke-width="4" stroke-linecap="round"/>` +
            `<g class="bz-glow"><circle cx="120" cy="${t}" r="10" fill="#ffd03e" ${st(3)}/><circle cx="120" cy="${t}" r="18" fill="#ffb02e" opacity=".25"/></g><path d="M${120 - w + 10} ${t + 6} Q${120 - w + 18} ${t - 6} ${120 - w + 30} ${t - 10}" stroke="#ff6a1f" stroke-width="3" fill="none" opacity=".8"/>`; }
    ];
    // outfits: { back, front } (either may be missing)
    // the Weekly Quests' hats: a laurel wreath and an explorer's hat
    const QUEST_TOPS: Top[] = [
        (t, _c, S) => {
            const w = Math.min(S.hw + 6, 60);
            return [-1, 1].map(k => {
                const P = [[120 + k * 6, t - 6], [120 + k * w * 0.7, t - 12], [120 + k * w, t + 16]];
                const at = (u: number) => [0, 1].map(j => (1 - u) * (1 - u) * P[0][j] + 2 * u * (1 - u) * P[1][j] + u * u * P[2][j]);
                const path = `M${P[0][0]} ${P[0][1]} Q${f1(P[1][0])} ${P[1][1]} ${f1(P[2][0])} ${P[2][1]}`;
                return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#6b8f2a" stroke-width="3" stroke-linecap="round"/>` +
                    [0.12, 0.3, 0.48, 0.66, 0.84].map((u, i) => { const [x, y] = at(u), side = i % 2 ? -1 : 1;
                        return `<ellipse cx="${f1(x)}" cy="${f1(y + side * 5)}" rx="8" ry="4" transform="rotate(${f1(k * (20 + u * 50) + side * 18)} ${f1(x)} ${f1(y + side * 5)})" fill="#8cc63f" ${st(2.5)}/>`; }).join("");
            }).join("") + `<circle cx="120" cy="${t - 8}" r="4" fill="#ffd23f" ${st(2.5)}/>`;
        },
        (t, c) => `<path d="M58 ${t + 14} Q120 ${t + 2} 182 ${t + 14} Q120 ${t + 28} 58 ${t + 14}Z" fill="#c8a46a" ${st(4)}/>` +
            `<path d="M86 ${t + 12} C86 ${t - 32} 154 ${t - 32} 154 ${t + 12}Z" fill="#dcbb80" ${st(4)}/><path d="M87 ${t + 3} Q120 ${t + 11} 153 ${t + 3} L154 ${t + 12} Q120 ${t + 20} 86 ${t + 12}Z" fill="${c}"/>` +
            `<path d="M100 ${t - 16} Q120 ${t - 24} 140 ${t - 16}" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>`
    ];
    const GIFT_OUTFITS: Outfit[] = [
        // a crumpled paper ruff
        { front: (_c, S) => { const y = S.mouthY + 22, w = S.w - 4; return `<path d="${Array.from({ length: 13 }, (_, i) => { const x = 120 - w + i * w / 6; return `${i ? "L" : "M"}${f1(x)} ${f1(y + (i % 2 ? 14 : 0) + Math.sin(i / 12 * Math.PI) * 10)}`; }).join("")} L${120 + w} ${y + 22} Q120 ${y + 40} ${120 - w} ${y + 22}Z" fill="#ffffff" ${st(3.5)}/>` +
            [0, 1, 2].map(i => `<path d="M${120 - w + 6} ${y + 18 + i * 6} Q120 ${y + 34 + i * 6} ${120 + w - 6} ${y + 18 + i * 6}" fill="none" stroke="#9ab4e0" stroke-width="1.6"/>`).join("") + `<path d="M${120 - w + 14} ${y + 4} V${y + 34}" stroke="#f0a0a0" stroke-width="2"/>`; } },
        // a sash of vines and little flowers
        { front: (c, S) => { const x1 = 120 - S.w * 0.72, y1 = S.eyeY + 24, x2 = 120 + S.w * 0.62, y2 = Math.min(200, S.mouthY + 44);
            return `<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + 10} ${(y1 + y2) / 2 - 14} ${x2} ${y2}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${x1} ${y1} Q${(x1 + x2) / 2 + 10} ${(y1 + y2) / 2 - 14} ${x2} ${y2}" fill="none" stroke="#3f8a34" stroke-width="5" stroke-linecap="round"/>` +
                [0.2, 0.45, 0.7, 0.9].map((u, i) => { const x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * 10; return i % 2 ? `<path d="M${f1(x)} ${f1(y)} q8 -10 14 -4 q-6 10 -14 4Z" fill="#5fae4a" ${st(2)}/>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="${c}" ${st(2.5)}/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.2" fill="#ffd23f"/>`; }).join(""); } },
        // a scarf of autumn leaves
        { front: (_c, S) => { const y = S.mouthY + 20, w = S.w - 8; return Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = 120 - w + u * 2 * w, yy = y + Math.sin(u * Math.PI) * 16, col = ["#e8792b", "#d9542a", "#f2b13a", "#c9642d"][i % 4];
            return `<path d="M${f1(x - 10)} ${f1(yy)} Q${f1(x)} ${f1(yy - 9)} ${f1(x + 10)} ${f1(yy)} Q${f1(x)} ${f1(yy + 9)} ${f1(x - 10)} ${f1(yy)}Z" fill="${col}" ${st(2.5)} transform="rotate(${f1((u - 0.5) * 60)} ${f1(x)} ${f1(yy)})"/>`; }).join("") +
            `<path d="M140 ${y + 14} Q146 ${y + 36} 138 ${y + 50}" fill="none" stroke="${INK}" stroke-width="2"/><path d="M134 ${y + 50} q4 -8 10 -4 q-4 8 -10 4Z" fill="#d9542a" ${st(2)}/>`; } },
        // a candy-cane sash with a wrapped sweet
        { front: (c, S) => { const x1 = 120 - S.w * 0.72, y1 = S.eyeY + 24, x2 = 120 + S.w * 0.62, y2 = Math.min(200, S.mouthY + 44);
            return `<path d="M${x1} ${y1} L${x1 + 14} ${y1 - 10} L${x2 + 6} ${y2 - 12} L${x2 - 8} ${y2}Z" fill="#ffffff" ${st(3.5)}/>` + [0.15, 0.35, 0.55, 0.75].map(u => { const x = x1 + 4 + (x2 - x1) * u, y = y1 - 4 + (y2 - y1) * u; return `<path d="M${f1(x - 4)} ${f1(y + 8)} L${f1(x + 8)} ${f1(y - 6)} L${f1(x + 14)} ${f1(y - 2)} L${f1(x + 2)} ${f1(y + 12)}Z" fill="#e5484d"/>`; }).join("") +
                `<g transform="translate(${f1((x1 + x2) / 2 + 4)} ${f1((y1 + y2) / 2 - 4)})"><ellipse rx="9" ry="7" fill="${c}" ${st(2.5)}/><path d="M-9 0 L-17 -6 L-17 6Z M9 0 L17 -6 L17 6Z" fill="${c}" ${st(2.5)}/></g>`; } },
        // a life ring round the middle
        { front: (_c, S) => { const y = Math.min(178, S.mouthY + 38), rx = S.w + 8; return `<ellipse cx="120" cy="${y}" rx="${rx}" ry="16" fill="none" stroke="${INK}" stroke-width="18"/><ellipse cx="120" cy="${y}" rx="${rx}" ry="16" fill="none" stroke="#ffffff" stroke-width="12"/>` +
            [-0.6, 0, 0.6].map(u => `<path d="M${f1(120 + u * rx - 8)} ${f1(y + 15 - Math.abs(u) * 5)} L${f1(120 + u * rx + 8)} ${f1(y + 15 - Math.abs(u) * 5)}" stroke="#e5484d" stroke-width="12"/>`).join("") + `<path d="M${120 - rx} ${y} Q${120 - rx - 10} ${y - 20} ${120 - rx + 6} ${y - 30}" fill="none" stroke="#c9a46a" stroke-width="3"/>`; } },
        // a fluffy fur collar
        { front: (c, S) => { const y = S.mouthY + 26, w = S.w - 2; return `<path d="${fuzzy(120, y, w, 15, 30, 1.08, 0.9)}" fill="#ffffff" ${st(3.5)}/><path d="${fuzzy(120, y - 2, w - 10, 8, 22, 1.08, 0.9)}" fill="#f2ece2"/><circle cx="120" cy="${y + 6}" r="5" fill="${c}" ${st(2.5)}/>`; } },
        // a raincoat
        { front: (c, S) => { const y0 = S.mouthY + 16, half = Math.min(S.bw || S.w - 4, 62), dk = shade(c, -0.3);
            return `<path d="M${120 - half} ${y0 + 6} Q120 ${y0 + 20} ${120 + half} ${y0 + 6} L${120 + half - 4} 200 L${126} 200 L120 ${y0 + 22} L114 200 L${120 - half + 4} 200Z" fill="${c}" ${st(3.5)}/>` +
                `<path d="M${120 - 20} ${y0 + 6} L120 ${y0 + 22} L${120 + 20} ${y0 + 6} L${120 + 12} ${y0 - 2} L120 ${y0 + 8} L${120 - 12} ${y0 - 2}Z" fill="${dk}" ${st(3)}/>` + [0, 1, 2].filter(i => y0 + 32 + i * 14 < 194).map(i => `<circle cx="${110}" cy="${y0 + 32 + i * 14}" r="3.5" fill="#fff" ${st(2)}/>`).join(""); } },
        // a jetpack
        { back: (c, S) => { const x = 120 + S.w - 14, y = S.eyeY + 10; return [0, 1].map(i => `<rect x="${x - 4 + i * 22}" y="${y}" width="20" height="56" rx="9" fill="${i ? shade(c, -0.25) : c}" ${st(3.5)}/><path d="M${x + 6 + i * 22} ${y + 56} Q${x - 2 + i * 22} ${y + 76} ${x + 6 + i * 22} ${y + 90} Q${x + 14 + i * 22} ${y + 76} ${x + 6 + i * 22} ${y + 56}Z" fill="#ff9f1c" class="bz-glow"/><path d="M${x + 6 + i * 22} ${y + 58} Q${x + 2 + i * 22} ${y + 70} ${x + 6 + i * 22} ${y + 78} Q${x + 10 + i * 22} ${y + 70} ${x + 6 + i * 22} ${y + 58}Z" fill="#ffe066"/>`).join(""); } },
        // a gold and lapis broad collar
        { front: (c, S) => { const y = S.mouthY + 16, w = S.w - 6; return [0, 1, 2].map(i => `<path d="M${120 - w + i * 6} ${y + i * 2} Q120 ${y + 26 + i * 10} ${120 + w - i * 6} ${y + i * 2}" fill="none" stroke="${INK}" stroke-width="10"/><path d="M${120 - w + i * 6} ${y + i * 2} Q120 ${y + 26 + i * 10} ${120 + w - i * 6} ${y + i * 2}" fill="none" stroke="${["#ffd23f", "#2f8fe0", c][i]}" stroke-width="6" stroke-dasharray="${i === 1 ? "4 3" : "none"}"/>`).join(""); } },
        // a striped ringmaster's vest
        { front: (_c, S) => { const y0 = S.mouthY + 18, half = Math.min(S.bw || S.w - 6, 56); return `<path d="M${120 - half} ${y0} Q${120 - half - 4} 170 ${120 - half + 10} 198 L114 198 L120 ${y0 + 10} L126 198 L${120 + half - 10} 198 Q${120 + half + 4} 170 ${120 + half} ${y0} Q120 ${y0 + 14} ${120 - half} ${y0}Z" fill="#e5484d" ${st(3.5)}/>` +
            [-0.6, -0.3, 0.3, 0.6].map(u => `<path d="M${f1(120 + u * half)} ${y0 + 6} V196" stroke="#ffffff" stroke-width="5" opacity=".9"/>`).join("") + [0, 1, 2].map(i => `<circle cx="130" cy="${y0 + 24 + i * 14}" r="3.5" fill="#ffd23f" ${st(2)}/>`).join(""); } },
        // blocky pixel armour with a heart
        { front: (c, S) => { const y0 = S.mouthY + 18, w = Math.min(S.bw || S.w - 8, 48); return `<path d="M${120 - w} ${y0} H${120 + w} V${y0 + 36} H${120 + w - 8} V${y0 + 44} H${120 - w + 8} V${y0 + 36} H${120 - w}Z" fill="${c}" ${st(3)}/><path d="M${120 - w} ${y0} H${120 + w} V${y0 + 6} H${120 - w}Z" fill="#fff" opacity=".35"/>` +
            `<path d="M112 ${y0 + 14} H116 V${y0 + 12} H120 V${y0 + 14} H124 V${y0 + 12} H128 V${y0 + 14} H132 V${y0 + 22} H128 V${y0 + 26} H124 V${y0 + 30} H116 V${y0 + 26} H112 V${y0 + 22} H108 V${y0 + 14}Z" fill="#ff2b6d" stroke="${INK}" stroke-width="2"/>`; } },
        // a ghostly shroud over the shoulders
        { back: (_c, S) => `<path d="M${120 - S.w - 6} ${S.eyeY + 20} Q${120 - S.w - 22} ${S.eyeY + 90} ${120 - S.w - 4} 208 Q${120 - S.w + 4} 198 ${120 - S.w + 12} 210 Q${120 - S.w + 18} 196 ${120 - S.w + 26} 208 L${120 + S.w - 26} 208 Q${120 + S.w - 18} 196 ${120 + S.w - 12} 210 Q${120 + S.w - 4} 198 ${120 + S.w + 4} 208 Q${120 + S.w + 22} ${S.eyeY + 90} ${120 + S.w + 6} ${S.eyeY + 20}Z" fill="#e9fff8" fill-opacity=".8" ${st(3.5)}/>`,
          front: (_c, S) => `<path d="M${120 - S.w + 4} ${S.mouthY + 22} Q120 ${S.mouthY + 40} ${120 + S.w - 4} ${S.mouthY + 22}" fill="none" stroke="#bff3e4" stroke-width="7" stroke-linecap="round" opacity=".85"/>` },
        // robot armour with a glowing core
        { front: (c, S) => { const y0 = S.mouthY + 18, w = Math.min(S.bw || S.w - 8, 46); return `<rect x="${120 - w}" y="${y0}" width="${w * 2}" height="${Math.min(44, 202 - y0)}" rx="8" fill="#a7b2c0" ${st(3.5)}/><rect x="${120 - w + 6}" y="${y0 + 6}" width="${w * 2 - 12}" height="6" rx="3" fill="#dfe6ee"/>` +
            [[-1, 1], [1, 1]].map(([k]) => `<circle cx="${120 + k * (w - 7)}" cy="${y0 + 7}" r="2.4" fill="#5a6470"/>`).join("") + `<circle cx="120" cy="${y0 + 26}" r="9" fill="${c}" ${st(3)} class="bz-glow"/><circle cx="117" cy="${y0 + 23}" r="2.6" fill="#fff"/>`; } },
        // dragon-scale armour
        { front: (c, S) => { const y0 = S.mouthY + 20, w = Math.min(S.bw || S.w - 8, 46); let out = ""; for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = 120 - w + 12 + i * (w * 2 - 24) / (3 - (r % 2)) + (r % 2 ? (w - 12) / 3 : 0), y = y0 + r * 12; out += `<path d="M${f1(x - 10)} ${y} Q${f1(x)} ${y + 18} ${f1(x + 10)} ${y} Q${f1(x)} ${y + 6} ${f1(x - 10)} ${y}Z" fill="${r % 2 ? "#ff7a1f" : c}" ${st(2.5)}/>`; } return out; } },
        // a ring round it like a planet's
        { back: (c, S) => `<path d="M${120 - S.w - 30} ${S.mouthY + 14} A${S.w + 30} 18 0 0 1 ${120 + S.w + 30} ${S.mouthY + 14}" fill="none" stroke="${INK}" stroke-width="12"/><path d="M${120 - S.w - 30} ${S.mouthY + 14} A${S.w + 30} 18 0 0 1 ${120 + S.w + 30} ${S.mouthY + 14}" fill="none" stroke="${c}" stroke-width="6"/>`,
          front: (c, S) => `<path d="M${120 + S.w + 30} ${S.mouthY + 14} A${S.w + 30} 18 0 0 1 ${120 - S.w - 30} ${S.mouthY + 14}" fill="none" stroke="${INK}" stroke-width="12"/><path d="M${120 + S.w + 30} ${S.mouthY + 14} A${S.w + 30} 18 0 0 1 ${120 - S.w - 30} ${S.mouthY + 14}" fill="none" stroke="${c}" stroke-width="6"/><path d="M${120 + S.w + 18} ${S.mouthY + 20} A${S.w + 18} 10 0 0 1 ${120 - S.w - 18} ${S.mouthY + 20}" fill="none" stroke="#ffe066" stroke-width="2" opacity=".7"/>` },
        // the Cursed Angel's fallen wings: one white, one black
        { back: (_c, S) => { const y = S.eyeY + 26; return [-1, 1].map(k => { const x = 120 + k * (S.w - 12), dark = k > 0, e = Math.min(48, 120 - S.w - 4);
            return `<path d="M${x} ${y} C${x + k * e * 0.4} ${y - 52} ${x + k * (e + 6)} ${y - 54} ${x + k * (e + 10)} ${y - 22} C${x + k * (e + 2)} ${y - 18} ${x + k * (e + 8)} ${y} ${x + k * (e + 2)} ${y + 6} C${x + k * (e - 4)} ${y + 10} ${x + k * (e - 2)} ${y + 26} ${x + k * (e - 10)} ${y + 28} C${x + k * (e * 0.5)} ${y + 40} ${x + k * 12} ${y + 40} ${x} ${y + 30}Z" fill="${dark ? "#1c1230" : "#ffffff"}" ${st(4)}/>` +
                `<path d="M${x + k * 10} ${y + 2} Q${x + k * (e * 0.6)} ${y - 22} ${x + k * (e + 4)} ${y - 18} M${x + k * 10} ${y + 16} Q${x + k * (e * 0.55)} ${y + 6} ${x + k * (e - 2)} ${y + 8}" fill="none" stroke="${dark ? "#9b6bff" : INK}" stroke-width="2" opacity="${dark ? 0.8 : 0.3}"/>` +
                (dark ? `<circle cx="${x + k * (e + 8)}" cy="${y - 20}" r="3" fill="#b48cff" class="bz-glow"/>` : ""); }).join(""); } },
        // The Giant Squirrel: a big fluffy tail curling up behind
        { back: (_c, S) => { const x = 120 + S.w - 10, y = S.mouthY + 30, h = Math.min(70, y - 40); return `<path d="M${x} ${y} C${x + 46} ${y} ${x + 52} ${y - h * 0.7} ${x + 34} ${y - h} C${x + 22} ${y - h - 10} ${x + 4} ${y - h + 6} ${x + 12} ${y - h + 14} C${x + 30} ${y - h + 14} ${x + 30} ${y - 10} ${x} ${y - 4}Z" fill="#e0883a" ${st(3.5)}/><path d="M${x + 26} ${y - h * 0.4} q8 -10 4 -22 M${x + 14} ${y - h * 0.2} q10 -6 10 -18" stroke="#fff0d8" stroke-width="3" fill="none" opacity=".6"/>`; } },
        // Poseidon: a string of pearls
        { front: (_c, S) => { const y = S.mouthY + 16, w = Math.min(S.w - 6, 44); return Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.15 + i * 0.7 / 8), x = 120 - Math.cos(a) * w, yy = y + Math.sin(a) * 16; return `<circle cx="${f1(x)}" cy="${f1(yy)}" r="${i === 4 ? 6 : 4.2}" fill="#f4fbff" stroke="${INK}" stroke-width="2"/><circle cx="${f1(x - 1.3)}" cy="${f1(yy - 1.3)}" r="1.4" fill="#fff"/>`; }).join(""); } },
        // The Sandworm: a striped desert wrap round the neck and shoulders
        { front: (_c, S) => { const y = S.mouthY + 14, w = Math.min(S.w - 2, 48); return `<path d="M${120 - w} ${y} Q120 ${y + 22} ${120 + w} ${y} L${120 + w - 4} ${y + 16} Q120 ${y + 38} ${120 - w + 4} ${y + 16}Z" fill="#e8b66d" ${st(3.5)}/><path d="M${120 - w + 4} ${y + 7} Q120 ${y + 28} ${120 + w - 4} ${y + 7}" stroke="#b0753a" stroke-width="3" fill="none"/><path d="M${120 + w - 12} ${y + 10} l6 26 l-12 -4z" fill="#e8b66d" ${st(3)}/>`; } },
        // The Lava Beast: a cloak with a glowing ember hem
        { back: (_c, S) => { const y = S.eyeY + 20, w = S.w + 10; return `<path d="M${120 - w + 14} ${y} Q${120 - w - 14} ${y + 70} ${120 - w - 4} ${Math.min(214, y + 110)} H${120 + w + 4} Q${120 + w + 14} ${y + 70} ${120 + w - 14} ${y}Z" fill="#2a1c20" ${st(3.5)}/><path d="M${120 - w - 4} ${Math.min(214, y + 110)} H${120 + w + 4}" stroke="#ff6a1f" stroke-width="5" class="bz-glow"/>`; } }
    ];
    // the Weekly Quests' outfits: a sash of stars and an explorer's satchel
    const QUEST_OUTFITS: Outfit[] = [
        { front: (_c, S) => { const x1 = 120 - S.w * 0.72, y1 = S.eyeY + 24, x2 = 120 + S.w * 0.62, y2 = Math.min(200, S.mouthY + 44), mx = (x1 + x2) / 2 + 10, my = (y1 + y2) / 2 - 14;
            const path = `M${f1(x1)} ${f1(y1)} Q${f1(mx)} ${f1(my)} ${f1(x2)} ${f1(y2)}`;
            return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#2f5fd0" stroke-width="10" stroke-linecap="round"/>` +
                [0.2, 0.45, 0.7, 0.92].map(u => { const x = (1 - u) * (1 - u) * x1 + 2 * u * (1 - u) * mx + u * u * x2, y = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * my + u * u * y2;
                    return `<path d="${star(x, y, 6.5, 2.8)}" fill="#ffd23f" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`; }).join(""); } },
        { front: (_c, S) => { const x1 = 120 - S.w * 0.62, y1 = S.eyeY + 20, x2 = 120 + S.w * 0.52, y2 = Math.min(194, S.mouthY + 38);
            return `<path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}" stroke="#8a5a3c" stroke-width="6" stroke-linecap="round"/>` +
                `<g transform="translate(${f1(x2)} ${f1(y2)})"><rect x="-17" y="-4" width="34" height="27" rx="6" fill="#b07a3e" ${st(3.5)}/><path d="M-17 3 Q0 14 17 3 V-4 H-17Z" fill="#8a5a3c" ${st(3)}/><circle cx="0" cy="9" r="3.2" fill="#ffd23f" ${st(2)}/></g>`; } }
    ];
    const GIFT_ITEMS: Item[] = [
        // a giant eraser
        () => `<g transform="translate(206 112) rotate(-14)"><rect x="-22" y="-26" width="28" height="30" rx="5" fill="#ff9fb4" ${st(3.5)}/><rect x="4" y="-26" width="18" height="30" rx="3" fill="#4f86d9" ${st(3.5)}/><path d="M-18 -18 h18" stroke="#fff" stroke-width="3" opacity=".6"/></g>`,
        // a watering can
        () => `<g transform="translate(200 112)"><path d="M-20 -20 H12 V12 Q12 18 6 18 H-14 Q-20 18 -20 12Z" fill="#3fbf5f" ${st(3.5)}/><path d="M12 -12 L26 -26 L30 -22 L14 -4" fill="#3fbf5f" ${st(3)}/><path d="M-20 -14 Q-34 -14 -34 0 Q-34 10 -20 8" fill="none" ${st(4)}/><path d="M28 -30 l3 -4 m-1 7 l4 -2" stroke="#7fb2ff" stroke-width="2.5" stroke-linecap="round"/></g>`,
        // a little owl plush
        () => `<g transform="translate(206 104)"><ellipse cx="0" cy="0" rx="17" ry="20" fill="#8a5a3b" ${st(3.5)}/><ellipse cx="0" cy="6" rx="10" ry="11" fill="#d9b48a"/><path d="M-14 -16 L-10 -26 L-4 -18 M14 -16 L10 -26 L4 -18" fill="#8a5a3b" ${st(3)}/>` +
            [-1, 1].map(k => `<circle cx="${k * 7}" cy="-8" r="6" fill="#fff" ${st(2)}/><circle cx="${k * 7}" cy="-7" r="3" fill="${INK}"/>`).join("") + `<path d="M-3 -2 L0 3 L3 -2Z" fill="#ffb21e" ${st(1.5)}/></g>`,
        // a swirl lollipop
        () => `<g transform="translate(206 128) rotate(-8)"><rect x="-2.5" y="-54" width="5" height="56" fill="#fff" ${st(2.5)}/><circle cy="-70" r="20" fill="#ff5fa2" ${st(3.5)}/><path d="M0 -70 m-2 0 a2 2 0 1 1 4 0 a6 6 0 1 1 -12 0 a10 10 0 1 1 20 0 a14 14 0 1 1 -28 0" fill="none" stroke="#fff" stroke-width="3.5"/></g>`,
        // a golden trident
        () => `<g transform="translate(206 130) rotate(-10)"><rect x="-3" y="-88" width="6" height="96" rx="2" fill="#c9902f" ${st(3)}/><path d="M-20 -86 V-104 M0 -90 V-112 M20 -86 V-104" ${st(6)}/><path d="M-20 -86 V-104 M0 -90 V-112 M20 -86 V-104" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><path d="M-20 -86 Q0 -74 20 -86" fill="none" ${st(6)}/><path d="M-20 -86 Q0 -74 20 -86" fill="none" stroke="#ffd23f" stroke-width="3"/></g>`,
        // an ice axe
        () => `<g transform="translate(206 128) rotate(-18)"><rect x="-3.5" y="-80" width="7" height="84" rx="3" fill="#8a5a3c" ${st(3)}/><path d="M-26 -78 Q-6 -86 0 -82 Q6 -86 20 -80 L18 -72 Q6 -76 0 -74 Q-8 -76 -26 -70Z" fill="#cfeeff" ${st(3)}/><path d="M-22 -74 Q-10 -78 -4 -78" stroke="#fff" stroke-width="2" fill="none"/></g>`,
        // a bolt of lightning
        () => `<g transform="translate(206 124) rotate(-10)" class="bz-glow"><path d="M6 -96 L-16 -48 L-2 -48 L-14 -2 L18 -60 L4 -60 L16 -96Z" fill="#ffe066" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M8 -88 L-6 -56" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>`,
        // a diamond kite
        () => `<g transform="translate(206 128)"><path d="M0 0 Q-10 -40 -14 -66" fill="none" stroke="${INK}" stroke-width="1.6"/><g transform="translate(-14 -88) rotate(-12)"><path d="M0 -24 L18 0 L0 26 L-18 0Z" fill="#4fa3e8" ${st(3)}/><path d="M0 -24 L0 26 M-18 0 L18 0" stroke="${INK}" stroke-width="2"/><path d="M0 -24 L18 0 L0 0Z" fill="#ffd23f"/><path d="M0 26 Q8 36 0 44 Q-8 52 2 60" fill="none" stroke="#e5484d" stroke-width="2.5"/></g></g>`,
        // an ankh staff
        () => `<g transform="translate(206 130) rotate(-6)"><rect x="-3.5" y="-78" width="7" height="86" rx="3" fill="#ffd23f" ${st(3)}/><path d="M-16 -78 H16" ${st(8)}/><path d="M-16 -78 H16" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="-94" rx="10" ry="14" fill="none" ${st(8)}/><ellipse cx="0" cy="-94" rx="10" ry="14" fill="none" stroke="#ffd23f" stroke-width="4"/></g>`,
        // a box of popcorn
        () => `<g transform="translate(206 116)"><path d="M-16 -18 L16 -18 L12 16 L-12 16Z" fill="#ffffff" ${st(3.5)}/><path d="M-9 -18 L-7 16 M0 -18 V16 M9 -18 L7 16" stroke="#e5484d" stroke-width="5"/>` +
            [[-12, -22], [-4, -27], [5, -24], [13, -21], [0, -32], [-9, -30], [9, -31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff4c8" ${st(2)}/>`).join("") + `</g>`,
        // a game controller
        () => `<g transform="translate(204 112) rotate(-8)"><path d="M-26 -10 Q-26 -20 -14 -20 H14 Q26 -20 26 -10 L30 10 Q32 20 22 18 L12 8 H-12 L-22 18 Q-32 20 -30 10Z" fill="#5a5f6e" ${st(3.5)}/><path d="M-16 -10 V0 M-21 -5 H-11" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/><circle cx="12" cy="-10" r="3.5" fill="#ff2bd6"/><circle cx="19" cy="-4" r="3.5" fill="#2bf0ff"/></g>`,
        // a little ghost friend floating by the hand
        () => `<g transform="translate(212 92)" class="bz-float"><path d="M-16 6 C-16 -22 16 -22 16 6 L16 20 L10 15 L4 21 L-2 15 L-8 21 L-16 16Z" fill="#effffa" stroke="#7fd8c0" stroke-width="3"/><circle cx="-6" cy="-2" r="3" fill="${INK}"/><circle cx="6" cy="-2" r="3" fill="${INK}"/><ellipse cx="0" cy="7" rx="3" ry="4" fill="${INK}"/></g>`,
        // a wrench
        () => `<g transform="translate(206 128) rotate(-24)"><rect x="-4" y="-66" width="8" height="66" rx="4" fill="#a7b2c0" ${st(3)}/><path d="M-14 -66 Q-16 -86 0 -88 Q16 -86 14 -66 L6 -66 L6 -78 L-6 -78 L-6 -66Z" fill="#a7b2c0" ${st(3)}/></g>`,
        // a burning torch
        () => `<g transform="translate(206 128) rotate(-10)"><path d="M-5 -2 L-8 -58 H8 L5 -2Z" fill="#8a5a3c" ${st(3)}/><rect x="-10" y="-60" width="20" height="8" rx="2" fill="#5a5f6e" ${st(2.5)}/><g class="bz-glow"><path d="M0 -60 Q-16 -76 -2 -100 Q2 -84 10 -86 Q16 -72 0 -60Z" fill="#ff7a1f" ${st(2.5)}/><path d="M0 -62 Q-7 -72 0 -86 Q6 -74 0 -62Z" fill="#ffe066"/></g></g>`,
        // a brass telescope
        () => `<g transform="translate(206 120) rotate(-32)"><rect x="-6" y="-14" width="12" height="28" rx="3" fill="#7a4a2a" ${st(3)}/><rect x="-8" y="-46" width="16" height="34" rx="3" fill="#e0b020" ${st(3)}/><rect x="-11" y="-74" width="22" height="30" rx="3" fill="#ffd23f" ${st(3)}/><ellipse cx="0" cy="-74" rx="11" ry="4" fill="#bfe6ff" ${st(2)}/></g>`,
        // the angel's feather quill
        () => `<g transform="translate(206 128) rotate(-16)"><path d="M0 4 L-3 -10 L3 -10Z" fill="#e8c66a" ${st(2)}/><path d="M0 -10 C-22 -40 -14 -84 6 -104 C10 -76 16 -40 0 -10Z" fill="#ffffff" ${st(3)}/><path d="M0 -10 Q-2 -60 6 -104" fill="none" stroke="#9b6bff" stroke-width="2"/>` +
            [0, 1, 2, 3].map(i => `<path d="M${-1 + i * 0.8} ${-26 - i * 18} l-9 -6" stroke="#c49bff" stroke-width="1.6"/>`).join("") + `<circle cx="7" cy="-102" r="3" fill="#ffd06b" class="bz-glow"/></g>`,
        // The Giant Squirrel: an acorn nearly as big as your head
        () => `<g transform="translate(204 126)"><ellipse cx="0" cy="-20" rx="20" ry="24" fill="#b9773e" ${st(3.5)}/><path d="M-24 -30 a24 16 0 0 1 48 0z" fill="#6e4429" ${st(3.5)}/><path d="M0 -46 v-10" ${st(6)}/><path d="M-10 -18 q3 -9 10 -9" stroke="#f2d2a2" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
        // Poseidon: a conch shell
        () => `<g transform="translate(204 120) rotate(-20)"><path d="M-14 0 C-22 -24 -4 -52 14 -46 C24 -42 22 -26 12 -20 C22 -14 18 0 4 4 Z" fill="#ffd7c4" ${st(3.5)}/><path d="M-6 -6 Q4 -24 12 -38 M2 0 Q10 -14 14 -24" stroke="#e8a08a" stroke-width="2.5" fill="none"/><path d="M14 -46 l6 -8" ${st(4)}/></g>`,
        // The Sandworm: an hourglass running
        () => `<g transform="translate(204 124)"><rect x="-18" y="-60" width="36" height="6" rx="2" fill="#8a5424" ${st(3)}/><rect x="-18" y="-4" width="36" height="6" rx="2" fill="#8a5424" ${st(3)}/><path d="M-13 -54 C-13 -36 -2 -32 0 -29 C2 -32 13 -36 13 -54Z M-13 -4 C-13 -22 -2 -26 0 -29 C2 -26 13 -22 13 -4Z" fill="#dff3ff" ${st(2.5)}/><path d="M-8 -50 Q0 -40 8 -50Z M-11 -4 Q0 -16 11 -4Z" fill="#e8b66d"/><path d="M0 -29 V-6" stroke="#e8b66d" stroke-width="1.6"/></g>`,
        // The Lava Beast: a pickaxe with a glowing head
        () => `<g transform="translate(204 128) rotate(-18)"><rect x="-4" y="-80" width="8" height="80" rx="3" fill="#8a5a3c" ${st(3)}/><path d="M-30 -74 Q0 -96 30 -74 L26 -68 Q0 -84 -26 -68Z" fill="#5a4448" ${st(3)}/><path d="M-30 -74 l-4 6 M30 -74 l4 6" stroke="#ff8a2a" stroke-width="3" stroke-linecap="round" class="bz-glow"/></g>`
    ];
    // the Weekly Quests' things to hold: a golden pencil and a compass
    const QUEST_ITEMS: Item[] = [
        () => `<g transform="translate(206 128) rotate(-18)"><rect x="-6" y="-66" width="12" height="64" fill="#ffcf3a" ${st(3)}/><path d="M-6 -66 L0 -84 L6 -66Z" fill="#f2d2a2" ${st(3)}/><path d="M-2 -78 L0 -84 L2 -78Z" fill="${INK}"/>` +
            `<rect x="-6" y="-8" width="12" height="8" fill="#c8ccd8" ${st(3)}/><path d="M-1.5 -60 V-12" stroke="#fff6c0" stroke-width="2.5"/><path d="${star(16, -70, 7, 3)}" fill="#fff6c0" class="bz-glow"/></g>`,
        () => `<g transform="translate(206 114)"><rect x="-3.5" y="-27" width="7" height="7" rx="2" fill="#e0b020" ${st(2.5)}/><circle r="20" fill="#e0b020" ${st(3.5)}/><circle r="14" fill="#fffaf0" ${st(2)}/>` +
            `<path d="M0 -12 L4 0 L-4 0Z" fill="#e5484d"/><path d="M0 12 L4 0 L-4 0Z" fill="#5a6474"/><circle r="2.2" fill="${INK}"/><path d="M0 -14 V-11 M14 0 H11 M0 14 V11 M-14 0 H-11" stroke="${INK}" stroke-width="1.5"/></g>`
    ];
    GIFT_TOPS.push(...QUEST_TOPS);
    GIFT_OUTFITS.push(...QUEST_OUTFITS);
    GIFT_ITEMS.push(...QUEST_ITEMS);
    // which list index each quest part has (after the 20 bosses' gifts), for Quests (quests.js)
    const QUEST_PARTS: { id: string; key: GiftKey; index: number; name?: string }[] = [
        { id: "hero-laurel", key: "top", index: 19 + GIFT_WORLDS.length },
        { id: "hero-explorer", key: "top", index: 20 + GIFT_WORLDS.length },
        { id: "hero-starsash", key: "outfit", index: 13 + GIFT_WORLDS.length },
        { id: "hero-satchel", key: "outfit", index: 14 + GIFT_WORLDS.length },
        { id: "hero-goldpencil", key: "item", index: 15 + GIFT_WORLDS.length },
        { id: "hero-compass", key: "item", index: 16 + GIFT_WORLDS.length }
    ];
    QUEST_PARTS.forEach(q => { q.name = PARTS[q.key][q.index]!; });
    const GIFT: Record<string, Record<GiftKey, number> & { body?: number }> = {};
    GIFT_WORLDS.forEach((w, i) => { GIFT[w] = { top: 19 + i, outfit: 13 + i, item: 15 + i }; });
    // Supercharged Glitch's gift comes after the quests' parts, so every part keeps its number
    const REMIX_GIFT: { top: Top; outfit: Outfit; item: Item } = {
        // spikes of raw current, a bolt standing over them
        top: (t, c, S) => { const w = Math.min(S.hw + 4, 56); return `<path d="M${120 - w} ${t + 16} L${120 - w - 4} ${t - 12} L${120 - w * 0.55} ${t} L${120 - w * 0.4} ${t - 24} L${120 - w * 0.1} ${t - 4} L${120 + w * 0.1} ${t - 4} L${120 + w * 0.4} ${t - 24} L${120 + w * 0.55} ${t} L${120 + w + 4} ${t - 12} L${120 + w} ${t + 16} Q120 ${t + 6} ${120 - w} ${t + 16}Z" fill="${c}" ${st(3.5)}/>` +
            `<g class="bz-glow"><path d="M122 ${Math.max(6, t - 40)} L110 ${t - 18} H119 L114 ${t - 2} L132 ${t - 24} H122 L128 ${Math.max(8, t - 38)}Z" fill="#f6ff3a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>`; },
        // two thick cables crossed over a glowing core
        outfit: { front: (c, S) => { const y = S.mouthY + 16, w = Math.min(S.w - 4, 50), low = Math.min(198, y + 38);
            return [`M${120 - w} ${y} Q112 ${y + 6} ${120 + w - 6} ${low}`, `M${120 + w} ${y} Q128 ${y + 6} ${120 - w + 6} ${low}`].map(d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f6ff3a" stroke-width="2.5" stroke-dasharray="6 9" stroke-linecap="round"/>`).join("") +
                `<g class="bz-glow"><circle cx="120" cy="${y + 17}" r="18" fill="#23f0ff" opacity=".25"/><circle cx="120" cy="${y + 17}" r="11" fill="#23f0ff" ${st(3.5)}/></g><circle cx="117" cy="${y + 14}" r="3.5" fill="#fff"/>`; } },
        // a little blaster with a clear barrel, a filament burning inside
        item: () => `<g transform="translate(206 106)"><g transform="rotate(-24)"><path d="M-14 -22 L18 -28 Q26 -20 18 -12 L-14 -14Z" fill="#dff3ff" fill-opacity=".55" ${st(3.5)}/><path d="M-10 -18 l5 -5 5 6 5 -7 5 6 4 -4" fill="none" stroke="#ff2a4d" stroke-width="2.5" stroke-linejoin="round"/><rect x="-21" y="-24" width="8" height="12" rx="3" fill="#ff2a4d" ${st(3)}/><path d="M-8 -24 L14 -27" stroke="#fff" stroke-width="2" opacity=".8"/></g>` +
            `<path d="M-14 -6 L10 -10 L14 0 H-16Z" fill="#5a1024" ${st(3)}/><circle cx="-3" cy="2" r="10" fill="#2a0812" ${st(3.5)}/><circle cx="-3" cy="2" r="3" fill="#f6ff3a"/><g class="bz-glow"><path d="${star(22, -44, 9, 3.5)}" fill="#f6ff3a" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/></g></g>`
    };
    GIFT.overdrive = { top: GIFT_TOPS.length + 19, outfit: GIFT_OUTFITS.length + 13, item: GIFT_ITEMS.length + 15 };
    GIFT_TOPS.push(REMIX_GIFT.top);
    GIFT_OUTFITS.push(REMIX_GIFT.outfit);
    GIFT_ITEMS.push(REMIX_GIFT.item);
    GIFT_WORLDS.push("overdrive");
    // which parts are still locked: { top: Set, outfit: Set, item: Set, body: Set } for the bosses you haven't beaten
    function locked(beaten: string[] | null): Record<GiftKey | "body", Set<number>> {
        const out = { top: new Set<number>(), outfit: new Set<number>(), item: new Set<number>(), body: new Set<number>() };
        if (!beaten) return out;
        for (const w of GIFT_WORLDS) if (!beaten.includes(w)) { for (const k of ["top", "outfit", "item"] as const) out[k].add(GIFT[w]![k]); if (GIFT[w]!.body != null) out.body.add(GIFT[w]!.body!); }
        // the Weekly Quests' parts stay locked until a quest gives them
        for (const q of QUEST_PARTS) if (!(typeof Quests !== "undefined" && Quests.owns(q.id))) out[q.key].add(q.index);
        return out;
    }
    const giftNames = (world: string) => (GIFT[world] ? [TOPS[GIFT[world].top]!, OUTFITS[GIFT[world].outfit]!, ITEMS[GIFT[world].item]!, ...(GIFT[world].body != null ? [BODIES[GIFT[world].body!]!] : [])] : null);

    // a fuzzy outline around an ellipse (fur), like the bosses'
    function fuzzy(cx: number, cy: number, rx: number, ry: number, n = 36, out = 1.06, inn = 0.95) {
        let d = "";
        for (let i = 0; i <= n; i++) {
            const a = (i / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2;
            const p = [cx + Math.cos(a) * rx * inn, cy + Math.sin(a) * ry * inn], q = [cx + Math.cos(b - Math.PI / n) * rx * out, cy + Math.sin(b - Math.PI / n) * ry * out];
            d += i === 0 ? `M${f1(p[0])} ${f1(p[1])}` : `Q${f1(q[0])} ${f1(q[1])} ${f1(p[0])} ${f1(p[1])}`;
        }
        return d + "Z";
    }

    const pick = (a: unknown[]) => Math.floor(Math.random() * a.length);
    // a random part that isn't locked (lock: a Set of locked indexes)
    const pickOpen = (list: string[], lock: Set<number>, from = 0) => { const ok = list.map((_, i) => i).filter(i => i >= from && !(lock && lock.has(i))); return ok[Math.floor(Math.random() * ok.length)]!; };
    function random(name = "Hero", beaten: string[] | null = null): Look {
        const L = locked(beaten);
        return { name, body: pickOpen(BODIES, L.body), color: COLORS[pick(COLORS)]!, eyes: pick(EYES), mouth: pick(MOUTHS), face: pick(FACES), top: pickOpen(TOPS, L.top), topColor: ACCENTS[pick(ACCENTS)]!,
            outfit: pickOpen(OUTFITS, L.outfit), outfitColor: ACCENTS[pick(ACCENTS)]!, item: pickOpen(ITEMS, L.item, 1),
            shirt: pick(SHIRTS), shirtColor: CLOTH[pick(CLOTH)]!, pants: pick(PANTS), pantsColor: CLOTH[pick(CLOTH)]! };
    }
    const DEFAULT: Look = { name: "Hero", body: 0, color: COLORS[0]!, eyes: 1, mouth: 0, face: 0, top: 1, topColor: ACCENTS[0]!, outfit: 1, outfitColor: ACCENTS[4]!, item: 1, shirt: 0, shirtColor: SHIRT_HUES[1]!, pants: 0, pantsColor: PANT_HUES[1]! };
    const hex = (c: string) => /^#[0-9a-f]{6}$/i.test(c || "");
    // a saved look, made safe to draw: unknown parts and colours fall back to the default (it's from localStorage)
    function fix(look?: unknown): Look {
        const l: Look = { ...DEFAULT, ...(look && typeof look === "object" ? look : {}) };
        for (const [k, list] of Object.entries(PARTS) as [PartKey, string[]][]) l[k] = Number.isInteger(l[k]) && l[k] >= 0 && l[k] < list.length ? l[k] : DEFAULT[k];
        for (const k of ["color", "topColor", "outfitColor", "shirtColor", "pantsColor"] as const) if (!hex(l[k])) l[k] = DEFAULT[k];
        l.name = cleanName(l.name) || "Hero";
        return l;
    }
    // names: letters, spaces, ' and -, 12 at most (shown with textContent everywhere; this is just to keep it tidy)
    const NAME_MAX = 24;
    const cleanName = (n: unknown) => String(n || "").replace(/[^A-Za-zÀ-ɏ '\-]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);

    // colour helpers: lighter and darker shades of a colour
    function shade(c: string, k: number) {
        const n = parseInt(c.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
        const out = ch.map(v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
        return "#" + out.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
    }

    // ---- the body shapes: the outline, where the head's top is, where the eyes and mouth sit ----
    // (hw: the head's half-width just under its top, for the bandana)
    const SHAPES: Shape[] = [
        { d: "M120 62 C164 62 192 92 192 134 C192 178 162 204 120 204 C78 204 48 178 48 134 C48 92 76 62 120 62Z", top: 62, eyeY: 120, mouthY: 150, w: 72, hw: 54 },
        { d: "M120 48 C158 48 178 82 178 128 C178 180 154 206 120 206 C86 206 62 180 62 128 C62 82 82 48 120 48Z", top: 48, eyeY: 108, mouthY: 140, w: 58, hw: 42 },
        { d: "M86 64 H154 Q188 64 188 98 V170 Q188 204 154 204 H86 Q52 204 52 170 V98 Q52 64 86 64Z", top: 64, eyeY: 118, mouthY: 150, w: 68, hw: 66 },
        { d: "M120 56 C158 56 176 96 186 146 C194 190 166 206 120 206 C74 206 46 190 54 146 C64 96 82 56 120 56Z", top: 56, eyeY: 116, mouthY: 148, w: 66, hw: 40 },
        { d: "M120 56 C152 56 166 78 166 112 V170 C166 196 148 206 120 206 C92 206 74 196 74 170 V112 C74 78 88 56 120 56Z", top: 56, eyeY: 108, mouthY: 138, w: 46, hw: 34 },
        { d: "M120 84 C172 84 204 112 204 150 C204 188 172 206 120 206 C68 206 36 188 36 150 C36 112 68 84 120 84Z", top: 84, eyeY: 134, mouthY: 162, w: 80, hw: 62 },
        // Strawberry: wide shoulders to a rounded point, seeds round the edge, a crown of leaves
        { d: "M120 206 C92 206 52 172 50 128 C48 92 78 66 120 66 C162 66 192 92 190 128 C188 172 148 206 120 206Z", top: 66, eyeY: 118, mouthY: 148, w: 66, hw: 52, bw: 44, fruit: "#e8344a",
          deco: () => [[78, 100], [162, 100], [62, 140], [178, 140], [80, 176], [160, 176], [102, 192], [138, 192], [100, 86], [140, 86], [66, 118], [174, 118]]
              .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="4" fill="#ffe27a" stroke="#b8862a" stroke-width="1" transform="rotate(${((x - 120) / 3).toFixed(0)} ${x} ${y})"/>`).join("") +
              `<g fill="#3fae4a" ${st(3)}><path d="M120 72 Q98 50 78 66 Q100 72 120 76Z"/><path d="M120 72 Q142 50 162 66 Q140 72 120 76Z"/><path d="M120 76 Q106 50 120 42 Q134 50 120 76Z"/></g><path d="M120 46 V34" ${st(5)}/><path d="M120 46 V34" stroke="#3fae4a" stroke-width="2.5" stroke-linecap="round"/>` },
        // Watermelon Slice: the flat cut on top, red flesh, a pale band, the green rind round the bottom, black seeds
        { d: "M44 84 H196 Q196 200 120 206 Q44 200 44 84Z", top: 84, eyeY: 120, mouthY: 148, w: 70, hw: 72, bw: 50, fruit: "#2f9e44",
          deco: () => `<path d="M50 84 H190 Q189 192 120 198 Q51 192 50 84Z" fill="#dff5c9"/><path d="M56 84 H184 Q182 184 120 190 Q58 184 56 84Z" fill="#ff5a6e"/><path d="M60 88 H180" stroke="#ffffff" stroke-width="4" opacity=".35" stroke-linecap="round"/>` +
              [[76, 104], [164, 104], [70, 140], [170, 140], [92, 172], [148, 172], [120, 182], [96, 96], [144, 96]].map(([x, y]) => `<path d="M${x} ${y - 5} Q${x + 4} ${y + 1} ${x} ${y + 5} Q${x - 4} ${y + 1} ${x} ${y - 5}Z" fill="${INK}"/>`).join("") },
        // Apple: a dip on top, a stem and a leaf
        { d: "M120 78 C138 62 186 62 190 112 C194 166 160 206 120 204 C80 206 46 166 50 112 C54 62 102 62 120 78Z", top: 70, eyeY: 120, mouthY: 150, w: 70, hw: 50, bw: 52, fruit: "#e23b3b",
          deco: () => `<path d="M120 78 Q121 62 128 52" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M120 78 Q121 62 128 52" fill="none" stroke="#7a4a2a" stroke-width="4" stroke-linecap="round"/><path d="M126 62 Q142 46 156 56 Q142 72 126 62Z" fill="#4caf50" ${st(3)}/><path d="M130 61 Q142 56 150 57" stroke="#2e7d32" stroke-width="1.5" fill="none"/>` },
        // Orange: round, dimpled peel, a little green nub on top
        { d: "M120 64 C166 64 194 96 194 136 C194 178 164 206 120 206 C76 206 46 178 46 136 C46 96 74 64 120 64Z", top: 64, eyeY: 124, mouthY: 154, w: 72, hw: 52, bw: 56, fruit: "#ff9a1f",
          deco: () => [[70, 100], [170, 100], [58, 140], [182, 140], [76, 182], [164, 182], [104, 80], [138, 80], [120, 196], [62, 120], [178, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#c66a00" opacity=".45"/>`).join("") +
              `<path d="M120 70 L112 60 L120 64 L128 60Z" fill="#4caf50" ${st(2.5)}/>` },
        // Lemon: an oval with a point at each end
        { d: "M120 72 C160 72 186 98 194 130 L206 136 L194 142 C186 182 160 204 120 204 C80 204 54 182 46 142 L34 136 L46 130 C54 98 80 72 120 72Z", top: 72, eyeY: 124, mouthY: 152, w: 70, hw: 50, bw: 54, fruit: "#ffe14d",
          deco: () => [[72, 104], [168, 104], [64, 156], [176, 156], [96, 190], [144, 190], [110, 82], [132, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#d4a800" opacity=".5"/>`).join("") },
        // Peach: soft and round, a crease down one side, a leaf
        { d: "M120 74 C132 62 186 62 192 116 C196 168 160 206 120 204 C80 206 44 168 48 116 C54 62 108 62 120 74Z", top: 70, eyeY: 122, mouthY: 152, w: 72, hw: 52, bw: 54, fruit: "#ffb38a",
          deco: () => `<path d="M112 72 C84 92 70 128 78 168" fill="none" stroke="#e07a5f" stroke-width="3" opacity=".55" stroke-linecap="round"/><path d="M120 74 Q104 54 90 60 Q102 76 120 74Z" fill="#5fae4a" ${st(3)}/>` }
    ];

    // ---------------------------------------------------------------------------------------------
    // The plushes: Chompy (Poseidon's gift) and a plush of every other boss, won by beating it. Each draws its own face
    // (own) and markings, and can wear the wardrobe below: a shirt and trousers, cut to its outline (clipped to it).
    // The same code is in web/js/hero.js and frontend/src/features/hero/hero.ts (with types): change both together.
    // ---------------------------------------------------------------------------------------------
    // a plush's eye: white, a coloured iris, a pupil and a shine
    const pEye = (x: number, y: number, r: number, iris: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${st(3)}/><circle cx="${f1(x)}" cy="${f1(y + r * 0.12)}" r="${f1(r * 0.62)}" fill="${iris}"/><circle cx="${f1(x)}" cy="${f1(y + r * 0.12)}" r="${f1(r * 0.3)}" fill="${INK}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.32)}" r="${f1(r * 0.24)}" fill="#fff"/>`;
    // an embroidered bead eye
    const bead = (x: number, y: number, rx = 5, ry = 6.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><circle cx="${f1(x - rx * 0.35)}" cy="${f1(y - ry * 0.4)}" r="${f1(rx * 0.38)}" fill="#fff"/>`;
    const eyePair = (s: string) => `<g class="bz-eyes">${s}</g>`;
    const cheeks = (y: number, gap = 34, c = "#ff6f8f") => `<ellipse cx="${120 - gap}" cy="${y}" rx="8" ry="5" fill="${c}" opacity=".4"/><ellipse cx="${120 + gap}" cy="${y}" rx="8" ry="5" fill="${c}" opacity=".4"/>`;
    const smileAt = (y: number, w = 12) => `<path d="M${120 - w} ${y} Q120 ${y + w * 0.9} ${120 + w} ${y}" fill="none" ${st(4)}/>`;
    // a soft egg-shaped body from top down to the feet (half-widths: w at the widest, bw at the bottom)
    const egg = (t: number, w: number, bw: number) => {
        const h = 206 - t, a = f1(t + h * 0.3), m = f1(t + h * 0.56), b = f1(t + h * 0.86);
        return `M120 ${t} C${f1(120 + w * 0.82)} ${t} ${120 + w} ${a} ${120 + w} ${m} C${120 + w} ${b} ${120 + bw} 206 120 206 C${120 - bw} 206 ${120 - w} ${b} ${120 - w} ${m} C${120 - w} ${a} ${f1(120 - w * 0.82)} ${t} 120 ${t}Z`;
    };
    // a lightning bolt
    const bolt = (x: number, y: number, k = 1, fill = "#ffe066") => `<path d="M${x} ${y} l${-8 * k} ${16 * k} h${7 * k} l${-6 * k} ${16 * k} l${16 * k} ${-21 * k} h${-8 * k} l${6 * k} ${-11 * k}Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;

    const PLUSH_SHAPES: Shape[] = [
        // Chompy: a tall shark plush, nearly all mouth: a pale front, a huge black mouth with a row of white teeth,
        // little eyes right out on the sides, two nostrils, gill marks, striped fins and stubby pale legs
        { d: "M120 38 C150 38 166 54 167 86 L170 180 C170 199 150 206 120 206 C90 206 70 199 70 180 L73 86 C74 54 90 38 120 38Z", top: 38, eyeY: 94, mouthY: 150, w: 48, hw: 40, bw: 50, fruit: "#9fe0dc",
          armY: 148, legs: "#e9f1ef", fin: "#6f8f8c", neck: 170, nw: 32, shirtY: 112, bib: 158,
          deco: () => `<path d="M75 104 C78 70 162 70 165 104 L166.5 182 C165.5 196 147 201 120 201 C93 201 74.5 196 73.5 182Z" fill="#e6eeec"/><path d="M75 104 C78 70 162 70 165 104" fill="none" stroke="#bdd0cd" stroke-width="1.5"/>`,
          own: () => `<path d="M104 100 H136 Q152 100 152 116 V154 Q152 170 136 170 H104 Q88 170 88 154 V116 Q88 100 104 100Z" fill="#1d1922" ${st(3.5)}/><path d="M98 160 Q120 166 142 160" stroke="#3a3442" stroke-width="2" fill="none" opacity=".6"/>` +
              `<path d="M93 104 H147 V107 L140 119 L133.5 107 L127 119 L120 107 L113 119 L106.5 107 L100 119 L93 107Z" fill="#f4f4f2" stroke="#9aa3a8" stroke-width="1.4" stroke-linejoin="round"/>` +
              eyePair(`<ellipse cx="80" cy="94" rx="4.2" ry="5.6" fill="${INK}"/><circle cx="78.8" cy="92" r="1.4" fill="#fff"/><ellipse cx="160" cy="94" rx="4.2" ry="5.6" fill="${INK}"/><circle cx="158.8" cy="92" r="1.4" fill="#fff"/>`) +
              `<circle cx="112" cy="86" r="2" fill="${INK}"/><circle cx="128" cy="86" r="2" fill="${INK}"/>` +
              `<path d="M76 146 h7 M76 151 h7 M157 146 h7 M157 151 h7" stroke="#6f8f8c" stroke-width="2.4" stroke-linecap="round"/>` },
        // the Big Eraser: a pink block in a blue sleeve, a toothy grin
        { d: "M80 72 H160 Q176 72 176 88 V190 Q176 206 160 206 H80 Q64 206 64 190 V88 Q64 72 80 72Z", top: 72, eyeY: 112, mouthY: 136, w: 56, hw: 52, bw: 56, fruit: "#ff9fb2", neck: 152, nw: 24,
          deco: () => `<path d="M64 154 H176 V190 Q176 206 160 206 H80 Q64 206 64 190Z" fill="#2f6fd0" ${st(3)}/><rect x="88" y="164" width="64" height="20" rx="4" fill="#fff" ${st(2.5)}/><path d="M96 174 h48" stroke="#2f6fd0" stroke-width="4" stroke-dasharray="6 3"/><path d="M70 80 H170" stroke="#fff" stroke-width="4" opacity=".45" stroke-linecap="round"/>`,
          own: () => eyePair(pEye(98, 112, 12, "#3a7bd5") + pEye(142, 112, 12, "#3a7bd5")) + `<path d="M86 96 l18 4 M154 96 l-18 4" ${st(4)}/>` +
              `<path d="M102 132 Q120 150 138 132Z" fill="#fff" ${st(3.5)}/><path d="M111 133 v7 M120 134 v9 M129 133 v7" stroke="${INK}" stroke-width="1.6"/>` + cheeks(130, 36) },
        // Queen Thistle: a green sprout with a crown of purple spikes and lashes
        { d: egg(78, 60, 52), top: 78, eyeY: 124, mouthY: 148, w: 60, hw: 46, bw: 52, fruit: "#5fb04a", neck: 162, nw: 22,
          back: () => Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.08 + i * 0.084), x = f1(120 + Math.cos(a) * 64), y = f1(104 + Math.sin(a) * 58); return `<path d="M120 104 L${x} ${y}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M120 104 L${x} ${y}" stroke="#a35fd6" stroke-width="3.5" stroke-linecap="round"/>`; }).join(""),
          deco: () => [[96, 104], [120, 96], [144, 104], [84, 140], [156, 140], [104, 176], [136, 176], [120, 190], [72, 170], [168, 170]].map(([x, y]) => `<path d="M${x! - 6} ${y} l6 5 l6 -5" fill="none" stroke="#3f8a34" stroke-width="2"/>`).join(""),
          own: () => eyePair(pEye(100, 124, 11, "#3fbf5f") + pEye(140, 124, 11, "#3fbf5f")) + `<path d="M89 116 l-5 -4 M92 113 l-3 -5 M151 116 l5 -4 M148 113 l3 -5" ${st(2.5)}/>` + smileAt(146, 10) + cheeks(142, 34, "#ff5fa2") },
        // Old Grumbleowl: a round owl with ear tufts, a pale face, big yellow eyes and a little beak
        { d: egg(74, 62, 54), top: 74, eyeY: 114, mouthY: 134, w: 62, hw: 48, bw: 54, fruit: "#8a5a3b", neck: 156, nw: 22, legs: "#ffb84d",
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 30} ${84} L${120 + k * 50} ${52} L${120 + k * 56} ${92}Z" fill="#6b4229" ${st(3.5)}/><path d="M${120 + k * 46} ${64} l${k * 4} -12" ${st(2.5)}/>`).join(""),
          deco: () => `<path d="M120 100 C108 86 74 88 72 114 C72 140 104 144 120 132 C136 144 168 140 168 114 C166 88 132 86 120 100Z" fill="#e8c79a"/><ellipse cx="120" cy="176" rx="34" ry="24" fill="#c9a074" opacity=".6"/>` +
              [[108, 166], [132, 166], [120, 178], [100, 184], [140, 184]].map(([x, y]) => `<path d="M${x! - 5} ${y} l5 5 l5 -5" fill="none" stroke="#6b4229" stroke-width="2"/>`).join(""),
          own: () => eyePair(pEye(100, 114, 14, "#ffc21f") + pEye(140, 114, 14, "#ffc21f")) + `<path d="M84 98 L110 104 M156 98 L130 104" ${st(4)}/><path d="M114 126 L126 126 L120 138Z" fill="#ff9f1c" ${st(2.5)}/>` },
        // King Sourgum: a lime gummy with sugar sparkles, red eyes and a sour wiggle of a mouth
        { d: "M120 68 C150 68 168 78 172 104 C180 120 184 150 178 176 C174 198 150 206 120 206 C90 206 66 198 62 176 C56 150 60 120 68 104 C72 78 90 68 120 68Z", top: 68, eyeY: 116, mouthY: 140, w: 58, hw: 46, bw: 56, fruit: "#7fd14a", neck: 156, nw: 22,
          deco: () => `<path d="M80 100 Q86 80 108 78" fill="none" stroke="#fff" stroke-width="6" opacity=".55" stroke-linecap="round"/>` + [[90, 150], [150, 96], [160, 150], [80, 180], [136, 186], [104, 92], [70, 128]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="4" fill="#fff" opacity=".8" transform="rotate(30 ${x} ${y})"/>`).join(""),
          own: () => eyePair(pEye(100, 116, 11, "#e5484d") + pEye(140, 116, 11, "#e5484d")) + `<path d="M106 140 q4 -5 7 0 q3 5 7 0 q4 -5 7 0 q3 5 7 0" fill="none" ${st(3.5)}/>` + cheeks(134, 34) },
        // the Kraken: a purple dome with spots, curly tentacles out to the sides
        { d: "M120 60 C162 60 182 96 182 138 C182 178 160 202 120 204 C80 202 58 178 58 138 C58 96 78 60 120 60Z", top: 60, eyeY: 120, mouthY: 142, w: 62, hw: 46, bw: 52, fruit: "#9a62e0", neck: 158, nw: 22, legs: "#7a45c0",
          back: () => [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([k, j]) => { const d = `M${120 + k! * 40} ${176 + j! * 12} Q${120 + k! * (76 + j! * 4)} ${180 + j! * 16} ${120 + k! * (78 + j! * 2)} ${204 + j! * 6} Q${120 + k! * (80 + j! * 2)} ${216 + j! * 4} ${120 + k! * (68 + j! * 2)} ${212 + j! * 4}`;
              return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${j ? "#8a52d0" : "#9a62e0"}" stroke-width="9" stroke-linecap="round"/><circle cx="${120 + k! * (74 + j! * 3)}" cy="${196 + j! * 12}" r="2" fill="#e8d6ff"/>`; }).join(""),
          deco: () => [[96, 84, 6], [146, 90, 5], [76, 120, 4], [164, 124, 6], [130, 72, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c8a4ff" opacity=".8"/>`).join(""),
          own: () => eyePair(pEye(100, 120, 12, "#ffd23f") + pEye(140, 120, 12, "#ffd23f")) + `<path d="M112 140 q4 5 8 0 q4 5 8 0" fill="none" ${st(3.5)}/>` + cheeks(138, 36) },
        // the Yeti: a white puff of fur with a blue face, little horns and two small fangs
        { d: fuzzy(120, 138, 64, 70, 30, 1.05, 0.96), top: 70, eyeY: 116, mouthY: 136, w: 62, hw: 46, bw: 56, fruit: "#f4f7ff", neck: 158, nw: 22, legs: "#dfe6f2",
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 30} 82 C${120 + k * 40} 60 ${120 + k * 56} 50 ${120 + k * 60} 54 C${120 + k * 54} 62 ${120 + k * 48} 72 ${120 + k * 46} 90Z" fill="#f2e6c9" ${st(3.5)}/>`).join(""),
          deco: () => `<ellipse cx="120" cy="122" rx="38" ry="30" fill="#bcd3f0" ${st(2.5)}/>`,
          own: () => eyePair(pEye(106, 114, 10, "#2f8fe0") + pEye(134, 114, 10, "#2f8fe0")) + `<ellipse cx="120" cy="126" rx="5" ry="3.5" fill="${INK}"/><path d="M108 134 Q120 148 132 134Z" fill="#7a2335" ${st(3)}/><path d="M111 135 l2.5 5 l2.5 -5Z M124 135 l2.5 5 l2.5 -5Z" fill="#fff"/>` },
        // Thunderhead: a grey storm cloud, grumpy brows, a zigzag mouth, a bolt at its side
        { d: "M70 122 C56 100 80 76 104 86 C110 62 146 60 154 84 C178 76 196 102 182 124 C188 142 184 160 176 178 C170 198 150 206 120 206 C90 206 70 198 64 178 C56 160 56 140 70 122Z", top: 70, eyeY: 122, mouthY: 144, w: 62, hw: 40, bw: 54, fruit: "#7d8a9e", neck: 160, nw: 22,
          deco: () => `<path d="M90 92 Q104 82 116 90" fill="none" stroke="#c3ccd8" stroke-width="5" stroke-linecap="round"/><path d="M140 88 Q152 82 162 92" fill="none" stroke="#c3ccd8" stroke-width="5" stroke-linecap="round"/>` + bolt(176, 150, 0.8),
          own: () => eyePair(pEye(102, 122, 11, "#ffd23f") + pEye(138, 122, 11, "#ffd23f")) + `<path d="M88 108 L112 114 M152 108 L128 114" ${st(4.5)}/><path d="M106 144 l6 -5 l6 5 l6 -5 l6 5 l6 -5" fill="none" ${st(3.5)}/>` },
        // Sir Squall: a puff of white cloud with goggles on its brow and a big bushy moustache
        { d: "M66 128 C52 108 70 84 92 90 C96 66 128 58 140 78 C160 64 188 84 180 110 C196 126 190 156 176 174 C168 198 148 206 120 206 C92 206 72 198 64 176 C50 160 52 140 66 128Z", top: 66, eyeY: 118, mouthY: 144, w: 62, hw: 44, bw: 54, fruit: "#e8f3ff", neck: 160, nw: 22,
          deco: () => `<path d="M70 160 Q80 172 96 170 M150 172 Q166 170 172 156" fill="none" stroke="#a8c8ec" stroke-width="3" stroke-linecap="round"/>`,
          own: () => `<path d="M80 96 H160" stroke="#8a5a3c" stroke-width="6"/>` + [-1, 1].map(k => `<circle cx="${120 + k * 17}" cy="94" r="11" fill="#bfe6ff" stroke="#d9a93a" stroke-width="5"/><circle cx="${120 + k * 17}" cy="94" r="11" fill="none" ${st(2)}/>`).join("") +
              eyePair(pEye(104, 120, 9, "#2f8fe0") + pEye(136, 120, 9, "#2f8fe0")) + `<path d="M120 136 C108 128 94 132 90 142 C102 140 110 144 120 140 C130 144 138 140 150 142 C146 132 132 128 120 136Z" fill="#fff" ${st(3)}/><path d="M114 146 Q120 150 126 146" fill="none" ${st(3)}/>` + cheeks(136, 38) },
        // the Sphinx: a sandy cat in a striped gold and blue headdress, lined eyes
        { d: egg(72, 58, 56), top: 72, eyeY: 122, mouthY: 144, w: 58, hw: 46, bw: 56, fruit: "#e6b46c", neck: 160, nw: 22,
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 34} 100 L${120 + k * 50} 96 L${120 + k * 74} 172 L${120 + k * 54} 176Z" fill="#ffd23f" ${st(3.5)}/>` + [[40, 122.8, 57.2, 118.8], [44, 138, 62, 134], [48, 153.2, 66.8, 149.2]].map(([a, b, c, d]) => `<path d="M${120 + k * a!} ${b} L${120 + k * c!} ${d}" stroke="#2f6fd0" stroke-width="5"/>`).join("")).join(""),
          own: () => `<path d="M66 112 C64 70 176 70 174 112 C160 100 80 100 66 112Z" fill="#ffd23f" ${st(3.5)}/>` + [0, 1, 2, 3].map(i => `<path d="M${88 + i * 21} 82 Q${92 + i * 19} 92 ${88 + i * 21} 104" fill="none" stroke="#2f6fd0" stroke-width="5"/>`).join("") +
              `<path d="M112 80 Q120 66 128 80 Q120 86 112 80Z" fill="#3fbf5f" ${st(2)}/>` + eyePair([-1, 1].map(k => `<path d="M${120 + k * 30} 124 Q${120 + k * 20} 112 ${120 + k * 8} 124 Q${120 + k * 20} 132 ${120 + k * 30} 124 l${k * 8} -3" fill="#fff" ${st(3)}/><circle cx="${120 + k * 19}" cy="123" r="4.5" fill="${INK}"/><circle cx="${120 + k * 18}" cy="121.5" r="1.4" fill="#fff"/>`).join("")) +
              `<path d="M116 136 L124 136 L120 141Z" fill="#c8572a"/>` + smileAt(144, 8) },
        // the Ringmaster: a red coat, a round face, a curly moustache and a monocle
        { d: egg(70, 60, 56), top: 70, eyeY: 110, mouthY: 136, w: 60, hw: 46, bw: 56, fruit: "#e2483c", neck: 158, nw: 24,
          deco: () => `<circle cx="120" cy="116" r="40" fill="#f6d2b0" ${st(3)}/>` + [168, 184].map(y => `<circle cx="104" cy="${y}" r="3.5" fill="#ffd23f" ${st(2)}/><circle cx="136" cy="${y}" r="3.5" fill="#ffd23f" ${st(2)}/>`).join(""),
          own: () => eyePair(bead(104, 108) + bead(136, 108)) + `<circle cx="136" cy="108" r="11" fill="#bfe6ff" fill-opacity=".3" stroke="#d9a93a" stroke-width="3.5"/><path d="M147 110 Q156 126 150 146" fill="none" stroke="#d9a93a" stroke-width="1.6"/>` +
              `<path d="M120 126 C112 118 98 120 96 128 C92 132 86 128 88 122 C84 132 96 138 104 132 C110 130 116 130 120 128 C124 130 130 130 136 132 C144 138 156 132 152 122 C154 128 148 132 144 128 C142 120 128 118 120 126Z" fill="#5a3a24" ${st(2)}/>` + smileAt(138, 7) + cheeks(124, 30) },
        // Glitch: a magenta pixel blob with square eyes and pixel teeth
        { d: "M84 74 H156 V86 H168 V98 H180 V182 H168 V196 H156 V206 H84 V196 H72 V182 H60 V98 H72 V86 H84Z", top: 74, eyeY: 116, mouthY: 142, w: 60, hw: 36, bw: 48, fruit: "#ff4fdc", neck: 160, nw: 24,
          back: () => `<path d="M150 78 C150 54 176 62 172 44" fill="none" ${st(8)}/><path d="M150 78 C150 54 176 62 172 44" fill="none" stroke="#5a2ad8" stroke-width="3.5" stroke-linecap="round"/><path d="M168 32v-7M177 32v-7" ${st(2.5)}/><rect x="163" y="31" width="19" height="15" fill="#ffe066" ${st(2.5)}/>`,
          deco: () => `<rect x="84" y="80" width="20" height="6" fill="#ffb3f0"/><rect x="66" y="104" width="6" height="18" fill="#ffb3f0"/><rect x="156" y="180" width="12" height="6" fill="#c42aa8"/><rect x="72" y="176" width="10" height="6" fill="#c42aa8"/>`,
          own: () => eyePair(`<rect x="88" y="104" width="22" height="22" fill="#fff" ${st(3)}/><rect x="99" y="111" width="9" height="11" fill="${INK}"/><rect x="130" y="104" width="22" height="22" fill="#fff" ${st(3)}/><rect x="141" y="111" width="9" height="11" fill="${INK}"/>`) +
              `<rect x="100" y="136" width="40" height="12" fill="${INK}"/><path d="M104 136 h6 v6 h-6Z M116 136 h6 v6 h-6Z M128 136 h6 v6 h-6Z" fill="#fff"/>` },
        // Mega Unit X: a little grey robot, a visor with red eyes, a grille for a mouth, two antennae
        { d: "M76 74 H164 Q174 74 174 84 V196 Q174 206 164 206 H76 Q66 206 66 196 V84 Q66 74 76 74Z", top: 74, eyeY: 110, mouthY: 140, w: 54, hw: 50, bw: 54, fruit: "#9aa3ad", neck: 158, nw: 24, legs: "#6f7882",
          back: () => `<path d="M96 76 V54 M144 76 V58" ${st(4)}/><circle cx="96" cy="52" r="6" fill="#e5484d" ${st(3)} class="bz-glow"/><circle cx="144" cy="56" r="5" fill="#3fbf5f" ${st(3)}/>`,
          deco: () => [[74, 82], [166, 82], [74, 198], [166, 198]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#5a6470"/>`).join("") + `<path d="M66 154 H174" stroke="#5a6470" stroke-width="2" opacity=".6"/>`,
          own: () => `<rect x="80" y="96" width="80" height="30" rx="10" fill="#2b2233" ${st(3)}/>` + eyePair(`<rect x="92" y="104" width="20" height="12" rx="3" fill="#ff3b3b" class="bz-glow"/><rect x="128" y="104" width="20" height="12" rx="3" fill="#ff3b3b" class="bz-glow"/>`) +
              `<rect x="100" y="134" width="40" height="14" rx="3" fill="#5a6470" ${st(2.5)}/><path d="M108 136 v10 M116 136 v10 M124 136 v10 M132 136 v10" stroke="${INK}" stroke-width="2"/>` },
        // the Phantom Librarian: a mint ghost with round glasses and a little "oh" of a mouth
        { d: "M120 60 C160 60 178 92 178 132 V194 Q170 206 160 198 Q150 190 140 200 Q130 208 120 200 Q110 208 100 200 Q90 190 80 198 Q70 206 62 194 V132 C62 92 80 60 120 60Z", top: 60, eyeY: 114, mouthY: 140, w: 58, hw: 46, bw: 58, fruit: "#bff2e4", neck: 156, nw: 22, legs: "#a5e3d2",
          deco: () => `<path d="M80 100 Q84 80 100 74" fill="none" stroke="#fff" stroke-width="6" opacity=".7" stroke-linecap="round"/>`,
          own: () => eyePair(bead(104, 114, 4.5, 6) + bead(136, 114, 4.5, 6)) + `<g fill="#fff" fill-opacity=".25" ${st(3)}><circle cx="104" cy="114" r="13"/><circle cx="136" cy="114" r="13"/></g><path d="M117 112 Q120 108 123 112" fill="none" ${st(3)}/>` +
              `<ellipse cx="120" cy="140" rx="5" ry="6.5" fill="#3b6b60" ${st(2.5)}/>` + cheeks(130, 32) },
        // Magma Wyrm: a dark little dragon, horns, bat wings, a glowing orange belly
        { d: egg(72, 58, 56), top: 72, eyeY: 114, mouthY: 138, w: 58, hw: 44, bw: 56, fruit: "#6a3f34", neck: 158, nw: 22, legs: "#4e2d25",
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 50} 118 L${120 + k * 96} 84 L${120 + k * 90} 112 L${120 + k * 104} 118 L${120 + k * 86} 132 L${120 + k * 92} 150 L${120 + k * 54} 148Z" fill="#d9542a" ${st(3.5)}/>` +
              `<path d="M${120 + k * 26} 84 C${120 + k * 30} 64 ${120 + k * 42} 54 ${120 + k * 50} 52 C${120 + k * 46} 62 ${120 + k * 42} 72 ${120 + k * 42} 90Z" fill="#f2e6c9" ${st(3)}/>`).join(""),
          deco: () => `<ellipse cx="120" cy="170" rx="34" ry="32" fill="#ffb347"/>` + [150, 162, 174, 186].map(y => `<path d="M${120 - 30 + Math.abs(y - 168) * 0.6} ${y} H${150 - Math.abs(y - 168) * 0.6}" stroke="#e07a1f" stroke-width="2"/>`).join(""),
          own: () => eyePair([-1, 1].map(k => `<circle cx="${120 + k * 20}" cy="114" r="10" fill="#ffd23f" ${st(3)}/><ellipse cx="${120 + k * 20}" cy="114" rx="2.6" ry="7" fill="${INK}"/>`).join("")) + `<circle cx="113" cy="128" r="1.8" fill="${INK}"/><circle cx="127" cy="128" r="1.8" fill="${INK}"/>` +
              smileAt(136, 12) + `<path d="M110 140.5 l3 6 l3 -6Z M124 140.5 l3 6 l3 -6Z" fill="#fff" ${st(1.5)}/>` },
        // the Void: a deep purple ball with one big eye and a ring of light round it, stars on its skin
        { d: "M120 66 C164 66 186 100 186 138 C186 180 158 206 120 206 C82 206 54 180 54 138 C54 100 76 66 120 66Z", top: 66, eyeY: 118, mouthY: 152, w: 64, hw: 48, bw: 54, fruit: "#4a2f8a", neck: 166, nw: 22, legs: "#3a2270",
          back: () => `<path d="M34 150 A88 18 -12 0 1 206 114" fill="none" stroke="#ff9f5a" stroke-width="7" opacity=".85"/>`,
          deco: () => [[80, 100], [158, 96], [70, 150], [170, 156], [100, 80], [146, 186]].map(([x, y]) => `<path d="${star(x!, y!, 4, 1.6, 4)}" fill="#fff" opacity=".85"/>`).join(""),
          own: () => eyePair(`<circle cx="120" cy="118" r="27" fill="#fff" ${st(3.5)}/><circle cx="120" cy="121" r="17" fill="#9b6bff"/><circle cx="120" cy="121" r="8" fill="#0b0218"/><circle cx="113" cy="112" r="5" fill="#fff"/>`) + smileAt(152, 7) +
              `<path d="M206 114 A88 18 -12 0 1 34 150" fill="none" stroke="#ffc24a" stroke-width="7" stroke-linecap="round"/>` },
        // the Cursed Angel: a pale plush with wide wings, a gold mask across violet eyes
        { d: egg(72, 56, 54), top: 72, eyeY: 116, mouthY: 140, w: 56, hw: 44, bw: 54, fruit: "#f1eaff", neck: 158, nw: 22, legs: "#d8ccf2",
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 44} 120 C${120 + k * 70} 70 ${120 + k * 104} 70 ${120 + k * 108} 96 C${120 + k * 100} 104 ${120 + k * 106} 116 ${120 + k * 98} 124 C${120 + k * 92} 132 ${120 + k * 96} 144 ${120 + k * 84} 150 C${120 + k * 70} 154 ${120 + k * 56} 150 ${120 + k * 48} 146Z" fill="#fbf7ff" ${st(3.5)}/>` +
              `<path d="M${120 + k * 60} 112 Q${120 + k * 80} 96 ${120 + k * 96} 100 M${120 + k * 58} 128 Q${120 + k * 76} 120 ${120 + k * 90} 124" fill="none" stroke="#c9b6ee" stroke-width="2.5"/>`).join(""),
          deco: () => `<path d="M64 128 C60 84 82 72 120 72 C158 72 180 84 176 128 C168 102 146 92 120 92 C94 92 72 102 64 128Z" fill="#fff" stroke="#d6c8f2" stroke-width="2"/>`,
          own: () => `<path d="M80 108 Q120 98 160 108 L156 126 Q140 132 128 124 Q120 120 112 124 Q100 132 84 126Z" fill="#e8c66a" ${st(3)}/>` + eyePair(`<circle cx="102" cy="116" r="5" fill="#7a3cff"/><circle cx="138" cy="116" r="5" fill="#7a3cff"/><circle cx="100.5" cy="114.5" r="1.6" fill="#fff"/><circle cx="136.5" cy="114.5" r="1.6" fill="#fff"/>`) +
              smileAt(140, 8) + cheeks(136, 30, "#b48cff") },
        // the Giant Squirrel: an orange squirrel, a huge fluffy tail, a cream muzzle and buck teeth
        { d: egg(74, 58, 56), top: 74, eyeY: 114, mouthY: 136, w: 58, hw: 44, bw: 56, fruit: "#d8782a", neck: 158, nw: 22, legs: "#b85f1c",
          back: () => `<path d="M76 190 C30 196 20 150 34 118 C44 92 30 70 50 58 C72 46 92 66 84 92 C78 112 70 128 84 150Z" fill="#c8681c" ${st(4)}/><path d="M48 80 C60 72 74 80 70 96 M40 120 C48 110 58 116 58 128" fill="none" stroke="#f6d7b0" stroke-width="3" stroke-linecap="round"/>` +
              [-1, 1].map(k => `<path d="M${120 + k * 22} 84 L${120 + k * 38} 52 L${120 + k * 48} 88Z" fill="#c8681c" ${st(3.5)}/><path d="M${120 + k * 28} 80 L${120 + k * 37} 62 L${120 + k * 42} 82Z" fill="#ffb0a0"/>`).join(""),
          deco: () => `<ellipse cx="120" cy="132" rx="26" ry="18" fill="#f6d7b0"/><ellipse cx="120" cy="180" rx="30" ry="22" fill="#f6d7b0"/>`,
          own: () => eyePair(bead(100, 112, 6, 7.5) + bead(140, 112, 6, 7.5)) + `<path d="M115 124 L125 124 L120 130Z" fill="#5a2a1a" ${st(2)}/><path d="M120 130 V134 M110 134 Q120 140 130 134" fill="none" ${st(3)}/>` +
              `<rect x="114" y="136" width="6" height="8" rx="1.5" fill="#fff" ${st(2)}/><rect x="120" y="136" width="6" height="8" rx="1.5" fill="#fff" ${st(2)}/>` + cheeks(128, 34) },
        // the Sandworm: a tall ringed worm, a round mouth full of little teeth, two small eyes above it
        { d: "M120 46 C150 46 166 62 166 92 V184 C166 200 148 206 120 206 C92 206 74 200 74 184 V92 C74 62 90 46 120 46Z", top: 46, eyeY: 64, mouthY: 104, w: 46, hw: 38, bw: 46, fruit: "#d9a05a", neck: 132, nw: 22, armY: 138, legs: "#b8803c",
          deco: () => [120, 140, 160, 180].map(y => `<path d="M75 ${y} Q120 ${y + 10} 165 ${y}" fill="none" stroke="#a86a2c" stroke-width="2.5"/>`).join(""),
          own: () => eyePair(bead(104, 64, 4, 5) + bead(136, 64, 4, 5)) + `<circle cx="120" cy="96" r="20" fill="#5a2418" ${st(3.5)}/>` +
              Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, x = 120 + Math.cos(a) * 17, y = 96 + Math.sin(a) * 17, x2 = 120 + Math.cos(a) * 9, y2 = 96 + Math.sin(a) * 9, p = 0.32;
                  return `<path d="M${f1(x + Math.cos(a + Math.PI / 2) * 17 * p)} ${f1(y + Math.sin(a + Math.PI / 2) * 17 * p)} L${f1(x2)} ${f1(y2)} L${f1(x - Math.cos(a + Math.PI / 2) * 17 * p)} ${f1(y - Math.sin(a + Math.PI / 2) * 17 * p)}Z" fill="#fff4dc"/>`; }).join("") + cheeks(84, 30) },
        // the Lava Beast: a charcoal rock with lava glowing through its cracks, horns and glowing eyes
        { d: "M120 70 C152 68 176 86 178 116 C182 140 182 168 172 186 C162 202 144 206 120 206 C96 206 78 202 68 186 C58 168 58 140 62 116 C64 86 88 72 120 70Z", top: 70, eyeY: 114, mouthY: 140, w: 60, hw: 46, bw: 54, fruit: "#4a3f45", neck: 160, nw: 22, legs: "#3a3036",
          back: () => [-1, 1].map(k => `<path d="M${120 + k * 32} 82 C${120 + k * 38} 60 ${120 + k * 56} 46 ${120 + k * 66} 46 C${120 + k * 60} 58 ${120 + k * 52} 72 ${120 + k * 52} 92Z" fill="#2e262a" ${st(3.5)}/><path d="M${120 + k * 66} 46 l${-k * 7} 6" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/>`).join(""),
          deco: () => `<g class="bz-glow">` + [`M70 120 L82 132 L76 146 L88 158`, `M170 126 L158 138 L166 150 L154 164`, `M96 178 L110 186 L104 198`, `M146 80 L140 92 L150 98`].map(d => `<path d="${d}" fill="none" stroke="#ff7a1f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffe066" stroke-width="1.6" stroke-linecap="round"/>`).join("") + `</g>`,
          own: () => eyePair(`<g class="bz-glow">${pEye(102, 114, 10, "#ff9f1c")}${pEye(138, 114, 10, "#ff9f1c")}</g>`) + `<path d="M88 100 L110 106 M152 100 L130 106" ${st(4.5)}/><path d="M104 136 Q120 150 136 136Z" fill="#ff7a1f" ${st(3)}/><path d="M108 137 l3 5 l3 -5Z M126 137 l3 5 l3 -5Z" fill="#fff"/>` },
        // Supercharged Glitch: a red pixel blob with lightning bolts for antennae, yellow eyes and a jagged grin
        { d: "M80 76 H160 V88 H172 V100 H184 V176 H172 V190 H160 V206 H80 V190 H68 V176 H56 V100 H68 V88 H80Z", top: 76, eyeY: 116, mouthY: 142, w: 62, hw: 40, bw: 46, fruit: "#ff3a5a", neck: 160, nw: 24, legs: "#c41e3e",
          back: () => `<g class="bz-glow">${bolt(94, 48)}${bolt(146, 48, -1)}</g>`,
          deco: () => `<rect x="80" y="82" width="22" height="6" fill="#ff9aab"/><rect x="62" y="106" width="6" height="18" fill="#ff9aab"/><rect x="160" y="176" width="12" height="6" fill="#9a1030"/><path d="M150 96 L158 108 L152 116" fill="none" stroke="#f6ff3a" stroke-width="2"/>`,
          own: () => eyePair(`<rect x="86" y="104" width="24" height="20" fill="#f6ff3a" ${st(3)}/><rect x="97" y="109" width="9" height="10" fill="${INK}"/><rect x="130" y="104" width="24" height="20" fill="#f6ff3a" ${st(3)}/><rect x="141" y="109" width="9" height="10" fill="${INK}"/>`) +
              `<path d="M98 134 H142 V144 L136 150 L130 144 L124 150 L118 144 L112 150 L106 144 L100 150 L98 144Z" fill="${INK}"/><path d="M102 134 h6 v5 h-6Z M114 134 h6 v5 h-6Z M126 134 h6 v5 h-6Z" fill="#fff"/>` }
    ];
    // their names on the Body row, in the order above, and the boss whose defeat gives each one
    const PLUSHES = ["Chompy", "Little Eraser", "Thistlebud", "Owlet", "Gummy Prince", "Krakie", "Yeti Cub", "Drizzle", "Gusty", "Sphinxie", "Ringo", "Pixel", "Unit Mini", "Specs", "Wyrmling", "Voidling", "Cherub", "Nutkin", "Wiggles", "Ember", "Zappy"];
    const PLUSH_WORLDS = ["atlantis", "paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "robot", "library", "volcano", "space", "rift", "hollow", "dunes", "cave", "overdrive"];
    PLUSH_WORLDS.forEach((w, i) => { GIFT[w]!.body = BODIES.length + i; });
    BODIES.push(...PLUSHES);
    SHAPES.push(...PLUSH_SHAPES);

    // ---- the wardrobe (plushes only): shirts and trousers, filled across the body and clipped to its outline ----
    // S.shirtY: where a shirt starts; S.neck and S.nw: the middle of the neckline and its half-width (collars sit there);
    // S.waist: where trousers start; S.bib: the top of the overalls' bib
    type Wear = { back?: (c: string, S: Shape) => string; front?: (c: string, S: Shape) => string; over?: (c: string, S: Shape) => string; sleeve?: "short" | "long"; sc?: (c: string) => string; cuff?: string };
    const neckOf = (S: Shape) => ({ n: S.neck || S.mouthY + 22, w: S.nw || 22, y0: S.shirtY || (S.neck || S.mouthY + 22) - 4, wa: S.waist || 182 });
    const fabric = (c: string, y: number) => `<path d="M0 ${y} Q120 ${y + 10} 240 ${y} V240 H0Z" fill="${c}" ${st(3.5)}/>`;
    const collar = (c: string, n: number, w: number, spread = 1) => [-1, 1].map(k => `<path d="M120 ${n + 1} L${120 + k * (w + 4)} ${n - 9} L${120 + k * (w + 2 + 6 * spread)} ${n + 6} L${f1(120 + k * (10 + 8 * spread))} ${n + 18}Z" fill="${c}" ${st(3)}/>`).join("");
    const buttons = (x: number, from: number, to: number, gap = 10, c = "#fff") => { let s = ""; for (let y = from; y <= to; y += gap) s += `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" ${st(1.8)}/>`; return s; };
    const flower = (x: number, y: number, c: string) => [0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 - 1.5708; return `<circle cx="${f1(x + Math.cos(a) * 5)}" cy="${f1(y + Math.sin(a) * 5)}" r="4.2" fill="${c}"/>`; }).join("") + `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffd23f"/>`;
    const SHIRT_ART: (Wear | null)[] = [
        null,
        // Collar Shirt: a polo, a collar round the neck and a short placket of buttons
        { sleeve: "short", front: (c, S) => { const { y0 } = neckOf(S); return fabric(c, y0); },
          over: (c, S) => { const { n, w } = neckOf(S); return `<rect x="115" y="${n + 4}" width="10" height="20" rx="2" fill="${shade(c, -0.12)}" ${st(2)}/>` + buttons(120, n + 10, n + 20, 9) + collar(c, n, w); } },
        // Button-Up: buttons all the way down, a pocket, long sleeves with cuffs
        { sleeve: "long", cuff: "#ffffff", front: (c, S) => { const { y0, n, w } = neckOf(S); return fabric(c, y0) + `<path d="M${120 + w + 4} ${n + 12} h14 v12 q-7 4 -14 0Z" fill="${shade(c, -0.08)}" ${st(2)}/>`; },
          over: (c, S) => { const { n, w, wa } = neckOf(S); return `<path d="M120 ${n + 4} V${wa}" stroke="${shade(c, -0.25)}" stroke-width="2"/>` + buttons(120, n + 12, wa - 6, 11) + collar(c, n, w, 0.4); } },
        // Hawaiian Shirt: flowers all over, a wide open collar
        { sleeve: "short", front: (c, S) => { const { y0 } = neckOf(S); let s = fabric(c, y0); for (let y = y0 + 12, r = 0; y < 214; y += 20, r++) for (let x = 40 + (r % 2) * 18; x < 210; x += 36) s += flower(x, y, r % 2 ? "#ffffff" : "#ffd23f"); return s; },
          over: (c, S) => { const { n, w } = neckOf(S); return collar(shade(c, 0.15), n, w + 4, 1.6); } },
        // Striped Tee: a crew neck and stripes round it
        { sleeve: "short", front: (c, S) => { const { y0 } = neckOf(S); let s = fabric(c, y0); for (let y = y0 + 10; y < 214; y += 12) s += `<path d="M0 ${y} Q120 ${y + 10} 240 ${y}" stroke="${shade(c, 0.75)}" stroke-width="5" fill="none"/>`; return s; },
          over: (c, S) => { const { n, w } = neckOf(S); const d = `M${120 - w - 2} ${n - 4} Q120 ${n + 12} ${120 + w + 2} ${n - 4}`; return `<path d="${d}" fill="none" ${st(9)}/><path d="${d}" fill="none" stroke="${shade(c, -0.2)}" stroke-width="5" stroke-linecap="round"/>`; } },
        // Hoodie: a hood up behind the head, a pocket at the front, drawstrings, long sleeves
        { sleeve: "long", back: (c, S) => `<path d="M${120 - S.hw - 22} ${S.eyeY + 28} C${120 - S.hw - 28} ${S.top - 54} ${120 + S.hw + 28} ${S.top - 54} ${120 + S.hw + 22} ${S.eyeY + 28}Z" fill="${shade(c, -0.15)}" ${st(4)}/><path d="M${120 - S.hw - 12} ${S.eyeY + 20} C${120 - S.hw - 16} ${S.top - 38} ${120 + S.hw + 16} ${S.top - 38} ${120 + S.hw + 12} ${S.eyeY + 20}" fill="none" stroke="${shade(c, -0.35)}" stroke-width="2.5"/>`,
          front: (c, S) => { const { y0, wa } = neckOf(S); return fabric(c, y0) + `<path d="M92 ${wa - 2} L98 ${wa - 26} H142 L148 ${wa - 2}Z" fill="${shade(c, -0.1)}" ${st(2.5)}/>`; },
          over: (c, S) => { const { n } = neckOf(S); return [-1, 1].map(k => `<path d="M${120 + k * 9} ${n} q${k * 2} 10 0 ${20}" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="${120 + k * 9 - 2}" y="${n + 20}" width="4" height="6" rx="1" fill="${INK}"/>`).join("") + `<path d="M${120 - 22} ${n - 3} Q120 ${n + 8} ${120 + 22} ${n - 3}" fill="none" stroke="${shade(c, -0.3)}" stroke-width="4" stroke-linecap="round"/>`; } },
        // Sweater Vest: a white shirt underneath, a V-neck vest with diamonds over it
        { sleeve: "short", sc: () => "#f4f1ea", front: (c, S) => { const { y0, n, w, wa } = neckOf(S); let s = fabric("#f4f1ea", y0) + `<path d="M0 ${y0 + 6} H${120 - w - 6} L120 ${Math.min(n + 26, wa - 4)} L${120 + w + 6} ${y0 + 6} H240 V240 H0Z" fill="${c}" ${st(3)}/>`;
              for (let y = y0 + 16, r = 0; y < 210; y += 16, r++) for (let x = 48 + (r % 2) * 12; x < 200; x += 24) s += `<path d="M${x} ${y - 7} L${x + 6} ${y} L${x} ${y + 7} L${x - 6} ${y}Z" fill="${shade(c, 0.3)}"/>`; return s; },
          over: (_c, S) => { const { n, w } = neckOf(S); return collar("#f4f1ea", n, w, 0.6); } },
        // Varsity Jacket: cream sleeves, a striped collar and hem, snaps, a big letter on the chest
        { sleeve: "long", sc: () => "#f4f1ea", cuff: "#2b2233", front: (c, S) => { const { y0, n, w, wa } = neckOf(S); const x = 120 - w - 12;
              return fabric(c, y0) + `<path d="M0 ${wa - 12} H240" stroke="#f4f1ea" stroke-width="5"/><path d="M0 ${wa - 6} H240" stroke="${INK}" stroke-width="2"/>` + `<circle cx="${x}" cy="${n + 14}" r="9" fill="#f4f1ea" ${st(2.5)}/><path d="M${x + 4} ${n + 9} Q${x - 5} ${n + 7} ${x - 3} ${n + 13} Q${x + 5} ${n + 15} ${x + 3} ${n + 19} Q${x - 2} ${n + 22} ${x - 5} ${n + 18}" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`; },
          over: (c, S) => { const { n, w, wa } = neckOf(S); const d = `M${120 - w - 2} ${n - 4} Q120 ${n + 12} ${120 + w + 2} ${n - 4}`; return `<path d="${d}" fill="none" ${st(10)}/><path d="${d}" fill="none" stroke="#f4f1ea" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>` + buttons(120, n + 14, wa - 16, 11, "#d9d4c8"); } },
        // Tuxedo: a jacket with satin lapels over a white shirt front, a bow tie
        { sleeve: "long", cuff: "#ffffff", front: (c, S) => { const { y0, n, w, wa } = neckOf(S); return fabric(c, y0) + `<path d="M${120 - w} ${n - 4} L120 ${wa} L${120 + w} ${n - 4}Z" fill="#fbfaf6" ${st(2.5)}/>` +
              [-1, 1].map(k => `<path d="M${120 + k * w} ${n - 4} L${120 + k * 6} ${wa - 4} L${120 + k * (w + 14)} ${n + 20}Z" fill="${shade(c, 0.18)}" ${st(2.5)}/>`).join(""); },
          over: (_c, S) => { const { n, wa } = neckOf(S); return buttons(120, n + 16, wa - 10, 10, INK) + `<path d="M120 ${n + 4} L106 ${n - 3} V${n + 11}Z M120 ${n + 4} L134 ${n - 3} V${n + 11}Z" fill="${INK}"/><circle cx="120" cy="${n + 4}" r="3.5" fill="${INK}"/>`; } }
    ];
    // trousers: the part over the body (front), the legs (legs: over the hero's legs), and the length of the legs
    type Pants = { front: (c: string, S: Shape) => string; legs: (c: string) => string; over?: (c: string, S: Shape) => string };
    const legPair = (c: string, end: number, extra = (_x: number) => "") => [88, 126].map(x => `<path d="M${x} 190 H${x + 26} V${end - 3} Q${x + 26} ${end} ${x + 23} ${end} H${x + 3} Q${x} ${end} ${x} ${end - 3}Z" fill="${c}" ${st(3.5)}/>${extra(x)}`).join("");
    const belt = (wa: number, c: string, buckle = "#d9b44a") => `<rect x="0" y="${wa}" width="240" height="7" fill="${c}" ${st(2.5)}/><rect x="114" y="${wa - 1}" width="12" height="9" rx="1.5" fill="none" stroke="${buckle}" stroke-width="2.5"/>`;
    const lower = (c: string, wa: number) => `<path d="M0 ${wa} H240 V240 H0Z" fill="${c}" ${st(3.5)}/>`;
    const PANT_ART: (Pants | null)[] = [
        null,
        // Khakis: a brown belt, front pockets, a crease down each leg
        { front: (c, S) => { const { wa } = neckOf(S); return lower(c, wa) + `<path d="M84 ${wa + 6} q6 10 0 18 M156 ${wa + 6} q-6 10 0 18" fill="none" stroke="${shade(c, -0.3)}" stroke-width="2"/>` + belt(wa, "#7a4a2a"); },
          legs: c => legPair(c, 212, x => `<path d="M${x + 13} 194 V209" stroke="${shade(c, -0.25)}" stroke-width="1.8"/>`) },
        // Overalls: a bib with a pocket, straps up over the shoulders, brass buttons, rolled cuffs
        { front: (c, S) => { const { n, w, y0, wa } = neckOf(S); const bt = S.bib || n + 6, bw = w + 6, dk = shade(c, -0.25);
              return lower(c, wa) + `<path d="M${120 - bw} ${bt} H${120 + bw} V${wa + 2} H${120 - bw}Z" fill="${c}" ${st(3)}/><path d="M${120 - 12} ${bt + 10} H${120 + 12} V${bt + 22} Q120 ${bt + 26} ${120 - 12} ${bt + 22}Z" fill="${dk}" ${st(2)}/>` +
                  [-1, 1].map(k => `<path d="M${120 + k * (bw - 4)} ${bt + 4} L${120 + k * (bw + 2)} ${y0 - 14}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M${120 + k * (bw - 4)} ${bt + 4} L${120 + k * (bw + 2)} ${y0 - 14}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join("") +
                  `<path d="M0 ${wa + 2} H240" stroke="${dk}" stroke-width="2" stroke-dasharray="4 3"/>`; },
          over: (_c, S) => { const { n, w } = neckOf(S); const bt = S.bib || n + 6; return [-1, 1].map(k => `<circle cx="${120 + k * (w + 2)}" cy="${bt + 5}" r="3.6" fill="#f2c56b" ${st(2)}/>`).join(""); },
          legs: c => legPair(c, 212, x => `<rect x="${x}" y="203" width="26" height="7" fill="${shade(c, 0.35)}" ${st(2)}/>`) },
        // Jeans: belt loops, orange stitching, pockets, a cuff
        { front: (c, S) => { const { wa } = neckOf(S); return lower(c, wa) + `<path d="M0 ${wa + 7} H240" stroke="#f0a040" stroke-width="1.6" stroke-dasharray="3 3"/><path d="M84 ${wa + 6} q8 10 0 20 M156 ${wa + 6} q-8 10 0 20" fill="none" stroke="#f0a040" stroke-width="1.6"/><path d="M120 ${wa + 6} V206" stroke="${shade(c, -0.3)}" stroke-width="2"/>` +
              [96, 112, 128, 144].map(x => `<rect x="${x - 2}" y="${wa - 1}" width="4" height="8" fill="${c}" ${st(1.5)}/>`).join(""); },
          legs: c => legPair(c, 212, x => `<path d="M${x + 4} 196 V206 M${x + 22} 196 V206" stroke="#f0a040" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M${x} 205 H${x + 26}" stroke="${shade(c, 0.3)}" stroke-width="3"/>`) },
        // Cargo Shorts: short legs with big pockets, a canvas belt
        { front: (c, S) => { const { wa } = neckOf(S); return lower(c, wa) + belt(wa, "#3a3a3a", "#c9ccd2"); },
          legs: c => legPair(c, 204, x => `<rect x="${x + 5}" y="192" width="16" height="9" rx="2" fill="${shade(c, -0.1)}" ${st(2)}/>`) },
        // Sweatpants: a drawstring, a stripe down each side, gathered cuffs
        { front: (c, S) => { const { wa } = neckOf(S); return lower(c, wa) + `<path d="M0 ${wa + 5} H240" stroke="${shade(c, -0.2)}" stroke-width="6"/><path d="M116 ${wa + 5} q-4 10 -8 14 M124 ${wa + 5} q4 10 8 14" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`; },
          legs: c => legPair(c, 212, x => `<path d="M${x + 2} 192 V204" stroke="#fff" stroke-width="3"/><rect x="${x}" y="205" width="26" height="6" rx="3" fill="${shade(c, -0.2)}" ${st(2)}/>`) },
        // Swim Trunks: short, with white waves, a drawstring
        { front: (c, S) => { const { wa } = neckOf(S); let s = lower(c, wa); for (let y = wa + 10; y < 214; y += 9) s += `<path d="M0 ${y} q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>`;
              return s + `<path d="M116 ${wa + 3} q-3 8 -6 12 M124 ${wa + 3} q3 8 6 12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`; },
          legs: c => legPair(c, 203, x => `<path d="M${x + 2} 198 q6 -4 11 0 t11 0" fill="none" stroke="#fff" stroke-width="2"/>`) },
        // Suit Pants: a black belt, pressed creases
        { front: (c, S) => { const { wa } = neckOf(S); return lower(c, wa) + belt(wa, "#1c181f", "#c9ccd2"); },
          legs: c => legPair(c, 213, x => `<path d="M${x + 13} 193 V211" stroke="${shade(c, 0.3)}" stroke-width="1.6"/>`) }
    ];
    // a point along a quadratic curve (for sleeves along an arm)
    const qAt = (p: number[][], t: number) => [0, 1].map(j => (1 - t) * (1 - t) * p[0]![j]! + 2 * t * (1 - t) * p[1]![j]! + t * t * p[2]![j]!);
    const qPart = (p: number[][], t: number) => { const m = [0, 1].map(j => p[0]![j]! + (p[1]![j]! - p[0]![j]!) * t), e = qAt(p, t); return `M${f1(p[0]![0]!)} ${f1(p[0]![1]!)} Q${f1(m[0]!)} ${f1(m[1]!)} ${f1(e[0]!)} ${f1(e[1]!)}`; };
    const armPath = (S: Shape, side: number) => { const ay = S.armY || S.eyeY + 38; return side < 0 ? [[120 - S.w + 6, ay], [120 - S.w - 18, ay + 14], [120 - S.w - 18, ay + 34]] : [[120 + S.w - 6, ay], [120 + S.w + 22, ay + 2], [206, 128]]; };
    // a sleeve along one arm, and Chompy's fin stripes
    function sleeve(l: Look, S: Shape, side: number) {
        let s = "";
        const p = armPath(S, side), sh = SHIRT_ART[l.shirt];
        if (sh && sh.sleeve) {
            const c = sh.sc ? sh.sc(l.shirtColor) : l.shirtColor, t = sh.sleeve === "long" ? 0.8 : 0.5, d = qPart(p, t), d2 = qPart(p, t - 0.08), cuff = sh.cuff || shade(c, -0.18);
            s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${cuff}" stroke-width="17" stroke-linecap="round"/><path d="${d2}" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="round"/>`;
        }
        if (S.fin) { const [x, y] = side < 0 ? qAt(p, 0.92) : [206, 128]; s += `<path d="M${f1(x! - 6)} ${f1(y! - 3)} h12 M${f1(x! - 6)} ${f1(y! + 3)} h12" stroke="${S.fin}" stroke-width="2.6" stroke-linecap="round"/>`; }
        return s;
    }
    // the wardrobe's layers: behind the body (a hood), the legs, across the body (clipped to it), and over the face's edge
    function wearBack(l: Look, S: Shape) { const sh = SHIRT_ART[l.shirt]; return sh && sh.back ? sh.back(l.shirtColor, S) : ""; }
    function wearLegs(l: Look) { const pa = PANT_ART[l.pants]; return pa ? pa.legs(l.pantsColor) : ""; }
    function wearFront(l: Look, S: Shape, id: string) {
        const sh = SHIRT_ART[l.shirt], pa = PANT_ART[l.pants];
        if (!sh && !pa) return "";
        return `<defs><clipPath id="${id}"><path d="${S.d}"/></clipPath></defs><g clip-path="url(#${id})">${sh && sh.front ? sh.front(l.shirtColor, S) : ""}${pa ? pa.front(l.pantsColor, S) : ""}</g><path d="${S.d}" fill="none" ${st(4.5)}/>`;
    }
    function wearOver(l: Look, S: Shape) { const sh = SHIRT_ART[l.shirt], pa = PANT_ART[l.pants]; return (pa && pa.over ? pa.over(l.pantsColor, S) : "") + (sh && sh.over ? sh.over(l.shirtColor, S) : ""); }

    function eyes(kind: number, y: number) {
        const g = 24;
        let s = `<g class="bz-eyes">`;
        for (const k of [-1, 1]) {
            const x = 120 + k * g;
            if (kind === 0) s += `<ellipse cx="${x}" cy="${y}" rx="7" ry="9" fill="${INK}"/><circle cx="${x - 2.5}" cy="${y - 3.5}" r="2.4" fill="#fff"/>`;
            if (kind === 1) s += `<circle cx="${x}" cy="${y}" r="14" fill="#fff" ${st(3.5)}/><circle cx="${x + k * 1.5}" cy="${y + 2}" r="8.5" fill="#3a7bd5"/><circle cx="${x + k * 1.5}" cy="${y + 2}" r="4.2" fill="${INK}"/><circle cx="${x - 3.5}" cy="${y - 4}" r="3" fill="#fff"/>`;
            if (kind === 2) s += `<path d="M${x - 10} ${y + 3} Q${x} ${y - 9} ${x + 10} ${y + 3}" fill="none" ${st(5)}/>`;
            if (kind === 3) s += `<circle cx="${x}" cy="${y}" r="13" fill="#fff" ${st(3.5)}/><path d="${star(x, y + 1, 8, 3.4)}" fill="#ffc21f" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
            if (kind === 4) s += `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="7" fill="${INK}"/><circle cx="${x - 2}" cy="${y - 3}" r="2" fill="#fff"/>`;
            if (kind === 5) s += `<path d="M${x - 10} ${y} A10 10 0 0 0 ${x + 10} ${y}Z" fill="${INK}"/><path d="M${x - 12} ${y} H${x + 12}" ${st(4)}/>`;
            if (kind === 6) s += k < 0 ? `<ellipse cx="${x}" cy="${y}" rx="7" ry="9" fill="${INK}"/><circle cx="${x - 2.5}" cy="${y - 3.5}" r="2.4" fill="#fff"/>`
                : `<path d="M${x + 8} ${y - 7} L${x - 6} ${y} L${x + 8} ${y + 7}" fill="none" ${st(4.5)}/>`;
            if (kind === 9) s += `<path d="M${x} ${y + 9} C${x - 15} ${y - 2} ${x - 7} ${y - 13} ${x} ${y - 5} C${x + 7} ${y - 13} ${x + 15} ${y - 2} ${x} ${y + 9}Z" fill="#ff4d6d" ${st(3)}/><circle cx="${x - 5}" cy="${y - 5}" r="2" fill="#fff"/>`;
            if (kind === 10) s += `<path d="M${x} ${y} m-1.5 0 a1.5 1.5 0 1 1 3 0 a4 4 0 1 1 -8 0 a6.5 6.5 0 1 1 13 0 a9 9 0 1 1 -18 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
            if (kind === 8) s += `<ellipse cx="${x}" cy="${y + 2}" rx="6.5" ry="8" fill="${INK}"/><circle cx="${x - 2}" cy="${y - 1}" r="2.2" fill="#fff"/><path d="M${x - 11} ${y - (k < 0 ? 17 : 10)} L${x + 11} ${y - (k < 0 ? 10 : 17)}" ${st(5)}/>`;
        }
        s += `</g>`;
        if (kind === 11) s += `<g class="bz-eyes"><circle cx="120" cy="${y}" r="19" fill="#fff" ${st(4)}/><circle cx="121" cy="${y + 2}" r="11" fill="#3fbf5f"/><circle cx="121" cy="${y + 2}" r="5.5" fill="${INK}"/><circle cx="115" cy="${y - 5}" r="4" fill="#fff"/></g><path d="M100 ${y - 24} Q120 ${y - 32} 140 ${y - 24}" fill="none" ${st(4.5)}/>`;
        if (kind === 7) s += `<g ${st(3.5)}><rect x="${120 - g - 18}" y="${y - 11}" width="36" height="22" rx="9" fill="${INK}"/><rect x="${120 + g - 18}" y="${y - 11}" width="36" height="22" rx="9" fill="${INK}"/></g>` +
            `<path d="M${120 - g + 18} ${y - 4} Q120 ${y - 9} ${120 + g - 18} ${y - 4}" fill="none" ${st(4)}/><path d="M${120 - g - 10} ${y - 4} l8 -3 M${120 + g - 10} ${y - 4} l8 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
        if (kind === 4) s += `<g fill="#bfe6ff" fill-opacity=".35" ${st(4)}><circle cx="${120 - g}" cy="${y}" r="16"/><circle cx="${120 + g}" cy="${y}" r="16"/></g><path d="M${120 - g + 16} ${y - 2} Q120 ${y - 8} ${120 + g - 16} ${y - 2}" fill="none" ${st(4)}/>`;
        return s;
    }
    function star(cx: number, cy: number, R: number, r: number, n = 5) {
        let d = "";
        for (let i = 0; i < n * 2; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R;
            d += (i ? "L" : "M") + f1(cx + Math.cos(a) * rr) + " " + f1(cy + Math.sin(a) * rr);
        }
        return d + "Z";
    }
    function mouth(kind: number, y: number) {
        if (kind === 0) return `<path d="M106 ${y} Q120 ${y + 14} 134 ${y}" fill="none" ${st(4.5)}/>`;
        if (kind === 1) return `<path d="M103 ${y - 2} Q120 ${y} 137 ${y - 2} Q134 ${y + 20} 120 ${y + 20} Q106 ${y + 20} 103 ${y - 2}Z" fill="#7a2335" ${st(4)}/><path d="M110 ${y + 13} Q120 ${y + 7} 130 ${y + 13} Q126 ${y + 19} 120 ${y + 19} Q114 ${y + 19} 110 ${y + 13}Z" fill="#ff8aa0"/>`;
        if (kind === 2) return `<ellipse cx="120" cy="${y + 6}" rx="7" ry="9" fill="#7a2335" ${st(4)}/>`;
        if (kind === 3) return `<path d="M106 ${y + 1} Q120 ${y + 9} 134 ${y + 1}" fill="none" ${st(4.5)}/><path d="M122 ${y + 5} q2 12 8 10 q5 -2 2 -12" fill="#ff8aa0" ${st(3)}/>`;
        if (kind === 5) return `<path d="M104 ${y} Q120 ${y + 12} 136 ${y}" fill="none" ${st(4.5)}/><path d="M110 ${y + 3.5} L113 ${y + 11} L116.5 ${y + 5.5}Z M123.5 ${y + 5.5} L127 ${y + 11} L130 ${y + 3.5}Z" fill="#fff" ${st(2)}/>`;
        if (kind === 6) return `<path d="M106 ${y} Q120 ${y + 4} 134 ${y} Q132 ${y + 14} 120 ${y + 14} Q108 ${y + 14} 106 ${y}Z" fill="#7a2335" ${st(4)}/><path d="M113 ${y + 9} Q112 ${y + 24} 121 ${y + 24} Q130 ${y + 24} 128 ${y + 9}Z" fill="#ff8aa0" ${st(3)}/>`;
        if (kind === 7) return `<path d="M100 ${y - 3} Q120 ${y + 34} 140 ${y - 3}Z" fill="#7a2335" ${st(4)}/><path d="M104 ${y - 1} H136 L133 ${y + 5} H107Z" fill="#fff"/><path d="M111 ${y + 12} Q120 ${y + 8} 129 ${y + 12} Q125 ${y + 15} 120 ${y + 15} Q115 ${y + 15} 111 ${y + 12}Z" fill="#ff8aa0"/>`;
        if (kind === 8) return `<circle cx="124" cy="${y + 5}" r="5.5" fill="#7a2335" ${st(3.5)}/>`;
        if (kind === 9) return `<path d="M108 ${y + 5} H132" ${st(4.5)}/>`;
        if (kind === 10) return `<path d="M104 ${y} Q120 ${y + 12} 136 ${y}" fill="none" ${st(4.5)}/><rect x="112.5" y="${y + 4}" width="7" height="9" rx="1.5" fill="#fff" ${st(2.2)}/><rect x="120.5" y="${y + 4}" width="7" height="9" rx="1.5" fill="#fff" ${st(2.2)}/>`;
        if (kind === 11) return `<path d="M106 ${y + 9} Q113 ${y + 2} 120 ${y + 6} Q127 ${y + 10} 134 ${y + 3}" fill="none" ${st(4.5)}/>`;
        if (kind === 12) return `<path d="M104 ${y + 5} L110 ${y} L116 ${y + 6} L122 ${y} L128 ${y + 6} L134 ${y + 1}" fill="none" ${st(4)}/>`;
        return `<path d="M106 ${y} q7 8 14 0 q7 8 14 0" fill="none" ${st(4.5)}/>`;
    }
    // cheeks and the rest of the face (0 = the blush every hero had before Face was a choice)
    function face(kind: number, S: Shape) {
        const cy = S.eyeY + 22;
        if (kind === 1) return "";
        if (kind === 2) return [-1, 1].map(k => [[-8, -2], [0, 3], [8, -1], [3, -7]].map(([dx, dy]) => `<circle cx="${120 + k * 40 + dx}" cy="${cy + dy}" r="2.2" fill="#a0522d" opacity=".55"/>`).join("")).join("");
        if (kind === 3) { const m = S.mouthY; return `<path d="M120 ${m - 3} C110 ${m - 13} 96 ${m - 11} 90 ${m - 2} C99 ${m - 4} 109 ${m + 1} 120 ${m - 2} C131 ${m + 1} 141 ${m - 4} 150 ${m - 2} C144 ${m - 11} 130 ${m - 13} 120 ${m - 3}Z" fill="#5a3a24" ${st(3)}/>`; }
        const blush = (x: number) => `<ellipse cx="${x}" cy="${cy}" rx="10" ry="6" fill="#ff5c7a" opacity=".35"/>`;
        if (kind === 4) return blush(80) + `<g transform="translate(160 ${cy + 1}) rotate(-20)"><rect x="-13" y="-6" width="26" height="12" rx="4" fill="#f2d2a2" ${st(2.5)}/><path d="M-3 -2 v4 M3 -2 v4" stroke="${INK}" stroke-width="1.5" opacity=".5"/></g>`;
        if (kind === 6) { const m = S.mouthY - 2; return blush(80) + blush(160) + [-1, 1].map(k => [-6, 0, 6].map(dy => `<path d="M${120 + k * 30} ${m + dy} L${120 + k * 56} ${m + dy * 2.2}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`).join("")).join(""); }
        if (kind === 7) { const x = 120 + S.hw * 0.75, y = S.eyeY - 24; return blush(80) + blush(160) + `<path d="M${x} ${y - 10} Q${x + 8} ${y + 2} ${x} ${y + 6} Q${x - 8} ${y + 2} ${x} ${y - 10}Z" fill="#7fd1ff" ${st(2.5)}/><circle cx="${x - 2}" cy="${y + 1}" r="1.6" fill="#fff"/>`; }
        if (kind === 8) return [-1, 1].map(k => [0, 7].map(dy => `<path d="M${120 + k * 24 - 9} ${S.eyeY + 17 + dy} H${120 + k * 24 + 9}" stroke="#2f8fe0" stroke-width="4" stroke-linecap="round"/>`).join("")).join("");
        if (kind === 5) return `<path d="${star(80, cy, 7, 3)}" fill="#ffd23f" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="${star(160, cy, 7, 3)}" fill="#ffd23f" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
        return blush(80) + blush(160);
    }
    // hair and hats, sitting on the top of the head (t)
    function top(kind: number, t: number, c: string, S: Shape) {
        const dk = shade(c, -0.3), lt = shade(c, 0.35);
        if (kind === 1) return `<path d="M108 ${t + 4} C100 ${t - 14} 110 ${t - 24} 118 ${t - 14} C116 ${t - 30} 132 ${t - 32} 130 ${t - 16} C138 ${t - 26} 148 ${t - 14} 136 ${t + 4}Z" fill="${c}" ${st(4)}/>`;
        if (kind === 2) return `<path d="M70 ${t + 30} C70 ${t - 16} 170 ${t - 16} 170 ${t + 30}Z" fill="${c}" ${st(4)}/><rect x="64" y="${t + 22}" width="112" height="18" rx="9" fill="${dk}" ${st(4)}/>` +
            `<path d="M76 ${t + 26} v10 M88 ${t + 26} v10 M100 ${t + 26} v10 M112 ${t + 26} v10 M124 ${t + 26} v10 M136 ${t + 26} v10 M148 ${t + 26} v10 M160 ${t + 26} v10" stroke="${INK}" stroke-width="1.6" opacity=".35"/><circle cx="120" cy="${t - 16}" r="12" fill="${lt}" ${st(4)}/>`;
        if (kind === 3) return `<path d="M74 ${t + 26} C74 ${t - 12} 166 ${t - 12} 166 ${t + 26}Z" fill="${c}" ${st(4)}/><path d="M150 ${t + 22} C176 ${t + 18} 196 ${t + 22} 204 ${t + 32} C190 ${t + 36} 168 ${t + 34} 150 ${t + 30}Z" fill="${dk}" ${st(4)}/><circle cx="120" cy="${t - 4}" r="5" fill="${lt}" ${st(3)}/>`;
        if (kind === 4) return `<path d="M86 ${t + 12} L84 ${t - 22} L102 ${t - 6} L120 ${t - 30} L138 ${t - 6} L156 ${t - 22} L154 ${t + 12}Z" fill="#ffd23f" ${st(4)}/><circle cx="120" cy="${t - 2}" r="6" fill="${c}" ${st(2.5)}/><circle cx="98" cy="${t + 4}" r="4" fill="${c}" ${st(2)}/><circle cx="142" cy="${t + 4}" r="4" fill="${c}" ${st(2)}/>`;
        if (kind === 5) return `<g transform="translate(150 ${t + 6}) rotate(18)"><path d="M0 0 L-24 -16 L-26 14Z M0 0 L24 -16 L26 14Z" fill="${c}" ${st(4)}/><circle r="8" fill="${dk}" ${st(4)}/></g>`;
        if (kind === 6) return `<path d="M68 ${t + 22} L132 ${Math.max(6, t - 62)} L172 ${t + 22}Z" fill="${c}" ${st(4)}/><path d="M60 ${t + 22} Q120 ${t + 40} 180 ${t + 22} Q120 ${t + 8} 60 ${t + 22}Z" fill="${dk}" ${st(4)}/>` +
            `<path d="${star(124, t - 12, 8, 3.4)}" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><path d="${star(108, t + 8, 5, 2.2)}" fill="#fff"/>`;
        if (kind === 7) return `<path d="M58 ${t + 62} C54 ${t - 22} 186 ${t - 22} 182 ${t + 62}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M58 ${t + 62} C54 ${t - 22} 186 ${t - 22} 182 ${t + 62}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>` +
            `<rect x="40" y="${t + 50}" width="26" height="40" rx="11" fill="${dk}" ${st(4)}/><rect x="174" y="${t + 50}" width="26" height="40" rx="11" fill="${dk}" ${st(4)}/>`;
        if (kind === 9) return `<path d="M${120 - S.hw - 2} ${t + 24} L${120 - S.hw + 6} ${t - 4} L98 ${t + 6} L108 ${t - 20} L120 ${t + 2} L134 ${t - 18} L144 ${t + 6} L${120 + S.hw - 6} ${t - 6} L${120 + S.hw + 2} ${t + 24} Q120 ${t + 6} ${120 - S.hw - 2} ${t + 24}Z" fill="${c}" ${st(4)}/>`;
        if (kind === 10) return `<ellipse cx="120" cy="${t + 6}" rx="46" ry="9" fill="${c}" ${st(4)}/><rect x="94" y="${t - 44}" width="52" height="50" rx="4" fill="${c}" ${st(4)}/><rect x="94" y="${t - 12}" width="52" height="10" fill="${dk}" ${st(3)}/><path d="M100 ${t - 38} v22" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>`;
        if (kind === 11) return `<path d="M62 ${t + 18} Q120 ${t - 2} 178 ${t + 18} Q170 ${t - 30} 120 ${t - 34} Q70 ${t - 30} 62 ${t + 18}Z" fill="${c}" ${st(4)}/><path d="M74 ${t + 12} Q120 ${t - 4} 166 ${t + 12}" fill="none" stroke="${lt}" stroke-width="3" opacity=".7"/>` +
            `<path d="M111 ${t - 4} L129 ${t - 22} M111 ${t - 22} L129 ${t - 4}" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="120" cy="${t - 15}" r="6.5" fill="#fff" ${st(2)}/>`;
        if (kind === 12) return `<g transform="translate(${120 + S.hw - 8} ${t + 8})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 9).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 9).toFixed(1)}" r="7.5" fill="${c}" ${st(3)}/>`).join("")}<circle r="6" fill="#ffd23f" ${st(3)}/></g>`;
        if (kind === 13) return `<path d="M${120 - S.hw * 0.55 - 6} ${t + 14} Q${120 - S.hw * 0.55 - 18} ${t - 8} ${120 - S.hw * 0.55 - 10} ${t - 26} Q${120 - S.hw * 0.55 + 4} ${t - 8} ${120 - S.hw * 0.55 + 10} ${t + 10}Z" fill="${c}" ${st(3.5)}/>` +
            `<path d="M${120 + S.hw * 0.55 + 6} ${t + 14} Q${120 + S.hw * 0.55 + 18} ${t - 8} ${120 + S.hw * 0.55 + 10} ${t - 26} Q${120 + S.hw * 0.55 - 4} ${t - 8} ${120 + S.hw * 0.55 - 10} ${t + 10}Z" fill="${c}" ${st(3.5)}/>`;
        if (kind === 14) return `<ellipse cx="120" cy="${t - 18}" rx="30" ry="8" fill="none" stroke="${INK}" stroke-width="10"/><ellipse cx="120" cy="${t - 18}" rx="30" ry="8" fill="none" stroke="${c}" stroke-width="5" class="bz-glow"/>`;
        if (kind === 15) return `<path d="M${120 - S.hw - 4} ${t + 18} Q120 ${t + 4} ${120 + S.hw + 4} ${t + 18} L${120 + S.hw + 4} ${t + 31} Q120 ${t + 17} ${120 - S.hw - 4} ${t + 31}Z" fill="${c}" ${st(4)}/>` +
            `<path d="M${120 + S.hw} ${t + 22} L${120 + S.hw + 22} ${t + 12} L${120 + S.hw + 18} ${t + 32}Z M${120 + S.hw} ${t + 26} L${120 + S.hw + 20} ${t + 40} L${120 + S.hw + 8} ${t + 46}Z" fill="${dk}" ${st(3)}/>`;
        if (kind === 16) return `<path d="M86 ${t + 14} C84 ${t - 22} 104 ${t - 30} 120 ${t - 18} C136 ${t - 30} 156 ${t - 22} 154 ${t + 14}Z" fill="${c}" ${st(4)}/><path d="M88 ${t + 4} Q120 ${t + 10} 152 ${t + 4} L153 ${t + 12} Q120 ${t + 18} 87 ${t + 12}Z" fill="${dk}"/>` +
            `<path d="M54 ${t + 10} Q66 ${t + 26} 120 ${t + 24} Q174 ${t + 26} 186 ${t + 10} Q176 ${t + 30} 120 ${t + 32} Q64 ${t + 30} 54 ${t + 10}Z" fill="${c}" ${st(4)}/>`;
        if (kind === 17) return `<rect x="92" y="${t - 6}" width="56" height="22" rx="5" fill="#ffffff" ${st(4)}/>` +
            [[100, t - 16, 15], [140, t - 16, 15], [120, Math.max(18, t - 28), 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" ${st(4)}/>`).join("") + `<rect x="94" y="${t - 4}" width="52" height="8" fill="#ffffff"/><path d="M104 ${t + 2} V${t + 12} M120 ${t + 2} V${t + 12} M136 ${t + 2} V${t + 12}" stroke="#d8d8e0" stroke-width="2"/>`;
        if (kind === 18) return `<path d="M86 ${t + 4} C70 ${t - 4} 62 ${t - 22} 70 ${t - 36} C74 ${t - 20} 84 ${t - 10} 96 ${t - 4}Z" fill="#f5efe3" ${st(3.5)}/><path d="M154 ${t + 4} C170 ${t - 4} 178 ${t - 22} 170 ${t - 36} C166 ${t - 20} 156 ${t - 10} 144 ${t - 4}Z" fill="#f5efe3" ${st(3.5)}/>` +
            `<path d="M78 ${t + 22} C78 ${t - 22} 162 ${t - 22} 162 ${t + 22}Z" fill="${c}" ${st(4)}/><rect x="74" y="${t + 14}" width="92" height="12" rx="5" fill="${dk}" ${st(3.5)}/><path d="M120 ${t - 12} V${t + 14}" stroke="${dk}" stroke-width="5"/>` +
            [88, 104, 136, 152].map(x => `<circle cx="${x}" cy="${t + 20}" r="2.2" fill="${lt}"/>`).join("");
        if (kind >= 19 && GIFT_TOPS[kind - 19]) return GIFT_TOPS[kind - 19]!(t, c, S);
        if (kind === 8) return `<path d="M120 ${t + 4} V${t - 18}" ${st(5)}/><path d="M120 ${t - 16} C104 ${t - 34} 90 ${t - 22} 96 ${t - 12} C104 ${t - 6} 116 ${t - 10} 120 ${t - 16}Z" fill="#5fc35a" ${st(3.5)}/><path d="M120 ${t - 18} C134 ${t - 40} 152 ${t - 30} 146 ${t - 18} C140 ${t - 10} 126 ${t - 12} 120 ${t - 18}Z" fill="#7ad86b" ${st(3.5)}/>`;
        return "";
    }
    // outfits: behind the body (cape, backpack) or over it (scarf, bow tie)
    function outfitBack(kind: number, c: string, S: Shape) {
        const dk = shade(c, -0.3);
        if (kind === 2) return `<path d="M80 ${S.eyeY + 34} C60 ${S.eyeY + 80} 44 196 40 214 L200 214 C196 196 180 ${S.eyeY + 80} 160 ${S.eyeY + 34}Z" fill="${dk}" ${st(4)}/>`;
        if (kind === 4) return `<rect x="150" y="${S.eyeY + 22}" width="52" height="66" rx="16" fill="${c}" ${st(4)}/><rect x="160" y="${S.eyeY + 48}" width="32" height="26" rx="8" fill="${dk}" ${st(3)}/>`;
        if (kind === 7) {
            const e = Math.min(44, 120 - S.w - 8), lt = shade(c, 0.55), y = S.eyeY + 30;
            return [-1, 1].map(k => { const x = 120 + k * (S.w - 10); return `<path d="M${x} ${y} C${x + k * (e * 0.4)} ${y - 40} ${x + k * (e + 8)} ${y - 34} ${x + k * (e + 10)} ${y - 6} C${x + k * (e + 2)} ${y + 10} ${x + k * (e * 0.5)} ${y + 34} ${x} ${y + 30}Z" fill="${lt}" ${st(4)}/>` +
                `<path d="M${x + k * 8} ${y + 4} Q${x + k * (e * 0.6)} ${y - 12} ${x + k * (e + 2)} ${y - 6} M${x + k * 8} ${y + 16} Q${x + k * (e * 0.5)} ${y + 8} ${x + k * (e - 4)} ${y + 8}" fill="none" stroke="${INK}" stroke-width="2" opacity=".3"/>`; }).join("");
        }
        if (kind >= 13) { const g = GIFT_OUTFITS[kind - 13]; return g && g.back ? g.back(c, S) : ""; }
        return "";
    }
    function outfitFront(kind: number, c: string, S: Shape) {
        const dk = shade(c, -0.3), y = S.mouthY + 24;
        if (kind === 1) return `<path d="M${120 - S.w + 8} ${y} Q120 ${y + 18} ${120 + S.w - 8} ${y} L${120 + S.w - 6} ${y + 16} Q120 ${y + 34} ${120 - S.w + 6} ${y + 16}Z" fill="${c}" ${st(4)}/>` +
            `<path d="M146 ${y + 12} L152 ${y + 50} L166 ${y + 46} L158 ${y + 10}Z" fill="${dk}" ${st(4)}/><path d="M${120 - S.w + 20} ${y + 8} l6 14 M${120 - 14} ${y + 14} l4 14 M${120 + 12} ${y + 14} l-2 14" stroke="${INK}" stroke-width="2" opacity=".3"/>`;
        if (kind === 2) return `<circle cx="96" cy="${S.mouthY + 26}" r="7" fill="#ffd23f" ${st(3)}/><circle cx="144" cy="${S.mouthY + 26}" r="7" fill="#ffd23f" ${st(3)}/>`;
        if (kind === 3) return `<path d="M120 ${y + 4} L98 ${y - 8} L98 ${y + 16}Z M120 ${y + 4} L142 ${y - 8} L142 ${y + 16}Z" fill="${c}" ${st(4)}/><rect x="113" y="${y - 3}" width="14" height="14" rx="4" fill="${dk}" ${st(3)}/>`;
        if (kind === 4) return `<path d="M88 ${S.eyeY + 34} Q92 ${S.eyeY + 66} 98 196 M152 ${S.eyeY + 34} Q148 ${S.eyeY + 66} 142 196" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M88 ${S.eyeY + 34} Q92 ${S.eyeY + 66} 98 196 M152 ${S.eyeY + 34} Q148 ${S.eyeY + 66} 142 196" fill="none" stroke="${dk}" stroke-width="6" stroke-linecap="round"/>`;
        if (kind === 5) { const m = S.mouthY + 30; return `<path d="M108 ${m - 16} L120 ${m} L132 ${m - 16}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><path d="M108 ${m - 16} L120 ${m} L132 ${m - 16}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>` +
            `<circle cx="120" cy="${m + 8}" r="10" fill="#ffd23f" ${st(3.5)}/><path d="${star(120, m + 8.5, 5.5, 2.3)}" fill="#ff9f1c"/>`; }
        if (kind === 6) { const half = S.bw || S.w - 4; return `<path d="M${120 - half} 180 Q120 188 ${120 + half} 180 L${120 + half} 192 Q120 200 ${120 - half} 192Z" fill="${c}" ${st(3.5)}/><rect x="110" y="181" width="20" height="16" rx="3" fill="#ffd23f" ${st(3)}/><rect x="116" y="186" width="8" height="6" rx="1" fill="${dk}"/>`; }
        if (kind === 8) {
            const top0 = S.mouthY + 20, h = Math.max(16, Math.min(38, 200 - top0)), sx = S.w * 0.62;
            return `<path d="M101 ${top0 + 2} L${120 - sx} ${S.eyeY + 22} M139 ${top0 + 2} L${120 + sx} ${S.eyeY + 22}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M101 ${top0 + 2} L${120 - sx} ${S.eyeY + 22} M139 ${top0 + 2} L${120 + sx} ${S.eyeY + 22}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` +
                `<rect x="97" y="${top0}" width="46" height="${h}" rx="6" fill="${c}" ${st(3.5)}/><rect x="110" y="${top0 + 6}" width="20" height="${Math.min(12, h - 9)}" rx="2" fill="${dk}"/><circle cx="103" cy="${top0 + 5}" r="3" fill="#ffd23f" ${st(1.5)}/><circle cx="137" cy="${top0 + 5}" r="3" fill="#ffd23f" ${st(1.5)}/>`;
        }
        if (kind === 10) {
            const y0 = S.mouthY + 20, L = Math.max(16, Math.min(44, 200 - (y0 + 9)));
            return `<path d="M113 ${y0} H127 L124 ${y0 + 9} H116Z" fill="${dk}" ${st(3)}/><path d="M116 ${y0 + 9} H124 L131 ${y0 + 9 + L * 0.8} L120 ${y0 + 9 + L} L109 ${y0 + 9 + L * 0.8}Z" fill="${c}" ${st(3)}/><path d="M114 ${y0 + 22} L126 ${y0 + 16} M113 ${y0 + 34} L128 ${y0 + 27}" stroke="${dk}" stroke-width="3" opacity=".6"/>`;
        }
        if (kind === 11) {
            const y0 = S.mouthY + 20, yb = Math.max(y0 + 22, Math.min(202, y0 + 50));
            return `<path d="M101 ${y0 + 2} L${120 - S.w * 0.6} ${S.eyeY + 20} M139 ${y0 + 2} L${120 + S.w * 0.6} ${S.eyeY + 20}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
                `<path d="M96 ${y0} H144 V${yb - 8} Q144 ${yb} 136 ${yb} H104 Q96 ${yb} 96 ${yb - 8}Z" fill="${shade(c, 0.55)}" ${st(3.5)}/><rect x="108" y="${y0 + 10}" width="24" height="${Math.min(14, yb - y0 - 16)}" rx="3" fill="${c}" ${st(2.5)}/>`;
        }
        if (kind === 12) {
            const x1 = 120 - S.w * 0.72, y1 = S.eyeY + 24, x2 = 120 + S.w * 0.62, y2 = Math.min(200, S.mouthY + 44);
            return `<path d="M${x1} ${y1} L${x1 + 14} ${y1 - 10} L${x2 + 6} ${y2 - 12} L${x2 - 8} ${y2}Z" fill="${c}" ${st(3.5)}/><path d="${star(120 + S.w * 0.15, (y1 + y2) / 2, 8, 3.4)}" fill="#ffd23f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
        }
        if (kind === 9) {
            const y0 = S.mouthY + 16, sx = S.w * 0.55;
            return Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = 120 - sx + u * 2 * sx, y = y0 + Math.sin(u * Math.PI) * 18; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${i === 4 ? 7 : 4.5}" fill="${i === 4 ? c : shade(c, 0.35)}" ${st(2.5)}/>`; }).join("");
        }
        if (kind >= 13) { const g = GIFT_OUTFITS[kind - 13]; return g && g.front ? g.front(c, S) : ""; }
        return "";
    }
    // the item in your right hand (it sways with the arm)
    function item(kind: number) {
        if (kind === 1) return `<g transform="translate(206 128) rotate(-18)"><rect x="-6" y="-66" width="12" height="64" fill="#ffd23f" ${st(3)}/><path d="M-6 -66 L0 -84 L6 -66Z" fill="#f2d2a2" ${st(3)}/><path d="M-2 -78 L0 -84 L2 -78Z" fill="${INK}"/><rect x="-7" y="-4" width="14" height="10" rx="3" fill="#ff8fa8" ${st(3)}/></g>`;
        if (kind === 2) return `<g transform="translate(206 120) rotate(-10)"><rect x="-22" y="-30" width="44" height="54" rx="5" fill="#7a4fd6" ${st(3.5)}/><rect x="-16" y="-24" width="32" height="10" rx="2" fill="#ffd23f"/><path d="M-22 18 H22" stroke="#fff" stroke-width="4"/></g>`;
        if (kind === 3) return `<g transform="translate(206 126) rotate(-20)"><rect x="-3.5" y="-60" width="7" height="62" rx="3" fill="#8a5a3c" ${st(3)}/><path d="${star(0, -70, 18, 7.5)}" fill="#ffd23f" ${st(3)}/><circle cx="-5" cy="-75" r="3" fill="#fff"/></g>`;
        if (kind === 4) return `<g transform="translate(206 128)"><path d="M0 -60 V-48" ${st(4)}/><path d="M-14 -48 H14 L18 -8 H-18Z" fill="#ffe9a8" ${st(3.5)}/><ellipse cx="0" cy="-26" rx="7" ry="10" fill="#ffb21e" class="bz-glow"/><rect x="-20" y="-10" width="40" height="8" rx="3" fill="#5a5f6e" ${st(3)}/></g>`;
        if (kind === 6) return `<g transform="translate(206 126) rotate(-12)"><rect x="-4" y="-74" width="8" height="62" fill="#dfe6ee" ${st(3)}/><path d="M-4 -74 L0 -86 L4 -74Z" fill="#dfe6ee" ${st(3)}/><path d="M0 -70 V-16" stroke="#fff" stroke-width="2" opacity=".8"/><rect x="-15" y="-15" width="30" height="7" rx="3" fill="#ffd23f" ${st(3)}/><rect x="-3.5" y="-9" width="7" height="14" rx="2" fill="#8a5a3c" ${st(3)}/></g>`;
        if (kind === 7) return `<g transform="translate(202 120)"><path d="M-20 -26 H20 V0 Q20 22 0 32 Q-20 22 -20 0Z" fill="#2f8fe0" ${st(3.5)}/><path d="M0 -20 V24 M-14 -4 H14" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></g>`;
        if (kind === 8) return `<g transform="translate(206 128)"><path d="M0 0 Q-10 -30 2 -58" fill="none" stroke="${INK}" stroke-width="2"/><ellipse cx="4" cy="-80" rx="18" ry="22" fill="#ff5c7a" ${st(3.5)}/><path d="M0 -58 L4 -54 L8 -58Z" fill="#ff5c7a" ${st(2)}/><ellipse cx="-3" cy="-88" rx="4" ry="7" fill="#fff" opacity=".6"/></g>`;
        if (kind === 9) return `<g transform="translate(200 128) rotate(-8)"><path d="M0 0 V-70" ${st(4)}/><path d="M-34 -66 Q0 -112 34 -66 Q25 -73 17 -66 Q9 -73 0 -66 Q-9 -73 -17 -66 Q-25 -73 -34 -66Z" fill="#7a4fd6" ${st(3.5)}/><path d="M0 -95 V-66" stroke="${INK}" stroke-width="2" opacity=".35"/><path d="M0 0 q0 9 -8 9" fill="none" ${st(4)}/></g>`;
        if (kind === 10) return `<g transform="translate(206 124) rotate(-24)"><circle cy="-52" r="12" fill="none" stroke="${INK}" stroke-width="10"/><circle cy="-52" r="12" fill="none" stroke="#ffd23f" stroke-width="5"/><rect x="-3.5" y="-40" width="7" height="40" fill="#ffd23f" ${st(3)}/><path d="M4 -12 h8 M4 -3 h6" ${st(4)}/></g>`;
        if (kind === 11) return `<g transform="translate(206 128)"><rect x="-3" y="-90" width="6" height="92" rx="2" fill="#8a5a3c" ${st(3)}/><path d="M-3 -88 L-36 -76 L-3 -62Z" fill="#e5484d" ${st(3)}/><circle cy="-92" r="4" fill="#ffd23f" ${st(2)}/></g>`;
        if (kind === 12) return `<g transform="translate(206 124) rotate(-10)"><path d="M-12 -14 L12 -14 L0 18Z" fill="#e8b06a" ${st(3)}/><path d="M-8 -8 L6 4 M8 -8 L-4 6" stroke="#b07a3a" stroke-width="1.5"/><circle cy="-24" r="13" fill="#ffb3d1" ${st(3)}/><circle cy="-41" r="10" fill="#fff4e0" ${st(3)}/><circle cx="3" cy="-51" r="3.2" fill="#e5484d" ${st(1.5)}/></g>`;
        if (kind === 13) return `<g transform="translate(206 128)"><path d="M0 0 L-34 -104" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M0 0 L-34 -104" stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"/><circle cx="-6" cy="-18" r="5" fill="#5a5f6e" ${st(2)}/>` +
            `<path d="M-34 -104 Q-44 -70 -40 -40" fill="none" stroke="${INK}" stroke-width="1.5"/><circle cx="-40" cy="-36" r="5" fill="#e5484d" ${st(2)}/><path d="M-45 -36 H-35" stroke="#fff" stroke-width="2.5"/></g>`;
        if (kind === 14) return `<g transform="translate(204 108)"><path d="M-16 -20 Q-28 -20 -26 -8 Q-24 0 -14 0 M16 -20 Q28 -20 26 -8 Q24 0 14 0" fill="none" stroke="${INK}" stroke-width="6"/><path d="M-16 -20 Q-28 -20 -26 -8 Q-24 0 -14 0 M16 -20 Q28 -20 26 -8 Q24 0 14 0" fill="none" stroke="#ffd23f" stroke-width="2.5"/>` +
            `<path d="M-16 -26 H16 V-8 Q16 10 0 12 Q-16 10 -16 -8Z" fill="#ffd23f" ${st(3)}/><rect x="-4" y="12" width="8" height="9" fill="#e0b020" ${st(2.5)}/><rect x="-13" y="21" width="26" height="8" rx="2" fill="#7a4a2a" ${st(2.5)}/><path d="M-8 -20 V-4" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/></g>`;
        if (kind >= 15 && GIFT_ITEMS[kind - 15]) return GIFT_ITEMS[kind - 15]!();
        if (kind === 5) return `<g transform="translate(206 120) rotate(-30)"><rect x="-4" y="0" width="8" height="34" rx="3" fill="#8a5a3c" ${st(3)}/><circle cy="-16" r="18" fill="#cdeeff" fill-opacity=".6" ${st(5)}/><path d="M-8 -24 q4 -6 10 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
        return "";
    }

    function inner(look?: unknown, { still = false }: HeroOptions = {}) {
        const l = fix(look), S = SHAPES[l.body]!, id = "hero" + ++counter, u = (k: string) => id + k;
        const bc = S.fruit || l.color, lt = shade(bc, 0.42), dk = shade(bc, -0.28);
        const ay = S.armY || S.eyeY + 38;
        const A = (cls: string) => (still ? "" : cls);
        return `<defs><linearGradient id="${u("b")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt}"/><stop offset="1" stop-color="${bc}"/></linearGradient></defs>
        <g class="${A("bz-float")}"><ellipse cx="120" cy="224" rx="62" ry="9" fill="#000" opacity=".2"/>
        ${outfitBack(l.outfit, l.outfitColor, S)}
        ${S.own ? wearBack(l, S) : ""}${S.back ? S.back() : ""}
        <rect x="90" y="190" width="22" height="26" rx="10" fill="${S.legs || dk}" ${st(4)}/><rect x="128" y="190" width="22" height="26" rx="10" fill="${S.legs || dk}" ${st(4)}/>
        ${S.legs ? `<ellipse cx="99" cy="216" rx="18" ry="9" fill="${shade(S.legs, -0.1)}" ${st(3.5)}/><ellipse cx="141" cy="216" rx="18" ry="9" fill="${shade(S.legs, -0.1)}" ${st(3.5)}/>` : `<ellipse cx="99" cy="216" rx="18" ry="9" fill="${INK}"/><ellipse cx="141" cy="216" rx="18" ry="9" fill="${INK}"/>`}${S.own ? wearLegs(l) : ""}
        <g class="${A("bz-sway")}" style="transform-origin:${120 - S.w + 4}px ${ay + 2}px"><path d="M${120 - S.w + 6} ${ay} Q${120 - S.w - 18} ${ay + 14} ${120 - S.w - 18} ${ay + 34}" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M${120 - S.w + 6} ${ay} Q${120 - S.w - 18} ${ay + 14} ${120 - S.w - 18} ${ay + 34}" fill="none" stroke="${bc}" stroke-width="12" stroke-linecap="round"/>${S.own ? sleeve(l, S, -1) : ""}</g>
        <path d="${S.d}" fill="url(#${u("b")})" ${st(4.5)}/>${S.deco ? S.deco() : ""}
        <ellipse cx="120" cy="${S.mouthY + 34}" rx="${S.w * 0.5}" ry="20" fill="#fff" opacity=".22"/>
        <ellipse cx="${120 - S.w * 0.55}" cy="${S.eyeY - 24}" rx="9" ry="14" fill="#fff" opacity=".45" transform="rotate(-24 ${120 - S.w * 0.55} ${S.eyeY - 24})"/>
        ${S.own ? wearFront(l, S, u("w")) + S.own() + wearOver(l, S) : ""}
        ${outfitFront(l.outfit === 2 ? 2 : l.outfit, l.outfitColor, S)}
        ${S.own ? "" : eyes(l.eyes, S.eyeY) + mouth(l.mouth, S.mouthY) + face(l.face, S)}
        ${top(l.top, S.top, l.topColor, S)}
        <g class="${A("bz-sway")}" style="transform-origin:${120 + S.w - 4}px ${ay + 2}px;animation-delay:-1.2s">${item(l.item)}
            <path d="M${120 + S.w - 6} ${ay} Q${120 + S.w + 22} ${ay + 2} ${206} 128" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M${120 + S.w - 6} ${ay} Q${120 + S.w + 22} ${ay + 2} ${206} 128" fill="none" stroke="${bc}" stroke-width="12" stroke-linecap="round"/>
            <circle cx="206" cy="128" r="12" fill="${bc}" ${st(4)}/>${S.own ? sleeve(l, S, 1) : ""}</g>
        </g>`;
    }
    const svg = (look?: unknown, cls = "", opts?: HeroOptions) => `<svg class="hero-art ${cls}" viewBox="0 0 240 240" aria-hidden="true">${inner(look, opts)}</svg>`;

    // ---------------------------------------------------------------------------------------------
    // The editor: a big preview on the left, the parts on the right. The first time (the campaign's start) it can't
    // be closed without a hero; later it's Settings-like (Escape or Close keeps the old one).
    // ---------------------------------------------------------------------------------------------
    const chev = (d: number) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d > 0 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    // one editor at a time: asking again while it is open gives back the open one (no stacked modals)
    let openMaker: Promise<Look | null> | null = null;
    function maker(opts: { look?: unknown; first?: boolean; beaten?: string[] | null } = {}): Promise<Look | null> {
        if (openMaker) return openMaker;
        const p: Promise<Look | null> = makeHero(opts).finally(() => { if (openMaker === p) openMaker = null; });
        return openMaker = p;
    }
    function makeHero({ look, first = false, beaten = null }: { look?: unknown; first?: boolean; beaten?: string[] | null } = {}): Promise<Look | null> {
        return new Promise<Look | null>(done => {
            const L = locked(beaten), lockOf = (key: string) => (L as Partial<Record<string, Set<number>>>)[key] || null;
            let cur = fix(look || random("Hero", beaten));
            const modal = U.el("div", { class: "hero-maker", role: "dialog", "aria-modal": "true", "aria-label": first ? "Make Your Hero" : "Your Hero" });
            const card = U.el("div", { class: "hm-card" });
            const preview = U.el("div", { class: "hm-preview" }), nameShow = U.el("b", { class: "hm-name" });
            const rows = U.el("div", { class: "hm-rows" });
            const draw = () => { preview.innerHTML = svg(cur, "hm-art"); nameShow.textContent = cur.name; drawRows(); };
            // (a new shirt or pair of trousers comes in its usual colour)
            const set = (k: keyof Look, v: string | number) => { cur = fix({ ...cur, [k]: v, ...(k === "shirt" && v ? { shirtColor: SHIRT_HUES[v as number] } : k === "pants" && v ? { pantsColor: PANT_HUES[v as number] } : {}) }); Sound.play("select"); draw(); };
            const stepper = (label: string, key: PartKey, list: string[]) => {
                const val = U.el("span", { class: "hm-val", text: list[cur[key]] });
                return U.el("div", { class: "hm-row" }, U.el("small", { text: label }),
                    U.el("div", { class: "hm-step" },
                        U.el("button", { type: "button", class: "hm-arrow", "aria-label": `Previous ${label}`, html: chev(-1), onclick: () => set(key, step(key, list, -1)) }),
                        val,
                        U.el("button", { type: "button", class: "hm-arrow", "aria-label": `Next ${label}`, html: chev(1), onclick: () => set(key, step(key, list, 1)) })));
            };
            // the next part along that isn't locked (bosses not beaten yet keep theirs)
            const step = (key: PartKey, list: string[], d: number) => { const lock = lockOf(key); let v = cur[key]; for (let i = 0; i < list.length; i++) { v = (v + d + list.length) % list.length; if (!lock || !lock.has(v)) return v; } return cur[key]; };
            // (a secret world's 4 gifts aren't counted until that world is open: no spoilers)
            const hiddenSecrets = !beaten ? 0 : ["rift", "hollow", "atlantis", "dunes", "cave", "overdrive"].filter(w => !beaten.includes(w) && !(typeof Campaign !== "undefined" && Campaign.secretOpen(w))).length;
            const left = L.top.size + L.outfit.size + L.item.size + L.body.size - hiddenSecrets * 4;
            const swatches = (label: string, key: ColourKey, list: string[]) => U.el("div", { class: "hm-row" }, U.el("small", { text: label }),
                U.el("div", { class: "hm-swatches" }, ...list.map((c: string) => U.el("button", { type: "button", class: "hm-swatch" + (cur[key] === c ? " on" : ""), style: { background: c }, "aria-label": `${label} ${c}`, onclick: () => set(key, c) }))));
            const nameIn = U.el("input", { type: "text", class: "hm-input", maxlength: String(NAME_MAX), value: cur.name, "aria-label": "Name", autocomplete: "off", spellcheck: "false" }) as HTMLInputElement;
            nameIn.addEventListener("input", () => { cur = fix({ ...cur, name: nameIn.value }); nameShow.textContent = cur.name; });
            nameIn.addEventListener("keydown", e => e.stopPropagation());
            function drawRows() {
                rows.innerHTML = "";
                const plush = !!SHAPES[cur.body]!.own;
                rows.append(
                    U.el("div", { class: "hm-row" }, U.el("small", { text: "Name" }), nameIn),
                    SHAPES[cur.body]!.fruit ? "" : swatches("Color", "color", COLORS),
                    U.el("div", { class: "hm-grid" },
                        stepper("Body", "body", BODIES), ...(plush ? [stepper("Shirt", "shirt", SHIRTS), stepper("Pants", "pants", PANTS)]
                            : [stepper("Eyes", "eyes", EYES), stepper("Mouth", "mouth", MOUTHS), stepper("Face", "face", FACES)]),
                        stepper("Hair and Hats", "top", TOPS), stepper("Outfit", "outfit", OUTFITS),
                        stepper("Holding", "item", ITEMS)),
                    cur.top ? swatches("Hat Color", "topColor", ACCENTS) : "",
                    cur.outfit ? swatches("Outfit Color", "outfitColor", ACCENTS) : "",
                    plush && cur.shirt ? swatches("Shirt Color", "shirtColor", CLOTH) : "",
                    plush && cur.pants ? swatches("Pants Color", "pantsColor", CLOTH) : "",
                    beaten && left ? U.el("p", { class: "hm-locked", text: `🎁 ${left} more parts to win: every boss you beat gives your hero a hat, an outfit, something to hold and a plush to be, and the Weekly Quests give more.` }) : "");
            }
            const close = (value: Look | null) => { removeEventListener("keydown", onKey, true); U.dialog.close(modal); modal.classList.remove("in"); setTimeout(() => modal.remove(), 250); done(value); };
            const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !first && U.dialog.top(modal)) { e.preventDefault(); close(null); } };
            addEventListener("keydown", onKey, true);
            U.dialog.open(modal);
            const actions = U.el("div", { class: "hm-actions" },
                U.el("button", { type: "button", class: "btn", text: "Surprise Me", onclick: () => { cur = fix({ ...random(cur.name, beaten), name: cur.name }); Sound.play("pop"); draw(); } }),
                first ? "" : U.el("button", { type: "button", class: "btn", text: "Cancel", onclick: () => close(null) }),
                U.el("button", { type: "button", class: "btn primary", text: first ? "Let's Go" : "Save", onclick: () => { Sound.play("sparkle"); close(cur); } }));
            card.append(
                U.el("div", { class: "hm-left" }, U.el("small", { class: "hm-kicker", text: first ? "Your First Level Is Done" : "Campaign" }), U.el("h2", { text: first ? "Make Your Hero" : "Your Hero" }), preview, nameShow),
                U.el("div", { class: "hm-right" }, rows, actions));
            modal.appendChild(card);
            document.body.appendChild(modal);
            draw();
            requestAnimationFrame(() => modal.classList.add("in"));
        });
    }

    return { svg, inner, maker, random, fix, cleanName, giftNames, GIFT_WORLDS, COLORS, ACCENTS, QUEST_PARTS };
})();
