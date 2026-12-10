const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const { helpers } = await import(REPO + "frontend/scripts/in-page.mjs");
const out = process.argv[2];
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.player", JSON.stringify("desk-check-player-00000000"));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, heists:{overdrive:true}, storySeen:true, arrived:30, coins:500})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const server = await serveNew({ deployed: true });
const b = await launchRetry(out, { maxMinutes: 8, timeoutMs: 45000 });
const R = s => `(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; })()`;
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `addEventListener("DOMContentLoaded", ${helpers});` });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  const go = async (hash, ready) => { await b.send("Page.navigate", { url: "about:blank" }); await b.send("Page.navigate", { url: server.url + "/" + hash }); for (let i = 0; i < 60 && !(await b.ev(`typeof Campaign !== "undefined" && !!window.__play`)); i++) await b.sleep(300); await b.sleep(2500); };
  await go("#home"); await b.shot("d-home");
  console.log("home bar", await b.ev(`(() => { const e = document.querySelector(".hc-bar b"); return e ? JSON.stringify(e.getBoundingClientRect()) + " " + getComputedStyle(e).animationName : "none"; })()`));
  console.log("account card", await b.ev(R("#account-card, .account-card, #acct, .top-account")), "topbar", await b.ev(R("#top-bar, header, .top-bar")));
  await b.ev(`Campaign.ready(); Campaign.play("paper", 1); 1`); await b.sleep(5000);
  await b.shot("d-level");
  console.log("board", await b.ev(R("#board")), "clue", await b.ev(R("#clue-bar")), "timer", await b.ev(R("#timer, .timer")), "answer", await b.ev(R("#clue-bar .answer, #clue-answer, .clue-answer")));
  console.log("clue bar text", await b.ev(`(document.querySelector("#clue-bar")||{}).innerText`));
  await go("#home");
  await b.ev(`Campaign.ready(); Campaign.play("atlantis", 1); 1`); await b.sleep(7000);
  await b.shot("d-atlantis");
  console.log("atlantis board", await b.ev(R("#board")), "puzzle", await b.ev(R("#puzzle")), "boss", await b.ev(R(".rw-eye, .rift-watch, .lair, #boss-lair")));
  console.log(b.errors.slice(0, 3));
} finally { b.close(); server.close(); }
