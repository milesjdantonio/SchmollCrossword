// Built on its own into js/rive-worker.js (a classic worker script). It draws the wins' Rive pieces (rive/*.riv) on
// OffscreenCanvases, off the main thread: a wreath or a pair of tikis drawn on the page took half of a phone's frames.
// The page (effects/anim.ts) tells it what to draw; nothing here touches the DOM.
//
//   { type: "init", base }                         the page's address, which files are loaded from
//   { type: "warm", names }                        load these pieces (and the runtime) ahead
//   { type: "play", id, canvas, name, artboard, machine, w, h, inputs }     draw a piece until it's stopped
//   { type: "twin", id, of, canvas }              show piece "of" on a second canvas as well, without drawing it twice
//   { type: "size", id, w, h }                     the canvas changed size (in its own pixels)
//   { type: "set", id, name, value } / { type: "fire", id, name }           a state machine input
//   { type: "stop", id }
// It answers { type: "ready", id } when a piece's first frame is drawn, { type: "bad", id, error } if a piece can't be
// played, or { type: "failed", error } if none can (the page then draws them itself).

/* eslint-disable @typescript-eslint/no-explicit-any */
const me = self as any;
const post = (m: object) => me.postMessage(m);
let base = "", runtime: Promise<any> | null = null, raf = 0;
const files = new Map<string, Promise<any>>();
const pieces = new Map<number, any>();

function load() {
    if (!runtime) {
        runtime = (async () => {
            me.importScripts(new URL("vendor/rive/rive.js", base).href);
            me.rive.RuntimeLoader.setWasmUrl(new URL("vendor/rive/rive.wasm", base).href);
            return me.rive.RuntimeLoader.awaitInstance();
        })();
        runtime.catch(err => post({ type: "failed", error: String((err && err.message) || err) }));
    }
    return runtime;
}
// Every piece fills curved shapes with round and straight gradients, see-through and solid. The first one a new browser is asked for
// holds the page up for about 0.15 s while the graphics driver prepares it, so one of each is drawn, unseen, while the
// puzzle opens instead of in the middle of a win.
let shaded = false;
function shade() {
    if (shaded) return;
    shaded = true;
    try {
        const cv = new OffscreenCanvas(256, 256), g = cv.getContext("2d");
        if (!g) return;
        for (const [round, end] of [[1, "rgba(40,60,90,0)"], [1, "#28465a"], [0, "rgba(40,60,90,0)"], [0, "#28465a"]] as [number, string][]) {
            const gr = round ? g.createRadialGradient(128, 128, 0, 128, 128, 110) : g.createLinearGradient(20, 0, 236, 0);
            gr.addColorStop(0, "#fff");
            gr.addColorStop(0.5, "#8ac");
            gr.addColorStop(1, end);
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(20, 128);
            g.bezierCurveTo(20, 40, 236, 40, 236, 128);
            g.bezierCurveTo(236, 200, 20, 200, 20, 128);
            g.fill();
        }
        createImageBitmap(cv).then(b => b.close(), () => null);
    } catch { /* it's only a head start */ }
}
function file(name: string) {
    let f = files.get(name);
    if (!f) {
        f = Promise.all([load(), fetch(new URL(`rive/${name}.riv`, base).href).then(r => { if (!r.ok) throw new Error("status " + r.status); return r.arrayBuffer(); })])
            .then(([rt, buf]) => rt.load(new Uint8Array(buf)));
        f.catch(() => files.delete(name));
        files.set(name, f);
    }
    return f;
}

function input(p: any, name: string) {
    for (let i = 0; i < p.sm.inputCount(); i++) { const x = p.sm.input(i); if (x.name === name) return x; }
    return null;
}
function set(p: any, rt: any, name: string, value: unknown) {
    const x = input(p, name);
    if (x) (x.type === rt.SMIInput.number ? x.asNumber() : x.asBool()).value = value;
}

