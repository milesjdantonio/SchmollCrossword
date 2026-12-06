import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../../../web/js/boss-pace.js", import.meta.url), "utf8");
const context = {};
vm.createContext(context);
vm.runInContext(source + "\nthis.pace = BossPace;", context);
const factor = (world, phase, special = false) => context.pace.factor(world, phase, special);

test("campaign Void keeps the tested phase-one pace and original later-phase acceleration", () => {
    assert.equal(factor("space", 1), 1.4474);
    assert.ok(Math.abs(factor("space", 2) - 1.361556) < 0.000001);
    assert.ok(Math.abs(factor("space", 3) - 1.27986264) < 0.000001);
});

test("Void special fights keep the unmodified solve-time factor", () => {
    assert.equal(factor("space", 1, true), 1);
    assert.equal(factor("space", 3, true), 1);
});

test("every other campaign boss retains the original phase curve", () => {
    assert.equal(factor("cave", 1), 1);
    assert.equal(factor("rift", 1), 1);
    assert.ok(Math.abs(factor("cave", 2) - 0.94) < 0.000001);
    assert.ok(Math.abs(factor("rift", 3) - 0.8836) < 0.000001);
});
