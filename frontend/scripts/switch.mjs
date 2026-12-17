// Time to switch screens and worlds: from the hash change (or Campaign.play) to the next frame after the new screen is up, and the long tasks in between.
//   node scripts/switch.mjs [out folder] [rounds]       Needs `npm run build`. CDP_MJS as in typing.mjs. Env SLOW = CPU throttle, e.g. 4.
import { serveNew } from "./serve-dist.mjs";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url));
const cdp = process.env.CDP_MJS || (repo + "tools/browser-test/cdp.mjs");
const { launch } = await import("file:///" + cdp.replaceAll(" ", "%20"));
const out = process.argv[2] || process.env.TEMP, rounds = +(process.argv[3] || 4);
const trace = process.env.TRACE ? `(() => { window.__forced = new Map(); window.__rec = false;
 const add = (kind, ms) => { if (!window.__rec || ms < 0.4) return; const st = new Error().stack.split("\\n").slice(3, 7).map(x => x.trim().replace(/^at /, "").replace(/https?:\\/\\/[^/]+\\//, "")).join(" < "); const k = kind + " :: " + st; const o = window.__forced.get(k) || { n: 0, ms: 0 }; o.n++; o.ms += ms; window.__forced.set(k, o); };
 for (const [proto, names] of [[Element.prototype, ["getBoundingClientRect", "getClientRects", "scrollIntoView"]], [HTMLElement.prototype, ["focus"]]]) for (const n of names) { const o = proto[n]; proto[n] = function (...a) { const t = performance.now(); const r = o.apply(this, a); add(n, performance.now() - t); return r; }; }
 for (const [proto, names] of [[HTMLElement.prototype, ["offsetWidth", "offsetHeight", "offsetTop", "offsetLeft"]], [Element.prototype, ["clientWidth", "clientHeight", "scrollWidth", "scrollHeight", "scrollTop", "clientTop"]]]) for (const n of names) { const d = Object.getOwnPropertyDescriptor(proto, n); if (!d || !d.get) continue; Object.defineProperty(proto, n, { configurable: true, get() { const t = performance.now(); const r = d.get.call(this); add(n, performance.now() - t); return r; } }); }
 const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { const cs = gcs.apply(this, a); return new Proxy(cs, { get(t, p) { const v = t[p]; if (typeof v === "function") return (...x) => { const t0 = performance.now(); const r = v.apply(t, x); add("gcs." + String(p), performance.now() - t0); return r; }; const t0 = performance.now(); const r = typeof p === "string" ? t[p] : v; add("gcs." + String(p), performance.now() - t0); return r; } }); };
 })();` : "";
const seed = `if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded","1"); sessionStorage.setItem("schmoll.noticeSeen","1");
 localStorage.clear(); localStorage.setItem("schmoll.fresh","1"); localStorage.setItem("schmoll.introSeen","1");
 localStorage.setItem("schmoll.settings", JSON.stringify({sound:false,bossMusicVolume:0,levelMusicVolume:0,soundV:2}));
 localStorage.setItem("schmoll.campaign", JSON.stringify({levels:{}, betaUnlock:true, storySeen:true, arrived:30, coins:500})); }
 ${trace} window.__loaf = []; window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__loaf.push({ d: Math.round(e.duration), start: Math.round(e.startTime), render: Math.round(e.renderStart - e.startTime), sl: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: e.scripts.map(x => x.invoker + "/" + (x.sourceFunctionName || "") + " " + Math.round(x.duration) + " forced" + Math.round(x.forcedStyleAndLayoutDuration)).slice(0, 6) }); }).observe({ type: "long-animation-frame", buffered: true }); } catch (e) {} try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: "longtask", buffered: true }); } catch (e) {}`;
