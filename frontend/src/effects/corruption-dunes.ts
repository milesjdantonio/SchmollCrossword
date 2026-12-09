// The Sunken Dunes' corruption level. Its tricks, spells and seep are all its own, and none of them is a plain click:
//   - tricks: drag a stolen letter back (the Letter Thief), hold a flute down (the Cobra), draw along a furrow (the
//     Worm Furrow), repeat a run of glyphs (the Cartouche), type a sealing word (the Sealing Word)
//   - spells: stopped by dragging the omen back into the worm's window
//   - seep: a letter pours down its column like sand
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionDunes() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r: number, c: number) => r + "," + c;
    const shuffle = (list: number[][]) => [...list].sort(() => Math.random() - 0.5);
    const note = (f: number, d = 0.2, v = 0.06, t = 0, type = "triangle") => Sound.tone({ t, f, d, v, type });
    // where an element is, as shares of the board's box
    function place(el: HTMLElement) {
        const w = kit.layer().getBoundingClientRect(), b = el.getBoundingClientRect();
        return { x: (b.left + b.width / 2 - w.left) / w.width, y: (b.top + b.height / 2 - w.top) / w.height, w: b.width / w.width, h: b.height / w.height };
    }
    const inside = (el: Element, x: number, y: number, grow = 0) => { const b = el.getBoundingClientRect(); return x > b.left - grow && x < b.right + grow && y > b.top - grow && y < b.bottom + grow; };
    // press, drag and let go, with the pointer held on the element
    function drag(el: HTMLElement, { down, move, up }) {
        let from = null, moved = false;
        el.addEventListener("pointerdown", e => {
            moved = false;
            e.preventDefault(); e.stopPropagation();
            from = { x: e.clientX, y: e.clientY };
            try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
            if (down) down(e);
        });
        el.addEventListener("pointermove", e => { if (!from) return; if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) moved = true; if (move) move(e, (e.clientX - from.x) / U.zoom(), (e.clientY - from.y) / U.zoom()); });
        const done = e => { if (!from) return; from = null; if (up) up(e, moved); };
        el.addEventListener("pointerup", done);
        el.addEventListener("pointercancel", done);
        el.addEventListener("click", e => e.stopPropagation());
    }
    // take letters away, marked like a boss's hit
    function wipe(cells) {
        const hit = cells.filter(([r, c]) => g().letters[r][c] && !Game.isLocked(r, c));
        if (!hit.length) return;
        const before = kit.snapshot();
        Game.setLetters(hit.map(([r, c]) => [r, c, ""]));
        Game.markBossChanges(before);
        for (const [r, c] of hit) { const el = kit.cellAt(r, c); if (el) sand(el, 14); }
    }
    const sand = (el: HTMLElement, n = 12) => { const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#f6d48f", "#e0a95f", "#a8743a"], shape: "circle", speed: [50, 190], gravity: 420, life: [0.4, 0.8], size: [1.5, 4] }); };
    const words = () => [...g().puzzle.across, ...g().puzzle.down].map(e => Game.cellsOf(e));
    const looseIn = (cells: number[][], loose: Set<unknown>) => cells.filter(([r, c]) => loose.has(key(r, c)));
    const looseSet = () => new Set(kit.looseCells().map(([r, c]) => key(r, c)));

    // ---- the pictures ----
    const BEETLE = `<svg viewBox="0 0 60 44" aria-hidden="true"><g stroke="#10241c" stroke-width="3" stroke-linecap="round" fill="none"><path class="cd-leg a" d="M22 30L14 41M34 31L34 43M46 28L55 39"/><path class="cd-leg b" d="M22 14L13 4M34 13L35 1M46 16L56 6"/></g>
        <ellipse cx="33" cy="22" rx="17" ry="13" fill="#1f7a68" stroke="#0b2c24" stroke-width="2.5"/><path d="M20 22H49" stroke="#0b2c24" stroke-width="1.8"/><path d="M26 15Q34 11 43 15" stroke="#8ff0d4" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <circle cx="50" cy="22" r="8" fill="#155446" stroke="#0b2c24" stroke-width="2.2"/><path d="M55 17L60 12M55 27L60 32" stroke="#0b2c24" stroke-width="2.4" stroke-linecap="round"/><circle cx="53" cy="19" r="1.7" fill="#ffe08a"/><circle cx="53" cy="25" r="1.7" fill="#ffe08a"/></svg>`;
    const COBRA = `<svg viewBox="0 0 100 130" aria-hidden="true"><g class="cd-snake"><path d="M50 100C20 88 74 76 54 58" fill="none" stroke="#2f5a22" stroke-width="15" stroke-linecap="round"/><path d="M50 100C20 88 74 76 54 58" fill="none" stroke="#7fae3c" stroke-width="9" stroke-linecap="round"/>
        <path d="M54 64C22 56 22 18 38 10C46 4 62 4 70 10C86 18 86 56 54 64Z" fill="#4f7d2a" stroke="#1f3a12" stroke-width="3"/><path d="M54 58C38 50 38 26 54 20C70 26 70 50 54 58Z" fill="#e6d27a"/><path d="M45 34H63M44 42H64M47 50H61" stroke="#a8862a" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="54" cy="19" rx="14" ry="11" fill="#6d9c36" stroke="#1f3a12" stroke-width="2.5"/><g class="cd-eyes"><circle cx="48" cy="17" r="3.4" fill="#ffd23a"/><circle cx="60" cy="17" r="3.4" fill="#ffd23a"/><path d="M48 14V20M60 14V20" stroke="#1a1208" stroke-width="1.8"/></g><path class="cd-lids" d="M44 18H52M56 18H64" stroke="#1f3a12" stroke-width="2.6" stroke-linecap="round"/>
        <path class="cd-tongue" d="M54 27V38L50 43M54 38L58 43" fill="none" stroke="#d8342a" stroke-width="2" stroke-linecap="round"/></g>
        <path d="M18 92H82L74 126Q50 132 26 126Z" fill="#b9813c" stroke="#4a2a0c" stroke-width="3" stroke-linejoin="round"/><path d="M21 102H79M23 112H77M26 121H74" stroke="#7a4e1c" stroke-width="2.4"/><path d="M34 93L38 126M50 93V128M66 93L62 126" stroke="#e0ac62" stroke-width="2"/><ellipse cx="50" cy="92" rx="34" ry="6" fill="#d9a55a" stroke="#4a2a0c" stroke-width="3"/></svg>`;
    const FLUTE = `<svg viewBox="0 0 64 24" aria-hidden="true"><path d="M2 9H46L62 2V22L46 15H2Z" fill="#e8c66a" stroke="#5a3a0c" stroke-width="2.4" stroke-linejoin="round"/>${[11, 20, 29, 38].map(x => `<circle cx="${x}" cy="12" r="2.3" fill="#5a3a0c"/>`).join("")}</svg>`;
    const GLYPHS = [
        { name: "Eye", f: 392, d: '<path d="M4 20Q20 4 36 20Q20 32 4 20Z M20 14a6 6 0 1 0 .1 0Z M20 28L16 38 M28 26Q34 36 38 32"/>' },
        { name: "Ankh", f: 494, d: '<path d="M20 20C8 14 12 2 20 2S32 14 20 20ZM20 20V38M8 24H32"/>' },
        { name: "Bird", f: 587, d: '<path d="M10 36V30L16 28C8 24 8 10 18 6C25 4 30 8 30 12L38 15L30 17C32 28 24 32 20 28L22 36M25 11h.1"/>' },
        { name: "Water", f: 740, d: '<path d="M3 12l6-5 6 5 6-5 6 5 6-5 4 4M3 23l6-5 6 5 6-5 6 5 6-5 4 4M3 34l6-5 6 5 6-5 6 5 6-5 4 4"/>' }
    ];
    const glyph = (i: number) => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[i].d}</svg>`;

    const kinds = {
        // The Letter Thief: a scarab rolls one of your letters away. Drag its ball home.
        roll: {
            can: () => kit.looseCells().length > 0,
            begin(t, i) {
                const [r, c] = U.pick(kit.looseCells()), cell = kit.cellAt(r, c), letter = g().letters[r][c];
                const at = place(cell), wrap = kit.layer().getBoundingClientRect(), right = at.x < 0.5, size = g().puzzle.size;
                const far = (right ? 1.02 - at.x : -0.02 - at.x) * wrap.width / U.zoom();
                const el = U.el("button", { type: "button", class: "rw-piece cd-ball", "aria-label": `${i.name}: drag the letter ${letter} back to its square`, html: `<span class="cd-dung"><b>${letter}</b></span><span class="cd-beetle">${BEETLE}</span>` });
                if (right) el.classList.add("go-right");
                Object.assign(el.style, { left: at.x * 100 + "%", top: at.y * 100 + "%", width: Math.max(at.w, 0.9 / size) * 100 + "%" });
                Game.setLetters([[r, c, ""]]);
                cell.classList.add("cd-home");
                kit.layer().appendChild(el);
                const run = el.animate([{ translate: "0 0 44px" }, { translate: `${far}px 0 44px` }], { duration: i.ms, fill: "forwards", easing: "cubic-bezier(.45, .1, .8, .9)" });
                drag(el, {
                    down: () => { run.pause(); el.classList.add("held"); note(220, 0.1, 0.09); },
                    move: (e, dx, dy) => { el.style.transform = `translate(${dx}px, ${dy}px)`; cell.classList.toggle("over", inside(cell, e.clientX, e.clientY, 12)); },
                    up: (e, moved) => {
                        el.classList.remove("held");
                        cell.classList.remove("over");
                        if (inside(cell, e.clientX, e.clientY, 12)) { sand(cell, 18); kit.end(t, true); return; }
                        el.style.transform = "";
                        run.play();
                        if (!moved) { U.restart(el, "nudge"); kit.note(`${i.name} · ${i.tip}`, "bad"); }
                    }
                });
                el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); kit.end(t, true); } });
                Object.assign(t, { el, r, c, cell, letter });
            },
            finish(t) {
                if (t.el) t.el.remove();
                if (t.cell) t.cell.classList.remove("cd-home", "over");
                if (g().letters && !g().letters[t.r][t.c]) Game.setLetters([[t.r, t.c, t.letter]]);
            },
            fail(t) { if (g().letters[t.r][t.c] === t.letter) wipe([[t.r, t.c]]); },
            typed(t, row, col, letter) {                                // typed over its square: right letter, thief beaten
                if (row !== t.r || col !== t.c) return;
                if (letter === t.letter) kit.end(t, true); else kit.dismiss(t);
            }
        },
        // The Cobra: it rises from its basket. Hold the flute down until it sleeps; let go and it wakes right up.
        charm: {
            begin(t, i) {
                const el = U.el("div", { class: "rw-piece cd-cobra", html: `<div class="cd-pic">${COBRA}<i class="cd-notes"><span>♪</span><span>♫</span><span>♪</span></i></div><button type="button" class="cd-flute" aria-label="${i.name}: hold the flute down">${FLUTE}<small>Hold</small><i></i></button>` });
                kit.layer().appendChild(el);
                const flute = el.querySelector(".cd-flute");
                let tune = 0;
                const stop = () => { clearTimeout(t.hold); clearInterval(tune); el.classList.remove("playing"); };
                const play = () => {
                    if (el.classList.contains("playing")) return;
                    el.classList.add("playing");
                    let n = 0;
                    const next = () => note([587, 659, 698, 880, 698, 659][n++ % 6], 0.26, 0.05, 0, "sine");
                    next();
                    tune = setInterval(next, 240);
                    t.hold = setTimeout(() => { stop(); kit.end(t, true); }, 2300);
                };
                drag(flute, ({ down: play, up: stop } as any));
                flute.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); play(); } });
                flute.addEventListener("keyup", stop);
                flute.addEventListener("contextmenu", e => e.preventDefault());
                note(150, 0.7, 0.08, 0, "sine");
                Object.assign(t, { el, stop });
            },
            finish(t) { if (t.stop) t.stop(); if (t.el) t.el.remove(); },
            fail() {                                                    // it strikes the word you're on
                const loose = looseSet(), e = kit.currentEntry();
                const mine = e ? looseIn(Game.cellsOf(e), loose) : [];
                const more = shuffle(kit.looseCells().filter(([r, c]) => !mine.some(([a, b]) => a === r && b === c)));
                wipe([...shuffle(mine), ...more].slice(0, 2));
                Sound.tone({ f: 900, f2: 180, d: 0.25, v: 0.12, type: "triangle" });
                FX.shake(8, 300);
            }
        },
        // The Worm Furrow: a line of loose sand across five squares. Draw along it, start to end, without letting go.
        furrow: {
            can: () => !!path(5),
            begin(t, i) {
                const run = path(5);
                if (!run) return false;
                let at = 0;
                const paint = () => t.els.forEach((el: HTMLElement, n: number) => el.classList.toggle("on", n < at));
                const reset = () => { at = 0; paint(); };
                const walk = (x: number, y: number) => {
                    while (at < run.length) {
                        const cell = kit.cellAt(run[at][0], run[at][1]);
                        if (!inside(cell, x, y, -cell.getBoundingClientRect().width * 0.12)) break;
                        at++;
                        sand(cell, 6);
                        note(330 + at * 80, 0.12, 0.07);
                        paint();
                    }
                    if (at === run.length) kit.end(t, true);
                };
                t.els = run.map(([r, c], n) => {
                    const next = run[n + 1], prev = run[n - 1];
                    const [dr, dc] = next ? [next[0] - r, next[1] - c] : [r - prev[0], c - prev[1]];
                    const turn = dc === 1 ? 0 : dr === 1 ? 90 : dc === -1 ? 180 : 270;
                    const el = U.el("span", { class: "rw-piece cd-furrow" + (n === 0 ? " start" : n === run.length - 1 ? " last" : ""), style: { "--n": n }, html: `<svg viewBox="0 0 40 40" aria-hidden="true" style="rotate:${turn}deg"><path d="M9 9L20 20L9 31M20 9L31 20L20 31"/></svg>` });
                    kit.cellAt(r, c).appendChild(el);
                    return el;
                });
                const head = t.els[0];
                head.setAttribute("role", "button");
                head.setAttribute("tabindex", "0");
                head.setAttribute("aria-label", `${i.name}: drag from here along the furrow`);
                drag(head, { down: e => { reset(); walk(e.clientX, e.clientY); }, move: e => walk(e.clientX, e.clientY), up: () => { if (at < run.length) reset(); } });
                head.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); kit.end(t, true); } });
                t.run = run;
            },
            finish(t) { (t.els || []).forEach((el: HTMLElement) => el.remove()); },
            fail(t) { const loose = looseSet(); wipe(looseIn(t.run, loose)); }
        },
        // The Cartouche: a stone tablet shows glyphs lighting in turn. Press them back in the same order.
        glyphs: {
            begin(t, i) {
                const long = kit.level() >= 3 ? 4 : 3;
                const order = [];
                while (order.length < long) { const n = Math.floor(Math.random() * 4); if (n !== order[order.length - 1]) order.push(n); }
                const el = U.el("div", { class: "rw-piece cd-cartouche", role: "group", "aria-label": i.name, html: `<p aria-live="polite">Watch</p><div>${GLYPHS.map((x, n) => `<button type="button" data-n="${n}" aria-label="${x.name}">${glyph(n)}</button>`).join("")}</div><ol>${order.map(() => "<li></li>").join("")}</ol>` });
                kit.layer().appendChild(el);
                const buttons = [...el.querySelectorAll("button")], dots = [...el.querySelectorAll("li")], head = el.querySelector("p");
                let at = 0, showing = true;
                t.timers = [];
                const later = (ms: number, fn) => t.timers.push(setTimeout(fn, ms));
                const light = (n: number, ms: number) => { const b = buttons[n]; b.classList.add("lit"); note(GLYPHS[n].f, 0.28, 0.08); later(ms, () => b.classList.remove("lit")); };
                const show = (wait: number) => {
                    showing = true; at = 0;
                    el.classList.add("showing");
                    dots.forEach(d => d.classList.remove("on"));
                    head.textContent = "Watch";
                    order.forEach((n: number, k) => later(wait + k * 600, () => light(n, 380)));
                    later(wait + order.length * 600, () => { showing = false; el.classList.remove("showing"); head.textContent = "Your Turn"; });
                };
                buttons.forEach((b, n) => {
                    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); press(n); });
                    b.addEventListener("click", e => { e.stopPropagation(); if (!e.detail) press(n); });
                });
                function press(n: number) {
                    if (showing) return;
                    if (n !== order[at]) { U.restart(el, "wrong"); Sound.tone({ f: 190, f2: 120, d: 0.25, v: 0.1, type: "triangle" }); t.timers.forEach(clearTimeout); t.timers = []; buttons.forEach(x => x.classList.remove("lit")); show(700); return; }
                    light(n, 220);
                    dots[at].classList.add("on");
                    if (++at === order.length) { showing = true; later(260, () => kit.end(t, true)); }
                }
                show(700);
                t.el = el;
                t.order = order;
            },
            finish(t) { (t.timers || []).forEach(clearTimeout); if (t.el) t.el.remove(); }
        },
        // The Sealing Word: the pharaoh takes your pen. Whatever you type goes to the tablet until its letters are typed.
        incant: {
            begin(t, i) {
                const abc = "BCDFGHKLMNPRSTVW", word = Array.from({ length: kit.level() >= 4 ? 5 : 4 }, () => U.pick([...abc]));
                const el = U.el("div", { class: "rw-piece cd-seal-word", role: "status", "aria-label": `${i.name}: type ${word.join(" ")}`, html: `<small>Type to Break the Seal</small><div>${word.map(ch => `<b>${ch}</b>`).join("")}</div>` });
                kit.layer().appendChild(el);
                Object.assign(t, { el, word, at: 0 });
                note(98, 0.8, 0.1, 0, "sine");
            },
            key(t, ch) {
                const slots = [...t.el.querySelectorAll("b")];
                if (ch !== t.word[t.at]) { t.at = 0; slots.forEach(b => b.classList.remove("on")); U.restart(t.el, "wrong"); Sound.tone({ f: 170, f2: 110, d: 0.2, v: 0.09, type: "triangle" }); return; }
                slots[t.at].classList.add("on");
                note(262 * Math.pow(1.19, t.at), 0.24, 0.09);
                if (++t.at === t.word.length) kit.end(t, true);
            },
            finish(t) { if (t.el) t.el.remove(); },
            fail() { wipe(shuffle(kit.looseCells()).slice(0, 2)); }
        }
    };
    // a walk of squares for the furrow: side by side, never doubling back, through letters where it can
    function path(long: number) {
        const p = g().puzzle;
        if (!p) return null;
        const open = (r: number, c: number) => r >= 0 && c >= 0 && r < p.size && c < p.size && p.solution[r][c] !== "." && !kit.blockAt(r, c);
        const loose = looseSet();
        let best: number[][] = null, most = -1;
        for (let tries = 0; tries < 60; tries++) {
            let r = Math.floor(Math.random() * p.size), c = Math.floor(Math.random() * p.size);
            if (!open(r, c)) continue;
            const run = [[r, c]], seen = new Set([key(r, c)]);
            while (run.length < long) {
                const next = [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]].filter(([y, x]) => open(y, x) && !seen.has(key(y, x)));
                if (!next.length) break;
                [r, c] = U.pick(next);
                run.push([r, c]);
                seen.add(key(r, c));
            }
            const score = looseIn(run, loose).length;
            if (run.length === long && score > most) { best = run; most = score; }
        }
        return best;
    }

    // ---- the spells: what each aims at, and what it does when it lands ----
    function settle(sets) {
        if (!sets.length) return;
        const before = kit.snapshot();
        Game.setLetters(sets);
        Game.markBossChanges(before);
    }
    const spells = {
        // Swallow: the square block of sand that holds the most of your letters goes down the maw
        gulp: {
            min: 1,
            aim() {
                const n = g().puzzle.size, loose = looseSet(), wide = 2;
                let best = [];
                for (let r = 0; r <= n - wide; r++) for (let c = 0; c <= n - wide; c++) {
                    const block = [];
                    for (let y = r; y < r + wide; y++) for (let x = c; x < c + wide; x++) if (loose.has(key(y, x))) block.push([y, x]);
                    if (block.length > best.length || (block.length === best.length && Math.random() < 0.3)) best = block;
                }
                return best;
            },
            land(targets) {                                              // a wet gulp
                Sound.tone({ f: 240, f2: 60, d: 0.35, v: 0.2, type: "sine" });
                Sound.tone({ t: 0.36, f: 90, f2: 210, d: 0.14, v: 0.14, type: "sine" });
                wipe(targets);
            }
        },
        // Shifting Sands: your letters in two rows slide along to each other's places
        slide: {
            min: 2,
            aim() {
                const loose = kit.looseCells(), rows = new Map();
                for (const [r, c] of loose) rows.set(r, [...(rows.get(r) || []), [r, c]]);
                return [...rows.values()].filter(cs => new Set(cs.map(([r, c]) => g().letters[r][c])).size >= 2).sort((a, b) => b.length - a.length).slice(0, 2).flat();
            },
            land(targets) {
                const loose = looseSet(), rows = new Map();
                for (const [r, c] of looseIn(targets, loose)) rows.set(r, [...(rows.get(r) || []), [r, c]]);
                const sets = [];
                for (const cs of rows.values()) {
                    cs.sort((a, b) => a[1] - b[1]);
                    const was = cs.map(([r, c]) => g().letters[r][c]);
                    cs.forEach(([r, c], n: number) => { const ch = was[(n + was.length - 1) % was.length]; if (ch !== was[n]) sets.push([r, c, ch]); });
                }
                [0, 0.16, 0.32].forEach((s, n) => Sound.tone({ t: s, f: 330 - n * 40, f2: 440 - n * 40, d: 0.2, v: 0.09, type: "triangle" }));
                settle(sets);
                for (const [r, c] of sets) { const el = kit.cellAt(r, c); if (el && !still()) el.animate([{ translate: "-100% 0", opacity: 0.2 }, { translate: "0 0", opacity: 1 }], { duration: 450, easing: "ease-out" }); }
            }
        },
        // Wandering Winds: right letters from all over the board change places with each other
        exile: {
            min: 2,
            aim() {
                const right = shuffle(kit.looseCells().filter(([r, c]) => g().letters[r][c] === g().puzzle.solution[r][c])), used = new Set(), picks = [];
                for (const [r, c] of right) { const ch = g().letters[r][c]; if (!used.has(ch)) { used.add(ch); picks.push([r, c]); } }
                return picks.slice(0, kit.level() >= 3 ? 5 : 4);
            },
            land(targets) {
                const loose = looseSet(), cs = looseIn(targets, loose);
                if (cs.length < 2) return;
                const was = cs.map(([r, c]) => g().letters[r][c]);
                Sound.tone({ f: 700, f2: 1250, d: 0.45, v: 0.05, type: "sine", vib: 14 });
                Sound.tone({ t: 0.3, f: 1100, f2: 520, d: 0.5, v: 0.05, type: "sine", vib: 11 });
                settle(cs.map(([r, c], n) => [r, c, was[(n + 1) % was.length]]));
                if (!still()) cs.forEach(([r, c], n) => {
                    const el = kit.cellAt(r, c), from = kit.cellAt(...cs[(n + 1) % cs.length]);
                    if (!el || !from) return;
                    const a = U.center(from), b = U.center(el);
                    el.animate([{ translate: `${(a.x - b.x) / U.zoom()}px ${(a.y - b.y) / U.zoom()}px`, zIndex: 6 }, { translate: "0 0", zIndex: 6 }], { duration: 650, easing: "cubic-bezier(.4, 0, .3, 1)" });
                });
            }
        },
        // The Sun's Comb: every other letter of your two fullest unfinished words burns away
        comb: {
            min: 2,
            aim() {
                const loose = looseSet(), fullest = words().map(cs => looseIn(cs, loose)).filter(cs => cs.length >= 2).sort((a, b) => b.length - a.length).slice(0, 2);
                const out = new Map();
                for (const cs of fullest) cs.forEach(([r, c], n) => { if (n % 2 === 0) out.set(key(r, c), [r, c]); });
                return [...out.values()];
            },
            land(targets) {                                              // the comb's teeth, one after another
                [1568, 1397, 1245, 1109, 988].forEach((f, n) => Sound.tone({ t: n * 0.07, f, d: 0.16, v: 0.055, type: "triangle" }));
                wipe(targets);
            }
        }
    };

    // ---- the seep: a letter pours down its column, to the lowest empty square under it, or off the page ----
    const seeps = {
        pour() {
            const p = g().puzzle, empty = new Set(kit.emptyCells().filter(([r, c]) => !kit.blockAt(r, c)).map(([r, c]) => key(r, c)));
            const runs = kit.looseCells().map(([r, c]) => { let y = r; while (empty.has(key(y + 1, c))) y++; return { r, c, y }; });
            const fall = shuffle(runs.filter(x => x.y > x.r))[0], last = shuffle(runs.filter(x => x.r === p.size - 1))[0];
            const x = fall || last || U.pick(runs);
            if (!x) return false;
            const letter = g().letters[x.r][x.c], from = kit.cellAt(x.r, x.c);
            if (fall) {
                settle([[x.y, x.c, letter], [x.r, x.c, ""]]);
                const to = kit.cellAt(x.y, x.c), a = U.center(from), b = U.center(to), ltr = to.querySelector(".ltr");
                if (ltr && !still()) ltr.animate([{ translate: `0 ${(a.y - b.y) / U.zoom()}px` }, { translate: "0 0" }], { duration: 520, easing: "cubic-bezier(.5, 0, .9, .6)" });
                kit.note("A letter poured down its column", "bad");
            } else {
                settle([[x.r, x.c, ""]]);
                kit.note("A letter ran off with the sand", "bad");
            }
            sand(from, 14);
            return fall ? [[x.r, x.c], [x.y, x.c]] : [[x.r, x.c]];
        }
    };

    // ---- the omen: drag it back into the worm's window ----
    function omen(el: HTMLElement, p, done) {
        const tip = "Drag it up into the worm's window";
        const eye = () => document.querySelector(".rift-watch");
        el.querySelector("b").textContent = "";
        el.classList.add("cd-feed");
        drag(el, {
            down: () => { el.classList.add("held"); eye().classList.add("cd-hungry"); note(165, 0.2, 0.08); },
            move: (e, dx, dy) => { el.style.transform = `translate(${dx}px, ${dy}px)`; el.classList.toggle("over", inside(eye(), e.clientX, e.clientY, 26)); },
            up: (e, moved) => {
                el.classList.remove("held", "over");
                eye().classList.remove("cd-hungry");
                if (inside(eye(), e.clientX, e.clientY, 26)) { done(); return; }
                el.style.transform = "";
                if (!moved) { U.restart(el, "nudge"); U.restart(eye(), "cd-wants"); kit.note(tip, "bad"); }
            }
        });
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); done(); } });
        p.undo = () => eye().classList.remove("cd-hungry");
    }

    return { kinds, spells, seeps, omens: { feed: omen } };
});
}
