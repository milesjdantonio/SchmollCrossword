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
const CSS = { now: "", worker: "", noworker: "", jrpause: ".jr *:not(.hop):not(.got){animation-play-state:paused!important}", jrwc: ".jr-boss,.jr-goal{will-change:transform}", jrprop: ".jr-prop{filter:none!important}", jrboss: ".jr-boss{filter:none!important}", jrfilter: ".jr-prop,.jr-boss,.jr-goal{filter:none!important}", jrcontain: ".jr-layer,.jr-band{contain:strict}", jrlayers: ".jr-layer.far,.jr-sky{display:none!important}", nogoal: ".jr-goal{display:none!important}", nosky: ".jr-sky,.jr-page,.jr-letter{display:none!important}", noshadow: ".jr-shadow{display:none!important}", jranim: ".jr *{animation:none!important;transition:none!important}", jrtrans: ".jr *{transition:none!important}", nojr: ".jr{display:none!important}", nobg: "#world-bg,#world-bg-w{display:none!important}", noanim: "*,*::before,*::after{animation:none!important;transition:none!important}", x_front: ".jr-front{display:none!important}", x_band: ".jr-band:not(.jr-front){display:none!important}", x_hero: ".jr-hero{display:none!important}", x_goal: ".jr-goal{display:none!important}", x_mid: ".jr-layer.mid,.jr-layer.near{display:none!important}", x_stars: ".jr-star{display:none!important}", x_still: ".jr-run{transform:none!important}", x_still2: ".jr-run{transform:none!important} .jr *{animation:none!important}", x_hills: ".jr-hills{display:none!important}", x_props: ".jr-prop{display:none!important}", x_cv: ".jr-run{content-visibility:auto}", x_bg: ".jr-band,.jr-sky{visibility:hidden}", x_nobd: "*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}", x_sky: ".jr-sky,.jr-shadow{display:none!important}", x_road: ".jr-layer.road{display:none!important}", noclues: ".clues,#clue-bar{display:none!important}", ripple3d: "@keyframes cell-ripple { 40% { translate: 0 -4px 20px; } }" };      // (worker / noworker: the scene worker on or off)
const PHONE = process.env.SIZE === "phone";
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const site = await serveNew();
const siteBefore = process.env.DIST_BEFORE ? await serveNew({ root: (await import("node:path")).resolve(process.env.DIST_BEFORE) }) : null;      // variant "before": that build, for an interleaved before/after
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
const res = {};
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", PHONE ? { width: 390, height: 667, deviceScaleFactor: 2, mobile: true } : { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });     // SLOW=4: a phone-ish CPU
    const until = async (test, tries = 100) => { for (let i = 0; i < tries; i++) { if (await b.ev(test)) return true; await b.sleep(250); } return false; };
    for (let run = 0; run < runs; run++) for (const [world, level] of levels) for (const v of variants) {
        await b.ev(`sessionStorage.removeItem("seeded")`).catch(() => {});      // a fresh save every run (a level half solved by the last run would end at once)
        await b.send("Page.navigate", { url: `${(v === "before" ? siteBefore : site).url}/?perf${v === "noworker" ? "&noworker" : ""}` });
        await until(`document.readyState==="complete" && typeof Perf!=="undefined" && typeof Campaign!=="undefined"`);
        await b.sleep(2500);
        if (CSS[v]) await b.ev(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(CSS[v])}; document.head.append(s); })()`);
        await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, ${level}))`);
        if (!await until(`Game.state.puzzle && Game.state.puzzle.mode === "campaign" && !!document.querySelector("#board .cell")`, 160)) { console.log("no level", world); continue; }
        await b.sleep(2000);
        await b.ev(`dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
        await b.sleep(2500);
        await b.ev(`window.__lat = []; Perf.reset()`);
        if (process.env.PROFILE) { await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 }); await b.send("Profiler.start"); }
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
        if (process.env.PROFILE) { const stopped = await b.send("Profiler.stop"); const profile = (stopped.result || stopped).profile || (console.log("stop gave", JSON.stringify(stopped).slice(0, 200)), { nodes: [], samples: [], timeDeltas: [] }); const self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n])); const dt = profile.timeDeltas; profile.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); }); { const par = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => par.set(c, n.id))); const hot = new Map(); profile.samples.forEach((id, i) => { const n = byId.get(id); if (!["getBoundingClientRect", "querySelectorAll", "(program)"].includes(n.callFrame.functionName)) return; let chain = [], p = par.get(id); for (let d = 0; p && d < 4; d++, p = par.get(p)) { const f = byId.get(p).callFrame; chain.push((f.functionName || "anon") + ":" + f.lineNumber + ":" + f.columnNumber); } const k = n.callFrame.functionName + " <- " + chain.join(" < "); hot.set(k, (hot.get(k) || 0) + (dt[i] || 0) / 1000); }); console.log("CHAINS" + String.fromCharCode(10) + [...hot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => v.toFixed(0).padStart(6) + "  " + k).join(String.fromCharCode(10))); }
        console.log("PROFILE self ms" + String.fromCharCode(10) + [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v.toFixed(0).padStart(6) + "  " + k).join(String.fromCharCode(10))); }
        const r = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
        r.lat = JSON.parse(await b.ev(`JSON.stringify(window.__lat)`));
        r.lat = r.lat || []; if (process.env.CALLERS && run === 0) console.log("callers", world, v, r.callers.slice(0, 14).map(c => `${c.who} ${c.msPerSec.toFixed(1)}ms/s ${c.perSec.toFixed(0)}/s avg${c.avg.toFixed(2)}`).join(" | ")); console.log("run", world, v, "frames", r.fps && r.fps.toFixed(0), "keys", r.lat.length); (res[`${world}:${level} ${v}`] ||= []).push(r);
    }
} finally { await b.close(); site.close(); if (siteBefore) siteBefore.close(); }
for (const [k, rs] of Object.entries(res)) console.log(k.padEnd(20), `runs ${rs.length}`, "fps", median(rs.map(r => r.fps)).toFixed(0), "p95", median(rs.map(r => r.p95)).toFixed(0), "p99", median(rs.map(r => r.p99)).toFixed(0), "long", median(rs.map(r => r.longTasks)), "| key-to-frame ms p50", median(rs.map(r => median(r.lat))).toFixed(0), "p95", median(rs.map(r => [...r.lat].sort((a, b) => a - b)[Math.floor(r.lat.length * 0.95)] || 0)).toFixed(0), "| fps by run", rs.map(r => r.fps.toFixed(0)).join("/"));
