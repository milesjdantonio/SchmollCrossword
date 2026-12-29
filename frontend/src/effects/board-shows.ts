// Board shows: win effects where the solved board's own squares perform. Each show gives every square its keyframes
// from where it sits; BoardShows.run(board, name) plays one on any grid of squares (the puzzle's, or the little one
// in the Collection). Only transforms, opacity and filter move, and each square settles back where it was.
export function startBoardShows() {
    const HUES = ["#ff4a6a", "#ffb02a", "#ffe03a", "#3ac47a", "#3aa0ff", "#a86aff"];
    const at = (frames, delay: number, duration: number, easing = "cubic-bezier(.4, 0, .3, 1)") => ({ frames, delay, duration, easing });
    const T = (x: number, y: number, more = "") => `perspective(500px) translate(${x}px, ${y}px) ${more}`;
    const glow = (c: string) => `0 0 0 3px ${c}, 0 0 22px 4px ${c}`;
    // p: row, col, i (in reading order), n (squares a side), s (a square's width), dx, dy (squares from the middle),
    // d (distance from the middle), a (angle from the middle, 0 to 1 round), edge
    const SHOWS = {
        wave: p => at([{ transform: T(0, 0) }, { transform: T(0, -p.s * .75, "scale(1.14)"), boxShadow: glow("#ffe03a"), offset: .4 }, { transform: T(0, p.s * .1, "scale(1.05, .92)"), offset: .72 }, { transform: T(0, 0) }],
            (p.col + p.row) * 85 + [0, 900, 1800][p.k], 620),
        domino: p => at([{ transform: T(0, 0, "rotateY(0deg)") }, { transform: T(0, 0, "rotateY(180deg) scale(1.15)"), filter: "brightness(1.7) hue-rotate(40deg)", offset: .5 }, { transform: T(0, 0, "rotateY(360deg)") }],
            p.i * (1500 / (p.n * p.n)) + p.k * 1100, 560),
        liftoff: p => p.k ? null : at([{ transform: T(0, 0) }, { transform: T(0, p.s * .18, "scale(1.25, .7)"), offset: .14 }, { transform: T((p.dx * .5) * p.s, -p.s * (2.4 + (p.i * 7 % 5) * .4), `rotate(${(p.i % 2 ? 1 : -1) * 380}deg) scale(1.7)`), offset: .52 },
            { transform: T(0, p.s * .12, "rotate(720deg) scale(1.2, .75)"), offset: .86 }, { transform: T(0, 0, "rotate(720deg)") }], p.col * 90 + p.row * 40, 1700),
        whirl: p => p.k ? null : (() => {
            const turn = (f: number) => { const a = (p.a + f) * Math.PI * 2, r = p.d * (1 - Math.sin(f * Math.PI) * .45); return T((Math.cos(a) * r - p.dx) * p.s, (Math.sin(a) * r - p.dy) * p.s, `rotate(${f * 360}deg) scale(${1 - Math.sin(f * Math.PI) * .3})`); };
            return at(Array.from({ length: 13 }, (_, i) => ({ transform: turn(i / 12), filter: `hue-rotate(${Math.sin(i / 12 * Math.PI) * 160}deg)` })), p.d * 70, 1900, "cubic-bezier(.45, 0, .25, 1)");
        })(),
        jelly: p => at([{ transform: T(0, 0) }, { transform: T(0, 0, "scale(1.38, .66)"), offset: .18 }, { transform: T(0, -p.s * .3, "scale(.72, 1.34)"), offset: .38 }, { transform: T(0, 0, "scale(1.2, .84)"), offset: .56 }, { transform: T(0, 0, "scale(.9, 1.1)"), offset: .74 }, { transform: T(0, 0) }],
            p.d * 130 + p.k * 950, 780, "linear"),
        cascade: p => p.k ? null : at([{ transform: T(0, 0), opacity: 1 }, { transform: T(0, -p.s * .3), offset: .1 }, { transform: T(0, p.s * (p.n - p.row + 2.5), `rotate(${(p.col % 2 ? 1 : -1) * 90}deg)`), opacity: 0, offset: .42 },
            { transform: T(0, -p.s * (p.row + 3)), opacity: 0, offset: .43 }, { transform: T(0, p.s * .22, "scale(1.18, .74)"), opacity: 1, offset: .74 }, { transform: T(0, -p.s * .2), offset: .86 }, { transform: T(0, 0), opacity: 1 }], p.col * 110 + (p.n - p.row) * 55, 1750, "cubic-bezier(.5, 0, .7, 1)"),
        bang: p => p.k ? null : at([{ transform: T(0, 0) }, { transform: T(-p.dx * p.s * .5, -p.dy * p.s * .5, "scale(.6)"), offset: .2 }, { transform: T(p.dx * p.s * 1.5, p.dy * p.s * 1.5, `rotate(${(p.i % 2 ? 1 : -1) * 220}deg) scale(1.2)`), filter: "brightness(1.8)", offset: .45 },
            { transform: T(p.dx * p.s * 1.62, p.dy * p.s * 1.62, `rotate(${(p.i % 2 ? 1 : -1) * 260}deg) scale(1.15)`), offset: .6 }, { transform: T(-p.dx * p.s * .1, -p.dy * p.s * .1, "rotate(0deg) scale(1.1)"), offset: .86 }, { transform: T(0, 0) }], 0, 1900),
        heart: p => at([{ transform: T(0, 0) }, { transform: T(p.dx * p.s * .3, p.dy * p.s * .3, "scale(1.3)"), boxShadow: glow("#ff4a7a"), offset: .16 }, { transform: T(0, 0), offset: .32 }, { transform: T(p.dx * p.s * .18, p.dy * p.s * .18, "scale(1.18)"), boxShadow: glow("#ff8fb0"), offset: .48 }, { transform: T(0, 0), offset: .7 }, { transform: T(0, 0) }],
            p.d * 45 + p.k * 1000, 950),
        shuffle: p => p.k ? null : (() => {
            const gather = T(-p.dx * p.s, -p.dy * p.s, `rotate(${(p.i % 7 - 3) * 9}deg)`);
            return at([{ transform: T(0, 0) }, { transform: gather, offset: .26 }, { transform: `${gather} rotateY(360deg) scale(1.5)`, offset: .5 }, { transform: gather, offset: .6 }, { transform: T(0, -p.s * .3, "scale(1.15)"), offset: .88 }, { transform: T(0, 0) }], p.i * 12, 2000);
        })(),
        spectrum: p => at([{ transform: T(0, 0), boxShadow: "0 0 0 0 transparent", filter: "none" }, { transform: T(0, 0, "scale(1.14) rotate(-5deg)"), boxShadow: glow(HUES[(p.col + p.row + p.k) % 6]), filter: "saturate(1.6) brightness(1.15)", offset: .45 }, { transform: T(0, 0), boxShadow: "0 0 0 0 transparent", filter: "none" }],
            (p.col + p.row) * 70 + p.k * 420, 520),
        chase: p => at([{ transform: T(0, 0), filter: "brightness(1)" }, { transform: T(0, 0, "scale(1.22)"), boxShadow: glow(p.k % 2 ? "#3ae0ff" : "#ffd23f"), filter: "brightness(1.5)", offset: .35 }, { transform: T(0, 0), filter: "brightness(1)" }],
            (p.edge ? p.a * 1100 : 250 + p.d * 90) + p.k * 700, 420),
        tumble: p => at([{ transform: T(0, 0, "rotateX(0deg)") }, { transform: T(0, -p.s * .45, "rotateX(180deg) rotateZ(14deg) scale(1.2)"), filter: "invert(1) hue-rotate(180deg)", offset: .5 }, { transform: T(0, 0, "rotateX(360deg)") }],
            (p.n - 1 - p.row) * 130 + p.col * 35 + p.k * 900, 640),
    };

    const calm = () => typeof U !== "undefined" && U.motion && U.motion() === "still";
    // what a show knows about the square at i of an n by n grid, s wide
    function place(i: number, n: number, s: number) {
        const row = Math.floor(i / n), col = i % n, mid = (n - 1) / 2, dx = col - mid, dy = row - mid;
        return { i, row, col, n, s, dx, dy, d: Math.hypot(dx, dy), a: (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1, edge: !row || !col || row === n - 1 || col === n - 1 };
    }

    let playing = 0;
    // play a show over the squares of a grid; returns how long it takes (ms)
    function run(grid, name) {
        const show = SHOWS[name];
        if (!show || !grid || calm()) return 0;
        const cells = [...grid.children].filter(c => c.classList.contains("cell") && c.animate);
        const n = Math.round(Math.sqrt(cells.length));
        if (!n || grid.dataset.showing) return 0;
        const s = cells[0].offsetWidth || 40;
        let end = 0;
        cells.forEach((cell, i) => {
            const p = place(i, n, s);
            for (let k = 0; k < 3; k++) {
                const m = show({ ...p, k });
                if (!m) break;
                // (the colours are the stage's to light: WinStage)
                cell.animate(m.frames.map(({ filter: _f, boxShadow: _b, ...f }) => f), { delay: m.delay, duration: m.duration, easing: m.easing });
                end = Math.max(end, m.delay + m.duration);
            }
        });
        grid.dataset.showing = name;
        // squares thrown past the edge of a narrow screen must not make the page scroll sideways
        const page = grid.ownerDocument?.documentElement;
        if (++playing === 1) page?.classList.add("board-show");
        setTimeout(() => { delete grid.dataset.showing; if (--playing === 0) page?.classList.remove("board-show"); }, end);
        return end;
    }

    // a still from the middle of a show, so each looks like itself before it's played
    function pose(i: number, name: string) {
        const first = Array.from({ length: 25 }, (_, k) => SHOWS[name]({ ...place(k, 5, 9), k: 0 }));
        const delays = first.map(m => m.delay).sort((a: number, b) => a - b), now = delays[12] + first[0].duration * .4, m = first[i];
        const t = (now - m.delay) / m.duration;
        if (t <= 0 || t >= 1) return {};
        let best = null, off = 9;
        m.frames.forEach((f, k: number) => { const o = Math.abs((f.offset ?? k / (m.frames.length - 1)) - t); if (o < off) { off = o; best = f; } });
        const style = {};
        for (const key of ["transform", "boxShadow", "filter"]) if (best[key]) style[key] = best[key];
        return style;
    }
    // the little board a show is previewed on
    function mini(name: string, letters = "SOLVEOCEANLEMONVIOLAENEMY") {
        return U.el("span", { class: "bs-mini", "aria-hidden": "true" }, ...[...letters].map((ch, i) => U.el("span", { class: "cell", text: ch, style: SHOWS[name] ? pose(i, name) : {} })));
    }

    return { SHOWS, run, mini, pose };
}
