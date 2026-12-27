// Built on its own into js/scene-worker.js (a classic worker script). It draws the page's world background (the
// scenes in art/scenes) on an OffscreenCanvas, off the main thread, so a heavy scene no longer takes frames from the
// page. The page (effects/world-remote.ts) tells it what to draw with messages; nothing here touches the DOM.
//
//   { type: "init", canvas }                      the transferred canvas
//   { type: "scene", id, theme, motion, W, H, dpr, plain, fps }   build (or bring back) a scene and start drawing it
//   { type: "size", W, H, dpr }                   the window changed size
//   { type: "input", ... }                        the pointer (tx, ty), the clear space on the left (stage), bare
//   { type: "run", on }                           false while the page is hidden or something covers it
//   { type: "typing" }                            a key was pressed on a device with little to spare: draw at 30 fps for a moment
//   { type: "pace", fps }                       at most this many frames a second while a win plays in front (0: as usual)
//   { type: "motion", motion }                    the player's motion setting
//   { type: "calm", on }                          Reduce Flashing: no lightning
// It answers { type: "ready" } once it can draw, or { type: "failed", error } and the page draws the scene itself.
import { ArcadeScene } from "../scenes/arcade-scene";
import { CandyScene } from "../scenes/candy-scene";
import { CarnivalScene } from "../scenes/carnival-scene";
import { DesertScene } from "../scenes/desert-scene";
import { GardenScene } from "../scenes/garden-scene";
import { LibraryScene } from "../scenes/library-scene";
import { OceanScene } from "../scenes/ocean-scene";
import { OverdriveScene } from "../scenes/overdrive-scene";
import { RainScene } from "../scenes/rain-scene";
import { RobotScene } from "../scenes/robot-scene";
import { SkyScene } from "../scenes/sky-scene";
import { SnowScene } from "../scenes/snow-scene";
import { RiftScene } from "../scenes/rift-scene";
import { SquirrelScene } from "../scenes/squirrel-scene";
import { leafPath, drawSquirrel } from "../scenes/squirrel-kit";
import { spaceParts } from "../scenes/space-scene";
import { VolcanoScene } from "../scenes/volcano-scene";
import { SecretScenes } from "../scenes/secret-scenes-a";
import "../scenes/secret-scenes-b";
import { WORKER_WORLDS } from "../scenes/worker-ids";

const SCENES: Record<string, (W: number, H: number, opts: any) => any> = {
    arcade: ArcadeScene, candy: CandyScene, carnival: CarnivalScene, desert: DesertScene, garden: GardenScene, library: LibraryScene,
    ocean: OceanScene, overdrive: OverdriveScene, rain: RainScene, robot: RobotScene, sky: SkyScene, snow: SnowScene,
    hollow: (W, H, o) => SecretScenes.hollow(W, H, o), atlantis: (W, H, o) => SecretScenes.atlantis(W, H, o),
    dunes: (W, H, o) => SecretScenes.dunes(W, H, o), cave: (W, H, o) => SecretScenes.cave(W, H, o),
    rift: RiftScene,
    squirrel: (W, H, o) => SquirrelScene(W, H, o, { leafPath, drawSquirrel }),
    space: (W, H, o) => (spaceMade ||= spaceParts()).scene(W, H, o),
    // the volcano erupts when the page says so ("erupt"), and tells the page where its crater is (for the confetti)
    volcano: (W, H, o) => VolcanoScene(W, H, o, { crater, eruption: () => (eruptAt ? (performance.now() - eruptAt) / 1000 : -1), done: () => { eruptAt = 0; } }),
};
let spaceMade: ReturnType<typeof spaceParts> | null = null;
let eruptAt = 0;
const crater = { x: 0, y: 0 };
let craterSent = "";
for (const id of WORKER_WORLDS) if (!SCENES[id]) throw new Error("scene worker: no scene for " + id);

const g0 = globalThis as any;
const post = (m: any) => (g0 as any).postMessage(m);

