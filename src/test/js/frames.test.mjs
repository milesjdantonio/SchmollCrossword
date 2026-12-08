// The canvas systems share one animation clock with per-system frame rates and a bounded frame budget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// (a Windows checkout has CRLF line endings; the markers below are looked for with plain newlines)
const source = readFileSync(new URL("../../../web/js/util.js", import.meta.url), "utf8").split(String.fromCharCode(13)).join("");
const start = source.indexOf("    const frames = (() => {");
const end = source.indexOf("\n\n    return { pacer, frames,", start);
assert.ok(start >= 0 && end > start, "shared frame scheduler is present");

function boot() {
    let id = 0, clock = 0;
    const pending = new Map();
    const measurements = [];
    const context = {
        requestAnimationFrame(fn) { const key = ++id; pending.set(key, fn); return key; },
        cancelAnimationFrame(key) { pending.delete(key); },
        performance: { now: () => clock },
        window: { Perf: { measure: (who, ms) => measurements.push({ who, ms }) } },
        console
    };
    vm.runInNewContext(source.slice(start, end) + "\nglobalThis.scheduler = frames;", context);
    return {
        scheduler: context.scheduler,
        step(time) {
            clock = time;
            const batch = [...pending.values()];
            pending.clear();
            for (const fn of batch) fn(time);
        },
        pending,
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
