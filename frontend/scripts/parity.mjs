// Compares the new build with the old site, screen by screen, in a hidden test browser.
//   1. the game server on localhost:8090 (it serves the old site)     2. npm run build     3. node scripts/parity.mjs <out>
// The built dist/ is served from here with the headers it would be deployed with; /api, /r and /audio go to the game
// server. For each screen both sites' markup is compared and a picture of each is saved in <out>.
// Needs the local test-browser helper (tools/browser-test, not in git).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { OLD, missing, serveNew } from "./serve-dist.mjs";

const out = process.argv[2];
if (!out) throw new Error("say where the pictures go: node scripts/parity.mjs <folder>");
const only = process.argv.slice(3);

const { launch } = await import(new URL("../../tools/browser-test/cdp.mjs", import.meta.url).href);

const server = await serveNew();
const NEW = server.url;

// ---- the same browser data on both, in place before any script runs ----
const seed = () => {
    if (location.protocol === "about:") return;      // the blank page between screens has no storage
    const set = (key, value) => localStorage.setItem("schmoll." + key, typeof value === "string" ? value : JSON.stringify(value));
    if (!location.search.includes("parity=notice")) sessionStorage.setItem("schmoll.noticeSeen", "1");   // or the Under Development page covers everything
    else sessionStorage.removeItem("schmoll.noticeSeen");
    localStorage.removeItem("schmoll.settings");
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    set("fresh", "1");
    set("introSeen", "1");
    set("player", JSON.stringify("parity-test-player-0000000000"));
    set("leaderboard", { name: "Pat T.", joined: true });
    const scores = {};
    for (const [day, kind, points, seconds] of [[20261120, "easy", 190, 65], [20261121, "medium", 240, 130], [20261122, "hard", 270, 260],
        [20261123, "easy", 200, 55], [20261124, "challenge", 380, 400], [20261125, "boss", 300, 90]]) {
        scores[`${day}-${kind}`] = { points, seconds, checked: 0, revealed: 0 };
    }
    set("dailyScores", scores);
    // a campaign already under way, so it opens straight onto the stage (no story or hero maker first)
    set("campaign", { levels: { "paper-1": { stars: 3, seconds: 80 }, "paper-2": { stars: 2, seconds: 120 } }, section: 0, sel: 3, coins: 240, storySeen: true, arrived: 0, hero: {}, heroAt: { si: 0, level: 3 } });
    set("friends", [{ code: "ABCDEFGH", name: "Sam R." }]);
    // something worn, so the account card, Stats and the Collection draw a companion icon and a boss banner
    set("rewards", { owned: ["icon-mate-garden", "banner-boss-volcano"], icon: "icon-mate-garden", banner: "banner-boss-volcano" });
};

