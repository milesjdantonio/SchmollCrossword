// Leaving a screen in the middle of something must leave nothing running. Counts live intervals, window/document
// listeners and requestAnimationFrame calls a second at home, while a trick or a heist cinematic is on screen, and
// again after leaving, in the test browser.
//   node scripts/leave-check.mjs [out folder] corr:<world> heist:<world>:<parent> ...
//   corr:   a secret world's corruption level, left (hash to #home) once a trick piece is up
//   heist:  the world's reveal cinematic, skipped with Escape about 5 s in
// Needs the game server (OLD_SITE, default 8090) and a built dist/. Prints one block per spec; "new listeners left"
// lists any window/document listener that is still there and wasn't at home before.
import { serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");     // a worktree may not have tools/: set CDP_MJS to the main checkout's
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP, ...specs] = process.argv.slice(2);
if (!specs.length) { console.log("give at least one spec: corr:<world> or heist:<world>:<parent>"); process.exit(1); }

// installed before the page's own scripts: wraps the calls it counts
const seed = () => {
    if (location.protocol === "about:") return;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.clear(); localStorage.setItem("schmoll.fresh", "1"); localStorage.setItem("schmoll.introSeen", "1");
        localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
        localStorage.setItem("schmoll.player", JSON.stringify("leave-check-player-000000000"));
        localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 }));
    }
    const intervals = new Set(), listeners = new Map();
    let frames = 0;
    const setI = window.setInterval.bind(window), clearI = window.clearInterval.bind(window), raf = window.requestAnimationFrame.bind(window);
    window.setInterval = (f, ms, ...a) => { const id = setI(f, ms, ...a); intervals.add(id); return id; };
    window.clearInterval = id => { intervals.delete(id); clearI(id); };
    window.requestAnimationFrame = f => { frames++; return raf(f); };
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const key = (t, type, fn, o) => (t === window ? "window " : "document ") + type + (((typeof o === "object" ? o.capture : o) ? " (capture)" : "") + " " + String(fn).replace(/\s+/g, " ").slice(0, 60));
    EventTarget.prototype.addEventListener = function (type, fn, o) {
        if (this === window || this === document) { const k = key(this, type, fn, o), s = listeners.get(k) || new Set(); s.add(fn); listeners.set(k, s); }
        return add.call(this, type, fn, o);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, o) {
        if (this === window || this === document) { const s = listeners.get(key(this, type, fn, o)); if (s) s.delete(fn); }
        return remove.call(this, type, fn, o);
    };
    window.__snap = async () => {
        const before = frames;
        await new Promise(r => setTimeout(r, 2000));
        return {
            pieces: document.querySelectorAll(".rw-piece").length, overlay: !!document.querySelector("#overlay > *"),
            intervals: intervals.size, listeners: [...listeners.values()].reduce((n, s) => n + s.size, 0), rafPerSec: Math.round((frames - before) / 2),
            live: [...listeners.entries()].filter(([, s]) => s.size).map(([k, s]) => k + " x" + s.size)
        };
    };
};

const site = await serveNew();
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 45000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
    const snap = async () => JSON.parse(await b.ev(`window.__snap().then(JSON.stringify)`));
    const show = s => JSON.stringify({ ...s, live: undefined });
    for (const spec of specs) {
        const [kind, world, parent] = spec.split(":");
        await b.send("Page.navigate", { url: site.url + "/#home" });
        await b.sleep(3000);
        for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play && typeof FX !== "undefined"`)); i++) await b.sleep(250);
        const base = await snap();
        if (kind === "corr") {
            await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 1)`);
            for (let i = 0; i < 80 && !(await b.ev(`!!Game.state.puzzle && document.documentElement.classList.contains("in-rift")`)); i++) await b.sleep(500);
            for (let i = 0; i < 90 && !(await b.ev(`document.querySelectorAll(".rw-piece").length > 0`)); i++) await b.sleep(1000);     // wait for a trick
            await b.sleep(1500);
        } else {
            await b.ev(`Campaign.ready(); Promise.all([U.need("travel"), U.need("heist")]).then(() => FX.cinematic(c => Heist.play(c, ${JSON.stringify(world)}, ${JSON.stringify(parent || "squirrel")}, {}), { stayOn: "campaign" })).catch(e => { window.__err = String(e); }); 1`);
            await b.sleep(5000);
        }
        const during = await snap();
        if (kind === "corr") await b.ev(`location.hash = "#home"; 1`);
        else { await b.key("Escape"); await b.sleep(500); await b.key("Escape"); }
        await b.sleep(3000);
        const after = await snap();
        const err = await b.ev(`window.__err || ""`);
        const left = after.live.filter(k => !base.live.includes(k) && !/gamepad(dis)?connected/.test(k));      // (a library adds its gamepad listener once, on first use)
        const clean = after.intervals <= base.intervals && !left.length && !after.pieces && !after.overlay;
        console.log(`${clean ? "OK  " : "LEFT"} ${spec}\n  home   ${show(base)}\n  during ${show(during)}\n  after  ${show(after)}` + (err ? `\n  ERR ${err}` : "") + (left.length ? `\n  new listeners left: ${left.join(" | ")}` : ""));
    }
} finally { await b.close(); site.close(); }
