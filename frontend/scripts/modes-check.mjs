// Looks at the campaign's modes in the test browser: the mode menu on a new campaign (before the hero maker), the
// Hardcore pool being asked for, a boss sheet's checkpoint panel in each mode, and a boss using its page twice.
//   node scripts/modes-check.mjs [out folder]
// Needs the game server (OLD_SITE, default 8090) and a built dist/.
import { serveNew } from "./serve-dist.mjs";
import { helpers } from "./in-page.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const [out = process.env.TEMP] = process.argv.slice(2);

const seed = campaign => {
    if (location.protocol === "about:") return;
    sessionStorage.setItem("schmoll.noticeSeen", "1");
    if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.clear(); localStorage.setItem("schmoll.fresh", "1"); localStorage.setItem("schmoll.introSeen", "1");
        localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
        localStorage.setItem("schmoll.player", JSON.stringify("modes-check-player-0000000"));
        localStorage.setItem("schmoll.campaign", JSON.stringify(campaign));
    }
    window.__urls = [];
    const f = window.fetch.bind(window);
    window.fetch = (u, ...a) => { window.__urls.push(String(u)); return f(u, ...a); };
};

const site = await serveNew();
const b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 45000 });
const say = (ok, what, more = "") => console.log((ok ? "OK   " : "FAIL ") + what + (more ? "  " + more : ""));
async function page(campaign, hash) {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(${JSON.stringify(campaign)}); addEventListener("DOMContentLoaded", ${helpers});` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
    await b.send("Page.navigate", { url: site.url + "/" + hash });
    await b.sleep(3500);
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && typeof FX !== "undefined"`)); i++) await b.sleep(250);
}
try {
    // 1. a new campaign: the mode menu comes first
    await page({ levels: {}, storySeen: true, arrived: -1 }, "#campaign");
    for (let i = 0; i < 40 && !(await b.ev(`!!document.querySelector(".mode-pick .mode-card")`)); i++) await b.sleep(500);
    const cards = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll(".mode-card")].map(c => c.querySelector("h3").textContent))`));
    say(cards.join() === "Standard,Hardcore", "mode menu has two cards", cards.join());
    say(await b.ev(`!document.querySelector(".hero-maker, .hm-root, [class*=hero-maker]")`), "hero maker is not open yet");
    await b.shot("mode-menu");
    await b.ev(`document.querySelector(".mode-card.hardcore").click(); 1`);
    await b.sleep(1500);
    say(await b.ev(`JSON.parse(localStorage.getItem("schmoll.campaign")).mode === "hardcore"`), "choosing Hardcore is saved");
    say(await b.ev(`!document.querySelector(".mode-pick")`), "the menu goes away");
    const ach = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem("schmoll.achievements") || "{}").unlocked || {})`);
    say(/md-hardcore/.test(ach), "the No Safety Net achievement", ach);
    say(await b.ev(`!!document.querySelector("[class*=hero]")`), "the hero maker follows");

    // 2. the world list, then a Hardcore level loading from the harder pool
    const worlds = JSON.parse(await b.ev(`fetch("/api/campaign/map").then(r => r.json()).then(m => JSON.stringify((m.sections || m).map(s => ({ world: s.world, secret: !!s.secret, remix: s.remix || null }))))`));
    const idx = w => worlds.findIndex(x => x.world === w);
    const set = async obj => { await b.ev(`localStorage.setItem("schmoll.campaign", ${JSON.stringify(JSON.stringify(obj))}); 1`); };
    const reload = async hash => {
        await b.send("Page.navigate", { url: site.url + "/" + hash });
        await b.sleep(1500);
        await b.send("Page.reload");
        await b.sleep(3500);
        for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && typeof FX !== "undefined"`)); i++) await b.sleep(250);
    };
    const base = { levels: {}, storySeen: true, arrived: 30, betaUnlock: true, hero: {}, coins: 500 };
    await set({ ...base, mode: "hardcore" });
    await reload("#campaign");
    await b.ev(`window.__urls = []; Campaign.ready(); Campaign.play("garden", 2); 1`);
    for (let i = 0; i < 60 && !(await b.ev(`!!(Game.state && Game.state.puzzle)`)); i++) await b.sleep(500);
    const urls = JSON.parse(await b.ev(`JSON.stringify(window.__urls.filter(u => u.includes("/api/campaign?")))`));
    say(urls.some(u => u.includes("mode=hardcore")), "a Hardcore level asks for the hard pool", urls.join(" "));
    const solved = await b.ev(`Game.state.puzzle.solution.join("|")`);
    const url = urls.find(u => u.includes("level=2") && !u.includes("boss=true")) || urls[0];
    const hard = await b.ev(`fetch(${JSON.stringify(url)}).then(r => r.json()).then(p => p.solution.join("|"))`);
    const normal = await b.ev(`fetch(${JSON.stringify(url.replace("&mode=hardcore", ""))}).then(r => r.json()).then(p => p.solution.join("|"))`);
    say(solved === hard, "the board on screen is the hard pool's");
    say(hard !== normal, "and it is not the normal pool's for that slot");

    // 3. Standard: a boss's checkpoint panel
    const snow = idx("snow");
    await set({ ...base, mode: "standard", section: snow, sel: 5, checkpoints: { "snow-5": { key: "snow-5", phase: 2, seed: "1", words: ["across1", "down2"] } } });
    await reload("#campaign");
    for (let i = 0; i < 40 && !(await b.ev(`!!document.querySelector(".cp-panel")`)); i++) await b.sleep(500);
    const panel = await b.ev(`document.querySelector(".cp-panel") ? document.querySelector(".cp-panel").textContent : ""`);
    say(/Checkpoint . Phase 2 of 2/.test(panel) && /2 right words kept/.test(panel) && /Restart From Checkpoint/.test(panel), "the checkpoint panel", panel);
    await b.shot("checkpoint-panel");
    await b.ev(`[...document.querySelectorAll(".cp-actions button")].find(x => x.textContent === "Start Over").click(); 1`);
    await b.sleep(800);
    say(await b.ev(`/No Checkpoint Yet/.test(document.querySelector(".cp-panel").textContent) && !JSON.parse(localStorage.getItem("schmoll.campaign")).checkpoints["snow-5"]`), "Start Over clears that boss's checkpoint");
    await set({ ...base, mode: "hardcore", section: snow, sel: 5 });
    await reload("#campaign");
    for (let i = 0; i < 40 && !(await b.ev(`!!document.querySelector(".cp-none, .cp-panel")`)); i++) await b.sleep(500);
    say(await b.ev(`/no saves/i.test((document.querySelector(".cp-none") || {}).textContent || "")`), "Hardcore's sheet says it has no saves");

    // 4. Reset Campaign once everything is cleared; the cosmetics and the account stay
    const done = {};
    for (const w of worlds) if (!w.secret) for (let l = 1; l <= 5; l++) done[w.world + "-" + l] = { stars: 3, seconds: 60 };
    await set({ ...base, mode: "standard", levels: done, section: 0, sel: 1, modesDone: { standard: true } });
    await b.ev(`localStorage.setItem("schmoll.rewards", JSON.stringify({ owned: ["keep-me"] })); localStorage.setItem("schmoll.achievements", JSON.stringify({ unlocked: { first: "2026-12-01" }, counts: {}, worlds: {} })); 1`);
    await reload("#campaign");
    await b.ev(`Campaign.ready(); Campaign.openShop("items"); 1`);
    await b.sleep(2500);
    await b.ev(`[...document.querySelectorAll(".eb-tabs button")].find(x => /pages/i.test(x.textContent)).click(); 1`);
    await b.sleep(1200);
    say(await b.ev(`!![...document.querySelectorAll(".eb-quiet")].find(x => /Reset Campaign/.test(x.textContent))`), "Reset Campaign is offered once everything is cleared");
    await b.ev(`[...document.querySelectorAll(".eb-quiet")].find(x => /Reset Campaign/.test(x.textContent)).click(); 1`);
    await b.sleep(900);
    await b.shot("reset-confirm");
    await b.ev(`[...document.querySelectorAll("button")].filter(x => x.offsetParent).find(x => x.textContent.trim() === "Reset").click(); 1`);
    await b.sleep(5000);
    for (let i = 0; i < 40 && !(await b.ev(`!!document.querySelector(".mode-pick .mode-card")`)); i++) await b.sleep(500);
    say(await b.ev(`!!document.querySelector(".mode-pick .mode-card")`), "after a reset the mode menu comes again");
    const after = JSON.parse(await b.ev(`JSON.stringify({ c: JSON.parse(localStorage.getItem("schmoll.campaign")), r: localStorage.getItem("schmoll.rewards"), a: localStorage.getItem("schmoll.achievements"), p: localStorage.getItem("schmoll.player") })`));
    say(Object.keys(after.c.levels || {}).length === 0 && after.c.resets === 1 && after.c.hero && !after.c.mode, "levels and mode are cleared, the hero kept", JSON.stringify(after.c).slice(0, 160));
    say(/keep-me/.test(after.r) && /modes-check-player/.test(after.p), "rewards and the account stay");
    say(/md-reset/.test(after.a) && /first/.test(after.a), "New Chapter unlocked, earlier achievements stay");

    // 5. a boss using its page more than once in one fight
    await set({ ...base, mode: "standard", section: snow, sel: 5 });
    await reload("#campaign");
    await b.ev(`Campaign.ready(); Campaign.play("snow", 5); 1`);
    for (let i = 0; i < 80 && !(await b.ev(`!!document.querySelector(".race-bar")`)); i++) await b.sleep(500);
    for (let i = 0; i < 10; i++) { await b.key("Escape"); await b.sleep(700); }
    for (let i = 0; i < 40 && !(await b.ev(`typeof UltimateKit !== "undefined"`)); i++) await b.sleep(500);
    const titles = [];
    for (let round = 1; round <= 2; round++) {
        await b.ev(`UltimateKit.fill(); 1`);
        let t = "";
        for (let i = 0; i < 20 && !/Using the Page/.test(t); i++) { await b.sleep(500); t = await b.ev(`(document.querySelector(".ult-title") || {}).textContent || ""`); }
        titles.push(t);
        await b.shot("ultimate-" + round);
        await b.sleep(34000);                       // the call, the writing, the effect, and the blank page after it
    }
    say(titles.length === 2 && !/Again/.test(titles[0]) && /Again/.test(titles[1]), "the second page is announced as Again", titles.map(x => x.slice(0, 60)).join(" | "));
    const exc = b.errors.filter(e => e.startsWith("EXC"));
    say(!exc.length, "no script errors", exc.slice(0, 3).join(" | ").slice(0, 300));
} catch (e) { say(false, "script error", String(e && e.stack || e)); }
finally { await b.close(); site.close(); }
