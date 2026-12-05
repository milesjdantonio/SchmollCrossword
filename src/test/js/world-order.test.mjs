// The world picker lists the worlds in the order they come in the campaign
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = p => readFileSync(new URL("../../../" + p, import.meta.url), "utf8");
const app = read("web/js/app.js"), java = read("src/main/java/com/crossword/Campaign.java");
const order = [...app.match(/const WORLD_ORDER = \[([\s\S]*?)\];/)[1].matchAll(/"(\w+)"/g)].map(m => m[1]);
const sections = name => [...java.match(new RegExp(String.raw`static final List<Section> ${name} = List\.of\(([\s\S]*?)\n\s*\);`))[1].matchAll(/new Section\("(\w+)"/g)].map(m => m[1]);

test("every campaign world has its place, the road's worlds in the road's order", () => {
    const road = sections("SECTIONS"), secret = sections("SECRET");
    assert.equal(road.length, 15);
    assert.deepEqual(order.filter(w => road.includes(w)), road);
    assert.deepEqual([...order].sort(), [...road, ...secret].sort());
});

test("a secret world follows the world whose page it takes", () => {
    for (const [secret, parent] of [["hollow", "squirrel"], ["atlantis", "ocean"], ["dunes", "desert"], ["overdrive", "arcade"], ["cave", "volcano"], ["rift", "space"]])
        assert.equal(order.indexOf(secret), order.indexOf(parent) + 1, secret);
});
