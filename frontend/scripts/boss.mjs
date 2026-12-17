// Fights the same bosses on the old site and the new build in a hidden test browser, on a clock the test steps by
// hand, so the two fights happen in lockstep: after every step the fight, the boards and the screen must match.
// Needs the game server on localhost:8090, `npm run build` and the local test-browser helper (tools/browser-test).
//   node scripts/boss.mjs <folder for pictures> [world ...]
// Campaign boss puzzles are shipped files, so nothing is made.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { OLD, missing, serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";

const out = process.argv[2];
if (!out) throw new Error("say where the pictures go: node scripts/boss.mjs <folder>");
const TWICE = process.argv.includes("--old-twice");
const asked = process.argv.slice(3).filter(a => !a.startsWith("--"));
const WORLDS = asked.length ? asked : ["paper", "volcano", "dunes"];
const { launch } = await import(new URL("../../tools/browser-test/cdp.mjs", import.meta.url).href);
const server = await serveNew();

// saved data, the same "random" numbers, and time that only moves when the test says so
const seed = () => {
    if (location.protocol === "about:") return;
    let n = 12345;
    Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647;
    window.__reseed = () => { n = 12345; };
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    localStorage.clear();
    localStorage.setItem("schmoll.fresh", "1");
    localStorage.setItem("schmoll.introSeen", "1");
    // no sound: the intro would wait on the real audio clock, which the test can't step
    localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
    localStorage.setItem("schmoll.player", JSON.stringify("parity-test-player-0000000000"));
    // every world and ability open, with the story already seen
    localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }));

    let now = 1000, order = 0;
    const timers = new Map();
    const add = (fn, ms, args, every) => {
        if (typeof fn !== "function") return 0;
        const id = ++order;
        timers.set(id, { at: now + Math.max(every ? 1 : 0, +ms || 0), fn, args, every: every ? Math.max(1, +ms || 0) : 0, id });
        return id;
    };
    window.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
    window.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
    window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
    window.requestAnimationFrame = fn => add(() => fn(now), 16 - ((now - 1000) % 16), [], false);
    window.cancelAnimationFrame = id => { timers.delete(id); };
    window.requestIdleCallback = fn => add(() => fn({ didTimeout: false, timeRemaining: () => 10 }), 1, [], false);
    performance.now = () => now;
    const started = Date.UTC(2026, 11, 8, 18);
    Date.now = () => started + now;
    window.__errors = [];
    window.__step = async ms => {
        const end = now + ms;
        for (;;) {
            let next = null;
            for (const t of timers.values()) if (t.at <= end && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
            if (!next) break;
            now = Math.max(now, next.at);
            if (next.every) next.at += next.every; else timers.delete(next.id);
            try { next.fn(...next.args); } catch (err) { window.__errors.push(String(err && err.stack || err)); }
            // what was waiting on a promise runs before the next timer
            for (let i = 0; i < 8; i++) await null;
        }
        now = end;
    };
};

// the fight, without the page's own objects, as text
const snapshot = () => {
    const seen = new WeakSet();
    const plain = value => {
        if (value == null || typeof value === "string" || typeof value === "boolean") return value;
        if (typeof value === "number") return Math.round(value * 10) / 10;
        if (typeof value === "function") return undefined;
        if (value instanceof Node) return "(element)";
        if (typeof value.then === "function") return "(promise)";
        if (value instanceof Set) return [...value].map(plain);
        if (value instanceof Map) return [...value].map(([k, v]) => [plain(k), plain(v)]);
        if (Array.isArray(value)) return value.map(plain);
        if (seen.has(value)) return "(seen)";
        seen.add(value);
        const result = {};
        for (const key of Object.keys(value).sort()) result[key] = plain(value[key]);
        seen.delete(value);
        return result;
    };
    const state = plain(Campaign.fight);
    if (state) state.id = "(when it started)";          // the clock at the start, a fraction of a second apart
    return JSON.stringify(state, null, 1) || "(no fight)";
};

const surface = () => Object.keys(Campaign).sort().map(k => k + ":" + (Object.getOwnPropertyDescriptor(Campaign, k).get ? "get" : typeof Campaign[k])).join(" ");

