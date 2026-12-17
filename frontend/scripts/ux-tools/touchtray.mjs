// usage: node corrshots.mjs <outDir> <w> <h> <world...>  screenshots each new trick piece of a corruption level, with the board's and the piece's boxes
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2], W = +process.argv[3], H = +process.argv[4], worlds = process.argv.slice(5);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.player", JSON.stringify("corr-shots-player-0000000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 12, timeoutMs: 45000 });
const probe = `(() => { const bd = document.querySelector("#board").getBoundingClientRect(); const ps = [...document.querySelectorAll(".rw-piece, .rw-omen")].filter(e => e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); const ov = Math.max(0, Math.min(r.right, bd.right) - Math.max(r.left, bd.left)) * Math.max(0, Math.min(r.bottom, bd.bottom) - Math.max(r.top, bd.top)); return [String(e.className).replace(/\s+/g, " ").slice(0, 40), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(100 * ov / (bd.width * bd.height)) + "%board"]; });
  return JSON.stringify({ board: [Math.round(bd.left), Math.round(bd.top), Math.round(bd.width), Math.round(bd.height)], ps }); })()`;
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 700 });
  for (const world of worlds) {
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#home" });
    for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(300);
    await b.sleep(2000);
    await b.ev(`Campaign.ready(); Campaign.play(${JSON.stringify(world)}, 1); 1`);
    for (let i = 0; i < 80 && !(await b.ev(`!!Game.state.puzzle && document.documentElement.classList.contains("in-rift")`)); i++) await b.sleep(500);
    const seen = new Set(); let n = 0;
    for (let t = 0; t < 90; t++) {
      const hit = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll(".rw-piece")].filter(e => !e.classList.contains("co-popups") && e.getBoundingClientRect().width > 0).map(e => { const q = e.getBoundingClientRect(), x = Math.round(q.left + q.width / 2), y = Math.round(q.top + q.height / 2); const t = document.elementFromPoint(x, y); const on = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight; return [String(e.className).slice(0, 30), x, y, on, !!t && (e === t || e.contains(t)), (e.tagName + "." + String(t && t.className).slice(0, 20)), !!e.closest(".rw-tray")]; }))`));
      const fresh = hit.filter(p => !seen.has(p[0]));
      if (fresh.length) { fresh.forEach(p => seen.add(p[0])); await b.shot(`t-${world}-${++n}`);
        for (const p of fresh) { if (p[3] && p[4]) { await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p[1], y: p[2] }] }); await b.sleep(60); await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
          await b.sleep(300); const gone = await b.ev(`![...document.querySelectorAll(".rw-piece")].some(e => String(e.className).slice(0,30) === ${JSON.stringify(p[0])} && e.getBoundingClientRect().width > 0)`);
          console.log(world, "target", JSON.stringify(p), "tappable:", p[3] && p[4], "gone after tap:", gone); } }
      await b.sleep(1000);
    }
  }
  console.log(b.errors.slice(0, 3));
} finally { b.close(); server.close(); }
