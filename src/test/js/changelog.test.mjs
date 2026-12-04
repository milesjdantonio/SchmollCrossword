// changelog.js: who is told about an update, and that the releases are in order. Run with: node --test "src/test/js/**/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync(new URL("../../main/resources/static/js/changelog.js", import.meta.url), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(SOURCE + "\nthis.c = Changelog;", ctx);
const { VERSION, RELEASES, older, shouldPrompt } = ctx.c;

test("only a returning player who missed an update is told", () => {
    assert.equal(shouldPrompt(null, "2.0", true), true);        // played before versions were saved
    assert.equal(shouldPrompt("1.3", "2.0", true), true);
    assert.equal(shouldPrompt("2.0", "2.0", true), false);
    assert.equal(shouldPrompt("2.1", "2.0", true), false);
    assert.equal(shouldPrompt(null, "2.0", false), false);      // brand new
});

test("releases run newest first, each with dated changes", () => {
    assert.equal(VERSION, RELEASES[0].version);
    for (let i = 1; i < RELEASES.length; i++) assert.ok(older(RELEASES[i].version, RELEASES[i - 1].version));
    const dates = Array.from(RELEASES.flatMap(r => r.days.map(d => d[0])));
    for (const d of dates) assert.match(d, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(dates, [...dates].sort().reverse());
    for (const r of RELEASES) for (const [, changes] of r.days) assert.ok(changes.length > 0);
});
