// FAQ, Privacy Notice, Terms of Use and the changelog. Opened from Settings > Help & Legal.
//   Legal.open("contact" | "faq" | "privacy" | "terms" | "changelog")
// Written to match what the code really does (LeaderboardController, ReportController, RateLimiter, game storage).
// If that changes, change these too, and the "Last updated" date.
const Legal = (() => {
    const UPDATED = "December 26, 2026";
    const REPO = "https://github.com/milesjdantonio/SchmollCrossword";
    const p = (...parts) => U.el("p", {}, ...parts);
    const a = (text, href) => U.el("a", { href, text, target: "_blank", rel: "noopener" });
    const go = (text, doc) => U.el("button", { type: "button", class: "link-btn", text, onclick: () => open(doc) });
    const ul = (...items) => U.el("ul", {}, ...items.map(i => U.el("li", {}, ...(Array.isArray(i) ? i : [i]))));
    const h = text => U.el("h3", { text });
    const qa = (q, ...answer) => U.el("details", { class: "lg-qa" }, U.el("summary", { text: q }), U.el("div", {}, ...answer));

    const DOCS = {
        contact: { title: "Contact", body: () => [p("Email ", a(U.CONTACT, "mailto:" + U.CONTACT), " or ", a("open an issue on GitHub", REPO + "/issues"), ".")] },
        faq: { title: "FAQ", body: () => [
            h("The Game"),
            qa("Is it free? Will there ever be ads?",
                p("It's free, with no ads and nothing to buy. The word list it's built from is licensed for non-commercial use only, so it will stay that way.")),
            qa("Do I need an account?",
                p("No. Signing in with Google is optional. Your progress, stats and settings are saved in your browser on this device. Clearing your browser's site data, or Settings > Reset > Erase All Data, removes them. Erase Campaign Data removes just the campaign.")),
            qa("Is this the New York Times Mini?",
                p("No. Schmoll Crossword is an independent project. It isn't affiliated with or endorsed by The New York Times or any other publisher. Its puzzles, clues, art and music are its own or credited in the Credits.")),
            qa("A clue is wrong or unfair. What do I do?",
                p("Use Report a Problem under any puzzle and pick what's wrong; it helps fix that clue for everyone. For anything else, see ", go("Contact", "contact"), ".")),
            h("Security and Privacy"),
            qa("What do you know about me?",
                p("Almost nothing, and no tracking. If you choose to sign in, the account holds your name and email address from Google. If you choose to join the leaderboard, the name you set, your player icon and banner, and your daily and weekly scores are stored. The ", go("Privacy Notice", "privacy"), " lists everything.")),
            qa("How do I remove my name from the leaderboard?",
                p("Leaderboard > World Leaderboard > Remove My Name, Settings > Reset > Erase Leaderboard Data, or the button in the Privacy Notice. It deletes your name and every score you posted, on every day.")),
            qa("Can someone put code or a link in their name or a report?",
                p("No. Names can only be letters and spaces (with ' or - inside a word, or a period after it), and everything people type is shown as plain text, never as code. The site only runs its own scripts: a strict security policy blocks anything else, and it can't be shown inside another site's frame.")),
            qa("Does the site use cookies, analytics or trackers?",
                p("No cookies of our own, no analytics and no trackers. Fonts, music, sounds and code are served from this site. Only if you sign in does your browser contact Google and Supabase, the service that holds accounts.")),
            qa("Does the AI see anything about me?",
                p("No. New clues are written on our server by Claude, an AI model made by Anthropic. Only a puzzle's answer words are sent to it, never anything about you. Your browser never talks to Anthropic, and the API key never leaves the server.")),
            qa("Can people cheat on the leaderboard?",
                p("The server works out every score itself from the puzzle's results, so a made-up point total won't count. When a daily starts, the server signs the time it began; a posted solve time has to fit inside it, and a score without that signature gets no speed bonus. The clock pauses while the page is hidden, so a determined cheater could still shave a little off a time. Names that break the ", go("Terms", "terms"), " can be removed.")),
            qa("I found a security problem. How do I report it?",
                p("Please report it privately: on the ", a("source code page", REPO), ", open the Security tab and choose Report a Vulnerability. Please don't post the details publicly before it's fixed.")),
            h("Credits and Licenses"),
            qa("Who made the music, fonts and words?",
                p("Every song, sound pack, font and word list is credited by name in the Credits (Settings > Help & Legal > Credits). The recorded music and sound effects are public domain (CC0), except some songs under licenses that need credit (CC BY 3.0 and 4.0, OGA-BY 3.0, and one CC BY-SA 4.0), credited there; the fonts are under the SIL Open Font License; the word list comes from SCOWL and Spread the Word(list).")),
            qa("Can I use the code or the puzzles?",
                p("The code is under the MIT License: use it, change it and share it, keeping the copyright notice. The word lists, puzzles and clues are under ", a("CC BY-NC-SA 4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/"), ": non-commercial use only, with credit, under the same license. The repository's NOTICE.md lists what covers what.")),
            qa("Who made the game?",
                p("Miles D'Antonio, with help from AI tools. The music composed for the game was composed by Claude, an AI model by Anthropic.")),
        ] },
        privacy: { title: "Privacy Notice", body: () => [
            p("Schmoll Crossword is a free game with no ads and no tracking. No account is needed. This notice explains the little it does keep."),
            h("On Your Device"),
            p("Your progress, scores, streaks, stats, Daily Archive practice, Weekly Quests and their rewards, coins, achievements, rewards, settings, the friend challenges you've opened, the friends you've added, your Puzzle of the Week results, your puzzle maker draft and the delete keys of puzzles you've made, which update you last saw and your campaign hero (its look and the name you give it) are saved in your browser's storage on this device. They aren't sent to us, except for what you choose to post to the leaderboard (below). So the game works offline, your browser also keeps a copy of the game's own files and of the puzzles and music you've opened; clearing this site's data removes those too. Erase them any time with Settings > Reset (Erase Campaign Data, Erase Leaderboard Data or Erase All Data), or by clearing this site's data in your browser."),
            p("If you join the leaderboard, your browser makes a random ID once, so the leaderboard can tell your scores apart from other players'. It isn't linked to who you are, and it's never shown to anyone. When you start a daily, the server also gives your browser a signed note of the start time, so solve times can be checked; it holds nothing about you."),
            h("The World Leaderboard (Optional)"),
            p("If you choose to join by setting a name on your account page, we store that name, that random ID, which player icon and banner you're using, and each daily's and Puzzle of the Week's score and solve time, by day or week. Your name, icon, banner and points are shown publicly on that day's or week's leaderboard, and each board is deleted about 30 days after it began. Don't use a name you'd rather keep private."),
            p("You can remove all of it at any time:"),
            U.el("p", {}, U.el("button", { type: "button", class: "btn", id: "lg-forget", text: "Remove My Name", onclick: () => Leaderboard.askForget() })),
            h("Friends (Optional)"),
            p("Once you've set a name, your account page's Friends panel shows a friend code made from your random ID. The code can't be turned back into the ID, and it can't change or remove anything. Anyone you give it to can see your name, icon, banner and the scores you've posted, including when you're below the top 50. Cycling your code (the arrow button in the Friends panel) stops anyone adding you with the old one, while friends who already have it keep seeing you; our server keeps a count of how many times you've done that next to your random ID, and Erase Leaderboard Data deletes it. The friends you add are listed only in your browser; their codes are sent to our server to look their scores up, and it doesn't keep them. When you remove a friend, our server keeps the two friend codes (yours and theirs) so their browser can take you off their list too; it deletes the record as soon as their browser has been told. Erase Leaderboard Data deletes any such record and gives you a new code, and the old one stops showing anything."),
            h("Puzzles You Make (Optional)"),
            p("When you create a link in the Builder, we store the grid, answers, clues, title and the name you give (if any). Anyone with the link can see them, so don't put anything private in a puzzle. It's deleted after 90 days without being opened. You can delete it sooner from the Builder on the device that made it; Settings > Reset > Erase All Data deletes them too."),
            h("Signing In (Optional)"),
            p("You can sign in with Google. Sign-in is run by Supabase: Google tells it your name, email address and profile picture address, and it keeps them with an account ID. We use them only to know it's you. We never see your Google password. Your browser keeps the signed-in session in its own storage until you sign out or erase the site's data."),
            p("Delete Account, on the sign-in page, removes the account and anything saved to it, along with your leaderboard name and scores and your friends list. Google and Supabase handle your data under their own privacy policies."),
            h("Report a Problem"),
            p("If you send a report, we store the kind of problem you picked, anything you typed, the puzzle and clue it's about, and which world you were in. No name or IP address is saved with it. Please don't include personal details in the message."),
            h("Server Logs and Limits"),
            p("To stop abuse (limits on posting and reports), the server keeps your IP address in its memory for at most 24 hours. It's never written to disk, and it's gone when the server restarts. The company that hosts the site may keep standard access logs, such as IP addresses and times, for its own security."),
            h("What We Don't Do"),
            ul("No analytics, ads or third-party trackers.", "No selling of your information, and no sharing beyond what signing in needs.",
                "No account needed, and no emails unless you write to us first.", "Fonts, music and sounds come from this site, not from other companies."),
            h("AI-Written Clues"),
            p("New clues are written on our server by Claude, an AI model made by Anthropic. Only a puzzle's answer words are sent, never anything about you."),
            h("Children"),
            p("Schmoll Crossword is for everyone and doesn't ask anyone's age. A name is collected only if you join the leaderboard or sign in, and both are optional. If you're under 13, please don't sign in or post your name to the leaderboard. If you're a parent and your child did, use Remove My Name on their device, or contact us below and we'll delete it."),
            h("Contact"),
            p("Questions or a request to delete something: use the ", go("Contact", "contact"), " page or email ", a(U.CONTACT, "mailto:" + U.CONTACT), "."),
            p("The Contact form stores its topic, your message and, only if you give it, your email address, so we can read and answer it. No IP address is saved with it. We use your address only to reply to you, and delete messages from the form after a year, or sooner if you ask. If you're under 13, please ask a parent to write instead."),
            h("Changes"),
            p("If this notice changes, the date below changes too."),
            U.el("p", { class: "lg-date", text: "Last updated " + UPDATED }),
        ] },
        terms: { title: "Terms of Use", body: () => [
            p("By playing Schmoll Crossword you agree to these terms. They're short, and meant to keep the game fair and safe."),
            h("The Game"),
            p("Schmoll Crossword is a free game, offered as it is. It may change, have mistakes, be offline at times, or stop. Puzzles and clues are made by a program and an AI model, so a clue can occasionally be wrong; please report it."),
            h("Playing Fair"),
            ul("Puzzles you make must be fit for all ages: nothing offensive, nothing about a private person, no links or ads, and nothing you don't have the right to share (don't copy other publications' puzzles or clues). We can take down any puzzle.",
                "Use your own name, or a nickname, on the leaderboard. Don't pretend to be someone else.",
                "No offensive, hateful or harassing names. Some words are blocked, and any name can be removed.",
                "Don't try to break, overload or get around the site's limits, and don't post fake results.",
                "Don't use the site to collect other players' information."),
            p("We can remove leaderboard entries, and block abuse, at our discretion."),
            h("Accounts"),
            p("Signing in is optional. Use your own Google account, and don't sign in if you're under 13. We may remove an account that's used to break these terms."),
            h("Content and Licenses"),
            p("The code is under the MIT License. The word lists, puzzles and clues are under ", a("CC BY-NC-SA 4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/"),
                ", so they may be reused only non-commercially, with credit and under the same license. Music, sounds and fonts belong to their authors under the licenses in the Credits. Schmoll Crossword isn't affiliated with The New York Times or any other publisher."),
            h("No Warranty"),
            p("The game is provided without any warranty. As far as the law allows, its makers aren't liable for any loss or damage from using it, including lost progress or scores. Your progress lives in your browser, so clearing it erases it."),
            h("Privacy"),
            p("The ", go("Privacy Notice", "privacy"), " explains what's stored and how to remove it."),
            h("Changes"),
            p("These terms may change. If they do, the date below changes, and playing after that means you accept the new terms."),
            U.el("p", { class: "lg-date", text: "Last updated " + UPDATED }),
        ] },
    };

    let modal = null, closing = 0;
    DOCS.changelog = { title: "Changelog", body: () => Changelog.body() };

    function open(doc) {
        const d = DOCS[doc];
        if (!d) return;
        clearTimeout(closing);
        if (!modal) {
            modal = U.el("div", { class: "lg-modal", role: "dialog", "aria-modal": "true" });
            modal.addEventListener("pointerdown", e => { if (e.target === modal) close(); });
            addEventListener("keydown", e => { if (modal && modal.isConnected && e.key === "Escape" && U.dialog.top(modal)) { e.preventDefault(); close(); } }, true);
            addEventListener("hashchange", () => { if (modal && modal.isConnected) close(); });
        }
        modal.setAttribute("aria-label", d.title);
        modal.innerHTML = "";
        const tabs = U.el("nav", { class: "lg-tabs" }, ...Object.entries(DOCS).map(([k, x]) =>
            U.el("button", { type: "button", class: k === doc ? "on" : "", text: x.title, onclick: () => open(k) })));
        const card = U.el("div", { class: "lg-card" },
            U.el("header", { class: "lg-head" }, U.el("h2", { text: d.title }), U.el("button", { type: "button", class: "btn lg-close", text: "Close", onclick: close })),
            tabs, U.el("div", { class: "lg-body" }, ...d.body()));
        modal.appendChild(card);
        // only offer Remove My Name when there's a name to remove
        const f = card.querySelector("#lg-forget");
        if (f && !Leaderboard.hasName()) f.replaceWith(U.el("small", { class: "lg-none", text: "You haven't joined the leaderboard on this device." }));
        if (!modal.isConnected) { document.body.appendChild(modal); U.dialog.open(modal); requestAnimationFrame(() => modal.classList.add("in")); }
        card.querySelector(".lg-body").scrollTop = 0;
        card.querySelector(".lg-close").focus();
    }
    function close() {
        if (!modal) return;
        modal.classList.remove("in");
        U.dialog.close(modal);
        const m = modal;
        closing = setTimeout(() => m.remove(), 200);
    }
    return { open };
})();
