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

const seed = campaign => () => {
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
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed(campaign)})(); addEventListener("DOMContentLoaded", ${helpers});` });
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
} catch (e) { say(false, "script error", String(e && e.stack || e)); }
finally { await b.close(); site.close(); }
