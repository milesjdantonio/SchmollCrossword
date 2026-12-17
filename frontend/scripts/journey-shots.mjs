// Screenshots of the journey scene behind a campaign level, for a list of worlds, from the current build and
// optionally an older one (DIST_BEFORE=<folder>), so the two can be compared by eye.
//   node scripts/journey-shots.mjs <out folder> [world ...]
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const [out, ...worlds] = process.argv.slice(2);
const list = worlds.length ? worlds : ["paper", "candy", "volcano", "rain", "snow", "arcade", "sky", "desert", "space", "rift", "ocean", "dunes", "overdrive"];
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }`;
const sites = { now: await serveNew() };
if (process.env.DIST_BEFORE) sites.before = await serveNew({ root: resolve(process.env.DIST_BEFORE) });
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    const until = async (test, tries = 100) => { for (let i = 0; i < tries; i++) { if (await b.ev(test)) return true; await b.sleep(250); } return false; };
    for (const world of list) for (const [name, site] of Object.entries(sites)) {
        await b.ev(`sessionStorage.removeItem("seeded")`).catch(() => {});
        await b.send("Page.navigate", { url: site.url + "/?perf" });
        await until(`document.readyState==="complete" && typeof Campaign!=="undefined"`);
        await b.sleep(2000);
        await b.ev(`Campaign.ready().then(() => Campaign.play(${JSON.stringify(world)}, 2))`);
        if (!await until(`Game.state.puzzle && Game.state.puzzle.mode === "campaign" && !!document.querySelector("#board .cell")`, 160)) { console.log("no level", world); continue; }
        await b.sleep(2500);
        await b.ev(`dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))`);
        await b.sleep(2500);
        if (name === "now") {
            const info = await b.ev(`JSON.stringify([...document.querySelectorAll(".jr-cv")].map(c => { const x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return [c.className, c.width, c.height, +(n / (d.length / 4)).toFixed(3)]; }))`);
            console.log(world, "canvases", info);
            const flat = await b.ev(`(() => { const o = document.createElement("canvas"), cs = [...document.querySelectorAll(".jr-cv")]; o.width = cs[0].width; o.height = cs[0].height; const x = o.getContext("2d"); x.fillStyle = "#789"; x.fillRect(0, 0, o.width, o.height); for (const c of cs) x.drawImage(c, 0, 0); return o.toDataURL("image/jpeg", .8); })()`);
            writeFileSync(`${out}/${world}-canvases.jpg`, Buffer.from(flat.split(",")[1], "base64"));
        }
        const shot = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
        writeFileSync(`${out}/${world}-${name}.jpg`, Buffer.from((shot.result || shot).data, "base64"));
        console.log(world, name, "ok");
    }
} finally { await b.close(); for (const s of Object.values(sites)) s.close(); }
