// The "server is waking up" card in a real page: every /api request gets a 502 for the first N seconds, then goes
// through. Saves a screenshot while it waits and one after, and prints what the card said.
//   node scripts/backend-wait.mjs <out folder> [seconds=8]
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const [out, secs = "8"] = process.argv.slice(2);
const site = await serveNew();
const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `sessionStorage.setItem("schmoll.noticeSeen","1"); if (!localStorage.getItem("schmoll.introSeen")) { localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1"); }` });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    let t0 = 0, blocked = 0, passed = 0;
    b.on("Fetch.requestPaused", p => {
        const down = Date.now() - t0 < +secs * 1000;
        if (down) { blocked++; b.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 502, responseHeaders: [{ name: "Content-Type", value: "text/html" }], body: Buffer.from("<html>Bad gateway</html>").toString("base64") }); }
        else { passed++; b.send("Fetch.continueRequest", { requestId: p.requestId }); }
    });
    await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*" }] });
    t0 = Date.now();
    await b.send("Page.navigate", { url: site.url + "/" });
    await b.sleep(3500);
    const card = () => b.ev(`(() => { const c = document.querySelector(".bk-wait"); return c && !c.hidden ? c.innerText.replace(/\\n+/g, " | ") : null; })()`);
    console.log("at 3.5 s:", await card());
    console.log("text style:", await b.ev(`(() => { const t = document.querySelector(".bk-text"), cs = t && getComputedStyle(t); return t && JSON.stringify([cs.display, cs.height, cs.color, cs.fontSize, cs.visibility, cs.opacity, t.textContent.slice(0,30)]); })()`));
    let shot = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    writeFileSync(`${out}/waiting.jpg`, Buffer.from((shot.result || shot).data, "base64"));
    await b.ev(`location.hash = "#daily"`);
    await b.sleep(2500);
    console.log("daily opened while waiting:", await b.ev(`!!document.querySelector("#board .cell")`));
    await b.sleep(+secs * 1000 + 6000 - 6000);
    for (let i = 0; i < 40 && !(await b.ev(`!!document.querySelector("#board .cell")`)); i++) await b.sleep(500);
    console.log("daily opened after:", await b.ev(`!!document.querySelector("#board .cell")`), "blocked", blocked, "passed", passed);
    console.log("card after:", await card());
    shot = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    writeFileSync(`${out}/after.jpg`, Buffer.from((shot.result || shot).data, "base64"));
} finally { await b.close(); site.close(); }
