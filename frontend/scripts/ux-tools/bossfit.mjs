// usage: node bossfit.mjs <outDir> [world...]   boss fight at desktop sizes: does the page scroll, where do the bottoms land
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2], worlds = process.argv.length > 3 ? process.argv.slice(3) : ["paper", "garden", "ocean"];
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.player", JSON.stringify("boss-fit-player-0000000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 12, timeoutMs: 45000 });
const measure = `(() => { const de = document.documentElement; const bottoms = {}; for (const s of ["#puzzle", "#board", "#keyboard", ".race-bar", "#across-clues", "#down-clues", ".boss-panel", ".rift-watch"]) { const e = document.querySelector(s); if (e) { const r = e.getBoundingClientRect(); if (r.height) bottoms[s] = [Math.round(r.top), Math.round(r.bottom)]; } }
  const sc = {}; for (const s of ["#puzzle", ".boss-panel", ".clues"]) { const e = document.querySelector(s); if (e) sc[s] = [e.scrollHeight, e.clientHeight, getComputedStyle(e).overflowY]; }
  return JSON.stringify({ sc, inner: [innerWidth, innerHeight], scrollH: de.scrollHeight, bodyScrollH: document.body.scrollHeight, over: de.scrollHeight - innerHeight, bottoms, zoom: document.getElementById("app").style.zoom }); })()`;
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  for (const [w, h] of [[1366, 768], [1280, 720], [1920, 1080]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    for (const world of worlds) {
      await b.send("Page.navigate", { url: "about:blank" });
      await b.send("Page.navigate", { url: server.url + "/#home" });
      for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(300);
      await b.sleep(2000);
      await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 5); 1`);
      await b.sleep(7000);
      await b.shot(`boss-${world}-${w}`);
      console.log(w + "x" + h, world, await b.ev(measure));
    }
  }
  console.log(b.errors.slice(0, 3));
} finally { b.close(); server.close(); }
