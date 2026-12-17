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
import { helpers } from "file:///C:/Users/miles/dev/SchmollCrossword-ux/frontend/scripts/in-page.mjs";
const audit = `(() => { const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.top < innerHeight * 3; };
  const over = [...document.querySelectorAll("body *")].filter(e => vis(e) && e.getBoundingClientRect().right > innerWidth + 2 && !e.closest("canvas,svg,.ws-island,[data-scroll],.tv-stage")).slice(0, 8).map(e => (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ":" + Math.round(e.getBoundingClientRect().right));
  const small = [...document.querySelectorAll("button,a[href],input:not([type=hidden]),select,[role=button],[role=tab]")].filter(e => vis(e) && !e.closest("canvas,svg")).map(e => { const r = e.getBoundingClientRect(); return [e, r]; }).filter(([e, r]) => (r.width < 44 || r.height < 44) && r.width * r.height > 0).slice(0, 25).map(([e, r]) => (e.className || e.tagName) + "|" + (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 16) + "|" + Math.round(r.width) + "x" + Math.round(r.height));
  return JSON.stringify({ scrollOverflow: document.documentElement.scrollWidth - innerWidth, over, small }); })()`;
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 10, timeoutMs: 30000 });
const rep = [];
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 667, deviceScaleFactor: 2, mobile: true });
  for (const [name, hash] of [["home", "#home"], ["daily", "#daily"], ["settings", "#settings"], ["builder", "#builder"], ["atlas", "#campaign"]]) {
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/" + hash });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof U !== "undefined" && typeof Campaign !== "undefined"`)) break; }
    await b.sleep(3000);
    await b.shot("p-" + name);
    rep.push(name + " " + await b.ev(audit));
  }
  // results: a campaign level solved
  await b.send("Page.navigate", { url: "about:blank" });
  await b.send("Page.navigate", { url: server.url + "/#campaign" });
  for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)) break; }
  await b.sleep(2500);
  await b.ev(`Campaign.ready(); Campaign.play("paper", 1); 1`); await b.sleep(5000);
  await b.shot("p-level"); rep.push("level " + await b.ev(audit));
  for (let i = 0; i < 80; i++) { if (!(await b.ev(`window.__play.solveOne()`))) break; await b.sleep(40); }
  await b.sleep(3500);
  await b.shot("p-results"); rep.push("results " + await b.ev(audit));
  console.log(rep.join("\n")); console.log(b.errors.slice(0, 4));
} finally { b.close(); server.close(); }