// ---- what the scenes expect to find (the page's U and Worlds, cut down to what they use) ----
let motion = "full", calm = false, beat = 1;                         // (beat: this frame's length in sixtieths of a second)
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = (list: any[]) => list[Math.floor(Math.random() * list.length)];
const ease = {
    outCubic: (k: number) => 1 - (1 - k) ** 3,
    inCubic: (k: number) => k * k * k,
    inOutCubic: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
    outBack: (k: number) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2,
    outExpo: (k: number) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
    inOutSine: (k: number) => -(Math.cos(Math.PI * k) - 1) / 2,
};
function rng(seed: number) {
    let a = seed | 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
g0.U = { clamp, lerp, rand, pick, ease, rng, motion: () => motion, calm: () => calm, chance: (p: number) => Math.random() < p * Math.min(1, beat), beat: () => beat, inFrames: (n: number) => Math.round(n / Math.min(1, beat)) };

const colorCache = new Map<string, number[]>();
const probe = typeof OffscreenCanvas === "function" ? (new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D) : null;
function rgba(color: string) {
    let v = colorCache.get(color);
    if (v) return v;
    if (colorCache.size > 800) colorCache.clear();
    probe!.fillStyle = "#000";
    probe!.fillStyle = color;
    const s = probe!.fillStyle as string;            // the browser gives it back as "#rrggbb" or "rgba(r, g, b, a)"
    if (s[0] === "#") v = [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
    else { const m = s.match(/[\d.]+/g) || ["0", "0", "0", "1"]; v = [+m[0]!, +m[1]!, +m[2]!, m[3] != null ? +m[3] : 1]; }
    colorCache.set(color, v);
    return v;
}
const css = (v: number[], a = v[3]!) => `rgba(${v[0]! | 0},${v[1]! | 0},${v[2]! | 0},${a})`;
const halos = new Map<string, OffscreenCanvas>();
function haloSprite(color: string) {
    let s = halos.get(color);
    if (s) return s;
    if (halos.size > 400) halos.clear();
    const n = 64;
    s = new OffscreenCanvas(n, n);
    const c = s.getContext("2d")!, v = rgba(color), gr = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, css(v, 0.95)); gr.addColorStop(0.2, css(v, 0.6)); gr.addColorStop(0.5, css(v, 0.18)); gr.addColorStop(1, css(v, 0));
    c.fillStyle = gr;
    c.fillRect(0, 0, n, n);
    halos.set(color, s);
    return s;
}
function glow(g: any, x: number, y: number, r: number, color: string, a = 1) {
    if (r < 1 || a <= 0.01) return;
    const op = g.globalCompositeOperation, ga = g.globalAlpha;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = Math.min(1, a);
    g.drawImage(haloSprite(color), x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = op;
    g.globalAlpha = ga;
}
function glint(g: any, x: number, y: number, len: number, a = 1, color = "#ffffff") {
    if (a <= 0.02 || len < 1) return;
    const op = g.globalCompositeOperation, ga = g.globalAlpha, w = Math.max(0.5, len * 0.09);
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = Math.min(1, a);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - len, y); g.lineTo(x, y - w); g.lineTo(x + len, y); g.lineTo(x, y + w); g.closePath();
    g.moveTo(x, y - len * 0.8); g.lineTo(x + w, y); g.lineTo(x, y + len * 0.8); g.lineTo(x - w, y); g.closePath();
    g.fill();
    g.globalCompositeOperation = op;
    g.globalAlpha = ga;
}
function twinkle(g: any, x: number, y: number, r: number, k: number, color = "#ffffff") {
    if (k > 0.86) { glow(g, x, y, r * 6, color, (k - 0.86) * 4); glint(g, x, y, r * 5 * (k - 0.6), (k - 0.86) * 6, color); }
}
g0.Worlds = { canvas: (w: number, h: number) => new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))), glow, glint, twinkle };

// ---- the drawing loop (the same one effects/worlds.ts runs on the page, with its own frame clock) ----
let cv: OffscreenCanvas | null = null, g: OffscreenCanvasRenderingContext2D | null = null;
let W = 0, H = 0, dpr = 1, cap = 1.25, scene: any = null, plain = false, theme = "light";
let firstFrame = false, frameFor = "", sceneId = "";
const worldIdIs = (id: string) => sceneId === id;
let t = 0, last = 0, lastKey = 0, running = true, looping = 0, slow = 0, half = false, still = false;
const input: any = { px: 0, py: 0, tx: 0, ty: 0, W: 0, H: 0, scroll: 0, stage: 0 };
const KEEP = 3, kept = new Map<string, { scene: any; t: number }>();
const scratchCanvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(1, 1) : null;
let grain: CanvasPattern | null = null, vig: CanvasGradient | null = null, vigFor = "";

function sizeCanvas() {
    const d = Math.min(dpr, motion === "lite" ? 1 : cap);
    const cw = Math.round(W * d), ch = Math.round(H * d);
    if (cv!.width !== cw || cv!.height !== ch) { cv!.width = cw; cv!.height = ch; }
    input.W = W; input.H = H;
    return d;
}
let paced = 0;                                         // ms between two pictures while a win plays (0: no win)
let drawDpr = 1, least = 5.5;                         // (least: ms between two pictures, a little under one step of the rate asked for)

function finish(c: OffscreenCanvasRenderingContext2D) {
    if (plain || motion === "lite") return;
    const dark = theme === "dark";
    if (!grain) {
        const tile = new OffscreenCanvas(160, 160), tg = tile.getContext("2d")!, img = tg.createImageData(160, 160), R = rng(2711);
        for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (R() - 0.5) * 120 + (R() - 0.5) * 50; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
        tg.putImageData(img, 0, 0);
        grain = c.createPattern(tile, "repeat");
    }
    const key = W + "x" + H + (dark ? "d" : "l");
    if (vigFor !== key) {
        vigFor = key;
        vig = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.hypot(W, H) * 0.62);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, dark ? "rgba(0,0,8,.34)" : "rgba(70,50,30,.16)");
    }
    c.save();
    c.fillStyle = vig!; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "overlay"; c.globalAlpha = dark ? 0.09 : 0.07;
    c.fillStyle = grain!; c.fillRect(0, 0, W, H);
    c.restore();
}

