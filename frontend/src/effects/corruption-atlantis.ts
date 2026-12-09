// Atlantis's corruption level. Its tricks, spells and seep are all its own:
//   - tricks: search the dark with a diving lamp, count a school of fish, ease an eel off your letter without yanking,
//     find the starfish that isn't one, hold a valve until the needle sits in the green
//   - spells: stopped by drawing a ring around the omen
//   - seep: an eddy carries a letter to the far side of the board
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionAtlantis() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r: number, c: number) => r + "," + c;
    const shuffle = (list: any[]): any[] => [...list].sort(() => Math.random() - 0.5);
    const note = (f: number, d = 0.18, v = 0.05, t = 0, type = "sine", f2?: number) => Sound.tone({ t, f, f2, d, v, type });
    // press, drag and let go, with the pointer held on the element
    type Moves = { down?: (e: PointerEvent) => void; move?: (e: PointerEvent) => void; up?: (e: PointerEvent) => void };
    function grip(el: HTMLElement, { down, move, up }: Moves) {
        let held = false;
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            held = true;
            try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
            if (down) down(e);
        });
        el.addEventListener("pointermove", e => { if (held && move) move(e); });
        const done = (e: PointerEvent) => { if (!held) return; held = false; if (up) up(e); };
        el.addEventListener("pointerup", done);
        el.addEventListener("pointercancel", done);
        el.addEventListener("click", e => e.stopPropagation());
        el.addEventListener("contextmenu", e => e.preventDefault());
    }
    const enter = (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && !e.repeat;
    function settle(sets) {
        if (!sets.length) return;
        const before = kit.snapshot();
        Game.setLetters(sets);
        Game.markBossChanges(before);
    }
    const foam = (el: Element, n = 10) => { if (!el) return; const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#bfe8ff", "#ffffff", "#5fd0e8"], shape: "bubble", speed: [40, 170], gravity: -90, life: [0.5, 1], size: [2, 5] }); };
    // take letters away, marked like a boss's hit
    function wipe(cells) {
        const hit = cells.filter(([r, c]) => g().letters[r][c] && !Game.isLocked(r, c));
        if (!hit.length) return;
        settle(hit.map(([r, c]) => [r, c, ""]));
        for (const [r, c] of hit) foam(kit.cellAt(r, c));
    }
    const looseSet = () => new Set(kit.looseCells().map(([r, c]) => key(r, c)));
    const looseIn = (cells, loose) => cells.filter(([r, c]) => loose.has(key(r, c)));
    // a trick that holds one of your letters: it comes back when the trick is over, unless it was lost
    function borrow(t) {
        const [r, c] = U.pick(kit.looseCells()), letter = g().letters[r][c], cell = kit.cellAt(r, c);
        Game.setLetters([[r, c, ""]]);
        cell.classList.add("ca-home");
        Object.assign(t, { r, c, letter, cell });
    }
    function giveBack(t) {
        if (t.cell) t.cell.classList.remove("ca-home");
        if (g().letters && !g().letters[t.r][t.c]) Game.setLetters([[t.r, t.c, t.letter]]);
    }
    const holds = {
        can: () => kit.looseCells().length > 0,
        fail(t) { if (g().letters[t.r][t.c] === t.letter) wipe([[t.r, t.c]]); },
        typed(t, row, col, letter) {                                    // typed over its square: right letter, trick beaten
            if (row !== t.r || col !== t.c) return;
            if (letter === t.letter) kit.end(t, true); else kit.dismiss(t);
        }
    };
    const robs = () => wipe(shuffle(kit.looseCells()).slice(0, 2));

    // ---- the pictures ----
    const PEARL = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 30Q6 46 24 45Q42 46 44 30Q24 40 4 30Z" fill="#b58ad0" stroke="#3a1e52" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 36L14 41M24 38V44M38 36L34 41" stroke="#3a1e52" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="24" cy="21" r="17" fill="#f6fbff" stroke="#4a7a98" stroke-width="2.4"/><path d="M13 18Q15 9 24 8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M36 26Q32 34 24 35" fill="none" stroke="#a8d4ec" stroke-width="3" stroke-linecap="round"/></svg>`;
    const FISH = `<svg viewBox="0 0 56 34" aria-hidden="true"><path d="M16 17L2 4Q7 17 2 30Z" fill="#ff9a3d" stroke="#5a2a04" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 17Q22 2 38 4Q50 8 54 17Q50 26 38 30Q22 32 12 17Z" fill="#ffb347" stroke="#5a2a04" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M26 5Q21 17 26 29M36 5Q32 17 36 29" fill="none" stroke="#fff3d6" stroke-width="3.2"/><circle cx="45" cy="14" r="3.6" fill="#fff"/><circle cx="46" cy="14" r="2" fill="#12202c"/><path d="M50 21Q47 23 44 22" fill="none" stroke="#5a2a04" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const EEL = `<svg viewBox="0 0 60 150" preserveAspectRatio="none" aria-hidden="true"><path d="M30 2C8 22 52 46 30 70C10 92 46 108 30 124" fill="none" stroke="#1f3a1a" stroke-width="26" stroke-linecap="round"/><path d="M30 2C8 22 52 46 30 70C10 92 46 108 30 124" fill="none" stroke="#7a9a2e" stroke-width="18" stroke-linecap="round"/><path d="M30 8C14 24 48 48 28 70C14 90 42 106 30 120" fill="none" stroke="#d8e86a" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"/></svg>`;
    const EELHEAD = `<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M14 2Q32 -4 50 2Q62 18 54 36Q46 50 32 50Q18 50 10 36Q2 18 14 2Z" fill="#7a9a2e" stroke="#1f3a1a" stroke-width="3" stroke-linejoin="round"/><circle cx="21" cy="17" r="7" fill="#ffe45a" stroke="#1f3a1a" stroke-width="2"/><circle cx="43" cy="17" r="7" fill="#ffe45a" stroke="#1f3a1a" stroke-width="2"/><path d="M21 13V21M43 13V21" stroke="#12200c" stroke-width="3" stroke-linecap="round"/>
        <path d="M16 33Q32 44 48 33" fill="#3a1408" stroke="#1f3a1a" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 34L23 40L26 36M38 36L41 40L44 34" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg>`;
    const STAR = (odd: boolean) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3Q28 12 31 17Q38 17 46 20Q40 26 36 30Q38 37 38 45Q30 42 24 38Q18 42 10 45Q10 37 12 30Q8 26 2 20Q10 17 17 17Q20 12 24 3Z" fill="#ff7a59" stroke="#6a1e0c" stroke-width="2.4" stroke-linejoin="round"/>
        <g fill="#ffd2b0"><circle cx="24" cy="11" r="1.8"/><circle cx="38" cy="21" r="1.8"/><circle cx="10" cy="21" r="1.8"/><circle cx="33" cy="39" r="1.8"/><circle cx="15" cy="39" r="1.8"/></g><circle cx="19" cy="24" r="3.4" fill="#fff"/><circle cx="29" cy="24" r="3.4" fill="#fff"/>
        ${odd ? '<path d="M17 24H22M27 24H32" stroke="#2a0c04" stroke-width="2.4" stroke-linecap="round"/><path d="M19 31H29" stroke="#2a0c04" stroke-width="2.2" stroke-linecap="round"/>' : '<circle cx="19" cy="24" r="1.9" fill="#2a0c04"/><circle cx="29" cy="24" r="1.9" fill="#2a0c04"/><path d="M19 30Q24 34 29 30" fill="none" stroke="#2a0c04" stroke-width="2.2" stroke-linecap="round"/>'}</svg>`;
    const DIAL = `<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M8 62A52 52 0 0 1 112 62Z" fill="#e8d8a8" stroke="#6a4a0c" stroke-width="5" stroke-linejoin="round"/><path d="M18 62A42 42 0 0 1 102 62" fill="none" stroke="#9a7a3a" stroke-width="2" stroke-dasharray="2 9"/><path class="ca-green" d="" fill="none" stroke="#2fae6a" stroke-width="11"/>
        <g class="ca-needle"><path d="M60 62L18 62" stroke="#a81e12" stroke-width="4.5" stroke-linecap="round"/></g><circle cx="60" cy="62" r="7" fill="#c79a2e" stroke="#4a3204" stroke-width="2.5"/></svg>`;

    // an arc of the dial between two readings (0 to 100)
    const arc = (from: number, to: number) => {
        const at = (v: number) => { const a = Math.PI * (1 - v / 100); return `${(60 + 42 * Math.cos(a)).toFixed(1)} ${(62 - 42 * Math.sin(a)).toFixed(1)}`; };
        return `M${at(from)}A42 42 0 0 1 ${at(to)}`;
    };

    const kinds = {
        // The Midnight Zone: the board goes black and a pearl holding your letter is lost in it. Sweep the lamp to find
        // it, and let go on it.
        lantern: {
            ...holds,
            begin(t, i) {
                borrow(t);
                const el = U.el("button", { type: "button", class: "rw-piece ca-abyss", "aria-label": `${i.name}: sweep the lamp to find the pearl with your ${t.letter}, then let go on it`, html: `<span class="ca-pearl">${PEARL}<b>${t.letter}</b></span><span class="ca-dark"></span><small>Find your ${t.letter}</small>` });
                kit.layer().appendChild(el);
                const pearl = el.querySelector(".ca-pearl"), dark = el.querySelector(".ca-dark");
                const spot = { x: 0.14 + Math.random() * 0.72, y: 0.2 + Math.random() * 0.62 };
                pearl.style.left = spot.x * 100 + "%";
                pearl.style.top = spot.y * 100 + "%";
                let near = false;
                const light = e => {
                    const b = el.getBoundingClientRect(), z = U.zoom();
                    dark.style.transform = `translate(${(e.clientX - b.left - b.width / 2) / z}px, ${(e.clientY - b.top - b.height / 2) / z}px)`;
                    const on = Math.hypot(e.clientX - b.left - spot.x * b.width, e.clientY - b.top - spot.y * b.height) < Math.max(24 * z, b.width * 0.1);
                    if (on && !near) note(1568, 0.5, 0.05, 0, "sine", 1760);
                    near = on;
                    el.classList.toggle("near", on);
                };
                grip(el, {
                    down: light, move: light,
                    up: e => { light(e); if (near) { foam(pearl, 16); kit.end(t, true); } }
                });
                el.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); kit.end(t, true); } });
                note(58, 0.9, 0.09, 0, "sine", 44);
                t.el = el;
            },
            finish(t) { if (t.el) t.el.remove(); giveBack(t); }
        },
        // The Passing School: fish dart past. Say how many there were.
        school: {
            begin(t, i) {
                const many = 4 + Math.floor(Math.random() * (kit.level() >= 3 ? 5 : 3));
                const el = U.el("div", { class: "rw-piece ca-count", role: "group", "aria-label": i.name, html: `<p aria-live="polite">Count the Fish</p><div class="ca-tank"></div><div class="ca-answers"></div>` });
                kit.layer().appendChild(el);
                const tank = el.querySelector(".ca-tank"), answers = el.querySelector(".ca-answers"), head = el.querySelector("p");
                const lanes = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
                for (let n = 0; n < many; n++) {
                    const fish = U.el("span", { class: "ca-fish" + (n % 3 === 1 ? " back" : ""), html: FISH });
                    fish.style.top = 4 + (lanes[n] % 4) * 22 + "%";
                    fish.style.setProperty("--d", (n * 0.34 + Math.random() * 0.15).toFixed(2) + "s");
                    tank.appendChild(fish);
                }
                const low = many - Math.floor(Math.random() * 3);
                t.timers = [0, 0.34, 0.68].map((s, n) => setTimeout(() => note(640 + n * 120, 0.09, 0.04, 0, "sine", 900 + n * 120), s * 1000));
                t.timers.push(setTimeout(() => {
                    head.textContent = "How Many?";
                    tank.innerHTML = "";
                    el.classList.add("asking");
                    for (let n = low; n < low + 3; n++) {
                        const b = U.el("button", { type: "button", html: String(n), "aria-label": `${n} fish` });
                        answers.appendChild(b);
                        b.addEventListener("click", e => { e.stopPropagation(); kit.end(t, n === many); });
                    }
                }, 900 + many * 340 + 1200));
                Object.assign(t, { el, many });
            },
            finish(t) { (t.timers || []).forEach(clearTimeout); if (t.el) t.el.remove(); },
            fail: robs
        },
        // The Moray: it has your letter in its jaws. Ease it down off the board; yank and it snaps straight back.
        eel: {
            ...holds,
            begin(t, i) {
                borrow(t);
                const el = U.el("div", { class: "rw-piece ca-moray", html: `<span class="ca-body">${EEL}</span><button type="button" class="ca-head" aria-label="${i.name}: drag it down slowly to take your ${t.letter} back">${EELHEAD}<b>${t.letter}</b><small>Ease it down</small></button>` });
                kit.layer().appendChild(el);
                const head = el.querySelector(".ca-head"), body = el.querySelector(".ca-body");
                const need = 120;
                let from = 0, last = 0, at = 0, pulled = 0, snapped = false;
                const draw = () => {
                    head.style.transform = `translateY(${pulled}px)`;
                    body.style.transform = `scaleY(${(1 + pulled / 90).toFixed(3)})`;
                };
                const back = () => { pulled = 0; draw(); };
                grip(head, {
                    down: e => { from = last = e.clientY; at = performance.now(); snapped = false; note(150, 0.2, 0.06, 0, "triangle", 120); },
                    move: e => {
                        if (snapped) return;
                        const now = performance.now(), z = U.zoom(), speed = (e.clientY - last) / z / Math.max(16, now - at);
                        last = e.clientY; at = now;
                        if (speed > 0.55) {                                      // too sharp a tug
                            snapped = true;
                            back();
                            U.restart(el, "snap");
                            note(520, 0.12, 0.08, 0, "triangle", 110);
                            kit.note("Too hard! It snapped back", "bad");
                            return;
                        }
                        pulled = U.clamp((e.clientY - from) / z, 0, need);
                        draw();
                        if (pulled >= need) { foam(head, 14); note(300, 0.2, 0.07, 0, "sine", 900); kit.end(t, true); }
                    },
                    up: back
                });
                head.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); kit.end(t, true); } });
                note(92, 0.5, 0.08, 0, "triangle", 130);
                t.el = el;
            },
            finish(t) { if (t.el) t.el.remove(); giveBack(t); }
        },
        // The False Star: one of the starfish is an imposter wearing the wrong face. Tap it.
        mimic: {
            begin(t, i) {
                const many = kit.level() >= 3 ? 12 : 9, odd = Math.floor(Math.random() * many);
                const el = U.el("div", { class: "rw-piece ca-reef", role: "group", "aria-label": i.name, html: `<p>Find the Faker</p><div>${Array.from({ length: many }, (_, n) => `<button type="button" aria-label="Starfish ${n + 1}${n === odd ? ", eyes narrowed" : ""}" style="--d:${(Math.random() * -2).toFixed(2)}s">${STAR(n === odd)}</button>`).join("")}</div>` });
                kit.layer().appendChild(el);
                let picked = false;
                el.querySelectorAll("button").forEach((b, n) => b.addEventListener("click", e => {
                    e.stopPropagation();
                    if (picked) return;
                    picked = true;
                    b.classList.add(n === odd ? "right" : "wrong");
                    note(n === odd ? 880 : 196, 0.35, 0.07, 0, n === odd ? "sine" : "triangle", n === odd ? 1320 : 98);
                    t.timer = setTimeout(() => kit.end(t, n === odd), 420);
                }));
                note(523, 0.16, 0.04); note(494, 0.16, 0.04, 0.12); note(587, 0.2, 0.04, 0.24);
                Object.assign(t, { el, odd });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail: robs
        },
        // The Air Valve: the diving bell is losing air. Hold the wheel to fill it, and let go while the needle is in
        // the green. Twice.
        airlock: {
            begin(t, i) {
                const el = U.el("div", { class: "rw-piece ca-bell", html: `<p aria-live="polite">Hold, Then Let Go in the Green</p>${DIAL}<button type="button" class="ca-wheel" aria-label="${i.name}: hold to let air in, release while the needle is in the green"><span></span><small>Hold</small></button><i class="ca-pips"><i></i><i></i></i>` });
                kit.layer().appendChild(el);
                const wheel = el.querySelector(".ca-wheel"), needle = el.querySelector(".ca-needle"), green = el.querySelector(".ca-green"), pips = [...el.querySelectorAll(".ca-pips i")];
                let value = 8, open = false, done = 0, turned = 0, low = 0, high = 0;
                const band = () => { low = done ? 30 + Math.random() * 12 : 60 + Math.random() * 12; high = low + (kit.level() >= 3 ? 17 : 21); green.setAttribute("d", arc(low, high)); };
                const draw = () => {
                    needle.style.transform = `rotate(${(value * 1.8).toFixed(1)}deg)`;
                    el.classList.toggle("ready", value >= low && value <= high);
                };
                const start = () => { if (open) return; open = true; el.classList.add("filling"); note(180, 0.2, 0.05, 0, "triangle", 260); };
                const stop = () => {
                    if (!open) return;
                    open = false;
                    el.classList.remove("filling");
                    if (value < low || value > high) { note(150, 0.2, 0.05, 0, "triangle", 100); return; }
                    pips[done].classList.add("on");
                    note(660 + done * 330, 0.3, 0.07);
                    if (++done === 2) { kit.end(t, true); return; }
                    band();
                    draw();
                };
                t.timer = setInterval(() => {
                    value = U.clamp(value + (open ? 2.1 : -1.1), 0, 100);
                    if (open) { turned += 14; wheel.firstElementChild.style.transform = `rotate(${turned}deg)`; }
                    draw();
                }, 50);
                grip(wheel, { down: start, up: stop });
                wheel.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); start(); } });
                wheel.addEventListener("keyup", stop);
                band();
                draw();
                note(700, 0.6, 0.035, 0, "triangle", 300);
                t.el = el;
            },
            finish(t) { clearInterval(t.timer); if (t.el) t.el.remove(); },
            fail: robs
        }
    };

    // ---- the spells: what each aims at, and what it does when it lands ----
    const VOWELS = "AEIOU";
    // letters that look alike through rough water
    const LOOKS = { A: "V", B: "R", C: "G", D: "O", E: "F", F: "E", G: "C", H: "N", I: "L", J: "I", K: "X", L: "I", M: "W", N: "H", O: "Q", P: "R", Q: "O", R: "P", S: "Z", T: "Y", U: "V", V: "U", W: "M", X: "K", Y: "T", Z: "S" };
    const spells = {
        // The Crushing Deep: letters round the outside of the board give way first
        crush: {
            min: 2,
            aim() {
                const last = g().puzzle.size - 1;
                return shuffle(kit.looseCells().filter(([r, c]) => r === 0 || c === 0 || r === last || c === last)).slice(0, kit.level() >= 3 ? 5 : 4);
            },
            land(targets) {
                note(70, 0.7, 0.1, 0, "sine", 35); note(140, 0.25, 0.07, 0.05, "triangle", 60);
                for (const [r, c] of targets) { const el = kit.cellAt(r, c); if (el && !still()) el.animate([{ scale: "1" }, { scale: ".6" }, { scale: "1" }], { duration: 420 }); }
                wipe(targets);
            }
        },
        // Salt Sting: your vowels dissolve
        salt: {
            min: 2,
            aim: () => shuffle(kit.looseCells().filter(([r, c]) => VOWELS.includes(g().letters[r][c]))).slice(0, kit.level() >= 3 ? 5 : 3),
            land(targets) {                                              // a fizz
                for (let n = 0; n < 7; n++) note(1200 + Math.random() * 900, 0.05, 0.035, n * 0.05, "triangle");
                wipe(targets);
            }
        },
        // Refraction: letters bend into the ones they look like
        refract: {
            min: 1,
            aim: () => shuffle(kit.looseCells()).slice(0, kit.level() >= 3 ? 4 : 3),
            land(targets) {
                const cs = looseIn(targets, looseSet());
                note(880, 0.5, 0.045, 0, "sine", 660); note(886, 0.5, 0.045, 0, "sine", 1100);
                settle(cs.map(([r, c]) => [r, c, LOOKS[g().letters[r][c]]]));
                if (!still()) for (const [r, c] of cs) { const el = kit.cellAt(r, c); if (el) el.animate([{ translate: "-12% 0", opacity: 0.4 }, { translate: "10% 0" }, { translate: "-6% 0" }, { translate: "0 0", opacity: 1 }], { duration: 560 }); }
            }
        },
        // Buoyancy: the letters in your two lowest columns of writing float to the top of them
        buoy: {
            min: 2,
            aim() {
                const loose = kit.looseCells(), columns = new Map();
                for (const [r, c] of loose) columns.set(c, [...(columns.get(c) || []), [r, c]]);
                const sinkable = [...columns.values()].filter(cs => floats(cs).length).sort((a, b) => b.length - a.length);
                return sinkable.slice(0, 2).flat();
            },
            land(targets) {
                const loose = looseSet(), columns = new Map(), sets = [];
                for (const [r, c] of looseIn(targets, loose)) columns.set(c, [...(columns.get(c) || []), [r, c]]);
                for (const cs of columns.values()) sets.push(...floats(cs));
                [392, 494, 587, 784].forEach((f, n) => note(f, 0.14, 0.05, n * 0.07, "sine", f * 1.3));
                settle(sets);
                for (const [r, c, ch] of sets) { const el = kit.cellAt(r, c); if (ch && el && !still()) el.animate([{ translate: "0 80%", opacity: 0.2 }, { translate: "0 0", opacity: 1 }], { duration: 480, easing: "ease-out" }); }
            }
        }
    };
    // the changes that float one column's loose letters up into the empty squares above them (they stay in order, and
    // stop under a black square or a letter that can't move)
    function floats(cells) {
        const size = g().puzzle.size, c = cells[0][1], mine = new Set<number>(cells.map(([r]) => r)), column = Array.from({ length: size }, (_, r) => g().letters[r][c]), sets = [];
        const open = r => g().puzzle.solution[r][c] !== "." && !column[r] && !Game.isLocked(r, c);
        for (const r of [...mine].sort((a, b) => a - b)) {
            let y = r;
            while (y > 0 && open(y - 1)) y--;
            if (y === r) continue;
            column[y] = column[r];
            column[r] = "";
        }
        for (let r = 0; r < size; r++) if (column[r] !== g().letters[r][c]) sets.push([r, c, column[r]]);
        return sets;
    }

    // ---- the seep: an eddy carries a letter across to the far side of the board ----
    const seeps = {
        eddy() {
            const loose = kit.looseCells();
            if (!loose.length) return false;
            const size = g().puzzle.size, empty = kit.emptyCells();
            const [r, c] = U.pick(loose), letter = g().letters[r][c], from = kit.cellAt(r, c);
            // the empty square furthest round the board's middle from where it was
            const far = empty.map(([y, x]) => ({ y, x, off: Math.hypot(y - (size - 1 - r), x - (size - 1 - c)) })).sort((a, b) => a.off - b.off)[0];
            foam(from, 10);
            if (!far) { settle([[r, c, ""]]); kit.note("A letter was swept out to sea", "bad"); return [[r, c]]; }
            settle([[far.y, far.x, letter], [r, c, ""]]);
            const to = kit.cellAt(far.y, far.x), a = U.center(from), b = U.center(to), ltr = to.querySelector(".ltr");
            const dx = (a.x - b.x) / U.zoom(), dy = (a.y - b.y) / U.zoom();
            if (ltr && !still()) ltr.animate([{ translate: `${dx}px ${dy}px`, rotate: "0deg" }, { translate: `${dx / 2 - dy / 3}px ${dy / 2 + dx / 3}px`, rotate: "360deg" }, { translate: "0 0", rotate: "720deg" }], { duration: 760, easing: "ease-in-out" });
            kit.note("An eddy carried a letter off", "bad");
            return [[r, c], [far.y, far.x]];
        }
    };

    // ---- the omen: draw a ring around it ----
    function omen(el, p, done) {
        const tip = "Draw a ring around it";
        el.querySelector("b").textContent = "";
        el.classList.add("ca-ringed");
        const halo = U.el("span", { class: "ca-halo", html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="ca-drawn" cx="50" cy="50" r="45" pathLength="100"/></svg>` });
        el.appendChild(halo);
        const drawn = halo.querySelector(".ca-drawn");
        let last = null, round = 0;
        const angle = e => { const b = el.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
        const show = () => { drawn.style.strokeDashoffset = String(100 - Math.min(100, Math.abs(round) / 5.6 * 100)); };
        const reset = () => { last = null; round = 0; show(); };
        grip(el, {
            down: e => { reset(); last = angle(e); el.classList.add("held"); note(330, 0.1, 0.05); },
            move: e => {
                if (last === null) return;
                const a = angle(e), step = Math.atan2(Math.sin(a - last), Math.cos(a - last));
                last = a;
                const quarter = Math.floor(Math.abs(round) / 1.4);
                round += step;
                if (Math.floor(Math.abs(round) / 1.4) > quarter) note(440 + Math.abs(round) * 110, 0.09, 0.045);
                show();
                if (Math.abs(round) >= 5.6) { last = null; foam(el, 16); done(); }
            },
            up: () => {
                if (!el.isConnected) return;
                el.classList.remove("held");
                if (Math.abs(round) < 1) { U.restart(el, "nudge"); kit.note(tip, "bad"); }
                reset();
            }
        });
        el.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); done(); } });
        show();
    }

    return { kinds, spells, seeps, omens: { ring: omen } };
});
}
