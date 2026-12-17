// Cost of choosing each world for the first time in Settings: ms to the next frame and long tasks.
//   node scripts/world-first.mjs <out folder>      Needs `npm run build`.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); }
 window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: "longtask", buffered: true }); } catch {}`;
const site = await serveNew();
const b = await launch(process.argv[2], { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/#settings" });
    await b.sleep(4000);
    const ids = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll("#world-cards .world-card")].map(c => c.dataset.wid))`));
    await b.sleep(+(process.env.WAIT || 0));
    const prof = process.env.PROFILE;
    if (prof) { await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 }); await b.send("Profiler.start"); }
    for (const id of ids.slice(0, prof ? 2 : 99)) {
        const r = await b.ev(`(async()=>{ window.__lt.length = 0; const c = document.querySelector('#world-cards .world-card[data-wid="${id}"]'); const t0 = performance.now(); c.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const ms = Math.round(performance.now() - t0); await new Promise(r => setTimeout(r, 1500)); return JSON.stringify({ ms, lt: window.__lt.slice() }); })()`);
        console.log(id.padEnd(12), r);
    }
    if (prof) { const st = await b.send("Profiler.stop"); const p = (st.result || st).profile; const byId = new Map(p.nodes.map(n => [n.id, n])), self = new Map();
        p.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = (f.functionName || "(anon)") + " " + f.url.replace(/^.*\//, "") + ":" + f.lineNumber; self.set(k, (self.get(k) || 0) + (p.timeDeltas[i] || 0) / 1000); });
        console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => Math.round(v) + "ms " + k).join("\n")); }
    console.log("errors", JSON.stringify(b.errors.slice(0, 3)));
} finally { await b.close(); site.close(); }
