// The Great Hollow's corruption level. Its tricks, spells and seep are all its own:
//   - tricks: knock down a swinging hornet hive with a slingshot, rub moss off your squares, keep a log level while a
//     dormouse walks along it, follow a tangled silk thread to your letter, hold still while the fox is looking
//   - spells: stopped by flicking the omen away
//   - seep: a letter tumbles to a square diagonally below
// It plugs into the engine in corruption.js through Corruption.extend.
export function startCorruptionHollow() {
Corruption.extend(kit => {
    const g = () => Game.state;
    const still = () => U.motion() === "still";
    const key = (r: number, c: number) => r + "," + c;
    const shuffle = (list: any[]): any[] => [...list].sort(() => Math.random() - 0.5);
    const note = (f: number, d = 0.16, v = 0.06, t = 0, type = "triangle", f2?: number) => Sound.tone({ t, f, f2, d, v, type });
    const mid = (el: Element) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; };
    const inside = (el: Element, x: number, y: number, grow = 0) => { const b = el.getBoundingClientRect(); return x > b.left - grow && x < b.right + grow && y > b.top - grow && y < b.bottom + grow; };
    // press, drag and let go, with the pointer held on the element
    type Moves = { down?: (e: PointerEvent) => void; move?: (e: PointerEvent, dx: number, dy: number) => void; up?: (e: PointerEvent, dx: number, dy: number) => void };
    function grab(el: HTMLElement, { down, move, up }: Moves) {
        let from = null;
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            from = { x: e.clientX, y: e.clientY };
            try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
            if (down) down(e);
        });
        el.addEventListener("pointermove", e => { if (from && move) move(e, (e.clientX - from.x) / U.zoom(), (e.clientY - from.y) / U.zoom()); });
        const done = (e: PointerEvent) => {
            if (!from) return;
            const dx = e.clientX - from.x, dy = e.clientY - from.y;
            from = null;
            if (up) up(e, dx / U.zoom(), dy / U.zoom());
        };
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
    const leaves = (el: Element, n = 10) => { if (!el) return; const p = U.center(el); FX.burst({ x: p.x, y: p.y, n, colors: ["#c8681c", "#e3a35a", "#9dbf4a"], shape: "leaf", speed: [50, 180], gravity: 260, life: [0.4, 0.9], size: [2, 5] }); };
    // take letters away, marked like a boss's hit
    function wipe(cells) {
        const hit = cells.filter(([r, c]) => g().letters[r][c] && !Game.isLocked(r, c));
        if (!hit.length) return;
        settle(hit.map(([r, c]) => [r, c, ""]));
        for (const [r, c] of hit) leaves(kit.cellAt(r, c));
    }
    const looseSet = () => new Set(kit.looseCells().map(([r, c]) => key(r, c)));
    const looseIn = (cells, loose) => cells.filter(([r, c]) => loose.has(key(r, c)));
    const words = () => [...g().puzzle.across, ...g().puzzle.down].map(e => Game.cellsOf(e));
    // a trick that holds one of your letters: it comes back when the trick is over, unless it was lost
    function borrow(t) {
        const [r, c] = U.pick(kit.looseCells()), letter = g().letters[r][c], cell = kit.cellAt(r, c);
        Game.setLetters([[r, c, ""]]);
        cell.classList.add("ch-home");
        Object.assign(t, { r, c, letter, cell });
    }
    function giveBack(t) {
        if (t.cell) t.cell.classList.remove("ch-home");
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

    // ---- the pictures ----
    const HIVE = `<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M32 4C46 6 54 16 55 26C62 32 62 46 55 52C54 64 44 73 32 73C20 73 10 64 9 52C2 46 2 32 9 26C10 16 18 6 32 4Z" fill="#e0a73a" stroke="#4a2c08" stroke-width="3" stroke-linejoin="round"/>
        <path d="M11 24Q32 34 53 24M6 40Q32 52 58 40M11 56Q32 68 53 56" fill="none" stroke="#9a6414" stroke-width="3.4" stroke-linecap="round"/><path d="M18 17Q24 10 33 9M12 34Q14 32 17 31" fill="none" stroke="#ffe6a0" stroke-width="3" stroke-linecap="round"/><ellipse cx="42" cy="60" rx="7" ry="6" fill="#2e1a04"/></svg>`;
    const HORNET = `<svg viewBox="0 0 28 22" aria-hidden="true"><ellipse cx="11" cy="6" rx="6" ry="5" fill="#eaf6ff" opacity=".9" stroke="#5a7084" stroke-width="1.4"/><ellipse cx="13" cy="13" rx="9" ry="7" fill="#ffc81f" stroke="#2a1a04" stroke-width="1.8"/><path d="M10 7V19M15 7V19" stroke="#2a1a04" stroke-width="2.6"/><path d="M4 13L0 15L5 16" fill="#2a1a04"/><circle cx="22" cy="11" r="5" fill="#2a1a04"/><circle cx="23.5" cy="10" r="1.4" fill="#ff5a3a"/></svg>`;
    const FORK = `<svg viewBox="0 0 80 96" aria-hidden="true"><path d="M40 92V58C22 52 14 36 14 10M40 58C58 52 66 36 66 10" fill="none" stroke="#4a2e14" stroke-width="13" stroke-linecap="round"/>
        <path d="M40 90V58C23 52 15 36 15 12M40 58C57 52 65 36 65 12" fill="none" stroke="#a96f38" stroke-width="7" stroke-linecap="round"/><path d="M33 70L47 74M33 79L47 83" stroke="#e3b878" stroke-width="3.5" stroke-linecap="round"/></svg>`;
    const POUCH = `<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M3 6Q20 30 37 6Q20 14 3 6Z" fill="#7a4424" stroke="#2e1606" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="20" cy="11" rx="8" ry="7" fill="#a7b0b8" stroke="#2f363d" stroke-width="2.2"/><path d="M16 9Q18 6 22 7" stroke="#eef3f6" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
    const MOSS = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 10Q4 1 13 4Q20 -2 27 4Q37 1 38 11Q43 18 37 24Q41 35 30 37Q23 42 17 36Q6 41 4 31Q-3 25 3 19Q-1 14 2 10Z" fill="#5f8a2c" stroke="#2b4410" stroke-width="2"/>
        ${[[10, 10, 5], [25, 8, 4], [31, 20, 5], [15, 23, 6], [26, 31, 4], [8, 30, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#87b53f"/><circle cx="${x - 1}" cy="${y - 1}" r="${r / 2.4}" fill="#c3e374"/>`).join("")}
        <path d="M20 17V11M33 31V27" stroke="#e7d9a8" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="10" r="2.6" fill="#d9552f"/><circle cx="33" cy="26" r="2.2" fill="#d9552f"/></svg>`;
    const LOG = `<svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M8 6H286Q298 8 298 20T286 34H8Z" fill="#8a5a2b" stroke="#35200c" stroke-width="3" stroke-linejoin="round"/><path d="M30 13H96M130 27H214M232 14H274M52 26H84" stroke="#5a3814" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 9H120M160 10H258" stroke="#c08a52" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="8" cy="20" rx="6" ry="14" fill="#e0b478" stroke="#35200c" stroke-width="3"/><path d="M8 13Q11 20 8 27" stroke="#8a5a2b" stroke-width="1.8" fill="none"/><path d="M104 6Q112 -3 122 6Z M196 34Q204 41 212 34Z" fill="#7ba338" stroke="#3f5a14" stroke-width="1.8"/></svg>`;
    const TOADSTOOL = `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M18 20H30L33 38H15Z" fill="#f4e6c8" stroke="#5a3a14" stroke-width="2.4" stroke-linejoin="round"/><path d="M2 22Q6 2 24 2T46 22Q24 28 2 22Z" fill="#d9482f" stroke="#5a1a0c" stroke-width="2.4" stroke-linejoin="round"/><circle cx="14" cy="14" r="4" fill="#fff3e0"/><circle cx="29" cy="9" r="3.2" fill="#fff3e0"/><circle cx="36" cy="18" r="2.8" fill="#fff3e0"/></svg>`;
    const DORMOUSE = `<svg viewBox="0 0 56 40" aria-hidden="true"><path d="M16 30C0 32 -2 12 12 10C6 18 10 24 20 24Z" fill="#c9893f" stroke="#5a3410" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="28" cy="25" rx="16" ry="12" fill="#e0a75c" stroke="#5a3410" stroke-width="2.4"/><circle cx="42" cy="19" r="10" fill="#e0a75c" stroke="#5a3410" stroke-width="2.4"/><circle cx="38" cy="8" r="5" fill="#e0a75c" stroke="#5a3410" stroke-width="2.2"/><circle cx="38" cy="8" r="2.2" fill="#f2b8a8"/>
        <circle cx="46" cy="17" r="2.6" fill="#1b1008"/><circle cx="47" cy="16" r=".9" fill="#fff"/><circle cx="52" cy="22" r="2" fill="#e8736a"/><path d="M50 24L55 27M48 25L50 30" stroke="#5a3410" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="30" cy="30" rx="8" ry="6" fill="#f6dcae"/></svg>`;
    const STONE = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4V14" stroke="#e7d9a8" stroke-width="3"/><path d="M8 20Q12 11 22 12Q34 13 36 25Q36 36 22 37Q6 37 5 29Q4 24 8 20Z" fill="#8d959c" stroke="#2f363d" stroke-width="2.4"/><path d="M12 21Q17 16 24 17" stroke="#d8dfe4" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
    const FOX = `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M14 44L10 4L38 22Q50 19 62 22L90 4L86 44Q90 56 82 64L50 88L18 64Q10 56 14 44Z" fill="#e2702a" stroke="#4a1c04" stroke-width="3" stroke-linejoin="round"/>
        <path d="M17 15L30 24L18 34Z M83 15L70 24L82 34Z" fill="#3a1608"/><path d="M18 62Q34 50 50 66Q66 50 82 62L50 87Z" fill="#fff3e0" stroke="#4a1c04" stroke-width="2.4" stroke-linejoin="round"/><path d="M43 74Q50 71 57 74L50 83Z" fill="#241004"/>
        <g class="ch-open"><path d="M24 46Q33 36 44 47Q33 53 24 46Z M76 46Q67 36 56 47Q67 53 76 46Z" fill="#ffd23a" stroke="#4a1c04" stroke-width="2"/><path d="M34 41V51M66 41V51" stroke="#160a02" stroke-width="3.4" stroke-linecap="round"/></g>
        <path class="ch-shut-eyes" d="M24 45Q33 52 44 47M56 47Q67 52 76 45" fill="none" stroke="#4a1c04" stroke-width="3.2" stroke-linecap="round"/><path d="M40 30Q50 36 60 30" fill="none" stroke="#a8480f" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    const SPIDER = `<svg viewBox="0 0 48 36" aria-hidden="true"><path d="M20 18L4 8L1 16M20 21L3 22L2 31M28 18L44 8L47 16M28 21L45 22L46 31M21 14L12 2M27 14L36 2" fill="none" stroke="#1c1220" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="24" cy="21" rx="10" ry="11" fill="#4a2f55" stroke="#1c1220" stroke-width="2.4"/><circle cx="24" cy="11" r="6" fill="#4a2f55" stroke="#1c1220" stroke-width="2.2"/><circle cx="21.5" cy="9.5" r="1.7" fill="#ffe08a"/><circle cx="26.5" cy="9.5" r="1.7" fill="#ffe08a"/><path d="M19 20L24 25L29 20" fill="none" stroke="#e8736a" stroke-width="2.4" stroke-linecap="round"/></svg>`;

    // the slingshot's two bands, from the fork's tips to the pouch
    const bands = (x, y) => `M15 12L${(40 + x).toFixed(1)} ${(14 + y).toFixed(1)}L65 12`;

    const kinds = {
        // The Swinging Hive: hornets haul one of your letters up into their nest. Pull the slingshot back and let go
        // to knock it down.
        sling: {
            ...holds,
            begin(t, i) {
                borrow(t);
                const el = U.el("div", { class: "rw-piece ch-hunt", html: `<span class="ch-swing"><span class="ch-hive">${HIVE}<b>${t.letter}</b><i class="ch-hornet">${HORNET}</i><i class="ch-hornet b">${HORNET}</i></span></span>
                    <button type="button" class="ch-sling" aria-label="${i.name}: pull the slingshot back and let go to get your ${t.letter} back">${FORK}<svg class="ch-bands" viewBox="0 0 80 96" aria-hidden="true"><path d="${bands(0, 0)}"/></svg><i class="ch-aim" hidden></i><span class="ch-pouch">${POUCH}</span><i class="ch-shot" hidden></i><small>Pull</small></button>` });
                kit.layer().appendChild(el);
                const hive = el.querySelector(".ch-hive"), sling = el.querySelector(".ch-sling"), pouch = el.querySelector(".ch-pouch"), aim = el.querySelector(".ch-aim"), shot = el.querySelector(".ch-shot"), band = el.querySelector(".ch-bands path");
                const swing = el.querySelector(".ch-swing").animate([{ rotate: "40deg" }, { rotate: "-40deg" }], { duration: still() ? 3600 : kit.level() >= 3 ? 1250 : 1550, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
                const pace = k => { swing.playbackRate = k; };
                let loading = false;
                const stretch = (x, y) => { pouch.style.transform = `translate(${x}px, ${y}px)`; band.setAttribute("d", bands(x, y)); };
                const rest = () => { stretch(0, 0); aim.hidden = true; };
                const loose = (px, py) => {                              // px, py: how far the pouch was pulled
                    const far = Math.hypot(px, py);
                    rest();
                    if (loading || far < 18 || py <= 4) { if (!loading) kit.note(`${i.name} · ${i.tip}`, "bad"); return; }
                    loading = true;
                    const box = sling.getBoundingClientRect(), o = { x: box.left + box.width / 2, y: box.top + box.height * 0.15 }, ux = -px / far, uy = -py / far;
                    const reach = Math.max(60, o.y - mid(hive).y) / U.zoom() / Math.max(0.2, -uy);
                    shot.hidden = false;
                    shot.animate([{ translate: "0 0" }, { translate: `${ux * reach}px ${uy * reach}px` }], { duration: 260, fill: "forwards" });
                    note(160, 0.14, 0.1, 0, "triangle", 520);
                    t.timer = setTimeout(() => {
                        shot.hidden = true;
                        loading = false;
                        const b = mid(hive), vx = b.x - o.x, vy = b.y - o.y;
                        if (vx * ux + vy * uy > 0 && Math.abs(vx * uy - vy * ux) < b.w * 0.6) { leaves(hive, 16); note(1250, 0.2, 0.07, 0, "triangle", 700); kit.end(t, true); return; }
                        note(210, 0.12, 0.05, 0, "sine", 120);
                    }, 240);
                };
                grab(sling, {
                    down: () => { pace(0.7); note(120, 0.25, 0.05, 0, "triangle", 190); },
                    move: (e, dx, dy) => {
                        const far = Math.hypot(dx, dy) || 1, k = Math.min(1, 62 / far);
                        stretch(dx * k, dy * k);
                        aim.hidden = !(far > 18 && dy > 4);
                        aim.style.transform = `rotate(${Math.atan2(-dy, -dx) * 180 / Math.PI}deg)`;
                    },
                    up: (e, dx, dy) => { pace(1); loose(dx, dy); }
                });
                sling.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); kit.end(t, true); } });
                note(233, 0.5, 0.05, 0, "triangle", 262); note(247, 0.5, 0.05, 0.03, "triangle", 220);    // buzzing
                Object.assign(t, { el, swing });
            },
            finish(t) { clearTimeout(t.timer); if (t.swing) t.swing.cancel(); if (t.el) t.el.remove(); giveBack(t); }
        },
        // Creeping Moss: it grows over a few of your letters. Rub each patch away.
        moss: {
            can: () => kit.looseCells().length >= 2,
            begin(t, i) {
                const cells = shuffle(kit.looseCells()).slice(0, kit.level() >= 3 ? 4 : 3), need = 130;
                const patches = [];
                let last = null;
                const clean = p => {
                    if (p.done) return;
                    p.done = true;
                    p.el.remove();
                    leaves(kit.cellAt(p.r, p.c), 8);
                    note(520 + patches.filter(x => x.done).length * 110, 0.18, 0.06);
                    if (patches.every(x => x.done)) kit.end(t, true);
                };
                const rub = (x, y) => {
                    const step = last ? Math.min(40, Math.hypot(x - last.x, y - last.y) / U.zoom()) : 0;
                    last = { x, y };
                    for (const p of patches) {
                        if (p.done || !inside(p.el, x, y, 2)) continue;
                        const was = p.rubbed;
                        p.rubbed += step;
                        p.el.style.opacity = String(Math.max(0.35, 1 - p.rubbed / need * 0.65));
                        p.el.style.transform = `rotate(${(Math.floor(p.rubbed / 14) % 2 ? 1 : -1) * 7}deg)`;
                        if (Math.floor(p.rubbed / 45) > Math.floor(was / 45)) note(190 + Math.random() * 60, 0.05, 0.035);
                        if (p.rubbed >= need) clean(p);
                    }
                };
                for (const [r, c] of cells) {
                    const el = U.el("span", { class: "rw-piece ch-moss", role: "button", tabindex: "0", "aria-label": `${i.name}: rub this square clean`, html: MOSS });
                    kit.cellAt(r, c).appendChild(el);
                    const p = { r, c, el, rubbed: 0, done: false };
                    patches.push(p);
                    grab(el, { down: e => { last = { x: e.clientX, y: e.clientY }; }, move: e => rub(e.clientX, e.clientY), up: () => { last = null; } });
                    el.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); clean(p); } });
                }
                note(98, 0.5, 0.08, 0, "sine", 147);
                t.patches = patches;
            },
            finish(t) { (t.patches || []).forEach(p => p.el.remove()); },
            fail(t) { const loose = looseSet(); wipe(looseIn(t.patches.filter(p => !p.done).map(p => [p.r, p.c]), loose)); }
        },
        // The Wobbly Log: a dormouse wanders along one end. Slide the stone along the other to keep it level.
        seesaw: {
            begin(t, i) {
                const el = U.el("div", { class: "rw-piece ch-perch", html: `<p>Keep It Level</p><div class="ch-limb">${LOG}<span class="ch-mouse">${DORMOUSE}</span><button type="button" class="ch-stone" role="slider" aria-valuemin="0" aria-valuemax="100" aria-label="${i.name}: slide the stone to balance the dormouse">${STONE}</button></div><span class="ch-pivot">${TOADSTOOL}</span><i class="ch-level"><i></i></i>` });
                kit.layer().appendChild(el);
                const limb = el.querySelector(".ch-limb"), mouse = el.querySelector(".ch-mouse"), stone = el.querySelector(".ch-stone"), bar = el.querySelector(".ch-level i");
                const half = el.getBoundingClientRect().width / U.zoom() * 0.42;
                let at = 0.9, time = 0, held = 0, was = false;      // at: the stone's distance from the middle, 0 to 1
                const walk = () => 0.52 - 0.34 * Math.cos(time / (kit.level() >= 3 ? 900 : 1200));
                const draw = () => {
                    const m = walk(), off = m - at, level = Math.abs(off) < 0.13;
                    mouse.style.transform = `translateX(${(m * half).toFixed(1)}px)`;
                    stone.style.transform = `translateX(${(-at * half).toFixed(1)}px)`;
                    stone.setAttribute("aria-valuenow", String(Math.round(at * 100)));
                    limb.style.transform = `rotate(${(off * 17).toFixed(2)}deg)`;
                    bar.style.transform = `scaleX(${Math.min(1, held / 2200).toFixed(3)})`;
                    el.classList.toggle("steady", level);
                    if (level && !was) note(698, 0.1, 0.045, 0, "sine");
                    was = level;
                };
                t.timer = setInterval(() => {
                    time += 60;
                    held = Math.abs(walk() - at) < 0.13 ? held + 60 : Math.max(0, held - 25);
                    draw();
                    if (held >= 2200) kit.end(t, true);
                }, 60);
                const slide = x => { const b = el.getBoundingClientRect(); at = U.clamp((b.left + b.width / 2 - x) / (b.width * 0.42), 0, 1); draw(); };
                grab(stone, { down: () => note(110, 0.1, 0.08, 0, "sine"), move: e => slide(e.clientX) });
                stone.addEventListener("keydown", e => {
                    const step = e.key === "ArrowLeft" ? 0.08 : e.key === "ArrowRight" ? -0.08 : 0;
                    if (!step) return;
                    e.preventDefault(); e.stopPropagation();
                    at = U.clamp(at + step, 0, 1);
                    draw();
                });
                draw();
                note(82, 0.6, 0.08, 0, "triangle", 70);
                t.el = el;
            },
            finish(t) { clearInterval(t.timer); if (t.el) t.el.remove(); },
            fail() { wipe(shuffle(kit.looseCells()).slice(0, 2)); }     // the branch tips them off the page
        },
        // The Silk Tangle: a spider strings your letter up among others. Follow its thread down and pull that end.
        silk: {
            ...holds,
            begin(t, i) {
                borrow(t);
                const x = [50, 150, 250], ends = shuffle([0, 1, 2]), bends = shuffle([0, 1, 2]), turns = shuffle([0, 1, 2]);
                const others = shuffle([..."AEIOULNRSTCDMPBG"].filter(ch => ch !== t.letter)).slice(0, 2), mine = Math.floor(Math.random() * 3);
                const letters = [...others];
                letters.splice(mine, 0, t.letter);
                const thread = n => `M${x[n]} 34C${x[n]} 78 ${x[bends[n]]} 56 ${x[bends[n]]} 94S${x[turns[n]]} 112 ${x[turns[n]]} 136S${x[ends[n]]} 150 ${x[ends[n]]} 182`;
                const el = U.el("div", { class: "rw-piece ch-web", role: "group", "aria-label": i.name, html: `<p>Pull the Thread to Your <b>${t.letter}</b></p><div class="ch-strands">
                    <svg viewBox="0 0 300 190" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2].map(n => `<path class="ch-shade" d="${thread(n)}"/><path class="ch-thread" data-n="${n}" d="${thread(n)}"/>`).join("")}</svg>
                    ${letters.map((ch, n) => `<span class="ch-tag" style="left:${x[n] / 3}%">${ch}</span>`).join("")}</div>
                    <div class="ch-knots">${[0, 1, 2].map(n => `<button type="button" data-n="${n}" aria-label="Pull thread end ${n + 1}"></button>`).join("")}</div><span class="ch-spider">${SPIDER}</span>` });
                kit.layer().appendChild(el);
                const answer = ends[mine];
                let picked = false;
                el.querySelectorAll("button").forEach(b => b.addEventListener("click", e => {
                    e.stopPropagation();
                    if (picked) return;
                    picked = true;
                    const n = Number(b.dataset.n), from = ends.indexOf(n);
                    el.querySelector(`.ch-thread[data-n="${from}"]`).classList.add(n === answer ? "right" : "wrong");
                    b.classList.add(n === answer ? "right" : "wrong");
                    note(n === answer ? 932 : 175, 0.35, 0.08, 0, n === answer ? "sine" : "triangle", n === answer ? 1397 : 104);
                    t.timer = setTimeout(() => kit.end(t, n === answer), 480);
                }));
                note(1480, 0.3, 0.035, 0, "sine", 1250); note(1660, 0.3, 0.03, 0.12, "sine", 1480);
                Object.assign(t, { el, answer });
            },
            finish(t) { clearTimeout(t.timer); if (t.el) t.el.remove(); giveBack(t); }
        },
        // The Fox: it dozes and looks up twice. While its eyes are open, don't type and don't touch the board.
        fox: {
            begin(t, i) {
                const el = U.el("div", { class: "rw-piece ch-fox", role: "status", html: `<span class="ch-fox-pic">${FOX}</span><small>Asleep</small>` });
                kit.layer().appendChild(el);
                const words = el.querySelector("small");
                let watching = false;
                const state = (name, text) => { el.dataset.state = name; words.textContent = text; watching = name === "watching"; document.documentElement.classList.toggle("ch-watched", watching); };
                const caught = e => {
                    if (!watching) return;
                    if (e.type === "keydown") { if (e.ctrlKey || e.metaKey || e.altKey || !/^([a-zA-Z]|Backspace|Delete)$/.test(e.key)) return; }
                    else if (!(e.target.closest && e.target.closest("#board, #keyboard"))) return;
                    watching = false;
                    note(330, 0.45, 0.1, 0, "triangle", 160);
                    FX.shake(8, 300);
                    kit.end(t, false);
                };
                addEventListener("keydown", caught, true);
                addEventListener("pointerdown", caught, true);
                const yip = () => { note(620, 0.09, 0.07, 0, "triangle", 930); note(560, 0.14, 0.07, 0.14, "triangle", 840); };
                t.timers = [
                    [600, () => { state("stirring", "Stirring..."); note(262, 0.18, 0.05, 0, "sine"); }],
                    [1700, () => { state("watching", "Hold Still!"); yip(); }],
                    [3800, () => state("dozing", "Asleep")],
                    [5600, () => { state("stirring", "Stirring..."); note(262, 0.18, 0.05, 0, "sine"); }],
                    [6500, () => { state("watching", "Hold Still!"); yip(); }],
                    [8300, () => { state("dozing", "Asleep"); kit.end(t, true); }]
                ].map(([ms, fn]: [number, () => void]) => setTimeout(fn, ms));
                state("dozing", "Asleep");
                t.el = el;
                t.stop = () => { removeEventListener("keydown", caught, true); removeEventListener("pointerdown", caught, true); document.documentElement.classList.remove("ch-watched"); };
            },
            finish(t) { (t.timers || []).forEach(clearTimeout); if (t.stop) t.stop(); if (t.el) t.el.remove(); },
            fail() { wipe(shuffle(kit.looseCells()).slice(0, 2)); }
        }
    };

    // ---- the spells: what each aims at, and what it does when it lands ----
    // your two fullest words' loose letters, longest first
    const fullest = loose => words().map(cs => looseIn(cs, loose)).filter(cs => cs.length >= 2).sort((a, b) => b.length - a.length);
    const nextLetter = (ch: string) => String.fromCharCode(65 + (ch.charCodeAt(0) - 64) % 26);
    const spells = {
        // Hoarder's Pick: every copy of the letter you've used most is carried off
        filch: {
            min: 2,
            aim() {
                const groups = new Map();
                for (const [r, c] of kit.looseCells()) { const ch = g().letters[r][c]; groups.set(ch, [...(groups.get(ch) || []), [r, c]]); }
                const best = shuffle([...groups.values()]).sort((a, b) => b.length - a.length)[0] || [];
                return shuffle(best).slice(0, kit.level() >= 3 ? 6 : 4);
            },
            land(targets) {
                targets.forEach((x, n) => note(740 + n * 90, 0.09, 0.07, n * 0.07, "triangle"));
                wipe(targets);
            }
        },
        // Nibble: the first and last letters of your two fullest words are bitten off
        nibble: {
            min: 2,
            aim() {
                const out = new Map();
                for (const cs of fullest(looseSet()).slice(0, 2)) for (const [r, c] of [cs[0], cs[cs.length - 1]]) out.set(key(r, c), [r, c]);
                return [...out.values()];
            },
            land(targets) {                                              // little crunches
                [0, 0.09, 0.18, 0.3].forEach((s, n) => note(240 - n * 18, 0.045, 0.1, s, "triangle", 90));
                wipe(targets);
            }
        },
        // Gnaw: a few letters are chewed into the next letter of the alphabet
        gnaw: {
            min: 1,
            aim: () => shuffle(kit.looseCells()).slice(0, kit.level() >= 3 ? 4 : 3),
            land(targets) {
                const cs = looseIn(targets, looseSet());
                [0, 0.08, 0.16, 0.24, 0.32].forEach(s => note(130, 0.05, 0.09, s, "triangle", 200));
                settle(cs.map(([r, c]) => [r, c, nextLetter(g().letters[r][c])]));
                for (const [r, c] of cs) { const el = kit.cellAt(r, c); leaves(el, 6); if (el && !still()) el.animate([{ rotate: "-9deg" }, { rotate: "8deg" }, { rotate: "-5deg" }, { rotate: "0deg" }], { duration: 380 }); }
            }
        },
        // Looking Glass: your letters in one word swap ends, like a reflection in a puddle
        mirror: {
            min: 2,
            aim() {
                return fullest(looseSet()).find(cs => cs.some(([r, c], n) => { const [y, x] = cs[cs.length - 1 - n]; return g().letters[r][c] !== g().letters[y][x]; })) || [];
            },
            land(targets) {
                const cs = looseIn(targets, looseSet());
                if (cs.length < 2) return;
                const was = cs.map(([r, c]) => g().letters[r][c]);
                [523, 659, 784].forEach((f, n) => { note(f, 0.22, 0.05, n * 0.07, "sine"); note(f, 0.3, 0.04, 0.46 - n * 0.07, "sine"); });
                settle(cs.map(([r, c], n) => [r, c, was[was.length - 1 - n]]));
                if (!still()) for (const [r, c] of cs) { const el = kit.cellAt(r, c); if (el) el.animate([{ scale: "-1 1", opacity: 0.4 }, { scale: "1 1", opacity: 1 }], { duration: 520, easing: "ease-out" }); }
            }
        }
    };

    // ---- the seep: a letter tumbles to an empty square diagonally below, or off the bottom of the page ----
    const seeps = {
        tumble() {
            const size = g().puzzle.size, empty = new Set(kit.emptyCells().filter(([r, c]) => !kit.blockAt(r, c)).map(([r, c]) => key(r, c)));
            const falls = kit.looseCells().flatMap(([r, c]) => [-1, 1].filter(d => empty.has(key(r + 1, c + d))).map(d => ({ r, c, y: r + 1, x: c + d })));
            const fall = falls.length ? U.pick(falls) : null;
            const loose = kit.looseCells(), low = loose.filter(([r]) => r === size - 1);
            if (!fall && !loose.length) return false;
            const [r, c] = fall ? [fall.r, fall.c] : U.pick(low.length ? low : loose);
            const letter = g().letters[r][c], from = kit.cellAt(r, c);
            leaves(from, 8);
            if (!fall) { settle([[r, c, ""]]); kit.note("A letter rolled off the page", "bad"); return [[r, c]]; }
            settle([[fall.y, fall.x, letter], [r, c, ""]]);
            const to = kit.cellAt(fall.y, fall.x), a = U.center(from), b = U.center(to), ltr = to.querySelector(".ltr");
            if (ltr && !still()) ltr.animate([{ translate: `${(a.x - b.x) / U.zoom()}px ${(a.y - b.y) / U.zoom()}px`, rotate: "0deg" }, { translate: "0 0", rotate: fall.x > c ? "360deg" : "-360deg" }], { duration: 560, easing: "cubic-bezier(.45, 0, .7, 1)" });
            kit.note("A letter tumbled out of place", "bad");
            return [[r, c], [fall.y, fall.x]];
        }
    };

    // ---- the omen: flick it away ----
    function omen(el, p, done) {
        const tip = "Flick it away";
        el.querySelector("b").textContent = "";
        el.classList.add("ch-flick");
        let trail = [];
        const gone = (dx, dy) => {
            const far = Math.hypot(dx, dy) || 1;
            leaves(el, 12);
            note(420, 0.22, 0.07, 0, "sine", 1500);
            if (!still()) {                                              // a copy keeps flying after the omen is gone
                const ghost = el.cloneNode(true);
                ghost.removeAttribute("aria-label");
                ghost.setAttribute("aria-hidden", "true");
                ghost.classList.add("ch-gone");
                el.parentNode.appendChild(ghost);
                ghost.animate([{ transform: `translate(${dx}px, ${dy}px)`, opacity: 1 }, { transform: `translate(${dx + dx / far * 320}px, ${dy + dy / far * 320}px) rotate(540deg)`, opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" });
                setTimeout(() => ghost.remove(), 450);
            }
            done();
        };
        grab(el, {
            down: e => { trail = [{ x: e.clientX, y: e.clientY, at: performance.now() }]; el.classList.add("held"); note(294, 0.08, 0.06); },
            move: (e, dx, dy) => {
                el.style.transform = `translate(${dx}px, ${dy}px)`;
                trail.push({ x: e.clientX, y: e.clientY, at: performance.now() });
                if (trail.length > 8) trail.shift();
            },
            up: (e, dx, dy) => {
                el.classList.remove("held");
                const now = performance.now(), from = trail.find(s => now - s.at < 140) || trail[trail.length - 1];
                const speed = from ? Math.hypot(e.clientX - from.x, e.clientY - from.y) / U.zoom() / Math.max(16, now - from.at) : 0;
                if (Math.hypot(dx, dy) > 36 && speed > 0.45) { gone(dx, dy); return; }
                el.style.transform = "";
                U.restart(el, "nudge");
                kit.note(tip, "bad");
            }
        });
        el.addEventListener("keydown", e => { if (enter(e)) { e.preventDefault(); done(); } });
    }

    return { kinds, spells, seeps, omens: { flick: omen } };
});
}
