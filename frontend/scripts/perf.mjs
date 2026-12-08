// Performance of the old site and the new build, measured in the hidden test browser (the plan is PERF_PLAN.md).
// Needs the game server on localhost:8090, `npm run build`, the old site built with web-build/build.mjs, and the local
// test-browser helper. Run it with nothing else busy on the computer.
//     node scripts/perf.mjs run <folder> <old|old2|new|pixi> <wide|phone> <old site's folder>
//     node scripts/perf.mjs report <folder>
import { appendFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { serveNew } from "./serve-dist.mjs";

const SIZES = { wide: [1366, 860, false, 1], phone: [390, 667, true, 4] };          // width, height, touch, CPU slowed
const WIN_WORLDS = ["garden", "volcano", "space", "sky", "carnival", "rift"];
const [mode, out, variant, size, oldSite] = process.argv.slice(2);

const seed = () => {
    if (location.protocol === "about:") return;
    let n = 12345;
    Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    const set = (k, v) => localStorage.setItem("schmoll." + k, v);
    set("fresh", "1");
    set("introSeen", "1");
    set("player", JSON.stringify("parity-test-player-0000000000"));
    set("settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
    set("campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }));
};

async function run() {
    const { launch } = await import(new URL("../../tools/browser-test/cdp.mjs", import.meta.url).href);
    const [width, height, mobile, slow] = SIZES[size];
    const server = await serveNew({ deployed: true, ...(variant.startsWith("old") ? { root: resolve(oldSite) } : {}) });
    const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 90000 });
    const result = { variant, size, scenes: {}, load: {}, errors: [] };
    const metrics = async () => Object.fromEntries((await b.send("Performance.getMetrics")).result.metrics.map(m => [m.name, m.value]));
    const until = async (test, tries = 80) => { for (let i = 0; i < tries; i++) { if (await b.ev(test)) return true; await b.sleep(250); } return false; };
    const note = label => { for (const e of b.errors.splice(0)) if (!/status of (400|503)/.test(e)) result.errors.push(`${label}: ${e.slice(0, 200)}`); };
    /** What the browser and the game's own overlay say about the time `during` takes. */
    const measure = async (name, during) => {
        await b.ev(`Perf.reset()`);
        const a = await metrics();
        await during();
        const c = await metrics(), r = await b.ev(`(({ p95, p99, worst, longTasks, longTaskMs, nodes, heapMB, frameMs }) => ({ p95, p99, worst, longTasks, longTaskMs, nodes, heapMB, frameMs }))(Perf.report())`);
        const secs = c.Timestamp - a.Timestamp, per = k => (c[k] - a[k]) * 1000 / secs;
        result.scenes[name] = { ...r, busy: per("TaskDuration"), script: per("ScriptDuration"), style: per("RecalcStyleDuration") + per("LayoutDuration") };
        note(name);
    };
    const press = () => b.ev(`dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
    const query = variant === "pixi" ? "?perf&pixi" : "?perf";

    // what the network sent, by kind
    const types = new Map(), sent = [];
    b.on("Network.responseReceived", p => types.set(p.requestId, p.type));
    b.on("Network.loadingFinished", p => sent.push([types.get(p.requestId) || "Other", p.encodedDataLength]));
    try {
        await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})()` });
        await b.send("Performance.enable");
        await b.send("Network.enable");
        await b.send("Network.setBypassServiceWorker", { bypass: true });
        await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile });
        await b.send("Emulation.setCPUThrottlingRate", { rate: slow });

        // loading: a first visit with an empty cache, then the same page again
        await b.send("Network.clearBrowserCache");
        for (const visit of ["first", "second"]) {
            await b.send("Page.navigate", { url: "about:blank" });
            sent.length = 0;
            const start = Date.now();
            await b.send("Page.navigate", { url: `${server.url}/${query}` });
            if (!await until(`document.readyState === "complete" && typeof Game !== "undefined" && !!document.querySelector("#home-view")?.firstElementChild`)) throw new Error("home didn't open");
            const ready = Date.now() - start;
            await b.sleep(4000);
            const m = await metrics(), bytes = {};
            for (const [type, n] of sent) { const k = ["Script", "Stylesheet", "Font"].includes(type) ? type : "Other"; bytes[k] = (bytes[k] || 0) + n; }
            result.load[visit] = { ready, requests: sent.length, ...bytes, total: sent.reduce((t, [, n]) => t + n, 0), script: m.ScriptDuration * 1000, heapMB: m.JSHeapUsedSize / 1048576 };
        }
        note("load");

        // a daily's world, left alone, in every world
        await b.ev(`Game.playPast("2026-11-29", "easy")`);
        if (!await until(`!!Game.state.puzzle && !!document.querySelector("#board .cell")`)) throw new Error("no puzzle");
        await b.sleep(2000);
        for (const world of await b.ev(`Worlds.list.map(w => w.id)`)) {
            await b.ev(`Worlds.use(${JSON.stringify(world)}, { force: true })`);
            await b.sleep(1500);
            await measure("idle " + world, () => b.sleep(3000));
        }

        // win scenes, each in its world
        for (const world of WIN_WORLDS) {
            await b.ev(`Worlds.use(${JSON.stringify(world)}, { force: true })`);
            await b.sleep(1500);
            await measure("win " + world, async () => {
                await b.ev(`void FX.cinematic(c => Worlds.byId[${JSON.stringify(world)}].celebrate(c, { boardEl: document.querySelector("#board"), game: Game.state, info: {} }))`);
                await b.sleep(6000);
            });
            await press();
            await b.sleep(1500);
        }

        // the Atlas, zoomed and dragged
        await b.ev(`location.hash = "#campaign"`);
        await b.sleep(6000);
        const mouse = (type, x, y, more) => b.send("Input.dispatchMouseEvent", { type, x, y, ...more });
        const mx = Math.round(width * 0.35), my = Math.round(height * (mobile ? 0.3 : 0.5));
        await measure("atlas", async () => {
            for (let i = 0; i < 6; i++) {
                for (let j = 0; j < 4; j++) { await mouse("mouseWheel", mx, my, { deltaX: 0, deltaY: i % 2 ? 120 : -120 }); await b.sleep(150); }
                await mouse("mousePressed", mx, my, { button: "left", clickCount: 1 });
                for (let j = 1; j <= 12; j++) { await mouse("mouseMoved", mx + (i % 2 ? -8 : 8) * j, my + 4 * j, { button: "left", buttons: 1 }); await b.sleep(50); }
                await mouse("mouseReleased", mx, my, { button: "left", clickCount: 1 });
                await b.sleep(600);
            }
        });

        // typing a big board, about six letters a second
        await b.ev(`Campaign.ready().then(() => Campaign.next({ world: "space", level: 2 }))`);
        if (!await until(`Game.state.puzzle && Game.state.puzzle.mode === "campaign" && !!document.querySelector("#board .cell")`, 160)) throw new Error("no campaign level");
        await b.sleep(2000);
        await press();
        await b.sleep(3000);
        result.board = await b.ev(`Game.state.puzzle.size`);
        await measure("typing", async () => {
            for (let i = 0; i < 40; i++) {
                await b.ev(`(() => { const g = Game.state; for (let r = 0; r < g.puzzle.size; r++) for (let c = 0; c < g.puzzle.size; c++) {
                    const want = g.puzzle.solution[r][c];
                    if (want === "." || g.letters[r][c] === want || Game.isLocked(r, c)) continue;
                    if (g.row !== r || g.col !== c) Game.cellEl(r, c).click();
                    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: want.toLowerCase(), bubbles: true, cancelable: true }));
                    return; } })()`);
                await b.sleep(165);
            }
        });

        // two boss fights, their opening half minute
        for (const world of ["space", "rift"]) {
            await b.ev(`location.hash = "#"`);
            await b.sleep(1500);
            await b.ev(`void Campaign.play(${JSON.stringify(world)}, 5)`);
            await b.sleep(5000);
            await press();
            if (!await until(`!!Campaign.fight && !document.documentElement.classList.contains("cinematic")`, 120)) { result.errors.push(`boss ${world}: no fight`); continue; }
            await b.sleep(1000);
            await measure("boss " + world, () => b.sleep(25000));
        }
    } catch (err) {
        result.errors.push("STOPPED: " + err.message);
    } finally {
        note("end");
        b.close();
        server.close();
    }
    appendFileSync(join(out, "results.jsonl"), JSON.stringify(result) + "\n");
    console.log(`${variant} ${size}: ${Object.keys(result.scenes).length} scenes, board ${result.board}, ${result.errors.length} errors`);
    for (const e of result.errors.slice(0, 8)) console.log("  " + e);
}

