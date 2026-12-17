// node cpu.mjs <out> <typing|collection|everbook|stats|contents|hero>  -> top self-time functions (CPU profile)
import { helpers } from "file:///<REPO>/frontend/scripts/in-page.mjs";
const { serveNew } = await import("file:///<REPO>/frontend/scripts/serve-dist.mjs");
const { launch } = await import("file:///<REPO>/tools/browser-test/cdp.mjs");
const [out, what] = process.argv.slice(2);
const site = await serveNew();
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2})); localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); } addEventListener("DOMContentLoaded", ${helpers});`;
const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 45000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 2, mobile: false });
  const go = async hash => { await b.send("Page.navigate", { url: site.url + "/?perf" + hash }); for (let i = 0; i < 80 && !(await b.ev(`document.readyState==="complete" && typeof Perf!=="undefined"`)); i++) await b.sleep(250); await b.sleep(3000); };
  const tabs = sel => async () => { for (let k = 0; k < 8; k++) { await b.ev(`(() => { const t = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(x => x.offsetParent); const x = t[${k} % Math.max(1, t.length)]; if (x) x.click(); })()`); await b.sleep(900); } };
  let act;
  if (what === "typing") {
    await go("#campaign"); for (let i = 0; i < 60 && !(await b.ev(`!!window.__play`)); i++) await b.sleep(250);
    await b.ev(`Campaign.ready(); Campaign.play("paper", 1)`); for (let i = 0; i < 80 && !(await b.ev(`!!(Game.state && Game.state.puzzle)`)); i++) await b.sleep(500); await b.sleep(2500);
    act = async () => { for (let k = 0; k < 60; k++) { await b.key("ABCDEFGHIJKLMNOPQRSTUVWXYZ"[k % 26]); await b.sleep(50); } };
  } else if (what === "collection") { await go("#home"); await b.ev(`Collection.open("colour")`); await b.sleep(2500); act = tabs(".results nav button, .results [role=tab]"); }
  else if (what === "stats") { await go("#stats"); act = async () => { for (let k = 0; k < 40; k++) { await b.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 400, deltaX: 0, deltaY: k < 20 ? 120 : -120 }); await b.sleep(40); } }; }
  else { await go("#campaign"); for (let i = 0; i < 60 && !(await b.ev(`!!Campaign.openShop`)); i++) await b.sleep(250); await b.ev(`Campaign.openShop("items")`); await b.sleep(2500); act = tabs(".eb-tabs button"); }
  await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 }); await b.send("Profiler.start");
  await act();
  const profile = (await b.send("Profiler.stop")).result.profile;
  const self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber}`; self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0)); });
  const total = [...self.values()].reduce((a, c) => a + c, 0);
  console.log(what, "total sampled ms", (total / 1000).toFixed(0));
  for (const [k, v] of [...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 14)) console.log(String(Math.round(v / 1000)).padStart(6), "ms", k);
} finally { await b.close(); site.close(); }
