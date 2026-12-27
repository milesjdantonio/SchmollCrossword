// The Collection's rewards: at least fifty of every kind, ids that never clash, and a style for everything that's
// drawn by CSS. Run with: node --test "src/test/js/**/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");
function load() {
    const node = () => ({ style: {}, dataset: {}, classList: { toggle() {} }, getContext: () => null, appendChild() {}, set textContent(v) {} });
    const proto = () => ({ prototype: {} });
    const ctx = {
        document: { createElement: node, head: node(), documentElement: node(), getElementById: () => null, addEventListener() {}, dispatchEvent() {} },
        Node: proto(), Element: proto(), DocumentFragment: proto(), HTMLElement: proto(), CustomEvent: class {},
        U: { el: node, store: { get: (k, d) => d, set() {} }, hash: () => 0 }, Bus: { on() {}, emit() {} },
        Bosses: { info: w => ({ name: "The " + w }) }
    };
    vm.createContext(ctx);
    for (const f of ["js/glyphs.js", "js/cosmetics.js", "js/collection.js"]) vm.runInContext(read(f), ctx);
    vm.runInContext("this.c = Collection; this.k = Cosmetics; this.g = Glyph;", ctx);
    return ctx;
}

test("at least fifty of every kind, with their own ids", () => {
    const { c } = load();
    for (const [kind, info] of Object.entries(c.KIND)) assert.ok(info.list.length >= 50, `${kind}: ${info.list.length}`);
    const ids = Array.from(c.everything(), x => x.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
    for (const x of c.everything()) {
        assert.ok(c.RARITIES.includes(x.rarity), x.id);
        if (x.kind === "icon") assert.match(x.id, /^icon-[a-z0-9-]{1,40}$/);          // what the leaderboard accepts
        if (x.kind === "banner") assert.match(x.id, /^banner-[a-z0-9-]{1,40}$/);
    }
});

test("every banner, movement and treatment has a style, and every drawn particle an icon", () => {
    const { c, k, g } = load();
    const css = read("css/cosmetics.css");
    for (const moves of Object.values(k.BANNER_ART)) for (const [how] of moves) assert.ok(css.includes(".mv-" + how), "banner " + how);
    for (const i of k.ICONS) if (i.move) assert.ok(css.includes(".pi-" + i.move), "icon " + i.move);
    for (const l of c.LETTERS) if (l.fx) assert.ok(css.includes(".lfx-" + l.fx), "letters " + l.fx);
    for (const h of c.HIGHLIGHTS) if (h.fx) assert.ok(css.includes(".hlfx-" + h.fx), "highlight " + h.fx);
    for (const i of k.ICONS) assert.ok(g.names().includes(i.glyph), i.glyph);
    const parts = [...c.EFFECTS.flatMap(e => e.bursts), ...c.TRAILS.flatMap(t => [t.burst].flat())];
    for (const p of parts) if (p.shape === "text") for (const t of [p.text].flat()) assert.ok(g.has(t), t);
});

// every companion has a look: a trick of its own in mate-looks.js, and ids the leaderboard accepts
test("every companion has an icon and a hideout banner", () => {
    const ctx = load();
    vm.runInContext(read("js/mate-looks.js") + ";this.m = MateLooks;", ctx);
    const worlds = Array.from(ctx.k.MATE_WORLDS, x => x[0]);
    assert.equal(worlds.length, 21);
    assert.deepEqual(worlds.slice().sort(), Object.keys(ctx.m.MATES).sort());
    assert.equal(new Set(Array.from(ctx.k.MATE_WORLDS, x => x[2])).size, 21, "no two share a name");
    for (const w of worlds) {
        assert.equal(ctx.m.MATES[w].word.length, 3, w);
        for (const kind of ["icon", "banner"]) {
            const id = `${kind}-mate-${w}`;
            assert.ok(ctx.c.ITEMS[id], id);
            assert.match(id, new RegExp(`^${kind}-[a-z0-9-]{1,40}$`));
        }
    }
});

// the plain icons and banners: every one has an act of its own, in icons the game can draw and styles that exist
test("every icon has an act, and every banner is a painting with something in it that moves", () => {
    const { k, g } = load();
    const css = read("css/cosmetics.css"), drawn = new Set(Array.from(g.names()));
    for (const x of Array.from(k.ICONS)) {
        const play = k.ICON_PLAY[x.glyph];
        assert.ok(play, x.name);
        assert.ok(css.includes(`.act-${play[0]} .pi-art`) && css.includes(`.how-${play[2]} .pi-bits`), x.name);
        assert.ok(drawn.has(play[1]), `${x.name}: ${play[1]}`);
    }
    for (const x of Array.from(k.BANNERS)) {
        const s = x.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), parts = Array.from(k.BANNER_ART[s] || []), there = f => existsSync(new URL(`../../../web/img/bn/${s}${f}.webp`, import.meta.url));
        assert.ok(parts.length, x.name);
        assert.ok(there("") && there("-s"), `${x.name}: its picture`);
        parts.forEach(([how], i) => {
            assert.ok(new RegExp(`\\.mv-${how}[ ,)]`).test(css), `${x.name}: .mv-${how}`);
            assert.ok(how === "sweep" || there("-" + i), `${x.name}: part ${i}`);
        });
    }
});

