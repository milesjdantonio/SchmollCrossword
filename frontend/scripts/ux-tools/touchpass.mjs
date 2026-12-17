// 390x667 touch pass over the secret worlds' tricks. usage: node touchpass.mjs <outDir> <world...>
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2], worlds = process.argv.slice(3);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.player", JSON.stringify("touch-pass-player-0000000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const probe = `(() => [...document.querySelectorAll(".rw-piece, .rw-omen, .rw-eye")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e, i) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  return { i, cls: String(e.className).replace(/\s+/g, " ").slice(0, 60), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), rt: Math.round(r.right), t: Math.round(r.top), bt: Math.round(r.bottom), ta: cs.touchAction, tag: e.tagName, txt: (e.textContent || "").trim().slice(0, 18) }; }))()`;
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 12, timeoutMs: 45000 });
const tap = async (x, y) => { await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await b.sleep(60); await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
const drag = async (x, y, dx, dy) => { await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); for (let s = 1; s <= 8; s++) { await b.sleep(30); await b.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * s / 8, y: y + dy * s / 8 }] }); } await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 667, deviceScaleFactor: 2, mobile: true });
  await b.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  for (const world of worlds) {
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#home" });
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(300);
    await b.sleep(2000);
    await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 1); 1`);
    for (let i = 0; i < 80 && !(await b.ev(`!!Game.state.puzzle && document.documentElement.classList.contains("in-rift")`)); i++) await b.sleep(500);
    const seen = new Map(); let shots = 0;
    for (let t = 0; t < 75; t++) {
      const ps = JSON.parse(await b.ev(`JSON.stringify(${probe})`));
      for (const p of ps) {
        const k = p.cls;
        if (!seen.has(k)) {
          const issues = [];
          if (p.l < -2 || p.rt > 392 || p.t < -2 || p.bt > 669) issues.push(`off screen (${p.l},${p.t})-(${p.rt},${p.bt})`);
          if ((p.w < 44 || p.h < 44) && /button/i.test(p.tag)) issues.push(`small ${p.w}x${p.h}`);
          const rec = { cls: k, size: p.w + "x" + p.h, ta: p.ta, issues, reacted: null };
          // touch it: does anything change?
          const before = await b.ev(`document.querySelectorAll(".rw-piece").length + "|" + document.documentElement.className + "|" + (document.querySelector(".rw-pct")||{}).textContent`);
          const hit = await b.ev(`(() => { const e = document.elementFromPoint(${p.x}, ${p.y}); return e ? (e.closest(".rw-piece, .rw-omen, .rw-eye") ? "piece" : e.tagName + "." + String(e.className).slice(0, 30)) : "none"; })()`);
          rec.hit = hit;
          if (shots++ < 40) await b.shot(`t-${world}-${shots}`);
          if (!/rw-eye/.test(k)) { await tap(p.x, p.y); await b.sleep(250); if (/grab|ch-flick|ca-|sling|stone/.test(k) || /none/.test(p.ta)) { await drag(p.x, p.y, 0, -60); await b.sleep(250); } }
          rec.reacted = before !== await b.ev(`document.querySelectorAll(".rw-piece").length + "|" + document.documentElement.className + "|" + (document.querySelector(".rw-pct")||{}).textContent`);
          seen.set(k, rec);
        }
      }
      await b.sleep(900);
    }
    console.log("== " + world + " (" + seen.size + " kinds seen)");
    for (const r of seen.values()) console.log("  " + r.cls + " | " + r.size + " | touch-action " + r.ta + " | hit " + r.hit + " | reacted " + r.reacted + (r.issues.length ? " | ISSUES " + r.issues.join("; ") : ""));
    console.log("  errors:", JSON.stringify(b.errors.slice(0, 3)));
  }
} finally { b.close(); server.close(); }
