// The changelog: every release with its version, dates and changes, shown from Settings > Help & Legal. A player
// who has played before is told once when there's a newer version than the one they last saw.
//   Changelog.VERSION          the version running now (the first release below)
//   Changelog.offer()          shows "An Update While You Were Away" if this player has one to hear about
//   Changelog.body()           the page's contents, for Legal.open("changelog")
// For a new release, add it at the top of RELEASES, newest day first.
const Changelog = (() => {
    const RELEASES = [
        { version: "2.0", name: "The Major Update", days: [
            ["2026-12-04", [
                "A much bigger board while you play, with status, abilities and items in a column beside it.",
                "A finished puzzle's banner takes the clue's place, so the board stays still.",
                "Boss effects are sized to the board and never shrink it.",
                "A new Stats page with a player card and six tabs.",
                "Arena chaos in every boss fight from the first phase, with a surge when the boss is nearly done.",
                "Repainted boss arenas, boss effects and the covers bosses put over your board.",
                "Richer Constellation, Wish, Oasis and Ember Trail abilities. Angel Chorus notes can now be seen.",
                "The Sunken Dunes and Atlantis rebuilt around their giants, the Sandworm and the Sea King.",
                "Player icons and banners, shown on your account, your stats and the World Leaderboard, many of them moving.",
                "At least fifty of every reward, with new letter styles, moving highlights, win effects and typing trails.",
                "Icon and Banner Boxes, and a grander box opening.",
                "A weekly leaderboard beside today's.",
                "An AFK button on the main menu: clear the page, watch your world and hear its music.",
                "Secret worlds show in your stats before you find them, a smaller hero on the Atlas, and a cleaner logo.",
                "A changelog, and a note when the game has been updated since your last visit."
            ]],
            ["2026-12-03", [
                "The Atlas is how you choose a world, with a You Are Here pin, Where Am I and your hero standing on it.",
                "A new book page beside the Atlas, and Return to Main Menu on the Atlas and the islands.",
                "The islands of all twenty worlds painted as richly as the Atlas.",
                "Reward boxes by kind, new box art, drawn coins and a Colour Box.",
                "Eight daily and eight weekly quests, with a badge for finishing every weekly one.",
                "The Celestial Rift opens by itself when the Void falls.",
                "An account card beside the top bar, ready for signing in with Google once it is switched on.",
                "The Lava Cave repainted, smoother wins, and fixes for sounds and animations that kept running."
            ]],
            ["2026-11-27", [
                "Every world rebuilt with a new scene and a new win animation.",
                "Boss fights on the full play stage, with a much bigger board.",
                "The Daily Archive: replay any earlier day's puzzles for practice.",
                "Daily and weekly quests, reward boxes and the Collection of board colours, letter styles, win effects, typing trails and highlights.",
                "Richer results and Stats: your recent times, records and your hardest puzzles.",
                "The site works offline with every puzzle you have opened.",
                "Share links with a preview picture that never gives away the answers.",
                "New interface sounds, and an ominous piece of music for finding each secret world.",
                "Faster loading, a Pencil key on the on-screen keyboard, better screen reader labels, and two open tabs no longer overwrite each other."
            ]],
            ["2026-11-26", [
                "The Atlas redrawn as an illustrated map with every world placed by hand.",
                "The game's own drawn icons in place of every emoji.",
                "Secret bosses with their own meters, tricks, sounds and music, redrawn bosses and grand new backgrounds.",
                "A refreshed Home, Stats and Settings.",
                "Achievements for the four secret worlds and a louder top setting for Master Volume.",
                "Fixes for the keyboard, closing pop-ups, reporting during a boss fight and several animations."
            ]],
            ["2026-11-25", [
                "Four secret worlds: the Great Hollow, Atlantis, the Sunken Dunes and the Lava Cave, with their own bosses, moves, abilities, music and arrivals.",
                "The Atlas runs smoothly while you drag and zoom, and the whole campaign is faster."
            ]],
            ["2026-11-16", [
                "The campaign rebuilt: each world is a floating island, with the shop, skills, hero and story pages in the Everbook.",
                "The Atlas, a map of every island at once.",
                "A full-screen play stage with the current clue in the spotlight, pencil letters and your hero beside the board.",
                "Behind each campaign level, the journey: your hero travels the world as you solve.",
                "Secret worlds that can be discovered."
            ]],
            ["2026-11-07", [
                "Unlimited mode was removed.",
                "New scoring with points for every square and a time bonus.",
                "New boss rules, with enraged bosses and busier later phases.",
                "Ten achievements for fast solves.",
                "Zoom from 60% to 140% on every screen.",
                "A sharable result grid that never shows the answers.",
                "A fair start check for leaderboard times, and 15 minutes of grace when the day changes.",
                "Family-friendly answers, safer clue writing and puzzles made ahead of time.",
                "Friendly error messages with a retry, and recovery when a save is damaged."
            ]]
        ] },
        { version: "1.3", name: "Security", days: [
            ["2026-10-26", ["A security update to the server."]]
        ] },
        { version: "1.2", name: "Sharing", days: [
            ["2026-10-20", ["A picture and a better description when a link to the game is shared."]]
        ] },
        { version: "1.1", name: "Boss Tuning", days: [
            ["2026-10-15", [
                "Enraged bosses attack more often.",
                "The Cursed Angel's Divine Decree lasts ten seconds and can't be broken.",
                "A level started from inside another level now wears its own world."
            ]]
        ] },
        { version: "1.0", name: "Public Release", days: [
            ["2026-10-14", [
                "The Celestial Rift, a secret world with the Cursed Angel and its corruption levels.",
                "Make your own hero, with new parts to win from every boss.",
                "Detailed arrival scenes between worlds, and credits that roll after the final battle.",
                "A new sound panel with Master Volume, music and effects, and a Zoom setting.",
                "New boss music, including two big band pieces and a haunted library suite.",
                "Every campaign puzzle rebuilt, with its own board.",
                "Help and Legal: FAQ, Privacy Notice, Terms and Credits.",
                "A second look at every new clue before it reaches you."
            ]]
        ] },
        { version: "0.5", name: "Puzzles and Music", days: [
            ["2026-10-11", [
                "Twenty-five puzzles for every campaign level and fifty days of dailies.",
                "Relaxing music in every campaign level.",
                "Easier words in the campaign.",
                "The story's book became the Everbook."
            ]]
        ] },
        { version: "0.4", name: "Five Dailies", days: [
            ["2026-10-10", [
                "Five dailies, including the Daily Boss, and the World Leaderboard.",
                "Animated How to Play.",
                "Choose any three abilities for a campaign boss.",
                "A warning when the boss is close to winning, and quieter boss sounds.",
                "A sound menu in the top bar and new music.",
                "Companions with their own stories, and fifty achievements."
            ]]
        ] },
        { version: "0.3", name: "Bosses", days: [
            ["2026-10-09", [
                "Boss fights as races, with phases, five moves each and a way to fight back against every one.",
                "A song for every boss phase.",
                "The story of the lost book.",
                "Campaign lessons that practise a different skill in every level."
            ]]
        ] },
        { version: "0.2", name: "Worlds", days: [
            ["2026-10-08", [
                "A new design with fifteen worlds and Classic, each with light and dark modes.",
                "Three dailies a day and a Challenge puzzle.",
                "The campaign, with bosses, abilities and items.",
                "Sounds, achievements and a Report a Problem button."
            ]]
        ] },
        { version: "0.1", name: "First Puzzles", days: [
            ["2026-10-07", [
                "The puzzle generator and the first playable website.",
                "Daily and Unlimited puzzles with Check and Reveal.",
                "Scores, streaks, stats, settings and play on phones."
            ]]
        ] }
    ];

    const VERSION = RELEASES[0].version;
    const KEY = "version";

    // true when `a` comes before `b`: "1.3" is before "2.0", and "1.9" before "1.10"
    function older(a, b) {
        const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
        for (let i = 0; i < Math.max(x.length, y.length); i++) {
            const d = (x[i] || 0) - (y[i] || 0);
            if (d) return d < 0;
        }
        return false;
    }

    // seen: the version this browser last heard about (null if none was ever saved)
    const shouldPrompt = (seen, current, playedBefore) => !!playedBefore && (!seen || older(seen, current));

    const seenVersion = () => U.store.get(KEY, null);
    const markSeen = () => { if (seenVersion() !== VERSION) U.store.set(KEY, VERSION); };

    // a brand-new player starts on this version, so there's nothing to catch them up on
    if (typeof window !== "undefined" && !window.SCHMOLL_RETURNING) markSeen();

    // screens with no clock running; the note waits for one of them
    const calm = () => /^#?(home|stats|settings)?$/.test(location.hash);

    let asked = false;
    async function offer() {
        if (asked || !shouldPrompt(seenVersion(), VERSION, window.SCHMOLL_RETURNING)) return;
        if (!calm()) { addEventListener("hashchange", offer, { once: true }); return; }
        asked = true;
        const open = await U.ask({ title: "An Update While You Were Away", yes: "Open Changelog", no: "Close", foot: "Version " + VERSION });
        markSeen();
        if (open) Legal.open("changelog");
    }

    const day = iso => {
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    };

    function body() {
        markSeen();
        return RELEASES.map(r => U.el("section", { class: "cl-release" },
            U.el("h3", {}, U.el("span", { class: "cl-version", text: "Version " + r.version }), U.el("span", { class: "cl-name", text: r.name })),
            ...r.days.flatMap(([date, changes]) => [
                U.el("time", { class: "cl-date", datetime: date, text: day(date) }),
                U.el("ul", {}, ...changes.map(c => U.el("li", { text: c })))
            ])));
    }

    return { VERSION, RELEASES, older, shouldPrompt, offer, body };
})();
if (typeof module !== "undefined") module.exports = Changelog;
