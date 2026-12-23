// How to Play: a short guide in two parts, Normal and Boss Fights,
// that works like a video. Each topic is a chapter
// with its own little animation on a stage: a real board in the current world's colours, a pointer that clicks,
// keys that light up, subtitles. A chapter plays over and over; Next, the arrow keys or the chapter list go to another.
// Click the stage (or press Space) to pause.
//
//   HowTo.open("normal" | "boss" | "secret")
//
// Opened from the ? in the top bar, the campaign map and a boss's level sheet. Text goes in with textContent only.
// The animations are in DEMOS below; they're drawn with the game's own CSS classes (.board, .cell, .hit-mark...) on a
// 640x360 stage that's scaled to fit, and they run on their own clock, so pausing freezes them mid-move.

import type { AbilityCard, AddOptions, Board, BoardOptions, Chapter, Clues, Dir, Entry, Point, Pointer, Race, Run, Square, Stage, WarnBox } from "./kit";

/** A square the demo has put a boss's mark on. */
type Marked = HTMLElement & { _mark: HTMLElement };

export const howto = (() => {
    const W = 640, H = 360;
    const STOP = Symbol("stop");
    // a demo switched off part way leaves its helpers' promises rejected with STOP: that's expected, not an error
    addEventListener("unhandledrejection", e => { if (e.reason === STOP) e.preventDefault(); });

    // ---------------------------------------------------------------------------------------------
    // The demo puzzle: a real 5x5 grid of Easy words in the dailies' shape, with clues written for it
    // ---------------------------------------------------------------------------------------------
    const GRID = ["KIWI#", "INERT", "SNAKE", "SEVEN", "#REDS"];
    const CLUES: Clues = {
        across: { 1: "Fuzzy brown fruit", 5: "Not moving", 7: "Slithery reptile", 8: "Days in a week", 9: "Cherry and crimson" },
        down: { 1: "Peck on the cheek", 2: "On the inside", 3: "Make a basket, say", 4: "Annoyed", 6: "Ten-dollar bills" }
    };
    // the clue numbers and answers of any grid ("#" = black)
    function layout(grid: string[]) {
        const n = grid.length, open = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && grid[r][c] !== "#";
        const nums: number[][] = grid.map(() => Array(n).fill(0)), entries: Entry[] = [];
        let k = 0;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            if (!open(r, c)) continue;
            const across = !open(r, c - 1) && open(r, c + 1), down = !open(r - 1, c) && open(r + 1, c);
            if (!across && !down) continue;
            nums[r][c] = ++k;
            for (const [dir, go] of [["across", across], ["down", down]] as [Dir, boolean][]) {
                if (!go) continue;
                const cells: Square[] = [];
                for (let i = 0; open(dir === "across" ? r : r + i, dir === "across" ? c + i : c); i++) cells.push(dir === "across" ? [r, c + i] : [r + i, c]);
                entries.push({ num: k, dir, cells, answer: cells.map(([a, b]) => grid[a][b]).join("") });
            }
        }
        return { nums, entries };
    }

    // which world's companion and boss to show: the world you're in (Classic has neither, so the Notebook's)
    const scene = () => {
        const w = Worlds.current && !Worlds.current.plain ? Worlds.current : Worlds.byId.paper;
        const bw = Bosses.list.includes(w.id) ? w.id : "paper";
        return { w, bw, boss: Bosses.info(bw)!, abilities: Powers.ABILITIES.filter(a => a.world === bw) };
    };

    // ---------------------------------------------------------------------------------------------
    // The stage kit: what every demo is drawn with. Everything runs on the run's own clock (run.t, in ms), so a pause
    // stops it exactly where it is, and switching chapters kills the run (its waits throw STOP).
    // ---------------------------------------------------------------------------------------------
    function makeRun(world: HTMLElement, hooks: { onSub?: (text: string) => void } = {}): Stage {
        const run = { t: 0, dead: false, waits: [], tweens: [], frames: [] } as unknown as Run;
        const guard = <T>(p: Promise<T>): Promise<T> => { p.catch(() => {}); return p; };          // (a wait nobody awaits mustn't log an error when killed)
        run.step = (dt: number) => {
            run.t += dt;
            for (const f of run.frames.slice()) f(dt);
            for (const tw of run.tweens.slice()) {
                const k = Math.min(1, (run.t - tw.t0) / tw.d);
                tw.fn(tw.ease(k));
                if (k >= 1) { run.tweens.splice(run.tweens.indexOf(tw), 1); tw.ok(); }
            }
            for (const w of run.waits.slice()) if (run.t >= w.at) { run.waits.splice(run.waits.indexOf(w), 1); w.ok(); }
        };
        // an async helper the demo might not await (a wind-up still counting down when you pick another chapter)
        const safe = <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => (...a: A) => guard(fn(...a));
        run.kill = () => {
            run.dead = true;
            for (const w of [...run.waits, ...run.tweens]) w.no(STOP);
            run.waits = []; run.tweens = []; run.frames = [];
        };
        // (the rest of the kit is added below)
        const s = {
            world, run,
            wait: (ms: number) => guard(new Promise((ok, no) => { if (run.dead) no(STOP); else run.waits.push({ at: run.t + ms, ok, no }); })),
            tween: (d: number, fn: (k: number) => void, ease: (k: number) => number = U.ease.inOutCubic) => guard(new Promise((ok, no) => { if (run.dead) return no(STOP); fn(0); run.tweens.push({ t0: run.t, d: Math.max(1, d), fn, ease, ok, no }); })),
            later(ms: number, fn: () => void) { s.wait(ms).then(fn, () => {}); },
            every(fn: (dt: number) => void) { run.frames.push(fn); },
            // a piece on the stage: s.add("cls", { x, y, w, h, text, html }, parent)
            add(cls: string, o: AddOptions = {}, parent: Element = world) {
                const el = U.el(o.tag || "div", { class: cls, text: o.text, html: o.html, ...(o.attrs || {}) });
                for (const k of ["x", "y", "w", "h"] as const) if (o[k] != null) el.style[({ x: "left", y: "top", w: "width", h: "height" } as const)[k]] = o[k] + "px";
                if (o.x != null || o.y != null) el.style.position = "absolute";        // (placed inside another piece too)
                if (o.style) for (const [k, v] of Object.entries(o.style)) el.style.setProperty(k, v);
                parent.appendChild(el);
                return el;
            },
            // where something is, in stage units
            pos(el: Element) {
                const wr = world.getBoundingClientRect(), r = el.getBoundingClientRect(), k = wr.width / W || 1;
                return { x: (r.left - wr.left + r.width / 2) / k, y: (r.top - wr.top + r.height / 2) / k, w: r.width / k, h: r.height / k };
            },
            pop(el: Element, cls = "ht-pop") { U.restart(el, cls); },
            // subtitles, like a video's
            sub(text: string) {
                let el = world.querySelector<HTMLElement>(".ht-sub");
                if (!el) el = s.add("ht-sub");
                el.classList.remove("in");
                void el.offsetWidth;
                el.textContent = text;
                el.classList.add("in");
                if (hooks.onSub) hooks.onSub(text);
            },
            subSide(on: boolean) { world.classList.toggle("sub-side", on); },
            // a key on the keyboard lighting up
            key(label: string) {
                let row = world.querySelector<HTMLElement>(".ht-keys");
                if (!row) row = s.add("ht-keys");
                const k = s.add("ht-key" + (label.length > 1 ? " wide" : ""), { text: label }, row);
                s.later(900, () => { k.classList.add("out"); s.later(260, () => k.remove()); });
                return s.wait(120);
            },
            // a little text that floats up (points, "+1")
            float(text: string, x: number, y: number, tone = "") {
                const el = s.add("ht-float " + tone, { x, y, text });
                s.later(1300, () => el.remove());
            },
            // a burst of glowing dots and four-pointed sparkles, flung out at different distances, with a flash
            burst(x: number, y: number, color = "var(--accent)", n = 12) {
                const fl = s.add("ht-flash-dot", { x, y, style: { "--c": color } });
                s.later(500, () => fl.remove());
                for (let i = 0; i < n; i++) {
                    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2, d = 24 + (i % 3) * 12 + (i % 5) * 3;
                    const el = s.add("ht-dot" + (i % 3 === 0 ? " spark" : ""), { x, y, style: { "--dx": (Math.cos(a) * d).toFixed(1) + "px", "--dy": (Math.sin(a) * d).toFixed(1) + "px", "--c": i % 4 === 1 ? "#ffffff" : color, "--s": String(0.7 + (i % 4) * 0.22), "--r": (i * 47 % 360) + "deg" } });
                    s.later(800, () => el.remove());
                }
            },
            // a banner across the middle ("Phase 2", "You Win")
            banner: safe(async (text: string, tone: string = "", ms: number = 1300) => {
                const el = s.add("ht-banner " + tone, { text });
                await s.wait(ms);
                el.classList.add("out");
                s.later(300, () => el.remove());
            })
        } as unknown as Stage;
        // the pointer (a mouse arrow) and, on the phone, a finger
        const pointer = (kind: string): Pointer => {
            let el: HTMLElement | null = null, x = W * 0.75, y = H * 0.85;
            const place = () => { el!.style.left = x + "px"; el!.style.top = y + "px"; };
            const p: Pointer = {
                show(nx = x, ny = y) {
                    if (!el) el = s.add(kind === "finger" ? "ht-finger" : "ht-cursor", { html: kind === "finger" ? "" : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5v17.2l4.6-4.3 3 6.6 3.1-1.4-3-6.5h6.3z"/></svg>' });
                    x = nx; y = ny; place(); el!.classList.add("on");
                    return p;
                },
                hide() { if (el) el.classList.remove("on"); },
                async to(target, ms = 650) {
                    if (!el) p.show();
                    const t = (target as Element).nodeType ? s.pos(target as Element) : target as Point, x0 = x, y0 = y;
                    const bend = (Math.random() - 0.5) * 60;
                    await s.tween(ms, k => { x = U.lerp(x0, t.x, k) + Math.sin(k * Math.PI) * bend * 0.3; y = U.lerp(y0, t.y, k) - Math.sin(k * Math.PI) * Math.abs(bend) * 0.25; place(); });
                },
                async click(target) {
                    if (target) await p.to(target);
                    el!.classList.add("press");
                    const ring = s.add("ht-ripple", { x, y });
                    s.later(500, () => ring.remove());
                    await s.wait(140);
                    el!.classList.remove("press");
                    await s.wait(80);
                },
                get x() { return x; }, get y() { return y; }
            };
            return p;
        };
        s.cursor = pointer("mouse");
        s.finger = pointer("finger");

        // ---- a crossword board, drawn with the game's own classes ----
        s.board = ({ x, y, cell = 46, grid = GRID, parent = world, nums = true, cls = "" }: BoardOptions = {}) => {
            const n = grid.length, { nums: numbers, entries } = layout(grid);
            const el = s.add("board ht-board " + cls, { x, y, w: n * cell + (n + 1) * 2, h: n * cell + (n + 1) * 2, style: { "--size": String(n), "--hc": cell + "px" } }, parent);
            const cells: HTMLElement[][] = [], letters: string[][] = grid.map(row => [...row].map(() => ""));
            for (let r = 0; r < n; r++) {
                cells.push([]);
                for (let c = 0; c < n; c++) {
                    const block = grid[r][c] === "#";
                    const d = U.el("div", { class: "cell" + (block ? " block" : "") });
                    if (!block) { if (nums && numbers[r][c]) d.append(U.el("span", { class: "num", text: String(numbers[r][c]) })); d.append(U.el("span", { class: "ltr" })); }
                    el.appendChild(d);
                    cells[r].push(d);
                }
            }
            const b: Board = {
                el, cells, entries, letters, sel: null, onSelect: null,
                entry: (dir, num) => entries.find(e => e.dir === dir && e.num === num)!,
                at: (r, c, dir) => entries.find(e => e.dir === dir && e.cells.some(([a, bb]) => a === r && bb === c)),
                cell: (r, c) => cells[r][c],
                center: (r, c) => s.pos(cells[r][c]),
                select(r, c, dir = "across") {
                    const e = b.at(r, c, dir) || b.at(r, c, dir === "across" ? "down" : "across");
                    for (const row of cells) for (const d of row) d.classList.remove("selected", "in-word", "down");
                    if (!e) return;
                    for (const [a, bb] of e.cells) cells[a][bb].classList.add("in-word");
                    cells[r][c].classList.add("selected");
                    if (e.dir === "down") for (const [a, bb] of e.cells) cells[a][bb].classList.add("down");
                    b.sel = { r, c, e };
                    if (b.onSelect) b.onSelect(e);
                },
                unselect() { for (const row of cells) for (const d of row) d.classList.remove("selected", "in-word", "down"); b.sel = null; if (b.onSelect) b.onSelect(null); },
                type(r, c, ch) {
                    letters[r][c] = ch;
                    const l = cells[r][c].querySelector(".ltr")!;
                    l.textContent = ch;
                    cells[r][c].classList.remove("wrong");
                    if (ch) U.restart(cells[r][c], "typed");
                    if (b.onType) b.onType();
                },
                fill(list) { for (const e of list) e.cells.forEach(([r, c], i) => b.type(r, c, e.answer[i])); },
                // type a word in, a letter at a time, the selection moving along like the real game
                async typeWord(e, { ms = 150, keys = true, from = 0, wrong = null } = {}) {
                    for (let i = from; i < e.cells.length; i++) {
                        const [r, c] = e.cells[i];
                        b.select(r, c, e.dir);
                        const ch = wrong && wrong[i] ? wrong[i] : e.answer[i];
                        if (keys) await s.key(ch);
                        b.type(r, c, ch);
                        await s.wait(ms);
                    }
                    const done = e.cells.every(([r, c]) => letters[r][c] === grid[r][c]);
                    if (done) b.wave(e);
                    const next = e.cells[Math.min(e.cells.length - 1, e.cells.length)];
                    if (next) b.select(next[0], next[1], e.dir);
                    return done;
                },
                wave(e) { e.cells.forEach(([r, c], i) => s.later(i * 50, () => U.restart(cells[r][c], "wave"))); },
                mark(r, c, cls, on = true) { cells[r][c].classList.toggle(cls, on); },
                full: () => entries.every(e => e.cells.every(([r, c]) => letters[r][c] === grid[r][c])),
                async solve() {
                    b.unselect();
                    el.classList.add("solved");
                    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) s.later((r + c) * 60, () => U.restart(cells[r][c], "wave"));
                    await s.wait(400);
                },
                pct() { let right = 0, all = 0; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c] !== "#") { all++; if (letters[r][c] === grid[r][c]) right++; } return right / all; }
            };
            return b;
        };
        // the clue bar over a board, following its selection
        s.clueBar = (b, { x, y, w, clues = CLUES }) => {
            const el = s.add("ht-cluebar", { x, y, w });
            const num = U.el("b"), text = U.el("span");
            el.append(num, text);
            const prev = b.onSelect;
            b.onSelect = e => {
                if (prev) prev(e);
                num.textContent = e ? e.num + (e.dir === "across" ? "A" : "D") : "";
                text.textContent = e ? (clues[e.dir] || {})[e.num] || "" : "";
            };
            return el;
        };
        // the Across and Down lists, following the selection, crossing off finished answers
        s.clueList = (b, { x, y, w, clues = CLUES }) => {
            const el = s.add("ht-clues", { x, y, w });
            const items: Record<string, HTMLElement> = {};
            for (const dir of ["across", "down"] as Dir[]) {
                el.appendChild(U.el("h4", { text: dir === "across" ? "Across" : "Down" }));
                const ol = U.el("ol");
                for (const e of b.entries.filter(x => x.dir === dir)) {
                    const li = U.el("li", {}, U.el("b", { text: String(e.num) }), U.el("span", { text: clues[dir][e.num] || "" }));
                    items[dir + e.num] = li;
                    ol.appendChild(li);
                }
                el.appendChild(ol);
            }
            const prev = b.onSelect;
            b.onSelect = e => {
                if (prev) prev(e);
                for (const [k, li] of Object.entries(items)) li.classList.toggle("on", !!e && k === e.dir + e.num);
            };
            b.onType = () => { for (const e of b.entries) items[e.dir + e.num].classList.toggle("done", e.cells.every(([r, c]) => b.letters[r][c] === GRID[r][c])); };
            return { el, li: (dir, num) => items[dir + num] };
        };
        // the companion's face (the world's mascot) on a little canvas
        s.face = (wid, size, mood = "happy", parent = world, o = {}) => {
            const cv = s.add("ht-face", { tag: "canvas", attrs: { width: 112, height: 112 }, w: size, h: size, x: o.x, y: o.y }, parent);
            const w = Worlds.byId[wid], g = (cv as HTMLCanvasElement).getContext("2d")!;
            g.setTransform(112 / 160, 0, 0, 112 / 160, 0, 0);
            if (w && w.mascot) { try { w.mascot.draw(g, { t: 0.4, blink: 0, mood, talk: 0, excite: mood === "happy" ? 0.6 : 0, hop: 0, look: 0.4 }); } catch (err) { /* a face that can't draw stays empty */ } }
            return cv;
        };
        s.bossArt = (bw, cls = "", parent = world, o = {}) => s.add("ht-boss " + cls, { html: Bosses.svg(bw), ...o }, parent);
        // the race bar across the top: you and your companion on the left, the boss on the right
        s.race = ({ x = 20, y = 8, w = 600 } = {}) => {
            const sc = scene();
            const el = s.add("ht-race", { x, y, w });
            const me = s.add("ht-rside me", {}, el);
            s.face(sc.w.id, 34, "happy", me);
            const mePct = s.add("ht-rpct", { text: "0%" }, me);
            const track = s.add("ht-rtrack", {}, el);
            const fillMe = s.add("ht-rfill me", {}, track), fillBoss = s.add("ht-rfill boss", {}, track);
            const lead = s.add("ht-rlead", { text: "Neck and Neck" }, track);
            const bossSide = s.add("ht-rside boss", {}, el);
            const bossPct = s.add("ht-rpct", { text: "0%" }, bossSide);
            s.bossArt(sc.bw, "", bossSide);
            el.style.setProperty("--boss", sc.boss.color);
            const r: Race = {
                el, me: 0, boss: 0,
                set(m = r.me, bo = r.boss) {
                    r.me = m; r.boss = bo;
                    fillMe.style.width = (m * 50).toFixed(1) + "%";
                    fillBoss.style.width = (bo * 50).toFixed(1) + "%";
                    const say = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };      // (the same words again would lay it all out again)
                    say(mePct, Math.round(m * 100) + "%");
                    say(bossPct, Math.round(bo * 100) + "%");
                    const k = Math.round((m - bo) * 100);
                    say(lead, Math.abs(k) < 3 ? "Neck and Neck" : k > 0 ? `You're Ahead by ${k}%` : `The Boss Is Ahead by ${-k}%`);
                    el.classList.toggle("danger", bo >= 0.85);
                },
                to(m, bo, ms = 600) { const m0 = r.me, b0 = r.boss; return s.tween(ms, k => r.set(U.lerp(m0, m, k), U.lerp(b0, bo, k))); }
            };
            r.set(0, 0);
            return r;
        };
        // the warning box under the race bar: a wind-up with its countdown, or a notice
        s.warn = ({ x = 170, y = 66, w = 300 } = {}) => {
            const el = s.add("ht-warn", { x, y, w });
            el.hidden = true;
            const head = U.el("b"), sub = U.el("small"), bar = U.el("i");
            el.append(head, sub, bar);
            const box: WarnBox = {
                el,
                cancel: undefined as unknown as () => void,
                show(title, text = "", tone = "") { el.hidden = false; el.dataset.tone = tone; head.textContent = title; sub.textContent = text; bar.style.width = "0"; s.pop(el); },
                windup: safe(async (name: string, text: string, ms: number) => {
                    box.show("⚠ " + name + " Incoming", text, "bad");
                    const t0 = s.run.t;
                    let cancelled = false;
                    box.cancel = () => { cancelled = true; };
                    while (!cancelled && s.run.t - t0 < ms) {
                        const left = Math.max(0, ms - (s.run.t - t0));
                        head.textContent = `⚠ ${name} Incoming ${(left / 1000).toFixed(1)}s`;
                        bar.style.width = (left / ms * 100).toFixed(1) + "%";
                        await s.wait(50);
                    }
                    bar.style.width = "0";
                    return !cancelled;
                }),
                hide() { el.hidden = true; }
            };
            return box;
        };
        // the ability cards: icon, name, uses and key
        s.abilityBar = (list, { x, y, w = 330 }) => {
            const el = s.add("ht-abil", { x, y, w });
            const cards = list.map((a, i) => {
                const c = s.add("ht-acard", {}, el) as AbilityCard;
                c.append(U.el("span", { class: "ht-aic", text: a.icon }), U.el("b", { text: a.name }), U.el("small", { text: `×3 · Key ${i + 1}` }));
                c._uses = 3; c._i = i;
                return c;
            });
            return {
                el, cards,
                async use(i) {
                    const c = cards[i];
                    await s.key(String(i + 1));
                    c._uses = Math.max(0, c._uses - 1);
                    c.querySelector("small")!.textContent = `×${c._uses} · Key ${i + 1}`;
                    s.pop(c, "ht-flash");
                    const p = s.pos(c);
                    s.burst(p.x, p.y - 10, "var(--accent)", 10);
                },
                refill() { for (const c of cards) { c._uses = 3; c.querySelector("small")!.textContent = `×3 · Key ${c._i + 1}`; s.pop(c, "ht-flash"); const p = s.pos(c); s.burst(p.x, p.y, "var(--good)", 8); } }
            };
        };
        // a thing flying from one place to another (an ability at the boss, a countered attack)
        s.fly = safe(async (text: string, from: Point, to: Point, ms: number = 600) => {
            const el = s.add("ht-proj", { text, x: from.x, y: from.y });
            await s.tween(ms, k => { el.style.left = U.lerp(from.x, to.x, k) + "px"; el.style.top = (U.lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * 50) + "px"; el.style.transform = `translate(-50%, -50%) rotate(${k * 360}deg)`; }, U.ease.inOutSine);
            el.remove();
            s.burst(to.x, to.y, "var(--accent)", 14);
        });
        // the boss's own board on its panel, as little squares that fill in
        s.bossBoard = (parent, { n = 5, cell = 16 } = {}) => {
            const el = s.add("ht-bboard", { style: { "--n": String(n), "--bc": cell + "px" } }, parent);
            const cells: HTMLElement[] = [];
            for (let i = 0; i < n * n; i++) cells.push(s.add("ht-bcell" + ((i === n - 1 || i === n * (n - 1)) ? " block" : ""), {}, el));
            const open = cells.filter(c => !c.classList.contains("block"));
            return {
                el, open,
                set(k) { const m = Math.round(k * open.length); open.forEach((c, i) => c.classList.toggle("on", i < m)); },
                knock(m) { const on = open.filter(c => c.classList.contains("on")); for (const c of on.slice(-m)) { c.classList.remove("on"); s.pop(c, "ht-shake"); } }
            };
        };
        return s;
    }

    // ---------------------------------------------------------------------------------------------
    // The chapters: a title, the text under the stage, and the animation
    // ---------------------------------------------------------------------------------------------
    const ACROSS = (n: number) => (b: Board) => b.entry("across", n);
    const NORMAL: Chapter[] = [
        {
            group: "Solving",
            title: "The Goal", len: 8800, text: "Fill the grid so every Across and Down answer is right. A clue's number shows where its answer starts.",
            async demo(s) {
                const b = s.board({ x: 40, y: 62 });
                s.clueBar(b, { x: 40, y: 12, w: 242 });
                const list = s.clueList(b, { x: 318, y: 12, w: 290 });
                await s.wait(300);
                s.sub("Every clue has a number");
                s.pop(list.li("across", 1), "ht-flash");
                await s.wait(1100);
                s.sub("Its answer starts on the square with that number");
                s.pop(b.cell(0, 0), "ht-flash");
                b.select(0, 0, "across");
                await s.wait(1200);
                await b.typeWord(b.entry("across", 1), { ms: 160 });
                await s.wait(300);
                s.sub("Fill in every answer, Across and Down");
                for (const n of [5, 7, 8, 9]) await b.typeWord(b.entry("across", n), { ms: 60, keys: false });
                await s.wait(250);
                s.sub("Every square right and you've solved it");
                await b.solve();
                const stamp = s.add("ht-stamp", { x: 161, y: 183, text: "Solved · 0:58" });
                s.pop(stamp);
                await s.wait(2000);
            }
        },
        {
            title: "Moving Around", len: 14100, text: "Click a square to select it. Click it again, or press Space, to switch between Across and Down. The arrow keys move, Tab and Enter jump to the next clue, and Backspace deletes. Clicking a clue jumps to its answer.",
            async demo(s) {
                const b = s.board({ x: 40, y: 62 });
                s.clueBar(b, { x: 40, y: 12, w: 242 });
                const list = s.clueList(b, { x: 318, y: 12, w: 290 });
                b.fill([ACROSS(1)(b)]);
                s.cursor.show(470, 330);
                await s.wait(300);
                s.sub("Click a square to select it");
                await s.cursor.click(b.cell(2, 1));
                b.select(2, 1, "across");
                await s.wait(1300);
                s.sub("Click it again to switch between Across and Down");
                await s.cursor.click();
                b.select(2, 1, "down");
                await s.wait(1400);
                s.sub("Or press Space");
                await s.key("Space");
                b.select(2, 1, "across");
                await s.wait(1200);
                s.sub("The arrow keys move");
                await s.key("→"); b.select(2, 2, "across"); await s.wait(420);
                await s.key("→"); b.select(2, 3, "across"); await s.wait(900);
                s.sub("Tab jumps to the next clue");
                await s.key("Tab"); b.select(3, 0, "across"); await s.wait(1300);
                s.sub("Click a clue to jump to its answer");
                await s.cursor.click(list.li("down", 4));
                b.select(1, 3, "down");
                await s.wait(1000);
                s.sub("Type, and Backspace deletes");
                await s.key("Q"); b.type(1, 3, "Q"); b.select(2, 3, "down"); await s.wait(500);
                await s.key("⌫"); b.type(1, 3, ""); b.select(1, 3, "down"); await s.wait(400);
                await b.typeWord(b.entry("down", 4), { ms: 130, from: 1 });
                await s.wait(1200);
            }
        },
        {
            title: "Smart Typing", len: 19600, text: "Smart Typing guesses which way you're about to type, from the letters already on the board, so you rarely have to switch. Click the square again, or press Space, to turn it your way. You can turn it off in Settings under Accessibility.",
            async demo(s) {
                const b = s.board({ x: 40, y: 62 });
                s.clueBar(b, { x: 40, y: 12, w: 242 });
                s.clueList(b, { x: 318, y: 12, w: 290 });
                b.fill([b.entry("across", 9)]);
                b.select(1, 0, "across");
                s.cursor.show(470, 330);
                await s.wait(500);
                s.sub("The bottom row is already in");
                s.pop(b.cell(4, 2), "ht-flash");
                await s.wait(1400);
                s.sub("Click a square just above it");
                await s.cursor.click(b.cell(3, 2));
                b.select(3, 2, "down");
                await s.wait(600);
                s.sub("The letter below points down, so it turns down for you");
                s.pop(b.cell(4, 2), "ht-flash");
                await s.wait(2600);
                s.sub("The square where an answer starts points to that answer");
                await s.cursor.click(b.cell(2, 0));
                b.select(2, 0, "across");
                s.pop(b.cell(2, 0), "ht-flash");
                await s.wait(2400);
                s.sub("So you can just start typing");
                await b.typeWord(b.entry("across", 7), { ms: 150 });
                await s.wait(500);
                s.sub("Finish a word and it moves to a crossing word that's furthest along");
                b.select(1, 4, "down");
                s.pop(b.cell(1, 4), "ht-flash");
                await s.wait(2800);
                s.sub("Wrong guess? Click the square again, or press Space");
                await s.cursor.click(b.cell(1, 4));
                b.select(1, 4, "across");
                await s.wait(2200);
                await s.key("Space");
                b.select(1, 4, "down");
                await s.wait(1800);
            }
        },
        {
            title: "On a Phone", len: 15500, text: "Use the keyboard under the board. ⇄ switches between Across and Down, and the arrows beside the clue step through the clues.",
            async demo(s) {
                s.subSide(true);
                const phone = s.add("ht-phone", { x: 70, y: 8, w: 196, h: 344 });
                const bar = s.add("ht-pbar", {}, phone);
                const prevBtn = s.add("ht-parrow", { text: "‹" }, bar), cb = s.add("ht-pclue", {}, bar), nextBtn = s.add("ht-parrow", { text: "›" }, bar);
                const b = s.board({ x: 16, y: 58, cell: 30, parent: phone });
                b.onSelect = e => { cb.textContent = e ? `${e.num}${e.dir === "across" ? "A" : "D"} ${CLUES[e.dir][e.num]}` : ""; };
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                const kb = s.add("ht-pkeys", {}, phone), keys: Record<string, HTMLElement> = {};
                for (const row of ["QWERTYUIOP", "ASDFGHJKL", "⇄ZXCVBNM⌫"]) {
                    const r = s.add("ht-prow", {}, kb);
                    for (const ch of row) keys[ch] = s.add("ht-pkey" + (ch === "⇄" || ch === "⌫" ? " wide" : ""), { text: ch }, r);
                }
                const tap = async (el: HTMLElement) => { await s.finger.click(el); s.pop(el, "ht-tap"); };
                s.finger.show(330, 300);
                await s.wait(300);
                s.sub("Tap a square");
                await tap(b.cell(2, 0));
                b.select(2, 0, "across");
                await s.wait(800);
                s.sub("Then type on the keyboard under the board");
                const e = ACROSS(7)(b);
                for (let i = 0; i < 5; i++) { await tap(keys[e.answer[i]]); b.type(...e.cells[i], e.answer[i]); if (i < 4) b.select(...e.cells[i + 1], "across"); }
                b.wave(e);
                await s.wait(700);
                s.sub("⇄ switches between Across and Down");
                await tap(keys["⇄"]);
                b.select(2, 4, "down");
                await s.wait(1300);
                s.sub("The arrows by the clue step through the clues");
                await tap(nextBtn); b.select(3, 0, "across"); await s.wait(700);
                await tap(nextBtn); b.select(4, 1, "across"); await s.wait(700);
                await tap(prevBtn); b.select(3, 0, "across"); await s.wait(1300);
                s.finger.hide();
            }
        },
        {
            title: "The Clue Bar", len: 10400, text: "Above the board is the clue you're on, with your answer under it in large boxes, one a letter. Stuck on a letter? Switch direction and get it from the word that crosses it.",
            async demo(s) {
                const b = s.board({ x: 40, y: 118, cell: 42 });
                const bar = s.add("clue-bar ht-spot", { x: 40, y: 8, w: 560 });
                const num = U.el("span", { class: "cb-num" }), text = U.el("span", { class: "cb-text" }), slots = U.el("span", { class: "cb-slots" });
                bar.append(num, text, slots);
                const draw = () => {
                    if (!b.sel) return;
                    const { r, c, e } = b.sel;
                    num.textContent = e.num + (e.dir === "across" ? "A" : "D");
                    text.textContent = CLUES[e.dir][e.num];
                    slots.replaceChildren(...e.cells.map(([a, bb]) => U.el("i", { class: "cb-slot" + (a === r && bb === c ? " cur" : ""), text: b.letters[a][bb] })));
                };
                b.onSelect = draw;
                b.onType = draw;
                s.subSide(true);
                b.select(0, 0, "across");
                s.cursor.show(470, 330);
                await s.wait(300);
                s.sub("The clue you're on sits above the board");
                await s.cursor.click(b.cell(2, 0));
                b.select(2, 0, "across");
                s.pop(text, "ht-flash");
                await s.wait(1400);
                s.sub("Its boxes fill as you type");
                s.cursor.hide();
                const e = ACROSS(7)(b);
                for (let i = 0; i < 3; i++) { await s.key(e.answer[i]); b.type(...e.cells[i], e.answer[i]); b.select(...e.cells[i + 1], "across"); await s.wait(300); }
                await s.wait(600);
                s.sub("Stuck on a letter? Try the word that crosses it");
                s.pop(slots, "ht-flash");
                await s.wait(2000);
                const down = b.at(...e.cells[3], "down");
                s.sub("Switch to it and get the letter from there");
                await s.key("Space");
                b.select(...e.cells[3], "down");
                await s.wait(900);
                await b.typeWord(down!, { ms: 200 });
                await s.wait(1400);
            }
        },
        {
            title: "Pencil", len: 12300, text: "Not sure? Turn on Pencil, with the button by the timer or the pencil key on a phone, and what you type is a lighter guess. Holding Shift pencils a single letter. Type over a guess with Pencil off to make it ink.",
            async demo(s) {
                const b = s.board({ x: 40, y: 62 });
                s.clueBar(b, { x: 40, y: 12, w: 242 });
                const btn = s.add("ht-pencil", { x: 318, y: 62, text: "✎ Pencil" });
                const e = ACROSS(7)(b), guess = b.entry("across", 5);
                b.fill([ACROSS(1)(b)]);
                s.subSide(true);
                const put = async (en: Entry, i: number, ch: string, pencil: boolean, ms = 220) => {
                    const [r, c] = en.cells[i];
                    b.select(r, c, en.dir);
                    await s.key(ch);
                    b.type(r, c, ch);
                    b.mark(r, c, "pencil", pencil);
                    if (i < en.cells.length - 1) b.select(...en.cells[i + 1], en.dir);
                    await s.wait(ms);
                };
                s.cursor.show(470, 330);
                await s.wait(300);
                s.sub("Not sure of an answer? Turn on Pencil");
                await s.cursor.click(btn);
                btn.classList.add("on");
                await s.wait(600);
                await s.cursor.click(b.cell(...guess.cells[0]));
                s.cursor.hide();
                s.sub("Guesses show up lighter");
                for (let i = 0; i < guess.answer.length; i++) await put(guess, i, guess.answer[i], true);
                await s.wait(900);
                s.cursor.show(470, 330);
                await s.cursor.click(btn);
                btn.classList.remove("on");
                s.sub("Hold Shift to pencil just one letter");
                await s.cursor.click(b.cell(...e.cells[0]));
                s.cursor.hide();
                await s.key("Shift");
                await put(e, 0, e.answer[0], true, 500);
                for (let i = 1; i < 3; i++) await put(e, i, e.answer[i], false);
                await s.wait(500);
                s.sub("Sure now? Type over a guess to ink it");
                b.select(...guess.cells[0], "across");
                await s.wait(500);
                for (let i = 0; i < guess.answer.length; i++) await put(guess, i, guess.answer[i], false, 160);
                b.wave(guess);
                await s.wait(1500);
            }
        },
        {
            title: "Check and Reveal", len: 11000, text: "Check a square, a word or the whole puzzle: wrong letters turn red and right ones lock. Reveal fills letters in, and locks right ones for free. Check costs 1 point a square and Reveal 5. Revealing the whole puzzle counts as giving up.",
            async demo(s) {
                const b = s.board({ x: 40, y: 62 });
                s.clueBar(b, { x: 40, y: 12, w: 242 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                const snake = ACROSS(7)(b);
                ["S", "N", "A", "K", "Y"].forEach((ch, i) => b.type(...snake.cells[i], ch));
                const panel = s.add("ht-helpers", { x: 318, y: 70, w: 290 });
                const btn: Record<string, HTMLElement> = {};
                for (const act of ["Check", "Reveal"]) {
                    const row = s.add("ht-hrow", {}, panel);
                    s.add("ht-hlabel", { text: act }, row);
                    for (const scope of ["Square", "Word", "Puzzle"]) btn[act + scope] = s.add("ht-hbtn", { tag: "button", text: scope, attrs: { type: "button", tabindex: "-1" } }, row);
                }
                const pen = s.add("ht-penalty", { x: 318, y: 186, w: 290 });
                pen.append(U.el("small", { text: "Points Lost" }), U.el("b", { text: "0" }));
                const lost = (v: number) => { pen.querySelector("b")!.textContent = v ? "−" + v : "0"; s.pop(pen, "ht-flash"); };
                b.select(2, 0, "across");
                s.cursor.show(470, 330);
                await s.wait(400);
                s.sub("Check a square, a word or the whole puzzle");
                await s.cursor.click(btn.CheckWord);
                snake.cells.forEach(([r, c], i) => s.later(i * 70, () => {
                    if (i === 4) { b.mark(r, c, "wrong"); U.restart(b.cell(r, c), "shake"); }
                    else { b.mark(r, c, "locked"); U.restart(b.cell(r, c), "lock-in"); }
                }));
                await s.wait(500);
                lost(5);
                const p = s.pos(pen);
                s.float("−5", p.x + 60, p.y - 20, "bad");
                s.sub("Wrong letters turn red. Right ones lock");
                await s.wait(1700);
                s.sub("Fix it and keep going");
                b.select(2, 4, "across");
                await s.key("E");
                b.mark(2, 4, "wrong", false);
                b.type(2, 4, "E");
                b.wave(snake);
                await s.wait(1000);
                s.sub("Reveal fills a letter in, for 5 points a square");
                b.select(3, 0, "across");
                await s.cursor.click(btn.RevealSquare);
                b.type(3, 0, "S");
                b.mark(3, 0, "revealed");
                U.restart(b.cell(3, 0), "flip");
                lost(10);
                s.float("−5", p.x + 60, p.y - 20, "bad");
                await s.wait(1600);
                s.sub("Revealing the whole puzzle counts as giving up");
                await s.cursor.to(btn.RevealPuzzle);
                const ask = s.add("ht-ask", { x: 330, y: 238, w: 270 });
                ask.append(U.el("b", { text: "Reveal the Whole Puzzle?" }), U.el("small", { text: "This counts as giving up: 0 points." }));
                s.pop(ask);
                await s.wait(1900);
                await s.cursor.to({ x: 560, y: 330 });
                ask.remove();
                await s.wait(400);
            }
        },
        {
            group: "Every Day",
            title: "Five Dailies", len: 8300, text: "Easy, Medium, Hard, a bigger Challenge grid and the Boss. Everyone gets the same puzzles, and they change at your midnight. Solve any one of them to keep your streak.",
            async demo(s) {
                const sc = scene();
                const row = s.add("ht-chips", { x: 30, y: 70, w: 580 });
                const chips = ["Easy", "Medium", "Hard", "Challenge", "Boss"].map((name, i) => {
                    const c = s.add("ht-chip" + (i === 3 ? " challenge" : i === 4 ? " boss" : ""), {}, row);
                    if (i === 4) s.bossArt(sc.bw, "", c);
                    c.append(U.el("b", { text: name }), U.el("small", { text: "Play" }));
                    c.style.opacity = "0";
                    return c;
                });
                const clock = s.add("ht-clock", { x: 470, y: 18, text: "11:59 PM" });
                const streak = s.add("ht-streak", { x: 220, y: 200, w: 200 });
                const num = U.el("b", { text: "4" });
                streak.append(U.el("span", { class: "ht-flame", text: "🔥" }), num, U.el("small", { text: "Day Streak" }));
                await s.wait(200);
                s.sub("Five new puzzles every day");
                for (const c of chips) { c.style.opacity = ""; s.pop(c); await s.wait(170); }
                await s.wait(900);
                s.sub("Everyone gets the same ones");
                await s.wait(1400);
                s.sub("Solve any one to keep your streak");
                chips[1].classList.add("done");
                chips[1].querySelector("small")!.textContent = "✓ 238 pts";
                s.pop(chips[1]);
                await s.wait(500);
                num.textContent = "5";
                s.pop(streak);
                const sp = s.pos(streak);
                s.burst(sp.x - 60, sp.y, "var(--fire-2)", 14);
                await s.wait(1500);
                s.sub("New ones arrive at your midnight");
                clock.textContent = "12:00 AM";
                s.pop(clock);
                await s.wait(400);
                for (const c of chips) { c.classList.remove("done"); c.querySelector("small")!.textContent = "Play"; s.pop(c, "ht-flip"); await s.wait(90); }
                await s.wait(1600);
            }
        },
        {
            title: "Points", len: 10800, text: "Every square is worth points: Easy 5, Medium 8, Hard 10, Challenge 8. A time bonus starts at +90 and drops 10 every minute (longer on bigger grids). Only your first solve of each daily counts.",
            async demo(s) {
                const tiers = s.add("ht-tiers", { x: 40, y: 22, w: 560 });
                const tierEls = [["Easy", 5], ["Medium", 8], ["Hard", 10], ["Challenge", 8]].map(([n, p]) => { const t = s.add("ht-tier", {}, tiers); t.append(U.el("small", { text: n }), U.el("b", { text: p + " a Square" })); return t; });
                s.sub("Every square is worth points");
                for (const t of tierEls) { s.pop(t); await s.wait(220); }
                await s.wait(800);
                tierEls[1].classList.add("on");
                const card = s.add("ht-score", { x: 170, y: 110, w: 300 });
                const rows: Record<string, HTMLElement> = {};
                for (const [k, label] of [["base", "21 Squares × 8"], ["time", "Time"], ["bonus", "Time Bonus"], ["check", "Check"], ["total", "Total"]]) {
                    const r = s.add("ht-srow " + k, {}, card);
                    r.append(U.el("span", { text: label }), rows[k] = U.el("b", { text: "" }));
                    if (k === "check") r.style.opacity = "0";
                }
                rows.base.textContent = "168"; rows.time.textContent = "0:00"; rows.bonus.textContent = "+90"; rows.total.textContent = "258";
                s.sub("Plus a time bonus that drops every minute");
                let shown = 90;
                await s.tween(3600, k => {
                    const sec = Math.round(k * 160);
                    rows.time.textContent = U.fmtTime(sec);
                    const bonus = 90 - 10 * Math.floor(sec / 60);
                    if (bonus !== shown) { shown = bonus; s.pop(rows.bonus.parentElement!, "ht-flash"); }
                    rows.bonus.textContent = "+" + bonus;
                    rows.total.textContent = String(168 + bonus);
                }, k => k);
                await s.wait(500);
                s.sub("Check and Reveal cost points");
                rows.check.parentElement!.style.opacity = "";
                rows.check.textContent = "−5";
                s.pop(rows.check.parentElement!);
                rows.total.textContent = "233";
                s.pop(rows.total.parentElement!, "ht-flash");
                await s.wait(1500);
                s.sub("Only your first solve of each daily counts");
                await s.wait(3100);
            }
        },
        {
            title: "World Leaderboard", len: 8400, text: "Set your name on your account page and your dailies post under it. Everyone's ranked by their total for the day.",
            async demo(s) {
                const list = s.add("ht-lb", { x: 150, y: 14, w: 340 });
                const people = [["Ava R.", 640], ["Ben K.", 590], ["Cleo M.", 505], ["Dev S.", 470], ["Eli T.", 410]];
                const rowOf = (rank: number, name: string | number, pts: string | number, me?: boolean) => { const r = s.add("ht-lbrow" + (me ? " me" : ""), {}, list); r.append(U.el("i", { text: String(rank) }), U.el("span", { text: name }), U.el("b", { text: pts + " pts" })); return r; };
                const rows = people.map(([n, p], i) => rowOf(i + 1, n, p));
                const form = s.add("ht-lbform", { x: 150, y: 232, w: 340 });
                const box = s.add("ht-input", { text: "" }, form), save = s.add("ht-post", { tag: "button", text: "Save", attrs: { type: "button", tabindex: "-1" } }, form);
                box.dataset.ph = "Your name";
                s.cursor.show(560, 320);
                await s.wait(300);
                s.sub("Set your name once, on your account page");
                await s.cursor.click(box);
                box.classList.add("on");
                for (const ch of "Sam P.") { box.textContent += ch; await s.wait(130); }
                box.classList.remove("on");
                await s.wait(300);
                s.sub("Your dailies post under it from then on");
                await s.cursor.click(save);
                s.pop(save, "ht-flash");
                await s.wait(400);
                // your row slides in at third
                const mine = rowOf(3, "Sam P.", 530, true);
                list.insertBefore(mine, rows[2]);
                rows.slice(2).forEach((r, i) => { r.querySelector("i")!.textContent = String(i + 4); });
                rows[4].classList.add("gone");
                s.pop(mine, "ht-slide");
                s.cursor.hide();
                await s.wait(1700);
                s.sub("Everyone's ranked by their total for the day");
                await s.wait(2000);
            }
        },
        {
            title: "Friends", len: 14500, text: "The Friends tab on your account page slides out your friend code and an invite link, lets you add friends and star favorites, and shows what they've posted. Leaderboard > Friends Leaderboard ranks just you and them. After a daily, Challenge a Friend sends a link to the same puzzle: fewer reveals wins, then fewer checks, then the faster time.",
            async demo(s) {
                const code = s.add("ht-code", { x: 150, y: 46, w: 340 });
                const copy = U.el("button", { type: "button", class: "ht-btn", text: "Copy Invite Link", tabindex: "-1" });
                code.append(U.el("div", {}, U.el("small", { text: "Your Code" }), U.el("b", { text: "K7MP-3XQA" })), copy);
                const form = s.add("ht-lbform", { x: 150, y: 150, w: 340 });
                const box = s.add("ht-input", { text: "" }, form), add = s.add("ht-post", { tag: "button", text: "Add", attrs: { type: "button", tabindex: "-1" } }, form);
                box.dataset.ph = "A friend's code";
                s.cursor.show(560, 320);
                s.sub("The Friends tab has your friend code");
                await s.wait(700);
                await s.cursor.click(copy);
                copy.textContent = "Link Copied";
                s.pop(copy, "ht-flash");
                await s.wait(900);
                s.sub("Add a friend with theirs");
                await s.cursor.click(box);
                box.classList.add("on");
                for (const ch of "R4DW-9HTE") { box.textContent += ch; await s.wait(90); }
                box.classList.remove("on");
                await s.cursor.click(add);
                s.pop(add, "ht-flash");
                await s.wait(500);
                code.remove(); form.remove(); s.cursor.hide();
                const head = s.add("ht-calhead", { text: "Friends Leaderboard", x: 150, y: 46 });
                const list = s.add("ht-lb", { x: 150, y: 90, w: 340 });
                [["Ben K.", 590], ["Sam P.", 530, true]].forEach(([n, p, me], i) => {
                    const r = s.add("ht-lbrow" + (me ? " me" : ""), {}, list);
                    r.append(U.el("i", { text: String(i + 1) }), U.el("span", { text: n }), U.el("b", { text: p + " pts" }));
                    s.pop(r, "ht-slide");
                });
                s.sub("Stats ranks just you and your friends");
                await s.wait(2600);
                head.remove(); list.remove();
                s.sub("Finished a daily? Challenge a friend to it");
                const send = s.add("ht-post", { tag: "button", text: "Challenge a Friend", x: 225, y: 140, w: 190, attrs: { type: "button", tabindex: "-1" } });
                s.cursor.show(560, 320);
                await s.wait(700);
                await s.cursor.click(send);
                send.textContent = "Link Copied";
                s.pop(send, "ht-flash");
                await s.wait(1100);
                send.remove();
                s.cursor.hide();
                s.sub("They play the same puzzle, and you both see the result");
                const row = s.add("ht-chips", { x: 130, y: 100, w: 380 });
                const side = (name: string, time: string, note: string) => { const c = s.add("ht-chip", {}, row); c.append(U.el("small", { text: name }), U.el("b", { text: time }), U.el("small", { text: note })); s.pop(c); return c; };
                const me = side("You", "2:41", "No Hints");
                await s.wait(300);
                side("Friend", "2:18", "1 Revealed");
                await s.wait(1100);
                me.classList.add("done");
                s.pop(me);
                const p = s.pos(me);
                s.burst(p.x, p.y, "var(--good)", 14);
                s.sub("Fewer reveals wins, then fewer checks, then the faster time");
                await s.wait(2600);
            }
        },
        {
            title: "Daily Archive", len: 11500, text: "In the menu beside your account: a calendar of every earlier day. The marks on a day are its Easy, Medium, Hard and Challenge. Playing one is practice, so there are no points and your streak doesn't change. Surprise Me picks one you haven't done.",
            async demo(s) {
                const cal = s.add("ht-cal", { x: 40, y: 20, w: 290 });
                const days = [];
                for (let i = 1; i <= 28; i++) {
                    const off = i === 6 || i === 13 || i > 24;
                    const d = s.add("ht-calday" + (off ? " off" : ""), {}, cal);
                    d.append(U.el("i", { text: String(i) }));
                    const pips = U.el("span", {}, ...[0, 1, 2, 3].map(k => U.el("b", { class: !off && (i * 7 + k * 5) % 9 < 3 ? "on p" + k : "p" + k })));
                    d.append(pips);
                    days.push(d);
                }
                const side = s.add("ht-calside", { x: 350, y: 20, w: 250 });
                const head = s.add("ht-calhead", { text: "Pick a Day" }, side);
                const rows = ["Easy", "Medium", "Hard", "Challenge"].map((name, k) => {
                    const r = s.add("ht-calrow p" + k, {}, side);
                    r.append(U.el("i"), U.el("span", { text: name }), U.el("b", { text: "Play" }));
                    r.style.opacity = "0";
                    return r;
                });
                const surprise = s.add("ht-post ht-surprise", { tag: "button", text: "Surprise Me", attrs: { type: "button", tabindex: "-1" } }, side);
                s.cursor.show(580, 330);
                s.sub("Every earlier day is kept in the Daily Archive");
                await s.wait(1300);
                await s.cursor.click(days[16]);
                days[16].classList.add("on");
                head.textContent = "Tuesday the 17th";
                for (const r of rows) { r.style.opacity = ""; s.pop(r); await s.wait(110); }
                await s.wait(500);
                s.sub("Four puzzles for each day, to play any time");
                await s.cursor.click(rows[2].querySelector("b")!);
                rows[2].classList.add("done");
                rows[2].querySelector("b")!.textContent = "✓ 3:12";
                days[16].querySelector(".p2")!.classList.add("on");
                s.pop(days[16]);
                await s.wait(900);
                s.sub("It's practice: no points, and your streak doesn't change");
                await s.wait(2300);
                s.sub("Surprise Me picks one you haven't done");
                await s.cursor.click(surprise);
                days[16].classList.remove("on");
                for (const i of [3, 9, 20, 11, 22]) { days[i].classList.add("on"); await s.wait(130); days[i].classList.remove("on"); }
                days[8].classList.add("on"); s.pop(days[8]);
                head.textContent = "Monday the 9th";
                rows[2].classList.remove("done"); rows[2].querySelector("b")!.textContent = "Play";
                s.cursor.hide();
                await s.wait(1500);
            }
        },
        {
            title: "Puzzle of the Week", len: 8200, text: "The wide tile under Home's weekly quests: a big 11×11 grid that's new every Sunday. Solving it gives two boxes, and it has a leaderboard of its own.",
            async demo(s) {
                const big = Array.from({ length: 11 }, (_, r) => Array.from({ length: 11 }, (_, c) =>
                    ((r === 3 || r === 7) && (c < 2 || c > 8)) || (r === 5 && c === 5) || ((c === 3 || c === 7) && (r < 2 || r > 8)) || (r === 4 && c === 7) || (r === 6 && c === 3) ? "#" : "A").join(""));
                const b = s.board({ x: 34, y: 34, cell: 22, grid: big, cls: "ht-weekgrid" });
                s.add("ht-calhead", { text: "Puzzle of the Week", x: 330, y: 30 });
                const list = s.add("ht-lb", { x: 330, y: 70, w: 280 });
                const people = [["Ava R.", "6:12"], ["Ben K.", "7:40"], ["Cleo M.", "9:05"]].map(([n, t], i) => {
                    const r = s.add("ht-lbrow", {}, list);
                    r.append(U.el("i", { text: String(i + 1) }), U.el("span", { text: n }), U.el("b", { text: t }));
                    r.style.opacity = "0";
                    return r;
                });
                s.sub("A big grid, new every Sunday");
                s.pop(b.el);
                await s.wait(700);
                b.select(0, 0, "across");
                for (let c = 0; c < 3; c++) { b.type(0, c, "SUN"[c]); await s.wait(220); }
                await s.wait(900);
                s.sub("It has a leaderboard of its own");
                for (const r of people) { r.style.opacity = ""; s.pop(r, "ht-slide"); await s.wait(260); }
                await s.wait(1500);
                s.sub("Solving it gives two boxes");
                for (const [i, kind] of ["icon", "general"].entries()) {
                    const box = s.add("ht-weekbox", { x: 380 + i * 100, y: 210, w: 70, h: 70, html: Boxes.boxSvg(kind, 70) });
                    s.pop(box);
                    s.burst(415 + i * 100, 245, "#ffd95a", 12);
                    await s.wait(350);
                }
                await s.wait(2200);
            }
        },
        {
            title: "Builder", len: 13700, text: "In the Builder you draw a grid of your own, type any answers, write the clues and create a link to send to anyone. Puzzles you make give no points or quests, and they're deleted after 90 days without being opened.",
            async demo(s) {
                const b = s.board({ x: 34, y: 40, cell: 44 });
                const blacks = [b.cell(0, 4), b.cell(4, 0)];
                for (const d of blacks) d.classList.remove("block");
                s.cursor.show(560, 320);
                s.sub("Draw a grid of your own");
                await s.wait(600);
                for (const d of blacks) { await s.cursor.click(d); d.classList.add("block"); s.pop(d); await s.wait(250); }
                s.sub("Type any answers you like");
                await b.typeWord(b.entry("across", 1), { ms: 120 });
                await b.typeWord(b.entry("across", 5), { ms: 110 });
                b.unselect();
                s.sub("Write a clue for each one");
                const fields = [["1A", CLUES.across[1]], ["5A", CLUES.across[5]]].map(([n, text], i) => {
                    const f = s.add("ht-input", { x: 320, y: 50 + i * 52, w: 290 });
                    f.dataset.ph = n + " Clue";
                    return [f, n + "  " + text] as [HTMLElement, string];
                });
                for (const [f, text] of fields) {
                    await s.cursor.click(f);
                    f.classList.add("on");
                    await s.tween(900, k => { f.textContent = text.slice(0, Math.round(k * text.length)); }, k => k);
                    f.classList.remove("on");
                }
                const make = s.add("ht-post", { tag: "button", text: "Create Link", x: 320, y: 168, w: 140, attrs: { type: "button", tabindex: "-1" } });
                s.pop(make);
                await s.cursor.click(make);
                s.pop(make, "ht-flash");
                const link = s.add("ht-input", { text: "schmollcrossword.com/?puzzle=k7m2", x: 320, y: 222, w: 290, style: { "font-size": "13px", "white-space": "nowrap" } });
                s.pop(link, "ht-slide");
                const p = s.pos(link);
                s.burst(p.x, p.y, "var(--accent)", 14);
                s.sub("Create a link and send it to anyone");
                await s.wait(2000);
                s.cursor.hide();
                s.sub("These are just for fun: no points or quests");
                await s.wait(2200);
            }
        },
        {
            group: "Rewards",
            title: "Quests", len: 11000, text: "Home has eight Daily Quests and eight Weekly Quests, the same for everyone. A daily quest gives a reward box and a weekly one gives two. Finish all eight for more boxes, and for the week's badge.",
            async demo(s) {
                const card = s.add("ht-quests", { x: 90, y: 16, w: 460 });
                s.add("ht-qhead", { text: "Daily Quests" }, card);
                const quest = (text: string, have: number, of: number, kind: string) => {
                    const r = s.add("ht-quest", {}, card);
                    const bar = U.el("i", { style: { width: (have / of * 100) + "%" } }), count = U.el("small", { text: `${have} / ${of}` });
                    const box = U.el("span", { class: "ht-qbox", html: Boxes.boxSvg(kind, 40) });
                    r.append(U.el("div", {}, U.el("b", { text }), U.el("span", { class: "ht-qbar" }, bar), count), box);
                    return { r, bar, count, box };
                };
                const a = quest("Solve 2 Dailies", 1, 2, "general"), b = quest("Finish a Level With 3 Stars", 0, 1, "icon"), c = quest("Solve Without Check or Reveal", 0, 1, "general");
                const goal = s.add("ht-qgoal", { text: "All eight: one more box" }, card);
                s.sub("Small goals, new every day");
                await s.wait(1900);
                const done = async (q: ReturnType<typeof quest>, of: number) => {
                    await s.tween(900, k => { q.bar.style.width = Math.max(parseFloat(q.bar.style.width) || 0, k * 100) + "%"; });
                    q.count.textContent = `${of} / ${of}`;
                    q.r.classList.add("done");
                    s.pop(q.r);
                    s.pop(q.box, "ht-flash");
                    const p = s.pos(q.box);
                    s.burst(p.x, p.y, "var(--good)", 12);
                };
                s.sub("Solve puzzles and they fill in by themselves");
                await done(a, 2);
                await s.wait(1100);
                await done(b, 1);
                await s.wait(900);
                s.sub("Every finished quest gives a box");
                await s.wait(2000);
                s.sub("Weekly Quests are bigger, and finishing all eight earns a badge");
                goal.textContent = "All eight this week: three boxes and the badge";
                s.pop(goal, "ht-flash");
                c.r.classList.add("dim");
                await s.wait(2600);
            }
        },
        {
            title: "Reward Boxes", len: 10500, text: "Open a box from the Quests card or the results. The reel spins and lands on something you don't have yet, or on coins. A box for one kind, like an Icon Box, always gives that kind until you own them all.",
            async demo(s) {
                const box = s.add("ht-bigbox", { x: 250, y: 40, w: 140, h: 140, html: Boxes.boxSvg("general", 140) });
                const open = s.add("ht-post ht-open", { tag: "button", text: "Open", x: 272, y: 220, w: 96, attrs: { type: "button", tabindex: "-1" } });
                s.cursor.show(560, 320);
                s.sub("Open a box you've won");
                await s.wait(900);
                await s.cursor.click(open);
                open.remove();
                s.cursor.hide();
                box.classList.add("shake");
                await s.wait(1100);
                s.burst(320, 110, "#ffd95a", 22);
                box.remove();
                const win = s.add("ht-reel", { x: 60, y: 70, w: 520, h: 110 });
                const strip = s.add("ht-strip", {}, win);
                const R = Collection.RARITY_COLOR;
                const prizes = [["common", "Paper"], ["uncommon", "Teal"], ["common", "20 Coins"], ["rare", "Sunset"], ["common", "Slate"], ["epic", "Aurora"], ["uncommon", "Clay"], ["common", "Ink"], ["rare", "Comet"], ["legendary", "Gold Leaf"], ["common", "Cream"], ["uncommon", "Moss"], ["rare", "Lantern"], ["epic", "Nebula"], ["common", "Sky"], ["rare", "Coral"], ["uncommon", "Denim"], ["common", "Grass"]];
                prizes.forEach(([r, name]) => { const t = s.add("ht-prize", { style: { "--rc": R[r] } }, strip); t.append(U.el("b", { text: name }), U.el("small", { text: r.charAt(0).toUpperCase() + r.slice(1) })); });
                s.add("ht-marker", {}, win);
                s.sub("The reel spins past everything you could get");
                const lands = 13, pitch = 108, to = lands * pitch + 50 - 260;
                await s.tween(3600, k => { strip.style.transform = `translateX(${-to * k}px)`; }, k => 1 - Math.pow(1 - k, 3.2));
                const won = strip.children[lands];
                won.classList.add("won");
                s.burst(320, 125, R.epic, 18);
                s.sub("And lands on something you don't have yet");
                await s.wait(1500);
                const say = s.add("ht-bubble", { x: 205, y: 6, w: 230 });
                say.append(U.el("span", { text: "Use it now?" }), U.el("button", { type: "button", class: "ht-post ht-use", text: "Use It", tabindex: "-1" }));
                s.sub("A bubble over it offers to use it straight away");
                await s.wait(1900);
            }
        },
        {
            title: "The Collection", len: 11500, text: "Everything you can win or buy with coins: player icons, banners, board colours, fonts, win effects, typing trails and highlights. Open it from the menu beside your account. Coins buy Common and Uncommon things; Rare, Epic and Legendary only come from boxes.",
            async demo(s) {
                const b = s.board({ x: 40, y: 40, cell: 40 });
                b.fill(b.entries.filter(e => e.dir === "across").slice(0, 3));
                const tabs = s.add("ht-ctabs", { x: 280, y: 24, w: 320 });
                for (const t of ["Icons", "Banners", "Colours", "Fonts", "Effects", "Trails", "Highlights"]) s.add("ht-ctab" + (t === "Colours" ? " on" : ""), { text: t }, tabs);
                const grid = s.add("ht-swatches", { x: 280, y: 108, w: 320 });
                const picks = Collection.COLOURS.filter((x, i) => !x.live && i % 9 === 2).slice(0, 8);
                const swatches = picks.map(c => { const w = s.add("ht-swatch", { style: { "--c": c.cell, "--g": c.grid, "--i": c.ink } }, grid); w.append(U.el("i", { text: "A" }), U.el("small", { text: c.name })); return w; });
                const coins = s.add("ht-coins", { x: 482, y: 240, text: "250 coins" });
                const paint = (c: (typeof picks)[number]) => { b.el.style.background = c.grid; b.cells.forEach(row => row.forEach(d => { if (!d.classList.contains("block")) { d.style.background = c.cell; d.style.color = c.ink; } })); };
                s.cursor.show(580, 340);
                s.sub("Dress up your board in the Collection");
                await s.wait(1200);
                for (const [i, k] of [[1, 0], [2, 1]]) {
                    await s.cursor.click(swatches[i]);
                    swatches.forEach(w => w.classList.remove("on")); swatches[i].classList.add("on");
                    paint(picks[i]); s.pop(b.el);
                    if (k) { coins.textContent = "170 coins"; s.pop(coins, "ht-flash"); s.sub("Coins buy Common and Uncommon ones"); }
                    await s.wait(1300);
                }
                s.sub("Rare, Epic and Legendary ones only come from boxes");
                await s.cursor.click(swatches[6]);
                swatches.forEach(w => w.classList.remove("on")); swatches[6].classList.add("on");
                paint(picks[6]); s.pop(b.el);
                s.cursor.hide();
                await s.wait(2600);
            }
        },
        {
            group: "Campaign and More",
            title: "The Campaign", len: 18000, text: "The campaign opens on the Atlas, a map of fifteen worlds. Each is an island with five levels. Every level practises a skill and earns up to three stars; the fifth is the boss, who holds a page of the Everbook. The Everbook has the shop, your skills and your hero. The Atlas button, M, or scrolling out brings the map back.",
            async demo(s) {
                const sc = scene(), bio = Campaign.biome(sc.bw);
                // the island: its top, a road of five stops winding back to the boss, who holds the page
                const isle = s.add("ht-isle", { x: 110, y: 112, w: 420, h: 196, style: { "--ground": bio.ground, "--hill": bio.hill, "--path": bio.path } });
                const spots: Square[] = [[78, 150], [300, 128], [120, 84], [290, 62], [210, 34]];
                const road = U.svg("svg", { class: "ht-isle-road", viewBox: "0 0 420 196" });
                U.svg("path", { d: "M78 150 C 190 160, 260 150, 300 128 S 140 104, 120 84 S 250 76, 290 62 S 230 40, 210 34" }, road);
                isle.appendChild(road);
                const nodes = spots.map(([x, y], i) => {
                    if (i === 4) { const who = s.add("ht-isle-boss", { x: x - 46, y: y - 108, w: 92, h: 92 }, isle); s.bossArt(sc.bw, "", who); return who; }
                    const n = s.add("ht-node small", { x, y, text: String(i + 1) }, isle);
                    return n;
                });
                const leaf = s.add("ht-leaf", { x: spots[4][0] - 9, y: spots[4][1] - 134 }, isle);
                const coins = s.add("ht-coins", { x: 24, y: 18 }), coinNum = U.el("span", { text: " 120" });
                coins.append(U.icon("coin"), coinNum);
                const bookBtn = s.add("ht-bookbtn", { x: 482, y: 16, text: "Everbook" });
                const look = Campaign.hero && Campaign.hero();
                const token = look ? s.add("ht-token ht-hero", { html: Hero.svg(look, "", { still: true }), x: 0, y: 0, w: 52, h: 52 }, isle) : s.face(sc.w.id, 46, "happy", isle, { x: 0, y: 0 });
                token.classList.add("ht-token");
                const place = (x: number, y: number) => { token.style.left = x + "px"; token.style.top = (y - 40) + "px"; };
                place(...spots[0]);
                // the Atlas first: pick an island there and fly down to it
                const parts = [isle, coins, bookBtn];
                parts.forEach(el => { el.style.opacity = "0"; });
                const sea = () => ["paper", "garden", "squirrel", "candy", "ocean", "snow"].map((wid, i) => {
                    const bb = Campaign.biome(wid), m = s.add("ht-mini", { x: 70 + (i % 3) * 180, y: 196 - Math.floor(i / 3) * 110, style: { "--ground": bb.ground, "--hill": bb.hill } });
                    s.bossArt(wid, "", m);
                    m.style.animationDelay = (i * 80) + "ms";
                    s.pop(m, "ht-rise");
                    return m;
                });
                const minis = sea();
                s.sub("The campaign opens on the Atlas: pick an island");
                await s.wait(1100);
                s.cursor.show(320, 300);
                await s.cursor.click(minis[0]);
                s.cursor.hide();
                minis.forEach(m => m.remove());
                parts.forEach(el => { el.style.opacity = ""; });
                s.pop(isle, "ht-pop");
                s.sub("Fifteen worlds, each an island with five levels");
                await s.wait(1500);
                s.sub("Each level practises a skill and earns up to three stars");
                let c = 120;
                for (let i = 0; i < 4; i++) {
                    const [x, y] = spots[i], stars = [3, 2, 3, 1][i];
                    const st = s.add("ht-stars", { x, y: y - 64, text: "★".repeat(stars) + "☆".repeat(3 - stars) }, isle);
                    s.pop(st);
                    nodes[i].classList.add("done");
                    c += 20; coinNum.textContent = " " + c; s.pop(coins, "ht-flash");
                    await s.wait(420);
                    const [nx, ny] = spots[i + 1];
                    if (i < 3) await s.tween(520, k => place(U.lerp(x, nx, k), U.lerp(y, ny, k) - Math.sin(k * Math.PI) * 26));
                    if (i === 1) s.sub("Coins come from stars and first clears");
                }
                s.sub("The fifth is the boss. It holds a page of the Everbook");
                s.pop(nodes[4], "ht-shake");
                s.pop(leaf, "ht-flash");
                const bp = s.pos(leaf);
                s.burst(bp.x, bp.y, "#ffd66b", 14);
                await s.wait(2200);
                // the Everbook: the shop, your skills and your hero
                s.cursor.show(560, 300);
                s.sub("The Everbook has the shop, your skills and your hero");
                await s.cursor.click(bookBtn);
                const book = s.add("ht-book", { x: 150, y: 70, w: 340, h: 210 });
                const tabs = s.add("ht-book-tabs", {}, book);
                const names = ["Shop", "Skills", "Hero"], tabEls = names.map(n => s.add("ht-book-tab", { tag: "span", text: n }, tabs));
                const page = s.add("ht-book-page", {}, book);
                const fill = (k: number) => {
                    tabEls.forEach((t, i) => t.classList.toggle("on", i === k));
                    page.replaceChildren();
                    if (k === 0) ["Letter Reveal", "Word Reveal", "Time Stop"].forEach(n => s.add("ht-book-row", { text: n }, page));
                    else if (k === 1) ["Definitions", "Plurals", "Crossings"].forEach(n => s.add("ht-book-row", { text: n + "  ★★★" }, page));
                    else if (look) s.add("ht-book-hero", { html: Hero.svg(look, "", { still: true }) }, page);
                    else s.add("ht-book-row", { text: "Make your hero" }, page);
                    s.pop(page, "ht-turn");
                };
                fill(0);
                s.pop(book, "ht-pop");
                s.cursor.hide();
                for (let k = 1; k < 3; k++) { await s.wait(1100); fill(k); }
                await s.wait(1300);
                book.classList.add("gone");
                // back to the Atlas: every island at once
                s.sub("The Atlas button, or M, brings the map back");
                await s.key("M");
                isle.classList.add("far");
                sea();
                await s.wait(2600);
            }
        },
        {
            title: "Worlds", len: 10300, text: "Pick a world with its button at the top, next to Settings, or in Settings. Each one has its own look, sounds and animations, in light and dark.",
            async demo(s) {
                const tools = s.add("ht-tools", { x: 452, y: 14 });
                const q = s.add("ht-tool", { text: "?" }, tools), globe = s.add("ht-tool", { text: Worlds.current.icon || "🌍" }, tools);
                s.add("ht-tool", { text: "🔊" }, tools);
                const frame = s.add("ht-preview", { x: 128, y: 58, w: 384, h: 216 });
                frame.style.opacity = "0";
                const cv = s.add("", { tag: "canvas", attrs: { width: 768, height: 432 } }, frame);
                const name = s.add("ht-pname", {}, frame);
                const mode = s.add("ht-mode", { x: 262, y: 282 }, s.world);
                const light = s.add("", { tag: "span", text: "☀ Light" }, mode), dark = s.add("", { tag: "span", text: "☾ Dark" }, mode);
                let anim: { step(dt: number): void } | null = null;
                const show = (id: string, theme: string) => {
                    try { anim = Worlds.preview(cv as HTMLCanvasElement, id, theme); } catch (err) { anim = null; }
                    const w = Worlds.byId[id];
                    name.textContent = (w.icon ? w.icon + " " : "") + w.name;
                    light.classList.toggle("on", theme === "light"); dark.classList.toggle("on", theme === "dark");
                    s.pop(frame, "ht-fade");
                };
                s.every(dt => { if (anim && U.motion() !== "still") anim.step(Math.min(0.05, dt / 1000)); });
                s.cursor.show(560, 320);
                await s.wait(300);
                s.sub("Pick a world with its button at the top");
                await s.cursor.click(globe);
                frame.style.opacity = "";
                const ids = [Worlds.current.plain ? "garden" : Worlds.current.id, ...["space", "candy", "rain", "volcano"].filter(id => id !== Worlds.current.id)].slice(0, 4);
                show(ids[0], "light");
                s.cursor.hide();
                await s.wait(1300);
                s.sub("Each has its own look, sounds and animations");
                for (const id of ids.slice(1)) { await s.wait(1250); show(id, Worlds.byId[id].modes.includes("light") ? "light" : "dark"); }
                await s.wait(1300);
                s.sub("In light and dark");
                const last = ids.find(id => Worlds.byId[id].modes.length > 1) || ids[0];
                show(last, "light");
                await s.wait(900);
                show(last, "dark");
                await s.wait(1600);
                void q;
            }
        },
        {
            title: "Sound", len: 11800, text: "The speaker at the top opens every sound option. Master Volume changes everything, and its button mutes it all. Level Music and Boss Music each have a slider: all the way down turns that music off. Effects has All Effects, the bosses' attacks and your abilities, and switches for typing and clicks. Settings has the same ones, and in a level or a boss fight a slider changes its music.",
            async demo(s) {
                const tools = s.add("ht-tools", { x: 452, y: 14 });
                s.add("ht-tool", { text: "?" }, tools); s.add("ht-tool", { text: Worlds.current.icon || "🌍" }, tools);
                const spk = s.add("ht-tool", { text: "🔊" }, tools);
                const menu = s.add("ht-sound", { x: 330, y: 54, w: 280 });
                menu.style.opacity = "0";
                // a switch is its row; a slider also has how to move it
                type Slider = { r: HTMLElement; set(x: number): void; knob: HTMLElement; v: number };
                const rows: Record<string, unknown> = {};
                const sw = (key: string, label: string, on = true) => { const r = s.add("ht-srow2", {}, menu); r.append(U.el("i", { class: "ht-switch" + (on ? " on" : "") }), U.el("span", { text: label })); rows[key] = r; return r; };
                const sl = (key: string, label: string, v: number) => {
                    const r = s.add("ht-slider", {}, menu);
                    const out = U.el("b", { text: v + "%" }), track = U.el("i", { class: "ht-track" }), fill = U.el("i", { class: "ht-tfill" }), knob = U.el("i", { class: "ht-knob" });
                    track.append(fill, knob);
                    r.append(U.el("span", { text: label }), out, track);
                    const set = (x: number) => { fill.style.width = x + "%"; knob.style.left = x + "%"; out.textContent = Math.round(x) ? Math.round(x) + "%" : "Off"; };
                    set(v);
                    rows[key] = { r, set, knob, v };
                    return r;
                };
                // (the same layout as the real menu: Master, then Music and Effects)
                sl("master", "Master Volume", 96);
                s.add("ht-shead", { text: "Music" }, menu); sl("level", "Level Music", 100); sl("bossm", "Boss Music", 100);
                s.add("ht-shead", { text: "Effects" }, menu); sl("fx", "All Effects", 100); sl("boss", "Boss Fight Effects", 100); sw("typing", "Typing Sounds"); sw("clicks", "Click Sounds");
                const drag = async (key: string, from: number, to: number, ms: number) => {
                    const row = rows[key] as Slider;
                    await s.cursor.to(row.knob);
                    await s.tween(ms, k => { row.set(U.lerp(from, to, k)); s.cursor.show(s.pos(row.knob).x, s.pos(row.knob).y); });
                };
                s.cursor.show(560, 330);
                await s.wait(300);
                s.sub("The speaker at the top opens every sound option");
                await s.cursor.click(spk);
                menu.style.opacity = "";
                s.pop(menu);
                await s.wait(1200);
                s.sub("Master Volume changes everything");
                await drag("master", 96, 70, 800);
                await s.wait(600);
                s.sub("Level Music and Boss Music each have their own");
                await drag("bossm", 100, 55, 800);
                await s.wait(600);
                s.sub("All the way down turns it off");
                await drag("level", 100, 0, 900);
                await s.wait(700);
                s.sub("The bosses' attacks and your abilities have their own");
                await drag("boss", 100, 65, 800);
                await s.wait(700);
                s.sub("Typing and clicks can go quiet on their own");
                await s.cursor.click((rows.typing as HTMLElement).querySelector(".ht-switch")!);
                (rows.typing as HTMLElement).querySelector(".ht-switch")!.classList.remove("on");
                await s.wait(1600);
                s.cursor.hide();
            }
        }
    ];

    const BOSS: Chapter[] = [
        {
            title: "The Race", len: 7700, text: "You and the boss each get a board. Finish yours first to win. If the boss finishes its board first, you lose. The bar at the top shows who's ahead. Right words in a row make a combo, and each one holds the boss's next attack back a little longer.",
            async demo(s) {
                const sc = scene(), race = s.race();
                const b = s.board({ x: 40, y: 78, cell: 42 });
                const panel = s.add("ht-bpanel", { x: 372, y: 78, w: 230, h: 226 });
                s.bossArt(sc.bw, "big", panel);
                const bb = s.bossBoard(panel);
                await s.wait(300);
                s.sub("You and the boss each get a board");
                let bossK = 0;
                s.every(dt => { if (bossK < 0.92) { bossK = Math.min(0.92, bossK + dt / 9000); bb.set(bossK); race.set(b.pct(), bossK); } });
                await s.wait(900);
                for (const n of [1, 5]) await b.typeWord(b.entry("across", n), { ms: 90, keys: false });
                s.sub("The bar shows who's ahead");
                s.pop(race.el, "ht-flash");
                for (const n of [7, 8]) await b.typeWord(b.entry("across", n), { ms: 90, keys: false });
                s.sub("Finish yours first to win");
                await b.typeWord(b.entry("across", 9), { ms: 90, keys: false });
                race.set(1, bossK);
                await b.solve();
                bossK = 1;     // (stops the boss)
                s.pop(panel, "ht-shake");
                await s.banner("You Win", "good", 1500);
                s.sub("If the boss finishes first, it wins");
                await s.wait(1500);
            }
        },
        {
            title: "Phases", len: 6900, text: "Later bosses have more than one phase. Finish a board and the next, bigger one starts right away.",
            async demo(s) {
                const race = s.race();
                const dots = s.add("ht-phases", { x: 284, y: 68 });
                const ds = [1, 2, 3].map(() => s.add("", { tag: "i" }, dots));
                ds[0].classList.add("on");
                const b = s.board({ x: 219, y: 96, cell: 38 });
                b.fill(b.entries.filter(e => e.dir === "across" && e.num !== 9));
                race.set(b.pct(), 0.5);
                await s.wait(300);
                s.sub("Later bosses have more than one phase");
                await s.wait(900);
                await b.typeWord(b.entry("across", 9), { ms: 120, keys: false });
                race.set(1, 0.5);
                await b.solve();
                s.sub("Finish a board and the next one starts right away");
                b.el.classList.add("ht-out");
                await s.banner("Phase 2", "", 1100);
                b.el.remove();
                ds[1].classList.add("on");
                const big = s.board({ x: 216, y: 94, cell: 32, grid: ["....#.", "......", "...#..", "..#...", "......", ".#...."].map(r => r.replace(/\./g, "A")), nums: true, cls: "ht-in" });
                for (const row of big.cells) for (const d of row) { const l = d.querySelector(".ltr"); if (l) l.textContent = ""; }
                race.set(0, 0);
                await s.wait(900);
                s.sub("Each board is bigger than the last");
                await s.wait(2200);
            }
        },
        {
            title: "Attacks", len: 13000, text: "Every so often the boss winds up an attack. The warning box under the bar shows its name and a countdown. Finish any right word before it runs out to block it.",
            async demo(s) {
                const race = s.race(), warn = s.warn();
                const b = s.board({ x: 224, y: 112, cell: 36 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b), ACROSS(7)(b)]);
                const seven = ACROSS(8)(b);
                seven.cells.slice(0, 3).forEach(([r, c], i) => b.type(r, c, seven.answer[i]));
                b.select(3, 3, "across");
                race.set(b.pct(), 0.45);
                await s.wait(300);
                s.sub("The boss winds up an attack");
                const run = warn.windup("Ink Blot", "Finish a word to block it", 4200);
                await s.wait(1500);
                s.sub("Finish any right word before it runs out to block it");
                await s.wait(600);
                await b.typeWord(seven, { ms: 220, from: 3 });
                warn.cancel();
                await run;
                warn.show("🛡️ Blocked", "Ink Blot was stopped.", "good");
                const p = s.pos(warn.el);
                s.burst(p.x, p.y, "var(--good)", 14);
                race.set(b.pct(), 0.5);
                await s.wait(1800);
                s.sub("If one lands, the box says how to undo it");
                const landed = await warn.windup("Ink Blot", "Finish a word to block it", 2200);
                if (landed) {
                    warn.show("🖋️ Ink Blot Hit You", "Tip: Click The Blots To Wipe Them", "bad");
                    const blots = [[0, 1], [2, 3], [1, 2]].map(([r, c]) => { const bl = s.add("ht-blot", {}, b.cell(r, c)); s.pop(bl); return bl; });
                    s.cursor.show(560, 330);
                    await s.wait(900);
                    for (const bl of blots) { await s.cursor.click(bl); bl.classList.add("gone"); await s.wait(150); }
                    s.cursor.hide();
                }
                await s.wait(1200);
            }
        },
        {
            title: "Fighting Back", len: 8000, text: "Some attacks put a target somewhere on the screen. Click it to turn the attack on the boss. If an attack lands, the warning box says how to undo it.",
            async demo(s) {
                const sc = scene(), race = s.race(), warn = s.warn();
                const b = s.board({ x: 60, y: 112, cell: 36 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                race.set(b.pct(), 0.4);
                const panel = s.add("ht-bpanel", { x: 400, y: 112, w: 200, h: 200 });
                const art = s.bossArt(sc.bw, "big", panel);
                s.sub("Some attacks put a target on the screen");
                const run = warn.windup("Icicle", "Click the target 3 times to send it back", 9000);
                const tgt = s.add("ht-target", { x: 330, y: 230 });
                const count = s.add("ht-tcount", { text: "0 / 3" }, tgt);
                let tx = 330, ty = 230, vx = 40, vy = -26;
                s.every(dt => { tx += vx * dt / 1000; ty += vy * dt / 1000; if (tx < 40 || tx > 600) vx = -vx; if (ty < 110 || ty > 330) vy = -vy; tgt.style.left = tx + "px"; tgt.style.top = ty + "px"; });
                s.cursor.show(560, 330);
                await s.wait(1200);
                s.sub("Click it to turn the attack on the boss");
                const spots = [[150, 300], [520, 140], [300, 160]];
                for (let i = 0; i < 3; i++) {
                    await s.cursor.to({ x: tx + vx * 0.65, y: ty + vy * 0.65 }, 650);
                    await s.cursor.click();
                    count.textContent = `${i + 1} / 3`;
                    s.pop(tgt, "ht-flash");
                    if (i < 2) { [tx, ty] = spots[i]; tgt.style.left = tx + "px"; tgt.style.top = ty + "px"; s.pop(tgt); await s.wait(350); }
                }
                warn.cancel();
                await run;
                tgt.remove();
                await s.fly("❄️", { x: tx, y: ty }, s.pos(art), 600);
                art.classList.add("frozen");
                s.pop(panel, "ht-shake");
                warn.show("✋ Countered", "The icicle froze the boss.", "good");
                s.cursor.hide();
                await s.wait(2400);
            }
        },
        {
            title: "Lost Letters", len: 8600, text: "Squares the boss erases or changes get a ✕ or ⇄ mark. Click one to put your letter back.",
            async demo(s) {
                const sc = scene();
                const b = s.board({ x: 70, y: 52, cell: 48 });
                b.fill(b.entries.filter(e => e.dir === "across" && e.num < 9));
                const panel = s.add("ht-bpanel", { x: 400, y: 70, w: 200, h: 200 });
                const art = s.bossArt(sc.bw, "big", panel);
                await s.wait(300);
                s.sub("The boss can erase or change your letters");
                s.pop(art, "ht-shake");
                const hits: [number, number, string, string?][] = [[1, 1, "erased"], [3, 2, "erased"], [2, 3, "changed", "Q"]];
                for (const [r, c, kind, ch] of hits) {
                    await s.fly("✕", s.pos(art), b.center(r, c), 420);
                    b.type(r, c, kind === "changed" ? ch! : "");
                    const m = s.add("hit-mark " + kind, { tag: "span" }, b.cell(r, c));
                    (b.cell(r, c) as Marked)._mark = m;
                    U.restart(b.cell(r, c), "shake");
                    await s.wait(150);
                }
                await s.wait(1000);
                s.sub("Click a marked square to put your letter back");
                s.cursor.show(560, 330);
                for (const [r, c] of hits) {
                    await s.cursor.click(b.cell(r, c));
                    (b.cell(r, c) as Marked)._mark.remove();
                    b.type(r, c, GRID[r][c]);
                    U.restart(b.cell(r, c), "ok");
                    await s.wait(250);
                }
                s.cursor.hide();
                await s.wait(1600);
            }
        },
        {
            title: "Abilities", len: 7800, text: "Keys 1, 2 and 3. In the campaign, equip any three you've unlocked, on the boss's sheet or in the shop. Each use costs one, and coins buy more.",
            async demo(s) {
                const sc = scene(), race = s.race(), warn = s.warn();
                const b = s.board({ x: 40, y: 108, cell: 34 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                const panel = s.add("ht-bpanel", { x: 430, y: 108, w: 180, h: 186 });
                const art = s.bossArt(sc.bw, "big", panel);
                const bb = s.bossBoard(panel, { cell: 13 });
                bb.set(0.5);
                race.set(b.pct(), 0.5);
                const list = sc.abilities.slice(0, 3);
                const bar = s.abilityBar(list, { x: 232, y: 136, w: 186 });
                await s.wait(300);
                s.sub("Press 1, 2 or 3 to use an ability");
                await s.wait(700);
                await bar.use(0);
                warn.show(list[0].icon + " " + list[0].name, list[0].desc, "mine");
                if (list[0].fx && list[0].fx.on === "me") { b.el.classList.add("ht-glow"); s.later(1600, () => b.el.classList.remove("ht-glow")); }
                else { await s.fly(list[0].icon, s.pos(bar.cards[0]), s.pos(art), 550); bb.knock(3); race.set(b.pct(), 0.4); s.pop(panel, "ht-shake"); }
                await s.wait(1900);
                s.sub("In the campaign, equip any three you've unlocked");
                const other = Powers.ABILITIES.find(a => a.world !== sc.bw && a.world === "space") || Powers.ABILITIES.find(a => a.world !== sc.bw);
                const c2 = bar.cards[1];
                s.pop(c2, "ht-flip");
                await s.wait(250);
                c2.querySelector(".ht-aic")!.textContent = other!.icon;
                c2.querySelector("b")!.textContent = other!.name;
                await s.wait(1800);
                s.sub("Each use costs one. Coins buy more");
                const cp = s.pos(bar.cards[0]);
                s.float("×2 left", cp.x, cp.y - 30);
                await s.wait(1800);
            }
        },
        {
            title: "Close Calls", len: 12000, text: "When the boss is 85% done, the screen turns red and the warning box says so. Get two and a half times as far as the boss and it gets angry: faster, with more attacks.",
            async demo(s) {
                const sc = scene(), race = s.race(), warn = s.warn();
                const b = s.board({ x: 224, y: 112, cell: 36 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b), ACROSS(7)(b)]);
                race.set(0.6, 0.66);
                await s.wait(300);
                s.sub("Watch the boss's side of the bar");
                await race.to(0.62, 0.86, 2400);
                s.world.classList.add("ht-close");
                warn.show(`⚠ ${sc.boss.name} Is 86% Done`, "Almost there. Finish words fast, and use an ability now.", "close");
                s.sub("At 85% the screen turns red");
                await s.wait(1600);
                await b.typeWord(ACROSS(8)(b), { ms: 90, keys: false });
                await b.typeWord(ACROSS(9)(b), { ms: 90, keys: false });
                await b.solve();
                s.world.classList.remove("ht-close");
                warn.hide();
                await s.wait(600);
                s.sub("Get far ahead and it gets angry");
                b.el.remove();
                const b2 = s.board({ x: 224, y: 112, cell: 36 });
                b2.fill(b2.entries.filter(e => e.dir === "across" && e.num < 8));
                race.set(0.2, 0.2);
                await race.to(0.62, 0.3, 1600);
                race.el.classList.add("rage");
                warn.show(`😡 ${sc.boss.name} Is Enraged`, "", "rage");
                s.pop(race.el, "ht-shake");
                await s.wait(1300);
                s.sub("Faster, with more attacks");
                await race.to(0.66, 0.5, 2000);
                await s.wait(600);
                s.sub("Finish 2 words to calm it down");
                await s.wait(1100);
                race.el.classList.remove("rage");
                warn.hide();
                await s.wait(700);
            }
        },
        {
            title: "Stars", len: 10500, text: "One star for winning, two if the boss stayed under 85%, and three if it stayed under 60%.",
            async demo(s) {
                const sc = scene();
                const card = s.add("ht-starcard", { x: 160, y: 40, w: 320 });
                s.bossArt(sc.bw, "", card);
                const title = U.el("b", { text: "You Won" });
                const meter = s.add("ht-meter", {}, card), fill = s.add("ht-mfill", {}, meter);
                s.add("ht-mline a", {}, meter); s.add("ht-mline b", {}, meter);
                const pct = U.el("small", { text: "" }), stars = U.el("div", { class: "ht-bigstars", text: "☆☆☆" });
                card.append(title, pct, stars);
                const one = async (k: number, n: number, line: string) => {
                    fill.style.width = "0";
                    stars.textContent = "☆☆☆";
                    s.sub(line);
                    await s.tween(1100, t => { fill.style.width = (t * k * 100).toFixed(1) + "%"; pct.textContent = `The boss got to ${Math.round(t * k * 100)}%`; }, U.ease.outCubic);
                    for (let i = 1; i <= n; i++) { stars.textContent = "★".repeat(i) + "☆".repeat(3 - i); s.pop(stars); await s.wait(260); }
                    await s.wait(1300);
                };
                await s.wait(300);
                await one(0.93, 1, "One star for winning");
                await one(0.74, 2, "Two if the boss stayed under 85%");
                await one(0.48, 3, "Three if it stayed under 60%");
                const p = s.pos(stars);
                s.burst(p.x, p.y, "#f6c445", 18);
                await s.wait(1000);
            }
        },
        {
            title: "The Boss on Daily", len: 9700, text: "Today's boss and the fifth daily. A win scores 8 a square plus 50 a star, minus Check and Reveal. Your right words stay locked in for your next attempt. Every earlier attempt takes 50 off, and your best of the day is kept.",
            async demo(s) {
                const sc = scene();
                const a1 = s.add("ht-attempt lost", { x: 30, y: 22, w: 180 });
                a1.append(U.el("b", { text: "Attempt 1" }), U.el("small", { text: "The boss won" }));
                const b1 = s.board({ x: 52, y: 92, cell: 26 });
                b1.fill([ACROSS(1)(b1), ACROSS(7)(b1)]);
                b1.type(1, 0, "I"); b1.type(1, 1, "N"); b1.type(3, 1, "E");
                s.sub("Today's boss is the fifth daily");
                s.bossArt(sc.bw, "", s.world, { x: 275, y: 14 }).classList.add("ht-mid");
                await s.wait(1600);
                s.sub("Your right words stay locked in for the next attempt");
                const a2 = s.add("ht-attempt", { x: 430, y: 22, w: 180 });
                a2.append(U.el("b", { text: "Attempt 2" }), U.el("small", { text: "Starts with them" }));
                const b2 = s.board({ x: 452, y: 92, cell: 26 });
                await s.wait(500);
                for (const n of [1, 7]) {
                    const e = ACROSS(n)(b2);
                    await s.fly("🔒", s.pos(b1.cell(...e.cells[2])), s.pos(b2.cell(...e.cells[2])), 520);
                    e.cells.forEach(([r, c], i) => { b2.type(r, c, e.answer[i]); b2.mark(r, c, "locked"); U.restart(b2.cell(r, c), "lock-in"); });
                }
                await s.wait(1500);
                s.sub("A win scores 8 a square plus 50 a star");
                const score = s.add("ht-score small", { x: 222, y: 112, w: 196 });
                const rows = [["21 Squares", "168"], ["★★", "+100"], ["Attempt 2", "−50"], ["Total", "218"]].map(([a, v], i) => { const r = s.add("ht-srow" + (i === 3 ? " total" : ""), {}, score); r.append(U.el("span", { text: a }), U.el("b", { text: v })); r.style.opacity = "0"; return r; });
                for (const r of rows.slice(0, 2)) { r.style.opacity = ""; s.pop(r); await s.wait(350); }
                await s.wait(500);
                s.sub("Every earlier attempt takes 50 off");
                rows[2].style.opacity = ""; s.pop(rows[2], "ht-flash");
                await s.wait(800);
                rows[3].style.opacity = ""; s.pop(rows[3]);
                await s.wait(900);
                s.sub("Your best of the day is kept");
                const best = s.add("ht-tag good", { x: 254, y: 262, text: "Best Today · 218" });
                s.pop(best);
                await s.wait(1800);
            }
        },
        {
            title: "Their Abilities", len: 8700, text: "Against the Daily Boss you get its own world's three abilities, with 3 uses each, every attempt. There are no items, but Check and Reveal work.",
            async demo(s) {
                const sc = scene();
                const head = s.add("ht-tag", { x: 252, y: 12, text: "Boss · Attempt 1" });
                const bar = s.abilityBar(sc.abilities.slice(0, 3), { x: 110, y: 58, w: 420 });
                bar.el.classList.add("row");
                await s.wait(300);
                s.sub("You get the boss's own three abilities");
                await s.wait(1300);
                s.sub("3 uses each");
                for (const i of [0, 2, 0, 1]) { await bar.use(i); await s.wait(500); }
                await s.wait(400);
                s.sub("Refilled every attempt");
                head.textContent = "Boss · Attempt 2";
                s.pop(head);
                await s.wait(300);
                bar.refill();
                await s.wait(1500);
                s.sub("No items, but Check and Reveal work");
                const helpers = s.add("ht-helpers", { x: 170, y: 174, w: 300 });
                for (const act of ["Check", "Reveal"]) {
                    const row = s.add("ht-hrow", {}, helpers);
                    s.add("ht-hlabel", { text: act }, row);
                    for (const scope of ["Square", "Word", "Puzzle"]) s.add("ht-hbtn", { tag: "button", text: scope, attrs: { type: "button", tabindex: "-1" } }, row);
                }
                s.pop(helpers);
                const give = s.add("ht-giveup", { x: 270, y: 274, w: 100, text: "Give Up" });
                s.pop(give);
                await s.wait(2000);
            }
        },
        {
            title: "Items", len: 13300, text: "In the campaign, shop items help out: Letter Reveal, Word Reveal, Clear Wrong, Lock Right and Time Stop, which freezes the boss in a fight. The campaign has no Check or Reveal.",
            async demo(s) {
                const sc = scene();
                const b = s.board({ x: 40, y: 14, cell: 40 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                ["S", "N", "O", "K", "E"].forEach((ch, i) => b.type(2, i, ch));
                b.mark(2, 2, "wrong");
                const panel = s.add("ht-bpanel", { x: 420, y: 14, w: 190, h: 200 });
                const art = s.bossArt(sc.bw, "big", panel);
                const items = s.add("ht-items", { x: 40, y: 238, w: 570 });
                const it: Record<string, HTMLElement> = {};
                for (const [id, icon, name] of [["letter", "🔍", "Letter Reveal"], ["word", "📖", "Word Reveal"], ["clear", "🧽", "Clear Wrong"], ["lock", "🔒", "Lock Right"], ["pause", "⏸️", "Time Stop"]]) {
                    const x = s.add("ht-item", { tag: "button", attrs: { type: "button", tabindex: "-1", title: name } }, items);
                    x.append(U.el("span", { text: icon }), U.el("small", { text: name }));
                    it[id] = x;
                }
                s.cursor.show(560, 250);
                await s.wait(300);
                s.sub("Clear Wrong wipes the wrong letters");
                await s.cursor.click(it.clear);
                b.type(2, 2, ""); b.mark(2, 2, "wrong", false); U.restart(b.cell(2, 2), "shake");
                await s.wait(1100);
                s.sub("Letter Reveal shows the right letter");
                b.select(2, 2, "across");
                await s.cursor.click(it.letter);
                b.type(2, 2, "A"); U.restart(b.cell(2, 2), "flip");
                await s.wait(1100);
                s.sub("Word Reveal fills in a whole word");
                b.select(3, 0, "across");
                await s.cursor.click(it.word);
                ACROSS(8)(b).cells.forEach(([r, c], i) => s.later(i * 80, () => { b.type(r, c, "SEVEN"[i]); U.restart(b.cell(r, c), "flip"); }));
                await s.wait(1200);
                s.sub("Lock Right locks your right letters");
                b.unselect();
                await s.cursor.click(it.lock);
                for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (b.letters[r][c] && b.letters[r][c] === GRID[r][c]) s.later((r + c) * 40, () => { b.mark(r, c, "locked"); U.restart(b.cell(r, c), "lock-in"); });
                await s.wait(1200);
                s.sub("Time Stop freezes the boss");
                await s.cursor.click(it.pause);
                art.classList.add("frozen");
                const clock = s.add("ht-freeze", { text: "⏸ 10s" }, panel);
                s.pop(clock);
                s.cursor.hide();
                await s.wait(1500);
                s.sub("The campaign has no Check or Reveal");
                await s.wait(1900);
            }
        }
    ];
    // The bosses' pages of the Everbook (src/ultimate): the last chapter of Boss Fights
    const PAGE: Chapter = {
        title: "Ultimates", len: 14500, text: "Later bosses can use their page of the Everbook for an ultimate: a big move that lasts for a few seconds. Watch the little page beside the boss fill. When it's full the page writes three lines. While an ultimate runs, a chip under the timer says what it is doing and how long is left. To counter it, finish words: each right word tears out one line, and three stop it for good. If it lands, wait it out and put right what it changed. The page is blank again after, and the boss can use it a second and a third time in the same fight: each time it fills sooner and lands harder. A boss you've beaten only uses it if you switch it on from its level sheet, and the Daily Boss never does.",
        async demo(s) {
            const race = s.race(), warn = s.warn();
            const b = s.board({ x: 224, y: 112, cell: 36 });
            b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
            race.set(b.pct(), 0.5);
            await s.wait(300);
            s.sub("The page beside the boss fills");
            warn.show("📃 The Boss Is Using the Page", "Finish 3 words to tear it out", "bad");
            await s.wait(1700);
            const words = [ACROSS(7)(b), ACROSS(8)(b), ACROSS(9)(b)];
            for (let i = 0; i < words.length; i++) {
                s.sub(i === 0 ? "Each right word tears out a line" : "Keep going");
                await b.typeWord(words[i], { ms: 110, keys: false });
                const left = 2 - i;
                warn.show(left ? `📃 ${left} More ${left === 1 ? "Word" : "Words"}` : "📃 Page Torn Out", left ? "Finish words to tear it out" : "The boss loses letters", left ? "bad" : "good");
                const p = s.pos(warn.el);
                s.burst(p.x, p.y, "var(--accent)", 10);
                await s.wait(600);
            }
            race.set(b.pct(), 0.4);
            s.sub("Three words stop it completely");
            await s.wait(2200);
            warn.show("📃 The Boss Is Using the Page Again", "Harder this time", "bad");
            s.sub("It comes back, harder and sooner each time");
            await s.wait(2400);
        }
    };
    // The secret worlds' chapters: their tab only shows once you've opened one (nothing here names a world)
    const GATE = '<svg viewBox="-38 -86 76 90" aria-hidden="true"><path d="M-32 0V-48a32 32 0 0 1 64 0V0z" fill="var(--accent)" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M-21 0V-46a21 21 0 0 1 42 0V0z" fill="#150a22"/><text y="-18" text-anchor="middle" font-size="32" font-weight="900" fill="#ffd66b" font-family="Georgia, serif">?</text></svg>';
    function meter(s: Stage, o: { x: number; y: number; w: number }) {
        const box = s.add("ht-corr", { x: o.x, y: o.y, w: o.w });
        const pct = s.add("ht-corr-pct", { tag: "b", text: "0%" }, box);
        const fill = s.add("", { tag: "i" }, s.add("ht-corr-track", {}, box));
        let v = 0;
        const show = (x: number) => { v = x; fill.style.width = x.toFixed(1) + "%"; pct.textContent = Math.round(x) + "%"; box.classList.toggle("hot", x >= 80); };
        return { box, get value() { return v; }, set: show, to: (x: number, ms: number) => { const a = v; return s.tween(ms, k => show(a + (x - a) * k)); } };
    }
    const SECRET: Chapter[] = [
        {
            title: "Hidden Worlds", len: 10500, text: "Some worlds hide another behind their boss. Once it opens, a gate stands beside that world; go through it. A secret world has four levels and a boss, and each level you clear unlocks one of its abilities.",
            async demo(s) {
                const sc = scene();
                const panel = s.add("ht-bpanel", { x: 120, y: 80, w: 180, h: 190 });
                const art = s.bossArt(sc.bw, "big", panel);
                s.sub("Beat a boss, and something may open behind it");
                await s.wait(900);
                s.pop(art, "ht-shake");
                const gate = s.add("ht-gate", { x: 400, y: 90, w: 130, h: 155, html: GATE });
                s.pop(gate);
                s.burst(465, 170, "var(--accent)", 16);
                await s.wait(1500);
                s.cursor.show(560, 330);
                s.sub("Click the gate to go through");
                await s.cursor.click(gate);
                s.pop(gate, "ht-flash");
                s.burst(465, 170, "#ffd66b", 20);
                await s.wait(900);
                gate.remove(); panel.remove(); s.cursor.hide();
                s.sub("Four levels, then its boss");
                for (let i = 0; i < 5; i++) {
                    const stop = s.add("ht-stop" + (i === 4 ? " boss" : ""), { x: 90 + i * 112, y: 150 - (i % 2) * 36, text: i === 4 ? "!" : String(i + 1) });
                    s.pop(stop);
                    await s.wait(260);
                    if (i < 4) { stop.classList.add("done"); const gem = s.add("ht-gem", { x: 108 + i * 112, y: 214 - (i % 2) * 36, text: "+1 Ability" }); s.pop(gem); }
                    await s.wait(320);
                }
                await s.wait(1800);
            }
        },
        {
            title: "The Meter", len: 10500, text: "Every secret level has a meter. It climbs while the clock runs and with each wrong letter, and every word you finish pushes it back. At 100% the level is lost.",
            async demo(s) {
                const m = meter(s, { x: 120, y: 26, w: 400 });
                const b = s.board({ x: 200, y: 82, cell: 42 });
                s.sub("The meter climbs while you solve");
                await m.to(34, 1800);
                s.sub("A wrong letter pushes it up");
                b.select(0, 0, "across");
                b.type(0, 0, "Q"); b.mark(0, 0, "wrong");
                await s.key("Q");
                await m.to(52, 500);
                await s.wait(700);
                b.mark(0, 0, "wrong", false);
                s.sub("A finished word pushes it back");
                for (let i = 0; i < 4; i++) { b.select(0, i, "across"); b.type(0, i, "KIWI"[i]); await s.key("KIWI"[i]); await s.wait(130); }
                [0, 1, 2, 3].forEach(i => s.later(i * 70, () => U.restart(b.cell(0, i), "ok")));
                await m.to(24, 800);
                await s.wait(800);
                b.unselect();
                s.sub("At 100% the level is lost");
                await m.to(100, 2000);
                s.banner("Level Lost", "bad", 1400);
                await s.wait(1700);
            }
        },
        {
            title: "Tricks and Spells", len: 11500, text: "The boss plays tricks, and each one says how to beat it. It also casts spells: stop the omen before its countdown ends, the way the meter tells you. Squares it changes are marked, and clicking one puts your letter back.",
            async demo(s) {
                const m = meter(s, { x: 120, y: 26, w: 400 });
                m.set(30);
                const b = s.board({ x: 200, y: 82, cell: 42 });
                b.fill([ACROSS(1)(b), ACROSS(5)(b)]);
                const trick = s.add("ht-target", { x: 110, y: 110 });
                let tx = 110, ty = 110;
                const drift = s.add("", { tag: "span" }, trick);
                s.every(dt => { if (!drift.isConnected) return; tx += 52 * dt / 1000; ty += 30 * dt / 1000; trick.style.left = tx + "px"; trick.style.top = ty + "px"; });
                s.sub("A trick: click it away");
                s.cursor.show(560, 330);
                await s.wait(700);
                await s.cursor.to({ x: tx + 34, y: ty + 20 }, 650);
                await s.cursor.click();
                s.burst(tx, ty, "var(--accent)", 10);
                trick.remove();
                await s.wait(700);
                s.sub("A spell: stop the omen before it lands");
                const omen = s.add("ht-omen", { x: 470, y: 150, text: "3" });
                s.pop(omen);
                for (let n = 2; n >= 1; n--) { await s.wait(550); omen.textContent = String(n); s.pop(omen, "ht-flash"); }
                await s.cursor.click(omen);
                s.burst(470, 150, "#ffd66b", 12);
                omen.remove();
                await s.wait(800);
                s.sub("A marked square: click it to restore your letter");
                b.type(1, 2, "Q");
                const mark = s.add("hit-mark changed", { tag: "span" }, b.cell(1, 2));
                U.restart(b.cell(1, 2), "shake");
                await s.wait(900);
                await s.cursor.click(b.cell(1, 2));
                mark.remove();
                b.type(1, 2, GRID[1][2]);
                U.restart(b.cell(1, 2), "ok");
                s.cursor.hide();
                await s.wait(1600);
            }
        }
        ,
        {
            title: "Supercharged", len: 9500, when: () => Campaign.secretOpen("overdrive"),
            text: "A supercharged boss is fast but fragile. It solves and attacks quicker than any other, but every word you finish knocks 2 letters off its board, and one click stops an attack you can counter.",
            async demo(s) {
                const b = s.board({ x: 160, y: 80, cell: 40 });
                const panel = s.add("ht-bpanel", { x: 430, y: 44, w: 170, h: 188 });
                const art = s.bossArt("overdrive", "big", panel);
                const bb = s.bossBoard(panel, { cell: 13 });
                bb.set(0.3);
                s.sub("It solves fast. Very fast");
                await s.wait(600);
                for (const k of [0.45, 0.6, 0.72]) { bb.set(k); s.pop(panel, "ht-flash"); await s.wait(520); }
                await s.wait(500);
                s.sub("But every word you finish cracks it");
                for (const [row, word, left] of [[0, "KIWI", 0.52], [2, "SNAKE", 0.32]] as [number, string, number][]) {
                    const at = [...Array(word.length).keys()];
                    b.select(row, at[0], "across");
                    for (const i of at) { b.type(row, i, word[i]); await s.key(word[i]); await s.wait(120); }
                    at.forEach(i => s.later(i * 60, () => U.restart(b.cell(row, i), "ok")));
                    await s.fly("\u{1F4A5}", s.pos(b.cell(row, 1)), s.pos(art), 480);
                    bb.set(left);
                    s.pop(panel, "ht-shake");
                    const p = s.pos(art);
                    s.burst(p.x, p.y, "#f6ff3a", 16);
                    s.float("-2 letters", p.x, p.y - 40);
                    await s.wait(900);
                }
                s.sub("Keep the words coming and it never catches up");
                await s.wait(1800);
            }
        }
    ];
    const TABS: [string, string, Chapter[]][] = [["normal", "Normal", NORMAL], ["boss", "Boss Fights", BOSS], ["secret", "Secret Worlds", SECRET]];
    // (the secret worlds' tab stays hidden until one has opened)
    const tabsNow = () => TABS.filter(t => t[0] !== "secret" || (typeof Campaign !== "undefined" && Campaign.anySecret()));

    // ---------------------------------------------------------------------------------------------
    // The player
    // ---------------------------------------------------------------------------------------------
    function open(tab = "normal") {
        if (document.querySelector("#overlay .howto-page")) return;
        const still = U.motion() === "still";                          // reduce motion: nothing plays until you press Play
        const modal = U.el("div", { class: "results shop-page howto-page", role: "dialog", "aria-modal": "true", "aria-labelledby": "howto-title" });
        const card = U.el("div", { class: "shop-card howto-card" });
        modal.appendChild(card);
        let chapters: Chapter[] = [], idx = 0, run: Run | null = null, paused = still, raf = 0, last = 0;
        const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
        const REPLAY_GAP = 900;                 // ms on the last frame before the chapter starts again
        // the parts of the page
        const tabs = U.el("div", { class: "shop-tabs", role: "tablist" });
        const stage = U.el("div", { class: "ht-stage", role: "img", tabindex: "0", "aria-label": "Animation" });
        const world = U.el("div", { class: "ht-world" });
        const big = U.el("button", { type: "button", class: "ht-bigplay", "aria-label": "Play", html: PLAY });
        stage.append(world, big);
        const playBtn = U.el("button", { type: "button", class: "ht-ctl ht-play", "aria-label": "Pause" });
        const prevBtn = U.el("button", { type: "button", class: "ht-ctl", "aria-label": "Previous", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6v12M18 6l-8 6 8 6z"/></svg>' });
        const nextBtn = U.el("button", { type: "button", class: "ht-ctl", "aria-label": "Next", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 6v12M6 6l8 6-8 6z"/></svg>' });
        const segs = U.el("div", { class: "ht-segs" });
        const count = U.el("span", { class: "ht-count" });
        const now = U.el("div", { class: "ht-now", "aria-live": "polite" });
        const cap = U.el("p", { class: "ht-cap", "aria-hidden": "true" });
        const list = U.el("ol", { class: "ht-list" });
        const close = () => {
            cancelAnimationFrame(raf);
            document.removeEventListener("visibilitychange", onVisibility);
            if (run) run.kill();
            ro.disconnect();
            modal.classList.remove("in"); modal.classList.add("out");
            setTimeout(() => modal.remove(), 300);
        };
        card.append(
            U.el("div", { class: "shop-head" }, U.el("div", { class: "shop-title" }, U.el("h2", { id: "howto-title", text: "How to Play" })), U.el("button", { type: "button", class: "btn ghost small", text: "Close", onclick: close })),
            tabs,
            U.el("div", { class: "ht-body" },
                U.el("div", { class: "ht-main" }, stage, cap, U.el("div", { class: "ht-bar" }, prevBtn, playBtn, nextBtn, segs, count), now),
                U.el("div", { class: "ht-side" }, list)));
        // the stage is drawn at 640x360 and scaled to fit
        const ro = new ResizeObserver(() => {
            const k = stage.clientWidth / W;
            if (k > 0) world.style.setProperty("--k", k.toFixed(4));
            card.querySelector(".ht-main")!.classList.toggle("small", k > 0 && k < 0.8);
        });
        ro.observe(stage);

        const drawPlay = () => {
            playBtn.innerHTML = paused ? PLAY : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5.5v13M16.5 5.5v13"/></svg>';
            playBtn.setAttribute("aria-label", paused ? "Play" : "Pause");
            big.hidden = !paused;
            stage.classList.toggle("paused", paused);
        };
        function drawTabs() {
            tabs.innerHTML = "";
            for (const [id, text] of tabsNow()) tabs.appendChild(U.el("button", { type: "button", role: "tab", class: "shop-tab" + (tab === id ? " on" : ""), "aria-selected": tab === id ? "true" : "false", text,
                onclick: () => { if (tab === id) return; tab = id; Sound.play("select"); load(); } }));
        }
        function drawList() {
            list.innerHTML = "";
            segs.innerHTML = "";
            chapters.forEach((ch, i) => {
                if (ch.group) list.appendChild(U.el("li", { class: "ht-group", text: ch.group }));
                const li = U.el("li", {}, U.el("button", { type: "button", class: "ht-ch" + (i === idx ? " on" : ""), onclick: () => go(i, true) },
                    U.el("span", { class: "ht-chn", text: String(i + 1) }), U.el("span", { class: "ht-cht", text: ch.title }), U.el("i", { class: "ht-chbar" })));
                list.appendChild(li);
                segs.appendChild(U.el("button", { type: "button", class: "ht-seg" + (i < idx ? " done" : i === idx ? " on" : ""), "aria-label": ch.title, onclick: () => go(i, true) }, U.el("i")));
            });
        }
        // keeps the chapter playing in sight in the list, without ever scrolling the animation away: beside the player
        // only the list scrolls; under it (narrow screens) the page scrolls only once the list is what's being read
        function showInList() {
            const on = list.querySelector(".ht-ch.on");
            if (!on) return;
            if (matchMedia("(max-width: 820px)").matches) {
                if (list.getBoundingClientRect().top < stage.getBoundingClientRect().bottom) on.scrollIntoView({ block: "nearest" });
                return;
            }
            const side = list.parentElement!, a = on.getBoundingClientRect(), box = side.getBoundingClientRect();
            if (a.top < box.top) side.scrollTop -= box.top - a.top + 28;
            else if (a.bottom > box.bottom) side.scrollTop += a.bottom - box.bottom + 8;
        }
        // a chapter starts: a fresh stage and a new run of its animation
        function go(i: number, user = false) {
            if (run) run.kill();
            idx = U.clamp(i, 0, chapters.length - 1);
            if (user && still) paused = false;                     // (choosing a chapter plays it)
            world.innerHTML = "";
            world.classList.remove("sub-side", "ht-close");
            const ch = chapters[idx];
            now.innerHTML = "";
            now.append(U.el("h3", { text: ch.title }), U.el("p", { text: ch.text }));
            count.textContent = `${idx + 1} / ${chapters.length}`;
            drawList();
            if (user) showInList();
            stage.setAttribute("aria-label", "Animation: " + ch.title);
            cap.textContent = "";
            const s: Stage = makeRun(world, { onSub: text => { if (run === me) cap.textContent = text; } }), me = s.run;
            run = me;
            me.len = ch.len || 12000;                                  // (each chapter's measured length, for its progress bar)
            ch.demo(s).then(() => { if (run === me) { me.done = true; me.doneAt = me.t; } }, err => { if (err !== STOP) console.error(err); });
            drawPlay();
            if (user) wakeFrame();
        }
        function load() {
            const found = tabsNow().find(t => t[0] === tab) || TABS[0];
            tab = found[0];
            const extra = found[0] === "boss" && typeof Ultimates !== "undefined" ? [PAGE] : [];
            chapters = [...found[2], ...extra].filter(c => !c.when || c.when());
            drawTabs();
            go(0);
        }
        // the clock: runs only while playing; when a chapter ends it starts again
        const pace = U.pacer(U.touch() ? 30 : 60);
        function frame(t: number) {
            raf = 0;
            if (document.hidden || !modal.isConnected || paused) return;
            if (!pace(t)) { raf = requestAnimationFrame(frame); return; }
            const dt = Math.min(50, t - (last || t));
            last = t;
            if (run) {
                run.step(dt);
                const k = run.done ? 1 : Math.min(0.97, run.t / run.len);
                const seg = segs.children[idx], bar = list.querySelector<HTMLElement>(".ht-ch.on .ht-chbar");
                if (seg) (seg.firstChild as HTMLElement).style.transform = `scaleX(${k.toFixed(3)})`;
                if (bar) bar.style.transform = `scaleX(${k.toFixed(3)})`;
                if (run.done && run.t >= run.doneAt! + REPLAY_GAP) go(idx);
            }
            if (!paused) raf = requestAnimationFrame(frame);
        }
        function wakeFrame() {
            if (!raf && !paused && !document.hidden && modal.isConnected) {
                last = performance.now(); raf = requestAnimationFrame(frame);
            }
        }
        const onVisibility = () => {
            if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
            else wakeFrame();
        };
        document.addEventListener("visibilitychange", onVisibility);
        const toggle = () => {
            paused = !paused;
            if (paused) { cancelAnimationFrame(raf); raf = 0; }
            else wakeFrame();
            drawPlay();
        };
        playBtn.addEventListener("click", toggle);
        big.addEventListener("click", e => { e.stopPropagation(); toggle(); });
        stage.addEventListener("click", toggle);
        prevBtn.addEventListener("click", () => go(idx - 1, true));
        nextBtn.addEventListener("click", () => go(idx + 1, true));
        modal.addEventListener("pointerdown", e => { if (e.target === modal) close(); });
        modal.addEventListener("keydown", e => {
            e.stopPropagation();                                       // (typing here never reaches the board)
            if (e.key === "Escape") close();
            else if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1, true); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1, true); }
            else if ((e.key === " " || e.key === "k") && !(e.target as Element).closest("button")) { e.preventDefault(); toggle(); }
        });
        document.getElementById("overlay")!.appendChild(modal);
        load();
        wakeFrame();
        requestAnimationFrame(() => { if (modal.classList.contains("out")) return; modal.classList.add("in"); stage.focus({ preventScroll: true }); });
        Sound.play("select");
    }

    // the part that fits what you're doing: a boss fight, a secret level, or the basics
    function fitting() {
        const p = U.view() === "level" && typeof Campaign !== "undefined" && Campaign.playing;
        return !p ? "normal" : p.level === 5 ? "boss" : Campaign.corrupts(p.world!) ? "secret" : "normal";
    }
    return { open, fitting, chapters: { normal: NORMAL, boss: BOSS, secret: SECRET }, pageChapter: PAGE };
})();

/** The ? in the top bar. */
export function startHowTo(): void {
    document.getElementById("howto-btn")?.addEventListener("click", e => { (e.currentTarget as HTMLElement).blur(); howto.open(howto.fitting()); });
}
