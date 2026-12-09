// Typing on a campaign level, repeated, with medians: a word is solved every ~0.3 s up to 60% of the board (so the win
// celebration is not counted). Optionally compares two CSS variants by injecting one after the page loads.
//   node scripts/typing.mjs [out folder] [world:level,...] [runs] [variant,...]
// Variants: "now" (the build as it is) and "ripple3d" (the old 3D cell ripple put back). Needs `npm run build` and the game server on 8090.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
import { existsSync } from "node:fs";
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");     // a worktree may not have tools/: set CDP_MJS to the main checkout's
if (!existsSync(cdp)) throw new Error("tools/browser-test/cdp.mjs not found; set CDP_MJS");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const levels = (process.argv[3] || "garden:2,space:2").split(",").map(s => s.split(":"));
const runs = +(process.argv[4] || 5);
const variants = (process.argv[5] || "now").split(",");
const CSS = { now: "", worker: "", noworker: "", ripple3d: "@keyframes cell-ripple { 40% { translate: 0 -4px 20px; } }" };      // (worker / noworker: the scene worker on or off)
const PHONE = process.env.SIZE === "phone";
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const site = await serveNew();
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
const res = {};
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", PHONE ? { width: 390, height: 667, deviceScaleFactor: 2, mobile: true } : { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });     // SLOW=4: a phone-ish CPU
    const until = async (test, tries = 100) => { for (let i = 0; i < tries; i++) { if (await b.ev(test)) return true; await b.sleep(250); } return false; };
    for (let run = 0; run < runs; run++) for (const [world, level] of levels) for (const v of variants) {
        await b.ev(`sessionStorage.removeItem("seeded")`).catch(() => {});      // a fresh save every run (a level half solved by the last run would end at once)
        await b.send("Page.navigate", { url: `${site.url}/?perf${v === "noworker" ? "&noworker" : ""}` });
        await until(`document.readyState==="complete" && typeof Perf!=="undefined" && typeof Campaign!=="undefined"`);
        await b.sleep(2500);
        if (CSS[v]) await b.ev(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(CSS[v])}; document.head.append(s); })()`);
        await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, ${level}))`);
        if (!await until(`Game.state.puzzle && Game.state.puzzle.mode === "campaign" && !!document.querySelector("#board .cell")`, 160)) { console.log("no level", world); continue; }
        await b.sleep(2000);
        await b.ev(`dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
        await b.sleep(2500);
        await b.ev(`window.__lat = []; Perf.reset()`);
        for (let i = 0; i < 200; i++) {
            const done = await b.ev(`(() => { const g = Game.state; let total = 0, have = 0; for (let r = 0; r < g.puzzle.size; r++) for (let c = 0; c < g.puzzle.size; c++) { const want = g.puzzle.solution[r][c]; if (want === ".") continue; total++; if (g.letters[r][c] === want) have++; }
                if (have / total >= 0.6) return true;
                for (let r = 0; r < g.puzzle.size; r++) for (let c = 0; c < g.puzzle.size; c++) { const want = g.puzzle.solution[r][c];
                    if (want === "." || g.letters[r][c] === want || Game.isLocked(r, c)) continue;
                    if (g.row !== r || g.col !== c) Game.cellEl(r, c).click();
                    const t0 = performance.now(); document.body.dispatchEvent(new KeyboardEvent("keydown", { key: want.toLowerCase(), bubbles: true, cancelable: true }));
                    requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - t0), 0));      // key to the next frame, about
                    return false; } return true; })()`);
            if (done) break;
            await b.sleep(120);
        }
        const r = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
        r.lat = JSON.parse(await b.ev(`JSON.stringify(window.__lat)`));
        r.lat = r.lat || []; console.log("run", world, v, "frames", r.fps && r.fps.toFixed(0), "keys", r.lat.length); (res[`${world}:${level} ${v}`] ||= []).push(r);
    }
} finally { await b.close(); site.close(); }
for (const [k, rs] of Object.entries(res)) console.log(k.padEnd(20), `runs ${rs.length}`, "fps", median(rs.map(r => r.fps)).toFixed(0), "p95", median(rs.map(r => r.p95)).toFixed(0), "p99", median(rs.map(r => r.p99)).toFixed(0), "long", median(rs.map(r => r.longTasks)), "| key-to-frame ms p50", median(rs.map(r => median(r.lat))).toFixed(0), "p95", median(rs.map(r => [...r.lat].sort((a, b) => a - b)[Math.floor(r.lat.length * 0.95)] || 0)).toFixed(0), "| fps by run", rs.map(r => r.fps.toFixed(0)).join("/"));
