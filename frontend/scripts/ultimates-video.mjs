// Films every boss ultimate (all 16) in ONE test-browser session, in real time through the DevTools screencast
// (each frame keeps its timestamp). Writes <out>/frames/<world>/00001.jpg ... and frames.txt for ffmpeg.
// (Pausing and stepping CSS animations by hand left a flash stuck over the whole screen, so nothing is faked.)
//   node scripts/ultimates-video.mjs <out folder> [seconds=27] [world ...]
// then ultimates-video.py (next to it) turns the frames into showreel/ultimates.mp4 and its contents list.
// Needs the game server (OLD_SITE, default 8090) and a built dist/. Keep the machine quiet while it records.
import { serveNew } from "./serve-dist.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP, secArg = "27", ...only] = process.argv.slice(2);
const seconds = +secArg;
const ALL = [["snow", "The Yeti", "Glacier"], ["rain", "Thunderhead", "Eye of the Page"], ["sky", "Sir Squall", "Scattered Leaves"], ["desert", "The Sphinx", "The Buried Half"],
    ["carnival", "The Ringmaster", "Under the Big Top"], ["arcade", "Glitch", "Continue?"], ["library", "The Phantom Librarian", "Overdue"], ["robot", "Mega Unit X", "Production Line"],
    ["volcano", "The Magma Wyrm", "Eruption"], ["space", "The Void", "Unwritten"], ["rift", "The Cursed Angel", "Seven Seals"], ["hollow", "The Giant Squirrel", "Burrows"],
    ["atlantis", "Poseidon", "The King's Court"], ["dunes", "The Sandworm", "Swallowed Whole"], ["cave", "The Lava Beast", "Cast in Iron"], ["overdrive", "Supercharged Glitch", "Fork Bomb"]];
const worlds = only.length ? ALL.filter(w => only.includes(w[0])) : ALL;

// installed before the page's own scripts
const seed = () => {
    if (location.protocol === "about:") return;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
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
    let frames = [], into = null;
    b.on("Page.screencastFrame", p => {
        b.send("Page.screencastFrameAck", { sessionId: p.sessionId }).catch(() => {});
        if (!into) return;
        const name = String(frames.length + 1).padStart(5, "0") + ".jpg";
        writeFileSync(`${into}/${name}`, Buffer.from(p.data, "base64"));
        frames.push([name, p.metadata.timestamp]);
    });
    const run = async (sec) => { await b.sleep(sec * 1000); };
    for (const [world, boss, name] of worlds) {
        const dir = `${out}/frames/${world}`;
        mkdirSync(dir, { recursive: true });
        await b.send("Page.navigate", { url: site.url + "/#campaign" });
        await b.sleep(4000);
        for (let i = 0; i < 80 && !(await b.ev(`typeof Campaign !== "undefined" && typeof FX !== "undefined" `)); i++) { await b.sleep(250); }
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
            await run(1);
            called = await b.ev(`/Using the Page/.test((document.querySelector(".ult-title") || {}).textContent || "")`);
        }
        log.push({ world, boss, name, called });
        if (!called) { console.log("NO CALL", world); continue; }
        await b.ev(`window.__caption(${JSON.stringify(boss)}, ${JSON.stringify(name)}); 1`);
        frames = []; into = dir;
        await b.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
        await b.sleep(seconds * 1000);
        await b.send("Page.stopScreencast");
        into = null;
        // each frame lasts until the next one arrived (a still screen sends none)
        const list = frames.map(([f, at], i) => `file '${f}'\nduration ${Math.max(.001, (i + 1 < frames.length ? frames[i + 1][1] : frames[0][1] + seconds) - at).toFixed(4)}`);
        if (frames.length) writeFileSync(`${dir}/frames.txt`, list.concat(`file '${frames.at(-1)[0]}'`).join("\n") + "\n");
        console.log(world, frames.length, "frames");
    }
    const exc = b.errors.filter(e => e.startsWith("EXC"));
    writeFileSync(`${out}/ultimates.json`, JSON.stringify({ seconds, clips: log, exceptions: exc.slice(0, 20) }, null, 2));
    console.log(exc.length ? "EXCEPTIONS " + exc.slice(0, 3).join(" | ").slice(0, 400) : "no script exceptions");
} finally { await b.close(); site.close(); }
