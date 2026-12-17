// The Everbook open on every tab, wide and phone: screenshots plus a sideways-overflow check inside the pages.
//   node scripts/everbook.mjs [out folder]
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
if (!existsSync(cdp)) throw new Error("cdp.mjs not found; set CDP_MJS");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const site = await serveNew();
const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
const clickText = (sel, t) => b.ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent&&x.textContent.trim().startsWith(${JSON.stringify(t)}))[0];if(e){e.click();return true}return false})()`);
const check = () => b.ev(`JSON.stringify((()=>{const pages=[...document.querySelectorAll(".eb-page")].filter(p=>p.offsetParent);const bad=[];for(const p of pages){for(const e of p.querySelectorAll("*")){const r=e.getBoundingClientRect(),pr=p.getBoundingClientRect();if(r.width&&r.right>pr.right+1&&getComputedStyle(e).position!=="absolute")bad.push((e.className||e.tagName).toString().slice(0,30)+" +"+Math.round(r.right-pr.right));if(bad.length>5)break}}
 const small=[...document.querySelectorAll(".cm-book-layer button, .cm-book-layer a")].filter(e=>e.offsetParent).map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.width>0&&(r.height<32)).slice(0,6).map(({e,r})=>(e.className||e.tagName).toString().slice(0,24)+" '"+e.textContent.trim().slice(0,14)+"' "+Math.round(r.width)+"x"+Math.round(r.height));
 return {pages:pages.length,docOverflow:document.documentElement.scrollWidth>innerWidth+1,bad,small}})())`);
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    for (const [tag, vp] of [["w", [1366, 768, 1, false]], ["p", [390, 667, 2, true]]]) {
        await b.send("Emulation.setDeviceMetricsOverride", { width: vp[0], height: vp[1], deviceScaleFactor: vp[2], mobile: vp[3] });
        await b.send("Page.navigate", { url: `${site.url}/#campaign` });
        await b.sleep(4000);
        await clickText("button", "Let's Go"); await b.sleep(1500);
        console.log(tag, "book opened", await b.ev(`(()=>{const e=document.querySelector("#cm-book");if(e){e.click();return true}return false})()`));
        await b.sleep(1800);
        for (const tab of ["Contents", "Pages", "Shop", "Skills", "Gallery", "Hero", "Help"]) {
            await clickText(".eb-tab", tab); await b.sleep(1300);
            await b.shot(`eb-${tab.toLowerCase()}-${tag}`);
            console.log(tag, tab, await check());
        }
    }
    console.log("errors", JSON.stringify(b.errors.slice(0, 6)));
} finally { await b.close(); site.close(); }
