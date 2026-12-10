// Looks at boss ultimates in the test browser: node look.mjs <folder> <wide|phone|zoom|still> world ...
// Real time, no fake clock; needs the game server on 8091 (OLD_SITE) and frontend/dist built.
import { helpers } from "file:///<REPO>/frontend/scripts/in-page.mjs";
const REPO = "file:///<REPO>";
const { serveNew } = await import(REPO + "/frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "/tools/browser-test/cdp.mjs");
const [out, mode, ...worlds] = process.argv.slice(2);
const server = await serveNew();
const seed = () => {
  if (location.protocol === "about:") return;
  sessionStorage.setItem("schmoll.noticeSeen", "1");
  localStorage.clear();
  localStorage.setItem("schmoll.fresh", "1");
  localStorage.setItem("schmoll.introSeen", "1");
  localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
  localStorage.setItem("schmoll.player", JSON.stringify("look-test-player-0000000000"));
  localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }));
};
for (let i = 0; i < 60; i++) { try { if ((await fetch("http://localhost:8091/")).ok) break; } catch {} await new Promise(r => setTimeout(r, 2000)); }
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 45000 });
const report = [];
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
  if (mode === "still") await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (mode === "phone") { await b.viewport(390, 667, true); await b.send("Emulation.setTouchEmulationEnabled", { enabled: true }); }
  else if (mode === "zoom") await b.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
  else await b.viewport(1366, 860, false);
  const BUDGET = { p95: 20, p99: 33, longTasks: 0 };
for (const world of worlds) {
    try {
    await b.send("Page.navigate", { url: server.url + "/?perf" });
    await b.sleep(2500);
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play && typeof Perf !== "undefined"`)); i++) await b.sleep(250);
    await b.ev(`Campaign.ready()`);
    await b.ev(`Campaign.play(${JSON.stringify(world)}, 5)`);
    for (let i = 0; i < 160 && !(await b.ev(`!!(Campaign.fight && Game.state.puzzle)`)); i++) await b.sleep(500);
    await b.sleep(9000);
    await b.ev(`(() => { const f = Campaign.fight; f.me = {}; f.pending = null; f.nextMove = 9999; Perf.reset(); })()`);
    if (process.env.HIDE) await b.ev(`document.head.insertAdjacentHTML("beforeend","<style>${process.env.HIDE}{display:none!important}</style>"); 1`);
    await b.ev(`window.__lt=[]; window.__t0=performance.now(); window.__sl=[];(()=>{let p=performance.now();const f=t=>{if(t-p>60)window.__sl.push([Math.round(t-window.__t0),Math.round(t-p)]);p=t;requestAnimationFrame(f)};requestAnimationFrame(f)})();new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime-window.__t0),Math.round(e.duration)])}).observe({entryTypes:["longtask"]}); 1`);
    await b.sleep(12000);
    console.log(world, "LONG", await b.ev(`JSON.stringify([window.__lt,window.__sl,performance.getEntriesByType("resource").filter(e=>e.startTime>window.__t0-3000).map(e=>[Math.round(e.startTime-window.__t0),Math.round(e.duration),e.name.slice(-40)])])`));
    const r = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
    const canv = await b.ev(`document.querySelectorAll("canvas").length + " inboss=" + document.documentElement.classList.contains("in-boss") + " lair=" + !!document.querySelector(".ba-lair") + " hash=" + location.hash + " fight=" + !!Campaign.fight + " phase=" + (Campaign.fight && Campaign.fight.phase)`);
    const top = (r.callers || []).slice(0, 3).map(c => `${c.who} ${c.msPerSec.toFixed(0)}ms/s`).join(", ");
    const ok = r.p95 <= BUDGET.p95 && r.p99 <= BUDGET.p99 && r.longTasks <= BUDGET.longTasks;
    console.log(`${ok ? "OK  " : "OVER"} ${world.padEnd(10)} fps ${r.fps.toFixed(0).padStart(3)} p95 ${r.p95.toFixed(0).padStart(3)} p99 ${r.p99.toFixed(0).padStart(3)} worst ${r.worst.toFixed(0).padStart(3)} long ${r.longTasks} canvases ${canv} [${top}]`);
    } catch (e) { console.log(world + " ERROR " + e.message); }
  }
} catch (err) { report.push('STOPPED: ' + err.message); }
finally { b.close(); server.close(); }
console.log(report.join(" | "));