async function run(site, base, world) {
    const b = await launch(out, { maxMinutes: 8, url: "about:blank", timeoutMs: 45000 });
    const steps = [], problems = [];
    const step = async ms => { await b.ev(`__step(${ms})`); };
    // real time for downloads, with the page's clock standing still
    const until = async (test, tries = 120) => {
        for (let i = 0; i < tries; i++) {
            if (await b.ev(test)) return true;
            await b.sleep(150);
            await step(200);
        }
        return false;
    };
    const record = async label => {
        await b.sleep(60);
        const screen = await b.ev(`({ ...__play.screen(), fight: (${snapshot})(),
            mine: __play.outline("#boss-panel, .boss-panel"), race: __play.outline(".race-bar"),
            warn: __play.outline(".bp-warn, .boss-warn"), abilities: __play.outline(".ab-dock, #ability-dock") })`);
        steps.push({ label, ...screen });
        for (const e of b.errors.splice(0)) problems.push(`${label}: ${e.slice(0, 300)}`);
        for (const e of (await b.ev("window.__errors.splice(0)")) || []) problems.push(`${label}: ${e.slice(0, 300)}`);
    };
    try {
        await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
        await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
        await b.viewport(1366, 860, false);
        await b.send("Page.navigate", { url: `${base}/` });
        await b.sleep(1500);
        if (!await until(`document.readyState === "complete" && typeof Campaign !== "undefined" && !!window.__play`)) throw new Error("the page didn't start");
        await b.ev(`Campaign.ready()`);
        const names = await b.ev(`(${surface})()`);
        await step(2000);
        await b.ev(`(__reseed(), Campaign.play(${JSON.stringify(world)}, 5))`);
        // real time for the files to arrive, then the same number of steps on both, so the fights start together
        await b.sleep(4000);
        for (let i = 0; i < 30; i++) { await step(1000); await b.sleep(150); }
        if (!await b.ev(`!!(Game.state.puzzle && Campaign.fight && document.querySelector("#board .cell"))`)) throw new Error("no boss fight");
        await b.ev(`__reseed()`);
        await record("fight started");
        steps[0].names = names;
        await b.shot(`boss-${world}-start-${site}`);
        // fight on: type now and then, cast each ability, and let the boss attack
        for (let second = 1; second <= 75; second++) {
            await step(1000);
            if (second % 4 === 0) await b.ev("__play.solveOne()");
            if (second === 6 || second === 22 || second === 38) await b.ev(`__play.key(${JSON.stringify(String(second === 6 ? 1 : second === 22 ? 2 : 3))})`);
            await record("second " + second);
            if (second === 40) await b.shot(`boss-${world}-middle-${site}`);
            if (await b.ev(`!Campaign.fight || Campaign.fight.over`)) break;
        }
        // finish it: every phase typed to the end
        for (let i = 0; i < 400; i++) {
            if (await b.ev(`!Campaign.fight || Campaign.fight.over || Game.state.solved`)) break;
            const typed = await b.ev("__play.solveOne()");
            await step(typed ? 150 : 1000);
            await b.sleep(30);
            if (i % 8 === 0) await record("finishing " + i);
        }
        for (let i = 0; i < 20; i++) { await step(1000); await b.sleep(80); }
        await record("after the fight");
        steps.at(-1).results = await b.ev(`__play.outline("#overlay .results")`);
        await b.shot(`boss-${world}-end-${site}`);
    } catch (err) {
        problems.push("STOPPED: " + err.message);
    } finally {
        for (const e of b.errors.splice(0)) problems.push(`end: ${e.slice(0, 300)}`);
        b.close();
    }
    return { steps, problems };
}

let failed = 0;
for (const world of WORLDS) {
    const old = await run("old", OLD, world);
    console.log(`  old ${world}: ${old.steps.length} steps`);
    const fresh = await run("new", TWICE ? OLD : server.url, world);
    console.log(`  new ${world}: ${fresh.steps.length} steps`);
    let differ = 0;
    const parts = new Set();
    for (let i = 0; i < Math.max(old.steps.length, fresh.steps.length); i++) {
        const a = old.steps[i] || {}, c = fresh.steps[i] || {};
        for (const part of new Set([...Object.keys(a), ...Object.keys(c)])) {
            if (a[part] === c[part]) continue;
            differ++;
            if (parts.has(part)) continue;                    // the first time each part differs
            parts.add(part);
            const x = String(a[part]).split("\n"), y = String(c[part]).split("\n");
            let j = 0;
            while (j < x.length && x[j] === y[j]) j++;
            console.log(`DIFFERS ${world} step ${i + 1} "${a.label}" ${part}\n   old: ${(x[j] ?? "(end)").trim().slice(0, 200)}\n   new: ${(y[j] ?? "(end)").trim().slice(0, 200)}`);
            writeFileSync(join(out, `boss-${world}-${part}-old.txt`), String(a[part]));
            writeFileSync(join(out, `boss-${world}-${part}-new.txt`), String(c[part]));
        }
    }
    console.log(`${world}: ${old.steps.length} steps compared, ${differ} differences; last: ${old.steps.at(-1)?.label} / ${fresh.steps.at(-1)?.label}`);
    for (const [site, r] of [["old", old], ["new", fresh]]) {
        const real = r.problems.filter(p => !p.includes("status of 503"));
        console.log(`errors on the ${site} site (${world}): ${real.length}\n` + real.slice(0, 8).join("\n"));
    }
    if (differ || old.steps.length !== fresh.steps.length) failed++;
}
server.close();
if (missing.size) console.log("files the new build didn't have: " + [...missing].slice(0, 10).join(" "));
process.exit(failed ? 1 : 0);
