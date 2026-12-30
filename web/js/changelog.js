// The changelog: each update with its number, its release date and its changes, shown from Settings > Help & Legal.
// A player who has played before is told once when an update they haven't heard about has been released.
//   Changelog.VERSION          the update this build belongs to (the first one below)
//   Changelog.offer()          shows "An Update While You Were Away" if this player has one to hear about
//   Changelog.body()           the page's contents, for Legal.open("changelog")
// An update gathers every change made for it. Until it's released its date is null and nobody is told about it; at
// release, give it the date ("2027-01-15") and write its changes. A later update goes at the top of RELEASES.
// An update can have a name (its number then goes under it) and its changes in groups, each with a title.
// A small update (small: true) is only listed: nobody is told about it, and the note about the last big one opens there.
const Changelog = (() => {
    const RELEASES = [
        {
          name: "Rewards Remade", version: "v0.9.6", date: "2026-12-27", small: true, changes: [
            "Every painted reward redone: icons, banners, living boards, highlights, win effects and typing trails",
            "Lava, rain, fire, lightning, comets, coins and ribbons are drawn as what they are, instead of glossy shapes",
            "A Preview button on every reward shows it full screen before you buy it: boards, fonts, highlights, trails and win effects on a real puzzle, icons and banners up close",
            "Arrows in the preview go through the rest of the page, and nothing changes until you press Use It",
            "The Collection shows two rewards side by side on phones",
            "Six highlights no longer make the game pause the first time they appear",
            "Press any player icon, banner, boss or companion and it does its own thing, with its own movement and sounds: the die is thrown, the present opens, the ghost says boo",
            "The Firework icon is a rocket that climbs and bursts, and the Fireworks win effect sends up a rocket for every burst",
            "More than thirty player icons redrawn",
            "Bosses go straight into their real attack when pressed, and companions into their trick",
            "Pressing rewards runs more smoothly on phones",
            "Every plain board color is now painted as what it's named after, from Denim and Cocoa to Midnight and Eclipse, and moves the way that thing would: fruit falls, wheat sways, clouds drift, gears turn, gems catch the light",
            "Every plain highlight is painted too: lemon slices, clouds, cut gems, honeycomb, lightning",
            "All 62 typing trails now run from letter to letter as you type, and each takes its own path: a rainbow arches over every letter, a comet loops around them, and ghosts parade around the whole word",
            "Board colors in the Collection move while you look through them, and boards no longer freeze when Auto lowers the detail, and Auto tries higher detail again after a day",
            "The square and word you're on stand out clearly on every board, and Deep Nebula and Pinwheel are redrawn",
            "Rewards stay sharp while they move, when pointed at, pressed or shown full screen, and sparks get their sharpness back after a slow moment",
            "Reduce Flashing also takes away the flash when a boss lands its hit in the Collection",
            "Every song in the credits can be read in full, and the sound button sits right above Close",
            "A new picture and text when you share a link to the game",
            "From January 5, the Easy, Medium and Hard dailies come in more than a hundred shapes, and their answers repeat far less often",
            "Campaign, boss and daily clues that gave part of their answer away are rewritten",
            "On phones, a boss fight's race bar stays at the top of the screen and attack warnings drop down under it",
            "On short phones, the whole board stays above the keyboard",
            "The buttons for what's next are always in view on the results screen",
            "Lesson tips and achievements no longer cover the clue",
            "The campaign gets to its first puzzle sooner: make your hero right away, or set off with a random one",
            "The AFK button is now Watch the World, in the corner of Home or under it",
            "Touch screens say Tap instead of Click",
            "Epic and legendary boards look the part, with pictures worth their rarity: a pearl in its shell, a jeweled crown, a phoenix, a cut tanzanite ringed with diamonds",
            "Every win effect is a new scene, bigger the rarer it is: legendary ones fill the whole screen, and the results wait until they finish",
            "What's painted on a highlight moves now: lemons fall, clouds cross, water ripples and lightning strikes. Rising Tide's waves roll along the word again",
            "A new legendary highlight, Tsunami: towering waves that break across the word",
            "Epic and legendary highlights come in a frame, silver or gold, and seven rare fonts have a finish of their own, like neon, leather and velvet",
            "Letters are easier to read over Chevron Rush, Bubble Column and Rising Tide in dark mode",
            "A board color's preview shows its painting at once, even on a slow connection",
            "On phones, every difficulty and the sound button stay on the screen after you finish a daily",
            "In boss fights, nothing overlaps beside the board on small laptops, and the page always fits a phone's screen",
            "Neon Arcade has a cast of its own: little TV creatures, a claw machine full of letters and neon joysticks, on its island and on the Arcade board",
            "The game is on TikTok and Instagram: the links are at the end of Home and on the Contact page",
          ],
        },
        {
          name: "Bug Fix", version: "v0.9.5", date: "2026-12-27", small: true, changes: [
            "Saving never reloads the page. What you did on another device appears while you play on",
            "Closing or refreshing the page during a save no longer counts coins, items or freezes twice",
            "A puzzle played on two devices keeps the one you played last",
          ],
        },
        {
            name: "Bug Fix", version: "v0.9.4", date: "2026-12-26", small: true, changes: [
                "Your world, light or dark mode, sound levels, keyboard shortcuts and other settings follow your account to every device",
                "Friends, friend challenges, Builder puzzles and the Neon Arcade high score follow you too",
                "Zoom and Performance stay separate on each device, to suit its screen and speed",
                "Coming back to the game after a minute away brings in what you did on another device",
                "A play button beside every volume slider, so you can hear it before you leave it there, music included",
                "Separate sliders for Boss Attacks, Your Abilities, Story Music, Typing and Menu Clicks",
                "A speaker button wherever you hear something: puzzles, boss fights, the campaign, story scenes and the credits. It shows the sliders for that place",
                "New players set their sound before the game starts",
                "Streak Freezes have their own button on Home's streak card and on Stats: see how many you have, use one, or switch them on and off",
                "Everyone gets two Streak Freezes to start with, and General Boxes hold them about twice as often",
            ]
        },
        {
            name: "Saved & Synced", version: "v0.9.3", date: "2026-12-26", small: true, changes: [
                "Cloud saves now start for players who were already signed in. The game asks one question first, then saves",
                "A saving icon shows when your progress is being saved, and the browser checks with you before the page closes in the middle of it",
                "Save Now on the Account page and in the menu beside your account",
                "Progress goes to your account right after each puzzle, not only every so often",
                "Erase Local Data and Erase Cloud Data, in place of Erase All Data"
            ]
        },
        {
            name: "Play Anywhere", version: "v0.9.2", date: "2026-12-26", changes: [], groups: [
                { title: "Your Progress", changes: [
                    "Cloud saves: sign in and your streak, stats, campaign, coins and collection follow you to every device. If two devices have different progress, it's joined together",
                    "Streak Freezes in General Boxes: from 1 day (Common) to 7 days (Legendary). They work by themselves when you miss a day",
                    "Covered days show on Home and in Stats"
                ] },
                { title: "Comfort", changes: [
                    "A flashing lights note on the start screen, with a Reduce Flashing button right there. It's in Settings too",
                    "Full-screen flashes are limited to three a second everywhere, even with Reduce Flashing off"
                ] },
                { title: "Coming Back", changes: [
                    "Install the Game: put it on your home screen or desktop from Settings",
                    "Daily Reminder: add a daily reminder to your calendar at the time you pick",
                    "A link to a shared puzzle opens the puzzle right away",
                    "A page that can't be found now has a way back to the game"
                ] },
                { title: "Bosses", changes: [
                    "Glitch is redrawn as a broken arcade monitor, and Neon Arcade's small aliens are all new"
                ] },
                { title: "Contact and Privacy", changes: [
                    "A Contact page: send a message without an account, or copy the email address",
                    "Clearer Privacy and Terms pages. A player ID is only made when you join something that needs one",
                    "The game's license changed: its code and art are all rights reserved, and no longer under the MIT License",
                    "Players are asked their age before using a name, signing in or sending a message",
                    "Visits are counted without cookies and without saving who you are"
                ] }
            ]
        },
        {
            name: "Bug Fix", version: "v0.9.1", date: "2026-12-26", small: true, changes: [
                "Hero names can be up to 24 letters long",
                "No boss is cut off at the edge of its picture any more: on the map, in icons and banners, and everywhere else they appear",
                "The rays behind the results card turn smoothly, with no edges showing and no jumps as the card grows",
                "The first letters you type are no longer silent, and sounds with a quiet start, like a turning page, play right away",
                "Show Frame Rate is more accurate and no longer keeps a resting page busy"
            ]
        },
        {
            name: "Performance & Ability Rework", version: "v0.9.0", date: "2026-12-26", changes: [], groups: [
                { title: "Performance", changes: [
                    "Everything draws at your screen's own rate, up to 120 frames a second. The limit used to be 60",
                    "If a device can't keep up, the game steps down to a steady 60, then 30, and tries again later",
                    "Wins, knock-outs and the scenes between worlds run much more smoothly, and most scenes between worlds now play on the graphics chip",
                    "Far shorter freezes the first time you win a puzzle or fight a boss in a new browser",
                    "Typing in boss fights is much smoother, on computers and on phones",
                    "When you type fast, sparks, trails and other extras step aside until you slow down. Letters, sounds and scoring never do",
                    "Settings, Stats, the Collection, the credits and the campaign open faster",
                    "Less to download on a first visit"
                ] },
                { title: "Performance Settings", changes: [
                    "Settings has a new Performance card with three modes: Auto, Prioritize Visuals (up to 120 frames a second) and Prioritize Performance (up to 60)",
                    "Auto watches how the game runs on your device and lowers the detail if it struggles",
                    "Set Background, Particles and Animations, and Sharpness to Low, Medium or High yourself",
                    "Switches for Moving Decorations, Blur and Film Grain, and Show Frame Rate",
                    "The Lite choice under Effects is gone: Low detail replaces it"
                ] },
                { title: "Boss Ultimates", changes: [
                    "Every ultimate has been replaced. The new ones fill the screen, last about 30 seconds and come in several acts, each with its own way to fight back",
                    "The Yeti, Ice Age: a blizzard, a slippery cursor and waves of frost that lock your letters. Click the heat vents to thaw them",
                    "Thunderhead, The Storm Breaks: the board floods and lightning spreads through the water. Click a struck square to ground it",
                    "Sir Squall, Sky Fortress: an airship with four cannons, drones and a main gun. Jam the cannons and crack the crystal",
                    "The Sphinx, The Sand Tomb: walls close in from both sides. Remember the order of the hieroglyphs to hold them",
                    "The Ringmaster, The Greatest Show: lions, popcorn cannons, a tightrope walker, fireworks and a human cannonball",
                    "Glitch, Total System Crash: repair corrupted squares, then type the reboot code while its letters change",
                    "Mega Unit X, Factory Overload: presses, conveyors and welding arms. Pull the cables and throw the main breaker",
                    "The Phantom Librarian, The Last Chapter: catch the quill, slap away the ghost hands and hold the great book open",
                    "Magma Wyrm, Dragon Armada: dragons dive in pairs, then the Elder breathes fire into the middle of your board",
                    "The Void, The Solar System: every planet is thrown at your board and each does something different. The Sun comes last"
                ] },
                { title: "Boss Moves", changes: [
                    "80 of the 135 boss moves are new, and more than 20 others were reworked",
                    "About three times as many moves can be stopped before they land: click the target that appears during the warning",
                    "More moves show which squares they're aiming at before they hit",
                    "The Big Eraser: Eraser Rain, Fold Lines, Red Underline and Appeal",
                    "Queen Thistle: Rose Trellis and Strangler Fig. Aphids now multiply, and petals and weeds have to be brushed or dragged away",
                    "Old Grumbleowl: Hoot Quiz, Woodpecker, Fireflies, Talon Swoop and Owl Barrage",
                    "King Sourgum: Fizzing Patch, Bear Paw, Gumdrop Rain and Chocolate River. Gum Bubble now swells until it bursts",
                    "The Kraken: Sucker Pull, Whirlpool Drain, Bubble Net and Implosion. Riptide now drags a whole row",
                    "The Yeti: Ice Cubes, Snowball Fight, Ice Spears and Ice Plates. Whiteout now hides every square outside your word",
                    "Thunderhead: Forked Strike, Twin Bolts, Storm Drain, Shock Wave and Hailstorm",
                    "Sir Squall: Wind Lane, Turbulence, Dogfight and Drone Hoard. Twister now carries letters off",
                    "The Sphinx: Cartouche, Beetle Tunnel, Skeleton Guard, Sandstorm and Scorpion Poison",
                    "The Ringmaster: Carousel Row, Balloon Bunch, Card Trick and Fireworks",
                    "Glitch: Scan Line, Input Delay, Stuck Key, Pixel Snake and Beat Gate",
                    "Mega Unit X: Surge. Laser Grid, Captcha and Factory Reset were reworked",
                    "The Phantom Librarian: Haunted Word, Banshee and Graveyard. Swipe Poltergeist's books out of the air, and drag Torn Pages back onto their clues",
                    "Magma Wyrm: Heat Haze, Lava Bomb, Dragon Brood and Dragon Fire. Wildfire now starts from falling embers",
                    "The Void: Orbit Catch, Moon Crush and Wormhole, which you fly a ship through. Event Horizon is now a black hole you can collapse"
                ] },
                { title: "Your Abilities", changes: [
                    "Pollen Puff lasts 20 seconds instead of 15",
                    "Time Reversal lasts 8 seconds instead of 6",
                    "Clear Water washes away the new boss effects too",
                    "Abilities no longer spend themselves on squares a boss is holding"
                ] },
                { title: "Secret Worlds", changes: [
                    "Every secret boss has a new ultimate, and there are 23 new moves between them",
                    "No names here. You'll have to find them"
                ] },
                { title: "Campaign and Hero", changes: [
                    "Beating a boss now also wins its plush, a new body for your hero. There are 21 to collect",
                    "Plushes have their own wardrobe: 8 shirts and 7 pairs of pants, in any of 17 colors",
                    "A boss's saved phase is easier to see, with a medal, a track of its phases and a flag on the island"
                ] },
                { title: "Solving", changes: [
                    "Smart Typing guesses which way you're about to type, so you switch direction less often. It's on by default, and you can turn it off in Settings",
                    "How to Play has a new Smart Typing chapter"
                ] },
                { title: "Look and Feel", changes: [
                    "The Everbook opens and closes like a real book, on the campaign map and in every story scene, on computers and phones",
                    "Turning a page in the Everbook no longer stops halfway, and on a phone the whole page turns",
                    "In the opening story, the Void now rips the Everbook in two",
                    "Some effects are simpler so they run smoothly: solved boards, results cards, achievement badges and the small drawings on squares",
                    "The marks on squares a boss changed no longer pulse. Click one to bring your letter back, as before",
                    "On touch screens, the rest of the board no longer bobs when you finish a word"
                ] },
                { title: "Fixes", changes: [
                    "Sound now starts on phones that stayed silent, and comes back after a call",
                    "Pages no longer appear twice when you open them",
                    "A story scene you leave partway through plays again next time instead of counting as seen",
                    "Story captions on phones are no longer hidden behind the book",
                    "In Acorn Woods boss fights on a phone, the board and keyboard now fit the screen",
                    "The rays behind the results card reach the bottom of a long card",
                    "New snowflakes in Snow Day pop in at once instead of taking up to 30 seconds"
                ] }
            ]
        },
        {
        version: "Schmoll Crossword Beta 2", date: "2026-12-17", changes: [
            "A new look: the campaign is now an island you can fly around, with an Atlas of every world and the Everbook for your shop, skills and pages",
            "Unlimited and online multiplayer are gone; a Daily Archive lets you replay any past daily for practice",
            "The Puzzle of the Week, 8 daily quests and 8 weekly quests, and a weekly leaderboard",
            "Friends: share a code and compare scores on the Leaderboard page",
            "A Builder for your own puzzles, shareable with a link",
            "Four secret worlds, each with its own boss, companion and corruption levels",
            "Every boss is fought in its own painted lair, with new intros and music",
            "New boss moves, with a counter for each, and the Magma Wyrm's ultimate",
            "New rewards: living boards, board shows, typing trails, moving fonts, and icons and banners that move",
            "Stats rebuilt, with a bigger puzzle stage and a streak card",
            "Sign in with Google to keep your progress across devices",
            "Faster loading and smoother play, and a hundred smaller fixes"
        ]
        }
    ];

    const VERSION = RELEASES[0].version;
    // the last big update: the one players are told about
    const news = () => RELEASES.find(r => !r.small);
    const KEY = "release";

    // seen: the update this browser last heard about (null if none was ever saved)
    const shouldPrompt = (seen, release, playedBefore) => !!(playedBefore && release.date && seen !== release.version);

    const seenVersion = () => U.store.get(KEY, null);
    const markSeen = () => { const { date, version } = news(); if (date && seenVersion() !== version) U.store.set(KEY, version); };

    // a brand-new player starts on the released update, so there's nothing to catch them up on
    if (typeof window !== "undefined" && !window.SCHMOLL_RETURNING) markSeen();

    // screens with no clock running; the note waits for one of them
    const calm = () => /^#?(home|stats|settings)?$/.test(location.hash);

    let asked = false;
    async function offer() {
        if (asked || !shouldPrompt(seenVersion(), news(), window.SCHMOLL_RETURNING)) return;
        if (!calm()) { addEventListener("hashchange", offer, { once: true }); return; }
        asked = true;
        const open = await U.ask({ title: "An Update While You Were Away", yes: "Open Changelog", no: "Close", foot: [news().name, news().version].filter(Boolean).join(" ") });
        markSeen();
        if (!open) return;
        Legal.open("changelog");
        const at = document.querySelector(".cl-news");
        if (at) at.scrollIntoView();
    }

    const day = iso => {
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    };

    const list = changes => U.el("ul", {}, ...changes.map(c => U.el("li", { text: c })));

    function body() {
        markSeen();
        return RELEASES.map(r => U.el("section", { class: "cl-release" + (r === news() ? " cl-news" : "") },
            U.el("h3", {}, U.el("span", { class: "cl-version", text: r.name || r.version })),
            r.name ? U.el("p", { class: "cl-number", text: r.version }) : null,
            r.date ? U.el("time", { class: "cl-date", datetime: r.date, text: "Released " + day(r.date) }) : U.el("p", { class: "cl-date", text: "No Release Date Yet" }),
            ...(r.groups || []).flatMap(g => [U.el("h4", { class: "cl-group", text: g.title }), list(g.changes)]),
            r.changes.length ? list(r.changes) : r.groups ? null : U.el("p", { text: "The changes will be listed here when the update is released." })));
    }

    return { VERSION, RELEASES, shouldPrompt, offer, body };
})();
if (typeof module !== "undefined") module.exports = Changelog;
