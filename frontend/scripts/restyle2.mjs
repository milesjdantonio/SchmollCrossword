// Which CSS rules make a change on <html> expensive: removes groups of rules and times the recalculation again.
//   node scripts/restyle2.mjs [out folder] [world]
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
      const cost = () => { const t = []; for (let i = 0; i < 9; i++) { const was = de.dataset.view; de.dataset.view = "stats"; const t0 = performance.now(); de.clientWidth; t.push(performance.now() - t0); de.dataset.view = was; de.clientWidth; } return +med(t).toFixed(1); };
      const prop = () => { const t = []; for (let i = 0; i < 9; i++) { de.style.setProperty("--zzz", i); const t0 = performance.now(); de.clientWidth; t.push(performance.now() - t0); de.style.removeProperty("--zzz"); de.clientWidth; } return +med(t).toFixed(1); };
      const sheets = [...document.styleSheets].filter(s => { try { return s.cssRules.length > 0; } catch (e) { return false; } });
      out.sheets = sheets.map(s => s.cssRules.length); out.base = { view: cost(), prop: prop() };
      // remove (disable) every rule whose selector text matches, return how many
      const strip = re => { let n = 0; for (const s of sheets) for (let i = s.cssRules.length - 1; i >= 0; i--) { const r = s.cssRules[i]; if (r.selectorText && re.test(r.selectorText)) { s.deleteRule(i); n++; } else if (r.cssRules) { for (let j = r.cssRules.length - 1; j >= 0; j--) { const q = r.cssRules[j]; if (q.selectorText && re.test(q.selectorText)) { r.deleteRule(j); n++; } } } } return n; };
      for (const [name, re] of [["data-view", /data-view/], ["data-theme", /data-theme/], [":has", /:has\(/], ["universal *", /(^|[ >+~,(])\*($|[ >+~,.:\[])/], [":not", /:not\(/], ["[attr*=", /\[[a-z-]+[*^$|~]=/], ["html.class", /^html\./], ["data-world", /data-world/], ["nth-", /:nth-/]]) { const n = strip(re); out["strip " + name + " (" + n + ")"] = { view: cost(), prop: prop() }; }
      return JSON.stringify(out, null, 1); })()`);
    console.log(world, r);
} finally { await b.close(); site.close(); }
