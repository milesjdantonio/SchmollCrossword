// Time to switch screens and worlds: from the hash change (or Campaign.play) to the next frame after the new screen is up, and the long tasks in between.
//   node scripts/switch.mjs [out folder] [rounds]       Needs `npm run build`. CDP_MJS as in typing.mjs. Env SLOW = CPU throttle, e.g. 4.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP, rounds = +(process.argv[3] || 4);
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }
 window.__loaf = []; window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__loaf.push({ d: Math.round(e.duration), start: Math.round(e.startTime), render: Math.round(e.renderStart - e.startTime), sl: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: e.scripts.map(x => x.invoker + "/" + (x.sourceFunctionName || "") + " " + Math.round(x.duration) + " forced" + Math.round(x.forcedStyleAndLayoutDuration)).slice(0, 6) }); }).observe({ type: "long-animation-frame", buffered: true }); } catch (e) {} try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: "longtask", buffered: true }); } catch (e) {}`;
const site = await serveNew();
let b; for (;;) { try { b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 }); break; } catch (e) { if (!/Another browser test/.test(String(e))) throw e; await new Promise(r => setTimeout(r, 1500)); } }
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
    await b.send("Page.navigate", { url: site.url + "/#home" });
    await b.sleep(4000);
    await b.ev(`Campaign.ready()`); await b.sleep(1500);
    // one step: run `go`, wait two frames and a task, report ms and the long tasks since
    const step = async (name, go) => {
        const r = await b.ev(`(async()=>{ window.__lt.length = 0; window.__loaf.length = 0; const t0 = performance.now(); ${go}; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const t1 = performance.now(); await new Promise(r => setTimeout(r, 900)); return JSON.stringify({ ms: Math.round(t1 - t0), lt: window.__lt.slice(), loaf: window.__loaf.slice() }); })()`);
        return JSON.parse(r);
    };
    const steps = [
        ["home>daily", `location.hash = "#daily"`], ["daily>stats", `location.hash = "#stats"`], ["stats>campaign", `location.hash = "#campaign"`],
        ["campaign>level garden", `Campaign.play("garden", 1)`], ["level>campaign", `location.hash = "#campaign"`], ["campaign>level snow", `Campaign.play("snow", 1)`],
        ["level snow>level space", `Campaign.play("space", 1)`], ["level space>level hollow", `Campaign.play("hollow", 1)`], ["level hollow>home", `location.hash = "#home"`],
    ];
    const res = {};
    if (process.env.PROFILE) { await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 }); await b.send("Profiler.start"); }
    for (let r = 0; r < rounds; r++) for (const [name, go] of steps) {
        const x = await step(name, go); (res[name] ||= []).push(x);
        await b.sleep(1200);
    }
    for (const [name] of steps) console.log(name.padEnd(26), "ms median", med(res[name].map(x => x.ms)), "max", Math.max(...res[name].map(x => x.ms)), "| longtasks per switch", med(res[name].map(x => x.lt.length)), "longest", Math.max(0, ...res[name].flatMap(x => x.lt)));
    if (process.env.LOAF) for (const [name] of steps) { const l = res[name][res[name].length - 1].loaf; console.log(name, JSON.stringify(l).slice(0, 900)); }
    if (process.env.PROFILE) { const st = await b.send("Profiler.stop"); const p = (st.result || st).profile; const byId = new Map(p.nodes.map(n => [n.id, n])), self = new Map(); p.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (p.timeDeltas[i] || 0) / 1000); }); console.log("SELF (ms, all rounds)"); for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log(String(Math.round(v)).padStart(6), k); }
    console.log("errors", JSON.stringify(b.errors.slice(0, 5)));
} finally { await b.close(); site.close(); }
