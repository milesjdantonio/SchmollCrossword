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
const b = await launchRetry(out, { maxMinutes: 10, timeoutMs: 30000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [size, w, h, mobile, dpr] of [["wide", 1366, 768, false, 1], ["phone", 390, 667, true, 2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof Campaign !== "undefined" && typeof U !== "undefined"`)) break; }
    await b.sleep(3000);
    await b.shot("atlas-" + size);
    await b.ev(`(() => { const go = [...document.querySelectorAll("button")].find(x => /Go to/.test(x.textContent) && x.offsetParent); if (go) go.click(); return 1; })()`); await b.sleep(3500);
    await b.shot("island-" + size);
    await b.ev(`Campaign.ready(); Campaign.play("paper", 1); 1`); await b.sleep(5000);
    await b.shot("level-" + size);
    await b.key("Escape"); await b.sleep(800);
    await b.ev(`Campaign.openBook && Campaign.openBook("contents"); 1`).catch(() => 0); await b.sleep(1500);
    await b.shot("book-" + size);
    await b.key("Escape"); await b.sleep(600);
    await b.ev(`localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 })); 1`);
    await b.send("Page.navigate", { url: server.url + "/#campaign" }); await b.sleep(3500);
    await b.ev(`Campaign.ready(); Campaign.play("paper", 5); 1`); await b.sleep(9000);
    await b.shot("boss-" + size);
  }
  console.log(b.errors.slice(0, 6));
} finally { b.close(); server.close(); }
