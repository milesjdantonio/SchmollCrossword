// The Celestial Rift's corruption level, beside the engine's own feather, whisper, seal, Corrupting Touch and seep:
//   - tricks: spell the angel's scrambled word, balance a heart on its scales with feathers, relight a constellation
//     star by star
//   - spells: a falling star, a false prophecy, a schism where your words cross
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionRift() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r: number, c: number) => r + "," + c;
    const shuffle = (list: any[]): any[] => [...list].sort(() => Math.random() - 0.5);
    const bell = (f: number, d = 0.5, v = 0.045, t = 0, f2?: number) => { Sound.tone({ t, f, f2, d, v, type: "sine", echo: 0.3 }); Sound.tone({ t, f: f * 2.76, d: d * 0.4, v: v * 0.35, type: "sine" }); };
    function settle(sets) {
        if (!sets.length) return;
        const before = kit.snapshot();
        Game.setLetters(sets);
        Game.markBossChanges(before);
    }
    const motes = (el: Element, n = 10) => { if (!el) return; const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#e3c8ff", "#9b6bff", "#fff6d8"], shape: "star", speed: [40, 180], gravity: 60, life: [0.5, 0.9], size: [2, 5], glow: true }); };
    // take letters away, marked like a boss's hit
    function wipe(cells) {
        const hit = cells.filter(([r, c]) => g().letters[r][c] && !Game.isLocked(r, c));
        if (!hit.length) return;
        settle(hit.map(([r, c]) => [r, c, ""]));
        for (const [r, c] of hit) motes(kit.cellAt(r, c));
    }
    const looseSet = () => new Set(kit.looseCells().map(([r, c]) => key(r, c)));
    const looseIn = (cells, loose) => cells.filter(([r, c]) => loose.has(key(r, c)));
    const words = () => [...g().puzzle.across, ...g().puzzle.down].map(e => Game.cellsOf(e));
    const wrongFor = (right: string) => String.fromCharCode(65 + (right.charCodeAt(0) - 65 + 1 + Math.floor(Math.random() * 24)) % 26);
    const robs = () => wipe(shuffle(kit.looseCells()).slice(0, 2));
    // buttons answer the press itself, and the keyboard
    function press(el: HTMLElement, fn: () => void) {
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); });
        el.addEventListener("click", e => { e.stopPropagation(); if (!e.detail) fn(); });
    }

    // ---- the pictures ----
    const FEATHERLET = `<svg viewBox="0 0 30 64" aria-hidden="true"><path d="M15 2Q29 18 26 40Q23 52 15 58Q7 52 4 40Q1 18 15 2Z" fill="#f4ecff" stroke="#4a2a7a" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 8V63" stroke="#7a52b8" stroke-width="2.2" stroke-linecap="round"/><path d="M15 22L7 16M15 32L5 26M15 42L7 37M15 22L23 16M15 32L25 26M15 42L23 37" stroke="#b394e0" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    const HEART = `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 34Q2 22 2 11Q3 2 11 2Q17 2 20 9Q23 2 29 2Q37 2 38 11Q38 22 20 34Z" fill="#c2334f" stroke="#4a0a1a" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 11Q9 7 13 7" fill="none" stroke="#ffb8c4" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    const STARLIGHT = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2Q23 16 38 20Q23 24 20 38Q17 24 2 20Q17 16 20 2Z" fill="currentColor" stroke="#2a0f5a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

    const kinds = {
        // The Scrambled Verse: the angel jumbles a holy word. Tap its letters in order to set it right.
        verse: {
            begin(t, i) {
                const word = U.pick(kit.level() >= 3 ? ["LIGHT", "MERCY", "FAITH", "GLORY", "CHOIR", "TRUTH"] : ["HYMN", "HOPE"]);
                let mixed = word;
                while (mixed === word) mixed = shuffle([...word]).join("");
                const el = U.el("div", { class: "rw-piece cx-verse", role: "group", "aria-label": i.name, html: `<p>Unscramble the Holy Word</p><ol>${[...word].map(() => "<li></li>").join("")}</ol><div>${[...mixed].map((ch, n) => `<button type="button" style="--n:${n}" aria-label="Letter ${ch}">${ch}</button>`).join("")}</div>` });
                kit.layer().appendChild(el);
                const slots = [...el.querySelectorAll("li")], tiles = [...el.querySelectorAll("button")];
                let at = 0;
                const reset = () => { at = 0; slots.forEach(s => { s.textContent = ""; }); tiles.forEach(b => { b.disabled = false; }); };
                tiles.forEach(b => press(b, () => {
                    if (b.disabled || at >= word.length) return;
                    if (b.textContent !== word[at]) { reset(); U.restart(el, "wrong"); bell(147, 0.4, 0.07, 0, 110); return; }
                    slots[at].textContent = b.textContent;
                    b.disabled = true;
                    bell([523, 587, 659, 784, 880][at++], 0.35, 0.05);
                    if (at === word.length) t.timer = setTimeout(() => kit.end(t, true), 300);
                }));
                bell(392, 0.7, 0.04); bell(370, 0.7, 0.04, 0.12);
                Object.assign(t, { el, word });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail() {                                                     // the word you're on pays
                const e = kit.currentEntry(), mine = e ? looseIn(Game.cellsOf(e), looseSet()) : [];
                wipe(mine.length ? shuffle(mine).slice(0, 2) : shuffle(kit.looseCells()).slice(0, 2));
            }
        },
        // The Weighing: the angel puts a heart on its scales. Choose feathers that weigh exactly as much.
        weigh: {
            begin(t, i) {
                const take = kit.level() >= 3 ? 3 : 2;
                const weights = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
                const heart = shuffle(weights).slice(0, take).reduce((a, b) => a + b, 0);
                const el = U.el("div", { class: "rw-piece cx-scales", role: "group", "aria-label": `${i.name}: choose ${take} feathers that add up to ${heart}`, html: `<p>${take} Feathers to Match the Heart</p>
                    <div class="cx-beam"><span class="cx-pan heart">${HEART}<b>${heart}</b></span><span class="cx-pan mine"><b>0</b></span></div><span class="cx-post"></span>
                    <div class="cx-feathers">${weights.map(w => `<button type="button" data-w="${w}" aria-pressed="false" aria-label="Feather of weight ${w}">${FEATHERLET}<b>${w}</b></button>`).join("")}</div>` });
                kit.layer().appendChild(el);
                const beam = el.querySelector(".cx-beam"), total = el.querySelector(".cx-pan.mine b"), pans = [...el.querySelectorAll(".cx-pan")];
                let chosen = [];
                const draw = () => {
                    const sum = chosen.reduce((a, b) => a + Number(b.dataset.w), 0), lean = U.clamp((sum - heart) * 2.2, -14, 14);
                    total.textContent = String(sum);
                    beam.style.transform = `rotate(${lean}deg)`;
                    pans.forEach(p => { p.style.transform = `rotate(${-lean}deg)`; });
                    el.querySelectorAll(".cx-feathers button").forEach(b => b.setAttribute("aria-pressed", String(chosen.includes(b))));
                    return sum;
                };
                el.querySelectorAll(".cx-feathers button").forEach(b => press(b, () => {
                    if (t.timer) return;
                    chosen = chosen.includes(b) ? chosen.filter(x => x !== b) : [...chosen, b].slice(-take);
                    bell(330 + Number(b.dataset.w) * 55, 0.3, 0.045);
                    if (draw() === heart && chosen.length === take) t.timer = setTimeout(() => kit.end(t, true), 420);
                }));
                draw();
                bell(196, 0.8, 0.06);
                Object.assign(t, { el, heart, take });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail() {                                                     // found wanting: right letters turn wrong
                const right = shuffle(kit.looseCells().filter(([r, c]) => g().letters[r][c] === g().puzzle.solution[r][c])).slice(0, 2);
                if (!right.length) { robs(); return; }
                settle(right.map(([r, c]) => [r, c, wrongFor(g().puzzle.solution[r][c])]));
                right.forEach(([r, c]) => motes(kit.cellAt(r, c)));
            }
        },
        // The Fallen Constellation: its stars lie dark across the board. Touch them in order to light it again.
        stars: {
            begin(t, i) {
                const many = kit.level() >= 4 ? 7 : 6;
                // one star to a patch of a 3 by 3 board, so none sit on top of each other
                const spots = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, many).map(n => ({ x: 17 + (n % 3) * 33 + (Math.random() - 0.5) * 11, y: 17 + Math.floor(n / 3) * 33 + (Math.random() - 0.5) * 11 }));
                const el = U.el("div", { class: "rw-piece cx-sky", role: "group", "aria-label": i.name, html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${spots.slice(1).map((s, n) => `<line x1="${spots[n].x.toFixed(1)}" y1="${spots[n].y.toFixed(1)}" x2="${s.x.toFixed(1)}" y2="${s.y.toFixed(1)}"/>`).join("")}</svg>
                    ${spots.map((s, n) => `<button type="button" style="left:${s.x.toFixed(1)}%;top:${s.y.toFixed(1)}%;--n:${n}" aria-label="Star ${n + 1}">${STARLIGHT}<b>${n + 1}</b></button>`).join("")}` });
                kit.layer().appendChild(el);
                const stars = [...el.querySelectorAll("button")], lines = [...el.querySelectorAll("line")];
                let at = 0;
                const paint = () => { stars.forEach((s, n) => s.classList.toggle("lit", n < at)); lines.forEach((l, n) => l.classList.toggle("lit", n + 1 < at)); };
                stars.forEach((b, n) => press(b, () => {
                    if (n < at || at >= many) return;
                    if (n !== at) { at = 0; paint(); U.restart(el, "wrong"); bell(165, 0.4, 0.07, 0, 123); return; }
                    at++;
                    paint();
                    motes(b, 6);
                    bell([440, 494, 554, 659, 740, 880, 988][n], 0.45, 0.045);
                    if (at === many) t.timer = setTimeout(() => kit.end(t, true), 360);
                }));
                bell(880, 0.9, 0.035, 0, 220);
                Object.assign(t, { el, many });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail: robs
        }
    };

    // ---- the spells: what each aims at, and what it does when it lands ----
    const spells = {
        // Fallen Star: it strikes one square and the four touching its corners
        starfall: {
            min: 2,
            aim() {
                const loose = looseSet(), size = g().puzzle.size;
                let best = [];
                for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
                    const hit = [[r, c], [r - 1, c - 1], [r - 1, c + 1], [r + 1, c - 1], [r + 1, c + 1]].filter(([y, x]) => loose.has(key(y, x)));
                    if (hit.length > best.length || (hit.length === best.length && Math.random() < 0.3)) best = hit;
                }
                return best;
            },
            land(targets) {
                bell(1760, 0.3, 0.04, 0, 440);
                Sound.tone({ t: 0.22, f: 82, f2: 41, d: 0.5, v: 0.1, type: "sine" });
                for (const [r, c] of targets) { const el = kit.cellAt(r, c); if (el && !still()) el.animate([{ scale: "1.35", rotate: "20deg" }, { scale: "1", rotate: "0deg" }], { duration: 380 }); }
                wipe(targets);
            }
        },
        // False Prophecy: wrong letters write themselves into the empty squares of your fullest words
        prophecy: {
            min: 2,
            aim() {
                const empty = new Set(kit.emptyCells().map(([r, c]) => key(r, c)));
                const started = words().map(cs => ({ gaps: cs.filter(([r, c]) => empty.has(key(r, c))), has: cs.filter(([r, c]) => g().letters[r][c]).length })).filter(w => w.has && w.gaps.length).sort((a, b) => b.has - a.has);
                const out = new Map();
                for (const w of started) for (const [r, c] of w.gaps) out.set(key(r, c), [r, c]);
                return [...out.values()].slice(0, kit.level() >= 3 ? 5 : 3);
            },
            land(targets) {                                              // a whispering choir
                [311, 466, 622].forEach((f, n) => Sound.tone({ t: n * 0.09, f, d: 0.55, v: 0.035, type: "triangle", vib: 5 }));
                const open = targets.filter(([r, c]) => !g().letters[r][c] && !Game.isLocked(r, c));
                settle(open.map(([r, c]) => [r, c, wrongFor(g().puzzle.solution[r][c])]));
                for (const [r, c] of open) { const el = kit.cellAt(r, c); if (el && !still()) el.animate([{ opacity: 0, scale: "1.5" }, { opacity: 1, scale: "1" }], { duration: 520 }); }
            }
        },
        // Schism: the letters where your words cross are torn out
        schism: {
            min: 2,
            aim() {
                const loose = looseSet(), p = g().puzzle, filled = e => looseIn(Game.cellsOf(e), loose);
                const count = new Map();
                for (const e of [...p.across, ...p.down]) {
                    const mine = filled(e);
                    if (mine.length >= 2) for (const [r, c] of mine) count.set(key(r, c), (count.get(key(r, c)) || 0) + 1);
                }
                return shuffle(kit.looseCells().filter(([r, c]) => count.get(key(r, c)) === 2)).slice(0, kit.level() >= 3 ? 5 : 3);
            },
            land(targets) {
                Sound.tone({ f: 1100, f2: 140, d: 0.3, v: 0.07, type: "triangle" });
                Sound.tone({ f: 1170, f2: 150, d: 0.3, v: 0.05, type: "triangle" });
                for (const [r, c] of targets) { const el = kit.cellAt(r, c); if (el && !still()) el.animate([{ translate: "0 0" }, { translate: "-14% -10%" }, { translate: "14% 10%" }, { translate: "0 0" }], { duration: 360 }); }
                wipe(targets);
            }
        }
    };

    return { kinds, spells };
});
}
