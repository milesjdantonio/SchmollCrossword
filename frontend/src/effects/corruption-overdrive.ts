// Supercharged Glitch's corruption level. Its tricks, spells and seep are all its own: the page behaves like a
// machine running far too hot.
//   - tricks: close the error windows as they pile up (the Pop-Up Storm), vent the gauge while the needle is in the
//     green (Redline), light all nine lamps of a circuit where each switch flips its neighbours (the Short Grid),
//     hammer a coolant button faster than the heat climbs (Overclock), swap plugs until each sits in its own socket
//     (Crossed Wires)
//   - spells: stopped in a task window, by ending the process that is eating the processor
//   - seep: a key sticks, and a letter types itself again into the square after it
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionOverdrive() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r, c) => r + "," + c;
    const shuffle = list => [...list].sort(() => Math.random() - 0.5);
    const note = (f: number, d = 0.12, v = 0.05, t = 0, type = "sine") => Sound.tone({ t, f, d, v, type });
    const blip = (f: number, v = 0.05, t = 0) => Sound.tone({ t, f, f2: f * 1.5, d: 0.07, v, type: "triangle" });
    const buzz = () => { Sound.tone({ f: 150, f2: 110, d: 0.18, v: 0.09, type: "triangle" }); };
    const crash = () => { Sound.tone({ f: 620, f2: 70, d: 0.45, v: 0.08, type: "triangle" }); Sound.tone({ f: 80, f2: 45, d: 0.35, v: 0.13, type: "sine" }); };
    const pixels = (el: HTMLElement, n = 12) => { const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#f6ff3a", "#23f0ff", "#ff2a4d"], shape: "pixel", speed: [70, 230], gravity: 200, life: [0.35, 0.7], size: [2, 5], glow: true }); };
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
        for (const [r, c] of hit) { const el = kit.cellAt(r, c); if (el) pixels(el, 10); }
    }
    // a press that answers the finger at once, and still works from the keyboard
    function press(el: HTMLElement, fn) {
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); });
        el.addEventListener("click", e => { e.stopPropagation(); if (!e.detail) fn(); });
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); });
        el.addEventListener("contextmenu", e => e.preventDefault());
    }
    function panel(cls: string, label, html: string) {
        const el = U.el("div", { class: "rw-piece " + cls, role: "group", "aria-label": label, html });
        el.addEventListener("click", e => e.stopPropagation());
        el.addEventListener("pointerdown", e => e.stopPropagation());
        kit.layer().appendChild(el);
        return el;
    }
    const clock = t => { t.timers = []; return (ms: number, fn) => t.timers.push(setTimeout(fn, ms)); };
    const tidy = t => { (t.timers || []).forEach(clearTimeout); clearInterval(t.tick); if (t.el) t.el.remove(); };

    const WARN = `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 3L37 33H3Z" fill="#f6ff3a" stroke="#14020c" stroke-width="3" stroke-linejoin="round"/><path d="M20 13V23" stroke="#14020c" stroke-width="4.5" stroke-linecap="round"/><circle cx="20" cy="28.5" r="2.6" fill="#14020c"/></svg>`;
    const ERRORS = ["WORD.EXE HAS STOPPED", "TOO MUCH POWER", "LETTER NOT FOUND", "DID YOU MEAN: LOSE?", "FATAL SPELLING", "RAM IS ON FIRE", "ARE YOU SURE?"];
    const PLUGS = [["#ff2a4d", "●"], ["#23f0ff", "▲"], ["#f6ff3a", "■"], ["#3dfc8a", "◆"]];

    const kinds = {
        // The Pop-Up Storm: error windows keep opening over the page. Close them all.
        popups: {
            begin(t, i) {
                const el = U.el("div", { class: "rw-piece co-popups", role: "group", "aria-label": i.name });
                kit.layer().appendChild(el);
                const total = kit.level() >= 3 ? 6 : 5, spots = shuffle([[3, 4], [46, 12], [14, 32], [40, 46], [4, 60], [44, 68], [24, 16], [26, 62]]);
                const later = clock(t), texts = shuffle(ERRORS);
                let opened = 0, shut = 0;
                const open = () => {
                    const k = opened++, [x, y] = spots[k % spots.length];
                    const win = U.el("div", { class: "co-win", html: `<header><span>Error</span><button type="button" aria-label="Close this window">✕</button></header><p>${WARN}<b>${texts[k % texts.length]}</b></p>` });
                    win.style.left = x + "%";
                    win.style.top = y + "%";
                    win.addEventListener("click", e => e.stopPropagation());
                    win.addEventListener("pointerdown", e => e.stopPropagation());
                    press(win.querySelector("button"), () => {
                        if (win.dataset.shut) return;
                        win.dataset.shut = "1";
                        blip(520 + shut * 110);
                        pixels(win, 8);
                        win.classList.add("gone");
                        later(180, () => win.remove());
                        if (++shut === total) kit.end(t, true);
                    });
                    el.appendChild(win);
                    note(988, 0.1, 0.045, 0, "triangle");
                    note(740, 0.14, 0.04, 0.08, "triangle");
                };
                open(); later(250, open); later(500, open);
                for (let k = 3; k < total; k++) later(1100 + (k - 3) * 1500, open);
                t.el = el;
            },
            finish(t) { tidy(t); },
            fail() { crash(); wipe(shuffle(kit.looseCells()).slice(0, 3)); }
        },
        // Redline: the gauge needle is swinging. Press Vent while it's in the green, three times.
        redline: {
            begin(t, i) {
                const el = panel("co-redline", i.name, `<small>Vent In The Green</small><div class="co-gauge"><i class="co-zone"></i><i class="co-needle"></i></div><footer><ol><li></li><li></li><li></li></ol><button type="button">Vent</button></footer>`);
                const zone = el.querySelector(".co-zone"), needle = el.querySelector(".co-needle"), dots = [...el.querySelectorAll("li")];
                const wide = 0.26;
                let from = 0, got = 0, period = 2100, born = performance.now();
                const move = () => { from = 0.05 + Math.random() * (0.9 - wide); zone.style.left = from * 100 + "%"; zone.style.width = wide * 100 + "%"; };
                const where = () => { const k = ((performance.now() - born) % period) / period; return k < 0.5 ? k * 2 : 2 - k * 2; };
                move();
                t.tick = setInterval(() => { needle.style.left = where() * 100 + "%"; }, 30);
                press(el.querySelector("button"), () => {
                    if (t.done) return;
                    const x = where();
                    needle.style.left = x * 100 + "%";
                    if (x >= from - 0.025 && x <= from + wide + 0.025) {
                        dots[got++].classList.add("on");
                        blip(440 + got * 180, 0.07);
                        Sound.tone({ f: 1200, f2: 300, d: 0.25, v: 0.035, type: "sine" });
                        pixels(needle, 10);
                        if (got === 3) { kit.end(t, true); return; }
                        period -= 250;
                        born = performance.now();
                        move();
                    } else {
                        if (got) dots[--got].classList.remove("on");
                        buzz();
                        U.restart(el, "co-no");
                    }
                });
                t.el = el;
            },
            finish(t) { tidy(t); },
            fail() { crash(); FX.shake(12, 400); wipe(shuffle(kit.looseCells()).slice(0, 2)); }
        },
        // The Short Grid: nine lamps. A switch flips itself and the ones beside it. Light them all.
        lamps: {
            begin(t, i) {
                const el = panel("co-lamps", i.name, `<small>Light All Nine</small><div>${Array.from({ length: 9 }, (_, k) => `<button type="button" aria-label="Lamp ${k + 1}"></button>`).join("")}</div>`);
                const lamps = [...el.querySelectorAll("button")], lit = Array(9).fill(true);
                const flip = (k: number) => { const r = Math.floor(k / 3), c = k % 3; [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => { if (y >= 0 && y < 3 && x >= 0 && x < 3) lit[y * 3 + x] = !lit[y * 3 + x]; }); };
                const show = () => lamps.forEach((b, k) => { b.classList.toggle("on", lit[k]); b.setAttribute("aria-pressed", lit[k]); });
                shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, kit.level() >= 3 ? 3 : 2).forEach(flip);
                show();
                lamps.forEach((b, k) => press(b, () => {
                    if (t.won) return;
                    flip(k);
                    show();
                    blip(330 + lit.filter(Boolean).length * 55);
                    if (lit.every(Boolean)) { t.won = true; el.classList.add("won"); t.timers = [setTimeout(() => kit.end(t, true), 380)]; }
                }));
                t.el = el;
            },
            finish(t) { tidy(t); },
            fail() {                                                    // it shorts across the word you're on
                const loose = looseSet(), e = kit.currentEntry();
                crash();
                wipe((e ? looseIn(Game.cellsOf(e), loose) : []).slice(0, 4));
            }
        },
        // Overclock: the core is climbing. Hammer the coolant until it reads cold.
        overclock: {
            begin(t, i) {
                const el = panel("co-core", i.name, `<small>Hammer The Coolant</small><div class="co-temp"><i></i></div><button type="button">Cool</button>`);
                const fill = el.querySelector(".co-temp i"), button = el.querySelector("button");
                let heat = 0.58, last = performance.now();
                const show = () => { fill.style.height = Math.round(heat * 100) + "%"; el.classList.toggle("hot", heat > 0.8); };
                show();
                t.tick = setInterval(() => {
                    const now = performance.now();
                    heat += Math.min(200, now - last) * 0.000085;
                    last = now;
                    show();
                    if (heat >= 1) kit.end(t, false);
                }, 60);
                press(button, () => {
                    if (t.done) return;
                    heat -= 0.075;
                    Sound.tone({ f: 900 - heat * 600, f2: 300, d: 0.09, v: 0.05, type: "sine" });
                    U.restart(button, "co-hit");
                    pixels(button, 4);
                    if (heat <= 0.04) { heat = 0; show(); kit.end(t, true); } else show();
                });
                t.el = el;
            },
            finish(t) { tidy(t); },
            fail() { crash(); FX.shake(14, 450); wipe(shuffle(kit.looseCells()).slice(0, 3)); }
        },
        // Crossed Wires: every plug is in the wrong socket. Tap two plugs to swap them.
        rewire: {
            begin(t, i) {
                let at;
                do at = shuffle([0, 1, 2, 3]); while (at.some((p, k) => p === k));
                const el = panel("co-wires", i.name, `<small>Swap Plugs To Match</small><div class="co-sockets">${PLUGS.map(([c, s]) => `<span style="--wire:${c}">${s}</span>`).join("")}</div><div class="co-plugs">${at.map((_, k) => `<button type="button" aria-label="Plug ${k + 1}"></button>`).join("")}</div>`);
                const plugs = [...el.querySelectorAll(".co-plugs button")];
                let held: number = null;
                const show = () => plugs.forEach((b, k) => {
                    const [c, s] = PLUGS[at[k]];
                    b.style.setProperty("--wire", c);
                    b.textContent = s;
                    b.classList.toggle("set", at[k] === k);
                    b.classList.toggle("held", held === k);
                });
                show();
                plugs.forEach((b, k) => press(b, () => {
                    if (t.won) return;
                    if (held === null) { held = k; blip(392); show(); return; }
                    if (held !== k) { [at[held], at[k]] = [at[k], at[held]]; blip(523 + at.filter((p, n) => p === n).length * 110, 0.06); pixels(b, 6); }
                    held = null;
                    show();
                    if (at.every((p, n) => p === n)) { t.won = true; el.classList.add("won"); t.timers = [setTimeout(() => kit.end(t, true), 380)]; }
                }));
                t.el = el;
            },
            finish(t) { tidy(t); },
            fail() { crash(); wipe(shuffle(kit.looseCells()).slice(0, 2)); }
        }
    };

    // ---- the spells: what each aims at, and what it does when it lands ----
    // the squares you've typed in, newest last (what a Rollback takes back)
    let history = [];
    for (const when of ["puzzle", "resume"]) Bus.on(when, () => { history = []; });
    Bus.on("type", ({ row, col, letter }) => {
        if (!letter) return;
        history = history.filter(([r, c]) => r !== row || c !== col);
        history.push([row, col]);
        if (history.length > 40) history.shift();
    });
    // a letter slides in from where it came from
    const glide = (to, from, ms = 600) => {
        const el = kit.cellAt(...to), was = kit.cellAt(...from);
        if (!el || !was || still()) return;
        const a = U.center(was), b = U.center(el);
        el.animate([{ translate: `${(a.x - b.x) / U.zoom()}px ${(a.y - b.y) / U.zoom()}px`, zIndex: 6 }, { translate: "0 0", zIndex: 6 }], { duration: ms, easing: "steps(6)" });
    };
    const flicker = (cell, ms = 700) => {
        const el = kit.cellAt(...cell), ltr = el && el.querySelector(".ltr");
        if (!el || still()) return;
        el.animate([{ boxShadow: "inset 0 0 0 4px #23f0ff", filter: "hue-rotate(0deg)" }, { boxShadow: "inset 0 0 0 4px #ff2a4d", filter: "hue-rotate(200deg)" }, { boxShadow: "inset 0 0 0 0 #23f0ff", filter: "none" }], { duration: ms, easing: "steps(7)" });
        if (ltr) ltr.animate([{ transform: "translateX(-22%) skewX(24deg)" }, { transform: "translateX(18%) skewX(-18deg)" }, { transform: "none" }], { duration: ms * 0.7, easing: "steps(5)" });
    };
    // bright scan bands that run across whole rows
    function bands(rows: unknown[]) {
        const boxes = rows.map(r => { const a = kit.cellAt(r, 0), z = kit.cellAt(r, g().puzzle.size - 1); return a && z ? { left: a.getBoundingClientRect().left, right: z.getBoundingClientRect().right, box: a.getBoundingClientRect() } : null; }).filter(Boolean);
        if (!boxes.length || still() || !Spells.kit) return;
        Spells.kit.add({ life: 0.9, draw(ctx: CanvasRenderingContext2D, k: number) {
            const q = Math.min(1, k / 0.55), fade = k > 0.55 ? (1 - k) / 0.45 : 1;
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = fade;
            boxes.forEach((b, n) => {
                const w = (b.right - b.left) * q, x = n % 2 ? b.right - w : b.left;
                for (let y = b.box.top + 3; y < b.box.bottom - 2; y += 7) { ctx.fillStyle = (y / 7 | 0) % 2 ? "rgba(35,240,255,.75)" : "rgba(255,42,77,.6)"; ctx.fillRect(x, y, w, 3); }
                ctx.fillStyle = "#fff"; ctx.fillRect(n % 2 ? x : x + w - 4, b.box.top, 4, b.box.height);
            });
        } });
    }
    const spells = {
        // Rollback: the machine undoes the last letters you typed
        rollback: {
            min: 2,
            aim() { const loose = looseSet(); return looseIn(history, loose).slice(-(kit.level() >= 3 ? 5 : 4)).reverse(); },
            land(targets) {
                const cs = looseIn(targets, looseSet());
                if (!cs.length) return;
                cs.forEach((c, n: number) => Sound.tone({ t: n * 0.13, f: 880 - n * 120, f2: 1100 - n * 120, d: 0.1, v: 0.06, type: "triangle" }));
                cs.forEach((c, n: number) => setTimeout(() => {
                    const el = kit.cellAt(...c);
                    if (!el || !g().letters[c[0]][c[1]]) return;
                    flicker(c, 420);
                    wipe([c]);
                }, still() ? 0 : n * 130));
            }
        },
        // Pixel Sort: a word's letters fall into alphabetical order
        pixsort: {
            min: 3,
            aim() {
                const loose = looseSet();
                const unsorted = cs => { const was = cs.map(([r, c]) => g().letters[r][c]); return was.join("") !== [...was].sort().join(""); };
                return words().map(cs => looseIn(cs, loose)).filter(cs => cs.length >= 3 && unsorted(cs)).sort((a, b) => b.length - a.length)[0] || [];
            },
            land(targets) {
                const cs = looseIn(targets, looseSet());
                if (cs.length < 2) return;
                const was = cs.map(([r, c]) => g().letters[r][c]);
                const order = was.map((ch, n) => n).sort((a: number, b) => was[a].localeCompare(was[b]));
                order.forEach((from, n: number) => note(262 * Math.pow(2, n * 3 / 12), 0.16, 0.055, n * 0.09, "triangle"));
                settle(cs.map(([r, c], n: number) => [r, c, was[order[n]]]).filter(([, , ch], n: number) => ch !== was[n]));
                cs.forEach((to, n: number) => glide(to, cs[order[n]], 650));
            }
        },
        // Copy-Paste: one of your words gets pasted over another
        paste: {
            min: 2,
            aim() {
                const loose = looseSet(), list = words();
                let best = [];
                for (const source of list) {
                    if (source.filter(([r, c]) => g().letters[r][c]).length < 3) continue;
                    for (const into of list) {
                        if (into === source) continue;
                        const hit = [], chars = [], from = [];
                        into.forEach(([r, c], n: number) => {
                            const s = source[n];
                            if (!s || !loose.has(key(r, c))) return;
                            const ch = g().letters[s[0]][s[1]];
                            if (ch && ch !== g().letters[r][c] && ch !== g().puzzle.solution[r][c]) { hit.push([r, c]); chars.push(ch); from.push(s); }
                        });
                        const worth = hit.length + Math.random() * 0.5;
                        if (hit.length >= 2 && (!best.length || worth > (best as any).worth)) { best = hit.slice(0, 4); Object.assign(best, { chars, from, worth }); }
                    }
                }
                return best;
            },
            land(targets) {
                const loose = looseSet();
                const sets = targets.map(([r, c], n: number) => [r, c, targets.chars[n], n]).filter(([r, c]) => loose.has(key(r, c)));
                if (!sets.length) return;
                blip(660, 0.08); blip(660, 0.08, 0.14);
                settle(sets.map(([r, c, ch]) => [r, c, ch]));
                sets.forEach(([r, c, , n]) => { flicker(targets.from[n], 500); glide([r, c], targets.from[n], 700); flicker([r, c], 900); });
            }
        },
        // Interlace: every other line of the picture drops out
        interlace: {
            min: 2,
            aim() {
                const loose = kit.looseCells();
                const odd = [0, 1].map(k => loose.filter(([r, c]) => r % 2 === k && (c + (r >> 1)) % 2 === 0));
                const pick = odd[0].length >= odd[1].length ? odd[0] : odd[1];
                return shuffle(pick).slice(0, kit.level() >= 3 ? 6 : 5);
            },
            land(targets) {
                const rows = [...new Set(targets.map(([r]) => r))];
                [0, 0.08, 0.16, 0.24].forEach((t, n) => Sound.tone({ t, f: 1500 - n * 320, f2: 200, d: 0.12, v: 0.05, type: "sine" }));
                Sound.tone({ t: 0.3, f: 70, f2: 45, d: 0.4, v: 0.13, type: "sine" });
                bands(rows);
                wipe(looseIn(targets, looseSet()));
            }
        }
    };

    // ---- the seep: a key sticks, and a letter types itself again into the square after it ----
    const seeps = {
        stutter() {
            const p = g().puzzle, loose = kit.looseCells();
            const empty = new Set(kit.emptyCells().filter(([r, c]) => !kit.blockAt(r, c)).map(([r, c]) => key(r, c)));
            const pairs = loose.flatMap(([r, c]) => [[r, c + 1], [r + 1, c]].filter(([y, x]) => empty.has(key(y, x)) && p.solution[y][x] !== g().letters[r][c]).map(to => [[r, c], to]));
            if (!pairs.length) {                                    // a full page: it types over the next letter instead
                const mine = new Set(loose.map(([r, c]) => key(r, c)));
                pairs.push(...loose.flatMap(([r, c]) => [[r, c + 1], [r + 1, c]].filter(([y, x]) => mine.has(key(y, x)) && ![g().letters[y][x], p.solution[y][x]].includes(g().letters[r][c])).map(to => [[r, c], to])));
            }
            if (!pairs.length) return false;
            const [from, to] = U.pick(pairs);
            settle([[to[0], to[1], g().letters[from[0]][from[1]]]]);
            glide(to, from, 380);
            flicker(to);
            kit.note("A key stuck: a letter typed itself twice", "bad");
            return [to];
        }
    };

    // ---- the omen: a task window. End the process that's eating the processor; the readings keep jumping ----
    const PROCS = ["bzzt.exe", "lag.sys", "crash.dll", "zap.bat", "virus.tmp", "surge.exe"];
    function omen(el, p, done) {
        el.classList.add("co-task");
        el.style.left = U.rand(34, 66).toFixed(0) + "%";
        el.style.top = U.rand(26, 74).toFixed(0) + "%";
        const names = shuffle(PROCS).slice(0, 3);
        el.innerHTML = `<span class="co-title">End The Hog${p.need > 1 ? ` <b>×${p.need}</b>` : ""}</span>${names.map(() => `<span class="co-proc" role="button" tabindex="0"><em></em><b></b></span>`).join("")}<i class="co-time"></i>`;
        const rows = [...el.querySelectorAll(".co-proc")];
        let hog = -1, need = p.need;
        const roll = (move: boolean) => {
            if (move) hog = (hog + 1 + Math.floor(Math.random() * 2) + 3) % 3;
            rows.forEach((row, k) => {
                const load = k === hog ? Math.floor(U.rand(88, 100)) : Math.floor(U.rand(8, 47));
                row.querySelector("em").textContent = names[k];
                row.querySelector("b").textContent = load + "%";
                row.style.setProperty("--load", load + "%");
            });
        };
        hog = Math.floor(Math.random() * 3);
        roll(false);
        let beats = 0;
        const timer = setInterval(() => {
            if (!el.isConnected) { clearInterval(timer); return; }
            roll(++beats % 3 === 0);
        }, 520);
        rows.forEach((row, k) => {
            const pick = () => {
                if (k === hog) {
                    blip(700, 0.08);
                    pixels(row, 10);
                    if (--need <= 0) { clearInterval(timer); done(); return; }
                    el.querySelector(".co-title b").textContent = "×" + need;
                    roll(true);
                } else {
                    buzz();
                    U.restart(el, "co-no");
                    roll(true);
                }
            };
            row.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); pick(); });
            row.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); pick(); } });
        });
        el.addEventListener("click", e => e.stopPropagation());
        el.addEventListener("contextmenu", e => e.preventDefault());
        p.undo = () => clearInterval(timer);
    }

    return { kinds, spells, seeps, omens: { endtask: omen } };
});
}
