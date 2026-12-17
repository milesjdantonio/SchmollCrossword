// usage: node zoomcheck.mjs <outDir> [dsf] [w] [h]   Atlas at app zoom 60/80/100: rects of the app, the atlas and its canvases
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2], dsf = +(process.argv[3] || 1), W = +(process.argv[4] || 1366), H = +(process.argv[5] || 768);
const seed = z => `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2,zoom:${z}}));
 localStorage.setItem("schmoll.player", JSON.stringify("zoom-check-player-0000000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 8, timeoutMs: 45000 });
const rects = `(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const cvs = [...document.querySelectorAll(".at canvas")].map(c => { const b = c.getBoundingClientRect(); return [c.className, Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), c.width + "x" + c.height]; });
  return JSON.stringify({ win: [innerWidth, innerHeight, devicePixelRatio], app: r("#app"), view: r("#campaign-view"), at: r(".at"), card: r(".at-card"), scene: r(".at-scene"), base: r(".at-base"), cvs, zoom: document.getElementById("app").style.zoom, appStyle: getComputedStyle(document.getElementById("app")).zoom }); })()`;
try {
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: dsf, mobile: false });
  for (const z of [1, 0.8, 0.6]) {
    if (z === 1) { await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed(1) }); await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` }); }
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!document.querySelector(".at canvas")`)); i++) await b.sleep(300);
    await b.ev(`(() => { const e = document.querySelector("#cm-atlas"); if (e) e.click(); return 1 })()`); await b.sleep(2500);
    await b.ev(`Settings.set("zoom", ${z}); 1`);
    await b.sleep(5000);
    await b.shot(`z${Math.round(z * 100)}-${dsf}`);
    console.log("zoom", z, await b.ev(rects));
  }
  console.log(b.errors.slice(0, 3));
} finally { b.close(); server.close(); }
