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
