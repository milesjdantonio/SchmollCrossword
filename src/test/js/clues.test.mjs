// One-word clues that fit several answers of the same length don't come back into the campaign.
// vague-clues.tsv: answer | the vague clue | what replaced it. (A puzzle keeps the old one only where the new clue
// would repeat another of its clues or name one of its answers.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const rows = readFileSync(new URL("vague-clues.tsv", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean).map(l => l.split("|"));
const campaign = new URL("../../main/resources/campaign/", import.meta.url);

test("the vague one-word clues stay rewritten", () => {
    const vague = new Map(rows.map(([a, old, now]) => [`${a}|${old}`, now]));
    const left = [];
    for (const file of readdirSync(campaign)) {
        const puzzle = JSON.parse(readFileSync(new URL(file, campaign), "utf8"));
        const entries = [...puzzle.across, ...puzzle.down];
        const clues = new Set(entries.map(e => e.clue.toLowerCase()));
        const answers = new Set(entries.map(e => e.answer));
        for (const e of entries) {
            const now = vague.get(`${e.answer}|${e.clue}`);
            if (now && !clues.has(now.toLowerCase()) && !now.toUpperCase().match(/[A-Z]+/g).some(w => answers.has(w))) left.push(`${file} ${e.answer} "${e.clue}"`);
        }
    }
    assert.deepEqual(left.slice(0, 10), []);
});
