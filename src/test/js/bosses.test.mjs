// The boss pictures. The Atlas turns each one into an image, which a browser reads as strict XML: one attribute
// written twice on a tag and that boss is simply missing there (the page itself shrugs it off).
// Run with: node --test "src/test/js/**/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../../main/resources/static/" + path, import.meta.url), "utf8");
const WORLDS = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "robot", "library", "volcano", "space",
    "rift", "hollow", "atlantis", "dunes", "cave"];

test("every boss picture is well-formed: no tag says an attribute twice", () => {
    const ctx = { U: { rng: () => () => 0.5, el: () => ({}), motion: () => "full" } };
    vm.createContext(ctx);
    vm.runInContext(read("js/bosses.js") + "\nthis.b = Bosses;", ctx);
    for (const w of WORLDS) {
        const svg = ctx.b.svg(w);
        for (const [tag] of svg.matchAll(/<[a-zA-Z][^<>]*>/g)) {
            const names = [...tag.matchAll(/\s([a-zA-Z_:][-\w:.]*)="/g)].map(m => m[1]);
            assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${w}: ${tag.slice(0, 140)}`);
        }
    }
});

// the attack scenes (boss-looks.js): one for every boss, its movements written in boss-looks.css, nothing malformed
test("every boss has an attack scene, with its own movement and well-formed effects", () => {
    const ctx = { U: { rng: () => () => 0.5, el: () => ({}) } };
    vm.createContext(ctx);
    vm.runInContext(read("js/boss-looks.js") + "\nthis.l = BossLooks;", ctx);
    const css = read("css/boss-looks.css");
    for (const w of WORLDS) {
        const s = ctx.l.SCENES[w];
        assert.ok(s, "a scene for " + w);
        assert.ok(css.includes(`.bl-${w} .bl-actor`), "a movement for " + w);
        assert.ok(css.includes(`.hit-${s.hit} `), `${w}: squares that ${s.hit}`);
        assert.equal(s.word.length, 3, w);
        const art = s.back() + s.front() + s.ammo + s.puff;
        assert.doesNotMatch(art, /undefined|NaN/, w);
        for (const [tag] of art.matchAll(/<[a-zA-Z][^<>]*>/g)) {
            const names = [...tag.matchAll(/\s([a-zA-Z_:][-\w:.]*)="/g)].map(m => m[1]);
            assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${w}: ${tag.slice(0, 140)}`);
        }
        for (const [, cls] of art.matchAll(/class="(g-[a-z]+|fx-[a-z]+)"/g)) assert.match(css, new RegExp(`\\.${cls}\\b`), `${w}: .${cls}`);
    }
});
