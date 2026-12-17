const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const out = process.argv[2]; const dprs = (process.argv[3] || "2").split(",").map(Number);
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 const levels={}; for (let i=1;i<=5;i++) levels["paper-"+i]={stars:3,seconds:90};
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels, storySeen:true, arrived:1, coins:50, hero:{}, section:1, sel:1, heroAt:{si:1,level:1}})); }`;
async function launchRetry(...a) { for (let i = 0; i < 60; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 8, timeoutMs: 30000, args: process.env.SOFT ? ["--disable-gpu", "--disable-gpu-compositing"] : [] });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  for (const [w, h, mobile] of [[1366,768,false],[390,667,true]]) for (const dpr of dprs) {
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Page.navigate", { url: server.url + "/?perf#campaign" });
    for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`!!document.querySelector(".at-canvas") && typeof Perf !== "undefined"`)) break; }
    await b.sleep(7000);
    await b.ev(`window.__d = []; (function f(t){ if (window.__last) window.__d.push(t - window.__last); window.__last = t; if (!window.__stop) requestAnimationFrame(f); })(0); Perf.reset(); 0`);
    const cx = Math.round(w * 0.4), cy = Math.round(h * 0.5);
    await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: cx, y: cy, button: "left", clickCount: 1 });
    for (let k = 0; k < 150; k++) { const a = k / 150 * Math.PI * 4; await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(cx + Math.sin(a) * 160), y: Math.round(cy + Math.cos(a) * 110), button: "left", buttons: 1 }); await b.sleep(8); }
    await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cx, y: cy, button: "left", clickCount: 1 });
    const r = JSON.parse(await b.ev(`window.__stop = 1; const d = window.__d.slice(5).sort((a,b)=>a-b); const pc = q => d[Math.floor(d.length*q)]||0; JSON.stringify({n:d.length, p50:pc(.5), p95:pc(.95), max:d[d.length-1], perf: Perf.report()})`));
    const pr = r.perf;
    console.log(`${w}x${h}@${dpr}: rAF n=${r.n} p50=${r.p50.toFixed(1)} p95=${r.p95.toFixed(1)} max=${r.max.toFixed(0)} | fps ${pr.fps?.toFixed(0)} long ${pr.longTasks} callers ${(pr.callers||[]).slice(0,4).map(c=>c.who+" "+c.msPerSec.toFixed(0)+"ms/s").join(", ")}`);
    console.log("   canvas", await b.ev(`document.querySelector(".at-canvas").width + "x" + document.querySelector(".at-canvas").height`));
  }
} finally { b.close(); server.close(); }
