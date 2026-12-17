// A long boss fight: does anything grow? Samples DOM elements, canvases, live intervals, window/document listeners and
// the JS heap every 30 s for a number of minutes while the fight runs (a letter typed every 2 s, the boss attacking as
// it does). If the fight ends it is started again and the restart is noted.
//   node scripts/long-fight.mjs [out folder] [minutes, default 5] [world, default rain]
// Needs the game server (OLD_SITE, default 8090) and a built dist/. Flat after the first rounds is the pass.
import { serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP, minutes = "5", world = "rain"] = process.argv.slice(2);

const seed = () => {
    if (location.protocol === "about:") return;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.clear(); localStorage.setItem("schmoll.fresh", "1"); localStorage.setItem("schmoll.introSeen", "1");
        localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
        localStorage.setItem("schmoll.player", JSON.stringify("long-fight-player-0000000000"));
        localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }));
    }
    const intervals = new Set(), listeners = new Map();
    const setI = window.setInterval.bind(window), clearI = window.clearInterval.bind(window);
    window.setInterval = (f, ms, ...a) => { const id = setI(f, ms, ...a); intervals.add(id); return id; };
    window.clearInterval = id => { intervals.delete(id); clearI(id); };
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const key = (t, type, fn, o) => (t === window ? "w" : "d") + type + ((typeof o === "object" ? o.capture : o) ? "c" : "") + String(fn).slice(0, 60);
    EventTarget.prototype.addEventListener = function (type, fn, o) {
        if (this === window || this === document) { const k = key(this, type, fn, o), s = listeners.get(k) || new Set(); s.add(fn); listeners.set(k, s); }
        return add.call(this, type, fn, o);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, o) {
        if (this === window || this === document) { const s = listeners.get(key(this, type, fn, o)); if (s) s.delete(fn); }
        return remove.call(this, type, fn, o);
    };
    window.__sample = () => ({
        elements: document.getElementsByTagName("*").length, canvases: document.getElementsByTagName("canvas").length,
        intervals: intervals.size, listeners: [...listeners.values()].reduce((n, s) => n + s.size, 0),
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        fight: !!(window.Campaign && Campaign.fight && !Campaign.fight.over), phase: window.Campaign && Campaign.fight ? Campaign.fight.phase : 0
    });
};

const site = await serveNew();
const b = await launch(out, { maxMinutes: +minutes + 4, url: "about:blank", timeoutMs: 45000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/#campaign" });
    for (let i = 0; i < 80 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(250);
    const start = async () => {
        await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 5)`);
        for (let i = 0; i < 160 && !(await b.ev(`!!(Campaign.fight && Game.state.puzzle && document.querySelector(".ba-fx"))`)); i++) await b.sleep(500);
        await b.sleep(8000);
    };
    await start();
    const rows = [], t0 = Date.now();
    let restarts = 0, k = 0;
    while (Date.now() - t0 < +minutes * 60000) {
        for (let i = 0; i < 15; i++) { await b.key("ABCDEFGHIJKLMNOPQRSTUVWXYZ"[k++ % 26]); await b.sleep(2000); }
        let s = JSON.parse(await b.ev(`JSON.stringify(window.__sample())`));
        if (!s.fight) { restarts++; await b.ev(`document.querySelectorAll("#overlay .results button").forEach(x => x.click()); location.hash = "#campaign"; 1`); await b.sleep(1500); await start(); s = JSON.parse(await b.ev(`JSON.stringify(window.__sample())`)); }
        rows.push({ min: +((Date.now() - t0) / 60000).toFixed(1), ...s });
        console.log(JSON.stringify(rows[rows.length - 1]));
    }
    const first = rows[1] || rows[0], last = rows[rows.length - 1];
    console.log(`SUMMARY ${world} ${minutes} min, ${rows.length} samples, ${restarts} restarts: elements ${first.elements} -> ${last.elements}, canvases ${first.canvases} -> ${last.canvases}, intervals ${first.intervals} -> ${last.intervals}, listeners ${first.listeners} -> ${last.listeners}, heap ${first.heapMB} -> ${last.heapMB} MB (second sample -> last)`);
} finally { await b.close(); site.close(); }
