// Fires each boss's ultimate once at 1366x768 and takes frames while it runs.
//   node scripts/ultimates.mjs [out folder] [world,world,...]     (default: all 16; do a few at a time: one browser run is short)
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
if (!existsSync(cdp)) throw new Error("cdp.mjs not found; set CDP_MJS");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const ALL = "snow,rain,sky,desert,carnival,arcade,library,robot,volcano,space,rift,hollow,atlantis,dunes,cave,overdrive".split(",");
const worlds = (process.argv[3] ? process.argv[3].split(",") : ALL);
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const site = await serveNew();
const b = await launch(out, { maxMinutes: 8, url: "about:blank", timeoutMs: 30000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    for (const world of worlds) {
        await b.send("Page.navigate", { url: `${site.url}/` });
        await b.sleep(2500);
        await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, 5))`);
        let ok = false;
        for (let i = 0; i < 80 && !ok; i++) { ok = await b.ev(`!!(Game.state.puzzle && Campaign.fight && document.querySelector("#board .cell") && window.UltimateKit)`); if (!ok) await b.sleep(500); }
        if (!ok) { console.log(world, "NO FIGHT"); continue; }
        await b.sleep(3000);
        await b.ev(`UltimateKit.art()`); await b.sleep(2500);
        await b.ev(`UltimateKit.fill()`);
        const seen = [];
        for (const [ms, tag] of [[1500, "a"], [3500, "b"], [4500, "c"]]) {
            await b.sleep(ms);
            await b.shot(`ult-${world}-${tag}`);
            seen.push(await b.ev(`(()=>({words:document.body.innerText.includes("Using the Page")||document.body.innerText.toUpperCase().includes("USING THE PAGE"),canvases:document.getElementsByTagName("canvas").length,ultNodes:document.querySelectorAll("[class*=ult]").length}))()`));
        }
        console.log(world, JSON.stringify(seen), "errors", b.errors.length);
    }
    console.log("errors", JSON.stringify(b.errors.slice(0, 8)));
} finally { await b.close(); site.close(); }