function build(id: string) {
    drawDpr = sizeCanvas();
    const key = `${id}|${theme}|${W}x${H}|${motion}`;
    const old = kept.get(key);
    if (old) { kept.delete(key); kept.set(key, old); scene = old.scene; t = old.t; return; }
    scene = SCENES[id]!(W, H, { theme });
    t = 0;
    const t0 = performance.now();
    for (let i = 0; i < 30 && performance.now() - t0 < 12; i++) { t += 0.05; g!.setTransform(1, 0, 0, 1, 0, 0); scene.draw(scratchCanvas!.getContext("2d"), t, 0.05, input); }
    kept.set(key, { scene, t });
    while (kept.size > KEEP) kept.delete(kept.keys().next().value!);
}

function frame(now: number) {
    looping = 0;
    if (!scene || !running) return;
    const gap = now - last;
    if (gap < Math.max(least, paced, now - lastKey < 1500 ? 28.8 : 5.5) && motion !== "still") { looping = requestAnimationFrame(frame); return; }     // (typing: 30 fps; a 240 Hz screen: every second frame)
    const dt = clamp(gap / 1000, 0, 0.05);
    last = now;
    beat = Math.max(0.2, dt * 60);
    t += dt;
    if (motion !== "still" && !half && !paced && now - lastKey > 1500) {
        if (gap > Math.max(22, least * 1.6) && gap < 250) slow++; else if (slow > 0) slow -= 0.5;
        if (slow > 90) {
            slow = 0;
            if (cap > 0.75) { cap -= 0.25; drawDpr = sizeCanvas(); if (scene.resize) scene.resize(W, H); }
            else half = true;
        }
    }
    input.px += (input.tx - input.px) * Math.min(1, dt * 2.5);
    input.py += (input.ty - input.py) * Math.min(1, dt * 2.5);
    g!.setTransform(drawDpr, 0, 0, drawDpr, 0, 0);
    try {
        scene.draw(g, t, dt, input);
        finish(g!);
    } catch (err) {
        post({ type: "failed", error: String(err) });
        scene = null;
        return;
    }
    if (firstFrame) { firstFrame = false; post({ type: "frame", id: frameFor }); }
    if (worldIdIs("volcano")) { const k = Math.round(crater.x) + "," + Math.round(crater.y); if (k !== craterSent) { craterSent = k; post({ type: "link", name: "crater", data: { x: crater.x, y: crater.y } }); } }
    if (motion === "still") return;                       // a single still frame
    if (half) { setTimeout(() => { if (!looping) looping = requestAnimationFrame(frame); }, 33); return; }
    looping = requestAnimationFrame(frame);
}
function go() {
    if (looping || !scene || !running) return;
    last = performance.now();
    looping = requestAnimationFrame(frame);
}

g0.onmessage = (e: MessageEvent) => {
    const m = e.data;
    try {
        if (m.type === "init") {
            if (typeof requestAnimationFrame !== "function" || !m.canvas) throw new Error("no requestAnimationFrame in this worker");
            cv = m.canvas;
            g = cv!.getContext("2d");
            post({ type: "ready" });
        } else if (m.type === "scene") {
            W = m.W; H = m.H; dpr = m.dpr; motion = m.motion; calm = !!m.calm; least = Math.max(5.5, 1000 / (m.fps || 120) - 4.5); plain = !!m.plain; theme = m.theme;
            slow = 0; half = false; running = true; firstFrame = true; frameFor = m.id; sceneId = m.id; craterSent = "";
            if (looping) { cancelAnimationFrame(looping); looping = 0; }
            build(m.id);
            go();
            post({ type: "drawn", id: m.id });
        } else if (m.type === "size") {
            W = m.W; H = m.H; dpr = m.dpr;
            if (!cv || !scene) return;
            drawDpr = sizeCanvas();
            if (scene.resize) scene.resize(W, H);
            vigFor = "";
            if (motion === "still") { if (looping) cancelAnimationFrame(looping); looping = 0; }
            go();
        } else if (m.type === "input") {
            input.tx = m.tx; input.ty = m.ty; input.stage = m.stage; input.bare = m.bare; input.scroll = m.scroll;
            if (motion === "still") { input.px = input.tx; input.py = input.ty; go(); }
        } else if (m.type === "run") {
            running = !!m.on;
            if (running) go(); else if (looping) { cancelAnimationFrame(looping); looping = 0; }
        } else if (m.type === "erupt") {
            eruptAt = performance.now() - (m.ago || 0) * 1000;
        } else if (m.type === "typing") {
            lastKey = performance.now();
        } else if (m.type === "pace") {
            paced = m.fps ? 1000 / m.fps - 4.5 : 0;
        } else if (m.type === "calm") {
            calm = !!m.on;
        } else if (m.type === "motion") {
            motion = m.motion;
            if (scene) { if (motion === "still") { if (looping) cancelAnimationFrame(looping); looping = 0; } go(); }
        }
    } catch (err) {
        post({ type: "failed", error: String(err) });
    }
};
