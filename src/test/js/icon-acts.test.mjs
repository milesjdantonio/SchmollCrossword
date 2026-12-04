// The reward pictures' own movements (icon-acts.js): every icon and banner traveller has one, built from shapes the
// picture really has, still looking like itself at rest, and moving only by transform and opacity.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../../main/resources/static/" + path, import.meta.url), "utf8");
function load() {
    const node = () => ({ style: {}, set textContent(v) {} });
    const proto = () => ({ prototype: {} });
    const ctx = { document: { createElement: node, head: { appendChild() {} } }, Node: proto(), Element: proto(), DocumentFragment: proto(), HTMLElement: proto(),
        U: { el: node }, Bosses: { info: w => ({ name: w }) } };
    vm.createContext(ctx);
    for (const f of ["js/glyphs.js", "js/icon-acts.js", "js/cosmetics.js"]) vm.runInContext(read(f), ctx);
    vm.runInContext("this.a = IconActs; this.g = Glyph; this.k = Cosmetics;", ctx);
    return ctx;
}

test("every icon and banner traveller moves in its own way", () => {
    const { a, k } = load();
    for (const x of Array.from(k.ICONS)) if (k.ICON_PLAY[x.glyph][0] === "own") assert.ok(a.svg(x.glyph), x.name);
    for (const x of Array.from(k.BANNERS)) assert.ok(a.svg(k.BANNER_GO[x.name][0]), x.name);
});

test("each act is sound: real shapes, still at rest, transforms and opacity only, no attribute twice", () => {
    const { a } = load();
    for (const key of Array.from(a.keys())) {
        const svg = a.svg(key), css = a.css(key);                       // (throws on a shape the picture doesn't have)
        for (const tag of svg.match(/<\w[^>]*>/g)) {
            const names = [...tag.matchAll(/\s([\w-]+)="/g)].map(m => m[1]);
            assert.equal(new Set(names).size, names.length, `${key}: ${tag}`);
        }
        assert.doesNotMatch(svg + css, /NaN|undefined|Infinity/, key);
        for (const stops of Array.from(a.stops(key))) {
            assert.equal(stops[0][0], 0, key);
            assert.ok(stops[0][1].o === 0 || !a.moved(stops[0][1]), `${key}: something in sight is moved before it starts`);
            for (const [p] of stops) assert.ok(p >= 0 && p <= 100, `${key}: ${p}%`);
        }
        for (const [, name] of css.matchAll(/([a-z-]+):(?=[^{}]*[;}])/g)) assert.ok(["transform", "transform-box", "transform-origin", "animation", "opacity"].includes(name), `${key}: ${name}`);
        for (let t = 0; t < 1; t += 0.07) assert.doesNotMatch(a.frame(key, t), /NaN|undefined/, key);
    }
});
