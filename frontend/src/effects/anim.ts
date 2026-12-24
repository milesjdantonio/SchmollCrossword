// Rive and Motion, the two animation libraries (self-hosted in vendor/, MIT): loaded the first time something needs
// them, never with the page.
//   Anim.motion()                 the Motion library (motion.dev): animate(), stagger(), spring for page elements
//   Anim.rive()                   the Rive runtime (vendor/rive/rive.js + rive.wasm)
//   Anim.warm()                   start loading both now (while Home is idle), so the first win doesn't wait
//   Anim.play(name, opts)         plays rive/<name>.riv over the page and resolves when it's done:
//       rect: { x, y, w, h }      where (page coordinates; default the whole window)
//       artboard, machine         which artboard and state machine (default "Main" and "Main")
//       ms                        how long it plays before it fades out (default 3000)
//       follow: el                keep it over this element while it moves (the board)
//       inputs: { name: value }   state machine inputs to set once it's loaded
//       twin: handle              the same piece as that one, which is playing: shown twice, drawn once
//     returns { done, fire(name), set(name, value), stop() }; done resolves to false if it couldn't play
// The .riv files are made in code by tools/rive (art scripts -> build.mjs), in the same style as the canvas scenes.
// The pieces are drawn in a worker (art/lazy/rive-worker.ts) where the browser can, and on the page otherwise.
// The runtime is the "canvas-lite" build, changed never to open WebGL: a .riv file must not use text, images or feather
// (tools/rive turns soft lines into stacked strokes).
export function startAnim() {
    let riveP = null, motionP = null;
    const script = (src: string) => new Promise((ok, fail) => {
        const s = document.createElement("script");
        s.src = src; s.async = true;
        s.onload = ok; s.onerror = () => fail(new Error("couldn't load " + src));
        document.head.appendChild(s);
    });
    function rive() {
        if (!riveP) riveP = script("vendor/rive/rive.js").then(() => {
            const r = (window as any).rive;
            r.RuntimeLoader.setWasmUrl("vendor/rive/rive.wasm");
            r.Rive.suppressDeprecationWarnings = ["default-state-machine", "state-machine-inputs", "state-machines-param"];
            return r;
        }).catch(err => { riveP = null; throw err; });
        return riveP;
    }
    function motion() {
        if (!motionP) motionP = script("vendor/motion/motion.js").then(() => (window as any).Motion).catch(err => { motionP = null; throw err; });
        return motionP;
    }
    // The worker that draws the pieces: one, started the first time it's wanted. If it fails, the pieces are drawn on the page.
    let worker: Worker | null = null, broken = false, lastId = 0;
    const playing = new Map();           // id -> what to do with the worker's answer about that piece
    const inWorker = () => !broken && !window.location.search.includes("noworker") && typeof Worker === "function" && "OffscreenCanvas" in window
        && typeof HTMLCanvasElement !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
    function breakWorker(why) {
        if (broken) return;
        broken = true;
        console.warn("rive worker", why);
        if (worker) worker.terminate();
        worker = null;
        for (const answer of [...playing.values()]) answer("failed");
        playing.clear();
    }
    function riveWorker() {
        if (worker) return worker;
        const el = document.querySelector<HTMLLinkElement>('link[data-lazy="rive-worker"]');
        worker = new Worker(el ? el.href : "js/rive-worker.js");
        worker.onmessage = e => {
            const m = e.data;
            if (m.type === "failed") breakWorker(m.error);
            else if (playing.has(m.id)) playing.get(m.id)(m.type, m.error);
        };
        worker.onerror = e => breakWorker(e.message || "worker error");
        worker.postMessage({ type: "init", base: document.baseURI });
        return worker;
    }
    const files = new Map();             // name -> the .riv's bytes (fetched once)
    const bytes = (name: string) => {
        if (!files.has(name)) files.set(name, fetch(`rive/${name}.riv`).then(r => { if (!r.ok) throw new (Error as any)(r.status); return r.arrayBuffer(); }).catch(err => { files.delete(name); throw err; }));
        return files.get(name);
    };
    // Canvases are kept and used again: each new one meant a new WebGL context for Rive, which stalled the first
    // frames of every win. The warm-up (while Home is idle) makes the first one, so even the first win doesn't wait.
    const spare = [];
    function canvas() {
        const cv = spare.pop() || document.createElement("canvas");
        cv.className = "anim-riv";
        cv.setAttribute("aria-hidden", "true");
        return cv;
    }
    function release(cv: HTMLCanvasElement) { cv.remove(); if (spare.length < 3) spare.push(cv); }
    let warmed = false;
    function warm(names = []) {
        if (inWorker()) {
            motion().catch(() => null);
            try { riveWorker().postMessage({ type: "warm", names }); return; } catch (err) { breakWorker(err); }
        }
        const ready = rive().then(r => (r.RuntimeLoader.awaitInstance ? r.RuntimeLoader.awaitInstance() : null).then(() => r)).catch(() => null);
        motion().catch(() => null);
        for (const n of names) bytes(n).catch(() => null);
        if (warmed || !names.length) return;
        warmed = true;
        Promise.all([ready, bytes(names[0])]).then(([R, buf]) => {
            if (!R) return;
            const cv = canvas();
            cv.width = cv.height = 8;
            let inst = null;
            try {
                // (it plays for two frames: the graphics shaders are built on the first one drawn, and building them
                // at the win froze the page for a tenth of a second)
                const done = () => { try { inst.cleanup(); } catch (err) { /* gone */ } release(cv); };
                inst = new R.Rive({ buffer: buf.slice(0), canvas: cv, autoplay: true,
                    onLoad: () => { try { inst.resizeDrawingSurfaceToCanvas(1); } catch (err) { /* gone */ } requestAnimationFrame(() => requestAnimationFrame(done)); },
                    onLoadError: () => release(cv) });
            } catch (err) { release(cv); }
        }).catch(() => null);
    }

    function play(name: string, { rect = null, artboard = "Main", machine = "Main", ms = 3000, follow = null, inputs = {}, z = 950, fadeMs = 400, flip = false, twin = null } = {}) {
        const none = { done: Promise.resolve(false), fire() {}, set() {}, stop() {} };
        if (U.motion() === "still") return none;
        let cv = canvas();
        const dress = () => Object.assign(cv.style, { position: "fixed", pointerEvents: "none", zIndex: String(z), opacity: "0", transition: `opacity ${fadeMs}ms ease`, transform: flip ? "scaleX(-1)" : "" });
        cv.style.cssText = "";
        dress();
        // drawn in the worker: the piece's number there, 0 while it's drawn on the page
        let far = 0;
        const place = () => {
            const r = follow ? follow.getBoundingClientRect() : null;
            const box = rect ? (typeof rect === "function" ? rect(r) : rect) : r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight };
            Object.assign(cv.style, { left: "0", top: "0", translate: `${box.x}px ${box.y}px`, width: box.w + "px", height: box.h + "px" });
            // (a piece that fills most of the screen is drawn at 1x: at 1.5x it was most of a win's cost)
            const big = box.w * box.h > innerWidth * innerHeight * 0.4, d = Math.min(big ? 1 : 1.5, devicePixelRatio || 1), w = Math.round(box.w * d), h = Math.round(box.h * d);
            dpr = d;
            // (a shaking board changes size a little on every frame, and a new size throws the picture away: only a real change counts)
            const other = (now: number, was: number) => Math.abs(now - was) > was * 0.05;
            if (far) { if (other(w, farW) || other(h, farH)) { farW = w; farH = h; worker.postMessage({ type: "size", id: far, w, h }); } return; }
            if (other(w, cv.width) || other(h, cv.height)) { cv.width = w; cv.height = h; if (inst) inst.resizeDrawingSurfaceToCanvas(d); }
        };
        let dpr = 1, farW = 0, farH = 0;
        let inst = null, stopped = false, raf = 0, lifeTimer = 0, finish, untrack = () => {};
        const done = new Promise(res => { finish = res; });
        const stop = (ok = true) => {
            if (stopped) return;
            stopped = true;
            cancelAnimationFrame(raf);
            clearTimeout(lifeTimer);
            untrack();                         // stopping also removes the follow listeners; the cancelled RAF cannot do it later
            cv.style.opacity = "0";
            setTimeout(() => {
                if (far) { if (worker) worker.postMessage({ type: "stop", id: far }); playing.delete(far); cv.remove(); }     // (its canvas belongs to the worker for good)
                else { try { inst && inst.cleanup(); } catch (err) { /* already gone */ } release(cv); }
                finish(ok);
            }, fadeMs);
        };
        place();
        document.body.appendChild(cv);
        // following an element: measured every fourth frame, and at once after a scroll or a resize (measuring every
        // frame made the browser lay the page out again each frame)
        if (follow) {
            let n = 0, jolt = true;
            const now = () => { jolt = true; };
            addEventListener("scroll", now, { passive: true, capture: true });
            addEventListener("resize", now);
            untrack = () => {
                removeEventListener("scroll", now, { capture: true });
                removeEventListener("resize", now);
                untrack = () => {};
            };
            const track = () => {
                if (stopped) { untrack(); return; }
                if (jolt || ++n % 4 === 0) { jolt = false; place(); }
                raf = requestAnimationFrame(track);
            };
            raf = requestAnimationFrame(track);
        }
        const shown = () => { cv.style.opacity = "1"; lifeTimer = setTimeout(() => stop(true), ms); };
        const onPage = () => Promise.all([rive(), bytes(name)]).then(([R, buf]) => {
            if (stopped) return;
            inst = new R.Rive({
                buffer: buf.slice(0), canvas: cv, artboard, stateMachines: machine, autoplay: true,
                layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.Center }),
                onLoad: () => {
                    if (stopped) return;
                    inst.resizeDrawingSurfaceToCanvas(dpr);
                    for (const [k, v] of Object.entries(inputs)) handle.set(k, v);
                    shown();
                },
                onLoadError: () => stop(false)
            });
        }).catch(err => { console.warn("rive", name, err && err.message); stop(false); });
        if (inWorker()) {
            try {
                const w = riveWorker(), off = (cv as any).transferControlToOffscreen(), id = ++lastId;
                farW = off.width; farH = off.height; far = id;
                playing.set(id, (what: string, error?: string) => {
                    if (stopped) return;
                    if (what === "ready") shown();
                    else if (what === "bad") { console.warn("rive", name, error); stop(false); }
                    else {                                    // the worker is gone: a canvas the page can draw on takes this one's place
                        const old = cv;
                        clearTimeout(lifeTimer);
                        far = 0;
                        cv = canvas(); cv.style.cssText = ""; dress();
                        old.replaceWith(cv);
                        place();
                        onPage();
                    }
                });
                if (twin && twin.id && playing.has(twin.id)) w.postMessage({ type: "twin", id, of: twin.id, canvas: off }, [off]);
                else w.postMessage({ type: "play", id, canvas: off, name, artboard, machine, w: farW, h: farH, inputs }, [off]);
            } catch (err) { breakWorker(err); if (!far) onPage(); }
        } else onPage();
        const input = (n: string) => { try { return (inst && inst.stateMachineInputs(machine) || []).find(i => i.name === n); } catch (err) { return null; } };
        const handle = {
            done, id: far,
            fire(n) { if (far) { worker.postMessage({ type: "fire", id: far, name: n }); return; } const i = input(n); if (i && i.fire) i.fire(); },
            set(n: string, v) { if (far) { worker.postMessage({ type: "set", id: far, name: n, value: v }); return; } const i = input(n); if (i) i.value = v; },
            stop: () => stop(true)
        };
        return handle;
    }
    return { rive, motion, warm, play };
}
