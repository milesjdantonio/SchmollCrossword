// One-word clues that fit several answers of the same length don't come back into the campaign.
// vague-clues.tsv: answer | the vague clue | what replaced it. (A puzzle keeps the old one only where the new clue
// would repeat another of its clues or name one of its answers.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const rows = readFileSync(new URL("vague-clues.tsv", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean).map(l => l.split("|"));
const campaign = new URL("../../main/resources/campaign/", import.meta.url);

// the lessons whose one-word clues are meant to mislead, have two meanings or be synonyms keep theirs
const STYLED = ["misdirection", "double", "wordplay", "synonyms"];
const lessonJava = readFileSync(new URL("../../main/java/com/crossword/Lesson.java", import.meta.url), "utf8");
const course = Object.fromEntries([...lessonJava.matchAll(/Map\.entry\("(\w+)",\s*List\.of\(([^)]*)\)/g)].map(m => [m[1], [...m[2].matchAll(/"(\w+)"/g)].map(x => x[1])]));
const styled = file => { const [, world, level] = file.match(/^(\w+?)-(\d)/); return STYLED.includes(course[world][level - 1]); };

test("every replacement says more than one word", () => {
    assert.deepEqual(rows.filter(([, , now]) => !now.includes(" ")).map(r => r.join(" ")), []);
});

