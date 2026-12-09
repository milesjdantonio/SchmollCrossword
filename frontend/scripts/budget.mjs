// Frame budget check: serves the built dist (API from the game server on 8090) and measures frame time on the main
// screens while idle, while the mouse moves and while the map is panned, through the test browser.
//   node scripts/budget.mjs [out folder] [boss worlds...]   (with worlds: the boss fights of those worlds, arena and all)
import { serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");     // a worktree may not have tools/: set CDP_MJS to the main checkout's
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const bossWorlds = process.argv.slice(3);
const BUDGET = { p95: 20, p99: 33, longTasks: 0 };       // ms per frame at 60 fps (a 17 ms frame is on budget)

const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 const levels={}; for (let i=1;i<=5;i++) levels["paper-"+i]={stars:3,seconds:90};
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels, storySeen:true, arrived:1, coins:50, hero:{}, section:1, sel:1, heroAt:{si:1,level:1}})); }`;

const site = await serveNew();
const b = await launch(out, { maxMinutes: 8, url: "about:blank", timeoutMs: 30000 });
const rows = [];
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 2, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });     // SLOW=4: a phone-ish CPU
    const open = async hash => {
        await b.send("Page.navigate", { url: `${site.url}/?perf${process.env.BQ || ""}${hash}` });
        for (let i = 0; i < 80; i++) { await b.sleep(250); if (await b.ev(`document.readyState==="complete" && typeof Perf!=="undefined"`)) break; }
        await b.sleep(3500);
    };
    const measure = async (name, act) => {
        await b.ev(`Perf.reset()`);
        await act();
        const r = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
        const top = (r.callers || []).slice(0, 3).map(c => `${c.who} ${c.msPerSec.toFixed(0)}ms/s`).join(", ");
        const ok = r.p95 <= BUDGET.p95 && r.p99 <= BUDGET.p99 && r.longTasks <= BUDGET.longTasks;
        rows.push(`${ok ? "OK  " : "OVER"} ${name.padEnd(26)} fps ${r.fps.toFixed(0).padStart(3)}  p95 ${r.p95.toFixed(0).padStart(3)}  p99 ${r.p99.toFixed(0).padStart(3)}  worst ${r.worst.toFixed(0).padStart(3)}  long ${r.longTasks}  [${top}]`);
    };
    const idle = ms => () => b.sleep(ms);
    const wiggle = n => async () => { for (let k = 0; k < n; k++) { await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 300 + (k * 37) % 700, y: 200 + (k * 53) % 400 }); await b.sleep(16); } };
    const pan = n => async () => { for (let k = 0; k < n; k++) { await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 600 + (k % 2) * 200, y: 400, deltaX: (k % 2 ? -1 : 1) * 60, deltaY: k % 4 < 2 ? -60 : 60 }); await b.sleep(33); } };

    await open("#home");
    await measure("home idle", idle(4000));
    await measure("home mouse", wiggle(180));
    await open("#campaign");
    await measure("atlas idle", idle(4000));
    await measure("atlas mouse", wiggle(180));
    await measure("atlas pan", pan(90));
    await b.ev(`(() => { const go = [...document.querySelectorAll("button")].find(x => /Go to the Island/.test(x.textContent) && x.offsetParent); if (go) go.click(); })()`);
    await b.sleep(3500);
    await measure("island idle", idle(4000));
    await measure("island mouse", wiggle(180));
    // the screens around the game: the Everbook (open, then through its tabs), Collection and Stats
    await open("#campaign");
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!Campaign.openShop`)); i++) await b.sleep(250);
    const clickThrough = (scope, n) => async () => {
        for (let k = 0; k < n; k++) {
            await b.ev(`(() => { const tabs = [...document.querySelectorAll(${JSON.stringify(scope)})].filter(x => x.offsetParent); const t = tabs[${k} % Math.max(1, tabs.length)]; if (t) t.click(); })()`);
            await b.sleep(900);
        }
    };
    await measure("everbook open", async () => { await b.ev(`Campaign.openShop("items")`); await b.sleep(2500); });
    await measure("everbook tabs", clickThrough(".eb-tabs button", 8));
    await b.key("Escape"); await b.sleep(600);
    await open("#home");
    await measure("collection open", async () => { await b.ev(`Collection.open("colour")`); await b.sleep(2500); });
    await measure("collection tabs", clickThrough(".results nav button, .results [role=tab]", 6));
    await b.key("Escape"); await b.sleep(600);
    await open("#stats");
    await measure("stats idle", idle(3000));
    await measure("stats scroll", async () => { for (let k = 0; k < 40; k++) { await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 400, deltaX: 0, deltaY: k < 20 ? 120 : -120 }); await b.sleep(40); } });
    // typing: a campaign level, a key every ~60 ms, and how long each takes to reach a drawn frame
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
    await b.ev(`localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }))`);
    await open("#campaign");
    for (let i = 0; i < 60 && !(await b.ev(`!!window.__play`)); i++) await b.sleep(250);
    await b.ev(`Campaign.ready(); Campaign.play("paper", 1)`);
    for (let i = 0; i < 80 && !(await b.ev(`!!(Game.state && Game.state.puzzle)`)); i++) await b.sleep(500);
    await b.sleep(2500);
    await b.ev(`window.__lag = []; addEventListener("keydown", e => { const t = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lag.push(performance.now() - t), 0)); }, true); 1`);
    await measure("typing", async () => { for (let k = 0; k < 60; k++) { await b.key("ABCDEFGHIJKLMNOPQRSTUVWXYZ"[k % 26]); await b.sleep(50); } await b.sleep(400); });
    const lag = JSON.parse(await b.ev(`JSON.stringify(window.__lag.slice().sort((a, c) => a - c))`));
    const q = f => lag.length ? lag[Math.min(lag.length - 1, Math.floor(lag.length * f))] : NaN;
    rows[rows.length - 1] += `  key-to-frame p50 ${q(0.5).toFixed(0)} ms, p95 ${q(0.95).toFixed(0)} ms (${lag.length} keys)`;
    // a boss fight with its arena up and no boss move in flight (the game server's campaign puzzles are needed)
    if (bossWorlds.length) {
        await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
        for (const world of bossWorlds) {
            await b.ev(`localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }))`);
            await open("#campaign");
            for (let i = 0; i < 60 && !(await b.ev(`!!window.__play`)); i++) await b.sleep(250);
            await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 5)`);
            for (let i = 0; i < 160 && !(await b.ev(`!!(Campaign.fight && Game.state.puzzle && document.querySelector(".ba-fx"))`)); i++) await b.sleep(500);
            await b.sleep(9000);
            await b.ev(`(() => { const f = Campaign.fight; f.me = {}; f.pending = null; f.nextMove = 9999; })()`);
            await measure("boss " + world, idle(6000));
            rows[rows.length - 1] += `  canvases ${await b.ev(`document.querySelectorAll("canvas").length`)}`;
        }
    }
} finally { await b.close(); site.close(); }
console.log(rows.join("\n"));
