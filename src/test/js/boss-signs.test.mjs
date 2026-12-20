// Every boss move and ability has an effect to see, and whatever stays on you (or waits to happen) says so while it does.
// A new move fails here until it has its effect, and either a chip, a mark of its own, or is over at once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");
const campaign = read("js/campaign.js"), css = read("css/campaign.css") + read("css/corruption.css") + read("css/app.css") + read("css/play.css");

// the scripts only build tables as they load, so anything of the page's they touch can be a stand-in
const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : stub), apply: () => stub, construct: () => stub, set: () => true });
const ctx = { window: stub, document: stub, Sound: stub, FX: stub, U: stub, Game: stub, Bus: stub, matchMedia: stub, Image: stub, Path2D: stub,
    addEventListener() {}, requestAnimationFrame() {}, setInterval() {}, setTimeout() {}, innerWidth: 1000, innerHeight: 800, devicePixelRatio: 1, performance, console };
vm.createContext(ctx);
vm.runInContext(["powers", "spells", "spells-abilities", "spells-machines", "spells-moves", "spells-secret"].map(f => read(`js/${f}.js`)).join("\n;\n") + "\nthis.P = Powers; this.S = Spells;", ctx);
const MOVES = Object.values(ctx.P.MOVES).flat(), ABILITIES = ctx.P.ABILITIES;

const table = name => vm.runInNewContext("(" + campaign.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\});`))[1] + ")");
const ME_TEXT = table("ME_TEXT"), MY_BUFFS = table("MY_BUFFS"), BOSS_TIMERS = table("BOSS_TIMERS");
const list = name => vm.runInNewContext(campaign.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`))[1]);

// done the moment they land (their effect is the sign; what they changed keeps the boss's mark)
const AT_ONCE = ["rubout", "acorns", "lightning", "lag", "collapse", "snapfinish", "judgment", "lance", "trumpet", "factory", "devour",
    "shellgame", "drown", "faultline", "hoardcount", "sandball", "steal", "overload", "bitflip", "overvolt"];
// signs of their own: a chip in drawFight, or a line in the boss's status
const OWN_SIGN = { thorns: '"thorns", ""', bubble: '"gum", ""', bomb: '"bomb", ""', curse: '"curse", ""', barnacles: '"barn", ""', molten: '"molten", ""', glitch: '"glitched", ""',
    shift: '"shifted", ""', stash: '"stash", ""', crust: '"crust", ""', slag: '"slag", ""', sanddive: '"Buried in sand"', ambush: "Next attack: no warning", powerup: "Next attack ×2", ward: "Umbrella up|ward-brolly", haste: "Hasted" };

test("every boss move and every ability has its effect", () => {
    assert.equal(MOVES.filter(m => !ctx.S.has("m-" + m.kind)).map(m => m.kind).join(" "), "");
    assert.equal(ABILITIES.filter(a => !ctx.S.has(a.kind)).map(a => a.kind).join(" "), "");
});

test("every boss move that lasts says so while it lasts", () => {
    for (const { kind } of MOVES) {
        if (ME_TEXT[kind] || AT_ONCE.includes(kind)) continue;
        assert.ok(OWN_SIGN[kind], `${kind} has no chip and isn't listed as over at once`);
        const needle = OWN_SIGN[kind].replace(/^"(Buried in sand)"$/, "$1");
        assert.ok(needle.split("|").some(n => campaign.includes(n)), `${kind}: its sign is gone (${needle})`);
    }
});

test("the page effects the fight switches on are drawn", () => {
    const drawnElsewhere = { decree: ".decree-tablet", flicker: ".clouded", mask: ".mask-ltr" };
    for (const k of list("AREA_FX")) assert.match(css, drawnElsewhere[k] ? new RegExp("\\" + drawnElsewhere[k]) : new RegExp(`\\.fx-${k}(?![\\w-])`), k);
    for (const k of list("SLOT_FX")) assert.match(css, new RegExp(`\\.${k}(?![\\w-])`), k);
    assert.match(css, /\.bp-cell\.kelp/);
});

