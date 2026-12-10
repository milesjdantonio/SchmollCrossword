// Plays the story cinematics in the new build and screenshots them over time.  usage: node storyshots.mjs <outDir> [intro page finale epilogue book]
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2], only = process.argv.slice(3);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, storySeen:true, arrived:0, coins:50, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}})); }`;
async function lr(...a) { for (let i = 0; i < 80; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } }
const server = await serveNew({ deployed: true });
const b = await lr(out, { maxMinutes: 12, timeoutMs: 30000 });
const PAGES = `(() => { const ws = Worlds.list ? Worlds.list : Object.values(Worlds.byId); return ws.filter(w => !w.secret).slice(0, 15).map((w, i) => { const bi = Bosses.info(w.id) || {}; return { world: w.id, name: w.name, holder: w.id, boss: bi.name || w.id, color: bi.color || "#c9a", won: i < 8 }; }); })()`;
const JOBS = { intro: [`Story.intro(c, ${PAGES})`, [800, 3500, 6500, 10000, 14000, 18000]], page: [`Story.page(c, ${PAGES}, "garden")`, [800, 2500, 4500, 7000]],
  finale: [`Story.finale(c, ${PAGES}.map(p => ({ ...p, won: true })))`, [800, 3500, 7000, 11000]], epilogue: [`Story.epilogue(c, ${PAGES}.map(p => ({ ...p, won: true })), Hero.fix({}))`, [800, 4000, 8000, 12000]] };
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [size, w, h, mobile, dpr] of [["wide", 1366, 768, false, 1], ["phone", 390, 667, true, 2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof FX !== "undefined" && typeof U !== "undefined"`)) break; }
    await b.sleep(2500);
    await b.ev(`Promise.all([U.need("story"), U.need("bosses").catch(() => 0)]).then(() => 1)`);
    console.log(await b.ev(`typeof Story + " " + typeof Bosses + " " + typeof Worlds`));
    for (const [name, [call, times]] of Object.entries(JOBS)) {
      if (only.length && !only.includes(name)) continue;
      await b.ev(`window.__done = false; window.__err = ""; FX.cinematic(async c => { await ${call}; }, { stayOn: "campaign" }).catch(e => { window.__err = String(e && e.stack || e); }).then(() => { window.__done = true; }); 1`);
      let last = 0;
      for (const t of times) { await b.sleep(Math.max(0, t - last)); last = t; await b.shot(`story-${name}-${size}-${t}`); if (await b.ev("window.__done")) break; }
      const err = await b.ev(`window.__err || ""`); if (err) console.log("ERR", name, size, String(err).slice(0, 300));
      await b.key("Escape"); await b.sleep(500); await b.click(Math.round(w / 2), Math.round(h / 2)); await b.sleep(600);
    }
  }
  console.log(b.errors.slice(0, 6));
} finally { b.close(); server.close(); }
