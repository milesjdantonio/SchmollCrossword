// The World Leaderboard: today's dailies, posted under the name you set on your account page, ranked by each
// player's total points for the day.
//
//   Leaderboard.after(record, box)   on the results screen: post this daily (or point to Account to set a name)
//   Leaderboard.afterWeek(week, record, box)   the same for the Puzzle of the Week, which has its own board a week
//   Leaderboard.drawHome(el, count)  the Home card: today's top 50 in two columns, your place, and the player count
//   Leaderboard.drawFull(el)         the Stats page: today's top 50, this week, or the Puzzle of the Week
//   Leaderboard.drawFull(el, { friends: true })   the same three, with only you and your friends (friends.js)
//   Leaderboard.setName(name)        the account page: check a new name, put it on your scores, post what's waiting
//
// The server (LeaderboardController.java) checks the name, works out the points itself and keeps one entry per daily.
// Names are only ever put on the page with textContent, never as HTML.

const Leaderboard = (() => {
    // words of letters (' or - inside one, a full stop after), single spaces between, 16 characters at most
    const NAME_MAX = 16, NAME = /^\p{L}(?:\p{L}|['-](?=\p{L}))*\.?(?: \p{L}(?:\p{L}|['-](?=\p{L}))*\.?)*$/u;
    // a random id for this browser, made the first time you set a name or add a friend; it ties your dailies together, is
    // never shown and never goes in an address. knownId: the one there is, or null.
    const knownId = () => {
        const id = U.store.get("player", null);
        return id && /^[a-zA-Z0-9-]{16,64}$/.test(id) ? id : null;
    };
    function playerId() {
        let id = knownId();
        if (!id) {
            id = crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
            U.store.set("player", id);
        }
        return id;
    }
    function me() {
        const o = U.store.get("leaderboard", {});
        if (!o.name && o.first) o.name = o.initial ? `${o.first} ${o.initial}.` : o.first;      // (saved as two boxes before)
        return o;
    }
    const saveMe = o => U.store.set("leaderboard", { ...me(), ...o });
    const myName = () => me().name || "";
    const toAccount = text => U.el("a", { class: "lb-link", href: "#account", text });
    const dateOf = day => `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`;
    const todayKey = () => { const d = new Date(); return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };

    // your icon and banner (collection.js), as the board stores them
    const lookIds = () => { const l = typeof Collection !== "undefined" ? Collection.look() : {}; return { icon: l.icon ? l.icon.id : "", banner: l.banner ? l.banner.id : "" }; };
    // changed them after posting today: today's board takes the new look (a moment later, so trying several sends one)
    let lookTimer = 0;
    document.addEventListener("schmoll:look", () => {
        clearTimeout(lookTimer);
        if (!Object.keys(me().posted || {}).some(k => k.startsWith(todayKey()))) return;
        lookTimer = setTimeout(() => {
            fetch("/api/leaderboard/look", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ player: playerId(), date: dateOf(todayKey()), ...lookIds() }) }).catch(() => { /* the next post carries it */ });
        }, 1500);
    });

    // A start ticket for a daily that's just begun (the server signs when it started, so a posted time can be
    // checked); null if the server can't be reached (the score still counts, without the speed bonus)
    async function ticket(day, difficulty) {
        try {
            const r = await fetch("/api/leaderboard/start", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date: dateOf(day), difficulty }) });
            return r.ok ? (await r.json()).ticket || null : null;
        } catch (err) {
            return null;
        }
    }

    async function weekTicket(week) {
        try {
            const r = await fetch("/api/weekly/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: week }) });
            return r.ok ? (await r.json()).ticket || null : null;
        } catch (err) {
            return null;
        }
    }
    async function send(url, body) {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) {
            let msg = r.status === 429 ? "Too many posts. Try again later." : "Couldn't post your score.";
            try { const j = await r.json(); if (j && typeof j.message === "string" && r.status === 400) msg = j.message; } catch (err) { /* not JSON */ }
            throw new Error(msg);
        }
        return r.json();
    }
    // this week's big puzzle, posted to the week's own board
    async function postWeek(week, rec) {
        const n = me();
        const board = await send("/api/weekly/board", { player: playerId(), name: n.name, date: week, difficulty: "weekly", seconds: Math.max(1, rec.seconds),
            checked: rec.checked || 0, revealed: rec.revealed || 0, ticket: rec.ticket || undefined, ...lookIds() });
        saveMe({ postedWeek: week });
        return board;
    }

    // post one saved daily ({ key: "20261009-easy", seconds, checked, revealed, stars, ticket }); resolves to the board
    async function post(rec) {
        const n = me(), [day, difficulty] = rec.key.split("-");
        const board = await send("/api/leaderboard", { player: playerId(), name: n.name, date: dateOf(day), difficulty, seconds: rec.seconds,
            checked: rec.checked || 0, revealed: rec.revealed || 0, stars: rec.stars || undefined, attempts: rec.attempts || undefined, ticket: rec.ticket || undefined, ...lookIds() });
        const posted = me().posted || {};
        posted[rec.key] = rec.points || true;                // (the Daily Boss can be posted again with a better score)
        saveMe({ posted: Object.fromEntries(Object.entries(posted).filter(([k]) => k.slice(0, 8) >= todayKey().slice(0, 6) + "01")) });   // keep a month
        return board;
    }
    // today's other dailies that weren't posted yet (solved before you picked a name)
    async function postRest(scores) {
        const posted = me().posted || {}, day = todayKey();
        let board = null;
        for (const [key, s] of Object.entries(scores)) {
            const done = posted[key] === true || (typeof posted[key] === "number" && posted[key] >= s.points);
            if (key.slice(0, 8) !== day || done || s.surrendered || typeof s.checked !== "number") continue;
            try { board = await post({ key, ...s }); } catch (err) { /* skip that one */ }
        }
        return board;
    }

    // Remove My Name (the privacy notice): the server deletes everything this browser posted, on every day, and the
    // name is forgotten here too, so nothing is posted again until a new name is picked
    async function forget() {
        if (!knownId()) { U.store.set("leaderboard", {}); return 0; }
        const r = await fetch("/api/leaderboard/forget", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player: playerId() }) });
        if (!r.ok) throw new Error(r.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the leaderboard. Try again later.");
        U.store.set("leaderboard", {});
        document.dispatchEvent(new CustomEvent("schmoll:name"));
        return (await r.json()).removed;
    }
    // Settings > Erase Leaderboard Data: the same, and this browser gets a new player id. If the server can't be
    // reached nothing is erased here either, so the id that can still remove those scores isn't lost.
    async function eraseAll() {
        await forget();
        U.store.remove("leaderboard");
        U.store.remove("player");
    }
    async function askForget(after) {
        const ok = await U.ask({ title: "Remove Your Name?", text: "Your name and every score you've posted are deleted from the leaderboard, on every day. Your own stats stay on this device.", yes: "Remove", no: "Keep" });
        if (!ok) return;
        try { await forget(); FX.toast({ icon: "✓", kicker: "LEADERBOARD", title: "Your Name Was Removed", ms: 2600 }); }
        catch (err) { FX.toast({ icon: "⚠️", kicker: "LEADERBOARD", title: "Not Removed", text: err.message, ms: 3200 }); }
        if (after) after();
    }

    // A new name from the account page. The server checks it and puts it on every score already up; then anything
    // solved before there was a name is posted. Resolves to the name as saved.
    async function setName(typed) {
        const name = typed.trim().replace(/\s+/g, " ");
        if (name.length > NAME_MAX || !NAME.test(name)) throw new Error(`Letters and spaces only, up to ${NAME_MAX}.`);
        let r;
        try { r = await fetch("/api/leaderboard/name", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player: playerId(), name }) }); }
        catch (err) { throw new Error("Couldn't reach the leaderboard. Try again later."); }
        const said = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 400 && typeof said.message === "string" ? said.message : r.status === 429 ? "Too many changes. Try again later." : "Couldn't save your name.");
        saveMe({ name: typeof said.name === "string" ? said.name : name, first: undefined, initial: undefined });
        document.dispatchEvent(new CustomEvent("schmoll:name"));
        await postWaiting();
        return myName();
    }

    // a player on the board: their icon, and their name on their banner. Only ids this game knows are drawn;
    // a row's icon and banner move while it's pointed at (a board of moving banners kept the whole page busy).
    function who(r, live) {
        const known = (id, kind) => (typeof Collection !== "undefined" && typeof id === "string" && Object.hasOwn(Collection.ITEMS, id) && Collection.ITEMS[id].kind === kind ? Collection.ITEMS[id] : null);
        const icon = known(r.icon, "icon"), banner = known(r.banner, "banner");
        return U.el("span", { class: "lb-who" + (banner ? " has-banner" : "") },
            banner ? Cosmetics.banner(banner, { live }) : null,
            icon ? Cosmetics.icon(icon, { live }) : U.el("span", { class: "lb-initial", "aria-hidden": "true", text: String(r.name || "").charAt(0) }),
            U.el("span", { class: "lb-name", text: r.name }));
    }

    // the board as a list (names as text only); columns: 2 lays a long list out in two columns, top to bottom
    // (week: each row says how many dailies it adds up instead of which ones)
    function list(board, max, { columns = 1, week = false, puzzle = false, empty = "" } = {}) {
        const rows = (board.top || []).slice(0, max);
        const two = columns === 2 && rows.length > 6;
        const ol = U.el("ol", { class: "lb-list" + (two ? " two" : ""), style: two ? { "--rows": String(Math.ceil(rows.length / 2)) } : null });
        for (const r of rows) ol.appendChild(U.el("li", { class: "lb-row" + (board.you && board.you.rank === r.rank ? " me" : "") },
            U.el("span", { class: "lb-rank", text: String(r.rank) }), who(r),
            U.el("span", { class: "lb-dailies", text: week ? `${(r.dailies || []).length} ${(r.dailies || []).length === 1 ? "Daily" : "Dailies"}`
                : puzzle ? "" : (r.dailies || []).map(d => ({ easy: "E", medium: "M", hard: "H", challenge: "★", boss: "⚔" })[d] || "").join(" ") }),
            U.el("b", { class: "lb-points", text: r.points + " pts" })));
        if (!rows.length) ol.appendChild(U.el("li", { class: "lb-empty", text: empty || (week || puzzle ? "No scores yet this week. Be the first." : "No scores yet today. Be the first.") }));
        // your place when it's below the list: its own row underneath (in two columns it runs under both)
        if (board.you && !rows.some(r => r.rank === board.you.rank)) {
            const far = U.el("li", { class: "lb-row me far" },
                U.el("span", { class: "lb-rank", text: String(board.you.rank) }), who(board.you),
                U.el("span", { class: "lb-dailies", text: "" }), U.el("b", { class: "lb-points", text: board.you.points + " pts" }));
            if (!two) ol.appendChild(far);
            else return U.el("div", { class: "lb-wrap" }, ol, U.el("ol", { class: "lb-list lb-you", start: String(board.you.rank) }, far));
        }
        return ol;
    }
    async function fetchBoard(span = "today", friends = false) {
        const path = { today: "/api/leaderboard", week: "/api/leaderboard/week", puzzle: "/api/weekly/board" }[span];
        if (friends) await Friends.sync();                           // (removals both ways, before the board is asked for)
        const r = friends ? await fetch("/api/friends/board", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ player: playerId(), date: dateOf(todayKey()), codes: Friends.codes(), span }) })
            : await fetch(`${path}?date=${dateOf(todayKey())}`, knownId() ? { headers: { "X-Player": knownId() } } : undefined);
        if (!r.ok) throw new Error("offline");
        return r.json();
    }

    // the results screen of a counted daily: post it, or say where to set a name
    const askName = () => U.el("p", { class: "lb-line" }, "Set your name in ", toAccount("Account"), " to post this score.");
    function after(rec, box) {
        const head = () => U.el("small", { class: "lb-kicker", text: "WORLD LEADERBOARD" });
        const say = (...parts) => { box.innerHTML = ""; box.append(head(), ...parts); };
        if (!myName() || me().off === true) { say(askName()); return; }
        say(U.el("p", { class: "lb-line", text: "Posting…" }));
        (async () => { let board = await post(rec); board = (await postRest(Game.scores())) || board; return board; })().then(board => {
            const you = board && board.you;
            say(U.el("p", { class: "lb-line", text: you ? `${you.name} is #${you.rank} of ${board.players} today, with ${you.points} pts.` : "Posted." }),
                U.el("a", { class: "lb-link", href: "#stats", text: "See the Leaderboard ›", onclick: () => StatsPage.want("leaderboard") }));
        }, e => say(U.el("p", { class: "lb-line", text: e.message })));
    }

    function afterWeek(week, rec, box) {
        const head = () => U.el("small", { class: "lb-kicker", text: "PUZZLE OF THE WEEK BOARD" });
        const say = (...parts) => { box.innerHTML = ""; box.append(head(), ...parts); };
        if (!myName() || me().off === true) { say(askName()); return; }
        say(U.el("p", { class: "lb-line", text: "Posting…" }));
        postWeek(week, rec).then(board => {
            const you = board && board.you;
            say(U.el("p", { class: "lb-line", text: you ? `${you.name} is #${you.rank} of ${board.players} this week, with ${you.points} pts.` : "Posted." }),
                U.el("a", { class: "lb-link", href: "#stats", text: "See the Leaderboard ›", onclick: () => { span = "puzzle"; StatsPage.want("leaderboard"); } }));
        }, e => say(U.el("p", { class: "lb-line", text: e.message })));
    }
    // a name just set: today's dailies go up, and this week's puzzle, if they were solved before there was one
    async function postWaiting() {
        await postRest(Game.scores());
        const week = weekKey(new Date()), rec = Game.weeklyRecords()[week];
        if (rec && !rec.surrendered && me().postedWeek !== week) { try { await postWeek(week, rec); } catch (err) { /* its time has passed */ } }
    }

    // the board couldn't be loaded: say so, with a button to try again
    function offline(box, again) {
        box.innerHTML = "";
        box.append(U.el("p", { class: "lb-line", text: navigator.onLine === false ? "You're offline, so the leaderboard can't load." : "The leaderboard can't be reached right now." }),
            U.el("button", { type: "button", class: "btn", text: "Try Again", onclick: again }));
        addEventListener("online", again, { once: true });
    }
    // Home: today's top 50 across the bottom of the page
    async function drawHome(el, count) {
        if (!el) return;
        try {
            const board = await fetchBoard();
            el.innerHTML = "";
            el.appendChild(list(board, 50, { columns: 2 }));
            if (count) count.textContent = board.players ? `${board.players} ${board.players === 1 ? "Player" : "Players"} Today` : "";
            if (!myName()) el.appendChild(U.el("p", { class: "lb-hint" }, "To join, set your name in ", toAccount("Account"), "."));
        } catch (err) { offline(el, () => drawHome(el, count)); if (count) count.textContent = ""; }
    }
    let span = "today";                                 // which board the Stats tab shows: "today", "week" or "puzzle"
    async function drawFull(el, { friends = false } = {}) {
        if (!el) return;
        el.innerHTML = "";
        const week = span === "week", puzzle = span === "puzzle";
        const pick = U.el("div", { class: "lb-switch", role: "group", "aria-label": "Which leaderboard" }, ...[["today", "Today"], ["week", "This Week"], ["puzzle", "Weekly Puzzle"]].map(([k, label]) =>
            U.el("button", { type: "button", class: span === k ? "on" : "", "aria-pressed": String(span === k), text: label,
                onclick: () => { if (span === k) return; Sound.play("select"); span = k; drawFull(el, { friends }); } })));
        const head = U.el("header", { class: "card-head" }, U.el("h2", { text: friends ? "Friends Leaderboard" : "World Leaderboard" }), pick);
        el.appendChild(head);
        if (friends && !Friends.codes().length) {
            el.appendChild(U.el("div", { class: "lb-body" }, U.el("p", { class: "lb-line" }, "Add friends in ", toAccount("Account"), " to race them here.")));
            return;
        }
        const body = U.el("div", { class: "lb-body", text: "Loading…" });
        el.appendChild(body);
        try {
            const shown = span, board = await fetchBoard(shown, friends);
            if (!body.isConnected || shown !== span) return;  // another board was picked meanwhile
            body.textContent = "";
            body.appendChild(U.el("p", { class: "lb-count", text: `${board.players} ${board.players === 1 ? "Player" : "Players"} ${week ? "Since Sunday" : puzzle ? "This Week" : "Today"}` }));
            body.appendChild(list(board, 51, { week, puzzle, empty: friends ? `Neither you nor your friends have posted ${week || puzzle ? "this week" : "today"}.` : "" }));
            const edit = U.el("div", { class: "lb-me" });
            if (friends) {
                edit.appendChild(myName() ? U.el("span", {}, "Add or remove friends in ", toAccount("Account"), ".")
                    : U.el("span", {}, "Set your name in ", toAccount("Account"), " to appear here."));
                body.appendChild(edit);
                return;
            }
            edit.appendChild(myName() ? U.el("span", {}, `Posting as ${myName()} `, toAccount("Change it in Account"))
                : U.el("span", {}, "Set your name in ", toAccount("Account"), " to post your dailies."));
            if (myName()) edit.appendChild(U.el("button", { type: "button", class: "link-btn lb-forget", text: "Remove My Name", onclick: () => askForget(() => drawFull(el)) }));
            body.appendChild(edit);
        } catch (err) { offline(body, () => drawFull(el, { friends })); }
    }

    return { after, afterWeek, weekTicket, drawHome, drawFull, who, setName, myName, playerId, askForget, eraseAll, ticket, hasName: () => !!myName(), NAME_MAX };
})();
