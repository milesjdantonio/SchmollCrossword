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
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch (e) {}` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 2, mobile: false });
  if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
  await b.send("Page.navigate", { url: "about:blank" });
  await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 });
  await b.send("Profiler.start");
  await b.send("Page.navigate", { url: server.url + "/?perf#home" });
  await b.sleep(3500);
  const _r = await b.send("Profiler.stop"); const profile = _r.profile || _r.result.profile;
  const nodes = new Map(profile.nodes.map(n => [n.id, n])); const self = new Map();
  const dt = profile.timeDeltas; let t = 0; const byWin = {};
  profile.samples.forEach((id, i) => { t += dt[i] / 1000; const n = nodes.get(id), cf = n.callFrame; const key = (cf.functionName || "(anon)") + " " + cf.url.split("/").pop().slice(0, 24) + ":" + cf.lineNumber + ":" + cf.columnNumber; self.set(key, (self.get(key) || 0) + dt[i] / 1000); const w = Math.floor(t / 100); (byWin[w] ||= new Map()).set(key, ((byWin[w].get(key)) || 0) + dt[i] / 1000); });
  const parent = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  const chain = id => { const o = []; let x = id; for (let k = 0; k < 7 && x; k++) { const cf = nodes.get(x).callFrame; o.push((cf.functionName || "anon") + ":" + cf.url.split("/").pop().slice(0, 10) + ":" + cf.lineNumber + ":" + cf.columnNumber); x = parent.get(x); } return o.join(" < "); };
  const agg = new Map(); let tt2 = 0; profile.samples.forEach((id, i) => { tt2 += dt[i] / 1000; const n = nodes.get(id); if (tt2 > 600 && tt2 < 1500 && n.callFrame.functionName !== "" || (tt2 > 600 && tt2 < 1500 && n.callFrame.url)) { if (n.callFrame.functionName === "(idle)" ) return; const k = chain(id); agg.set(k, (agg.get(k) || 0) + dt[i] / 1000); } });
  console.log("CHAINS:"+"\n" + [...agg.entries()].sort((a, c) => c[1] - a[1]).slice(0, 8).map(([k, v]) => v.toFixed(0) + " " + k).join("\n"));
  console.log("TOP self ms:\n" + [...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 18).map(([k, v]) => v.toFixed(0) + " " + k).join("\n"));
  for (const w of Object.keys(byWin).slice(0, 20)) console.log("win " + w * 100 + "ms: " + [...byWin[w].entries()].sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k, v]) => v.toFixed(0) + " " + k).join(" | "));
} finally { b.close(); server.close(); }