function report() {
    const runs = readFileSync(join(out, "results.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
    const median = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
    for (const size of Object.keys(SIZES)) {
        const of = v => runs.filter(r => r.size === size && r.variant === v && !r.errors.some(e => e.startsWith("STOPPED")));
        const variants = ["old", "old2", "new", "pixi"].filter(v => of(v).length);
        if (!variants.length) continue;
        console.log(`\n=== ${size} (runs: ${variants.map(v => v + " " + of(v).length).join(", ")})`);
        const row = (label, pick) => console.log(label.padEnd(28) + variants.map(v => median(of(v).map(pick)).toFixed(1).padStart(10)).join(""));
        console.log("".padEnd(28) + variants.map(v => v.padStart(10)).join(""));
        for (const visit of ["first", "second"]) {
            row(`${visit} visit ready ms`, r => r.load[visit]?.ready);
            row(`${visit} visit KB`, r => r.load[visit]?.total / 1024);
            row(`${visit} visit script KB`, r => (r.load[visit]?.Script || 0) / 1024);
            row(`${visit} visit script ms`, r => r.load[visit]?.script);
            row(`${visit} visit memory MB`, r => r.load[visit]?.heapMB);
        }
        // scenes in groups: the idle worlds and the wins are summarised, then the slowest listed
        const names = [...new Set(runs.filter(r => r.size === size).flatMap(r => Object.keys(r.scenes)))];
        const groups = { "idle (all worlds)": n => n.startsWith("idle "), "wins": n => n.startsWith("win "), "atlas": n => n === "atlas", "typing": n => n === "typing", "boss space": n => n === "boss space", "boss rift": n => n === "boss rift" };
        for (const [label, is] of Object.entries(groups)) {
            const mine = names.filter(is);
            if (!mine.length) continue;
            const mean = key => r => { const v = mine.map(n => r.scenes[n]?.[key]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
            console.log("-- " + label);
            for (const [name, key] of [["frame 95th ms", "p95"], ["frame 99th ms", "p99"], ["main thread ms/s", "busy"], ["script ms/s", "script"], ["style+layout ms/s", "style"], ["long tasks", "longTasks"], ["memory MB", "heapMB"]]) row("  " + name, mean(key));
        }
        const idle = names.filter(n => n.startsWith("idle ")).map(n => [n, median(of("new").map(r => r.scenes[n]?.busy))]).sort((a, b) => b[1] - a[1]).slice(0, 5);
        console.log("-- busiest idle worlds (main thread ms/s)");
        for (const [n] of idle) row("  " + n, r => r.scenes[n]?.busy);
        console.log("-- each win (main thread ms/s)");
        for (const n of names.filter(n => n.startsWith("win "))) row("  " + n, r => r.scenes[n]?.busy);
    }
}

if (mode === "run") await run();
else if (mode === "report") report();
else console.log("say run or report");
