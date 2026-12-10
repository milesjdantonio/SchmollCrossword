// Friends > New Code: save a name, then press New Code and confirm; the code on screen must change.
//   node scripts/friends-code.mjs [out folder]      Needs `npm run build` and the game server on 8090.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
if (!existsSync(cdp)) throw new Error("cdp.mjs not found; set CDP_MJS");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); }`;
const site = await serveNew();
const b = await launch(out, { maxMinutes: 3, url: "about:blank", timeoutMs: 30000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: `${site.url}/#account` });
    await b.sleep(4000);
    console.log("setName ->", await b.ev(`Leaderboard.setName("Tester").then(n => "ok " + n, e => "error " + (e && e.message))`));
    await b.ev(`location.hash="#"`); await b.sleep(500); await b.ev(`location.hash="#account"`); await b.sleep(2500);
    const text = () => b.ev(`JSON.stringify([...document.querySelectorAll(".fr-code, .fr-mine, [class*=fr-]")].map(e => e.textContent.trim().slice(0, 60)).slice(0, 8))`);
    console.log("before", await text());
    console.log("button", await b.ev(`(()=>{const e=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.trim()==="New Code");if(!e)return "none";e.scrollIntoView({block:"center"});e.click();return "clicked"})()`));
    await b.sleep(1200); await b.shot("friends-newcode-ask");
    console.log("confirm", await b.ev(`(()=>{const all=[...document.querySelectorAll("button")].filter(x=>x.offsetParent&&x.textContent.trim()==="New Code");const e=all[all.length-1];if(all.length<2)return "no dialog button";e.click();return "confirmed"})()`));
    await b.sleep(2000); await b.shot("friends-newcode-after");
    console.log("after", await text());
    console.log("errors", JSON.stringify(b.errors.slice(0, 5)));
} finally { await b.close(); site.close(); }
