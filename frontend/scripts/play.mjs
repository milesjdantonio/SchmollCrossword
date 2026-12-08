// Plays the same puzzles on the old site and the new build in a hidden test browser: the same keys and clicks, and
// after every step the same game state and screen. Needs the game server on localhost:8090, `npm run build`, and the
// local test-browser helper (tools/browser-test, not in git).     node scripts/play.mjs <folder for pictures>
// It never opens today's daily (that could ask the server to make one): an archive daily and campaign levels only.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { OLD, missing, serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";

const out = process.argv[2];
if (!out) throw new Error("say where the pictures go: node scripts/play.mjs <folder>");
const { launch } = await import(new URL("../../tools/browser-test/cdp.mjs", import.meta.url).href);
const server = await serveNew();

// the same saved data and the same "random" numbers on both sites, before any script runs
const seed = () => {
    if (location.protocol === "about:") return;
    let n = 12345;
    window.__reseed = () => { n = 12345; };      // before anything that picks at random
    Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    localStorage.setItem("schmoll.fresh", "1");
    localStorage.setItem("schmoll.introSeen", "1");
    localStorage.setItem("schmoll.player", JSON.stringify("parity-test-player-0000000000"));
};

const P = "__play.";
const key = (k, more) => `${P}key(${JSON.stringify(k)}${more ? ", " + JSON.stringify(more) : ""})`;
const click = s => `${P}click(${JSON.stringify(s)})`;
const TYPING = [
    ["type a wrong letter", key("q")], ["type another", key("z")], ["backspace", key("Backspace")], ["backspace again", key("Backspace")],
    ["right", key("ArrowRight")], ["down", key("ArrowDown")], ["down again", key("ArrowDown")], ["left", key("ArrowLeft")], ["up", key("ArrowUp")],
    ["switch", key(" ")], ["next word", key("Enter")], ["previous word", key(",")], ["tab", key("Tab")], ["shift tab", key("Tab", { shiftKey: true })],
    ["pencil on", key(".")], ["pencilled letter", key("e")], ["pencil off", key(".")], ["shift letter", key("A", { shiftKey: true })],
    ["click a square", `${P}cell(2, 2)`], ["click it again", `${P}cell(2, 2)`], ["click a down clue", click("#down-clues li:nth-child(2)")],
    ["click the clue bar", click("#clue-bar")], ["next clue arrow", click('.clue-step[data-step="1"]')],
    ["screen keyboard", click('#keyboard .key[data-key="R"]')], ["screen backspace", click('#keyboard .key[data-key="⌫"]')],
];
const HELP = [
    ["check square", click('#helpers [data-action="check"][data-scope="square"]')],
    ["check word", click('#helpers [data-action="check"][data-scope="word"]')],
    ["reveal square", click('#helpers [data-action="reveal"][data-scope="square"]')],
    ["check puzzle", click('#helpers [data-action="check"][data-scope="puzzle"]')],
    ["open report", click("#report-btn")], ["close report", `dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`],
];

async function until(b, test, tries = 60) {
    for (let i = 0; i < tries; i++) {
        if (await b.ev(test)) return true;
        await b.sleep(250);
    }
    return false;
}

