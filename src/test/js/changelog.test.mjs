// changelog.js: who is told about an update. Run with: node --test "src/test/js/**/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync(new URL("../../main/resources/static/js/changelog.js", import.meta.url), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(SOURCE + "\nthis.c = Changelog;", ctx);
const { VERSION, RELEASES, shouldPrompt } = ctx.c;
const out = { version: "0.8", date: "2027-01-15" }, coming = { version: "0.8", date: null };

test("only a returning player who missed a released update is told", () => {
    assert.equal(shouldPrompt(null, out, true), true);          // played before the update came out
    assert.equal(shouldPrompt("0.7", out, true), true);
    assert.equal(shouldPrompt("0.8", out, true), false);
    assert.equal(shouldPrompt(null, out, false), false);        // brand new
    assert.equal(shouldPrompt(null, coming, true), false);      // not released yet
});

test("every release has a number, and a date only with its changes", () => {
    assert.equal(VERSION, RELEASES[0].version);
    for (const r of RELEASES) {
        assert.match(r.version, /^\d+\.\d+$/);
        if (r.date !== null) { assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/); assert.ok(r.changes.length > 0); }
    }
});
