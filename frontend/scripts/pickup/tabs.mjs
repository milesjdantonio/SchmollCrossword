import { serveNew } from "file:///<REPO>/frontend/scripts/serve-dist.mjs";
import { helpers } from "file:///<REPO>/frontend/scripts/in-page.mjs";
const { launch } = await import("file:///<REPO>/tools/browser-test/cdp.mjs");
const site = await serveNew();
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); } addEventListener("DOMContentLoaded", ${helpers});`;
const b = await launch(process.argv[2], { maxMinutes: 5, url: "about:blank", timeoutMs: 45000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.viewport(1366, 860, false);
  await b.send("Page.navigate", { url: site.url + "/#campaign" });
  for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!Campaign.openShop`)); i++) await b.sleep(250);
  await b.sleep(3000);
  await b.ev(`Campaign.openShop("items")`); await b.sleep(2500);
  const r = await b.ev(`(async () => { const out = []; const n = document.querySelectorAll(".eb-tabs button").length; for (let k = 0; k < n; k++) { const t = [...document.querySelectorAll(".eb-tabs button")][k]; const name = t.textContent; const t0 = performance.now(); t.click(); const sync = performance.now() - t0; await new Promise(r => setTimeout(r, 1500)); out.push(name + ": " + sync.toFixed(0) + " ms, nodes " + document.querySelectorAll(".eb-book *").length); } return out.join(" | "); })()`);
  console.log(r);
  console.log(await b.ev(`(async () => { const out = []; for (let rep = 0; rep < 2; rep++) for (const t of [...document.querySelectorAll(".eb-tabs button")]) { const t0 = performance.now(); t.click(); out.push(Math.round(performance.now() - t0)); await new Promise(r => setTimeout(r, 1300)); } return out.join(","); })()`));
} finally { await b.close(); site.close(); }
