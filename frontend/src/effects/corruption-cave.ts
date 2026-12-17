// The Lava Cave's corruption level. Its tricks, spells and seep are all its own, and each is worked by hand:
//   - tricks: slide a stone bucket under falling lava (Lava Drips), wind a wheel round (the Pressure Valve), slash a
//     crystal with a quick stroke (Crystal Growth), match pairs of runes (the Rune Stones), turn three rings until
//     their cracks line up (the Cave Lock), pump a bellows handle up and down (the Bellows)
//   - spells: stopped by keeping the pointer on a wandering omen until it cools to stone
//   - seep: the heat warps a letter into one shaped like it
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionCave() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r: number, c: number) => r + "," + c;
    const shuffle = (list: number[]) => [...list].sort(() => Math.random() - 0.5);
    const note = (f: number, d = 0.2, v = 0.06, t = 0, type = "sine") => Sound.tone({ t, f, d, v, type });
    const thud = (v = 0.14, t = 0) => Sound.tone({ t, f: 110, f2: 45, d: 0.25, v, type: "sine" });
    const clink = (f: number, v = 0.05, t = 0) => { Sound.tone({ t, f, d: 0.3, v, type: "sine" }); Sound.tone({ t, f: f * 2.76, d: 0.1, v: v * 0.4, type: "sine" }); };
    const embers = (el, n = 14) => { const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#fff1a0", "#ff8a2a", "#c8301a"], shape: "spark", speed: [60, 220], gravity: 300, life: [0.4, 0.8], size: [2, 4], glow: true }); };
    const shards = (el, n = 14) => { const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#e0faff", "#7fd8ff", "#b48cff"], shape: "star", speed: [80, 260], gravity: 260, life: [0.4, 0.9], size: [2, 5] }); };
    const looseSet = () => new Set(kit.looseCells().map(([r, c]) => key(r, c)));
    const looseIn = (cells, loose: Set<unknown>) => cells.filter(([r, c]) => loose.has(key(r, c)));
    const words = () => [...g().puzzle.across, ...g().puzzle.down].map(e => Game.cellsOf(e));
    function settle(sets) {
        if (!sets.length) return;
        const before = kit.snapshot();
        Game.setLetters(sets);
        Game.markBossChanges(before);
    }
    // take letters away, marked like a boss's hit
    function wipe(cells) {
        const hit = cells.filter(([r, c]) => g().letters[r][c] && !Game.isLocked(r, c));
        if (!hit.length) return;
        settle(hit.map(([r, c]) => [r, c, ""]));
        for (const [r, c] of hit) { const el = kit.cellAt(r, c); if (el) embers(el, 10); }
    }
    // follow one pointer from press to release
    function grip(el: HTMLElement, { down, move, up }) {
        let held = false;
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            held = true;
            try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
            if (down) down(e);
        });
        el.addEventListener("pointermove", e => { if (held && move) move(e); });
        const done = e => { if (!held) return; held = false; if (up) up(e); };
        el.addEventListener("pointerup", done);
        el.addEventListener("pointercancel", done);
        el.addEventListener("click", e => e.stopPropagation());
        el.addEventListener("contextmenu", e => e.preventDefault());
    }
    const keys = (el: HTMLElement, fn) => el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); fn(); } });
    const piece = (tag: string, cls: string, props) => { const el = U.el(tag, { class: "rw-piece " + cls, ...props }); kit.layer().appendChild(el); return el; };

    // ---- the pictures ----
    const BUCKET = `<svg viewBox="0 0 80 56" aria-hidden="true"><path d="M6 12H74L64 52H16Z" fill="#6b5a50" stroke="#1e100a" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 26H69M15 40H66" stroke="#3a2a22" stroke-width="3.5"/><ellipse cx="40" cy="12" rx="34" ry="7" fill="#2a140c" stroke="#1e100a" stroke-width="3"/><path d="M14 17L22 48" stroke="#a8948a" stroke-width="3" stroke-linecap="round"/></svg>`;
    const DRIP = `<svg viewBox="0 0 30 42" aria-hidden="true"><path d="M15 2C22 16 28 22 28 29A13 13 0 0 1 2 29C2 22 8 16 15 2Z" fill="#ff6a1f" stroke="#7a1a06" stroke-width="2.4"/><path d="M9 28A7 7 0 0 0 15 36" stroke="#fff1a0" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
    const WHEEL = `<svg viewBox="0 0 120 120" aria-hidden="true"><g class="cc-spin"><circle cx="60" cy="60" r="48" fill="none" stroke="#3a1a10" stroke-width="15"/><circle cx="60" cy="60" r="48" fill="none" stroke="#c8602a" stroke-width="8"/>${Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 60 60)"><path d="M60 60V16" stroke="#3a1a10" stroke-width="10" stroke-linecap="round"/><path d="M60 60V18" stroke="#e08a4a" stroke-width="4.5" stroke-linecap="round"/><circle cx="60" cy="9" r="7" fill="#ffb02e" stroke="#3a1a10" stroke-width="3"/></g>`).join("")}<circle cx="60" cy="60" r="14" fill="#8a3a18" stroke="#3a1a10" stroke-width="4"/><circle cx="60" cy="60" r="4" fill="#ffe08a"/></g></svg>`;
    const GROWTH = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#2a1458" stroke-width="2.4" stroke-linejoin="round"><path d="M30 96L8 46L22 26L40 54Z" fill="rgba(150,110,255,.9)"/><path d="M68 96L94 50L82 30L60 58Z" fill="rgba(120,90,235,.9)"/><path d="M34 98L30 30L52 3L72 32L66 98Z" fill="rgba(178,140,255,.93)"/></g><path d="M52 3L50 36L66 98M30 30L50 36L72 32" stroke="#efe4ff" stroke-width="2" fill="none"/><path d="M22 26L24 52M82 30L78 56" stroke="#efe4ff" stroke-width="1.6" fill="none"/></svg>`;
    const RUNES = [
        { name: "Flame", f: 330, d: '<path d="M20 4C30 16 32 22 30 28C27 38 13 38 10 28C9 21 14 18 15 12C17 20 21 20 20 4Z"/>' },
        { name: "Peak", f: 415, d: '<path d="M4 34L16 10L22 21L27 15L36 34ZM12 18L16 22L20 17"/>' },
        { name: "Gem", f: 494, d: '<path d="M12 7H28L36 17L20 35L4 17ZM4 17H36M20 35L14 17L20 7L26 17Z"/>' }
    ];
    const rune = (i: number) => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${RUNES[i].d}</svg>`;
    const LOCK = `<svg viewBox="0 0 120 120" aria-hidden="true">${[[50, "#6b4a3e"], [35, "#82604f"], [20, "#9a7662"]].map(([r, c], i) => `<g class="cc-ring" data-i="${i}" role="button" tabindex="0" aria-label="Turn ring ${i + 1}"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#1e100a" stroke-width="15"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-width="11.5"/><path d="M60 ${60 - (r as any) - 6}l-3 5 5 3-4 5" fill="none" stroke="#ffb02e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>${[90, 180, 270].map(a => `<circle cx="60" cy="${60 - (r as any)}" r="1.8" fill="#2a160e" transform="rotate(${a} 60 60)"/>`).join("")}</g>`).join("")}<circle cx="60" cy="60" r="9" fill="#3a1a10"/><circle class="cc-core" cx="60" cy="60" r="5" fill="#8a3a18"/><path d="M60 0l-5 8h10Z" fill="#ffe08a" stroke="#3a1a10" stroke-width="1.5"/></svg>`;
    const BELLOWS = `<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M8 14L56 4L64 30L56 56L8 46Z" fill="#8a4a24" stroke="#2a1206" stroke-width="3" stroke-linejoin="round"/><path d="M20 12L24 30L20 48M34 9L40 30L34 51M48 6L54 30L48 54" stroke="#c8823e" stroke-width="3" fill="none"/><path d="M63 26L78 28V32L63 34Z" fill="#b8b0a8" stroke="#2a1206" stroke-width="2.4"/></svg>`;

    // the block of squares, so many across, that holds the most letters you could lose
    function fullest(wide: number) {
        const p = g().puzzle, loose = looseSet();
        let best = null;
        for (let r = 0; r <= p.size - wide; r++) for (let c = 0; c <= p.size - wide; c++) {
            const cells = [];
            for (let y = r; y < r + wide; y++) for (let x = c; x < c + wide; x++) if (loose.has(key(y, x))) cells.push([y, x]);
            const worth = cells.length + Math.random() * 0.4;
            if (!best || worth > best.worth) best = { r, c, cells, worth };
        }
        return best;
    }

    const kinds = {
        // Lava Drips: three drops fall from the roof, one after another. Slide the bucket under each.
        drips: {
            begin(t, i) {
                const n = g().puzzle.size, by = new Map();
                for (const [, c] of kit.looseCells()) by.set(c, (by.get(c) || 0) + 1);
                const cols = shuffle([...Array(n).keys()]).sort((a, b) => (by.has(b) ? 1 : 0) - (by.has(a) ? 1 : 0)).slice(0, 3);
                const el = piece("div", "cc-drips", {}), bucket = U.el("button", { type: "button", class: "cc-bucket", "aria-label": `${i.name}: slide the bucket under the falling lava`, html: BUCKET + "<small>Slide</small><span><i></i><i></i><i></i></span>" });
                el.appendChild(bucket);
                const mid = (c: number) => (c + 0.5) / n;
                let at = mid(cols[0] < n / 2 ? n - 1 : 0), caught = 0, landed = 0;
                const edge = Math.max(0.5 / n, 0.09), put = (x: number) => { at = U.clamp(x, edge, 1 - edge); bucket.style.left = at * 100 + "%"; };
                put(at);
                grip(bucket, { down: () => { bucket.classList.add("held"); thud(0.08); }, move: e => { const b = el.getBoundingClientRect(); put((e.clientX - b.left) / b.width); }, up: () => bucket.classList.remove("held") });
                keys(bucket, () => { const next = el.querySelector(".cc-drop"); if (next) put(+next.dataset.x); });
                t.timers = [];
                const later = (ms: number, fn) => t.timers.push(setTimeout(fn, ms));
                cols.forEach((c, k) => later(500 + k * 1700, () => {
                    const drop = U.el("span", { class: "cc-drop", html: DRIP, "aria-hidden": "true" });
                    drop.dataset.x = mid(c);
                    drop.style.left = mid(c) * 100 + "%";
                    el.appendChild(drop);
                    note(880, 0.18, 0.03);
                    later(1700, () => {
                        drop.remove();
                        landed++;
                        if (Math.abs(at - mid(c)) < 0.85 / n) {
                            bucket.querySelectorAll("i")[caught].classList.add("on");
                            caught++;
                            U.restart(bucket, "gulp");
                            clink(523 + caught * 130, 0.07);
                            embers(bucket, 8);
                        } else {                                        // it hits the page: the lowest letter in that column burns
                            const low = kit.looseCells().filter(([, x]) => x === c).sort((a, b) => b[0] - a[0])[0];
                            thud(0.18);
                            Sound.tone({ f: 600, f2: 150, d: 0.3, v: 0.05, type: "triangle" });
                            if (low) wipe([low]); else { const cell = kit.cellAt(n - 1, c); if (cell) embers(cell); }
                        }
                        if (landed === cols.length) later(250, () => kit.end(t, caught === cols.length));
                    });
                }));
                Object.assign(t, { el, cols });
            },
            finish(t) { (t.timers || []).forEach(clearTimeout); if (t.el) t.el.remove(); }
        },
        // The Pressure Valve: the cave is about to blow. Wind the wheel two full turns, to the right.
        valve: {
            begin(t, i) {
                const need = 720, el = piece("button", "cc-valve", { type: "button", "aria-label": `${i.name}: drag the wheel round to the right, two full turns`, html: WHEEL + `<i class="cc-turned"></i><small>Wind It Round</small>` });
                kit.tray().appendChild(el);
                el.style.setProperty("--dur", i.ms + "ms");
                const spin = el.querySelector(".cc-spin");
                let done = 0, turned = 0, last: number = null, notch = 0;
                const angle = e => { const b = el.querySelector("svg").getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
                const wind = (d: number) => {
                    turned += d;
                    done = Math.max(0, done + d);
                    spin.style.transform = `rotate(${turned}deg)`;
                    el.style.setProperty("--p", Math.min(1, done / need).toFixed(3));
                    if (Math.floor(done / 60) > notch) { notch = Math.floor(done / 60); clink(196 + notch * 24, 0.05); }
                    if (done >= need) kit.end(t, true);
                };
                grip(el, {
                    down: e => { last = angle(e); el.classList.add("held"); },
                    move: e => { const now = angle(e); let d = now - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = now; if (Math.abs(d) < 120) wind(d); },
                    up: () => el.classList.remove("held")
                });
                keys(el, () => wind(90));
                note(65, 1, 0.12);
                t.el = el;
            },
            finish(t) { if (t.el) t.el.remove(); },
            fail() {                                                    // the valve blows
                Sound.tone({ f: 200, f2: 1400, d: 0.5, v: 0.08, type: "triangle" });
                thud(0.25);
                FX.shake(14, 450);
                wipe(shuffle(kit.looseCells()).slice(0, 3));
            }
        },
        // Crystal Growth: a crystal splits out of the page over four squares. Slash it twice, fast.
        shear: {
            can: () => { const b = fullest(2); return !!b && b.cells.length > 0; },
            begin(t, i) {
                const n = g().puzzle.size, spot = fullest(2);
                if (!spot || !spot.cells.length) return false;
                const el = piece("button", "cc-growth", { type: "button", "aria-label": `${i.name}: slash across the crystal twice`, html: GROWTH + "<small>Slash ×2</small>" });
                Object.assign(el.style, { left: spot.c / n * 100 + "%", top: spot.r / n * 100 + "%", width: 200 / n + "%", height: 200 / n + "%" });
                let from = null, cuts = 0;
                const cut = (dx: number, dy: number) => {
                    cuts++;
                    from = null;
                    const line = U.el("i", { class: "cc-cut" });
                    line.style.rotate = Math.atan2(dy, dx) + "rad";
                    el.appendChild(line);
                    Sound.tone({ f: 2200, f2: 900, d: 0.12, v: 0.05, type: "sine" });
                    clink(1320 - cuts * 200, 0.07, 0.05);
                    shards(el, 8 + cuts * 8);
                    if (cuts >= 2) { kit.end(t, true); return; }
                    U.restart(el, "cracked");
                    el.querySelector("small").textContent = "Once More";
                };
                grip(el, {
                    down: e => { from = { x: e.clientX, y: e.clientY, at: performance.now() }; },
                    move: e => {
                        if (!from) return;
                        const dx = e.clientX - from.x, dy = e.clientY - from.y;
                        if (performance.now() - from.at > 350) from = { x: e.clientX, y: e.clientY, at: performance.now() };   // too slow: start over from here
                        else if (Math.hypot(dx, dy) > el.getBoundingClientRect().width * 0.65) cut(dx, dy);
                    },
                    up: () => { if (from && !cuts) { U.restart(el, "nudge"); kit.note(`${i.name} · ${i.tip}`, "bad"); } from = null; }
                });
                keys(el, () => cut(1, 1));
                [72, 79, 84].forEach((m, k) => note(440 * Math.pow(2, (m - 69) / 12), 0.5, 0.04, k * 0.09));
                Object.assign(t, { el, cells: spot.cells });
            },
            finish(t) { if (t.el) t.el.remove(); },
            fail(t) { const loose = looseSet(); wipe(looseIn(t.cells, loose)); }
        },
        // The Rune Stones: six stones, three pairs. Turn them over two at a time and match them all.
        pairs: {
            begin(t, i) {
                const faces = shuffle([0, 0, 1, 1, 2, 2]);
                const el = piece("div", "cc-stones", { role: "group", "aria-label": i.name, html: `<small>Match the Runes</small><div>${faces.map((f, k) => `<button type="button" data-k="${k}" aria-label="Stone ${k + 1}"><span class="cc-face">${rune(f)}</span><span class="cc-back"></span></button>`).join("")}</div>` });
                kit.tray().appendChild(el);
                const stones = [...el.querySelectorAll("button")];
                let open = [], found = 0, wait = true;
                t.timers = [];
                const later = (ms: number, fn) => t.timers.push(setTimeout(fn, ms));
                stones.forEach(b => b.classList.add("up"));
                later(1300, () => { stones.forEach(b => b.classList.remove("up")); wait = false; thud(0.08); });
                function turn(k: number) {
                    const b = stones[k];
                    if (wait || b.classList.contains("up") || b.classList.contains("won")) return;
                    b.classList.add("up");
                    note(RUNES[faces[k]].f, 0.25, 0.07, 0, "triangle");
                    open.push(k);
                    if (open.length < 2) return;
                    const [x, y] = open;
                    open = [];
                    if (faces[x] === faces[y]) {
                        [stones[x], stones[y]].forEach(s => s.classList.add("won"));
                        clink(RUNES[faces[x]].f * 2, 0.06, 0.12);
                        if (++found === 3) { wait = true; later(350, () => kit.end(t, true)); }
                    } else {
                        wait = true;
                        later(650, () => { stones[x].classList.remove("up"); stones[y].classList.remove("up"); wait = false; thud(0.07); });
                    }
                }
                stones.forEach((b, k) => {
                    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); turn(k); });
                    b.addEventListener("click", e => { e.stopPropagation(); if (!e.detail) turn(k); });
                });
                Object.assign(t, { el, faces });
            },
            finish(t) { (t.timers || []).forEach(clearTimeout); if (t.el) t.el.remove(); },
            fail() { thud(0.2); wipe(shuffle(kit.looseCells()).slice(0, 2)); }
        },
        // The Cave Lock: three stone rings, each with a glowing crack. Turn them until the cracks line up at the top.
        rings: {
            begin(t, i) {
                const el = piece("div", "cc-lock", { role: "group", "aria-label": i.name, html: LOCK + "<small>Line Up the Cracks</small>" });
                kit.tray().appendChild(el);
                const turns = [0, 1, 2].map(() => 1 + Math.floor(Math.random() * 3));
                const rings = [...el.querySelectorAll(".cc-ring")];
                const show = () => rings.forEach((r, k) => { r.style.rotate = turns[k] * 90 + "deg"; r.classList.toggle("set", turns[k] % 4 === 0); });
                show();
                const turn = (k: number) => {
                    if (t.open) return;
                    turns[k]++;
                    show();
                    thud(0.09);
                    if (turns[k] % 4 === 0) clink(392 * (1 + k * 0.26), 0.08, 0.1);
                    if (turns.every(x => x % 4 === 0)) { t.open = true; el.classList.add("open"); t.timer = setTimeout(() => kit.end(t, true), 450); }
                };
                rings.forEach((r, k) => {
                    r.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); turn(k); });
                    keys(r, () => turn(k));
                });
                el.addEventListener("click", e => e.stopPropagation());
                Object.assign(t, { el, turns });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail() {                                                    // the lock grinds shut on the word you're on
                const loose = looseSet(), e = kit.currentEntry();
                thud(0.25);
                wipe((e ? looseIn(Game.cellsOf(e), loose) : []).slice(0, 4));
            }
        },
        // The Bellows: magma is creeping up the page. Pump the handle all the way down and back up, four times.
        bellows: {
            begin(t, i) {
                const el = piece("div", "cc-forge", { html: `<i class="cc-magma"></i><div class="cc-pump"><span class="cc-bag">${BELLOWS}</span><div class="cc-rail"><button type="button" class="cc-handle" aria-label="${i.name}: drag the handle down and up">Pump</button></div><ol><li></li><li></li><li></li><li></li></ol></div>` });
                el.style.setProperty("--dur", i.ms + "ms");
                const rail = el.querySelector(".cc-rail"), handle = el.querySelector(".cc-handle"), bag = el.querySelector(".cc-bag"), dots = [...el.querySelectorAll("li")];
                let low = false, strokes = 0;
                const put = (v: number) => {
                    handle.style.top = v * 100 + "%";
                    bag.style.scale = `1 ${(1 - v * 0.45).toFixed(2)}`;
                    if (!low && v > 0.9) { low = true; Sound.tone({ f: 150, f2: 320, d: 0.3, v: 0.1, type: "sine" }); thud(0.1); }
                    else if (low && v < 0.12) {
                        low = false;
                        dots[strokes].classList.add("on");
                        strokes++;
                        el.style.setProperty("--cool", (strokes / 4).toFixed(2));
                        clink(330 + strokes * 110, 0.06);
                        if (strokes === 4) kit.end(t, true);
                    }
                };
                grip(handle, ({ move: e => { const b = rail.getBoundingClientRect(); put(U.clamp((e.clientY - b.top) / b.height, 0, 1)); } } as any));
                keys(handle, () => { put(1); if (!t.done) put(0); });
                note(55, 1.2, 0.14);
                t.el = el;
            },
            finish(t) { if (t.el) t.el.remove(); },
            fail() {                                                    // it reaches your letters: the lowest ones go
                thud(0.25);
                wipe(kit.looseCells().sort((a, b) => b[0] - a[0]).slice(0, 3));
            }
        }
    };

    // ---- the spells: what each aims at, and what it does when it lands ----
    const turnIn = cells => {                                           // the squares in order round their middle
        const my = cells.reduce((a, [r]) => a + r, 0) / cells.length, mx = cells.reduce((a, [, c]) => a + c, 0) / cells.length;
        return [...cells].sort((a, b) => Math.atan2(a[0] - my, a[1] - mx) - Math.atan2(b[0] - my, b[1] - mx));
    };
    const glide = (to, from, ms = 600) => {
        const el = kit.cellAt(...to), was = kit.cellAt(...from);
        if (!el || !was || still()) return;
        const a = U.center(was), b = U.center(el);
        el.animate([{ translate: `${(a.x - b.x) / U.zoom()}px ${(a.y - b.y) / U.zoom()}px`, zIndex: 6 }, { translate: "0 0", zIndex: 6 }], { duration: ms, easing: "cubic-bezier(.5, 0, .3, 1.3)" });
    };
    // the vein itself: a crooked seam of magma that runs down through the squares it burns, forking as it goes
    function crack(targets) {
        const at = targets.map(([r, c]) => kit.cellAt(r, c)).filter(Boolean).map((el) => U.center(el));
        if (!at.length || still() || !Spells.kit) return;
        const board = document.getElementById("board").getBoundingClientRect(), path = [], forks = [];
        const stops = [{ x: at[0].x + U.rand(-30, 30), y: board.top - 6 }, ...at, { x: at[at.length - 1].x + U.rand(-30, 30), y: board.bottom + 6 }];
        stops.slice(1).forEach((to, n) => {
            const from = stops[n];
            for (let k = 0; k < 6; k++) {
                const q = k / 6, bend = k ? U.rand(-11, 11) : 0, spot = { x: from.x + (to.x - from.x) * q + bend, y: from.y + (to.y - from.y) * q + bend * 0.4 };
                path.push(spot);
                if (k === 3) forks.push([spot, { x: spot.x + U.pick([-1, 1]) * U.rand(18, 40), y: spot.y + U.rand(6, 30) }]);
            }
        });
        path.push(stops[stops.length - 1]);
        Spells.kit.add({ life: 1.5, draw(ctx, k: number) {
            const upto = Math.max(2, Math.ceil(Math.min(1, k * 2.6) * path.length));
            ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
            for (const [colour, wide] of [["rgba(255,90,31,.35)", 22], ["#5a1404", 11], ["#ff7a1f", 6.5], ["#fff1b0", 2]]) {
                ctx.strokeStyle = colour; ctx.lineWidth = wide;
                ctx.beginPath(); path.slice(0, upto).forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
                ctx.lineWidth = (wide as any) * 0.45;
                forks.slice(0, Math.floor(upto / 6)).forEach(([a, z]) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(z.x, z.y); ctx.stroke(); });
            }
            ctx.globalAlpha = 1;
        } });
    }
    const spells = {
        // Tremor: a three-by-three block of the page grinds round
        tremble: {
            min: 2,
            aim() { const b = fullest(3); return b && new Set(b.cells.map(([r, c]) => g().letters[r][c])).size >= 2 ? b.cells : []; },
            land(targets) {
                const cs = turnIn(looseIn(targets, looseSet()));
                if (cs.length < 2) return;
                const step = Math.max(1, Math.round(cs.length / 4)), was = cs.map(([r, c]) => g().letters[r][c]);
                [0, 0.09, 0.2, 0.34].forEach((t, k) => thud(0.16 - k * 0.02, t));
                settle(cs.map(([r, c], n) => [r, c, was[(n - step + cs.length) % cs.length]]).filter(([, , ch], n) => ch !== was[n]));
                cs.forEach((to, n) => glide(to, cs[(n - step + cs.length) % cs.length]));
            }
        },
        // Magma Vein: a crack finds its way from the top of the page to the bottom, burning what it crosses
        vein: {
            min: 2,
            aim() {
                const p = g().puzzle, loose = looseSet();
                let best = [];
                for (let tries = 0; tries < 80; tries++) {
                    let c = Math.floor(Math.random() * p.size);
                    const hit = [];
                    for (let r = 0; r < p.size; r++) {
                        if (loose.has(key(r, c))) hit.push([r, c]);
                        c = U.clamp(c + (Math.random() < 0.5 ? -1 : 1), 0, p.size - 1);
                    }
                    if (hit.length > best.length) best = hit;
                }
                return best.slice(0, kit.level() >= 3 ? 5 : 4);
            },
            land(targets) {
                targets.forEach((c, n: number) => Sound.tone({ t: n * 0.09, f: 900 - n * 130, f2: 300 - n * 30, d: 0.16, v: 0.06, type: "triangle" }));
                thud(0.18, targets.length * 0.09);
                crack(targets);
                wipe(targets);
            }
        },
        // Cave Echo: the walls say one of your words back to front
        echo: {
            min: 2,
            aim() { const loose = looseSet(); return words().map(cs => looseIn(cs, loose)).filter(cs => cs.length >= 2 && cs.some(([r, c], n: number) => { const [y, x] = cs[cs.length - 1 - n]; return g().letters[r][c] !== g().letters[y][x]; })).sort((a, b) => b.length - a.length)[0] || []; },
            land(targets) {
                const cs = looseIn(targets, looseSet());
                if (cs.length < 2) return;
                const was = cs.map(([r, c]) => g().letters[r][c]);
                [0, 0.22, 0.44].forEach((t, n) => { clink(587, 0.08 / (n + 1), t); clink(440, 0.07 / (n + 1), t + 0.1); });
                settle(cs.map(([r, c], n: number) => [r, c, was[cs.length - 1 - n]]).filter(([, , ch], n: number) => ch !== was[n]));
                cs.forEach((to, n: number) => glide(to, cs[cs.length - 1 - n], 750));
            }
        },
        // Crystal Bloom: one letter flowers over the letters around it
        bloom: {
            min: 2,
            aim() {
                const p = g().puzzle, open = looseSet();
                let best = [];
                for (const [r, c] of kit.looseCells()) {
                    const ch = g().letters[r][c];
                    const round = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([y, x]) => open.has(key(y, x)) && g().letters[y][x] !== ch && p.solution[y][x] !== ch);
                    if (round.length && (round.length + 1 > best.length || (round.length + 1 === best.length && Math.random() < 0.3))) best = [[r, c], ...round];
                }
                return best;
            },
            land(targets) {
                const [heart, ...round] = targets, ch = g().letters[heart[0]][heart[1]];
                if (!ch) return;
                const sets = round.filter(([r, c]) => !Game.isLocked(r, c) && g().puzzle.solution[r][c] !== ch).map(([r, c]) => [r, c, ch]);
                [76, 80, 83, 88].forEach((m, n) => clink(440 * Math.pow(2, (m - 69) / 12), 0.045, n * 0.08));
                settle(sets);
                for (const [r, c] of sets) { glide([r, c], heart, 480); const el = kit.cellAt(r, c); if (el) shards(el, 7); }
            }
        }
    };

    // ---- the seep: the heat warps a letter into one shaped like it (an E loses a foot, a C closes up) ----
    const WARP = { A: "H", B: "R", C: "O", D: "O", E: "F", F: "E", G: "C", H: "N", I: "T", J: "U", K: "X", L: "I", M: "W", N: "M", O: "Q", P: "B", Q: "O", R: "P", S: "Z", T: "I", U: "V", V: "Y", W: "M", X: "K", Y: "V", Z: "S" };
    const seeps = {
        warp() {
            const p = g().puzzle, ripe = kit.looseCells().filter(([r, c]) => { const to = WARP[g().letters[r][c]]; return to && to !== p.solution[r][c]; });
            if (!ripe.length) return false;
            const [r, c] = U.pick(ripe);
            settle([[r, c, WARP[g().letters[r][c]]]]);
            const el = kit.cellAt(r, c);
            if (el) {
                embers(el, 9);
                const ltr = el.querySelector(".ltr");
                if (ltr && !still()) ltr.animate([{ transform: "scale(1, 1)", color: "#ff5a1f" }, { transform: "translateY(14%) scale(.8, 1.45) skewX(14deg)", color: "#ff5a1f" }, { transform: "scale(1.2, .75) skewX(-9deg)", color: "#ff8a2a" }, { transform: "none" }], { duration: 850, easing: "ease-in-out" });
            }
            kit.note("The heat warped a letter out of shape", "bad");
            return [[r, c]];
        }
    };

    // ---- the omen: it wanders the page. Keep the pointer on it until it cools to stone ----
    function omen(el: HTMLElement, p, done) {
        const need = 1100, tip = "Keep your pointer on it until it turns to stone";
        el.querySelector("b").textContent = "";
        el.classList.add("cc-chill");
        el.appendChild(U.el("i", { class: "cc-cool", "aria-hidden": "true" }));
        const wide = kit.layer().getBoundingClientRect().width / U.zoom();
        const hop = () => `translate(${U.rand(-0.16, 0.16) * wide}px, ${U.rand(-0.14, 0.14) * wide}px)`;
        const wander = still() ? null : el.animate([{ transform: "none" }, { transform: hop() }, { transform: hop() }, { transform: hop() }], { duration: 4200, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
        let at = null, cool = 0, last = performance.now(), on = false;
        const move = (e: PointerEvent) => { at = { x: e.clientX, y: e.clientY }; };
        const lift = e => { if (e.pointerType !== "mouse") at = null; };
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ } move(e); });
        el.addEventListener("click", e => { e.stopPropagation(); if (cool < need) kit.note(tip, "bad"); });
        el.addEventListener("contextmenu", e => e.preventDefault());
        addEventListener("pointermove", move, true);
        addEventListener("pointerup", lift, true);
        addEventListener("pointercancel", lift, true);
        const stop = () => {
            clearInterval(timer);
            removeEventListener("pointermove", move, true);
            removeEventListener("pointerup", lift, true);
            removeEventListener("pointercancel", lift, true);
        };
        const timer = setInterval(() => {
            const now = performance.now(), dt = Math.min(200, now - last);
            last = now;
            if (!el.isConnected) { stop(); return; }
            const b = el.getBoundingClientRect(), over = !!at && Math.hypot(at.x - b.left - b.width / 2, at.y - b.top - b.height / 2) < b.width * 0.8;
            if (over !== on) { on = over; el.classList.toggle("held", over); if (wander) wander.playbackRate = over ? 0.45 : 1; if (over) Sound.tone({ f: 260, f2: 520, d: 0.9, v: 0.05, type: "sine" }); }
            cool = U.clamp(cool + (over ? dt : -dt * 0.6), 0, need);
            el.style.setProperty("--cool", (cool / need).toFixed(2));
            if (cool >= need) { stop(); thud(0.2); clink(784, 0.08, 0.05); done(); }
        }, 50);
        keys(el, () => { stop(); done(); });
        p.undo = stop;
    }

    return { kinds, spells, seeps, omens: { chill: omen } };
});
}
