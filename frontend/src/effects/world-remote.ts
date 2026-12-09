// The world background drawn in a worker (art/lazy/scene-worker.ts, built as js/scene-worker.js), on an OffscreenCanvas
// of its own laid over the page's #world-bg. The page's main thread then only passes on the pointer and a few facts
// (hidden, covered, typing); a heavy scene no longer costs it frames. Worlds whose scene is not in the worker, or a
// browser without OffscreenCanvas or workers, keep drawing on the page as before (effects/worlds.ts).

// the worlds whose scene the worker has (art/lazy/scene-worker.ts, SCENES)
import { WORKER_WORLDS } from "../art/scenes/worker-ids";
const IN_WORKER = new Set(WORKER_WORLDS);

export interface Remote {
    wants(id: string): boolean;
    /** show this world's scene from the worker; false if the worker can't be had (the page draws it itself) */
    use(id: string, view: { theme: string; motion: string; W: number; H: number; dpr: number; plain: boolean }): boolean;
    hide(): void;
    size(W: number, H: number, dpr: number): void;
    input(i: { tx: number; ty: number; stage: number; bare?: boolean; scroll: number }): void;
    run(on: boolean): void;
    typing(): void;
    motion(m: string): void;
    readonly active: boolean;
}

export function startRemote(main: HTMLCanvasElement, onFail: () => void): Remote {
    let worker: Worker | null = null, canvas: HTMLCanvasElement | null = null, failed = false, active = false, lastTyping = 0;
    // (?noworker in the address keeps every scene on the page: for comparing the two)
    const capable = () => !failed && !window.location.search.includes("noworker") && typeof Worker === "function" && typeof OffscreenCanvas === "function"
        && typeof HTMLCanvasElement !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;

    function url() {
        const link = document.querySelector<HTMLLinkElement>('link[data-lazy="scene-worker"]');
        return link ? link.href : "js/scene-worker.js";
    }
    function fail(why: unknown) {
        if (failed) return;
        failed = true;
        console.error("scene worker", why);
        if (worker) worker.terminate();
        worker = null;
        if (canvas) canvas.remove();
        canvas = null;
        active = false;
        main.style.display = "";
        onFail();
    }
    function ensure() {
        if (worker) return true;
        try {
            canvas = document.createElement("canvas");
            canvas.id = "world-bg-w";
            canvas.setAttribute("aria-hidden", "true");
            main.after(canvas);
            const off = (canvas as any).transferControlToOffscreen();
            worker = new Worker(url());
            worker.onmessage = e => { if (e.data && e.data.type === "failed") fail(e.data.error); };
            worker.onerror = e => fail(e.message || "worker error");
            worker.postMessage({ type: "init", canvas: off }, [off]);
            return true;
        } catch (err) { fail(err); return false; }
    }
    return {
        wants: id => IN_WORKER.has(id) && capable(),
        use(id, v) {
            if (!ensure()) return false;
            worker!.postMessage({ type: "scene", id, ...v });
            canvas!.style.display = "";
            main.style.display = "none";
            active = true;
            return true;
        },
        hide() { if (canvas) canvas.style.display = "none"; main.style.display = ""; active = false; if (worker) worker.postMessage({ type: "run", on: false }); },
        size(W, H, dpr) { if (worker) worker.postMessage({ type: "size", W, H, dpr }); },
        input(i) { if (worker && active) worker.postMessage({ type: "input", ...i }); },
        run(on) { if (worker && active) worker.postMessage({ type: "run", on }); },
        typing() { const n = performance.now(); if (worker && active && n - lastTyping > 600) { lastTyping = n; worker.postMessage({ type: "typing" }); } },
        motion(m) { if (worker && active) worker.postMessage({ type: "motion", motion: m }); },
        get active() { return active; },
    };
}
