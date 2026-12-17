// Friend challenges: a link to the same daily and the result to beat. Nothing about it is kept on the server: the
// friend's time and hints are numbers in the link, and the browser that opens it remembers them. Whoever finishes
// sees both results side by side, and can send a link back, so the first player gets the comparison too.
//
//   Challenge.accept(date, kind, "125.0.0")   a link was opened (returns false if the numbers are bad)
//   Challenge.opened(date, kind)              shows the comparison at once if this puzzle is already solved
//   Challenge.result(info, puzzle)            the comparison for the results card, or null
//   Challenge.button(link, text)              the share sheet's "Challenge a Friend"
//
// Fewer squares revealed wins, then fewer checked, then the faster time. Text goes in with textContent only.
export function startChallenge() {
    const KINDS = ["easy", "medium", "hard", "challenge"], KEEP = 30;
    const keyOf = (date, kind) => date.replace(/-/g, "") + "-" + kind;
    const all = () => { const a = U.store.get("challenges", null); return a && typeof a === "object" ? a : {}; };
    const iso = day => `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`;

    function parse(text) {
        const m = /^(\d{1,5})\.(\d{1,3})\.(\d{1,3})$/.exec(text || "");
        if (!m) return null;
        const [t, c, r] = m.slice(1).map(Number);
        return t <= 86399 && c <= 400 && r <= 400 ? { t, c, r } : null;
    }
    function accept(date, kind, text) {
        const them = parse(text);
        if (!them || !KINDS.includes(kind) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
        const a = all(), k = keyOf(date, kind);
        delete a[k];                                        // (newest last)
        a[k] = them;
        for (const old of Object.keys(a).slice(0, -KEEP)) delete a[old];
        U.store.set("challenges", a);
        sync();
        return true;
    }
    const get = (date, kind) => { const them = all()[keyOf(date, kind)]; return them || null; };
    function saved(date, kind) {
        const k = keyOf(date, kind), r = Game.scores()[k] || Game.archiveRecords()[k];
        return r && typeof r.seconds === "number" ? { t: r.seconds, c: r.checked || 0, r: r.revealed || 0, gave: !!r.surrendered } : null;
    }
    // > 0: you win; < 0: your friend does; 0: level
    const compare = (me, them) => (me.gave ? -1 : them.r - me.r || them.c - me.c || them.t - me.t);
    const hints = x => (x.c || x.r ? [x.c ? `${x.c} Checked` : "", x.r ? `${x.r} Revealed` : ""].filter(Boolean).join(", ") : "No Hints");

    function card(me, them) {
        const k = compare(me, them);
        const side = (name, x, win) => U.el("div", { class: "ch-side" + (win ? " win" : "") }, U.el("span", { text: name }),
            U.el("b", { text: x.gave ? "Gave Up" : U.fmtTime(x.t) }), U.el("small", { text: x.gave ? "Revealed the puzzle" : hints(x) }));
        return U.el("section", { class: "ch-card" },
            U.el("h3", { text: k > 0 ? "You Beat Your Friend" : k < 0 ? "Your Friend Wins This One" : "A Dead Heat" }),
            U.el("div", { class: "ch-sides" }, side("You", me, k > 0), side("Friend", them, k < 0)),
            U.el("p", { text: "Fewer reveals wins, then fewer checks, then the faster time." }));
    }

    // the link to send: this result's own link, marked as a challenge
    async function send(link, button) {
        const url = link + "&vs=1";
        if (navigator.share && U.touch()) {
            try { await navigator.share({ title: "Schmoll Crossword", text: "Can you beat my time?", url }); return; }
            catch (err) { if (err && err.name === "AbortError") return; }
        }
        try {
            await navigator.clipboard.writeText(url);
            button.textContent = "Link Copied";
        } catch (err) {
            const box = U.el("input", { class: "ch-link", readonly: true, "aria-label": "Challenge link" });
            box.value = url;
            button.replaceWith(box);
            box.select();
        }
    }
    function button(link) {
        if (!link || /\/boss\?/.test(link)) return null;     // (the Boss is attempts and stars, not one result)
        const b = U.el("button", { type: "button", class: "btn", text: "Challenge a Friend" });
        b.addEventListener("click", () => send(link, b));
        return b;
    }

    const where = p => (p && (p.mode === "daily" || p.mode === "archive") && KINDS.includes(p.difficulty)
        ? { date: p.mode === "archive" ? p.date : iso(String(Math.floor(p.seed / 10))), kind: p.difficulty } : null);
    function result(info, p) {
        const at = where(p), them = at && get(at.date, at.kind);
        if (!them) return null;
        return card({ t: info.seconds, c: info.checked || 0, r: info.revealed || 0, gave: !!info.surrendered }, them);
    }
    // opened a challenge for a puzzle you've already finished: the comparison, straight away
    function opened(date, kind) {
        const me = saved(date, kind), them = get(date, kind);
        if (!me || !them) return false;
        const link = `${location.origin}/r/${date}/${kind}?t=${me.t}&c=${me.c}&r=${me.r}`;
        const close = () => { U.dialog.close(modal); removeEventListener("keydown", onKey, true); modal.remove(); };
        const onKey = e => { if (e.key === "Escape" && U.dialog.top(modal)) { e.preventDefault(); e.stopPropagation(); close(); } };
        const done = U.el("button", { type: "button", class: "btn primary", text: "Done", onclick: () => close() });
        const modal = U.el("div", { class: "results ask-modal share-modal in", role: "dialog", "aria-modal": "true", "aria-label": "Challenge result" },
            U.el("div", { class: "res-card ask-card" }, card(me, them), U.el("div", { class: "res-actions" }, done, me.gave ? null : button(link))));
        modal.addEventListener("pointerdown", e => { if (e.target === modal) close(); });
        addEventListener("keydown", onKey, true);
        U.dialog.open(modal);
        document.getElementById("overlay").appendChild(modal);
        setTimeout(() => done.focus({ preventScroll: true }), 50);
        return true;
    }

    // the strip over a puzzle you've been challenged on: what there is to beat
    const strip = U.el("div", { class: "ch-strip", hidden: true });
    document.getElementById("puzzle").before(strip);
    function sync() {
        const view = U.view(), p = typeof Game !== "undefined" && Game.state.puzzle;
        const at = (view === "daily" || view === "past") && p && !Game.state.solved ? where(p) : null;
        const them = at && get(at.date, at.kind);
        strip.hidden = !them;
        if (them) strip.replaceChildren(U.el("b", { text: "Friend's Challenge" }), U.el("span", { text: `Beat ${U.fmtTime(them.t)}, ${hints(them)}` }));
    }
    Bus.on("puzzle", () => setTimeout(sync, 0));
    Bus.on("resume", () => setTimeout(sync, 0));
    Bus.on("win", () => setTimeout(sync, 0));
    Bus.on("surrender", () => setTimeout(sync, 0));
    addEventListener("hashchange", () => setTimeout(sync, 50));

    return { accept, opened, result, button, compare, parse };
}
