// The performance overlay. Off unless the address has ?perf (or localStorage "schmoll.perf" is "1"; ?perf=0 turns it
// off again), so a normal visit pays nothing: this file returns at once. When it's on it must load before every other
// script (it's in the <head>), because it wraps requestAnimationFrame, the timers and addEventListener to learn who
// is using the frame.
//
//   fps / frame ms        how long frames take, and the slowest 1% (the stutters)
//   JS by caller          the time each animation loop's code takes per frame, named by file:line
//   page                  elements, listeners, running intervals and timeouts, memory: the things that grow in a
//                         long session
//   Perf.report()         everything as one object (the automated tests read it); Perf.history has one row a second
(() => {
    let saved = false;
    try { saved = localStorage.getItem("schmoll.perf") === "1"; } catch (e) { /* storage may be blocked */ }
    const on = /[?&]perf(=(?!0)|&|$)/.test(location.search) || (saved && !/[?&]perf=0/.test(location.search));
    try {
        if (/[?&]perf=0/.test(location.search)) localStorage.removeItem("schmoll.perf");
        else if (/[?&]perf/.test(location.search)) localStorage.setItem("schmoll.perf", "1");
    } catch (e) { /* storage may be blocked */ }
    if (!on) return;

    const now = () => performance.now();
    const WINDOW = 600;                        // frames kept for the percentiles
    const frames = [];                          // [delta ms, js ms] per frame
    const by = new Map();                       // caller -> { ms, n, max } since the last reset
    const timers = { interval: new Map(), timeout: new Map() };     // id -> caller, while running
    const listeners = new Map();                // "type" -> live count
    const listenerRecords = new WeakMap();       // target -> type -> listener -> capture -> record
    let listenerTotal = 0, longTaskCount = 0, longTaskMs = 0;
    let jsThisFrame = 0, last = 0, since = now(), rafCalls = 0, lastRaf = 0;
    const history = [];
    // Long tasks are the browser's own signal for main-thread stalls over 50 ms (where supported).
    try {
        if (typeof PerformanceObserver === "function") {
            const observer = new PerformanceObserver(entries => {
                for (const entry of entries.getEntries()) { longTaskCount++; longTaskMs += entry.duration; }
            });
            observer.observe({ entryTypes: ["longtask"] });
        }
    } catch (e) { /* long-task entries aren't supported in every browser */ }

    // who registered a callback: the first stack line that isn't this file, as "file:line"
    function caller() {
        const lines = (new Error().stack || "").split("\n");
        for (let i = 2; i < lines.length; i++) {
            if (lines[i].includes("perf")) continue;
            const m = /([\w.-]+?)(?:-[0-9a-f]{32})?\.js:(\d+):\d+/.exec(lines[i]);
            if (m) return m[1] + ":" + m[2];
        }
        return "?";
    }
    function record(who, ms) {
        const r = by.get(who) || { ms: 0, n: 0, max: 0 };
        r.ms += ms; r.n++; if (ms > r.max) r.max = ms;
        by.set(who, r);
    }
    function charge(who, ms) {
        record(who, ms);
        jsThisFrame += ms;
    }

    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => {
        const who = caller();
        rafCalls++;
        return raf(ts => { const t = now(); try { cb(ts); } finally { charge("raf " + who, now() - t); } });
    };

    const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
    window.setInterval = (cb, ms, ...a) => {
        const who = caller();
        const id = si(typeof cb === "function" ? (...x) => { const t = now(); try { cb(...x); } finally { charge("interval " + who, now() - t); } } : cb, ms, ...a);
        timers.interval.set(id, who + " /" + ms + "ms");
        return id;
    };
    window.clearInterval = id => { timers.interval.delete(id); return ci(id); };
    const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
    window.setTimeout = (cb, ms, ...a) => {
        if (typeof cb !== "function") return st(cb, ms, ...a);
        const who = caller();
        let id;
        id = st((...x) => { timers.timeout.delete(id); const t = now(); try { cb(...x); } finally { charge("timeout " + who, now() - t); } }, ms, ...a);
        timers.timeout.set(id, who);
        return id;
    };
    window.clearTimeout = id => { timers.timeout.delete(id); return ct(id); };

    const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
    const captureOf = opt => typeof opt === "boolean" ? opt : !!(opt && opt.capture);
    function recordFor(target, type, fn, capture) {
        const types = listenerRecords.get(target), byFn = types && types.get(type), byCapture = byFn && byFn.get(fn);
        return byCapture && byCapture.get(capture);
    }
    function forget(target, type, fn, capture, rec) {
        const types = listenerRecords.get(target), byFn = types && types.get(type), byCapture = byFn && byFn.get(fn);
        if (!byCapture || byCapture.get(capture) !== rec) return;
        byCapture.delete(capture);
        if (!byCapture.size) byFn.delete(fn);
        if (!byFn.size) types.delete(type);
        listenerTotal = Math.max(0, listenerTotal - 1);
        listeners.set(type, Math.max(0, (listeners.get(type) || 0) - 1));
        if (rec.signal && rec.abort) rem.call(rec.signal, "abort", rec.abort);
    }
    EventTarget.prototype.addEventListener = function (type, fn, opt) {
        if (fn == null) return add.call(this, type, fn, opt);
        const capture = captureOf(opt), options = typeof opt === "object" && opt ? opt : {};
        if (options.signal && options.signal.aborted) return add.call(this, type, fn, opt);
        // The DOM ignores a second registration of the same listener and capture mode.
        if (recordFor(this, type, fn, capture)) return;
        const rec = { wrapper: null, signal: options.signal || null, abort: null };
        const who = caller();
        rec.wrapper = function (...args) {
            if (options.once) forget(this, type, fn, capture, rec);
            const t = now();
            try {
                if (typeof fn === "function") return fn.apply(this, args);
                return fn.handleEvent.apply(fn, args);
            } finally { charge("event " + type + " " + who, now() - t); }
        };
        const result = add.call(this, type, rec.wrapper, opt);
        let types = listenerRecords.get(this);
        if (!types) { types = new Map(); listenerRecords.set(this, types); }
        let byFn = types.get(type);
        if (!byFn) { byFn = new Map(); types.set(type, byFn); }
        let byCapture = byFn.get(fn);
        if (!byCapture) { byCapture = new Map(); byFn.set(fn, byCapture); }
        byCapture.set(capture, rec);
        listenerTotal++;
        listeners.set(type, (listeners.get(type) || 0) + 1);
        if (rec.signal) {
            rec.abort = () => forget(this, type, fn, capture, rec);
            add.call(rec.signal, "abort", rec.abort, { once: true });
            if (rec.signal.aborted) rec.abort();
        }
        return result;
    };
    EventTarget.prototype.removeEventListener = function (type, fn, opt) {
        const capture = captureOf(opt), rec = fn && recordFor(this, type, fn, capture);
        if (!rec) return rem.call(this, type, fn, opt);
        forget(this, type, fn, capture, rec);
        return rem.call(this, type, rec.wrapper, capture);
    };

    const pct = (arr, p) => { if (!arr.length) return 0; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
    const count = o => [...o.values()].reduce((a, b) => a + b, 0);
    function groupTimers(m) { const g = {}; for (const w of m.values()) g[w] = (g[w] || 0) + 1; return Object.entries(g).sort((a, b) => (b[1] as any) - (a[1] as any)); }

    function report() {
        const d = frames.map(f => f[0]), js = frames.map(f => f[1]);
        const avg = d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
        const secs = Math.max(0.001, (now() - since) / 1000);
        const callers = [...by.entries()].map(([k, v]) => ({ who: k, msPerSec: v.ms / secs, perSec: v.n / secs, avg: v.ms / v.n, max: v.max })).sort((a, b) => b.msPerSec - a.msPerSec);
        const mem = (performance as any).memory ? (performance as any).memory.usedJSHeapSize / 1048576 : null;
        return {
            fps: avg ? 1000 / avg : 0, frameMs: avg, p95: pct(d, 0.95), p99: pct(d, 0.99), worst: d.length ? Math.max(...d) : 0,
            jsMs: js.length ? js.reduce((a, b) => a + b, 0) / js.length : 0, slow: d.filter(x => x > 1000 / 120 * 1.5).length / Math.max(1, d.length),
            nodes: document.getElementsByTagName("*").length, canvases: document.getElementsByTagName("canvas").length,
            listeners: listenerTotal, intervals: timers.interval.size, timeouts: timers.timeout.size, heapMB: mem,
            longTasks: longTaskCount, longTaskMs,
            callers, intervalList: groupTimers(timers.interval), listenerTypes: [...listeners.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
        };
    }
    function reset() { by.clear(); frames.length = 0; longTaskCount = 0; longTaskMs = 0; since = now(); }

    // the frame clock: every frame, how long since the last and how much of it was our callbacks
    const tick = ts => {
        if (last) { frames.push([ts - last, jsThisFrame]); if (frames.length > WINDOW) frames.shift(); }
        last = ts; jsThisFrame = 0;
        raf(tick);
    };
    raf(tick);

    let box = null, text = null;
    function build() {
        box = document.createElement("div");
        const s = box.style;
        s.cssText = "position:fixed;left:6px;bottom:6px;z-index:2147483647;pointer-events:none;background:rgba(0,0,0,.78);color:#9f9;font:11px/1.35 ui-monospace,Consolas,monospace;padding:6px 8px;border-radius:6px;max-width:360px;white-space:pre";
        text = document.createTextNode("");
        box.appendChild(text);
        document.body.appendChild(box);
    }
    const f1 = v => v.toFixed(1);
    function paint() {
        const r = report();
        const lines = [
            `${Math.round(r.fps)} fps  ${f1(r.frameMs)} ms  1% ${f1(r.p99)}  worst ${f1(r.worst)}  slow ${Math.round(r.slow * 100)}%`,
            `JS in frames ${f1(r.jsMs)} ms   nodes ${r.nodes}  canvases ${r.canvases}`,
            `listeners ${r.listeners}  intervals ${r.intervals}  timeouts ${r.timeouts}` + (r.heapMB == null ? "" : `  heap ${Math.round(r.heapMB)} MB`),
            `long tasks ${r.longTasks}  ${f1(r.longTaskMs)} ms total`
        ];
        for (const c of r.callers.slice(0, 7)) lines.push(`${f1(c.msPerSec).padStart(6)} ms/s ${String(Math.round(c.perSec)).padStart(4)}/s  ${c.who}`);
        text.nodeValue = lines.join("\n");
    }
    const sample = () => {
        const r = report();
        history.push({ t: Math.round((now() - since) / 1000), fps: +r.fps.toFixed(1), p99: +r.p99.toFixed(1), jsMs: +r.jsMs.toFixed(2), nodes: r.nodes, listeners: r.listeners,
            intervals: r.intervals, timeouts: r.timeouts, canvases: r.canvases, heapMB: r.heapMB == null ? null : Math.round(r.heapMB),
            longTasks: r.longTasks, longTaskMs: +r.longTaskMs.toFixed(1) });
        if (history.length > 7200) history.shift();
    };
    const start = () => { build(); si(paint, 250); si(sample, 1000); };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

    (window as any).Perf = { report, reset, history, measure: (who, ms) => record(who, ms), show: () => { if (box) box.hidden = false; }, hide: () => { if (box) box.hidden = true; } };
})();
