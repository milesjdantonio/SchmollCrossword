// The scene worker's edges, in the test browser (about 2 minutes): a worker that can't start, a worker that never draws
// (the page takes over after 3 s), and the Credits roll (it changes world every few seconds).
//   node scripts/worlds-edge.mjs <folder>   (CDP_MJS = the helper if tools/ is not in this checkout)
import { serveNew } from "./serve-dist.mjs";
const { launch } = await import("file:///" + process.env.CDP_MJS.replaceAll(" ", "%20"));
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); }
if (location.search.includes("fail=throw")) window.Worker = class { constructor() { throw new Error("no workers here"); } };
if (location.search.includes("fail=silent")) window.Worker = class { postMessage() {} terminate() {} };`;
const lit = `(() => { const c = document.getElementById("world-bg"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 997) if (d[i] > 0) n++; return n; })()`;
const site = await serveNew(); const b = await launch(process.argv[2], { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
const state = `JSON.stringify({ inWorker: Worlds.inWorker, w: !!document.getElementById("world-bg-w"), mainShown: document.getElementById("world-bg").style.display !== "none", lit: ${lit} })`;
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 650, deviceScaleFactor: 1, mobile: false });
  const open = async q => { await b.send("Page.navigate", { url: `${site.url}/?perf${q}#home` }); for (let i = 0; i < 80; i++) { await b.sleep(250); if (await b.ev(`document.readyState==="complete" && typeof Worlds!=="undefined" && typeof Perf!=="undefined"`)) break; } await b.sleep(2000); };
  for (const mode of process.env.QUICK ? ["&fail=silent"] : ["", "&fail=throw", "&fail=silent"]) {
    await open(mode);
    await b.ev(`Worlds.use("garden", { force: true })`);
    await b.sleep(mode === "&fail=silent" ? 4500 : 2000);
    console.log("garden", mode || "(normal)", await b.ev(state));
    await b.ev(`Worlds.use("snow", { force: true })`); await b.sleep(1500);
    console.log("snow  ", mode || "(normal)", await b.ev(state));
    await b.ev(`Worlds.use("squirrel", { force: true })`); await b.sleep(1500);
    console.log("squirrel", mode || "(normal)", await b.ev(state));
  }
  if (process.env.QUICK) { await b.close(); site.close(); process.exit(0); }
  // the volcano: the crater comes back from the worker, the eruption goes to it
  await open("");
  await b.ev(`Worlds.use("volcano", { force: true })`); await b.sleep(2500);
  await b.ev(`Worlds.toWorker({ type: "erupt", ago: 0 })`); await b.sleep(2500);
  await b.shot("volcano-erupt");
  console.log("volcano", await b.ev(state), "errors", b.errors.filter(e => !/502|503/.test(e)).length);
  // the credits roll
  await open("");
  await b.ev(`location.hash = "#settings"`); await b.sleep(1500);
  const heap0 = await b.ev(`performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0`);
  await b.ev(`(() => { const e = document.querySelector('[data-open="credits"]'); if (e) e.click(); return !!e; })()`);
  await b.sleep(2500);
  console.log("credits open:", await b.ev(`document.documentElement.classList.contains("credits-on")`));
  await b.ev(`window.__uses = []; const u = Worlds.use; Worlds.use = function (id, o) { window.__uses.push(id); return u.call(this, id, o); }; Perf.reset()`);
  await b.sleep(35000);
  const rep = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
  console.log("credits 35 s: fps", rep.fps.toFixed(0), "p95", rep.p95.toFixed(0), "p99", rep.p99.toFixed(0), "worst", rep.worst.toFixed(0), "long", rep.longTasks, "worlds shown", await b.ev(`JSON.stringify(window.__uses)`));
  console.log("workers/canvases:", await b.ev(`document.querySelectorAll("#world-bg-w").length`), "heap MB", heap0.toFixed ? heap0.toFixed(0) : heap0, "->", (await b.ev(`performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0`)).toFixed(0), "errors", b.errors.filter(e => !/502|503/.test(e)).slice(0, 4));
  await b.shot("credits");
} finally { await b.close(); site.close(); }
