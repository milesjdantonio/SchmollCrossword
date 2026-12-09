// What each world's background costs the page's main thread (the "frame worlds" row of Perf), drawn on the page (?noworker)
// and in the worker, 3 s each on the Home screen. node scripts/worlds-cost.mjs <folder> [runs]   (SLOW=4 slows the CPU)
import { serveNew } from "./serve-dist.mjs";
const { launch } = await import("file:///" + process.env.CDP_MJS.replaceAll(" ", "%20"));
const runs = +(process.argv[3] || 3);
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); }`;
const median = xs => { const s = xs.filter(x => !isNaN(x)).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const site = await serveNew(); const b = await launch(process.argv[2], { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
const res = {};
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
  for (const mode of ["noworker", "worker"]) {
    await b.send("Page.navigate", { url: `${site.url}/?perf${mode === "noworker" ? "&noworker" : ""}#home` });
    for (let i = 0; i < 80; i++) { await b.sleep(250); if (await b.ev(`document.readyState==="complete" && typeof Worlds!=="undefined" && typeof Perf!=="undefined"`)) break; }
    await b.sleep(2500);
    const ids = process.env.WORLDS ? process.env.WORLDS.split(",") : await b.ev(`Worlds.list.map(w=>w.id)`);
    for (let r = 0; r < runs; r++) for (const id of ids) {
      await b.ev(`Worlds.use(${JSON.stringify(id)}, { force: true })`); await b.sleep(1500);
      await b.ev(`Perf.reset()`); await b.sleep(3000);
      const rep = JSON.parse(await b.ev(`JSON.stringify(Perf.report())`));
      const w = (rep.callers || []).find(c => c.who === "frame worlds");
      ((res[id] ||= {})[mode] ||= []).push({ ms: w ? w.msPerSec : 0, p95: rep.p95, fps: rep.fps });
    }
  }
} finally { await b.close(); site.close(); }
console.log("world".padEnd(10), "page: frame-worlds ms/s  p95 | worker: ms/s  p95");
for (const [id, m] of Object.entries(res)) console.log(id.padEnd(10), String(median(m.noworker.map(x => x.ms)).toFixed(0)).padStart(8), String(median(m.noworker.map(x => x.p95)).toFixed(0)).padStart(6), " |", String(median(m.worker.map(x => x.ms)).toFixed(0)).padStart(8), String(median(m.worker.map(x => x.p95)).toFixed(0)).padStart(6));