async function run(site, base, size, width, height, mobile) {
    const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 45000 });
    const steps = [], problems = [];
    const record = async (label, extra) => {
        await b.sleep(120);
        steps.push({ label, ...(await b.ev(`${P}screen()`)), ...extra });
        for (const e of b.errors.splice(0)) problems.push(`${label}: ${e.slice(0, 300)}`);
    };
    const act = async ([label, code]) => {
        // Report fades in a frame after it opens: closed before that, it still counts as open while it fades out
        if (label === "close report") await until(b, `!!document.querySelector("#overlay .ask-modal.in")`);
        await b.ev(code);
        await record(label);
    };
    try {
        await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
        await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
        await b.viewport(width, height, mobile);
        await b.send("Page.navigate", { url: `${base}/` });
        if (!await until(b, `document.readyState === "complete" && typeof Game !== "undefined" && !!window.__play`)) throw new Error("the page didn't start");

        // an archive daily, typed through to the results
        await b.ev(`Game.playPast("2026-11-29", "easy")`);
        if (!await until(b, `!!Game.state.puzzle && !!document.querySelector("#board .cell")`)) throw new Error("no puzzle");
        await b.sleep(1500);
        await record("opened", { surface: await b.ev(`${P}surface()`) });
        for (const step of [...TYPING, ...HELP]) await act(step);
        await until(b, `!document.querySelector(".report-card")`);
        // a letter now and then doesn't register (seen on the old site too): say what was up, and type it again
        const filled = `Game.state.letters.flat().join(",")`;
        for (let i = 0, lost = 0; i < 40; ) {
            const before = await b.ev(filled);
            if (!await b.ev(`${P}solveOne()`)) break;
            if (await b.ev(filled) === before && lost++ < 5) {
                const up = await b.ev(`JSON.stringify({ overlay: [...document.querySelectorAll("#overlay > *, .ask-modal, .results")].map(e => e.className), focus: document.activeElement?.tagName + "#" + document.activeElement?.id, row: Game.state.row, col: Game.state.col, solved: Game.state.solved })`);
                console.log(`  a letter didn't register (${site} ${size}, letter ${i + 1}): ${up}`);
                await b.sleep(500);
                continue;
            }
            await record("solve letter " + (++i));
        }
        await until(b, `!!document.querySelector("#overlay .results.in")`);
        await b.sleep(3500);
        await record("results", { results: await b.ev(`${P}outline("#overlay .results")`), saved: await b.ev(`${P}saved()`) });
        await b.shot(`play-results-${size}-${site}`);
        await b.ev(`[...document.querySelectorAll("#overlay .res-actions button")].find(x => x.textContent === "Share")?.click()`);
        await b.sleep(1200);
        await record("share sheet", { results: await b.ev(`${P}outline(".share-modal")`) });
        await b.ev(`document.querySelectorAll("#overlay .results").forEach(m => m.remove())`);

        // a reload brings the finished game back
        await b.sleep(800);
        await b.send("Page.navigate", { url: "about:blank" });
        await b.send("Page.navigate", { url: `${base}/` });
        await until(b, `document.readyState === "complete" && typeof Game !== "undefined" && !!window.__play`);
        await b.ev(`Game.playPast("2026-11-29", "easy")`);
        await until(b, `!!Game.state.puzzle && !!document.querySelector("#board .cell")`);
        await b.sleep(1200);
        await record("after reload");
        await b.shot(`play-reload-${size}-${site}`);

        // another difficulty: half typed, then given up
        await b.ev(`Game.playPast("2026-11-29", "medium")`);
        await until(b, `Game.state.puzzle && Game.state.puzzle.difficulty === "medium"`);
        await b.sleep(1200);
        for (let i = 0; i < 8; i++) await b.ev(`${P}solveOne()`);
        await record("medium half typed");
        await b.ev(click('#helpers [data-action="reveal"][data-scope="word"]'));
        await record("reveal word");
        await b.ev(click('#helpers [data-action="reveal"][data-scope="puzzle"]'));
        await b.sleep(900);
        await b.ev(`[...document.querySelectorAll(".ask-modal button")].find(x => x.textContent === "Reveal it")?.click()`);
        await b.sleep(900);
        await record("gave up", { saved: await b.ev(`${P}saved()`) });

        // a campaign level (its puzzles are shipped files: nothing is made)
        await b.ev(`location.hash = "#campaign"`);
        await b.sleep(2500);
        await b.ev(`Campaign.ready().then(() => (__reseed(), Campaign.next({ world: "paper", level: 2 })))`);
        if (!await until(b, `Game.state.puzzle && Game.state.puzzle.mode === "campaign" && !!document.querySelector("#board .cell")`)) throw new Error("no campaign level");
        await b.sleep(2500);
        await record("campaign level opened");
        for (let i = 0; i < 6; i++) { await b.ev(`${P}solveOne()`); await record("campaign letter " + (i + 1)); }
        await b.shot(`play-campaign-${size}-${site}`);
        for (let i = 0; i < 40 && await b.ev(`${P}solveOne()`); i++);
        await until(b, `!!document.querySelector("#overlay .results.in")`, 120);
        await b.sleep(3500);
        await record("campaign results", { results: await b.ev(`${P}outline("#overlay .results")`) });
        await b.shot(`play-campaign-results-${size}-${site}`);
    } catch (err) {
        problems.push("STOPPED: " + err.message);
    } finally {
        for (const e of b.errors.splice(0)) problems.push(`end: ${e.slice(0, 300)}`);
        b.close();
    }
    return { steps, problems };
}

let failed = 0;
for (const [size, width, height, mobile] of [["wide", 1366, 860, false], ["phone", 390, 667, true]]) {
    const old = await run("old", OLD, size, width, height, mobile);
    console.log(`  old ${size}: ${old.steps.length} steps`);
    const fresh = await run("new", server.url, size, width, height, mobile);
    console.log(`  new ${size}: ${fresh.steps.length} steps`);
    let differ = 0;
    for (let i = 0; i < Math.max(old.steps.length, fresh.steps.length); i++) {
        const a = old.steps[i] || {}, b = fresh.steps[i] || {};
        for (const part of new Set([...Object.keys(a), ...Object.keys(b)])) {
            if (a[part] === b[part]) continue;
            differ++;
            if (differ > 12) continue;
            const x = String(a[part]).split("\n"), y = String(b[part]).split("\n");
            let j = 0;
            while (j < x.length && x[j] === y[j]) j++;
            let k = 0;
            while (k < (x[j] || "").length && (x[j] || "")[k] === (y[j] || "")[k]) k++;
            console.log(`DIFFERS ${size} step ${i + 1} "${a.label}" ${part}\n   old: ${(x[j] ?? "(end)").slice(Math.max(0, k - 80), k + 120)}\n   new: ${(y[j] ?? "(end)").slice(Math.max(0, k - 80), k + 120)}`);
            writeFileSync(join(out, `play-${size}-${i + 1}-${part}-old.txt`), String(a[part]));
            writeFileSync(join(out, `play-${size}-${i + 1}-${part}-new.txt`), String(b[part]));
        }
    }
    console.log(`${size}: ${old.steps.length} steps compared, ${differ} differences`);
    console.log(`last step: ${old.steps.at(-1)?.label} / ${fresh.steps.at(-1)?.label}`);
    for (const [site, r] of [["old", old], ["new", fresh]]) {
        const real = r.problems.filter(p => !p.includes("status of 503"));
        console.log(`errors on the ${site} site (${size}): ${real.length}\n` + real.slice(0, 12).join("\n"));
    }
    if (differ || old.steps.length !== fresh.steps.length) failed++;
}
server.close();
if (missing.size) console.log("files the new build didn't have: " + [...missing].slice(0, 10).join(" "));
process.exit(failed ? 1 : 0);
