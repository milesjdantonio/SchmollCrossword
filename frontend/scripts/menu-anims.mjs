// Lists the animations running on the start screen and on Home, and which of them can't run on the compositor
// (anything but transform, opacity, translate, rotate, scale, filter): those cost the main thread every frame.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const { launch } = await import("file:///" + (repo + "tools/browser-test/cdp.mjs").replaceAll(" ", "%20"));
const [out] = process.argv.slice(2);
const site = await serveNew();
const b = await launch(out, { maxMinutes: 5, url: "about:blank", timeoutMs: 30000 });
const probe = `(() => {
  const OK = new Set(["transform", "opacity", "translate", "rotate", "scale", "filter", "offset", "composite", "easing", "computedOffset", "offsetDistance"]);
  const rows = {};
  for (const a of document.getAnimations()) {
    if (a.playState !== "running") continue;
    const t = a.effect && a.effect.target; if (!t) continue;
    const props = new Set(); for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!OK.has(p)) props.add(p);
    const name = a.animationName || a.transitionProperty || "?";
    const sel = (t.id ? "#" + t.id : "") + (t.className && t.className.baseVal === undefined ? "." + String(t.className).trim().split(/\\s+/).slice(0, 2).join(".") : "") || t.tagName;
    const key = name + " on " + (t.tagName.toLowerCase()) + sel + " [" + [...props].join(",") + "]";
    rows[key] = (rows[key] || 0) + 1;
  }
  return Object.entries(rows).sort((x, y) => y[1] - x[1]);
})()`;
try {
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1.5, mobile: false });
    for (const screen of ["start", "home"]) {
        const seed = `sessionStorage.setItem("schmoll.noticeSeen","1"); localStorage.clear(); localStorage.setItem("schmoll.fresh","1");` + (screen === "home" ? ` localStorage.setItem("schmoll.introSeen","1");` : "");
        const id = (await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed })).result.identifier;
        await b.send("Page.navigate", { url: site.url + "/" });
        for (let i = 0; i < 80 && !(await b.ev(`document.readyState === "complete"`)); i++) await b.sleep(250);
        await b.sleep(4500);
        const rows = await b.ev(`JSON.stringify(${probe})`);
        const list = JSON.parse(rows), total = list.reduce((n, r) => n + r[1], 0);
        const bd = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll("*")].map(e => { const cs = getComputedStyle(e); const f = cs.backdropFilter && cs.backdropFilter !== "none" ? cs.backdropFilter : ""; if (!f || cs.display === "none" || cs.visibility === "hidden") return null; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null; return [e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\\s+/).slice(0, 2).join(".") : ""), f, Math.round(r.width * r.height / (innerWidth * innerHeight) * 100)]; }).filter(Boolean))`));
        console.log(`\n-- ${screen}: ${bd.length} elements with backdrop-filter, covering ${bd.reduce((n, r) => n + r[2], 0)}% of the screen in total`);
        for (const r of bd.sort((a, c) => c[2] - a[2]).slice(0, 12)) console.log("   ", r[2] + "%", r[1], r[0]);
        console.log(`\n== ${screen}: ${total} running animations`);
        for (const [k, n] of list.slice(0, 40)) console.log(String(n).padStart(4), k.slice(0, 150));
        await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id });
    }
} finally { await b.close(); site.close(); }