test("an ability that's still working has a chip or a line on the boss", () => {
    const body = campaign.slice(campaign.indexOf("function applyAbility"), campaign.indexOf("function crossings"));
    for (const [, k] of body.matchAll(/f\.buff\.(\w+) = /g)) assert.ok(MY_BUFFS[k], `buff ${k}`);
    for (const [, k] of body.matchAll(/max\("(\w+)"/g)) assert.ok(BOSS_TIMERS[k], `boss timer ${k}`);
    for (const chip of ['"wish", "good"', '"sapling", "good"', '"shield", "good"', '"reflect", "good"', '"life", "good"']) assert.ok(campaign.includes(chip), chip);
    assert.ok(campaign.includes("🌿 Kelp in"));
});

test("Clear Water and a new phase leave nothing of the boss's behind", () => {
    const body = campaign.slice(campaign.indexOf("function clearMe"), campaign.indexOf("function letterBlocked"));
    for (const s of ["thorns", "gum", "bombAt", "curse", "snow", "folds", "piles", "torn", "barn", "molten", "glitched", "shifted", "sink", "prickly", "boulders", "heart", "lava", "stash", "crust", "slag", "sands", "hourOn", "wrapped", "fuseCells", "trident", "air", "gasp", "wave", "eye", "clam", "funnel", "trem", "dig", "scales", "nuts", "autoFix", "laser", "cap", "gz", "fire", "eggs", "lings", "rc", "swap", "scan", "dl", "reels", "frags"])
        assert.match(body, new RegExp(`f\\.${s} = null`), s);
    assert.match(body, /f\.drips = \[\]/);
});

test("each secret world's reveal has its own soundtrack, in place of beeps", async () => {
    const { existsSync } = await import("node:fs");
    const heist = read("js/heist.js"), travel = read("js/travel.js");
    for (const w of ["hollow", "atlantis", "dunes", "cave", "rift", "overdrive"]) assert.ok(existsSync(new URL(`../../../web/audio/sfx/scene/reveal-${w}.mp3`, import.meta.url)), w);
    assert.match(heist, /scene\.cue = "scene\/reveal-" \+ secret/);
    assert.match(travel, /cue: "scene\/reveal-rift"/);
    assert.doesNotMatch(heist, /s\.tone\(/);
    assert.doesNotMatch(travel.slice(travel.indexOf("S.rift = {"), travel.indexOf("async function perform(")), /s\.tone\(/);
});

test("every icon of a move or ability is one of the game's drawn icons (no emoji reaches the page)", () => {
    const glyphs = read("js/glyphs.js");
    const table = glyphs.slice(glyphs.indexOf("const EMOJI = {"), glyphs.indexOf("// the emoji we look for"));
    const missing = [...MOVES, ...ABILITIES].map(m => m.icon.replace(/\uFE0F/g, "")).filter(i => !table.includes(`"${i}"`) && !table.includes(`"${i}\uFE0F"`));
    assert.deepEqual([...new Set(missing)], []);
});


test("no boss shows the same drawn icon for two of its moves", () => {
    const glyphs = read("js/glyphs.js");
    const emoji = vm.runInNewContext("(" + glyphs.match(/const EMOJI = (\{[\s\S]*?\n    \});/)[1] + ")");
    const repeats = [];
    for (const [world, list] of Object.entries(ctx.P.MOVES)) {
        const seen = new Map();
        for (const m of list) {
            const name = emoji[m.icon.replace(/\uFE0F/g, "")];
            if (seen.has(name)) repeats.push(`${world}: ${seen.get(name)} and ${m.kind}`);
            seen.set(name, m.kind);
        }
    }
    assert.deepEqual(repeats, []);
});


// Sounds. Every move and ability has one, and no two share it. SHARED lists what still does: take a line out as each is
// given its own, and never add one.
const SHARED = [
    "autofill diver", "check tidechart", "chorus conch",
    "cleanse oasis", "fireup bake",
    "freeze hibernate", "hint cache",
    "scatter tumble",
    "sun sapling",
    "time sandclock", "vines rootnet kelp",
];
const groups = key => {
    const by = new Map();
    for (const m of [...MOVES, ...ABILITIES]) by.set(key(m), [...(by.get(key(m)) || []), m.kind]);
    return [...by.values()].filter(g => g.length > 1).map(g => g.join(" ")).sort();
};

test("every boss move and ability makes a sound", () => {
    assert.equal([...MOVES, ...ABILITIES].filter(m => typeof m.sound !== "function").map(m => m.kind).join(" "), "");
});

test("no two moves or abilities share a sound", () => {
    assert.deepEqual(groups(m => m.sound.toString()).filter(g => !SHARED.includes(g)), []);
    assert.deepEqual(SHARED.filter(g => !groups(m => m.sound.toString()).includes(g)), []);
});