const site = await serveNew();
let b; for (;;) { try { b = await launch(out, { maxMinutes: 9, url: "about:blank", timeoutMs: 30000 }); break; } catch (e) { if (!/Another browser test/.test(String(e))) throw e; await new Promise(r => setTimeout(r, 1500)); } }
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: seed });
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    if (process.env.SLOW) await b.send("Emulation.setCPUThrottlingRate", { rate: +process.env.SLOW });
    await b.send("Page.navigate", { url: site.url + "/#home" });
    await b.sleep(4000);
    await b.ev(`Campaign.ready()`); await b.sleep(1500);
    // one step: run `go`, wait two frames and a task, report ms and the long tasks since
    const step = async (name, go) => {
        const r = await b.ev(`(async()=>{ window.__lt.length = 0; window.__loaf.length = 0; window.__rec = true; performance.mark("S:${name}"); const t0 = performance.now(); ${go}; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const t1 = performance.now(); performance.mark("F:${name}"); window.__rec = false; await new Promise(r => setTimeout(r, 900)); return JSON.stringify({ ms: Math.round(t1 - t0), lt: window.__lt.slice(), loaf: window.__loaf.slice() }); })()`);
        if (typeof r !== "string") { console.log("EV", JSON.stringify(r).slice(0, 600), JSON.stringify(b.errors.slice(0, 3)).slice(0, 600)); process.exit(1); } return JSON.parse(r);
    };
    const steps = [
        ["home>daily", `location.hash = "#daily"`], ["daily>stats", `location.hash = "#stats"`], ["stats>campaign", `location.hash = "#campaign"`],
        ["campaign>level garden", `Campaign.play("garden", 1)`], ["level>campaign", `location.hash = "#campaign"`], ["campaign>level snow", `Campaign.play("snow", 1)`],
        ["level snow>level space", `Campaign.play("space", 1)`], ["level space>level hollow", `Campaign.play("hollow", 1)`], ["level hollow>home", `location.hash = "#home"`],
    ];
    const res = {};
    const tev = []; if (process.env.TIMELINE) { b.on("Tracing.dataCollected", p => tev.push(...p.value)); await b.send("Tracing.start", { categories: "devtools.timeline,blink.user_timing", transferMode: "ReportEvents" }); }
    if (process.env.PROFILE) { await b.send("Profiler.enable"); await b.send("Profiler.setSamplingInterval", { interval: 200 }); await b.send("Profiler.start"); }
    for (let r = 0; r < rounds; r++) for (const [name, go] of steps) {
        const x = await step(name, go); (res[name] ||= []).push(x);
        await b.sleep(1200);
        if (process.env.TRACE) { const f = JSON.parse(await b.ev(`JSON.stringify([...(window.__forced || new Map()).entries()])`)); res[name].forced = (res[name].forced || []).concat(f); await b.ev(`window.__forced.clear()`); }
    }
    for (const [name] of steps) console.log(name.padEnd(26), "ms median", med(res[name].map(x => x.ms)), "max", Math.max(...res[name].map(x => x.ms)), "| longtasks per switch", med(res[name].map(x => x.lt.length)), "longest", Math.max(0, ...res[name].flatMap(x => x.lt)));
    if (process.env.TIMELINE) { let done; const fin = new Promise(r => { done = r; }); b.on("Tracing.tracingComplete", () => done()); await b.send("Tracing.end"); await fin; const marks = tev.filter(e => e.name && /^[SF]:/.test(e.name)); console.log("TIMELINE per switch: ms inside [start, first frame], median over rounds"); for (const [name] of steps) { const S = marks.filter(e => e.name === "S:" + name).map(e => e.ts).sort((x, y) => x - y), F = marks.filter(e => e.name === "F:" + name).map(e => e.ts).sort((x, y) => x - y); const per = {}; S.forEach((s0, i) => { const f0 = F[i]; const sums = {}; for (const e of tev) if (e.ph === "X" && e.dur && e.ts >= s0 && e.ts <= f0 && /^(UpdateLayoutTree|Layout|PrePaint|Paint|Layerize|Commit|FunctionCall|EvaluateScript|HitTest|UpdateLayer)$/.test(e.name)) { sums[e.name] = (sums[e.name] || 0) + e.dur / 1000; if (e.name === "UpdateLayoutTree") sums.els = (sums.els || 0) + ((e.args && e.args.elementCount) || 0); } for (const k of Object.keys(sums)) (per[k] ||= []).push(sums[k]); }); console.log(name.padEnd(24), Object.entries(per).map(([k, v]) => k.replace("UpdateLayoutTree", "style") + " " + Math.round(med(v))).join("  ")); }
    }
    if (process.env.TRACE) for (const [name] of steps) { const m = new Map(); for (const [k, v] of res[name].forced || []) { const o = m.get(k) || { n: 0, ms: 0 }; o.n += v.n; o.ms += v.ms; m.set(k, o); } console.log("FORCED " + name); for (const [k, v] of [...m.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 4)) console.log("  " + (v.ms / rounds).toFixed(1).padStart(6) + "ms/switch x" + (v.n / rounds).toFixed(0) + "  " + k.slice(0, 330)); }
    if (process.env.LOAF) for (const [name] of steps) { const l = res[name][res[name].length - 1].loaf; console.log(name, JSON.stringify(l).slice(0, 900)); }
    if (process.env.PROFILE) { const st = await b.send("Profiler.stop"); const p = (st.result || st).profile; const byId = new Map(p.nodes.map(n => [n.id, n])), self = new Map(); p.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (p.timeDeltas[i] || 0) / 1000); }); console.log("SELF (ms, all rounds)"); for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log(String(Math.round(v)).padStart(6), k); }
    console.log("errors", JSON.stringify(b.errors.slice(0, 5)));
} finally { await b.close(); site.close(); }