test("the vague one-word clues stay rewritten", () => {
    assert.equal(Object.keys(course).length, 21);
    const vague = new Map(rows.map(([a, old, now]) => [`${a}|${old}`, now]));
    const left = [];
    for (const file of readdirSync(campaign)) {
        if (styled(file)) continue;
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

// Expert and secret-world puzzles (and the Hard dailies) don't get the plain replacement: harder-clues.tsv has a
// harder one for each answer, as answer | for the challenge-size secret worlds | for expert | for the Celestial Rift.
const harder = new Map(readFileSync(new URL("harder-clues.tsv", import.meta.url), "utf8").split(String.fromCharCode(10)).map(l => l.trim()).filter(Boolean)
    .map(l => l.split("|")).map(([a, ...tiers]) => [a, tiers]));
const plain = new Set(rows.flatMap(([a, old, now]) => [`${a}|${old}`, `${a}|${now}`]));
const SECRET = ["hollow", "atlantis", "dunes", "cave", "rift", "overdrive"];
const daily = new URL("../../main/resources/daily/", import.meta.url);

function stillPlain(folder, wanted) {
    const found = [];
    for (const file of readdirSync(folder)) {
        if (!file.endsWith(".json")) continue;
        const puzzle = JSON.parse(readFileSync(new URL(file, folder), "utf8"));
        if (!puzzle.across || !wanted(file, puzzle)) continue;
        const entries = [...puzzle.across, ...puzzle.down];
        const clues = new Set(entries.map(e => e.clue.toLowerCase()));
        const answers = new Set(entries.map(e => e.answer));
        const fits = clue => !clues.has(clue.toLowerCase()) && !(clue.toUpperCase().match(/[A-Z]+/g) || []).some(w => answers.has(w));
        const defining = !file.startsWith("20") && (([, w, level]) => level <= 4 && course[w][level - 1].startsWith("defin"))(file.match(/^(\w+?)-(\d)/));
        for (const e of entries) {
            if (!plain.has(`${e.answer}|${e.clue}`) || !harder.has(e.answer)) continue;
            if (harder.get(e.answer).some(c => fits(c) && !(defining && (c.includes("___") || c.endsWith("?"))))) found.push(`${file} ${e.answer} "${e.clue}"`);
        }
    }
    return found.slice(0, 10);
}

test("harder clues say more than one word and don't give the answer away", () => {
    assert.ok(harder.size > 150);
    for (const [answer, tiers] of harder) {
        assert.equal(tiers.length, 3, answer);
        for (const clue of tiers) {
            assert.ok(clue.includes(" "), `${answer}: ${clue}`);
            assert.ok(!(clue.toUpperCase().match(/[A-Z]+/g) || []).includes(answer), `${answer}: ${clue}`);
        }
    }
});

test("expert and secret-world puzzles keep their harder clues", () => {
    assert.deepEqual(stillPlain(campaign, (file, p) => !styled(file) && (p.difficulty === "expert" || SECRET.includes(file.split("-")[0]))), []);
    assert.deepEqual(stillPlain(daily, (file, p) => p.difficulty === "hard" || p.difficulty === "expert"), []);
});

test("the shipped dailies have none of the vague one-word clues", () => {
    const vague = new Map(rows.map(([a, old, now]) => [`${a}|${old}`, now]));
    const left = [];
    for (const file of readdirSync(daily)) {
        if (!file.endsWith(".json")) continue;
        const puzzle = JSON.parse(readFileSync(new URL(file, daily), "utf8"));
        if (!puzzle.across) continue;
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

test("the Puzzle of the Week has no one-word clues", () => {
    const weekly = new URL("../../main/resources/weekly/", import.meta.url), left = [];
    for (const file of readdirSync(weekly)) {
        const puzzle = JSON.parse(readFileSync(new URL(file, weekly), "utf8"));
        for (const e of [...puzzle.across, ...puzzle.down]) if (!e.clue.includes(" ")) left.push(`${file} ${e.answer} "${e.clue}"`);
    }
    assert.deepEqual(left.slice(0, 10), []);
});

// The rarer vague ones: rare-clues.tsv is answer | the old clue | the plain replacement | the harder one (expert and
// secret-world puzzles, and the Hard dailies). A puzzle keeps the old clue only where neither would fit.
const rare = new Map(readFileSync(new URL("rare-clues.tsv", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean)
    .map(l => l.split("|")).map(([a, old, ...now]) => [`${a}|${old}`, now]));

test("the rarer vague one-word clues stay rewritten", () => {
    assert.ok(rare.size > 800);
    for (const [key, now] of rare) {
        const answer = key.split("|")[0];
        for (const clue of now) {
            assert.ok(clue.includes(" "), `${key}: ${clue}`);
            assert.ok(!(clue.toUpperCase().match(/[A-Z]+/g) || []).includes(answer), `${key}: ${clue}`);
        }
    }
    const left = [];
    for (const [folder, isCampaign] of [[campaign, true], [daily, false]]) {
        for (const file of readdirSync(folder)) {
            if (!file.endsWith(".json") || (isCampaign && styled(file))) continue;
            const puzzle = JSON.parse(readFileSync(new URL(file, folder), "utf8"));
            if (!puzzle.across) continue;
            const entries = [...puzzle.across, ...puzzle.down];
            const clues = new Set(entries.map(e => e.clue.toLowerCase()));
            const answers = new Set(entries.map(e => e.answer));
            const defining = isCampaign && (([, w, level]) => level <= 4 && course[w][level - 1].startsWith("defin"))(file.match(/^(\w+?)-(\d)/));
            for (const e of entries) {
                const now = rare.get(`${e.answer}|${e.clue}`);
                if (now && now.some(c => !clues.has(c.toLowerCase()) && !(c.toUpperCase().match(/[A-Z]+/g) || []).some(w => answers.has(w))
                    && !(defining && (c.includes("___") || c.endsWith("?"))))) left.push(`${file} ${e.answer} "${e.clue}"`);
            }
        }
    }
    assert.deepEqual(left.slice(0, 10), []);
});

// giveaway-clues.tsv: answer | a clue that held part of its answer ("Lone wolf" for LONER) | what replaced it
test("the clues that gave part of their answer away stay rewritten", () => {
    const old = new Set(readFileSync(new URL("giveaway-clues.tsv", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean).map(l => l.split("|")).map(([a, was]) => `${a}|${was}`));
    assert.ok(old.size > 40);
    const back = [];
    for (const folder of [campaign, new URL("../../main/resources/campaign-hard/", import.meta.url), daily, new URL("../../main/resources/weekly/", import.meta.url)]) {
        for (const file of readdirSync(folder).filter(f => f.endsWith(".json"))) {
            const puzzle = JSON.parse(readFileSync(new URL(file, folder), "utf8"));
            for (const e of [...(puzzle.across || []), ...(puzzle.down || [])]) if (old.has(`${e.answer}|${e.clue}`)) back.push(`${file} ${e.answer} "${e.clue}"`);
        }
    }
    assert.deepEqual(back.slice(0, 10), []);
});
