// Cold start of the built site: time to DOMContentLoaded, load, first contentful paint and when Campaign is usable; scripts fetched.
//   node scripts/startup.mjs [out folder] [loads]     SLOW=4 for a phone-ish CPU. Needs `npm run build` and the game server on 8090.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
if (!existsSync(cdp)) throw new Error("cdp.mjs not found; set CDP_MJS");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP, loads = +(process.argv[3] || 5);
const site = await serveNew({ deployed: true });
const b = await launch(out, { maxMinutes: 4, url: "about:blank", timeoutMs: 30000 });
const med = xs => [...xs].sort((a, c) => a - c)[Math.floor(xs.length / 2)];
try {
    await b.send("Network.enable"); await b.send("Network.setCacheDisabled", { cacheDisabled: false });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
    const rows = [];
    for (let i = 0; i < loads; i++) {
        await b.send("Network.clearBrowserCache");
        await b.send("Page.navigate", { url: `${site.url}/?x=${i}` });
        for (let k = 0; k < 120; k++) { await b.sleep(250); if (await b.ev(`typeof Campaign !== "undefined" && !!document.querySelector("#home, [data-view=home]")`)) break; }
        const raw = await b.ev(`JSON.stringify({ dcl: performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd, load: performance.getEntriesByType("navigation")[0].loadEventEnd, fcp: (performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint") || { startTime: 0 }).startTime, scripts: performance.getEntriesByType("resource").filter(e => e.name.indexOf(".js") > 0).length, kb: Math.round(performance.getEntriesByType("resource").filter(e => e.name.indexOf(".js") > 0).reduce((a, e) => a + (e.encodedBodySize || 0), 0) / 1024), done: performance.now() })`); if (!raw) { console.log("no result"); continue; } rows.push(JSON.parse(raw));
    }
    for (const k of ["dcl", "load", "fcp", "scripts", "kb", "done"]) console.log(k.padEnd(8), "median", Math.round(med(rows.map(r => r[k]))), "all", rows.map(r => Math.round(r[k])).join("/"));
} finally { await b.close(); site.close(); }
