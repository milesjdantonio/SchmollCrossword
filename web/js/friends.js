// Friends. Every player has a friend code; adding someone's code shows their name and posted scores, here on the
// account page and on Leaderboard > Friends Leaderboard. The list stays in this browser; removing someone also tells the server, so you come off their list too. The code can't be used to post or
// remove anything (LeaderboardController.java makes it from the player id and can't be turned back into it).
//
//   Friends.draw()      the account page's Friends card
//   Friends.codes()     the codes this browser has added
//   Friends.add(typed)  check a code and add it; resolves to their name ("" if they haven't posted yet)
//   Friends.sync()      ask the server what it holds: applies removals both ways
//   /?friend=CODE       an invite link: adds that player and opens the account page
const Friends = (() => {
    const MAX = 50;
    const tidy = s => String(s || "").replace(/[\s-]/g, "").toUpperCase();
    const pretty = code => code.slice(0, 4) + "-" + code.slice(4);
    const list = () => {
        const f = U.store.get("friends", []);
        return Array.isArray(f) ? f.filter(x => x && /^[A-Z2-9]{8}$/.test(x.code)).slice(0, MAX) : [];
    };
    const codes = () => list().map(f => f.code);
    const save = l => U.store.set("friends", l);
    // people removed here that the server hasn't been told about yet; it tells each of them on their next visit
    const pending = () => { const p = U.store.get("friendRemovals", []); return Array.isArray(p) ? p.filter(c => /^[A-Z2-9]{8}$/.test(c)).slice(0, 200) : []; };
    async function tell() {
        for (const code of pending()) {
            try {
                const r = await fetch("/api/friends/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player: Leaderboard.playerId(), code }) });
                if (r.ok || r.status === 400) U.store.set("friendRemovals", pending().filter(c => c !== code)); else break;
            } catch (err) { break; }
        }
    }
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

    // what the server holds on these codes: { code: yours, friends: [...] }
    async function look(wanted) {
        let r;
        try {
            r = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ player: Leaderboard.playerId(), date: today(), codes: wanted }) });
        } catch (err) { throw new Error("Couldn't reach the server. Try again later."); }
        const said = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 400 && typeof said.message === "string" ? said.message : r.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the server. Try again later.");
        // someone who removed you comes off your list too
        if (Array.isArray(said.gone) && said.gone.length) { const gone = new Set(said.gone); save(list().filter(f => !gone.has(f.code))); }
        tell();
        return said;
    }
    // asks the server what it holds, which also applies removals and sends yours
    const sync = () => look(codes()).catch(() => {});

    async function add(typed) {
        const code = tidy(typed);
        if (code.length !== 8) throw new Error("A friend code is 8 letters and numbers.");
        if (codes().includes(code)) throw new Error("You've already added them.");
        if (list().length >= MAX) throw new Error(`You can add up to ${MAX} friends.`);
        const said = await look([code]);
        if (said.code === code) throw new Error("That's your own code.");
        U.store.set("friendRemovals", pending().filter(c => c !== code));
        const name = said.friends && said.friends[0] ? said.friends[0].name : "";
        save([...list().filter(f => f.code !== code), { code, name }]);
        return name;
    }

    async function remove(f) {
        const ok = await U.ask({ title: "Remove Friend?", text: `${f.name || pretty(f.code)} comes off your list and your Friends Leaderboard.`, yes: "Remove", no: "Keep" });
        if (!ok) return;
        save(list().filter(x => x.code !== f.code));
        U.store.set("friendRemovals", [...new Set([...pending(), f.code])]);
        tell();                                              // (they come off your list now and theirs when they next open the site)
        note = null;
        draw();
    }

    // retire the code and take the next one
    async function renew() {
        const ok = await U.ask({ title: "New Friend Code?", text: "Your old code and invite links stop working. People who added you stop seeing your scores until you send them the new one.", yes: "New Code", no: "Keep" });
        if (!ok) return;
        try {
            const r = await fetch("/api/friends/new-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player: Leaderboard.playerId() }) });
            if (!r.ok) throw new Error();
            mine = (await r.json()).code || "";
        } catch (err) {
            FX.toast({ icon: "⚠️", kicker: "FRIENDS", title: "Code Not Changed", text: "Couldn't reach the server. Try again later.", ms: 3600 });
            return;
        }
        draw();
    }

    const link = code => `${location.origin}/?friend=${code}`;
    async function copy(code, button) {
        if (navigator.share && U.touch()) {
            try { await navigator.share({ title: "Schmoll Crossword", text: "Add me as a friend on Schmoll Crossword.", url: link(code) }); return; }
            catch (err) { if (err && err.name === "AbortError") return; }
        }
        try {
            await navigator.clipboard.writeText(link(code));
            button.textContent = "Link Copied";
        } catch (err) {
            const box = U.el("input", { class: "fr-link", readonly: true, "aria-label": "Your invite link" });
            box.value = link(code);
            button.replaceWith(box);
            box.select();
        }
    }

    // ---- the account page's card ----
    let note = null, draft = "", turn = 0;
    const figure = (label, value) => U.el("div", {}, U.el("dd", { text: String(value) }), U.el("dt", { text: label }));
    function row(f) {
        const name = f.name || pretty(f.code);
        return U.el("li", { class: "fr-friend" },
            U.el("div", { class: "fr-top" }, Leaderboard.who({ name, icon: f.icon, banner: f.banner }, false),
                U.el("button", { type: "button", class: "link-btn fr-remove", text: "Remove", "aria-label": "Remove " + name, onclick: () => remove(f) })),
            f.days === 0 ? U.el("p", { class: "fr-small", text: "No scores posted in the last 30 days." })
                : f.days === undefined ? null
                : U.el("dl", { class: "fr-figures" }, figure("Today", f.today), figure("This Week", f.week), figure("Days Played", f.days), figure("Day Streak", f.streak)));
    }

    function yours(code) {
        if (!Leaderboard.hasName()) return U.el("p", { class: "fr-small", text: "Save a name above to get your friend code." });
        const button = U.el("button", { type: "button", class: "btn small", text: "Copy Invite Link", disabled: !code });
        button.addEventListener("click", () => { Sound.play("select"); copy(code, button); });
        return U.el("div", { class: "fr-mine" },
            U.el("div", {}, U.el("span", { class: "fr-label", text: "Your Code" }), U.el("b", { class: "fr-code", text: code ? pretty(code) : "…" })),
            button,
            U.el("p", { class: "fr-small" }, "Anyone with your code can see the scores you post. ",
                code ? U.el("button", { type: "button", class: "link-btn fr-renew", text: "New Code", onclick: renew }) : null));
    }

    function addForm() {
        const input = U.el("input", { type: "text", id: "friend-code", maxlength: 12, autocomplete: "off", spellcheck: "false", placeholder: "ABCD-EFGH", value: draft });
        const button = U.el("button", { type: "submit", class: "btn primary", text: "Add" });
        const said = U.el("p", { class: "name-note" + (note && note.bad ? " bad" : ""), "aria-live": "polite", text: note ? note.text : "" });
        const form = U.el("form", { class: "name-card fr-add" }, U.el("label", { for: "friend-code", text: "Add a Friend" }), U.el("div", { class: "name-row" }, input, button), said);
        input.addEventListener("input", () => { draft = input.value; });
        form.addEventListener("keydown", e => e.stopPropagation());
        form.addEventListener("submit", async e => {
            e.preventDefault();
            if (!input.value.trim()) { input.focus(); return; }
            button.disabled = true; said.classList.remove("bad"); said.textContent = "Adding…";
            try { const name = await add(input.value); note = { text: name ? `Added ${name}.` : "Added. Their scores show once they post one." }; draft = ""; Sound.play("select"); }
            catch (err) { note = { text: err.message, bad: true }; }
            draw();
        });
        return form;
    }

    function paint(card, code, friends, problem) {
        card.replaceChildren(...[
            U.el("h2", { text: "Friends" }),
            yours(code),
            addForm(),
            problem ? U.el("p", { class: "name-note bad", role: "alert", text: problem }) : null,
            friends.length ? U.el("ul", { class: "fr-list" }, ...friends.map(row)) : U.el("p", { class: "fr-small", text: "No friends added yet." }),
            friends.length ? U.el("a", { class: "btn", href: "#stats", text: "Friends Leaderboard", onclick: () => StatsPage.want("friends") }) : null
        ].filter(Boolean));
    }

    // the card, first with what this browser remembers, then with what the server holds
    let mine = "";
    async function draw() {
        const card = document.getElementById("friends-card");
        if (!card) return;
        const now = ++turn;
        paint(card, mine, list(), "");
        if (!Leaderboard.hasName() && !list().length) return;
        try {
            const said = await look(codes());
            if (now !== turn) return;
            mine = said.code || "";
            const gone = new Set(said.gone || []);
            const friends = (Array.isArray(said.friends) ? said.friends : []).filter(f => !gone.has(f.code));
            // keep their latest names for next time (a friend who hasn't posted lately keeps the one we had)
            const names = new Map(friends.map(f => [f.code, f.name]));
            save(list().map(f => ({ code: f.code, name: names.get(f.code) || f.name || "" })));
            const typing = document.activeElement && document.activeElement.id === "friend-code";
            paint(card, mine, friends.map(f => ({ ...f, name: f.name || (list().find(x => x.code === f.code) || {}).name || "" })), "");
            if (typing) card.querySelector("#friend-code").focus();
        } catch (err) {
            if (now === turn) paint(card, mine, list(), err.message);
        }
    }
    // a new name, or none: the code is asked for again (Erase Leaderboard Data gives a new one)
    document.addEventListener("schmoll:name", () => { mine = ""; if (U.view() === "account") draw(); });

    // an invite link: add them, tidy the address (so a reload doesn't add them again) and show the account page
    addEventListener("load", () => {
        const query = new URLSearchParams(location.search), invited = query.get("friend");
        if (invited === null) return;
        query.delete("friend");
        history.replaceState(null, "", location.pathname + (String(query) ? "?" + query : "") + "#account");
        dispatchEvent(new HashChangeEvent("hashchange"));
        add(invited).then(name => {
            FX.toast({ icon: "✓", kicker: "FRIENDS", title: name ? `${name} Added` : "Friend Added", ms: 2800 });
        }, err => {
            note = { text: err.message, bad: true };
            FX.toast({ icon: "⚠️", kicker: "FRIENDS", title: "Not Added", text: err.message, ms: 3600 });
        }).finally(() => { if (U.view() === "account") draw(); });
    });

    return { draw, codes, add, sync };
})();
