// The canvas systems share one animation clock with per-system frame rates and a bounded frame budget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// (a Windows checkout has CRLF line endings; the markers below are looked for with plain newlines)
const source = readFileSync(new URL("../../../web/js/util.js", import.meta.url), "utf8").split(String.fromCharCode(13)).join("");
const start = source.indexOf("    // ---- how often things are drawn ----");
const end = source.indexOf("\n\n    return { pacer, frames,", start);
assert.ok(start >= 0 && end > start, "shared frame scheduler is present");

function boot(extra = {}) {
    let id = 0, clock = 0;
    const pending = new Map();
    const measurements = [];
    const timers = new Map();
    const context = {
        setTimeout(fn, ms) { const key = ++id; timers.set(key, { fn, at: clock + ms }); return key; },
        clearTimeout(key) { timers.delete(key); },
        requestAnimationFrame(fn) { const key = ++id; pending.set(key, fn); return key; },
        cancelAnimationFrame(key) { pending.delete(key); },
        performance: { now: () => clock },
        window: { Perf: { measure: (who, ms) => measurements.push({ who, ms }) } },
        console,
        // (Settings > Performance on Prioritize Visuals)
        detail: { fps: 120 }, settled: { level: 2 }, Settings: { get: () => "visuals" },
        ...extra
    };
    vm.runInNewContext(source.slice(start, end) + "\nglobalThis.scheduler = frames; globalThis.kit = { chance, beat, ease60, inFrames, pacer };", context);
    return {
        scheduler: context.scheduler,
        kit: context.kit,
        step(time) {
            clock = time;
            for (const [key, timer] of [...timers]) if (timer.at <= time) { timers.delete(key); timer.fn(); }
            const batch = [...pending.values()];
            pending.clear();
            for (const fn of batch) fn(time);
        },
        pending,
        timers,
        measurements,
        stepClock(delta) { clock += delta; }
    };
}

test("shared frame clock respects independent 60 and 30 fps budgets", () => {
    const h = boot();
    let full = 0, lite = 0;
    h.scheduler.add(() => { full++; return true; }, 60, 0);
    h.scheduler.add(() => { lite++; return true; }, 30, 2);
    h.step(0);
    h.step(8);
    h.step(17);
    h.step(34);
    assert.equal(full, 3);
    assert.equal(lite, 2);
    assert.equal(h.scheduler.size, 2);
});

test("the clock asks for no frames while nothing is due", () => {
    const h = boot();
    let runs = 0;
    const cancel = h.scheduler.add(() => { runs++; return true; }, 30, 0);
    h.step(0);
    assert.equal(h.pending.size, 0, "asleep between frames");
    assert.equal(h.timers.size, 1);
    h.step(10);
    assert.equal(runs, 1);
    h.step(34);
    assert.equal(runs, 2);
    cancel();
    assert.equal(h.timers.size, 0, "a cancelled clock leaves no timer behind");
    assert.equal(h.pending.size, 0);
});

test("shared frame budget defers low-priority work but does not starve it", () => {
    const h = boot();
    let decoration = 0;
    h.scheduler.add(() => { h.stepClock(7); return true; }, 60, 0);
    h.scheduler.add(() => { decoration++; return true; }, 60, 2);
    h.step(0);
    assert.equal(decoration, 0);
    h.step(17);
    assert.equal(decoration, 1);
    h.step(34);
    assert.equal(decoration, 1);
    h.step(51);
    assert.equal(decoration, 2);
});

test("frame tasks expose their individual execution time", () => {
    const h = boot();
    h.scheduler.add(() => false, 60, 0, "worlds");
    h.step(0);
    assert.equal(h.measurements.length, 1);
    assert.equal(h.measurements[0].who, "frame worlds");
});

test("cancelling the last frame task stops the shared animation frame", () => {
    const h = boot();
    const cancel = h.scheduler.add(() => true, 60, 0);
    assert.equal(h.pending.size, 1);
    cancel();
    assert.equal(h.scheduler.size, 0);
    assert.equal(h.pending.size, 0);
});

test("a task can finish itself without keeping the clock alive", () => {
    const h = boot();
    h.scheduler.add(() => false, 60, 0);
    h.step(0);
    assert.equal(h.scheduler.size, 0);
    assert.equal(h.pending.size, 0);
});

test("the shared budget never pushes a 30 fps task below its floor", () => {
    const h = boot();
    let decoration = 0;
    h.scheduler.add(() => { h.stepClock(7); return true; }, 60, 0);
    h.scheduler.add(() => { decoration++; return true; }, 30, 2);
    h.step(0);
    assert.equal(decoration, 1);
});

