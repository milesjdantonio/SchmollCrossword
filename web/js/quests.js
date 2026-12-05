// Quests: goals that give reward boxes (boxes.js: an unboxing, then a spin for something from the Collection).
//   Daily Quests: eight small goals a day, the same for everyone, new at the player's midnight. Each gives a box;
//   all eight give one more.
//   Weekly Quests: eight bigger goals a week (for the dailies, the campaign and how you solve), the same for everyone
//   that week, new every Sunday at midnight. Each gives two boxes; all eight give three more and the week's badge.
// Both are picked from a bank by the date. Someone who has cleared every campaign level gets no campaign quests:
// others from the bank (LATE) take their places.
//   Most boxes are General Boxes; now and then one is for a single kind of reward (boxes.js), the two hardest daily
//   quests more often. A weekly quest's first box and the all-eight boxes are always of one kind. Which box a quest
//   gives is settled by the date, so it shows before the quest is done.
// A box is marked given (and saved) the moment its quest is done, so a reload never gives it twice.
//   Saved in this browser: schmoll.quests (this week's progress), schmoll.dayquests (today's); the boxes and what
//   they gave are the Collection's (schmoll.rewards)
const Quests = (() => {
    const VERSION = 2;                       // (an older save with three quests is started over)

    // ---- the quests ----
    const isDaily = i => (i.mode === "daily" && i.counted !== false && !i.practice) || (i.daily && i.counted !== false);
    const isLevel = i => !!(i.campaign && !i.campaign.special);
    const sizeNow = () => (Game.state.puzzle ? Game.state.puzzle.size : 0);
    const today = () => dayKey(new Date());
    const POOL = {
        daily: [
            { id: "dailies7", text: "Solve 7 Dailies", target: 7, add: i => (isDaily(i) ? 1 : 0) },
            { id: "days4", text: "Solve a Daily on 4 Different Days", target: 4, set: i => (isDaily(i) ? today() : null) },
            { id: "hard3", text: "Solve 3 Hard Dailies", target: 3, add: i => (isDaily(i) && i.difficulty === "hard" ? 1 : 0) },
            { id: "challenge2", text: "Solve 2 Challenge Dailies", target: 2, add: i => (isDaily(i) && i.difficulty === "challenge" ? 1 : 0) },
            { id: "boss2", text: "Beat Today's Boss on 2 Days", target: 2, set: i => (i.campaign && i.campaign.special === "daily" ? today() : null) }
        ],
        campaign: [
            { id: "levels5", text: "Clear 5 Campaign Levels", target: 5, add: i => (isLevel(i) ? 1 : 0) },
            { id: "stars10", text: "Earn 10 Stars in the Campaign", target: 10, add: i => (isLevel(i) ? i.campaign.stars || 0 : 0) },
            { id: "boss1", text: "Beat a Campaign Boss", target: 1, add: i => (isLevel(i) && i.campaign.boss ? 1 : 0) },
            { id: "three2", text: "Get 3 Stars on 2 Levels", target: 2, add: i => (isLevel(i) && i.campaign.stars >= 3 ? 1 : 0) }
        ],
        skill: [
            { id: "nohint3", text: "Solve 3 Puzzles Without Check or Reveal", target: 3, add: i => (!i.checked && !i.revealed ? 1 : 0) },
            { id: "clean3", text: "Solve 3 Puzzles Without a Wrong Letter", target: 3, add: i => (!i.mistakes ? 1 : 0) },
            { id: "fast1", text: "Solve a 5×5 in Under 1:30", target: 1, add: i => (sizeNow() === 5 && i.seconds < 90 ? 1 : 0) },
            { id: "archive3", text: "Solve 3 Puzzles From the Daily Archive", target: 3, add: i => (i.archive ? 1 : 0) },
            { id: "worlds3", text: "Solve Puzzles in 3 Different Worlds", target: 3, set: () => (Worlds.current ? Worlds.current.id : null) }
        ]
    };
    // ---- once every campaign level is cleared, these stand in for the campaign's quests ----
    const isBoss = i => !!(i.campaign && i.campaign.special === "daily");
    const LATE = {
        weekly: [
            { id: "w-kinds", text: "Solve All Five Kinds of Daily", target: 5, set: i => (isDaily(i) ? (isBoss(i) ? "boss" : i.difficulty) : null) },
            { id: "w-medium4", text: "Solve 4 Medium Dailies", target: 4, add: i => (isDaily(i) && !i.campaign && i.difficulty === "medium" ? 1 : 0) },
            { id: "w-pure4", text: "Solve 4 Dailies Without Check or Reveal", target: 4, add: i => (isDaily(i) && !i.checked && !i.revealed ? 1 : 0) },
            { id: "w-boss4", text: "Beat Today's Boss on 4 Days", target: 4, set: i => (isBoss(i) ? today() : null) },
            { id: "w-quick4", text: "Solve 4 5×5s in Under 2:00", target: 4, add: i => (sizeNow() === 5 && i.seconds < 120 ? 1 : 0) },
            { id: "w-archive6", text: "Solve 6 Puzzles From the Daily Archive", target: 6, add: i => (i.archive ? 1 : 0) }
        ],
        daily: [
            { id: "d-challenge", text: "Solve Today's Challenge", target: 1, add: i => (isDaily(i) && !i.campaign && i.difficulty === "challenge" ? 1 : 0) },
            { id: "d-three", text: "Solve 3 Dailies", target: 3, add: i => (isDaily(i) ? 1 : 0) },
            { id: "d-quick", text: "Solve Today's Easy in Under 1:00", target: 1, add: i => (isDaily(i) && !i.campaign && i.difficulty === "easy" && i.seconds < 60 ? 1 : 0) },
            { id: "d-archive2", text: "Solve 2 Puzzles From the Archive", target: 2, add: i => (i.archive ? 1 : 0) }
        ]
    };
    const COUNT = 8;                                         // quests a day, and a week
    const QUEST = Object.fromEntries([...Object.values(POOL).flat(), ...LATE.weekly].map(q => [q.id, q]));
    const DAY_POOL = [
        { id: "d-easy", text: "Solve Today's Easy", target: 1, add: i => (isDaily(i) && i.difficulty === "easy" ? 1 : 0) },
        { id: "d-medium", text: "Solve Today's Medium", target: 1, add: i => (isDaily(i) && i.difficulty === "medium" ? 1 : 0) },
        { id: "d-hard", text: "Solve Today's Hard", target: 1, add: i => (isDaily(i) && i.difficulty === "hard" ? 1 : 0) },
        { id: "d-two", text: "Solve 2 Dailies", target: 2, add: i => (isDaily(i) ? 1 : 0) },
        { id: "d-boss", text: "Beat Today's Boss", target: 1, add: i => (i.campaign && i.campaign.special === "daily" ? 1 : 0) },
        { id: "d-level", text: "Clear a Campaign Level", target: 1, add: i => (isLevel(i) ? 1 : 0) },
        { id: "d-stars", text: "Get 3 Stars on a Campaign Level", target: 1, add: i => (isLevel(i) && i.campaign.stars >= 3 ? 1 : 0) },
        { id: "d-archive", text: "Solve a Puzzle From the Archive", target: 1, add: i => (i.archive ? 1 : 0) },
        { id: "d-clean", text: "Solve a Puzzle Without a Wrong Letter", target: 1, add: i => (!i.mistakes ? 1 : 0) },
        { id: "d-nohint", text: "Solve a Daily Without Check or Reveal", target: 1, add: i => (isDaily(i) && !i.checked && !i.revealed ? 1 : 0) },
        { id: "d-fast", text: "Solve a Puzzle in Under 2:00", target: 1, add: i => (i.seconds < 120 ? 1 : 0) }
    ];
    const HARD = { "d-hard": 3, "d-boss": 4, "d-stars": 3, "d-clean": 3, "d-fast": 3, "d-two": 2, "d-level": 2, "d-nohint": 2,
        "d-challenge": 3, "d-three": 3, "d-quick": 2, "d-archive2": 2 };
    const DAY_QUEST = Object.fromEntries([...DAY_POOL, ...LATE.daily].map(q => [q.id, q]));
    const FROM_CAMPAIGN = new Set([...POOL.campaign.map(q => q.id), "d-level", "d-stars"]);
    const campaignDone = () => typeof Campaign !== "undefined" && Campaign.complete();
    // the banks to pick from, as things stand
    const weekBank = () => (campaignDone() ? [POOL.daily, LATE.weekly, POOL.skill] : Object.values(POOL));
    const dayBank = () => (campaignDone() ? [...DAY_POOL.filter(q => !FROM_CAMPAIGN.has(q.id)), ...LATE.daily] : DAY_POOL);
    // with the campaign finished, a campaign quest still open makes way for another, in the same place (so the place
    // keeps its box); true if any did
    function retire(s, late, bank, seed) {
        if (!campaignDone()) return false;
        let changed = false;
        s.picks.forEach((id, k) => {
            if (!FROM_CAMPAIGN.has(id) || s.done[id]) return;
            const R = U.rng(seed + k * 31), free = list => shuffled(list.map(q => q.id).filter(x => !s.picks.includes(x)), R);
            const next = free(late)[0] || free(bank)[0];
            if (!next) return;
            s.picks[k] = next;
            delete s.progress[id];
            delete s.sets[id];
            changed = true;
        });
        return changed;
    }
    // the box a daily quest gives (the two hardest of the day are likelier to give one of a single kind)
    function dayBox(d, id) {
        const top = d.picks.map((p, i) => [HARD[p] || 1, -i, p]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 2).map(x => x[2]);
        return Boxes.kindFor(`${d.day} ${id}`, top.includes(id) ? 0.4 : 0.08);
    }
    const dayBonus = d => Boxes.kindFor(d.day + " all", 1);
    // the week's boxes of one kind, in the week's own order, so its quests give different ones
    const weekKinds = s => shuffled(Boxes.SPECIAL, U.rng(U.hash(s.week + " boxes")));
    const weekBoxes = (s, id) => { const kinds = weekKinds(s); return [kinds[s.picks.indexOf(id) % kinds.length], "general"]; };
    const WEEK_BONUS_BOXES = 3;
    const weekBonus = s => { const kinds = weekKinds(s); return Array.from({ length: WEEK_BONUS_BOXES }, (_, i) => kinds[(s.picks.length + i) % kinds.length]); };
    const nameOf = kind => Boxes.KINDS[kind].name;

    // ---- the week and the day ----
    function weekOf(d = new Date()) { return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay())); }   // its Sunday
    function nextReset() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + 7); }
    function nextDay() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
    const shuffled = (ids, R) => ids.map(id => [R(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    // (swap = false: leave retiring campaign quests for later, while a solve that may have finished it is counted)
    const retireWeek = s => retire(s, LATE.weekly, weekBank().flat(), Number(s.week) * 13);
    const retireDay = s => retire(s, LATE.daily, dayBank(), Number(s.day) * 11);
    function state(swap = true) {
        const week = weekOf();
        let s = U.store.get("quests", null);
        if (!s || s.week !== week || s.v !== VERSION || !Array.isArray(s.picks)) s = { v: VERSION, week, picks: [], progress: {}, sets: {}, done: {}, granted: {}, badge: false };
        else if (s.picks.length >= COUNT) {
            if (swap && retireWeek(s)) U.store.set("quests", s);
            return s;
        }
        // two of each sort, then two more from the rest (a week begun with fewer keeps its progress and gains these)
        const R = U.rng(Number(week)), bank = weekBank();
        const first = bank.flatMap(list => shuffled(list.map(q => q.id), R).slice(0, 2));
        const rest = shuffled(bank.flat().map(q => q.id).filter(id => !first.includes(id)), R);
        const all = [...first, ...rest];
        s.picks = [...s.picks, ...all.filter(id => !s.picks.includes(id))].slice(0, COUNT);
        if (swap) retireWeek(s);
        U.store.set("quests", s);
        return s;
    }
    function dayState(swap = true) {
        const day = today();
        let s = U.store.get("dayquests", null);
        if (!s || s.day !== day || s.v !== VERSION || !Array.isArray(s.picks)) s = { v: VERSION, day, picks: [], progress: {}, sets: {}, done: {}, granted: {}, bonus: false };
        else if (s.picks.length >= COUNT) {
            if (swap && retireDay(s)) U.store.set("dayquests", s);
            return s;
        }
        const all = shuffled(dayBank().map(q => q.id), U.rng(Number(day) * 7 + 3));
        s.picks = [...s.picks, ...all.filter(id => !s.picks.includes(id))].slice(0, COUNT);
        if (swap) retireDay(s);
        U.store.set("dayquests", s);
        return s;
    }

    // one quest's progress from one solve: true if it moved
    function advance(s, q, info) {
        const before = s.progress[q.id] || 0;
        if (q.set) {
            const v = q.set(info);
            if (v && !(s.sets[q.id] || []).includes(v)) (s.sets[q.id] = s.sets[q.id] || []).push(v);
            s.progress[q.id] = (s.sets[q.id] || []).length;
        } else s.progress[q.id] = before + (q.add(info) || 0);
        if (s.progress[q.id] >= q.target) s.done[q.id] = true;
        return s.progress[q.id] !== before;
    }

    // ---- progress: every solved puzzle (game.js's "win") ----
    function onWin(info) {
        if (info.custom) return;                       // someone's own puzzle (a player could make a one-word one) never counts
        const moved = [], boxes = [];
        // a level that finishes the campaign still counts toward the campaign quests it was for
        const level = isLevel(info);
        const d = dayState(!level);
        for (const id of d.picks) {
            const q = DAY_QUEST[id];
            if (!q || d.done[id] || !advance(d, q, info)) continue;
            const kind = dayBox(d, id);
            moved.push({ id, scope: "Today", text: q.text, n: Math.min(q.target, d.progress[id]), target: q.target, done: !!d.done[id], reward: d.done[id] ? nameOf(kind) : null });
            if (d.done[id] && !d.granted[id]) { d.granted[id] = true; boxes.push([kind, q.text]); }
        }
        if (d.picks.every(id => d.done[id]) && !d.bonus) {
            d.bonus = true;
            boxes.push([dayBonus(d), "All eight today"]);
            moved.push({ id: "day-bonus", scope: "Today", text: "All Eight Today", n: COUNT, target: COUNT, done: true, reward: nameOf(dayBonus(d)) });
        }
        const s = state(!level);
        for (const id of s.picks) {
            const q = QUEST[id];
            if (!q || s.done[id] || !advance(s, q, info)) continue;
            moved.push({ id, scope: "This Week", text: q.text, n: Math.min(q.target, s.progress[id]), target: q.target, done: !!s.done[id], reward: s.done[id] ? `${nameOf(weekBoxes(s, id)[0])} +1` : null });
            if (s.done[id] && !s.granted[id]) { s.granted[id] = true; for (const kind of weekBoxes(s, id)) boxes.push([kind, q.text]); }
        }
        if (s.picks.every(id => s.done[id]) && !s.badge) {
            s.badge = true;
            for (const kind of weekBonus(s)) boxes.push([kind, "All eight this week"]);
            const r = Collection.store();
            if (!r.badges.includes(s.week)) { r.badges.push(s.week); Collection.save(r); }
            moved.push({ id: "badge", scope: "This Week", text: "All Eight This Week", n: COUNT, target: COUNT, done: true, reward: `${WEEK_BONUS_BOXES} Boxes and the Badge`, badge: s.week });
        }
        if (level) { retireDay(d); retireWeek(s); }
        // the quests' state (with "given") is saved before the boxes are added
        U.store.set("dayquests", d);
        U.store.set("quests", s);
        for (const [kind, from] of boxes) Boxes.add(kind, from);
        if (moved.length) { info.quests = moved; info.boxes = Boxes.count(); }       // the results card shows them (game.js)
        return moved;
    }
    Bus.on("win", info => { try { onWin(info); } catch (err) { console.error("quests", err); } });

    // ---- a week's badge: a medal in its own colours and shape (the same for everyone that week) ----
    const BADGE_COLORS = [["#ffcf3a", "#e2343e"], ["#7ad7ff", "#2f5fd0"], ["#8be07a", "#2f8f63"], ["#ffb3d1", "#a03a8a"], ["#ffd08a", "#c8641e"], ["#c9b8ff", "#5a3ac8"]];
    function badgeSvg(week) {
        const n = Number(week) || 0, R = U.rng(n), [face, ribbon] = BADGE_COLORS[Math.floor(R() * BADGE_COLORS.length)];
        const points = 5 + Math.floor(R() * 4), d = new Date(+week.slice(0, 4), +week.slice(4, 6) - 1, +week.slice(6));
        const star = Array.from({ length: points * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / points, r = i % 2 ? 9 : 19; return `${(32 + Math.cos(a) * r).toFixed(1)},${(40 + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
        const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
        return `<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M20 2 L32 22 L44 2 L52 2 L38 28 L26 28 L12 2Z" fill="${ribbon}" stroke="#2b2233" stroke-width="2.5" stroke-linejoin="round"/>` +
            `<circle cx="32" cy="46" r="26" fill="${face}" stroke="#2b2233" stroke-width="3"/><circle cx="32" cy="46" r="19" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>` +
            `<polygon points="${star}" transform="translate(0 6)" fill="#fff" stroke="#2b2233" stroke-width="2" stroke-linejoin="round"/>` +
            `<text x="32" y="78" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor">${U.esc(label)}</text></svg>`;
    }

    // ---- Home's card ----
    function timeLeft(until) {
        const ms = until - new Date(), h = Math.floor(ms / 36e5), dd = Math.floor(h / 24);
        return dd ? `${dd}d ${h % 24}h` : `${h}h ${Math.floor(ms / 6e4) % 60}m`;
    }
    // the reward, named: its box (and "+1" when a second one comes with it)
    function boxChip(kinds, done) {
        const [kind] = kinds, names = kinds.map(nameOf).join(" and a ");
        return U.el("span", { class: "qx-box" + (done ? " got" : ""), style: { "--bx": Boxes.KINDS[kind].colors[0], "--bxd": Boxes.KINDS[kind].colors[1] },
            title: done ? `${names}: yours` : `Reward: a ${names}` },
            U.el("span", { html: Boxes.boxSvg(kind, 24) }), U.el("b", { text: nameOf(kind) + (kinds.length > 1 ? " +1" : "") }));
    }
    function draw(el) {
        if (!el) return;
        const s = state(), r = Collection.store(), waiting = Boxes.count();
        const head = U.el("header", { class: "card-head" }, U.el("h2", { text: "Quests" }),
            waiting ? U.el("button", { type: "button", class: "qx-open", onclick: () => { Sound.play("select"); Boxes.openAll(); } },
                U.el("span", { class: "qx-open-box", html: Boxes.boxSvg(r.boxes[0].kind, 30) }), U.el("b", { text: waiting === 1 ? "Open Your Box" : `Open ${waiting} Boxes` })) : null);
        // today's: six small tiles, each with its box
        const d = dayState(), dayAll = d.picks.every(id => d.done[id]);
        const todayEl = U.el("section", { class: "qx-day" },
            U.el("header", { class: "qx-sub" }, U.el("h3", { text: "Today" }), U.el("span", { text: dayAll ? "All Done · Back Tomorrow" : `New in ${timeLeft(nextDay())} · All Eight: One More Box` })),
            U.el("ol", { class: "qx-day-list" }, ...d.picks.map(id => {
                const q = DAY_QUEST[id], n = Math.min(q.target, d.progress[id] || 0), done = !!d.done[id];
                return U.el("li", { class: "qd" + (done ? " done" : "") },
                    U.el("span", { class: "qd-check", "aria-hidden": "true" }, done ? U.icon("check") : null),
                    U.el("span", { class: "qd-text", text: q.text + (q.target > 1 && !done ? ` (${n} of ${q.target})` : "") }),
                    boxChip([dayBox(d, id)], done));
            })));
        const weekHead = U.el("header", { class: "qx-sub" }, U.el("h3", { text: "This Week" }), U.el("span", { text: `New Quests in ${timeLeft(nextReset())}` }));
        const rows = s.picks.map(id => {
            const q = QUEST[id], n = Math.min(q.target, s.progress[id] || 0), done = !!s.done[id];
            return U.el("li", { class: "qx" + (done ? " done" : "") },
                U.el("span", { class: "qx-text" }, U.el("b", { text: q.text }), U.el("span", { class: "qx-bar", "aria-hidden": "true" }, U.el("i", { style: { width: (n / q.target * 100) + "%" } }))),
                U.el("span", { class: "qx-n", text: done ? "Done" : `${n} of ${q.target}` }),
                boxChip(weekBoxes(s, id), done));
        });
        // the week's badge, across the bottom of the card: a step for each quest, what they all give, the medal
        const finished = s.picks.filter(id => s.done[id]).length, all = finished === s.picks.length;
        const goal = U.el("section", { class: "qx-goal" + (all ? " done" : ""), "aria-label": "This week's badge" },
            U.el("span", { class: "qx-medal", html: badgeSvg(s.week) }),
            U.el("div", { class: "qx-goal-text" },
                U.el("div", { class: "qx-goal-head" }, U.el("h3", { text: all ? "Badge Won" : "Finish All Eight Weekly Quests" }), U.el("b", { text: `${finished} of ${s.picks.length}` })),
                U.el("div", { class: "qx-goal-steps", "aria-hidden": "true" }, ...s.picks.map((id, i) => U.el("i", { class: i < finished ? "on" : "" }))),
                U.el("p", { text: all ? "Three boxes and this week's badge are yours." : `${WEEK_BONUS_BOXES} Special Boxes and this week's badge` })),
            U.el("span", { class: "qx-goal-boxes", "aria-hidden": "true" }, ...weekBonus(s).map(k => U.el("span", { html: Boxes.boxSvg(k, 62), title: nameOf(k) }))));
        const colour = Collection.ITEMS[Collection.equipped("colour")], letters = Collection.ITEMS[Collection.equipped("letters")];
        const looks = U.el("button", { type: "button", class: "qx-look", onclick: () => { Sound.play("select"); Collection.open("colour"); } },
            U.el("span", { class: "qx-look-pic", html: Collection.colourPreview(colour || { cell: "#ffffff", grid: "#c8ccd4", ink: "#2b2233" }) }),
            U.el("span", { class: "qx-look-text" }, U.el("b", { text: "Collection" }),
                U.el("small", { text: `${colour ? colour.name : "World's Own"} Board · ${letters ? letters.name : "World's Own"} Font` })),
            U.el("span", { class: "chip-state", text: "Open" }));
        const badges = r.badges.length ? U.el("div", { class: "qx-badges" }, U.el("small", { text: `${r.badges.length} ${r.badges.length === 1 ? "Badge" : "Badges"}` }),
            ...r.badges.slice(-8).map(w => U.el("span", { class: "qx-medal small", title: "Week of " + w, html: badgeSvg(w) }))) : null;
        el.replaceChildren(head, todayEl, weekHead, U.el("ol", { class: "qx-list" }, ...rows), U.el("div", { class: "qx-won" }, looks, badges), goal);
    }
    Bus.on("collection", () => { const el = document.getElementById("home-quests"); if (el && !el.closest("[hidden]")) draw(el); });

    return { owns: id => Collection.owns(id), onWin, draw, badgeSvg, state, dayState };
})();
