// The world background drawn in a worker (art/lazy/scene-worker.ts, built as js/scene-worker.js), on an OffscreenCanvas
// of its own laid over the page's #world-bg. The page's main thread then only passes on the pointer and a few facts
// (hidden, covered, typing); a heavy scene no longer costs it frames. Worlds whose scene is not in the worker, or a
// browser without OffscreenCanvas or workers, keep drawing on the page as before (effects/worlds.ts).
//
// No gap on the way in or out: the page canvas stays on screen until the worker's first frame of the new scene has
// arrived, and if that doesn't come within FIRST_FRAME ms (or the worker errors) the page draws the scene itself.
import { WORKER_WORLDS } from "../art/scenes/worker-ids";

const IN_WORKER = new Set(WORKER_WORLDS);
const FIRST_FRAME = 3000;

export interface Remote {
    wants(id: string): boolean;
    /** show this world's scene from the worker; false if the worker can't be had (the page draws it itself) */
    use(id: string, view: { theme: string; motion: string; W: number; H: number; dpr: number; plain: boolean; fps: number; calm: boolean }): boolean;
    /** the page canvas takes over (the caller has drawn it already) */
    hide(): void;
    size(W: number, H: number, dpr: number): void;
    input(i: { tx: number; ty: number; stage: number; bare?: boolean; scroll: number }): void;
    run(on: boolean): void;
    typing(): void;
    /** at most this many frames a second (0: as usual) */
    pace(fps: number): void;
    motion(m: string): void;
    /** a message for the worker's scene (the volcano's eruption) */
    send(m: object): void;
    /** messages the scene sends back: { name, data } */
    onLink(fn: (name: string, data: any) => void): void;
    readonly active: boolean;
}

export function startRemote(main: HTMLCanvasElement, onFail: () => void): Remote {
    let worker: Worker | null = null, canvas: HTMLCanvasElement | null = null, failed = false, active = false, lastTyping = 0;
    let wanted = "", running = true, waiting = false, timer = 0, link: (name: string, data: any) => void = () => {};
    // (?noworker in the address keeps every scene on the page: for comparing the two)
    const capable = () => !failed && !window.location.search.includes("noworker") && typeof Worker === "function" && typeof OffscreenCanvas === "function"
        && typeof HTMLCanvasElement !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;

    function url() {
        const el = document.querySelector<HTMLLinkElement>('link[data-lazy="scene-worker"]');
        return el ? el.href : "js/scene-worker.js";
    }
    // the first frame is awaited only while the worker is meant to be drawing
    // (started once and left running: asking again, as the page does whenever it changes, must not push the deadline back)
    function arm() {
        if (waiting && running) { if (!timer) timer = window.setTimeout(() => fail("no first frame in " + FIRST_FRAME + " ms"), FIRST_FRAME); }
        else { clearTimeout(timer); timer = 0; }
    }
    const disarm = () => { clearTimeout(timer); timer = 0; };
    function fail(why: unknown) {
        if (failed) return;
        failed = true;
        console.error("scene worker", why);
        disarm();
        if (worker) worker.terminate();
        worker = null;
        waiting = false;
        onFail();                                   // the page draws the scene (and takes its canvas back before this returns)
        if (canvas) canvas.remove();
        canvas = null;
        active = false;
        main.style.display = "";
    }
    function ensure() {
        if (worker) return true;
        try {
            canvas = document.createElement("canvas");
            canvas.id = "world-bg-w";
            canvas.setAttribute("aria-hidden", "true");
            canvas.style.display = "none";                 // shown once the worker has drawn
            main.after(canvas);
            const off = (canvas as any).transferControlToOffscreen();
            worker = new Worker(url());
            worker.onmessage = e => {
                const m = e.data;
                if (!m) return;
                if (m.type === "failed") fail(m.error);
                else if (m.type === "frame" && m.id === wanted && waiting) {
                    waiting = false;
                    disarm();
                    canvas!.style.display = "";            // the worker's picture goes on top of the page canvas ...
                    main.style.display = "none";           // ... and only then does the page canvas rest
                } else if (m.type === "link") link(m.name, m.data);
            };
            worker.onerror = e => fail(e.message || "worker error");
            worker.postMessage({ type: "init", canvas: off }, [off]);
            return true;
        } catch (err) { fail(err); return false; }
    }
    return {
        wants: id => IN_WORKER.has(id) && capable(),
        use(id, v) {
            if (!ensure()) return false;
            wanted = id;
            waiting = true;
            running = true;
            disarm();
            active = true;
            worker!.postMessage({ type: "scene", id, ...v });
            arm();
            return true;
        },
        hide() {
            if (canvas) canvas.style.display = "none";
            main.style.display = "";
            active = false;
            waiting = false;
            disarm();
            if (worker) worker.postMessage({ type: "run", on: false });
        },
        size(W, H, dpr) { if (worker) worker.postMessage({ type: "size", W, H, dpr }); },
        input(i) { if (worker && active) worker.postMessage({ type: "input", ...i }); },
        run(on) { running = on; if (worker && active) { worker.postMessage({ type: "run", on }); arm(); } },
        typing() { const n = performance.now(); if (worker && active && n - lastTyping > 600 && (U.light() || U.frames.lag >= 1)) { lastTyping = n; worker.postMessage({ type: "typing" }); } },
        pace(fps) { if (worker) worker.postMessage({ type: "pace", fps }); },
        motion(m) { if (worker && active) worker.postMessage({ type: "motion", motion: m }); },
        send(m) { if (worker && active) worker.postMessage(m); },
        onLink(fn) { link = fn; },
        get active() { return active; },
    };
}
