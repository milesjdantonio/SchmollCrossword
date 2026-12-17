const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, storySeen:true, arrived:0, coins:50, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}})); }`;
async function lr(...a) { for (let i = 0; i < 80; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } }
const server = await serveNew({ deployed: true });
const b = await lr(process.argv[2], { maxMinutes: 4, timeoutMs: 30000 });
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Page.navigate", { url: server.url + "/#campaign" });
  await b.sleep(5000);
  console.log(await b.ev(`JSON.stringify({travel: typeof Travel, hero: typeof Hero, motion: U.motion && U.motion(), need: typeof U.need})`));
  console.log(await b.ev(`U.need("travel").then(() => typeof Travel + " " + typeof Travel.arrive)`));
  await b.ev(`window.__r = "start"; FX.cinematic(c => Travel.arrive(c, "paper", "snow", Hero.fix({}), { index: 3, total: 15 }), { stayOn: "campaign" }).then(v => { window.__r = "done skipped=" + v; }).catch(e => { window.__r = "err " + e; }); 1`);
  await b.sleep(1500);
  console.log(await b.ev(`window.__r + " | overlay kids " + document.getElementById("overlay").children.length + " | stage " + !!document.querySelector(".tv-stage") + " | view " + U.view() + " | cls " + document.documentElement.className`));
  await b.shot("dbg");
  console.log(b.errors.slice(0, 6));
} finally { b.close(); server.close(); }
