// Plays the world arrivals, heist reveals and boss KO flourishes in the new build and screenshots them over time.
// usage: node cutscenes.mjs <outDir> <kind: arrive|heist|ko> [worlds...]
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2], kind = process.argv[3] || "arrive", only = process.argv.slice(4);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, storySeen:true, arrived:0, coins:50, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}})); }`;
async function launchRetry(...a) { for (let i = 0; i < 80; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 6, timeoutMs: 30000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__wm = []; const W0 = window.Worker; window.Worker = function (u, o) { const w = new W0(u, o); const t0 = Math.round(performance.now()); w.addEventListener("message", e => { const d = e.data; window.__wm.push([String(u).split("/").pop(), t0, Math.round(performance.now()), d && d.constructor ? d.constructor.name : typeof d, d && d.width ? d.width + "x" + d.height : ""]); }); return w; }; window.Worker.prototype = W0.prototype; window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch (e) {}` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 2, mobile: false });
  if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
  await b.send("Page.navigate", { url: "about:blank" });
  await b.send("Page.navigate", { url: server.url + "/?perf#home" });
  await b.sleep(9000);
  console.log(await b.ev(`JSON.stringify({ workers: window.__wm, longtasks: window.__lt, nav: (() => { const n = performance.getEntriesByType("navigation")[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; })(), report: (() => { const r = Perf.report(); return { worst: r.worst, p99: r.p99, fps: r.fps, long: r.longTasks, callers: r.callers.slice(0, 8).map(c => c.who + " avg " + c.avg.toFixed(1) + " max " + c.max.toFixed(0) + " n " + Math.round(c.perSec)) }; })(), scripts: performance.getEntriesByType("resource").filter(e => /\.js/.test(e.name)).map(e => e.name.split("/").pop().slice(0, 30) + " " + Math.round(e.startTime) + "+" + Math.round(e.duration)).slice(0, 25) })`));
} finally { b.close(); server.close(); }
