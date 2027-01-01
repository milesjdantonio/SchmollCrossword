// Boots the built site (dist/) without a browser: every script the page links, in page order, in jsdom, then each
// screen in turn. It catches what building can't: a name that's missing, a script that throws, a screen that draws
// nothing. It does NOT check looks, layout, canvas drawing or sound. Run after `npm run build`.
import { JSDOM, VirtualConsole } from "jsdom";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const HERE = dirname(fileURLToPath(import.meta.url));
const dist = resolve(HERE, "..", process.argv[2] ?? "dist");
if (!existsSync(join(dist, "index.html"))) throw new Error("build first (npm run build)");
const html = readFileSync(join(dist, "index.html"), "utf8");

const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", e => { if (!/Not implemented/.test(e.message)) errors.push(e.message + (e.detail?.stack ? "\n" + e.detail.stack : "")); });
virtualConsole.on("error", (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(" ")));

const dom = new JSDOM(html, { url: "https://schmollcrossword.test/", pretendToBeVisual: true, runScripts: "outside-only", virtualConsole });
const { window } = dom;
const context = dom.getInternalVMContext();

// ---- what jsdom lacks ----
const anything = () => new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : k === "width" ? 10 : k === "data" ? new Uint8ClampedArray(4) : anything(),
    apply: () => anything(),
    construct: () => anything(),
    set: () => true,
});
window.HTMLCanvasElement.prototype.getContext = () => anything();
window.HTMLCanvasElement.prototype.toDataURL = () => "data:,";
window.matchMedia = query => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {} });
window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
window.Path2D = class { moveTo() {} lineTo() {} arc() {} closePath() {} };
window.Worker = class { postMessage() {} terminate() {} addEventListener() {} };
window.Element.prototype.scrollIntoView = () => {};
window.Element.prototype.animate = () => ({ cancel() {}, finish() {}, addEventListener() {}, finished: Promise.resolve() });
window.scrollTo = () => {};
window.document.adoptedStyleSheets ??= [];
if (window.CSSStyleSheet) window.CSSStyleSheet.prototype.replaceSync ??= () => {};
window.CSS = { supports: () => false, escape: s => s };
window.document.fonts = { addEventListener() {}, ready: Promise.resolve(), load: async () => [] };
window.addEventListener("error", e => errors.push(e.error?.stack ?? e.message));
window.addEventListener("unhandledrejection", e => errors.push(e.reason?.stack ?? String(e.reason)));
process.on("unhandledRejection", e => errors.push("unhandled: " + (e?.stack ?? e)));

// ---- the API, from fixed data (never the live server: a daily could cost money) ----
const days = { days: [{ date: "2026-11-29", kinds: ["easy", "medium", "hard", "challenge"] }] };
window.fetch = async url => {
    const path = String(url);
    const body = path.startsWith("/api/archive/days") ? days : null;
    return { ok: !!body, status: body ? 200 : 404, headers: new window.Headers(), json: async () => body ?? {}, text: async () => JSON.stringify(body ?? {}) };
};

// ---- the page's scripts, in the order a browser would run them ----
const sources = [...html.matchAll(/<script (?:type="module" |defer )?src="([^"]+)"/g)].map(m => m[1]);
for (const src of sources) {
    try {
        new vm.Script(readFileSync(join(dist, src), "utf8"), { filename: src }).runInContext(context);
    } catch (err) {
        errors.push(`${src}: ${err.stack}`);
    }
}
window.document.dispatchEvent(new window.Event("DOMContentLoaded"));
window.dispatchEvent(new window.Event("load"));
if (window.document.getElementById("not-loaded")) errors.push("the page says the game did not load");      // (boot.js)

const wait = ms => new Promise(r => setTimeout(r, ms));
const $ = s => window.document.querySelector(s);
const checks = [
    ["", "#home-view", () => $("#greeting").textContent && $("#home-quests .qx-day-list li")],
    ["#settings", "#settings-view", () => $("#world-cards").children.length && $("#settings-account").childNodes.length],
    ["#stats", "#stats-view", () => $("#stats-view .st-tabs")],
    ["#leaderboard", "#leaderboard-view", () => $("#leaderboard-view .st-tabs") && $("#leaderboard-view .leaderboard-card")],
    ["#archive", "#archive-view", () => $("#arc-chips .arc-chip") && $("#arc-cal [data-date]")],
    ["#account", "#account-view", () => $("#account-card").childNodes.length],
    ["#builder", "#make-view", () => $("#maker").childNodes.length],
    ["", "#home-view", () => true],
    ["#archive", "#archive-view", () => $("#arc-chips .arc-chip")],
];

await wait(300);
for (const [hash, view, drawn] of checks) {
    window.location.hash = hash;
    await wait(150);
    if ($(view).hidden) errors.push(`${hash || "home"}: ${view} stayed hidden`);
    else if (!drawn()) errors.push(`${hash || "home"}: nothing was drawn`);
}

// Settings > Help & Legal: each page opens over the screen
window.location.hash = "#settings";
await wait(150);
for (const doc of ["faq", "privacy", "terms", "changelog"]) {
    const button = $(`[data-open="${doc}"]`);
    if (!button) { errors.push(`settings: no button for ${doc}`); continue; }
    button.click();
    await wait(50);
    if (!$(".lg-modal .lg-body")?.children.length) errors.push(`${doc}: the page didn't open`);
}

console.log(`${sources.length} scripts, ${checks.length} screen visits`);
if (errors.length) {
    console.error([...new Set(errors)].slice(0, 15).join("\n---\n"));
    process.exit(1);
}
console.log("smoke ok");
process.exit(0);
