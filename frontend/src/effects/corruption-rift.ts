// The Celestial Rift's corruption level, beside the engine's own feather, whisper, seal, Corrupting Touch and seep:
//   - tricks: spell the angel's scrambled word, ring the bells that add up to its number, relight a constellation star
//     by star
//   - spells: a falling star, a confusion of tongues, a schism where your words cross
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
    const BELL = `<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M24 2V9" stroke="#8a5a1a" stroke-width="4" stroke-linecap="round"/><path d="M24 8Q38 9 39 26Q40 38 46 44H2Q8 38 9 26Q10 9 24 8Z" fill="#f0c95a" stroke="#6a4208" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 18Q17 13 23 12" fill="none" stroke="#fff3c0" stroke-width="3" stroke-linecap="round"/><path d="M6 40H42" stroke="#b9882a" stroke-width="3"/><circle cx="24" cy="49" r="5" fill="#c79a2e" stroke="#6a4208" stroke-width="2.2"/></svg>`;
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
        // The Choir of Bells: the angel sets a number in a halo. Ring the bells that add up to it, together.
        chime: {
            begin(t, i) {
                const take = kit.level() >= 3 ? 3 : 2;
                const tones = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
                const goal = shuffle(tones).slice(0, take).reduce((a, b) => a + b, 0);
                const el = U.el("div", { class: "rw-piece cx-choir", role: "group", "aria-label": `${i.name}: choose ${take} bells that add up to ${goal}`, html: `<p>${take} Bells That Add Up To</p><div class="cx-halo"><b>${goal}</b><small>0</small></div>
                    <div class="cx-bells">${tones.map(w => `<button type="button" data-w="${w}" aria-pressed="false" aria-label="Bell ${w}">${BELL}<b>${w}</b></button>`).join("")}</div>` });
                kit.layer().appendChild(el);
                const sum = el.querySelector(".cx-halo small"), buttons = [...el.querySelectorAll("button")];
                let chosen = [];
                buttons.forEach(b => press(b, () => {
                    if (t.timer) return;
                    chosen = chosen.includes(b) ? chosen.filter(x => x !== b) : [...chosen, b].slice(-take);
                    bell(262 * Math.pow(2, Number(b.dataset.w) / 12), 0.6, 0.05);
                    U.restart(b, "rung");
                    const total = chosen.reduce((a, x) => a + Number(x.dataset.w), 0);
                    sum.textContent = String(total);
                    buttons.forEach(x => x.setAttribute("aria-pressed", String(chosen.includes(x))));
                    el.classList.toggle("over", total > goal);
                    if (total === goal && chosen.length === take) { el.classList.add("rings"); t.timer = setTimeout(() => kit.end(t, true), 420); }
                }));
                bell(196, 0.8, 0.06);
                Object.assign(t, { el, goal, take });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); },
            fail() {                                                     // out of tune: right letters turn wrong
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
        // Confusion of Tongues: two of your letters trade places everywhere on the page
        babel: {
            min: 2,
            aim() {
                const groups = new Map();
                for (const [r, c] of kit.looseCells()) { const ch = g().letters[r][c]; groups.set(ch, [...(groups.get(ch) || []), [r, c]]); }
                const two = shuffle([...groups.values()]).sort((a, b) => b.length - a.length).slice(0, 2);
                return two.length < 2 ? [] : two.flat().slice(0, kit.level() >= 3 ? 8 : 6);
            },
            land(targets) {
                const cs = looseIn(targets, looseSet()), pair = [...new Set(cs.map(([r, c]) => g().letters[r][c]))];
                if (pair.length !== 2) return;
                [233, 370, 277, 440].forEach((f, n) => Sound.tone({ t: n * 0.08, f, f2: f * (n % 2 ? 0.8 : 1.25), d: 0.2, v: 0.04, type: "triangle" }));
                settle(cs.map(([r, c]) => [r, c, g().letters[r][c] === pair[0] ? pair[1] : pair[0]]));
                if (!still()) for (const [r, c] of cs) { const el = kit.cellAt(r, c); if (el) el.animate([{ scale: "1 1" }, { scale: "0 1" }, { scale: "1 1" }], { duration: 440 }); }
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
