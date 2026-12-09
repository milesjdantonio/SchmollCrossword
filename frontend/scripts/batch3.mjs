// Main menu and Campaign with the Supercharged Glitch counts, the Friends card, and the Atlas, at 1366x768 (and phone for the Atlas).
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
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, storySeen:true, arrived:30, coins:500})); }`;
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
        await b.shot(`g-home-${tag}`); console.log(tag, "home", await audit());
        await b.ev(`location.hash="#campaign"`); await b.sleep(3500);
        await b.ev(`(()=>{const e=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&/^Let.s Go/.test(x.textContent.trim()));if(e)e.click()})()`); await b.sleep(800);
        await b.shot(`g-campaign-${tag}`); console.log(tag, "campaign", await audit());
        console.log(tag, "glitched nodes", await b.ev(`document.querySelectorAll(".glitched").length`));
        await b.ev(`location.hash="#stats"`); await b.sleep(2200); await b.shot(`g-stats-${tag}`);
        await b.ev(`location.hash="#account"`); await b.sleep(2200);
        await b.ev(`(()=>{const e=[...document.querySelectorAll("#view-account *, main *")].find(x=>/Friends/.test(x.textContent||"")&&x.children.length<4);if(e)e.scrollIntoView({block:"center"})})()`); await b.sleep(800);
        await b.shot(`g-account-${tag}`);
        console.log(tag, "newcode", await b.ev(`JSON.stringify([...document.querySelectorAll("button")].filter(x=>/code/i.test(x.textContent)).map(x=>({t:x.textContent.trim().slice(0,24),w:Math.round(x.getBoundingClientRect().width),h:Math.round(x.getBoundingClientRect().height),vis:!!x.offsetParent})))`));
    }
    console.log("errors", JSON.stringify(b.errors.slice(0, 8)));
} finally { await b.close(); site.close(); }
