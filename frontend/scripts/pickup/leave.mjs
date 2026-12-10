// node leave.mjs <out> <mode: corr|heist> world...   counts live intervals, window/document listeners and rAF calls before / after leaving mid-trick
import { helpers } from "file:///<REPO>/frontend/scripts/in-page.mjs";
const REPO = "file:///<REPO>";
const { serveNew } = await import(REPO + "/frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "/tools/browser-test/cdp.mjs");
const [out, mode, ...worlds] = process.argv.slice(2);
const server = await serveNew();
const seed = () => {
  if (location.protocol === "about:") return;
  sessionStorage.setItem("schmoll.noticeSeen", "1");
  if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1");
  localStorage.clear(); localStorage.setItem("schmoll.fresh", "1"); localStorage.setItem("schmoll.introSeen", "1");
  localStorage.setItem("schmoll.settings", JSON.stringify({ sound: false, bossMusicVolume: 0, levelMusicVolume: 0, soundV: 2 }));
  localStorage.setItem("schmoll.player", JSON.stringify("look-test-player-0000000000"));
  localStorage.setItem("schmoll.campaign", JSON.stringify({ levels: {}, betaUnlock: true, storySeen: true, arrived: 30, coins: 500 })); }
  const iv = new Set(), L = new Map(); let raf = 0;
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); iv.add(id); return id; };
  window.clearInterval = id => { iv.delete(id); ci(id); };
  const ra = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { raf++; return ra(f); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const key = (t, type, fn, o) => (t === window ? "w" : t === document ? "d" : "") + type + ":" + (typeof o === "object" ? !!o.capture : !!o) + ":" + (fn && fn.toString().slice(0, 60));
  EventTarget.prototype.addEventListener = function (type, fn, o) { if (this === window || this === document) { const k = key(this, type, fn, o); const s = L.get(k) || new Set(); s.add(fn); L.set(k, s); } return add.call(this, type, fn, o); };
  EventTarget.prototype.removeEventListener = function (type, fn, o) { if (this === window || this === document) { const k = key(this, type, fn, o); const s = L.get(k); if (s) s.delete(fn); } return rem.call(this, type, fn, o); };
  window.__snap = async () => { const r0 = raf; await new Promise(r => setTimeout(r, 2000)); return { pieces: document.querySelectorAll('.rw-piece').length, inRift: document.documentElement.classList.contains('in-rift'), cin: !!document.querySelector('#overlay > *'), intervals: iv.size, listeners: [...L.values()].reduce((n, s) => n + s.size, 0), rafPerSec: Math.round((raf - r0) / 2), liveKeys: [...L.entries()].filter(([, s]) => s.size).map(([k, s]) => k + " x" + s.size) }; };
};
for (let i = 0; i < 80; i++) { try { if ((await fetch("http://localhost:8091/")).ok) break; } catch {} await new Promise(r => setTimeout(r, 2000)); }
let b; for (let i = 0; i < 80; i++) { try { b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 45000 }); break; } catch (e) { if (!/Another browser/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } }
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${seed})(); addEventListener("DOMContentLoaded", ${helpers});` });
  await b.viewport(1366, 860, false);
  for (const world of worlds) {
    await b.send("Page.navigate", { url: server.url + "/#home" });
    await b.sleep(3000);
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play && typeof FX !== "undefined"`)); i++) await b.sleep(250);
    const base = JSON.parse(await b.ev(`window.__snap().then(JSON.stringify)`));
    if (mode === "corr") {
      await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 1)`);
      for (let i = 0; i < 80 && !(await b.ev(`!!Game.state.puzzle && document.documentElement.classList.contains("in-rift")`)); i++) await b.sleep(500);
      for (let i = 0; i < 90 && !(await b.ev(`document.querySelectorAll('.rw-piece').length > 0`)); i++) await b.sleep(1000);
      await b.sleep(1500);
    } else {
      await b.ev(`Campaign.ready(); Promise.all([U.need("travel"), U.need("heist")]).then(() => FX.cinematic(c => Heist.play(c, ${JSON.stringify(world)}, "squirrel", {}), { stayOn: "campaign" })).catch(e => { window.__err = String(e); }); 1`);
      await b.sleep(5000);
    }
    const during = JSON.parse(await b.ev(`window.__snap().then(JSON.stringify)`));
    if (mode === "corr") await b.ev(`location.hash = "#home"; 1`); else { await b.key("Escape"); await b.sleep(500); await b.key("Escape"); }
    await b.sleep(3000);
    const after = JSON.parse(await b.ev(`window.__snap().then(JSON.stringify)`));
    const err = await b.ev(`window.__err || ""`);
    console.log(world, mode, "\n base  ", JSON.stringify({ ...base, liveKeys: undefined }), "\n during", JSON.stringify({ ...during, liveKeys: undefined }), "\n after ", JSON.stringify({ ...after, liveKeys: undefined }), err ? "\n ERR " + err : "");
    const extra = after.liveKeys.filter(k => !base.liveKeys.includes(k)); if (extra.length) console.log(" new listeners left:", extra.join(" | "));
  }
} finally { b.close(); server.close(); }
