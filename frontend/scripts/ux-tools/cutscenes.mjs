// Plays the world arrivals, heist reveals and boss KO flourishes in the new build and screenshots them over time.
// usage: node cutscenes.mjs <outDir> <kind: arrive|heist|ko> [worlds...]
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2], kind = process.argv[3] || "arrive", only = process.argv.slice(4);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, storySeen:true, arrived:0, coins:50, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}})); }`;
async function launchRetry(...a) { for (let i = 0; i < 80; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const ARRIVE = ["garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "overdrive", "hollow", "atlantis", "dunes", "cave"];
const HEIST = [["hollow", "squirrel"], ["atlantis", "ocean"], ["dunes", "desert"], ["cave", "volcano"], ["rift", "space"], ["overdrive", "arcade"]];
const KO = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano"];
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 14, timeoutMs: 30000 });
const times = kind === "ko" ? [300, 900, 1800, 3000] : [700, 2000, 3600, 5600, 8000];
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [size, w, h, mobile, dpr] of [["wide", 1366, 768, false, 1], ["phone", 390, 667, true, 2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof FX !== "undefined" && typeof U !== "undefined"`)) break; }
    await b.sleep(2500);
    await b.ev(`Promise.all([U.need("travel"), ${kind === "heist" ? 'U.need("heist")' : kind === "ko" ? 'U.need("bosses").catch(() => 0)' : "0"}]).then(() => 1)`);
    const list = kind === "arrive" ? ARRIVE.map(x => [x]) : kind === "heist" ? HEIST : KO.map(x => [x]);
    for (const args of list) {
      if (only.length && !only.includes(args[0])) continue;
      const call = kind === "arrive" ? `Travel.arrive(c, "paper", ${JSON.stringify(args[0])}, Hero.fix({}), { index: 3, total: 15 })`
        : kind === "heist" ? `Heist.play(c, ${JSON.stringify(args[0])}, ${JSON.stringify(args[1])}, Hero.fix({}))`
        : `Bosses.ko(c, ${JSON.stringify(args[0])})`;
      await b.ev(`window.__done = false; window.__err = ""; FX.cinematic(async c => { await ${call}; }, { stayOn: "campaign" }).catch(e => { window.__err = String(e && e.stack || e); }).then(() => { window.__done = true; }); 1`);
      let last = 0;
      for (const t of times) { await b.sleep(Math.max(0, t - last)); last = t; await b.shot(`${kind}-${args[0]}-${size}-${t}`); }
      const err = await b.ev(`window.__err || ""`); if (err) console.log("ERR", args[0], size, String(err).slice(0, 200));
      await b.key("Escape"); await b.sleep(400); await b.click(Math.round(w / 2), Math.round(h / 2)); await b.sleep(600);
      for (let i = 0; i < 30 && !(await b.ev("window.__done")); i++) { await b.key("Escape"); await b.sleep(300); }
    }
  }
  console.log(b.errors.slice(0, 8));
} finally { b.close(); server.close(); }
