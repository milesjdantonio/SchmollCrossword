// Compares the new build with the old site, screen by screen, in a hidden test browser.
//   1. the game server on localhost:8090 (it serves the old site)     2. npm run build     3. node scripts/parity.mjs <out>
// The built dist/ is served from here with the headers it would be deployed with; /api, /r and /audio go to the game
// server. For each screen both sites' markup is compared and a picture of each is saved in <out>.
// Needs the local test-browser helper (tools/browser-test, not in git).
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const dist = join(repo, "frontend", "dist");
const OLD = process.env.OLD_SITE || "http://localhost:8090";
const out = process.argv[2];
if (!out) throw new Error("say where the pictures go: node scripts/parity.mjs <folder>");
const only = process.argv.slice(3);

const { launch } = await import(new URL("../../tools/browser-test/cdp.mjs", import.meta.url).href);

// ---- the new build, served as it would be deployed ----
const csp = readFileSync(join(repo, "render.yaml"), "utf8").match(/Content-Security-Policy\s*\r?\n\s*value:\s*"([^"]+)"/)[1];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
    ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".mp3": "audio/mpeg",
    ".webmanifest": "application/manifest+json", ".riv": "application/octet-stream", ".wasm": "application/wasm" };
const missing = new Set();

const server = createServer((req, res) => {
    const path = decodeURIComponent(req.url.split("?")[0]);
    if (/^\/(api|r|audio)\//.test(path)) {
        const target = new URL(req.url, OLD);
        const pass = request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, answer => {
            res.writeHead(answer.statusCode, answer.headers);
            answer.pipe(res);
        });
        pass.on("error", () => { res.writeHead(502); res.end(); });
        req.pipe(pass);
        return;
    }
    let file = join(dist, normalize(path));
    if (path === "/") file = join(dist, "index.html");
    if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) {
        missing.add(path);
        res.writeHead(404);
        res.end();
        return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream",
        "Content-Security-Policy": csp, "X-Content-Type-Options": "nosniff" });
    createReadStream(file).pipe(res);
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const NEW = `http://localhost:${server.address().port}`;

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
    set("player", '"parity-test-player-0000000000"');
    set("leaderboard", { name: "Pat T.", joined: true });
    const scores = {};
    for (const [day, kind, points, seconds] of [[20261120, "easy", 190, 65], [20261121, "medium", 240, 130], [20261122, "hard", 270, 260],
        [20261123, "easy", 200, 55], [20261124, "challenge", 380, 400], [20261125, "boss", 300, 90]]) {
        scores[`${day}-${kind}`] = { points, seconds, checked: 0, revealed: 0 };
    }
    set("dailyScores", scores);
    set("friends", [{ code: "ABCDEFGH", name: "Sam R." }]);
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
    // the update notice (the only run that leaves it unseen)
    ["notice", "?parity=notice", "#intro"],
    ["home-quests", "", "#home-quests"],
    // (scores to compare have to be posted to the game server first)
    ["home-leaderboard", "", "#home-leaderboard"],
    ...[[2, "week"], [3, "puzzle"]].map(([n, board]) => [`board-${board}`, "#stats", "#stats-view",
        click(`[data-tab="leaderboard"]`) + `;setTimeout(() => document.querySelector(".lb-switch button:nth-child(${n})")?.click(), 700)`]),
    ["archive", "#archive", "#archive-view"],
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
                const markup = await b.ev(outline(selector));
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
for (const site of ["old", "new"]) console.log(`\nerrors on the ${site} site: ${problems[site].size}\n` + [...problems[site]].slice(0, 20).join("\n"));
if (missing.size) console.log("\nfiles the new build didn't have:\n" + [...missing].slice(0, 20).join("\n"));
process.exit(differ ? 1 : 0);
