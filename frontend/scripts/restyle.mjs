// How much a style recalculation costs when one thing on <html> changes (an attribute, a class, a custom property), in a level.
//   node scripts/restyle.mjs [out folder] [world]
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP, world = process.argv[3] || "garden";
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const site = await serveNew();
let b; for (;;) { try { b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 }); break; } catch (e) { if (!/Another browser test/.test(String(e))) throw e; await new Promise(r => setTimeout(r, 1500)); } }
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/#home" }); await b.sleep(3500);
    await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, 1))`); await b.sleep(5000);
    const r = await b.ev(`(()=>{ const de = document.documentElement, out = {}; const med = a => a.sort((x, y) => x - y)[a.length >> 1];
      const time = (name, change, undo) => { const t = []; for (let i = 0; i < 7; i++) { change(i); const t0 = performance.now(); de.clientWidth; t.push(performance.now() - t0); undo && undo(i); de.clientWidth; } out[name] = +med(t).toFixed(1); };
      time("nothing (clean)", () => {});
      time("html data-x attr (unused)", i => de.setAttribute("data-zzz", i), () => de.removeAttribute("data-zzz"));
      time("html class toggle (unused)", () => de.classList.toggle("zzz"));
      time("html custom property", i => de.style.setProperty("--zzz", i), () => de.style.removeProperty("--zzz"));
      time("html data-world swap", i => { de.dataset.worldWas = de.dataset.world; de.dataset.world = i % 2 ? "snow" : "garden"; }, () => { de.dataset.world = de.dataset.worldWas; });
      time("html data-theme swap", i => { de.dataset.themeWas = de.dataset.theme; de.dataset.theme = i % 2 ? "x" : "y"; }, () => { de.dataset.theme = de.dataset.themeWas; });
      time("body class toggle", () => document.body.classList.toggle("zzz"));
      time("html data-view swap", i => { de.dataset.viewWas = de.dataset.view; de.dataset.view = "stats"; }, () => { de.dataset.view = de.dataset.viewWas; });
      out.elements = document.getElementsByTagName("*").length; out.visible = [...document.getElementsByTagName("*")].filter(e => e.offsetParent !== null || e === de || e === document.body).length;
      out.by = [...document.body.children].map(c => c.tagName + (c.id ? "#" + c.id : "") + "." + String(c.className).slice(0, 20) + " " + [c, ...c.getElementsByTagName("*")].filter(e => e.offsetParent !== null || e === c).length).filter(x => !/ 0$/.test(x));
      return JSON.stringify(out); })()`);
    console.log(world, r);
} finally { await b.close(); site.close(); }