// the living boards: each names a motion that living-boards.css draws, and sits apart from the still ones
test("every living board has its motion", () => {
    const { c } = load();
    const css = read("css/living-boards.css"), living = Array.from(c.COLOURS).filter(x => x.live);
    assert.ok(living.length >= 15, String(living.length));
    for (const x of living) {
        assert.equal(x.family, "Living", x.name);
        assert.match(x.id, /^board-live-/);
        const sheets = [...(css.match(new RegExp(`\\.bv-${x.live} \\{([^}]*)`)) || ["", ""])[1].matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
        assert.ok(sheets.length >= 2, `${x.name} is painted`);
        for (const file of sheets) assert.ok(existsSync(new URL("../../../web" + file, import.meta.url)), file);
        assert.match(css, new RegExp(`\\.bv-${x.live} [^{]*\\{[^}]*animation:`), `${x.name} moves`);
    }
});

// the board shows: each win effect that has one names a show board-shows.js can play, on any square
test("every board show plays on every square", () => {
    const ctx = load();
    vm.runInContext(read("js/board-shows.js") + ";this.s = BoardShows;", ctx);
    const shows = Array.from(ctx.c.EFFECTS).filter(x => x.show);
    assert.ok(shows.length >= 12, String(shows.length));
    for (const x of shows) {
        const show = ctx.s.SHOWS[x.show];
        assert.ok(show, x.name);
        for (const [row, col] of [[0, 0], [2, 2], [4, 1]]) {
            const dx = col - 2, dy = row - 2, m = show({ i: row * 5 + col, row, col, n: 5, s: 60, dx, dy, d: Math.hypot(dx, dy), a: .25, edge: !row, k: 0 });
            assert.ok(m && m.frames.length >= 3 && m.duration > 0 && m.delay >= 0 && m.delay < 4000, x.name);
            assert.doesNotMatch(JSON.stringify(m.frames), /undefined|NaN/, x.name);
        }
    }
});

// the acted trails: each names an act trail-acts.js can play, and has bits for its tile
test("every acted trail has its act", () => {
    const ctx = load();
    vm.runInContext(read("js/trail-acts.js") + ";this.t = TrailActs;", ctx);
    const acted = Array.from(ctx.c.TRAILS).filter(x => x.act);
    assert.ok(acted.length >= 12, String(acted.length));
    for (const x of acted) {
        assert.equal(typeof ctx.t.ACTS[x.act], "function", x.name);
        assert.ok([].concat(x.burst)[0].colors.length, x.name);
    }
    assert.deepEqual(Object.keys(ctx.t.ACTS).sort(), acted.map(x => x.act).sort(), "no act goes unused");
});
