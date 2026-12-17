// The optional performance overlay must count live event listeners, not registrations over time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../../../web/js/perf.js", import.meta.url), "utf8");

function boot(search = "?perf") {
    class Target {
        constructor() { this.events = new Map(); }
        addEventListener(type, fn, options) {
            const capture = typeof options === "boolean" ? options : !!(options && options.capture);
            const list = this.events.get(type) || [];
            if (!list.some(x => x.fn === fn && x.capture === capture)) list.push({ fn, capture });
            this.events.set(type, list);
        }
        removeEventListener(type, fn, options) {
            const capture = typeof options === "boolean" ? options : !!(options && options.capture);
            const list = this.events.get(type) || [];
            this.events.set(type, list.filter(x => x.fn !== fn || x.capture !== capture));
        }
        dispatch(type) {
            for (const item of [...(this.events.get(type) || [])]) item.fn.call(this, { type });
        }
    }
    const window = new Target();
    window.requestAnimationFrame = () => 1;
    let timerId = 0;
    window.setInterval = () => ++timerId;
    window.clearInterval = () => {};
    window.setTimeout = () => ++timerId;
    window.clearTimeout = () => {};
    const body = { appendChild() {} };
    const document = {
        body,
        getElementsByTagName: () => [],
        createElement: () => ({ style: {}, appendChild() {} }),
        createTextNode: () => ({ nodeValue: "" })
    };
    const context = {
        window, document, location: { search },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        performance: { now: () => 100, memory: { usedJSHeapSize: 1024 * 1024 } },
        EventTarget: Target,
        setInterval: () => ++timerId, clearInterval() {},
        setTimeout: () => ++timerId, clearTimeout() {},
        console, Map, WeakMap, Set, Error, Math, Object, Array, String, Number, Promise
    };
    vm.runInNewContext(source, context);
    return { window, Target };
}

test("performance overlay counts a listener once and removes it by identity", () => {
    const { window, Target } = boot();
    const target = new Target(), listener = () => {};
    target.addEventListener("click", listener);
    target.addEventListener("click", listener);
    assert.equal(window.Perf.report().listeners, 1);
    target.removeEventListener("click", listener);
    assert.equal(window.Perf.report().listeners, 0);
});

test("performance overlay tracks once listeners and AbortSignal cleanup", () => {
    const { window, Target } = boot();
    const target = new Target(), once = () => {};
    target.addEventListener("click", once, { once: true });
    assert.equal(window.Perf.report().listeners, 1);
    target.dispatch("click");
    assert.equal(window.Perf.report().listeners, 0);

    const signal = new Target(), other = new Target();
    other.addEventListener("resize", () => {}, { signal });
    assert.equal(window.Perf.report().listeners, 1);
    signal.dispatch("abort");
    assert.equal(window.Perf.report().listeners, 0);
});

test("performance overlay measures event handler execution", () => {
    const { window, Target } = boot();
    const target = new Target();
    target.addEventListener("pointermove", () => {});
    target.dispatch("pointermove");
    const event = window.Perf.report().callers.find(x => x.who.startsWith("event pointermove "));
    assert.ok(event, "pointermove handler is attributed to its registering file");
    assert.ok(event.perSec > 0);
});

test("performance overlay distinguishes capture and bubble registrations", () => {
    const { window, Target } = boot();
    const target = new Target(), listener = () => {};
    target.addEventListener("keydown", listener, false);
    target.addEventListener("keydown", listener, true);
    assert.equal(window.Perf.report().listeners, 2);
    target.removeEventListener("keydown", listener, false);
    assert.equal(window.Perf.report().listeners, 1);
});

test("performance overlay stays inert when disabled", () => {
    const { window } = boot("?perf=0");
    assert.equal(window.Perf, undefined);
});
