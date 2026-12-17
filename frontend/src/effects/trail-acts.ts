// Acted typing trails: instead of a puff of particles, something happens at the square you typed in. Each act builds a
// few pieces in a holder over the square, moves them once (transforms and opacity only) and takes the holder away.
export function startTrailActs() {
    const LIMIT = 8;                                    // fast typing never piles up more than this many at once
    const live = [];
    const calm = () => typeof U !== "undefined" && U.motion && U.motion() === "still";

    // k: holder, s (the square's width), letter, add(class, content), move(el, frames, ms, more), cell
    const ACTS = {
        ghost(k) {
            const g = k.add("ta-letter", k.letter);
            k.move(g, [{ transform: "scale(1)", opacity: 1 }, { transform: `translateY(${-k.s * .7}px) scale(1.75)`, opacity: .9, offset: .6 }, { transform: `translateY(${-k.s * 1.05}px) scale(2.2)`, opacity: 0 }], 700, { easing: "ease-out" });
            const h = k.add("ta-letter ta-soft", k.letter);
            k.move(h, [{ transform: "scale(1)", opacity: .8 }, { transform: `translateY(${-k.s * .35}px) scale(1.4)`, opacity: .65, offset: .55 }, { transform: `translateY(${-k.s * .55}px) scale(1.6)`, opacity: 0 }], 600, { delay: 90, easing: "ease-out" });
        },
        stamp(k) {
            [0, 90, 180].forEach((delay, i) => k.move(k.add("ta-square ta-c" + i), [{ transform: "scale(.7)", opacity: 1 }, { transform: `scale(${1.45 + i * .3}) rotate(${(i - 1) * 14}deg)`, opacity: 1, offset: .65 }, { transform: `scale(${1.75 + i * .35}) rotate(${(i - 1) * 18}deg)`, opacity: 0 }], 520, { delay, easing: "ease-out" }));
        },
        plane(k) {
            const p = k.add("ta-art ta-tall", Glyph.node("plane"));
            k.move(p, [{ transform: "translate(0, 0) rotate(0deg) scale(.3)", opacity: 1 }, { transform: `translate(${k.s * .8}px, ${-k.s * .7}px) rotate(-8deg) scale(1)`, offset: .3 },
                { transform: `translate(${k.s * 1.4}px, ${-k.s * .35}px) rotate(24deg) scale(.95)`, offset: .55 }, { transform: `translate(${k.s * 2.5}px, ${-k.s * 1.5}px) rotate(-12deg) scale(.85)`, opacity: 1, offset: .82 }, { transform: `translate(${k.s * 3.2}px, ${-k.s * 2.1}px) rotate(-14deg) scale(.55)`, opacity: 0 }], 950, { easing: "ease-in-out" });
            [140, 280, 420].forEach((delay, i) => k.move(k.add("ta-dot"), [{ transform: `translate(${k.s * (.5 + i * .45)}px, ${-k.s * (.45 + i * .12)}px) scale(1)`, opacity: .9 }, { transform: `translate(${k.s * (.5 + i * .45)}px, ${-k.s * (.35 + i * .12)}px) scale(.2)`, opacity: 0 }], 380, { delay }));
        },
        rocket(k) {
            const r = k.add("ta-art", Glyph.node("rocket"));
            k.move(r, [{ transform: "translateY(0) rotate(-45deg) scale(.4)", opacity: 1 }, { transform: `translateY(${k.s * .16}px) rotate(-51deg) scale(.85)`, offset: .18 }, { transform: `translateY(${-k.s * 2.8}px) rotate(-45deg) scale(.75)`, opacity: 0 }], 780, { easing: "cubic-bezier(.5, 0, .9, .6)" });
            for (let i = 0; i < 5; i++) k.move(k.add("ta-puff"), [{ transform: `translate(${(i % 2 ? 1 : -1) * k.s * .08}px, ${k.s * (.25 - i * .45)}px) scale(.35)`, opacity: .95 }, { transform: `translate(${(i % 2 ? 1 : -1) * k.s * .35}px, ${k.s * (.55 - i * .45)}px) scale(1.2)`, opacity: 0 }], 420, { delay: 130 + i * 90 });
        },
        orbit(k) {
            const ring = k.add("ta-orbit-ring");
            k.move(ring, [{ transform: "rotate(-18deg) scale(.6, .25)", opacity: 0 }, { transform: "rotate(-18deg) scale(1.5, .62)", opacity: .8, offset: .2 }, { transform: "rotate(-18deg) scale(1.5, .62)", opacity: 0 }], 900);
            const m = k.add("ta-art ta-small", Glyph.node("moon"));
            const tilt = -.31, frames = Array.from({ length: 17 }, (_, i) => {
                const a = i / 16 * Math.PI * 2.5, x = Math.cos(a) * k.s * .75, y = Math.sin(a) * k.s * .31;
                return { transform: `translate(${x * Math.cos(tilt) - y * Math.sin(tilt)}px, ${x * Math.sin(tilt) + y * Math.cos(tilt)}px) scale(${.75 + Math.sin(a) * .3})`, opacity: i === 16 ? 0 : 1 };
            });
            k.move(m, frames, 900, { easing: "linear" });
        },
        zap(k) {
            const b = k.add("ta-art ta-tall", Glyph.node("bolt"));
            k.move(b, [{ transform: `translateY(${-k.s * 2.4}px) scale(.7, 1.9)`, opacity: 0 }, { transform: `translateY(${-k.s * .35}px) scale(1.1, 1.5)`, opacity: 1, offset: .28 }, { transform: `translateY(${-k.s * .35}px) scale(1.1, 1.5)`, opacity: .15, offset: .42 }, { transform: `translateY(${-k.s * .35}px) scale(1.1, 1.5)`, opacity: 1, offset: .56 }, { transform: `translateY(${-k.s * .35}px) scale(1.1, 1.5)`, opacity: 1, offset: .8 }, { transform: `translateY(${-k.s * .2}px) scale(.8, 1.1)`, opacity: 0 }], 620, { easing: "linear" });
            k.move(k.add("ta-flash"), [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1, offset: .35 }, { transform: "scale(1.9)", opacity: 0 }], 460, { delay: 60 });
        },
        bloom(k) {
            const stem = k.add("ta-stem");
            k.move(stem, [{ transform: "scaleY(0)", opacity: 1 }, { transform: "scaleY(1)", offset: .4 }, { transform: "scaleY(1)", opacity: 1, offset: .75 }, { transform: "scaleY(1)", opacity: 0 }], 1050);
            const f = k.add("ta-art", Glyph.node("blossom"));
            k.move(f, [{ transform: `translateY(${-k.s * .35}px) scale(0) rotate(-120deg)` }, { transform: `translateY(${-k.s * 1.12}px) scale(1.15) rotate(0deg)`, offset: .45 }, { transform: `translateY(${-k.s * 1.05}px) scale(.95) rotate(8deg)`, opacity: 1, offset: .75 }, { transform: `translateY(${-k.s * .7}px) scale(.8) rotate(40deg)`, opacity: 0 }], 1050);
            [-1, 1].forEach(side => k.move(k.add("ta-art ta-tiny", Glyph.node("leaf")), [{ transform: `translate(0, ${-k.s * .5}px) scale(0)` }, { transform: `translate(${side * k.s * .32}px, ${-k.s * .72}px) scale(1) rotate(${side * 55}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${side * k.s * .55}px, ${-k.s * .25}px) scale(.7) rotate(${side * 130}deg)`, opacity: 0 }], 950, { delay: 120 }));
        },
        shatter(k) {
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y], i) => {
                const p = k.add("ta-letter ta-shard ta-q" + i, k.letter);
                k.move(p, [{ transform: "translate(0, 0) rotate(0deg)", opacity: 1 }, { transform: `translate(${x * k.s * .75}px, ${y * k.s * .55}px) rotate(${x * 70}deg)`, opacity: 1, offset: .45 }, { transform: `translate(${x * k.s}px, ${y * k.s * .55 + k.s * .9}px) rotate(${x * 170}deg)`, opacity: 0 }], 700);
            });
        },
        hop(k) {
            const o = k.add("ta-art", Glyph.node("octopus")), x = k.s;
            k.move(o, [{ transform: "translate(0, 0) scale(.3)" }, { transform: `translate(${x * .45}px, ${-x * .95}px) scale(1, 1.15) rotate(12deg)`, offset: .22 }, { transform: `translate(${x * .9}px, ${-x * .15}px) scale(1.2, .72)`, offset: .4 },
                { transform: `translate(${x * 1.35}px, ${-x * .8}px) scale(.95, 1.12) rotate(-10deg)`, offset: .62 }, { transform: `translate(${x * 1.8}px, 0) scale(1.15, .75)`, opacity: 1, offset: .82 }, { transform: `translate(${x * 2.1}px, ${-x * .4}px) scale(.6)`, opacity: 0 }], 1000, { easing: "linear" });
        },
        nudge(k) {
            k.move(k.add("ta-square ta-c1"), [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(2.5)", opacity: .9, offset: .6 }, { transform: "scale(3.1)", opacity: 0 }], 560, { easing: "ease-out" });
            const board = k.cell.parentElement;
            if (!board) return;
            const me = k.cell.getBoundingClientRect();
            for (const other of board.children) {
                if (other === k.cell || !other.classList.contains("cell") || !other.animate) continue;
                const r = other.getBoundingClientRect(), dx = (r.left - me.left) / k.s, dy = (r.top - me.top) / k.s, d = Math.hypot(dx, dy);
                if (!d || d > 1.7) continue;
                other.animate([{ transform: "translate(0, 0)" }, { transform: `translate(${dx / d * k.s * .13}px, ${dy / d * k.s * .13}px) scale(.94)`, offset: .35 }, { transform: "translate(0, 0)" }], { duration: 330, delay: d * 45, easing: "ease-out" });
            }
        },
        flutter(k) {
            [[-1, 0], [1, 130]].forEach(([side, delay]) => {
                const d = k.add("ta-art ta-small", Glyph.node("dove"));
                const frames = Array.from({ length: 11 }, (_, i) => ({ transform: `translate(${side * (i / 10 * k.s * 1.5 + Math.sin(i * 1.4) * k.s * .14)}px, ${-i / 10 * k.s * 1.9}px) scale(${-side * (i % 2 ? 1.05 : .9)}, ${i % 2 ? .72 : 1.05})`, opacity: i > 8 ? (10 - i) / 2 : 1 }));
                k.move(d, frames, 950, { delay, easing: "linear" });
            });
        },
        toss(k) {
            const c = k.add("ta-art", Glyph.node("coin"));
            k.move(c, [{ transform: "translateY(0) rotateY(0deg) scale(.5)" }, { transform: `translateY(${-k.s * 1.5}px) rotateY(540deg) scale(1.1)`, offset: .45, easing: "cubic-bezier(.5, 0, .8, .6)" }, { transform: `translateY(${-k.s * .05}px) rotateY(1080deg) scale(.85)`, opacity: 1, offset: .85 }, { transform: `translateY(${-k.s * .3}px) rotateY(1180deg) scale(.7)`, opacity: 0 }], 900, { easing: "cubic-bezier(.2, .6, .4, 1)" });
            k.move(k.add("ta-art ta-tiny", Glyph.node("sparkle")), [{ transform: `translate(${k.s * .3}px, ${-k.s * 1.6}px) scale(0)` }, { transform: `translate(${k.s * .45}px, ${-k.s * 1.75}px) scale(1.2) rotate(90deg)`, offset: .5 }, { transform: `translate(${k.s * .55}px, ${-k.s * 1.85}px) scale(0) rotate(180deg)` }], 500, { delay: 260 });
        }
    };

    // play an act over a square; letter: what was typed there
    function run(name, cell, letter) {
        const act = ACTS[name], layer = typeof document !== "undefined" && document.getElementById("overlay");
        if (!act || !cell || !layer || calm()) return 0;
        const r = cell.getBoundingClientRect();
        if (!r.width) return 0;
        const holder = U.el("div", { class: "trail-act ta-" + name, "aria-hidden": "true", style: { left: r.left + r.width / 2 + "px", top: r.top + r.height / 2 + "px", "--s": r.width + "px" } });
        let end = 0;
        const kit = {
            s: r.width, cell, letter: letter || "A",
            add(cls, content) {
                const piece = U.el("span", { class: cls });
                if (typeof content === "string") piece.textContent = content;
                else if (content) piece.append(content);
                holder.append(piece);
                return piece;
            },
            move(piece, frames, duration, more = {}) {
                piece.animate(frames, { duration, easing: "cubic-bezier(.25, .8, .4, 1)", fill: "both", ...more });
                end = Math.max(end, duration + ((more as any).delay || 0));
            }
        };
        layer.append(holder);
        U.pin(holder);
        act(kit);
        live.push(holder);
        while (live.length > LIMIT) live.shift().remove();
        setTimeout(() => { holder.remove(); const i = live.indexOf(holder); if (i >= 0) live.splice(i, 1); }, end + 40);
        return end;
    }

    return { ACTS, run };
}
