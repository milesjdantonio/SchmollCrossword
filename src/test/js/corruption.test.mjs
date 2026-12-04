// Each secret world's corruption has abilities that are its alone: a trick, a spell and a seep no other world has.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../main/resources/static/js/corruption.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const WORLDS = ["rift", "hollow", "atlantis", "dunes", "cave"];
const themes = src.slice(src.indexOf("const THEMES = {"), src.indexOf("const themeOf"));
const block = world => {
    const start = themes.indexOf(`\n        ${world}: {`);
    const ends = WORLDS.map(w => themes.indexOf(`\n        ${w}: {`)).filter(i => i > start);
    assert.ok(start >= 0, world + " has a theme");
    return themes.slice(start, ends.length ? Math.min(...ends) : themes.length);
};
const section = (text, name, next) => text.slice(text.indexOf(`\n            ${name}: {`), text.indexOf(`\n            ${next}`));
const types = text => new Set([...text.matchAll(/^                (\w+): \{ type: "(\w+)"/gm)].map(m => m[2]));
const keys = text => [...text.matchAll(/^                (\w+): \{ type: "(\w+)"/gm)].map(m => m[1]);
const lists = (text, name) => [...text.match(new RegExp(`\\n            ${name}: \\[(.*)\\],`))[1].matchAll(/"(\w+)"/g)].map(m => m[1]);
const W = Object.fromEntries(WORLDS.map(w => {
    const b = block(w), tricks = section(b, "tricks", "spellLevels"), spells = section(b, "spells", "seep");
    return [w, { b, tricks: types(tricks), trickKeys: keys(tricks), spells: types(spells), spellKeys: keys(spells), seep: b.match(/seep: "(\w+)"/)[1] }];
}));
const alone = (world, what) => [...W[world][what]].filter(t => WORLDS.every(o => o === world || !W[o][what].has(t)));

for (const world of WORLDS) {
    test(`${world} has a trick and a spell no other world has`, () => {
        assert.ok(alone(world, "tricks").length >= 1, "its own trick");
        assert.ok(alone(world, "spells").length >= 1, "its own spell");
    });
    test(`${world} seeps its own way`, () => {
        assert.equal(WORLDS.filter(o => W[o].seep === W[world].seep).length, 1);
    });
    test(`${world}'s levels only list tricks and spells it has`, () => {
        for (const k of lists(W[world].b, "levels")) assert.ok(W[world].trickKeys.includes(k), "trick " + k);
        for (const k of lists(W[world].b, "spellLevels")) assert.ok(W[world].spellKeys.includes(k), "spell " + k);
    });
}
test("every trick type can be started and finished", () => {
    const begin = src.slice(src.indexOf("const BEGIN = {"), src.indexOf("const FINISH = {"));
    const finish = src.slice(src.indexOf("const FINISH = {"), src.indexOf("function burst("));
    for (const t of new Set(WORLDS.flatMap(w => [...W[w].tricks]))) {
        assert.match(begin, new RegExp(`\\n        ${t}\\(`), "BEGIN " + t);
        assert.match(finish, new RegExp(`\\n        ${t}\\(`), "FINISH " + t);
    }
});
