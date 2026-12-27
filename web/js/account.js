// Signing in with Google, through Supabase. Signing in is optional: the whole game works without it.
//   #account            the sign-in page (Account.show)
//   Account.user()      the signed-in player, or null
//
// The server says whether sign-in is switched on and gives the two public values it needs (/api/signin, SignInConfig).
// Supabase's library (vendor/supabase) is loaded only when it's needed: on the account page, coming back from Google,
// or when this browser is already signed in. The session is kept under "schmoll.auth", so Erase Local Data removes it.
// What the database will hold is planned in SUPABASE.md.
const Account = (() => {
    const KEY = "schmoll.auth", VERIFIER = KEY + "-code-verifier";
    let setup = null, client = null, user = null, problem = "", busy = false;

    const saved = key => { try { return localStorage.getItem(key); } catch (err) { return null; } };

    // { on, url, key } from the server (asked once; a failed ask is tried again next time)
    function config() {
        if (!setup) setup = U.fetchJson("api/signin").catch(err => { setup = null; throw err; });
        return setup;
    }

    function library() {
        if (window.supabase) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const s = U.el("script", { src: "vendor/supabase/supabase.js" });
            s.addEventListener("load", () => resolve());
            s.addEventListener("error", () => { s.remove(); reject(new Error("The sign-in library didn't load")); });
            document.head.append(s);
        });
    }

    let starting = null;
    // The Supabase client, made once (null when sign-in is switched off)
    function connect() {
        if (!starting) starting = (async () => {
            const c = await config();
            if (!c.on) return null;
            await library();
            client = window.supabase.createClient(c.url, c.key, {
                auth: { flowType: "pkce", storageKey: KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
            });
            client.auth.onAuthStateChange((event, session) => { user = session ? session.user : null; drawButton(); if (U.view() === "account") draw(); });
            const { data } = await client.auth.getSession();
            user = data.session ? data.session.user : null;
            return client;
        })().catch(err => { starting = null; throw err; });
        return starting;
    }

    const nameOf = u => (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || u.email || "Player";

    // the card in the top bar: your icon on your banner (the game's logo for now), and your name (or your Google first name once signed in)
    function drawButton() {
        const b = document.getElementById("account-btn");
        if (!b) return;
        const mine = Leaderboard.myName();
        b.title = user ? "Account: " + nameOf(user) : mine ? "Account: " + mine : "Account";
        b.setAttribute("aria-label", b.title);
        const name = b.querySelector(".me-name"), text = mine || (user ? nameOf(user).trim().split(/[\s@]+/)[0] : "Sign In");
        if (name.textContent !== text) name.textContent = text;
    }

    // Google's own mark, in its colours (their sign-in buttons must use it unchanged)
    const GOOGLE = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

    // (replaceChildren writes a missing part out as the word "null", so those are left out)
    const fill = (card, ...parts) => card.replaceChildren(...parts.filter(Boolean));
    let state = "loading";            // "loading" | "off" | "error" | "ready"
    // your icon on your banner, as the leaderboard shows you, and the way to change them
    function lookCard(name) {
        const mine = Collection.look();
        const banner = mine.banner ? Cosmetics.banner(mine.banner, { live: true }) : U.el("span", { class: "bn look-plain", "aria-hidden": "true" });
        const icon = mine.icon ? Cosmetics.icon(mine.icon, { live: true }) : U.el("span", { class: "me-icon", "aria-hidden": "true" }, U.el("span", { class: "logo-mark" }, U.el("i", { text: "S" }), U.el("i", { text: "C" }), U.el("i", { class: "b" }), U.el("i", { text: "R" })));
        return U.el("div", { class: "account-look" },
            U.el("div", { class: "look-card" }, banner, icon, U.el("b", { text: name || "Your Look" })),
            U.el("div", { class: "account-actions" },
                U.el("button", { type: "button", class: "btn small", text: "Change Icon", onclick: () => { Sound.play("select"); Collection.open("icon"); } }),
                U.el("button", { type: "button", class: "btn small", text: "Change Banner", onclick: () => { Sound.play("select"); Collection.open("banner"); } })));
    }
    document.addEventListener("schmoll:look", () => { if (U.view() === "account") draw(); });
    document.addEventListener("schmoll:name", () => { draft = null; drawButton(); });

    // your name: one box, set here and used by the leaderboard. (draft: what's typed survives a redraw)
    let draft = null, nameNote = null;
    function nameCard() {
        const input = U.el("input", { type: "text", id: "account-name", maxlength: Leaderboard.NAME_MAX, autocomplete: "nickname", placeholder: "Your name", value: draft ?? Leaderboard.myName() });
        const note = U.el("p", { class: "name-note" + (nameNote && nameNote.bad ? " bad" : ""), "aria-live": "polite", text: nameNote ? nameNote.text : Leaderboard.myName() ? "Shown on the leaderboard." : "Set a name to post your dailies to the leaderboard." });
        const save = U.el("button", { type: "submit", class: "btn primary", text: "Save" });
        const form = U.el("form", { class: "name-card" }, U.el("label", { for: "account-name", text: "Name" }), U.el("div", { class: "name-row" }, input, save), note);
        input.addEventListener("input", () => { draft = input.value; });
        form.addEventListener("keydown", e => e.stopPropagation());
        form.addEventListener("submit", async e => {
            e.preventDefault();
            if (!input.value.trim()) { input.focus(); return; }
            save.disabled = true; note.classList.remove("bad"); note.textContent = "Saving…";
            try { await Leaderboard.setName(input.value); nameNote = { text: "Saved. Your scores post under this name." }; draft = null; Sound.play("select"); }
            catch (err) { nameNote = { text: err.message, bad: true }; }
            draw();
            nameNote = null;
        });
        return form;
    }

    function draw() {
        const card = document.getElementById("account-card");
        if (!card) return;
        const privacy = U.el("button", { type: "button", class: "link-btn", text: "Privacy Notice", onclick: () => Legal.open("privacy") });
        const note = problem ? U.el("p", { class: "account-problem", role: "alert", text: problem }) : null;
        if (user) {
            fill(card,
                U.el("h1", { text: nameOf(user) }),
                user.email ? U.el("p", { class: "account-mail", text: user.email }) : null,
                nameCard(),
                lookCard(Leaderboard.myName() || nameOf(user)),
                U.el("p", { class: "account-line", text: "Your progress is still saved in this browser. Cloud saves aren't on yet." }),
                note,
                U.el("div", { class: "account-actions" },
                    U.el("button", { type: "button", class: "btn primary", text: "Sign Out", disabled: busy, onclick: signOut }),
                    U.el("button", { type: "button", class: "btn ghost", text: "Delete Account", disabled: busy, onclick: deleteAccount })),
                U.el("p", { class: "account-small" }, privacy));
            return;
        }
        const google = U.el("button", { type: "button", class: "google-btn", disabled: state !== "ready" || busy, onclick: signIn },
            U.el("span", { class: "google-mark", html: GOOGLE }), U.el("span", { text: busy ? "Opening Google" : "Continue with Google" }));
        const status = state === "off" ? "Sign-in isn't set up yet." : state === "loading" ? "Checking" : "";
        fill(card,
            U.el("span", { class: "logo-mark account-logo", "aria-hidden": "true" }, U.el("i", { text: "S" }), U.el("i", { text: "C" }), U.el("i", { class: "b" }), U.el("i", { text: "R" })),
            U.el("h1", { text: "Your Account" }),
            nameCard(),
            lookCard(Leaderboard.myName()),
            U.el("p", { class: "account-line", text: "Signing in is optional. Every puzzle works without it." }),
            google,
            status ? U.el("p", { class: "account-small", text: status }) : null,
            note,
            state === "error" ? U.el("button", { type: "button", class: "btn", text: "Try Again", onclick: show }) : null,
            U.el("p", { class: "account-small" }, privacy));
    }

    async function show() {
        if (state !== "ready") state = "loading";
        draw();
        Friends.draw();
        try {
            state = (await connect()) ? "ready" : "off";
        } catch (err) {
            state = "error";
            problem = navigator.onLine === false ? "You're offline. Signing in needs a connection." : "Sign-in couldn't be reached.";
        }
        if (state === "ready" && problem === "Sign-in couldn't be reached.") problem = "";
        drawButton();
        draw();
    }

    async function signIn() {
        if (!client || busy) return;
        busy = true; problem = ""; draw();
        const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
        if (error) { busy = false; problem = "Google sign-in didn't start. Try again."; draw(); }
    }
    // (coming back with the Back button shows the page as it was left: the button works again)
    addEventListener("pageshow", e => { if (e.persisted && busy) { busy = false; if (U.view() === "account") draw(); } });

    async function signOut() {
        if (!client || busy) return;
        busy = true; draw();
        // (this browser only; it signs out here even if Supabase can't be reached)
        await client.auth.signOut({ scope: "local" }).catch(() => {});
        user = null; busy = false; problem = "";
        drawButton(); draw();
    }

    async function deleteAccount() {
        if (!client || busy) return;
        if (!(await U.ask({ title: "Delete Account?", text: "Your account and anything saved to it are removed. Progress saved in this browser stays. This can't be undone.", yes: "Delete", no: "Cancel" }))) return;
        busy = true; problem = ""; draw();
        const { error } = await client.rpc("delete_my_account");            // (supabase/schema.sql)
        busy = false;
        if (error) { problem = "The account couldn't be deleted. Email " + U.CONTACT + " and it will be."; draw(); return; }
        await signOut();
    }

    // Coming back from Google: the address carries a one-time code (or an error). Trade the code for a session, then
    // tidy the address and show the account page. Only when this browser started a sign-in.
    async function comeBack() {
        const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
        const code = q.get("code"), failed = q.get("error_description") || h.get("error_description");
        if (!saved(VERIFIER) || (!code && !failed)) return false;
        history.replaceState(null, "", location.pathname + "#account");
        dispatchEvent(new HashChangeEvent("hashchange"));
        try {
            if (failed) throw new Error(failed);
            const c = await connect();
            if (!c) return true;
            const { error } = await c.auth.exchangeCodeForSession(code);
            if (error) throw error;
            problem = "";
        } catch (err) {
            console.warn("sign-in", err);
            problem = "Signing in didn't finish. Try again.";
            try { localStorage.removeItem(VERIFIER); } catch (e) { /* storage blocked */ }
        }
        show();
        return true;
    }

    // after the page has started: finish a sign-in, or quietly wake the session this browser already has
    addEventListener("load", async () => {
        drawButton();
        if (await comeBack()) return;
        if (saved(KEY)) (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => connect().then(drawButton).catch(() => {}));
    });

    return { show, user: () => user };
})();
