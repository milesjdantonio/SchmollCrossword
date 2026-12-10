// Films every boss ultimate (all 16) in ONE test-browser session, frame by frame on a manual clock: timers, rAF,
// performance.now and Date.now only move when the script ticks them, and CSS animations are paused and stepped, so the
// footage runs at full speed whatever the machine's load. Writes <out>/frames/<world>/00001.jpg ...
//   node scripts/ultimates-video.mjs <out folder> [fps=15] [seconds=27] [world ...]
// then ultimates-video.py (next to it) turns the frames into showreel/ultimates.mp4 and its contents list.
// Needs the game server (OLD_SITE, default 8090) and a built dist/.
import { serveNew } from "./serve-dist.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP, fpsArg = "15", secArg = "27", ...only] = process.argv.slice(2);
const fps = +fpsArg, seconds = +secArg, step = 1000 / fps;
const ALL = [["snow", "The Yeti", "Glacier"], ["rain", "Thunderhead", "Eye of the Page"], ["sky", "Sir Squall", "Scattered Leaves"], ["desert", "The Sphinx", "The Buried Half"],
    ["carnival", "The Ringmaster", "Under the Big Top"], ["arcade", "Glitch", "Continue?"], ["library", "The Phantom Librarian", "Overdue"], ["robot", "Mega Unit X", "Production Line"],
    ["volcano", "The Magma Wyrm", "Eruption"], ["space", "The Void", "Unwritten"], ["rift", "The Cursed Angel", "Seven Seals"], ["hollow", "The Giant Squirrel", "Burrows"],
    ["atlantis", "Poseidon", "The King's Court"], ["dunes", "The Sandworm", "Swallowed Whole"], ["cave", "The Lava Beast", "Cast in Iron"], ["overdrive", "Supercharged Glitch", "Fork Bomb"]];
const worlds = only.length ? ALL.filter(w => only.includes(w[0])) : ALL;

// installed before the page's own scripts
const seed = () => {
    if (location.protocol === "about:") return;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    // ---- the manual clock ----
    let now = 1000, id = 1;
    const base = Date.now(), timers = new Map(), frames = new Map(), seen = new WeakSet();
    performance.now = () => now;
    Date.now = () => base + now;
    window.requestAnimationFrame = f => { const i = id++; frames.set(i, f); return i; };
    window.cancelAnimationFrame = i => { frames.delete(i); };
    window.setTimeout = (f, ms = 0, ...a) => { const i = id++; timers.set(i, { f, at: now + Math.max(0, +ms || 0), a, every: 0 }); return i; };
    window.setInterval = (f, ms = 0, ...a) => { const i = id++; timers.set(i, { f, at: now + Math.max(1, +ms || 1), a, every: Math.max(1, +ms || 1) }); return i; };
    window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
    window.__tick = (ms, n = 1) => {
        for (let k = 0; k < n; k++) {
            const end = now + ms;
            for (;;) {                                     // timers due in this slice, in order
                let next = null, nextId = 0;
                for (const [i, t] of timers) if (t.at <= end && (!next || t.at < next.at)) { next = t; nextId = i; }
                if (!next) break;
                now = Math.max(now, next.at);
                if (next.every) next.at += next.every; else timers.delete(nextId);
                try { next.f(...next.a); } catch (e) { console.error("timer", e); }
            }
            const dt = end - now;
            now = end;
            for (const a of document.getAnimations()) {     // CSS animations and transitions move only here
                if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0; } else if (a.playState !== "finished") a.currentTime = (+a.currentTime || 0) + ms;
            }
            const run = [...frames]; frames.clear();
            for (const [, f] of run) { try { f(now); } catch (e) { console.error("frame", e); } }
        }
    };
    window.__caption = (a, b) => {
        let c = document.getElementById("__cap");
        if (!c) { c = document.createElement("div"); c.id = "__cap"; c.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:10px 18px;font:600 22px system-ui,sans-serif;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75));pointer-events:none;text-align:left"; document.body.append(c); }
        c.textContent = a + (b ? "  ·  " + b : "");
    };
    localStorage.clear(); localStorage.setItem("schmoll.fresh", "1"); localStorage.setItem("schmoll.introSeen", "1");
    localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
    localStorage.setItem("schmoll.player", JSON.stringify("ultimates-video-player-00"));
    localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500, hero: {}, mode: "standard" }));
};

const site = await serveNew();
const b = await launch(out, { maxMinutes: 60, url: "about:blank", timeoutMs: 60000, width: 1280, height: 720 });
const log = [];
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})();` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const tick = (ms, n = 1) => b.ev(`window.__tick(${ms}, ${n}); 1`);
    // runs the page's clock for `sec` simulated seconds, letting real time pass between slices (fetches, decoding)
    const run = async (sec, perSlice = 6, pause = 25) => { for (let t = 0; t < sec * fps; t += perSlice) { await tick(step, perSlice); await b.sleep(pause); } };
    for (const [world, boss, name] of worlds) {
        const dir = `${out}/frames/${world}`;
        mkdirSync(dir, { recursive: true });
        await b.send("Page.navigate", { url: site.url + "/#campaign" });
        await b.sleep(4000);
        for (let i = 0; i < 80 && !(await b.ev(`typeof Campaign !== "undefined" && typeof FX !== "undefined" && typeof __tick === "function"`)); i++) { await b.sleep(250); await b.ev(`typeof __tick === "function" && __tick(33, 6); 1`); }
        await run(3);
        await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 5); 1`);
        // the fight loads, the boss's introduction plays (Escape skips it): keep time moving until the race bar is up
        let ready = false;
        for (let i = 0; i < 120 && !ready; i++) {
            await run(1);
            if (i > 4 && i % 3 === 0) await b.key("Escape");
            ready = await b.ev(`!!document.querySelector(".race-bar") && !!(Game.state && Game.state.puzzle) && !document.querySelector(".boss-intro, .intro-card")`);
        }
        await run(3);
        // fill the page until the call comes up
        let called = false;
        for (let i = 0; i < 60 && !called; i++) {
            await b.ev(`typeof UltimateKit !== "undefined" && UltimateKit.fill(); 1`);
            await run(1, 3);
            called = await b.ev(`/Using the Page/.test((document.querySelector(".ult-title") || {}).textContent || "")`);
        }
        log.push({ world, boss, name, called });
        if (!called) { console.log("NO CALL", world); continue; }
        await b.ev(`window.__caption(${JSON.stringify(boss)}, ${JSON.stringify(name)}); 1`);
        // filming: one tick, one picture
        const total = Math.round(seconds * fps);
        for (let f = 1; f <= total; f++) {
            await tick(step);
            if (f % 4 === 0) await b.sleep(10);
            const r = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
            writeFileSync(`${dir}/${String(f).padStart(5, "0")}.jpg`, Buffer.from(r.result.data, "base64"));
        }
        console.log("filmed", world, total, "frames");
    }
    const exc = b.errors.filter(e => e.startsWith("EXC"));
    writeFileSync(`${out}/ultimates.json`, JSON.stringify({ fps, seconds, clips: log, exceptions: exc.slice(0, 20) }, null, 2));
    console.log(exc.length ? "EXCEPTIONS " + exc.slice(0, 3).join(" | ").slice(0, 400) : "no script exceptions");
} finally { await b.close(); site.close(); }
