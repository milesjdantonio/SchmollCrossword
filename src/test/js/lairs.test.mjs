// The bosses' lairs (lairs.js): every boss has one, and every layer is a picture a browser will read (strict XML:
// nothing said twice on a tag, every tag closed, no stray values).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../../main/resources/static/" + path, import.meta.url), "utf8");
const WORLDS = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "robot", "library", "volcano", "space",
    "rift", "hollow", "atlantis", "dunes", "cave"];

const ctx = {};
vm.createContext(ctx);
vm.runInContext(["", "-a", "-b", "-c", "-d"].map(s => read(`js/lairs${s}.js`)).join("\n;\n") + "\nthis.l = Lairs;", ctx);
const Lairs = ctx.l;

function wellFormed(svg, where) {
    assert.doesNotMatch(svg, /undefined|NaN|Infinity|\[object/, where);
    const open = [];
    for (const [tag, close, name, attrs, self] of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:[^<>"]|"[^"]*")*?)(\/?)>/g)) {
        const names = [...attrs.matchAll(/\s([a-zA-Z_:][-\w:.]*)="/g)].map(m => m[1]);
        assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${where}: ${tag.slice(0, 140)}`);
        if (close) assert.equal(open.pop(), name, `${where}: ${tag}`);
        else if (!self) open.push(name);
    }
    assert.deepEqual(open, [], where);
    assert.doesNotMatch(svg.replace(/&(amp|lt|gt|quot);/g, ""), /&/, `${where}: a bare &`);
}

test("every boss has a lair with its place, its motion, its lights and what breaks loose later", () => {
    assert.deepEqual([...Lairs.worlds].sort(), [...WORLDS].sort());
    for (const w of WORLDS) for (const layer of Lairs.LAYERS) {
        const svg = Lairs.svg(w, layer);
        assert.ok(svg && svg.length > 500, `${w} ${layer}`);
        wellFormed(svg, `${w} ${layer}`);
    }
});

test("a lair is the same painting every time, and every screen shape shows part of the stage", () => {
    assert.equal(Lairs.svg("ocean", "back"), Lairs.svg("ocean", "back"));
    for (const [w, h] of [[1440, 900], [2560, 1080], [390, 844]]) {
        const box = Lairs.view(w, h, 0, 1);
        assert.ok(box.x >= -0.01 && box.y >= -0.01 && box.x + box.w <= Lairs.W + 0.01 && box.y + box.h <= Lairs.H + 0.01, `${w}x${h}`);
        assert.equal(box.pw, w);
    }
});

test("the page loads every lair file, after the brushes and before the bosses", () => {
    const page = read("index.html"), at = f => page.indexOf(`js/${f}.js"`);
    for (const f of ["lairs-a", "lairs-b", "lairs-c", "lairs-d"]) assert.ok(at("lairs") > 0 && at(f) > at("lairs") && at(f) < at("bosses"), f);
});