// ---- the screens that have been moved: what to open, and which part to compare ----
const click = selector => `document.querySelector(${JSON.stringify(selector)})?.click()`;
const SCREENS = [
    ["home", "", "#home-view"],
    ["settings", "#settings", "#settings-view"],
    ["menu-world", "", "#world-pop", click("#world-toggle")],
    ["menu-sound", "", "#sound-pop", click("#sound-toggle")],
    ["menu-me", "", "#me-pop", click("#me-more")],
    ["top-bar", "#settings", ".top-bar"],
    // controls used: the same clicks on both, then the same part compared
    ["used-world", "#settings", "#settings-view", click('#world-cards [data-wid="garden"]')],
    ["used-bar", "#settings", ".top-bar", click('#world-cards [data-wid="garden"]')],
    ["used-mute", "#settings", "#sound-controls", click("#sound-controls [data-smute]")],
    ["used-key", "#settings", "#key-binds", click('#key-binds [data-action="next"]') + `; dispatchEvent(new KeyboardEvent("keydown", { key: "." }))`],
    ["used-zoom", "#settings", "#settings-view", `{ const z = document.querySelector('[name="zoom"]'); z.value = 80; z.dispatchEvent(new Event("input", { bubbles: true })); z.dispatchEvent(new Event("change", { bubbles: true })); }`],
    ["used-tab", "", "#stats-view", `location.hash = "#stats"`],
    // the campaign: its stage, and each tab of the Everbook
    ["stage", "#campaign", "#campaign-view"],
    // the island itself, painted in a worker (isle-paint.js)
    ["stage-island", "#campaign", "#campaign-view", `[...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Go to the Island")?.click()`],
    ...[0, 1, 2, 3, 4, 5, 6].map(n => [`everbook-${n}`, "#campaign", ".eb-book",
        `document.querySelector("#cm-book").click(); setTimeout(() => document.querySelectorAll(".eb-tabs button")[${n}]?.click(), 700)`]),
    // the Collection: its icons and its banners
    ...[["icons", 0], ["banners", 1]].map(([what, n]) => [`collection-${what}`, "", ".coll-card",
        click("#me-more") + "; " + click("#me-collection") + `; document.querySelectorAll(".coll-tabs button")[${n}]?.click()`]),
    // Settings after each kind of control, and while a shortcut waits for its key
    ["set-choices", "#settings", "#settings-view", ['[name="theme"][value="dark"]', '[name="effects"][value="lite"]', '[name="textSize"][value="larger"]', '[name="difficulty"][value="hard"]', '[name="mistakes"]', '[name="showTimer"]', '[name="intro"]'].map(click).join("; ")],
    ["set-binding", "#settings", "#settings-view", click('#key-binds [data-action="switch"]')],
    ["set-taken-key", "#settings", ".keys-card", click('#key-binds [data-action="next"]') + `; dispatchEvent(new KeyboardEvent("keydown", { key: "a" }))`],
    // Home with some of today's dailies done (saved, then drawn again by leaving and coming back), and its date line
    ["home-today", "", "#home-view", `{ const d = new Date(), day = "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
        const scores = JSON.parse(localStorage.getItem("schmoll.dailyScores") || "{}");
        scores[day + "-easy"] = { points: 190, seconds: 65, checked: 0, revealed: 0 };
        scores[day + "-hard"] = { points: 0, seconds: 90, checked: 0, revealed: 5, surrendered: true };
        localStorage.setItem("schmoll.dailyScores", JSON.stringify(scores));
        location.hash = "#settings"; setTimeout(() => { location.hash = ""; }, 700); }`],
    // the rest of the Collection: every other tab, its two filters and a letter colour
    ...[["colours", 2], ["fonts", 3], ["effects", 4], ["trails", 5], ["highlights", 6]].map(([what, n]) => [`collection-${what}`, "", ".coll-card",
        click("#me-more") + "; " + click("#me-collection") + `; document.querySelectorAll(".coll-tabs button")[${n}]?.click()`]),
    ["collection-owned", "", ".coll-card", click("#me-more") + "; " + click("#me-collection") + "; " + click(".coll-chip:last-child")],
    ["collection-rarity", "", ".coll-card", click("#me-more") + "; " + click("#me-collection") + "; " + click(".coll-rarity:nth-child(3)")],
    ["collection-ink", "", ".coll-card", click("#me-more") + "; " + click("#me-collection") + `; document.querySelectorAll(".coll-tabs button")[6]?.click(); ` + click(".ink-swatch:nth-of-type(3)")],
    // the update notice (the only run that leaves it unseen)
    ["notice", "?parity=notice", "#intro"],
    ["home-quests", "", "#home-quests"],
    // (scores to compare have to be posted to the game server first)
    ["home-leaderboard", "", "#home-leaderboard"],
    ...[[2, "week"], [3, "puzzle"]].map(([n, board]) => [`board-${board}`, "#stats", "#stats-view",
        click(`[data-tab="leaderboard"]`) + `;setTimeout(() => document.querySelector(".lb-switch button:nth-child(${n})")?.click(), 700)`]),
    ["archive", "#archive", "#archive-view"],
    // with the recent days' easy puzzles solved, so a solved day's button is compared too
    ["archive-solved", "#archive", "#archive-view", `{ const scores = JSON.parse(localStorage.getItem("schmoll.dailyScores") || "{}");
        for (let back = 1; back <= 60; back++) { const d = new Date(Date.now() - back * 86400000);
            scores["" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-easy"] = { points: 190, seconds: 65, checked: 0, revealed: 0 }; }
        localStorage.setItem("schmoll.dailyScores", JSON.stringify(scores));
        location.hash = "#settings"; setTimeout(() => { location.hash = "#archive"; }, 700); }`],
    ["stats-overview", "#stats", "#stats-view"],
    ...["times", "history", "achievements", "campaign", "leaderboard", "friends"].map(tab =>
        [`stats-${tab}`, "#stats", "#stats-view", click(`[data-tab="${tab}"]`)]),
    ["account", "#account", "#account-view"],
    ["builder", "#builder", "#make-view"],
    ...["faq", "privacy", "terms", "changelog"].map(doc => [`legal-${doc}`, "#settings", ".lg-modal", click(`[data-open="${doc}"]`)]),
    // How to Play, opened from the ? (with reduced motion it opens paused, on the first frame)
    ["howto-normal", "", ".howto-page", click("#howto-btn")],
    ["howto-boss", "", ".howto-page", click("#howto-btn") + `;setTimeout(() => document.querySelectorAll(".howto-page .shop-tab")[1]?.click(), 700)`],
    // the roll only: the world behind it is picked at random
    // (scrolled down, or the picture shows only the space above the roll)
    ["credits", "#settings", ".cr-roll", click(`[data-open="credits"]`) + `;setTimeout(() => { document.querySelector(".cr-scroll").scrollTop = 1100 }, 900)`],
    // the story is a script of its own, fetched when wanted: this also shows it arrives under the site's rules
    ["story-book", "", ".lx-modal", `U.need("story").then(() => Story.openBook(${JSON.stringify(
        ["paper", "garden", "squirrel", "candy", "ocean"].map((world, i) => ({ world, name: world, holder: world, boss: "Boss " + i, color: "#8855aa", won: i < 2 })))}))`],
    // the arrival and theft scenes, scripts of their own: held on screen (with reduced motion, their last picture)
    ...[["travel", `Travel.arrive(held, "paper", "garden", look)`], ["theft", `Heist.play(held, "hollow", "squirrel", look)`]].map(([what, run]) =>
        [`scene-${what}`, "", ".tv-stage", `U.need("travel").then(() => U.need("heist")).then(() => { const look = Hero.fix({ name: "Pat" }),
            held = { skipped: false, wait: () => new Promise(() => {}), cleanup() {}, later() {} }; void ${run}; })`]),
    // the hero maker (not waited on: it only answers once it's closed), with parts drawn locked and unlocked
    ["hero-maker", "", ".hero-maker", `void Hero.maker({ look: { name: "Pat", body: 1, top: 6, outfit: 2, item: 3 }, beaten: ["paper", "garden"] })`],
    ["hero-fruit", "", ".hero-maker", `void Hero.maker({ look: { name: "Pat", body: 6, top: 21, outfit: 14, item: 15, face: 3 }, first: true })`],
    // AFK on: the root class and the button, copied somewhere they can be compared
    ["afk", "", "#probe", click("#afk-btn") + `; document.body.insertAdjacentHTML("beforeend", '<div id="probe"><i>' + document.documentElement.classList.contains("afk") + "</i>" + document.querySelector("#afk-btn").outerHTML + "</div>")`],
    // a friend's challenge: the strip over the puzzle, and the card for one already solved
    ["challenge-strip", "", ".ch-strip", `Challenge.accept("2026-11-29", "easy", "125.0.0"); Game.playPast("2026-11-29", "easy")`],
    ["challenge-card", "", ".share-modal", `Challenge.accept("2026-11-20", "easy", "125.0.0"); Challenge.opened("2026-11-20", "easy")`],
    ["admin", "admin.html", "main"],
];
const SIZES = [["wide", 1366, 860, false], ["phone", 390, 667, true]];