// A screen of the given rate for some seconds, with the frames it can't manage left out
const play = (h, hz, seconds, from = 0, every = 1) => {
    const n = Math.round(hz * seconds / every), ms = 1000 / hz * every;
    for (let i = 1; i <= n; i++) h.step(from + i * ms);
    return from + n * ms;
};
const perSecond = (hz, every = 1, extra = {}) => {
    const h = boot(extra);
    let runs = 0;
    h.scheduler.add(() => { runs++; return true; }, 120, 0);
    const warm = play(h, hz, 2, 0, every);
    runs = 0;
    play(h, hz, 1, warm, every);
    return runs;
};

test("full-rate tasks draw on every frame of the screen, up to about 120 a second", () => {
    assert.ok(Math.abs(perSecond(60) - 60) <= 1);
    assert.ok(Math.abs(perSecond(90) - 90) <= 1);
    assert.ok(Math.abs(perSecond(120) - 120) <= 1);
    assert.ok(Math.abs(perSecond(144) - 144) <= 1);
    assert.ok(Math.abs(perSecond(240) - 120) <= 1);
});

test("Prioritize Performance draws 60 a second, evenly, on any screen", () => {
    const calm = { detail: { fps: 60 } };
    for (const [hz, want] of [[60, 60], [75, 75], [90, 90], [120, 60], [144, 72], [240, 60]]) {
        const got = perSecond(hz, 1, calm);
        assert.ok(Math.abs(got - want) <= 2, `${hz} Hz: ${got}, not ${want}`);
    }
});

test("a device that keeps missing frames gets an even 60, then full rate again once it keeps up", () => {
    const h = boot();
    let runs = 0;
    h.scheduler.add(() => { runs++; return true; }, 120, 0);
    let at = play(h, 120, 1);
    // a few late frames don't count
    for (let i = 0; i < 120; i++) { at += i % 3 ? 1000 / 120 : 1000 / 60; h.step(at); }
    assert.ok(h.scheduler.step < 9, "still at full rate");
    // three in four take twice as long
    for (let i = 0; i < 160; i++) { at += i % 4 ? 1000 / 60 : 1000 / 120; h.step(at); }
    assert.ok(h.scheduler.step > 16 && h.scheduler.step < 17, "stepped down to 60, is " + h.scheduler.step);
    runs = 0;
    at = play(h, 120, 1, at);
    assert.ok(Math.abs(runs - 60) <= 2, "an even 60, was " + runs);
    at = play(h, 120, 9, at);
    assert.ok(h.scheduler.step < 9, "full rate again");
});

test("things that happen by chance on each frame happen as often in a second at 60 and 120", () => {
    const made = hz => {
        const h = boot();
        let n = 0, turned = 0, left = 1;
        h.scheduler.add(() => { if (h.kit.chance(0.5)) n++; turned += h.kit.beat(); left *= 1 - h.kit.ease60(0.02); return true; }, 120, 0);
        let at = play(h, hz, 1);
        n = 0; turned = 0; left = 1;
        play(h, hz, 20, at);
        return { n: n / 20, turned: turned / 20, left };
    };
    const a = made(60), b = made(120);
    assert.ok(Math.abs(a.n - 30) < 5 && Math.abs(b.n - 30) < 5, `${a.n} and ${b.n} a second`);
    assert.ok(Math.abs(a.turned - b.turned) < 1);
    assert.ok(Math.abs(Math.log(a.left) - Math.log(b.left)) < 0.6);
});

test("what's behind a full-screen scene waits until it goes, and starts again", () => {
    const classes = new Set(), polls = [];
    const root = { classList: { toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); } } };
    const h = boot({ document: { documentElement: root, getElementById: () => null }, setInterval: fn => polls.push(fn), clearInterval: () => { polls.length = 0; } });
    const scene = { isConnected: true, classList: { contains: c => c === "in" && scene.shown } , shown: true };
    let page = 0, front = 0;
    h.scheduler.add(() => { page++; return true; }, 120, 2, "worlds");
    h.scheduler.add(() => { front++; return true; }, 120, 0, "effects");
    h.scheduler.screen(scene);
    let at = 0;
    const run = seconds => { for (const end = at + seconds * 1000; at < end;) { at += 1000 / 60; h.step(at); for (const poll of [...polls]) poll(); } };
    run(0.5);
    assert.ok(page > 25, "it moves while the scene fades in");
    run(1); page = front = 0; run(1);
    assert.equal(page, 0);
    assert.ok(front > 55 && classes.has("screened"));
    // the scene is never held to 60 while it has the page to itself: only a device missing most of those too gets 30
    h.scheduler.screen(scene);
    const late = n => { for (let i = 0; i < n; i++) { at += i % 4 ? 1000 / 60 : 1000 / 120; h.step(at); for (const poll of [...polls]) poll(); } };
    for (let i = 0; i < 240; i++) { at += 1000 / 120; h.step(at); }
    late(160);
    assert.ok(h.scheduler.step < 9, "full rate, is " + h.scheduler.step);
    scene.shown = false; run(0.3); page = 0; run(1);
    assert.ok(page > 55 && !classes.has("screened"));
    scene.isConnected = false; run(0.1);
    assert.equal(polls.length, 0, "it stops watching");
});
