// Frame rate of the start screen and the Home screen, with parts of the page switched off one at a time to find what
// costs the frames. Real time: counts requestAnimationFrame calls and how long the main thread was busy.
//   node scripts/menu-fps.mjs <out folder> [variant,...]     SIZE=1920x1080 DSF=1.5 to change the window
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const [out, vs] = process.argv.slice(2);
const variants = (vs || "now").split(",");
const [W, H] = (process.env.SIZE || "1920x1080").split("x").map(Number), DSF = +(process.env.DSF || 1.5);
const CSS = { now: "", nobd: "*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}", noanim: "*,*::before,*::after{animation:none!important;transition:none!important}", nofilter: "*{filter:none!important}",
    nocanvas: "canvas{display:none!important}", nobg: "#world-bg,#world-bg-w{display:none!important}", noshadow: "*{box-shadow:none!important;text-shadow:none!important}", nomascot: "#mascot,.mascot{display:none!important}",
    nosvg: "svg *{animation:none!important}", noitrise: ".it-tile{animation:none!important}", norays: ".intro-rays{display:none!important}", nosvgall: "svg{display:none!important}", nomodal: ".results.ask-modal{display:none!important}", nointro: "#intro{display:none!important}", nohome: "#home-view{display:none!important}", nobar: "#topbar,.topbar,header{display:none!important}" };
const seedFirst = `sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1");`;
const seedHome = seedFirst + ` localStorage.setItem("schmoll.introSeen","1");`;
const site = await serveNew();
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 });
const metrics = async () => Object.fromEntries((await b.send("Performance.getMetrics")).result.metrics.map(m => [m.name, m.value]));
try {
    await b.send("Performance.enable");
    await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DSF, mobile: false });
    const res = {};
    for (const screen of ["start", "home"]) for (const v of variants) {
        const id = (await b.send("Page.addScriptToEvaluateOnNewDocument", { source: screen === "start" ? seedFirst : seedHome })).result.identifier;
        await b.send("Page.navigate", { url: site.url + "/" });
        for (let i = 0; i < 80 && !(await b.ev(`document.readyState === "complete"`)); i++) await b.sleep(250);
        await b.sleep(screen === "start" ? 3500 : 3500);
        if (CSS[v]) await b.ev(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(CSS[v])}; document.head.append(s); })()`);
        await b.sleep(800);
        await b.ev(`window.__t = []; (function f(t) { window.__t.push(t); if (window.__on !== false) requestAnimationFrame(f); })(performance.now()); 0`);
        const a = await metrics();
        await b.sleep(6000);
        const c = await metrics();
        const t = JSON.parse(await b.ev(`window.__on = false; JSON.stringify(window.__t)`));
        const d = t.slice(1).map((x, i) => x - t[i]).sort((p, q) => p - q);
        const secs = c.Timestamp - a.Timestamp, per = k => Math.round((c[k] - a[k]) * 1000 / secs);
        const row = { fps: +(t.length / secs).toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1), busy: per("TaskDuration"), script: per("ScriptDuration"), style: per("RecalcStyleDuration"), layout: per("LayoutDuration") };
        console.log((screen + " " + v).padEnd(16), JSON.stringify(row));
        await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id });
    }
} finally { await b.close(); site.close(); }
