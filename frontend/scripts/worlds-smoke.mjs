// Every world on the page in the test browser: the worker-drawn ones and the page-drawn ones, Lite/Still/Full, dark, resized.
// node scripts/worlds-smoke.mjs <folder for screenshots>  (CDP_MJS = the helper if tools/ is not in this checkout)
import { serveNew } from "./serve-dist.mjs";
const { launch } = await import("file:///" + process.env.CDP_MJS.replaceAll(" ", "%20"));
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); }`;
const site = await serveNew(); const b = await launch(process.argv[2], { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 600, deviceScaleFactor: 1, mobile: false });
  await b.send("Page.navigate", { url: `${site.url}/?perf` });
  for (let i = 0; i < 80; i++) { await b.sleep(250); if (await b.ev(`document.readyState==="complete" && typeof Worlds!=="undefined"`)) break; }
  await b.sleep(2500);
  const ids = await b.ev(`Worlds.list.map(w=>w.id)`);
  for (const id of ids) {
    await b.ev(`Worlds.use(${JSON.stringify(id)}, { force: true })`); await b.sleep(1300);
    const st = await b.ev(`JSON.stringify({w:document.getElementById("world-bg-w")?.style.display, m:document.getElementById("world-bg").style.display})`);
    console.log(id, st, "errors", b.errors.filter(e=>!/502|503/.test(e)).length);
    if (["snow","dunes","overdrive","candy"].includes(id)) await b.shot("w-" + id);
  }
  // theme switch, lite, still
  await b.ev(`Worlds.use("garden",{force:true})`); await b.sleep(800);
  for (const m of ["lite","still","full"]) { await b.ev(`Settings.set("effects", ${JSON.stringify(m)})`); await b.sleep(900); console.log("effects", m, await b.ev(`JSON.stringify({w:document.getElementById("world-bg-w")?.style.display, mo:U.motion()})`)); }
  await b.ev(`Settings.set("theme","dark")`); await b.sleep(1200); await b.shot("w-garden-dark"); await b.ev(`Settings.set("theme","light")`);
  await b.send("Emulation.setDeviceMetricsOverride", { width: 700, height: 900, deviceScaleFactor: 1, mobile: false }); await b.sleep(900); await b.shot("w-garden-resized");
  console.log("errors:", b.errors.filter(e=>!/502|503/.test(e)).slice(0,6));
} finally { await b.close(); site.close(); }
