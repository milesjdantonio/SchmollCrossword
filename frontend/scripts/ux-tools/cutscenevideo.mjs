// Records every cutscene (world arrivals, boss defeat finales, the secret reveals) as one video.
// usage: node cutscenevideo.mjs <workDir> <out.mp4> [arrive|ko|heist ...]
// One browser session; the page's own screencast supplies timestamped frames, which are written to disk as they come and encoded
// with the ffmpeg that ships with imageio_ffmpeg (a concat list gives each frame its real duration, so the speed is true).
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const REPO = "file:///C:/Users/miles/dev/SchmollCrossword-ux/";
process.env.OLD_SITE = "http://localhost:8123";
const { serveNew } = await import(REPO + "frontend/scripts/serve-dist.mjs");
const { launch } = await import(REPO + "tools/browser-test/cdp.mjs");
const work = process.argv[2], outFile = process.argv[3], kinds = process.argv.length > 4 ? process.argv.slice(4) : ["arrive", "ko", "heist", "story"];
const FFMPEG = "C:/Users/miles/AppData/Roaming/Python/Python314/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe";
const seed = `if (location.protocol !== "about:" && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, storySeen:true, arrived:0, coins:50, hero:{}, section:0, sel:1, heroAt:{si:0,level:1}})); }`;
async function launchRetry(...a) { for (let i = 0; i < 120; i++) { try { return await launch(...a); } catch (e) { if (!/Another browser test/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 15000)); } } throw new Error("lock"); }
const ARRIVE = ["garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "overdrive", "hollow", "atlantis", "dunes", "cave"];
const HEIST = [["hollow", "squirrel"], ["atlantis", "ocean"], ["dunes", "desert"], ["cave", "volcano"], ["rift", "space"], ["overdrive", "arcade"]];
const KO = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano"];
fs.mkdirSync(work + "/frames", { recursive: true });
const server = await serveNew({ deployed: true });
const b = await launchRetry(work, { maxMinutes: 28, timeoutMs: 40000 });
const clips = [];                                   // { name, frames: [[file, seconds]] }
let cur = null, n = 0;
b.on("Page.screencastFrame", p => {
  b.send("Page.screencastFrameAck", { sessionId: p.sessionId }).catch(() => {});
  if (!cur) return;
  const file = `${work}/frames/f${String(++n).padStart(6, "0")}.jpg`;
  fs.writeFileSync(file, Buffer.from(p.data, "base64"));
  cur.frames.push([file, p.metadata.timestamp]);
});
try {
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
  await b.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await b.send("Page.navigate", { url: "about:blank" });
  await b.send("Page.navigate", { url: server.url + "/#campaign" });
  for (let i = 0; i < 60; i++) { await b.sleep(300); if (await b.ev(`typeof FX !== "undefined" && typeof U !== "undefined"`)) break; }
  await b.sleep(2500);
  await b.ev(`Promise.all([U.need("travel"), U.need("heist"), U.need("bosses").catch(() => 0), U.need("story").catch(() => 0)]).then(() => 1)`);
  const list = [];
  if (kinds.includes("arrive")) for (const w of ARRIVE) list.push([`Arrival: ${w}`, `Travel.arrive(c, "paper", ${JSON.stringify(w)}, Hero.fix({}), { index: 3, total: 15 })`]);
  if (kinds.includes("ko")) for (const w of KO) list.push([`Boss defeat: ${w}`, `Bosses.ko(c, ${JSON.stringify(w)})`]);
  if (kinds.includes("heist")) for (const [w, p] of HEIST) list.push([`Secret reveal: ${w} (from ${p})`, `Heist.play(c, ${JSON.stringify(w)}, ${JSON.stringify(p)}, Hero.fix({}))`]);
  if (kinds.includes("story")) {
    const pages = `Campaign.storyPages()`;
    list.push(["Story: the intro", `Story.intro(c, ${pages})`], ["Story: a boss's page flies into the book", `Story.page(c, ${pages}, "paper")`],
      ["Story: the finale", `Story.finale(c, ${pages})`], ["Story: the epilogue", `Story.epilogue(c, ${pages}, Hero.fix({}))`]);
  }
  await b.send("Page.startScreencast", { format: "jpeg", quality: 80, everyNthFrame: 1 });
  for (const [name, call] of list) {
    cur = { name, frames: [] }; clips.push(cur);
    await b.ev(`window.__done = false; window.__err = ""; FX.cinematic(async c => { await ${call}; }, { stayOn: "campaign" }).catch(e => { window.__err = String(e && e.stack || e); }).then(() => { window.__done = true; }); 1`);
    for (let i = 0; i < 75 && !(await b.ev("window.__done")); i++) await b.sleep(200);       // (at most 15 s a clip)
    const err = await b.ev(`window.__err || ""`); if (err) console.log("ERR", name, String(err).slice(0, 160));
    await b.sleep(300); cur = null;
    for (let i = 0; i < 20 && !(await b.ev("window.__done")); i++) { await b.key("Escape"); await b.sleep(300); }
    await b.sleep(500);
    console.log(name, clips.at(-1).frames.length, "frames");
  }
  await b.send("Page.stopScreencast");
} finally { b.close(); server.close(); }
// the concat list: each frame lasts until the next one; a clip ends with a short hold, then a dark gap
let t0 = 0, list = [], chap = [];
for (const c of clips) {
  if (c.frames.length < 2) continue;
  chap.push(`${Math.floor(t0 / 60)}:${String(Math.floor(t0 % 60)).padStart(2, "0")}  ${c.name}`);
  for (let i = 0; i < c.frames.length; i++) {
    const dur = i + 1 < c.frames.length ? Math.max(0.01, c.frames[i + 1][1] - c.frames[i][1]) : 0.8;
    list.push(`file '${c.frames[i][0]}'`, `duration ${dur.toFixed(4)}`); t0 += dur;
  }
}
list.push(`file '${clips.find(c => c.frames.length)?.frames.at(-1)[0]}'`);
fs.writeFileSync(work + "/list.txt", list.join("\n"));
fs.writeFileSync(outFile.replace(/\.mp4$/, "-contents.txt"), chap.join("\n") + "\n");
const r = spawnSync(FFMPEG, ["-y", "-f", "concat", "-safe", "0", "-i", work + "/list.txt", "-vf", "fps=30,scale=1280:720,format=yuv420p", "-c:v", "libx264", "-crf", "24", "-preset", "veryfast", outFile], { stdio: "inherit" });
console.log("ffmpeg exit", r.status, outFile);
