// usage: node linesshots.mjs <outDir> ; screens x sizes x device scales, for hairline hunting
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2];
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.player", JSON.stringify("lines-check-player-000000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 14, timeoutMs: 45000 });
const ready = async () => { for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(300); await b.sleep(2500); };
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  for (const [w, h, d] of [[1366, 768, 1], [1920, 1080, 1], [1366, 768, 1.25], [1366, 768, 2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: d, mobile: false });
    const tag = `${w}-${d}`;
    for (const [name, go] of [
      ["home", async () => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/#home" }); await ready(); }],
      ["atlas", async () => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/#campaign" }); await ready(); await b.ev(`(()=>{const e=document.querySelector("#cm-atlas"); if(e) e.click(); return 1})()`); await b.sleep(4500); }],
      ["island", async () => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/#campaign" }); await ready(); await b.sleep(2500); }],
      ["bosspage", async () => { await b.ev(`(()=>{const e=document.querySelector('.ws-stop[data-level="5"], .ws-pad[data-level="5"]'); if(e) e.click(); return 1})()`); await b.sleep(2500); }],
      ["everbook", async () => { await b.ev(`(()=>{const e=document.querySelector("#cm-book"); if(e) e.click(); return 1})()`); await b.sleep(2500); }],
      ["collection", async () => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/#home" }); await ready(); await b.ev(`(()=>{const e=document.querySelector("#me-collection"); if(e) e.click(); return 1})()`); await b.sleep(2500); }],
      ["level", async () => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/#home" }); await ready(); await b.ev(`Campaign.ready(); Campaign.play("paper", 1); 1`); await b.sleep(5000); }],
    ]) { await go(); await b.shot(`${name}-${tag}`); }
  }
  console.log(b.errors.slice(0, 3));
} finally { b.close(); server.close(); }
