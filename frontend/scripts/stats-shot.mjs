// Stats (Campaign page) before and after scrolling, as pictures: node scripts/stats-shot.mjs <out folder>
// Needs the game server (OLD_SITE, default 8090) and a built dist/.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP] = process.argv.slice(2);
const site = await serveNew();
const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 45000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, soundV: 2 })); localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: { "paper-1": { stars: 3, seconds: 50 }, "paper-5": { stars: 2, seconds: 90 } }, betaUnlock: true, storySeen: true, arrived: 30, hero: {}, mode: "standard" })); }` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/#stats" });
    await b.sleep(4000);
    for (const tab of ["Campaign"]) {
        await b.ev(`[...document.querySelectorAll(".st-tabs [role=tab]")].find(t => t.textContent.includes(${JSON.stringify(tab)}))?.click(); 1`);
        await b.sleep(1500);
        await b.shot("stats-" + tab + "-top");
        for (const y of [700, 1400, 2100]) { await b.ev(`(document.querySelector("#st-body")?.closest("[class*=scroll]") || document.scrollingElement).scrollBy(0, 700); window.scrollBy(0, 700); 1`); await b.sleep(900); await b.shot(`stats-${tab}-${y}`); }
    }
} finally { await b.close(); site.close(); }
