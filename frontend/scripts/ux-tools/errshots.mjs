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
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 10, timeoutMs: 30000 });
const rep = [];
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [size, w, h, mobile, dpr] of [["wide", 1366, 768, false, 1], ["phone", 390, 667, true, 2]]) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    for (const [name, url] of [["404", "/error/404.html"], ["5xx", "/error/5xx.html"], ["nonsense", "/#nonsense"]]) {
      await b.send("Page.navigate", { url: "about:blank" });
      await b.send("Page.navigate", { url: server.url + url });
      await b.sleep(2500);
      if (name !== "nonsense") {
        await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(w * 0.8), y: 120 }); await b.sleep(200);
        const info = await b.ev(`JSON.stringify({ pupils: [...document.querySelectorAll(".pupil")].map(p => p.style.transform), overflowX: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll("a.btn,button.btn,.tiles input,.pip")].filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => e.className + ":" + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)), retry: document.querySelector(".retry span")?.textContent || null, ring: document.querySelector(".ring .fg")?.style.strokeDashoffset || null })`);
        rep.push(size + " " + name + " " + info);
        await b.shot(`err-${name}-${size}-a`);
        const ans = await b.ev(`document.body.dataset.answer`);
        await b.ev(`(() => { const t = document.querySelectorAll(".tiles input"); t[0].focus(); return 1; })()`);
        for (const ch of "ZZZZZ".slice(0, (ans || "").length)) await b.send("Input.insertText", { text: ch }), await b.sleep(80);
        await b.sleep(600); await b.shot(`err-${name}-${size}-wrong`);
        for (const ch of ans || "") await b.send("Input.insertText", { text: ch }), await b.sleep(80);
        await b.sleep(900); await b.shot(`err-${name}-${size}-solved`);
        if (name === "5xx") { await b.sleep(3000); rep.push(size + " (typed, paused?) " + await b.ev(`document.querySelector(".retry span")?.textContent + " " + document.querySelector(".ring .fg")?.style.strokeDashoffset`)); }
      } else {
        rep.push(size + " nonsense " + await b.ev(`JSON.stringify({ h: location.hash, text: document.body.innerText.slice(0, 160), overflowX: document.documentElement.scrollWidth - innerWidth })`));
        await b.shot(`err-nonsense-${size}`);
      }
    }
    // a forced 503 on a clue request, in the app
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/#campaign" });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof Campaign !== "undefined" && typeof U !== "undefined"`)) break; }
    await b.sleep(2500);
    await b.ev(`(() => { const of = window.fetch; window.fetch = (u, o) => { const s = String(u); return s.includes("/api/") && !s.includes("map") && !s.includes("health") && !s.includes("config") ? Promise.resolve(new Response("{}", { status: 503 })) : of(u, o); }; Campaign.ready(); Campaign.play("paper", 1); return 1; })()`);
    await b.sleep(3500); await b.shot(`err-503-${size}`);
    rep.push(size + " 503 card " + await b.ev(`JSON.stringify({ title: document.querySelector(".fail-title")?.textContent, text: document.querySelector(".fail-text")?.textContent, pupils: document.querySelectorAll(".fail-pip .pupil, .fail-pip circle").length, btn: [...document.querySelectorAll(".fail-actions .btn")].map(e => e.textContent + ":" + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)) })`));
  }
  console.log(rep.join("\n")); console.log(b.errors.slice(0, 6));
} finally { b.close(); server.close(); }
