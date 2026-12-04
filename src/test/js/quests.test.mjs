// quests.js: the bank, and what changes once every campaign level is cleared. Run with: node --test src/test/js/*.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync(new URL("../../main/resources/static/js/quests.js", import.meta.url), "utf8");
const CAMPAIGN = /campaign|level/i;
function load() {
    const saved = {};
    const seeded = n => { let x = (n % 2147483646) + 1; return () => (x = x * 16807 % 2147483647) / 2147483647; };
    const ctx = {
        done: false, console,
        U: { store: { get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => { saved[k] = JSON.stringify(v); } }, rng: seeded, hash: s => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) },
        Bus: { on: () => {} }, Game: { state: { puzzle: { size: 5 } } }, Worlds: { current: { id: "paper" } },
        Boxes: { SPECIAL: ["a", "b"], KINDS: { general: { name: "General Box" }, a: { name: "A Box" }, b: { name: "B Box" } }, kindFor: () => "general", add: () => {}, count: () => 0 },
        Collection: { store: () => ({ badges: [] }), save: () => {} },
        dayKey: d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`
    };
    ctx.Campaign = { complete: () => ctx.done };
    vm.createContext(ctx);
    vm.runInContext(SOURCE + "\nthis.q = Quests;", ctx);
    return { ctx, q: ctx.q, saved };
}
const FROM_CAMPAIGN = ["levels5", "stars10", "boss1", "three2", "d-level", "d-stars"];
const campaignOnes = s => [...s.picks].filter(id => FROM_CAMPAIGN.includes(id));   // (a copy of this realm's own)

test("eight a day and eight a week, no repeats", () => {
    const { q } = load();
    for (const s of [q.dayState(), q.state()]) assert.equal(new Set(s.picks).size, 8);
});

test("a finished campaign gets no campaign quests", () => {
    const { ctx, q } = load();
    ctx.done = true;
    for (const s of [q.dayState(), q.state()]) {
        assert.deepEqual(campaignOnes(s), []);
        assert.equal(new Set(s.picks).size, 8);
    }
});

test("quests already picked are swapped in place, finished ones stay", () => {
    const { ctx, q, saved } = load();
    const week = q.state();
    const mine = campaignOnes(week);
    assert.ok(mine.length >= 2, "a week starts with two campaign quests");
    week.done[mine[0]] = true;
    ctx.U.store.set("quests", week);
    ctx.done = true;
    const after = q.state();
    assert.deepEqual(campaignOnes(after), [mine[0]]);
    after.picks.forEach((id, k) => { if (!mine.includes(week.picks[k]) || week.picks[k] === mine[0]) assert.equal(id, week.picks[k]); });
    assert.equal(new Set(after.picks).size, 8);
});

test("the level that finishes the campaign still counts", () => {
    const { ctx, q } = load();
    const week = q.state(), mine = campaignOnes(week);
    ctx.done = true;
    q.onWin({ campaign: { stars: 3, boss: true }, seconds: 60 });
    const after = JSON.parse(JSON.stringify(q.state()));
    assert.ok(mine.some(id => after.picks.includes(id)), "the quests it moved along or finished were counted first");
    for (const id of campaignOnes(after)) assert.ok(after.done[id]);
});
