// Schmoll Crossword: the screens around the game (redesign).
//   Home: today's five dailies, the campaign, the streak (with fire) and this week, the leaderboard
//   Settings: the world picker (live previews), mode, sound, effects, timer, intro, difficulty
//   The top bar (How to Play, world and sound buttons, each next to Settings), screen switching (#daily, #stats...),
//   and the start-up intro.

const App = (() => {
    const $ = U.$;
    const root = document.documentElement;
    // ---------------------------------------------------------------------------------------------
    // Offline: the service worker (sw.js) keeps the site and every puzzle you've opened. A notice says when you're
    // offline (new puzzles and the leaderboard wait for a connection), and today's dailies are kept in the background
    // once a day, so they can be played offline later
    // ---------------------------------------------------------------------------------------------
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
        addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(err => console.warn("offline support", err)));
    }
    const offlineEl = U.el("p", { class: "offline-note", role: "status", hidden: true },
        U.el("b", { text: "Offline" }), U.el("span", { text: "Puzzles you've opened still work. New ones and the leaderboard wait for a connection." }));
    offlineEl.addEventListener("click", () => { offlineEl.hidden = true; });       // (tap it away; it comes back the next time you go offline)
    document.body.appendChild(offlineEl);
    let wasOff = null;
    const syncOnline = () => { const off = navigator.onLine === false; if (off !== wasOff) offlineEl.hidden = !off; wasOff = off; root.classList.toggle("offline", off); if (!off) keepToday(); };
    addEventListener("online", syncOnline);
    addEventListener("offline", syncOnline);
    function keepToday() {
        if (navigator.onLine === false || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
        const d = dayKey(new Date()), date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
        if (U.store.get("keptDay", "") === d) return;
        (window.requestIdleCallback || (f => setTimeout(f, 3000)))(() => {
            Promise.all(["easy", "medium", "hard", "challenge"].map(k => fetch(`/api/daily?difficulty=${k}&date=${date}`).then(r => r.ok)))
                .then(oks => { if (oks.every(Boolean)) U.store.set("keptDay", d); }).catch(() => {});
        }, { timeout: 10000 });
    }
    setTimeout(syncOnline, 4000);

    // A shared link (/r/... -> /?play=daily&d=medium&date=2026-11-02): today's daily, or that day in the Archive
    (() => {
        const q = new URLSearchParams(location.search), play = q.get("play"), d = q.get("d"), date = q.get("date"), own = q.get("puzzle");
        if (own) {
            // a shared custom puzzle: /?puzzle=<id>
            history.replaceState(null, "", location.pathname + location.hash);
            if (/^[a-z2-9]{10}$/.test(own)) setTimeout(() => Game.playCustom(own), 300);
            return;
        }
        if (!play) return;
        const vs = q.get("vs");
        history.replaceState(null, "", location.pathname + location.hash);
        const today = dayKey(new Date()), iso = `${today.slice(0, 4)}-${today.slice(4, 6)}-${today.slice(6)}`;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;
        setTimeout(() => {
            if (play === "boss") { location.hash = "#daily"; return; }
            if (!["easy", "medium", "hard", "challenge"].includes(d)) return;
            const dared = vs && date <= iso && Challenge.accept(date, d, vs);                // a friend's challenge: their result to beat
            if (date === iso) { Game.difficultyFor.daily = d; if (U.view() === "daily") Game.show("daily"); else location.hash = "#daily"; }
            else Game.playPast(date, d);
            if (dared) setTimeout(() => Challenge.opened(date, d), 900);
        }, 300);
    })();

    const screens = { home: $("#home-view"), game: $("#game-view"), campaign: $("#campaign-view"), stats: $("#stats-view"), settings: $("#settings-view"), archive: $("#archive-view"), account: $("#account-view"), builder: $("#make-view") };
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

    // ---------------------------------------------------------------------------------------------
    // Switching worlds (with the new world's transition)
    // ---------------------------------------------------------------------------------------------
    let switching = false;
    async function switchWorld(id) {
        if (switching || id === Settings.get("design")) return;
        switching = true;
        const w = Worlds.byId[id];
        Sound.play("worldSwap", id);
        await FX.transition(w.transition, () => {
            Settings.set("design", id);
            refreshWorldUI();
        });
        switching = false;
        Mascot.react("hello", { mood: "wow" });
    }
    function refreshWorldUI() {
        const w = Worlds.current;
        $("#world-toggle .wt-icon").textContent = w.icon;
        $("#world-toggle").title = "World: " + w.name;
        const v = U.view();
        if (v === "home") drawHome();
        if (v === "settings") drawSettings();
        if (v === "stats") StatsPage.draw();
        document.querySelectorAll(".world-card, .world-classic-bar").forEach(c => c.classList.toggle("on", c.dataset.wid === w.id));
        root.classList.toggle("mode-locked", w.modes.length < 2);
    }

    const previewCache = new Map();                 // world|mode|size -> its preview picture
    // a card for each world, with a little live preview of its scene
    // The world cards' pictures are kept between visits too (a small WebP each in browser storage), named with the
    // page's script versions, so they're drawn again only after the scenes change.
    const PREVIEW_SIG = String(U.hash([...document.scripts].map(x => x.getAttribute("src") || "").join("|")));
    let previewStore = null;
    function previews() {
        if (!previewStore) { const s = U.store.get("previews", null); previewStore = s && s.sig === PREVIEW_SIG ? s : { sig: PREVIEW_SIG, items: {} }; }
        return previewStore;
    }
    const storedPreview = key => previews().items[key] || null;
    // Reading a canvas back to encode it waits for everything drawn on it, so each card's picture is saved later, one at
    // a time when the page is idle, and they're written to storage together a moment after the last one.
    const savePreviews = U.debounce(() => { try { U.store.set("previews", previewStore); } catch (err) { /* storage full or blocked: drawn again next time */ } }, 1500);
    const toSave = [];
    const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 200));
    function saveNext() {
        const job = toSave.shift();
        if (!job) return;
        const [key, cv] = job;
        if (!cv.toBlob) return;
        cv.toBlob(blob => {
            if (blob) { const r = new FileReader(); r.onload = () => { previews().items[key] = r.result; savePreviews(); }; r.readAsDataURL(blob); }
            if (toSave.length) idle(saveNext);
        }, "image/webp", 0.82);
    }
    function storePreview(key, cv) {
        toSave.push([key, cv]);
        if (toSave.length === 1) setTimeout(() => idle(saveNext), 1000);
    }

    // The world cards go in the order the worlds come in the campaign (Campaign.java's course): a secret world right
    // after the world whose page it takes, Neon Overdrive beside the Arcade it replaces
    const WORLD_ORDER = ["paper", "garden", "squirrel", "hollow", "candy", "ocean", "atlantis", "snow", "rain", "sky", "desert", "dunes",
        "carnival", "arcade", "overdrive", "library", "robot", "volcano", "cave", "space", "rift"];
    const place = w => { const i = WORLD_ORDER.indexOf(w.id); return i < 0 ? WORLD_ORDER.length : i; };
    Worlds.place = id => place({ id });                       // (the credits list the music in this order too)

    // the card the pointer is on: its scene stops with the page hidden or the motion set to Still. (One pair of listeners
    // for them all: the cards are made again every time they're shown, and theirs would pile up.)
    let pointedCard = null;
    document.addEventListener("visibilitychange", () => { if (document.hidden) pointedCard?.stop(); else pointedCard?.resume(); });
    Settings.on(key => { if (key === "effects") { if (U.motion() === "still") pointedCard?.stop(); else pointedCard?.resume(); } });
    function worldCards(container, { compact = false } = {}) {
        container.innerHTML = "";
        for (const w of [...Worlds.list].sort((a, b) => place(a) - place(b))) {
            if (w.plain) continue;                    // Classic isn't a card: it's the plain bar underneath
            if (w.secret && !Campaign.secretOpen(w.id)) continue;   // a secret world: only once it has been found
            const card = U.el("button", { type: "button", class: "world-card" + (w.id === Settings.get("design") ? " on" : "") + (compact ? " compact" : ""), "data-wid": w.id, "aria-label": "Switch to the " + w.name + " world" },
                U.el("canvas", { class: "wc-preview", "aria-hidden": "true" }),
                U.el("span", { class: "wc-label" }, U.el("b", {}, U.el("i", { text: w.icon }), " " + w.name), null));
            container.appendChild(card);
            card.addEventListener("click", () => switchWorld(w.id));
        }
        // the Classic world: a plain bar across the bottom
        const plain = Worlds.list.find(w => w.plain);
        if (plain) {
            const on = plain.id === Settings.get("design");
            const bar = U.el("button", { type: "button", class: "world-classic-bar" + (on ? " on" : ""), "data-wid": plain.id, "aria-label": "Switch to the plain Classic page" },
                U.el("b", { text: plain.name }));
            bar.addEventListener("click", () => switchWorld(plain.id));
            container.appendChild(bar);
        }
        // draw the previews once laid out, a few each frame so the page never stalls (each world and mode's picture is
        // kept, so they come back at once); one animates while it's hovered
        const cards = [...container.querySelectorAll(".world-card")], theme = Settings.get("theme");
        const paint = card => {
            const cv = card.querySelector("canvas"), key = `${card.dataset.wid}|${theme}|${cv.clientWidth}x${cv.clientHeight}`;
            let anim = null, stopAnim = null, last = 0;
            const kept = previewCache.get(key), stored = !kept && storedPreview(key);
            if (kept) { cv.width = kept.width; cv.height = kept.height; cv.getContext("2d").drawImage(kept, 0, 0); }
            else if (stored) {                                  // drawn on an earlier visit: just the picture
                const img = new Image();
                img.onload = () => { cv.width = img.width; cv.height = img.height; cv.getContext("2d").drawImage(img, 0, 0); previewCache.set(key, cv); };
                img.src = stored;
            } else try {
                anim = Worlds.preview(cv, card.dataset.wid, theme);
                const copy = document.createElement("canvas"); copy.width = cv.width; copy.height = cv.height; copy.getContext("2d").drawImage(cv, 0, 0);
                previewCache.set(key, copy);
                storePreview(key, copy);
            } catch (err) { console.error(err); }
            const loop = now => {
                if (document.hidden || U.motion() === "still" || !card.matches(":hover")) { stopAnim = null; return false; }
                const dt = U.clamp((now - last) / 1000, 0, 0.05); last = now;
                anim.step(dt);
                return true;
            };
            const resume = () => {
                if (stopAnim || !anim || !card.matches(":hover") || document.hidden || U.motion() === "still") return;
                last = performance.now();
                stopAnim = U.frames.add(loop, U.TOP, 2, "world-preview");
            };
            const stop = () => { if (stopAnim) stopAnim(); stopAnim = null; }, me = { stop, resume };
            card.addEventListener("pointerenter", () => {
                pointedCard = me;
                if (stopAnim || U.motion() === "still") return;
                if (!anim) try { anim = Worlds.preview(cv, card.dataset.wid, theme); } catch (err) { return; }
                resume();
            });
            card.addEventListener("pointerleave", () => { stop(); if (pointedCard === me) pointedCard = null; });
        };
        // only cards on (or near) the screen are painted, one per frame (a detailed scene takes a while to build)
        const queue = [];
        let stopQueue = null;
        const next = () => {
            if (!container.isConnected || Settings.get("theme") !== theme) { stopQueue = null; return false; }
            const card = queue.shift();
            if (card) paint(card);
            if (queue.length) return true;
            stopQueue = null;
            return false;
        };
        const scheduleNext = () => {
            if (!stopQueue && queue.length) stopQueue = U.frames.add(next, 30, 2, "world-preview-build");
        };
        const seen = new IntersectionObserver(entries => {
            for (const e of entries) if (e.isIntersecting) { seen.unobserve(e.target); queue.push(e.target); }
            scheduleNext();
        }, { rootMargin: "300px" });
        cards.forEach(card => seen.observe(card));
    }

    // ---------------------------------------------------------------------------------------------
    // Screens: the part of the URL after "#" picks one (so Back and bookmarks work)
    // ---------------------------------------------------------------------------------------------
    let firstShow = true, warmQueued = false;
    function showView() {
        // (before anything changes, while the page's layout is still the last frame's: scrolling after the new screen
        // is shown made the browser lay the whole page out on the spot)
        // an address that isn't a screen is a lost page, not Home
        const asked = location.hash.slice(1);
        if (asked && asked !== "home" && asked !== "make" && U.view() === "home") { location.replace("/error/404.html"); return; }
        scrollTo({ top: 0 });
        const view = U.view();
        const gameView = view === "daily" || view === "level" || view === "past" || view === "weekly" || view === "custom";
        if (!Campaign.onView(view)) return;          // campaign screens wear the campaign's worlds (and #level needs a level)
        // a level lights up Campaign, but the Daily Boss belongs to Daily; the Puzzle of the Week and a shared puzzle are
        // Home's, and Stats and the Archive (in the menu by your account) light its arrow
        const tab = view === "level" ? (Campaign.playing && Campaign.playing.special) || "campaign" : view === "weekly" || view === "custom" ? "home" : view === "past" ? "archive" : view;
        document.querySelectorAll(".modes a, .me-pop a").forEach(a => a.classList.toggle("active", a.dataset.view === tab));
        $("#me-more").classList.toggle("active", tab === "stats" || tab === "archive");
        for (const [name, el] of Object.entries(screens)) {
            const on = name === view || (name === "game" && gameView);
            if (on && el.hidden) U.restart(el, "enter");
            el.hidden = !on;
        }
        Game.closeResults();
        root.dataset.view = gameView ? "game" : view;
        closePops();
        Mascot.away = mascotInTheWay();
        if (!firstShow) Sound.play("nav");
        firstShow = false;
        if (view === "home") drawHome();
        else if (view === "stats") StatsPage.draw();
        else if (view === "settings") drawSettings();
        else if (view === "archive") Archive.show();
        else if (view === "account") Account.show();
        else if (view === "builder") Maker.show();
        // a campaign level needs the map first (which world it is, its difficulty); after a reload it isn't loaded yet
        else if (view === "level") Campaign.ready().then(() => { if (U.view() === "level") Game.show(view); }, () => Game.show(view));
        else if (view !== "campaign" && view !== "archive" && view !== "account" && view !== "builder") Game.show(view);
        if (!warmQueued && (view === "home" || view === "stats" || view === "settings")) {
            // once the page has settled, draw the campaign's stage and the play stage unseen so their first openings don't stall
            warmQueued = true;
            setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 0)))(() => Campaign.warmStage().then(() => { if (!["daily", "level"].includes(U.view())) return Game.warmStage(); }).catch(err => console.error(err)), { timeout: 3000 }), 2500);
        }
    }

    // on a phone-sized game screen the mascot and its speech bubble would cover the board
    function mascotInTheWay() {
        const v = U.view();
        if (v === "builder") return innerWidth < 900;                 // (it would sit on the editor's boxes)
        return (v === "daily" || v === "level" || v === "past" || v === "weekly" || v === "custom") && innerWidth < 900 && (U.touch() || innerWidth < 780);
    }
    addEventListener("resize", U.debounce(() => { if (!root.classList.contains("intro-on")) Mascot.away = mascotInTheWay(); }, 200));

    // ---------------------------------------------------------------------------------------------
    // Home
    // ---------------------------------------------------------------------------------------------
    let homeDay = "";                  // the day Home was last drawn for
    function greeting() {
        const h = new Date().getHours();
        return h < 5 ? "Up Late" : h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : h < 22 ? "Good Evening" : "Night Owl Mode";
    }
    function drawHome() {
        homeDay = dayKey(new Date());
        $("#greeting").textContent = greeting();
        $("#today-date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
        const all = Game.scores(), today = dayKey(new Date());
        let solved = 0;
        document.querySelectorAll("#home-view .daily-chip").forEach((chip, i) => {
            const record = all[today + "-" + chip.dataset.difficulty];
            const state = chip.querySelector(".chip-state");
            chip.classList.toggle("done", !!record && !record.surrendered);
            chip.classList.toggle("given-up", !!record && !!record.surrendered);
            chip.style.setProperty("--i", i);
            if (!record) state.textContent = "Play";
            else if (record.surrendered) state.textContent = "Revealed";
            else { state.textContent = `✓ ${record.points} pts · ${U.fmtTime(record.seconds || 0)}`; solved++; }
        });
        if (all[today + "-boss"] && !all[today + "-boss"].surrendered) solved++;          // the Daily Boss is the 5th daily
        const total = document.querySelectorAll("#home-view .daily-chip").length + 1;
        $("#daily-status").textContent = solved === total ? "All Done for Today" : solved ? `${solved} of ${total} Done Today` : "";
        // the title says what's left of today's puzzles
        const WORDS = ["None", "One", "Two", "Three", "Four", "Five"], left = total - solved;
        $("#hello-fact").textContent = left <= 0 ? ". All Done for Today" : !solved ? `. ${WORDS[total] || total} Puzzles Today` : `. ${WORDS[left] || left} Left Today`;
        drawCountdown();
        Quests.draw($("#home-quests"));
        const streaks = calculateStreaks(all);
        $("#home-streak").replaceChildren(
            U.el("b", { class: "sf-num", text: String(streaks.current) }),
            U.el("span", { class: "sf-label", text: "Day Streak" }),
            U.el("span", { class: "sf-best", text: `Best ${streaks.best}` }));
        // this week, Sunday to Saturday
        const week = $("#home-week");
        week.innerHTML = "";
        const now = new Date(), sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        for (let i = 0; i < 7; i++) {
            const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i), key = dayKey(d);
            const n = ["easy", "medium", "hard", "challenge", "boss"].filter(x => all[key + "-" + x] && !all[key + "-" + x].surrendered).length + (all[key] && !all[key].surrendered ? 1 : 0);
            week.appendChild(U.el("div", { class: "wk-day" + (key === today ? " today" : "") + (d > now ? " future" : ""), "data-n": Math.min(5, n), title: d.toDateString() + (n ? ` · ${n} solved` : "") },
                U.el("span", { text: d.toLocaleDateString(undefined, { weekday: "narrow" }) }),
                U.el("i", { text: n ? String(Math.min(5, n)) : "" })));
        }
        const ach = Achievements.load(), got = Object.keys(ach.unlocked);
        // the latest three achievements won, or (before any) the next three to win
        const won = Achievements.LIST.filter(a => ach.unlocked[a.id]).sort((x, y) => String(ach.unlocked[y.id]).localeCompare(String(ach.unlocked[x.id])));
        const shown = won.length ? won.slice(0, 3) : Achievements.LIST.filter(a => !a.secret).slice(0, 3);
        $("#home-ach").replaceChildren(
            U.el("p", { class: "ha-head" }, U.el("span", { text: won.length ? "Latest Achievements" : "Next Achievements" }), U.el("span", { class: "ha-count", text: `${got.length} of ${Achievements.LIST.length}` })),
            U.el("ul", { class: "ha-list" }, ...shown.map(a => U.el("li", { class: won.length ? "got" : "" }, U.el("b", { text: a.name }), U.el("small", { text: a.desc })))));
        Campaign.drawHomeCard();
        Leaderboard.drawHome($("#home-leaderboard"), $("#home-lb-count"));
    }
    function drawCountdown() {
        if (screens.home.hidden) return;
        const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const total = Math.max(0, Math.floor((midnight - now) / 1000));
        const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
        $("#countdown").innerHTML = `New Puzzles in <b>${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s</b>`;
        // the greeting follows the clock without a reload (Good Morning turns into Good Afternoon at noon), and a new
        // day redraws everything (checked by date: a tab in the background can miss the exact second of midnight)
        const g = $("#greeting"), hello = greeting();
        if (g.textContent !== hello) g.textContent = hello;
        if (homeDay !== dayKey(now)) drawHome();
    }
    setInterval(drawCountdown, 1000);
    document.querySelectorAll("#home-view .daily-chip").forEach(chip => chip.addEventListener("click", () => { Game.difficultyFor.daily = chip.dataset.difficulty; }));

    // ---------------------------------------------------------------------------------------------
    // Settings
    // ---------------------------------------------------------------------------------------------
    const form = $("#settings-form");
    function drawSettings() {
        worldCards($("#world-cards"));
        const f = form.elements, s = Settings.all();
        for (const input of f.difficulty) input.checked = input.value === s.difficulty;
        // Deep Space and Neon Arcade only come in dark: show that, without changing the saved choice
        const w = Worlds.current, locked = w.modes.length < 2;
        for (const input of f.theme) { input.checked = input.value === (locked ? w.modes[0] : s.theme); input.disabled = locked; }
        for (const input of f.effects) input.checked = input.value === s.effects;
        f.showTimer.checked = s.showTimer;
        f.mistakes.checked = s.mistakes;
        f.smartTyping.checked = s.smartTyping !== false;
        for (const input of f.textSize) input.checked = input.value === s.textSize;
        drawKeys();
        f.intro.checked = s.intro;
        syncSound();
        $("#mode-note").hidden = !locked;
        $("#mode-note").textContent = `${w.name} is always ${w.modes[0]}.`;
    }
    form.addEventListener("submit", e => e.preventDefault());      // (was an inline onsubmit: the CSP forbids those)
    form.addEventListener("change", e => {
        const input = e.target;
        if (!input.name) return;
        if (input.type === "checkbox") { Settings.set(input.name, input.checked); Sound.play("toggle", input.checked); }
        else if (input.type === "range") Settings.set(input.name, Number(input.value) / 100);
        else { Settings.set(input.name, input.value); Sound.play("select"); }
    });
    // About & credits: report a problem with the puzzle you're playing (or go play one first)
    $("#about-report").addEventListener("click", () => {
        if (Game.state.puzzle) Game.openReport();
        else location.hash = "#daily";
    });
    $("#replay-intro").addEventListener("click", () => intro(true));

    // Text size and "Still" motion are classes on the page; the styles are at the end of play.css
    function applyAccess() {
        const html = document.documentElement, root = html.classList, size = Settings.get("textSize"), motion = U.motion();
        root.toggle("read-big", size === "large" || size === "larger");
        root.toggle("read-bigger", size === "larger");
        html.dataset.motion = motion;
        root.toggle("motion-off", motion === "still");
    }
    Settings.on(key => { if (key === "textSize" || key === "effects") applyAccess(); });
    applyAccess();

    // Keys: press a row's button, then the key it should use
    const KEY_ACTIONS = [["switch", "Switch Direction"], ["next", "Next Word"], ["prev", "Previous Word"], ["pencil", "Pencil"]];
    const keyHint = $("#key-hint"), KEY_HINT = keyHint.textContent;
    let binding = null;
    const keyName = k => (k === " " ? "Space" : !k ? "None" : k.length === 1 ? k : k.replace(/([a-z])([A-Z])/g, "$1 $2"));
    function drawKeys() {
        const keys = Game.keys();
        $("#key-binds").replaceChildren(...KEY_ACTIONS.map(([id, label]) => {
            const b = U.el("button", { type: "button", class: "key-bind", "data-action": id, "aria-label": `${label}: ${keyName(keys[id])}. Change` },
                [U.el("span", { text: label }), U.el("kbd", { text: binding === id ? "Press a Key" : keyName(keys[id]) })]);
            b.classList.toggle("binding", binding === id);
            return b;
        }));
    }
    function stopBinding() { binding = null; keyHint.textContent = KEY_HINT; drawKeys(); }
    $("#key-binds").addEventListener("click", e => {
        const b = e.target.closest(".key-bind");
        if (!b) return;
        binding = binding === b.dataset.action ? null : b.dataset.action;
        keyHint.textContent = binding ? "Press the new key, or Escape to cancel." : KEY_HINT;
        drawKeys();
        $("#key-binds").querySelector(`[data-action="${b.dataset.action}"]`).focus();
    });
    addEventListener("keydown", e => {
        if (!binding) return;
        if (U.view() !== "settings") { binding = null; return; }
        if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Shift") return;
        if (e.key === "Tab") { stopBinding(); return; }
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") { stopBinding(); return; }
        if (!Game.bindable(e.key)) { keyHint.textContent = "Letters, numbers, arrows and erase keys are taken. Try another."; return; }
        const id = binding, keys = Game.keys();
        for (const other in keys) if (other !== id && keys[other] === e.key) keys[other] = keys[id];     // two never share a key: they swap
        keys[id] = e.key;
        Settings.set("keys", keys);
        stopBinding();
        $("#key-binds").querySelector(`[data-action="${id}"]`).focus();
    }, true);
    $("#keys-reset").addEventListener("click", () => { Settings.set("keys", { ...Game.DEFAULT_KEYS }); stopBinding(); });

    // Zoom. CSS zoom on #app (the top bar and the page): it lays the page out again smaller (more fits) or bigger (easier
    // to read), like the browser's own zoom. The world's background, the effects and pop-ups are outside #app and stay
    // full-screen. 60% to 140%, today's size (100%) in the middle of the slider.
    // Zooming in has a limit that depends on the screen: the layout picks its shape from the screen's real width (the
    // CSS breakpoints at 480, 780 and 980 px), so zoom can't squeeze the page narrower than the shape it's in needs;
    // and under 500 px the board's letters are sized from the screen width, which zoom would enlarge twice. Phones
    // zoom out only (their own pinch zoom still works). It's applied when the slider is let go (the generic form
    // handler saves it); while dragging only the number changes, so the slider doesn't move under you.
    const ZOOM_MIN = 0.6, ZOOM_MAX = 1.4;
    const roomNeeded = w => (w > 980 ? 981 : w > 780 ? 781 : w > 500 ? 500 : w);
    let zoomShown = 0;
    function applyZoom() {
        // (a phone or tablet widens its page to fit anything too wide, so there the screen's own width is the one to trust)
        const width = U.touch() ? Math.min(innerWidth, screen.width || innerWidth) : innerWidth;
        const max = Math.max(1, Math.min(ZOOM_MAX, width / roomNeeded(width)));
        const z = U.clamp(Settings.get("zoom") ?? 1, ZOOM_MIN, max);
        const range = form.elements.zoom, pct = Math.round(z * 100);
        if (document.activeElement !== range) range.value = Math.round((Settings.get("zoom") ?? 1) * 100);
        $("#zoom-out").textContent = pct + "%";
        $("#zoom-reset").disabled = Math.round((Settings.get("zoom") ?? 1) * 100) === 100;
        if (z === zoomShown) return;
        zoomShown = z;
        $("#app").style.zoom = z === 1 ? "" : String(z);
        dispatchEvent(new Event("resize"));               // (canvases and layouts that measure the page measure it again)
    }
    // Your account card stays on the top row, at the right. Some worlds' letters are much wider than others', so the
    // bar measures itself and, while the card doesn't fit beside the logo, makes room to its left one step at a time
    // (app.css, "data-tight")
    const topBar = $(".top-bar"), meGroup = $(".me-group"), barLogo = $(".top-bar .logo");
    const TIGHT = 6;
    const barFits = () => Math.abs(meGroup.offsetTop + meGroup.offsetHeight / 2 - barLogo.offsetTop - barLogo.offsetHeight / 2) < 20 &&
        meGroup.offsetLeft + meGroup.offsetWidth <= topBar.clientWidth + 1;
    function fitBarNow() {
        // (the credits cover the page: measuring now would lay all of it out behind them)
        if (document.documentElement.classList.contains("credits-on")) { setTimeout(fitBar, 1000); return; }
        if (!topBar.offsetWidth) return;                              // hidden (a game is on)
        if (!topBar.hasAttribute("data-tight") && barFits()) return;  // (the usual case: nothing to change, so no restyle)
        const steps = [];
        topBar.removeAttribute("data-tight");
        while (!barFits() && steps.length < TIGHT) { steps.push(steps.length + 1); topBar.dataset.tight = steps.join(" "); }
    }
    // (the observers, the fonts and a resize can all ask at once: the bar measures itself once a frame)
    let fitQueued = false;
    function fitBar() { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitBarNow(); }); }
    const barWatch = new ResizeObserver(fitBar);
    for (const el of [topBar, barLogo, meGroup, $(".bar-group .modes")]) barWatch.observe(el);
    new MutationObserver(fitBar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-world"] });
    document.fonts.addEventListener("loadingdone", fitBar);
    addEventListener("resize", fitBar);

    form.elements.zoom.addEventListener("input", e => { $("#zoom-out").textContent = e.target.value + "%"; });
    $("#zoom-reset").addEventListener("click", () => Settings.set("zoom", 1));
    addEventListener("resize", U.debounce(applyZoom, 250));        // (a phone turned sideways can zoom in further)
    Settings.on(key => { if (key === "zoom") applyZoom(); });
    $("#zoom-card").hidden = false;
    applyZoom();
    // Reset: everything, or just the leaderboard or the campaign
    function eraseAndReload(remove) {
        Game.stopSaving();
        try { remove(); } catch (err) { /* nothing saved */ }
        location.hash = "";
        location.reload();
    }
    $("#reset-local").addEventListener("click", async () => {
        if (!(await U.ask({ title: "Erase Local Data?", text: "Your saved progress, daily scores, streaks, achievements and settings. This can't be undone.", yes: "Erase", no: "Cancel" }))) return;
        // the puzzles made here come down too: their delete keys are about to be erased
        try { await Maker.deleteAll(); }
        catch (err) { FX.toast({ icon: "⚠️", kicker: "BUILDER", title: "Not Erased", text: err.message, ms: 3600 }); return; }
        eraseAndReload(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("schmoll.")) localStorage.removeItem(k); });
    });
    $("#reset-campaign").addEventListener("click", async () => {
        if (!(await U.ask({ title: "Erase Campaign Data?", text: "Your levels, stars, coins, items, abilities, hero and story. Daily scores, streaks and achievements stay. This can't be undone.", yes: "Erase", no: "Cancel" }))) return;
        eraseAndReload(() => {
            // today's Boss attempts are kept, so erasing can't hand out fresh attempts
            const old = U.store.get("campaign", {});
            if (old.specials) U.store.set("campaign", { specials: old.specials }); else U.store.remove("campaign");
            U.store.remove("companions");
            const progress = U.store.get("progress", {});
            for (const slot of Object.keys(progress)) if (slot.startsWith("campaign-") || slot.startsWith("special-")) delete progress[slot];
            U.store.set("progress", progress);
        });
    });
    $("#reset-leaderboard").addEventListener("click", async () => {
        if (!(await U.ask({ title: "Erase Leaderboard Data?", text: "Your name and every score you've posted come off the World Leaderboard, on every day. Your own scores and stats stay on this device.", yes: "Erase", no: "Cancel" }))) return;
        try {
            await Leaderboard.eraseAll();
            FX.toast({ icon: "✓", kicker: "LEADERBOARD", title: "Leaderboard Data Erased", ms: 2600 });
        } catch (err) {
            FX.toast({ icon: "⚠️", kicker: "LEADERBOARD", title: "Not Erased", text: err.message, ms: 3200 });
        }
    });

    // ---------------------------------------------------------------------------------------------
    // Sound: every option. Built the same way in Settings > Sound and in the sound button's menu; both show
    // the same settings, so changing one moves the other (syncSound).
    // The layout: one Master Volume (with a mute button: the `sound` setting) for everything;
    // Music: Level Music (each campaign level's chill song) and Boss Music (the boss fights, the story, winning and
    // losing), sliders with no switches (0 = off; the same settings as the sliders in a level and in a boss fight);
    // Effects: All Effects and Boss Fight Effects (the bosses' moves and your abilities), plus the Typing Sounds and
    // Click Sounds switches. Sliders move in 1% steps and ignore the mouse wheel (it scrolls the page, as it should).
    // ---------------------------------------------------------------------------------------------
    const SOUND_GROUPS = [
        { key: "all", rows: [["master", "volume", "Master Volume"]] },
        { key: "music", head: "Music", rows: [["range", "levelMusicVolume", "Level Music"], ["range", "bossMusicVolume", "Boss Music"]] },
        { key: "fx", head: "Effects", rows: [["range", "fxVolume", "All Effects"], ["range", "bossFxVolume", "Boss Fight Effects"], ["switch", "typingSounds", "Typing Sounds"], ["switch", "clickSounds", "Click Sounds"]] }
    ];
    const SOUND_KEYS = new Set(["sound", ...SOUND_GROUPS.flatMap(g => g.rows.map(r => r[1]))]);
    const soundOn = key => Settings.get(key) !== false;              // the switches (older saves may not have the new ones)
    const level = key => Math.round(U.clamp(Settings.get(key) ?? 1, 0, 1) * 100);
    const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M4 9h4l5-4v14l-5-4H4z"/><path class="waves" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M16 9l6 6M22 9l-6 6"/></svg>`;
    // a short sound at the new level when a slider is let go, so you hear what you picked
    const PREVIEW = {
        volume: () => Sound.play("word"),
        fxVolume: () => Sound.play("word"),
        bossFxVolume: () => Sound.custom(() => {
            Sound.tone({ f: 196, f2: 98, d: 0.35, v: 0.3, type: "sawtooth", filt: { f: 900 }, boss: true });
            Sound.tone({ t: 0.08, f: 392, f2: 784, d: 0.3, v: 0.12, type: "triangle", boss: true });
        })
    };
    function soundControls(box) {
        box.innerHTML = "";
        for (const g of SOUND_GROUPS) {
            const group = U.el("div", { class: "snd-group", "data-group": g.key }, g.head ? U.el("h3", { class: "snd-head", text: g.head }) : null);
            for (const [kind, key, label] of g.rows) {
                if (kind === "switch") {
                    const input = U.el("input", { type: "checkbox", "data-skey": key });
                    input.addEventListener("change", () => {
                        Settings.set(key, input.checked);
                        Sound.play("toggle", input.checked);
                    });
                    group.appendChild(U.el("label", { class: "switch snd-row" + (key === "sound" ? " snd-master" : "") }, input, U.el("span", { class: "track" }), label));
                } else {
                    const input = U.el("input", { type: "range", min: "0", max: "100", step: "1", "data-skey": key, "aria-label": label });
                    const out = U.el("output", { "data-sout": key });
                    input.addEventListener("input", () => {
                        Settings.set(key, Number(input.value) / 100);
                        if (Number(input.value) > 0 && !Settings.get("sound")) Settings.set("sound", true);    // turning a volume up unmutes
                        syncSound();
                    });
                    input.addEventListener("change", () => { if (PREVIEW[key]) PREVIEW[key](); });
                    const line = U.el("div", { class: "snd-line" });
                    if (kind === "master") {                     // Master Volume's mute button: all sound off and on again
                        const mute = U.el("button", { type: "button", class: "snd-mute", "data-smute": "1", "aria-label": "Mute all sound" });
                        mute.innerHTML = SPEAKER;
                        mute.addEventListener("click", () => { Settings.set("sound", !Settings.get("sound")); if (Settings.get("sound")) Sound.play("toggle", true); syncSound(); });
                        line.appendChild(mute);
                    }
                    line.appendChild(input);
                    group.appendChild(U.el("div", { class: "range snd-row" + (kind === "master" ? " snd-master" : "") },
                        U.el("span", { class: "snd-label", text: label }), out, line));
                }
            }
            box.appendChild(group);
        }
        syncSound();
    }
    function syncSound() {
        for (const input of document.querySelectorAll("[data-skey]")) {
            const key = input.dataset.skey;
            if (input.type === "checkbox") input.checked = soundOn(key);
            else if (document.activeElement !== input) input.value = level(key);
        }
        const on = !!Settings.get("sound");
        for (const out of document.querySelectorAll("[data-sout]")) { const v = level(out.dataset.sout); out.textContent = v === 0 || (!on && out.dataset.sout === "volume") ? "Off" : v + "%"; }
        for (const b of document.querySelectorAll("[data-smute]")) { b.classList.toggle("off", !on); b.setAttribute("aria-pressed", String(!on)); b.title = on ? "Mute All Sound" : "Unmute"; }
        // muted: everything below Master is dimmed (still changeable); a slider at 0 dims its own row
        for (const g of document.querySelectorAll(".snd-group")) g.classList.toggle("dim", g.dataset.group !== "all" && !on);
        for (const r of document.querySelectorAll(".snd-row.range")) { const i = r.querySelector("[data-skey]"); r.classList.toggle("zero", !!i && level(i.dataset.skey) === 0); }
    }
    soundControls($("#sound-controls"));
    soundControls($("#sound-pop-controls"));
    Settings.on(key => { if (SOUND_KEYS.has(key)) syncSound(); });

    // ---------------------------------------------------------------------------------------------
    // The top bar: How to Play (howto.js), the world menu and the sound menu, right after Settings
    // ---------------------------------------------------------------------------------------------
    function drawTools() {
        $("#sound-toggle").classList.toggle("off", !Settings.get("sound"));
        $("#sound-toggle").title = Settings.get("sound") ? "Sound" : "Sound: Off";
    }
    // a menu that opens under its button; only one is open at a time, and a click elsewhere or Escape closes it
    const pops = [];
    function closePops() { for (const p of pops) p.set(false); }
    function popMenu(btn, pop, onOpen) {
        const set = open => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
        pops.push({ set, pop });
        btn.addEventListener("click", e => {
            e.stopPropagation();
            const open = pop.hidden;
            closePops();
            set(open);
            if (open) { if (onOpen) onOpen(); Sound.play("select"); }
        });
        document.addEventListener("pointerdown", e => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) set(false); });
        addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { e.stopPropagation(); set(false); btn.focus({ preventScroll: true }); } }, true);
        return set;
    }
    const pop = $("#world-pop");
    popMenu($("#world-toggle"), pop, () => worldCards($("#world-pop-cards"), { compact: true }));
    popMenu($("#sound-toggle"), $("#sound-pop"), syncSound);
    popMenu($("#me-more"), $("#me-pop"));
    $("#me-pop").addEventListener("click", e => {
        if (!e.target.closest("a, button")) return;
        closePops();
        if (e.target.closest("#me-collection")) Collection.open("colour");
    });
    pop.addEventListener("click", e => { if (e.target.closest(".world-card")) closePops(); });
    // Light / dark, right in the world menu (the same setting as Settings > Mode)
    const drawPopMode = () => pop.querySelectorAll(".pop-mode button").forEach(b => {
        const on = b.dataset.mode === Settings.get("theme");
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
    });
    pop.querySelectorAll(".pop-mode button").forEach(b => b.addEventListener("click", () => {
        if (Settings.get("theme") === b.dataset.mode) return;
        Settings.set("theme", b.dataset.mode);
        Sound.play("toggle", b.dataset.mode === "dark");
        worldCards($("#world-pop-cards"), { compact: true });     // the previews show the new mode
    }));
    drawPopMode();
    Settings.on(key => { if (key === "theme") drawPopMode(); });
    Settings.on(key => {
        if (key === "sound") drawTools();
        if (key === "theme") refreshWorldUI();
    });
    // every button and link gets a little "select" sound
    document.addEventListener("pointerdown", e => {
        if (!e.target.closest || e.target.closest("#board, .key, .m-face")) return;
        if (e.target.closest("button, a, label, .clues li")) Sound.play("select");
    }, true);

    // ---------------------------------------------------------------------------------------------
    // The start-up intro. It plays the very first time someone opens the game, in every world, Classic included; after
    // that only when the "Play Intro on Open" setting is on (off by default). "Reduce motion"
    // skips it, and Settings can replay it.
    //   1. PRESS START, over the live world scene: letter tiles float up past you, rays turn slowly and a ticker
    //      scrolls along the bottom.
    //   2. A shockwave, a crossword grid draws itself across the screen, and the logo builds itself out of tiles
    //      (each one landing with a puff), then a shine sweeps across it.
    //   3. The logo holds a moment, and the current world adds its own flourish before its screen transition
    //      takes you in.
    // ---------------------------------------------------------------------------------------------
    const LOGO = [];
    [..."SCHMOLL"].forEach((ch, i) => LOGO.push({ ch, r: 0, c: i }));
    [..."ROSSWORD"].forEach((ch, i) => LOGO.push({ ch, r: i + 1, c: 1 }));      // CROSSWORD goes down from SCHMOLL's C
    const TICKER = ["Five New Puzzles Every Day", "15 Worlds to Explore", "15 Bosses to Race", "A Brand New Puzzle Every Time", "Streaks, Stats and Achievements", "Free. No Ads."];

    // floating tiles for the start screen: far ones small and blurry, near ones big and sharp
    function floatingTiles(n) {
        const letters = "SCHMOLLCROSSWORD";
        return Array.from({ length: n }, (_, i) => {
            const depth = Math.random(), s = Math.round(22 + depth * 46);
            return `<i class="it-tile" style="--x:${(Math.random() * 100).toFixed(1)}vw;--s:${s}px;--d:${(-Math.random() * 16).toFixed(1)}s;--t:${(15 - depth * 7).toFixed(1)}s;` +
                `--r:${(Math.random() * 80 - 40).toFixed(0)}deg;--b:${((1 - depth) * 2.6).toFixed(1)}px;--o:${(0.3 + depth * 0.55).toFixed(2)}">${letters[i % letters.length]}</i>`;
        }).join("");
    }
    // a crossword grid that draws itself out from the middle of the screen, with black squares popping in
    function sketchGrid() {
        const W = innerWidth, H = innerHeight, G = U.clamp(Math.min(W, H) / 8, 46, 92), cx = W / 2, cy = H / 2;
        const far = Math.hypot(cx, cy);
        let out = `<svg class="intro-grid" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">`;
        for (let x = cx % G; x < W; x += G) out += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${H}" pathLength="1" style="animation-delay:${Math.round(Math.abs(x - cx) / far * 500)}ms"/>`;
        for (let y = cy % G; y < H; y += G) out += `<line x1="0" y1="${y.toFixed(1)}" x2="${W}" y2="${y.toFixed(1)}" pathLength="1" style="animation-delay:${Math.round(Math.abs(y - cy) / far * 500)}ms"/>`;
        for (let x = cx % G - G; x < W; x += G) for (let y = cy % G - G; y < H; y += G) {
            if (Math.random() > 0.09) continue;
            const d = Math.hypot(x + G / 2 - cx, y + G / 2 - cy);
            out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${G.toFixed(1)}" height="${G.toFixed(1)}" style="animation-delay:${Math.round(300 + d / far * 700)}ms"/>`;
        }
        return out + "</svg>";
    }
    // the start screen's backdrop, shared by the intro and the update notice: rays, rising tiles and a ticker, around
    // the middle part (`press`)
    function startScreen(press, ticker) {
        const items = ticker.map(t => `<span>&#9733; ${U.esc(t)}</span>`).join("");
        const tiles = { still: 0, lite: 12 }[U.motion()] ?? 26;
        return `
            <div class="intro-rays" aria-hidden="true"></div>
            <div class="intro-tiles" aria-hidden="true">${floatingTiles(tiles)}</div>
            ${press}
            <div class="intro-ticker" aria-hidden="true"><div>${items}${items}</div></div>`;
    }
    const burstColors = () => { const css = getComputedStyle(root); return ["--accent", "--accent-2", "--ink"].map(v => css.getPropertyValue(v).trim() || "#ffffff"); };
    // pressing start: a shockwave and a burst of stars from the button
    function pressBurst(box) {
        const colors = burstColors(), bp = U.center(box.querySelector(".intro-start"));
        FX.ring({ x: bp.x, y: bp.y, color: colors[0], r1: Math.hypot(innerWidth, innerHeight) * 0.6, dur: 0.9, width: 16, glow: false });
        FX.burst({ x: bp.x, y: bp.y, n: 40, colors, shape: "star", speed: [200, 700], gravity: 300, drag: 1.2, life: [0.6, 1.1], size: [3, 7] });
        FX.shake(6, 260);
        box.classList.add("go");
    }

    // pressed: the update notice already showed the start screen and its button was pressed, so the logo comes next
    async function intro(force = false, pressed = false) {
        const box = $("#intro");
        // the very first visit always gets the intro; after that only with the "Play Intro on Open" setting (off by default)
        const firstVisit = !U.store.get("introSeen", false);
        if (!pressed && !force && ((!firstVisit && !Settings.get("intro")) || U.motion() === "still")) { box.hidden = true; return false; }
        U.store.set("introSeen", true);
        root.classList.add("intro-on");
        box.hidden = false;
        Mascot.away = true;
        if (!pressed) {
            box.classList.remove("go");
            box.innerHTML = startScreen(`
                <div class="intro-press">
                    <div class="intro-mini" aria-hidden="true"><i>S</i><i>C</i><i class="b"></i><i>R</i></div>
                    <button type="button" class="intro-start">PRESS START</button>
                </div>`, TICKER);
            await new Promise(resolve => {
                const go = () => { removeEventListener("keydown", go, true); box.removeEventListener("pointerdown", go); resolve(); };
                addEventListener("keydown", go, true);
                box.addEventListener("pointerdown", go);
            });
            Sound.init();
            Sound.play("start");
            pressBurst(box);
        }
        const colors = burstColors();

        // the logo builds itself over a self-drawing grid
        box.querySelector(".intro-press").remove();
        box.querySelector(".intro-ticker").remove();
        box.insertAdjacentHTML("beforeend", sketchGrid() + `
            <div class="intro-stage">
                <div class="intro-logo" aria-label="Schmoll Crossword"></div>
            </div>`);
        const logo = box.querySelector(".intro-logo"), stage = box.querySelector(".intro-stage");
        let skipped = false;
        const skip = () => { skipped = true; };
        box.addEventListener("pointerdown", skip);
        addEventListener("keydown", skip, true);
        const pause = async ms => { for (let t = 0; t < ms && !skipped; t += 50) await U.wait(50); };
        LOGO.forEach((t, i) => {
            const tile = U.el("span", { class: "logo-tile" + (t.r === 0 && t.c === 1 ? " cross" : ""), text: t.ch, style: { gridRow: t.r + 1, gridColumn: t.c + 1, "--i": i } });
            logo.appendChild(tile);
            const from = U.pick([[0, -320], [0, 320], [-320, 0], [320, 0]]);
            tile.animate([
                { transform: `translate(${from[0]}px, ${from[1]}px) rotate(${U.rand(-120, 120)}deg) scale(.3)`, opacity: 0 },
                { transform: "translate(0,0) rotate(0) scale(1.2)", opacity: 1, offset: 0.75 },
                { transform: "none", opacity: 1 }
            ], { duration: 520, delay: 450 + i * 75, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
            setTimeout(() => {
                if (skipped) return;
                Sound.play("tile", i);
                const p = U.center(tile);
                FX.burst({ x: p.x, y: p.y, n: 7, colors, shape: "circle", speed: [60, 180], gravity: 120, drag: 2.5, life: [0.3, 0.6], size: [1.5, 3.5] });
            }, 450 + i * 75 + 390);
        });
        await pause(450 + LOGO.length * 75 + 450);
        if (!skipped) {
            stage.classList.add("landed");
            Sound.play("title");
            await pause(1100);                          // just the logo
            if (!skipped) {
                const w = Worlds.current;
                if (w.introFlourish) { try { w.introFlourish(logo); } catch (err) { console.error(err); } }
                await pause(1600);
            }
        }
        box.removeEventListener("pointerdown", skip);
        removeEventListener("keydown", skip, true);
        await FX.transition(Worlds.current.transition, () => {
            box.hidden = true;
            box.innerHTML = "";
            box.classList.remove("go");
            root.classList.remove("intro-on");
            Mascot.away = mascotInTheWay();
        });
        Game.playTitleCard();
        Mascot.react("hello", { mood: "happy" });
        return true;
    }

    // ---------------------------------------------------------------------------------------------
    // The update notice. While the big update is being built, the site opens on this start screen with one button that
    // plays the current version (on a first visit, the intro's logo comes next). Once per visit: a reload skips it.
    // Set UPDATE_NOTICE to false to turn it off.
    // ---------------------------------------------------------------------------------------------
    const UPDATE_NOTICE = false;
    const NOTICE_TICKER = ["A New Look", "Four Secret Worlds", "A Daily Archive", "Weekly Quests", "A Puzzle of the Week", "Friend Challenges", "Build Your Own Puzzles"];
    const NOTICE_SEEN = "schmoll.noticeSeen";

    // resolves to false (not shown), "intro" (the intro's logo should follow) or "done" (the game is showing)
    async function updateNotice() {
        if (!UPDATE_NOTICE) return false;
        try { if (sessionStorage.getItem(NOTICE_SEEN)) return false; } catch (err) { /* storage blocked: show it */ }
        const box = $("#intro");
        root.classList.add("intro-on");
        box.hidden = false;
        box.classList.remove("go");
        box.classList.add("notice");
        box.innerHTML = startScreen(`
            <div class="intro-press notice-press" role="dialog" aria-modal="true" aria-labelledby="notice-title" aria-describedby="notice-text">
                <div class="intro-mini" aria-hidden="true"><i>S</i><i>C</i><i class="b"></i><i>R</i></div>
                <p class="notice-kicker">Under Development</p>
                <h1 class="notice-title" id="notice-title">A Big Update Is on the Way</h1>
                <p class="notice-text" id="notice-text">Schmoll Crossword is being rebuilt. Until the new version is ready, you can still play the current one.</p>
                <button type="button" class="intro-start notice-play">Play the Current Version</button>
            </div>`, NOTICE_TICKER);
        Mascot.away = true;
        const play = box.querySelector(".notice-play");
        play.focus({ preventScroll: true });
        await new Promise(resolve => {
            // every key stays here (nothing types into the game behind); Enter or Space presses the button
            const keys = e => {
                e.stopPropagation();
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); done(); }
                else if (e.key === "Tab") { e.preventDefault(); play.focus({ preventScroll: true }); }
            };
            const done = () => { removeEventListener("keydown", keys, true); play.removeEventListener("click", done); resolve(); };
            addEventListener("keydown", keys, true);
            play.addEventListener("click", done);
        });
        try { sessionStorage.setItem(NOTICE_SEEN, "1"); } catch (err) { /* it only shows again on the next reload */ }
        Sound.init();
        Sound.play("start");
        pressBurst(box);
        box.classList.remove("notice");
        const firstVisit = !U.store.get("introSeen", false);
        if ((firstVisit || Settings.get("intro")) && U.motion() !== "still") return "intro";
        await FX.transition(Worlds.current.transition, () => {
            box.hidden = true;
            box.innerHTML = "";
            box.classList.remove("go");
            root.classList.remove("intro-on");
            Mascot.away = mascotInTheWay();
        });
        Game.playTitleCard();
        Mascot.react("hello", { mood: "happy" });
        return "done";
    }

    // ---------------------------------------------------------------------------------------------
    // Start
    // ---------------------------------------------------------------------------------------------
    // a secret world picked while it was open for testing goes back to Classic until it's really unlocked
    { const d = Worlds.byId[Settings.get("design")], plain = Worlds.list.find(w => w.plain);
      if (d && d.secret && !Campaign.secretOpen(d.id) && plain) Settings.set("design", plain.id); }
    Worlds.use(Settings.get("design"));
    refreshWorldUI();
    drawTools();
    addEventListener("hashchange", showView);
    showView();
    updateNotice().then(shown => {
        if (shown === "done") return;
        intro(false, shown === "intro").then(played => {
            if (!played) setTimeout(() => Mascot.react("hello", { mood: "happy" }), 900);
            if (!shown) setTimeout(Changelog.offer, 600);       // not on a visit that opened on the update page
        });
    });

    // boot.js moved a damaged save aside: say which part started fresh
    if (window.SCHMOLL_DAMAGED) {
        const NAMES = { settings: "Your settings", progress: "Puzzles in progress", dailyScores: "Daily scores", achievements: "Achievements", weekly: "Puzzle of the Week results", maker: "The Builder's draft",
            campaign: "Campaign progress", companions: "Companion stories", leaderboard: "Your leaderboard name" };
        const parts = window.SCHMOLL_DAMAGED.map(k => NAMES[k] || k);
        setTimeout(() => FX.toast({ icon: "⚠️", kicker: "SAVING", title: "A Damaged Save Was Reset", ms: 9000,
            text: parts.join(", ") + (parts.length === 1 ? " couldn't be read, so it starts fresh." : " couldn't be read, so they start fresh.") }), 2500);
    }

    return { switchWorld, showView, intro };
})();
