import { writeFileSync } from "node:fs";
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2]; const only = process.argv.slice(3);
const click = s => `document.querySelector(${JSON.stringify(s)})?.click()`;
const seed = () => {
  if (location.protocol === "about:") return;
  const set = (k, v) => localStorage.setItem("schmoll." + k, typeof v === "string" ? v : JSON.stringify(v));
  sessionStorage.setItem("schmoll.noticeSeen", "1");
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1"); localStorage.clear();
  set("fresh", "1"); set("introSeen", "1"); set("player", JSON.stringify("ux-test-player-0000000000"));
  set("leaderboard", { name: "Pat T.", joined: true });
  set("campaign", { levels: { "paper-1": { stars: 3, seconds: 80 }, "paper-2": { stars: 2, seconds: 120 } }, section: 0, sel: 3, coins: 240, storySeen: true, arrived: 0, hero: {}, heroAt: { si: 0, level: 3 } });
  set("friends", [{ code: "ABCDEFGH", name: "Sam R." }]);
};
const EMPTY = process.env.UX_EMPTY === "1";
const SCREENS = [
 ["home", "", "#home-view"], ["daily", "#daily", "#game-view"], ["archive", "#archive", "#archive-view"],
 ["stats", "#stats", "#stats-view"], ...["times","history","achievements","campaign","leaderboard","friends"].map(t => ["stats-"+t, "#stats", "#stats-view", click(`[data-tab="${t}"]`)]),
 ["settings", "#settings", "#settings-view"], ["builder", "#builder", "#make-view"], ["account", "#account", "#account-view"],
 ["collection", "", ".coll-card", click("#me-more") + "; " + click("#me-collection")],
 ...[0,1,2,3,4,5,6].map(n => [`everbook-${n}`, "#campaign", ".eb-book", `document.querySelector("#cm-book").click(); setTimeout(() => document.querySelectorAll(".eb-tabs button")[${n}]?.click(), 700)`]),
 ["credits", "#settings", ".cr-roll", click(`[data-open="credits"]`)],
 ...["faq","privacy","terms","changelog"].map(d => ["legal-"+d, "#settings", ".lg-modal", click(`[data-open="${d}"]`)]),
 ["menu-me", "", "#me-pop", click("#me-more")],
];
const WALK = `(() => { const d = e => (e?.id ? "#"+e.id : "") + (e?.tagName||"").toLowerCase() + "." + String(e?.className?.baseVal ?? e?.className ?? "").split(" ")[0] + " '" + ((e?.textContent||e?.getAttribute?.("aria-label")||"").trim().slice(0,18)) + "'";
  const e = document.activeElement; if (!e || e === document.body) return "BODY"; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none");
  return d(e) + (r.width === 0 ? " HIDDEN" : "") + (!ring ? " NORING" : "") + (r.bottom < 0 || r.top > innerHeight ? " OFFSCREEN" : ""); })()`;
async function launchRetry(...a) { for (let i = 0; i < 60; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; console.log("lock busy, waiting"); await new Promise(r => setTimeout(r, 20000)); } } throw new Error("lock never freed"); }
const METRICS = `(() => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && r.bottom > 0 && r.right > 0 && r.left < innerWidth; };
  const sel = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[tabindex]:not([tabindex="-1"])';
  const small = [...document.querySelectorAll(sel)].filter(e => vis(e) && !e.closest("[hidden]")).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), (e.id ? "#"+e.id : "") + "." + String(e.className||"").split(" ")[0] + " " + (e.textContent||e.getAttribute("aria-label")||"").trim().slice(0,24)]; }).filter(([w,h]) => Math.min(w,h) < 32);
  const noname = [...document.querySelectorAll("button,a[href]")].filter(e => vis(e) && !e.textContent.trim() && !e.getAttribute("aria-label") && !e.title).map(e => (e.id||e.className)+"").slice(0,8);
  const tiny = [...document.querySelectorAll("body *")].filter(e => vis(e) && e.childNodes.length && [...e.childNodes].some(n => n.nodeType===3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map(e => e.className+":"+e.textContent.trim().slice(0,20)).slice(0,8);
  return { hscroll: document.documentElement.scrollWidth - innerWidth, small: small.slice(0,25), noname, tiny, active: document.activeElement?.tagName };
})()`;
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 9, timeoutMs: 30000 });
const report = {};
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})()` });
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  for (const [size, w, h, mobile] of [["wide",1366,768,false],["phone",390,667,true]]) {
    await b.viewport(w, h, mobile);
    for (const [name, hash, selector, act] of SCREENS) {
      if (only.length && !only.some(o => name.startsWith(o))) continue;
      await b.send("Page.navigate", { url: "about:blank" });
      await b.send("Page.navigate", { url: `${server.url}/${hash}` });
      for (let i = 0; i < 25; i++) { await b.sleep(300); if (await b.ev(`document.readyState==="complete"&&!!document.querySelector(${JSON.stringify(act?"body":selector)})`)) break; }
      await b.sleep(900);
      if (act) { await b.ev(act); await b.sleep(1500); }
      if (process.env.UX_WALK) { const seq = []; for (let i = 0; i < 28; i++) { await b.key("Tab"); seq.push(await b.ev(WALK)); } report[name+"-"+size+"-focus"] = seq; await b.shot(`${name}-${size}-focused`); continue; }
      const m = await b.ev(METRICS);
      report[name + "-" + size] = { ...m, errors: b.errors.splice(0).map(e => e.slice(0,160)) };
      await b.shot(`${name}-${size}`);
      if (process.env.UX_FULL) { const H = Math.min(2600, await b.ev(`Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll(".screen:not([hidden])")].map(e=>e.scrollHeight))`)); const r = await b.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: H, scale: 1 } }); writeFileSync(out + `/${name}-${size}-full.png`, Buffer.from(r.result.data, "base64")); }
    }
  }
} finally { b.close(); server.close(); }
writeFileSync(out + "/report.json", JSON.stringify(report, null, 1));
if (process.env.UX_WALK) { for (const [k,v] of Object.entries(report)) console.log(k + "\n  " + v.join("\n  ")); process.exit(0); }
for (const [k, v] of Object.entries(report)) console.log(k, "hs=" + v.hscroll, "small=" + v.small.length, "noname=" + v.noname.length, "tiny=" + v.tiny.length, "err=" + v.errors.filter(e=>!/503/.test(e)).length);