// a piece that can't be drawn here goes back to the page, and so do its twins
function bad(id: number, err: unknown) {
    const error = String((err && (err as Error).message) || err);
    for (const q of [...pieces.values()]) if (q.of === id) { pieces.delete(q.id); post({ type: "bad", id: q.id, error }); }
    post({ type: "bad", id, error });
}
// (a piece whose box has gone, left partway through, measures nothing, and an empty canvas can't be copied)
const side = (n: number) => Math.max(1, n || 0);
async function play(m: any) {
    const p: any = { id: m.id, canvas: m.canvas, w: side(m.w), h: side(m.h), last: 0, wait: 0, stopped: false, early: [] };
    pieces.set(m.id, p);
    try {
        const [rt, f] = await Promise.all([load(), file(m.name)]);
        if (p.stopped) return;
        p.rt = rt;
        p.board = f.artboardByName(m.artboard);
        p.sm = new rt.StateMachineInstance(p.board.stateMachineByName(m.machine), p.board);
        for (const [k, v] of Object.entries(m.inputs || {})) set(p, rt, k, v);
        for (const act of p.early) act();
        p.canvas.width = p.w; p.canvas.height = p.h;
        p.pen = rt.makeRenderer(p.canvas);
        if (!raf) raf = requestAnimationFrame(frame);
    } catch (err) {
        pieces.delete(m.id);
        bad(m.id, err);
    }
}
function draw(p: any, now: number) {
    const rt = p.rt, dt = p.last ? Math.min(0.25, (now - p.last) / 1000) : 0;
    p.last = now;
    if (p.canvas.width !== p.w || p.canvas.height !== p.h) { p.canvas.width = p.w; p.canvas.height = p.h; }
    p.sm.advanceAndApply(dt);
    p.pen.clear();
    p.pen.save();
    p.pen.align(rt.Fit.contain, rt.Alignment.center, { minX: 0, minY: 0, maxX: p.w, maxY: p.h }, p.board.bounds);
    p.board.draw(p.pen);
    p.pen.restore();
    p.pen.flush();
}
// a twin's picture is taken from the piece it copies, once that's drawn
function copy(q: any, first: number[]) {
    const p = pieces.get(q.of);
    if (!p || !p.shown) return;
    const c = q.canvas;
    if (c.width !== p.canvas.width || c.height !== p.canvas.height) { c.width = p.canvas.width; c.height = p.canvas.height; } else q.g.clearRect(0, 0, c.width, c.height);
    q.g.drawImage(p.canvas, 0, 0);
    if (!q.shown) { q.shown = true; first.push(q.id); }
}
let paintedAt = 0, least = 0;                                      // (least: ms between two pictures, a little under a step of the rate asked for)
let skip = false, slow = 0, gap = 1000 / 60, lastAt = 0;           // (gap: ms between the screen's frames)
function frame(now: number) {
    raf = 0;
    const live = [...pieces.values()].filter(p => p.pen);
    if (!live.length) return;
    raf = requestAnimationFrame(frame);
    // a device that needs most of a frame for the pieces draws them on every second one: even, and gentler on its battery
    gap = lastAt ? gap + (Math.min(40, now - lastAt) - gap) * 0.1 : gap;
    lastAt = now;
    if (now - paintedAt < least) return;
    paintedAt = now;
    if (slow > gap * 0.55 && (skip = !skip)) return;
    const t = performance.now(), first: number[] = [];
    for (const p of live) {
        try { draw(p, now); if (!p.shown) { p.shown = true; first.push(p.id); } }
        catch (err) { drop(p); bad(p.id, err); }
    }
    live[0].rt.resolveAnimationFrame();                  // (the pieces' queued drawing is carried out here)
    for (const q of [...pieces.values()]) if (q.of) copy(q, first);
    slow += (performance.now() - t - slow) * 0.15;
    for (const id of first) post({ type: "ready", id });
}
function drop(p: any) {
    pieces.delete(p.id);
    p.stopped = true;
    for (const x of [p.pen, p.sm, p.board]) try { if (x) x.delete(); } catch { /* already gone */ }
    p.pen = null;
}

self.onmessage = (e: MessageEvent) => {
    const m = e.data, p = pieces.get(m.id);
    if (m.type === "init") base = m.base;
    else if (m.type === "warm") { shade(); load().catch(() => null); for (const n of m.names) file(n).catch(() => null); }
    else if (m.type === "play") { least = m.fps < 120 ? 1000 / m.fps - 4.5 : 0; void play(m); }
    else if (m.type === "twin") pieces.set(m.id, { id: m.id, of: m.of, canvas: m.canvas, g: m.canvas.getContext("2d") });
    else if (!p) return;
    else if (m.type === "size") { p.w = side(m.w); p.h = side(m.h); }
    else if (m.type === "stop") drop(p);
    else if (!p.of) {
        const act = () => { if (m.type === "set") set(p, p.rt, m.name, m.value); else { const x = input(p, m.name); if (x) x.asTrigger().fire(); } };
        if (p.sm) act(); else p.early.push(act);
    }
};
