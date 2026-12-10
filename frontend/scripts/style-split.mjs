// Where a tab click's time goes: style recalculation, layout, script and the rest, from the browser's own counters,
// for the Collection's and the Everbook's tabs, as the page is and with the Collection's "stillness" rules removed
// at run time (the long :not(...) selectors in cosmetics.css), so the cost of those rules shows on its own.
//   node scripts/style-split.mjs <out folder>
// Needs the game server (OLD_SITE, default 8090) and a built dist/.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP] = process.argv.slice(2);
const site = await serveNew();
const b = await launch(out, { maxMinutes: 8, url: "about:blank", timeoutMs: 45000 });
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, soundV: 2 })); localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, hero: {}, mode: "standard", coins: 900 })); }`;
const metric = async () => Object.fromEntries((await b.send("Performance.getMetrics")).result.metrics.map(m => [m.name, m.value]));
const cycle = async sel => {
    const before = await metric();
    for (let k = 0; k < 8; k++) {
        await b.ev(`(() => { const t = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(x => x.offsetParent); (t[${k} % Math.max(1, t.length)] || {}).click?.(); })(); 1`);
        await b.sleep(700);
    }
    const after = await metric();
    const d = n => Math.round((after[n] - before[n]) * 1000);
    return `style ${d("RecalcStyleDuration")} ms (${after.RecalcStyleCount - before.RecalcStyleCount} recalcs), layout ${d("LayoutDuration")} ms, script ${d("ScriptDuration")} ms, task ${d("TaskDuration")} ms`;
};
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 2, mobile: false });
    await b.send("Performance.enable");
    await b.send("Page.navigate", { url: site.url + "/#home" });
    await b.sleep(4000);
    for (let i = 0; i < 60 && !(await b.ev(`typeof Collection !== "undefined" && typeof Campaign !== "undefined"`)); i++) await b.sleep(250);
    const lines = [];
    for (const variant of ["as is", "stillness rules removed"]) {
        if (variant !== "as is") console.log("removed rules:", await b.ev(`(() => { let n = 0; for (const s of document.styleSheets) { let rules; try { rules = s.cssRules; } catch (e) { continue; } for (let i = rules.length - 1; i >= 0; i--) if (rules[i].selectorText && rules[i].selectorText.includes(".lb-row:hover *") && rules[i].selectorText.includes(".cl-tile")) { s.deleteRule(i); n++; } } return n; })()`));
        await b.ev(`Collection.open("colour"); 1`); await b.sleep(2500);
        lines.push(`${variant}, Collection tabs: ` + await cycle(".results nav button, .results [role=tab]"));
        await b.ev(`document.querySelector(".results")?.remove(); 1`);
        await b.ev(`Campaign.ready(); Campaign.openShop("items"); 1`); await b.sleep(2500);
        lines.push(`${variant}, Everbook tabs: ` + await cycle(".eb-tabs button"));
    }
    console.log(lines.join("\n"));
} finally { await b.close(); site.close(); }