/** The markup in one standard shape: attributes in order, empty ones and spare whitespace dropped. */
const outline = selector => `(() => {
    const lines = [];
    const walk = (node, depth) => {
        if (node.nodeType === 3) { const t = node.textContent.replace(/\\s+/g, " ").trim(); if (t) lines.push("  ".repeat(depth) + '"' + t + '"'); return; }
        if (node.nodeType !== 1 || node.tagName === "TEMPLATE") return;
        const attrs = [...node.attributes].filter(a => !((a.name === "class" || a.name === "style" || a.name === "value") && !a.value.trim()))
            .map(a => a.name + "=" + (a.name === "style" ? a.value.replace(/\\s|;$/g, "") : a.value));
        // what a form field shows is its state, however it was set
        if (node.tagName === "INPUT" || node.tagName === "TEXTAREA" || node.tagName === "SELECT") {
            for (let i = attrs.length - 1; i >= 0; i--) if (/^(value|checked)=/.test(attrs[i])) attrs.splice(i, 1);
            if (node.type === "checkbox" || node.type === "radio") attrs.push("is-checked=" + node.checked);
            else attrs.push("shows=" + node.value);
        }
        attrs.sort();
        lines.push("  ".repeat(depth) + node.tagName.toLowerCase() + (attrs.length ? " " + attrs.join(" ") : ""));
        node.normalize();
        for (const child of node.childNodes) walk(child, depth + 1);
    };
    const root = document.querySelector(${JSON.stringify(selector)});
    if (!root) return null;
    walk(root, 0);
    // countdowns move on between the two runs
    return lines.join("\\n").replace(/[0-9]+h [0-9]+m|[0-9]+d [0-9]+h/g, "(time left)").replace(/[(]time left[)] [0-9]+s/g, "(time left)");
})()`;

