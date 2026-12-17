// Screenshots + a small audit (sideways overflow, tap targets under 36 px) of the non-campaign screens, wide and phone.
//   node scripts/screens.mjs [out folder]      Needs `npm run build` and the game server on 8090. CDP_MJS as in typing.mjs.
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
const audit = () => b.ev(`JSON.stringify({view:document.documentElement.dataset.view,overflowX:document.documentElement.scrollWidth>innerWidth+1,small:[...document.querySelectorAll("a,button,input,select,[role=button],[tabindex]")].filter(e=>e.offsetParent&&!e.closest("[aria-hidden=true]")).map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.width>0&&r.top<innerHeight&&r.top>=0&&(r.width<36||r.height<36)).slice(0,10).map(({e,r})=>(e.id||String(e.className)||e.tagName)+" '"+(e.getAttribute("aria-label")||e.textContent||"").trim().slice(0,18)+"' "+Math.round(r.width)+"x"+Math.round(r.height))})`);
const click = sel => b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e){e.click();return true}return false})()`);
const closeAll = () => b.ev(`(()=>{document.querySelectorAll("dialog[open] .close, .modal .close, [data-close]").forEach(x=>x.click()); dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));})()`);
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    for (const [tag, vp] of [["w", [1366, 768, 1, false]], ["p", [390, 667, 2, true]]]) {
        await b.send("Emulation.setDeviceMetricsOverride", { width: vp[0], height: vp[1], deviceScaleFactor: vp[2], mobile: vp[3] });
        await b.send("Page.navigate", { url: `${site.url}/` });
        await b.sleep(3500);
        for (const [name, go] of [
            ["stats", () => b.ev(`location.hash="#stats"`)],
            ["archive", () => b.ev(`location.hash="#archive"`)],
            ["account", () => b.ev(`location.hash="#account"`)],
            ["settings", () => b.ev(`location.hash="#settings"`)],
            ["credits", async () => { await b.ev(`location.hash="#settings"`); await b.sleep(900); await click('[data-open="credits"]'); }],
            ["collection", async () => { await b.ev(`location.hash=""`); await b.sleep(700); await click("#me-collection"); }],
            ["everbook", async () => { await b.ev(`location.hash="#campaign"`); await b.sleep(1500); await click("#cm-book"); }],
        ]) {
            await closeAll(); await b.sleep(300);
            await go(); await b.sleep(2200);
            await b.shot(`${name}-${tag}`);
            console.log(tag, name, await audit());
        }
    }
    console.log("errors", JSON.stringify(b.errors.slice(0, 8)));
} finally { await b.close(); site.close(); }
