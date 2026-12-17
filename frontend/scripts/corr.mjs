// Forces each trick (and a spell) of a corruption world once and takes a frame at 1366 and 390.
//   node scripts/corr.mjs [out folder] [world:trick,trick;world:...] [w|p]       Needs a build with window.__force (temporary hook, not shipped)
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP;
const spec = (process.argv[3] || "hollow:hive,moss,log,silk,fox,spell;atlantis:pearl,fish,moray,star,crab,spell;rift:feather,whisper,verse,bells,seal,stars,spell").split(";").map(s => { const [w, t] = s.split(":"); return [w, t.split(",")]; });
const vps = (process.argv[4] || "wp").split("").map(c => c === "w" ? ["w", 1366, 768, 1, false] : ["p", 390, 667, 2, true]);
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const site = await serveNew();
let b; for (;;) { try { b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 }); break; } catch (e) { if (!/Another browser test/.test(String(e))) throw e; await new Promise(r => setTimeout(r, 1500)); } }
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    for (const [tag, w, h, dpr, mob] of vps) {
        await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile: mob });
        for (const [world, tricks] of spec) for (const trick of tricks) {
            await b.send("Page.navigate", { url: site.url + "/#home" });
            await b.sleep(2500);
            await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, 1))`);
            let ok = false;
            for (let i = 0; i < 60 && !ok; i++) { ok = await b.ev(`!!Game.state.puzzle && document.documentElement.classList.contains("in-rift") && !!window.__force`); if (!ok) await b.sleep(500); }
            if (!ok) { console.log(tag, world, trick, "NO LEVEL"); continue; }
            await b.sleep(2500);
            await b.ev(`(()=>{ const p = Game.state.puzzle, up = []; for (const e of [...p.across.slice(0, 4), ...p.down.slice(0, 3)]) Game.cellsOf(e).slice(0, -1).forEach(([r, c]) => up.push([r, c, p.solution[r][c]])); Game.setLetters(up); })()`); await b.sleep(500);
            const e0 = b.errors.length;
            await b.ev(trick === "spell" ? `__spell()` : `String(__force(${JSON.stringify(trick)}))`);
            await b.sleep(trick === "spell" ? 6500 : 1800);
            if (tag === "p" && process.env.SCROLL) await b.ev(`(()=>{const t=document.querySelector(".rw-tray"); if(t) t.scrollIntoView({block:"center"});})()`), await b.sleep(400);
            await b.shot(`corr-${tag}-${world}-${trick}`);
            const info = await b.ev(`JSON.stringify({pieces:[...document.querySelectorAll(".rw-piece")].map(e=>{const r=e.getBoundingClientRect();return e.className.slice(0,30)+" "+Math.round(r.left)+","+Math.round(r.top)+" "+Math.round(r.width)+"x"+Math.round(r.height)}),overflowX:document.documentElement.scrollWidth>innerWidth+1})`);
            console.log(tag, world, trick, info, "errors", JSON.stringify(b.errors.slice(e0, e0 + 3)));
        }
    }
} finally { await b.close(); site.close(); }