// the first load of a site is slow: wait until the page has run and drawn
async function settled(b, selector) {
    for (let i = 0; i < 30; i++) {
        await b.sleep(300);
        if (await b.ev(`document.readyState === "complete" && !!document.querySelector(${JSON.stringify(selector)})?.firstElementChild`)) break;
    }
    await b.sleep(1000);
    // pictures painted a few at a time (the world previews): wait until no more arrive
    let painted = -1;
    for (let i = 0; i < 20; i++) {
        const now = await b.ev(`document.querySelectorAll("canvas.wc-preview[height]").length`);
        if (now === painted) break;
        painted = now;
        await b.sleep(1500);
    }
    return painted;
}

const results = [];
const problems = { old: new Set(), new: new Set() };

for (const [site, base] of [["old", OLD], ["new", NEW]]) {
    const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
    try {
        await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})()` });
        await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
        for (const [size, width, height, mobile] of SIZES) {
            await b.viewport(width, height, mobile);
            for (const [name, hash, selector, act] of SCREENS) {
                if (only.length && !only.some(o => name.startsWith(o))) continue;
                // a fresh load each time, so one screen can't leave anything behind for the next
                await b.send("Page.navigate", { url: "about:blank" });
                await b.send("Page.navigate", { url: `${base}/${hash}` });
                await settled(b, act ? "body" : selector);
                if (act) { await b.ev(act); await settled(b, selector); }
                let markup = await b.ev(outline(selector));
                // the old Account page builds your look twice as it opens, the new one once: only the picture's id counter differs
                if (markup && name === "account") markup = markup.replace(/bz[0-9]+-/g, "bz-");
                // Home readies the campaign when idle, so how many boss pictures were drawn before these screens is a matter of timing
                if (markup && (name === "story-book" || name === "collection-icons" || name === "used-tab")) markup = markup.replace(/bz[0-9]+-/g, "bz-");
                // the hero pictures are numbered too, by how many were drawn before
                if (markup && (name === "scene-travel" || name === "used-tab" || name.startsWith("hero-"))) markup = markup.replace(/hero[0-9]+/g, "hero");
                // a held scene keeps its last landing's jolt: the camera sits a few random pixels off
                if (markup && name.startsWith("scene-")) markup = markup.replace(/(data-k=cam .*) translate\([^)]*\)$/m, "$1 translate(shaken)");
                await b.shot(`${name}-${size}-${site}`);
                results.push({ name, size, site, markup: markup ?? null });
                console.log(`  ${site} ${size} ${name}` + (name === "settings" ? `: ${await b.ev('document.querySelectorAll("canvas.wc-preview[height]").length')} previews painted` : ""));
                for (const e of b.errors.splice(0)) problems[site].add(`${name}: ${e.slice(0, 300)}`);
            }
        }
    } finally {
        b.close();
    }
}
server.close();

let differ = 0, compared = 0;
for (const a of results.filter(r => r.site === "old")) {
    const b = results.find(r => r.site === "new" && r.name === a.name && r.size === a.size);
    compared++;
    if (a.markup !== null && a.markup === b.markup) continue;
    differ++;
    writeFileSync(join(out, `${a.name}-${a.size}-old.txt`), a.markup ?? "(not found)");
    writeFileSync(join(out, `${a.name}-${a.size}-new.txt`), b.markup ?? "(not found)");
    const x = (a.markup ?? "").split("\n"), y = (b.markup ?? "").split("\n");
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    console.log(`DIFFERS ${a.name} (${a.size}), line ${i + 1} of ${x.length}/${y.length}\n   old: ${(x[i] ?? "(end)").slice(0, 200)}\n   new: ${(y[i] ?? "(end)").slice(0, 200)}`);
}
console.log(`\n${compared} screen sizes compared, ${differ} differ`);
// today's dailies answer 503 on a test server with no API key: counted, and everything else listed
for (const site of ["old", "new"]) {
    const all = [...problems[site]], other = all.filter(p => !p.includes("status of 503"));
    console.log(`\n${site} site: ${all.length - other.length} expected 503s, ${other.length} other errors`);
    if (other.length) console.log(other.map(p => p.replace(/localhost:[0-9]+/, "site").replace(/[(](Bad Request)?[)]/, "")).sort().join("\n"));
}
if (missing.size) console.log("\nfiles the new build didn't have:\n" + [...missing].slice(0, 20).join("\n"));
process.exit(differ ? 1 : 0);
