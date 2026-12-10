import { writeFileSync } from "node:fs";
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2]; const tag = process.argv[3] || "a";
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 const levels={}; for (let i=1;i<=5;i++) levels["paper-"+i]={stars:3,seconds:90};
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels, storySeen:true, arrived:1, coins:50, hero:{}, section:1, sel:1, betaUnlock:true, heroAt:{si:1,level:1}})); }`;
async function launchRetry(...a) { for (let i = 0; i < 60; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 6, timeoutMs: 30000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [size, w, h, mobile, dpr] of [["wide",1366,768,false,1],["phone",390,667,true,2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 40; i++) { await b.sleep(300); if (await b.ev(`!!document.querySelector(".at-canvas")`)) break; }
    await b.sleep(3000); for (let k = 0; k < 6; k++) { await b.click(Math.round(w/2), Math.round(h/2)); await b.sleep(1200); }
    await b.sleep(7000);
    await b.shot(`atlas-${tag}-${size}`);
    console.log(size, JSON.stringify(await b.ev(`({c: document.querySelector(".at-canvas")?.width + "x" + document.querySelector(".at-canvas")?.height, labels: document.querySelectorAll(".at-label").length})`)));
  }
  console.log(b.errors.slice(0,5));
} finally { b.close(); server.close(); }
