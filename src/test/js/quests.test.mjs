// quests.js: the bank, the turns it takes, and what changes once every campaign level is cleared.
// Run with: node --test src/test/js/*.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const web = path => readFileSync(new URL("../../../web/" + path, import.meta.url), "utf8");
const SOURCE = web("js/quests.js");
// the site's own random numbers, so the picks here are the picks players get
const RANDOM = web("js/util.js").match(/function rng\(seed\)[\s\S]*?function hash\(text\)[\s\S]*?\n    \}/)[0];
function load() {
    const saved = {};
    const ctx = {
        done: false, console, Date,
        Bus: { on: () => {} }, Game: { state: {} }, Worlds: { current: { id: "paper" } },
        Boxes: { SPECIAL: ["a", "b"], KINDS: { general: { name: "General Box" }, a: { name: "A Box" }, b: { name: "B Box" } }, kindFor: () => "general", add: () => {}, count: () => 0 },
        Collection: { store: () => ({ badges: [] }), save: () => {} },
        dayKey: d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`
    };
    ctx.Campaign = { complete: () => ctx.done };
    vm.createContext(ctx);
    vm.runInContext(`${RANDOM}\nthis.U = { rng, hash, store: null };`, ctx);
    ctx.U.store = { get: (k, d) => (k in saved ? JSON.parse(saved[k]) : d), set: (k, v) => { saved[k] = JSON.stringify(v); } };
    vm.runInContext(SOURCE + "\nthis.q = Quests;", ctx);
    return { ctx, q: ctx.q, saved };
}
const own = x => JSON.parse(JSON.stringify(x));                    // (a copy of this realm's own)
const campaignOnes = (q, s) => own(s.picks).filter(id => q.bank[id].campaign);
const day = n => { const d = new Date(Date.UTC(2026, 11, 1) + n * 864e5); return d.toISOString().slice(0, 10).replace(/-/g, ""); };
const sunday = n => { const d = new Date(Date.UTC(2026, 10, 29) + n * 7 * 864e5); return d.toISOString().slice(0, 10).replace(/-/g, ""); };

test("the bank is large, and every quest has its own name", () => {
    const { q } = load();
    const all = Object.values(q.bank), days = all.filter(x => x.id[0] === "d"), weeks = all.filter(x => x.id[0] === "w");
    assert.ok(days.length > 750 && weeks.length > 750, `${days.length} daily, ${weeks.length} weekly`);
    const seen = new Map();
    {
        for (const x of all) {
            assert.ok(!seen.has(x.text), `"${x.text}" is both ${seen.get(x.text)} and ${x.id}`);
            seen.set(x.text, x.id);
            assert.ok(x.target >= 1 && Number.isInteger(x.target) && (x.add || x.set) && x.text.length <= 54 && !/undefined|NaN|!/.test(x.text), `${x.id}: ${x.text}`);
        }
    }
});

test("eight a day and eight a week, the same for everyone", () => {
    const first = load().q, second = load().q;
    for (const [a, b] of [[first.dayState(), second.dayState()], [first.state(), second.state()]]) {
        assert.equal(new Set(a.picks).size, 8);
        assert.deepEqual(own(a.picks), own(b.picks));
        assert.deepEqual(own(a.picks), own(first[a.day ? "dayState" : "state"]().picks));
    }
});

for (const done of [false, true]) {
    test(`two years without quick repeats${done ? " (campaign finished)" : ""}`, () => {
        const { ctx, q } = load();
        ctx.done = done;
        for (const [cats, pick, key, length, gap, familyGap] of [[q.banks.CATS, q.dayPick, day, 730, 14, 2], [q.banks.WEEK_CATS, q.weekPick, sunday, 104, 8, 2]]) {
            const last = new Map(), lastFamily = new Map(), used = new Set();
            let shortest = Infinity;
            for (let n = 0; n < length; n++) {
                const picks = cats.map(cat => pick(key(n), cat));
                assert.equal(new Set(picks.map(id => q.bank[id].text)).size, 8);
                for (const id of picks) {
                    const f = q.bank[id].family;
                    if (done) assert.ok(!q.bank[id].campaign, id);
                    if (last.has(id)) shortest = Math.min(shortest, n - last.get(id));
                    if (lastFamily.has(f)) assert.ok(n - lastFamily.get(f) >= familyGap, `${f} two ${length > 200 ? "days" : "weeks"} running (${n})`);
                    last.set(id, n);
                    lastFamily.set(f, n);
                    used.add(id);
                }
            }
            assert.ok(shortest >= gap, `a quest came back after ${shortest}`);
            console.log(`  ${done ? "finished" : "playing"} ${length > 200 ? "days" : "weeks"}: ${used.size} different quests, none back within ${shortest}`);
        }
    });
}

// a day has one of each daily, so a daily quest about dailies can be finished with those five
test("every daily quest about today's dailies can be done in a day", () => {
    const { ctx, q } = load();
    const grids = { easy: [5, 21, 10], medium: [5, 21, 10], hard: [5, 21, 10], challenge: [6, 30, 14], boss: [5, 21, 10] };
    const dailies = Object.entries(grids).map(([k, [size, squares, words]]) => ({ size, squares, answers: Array(words).fill("SEAT"), seconds: 20, mistakes: 0, checked: 0, revealed: 0, counted: true, points: 200,
        ...(k === "boss" ? { mode: "campaign", daily: true, difficulty: "medium", campaign: { special: "daily", stars: 3, boss: true }, campaignStats: { boss: true, used: 0, blocks: 2, hits: 0, combo: 5, closest: 0.2 } } : { mode: "daily", difficulty: k }) }));
    for (const x of Object.values(q.bank).filter(x => /^d\.(today|speed)\./.test(x.id) || /^d\.look\.today\./.test(x.id) || /^d\.accuracy\.(clean|few|nohelp|noreveal|pure|bothclean|bothpure|quickclean)\./.test(x.id))) {
        if (/^d\.speed\.(any|several|small)\./.test(x.id)) continue;       // (any puzzle: the Archive has as many as wanted)
        const had = [];
        let n = 0;
        const look = x.id.startsWith("d.look.") ? x.id.split(".")[3].split("-")[0] : null;
        for (const info of dailies) {
            // the player wears the world asked for; the Boss is always fought in its own
            ctx.Worlds.current = { id: info.daily ? "space" === look ? "rain" : "space" : look || "paper" };
            if (x.set) { const v = x.set(info, had); if (v && !had.includes(v)) had.push(v); n = had.length; }
            else n += Number(x.add(info)) || 0;
        }
        assert.ok(n >= x.target, `${x.id} "${x.text}": ${n} of ${x.target}`);
    }
});

test("the worlds quests name are the site's own, without the secret ones", () => {
    const { q } = load();
    const names = {};
    for (const file of readdirSync(new URL("../../../web/js/worlds/", import.meta.url))) {
        if (/secret|-scene/.test(file)) continue;
        const m = web("js/worlds/" + file).match(/id: "(\w+)",\s*name: "([^"]+)"/);
        if (m) names[m[1]] = m[2];
    }
    const looks = own(q.looks);
    for (const [id, name] of Object.entries(looks)) assert.equal(names[id], name, id);
    assert.deepEqual(Object.keys(names).filter(id => !looks[id]).sort(), ["overdrive", "rift"]);     // (both hidden until opened)
});

test("a finished campaign gets no campaign quests", () => {
    const { ctx, q } = load();
    ctx.done = true;
    for (const s of [q.dayState(), q.state()]) {
        assert.deepEqual(campaignOnes(q, s), []);
        assert.equal(new Set(s.picks).size, 8);
    }
});

test("a quest already picked is swapped in place when the campaign ends, a finished one stays", () => {
    for (const finished of [false, true]) {
        const { ctx, q } = load();
        const week = q.state(), mine = campaignOnes(q, week);
        assert.equal(mine.length, 1, "a week starts with one campaign quest");
        if (finished) week.done[mine[0]] = true;
        ctx.U.store.set("quests", week);
        ctx.done = true;
        const after = q.state();
        assert.deepEqual(campaignOnes(q, after), finished ? mine : []);
        own(after.picks).forEach((id, k) => { if (finished || week.picks[k] !== mine[0]) assert.equal(id, week.picks[k]); });
        assert.equal(new Set(after.picks).size, 8);
    }
});

test("the level that finishes the campaign still counts", () => {
    const { ctx, q } = load();
    const mine = campaignOnes(q, q.state());
    ctx.done = true;
    q.onWin({ mode: "campaign", campaign: { stars: 3, boss: true, level: 5 }, campaignStats: { boss: true, used: 0, blocks: 0, hits: 0, combo: 1, closest: 0.1 }, seconds: 50, answers: [], squares: 21, size: 5 });
    const after = own(q.state()), moved = mine.filter(id => after.progress[id] > 0);
    for (const id of moved) assert.ok(after.picks.includes(id) === !!after.done[id], id);
    for (const id of campaignOnes(q, after)) assert.ok(after.done[id]);
});

test("a solve moves the quests it fits, and an unknown saved quest starts the day again", () => {
    const { ctx, q } = load();
    const info = { mode: "daily", difficulty: "easy", counted: true, seconds: 30, mistakes: 0, checked: 0, revealed: 0, size: 5, squares: 21, points: 190, answers: ["EASE", "SEAT", "TONE"] };
    q.onWin(info);
    assert.ok(Object.values(own(q.dayState()).progress).some(n => n > 0));
    const s = q.dayState();
    s.picks[0] = "d.gone.family.1";
    ctx.U.store.set("dayquests", s);
    assert.ok(own(q.dayState().picks).every(id => q.bank[id]));
});

// "Fill In" quests count squares: a letter where two answers cross is one square
test("a shipped puzzle fills in as many E's as it has squares with an E", () => {
    // (everything a quest reads off a solve is really given to it)
    const game = web("js/game.js");
    for (const field of ["size: p.size", "items: game.itemsUsed", "letters: p.solution", "squares: p.solution", "answers: [...p.across"]) assert.ok(game.includes(field), field);
    const puzzle = JSON.parse(readFileSync(new URL("../../main/resources/daily/2026-11-29-easy.json", import.meta.url), "utf8"));
    const letters = puzzle.solution.flatMap(row => [...row]).filter(ch => /[A-Z]/.test(ch)).join("");
    const es = letters.split("E").length - 1;
    assert.ok(es > 0);
    const { ctx, q } = load();
    const id = Object.keys(q.bank).filter(k => k.startsWith("d.words.letter.E-")).sort((a, b) => q.bank[b].target - q.bank[a].target)[0];
    const s = q.dayState();
    s.picks[4] = id;
    ctx.U.store.set("dayquests", s);
    q.onWin({ mode: "archive", archive: true, difficulty: "easy", date: "2026-11-29", seconds: 90, size: 5, letters, answers: [...puzzle.across, ...puzzle.down].map(e => e.answer) });
    assert.equal(q.dayState().progress[id], es);
});

// the letter quests' targets stay within about a dozen puzzles' worth (20 since the 2026-11-30 to 2027-02-27 dailies, which have fewer Fs and Ks than the first 50 days; a week still has 35 puzzles)
test("no letter quest asks for more than a dozen puzzles' worth", () => {
    const { q } = load();
    const folder = new URL("../../main/resources/daily/", import.meta.url);
    const grids = readdirSync(folder).filter(f => f.endsWith(".json") && !f.includes("board")).map(f => JSON.parse(readFileSync(new URL(f, folder), "utf8")))
        .filter(p => p.solution).map(p => p.solution.flatMap(row => [...row]).join(""));
    for (const x of Object.values(q.bank).filter(x => /\.words\.(letter|rare|either)\./.test(x.id) && x.id.split(".")[3].includes("-"))) {
        const names = x.id.split(".")[3].split("-").slice(0, -1).join(",").split(",");
        const per = grids.reduce((n, g) => n + [...g].filter(ch => names.includes(ch)).length, 0) / grids.length;
        const puzzles = x.target / per;
        assert.ok(puzzles <= (x.id[0] === "d" ? 3.4 : 20), `${x.id} "${x.text}": ${puzzles.toFixed(1)} puzzles`);
    }
});

