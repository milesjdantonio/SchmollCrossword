// The campaign: the island stage, the Atlas, the Everbook, the secret worlds, levels and the boss fights.
// Until the new app ships, web/js/campaign.js does the same: change both.
// Checked without strict mode for now (tsconfig.translated.json).
//
//   #campaign   the stage: one world at a time on its own scene, with its road of five stops, that world's page of the
//               Everbook beside it. The Everbook holds the rest: contents, pages, shop, skills, your hero and help.
//   #level      playing a level, on the normal game screen, dressed as that level's world
//
// Saved in this browser as schmoll.campaign:
//   { levels: { "garden-3": { stars: 2, seconds: 95 } }, section, sel, playing: { world, level }, coins, owned, items, loadout, v }

import { restartAfter, restartFor, phaseThreat, restartLine } from "./phase-restart";
import { MODES, modeOf, modeQuery, savesPhases, checkpointLine, type Mode } from "./modes";
import { comboGap, comboDelay, delayedMove } from "./combo";

/** Starts the campaign. Called where web/js/campaign.js used to run (scripts/page.mjs SLOTS). */
export function startCampaign() {
    const $ = U.$;
    const root = document.documentElement;

    // Par times (seconds) for the "quick" star, for a 5x5 board; bigger boards get more time, by their area
    // ("challenge" = a Challenge grid with medium clues, "expert" = hard words and clues; see Campaign.java)
    // (15% more time than they used to be)
    const PAR_BASE = { easy: 140, medium: 210, hard: 280, challenge: 255, expert: 310 };
    const par = (d, size = 5) => Math.round((PAR_BASE[d] || 180) * Math.max(1, (size * size) / 25) / 10) * 10;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    // "Easy", "Challenge 6×6", "Expert 9×9"
    const label = (d, size = 5) => cap(d) + (d === "challenge" || d === "expert" ? ` ${size}×${size}` : "");

    // ---------------------------------------------------------------------------------------------
    // Saved progress and the map from the server
    // ---------------------------------------------------------------------------------------------
    let data: Record<string, any> = { levels: {}, section: 0, sel: 1, playing: null, ...U.store.get<object>("campaign", {}) };
    const save = () => U.store.set("campaign", data);

    // Another tab of the game saved the campaign: take its copy in, so this tab never writes an older copy back over
    // it, keeping what only this tab has (a better result on a level, further along, a secret found) and this tab's
    // own place (the fight it's in, the world it's looking at). If the mix holds anything theirs didn't, it's saved,
    // and the other tab takes that in the same way. (Coins, items and uses follow the newest save: they go down as
    // well as up, so a mix could hand some back.)
    const OWN = ["playing", "section", "sel"];
    function mergeCampaign(mine, theirs) {
        const out = { ...mine, ...theirs };
        out.levels = { ...(theirs.levels || {}) };
        for (const [k, r] of Object.entries<any>(mine.levels || {})) {
            const o = out.levels[k];
            if (!o) { out.levels[k] = r; continue; }
            const secs = Math.min(o.seconds || Infinity, r.seconds || Infinity);
            out.levels[k] = { ...o, ...r, stars: Math.max(o.stars || 0, r.stars || 0) };
            if (isFinite(secs)) out.levels[k].seconds = secs; else delete out.levels[k].seconds;
        }
        if (mine.arrived != null || theirs.arrived != null) out.arrived = Math.max(mine.arrived ?? -1, theirs.arrived ?? -1);
        if (mine.storySeen || theirs.storySeen) out.storySeen = true;
        if (mine.heists || theirs.heists) out.heists = { ...(mine.heists || {}), ...(theirs.heists || {}) };
        if (mine.visited || theirs.visited) out.visited = { ...(mine.visited || {}), ...(theirs.visited || {}) };
        if (mine.specials || theirs.specials) {                                       // attempts only ever go up
            out.specials = { ...(mine.specials || {}), ...(theirs.specials || {}) };
            for (const [k, v] of Object.entries<any>(mine.specials || {})) if (typeof v === "number" && typeof out.specials[k] === "number") out.specials[k] = Math.max(v, out.specials[k]);
        }
        for (const k of OWN) { if (k in mine) out[k] = mine[k]; else delete out[k]; }
        return out;
    }
    const canon = v => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",")}}` : JSON.stringify(v));
    const shared = d => { const c = { ...d }; for (const k of OWN) delete c[k]; return canon(c); };
    addEventListener("storage", e => {
        if (e.key !== "schmoll.campaign" || e.newValue == null) return;
        let theirs;
        try { theirs = JSON.parse(e.newValue); } catch (err) { return; }
        if (!theirs || typeof theirs !== "object") return;
        const merged = mergeCampaign(data, theirs);
        for (const k of Object.keys(data)) if (!(k in merged)) delete data[k];
        Object.assign(data, merged);
        if (shared(merged) !== shared(theirs)) save();
    });
    const keyOf = (world, level) => world + "-" + level;
    // the campaign's mode (modes.ts) and the boss checkpoints Standard keeps, one per boss: { "<world>-5": Restart }
    const modeNow = (): Mode => modeOf(data);
    const checkpoints = (): Record<string, any> => (data.checkpoints ||= {});
    const checkpointOf = key => (checkpoints()[key] || null);
    // (a save from before checkpoints were one per boss kept a single note)
    if (data.restart) { if (data.restart.key) checkpoints()[data.restart.key] = data.restart; delete data.restart; }
    data.coins = data.coins || 0;
    data.owned = data.owned || {};
    data.items = data.items || {};

    let map = null, full = null, loading = null;
    // A secret world (SECRETS) opens by itself once its parent world's boss is beaten (or with Unlock All): the Rift
    // with its arrival scene (playRiftArrival), the others with the scene of their boss taking that world's page
    // (heist.js). Until then it isn't on the map. map is what's shown; full has them all.
    // TEST_SECRET_OPEN: true puts every secret world on the map and opens its first level (for testing;
    // false for everyone else).
    const TEST_SECRET_OPEN = false;
    // the Void beaten (or Unlock All), ignoring TEST_SECRET_OPEN: what the credits
    // go by, so they never give the rift or the angel away
    const secretEarned = () => !!(data.betaUnlock || (data.levels && data.levels["space-5"]));
    // secretOpen() with no world asks about the Celestial Rift
    const secretOpen = (world = "rift") => {
        if (world === REMIX.world) return remixOn();
        if (TEST_SECRET_OPEN || data.betaUnlock) return true;
        const sec = SECRETS.find(x => x.world === world);
        return !!sec && !!(data.levels && data.levels[keyOf(sec.parent, 5)]);
    };
    const isSecretWorld = world => SECRETS.some(x => x.world === world);
    // The made-over world (the server marks it "remix": the world whose place it takes). Once the next world's level 4
    // is open (or with Unlock All), Glitch supercharges the next time the Atlas opens, takes the Arcade's page back
    // (data.heists: the scene has been seen) and Neon Overdrive stands where the Neon Arcade was. Both looks stay in
    // the world picker. Its 5 levels count instead of the Arcade's, so the totals are 5 short until they're cleared.
    const REMIX = { world: "overdrive", of: "arcade", after: "library-3" };
    const remixDue = () => !!(data.betaUnlock || (data.levels && data.levels[REMIX.after]));
    const remixOn = () => remixDue() && !!(data.heists && data.heists[REMIX.world]);
    const remixPending = () => !!(full && full.some(s => s.world === REMIX.world) && Worlds.byId[REMIX.world] && remixDue() && !remixOn());
    const glitched = () => remixOn() && !(data.levels && data.levels[keyOf(REMIX.world, 5)]);     // the counts are short
    const isRemix = world => world === REMIX.world;
    // worlds with a corruption meter and four abilities, and worlds that aren't to be shown yet
    const corrupts = world => isSecretWorld(world) || isRemix(world);
    const hiddenWorld = world => corrupts(world) && !secretOpen(world);
    // The pages. Every world of the road has one page of the Everbook. Where a secret world hides behind it, its boss
    // takes the page as the world's own boss lets go of it, and only beating that one wins it back.
    //   thiefOf(world)      the secret world whose boss takes world's page (a SECRETS entry), or null
    //   parentPage(world)   the page a secret world's boss holds (the id of the world it's from), or null
    //   pageHolder(world)   the world whose boss has world's page right now
    //   pageWon(world)      it's back in the book
    const thiefOf = world => SECRETS.find(s => s.parent === world && s.id !== "rift" && built(s)) || null;
    const parentPage = world => { if (isRemix(world)) return REMIX.of; const s = SECRETS.find(x => x.world === world && x.id !== "rift"); return s ? s.parent : null; };
    const beaten = world => !!(data.levels && data.levels[keyOf(world, 5)]);
    const pageHolder = world => { if (world === REMIX.of && remixOn()) return REMIX.world; const t = thiefOf(world); return t && (beaten(world) || beaten(t.world)) ? t.world : world; };
    const pageWon = world => beaten(pageHolder(world));
    const pageOf = world => parentPage(world) || world;                 // whose page a world's boss fight is about
    const pageName = world => (Worlds.byId[world] ? Worlds.byId[world].name : world);
    // what a beaten world is stamped with
    const sealText = world => (world === "rift" ? "Rift Sealed" : pageWon(pageOf(world)) ? "Page Won Back" : "Page Taken");
    const visibleMap = () => {
        const over = remixOn() && full.find(s => s.remix);
        return full.filter(s => !s.remix && (!s.secret || secretOpen(s.world))).map(s => (over && s.world === over.remix ? over : s));
    };
    // the map grows (the Void just fell): the strip of worlds gets its new tile the next time it's drawn
    function refreshMap() {
        if (!full) return false;
        const next = visibleMap();
        if (map && next.length === map.length && next.every((s, i) => s === map[i])) return false;
        map = next;
        return true;
    }
    function fetchMap() {
        if (map) return Promise.resolve(map);
        if (!loading) {
            loading = U.fetchJson<any>("/api/campaign/map")
                .then(list => { full = list.filter(s => Worlds.byId[s.world]); map = visibleMap(); migrate(); return map; })
                .catch(err => { loading = null; throw err; });
        }
        return loading;
    }

    const sizeOf = (s, level) => (s.sizes ? s.sizes[level - 1] : 5);
    // a world's levels: 1-4 and the boss (5); the secret world has only 1-3 and the boss (Campaign.java levelList)
    const LV = si => (map && map[si] && map[si].levelList) || [1, 2, 3, 4, 5];
    const prevLevel = (si, l) => { const list = LV(si), i = list.indexOf(l); return i > 0 ? list[i - 1] : null; };
    const nextLevel = (si, l) => { const list = LV(si), i = list.indexOf(l); return i >= 0 && i < list.length - 1 ? list[i + 1] : null; };
    const MAIN = 15;                          // the Everbook's 15 worlds: boss difficulty is measured along these
    const isSecret = si => !!(map && map[si] && map[si].secret);
    const worldTag = si => (isSecret(si) ? "SECRET WORLD" : `WORLD ${si + 1}`);
    const phase2Of = s => (s && s.phase2 ? s.phase2 : ["challenge", 6]);          // a boss's second puzzle: [difficulty, size]
    // every puzzle after a boss's first: [[difficulty, size], ...] (how many phases each boss has: Campaign.phases)
    const laterPhases = s => (s && s.phases ? s.phases : [phase2Of(s)]);
    // The puzzle pool: every level has
    // POOL ready-made puzzles with the same settings (Campaign.VARIANTS, PuzzleBatch.java), and every fresh start of a
    // level picks one at random, never one of the last RECENT you played there (so losing or replaying always brings a
    // new board and new clues). data.picks: each level's current one; data.recent: the last few.
    const POOL = 25, RECENT = 6;
    function newPick(world, level) {
        const k = keyOf(world, level), recent = ((data.recent = data.recent || {})[k]) || [];
        const all = [...Array(POOL).keys()], choices = all.filter(v => !recent.includes(v));
        const v = U.pick(choices.length ? choices : all);
        (data.picks = data.picks || {})[k] = v;
        data.recent[k] = [...recent, v].slice(-RECENT);
        save();
        return v;
    }
    const tryOf = (world, level) => { const v = (data.picks || {})[keyOf(world, level)]; return v == null ? newPick(world, level) : v; };
    const playedBefore = (world, level) => (((data.recent || {})[keyOf(world, level)]) || []).length > 1;
    // Lessons. Every level teaches one skill (Lesson.java on the server): its clues train it, and its
    // third star is a goal that fits it.
    const lessonOf = (si, level) => (map && map[si] && map[si].lessons ? map[si].lessons[level - 1] : null);
    // the third star's goal: [text, check(game, puzzle)]
    function starGoal(lesson, d, size) {
        const p = par(d, size), t = k => Math.round(p * k / 5) * 5;
        switch (lesson && lesson.star) {
            case "brisk": return [`Finish Under ${U.fmtTime(t(0.75))}`, g => g.seconds <= t(0.75)];
            case "fast": return [`Finish Under ${U.fmtTime(t(0.6))} (Speed)`, g => g.seconds <= t(0.6)];
            // the campaign has no Check or Reveal, so these count wrong letters typed instead
            case "nocheck": return ["4 Wrong Letters or Fewer", g => (g.typos || 0) <= 4];
            case "clean": return ["A Clean Solve: 1 Wrong Letter at Most", g => (g.typos || 0) <= 1];
            default: return [`Finish Under ${U.fmtTime(p)}`, g => g.seconds <= p];
        }
    }
    const record = (si, level) => data.levels[keyOf(map[si].world, level)];
    const cleared = (si, level) => !!(map && map[si] && record(si, level));
    function unlocked(si, level) {
        if (data.betaUnlock) return true;                          // the beta's Unlock All button (see BETA below)
        if (si === 0 && level === 1) return true;
        if (TEST_SECRET_OPEN && level === 1 && map[si].secret) return true;      // (testing: see TEST_SECRET_OPEN)
        if (level > 1) return cleared(si, prevLevel(si, level) || level - 1);
        if (map[si].secret) return secretOpen(map[si].world);
        if (map[si].remix) return true;                            // it only stands on the map once it has appeared
        return si > 0 && roadCleared(si - 1);
    }
    // the road goes on past world si: its boss is beaten (a made-over world: the boss that stood there will do)
    const roadCleared = si => cleared(si, 5) || !!(map[si] && map[si].remix && data.levels[keyOf(map[si].remix, 5)]);
    const sectionOpen = si => unlocked(si, 1);
    // where the player is: the first level not cleared yet. A made-over world whose old boss was beaten is a trip back:
    // the road goes on without it, and it comes up once everything else is done
    function frontier() {
        const first = side => { for (let si = 0; si < map.length; si++) if (!!(map[si].remix && roadCleared(si)) === side) for (const l of LV(si)) if (!cleared(si, l)) return { si, level: l }; return null; };
        return first(false) || first(true) || { si: map.length - 1, level: 5 };
    }
    function totals() {
        let levels = 0, stars = 0;
        for (const [k, r] of Object.entries<any>(data.levels)) { if (!counts(k.slice(0, k.lastIndexOf("-")))) continue; levels++; stars += r.stars || 0; }
        return { levels, stars, max: map ? map.reduce((n, s, si) => n + LV(si).length, 0) : 75 };
    }

    // does a world's record count toward the totals? (once Neon Overdrive stands there, its levels do, not the Arcade's)
    const counts = world => (world === REMIX.of ? !remixOn() : isRemix(world) ? remixOn() : true);

    // ---------------------------------------------------------------------------------------------
    // The look of each world's island: its ground and sides, its road, its own colour, its scenery
    // ---------------------------------------------------------------------------------------------
    const BIOMES = {
        paper:    { hill: "#e8dcc0", ground: "#fffaf0", path: "#2f6fd6", node: "#e2483c", prop: "doodle" },
        garden:   { hill: "#78c267", ground: "#9bd67f", path: "#e0bb83", node: "#ff5f98", prop: "flower" },
        squirrel: { hill: "#c26b33", ground: "#d99a55", path: "#f6e3bd", node: "#b5521f", prop: "oak" },
        candy:    { hill: "#ff9ccf", ground: "#ffc4e3", path: "#ffffff", node: "#ff3f9a", prop: "lolly" },
        ocean:    { hill: "#2f9fc7", ground: "#47b4d4", path: "#ffe7a8", node: "#ff7a59", prop: "coral" },
        snow:     { hill: "#b4cdea", ground: "#f2f7ff", path: "#8fb3dc", node: "#3f7fd8", prop: "pine" },
        rain:     { hill: "#6d7d91", ground: "#8493a5", path: "#ffd34d", node: "#ffc93a", prop: "umbrella" },
        sky:      { hill: "#cfe6f7", ground: "#f4fbff", path: "#ffb04d", node: "#ff7a59", prop: "cloud" },
        desert:   { hill: "#df9f55", ground: "#efc27e", path: "#9c5b2e", node: "#2f8f9d", prop: "cactus" },
        carnival: { hill: "#6fbd5c", ground: "#8fd07a", path: "#fff1d0", node: "#e2483c", prop: "tent" },
        arcade:   { hill: "#3a0d6b", ground: "#220a48", path: "#2bf0ff", node: "#ff2bd6", prop: "pixel" },
        overdrive:{ hill: "#2a0712", ground: "#12040e", path: "#f6ff3a", node: "#ff2a4d", prop: "surge" },
        robot:    { hill: "#3f4855", ground: "#6a7583", path: "#ffc43d", node: "#ff7a1a", prop: "gear" },
        library:  { hill: "#3d2546", ground: "#5a3a28", path: "#e8c37a", node: "#7fe0c4", prop: "books" },
        volcano:  { hill: "#2e1c1c", ground: "#3d2a26", path: "#ff8a2a", node: "#ffcf3f", prop: "cone" },
        space:    { hill: "#151b40", ground: "#0e1230", path: "#b18cff", node: "#ffe066", prop: "planet" },
        rift:     { hill: "#2a1050", ground: "#170a36", path: "#ffd06b", node: "#e8c66a", prop: "ruin" },
        hollow:   { hill: "#4e2c14", ground: "#7a4a24", path: "#ffd27a", node: "#2f9e7a", prop: "fungus" },
        atlantis: { hill: "#12466a", ground: "#d9e6ee", path: "#d9a93a", node: "#1f8fb8", prop: "column" },
        dunes:    { hill: "#b0753a", ground: "#e8b66d", path: "#8a5424", node: "#2f8f9d", prop: "relic" },
        cave:     { hill: "#1a0e10", ground: "#2a1612", path: "#ff6a1f", node: "#ffb02e", prop: "crystal" }
    };
    const biome = world => BIOMES[world] || BIOMES.paper;
    const INK = "#2b2233";
    // little pictures for each world's scenery, standing on 0,0
    const pick3 = (r, list) => list[Math.floor(r() * list.length)];
    function flower(r) {
        const c = pick3(r, ["#ff6fa0", "#ffd23f", "#ffffff", "#b98cff"]);
        return `<path d="M0 0v-26" stroke="#3f8a34" stroke-width="3"/>` + [0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(-30 + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="6" fill="${c}"/>`).join("") + `<circle cy="-30" r="4.5" fill="#ffb21e"/>`;
    }
    function starPath(cx, cy, r1, r2, n) {
        let d = "";
        for (let i = 0; i < n * 2; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r2 : r1;
            d += (i ? "L" : "M") + (cx + Math.cos(a) * rr).toFixed(1) + " " + (cy + Math.sin(a) * rr).toFixed(1);
        }
        return d + "z";
    }
    const PROPS = {
        doodle: r => pick3(r, [
            `<g transform="rotate(${(r() * 50 - 25).toFixed(0)})"><rect x="-5" y="-62" width="10" height="46" fill="#ffd23f" stroke="${INK}" stroke-width="1.5"/><path d="M-5-16L0 0 5-16z" fill="#f2d2a2" stroke="${INK}" stroke-width="1.5"/><rect x="-5" y="-69" width="10" height="7" fill="#ff8fa3" stroke="${INK}" stroke-width="1.5"/></g>`,
            `<path d="${starPath(0, -22, 18, 8, 5)}" fill="none" stroke="#e2483c" stroke-width="2.5" stroke-linejoin="round"/>`,
            `<circle cy="-12" r="12" fill="#fff" stroke="#9aa3b5" stroke-width="1.5"/><path d="M-7-16l6 4 5-7M-4-6l8-3" stroke="#9aa3b5" stroke-width="1.2" fill="none"/>`]),
        flower: r => r() < 0.6 ? flower(r) : `<g fill="#5fae4c"><circle cx="-12" cy="-12" r="13"/><circle cx="10" cy="-14" r="15"/><circle cy="-24" r="13"/></g><circle cx="4" cy="-20" r="3" fill="#ff5f98"/>`,
        oak: r => r() < 0.75
            ? `<rect x="-5" y="-34" width="10" height="34" rx="3" fill="#7a4a2a"/><g fill="${pick3(r, ["#e8792b", "#d9542a", "#f2a93b"])}"><circle cx="-15" cy="-44" r="18"/><circle cx="13" cy="-46" r="18"/><circle cy="-62" r="20"/></g>`
            : `<ellipse cy="-9" rx="8" ry="10" fill="#b9773e"/><path d="M-10-14a10 7 0 0 1 20 0z" fill="#6e4429"/><path d="M0-21v-4" stroke="#6e4429" stroke-width="2"/>`,
        lolly: r => r() < 0.55
            ? `<rect x="-2" y="-46" width="4" height="46" fill="#fff" stroke="#e7c9d8"/><circle cy="-56" r="16" fill="${pick3(r, ["#ff6fb4", "#7ad7ff", "#ffd23f"])}"/><path d="M0-56m-10 0a10 10 0 1 0 10-10" stroke="#fff" stroke-width="4" fill="none"/>`
            : `<path d="M0 0V-44a10 10 0 0 1 20 0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M0 0V-44a10 10 0 0 1 20 0" stroke="#ff4b6e" stroke-width="8" fill="none" stroke-dasharray="7 7" stroke-linecap="butt"/>`,
        coral: r => r() < 0.6
            ? `<path d="M0 0V-30M0-16L-13-34M0-22L12-42M12-42v-8M-13-34l-4-8" stroke="${pick3(r, ["#ff7a8a", "#ff9f45", "#c86bff"])}" stroke-width="6" stroke-linecap="round" fill="none"/>`
            : `<path d="M0 0c-8-12 8-22 0-34s8-20 2-28" stroke="#2f9e6b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="10" cy="-40" r="3" fill="none" stroke="#fff" opacity=".7"/><circle cx="14" cy="-52" r="2" fill="none" stroke="#fff" opacity=".7"/>`,
        pine: r => r() < 0.8
            ? `<rect x="-4" y="-14" width="8" height="14" fill="#6b4a3a"/><path d="M0-72L-19-38H19zM0-54L-25-14H25z" fill="#2f6f5a"/><path d="M0-72l-8 14h16zM0-54l-9 14h18z" fill="#fff"/>`
            : `<circle cy="-12" r="13" fill="#fff" stroke="#c6d6ea" stroke-width="2"/><circle cy="-33" r="10" fill="#fff" stroke="#c6d6ea" stroke-width="2"/><path d="M0-32l7 2-7 2z" fill="#ff9f2e"/><circle cx="-3" cy="-36" r="1.5" fill="${INK}"/><circle cx="3" cy="-36" r="1.5" fill="${INK}"/>`,
        umbrella: r => r() < 0.5
            ? `<rect x="-3" y="-70" width="6" height="70" fill="#3b4250"/><circle cy="-74" r="9" fill="#ffe28a"/><circle cy="-74" r="20" fill="#ffe28a" opacity=".25"/>`
            : `<path d="M0 0v-40" stroke="${INK}" stroke-width="2.5"/><path d="M-24-40a24 18 0 0 1 48 0z" fill="${pick3(r, ["#ffc93a", "#ff5c6c", "#4fa3e8"])}"/><ellipse cx="0" cy="2" rx="20" ry="4" fill="#5b6a7c" opacity=".6"/>`,
        cloud: r => r() < 0.6
            ? `<g fill="#fff"><circle cx="-16" cy="-10" r="13"/><circle cx="2" cy="-18" r="17"/><circle cx="20" cy="-9" r="12"/><rect x="-28" y="-12" width="58" height="12" rx="6"/></g>`
            : `<ellipse cy="-58" rx="16" ry="19" fill="${pick3(r, ["#ff5c6c", "#ffc93a", "#7a5cff"])}"/><path d="M-10-44l6 16M10-44l-6 16" stroke="#7a4a2a" stroke-width="1.5"/><rect x="-6" y="-28" width="12" height="9" rx="2" fill="#9c6a3c"/>`,
        cactus: r => r() < 0.7
            ? `<path d="M0 0v-56M0-30h-14v-14M0-38h12v-14" stroke="#4f9a4a" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
            : `<path d="M-36 0L0-42 36 0z" fill="#d9a35a"/><path d="M0-42L36 0H10z" fill="#b9823f"/>`,
        tent: r => r() < 0.65
            ? `<path d="M-28 0L0-46 28 0z" fill="#fff"/><path d="M0-46L-16 0h10L0-46 6 0h10z" fill="#e2483c"/><path d="M0-46v-12" stroke="${INK}" stroke-width="2"/><path d="M0-58l12 4-12 4z" fill="#ffd23f"/>`
            : `<path d="M0 0v-36" stroke="#9aa3b5" stroke-width="1.5"/><ellipse cy="-46" rx="10" ry="12" fill="${pick3(r, ["#ff5c6c", "#4fa3e8", "#ffd23f"])}"/>`,
        pixel: r => r() < 0.5
            ? `<g fill="none" stroke="${pick3(r, ["#2bf0ff", "#ff2bd6", "#ffe066"])}" stroke-width="3"><rect x="-16" y="-32" width="32" height="32"/><rect x="-8" y="-52" width="16" height="16"/></g>`
            : `<g fill="#7dff6b"><rect x="-12" y="-24" width="24" height="12"/><rect x="-16" y="-20" width="4" height="12"/><rect x="12" y="-20" width="4" height="12"/><rect x="-8" y="-30" width="4" height="6"/><rect x="4" y="-30" width="4" height="6"/><rect x="-10" y="-12" width="6" height="6"/><rect x="4" y="-12" width="6" height="6"/></g><g fill="#220a48"><rect x="-6" y="-21" width="4" height="4"/><rect x="2" y="-21" width="4" height="4"/></g>`,
        gear: r => r() < 0.6
            ? `<g transform="translate(0 -22)"><circle r="17" fill="none" stroke="#a7b2c0" stroke-width="9" stroke-dasharray="6.5 5"/><circle r="13" fill="#a7b2c0"/><circle r="5" fill="#3f4855"/></g>`
            : `<path d="M-30 0v-26h26v-18" stroke="#b07a3a" stroke-width="9" fill="none" stroke-linejoin="round"/><circle cx="-4" cy="-44" r="6" fill="#d9a05a"/>`,
        books: r => r() < 0.65
            ? [0, 1, 2, 3].slice(0, 2 + Math.floor(r() * 3)).map(i => `<rect x="${-18 + (r() - 0.5) * 6}" y="${-12 * (i + 1)}" width="36" height="11" rx="2" fill="${pick3(r, ["#b8483a", "#3f6fb3", "#4f9a5a", "#c9902f", "#7a4fa3"])}"/>`).join("")
            : `<rect x="-5" y="-26" width="10" height="26" fill="#f4ead2"/><ellipse cy="-32" rx="4" ry="7" fill="#ffcf3f"/><circle cy="-30" r="14" fill="#ffcf3f" opacity=".2"/>`,
        cone: r => r() < 0.55
            ? `<path d="M-34 0L-10-40h20L34 0z" fill="#4a2f2a"/><path d="M-10-40h20l-4 8h-12z" fill="#ff8a2a"/><circle cx="4" cy="-52" r="8" fill="#6d5a58" opacity=".7"/><circle cx="-4" cy="-64" r="10" fill="#6d5a58" opacity=".5"/>`
            : `<path d="M-16 0l4-16 12-6 14 8 2 14z" fill="#2a1d1b"/><ellipse cx="20" cy="2" rx="14" ry="4" fill="#ff7a1f" opacity=".85"/>`,
        // Neon Overdrive: sparking coils, blown screens and snapped cables
        surge: r => pick3(r, [
            `<rect x="-5" y="-40" width="10" height="40" fill="#3a1636"/><path d="M-9-8h18M-8-18h16M-7-28h14" stroke="#f6c832" stroke-width="4"/><circle cy="-48" r="9" fill="#a83a6a"/><path d="M0-57l-9-9 6-2-5-10M7-53l11-5-2-6 10-4" fill="none" stroke="#f6ff3a" stroke-width="2.5"/>`,
            `<g transform="rotate(${(r() * 24 - 12).toFixed(0)})"><rect x="-18" y="-46" width="36" height="46" rx="4" fill="#24102a" stroke="#ff2a4d" stroke-width="2.5"/><rect x="-12" y="-39" width="24" height="18" fill="#3a0a1c"/><path d="M-12-30l7-4 4 8 6-10 7 5" fill="none" stroke="#23f0ff" stroke-width="2"/><path d="M-12-13h24M-12-8h24" stroke="#f6c832" stroke-width="2"/></g>`,
            `<path d="M-30 0C-24-26-8 4 2-22S18-34 20-44" fill="none" stroke="#6a2450" stroke-width="7" stroke-linecap="round"/><path d="M20-44l8-9-3 11 11-3" fill="none" stroke="#23f0ff" stroke-width="2.5"/><circle cx="20" cy="-44" r="4" fill="#f6ff3a"/>`]),
        // the Celestial Rift: broken marble columns with gold, and black and white feathers
        ruin: r => r() < 0.6
            ? `<rect x="-9" y="-58" width="18" height="58" fill="#cfc4e6"/><path d="M-9 -58 L-3 -66 L3 -60 L9 -68 L9 -58Z" fill="#cfc4e6"/><path d="M-4 -56V-2M2 -56V-2" stroke="#8a7cae" stroke-width="1.4"/><rect x="-13" y="-4" width="26" height="6" fill="#e8c66a"/>`
            : `<path d="M0 -26 Q9 -12 4 6 L0 10 L-4 6 Q-9 -12 0 -26Z" fill="${pick3(r, ["#ffffff", "#1c1230"])}" stroke="#9b6bff" stroke-width="1.5"/><path d="M0 -22V9" stroke="#9b6bff" stroke-width="1"/>`,
        // the secret worlds: glowing mushrooms, marble columns, sunken relics, obsidian crystals
        fungus: r => r() < 0.65
            ? `<path d="M-2 0v-16h4V0z" fill="#e8dcc8"/><path d="M-16-14a16 13 0 0 1 32 0z" fill="${pick3(r, ["#7dffd4", "#ffd36b", "#9ff0ff"])}"/><circle cx="-6" cy="-20" r="2.5" fill="#fff" opacity=".7"/><circle cx="5" cy="-18" r="2" fill="#fff" opacity=".6"/>`
            : `<ellipse cy="-9" rx="8" ry="10" fill="#b9773e"/><path d="M-10-14a10 7 0 0 1 20 0z" fill="#6e4429"/>`,
        column: r => r() < 0.6
            ? `<rect x="-8" y="-${50 + Math.floor(r() * 16)}" width="16" height="66" fill="#eef4f8" stroke="#9bb8c8" stroke-width="1.5"/><rect x="-12" y="-4" width="24" height="5" fill="#d9a93a"/><path d="M-3-44V-4M3-44V-4" stroke="#b6ccd8" stroke-width="1.4"/>`
            : `<path d="M0 0c-6-12 6-22 0-34s6-20 2-28" stroke="#2f9e6b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
        relic: r => r() < 0.55
            ? `<rect x="-9" y="-40" width="18" height="40" fill="#b0753a"/><rect x="-13" y="-46" width="26" height="7" fill="#9a6530"/><path d="M-13 0h26" stroke="#e8b66d" stroke-width="6"/>`
            : `<path d="M-30 0L0-30 30 0z" fill="#d9a35a"/><path d="M0-30L30 0H10z" fill="#b9823f"/>`,
        crystal: r => r() < 0.6
            ? `<path d="M0-46L10-14 0 0-10-14z" fill="#3a2a5a" stroke="#ff8a4a" stroke-width="1.5"/><path d="M12-30L18-10 12 0 6-10z" fill="#2a1e44" stroke="#ff8a4a" stroke-width="1"/>`
            : `<path d="M-16 0l4-16 12-6 14 8 2 14z" fill="#2a1d1b"/><ellipse cx="16" cy="2" rx="12" ry="3.5" fill="#ff7a1f" opacity=".85"/>`,
        planet: r => r() < 0.5
            ? `<circle cy="-30" r="16" fill="${pick3(r, ["#ff9f6b", "#6bd0ff", "#b18cff"])}"/><ellipse cy="-30" rx="28" ry="6" fill="none" stroke="#ffe066" stroke-width="2.5" transform="rotate(-15 0 -30)"/>`
            : `<path d="${starPath(0, -20, 9, 3, 4)}" fill="#fff"/>`
    };

    const bossOf = world => Bosses.info(world);
    const bossSvg = (world, cls = "") => Bosses.svg(world, cls);

    // ---------------------------------------------------------------------------------------------
    // The stage: one world at a time on its own scene (the page's background), with its road of five stops.
    // data.section is the world on stage, data.sel the stop whose page is open beside it.
    // ---------------------------------------------------------------------------------------------
    const view = $("#campaign-view"), stage = $("#cm-stage"), stopsEl = $("#cm-stops"), heroLayer = $("#cm-hero-layer");
    const pageEl = $("#cm-detail"), medalEl = $("#cm-medal");
    const phone = matchMedia("(max-width: 760px)");
    const wide = matchMedia("(min-width: 1000px)");
    const icon = U.icon;
    let staged = false;                         // the stage has been drawn at least once
    // Where the five stops stand, in % of the island's top: the road starts at the near edge and winds back to the
    // boss at the far end. Every other world winds the other way, and each has its own small bends.
    const CLIMB = [[22, 90], [72, 73], [27, 55], [71, 38], [50, 14]];
    function spots(si) {
        const r = U.rng(si * 31 + 5);
        return CLIMB.map(([x, y], i) => [(si % 2 ? 100 - x : x) + (i < 4 ? (r() - 0.5) * 9 : 0), y + (i < 4 ? (r() - 0.5) * 5 : 0)]);
    }
    // the island's slab: its top and the layers of its side
    const slab = $("#cm-slab"), isle = $("#cm-isle"), plane = $("#cm-plane");
    slab.append(...Array.from({ length: 8 }, (_, n) => U.el("i", { class: n === 0 ? "top" : "", style: { "--n": n } })));
    isle.addEventListener("animationend", e => { if (e.target === isle) isle.classList.remove("sail-in"); });
    // The island is painted like the Atlas (isle-paint.js, in a worker): its ground, the rock hanging under it, and the
    // landmarks standing on it. Small scenery stands among them, away from the road (the same for a world every time).
    const groundEl = U.el("canvas", { class: "ws-ground", width: 1800, height: 1500, "aria-hidden": "true" });
    const underEl = U.el("canvas", { class: "ws-under", width: 1400, height: 790, "aria-hidden": "true" });
    slab.firstElementChild.append(groundEl);
    plane.insertBefore(underEl, plane.firstChild);
    // The rock stands upright from the slab's widest line, and the slab's front rim is drawn 490 of its 790 rows down.
    // Where that rim falls on screen depends on the island's size, so the rock's height is worked out from the tilt
    // and the perspective (the numbers match .ws-isle, .ws-plane and .ws-slab).
    function fitUnder() {
        const h = plane.offsetHeight;
        if (!h) return;
        const tilt = 57 * Math.PI / 180, far = 1400, eye = isle.clientHeight * 0.08, middle = plane.offsetTop + h / 2;
        const seen = (y, z) => { const depth = far / (far - (y * Math.sin(tilt) + z * Math.cos(tilt))); return [eye + (middle + y * Math.cos(tilt) - z * Math.sin(tilt) - eye) * depth, depth]; };
        const [line, scale] = seen(-0.06 * h, -56), [rim] = seen(0.5 * h, -56);
        underEl.style.height = Math.round((rim - line) / scale * 790 / 490) + "px";
    }
    new ResizeObserver(fitUnder).observe(plane);
    function isleJob(si) {
        const b = biome(map[si].world), pts = spots(si), road = [];
        for (let i = 0; i <= (pts.length - 1) * 16; i++) { const [x, y] = roadPoint(pts, i / 16); road.push([10 + x * 0.8, 9 + y * 0.82]); }       // (in % of the top)
        return { world: map[si].world, seed: si + 1, ground: b.ground, hill: b.hill, path: b.path, road, ...IslePaint.layout(si + 1, road) };
    }
    const isleArt = new Map<any, any>();                  // world -> a promise of its pictures; the last few are kept
    let painter = null, painterBroken = false, paintId = 0;
    const paintWaiting = new Map<any, any>();
    function paintInPage(job) { return new Promise<any>((resolve, reject) => setTimeout(() => { try { resolve(IslePaint.paint(job)); } catch (err) { reject(err); } }, 30)); }
    function paintInWorker(job) {
        if (painterBroken || typeof Worker !== "function" || typeof OffscreenCanvas !== "function") return paintInPage(job);
        if (!painter) {
            const broke = () => { painterBroken = true; if (painter) painter.terminate(); painter = null; paintWaiting.forEach(w => paintInPage(w.job).then(w.resolve, w.reject)); paintWaiting.clear(); };
            try { painter = new Worker("js/isle-paint.js"); } catch (err) { painterBroken = true; return paintInPage(job); }
            painter.onerror = broke;
            painter.onmessage = e => {
                const w = paintWaiting.get(e.data.id);
                if (!w) return;
                paintWaiting.delete(e.data.id);
                if (e.data.error) { console.error("island", e.data.error); paintInPage(w.job).then(w.resolve, w.reject); } else w.resolve(e.data);
            };
        }
        return new Promise<any>((resolve, reject) => { const id = ++paintId; paintWaiting.set(id, { job, resolve, reject }); painter.postMessage({ id, ...job }); });
    }
    function isleArtFor(si, job = isleJob(si)) {
        const key = map[si].world;
        let art = isleArt.get(key);
        if (art) isleArt.delete(key);
        else { art = paintInWorker(job); art.catch(() => isleArt.delete(key)); }
        isleArt.set(key, art);
        while (isleArt.size > 5) {
            const [old, pictures] = isleArt.entries().next().value;
            isleArt.delete(old);
            pictures.then(p => [p.top, p.under, ...p.marks].forEach(b => b.close && b.close()), () => {});
        }
        return art;
    }
    function putPicture(el, picture) { const g = el.getContext("2d"); g.clearRect(0, 0, el.width, el.height); g.drawImage(picture, 0, 0); }
    function drawProps(si) {
        const box = $("#cm-props"), world = map[si].world, b = biome(world);
        for (const k of ["ground", "hill", "path"]) plane.style.setProperty("--" + k, b[k]);
        if (box.dataset.for === world) return;
        box.dataset.for = world;
        plane.classList.remove("painted");
        const r = U.rng(si * 131 + 17), job = isleJob(si);
        // (the scenery's box is the road's: 80% of the top across and 82% down, from 10% and 9%)
        const place = (p, k) => ({ "--x": ((p.x - 10) / 0.8).toFixed(1) + "%", "--y": ((p.y - 9) / 0.82).toFixed(1) + "%", "--k": k.toFixed(2) });
        const marks = job.marks.map(m => U.el("canvas", { class: "ws-prop ws-mark", width: 400, height: 440, "aria-hidden": "true", style: place(m, m.k) }));
        box.replaceChildren(...marks, ...job.props.map(p => U.el("div", { class: "ws-prop", style: place(p, p.k), html: `<svg viewBox="-40 -84 80 88" aria-hidden="true">${PROPS[b.prop](r)}</svg>` })));
        isleArtFor(si, job).then(art => {
            if (box.dataset.for !== world || !marks.every(m => m.isConnected)) return;
            putPicture(groundEl, art.top);
            putPicture(underEl, art.under);
            marks.forEach((m, i) => putPicture(m, art.marks[i]));
            plane.classList.add("painted");
            // the islands either side are painted next, ready for the trip
            const idle = window.requestIdleCallback || (f => setTimeout(f, 500));
            idle(() => { if (box.dataset.for !== world || U.view() !== "campaign") return; for (const k of [1, -1]) { const n = neighbour(si, k); if (map[n] && sectionOpen(n)) isleArtFor(n); } });
        }, err => console.error("island", err));
    }
    // The road is a smooth curve through the stops (Catmull-Rom, as cubic Béziers). u counts stops along it: 0 is the
    // first stop, 1.5 is halfway between the second and the third.
    function roadPoint(pts, u) {
        const i = U.clamp(Math.floor(u), 0, pts.length - 2), t = U.clamp(u - i, 0, 1), k = 1 - t;
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        return [0, 1].map(a => k * k * k * p1[a] + 3 * k * k * t * c1[a] + 3 * k * t * t * c2[a] + t * t * t * p2[a]);
    }
    function roadPath(pts, upTo = pts.length - 1) {
        if (upTo <= 0) return "";
        let d = "";
        for (let u = 0; u < upTo; u += 0.04) { const [x, y] = roadPoint(pts, u); d += (d ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2); }
        const [x, y] = roadPoint(pts, upTo);
        return d + "L" + x.toFixed(2) + " " + y.toFixed(2);
    }
    const reachedIn = si => LV(si).filter(l => unlocked(si, l)).length;        // how many of a world's stops are open
    function setRoad(si, reached) {
        const pts = spots(si), whole = roadPath(pts);
        $("#cm-road-bed").setAttribute("d", whole);
        $("#cm-road-ahead").setAttribute("d", whole);
        const done = sectionOpen(si) ? roadPath(pts, reached - 1) : "";
        $("#cm-road-done").setAttribute("d", done);
        $("#cm-road-flow").setAttribute("d", done);
    }
    const starRow = (n, cls = "") => { const box = U.el("span", { class: "ws-stars " + cls, role: "img", "aria-label": `${n} of 3 stars` }); for (let i = 0; i < 3; i++) box.append(icon("star", i < n ? "on" : "off")); return box; };
    const worldStars = si => LV(si).reduce((n, l) => n + ((record(si, l) || {}).stars || 0), 0);
    const levelName = (si, l) => (l === 5 ? bossOf(map[si].world).name : (lessonOf(si, l) ? lessonOf(si, l).name : label(map[si].levels[l - 1], sizeOf(map[si], l))));

    // A world mastered (three stars on every level) pays out once: coins and reward boxes. Also catches worlds
    // mastered before this existed (the next time the campaign is on screen).
    const MASTERY = { coins: 150, boxes: 2 };
    const masteryReward = `${MASTERY.coins} Coins and ${MASTERY.boxes} Reward Boxes`;
    function claimMastery() {
        if (!map || typeof Boxes === "undefined") return [];
        const got = [];
        map.forEach((s, si) => {
            if (worldStars(si) < LV(si).length * 3) return;
            const r = Collection.store();                       // read fresh: another tab may have claimed it
            if (r.mastered.includes(s.world)) return;
            r.mastered.push(s.world);
            Collection.save(r);
            data.coins = (data.coins || 0) + MASTERY.coins;
            for (let i = 0; i < MASTERY.boxes; i++) Boxes.add("general", `${Worlds.byId[s.world].name} Mastered`);
            got.push(s.world);
        });
        if (got.length) save();
        return got;
    }
    function announceMastery(got) {
        if (!got.length) return;
        FX.toast({ icon: "⭐", kicker: "WORLD MASTERED", title: got.length === 1 ? Worlds.byId[got[0]].name : `${got.length} Worlds`,
            text: got.length === 1 ? `${masteryReward} are yours.` : `Each pays ${masteryReward.toLowerCase()}.`, ms: 4200 });
        Sound.play("sparkle");
    }

    // hold: this stop is drawn as still locked (it's about to open, with its own little show: see openStop)
    function drawStage({ deal = false, hold = null } = {}) {
        const si = data.section, s = map[si], pts = spots(si), open = sectionOpen(si), f = frontier();
        const list = LV(si);
        setRoad(si, reachedIn(si) - (hold ? 1 : 0));
        stage.classList.toggle("is-locked", !open);
        drawProps(si);
        $("#cm-sky").replaceChildren(U.el("b", { text: Worlds.byId[s.world].name }), U.el("span", { text: isSecret(si) ? "Secret World" : `World ${si + 1} of ${MAIN} · ${bossOf(s.world).name}` }));
        stopsEl.replaceChildren();
        list.forEach((l, i) => {
            const rec = record(si, l), boss = l === 5, isOpen = unlocked(si, l) && l !== hold, isNext = isOpen && !rec && f.si === si && f.level === l;
            const state = rec ? "done" : isOpen ? "open" : "locked", [x, y] = pts[i], name = levelName(si, l);
            const stop = U.el("button", { type: "button", class: `ws-stop ${state}${boss ? " boss" : ""}${isNext ? " next" : ""}${l === data.sel ? " sel" : ""}`,
                style: { "--x": x + "%", "--y": y + "%", "--i": i + 1 }, "data-level": l, "aria-pressed": l === data.sel ? "true" : "false",
                "aria-label": `${boss ? "Boss: " + name : "Level " + l + ": " + name}, ${rec ? rec.stars + " of 3 stars" : isOpen ? "not played yet" : "locked"}`,
                onclick: () => pickLevel(l, true) });
            const disc = U.el("span", { class: "ws-disc" }, boss ? U.el("span", { class: "ws-boss-art", html: bossSvg(s.world) }) : U.el("b", { text: String(l) }));
            if (state === "locked" && !boss) disc.append(icon("lock", "ws-lock"));
            // the boss holds its page of the Everbook over its head until you win it back
            if (boss) disc.append(rec ? U.el("span", { class: "ws-wonmark", title: sealText(s.world) }, icon("check"))
                : U.el("span", { class: "ws-leaf", title: parentPage(s.world) ? `The ${pageName(parentPage(s.world))} page` : "Its page of the Everbook" }));
            stopsEl.append(U.el("i", { class: `ws-pad ${state}${boss ? " boss" : ""}${isNext ? " next" : ""}${l === data.sel ? " sel" : ""}`, style: { "--x": x + "%", "--y": y + "%" }, "data-level": l }));
            if (abilityPrize(si, l)) disc.append(U.el("span", { class: "ws-prize", title: `${rec ? "Unlocked" : "Unlocks"}: ${abilityPrize(si, l).name}` }, icon("bolt")));
            const tag = U.el("span", { class: "ws-tag" }, U.el("b", { text: name }));
            tag.append(rec ? starRow(rec.stars) : U.el("small", { text: isNext ? "Next" : boss ? "Boss" : label(s.levels[l - 1], sizeOf(s, l)) }));
            stop.append(disc, tag);
            stopsEl.append(stop);
        });
        // the world's own stars, and its seal once every one is won
        const got = worldStars(si), all = list.length * 3;
        const medal = medalEl;
        medal.hidden = !open;
        medal.classList.toggle("full", got >= all);
        medal.replaceChildren(icon("star"), U.el("b", { text: String(got) }), U.el("span", { text: ` / ${all}` }));
        if (got >= all || cleared(si, 5)) medal.append(U.el("em", { text: got >= all ? "World Mastered" : sealText(s.world) }));
        $("#cm-sky").append(medal);
        // a locked world: what opens it
        const lockedNote = $("#cm-locked");
        lockedNote.hidden = open;
        if (!open) lockedNote.replaceChildren(icon("lock"), U.el("p", { text: `Beat ${bossOf(map[si - 1].world).name} in ${Worlds.byId[map[si - 1].world].name} to open ${Worlds.byId[s.world].name}.` }));
        for (const [id, k] of [["#cm-prev", -1], ["#cm-next", 1]] as [string, number][]) {
            const b = $<any>(id), to = neighbour(si, k), there = map[to];
            b.hidden = !there;
            if (!there) continue;
            const name = Worlds.byId[there.world].name, shut = !sectionOpen(to);
            // (the way to a locked world shows where the road goes, and can't be taken yet)
            b.disabled = shut;
            b.replaceChildren(miniIsle(to), U.el("span", { class: "ws-edge-name" }, icon(shut ? "lock" : k < 0 ? "back" : "next"), U.el("span", { text: name })));
            b.setAttribute("aria-label", `${k < 0 ? "Previous" : "Next"} world: ${name}${shut ? ", locked" : ""}`);
            b.title = shut ? "Locked" : "";
        }
        drawHero();
        drawGate();
        if (deal && U.motion() !== "still") U.restart(stage, "deal");
        staged = true;
    }

    // ---------------------------------------------------------------------------------------------
    // The bar along the top: the way back to the Atlas (every world), the world on stage, stars, coins, the Everbook
    // ---------------------------------------------------------------------------------------------
    $("#cm-book").prepend(icon("book"));
    $("#cm-atlas").prepend(icon("map"));
    function drawBar() {
        const si = data.section, s = map[si], w = Worlds.byId[s.world], t = totals();
        $("#cm-name").textContent = w.name;
        $("#cm-where").textContent = isSecret(si) ? `Secret World · ${bossOf(s.world).name}'s ${s.world === "rift" ? "Prison" : "Lair"}` : `World ${si + 1} of ${MAIN} · ${bossOf(s.world).name}'s World`;
        $("#cm-total").replaceChildren(icon("star"), U.el("b", { text: String(t.stars) }), U.el("span", { text: ` / ${t.max * 3}` }));
        $("#cm-total").classList.toggle("glitched", glitched());
        $("#cm-coins").replaceChildren(icon("coin"), U.el("b", { text: String(data.coins) }));
        $("#cm-atlas").classList.toggle("gold", map.some((m, i) => secretWaiting(i)));   // (a secret world is waiting somewhere)
        if (atlasOn) drawAtlasHead();
    }
    // the worlds in the order they're shown (the Everbook's contents): the road, with each secret world
    // right after the world it branches off (map keeps them at the end, where Campaign.java puts them)
    function shownOrder() {
        const out = [];
        map.forEach((s, i) => {
            if (s.secret) return;
            out.push(i);
            for (const sec of SECRETS.filter(x => x.parent === s.world)) { const j = map.findIndex(m => m.world === sec.world); if (j >= 0 && secretStarted(sec.world)) out.push(j); }
        });
        return out;
    }
    // ---------------------------------------------------------------------------------------------
    // Your hero (hero.js): made the first time the campaign opens, changed in the Everbook,
    // standing on the stage at the level it's at and walking the road to the next one. data.hero is its look,
    // data.heroAt the level it stands on ({ si, level }), data.arrived the furthest world it has arrived in (each new
    // world plays its arrival scene once, see travel.js)
    // ---------------------------------------------------------------------------------------------
    const heroLook = () => Hero.fix(data.hero);
    let heroWalking = false, heroArt = "", heroArtFor = "";
    function heroSpot() {
        const at = data.heroAt, f = frontier();
        if (at && map && map[at.si] && LV(at.si).includes(at.level) && unlocked(at.si, at.level)) return at;
        return { si: f.si, level: f.level };
    }
    function heroNode() {
        const key = JSON.stringify(heroLook());
        if (key !== heroArtFor) { heroArtFor = key; heroArt = Hero.svg(heroLook(), "", { still: true }); }
        return U.el("div", { class: "ws-hero" }, U.el("div", { html: heroArt }));
    }
    const placeHero = (node, [x, y]: any) => { node.style.setProperty("--x", x.toFixed(2) + "%"); node.style.setProperty("--y", y.toFixed(2) + "%"); };
    // the hero stands on the stage only while its own world is the one on stage
    function drawHero() {
        if (heroWalking || !map) return;
        heroLayer.replaceChildren();
        const at = heroSpot();
        if (!data.hero || at.si !== data.section) return;
        const node = heroNode(), i = LV(at.si).indexOf(at.level);
        placeHero(node, spots(at.si)[i]);
        node.classList.toggle("at-boss", at.level === 5);
        heroLayer.append(node);
    }
    // walk the road from where the hero stands to a level of the world on stage (from another world it just appears)
    function walkHero(si, level) {
        if (!map || heroWalking) return Promise.resolve();
        const from = heroSpot();
        data.heroAt = { si, level };
        save();
        if (si !== data.section || from.si !== si || from.level === level || U.motion() === "still" || !data.hero) { drawHero(); return Promise.resolve(); }
        const pts = spots(si), a = LV(si).indexOf(from.level), b = LV(si).indexOf(level), ms = U.clamp(Math.abs(a - b) * 520, 600, 1900);
        heroWalking = true;
        heroLayer.replaceChildren();
        const node = heroNode();
        node.classList.add("walking");
        heroLayer.append(node);
        Sound.play("select");
        return new Promise<any>((done: any) => {
            const t0 = performance.now();
            const step = now => {
                const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
                const u = a + (b - a) * e, at = roadPoint(pts, u), ahead = roadPoint(pts, U.clamp(u + (b > a ? 0.05 : -0.05), 0, pts.length - 1));
                node.classList.toggle("left", ahead[0] < at[0] - 0.01);
                node.classList.toggle("at-boss", level === 5 && e > 0.8);
                placeHero(node, at);
                if (k < 1 && node.isConnected && U.view() === "campaign") return true;
                heroWalking = false; drawHero(); done();
                return false;
            };
            U.frames.add(step, 60, 1, "campaign-hero-walk");
        });
    }
    // the bosses you've beaten: each one gives your hero new parts (hero.js)
    const beatenBosses = () => (data.betaUnlock ? Bosses.list : (full || map || []).map(s => s.world).filter(w => data.levels[keyOf(w, 5)]));
    // The mode menu: the first thing a new campaign asks, before the hero's. Resolves with the mode, or null if you left.
    function chooseMode(): Promise<Mode | null> {
        return new Promise(resolve => {
            const finish = (m: Mode | null) => { removeEventListener("hashchange", leave); wrap.remove(); resolve(m); };
            const leave = () => finish(null);
            const cards = MODES.map(m => U.el("button", { type: "button", class: "mode-card " + m.id, onclick: () => finish(m.id) },
                U.el("h3", { text: m.name }),
                U.el("p", { class: "mode-text", text: m.text }),
                U.el("ul", { class: "mode-points" }, ...m.points.map(t => U.el("li", { text: t }))),
                U.el("span", { class: "btn primary", text: "Play " + m.name })));
            const wrap = U.el("div", { class: "mode-pick", role: "dialog", "aria-modal": "true", "aria-label": "Choose a Mode" },
                U.el("h2", { class: "mode-title", text: "Choose Your Mode" }),
                U.el("div", { class: "mode-cards" }, ...cards));
            // Escape leaves without choosing, and Tab stays on the two cards while the menu is open
            wrap.addEventListener("keydown", (e: KeyboardEvent) => {
                if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(null); return; }
                if (e.key !== "Tab") return;
                const at = (cards as HTMLElement[]).indexOf(document.activeElement as HTMLElement), step = e.shiftKey ? -1 : 1;
                e.preventDefault();
                (cards as HTMLElement[])[(at + step + cards.length) % cards.length].focus();
            });
            document.getElementById("overlay").appendChild(wrap);
            addEventListener("hashchange", leave);
            requestAnimationFrame(() => { wrap.classList.add("in"); (cards[0] as HTMLElement).focus(); });
        });
    }
    async function ensureMode(): Promise<boolean> {
        if (data.mode) return true;
        if (data.hero && !data.needMode) { data.mode = "standard"; save(); return true; }       // begun before there were modes
        const m = await chooseMode();
        if (!m) return false;
        data.mode = m;
        delete data.needMode;
        save();
        Achievements.announce(Achievements.campaign({ chose: m }));
        return true;
    }
    // every level of every world cleared (the Neon Overdrive only once it stands on the road)
    const campaignDone = () => WORLD_ORDER.every(w => (isRemix(w) && !remixOn()) || [1, 2, 3, 4, 5].every(L => !!data.levels[keyOf(w, L)]));
    // the campaign as the Completionist achievement counts it: all five levels of the fifteen worlds (the secret worlds are extra)
    const mainDone = () => !!map && map.every((s, si) => s.secret || LV(si).every(l => cleared(si, l)));
    // Reset Campaign, offered once it's finished: levels, stars, coins, items, abilities and checkpoints start again and the
    // mode is chosen again. The hero, the cosmetic rewards (Collection), the account, scores, streaks and achievements stay,
    // and so do today's Boss attempts (so a reset can't hand out fresh ones).
    async function resetCampaign() {
        if (!mainDone()) return;
        if (!(await U.ask({ title: "Reset Campaign?", text: "Your levels, stars, coins, items and abilities start again, and you pick a mode again. Your hero, rewards, scores, streaks, achievements and account stay. This can't be undone.", yes: "Reset", no: "Cancel" }))) return;
        Achievements.announce(Achievements.campaign({ reset: true }));
        const keep: Record<string, any> = { hero: data.hero, storySeen: data.storySeen, modesDone: data.modesDone, resets: (data.resets || 0) + 1, needMode: true };
        if (data.specials) keep.specials = data.specials;
        Game.stopSaving();
        U.store.set("campaign", keep);
        U.store.remove("companions");
        const progress = U.store.get<Record<string, unknown>>("progress", {});
        for (const slot of Object.keys(progress)) if (slot.startsWith("campaign-") || slot.startsWith("special-")) delete progress[slot];
        U.store.set("progress", progress);
        location.hash = "#campaign";
        location.reload();
    }
    async function editHero(first = false) {
        const look = await Hero.maker({ look: data.hero || null, first, beaten: beatenBosses() });
        if (!look) return false;
        data.hero = look;
        save();
        if (map && staged && U.view() === "campaign") { drawHero(); drawPage(); }
        return true;
    }
    // Coming back to the stage: a world reached for the first time plays its arrival scene, then the hero walks on
    async function heroOnMap(fresh = null) {
        if (!map || U.view() !== "campaign") return;
        const f = frontier();
        if (data.arrived == null) { data.arrived = data.storySeen && data.hero ? f.si : -1; save(); }
        if (!(await ensureMode())) return;
        if (!data.hero) {
            if (!(await editHero(true))) return;
        }
        // the Void has fallen: the Rift opens (if it wasn't watched right after the fight)
        if (riftPending()) { if (await playRiftArrival("campaign")) { showWorld(true); drawHero(); } return; }
        // a page that was taken without its scene being seen (a boss beaten before the secret worlds took pages)
        const theft = SECRETS.find(revealPending);
        if (theft) {
            await FX.cinematic(c => theftScene(c, theft, "campaign"), { stayOn: "campaign" });
            if (U.view() !== "campaign") return;
            drawBar(); drawStage(); drawPage(); drawHero();
        }
        // (a secret world is arrived at through its gate, never on the way: enterSecret)
        if (data.arrived >= MAIN && !beaten("space")) data.arrived = f.si;       // (a gate once counted as an arrival)
        if (f.si > data.arrived && !map[f.si].secret && U.view() === "campaign") {
            const from = data.arrived >= 0 ? map[data.arrived].world : null, to = map[f.si].world, before = data.arrived;
            data.arrived = f.si;
            data.heroAt = { si: f.si, level: 1 };
            save();
            if (data.section !== f.si) { data.section = f.si; data.sel = 1; save(); showWorld(true); }
            await U.need("travel").catch(() => null);
            if (typeof Travel !== "undefined") await FX.cinematic(c => Travel.arrive(c, from, to, heroLook(), { index: f.si, total: MAIN }), { stayOn: "campaign" });
            if (U.view() !== "campaign") { data.arrived = before; save(); return; }    // left the map: it plays next time
            drawHero();
            return;
        }
        if (fresh) { openStop(fresh); return; }
        const at = heroSpot();
        if (at.si === f.si && at.si === data.section && at.level < f.level && !data.betaUnlock) setTimeout(() => { if (U.view() === "campaign") walkHero(f.si, f.level); }, 500);
        else drawHero();
    }
    // A stop that has just opened: the road runs on to it, the hero walks along, and the stop wakes up
    async function openStop(level) {
        const si = data.section, pts = spots(si), i = LV(si).indexOf(level);
        if (i < 1 || U.motion() === "still") { drawStage(); return; }
        const walk = walkHero(si, level), t0 = performance.now(), ms = 900;
        await new Promise<any>((done: any) => {
            const step = now => {
                const k = Math.min(1, (now - t0) / ms), d = roadPath(pts, i - 1 + (1 - Math.pow(1 - k, 3)));
                $("#cm-road-done").setAttribute("d", d);
                $("#cm-road-flow").setAttribute("d", d);
                if (k < 1 && U.view() === "campaign" && data.section === si) return true;
                done();
                return false;
            };
            U.frames.add(step, 60, 1, "campaign-road-reveal");
        });
        await walk;
        if (U.view() !== "campaign" || data.section !== si) return;
        drawStage();
        const stop = stopsEl.querySelector(`.ws-stop[data-level="${level}"]`);
        if (!stop) return;
        U.restart(stop, "fresh");
        Sound.play("sparkle");
        const r = stop.querySelector(".ws-disc").getBoundingClientRect(), css = getComputedStyle(root);
        FX.ring({ x: r.left + r.width / 2, y: r.top + r.height / 2, color: css.getPropertyValue("--accent").trim() || "#ffd23f", r0: r.width / 2, r1: r.width * 1.5, dur: 0.6, width: 6 });
        FX.burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, n: 18, shape: "star", colors: ["#ffd23f", "#fff4c9", css.getPropertyValue("--accent").trim() || "#ffd23f"], speed: 240 });
    }

    // ---------------------------------------------------------------------------------------------
    // Changing the world on stage: the page's background (and with it every colour and face) becomes that world
    // ---------------------------------------------------------------------------------------------
    let fadeTimer: any = 0, greetTimer: any = 0, switching = false;
    // a world's companion says hello when the stage reaches it (its whole introduction the first time)
    function greetCompanion(id) {
        clearTimeout(greetTimer);
        greetTimer = setTimeout(() => {
            if (U.view() !== "campaign" || bookOn() || !Worlds.current || Worlds.current.id !== id || typeof Companions === "undefined") return;
            const line = Companions.greet(id);
            if (line) Mascot.say(line, { mood: "happy", hold: 6500 });
        }, 900);
    }
    function swapWorld(si, instant = false) {
        const id = map[si].world, bg = { style: { set opacity(v: string) { document.querySelectorAll<HTMLElement>("#world-bg, #world-bg-w").forEach(n => { n.style.opacity = v; }); } } };
        clearTimeout(fadeTimer);
        if (Worlds.current && Worlds.current.id === id) { bg.style.opacity = ""; return; }
        if (instant) { bg.style.opacity = ""; Worlds.use(id); greetCompanion(id); return; }
        bg.style.opacity = "0";
        fadeTimer = setTimeout(() => { if (U.view() === "campaign") { Worlds.use(id); greetCompanion(id); } bg.style.opacity = ""; }, 260);
    }
    // the stop a world opens on: the next one to play there, or its boss once it's all done
    function restStop(si) {
        const f = frontier();
        if (f.si === si) return f.level;
        return sectionOpen(si) && LV(si).every(l => cleared(si, l)) ? 5 : 1;
    }
    function showWorld(instant = false) {
        swapWorld(data.section, instant);
        drawBar(); drawStage({ deal: true }); drawPage();
    }
    // go to world si (and a stop there): the road slides away, the world changes behind it, the new road is dealt in
    function go(si, level?) {
        if (!map || !map[si] || switching) return;
        if (atlasOn) closeAtlas(true);
        if (si === data.section) { if (level) pickLevel(level); return; }
        // the world you're about to reach for the first time: its arrival plays (and brings you there) instead
        const f = frontier();
        if (si === f.si && data.arrived != null && si > data.arrived && !map[si].secret && U.view() === "campaign") { heroOnMap(); return; }
        const dir = si > data.section ? 1 : -1;
        const land = () => {
            data.section = si;
            data.sel = level || restStop(si);
            save();
            Mascot.hush();
            pageEl.classList.remove("up");
            showWorld(U.motion() === "still");
        };
        if (U.motion() === "still") { land(); return; }
        // the island sails off one way and the next one sails in from the other
        switching = true;
        isle.style.setProperty("--dir", dir as any);
        isle.classList.remove("sail-in");
        isle.classList.add("sail-out");
        $("#cm-sky").classList.add("out");
        Sound.play("worldSwap", map[si].world);
        setTimeout(() => { land(); isle.classList.remove("sail-out"); isle.classList.add("sail-in"); $("#cm-sky").classList.remove("out"); U.restart(pageEl, "turn"); switching = false; }, 300);
    }

    // ---------------------------------------------------------------------------------------------
    // The page beside the road: the Everbook's page for the world on stage, open at the stop you picked
    // ---------------------------------------------------------------------------------------------
    // About how long a boss fight takes: each phase's puzzle at your own average on levels like it (same difficulty
    // and size), or its par time if you haven't played one, but never longer than the boss itself takes
    function fightEstimate(si) {
        const s = map[si], phases = [[s.levels[4], sizeOf(s, 5)], ...laterPhases(s)];
        const mine = {};
        map.forEach((sec, i) => LV(i).forEach(L => {
            const r = L < 5 && record(i, L);
            if (r && r.seconds > 0) (mine[sec.levels[L - 1] + "x" + sizeOf(sec, L)] = mine[sec.levels[L - 1] + "x" + sizeOf(sec, L)] || []).push(r.seconds);
        }));
        let total = 0, yours = false;
        phases.forEach(([d, size], k) => {
            const t = mine[d + "x" + size];
            if (t) yours = true;
            total += Math.min(t ? t.reduce((a, b) => a + b, 0) / t.length : par(d, size), botTimeFor(d, size, paceOf(s.world), k + 1, s.world) * (surged(s.world) ? SURGE.time : 1));
        });
        return { phases: phases.length, minutes: Math.max(1, Math.round(total / 60)), yours };
    }
    // a small live portrait of a world's companion (it blinks and breathes while it's on the page)
    const portraits = new Set<any>();
    let portraitStop = null, portraitLast = 0;
    const paintPortrait = (p, dt) => {
        const g = p.cv.getContext("2d"), st = p.st, k = (p.size * 2) / 160;
        st.t += dt; st.blinkIn -= dt;
        if (st.blinkIn < 0) { st.blink = 1; st.blinkIn = 2.2 + Math.random() * 3; }
        st.blink = Math.max(0, st.blink - dt * 7);
        g.setTransform(k, 0, 0, k, 0, 0);
        g.clearRect(0, 0, 160, 160);
        try { p.w.mascot.draw(g, st); } catch (err) { /* a world without a drawable companion */ }
    };
    function portraitFrame(now) {
        if (document.hidden || U.motion() === "still") { portraitStop = null; return false; }
        const dt = Math.min(0.05, (now - portraitLast) / 1000);
        portraitLast = now;
        let seen = 0;
        for (const p of portraits) {
            if (!p.cv.isConnected && p.st.t > 1) { portraits.delete(p); continue; }
            if (view.hidden && view.contains(p.cv)) continue;       // on the map's page, and the map isn't showing
            seen++;
            paintPortrait(p, dt);
        }
        if (seen) return true;
        portraitStop = null;
        return false;
    }
    function wakePortraits() {
        if (!portraitStop && !document.hidden && U.motion() !== "still") {
            portraitLast = performance.now();
            portraitStop = U.frames.add(portraitFrame, 60, 2, "campaign-portraits");
        }
    }
    function stopPortraits() { if (portraitStop) portraitStop(); portraitStop = null; }
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) stopPortraits(); else wakePortraits(); });
    if (typeof Settings !== "undefined" && Settings.on) Settings.on(key => { if (key === "effects") { if (U.motion() === "still") stopPortraits(); else wakePortraits(); } });
    function portrait(worldId, size = 52) {
        const cv = U.el("canvas", { class: "dk-companion", width: size * 2, height: size * 2, style: { width: size + "px", height: size + "px" }, "aria-hidden": "true" });
        const w = Worlds.byId[worldId];
        if (!w || !w.mascot) return cv;
        const p = { cv, w, size, st: { t: Math.random() * 3, blink: 0, mood: "happy", look: 0, talk: 0, excite: 0, hop: 0, blinkIn: 1 + Math.random() * 3 } };
        portraits.add(p);
        paintPortrait(p, 0);
        wakePortraits();
        return cv;
    }
    const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
    let moveShown = 0;                          // which of a boss's moves is explained on its page
    // A boss's page is sorted into sections under a header that stays at the top while the page scrolls
    function groupBossPage(body: HTMLElement) {
        const head = U.el("header", { class: "dk-head" });
        const secs = { story: ["Story"], moves: ["Moves"], abil: ["Abilities"], stats: ["Stats"] };
        const parts = Object.fromEntries(Object.entries(secs).map(([k, [name]]) => [k, U.el("section", { class: "dk-sec", "data-sec": k }, U.el("h3", { class: "dk-sub", text: name }))]));
        let review = false;
        for (const node of [...body.children]) {
            if (node.matches(".dk-folio, .dk-kicker, .dk-title")) head.append(node);
            else if (node.matches(".dk-facts, .eb-goals, .sec-stats")) parts.stats.append(node);
            else if (node.matches(".sec-abil")) parts.abil.append(node);
            else if (node.matches(".dk-sub")) { if (node.textContent === "Boss Review") { review = true; parts.moves.append(node); } }   // ("Its Moves" is the section's own heading)
            else if (node.matches(".dk-move-grid, .dk-move-what") || (review && node.matches(".eb-prose"))) parts.moves.append(node);
            else parts.story.append(node);
        }
        body.replaceChildren(head, ...Object.values(parts).filter(p => p.children.length > 1));
    }
    wide.addEventListener("change", () => { if (onStage()) drawPage(); });

    function drawPage() {
        const si = data.section, s = map[si], w = Worlds.byId[s.world], l = data.sel, boss = l === 5, rec = record(si, l), open = unlocked(si, l);
        const d = s.levels[l - 1], size = sizeOf(s, l), b = bossOf(s.world), won = cleared(si, 5);
        const keep = pageEl.querySelector(".ws-p-body"), keepTop = keep && keep.dataset.for === si + "-" + l ? keep.scrollTop : 0;
        const body = U.el("div", { class: "ws-p-body", "data-for": si + "-" + l });
        body.append(U.el("div", { class: "dk-folio" },
            U.el("span", { class: "eb-ch-n", text: isSecret(si) ? "?" : String(si + 1) }),
            won ? U.el("span", { class: "dk-seal" }, icon("check"), U.el("span", { text: sealText(s.world) }))
                : U.el("span", { class: "dk-held", text: parentPage(s.world) ? `Holds the ${pageName(parentPage(s.world))} Page` : `Held by ${b.name}` })));
        const thief = won && !isSecret(si) && !pageWon(s.world) ? thiefOf(s.world) : null;
        if (thief) body.append(U.el("p", { class: "eb-small why" }, icon("spark"), U.el("span", { text: `${thief.boss} has this world's page. Win it back in ${thief.name}.` })));
        body.append(U.el("span", { class: "dk-kicker", text: boss ? "Boss" : `Level ${l} of ${LV(si).length - 1}` }),
            U.el("h2", { class: "dk-title", text: boss ? b.name : `${w.name} ${l}` }));
        if (boss) {
            const th = Powers.threat(si, MAIN), est = fightEstimate(si), moves = Powers.MOVES[s.world] || [];
            body.append(U.el("p", { class: "dk-facts", title: est.yours ? "From your own times on levels like these" : "A typical time" },
                `${plural(est.phases, "Phase")} · About ${plural(est.minutes, "Minute")} · Threat `, U.el("span", { class: "dk-threat", role: "img", "aria-label": `${th.stars} of 5` }, ...[1, 2, 3, 4, 5].map(k => U.el("i", { class: k <= th.stars ? "on" : "" })))));
            body.append(U.el("div", { class: "eb-plate dk-boss-plate" }, U.el("div", { class: "dk-vs" },
                U.el("div", { html: Hero.svg(heroLook()) }), U.el("b", { text: "vs" }), U.el("div", { html: bossSvg(s.world) }))));
            body.append(U.el("p", { class: "dk-taunt", text: `“${b.taunt}”` }));
            if (surged(s.world)) body.append(U.el("p", { class: "eb-small why" }, icon("bolt"), U.el("span", { text: "Supercharged: it solves and attacks far faster than any boss, but your words crack its board, its targets take one click and your abilities hit twice as hard." })));
            if (b.story) body.append(U.el("p", { class: "eb-prose", text: b.story }));
            // its page of the Everbook: what it does with it, and for a boss you've beaten, whether it still may
            const ult = typeof Ultimates !== "undefined" ? Ultimates.of(s.world) : null;
            if (ult) {
                body.append(U.el("h3", { class: "dk-sub", text: "Its Page" }), U.el("p", { class: "eb-prose" }, U.el("b", { text: ult.name + ". " }), ult.tells),
                    U.el("p", { class: "eb-small" }, icon("bolt"), U.el("span", { text: "It can use its page again in the same fight. Each time it fills sooner and hits harder." })));
                if (beaten(s.world)) {
                    const on = ultimateOn(s.world);
                    body.append(U.el("p", { class: "eb-small" }, icon("check"), U.el("span", { text: "You hold its page, so it can't use it unless you let it." })),
                        U.el("button", { type: "button", class: "ws-link", "aria-pressed": on ? "true" : "false", text: `Let It Use Its Page: ${on ? "On" : "Off"}`,
                            onclick: () => { Sound.play("select"); data.ultReplay = { ...data.ultReplay, [s.world]: !on }; save(); drawPage(); } }));
                }
            }
            // its moves: tap one to read what it does
            if (moves.length) {
                moveShown = U.clamp(moveShown, 0, moves.length - 1);
                const what = U.el("p", { class: "dk-move-what", "aria-live": "polite" });
                const grid = U.el("div", { class: "dk-move-grid", role: "group", "aria-label": "Its moves" });
                const show = k => { moveShown = k; [...grid.children].forEach((c, n) => c.setAttribute("aria-pressed", n === k ? "true" : "false")); what.replaceChildren(U.el("b", { text: moves[k].name + ". " }), "It " + moves[k].desc); };
                moves.forEach((m, k) => grid.append(U.el("button", { type: "button", class: "dk-move", onclick: () => { Sound.play("select"); show(k); } }, U.el("span", { text: m.icon, "aria-hidden": "true" }), U.el("b", { text: m.name }))));
                show(moveShown);
                body.append(U.el("h3", { class: "dk-sub", text: "Its Moves" }), grid, what);
            }
            const lesson = lessonOf(si, l);
            if (lesson) body.append(U.el("h3", { class: "dk-sub", text: "Boss Review" }), U.el("p", { class: "eb-prose", text: lesson.practise }));
        } else {
            body.append(U.el("p", { class: "dk-facts", text: `${label(d, size)} · Par ${U.fmtTime(par(d, size))}` }));
            const lesson = lessonOf(si, l);
            if (lesson) body.append(U.el("h3", { class: "dk-lesson" }, U.el("small", { text: "Lesson" + (lesson.round > 1 ? ` · Round ${lesson.round}` : "") }), lesson.name),
                U.el("p", { class: "eb-prose", text: lesson.practise }), U.el("p", { class: "eb-tip" }, icon("spark"), U.el("span", { text: lesson.tip })));
            if (corrupts(s.world)) body.append(U.el("p", { class: "eb-small why" }, icon("clock"), U.el("span", { text: "The corruption meter rises as you solve. Finished words push it back. If it fills, the level is lost." })));
        }
        const got = rec ? rec.stars : 0;
        const goals = boss ? ["Win the Race", `Boss Kept Under ${Math.round(STAR_CLOSE[0] * 100)}%`, `Boss Kept Under ${Math.round(STAR_CLOSE[1] * 100)}%`] : ["Solve It", "No Items", starGoal(lessonOf(si, l), d, size)[0]];
        body.append(U.el("ul", { class: "eb-goals", "aria-label": "Stars" }, ...goals.map((g, i) => U.el("li", { class: i < got ? "got" : "" }, icon("star"), U.el("span", { text: g })))));
        const prize = abilityPrize(si, l);
        if (prize) body.append(U.el("p", { class: "eb-small sec-abil" }, icon("bolt"), U.el("span", { text: rec ? `You unlocked ${prize.name} here.` : `Clear it to unlock ${prize.name}.` })));
        if (rec) body.append(U.el("p", { class: "eb-small sec-stats" }, icon("check"), U.el("span", { text: `Best: ${U.fmtTime(rec.seconds || 0)}` })));
        if (boss && !rec && Hero.giftNames && Hero.giftNames(s.world)) body.append(U.el("p", { class: "eb-small sec-abil" }, icon("hero"), U.el("span", { text: `Win for your hero: ${Hero.giftNames(s.world).join(", ")}.` })));
        if (boss && open && !map[si].secret) body.append(checkpointPanel(s.world, si, l));
        // the companion's note in the margin
        const line = typeof Companions !== "undefined" && (boss ? Companions.boss(s.world, "before") : Companions.level(s.world, l));
        if (w.mascot && line) body.append(U.el("figure", { class: "dk-note" }, portrait(s.world), U.el("figcaption", {}, U.el("b", { text: w.mascot.name }), U.el("q", { text: line }))));

        // a boss's page: a header that stays put, then its Story, Moves, Abilities and Stats
        if (boss) groupBossPage(body);

        const foot = U.el("div", { class: "ws-p-go" });
        if (boss && open) foot.append(loadoutBox(s.world, drawPage));
        const why = !open ? (!sectionOpen(si) ? `Beat ${bossOf(map[si - 1].world).name} First` : `Clear Level ${prevLevel(si, l)} First`) : "";
        foot.append(U.el("button", { type: "button", class: "ws-play", disabled: !open, onclick: () => dive(l) },
            icon(open ? "play" : "lock"), U.el("span", { text: !open ? why : boss ? (rec ? "Fight Again" : "Fight") : rec ? "Play Again" : "Play" })));
        foot.append(U.el("div", { class: "ws-p-links" },
            U.el("button", { type: "button", class: "ws-link", text: "Shop", onclick: () => openBook("shop", { shopTab: boss ? "abilities" : "items" }) }),
            boss ? U.el("button", { type: "button", class: "ws-link", text: "How It Works", onclick: () => HowTo.open("boss") }) : U.el("button", { type: "button", class: "ws-link", text: "Skills", onclick: () => openBook("skills") })));
        pageEl.replaceChildren(body, foot);
        pageEl.classList.toggle("is-boss", boss);
        body.scrollTop = keepTop;
    }
    // A boss's checkpoint, on its sheet (Standard): each phase as a dot, what's kept, and buttons to carry on from it or start
    // over. Hardcore has no saves, and says so.
    function checkpointPanel(world, si, level) {
        const n = 1 + laterPhases(map[si]).length;
        if (!savesPhases(modeNow())) return U.el("p", { class: "eb-small cp-none" }, icon("lock"), U.el("span", { text: "Hardcore: no saves. A lost fight starts over at Phase 1." }));
        const cp = checkpointOf(keyOf(world, 5)), line = checkpointLine(cp, n);
        const pips = U.el("ol", { class: "cp-pips", "aria-label": "Phases" }, ...Array.from({ length: n }, (_, i) => {
            const k = i + 1, state = cp ? (k < cp.phase ? "done" : k === cp.phase ? "now" : "next") : "next";
            return U.el("li", { class: "cp-pip " + state }, U.el("b", { text: String(k) }), U.el("small", { text: state === "done" ? "Beaten" : state === "now" ? "Saved" : "To Come" }));
        }));
        const panel = U.el("section", { class: "cp-panel" + (cp ? " has" : ""), "aria-label": "Checkpoint" },
            U.el("h3", { class: "cp-title" }, icon("spark"), U.el("span", { text: line ? line.title : "No Checkpoint Yet" })),
            n > 1 ? pips : null,
            U.el("p", { class: "cp-sub", text: line ? line.sub : n > 1 ? "Lose a fight in Phase 2 or later and it saves here." : "This boss has one phase, so there is nothing to save." }));
        if (cp) panel.append(U.el("div", { class: "cp-actions" },
            U.el("button", { type: "button", class: "btn primary", text: "Restart From Checkpoint", onclick: () => dive(level) }),
            U.el("button", { type: "button", class: "btn ghost", text: "Start Over", onclick: () => { delete checkpoints()[keyOf(world, 5)]; save(); drawPage(); } })));
        return panel;
    }
    // pick a stop of the world on stage; picking the one that's already open plays it
    function pickLevel(l, fromStage = false) {
        const si = data.section;
        if (fromStage && data.sel === l && unlocked(si, l) && !phone.matches) { dive(l); return; }
        if (fromStage && phone.matches && data.sel === l) pageEl.classList.toggle("up");
        data.sel = l;
        save();
        Sound.play("select");
        stopsEl.querySelectorAll(".ws-stop").forEach(b => { const on = +b.dataset.level === l; b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on ? "true" : "false"); if (on) U.restart(b, "bump"); });
        stopsEl.querySelectorAll(".ws-pad").forEach(p => p.classList.toggle("sel", +p.dataset.level === l));
        if (U.motion() !== "still") U.restart(pageEl, "turn");
        moveShown = 0;
        drawPage();
        if (l === 5) bossSay();
        if (fromStage && unlocked(si, l) && data.hero) walkHero(si, l);
    }

    // ---------------------------------------------------------------------------------------------
    // The secret worlds: five hidden places, each branching off a world, opened by beating that world's boss.
    // Nothing says they exist before that. The Celestial Rift (off Deep Space) tears open the moment the Void falls.
    // In the other four, the beaten boss's page never reaches the book: the secret world's boss takes it (the scenes
    // are in heist.js) and holds it until beaten. A way into the secret world then shows on the parent island, and it
    // has an island of its own in the Atlas. data.heists: { id: true } the theft has been seen;
    // data.visited: { world: true } its arrival scene has been.
    // ---------------------------------------------------------------------------------------------
    const SECRETS = [
        { id: "hollow", parent: "squirrel", world: "hollow", name: "The Great Hollow", boss: "The Giant Squirrel", color: "#8a5a2b", },
        { id: "atlantis", parent: "ocean", world: "atlantis", name: "Atlantis", boss: "Poseidon", color: "#1f8fb8", },
        { id: "dunes", parent: "desert", world: "dunes", name: "The Sunken Dunes", boss: "The Sandworm", color: "#c98a3c", },
        { id: "cave", parent: "volcano", world: "cave", name: "The Lava Cave", boss: "The Lava Beast", color: "#d9481f", },
        { id: "rift", parent: "space", world: "rift", name: "The Celestial Rift", boss: "The Cursed Angel", color: "#9b6bff", }
    ];
    // Each secret world's way in, drawn as part of its parent's island. Moving parts carry wy- classes (campaign.css).
    const WAYS = {
        hollow: `<svg viewBox="0 0 160 170" aria-hidden="true">
<defs><radialGradient id="way-hol-in"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#d98a2a"/><stop offset="1" stop-color="#2a1406"/></radialGradient></defs>
<ellipse cx="80" cy="162" rx="66" ry="7" fill="#000" opacity=".22"/>
<circle cx="36" cy="52" r="28" fill="#b9621f" stroke="#3a2412" stroke-width="2.5"/><circle cx="122" cy="50" r="30" fill="#a8501c" stroke="#3a2412" stroke-width="2.5"/><circle cx="80" cy="34" r="33" fill="#d1842b" stroke="#3a2412" stroke-width="2.5"/>
<path d="M44 160 Q58 150 54 116 Q50 82 38 58 L58 66 Q62 46 74 38 L82 60 Q92 42 108 36 L106 64 L128 56 Q108 82 106 118 Q104 150 118 160 L98 156 L92 164 L80 155 L68 164 L62 155Z" fill="#8a5a2b" stroke="#3a2412" stroke-width="3" stroke-linejoin="round"/>
<path d="M62 78 Q66 100 62 150 M98 76 Q92 96 97 148 M74 66 Q72 74 74 82 M88 144 v10" fill="none" stroke="#5c3a1a" stroke-width="3" stroke-linecap="round"/>
<path d="M80 86 Q102 90 100 118 Q99 142 80 143 Q60 142 60 118 Q59 90 80 86Z" fill="url(#way-hol-in)" stroke="#3a2412" stroke-width="4"/>
<path d="M60 112 Q62 82 80 82 Q99 82 101 112" fill="none" stroke="#b98a4e" stroke-width="5" stroke-linecap="round"/>
<g class="wy-glow" fill="#fff3bd"><path d="M71 108 q5 -5 9 0 q-4 3 -9 0Z M86 108 q5 -5 9 0 q-5 3 -9 0Z"/></g>
<g stroke="#3a2412" stroke-width="2"><path d="M70 136 q-6 8 0 14 q6 -6 0 -14Z" fill="#c8892f"/><path d="M63 138 q7 -8 14 0Z" fill="#6b4320"/></g>
<circle cx="22" cy="70" r="15" fill="#d1842b" stroke="#3a2412" stroke-width="2.5"/><circle cx="138" cy="72" r="14" fill="#d1842b" stroke="#3a2412" stroke-width="2.5"/><circle cx="58" cy="26" r="17" fill="#e39b3a" stroke="#3a2412" stroke-width="2.5"/><circle cx="104" cy="28" r="16" fill="#e39b3a" stroke="#3a2412" stroke-width="2.5"/>
<g class="wy-fall" fill="#e39b3a" stroke="#3a2412" stroke-width="1"><path d="M28 88 q10 0 10 10 q-10 0 -10 -10Z"/><path d="M130 94 q-9 2 -8 11 q10 -1 8 -11Z"/></g>
<g class="wy-twinkle" fill="#fff6a8"><circle cx="46" cy="104" r="2.4"/><circle cx="116" cy="122" r="2"/><circle cx="108" cy="90" r="1.6"/><circle cx="40" cy="132" r="1.8"/></g>
</svg>`,
        atlantis: `<svg viewBox="0 0 200 150" aria-hidden="true">
<defs><radialGradient id="way-atl-air"><stop offset="0" stop-color="#bff7ff" stop-opacity=".9"/><stop offset="1" stop-color="#1f8fb8" stop-opacity="0"/></radialGradient>
<linearGradient id="way-atl-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd3de"/><stop offset="1" stop-color="#12557e"/></linearGradient></defs>
<ellipse class="wy-glow" cx="100" cy="76" rx="96" ry="70" fill="url(#way-atl-air)"/>
<ellipse cx="100" cy="120" rx="86" ry="24" fill="#1b6f97" stroke="#14455c" stroke-width="2.5"/>
<g class="wy-city">
<path d="M40 118 V70 h16 V118Z" fill="#9fd9d2" stroke="#14455c" stroke-width="2"/><path d="M38 71 L48 52 L58 71Z" fill="#f3c64e" stroke="#14455c" stroke-width="2" stroke-linejoin="round"/><rect x="46" y="80" width="4" height="9" rx="2" fill="#fff2a8"/><path d="M144 118 V62 h17 V118Z" fill="#9fd9d2" stroke="#14455c" stroke-width="2"/><path d="M142 63 L152 44 L163 63Z" fill="#f3c64e" stroke="#14455c" stroke-width="2" stroke-linejoin="round"/><rect x="150" y="72" width="4" height="9" rx="2" fill="#fff2a8"/><path d="M58 118 V92 h12 V118Z" fill="#9fd9d2" stroke="#14455c" stroke-width="2"/><path d="M56 93 L64 74 L72 93Z" fill="#f3c64e" stroke="#14455c" stroke-width="2" stroke-linejoin="round"/><rect x="62" y="102" width="4" height="9" rx="2" fill="#fff2a8"/><path d="M128 118 V88 h13 V118Z" fill="#9fd9d2" stroke="#14455c" stroke-width="2"/><path d="M126 89 L134 70 L143 89Z" fill="#f3c64e" stroke="#14455c" stroke-width="2" stroke-linejoin="round"/><rect x="132" y="98" width="4" height="9" rx="2" fill="#fff2a8"/>
<path d="M70 118 V78 h60 v40Z" fill="#c9efe8" stroke="#14455c" stroke-width="2.5"/>
<path d="M66 78 Q100 26 134 78Z" fill="#f3c64e" stroke="#14455c" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M82 74 Q92 46 100 52 M100 52 Q112 54 118 74 M100 52 V77" fill="none" stroke="#fff2a8" stroke-width="2"/>
<path d="M100 52 V30 M91 24 v7 q0 6 9 6 q9 0 9 -6 v-7 M100 22 v14" fill="none" stroke="#14455c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M100 52 V30 M91 24 v7 q0 6 9 6 q9 0 9 -6 v-7 M100 22 v14" fill="none" stroke="#ffe27a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="74" y="86" width="6" height="30" fill="#eafaf6" stroke="#14455c" stroke-width="1.5"/><rect x="86" y="86" width="6" height="30" fill="#eafaf6" stroke="#14455c" stroke-width="1.5"/><rect x="108" y="86" width="6" height="30" fill="#eafaf6" stroke="#14455c" stroke-width="1.5"/><rect x="120" y="86" width="6" height="30" fill="#eafaf6" stroke="#14455c" stroke-width="1.5"/>
<path d="M93 118 V98 a7 7 0 0 1 14 0 V118Z" fill="#fff2a8" stroke="#14455c" stroke-width="2"/>
</g>
<path d="M14 120 Q20 146 100 146 Q180 146 186 120 Q166 130 143 120 Q122 110 100 120 Q78 130 57 120 Q34 110 14 120Z" fill="url(#way-atl-sea)" stroke="#14455c" stroke-width="2.5" stroke-linejoin="round"/>
<g class="wy-wave" fill="none" stroke="#e6feff" stroke-width="2.4" stroke-linecap="round"><path d="M34 128 q10 -6 20 0 t20 0"/><path d="M112 136 q10 -6 20 0 t20 0"/><path d="M80 126 q8 -5 16 0 t16 0"/></g>
<g class="wy-rise" fill="none" stroke="#e6feff" stroke-width="1.5"><circle cx="30" cy="104" r="4"/><circle cx="170" cy="96" r="3"/><circle cx="162" cy="112" r="5"/><circle cx="42" cy="88" r="2.4"/></g>
</svg>`,
        dunes: `<svg viewBox="0 0 180 150" aria-hidden="true">
<defs><radialGradient id="way-dun-pit"><stop offset="0" stop-color="#1c0e04"/><stop offset=".45" stop-color="#5a3712"/><stop offset="1" stop-color="#e3ab55"/></radialGradient></defs>
<ellipse cx="90" cy="116" rx="86" ry="31" fill="#e8b862" stroke="#7a4a18" stroke-width="2.5"/>
<ellipse cx="90" cy="117" rx="66" ry="23" fill="url(#way-dun-pit)"/>
<g fill="none" stroke="#fbe0a4" stroke-width="2" stroke-linecap="round" class="wy-twinkle"><path d="M34 116 Q40 134 78 138"/><path d="M146 114 Q138 98 104 95"/><path d="M52 112 Q60 101 82 100"/><path d="M128 122 Q116 132 94 132"/></g>
<g class="wy-bob" stroke="#7a4a18" stroke-width="2.5" stroke-linejoin="round">
<path d="M60 118 L88 38 L104 40 L128 116 Q94 128 60 118Z" fill="#d99b45"/>
<path d="M96 40 L128 116 Q112 121 96 121Z" fill="#b9782c"/>
<path d="M88 38 L96 22 L104 40Z" fill="#ffd95e"/>
<path d="M80 62 h31 M73 82 h44 M67 100 h56" fill="none" stroke-width="1.6"/>
<path d="M85 118 V96 a9 9 0 0 1 18 0 V119Z" fill="#2a1406"/>
</g>
<g class="wy-glow" fill="#7ff0e0"><circle cx="94" cy="100" r="3"/><circle cx="96" cy="28" r="3.5" fill="#fff6c0"/></g>
<g fill="#cf9440" stroke="#7a4a18" stroke-width="2" stroke-linejoin="round"><path d="M24 118 L18 72 L32 68 L34 80 L40 117Z"/><path d="M17 72 l-2 -8 l18 -4 l1 8Z"/><path d="M144 116 L150 84 L160 88 L164 83 L162 118Z"/></g>
<path d="M4 118 Q20 150 90 148 Q160 150 176 118 Q156 138 90 139 Q24 138 4 118Z" fill="#f0c775" stroke="#7a4a18" stroke-width="2.5" stroke-linejoin="round"/>
<g class="wy-sink" fill="#fff0c4"><circle cx="58" cy="108" r="1.8"/><circle cx="124" cy="108" r="1.6"/><circle cx="70" cy="126" r="1.5"/><circle cx="112" cy="126" r="1.9"/><circle cx="48" cy="120" r="1.4"/></g>
</svg>`,
        cave: `<svg viewBox="0 0 180 150" aria-hidden="true">
<defs><radialGradient id="way-cav-in" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#fff3a0"/><stop offset=".35" stop-color="#ff7a1f"/><stop offset=".75" stop-color="#7a1606"/><stop offset="1" stop-color="#1a0503"/></radialGradient></defs>
<g class="wy-rise" fill="#8a7a78" opacity=".55"><circle cx="76" cy="30" r="10"/><circle cx="90" cy="18" r="13"/><circle cx="104" cy="32" r="8"/></g>
<ellipse cx="90" cy="138" rx="82" ry="10" fill="#000" opacity=".25"/>
<path d="M6 138 L22 92 L34 100 L46 54 L64 62 L82 30 L98 46 L116 36 L130 70 L148 64 L156 104 L170 112 L176 138Z" fill="#4a2c2a" stroke="#1c0c0a" stroke-width="3" stroke-linejoin="round"/>
<path d="M46 54 L52 90 L22 92 M82 30 L80 62 L64 62 M116 36 L112 66 L130 70 M148 64 L136 100 L156 104" fill="none" stroke="#6e4440" stroke-width="3" stroke-linejoin="round"/>
<path d="M48 138 Q44 80 90 70 Q136 80 132 138Z" fill="url(#way-cav-in)" stroke="#1c0c0a" stroke-width="3.5"/>
<path d="M60 92 l6 17 l5 -22 l7 14 l6 -25 l8 22 l7 -19 l6 24 l7 -15 l4 18 L122 92 Q108 72 90 72 Q70 74 60 92Z" fill="#33191a" stroke="#1c0c0a" stroke-width="2" stroke-linejoin="round"/>
<g class="wy-glow"><path d="M70 138 Q78 122 90 126 Q104 121 112 138 L128 148 Q106 143 100 150 Q90 141 76 149 Q70 142 52 147Z" fill="#ff8a1f"/><path d="M80 137 Q90 129 101 137 Q96 144 88 142Z" fill="#ffe36a"/></g>
<path class="wy-glow" d="M34 100 l7 13 l-5 9 l8 12 M148 78 l-7 15 l6 8 l-4 14" fill="none" stroke="#ff7a1f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<g class="wy-embers" fill="#ffd04a"><circle cx="72" cy="118" r="2"/><circle cx="104" cy="124" r="2.4"/><circle cx="90" cy="108" r="1.6"/><circle cx="112" cy="106" r="1.4"/></g>
</svg>`,
        rift: `<svg viewBox="0 0 200 150" aria-hidden="true">
<defs><radialGradient id="way-rift-air"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".45" stop-color="#b58bff" stop-opacity=".6"/><stop offset="1" stop-color="#6b3fd0" stop-opacity="0"/></radialGradient>
<radialGradient id="way-rift-ray" gradientUnits="userSpaceOnUse" cx="100" cy="74" r="92"><stop offset=".2" stop-color="#ffe9a6" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a6" stop-opacity="0"/></radialGradient>
<linearGradient id="way-rift-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12052e"/><stop offset=".55" stop-color="#3b1670"/><stop offset="1" stop-color="#0b0220"/></linearGradient></defs>
<ellipse class="wy-glow" cx="100" cy="74" rx="96" ry="74" fill="url(#way-rift-air)"/>
<g class="wy-rays" fill="url(#way-rift-ray)"><path d="M100 74 L198 69 L198 79Z"/><path d="M100 74 L186 110 L179 118Z"/><path d="M100 74 L147 139 L134 143Z"/><path d="M100 74 L93 148 L79 146Z"/><path d="M100 74 L41 133 L31 126Z"/><path d="M100 74 L8 100 L4 90Z"/><path d="M100 74 L4 58 L8 48Z"/><path d="M100 74 L31 22 L41 15Z"/><path d="M100 74 L79 2 L93 0Z"/><path d="M100 74 L134 5 L147 9Z"/><path d="M100 74 L179 30 L186 38Z"/></g>
<path d="M128 6 L119 28 L128 36 L115 50 L126 62 L110 72 L116 88 L100 94 L102 112 L88 116 L72 144 L77 118 L72 108 L84 96 L74 84 L90 74 L84 62 L100 52 L96 40 L112 32 Z" fill="url(#way-rift-deep)" stroke="#ffd66b" stroke-width="7" stroke-linejoin="round"/>
<path d="M128 6 L119 28 L128 36 L115 50 L126 62 L110 72 L116 88 L100 94 L102 112 L88 116 L72 144 L77 118 L72 108 L84 96 L74 84 L90 74 L84 62 L100 52 L96 40 L112 32 Z" fill="none" stroke="#fffaf0" stroke-width="2.4" stroke-linejoin="round"/>
<g class="wy-twinkle" fill="#fff"><circle cx="98" cy="86" r="1.4"/><circle cx="108" cy="83" r="0.8"/><circle cx="99" cy="80" r="1.4"/><circle cx="101" cy="84" r="1"/><circle cx="102" cy="78" r="1"/><circle cx="106" cy="83" r="0.8"/><circle cx="95" cy="55" r="0.8"/><circle cx="95" cy="64" r="0.8"/><circle cx="108" cy="83" r="1"/><circle cx="94" cy="86" r="1.4"/><circle cx="97" cy="103" r="0.8"/><circle cx="105" cy="90" r="0.8"/></g>
<g class="wy-glow"><path d="M116 34 Q106 76 82 122 Q96 74 116 34Z" fill="#fff3c4"/><circle cx="101" cy="74" r="4.5" fill="#fffaf0" opacity=".9"/></g>
<path d="M84 62 L60 52 L46 58 M116 88 L140 96 L152 90 M128 36 L148 30 L156 36 M72 108 L54 114 L48 128" fill="none" stroke="#ffe9a6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<g class="wy-bob" fill="#d9c4ff" stroke="#fffaf0" stroke-width="1.4" stroke-linejoin="round"><path d="M44 30 L54 22 L52 38Z"/><path d="M154 40 L168 46 L156 56Z"/><path d="M146 116 L158 122 L146 132Z"/></g>
<g class="wy-bob late" fill="#d9c4ff" stroke="#fffaf0" stroke-width="1.4" stroke-linejoin="round"><path d="M36 92 L48 96 L38 108Z"/><path d="M62 18 L72 14 L70 26Z"/></g>
<g class="wy-fall"><path d="M52 66 q10 -3 14 8 q-11 2 -14 -8Z" fill="#fff"/><path d="M146 58 q-4 11 -14 10 q3 -11 14 -10Z" fill="#2a1646"/></g>
</svg>`
    };
    const built = sec => !!(sec.world && Worlds.byId[sec.world] && full && full.some(s => s.world === sec.world));
    const secretOf = si => (map && map[si] ? SECRETS.find(s => s.parent === map[si].world && built(s)) || null : null);
    // a world whose boss is beaten but whose secret world hasn't been started yet: the Atlas shows it in gold, its
    // count with the secret world's 5 levels still to go
    const secretStarted = world => [1, 2, 3, 4, 5].some(l => data.levels[keyOf(world, l)]) || !!(data.playing && data.playing.world === world);
    const secretWaiting = si => { const sec = secretOf(si); return sec && cleared(si, 5) && !secretStarted(sec.world) ? sec : null; };
    // a page that has changed hands and whose scene is still to be seen
    const revealPending = sec => !!(sec.id !== "rift" && built(sec) && beaten(sec.parent) && !(data.heists && data.heists[sec.id])
        && !(data.secrets && data.secrets[sec.id] === "found") && !secretStarted(sec.world));
    // The theft, inside a cinematic c. From the map (stayOn) it's dropped if the player leaves, and plays next time.
    async function theftScene(c, sec, stayOn?) {
        await U.need("travel").then(() => U.need("heist")).catch(() => null);
        if (typeof Heist === "undefined" || (stayOn && U.view() !== stayOn)) return;
        await Heist.play(c, sec.world, sec.parent, heroLook());
        if (stayOn && U.view() !== stayOn) return;
        (data.heists = data.heists || {})[sec.id] = true;
        save();
    }
    // Glitch supercharges and takes the Arcade's page back: its scene plays over the Atlas, the first time it opens
    // once it's due (leaving in the middle: next time). From then on Neon Overdrive stands where the Neon Arcade was.
    let spawning = false;
    async function spawnRemix() {
        if (spawning || !atlasOn || !remixPending()) return;
        spawning = true;
        const afterFinale = storyPages().every(p => p.won);            // (the finale doesn't play a second time)
        try {
            await U.need("travel").then(() => U.need("heist")).catch(() => null);
            if (typeof Heist === "undefined" || !atlasOn) return;
            await FX.cinematic(c => Heist.play(c, REMIX.world, REMIX.of, heroLook()), { stayOn: "campaign" });
            if (U.view() !== "campaign" || !atlasOn) return;
            data.remixAfterFinale = afterFinale;
            (data.heists = data.heists || {})[REMIX.world] = true;
            refreshMap();
            const si = map.findIndex(s => s.world === REMIX.world);
            save();
            // the hero drives into the made-over world: its arrival scene, once (the way a secret world's plays on its first visit)
            if (si >= 0 && typeof Travel !== "undefined" && !(data.visited && data.visited[REMIX.world])) {
                await FX.cinematic(c => Travel.arrive(c, REMIX.of, REMIX.world, heroLook(), { index: si, total: MAIN }), { stayOn: "campaign" });
                if (U.view() === "campaign") { (data.visited = data.visited || {})[REMIX.world] = true; save(); }
                if (U.view() !== "campaign" || !atlasOn) return;
            }
            if (data.section === si) { data.sel = restStop(si); showWorld(true); }
            drawBar(); drawPage();
            refreshAtlas();
            atlasFocus(si);
            Sound.play("reveal");
        } finally { spawning = false; }
    }
    // The Void has fallen and the Rift's opening hasn't been seen yet
    const riftPending = () => !!(map && map.some(m => m.world === "rift") && data.levels && data.levels["space-5"] && !data.riftArrived && !secretStarted("rift"));
    // The Rift tears open: its arrival scene, and the hero is there afterwards. Right after the Void's fight it plays
    // over the level (stayOn left out); from the map it's dropped if the player leaves. Resolves true once seen.
    async function playRiftArrival(stayOn?) {
        refreshMap();
        const si = map.findIndex(m => m.world === "rift");
        if (si < 0) return false;
        await U.need("travel").catch(() => null);
        if (typeof Travel !== "undefined") await FX.cinematic(c => Travel.arrive(c, "space", "rift", heroLook(), { index: si, total: MAIN }), stayOn ? { stayOn } : {});
        if (stayOn && U.view() !== stayOn) return false;
        data.riftArrived = true;
        data.arrived = Math.max(data.arrived == null ? -1 : data.arrived, si);
        data.section = si; data.sel = restStop(si); data.heroAt = { si, level: 1 };
        save();
        return true;
    }
    const foundSecrets = () => SECRETS.filter(s => built(s) && secretOpen(s.world) && map && map.some(m => m.world === s.parent));
    const aloftEl = U.el("div", { class: "ws-aloft" });
    isle.append(aloftEl);
    // the way into this island's secret world, once it's open
    function drawGate() {
        aloftEl.replaceChildren();
        const si = data.section, sec = secretOf(si);
        if (!sec || !secretOpen(sec.world)) return;
        const gate = U.el("button", { type: "button", class: `ws-gate ws-way-${sec.id}`, "aria-label": `Enter ${sec.name}`, html: WAYS[sec.id], onclick: () => enterSecret(sec) });
        gate.append(U.el("span", { class: "ws-gate-name", text: sec.name }));
        aloftEl.append(gate);
    }
    // through a secret world's gate: to its island (the first time, its arrival scene plays on the way)
    async function enterSecret(sec) {
        refreshMap();
        if (sec.id === "rift" && riftPending()) { if (await playRiftArrival("campaign")) { showWorld(true); drawHero(); } return; }
        const si = map.findIndex(s => s.world === sec.world);
        if (si < 0) return;
        if (!(data.visited && data.visited[sec.world]) && !(sec.id === "rift" && data.riftArrived) && !secretStarted(sec.world)) {
            data.section = si; data.sel = restStop(si); data.heroAt = { si, level: 1 };
            save();
            await U.need("travel").catch(() => null);
            if (typeof Travel !== "undefined") await FX.cinematic(c => Travel.arrive(c, sec.parent, sec.world, heroLook(), { index: si, total: MAIN }), { stayOn: "campaign" });
            if (U.view() !== "campaign") return;                                // left the map: it plays next time
            (data.visited = data.visited || {})[sec.world] = true;
            save();
            showWorld(true);
            drawHero();
            return;
        }
        go(si);
    }

    // ---------------------------------------------------------------------------------------------
    // The wider world: small islands (the neighbours in the distance, and the Atlas), mist drifting past,
    // the boss answering back, and the dive into a level
    // ---------------------------------------------------------------------------------------------
    // a world as a small island with its boss standing on it (a shadow of it while the world is locked)
    // the world beside this one along the road (k = -1 back, 1 on): the road skips the secret worlds, and a secret
    // world's only neighbour is the world it branches off (-1 if there's none)
    function neighbour(si, k) {
        const s = map[si];
        if (s && s.secret) {
            const sec = SECRETS.find(x => x.world === s.world);
            return k < 0 && sec ? map.findIndex(m => m.world === sec.parent) : -1;
        }
        let j = si + k;
        while (map[j] && map[j].secret) j += k;
        return map[j] ? j : -1;
    }
    function miniIsle(si, withHero = false) {
        const s = map[si], b = biome(s.world);
        return U.el("span", { class: "ws-mini" + (sectionOpen(si) ? "" : " shut") + (cleared(si, 5) ? " won" : ""), style: { "--ground": b.ground, "--hill": b.hill, "--path": b.path } },
            U.el("i", { class: "ws-mini-slab" }), U.el("span", { class: "ws-mini-boss", html: bossSvg(s.world) }),
            withHero && data.hero ? U.el("span", { class: "ws-mini-hero", html: Hero.svg(heroLook(), "", { still: true }) }) : null);
    }
    // mist: two banks behind the island and one in front of it
    stage.prepend(U.el("i", { class: "ws-cloud", style: { "--t": "12%", "--w": "46%", "--d": "95s", "--dl": "-30s", "--o": ".5" } }),
        U.el("i", { class: "ws-cloud", style: { "--t": "40%", "--w": "34%", "--d": "70s", "--dl": "-55s", "--o": ".4" } }));
    isle.after(U.el("i", { class: "ws-cloud front", style: { "--t": "78%", "--w": "52%", "--d": "120s", "--dl": "-80s", "--o": ".34" } }));
    // pick the boss and it has something to say
    // (the bubble is placed on the stage, not inside the boss: the boss stands at the stage's far edge, and a bubble
    // above it was cut off by the stage's top. It goes above the boss if it fits, else beside it, else below it.)
    function bossSay() {
        const stop = stopsEl.querySelector(".ws-stop.boss"), si = data.section;
        if (!stop || !sectionOpen(si)) return;
        stage.querySelectorAll(".ws-taunt").forEach(n => n.remove());
        const say = U.el("span", { class: "ws-taunt", "aria-hidden": "true", text: cleared(si, 5) ? U.pick(["You again?", "Haven't you won enough?", "Back for another round?"]) : bossOf(map[si].world).taunt });
        say.style.visibility = "hidden";
        stage.append(say);
        const z = U.zoom(), box = stage.getBoundingClientRect(), art = (stop.querySelector(".ws-boss-art") || stop).getBoundingClientRect(), me = say.getBoundingClientRect();
        const bx = (art.left + art.width / 2 - box.left) / z, top = (art.top - box.top) / z, bottom = (art.bottom - box.top) / z, w = me.width / z, h = me.height / z, gap = 14;
        let x, y, side;
        if (top - h - gap > 8) { side = "up"; x = bx - w / 2; y = top - h - gap; }
        else if ((art.right - box.left) / z + gap + w < box.width / z - 8) { side = "right"; x = (art.right - box.left) / z + gap; y = top + art.height / z * 0.25; }
        else if ((art.left - box.left) / z - gap - w > 8) { side = "left"; x = (art.left - box.left) / z - gap - w; y = top + art.height / z * 0.25; }
        else { side = "down"; x = bx - w / 2; y = bottom + gap; }
        x = U.clamp(x, 8, box.width / z - w - 8); y = U.clamp(y, 8, box.height / z - h - 8);
        Object.assign(say.style, { left: x + "px", top: y + "px", visibility: "" });
        say.dataset.side = side;
        setTimeout(() => say.remove(), 3400);
    }
    // Play: the view dives into the stop you picked, then the level begins
    let diving = false;
    function dive(l) {
        const si = data.section, world = map[si].world, disc = stopsEl.querySelector(`.ws-stop[data-level="${l}"] .ws-disc`);
        if (!unlocked(si, l) || diving) return;
        if (!onStage() || !disc || U.motion() !== "full") { play(world, l); return; }
        diving = true;
        const r = disc.getBoundingClientRect(), box = isle.getBoundingClientRect();
        isle.style.transformOrigin = `${(r.left + r.width / 2 - box.left).toFixed(0)}px ${(r.top + r.height / 2 - box.top).toFixed(0)}px`;
        isle.classList.remove("sail-in");
        isle.classList.add("dive");
        view.classList.add("diving");
        setTimeout(() => {
            play(world, l);
            setTimeout(() => { isle.classList.remove("dive"); view.classList.remove("diving"); isle.style.transformOrigin = ""; diving = false; }, 450);
        }, 560);
    }
    // The Atlas: where you choose a world. The campaign opens on it: the painted map of every world fills the screen,
    // with the page of the atlas docked down the right (along the bottom on a phone): your stars and coins, the
    // Everbook, and the world you've picked with its stops. The map is drawn by atlas.js on one canvas.
    //   the map opens fully zoomed out: drag or scroll to look around, zoom with + and -, a pinch or Ctrl and the wheel, the arrow keys step from world to world, and
    //   Where Am I (or W) scrolls to you and lights you up
    //   pick a world and its page opens; pick it again (or Travel, or Enter) to go to its island, or pick one of its
    //   stops to go straight there
    let atlasOn = false, at = null;
    const AT_W = AtlasMap.W, AT_H = AtlasMap.H, AT_COLS = 4;
    const atlasEl = U.el("div", { class: "at", role: "dialog", "aria-modal": "true", "aria-label": "The atlas of every world", hidden: true });
    view.append(atlasEl);
    // where each island lies on the sea: the worlds of the road four to a row, each row further away and running the
    // other way; a secret world off to the side of the island it branches from (where its gate's rock would be)
    const branchSpot = (p, i) => [p[0] + (i % 2 ? -250 : 250), p[1] + 190];
    function atlasSpots() {
        const pts = [];
        // every world has its own place on the map (AtlasMap.SPOT); only a world the map doesn't know falls back below
        if (map.every(s => AtlasMap.SPOT[s.world])) return map.map(s => AtlasMap.SPOT[s.world].slice());
        let n = 0;
        map.forEach((s, i) => {
            if (s.secret) return;
            const row = Math.floor(n / AT_COLS), c = n % AT_COLS, k = row % 2 ? AT_COLS - 1 - c : c, r = U.rng(n * 53 + 7);
            pts[i] = [360 + k * 660 + (r() - 0.5) * 150, AT_H - 340 - row * 640 + (r() - 0.5) * 120];
            n++;
        });
        map.forEach((s, i) => {
            if (!s.secret) return;
            const sec = SECRETS.find(x => x.world === s.world), pi = sec ? map.findIndex(m => m.world === sec.parent) : -1;
            // (the Rift, off the last world, lies further out toward the horizon; the others are smaller islands off
            // their parent's side, where a gate's rock would be)
            if (pi < 0) { pts[i] = [AT_W / 2, 200]; return; }
            if (s.world === "rift") { pts[i] = [pts[pi][0] + 140, pts[pi][1] - 470]; return; }
            const [px, py] = pts[pi], taken = pts.filter((p, j) => p && j !== i);
            const cands = [[250, 190], [-250, 190], [250, -190], [-250, -190], [0, 330], [0, -330], [330, 0], [-330, 0]].map(([dx, dy]) => [px + dx, py + dy])
                .filter(([x, y]) => x > 120 && x < AT_W - 120 && y > 120 && y < AT_H - 120);
            pts[i] = cands.sort((a, b) => Math.min(...taken.map(p => Math.hypot(p[0] - b[0], p[1] - b[1]))) - Math.min(...taken.map(p => Math.hypot(p[0] - a[0], p[1] - a[1]))))[0] || branchSpot(pts[pi], pi);
        });
        return pts;
    }
    // the top of the page of the atlas: the story so far (a page for every world: tap one to look it up), your stars
    // and coins, the Everbook
    function drawAtlasHead() {
        if (!at) return;
        const main = map.filter(s => !s.secret), won = main.filter(s => pageWon(s.world)).length, found = foundSecrets().length, t = totals();
        const shelf = U.el("div", { class: "at-pages", role: "group", "aria-label": "Every world's page" }, ...shownOrder().filter(i => !(map[i].secret && parentPage(map[i].world))).map(i => {
            const s = map[i], rift = s.world === "rift", got = rift ? cleared(i, 5) : pageWon(s.world), taken = !got && !rift && cleared(i, 5), open = sectionOpen(i), name = Worlds.byId[s.world].name;
            const state = got ? (rift ? "sealed" : "page won back") : taken ? "page taken" : open ? "open" : "locked";
            return U.el("button", { type: "button", class: "at-leaf" + (got ? " won" : taken ? " taken" : open ? " open" : "") + (s.secret ? " secret" : "") + (leafOf(at.focus) === i ? " on" : ""), "data-i": i,
                title: taken ? `${name}: page taken` : name, "aria-label": `${name}: ${state}`, "aria-pressed": String(leafOf(at.focus) === i), onclick: () => atlasFocus(i) });
        }));
        at.head.replaceChildren(
            U.el("div", { class: "at-title" },
                U.el("div", {}, U.el("h2", { text: "The Atlas" }), U.el("p", { text: `${won} of ${main.length} Pages Won Back` + (found ? ` · ${plural(found, "Secret World")} Found` : "") })),
                U.el("button", { type: "button", class: "dk-book-btn", "aria-haspopup": "dialog", onclick: () => openBook("contents") }, icon("book"), "Everbook")),
            shelf,
            U.el("div", { class: "at-status" },
                U.el("span", { class: "ws-chip" + (glitched() ? " glitched" : ""), title: "Campaign stars" }, icon("star"), U.el("b", { text: String(t.stars) }), U.el("span", { text: ` / ${t.max * 3}` })),
                U.el("span", { class: "ws-chip", title: "Coins" }, icon("coin"), U.el("b", { text: String(data.coins) }))));
    }
    // the page on the shelf that belongs to world i (a secret world shows the page its boss holds)
    const leafOf = i => { const p = map[i] ? parentPage(map[i].world) : null, j = p ? map.findIndex(m => m.world === p) : -1; return j < 0 ? i : j; };
    // the page of the world you picked: its boss in a painted plate, how far you've got, the road of its levels, and the
    // abilities it gives
    function atlasCard(i) {
        const s = map[i], w = Worlds.byId[s.world], b = bossOf(s.world), land = biome(s.world), open = sectionOpen(i), won = cleared(i, 5), sec = secretOf(i);
        const order = shownOrder(), pos = order.indexOf(i), here = heroSpot();
        for (const leaf of at.head.querySelectorAll(".at-leaf")) { const on = +leaf.dataset.i === leafOf(i); leaf.classList.toggle("on", on); leaf.setAttribute("aria-pressed", String(on)); }
        const turn = (k, name) => { const to = order[pos + k]; return U.el("button", { type: "button", class: "at-turn " + (k < 0 ? "prev" : "next"), disabled: to === undefined, "aria-label": name, onclick: () => atlasFocus(to) }, icon(k < 0 ? "back" : "next")); };
        const plate = U.el("figure", { class: "at-plate" + (open ? "" : " shut") + (won ? " won" : ""), style: { "--g": land.ground, "--h": land.hill, "--p": land.path, "--a": b.arena[0], "--b": b.arena[1] } },
            U.el("i", { class: "at-sun", "aria-hidden": "true" }), U.el("i", { class: "at-hill far", "aria-hidden": "true" }), U.el("i", { class: "at-hill", "aria-hidden": "true" }),
            U.el("div", { class: "at-boss", html: bossSvg(s.world) }),
            U.el("span", { class: "at-num", text: s.secret ? "?" : String(i + 1) }),
            U.el("span", { class: "at-flag" }, icon(won ? "check" : open ? "bolt" : "lock"),
                U.el("span", { text: won ? sealText(s.world) : !open ? "Locked" : parentPage(s.world) ? `Holds the ${pageName(parentPage(s.world))} Page` : `Held by ${b.name}` })),
            turn(-1, "The world before"), turn(1, "The next world"),
            U.el("figcaption", {}, U.el("h3", { text: w.name })));
        const done = LV(i).filter(l => cleared(i, l)).length, all = LV(i).length + (secretWaiting(i) ? 5 : 0), stars = worldStars(i), max = LV(i).length * 3;
        const meter = U.el("div", { class: "at-meter" },
            U.el("span", {}, icon("star"), U.el("b", { text: `${stars} / ${max}` })),
            U.el("i", { class: "at-bar", "aria-hidden": "true" }, U.el("i", { style: { width: (stars / max * 100) + "%" } })),
            U.el("small", { text: `${done} of ${all} Cleared` }));
        const body = U.el("div", { class: "at-card-body", "data-world": s.world, "data-theme": Worlds.modeFor(w) }, plate, meter);
        const waits = secretWaiting(i);
        if (waits) body.append(U.el("p", { class: "eb-small at-gold-note" }, icon("spark"),
            U.el("span", { text: waits.id === "rift" ? "5 more levels are hidden in this world." : `${waits.boss} has this world's page. Follow it into ${waits.name}.` })));
        if (open) body.append(U.el("ol", { class: "at-road" }, ...LV(i).map(l => {
            const rec = record(i, l), can = unlocked(i, l), boss = l === 5, next = can && !rec, mine = !!data.hero && here.si === i && here.level === l;
            return U.el("li", { class: (rec ? "done" : can ? "next" : "shut") + (boss ? " boss" : "") },
                U.el("button", { type: "button", disabled: !can, onclick: () => atlasTravel(i, l), "aria-label": `${boss ? "Boss: " : "Level " + l + ": "}${levelName(i, l)}, ${rec ? rec.stars + " of 3 stars" : can ? "ready to play" : "locked"}${mine ? ", you are here" : ""}` },
                    boss ? U.el("span", { class: "at-node face", html: bossSvg(s.world) }) : U.el("b", { class: "at-node", text: String(l) }),
                    U.el("span", { class: "at-what" }, U.el("strong", { text: levelName(i, l) }), U.el("small", {}, (boss ? "Boss Race · " : "") + label(s.levels[l - 1], sizeOf(s, l)), mine ? U.el("span", { class: "at-here", text: " · You Are Here" }) : null)),
                    rec ? starRow(rec.stars) : can ? U.el("em", { text: "Play" }) : icon("lock")));
        })));
        const prizes = LV(i).map(l => abilityPrize(i, l)).filter(Boolean);
        if (open && prizes.length) body.append(U.el("section", { class: "at-prizes" }, U.el("h4", { text: "Abilities Won Here" }),
            U.el("ul", {}, ...prizes.map(p => U.el("li", { class: unlockedAbility(p) ? "got" : "", style: { "--c": p.fx.color }, title: unlockedAbility(p) ? p.name : `${p.name}: ${unlockText(p)}` },
                U.el("span", { text: p.icon }), U.el("b", { text: p.name }))))));
        if (!won) body.append(U.el("blockquote", { class: "at-quote" }, U.el("p", { text: open ? b.taunt : b.stakes || `${b.name} holds this page.` }), U.el("cite", { text: b.name })));
        if (sec && !waits && secretOpen(sec.world)) body.append(U.el("p", { class: "eb-small" }, icon("lock"), U.el("span", { text: `Secret world: ${sec.name}.` })));
        const travel = U.el("button", { type: "button", class: "ws-play", disabled: !open, onclick: () => atlasTravel(i) }, icon(open ? "play" : "lock"),
            U.el("span", { text: !open ? (i && !s.secret ? `Beat ${bossOf(map[i - 1].world).name} First` : "Locked") : i === data.section ? "Go to the Island" : "Travel Here" }));
        at.page.replaceChildren(body, U.el("div", { class: "ws-p-go", "data-world": s.world, "data-theme": Worlds.modeFor(w) }, travel));
        if (U.motion() !== "still") U.restart(at.page, "turn");
    }
    function atlasFocus(i, glide = true, quiet = false) {
        if (!map[i]) return;
        at.focus = i;
        at.view.focus(i);
        if (glide) at.view.reveal(i);
        atlasCard(i);
        if (!quiet) Sound.play("select");
    }
    // fly down into a world, and the Atlas gives way to its island (at a stop, if one was picked)
    function atlasTravel(i, level?) {
        if (!at || !sectionOpen(i) || at.leaving) return;
        // a world reached for the first time: its arrival scene is the way there
        const f = frontier();
        if (i === f.si && data.arrived != null && i > data.arrived && !map[i].secret) { closeAtlas(true); heroOnMap(); return; }
        const mine = at;
        mine.leaving = true;
        const [x, y] = mine.pts[i];
        mine.view.dive(x, y - 40, 2.3);
        atlasEl.classList.add("diving");
        setTimeout(() => {
            if (!atlasOn || at !== mine) return;
            closeAtlas(true);
            if (i !== data.section) { data.section = i; data.sel = level || restStop(i); save(); pageEl.classList.remove("up"); showWorld(true); }
            else if (level) pickLevel(level);
            if (U.motion() !== "still") U.restart(isle, "sail-in");
        }, U.motion() === "still" ? 0 : 420);
    }
    // what the sea holds: every island, the road through them, and the branches to the secret worlds' islands
    function atlasSea(pts) {
        const here = heroSpot().si, islands = [], branches = [];
        map.forEach((s, i) => {
            const w = Worlds.byId[s.world], b = biome(s.world), open = sectionOpen(i), won = cleared(i, 5), r = U.rng(i * 71 + 3), props = [];
            if (open) for (let k = 0; k < 5; k++) {
                const a = (k / 5 + r() * 0.12) * Math.PI * 2, rx = 118 + r() * 26, ry = 96 + r() * 22;
                if (Math.sin(a) < -0.55 && Math.abs(Math.cos(a)) < 0.6) continue;                    // (not where the boss stands)
                const sm = s.secret && s.world !== "rift" ? 0.65 : 1;
                props.push({ ox: Math.cos(a) * rx * sm, oy: Math.sin(a) * ry * sm, k: (0.8 + r() * 0.5) * sm, key: `prop-${i}-${k}`, svg: `<svg viewBox="-40 -84 80 88">${PROPS[b.prop](r)}</svg>` });
            }
            const look = i === here && data.hero ? heroLook() : null;
            const waiting = secretWaiting(i), doneHere = LV(i).filter(l => cleared(i, l)).length;
            islands.push({ i, gold: !!waiting, surge: !!s.remix, x: pts[i][0], y: pts[i][1], world: s.world, small: !!s.secret && s.world !== "rift", ground: b.ground, hill: b.hill, path: b.path, open, won, here: i === here, props, boss: bossSvg(s.world),
                hero: look ? Hero.svg(look, "", { still: true }) : null, heroKey: look ? "hero-" + JSON.stringify(look) : "",
                label: { name: w.name, world: s.world, theme: Worlds.modeFor(w), aria: `${w.name}: ${open ? worldStars(i) + " of " + LV(i).length * 3 + " stars" : "locked"}`,
                    sub: waiting ? [icon("spark"), `${doneHere} of ${LV(i).length + 5} Levels`] : [open ? icon("star") : icon("lock"), open ? `${worldStars(i)} / ${LV(i).length * 3}` : bossOf(s.world).name] } });
            // a branch of the road runs out to its secret world
            const sec = secretOf(i), wi = sec ? map.findIndex(m => m.world === sec.world) : -1;
            if (wi < 0 || !pts[wi]) return;
            const [sx, sy] = pts[wi], bend = [(pts[i][0] + sx) / 2, sy + 56];
            branches.push(Array.from({ length: 21 }, (_, n) => { const t = n / 20, k = 1 - t; return [k * k * pts[i][0] + 2 * k * t * bend[0] + t * t * sx, k * k * pts[i][1] + 2 * k * t * bend[1] + t * t * sy]; }));
        });
        const road = pts.filter((p, i) => !map[i].secret), reached = map.filter((s, i) => !s.secret && sectionOpen(i)).length;
        const along = upTo => { const out = []; for (let u = 0; u < upTo; u += 0.04) out.push(roadPoint(road, u)); if (upTo > 0) out.push(roadPoint(road, upTo)); return out; };
        return { islands, branches, road: { all: along(road.length - 1), done: along(reached - 1) } };
    }
    // the Atlas's pictures (bosses, scenery, the hero, gates) are made while you look at the island, at the sizes the
    // Atlas opens at, so it opens at once (atlas.js keeps them for the rest of the visit)
    let warmed = "";
    // the painted map (made once, the first time it's needed or while the island is open and the page is idle)
    const atlasTerrain = () => AtlasMap.texture(map.map(s => ({ world: s.world, ...biome(s.world) })));
    function warmAtlas() {
        if (!map) return;
        if (!AtlasMap.ready()) (window.requestIdleCallback || (f => setTimeout(f, 200)))(() => { if (map) atlasTerrain(); }, { timeout: 4000 });
        const sea = atlasSea(atlasSpots()), dpr = Math.min(2, devicePixelRatio || 1), list = [];
        const sig = sea.islands.map(d => (d.open ? 1 : 0) + (d.won ? 2 : 0)).join("") + (sea.islands.find(d => d.hero) || {}).heroKey;
        if (sig === warmed) return;
        warmed = sig;
        for (const d of sea.islands) {
            if (d.boss) for (const px of [70, 110]) list.push({ key: "boss-" + d.world, svg: d.boss, px: px * dpr, look: d.open ? (d.won ? "faded" : "") : "shadow" });
            for (const p of d.props || []) list.push({ key: p.key, svg: p.svg, px: 74 * p.k * 0.6 * dpr });
            if (d.hero) list.push({ key: d.heroKey, svg: d.hero, px: 60 * dpr });
            if (d.gate) list.push({ key: d.gateKey, svg: d.gate, px: 60 * dpr });
        }
        AtlasView.warm(list);
        // the name plates' fonts (each world's own) load now too: a hidden row of plates, gone once they're in
        const fonts = U.el("div", { class: "at-tags", "aria-hidden": "true", style: { position: "fixed", left: "-9999px", top: "0", visibility: "hidden" } },
            ...map.map(s => U.el("span", { class: "at-label", "data-world": s.world, "data-theme": Worlds.modeFor(Worlds.byId[s.world]) }, U.el("b", { text: Worlds.byId[s.world].name }))),
            U.el("span", { class: "at-head" }, U.el("h2", { text: "The Atlas" })));
        document.body.append(fonts);
        const done = () => fonts.remove();
        (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(done, 1500));
    }
    function openAtlas() {
        if (!onStage() || atlasOn || switching || diving || bookOn()) return;
        atlasOn = true;
        Mascot.hush();
        const scene = U.el("div", { class: "at-scene" });
        const head = U.el("header", { class: "at-book-head" }), page = U.el("div", { class: "at-page", "aria-live": "polite" });
        const tools = U.el("div", { class: "at-tools", role: "group", "aria-label": "The atlas" },
            U.el("a", { class: "wide", href: "#" }, icon("home"), "Return to Main Menu"),
            U.el("button", { type: "button", class: "wide", onclick: () => whereAmI() }, icon("locate"), "Where Am I"));
        // zoom: the buttons, the + and - keys, Ctrl and the wheel or a trackpad pinch, and two fingers
        const zoomBar = U.el("div", { class: "at-zoom", role: "group", "aria-label": "Zoom the map" },
            U.el("button", { type: "button", "aria-label": "Zoom In", title: "Zoom In (+)", text: "+", onclick: () => at.view.zoomBy(1.5) }),
            U.el("button", { type: "button", "aria-label": "Zoom Out", title: "Zoom Out (-)", text: "−", onclick: () => at.view.zoomBy(1 / 1.5) }),
            U.el("button", { type: "button", "aria-label": "Whole Map", title: "Whole Map", onclick: () => at.view.fit() }, icon("map")));
        atlasEl.replaceChildren(scene, tools, zoomBar, U.el("aside", { class: "at-card" }, head, page));
        atlasEl.hidden = false;
        atlasEl.classList.remove("out", "diving");
        view.classList.add("atlas-on");
        root.classList.add("cm-atlas-on");
        at = { scene, head, page, pts: null, focus: data.section, leaving: false, view: null };
        drawAtlasHead();
        makeSea();
        // it opens scrolled to the world you're on
        const [hx, hy] = at.pts[data.section];
        atlasFocus(data.section, false, true);
        at.view.look(hx, hy - 60);
        Object.assign(at.view.cam, { x: at.view.cam.tx, y: at.view.cam.ty });
        at.view.redraw();
        Worlds.cover(true);
        const travel = page.querySelector(".ws-play");
        if (travel) travel.focus({ preventScroll: true });
        if (remixPending()) { const mine = at; setTimeout(() => { if (mine === at) spawnRemix(); }, 700); }
    }
    // (the map and everything on it, made again when something on it changes)
    function makeSea() {
        if (at.view) at.view.destroy();
        atlasTerrain();                                            // (a map that has changed is painted again)
        at.pts = atlasSpots();
        at.view = AtlasView.create(at.scene, { width: AT_W, height: AT_H, flat: true, locked: true, terrain: atlasTerrain, ...atlasSea(at.pts),
            onPick: (d, quiet) => { if (d.rock || d.i !== at.focus || quiet || !sectionOpen(d.i)) atlasFocus(d.i); else atlasTravel(d.i); } });
        const mine = at;
        // (the painted map's first draw is the heaviest single frame, so it waits for an idle moment with no input pending)
        const drawWhenQuiet = () => {
            if (mine !== at || !mine.view) return;
            const sched = (navigator as any).scheduling;
            if (sched && sched.isInputPending && sched.isInputPending()) { setTimeout(drawWhenQuiet, 300); return; }
            ((window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 50)))(() => { if (mine === at && mine.view) mine.view.redraw(); }, { timeout: 2500 });
        };
        if (!AtlasMap.ready()) AtlasMap.onReady(drawWhenQuiet);
    }
    // scroll the Atlas to the world you're on, open its page, and light up the spot
    function whereAmI() {
        const si = heroSpot().si;
        at.focus = si;
        at.view.focus(si);
        atlasCard(si);
        at.view.locate();
        Sound.play("reveal");
    }
    function refreshAtlas() {
        if (!atlasOn) return;
        const cam = { ...at.view.cam };
        makeSea();
        Object.assign(at.view.cam, cam);
        atlasFocus(U.clamp(at.focus, 0, map.length - 1), false, true);
        drawAtlasHead();
    }
    function closeAtlas(now = false) {
        if (!atlasOn) { if (now) atlasEl.hidden = true; return; }
        atlasOn = false;
        view.classList.remove("atlas-on");
        root.classList.remove("cm-atlas-on");
        Worlds.cover(false);
        const old = at;
        const gone = () => { if (old.view) { old.view.destroy(); old.view = null; } if (atlasOn) return; atlasEl.hidden = true; atlasEl.replaceChildren(); };
        if (now) { gone(); return; }
        atlasEl.classList.add("out");
        setTimeout(gone, 300);
    }
    // keys in the Atlas: the arrows step along the journey, Enter travels, W is Where Am I, + and - zoom, Escape or M goes back to
    // the island
    function atlasKey(e) {
        if (e.key === "Escape" || e.key === "m" || e.key === "M") closeAtlas();
        else if (e.key === "ArrowRight" || e.key === "ArrowUp") atlasFocus(Math.min(map.length - 1, at.focus + 1));
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") atlasFocus(Math.max(0, at.focus - 1));
        else if (e.key === "Enter" && !(e.target as any).closest("button, a")) atlasTravel(at.focus);
        else if (e.key === "w" || e.key === "W") whereAmI();
        else if (e.key === "+" || e.key === "=") at.view.zoomBy(1.5);
        else if (e.key === "-" || e.key === "_") at.view.zoomBy(1 / 1.5);
        else return;
        e.preventDefault();
    }
    // on the island, the wheel steps back to the Atlas
    let wheelAt = 0;
    stage.addEventListener("wheel", e => {
        if (!onStage() || atlasOn || e.ctrlKey || e.deltaY < 20 || performance.now() - wheelAt < 600) return;
        wheelAt = performance.now();
        openAtlas();
    }, { passive: true });

    // ---------------------------------------------------------------------------------------------
    // Showing the stage (#campaign) and playing a level (#level)
    // ---------------------------------------------------------------------------------------------
    async function showMap() {
        const loadingEl = $("#cm-loading");
        try {
            await fetchMap();
        } catch (err) {
            loadingEl.hidden = false;
            U.failCard(loadingEl, err, { retry: () => { if (U.view() === "campaign") showMap(); } });
            return;
        }
        if (U.view() !== "campaign") return;
        const toIsland = wantIsland || cameFrom === "level";
        wantIsland = false;
        loadingEl.hidden = true;
        data = { ...data, ...U.store.get("campaign", {}) };
        const f = frontier(), key = f.si + "-" + f.level;
        data.section = U.clamp(data.section || 0, 0, map.length - 1);
        if (!LV(data.section).includes(data.sel)) data.sel = restStop(data.section);
        // a stop that opened since the stage was last seen gets its own little show (not a new world's first stop:
        // the arrival scene is that world's show)
        const fresh = data.shown && data.shown !== key && f.si === data.section && f.level > 1 && !cleared(f.si, f.level) && !data.betaUnlock ? f.level : null;
        data.shown = key;
        if (fresh) data.sel = fresh;
        save();
        pageEl.classList.remove("up");
        swapWorld(data.section, true);
        drawBar(); drawStage({ deal: true, hold: fresh }); drawPage();
        warmAtlas();
        // the first time you open the campaign: the story so far (the Everbook replays it)
        if (!data.storySeen) {
            data.storySeen = true;
            data.arrived = -1;
            save();
            setTimeout(async () => {
                if (U.view() !== "campaign") return;
                await U.need("story").catch(() => null);
                if (typeof Story !== "undefined") await FX.cinematic(c => Story.intro(c, storyPages()), { stayOn: "campaign" });
                if (U.view() === "campaign") heroOnMap();
                else { data.storySeen = false; save(); }            // left the map during it: it plays next time
            }, 400);
            return;
        }
        // (a stop that just opened, and a world waiting to be arrived at, are shown on the island)
        announceMastery(claimMastery());
        const arriving = !data.hero || !data.mode || riftPending() || SECRETS.some(revealPending) || (data.arrived != null && f.si > data.arrived && !map[f.si].secret);
        if (!toIsland && !fresh && !arriving) { drawHero(); openAtlas(); }
        else setTimeout(() => heroOnMap(fresh), fresh ? 700 : 450);
    }

    // The first time a page is drawn, the browser builds the GPU programs for everything on it (its gradients,
    // shadows, 3D and filters), which stalls that first frame for about half a second. While Home sits idle the stage
    // is drawn once at near-zero opacity, so opening the campaign later finds them ready. Nothing is fetched but the
    // free map, and the world doesn't change.
    let stageWarmed = false;
    async function warmStage() {
        const idle = () => ["home", "stats", "settings"].includes(U.view());
        if (stageWarmed || !idle()) return;
        try { await fetchMap(); } catch (err) { return; }
        if (stageWarmed || !idle() || !map) return;
        stageWarmed = true;
        const view = $("#campaign-view");
        data = { ...data, ...U.store.get("campaign", {}) };
        data.section = U.clamp(data.section || 0, 0, map.length - 1);
        if (!LV(data.section).includes(data.sel)) data.sel = restStop(data.section);
        view.classList.add("warming");
        view.hidden = false;
        try {
            drawBar(); drawStage({ deal: true }); drawPage(); drawHero();
            await new Promise<any>(res => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(res))));
            await U.wait(700);
        } catch (err) { console.error("warm stage", err); }
        view.classList.remove("warming");
        if (U.view() !== "campaign") view.hidden = true;
        warmAtlas();                       // (and the Atlas's pictures, which the first opening would otherwise start)
    }

    function play(world, level) {
        data.playing = { world, level };
        // (the stage comes back to this level's world, with the hero standing on it)
        if (map && map.some(s => s.world === world)) { data.section = map.findIndex(s => s.world === world); data.sel = level; data.heroAt = { si: data.section, level }; }
        save();
        closeBook(true);
        // a level that was finished (or given up), and every boss fight, starts again from scratch with a new puzzle from
        // its pool; a level you're in the middle of carries on with the one it has
        // (a boss lost in a later phase keeps its boards: that phase is played again, data.restart)
        if (Game.restartSlot(slotName())) { if (!(level === 5 && restartFor(checkpointOf(keyOf(world, 5)), keyOf(world, 5), 9))) newPick(world, level); Game.forgetSlot(slotName()); }
        if (level === 5) { fight = null; prefetchBoss(world); }   // a boss fight always starts from the beginning
        else { fight = null; hidePanel(); }                        // straight from a boss to a level: the boss panel goes
        Sound.play("start");
        enterLevel();
    }

    // Into the level view. From inside a level (a rematch from a lose card, the next level) the hash
    // doesn't change, so onView doesn't run: put on the level's world here, or the last one's scene, board and win stay
    function enterLevel() {
        syncHelp();
        if (U.view() === "level") { Worlds.use(data.playing.world); Game.show("level"); }
        else location.hash = "#level";
    }
    const slotName = () => !data.playing ? "campaign-none" : data.playing.special ? "special-" + data.playing.special : "campaign-" + keyOf(data.playing.world, data.playing.level);
    // The Daily Boss: a boss fight outside the campaign (data.playing.special = "daily"). It's that boss's own race
    // (its moves, music and arena) at its campaign boss puzzle, one phase.
    // Nothing in the campaign changes: no stars or records, no rerolls, no pages for the book.
    const special = () => (data.playing && data.playing.special) || null;
    const dayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    async function playSpecial(kind = "daily", { rematch = false } = {}) {
        // a fight that's still going (you went back to the Daily page): carry on with it, so starting
        // over can't skip an attempt or refill the abilities. Giving up ends it.
        if (!rematch && fight && !fight.over && !fight.attemptCounted && special() === kind && fight.key === "sp-" + data.playing.sid && data.playing.date === dayStr()) {
            enterLevel();
            return;
        }
        const problem = err => { const d = U.describe(err); FX.toast({ icon: "⚠️", kicker: "BOSS", title: d.title, text: d.text, ms: 9000, action: { label: "Try Again", run: () => playSpecial(kind, { rematch }) } }); };
        try { await fetchMap(); } catch (err) { problem(err); return; }
        let world = null;
        try { world = (await U.fetchJson<any>(`/api/boss/daily?date=${dayStr()}`)).world; } catch (err) { problem(err); return; }
        if (!world || !map.some(s => s.world === world)) { FX.toast({ icon: "⚠️", kicker: "BOSS", title: "Couldn't Find Today's Boss", text: "Its world isn't on the map yet.", ms: 9000, action: { label: "Try Again", run: () => playSpecial(kind, { rematch }) } }); return; }
        data.playing = { world, level: 5, special: "daily", date: dayStr(), sid: Date.now() };
        save();
        fight = null;
        prefetchBoss(world);
        Sound.play("start");
        Game.forgetSlot(slotName());                      // today's boss, fetched again: a new copy of its puzzle
        enterLevel();
    }
    const specialUrl = () => `/api/boss?kind=daily&date=${data.playing.date || dayStr()}`;
    const backToMode = () => { location.hash = special() ? "#daily" : "#campaign"; };
    // A boss fight needs three puzzles: yours, the boss's own board and phase 2. New ones take a while (Claude writes
    // their clues, one at a time on the server), so they're asked for the moment you press Fight, not after your
    // puzzle has arrived (the intro used to start ~10 seconds late, after you could already type).
    let bossFetch = null;
    function prefetchBoss(world) {
        const sp = special(), v = sp ? "sp" + data.playing.sid : tryOf(world, 5), base = sp ? specialUrl() : `/api/campaign?world=${encodeURIComponent(world)}&level=5` + (v ? `&v=${v}` : "") + modeQuery(modeNow());
        const get = url => fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error("the server answered " + r.status))));
        const si = map ? map.findIndex(s => s.world === world) : -1, n = sp ? 1 : 1 + laterPhases(si >= 0 ? map[si] : null).length;
        bossFetch = { world, v, board: get(base + "&boss=true"), phases: {} };
        bossFetch.board.catch(() => null);
        // the later phases one after another (phase 2 is needed first), each ready long before you get there
        let chain = bossFetch.board.catch(() => null);
        for (let k = 2; k <= n; k++) {
            const mine = chain.then(() => get(base + "&phase=" + k));
            bossFetch.phases[k] = mine;
            mine.catch(() => null);
            chain = mine.catch(() => null);
        }
    }
    function apiUrl() {
        const p = data.playing, v = tryOf(p.world, p.level);
        if (p.special) return specialUrl();
        return `/api/campaign?world=${encodeURIComponent(p.world)}&level=${p.level}` + (v ? `&v=${v}` : "") + modeQuery(modeNow());
    }
    function current() {
        if (!data.playing) return null;
        const si = map ? map.findIndex(s => s.world === data.playing.world) : -1;
        return { ...data.playing, si, difficulty: si >= 0 ? map[si].levels[data.playing.level - 1] : null, size: si >= 0 ? sizeOf(map[si], data.playing.level) : 5 };
    }
    // the words on the game screen for a level
    function titles() {
        const c = current(), w = c && Worlds.byId[c.world];
        if (!w) return { title: "Campaign", sub: "" };
        if (c.special) return { title: `Boss: ${bossOf(c.world).name}`, sub: w.name };       // the Daily Boss
        const where = isSecret(c.si) ? "Secret World" : `World ${c.si + 1}`;
        if (c.level === 5) return { title: "Boss: " + bossOf(c.world).name, sub: `${where} · ${w.name}` };
        return { title: `${w.name} · Level ${c.level}`, sub: (isSecret(c.si) ? where : `${where} of ${MAIN}`) + (c.difficulty ? ` · ${label(c.difficulty, c.size)}` : "") };
    }
    function cardInfo(puzzle) {
        const c = current(), w = c && Worlds.byId[c.world];
        if (!w) return null;
        const boss = c.level === 5;
        return {
            mode: "campaign", difficulty: puzzle.difficulty, stage: `WORLD ${c.si + 1}-${c.level}`,
            kicker: c.special ? "BOSS" : boss ? `${worldTag(c.si)} · BOSS BATTLE` : `${worldTag(c.si)} · LEVEL ${c.level}`,
            title: boss ? bossOf(c.world).name : w.name,
            sub: boss ? bossOf(c.world).taunt : (lessonOf(c.si, c.level) ? `Lesson: ${lessonOf(c.si, c.level).name} · ★ ${starGoal(lessonOf(c.si, c.level), puzzle.difficulty, puzzle.size)[0]}` : label(puzzle.difficulty, puzzle.size)),
            stardate: `SECTOR ${c.si + 1}.${c.level}`
        };
    }

    // Called by app.js for every screen: campaign screens wear the campaign's world; the rest wear the player's own
    // Check and Reveal: never in the campaign (levels and bosses alike), always on the Daily Boss and
    // everywhere else. ONE class decides it, set whenever the screen or the puzzle changes, so it
    // can't be left over from an earlier screen or wait for a fight's panel (it used to be three classes set at
    // different moments, so Check and Reveal sometimes showed and sometimes didn't)
    function syncHelp() {
        root.classList.toggle("no-help", U.view() === "level" && !!data.playing && !data.playing.special);
        root.classList.toggle("boss-stage", U.view() === "level" && !!data.playing && data.playing.level === 5);     // (a boss fight has its own layout)
    }
    Bus.on("puzzle", syncHelp);
    let lastView = null, cameFrom = null, wantIsland = false;
    function onView(view) {
        cameFrom = lastView;
        lastView = view;
        root.classList.toggle("no-help", view === "level" && !!data.playing && !data.playing.special);
        root.classList.toggle("boss-stage", view === "level" && !!data.playing && data.playing.level === 5);
        root.classList.toggle("in-campaign", view === "campaign" || view === "level");
        root.classList.toggle("in-map", view === "campaign");
        root.classList.toggle("in-level", view === "level");
        if (view !== "level") { hidePanel(); Corruption.pause(); Sound.levelSong(null, { fade: 1 }); musicCtl.hidden = true; }
        if (view !== "campaign") closeAtlas(true);
        if (view !== "campaign") resetLean();
        if (view === "campaign") showMap();
        else if (view === "level") {
            if (!data.playing) { location.replace("#campaign"); return false; }
            document.querySelectorAll<HTMLElement>("#world-bg, #world-bg-w").forEach(n => { n.style.opacity = ""; });
            Worlds.use(data.playing.world);
        } else {
            document.querySelectorAll<HTMLElement>("#world-bg, #world-bg-w").forEach(n => { n.style.opacity = ""; });
            if (Worlds.current && Worlds.current.id !== Settings.get("design")) Worlds.use(Settings.get("design"));
        }
        drawItemBar();
        return true;
    }

    // ---------------------------------------------------------------------------------------------
    // Winning a level: stars, saving, what's next
    // ---------------------------------------------------------------------------------------------
    let skipping = false;
    function onWin(game, puzzle) {
        const c = current();
        if (!c || !map) return {};
        if (c.special) return specialWin(game, c);
        const boss = c.level === 5, d = puzzle.difficulty;
        const earned = [];
        let stars, corruptPeak = null;
        if (skipping) {
            stars = 1;
            earned.push(["Cleared With a Level Clear", true]);
        } else if (boss) {
            stars = bossStars();
            const close = fight ? Math.round(Math.max(fight.closest, bossPct()) * 100) : 0;
            earned.push(["Won the Race", true], [`Boss Kept Under ${Math.round(STAR_CLOSE[0] * 100)}%`, stars >= 2], [`Boss Kept Under ${Math.round(STAR_CLOSE[1] * 100)}%`, stars >= 3], [`Closest It Got: ${close}%`, true]);
            if (fight && fight.phases > 1) earned.push([fight.phases === 2 ? "Beat Both Phases" : `Beat All ${fight.phases} Phases`, fight.phase === fight.phases]);
            if (fight && fight.bestCombo > 1) earned.push([`Best Combo: ×${fight.bestCombo}`, true]);
            if (fight && fight.restarted) earned.push([`Fought On From Phase ${fight.restarted} After a Loss`, true]);
        } else {
            const lesson = lessonOf(c.si, c.level), [goal, check] = starGoal(lesson, d, puzzle.size) as any;
            const noItems = !game.itemsUsed && !game.squaresRevealed, met = check(game, puzzle);
            stars = 1 + (noItems ? 1 : 0) + (met ? 1 : 0);
            earned.push(["Solved It", true], ["No Items Used", noItems], [goal, met]);
            if (lesson) earned.push([`Skill Practised: ${lesson.name}`, true]);
            if (riftLevel(puzzle)) { corruptPeak = Corruption.win(); earned.push([`${Corruption.theme(c.world).label} Peak: ${corruptPeak}%`, corruptPeak < 50]); }
        }
        skipping = false;
        if (boss) delete checkpoints()[keyOf(c.world, 5)];        // a win clears that boss's checkpoint (the others keep theirs)
        const key = keyOf(c.world, c.level), old = data.levels[key];
        const firstClear = !old;
        // coins: more for a first clear, and for bosses 
        const coins = (boss ? 25 : 7) * stars + (firstClear ? (boss ? 100 : 30) : 0);
        data.coins = (data.coins || 0) + coins;
        data.levels[key] = { stars: Math.max(stars, old ? old.stars : 0), seconds: Math.min(game.seconds, old && old.seconds ? old.seconds : Infinity) };
        const mastered = claimMastery().includes(c.world);
        // a new ability, the first time this level is cleared (level 1, level 3 and the boss each have one)
        const prize = abilityPrize(c.si, c.level), newAbility = firstClear && prize ? prize : null;
        if (newAbility) data.owned[prize.id] = (data.owned[prize.id] || 0) + FREE_USES;
        let next = null;
        // the Void beaten for the first time: the Celestial Rift opens (its scene plays before the results, openRift)
        const opened = firstClear && boss && c.world === "space" && refreshMap();
        // a boss whose page is snatched away as it lets go (its scene plays after the win: storyAfterBoss)
        const thief = firstClear && boss ? thiefOf(c.world) : null, theft = thief && revealPending(thief) ? thief : null;
        if (theft) refreshMap();
        // the page this win brings back to the book, if it brings one
        const pageGot = !(firstClear && boss) || c.world === "rift" ? null : parentPage(c.world) || (pageWon(c.world) ? c.world : null);
        if (c.level < 5) next = { world: c.world, level: nextLevel(c.si, c.level) };
        else if (c.si + 1 < map.length && !map[c.si + 1].secret && !isRemix(c.world)) next = { world: map[c.si + 1].world, level: 1 };
        if (next && next.level === 1) { data.section = c.si + 1; data.sel = 1; }
        else if (next) { data.section = c.si; data.sel = next.level; }
        save();
        drawItemBar();
        // (the 15 worlds of the Everbook: the secret world has its own achievements)
        const main = map.filter(s => !s.secret), bossesBeaten = main.filter(s => data.levels[keyOf(s.world, 5)] || (s.remix && data.levels[keyOf(s.remix, 5)])).length;
        const stats = {
            levels: Object.keys(data.levels).filter(k => !corrupts(k.slice(0, k.lastIndexOf("-")))).length, bosses: bossesBeaten, allBosses: main.length, stars: Object.values<any>(data.levels).reduce((n, r) => n + r.stars, 0),
            perfectWorld: map.some((s, si) => LV(si).every(l => (data.levels[keyOf(s.world, l)] || {}).stars === 3)),
            worldDone: map.some((s, si) => LV(si).every(l => data.levels[keyOf(s.world, l)])), allLevels: main.length * 5, totalCoins: data.coins,
            boss, difficulty: d, world: c.world, corruptPeak, secret: isSecret(c.si), mode: modeNow(), fromCheckpoint: !!(fight && fight.restarted),
            riftPerfect: corrupts(c.world) && LV(c.si).every(l => (data.levels[keyOf(c.world, l)] || {}).stars === 3)
        };
        if (stats.levels >= stats.allLevels && !c.special) {            // the whole campaign: finished in this mode
            data.modesDone = { ...data.modesDone, [modeNow()]: true };
            save();
            Object.assign(stats, { finished: modeNow(), bothModes: !!(data.modesDone.standard && data.modesDone.hardcore) });
        }
        if (boss && fight) Object.assign(stats, { hits: fight.hits, blocks: fight.blocks, combo: fight.bestCombo, kinds: fight.kinds.size, used: fight.used + fight.itemsUsed,
            closest: Math.max(fight.closest, bossPct()), lifeUsed: fight.lifeUsed, phase2: fight.phase >= 2, phases: fight.phases,
            phaseReached: fight.phase, counters: fight.counters || 0, bossStars: stars });
        return {
            campaignStats: stats,
            campaign: { stars, best: data.levels[key].stars, mastered: mastered ? masteryReward : null, earned, boss, firstClear, next, world: c.world, level: c.level, si: c.si, coins, totalCoins: data.coins,
                newWorld: boss && firstClear && next && !opened ? Worlds.byId[next.world] : null, finished: !!pageGot && storyPages().every(p => p.won) && !(isRemix(c.world) && data.remixAfterFinale),   // (the finale plays once)
                pageGot, theft: theft ? theft.id : null, pageTaken: theft ? pageName(c.world) : null,
                secret: opened ? Worlds.byId.rift : theft ? Worlds.byId[theft.world] : null, openRift: opened,
                epilogue: boss && c.world === "rift", heroGifts: boss && firstClear && typeof Hero !== "undefined" && Hero.giftNames ? Hero.giftNames(c.world) : null, newAbility, freeUses: FREE_USES }
        };
    }
    // the Daily Boss beaten: stars and coins, nothing else (the first win each day pays the most)
    function specialWin(game, c) {
        const stars = bossStars(), close = fight ? Math.round(Math.max(fight.closest, bossPct()) * 100) : 0;
        const earned = [["Won the Race", true], [`Boss Kept Under ${Math.round(STAR_CLOSE[0] * 100)}%`, stars >= 2], [`Boss Kept Under ${Math.round(STAR_CLOSE[1] * 100)}%`, stars >= 3], [`Closest It Got: ${close}%`, true]];
        data.specials = data.specials || {};
        const dailyKey = "daily-" + (data.playing.date || dayStr()), firstToday = c.special === "daily" && !data.specials[dailyKey];
        if (c.special === "daily") data.specials[dailyKey] = Math.max(stars, data.specials[dailyKey] || 0);
        data.specials.wins = (data.specials.wins || 0) + 1;
        const priorTries = triesNow();                  // the attempts before this one (each costs points, see score.js)
        countAttempt(true);
        const coins = (firstToday ? 60 : 10) + stars * 5;
        data.coins = (data.coins || 0) + coins;
        if (firstToday) earned.push(["Today's Boss Beaten", true]);
        save();
        drawItemBar();
        // the boss achievements count here too (Untouchable, Turnabout, Flawless Race...), and Boss of the Day
        const campaignStats = { special: c.special, boss: true, world: c.world, totalCoins: data.coins, bossStars: stars, difficulty: game.puzzle && game.puzzle.difficulty };
        if (fight) Object.assign(campaignStats, { hits: fight.hits, blocks: fight.blocks, combo: fight.bestCombo, kinds: fight.kinds.size, used: fight.used + fight.itemsUsed,
            closest: Math.max(fight.closest, bossPct()), lifeUsed: fight.lifeUsed, phases: 1, phaseReached: 1, counters: fight.counters || 0 });
        return { campaignStats, campaign: { stars, best: stars, earned, boss: true, firstClear: false, next: null, world: c.world, level: 5, si: c.si, coins, totalCoins: data.coins, special: c.special, priorTries } };
    }
    function bestLine() {
        const c = current();
        if (!c) return "";
        const rec = data.levels[keyOf(c.world, c.level)];
        const lesson = lessonOf(c.si, c.level), what = lesson && c.level < 5 ? `📘 ${lesson.name}` : `${isSecret(c.si) ? "Secret World" : "World " + (c.si + 1)} · ${c.level === 5 ? "Boss" : "Level " + c.level}`;
        return rec ? `${what} · Best: ${"★".repeat(rec.stars)}${"☆".repeat(3 - rec.stars)}` : what;
    }
    function next(n) {
        if (!n) { location.hash = "#campaign"; return; }
        if (n.level === 1) { data.playing = { world: n.world, level: 1 }; save(); location.hash = "#campaign"; return; }   // a new world: see it on the map first
        play(n.world, n.level);
    }

    // ---------------------------------------------------------------------------------------------
    // Abilities (boss fights): 3 per world, each one different (no repeats, no stronger copies).
    // What they are, how they look and sound is in powers.js; what each one does is in useAbility below.
    // ---------------------------------------------------------------------------------------------
    const WORLD_ORDER = ["paper", "garden", "squirrel", "candy", "ocean", "snow", "rain", "sky", "desert", "carnival", "arcade", "library", "robot", "volcano", "space", "rift", "hollow", "atlantis", "dunes", "cave", "overdrive"];   // the map order (Campaign.java)
    const ABILITIES = Powers.ABILITIES.map(a => ({ ...a, price: 30 + WORLD_ORDER.indexOf(a.world) * 8 }));
    // the order the Everbook lists worlds in: each secret world straight after the world it's hidden in
    const BOOK_ORDER = WORLD_ORDER.filter(w => !isRemix(w) && !SECRETS.some(x => x.world === w))
        .flatMap(w => [w, ...(w === REMIX.of ? [REMIX.world] : []), ...SECRETS.filter(x => x.parent === w && x.world).map(x => x.world)]);
    const abilityById = Object.fromEntries(ABILITIES.map(a => [a.id, a]));

    // Unlocking: a world's 1st ability unlocks when you clear its level 1, the 2nd at level 3,
    // the 3rd when you beat its boss. The Celestial Rift has four, one per level, all before the angel.
    // Each unlock comes with FREE_USES uses; more cost coins in the shop.
    const FREE_USES = 2;
    const unlockAt = world => (corrupts(world) ? [1, 2, 3, 4] : [1, 3, 5]);           // (corrupted worlds: one per level)
    const unlockLevel = a => unlockAt(a.world)[ABILITIES.filter(x => x.world === a.world).indexOf(a)];
    // the ability a level unlocks (or null): abilityPrize(0, 3) = Paper's 2nd ability
    function abilityPrize(si, level) {
        if (!map || !map[si]) return null;
        const i = unlockAt(map[si].world).indexOf(level);
        return i < 0 ? null : ABILITIES.filter(a => a.world === map[si].world)[i] || null;
    }
    function earnedAbility(a) {
        if (!map) return false;
        const si = map.findIndex(s => s.world === a.world);
        return si >= 0 && cleared(si, unlockLevel(a));
    }
    const unlockedAbility = a => !!data.betaUnlock || earnedAbility(a);     // (the beta's Unlock All opens them all)
    const unlockedAbilities = () => ABILITIES.filter(unlockedAbility);
    const unlockText = a => (unlockLevel(a) === 5 ? `Beat ${bossOf(a.world).name}` : `Clear ${Worlds.byId[a.world] ? Worlds.byId[a.world].name : a.world} ${unlockLevel(a)}`);

    // ---- items: one-use helpers for any campaign level, bought in the shop ----
    const ITEMS = [
        { id: "letter", icon: "🔍", name: "Letter Reveal", price: 15, desc: "Shows the right letter in the selected square. It doesn't count as using Reveal, so you keep that star." },
        { id: "word", icon: "📖", name: "Word Reveal", price: 45, desc: "Fills in the whole selected word, with no Reveal penalty." },
        { id: "clear", icon: "🧽", name: "Clear Wrong", price: 12, desc: "Wipes every wrong letter off your board, so you can see what's left to fix." },
        { id: "lock", icon: "🔒", name: "Lock Right", price: 20, desc: "Locks every right letter in place. Boss attacks can't erase locked letters." },
        { id: "pause", icon: "⏸️", name: "Time Stop", price: 35, desc: "Stops your clock for 30 seconds. In a boss fight it stops the boss instead, for 10 seconds." },
        { id: "skip", icon: "⏭️", name: "Level Clear", price: 150, desc: "Clears a normal level for you, with 1 star. Doesn't work on bosses." }
    ];
    const itemById = Object.fromEntries(ITEMS.map(i => [i.id, i]));

    // Saves from the beta (5000 coins and 3 of every ability) start over with the unlock rules
    function migrate() {
        if (!(data.v >= 2)) {
            data.v = 2;
            data.coins = 50;
            data.owned = {};
            data.loadout = [];
            for (const a of ABILITIES.filter(earnedAbility)) data.owned[a.id] = FREE_USES;
        }
        save();
    }
    // Which abilities a boss fight brings, on keys 1-3:
    //   - campaign bosses: any 3 you've unlocked, from any world, picked on the boss's sheet or in the shop (data.loadout). Empty slots fill
    //     with this world's unlocked ones first, then the newest you've unlocked.
    //   - the Daily Boss: its own world's three, all unlocked, 3 uses each every attempt (fight.uses;
    //     the campaign's uses aren't touched)
    // (shopWorld: in a level, that level's world; on the map, the world in view)
    const shopWorld = () => (U.view() === "level" && data.playing ? data.playing.world : map && map[data.section || 0] ? map[data.section || 0].world : data.playing ? data.playing.world : "paper");
    const worldAbilities = world => ABILITIES.filter(a => a.world === world).map(a => a.id);
    const ownUses = () => !!(U.view() === "level" && special() && fight && fight.uses);      // a Daily Boss fight
    function loadout(world = shopWorld()) {
        if (U.view() === "level" && special()) return worldAbilities(data.playing.world);
        const list = [...new Set<any>((data.loadout || []).filter(id => abilityById[id] && unlockedAbility(abilityById[id])))].slice(0, 3);
        for (const a of [...ABILITIES.filter(x => x.world === world && unlockedAbility(x)), ...unlockedAbilities().reverse()]) if (list.length < 3 && !list.includes(a.id)) list.push(a.id);
        return list;
    }
    function equip(list) { data.loadout = list.filter(Boolean).slice(0, 3); save(); }
    const readyAbilities = (world) => loadout(world).filter(id => abilityOpen(abilityById[id]));
    const DAILY_USES = 3, DAILY_TRY_COST = 50;   // 50 points per earlier attempt
    const abilityOpen = a => (ownUses() ? a.world === fight.world : unlockedAbility(a));
    const usesOf = id => (ownUses() ? fight.uses[id] || 0 : data.owned[id] || 0);
    function spendUse(id) { if (ownUses()) fight.uses[id] = Math.max(0, (fight.uses[id] || 0) - 1); else { data.owned[id] = Math.max(0, (data.owned[id] || 0) - 1); save(); } }
    // Attempts: every finished fight (a loss, giving up, Reveal puzzle, or a win) counts. The Daily Boss saves them
    // per day and each earlier one costs points when you win (see score.js; your best of the day is kept).
    const triesKey = () => "daily-" + ((data.playing && data.playing.date) || dayStr()) + "-tries";
    const dailyTries = () => ((data.specials || {})[triesKey()]) || 0;
    const liveKey = () => triesKey().replace(/-tries$/, "-live");     // a Daily Boss fight under way (cleared when it ends)
    const triesNow = () => (special() === "daily" ? dailyTries() : 0);
    function countAttempt(won = false) {
        if (!fight || fight.attemptCounted || !special()) return;
        fight.attemptCounted = true;
        data.specials = data.specials || {};
        data.specials[triesKey()] = dailyTries() + 1;
        delete data.specials[liveKey()];
        saveCarry(won);
        save();
    }
    // The words you got right carry over to your next attempt, filled in and locked. Only words you finished right yourself count
    // (fight.credited: Reveal Puzzle's letters never do), saved per day with the puzzle's seed. A win clears them,
    // so a rematch after a win starts empty.
    const carryKey = () => "daily-" + ((data.playing && data.playing.date) || dayStr()) + "-carry";
    function getCarry() {
        return special() === "daily" ? (data.specials || {})[carryKey()] || null : null;
    }
    function setCarry(v) {
        if (special() !== "daily") return;
        data.specials = data.specials || {};
        if (v) data.specials[carryKey()] = v; else delete data.specials[carryKey()];
    }
    function saveCarry(won) {
        const p = Game.state.puzzle;
        if (won || !p) { setCarry(null); return; }
        const pre = p.seed + ":", words = [...(fight.credited || [])].filter(id => id.startsWith(pre)).map(id => id.slice(pre.length));
        setCarry(words.length ? { seed: p.seed, words } : null);
    }
    // a fresh attempt: fill the carried words in (never the whole board: that would win before the race starts)
    function applyCarry(carry = getCarry()) {
        const p = Game.state.puzzle;
        if (!carry || !p || String(carry.seed) !== String(p.seed) || Game.state.solved) return 0;
        const all = [...p.across, ...p.down], id = e => e.direction + e.number;
        const keep = all.filter(e => carry.words.includes(id(e)));
        const open = new Set<any>(all.flatMap(e => Game.cellsOf(e).map(([r, c]) => r + "," + c)));
        const cellsOf = list => [...new Map<any, any>(list.flatMap(e => Game.cellsOf(e)).map(([r, c]) => [r + "," + c, [r, c]])).values()];
        while (keep.length && cellsOf(keep).length >= open.size) keep.pop();
        if (!keep.length) return 0;
        const cells = cellsOf(keep), filled = new Set<any>(cells.map(([r, c]) => r + "," + c));
        // every word those letters finish counts as already done (no combo or block for words you didn't type now)
        fight.credited = new Set<any>(all.filter(e => Game.cellsOf(e).every(([r, c]) => filled.has(r + "," + c))).map(e => p.seed + ":" + id(e)));
        Game.fillCells(cells);
        fight.headStart = myPct();          // a real head start: the boss doesn't rage or rush to catch up over it
        return keep.length;
    }

    // ---------------------------------------------------------------------------------------------
    // The Everbook: the campaign's book, open over the stage. Its bookmarks are everything that isn't a level:
    // Contents (the whole journey), Pages (the story you've won back), Shop, Skills, Hero and Help.
    // From inside a level it opens at the Shop, with only the Shop and Help.
    // ---------------------------------------------------------------------------------------------
    const BOOK_TABS = [["contents", "Contents", "list"], ["pages", "Pages", "ribbon"], ["shop", "Shop", "bag"], ["skills", "Skills", "bolt"], ["gallery", "Gallery", "star"], ["hero", "Hero", "hero"], ["help", "Help", "help"]];
    let book = null;                            // the open book: { layer, tab, shopTab, slot, page, focus }
    const bookOn = () => !!book;
    const onStage = () => U.view() === "campaign" && !!map && staged;
    function buy(price, give) {
        if (data.coins < price) return;
        data.coins -= price;
        data.bought = (data.bought || 0) + 1;
        data.spent = (data.spent || 0) + price;
        give(); save(); Sound.play("coin"); drawBook();
        Achievements.announce(Achievements.campaign({ bought: data.bought, spent: data.spent }));
    }
    const price = n => U.el("button", { type: "button", class: "eb-buy" }, icon("coin"), U.el("span", { text: String(n) }));
    const pips = i => U.el("span", { class: "eb-pips", "aria-hidden": "true" }, ...LV(i).map(l => U.el("i", { class: cleared(i, l) ? "on" : "" })));
    // leave the book for a place on the stage
    const bookGo = (si, level?) => { closeBook(); if (U.view() !== "campaign") { data.section = si; data.sel = level || restStop(si); save(); wantIsland = true; location.hash = "#campaign"; } else setTimeout(() => go(si, level), 140); };
    // the three abilities a boss fight brings, as the book shows them (swap one, or buy another use)
    function kitList(world?) {
        const eq = loadout(world);
        return U.el("ol", { class: "eb-kit" }, ...[0, 1, 2].map(i => {
            const a = abilityById[eq[i]];
            if (!a) return U.el("li", { class: "empty" }, U.el("small", { text: `Key ${i + 1}` }), U.el("b", { text: "Empty" }));
            const more = price(a.price);
            more.disabled = data.coins < a.price;
            more.title = `Buy one more use of ${a.name}`;
            more.prepend("+1 ");
            more.addEventListener("click", () => buy(a.price, () => { data.owned[a.id] = (data.owned[a.id] || 0) + 1; }));
            return U.el("li", { style: { "--c": a.fx.color } }, U.el("small", { text: `Key ${i + 1} · ${plural(data.owned[a.id] || 0, "Use")}` }), U.el("b", { text: `${a.icon} ${a.name}` }),
                U.el("button", { type: "button", class: "eb-btn", text: "Swap", onclick: () => { book.slot = i; book.tab = "pick"; turnBook(); } }), more);
        }));
    }
    const BOOK_VIEWS = {
        contents(left, right) {
            const t = totals(), f = frontier(), main = map.filter(s => !s.secret), pagesWon = main.filter(s => pageWon(s.world)).length;
            const bar = U.el("span", { class: "eb-pagesbar", role: "img", "aria-label": `${pagesWon} of ${main.length} pages won back` }, ...main.map(s => U.el("i", { class: pageWon(s.world) ? "on" : "" })));
            const allDone = t.levels >= t.max;
            left.append(U.el("h1", { class: "eb-book-title", text: "The Everbook" }),
                U.el("p", { class: "eb-prose", text: "Every word there is, in one book. The Void tore it into fifteen pages and gave one to each boss. Win them back." }),
                U.el("div", { class: "eb-owner" }, U.el("div", { class: "eb-owner-hero", html: Hero.svg(heroLook()) }),
                    U.el("div", {}, U.el("b", { text: heroLook().name }), U.el("p", { text: `${pagesWon} of ${main.length} Pages Won Back` }), bar)),
                U.el("button", { type: "button", class: "eb-ribbon", onclick: () => bookGo(f.si, f.level) }, icon("ribbon"),
                    U.el("span", {}, U.el("small", { text: allDone ? "Every Level Cleared" : t.levels ? "Continue" : "Begin" }), U.el("b", { text: `${Worlds.byId[map[f.si].world].name} ${f.level === 5 ? "Boss" : f.level}` }))),
                U.el("dl", { class: "eb-tally" },
                    U.el("div", {}, U.el("dt", { text: "Stars" }), U.el("dd", { class: glitched() ? "glitched" : "", text: `${t.stars} / ${t.max * 3}` })),
                    U.el("div", {}, U.el("dt", { text: "Levels" }), U.el("dd", { class: glitched() ? "glitched" : "", text: `${t.levels} / ${t.max}` })),
                    U.el("div", {}, U.el("dt", { text: "Abilities" }), U.el("dd", { text: `${unlockedAbilities().filter(a => !hiddenWorld(a.world)).length} / ${ABILITIES.filter(a => !hiddenWorld(a.world)).length}` })      /* (the same abilities on both sides: it read 69 / 65 with a hidden world open) */),
                    U.el("div", {}, U.el("dt", { text: "Skills Mastered" }), U.el("dd", { text: `${course().filter(k => k.mastered).length} / ${course().length}` }))));
            const list = U.el("ol", { class: "eb-toc" });
            shownOrder().forEach(i => {
                const s = map[i], open = sectionOpen(i), w = Worlds.byId[s.world], full = worldStars(i) >= LV(i).length * 3;
                list.append(U.el("li", { "data-world": s.world, "data-theme": Worlds.modeFor(w), class: (open ? "" : "shut") + (i === data.section ? " here" : "") + (s.secret ? " branch" : "") },
                    U.el("button", { type: "button", onclick: () => bookGo(i), "aria-label": `${w.name}, ${LV(i).filter(l => cleared(i, l)).length} of ${LV(i).length} cleared${open ? "" : ", locked"}` },
                        U.el("span", { class: "eb-toc-n", text: s.secret ? "?" : String(i + 1) }), U.el("span", { class: "eb-toc-name", text: w.name }),
                        U.el("span", { class: "eb-toc-dots", "aria-hidden": "true" }), !open ? icon("lock") : full ? icon("check") : pips(i))));
            });
            right.append(U.el("h2", { class: "eb-h", text: "Contents" }), list);
            if (foundSecrets().length) right.append(U.el("h2", { class: "eb-h gap", text: "Secret Places" }), U.el("ul", { class: "eb-list" }, ...foundSecrets().map(sec =>
                U.el("li", { style: { "--c": sec.color } }, icon("lock"), U.el("div", {}, U.el("b", { text: sec.name }), U.el("p", { text: `Off ${pageName(sec.parent)}. ${sec.id === "rift" ? (beaten("rift") ? "The rift is sealed." : `${sec.boss} is waiting.`) : pageWon(sec.parent) ? "Its page is back." : `${sec.boss} has its page.`}` })),
                    U.el("button", { type: "button", class: "eb-btn", text: "Go", onclick: () => bookGo(map.findIndex(m => m.world === sec.parent)) })))));
        },
        // the story: one page per world, readable once its boss has given it back
        pages(left, right) {
            const pages = storyPages(), wonN = pages.filter(p => p.won).length;
            if (book.page == null || !pages[book.page]) book.page = Math.max(0, pages.map(p => p.won).lastIndexOf(true));
            left.append(U.el("h1", { class: "eb-book-title small", text: "The Pages" }),
                U.el("p", { class: "eb-prose", text: wonN ? `${wonN} of ${pages.length} are back in the book.` : "None are back yet. Win them from the bosses who hold them." }));
            const list = U.el("ol", { class: "eb-leaves" });
            pages.forEach((p, i) => list.append(U.el("li", {}, U.el("button", { type: "button", class: "eb-pgtile" + (p.won ? " won" : "") + (i === book.page ? " on" : ""), style: { "--c": p.color },
                "aria-pressed": i === book.page ? "true" : "false", "aria-label": `Page ${i + 1}, ${p.name}: ${p.won ? "won back" : "held by " + p.boss}`,
                onclick: () => { book.page = i; Sound.play("flip"); drawBook(); } }, U.el("b", { text: String(i + 1) }), p.won ? null : icon("lock")))));
            left.append(list, U.el("button", { type: "button", class: "eb-quiet", onclick: () => { closeBook(); setTimeout(() => U.need("story").then(() => FX.cinematic(c => Story.intro(c, storyPages()))).catch(() => null), 200); } }, icon("replay"), U.el("span", { text: "Watch the Story Again" })));
            if (mainDone()) left.append(U.el("button", { type: "button", class: "eb-quiet", onclick: () => resetCampaign() }, icon("replay"), U.el("span", { text: "Reset Campaign" })));
            const p = pages[book.page], b = bossOf(p.holder), w = Worlds.byId[p.world], si = map.findIndex(s => s.world === (p.won && map.some(m => m.world === p.world) ? p.world : p.holder));
            right.dataset.world = p.world;
            right.dataset.theme = Worlds.modeFor(w);
            right.append(U.el("h2", { class: "eb-h", text: `Page ${book.page + 1}` }), U.el("h3", { class: "eb-leaf-title", text: p.name }));
            if (p.won) {
                right.append(U.el("div", { class: "eb-plate eb-leaf-plate" }, U.el("div", { class: "dk-vs", html: bossSvg(p.holder) })),
                    U.el("p", { class: "eb-prose", text: b.story || "" }),
                    U.el("p", { class: "eb-small" }, icon("check"), U.el("span", { text: `Won back from ${b.name}.` })));
                const c = w.mascot && typeof Companions !== "undefined" && Companions.has(p.world) ? Companions.loreLeft(p.world) : 0;
                if (w.mascot) right.append(U.el("figure", { class: "dk-note" }, portrait(p.world), U.el("figcaption", {}, U.el("b", { text: w.mascot.name }),
                    U.el("q", { text: c ? `I have ${c === 1 ? "one more story" : c + " more stories"} to tell you. Come and find me in ${p.name}.` : "You know all my stories now." }))));
            } else {
                right.append(U.el("p", { class: "eb-prose", text: `This page is missing. ${b.name} holds it in ${pageName(p.holder)}.` }),
                    b.stakes ? U.el("p", { class: "eb-small" }, icon("spark"), U.el("span", { text: b.stakes })) : null);
            }
            if (si >= 0) right.append(U.el("button", { type: "button", class: "eb-quiet", onclick: () => bookGo(si, p.won ? undefined : 5) }, icon("next"), U.el("span", { text: `Go to ${pageName(map[si].world)}` })));
        },
        shop(left, right) {
            const tab = book.shopTab || "items";
            left.append(U.el("h1", { class: "eb-book-title small", text: "The Shop" }),
                U.el("p", { class: "eb-purse" }, icon("coin"), U.el("b", { text: String(data.coins) }), U.el("span", { text: data.coins === 1 ? "Coin" : "Coins" })),
                U.el("p", { class: "eb-prose", text: "Coins come from stars and first clears. Items work in any level. A boss fight takes abilities instead." }));
            if (!special()) left.append(U.el("h2", { class: "eb-h gap", text: "Your Abilities" }), kitList());
            right.append(U.el("div", { class: "eb-switch", role: "group", "aria-label": "What to show", "data-on": book.shopFrom || tab }, ...[["items", "Items"], ["abilities", "Abilities"]].map(([id, text]) =>
                U.el("button", { type: "button", "aria-pressed": tab === id ? "true" : "false", text, onclick: () => shopSwitch(id) }))));
            if (tab === "items") {
                right.append(U.el("ul", { class: "eb-list" }, ...ITEMS.map(it => {
                    const b = price(it.price);
                    b.disabled = data.coins < it.price;
                    b.setAttribute("aria-label", `Buy ${it.name} for ${it.price} coins`);
                    b.addEventListener("click", () => buy(it.price, () => { data.items[it.id] = (data.items[it.id] || 0) + 1; }));
                    return U.el("li", {}, U.el("span", { class: "eb-icon", text: it.icon, "aria-hidden": "true" }),
                        U.el("div", {}, U.el("b", { text: it.name }), U.el("p", { text: it.desc }), U.el("small", { text: `You Have ${data.items[it.id] || 0}` })), b);
                })));
                return;
            }
            const eq = loadout();
            for (const world of BOOK_ORDER) {
                const w = Worlds.byId[world];
                if (!w || hiddenWorld(world)) continue;                                  // a secret world stays a secret
                right.append(U.el("h3", { class: "eb-world", "data-world": world, "data-theme": Worlds.modeFor(w) }, U.el("span", { text: w.name }), U.el("small", { text: bossOf(world).name })));
                right.append(U.el("ul", { class: "eb-list" }, ...ABILITIES.filter(a => a.world === world).map(a => {
                    const on = eq.includes(a.id), open = unlockedAbility(a);
                    const acts = U.el("div", { class: "eb-acts" });
                    if (open) {
                        const b = price(a.price);
                        b.disabled = data.coins < a.price;
                        b.setAttribute("aria-label", `Buy a use of ${a.name} for ${a.price} coins`);
                        b.addEventListener("click", () => buy(a.price, () => { data.owned[a.id] = (data.owned[a.id] || 0) + 1; }));
                        acts.append(U.el("button", { type: "button", class: "eb-btn" + (on ? " on" : ""), text: on ? "Equipped" : "Equip", "aria-pressed": on ? "true" : "false", onclick: () => {
                            let l = loadout().filter(id => id !== a.id);           // equipping a 4th drops the one on key 1
                            if (!on) { l.push(a.id); if (l.length > 3) l = l.slice(-3); }
                            equip(l); Sound.play("select"); drawBook(); } }), b);
                    }
                    return U.el("li", { class: (open ? "" : "locked") + (on ? " on" : ""), style: { "--c": a.fx.color } }, U.el("span", { class: "eb-icon", text: open ? a.icon : "", "aria-hidden": "true" }, open ? null : icon("lock")),
                        U.el("div", {}, U.el("b", { text: a.name }), U.el("p", { text: a.desc }), U.el("small", { text: open ? plural(data.owned[a.id] || 0, "Use") : unlockText(a) })), acts);
                })));
            }
        },
        // choosing the ability for one key (from Swap, or a slot on a boss's page)
        pick(left, right) {
            const slot = book.slot || 0, eq = loadout(book.world), now = abilityById[eq[slot]];
            left.append(U.el("h1", { class: "eb-book-title small", text: `Key ${slot + 1}` }),
                U.el("p", { class: "eb-prose", text: "Any ability you've unlocked works in any campaign boss fight." }),
                now ? U.el("ul", { class: "eb-list" }, U.el("li", { class: "on", style: { "--c": now.fx.color } }, U.el("span", { class: "eb-icon", text: now.icon, "aria-hidden": "true" }),
                    U.el("div", {}, U.el("b", { text: now.name }), U.el("p", { text: now.desc }), U.el("small", { text: "On This Key Now" })))) : null,
                U.el("button", { type: "button", class: "eb-quiet", onclick: () => pickDone() }, icon("back"), U.el("span", { text: "Back" })));
            right.append(U.el("h2", { class: "eb-h", text: "Choose an Ability" }));
            let any = false;
            for (const world of BOOK_ORDER) {
                const list = ABILITIES.filter(a => a.world === world && unlockedAbility(a)), w = Worlds.byId[world];
                if (!list.length || !w) continue;
                any = true;
                right.append(U.el("h3", { class: "eb-world", "data-world": world, "data-theme": Worlds.modeFor(w) }, U.el("span", { text: w.name })));
                right.append(U.el("ul", { class: "eb-list" }, ...list.map(a => {
                    const at = eq.indexOf(a.id);
                    return U.el("li", { class: at === slot ? "on" : "", style: { "--c": a.fx.color } }, U.el("span", { class: "eb-icon", text: a.icon, "aria-hidden": "true" }),
                        U.el("div", {}, U.el("b", { text: a.name }), U.el("p", { text: a.desc }), U.el("small", { text: plural(data.owned[a.id] || 0, "Use") + (at >= 0 ? ` · On Key ${at + 1}` : "") })),
                        U.el("button", { type: "button", class: "eb-btn" + (at === slot ? " on" : ""), text: at === slot ? "Chosen" : "Choose", onclick: () => {
                            const l = eq.slice(0, 3);
                            while (l.length < 3) l.push(null);
                            const was = l.indexOf(a.id);
                            if (was >= 0) l[was] = l[slot];                 // already on another key: the two swap
                            l[slot] = a.id;
                            equip(l); Sound.play("select"); drawAbilityBar(); pickDone();
                        } }));
                })));
            }
            if (!any) right.append(U.el("p", { class: "eb-prose", text: "No abilities yet. Clear a world's Level 1 to unlock its first one." }));
        },
        // everything you've found: the worlds, who lives in them, the bosses you've beaten, and your collection
        gallery(left, right) {
            const worlds = shownOrder().map(i => ({ s: map[i], i }));
            const met = worlds.filter(({ s, i }) => Worlds.byId[s.world].mascot && sectionOpen(i));
            const beat = worlds.filter(({ s }) => beaten(s.world)), done = worlds.filter(({ i }) => worldStars(i) >= LV(i).length * 3);
            const all = typeof Collection !== "undefined" ? Collection.everything().length : 0;
            const have = all ? all - Collection.unowned().length : 0;
            const row = (dt, dd) => U.el("div", {}, U.el("dt", { text: dt }), U.el("dd", { text: dd }));
            left.append(U.el("h1", { class: "eb-book-title small", text: "Gallery" }),
                U.el("div", { class: "eb-owner" }, U.el("div", { class: "eb-owner-hero", html: Hero.svg(heroLook()) }), U.el("div", {}, U.el("b", { text: heroLook().name }), U.el("p", { text: "Your Hero" }))),
                U.el("dl", { class: "eb-tally" }, row("Worlds Reached", `${worlds.filter(({ i }) => sectionOpen(i)).length} / ${worlds.length}`),
                    row("Companions Met", `${met.length} / ${worlds.length}`), row("Bosses Beaten", `${beat.length} / ${worlds.length}`), row("Worlds Mastered", `${done.length} / ${worlds.length}`),
                    all ? row("Collection", `${have} / ${all}`) : null),
                all ? U.el("button", { type: "button", class: "eb-quiet", onclick: () => { closeBook(); setTimeout(() => Collection.open(), 160); } }, icon("next"), U.el("span", { text: "Open the Collection" })) : null,
                U.el("p", { class: "eb-prose", text: `Three stars on every level masters a world: ${masteryReward.toLowerCase()}.` }));
            right.append(U.el("h2", { class: "eb-h", text: "Worlds" }));
            const grid = U.el("ul", { class: "eb-gallery" });
            const later: (() => void)[] = [];
            for (const { s, i } of worlds) {
                const w = Worlds.byId[s.world], open = sectionOpen(i), stars = worldStars(i), max = LV(i).length * 3, full = stars >= max;
                if (!open) { grid.append(U.el("li", { class: "shut" }, icon("lock"), U.el("b", { text: w.name }), U.el("small", { text: "Not Reached Yet" }))); continue; }
                const boss = bossOf(s.world), won = beaten(s.world);
                const art = U.el("span", { class: "eb-g-art" });                       // (drawn a couple a frame below: sixteen bosses and their companions at once froze the page turn)
                later.push(() => { art.append(U.el("span", { class: "eb-g-boss" + (won ? " won" : ""), html: bossSvg(s.world) })); if (w.mascot) art.append(portrait(s.world, 46)); });
                grid.append(U.el("li", { class: full ? "mastered" : "", "data-world": s.world, "data-theme": Worlds.modeFor(w) },
                    U.el("button", { type: "button", "aria-label": `Go to ${w.name}`, onclick: () => bookGo(i) },
                        art,
                        U.el("b", { text: w.name }),
                        U.el("small", { text: `${w.mascot ? w.mascot.name + " · " : ""}${won ? boss.name + " Beaten" : boss.name}` }),
                        U.el("span", { class: "eb-g-stars" }, icon("star", full ? "on" : ""), U.el("span", { text: full ? "Mastered" : `${stars} / ${max}` })))));
            }
            right.append(grid);
            const paint = () => { for (let n = 0; n < 2 && later.length; n++) later.shift()!(); if (later.length && grid.isConnected) requestAnimationFrame(paint); };
            requestAnimationFrame(paint);
        },
        // the course: every skill, where it's taught, and how well you've done (3 stars everywhere = mastered)
        skills(left, right) {
            const list = course(), mastered = list.filter(k => k.mastered).length;
            left.append(U.el("h1", { class: "eb-book-title small", text: "Skills" }),
                U.el("p", { class: "eb-prose", text: "Every level practises one crossword skill, and the skills come back harder further on. Three stars on every level of a skill masters it." }),
                U.el("p", { class: "eb-purse" }, icon("check"), U.el("b", { text: `${mastered} / ${list.length}` }), U.el("span", { text: "Mastered" })),
                U.el("div", { class: "eb-meter", role: "img", "aria-label": `${mastered} of ${list.length} skills mastered` }, ...list.map(k => U.el("i", { class: k.mastered ? "on" : k.stars.some(n => n > 0) ? "some" : "" }))));
            right.append(U.el("h2", { class: "eb-h", text: "The Course" }));
            for (const k of list) {
                // where to practise: the first open level of this skill short of three stars, else any open one again
                const openAt = k.levels.map((x, n) => ({ x, n })).filter(({ x }) => unlocked(x.si, x.level));
                const next = openAt.find(({ n }) => k.stars[n] < 3) || openAt[openAt.length - 1];
                const ex = SKILL_EXAMPLES[k.lesson.id];
                const entry = U.el("details", { class: "eb-skill" + (k.mastered ? " mastered" : "") },
                    U.el("summary", {}, U.el("b", { text: k.lesson.name.replace(/ I+$/, "") }), U.el("small", { text: k.mastered ? "Mastered" : `${k.stars.filter(n => n === 3).length} of ${k.levels.length} Perfect` })),
                    U.el("p", { text: k.lesson.practise }),
                    k.lesson.tip ? U.el("p", { class: "eb-tip" }, U.el("b", { text: "Tip " }), k.lesson.tip) : null,
                    ex ? skillExample(...(ex as [any, any])) : null,
                    next ? U.el("button", { type: "button", class: "eb-btn eb-practise", text: k.mastered ? "Play Again" : "Practise", onclick: () => bookGo(next.x.si, next.x.level) })
                        : U.el("p", { class: "eb-small" }, icon("lock"), U.el("span", { text: `First taught in ${Worlds.byId[k.levels[0].world].name}.` })),
                    U.el("div", { class: "eb-chips" }, ...k.levels.map((x, n) => U.el("button", { type: "button", class: "eb-chip", "aria-label": `${Worlds.byId[x.world].name} ${x.level}, ${k.stars[n]} of 3 stars`,
                        onclick: () => bookGo(x.si, x.level) }, U.el("span", { text: `${Worlds.byId[x.world].name} ${x.level}` }), ...[0, 1, 2].map(i => icon("star", i < k.stars[n] ? "on" : "off"))))) );
                entry.open = book.skill === k.lesson.id;
                entry.addEventListener("toggle", () => { if (entry.open && book) book.skill = k.lesson.id; });
                right.append(entry);
            }
        },
        hero(left, right) {
            const look = heroLook();
            left.classList.add("eb-center");
            left.append(U.el("div", { class: "eb-hero-big", html: Hero.svg(look) }), U.el("h1", { class: "eb-book-title small", text: look.name }),
                U.el("button", { type: "button", class: "eb-quiet", onclick: () => { closeBook(); setTimeout(async () => { await editHero(false); }, 160); } }, icon("hero"), U.el("span", { text: "Change Your Hero" })));
            const gifts = new Map<string, string[]>(), beaten = new Set(beatenBosses());       // (once each, not once a row)
            const worlds = (full || map).filter(s => (s.remix ? remixOn() : !s.secret || secretOpen())).map(s => s.world).filter(w => { const g = Hero.giftNames(w); if (g) gifts.set(w, g); return !!g; });
            right.append(U.el("h2", { class: "eb-h", text: "Gifts" }), U.el("p", { class: "eb-prose", text: "Every boss you beat gives your hero a hat, an outfit and something to hold." }),
                U.el("ul", { class: "eb-list eb-gifts" }, ...worlds.map(w => {
                    const got = beaten.has(w);
                    return U.el("li", { class: got ? "" : "locked" }, got ? icon("check") : icon("lock"), U.el("div", {}, U.el("b", { text: bossOf(w).name }), U.el("p", { text: got ? gifts.get(w).join(", ") : "Three parts to win" })));
                })));
        },
        help(left, right) {
            left.append(U.el("h1", { class: "eb-book-title small", text: "How to Play" }),
                U.el("p", { class: "eb-prose", text: "Each level practises one crossword skill and earns up to three stars. The fifth is the world's boss: a race to finish your puzzle before it finishes its own." }),
                U.el("p", { class: "eb-prose", text: "Pick a stop on the road to open its page, then press Play. Pick it again to start straight away." }));
            const row = (name, sub, fn) => U.el("li", {}, U.el("button", { type: "button", onclick: fn }, U.el("span", {}, name, U.el("small", { text: sub })), icon("next")));
            right.append(U.el("h2", { class: "eb-h", text: "Guides" }), U.el("ul", { class: "eb-chapters" },
                row("Levels, Stars and Items", `${HowTo.chapters.normal.length} short animated chapters`, () => { closeBook(); HowTo.open("normal"); }),
                row("Boss Fights", "The race, attacks, counters and abilities", () => { closeBook(); HowTo.open("boss"); }),
                SECRETS.some(s => secretOpen(s.world)) ? row("Secret Worlds", "The meter, tricks and spells", () => { closeBook(); HowTo.open("secret"); }) : ""));
            if (onStage()) right.append(U.el("h2", { class: "eb-h gap", text: "Keys" }), U.el("dl", { class: "eb-keys" },
                ...[["← →", "Change World"], ["1 – 5", "Pick a Stop"], ["Enter", "Play"], ["B", "Open the Everbook"], ["Esc", "Close"]].map(([k, v]) => U.el("div", {}, U.el("dt", { text: k }), U.el("dd", { text: v })))));
        }
    };
    // one worked example a skill (written for the book; none comes from a puzzle)
    const SKILL_EXAMPLES = {
        definitions: ["Frozen water", "ICE"], blanks: ["Salt and ___", "PEPPER"], plurals: ["They bark", "DOGS"], tense: ["Moved fast on foot", "RAN"],
        crossings: ["Pet that purrs (you have C and T from the Downs)", "CAT"], synonyms: ["Huge", "GIANT"], categories: ["Oak, for one", "TREE"],
        speech: ["\"Me too!\"", "SAME"], speed: ["Opposite of hot", "COLD"], wordplay: ["It has many keys but opens no doors?", "PIANO"],
        double: ["Where a river meets land, or your money", "BANK"], misdirection: ["Polish, say", "SHINE"], parts: ["To run very quickly", "DASH"],
        theme: ["In an ocean puzzle: eight-armed swimmer", "OCTOPUS"], long: ["Meal on a blanket outdoors", "PICNIC"],
        clean: ["Sweet gift from bees (check each letter both ways)", "HONEY"], mixed: ["Time to retire?", "BEDTIME"]
    };
    function skillExample(clue, answer) {
        const boxes = U.el("span", { class: "eb-ex-boxes", "aria-hidden": "true" }, ...[...answer].map(() => U.el("i")));
        const b = U.el("button", { type: "button", class: "eb-ex", "aria-label": `Example: ${clue}, ${answer.length} letters. Show the answer` },
            U.el("small", { text: "Example" }), U.el("span", { text: `${clue} (${answer.length})` }), boxes);
        b.addEventListener("click", () => {
            if (b.classList.contains("shown")) return;
            b.classList.add("shown");
            ([...boxes.children] as any[]).forEach((box, i) => { box.textContent = answer[i]; box.style.setProperty("--i", i); });
            b.setAttribute("aria-label", `Example: ${clue}. The answer is ${answer}`);
            Sound.play("select");
        });
        return b;
    }
    // every skill in the course: its lesson, the levels that teach it, your stars on each
    function course() {
        const skills = new Map<any, any>();
        map.forEach((s, si) => (s.lessons || []).forEach((lesson, i) => {
            if (!lesson || lesson.id === "review") return;
            if (!skills.has(lesson.id)) skills.set(lesson.id, { lesson, levels: [] });
            skills.get(lesson.id).levels.push({ si, level: i + 1, world: s.world });
        }));
        return [...skills.values()].map(k => { const stars = k.levels.map(x => (record(x.si, x.level) || {}).stars || 0); return { ...k, stars, mastered: stars.every(n => n === 3) }; });
    }
    const bookTabs = () => (onStage() ? BOOK_TABS : BOOK_TABS.filter(([id]) => id === "shop" || id === "help"));
    function drawBook() {
        if (!book) return;
        const left = book.layer.querySelector(".eb-left"), right = book.layer.querySelector(".eb-right");
        const keep = right.dataset.tab === book.tab ? right.scrollTop : 0;
        for (const p of [left, right]) { p.replaceChildren(); p.className = "eb-page " + (p === left ? "eb-left" : "eb-right"); delete p.dataset.world; delete p.dataset.theme; }
        right.dataset.tab = book.tab;
        BOOK_VIEWS[book.tab](left, right);
        right.scrollTop = keep;
        const on = book.tab === "pick" ? "shop" : book.tab;
        book.layer.querySelector(".eb-tabs").replaceChildren(...bookTabs().map(([id, name, ic]) => U.el("button", { type: "button", class: "eb-tab" + (on === id ? " on" : ""), "aria-current": on === id ? "page" : "false",
            onclick: () => {
                if (book.tab === id) return;
                const order = bookTabs().map(t => t[0]), was = order.indexOf(book.tab === "pick" ? "shop" : book.tab);
                book.tab = id; book.direct = false;
                turnBook(order.indexOf(id) >= was ? 1 : -1);
            } }, icon(ic), U.el("span", { text: name }))));
        if (U.view() === "campaign" && map && staged) drawBar();
    }
    // Turn to another section: a leaf lifts off one page and turns over the spine. Forward, the right-hand page turns
    // to the left (its back is the new left page); back, the left-hand page turns to the right. Copies of the old pages
    // stand in on top of the new ones until the leaf has passed over them.
    function turnBook(dir = 1) {
        const el = book.layer.querySelector(".eb-book");
        Sound.play("flip");
        el.querySelectorAll(".eb-flip").forEach(n => n.remove());
        if (U.motion() === "still") { drawBook(); return; }
        const L = el.querySelector(".eb-left"), R = el.querySelector(".eb-right");
        const copy = (page, scroll) => { const c = page.cloneNode(true); c.dataset.scroll = scroll; return c; };
        const oldL = copy(L, L.scrollTop), oldR = copy(R, R.scrollTop);
        drawBook();
        const newL = copy(L, 0), newR = copy(R, 0);
        const fwd = dir >= 0, still = fwd ? L : R, moving = fwd ? R : L;
        const box = (n, extra = {}) => ({ left: n.offsetLeft + "px", top: n.offsetTop + "px", width: n.offsetWidth + "px", height: n.offsetHeight + "px", ...extra });
        const gap = R.offsetLeft - (L.offsetLeft + L.offsetWidth);              // the spine's width
        const under = fwd ? oldL : oldR, front = fwd ? oldR : oldL, back = fwd ? newL : newR;
        const leaf = U.el("div", { class: "eb-leaf", style: box(moving, { "transform-origin": fwd ? `${-gap / 2}px 50%` : `calc(100% + ${gap / 2}px) 50%` }) },
            U.el("div", { class: "eb-face front" }, front), U.el("div", { class: "eb-face back" }, back), U.el("i", { class: "eb-shade" }));
        const flip = U.el("div", { class: "eb-flip " + (fwd ? "fwd" : "back"), "aria-hidden": "true" }, U.el("div", { class: "eb-under-box", style: box(still) }, under), leaf);
        flip.inert = true;
        el.append(flip);
        for (const c of [under, front]) c.scrollTop = +c.dataset.scroll;
        leaf.addEventListener("animationend", e => { if (e.target === leaf) flip.remove(); });
        setTimeout(() => flip.remove(), 1200);
    }
    // the shop's Items / Abilities switch: the marker slides across and only the list slides in
    function shopSwitch(id) {
        if (!book || book.shopTab === id) return;
        const from = book.shopTab || "items";
        book.shopTab = id;
        book.shopFrom = from;
        Sound.play("select");
        // (only the right-hand page is drawn again: the left one doesn't change)
        const right = book.layer.querySelector(".eb-right");
        right.replaceChildren();
        BOOK_VIEWS.shop(document.createElement("section"), right);
        book.shopFrom = null;
        const sw = right.querySelector(".eb-switch");
        if (!sw) return;
        requestAnimationFrame(() => requestAnimationFrame(() => { sw.dataset.on = id; }));
        right.scrollTop = 0;
        if (U.motion() === "still") return;
        const dir = id === "abilities" ? 1 : -1;
        [...right.children].filter(n => n !== sw).forEach((n, k) => { n.style.setProperty("--d", dir); n.style.setProperty("--k", Math.min(k, 8)); n.classList.add("eb-slide"); });
    }
    // an ability was chosen (or Back): to the shop, or straight back to the boss's page it was opened from
    function pickDone() {
        if (book.direct) { closeBook(); return; }
        book.tab = "shop"; book.shopTab = "abilities";
        turnBook(-1);
    }
    function openBook(tab = "contents", opts = {}) {
        if (book || !map) return;
        if (!bookTabs().some(([id]) => id === tab) && tab !== "pick") tab = "shop";
        const layer = U.el("div", { class: "results in cm-book-layer", role: "dialog", "aria-modal": "true", "aria-label": "The Everbook" },
            U.el("div", { class: "eb-book" },
                U.el("nav", { class: "eb-tabs", "aria-label": "The book's sections" }),
                U.el("button", { type: "button", class: "dk-book-close", "aria-label": "Close the Everbook", onclick: () => closeBook() }, icon("close"), U.el("span", { text: "Close" })),
                U.el("section", { class: "eb-page eb-left" }), U.el("div", { class: "eb-spine", "aria-hidden": "true" }), U.el("section", { class: "eb-page eb-right" })));
        book = { layer, tab, focus: document.activeElement, ...opts };
        layer.addEventListener("pointerdown", e => { if (e.target === layer) closeBook(); });
        layer.addEventListener("keydown", e => {
            if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); if (book.tab === "pick" && !book.direct) pickDone(); else closeBook(); return; }
            if (e.key !== "Tab") return;                               // Tab stays inside the book
            const list = [...layer.querySelectorAll("button:not(:disabled), [href]")].filter(n => n.offsetParent), first = list[0], last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
        drawBook();
        document.getElementById("overlay").appendChild(layer);
        root.classList.add("cm-book-on");
        Worlds.cover(true);
        Mascot.hush();
        Sound.play("flip");
        layer.querySelector(".dk-book-close").focus({ preventScroll: true });
    }
    function closeBook(quiet = false) {
        if (!book) return;
        const { layer, focus } = book;
        book = null;
        layer.remove();
        root.classList.remove("cm-book-on");
        Worlds.cover(atlasOn);
        if (onStage()) { drawBar(); drawPage(); }
        drawAbilityBar(); drawItemBar();
        if (!quiet && focus && focus.isConnected && focus.focus) focus.focus({ preventScroll: true });
    }
    // (the item bar's shop button, and anything else that asks for the shop)
    const openShop = (tab = "items") => openBook("shop", { shopTab: tab });

    // ---- a boss's page: your 3 abilities, click a slot to pick what goes in it ----
    function loadoutBox(world, redraw) {
        const eq = loadout(world);
        const box = U.el("div", { class: "cm-loadout" }, U.el("small", { text: "Your Abilities · Keys 1-3" }));
        const row = U.el("div", { class: "lo-row" });
        for (let i = 0; i < 3; i++) {
            const a = abilityById[eq[i]];
            row.appendChild(U.el("button", { type: "button", class: "lo-slot" + (a ? "" : " empty"), style: a ? { "--c": a.fx.color } : {}, title: a ? `${a.name}: ${a.desc}` : "Pick an ability",
                onclick: () => openBook("pick", { slot: i, world, direct: true }) },
                U.el("span", { class: "lo-icon", text: a ? a.icon : "+" }), U.el("b", { text: a ? a.name : "Empty" }),
                U.el("small", { text: a ? `×${data.owned[a.id] || 0} · Key ${i + 1}` : `Key ${i + 1}` })));
        }
        box.appendChild(row);
        return box;
    }

    // ---- the item bar under the board, in campaign levels ----
    const itemBar = U.el("div", { class: "cm-items", "aria-label": "Items" });
    document.getElementById("helpers").before(itemBar);
    function drawItemBar() {
        itemBar.hidden = U.view() !== "level";
        if (itemBar.hidden) return;
        itemBar.innerHTML = "";
        const noItems = !!special();                           // the Daily Boss: no items, just Give Up
        itemBar.classList.toggle("only-giveup", noItems);
        // every item on one row, then the shop
        // and Give Up under it
        const row = U.el("div", { class: "cm-item-row" });
        if (!noItems) { row.appendChild(U.el("span", { class: "helper-label", text: "Items" })); itemBar.appendChild(row); }
        const boss = data.playing && data.playing.level === 5;
        for (const it of noItems ? [] : ITEMS) {
            const n = data.items[it.id] || 0;
            if (it.id === "skip" && boss) continue;
            const b = U.el("button", { type: "button", class: "cm-item", disabled: n <= 0, title: `${it.name}: ${it.desc}` },
                U.el("span", { class: "cm-item-icon", text: it.icon }), U.el("b", { text: "×" + n }));
            b.addEventListener("click", () => { b.blur(); useItem(it.id); });
            row.appendChild(b);
        }
        if (!noItems) itemBar.appendChild(U.el("button", { type: "button", class: "cm-item shop", title: "Open the shop", text: "🛒", onclick: () => openShop("items") }));
        itemBar.appendChild(U.el("button", { type: "button", class: "cm-item giveup", title: "Give up this level", text: "Give Up", onclick: e => { (e.currentTarget as any).blur(); giveUp(); } }));
    }
    // Give up: ends the level without revealing the answers.
    // Nothing is saved, so you can try it again straight away.
    async function giveUp() {
        const g = Game.state;
        if (U.view() !== "level" || !g.puzzle || g.solved || !data.playing) return;
        const boss = data.playing.level === 5;
        const ok = await U.ask({ title: boss ? "Give Up This Fight?" : "Give Up This Level?", text: boss ? "The boss wins this round. You can ask for a rematch right away." : "The level won't be cleared. You can try it again right away.", yes: "Give Up", no: "Keep Playing" });
        if (!ok || g.solved) return;
        if (boss && fight && !fight.over) { lose("surrender"); return; }
        const { world, level } = data.playing;
        Game.endLoss({ title: "Gave Up", text: "Level not cleared. Try it again whenever you like." });
        Corruption.stop();
        levelMusic();
        Sound.play("wrong");
        loseCard({ world, level, kicker: `${Worlds.byId[world].name.toUpperCase()} ${level} · GAVE UP`, title: "Maybe Next Time", note: "Items like Letter Reveal and Clear Wrong (in the shop) can help with a tough one." });
    }
    // Every corrupted world's levels (corruption.js): its boss watches and the corruption meter runs while you solve
    const riftLevel = puzzle => !!(puzzle && puzzle.mode === "campaign" && data.playing && !data.playing.special && corrupts(data.playing.world) && data.playing.level < 5);
    function riftSync(puzzle) {
        if (riftLevel(puzzle) && U.view() === "level" && !Game.state.solved && map) {
            const c = current();
            Corruption.start({ key: keyOf(c.world, c.level), seed: puzzle.seed, level: Math.max(1, LV(c.si).indexOf(c.level) + 1), par: par(puzzle.difficulty, puzzle.size),
                entries: puzzle.across.length + puzzle.down.length, onLose: corruptLose, world: c.world });
        } else Corruption.stop();
    }
    Bus.on("puzzle", ({ puzzle }) => riftSync(puzzle));
    Bus.on("resume", ({ puzzle }) => riftSync(puzzle));
    // the meter filled: the level is lost (the next try is a new puzzle from its pool)
    function corruptLose() {
        const g = Game.state;
        if (U.view() !== "level" || !g.puzzle || g.solved || !data.playing) return;
        const { world, level } = data.playing, th = Corruption.theme(world);
        Game.endLoss({ title: th.loseTitle, text: th.lossText });
        Corruption.stop();
        levelMusic();
        Sound.play("wrong");
        FX.flash(th.flash, 500, 0.35);
        loseCard({ world, level, kicker: `${Worlds.byId[world].name.toUpperCase()} ${level} · ${th.loseKicker}`, title: th.loseTitle, note: th.loseNote, art: bossSvg(world) });
    }
    // the "you lost" card with Retry / Shop / Map
    function loseCard({ world, level, kicker, title, note, art, again }: any) {
        const modal = U.el("div", { class: "results", role: "dialog", "aria-modal": "true" });
        const card = U.el("div", { class: "res-card lose-card", style: { "--boss": level === 5 ? bossOf(world).color : biome(world).node } },
            art ? U.el("div", { class: "lose-art", html: art }) : null,
            U.el("small", { class: "res-kicker", text: kicker }),
            U.el("h2", { class: "res-title", text: title }),
            U.el("p", { class: "res-note", text: note }),
            U.el("div", { class: "res-actions" },
                special() ? U.el("button", { type: "button", class: "btn primary", text: "Rematch", onclick: () => { modal.remove(); playSpecial(special(), { rematch: true }); } })
                    : U.el("button", { type: "button", class: "btn primary", text: again || (level === 5 ? "Rematch" : "Try Again"), onclick: () => { modal.remove(); play(world, level); } }),
                special() ? null : U.el("button", { type: "button", class: "btn", text: "Shop", onclick: () => openShop(level === 5 ? "abilities" : "items") }),
                U.el("button", { type: "button", class: special() ? "btn" : "btn ghost", text: special() ? "Return" : "Map", onclick: () => { modal.remove(); if (special()) backToMode(); else location.hash = "#campaign"; } })));
        modal.appendChild(card);
        document.getElementById("overlay").appendChild(modal);
        requestAnimationFrame(() => { if (!modal.classList.contains("out")) modal.classList.add("in"); });
    }
    function useItem(id) {
        const it = itemById[id];
        if (!it || U.view() !== "level" || !Game.state.puzzle || Game.state.solved || (data.items[id] || 0) <= 0) return;
        const boss = data.playing && data.playing.level === 5;
        let n = 0, text = "";
        if (id === "letter") { n = Game.revealFree("square"); text = "The right letter is in."; }
        if (id === "word") { n = Game.revealFree("word"); text = `${n} letter${n === 1 ? "" : "s"} filled in.`; }
        if (id === "clear") { n = Game.clearWrong(); text = `${n} wrong letter${n === 1 ? "" : "s"} wiped.`; }
        if (id === "lock") { n = Game.lockRight(); text = `${n} letter${n === 1 ? "" : "s"} locked in.`; }
        if (id === "pause" && fightOn() && fight.puzzle) { fight.boss.freeze = Math.max(fight.boss.freeze || 0, 10); n = 1; text = "The boss is frozen in time for 10 seconds."; }
        else if (id === "pause") { Game.stopClock(30); n = 1; text = "Your clock stops for 30 seconds."; }
        if (id === "skip") {
            if (boss) { FX.toast({ icon: it.icon, kicker: "NOT HERE", title: it.name, text: "Level Clear doesn't work on bosses.", ms: 2200 }); return; }
            skipping = true; data.items[id]--; save();
            Game.revealFree("puzzle");
            return;
        }
        if (!n) { FX.toast({ icon: it.icon, kicker: "NOTHING TO DO", title: it.name, text: id === "clear" ? "No wrong letters on the board." : id === "lock" ? "No unlocked right letters yet." : id === "word" ? "That word is already right." : "That square is already right.", ms: 2200 }); return; }
        data.items[id]--;
        Game.state.itemsUsed = (Game.state.itemsUsed || 0) + 1;
        if (fight && !fight.over) fight.itemsUsed++;
        save();
        Sound.play("sparkle");
        FX.toast({ icon: it.icon, kicker: "ITEM USED", title: it.name, text, ms: 2000 });
        drawItemBar();
    }

    // ---------------------------------------------------------------------------------------------
    // Boss fights: a pure RACE against a bot that solves its own puzzle next to
    // yours. No HP and no clock: whoever finishes their board first wins the phase. Win the last phase to win.
    //   - the race bar at the top shows who's ahead: it pushes right when you lead, left when the boss does
    //   - you and the boss use abilities on each other to slow each other down
    //   - words finished close together build a COMBO
    //   - the boss WINDS UP its attacks for a few seconds: finish a (right) word in time to BLOCK it
    //   - fall behind and the boss pushes harder; get far ahead and it gets ENRAGED: faster, and the arena turns red
    //   - each boss is faster and fights harder than the one before (Powers.threat, racePace): quicker solving,
    //     more frequent attacks, shorter wind-ups, longer effects, and late bosses chain two moves when enraged
    // The boss's moves (Powers.MOVES) each do their own thing to you; see attack() and applyMe().
    // ---------------------------------------------------------------------------------------------
    const COMBO_BASE = 15000;          // ms between words to keep a combo going on a 5x5 (comboGap: more on bigger boards)
    const comboWindow = () => (Game.state.puzzle ? comboGap(Game.state.puzzle.size) : COMBO_BASE);
    const BLOT = "✱";                // an ink blot on the boss's board (Ink Splat)
    // how long the boss takes to solve its puzzle: the level's par time times this, by difficulty...
    const BOT_PACE = { easy: 1.15, medium: 1.05, hard: 0.95, challenge: 1, expert: 0.95 };
    // ...and faster in every world (world 1: x1.15, world 15: x0.72); on top of that every
    // boss solves 15% faster than it used to. Phase-specific solve pacing is handled below.
    const BOSS_SPEEDUP = 0.77;
    // Campaign Void only: preserve the tested phase-1 pace, with the original acceleration
    // on later phases. Special fights explicitly bypass campaign world pacing.
    const phaseSolveFactor = (world, phase, specialFight = false) => BossPace.factor(world, phase, specialFight);
    // SUPERCHARGED (Supercharged Glitch): it solves in half the time, attacks far more often and with less warning,
    // but every word you finish cracks letters off its board, its targets take one click, and your abilities hit twice
    // as hard
    const SURGE = { time: 0.5, every: 0.5, windup: 0.8, first: 0.5, knock: 2 };
    const surged = world => world === "overdrive";
    // (the boss's pace is set from the par times levels had before they got 15% longer: bosses didn't change)
    const BOSS_PAR = { easy: 120, medium: 180, hard: 240, challenge: 220, expert: 270 };
    const bossPar = (d, size) => Math.round((BOSS_PAR[d] || 180) * Math.max(1, (size * size) / 25) / 10) * 10;
    const botTimeFor = (d, size, pace, phase = 1, world = null, specialFight = false) => bossPar(d, size) * (BOT_PACE[d] || 1) * (1.15 - 0.43 * Math.max(0, pace) / 14) * phaseSolveFactor(world, phase, specialFight) * BOSS_SPEEDUP;
    // Where a world's boss sits on that speed scale: a main world's place among the 15; a secret world, the place after
    // its parent's (the Rift comes after the Void), however many secret worlds you've found
    function paceOf(world) {
        if (isRemix(world)) world = REMIX.of;                       // it stands where the Arcade stood
        const sec = SECRETS.find(s => s.world === world);
        const i = full ? full.findIndex(s => s.world === (sec ? sec.parent : world)) : -1;
        return i < 0 ? 0 : i + (sec ? 1 : 0);
    }
    // the boss pushes harder when it's behind: up to +45% speed when you lead by 35% of the board
    // (in the last two phases of a long fight it presses less: the player has already come a long way)
    const CATCH_UP = (lead, phase = 1) => 1 + Math.min(phase >= 4 ? 0.27 : 0.45, Math.max(0, lead - 0.08) * 1.6);
    // the boss gets ENRAGED when you've done 2.5 times as much of your board as it has of its own (once you've done at
    // least 15%, so the first few letters don't set it off)
    const RAGE_RATIO = 2.5, RAGE_FLOOR = 0.15;
    const CALM_WORDS = 2, CALM_SECONDS = 20;
    // an enraged late boss's second, chained move never warns for less than this (phases 3-5 of a 15th-world boss would give 1.1 s, less than a word takes)
    const CHAIN_WINDUP_MIN = 1.4;
    const RAGE_COOLDOWN = 0.65;                    // an enraged boss's attack cooldown: 35% shorter
    // the time between attacks in each phase, against phase 1 (the Void's 5th phase: about 8 s, 5.5 s enraged)
    const PHASE_PACE = [1, 1, 0.86, 0.74, 0.64, 0.56];
    // timers on the boss (seconds left), and what the status line calls them
    const BOSS_TIMERS = { freeze: "❄️ Frozen", slow: "🍬 Sticky", blind: "🥧 Can't see", stutter: "🤧 Sneezing", hypno: "🤹 Hypnotized", crash: "🍡 Sugar crash",
        bubble: "🫧 Bubbled", dig: "🍂 Digging", quick: "⏳ Sinking", sand: "🏜️ Sandstorm", lava: "🌋 Lava floor", reverse: "⏪ Reversed", worm: "🌀 Wormhole", ghost: "🖊️ Ghost writer",
        haste: "🛩️ Hasted", snowed: "🌨️ Snowed in" };
    // timers on your side (good ones)
    const MY_BUFFS = { tide: "🗺️ Wrong letters marked", blizzard: "🌨️ Blizzard: keep typing right", sun: "🌱 Words grow letters", tailwind: "🪁 Letters held", lucky: "🌈 Combo locked", fireup: "🔥 Wrong letters burn", hot: "🔥 Words stun", overclock: "⚡ Overclock",
        cache: "🌰 Acorn cache", hibernate: "💤 Asleep: no mistakes!", conch: "🐚 Conch call", sandclock: "⏳ Sand clock", core: "🌋 Magma core", embers: "🔥 Ember trail", backlash: "⚡ Backlash armed", critical: "🎯 Critical hits",
        armor: "🧊 Frost armor", firewall: "🧱 Firewall", silver: "☁️ Silver lining", calm: "🤫 Boss calmed", chorus: "🎶 Angel chorus" };
    // what each boss move does to you, for the status chips
    const ME_TEXT = { autocorrect: "🔧 Autocorrect", lasers: "🎯 Laser grid", captcha: "🔍 Captcha", powerdrain: "🔋 Keep typing", gaze: "👀 It's watching", wildfire: "🔥 Wildfire", eggs: "🪨 Wyrm eggs",
        splinter: "🌿 Backspace takes the word", nibble: "🐿️ Vowels nibbled", undertow: "🌊 One direction dragged under", trident: "🔱 Trident stuck", breath: "🫧 Holding your breath", tsunami: "🌊 Tsunami coming", stormeye: "🌀 Eye of the storm", clam: "🦪 Giant clam", siren: "🎵 Siren song", maelstrom: "🌀 Maelstrom",
        remote: "🖱️ Remote cursor", keyswap: "⌨️ Keys swapped", sweep: "🦠 Virus scan", download: "📥 Downloading", reels: "🎰 Reels spinning", frags: "🧩 Shards loose", quicksand: "🟤 Letters sink", hourglass: "🕰️ Finish a word!", wraps: "📜 Clues wrapped", fuse: "🔥 Fuse lit", thieves: "🐿️ Squirrels have your letters", cluster: "💣 Live acorns", lavacols: "🌋 Lava in your columns", pinecones: "🌲 Prickly squares", sentry: "🐿️ Mistakes feed it",
        rootbind: "🌳 Rooted to your word", sinkhole: "🕳️ Sinkhole", tornado: "🌪️ Tornado loose", tremor: "〰️ It's listening", excavate: "🔍 Letters buried", scales: "🏛️ Being weighed",
        heatrise: "♨️ Rising heat", boulder: "🪨 Boulders", prism: "💎 Prism up", heart: "❤️ Heart beating", crumple: "🗞️ Board crumpled", petals: "🌸 Clues buried", hoot: "🦉 Clues jumbled", sour: "🍋 Letters invisible", sticky: "🍯 Sticky cursor",
        ink: "🦑 Board blurred", whirl: "🌀 Board spinning", freeze: "🥶 Can't type", whiteout: "🌨️ Snowed in", downpour: "🌧️ Letters running", gale: "🌪️ Cursor blown",
        twister: "🌀 Twister loose", riddle: "🐪 Clues backwards", sandblast: "🏜️ Sandy keys", mirror: "🪞 Mirrored", confetti: "🎉 Confetti",
        quiz: "🦉 Hoot quiz", peck: "🪵 Woodpecker", fireflies: "✨ Fireflies", barrage: "🦉 Owl barrage", trellis: "🌹 Rose trellis", fig: "🌱 Roots climbing", erasers: "🧽 Eraser rain", underline: "🖊️ Underlined in red", chase: "🧽 Eraser loose", creases: "🗞️ Creased board", blotter: "🖋️ Ink spreading", circles: "🖊️ Words circled", appeal: "🖍️ Appeal the marks", hedge: "🌹 Thorn hedge", brush: "🌸 Petals on the clues", aphids: "🐛 Aphids", vine: "🌱 Creeping vine", weeds: "🌿 Weeds on your abilities", jumble: "🦉 A clue is jumbled", pinball: "🌰 Acorns bouncing", lantern: "🌑 Night falls", swoop: "🪶 Talons", raid: "🐿️ Thief loose", splat: "🍋 Goo on your board", honey: "🍯 Honey pools", gumdrops: "🍭 Gumdrop rain", bloat: "🫧 Bubble swelling", butter: "🧈 Butter slide", tentacle: "🦑 A tentacle has your word", plughole: "🌀 Whirlpool draining", crabs: "🐚 Crabs pinching", current: "↩️ Current dragging a row", crush: "🐙 Crushing depth", cubes: "🧊 Frozen squares", drifts: "🌨️ Snowdrifts", icicles: "🏔️ Icicles", cold: "🧤 Cold hands", plates: "❄️ Ice plates", acornhaul: "🌰 Acorns on the move", walnuts: "🥜 Shells shuffling", tuner: "📺 Static on the screen",
        static: "📺 Static", haunting: "👻 Haunted word", banshee: "🌫️ Banshee", gravity: "🪐 Heavy keys", flare: "☀️ Blinded",
        inkblot: "🖋️ Ink blot", nobackspace: "🖊️ No Backspace", drain: "🥀 Board wilted", fakecheck: "🖍️ Red pen lies", minion: "🐛 Aphid! Click it", seal: "🌿 Abilities sealed",
        darkcreep: "🌑 Nightfall", jitter: "🍭 Shaking", fumble: "🧈 Butterfingers", tidal: "🌊 Washed away", backwards: "↩️ Riptide", shrink: "🐙 Squeezed",
        avalanche: "🏔️ Avalanche", slowmo: "🧤 Numb fingers", shatter: "🧊 Cracked board", halffog: "🌊 Flooded", quake: "🌩️ Letters falling", upside: "✈️ Upside down",
        flicker: "☁️ Cloud cover", mirageclue: "🌅 Clue bar lies", clueswap: "🥜 Clues shuffled", taunt: "🎩 Stuck on its word", comboban: "💢 No combos", echo: "🔁 Echo",
        mask: "🔣 Corrupted letters", graveyard: "💀 Gravestones", books: "📚 Flying books", scraps: "📜 Torn clues",
        rod: "⚡ Lightning rod", hail: "🧊 Hailstorm",
        vane: "🌀 Twister loose", barrel: "✈️ Board rolled over", clouds: "☁️ Cloud cover", drones: "🛩️ Drones hunting",
        enigma: "🐪 Letters sealed", scarabs: "🏜️ Scarabs", twin: "🪞 Clues lying", sandwall: "🧱 Sand wall", stinger: "🦂 Scorpion",
        carousel: "🎪 Row on the carousel", balloons: "🎈 Balloons", shells: "🎩 Cups shuffling",
        deadpix: "▦ Dead pixels", idle: "💢 Idle penalty", beat: "🎵 Beat gate",
        lavabomb: "🌋 Lava bomb",
        flareburst: "☀️ Flare burst", orbit: "🌀 Orbit catch",
        vowels: "🕳️ No vowels", wings: "🌑 Wings closing", holylight: "💫 Blinding light", scripture: "📜 Clues stolen", tithe: "🪙 Tithe of light",
        decree: "⚜️ A letter forbidden", ascend: "🕊️ Letters rising", penance: "⛓️ Penance" };

    let fight = null, lastKeyAt = 0;
    const panel = U.el("aside", { class: "boss-panel", hidden: true, "aria-label": "The boss" });
    document.getElementById("puzzle").appendChild(panel);
    // your abilities sit right under your board (keys 1-3), not in the boss's panel
    const abDock = U.el("div", { class: "bp-abilities", hidden: true, role: "group", "aria-label": "Your abilities" }, U.el("small", { text: "Your Moves" }), U.el("div", { class: "bp-ab-row" }));
    document.querySelector(".board-wrap").after(abDock);
    // The race bar: at the top, the level's friend on the left and the boss on the right. The
    // middle is pushed right when you're ahead and left when the boss is (how far = how much more of the board).
    const raceEl = U.el("div", { class: "race-bar", hidden: true, role: "img", "aria-label": "Who's ahead in the race",
        html: `<div class="rb-side rb-me"><canvas class="rb-face" width="112" height="112"></canvas><div class="rb-who"><small>YOU</small><b class="rb-pct">0%</b></div></div>
            <div class="rb-track"><div class="rb-fill-me"></div><div class="rb-fill-boss"></div><div class="rb-ticks"></div><div class="rb-knot"><i></i></div><div class="rb-lead"></div><div class="rb-phase"></div></div>
            <div class="rb-side rb-boss"><div class="rb-who"><small>BOSS</small><b class="rb-pct">0%</b></div><div class="rb-face rb-boss-face"></div></div>` });
    document.getElementById("puzzle").before(raceEl);
    let raceShown = -1, raceFaceFor = "";
    // Write to the page only when something changed: the fight redraws ten times a second, and every write (even of
    // the same value) makes the browser redo styles and layout for the part of the page it touches
    const setText = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    const setVar = (el, k, v) => { if (!el) return; const c = el._vars || (el._vars = {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } };
    function drawRace() {
        const f = fight;
        if (!f || raceEl.hidden) return;
        const me = myPct(), boss = bossPct(), lead = me - boss;
        // the knot: 50% when level, pushed most of the way to the boss's end when you're a whole board ahead
        const x = 50 + Math.max(-1, Math.min(1, lead)) * 44;
        setVar(raceEl, "--x", x.toFixed(1) + "%");
        setText(raceEl.querySelector(".rb-me .rb-pct"), Math.round(me * 100) + "%");
        setText(raceEl.querySelector(".rb-boss .rb-pct"), Math.round(boss * 100) + "%");
        const k = Math.round(lead * 100);
        const text = Math.abs(k) < 3 ? "Neck and Neck" : k > 0 ? `You're Ahead by ${k}%` : `${bossOf(f.world).name} Is Ahead by ${-k}%`;
        const leadEl = raceEl.querySelector(".rb-lead");
        if (leadEl.textContent !== text) { leadEl.textContent = text; raceEl.setAttribute("aria-label", `Race: you ${Math.round(me * 100)}%, the boss ${Math.round(boss * 100)}%. ${text}`); }
        raceEl.classList.toggle("ahead", k >= 3);
        raceEl.classList.toggle("behind", k <= -3);
        raceEl.classList.toggle("danger", !!f.close);
        raceEl.classList.toggle("enraged", f.enraged);
        const ph = f.phases > 1 ? (f.phase === f.phases && f.phases > 2 ? `FINAL PHASE · ${f.phase}/${f.phases}` : `PHASE ${f.phase}/${f.phases}`) + phasePips(f) : "";
        const phEl = raceEl.querySelector(".rb-phase");
        if (phEl.textContent !== ph) phEl.textContent = ph;
        // the friend's face: happy when you're ahead, worried when you're behind (redrawn only when that changes)
        const mood = k >= 3 ? "happy" : k <= -10 ? "sad" : "idle";
        if (raceFaceFor !== f.world + mood) {
            raceFaceFor = f.world + mood;
            const w = Worlds.byId[f.world], cv = raceEl.querySelector("canvas.rb-face"), g = cv.getContext("2d");
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cv.width, cv.height);
            g.setTransform(cv.width / 160, 0, 0, cv.height / 160, 0, 0);
            if (w && w.mascot) { try { w.mascot.draw(g, { t: 0.4, blink: 0, mood, talk: 0, excite: mood === "happy" ? 0.6 : 0, hop: 0, look: 0.4 }); } catch (err) { console.error(err); } }
            raceEl.querySelector(".rb-me small").textContent = w && w.mascot ? `YOU & ${w.mascot.name}` : "YOU";
        }
        if (raceShown !== f.phase + f.world) {
            raceShown = f.phase + f.world;
            raceEl.querySelector(".rb-boss-face").innerHTML = bossSvg(f.world);
            raceEl.style.setProperty("--boss", bossOf(f.world).color);
        }
    }
    // squares in words you've got completely right (Downpour leaves those alone)
    function doneCells() {
        const g = Game.state, out = new Set<any>();
        for (const e of [...g.puzzle.across, ...g.puzzle.down]) {
            const cells = Game.cellsOf(e);
            if (cells.every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])) cells.forEach(([r, c]) => out.add(r + "," + c));
        }
        return out;
    }
    const meStatus = U.el("div", { class: "me-status", "aria-live": "polite" });
    document.querySelector(".hud-row").after(meStatus);
    const warnEl = U.el("div", { class: "me-warn", hidden: true, "aria-live": "polite" });
    // a notice ("It Hit You", "Enraged"...) closes when clicked or tapped; an incoming attack's warning doesn't
    warnEl.addEventListener("pointerdown", e => {
        if (!warnEl.classList.contains("can-close") || !fight || fight.pending) return;
        e.stopPropagation();
        if (note && performance.now() - note.at < note.ms) note = null; else fight.closeDismissed = true;       // a click puts away whatever it says
        drawWarn();
    });
    raceEl.querySelector(".rb-track").appendChild(warnEl);           // right under the race bar's "who's ahead" label
    document.body.appendChild(U.el("div", { class: "close-edge", "aria-hidden": "true" }));   // red edges when the boss is almost done (.boss-close)
    const flareEl = U.el("div", { class: "fx-flare-screen", "aria-hidden": "true" });
    document.body.appendChild(flareEl);
    const isBossLevel = puzzle => !!(puzzle && puzzle.mode === "campaign" && data.playing && data.playing.level === 5);
    const fightOn = () => !!(fight && !fight.over && U.view() === "level" && isBossLevel(Game.state.puzzle) && !Game.state.solved);
    const boardArea = () => document.querySelector(".board-area");
    const portraitEl = () => panel.querySelector(".bp-portrait");
    const bossBoardEl = () => panel.querySelector(".bp-board-wrap");

    async function startFight(fresh) {
        const key = data.playing.special ? "sp-" + data.playing.sid : keyOf(data.playing.world, data.playing.level);
        if (!fresh && fight && fight.key === key) { resumeFight(); return; }
        await fetchMap().catch(() => null);
        const c = current(), d = c && c.difficulty ? c.difficulty : "medium";
        let th = Powers.threat(c ? c.si : 0, MAIN);
        const cannon = surged(data.playing.world);
        if (cannon) th = { ...th, every: th.every * SURGE.every, windup: th.windup * SURGE.windup, first: th.first * SURGE.first };
        const botTime = botTimeFor(d, c ? c.size : 5, c ? paceOf(c.world) : 0, 1, c ? c.world : data.playing.world, !!special()) * (cannon ? SURGE.time : 1);
        panel.classList.remove("ko");                    // the last boss you beat stays down; this one starts fresh
        fight = { key, id: Date.now(), world: data.playing.world, th, puzzle: null, letters: null, queue: [], word: null, acc: 0,
            botTime, si: c ? c.si : 0, closest: 0, lead: 0, drips: [], done: [], boss: {}, me: {}, buff: {}, nextMove: th.first, moveIdx: 0, over: false, rate: 1, used: 0,
            combo: 0, bestCombo: 0, lastWordAt: -1e9, pending: null, windup: 0, windupMax: 1, enraged: false, intro: false, phase: 1, phases: special() ? 1 : 1 + laterPhases(c && map ? map[c.si] : null).length, next: {}, switching: false,
            log: [], myLog: [], hits: 0, blocks: 0, itemsUsed: 0, kinds: new Set<any>(), extraLife: false, lifeUsed: false, thorns: null, snow: null,
            uses: special() ? Object.fromEntries(ABILITIES.filter(a => a.world === data.playing.world).map(a => [a.id, DAILY_USES])) : null };
        if (special() === "daily") {
            // a fight left without an ending (the page reloaded in the middle of it) is an attempt lost, like giving up
            data.specials = data.specials || {};
            if (data.specials[liveKey()]) data.specials[triesKey()] = dailyTries() + 1;
            data.specials[liveKey()] = true;
            save();
        }
        const kept = special() && fresh !== false ? applyCarry() : 0;
        if (liveUlt) { liveUlt.stop(); liveUlt = null; }
        const mine = fight;                               // you can leave, or start another fight, while this one loads
        drawPanel(true);
        try {
            if (!bossFetch || bossFetch.world !== data.playing.world || bossFetch.v !== (special() ? "sp" + data.playing.sid : tryOf(data.playing.world, 5))) prefetchBoss(data.playing.world);
            const pre = bossFetch;
            waiting(true);                                    // cover the board until the boss is ready
            const p = await pre.board;
            if (fight !== mine) return;
            waiting(false);
            setBossPuzzle(p, p.seed);
            drawPanel(true);
            // the later phases' puzzles, fetched now so each is ready when the one before is solved
            const myFight = fight, world = data.playing.world;
            fight.fetches = pre.phases;
            for (const [k, pr] of Object.entries<any>(pre.phases)) {
                pr.then(pz => { if (fight === myFight) myFight.next[k] = Object.assign(pz, { mode: "campaign", world, level: 5, phase: +k }); }).catch(() => null);
            }
            Sound.preload(Powers.ALL_SAMPLES);
            const resume = fresh !== false && !special() && U.view() === "level" && !Game.state.solved ? await resumePhase(mine, pre) : null;
            if (fight !== mine) return;
            if (resume) {
                Sound.music(bossSong(mine.world, mine.phase), { v: 0.4, fade: 0.6 });
                speak(`Round ${mine.phase} again!`, 3000);
                notice("⚑", `Checkpoint · Phase ${mine.phase}`, resume.kept ? (resume.kept === 1 ? "1 right word kept" : `${resume.kept} right words kept`) : "", "info", 4200);
            }
            else if (fresh !== false && U.view() === "level" && !Game.state.solved) {
                fight.intro = true;
                // each boss has its own song: it starts with the song's own intro, then loops its fight section (audio/CREDITS.txt)
                Sound.music(bossSong(fight.world, 1), { v: 0.4, fade: 0.3 });
                if (fight.phases > 1) setTimeout(() => fight && Sound.preloadMusic(bossSong(fight.world, 2)), 9000);    // phase 2's song, ready in time
                await FX.cinematic(cc => Bosses.intro(cc, mine.world, { until: lead => Sound.buildDone(12000, lead) }));
                mine.intro = false;
                if (fight !== mine) return;
                speak(bossOf(mine.world).taunt);
                if (surged(mine.world)) notice("💥", "Supercharged", "Your words crack its board", "info", 4000);
                if (kept) notice("🔒", kept === 1 ? "1 Word Kept" : `${kept} Words Kept`, "", "good", 3200);
            }
            else if (fight && fightOn()) Sound.music(bossSong(fight.world, fight.phase), { v: 0.4, fade: 1.2, fromLoop: true });
            if (fight === mine) loadUltimate(mine);      // after the intro: loading it must not stutter the music's scene
            // the arena stirs from the first phase; the Daily Boss's, which only has one, starts wilder
            if (fight && fight.key === key && !fight.chaos) setChaos(special() ? 1 : CHAOS_OPENING);
        } catch (err) {
            if (fight !== mine) return;
            const d = U.describe(err);
            waiting(false, d.title + ". " + d.text, () => {
                // a failed load isn't a lost attempt: take back the "fight begun" mark before trying again
                if (special() === "daily" && data.specials) { delete data.specials[liveKey()]; save(); }
                startFight(true);
            });
            const l = panel.querySelector(".bp-loading");
            if (l) l.textContent = d.title + ". " + d.text;
        }
    }
    // the phases as dots after the label (done, now, to come); a fight restarted at a checkpoint says so
    const phasePips = f => f.phases < 3 ? (f.restarted === f.phase ? " · ⚑ CHECKPOINT" : "") : "  " + Array.from({ length: f.phases }, (_, i) => (i + 1 < f.phase ? "●" : i + 1 === f.phase ? "◉" : "○")).join("") + (f.restarted === f.phase ? " · ⚑ CHECKPOINT" : "");
    // A boss lost or given up in a later phase starts again at that phase (see phase-restart.ts): that phase's board, the right
    // words you finished kept, the boss's board and meter empty.
    // Standard saves a boss's phase the moment it begins and again with every right word, so leaving in any way (back, Home,
    // Give Up, a reload, closing the tab) carries on at that phase; a win clears it, Hardcore and the Daily Boss keep none
    function keepCheckpoint(f) {
        if (!f || f.over || !savesPhases(modeNow()) || !Game.state.puzzle) return;
        const cp = restartAfter({ key: f.key, phase: f.phase, phases: f.phases, special: !!special(), credited: f.credited }, Game.state.puzzle.seed);
        if (!cp) return;
        checkpoints()[f.key] = cp;
        save();
    }
    async function resumePhase(f, pre) {
        const r = restartFor(checkpointOf(f.key), f.key, f.phases);
        if (!r) return null;
        delete checkpoints()[f.key]; save();
        const k = r.phase;
        const [prev, pz] = await Promise.all([k === 2 ? Game.state.puzzle : pre.phases[k - 1], pre.phases[k]]).catch(() => [null, null]) as any[];
        if (fight !== f || !prev || !pz) return null;          // (the boards couldn't be had: the whole fight, as before)
        Game.startPhase(Object.assign(pz, { mode: "campaign", world: f.world, level: 5, phase: k }));
        enterPhase(f, k, prev, 1);
        f.restarted = k;
        const kept = applyCarry({ seed: r.seed, words: r.words });
        keepCheckpoint(f);
        return { kept };
    }
    // ---- "The Boss Is Using the Page" (src/ultimate): on a first meeting, or on a replay with its switch on, the boss
    // can use its page of the Everbook. Without that, f.ult stays unset and none of this touches the fight.
    let liveUlt = null;
    const ultimateOn = world => !!(data.ultReplay && data.ultReplay[world]);
    function loadUltimate(f) {
        // (a test comparing screens sets this before the page loads, to fight with no ultimate at all)
        if ((window as { __noUltimates?: boolean }).__noUltimates) return;
        if (typeof Ultimates === "undefined" || !Ultimates.possible({ world: f.world, special: !!special(), beaten: beaten(f.world), replayOn: ultimateOn(f.world) })) return;
        U.need("ultimate").then(() => {
            if (fight !== f || f.over) return;
            f.ult = liveUlt = UltimateKit.create(ultimateHost(f), bossSvg(f.world));
        }).catch(() => null);
    }
    const ultimateHost = f => ({
        world: f.world,
        get size() { return Game.state.puzzle.size; },
        solution: () => Game.state.puzzle.solution,
        letters: () => Game.state.letters,
        words: () => [...Game.state.puzzle.across, ...Game.state.puzzle.down].map(e => ({ id: e.direction + e.number, cells: Game.cellsOf(e) })),
        locked: (r, c) => Game.isLocked(r, c),
        set: list => { if (list.length) Game.setLetters(list); },
        cell: (r, c) => Game.cellEl(r, c),
        clue: id => { for (const [e, li] of Game.state.clueItems) if (e.direction + e.number === id) return li; return null; },
        clueBar: () => document.getElementById("clue-bar"),
        current: () => { const e = currentMyEntry(); return e ? e.direction + e.number : null; },
        cursor: () => [Game.state.row, Game.state.col],
        bossGain: n => { bossGain(n); drawFight(); },
        bossLose: n => { bossLose(n); drawFight(); },
        say: text => speak(text),
        notice: (icon, title, sub, tone) => notice(icon, title, sub, tone, 3200),
        hold: on => Game.holdClock(on),
        tore: () => Achievements.announce(Achievements.campaign({ toreAPage: true, ultStopped: true })),
        landed: times => Achievements.announce(Achievements.campaign({ ultHit: true, ultTwice: times >= 2, ultThree: times >= 3 }))
    });
    Bus.on("type", ({ row, col, letter }) => { if (fightOn() && fight.ult) fight.ult.typed(row, col, letter); });
    // Backspace takes the letter under the cursor, or if that square is empty, the one before it
    function ultimateKeeps(f) {
        const g = Game.state;
        if (!f.ult) return false;
        if (g.letters[g.row][g.col]) return f.ult.blocks(g.row, g.col);
        const e = currentMyEntry();
        if (!e) return false;
        const cells = Game.cellsOf(e), i = cells.findIndex(([r, c]) => r === g.row && c === g.col);
        return i > 0 && f.ult.blocks(cells[i - 1][0], cells[i - 1][1]);
    }
    // Back to a fight that's still going (you left for another screen and came back): leaving took down the panel, the
    // arena's chaos, the rage and the music, so put them all back
    function resumeFight() {
        const f = fight;
        if (!f) return;
        drawPanel(true);                                         // the panel, its board and your abilities
        if (!f.puzzle && !f.over) waiting(true);                 // its board is still on the way: cover yours again
        if (f.phase > 1) Bosses.arena(f.world, f.id).classList.add("phase2");
        if (f.chaos) Bosses.chaos(f.world, f.chaos);
        if (f.enraged) setEnraged(true);
        if (f.ult) { liveUlt = f.ult; f.ult.show(); }
        if (fightOn() && !f.intro && !f.switching) Sound.music(bossSong(f.world, f.phase), { v: 0.4, fade: 1.2, fromLoop: true });
        drawItemBar();
    }
    // how wild the arena is (chaos.js); remembered so a resumed fight gets it back
    const CHAOS_OPENING = 0.4, CHAOS_SURGE = 0.8, CHAOS_MAX = 4.5;
    // the last three worlds' arenas reach this level by their last phase, bigger steps than one a phase
    const CHAOS_FINALE = { robot: 2, volcano: 2, space: 4 };
    // the boss is nearly done: the arena surges, once in each phase
    function surgeChaos() {
        const f = fight;
        if (!f || f.surged === f.phase) return;
        f.surged = f.phase;
        setChaos(Math.min(CHAOS_MAX, (f.chaos || CHAOS_OPENING) + (special() ? 1 : CHAOS_SURGE)));
    }
    function setChaos(level) {
        if (!fight) return;
        fight.chaos = level;
        Bosses.chaos(fight.world, level);
    }
    // While the boss's puzzle is still coming: a cover over your board, no typing, and your clock waits
    const waitEl = U.el("div", { class: "boss-wait", hidden: true, html: `<span class="spinner" aria-hidden="true"></span><b>The boss is preparing its puzzle…</b><small>The fight starts as soon as it's ready.</small>` });
    document.querySelector(".board-wrap").appendChild(waitEl);
    function waiting(on, error?, retry?) {
        waitEl.hidden = !on && !error;
        waitEl.classList.toggle("error", !!error);
        waitEl.querySelectorAll(".cm-wait-actions").forEach(n => n.remove());
        if (error && retry) {
            // an error always gets a way out: try the puzzle again, or go back
            waitEl.append(U.el("div", { class: "cm-wait-actions" },
                U.el("button", { type: "button", class: "btn", text: "Try Again", onclick: () => { waiting(true); retry(); } }),
                U.el("button", { type: "button", class: "btn", text: special() ? "Back" : "Back to the Map", onclick: () => { waiting(false); backToMode(); } })));
        }
        if (error) waitEl.querySelector("b").textContent = error;
        else waitEl.querySelector("b").textContent = "The boss is preparing its puzzle…";
        Game.holdClock(on);
    }
    // the boss's board: a fresh copy of a puzzle, its words in a random order
    function setBossPuzzle(p, seed) {
        const f = fight;
        f.puzzle = p;
        f.letters = p.solution.map(row => Array.from(row, ch => (ch === "." ? "." : "")));
        f.letterCount = p.solution.join("").replace(/\./g, "").length;
        const r2 = U.rng(seed);
        f.queue = [...p.across, ...p.down].map(e => ({ e, k: r2() })).sort((a, b) => a.k - b.k).map(x => x.e);
        f.done = [];
        f.word = null;
        f.acc = 0;
        f.log = [];
    }
    function showPanel() {
        panel.hidden = false;
        root.classList.toggle("special-boss", !!special());                 // the Daily Boss keeps Check and Reveal
        raceEl.hidden = false;
        abDock.hidden = false;
        raceShown = -1;
        raceFaceFor = "";
        document.getElementById("puzzle").classList.add("boss-mode");
        root.classList.add("in-boss");
        CoverArt.use(document.getElementById("puzzle"));
        syncHelp();
        if (data.playing) Bosses.arena(data.playing.world, fight ? fight.id : data.playing.world);
    }
    function hidePanel() {
        panel.hidden = true;
        panel.classList.remove("ko");
        raceEl.hidden = true;
        abDock.hidden = true;
        if (!waitEl.hidden) waiting(false);
        meStatus.innerHTML = "";
        document.querySelectorAll(".bh-combo").forEach(el => el.remove());
        clearWarn();
        document.getElementById("puzzle").classList.remove("boss-mode");
        root.classList.remove("in-boss", "boss-enraged", "special-boss", "boss-close");
        note = null;
        Bosses.enrage(false);
        clearMe();
    }

    function drawPanel(full) {
        if (!fight) return;
        showPanel();
        const b = bossOf(fight.world);
        panel.style.setProperty("--boss", b.color);
        if (full) {
            panel.innerHTML = `
                <div class="bp-stage"><div class="bp-portrait">${bossSvg(fight.world)}</div><div class="bp-speech" hidden></div><div class="bp-windup" hidden><i></i><span></span></div></div>
                <div class="bp-who"><small>BOSS · ${U.esc(Worlds.byId[fight.world].name.toUpperCase())} · ${"💀".repeat(fight.th.stars)}</small><b></b><div class="bp-status"></div></div>
                <div class="bp-bar bp-race" title="The boss's progress on its own board"><i></i><span></span></div>
                <div class="bp-volume" title="Boss Music (also in Settings)"><button type="button" class="bp-vol-mute" aria-label="Boss music on or off"></button><input type="range" min="0" max="100" step="1" aria-label="Boss music volume"><output></output></div>
                <div class="bp-board-wrap"><div class="bp-board"></div><div class="bp-fog" aria-hidden="true"></div><p class="bp-loading">The boss is getting ready…</p></div>`;
            // (the boss's clues aren't shown, or even written, so its board costs nothing)
            panel.querySelector(".bp-who b").textContent = b.name;
            if (fight.phase >= 2) panel.querySelector(".bp-who b").appendChild(U.el("span", { class: "bp-phase", text: fight.phase === fight.phases && fight.phases > 2 ? "FINAL PHASE" : "PHASE " + fight.phase }));
            panel.classList.toggle("phase2", fight.phase >= 2);
            drawAbilityBar();
            wireVolume();
            if (fight.puzzle) {
                const p = fight.puzzle, board = panel.querySelector(".bp-board");
                panel.querySelector(".bp-loading").remove();
                board.style.setProperty("--size", p.size);
                fight.cells = p.solution.map((row, r) => Array.from(row, (ch, c) => {
                    const cell = U.el("div", { class: "bp-cell" + (ch === "." ? " block" : "") });
                    if (ch !== "." && p.numbers[r][c]) cell.appendChild(U.el("span", { class: "bp-num", text: p.numbers[r][c] }));
                    cell.appendChild(U.el("span", { class: "bp-ltr" }));
                    board.appendChild(cell);
                    return cell;
                }));
                fight.items = new Map<any, any>();
                for (const [list, entries] of [[".bp-across", p.across], [".bp-down", p.down]]) {
                    const ol = panel.querySelector(list);
                    if (!ol) continue;
                    for (const e of entries) {
                        const li = U.el("li", {}, U.el("b", { text: e.number }), U.el("span", { text: e.clue }));
                        ol.appendChild(li);
                        fight.items.set(e, li);
                    }
                }
            }
        }
        drawFight();
    }
    // When the boss blocks your abilities or items, the buttons say so for as long as it lasts:
    // Weed Wrap seals your abilities, its Umbrella bounces your next one
    function drawBlocks() {
        const f = fight;
        if (!f) return;
        const ward = !!f.boss.ward;
        const sealed = f.me.seal > 0;
        const mark = (btn, kind, text?) => {
            let m = btn.querySelector(".ab-block");
            if (!kind) { if (m) m.remove(); btn.classList.remove("blocked", "warded"); return; }
            if (!m) { m = U.el("span", { class: "ab-block", "aria-hidden": "true" }, U.el("b"), U.el("small")); btn.appendChild(m); }
            m.className = "ab-block " + kind;
            btn.classList.toggle("blocked", kind !== "ward");
            btn.classList.toggle("warded", kind === "ward");
            const [t1, t2] = text;
            if (m.firstChild.textContent !== t1) m.firstChild.textContent = t1;
            if (m.lastChild.textContent !== t2) m.lastChild.textContent = t2;
        };
        abDock.querySelectorAll(".bp-ab").forEach(btn => mark(btn, null));
        const box = abDock, row = abDock.querySelector(".bp-ab-row");
        if (box && row) {
            cover(row, sealed, "seal", "ABILITIES SEALED", sealed ? Math.ceil(f.me.seal) + `s · click ${7 - ((f.taps && f.taps.seal) || 0)}× to tear the weeds off` : "");
        }
    }
    // The boss's Umbrella: a real one that swings open in front of it and stays up until it has turned an ability away
    const BROLLY = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 52 V98 Q60 112 48 110" stroke="#2b2233" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M8 56 Q60 -14 112 56 Q99 48 86 56 Q73 46 60 56 Q47 46 34 56 Q21 48 8 56Z" fill="#ff5c6c" stroke="#2b2233" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M60 56 Q34 30 34 56 M60 56 Q86 30 86 56" fill="none" stroke="#2b2233" stroke-width="3"/><path d="M60 14 V4" stroke="#2b2233" stroke-width="5" stroke-linecap="round"/></svg>';
    function drawUmbrella(on) {
        const host = portraitEl();
        if (!host) return;
        let u = host.querySelector(".ward-brolly");
        if (!on) { if (u) u.remove(); return; }
        if (u) return;
        u = U.el("div", { class: "ward-brolly", "aria-hidden": "true", html: BROLLY });
        host.appendChild(u);
    }
    // an ability turned away: it flies back off the umbrella with a splash
    function bounceOff(a) {
        const host = portraitEl(), u = host && host.querySelector(".ward-brolly");
        if (!u) return;
        U.restart(u, "bounce");
        const r = u.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.3, from = U.center(boardArea());
        FX.burst({ x, y, n: 22, shape: "dot", colors: ["#bfe0ff", "#ffffff", "#8fc4ff"], speed: [120, 320], gravity: 700, life: [0.4, 0.8], size: [2, 5] });
        const orb = U.el("div", { class: "ward-orb", text: a.icon });
        orb.style.left = x + "px"; orb.style.top = y + "px";
        orb.style.setProperty("--dx", (from.x - x) * 0.6 + "px"); orb.style.setProperty("--dy", -(r.height * 0.9) + "px");
        document.body.appendChild(orb);
        setTimeout(() => orb.remove(), 900);
    }
    // a cover over a whole row of buttons, so they can't be seen or used while the boss blocks them
    function cover(row, on, kind, title, text) {
        let c = row.querySelector(":scope > .ab-cover");
        if (!on) { if (c) c.remove(); row.classList.remove("covered"); return; }
        if (!c) { c = U.el("div", { class: "ab-cover " + kind, "aria-live": "polite" }, U.el("b", { text: title }), U.el("small")); row.appendChild(c); }
        row.classList.add("covered");
        if (c.lastChild.textContent !== text) c.lastChild.textContent = text;
    }
    function drawAbilityBar() {
        const row = abDock.querySelector(".bp-ab-row");
        if (!row || !fight) return;
        row.innerHTML = "";
        const ids = loadout(fight.world);
        if (!ids.length) row.appendChild(U.el("p", { class: "bp-ab-none", text: "No abilities yet. Clear a world's Level 1 to unlock its first one." }));
        ids.forEach((id, i) => {
            const a = abilityById[id], open = abilityOpen(a), n = open ? usesOf(id) : 0;
            const btn = U.el("button", { type: "button", class: "bp-ab" + (open ? "" : " locked"), disabled: n <= 0, title: open ? `${a.name}: ${a.desc} (key ${i + 1})` : `${a.name}. Unlock: ${unlockText(a)}`, style: { "--c": a.fx.color } },
                U.el("span", { class: "bp-ab-icon", text: open ? a.icon : "🔒" }), U.el("b", { text: a.name }), U.el("small", { text: open ? `×${n} · key ${i + 1}` : "locked" }));
            btn.addEventListener("click", () => { btn.blur(); useAbility(id); });
            row.appendChild(btn);
        });

    }
    const real = (r, c) => { const ch = fight.letters[r][c]; return !!ch && ch !== "." && ch !== BLOT; };
    // A music slider right in the game: Boss Music in a boss fight, Level Music by the timer in a level. The same settings as in Settings > Sound; 1% steps, no
    // mouse wheel. The button mutes that music (the slider goes to 0) and brings it back to
    // where it was.
    const lastMusic = {};
    const musicPct = key => Math.round(U.clamp(Settings.get(key) ?? 1, 0, 1) * 100);
    const musicIcon = (on, v) => (!on || v === 0 ? "🔇" : v < 35 ? "🔈" : v < 70 ? "🔉" : "🔊");
    function setMusic(key, v) {
        v = U.clamp(Math.round(v), 0, 100);
        if (v > 0) lastMusic[key] = v;
        Settings.set(key, v / 100);
        if (v > 0 && !Settings.get("sound")) Settings.set("sound", true);              // turning it up unmutes
    }
    function toggleMusic(key) {
        const on = Settings.get("sound") && musicPct(key) > 0;
        if (on) { lastMusic[key] = musicPct(key); setMusic(key, 0); }
        else setMusic(key, lastMusic[key] || 80);
    }
    function drawVolume() {
        const box = panel.querySelector(".bp-volume");
        if (!box) return;
        const v = musicPct("bossMusicVolume"), on = Settings.get("sound") && v > 0;
        const range = box.querySelector("input");
        if (document.activeElement !== range) range.value = v;
        box.querySelector("output").textContent = on ? v + "%" : "Off";
        box.querySelector(".bp-vol-mute").textContent = musicIcon(on, v);
        box.classList.toggle("off", !on);
    }
    function wireVolume() {
        const box = panel.querySelector(".bp-volume");
        if (!box) return;
        const range = box.querySelector("input");
        range.addEventListener("input", () => { setMusic("bossMusicVolume", Number(range.value)); drawVolume(); });
        range.addEventListener("change", () => range.blur());                                   // back to typing on the board
        box.querySelector(".bp-vol-mute").addEventListener("click", e => { toggleMusic("bossMusicVolume"); drawVolume(); (e.currentTarget as any).blur(); });
        drawVolume();
    }
    Settings.on(key => { if (key === "bossMusicVolume" || key === "sound") drawVolume(); });

    // ---- the level's own song, and a music control by the
    // timer to change it quickly ("add a music slider to the levels"). Songs: audio/music/level-<world>-<1..4>.mp3
    // a phase's song is <world>-p<phase>, except where a boss's phases take their songs from further up its list (the
    // Void's end on its two biggest)
    const PHASE_SONGS = { space: ["space", "space-p4", "space-p5"] };
    const bossSong = (world, phase) => (PHASE_SONGS[world] && PHASE_SONGS[world][phase - 1]) || (phase > 1 ? `${world}-p${phase}` : world);
    const songFor = (world, level) => `level-${world}-${level}`;
    const musicCtl = U.el("div", { class: "music-ctl", hidden: true, title: "Level Music (also in Settings and the sound menu)" },
        U.el("button", { type: "button", class: "mc-mute", "aria-label": "Level music on or off" }),
        U.el("input", { type: "range", min: "0", max: "100", step: "1", "aria-label": "Level music volume" }),
        U.el("output"));
    document.querySelector(".hud-row").appendChild(musicCtl);
    const levelOn = () => U.view() === "level" && data.playing && !data.playing.special && data.playing.level < 5;
    function drawMusicCtl() {
        musicCtl.hidden = !levelOn();
        if (musicCtl.hidden) return;
        const v = musicPct("levelMusicVolume"), on = Settings.get("sound") && v > 0;
        const range = musicCtl.querySelector("input");
        if (document.activeElement !== range) range.value = v;
        musicCtl.querySelector("output").textContent = on ? v + "%" : "Off";
        const mute = musicCtl.querySelector(".mc-mute");
        mute.textContent = musicIcon(on, v);
        mute.title = on ? `Level Music ${v}%: click to mute it` : "Level Music off: click to turn it on";
        musicCtl.classList.toggle("off", !on);
    }
    {
        const range = musicCtl.querySelector("input");
        range.addEventListener("input", () => { setMusic("levelMusicVolume", Number(range.value)); drawMusicCtl(); });
        range.addEventListener("change", () => range.blur());                                   // back to typing on the board
        musicCtl.querySelector(".mc-mute").addEventListener("click", e => { toggleMusic("levelMusicVolume"); drawMusicCtl(); (e.currentTarget as any).blur(); });
    }
    Settings.on(key => { if (["levelMusicVolume", "sound"].includes(key)) drawMusicCtl(); });
    // which song should be playing: the level's, while it's being played (not once it's solved or given up)
    function levelMusic() {
        drawMusicCtl();
        const g = Game.state;
        if (levelOn() && g.puzzle && g.puzzle.mode === "campaign" && !g.solved) Sound.levelSong(songFor(data.playing.world, data.playing.level));
        else if (Sound.levelSongName) Sound.levelSong(null, { fade: 2 });
    }
    Bus.on("puzzle", () => levelMusic());
    Bus.on("win", () => levelMusic());
    Bus.on("surrender", () => levelMusic());
    // The warning box under the race bar: an attack winding up comes first, then what just happened (notice), then
    // the boss being almost done (85%)
    let warnKey = "";
    function drawWarn() {
        const f = fight, wu = panel.querySelector(".bp-windup");
        if (!f || !wu) return;
        const now = performance.now(), noteOn = note && now - note.at < note.ms;
        const mode = f.pending ? "incoming" : noteOn ? note.tone : f.close && !f.over && !f.closeDismissed ? "close" : null;
        if (!f.pending && !wu.hidden) wu.hidden = true;
        if (!mode) { if (!warnEl.hidden) warnEl.hidden = true; warnKey = ""; return; }
        if (!warnEl.firstChild) warnEl.innerHTML = `<b><span class="mw-name"></span> <em></em></b><span class="mw-how"></span><i></i>`;   // built once, then only its parts change
        let name, time = "", how, k;
        if (f.pending) {
            const mv = f.pending, it = INTERCEPT[mv.kind];
            k = f.windup / f.windupMax;
            if (wu.hidden) wu.hidden = false;
            setVar(wu.querySelector("i"), "width", (k * 100).toFixed(1) + "%");
            setText(wu.querySelector("span"), `${mv.icon} ${mv.name}`);
            name = `⚠ ${mv.icon} ${mv.name} Incoming`;
            time = f.windup.toFixed(1) + "s";
            how = it && interceptEl ? `Click the ${LOOK_NAME[it.look]}${it.hits > 1 && !surged(f.world) ? ` ${it.hits}×` : ""}` : "Finish a word to block";
            if (warnEl.title !== mv.desc) warnEl.title = mv.desc;
        } else if (noteOn) {
            name = `${note.icon} ${note.title}`;
            how = note.sub;
            k = 1 - (now - note.at) / note.ms;
            if (warnEl.title) warnEl.title = "";
        } else {
            const p = Math.round(bossPct() * 100);
            name = `⚠ ${bossOf(f.world).name} Is ${p}% Done`;
            how = "";
            k = bossPct();
            if (warnEl.title) warnEl.title = "";
        }
        // a new message pops in again (its animation restarts); the same one only updates its numbers
        const key = mode + "|" + (f.pending ? f.pending.kind : noteOn ? note.at : "");
        if (key !== warnKey) { warnKey = key; warnEl.dataset.tone = mode; warnEl.hidden = true; void warnEl.offsetWidth; warnEl.classList.toggle("can-close", !f.pending); }
        if (warnEl.hidden) warnEl.hidden = false;
        setText(warnEl.querySelector(".mw-name"), name);
        setText(warnEl.querySelector("em"), time);
        setText(warnEl.querySelector(".mw-how"), how);
        setVar(warnEl.querySelector("i"), "width", (Math.max(0, k) * 100).toFixed(1) + "%");
    }
    function clearWarn() {
        note = null;
        warnKey = "";
        warnEl.hidden = true;
        root.classList.remove("boss-close");
        if (fight) { fight.close = false; fight.closeDismissed = false; }
    }

    function drawFight() {
        drawTide();
        if (!fight || panel.hidden) return;
        const f = fight, g = Game.state;
        if (!panel.querySelector(".bp-race")) return;
        drawRace();
        const filled = f.letters ? f.letters.flat().filter(ch => ch && ch !== "." && ch !== BLOT).length : 0, pct = f.letterCount ? filled / f.letterCount : 0;
        setVar(panel.querySelector(".bp-race i"), "width", (pct * 100).toFixed(1) + "%");
        setText(panel.querySelector(".bp-race span"), `✎ Boss's Board: ${Math.round(pct * 100)}% Done`);
        const st = [];
        for (const [k, lbl] of Object.entries<any>(BOSS_TIMERS)) {
            if (f.boss[k] > 0) st.push(`${lbl} ${Math.ceil(k === "crash" && f.boss.crash > 12 ? f.boss.crash - 12 : f.boss[k])}s`);
            panel.classList.toggle("st-" + k, f.boss[k] > 0);
        }
        if (f.boss.vines) st.push(`🌿 Vines ${Math.ceil(f.boss.vines.t)}s`);
        if (f.boss.buryN > 0) st.push(`🍂 ${f.boss.buryN} buried`);
        if (f.boss.junk > 0) st.push(`🖋️ ${f.boss.junk} blots`);
        if (f.boss.haunt) st.push("👻 Haunted page");
        if (f.boss.kelp && f.boss.kelp.size) st.push(`🌿 Kelp in ${f.boss.kelp.size}`);
        if (f.powerNext) st.push("🔴 Next attack ×2");
        if (f.ambush) st.push("🪶 Next attack: no warning");
        panel.classList.toggle("st-haunt", !!f.boss.haunt);
        panel.classList.toggle("st-calm", f.buff.calm > 0);
        if (f.enraged) st.push(`😡 Enraged: Finish ${CALM_WORDS - (f.cooled || 0) === 1 ? "1 Word" : CALM_WORDS - (f.cooled || 0) + " Words"}`);
        { const line = st.join(" · ") || (f.puzzle ? "Solving…" : ""), el = panel.querySelector(".bp-status"); setText(el, line); if (el && el.title !== line) el.title = line; }
        panel.querySelector(".bp-fog").classList.toggle("on", f.boss.blind > 0);
        panel.classList.toggle("frozen", f.boss.freeze > 0);
        panel.classList.toggle("enraged", f.enraged);
        drawUmbrella(!!f.boss.ward);
        drawBlocks();
        drawWarn();
        if (!f.pending && interceptEl) removeIntercept();
        if (f.cells) {
            const vines = f.boss.vines ? f.boss.vines.cells : null, cur = f.word;
            const curCells = new Set<any>(cur ? Game.cellsOf(cur).map(([r, c]) => r + "," + c) : []);
            f.letters.forEach((row, r) => row.forEach((ch, c) => {
                if (ch === ".") return;
                const cell = f.cells[r][c], id = r + "," + c;
                setText(cell._ltr || (cell._ltr = cell.querySelector(".bp-ltr")), ch);
                cell.classList.toggle("blot", ch === BLOT);
                cell.classList.toggle("vine", !!vines && vines.has(id));
                cell.classList.toggle("kelp", !!f.boss.kelp && f.boss.kelp.has(id));
                cell.classList.toggle("cur", curCells.has(id));
            }));
            for (const [e, li] of f.items) { li.classList.toggle("done", f.done.includes(e)); li.classList.toggle("active", e === cur); }
        }
        // your side: what helps you, what the boss is doing to you. The chips are kept (not rebuilt) while they stay,
        // so their pop-in animation plays once instead of restarting ten times a second
        const chips = [];
        if (f.me.shield) chips.push(["shield", "good", "📄 Shield up"]);
        if (f.me.reflect) chips.push(["reflect", "good", "🧁 Bounce ready"]);
        if (f.extraLife) chips.push(["life", "good", "🕹️ Extra life"]);
        for (const [k, lbl] of Object.entries<any>(MY_BUFFS)) if (f.buff[k] > 0) chips.push(["b-" + k, "good", `${lbl} · ${Math.ceil(f.buff[k])}s`]);
        if (f.combo > 1) {
            const left = f.buff.lucky > 0 ? null : Math.max(0, (comboWindow() - (performance.now() - f.lastWordAt)) / 1000);
            chips.push(["combo", "combo", `🔥 Combo ×${f.combo}` + (f.combo > 1 ? ` · Attacks +${comboDelay(f.combo)}s` : "") + (left == null ? " · locked" : ` · ${Math.ceil(left)}s`), left == null ? 1 : left / (comboWindow() / 1000)]);
        }
        for (const [k, v] of Object.entries<any>(f.me)) if (v > 0 && ME_TEXT[k]) {
            const sand = k === "whiteout" && f.world === "dunes";                // (the Sandworm's Sand Dive covers you in sand, not snow)
            let text = sand ? "🟫 Buried in sand" : ME_TEXT[k];
            if (k === "keyswap" && f.swap) text = "⌨️ " + Object.entries<any>(f.swap).filter(([a, b]) => a < b).map(([a, b]) => `${a}⇄${b}`).join(", ");
            chips.push(["m-" + k, "", `${text} · ${Math.ceil(v)}s`]);
        }
        if (f.thorns) chips.push(["thorns", "", `🌹 Thorns · ${Math.ceil(f.thorns.t)}s`]);
        if (f.gum) chips.push(["gum", "", `🫧 Gum ×${3 - f.gum.hits} · ${Math.ceil(f.gum.t)}s`]);
        if (f.bombAt) chips.push(["bomb", "", `💣 Bomb · ${Math.ceil(f.bombAt.t)}s`, f.bombAt.t / 8]);
        if (f.curse) chips.push(["curse", "", `🦂 Poisoned · ${Math.ceil(f.curse.t)}s`, f.curse.t / 15]);
        const now = performance.now(), secs = until => Math.max(0, (until - now) / 1000);
        if (f.barn && f.barn.size) chips.push(["barn", "", `🐚 Barnacles ×${f.barn.size}`]);
        if (f.stash && f.stash.size) chips.push(["stash", "", `🌰 Buried ×${f.stash.size}`]);
        if (f.crust && f.crust.size) chips.push(["crust", "", `🟥 Obsidian ×${f.crust.size}`]);
        if (f.slag && f.slag.size) chips.push(["slag", "", `🪨 False Letters ×${f.slag.size}`]);
        if (f.molten && f.molten.size) { const s = secs(Math.min(...f.molten.values())); chips.push(["molten", "", `🌋 Melting ×${f.molten.size} · ${Math.ceil(s)}s`, s / 7]); }
        const glitches = openGlitches();
        if (glitches.size) { const s = secs(Math.max(...[...glitches.values()].map(x => x.until))); chips.push(["glitched", "", `👾 Glitched · ${Math.ceil(s)}s`, s / 8]); }
        if (shiftOpen()) { const s = secs(f.shifted.until); chips.push(["shifted", "", `🐪 Slid Word · ${Math.ceil(s)}s`, s / 6]); }
        // what you've set going that hasn't happened yet
        if (f.wish) chips.push(["wish", "good", "🌠 Wish Ready"]);
        if (f.sapling && f.sapling.puzzle === g.puzzle && f.sapling.until > now) { const s = secs(f.sapling.until); chips.push(["sapling", "good", `🌱 Sapling · ${Math.ceil(s)}s`, 1 - s / 6]); }
        const page = f.ult && f.ult.chip();
        if (page) chips.push(page);
        drawChips(chips);
    }
    // Glitch and Dune Shift can be taken back for a few seconds: the squares still waiting to be
    function openGlitches() {
        const f = fight, g = Game.state, out = new Map<any, any>();
        if (!f || !f.glitched || !g.letters) return out;
        const now = performance.now();
        for (const [id, x] of f.glitched) { const [r, c] = id.split(",").map(Number); if (now < x.until && g.letters[r] && g.letters[r][c] !== x.ch) out.set(id, x); }
        return out;
    }
    function shiftOpen() {
        const f = fight, g = Game.state, s = f && f.shifted;
        return !!s && performance.now() < s.until && s.cells.some(([r, c], i) => g.letters[r] && g.letters[r][c] !== s.letters[i]);
    }
    function drawChips(chips) {
        const keep = new Set<any>(chips.map(c => c[0]));
        for (const node of ([...meStatus.children] as any[])) if (!keep.has(node.dataset.k)) node.remove();
        chips.forEach(([k, cls, text, bar], i) => {
            let node = meStatus.querySelector(`[data-k="${k}"]`);
            if (!node) { node = U.el("span", { class: "ms-chip " + cls, "data-k": k }, U.el("span", { class: "ms-text" }), U.el("i", { class: "ms-bar" })); }
            if (meStatus.children[i] !== node) meStatus.insertBefore(node, meStatus.children[i] || null);
            const t = node.querySelector(".ms-text");
            if (t.textContent !== text) t.textContent = text;
            setVar(node.querySelector(".ms-bar"), "width", bar == null ? "0" : (bar * 100).toFixed(1) + "%");
        });
    }
    // the boss says something, in a speech bubble by its portrait
    let speechTimer: any = 0;
    function speak(text, ms = 2600) {
        const el = panel.querySelector(".bp-speech");
        if (!el) return;
        el.textContent = text;
        el.hidden = false;
        U.restart(el, "pop");
        el.onclick = () => { el.hidden = true; };               // a click puts the boss's line away
        el.setAttribute("role", "button");
        el.tabIndex = 0;
        el.title = "Dismiss";
        el.onkeydown = e => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); el.hidden = true; } };
        clearTimeout(speechTimer);
        speechTimer = setTimeout(() => { el.hidden = true; }, ms);
    }
    // What just happened in the fight: it's said in the warning box under the race bar for a few seconds. A wind-up there comes first.
    //   tone: "good" (you blocked or countered), "bad" (it hit you), "mine" (your ability), "rage", "info"
    let note = null;
    function notice(icon, title, sub = "", tone = "info", ms = 2800) {
        note = { icon, title, sub, tone, at: performance.now(), ms };
        drawWarn();
    }
    // a little "Defused!" (or "+2 letters") that floats up from the middle of the race bar
    function floatText(text, good = true, where = null) {
        const knot = raceEl.querySelector(".rb-knot"), at = where || (!raceEl.hidden && knot ? U.center(knot) : U.center(boardArea()));
        const el = U.el("div", { class: "bh-dmg small" + (good ? " good" : ""), text, style: { left: at.x + "px", top: at.y + "px" } });
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1100);
    }

    // ---- the boss writes: one letter at a time, word by word, at a steady (slightly wobbly) pace ----
    function bossSpeed(f) {
        const b = f.boss;
        if (b.freeze > 0 || b.blind > 0 || b.bubble > 0 || b.dig > 0 || b.snowed > 0) return 0;
        if (b.crash > 0) return b.crash > 12 ? 2 : 0;                       // Sugar Crash: 3s at double speed, then nothing
        if (b.stutter > 0 && b.stutter % 3 > 1.9) return 0;                   // Pollen Puff: a sneeze every 3 seconds
        if (b.hypno > 0 && performance.now() - lastKeyAt < 1000) return 0;   // Juggling Act: it watches you type
        let s = f.rate * (f.enraged ? (f.phase >= 4 ? Math.min(f.th.rageSpeed, 1.3) : f.th.rageSpeed) : CATCH_UP(f.lead, f.phase)) * (b.haste > 0 ? 2 : 1);
        if (b.slow > 0) s *= 0.33;
        if (b.quick > 0) s /= 1 + 0.18 * (f.quickN || 0);                    // Quicksand: slower with every letter
        if (f.buff.sandclock > 0) s *= 1 - Math.min(0.6, 0.1 * (f.sandStreak || 0));   // Sand Clock: your streak slows it
        if (f.ult) s *= f.ult.speed();
        return s;
    }
    function botStep(dt) {
        const f = fight;
        if (!f.puzzle) return;
        const b = f.boss;
        for (const k of Object.keys(BOSS_TIMERS)) if (b[k] > 0) { b[k] = Math.max(0, b[k] - dt); if (b[k] === 0) bossTimerEnded(k); }
        if (b.vines && (b.vines.t -= dt) <= 0) b.vines = null;
        if (b.reverse > 0) {                                                   // Time Reversal: it un-writes instead
            f.revAcc = (f.revAcc || 0) + dt;
            while (f.revAcc >= 1) { f.revAcc -= 1; unwriteOne(); }
            return;
        }
        const speed = bossSpeed(f);
        if (!speed) return;
        f.acc += f.letterCount / f.botTime * speed * dt;
        while (f.acc >= 1) {
            f.acc -= 1;
            if (bossTick()) return;
        }
    }
    const vineBlocked = e => { const v = fight.boss.vines; return !!v && Game.cellsOf(e).some(([r, c]) => v.cells.has(r + "," + c) && !real(r, c)); };
    // one letter's worth of work; true when the boss has finished its board
    function bossTick() {
        const f = fight, b = f.boss;
        if (!f.word) {
            f.word = f.queue.find(e => !f.done.includes(e) && !vineBlocked(e)) || null;
            f.rate = 0.75 + Math.random() * 0.5;
            if (!f.word) return false;
            if (b.buryN > 0) {                                                   // Leaf Pile: dig the clue out first
                b.buryN--;
                b.dig = 4;
                Powers.aura(bossBoardEl(), ["🍂", "🍁"], "fall", 8, 1400);
                return false;
            }
        }
        if (vineBlocked(f.word)) { f.word = null; return false; }
        const cells = Game.cellsOf(f.word), empty = cells.find(([r, c]) => !f.letters[r][c]);
        if (empty && b.kelp && b.kelp.delete(empty[0] + "," + empty[1])) {          // Kelp Forest: 3 seconds to cut through
            b.dig = 3;
            if (f.cells) Spells.play("kelpcut", { cells: [{ el: f.cells[empty[0]][empty[1]] }], area: bossBoardEl(), from: U.center(boardArea()), to: U.center(f.cells[empty[0]][empty[1]]) });
            return false;
        }
        if (empty) write(empty);
        else {
            const blot = cells.find(([r, c]) => f.letters[r][c] === BLOT);
            if (blot) {                                                          // rub an ink blot out (it writes the letter next time)
                f.letters[blot[0]][blot[1]] = "";
                if (f.cells) U.restart(f.cells[blot[0]][blot[1]], "shake");
                return false;
            }
        }
        if (cells.every(([r, c]) => real(r, c))) {
            const e = f.word;
            f.word = null;
            refreshDone();
            finishedWord(e);
            if (f.done.length === f.puzzle.across.length + f.puzzle.down.length) { lose("boss"); return true; }
        }
        return false;
    }
    function write([r, c]) {
        const f = fight, b = f.boss, cell = f.cells && f.cells[r][c];
        if (b.junk > 0) { b.junk--; f.letters[r][c] = BLOT; if (cell) U.restart(cell, "pop"); return; }
        if (b.sand > 0 && Math.random() < 0.5) { if (cell) U.restart(cell, "blown"); return; }            // written, then blown away
        f.letters[r][c] = f.puzzle.solution[r][c];
        f.log.push([r, c]);
        if (cell) U.restart(cell, "pop");
        if (b.quick > 0) f.quickN = (f.quickN || 0) + 1;
        if (b.ghost > 0 && (f.ghostN || 0) < 6) { f.ghostN = (f.ghostN || 0) + 1; Game.giveLetters(1); Powers.aura(boardArea(), ["👻"], "drift", 2, 1000); }
    }
    // a word on the boss's board was just finished: traps go off
    function finishedWord(e) {
        const f = fight, b = f.boss;
        if (b.haunt) {
            b.haunt = false;
            wipe(Game.cellsOf(e), true);
            Powers.aura(bossBoardEl(), ["👻", "💨"], "drift", 10, 1400);
            Sound.custom(Powers.ABILITIES.find(a => a.kind === "haunt").sound);
            speak("My word! Where did it go?!", 2200);
            return;
        }
        if (b.lava > 0) {
            wipe([Game.cellsOf(e)[0]], true);
            Powers.aura(bossBoardEl(), ["🔥"], "rise", 6, 1000);
            return;
        }
        if (Math.random() < 0.35) speak(U.pick(["Ha! Another one!", "Too easy.", "Catch up, if you can!", "Done. Next!"]), 1800);
    }
    // the boss's finished words, in the order it finished them
    function refreshDone() {
        const f = fight, full = e => Game.cellsOf(e).every(([r, c]) => real(r, c));
        f.done = f.done.filter(full);
        for (const e of [...f.puzzle.across, ...f.puzzle.down]) if (!f.done.includes(e) && full(e)) f.done.push(e);
    }
    // wipe letters on the boss's board. force: even letters of other finished words (they stop being finished);
    // own: the finished word being wiped, which doesn't protect its own letters
    function wipe(cells, force = false, own = null) {
        const f = fight;
        let n = 0;
        for (const [r, c] of cells) {
            if (!f.letters[r][c] || f.letters[r][c] === ".") continue;
            if (!force && f.done.some(e => e !== own && Game.cellsOf(e).some(([r2, c2]) => r2 === r && c2 === c))) continue;
            f.letters[r][c] = "";
            n++;
            if (f.cells) { f.cells[r][c].querySelector(".bp-ltr").textContent = ""; U.restart(f.cells[r][c], "shake"); }
        }
        refreshDone();
        if (f.word && !Game.cellsOf(f.word).some(([r, c]) => f.letters[r][c])) f.word = null;
        return n;
    }
    function unwriteOne() {
        const f = fight;
        while (f.log.length) {
            const [r, c] = f.log.pop();
            if (real(r, c)) { wipe([[r, c]], true); return; }
        }
    }
    const bossFilled = () => fight.letters.flatMap((row, r) => row.map((ch, c) => [r, c])).filter(([r, c]) => real(r, c));
    function bossTimerEnded(k) {
        const f = fight;
        if (k === "worm") {                                                     // the wormhole closes: what went in is gone
            const cells = f.log.slice(f.wormFrom || 0);
            const n = wipe(cells, true);
            Powers.aura(bossBoardEl(), ["🌀", "✨"], "swirl", 12, 1400);
            if (n) speak(`${n} letters... sucked away!`, 2000);
        }
        if (k === "bubble") Powers.aura(bossBoardEl(), ["💥", "🫧"], "pop", 8, 900);
        if (k === "crash") speak("Ugh... I need a nap...", 1800);
    }

    // ---- your right words push the race: a glowing shot from the word into the race bar, combos, Super ----
    function onWord({ entry, cells, right }) {
        if (!fightOn() || !fight.puzzle) return;
        const f = fight, now = performance.now();
        // A word only hits the boss when it's RIGHT, and only the first time (no combos from typing random letters,
        // or from erasing a right word and typing it again)
        const id = Game.state.puzzle.seed + ":" + entry.direction + entry.number;
        if (!right || (f.credited || (f.credited = new Set<any>())).has(id)) return;
        f.credited.add(id);
        keepCheckpoint(f);
        if (f.ult) f.ult.word(cells);
        f.combo = f.me.comboban > 0 ? 1 : f.buff.lucky > 0 || now - f.lastWordAt < comboWindow() ? f.combo + 1 : 1;
        f.myWords = (f.myWords || 0) + 1;
        // two words finished while it's enraged cool it off, and it can't get angry again for a while
        if (f.enraged && ++f.cooled >= CALM_WORDS) {
            setEnraged(false);
            f.buff.calm = Math.max(f.buff.calm || 0, CALM_SECONDS);
            notice("😮‍💨", "Calmed Down", "", "good", 2400);
            speak("Hmph. Fine...", 2000);
        }
        f.lastMyWord = cells;
        if (f.curse) { f.curse = null; bossLose(2); floatText("Cured! The poison flows back into the boss 🦂", true); }
        if (f.wish) { f.wish = false; bossLose(cells.length); floatText(`Wish granted! The boss loses ${cells.length} letters 🌠`, true); Powers.aura(bossBoardEl(), ["🌠", "✨"], "pop", 10, 900); }
        counterOnWord();
        if (surged(f.world) || f.buff.critical > 0) {
            const n = (surged(f.world) ? SURGE.knock : 0) + (f.buff.critical > 0 ? (surged(f.world) ? 6 : 3) : 0), had = bossFilled().length;
            bossLose(n);
            const lost = had - bossFilled().length;
            if (lost) { floatText(`Crack! The boss loses ${lost} ${lost === 1 ? "letter" : "letters"} 💥`); Powers.aura(bossBoardEl(), ["💥", "✨"], "pop", 5, 700); }
        }
        f.lastWordAt = now;
        f.bestCombo = Math.max(f.bestCombo, f.combo);
        if (f.combo > 1 && !f.pending) f.nextMove = delayedMove(f.nextMove, f.combo, f.th.every);      // the combo holds the next attack back
        // Sunny Hour: a right letter grows somewhere else, but only for words YOU finished (a word the sun finished
        // doesn't grow another letter, or one sunny word sets off the next and they all fill in at once)
        if (f.buff.sun > 0 && !f.growing) growLetter(cells);
        if (f.buff.hot > 0) { f.boss.freeze = Math.max(f.boss.freeze || 0, 2); Powers.aura(portraitEl(), ["🔥"], "rise", 6, 900); }
        if (f.boss.bubble > 0) { f.boss.bubble = 0; bossTimerEnded("bubble"); speak("My bubble popped!", 1600); }
        // blocked an attack that was winding up?
        if (f.pending) {
            const mv = f.pending;
            f.pending = null;
            f.windup = 0;
            f.blocks++;
            notice("🛡️", "Blocked", "", "good", 2000);
            Sound.sample("jingle-block", { v: 0.45 });
            speak(U.pick(["What?! Blocked?", "Grr... lucky!", "Not fair!"]));
        }
        const els = cells.map(([r, c]) => Game.cellEl(r, c)).filter(Boolean);
        const pts = els.map(el => U.center(el));
        const from = pts.length ? { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length } : U.center(boardArea());
        // your word flies up into the race bar and pushes it along
        const knot = raceEl.querySelector(".rb-knot"), portrait = portraitEl();
        const to = !raceEl.hidden && knot ? U.center(knot) : portrait ? U.center(portrait) : from;
        const land = () => {
            if (knot) U.restart(knot, "push");
            if (portrait) U.restart(portrait, "hit");
            FX.burst({ x: to.x, y: to.y, n: 16 + f.combo * 4, colors: ["#fff", "#ffd23f", bossOf(f.world).color], shape: "star", speed: [120, 340], gravity: 260, life: [0.4, 0.8], size: [3, 6] });
            Sound.play("thud");
            Sound.sample("hit", { v: 0.45 + Math.min(0.3, f.combo * 0.05), rate: 1 + Math.min(0.3, (f.combo - 1) * 0.06) });
        };
        if (U.motion() === "still") land();
        else {
            const shot = U.el("div", { class: "bh-orb" + (f.combo > 2 ? " big" : "") });
            document.body.appendChild(shot);
            shot.animate([{ transform: `translate(${from.x}px, ${from.y}px) scale(.5)` }, { transform: `translate(${(from.x + to.x) / 2}px, ${Math.min(from.y, to.y) - 120}px) scale(1.3)` }, { transform: `translate(${to.x}px, ${to.y}px) scale(1)` }],
                { duration: 480, easing: "cubic-bezier(.5,0,.8,.6)" }).onfinish = () => { shot.remove(); land(); };
        }
        if (f.combo > 1) comboPop(f.combo);
        updateHp();
        drawFight();
    }
    // Sugar Rush: the first letter of n of your unfinished words (the ones that are still wrong or empty there)
    function firstLetters(n) {
        const g = Game.state, picks = [];
        for (const e of [...g.puzzle.across, ...g.puzzle.down].sort(() => Math.random() - 0.5)) {
            const cells = Game.cellsOf(e), [r, c] = cells[0];
            if (cells.every(([r2, c2]) => g.letters[r2][c2] === g.puzzle.solution[r2][c2])) continue;
            if (g.letters[r][c] === g.puzzle.solution[r][c] || picks.some(([r2, c2]) => r2 === r && c2 === c)) continue;
            picks.push([r, c]);
            if (picks.length >= n) break;
        }
        return picks;
    }
    // Sunny Hour: a right letter grows in an empty square that isn't in the word you just finished, and if it can,
    // one that doesn't finish a word by itself (the letter is a helping hand, not a free word)
    function growLetter(skip) {
        const g = Game.state, not = new Set<any>((skip || []).map(([r, c]) => r + "," + c));
        const empty = scopeAll().filter(([r, c]) => !g.letters[r][c] && !not.has(r + "," + c));
        if (!empty.length) return;
        const finishes = ([r, c]) => [...g.puzzle.across, ...g.puzzle.down].some(e => {
            const cells = Game.cellsOf(e);
            return cells.some(([r2, c2]) => r2 === r && c2 === c) && cells.every(([r2, c2]) => (r2 === r && c2 === c) || g.letters[r2][c2]);
        });
        const calm = empty.filter(p => !finishes(p));
        const [r, c] = U.pick(calm.length ? calm : empty);
        setTimeout(() => {
            if (!fightOn() || g.letters[r][c]) return;
            const f = fight;
            f.growing = true;                       // a word this letter finishes doesn't grow another one
            try { Game.fillCells([[r, c]]); } finally { f.growing = false; }
            Powers.aura(Game.cellEl(r, c), ["🌱", "🌼"], "rise", 4, 900);
        }, 350);
    }
    // the boss writes n letters at once (it can win that way)
    function bossGain(n) {
        const f = fight;
        for (let i = 0; i < n; i++) { const empty = bossNextEmpty(); if (!empty) break; write(empty); }
        refreshDone();
        if (f.done.length === f.puzzle.across.length + f.puzzle.down.length) lose("boss");
    }
    // how far along each side is, 0 to 1: you = right letters on your board, the boss = letters on its board
    const myPct = () => { const { right, total } = Game.progress(); return total ? right / total : 0; };
    const bossPct = () => fight && fight.letterCount ? fight.letters.flat().filter(ch => ch && ch !== "." && ch !== BLOT).length / fight.letterCount : 0;
    // the combo pop: next to the timer, never over the board (one at a time: two words finished by one letter show the final count)
    function comboPop(n) {
        document.querySelectorAll(".bh-combo").forEach(el => el.remove());
        const el = U.el("div", { class: "bh-combo" + (n >= 5 ? " hot" : ""), html: `<small>COMBO</small><b>×${n}</b>` });
        document.querySelector(".hud-row").appendChild(el);
        Sound.play("tile", Math.min(8, n + 2));
        setTimeout(() => el.remove(), 1200);
    }
    // who's ahead in the race; far behind, the boss gets angry (not while it's calmed)
    // the boss is almost done: red edges, the warning box, an alarm; off again below 80%
    const CLOSE_AT = 0.85, CLOSE_OFF = 0.8;
    function updateHp() {
        const f = fight;
        if (!f || !f.puzzle) return;
        f.lead = myPct() - bossPct() - (f.headStart || 0);          // (words carried over from your last attempt don't count)
        const bp = bossPct(), close = !f.over && !Game.state.solved && !f.switching && bp >= (f.close ? CLOSE_OFF : CLOSE_AT);
        if (close !== !!f.close) {
            f.close = close;
            if (!close) f.closeDismissed = false;
            root.classList.toggle("boss-close", close);
            if (close) {
                surgeChaos();
                Sound.custom(() => { for (const t of [0, 0.24]) Sound.tone({ f: 988, f2: 740, type: "triangle", t, d: 0.2, v: 0.045 }); });
                FX.shake(5, 300);
                speak(U.pick(["Almost done...", "Nearly there!", "Too slow!"]), 2200);
                Mascot.say(U.pick(["It's almost done! Hurry!", "Quick, it's nearly finished!"]), { mood: "wow", hold: 2600 });
                drawWarn();
            }
        }
        const mine = myPct() - (f.headStart || 0);
        if (!f.enraged && !(f.buff.calm > 0) && mine >= RAGE_FLOOR && mine >= RAGE_RATIO * bp && !Game.state.solved && !f.switching) {
            f.enraged = true;
            f.cooled = 0;
            root.classList.add("boss-enraged");
            Bosses.enrage(true);
            notice("😡", "Enraged", surged(f.world) ? `Finish ${CALM_WORDS} Words in ${CALM_SECONDS} Seconds to Calm It` : `Finish ${CALM_WORDS} Words to Calm It`, "rage", 2600);
            Sound.play("boom");
            FX.shake(10, 500);
            speak("ENOUGH! Now I'm angry!", 3000);
            f.nextMove = Math.min(f.nextMove, 6);
        }
    }
    function setEnraged(on) {
        fight.enraged = on;
        root.classList.toggle("boss-enraged", on);
        Bosses.enrage(on);
    }

    // ---- your abilities ----
    // why an ability can't be used right now (null: it can)
    function cantUse(a) {
        const f = fight, g = Game.state;
        const myBad = Object.entries<any>(f.me).some(([k, v]) => k !== "decree" && k !== "shield" && k !== "reflect" && v > 0 && v !== true)
            || f.thorns || f.gum || f.bombAt || f.curse || (f.barn && f.barn.size) || (f.molten && f.molten.size) || openGlitches().size || shiftOpen();   // (the angel's decree can't be washed off)
        switch (a.kind) {
            case "erase": case "scatter": return f.done.length ? null : "The boss hasn't finished a word yet.";
            case "knock": case "undo": case "chomp": case "blackhole": return bossFilled().length ? null : "The boss's board is still empty.";
            case "cleanse": return myBad ? null : "The boss isn't doing anything to you right now.";
            case "shield": return f.me.shield ? "Your shield is already up." : null;
            case "reflect": return f.me.reflect ? "Your bounce is already ready." : null;
            case "extralife": return f.extraLife ? "You already have an extra life." : null;
            case "haunt": return f.boss.haunt ? "The boss's next page is already haunted." : null;
            case "calm": return f.buff.calm > 0 ? "The boss is already calm." : null;
            case "delay": return f.buff.blizzard > 0 ? "The blizzard is already blowing." : null;
            case "check": return Game.wrongCells().length ? null : "No wrong letters on your board.";
            case "autofill": return autoFillCells().length ? null : "No word is just one letter from done.";
            case "cheat": { const e = currentMyEntry(); return e && Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]) ? null : "Your selected word is already right."; }
            case "constellation": return crossings().length ? null : "No crossings left to light up.";
            case "wish": return f.wish ? "Your wish is already waiting for your next word." : null;
            case "purify": return wrongMine().length ? null : "You don't have any wrong letters to purify.";
            case "chorus": return f.buff.chorus > 0 ? "The chorus is already singing." : null;
            default: return null;
        }
    }
    const currentMyEntry = () => { const g = Game.state; if (!g.acrossAt) return null; const a = g.acrossAt[g.row][g.col], d = g.downAt[g.row][g.col]; return g.direction === "across" ? a || d : d || a; };
    function autoFillCells() {
        const g = Game.state, out = [];
        for (const e of [...g.puzzle.across, ...g.puzzle.down]) {
            const wrong = Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]);
            if (wrong.length === 1 && !out.some(([r, c]) => r === wrong[0][0] && c === wrong[0][1])) out.push(wrong[0]);
        }
        return out.slice(0, 4);
    }
    async function useAbility(id) {
        const a = abilityById[id];
        if (!a || !fightOn() || !fight.puzzle || fight.intro || usesOf(id) <= 0) return;
        if (!loadout(fight.world).includes(id) || !abilityOpen(a)) return;    // only what this fight brings, once unlocked
        const why = fight.me.seal > 0 ? "Your abilities are wrapped in weeds for a few seconds." : fight.weeded && fight.weeded.has(id) ? "Weeds are wrapped round it: drag them off." : cantUse(a);
        if (why) { notice(a.icon, `Not Now: ${a.name}`, why, "info", 2400); Sound.play("wrong"); return; }
        spendUse(id);
        save();
        const f = fight;
        f.used++;
        f.kinds.add(a.kind);
        drawAbilityBar();
        notice(a.icon, a.name, "", "mine", 2000);
        const castP = Powers.cast(a, { fromEl: boardArea(), bossEl: portraitEl(), bossBoard: bossBoardEl() });
        if (a.fx.on !== "me") await castP;                       // effects on the boss happen when the shot lands
        if (fight !== f || f.over) return;
        if (f.boss.ward && a.fx.on !== "me") {                   // Umbrella: this one bounces off
            f.boss.ward = 0;
            bounceOff(a);
            setTimeout(() => fight === f && drawUmbrella(false), 700);
            notice("☂️", "Bounced Off", "", "bad");
            speak("Ha! Nice try.", 1800);
            drawFight();
            return;
        }
        const portrait = portraitEl();
        if (portrait) U.restart(portrait, a.fx.on === "me" ? "buff" : "hit");
        const bossBefore = f.letters.map(r => [...r]), myBefore = Game.state.letters.map(r => [...r]);
        if (surged(f.world)) hitTwice(a); else applyAbility(a);
        // the big effect (spells.js), aimed at the squares this ability just changed
        if (a.fx.on === "me") Spells.play(a.kind, { cells: myChanges(myBefore), area: document.getElementById("board"), from: U.center(boardArea()), to: U.center(document.getElementById("board")) });
        else Spells.play(a.kind, { cells: bossChanges(bossBefore), area: bossBoardEl(), from: U.center(boardArea()), to: U.center(bossBoardEl()) });
        if (a.fx.on !== "me" && Math.random() < 0.7) speak(U.pick(["Ow!", "Hey! Cut that out!", "Argh!", "My board!", "You'll pay for that!"]), 1800);
        updateHp();
        drawFight();
    }
    // against a supercharged boss an ability hits twice as hard: as many letters again, and its timers on the boss doubled
    function hitTwice(a) {
        const f = fight, had = bossFilled().length, timers = { ...f.boss };
        applyAbility(a);
        const lost = had - bossFilled().length;
        if (lost > 0) bossLose(lost);
        for (const k of Object.keys(BOSS_TIMERS)) if (f.boss[k] > (timers[k] || 0)) f.boss[k] *= 2;
    }
    function applyAbility(a) {
        const f = fight, b = f.boss, g = Game.state;
        const max = (k, v) => { b[k] = Math.max(b[k] || 0, v); };
        switch (a.kind) {
            case "junk": b.junk = (b.junk || 0) + 5; break;
            case "erase": { const last = f.done[f.done.length - 1]; if (last && !wipe(Game.cellsOf(last), false, last)) wipe(Game.cellsOf(last), true); break; }   // (every letter shared with another finished word: it goes anyway)
            case "shield": f.me.shield = 1; break;
            case "stutter": max("stutter", 15); break;
            case "vines": {
                const open = f.letters.flatMap((row, r) => row.map((ch, c) => [r, c, ch])).filter(([, , ch]) => ch === "").map(([r, c]) => r + "," + c);
                const pick = open.sort(() => Math.random() - 0.5).slice(0, 4);
                b.vines = { cells: new Set<any>(pick), t: 20 };
                if (f.word && vineBlocked(f.word)) f.word = null;
                break;
            }
            case "sun": f.buff.sun = 30; break;
            case "knock": wipe(bossFilled().sort(() => Math.random() - 0.5).slice(0, 3), true); break;
            case "bury": b.buryN = (b.buryN || 0) + 3; break;
            case "hint": Game.giveLetters(2); break;
            case "slow": max("slow", 10); break;
            case "super": Game.fillCells(firstLetters(3)); break;                  // Sugar Rush: the first letters of 3 words
            case "reflect": f.me.reflect = 1; break;
            case "cleanse": { const decree = f.me.decree; f.me = { shield: f.me.shield, reflect: f.me.reflect }; f.thorns = null; clearMe(true); if (decree > 0) f.me.decree = decree; break; }   // (not the angel's decree)
            case "bubble": max("bubble", 15); break;
            case "undo": { let n = 0; while (f.log.length && n < 4) { const [r, c] = f.log.pop(); if (real(r, c)) { wipe([[r, c]], true); n++; } } break; }
            case "freeze": max("freeze", 6); break;
            case "delay": f.buff.blizzard = 15; f.blizGiven = 0; break;          // Blizzard (it used to push the next attack back)
            case "armor": f.buff.armor = 40; break;
            case "wash": {                                      // the unfinished words' letters, up to 6 (newest first)
                const inDone = new Set<any>(f.done.flatMap(e => Game.cellsOf(e).map(([r, c]) => r + "," + c)));
                const loose = f.log.filter(([r, c]) => real(r, c) && !inDone.has(r + "," + c)).reverse().slice(0, 6);
                wipe(loose);
                f.word = null;
                break;
            }
            case "counter":
                if (f.pending) { notice("✋", "Countered", "", "good", 2000); f.pending = null; f.windup = 0; max("freeze", 4); }
                else max("freeze", 2);
                break;
            case "lucky": f.buff.lucky = 30; f.combo += 2; f.bestCombo = Math.max(f.bestCombo, f.combo); f.lastWordAt = performance.now(); comboPop(f.combo); break;
            case "scatter": wipe(f.done.slice(-4).map(e => U.pick(Game.cellsOf(e))), true); break;
            case "silver": f.buff.silver = 40; break;
            case "time": f.buff.tailwind = 30; break;                        // Tailwind: right letters you type are held in place
            case "sand": max("sand", 12); break;
            case "quicksand": max("quick", 20); f.quickN = 0; break;
            case "check": Game.markWrong(); break;
            case "blind": {
                max("blind", 8);
                if (f.word) { wipe(Game.cellsOf(f.word)); f.word = null; }
                break;
            }
            case "hypno": max("hypno", 12); break;
            case "crash": max("crash", 15); break;
            case "chomp": chomp(); break;
            case "cheat": flashAnswer(currentMyEntry()); break;
            case "extralife": f.extraLife = true; break;
            case "autofill": Game.fillCells(autoFillCells()); break;
            case "overclock": f.buff.overclock = 15; f.ocN = 0; break;      // up to 5 letters
            case "firewall": f.buff.firewall = 30; if (f.pending) { f.windup *= 2; f.windupMax *= 2; } break;
            case "calm": f.buff.calm = 30; if (f.enraged) { setEnraged(false); speak("...fine. I'll be quiet.", 2000); } break;
            case "haunt": b.haunt = true; break;
            // Neon Overdrive's abilities
            case "fracture": wipe(f.letters.map((row, r) => U.pick(bossFilled().filter(([y]) => y === r))).filter(Boolean), true); break;   // a letter from every row
            case "backlash": f.buff.backlash = 30; break;           // see attack()
            case "critical": f.buff.critical = 20; break;           // see onWord()
            case "meltdown": {                                      // a third of its board, and 2 of yours
                bossLose(Math.ceil(bossFilled().length / 4));
                const mine = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safeCells().has(r + "," + c)).sort(() => Math.random() - 0.5).slice(0, 2);
                const before = g.letters.map(row => [...row]);
                Game.setLetters(mine.map(([r, c]) => [r, c, ""]));
                Game.markBossChanges(before);
                break;
            }
            // the secret worlds' abilities (each does something no other ability does)
            case "rootnet": {                                    // Root Network: the right letters of every word crossing yours lock
                const cur = currentMyEntry();
                if (!cur) break;
                const mine = new Set<any>(Game.cellsOf(cur).map(([r, c]) => r + "," + c)), seen = new Set<any>(), right = [];
                for (const e of [...g.puzzle.across, ...g.puzzle.down]) {
                    if (e === cur || !Game.cellsOf(e).some(([r, c]) => mine.has(r + "," + c))) continue;
                    for (const [r, c] of Game.cellsOf(e)) { const id = r + "," + c; if (!seen.has(id) && g.letters[r][c] === g.puzzle.solution[r][c] && !Game.isLocked(r, c)) { seen.add(id); right.push([r, c]); } }
                }
                Game.fillCells(right);
                floatText(right.length ? `${right.length} letters rooted 🌳` : "Nothing to root yet 🌳", !!right.length);
                break;
            }
            case "cache": f.buff.cache = 30; f.cacheN = 4; break;               // Acorn Cache: see attack()
            case "hibernate": max("freeze", 15); f.buff.hibernate = 15; break;  // Hibernate: asleep until you type a wrong letter
            case "sapling": {                                    // Sapling: your word grows in 6 seconds
                const cur = currentMyEntry();
                if (!cur) break;
                floatText("A seed is planted 🌱");
                const board = g.puzzle;
                f.sapling = { puzzle: board, until: performance.now() + 6000 };
                setTimeout(() => {
                    if (fight !== f || f.over || g.solved || g.puzzle !== board) return;
                    const cells = Game.cellsOf(cur).filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c)).slice(0, 4);
                    if (!cells.length) return;
                    Game.fillCells(cells);
                    Powers.aura(boardArea(), ["🌱", "🌿"], "rise", 8, 1200);
                    floatText(`The sapling grew ${cells.length} letters 🌿`);
                    drawFight();
                }, U.motion() === "still" ? 0 : 6000);
                break;
            }
            case "diver": {                                      // Pearl Diver: the letter you need most, everywhere it's needed (up to 5)
                const need = {};
                scopeAll().forEach(([r, c]) => { const ch = g.puzzle.solution[r][c]; if (g.letters[r][c] !== ch && !Game.isLocked(r, c)) (need[ch] = need[ch] || []).push([r, c]); });
                const best = Object.entries<any>(need).sort((x, y) => y[1].length - x[1].length)[0];
                if (best) { Game.fillCells(best[1].slice(0, 5)); floatText(`Every ${best[0]} you needed 🦪`); }
                break;
            }
            case "tidechart": f.buff.tide = 10; break;           // Tide Chart: see drawTide
            case "conch": f.buff.conch = 15; f.conchAcc = 0; break;            // Conch Call: see the fight's clock
            case "kelp": {                                       // Kelp Forest: 5 empty squares of the boss's next words, 3s each to cut through
                const ahead = [f.word, ...f.queue.filter(e => e !== f.word && !f.done.includes(e))].filter(Boolean), cells = [];
                for (const e of ahead) for (const [r, c] of Game.cellsOf(e)) if (cells.length < 5 && !f.letters[r][c] && !cells.some(([r2, c2]) => r2 === r && c2 === c)) cells.push([r, c]);
                b.kelp = new Set<any>(cells.map(([r, c]) => r + "," + c));
                break;
            }
            case "sandclock": f.buff.sandclock = 20; f.sandStreak = 0; break;  // Sand Clock: your streak of right letters slows it (bossSpeed)
            case "oasis": {                                      // Oasis: the last attack that hit you, undone
                const h = f.lastHit, back = [];
                if (h && h.puzzle === g.puzzle) for (let r = 0; r < h.before.length; r++) for (let c = 0; c < h.before[r].length; c++)
                    if (h.before[r][c] && g.letters[r][c] !== h.before[r][c] && g.letters[r][c] === h.after[r][c] && !Game.isLocked(r, c)) back.push([r, c, h.before[r][c]]);
                Game.setLetters(back);
                f.lastHit = null;
                floatText(back.length ? `${back.length} letters back 🌴` : "Nothing to undo 🌴", !!back.length);
                break;
            }
            case "tumble": {                                     // Tumbleweed: the fullest row of the boss's board
                let best = -1, most = 0;
                f.letters.forEach((row, r) => { const k = row.filter(ch => ch && ch !== ".").length; if (k > most) { most = k; best = r; } });
                if (best >= 0) wipe(f.letters[best].map((ch, c) => [best, c]), true);
                f.word = null;
                break;
            }
            case "bake": {                                       // Sun Bake: your word's right letters set hard, its wrong ones crumble
                const cur = currentMyEntry();
                if (!cur) break;
                const cells = Game.cellsOf(cur).filter(([r, c]) => !Game.isLocked(r, c) && g.letters[r][c]);
                Game.setLetters(cells.filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]).map(([r, c]) => [r, c, ""]));
                Game.fillCells(cells.filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]));
                break;
            }
            case "core": f.buff.core = 30; f.coreN = 0; break;                  // Magma Core: see the typing handler
            case "embers": f.buff.embers = 15; break;                          // Ember Trail: see the typing handler
            case "vent": {                                       // Vent: your combo, spent as heat on the boss's board
                const k = Math.min(10, Math.max(1, f.combo || 0) * 2);
                wipe(bossFilled().sort(() => Math.random() - 0.5).slice(0, k), true);
                floatText(`Vented ${k} letters off its board 🌋`);
                f.combo = 0;
                break;
            }
            case "lamp": {                                       // Lava Lamp: wrong letters float up their column like wax and settle where they belong, or melt
                const shuffle = list => list.sort(() => Math.random() - 0.5), sol = g.puzzle.solution, id = ([r, c]) => r + "," + c;
                const wrong = shuffle(scopeAll().filter(([r, c]) => g.letters[r][c] && g.letters[r][c] !== sol[r][c] && !Game.isLocked(r, c))).slice(0, 8);
                const taken = new Set<any>(), gone = [], homes = [];
                for (const from of wrong) {
                    const letter = g.letters[from[0]][from[1]];
                    const home = scopeAll().filter(([r, c]) => c === from[1] && r < from[0] && sol[r][c] === letter && g.letters[r][c] !== letter && !Game.isLocked(r, c) && !taken.has(r + "," + c))
                        .sort((a, b) => b[0] - a[0])[0];
                    gone.push([from[0], from[1], ""]);
                    const el = Game.cellEl(from[0], from[1]);
                    if (el) Powers.aura(el, ["🫧", "✨"], "rise", 6, 600);
                    if (home) { taken.add(id(home)); homes.push(home); }
                }
                if (!wrong.length) homes.push(...shuffle(scopeAll().filter(([r, c]) => !g.letters[r][c])).slice(0, 2));
                if (gone.length) Game.setLetters(gone);
                if (homes.length) Game.fillCells(homes);
                homes.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) U.restart(el, "waxed"); });
                floatText(!wrong.length ? "Nothing to melt: the wax fills in" : homes.length ? `${homes.length} settled into place` : "The wrong letters melted away");
                break;
            }
            case "ghost": max("ghost", 12); f.ghostN = 0; break;
            case "hot": f.buff.hot = 20; break;
            case "lavafloor": max("lava", 15); break;
            case "fireup": f.buff.fireup = 20; break;                               // Fire Up: wrong letters burn away as you type
            case "blackhole": {                                 // the 5 letters nearest the middle
                const m = (f.puzzle.size - 1) / 2;
                wipe(bossFilled().sort((a, b2) => Math.hypot(a[0] - m, a[1] - m) - Math.hypot(b2[0] - m, b2[1] - m)).slice(0, 5), true);
                break;
            }
            case "reverse": max("reverse", 6); f.revAcc = 0; break;
            case "wormhole": max("worm", 10); f.wormFrom = f.log.length; break;
            // the Celestial Rift
            case "constellation": Game.fillCells(crossings().slice(0, 4)); break;
            case "wish": f.wish = true; break;
            case "purify": {                                             // Purifying Light: up to 3 of your wrong letters turn right
                const cells = wrongMine().sort(() => Math.random() - 0.5).slice(0, 3);
                Game.setLetters(cells.map(([r, c]) => [r, c, g.puzzle.solution[r][c]]));
                cells.forEach(([r, c], i) => setTimeout(() => { const el = Game.cellEl(r, c); if (el) U.restart(el, "flip"); }, i * 120));
                floatText(`${cells.length} wrong letter${cells.length === 1 ? "" : "s"} made right ✨`);
                break;
            }
            case "chorus": f.buff.chorus = 20; f.chorusN = 0; floatText("The chorus sings along: right letters echo 🎶"); break;   // Angel Chorus: see the typing handler
        }
        if (g.solved) return;
    }
    // Constellation: squares where two unfinished words cross (and the letter there isn't right yet)
    function crossings() {
        const g = Game.state, out = [];
        const open = e => e && Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]);
        scopeAll().forEach(([r, c]) => {
            if (Game.isLocked(r, c) || g.letters[r][c] === g.puzzle.solution[r][c]) return;
            if (open(g.acrossAt[r][c]) && open(g.downAt[r][c])) out.push([r, c]);
        });
        return out.sort(() => Math.random() - 0.5);
    }
    // the squares that changed since a snapshot, with their old letters (for the spells)
    function bossChanges(before) {
        const f = fight, out = [];
        before.forEach((row, r) => row.forEach((ch, c) => { if (ch && ch !== "." && ch !== BLOT && f.letters[r][c] !== ch && f.cells) out.push({ el: f.cells[r][c], ch }); }));
        return out;
    }
    function myChanges(before) {
        const g = Game.state, out = [];
        before.forEach((row, r) => row.forEach((ch, c) => { if (g.letters[r][c] !== ch) out.push({ el: Game.cellEl(r, c), ch: ch || g.letters[r][c] }); }));
        return out;
    }
    // Chomper: a pixel monster eats along the boss's board in a zigzag, one square at a time
    function chomp() {
        const f = fight, n = f.puzzle.size, path = [];
        const startTop = Math.random() < 0.5;
        for (let i = 0; i < n; i++) {
            const r = startTop ? i : n - 1 - i;
            for (let j = 0; j < n; j++) path.push([r, i % 2 ? n - 1 - j : j]);
        }
        let eaten = 0, step = 0;
        const t = setInterval(() => {
            if (fight !== f || f.over || eaten >= 5 || step >= path.length) { clearInterval(t); return; }
            const [r, c] = path[step++];
            const cell = f.cells && f.cells[r][c];
            if (cell && !cell.classList.contains("block")) {
                cell.classList.add("chomped");
                setTimeout(() => cell.classList.remove("chomped"), 250);
            }
            if (real(r, c)) { wipe([[r, c]], true); eaten++; Sound.tone({ f: eaten % 2 ? 300 : 500, f2: 200, type: "square", d: 0.07, v: 0.04 }); }
            drawFight();
        }, 70);
    }
    // Cheat Code: the answer appears over your selected word for a moment
    function flashAnswer(e) {
        const g = Game.state;
        if (!e) return;
        for (const [r, c] of Game.cellsOf(e)) {
            const cell = Game.cellEl(r, c);
            if (!cell || g.letters[r][c] === g.puzzle.solution[r][c]) continue;
            const ghost = U.el("span", { class: "cheat-ltr", text: g.puzzle.solution[r][c] });
            cell.appendChild(ghost);
            setTimeout(() => ghost.remove(), 2500);
        }
    }
    // ---- the boss's turn to be mean: first a wind-up (finish a word to block it), then the attack lands ----
    // Each boss has 5 moves, the Cursed Angel 10; it picks one at
    // random, never the same one twice in a row.

    // ---------------------------------------------------------------------------------------------
    // Counterplay. Besides blocking with a word, every move has its own way to fight back:
    //   - INTERCEPTS: during the wind-up a drawn target appears; click it in time and the move is cancelled and
    //     turned back on the boss
    //   - your progress protects you: finished (right) words resist the move
    //   - once it lands, you can break it: brush snow off, cut thorns, wipe ink, repair glitched letters...
    // ---------------------------------------------------------------------------------------------
    // the few words said in a fight about how to get out of each move
    const COUNTER = {
        cluster: "Click every acorn", thieves: "Catch each squirrel 2×", pinecones: "Wait it out", hoardcount: "Finish more words", sentry: "Type carefully", rootbind: "Type 2 right letters",
        barnacles: "Click each one 2×", breath: "Catch the bubbles", tsunami: "Click letters to anchor", stormeye: "Type inside the eye", clam: "Click it while open", siren: "Finish 2 words", sinkhole: "Click where it started",
        tremor: "Type calmly", excavate: "Brush the sand off", scales: "Even up the two halves", heatrise: "Finish the top rows", molten: "Retype before it melts", 
        trident: "Break the trident", tornado: "Click it 4×", sanddive: "Click off the sand", sandball: "Click the ball 3×", lavacols: "Finish a word through it",
        stash: "Click each mound 3×", splinter: "Mind your Backspace", shellgame: "Click a swapped square", nibble: "Click a clue", maelstrom: "Finish 2 words", undertow: "Finish a word the other way",
        drown: "Retype them", quicksand: "Finish words fast", hourglass: "Finish a word", wraps: "Finish words to unwrap",
        crust: "Click it 5×", boulder: "Drag the rocks off", prism: "Finish 2 words", heart: "Strike it on the beat", faultline: "Click the crack 2×", slag: "Click each 2×", fuse: "Finish a word", overload: "Click the target", remote: "Switch words before it locks", keyswap: "Finish 2 words", sweep: "Type ahead of the line", download: "Type right letters", reels: "Stop each on its letter", frags: "Drag the shards home", bitflip: "Click a flipped square",
        overvolt: "Click the gauge", rubout: "Click the eraser", crumple: "Click a fold", inkblot: "Click the blot 6×", nobackspace: "Click the cap",
        fakecheck: "Click a marked square", thorns: "Click a thorn 4×", petals: "Click the clues 6×", minion: "Click the aphid", drain: "Finish 2 words", seal: "Click the weeds 7×",
        hoot: "Click a clue", acorns: "Click the branch", darkcreep: "Finish words", ambush: "Catch the feather", steal: "Slap the paw", sour: "Finish words",
        sticky: "Double-click the board 2×", jitter: "Keep solving", bubble: "Click the gum 3×", fumble: "Finish words", ink: "Click the board", whirl: "Click the whirlpool",
        tidal: "Finish Across words", backwards: "Finish words", shrink: "Click the board 6×", freeze: "Click the icicle 3×", whiteout: "Click the snow", avalanche: "Finish words",
        slowmo: "Type right letters", shatter: "Click the board", lightning: "Click the spark", downpour: "Click running letters", halffog: "Finish bottom Across words", quake: "Finish words",
        ward: "Click the boss 5×", gale: "Click the gust", twister: "Half-solve your word", upside: "Double-click the board 2×", flicker: "Click a cloud", haste: "Click the wings",
        riddle: "Click a clue", sandblast: "Click the jet 2×", mirageclue: "Click the clue bar", shift: "Click the slid word", curse: "Finish a word", mirror: "Double-click the board",
        confetti: "Click a pile", clueswap: "Click a clue", bomb: "Type its right letter", taunt: "Finish the word", glitch: "Click a glitched square", lag: "Click the wheel 3×",
        comboban: "Finish 2 words", echo: "Right letters hold", mask: "Click a letter", haunting: "Type the word right, in order", banshee: "Drag salt onto its path", graveyard: "Finish a word to clear its stones",
        rod: "Don't stand on the ring", hail: "Click each hailstone",
        vane: "Type right letters to wear the twister down", barrel: "Swipe the biplane 3×", clouds: "Click each cloud", drones: "Finish the marked words",
        enigma: "Retype the right letter on each seal", scarabs: "Swipe the scarabs", twin: "Finish the word to see its true clue", sandwall: "Click a buried square 2×", stinger: "Type the square's right letter",
        carousel: "Click the row to brake it", balloons: "Swipe the balloons, not the bomb", shells: "Click the cup with the ball",
        deadpix: "Click each dead pixel", idle: "Keep typing right letters", beat: "Press keys on the beat",
        lavabomb: "Click each bomb in the air",
        flareburst: "Click each flare while it charges", orbit: "Click each letter as it passes",
        books: "Swipe the books", scraps: "Drag each scrap back",
        quiz: "Finish the hooted word", peck: "Finish a word through the column", fireflies: "Stay near a firefly; finish a word to settle one", barrage: "Click a falling piece; finished words are safe", trellis: "Finish a word to wilt a bud, or pluck an open rose", fig: "Click the root's pale tip", erasers: "Finish the top letter's word", underline: "Finish the underlined word", chase: "Click the eraser to knock it back", creases: "Drag along a crease", blotter: "Drag the blotter over the ink", circles: "Scribble out each circle", appeal: "Click each mark", hedge: "Click each thorn to prune it", brush: "Brush the petals away", aphids: "Type on an aphid", vine: "Click the vine's head", weeds: "Drag each weed off", jumble: "Tap the words in order", pinball: "Click each acorn", lantern: "Type right letters for light", swoop: "Click each shadow", raid: "Catch the squirrel", splat: "Rub each splat clean", honey: "Mash a key to pull free", gumdrops: "Pop them, rub off the rest", bloat: "Finish the sealed word", butter: "Drag the butter to the plate", tentacle: "Drag its tip away", plughole: "Drag the cork into the eye", crabs: "Swipe each crab off", current: "Finish the row", crush: "Type right letters", cubes: "Right letter 3 times", drifts: "Drop the shovel on each drift", icicles: "Snap each icicle off", cold: "Finish a word to thaw your hands", plates: "Drag each plate back", acornhaul: "Click each acorn, or finish its word", walnuts: "Click the shell that hid the glowing square", tuner: "Drag the dial until the picture holds", static: "Click the board 5×",
        autocorrect: "Retype what it changes", lasers: "Finish 2 words", captcha: "Tap the letter it asks for", powerdrain: "Don't stop typing", factory: "Hit Cancel 2×",
        gaze: "Don't type while it looks", wildfire: "Click the flames", eggs: "Click eggs 3× before they hatch", devour: "Click the jaws 3×", powerup: "Click the vent 3×",
        gravity: "Click the board 6×", flare: "Click the flare", collapse: "Click the star 2×", snapfinish: "Click the gate 2×", vowels: "Finish words", judgment: "Click the halo 2×",
        wings: "Finish words", holylight: "Finish 3 words", scripture: "Click the clues 5×", tithe: "Finish 2 words", lance: "Click the lance 2×", decree: "Type around it",
        ascend: "Click each bird 3×", trumpet: "Click the trumpet 2×", penance: "Type 6 right in a row"
    };
    // the boss gets a taste of its own move
    const bossBlind = s => { fight.boss.blind = Math.max(fight.boss.blind || 0, s); };
    const bossStun = s => { fight.boss.freeze = Math.max(fight.boss.freeze || 0, s); };
    const bossSlow = s => { fight.boss.slow = Math.max(fight.boss.slow || 0, s); };
    const bossLose = n => { wipe(bossFilled().sort(() => Math.random() - 0.5).slice(0, n), true); refreshDone(); };
    // Judgment Rays turned back: the boss's fullest row(s) go
    function bossLoseRows(k) {
        const f = fight, rows = f.letters.map((row, r) => [r, row.filter(ch => ch && ch !== "." && ch !== BLOT).length]).sort((a, b) => b[1] - a[1]).slice(0, k).map(([r]) => r);
        const cells = bossFilled().filter(([r]) => rows.includes(r));
        wipe(cells, true);
        refreshDone();
        return cells.length;
    }
    // Seraph's Lance turned back: the boss's fullest column goes
    function bossLoseCol() {
        const f = fight, n = f.letters.length, counts = [];
        for (let c = 0; c < n; c++) counts.push([c, f.letters.filter(row => row[c] && row[c] !== "." && row[c] !== BLOT).length]);
        const col = counts.sort((a, b) => b[1] - a[1])[0][0], cells = bossFilled().filter(([, c]) => c === col);
        wipe(cells, true);
        refreshDone();
        return cells.length;
    }
    const bossLoseWord = () => { const f = fight, e = f.word || f.done[f.done.length - 1]; if (e) wipe(Game.cellsOf(e), true); f.word = null; refreshDone(); };
    // squares in words you've got right (they resist some moves)
    const safeCells = () => (Game.state.puzzle ? doneCells() : new Set<any>());
    // the rows that have a finished (right) Across word
    function doneAcrossRows() {
        const g = Game.state, rows = new Set<any>();
        if (!g.puzzle) return rows;
        for (const e of g.puzzle.across) if (Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])) rows.add(e.row);
        return rows;
    }
    // INTERCEPTS: where the target appears (a container and a spot in it, in %), what it looks like, how many clicks, the payback
    const ICON = {
        sun: '<circle cx="32" cy="32" r="14" fill="#fff6c0"/><g stroke="#ffd23f" stroke-width="5" stroke-linecap="round">' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<line x1="${32 + Math.cos(a) * 20}" y1="${32 + Math.sin(a) * 20}" x2="${32 + Math.cos(a) * 28}" y2="${32 + Math.sin(a) * 28}"/>`; }).join("") + '</g>',
        eraser: '<rect x="8" y="20" width="30" height="24" rx="5" fill="#ff9fb4" stroke="#2b2233" stroke-width="3"/><rect x="36" y="20" width="20" height="24" rx="3" fill="#4f86d9" stroke="#2b2233" stroke-width="3"/>',
        cap: '<rect x="20" y="10" width="24" height="40" rx="8" fill="#2b2233"/><rect x="24" y="14" width="6" height="30" rx="3" fill="#5a5070"/><rect x="18" y="46" width="28" height="8" rx="3" fill="#151020"/>',
        branch: '<path d="M4 20 Q32 12 60 22" stroke="#6b4219" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="22" cy="34" rx="7" ry="9" fill="#b5732e" stroke="#2b2233" stroke-width="2"/><path d="M14 28 Q22 20 30 28 Z" fill="#6b4219"/><ellipse cx="42" cy="36" rx="7" ry="9" fill="#b5732e" stroke="#2b2233" stroke-width="2"/><path d="M34 30 Q42 22 50 30 Z" fill="#6b4219"/>',
        feather: '<path d="M14 54 Q20 20 50 8 Q44 36 14 54 Z" fill="#f2ece4" stroke="#8a7a8a" stroke-width="2"/><path d="M14 54 L44 16" stroke="#8a7a8a" stroke-width="2"/>',
        paw: '<ellipse cx="32" cy="40" rx="14" ry="11" fill="#8a5a2b"/><circle cx="18" cy="24" r="6" fill="#8a5a2b"/><circle cx="28" cy="18" r="6" fill="#8a5a2b"/><circle cx="38" cy="18" r="6" fill="#8a5a2b"/><circle cx="47" cy="24" r="6" fill="#8a5a2b"/>',
        spiral: '<path d="M32 32 m0 -4 a4 4 0 1 1 -4 4 a8 8 0 1 1 8 8 a12 12 0 1 1 -12 -12 a16 16 0 1 1 16 16" stroke="#2a8fd6" stroke-width="5" fill="none" stroke-linecap="round"/>',
        icicle: '<path d="M14 8 L50 8 L44 16 L38 52 L32 18 L26 44 L20 16 Z" fill="#cfeeff" stroke="#7fbfe8" stroke-width="2"/>',
        spark: '<path d="M36 4 L14 36 L30 36 L24 60 L50 24 L34 24 Z" fill="#ffe066" stroke="#2b2233" stroke-width="2.5" stroke-linejoin="round"/>',
        swirl: '<path d="M8 24 Q28 8 48 20 Q60 28 48 34 Q38 38 40 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M6 42 Q26 32 44 42" stroke="#dfeaff" stroke-width="4" fill="none" stroke-linecap="round"/>',
        wings: '<path d="M32 32 Q14 10 4 18 Q8 30 32 36 Z" fill="#fff" stroke="#9aa3b5" stroke-width="2"/><path d="M32 32 Q50 10 60 18 Q56 30 32 36 Z" fill="#fff" stroke="#9aa3b5" stroke-width="2"/>',
        jet: '<rect x="6" y="22" width="30" height="20" rx="4" fill="#a8743a" stroke="#2b2233" stroke-width="2.5"/><rect x="34" y="26" width="16" height="12" fill="#c9a43a" stroke="#2b2233" stroke-width="2.5"/><circle cx="56" cy="28" r="2.5" fill="#d9a35c"/><circle cx="59" cy="34" r="2" fill="#d9a35c"/><circle cx="55" cy="38" r="2.5" fill="#ecc68e"/>',
        wheel: Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${32 + Math.cos(a) * 18}" cy="${32 + Math.sin(a) * 18}" r="5" fill="#2bf0ff" opacity="${0.25 + i * 0.1}"/>`; }).join(""),
        hand: '<path d="M18 56 L18 28 Q18 22 23 22 Q27 22 27 28 L27 14 Q27 9 31 9 Q35 9 35 14 L35 24 Q35 19 39 19 Q43 19 43 25 L43 30 Q43 26 47 26 Q51 26 51 32 L50 46 Q48 56 38 58 Z" fill="#effffa" stroke="#7fd8c0" stroke-width="2.5"/>',
        bar: '<rect x="4" y="20" width="56" height="24" rx="6" fill="#3f4855" stroke="#2b2233" stroke-width="2.5"/><rect x="8" y="26" width="26" height="12" rx="3" fill="#7ae0ff"/><text x="47" y="37" font-size="11" font-weight="900" text-anchor="middle" fill="#ff5c6c" font-family="sans-serif">X</text>',
        target: '<circle cx="32" cy="32" r="24" fill="#ff6a00" opacity=".25"/><circle cx="32" cy="32" r="22" fill="none" stroke="#ff3d00" stroke-width="4"/><circle cx="32" cy="32" r="12" fill="none" stroke="#ff3d00" stroke-width="4"/><circle cx="32" cy="32" r="4" fill="#ff3d00"/>',
        gauge: '<circle cx="32" cy="34" r="22" fill="#e8e2d8" stroke="#2b2233" stroke-width="3"/><path d="M14 34 A18 18 0 0 1 50 34" stroke="#ff3d00" stroke-width="5" fill="none"/><line x1="32" y1="34" x2="46" y2="22" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/><rect x="26" y="6" width="12" height="8" fill="#8a95a3" stroke="#2b2233" stroke-width="2"/>',
        gate: '<ellipse cx="32" cy="32" rx="18" ry="24" fill="#1a0b3a" stroke="#c06bff" stroke-width="5"/><circle cx="28" cy="26" r="1.5" fill="#fff"/><circle cx="36" cy="38" r="1.5" fill="#fff"/><circle cx="32" cy="32" r="1" fill="#fff"/>',
        star: '<circle cx="32" cy="32" r="10" fill="#fff"/><circle cx="32" cy="32" r="18" fill="none" stroke="#c6b8ff" stroke-width="4" stroke-dasharray="6 5"/><circle cx="32" cy="32" r="26" fill="none" stroke="#8a6bff" stroke-width="2"/>',
        umbrella: '<path d="M8 30 Q32 2 56 30 Z" fill="#ff5c6c" stroke="#2b2233" stroke-width="2.5"/><path d="M32 30 L32 52 Q32 58 26 56" stroke="#2b2233" stroke-width="3" fill="none"/>',
        lance: '<path d="M32 4 L40 20 L34 20 L34 60 L30 60 L30 20 L24 20 Z" fill="#fff6d8" stroke="#c9902f" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 24 Q32 30 42 24" stroke="#ffd06b" stroke-width="3" fill="none"/><circle cx="32" cy="12" r="3" fill="#ffffff"/>',
        trumpet: '<path d="M6 30 L30 30 Q44 30 54 16 L58 16 L58 48 L54 48 Q44 34 30 34 L6 34 Z" fill="#ffd06b" stroke="#8a5a1a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="16" cy="32" r="3" fill="#8a5a1a"/><path d="M24 34 L24 42 L34 42" stroke="#8a5a1a" stroke-width="2.5" fill="none"/>',
        crack: '<path d="M6 14 L30 8 L25 24 L34 32 L23 44 L28 57 L8 50 Z" fill="#6b5146" stroke="#241410" stroke-width="3" stroke-linejoin="round"/><path d="M38 7 L58 15 L56 49 L36 58 L31 44 L43 32 L33 23 Z" fill="#8d6f60" stroke="#241410" stroke-width="3" stroke-linejoin="round"/><path d="M34 5 L29 23 L39 32 L27 44 L32 60" fill="none" stroke="#ff8a2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 5 L29 23 L39 32 L27 44 L32 60" fill="none" stroke="#fff1b0" stroke-width="1.8" stroke-linejoin="round"/>',
        jaws: '<path d="M6 26 Q32 -2 58 26 L50 24 L45 33 L39 23 L32 33 L25 23 L19 33 L14 24 Z" fill="#c8452a" stroke="#2b120a" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 40 Q32 68 58 40 L50 42 L45 33 L39 43 L32 33 L25 43 L19 33 L14 42 Z" fill="#c8452a" stroke="#2b120a" stroke-width="2.5" stroke-linejoin="round"/>',
        halo: '<ellipse cx="32" cy="30" rx="24" ry="9" fill="none" stroke="#ffd06b" stroke-width="7"/><ellipse cx="32" cy="30" rx="24" ry="9" fill="none" stroke="#fff6d8" stroke-width="2.5"/><path d="M50 24 l4 -4 m-2 8 l6 0" stroke="#2a0f5a" stroke-width="2"/><path d="M22 44 L32 58 L42 44" fill="#ffe7a3" opacity=".7"/>'
    };
    const LOOK_NAME = { sun: "flare", eraser: "eraser", cap: "marker cap", branch: "branch", feather: "feather", paw: "paw", spiral: "whirlpool", icicle: "icicle",
        spark: "spark", swirl: "gust", wings: "wings", jet: "sand jet", wheel: "loading wheel", hand: "ghost hand", bar: "reboot bar", target: "target", gauge: "pressure gauge",
        crack: "crack", jaws: "jaws", gate: "warp gate", star: "collapsing star", umbrella: "umbrella", halo: "halo", lance: "lance", trumpet: "trumpet" };
    const INTERCEPT = {
        rubout: { look: "eraser", hits: 2, back: () => { bossLose(3); return "You snatched the eraser: the boss's board loses 3 letters"; } },
        nobackspace: { look: "cap", hits: 1, back: () => { fight.boss.junk = (fight.boss.junk || 0) + 3; return "Capped! Its next 3 letters come out as ink blots"; } },
        acorns: { look: "branch", hits: 2, back: () => { bossStun(3); return "The acorns land on the owl: stunned for 3s"; } },
        ambush: { look: "feather", hits: 1, back: () => { bossStun(1.5); return "Caught the feather: no sneak attack"; } },
        steal: { look: "paw", hits: 1, back: () => { bossLose(2); return "Slapped away! The boss drops 2 of its letters"; } },
        whirl: { look: "spiral", hits: 2, back: () => { bossLoseWord(); return "You plugged the whirlpool: it swallows the Kraken's own word"; } },
        freeze: { look: "icicle", hits: 3, back: () => { bossStun(3); return "Icicle smashed: the Yeti is frozen instead (3s)"; } },
        lightning: { look: "spark", hits: 1, back: () => { bossLoseWord(); return "Grounded! The lightning strikes the boss's own word"; } },
        gale: { look: "swirl", hits: 2, back: () => { bossBlind(3); return "Gust broken: the dust blows into the knight's eyes (3s)"; } },
        haste: { look: "wings", hits: 2, back: () => { bossSlow(5); return "Wings clipped: it writes at a third of its speed for 5s"; } },
        sandblast: { look: "jet", hits: 2, back: () => { fight.boss.sand = Math.max(fight.boss.sand || 0, 6); return "The sand blows back: its letters keep blowing away (6s)"; } },
        lag: { look: "wheel", hits: 3, back: () => { bossStun(3); return "The boss lags instead: frozen for 3s"; } },
        factory: { look: "bar", hits: 2, back: () => { bossStun(4); return "Reset cancelled: the robot reboots itself (4s)"; } },
        devour: { look: "jaws", hits: 3, back: () => { bossLose(3); return "You pried its jaws apart: the wyrm drops 3 letters"; } },
        powerup: { look: "gauge", hits: 3, back: () => { bossStun(2); return "Pressure let out: the wyrm sputters (2s)"; } },
        flare: { look: "sun", hits: 1, back: () => { bossBlind(4); return "The flare is turned back: the Void is blinded for 4s"; } },
        collapse: { look: "star", hits: 2, back: () => { bossLose(3); return "Stabilised! The collapse pulls 3 letters out of the boss instead"; } },
        snapfinish: { look: "gate", hits: 2, back: () => { bossLoseWord(); return "Warp gate closed: the word it was on is lost"; } },
        ward: { look: "umbrella", hits: 2, back: () => { bossStun(1.5); return "You knocked the umbrella out of its hands"; } },
        judgment: { look: "halo", hits: 2, back: () => { const n = bossLoseRows(1); fight.rays = null; return `The rays turn on the angel: its own board loses a row (${n} letters)`; } },
        lance: { look: "lance", hits: 2, back: () => { const n = bossLoseCol(); fight.lanceCol = null; return `The lance turns on the angel: its own board loses a column (${n} letters)`; } },
        trumpet: { look: "trumpet", hits: 2, back: () => { bossLoseWord(); bossStun(1.5); return "You muffled the trumpet: the blast blows away the angel's own word"; } },
        // the secret worlds' bosses
        tornado: { look: "swirl", hits: 2, back: () => { bossLoseWord(); return "You broke up the tornado: it scatters one of the worm's own words"; } },
        sandball: { look: "spiral", hits: 3, back: () => { Game.giveLetters(3); return "You broke the sand ball: its letters are yours (3 right letters)"; } },
        maelstrom: { look: "swirl", hits: 2, back: () => { bossStun(2); return "The whirlpool turns on Poseidon: dizzy for 2s"; } },
        faultline: { look: "crack", hits: 2, back: () => { bossStun(2); return "You braced the fault: it splits under the Lava Beast instead (2s)"; } },
        overload: { look: "target", hits: 2, back: () => { const n = bossLoseDiagonals(); fight.xbeam = null; return `The beams turn on the machine: it loses both its diagonals (${n} letters)`; } },
        overvolt: { look: "gauge", hits: 2, back: () => { bossStun(4); return "You blew its fuse: the surge fries it instead (4s)"; } }
    };
    let interceptEl = null;
    // the target turns up somewhere random on the screen, drifts about, and jumps somewhere new after every hit
    //; later bosses' targets move faster
    const TARGET = 58;
    function randomSpot() {
        const m = 20 + TARGET / 2, top = 64;
        return { x: m + Math.random() * Math.max(1, innerWidth - 2 * m), y: top + m + Math.random() * Math.max(1, innerHeight - top - 2 * m) };
    }
    function spawnIntercept(f, mv) {
        removeIntercept();
        const it = INTERCEPT[mv.kind] && { ...INTERCEPT[mv.kind], ...(surged(f.world) ? { hits: 1 } : {}) };
        if (!it || f.windup < 1) return;                // Silent Wings: no warning, no target
        let left = it.hits, p = randomSpot(), a = Math.random() * Math.PI * 2, prev = performance.now();
        const speed = 45 + (f.si || 0) * 9, pace = U.pacer(60);
        const el = U.el("button", { type: "button", class: "counter-target look-" + it.look, "aria-label": "Counter: click the " + LOOK_NAME[it.look], title: "Click the " + LOOK_NAME[it.look],
            style: { "--c": bossOf(f.world).color },
            html: `<svg viewBox="0 0 64 64" aria-hidden="true">${ICON[it.look] || ICON.target}</svg><span class="ct-label">${it.hits > 1 ? `×${it.hits}` : "Click!"}</span><i class="ct-ring"></i>` });
        const place = () => { el.style.left = p.x.toFixed(1) + "px"; el.style.top = p.y.toFixed(1) + "px"; };
        const drift = now => {
            if (!el.isConnected) return;
            if (!pace(now)) { requestAnimationFrame(drift); return; }
            const dt = Math.min(0.05, (now - prev) / 1000), m = 20 + TARGET / 2;
            prev = now;
            a += (Math.random() - 0.5) * 3 * dt;
            p.x += Math.cos(a) * speed * dt; p.y += Math.sin(a) * speed * dt;
            if (p.x < m || p.x > innerWidth - m) { a = Math.PI - a; p.x = U.clamp(p.x, m, innerWidth - m); }
            if (p.y < 64 + m || p.y > innerHeight - m) { a = -a; p.y = U.clamp(p.y, 64 + m, innerHeight - m); }
            place();
            requestAnimationFrame(drift);
        };
        place();
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            if (fight !== f || f.pending !== mv) return;
            left--;
            Sound.tone({ f: 500 + (it.hits - left) * 160, f2: 900, d: 0.08, v: 0.12, type: "triangle" });
            const at = U.center(el);
            FX.burst({ x: at.x, y: at.y, n: 10, colors: ["#fff", bossOf(f.world).color], shape: "star", speed: [80, 220], gravity: 200, life: [0.3, 0.6], size: [2, 5] });
            if (left <= 0) { countered(f, mv, it); return; }
            el.querySelector(".ct-label").textContent = `×${left}`;
            p = randomSpot(); a = Math.random() * Math.PI * 2;         // it jumps away
            place();
            U.restart(el, "hop");
        });
        document.body.appendChild(el);
        if (U.motion() !== "still") requestAnimationFrame(drift);
        interceptEl = el;
    }
    function removeIntercept() { if (interceptEl) { interceptEl.remove(); interceptEl = null; } }
    function countered(f, mv, it) {
        const p = interceptEl ? U.center(interceptEl) : U.center(boardArea());
        removeIntercept();
        f.pending = null;
        f.windup = 0;
        f.counters = (f.counters || 0) + 1;
        const text = it.back();
        notice("🎯", "Countered", text, "good", 3000);
        Sound.sample("jingle-block", { v: 0.5 });
        FX.burst({ x: p.x, y: p.y, n: 40, colors: ["#fff", "#ffd23f", bossOf(f.world).color], shape: "star", speed: [150, 420], gravity: 200, life: [0.5, 1], size: [3, 7] });
        if (f.cells) Powers.aura(bossBoardEl(), ["💥", "✨"], "pop", 8, 900);
        speak(U.pick(["What?! My own move?!", "You... countered that?!", "Grr! Not fair!", "How did you see that coming?!"]), 2400);
        drawFight();
    }
    // breaking a move that's already landed: clicks on your board, your clues, the clue bar, the boss, the covers
    function boardClick(e) {
        if (!fightOn()) return;
        const f = fight, g = Game.state, cellEl = (e.target as any).closest(".cell");
        let r = -1, c = -1;
        if (cellEl && g.cells) g.cells.forEach((row, rr) => row.forEach((el, cc) => { if (el === cellEl) { r = rr; c = cc; } }));
        const id = r + "," + c, puff = (el, looks) => el && Powers.aura(el, looks, "pop", 6, 600);
        let hit = false;
        if (r >= 0) {
            if (f.nuts && f.nuts.some(n => n.r === r && n.c === c)) { f.nuts = f.nuts.filter(n => n.r !== r || n.c !== c); puff(cellEl, ["🌰", "✨"]); Sound.tone({ f: 500 + (6 - f.nuts.length) * 90, f2: 900, d: 0.09, v: 0.07, type: "triangle", boss: true }); if (!f.nuts.length) { f.me.cluster = 0; bossStun(2); floatText("All defused! The squirrel is stumped"); } hit = true; }
            if (f.fire && f.fire.has(id)) { f.fire.delete(id); puff(cellEl, ["💨"]); hit = true; }
            if (f.eggs && f.eggs.has(id)) { const egg = f.eggs.get(id); if (--egg.hits <= 0) { f.eggs.delete(id); puff(cellEl, ["💥"]); floatText("Egg cracked!"); } else { U.restart(cellEl, "shake"); Sound.tone({ f: 240 - egg.hits * 30, d: 0.08, v: 0.1, type: "sine", boss: true }); } hit = true; }
            if (f.lings && f.lings.some(l => l.r === r && l.c === c)) { f.lings = f.lings.filter(l => l.r !== r || l.c !== c); puff(cellEl, ["💥", "🔥"]); floatText("Squashed!"); hit = true; }
            if (f.barn && f.barn.has(id)) { const left = f.barn.get(id) - 1; if (left <= 0) { f.barn.delete(id); puff(cellEl, ["🐚"]); floatText("Barnacle knocked off! 🐚"); } else { f.barn.set(id, left); U.restart(cellEl, "shake"); } hit = true; }
            if (f.stash && f.stash.has(id)) { const s = f.stash.get(id); if (--s.hits <= 0) { f.stash.delete(id); Game.setLetters([[r, c, s.ch]]); puff(cellEl, ["🌰"]); floatText("Dug it up!"); } else { U.restart(cellEl, "shake"); puff(cellEl, ["🍂"]); } hit = true; }
            if (f.crust && f.crust.has(id)) { const left = f.crust.get(id) - 1; if (left <= 0) { f.crust.delete(id); puff(cellEl, ["💥"]); floatText("Cracked!"); } else { f.crust.set(id, left); U.restart(cellEl, "shake"); } hit = true; }
            if (f.slag && f.slag.has(id)) { const s = f.slag.get(id); if (--s.hits <= 0) { f.slag.delete(id); puff(cellEl, ["✨"]); floatText("Shattered!"); } else U.restart(cellEl, "shake"); hit = true; }
            if (f.wave && anchorTap(r, c)) hit = true;
            if (f.dig && f.dig.has(id)) { brush(r, c, 0.2); hit = true; }
            if (f.me.sinkhole > 0 && f.sinkCenter === id) { f.me.sinkhole = 0; f.sink = null; puff(cellEl, ["🟫"]); floatText("Sinkhole filled! 🟫"); hit = true; }
            if (f.snow && f.snow.has(id) && (f.me.whiteout > 0 || f.me.avalanche > 0)) { f.snow.delete(id); f.cleared = f.cleared || new Set<any>(); f.cleared.add(id); puff(cellEl, ["❄️"]); hit = true; }
            if (f.thorns && f.thorns.cells.has(id)) { f.thornHits = f.thornHits || {}; if ((f.thornHits[id] = (f.thornHits[id] || 0) + 1) >= 4) { f.thorns.cells.delete(id); puff(cellEl, ["🍂", "✂️"]); floatText("Thorn cut! ✂️"); } else U.restart(cellEl, "shake"); hit = true; }
            if (f.me.confetti > 0 && f.piles && f.piles.has(id)) { f.piles.delete(id); (f.swept = f.swept || new Set<any>()).add(id); puff(cellEl, ["🎉"]); hit = true; }
            if (f.me.flicker > 0 && cellEl.classList.contains("clouded")) { (f.clearSky = f.clearSky || new Set<any>()).add(id); cellEl.classList.remove("clouded"); puff(cellEl, ["☁️"]); hit = true; }
            if (f.me.mask > 0 && cellEl.classList.contains("masked")) { (f.decoded = f.decoded || new Set<any>()).add(id); puff(cellEl, ["✨"]); hit = true; }
            if (f.me.crumple > 0 && f.folds && f.folds.has(id)) { f.folds.delete(id); puff(cellEl, ["✨"]); hit = true; }
            if (f.drips && f.drips.some(d => d.r === r && d.c === c)) { f.drips = f.drips.filter(d => d.r !== r || d.c !== c); puff(cellEl, ["💧"]); hit = true; }
            if (f.redPen && f.redPen.some(([r2, c2]) => r2 === r && c2 === c)) {
                f.redPen = f.redPen.filter(([r2, c2]) => r2 !== r || c2 !== c);
                Game.markCells([[r, c]], false);
                f.exposed = (f.exposed || 0) + 1;
                puff(cellEl, ["✨"]);
                if (f.exposed === 2) { bossStun(2); floatText("Caught lying! Boss stunned 2s"); }
                hit = true;
            }
            if (f.glitched && f.glitched.has(id) && performance.now() < f.glitched.get(id).until) {
                const fix = f.glitched.get(id); f.glitched.delete(id);
                if (!Game.isLocked(r, c)) Game.setLetters([[r, c, fix.ch]]);
                puff(cellEl, ["✨"]); floatText("Repaired! 🔧"); hit = true;
            }
            if (f.shifted && performance.now() < f.shifted.until && f.shifted.cells.some(([r2, c2]) => r2 === r && c2 === c)) {
                Game.setLetters(f.shifted.cells.filter(([r2, c2]) => !Game.isLocked(r2, c2)).map(([r2, c2], i) => [r2, c2, f.shifted.letters[i]]));
                f.shifted = null; puff(cellEl, ["🟫"]); floatText("Slid back! 🐪"); hit = true;
            }
        }
        // the moves you break by working at the whole board
        const tap = (k, n, msg) => { if (f.me[k] > 0) { f.taps = f.taps || {}; if ((f.taps[k] = (f.taps[k] || 0) + 1) >= n) { f.me[k] = 0; f.taps[k] = 0; floatText(msg); applyMe(); } hit = true; } };
        tap("inkblot", 6, "Blot wiped! 🧽");
        tap("static", 5, "Static cleared! 📺");
        tap("shrink", 6, "Pressure pushed back! 🌊");
        tap("gravity", 6, "Gravity well broken! 🪐");
        if (f.me.ink > 0) { f.me.ink = Math.max(0, f.me.ink - 0.8); hit = true; }
        if (f.me.shatter > 0) { f.me.shatter = Math.max(0, f.me.shatter - 1); hit = true; }
        if (hit) { applyMe(); drawFight(); }
    }
    function boardDoubleClick() {
        if (!fightOn()) return;
        const f = fight;
        f.taps = f.taps || {};
        for (const [k, msg] of [["mirror", "Mirror broken! 🪞"], ["upside", "Flipped back! ✈️"], ["sticky", "Unstuck! 🍯"]]) if (f.me[k] > 0) {
            if ((f.taps[k] = (f.taps[k] || 0) + 1) >= 2) { f.me[k] = 0; f.taps[k] = 0; floatText(msg); }     // two double-clicks
            else floatText("Once more!");
        }
        applyMe(); drawFight();
    }
    function clueClick(e) {
        if (!fightOn()) return;
        const f = fight, li = (e.target as any).closest(".clues li");
        if (f.me.scripture > 0 && (e.target as any).closest(".clue-col.stolen")) {
            e.preventDefault(); e.stopPropagation();
            f.taps = f.taps || {};
            const col = (e.target as any).closest(".clue-col.stolen");
            U.restart(col, "shake");
            Sound.tone({ f: 420 + (f.taps.scripture || 0) * 90, f2: 300, d: 0.08, v: 0.1, type: "triangle" });
            if ((f.taps.scripture = (f.taps.scripture || 0) + 1) >= 5) { f.me.scripture = 0; f.taps.scripture = 0; bossStun(2); floatText("Scripture taken back! The angel is stunned 2s 📜"); }
            applyMe(); drawFight();
            return;
        }
        if (f.me.petals > 0) { f.taps = f.taps || {}; if ((f.taps.petals = (f.taps.petals || 0) + 1) >= 6) { f.me.petals = 0; f.taps.petals = 0; floatText("Petals swept away! 🌸"); } }
        if (!li) { applyMe(); return; }
        const items = [...document.querySelectorAll(".clues li")], i = items.indexOf(li);
        if (CLUE_TRICKS.some(k => k !== "scraps" && f.me[k] > 0) && i >= 0) { (f.fixedClues = f.fixedClues || new Set<any>()).add(i); Powers.aura(li, ["✨"], "pop", 4, 500); }
        rewriteClues();
        applyMe();
    }
    function portraitClick() {
        if (!fightOn()) return;
        const f = fight;
        f.taps = f.taps || {};
        if (f.boss.ward && (f.taps.ward = (f.taps.ward || 0) + 1) >= 5) { f.boss.ward = 0; f.taps.ward = 0; floatText("Umbrella torn! ☂️"); Powers.aura(portraitEl(), ["💧"], "pop", 8, 700); }
        drawFight();
    }
    function coverClick(e) {
        const cov = (e.target as any).closest(".ab-cover");
        if (!cov || !fightOn()) return;
        const f = fight, k = "seal";
        f.taps = f.taps || {};
        U.restart(cov, "shake");
        Sound.tone({ f: 300 + (f.taps[k] || 0) * 80, f2: 200, d: 0.07, v: 0.12, type: "square" });
        if ((f.taps[k] = (f.taps[k] || 0) + 1) >= 7) { f.me[k] = 0; f.taps[k] = 0; floatText("Weeds torn off! 🌿"); }
        drawFight();
    }
    document.querySelector(".board-wrap").addEventListener("click", boardClick, true);
    document.querySelector(".board-wrap").addEventListener("dblclick", boardDoubleClick, true);
    document.querySelector(".clues").addEventListener("click", clueClick, true);
    mirrorClues();
    document.getElementById("clue-bar").addEventListener("click", () => { if (fightOn() && fight.me.mirageclue > 0) { fight.me.mirageclue = 0; fight.mirage = null; floatText("Mirage dispelled! 🌅"); applyMe(); } }, true);
    document.addEventListener("click", e => { if ((e.target as any).closest(".bp-portrait")) portraitClick(); else if ((e.target as any).closest(".ab-cover")) coverClick(e); }, true);
    // a right word finished: some moves can't stand that
    function counterOnWord() {
        const f = fight, now = performance.now();
        f.taps = f.taps || {};
        if (f.me.nibble > 0) { f.me.nibble = 0; floatText("The squirrel scampered off!"); }
        if (f.me.undertow > 0 && f.lastMyWord && f.lastMyWord.length > 1) { const way = f.lastMyWord[0][0] === f.lastMyWord[1][0] ? "across" : "down"; if (way !== f.underDir) { f.me.undertow = 0; floatText("Pulled free of the undertow!"); } }
        if (f.me.hourglass > 0) { f.me.hourglass = 0; f.hourOn = false; floatText("Beat the hourglass!"); }
        if (f.me.wraps > 0 && f.wrapped) { f.wrapped = f.wrapped.filter(e => Game.cellsOf(e).some(([r, c]) => Game.state.letters[r][c] !== Game.state.puzzle.solution[r][c])).slice(1); if (!f.wrapped.length) f.me.wraps = 0; floatText("A clue unwrapped!"); }
        if (f.me.fuse > 0) { f.me.fuse = 0; f.fuseCells = null; floatText("Fuse snuffed!"); }
        if (f.me.wings > 0) { f.wingsBack = (f.wingsBack || 0) + 1; floatText("The wings pull back 🌑"); }
        if (f.me.lavacols > 0 && f.lava && f.lastMyWord) {                     // Lava Columns: a word through a column cools it
            const cooled = [...new Set<any>(f.lastMyWord.map(([, c]) => c))].filter(c => f.lava.has(c));
            cooled.forEach(c => f.lava.delete(c));
            if (cooled.length) floatText(f.lava.size ? "A column cooled! 🧊" : "The lava cooled! 🧊");
            if (!f.lava.size) f.me.lavacols = 0;
        }
        if (f.me.holylight > 0 && (f.holyShrink = (f.holyShrink || 0) + 1) >= 3) { f.me.holylight = 0; floatText("The light went out! 💫"); }
        for (const [k, msg] of [["drain", "Board watered! 🌱"], ["lasers", "Grid shut down! 🎯"], ["keyswap", "Your keys are back ⌨️"], ["siren", "The sirens fall silent 🐚"], ["maelstrom", "The whirlpool stills 🌊"], ["prism", "The prism shatters 💎"], ["tithe", "Tithe broken! 🪙"], ["ascend", "Your letters came back down 🕊️"]]) if (f.me[k] > 0) {
            if ((f.taps["w-" + k] = (f.taps["w-" + k] || 0) + 1) >= 2) { f.me[k] = 0; f.taps["w-" + k] = 0; floatText(msg); }   // two words
            else floatText("1 more word!");
        }
        if (f.me.taunt > 0) { f.me.taunt = 0; bossStun(2); floatText("Broke free! Boss stunned 2s"); }
        if (f.me.darkcreep > 0) f.me.darkcreep = Math.max(0, f.me.darkcreep - 1.5);
        if (f.me.comboban > 0) { f.banWords = (f.banWords || []).filter(t => now - t < 5000); f.banWords.push(now); if (f.banWords.length >= 2) { f.me.comboban = 0; f.banWords = []; floatText("Combo ban broken! 💢"); } }
    }

    function windUp(chained = false, forced = null) {
        const f = fight, moves = Powers.MOVES[f.world] || Powers.MOVES.paper;
        let i = forced ? Math.max(0, moves.indexOf(forced)) : Math.floor(Math.random() * moves.length);
        if (moves.length > 1 && i === f.lastMove) i = (i + 1 + Math.floor(Math.random() * (moves.length - 1))) % moves.length;
        f.lastMove = i;
        f.pending = forced || moves[i];
        f.pendingChained = chained;
        // Silent Wings: the next attack comes with (almost) no warning
        f.windup = f.ambush ? 0.4 : Math.max(f.th.windup * (chained ? 0.7 : 1), chained ? CHAIN_WINDUP_MIN : 0) * (f.buff.firewall > 0 ? 2 : 1);
        f.ambush = false;
        f.windupMax = f.windup;
        const kind = f.pending.kind;
        f.rays = kind === "judgment" ? rayRows() : null;             // Judgment Rays: the rows light up
        f.xbeam = kind === "overload" ? crossSpot() : null;          // Overload Cross: both diagonals light up
        f.lanceCol = kind === "lance" ? lanceCol() : null;           // Seraph's Lance: so does the column
        const portrait = portraitEl();
        if (portrait) U.restart(portrait, "charge");
        Powers.chargeSound(f.world);
        Powers.aura(portrait, [f.pending.icon], "orbit", 4, f.windup * 1000, bossOf(f.world).color);
        speak(chained ? `And ${f.pending.name}, too!` : `${f.pending.name}... get ready!`, 2400);
        if (Math.random() < 0.4) Mascot.say(U.pick([`${f.pending.name} is coming! Finish a word to block it!`, "Quick, finish a word!", "Block it! Any word will do!"]), { mood: "wow", hold: 2500 });
        spawnIntercept(f, f.pending);                          // its counter target, if it has one
        drawFight();
    }
    async function attack() {
        const f = fight, mv = f.pending, b = bossOf(f.world);
        f.pending = null;
        removeIntercept();
        const portrait = portraitEl();
        if (portrait) U.restart(portrait, "attack");
        const chain = () => { if (f.th.double && f.enraged && !f.pendingChained && !f.over) setTimeout(() => { if (fight === f && fightOn() && !f.pending && !(f.ult && f.ult.holding())) windUp(true); }, 900); };
        if (f.me.shield) {
            f.me.shield = 0;
            notice("📄", "Shielded", "", "good", 2000);
            Sound.play("right");
            drawFight();
            chain();
            return;
        }
        if (f.me.reflect) {
            f.me.reflect = 0;
            f.boss.freeze = Math.max(f.boss.freeze || 0, Math.max(4, mv.d * f.th.power));
            notice("🪞", "Bounced Back", "", "good", 2200);
            Sound.custom(Powers.ABILITIES.find(a => a.kind === "reflect").sound);
            Powers.aura(portrait, ["🧁", mv.icon], "pop", 10, 1200);
            speak("Wha-? It came BACK?!", 2000);
            drawFight();
            chain();
            return;
        }
        f.hits++;
        const selfMove = ["ambush", "ward", "haste", "powerup", "snapfinish", "overvolt"].includes(mv.kind);     // moves that power the boss up
        notice(mv.icon, selfMove ? `${b.name} Used ${mv.name}` : mv.name, selfMove ? "" : COUNTER[mv.kind] || "", "bad", 3200);
        FX.shake(9, 420);
        FX.flash(b.color, 380, 0.22);
        await U.wait(U.motion() === "still" ? 0 : 250);
        if (fight !== f || f.over || !fightOn()) return;
        await Powers.strike(f.world, mv, { fromEl: portrait || panel, toEl: selfMove ? (portrait || panel) : boardArea() });
        if (fight !== f || f.over || !fightOn()) return;
        const myBefore = Game.state.letters.map(r => [...r]);
        f.unmarked = false;
        hitMe(mv);
        if (f.buff.cache > 0 && f.cacheN > 0) {                  // Acorn Cache: what it just took snaps back
            const back = [], now = Game.state.letters;
            myBefore.forEach((row, r) => row.forEach((ch, c) => { if (ch && now[r][c] !== ch && back.length < f.cacheN && !Game.isLocked(r, c)) back.push([r, c, ch]); }));
            if (back.length) { Game.setLetters(back); f.cacheN -= back.length; floatText(`The cache gave back ${back.length} 🌰`); if (f.cacheN <= 0) f.buff.cache = 0; }
        }
        f.lastHit = { puzzle: Game.state.puzzle, before: myBefore, after: Game.state.letters.map(r => [...r]) };
        if (!f.unmarked) Game.markBossChanges(myBefore);    // what it erased or changed stays marked until you fix it (not buried or hoarded letters)
        if (!MV_OWN.has(mv.kind)) Spells.play("m-" + mv.kind, { cells: myChanges(myBefore), area: selfMove ? (portrait || panel) : document.getElementById("board"),
            from: U.center(portrait || panel), to: U.center(selfMove ? (portrait || panel) : document.getElementById("board")) });
        if (f.buff.silver > 0 && !selfMove) { Game.giveLetters(2); floatText("+2 right letters ☁️"); }           // Silver Lining
        if (f.buff.backlash > 0 && !selfMove) { const had = bossFilled().length; bossLose(surged(f.world) ? 8 : 4); floatText(`Backlash! The boss loses ${had - bossFilled().length} letters ⚡`); Powers.aura(bossBoardEl(), ["⚡", "💥"], "pop", 8, 800); }
        speak(U.pick(["Take that!", "Ha! Try writing now!", b.taunt]));
        applyMe();
        updateHp();
        drawFight();
        chain();
    }
    // what a boss move does to you (durations get longer with each boss, Frost Armor halves them, Pressure Build doubles one)
    const COUNTER_STATE = { confetti: "swept", flicker: "clearSky", mask: "decoded", fakecheck: "exposed", comboban: "banWords" };
    function hitMe(mv) {
        const f = fight, g = Game.state, armor = f.buff.armor > 0;
        if (COUNTER_STATE[mv.kind]) f[COUNTER_STATE[mv.kind]] = null;
        if (f.taps) { f.taps[mv.kind] = 0; f.taps["w-" + mv.kind] = 0; }
        const dur = mv.d * f.th.power * (armor ? 0.5 : 1) * (f.powerNext ? 2 : 1);
        const big = !!f.powerNext && mv.kind !== "powerup";
        if (mv.kind !== "powerup") f.powerNext = false;
        const open = () => scopeAll().filter(([r, c]) => !Game.isLocked(r, c));
        const filled = () => open().filter(([r, c]) => g.letters[r][c]);
        const shuffle = list => list.sort(() => Math.random() - 0.5);
        const ids = list => new Set<any>(list.map(([r, c]) => r + "," + c));
        const wordsOf = () => [...g.puzzle.across, ...g.puzzle.down];
        switch (mv.kind) {
            case "rod": f.me.rod = dur; bzRod(f, armor, big); break;                              // Lightning Rod: be off the ring when the bolt falls
            case "hail": f.me.hail = dur; bzHail(f, armor, big); break;                           // Hailstorm: click each hailstone in the air
            case "vane": f.me.vane = dur; bzVane(f, armor, big); break;                           // Twister: wind the vane's crank round to lock the direction
            case "barrel": f.me.barrel = dur; bzBarrel(f, armor, big); break;                     // Loop the Loop: swipe the biplane
            case "clouds": f.me.clouds = dur; bzClouds(f, armor, big); break;                     // Cloud Cover: click each cloud
            case "drones": f.me.drones = dur; bzDogfight(f, armor, big); break;                   // Dogfight: finish a drone's word to shoot it down
            case "enigma": f.me.enigma = dur; bzRiddle(f, armor, big); break;                      // Riddle: pick the right answer
            case "scarabs": f.me.scarabs = dur; bzScarabs(f, armor, big); break;                  // Scarab Swarm: swipe the scarabs
            case "twin": f.me.twin = dur; bzTwins(f, armor, big); break;                          // Twin Clues: drag the false clue away
            case "sandwall": f.me.sandwall = dur; bzWall(f, armor, big); break;                   // Sand Wall: click each buried square twice
            case "stinger": f.me.stinger = dur; bzStinger(f, armor, big); break;                  // Scorpion Sting: type the right letter on its square
            case "carousel": f.me.carousel = dur; bzCarousel(f, armor, big); break;               // Carousel Row: type when your square comes round, or brake it
            case "balloons": f.me.balloons = dur; bzBalloons(f, armor, big); break;               // Balloon Bunch: swipe the safe balloons
            case "shells": f.me.shells = dur; bzShells(f, armor, big); break;                     // Shells: click the cup with the ball
            case "deadpix": f.me.deadpix = dur; bzDeadpix(f, armor, big); break;                  // Dead Pixels: click each one to repair it
            case "idle": f.me.idle = dur; bzIdle(f, armor, big); break;                           // Idle Penalty: keep typing right letters
            case "beat": f.me.beat = dur; bzBeat(f, armor, big); break;                           // Beat Gate: only keys on the beat count
            case "lavabomb": f.me.lavabomb = dur; bzLavaBomb(f, armor, big); break;               // Lava Bomb: click each bomb before it lands
            case "flareburst": f.me.flareburst = dur; bzFlareBurst(f, armor, big); break;         // Flare Burst: click each flare while it charges
            case "orbit": f.me.orbit = dur; bzOrbit(f, armor, big); break;                        // Orbit Catch: click each letter as it passes
            case "chase": f.me.chase = dur; mvEraser(f, armor, big); break;                      // Eraser Chase: keep moving, or click it twice
            case "erasers": f.me.erasers = dur; mvErasers(f, armor, big); break;                  // Eraser Rain: finish the top letter's word
            case "underline": f.me.underline = dur; mvUnderline(f, armor, big); break;            // Red Underline: finish each underlined word
            case "creases": f.me.creases = dur; mvFold(f, armor, big); break;                     // Fold Lines: drag along each crease
            case "blotter": f.me.blotter = dur; mvBlot(f, armor, big); break;                    // Blotting Paper: drag it over the ink
            case "circles": f.me.circles = dur; mvCircles(f, armor, big); break;                 // Marker Circles: scribble each circle out
            case "appeal": f.me.appeal = dur; mvAppeal(f, armor, big); break;                    // Appeal: click each mark before its fuse is out
            case "hedge": f.me.hedge = dur; mvHedge(f, armor, big); break;                        // Thorn Hedge: click each thorn to prune it
            case "trellis": f.me.trellis = dur; mvTrellis(f, armor, big); break;                  // Rose Trellis: finish a word to wilt a bud, or pluck an open rose
            case "fig": f.me.fig = dur; mvFig(f, armor, big); break;                              // Strangler Fig: click each root's tip
            case "brush": f.me.brush = dur; mvBrush(f, armor, big); break;                        // Petal Storm: brush the petals off the clues
            case "aphids": f.me.aphids = dur; mvAphids(f, armor, big); break;                     // Aphid Swarm: type on an aphid to squash it
            case "vine": f.me.vine = dur; mvVine(f, armor, big); break;                           // Creeping Vine: click its head
            case "weeds": f.me.weeds = dur; mvWeeds(f, armor, big); break;                        // Weed Wrap: drag each weed off an ability
            case "jumble": f.me.jumble = dur; mvJumble(f, armor, big); break;                     // Jumbled Clues: tap the words back in order
            case "pinball": f.me.pinball = dur; mvPinball(f, armor, big); break;                  // Acorn Pinball: click each acorn
            case "lantern": f.me.lantern = dur; mvLantern(f, armor, big); break;                  // Nightfall: your typing is the light
            case "swoop": f.me.swoop = dur; mvSwoop(f, armor, big); break;                        // Talon Swoop: click each shadow before the owl lands
            case "raid": f.me.raid = dur; mvRaid(f, armor, big); break;                           // Stash Raid: catch the thief
            case "quiz": f.me.quiz = dur; mvQuiz(f, armor, big); break;                          // Hoot Quiz: finish the hooted word in time
            case "peck": f.me.peck = dur; mvPeck(f, armor, big); break;                          // Woodpecker: finish a word through the column
            case "fireflies": f.me.fireflies = dur; mvFireflies(f, armor, big); break;            // Fireflies: stay near a light; finish a word to settle one
            case "barrage": f.me.barrage = dur; mvBarrage(f, armor, big); break;                 // Owl Barrage: knock pieces away; finished words are safe
            case "splat": f.me.splat = dur; mvSplat(f, armor, big); break;                        // Sour Splat: rub each splat clean
            case "honey": f.me.honey = dur; mvHoney(f, armor, big); break;                        // Honey Pools: mash a key to pull free
            case "gumdrops": f.me.gumdrops = dur; mvDrops(f, armor, big); break;                  // Gumdrop Rain: pop them in the air, rub off the rest
            case "bloat": f.me.bloat = dur; mvBloat(f, armor, big); break;                        // Gum Bubble: finish the sealed word first
            case "butter": f.me.butter = dur; mvButter(f, armor, big); break;                     // Butter Slide: drag the butter onto the plate
            case "tentacle": f.me.tentacle = dur; mvTentacle(f, armor, big); break;               // Tentacle Grab: drag its tip away
            case "plughole": f.me.plughole = dur; mvDrain(f, armor, big); break;                        // Whirlpool Drain: drag the cork into its eye
            case "crabs": f.me.crabs = dur; mvCrabs(f, armor, big); break;                        // Crab Invasion: swipe each crab off
            case "current": f.me.current = dur; mvCurrent(f, armor, big); break;                  // Riptide: finish the row to anchor it
            case "crush": f.me.crush = dur; mvCrush(f, armor, big); break;                        // Crush Depth: right letters ease the squeeze
            case "cubes": f.me.cubes = dur; mvCubes(f, armor, big); break;                        // Ice Cubes: the right letter three times
            case "drifts": f.me.drifts = dur; mvDrifts(f, armor, big); break;                     // Snowdrift: drop the shovel on each drift
            case "icicles": f.me.icicles = dur; mvIcicles(f, armor, big); break;                  // Icicle Fall: snap them off before they drop
            case "cold": f.me.cold = dur; mvCold(f, armor, big); break;                           // Cold Hands: click the warmer
            case "plates": f.me.plates = dur; mvPlates(f, armor, big); break;                     // Ice Plates: drag each plate back
            case "acornhaul": f.me.acornhaul = dur; mvHaul(f, armor, big); break;                 // Acorn Haul: click each acorn, or finish its word
            case "walnuts": f.me.walnuts = dur; mvWalnuts(f, armor, big); break;                  // Walnut Shuffle: click the shell that hid the glowing square
            case "tuner": f.me.tuner = dur; mvTuner(f, armor, big); break;                        // Tune the Dial: drag the dial until the picture holds
            case "thorns": {
                const cells = shuffle(open().filter(([r, c]) => !g.letters[r][c])).slice(0, armor ? 2 : 3);
                f.thorns = { cells: ids(cells), t: dur };
                break;
            }
            case "acorns": {                                                     // swap pairs of your letters around
                const list = shuffle(filled());
                const sets = [];
                for (let i = 0; i + 1 < list.length && sets.length < (armor ? 1 : 2) * 2; i += 2) {
                    const [a, b2] = [list[i], list[i + 1]];
                    if (g.letters[a[0]][a[1]] === g.letters[b2[0]][b2[1]]) continue;
                    sets.push([a[0], a[1], g.letters[b2[0]][b2[1]]], [b2[0], b2[1], g.letters[a[0]][a[1]]]);
                }
                Game.setLetters(sets);
                break;
            }
            case "lightning": {                                                  // the word with the most of your letters in it
                let best = null, most = 0;
                for (const e of wordsOf()) {
                    const n = Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).length;
                    if (n > most) { most = n; best = e; }
                }
                if (best) Game.setLetters(Game.cellsOf(best).filter(([r, c]) => !Game.isLocked(r, c)).slice(0, armor ? 2 : 99).map(([r, c]) => [r, c, ""]));
                break;
            }
            case "glitch": {
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).slice(0, armor ? 2 : 3);
                f.glitched = new Map<any, any>(right.map(([r, c]) => [r + "," + c, { ch: g.puzzle.solution[r][c], until: performance.now() + 8000 }]));   // click one in time to repair it
                Game.setLetters(right.map(([r, c]) => [r, c, wrongLetter(g.puzzle.solution[r][c])]));
                break;
            }
            case "lag": {
                const back = [];
                for (let i = f.myLog.length - 1; i >= 0 && back.length < (armor ? 2 : 4); i--) {
                    const [r, c] = f.myLog[i];
                    if (g.letters[r][c] && !Game.isLocked(r, c) && !back.some(([r2, c2]) => r2 === r && c2 === c)) back.push([r, c, ""]);
                }
                Game.setLetters(back);
                break;
            }
            case "collapse": {
                const outs = [];
                for (const e of wordsOf()) {
                    const cells = Game.cellsOf(e);
                    if (!cells.every(([r, c]) => g.letters[r][c])) continue;
                    const loose = cells.filter(([r, c]) => !Game.isLocked(r, c) && !outs.some(([r2, c2]) => r2 === r && c2 === c));
                    if (loose.length) outs.push(U.pick(loose));
                    if (outs.length >= (armor ? 3 : 6)) break;
                }
                Game.setLetters(outs.map(([r, c]) => [r, c, ""]));
                break;
            }
            case "whiteout": f.snow = ids(shuffle(scopeAll()).slice(0, Math.ceil(scopeAll().length / 2))); f.me.whiteout = dur; break;
            case "avalanche": f.snow = new Set<any>(); f.me.avalanche = dur; break;                     // grows every second (see the clock)
            case "crumple": { const safe = safeCells(); f.folds = ids(shuffle(scopeAll().filter(([r, c]) => !safe.has(r + "," + c))).slice(0, Math.ceil(scopeAll().length * 0.35))); f.me.crumple = dur; break; }   // finished words don't fold
            case "confetti": f.piles = ids(shuffle(scopeAll()).slice(0, Math.ceil(scopeAll().length * 0.5))); f.me.confetti = dur; break;
            case "fakecheck": {                                                  // Red Pen: right letters marked wrong
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).slice(0, armor ? 2 : 4);
                f.redPen = right;
                Game.markCells(right, true);
                f.me.fakecheck = dur;
                break;
            }
            case "minion": {                                                     // Aphid: eats letters until you click it
                f.me.minion = dur;
                spawnMinion();
                break;
            }
            case "drain": f.me.drain = dur; f.combo = 0; floatText("Your board wilted! 🥀", false); break;     // Wilt: you can't see which word you're on
            case "steal": {
                const ids2 = readyAbilities(f.world).filter(id => usesOf(id) > 0);
                if (ids2.length) {
                    const id = U.pick(ids2);
                    spendUse(id);
                    save();
                    drawAbilityBar();
                    FX.toast({ icon: "🐿️", kicker: "STOLEN", title: abilityById[id as string].name, text: "The boss stole one use.", ms: 2400 });
                } else floatText("Nothing in the stash to steal 🐿️");
                break;
            }
            case "ambush": f.ambush = true; break;
            case "bubble": {                                                     // Gum Bubble: your word is sealed in gum
                const e = currentMyEntry();
                if (e) f.gum = { cells: ids(Game.cellsOf(e)), hits: 0, t: dur };
                break;
            }
            case "shift": {                                                      // Dune Shift: a word's letters slide over by one
                let best = null;
                for (const e of wordsOf()) {
                    const cells = Game.cellsOf(e);
                    if (cells.every(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)) && (!best || cells.length > Game.cellsOf(best).length)) best = e;
                }
                if (!best) best = wordsOf().find(e => Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).length >= 2);
                if (best) {
                    const cells = Game.cellsOf(best).filter(([r, c]) => !Game.isLocked(r, c));
                    const letters = cells.map(([r, c]) => g.letters[r][c]);
                    f.shifted = { cells, letters, until: performance.now() + 6000 };          // click it in time to slide it back
                    Game.setLetters(cells.map(([r, c], i) => [r, c, letters[(i + letters.length - 1) % letters.length]]));
                }
                break;
            }
            case "curse": f.curse = { t: dur, words: f.myWords || 0 }; break;
            case "bomb": {                                                       // Cannonball: defuse it with the right letter
                const spots = shuffle(open().filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]));
                if (spots.length) f.bombAt = { r: spots[0][0], c: spots[0][1], t: dur };
                break;
            }
            case "taunt": {                                                      // Ringmaster's Call: stuck on its word
                const e = U.pick(wordsOf().filter(w => Game.cellsOf(w).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]))) || currentMyEntry();
                if (e) {
                    const item = g.clueItems.get(e);
                    if (item) item.click();
                }
                f.tauntWord = e;
                f.me.taunt = dur;
                Game.render();
                break;
            }
            case "comboban": f.combo = 0; f.me.comboban = dur; break;
            // the Cursed Angel
            case "judgment": {                                                   // Judgment Rays: whole rows cleared (one with Frost Armor)
                const rows = (f.rays && f.rays.length ? f.rays : rayRows()).slice(0, armor ? 1 : 2);
                f.raysHit = rows;
                Game.setLetters(scopeAll().filter(([r, c]) => rows.includes(r) && g.letters[r][c] && !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
                f.rays = null;
                break;
            }
            case "wings": f.me.wings = dur; f.wingsMax = dur; f.wingsBack = 0; break;                 // Wings of Night: they close in from both sides
            case "holylight": f.me.holylight = dur; f.holyShrink = 0; f.holy = { x: 0.3 + Math.random() * 0.4, y: 0.3 + Math.random() * 0.4, a: Math.random() * 6.283 }; break;
            case "scripture": {                                                  // Stolen Scripture: the direction with more left to solve
                const left = dir => g.puzzle[dir].filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c])).length;
                f.stolenDir = left("down") > left("across") ? "down" : "across";
                f.me.scripture = dur;
                break;
            }
            case "tithe": f.me.tithe = dur; f.titheN = 0; break;
            case "lance": {                                                      // Seraph's Lance: a whole column (finished words hold with Frost Armor)
                const col = f.lanceCol != null ? f.lanceCol : lanceCol(), keep = armor ? safeCells() : new Set<any>();
                f.lanceHit = col;
                Game.setLetters(scopeAll().filter(([r, c]) => c === col && g.letters[r][c] && !Game.isLocked(r, c) && !keep.has(r + "," + c)).map(([r, c]) => [r, c, ""]));
                f.lanceCol = null;
                break;
            }
            case "decree": {                                                     // Divine Decree: the letter you still need most
                const need = {};
                scopeAll().forEach(([r, c]) => { const ch = g.puzzle.solution[r][c]; if (g.letters[r][c] !== ch && !Game.isLocked(r, c)) need[ch] = (need[ch] || 0) + 1; });
                const best = Object.entries<any>(need).sort((a, b) => b[1] - a[1])[0];
                if (best) { f.decree = best[0]; f.me.decree = DECREE_SECONDS * (armor ? 0.5 : 1); }   // always 10 s: no breaking it, you sit it out
                break;
            }
            case "ascend": f.me.ascend = dur; f.ascAcc = 0; setTimeout(() => sendBirds(f), U.motion() === "still" ? 0 : 900); break;   // Ascension: angel birds, then see the fight's tick
            case "trumpet": {                                                    // Trumpet Blast: the letters inside two words, out of order
                const safe = safeCells(), loose = ([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c), used = new Set<any>(), sets = [];
                let n = 0;
                for (const w of shuffle(wordsOf())) {
                    const cells = Game.cellsOf(w).filter(x => loose(x) && !used.has(x[0] + "," + x[1]));
                    const was = cells.map(([r, c]) => g.letters[r][c]);
                    if (new Set<any>(was).size < 2) continue;
                    let mixed = shuffle([...was]);
                    if (mixed.every((ch, i) => ch === was[i])) mixed = was.slice(1).concat(was[0]);
                    cells.forEach(([r, c], i) => { used.add(r + "," + c); if (mixed[i] !== was[i]) sets.push([r, c, mixed[i]]); });
                    if (++n >= (armor ? 1 : 2)) break;
                }
                Game.setLetters(sets);
                break;
            }
            case "penance": f.me.penance = dur; f.penStreak = 0; break;          // Penance: see the typing handler
            // the secret worlds' bosses
            case "cluster": {                                                    // Acorn Bomb: six little acorns, each on its own fuse
                const picks = [], count = armor ? 4 : 6, near = ([r, c]) => picks.some(([r2, c2]) => Math.abs(r - r2) + Math.abs(c - c2) < 3);
                const spots = shuffle(scopeAll());
                for (const p of spots) if (picks.length < count && !near(p)) picks.push(p);
                for (const p of spots) if (picks.length < count && !picks.includes(p)) picks.push(p);
                const fuse = 4.5 * (armor ? 1.4 : 1);
                f.nuts = picks.map(([r, c], i) => ({ r, c, t: fuse + i * 0.75, fuse: fuse + i * 0.75 }));
                f.me.cluster = fuse + count * 0.75 + 0.3;
                break;
            }
            case "thieves": f.me.thieves = dur; setTimeout(() => sendBirds(f, SQUIRREL), U.motion() === "still" ? 0 : 900); break;   // Thieving Squirrels
            case "trident": {                                                    // The Trident: stuck in your board, charging 5 letters (see seaTick)
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])), has = ids(right);
                const held = [...right, ...shuffle(filled().filter(([r, c]) => !has.has(r + "," + c)))].slice(0, armor ? 3 : 5);
                if (!held.length) break;
                const time = (armor ? 8 : 6) - (big ? 1.5 : 0);
                f.trident = { cells: held.map(([r, c]) => r + "," + c), hits: surged(f.world) ? 1 : big ? 4 : 3, time };
                f.me.trident = time;
                break;
            }
            case "tremor": f.me.tremor = dur; f.trem = { v: 0, max: armor ? 7.5 : 5.5 }; break;   // Tremor Sense: type calmly
            case "excavate": {                                                   // Excavation: letters under sand until brushed clean
                const picks = some(looseLetters(), armor ? 6 : 11);
                if (!picks.length) break;
                f.dig = new Map<any, any>(picks.map(([r, c]) => [r + "," + c, 0])); f.me.excavate = dur;
                break;
            }
            case "scales": f.scales = { tol: armor ? 3 : 1 }; f.me.scales = armor ? 15 : 12; break;   // The Pharaoh's Scales
            case "tornado":                                                      // Sand Tornado: loose on the board until clicked apart (see duneTick)
                f.funnel = { r: Math.floor(g.puzzle.size / 2), c: 0, held: [], hits: surged(f.world) ? 1 : big ? 5 : 4, step: 0.4, fling: 0 };
                f.me.tornado = dur;
                break;
            case "sanddive": {                                                   // Sand Dive: sand over half the board, and the worm takes 4 letters under it
                f.snow = ids(shuffle(scopeAll()).slice(0, Math.ceil(scopeAll().length / 2)));
                f.me.whiteout = dur;
                Game.setLetters(shuffle(filled().filter(([r, c]) => f.snow.has(r + "," + c))).slice(0, armor ? 2 : 4).map(([r, c]) => [r, c, ""]));
                break;
            }
            case "sandball": bossGain(armor ? 3 : 5); break;                      // Sand Ball: it wasn't broken in time
            case "pinecones": {                                                  // Pinecone Barrage: 4 letters in different words knocked out, the squares prickly
                const safe = safeCells(), used = new Set<any>(), picks = [];
                for (const [r, c] of shuffle(filled().filter(([r, c]) => !safe.has(r + "," + c)))) {
                    const e = wordsOf().find(w => Game.cellsOf(w).some(([r2, c2]) => r2 === r && c2 === c)), k = e ? e.direction + e.number : r + "," + c;
                    if (used.has(k)) continue;
                    used.add(k); picks.push([r, c]);
                    if (picks.length >= (armor ? 2 : 4)) break;
                }
                Game.setLetters(picks.map(([r, c]) => [r, c, ""]));
                f.prickly = ids(picks); f.me.pinecones = dur;
                break;
            }
            case "hoardcount": bossGain(Math.min(armor ? 3 : 6, wordsOf().filter(w => Game.cellsOf(w).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c])).length)); break;   // Hoard Count
            case "sentry": f.me.sentry = dur; break;                               // Squirrel Sentry: see the typing handler
            case "rootbind": f.me.rootbind = dur; f.rootWord = currentMyEntry(); f.rootN = 0; break;   // Root Bind: 2 right letters in your word to break free
            case "barnacles": f.barn = new Map<any, any>(shuffle(filled()).slice(0, armor ? 2 : 4).map(([r, c]) => [r + "," + c, 2])); f.barnAcc = 0; break;   // Barnacle Reef: click each twice; it spreads
            case "breath": f.me.breath = dur; f.air = { left: armor ? 12 : 8, max: armor ? 12 : 8, acc: 0.8 }; f.gasp = 0; break;   // Hold Your Breath
            case "tsunami": f.wave = { anchors: new Set<any>(), max: armor ? 6 : 4 }; f.me.tsunami = armor ? 9 : 7; break;   // Tsunami: anchor what you can
            case "stormeye": f.me.stormeye = dur; f.eye = { r: 1, c: 1, reach: 1, t: 0 }; moveEye(f); break;   // Eye of the Storm
            case "clam": {                                                       // Giant Clam: your best letters become its pearls
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])), has = ids(right);
                const pearls = [...right, ...shuffle(filled().filter(([r, c]) => !has.has(r + "," + c)))].slice(0, armor ? 2 : 4).map(([r, c]) => [r, c, g.letters[r][c]]);
                if (!pearls.length) break;
                f.clam = { pearls, open: false, t: 1.6 }; f.me.clam = 16;
                Game.setLetters(pearls.map(([r, c]) => [r, c, ""]));
                f.unmarked = true;                                               // (no clicking them back: they're in the clam)
                break;
            }
            case "sinkhole": {                                                   // Sinkhole: it spreads a square every 1.5s; click where it started
                const start = U.pick(filled()) || U.pick(open());
                if (start) {
                    f.sink = new Set<any>([start[0] + "," + start[1]]); f.sinkCenter = start[0] + "," + start[1]; f.me.sinkhole = dur; f.sinkAcc = 0;
                    if (g.letters[start[0]][start[1]]) Game.setLetters([[start[0], start[1], ""]]);
                }
                break;
            }
            case "heatrise": f.me.heatrise = dur; f.heatAcc = 0; break;           // Rising Heat: see the fight's clock
            case "boulder": f.boulders = dropRocks(armor ? 1 : big ? 3 : 2); f.me.boulder = dur; break;   // Boulder Drop: see caveTick
            case "prism": f.me.prism = dur; break;                               // Crystal Prism: see the typing handler
            case "heart": f.heart = { t0: performance.now(), beat: 0, hits: armor ? 3 : 4, last: 0 }; f.me.heart = dur; break;   // Magma Heart
            case "faultline": fault(big ? 2 : 1, armor); break;                  // Fault Line: the halves slide apart
            case "molten": {                                                     // Molten Letters: 6 right letters melt unless you retype them in 7s
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).slice(0, armor ? 3 : 6), until = performance.now() + 7000;
                f.molten = new Map<any, any>(right.map(([r, c]) => [r + "," + c, until]));
                right.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) el.classList.add("molten"); });
                break;
            }
            case "stash": {                                                      // Winter Stash: right letters buried under mounds
                const right = shuffle(filled().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).slice(0, armor ? 2 : 3);
                f.stash = new Map<any, any>(right.map(([r, c]) => [r + "," + c, { ch: g.letters[r][c], hits: 3 }]));
                Game.setLetters(right.map(([r, c]) => [r, c, ""]));
                f.unmarked = true;
                break;
            }
            case "splinter": f.me.splinter = dur; break;                          // Splinters: see the Backspace handlers
            case "shellgame": {                                                  // Shell Game: two unfinished words trade letters
                const loose = e => Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c));
                const open2 = wordsOf().filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]) && loose(e).length).sort((a, b) => loose(b).length - loose(a).length);
                if (!open2.length) break;
                const left = loose(open2[0]), used = new Set<any>(left.map(String));
                const other = open2.slice(1).map(e => loose(e).filter(x => !used.has(String(x)))).sort((a, b) => b.length - a.length)[0] || [];
                const sets = [];
                for (let i = 0; i < Math.min(armor ? 2 : 4, left.length, other.length); i++) {
                    const [r1, c1] = left[i], [r2, c2] = other[i];
                    if (g.letters[r1][c1] !== g.letters[r2][c2]) sets.push([r1, c1, g.letters[r2][c2]], [r2, c2, g.letters[r1][c1]]);
                }
                if (!sets.length) left.slice(0, armor ? 1 : 2).forEach(([r, c]) => sets.push([r, c, ""]));
                Game.setLetters(sets);
                break;
            }
            case "nibble": f.me.nibble = dur; break;                              // Nibbled Clues: no vowels (rewriteClues)
            case "maelstrom": f.me.maelstrom = dur; f.whirlAcc = 1.8; break;       // Maelstrom: the rim keeps turning (see seaTick)
            case "undertow": f.me.undertow = dur; f.underDir = g.direction; break;   // Undertow: that way is shut (see letterBlocked)
            case "siren": f.me.siren = dur; f.sirenAcc = 2.6; break;               // Siren Song (see seaTick)
            case "drown": {                                                      // Drowned Words: your longest finished word goes under whole
                const safe = safeCells(), done = wordsOf().filter(e => Game.cellsOf(e).every(([r, c]) => safe.has(r + "," + c)));
                done.sort((a, b) => Game.cellsOf(b).length - Game.cellsOf(a).length);
                const gone = done.length ? Game.cellsOf(done[0]).filter(([r, c]) => !Game.isLocked(r, c)) : shuffle(filled()).slice(0, 4);
                Game.setLetters(gone.slice(0, armor ? 3 : 99).map(([r, c]) => [r, c, ""]));
                break;
            }
            case "quicksand": f.me.quicksand = dur; f.sands = new Map<any, any>(); break;      // Quicksand: see the typing handler and the clock
            case "hourglass": f.me.hourglass = dur; f.hourOn = true; break;          // The Hourglass: see the clock
            case "wraps": {                                                      // Mummy Wraps: unfinished clues bound up
                const unfinished = wordsOf().filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]));
                f.wrapped = shuffle(unfinished).slice(0, armor ? 2 : 3); f.me.wraps = dur;
                break;
            }
            case "crust": {                                                      // Obsidian Crust: squares you can't type in
                const need = shuffle(open().filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]));
                f.crust = new Map<any, any>(need.slice(0, armor ? 4 : 7).map(([r, c]) => [r + "," + c, 5]));
                break;
            }
            case "slag": {                                                       // False Slag: fakes that look locked in
                const empty = shuffle(open().filter(([r, c]) => !g.letters[r][c]));
                f.slag = new Map<any, any>(empty.slice(0, armor ? 3 : 6).map(([r, c]) => [r + "," + c, { ch: wrongLetter(g.puzzle.solution[r][c]), hits: 2 }]));
                break;
            }
            case "fuse": {                                                       // Long Fuse: it burns along your longest word
                const loose = e => Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).length;
                const best = wordsOf().filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c])).sort((a, b) => loose(b) - loose(a))[0];
                if (best) { f.fuseCells = Game.cellsOf(best); f.fuseAt = 0; f.fuseAcc = 0; f.me.fuse = dur; }
                break;
            }
            case "lavacols": {                                                   // Lava Columns: the three columns you still need most
                const need = {};
                scopeAll().forEach(([r, c]) => { if (g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c)) need[c] = (need[c] || 0) + 1 + Math.random() * 0.3; });
                f.lava = new Set<any>(Object.entries<any>(need).sort((a, b) => b[1] - a[1]).slice(0, armor ? 2 : 3).map(([c]) => +c));
                f.me.lavacols = dur;
                break;
            }
            // Mega Unit X
            case "autocorrect": f.me.autocorrect = dur; f.autoN = 0; f.autoDone = new Set<any>(); f.autoFix = new Set<any>(); break;     // see the typing handler
            case "lasers": f.me.lasers = dur; f.laser = null; f.laserT = 0.4; break;                          // see forgeTick
            case "captcha": f.me.captcha = dur; f.cap = { round: 0, rounds: armor ? 1 : 2 }; newRound(f.cap); break;
            case "powerdrain": f.me.powerdrain = dur; f.drainFrom = performance.now(); f.drainAcc = 0; f.drained = false; break;
            case "factory": {                                                    // Factory Reset: the locks go, and your longest finished words
                Game.unlockLetters();
                const done = wordsOf().filter(e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).sort((a, b) => b.length - a.length).slice(0, armor ? 1 : 2);
                const wiped = done.length ? done.flatMap(e => Game.cellsOf(e)) : shuffle(filled()).slice(0, armor ? 3 : 5);
                Game.setLetters(wiped.filter(([r, c]) => !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
                floatText(done.length ? `${done.length} finished ${done.length === 1 ? "word" : "words"} scrapped` : "Your letters were scrapped", false);
                break;
            }
            // Magma Wyrm
            case "gaze": f.me.gaze = dur; f.gz = { state: "stir", t: 1.4, caught: false }; break;            // see forgeTick and letterBlocked
            case "wildfire": f.me.wildfire = dur; f.fire = new Map<any, any>(); f.fireAcc = 0; ignite(f, armor ? 2 : 3); break;
            case "eggs": f.me.eggs = dur; f.eggs = new Map<any, any>(); f.lings = []; f.eggAcc = 0; layEggs(f, armor ? 1 : 2); break;
            case "devour": {                                                     // Devour: your word, and the fullest words crossing it
                const e = currentMyEntry() || wordsOf()[0], mine = Game.cellsOf(e), on = new Set<any>(mine.map(String));
                const loaded = w => Game.cellsOf(w).filter(([r, c]) => g.letters[r][c]).length;
                const across = wordsOf().filter(w => w !== e && Game.cellsOf(w).some(x => on.has(String(x)))).sort((a, b) => loaded(b) - loaded(a)).slice(0, armor ? 0 : big ? 4 : 2);
                const bitten = new Map<any, any>([mine, ...across.map(w => Game.cellsOf(w))].flat().map(x => [String(x), x]));
                Game.setLetters([...bitten.values()].filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
                break;
            }
            case "haunting": f.me.haunting = dur; libHaunt(f, armor, big); break;                // Haunted Word: type the possessed word right, in one go
            case "banshee": f.me.banshee = dur; libBanshee(f, armor, big); break;                // Banshee: salt the path she shows first
            case "graveyard": f.me.graveyard = dur; libGraveyard(f, armor, big); break;          // Graveyard: stones slow your hands until you finish words
            case "books": f.me.books = dur; libBooks(f, armor, big); break;                      // Poltergeist: swipe the flying books
            case "scraps": f.me.scraps = dur; libTear(f, armor, big); break;                     // Torn Pages: drag each scrap back
            // moves that power the boss up
            case "ward": f.boss.ward = 1; break;
            case "haste": f.boss.haste = Math.max(f.boss.haste || 0, dur); break;
            case "powerup": f.powerNext = true; break;
            // Supercharged Glitch's own moves
            case "overload": {                                                   // Overload Cross: both diagonals through a square (finished words hold with Frost Armor)
                const at = f.xbeam || crossSpot(), keep = armor ? safeCells() : new Set<any>();
                Game.setLetters(diagonals(at).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !keep.has(r + "," + c)).map(([r, c]) => [r, c, ""]));
                f.xbeam = null;
                break;
            }
            case "bitflip": {                                                     // Bit Flip: right letters slip to the next letter along
                const safe = safeCells(), right = ([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c] && !Game.isLocked(r, c);
                const loose = shuffle(scopeAll().filter(x => right(x) && !safe.has(x[0] + "," + x[1]))), held = shuffle(scopeAll().filter(x => right(x) && safe.has(x[0] + "," + x[1])));
                Game.setLetters([...loose, ...(armor ? [] : held)].slice(0, armor ? Math.ceil(mv.d / 2) : mv.d).map(([r, c]) => [r, c, String.fromCharCode(65 + (g.letters[r][c].charCodeAt(0) - 64) % 26)]));
                break;
            }
            case "remote": f.me.remote = dur; f.rc = { entry: null, wait: 0.5, t: 0, len: armor ? 4.6 : 3.2 }; break;      // see glitchTick
            case "keyswap": f.me.keyswap = dur; f.swap = swapPairs(armor ? 2 : 3); break;
            case "sweep": f.me.sweep = dur; f.scan = { pos: -0.7, row: -1, safe: new Set<any>(), rate: g.puzzle.size / 6.5, bite: armor ? 1 : 2 }; break;
            case "download": f.me.download = dur; f.dl = { v: 0, rate: 1 / (dur * (armor ? 0.9 : 0.72)) }; break;
            case "reels": startReels(f, armor ? 3 : 4); if (f.reels) f.me.reels = dur; break;
            case "frags": startFrags(f, armor ? 3 : 5); if (f.frags) f.me.frags = dur; break;
            case "overvolt":                                                      // Overvolt: a burst of letters, then it burns out
                for (let i = 0; i < Math.round(mv.d * (armor ? 0.5 : 1)); i++) { const empty = bossNextEmpty(); if (!empty) break; write(empty); }
                refreshDone();
                f.boss.freeze = Math.max(f.boss.freeze || 0, 3);
                break;
            case "snapfinish": {
                if (!f.word) f.word = f.queue.find(e => !f.done.includes(e)) || null;
                if (f.word) { for (const cell of Game.cellsOf(f.word)) if (!real(cell[0], cell[1])) { f.letters[cell[0]][cell[1]] = f.puzzle.solution[cell[0]][cell[1]]; f.log.push(cell); } refreshDone(); f.word = null; }
                if (f.done.length === f.puzzle.across.length + f.puzzle.down.length) lose("boss");
                break;
            }
            default: f.me[mv.kind] = dur;
        }
        if (CLUE_TRICKS.includes(mv.kind)) rewriteClues();
    }
    // the rows Judgment Rays aims at: the two with the most of your letters in them (that it can take)
    function rayRows(k = 2) {
        const g = Game.state, n = g.puzzle ? g.puzzle.size : 0, score = [];
        for (let r = 0; r < n; r++) score.push([r, scopeAll().filter(([r2, c]) => r2 === r && g.letters[r2][c] && !Game.isLocked(r2, c)).length + Math.random() * 0.5]);
        return score.sort((a, b) => b[1] - a[1]).slice(0, k).map(([r]) => r);
    }
    // the column Seraph's Lance aims at: the one with the most of your letters in it (that it can take)
    function lanceCol() {
        const g = Game.state, n = g.puzzle ? g.puzzle.size : 0, score = [];
        for (let c = 0; c < n; c++) score.push([c, scopeAll().filter(([r, c2]) => c2 === c && g.letters[r][c2] && !Game.isLocked(r, c2)).length + Math.random() * 0.5]);
        return score.sort((a, b) => b[1] - a[1])[0][0];
    }
    // Ascension: one of your loose letters floats up into the empty square above it, or off the top of its column
    function ascendOne(f, g) {
        const safe = safeCells(), open = (r, c) => r >= 0 && g.puzzle.solution[r][c] !== ".";
        const loose = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c));
        if (!loose.length) return;
        // letters with an empty square above them go first: they look like they're drifting up
        const up = loose.filter(([r, c]) => open(r - 1, c) && !g.letters[r - 1][c] && !Game.isLocked(r - 1, c) && !takenBy(r - 1, c));
        const [r, c] = U.pick(up.length ? up : loose), ch = g.letters[r][c], before = g.letters.map(x => [...x]);
        const to = up.length ? [r - 1, c] : null, from = U.center(Game.cellEl(r, c));
        Game.setLetters(to ? [[r, c, ""], [to[0], to[1], ch]] : [[r, c, ""]]);
        Game.markBossChanges(before);
        const el = Game.cellEl(r, c);
        if (el) U.restart(el, "ascended");
        if (to) { const t = Game.cellEl(to[0], to[1]); if (t) U.restart(t, "ascended-in"); }
        FX.burst({ x: from.x, y: from.y, n: 7, colors: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "petal", angle: -Math.PI / 2, spread: 0.8, speed: [60, 160], gravity: -60, life: [0.6, 1], size: [4, 7], spin: 2 });
        Sound.tone({ f: 900, f2: 1700, d: 0.25, v: 0.035, type: "sine", boss: true });
    }
    // Divine Decree: a golden tablet over your board names the forbidden letter for 10 seconds. It can't be clicked
    // away: it counts down, and you type around the letter until it lifts.
    const DECREE_SECONDS = 10;
    let decreeEl = null;
    function drawDecree(letter, f) {
        const area = document.querySelector(".board-wrap");                // on the board's top edge
        if (!letter) { if (decreeEl) decreeEl.hidden = true; return; }
        if (!decreeEl) decreeEl = U.el("div", { class: "decree-tablet", role: "status", html: `<small>Forbidden</small><b></b><em></em>` });
        if (area && decreeEl.parentNode !== area) area.appendChild(decreeEl);
        decreeEl.hidden = false;
        const b = decreeEl.querySelector("b"), left = Math.max(0, Math.ceil(f.me.decree || 0)) + "s";
        if (b.textContent !== letter) b.textContent = letter;
        if (decreeEl.lastChild.textContent !== left) { decreeEl.lastChild.textContent = left; decreeEl.setAttribute("aria-label", `The angel forbids ${letter} for ${left}`); }
    }
    // a boss effect on a timer wiping your letters: they get the ✕ mark like any hit, so clicking puts them back
    //
    const bossWipe = list => { const before = Game.state.letters.map(r => [...r]); Game.setLetters(list); Game.markBossChanges(before); };
    // your wrong letters (that aren't locked): what Purifying Light fixes
    const wrongMine = () => { const g = Game.state; return scopeAll().filter(([r, c]) => g.letters[r][c] && g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c)); };
    const scopeAll = () => { const g = Game.state, out = []; g.puzzle.solution.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== ".") out.push([r, c]); })); return out; };
    const wrongLetter = right => String.fromCharCode(65 + ((right.charCodeAt(0) - 65 + 1 + Math.floor(Math.random() * 24)) % 26));
    const bossNextEmpty = () => { const f = fight; for (const e of f.queue) { if (f.done.includes(e)) continue; const empty = Game.cellsOf(e).find(([r, c]) => !f.letters[r][c]); if (empty) return empty; } return null; };

    // Aphid Swarm: a bug sits on one of your letters, eats it, and hops to the next one, until you click it
    let minionEl = null;
    function spawnMinion() {
        removeMinion();
        minionEl = U.el("button", { type: "button", class: "minion", "aria-label": "An aphid! Click it", text: "🐛" });
        minionEl.addEventListener("click", e => {
            e.stopPropagation();
            if (!fight) return;
            fight.me.minion = 0;
            Powers.aura(minionEl, ["💥", "✨"], "pop", 8, 700);
            Sound.custom(Powers.ABILITIES.find(a => a.kind === "knock").sound);
            bossLose(2);
            floatText("Sent back! The aphid eats 2 of the boss's letters 🐛", true);
            removeMinion();
        });
        document.querySelector(".board-wrap").appendChild(minionEl);
        fight.minionAcc = 2;
    }
    function removeMinion() { if (minionEl) { minionEl.remove(); minionEl = null; } }
    // Ascension's angel birds. Five doves swoop down, each carries one of your letters off
    // (right ones first) and flies around the screen with it: 3/4
    // of the speed of the boss's click targets, bouncing off the edges; 3 clicks bring it back, and it keeps its course
    // between clicks. Its square is sealed with a halo lock: no typing there, and clicking it does nothing. When
    // Ascension ends, the doves still flying take their letters to the angel, and the squares open again, empty.
    let birds = [];
    // a thieving squirrel (the Giant Squirrel's Thieving Squirrels): side on, legs going, tail streaming
    const leg = (cls, d) => `<g class="sq-leg ${cls}"><path d="${d}" fill="none" stroke="#2b2233" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#b96422" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    const SQUIRREL = `<svg viewBox="0 0 96 60" aria-hidden="true">` +
        `<g class="sq-tail"><path d="M33 38 C10 42 -1 30 4 17 C9 3 28 2 31 14 C33 22 23 26 20 20 C17 27 26 31 38 29Z" fill="#c8681c" stroke="#2b2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 20 C13 10 22 9 26 13 M8 27 C13 33 22 35 29 33" fill="none" stroke="#f0a050" stroke-width="2.2" stroke-linecap="round"/></g>` +
        leg("b back", "M38 40 L31 47 L36 53") + leg("a front", "M60 40 L63 48 L70 52") +
        `<g class="sq-body"><path d="M29 37 C30 23 52 19 64 27 C71 33 66 45 52 46 C40 47 29 45 29 37Z" fill="#e0883a" stroke="#2b2233" stroke-width="2.5"/><path d="M42 43 C50 46 61 42 64 36 C58 39 49 39 42 43Z" fill="#ffe2b8"/>` +
        `<path d="M66 14 L67 4 L74 12Z M75 13 L81 5 L81 16Z" fill="#a8521a" stroke="#2b2233" stroke-width="2" stroke-linejoin="round"/><path d="M61 26 C60 13 74 9 82 16 C86 19 93 23 91 28 C88 33 80 35 72 34 C65 34 61 31 61 26Z" fill="#e0883a" stroke="#2b2233" stroke-width="2.5"/>` +
        `<circle cx="77" cy="21" r="3.4" fill="#fff" stroke="#2b2233" stroke-width="1.4"/><circle cx="78.4" cy="21" r="1.8" fill="#2b2233"/><circle cx="91" cy="26" r="2.2" fill="#2b2233"/><path d="M83 31 L85 31 L84 35Z" fill="#fff" stroke="#2b2233" stroke-width="1"/></g>` +
        leg("a back", "M42 42 L38 50 L45 53") + leg("b front", "M56 42 L56 50 L63 54") + `</svg>`;
    // what it leaves where your letter was: muddy paw prints and a bit of shell
    const PAWS = `<svg viewBox="0 0 40 40" aria-hidden="true">` + [[13, 28, -25], [27, 14, 20]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})" fill="#8a5a2b" stroke="#4a2c10" stroke-width=".8"><ellipse cx="0" cy="2.5" rx="5" ry="4"/><circle cx="-5.5" cy="-3" r="2"/><circle cx="-1.8" cy="-5.5" r="2"/><circle cx="2.4" cy="-5.4" r="2"/><circle cx="5.8" cy="-2.6" r="2"/></g>`).join("") +
        `<path d="M30 33 q5 -6 8 0 q-4 4 -8 0Z" fill="#c8681c" stroke="#4a2c10" stroke-width="1"/></svg>`;
    const DOVE = `<svg viewBox="0 0 64 52" aria-hidden="true"><ellipse cx="32" cy="9" rx="13" ry="3.6" fill="none" stroke="#ffd06b" stroke-width="3"/>` +
        `<g class="ab-wing l"><path d="M30 27 Q12 4 2 13 Q9 27 30 33Z" fill="#fff" stroke="#c9b8ff" stroke-width="2"/><path d="M26 27 Q15 16 8 16 M24 30 Q14 23 7 23" fill="none" stroke="#e3d8ff" stroke-width="1.5"/></g>` +
        `<g class="ab-wing r"><path d="M34 27 Q52 4 62 13 Q55 27 34 33Z" fill="#fff" stroke="#c9b8ff" stroke-width="2"/><path d="M38 27 Q49 16 56 16 M40 30 Q50 23 57 23" fill="none" stroke="#e3d8ff" stroke-width="1.5"/></g>` +
        `<path d="M22 31 Q32 22 42 30 Q40 40 32 41 Q24 40 22 31Z" fill="#fff" stroke="#c9b8ff" stroke-width="2"/><path d="M27 40 L24 47 L30 42 L32 48 L34 42 L40 47 L37 40Z" fill="#fff" stroke="#c9b8ff" stroke-width="1.5"/>` +
        `<circle cx="38" cy="25" r="5.5" fill="#fff" stroke="#c9b8ff" stroke-width="2"/><circle cx="39.6" cy="24" r="1.3" fill="#2b2233"/><path d="M43.5 25 l4.5 1 l-4.5 1.6Z" fill="#ffb84d"/></svg>`;
    const LOCK = `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="6.5" rx="10.5" ry="3.2" fill="none" stroke="#ffd06b" stroke-width="2.4"/>` +
        `<path d="M13 21 Q4 12 1 18 Q5 25 13 25Z M27 21 Q36 12 39 18 Q35 25 27 25Z" fill="#fff" stroke="#c9b8ff" stroke-width="1.4"/>` +
        `<path d="M15.5 18 v-3.5 a4.5 4.5 0 0 1 9 0 V18" fill="none" stroke="#8a5a1a" stroke-width="2.2"/><rect x="12.5" y="17.5" width="15" height="13" rx="3" fill="#ffd06b" stroke="#8a5a1a" stroke-width="1.5"/>` +
        `<circle cx="20" cy="22.5" r="1.8" fill="#5a3a10"/><path d="M20 23.5 v3.5" stroke="#5a3a10" stroke-width="1.6"/></svg>`;
    const takenBy = (r, c) => birds.find(b => b.r === r && b.c === c && b.held);
    const placeBird = (el, x, y) => { el.style.left = x.toFixed(0) + "px"; el.style.top = y.toFixed(0) + "px"; };
    // Sinkhole: it spreads to a neighbouring square, taking the letter there
    function spreadSink(f, g) {
        const n = g.puzzle.size, opts = [];
        for (const id of f.sink) {
            const [r, c] = id.split(",").map(Number);
            for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n && g.puzzle.solution[rr][cc] !== "." && !f.sink.has(rr + "," + cc)) opts.push([rr, cc]); }
        }
        const p = U.pick(opts);
        if (!p) return;
        f.sink.add(p[0] + "," + p[1]);
        if (g.letters[p[0]][p[1]] && !Game.isLocked(p[0], p[1])) bossWipe([[p[0], p[1], ""]]);
    }
    // Tide Chart: while it lasts, every wrong letter on your board is marked and every clue shows how many of its
    // letters are still wrong or missing. Both keep up as you type.
    function drawTide() {
        const g = Game.state, on = !!(fight && fight.buff.tide > 0);
        if (!on && !(fight && fight.tideShown)) return;
        if (fight) fight.tideShown = on;
        if (!g.puzzle) return;
        for (let r = 0; r < g.puzzle.size; r++) for (let c = 0; c < g.puzzle.size; c++) {
            const el = Game.cellEl(r, c), bad = on && !!g.letters[r][c] && g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c);
            if (el && el.classList.contains("tide-wrong") !== bad) el.classList.toggle("tide-wrong", bad);
        }
        for (const e of [...g.puzzle.across, ...g.puzzle.down]) {
            const item = g.clueItems.get(e);
            if (!item) continue;
            let n = item.querySelector(".tide-n");
            if (!on) { if (n) n.remove(); continue; }
            const left = Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]).length, text = left ? String(left) : "✓";
            if (!n) item.append(n = U.el("span", { class: "tide-n", "aria-hidden": "true" }));
            if (n.textContent !== text) { n.textContent = text; n.classList.toggle("ok", !left); }
        }
    }
    function sendBirds(f, art = DOVE) {
        const g = Game.state, thief = art === SQUIRREL, need = thief ? 2 : 3;
        if (fight !== f || f.over || !g.puzzle) return;
        const safe = safeCells(), shuffle = list => list.sort(() => Math.random() - 0.5);
        const loose = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c) && !takenBy(r, c));
        const right = loose.filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const picks = [...shuffle(right), ...shuffle(loose.filter(x => !right.includes(x)))].slice(0, (f.buff.armor > 0) ? 3 : 5);
        picks.forEach(([r, c], i) => {
            const el = U.el("button", { type: "button", class: "angel-bird" + (thief ? " thief" : ""), "aria-label": thief ? "A squirrel running off with one of your letters: click it twice" : "An angel bird carrying one of your letters: click it to bring the letter back",
                html: art + `<b class="ab-letter"></b><i class="ab-count">×${need}</i>` });
            const b = { r, c, ch: null, el, held: false, puzzle: g.puzzle, f, hits: 0, thief, need };
            document.body.appendChild(el);
            placeBird(el, innerWidth * (0.15 + Math.random() * 0.7), -70);
            el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); hitBird(b); });
            birds.push(b);
            setTimeout(() => {                                          // down onto the square
                const cell = Game.cellEl(r, c);
                if (!el.isConnected || !cell) return;
                const p = U.center(cell);
                el.classList.add("swoop"); placeBird(el, p.x, p.y - 8);
                setTimeout(() => grabLetter(b), U.motion() === "still" ? 0 : 640);
            }, U.motion() === "still" ? 0 : 60 + i * 220);
        });
        if (picks.length) floatText(thief ? "Squirrels are making off with your letters!" : "Angel birds took your letters! Click a bird 3 times to get its letter back 🕊️", false);
    }
    function grabLetter(b) {
        const g = Game.state, f = b.f;
        if (fight !== f || f.over || g.puzzle !== b.puzzle || !b.el.isConnected) return dropBird(b);
        const ch = g.letters[b.r][b.c];
        if (!ch || Game.isLocked(b.r, b.c)) return flyAway(b);       // nothing to take any more
        b.ch = ch; b.held = true;
        Game.setLetters([[b.r, b.c, ""]]);
        const cell = Game.cellEl(b.r, b.c);
        if (cell) { cell.classList.add(b.thief ? "nut-taken" : "bird-taken"); if (!cell.querySelector(".taken-mark")) cell.appendChild(U.el("span", { class: "taken-mark", "aria-hidden": "true", html: b.thief ? PAWS : LOCK })); U.restart(cell, "shake"); }
        b.el.querySelector(".ab-letter").textContent = ch;
        b.el.classList.add("holding");
        const p = U.center(b.el);
        FX.burst({ x: p.x, y: p.y, n: 10, colors: b.thief ? ["#c8681c", "#e3a35a", "#d9b04a"] : ["#ffffff", "#fff6d8", "#ffd06b"], shape: b.thief ? "leaf" : "petal", speed: [60, 180], gravity: 40, life: [0.6, 1], size: [4, 7], spin: 2 });
        Sound.tone(b.thief ? { f: 900, f2: 1500, type: "triangle", d: 0.09, v: 0.05, boss: true } : { f: 1400, f2: 2100, type: "sine", d: 0.18, v: 0.04, boss: true });
        (b.thief ? runSquirrel : flyBird)(b);
    }
    // A thieving squirrel doesn't glide: it sprints in short, crooked dashes, freezes to look about, and bolts away from
    // the mouse (it tires near it, so it can still be caught)
    const pointer = { x: -999, y: -999 };
    addEventListener("pointermove", e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    function runSquirrel(b) {
        if (!b.el.isConnected) return;
        const q = U.center(b.el), m = 46, pos = { x: q.x, y: q.y };
        let a = Math.random() * Math.PI * 2, prev = performance.now(), state = "dash", left = 0.5, speed = 320, scared = 0;
        const pace = U.pacer(60);
        b.el.classList.remove("swoop"); b.el.classList.add("flying");
        b.bolt = () => { state = "dash"; left = 0.4; speed = 520; a = Math.atan2(pos.y - pointer.y, pos.x - pointer.x) + (Math.random() - 0.5) * 2.4; };
        const step = now => {
            if (!b.held || !b.el.isConnected) return;
            if (!pace(now)) { requestAnimationFrame(step); return; }
            const dt = Math.min(0.05, (now - prev) / 1000);
            prev = now;
            const dx = pos.x - pointer.x, dy = pos.y - pointer.y, near = Math.hypot(dx, dy) < 160;
            scared = near ? scared + dt : Math.max(0, scared - dt * 2);
            if ((left -= dt) <= 0) {
                if (state === "dash" && !near) { state = "look"; left = 0.2 + Math.random() * 0.45; }
                else { state = "dash"; left = 0.18 + Math.random() * 0.4; speed = 230 + Math.random() * 170; a = near ? Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.2 : Math.random() * Math.PI * 2; }
            }
            if (near && state === "look") { state = "dash"; left = 0.3; a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.8; speed = 360; }
            if (state === "dash") {
                const tired = Math.max(0.45, 1 - scared * 0.4), v = speed * tired * (b.f.buff.armor > 0 ? 0.7 : 1);
                a += (Math.random() - 0.5) * 9 * dt;
                pos.x += Math.cos(a) * v * dt; pos.y += Math.sin(a) * v * dt;
                if (pos.x < m || pos.x > innerWidth - m) { a = Math.PI - a + (Math.random() - 0.5); pos.x = U.clamp(pos.x, m, innerWidth - m); }
                if (pos.y < 64 + m || pos.y > innerHeight - m) { a = -a + (Math.random() - 0.5); pos.y = U.clamp(pos.y, 64 + m, innerHeight - m); }
                placeBird(b.el, pos.x, pos.y);
                const west = Math.cos(a) < 0;
                if (b.el.classList.contains("left") !== west) b.el.classList.toggle("left", west);
            }
            if (b.el.classList.contains("looking") !== (state === "look")) b.el.classList.toggle("looking", state === "look");
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }
    // off it goes, round the whole screen, bouncing off the edges (3/4 of the speed of the boss's click targets)
    function flyBird(b) {
        if (!b.el.isConnected) return;
        const q = U.center(b.el), m = 46;
        const pos = { x: q.x, y: q.y }, speed = 0.75 * (45 + (b.f.si || 0) * 9);
        let a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, prev = performance.now();
        const pace = U.pacer(60);
        b.el.classList.remove("swoop"); b.el.classList.add("flying");
        const step = now => {
            if (!b.held || !b.el.isConnected) return;
            if (!pace(now)) { requestAnimationFrame(step); return; }
            const dt = Math.min(0.05, (now - prev) / 1000);
            prev = now;
            a += (Math.random() - 0.5) * 2.6 * dt;                     // a lazy, wandering course
            pos.x += Math.cos(a) * speed * dt; pos.y += Math.sin(a) * speed * dt;
            if (pos.x < m || pos.x > innerWidth - m) { a = Math.PI - a; pos.x = U.clamp(pos.x, m, innerWidth - m); }
            if (pos.y < 64 + m || pos.y > innerHeight - m) { a = -a; pos.y = U.clamp(pos.y, 64 + m, innerHeight - m); }
            placeBird(b.el, pos.x, pos.y);
            b.el.classList.toggle("left", Math.cos(a) < 0);              // it faces the way it flies
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }
    // a click on a dove (3 bring its letter back) or a squirrel (2; the first sends it bolting)
    function hitBird(b) {
        if (!b.held || !fightOn()) return;
        b.hits++;
        const p = U.center(b.el);
        FX.burst({ x: p.x, y: p.y, n: 6, colors: b.thief ? ["#c8681c", "#e3a35a"] : ["#ffffff", "#fff6d8"], shape: b.thief ? "leaf" : "petal", speed: [40, 140], gravity: 60, life: [0.4, 0.8], size: [4, 6], spin: 2 });
        if (b.hits < b.need) {
            b.el.querySelector(".ab-count").textContent = "×" + (b.need - b.hits);
            if (b.bolt) b.bolt();
            U.restart(b.el, "ab-hit");
            Sound.tone({ f: 700 + b.hits * 220, type: "sine", d: 0.12, v: 0.06 });
            return;
        }
        rescueBird(b);
    }
    function rescueBird(b) {
        if (!b.held || !fightOn()) return;
        const g = Game.state, cell = Game.cellEl(b.r, b.c);
        b.held = false;
        b.el.classList.remove("flying", "looking"); b.el.classList.add("swoop");
        if (cell) { const p = U.center(cell); placeBird(b.el, p.x, p.y - 8); }
        Sound.tone({ f: 1046, f2: 1568, type: "sine", d: 0.3, v: 0.05, echo: 0.3 });
        setTimeout(() => {
            if (fight === b.f && !b.f.over && g.puzzle === b.puzzle && !g.letters[b.r][b.c] && !Game.isLocked(b.r, b.c)) Game.setLetters([[b.r, b.c, b.ch]]);
            unmarkTaken(b);
            const el = Game.cellEl(b.r, b.c);
            if (el) { U.restart(el, "flip"); const p = U.center(el); FX.burst({ x: p.x, y: p.y, n: 12, colors: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "star", speed: [60, 200], gravity: 40, life: [0.4, 0.8], size: [2, 4], glow: true }); }
            b.el.remove(); birds = birds.filter(x => x !== b);
            floatText(b.thief ? "Got it back! 🐿️" : "Letter brought back 🕊️");
            if (fight) drawFight();
        }, U.motion() === "still" ? 0 : 520);
    }
    function unmarkTaken(b) { const cell = Game.cellEl(b.r, b.c); if (cell) { cell.classList.remove("bird-taken", "nut-taken"); const m = cell.querySelector(".taken-mark"); if (m) m.remove(); } }
    // off to the angel, letter and all (the square opens again, empty)
    function flyAway(b) {
        b.held = false; unmarkTaken(b);
        const to = portraitEl() ? U.center(portraitEl()) : { x: innerWidth + 80, y: 60 };
        b.el.classList.remove("flying", "swoop"); b.el.classList.add("away"); placeBird(b.el, to.x, to.y);
        setTimeout(() => b.el.remove(), 950);
        birds = birds.filter(x => x !== b);
    }
    function dropBird(b) { unmarkTaken(b); b.el.remove(); birds = birds.filter(x => x !== b); }
    const removeBirds = () => { for (const b of [...birds]) dropBird(b); };

    function moveMinion() {
        const g = Game.state, wrap = document.querySelector(".board-wrap");
        const targets = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c));
        const [r, c] = targets.length ? U.pick(targets) : U.pick(scopeAll());
        const cell = Game.cellEl(r, c);
        if (!cell || !minionEl || !wrap) return;
        const a = cell.getBoundingClientRect(), w = wrap.getBoundingClientRect(), z = U.zoom();   // (on screen -> CSS inside the zoomed page)
        minionEl.style.left = (a.left - w.left + a.width / 2) / z + "px";
        minionEl.style.top = (a.top - w.top + a.height / 2) / z + "px";
        if (g.letters[r][c] && !Game.isLocked(r, c)) setTimeout(() => { if (minionEl && fight && fight.me.minion > 0 && g.letters[r][c] && !Game.isLocked(r, c)) { bossWipe([[r, c, ""]]); U.restart(cell, "scorched"); } }, 600);
    }

    // ---- the boss's effects on you, shown on the page ----
    let savedClues = null;
    function rewriteClues() {
        const f = fight, m = f ? f.me : {};
        const items = [...document.querySelectorAll(".clues .clue-text")];
        if (!savedClues) savedClues = items.map(n => n.textContent);
        const jumble = t => t.split(" ").map(w => (w.length > 3 ? w[0] + [...w.slice(1, -1)].sort(() => Math.random() - 0.5).join("") + w.slice(-1) : w)).join(" ");
        const mirror = t => [...t].reverse().join("");
        const order = m.clueswap > 0 ? savedClues.map((t, i) => i).sort(() => Math.random() - 0.5) : null;
        items.forEach((n, i) => {
            if (f && f.fixedClues && f.fixedClues.has(i)) { n.textContent = savedClues[i]; return; }      // you put this one back
            let t = order ? savedClues[order[i]] : savedClues[i];
            if (m.hoot > 0) t = jumble(t);
            else if (m.riddle > 0) t = mirror(t);
            else if (m.scraps > 0 && f.torn && f.torn.has(i)) t = TORN_TEXT;
            if (m.nibble > 0) t = t.replace(/[aeiou]/gi, "·");
            n.textContent = t;
        });
        fixClueBar();
    }
    // the clue bar follows the same tricks (and Mirage puts a different clue there)
    function fixClueBar() {
        const f = fight, m = f ? f.me : {}, bar = document.querySelector("#clue-bar .cb-text"), e = currentMyEntry();
        if (!bar || !e) return;
        const items = [...Game.state.clueItems.keys()], i = items.indexOf(e), list = [...document.querySelectorAll(".clues .clue-text")];
        if (m.mirageclue > 0) {
            if (!f.mirage || f.mirage.entry !== e) f.mirage = { entry: e, text: U.pick(items.filter(x => x !== e)).clue };
            bar.textContent = f.mirage.text;
        } else if (savedClues && list[i]) bar.textContent = list[i].textContent;
        const row = document.getElementById("clue-bar");
        if (row) row.classList.toggle("lib-torn", !!(m.scraps > 0 && f && f.torn && f.torn.has(i)));
    }
    const CLUE_TRICKS = ["hoot", "riddle", "clueswap", "scraps", "nibble"];
    const AREA_FX = ["autocorrect", "lasers", "gaze", "powerdrain", "wings", "holylight", "ascend", "decree", "penance", "crumple", "whirl", "mirror", "static", "confetti", "downpour", "gravity", "sticky", "sandblast", "taunt",
        "inkblot", "nobackspace", "jitter", "tidal", "shrink", "shatter", "halffog", "upside", "flicker", "darkcreep", "slowmo", "fumble", "backwards", "echo", "mask", "vowels"];
    const FLOOD_HOLD = 5;                                   // seconds Flash Flood stays at its full height
    // The clue bar's slots in a boss fight show what's on their squares: the square effects by the same class (and the
    // same CSS, campaign.css), fake letters as the board shows them, and the board-wide covers where they cover
    const SLOT_FX = ["nut-taken", "cluster-nut", "rooted", "laser-aim", "autofix", "wildfire", "egg", "wyrmling", "buried", "crusted", "slagged", "under-rock", "anchored", "stormed", "sinking", "fusing", "glitch-open", "shift-open", "snowed", "prickly", "barnacled", "sunk", "thorny", "folded", "piled", "gummed", "bombed", "clouded", "molten", "bird-taken", "lava-col", "sanded"];
    function coverAt(r, c) {
        const f = fight, m = f.me, on = k => m[k] > 0, g = Game.state, n = g.puzzle.size, x = (c + 0.5) / n, y = (r + 0.5) / n, area = boardArea();
        const v = k => parseFloat(area ? area.style.getPropertyValue(k) : "") || 0;
        if (on("ink")) return "blind";
        if (on("darkcreep") && 1 - m.darkcreep / Math.max(1, f.darkMax || m.darkcreep) >= 0.6) return "dark";
        if (on("halffog") && (1 - y) * 100 < (v("--flood") || 52)) return "flood";
        if (on("wings")) { const w = v("--wing"); if (x * 100 < w || x * 100 > 100 - w) return "wings"; }
        if (on("inkblot") && Math.abs(x - 0.5) < 0.28 && Math.abs(y - 0.5) < 0.26) return "ink";
        if (on("holylight") && f.holy && Math.hypot(x - f.holy.x, y - f.holy.y) < (v("--hr") || 30) / 100) return "light";
        if (on("static")) return "static";
        return "";
    }
    function syncSlots() {
        const bar = document.getElementById("clue-bar"), row = bar && bar.querySelector(".cb-slots");
        if (!row) return;
        const live = fightOn(), m = live ? fight.me : {}, g = Game.state;
        row.classList.toggle("fx-mirror", m.mirror > 0);
        row.classList.toggle("fx-upside", m.upside > 0);
        row.classList.toggle("fx-wilt", m.drain > 0);
        row.querySelectorAll(".cb-slot[data-rc]").forEach(slot => {
            const [r, c] = slot.dataset.rc.split(",").map(Number), cell = Game.cellEl(r, c);
            for (const k of SLOT_FX) slot.classList.toggle(k, live && !!cell && cell.classList.contains(k));
            const mask = cell && cell.querySelector(".mask-ltr"), ghost = null, real = (g.letters[r] && g.letters[r][c]) || "";
            const shown = live && mask ? mask.textContent : live && !real && ghost ? ghost.textContent : real;
            const ltr = slot.querySelector(".ltr");
            if (ltr && ltr.textContent !== shown) ltr.textContent = shown;
            const cv = live ? coverAt(r, c) : "";
            if ((slot.dataset.cv || "") !== cv) slot.dataset.cv = cv;
        });
    }
    // Whatever covers a clue at the side covers it in the bar above the board too: the bar wears the same classes as
    // the clue lists and as the current clue's line (their looks are shared: campaign.css, corruption.css), and a
    // click on a covered bar counts as a click on that clue
    function mirrorClues() {
        const clues = document.querySelector(".clues"), bar = document.getElementById("clue-bar");
        if (!clues || !bar) return;
        const covers = /^(fx-|cw-|rw-(?!shake)|wrapped$)/;
        let worn = [];
        const sync = () => {
            const li = clues.querySelector("li.active");
            const now = [...new Set<any>([...clues.classList, ...(li ? li.classList : [])].filter(k => covers.test(k) && k !== "cw-shake"))];
            for (const k of worn) if (!now.includes(k)) bar.classList.remove(k);
            for (const k of now) bar.classList.add(k);
            worn = now;
        };
        new MutationObserver(sync).observe(clues, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });
        bar.addEventListener("click", e => {
            const li = clues.querySelector("li.active.cw-bound");
            if (!li || !(e.target as any).closest(".cb-text")) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            li.click();
        }, true);
    }
    // Air Bubbles: where they float now (squares with letters first, so they're in the way)
    // ---- Mega Unit X and Magma Wyrm: the moves that keep working while they last ----
    const looseLetters = () => { const g = Game.state, safe = safeCells(); return scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c)); };
    const some = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
    // Captcha: tap every tile showing the letter it asks for
    function newRound(cap) {
        const abc = "ABCDEFGHKMNPQRSTUVWXYZ", want = U.pick([...abc]), n = 2 + Math.floor(Math.random() * 3);
        const tiles = some([...Array.from({ length: n }, () => want), ...Array.from({ length: 9 - n }, () => U.pick([...abc].filter(c => c !== want)))], 9);
        Object.assign(cap, { want, tiles, picked: new Set<any>(), key: Math.random() });
    }
    function captchaTap(i) {
        const f = fight;
        if (!fightOn() || !f.cap || !(f.me.captcha > 0) || f.cap.picked.has(i)) return;
        const cap = f.cap;
        if (cap.tiles[i] !== cap.want) { bossGain(1); newRound(cap); U.restart(captchaEl, "shake"); Sound.play("wrong"); }
        else {
            cap.picked.add(i);
            Sound.tone({ f: 600 + cap.picked.size * 90, d: 0.08, v: 0.08, type: "sine", boss: true });
            if (cap.tiles.every((ch, k) => ch !== cap.want || cap.picked.has(k))) {
                if (++cap.round >= cap.rounds) { f.cap = null; f.me.captcha = 0; bossStun(1.5); floatText("Human! The robot is stumped"); }
                else newRound(cap);
            }
        }
        applyMe(); drawFight();
    }
    let captchaEl = null, gazeEl = null;
    function drawForge() {
        const f = fight, m = f ? f.me : {}, wrap = document.querySelector(".board-wrap");
        const cap = f && m.captcha > 0 ? f.cap : null;
        if (!cap) { if (captchaEl) { captchaEl.remove(); captchaEl = null; } }
        else {
            if (!captchaEl) { captchaEl = U.el("div", { class: "captcha-card", role: "group", "aria-label": "Captcha" }); captchaEl.addEventListener("click", e => e.stopPropagation()); wrap.appendChild(captchaEl); }
            const sig = cap.key + ":" + cap.picked.size;
            if (captchaEl.dataset.sig !== sig) {
                captchaEl.dataset.sig = sig;
                captchaEl.replaceChildren(U.el("p", { text: "Tap every" }), U.el("b", { text: cap.want }),
                    U.el("div", { class: "cc-grid" }, ...cap.tiles.map((ch, i) => U.el("button", { type: "button", class: "cc-tile" + (cap.picked.has(i) ? " on" : ""), text: ch,
                        style: { "--tilt": (((i * 37 + Math.floor(cap.key * 90)) % 31) - 15) + "deg" }, onclick: () => captchaTap(i) }))),
                    U.el("small", { text: `${cap.round + 1} of ${cap.rounds}` }), U.el("i", { class: "cc-time" }));
                captchaEl.querySelector(".cc-time").style.animationDelay = "-" + Math.max(0, (f.capMax || 0) - m.captcha).toFixed(1) + "s";
                captchaEl.querySelector(".cc-time").style.animationDuration = (f.capMax || m.captcha).toFixed(1) + "s";
            }
        }
        const gz = f && m.gaze > 0 ? f.gz : null;
        if (!gz) { if (gazeEl) { gazeEl.remove(); gazeEl = null; } }
        else {
            if (!gazeEl) { gazeEl = U.el("div", { class: "wyrm-eye", "aria-hidden": "true", html: '<svg viewBox="0 0 200 90"><g class="we-open"><path d="M4 45Q100-30 196 45Q100 120 4 45Z" fill="#ff9f1c" stroke="#2b120a" stroke-width="6"/><ellipse cx="100" cy="45" rx="46" ry="34" fill="#ffd23f"/><ellipse cx="100" cy="45" rx="9" ry="33" fill="#120500"/><circle cx="118" cy="31" r="5" fill="#fff"/></g><path class="we-lid" d="M4 45Q100 78 196 45" fill="none" stroke="#2b120a" stroke-width="8" stroke-linecap="round"/></svg><b></b>' }); wrap.appendChild(gazeEl); }
            if (gazeEl.dataset.state !== gz.state) { gazeEl.dataset.state = gz.state; gazeEl.querySelector("b").textContent = gz.state === "open" ? "Don't Type" : gz.state === "stir" ? "It's Waking" : ""; }
        }
        const area = boardArea();
        if (area) { area.classList.toggle("gaze-open", !!gz && gz.state === "open"); area.classList.toggle("drained", !!f && m.powerdrain > 0 && !!f.drained); }
        const g = Game.state;
        if (!g.puzzle) return;
        const aim = f && m.lasers > 0 ? f.laser : null, lings = new Set<any>(f && m.eggs > 0 && f.lings ? f.lings.map(l => l.r + "," + l.c) : []);
        scopeAll().forEach(([r, c]) => {
            const cell = Game.cellEl(r, c), id = r + "," + c;
            if (!cell) return;
            fxSet(cell, "laser-aim", !!aim && (aim.row ? r : c) === aim.at);
            fxSet(cell, "autofix", !!f && m.autocorrect > 0 && !!f.autoFix && f.autoFix.has(id));
            fxSet(cell, "wildfire", !!f && m.wildfire > 0 && !!f.fire && f.fire.has(id));
            fxSet(cell, "egg", !!f && m.eggs > 0 && !!f.eggs && f.eggs.has(id));
            fxSet(cell, "cracked", !!f && !!f.eggs && f.eggs.has(id) && f.eggs.get(id).hits < 3);
            fxSet(cell, "wyrmling", lings.has(id));
            const nut = !!f && m.cluster > 0 && f.nuts && f.nuts.find(n => n.r === r && n.c === c);
            if (nut && !cell.classList.contains("cluster-nut")) cell.style.setProperty("--fuse", nut.t.toFixed(2) + "s");
            fxSet(cell, "cluster-nut", !!nut);
            const rooted = !!f && m.rootbind > 0 && !!f.rootWord ? Game.cellsOf(f.rootWord).findIndex(([r2, c2]) => r2 === r && c2 === c) : -1;
            if (rooted >= 0 && !cell.classList.contains("rooted")) cell.style.setProperty("--creep", rooted as any);
            fxSet(cell, "rooted", rooted >= 0);
        });
    }
    // Laser Grid: the line (a row or a column) with the most letters it can burn
    function aimLaser() {
        const loose = looseLetters(), n = Game.state.puzzle.size, lines = [];
        for (let at = 0; at < n; at++) for (const row of [true, false]) lines.push({ row, at, score: loose.filter(([r, c]) => (row ? r : c) === at).length + Math.random() * 0.8 });
        return lines.sort((a, b) => b.score - a.score)[0];
    }
    function ignite(f, n) {
        for (const [r, c] of some(looseLetters().filter(([r, c]) => !f.fire.has(r + "," + c)), n)) f.fire.set(r + "," + c, 0);
    }
    function layEggs(f, n) {
        const g = Game.state, safe = safeCells();
        const free = some(scopeAll().filter(([r, c]) => !Game.isLocked(r, c) && !safe.has(r + "," + c) && !f.eggs.has(r + "," + c)), 999);
        free.sort((a, b) => (!!g.letters[b[0]][b[1]] as any) - (!!g.letters[a[0]][a[1]] as any));
        for (const [r, c] of free.slice(0, n)) f.eggs.set(r + "," + c, { t: 7, hits: 3 });
    }
    function forgeTick(f, g, dt) {
        const armor = f.buff.armor > 0;
        if (f.me.captcha > 0) f.capMax = f.capMax || f.me.captcha;
        else {
            f.capMax = 0;
            if (f.cap) { f.cap = null; bossWipe(some(scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)), armor ? 3 : 5).map(([r, c]) => [r, c, ""])); floatText("Not human enough", false); FX.shake(10, 400); }
        }
        if (!(f.me.autocorrect > 0)) f.autoFix = null;
        if (f.me.lasers > 0) {
            f.laserT -= dt;
            if (f.laserT <= 0) {
                if (!f.laser) { f.laser = aimLaser(); f.laserT = 1.5; Sound.tone({ f: 500, f2: 1100, d: 0.35, v: 0.04, type: "triangle", boss: true }); }
                else {
                    const hit = looseLetters().filter(([r, c]) => (f.laser.row ? r : c) === f.laser.at).slice(0, armor ? 1 : 2);
                    scopeAll().filter(([r, c]) => (f.laser.row ? r : c) === f.laser.at).forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) U.restart(el, "zapped"); });
                    Sound.tone({ f: 1300, f2: 180, d: 0.25, v: 0.1, type: "sine", boss: true }); FX.shake(5, 200);
                    bossWipe(hit.map(([r, c]) => [r, c, ""]));
                    f.laser = null; f.laserT = 1.2;
                }
            }
        } else f.laser = null;
        if (f.me.powerdrain > 0) {
            const idle = (performance.now() - Math.max(lastKeyAt, f.drainFrom || 0)) / 1000;
            f.drained = idle > (armor ? 4 : 2.5);
            if (!f.drained) f.drainAcc = 0.6;
            else if ((f.drainAcc += dt) >= 1) {
                f.drainAcc = 0;
                const loose = looseLetters(), any = loose.length ? loose : scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c));
                if (any.length) { const [r, c] = U.pick(any); bossWipe([[r, c, ""]]); Sound.tone({ f: 300, f2: 70, d: 0.2, v: 0.08, type: "triangle", boss: true }); }
            }
        } else f.drained = false;
        if (f.me.gaze > 0 && f.gz) {
            const z = f.gz;
            if ((z.t -= dt) <= 0) {
                z.state = z.state === "shut" ? "stir" : z.state === "stir" ? "open" : "shut";
                z.t = z.state === "shut" ? 2.4 : z.state === "stir" ? 1.1 : armor ? 1.2 : 1.9;
                z.caught = false;
                if (z.state === "open") Sound.tone({ f: 70, f2: 52, d: 0.8, v: 0.2, type: "sine", boss: true });
            }
        } else f.gz = null;
        if (f.me.wildfire > 0 && f.fire) {
            if ((f.fireAcc += dt) >= 1) {
                f.fireAcc = 0;
                const safe = safeCells(), burnt = [], spread = [];
                for (const [id, age] of [...f.fire]) {
                    const [r, c] = id.split(",").map(Number);
                    if (!g.letters[r][c] || Game.isLocked(r, c) || safe.has(id)) { f.fire.delete(id); continue; }
                    if (age + 1 >= 5) { f.fire.delete(id); burnt.push([r, c, ""]); continue; }
                    f.fire.set(id, age + 1);
                    if (age + 1 === 2) spread.push([r, c]);
                }
                for (const [r, c] of spread) {
                    const next = looseLetters().filter(([r2, c2]) => Math.abs(r - r2) + Math.abs(c - c2) === 1 && !f.fire.has(r2 + "," + c2));
                    for (const [r2, c2] of some(next, armor ? 1 : 2)) if (f.fire.size < 8) f.fire.set(r2 + "," + c2, 0);
                }
                if (burnt.length) bossWipe(burnt);
                if (!f.fire.size) ignite(f, armor ? 1 : 2);
            }
        } else f.fire = null;
        if (f.me.cluster > 0 && f.nuts) {                                    // Acorn Bomb: a fuse runs out, a 3×3 goes
            for (const nut of [...f.nuts]) {
                if ((nut.t -= dt) > 0) continue;
                f.nuts = f.nuts.filter(n => n !== nut);
                const cell = Game.cellEl(nut.r, nut.c);
                if (cell) Spells.play("nutblast", { cells: [{ el: cell }], area: cell });
                Sound.tone({ f: 130, f2: 40, d: 0.4, v: 0.3, type: "sine", boss: true });
                bossWipe(scopeAll().filter(([r, c]) => Math.abs(r - nut.r) <= 1 && Math.abs(c - nut.c) <= 1 && g.letters[r][c] && !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
            }
            if (!f.nuts.length) f.me.cluster = 0;
        } else f.nuts = null;
        if (f.me.eggs > 0 && f.eggs) {
            if ((f.eggAcc += dt) >= 6) { f.eggAcc = 0; layEggs(f, 1); }
            for (const [id, egg] of [...f.eggs]) {
                if ((egg.t -= dt) > 0) continue;
                const [r, c] = id.split(",").map(Number);
                f.eggs.delete(id);
                f.lings.push({ r, c, acc: 0 });
                if (g.letters[r][c] && !Game.isLocked(r, c)) bossWipe([[r, c, ""]]);
                floatText("An egg hatched!", false);
            }
            for (const l of f.lings) {
                if ((l.acc += dt) < 1.7) continue;
                l.acc = 0;
                const near = scopeAll().filter(([r, c]) => Math.abs(l.r - r) + Math.abs(l.c - c) === 1 && !Game.isLocked(r, c));
                const food = near.filter(([r, c]) => g.letters[r][c]), to = food.length ? U.pick(food) : near.length ? U.pick(near) : null;
                if (!to) continue;
                [l.r, l.c] = to;
                if (g.letters[l.r][l.c]) bossWipe([[l.r, l.c, ""]]);
            }
        } else { f.eggs = null; f.lings = null; }
    }
    // ---- Poseidon: the sea turned on you ----
    // His trident, thrown into your board; a breath to hold; a wave to anchor against; the one calm eye of his storm;
    // a giant clam hoarding pearls; sirens that drag your cursor off; a whirlpool that keeps turning the rim.
    const seaEls: Record<string, any> = {};
    function seaEl(key, make) {
        const wrap = document.querySelector(".board-wrap");
        if (seaEls[key] && seaEls[key].parentNode !== wrap) { seaEls[key].remove(); delete seaEls[key]; }
        if (!seaEls[key] && wrap) { seaEls[key] = make(wrap); wrap.appendChild(seaEls[key]); }
        return seaEls[key];
    }
    // it never snaps away: it plays its leaving and then goes
    function seaDrop(key, how = "leaving") {
        const el = seaEls[key];
        if (!el) return;
        delete seaEls[key];
        el.classList.add(how);
        setTimeout(() => el.remove(), U.motion() === "still" ? 0 : 750);
    }
    // a square's middle and size, as parts of the board's wrap
    function onWrap(wrap, el) {
        const w = wrap.getBoundingClientRect(), r = el.getBoundingClientRect();
        return { x: (r.left + r.width / 2 - w.left) / w.width, y: (r.top + r.height / 2 - w.top) / w.height, w: r.width / w.width, h: r.height / w.height };
    }
    const FORK_LINES = "M30 4V122M10 128H50M11 128V150L7 164L18 154V128M30 122V168M49 128V150L53 164L42 154V128";
    const FORK = `<svg viewBox="0 0 60 170" aria-hidden="true"><path d="${FORK_LINES}" fill="none" stroke="#2b2233" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>`
        + `<path d="${FORK_LINES}" fill="none" stroke="#f2c24e" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/>`
        + '<path d="M28 10V116" stroke="#fff1a0" stroke-width="2"/><circle cx="30" cy="8" r="7" fill="#5fe8f4" stroke="#2b2233" stroke-width="3"/></svg>';
    // lightning from the prongs to each of the squares: three shapes of it, shown in turn
    function boltsFrom(wrap, tip, targets) {
        const box = wrap.getBoundingClientRect(), W = box.width, H = box.height;
        const bolt = (a, b) => {
            const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, n = 6;
            return "M" + Array.from({ length: n + 1 }, (_, i) => {
                const k = i / n, j = i && i < n ? (Math.random() - 0.5) * Math.min(26, len * 0.16) : 0;
                return `${(a.x + dx * k - dy / len * j).toFixed(1)} ${(a.y + dy * k + dx / len * j).toFixed(1)}`;
            }).join("L");
        };
        const from = { x: tip.x * W, y: tip.y * H };
        const frames = [0, 1, 2].map(i => {
            const d = targets.map(t => bolt(from, { x: t.x * W, y: t.y * H })).join("");
            return `<g class="st-frame f${i}"><path d="${d}" class="st-glow"/><path d="${d}" class="st-core"/></g>`;
        }).join("");
        const marks = targets.map(t => `<rect class="st-mark" x="${((t.x - t.w / 2) * W + 2).toFixed(1)}" y="${((t.y - t.h / 2) * H + 2).toFixed(1)}" width="${(t.w * W - 4).toFixed(1)}" height="${(t.h * H - 4).toFixed(1)}" rx="4"/>`).join("");
        return `<svg class="st-bolts" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" preserveAspectRatio="none" aria-hidden="true">${marks}${frames}</svg>`;
    }
    // a thing of the sea you press: once for the pointer, and for the keyboard
    function pressable(el, act) {
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); act(); });
        el.addEventListener("click", e => { e.stopPropagation(); if (!e.detail) act(); });
        return el;
    }
    function hitTrident() {
        const f = fight;
        if (!fightOn() || !f.trident) return;
        const t = f.trident;
        Sound.tone({ f: 1500 - t.hits * 260, f2: 600, d: 0.12, v: 0.11, type: "square", boss: true });
        if (--t.hits > 0) {
            const fork = seaEls.trident && seaEls.trident.querySelector(".st-fork");
            if (fork) { fork.querySelector("b").textContent = "×" + t.hits; U.restart(fork, "struck"); Powers.aura(fork, ["⚡", "✨"], "pop", 5, 500); }
            return;
        }
        f.trident = null; f.me.trident = 0;
        seaDrop("trident", "broken");
        FX.shake(8, 300);
        Sound.sample("jingle-block", { v: 0.5 });
        bossStun(2);
        floatText("You broke his trident: Poseidon is stunned (2s)");
        applyMe(); drawFight();
    }
    // it wasn't broken in time: the letters it holds go down to his own board
    function strikeTrident(f) {
        const g = Game.state, t = f.trident;
        f.trident = null;
        const took = t.cells.map(id => id.split(",").map(Number)).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c));
        seaDrop("trident", "struck-home");
        Sound.tone({ f: 180, f2: 40, d: 0.7, v: 0.28, type: "sawtooth", boss: true });
        Sound.tone({ f: 2400, f2: 300, d: 0.25, v: 0.07, type: "square", boss: true });
        if (!took.length) return;
        for (const [r, c] of took) { const cell = Game.cellEl(r, c); if (cell) { U.restart(cell, "zapped"); Powers.aura(cell, ["⚡", "🫧"], "pop", 4, 600); } }
        Game.setLetters(took.map(([r, c]) => [r, c, ""]));
        bossGain(took.length);
        FX.shake(12, 450);
        floatText(`The trident drags ${took.length} ${took.length === 1 ? "letter" : "letters"} to Poseidon`, false);
    }
    // Hold Your Breath: a bubble rises beside the board; catch it for air
    function riseBubble(f) {
        const holder = seaEls.air;
        if (!holder) return;
        const b = U.el("button", { type: "button", class: "sea-bubble", "aria-label": "Air bubble", style: { left: (6 + Math.random() * 86) + "%" } });
        pressable(b, () => {
            if (fight !== f || !f.air || b.classList.contains("popped")) return;
            f.air.left = Math.min(f.air.max, f.air.left + 3);
            f.gasp = 0;
            b.classList.add("popped");
            Sound.tone({ f: 380, f2: 1150, d: 0.12, v: 0.09, type: "sine", boss: true });
            setTimeout(() => b.remove(), 300);
            drawSea();
        });
        b.addEventListener("animationend", e => { if (e.animationName === "bubble-rise") b.remove(); });
        holder.querySelector(".sa-sea").appendChild(b);
    }
    // The Tsunami: it breaks over the board and takes the letters you didn't anchor
    function breakWave(f) {
        const wave = f.wave;
        f.wave = null;
        const lost = some(looseLetters().filter(([r, c]) => !wave.anchors.has(r + "," + c)), f.buff.armor > 0 ? 5 : 9);
        seaDrop("wave", "crash");
        FX.shake(14, 600);
        Sound.tone({ f: 120, f2: 36, d: 1.1, v: 0.3, type: "sawtooth", boss: true });
        if (lost.length) setTimeout(() => { if (fight === f && !f.over) bossWipe(lost.map(([r, c]) => [r, c, ""])); }, U.motion() === "still" ? 0 : 320);
        else floatText("Your anchors held");
    }
    function anchorTap(r, c) {
        const f = fight, id = r + "," + c, w = f.wave;
        if (!Game.state.letters[r][c]) return false;
        if (w.anchors.has(id)) w.anchors.delete(id);
        else if (w.anchors.size < w.max) { w.anchors.add(id); Sound.tone({ f: 210, f2: 150, d: 0.12, v: 0.13, type: "triangle", boss: true }); }
        else { floatText("No anchors left: click one to move it", false); return true; }
        drawSea();
        return true;
    }
    // the storm around the eye: its rings, the clouds and the lightning (campaign.css .sea-eye)
    const STORM_EYE = '<i></i><i></i><svg class="se-clouds" viewBox="0 0 200 200"><defs><radialGradient id="se-deep"><stop offset="0" stop-color="#1f2a3d"/><stop offset=".6" stop-color="#1f2a3d" stop-opacity=".85"/><stop offset="1" stop-color="#1f2a3d" stop-opacity="0"/></radialGradient><radialGradient id="se-mid"><stop offset="0" stop-color="#455873"/><stop offset=".6" stop-color="#455873" stop-opacity=".85"/><stop offset="1" stop-color="#455873" stop-opacity="0"/></radialGradient><radialGradient id="se-lit"><stop offset="0" stop-color="#a9bdd8"/><stop offset=".6" stop-color="#a9bdd8" stop-opacity=".85"/><stop offset="1" stop-color="#a9bdd8" stop-opacity="0"/></radialGradient></defs><ellipse cx="186" cy="102" rx="28" ry="22" fill="url(#se-deep)"/><ellipse cx="178" cy="135" rx="28" ry="23" fill="url(#se-deep)"/><ellipse cx="168" cy="149" rx="29" ry="23" fill="url(#se-deep)"/><ellipse cx="142" cy="177" rx="23" ry="18" fill="url(#se-deep)"/><ellipse cx="115" cy="181" rx="26" ry="21" fill="url(#se-deep)"/><ellipse cx="85" cy="179" rx="24" ry="19" fill="url(#se-deep)"/><ellipse cx="59" cy="177" rx="27" ry="22" fill="url(#se-deep)"/><ellipse cx="37" cy="159" rx="23" ry="18" fill="url(#se-deep)"/><ellipse cx="23" cy="126" rx="22" ry="18" fill="url(#se-deep)"/><ellipse cx="18" cy="95" rx="24" ry="19" fill="url(#se-deep)"/><ellipse cx="21" cy="64" rx="24" ry="19" fill="url(#se-deep)"/><ellipse cx="40" cy="41" rx="27" ry="21" fill="url(#se-deep)"/><ellipse cx="53" cy="26" rx="27" ry="21" fill="url(#se-deep)"/><ellipse cx="91" cy="13" rx="24" ry="19" fill="url(#se-deep)"/><ellipse cx="112" cy="20" rx="23" ry="18" fill="url(#se-deep)"/><ellipse cx="136" cy="26" rx="26" ry="21" fill="url(#se-deep)"/><ellipse cx="161" cy="40" rx="24" ry="19" fill="url(#se-deep)"/><ellipse cx="180" cy="68" rx="25" ry="20" fill="url(#se-deep)"/><ellipse cx="171" cy="109" rx="18" ry="14" fill="url(#se-mid)"/><ellipse cx="168" cy="130" rx="15" ry="12" fill="url(#se-mid)"/><ellipse cx="159" cy="150" rx="15" ry="12" fill="url(#se-mid)"/><ellipse cx="141" cy="163" rx="20" ry="16" fill="url(#se-mid)"/><ellipse cx="120" cy="166" rx="20" ry="16" fill="url(#se-mid)"/><ellipse cx="101" cy="172" rx="18" ry="15" fill="url(#se-mid)"/><ellipse cx="81" cy="167" rx="15" ry="12" fill="url(#se-mid)"/><ellipse cx="63" cy="160" rx="21" ry="17" fill="url(#se-mid)"/><ellipse cx="47" cy="147" rx="20" ry="16" fill="url(#se-mid)"/><ellipse cx="31" cy="133" rx="21" ry="17" fill="url(#se-mid)"/><ellipse cx="29" cy="111" rx="17" ry="14" fill="url(#se-mid)"/><ellipse cx="27" cy="91" rx="20" ry="16" fill="url(#se-mid)"/><ellipse cx="36" cy="72" rx="19" ry="16" fill="url(#se-mid)"/><ellipse cx="42" cy="51" rx="20" ry="16" fill="url(#se-mid)"/><ellipse cx="62" cy="42" rx="21" ry="17" fill="url(#se-mid)"/><ellipse cx="80" cy="33" rx="17" ry="14" fill="url(#se-mid)"/><ellipse cx="99" cy="26" rx="21" ry="16" fill="url(#se-mid)"/><ellipse cx="119" cy="31" rx="21" ry="16" fill="url(#se-mid)"/><ellipse cx="139" cy="38" rx="17" ry="13" fill="url(#se-mid)"/><ellipse cx="153" cy="52" rx="16" ry="13" fill="url(#se-mid)"/><ellipse cx="163" cy="70" rx="16" ry="13" fill="url(#se-mid)"/><ellipse cx="174" cy="88" rx="21" ry="17" fill="url(#se-mid)"/><ellipse cx="164" cy="120" rx="7" ry="6" fill="url(#se-lit)"/><ellipse cx="154" cy="146" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="131" cy="160" rx="8" ry="6" fill="url(#se-lit)"/><ellipse cx="106" cy="169" rx="10" ry="8" fill="url(#se-lit)"/><ellipse cx="79" cy="165" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="57" cy="151" rx="11" ry="9" fill="url(#se-lit)"/><ellipse cx="41" cy="130" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="30" cy="106" rx="8" ry="6" fill="url(#se-lit)"/><ellipse cx="34" cy="79" rx="11" ry="9" fill="url(#se-lit)"/><ellipse cx="47" cy="55" rx="10" ry="8" fill="url(#se-lit)"/><ellipse cx="70" cy="41" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="94" cy="33" rx="10" ry="8" fill="url(#se-lit)"/><ellipse cx="121" cy="36" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="146" cy="46" rx="10" ry="8" fill="url(#se-lit)"/><ellipse cx="163" cy="68" rx="9" ry="7" fill="url(#se-lit)"/><ellipse cx="168" cy="94" rx="10" ry="8" fill="url(#se-lit)"/></svg><svg class="se-bolts" viewBox="0 0 200 200"><g><path d="M54 50 L36 44 L44 34 L22 26 L28 18 L6 4" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M54 50 L36 44 L44 34 L22 26 L28 18 L6 4" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M146 50 L158 36 L168 42 L176 24 L196 18" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M146 50 L158 36 L168 42 L176 24 L196 18" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M150 146 L170 150 L164 162 L184 168 L190 192" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M150 146 L170 150 L164 162 L184 168 L190 192" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M52 150 L46 168 L34 162 L28 184 L8 196" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M52 150 L46 168 L34 162 L28 184 L8 196" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M100 38 L90 24 L104 20 L92 4 L100 -10" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M100 38 L90 24 L104 20 L92 4 L100 -10" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M162 100 L176 90 L182 106 L204 98" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M162 100 L176 90 L182 106 L204 98" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><g><path d="M38 102 L22 112 L18 96 L-4 104" fill="none" stroke="#5cc4ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><path d="M38 102 L22 112 L18 96 L-4 104" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g></svg>';
    // Eye of the Storm: the calm moves on to somewhere with squares still to fill
    const inEye = (eye, r, c) => Math.abs(r - eye.r) <= eye.reach && Math.abs(c - eye.c) <= eye.reach;
    const seaWords = () => [...Game.state.puzzle.across, ...Game.state.puzzle.down];
    const unsolved = ([r, c]) => Game.state.letters[r][c] !== Game.state.puzzle.solution[r][c];
    function moveEye(f) {
        const g = Game.state, n = g.puzzle.size, reach = 1, todo = scopeAll().filter(unsolved);
        const [r, c] = U.pick(todo.length ? todo : scopeAll()), at = v => U.clamp(v, reach, n - 1 - reach);
        f.eye = { r: at(r), c: at(c), reach, t: 3.4 };
        const inside = todo.filter(([r2, c2]) => inEye(f.eye, r2, c2));
        if (!inside.length || inEye(f.eye, g.row, g.col)) return;
        const e = seaWords().find(w => Game.cellsOf(w).some(([r2, c2]) => r2 === inside[0][0] && c2 === inside[0][1]));
        if (e) { Game.selectEntry(e); [g.row, g.col] = inside[0]; Game.render(); }
    }
    // The Giant Clam: it opens now and then; a pearl taken while it's open is your letter back
    function tapClam() {
        const f = fight, g = Game.state, k = f && f.clam;
        if (!fightOn() || !k) return;
        const el = seaEls.clam;
        if (!k.open) { if (el) U.restart(el, "snap"); Sound.tone({ f: 150, f2: 90, d: 0.09, v: 0.14, type: "square", boss: true }); floatText("Wait until it opens", false); return; }
        const i = k.pearls.findIndex(([r, c]) => !g.letters[r][c]);
        const [r, c, ch] = k.pearls.splice(i < 0 ? 0 : i, 1)[0];
        if (!g.letters[r][c]) { Game.setLetters([[r, c, ch]]); const cell = Game.cellEl(r, c); if (cell) { U.restart(cell, "flip"); Powers.aura(cell, ["🦪", "✨"], "pop", 4, 600); } }
        k.open = false; k.t = 1.4;
        Sound.tone({ f: 880, f2: 1320, d: 0.16, v: 0.09, type: "sine", boss: true });
        if (!k.pearls.length) { f.clam = null; f.me.clam = 0; bossStun(1.5); floatText("Every pearl taken back"); }
        applyMe(); drawFight();
    }
    // Siren Song: your cursor is called away to another word
    function siren(f) {
        const g = Game.state, here = currentMyEntry();
        const others = seaWords().filter(e => e !== here && Game.cellsOf(e).some(unsolved));
        if (!others.length) return;
        Game.selectEntry(U.pick(others));
        if (seaEls.siren) U.restart(seaEls.siren, "sings");
        Sound.tone({ f: 660, f2: 990, d: 0.45, v: 0.06, type: "sine", boss: true });
        const cell = Game.cellEl(g.row, g.col);
        if (cell) Powers.aura(cell, ["🎵", "🎶"], "rise", 4, 700);
    }
    // Maelstrom: the rim turns one square along (and on a big board, the ring inside it turns back)
    function turnRings() {
        const g = Game.state, n = g.puzzle.size, safe = safeCells(), sets = [];
        for (let d = 0; d < (n >= 7 ? 2 : 1); d++) {
            const lo = d, hi = n - 1 - d, ring = [];
            for (let c = lo; c <= hi; c++) ring.push([lo, c]);
            for (let r = lo + 1; r <= hi; r++) ring.push([r, hi]);
            for (let c = hi - 1; c >= lo; c--) ring.push([hi, c]);
            for (let r = hi - 1; r > lo; r--) ring.push([r, lo]);
            const loose = ring.filter(([r, c]) => g.puzzle.solution[r][c] !== "." && !Game.isLocked(r, c) && !safe.has(r + "," + c));
            const was = loose.map(([r, c]) => g.letters[r][c]);
            loose.forEach(([r, c], i) => {
                const next = was[(i + (d ? 1 : was.length - 1)) % was.length];
                if (next !== was[i]) sets.push([r, c, next]);
            });
        }
        if (sets.length) bossWipe(sets);
        Sound.tone({ f: 190, f2: 330, d: 0.5, v: 0.08, type: "triangle", boss: true });
    }
    function seaTick(f, g, dt) {
        const armor = f.buff.armor > 0;
        if (f.trident && !(f.me.trident > 0)) strikeTrident(f);
        if (f.me.breath > 0 && f.air) {
            if ((f.air.acc += dt) >= 1.3) { f.air.acc = 0; riseBubble(f); }
            if (f.gasp > 0 && (f.gasp -= dt) <= 0) { f.gasp = 0; f.air.left = Math.max(f.air.left, 4); }
        } else { f.air = null; f.gasp = 0; }
        if (f.wave && !(f.me.tsunami > 0)) breakWave(f);
        if (f.me.stormeye > 0 && f.eye) { if ((f.eye.t -= dt) <= 0) moveEye(f); }
        else f.eye = null;
        if (f.clam) {
            if (!(f.me.clam > 0)) {
                const n = f.clam.pearls.length;
                f.clam = null;
                bossGain(n);
                floatText(`The clam sinks with ${n} ${n === 1 ? "pearl" : "pearls"}: Poseidon's now`, false);
            } else if ((f.clam.t -= dt) <= 0) {
                f.clam.open = !f.clam.open;
                f.clam.t = f.clam.open ? (armor ? 1.9 : 1.2) : 2.2;
                if (f.clam.open) Sound.tone({ f: 320, f2: 520, d: 0.18, v: 0.06, type: "triangle", boss: true });
            }
        }
        if (f.me.siren > 0) { if ((f.sirenAcc += dt) >= (armor ? 5 : 3.5)) { f.sirenAcc = 0; siren(f); } }
        if (f.me.maelstrom > 0) { if ((f.whirlAcc += dt) >= (armor ? 3.6 : 2.6)) { f.whirlAcc = 0; turnRings(); } }
        // the barnacles creep onto the squares beside them while any are left
        if (f.barn && f.barn.size && f.barn.size < 7 && (f.barnAcc = (f.barnAcc || 0) + dt) >= (armor ? 7 : 4.5)) {
            f.barnAcc = 0;
            const near = looseLetters().filter(([r, c]) => !f.barn.has(r + "," + c) && [...f.barn.keys()].some(id => { const [r2, c2] = id.split(",").map(Number); return Math.abs(r - r2) + Math.abs(c - c2) === 1; }));
            if (near.length) { const [r, c] = U.pick(near); f.barn.set(r + "," + c, 2); Sound.tone({ f: 340, f2: 520, d: 0.07, v: 0.07, type: "triangle", boss: true }); applyMe(); drawFight(); }
        }
    }
    const CLAM = '<svg viewBox="0 0 120 80" aria-hidden="true"><g><path d="M6 46Q60 90 114 46L104 42Q60 56 16 42Z" fill="#7d6f9e" stroke="#2b2233" stroke-width="3"/><path d="M30 56L60 48M90 56L60 48M60 72V48" stroke="#4c4268" stroke-width="2"/></g>'
        + '<g class="gc-pearl"><circle cx="60" cy="42" r="13" fill="#fff6ee" stroke="#c9a9b8" stroke-width="2"/><circle cx="55" cy="37" r="4" fill="#fff"/></g>'
        + '<g class="gc-lid"><path d="M6 46Q12 4 60 4Q108 4 114 46L99 40L88 49L74 40L60 49L46 40L32 49L21 40Z" fill="#a191c4" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M60 8V38M38 12L46 36M82 12L74 36M20 24L32 40M100 24L88 40" stroke="#6a5a8e" stroke-width="2"/></g></svg><b></b>';
    const SIREN = '<svg viewBox="0 0 90 110"><path d="M20 100Q46 84 74 100Z" fill="#46607a" stroke="#14202e" stroke-width="3"/><path d="M44 58C34 72 36 84 52 90C66 94 76 86 82 76L84 94L70 90C62 102 38 100 30 86C24 74 28 62 36 54Z" fill="#3fc8a8" stroke="#14303a" stroke-width="3" stroke-linejoin="round"/>'
        + '<path d="M34 38Q46 30 52 40L46 60L35 55Z" fill="#a8e6dc" stroke="#14303a" stroke-width="3"/><path d="M50 14C68 14 70 38 76 54C64 52 58 44 56 34Z" fill="#8a3fa8" stroke="#2b1236" stroke-width="3"/><circle cx="42" cy="24" r="13" fill="#bdeee4" stroke="#14303a" stroke-width="3"/>'
        + '<path d="M30 20C32 6 52 4 56 20C48 14 38 14 30 20Z" fill="#8a3fa8" stroke="#2b1236" stroke-width="2.5"/><path d="M34 22h6M45 22h4" stroke="#14303a" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="37" cy="31" rx="3" ry="4" fill="#5a1a3a"/></svg><b>♪</b><b>♫</b><b>♪</b>';
    const WHIRL = '<svg viewBox="-100 -100 200 200">' + [0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M8 0C20 -30 62 -34 70 4C76 40 46 76 4 82" fill="none" stroke="#e8fbff" stroke-width="5" stroke-linecap="round"/><path transform="rotate(${a + 45})" d="M30 8C40 -18 78 -18 88 14" fill="none" stroke="#7fd4ff" stroke-width="3" stroke-linecap="round"/>`).join("") + "</svg>";
    const WAVE = '<svg viewBox="0 0 120 400" preserveAspectRatio="none"><path class="sw-back" d="M0 0H62C96 40 118 74 96 112C82 134 58 128 60 108C40 130 52 168 84 172C104 214 62 250 90 292C104 330 76 366 96 400H0Z"/><path class="sw-front" d="M0 36H34C70 66 90 104 68 136C54 154 34 146 38 130C18 156 34 192 62 196C80 236 40 274 66 316C80 350 56 380 70 400H0Z"/><path class="sw-foam" d="M62 0C96 40 118 74 96 112C82 134 58 128 60 108M34 36C70 66 90 104 68 136C54 154 34 146 38 130M84 172C104 214 62 250 90 292C104 330 76 366 96 400"/></svg><p></p>';
    function drawSea() {
        const f = fight, m = f ? f.me : {}, g = Game.state;
        document.documentElement.classList.toggle("trident-thrown", !!(f && f.trident));
        if (f && f.trident && g.cells) {
            const t = f.trident;
            seaEl("trident", wrap => {
                const el = U.el("div", { class: "sea-trident" });
                const tip = { x: 0.035, y: 0.42 }, targets = t.cells.map(id => { const [r, c] = id.split(",").map(Number); return onWrap(wrap, Game.cellEl(r, c)); });
                el.innerHTML = boltsFrom(wrap, tip, targets);
                const fork = pressable(U.el("button", { type: "button", class: "st-fork", "aria-label": "Break the trident", html: FORK + "<b></b><i></i>", style: { left: tip.x * 100 + "%", top: tip.y * 100 + "%" } }), hitTrident);
                fork.querySelector("b").textContent = "×" + t.hits;
                fork.querySelector("i").style.animationDuration = t.time + "s";
                fork.querySelector("i").style.animationDelay = "-" + Math.max(0, t.time - m.trident).toFixed(2) + "s";
                el.appendChild(fork);
                return el;
            });
        } else seaDrop("trident");
        if (f && m.breath > 0 && f.air) {
            const el = seaEl("air", () => U.el("div", { class: "sea-air", html: '<div class="sa-gauge" role="img"></div><div class="sa-sea"></div><p>Out of Air</p>' }));
            if (el) {
                const gauge = el.querySelector(".sa-gauge"), sig = f.air.left + "/" + f.air.max;
                if (gauge.dataset.sig !== sig) {
                    gauge.dataset.sig = sig;
                    gauge.setAttribute("aria-label", `Air ${f.air.left} of ${f.air.max}`);
                    gauge.replaceChildren(...Array.from({ length: f.air.max }, (_, i) => U.el("i", { class: i < f.air.left ? "full" : "" })));
                }
                el.classList.toggle("empty", f.gasp > 0);
            }
        } else seaDrop("air");
        if (f && f.wave) {
            const el = seaEl("wave", () => { const w = U.el("div", { class: "sea-wave", "aria-hidden": "true", html: WAVE }); w.style.setProperty("--in", m.tsunami.toFixed(1) + "s"); return w; });
            if (el) {
                const left = f.wave.max - f.wave.anchors.size, say = left ? `Anchor ${left} ${left === 1 ? "Letter" : "Letters"}` : "Anchored", p = el.querySelector("p");
                if (p.textContent !== say) p.textContent = say;
            }
        } else seaDrop("wave");
        if (f && f.eye && g.cells) {
            const el = seaEl("eye", () => U.el("div", { class: "sea-eye", "aria-hidden": "true", html: STORM_EYE }));
            const e = f.eye, sig = e.r + "," + e.c;
            if (el && el.dataset.at !== sig) {
                const a = Game.cellEl(e.r - e.reach, e.c - e.reach), b = Game.cellEl(e.r + e.reach, e.c + e.reach);
                if (a && b) {
                    el.dataset.at = sig;
                    const p = onWrap(el.parentNode, a), q = onWrap(el.parentNode, b);
                    Object.assign(el.style, { left: (p.x - p.w / 2) * 100 + "%", top: (p.y - p.h / 2) * 100 + "%", width: (q.x - p.x + p.w) * 100 + "%", height: (q.y - p.y + p.h) * 100 + "%" });
                }
            }
        } else seaDrop("eye");
        if (f && f.clam) {
            const el = seaEl("clam", () => pressable(U.el("button", { type: "button", class: "sea-clam", html: CLAM }), tapClam));
            if (el) {
                el.classList.toggle("open", f.clam.open);
                const n = String(f.clam.pearls.length), tag = el.querySelector("b"), label = `Giant clam, ${n} pearls, ${f.clam.open ? "open" : "shut"}`;
                if (tag.textContent !== n) tag.textContent = n;
                if (el.getAttribute("aria-label") !== label) el.setAttribute("aria-label", label);
            }
        } else seaDrop("clam");
        if (f && m.siren > 0) seaEl("siren", () => U.el("div", { class: "sea-siren", "aria-hidden": "true", html: SIREN }));
        else seaDrop("siren");
        if (f && m.maelstrom > 0) seaEl("whirl", () => U.el("div", { class: "sea-whirl", "aria-hidden": "true", html: WHIRL }));
        else seaDrop("whirl");
        if (!g.puzzle || !g.cells) return;
        scopeAll().forEach(([r, c]) => {
            const cell = Game.cellEl(r, c);
            if (!cell) return;
            fxSet(cell, "anchored", !!(f && f.wave && f.wave.anchors.has(r + "," + c)));
            fxSet(cell, "stormed", !!(f && f.eye && !inEye(f.eye, r, c)));
        });
    }
    function seaClear() {
        for (const k of Object.keys(seaEls)) seaDrop(k);
        document.documentElement.classList.remove("trident-thrown");
    }
    // ---- The Sandworm: the desert working on your board ----
    // A tornado that wanders and carries letters off; a worm that hunts fast typing; your letters buried until you
    // brush them clean; and the pharaoh's scales, weighing one half of the board against the other.
    const FUNNEL = '<svg viewBox="0 0 100 130" aria-hidden="true"><ellipse class="tf-shadow" cx="50" cy="122" rx="30" ry="6" fill="rgba(60,30,6,.4)"/>'
        + [[14, 46, 11, "#e8c486"], [28, 40, 10, "#d6a862"], [43, 34, 9, "#f2d39a"], [58, 28, 8, "#c9974f"], [73, 22, 7, "#e0b872"], [88, 16, 6, "#b8803a"], [102, 10, 5, "#e8c486"], [115, 6, 3.5, "#a8702e"]]
            .map(([y, rx, ry, fill]: any[], i) => `<g class="tf-ring" style="--i:${i}"><ellipse cx="50" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" fill-opacity=".86" stroke="#6a3e14" stroke-width="2"/><path d="M${50 - rx * 0.8} ${y + 1}q${rx * 0.8} ${ry} ${rx * 1.6} 0" fill="none" stroke="#fff0d0" stroke-width="2" stroke-linecap="round"/></g>`).join("")
        + '<g class="tf-grit" fill="#8a5424"><circle cx="6" cy="30" r="3"/><circle cx="94" cy="48" r="2.5"/><circle cx="14" cy="72" r="2"/><circle cx="84" cy="86" r="3"/><circle cx="26" cy="104" r="2"/></g></svg><span class="tf-held"></span><b></b>';
    const SCALES = '<svg viewBox="0 0 200 74" aria-hidden="true"><path d="M100 14V66M78 68H122" stroke="#5a3a0c" stroke-width="7" stroke-linecap="round"/><path d="M100 14V66M80 68H120" stroke="#f2c24e" stroke-width="3" stroke-linecap="round"/>'
        + '<g class="ps-beam"><path d="M30 14H170" stroke="#5a3a0c" stroke-width="8" stroke-linecap="round"/><path d="M30 14H170" stroke="#ffe08a" stroke-width="3.5" stroke-linecap="round"/>'
        + [30, 170].map((x, i) => `<g class="ps-pan p${i}" style="transform-origin:${x}px 14px"><path d="M${x} 14L${x - 22} 44M${x} 14L${x + 22} 44" stroke="#8a6414" stroke-width="2"/><path d="M${x - 27} 44H${x + 27}Q${x + 22} 60 ${x} 60Q${x - 22} 60 ${x - 27} 44Z" fill="#d9a53a" stroke="#5a3a0c" stroke-width="3" stroke-linejoin="round"/><text x="${x}" y="57" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="14" fill="#2b1c04">0</text></g>`).join("")
        + '</g><circle cx="100" cy="14" r="8" fill="#5fe8c4" stroke="#5a3a0c" stroke-width="3"/></svg><p></p>';
    const duneWords = () => [...Game.state.puzzle.across, ...Game.state.puzzle.down];
    // the wandering tornado: one square a step, toward your letters
    function stepFunnel(f) {
        const g = Game.state, n = g.puzzle.size, t = f.funnel, safe = safeCells();
        const around = [-1, 0, 1].flatMap(dr => [-1, 0, 1].map(dc => [t.r + dr, t.c + dc])).filter(([r, c]) => (r !== t.r || c !== t.c) && r >= 0 && c >= 0 && r < n && c < n);
        const loose = ([r, c]) => !!g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c);
        const food = around.filter(loose);
        [t.r, t.c] = food.length && Math.random() < 0.8 ? U.pick(food) : U.pick(around);
        if (t.held.length < (f.buff.armor > 0 ? 2 : 4) && loose([t.r, t.c])) {
            t.held.push({ r: t.r, c: t.c, ch: g.letters[t.r][t.c] });
            Game.setLetters([[t.r, t.c, ""]]);
            Sound.tone({ f: 300, f2: 900, d: 0.18, v: 0.07, type: "triangle", boss: true });
        }
    }
    // it flings one of the letters it carries into some other empty square
    function flingHeld(f) {
        const g = Game.state, t = f.funnel;
        if (!t.held.length) return;
        const free = scopeAll().filter(([r, c]) => !g.letters[r][c] && !Game.isLocked(r, c) && !t.held.some(h => h.r === r && h.c === c));
        const h = t.held.shift();
        if (g.letters[h.r][h.c] === h.ch) return;                           // (put back by hand: nothing left to fling)
        const to = free.length ? U.pick(free) : [h.r, h.c];
        if (!g.letters[to[0]][to[1]]) bossWipe([[to[0], to[1], h.ch]]);
    }
    const sendHome = held => { const back = held.filter(h => !Game.state.letters[h.r][h.c]); if (back.length) Game.setLetters(back.map(h => [h.r, h.c, h.ch])); };
    function hitFunnel() {
        const f = fight, t = f && f.funnel;
        if (!fightOn() || !t) return;
        Sound.tone({ f: 520 + (4 - t.hits) * 130, f2: 240, d: 0.1, v: 0.1, type: "triangle", boss: true });
        if (--t.hits > 0) { if (duneEls.funnel) U.restart(duneEls.funnel, "struck"); drawDunes(); return; }
        sendHome(t.held);
        f.funnel = null; f.me.tornado = 0;
        duneDrop("funnel", "burst");
        floatText("The tornado blew itself out: your letters came back 🌪️");
        applyMe(); drawFight();
    }
    // Tremor Sense: it hunts what shakes the sand
    function breach(f) {
        const g = Game.state, e = currentMyEntry(), armor = f.buff.armor > 0;
        const loose = looseLetters(), here = e ? loose.filter(([r, c]) => Game.cellsOf(e).some(([r2, c2]) => r2 === r && c2 === c)) : [];
        const more = some(loose.filter(x => !here.includes(x)), Math.max(0, 4 - here.length));
        const gone = [...here, ...more].slice(0, armor ? 3 : 6);
        const cell = Game.cellEl(g.row, g.col);
        if (cell) Spells.play("breach", { cells: [{ el: cell }], area: cell });
        Sound.tone({ f: 70, f2: 32, d: 0.9, v: 0.3, type: "triangle", boss: true });
        FX.shake(15, 550);
        bossWipe(gone.map(([r, c]) => [r, c, ""]));
        floatText("The worm felt you!", false);
    }
    // Excavation: brush the sand off a square by sweeping the pointer back and forth over it
    function brush(r, c, much) {
        const f = fight, id = r + "," + c;
        if (!fightOn() || !f.dig || !f.dig.has(id)) return;
        const done = f.dig.get(id) + much, cell = Game.cellEl(r, c);
        if (done < 1) {
            f.dig.set(id, done);
            if (cell) cell.style.setProperty("--brush", done.toFixed(2));
            if ((f.brushAt || 0) < performance.now() - 120) { f.brushAt = performance.now(); Sound.tone({ f: 2400 + Math.random() * 900, f2: 1500, d: 0.05, v: 0.018, type: "triangle", boss: true }); }
            return;
        }
        f.dig.delete(id);
        if (cell) Powers.aura(cell, ["🟫", "✨"], "pop", 5, 500);
        Sound.tone({ f: 740, f2: 1100, d: 0.12, v: 0.07, type: "sine", boss: true });
        if (!f.dig.size) { f.dig = null; f.me.excavate = 0; bossStun(1.5); floatText("Every letter dug out"); }
        applyMe(); drawFight();
    }
    let brushFrom = null;
    function brushMove(e) {
        const f = fight;
        if (!f || !f.dig) { brushFrom = null; return; }
        const cell = (e.target as any).closest && (e.target as any).closest("#board .cell.sanded");
        if (!cell) { brushFrom = null; return; }
        const at = { x: e.clientX, y: e.clientY, cell };
        if (brushFrom && brushFrom.cell === cell) {
            const far = Math.min(40, Math.hypot(at.x - brushFrom.x, at.y - brushFrom.y)) / Math.max(1, f.digWide || (f.digWide = (cell as any).offsetWidth * U.zoom()));
            const spot = [...f.dig.keys()].map(id => id.split(",").map(Number)).find(([r, c]) => Game.cellEl(r, c) === cell);
            if (spot && far) brush(spot[0], spot[1], far / (f.buff.armor > 0 ? 1.6 : 2.6));
        }
        brushFrom = at;
    }
    document.addEventListener("pointermove", brushMove, { passive: true });
    // The Pharaoh's Scales: the two halves of your board, weighed
    function weigh() {
        const g = Game.state, n = g.puzzle.size, half = Math.floor(n / 2);
        const side = keep => scopeAll().filter(([r, c]) => keep(c) && g.letters[r][c]);
        return [side(c => c < half), side(c => c >= n - half)];
    }
    function judge(f) {
        const s = f.scales, [l, r] = weigh();
        f.scales = null;
        duneDrop("scales"); duneDrop("split");
        if (Math.abs(l.length - r.length) <= s.tol) { bossStun(2.5); Sound.tone({ f: 880, f2: 1320, d: 0.5, v: 0.09, type: "sine", boss: true }); floatText("Balanced: the worm is stunned (2.5s)"); return; }
        const safe = safeCells(), heavy = (l.length > r.length ? l : r).filter(([a, b]) => !Game.isLocked(a, b) && !safe.has(a + "," + b));
        Sound.tone({ f: 130, f2: 60, d: 1, v: 0.24, type: "triangle", boss: true });
        FX.shake(12, 450);
        bossWipe(some(heavy, f.buff.armor > 0 ? 3 : 6).map(([a, b]) => [a, b, ""]));
        floatText("Found wanting: the heavy side crumbles", false);
    }
    function duneTick(f, g, dt) {
        if (f.funnel) {
            const t = f.funnel;
            if (!(f.me.tornado > 0)) { while (t.held.length) flingHeld(f); f.funnel = null; duneDrop("funnel"); }
            else {
                if ((t.step += dt) >= 0.75) { t.step = 0; stepFunnel(f); }
                if ((t.fling += dt) >= 2.6) { t.fling = 0; flingHeld(f); }
            }
        }
        if (f.me.tremor > 0 && f.trem) {
            f.trem.v = Math.max(0, f.trem.v - dt * 1.25);
        } else f.trem = null;
        if (f.dig && !(f.me.excavate > 0)) {
            const lost = [...f.dig.keys()].map(id => id.split(",").map(Number)).filter(([r, c]) => !Game.isLocked(r, c));
            f.dig = null;
            bossWipe(lost.map(([r, c]) => [r, c, ""]));
            if (lost.length) floatText(`${lost.length} ${lost.length === 1 ? "letter stays" : "letters stay"} buried`, false);
        }
        if (f.scales && !(f.me.scales > 0)) judge(f);
    }
    const duneEls: Record<string, any> = {};
    function duneEl(key, make) {
        const wrap = document.querySelector(".board-wrap");
        if (duneEls[key] && duneEls[key].parentNode !== wrap) { duneEls[key].remove(); delete duneEls[key]; }
        if (!duneEls[key] && wrap) { duneEls[key] = make(wrap); wrap.appendChild(duneEls[key]); }
        return duneEls[key];
    }
    function duneDrop(key, how = "leaving") {
        const el = duneEls[key];
        if (!el) return;
        delete duneEls[key];
        el.classList.add(how);
        setTimeout(() => el.remove(), U.motion() === "still" ? 0 : 750);
    }
    function drawDunes() {
        const f = fight, g = Game.state;
        if (f && f.funnel && g.cells) {
            const el = duneEl("funnel", () => pressable(U.el("button", { type: "button", class: "sand-funnel", html: FUNNEL }), hitFunnel));
            if (el) {
                const t = f.funnel, sig = t.r + "," + t.c, cell = Game.cellEl(t.r, t.c);
                if (cell && el.dataset.at !== sig) { el.dataset.at = sig; const p = onWrap(el.parentNode, cell); Object.assign(el.style, { left: p.x * 100 + "%", top: (p.y + p.h * 0.45) * 100 + "%", width: p.w * 165 + "%" }); }
                const held = t.held.map(h => h.ch).join(""), holder = el.querySelector(".tf-held"), hits = "×" + t.hits, tag = el.querySelector("b");
                if (holder.dataset.held !== held) { holder.dataset.held = held; holder.replaceChildren(...[...held].map((ch, i) => U.el("i", { text: ch, style: { "--i": i } }))); }
                if (tag.textContent !== hits) tag.textContent = hits;
                el.setAttribute("aria-label", `Sand tornado carrying ${held.length} letters: click ${t.hits} times`);
            }
        } else duneDrop("funnel");
        if (f && f.trem) {
            const el = duneEl("tremor", () => U.el("div", { class: "dune-tremor", role: "meter", "aria-label": "Tremor", html: '<b>Type Calmly</b><span><i></i></span>' }));
            if (el) {
                const k = Math.min(1, f.trem.v / f.trem.max), say = k > 0.7 ? "It Hears You" : "Type Calmly", head = el.querySelector("b");
                el.querySelector("i").style.transform = `scaleX(${k.toFixed(2)})`;
                el.classList.toggle("loud", k > 0.7);
                if (head.textContent !== say) head.textContent = say;
            }
        } else duneDrop("tremor");
        if (f && f.scales && g.cells) {
            const el = duneEl("scales", () => U.el("div", { class: "pharaoh-scales", role: "status", html: SCALES }));
            const mid = duneEl("split", () => U.el("div", { class: "dune-split", "aria-hidden": "true" }));
            if (mid) {                                                       // the two edges of the ground neither pan counts
                const n = g.puzzle.size, half = Math.floor(n / 2), a = onWrap(mid.parentNode, Game.cellEl(0, half)), z = onWrap(mid.parentNode, Game.cellEl(0, n - half - 1));
                const lo = a.x - a.w / 2, hi = z.x + z.w / 2, x = Math.min(lo, hi) * 100, w = Math.abs(hi - lo) * 100, sig = x.toFixed(2) + "," + w.toFixed(2);
                if (mid.dataset.sig !== sig) { mid.dataset.sig = sig; mid.style.left = x + "%"; mid.style.width = w + "%"; }
            }
            if (el) {
                const [l, r] = weigh(), d = r.length - l.length, tilt = U.clamp(d * 3, -15, 15), fine = Math.abs(d) <= f.scales.tol, sig = l.length + "/" + r.length;
                if (el.dataset.sig !== sig) {
                    el.dataset.sig = sig;
                    el.querySelector(".ps-beam").style.transform = `rotate(${tilt}deg)`;
                    el.querySelectorAll(".ps-pan").forEach((p, i) => { p.style.transform = `rotate(${-tilt}deg)`; p.querySelector("text").textContent = String(i ? r.length : l.length); });
                    el.classList.toggle("fine", fine);
                    el.querySelector("p").textContent = fine ? "Balanced" : `Add to the ${d > 0 ? "Left" : "Right"}`;
                }
            }
        } else { duneDrop("scales"); duneDrop("split"); }
        if (!g.puzzle || !g.cells) return;
        scopeAll().forEach(([r, c]) => {
            const cell = Game.cellEl(r, c), id = r + "," + c;
            if (!cell) return;
            const under = !!(f && f.dig && f.dig.has(id));
            if (under && !cell.classList.contains("sanded")) cell.style.setProperty("--brush", f.dig.get(id).toFixed(2));
            fxSet(cell, "sanded", under);
        });
    }
    function duneClear() { for (const k of Object.keys(duneEls)) duneDrop(k); }
    // ---- The Lava Beast: rock, crystal and fire ----
    // Boulders dropped on your board that you drag off, a prism that copies your typing into the opposite square, a
    // magma heart to strike on its beat, and a fault that slides the two halves of the board apart.
    const BOULDER = '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="52" cy="88" rx="40" ry="9" fill="rgba(20,4,0,.45)"/><path d="M14 36L32 11L63 7L87 25L95 55L82 81L53 93L22 86L6 62Z" fill="#6b5146" stroke="#241410" stroke-width="3.5" stroke-linejoin="round"/>'
        + '<path d="M32 11L46 34L14 36ZM63 7L72 30L46 34ZM87 25L72 30L80 58L95 55Z" fill="#8d6f60"/><path d="M14 36L46 34L36 62L6 62ZM36 62L58 66L53 93L22 86Z" fill="#57413a"/>'
        + '<path class="bd-vein" d="M46 34L55 50L48 56L58 66L72 72L82 81M55 50L72 45L80 58M36 62L24 70" fill="none" stroke="#ff8a2a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 22L44 18M66 17L77 25" stroke="#c9ab98" stroke-width="3" stroke-linecap="round"/></svg>';
    const PRISM = '<svg viewBox="0 0 100 100" aria-hidden="true"><g class="pz-turn"><path d="M50 4L74 30L50 96L26 30Z" fill="rgba(120,220,255,.72)" stroke="#0e5a7a" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 4L60 30L50 96L40 30Z" fill="rgba(224,250,255,.85)"/><path d="M26 30H74" stroke="#0e5a7a" stroke-width="2"/></g>'
        + [[10, 54, -34], [90, 54, 34], [18, 18, -52], [82, 18, 52]].map(([x, y, a]) => `<path class="pz-chip" d="M${x} ${y - 11}l5 11-5 11-5-11Z" fill="#9fe8ff" stroke="#0e5a7a" stroke-width="1.5" transform="rotate(${a} ${x} ${y})"/>`).join("") + "</svg>";
    const HEART = '<i class="mh-ring"></i><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 92C14 68 4 46 14 28C24 11 43 14 50 28C57 14 76 11 86 28C96 46 86 68 50 92Z" fill="#8a1c0c" stroke="#2a0602" stroke-width="4" stroke-linejoin="round"/>'
        + '<path d="M50 82C24 64 16 46 22 34C29 22 43 25 50 38C57 25 71 22 78 34C84 46 76 64 50 82Z" fill="#ff5a1f"/><path class="mh-vein" d="M50 38L40 52L54 58L44 72M50 38L66 46L62 60M40 52L26 48" fill="none" stroke="#ffe08a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><b></b>';
    const BEAT = 1400;                                                       // the Magma Heart's beat, in milliseconds
    const squaresOf = rock => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([y, x]) => [rock.r + y, rock.c + x]).filter(([r, c]) => Game.state.puzzle.solution[r][c] !== ".");
    const underRock = id => !!(fight && fight.boulders && fight.boulders.some(rock => squaresOf(rock).some(([r, c]) => r + "," + c === id)));
    // where the rocks come down: the two-by-two patches with the most of your letters, clear of each other
    function dropRocks(count) {
        const g = Game.state, n = g.puzzle.size, loose = new Set<any>(looseLetters().map(([r, c]) => r + "," + c)), spots = [];
        for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
            const rock = { r, c }, cells = squaresOf(rock);
            if (cells.length >= 2) spots.push({ r, c, worth: cells.filter(([y, x]) => loose.has(y + "," + x)).length + cells.length * 0.1 + Math.random() * 0.4 });
        }
        const out = [];
        for (const s of spots.sort((a, b) => b.worth - a.worth)) if (out.length < count && out.every(o => Math.abs(o.r - s.r) > 1 || Math.abs(o.c - s.c) > 1)) out.push({ r: s.r, c: s.c, id: "rock" + out.length });
        return out;
    }
    function rollAway(rock, el, dx, dy) {
        const f = fight;
        if (!fightOn() || !f.boulders || !f.boulders.includes(rock)) return;
        f.boulders = f.boulders.filter(x => x !== rock);
        delete duneEls[rock.id];
        const far = 420, len = Math.max(1, Math.hypot(dx, dy));
        el.style.pointerEvents = "none";
        if (U.motion() === "still") el.remove();
        else el.animate([{ transform: `translate(${dx}px, ${dy}px)`, opacity: 1 }, { transform: `translate(${dx + dx / len * far}px, ${dy + dy / len * far + 160}px) rotate(${dx < 0 ? -420 : 420}deg)`, opacity: 0 }], { duration: 700, easing: "cubic-bezier(.3, .1, .7, 1)", fill: "forwards" }).onfinish = () => el.remove();
        Sound.tone({ f: 130, f2: 55, d: 0.5, v: 0.16, type: "triangle", boss: true });
        if (!f.boulders.length) { f.boulders = null; f.me.boulder = 0; floatText("Boulders rolled clear 🪨"); }
        applyMe(); drawFight();
    }
    function makeRock(rock) {
        const el = U.el("button", { type: "button", class: "lava-boulder", "aria-label": "A boulder: drag it off your board", html: BOULDER + "<span>Drag Off</span>" });
        let from = null;
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); from = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ } el.classList.add("held"); Sound.tone({ f: 75, f2: 60, d: 0.2, v: 0.12, type: "triangle", boss: true }); });
        el.addEventListener("pointermove", e => { if (from) el.style.transform = `translate(${(e.clientX - from.x) / U.zoom()}px, ${(e.clientY - from.y) / U.zoom()}px)`; });
        const drop = e => {
            if (!from) return;
            const dx = (e.clientX - from.x) / U.zoom(), dy = (e.clientY - from.y) / U.zoom(), b = document.getElementById("board").getBoundingClientRect();
            from = null;
            el.classList.remove("held");
            if (e.type === "pointerup" && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) rollAway(rock, el, dx, dy);
            else el.style.transform = "";
        };
        el.addEventListener("pointerup", drop);
        el.addEventListener("pointercancel", drop);
        el.addEventListener("click", e => e.stopPropagation());
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); rollAway(rock, el, 200, 40); } });
        return el;
    }
    // Crystal Prism: what you type lands in the square opposite too
    function refract(row, col, letter) {
        const g = Game.state, n = g.puzzle.size, r = n - 1 - row, c = n - 1 - col, safe = safeCells();
        if ((r === row && c === col) || g.puzzle.solution[r][c] === "." || Game.isLocked(r, c) || safe.has(r + "," + c) || g.letters[r][c] === letter) return;
        bossWipe([[r, c, letter]]);
        const a = Game.cellEl(row, col), b = Game.cellEl(r, c);
        if (a && b) Spells.play("prismbeam", { cells: [{ el: a }, { el: b }], area: b });
        Sound.tone({ f: 1760, f2: 2350, d: 0.12, v: 0.035, type: "sine", boss: true });
    }
    // Magma Heart: struck on the beat it cracks; struck off the beat it burns you; left alone it burns you anyway
    const offBeat = h => { const into = (performance.now() - h.t0) % BEAT; return Math.min(into, BEAT - into); };
    function burnSome(count) {
        const gone = some(looseLetters(), count);
        if (!gone.length) return;
        bossWipe(gone.map(([r, c]) => [r, c, ""]));
        gone.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) Powers.aura(el, ["🔥", "✨"], "rise", 5, 500); });
    }
    function strikeHeart() {
        const f = fight, h = f && f.heart;
        if (!fightOn() || !h) return;
        if (performance.now() - h.last < 500) return;
        h.last = performance.now();
        if (offBeat(h) > (f.buff.armor > 0 ? 360 : 270)) {
            if (duneEls.heart) U.restart(duneEls.heart, "missed");
            Sound.tone({ f: 150, f2: 90, d: 0.25, v: 0.14, type: "triangle", boss: true });
            burnSome(1);
            floatText("Off the beat!", false);
            return;
        }
        if (duneEls.heart) U.restart(duneEls.heart, "cracked");
        Sound.tone({ f: 988, f2: 740, d: 0.2, v: 0.1, type: "triangle", boss: true });
        if (--h.hits > 0) { drawCave(); return; }
        f.heart = null; f.me.heart = 0;
        duneDrop("heart", "burst");
        bossStun(2.5);
        floatText("The magma heart shattered (2.5s stun)");
        applyMe(); drawFight();
    }
    // Fault Line: the ground splits across the middle. The rows above slide one way, the rows below the other, and
    // whatever is pushed off the edge is gone
    function fault(step, lowerOnly) {
        const g = Game.state, n = g.puzzle.size, safe = safeCells(), mid = Math.floor(n / 2), sets = [];
        for (let r = lowerOnly ? mid : 0; r < n; r++) {
            const lane = [...Array(n).keys()].filter(c => g.puzzle.solution[r][c] !== "." && !Game.isLocked(r, c) && !safe.has(r + "," + c));
            const was = lane.map(c => g.letters[r][c]), way = r < mid ? -step : step;
            lane.forEach((c, i) => { const ch = was[i - way] || ""; if (ch !== was[i]) sets.push([r, c, ch]); });
        }
        bossWipe(sets);
        if (U.motion() !== "still") for (const [r, c] of sets) { const el = Game.cellEl(r, c); if (el) el.animate([{ translate: `${r < mid ? 60 : -60}% 0` }, { translate: "0 0" }], { duration: 480, easing: "cubic-bezier(.2, 1.5, .4, 1)" }); }
    }
    function caveTick(f, g) {
        if (f.lava && f.lava.size && !(f.me.lavacols > 0)) {                 // Lava Columns: a column still hot at the end burns
            const safe = safeCells(), hot = looseLetters().filter(([r, c]) => f.lava.has(c) && !safe.has(r + "," + c));
            f.lava = null;
            if (hot.length) {
                bossWipe(hot.map(([r, c]) => [r, c, ""]));
                hot.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) U.restart(el, "scorched"); });
                FX.shake(9, 320);
                floatText("The hot columns burned your letters", false);
            }
        }
        if (f.boulders && !(f.me.boulder > 0)) {                             // still sitting there: what's under is crushed
            const crushed = f.boulders.flatMap(squaresOf).filter(([r, c]) => !Game.isLocked(r, c) && !safeCells().has(r + "," + c));
            f.boulders.forEach(rock => duneDrop(rock.id, "sunk-in"));
            f.boulders = null;
            bossWipe(crushed.map(([r, c]) => [r, c, ""]));
            FX.shake(12, 420);
            Sound.tone({ f: 80, f2: 35, d: 0.7, v: 0.3, type: "triangle", boss: true });
        }
        const h = f.heart;
        if (h && !(f.me.heart > 0)) { f.heart = null; duneDrop("heart"); }
        else if (h) {
            const beat = Math.floor((performance.now() - h.t0) / BEAT);
            if (beat > h.beat) {
                h.beat = beat;
                [0, 0.13].forEach((t, i) => Sound.tone({ t, f: 70 - i * 12, f2: 40, d: 0.16, v: 0.2 - i * 0.07, type: "sine", boss: true }));
                if (beat % 3 === 0) { burnSome(f.buff.armor > 0 ? 1 : 2); FX.shake(5, 200); }
            }
        }
    }
    function drawCave() {
        const f = fight, g = Game.state;
        const rocks = f && f.boulders && g.cells ? f.boulders : [];
        for (const rock of rocks) {
            const el = duneEl(rock.id, () => makeRock(rock));
            if (!el) continue;
            const a = onWrap(el.parentNode, Game.cellEl(rock.r, rock.c)), z = onWrap(el.parentNode, Game.cellEl(rock.r + 1, rock.c + 1)), sig = [a.x, a.y, z.x, z.w].map(v => v.toFixed(3)).join();
            if (el.dataset.at !== sig) { el.dataset.at = sig; Object.assign(el.style, { left: (a.x - a.w / 2) * 100 + "%", top: (a.y - a.h / 2) * 100 + "%", width: (z.x + z.w / 2 - a.x + a.w / 2) * 100 + "%", height: (z.y + z.h / 2 - a.y + a.h / 2) * 100 + "%" }); }
        }
        for (const key of Object.keys(duneEls)) if (key.startsWith("rock") && !rocks.some(x => x.id === key)) duneDrop(key);
        if (f && f.me.prism > 0) duneEl("prism", () => U.el("div", { class: "lava-prism", "aria-hidden": "true", html: PRISM }));
        else duneDrop("prism", "burst");
        if (f && f.heart) {
            const el = duneEl("heart", () => {
                const b = pressable(U.el("button", { type: "button", class: "magma-heart", html: HEART }), strikeHeart);
                b.style.setProperty("--beat", BEAT + "ms");
                b.style.setProperty("--late", -((performance.now() - f.heart.t0) % BEAT) + "ms");
                return b;
            });
            if (el) { const say = "×" + f.heart.hits, tag = el.querySelector("b"); if (tag.textContent !== say) { tag.textContent = say; el.setAttribute("aria-label", `Magma heart: strike it on the beat ${f.heart.hits} times`); } }
        } else duneDrop("heart");
        if (!g.puzzle || !g.cells) return;
        scopeAll().forEach(([r, c]) => { const cell = Game.cellEl(r, c); if (cell) fxSet(cell, "under-rock", !!(f && f.boulders && underRock(r + "," + c))); });
    }

    // the secret bosses' moves that run on the fight's clock
    function secretTick(f, g, dt) {
        if (f.me.quicksand > 0 && f.sands && f.sands.size) {
            const now = performance.now(), safe = safeCells();
            for (const [id, s] of [...f.sands]) {
                const [r, c] = id.split(",").map(Number);
                if (safe.has(id) || Game.isLocked(r, c) || g.letters[r][c] !== s.ch) f.sands.delete(id);
                else if (now > s.until) { f.sands.delete(id); bossWipe([[r, c, ""]]); }
            }
        }
        if (f.hourOn && !(f.me.hourglass > 0)) { f.hourOn = false; bossGain(f.buff.armor > 0 ? 3 : 6); floatText("The sand ran out", false); }
        if (f.me.fuse > 0 && f.fuseCells && (f.fuseAcc = (f.fuseAcc || 0) + dt) >= (f.world === "cave" ? 1 : 2)) {
            f.fuseAcc = 0;
            while (f.fuseAt < f.fuseCells.length) {
                const [r, c] = f.fuseCells[f.fuseAt++];
                if (g.letters[r][c] && !Game.isLocked(r, c)) { bossWipe([[r, c, ""]]); break; }
            }
            if (f.fuseAt >= f.fuseCells.length) f.me.fuse = 0;
        }
    }
    // A boss's mess never snaps away. fxSet turns an effect's class on or off; as it comes off, whatever it drew over
    // the element (its ::before and ::after) is left behind for a moment as a ghost that fades and lifts away, and a
    // letter it was hiding settles back in. (Flips, tilts and filters glide back by themselves: campaign.css.)
    const GHOST_PROPS = ["position", "top", "left", "width", "height", "background", "border", "borderRadius", "boxShadow", "opacity", "transform", "transformOrigin", "filter", "clipPath", "mixBlendMode", "zIndex", "color", "font", "display", "alignItems", "justifyContent", "textAlign", "lineHeight", "padding", "boxSizing", "outline"];
    function ghostOff(el, host = el) {
        if (U.motion() === "still" || !el.offsetParent) return;
        const left = [];
        for (const p of ["::before", "::after"]) {
            const cs = getComputedStyle(el, p);
            if (!cs.content || cs.content === "none" || cs.content === "normal" || cs.display === "none" || +cs.opacity < 0.05) continue;
            const g = document.createElement("i");
            g.className = "heal-ghost";
            g.setAttribute("aria-hidden", "true");
            for (const k of GHOST_PROPS) g.style[k] = cs[k];
            const text = /^"(.*)"$/.exec(cs.content);
            if (text) g.textContent = text[1];
            left.push(g);
        }
        for (const g of left) { host.append(g); setTimeout(() => g.remove(), 750); }
    }
    function fxSet(el, cls, on) {
        on = !!on;
        if (el.classList.contains(cls) === on) return;
        const before = !on && [getComputedStyle(el, "::before").content, getComputedStyle(el, "::after").content].join();
        if (!on) ghostOff(el);
        el.classList.toggle(cls, on);
        if (!on && el.classList.contains("cell") && before) U.restart(el, "healed");
    }
    // the board's own covers (floods, dark, ink, static...) belong to the wrap round it, drawn by the area's class
    function areaSet(area, cls, on) {
        if (!on && area.classList.contains(cls)) { const wrap = area.querySelector(".board-wrap"); if (wrap) ghostOff(wrap); }
        area.classList.toggle(cls, !!on);
    }
    function applyMe() {
        const f = fight, m = f ? f.me : {}, on = k => m[k] > 0;
        const area = boardArea(), clues = document.querySelector(".clues"), board = document.getElementById("board");
        if (!area || !board) return;
        area.classList.toggle("fx-blind", on("ink"));
        clues.classList.toggle("fx-blind", on("ink"));
        for (const k of AREA_FX) areaSet(area, "fx-" + k, on(k));
        drawForge();
        drawSea();
        drawDunes();
        drawCave();
        drawGlitch();
        board.classList.toggle("fx-smudge", on("sour"));
        board.classList.toggle("fx-frozen", on("freeze"));
        board.classList.toggle("fx-wilt", on("drain"));
        // progress protects you: the flood stops at your finished words, the shaking and the tide ease off as you solve
        const safe = safeCells(), pct = myPct(), size = Game.state.puzzle ? Game.state.puzzle.size : 5, rows = doneAcrossRows();
        // Flash Flood rises over its whole duration and can cover the entire board. Each finished Across word in the
        // bottom half holds it back by a third
        if (on("halffog")) {
            f.floodMax = Math.max(f.floodMax || 0, m.halffog);
            const low = [...rows].filter(r => r >= size - Math.ceil(size / 2)).length;
            // it rises until 5 seconds are left, then stays at its height for those 5 seconds
            const rise = 25 + 75 * Math.min(1, (f.floodMax - m.halffog) / Math.max(1.5, f.floodMax - FLOOD_HOLD)), dammed = Math.max(0, 100 - 34 * low);
            setVar(area, "--flood", Math.min(rise, dammed).toFixed(1) + "%");
            area.classList.toggle("flood-dammed", dammed < rise);
        } else if (f) { f.floodMax = 0; area.classList.remove("flood-dammed"); }
        setVar(area, "--jit", Math.max(0.45, 1 - 0.55 * pct).toFixed(2));
        setVar(area, "--tide", (46 * Math.max(0, 1 - rows.size / 3)).toFixed(1) + "%");     // 3 finished rows hold it still
        clues.classList.toggle("fx-petals", on("petals"));
        if (Game.state.clueItems) for (const [entry, li] of Game.state.clueItems) li.classList.toggle("wrapped", on("wraps") && !!f.wrapped && f.wrapped.includes(entry));
        area.classList.toggle("fx-undertow", on("undertow"));
        if (on("undertow")) area.dataset.under = f.underDir === "across" ? "Across" : "Down"; else if (area.dataset.under) delete area.dataset.under;
        flareEl.classList.toggle("on", on("flare"));
        if (on("darkcreep")) setVar(area, "--dark", Math.min(0.97, 1 - m.darkcreep / Math.max(1, f.darkMax || m.darkcreep)).toFixed(2));
        // the Cursed Angel: wings closing over the sides, the drifting light, the stolen clues, the rows its rays aim at
        if (on("wings")) {
            const n = Game.state.puzzle ? Game.state.puzzle.size : 5, closed = Math.min(Math.floor((n - 1) / 2), 1 + Math.floor((f.wingsMax - m.wings) / 3.5));
            setVar(area, "--wing", (Math.max(0, closed - (f.wingsBack || 0)) / n * 100).toFixed(1) + "%");
        }
        if (on("holylight") && f.holy) {
            setVar(area, "--hx", (f.holy.x * 100).toFixed(1) + "%");
            setVar(area, "--hy", (f.holy.y * 100).toFixed(1) + "%");
            setVar(area, "--hr", (46 * (1 - (f.holyShrink || 0) / 3) + 8).toFixed(1) + "%");
        }
        drawDecree(on("decree") ? f.decree : null, f);
        document.querySelectorAll(".clues .clue-col").forEach((col, i) => col.classList.toggle("stolen", on("scripture") && f.stolenDir === (i === 0 ? "across" : "down")));
        const cb = document.getElementById("clue-bar");
        if (cb) cb.classList.toggle("fx-stolen", on("scripture") && Game.state.direction === f.stolenDir);
        // the clue text tricks end: put the clues back
        if (savedClues && !CLUE_TRICKS.some(on)) {
            if (f) f.fixedClues = null;
            document.querySelectorAll(".clues .clue-text").forEach((n, i) => { if (savedClues[i] != null && n.textContent !== savedClues[i]) { n.textContent = savedClues[i]; U.restart(n, "healed"); } });
            savedClues = null;
            Game.render();
        }
        if (on("mirageclue") || savedClues) fixClueBar();
        else if (f) f.mirage = null;
        // squares: snow, thorns, folds, confetti, gum, ghost and masked letters, the bomb
        const glitches = openGlitches(), slid = shiftOpen() ? new Set<any>(f.shifted.cells.map(([r, c]) => r + "," + c)) : null;
        const g = Game.state;
        if (g.puzzle && g.cells) scopeAll().forEach(([r, c]) => {
            const cell = Game.cellEl(r, c), id = r + "," + c;
            if (!cell) return;
            cell.classList.toggle("safe", safe.has(id));
            fxSet(cell, "snowed", (on("whiteout") || on("avalanche")) && !!f.snow && f.snow.has(id));
            fxSet(cell, "lava-col", on("lavacols") && !!f.lava && f.lava.has(c));
            fxSet(cell, "prickly", on("pinecones") && !!f.prickly && f.prickly.has(id));
            fxSet(cell, "barnacled", !!f.barn && f.barn.has(id));
            fxSet(cell, "buried", !!f.stash && f.stash.has(id));
            fxSet(cell, "crusted", !!f.crust && f.crust.has(id));
            const slag = f.slag && f.slag.get(id);
            fxSet(cell, "slagged", !!slag);
            if (slag) { if (cell.dataset.slag !== slag.ch) cell.dataset.slag = slag.ch; } else if (cell.dataset.slag) delete cell.dataset.slag;
            fxSet(cell, "sinking", on("quicksand") && !!f.sands && f.sands.has(id));
            fxSet(cell, "fusing", on("fuse") && !!f.fuseCells && f.fuseCells.slice(f.fuseAt).some(([r2, c2]) => r2 === r && c2 === c));
            fxSet(cell, "sunk", on("sinkhole") && !!f.sink && f.sink.has(id));
            fxSet(cell, "thorny", !!(f && f.thorns && f.thorns.cells.has(id)));
            fxSet(cell, "folded", (on("crumple") || on("creases")) && !!f.folds && f.folds.has(id));
            fxSet(cell, "piled", on("confetti") && !!f.piles && f.piles.has(id));
            fxSet(cell, "gummed", !!(f && f.gum && f.gum.cells.has(id)));
            fxSet(cell, "bombed", !!(f && f.bombAt && f.bombAt.r === r && f.bombAt.c === c));
            fxSet(cell, "bomb-zone", !!(f && f.bombAt && Math.abs(f.bombAt.r - r) <= 2 && Math.abs(f.bombAt.c - c) <= 2));
            fxSet(cell, "glitch-open", glitches.has(id));
            fxSet(cell, "shift-open", !!slid && slid.has(id));
            fxSet(cell, "ray-target", !!(f && f.pending && f.pending.kind === "judgment" && f.rays && f.rays.includes(r)));
            fxSet(cell, "x-target", !!(f && f.pending && f.pending.kind === "overload" && f.xbeam && Math.abs(r - f.xbeam[0]) === Math.abs(c - f.xbeam[1])));
            fxSet(cell, "lance-target", !!(f && f.pending && f.pending.kind === "lance" && f.lanceCol === c));
            fxSet(cell, "scan-safe", on("sweep") && !!f.scan && f.scan.safe.has(r) && r > f.scan.row);
            fxSet(cell, "reel-held", !!f && !!f.reels && f.reels.has(id));
            fxSet(cell, "frag-home", !!f && !!f.frags && f.frags.some(s => s.r === r && s.c === c));
            setVar(cell, "--sx", on("shatter") ? ((r % 2 ? 1 : -1) * (6 + (c % 3) * 3)) + "px" : "0px");
            fxSet(cell, "shattered", on("shatter"));
            // Corrupted Font: your letters show as other letters. Event Horizon: vowels vanish from view
            const ltr = g.letters[r][c], shown = cell.querySelector(".mask-ltr");
            const keep = safe.has(id) || (f && f.decoded && f.decoded.has(id));                // finished words (and decoded letters) show through
            const fake = keep ? null : on("mask") && ltr ? String.fromCharCode(65 + (ltr.charCodeAt(0) - 65 + 7) % 26) : on("vowels") && "AEIOU".includes(ltr) ? " " : null;
            if (fake != null && ltr) { if (!shown) cell.appendChild(U.el("span", { class: "mask-ltr", text: fake })); else if (shown.textContent !== fake) shown.textContent = fake; cell.classList.add("masked"); }
            else { if (shown) { shown.remove(); U.restart(cell, "healed"); } cell.classList.remove("masked"); }
        });
        syncSlots();
        if (!on("minion")) removeMinion();
        for (const b of [...birds]) if (b.puzzle !== Game.state.puzzle) dropBird(b);
        if (birds.length && !on("ascend") && !on("thieves")) for (const b of [...birds]) if (b.held) flyAway(b);
    }
    // ---- The Phantom Librarian's moves: each one is fought a different way ----
    //   Haunted Word  a ghost takes one of your words and shuffles it: type it right, letter by letter, or it goes dark
    //   Banshee       she sweeps a path she shows first, wiping what she crosses: drag salt onto it and she turns back
    //   Graveyard     stones rise on your right letters and slow your hands: finish a word to clear its stones
    //   Poltergeist  books fly across the room knocking out the letters they cross: swipe them out of the air
    //   Torn Pages   clues rip off your list and flutter about: drag each scrap back onto its clue
    const lib = { layer: null, f: null, books: [], scraps: [], haunt: null, black: null, banshee: null, graves: null, graveSaid: 0, raf: 0, last: 0, swiped: 0, caught: 0, sent: 0, spawned: 0, nextBook: 0, zone: null };
    const BOOK_COVERS = [["#c8433f", "#8c2523"], ["#3f7fc8", "#235a8c"], ["#4aa86a", "#2a7346"], ["#d89a3a", "#9c6a1c"], ["#8a5ad8", "#5c34a0"]];
    const bookArt = pair => { const [a, b] = pair; return `<svg viewBox="0 0 92 64" aria-hidden="true"><g class="lib-wing l"><path d="M46 14 L8 8 Q2 8 2 14 L4 52 Q4 58 10 58 L46 56 Z" fill="${a}" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M46 20 L14 15 L16 48 L46 50 Z" fill="#fff6e0" stroke="#2b2233" stroke-width="2"/><path d="M20 24 h20 M20 31 h20 M20 38 h16" stroke="#b9a98a" stroke-width="2" stroke-linecap="round"/></g>
        <g class="lib-wing r"><path d="M46 14 L84 8 Q90 8 90 14 L88 52 Q88 58 82 58 L46 56 Z" fill="${b}" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M46 20 L78 15 L76 48 L46 50 Z" fill="#fff6e0" stroke="#2b2233" stroke-width="2"/><path d="M52 24 h20 M52 31 h20 M52 38 h16" stroke="#b9a98a" stroke-width="2" stroke-linecap="round"/></g>
        <path d="M46 12 L46 58" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/></svg>`; };
    const TORN_TEXT = "▒▒▒ ▒▒▒▒▒ ▒▒▒";
    const libZone = () => document.getElementById("board").getBoundingClientRect();
    function libLayer() {
        if (!lib.layer || !lib.layer.isConnected) { lib.layer = U.el("div", { class: "lib-layer" }); document.body.appendChild(lib.layer); }
        return lib.layer;
    }
    const libAny = () => lib.haunt || lib.black || lib.banshee || lib.graves || lib.books.length || lib.spawned < lib.sent || lib.scraps.length;
    function libStart(f) {
        lib.f = f;
        if (lib.raf) return;
        lib.last = performance.now();
        const step = now => {
            lib.raf = 0;
            if (lib.f !== fight || !libAny()) { if (lib.f !== fight) libClear(); return; }
            libFrame(Math.min(0.05, (now - lib.last) / 1000));
            lib.last = now;
            if (libAny()) lib.raf = requestAnimationFrame(step);
        };
        lib.raf = requestAnimationFrame(step);
    }
    const libBarClear = () => { const bar = document.getElementById("clue-bar"); if (bar) bar.classList.remove("lib-torn", "lib-drop"); };
    function libClear() {
        if (lib.raf) cancelAnimationFrame(lib.raf);
        lib.raf = 0;
        for (const a of [lib.books, lib.scraps]) { a.forEach(x => x.el.remove()); a.length = 0; }
        if (lib.haunt) { lib.haunt.bar.remove(); lib.haunt = null; }
        lib.black = null;
        if (lib.banshee) { const b = lib.banshee; lib.banshee = null; b.svg.remove(); b.el.remove(); b.shaker.remove(); if (b.drag) b.drag.remove(); for (const x of b.salts.values()) x.el.remove(); }
        if (lib.graves) { for (const x of lib.graves.stones.values()) x.el.remove(); lib.graves = null; }
        document.querySelectorAll(".lib-haunted, .lib-blacked").forEach(n => { n.classList.remove("lib-haunted", "lib-blacked", "lib-run"); n.removeAttribute("data-dark"); });
        root.classList.remove("lib-swipe", "lib-drag");
        libBarClear();
        if (lib.layer) { lib.layer.remove(); lib.layer = null; }
        if (fight) fight.torn = null;
        lib.f = null;
    }
    // is the thing at this square free for a ghost or a book to take?
    const libTakeable = cell => { const [r, c] = cell, g = Game.state; return g.letters[r] && g.letters[r][c] && !Game.isLocked(r, c) && !safeCells().has(r + "," + c); };
    const libCellAt = (x, y) => {
        const g = Game.state, b = libZone(), n = g.puzzle.size;
        const c = Math.floor((x - b.left) / (b.width / n)), r = Math.floor((y - b.top) / (b.height / n));
        return r >= 0 && c >= 0 && r < n && c < n ? [r, c] : null;
    };
    const libCenterOf = ([r, c]) => { const g = Game.state, b = libZone(), n = g.puzzle.size; return { x: b.left + (c + 0.5) * b.width / n, y: b.top + (r + 0.5) * b.height / n }; };

    // ---------------------------------------------------------------- Haunted Word
    const libEntries = () => [...Game.state.clueItems.keys()];
    const libRight = e => Game.cellsOf(e).every(([r, c]) => Game.state.letters[r][c] === Game.state.puzzle.solution[r][c]);
    // the entry a typed square belongs to: the way you're typing first
    const libEntryAt = (r, c) => { const g = Game.state, a = g.acrossAt && g.acrossAt[r][c], d = g.downAt && g.downAt[r][c]; return g.direction === "across" ? a || d : d || a; };
    // would these letters finish a word nobody finished? A shuffle must never hand out a finished word
    function libFinishes(changes) {
        const g = Game.state, sol = g.puzzle.solution, put = new Map(changes.map(([r, c, ch]) => [r + "," + c, ch]));
        return libEntries().some(e => {
            const cells = Game.cellsOf(e);
            if (!cells.some(([r, c]) => put.has(r + "," + c))) return false;
            const was = cells.every(([r, c]) => g.letters[r][c] === sol[r][c]);
            const now = cells.every(([r, c]) => (put.has(r + "," + c) ? put.get(r + "," + c) : g.letters[r][c]) === sol[r][c]);
            return now && !was;
        });
    }
    function libHaunt(f, armor, big) {
        libLayer();
        const g = Game.state, all = libEntries();
        const open = all.filter(e => !libRight(e) && Game.cellsOf(e).some(([r, c]) => !Game.isLocked(r, c)));
        const short = open.filter(e => { const cs = Game.cellsOf(e); return cs.length >= 3 && cs.length <= 5 && cs.some(([r, c]) => g.letters[r][c]); });
        const entry = U.pick(short.length ? short : open.length ? open : all), cells = Game.cellsOf(entry);
        Game.selectEntry(entry);
        // the run starts on the word's first square: put the cursor there
        const first = Game.cellEl(cells[0][0], cells[0][1]);
        if (first && (g.row !== cells[0][0] || g.col !== cells[0][1])) first.click();
        // the word's own squares show the run (green) and a thin timer runs along its foot: nothing sits over the board
        const bar = U.el("div", { class: "lib-hbar", html: "<u></u>" });
        lib.layer.appendChild(bar);
        lib.haunt = { entry, cells, keys: new Set(cells.map(([r, c]) => r + "," + c)), run: 0, every: armor ? 2.6 : big ? 1.4 : 1.9, churn: 2.2, total: f.me.haunting, bar, fill: bar.querySelector("u") };
        libHauntSkip(lib.haunt);
        Sound.tone({ f: 300, f2: 620, d: 0.9, v: 0.06, type: "sine", boss: true });
        libStart(f);
    }
    // squares you can't type in (finished crossing words, locks) don't hold the run up
    function libHauntSkip(h) {
        const safe = safeCells();
        while (h.run < h.cells.length && (Game.isLocked(h.cells[h.run][0], h.cells[h.run][1]) || safe.has(h.cells[h.run].join(",")))) h.run++;
    }
    // the ghost shuffles the letters you've put in the word, never into a finished word
    function libChurn(h) {
        const g = Game.state, safe = safeCells(), cells = h.cells.filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c));
        if (cells.length < 2) return;
        const letters = cells.map(([r, c]) => g.letters[r][c]);
        for (let tries = 0; tries < 4; tries++) {
            const k = 1 + Math.floor(Math.random() * (cells.length - 1)), next = cells.map(([r, c], i) => [r, c, letters[(i + k) % cells.length]]);
            if (next.every(([r, c, ch]) => ch === g.letters[r][c]) || libFinishes(next)) continue;
            Game.setLetters(next);
            const el = Game.cellEl(cells[0][0], cells[0][1]);
            if (el) Powers.aura(el, ["👻"], "pop", 1, 500);
            Sound.tone({ f: 260, f2: 420, d: 0.25, v: 0.04, type: "sine", boss: true });
            return;
        }
    }
    function libHauntFrame(h, dt, f) {
        if (!(f.me.haunting > 0)) { libHauntEnd(false); return; }
        h.churn -= dt;
        if (h.churn <= 0) { h.churn = h.every; libChurn(h); }
        h.cells.forEach(([r, c], i) => {
            const el = Game.cellEl(r, c);
            if (!el) return;
            if (!el.classList.contains("lib-haunted")) el.classList.add("lib-haunted");
            el.classList.toggle("lib-run", i < h.run);
        });
        h.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, f.me.haunting / h.total)).toFixed(3)})`;
        const A = Game.cellEl(h.cells[0][0], h.cells[0][1]), B = Game.cellEl(h.cells[h.cells.length - 1][0], h.cells[h.cells.length - 1][1]);
        if (A && B) {
            const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect(), left = Math.min(ra.left, rb.left), right = Math.max(ra.right, rb.right), bottom = Math.max(ra.bottom, rb.bottom);
            h.bar.style.transform = `translate(${Math.round(left)}px, ${Math.round(bottom - 8)}px)`;
            h.bar.style.width = Math.round(right - left) + "px";
        }
    }
    // a wrong letter in the word sends you two letters back
    function libHauntSlip(h) {
        h.run = Math.max(0, h.run - 2);
        libHauntSkip(h);
        const first = Game.cellEl(h.cells[0][0], h.cells[0][1]);
        if (first) U.restart(first, "shake");
        floatText("Slipped! Two letters back", false);
        Sound.tone({ f: 200, f2: 120, d: 0.2, v: 0.05, type: "square", boss: true });
    }
    function libHauntEnd(won) {
        const h = lib.haunt, f = lib.f;
        if (!h || !f) return;
        lib.haunt = null;
        const g = Game.state;
        h.bar.remove();
        document.querySelectorAll(".lib-haunted").forEach(n => n.classList.remove("lib-haunted", "lib-run"));
        f.me.haunting = 0;
        if (won) {
            Game.setLetters(h.cells.map(([r, c]) => [r, c, g.puzzle.solution[r][c]]));
            const first = Game.cellEl(h.cells[0][0], h.cells[0][1]);
            if (first) Powers.aura(first, ["✨"], "pop", 6, 700);
            floatText("Possession broken 👻"); bossStun(2);
            Sound.tone({ f: 600, f2: 1400, d: 0.35, v: 0.06, type: "sine", boss: true });
        } else {
            bossWipe(h.cells.filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
            lib.black = { keys: h.keys, cells: h.cells, t: 6 };
            floatText("The word is haunted: it goes dark 👻", false);
        }
        applyMe(); drawFight();
    }
    // the dark word counts down in its own first square
    function libBlackFrame(b, dt) {
        b.t -= dt;
        if (b.t <= 0) {
            document.querySelectorAll(".lib-blacked").forEach(n => { n.classList.remove("lib-blacked"); n.removeAttribute("data-dark"); });
            lib.black = null;
            return;
        }
        for (const [r, c] of b.cells) { const el = Game.cellEl(r, c); if (el && !el.classList.contains("lib-blacked")) el.classList.add("lib-blacked"); }
        const first = Game.cellEl(b.cells[0][0], b.cells[0][1]);
        if (first) first.setAttribute("data-dark", String(Math.ceil(b.t)));
    }

    // ---------------------------------------------------------------- Banshee
    const GHOST_ART = `<svg viewBox="0 0 60 70" aria-hidden="true">
        <ellipse cx="30" cy="36" rx="33" ry="37" fill="#c9b8ff" opacity=".24"/>
        <path d="M9 40 Q0 36 2 23" fill="none" stroke="#2b2233" stroke-width="7.4" stroke-linecap="round"/><path d="M9 40 Q0 36 2 23" fill="none" stroke="var(--gb)" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M51 40 Q60 36 58 23" fill="none" stroke="#2b2233" stroke-width="7.4" stroke-linecap="round"/><path d="M51 40 Q60 36 58 23" fill="none" stroke="var(--gb)" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M8 62 V30 C8 12 18 4 30 4 C42 4 52 12 52 30 V62 L45 55 L38 63 L30 55 L22 63 L15 55 Z" fill="var(--gb)" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/>
        <path d="M44 18 C50 26 50 42 48 57 L45 55 L38 63 L36 58 C44 50 46 34 44 18 Z" fill="var(--gs)" opacity=".85"/>
        <ellipse cx="19" cy="17" rx="6" ry="3.6" fill="#fff" opacity=".65" transform="rotate(-30 19 17)"/>
        <path d="M14 22 L26 25 M46 22 L34 25" stroke="#2b2233" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="21.5" cy="32" rx="5.2" ry="6.6" fill="#2b2233"/><ellipse cx="38.5" cy="32" rx="5.2" ry="6.6" fill="#2b2233"/>
        <circle class="bn-eye" cx="23" cy="30" r="2.5" fill="#7ff0e0"/><circle class="bn-eye" cx="40" cy="30" r="2.5" fill="#7ff0e0"/>
        <circle cx="19.8" cy="34" r="1" fill="#fff"/><circle cx="36.8" cy="34" r="1" fill="#fff"/>
        <ellipse cx="13.5" cy="43" rx="4" ry="2.6" fill="#ff9ec7" opacity=".6"/><ellipse cx="46.5" cy="43" rx="4" ry="2.6" fill="#ff9ec7" opacity=".6"/>
        <g class="lib-mouth"><ellipse cx="30" cy="45" rx="4.6" ry="6" fill="#2b2233"/><ellipse cx="30" cy="48" rx="2.8" ry="2.4" fill="#8a3b64"/></g>
        </svg>`;
    const GHOST_TINTS = [["#f6f1ff", "#cdbff2"], ["#e6fbf6", "#a8e2d6"], ["#fff0f7", "#f2c0d9"], ["#fff9e3", "#efdc9c"]];
    const SALT_ART = `<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M8 22 L32 22 L35 48 Q35 50 33 50 L7 50 Q5 50 5 48 Z" fill="#f4f1ea" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M10 22 Q10 6 20 6 Q30 6 30 22 Z" fill="#c9d3e0" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="13" r="1.8" fill="#2b2233"/><circle cx="24" cy="13" r="1.8" fill="#2b2233"/><circle cx="20" cy="17" r="1.8" fill="#2b2233"/><path d="M12 32 L28 32 M12 40 L28 40" stroke="#2b2233" stroke-width="2.5" stroke-linecap="round" opacity=".35"/></svg>`;
    // a winding path from the edge of the board, never through a black square
    function libPath(n, len, sol) {
        let best = [];
        for (let k = 0; k < 40 && best.length < Math.min(5, len); k++) { const p = libPathTry(n, len, sol); if (p.length > best.length) best = p; }
        return best;
    }
    function libPathTry(n, len, sol) {
        const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]], edge = [];
        for (let i = 0; i < n; i++) for (const [r, c, d] of [[i, 0, 0], [0, i, 1], [i, n - 1, 2], [n - 1, i, 3]]) if (sol[r][c] !== ".") edge.push([r, c, d]);
        let [r, c, d] = U.pick(edge);
        const path = [[r, c]], seen = new Set([r + "," + c]);
        while (path.length < len) {
            const turn = Math.random() < 0.38 ? (Math.random() < 0.5 ? 1 : 3) : 0;
            let moved = false;
            for (const k of [turn, 0, 1, 3]) {
                const nd = (d + k) % 4, nr = r + dirs[nd][0], nc = c + dirs[nd][1];
                if (nr < 0 || nc < 0 || nr >= n || nc >= n || sol[nr][nc] === "." || seen.has(nr + "," + nc)) continue;
                r = nr; c = nc; d = nd; path.push([r, c]); seen.add(r + "," + c); moved = true; break;
            }
            if (!moved) break;
        }
        return path;
    }
    function libBanshee(f, armor, big) {
        libLayer();
        const g = Game.state, n = g.puzzle.size, sol = g.puzzle.solution, scale = armor ? 0.75 : big ? 1.2 : 1, ns = "http://www.w3.org/2000/svg";
        const passes = [4.2, 5.6, 7].map(speed => ({ path: libPath(n, Math.min(14, n + 6), sol), speed: speed * scale, state: "hidden", at: 0, done: 0, wait: 0, line: null }));
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", "lib-paths");
        for (const p of passes) { p.line = document.createElementNS(ns, "polyline"); p.line.setAttribute("class", "lp"); p.line.style.display = "none"; svg.appendChild(p.line); }
        lib.layer.appendChild(svg);
        const el = U.el("div", { class: "lib-banshee" }), ghosts = [];
        for (let i = 0; i < 11; i++) {
            const t = GHOST_TINTS[i % GHOST_TINTS.length], gh = U.el("div", { class: "bn-ghost", html: GHOST_ART });
            gh.style.setProperty("--gb", t[0]); gh.style.setProperty("--gs", t[1]); gh.style.setProperty("--i", String(i));
            gh.style.setProperty("--bob", (-Math.random() * 0.5).toFixed(2) + "s");
            el.appendChild(gh);
            ghosts.push({ el: gh, lag: i * 0.42 + (i ? Math.random() * 0.12 : 0), ph: Math.random() * 6.28, sz: i ? 0.72 + Math.random() * 0.3 : 1.3 });
        }
        el.hidden = true;
        lib.layer.appendChild(el);
        const shaker = U.el("div", { class: "lib-shaker", role: "button", tabindex: "0", "aria-label": "Salt: drag it onto the banshee's path", html: SALT_ART + "<span></span>" });
        lib.layer.appendChild(shaker);
        const b = lib.banshee = { passes, i: -1, svg, el, shaker, left: 3, salts: new Map(), gap: 0.5, turned: 0, say: shaker.querySelector("span"), size: 1, ghosts };
        b.say.textContent = "●●●";
        libShakerDrag(b);
        Sound.tone({ f: 500, f2: 1500, d: 1.1, v: 0.05, type: "sawtooth", boss: true });
        libStart(f);
    }
    function libShakerDrag(b) {
        b.shaker.addEventListener("pointerdown", e => {
            if (b.left <= 0 || b.drag) return;
            e.preventDefault(); e.stopPropagation();
            const grain = U.el("div", { class: "lib-grain", html: SALT_ART });
            lib.layer.appendChild(grain);
            b.drag = grain;
            root.classList.add("lib-drag");
            const move = ev => { grain.style.transform = `translate(${Math.round(ev.clientX - 20)}px, ${Math.round(ev.clientY - 26)}px)`; };
            const up = ev => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
                window.removeEventListener("pointercancel", up);
                grain.remove(); b.drag = null;
                root.classList.remove("lib-drag");
                if (ev.type === "pointerup") libSalt(b, libCellAt(ev.clientX, ev.clientY));
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
            window.addEventListener("pointercancel", up);
            move(e);
            Sound.tone({ f: 900, f2: 1300, d: 0.06, v: 0.04, type: "sine", boss: true });
        });
    }
    // salt goes on a square the banshee has yet to cross
    function libSalt(b, cell) {
        if (!cell || b.left <= 0) return;
        const key = cell.join(","), p = b.passes.find(q => (q.state === "show" || q.state === "run") && q.path.some(([r, c], i) => r === cell[0] && c === cell[1] && i >= q.done));
        if (!p || b.salts.has(key)) { floatText("Salt goes on a glowing path", false); return; }
        const el = U.el("div", { class: "lib-salt", html: "<i></i><i></i><i></i><i></i><i></i>" });
        lib.layer.appendChild(el);
        b.salts.set(key, { el, at: cell });
        b.left--;
        b.say.textContent = "●".repeat(b.left) + "○".repeat(3 - b.left);
        Sound.tone({ f: 1800, f2: 900, d: 0.12, v: 0.04, type: "triangle", boss: true });
    }
    function libBansheeNext(b) {
        b.i++;
        if (b.i >= b.passes.length) { libBansheeEnd(); return; }
        const p = b.passes[b.i];
        p.state = "show";
        p.wait = b.i === 0 ? 3.4 : 2.3;
        floatText(b.i === 0 ? "The banshee is coming: salt its path" : "Another pass: salt its path", false);
    }
    function libBansheeFrame(b, dt, f) {
        if (!(f.me.banshee > 0)) { libBansheeEnd(); return; }
        const p = b.passes[b.i];
        if (p && p.state === "done") p.at += p.speed * dt;   // the hoard keeps marching off
        if (b.gap > 0) { b.gap -= dt; if (b.gap <= 0) libBansheeNext(b); }
        else if (p && p.state === "show") {
            p.wait -= dt;
            if (p.wait <= 0) { p.state = "run"; b.el.hidden = false; b.el.classList.remove("away", "leave"); Sound.tone({ f: 400, f2: 1700, d: 0.8, v: 0.06, type: "sawtooth", boss: true }); }
        } else if (p && p.state === "run") libBansheeRun(b, p, dt);
        libBansheeDraw(b);
    }
    function libBansheeRun(b, p, dt) {
        p.at += p.speed * dt;
        const last = p.path.length - 1, upto = Math.min(last, Math.floor(p.at));
        while (p.done <= upto) {
            const [r, c] = p.path[p.done], key = r + "," + c, salt = b.salts.get(key);
            if (salt) { libTurn(b, p, key, salt); return; }
            if (libTakeable([r, c])) {
                bossWipe([[r, c, ""]]);
                const cellEl = Game.cellEl(r, c);
                if (cellEl) Powers.aura(cellEl, ["💨"], "pop", 2, 500);
            }
            p.done++;
        }
        if (p.done > last) {
            p.state = "done"; p.line.classList.add("gone");
            b.el.classList.add("leave");
            b.gap = 1.1;
            const mine = b;
            setTimeout(() => { if (lib.banshee === mine && mine.passes[mine.i] === p) mine.el.hidden = true; }, 1400);
        }
    }
    function libTurn(b, p, key, salt) {
        b.salts.delete(key);
        salt.el.classList.add("burst");
        setTimeout(() => salt.el.remove(), 500);
        const cellEl = Game.cellEl(salt.at[0], salt.at[1]);
        if (cellEl) Powers.aura(cellEl, ["✨"], "pop", 4, 600);
        p.state = "turned"; p.line.classList.add("gone");
        b.turned++;
        b.el.classList.add("away");
        b.gap = 1.1;
        floatText("Turned away 🌫️");
        Sound.tone({ f: 1500, f2: 300, d: 0.5, v: 0.06, type: "sawtooth", boss: true });
        const mine = b;
        setTimeout(() => { if (lib.banshee === mine && mine.passes[mine.i] === p) mine.el.hidden = true; }, 700);
    }
    function libBansheeDraw(b) {
        const z = libZone(), size = z.width / Game.state.puzzle.size, sc = Math.max(0.5, Math.min(1.1, size * 2.6 / 170));
        for (const p of b.passes) {
            const on = p.state === "show" || p.state === "run";
            p.line.style.display = on || p.line.classList.contains("gone") ? "" : "none";
            if (on) p.line.setAttribute("points", p.path.slice(p.state === "run" ? Math.max(0, p.done - 1) : 0).map(cell => { const a = libCenterOf(cell); return Math.round(a.x) + "," + Math.round(a.y); }).join(" "));
            p.line.classList.toggle("soon", p.state === "show");
        }
        for (const s of b.salts.values()) { const a = libCenterOf(s.at); s.el.style.transform = `translate(${Math.round(a.x - size / 2)}px, ${Math.round(a.y - size / 2)}px)`; s.el.style.width = s.el.style.height = Math.round(size) + "px"; }
        const p = b.passes[b.i];
        if (p && (p.state === "run" || p.state === "done" || b.el.classList.contains("away") || b.el.classList.contains("leave"))) {
            // a hoard of ghosts follows the leader along the path (past both ends in a straight line)
            const last = p.path.length - 1, now = performance.now() / 1000, gs = Math.max(0.35, Math.min(0.8, size * 0.95 / 60));
            for (const gh of b.ghosts) {
                const k = p.at - gh.lag, i0 = Math.max(0, Math.min(Math.max(0, last - 1), Math.floor(k))), A = libCenterOf(p.path[i0]), B2 = libCenterOf(p.path[Math.min(last, i0 + 1)]), t = k - i0;
                const dx = B2.x - A.x, dy = B2.y - A.y, len = Math.hypot(dx, dy) || 1, wob = Math.sin(now * 3.2 + gh.ph) * size * 0.3, bob = Math.sin(now * 5 + gh.ph * 1.7) * size * 0.1;
                const x = A.x + dx * t - dy / len * wob, y = A.y + dy * t + dx / len * wob + bob, s = gs * gh.sz;
                gh.el.style.transform = `translate(${Math.round(x - 30 * s)}px, ${Math.round(y - 35 * s)}px) scale(${s.toFixed(3)})`;
            }
        }
        // the salt shaker: under the board, at its left
        const left = z.left, top = Math.min(z.bottom + 10, innerHeight - 130);
        b.shaker.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    }
    function libBansheeEnd() {
        const b = lib.banshee, f = lib.f;
        if (!b) return;
        lib.banshee = null;
        b.svg.remove(); b.el.remove(); b.shaker.remove();
        if (b.drag) b.drag.remove();
        root.classList.remove("lib-drag");
        for (const s of b.salts.values()) s.el.remove();
        if (f) {
            f.me.banshee = 0;
            if (b.turned >= b.passes.length) { floatText("The banshee is gone 🌫️"); bossStun(2); }
            else if (b.turned) floatText(`Turned away ${b.turned} of ${b.passes.length}`);
            applyMe(); drawFight();
        }
    }

    // ---------------------------------------------------------------- Graveyard
    const STONE_ART = `<svg viewBox="0 0 48 62" aria-hidden="true"><path d="M6 58 L6 22 Q6 4 24 4 Q42 4 42 22 L42 58 Z" fill="#b8bcc8" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M6 58 L6 22 Q6 8 20 5" fill="none" stroke="#e6e9f0" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M24 16 L24 36 M16 24 L32 24" stroke="#2b2233" stroke-width="3.5" stroke-linecap="round"/><path d="M4 58 Q14 52 22 58 Q32 52 44 58" fill="none" stroke="#4a8a4a" stroke-width="4" stroke-linecap="round"/></svg>`;
    function libGraveyard(f, armor, big) {
        libLayer();
        lib.graves = { stones: new Map(), queue: [], next: 1.4, every: armor ? 3.4 : big ? 1.8 : 2.4, armor, freed: new Set() };
        Sound.tone({ f: 130, f2: 100, d: 1.2, v: 0.08, type: "sine", boss: true });
        libStart(f);
    }
    // a stone grows on a square that holds the right letter, in a word that isn't finished
    function libGrave(gv, r, c, entry) {
        const g = Game.state, key = r + "," + c;
        if (!entry || gv.stones.has(key) || gv.stones.size >= 14 || libRight(entry) || Game.isLocked(r, c) || safeCells().has(key) || g.letters[r][c] !== g.puzzle.solution[r][c]) return;
        const size = libZone().width / g.puzzle.size, el = U.el("div", { class: "lib-grave", html: STONE_ART });
        el.style.width = Math.round(size * 1.05) + "px"; el.style.height = Math.round(size * 1.28) + "px";
        lib.layer.appendChild(el);
        gv.stones.set(key, { el, at: [r, c], entry });
        Sound.tone({ f: 110, f2: 70, d: 0.25, v: 0.07, type: "sine", boss: true });
    }
    function libCrumble(gv, key, freed) {
        const s = gv.stones.get(key);
        if (!s) return;
        gv.stones.delete(key);
        s.el.classList.add("crumble");
        setTimeout(() => s.el.remove(), 480);
        if (freed) { const cellEl = Game.cellEl(s.at[0], s.at[1]); if (cellEl) Powers.aura(cellEl, ["✨"], "pop", 2, 500); }
    }
    function libGravesFrame(gv, dt, f) {
        if (!(f.me.graveyard > 0)) { libGravesEnd(); return; }
        const g = Game.state;
        for (const q of gv.queue) q.t -= dt;
        gv.queue = gv.queue.filter(q => { if (q.t > 0) return true; libGrave(gv, q.r, q.c, q.entry); return false; });
        // the ghost buries one more now and then
        if ((gv.next -= dt) <= 0) {
            gv.next = gv.every;
            const pool = looseLetters().filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c] && !gv.stones.has(r + "," + c));
            const at = pool.length ? U.pick(pool) : null, e = at && libEntries().find(x => !libRight(x) && Game.cellsOf(x).some(([r, c]) => r === at[0] && c === at[1]));
            if (e) libGrave(gv, at[0], at[1], e);
        }
        // a finished word clears its stones; a square you changed drops its own
        for (const [key, s] of [...gv.stones]) {
            const [r, c] = s.at;
            if (libRight(s.entry)) { gv.freed.add(s.entry); libCrumble(gv, key, true); }
            else if (g.letters[r][c] !== g.puzzle.solution[r][c]) libCrumble(gv, key, false);
        }
        const size = libZone().width / g.puzzle.size;
        for (const s of gv.stones.values()) { const a = libCenterOf(s.at); s.el.style.transform = `translate(${Math.round(a.x - size * 0.52)}px, ${Math.round(a.y - size * 0.7)}px)`; }
    }
    function libGravesEnd() {
        const gv = lib.graves, f = lib.f;
        if (!gv) return;
        lib.graves = null;
        // the stones left standing swell and burst, each in a ghastly 3x3
        const stones = [...gv.stones.values()];
        stones.forEach((s, i) => setTimeout(() => libBlast(s, f), 200 + i * 220));
        if (f) {
            f.me.graveyard = 0;
            if (gv.freed.size >= 3) { floatText("The graveyard is cleared 💀"); bossStun(1.5); }
            else if (stones.length) floatText("The stones are about to burst!", false);
            applyMe(); drawFight();
        }
    }
    function libBlast(s, f) {
        const el = s.el;
        if (lib.f !== f || !f || !fightOn() || !el.isConnected) { el.remove(); return; }
        const g = Game.state, n = g.puzzle.size, [r, c] = s.at, size = libZone().width / n, a = libCenterOf(s.at);
        // 1.5 s: wisps wrap round the 3x3 (0 to .57), collapse into themselves (.57 to 1.05), then it bursts
        el.classList.add("swell");
        const boom = U.el("div", { class: "lib-boom", html: '<i class="lb-pull"></i><i class="lb-arc a"></i><i class="lb-arc b"></i><i class="lb-arc c"></i><i class="lb-core"></i><i class="lb-flash"></i><i class="lb-shock"></i><i class="lb-shock two"></i>' });
        boom.style.width = boom.style.height = Math.round(size * 3) + "px";
        boom.style.transform = `translate(${Math.round(a.x - size * 1.5)}px, ${Math.round(a.y - size * 1.5)}px)`;
        lib.layer.appendChild(boom);
        Sound.tone({ f: 180, f2: 520, d: 0.55, v: 0.05, type: "sine", boss: true });
        Sound.tone({ t: 0.57, f: 400, f2: 1900, d: 0.48, v: 0.05, type: "sawtooth", boss: true });
        Sound.tone({ t: 1.05, f: 700, f2: 60, d: 0.55, v: 0.08, type: "sawtooth", boss: true });
        Sound.tone({ t: 1.07, f: 110, f2: 40, d: 0.6, v: 0.1, type: "sine", boss: true });
        setTimeout(() => { if (el.isConnected) { el.classList.remove("swell"); el.classList.add("sink"); } }, 570);
        setTimeout(() => {
            el.remove();
            if (!boom.isConnected || lib.f !== f || !fightOn()) return;
            const hit = [];
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n && g.letters[rr][cc] && !Game.isLocked(rr, cc)) hit.push([rr, cc, ""]); }   // the burst takes finished words' letters too
            if (hit.length) bossWipe(hit);
            const mid = Game.cellEl(r, c);
            if (mid) Powers.aura(mid, ["👻", "💀"], "pop", 6, 900);
            FX.burst({ x: a.x, y: a.y, n: 22, colors: ["#caffd8", "#9dffb8", "#c9b0ff", "#ffffff"], shape: "star", speed: [160, 520], gravity: 180, life: [0.6, 1.1], size: [5, 11] });
            FX.burst({ x: a.x, y: a.y, n: 18, colors: ["#9dffb8", "#7ff0e0", "#b99cff"], shape: "dot", speed: [90, 360], gravity: 60, life: [0.5, 1], size: [4, 9] });
            FX.shake(9, 340);
        }, 1050);
        setTimeout(() => boom.remove(), 1500);
    }
    // your hands get slower with every stone
    const libWeight = () => (lib.graves && fight && fight.me.graveyard > 0 ? Math.min(720, lib.graves.stones.size * (lib.graves.armor ? 45 : 90)) : 0);
    // the Haunted Word's run, and the stones that grow from what you type
    Bus.on("type", ({ row, col, letter }) => {
        const f = fight;
        if (!f || !fightOn() || !letter) return;
        const g = Game.state, right = letter === g.puzzle.solution[row][col], h = lib.haunt, gv = lib.graves;
        if (h) {
            const i = h.cells.findIndex(([r, c]) => r === row && c === col);
            if (i >= 0) {
                if (right && i === h.run) { h.run++; libHauntSkip(h); Sound.tone({ f: 500 + 80 * h.run, d: 0.1, v: 0.04, type: "triangle", boss: true }); if (h.run >= h.cells.length) libHauntEnd(true); }
                else if (right && (i < h.run || h.run === 0)) { /* a square it skipped, or the run hasn't started */ }
                else libHauntSlip(h);
            }
        }
        if (gv && right && !Game.isLocked(row, col) && !gv.stones.has(row + "," + col)) gv.queue.push({ r: row, c: col, entry: libEntryAt(row, col), t: 0.45 });
    });

    // ---------------------------------------------------------------- Poltergeist
    function libBooks(f, armor, big) {
        libLayer();
        lib.sent = armor ? 5 : big ? 9 : 7; lib.caught = 0;
        lib.books.length = 0;
        lib.nextBook = 0.5;
        lib.spawned = 0;
        root.classList.add("lib-swipe");
        Sound.tone({ f: 220, f2: 520, d: 0.6, v: 0.06, type: "triangle", boss: true });
        libStart(f);
    }
    function libSpawnBook() {
        const b = libZone(), i = lib.spawned++, side = Math.floor(Math.random() * 4), W = innerWidth, H = innerHeight, m = 90;
        const from = [{ x: -m, y: Math.random() * H }, { x: W + m, y: Math.random() * H }, { x: Math.random() * W, y: -m }, { x: Math.random() * W, y: H + m }][side];
        const to = { x: b.left + b.width * (0.15 + 0.7 * Math.random()), y: b.top + b.height * (0.15 + 0.7 * Math.random()) };
        const d = Math.hypot(to.x - from.x, to.y - from.y) || 1, speed = Math.min(720, 400 + 45 * i);
        const el = U.el("div", { class: "lib-book", html: bookArt(U.pick(BOOK_COVERS)) });
        lib.layer.appendChild(el);
        lib.books.push({ el, x: from.x, y: from.y, ux: (to.x - from.x) / d, uy: (to.y - from.y) / d, speed, t: 0, wob: 70 + Math.random() * 90, hz: 2 + Math.random() * 2, ph: Math.random() * 6, hits: 0, hit: new Set(), trail: 0, gone: false });
    }
    function libBookFrame(k, dt, f) {
        k.t += dt;
        k.x += k.ux * k.speed * dt; k.y += k.uy * k.speed * dt;
        const side = Math.sin(k.t * k.hz + k.ph) * k.wob, px = -k.uy, py = k.ux;
        const x = k.x + px * side, y = k.y + py * side, ang = Math.atan2(k.uy + Math.cos(k.t * k.hz + k.ph) * 0.4 * py, k.ux + Math.cos(k.t * k.hz + k.ph) * 0.4 * px) * 180 / Math.PI + 90;
        k.cx = x; k.cy = y;
        k.el.style.transform = `translate(${x - 46}px, ${y - 32}px) rotate(${ang}deg)`;
        // pages shed behind it
        if ((k.trail -= dt) <= 0) { k.trail = 0.07; FX.burst({ x, y, n: 1, colors: ["#fff6e0", "#e8dcc0"], shape: "rect", speed: [10, 50], gravity: 120, life: [0.6, 1], size: [4, 7] }); }
        // a book over a square knocks its letter out (three of them at most, then it bounces off the board)
        const at = k.hits < 3 ? libCellAt(x, y) : null;
        if (at) {
            const id = at.join(",");
            if (!k.hit.has(id) && libTakeable(at)) {
                k.hit.add(id); k.hits++;
                bossWipe([[at[0], at[1], ""]]);
                const el = Game.cellEl(at[0], at[1]);
                if (el) U.restart(el, "zapped");
                FX.burst({ x, y, n: 8, colors: ["#fff6e0", "#e8dcc0", "#c8433f"], shape: "rect", speed: [60, 190], gravity: 220, life: [0.5, 1], size: [4, 8] });
                Sound.tone({ f: 280, f2: 120, d: 0.2, v: 0.07, type: "triangle", boss: true });
                FX.shake(3, 140);
                applyMe(); drawFight();
                if (k.hits >= 3) { k.ux = -k.ux; k.uy = -k.uy; k.speed *= 1.3; }
            }
        }
        if (k.t > 0.6 && (x < -140 || x > innerWidth + 140 || y < -140 || y > innerHeight + 140)) k.gone = true;
    }
    function libCatch(k) {
        k.gone = true; lib.caught++;
        FX.burst({ x: k.cx, y: k.cy, n: 18, colors: ["#fff6e0", "#e8dcc0", "#ffd23f"], shape: "rect", speed: [80, 260], gravity: 160, life: [0.6, 1.3], size: [5, 10] });
        FX.burst({ x: k.cx, y: k.cy, n: 6, colors: ["#fff1a8", "#ffffff"], shape: "star", speed: [50, 150], gravity: -20, life: [0.4, 0.8], size: [3, 6] });
        Sound.tone({ f: 700 + lib.caught * 60, f2: 1400 + lib.caught * 60, d: 0.14, v: 0.06, type: "triangle", boss: true });
        k.el.classList.add("caught");
        setTimeout(() => k.el.remove(), 260);
    }
    // a swipe: the pointer sweeps through a book between two frames (or touches it)
    function libSwipe(x0, y0, x1, y1) {
        for (const k of lib.books) {
            if (k.gone || k.cx == null) continue;
            const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy, u = len ? Math.max(0, Math.min(1, ((k.cx - x0) * dx + (k.cy - y0) * dy) / len)) : 0;
            if (Math.hypot(x0 + dx * u - k.cx, y0 + dy * u - k.cy) < 46) libCatch(k);
        }
    }
    const libPtr = { x: -999, y: -999, at: 0 };
    document.addEventListener("pointermove", e => {
        if (lib.books.length) { if (performance.now() - libPtr.at < 90) libSwipe(libPtr.x, libPtr.y, e.clientX, e.clientY); }
        libPtr.x = e.clientX; libPtr.y = e.clientY; libPtr.at = performance.now();
    }, { passive: true });
    document.addEventListener("pointerdown", e => { if (lib.books.length) libSwipe(e.clientX, e.clientY, e.clientX, e.clientY); }, true);

    // ---------------------------------------------------------------- Torn Pages
    function libTear(f, armor, big) {
        libLayer();
        const items = [...document.querySelectorAll(".clues li")];
        if (!items.length) return;
        const picks = some(items.map((li, i) => i), Math.min(items.length, armor ? 3 : big ? 7 : 5));
        f.torn = new Set(picks);
        f.fixedClues = null;
        const z = document.querySelector(".clues");
        lib.scraps.length = 0;
        for (const i of picks) {
            const li = items[i], txt = (li.querySelector(".clue-text") || li).textContent, num = (li.querySelector(".clue-num") || {}).textContent || "";
            const from = U.center(li);
            const el = U.el("div", { class: "lib-scrap", role: "button", tabindex: "0", "aria-label": "A torn clue: drag it back onto its place", html: `<i></i><b></b><span></span>` });
            el.querySelector("b").textContent = num;
            el.querySelector("span").textContent = txt;
            lib.layer.appendChild(el);
            const s = { el, idx: i, x: from.x, y: from.y, home: { x: from.x, y: from.y }, t: Math.random() * 6, vy: 14 + Math.random() * 14, drag: false, born: 0 };
            libScrapDrag(s);
            lib.scraps.push(s);
        }
        const zr = z ? z.getBoundingClientRect() : libZone();
        lib.zone = { l: zr.left - 30, r: zr.right + 30, t: zr.top, b: Math.min(innerHeight - 60, zr.bottom + 90) };
        Sound.tone({ f: 3000, f2: 500, d: 0.3, v: 0.05, type: "sawtooth", boss: true });
        for (let k = 0; k < 3; k++) Sound.tone({ t: k * 0.09, f: 2400, f2: 900, d: 0.14, v: 0.04, type: "square", boss: true });
        libStart(f);
    }
    function libScrapDrag(s) {
        const el = s.el;
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            s.drag = true; s.dx = e.clientX - s.x; s.dy = e.clientY - s.y;
            try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ }
            el.classList.add("held"); root.classList.add("lib-drag");
            libBarHint(true, s);
            Sound.tone({ f: 900, f2: 1300, d: 0.06, v: 0.04, type: "sine", boss: true });
            // the window follows the pointer, so letting go always lands (a captured pointer can be lost)
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", drop);
            window.addEventListener("pointercancel", drop);
        });
        const move = e => { if (s.drag) { s.x = e.clientX - s.dx; s.y = e.clientY - s.dy; libPlaceScrap(s); } };
        const drop = e => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", drop);
            window.removeEventListener("pointercancel", drop);
            if (!s.drag) return;
            s.drag = false; el.classList.remove("held"); root.classList.remove("lib-drag");
            libBarHint(false, s);
            if (e.type !== "pointerup") return;
            el.style.pointerEvents = "none";
            const hit = document.elementsFromPoint(e.clientX, e.clientY);
            el.style.pointerEvents = "";
            const under = hit.find(n => n.closest && n.closest(".clues li")), onBar = hit.some(n => n.closest && n.closest(".clue-bar-row"));
            const li = under ? under.closest(".clues li") : null, items = [...document.querySelectorAll(".clues li")], at = li ? items.indexOf(li) : onBar ? libBarIndex() : -1;
            if (at === s.idx) libMend(s, onBar && !li);
            else if (at >= 0) { U.restart(el, "shake"); Sound.tone({ f: 200, f2: 150, d: 0.15, v: 0.05, type: "square", boss: true }); }
        };
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); libMend(s); } });
    }
    // the upper clue bar takes a scrap too, when the clue showing there is the scrap's own
    const libBarIndex = () => { const e = currentMyEntry(); return e ? [...Game.state.clueItems.keys()].indexOf(e) : -1; };
    function libBarHint(on, s) {
        const bar = document.getElementById("clue-bar");
        if (bar) bar.classList.toggle("lib-drop", !!on && libBarIndex() === s.idx);
    }
    const libPlaceScrap = s => { s.el.style.transform = `translate(${s.x - 70}px, ${s.y - 22}px) rotate(${s.drag ? 0 : Math.sin(s.t * 1.6) * 8}deg)`; };
    function libMend(s, viaBar = false) {
        const f = lib.f;
        if (!f || !f.torn || !f.torn.has(s.idx)) return;
        f.torn.delete(s.idx);
        (f.fixedClues = f.fixedClues || new Set()).add(s.idx);
        lib.scraps = lib.scraps.filter(x => x !== s);
        s.el.classList.add("mended");
        setTimeout(() => s.el.remove(), 360);
        const li = document.querySelectorAll(".clues li")[s.idx];
        if (li) Powers.aura(li, ["✨"], "pop", 4, 500);
        const bar = document.getElementById("clue-bar");
        if (bar && (viaBar || libBarIndex() === s.idx)) Powers.aura(bar, ["✨"], "pop", 4, 500);
        Sound.tone({ f: 800, f2: 1500, d: 0.16, v: 0.05, type: "triangle", boss: true });
        rewriteClues();
        if (!f.torn.size) { f.me.scraps = 0; floatText("Pages mended 📜"); bossStun(1.5); }
        applyMe(); drawFight();
    }
    function libScrapFrame(s, dt) {
        if (s.drag) return;
        s.t += dt; s.born += dt;
        const z = lib.zone || { l: 0, r: innerWidth, t: 0, b: innerHeight };
        if (s.born < 0.6) { s.x += (s.home.x - 30 - s.x) * 0.05; }
        s.y += s.vy * dt;
        s.x += Math.sin(s.t * 1.3 + s.idx) * 26 * dt;
        if (s.y > z.b) { s.y = z.t; s.x = z.l + Math.random() * (z.r - z.l); }
        s.x = Math.max(z.l, Math.min(z.r, s.x));
        libPlaceScrap(s);
    }

    // ---------------------------------------------------------------- one clock for all of them
    function libFrame(dt) {
        const f = lib.f;
        if (!f || !fightOn() || document.hidden) { if (lib.layer) lib.layer.hidden = true; return; }
        if (lib.layer) lib.layer.hidden = false;
        if (lib.haunt) libHauntFrame(lib.haunt, dt, f);
        if (lib.black) libBlackFrame(lib.black, dt);
        if (lib.banshee) libBansheeFrame(lib.banshee, dt, f);
        if (lib.graves) libGravesFrame(lib.graves, dt, f);
        if (lib.books.length || lib.spawned < lib.sent) {
            if (f.me.books > 0 && lib.spawned < lib.sent && (lib.nextBook -= dt) <= 0) { libSpawnBook(); lib.nextBook = Math.max(0.55, 1.15 - 0.06 * lib.spawned); }
            lib.books.forEach(k => { if (!k.gone) libBookFrame(k, dt, f); });
            for (const k of lib.books) if (k.gone && k.el.isConnected && !k.el.classList.contains("caught")) k.el.remove();
            lib.books = lib.books.filter(k => !k.gone);
            if (!lib.books.length && (lib.spawned >= lib.sent || !(f.me.books > 0))) {
                lib.spawned = lib.sent = 0;
                root.classList.remove("lib-swipe");
                if (f.me.books > 0) { f.me.books = 0; if (lib.caught >= 6) { floatText("Every book shelved 📚"); bossStun(2); } applyMe(); drawFight(); }
            }
        }
        if (lib.scraps.length) {
            if (!(f.me.scraps > 0)) { lib.scraps.forEach(s => s.el.remove()); lib.scraps.length = 0; root.classList.remove("lib-drag"); f.torn = null; libBarClear(); }
            else lib.scraps.forEach(s => libScrapFrame(s, dt));
        }
    }

    // ---- Supercharged Glitch: the machine's own tricks ----
    // A hijacked cursor that locks onto your word, keys swapped in pairs, a scan line that deletes from rows you haven't
    // vouched for, a download of your letters, letters set spinning like reels, and letters torn into shards.
    const glitchSound = (f, f2, d = 0.16, v = 0.09, type = "sine", t = 0) => Sound.tone({ t, f, f2, d, v, type, boss: true });
    const rightLoose = () => looseLetters().filter(([r, c]) => Game.state.letters[r][c] === Game.state.puzzle.solution[r][c]);
    // letters worth taking, unfinished words first
    function prize(count) {
        const safe = safeCells(), open = rightLoose(), free = open.filter(([r, c]) => !safe.has(r + "," + c)), held = open.filter(([r, c]) => safe.has(r + "," + c));
        return [...some(free, count), ...some(held, count)].slice(0, count);
    }
    const diagonals = ([row, col]) => scopeAll().filter(([r, c]) => Math.abs(r - row) === Math.abs(c - col));
    // the square whose two diagonals hold the most of your letters
    function crossSpot() {
        const g = Game.state;
        let best = null, most = -1;
        for (const at of scopeAll()) {
            const n = diagonals(at).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c)).length + Math.random() * 0.6;
            if (n > most) { most = n; best = at; }
        }
        return best;
    }
    function bossLoseDiagonals() {
        const n = fight.letters.length, hit = bossFilled().filter(([r, c]) => r === c || r + c === n - 1);
        wipe(hit, true); refreshDone();
        return hit.length;
    }
    // Key Swap: pairs made from the letters you still need most
    function swapPairs(count) {
        const g = Game.state, need = {};
        scopeAll().forEach(([r, c]) => { if (g.letters[r][c] !== g.puzzle.solution[r][c]) need[g.puzzle.solution[r][c]] = (need[g.puzzle.solution[r][c]] || 0) + 1 + Math.random(); });
        const ranked = [...Object.keys(need).sort((a, b) => need[b] - need[a]), ...some([..."EAOTRSLNIC"], 10)];
        const picked = [...new Set<any>(ranked)].slice(0, count * 2), pairs = {};
        for (let i = 0; i + 1 < picked.length; i += 2) { pairs[picked[i]] = picked[i + 1]; pairs[picked[i + 1]] = picked[i]; }
        return pairs;
    }
    const swapped = key => (fight && fight.me.keyswap > 0 && fight.swap ? fight.swap[key] || null : null);
    function startReels(f, count) {
        const g = Game.state;
        const empties = scopeAll().filter(([r, c]) => !g.letters[r][c] && !Game.isLocked(r, c));
        const spots = [...prize(count), ...some(empties, count)].slice(0, count);
        if (!spots.length) return;
        f.reels = new Map<any, any>(spots.map(([r, c]) => {
            const ch = g.puzzle.solution[r][c], others = some([..."ABCDEFGHIKLMNOPRSTUWY"].filter(x => x !== ch), 2);
            return [r + "," + c, { r, c, faces: some([ch, ...others], 3), i: Math.floor(Math.random() * 3), acc: Math.random() * 0.4, every: f.buff.armor > 0 ? 0.85 : 0.6 }];
        }));
        Game.setLetters(spots.map(([r, c]) => [r, c, ""]));
        f.unmarked = true;                                                   // (no clicking them back: stop the reel)
    }
    function stopReel(id) {
        const f = fight, reel = f && f.reels && f.reels.get(id);
        if (!fightOn() || !reel) return;
        const face = reel.faces[reel.i % 3], good = face === Game.state.puzzle.solution[reel.r][reel.c];
        f.reels.delete(id);
        duneDrop("reel" + id, good ? "burst" : "leaving");
        if (good) { Game.fillCells([[reel.r, reel.c]]); glitchSound(1175, 1568, 0.22, 0.1); }
        else { Game.setLetters([[reel.r, reel.c, face]]); glitchSound(220, 150, 0.25, 0.12, "triangle"); floatText(`It stopped on ${face}`, false); }
        if (!f.reels.size) { f.reels = null; f.me.reels = 0; }
        applyMe(); drawFight();
    }
    // Hard Defrag: shards of your letters scattered over the board, each to be dragged back to its own square
    function startFrags(f, count) {
        const g = Game.state, spots = prize(count);
        if (!spots.length) return;
        const cells = some(scopeAll().filter(([r, c]) => !spots.some(([y, x]) => y === r && x === c)), spots.length), n = g.puzzle.size;
        f.frags = spots.map(([r, c], i) => {
            const [y, x] = cells[i] || [i, n - 1 - i];
            return { key: "frag" + r + "-" + c, r, c, ch: g.letters[r][c], x: (x + 0.5) / n, y: (y + 0.5) / n, tilt: Math.round(U.rand(-28, 28)), cut: i % 4 };
        });
        Game.setLetters(spots.map(([r, c]) => [r, c, ""]));
        f.unmarked = true;
    }
    function makeShard(s) {
        const el = U.el("button", { type: "button", class: "gl-shard cut" + s.cut, "aria-label": `Shard of the letter ${s.ch}: drag it back to its square`, html: `<i></i><b>${s.ch}</b>` });
        Object.assign(el.style, { left: s.x * 100 + "%", top: s.y * 100 + "%" });
        el.style.setProperty("--tilt", s.tilt + "deg");
        let held = false, last = null, rolling = 0;
        const spot = e => { last = { clientX: e.clientX, clientY: e.clientY }; const w = (el.parentNode as Element).getBoundingClientRect(); s.x = U.clamp((e.clientX - w.left) / w.width, 0.04, 0.96); s.y = U.clamp((e.clientY - w.top) / w.height, 0.02, 0.98); Object.assign(el.style, { left: s.x * 100 + "%", top: s.y * 100 + "%" }); };
        // on a small screen the shard's home may be under the keyboard: dragging it down onto the keyboard scrolls the page
        const roll = () => {
            if (!held || !el.isConnected) return;
            const keys = document.getElementById("keyboard").getBoundingClientRect(), floor = keys.height ? keys.top : innerHeight;
            const way = !last ? 0 : last.clientY > floor - 6 ? 5 : last.clientY < 46 ? -5 : 0;
            if (way) { const was = scrollY; scrollBy(0, way); if (scrollY !== was) spot(last); }
            rolling = requestAnimationFrame(roll);
        };
        el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); held = true; last = null; el.classList.add("held"); try { el.setPointerCapture(e.pointerId); } catch (err) { /* a made-up pointer */ } glitchSound(660, 880, 0.08, 0.05); cancelAnimationFrame(rolling); roll(); });
        el.addEventListener("pointermove", e => { if (held) spot(e); });
        const drop = e => {
            if (!held) return;
            held = false; el.classList.remove("held");
            homeShard(e.clientX, e.clientY, s);
        };
        el.addEventListener("pointerup", drop);
        el.addEventListener("pointercancel", () => { held = false; el.classList.remove("held"); });
        el.addEventListener("click", e => e.stopPropagation());
        // by keyboard: Enter sends it home
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); homeShard(null, null, s); } });
        return el;
    }
    function homeShard(x, y, s) {
        const f = fight;
        if (!fightOn() || !f.frags) return;
        const under = h => { const el = Game.cellEl(h.r, h.c); if (!el) return false; const b = el.getBoundingClientRect(), m = b.width * 0.3; return x >= b.left - m && x <= b.right + m && y >= b.top - m && y <= b.bottom + m; };
        const home = x == null ? s : f.frags.find(h => h.ch === s.ch && under(h));
        if (!home) { if (f.frags.some(under)) { floatText("That shard belongs somewhere else", false); glitchSound(240, 170, 0.18, 0.09, "triangle"); } return; }
        if (home !== s) { const spare = { r: s.r, c: s.c }; Object.assign(s, { r: home.r, c: home.c }); Object.assign(home, spare); }
        f.frags = f.frags.filter(h => h !== s);
        duneDrop(s.key, "burst");
        Game.setLetters([[s.r, s.c, s.ch]]);
        glitchSound(784, 1175, 0.18, 0.09);
        if (!f.frags.length) { f.frags = null; f.me.frags = 0; floatText("Defragged! 🧩"); }
        applyMe(); drawFight();
        Game.checkWin();
    }
    function remoteFire(f, g) {
        const rc = f.rc, e = rc.entry;
        rc.entry = null; rc.wait = 0.9;
        if (currentMyEntry() !== e) { bossLose(1); floatText("Dodged! It hits itself"); glitchSound(523, 1047, 0.2, 0.08); duneDrop("remote", "missed"); return; }
        const cells = Game.cellsOf(e).filter(([r, c]) => !Game.isLocked(r, c));
        const held = cells.filter(([r, c]) => g.letters[r][c]), count = f.buff.armor > 0 ? 1 : 3;
        const sets = held.length ? some(held, count).map(([r, c]) => [r, c, ""]) : some(cells, 2).map(([r, c]) => [r, c, wrongLetter(g.puzzle.solution[r][c])]);
        bossWipe(sets);
        sets.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) Powers.aura(el, ["⚡", "▩"], "pop", 5, 500); });
        duneDrop("remote", "burst");
        FX.shake(8, 260);
        glitchSound(150, 55, 0.35, 0.22, "triangle");
        floatText("Remote hit your word", false);
    }
    function glitchTick(f, g, dt) {
        if (f.rc && !(f.me.remote > 0)) { f.rc = null; duneDrop("remote"); }
        else if (f.rc) {
            const rc = f.rc;
            if (!rc.entry) { if ((rc.wait -= dt) <= 0) { rc.entry = currentMyEntry(); rc.t = rc.len; glitchSound(740, 988, 0.1, 0.07); } }
            else { const was = Math.ceil(rc.t); if ((rc.t -= dt) <= 0) remoteFire(f, g); else if (Math.ceil(rc.t) !== was) glitchSound(740 + (3 - was) * 140, null, 0.06, 0.07); }
        }
        if (f.swap && !(f.me.keyswap > 0)) f.swap = null;
        if (f.scan && !(f.me.sweep > 0)) f.scan = null;
        else if (f.scan) {
            const sc = f.scan, n = g.puzzle.size;
            sc.pos += sc.rate * dt;
            while (sc.row < Math.min(n - 1, Math.floor(sc.pos))) {
                const r = ++sc.row;
                if (sc.safe.has(r)) continue;
                const safe = safeCells(), here = looseLetters().filter(([y, x]) => y === r && !safe.has(y + "," + x)), gone = some(here, sc.bite);
                if (!gone.length) continue;
                bossWipe(gone.map(([y, x]) => [y, x, ""]));
                gone.forEach(([y, x]) => { const el = Game.cellEl(y, x); if (el) Powers.aura(el, ["▩", "✨"], "rise", 4, 500); });
                glitchSound(196, 98, 0.18, 0.13, "triangle");
            }
            if (sc.pos >= n + 0.3) { sc.pos = -0.7; sc.row = -1; sc.safe.clear(); glitchSound(1568, null, 0.2, 0.05); }
        }
        if (f.dl && !(f.me.download > 0)) { f.dl = null; duneDrop("download", "failed"); bossLose(2); floatText("Download failed! The boss loses 2"); }
        else if (f.dl) {
            if ((f.dl.v += f.dl.rate * dt) >= 1) {
                const taken = prize(f.buff.armor > 0 ? 3 : 6);
                f.dl = null; f.me.download = 0;
                duneDrop("download", "burst");
                bossWipe(taken.map(([r, c]) => [r, c, ""]));
                taken.forEach(([r, c], i) => { const el = Game.cellEl(r, c), to = bossBoardEl(); if (el && to) setTimeout(() => Powers.fly(U.center(el), U.center(to), "▒", "arc", 600, "#23f0ff"), i * 70); });
                for (let i = 0; i < taken.length; i++) { const empty = bossNextEmpty(); if (!empty) break; write(empty); }
                refreshDone();
                FX.shake(10, 340);
                floatText(`Downloaded: ${taken.length} letters are the boss's now`, false);
            }
        }
        if (f.reels && !(f.me.reels > 0)) { for (const id of f.reels.keys()) duneDrop("reel" + id); f.reels = null; floatText("The reels went blank", false); }
        else if (f.reels) {
            for (const [id, reel] of f.reels) {
                if (g.letters[reel.r][reel.c]) { f.reels.delete(id); duneDrop("reel" + id); continue; }
                if ((reel.acc += dt) >= reel.every) { reel.acc -= reel.every; reel.i++; }
            }
            if (!f.reels.size) { f.reels = null; f.me.reels = 0; }
        }
        if (f.frags && !(f.me.frags > 0)) { f.frags.forEach(s => duneDrop(s.key)); f.frags = null; floatText("The shards are gone", false); }
        else if (f.frags) {
            for (const s of f.frags.filter(s => g.letters[s.r][s.c])) duneDrop(s.key);
            f.frags = f.frags.filter(s => !g.letters[s.r][s.c]);
            if (!f.frags.length) { f.frags = null; f.me.frags = 0; }
        }
    }
    let keysMarked = false;
    function drawGlitch() {
        const f = fight, g = Game.state, live = !!(f && g.cells && g.puzzle);
        const box = (el, cells) => {                                         // lay an overlay over some squares
            const spots = cells.map(([r, c]) => onWrap(el.parentNode, Game.cellEl(r, c)));
            const l = Math.min(...spots.map(p => p.x - p.w / 2)), r = Math.max(...spots.map(p => p.x + p.w / 2)), t = Math.min(...spots.map(p => p.y - p.h / 2)), b = Math.max(...spots.map(p => p.y + p.h / 2));
            const sig = [l, t, r, b].map(v => v.toFixed(3)).join();
            if (el.dataset.at !== sig) { el.dataset.at = sig; Object.assign(el.style, { left: l * 100 + "%", top: t * 100 + "%", width: (r - l) * 100 + "%", height: (b - t) * 100 + "%" }); }
        };
        if (live && f.rc && f.rc.entry) {
            const el = duneEl("remote", () => U.el("div", { class: "gl-remote", "aria-hidden": "true", html: '<i></i><i></i><i></i><i></i><b></b><svg viewBox="0 0 32 32"><path d="M8 3V25L14 19L18 29L23 27L19 18L27 17Z" fill="#fff" stroke="#14020c" stroke-width="2.5" stroke-linejoin="round"/></svg>' }));
            if (el) {
                box(el, Game.cellsOf(f.rc.entry));
                const say = String(Math.max(1, Math.ceil(f.rc.t))), tag = el.querySelector("b");
                if (tag.textContent !== say) tag.textContent = say;
                el.classList.toggle("late", f.rc.t < 1.1);
            }
        } else duneDrop("remote");
        if (live && f.swap && f.me.keyswap > 0) {
            duneEl("keys", () => U.el("div", { class: "gl-keys", role: "status", "aria-label": "Keys swapped in pairs" }, ...Object.entries<any>(f.swap).filter(([a, b]) => a < b).map(([a, b]) => U.el("span", {}, U.el("kbd", { text: a }), U.el("i", { text: "⇄" }), U.el("kbd", { text: b })))));
        } else duneDrop("keys");
        // the on-screen keyboard says what each swapped key now types
        const swaps = live && f.swap && f.me.keyswap > 0 ? f.swap : null;
        if (swaps || keysMarked) {
            keysMarked = !!swaps;
            for (const k of document.querySelectorAll("#keyboard .key[data-key]")) {
                const to = (swaps && swaps[k.dataset.key]) || "";
                if ((k.dataset.swap || "") !== to) { if (to) k.dataset.swap = to; else delete k.dataset.swap; }
            }
        }
        if (live && f.scan) {
            const el = duneEl("scan", () => U.el("div", { class: "gl-scan", "aria-hidden": "true", html: "<i></i><b>SCANNING</b>" }));
            if (el) { const a = onWrap(el.parentNode, Game.cellEl(0, 0)), z = onWrap(el.parentNode, Game.cellEl(g.puzzle.size - 1, 0)), k = (f.scan.pos + 0.5) / g.puzzle.size; el.style.top = ((a.y - a.h / 2) + (z.y + z.h / 2 - a.y + a.h / 2) * U.clamp(k, -0.02, 1.02)) * 100 + "%"; }
        } else duneDrop("scan");
        if (live && f.dl) {
            const el = duneEl("download", () => U.el("div", { class: "gl-download", role: "meter", "aria-label": "Forced download", html: "<b></b><span><i></i></span>" }));
            if (el) {
                const k = U.clamp(f.dl.v, 0, 1), say = `Downloading Your Letters ${Math.floor(k * 100)}%`, head = el.querySelector("b");
                if (head.textContent !== say) head.textContent = say;
                el.querySelector("i").style.transform = `scaleX(${k.toFixed(3)})`;
                el.classList.toggle("late", k > 0.72);
            }
        } else duneDrop("download");
        if (live && f.reels) for (const [id, reel] of f.reels) {
            const el = duneEl("reel" + id, () => pressable(U.el("button", { type: "button", class: "gl-reel", html: "<i></i><b></b><i></i>" }), () => stopReel(id)));
            if (!el) continue;
            box(el, [[reel.r, reel.c]]);
            const face = reel.faces[reel.i % 3];
            if (el.dataset.face !== face + reel.i) {
                el.dataset.face = face + reel.i;
                const [up, mid, down] = el.children;
                up.textContent = reel.faces[(reel.i + 1) % 3]; mid.textContent = face; down.textContent = reel.faces[(reel.i + 2) % 3];
                el.setAttribute("aria-label", `Spinning reel showing ${face}: click to stop it`);
                U.restart(el, "tick");
            }
        }
        if (live && f.frags) for (const s of f.frags) duneEl(s.key, () => makeShard(s));
    }
    // the Cannonball's blast: a 5x5 area round the square it sits on
    const blastArea = (r, c) => [-2, -1, 0, 1, 2].flatMap(dr => [-2, -1, 0, 1, 2].map(dc => [r + dr, c + dc]));
    function clearMe(keepShield = false) {
        if (liveUlt && !keepShield) liveUlt.stop();
        if (fight && !keepShield) { fight.me = {}; fight.thorns = null; }
        const f = fight, m = f ? f.me : {};
        f && Object.keys(m).forEach(k => { if (typeof m[k] === "number" && k !== "shield" && k !== "reflect") m[k] = 0; });
        if (f) {
            if (f.redPen) { Game.markCells(f.redPen, false); f.redPen = null; }
            f.gum = null; f.bombAt = null; f.curse = null; f.snow = null; f.folds = null; f.piles = null; f.mirage = null;
            f.thorns = null; f.barn = null; f.torn = null; f.molten = null; f.glitched = null; f.shifted = null; f.drips = [];
            f.sink = null; f.prickly = null; f.lava = null; f.rootWord = null; f.holy = null;
            // (Clear Water digs your buried letters back up)
            if (keepShield && f.clam) Game.setLetters(f.clam.pearls.filter(([r, c]) => !Game.state.letters[r][c]));      // (and pearls come home)
            if (keepShield && f.funnel) sendHome(f.funnel.held);
            f.funnel = null; f.trem = null; f.dig = null; f.scales = null;
            const dug = keepShield && f.stash ? [...f.stash].map(([id, s]) => [...id.split(",").map(Number), s.ch]) : [];
            f.stash = null; f.crust = null; f.slag = null; f.trident = null; f.air = null; f.gasp = null; f.wave = null; f.eye = null; f.clam = null; f.sands = null; f.hourOn = null; f.wrapped = null; f.fuseCells = null; f.underDir = null;
            if (dug.length) Game.setLetters(dug.filter(([r, c]) => !Game.state.letters[r][c]) as any);
            // (Clear Water gives back what's spinning or in shards)
            const loose = keepShield ? [...(f.reels ? [...f.reels.keys()].map(id => id.split(",").map(Number)) : []), ...(f.frags || []).map(s => [s.r, s.c])] : [];
            f.rc = null; f.swap = null; f.scan = null; f.dl = null; f.reels = null; f.frags = null; f.xbeam = null;
            if (loose.length) Game.setLetters(loose.filter(([r, c]) => !Game.state.letters[r][c]).map(([r, c]) => [r, c, Game.state.puzzle.solution[r][c]]));
            f.boulders = null; f.heart = null; f.nuts = null; f.autoFix = null; f.autoDone = null; f.laser = null; f.cap = null; f.capMax = 0; f.drained = false; f.gz = null; f.fire = null; f.eggs = null; f.lings = null;
        }
        removeMinion();
        removeBirds();
        libClear();
        mvClear();
        seaClear();
        duneClear();
        if (captchaEl) { captchaEl.remove(); captchaEl = null; }
        if (gazeEl) { gazeEl.remove(); gazeEl = null; }
        const area = boardArea(), board = document.getElementById("board"), clues = document.querySelector(".clues");
        if (area) for (const k of [...area.classList]) if (k.startsWith("fx-")) areaSet(area, k, false);
        if (clues) clues.classList.remove("fx-blind", "fx-petals");
        document.querySelectorAll(".clues li.wrapped").forEach(n => n.classList.remove("wrapped"));
        if (area) { delete area.dataset.under; area.classList.remove("gaze-open", "drained"); }
        document.querySelectorAll(".clues .clue-col.stolen").forEach(n => n.classList.remove("stolen"));
        const cbar = document.getElementById("clue-bar");
        if (cbar) cbar.classList.remove("fx-stolen");
        if (fight) fight.rays = null;
        if (board) board.classList.remove("fx-smudge", "fx-frozen");
        flareEl.classList.remove("on");
        document.querySelectorAll("#board .cell").forEach(n => { for (const k of ["cluster-nut", "rooted", "laser-aim", "autofix", "wildfire", "egg", "cracked", "wyrmling", "buried", "crusted", "slagged", "anchored", "stormed", "sinking", "fusing", "snowed", "lava-col", "prickly", "barnacled", "sunk", "sanded", "under-rock", "molten", "glitch-open", "shift-open", "thorny", "folded", "piled", "gummed", "bombed", "masked", "ray-target", "shattered", "bomb-zone", "tide-wrong", "x-target", "scan-safe", "reel-held", "frag-home"]) fxSet(n, k, false); n.style.removeProperty("--sx"); if (n._vars) delete n._vars["--sx"]; });
        document.querySelectorAll("#board .mask-ltr").forEach(n => n.remove());
        if (savedClues) {
            document.querySelectorAll(".clues .clue-text").forEach((n, i) => { if (savedClues[i] != null) n.textContent = savedClues[i]; });
            savedClues = null;
            if (Game.state.puzzle) Game.render();
        }
    }

    // moves of the first ten bosses that bring their own pieces onto the page (no staged cast over the board)
    const MV_OWN = new Set(["quiz", "peck", "fireflies", "barrage", "trellis", "fig", "erasers", "underline", "chase", "creases", "blotter", "circles", "appeal", "hedge", "brush", "aphids", "vine", "weeds", "jumble", "pinball", "lantern", "swoop", "raid"]);
    ["splat", "honey", "gumdrops", "bloat", "butter", "tentacle", "plughole", "crabs", "current", "crush", "cubes", "drifts", "icicles", "cold", "plates"].forEach(k => MV_OWN.add(k));
    ["acornhaul", "walnuts", "tuner"].forEach(k => MV_OWN.add(k));
    // ---------------------------------------------------------------- The first ten bosses' moves
    // Each one is fought a different way. They share a layer over the page, one clock, and the pointer.
    //   Big Eraser     Eraser Chase (keep moving), Fold Lines (drag along a crease), Blotting Paper (drag it over the ink),
    //                  Marker Circles (scribble them out), Appeal (click each mark before its fuse)
    const mv = { layer: null, acts: new Map(), raf: 0, last: 0, f: null, ptr: { x: -1, y: -1, down: false }, listening: false };
    function mvLayer() {
        if (!mv.layer || !mv.layer.isConnected) { mv.layer = U.el("div", { class: "mv-layer" }); document.body.appendChild(mv.layer); }
        return mv.layer;
    }
    // every piece fades in as it appears and fades out when it is taken off the page
    const mvSprite = (cls, html) => {
        const el = U.el("div", { class: "mv-s " + cls, html });
        el.style.transform = "translate(-9999px, -9999px)";
        mvLayer().appendChild(el);
        const real = el.remove.bind(el);
        el.remove = () => { if (el.classList.contains("mv-gone")) return; el.classList.add("mv-gone"); setTimeout(real, 520); };
        return el;
    };
    // a sprite centred on (x, y), w wide and w * ratio tall
    function mvPut(el, x, y, w, ratio = 1, rot = 0, sc = 1) {
        const wr = Math.round(w);
        if (mvSize.get(el) !== wr) { mvSize.set(el, wr); el.style.width = wr + "px"; el.style.height = Math.round(w * ratio) + "px"; }
        el.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - w * ratio / 2)}px) rotate(${rot}deg) scale(${sc})`;
    }
    // a box with its corner at (x, y)
    function mvBox(el, x, y, w, h) {
        const wr = Math.round(w), hr = Math.round(h);
        if (mvSize.get(el) !== wr + "x" + hr) { mvSize.set(el, wr + "x" + hr); el.style.width = wr + "px"; el.style.height = hr + "px"; }
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    const mvSize = new WeakMap();
    const mvId = cell => cell[0] + "," + cell[1];
    const mvCenter = cell => libCenterOf([cell[0], cell[1]]);
    const mvCell = id => { const [r, c] = id.split(",").map(Number); return Game.cellEl(r, c); };
    // drawn particles (leaves, petals, crumbs, sparks) for the emoji a move asks for; anything unknown stays an emoji puff
    const mvKey = s => s.replace(/\uFE0F/g, "");
    const MV_LOOKS = Object.fromEntries(Object.entries({
        "🌿": ["leaf", ["#4fae52", "#2f7d3a", "#8bd36a"]], "🍃": ["leaf", ["#6cc552", "#3f9a45", "#a5e07a"]], "🍂": ["leaf", ["#c8843a", "#a8612a", "#e0a14e"]],
        "🐛": ["leaf", ["#7ed957", "#4aa84e", "#b6f090"]], "🌸": ["petal", ["#f7a1c4", "#ffd0e2", "#e0679a"]], "🪶": ["petal", ["#f1e6d0", "#d9c8a8", "#ffffff"]],
        "✨": ["star", ["#ffe27a", "#fff4c9", "#ffd23f"]], "💥": ["spark", ["#fff3a0", "#ffb84a", "#ff7a1a"]], "⚡": ["spark", ["#fff6b0", "#ffe14a", "#ffffff"]],
        "✂️": ["spark", ["#fff6e0", "#e8e0c8"]], "❌": ["spark", ["#ff6a7a", "#ffd0d6", "#d02c40"]], "🧽": ["rect", ["#f4a6b8", "#ffd7e0", "#e98aa3"]],
        "💧": ["circle", ["#7ac8ff", "#bfe6ff", "#4fa8e8"]], "🌰": ["acorn", ["#c8843a", "#a8612a"]], "❄️": ["flake", ["#ffffff", "#cfeaff"]],
        "🧊": ["rect", ["#cfeaff", "#9fd4f5", "#ffffff"]], "💨": ["circle", ["#ffffff", "#dfe6ee"]]
    }).map(([k, v]) => [mvKey(k), v]));
    function mvPuff(el, looks, n = 5) {
        if (!el) return;
        const spec = looks.map(l => MV_LOOKS[mvKey(l)]).filter(Boolean);
        if (!spec.length) { Powers.aura(el, looks, "pop", n, 600); return; }
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        spec.slice(0, 2).forEach(([shape, colors]) => FX.burst({ x, y, n: n * 2 + 2, colors, shape, speed: [70, 240], gravity: shape === "star" ? 120 : 380, life: [0.4, 0.9], size: shape === "leaf" || shape === "petal" ? [8, 13] : [4, 8], spin: 10, jitter: r.width * 0.18 }));
    }
    function mvPointer(e) {
        mv.ptr.x = e.clientX; mv.ptr.y = e.clientY;
        for (const a of mv.acts.values()) if (a.onMove) a.onMove(e.clientX, e.clientY, e);
    }
    const mvDown = e => { mv.ptr.down = e.type === "pointerdown"; };
    // start (or restart) one move: update(dt) returns false when it is over, clear() takes its pieces off the page.
    // It also ends when the move's own timer (f.me[kind]) runs out.
    function mvRun(f, kind, act) {
        mv.f = f;
        if (f.timedOut) f.timedOut[kind] = false;
        mvLayer();
        mvStop(kind);
        mv.acts.set(kind, act);
        if (!mv.listening) {
            window.addEventListener("pointermove", mvPointer, { passive: true });
            window.addEventListener("pointerdown", mvDown, { passive: true });
            window.addEventListener("pointerup", mvDown, { passive: true });
            mv.listening = true;
        }
        if (mv.raf) return;
        mv.last = performance.now();
        const step = now => {
            mv.raf = 0;
            if (mv.f !== fight || !fight || !fightOn()) { mvClear(); return; }
            const dt = Math.min(0.05, (now - mv.last) / 1000);
            mv.last = now;
            for (const [kind2, a] of [...mv.acts]) {
                const spent = !(mv.f.me[kind2] > 0);
                if (spent && a.expire && mv.f.timedOut && mv.f.timedOut[kind2]) a.expire();
                if (spent || a.update(dt) === false) mvStop(kind2, true);
            }
            if (mv.acts.size) mv.raf = requestAnimationFrame(step);
        };
        mv.raf = requestAnimationFrame(step);
    }
    function mvStop(kind, ended = false) {
        const a = mv.acts.get(kind);
        if (!a) return;
        mv.acts.delete(kind);
        if (a.clear) a.clear();
        const f = mv.f;
        if (ended && f) { f.me[kind] = 0; applyMe(); drawFight(); }
    }
    function mvClear() {
        for (const kind of [...mv.acts.keys()]) mvStop(kind);
        if (mv.raf) cancelAnimationFrame(mv.raf);
        mv.raf = 0;
        if (mv.listening) {
            window.removeEventListener("pointermove", mvPointer);
            window.removeEventListener("pointerdown", mvDown);
            window.removeEventListener("pointerup", mvDown);
            mv.listening = false;
        }
        if (mv.layer) { mv.layer.remove(); mv.layer = null; }
        document.querySelectorAll(".cell.mv-ink, .cell.mv-hedge, .cell.mv-vine, .cell.mv-rubbing, .cell.mv-nibble, .cell.mv-sour, .cell.mv-aimed, .cell.mv-gusted, .cell.mv-frosted, .cell.mv-glyph").forEach(n => n.classList.remove("mv-ink", "mv-hedge", "mv-vine", "mv-rubbing", "mv-nibble", "mv-sour", "mv-aimed", "mv-gusted", "mv-frosted", "mv-glyph"));
        document.querySelectorAll(".mv-buried, .mv-jumbled, .mv-lying").forEach(n => n.classList.remove("mv-buried", "mv-jumbled", "mv-lying"));
        if (fight) { fight.circled = null; fight.inked = null; fight.creases = null; fight.hedge = null; fight.roses = null; fight.flies = null; fight.vined = null; fight.weeded = null; }
    }
    // a click or a touch on a piece
    const mvTap = (el, fn) => el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(e); });
    // a piece that follows the pointer from the moment it is pressed
    function mvDrag(el, { start, move, end }) {
        el.addEventListener("pointerdown", e => {
            e.preventDefault(); e.stopPropagation();
            if (start && start(e) === false) return;
            const mm = ev => { if (move) move(ev.clientX, ev.clientY, ev); };
            const up = ev => {
                window.removeEventListener("pointermove", mm); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
                if (end) end(ev.clientX, ev.clientY, ev.type === "pointercancel");
            };
            window.addEventListener("pointermove", mm); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
            mm(e);
        });
    }

    // ---------------------------------------------------------------- Moves of Thunderhead, Sir Squall, the Sphinx, the Ringmaster, Glitch, the Magma Wyrm and the Void
    // They use the pieces layer and the clock above (mvRun, mvSprite, mvPut, mvTap, mvDrag); these are their own helpers.
    const bzSet = () => { const s = new Set([""]); s.clear(); return s; };
    const bzNear = (id, n) => { const [r, c] = id.split(",").map(Number); return [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(mvId); };
    const bzLerp = (a, b, k) => a + (b - a) * k;
    // squares a move won't let you type in (id -> why), and rules that decide it square by square
    const bzCells = new Map([["", ""]]);
    bzCells.clear();
    const bzRules = new Set([here => String("")]);
    bzRules.clear();
    function bzBlock() {
        const here = Game.state.row + "," + Game.state.col;
        for (const rule of bzRules) { const why = rule(here); if (why) return why; }
        return bzCells.get(here) || "";
    }
    const BZ_SAYS = { "bz-wall": "Buried in sand! Click the square twice to dig it out", "bz-row": "The carousel is moving! Wait for your square to come round, or stop it", "bz-twin": "Which clue is true? Drag the lie away first",
        "bz-riddle": "The Sphinx has locked this word: wait for the sand to settle", "bz-shell": "A cup is over it! Pick the right cup", "bz-balloon": "A balloon is in the way: pop it",
        "bz-dead": "A dead pixel! Click it to repair it", "bz-beat": "Off the beat! Press when the metronome clicks",
        "bz-flare": "Blinded by a flare! Wait for the glare to fade" };
    function bzBump(why) { if (BZ_SAYS[why]) { const t = performance.now(); if (!bzSaid.get(why) || t - (bzSaid.get(why) || 0) > 1800) { bzSaid.set(why, t); floatText(BZ_SAYS[why], false); } } }
    const bzSaid = new Map([["", 0]]);
    bzSaid.clear();
    // the distance from a point to the stroke the pointer just made
    function bzSegDist(px, py, ax, ay, bx, by) {
        const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy, k = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
        return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
    }
    // a pointer that sweeps through pieces: call it from a move's onMove (a finger counts only while it is down)
    const bzTrail = { x: -999, y: -999, at: 0 };
    function bzSwipe(x, y, e, hit) {
        const now = performance.now(), fresh = now - bzTrail.at < 120, ax = fresh ? bzTrail.x : x, ay = fresh ? bzTrail.y : y;
        bzTrail.x = x; bzTrail.y = y; bzTrail.at = now;
        if (e && e.pointerType !== "mouse" && !mv.ptr.down) return;
        hit(ax, ay, x, y);
    }
    // a click on a square of the board before the board hears it
    function bzBoardTap(fn) {
        const board = document.getElementById("board"), h = e => { const cell = libCellAt(e.clientX, e.clientY); if (cell && fn(cell, e)) { e.preventDefault(); e.stopPropagation(); } };
        board.addEventListener("pointerdown", h, true);
        return () => board.removeEventListener("pointerdown", h, true);
    }
    ["rod", "hail"].forEach(k => MV_OWN.add(k));

    // ---------------------------------------------------------------- Thunderhead
    //   Lightning Rod  a ring locks on to the square your cursor is on: be somewhere else when the bolt falls
    //   Hailstorm      eight hailstones fall one after another: click each in the air before it lands
    const ROD_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="#2b2233" stroke-width="8"/><circle cx="50" cy="50" r="40" fill="none" stroke="#ffd23f" stroke-width="5" stroke-dasharray="15 9"/>
        <path d="M50 6 V26 M50 74 V94 M6 50 H26 M74 50 H94" stroke="#2b2233" stroke-width="8" stroke-linecap="round"/><path d="M50 6 V26 M50 74 V94 M6 50 H26 M74 50 H94" stroke="#fff3a0" stroke-width="3.2" stroke-linecap="round"/>
        </svg>`;
    const BOLT_ART = `<svg viewBox="0 0 60 400" preserveAspectRatio="none" aria-hidden="true"><path d="M36 0 L20 96 L40 104 L14 214 L38 222 L30 400" fill="none" stroke="#ffd23f" stroke-width="16" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity=".55"/>
        <path d="M36 0 L20 96 L40 104 L14 214 L38 222 L30 400" fill="none" stroke="#fffbe0" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
    function bzRod(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, total = armor ? 3 : big ? 5 : 4, charge = armor ? 2 : big ? 1.35 : 1.7, lockAt = armor ? 0.85 : 0.65;
        const ring = mvSprite("bz-rod", ROD_ART), bolt = mvSprite("bz-bolt", BOLT_ART);
        ring.style.opacity = "0"; bolt.style.opacity = "0";
        let left = total, t = 0.9, state = "gap", at = [g.row, g.col], dodged = 0, flash = 0, marked = "", locked = false;
        const mark = id => {
            if (marked === id) return;
            if (marked) { const old = mvCell(marked); if (old) old.classList.remove("bz-rod-cell"); }
            marked = id;
            if (id) { const cl = mvCell(id); if (cl) cl.classList.add("bz-rod-cell"); }
        };
        Sound.tone({ f: 90, f2: 160, d: 0.6, v: 0.05, type: "sawtooth", boss: true });
        mvRun(f, "rod", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                if (flash > 0 && (flash -= dt) <= 0) bolt.style.opacity = "0";
                t -= dt;
                if (state === "gap") {
                    if (t > 0) return true;
                    if (left <= 0) {
                        if (dodged === total) { floatText("The rod fizzles out! The boss is stunned"); bossStun(2); Sound.tone({ f: 500, f2: 1000, d: 0.2, v: 0.06, type: "triangle", boss: true }); }
                        return false;
                    }
                    state = "charge"; t = charge; locked = false; at = [g.row, g.col];
                    ring.style.opacity = "1"; ring.classList.remove("lock");
                    Sound.tone({ f: 300, f2: 900, d: charge, v: 0.04, type: "sine", boss: true });
                    return true;
                }
                if (t > lockAt) at = [g.row, g.col];
                else if (!locked) { locked = true; ring.classList.add("lock"); Sound.tone({ f: 1500, d: 0.09, v: 0.06, type: "square", boss: true }); }
                const c = mvCenter(at);
                mark(mvId(at));
                mvPut(ring, c.x, c.y, size * 1.25, 1, performance.now() / 14, 1 + 0.4 * Math.max(0, (t - lockAt) / charge));
                if (t > 0) return true;
                const hit = g.row === at[0] && g.col === at[1];
                left--; state = "gap"; t = 0.75; ring.style.opacity = "0"; mark("");
                mvBox(bolt, c.x - 36, -10, 72, c.y + 10); bolt.style.opacity = "1"; flash = 0.3;
                Sound.tone({ f: 70, f2: 30, d: 0.5, v: 0.12, type: "sawtooth", boss: true });
                Sound.tone({ f: 2400, f2: 300, d: 0.25, v: 0.05, type: "square", boss: true });
                FX.shake(hit ? 10 : 4, 300);
                const sq = Game.cellEl(at[0], at[1]);
                if (hit) {
                    const list = [at, ...bzNear(mvId(at), n).map(s => s.split(",").map(Number))].filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell)).map(([r, k]) => [r, k, ""]);
                    if (list.length) bossWipe(list);
                    mvPuff(sq, ["⚡", "💥"], 6);
                    floatText("Struck!", false);
                } else { dodged++; mvPuff(sq, ["✨"], 4); floatText("Dodged!"); }
                return true;
            },
            clear() { ring.remove(); bolt.remove(); mark(""); }
        });
    }

    const HAIL_ART = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 L34 10 L37 26 L24 37 L9 33 L3 18 Z" fill="#d6f1ff" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/>
        <path d="M20 3 L22 20 L37 26 M22 20 L9 33 M3 18 L22 20" stroke="#8cc8ee" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M10 14 L16 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
    function bzHail(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, total = armor ? 5 : big ? 10 : 8, fall = armor ? 2 : big ? 1.15 : 1.5, gap = armor ? 1 : big ? 0.5 : 0.72;
        const stones = [];
        let spawned = 0, wait = 0.7, landed = 0, broken = 0;
        const pickTarget = () => {
            const busy = stones.map(s => mvId(s.at)), list = scopeAll().filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]) && !busy.includes(mvId([r, c])));
            return U.pick(list.length ? list : scopeAll());
        };
        const drop = s => { s.done = true; s.el.remove(); const cl = mvCell(mvId(s.at)); if (cl) cl.classList.remove("bz-hail-cell"); };
        Sound.tone({ f: 700, f2: 300, d: 0.5, v: 0.04, type: "triangle", boss: true });
        mvRun(f, "hail", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                wait -= dt;
                if (wait <= 0 && spawned < total) {
                    wait = gap; spawned++;
                    const s = { el: mvSprite("bz-hail", HAIL_ART), at: pickTarget(), x0: z.left + Math.random() * z.width, t: fall, done: false };
                    mvTap(s.el, () => {
                        if (s.done) return;
                        broken++; mvPuff(s.el, ["🧊", "✨"], 4);
                        drop(s);
                        Sound.tone({ f: 1500 + Math.random() * 600, f2: 700, d: 0.1, v: 0.05, type: "triangle", boss: true });
                    });
                    const cl = mvCell(mvId(s.at));
                    if (cl) cl.classList.add("bz-hail-cell");
                    stones.push(s);
                    Sound.tone({ f: 1200, f2: 500, d: 0.15, v: 0.03, type: "sine", boss: true });
                }
                for (const s of stones) {
                    if (s.done) continue;
                    s.t -= dt;
                    const p = mvCenter(s.at), k = Math.max(0, 1 - s.t / fall);
                    mvPut(s.el, bzLerp(s.x0, p.x, k), bzLerp(-40, p.y, k * k), size * 0.78, 1, k * 540, 0.7 + 0.5 * k);
                    if (s.t <= 0) {
                        landed++;
                        if (libTakeable(s.at)) bossWipe([[s.at[0], s.at[1], ""]]);
                        mvPuff(Game.cellEl(s.at[0], s.at[1]), ["🧊", "💧"], 4);
                        FX.shake(3, 160);
                        Sound.tone({ f: 260, f2: 90, d: 0.16, v: 0.07, type: "square", boss: true });
                        drop(s);
                    }
                }
                if (spawned >= total && stones.every(s => s.done)) {
                    if (!landed) { floatText("Not one got through! The boss is stunned"); bossStun(2); } else if (broken >= total - 2) floatText("Mostly dodged the hail!");
                    return false;
                }
                return true;
            },
            clear() { for (const s of stones) { s.el.remove(); const cl = mvCell(mvId(s.at)); if (cl) cl.classList.remove("bz-hail-cell"); } }
        });
    }

    // ---------------------------------------------------------------- Sir Squall
    //   Twister        a weather vane shows the way your typing keeps being turned: wind its crank round to lock it
    //   Loop the Loop  the board rolls upside down while a biplane loops over the screen: swipe the plane three times
    //   Cloud Cover    clouds settle over the board: click each one to pop it into rain
    //   Dogfight       a drone is hunting each of three words: finish a word to shoot its drone down
    ["vane", "barrel", "clouds", "drones"].forEach(k => MV_OWN.add(k));
    // put a class on exactly the squares in `now`
    function bzMark(shown, now, cls) {
        for (const s of new Set([...now, ...shown])) {
            const cl = mvCell(s);
            if (!cl) continue;
            if (now.has(s)) { if (!shown.has(s)) { cl.classList.add(cls); shown.add(s); } } else { cl.classList.remove(cls); shown.delete(s); }
        }
    }
    const VANE_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#f4fbff" stroke="#2b2233" stroke-width="5"/><circle class="bz-prog" cx="50" cy="50" r="38" fill="none" stroke="#3fc46a" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 50 50)"/>
        <path d="M50 4 V14 M50 86 V96 M4 50 H14 M86 50 H96" stroke="#2b2233" stroke-width="5" stroke-linecap="round"/>
        <g class="bz-arrow" style="transform-origin: 50px 50px"><path d="M20 50 H78 M78 50 L63 37 M78 50 L63 63" fill="none" stroke="#2b2233" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 50 H78 M78 50 L63 37 M78 50 L63 63" fill="none" stroke="#ff7a3d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 50 L13 41 M20 50 L13 59" stroke="#2b2233" stroke-width="5" stroke-linecap="round"/></g>
        <circle cx="50" cy="50" r="8" fill="#ffd23f" stroke="#2b2233" stroke-width="4"/></svg>`;
    const TWISTER_ART = `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M4 6 H116 L76 160 H46 Z" fill="rgba(118,130,152,.62)" stroke="#2b2233" stroke-width="4" stroke-linejoin="round"/><path d="M14 10 L50 158" stroke="rgba(255,255,255,.35)" stroke-width="6" stroke-linecap="round" fill="none"/>
        <g class="tw-b" fill="none" stroke="#eef3fa" stroke-width="5.5" stroke-linecap="round"><path d="M12 24 Q60 38 108 24"/><path d="M22 54 Q60 68 98 54"/><path d="M32 84 Q60 97 88 84"/><path d="M41 114 Q60 124 79 114"/><path d="M46 142 Q60 148 74 142"/></g>
        <g class="tw-o"><rect class="d1" x="54" y="30" width="9" height="6" rx="1.5" fill="#8a5a28" stroke="#2b2233" stroke-width="2"/><rect class="d2" x="54" y="62" width="8" height="8" rx="1.5" fill="#f4e8c9" stroke="#2b2233" stroke-width="2"/><rect class="d3" x="54" y="96" width="7" height="5" rx="1.5" fill="#4aa84e" stroke="#2b2233" stroke-width="2"/><rect class="d4" x="54" y="46" width="6" height="6" rx="1.5" fill="#d9483b" stroke="#2b2233" stroke-width="2"/></g></svg>`;
    function bzVane(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, every = (armor ? 2.2 : big ? 0.9 : 1.4) / (0.9 + k * 0.45), need = armor ? 4 : big ? 7 : 5;
        const el = mvSprite("bz-twister", TWISTER_ART), shown = mvSet(), hand = mvSet();
        let acc = every * 0.7, hp = need, px = 0, py = 0, ready = false, goal = null, hop = 0, clock = 0;
        const reach = () => mvCellSize() * 1.15;
        const pickGoal = () => { const list = scopeAll().filter(([r, c]) => g.letters[r][c] && libTakeable([r, c])); goal = list.length ? U.pick(list) : [g.row, g.col]; };
        Sound.tone({ f: 120, f2: 380, d: 0.8, v: 0.06, type: "sawtooth", boss: true });
        Sound.tone({ t: 0.1, f: 800, f2: 200, d: 0.7, v: 0.03, type: "sine", boss: true });
        pickGoal();
        mvRun(f, "vane", {
            typed(row, col, letter, right) {
                if (!right) return;
                hp--;
                mvBeep(500 + (need - hp) * 90, 300, 0.1, 0.05, "triangle");
                if (px) mvPuff(el, ["💨"], 3);
                if (hp <= 0) {
                    floatText("The twister blew itself out!"); bossStun(1.5);
                    mvPuff(el, ["💨", "🍃", "✨"], 10); FX.ring({ x: px, y: py, color: "#e8f0fa", r0: 12, r1: mvCellSize() * 3, dur: 0.5, width: 7 });
                    mvStop("vane", true);
                }
            },
            update(dt) {
                clock += dt;
                const sz = mvCellSize(), c = goal ? mvCenter(goal) : mvCenter([g.row, g.col]);
                if (!ready) { px = c.x + (Math.random() < 0.5 ? -1 : 1) * sz * 5; py = c.y; ready = true; }
                if ((hop -= dt) <= 0) { hop = 2.2 / (0.9 + k * 0.45); pickGoal(); }
                const kk = 1 - Math.pow(0.1, dt);
                px += (c.x - px) * kk * 0.9; py += (c.y - py) * kk * 0.9;
                const shrink = 0.55 + 0.45 * (hp / need);
                mvPut(el, px, py - sz * 0.9 * shrink + Math.sin(clock * 3) * 2, sz * 2.1 * shrink, 1.42, Math.sin(clock * 2.4) * 5, 1);
                const near = scopeAll().filter(([r, cc]) => { const q = mvCenter([r, cc]); return Math.hypot(q.x - px, q.y - py) < reach() * shrink + sz * 0.3; });
                const want = mvSet(); for (const cell of near) want.add(mvId(cell));
                mvSync(shown, want, "mv-gusted");
                if ((acc -= dt) <= 0) {
                    acc = every;
                    const other = g.direction === "across" ? "down" : "across";
                    if ((other === "across" ? g.acrossAt : g.downAt)[g.row][g.col]) { g.direction = other; Game.render(); }
                    const loose = near.filter(([r, cc]) => g.letters[r][cc] && libTakeable([r, cc]));
                    if (loose.length >= 2) {
                        const pick = some(loose, Math.min(loose.length, armor ? 2 : big ? 4 : 3)), letters = pick.map(([r, cc]) => g.letters[r][cc]);
                        bossWipe(pick.map(([r, cc], i) => [r, cc, letters[(i + 1) % letters.length]]));
                        for (const [r, cc] of pick) mvPuff(Game.cellEl(r, cc), ["🍃", "💨"], 3);
                    } else if (loose.length === 1) { bossWipe([[loose[0][0], loose[0][1], ""]]); mvPuff(Game.cellEl(loose[0][0], loose[0][1]), ["🍃", "💨"], 4); }
                    FX.shake(3, 140);
                    Sound.tone({ f: 600, f2: 250, d: 0.16, v: 0.05, type: "sawtooth", boss: true });
                    Sound.tone({ t: 0.04, f: 1400, f2: 500, d: 0.1, v: 0.03, type: "sine", boss: true });
                }
                return true;
            },
            clear() { el.remove(); mvSync(shown, mvSet(), "mv-gusted"); }
        });
    }

    const PLANE_ART = `<svg viewBox="0 0 130 76" aria-hidden="true"><path d="M12 36 L2 22 L16 26 L28 34 Z" fill="#d9483b" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M14 40 L2 52 L20 48 Z" fill="#d9483b" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/>
        <path d="M20 30 C20 22 40 22 70 24 C96 26 112 34 112 42 C112 52 92 56 66 56 C40 56 20 50 20 30 Z" fill="#ff7a3d" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="34" y="8" width="56" height="9" rx="4.5" fill="#f4e8c9" stroke="#2b2233" stroke-width="3.2"/><rect x="34" y="60" width="56" height="9" rx="4.5" fill="#f4e8c9" stroke="#2b2233" stroke-width="3.2"/><path d="M46 17 V30 M78 17 V30 M46 56 V60 M78 56 V60" stroke="#2b2233" stroke-width="3"/>
        <circle cx="62" cy="32" r="9" fill="#ffe0b8" stroke="#2b2233" stroke-width="3"/><path d="M55 30 H69" stroke="#2b2233" stroke-width="4"/><circle cx="59" cy="30" r="3" fill="#bfe8ff" stroke="#2b2233" stroke-width="1.5"/><circle cx="67" cy="30" r="3" fill="#bfe8ff" stroke="#2b2233" stroke-width="1.5"/><path d="M52 24 C56 18 68 18 72 24" fill="#6b4a2b" stroke="#2b2233" stroke-width="2.5"/>
        <circle cx="116" cy="42" r="5" fill="#2b2233"/><path d="M118 20 V64" stroke="#2b2233" stroke-width="4" stroke-linecap="round" opacity=".6"/></svg>`;
    function bzBarrel(f, armor, big) {
        const area = boardArea(), need = armor ? 2 : 3, W = innerWidth, A = 105, B = 135, w = armor ? 1.7 : big ? 2.5 : 2.1, th0 = 1.2;
        const plane = mvSprite("bz-plane", PLANE_ART), puffs = Array.from({ length: 9 }, () => mvSprite("bz-puff", "<i></i>")), hist = [];
        if (area) area.classList.add("bz-roll");
        let th = th0, x0 = -150 - (A * th0 - B * Math.sin(th0)), hits = 0, cool = 0, down = 0, px = 0, py = 0, rot = 0, flip = 1;
        Sound.tone({ f: 150, f2: 600, d: 0.9, v: 0.05, type: "sawtooth", boss: true, filt: { f: 1500 } });
        mvRun(f, "barrel", {
            onMove(x, y, e) {
                if (down > 0 || cool > 0) return;
                bzSwipe(x, y, e, (ax, ay, bx, by) => {
                    if (bzSegDist(px, py, ax, ay, bx, by) > 62) return;
                    hits++; cool = 0.45;
                    U.restart(plane, "bz-hit");
                    mvPuff(plane, ["💥", "💨"], 3);
                    Sound.tone({ f: 420, f2: 160, d: 0.14, v: 0.07, type: "square", boss: true });
                    if (hits >= need) { down = 0.001; floatText("Biplane down! The boss is stunned"); bossStun(1.5); } else floatText(hits + " of " + need + "...");
                });
            },
            update(dt) {
                const z = libZone();
                cool -= dt;
                if (down > 0) {
                    down += dt; px += 60 * dt; py += 360 * down * dt; rot += 520 * dt;
                    hist.unshift({ x: px, y: py });
                    if (down > 1.1) return false;
                } else {
                    th += w * dt;
                    let x = x0 + A * th - B * Math.sin(th);
                    if (x > W + 170) { th = th0; x0 = -150 - (A * th0 - B * Math.sin(th0)); x = -150; }
                    px = x; py = Math.max(150, Math.min(innerHeight - 140, z.top + z.height * 0.45)) - B * Math.cos(th);
                    const dx = A - B * Math.cos(th), dy = B * Math.sin(th);
                    rot = Math.atan2(dy, dx) * 180 / Math.PI;
                    flip = Math.cos(rot * Math.PI / 180) < 0 ? -1 : 1;
                    if (!hist.length || Math.hypot(hist[0].x - px, hist[0].y - py) > 16) hist.unshift({ x: px, y: py });
                }
                hist.length = Math.min(hist.length, 9);
                mvPut(plane, px, py, 120, 0.58, rot, 1);
                plane.style.transform += ` scaleY(${flip})`;
                puffs.forEach((p, i) => { const h = hist[i]; if (h) { mvPut(p, h.x, h.y, 30 - i * 2, 1, 0, 1); p.style.opacity = String(0.75 - i * 0.07); } else p.style.opacity = "0"; });
                return true;
            },
            clear() { plane.remove(); puffs.forEach(p => p.remove()); if (area) area.classList.remove("bz-roll"); }
        });
    }

    const CLOUD_ART = `<svg viewBox="0 0 160 100" aria-hidden="true"><path d="M30 86 C8 86 4 58 28 54 C26 30 58 20 72 38 C80 12 124 14 126 44 C150 42 158 80 130 86 Z" fill="#fdfdff" stroke="#2b2233" stroke-width="4" stroke-linejoin="round"/>
        <path d="M36 80 C60 90 110 90 128 80" fill="none" stroke="#c4d2e6" stroke-width="7" stroke-linecap="round"/><path d="M58 54 L72 58 M104 54 L90 58" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/><circle cx="66" cy="62" r="4.5" fill="#2b2233"/><circle cx="96" cy="62" r="4.5" fill="#2b2233"/><path d="M72 76 Q81 70 90 76" fill="none" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/></svg>`;
    function bzClouds(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 3 : big ? 5 : 4, z0 = libZone(), every = (armor ? 3.2 : big ? 1.5 : 2.2) / (0.9 + ((f.th && f.th.k) || 0) * 0.45);
        const lettered = () => bzShuffle(scopeAll().filter(c => g.letters[c[0]][c[1]] && libTakeable(c)));
        const spots = lettered();
        const clouds = Array.from({ length: count }, (_, i) => ({
            el: mvSprite("bz-cloud", CLOUD_ART + '<div class="bz-rain"></div>'), x: i % 2 ? z0.right + 180 : z0.left - 180, y: z0.top - 60 - i * 24, goal: spots[i * 2] || spots[0] || [g.row, g.col],
            delay: i * 0.7, bob: Math.random() * 6, tick: every, vx: 0, vy: 0, mood: 0, gone: false
        }));
        let clock = 0;
        Sound.tone({ f: 300, f2: 120, d: 0.8, v: 0.05, type: "sine", boss: true, vib: 6 });
        for (const c of clouds) mvTap(c.el, () => {
            if (c.gone) return;
            c.gone = true; c.el.classList.add("popped");
            mvPuff(c.el, ["💧", "💧"], 8);
            Sound.tone({ f: 900 + Math.random() * 400, f2: 300, d: 0.2, v: 0.05, type: "sine", boss: true });
            setTimeout(() => c.el.remove(), 500);
            if (clouds.every(q => q.gone)) { floatText("The sky is clear! The boss is stunned"); bossStun(1.5); mvStop("clouds", true); }
        });
        mvRun(f, "clouds", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, w = Math.max(104, size * 2.8);
                for (const c of clouds) {
                    if (c.gone) continue;
                    if ((c.delay -= dt) > 0) { mvPut(c.el, c.x, c.y, w, 0.62, 0, 1); continue; }
                    if (!(g.letters[c.goal[0]][c.goal[1]] && libTakeable(c.goal))) { const next = lettered(); if (next.length) c.goal = next[0]; }
                    const t = mvCenter(c.goal), tx = t.x, ty = t.y - size * 0.5, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1;
                    const want = Math.min(size * 1.9, d * 2.4), k = Math.min(1, dt * 3);
                    c.vx += (dx / d * want - c.vx) * k; c.vy += (dy / d * want - c.vy) * k;
                    c.x += c.vx * dt; c.y += c.vy * dt;
                    const settled = d < size * 0.4;
                    c.mood += ((settled ? 1 : 0) - c.mood) * Math.min(1, dt * 2.5);
                    c.el.style.setProperty("--m", c.mood.toFixed(2));
                    if (settled && (c.tick -= dt) <= 0) {
                        c.tick = every;
                        const gx = c.x, gy = c.y + size * 0.55;
                        const under = scopeAll().filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell) && Math.hypot(mvCenter(cell).x - gx, mvCenter(cell).y - gy) < size * 1.25);
                        if (under.length) {
                            const hit = U.pick(under);
                            bossWipe([[hit[0], hit[1], ""]]);
                            mvPuff(Game.cellEl(hit[0], hit[1]), ["💧"], 5);
                            Sound.tone({ f: 520, f2: 260, d: 0.12, v: 0.04, type: "sine", boss: true });
                        }
                    }
                    mvPut(c.el, c.x + Math.sin(clock * 0.9 + c.bob) * 3, c.y + Math.sin(clock * 1.4 + c.bob) * 4, w, 0.62, 0, 1 + c.mood * 0.06);
                }
                return true;
            },
            clear() { for (const c of clouds) c.el.remove(); }
        });
    }

    const DRONE_ART = `<svg viewBox="0 0 100 70" aria-hidden="true"><g class="bz-rot"><ellipse cx="18" cy="14" rx="16" ry="5" fill="#9fb4c8" stroke="#2b2233" stroke-width="3"/><ellipse cx="82" cy="14" rx="16" ry="5" fill="#9fb4c8" stroke="#2b2233" stroke-width="3"/></g>
        <path d="M30 18 L40 30 M70 18 L60 30" stroke="#2b2233" stroke-width="5" stroke-linecap="round"/><rect x="28" y="28" width="44" height="26" rx="10" fill="#586579" stroke="#2b2233" stroke-width="3.5"/><circle cx="50" cy="41" r="9" fill="#ff4d5e" stroke="#2b2233" stroke-width="3"/><circle cx="53" cy="38" r="2.6" fill="#fff"/><path d="M38 54 L34 62 M62 54 L66 62" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/></svg>`;
    function bzDogfight(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 2 : 3, life = armor ? 5.5 : big ? 6.5 : 8.5;
        const entries = [...g.puzzle.across, ...g.puzzle.down].filter(e => !libRight(e)).sort(() => Math.random() - 0.5).slice(0, count);
        if (!entries.length) { floatText("Nothing for the drones to hunt"); f.me.drones = 0; return; }
        const z0 = libZone(), shown = bzSet(), wanted = bzSet();
        const drones = entries.map((e, i) => ({ e, el: mvSprite("bz-drone", DRONE_ART + `<b>${e.number}${e.direction === "across" ? "A" : "D"}</b>`), t: -i * 1.1, a0: (i / count) * 6.283, life: life + i * 0.7, x: 0, y: 0, dive: null, dead: false }));
        let landed = 0;
        Sound.tone({ f: 900, f2: 300, d: 0.7, v: 0.04, type: "sawtooth", boss: true, vib: 40 });
        mvRun(f, "drones", {
            update(dt) {
                const z = libZone(), cx = z.left + z.width / 2, cy = z.top + z.height / 2, bb = bossBoardEl(), br = bb ? bb.getBoundingClientRect() : { left: innerWidth - 120, top: 220, width: 60, height: 60 };
                wanted.clear();
                for (const d of drones) {
                    if (d.dead) continue;
                    d.t += dt;
                    if (d.t < 0) { d.el.style.opacity = "0"; continue; }
                    d.el.style.opacity = "1";
                    if (libRight(d.e)) {
                        d.dead = true;
                        mvPuff(d.el, ["💥", "🔩"], 6);
                        Sound.tone({ f: 500, f2: 90, d: 0.3, v: 0.08, type: "sawtooth", boss: true });
                        FX.shake(4, 200);
                        d.el.remove();
                        continue;
                    }
                    for (const c of Game.cellsOf(d.e)) wanted.add(mvId(c));
                    const th = d.a0 + d.t * 0.95, ox = cx + Math.cos(th) * z.width * 0.66, oy = cy + Math.sin(th) * z.height * 0.6;
                    if (d.t > d.life - 2.2 && !d.dive) d.dive = { x: ox, y: oy };
                    if (d.dive) {
                        const k = Math.min(1, (d.t - (d.life - 2.2)) / 2.2), tx = br.left + br.width / 2, ty = br.top + br.height / 2;
                        d.x = bzLerp(d.dive.x, tx, k * k); d.y = bzLerp(d.dive.y, ty, k * k);
                        if (k >= 1) {
                            d.dead = true; landed++;
                            bossGain(1);
                            mvPuff(d.el, ["💥"], 4);
                            floatText("A drone landed: the boss wrote a letter", false);
                            Sound.tone({ f: 300, f2: 100, d: 0.2, v: 0.07, type: "square", boss: true });
                            d.el.remove();
                            continue;
                        }
                    } else { d.x = ox; d.y = oy; }
                    mvPut(d.el, d.x, d.y, Math.max(56, z.width / n * 1.15), 0.7, Math.sin(d.t * 5) * 6, 1);
                }
                bzMark(shown, wanted, "bz-target");
                if (drones.every(d => d.dead)) {
                    if (!landed) { floatText("Squadron shot down! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { for (const d of drones) d.el.remove(); bzMark(shown, bzSet(), "bz-target"); }
        });
    }

    // ---------------------------------------------------------------- The Sphinx
    //   Riddle         a riddle with three answers: pick one before the sand runs out, or two of your words are locked
    //   Scarab Swarm   scarabs crawl across carrying letters off: swipe through them
    //   Twin Clues     two versions of a clue, one a lie: drag the false one away
    //   Sand Wall      a wall of sand sweeps the board and buries what it passes: click a buried square twice to dig
    //   Scorpion Sting a scorpion stalks a square and raises its tail: type the square's right letter to crush it
    ["enigma", "scarabs", "twin", "sandwall", "stinger"].forEach(k => MV_OWN.add(k));
    const bzShuffle = list => [...list].sort(() => Math.random() - 0.5);
    // a card over the top of the board
    function bzCardPlace(card, size) {
        const z = libZone(), w = size.w || card.offsetWidth, h = size.h || card.offsetHeight;
        size.w = w; size.h = h;
        card.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, z.left + z.width / 2 - w / 2)))}px, ${Math.round(Math.max(62, z.top - h - 8))}px)`;
    }
    // words the move can lock: unfinished ones
    const bzOpenWords = () => [...Game.state.puzzle.across, ...Game.state.puzzle.down].filter(e => !libRight(e));

    // ---- Riddle
    const RIDDLES = [
        ["I speak without a mouth and hear without ears. What am I?", "An echo", "A shadow", "The wind"],
        ["What gets wetter the more it dries?", "A towel", "A sponge", "A cloud"],
        ["What has hands but can't clap?", "A clock", "A statue", "A glove"],
        ["What has a head and a tail but no body?", "A coin", "A snake", "A comet"],
        ["The more of me you take, the more you leave behind. What am I?", "Footsteps", "Money", "Time"],
        ["What can travel around the world while staying in a corner?", "A stamp", "A compass", "A map"],
        ["What has cities but no houses, and rivers but no water?", "A map", "A dream", "A movie"],
        ["What has to be broken before you can use it?", "An egg", "A window", "A clock"],
        ["What goes up but never comes back down?", "Your age", "A balloon", "A kite"],
        ["What has teeth but never bites?", "A comb", "A cloud", "A river"],
        ["What has one eye but cannot see?", "A needle", "A mirror", "A clock"],
        ["What has a thumb and four fingers but isn't alive?", "A glove", "A rake", "A shadow"]
    ];
    function bzRiddle(f, armor, big) {
        const g = Game.state, k = (f.th && f.th.k) || 0, total = armor ? 4 : big ? 9 : 6, gap = 0.5 / (0.9 + k * 0.3);
        const list = scopeAll().filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
        const queue = mvPick(list, total), sealed = mvSet(), shown = mvSet();
        if (!queue.length) { f.me.enigma = 0; return; }
        let wait = 0.4, made = 0;
        Sound.tone({ f: 110, f2: 70, d: 0.7, v: 0.07, type: "sine", boss: true });
        mvRun(f, "enigma", {
            typed(row, col, letter, right) {
                const id = row + "," + col;
                if (!sealed.has(id) || !right) return;
                sealed.delete(id);
                mvPuff(Game.cellEl(row, col), ["🟨", "✨"], 5);
                Sound.tone({ f: 500, f2: 900, d: 0.18, v: 0.05, type: "triangle", boss: true });
                Sound.tone({ t: 0.06, f: 300, f2: 120, d: 0.14, v: 0.04, type: "square", boss: true });
            },
            update(dt) {
                if (made < queue.length && (wait -= dt) <= 0) {
                    wait = gap;
                    const cell = queue[made++];
                    sealed.add(mvId(cell));
                    const cl = Game.cellEl(cell[0], cell[1]);
                    if (cl) mvPuff(cl, ["🟨"], 3);
                    FX.shake(2, 90);
                    Sound.tone({ f: 130, f2: 60, d: 0.2, v: 0.07, type: "square", boss: true });
                    Sound.tone({ t: 0.03, f: 700, f2: 300, d: 0.08, v: 0.03, type: "sawtooth", boss: true });
                }
                mvSync(shown, sealed, "mv-glyph");
                if (made >= queue.length && !sealed.size) { floatText("Every seal broken!"); bossStun(1.5); return false; }
                return true;
            },
            expire() {
                const picks = [...sealed].map(id => id.split(",").map(Number)).filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
                if (!picks.length) return;
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), ["🟨", "💥"], 5);
                FX.shake(5, 220);
                Sound.tone({ f: 200, f2: 60, d: 0.5, v: 0.07, type: "sawtooth", boss: true });
                floatText("The sealed letters turned to dust");
            },
            clear() { mvSync(shown, mvSet(), "mv-glyph"); }
        });
    }

    // ---- Scarab Swarm
    const SCARAB_ART = `<svg viewBox="0 0 60 80" aria-hidden="true"><g class="bz-legs" stroke="#2b2233" stroke-width="4" stroke-linecap="round"><path d="M14 30 L2 22 M14 46 L0 46 M14 62 L2 72 M46 30 L58 22 M46 46 L60 46 M46 62 L58 72"/></g>
        <path d="M24 12 L18 2 M36 12 L42 2" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/><ellipse cx="30" cy="48" rx="19" ry="26" fill="#1f6f8b" stroke="#2b2233" stroke-width="4"/><path d="M30 24 V72" stroke="#2b2233" stroke-width="3"/><ellipse cx="30" cy="18" rx="12" ry="10" fill="#ffd23f" stroke="#2b2233" stroke-width="4"/>
        <path d="M22 40 Q16 52 22 64 M38 40 Q44 52 38 64" fill="none" stroke="#6fd0e8" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="16" r="2.2" fill="#2b2233"/><circle cx="35" cy="16" r="2.2" fill="#2b2233"/></svg><b class="bz-cargo"></b>`;
    function bzScarabs(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 5 : big ? 11 : 8, speed = armor ? 0.2 : big ? 0.36 : 0.27;
        const lines = [];
        for (let i = 0; i < n; i++) for (const horiz of [true, false]) if (scopeAll().some(([r, c]) => (horiz ? r : c) === i && g.letters[r][c])) lines.push({ horiz, i });
        if (!lines.length) { f.me.scarabs = 0; return; }
        const bugs = Array.from({ length: count }, (_, i) => {
            const ln = U.pick(lines), dir = Math.random() < 0.5 ? 1 : -1;
            return { el: mvSprite("bz-scarab", SCARAB_ART), ln, dir, p: -0.12 - i * 0.2 * (0.6 + Math.random() * 0.8) / speed * 0.27, cell: "", cargo: null, dead: false, lost: false, x: 0, y: 0 };
        });
        for (const s of bugs) s.el.style.opacity = "0";
        let crushed = 0, lost = 0;
        Sound.tone({ f: 800, f2: 1300, d: 0.5, v: 0.03, type: "square", boss: true, vib: 50 });
        mvRun(f, "scarabs", {
            onMove(x, y, e) {
                bzSwipe(x, y, e, (ax, ay, bx, by) => {
                    for (const s of bugs) {
                        if (s.dead || s.lost || s.p < 0 || bzSegDist(s.x, s.y, ax, ay, bx, by) > 40) continue;
                        s.dead = true; crushed++;
                        if (s.cargo && !g.letters[s.cargo.r][s.cargo.c]) Game.setLetters([[s.cargo.r, s.cargo.c, s.cargo.ch]]);
                        mvPuff(s.el, ["💥", "🟫"], 4);
                        if (s.cargo) floatText("Crushed! It drops the letter back");
                        Sound.tone({ f: 300 + Math.random() * 120, f2: 100, d: 0.1, v: 0.06, type: "square", boss: true });
                        s.el.remove();
                    }
                });
            },
            update(dt) {
                const z = libZone(), size = z.width / n;
                for (const s of bugs) {
                    if (s.dead || s.lost) continue;
                    s.p += speed * dt;
                    if (s.p < 0) continue;
                    if (s.p > 1.12) { s.lost = true; if (s.cargo) { lost++; floatText("A scarab got away with a letter", false); } s.el.remove(); continue; }
                    const q = s.dir > 0 ? s.p : 1 - s.p, c0 = s.ln.horiz ? mvCenter([s.ln.i, 0]) : mvCenter([0, s.ln.i]);
                    s.x = s.ln.horiz ? z.left + q * z.width : c0.x;
                    s.y = s.ln.horiz ? c0.y : z.top + q * z.height;
                    const rot = s.ln.horiz ? (s.dir > 0 ? 90 : -90) : (s.dir > 0 ? 180 : 0);
                    s.el.style.opacity = "1";
                    mvPut(s.el, s.x, s.y, size * 0.62, 1.33, rot + Math.sin(performance.now() / 70 + s.dir) * 5, 1);
                    const cell = libCellAt(s.x, s.y), key = cell ? mvId(cell) : "";
                    if (cell && key !== s.cell) {
                        s.cell = key;
                        const ch = g.letters[cell[0]][cell[1]];
                        if (!s.cargo && ch && libTakeable(cell)) {
                            s.cargo = { r: cell[0], c: cell[1], ch };
                            bossWipe([[cell[0], cell[1], ""]]);
                            s.el.querySelector(".bz-cargo").textContent = ch;
                            s.el.classList.add("laden");
                            Sound.tone({ f: 700, f2: 400, d: 0.05, v: 0.04, type: "square", boss: true });
                        }
                    }
                }
                if (bugs.every(s => s.dead || s.lost)) {
                    if (!lost) { floatText("Swarm crushed! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { for (const s of bugs) s.el.remove(); }
        });
    }

    // ---- Twin Clues
    function bzTwins(f, armor, big) {
        const g = Game.state, all = () => [...g.puzzle.across, ...g.puzzle.down];
        const lieFor = e => {
            const others = all().filter(q => q !== e && q.clue !== e.clue);
            const same = others.filter(q => Game.cellsOf(q).length === Game.cellsOf(e).length);
            return U.pick(same.length ? same : others).clue;
        };
        mvClueLies(f, "twin", armor, big, {
            total: [2, 3, 4], gap: [5, 4, 3], cls: "mv-lying", puff: ["✨", "🟨"], won: "No lie got past you!", lost: "The mirage clues cost you letters",
            fits: () => true,
            text: e => lieFor(e),
            start: () => { Sound.tone({ f: 500, f2: 380, d: 0.3, v: 0.05, type: "triangle", boss: true }); Sound.tone({ t: 0.12, f: 760, f2: 520, d: 0.3, v: 0.04, type: "sine", boss: true }); },
            land: li => { Sound.tone({ f: 640, f2: 300, d: 0.2, v: 0.05, type: "triangle", boss: true }); if (li) mvPuff(li, ["✨", "🟨"], 6); }
        });
    }

    // ---- Sand Wall
    function bzWall(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, sweeps = armor ? 1 : big ? 3 : 2, T = armor ? 4.2 : big ? 2.2 : 3, buryFor = armor ? 3 : big ? 5.5 : 4;
        const el = mvSprite("bz-wall", "<i></i>"), buried = new Map([["", { t: 0, hits: 0 }]]), shown = bzSet(), crack = bzSet(), shownCrack = bzSet();
        buried.clear();
        let done = 0, state = "gap", t = 0.8, p = 0, side = 0, safe = bzSet(), passed = bzSet();
        const off = bzBoardTap(cell => {
            const id = mvId(cell), b = buried.get(id);
            if (!b) return false;
            if (++b.hits >= 2) {
                buried.delete(id); bzCells.delete(id); crack.delete(id);
                mvPuff(Game.cellEl(cell[0], cell[1]), ["🟫", "✨"], 4);
                Sound.tone({ f: 500, f2: 900, d: 0.1, v: 0.05, type: "triangle", boss: true });
            } else { crack.add(id); Sound.tone({ f: 250, f2: 180, d: 0.07, v: 0.05, type: "square", boss: true }); }
            return true;
        });
        el.style.opacity = "0";
        mvRun(f, "sandwall", {
            update(dt) {
                const z = libZone(), size = z.width / n, horiz = side % 2 === 0, rev = side % 4 >= 2;
                if (state === "gap") {
                    t -= dt;
                    el.style.opacity = "0";
                    if (t <= 0) {
                        if (done >= sweeps) { if (!buried.size) return false; }
                        else { state = "sweep"; p = 0; passed.clear(); safe = new Set(safeCells()); side = Math.floor(Math.random() * 4); Sound.tone({ f: 90, f2: 160, d: T, v: 0.05, type: "sawtooth", boss: true, filt: { f: 500 } }); }
                    }
                } else {
                    p += dt / T;
                    const q = rev ? 1 - p : p, thick = size * 1.1;
                    el.style.opacity = "1";
                    el.classList.toggle("v", !horiz);
                    if (horiz) mvBox(el, z.left + q * z.width - thick / 2, z.top - 8, thick, z.height + 16);
                    else mvBox(el, z.left - 8, z.top + q * z.height - thick / 2, z.width + 16, thick);
                    for (const [r, c] of scopeAll()) {
                        const id = mvId([r, c]);
                        if (passed.has(id) || safe.has(id)) continue;
                        const u = ((horiz ? c : r) + 0.5) / n;
                        if (rev ? 1 - p <= u : p >= u) {
                            passed.add(id);
                            if (!Game.isLocked(r, c)) { buried.set(id, { t: buryFor, hits: 0 }); bzCells.set(id, "bz-wall"); mvPuff(Game.cellEl(r, c), ["🟫"], 2); }
                        }
                    }
                    if (p >= 1) { state = "gap"; t = 1.6; done++; el.style.opacity = "0"; }
                }
                for (const [id, b] of [...buried]) { b.t -= dt; if (b.t <= 0) { buried.delete(id); bzCells.delete(id); crack.delete(id); } }
                bzMark(shown, new Set(buried.keys()), "bz-sand");
                bzMark(shownCrack, crack, "cracked");
                return true;
            },
            clear() { off(); el.remove(); for (const id of buried.keys()) bzCells.delete(id); bzMark(shown, bzSet(), "bz-sand"); bzMark(shownCrack, bzSet(), "cracked"); }
        });
    }

    // ---- Scorpion Sting
    const SCORPION_ART = `<svg viewBox="0 0 80 100" aria-hidden="true"><g class="bz-legs" stroke="#2b2233" stroke-width="4" stroke-linecap="round"><path d="M22 54 L6 46 M22 64 L4 66 M24 74 L10 88 M58 54 L74 46 M58 64 L76 66 M56 74 L70 88"/></g>
        <path d="M30 40 C14 34 8 18 16 8 C22 2 32 8 30 16 C28 24 32 28 36 32 Z" fill="#c2692b" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M50 40 C66 34 72 18 64 8 C58 2 48 8 50 16 C52 24 48 28 44 32 Z" fill="#c2692b" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/>
        <ellipse cx="40" cy="58" rx="19" ry="24" fill="#d9822b" stroke="#2b2233" stroke-width="4"/><path d="M26 56 H54 M28 68 H52" stroke="#2b2233" stroke-width="3" opacity=".55"/><circle cx="33" cy="46" r="3" fill="#2b2233"/><circle cx="47" cy="46" r="3" fill="#2b2233"/>
        <g class="bz-tail"><path d="M40 80 C40 94 56 98 62 88 C68 78 62 64 52 62" fill="none" stroke="#2b2233" stroke-width="11" stroke-linecap="round"/><path d="M40 80 C40 94 56 98 62 88 C68 78 62 64 52 62" fill="none" stroke="#d9822b" stroke-width="6" stroke-linecap="round"/><path d="M52 62 L48 52" stroke="#d94a5a" stroke-width="5" stroke-linecap="round"/></g></svg>`;
    function bzStinger(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, rounds = armor ? 2 : big ? 4 : 3, hold = armor ? 3.6 : big ? 2.4 : 3;
        const el = mvSprite("bz-scorpion", SCORPION_ART), ring = mvSprite("bz-stingring", "");
        let round = 0, state = "gap", t = 0.8, at = [0, 0], from = { x: 0, y: 0 }, crushed = 0, px = -200, py = -200, ang = 0, shownAt = "";
        el.style.opacity = "0"; ring.style.opacity = "0";
        const mark = id => {
            if (shownAt === id) return;
            if (shownAt) { const old = mvCell(shownAt); if (old) old.classList.remove("bz-sting"); }
            shownAt = id;
            if (id) { const cl = mvCell(id); if (cl) cl.classList.add("bz-sting"); }
        };
        const wrong = cell => g.letters[cell[0]][cell[1]] !== g.puzzle.solution[cell[0]][cell[1]];
        Sound.tone({ f: 600, f2: 900, d: 0.4, v: 0.03, type: "square", boss: true, vib: 40 });
        mvRun(f, "stinger", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                t -= dt;
                if (state === "gap") {
                    if (t > 0) return true;
                    if (round >= rounds) {
                        if (crushed === rounds) { floatText("Scorpion crushed every time! The boss is stunned"); bossStun(1.5); }
                        return false;
                    }
                    const safe = safeCells(), cand = scopeAll().filter(c => wrong(c) && !Game.isLocked(c[0], c[1]) && !safe.has(mvId(c)));
                    if (!cand.length) return false;
                    at = U.pick(cand); round++;
                    const sideX = Math.random() < 0.5 ? z.left - size : z.right + size, c = mvCenter(at);
                    from = { x: sideX, y: c.y + (Math.random() - 0.5) * size * 3 };
                    state = "crawl"; t = 1.1;
                    el.style.opacity = "1";
                    Sound.tone({ f: 900, f2: 700, d: 1.1, v: 0.025, type: "square", boss: true, vib: 70 });
                    return true;
                }
                const c = mvCenter(at);
                if (state === "crawl") {
                    const k = Math.max(0, 1 - t / 1.1), e = k * k * (3 - 2 * k);
                    px = bzLerp(from.x, c.x, e); py = bzLerp(from.y, c.y, e);
                    ang = Math.atan2(c.y - py, c.x - px) * 180 / Math.PI + 90;
                    mvPut(el, px, py, size * 1.05, 1.25, ang + Math.sin(performance.now() / 50) * 5, 1);
                    if (t <= 0) { state = "aim"; t = hold; mark(mvId(at)); ring.style.opacity = "1"; el.classList.add("aim"); Sound.tone({ f: 1500, d: 0.1, v: 0.05, type: "triangle", boss: true }); }
                    return true;
                }
                mvPut(el, c.x, c.y, size * 1.05, 1.25, ang, 1);
                mvPut(ring, c.x, c.y, size * 1.5, 1, 0, 1);
                ring.style.setProperty("--p", String(Math.max(0, t / hold)));
                if (!wrong(at)) {
                    crushed++; state = "gap"; t = 0.7; ring.style.opacity = "0"; mark(""); el.classList.remove("aim"); el.style.opacity = "0";
                    mvPuff(Game.cellEl(at[0], at[1]), ["💥", "🦂"], 5);
                    Sound.tone({ f: 600, f2: 1100, d: 0.14, v: 0.06, type: "triangle", boss: true });
                    floatText("Crushed it!");
                } else if (t <= 0) {
                    state = "gap"; t = 0.9; ring.style.opacity = "0"; mark(""); el.classList.remove("aim"); el.style.opacity = "0";
                    const words = [...g.puzzle.across, ...g.puzzle.down].filter(e => Game.cellsOf(e).some(([r, k]) => r === at[0] && k === at[1]));
                    const e = words.find(w => w.direction === g.direction) || words[0], hit = e ? bzShuffle(Game.cellsOf(e).filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell))).slice(0, 3) : [];
                    if (hit.length) bossWipe(hit.map(([r, k]) => [r, k, ""]));
                    mvPuff(Game.cellEl(at[0], at[1]), ["☠️", "🦂"], 5);
                    FX.shake(5, 250);
                    Sound.tone({ f: 500, f2: 120, d: 0.3, v: 0.08, type: "sawtooth", boss: true });
                    floatText("Stung! The poison wipes letters", false);
                }
                return true;
            },
            clear() { el.remove(); ring.remove(); mark(""); }
        });
    }

    // ---------------------------------------------------------------- The Ringmaster
    //   Carousel Row  a row of your board spins round like a carousel: type only when your square has come round, or click the row to brake it
    //   Balloon Bunch balloons rise over your squares and hide them, and one is a bomb: swipe the safe ones, leave the bomb
    //   Shells        three cups cover three of your squares and shuffle: pick the cup that was hiding the ball
    ["carousel", "balloons", "shells"].forEach(k => MV_OWN.add(k));

    // ---- Carousel Row
    function bzCarousel(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, speed = armor ? 0.8 : big ? 1.9 : 1.25, brakes = armor ? 3 : 2, shown = bzSet(), seen = bzSet();
        const rows = [];
        for (let r = 0; r < n; r++) {
            const cells = scopeAll().filter(([rr]) => rr === r);
            const open = cells.filter(([rr, c]) => g.letters[rr][c] !== g.puzzle.solution[rr][c] && !Game.isLocked(rr, c));
            if (cells.length >= 3 && open.length) rows.push({ r, cells, open: open.length });
        }
        if (!rows.length) { f.me.carousel = 0; return; }
        rows.sort((a, b) => b.open - a.open + (Math.random() - 0.5) * 2);
        const row = rows[0], m = row.cells.length, ids = row.cells.map(mvId), els = row.cells.map(([r, c]) => Game.cellEl(r, c));
        let k = 0, braked = 0, used = 0, cool = 0.8;
        let xs = row.cells.map(() => 0);
        const offset = i => {                                   // where square i is now, as a shift from home, along the ring of squares
            const j = Math.floor(k) % m, f2 = k - Math.floor(k), a = (i + j) % m, b = (i + j + 1) % m;
            return bzLerp(xs[a], xs[b], f2) - xs[i];
        };
        const aligned = () => braked > 0 || (() => { const d = k % m; return Math.min(d, m - d) < 0.42; })();
        const rule = here => ids.includes(here) && !aligned() ? "bz-row" : "";
        bzRules.add(rule);
        const off = bzBoardTap(cell => {
            if (cell[0] !== row.r || !ids.includes(mvId(cell))) return false;
            if (braked > 0 || cool > 0 || used >= brakes) return true;
            used++; braked = 2.6; cool = 1.4;
            k = Math.round(k / m) * m;
            Sound.tone({ f: 220, f2: 90, d: 0.25, v: 0.07, type: "square", boss: true });
            floatText(used >= brakes ? "Braked! That was the last brake" : "Braked!");
            return true;
        });
        floatText("A carousel! Click the row to brake it", false);
        Sound.tone({ f: 330, f2: 660, d: 0.6, v: 0.04, type: "triangle", boss: true, vib: 6 });
        mvRun(f, "carousel", {
            update(dt) {
                cool -= dt;
                xs = row.cells.map(c => mvCenter(c).x);
                if (braked > 0) { braked -= dt; if (braked <= 0) Sound.tone({ f: 330, f2: 440, d: 0.15, v: 0.05, type: "triangle", boss: true }); }
                else k += speed * dt;
                const stopped = braked > 0;
                els.forEach((el, i) => { if (el) el.style.transform = stopped ? "" : `translateX(${offset(i).toFixed(1)}px)`; });
                seen.clear(); ids.forEach(id => seen.add(id));
                bzMark(shown, seen, "bz-spin");
                for (const [r, c] of row.cells) { const el = Game.cellEl(r, c); if (el) el.classList.toggle("bz-braked", stopped); }
                if (row.cells.every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])) { floatText("The carousel stops! The boss is stunned"); bossStun(1.5); return false; }
                return true;
            },
            clear() { off(); bzRules.delete(rule); els.forEach(el => { if (el) { el.style.transform = ""; el.classList.remove("bz-braked"); } }); bzMark(shown, bzSet(), "bz-spin"); }
        });
    }

    // ---- Balloon Bunch
    const BALLOON_COLORS = ["#ff4d5e", "#ffd23f", "#3fa7ff", "#3fc46a", "#c86bff", "#ff8a3d"];
    const balloonArt = (color, bomb) => bomb
        ? `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 58 C28 70 34 76 30 88" stroke="#2b2233" stroke-width="2.5" fill="none"/><ellipse cx="30" cy="30" rx="24" ry="27" fill="#2d2a36" stroke="#2b2233" stroke-width="3.5"/><path d="M18 22 Q20 12 30 10" stroke="#8a86a0" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M26 56 L34 56 L30 62 Z" fill="#2d2a36" stroke="#2b2233" stroke-width="3"/><path d="M30 4 Q34 -2 40 2" stroke="#c9b27a" stroke-width="3" fill="none"/><circle cx="41" cy="2" r="4" fill="#ffb02e" class="bz-spark"/><circle cx="22" cy="30" r="4" fill="#fff"/><circle cx="38" cy="30" r="4" fill="#fff"/><circle cx="23" cy="31" r="1.8" fill="#2b2233"/><circle cx="37" cy="31" r="1.8" fill="#2b2233"/><path d="M22 42 L26 38 L30 42 L34 38 L38 42" stroke="#fff" stroke-width="2.4" fill="none" stroke-linejoin="round"/></svg>`
        : `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 58 C28 70 34 76 30 88" stroke="#2b2233" stroke-width="2.5" fill="none"/><ellipse cx="30" cy="30" rx="24" ry="27" fill="${color}" stroke="#2b2233" stroke-width="3.5"/><path d="M26 56 L34 56 L30 62 Z" fill="${color}" stroke="#2b2233" stroke-width="3"/><path d="M18 22 Q20 12 30 10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/></svg>`;
    function bzBalloons(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 5 : big ? 11 : 8, rise = (armor ? 12 : big ? 24 : 17) * (0.9 + ((f.th && f.th.k) || 0) * 0.3);
        const spots = scopeAll().filter(cell => !Game.isLocked(cell[0], cell[1]) && g.letters[cell[0]][cell[1]]);
        const pool = (spots.length >= count ? spots : scopeAll()).sort(() => Math.random() - 0.5).slice(0, count), bomb = Math.floor(Math.random() * pool.length);
        const balloons = pool.map((cell, i) => ({ el: mvSprite("bz-balloon", balloonArt(BALLOON_COLORS[i % BALLOON_COLORS.length], i === bomb)), cell, bomb: i === bomb, t: -i * 0.18, gone: false, x: 0, y: 0, ph: Math.random() * 6 }));
        let popped = 0;
        Sound.tone({ f: 400, f2: 900, d: 0.5, v: 0.04, type: "sine", boss: true });
        mvRun(f, "balloons", {
            onMove(x, y, e) {
                bzSwipe(x, y, e, (ax, ay, bx, by) => {
                    const z = libZone(), r = Math.max(30, z.width / n * 0.55);
                    for (const b of balloons) {
                        if (b.gone || b.t < 0 || bzSegDist(b.x, b.y - 4, ax, ay, bx, by) > r) continue;
                        b.gone = true;
                        if (b.bomb) {
                            const cell = libCellAt(b.x, b.y) || b.cell, hit = [];
                            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = cell[0] + dr, cc = cell[1] + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n && g.letters[rr] && g.letters[rr][cc] && libTakeable([rr, cc])) hit.push([rr, cc, ""]); }
                            if (hit.length) bossWipe(hit);
                            mvPuff(b.el, ["💥", "💣"], 7);
                            FX.shake(8, 320);
                            floatText("BOOM! You popped the bomb", false);
                            Sound.tone({ f: 120, f2: 40, d: 0.5, v: 0.14, type: "sawtooth", boss: true });
                        } else {
                            popped++;
                            mvPuff(b.el, ["🎈", "✨"], 4);
                            Sound.tone({ f: 800 + Math.random() * 500, f2: 200, d: 0.07, v: 0.06, type: "square", boss: true });
                        }
                        b.el.remove();
                    }
                });
            },
            update(dt) {
                const z = libZone(), size = z.width / n;
                for (const b of balloons) {
                    if (b.gone) continue;
                    b.t += dt;
                    if (b.t < 0) { b.el.style.opacity = "0"; continue; }
                    b.el.style.opacity = "1";
                    const c = mvCenter(b.cell);
                    b.x = c.x + Math.sin(b.t * 1.6 + b.ph) * size * 0.14;
                    b.y = c.y - Math.min(1, b.t / 0.5) * size * 0.35 - b.t * rise;
                    mvPut(b.el, b.x, b.y, size * 0.95, 1.5, Math.sin(b.t * 2 + b.ph) * 5, Math.min(1, 0.4 + b.t * 2));
                    if (b.y < -80) {
                        b.gone = true; b.el.remove();
                        const [r, c] = b.cell;
                        if (!b.bomb && g.letters[r][c] && libTakeable(b.cell)) {
                            bossWipe([[r, c, ""]]);
                            mvPuff(Game.cellEl(r, c), ["🎈", "💨"], 4);
                            Sound.tone({ f: 500, f2: 150, d: 0.25, v: 0.05, type: "triangle", boss: true });
                            floatText("A balloon floated off with a letter", false);
                        }
                    }
                }
                if (balloons.every(b => b.gone)) {
                    if (popped >= count - 1) { floatText("Balloons popped! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { for (const b of balloons) b.el.remove(); }
        });
    }

    // ---- Shells
    const CUP_ART = `<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M14 84 L22 18 Q40 6 58 18 L66 84 Z" fill="#ff4d5e" stroke="#2b2233" stroke-width="4" stroke-linejoin="round"/><path d="M19 52 L61 52 L63 68 L17 68 Z" fill="#fff7e0" stroke="#2b2233" stroke-width="3"/><path d="M22 18 Q40 6 58 18" fill="none" stroke="#ffb3bb" stroke-width="4" stroke-linecap="round"/><ellipse cx="40" cy="86" rx="31" ry="5" fill="#b8283a" stroke="#2b2233" stroke-width="3"/></svg>`;
    const BALL_ART = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#ffd23f" stroke="#2b2233" stroke-width="4"/><path d="M11 14 Q14 8 20 8" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
    function bzShells(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, swaps = armor ? 3 : big ? 7 : 5, swapT = armor ? 0.7 : big ? 0.38 : 0.5, pickT = armor ? 10 : big ? 6 : 8;
        const safe = safeCells(), withLetters = bzShuffle(scopeAll().filter(c => g.letters[c[0]][c[1]] && libTakeable(c) && !safe.has(mvId(c))));
        const slots = (withLetters.length >= 3 ? withLetters : bzShuffle(scopeAll())).slice(0, 3);
        if (slots.length < 3) { f.me.shells = 0; return; }
        const cups = slots.map((s, i) => ({ el: mvSprite("bz-cup", CUP_ART), pos: i, x: 0, y: 0 })), ball = mvSprite("bz-ball", BALL_ART);
        const order = [];
        for (let i = 0; i < swaps; i++) { const a = Math.floor(Math.random() * 3); let b = Math.floor(Math.random() * 3); if (b === a) b = (a + 1 + Math.floor(Math.random() * 2)) % 3; order.push([a, b]); }
        const ballCup = Math.floor(Math.random() * 3);
        for (const s of slots) bzCells.set(mvId(s), "bz-shell");
        let state = "show", t = 1.5, step = 0, k = 0, pair = [0, 1], done = false;
        const lift = (c, up) => c.el.classList.toggle("up", up);
        const say = (text, good) => { const z = libZone(), c = mvCenter(slots[1]); floatText(text, good, { x: c.x, y: Math.max(z.top + 20, c.y - z.width / n * 1.1) }); };
        const end = good => {
            if (done) return;
            done = true; state = "over"; t = 0.9;
            cups.forEach(c => lift(c, true));
            ball.style.opacity = "1";
            for (const s of slots) bzCells.delete(mvId(s));
            if (good) { say("Right cup! The boss is stunned", true); bossStun(1.5); Sound.tone({ f: 600, f2: 1200, d: 0.2, v: 0.06, type: "triangle", boss: true }); }
            else {
                const ballSlot = cups[ballCup].pos, hit = slots.filter((s, i) => i !== ballSlot && g.letters[s[0]][s[1]] && libTakeable(s));
                if (hit.length) bossWipe(hit.map(([r, c]) => [r, c, ""]));
                say("Wrong cup! Two letters were lost", false);
                FX.shake(5, 250);
                Sound.tone({ f: 200, f2: 80, d: 0.3, v: 0.07, type: "sawtooth", boss: true });
            }
        };
        cups.forEach((c, i) => mvTap(c.el, () => { if (state === "pick") end(i === ballCup); }));
        Sound.tone({ f: 500, f2: 300, d: 0.3, v: 0.05, type: "triangle", boss: true });
        lift(cups[ballCup], true);
        mvRun(f, "shells", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                t -= dt;
                if (state === "show" && t <= 0) { lift(cups[ballCup], false); ball.style.opacity = "0"; state = "swap"; t = swapT; k = 0; pair = order[0]; step = 0; Sound.tone({ f: 300, f2: 200, d: 0.1, v: 0.05, type: "square", boss: true }); }
                else if (state === "swap") {
                    k = Math.min(1, 1 - t / swapT);
                    if (t <= 0) {
                        const [a, b] = pair, ca = cups.find(c => c.pos === a), cb = cups.find(c => c.pos === b);
                        if (ca && cb) { ca.pos = b; cb.pos = a; }
                        Sound.tone({ f: 260 + step * 30, f2: 200, d: 0.08, v: 0.05, type: "square", boss: true });
                        step++;
                        if (step >= order.length) { state = "pick"; t = pickT; say("Pick the cup with the ball!", true); }
                        else { pair = order[step]; t = swapT; k = 0; }
                    }
                } else if (state === "pick" && t <= 0) { say("Too slow!", false); end(false); }
                else if (state === "over" && t <= 0) return false;
                const place = (c, p) => mvCenter(slots[p]);
                for (const c of cups) {
                    let pa = place(c, c.pos), x = pa.x, y = pa.y;
                    if (state === "swap" && (c.pos === pair[0] || c.pos === pair[1])) {
                        const other = c.pos === pair[0] ? pair[1] : pair[0], pb = place(c, other), e = k * k * (3 - 2 * k), dir = c.pos === pair[0] ? 1 : -1;
                        x = bzLerp(pa.x, pb.x, e); y = bzLerp(pa.y, pb.y, e) + Math.sin(e * Math.PI) * size * 0.5 * dir;
                    }
                    mvPut(c.el, x, y - (c.el.classList.contains("up") ? size * 0.5 : 0), size * 1.1, 1.1, 0, 1);
                }
                const bp = mvCenter(slots[cups[ballCup].pos]);
                mvPut(ball, bp.x, bp.y + size * 0.2, size * 0.45, 1, 0, 1);
                if (state === "show") ball.style.opacity = "1";
                return true;
            },
            clear() { cups.forEach(c => c.el.remove()); ball.remove(); for (const s of slots) bzCells.delete(mvId(s)); }
        });
    }

    // ---------------------------------------------------------------- Glitch
    //   Dead Pixels   squares go dead and spread to a neighbour: click each one to repair it
    //   Idle Penalty  the boss gains a letter every second you go without typing a right one
    //   Beat Gate     a metronome ticks: only keys pressed on the beat count
    ["deadpix", "idle", "beat"].forEach(k => MV_OWN.add(k));

    // ---- Dead Pixels
    const PIXEL_ART = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" rx="4" fill="#0d0f16" stroke="#2b2233" stroke-width="3"/><g class="bz-noise"><rect x="3" y="7" width="54" height="5" fill="#3ff"/><rect x="9" y="19" width="42" height="4" fill="#f3c"/><rect x="3" y="32" width="54" height="6" fill="#3f6" opacity=".85"/><rect x="12" y="45" width="40" height="4" fill="#fff"/></g><path d="M21 21 L39 39 M39 21 L21 39" stroke="#ff3b5c" stroke-width="6" stroke-linecap="round"/></svg>`;
    function bzDeadpix(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, start = armor ? 4 : big ? 9 : 6, every = armor ? 3 : big ? 1.2 : 2;
        const safe = safeCells(), all = scopeAll().filter(cell => !Game.isLocked(cell[0], cell[1])), ok = bzSet();
        all.forEach(cell => ok.add(mvId(cell)));
        const lettered = bzShuffle(all.filter(cell => g.letters[cell[0]][cell[1]] && !safe.has(mvId(cell))));
        const first = (lettered.length >= start ? lettered : bzShuffle(all)).slice(0, start);
        if (!first.length) { f.me.deadpix = 0; return; }
        const make = cell => ({ id: mvId(cell), cell, el: mvSprite("bz-dead", PIXEL_ART), age: 0 });
        const dead = first.map(make);
        dead.forEach(d => bzCells.set(d.id, "bz-dead"));
        let spreadIn = every, done = false;
        const repair = d => {
            dead.splice(dead.indexOf(d), 1);
            bzCells.delete(d.id);
            mvPuff(Game.cellEl(d.cell[0], d.cell[1]), ["✨", "▦"], 4);
            d.el.remove();
            Sound.tone({ f: 500, f2: 1100, d: 0.12, v: 0.06, type: "triangle", boss: true });
            if (!dead.length) done = true;
        };
        const off = bzBoardTap(cell => { const d = dead.find(x => x.id === mvId(cell)); if (!d) return false; repair(d); return true; });
        floatText("Dead pixels! Click each one to repair it", false);
        Sound.tone({ f: 90, f2: 40, d: 0.4, v: 0.07, type: "sawtooth", boss: true });
        mvRun(f, "deadpix", {
            update(dt) {
                if (done) { floatText("Repaired! The boss is stunned"); bossStun(1.5); return false; }
                if (f.me.deadpix < 0.3) {
                    const hit = dead.filter(d => g.letters[d.cell[0]][d.cell[1]] && libTakeable(d.cell));
                    if (hit.length) bossWipe(hit.map(d => [d.cell[0], d.cell[1], ""]));
                    floatText(hit.length ? "The dead pixels ate " + hit.length + " letters" : "The pixels flicker out", false);
                    return false;
                }
                spreadIn -= dt;
                if (spreadIn <= 0) {
                    spreadIn = every;
                    for (const d of bzShuffle(dead)) {
                        const next = bzNear(d.id, n).filter(id => ok.has(id) && !dead.some(x => x.id === id));
                        if (!next.length) continue;
                        const [r, c] = next[Math.floor(Math.random() * next.length)].split(",").map(Number), fresh = make([r, c]);
                        dead.push(fresh); bzCells.set(fresh.id, "bz-dead");
                        Sound.tone({ f: 1400, f2: 200, d: 0.08, v: 0.05, type: "square", boss: true });
                        break;
                    }
                }
                const z = libZone(), size = z.width / n;
                for (const d of dead) { d.age += dt; const p = mvCenter(d.cell); mvPut(d.el, p.x, p.y, size * 0.96, 1, 0, Math.min(1, 0.4 + d.age * 4)); }
                return true;
            },
            clear() { off(); for (const d of dead) { d.el.remove(); bzCells.delete(d.id); } }
        });
    }

    // ---- Idle Penalty
    function bzIdle(f, armor, big) {
        const gap = armor ? 1.6 : big ? 0.7 : 1, bar = mvSprite("bz-rim idle", "");
        let t = -0.5, gained = 0, last = Game.progress().right;
        Sound.tone({ f: 300, f2: 600, d: 0.25, v: 0.05, type: "square", boss: true });
        floatText("Keep typing! Every idle second the boss gains a letter", false);
        mvRun(f, "idle", {
            update(dt) {
                if (fight !== f) return false;
                const right = Game.progress().right;
                if (right > last) t = -0.35;
                last = right;
                t += dt;
                if (f.me.idle < 0.25) {
                    if (gained <= 2) { floatText("Never idle! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                if (t >= gap) {
                    t -= gap; gained++;
                    bossGain(1);
                    floatText("Idle! The boss gained a letter", false);
                    Sound.tone({ f: 880, f2: 440, d: 0.14, v: 0.07, type: "square", boss: true });
                    if (fight !== f) return false;
                }
                const z = libZone(), k = Math.max(0, t) / gap;
                mvBox(bar, z.left - 6, z.top - 6, z.width + 12, z.height + 12);
                bar.style.setProperty("--k", (Math.round(k * 25) / 25).toFixed(2));
                bar.classList.toggle("hot", k > 0.6);
                return true;
            },
            clear() { bar.remove(); }
        });
    }

    // ---- Beat Gate
    function bzBeat(f, armor, big) {
        const period = armor ? 0.8 : big ? 0.5 : 0.625, win = armor ? 0.24 : big ? 0.11 : 0.16, goal = armor ? 6 : 8;
        const bar = mvSprite("bz-rim beat", "");
        let t = 0, beats = -1, last = Game.progress().right, ontime = 0;
        const phase = () => { const p = ((t % period) + period) % period; return Math.min(p, period - p); };
        const rule = () => phase() < win ? "" : "bz-beat";
        bzRules.add(rule);
        floatText("A metronome! Only keys pressed on the beat count", false);
        mvRun(f, "beat", {
            update(dt) {
                t += dt;
                const nb = Math.floor(t / period);
                if (nb > beats) { beats = nb; Sound.tone({ f: nb % 4 === 0 ? 1500 : 1100, f2: 800, d: 0.05, v: 0.07, type: "square", boss: true }); }
                const right = Game.progress().right;
                if (right > last) ontime += right - last;
                last = right;
                if (ontime >= goal) { floatText("In the groove! The boss is stunned"); bossStun(1.5); return false; }
                const z = libZone(), go = phase() < win;
                mvBox(bar, z.left - 6, z.top - 6, z.width + 12, z.height + 12);
                bar.classList.toggle("go", go);
                return true;
            },
            clear() { bzRules.delete(rule); bar.remove(); }
        });
    }

    // ---------------------------------------------------------------- The Magma Wyrm
    //   Lava Bomb  molten bombs arc over the screen and land on your squares after 2.5 seconds: click each one in the air
    ["lavabomb"].forEach(k => MV_OWN.add(k));

    const BOMB_ART = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="42" r="29" fill="#ff7a1a" stroke="#2b2233" stroke-width="5"/><path d="M18 36 Q26 24 40 22 Q34 34 40 46 Q30 52 22 58 Q14 48 18 36 Z" fill="#3a2a2a"/><path d="M54 30 Q66 36 62 50 Q58 58 48 58 Q54 46 50 40 Z" fill="#3a2a2a"/><path d="M26 58 Q40 70 56 56" stroke="#ffe25a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="30" cy="30" r="4" fill="#ffe25a"/><circle cx="56" cy="46" r="3" fill="#ffe25a"/><path d="M40 12 Q46 4 54 8" stroke="#c9b27a" stroke-width="4" fill="none"/><circle cx="55" cy="8" r="5" fill="#ffb02e" class="bz-spark"/></svg>`;
    const MARK_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="rgba(255,90,20,.22)" stroke="#ff5a14" stroke-width="7" stroke-dasharray="14 9"/><path d="M50 22 V78 M22 50 H78" stroke="#ff5a14" stroke-width="6" stroke-linecap="round"/></svg>`;
    function bzLavaBomb(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 2 : big ? 5 : 3, flight = armor ? 3.4 : big ? 2 : 2.5, gap = 1.5;
        const safe = safeCells(), lettered = bzShuffle(scopeAll().filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell) && !safe.has(mvId(cell))));
        const targets = (lettered.length >= count ? lettered : bzShuffle(scopeAll())).slice(0, count);
        if (!targets.length) { f.me.lavabomb = 0; return; }
        const art = document.querySelector(".boss-art"), from = () => { const r = art ? art.getBoundingClientRect() : null; return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 0.3 } : { x: window.innerWidth * 0.88, y: 120 }; };
        const bombs = targets.map((cell, i) => ({ cell, t: -i * gap, el: mvSprite("bz-bomb", BOMB_ART), mark: mvSprite("bz-bombmark", MARK_ART), start: from(), gone: false, hit: false, x: 0, y: 0, spin: Math.random() * 360 }));
        let shot = 0;
        const land = b => {
            b.gone = true; b.el.remove(); b.mark.remove();
            const [r, c] = b.cell, hit = [];
            for (const [rr, cc] of [[r, c], [r + 1, c], [r, c + 1], [r + 1, c + 1]]) if (rr < n && cc < n && g.letters[rr] && g.letters[rr][cc] && libTakeable([rr, cc])) hit.push([rr, cc, ""]);
            if (hit.length) bossWipe(hit);
            mvPuff(Game.cellEl(r, c), ["🔥", "💥", "🌋"], 7);
            FX.shake(7, 300);
            Sound.tone({ f: 110, f2: 38, d: 0.5, v: 0.12, type: "sawtooth", boss: true });
        };
        const shootDown = b => {
            b.gone = true; shot++;
            mvPuff(b.el, ["💨", "✨", "🪨"], 6);
            b.el.remove(); b.mark.remove();
            Sound.tone({ f: 900, f2: 200, d: 0.15, v: 0.06, type: "square", boss: true });
        };
        bombs.forEach(b => mvTap(b.el, () => { if (!b.gone && b.t >= 0) shootDown(b); }));
        floatText("Lava bombs! Click each one in the air", false);
        Sound.tone({ f: 70, f2: 150, d: 0.5, v: 0.07, type: "sawtooth", boss: true });
        mvRun(f, "lavabomb", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                for (const b of bombs) {
                    if (b.gone) continue;
                    b.t += dt;
                    if (b.t < 0) { b.el.style.opacity = "0"; b.mark.style.opacity = "0"; continue; }
                    if (b.t === dt) b.start = from();
                    const k = Math.min(1, b.t / flight), e = mvCenter(b.cell);
                    b.x = bzLerp(b.start.x, e.x, k);
                    b.y = bzLerp(b.start.y, e.y, k) - Math.sin(k * Math.PI) * Math.min(260, Math.abs(e.x - b.start.x) * 0.45 + 120);
                    b.el.style.opacity = "1"; b.mark.style.opacity = "1";
                    mvPut(b.el, b.x, b.y, Math.max(64, size * 0.95), 1, b.spin + b.t * 280, 1);
                    mvPut(b.mark, e.x, e.y, size * (1.5 - 0.5 * k), 1, b.t * 40, 1);
                    if (b.t >= flight) land(b);
                }
                if (bombs.every(b => b.gone)) {
                    if (shot === bombs.length) { floatText("Every bomb shot down! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { for (const b of bombs) { b.el.remove(); b.mark.remove(); } }
        });
    }

    // ---------------------------------------------------------------- The Void
    //   Flare Burst  three flares pop on your board, each whites out 3x3 squares for 5 seconds: click a flare while it charges to dim it
    //   Orbit Catch  letters pulled off your board orbit a black hole: click each as it passes to put it back
    ["flareburst", "orbit"].forEach(k => MV_OWN.add(k));

    // ---- Flare Burst
    const FLARE_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="rgba(255,244,180,.28)"/><g stroke="#fff6c0" stroke-width="6" stroke-linecap="round"><path d="M50 4 V22 M50 78 V96 M4 50 H22 M78 50 H96 M17 17 L30 30 M70 70 L83 83 M83 17 L70 30 M30 70 L17 83"/></g><circle cx="50" cy="50" r="22" fill="#fff6c0" stroke="#2b2233" stroke-width="5"/><circle cx="50" cy="50" r="11" fill="#fff"/></svg>`;
    // a box with its corner at (x, y), cut off at the edges of the board
    function bzClipBox(el, x, y, w, h) {
        const z = libZone(), x0 = Math.max(x, z.left), y0 = Math.max(y, z.top);
        mvBox(el, x0, y0, Math.max(0, Math.min(x + w, z.right) - x0), Math.max(0, Math.min(y + h, z.bottom) - y0));
    }
    function bzFlareBurst(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 2 : big ? 5 : 3, charge = armor ? 2.4 : big ? 1.1 : 1.6, blind = armor ? 2.5 : big ? 6 : 5, gap = 0.9;
        const spots = bzShuffle(scopeAll()), flares = [];
        for (const cell of spots) { if (flares.length >= count) break; if (flares.every(x => Math.abs(x.cell[0] - cell[0]) + Math.abs(x.cell[1] - cell[1]) >= 3)) flares.push({ cell }); }
        const live = flares.map((x, i) => ({ cell: x.cell, t: -i * gap, state: "wait", el: mvSprite("bz-flare", FLARE_ART), glare: mvSprite("bz-glare", ""), ids: bzSet(), left: 0 }));
        if (!live.length) { f.me.flareburst = 0; return; }
        let dimmed = 0;
        const around = cell => { const out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const r = cell[0] + dr, c = cell[1] + dc; if (r >= 0 && c >= 0 && r < n && c < n && g.puzzle.solution[r][c] !== ".") out.push(mvId([r, c])); } return out; };
        const dim = fl => {
            if (fl.state !== "charge") return;
            fl.state = "dim"; fl.left = 0.5; dimmed++;
            mvPuff(fl.el, ["✨", "🌑"], 5);
            Sound.tone({ f: 1200, f2: 200, d: 0.2, v: 0.06, type: "triangle", boss: true });
        };
        live.forEach(fl => mvTap(fl.el, () => dim(fl)));
        floatText("Flares! Click each one before it bursts", false);
        Sound.tone({ f: 300, f2: 900, d: 0.5, v: 0.05, type: "sine", boss: true });
        mvRun(f, "flareburst", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                let busy = false;
                for (const fl of live) {
                    if (fl.state === "done") continue;
                    busy = true;
                    fl.t += dt;
                    const c = mvCenter(fl.cell);
                    if (fl.state === "wait") {
                        if (fl.t < 0) { fl.el.style.opacity = "0"; fl.glare.style.opacity = "0"; continue; }
                        fl.state = "charge"; fl.t = 0; fl.el.style.opacity = "1";
                        Sound.tone({ f: 500, f2: 1500, d: charge, v: 0.04, type: "sine", boss: true });
                    }
                    if (fl.state === "charge") {
                        const k = Math.min(1, fl.t / charge);
                        mvPut(fl.el, c.x, c.y, size * (0.5 + 0.8 * k), 1, fl.t * 90, 1 + 0.1 * Math.sin(fl.t * 20));
                        bzClipBox(fl.glare, c.x - size * 1.5, c.y - size * 1.5, size * 3, size * 3);
                        fl.glare.style.opacity = (0.15 * k).toFixed(2);
                        if (fl.t >= charge) {
                            fl.state = "burst"; fl.left = blind;
                            around(fl.cell).forEach(id => bzCells.set(id, "bz-flare"));
                            fl.ids = bzSet(); around(fl.cell).forEach(id => fl.ids.add(id));
                            fl.el.style.opacity = "0";
                            FX.shake(4, 200);
                            Sound.tone({ f: 1800, f2: 400, d: 0.4, v: 0.08, type: "sawtooth", boss: true });
                        }
                    } else if (fl.state === "burst") {
                        fl.left -= dt;
                        bzClipBox(fl.glare, c.x - size * 1.5, c.y - size * 1.5, size * 3, size * 3);
                        fl.glare.style.opacity = Math.min(1, fl.left * 2).toFixed(2);
                        if (fl.left <= 0) { fl.state = "done"; fl.ids.forEach(id => { bzCells.delete(id); }); fl.glare.style.opacity = "0"; }
                    } else if (fl.state === "dim") {
                        fl.left -= dt;
                        mvPut(fl.el, c.x, c.y, size * 0.6, 1, 0, Math.max(0, fl.left * 2));
                        fl.glare.style.opacity = "0";
                        if (fl.left <= 0) { fl.state = "done"; fl.el.style.opacity = "0"; }
                    }
                }
                if (!busy) {
                    if (dimmed === live.length) { floatText("Every flare dimmed! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { for (const fl of live) { fl.ids.forEach(id => { bzCells.delete(id); }); fl.el.remove(); fl.glare.remove(); } }
        });
    }

    // ---- Orbit Catch
    const HOLE_ART = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="#9b6bff" stroke-width="5" stroke-dasharray="22 12" opacity=".8"/><circle cx="60" cy="60" r="40" fill="none" stroke="#ff9ad5" stroke-width="4" opacity=".7"/><circle cx="60" cy="60" r="26" fill="#07040f" stroke="#2b2233" stroke-width="5"/><circle cx="60" cy="60" r="12" fill="#000"/></svg>`;
    function bzOrbit(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 3 : big ? 6 : 4, spin = armor ? 0.7 : big ? 1.25 : 0.95, fall = armor ? 0.02 : big ? 0.05 : 0.035;
        const safe = safeCells(), pool = bzShuffle(scopeAll().filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell) && !safe.has(mvId(cell)) && g.letters[cell[0]][cell[1]] === g.puzzle.solution[cell[0]][cell[1]]));
        const taken = (pool.length >= count ? pool : bzShuffle(scopeAll().filter(cell => g.letters[cell[0]][cell[1]] && libTakeable(cell)))).slice(0, count);
        if (!taken.length) { f.me.orbit = 0; return; }
        const toks = taken.map((cell, i) => ({ cell, ch: g.puzzle.solution[cell[0]][cell[1]], a: (i / taken.length) * Math.PI * 2, rad: 1, el: null, gone: false, x: 0, y: 0 }));
        for (const tk of toks) tk.el = mvSprite("bz-token", "<b>" + tk.ch + "</b>");
        const hole = mvSprite("bz-hole", HOLE_ART);
        bossWipe(taken.map(cell => [cell[0], cell[1], ""]));
        let saved = 0, lost = 0;
        const finish = tk => { tk.gone = true; tk.el.remove(); };
        const rescue = tk => {
            if (tk.gone) return;
            finish(tk); saved++;
            if (!g.letters[tk.cell[0]][tk.cell[1]] && !Game.isLocked(tk.cell[0], tk.cell[1])) Game.setLetters([[tk.cell[0], tk.cell[1], tk.ch]]);
            mvPuff(Game.cellEl(tk.cell[0], tk.cell[1]), ["✨", "⭐"], 4);
            Sound.tone({ f: 700, f2: 1400, d: 0.15, v: 0.06, type: "triangle", boss: true });
        };
        toks.forEach(tk => mvTap(tk.el, () => rescue(tk)));
        floatText("A black hole took your letters! Click each as it passes", false);
        Sound.tone({ f: 120, f2: 50, d: 0.7, v: 0.06, type: "sine", boss: true });
        mvRun(f, "orbit", {
            update(dt) {
                const z = libZone(), size = z.width / n, cx = z.left + z.width / 2, cy = z.top + z.height / 2, rx = z.width * 0.46, ry = z.height * 0.4;
                mvPut(hole, cx, cy, size * 1.6, 1, performance.now() / 12 % 360, 1);
                for (const tk of toks) {
                    if (tk.gone) continue;
                    tk.a += spin * dt; tk.rad -= fall * dt;
                    if (tk.rad <= 0.1) { finish(tk); lost++; floatText("The black hole swallowed " + tk.ch, false); Sound.tone({ f: 200, f2: 40, d: 0.3, v: 0.07, type: "sawtooth", boss: true }); continue; }
                    tk.x = cx + Math.cos(tk.a) * rx * tk.rad; tk.y = cy + Math.sin(tk.a) * ry * tk.rad;
                    mvPut(tk.el, tk.x, tk.y, Math.max(54, size * 0.9), 1, 0, 0.8 + 0.3 * Math.sin(tk.a));
                }
                if (toks.every(tk => tk.gone)) {
                    if (!lost) { floatText("Every letter rescued! The boss is stunned"); bossStun(1.5); }
                    return false;
                }
                return true;
            },
            clear() { hole.remove(); for (const tk of toks) tk.el.remove(); }
        });
    }

    // ---- Big Eraser: Eraser Chase. A giant eraser steps toward the square you're on and rubs its letter out: keep moving, or click it twice
    const ERASER_ART = `<svg viewBox="0 0 72 56" aria-hidden="true"><rect x="12" y="46" width="13" height="7" rx="3.5" fill="#2b2233"/><rect x="46" y="46" width="13" height="7" rx="3.5" fill="#2b2233"/>
        <rect x="3" y="6" width="66" height="42" rx="11" fill="#f4a6b8" stroke="#2b2233" stroke-width="3.5"/><path d="M45 6 H58 A11 11 0 0 1 69 17 V37 A11 11 0 0 1 58 48 H45 Z" fill="#4a7fd4" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M45 14 V40" stroke="#fff" stroke-width="2" opacity=".6"/><ellipse cx="20" cy="26" rx="6.2" ry="7.2" fill="#fff" stroke="#2b2233" stroke-width="2.6"/><ellipse cx="35" cy="26" rx="6.2" ry="7.2" fill="#fff" stroke="#2b2233" stroke-width="2.6"/>
        <circle cx="21.5" cy="27.5" r="3" fill="#2b2233"/><circle cx="33.5" cy="27.5" r="3" fill="#2b2233"/><path d="M11 15 L25 20 M44 15 L30 20" stroke="#2b2233" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M17 39 Q27 33 37 39" fill="none" stroke="#2b2233" stroke-width="3" stroke-linecap="round"/><path d="M8 12 Q14 9 20 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7"/></svg>`;
    function mvEraser(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, el = mvSprite("mv-eraser", ERASER_ART), taps = { n: 0 };
        const pace = armor ? 1.6 : big ? 3 : 2.3, rubFor = armor ? 1.1 : big ? 0.6 : 0.85;       // squares a second; seconds spent rubbing
        const mark = cell => {
            document.querySelectorAll(".cell.mv-rubbing").forEach(x => x.classList.remove("mv-rubbing"));
            if (cell) { const e = Game.cellEl(cell[0], cell[1]); if (e) e.classList.add("mv-rubbing"); }
        };
        const filled = list => list.filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
        let goal = null, phase = "walk", rub = 0, dizzy = 0, vx = 0, vy = 0, tick = 0, clock = 0, trail = 0;
        const z0 = libZone(), size0 = z0.width / n, side = Math.floor(Math.random() * 4);
        let px = side === 0 ? z0.left - size0 : side === 1 ? z0.right + size0 : z0.left + z0.width * Math.random();
        let py = side === 2 ? z0.top - size0 : side === 3 ? z0.bottom + size0 : z0.top + z0.height * Math.random();
        // it goes for the letters of the word you are on, else any letter, one of the two nearest to it
        const choose = () => {
            const word = currentMyEntry(), mine = word ? filled(Game.cellsOf(word)) : [], list = (mine.length ? mine : filled(scopeAll())).filter(c => !goal || c[0] !== goal[0] || c[1] !== goal[1]);
            list.sort((a, b) => { const A = mvCenter(a), B = mvCenter(b); return Math.hypot(A.x - px, A.y - py) - Math.hypot(B.x - px, B.y - py); });
            return list.length ? list[Math.floor(Math.random() * Math.min(2, list.length))] : null;
        };
        goal = choose();
        mvTap(el, e => {
            taps.n++;
            const z = libZone(), size = z.width / n, dx = px - e.clientX, dy = py - e.clientY, d = Math.hypot(dx, dy) || 1;
            if (taps.n >= 2) {
                bossLose(armor ? 2 : 3);
                floatText("You caught the eraser: the boss loses letters");
                Sound.tone({ f: 700, f2: 1400, d: 0.18, v: 0.06, type: "triangle", boss: true });
                mvPuff(el, ["✨", "🧽"], 4);
                mvStop("chase", true);
                return;
            }
            mark(null); goal = null; phase = "dizzy"; dizzy = 1.1; vx = dx / d * size * 10; vy = dy / d * size * 10;
            U.restart(el, "mv-wobble");
            mvPuff(el, ["✨", "🧽"], 3);
            Sound.tone({ f: 500, f2: 900, d: 0.1, v: 0.05, type: "triangle", boss: true });
        });
        mvRun(f, "chase", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n;
                if (!goal && phase === "walk") goal = choose();
                const c = goal ? mvCenter(goal) : mvCenter([g.row, g.col]);
                if (phase === "dizzy") {
                    dizzy -= dt;
                    const damp = Math.pow(0.04, dt); vx *= damp; vy *= damp;
                    if (dizzy <= 0) phase = "walk";
                } else if (phase === "walk") {
                    const dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy) || 1, want = Math.min(size * pace, d * 5), k = Math.min(1, dt * 8);
                    vx += (dx / d * want - vx) * k; vy += (dy / d * want - vy) * k;
                    if (goal && d < size * 0.18) { phase = "rub"; rub = rubFor; tick = 0; mark(goal); Sound.tone({ f: 330, f2: 260, d: 0.1, v: 0.04, type: "triangle", boss: true }); }
                } else {
                    vx = vy = 0;
                    rub -= dt; tick -= dt;
                    px = c.x + Math.sin(clock * 34) * size * 0.2; py = c.y + Math.sin(clock * 17) * size * 0.03;
                    if (tick <= 0) { tick = 0.09; Sound.tone({ f: 200 + Math.random() * 60, d: 0.05, v: 0.03, type: "sawtooth", boss: true }); mvPuff(Game.cellEl(goal[0], goal[1]), ["🧽"], 1); }
                    if (rub <= 0) {
                        if (g.letters[goal[0]][goal[1]] && libTakeable(goal)) {
                            bossWipe([[goal[0], goal[1], ""]]);
                            FX.shake(3, 160);
                            floatText("Rubbed out!", false);
                            Sound.tone({ f: 260, f2: 90, d: 0.22, v: 0.07, type: "sawtooth", boss: true });
                        }
                        mark(null); goal = null; phase = "walk";
                    }
                }
                if (phase !== "rub") { px += vx * dt; py += vy * dt; }
                const sp = Math.hypot(vx, vy), stretch = Math.min(0.3, sp / (size * 11));
                const hop = phase === "walk" && sp > size * 0.4 ? Math.abs(Math.sin(clock * 11)) * size * 0.1 : 0;
                const tilt = phase === "dizzy" ? Math.sin(clock * 14) * 12 : phase === "rub" ? Math.sin(clock * 34) * 7 : Math.max(-1, Math.min(1, vx / (size * 6))) * 12;
                mvPut(el, px, py - hop, size * 1.4 * (1 + stretch), 0.78 / ((1 + stretch) * (1 + stretch * 0.6)), tilt, phase === "rub" ? 1.04 : 1);
                if ((trail -= dt) <= 0 && phase === "walk" && sp > size * 0.8) { trail = 0.07; FX.burst({ x: px, y: py + size * 0.25, n: 2, colors: ["#f4a6b8", "#ffd7e0"], shape: "rect", speed: [10, 50], gravity: 220, life: [0.4, 0.7], size: [2.5, 4.5], spin: 12 }); }
            },
            clear() { el.remove(); mark(null); }
        });
    }

    // ---- Big Eraser: Eraser Rain. Erasers fall down two columns, three each, half a second apart, and rub out the top letter they land on
    function mvErasers(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, gap = (armor ? 2.8 : big ? 1.7 : 2.2) / (0.9 + k * 0.3), fall = armor ? 1 : big ? 0.62 : 0.8, lift = 0.5;
        const open = new Set(scopeAll().map(mvId));
        const rows = col => [...Array(n).keys()].filter(r => open.has(r + "," + col));
        const topRow = col => { const r = rows(col).find(r2 => g.letters[r2][col]); return r === undefined ? -1 : r; };
        const weight = col => rows(col).filter(r => libTakeable([r, col])).length;
        // two columns with something to lose, not side by side when it can be helped
        const live = [...Array(n).keys()].filter(c => weight(c) > 0).sort(() => Math.random() - 0.5);
        const pool = live.length ? live : [...Array(n).keys()].filter(c => rows(c).length).sort(() => Math.random() - 0.5);
        if (!pool.length) { f.me.erasers = 0; return; }
        const cols = [pool[0]];
        const second = pool.slice(1).find(c => Math.abs(c - pool[0]) > 1) !== undefined ? pool.slice(1).find(c => Math.abs(c - pool[0]) > 1) : pool[1];
        if (second !== undefined) cols.push(second);
        const drops = [];
        cols.forEach((col, j) => { for (let i = 0; i < 3; i++) drops.push({ col, at: 0.9 + i * gap + j * lift, state: "wait", t: 0, el: null, shade: null, rot: Math.random() * 40 - 20, spin: (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 70), hit: null, vy: 0, y: 0, x: 0 }); });
        const shown = mvSet();
        let clock = 0, said = false;
        Sound.tone({ f: 260, f2: 420, d: 0.35, v: 0.04, type: "triangle", boss: true });
        mvRun(f, "erasers", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, aim = mvSet();
                for (const d of drops) {
                    if (d.state === "wait" && clock >= d.at) {
                        d.el = mvSprite("mv-eraser mv-rain", ERASER_ART); d.shade = mvSprite("mv-drop", "<i></i>"); d.state = "fall"; d.t = 0;
                        Sound.tone({ f: 700, f2: 180, d: fall, v: 0.025, type: "sine", boss: true });
                    }
                    if (d.state === "wait" || d.state === "done") continue;
                    const tr = topRow(d.col), mid = rows(d.col), row = tr >= 0 ? tr : (mid[Math.floor(mid.length / 2)] || 0), c = mvCenter([row, d.col]);
                    d.x = c.x;
                    if (d.state === "fall") {
                        d.t += dt;
                        const p = Math.min(1, d.t / fall), e = p * p, y0 = z.top - size * 1.7, y1 = c.y - size * 0.1;
                        d.y = y0 + (y1 - y0) * e; d.rot += d.spin * dt * (1 - p);
                        mvPut(d.el, d.x, d.y, size * 1.25, 0.78, d.rot * (1 - p * 0.8), 0.8 + p * 0.25);
                        mvPut(d.shade, c.x, c.y + size * 0.08, size * (0.25 + 0.95 * p), 0.45, 0, 1); d.shade.style.opacity = String(0.15 + p * 0.65);
                        aim.add(mvId([row, d.col]));
                        if (p >= 1) {
                            d.state = "rub"; d.t = 0; d.hit = [row, d.col];
                            FX.shake(3, 140);
                            Sound.tone({ f: 150, f2: 70, d: 0.14, v: 0.06, type: "square", boss: true });
                        }
                    } else if (d.state === "rub") {
                        d.t += dt;
                        const cc = mvCenter(d.hit), s = Math.sin(d.t * 46) * size * 0.1;
                        d.y = cc.y - size * 0.1;
                        mvPut(d.el, cc.x + s, d.y, size * 1.25, 0.78, Math.sin(d.t * 46) * 7, 1.05);
                        mvPut(d.shade, cc.x, cc.y + size * 0.1, size * 1.1, 0.45, 0, 1);
                        aim.add(mvId(d.hit));
                        if (g.letters[d.hit[0]][d.hit[1]] && !libTakeable(d.hit)) d.state = "bounce";
                        else if (Math.random() < dt * 14) { mvPuff(Game.cellEl(d.hit[0], d.hit[1]), ["🧽"], 1); Sound.tone({ f: 200 + Math.random() * 70, d: 0.05, v: 0.03, type: "sawtooth", boss: true }); }
                        if (d.state === "rub" && d.t >= 0.4) {
                            if (g.letters[d.hit[0]][d.hit[1]] && libTakeable(d.hit)) {
                                bossWipe([[d.hit[0], d.hit[1], ""]]);
                                Sound.tone({ f: 260, f2: 90, d: 0.22, v: 0.07, type: "sawtooth", boss: true });
                                mvPuff(Game.cellEl(d.hit[0], d.hit[1]), ["🧽", "✨"], 4);
                            }
                            d.state = "leave"; d.t = 0; d.vy = -size * 3;
                        }
                    }
                    if (d.state === "bounce") {                      // the top letter is in a finished word: the eraser just bounces off
                        if (!said) { said = true; floatText("Safe: that word is finished", true); }
                        Sound.tone({ f: 500, f2: 900, d: 0.12, v: 0.05, type: "triangle", boss: true });
                        mvPuff(Game.cellEl(d.hit[0], d.hit[1]), ["✨"], 3);
                        d.state = "leave"; d.t = 0; d.vy = -size * 7;
                    }
                    if (d.state === "leave") {
                        d.t += dt; d.vy -= size * 14 * dt; d.y += d.vy * dt; d.rot += 220 * dt;
                        mvPut(d.el, d.x, d.y, size * 1.25, 0.78, d.rot, 1); d.el.style.opacity = String(Math.max(0, 1 - d.t / 0.55)); d.shade.style.opacity = "0";
                        if (d.t >= 0.55) { d.el.remove(); d.shade.remove(); d.state = "done"; }
                    }
                }
                mvSync(shown, aim, "mv-aimed");
                return !drops.every(d => d.state === "done");
            },
            clear() { for (const d of drops) { if (d.el) d.el.remove(); if (d.shade) d.shade.remove(); } mvSync(shown, mvSet(), "mv-aimed"); }
        });
    }

    // ---- Big Eraser: Red Underline. The red pen draws a line under three words; each underlined word loses its last letter every few seconds
    function mvUnderline(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, every = (armor ? 4 : big ? 2.4 : 3) / (0.9 + k * 0.25), count = armor ? 2 : big ? 4 : 3;
        const solved = e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const held = e => Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && libTakeable([r, c])).length;
        const pool = [...g.puzzle.across, ...g.puzzle.down].filter(e => !solved(e)).sort(() => Math.random() - 0.5).sort((a, b) => Math.min(3, held(b)) - Math.min(3, held(a)));
        const picked = [];
        for (const pass of [0, 1]) for (const e of pool) {
            if (picked.length >= count) break;
            const ids = Game.cellsOf(e).map(mvId);
            if (picked.some(p => p.e === e) || (pass === 0 && picked.some(p => p.ids.some(i => ids.includes(i))))) continue;
            picked.push({ e, ids });
        }
        if (!picked.length) { f.me.underline = 0; return; }
        const plate = mvSprite("mv-underdraw", '<svg aria-hidden="true"></svg>'), svg = plate.querySelector("svg");
        const lines = picked.map((p, i) => {
            const cells = Game.cellsOf(p.e), horiz = cells.length < 2 || cells[0][0] === cells[1][0];
            svg.insertAdjacentHTML("beforeend", '<g><path class="uo" pathLength="100" stroke-dashoffset="100"/><path class="ui" pathLength="100" stroke-dashoffset="100"/><path class="uh" pathLength="100" stroke-dashoffset="100"/></g>');
            const grp = svg.lastElementChild;
            return { e: p.e, cells, horiz, delay: 0.4 + i * 0.7, draw: 0, state: "draw", t: every, fade: 0, seed: Math.random() * 6, nib: mvSprite("mv-nib", NIB_ART), warned: false, g: grp, paths: [...grp.querySelectorAll("path")] };
        });
        const shown = mvSet(), smooth = x => x * x * (3 - 2 * x);
        let clock = 0, box = "", gone = 0;
        Sound.tone({ f: 330, f2: 220, d: 0.4, v: 0.04, type: "sawtooth", boss: true });
        // the marker's line under (or beside) a word: a hand-drawn wobble from the first square to the last
        const trace = (l, size, z) => {
            const a = mvCenter(l.cells[0]), b = mvCenter(l.cells[l.cells.length - 1]), m = l.cells.length * 5, pts = [];
            for (let i = 0; i <= m; i++) {
                const t = i / m, w = Math.sin(t * 9 + l.seed) * size * 0.022 + Math.sin(t * 23 + l.seed * 2) * size * 0.01;
                if (l.horiz) pts.push([a.x - size * 0.44 + (b.x - a.x + size * 0.88) * t - z.left, a.y + size * 0.43 + w - t * size * 0.03 - z.top]);
                else pts.push([a.x + size * 0.43 + w - t * size * 0.03 - z.left, a.y - size * 0.44 + (b.y - a.y + size * 0.88) * t - z.top]);
            }
            return pts;
        };
        const smoothPath = pts => { let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1); for (let i = 1; i < pts.length - 1; i++) d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`; return d + ` L${pts[pts.length - 1][0].toFixed(1)} ${pts[pts.length - 1][1].toFixed(1)}`; };
        const lastHeld = l => { for (let i = l.cells.length - 1; i >= 0; i--) { const [r, c] = l.cells[i]; if (g.letters[r][c] && libTakeable([r, c])) return l.cells[i]; } return null; };
        const finish = () => { if (lines.every(l => l.state === "gone")) { floatText("Underlined words saved!"); bossStun(1.5); return false; } return true; };
        mvRun(f, "underline", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, vb = Math.round(z.width) + " " + Math.round(z.height), aim = mvSet();
                mvBox(plate, z.left, z.top, z.width, z.height);
                if (vb !== box) { box = vb; svg.setAttribute("viewBox", "0 0 " + vb); }
                for (const l of lines) {
                    if (l.state === "gone") continue;
                    const pts = trace(l, size, z), d = smoothPath(pts);
                    for (const p of l.paths) p.setAttribute("d", d);
                    l.paths[0].setAttribute("stroke-width", (size * 0.2).toFixed(1)); l.paths[1].setAttribute("stroke-width", (size * 0.12).toFixed(1)); l.paths[2].setAttribute("stroke-width", (size * 0.035).toFixed(1));
                    if (l.state === "draw") {
                        const p = smooth(Math.max(0, Math.min(1, (clock - l.delay) / 0.8)));
                        l.draw = p;
                        for (const q of l.paths) q.setAttribute("stroke-dashoffset", (100 * (1 - p)).toFixed(2));
                        const at = pts[Math.min(pts.length - 1, Math.round(p * (pts.length - 1)))];
                        mvPut(l.nib, z.left + at[0] + size * 0.28, z.top + at[1] - size * 0.28, size * 0.9, 1, 38, 1);
                        l.nib.style.opacity = clock >= l.delay ? "1" : "0";
                        if (clock >= l.delay && Math.random() < dt * 20) Sound.tone({ f: 380 + Math.random() * 90, d: 0.04, v: 0.02, type: "sawtooth", boss: true });
                        if (p >= 1) { l.state = "live"; l.nib.style.opacity = "0"; l.t = every; Sound.tone({ f: 520, f2: 300, d: 0.14, v: 0.04, type: "triangle", boss: true }); }
                    } else if (l.state === "live") {
                        if (solved(l.e)) { l.state = "fade"; l.fade = 0; floatText("Underline gone", true); Sound.tone({ f: 600, f2: 1000, d: 0.16, v: 0.05, type: "triangle", boss: true }); continue; }
                        l.t -= dt;
                        const spot = lastHeld(l);
                        if (l.t < 0.8 && spot) { aim.add(mvId(spot)); if (!l.warned) { l.warned = true; l.g.classList.add("warn"); } }
                        if (l.t <= 0) {
                            l.t = every; l.warned = false; l.g.classList.remove("warn");
                            if (spot) {
                                bossWipe([[spot[0], spot[1], ""]]);
                                mvPuff(Game.cellEl(spot[0], spot[1]), ["❌", "🧽"], 3);
                                Sound.tone({ f: 240, f2: 110, d: 0.2, v: 0.06, type: "sawtooth", boss: true });
                                U.restart(l.g, "hit");
                            }
                        }
                    } else if (l.state === "fade") {
                        l.fade += dt;
                        const p = smooth(Math.min(1, l.fade / 0.6));
                        for (const q of l.paths) q.setAttribute("stroke-dashoffset", (-100 * p).toFixed(2));
                        if (l.fade >= 0.6) { l.state = "gone"; l.g.remove(); l.nib.remove(); }
                    }
                }
                mvSync(shown, aim, "mv-aimed");
                return finish();
            },
            clear() {
                mvSync(shown, mvSet(), "mv-aimed");
                plate.classList.add("out"); for (const l of lines) l.nib.remove();
                setTimeout(() => plate.remove(), 700);
            }
        });
    }
    const NIB_ART = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 37 L9 24 L16 31 Z" fill="#2b2233" stroke="#2b2233" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 24 L27 6 L34 13 L16 31 Z" fill="#d94a5a" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M27 6 L31 2 L38 9 L34 13 Z" fill="#fff4f4" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M12 26 L27 11" stroke="#ff9aa6" stroke-width="2.4" stroke-linecap="round"/></svg>`;

    // ---- Big Eraser: Fold Lines. Whole lines of the board fold shut; drag along each crease to flatten it
    function mvFold(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, safe = safeCells(), lines = [], order = [...Array(n).keys()].sort(() => Math.random() - 0.5);
        for (const i of order) {
            if (lines.length >= (armor ? 2 : 3)) break;
            const horiz = Math.random() < 0.5, cells = scopeAll().filter(([r, c]) => (horiz ? r : c) === i && !safe.has(mvId([r, c])));
            if (cells.length < 3 || lines.some(l => l.horiz === horiz && l.i === i)) continue;
            lines.push({ horiz, i, cells, lo: 2, hi: -1, el: mvSprite("mv-crease " + (horiz ? "h" : "v"), "<i></i><u></u>"), done: false });
        }
        if (!lines.length) { f.me.creases = 0; return; }
        f.creases = lines;
        f.folds = new Set(lines.flatMap(l => l.cells.map(mvId)));
        applyMe();
        const flatten = l => {
            l.done = true;
            for (const c of l.cells) if (!lines.some(o => !o.done && o.cells.some(x => mvId(x) === mvId(c)))) f.folds.delete(mvId(c));
            l.el.classList.add("flat");
            Sound.tone({ f: 380, f2: 760, d: 0.16, v: 0.06, type: "triangle", boss: true });
            for (const c of l.cells.slice(0, 3)) mvPuff(Game.cellEl(c[0], c[1]), ["✨"], 2);
            applyMe();
            floatText("Flattened!");
            if (lines.every(o => o.done)) { bossStun(2); mvStop("creases", true); }
        };
        const iron = l => {
            const u = l.el.querySelector("u"), a = Math.max(0, l.lo), len = Math.max(0, Math.min(1, l.hi) - a) * 100;
            if (l.horiz) { u.style.left = a * 100 + "%"; u.style.width = len + "%"; } else { u.style.top = a * 100 + "%"; u.style.height = len + "%"; }
        };
        for (const l of lines) mvDrag(l.el, {
            start: () => { if (l.done) return false; l.lo = 2; l.hi = -1; iron(l); l.el.classList.add("press"); },
            move: (x, y) => { const z = libZone(), t = l.horiz ? (x - z.left) / z.width : (y - z.top) / z.height; l.lo = Math.min(l.lo, t); l.hi = Math.max(l.hi, t); iron(l); },
            end: () => {
                l.el.classList.remove("press");
                if (!l.done && l.hi - l.lo >= 0.72) flatten(l);
                else if (!l.done) { l.lo = 2; l.hi = -1; iron(l); floatText("Drag along the whole crease", false); }
            }
        });
        mvRun(f, "creases", {
            update() {
                const z = libZone(), size = z.width / n;
                for (const l of lines) {
                    const c = mvCenter(l.horiz ? [l.i, 0] : [0, l.i]);
                    if (l.horiz) mvBox(l.el, z.left - 6, c.y - 22, z.width + 12, 44); else mvBox(l.el, c.x - 22, z.top - 6, 44, z.height + 12);
                }
                return true;
            },
            clear() { for (const l of lines) l.el.remove(); f.folds = null; f.creases = null; applyMe(); }
        });
    }

    // ---- Big Eraser: Blotting Paper. Ink creeps out from the middle; drag the blotting paper over it
    const BLOTTER_ART = `<svg viewBox="0 0 64 80" aria-hidden="true"><rect x="6" y="6" width="52" height="68" rx="8" fill="#f6f1e4" stroke="#2b2233" stroke-width="3.5"/><rect x="6" y="6" width="52" height="16" rx="8" fill="#d95f6e" stroke="#2b2233" stroke-width="3.5"/>
        <path d="M16 36 H48 M16 46 H44 M16 56 H48" stroke="#c9c0a8" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="64" r="5" fill="#2b2233" opacity=".35"/></svg>`;
    function mvBlot(f, armor, big) {
        const n = Game.state.puzzle.size, cells = scopeAll(), mid = (n - 1) / 2, ink = new Set([""]), shown = new Set([""]);
        ink.clear(); shown.clear();
        const first = cells.slice().sort((a, b) => Math.hypot(a[0] - mid, a[1] - mid) - Math.hypot(b[0] - mid, b[1] - mid))[0];
        const stain = s => {
            ink.add(s);
            const [r, c] = s.split(",").map(Number);
            if (Game.state.letters[r][c] && libTakeable([r, c])) { bossWipe([[r, c, ""]]); Sound.tone({ f: 150, f2: 80, d: 0.18, v: 0.05, type: "sine", boss: true }); }
        };
        stain(mvId(first));
        f.inked = ink;
        const max = Math.ceil(cells.length * (armor ? 0.3 : big ? 0.55 : 0.42)), el = mvSprite("mv-blotter", BLOTTER_ART);
        let grow = 0.7, held = false, bx = null, by = null, soaked = 0;
        mvDrag(el, { start: () => { held = true; el.classList.add("held"); }, move: (x, y) => { bx = x; by = y; }, end: () => { held = false; el.classList.remove("held"); } });
        Sound.tone({ f: 120, f2: 70, d: 0.5, v: 0.06, type: "sine", boss: true });
        mvRun(f, "blotter", {
            update(dt) {
                const z = libZone(), size = z.width / n;
                if (bx === null) { bx = z.left + z.width / 2; by = Math.min(innerHeight - size * 0.9, z.bottom + size * 0.75); }
                mvPut(el, bx, by, size * 1.35, 1.25, held ? -6 : 0, held ? 1.08 : 1);
                if ((grow -= dt) <= 0 && ink.size < max) {
                    grow = armor ? 1.4 : big ? 0.7 : 1;
                    const edge = [...ink].map(s => s.split(",").map(Number)).flatMap(([r, c]) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]).filter(([r, c]) => r >= 0 && c >= 0 && r < n && c < n && cells.some(x => x[0] === r && x[1] === c) && !ink.has(mvId([r, c])));
                    if (edge.length) stain(mvId(U.pick(edge)));
                }
                for (const s of [...ink]) {
                    const [r, c] = s.split(",").map(Number), p = mvCenter([r, c]);
                    if (Math.hypot(p.x - bx, p.y - by) < size * 0.95) { ink.delete(s); soaked++; mvPuff(Game.cellEl(r, c), ["💧"], 2); }
                }
                for (const s of new Set([...ink, ...shown])) {
                    const cl = mvCell(s);
                    if (!cl) continue;
                    if (ink.has(s)) { if (!shown.has(s)) { cl.classList.add("mv-ink"); shown.add(s); } } else { cl.classList.remove("mv-ink"); shown.delete(s); }
                }
                if (!ink.size) { floatText("Soaked it all up!"); bossStun(2); Sound.tone({ f: 500, f2: 1000, d: 0.2, v: 0.06, type: "triangle", boss: true }); return false; }
                return true;
            },
            clear() { el.remove(); f.inked = null; for (const s of shown) { const cl = mvCell(s); if (cl) cl.classList.remove("mv-ink"); } }
        });
    }

    // ---- Big Eraser: Marker Circles. The marker circles two words and locks them; scribble each circle out
    const CIRCLE_ART = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 52 C4 20 30 6 52 5 C80 4 98 24 95 52 C92 80 70 96 44 94 C18 92 2 74 5 48 C8 24 28 12 50 12" fill="none" stroke="#2b2233" stroke-width="3.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        <path d="M6 52 C4 20 30 6 52 5 C80 4 98 24 95 52 C92 80 70 96 44 94 C18 92 2 74 5 48 C8 24 28 12 50 12" fill="none" stroke="#d94a5a" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".85"/></svg>`;
    function mvCircles(f, armor, big) {
        const g = Game.state, words = [...g.puzzle.across, ...g.puzzle.down].filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c))).sort(() => Math.random() - 0.5).slice(0, armor ? 1 : 2);
        if (!words.length) { f.me.circles = 0; return; }
        const rings = words.map(e => ({ cells: Game.cellsOf(e), el: mvSprite("mv-circle", CIRCLE_ART), rub: 0, need: 300, last: null, gone: false }));
        f.circled = new Set(rings.flatMap(r => r.cells.map(mvId)));
        Sound.tone({ f: 330, f2: 220, d: 0.4, v: 0.05, type: "sawtooth", boss: true });
        for (const r of rings) {
            mvDrag(r.el, {
                start: e => { r.last = [e.clientX, e.clientY]; },
                move: (x, y) => {
                    if (r.gone || !r.last || !f.circled) return;
                    r.rub += Math.hypot(x - r.last[0], y - r.last[1]); r.last = [x, y];
                    r.el.style.opacity = String(Math.max(0.15, 1 - r.rub / r.need));
                    if (r.rub >= r.need) {
                        r.gone = true;
                        for (const c of r.cells) f.circled.delete(mvId(c));
                        r.el.classList.add("rubbed");
                        Sound.tone({ f: 600, f2: 900, d: 0.15, v: 0.05, type: "triangle", boss: true });
                        floatText("Scribbled out!");
                        if (rings.every(q => q.gone)) { bossStun(1.5); mvStop("circles", true); }
                    } else if (Math.random() < 0.25) Sound.tone({ f: 220 + Math.random() * 80, d: 0.04, v: 0.025, type: "sawtooth", boss: true });
                },
                end: () => { r.last = null; }
            });
        }
        mvRun(f, "circles", {
            update() {
                const z = libZone(), size = z.width / g.puzzle.size;
                for (const r of rings) {
                    const a = mvCenter(r.cells[0]), b = mvCenter(r.cells[r.cells.length - 1]), pad = size * 0.55;
                    const x0 = Math.min(a.x, b.x) - pad, y0 = Math.min(a.y, b.y) - pad, w = Math.abs(a.x - b.x) + pad * 2, h = Math.abs(a.y - b.y) + pad * 2;
                    mvBox(r.el, x0, y0, w, h);
                    r.need = (w + h) * 2.6;
                }
                return true;
            },
            clear() { for (const r of rings) r.el.remove(); f.circled = null; }
        });
    }

    // ---- Big Eraser: Appeal. The red pen marks four right letters, each with a fuse: click a mark to appeal before it burns out
    function mvAppeal(f, armor, big) {
        const g = Game.state, right = scopeAll().filter(([r, c]) => g.letters[r][c] && g.letters[r][c] === g.puzzle.solution[r][c] && libTakeable([r, c])).sort(() => Math.random() - 0.5).slice(0, armor ? 2 : 4);
        if (!right.length) { floatText("The red pen has nothing to mark", true); f.me.appeal = 0; return; }
        const marks = right.map((cell, i) => ({ cell, el: mvSprite("mv-appeal", '<b>✕</b>'), left: (armor ? 5 : big ? 3.2 : 3.8) + i * 0.45, total: 0, state: "live" }));
        for (const m of marks) m.total = m.left;
        Sound.tone({ f: 800, f2: 400, d: 0.3, v: 0.05, type: "square", boss: true });
        for (const m of marks) mvTap(m.el, () => {
            if (m.state !== "live") return;
            m.state = "ok"; m.el.classList.add("ok"); m.el.firstChild.textContent = "✓";
            Sound.tone({ f: 700, f2: 1100, d: 0.12, v: 0.05, type: "triangle", boss: true });
            setTimeout(() => m.el.remove(), 500);
            if (marks.every(q => q.state === "ok")) { bossStun(2); floatText("Appeal granted! The boss is stunned"); }
        });
        mvRun(f, "appeal", {
            update(dt) {
                const z = libZone(), size = z.width / g.puzzle.size;
                let live = 0;
                for (const m of marks) {
                    const p = mvCenter(m.cell);
                    if (m.state === "live") {
                        live++;
                        m.left -= dt;
                        m.el.style.setProperty("--p", String(Math.max(0, m.left / m.total)));
                        if (m.left <= 0) {
                            m.state = "burnt"; m.el.classList.add("burnt");
                            if (libTakeable(m.cell)) { bossWipe([[m.cell[0], m.cell[1], ""]]); mvPuff(Game.cellEl(m.cell[0], m.cell[1]), ["❌"], 4); }
                            Sound.tone({ f: 300, f2: 120, d: 0.2, v: 0.06, type: "sawtooth", boss: true });
                            setTimeout(() => m.el.remove(), 500);
                        }
                    }
                    mvPut(m.el, p.x + size * 0.28, p.y - size * 0.28, size * 0.62);
                }
                return marks.some(m => m.state === "live");
            },
            clear() { for (const m of marks) m.el.remove(); }
        });
    }


    // ---- helpers the moves share
    const mvSet = () => { const s = new Set([""]); s.clear(); return s; };
    function mvSync(shown, now, cls) {            // put a class on exactly the squares in `now`
        for (const s of new Set([...now, ...shown])) {
            const cl = mvCell(s);
            if (!cl) continue;
            if (now.has(s)) { if (!shown.has(s)) { cl.classList.add(cls); shown.add(s); } } else { cl.classList.remove(cls); shown.delete(s); }
        }
    }
    const mvNear = (id, n) => { const [r, c] = id.split(",").map(Number); return [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(mvId); };
    const mvTyped = (row, col, letter, right) => { for (const a of mv.acts.values()) if (a.typed) a.typed(row, col, letter, right); };
    // a click on a square of the board, before the board hears it
    function mvBoardTap(fn) {
        const board = document.getElementById("board"), h = e => { const cell = libCellAt(e.clientX, e.clientY); if (cell && fn(cell, e)) { e.preventDefault(); e.stopPropagation(); } };
        board.addEventListener("pointerdown", h, true);
        return () => board.removeEventListener("pointerdown", h, true);
    }
    // swap two letters of the board and mark both as changed by the boss
    function mvSwap(a, b) {
        const g = Game.state, before = g.letters.map(r => [...r]);
        Game.setLetters([[a[0], a[1], g.letters[b[0]][b[1]]], [b[0], b[1], g.letters[a[0]][a[1]]]]);
        Game.markBossChanges(before);
    }
    const mvLetterCells = () => scopeAll().filter(([r, c]) => libTakeable([r, c]));

    // ---------------------------------------------------------------- Queen Thistle
    //   Thorn Hedge    a hedge spreads from one square at a time (click each thorn to prune it)
    //   Petal Storm    petals bury the clue list (brush them off with the pointer)
    //   Aphid Swarm    aphids eat the letters they sit on (type a letter on an aphid's square to squash it)
    //   Creeping Vine  a vine crawls over the board locking squares (click its head)
    //   Weed Wrap      weeds grow over each ability (drag each one off)
    function mvHedge(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, all = scopeAll().map(mvId), hedge = mvSet(), shown = mvSet(), max = armor ? 6 : big ? 13 : 9;
        const empty = scopeAll().filter(([r, c]) => !g.letters[r][c]).map(mvId);
        hedge.add(U.pick(empty.length ? empty : all));
        f.hedge = hedge;
        let grow = 0.9;
        const off = mvBoardTap(cell => {
            if (!hedge.has(mvId(cell))) return false;
            hedge.delete(mvId(cell));
            mvPuff(Game.cellEl(cell[0], cell[1]), ["🍂", "✂️"], 4);
            Sound.tone({ f: 900, f2: 500, d: 0.08, v: 0.05, type: "triangle", boss: true });
            if (!hedge.size) { floatText("Pruned it all!"); bossStun(1.5); }
            return true;
        });
        Sound.tone({ f: 120, f2: 200, d: 0.5, v: 0.06, type: "sawtooth", boss: true });
        mvRun(f, "hedge", {
            update(dt) {
                if ((grow -= dt) <= 0 && hedge.size < max) {
                    grow = armor ? 1.7 : big ? 0.7 : 1.05;
                    const next = [...hedge].flatMap(s => mvNear(s, n)).filter(s => !hedge.has(s) && all.includes(s));
                    if (next.length) {
                        const s = U.pick(next), [r, c] = s.split(",").map(Number);
                        hedge.add(s);
                        if (g.letters[r][c] && libTakeable([r, c])) { bossWipe([[r, c, ""]]); Sound.tone({ f: 170, f2: 110, d: 0.16, v: 0.05, type: "sawtooth", boss: true }); }
                        mvPuff(mvCell(s), ["🌿"], 2);
                    }
                }
                mvSync(shown, hedge, "mv-hedge");
                return hedge.size > 0;
            },
            clear() { off(); f.hedge = null; mvSync(shown, mvSet(), "mv-hedge"); }
        });
    }
    const PETAL_ART = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 C32 8 36 24 20 37 C4 24 8 8 20 3 Z" fill="#f7a1c4" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M20 9 C20 18 20 26 20 33" stroke="#e0679a" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
    const FAN_ART = `<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M30 76 V40" stroke="#2b2233" stroke-width="9" stroke-linecap="round"/><path d="M30 76 V40" stroke="#b07a3e" stroke-width="5" stroke-linecap="round"/>
        <g stroke="#2b2233" stroke-width="2.6" stroke-linejoin="round" fill="#4aa84e"><path d="M30 42 C12 36 6 18 14 6 C24 14 30 28 30 42Z" transform="rotate(-34 30 42)"/><path d="M30 42 C12 36 6 18 14 6 C24 14 30 28 30 42Z" transform="rotate(-6 30 42)"/><path d="M30 42 C12 36 6 18 14 6 C24 14 30 28 30 42Z" transform="rotate(24 30 42)" fill="#6cc552"/><path d="M30 42 C12 36 6 18 14 6 C24 14 30 28 30 42Z" transform="rotate(54 30 42)" fill="#3f9a45"/></g></svg>`;
    function mvBrush(f, armor, big) {
        const hosts = [document.querySelector(".clues"), document.getElementById("clue-bar")].filter(Boolean);
        if (!hosts.length) { f.me.brush = 0; return; }
        const smooth = k => k * k * (3 - 2 * k), total = armor ? 12 : big ? 22 : 16;
        const petals = Array.from({ length: total }, (_, i) => ({
            host: hosts.length > 1 && i % 4 === 3 ? hosts[1] : hosts[0], el: mvSprite("mv-petal", PETAL_ART), x: 0.06 + Math.random() * 0.88, y: 0.08 + Math.random() * 0.84,
            px: 0, py: 0, rot: Math.random() * 360, ph: Math.random() * 6.28, arrive: -i * 0.07 - Math.random() * 0.3, gone: false, vx: 0, vy: 0, age: 0, spin: 0
        }));
        const fan = mvSprite("mv-fan", FAN_ART);
        fan.style.opacity = "0";
        hosts.forEach(h => h.classList.add("mv-buried"));
        Sound.tone({ f: 600, f2: 300, d: 0.5, v: 0.04, type: "sine", boss: true });
        let clock = 0, lx = null, ly = null, lt = 0, pvx = 0, pvy = 0, tilt = 0;
        mvRun(f, "brush", {
            onMove(x, y) {
                const now = performance.now();
                if (lx !== null && now > lt) { pvx = Math.max(-900, Math.min(900, (x - lx) / ((now - lt) / 1000))); pvy = Math.max(-900, Math.min(900, (y - ly) / ((now - lt) / 1000))); }
                lx = x; ly = y; lt = now;
                for (const p of petals) if (!p.gone && p.arrive >= 1 && Math.hypot(p.px - x, p.py - y) < 46) {
                    p.gone = true;
                    p.vx = pvx * 0.7 + (p.px - x) * 4 + (Math.random() - 0.5) * 120; p.vy = pvy * 0.7 - 70 - Math.random() * 90; p.spin = (Math.random() - 0.5) * 700;
                    Sound.tone({ f: 1100 + Math.random() * 500, d: 0.05, v: 0.025, type: "sine", boss: true });
                }
            },
            update(dt) {
                clock += dt;
                fan.style.opacity = lx === null ? "0" : "1";
                tilt += (Math.max(-1, Math.min(1, pvx / 700)) * 24 - tilt) * Math.min(1, dt * 8);
                pvx *= Math.pow(0.05, dt); pvy *= Math.pow(0.05, dt);
                if (lx !== null) mvPut(fan, mv.ptr.x + 6, mv.ptr.y - 8, 54, 1.33, tilt, 1);
                for (const p of petals) {
                    if (!p.gone) {
                        p.arrive = Math.min(1, p.arrive + dt * 1.4);
                        const r = p.host.getBoundingClientRect(), k = Math.max(0, p.arrive), e = smooth(k);
                        p.px = r.left + p.x * r.width + Math.sin(clock * 1.7 + p.ph) * 5;
                        p.py = r.top + p.y * r.height - (1 - e) * 150 + Math.sin(clock * 2.3 + p.ph) * 2.5;
                        p.el.style.opacity = String(Math.min(1, k * 2.2));
                        mvPut(p.el, p.px, p.py, 46, 1, p.rot + Math.sin(clock * 2 + p.ph) * 16, 1);
                    } else {
                        p.age += dt;
                        p.vx *= Math.pow(0.35, dt); p.vy += 260 * dt; p.vy *= Math.pow(0.5, dt);
                        p.px += (p.vx + Math.sin(p.age * 9 + p.ph) * 40) * dt; p.py += p.vy * dt; p.rot += p.spin * dt; p.spin *= Math.pow(0.4, dt);
                        p.el.style.opacity = String(Math.max(0, 1 - p.age / 1.1));
                        mvPut(p.el, p.px, p.py, 46, 1, p.rot, 1);
                    }
                }
                if (petals.every(p => p.gone && p.age > 1.1)) { floatText("Brushed clean!"); return false; }
                return true;
            },
            expire() {
                const left = petals.filter(p => !p.gone).length, g = Game.state;
                if (!left) return;
                const list = scopeAll().filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
                const take = Math.min(list.length, Math.ceil(left / 5 * (0.8 + ((f.th && f.th.k) || 0) * 0.7)) + (big ? 1 : 0));
                if (!take) return;
                const picks = some(list, take);
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), ["🌸"], 4);
                Sound.tone({ f: 380, f2: 140, d: 0.4, v: 0.05, type: "triangle", boss: true });
                floatText("The petals smother your letters");
            },
            clear() { for (const p of petals) p.el.remove(); fan.remove(); hosts.forEach(h => h.classList.remove("mv-buried")); }
        });
    }
    const APHID_ART = `<svg viewBox="0 0 70 52" aria-hidden="true"><g class="al a" fill="none" stroke="#2b2233" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M44 33 L50 41 L48 50"/><path d="M27 34 L24 42 L27 50"/><path d="M36 34 L41 42 L39 50"/></g><g class="al b" fill="none" stroke="#2b2233" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M40 33 L45 42 L43 50"/><path d="M31 34 L29 42 L32 50"/><path d="M22 32 L18 40 L20 48"/></g>
        <g class="aw"><path d="M44 16 C38 -4 14 -9 4 -4 C12 6 28 14 44 18Z" fill="#fff" fill-opacity=".62" stroke="#2b2233" stroke-width="2" stroke-linejoin="round"/><path d="M42 15 C32 6 20 2 10 -2 M40 16 C30 10 20 8 12 6" fill="none" stroke="#2b2233" stroke-width="1.2" opacity=".55"/></g>
        <path d="M16 20 L12 9 M23 17 L22 6" stroke="#2b2233" stroke-width="5.4" stroke-linecap="round"/><path d="M16 20 L12 9 M23 17 L22 6" stroke="#6aba46" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M5 33 C1 20 12 12 27 13 C41 14 52 20 54 31 C54 42 43 46 30 46 C17 46 8 42 5 33Z" fill="#8fdc57" stroke="#2b2233" stroke-width="3.4" stroke-linejoin="round"/><path d="M5 33 L-1 37 L8 38Z" fill="#6aba46" stroke="#2b2233" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M14 18 C11 26 11 35 14 43 M22 15 C19 25 19 36 22 45 M31 14 C29 25 29 36 31 46 M40 16 C39 26 39 37 40 45" fill="none" stroke="#4aa84e" stroke-width="1.8" opacity=".65"/><path d="M8 38 C20 47 40 47 52 36" fill="none" stroke="#5aa83f" stroke-width="3" stroke-linecap="round" opacity=".7"/>
        <path d="M13 19 C22 13 36 13 46 20" fill="none" stroke="#e2ffc2" stroke-width="3.4" stroke-linecap="round" opacity=".85"/><circle cx="20" cy="22" r="1.6" fill="#fff" opacity=".9"/>
        <circle cx="55" cy="26" r="10.5" fill="#8fdc57" stroke="#2b2233" stroke-width="3.4"/><path d="M58 35 L63 44" stroke="#2b2233" stroke-width="3" stroke-linecap="round"/><circle cx="59" cy="23" r="4.6" fill="#7a1d2e" stroke="#2b2233" stroke-width="2"/><circle cx="60.4" cy="21.6" r="1.5" fill="#fff"/>
        <path d="M57 16 C59 8 64 4 66 -1 M52 16 C52 9 55 4 53 -2" fill="none" stroke="#2b2233" stroke-width="2.2" stroke-linecap="round"/><circle cx="66" cy="-1" r="1.8" fill="#2b2233"/><circle cx="53" cy="-2" r="1.8" fill="#2b2233"/></svg>`;
    // Aphid Swarm: one aphid lands on a letter and eats it; every few seconds each aphid hatches another onto a square no other aphid holds.
    // Type on an aphid's square to squash it
    function mvAphids(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, cap = armor ? 7 : big ? 12 : 9, split = (armor ? 4.8 : big ? 3.1 : 3.9) / (0.9 + k * 0.4), eat = armor ? 3.6 : big ? 2.2 : 3;
        const nib = mvSet(), shown = mvSet(), bugs = [];
        // a square no other aphid holds or is flying to, with a letter on it first and near `near` when there is one
        const spot = (near, self) => {
            const taken = new Set(bugs.filter(b => !b.dead && b !== self).map(b => mvId(b.at))), all = scopeAll().filter(c => !taken.has(mvId(c)));
            let list = all.filter(c => g.letters[c[0]][c[1]] && libTakeable(c));
            if (near) {
                const close = list.filter(c => Math.abs(c[0] - near[0]) + Math.abs(c[1] - near[1]) <= 3);
                if (close.length) list = close;
                else { const any = all.filter(c => Math.abs(c[0] - near[0]) + Math.abs(c[1] - near[1]) <= 3); if (any.length && !list.length) list = any; }
            }
            const pool = list.length ? list : all;
            return pool.length ? U.pick(pool) : null;
        };
        const hatch = from => {
            const at = spot(from ? from.at : null, null);
            if (!at) return null;
            const b = { el: mvSprite("mv-aphid", APHID_ART), at, t: 1.1 + Math.random() * 0.6, px: from ? from.px : 0, py: from ? from.py : 0, vx: 0, vy: 0, ready: !!from, dead: false, face: from ? from.face : 1, ph: Math.random() * 6, fly: true, walk: false, born: 0 };
            b.el.classList.add("fly");
            bugs.push(b);
            return b;
        };
        hatch(null);
        let clock = 0, spawn = split + 0.9, said = false;
        Sound.tone({ f: 500, f2: 800, d: 0.3, v: 0.04, type: "triangle", boss: true });
        const squash = b => {
            b.dead = true; b.el.classList.add("squashed"); setTimeout(() => b.el.remove(), 450);
            mvPuff(Game.cellEl(b.at[0], b.at[1]), ["💥", "🍃"], 3);
            Sound.tone({ f: 300, f2: 120, d: 0.12, v: 0.06, type: "square", boss: true });
        };
        mvRun(f, "aphids", {
            typed(row, col) {
                for (const b of bugs) if (!b.dead && b.at[0] === row && b.at[1] === col) squash(b);
                if (bugs.every(q => q.dead)) { floatText("Squashed them all!"); bossStun(2); mvStop("aphids", true); }
            },
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n;
                nib.clear();
                if ((spawn -= dt) <= 0) {
                    spawn = split;
                    const alive = bugs.filter(b => !b.dead);
                    let room = cap - alive.length, any = false;
                    for (const p of alive) { if (room <= 0) break; if (hatch(p)) { room--; any = true; } }
                    if (any) { if (!said) { said = true; floatText("They multiply: squash them fast", false); } Sound.tone({ f: 600, f2: 900, d: 0.14, v: 0.04, type: "triangle", boss: true }); }
                }
                for (const b of bugs) {
                    if (b.dead) continue;
                    const c = mvCenter(b.at);
                    if (!b.ready) { b.px = c.x + (Math.random() < 0.5 ? -1 : 1) * size * 1.3; b.py = c.y - size * 1.3; b.ready = true; }
                    b.born += dt;
                    const dx = c.x + size * 0.1 - b.px, dy = c.y + size * 0.12 - b.py, d = Math.hypot(dx, dy) || 1, want = Math.min(size * 2.8, d * 6), kk = Math.min(1, dt * 7);
                    b.vx += (dx / d * want - b.vx) * kk; b.vy += (dy / d * want - b.vy) * kk;
                    b.px += b.vx * dt; b.py += b.vy * dt;
                    const sp = Math.hypot(b.vx, b.vy), moving = sp > size * 0.35, eating = !moving && b.t < 0.6, flying = d > size * 0.5;
                    if (flying !== b.fly) { b.fly = flying; b.el.classList.toggle("fly", flying); }
                    const walkNow = moving && !flying;
                    if (walkNow !== b.walk) { b.walk = walkNow; b.el.classList.toggle("walk", walkNow); }
                    if (Math.abs(b.vx) > size * 0.3) b.face = b.vx > 0 ? 1 : -1;
                    const bob = flying ? Math.sin(clock * 22 + b.ph) * size * 0.05 : moving ? Math.abs(Math.sin(clock * 16 + b.ph)) * size * 0.05 : eating ? Math.sin(clock * 30) * size * 0.02 : 0;
                    b.el.querySelector("svg").style.setProperty("scale", b.face < 0 ? "-1 1" : "1 1");
                    mvPut(b.el, b.px, b.py - bob, size * 0.86, 0.74, Math.max(-1, Math.min(1, b.vy / (size * 4))) * 14 * b.face, Math.min(1, b.born / 0.3) * (eating ? 1.08 : 1));
                    if (eating) nib.add(mvId(b.at));
                    if ((b.t -= dt) <= 0) {
                        b.t = eat;
                        if (g.letters[b.at[0]][b.at[1]] && libTakeable(b.at)) { bossWipe([[b.at[0], b.at[1], ""]]); mvPuff(Game.cellEl(b.at[0], b.at[1]), ["🐛"], 3); Sound.tone({ f: 700, f2: 400, d: 0.05, v: 0.04, type: "square", boss: true }); }
                        b.at = spot(b.at, b) || b.at;
                    }
                }
                mvSync(shown, nib, "mv-nibble");
                return true;
            },
            clear() {
                const gone = bugs.filter(b => !b.dead);
                for (const b of gone) b.el.classList.add("leave");
                setTimeout(() => { for (const b of bugs) b.el.remove(); }, 520);
                mvSync(shown, mvSet(), "mv-nibble");
            }
        });
    }
    // ---- Queen Thistle: Rose Trellis. A braided vine grows along a row or column and sets a rose on every square; each bud opens
    // after a few seconds and takes its letter. A bud on a letter that is part of a finished word wilts instead; an open rose can be plucked
    const ROSE_ART = (() => {
        const petal = (a, s, fill, line, hi) => `<g transform="rotate(${a} 50 50) translate(50 50) scale(${s}) translate(-50 -50)"><path d="M50 52 C25 42 27 5 50 4 C73 5 75 42 50 52Z" fill="${fill}" stroke="${line}" stroke-width="${(3.4 / s).toFixed(1)}" stroke-linejoin="round"/><path d="M50 15 C42 22 40 33 45 44" fill="none" stroke="${hi}" stroke-width="${(2.6 / s).toFixed(1)}" stroke-linecap="round" opacity=".75"/></g>`;
        const sepal = a => `<path transform="rotate(${a} 50 50)" d="M50 50 C40 64 35 78 47 92 C50 82 54 82 53 92 C66 78 60 64 50 50Z" fill="#3f9a45" stroke="#17381d" stroke-width="2.6" stroke-linejoin="round"/>`;
        const ring = (fn, cnt, off) => Array.from({ length: cnt }, (_, i) => fn(off + i * 360 / cnt)).join("");
        return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="rs">${ring(sepal, 5, 36)}</g><g class="ro">${ring(a => petal(a, 1, "#d93a5a", "#4a0b1c", "#ff8fa3"), 5, 0)}</g><g class="rm">${ring(a => petal(a, 0.7, "#ee5878", "#4a0b1c", "#ffb0be"), 5, 36)}</g><g class="rc"><path d="M50 50 m-10 0 a10 10 0 1 1 10 10 a6.5 6.5 0 1 1 -6.5 -6.5 a3.4 3.4 0 1 1 3.4 3.4" fill="#c42f50" stroke="#6e1230" stroke-width="2.8" stroke-linecap="round"/><circle cx="46" cy="44" r="2" fill="#ffd0da" opacity=".8"/></g></svg>`;
    })();
    function mvTrellis(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, wait = (armor ? 7.5 : big ? 4.6 : 6) / (0.92 + k * 0.2), TAU = Math.PI * 2;
        const open = new Set(scopeAll().map(mvId));
        // the row or column with the most letters to lose (one of the best three)
        const options = [];
        for (let i = 0; i < n; i++) for (const horiz of [true, false]) {
            const cells = [...Array(n).keys()].map(j => horiz ? [i, j] : [j, i]).filter(c => open.has(mvId(c)));
            if (cells.length >= 3) options.push({ horiz, cells, w: cells.filter(c => libTakeable(c)).length + Math.random() * 1.5 });
        }
        options.sort((a, b) => b.w - a.w);
        const line = options[Math.floor(Math.random() * Math.min(3, options.length))];
        if (!line) { f.me.trellis = 0; return; }
        const horiz = line.horiz;
        const roses = line.cells.map((cell, j) => ({ cell, id: mvId(cell), j, side: j % 2 ? 1 : -1, tilt: (Math.random() - 0.5) * 36, el: null, state: "hidden", age: 0, b: 0, pop: 0, t: 0, u: 0 }));
        const plate = mvSprite("mv-trellis", '<svg aria-hidden="true"></svg>'), svg = plate.querySelector("svg"), head = mvSprite("mv-vinehead mv-trellishead", VINE_HEAD_ART);
        for (const r of roses) { r.el = mvSprite("mv-rose", ROSE_ART); r.el.style.opacity = "0"; }
        const locked = mvSet(), shown = mvSet();
        f.roses = locked;
        let clock = 0, box = "", plucked = false, said = false, sd = 1 + Math.floor(Math.random() * 1e6);
        const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
        const smooth = x => x * x * (3 - 2 * x), back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
        const geo = { size: 0, pad: 0, half: 0, w: 0, h: 0, L: 0, cx: 0, cy: 0 };
        const pt = (u, v) => horiz ? [u + geo.pad, v + geo.half] : [v + geo.half, u + geo.pad];
        // every piece of the vine, drawn once for the board's current size; it is uncovered as the front passes
        const build = (size, z) => {
            sd = 7919;
            const L = z.width, amp = size * 0.17, lam = size * 2.4, step = size * 0.09, seg = lam / 2, out = [];
            const va = u => amp * Math.sin(u / lam * TAU), P = (u, v) => pt(u, v).map(x => x.toFixed(1)).join(" ");
            const cols = ["#3f9a45", "#2f8a3d"], strand = (s, u0, u1) => { let d = ""; for (let u = u0; u < u1 + step * 0.5; u += step) d += (d ? "L" : "M") + P(Math.min(u, u1), s * va(Math.min(u, u1))); return d; };
            const count = Math.ceil((L + size * 0.3) / seg);
            for (let j = 0; j < count; j++) {
                const u0 = -size * 0.15 + j * seg, u1 = Math.min(L + size * 0.15, u0 + seg), order = j % 2 ? [0, 1] : [1, 0];
                for (const s of order) {
                    const d = strand(s ? -1 : 1, u0, u1);
                    out.push(`<path d="${d}" stroke="#17381d" stroke-width="${(size * 0.155).toFixed(1)}"/><path d="${d}" stroke="${cols[s]}" stroke-width="${(size * 0.092).toFixed(1)}"/><path d="${d}" stroke="#9be07a" stroke-width="${(size * 0.022).toFixed(1)}" opacity=".75" transform="translate(${horiz ? 0 : (-size * 0.02).toFixed(1)} ${horiz ? (-size * 0.02).toFixed(1) : 0})"/>`);
                }
            }
            // thorns on the outer bends, leaves and curls at the crossings
            const dirOf = side => horiz ? [0, side] : [side, 0];
            for (let m = 0; m * seg < L; m++) {
                const u = m * seg + seg / 2, s = m % 2 ? -1 : 1, [dx, dy] = dirOf(s), tl = size * 0.11;
                for (const q of [0, 1]) {
                    const uu = u + (q ? 1 : -1) * size * 0.16, [x2, y2] = pt(uu, va(uu)), nx = -dy, ny = dx;
                    out.push(`<path d="M${(x2 + nx * size * 0.035).toFixed(1)} ${(y2 + ny * size * 0.035).toFixed(1)} L${(x2 + dx * tl + (q ? 1 : -1) * (horiz ? tl * 0.5 : 0)).toFixed(1)} ${(y2 + dy * tl + (q ? 1 : -1) * (horiz ? 0 : tl * 0.5)).toFixed(1)} L${(x2 - nx * size * 0.035).toFixed(1)} ${(y2 - ny * size * 0.035).toFixed(1)}Z" fill="#8b5a3c" stroke="#17381d" stroke-width="1.6" stroke-linejoin="round"/>`);
                }
            }
            for (let m = 0; m * seg <= L; m++) {
                const u = m * seg, side = m % 2 ? 1 : -1, [x, y] = pt(u, 0), base = horiz ? 0 : 90, ang = base + side * (52 + rnd() * 30), sc = size / 40 * (0.8 + rnd() * 0.5);
                out.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(0)}) scale(${sc.toFixed(2)})"><path d="M0 0 C7 -11 21 -12 30 0 C21 11 7 11 0 0Z" fill="#6cc552" stroke="#17381d" stroke-width="2.4" stroke-linejoin="round"/><path d="M2 0 C12 -1 20 -1 28 0" stroke="#2f7d3a" stroke-width="1.8" fill="none"/><path d="M6 -4 C12 -8 18 -8 22 -5" stroke="#b6f090" stroke-width="2" fill="none" stroke-linecap="round"/></g>`);
                if (m % 2 === 0) {                                          // a curling tendril on the other side
                    const ang2 = base - side * (40 + rnd() * 40), rad = size * 0.2; let d = "";
                    for (let t = 0; t <= 1; t += 0.06) { const a = t * 2.7 * TAU, r = rad * (1 - t * 0.85); d += (d ? "L" : "M") + (r * Math.sin(a) + t * rad * 1.6).toFixed(1) + " " + (-r * (1 - Math.cos(a))).toFixed(1); }
                    out.push(`<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang2.toFixed(0)})" d="${d}" fill="none" stroke="#4fae52" stroke-width="${(size * 0.035).toFixed(1)}" stroke-linecap="round"/>`);
                }
            }
            // a short stem from the vine to where each rose sits
            for (const r of roses) {
                const u = r.u, [x0, y0] = pt(u, 0), [x1, y1] = pt(u, r.side * size * 0.3), [cx, cy] = pt(u + size * 0.12, r.side * size * 0.15);
                out.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="#17381d" stroke-width="${(size * 0.07).toFixed(1)}" stroke-linecap="round"/><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="#4fae52" stroke-width="${(size * 0.036).toFixed(1)}" stroke-linecap="round"/>`);
            }
            svg.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${out.join("")}</g>`;
        };
        const front = { u: 0 };
        const take = r => {
            r.state = "open"; r.t = 0; locked.add(r.id);
            r.el.classList.add("open");
            const [row, col] = r.cell;
            if (g.letters[row][col] && libTakeable(r.cell)) { bossWipe([[row, col, ""]]); Sound.tone({ f: 200, f2: 80, d: 0.3, v: 0.06, type: "sawtooth", boss: true }); }
            mvPuff(Game.cellEl(row, col), ["🌸", "🌿"], 5);
            Sound.tone({ f: 520, f2: 880, d: 0.3, v: 0.05, type: "triangle", boss: true });
            FX.shake(2, 120);
        };
        const wilt = (r, by) => {
            if (r.state === "wilt" || r.state === "gone") return;
            r.state = "wilt"; r.t = 0; locked.delete(r.id); r.el.classList.remove("open"); r.el.classList.add("wilt");
            mvPuff(Game.cellEl(r.cell[0], r.cell[1]), ["🌸", "🍂"], 3);
            Sound.tone({ f: 420, f2: 180, d: 0.25, v: 0.04, type: "triangle", boss: true });
            if (by === "word" && !said) { said = true; floatText("The rose wilted: that word is finished"); }
            if (by === "pluck" && !plucked) { plucked = true; floatText("Plucked!"); }
        };
        for (const r of roses) mvTap(r.el, () => { if (r.state === "open") wilt(r, "pluck"); });
        Sound.tone({ f: 110, f2: 220, d: 0.6, v: 0.05, type: "sawtooth", boss: true });
        mvRun(f, "trellis", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, aim = mvSet();
                const cc = mvCenter(line.cells[0]), pad = size * 0.3, half = size * 0.95, L = z.width;
                const bw = horiz ? L + pad * 2 : half * 2, bh = horiz ? half * 2 : L + pad * 2, bx = horiz ? z.left - pad : cc.x - half, by = horiz ? cc.y - half : z.top - pad;
                const key = Math.round(bw) + "x" + Math.round(bh) + ":" + Math.round(size);
                geo.pad = pad; geo.half = half; geo.size = size; geo.L = L;
                for (const r of roses) r.u = (horiz ? mvCenter(r.cell).x - z.left : mvCenter(r.cell).y - z.top);
                if (key !== box) { box = key; svg.setAttribute("viewBox", `0 0 ${bw.toFixed(0)} ${bh.toFixed(0)}`); mvBox(plate, bx, by, bw, bh); build(size, z); }
                else mvBox(plate, bx, by, bw, bh);
                // the front of the vine
                if (clock > 0.3 && front.u < L + size * 0.2) front.u += size * (armor ? 2.6 : big ? 4.2 : 3.3) * dt;
                const pct = Math.min(100, (front.u + pad) / (L + pad * 2) * 100);
                plate.style.clipPath = horiz ? `inset(-30% ${(100 - pct).toFixed(1)}% -30% 0)` : `inset(0 -30% ${(100 - pct).toFixed(1)}% -30%)`;
                const [hx, hy] = pt(Math.min(front.u, L + size * 0.1), 0);
                if (front.u < L + size * 0.15) mvPut(head, bx + hx, by + hy, size * 0.8, 1, horiz ? 0 : 90, 1); else head.style.opacity = "0";
                let alive = 0;
                for (const r of roses) {
                    if (r.state === "gone") continue;
                    alive++;
                    const [px, py] = pt(r.u, r.side * size * 0.3), x = bx + px, y = by + py;
                    if (r.state === "hidden") {
                        if (front.u < r.u) continue;
                        r.state = "bud"; r.age = 0; r.el.style.opacity = "1";
                        Sound.tone({ f: 330 + r.j * 30, f2: 500 + r.j * 30, d: 0.1, v: 0.03, type: "triangle", boss: true });
                    }
                    r.age += dt;
                    if (r.state === "bud" || r.state === "warn") {
                        const [row, col] = r.cell;
                        if (g.letters[row][col] && !libTakeable(r.cell)) { wilt(r, "word"); continue; }
                        const left = wait - r.age;
                        r.pop = Math.min(1, r.age / 0.45);
                        if (left <= 1.1) { r.state = "warn"; r.b = 0.12 + 0.3 * (1 - Math.max(0, left) / 1.1); aim.add(r.id); } else r.b = 0.05 + Math.sin(r.age * 2 + r.j) * 0.015;
                        if (left <= 0) { take(r); continue; }
                        const shake = r.state === "warn" ? Math.sin(clock * 50 + r.j) * 2.2 : 0;
                        mvPut(r.el, x, y, size * 1.02, 1, r.tilt + shake + Math.sin(clock * 1.7 + r.j) * 2, (0.5 + 0.12 * (r.b * 3)) * back(r.pop));
                    } else if (r.state === "open") {
                        r.t += dt;
                        r.b = Math.min(1.1, 0.42 + 0.7 * back(Math.min(1, r.t / 0.6)));
                        mvPut(r.el, x, y, size * 1.02, 1, r.tilt * 0.6 + Math.sin(clock * 1.5 + r.j) * 2.5, 0.8 + 0.4 * Math.min(1, r.t / 0.6));
                    } else if (r.state === "wilt") {
                        r.t += dt;
                        const p = Math.min(1, r.t / 0.9);
                        r.b = Math.max(0, r.b - dt * 0.8);
                        mvPut(r.el, x, y + size * 0.25 * p, size * 1.02, 1, r.tilt + 50 * p, Math.max(0.2, 0.9 - 0.5 * p));
                        r.el.style.opacity = String(1 - p);
                        if (p >= 1) { r.state = "gone"; r.el.remove(); alive--; continue; }
                    }
                    const bs = r.b.toFixed(2);
                    if (r.el.dataset.b !== bs) { r.el.dataset.b = bs; r.el.style.setProperty("--b", bs); }
                }
                mvSync(shown, aim, "mv-aimed");
                if (front.u >= L && !alive) { floatText("The trellis is spent"); return false; }
                return true;
            },
            expire() { if (roses.some(r => r.state === "open")) floatText("The roses wither"); },
            clear() {
                f.roses = null; mvSync(shown, mvSet(), "mv-aimed");
                head.remove(); plate.classList.add("out");
                for (const r of roses) { r.el.classList.remove("open"); r.el.classList.add("wilt", "out"); }
                setTimeout(() => { plate.remove(); for (const r of roses) r.el.remove(); }, 800);
            }
        });
    }

    // ---- Queen Thistle: Strangler Fig. Roots climb the columns from the bottom edge; where a root reaches a letter it coils round
    // the square and takes it. Click a root's pale tip to cut it
    const FIG_TIP_ART = `<svg viewBox="0 0 40 52" aria-hidden="true"><circle cx="20" cy="28" r="19" fill="#d8ff9a" opacity=".28"/><path d="M20 4 C32 14 34 30 28 42 C25 47 15 47 12 42 C6 30 8 14 20 4Z" fill="#e6f7b0" stroke="#3a2414" stroke-width="3" stroke-linejoin="round"/><path d="M20 10 C20 20 20 32 20 42" fill="none" stroke="#a8cf6a" stroke-width="2.4" stroke-linecap="round"/><path d="M12 30 C6 28 2 22 4 16 C10 18 13 24 12 30Z" fill="#8bd36a" stroke="#3a2414" stroke-width="2.4" stroke-linejoin="round"/><path d="M28 24 C34 22 38 16 36 10 C30 12 27 18 28 24Z" fill="#8bd36a" stroke="#3a2414" stroke-width="2.4" stroke-linejoin="round"/><circle cx="16" cy="14" r="2.4" fill="#fff" opacity=".9"/></svg>`;
    const FIG_GRIP_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M8 78 C20 56 4 36 28 24 C46 16 60 30 52 44 C46 56 62 60 80 48" stroke="#2a1a10" stroke-width="12"/><path d="M92 74 C78 54 96 34 70 22 C54 14 38 28 48 42 C54 54 36 60 20 50" stroke="#2a1a10" stroke-width="10"/><path d="M50 94 C40 74 60 66 70 76 C80 86 94 70 88 58" stroke="#2a1a10" stroke-width="9"/><path d="M8 78 C20 56 4 36 28 24 C46 16 60 30 52 44 C46 56 62 60 80 48" stroke="#7b5230" stroke-width="7"/><path d="M92 74 C78 54 96 34 70 22 C54 14 38 28 48 42 C54 54 36 60 20 50" stroke="#6b4528" stroke-width="6"/><path d="M50 94 C40 74 60 66 70 76 C80 86 94 70 88 58" stroke="#7b5230" stroke-width="5"/><path d="M10 74 C20 58 8 40 28 28" stroke="#b58652" stroke-width="2" opacity=".8"/></g></svg>`;
    function mvFig(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, count = armor ? 2 : big ? 4 : 3, cap = armor ? 2 : big ? 4 : 3, climb = (armor ? 0.75 : big ? 1.3 : 1) * (0.92 + k * 0.2), gripFor = (armor ? 1.7 : big ? 1.0 : 1.35) / (0.92 + k * 0.2);
        const open = new Set(scopeAll().map(mvId));
        const rowsOf = col => [...Array(n).keys()].filter(r => open.has(r + "," + col));
        const weight = col => rowsOf(col).filter(r => libTakeable([r, col])).length;
        const live = [...Array(n).keys()].filter(c => weight(c) > 0).sort(() => Math.random() - 0.5), pool = live.length ? live : [...Array(n).keys()].filter(c => rowsOf(c).length).sort(() => Math.random() - 0.5);
        const cols = [];
        for (const c of pool) { if (cols.length >= count) break; if (cols.every(x => Math.abs(x - c) > 1)) cols.push(c); }
        for (const c of pool) { if (cols.length >= count) break; if (!cols.includes(c)) cols.push(c); }
        if (!cols.length) { f.me.fig = 0; return; }
        const roots = cols.map((col, i) => ({ col, fy: n + 0.9, state: "climb", t: 0, takes: 0, target: null, seed: Math.random() * 20, el: mvSprite("mv-fig", '<svg aria-hidden="true"></svg>'), tip: mvSprite("mv-figtip", FIG_TIP_ART), grip: null, gripAt: null, start: 0.4 + i * 0.55, key: "" }));
        const shown = mvSet();
        let clock = 0, said = false, cutAny = false;
        const smooth = x => x * x * (3 - 2 * x);
        // the lowest letter at or above the tip that the root can still take
        const goalOf = r => { const rows = rowsOf(r.col).filter(row => libTakeable([row, r.col]) && row + 0.5 <= r.fy + 0.35); return rows.length ? Math.max(...rows) : -1; };
        const cut = r => {
            if (r.state === "cut" || r.state === "retreat" || r.state === "gone") return;
            cutAny = true; r.state = "cut"; r.t = 0; r.tip.classList.add("cut");
            if (r.grip) { r.grip.remove(); r.grip = null; }
            r.el.classList.add("wither");
            Sound.tone({ f: 900, f2: 300, d: 0.18, v: 0.06, type: "sawtooth", boss: true });
            floatText("Cut the root!");
            mvPuff(r.tip, ["🍂", "🌿"], 5);
        };
        for (const r of roots) mvTap(r.tip, () => cut(r));
        Sound.tone({ f: 90, f2: 150, d: 0.7, v: 0.06, type: "sawtooth", boss: true });
        // the root, drawn once from the bottom edge to the top for the board's current size and uncovered as it climbs
        const build = (r, size, z, bx, by, bw, bh) => {
            let sd = Math.floor(r.seed * 1000) + 11;
            const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
            const colX = z.left + (r.col + 0.5) * size, y0 = z.bottom + size * 0.9, y1 = z.top - size * 0.3, step = size * 0.12, total = y0 - y1;
            const xs = y => colX + Math.sin(y / size * 1.6 + r.seed) * size * 0.15 + Math.sin(y / size * 4.3 + r.seed * 2) * size * 0.035;
            const pts = [];
            for (let y = y0; y >= y1 - 0.1; y -= step) pts.push([xs(y) - bx, y - by, y0 - y]);
            const wd = d => size * (0.2 - 0.12 * Math.min(1, d / total));
            const left = [], right = [];
            for (let i = 0; i < pts.length; i++) {
                const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = wd(pts[i][2]) / 2;
                left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
            }
            const poly = left.concat(right.reverse()), D = poly.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("") + "Z";
            const out = [];
            // rootlets first, so the trunk is over their roots
            for (let i = 1; y0 - i * size * 0.62 > y1; i++) {
                const y = y0 - i * size * 0.62 + (rnd() - 0.5) * size * 0.2, x = xs(y) - bx, s = i % 2 ? 1 : -1, len = size * (0.38 + rnd() * 0.4), w0 = wd(y0 - y) * 0.42;
                const cx = x + s * len * 0.6, cy = y - len * 0.25 - by, ex = x + s * len, ey = y + len * 0.5 - by;
                out.push(`<path d="M${x.toFixed(1)} ${(y - by).toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#2a1a10" stroke-width="${(w0 + 3).toFixed(1)}"/><path d="M${x.toFixed(1)} ${(y - by).toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#6b4528" stroke-width="${w0.toFixed(1)}"/>`);
                for (const h of [0, 1, 2]) { const a = (rnd() - 0.5) * 1.6 + s * 0.5, hl = size * (0.1 + rnd() * 0.12); out.push(`<path d="M${ex.toFixed(1)} ${ey.toFixed(1)} q${(Math.sin(a) * hl).toFixed(1)} ${(Math.cos(a) * hl).toFixed(1)} ${(Math.sin(a) * hl * 1.5).toFixed(1)} ${(Math.cos(a) * hl * 1.7).toFixed(1)}" stroke="#4b2f1b" stroke-width="1.6"/>`); }
            }
            out.push(`<path d="${D}" fill="#6b4528" stroke="#2a1a10" stroke-width="3"/>`);
            // the bark: a lighter edge, dark ridges, and two thin roots winding round the trunk
            out.push(`<path d="${left.map((p, i) => (i ? "L" : "M") + (p[0] + 1.5).toFixed(1) + " " + p[1].toFixed(1)).join("")}" stroke="#a87b4c" stroke-width="2.4" opacity=".85"/>`);
            for (const off of [-0.22, 0.05, 0.28]) out.push(`<path d="${pts.map((p, i) => (i ? "L" : "M") + (p[0] + wd(p[2]) * off).toFixed(1) + " " + p[1].toFixed(1)).join("")}" stroke="#3a2414" stroke-width="1.6" stroke-dasharray="${(size * 0.12).toFixed(0)} ${(size * 0.2).toFixed(0)}" opacity=".7"/>`);
            for (const ph of [0, Math.PI]) {
                const wind = pts.map(p => [p[0] + Math.sin(p[2] / size * 3.1 + ph) * wd(p[2]) * 0.62, p[1]]);
                for (let i = 0; i + 8 < wind.length; i += 8) {
                    const seg = wind.slice(i, i + 9), dd = seg.map((p, q) => (q ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
                    if (Math.floor(i / 8) % 2 === (ph ? 1 : 0)) out.push(`<path d="${dd}" stroke="#2a1a10" stroke-width="${(size * 0.075).toFixed(1)}"/><path d="${dd}" stroke="#8a6038" stroke-width="${(size * 0.045).toFixed(1)}"/>`);
                }
            }
            r.el.firstElementChild.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${out.join("")}</g>`;
        };
        mvRun(f, "fig", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, aim = mvSet();
                let live = 0;
                for (const r of roots) {
                    if (r.state === "gone") continue;
                    live++;
                    const bx = z.left + (r.col + 0.5) * size - size * 1.1, by = z.top - size * 0.35, bw = size * 2.2, bh = z.height + size * 1.35, key = Math.round(size) + ":" + Math.round(z.left) + ":" + Math.round(z.top);
                    if (key !== r.key) { r.key = key; r.el.firstElementChild.setAttribute("viewBox", `0 0 ${bw.toFixed(0)} ${bh.toFixed(0)}`); mvBox(r.el, bx, by, bw, bh); build(r, size, z, bx, by, bw, bh); }
                    if (clock < r.start) { r.tip.style.opacity = "0"; r.el.style.clipPath = "inset(100% 0 0 0)"; continue; }
                    const upTop = -0.6;
                    if (r.state === "climb") {
                        const goal = goalOf(r);
                        r.target = goal;
                        const stop = goal >= 0 ? goal + 0.5 : upTop;
                        if (r.fy > stop) r.fy = Math.max(stop, r.fy - climb * dt * (0.85 + Math.sin(clock * 2 + r.seed) * 0.15));
                        if (goal >= 0 && r.fy <= stop + 0.02) { r.state = "grip"; r.t = 0; r.gripAt = [goal, r.col]; r.grip = mvSprite("mv-grip", FIG_GRIP_ART); Sound.tone({ f: 130, f2: 70, d: 0.4, v: 0.05, type: "sawtooth", boss: true }); }
                        else if (goal < 0 && r.fy <= upTop + 0.02) { r.state = "retreat"; r.t = 0; }
                    } else if (r.state === "grip") {
                        r.t += dt;
                        const cell = r.gripAt, c = mvCenter(cell), p = Math.min(1, r.t / gripFor);
                        aim.add(mvId(cell));
                        mvPut(r.grip, c.x, c.y, size * (1.5 - 0.5 * smooth(p)), 1, p * 40, 0.6 + 0.4 * Math.min(1, r.t / 0.25));
                        if (Math.random() < dt * 8) Sound.tone({ f: 80 + p * 90, d: 0.06, v: 0.02, type: "sawtooth", boss: true });
                        if (!libTakeable(cell) && g.letters[cell[0]][cell[1]]) {
                            if (!said) { said = true; floatText("The roots slipped: that word is finished"); }
                            r.grip.remove(); r.grip = null; r.state = "climb"; r.fy -= 0.25;
                        } else if (p >= 1) {
                            if (g.letters[cell[0]][cell[1]] && libTakeable(cell)) { bossWipe([[cell[0], cell[1], ""]]); Sound.tone({ f: 220, f2: 70, d: 0.35, v: 0.07, type: "sawtooth", boss: true }); FX.shake(3, 140); }
                            mvPuff(Game.cellEl(cell[0], cell[1]), ["🍂", "🌰"], 5);
                            r.grip.remove(); r.grip = null; r.takes++;
                            r.state = r.takes >= cap ? "retreat" : "climb"; r.t = 0; r.fy -= 0.35;
                        }
                    } else if (r.state === "retreat") {
                        r.fy += climb * 2.2 * dt;
                        if (r.fy >= n + 0.9) { r.state = "gone"; r.el.remove(); r.tip.remove(); continue; }
                    } else if (r.state === "cut") {
                        r.t += dt; r.fy += climb * 3.2 * dt;
                        if (r.fy >= n + 0.9) { r.state = "gone"; r.el.remove(); r.tip.remove(); continue; }
                    }
                    const fyPx = z.top + r.fy * size, topPct = Math.max(0, Math.min(100, (fyPx - by) / (bh) * 100));
                    r.el.style.clipPath = `inset(${topPct.toFixed(1)}% 0 0 0)`;
                    const tx = z.left + (r.col + 0.5) * size + Math.sin(fyPx / size * 1.6 + r.seed) * size * 0.15 + Math.sin(fyPx / size * 4.3 + r.seed * 2) * size * 0.035;
                    r.tip.style.opacity = r.fy > n + 0.5 ? "0" : "1";
                    mvPut(r.tip, tx, fyPx - size * 0.12, size * 0.8, 1.3, Math.sin(clock * 3 + r.seed) * 6, r.state === "grip" ? 1.1 : 1);
                }
                mvSync(shown, aim, "mv-aimed");
                if (!live) { if (cutAny) bossStun(1.5); return false; }
                return true;
            },
            clear() {
                mvSync(shown, mvSet(), "mv-aimed");
                for (const r of roots) { if (r.grip) r.grip.remove(); r.tip.remove(); r.el.classList.add("out", "wither"); }
                setTimeout(() => { for (const r of roots) r.el.remove(); }, 800);
            }
        });
    }
    const VINE_HEAD_ART = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 30 C12 30 18 22 26 22 C36 22 40 30 34 34 C29 37 24 32 28 29" fill="none" stroke="#17381d" stroke-width="8.5" stroke-linecap="round"/><path d="M2 30 C12 30 18 22 26 22 C36 22 40 30 34 34 C29 37 24 32 28 29" fill="none" stroke="#4aa84e" stroke-width="4.8" stroke-linecap="round"/>
        <path d="M14 26 C12 16 22 12 26 16 C22 20 20 24 14 26Z" fill="#6cc552" stroke="#17381d" stroke-width="2.4" stroke-linejoin="round"/><circle cx="30" cy="30" r="5.4" fill="#f7a1c4" stroke="#17381d" stroke-width="2.6"/></svg>`;
    function mvVine(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, path = libPath(n, Math.min(16, n + 7), g.puzzle.solution), vined = mvSet(), shown = mvSet();
        const draw = mvSprite("mv-vinedraw", '<svg aria-hidden="true"><path class="vo" fill="none"/><path class="vi" fill="none"/><g class="vl"></g></svg>');
        const svg = draw.querySelector("svg"), outline = draw.querySelector(".vo"), stem = draw.querySelector(".vi"), leaves = draw.querySelector(".vl");
        const head = mvSprite("mv-vinehead", VINE_HEAD_ART), period = armor ? 1.5 : big ? 0.7 : 1, smooth = k => k * k * (3 - 2 * k);
        let at = 0, wait = 0.9, cut = 0, clock = 0, box = "";
        f.vined = vined;
        mvTap(head, () => {
            if (cut) return;
            cut = 0.9; vined.clear();
            Sound.tone({ f: 800, f2: 300, d: 0.15, v: 0.06, type: "sawtooth", boss: true });
            floatText("Snip! The vine withers");
            bossStun(1.5);
            mvPuff(head, ["🍃", "🌿"], 6);
            head.style.opacity = "0"; head.style.pointerEvents = "none";
            draw.classList.add("wither");
        });
        mvRun(f, "vine", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, vb = Math.round(z.width) + " " + Math.round(z.height);
                mvBox(draw, z.left, z.top, z.width, z.height);
                if (vb !== box) { box = vb; svg.setAttribute("viewBox", "0 0 " + vb); }
                if (cut) { if ((cut -= dt) <= 0) return false; }
                else if ((wait -= dt) <= 0 && at < path.length) {
                    wait = period;
                    vined.add(mvId(path[at]));
                    const c = mvCenter(path[at]), prev = mvCenter(path[Math.max(0, at - 1)]), ang = Math.atan2(c.y - prev.y, c.x - prev.x) * 180 / Math.PI + (at % 2 ? 90 : -90) + (Math.random() - 0.5) * 30;
                    leaves.insertAdjacentHTML("beforeend", `<path class="lf" d="M0 0 C6 -10 17 -10 21 0 C14 7 5 6 0 0Z" transform="translate(${(c.x - z.left).toFixed(1)} ${(c.y - z.top).toFixed(1)}) rotate(${ang.toFixed(0)}) scale(${(size / 46).toFixed(2)})"/>`);
                    at++;
                    mvPuff(Game.cellEl(path[at - 1][0], path[at - 1][1]), ["🌿"], 2);
                    Sound.tone({ f: 200 + at * 20, d: 0.06, v: 0.03, type: "triangle", boss: true });
                }
                const a = mvCenter(path[Math.max(0, at - 1)]), b = mvCenter(path[Math.min(path.length - 1, at)]), prog = cut || at >= path.length ? 1 : smooth(1 - Math.max(0, wait) / period);
                const hx = a.x + (b.x - a.x) * prog, hy = a.y + (b.y - a.y) * prog;
                const pts = path.slice(0, Math.max(1, at)).map(cell => { const c = mvCenter(cell); return [c.x - z.left, c.y - z.top]; });
                pts.push([hx - z.left, hy - z.top]);
                let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
                for (let i = 1; i < pts.length - 1; i++) d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`;
                d += ` L${pts[pts.length - 1][0].toFixed(1)} ${pts[pts.length - 1][1].toFixed(1)}`;
                outline.setAttribute("d", d); stem.setAttribute("d", d);
                outline.setAttribute("stroke-width", (size * 0.2).toFixed(1)); stem.setAttribute("stroke-width", (size * 0.11).toFixed(1));
                mvSync(shown, vined, "mv-vine");
                if (!cut) mvPut(head, hx, hy, size * 1.05, 1, Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + Math.sin(clock * 5) * 8, 1);
                return true;
            },
            expire() {
                if (cut) return;
                const held = path.slice(0, at).filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
                const take = Math.min(held.length, Math.ceil(held.length * (0.35 + ((f.th && f.th.k) || 0) * 0.35)) + (big ? 1 : 0));
                if (!take) return;
                const picks = some(held, take);
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), ["🌿", "🍃"], 4);
                Sound.tone({ f: 260, f2: 90, d: 0.45, v: 0.055, type: "sawtooth", boss: true });
                floatText("The vine strangles the board");
            },
            clear() { head.remove(); draw.remove(); f.vined = null; mvSync(shown, mvSet(), "mv-vine"); }
        });
    }
    const WEED_ART = `<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke">
        <path d="M-4 8 C20 52 40 -6 60 32 S96 10 106 48" stroke="#17381d" stroke-width="9" vector-effect="non-scaling-stroke"/><path d="M-4 52 C24 8 46 64 66 24 S92 56 106 12" stroke="#17381d" stroke-width="9" vector-effect="non-scaling-stroke"/><path d="M22 -4 C14 24 32 40 26 64" stroke="#17381d" stroke-width="8" vector-effect="non-scaling-stroke"/>
        <path d="M-4 8 C20 52 40 -6 60 32 S96 10 106 48" stroke="#4aa84e" stroke-width="4.6" vector-effect="non-scaling-stroke"/><path d="M-4 52 C24 8 46 64 66 24 S92 56 106 12" stroke="#3f9a45" stroke-width="4.6" vector-effect="non-scaling-stroke"/><path d="M22 -4 C14 24 32 40 26 64" stroke="#5dbb52" stroke-width="4" vector-effect="non-scaling-stroke"/></g>
        <g fill="#6cc552" stroke="#17381d" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"><ellipse cx="40" cy="20" rx="7" ry="3.6" transform="rotate(-30 40 20)" vector-effect="non-scaling-stroke"/><ellipse cx="76" cy="36" rx="7" ry="3.6" transform="rotate(30 76 36)" vector-effect="non-scaling-stroke"/><ellipse cx="14" cy="30" rx="6" ry="3.2" transform="rotate(60 14 30)" vector-effect="non-scaling-stroke"/><ellipse cx="58" cy="34" rx="6" ry="3.2" transform="rotate(-50 58 34)" vector-effect="non-scaling-stroke"/></g>
        <circle cx="50" cy="30" r="5" fill="#f7a1c4" stroke="#17381d" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>`;
    function mvWeeds(f, armor, big) {
        const ids = loadout(f.world), weeds = new Map();
        f.weeded = mvSet();
        ids.forEach((id, i) => { f.weeded.add(id); weeds.set(id, { el: mvSprite("mv-weed", WEED_ART), i, sx: 0, sy: 0, ox: 0, oy: 0 }); });
        if (!ids.length) { f.me.weeds = 0; return; }
        Sound.tone({ f: 220, f2: 330, d: 0.4, v: 0.05, type: "triangle", boss: true });
        for (const [id, w] of weeds) mvDrag(w.el, {
            start: e => { w.sx = e.clientX; w.sy = e.clientY; w.el.classList.add("held"); },
            move: (x, y) => { w.ox = x - w.sx; w.oy = y - w.sy; if (Math.hypot(w.ox, w.oy) > 70 && f.weeded && f.weeded.has(id)) { f.weeded.delete(id); w.el.classList.add("off"); mvPuff(w.el, ["🍃", "🌿"], 5); setTimeout(() => w.el.remove(), 450); Sound.tone({ f: 600, f2: 900, d: 0.12, v: 0.05, type: "triangle", boss: true }); floatText("Weeded!"); if (f.weeded && !f.weeded.size) mvStop("weeds", true); } },
            end: () => { w.el.classList.remove("held"); w.ox = w.oy = 0; }
        });
        mvRun(f, "weeds", {
            update() {
                const btns = [...abDock.querySelectorAll(".bp-ab")];
                for (const [id, w] of weeds) {
                    const b = btns[w.i];
                    if (!b || !f.weeded || !f.weeded.has(id)) continue;
                    const r = b.getBoundingClientRect();
                    mvBox(w.el, r.left - 4 + w.ox, r.top - 4 + w.oy, r.width + 8, r.height + 8);
                }
                return true;
            },
            clear() { for (const w of weeds.values()) w.el.remove(); f.weeded = null; }
        });
    }

    // ---------------------------------------------------------------- Grumbleowl
    //   Jumbled Clues  the owl jumbles three of your clues (tap the words in order to put each back)
    //   Acorn Pinball  acorns bounce round the board swapping the letters they hit (click each to stop it)
    //   Lantern Light  night falls on the board: your typing is the only light
    //   Talon Swoop    a shadow grows over a square (click it before the owl lands)
    //   Stash Raid     a squirrel runs for one of your abilities (catch it first)
    const clueTextOf = e => { const li = Game.state.clueItems && Game.state.clueItems.get(e), t = li && li.querySelector(".clue-text"); return t ? t.textContent : ""; };
    // a move that rewrites the clues you read, in the list and in the top bar, until you finish the word it lies about
    function mvClueLies(f, kind, armor, big, o) {
        const g = Game.state, total = armor ? o.total[0] : big ? o.total[2] : o.total[1], k = (f.th && f.th.k) || 0, gap = (armor ? o.gap[0] : big ? o.gap[2] : o.gap[1]) / (0.9 + k * 0.4);
        const jam = new Map();       // entry -> { orig, shown }
        let spawned = 0, wait = 0.7;
        const right = e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const pool = () => [...g.puzzle.across, ...g.puzzle.down].filter(e => !jam.has(e) && !right(e) && o.fits(e));
        const apply = () => {
            for (const [e, j] of jam) {
                const li = g.clueItems && g.clueItems.get(e), t = li && li.querySelector(".clue-text");
                if (li) li.classList.add(o.cls);
                if (t && t.textContent !== j.shown) t.textContent = j.shown;
            }
            const bar = document.getElementById("clue-bar"), cur = currentMyEntry(), j = cur && jam.get(cur), t = bar && bar.querySelector(".cb-text");
            if (bar) bar.classList.toggle(o.cls, !!j);
            if (j && t && t.textContent !== j.shown) t.textContent = j.shown;
        };
        const restore = e => {
            const j = jam.get(e), li = g.clueItems && g.clueItems.get(e), t = li && li.querySelector(".clue-text");
            if (t && j) t.textContent = j.orig;
            if (li) li.classList.remove(o.cls);
            jam.delete(e);
        };
        o.start();
        mvRun(f, kind, {
            update(dt) {
                wait -= dt;
                if (spawned < total && wait <= 0) {
                    const left = pool();
                    if (left.length) {
                        wait = gap;
                        const e = left.find(q => q === currentMyEntry()) || U.pick(left), li = g.clueItems && g.clueItems.get(e);
                        jam.set(e, { orig: e.clue, shown: o.text(e) });
                        spawned++;
                        o.land(li);
                    } else spawned = total;
                }
                for (const e of [...jam.keys()]) if (right(e)) {
                    const li = g.clueItems && g.clueItems.get(e);
                    restore(e);
                    if (li) mvPuff(li, ["✨"], 4);
                    Sound.tone({ f: 520, f2: 780, d: 0.12, v: 0.05, type: "triangle", boss: true });
                }
                apply();
                if (spawned >= total && !jam.size) { floatText(o.won); bossStun(1.5); return false; }
                return true;
            },
            expire() {
                const picks = [];
                for (const e of jam.keys()) {
                    const cell = some(Game.cellsOf(e).filter(([r, c]) => g.letters[r][c] && libTakeable([r, c])), 1)[0];
                    if (cell) picks.push(cell);
                }
                if (!picks.length) return;
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), o.puff, 4);
                Sound.tone({ f: 240, f2: 110, d: 0.4, v: 0.05, type: "triangle", boss: true });
                floatText(o.lost);
            },
            clear() {
                for (const e of [...jam.keys()]) restore(e);
                const bar = document.getElementById("clue-bar");
                if (bar) bar.classList.remove(o.cls);
                const cur = currentMyEntry(), t = bar && bar.querySelector(".cb-text");
                if (cur && t) t.textContent = cur.clue;
            }
        });
    }
    function mvJumble(f, armor, big) {
        const mix = text => {
            const w = text.trim().split(/\s+/);
            let m = w;
            for (let i = 0; i < 10 && m.join(" ") === w.join(" "); i++) m = [...w].sort(() => Math.random() - 0.5);
            return m.join(" ");
        };
        const hoot = () => { Sound.tone({ f: 300, f2: 250, d: 0.28, v: 0.06, type: "sine", boss: true }); Sound.tone({ t: 0.22, f: 260, f2: 200, d: 0.34, v: 0.06, type: "sine", boss: true }); };
        mvClueLies(f, "jumble", armor, big, {
            total: [2, 3, 4], gap: [5, 4, 3], cls: "mv-jumbled", puff: ["🪶"], won: "Clues restored!", lost: "The jumbled clues cost you letters",
            fits: e => e.clue.trim().split(/\s+/).length >= 3,
            text: e => mix(e.clue),
            start: hoot,
            land: li => { hoot(); if (li) mvPuff(li, ["🪶"], 6); }
        });
    }
    const ACORN_ART = `<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 46 C8 40 5 28 6 20 H34 C35 28 32 40 20 46 Z" fill="#c8843a" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M3 21 C3 8 12 3 20 3 C28 3 37 8 37 21 Z" fill="#8a5a28" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M20 3 V-3" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/><path d="M12 28 Q12 36 18 40" stroke="#e8b06a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
    function mvPinball(f, armor, big) {
        const z0 = libZone(), balls = Array.from({ length: armor ? 2 : big ? 4 : 3 }, (_, i) => {
            const a = Math.random() * 6.28, sp = (armor ? 220 : big ? 330 : 270) + i * 25;
            return { el: mvSprite("mv-acorn", ACORN_ART), x: z0.left + z0.width * (0.2 + 0.6 * Math.random()), y: z0.top + z0.height * (0.2 + 0.6 * Math.random()), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, cell: "", dead: false, rot: 0 };
        });
        Sound.tone({ f: 400, f2: 700, d: 0.2, v: 0.05, type: "triangle", boss: true });
        for (const b of balls) mvTap(b.el, () => {
            if (b.dead) return;
            b.dead = true; b.el.classList.add("popped"); setTimeout(() => b.el.remove(), 350);
            Sound.tone({ f: 800, f2: 1300, d: 0.1, v: 0.05, type: "triangle", boss: true });
            if (balls.every(q => q.dead)) { floatText("Caught every acorn!"); bossStun(2); mvStop("pinball", true); }
        });
        mvRun(f, "pinball", {
            update(dt) {
                const z = libZone(), n = Game.state.puzzle.size, size = z.width / n;
                for (const b of balls) {
                    if (b.dead) continue;
                    b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vx * dt * 0.8;
                    if (b.x < z.left) { b.x = z.left; b.vx = Math.abs(b.vx); } else if (b.x > z.right) { b.x = z.right; b.vx = -Math.abs(b.vx); }
                    if (b.y < z.top) { b.y = z.top; b.vy = Math.abs(b.vy); } else if (b.y > z.bottom) { b.y = z.bottom; b.vy = -Math.abs(b.vy); }
                    mvPut(b.el, b.x, b.y, size * 0.85, 1.2, b.rot);
                    const cell = libCellAt(b.x, b.y), key = cell ? mvId(cell) : "";
                    if (cell && key !== b.cell) {
                        b.cell = key;
                        const g = Game.state, here = g.letters[cell[0]][cell[1]];
                        if (here && libTakeable(cell)) {
                            const other = mvNear(key, n).map(s => s.split(",").map(Number)).filter(([r, c]) => g.letters[r][c] && g.letters[r][c] !== here && libTakeable([r, c]));
                            if (other.length) { mvSwap(cell, U.pick(other)); mvPuff(Game.cellEl(cell[0], cell[1]), ["🌰"], 2); Sound.tone({ f: 300 + Math.random() * 300, f2: 150, d: 0.08, v: 0.05, type: "square", boss: true }); }
                        }
                    }
                }
                return true;
            },
            clear() { for (const b of balls) b.el.remove(); }
        });
    }
    function mvLantern(f, armor, big) {
        const cv = document.createElement("canvas");
        cv.className = "mv-dark";
        mvLayer().appendChild(cv);
        const ctx = cv.getContext("2d");
        let extra = 0, lx = null, ly = null, w = 0, h = 0;
        Sound.tone({ f: 200, f2: 60, d: 0.7, v: 0.06, type: "sine", boss: true });
        mvRun(f, "lantern", {
            typed(row, col, letter, right) { extra = right ? Math.min(2.6, extra + 0.8) : Math.max(-0.5, extra - 0.8); },
            update(dt) {
                const z = libZone(), g = Game.state, size = z.width / g.puzzle.size, c = libCenterOf([g.row, g.col]);
                if (Math.round(z.width) !== w || Math.round(z.height) !== h) { w = Math.round(z.width); h = Math.round(z.height); cv.width = w; cv.height = h; }
                cv.style.transform = `translate(${Math.round(z.left)}px, ${Math.round(z.top)}px)`;
                if (lx === null) { lx = c.x; ly = c.y; }
                const k = 1 - Math.pow(0.002, dt);
                lx += (c.x - lx) * k; ly += (c.y - ly) * k;
                extra += (extra > 0 ? -0.55 : 0.45) * dt;
                if (Math.abs(extra) < 0.02) extra = 0;
                const r = Math.max(0.6, (armor ? 2.3 : big ? 1.1 : 1.5) + extra) * size;
                ctx.globalCompositeOperation = "source-over";
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = "rgba(3, 2, 14, .94)";
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = "destination-out";
                const x = lx - z.left, y = ly - z.top, grad = ctx.createRadialGradient(x, y, r * 0.35, x, y, r);
                grad.addColorStop(0, "rgba(0,0,0,1)"); grad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = grad;
                ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
                return true;
            },
            clear() { cv.remove(); }
        });
    }
    // ---- Grumbleowl: the owl's picture, and Hoot Quiz. The owl hoots a clue; every other clue is hidden. Finish the hooted word before its time
    // runs out, or it loses its first letter
    const OWL_ART = (() => {
        const wing = `<path d="M54 38 C40 22 20 18 3 28 C8 32 9 36 6 40 C12 42 14 46 11 51 C18 52 20 56 18 61 C32 60 46 54 56 50Z" fill="#7a5a3a" stroke="#2b2233" stroke-width="3.2" stroke-linejoin="round"/><path d="M18 33 L42 43 M12 42 L40 49 M15 52 L42 54" fill="none" stroke="#4d3722" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M7 33 C14 35 22 38 30 42" fill="none" stroke="#c9a572" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
        return `<svg viewBox="0 0 140 100" aria-hidden="true"><g class="ow l">${wing}</g><g class="ow r"><g transform="translate(140 0) scale(-1 1)">${wing}</g></g>
        <g fill="none" stroke="#e0a030" stroke-width="3.4" stroke-linecap="round"><path d="M61 78 L58 90 M61 78 L62 91 M61 78 L66 89"/><path d="M79 78 L82 90 M79 78 L78 91 M79 78 L74 89"/></g>
        <ellipse cx="70" cy="56" rx="20" ry="26" fill="#8a6a4a" stroke="#2b2233" stroke-width="3.2"/><ellipse cx="70" cy="62" rx="12.5" ry="17" fill="#e1c997"/><path d="M62 52 q8 5 16 0 M62 60 q8 5 16 0 M63 68 q7 4 14 0" fill="none" stroke="#9a7a52" stroke-width="2" stroke-linecap="round"/>
        <path d="M54 22 L50 6 L65 15Z M86 22 L90 6 L75 15Z" fill="#8a6a4a" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><circle cx="70" cy="30" r="17.5" fill="#8a6a4a" stroke="#2b2233" stroke-width="3.2"/>
        <circle cx="62.5" cy="31" r="10" fill="#f1e4c4" stroke="#6b4f33" stroke-width="2"/><circle cx="77.5" cy="31" r="10" fill="#f1e4c4" stroke="#6b4f33" stroke-width="2"/>
        <circle cx="62.5" cy="31" r="5.4" fill="#ffd23f" stroke="#2b2233" stroke-width="2"/><circle cx="77.5" cy="31" r="5.4" fill="#ffd23f" stroke="#2b2233" stroke-width="2"/><circle cx="62.5" cy="31.4" r="2.7" fill="#2b2233"/><circle cx="77.5" cy="31.4" r="2.7" fill="#2b2233"/><circle cx="61.4" cy="30" r="1" fill="#fff"/><circle cx="76.4" cy="30" r="1" fill="#fff"/>
        <path d="M70 34 L66.5 41 L73.5 41Z" fill="#f29a2e" stroke="#2b2233" stroke-width="2" stroke-linejoin="round"/></svg>`;
    })();
    function mvQuiz(f, armor, big) {
        const g = Game.state, k = (f.th && f.th.k) || 0, rounds = armor ? 3 : big ? 5 : 4, limit = (armor ? 13 : big ? 8 : 10) / (0.95 + k * 0.12);
        const all = [...g.puzzle.across, ...g.puzzle.down], isAcross = e => g.puzzle.across.includes(e);
        const right = e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const owl = mvSprite("mv-owl fly", OWL_ART), bubble = mvSprite("mv-hoot", "<b></b><u><i></i></u>"), label = bubble.querySelector("b"), bar = bubble.querySelector("i");
        const need = mvSet(), shown = mvSet(), asked = new Set();
        let target = null, state = "arrive", t = 0, round = 0, clock = 0, lastText = "";
        const list = document.querySelector(".clues"), bar2 = document.getElementById("clue-bar");
        const place = (size, z) => ({ x: Math.min(window.innerWidth - size * 1.2, z.right - size * 0.2), y: Math.max(size * 0.9, z.top - size * 0.8) });
        const hush = on => {
            if (list) list.classList.toggle("mv-hushed", on);
            if (bar2) bar2.classList.toggle("mv-hushed", on && currentMyEntry() !== target);
            for (const e of all) { const li = g.clueItems && g.clueItems.get(e); if (li) li.classList.toggle("mv-hooted", on && e === target); }
        };
        const next = () => {
            const pool = all.filter(e => !asked.has(e) && !right(e));
            if (!pool.length || round >= rounds) { state = "leave"; t = 0; target = null; owl.classList.add("fly"); owl.classList.remove("perch"); return; }
            target = U.pick(pool.sort((a, b) => Game.cellsOf(b).filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]).length - Game.cellsOf(a).filter(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]).length).slice(0, 4));
            asked.add(target); round++; state = "hoot"; t = limit;
            label.textContent = "Hoot! " + target.number + (isAcross(target) ? " Across" : " Down");
            bubble.classList.remove("good", "bad"); bubble.classList.add("on");
            Sound.tone({ f: 330, f2: 270, d: 0.28, v: 0.06, type: "sine", boss: true }); setTimeout(() => Sound.tone({ f: 300, f2: 240, d: 0.34, v: 0.06, type: "sine", boss: true }), 260);
            U.restart(owl, "ruffle");
        };
        Sound.tone({ f: 200, f2: 120, d: 0.5, v: 0.04, type: "triangle", boss: true });
        mvRun(f, "quiz", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / g.puzzle.size, p = place(size, z), aim = mvSet();
                const ow = size * 1.7;
                if (state === "arrive") {
                    t += dt; const q = Math.min(1, t / 1.1), e = 1 - Math.pow(1 - q, 3);
                    mvPut(owl, p.x + (1 - e) * size * 9, p.y - (1 - e) * size * 2.4 - Math.sin(q * Math.PI) * size * 0.4, ow, 0.72, (1 - e) * -8, 1);
                    if (q >= 1) { owl.classList.remove("fly"); owl.classList.add("perch"); state = "pause"; t = 0.9; }
                } else {
                    if (state !== "leave") mvPut(owl, p.x, p.y, ow, 0.72, 0, 1);
                    if (state === "pause") { if ((t -= dt) <= 0) next(); }
                    else if (state === "hoot") {
                        t -= dt;
                        if (right(target)) {
                            bubble.classList.add("good"); label.textContent = "Right!"; state = "gap"; t = 1;
                            mvPuff(owl, ["✨", "🪶"], 4); Sound.tone({ f: 520, f2: 880, d: 0.18, v: 0.05, type: "triangle", boss: true });
                        } else if (t <= 0) {
                            const cells = Game.cellsOf(target), first = cells[0], pick = g.letters[first[0]][first[1]] && libTakeable(first) ? first : cells.find(c => g.letters[c[0]][c[1]] && libTakeable(c));
                            bubble.classList.add("bad"); label.textContent = "Too slow!"; state = "gap"; t = 1.2;
                            if (pick) { bossWipe([[pick[0], pick[1], ""]]); mvPuff(Game.cellEl(pick[0], pick[1]), ["🪶", "💨"], 5); Sound.tone({ f: 260, f2: 90, d: 0.3, v: 0.06, type: "sawtooth", boss: true }); floatText("Hoot! The first letter flew off", false); }
                            else floatText("Hoot! Too slow", false);
                            U.restart(owl, "ruffle");
                        } else {
                            for (const [r, c] of Game.cellsOf(target)) if (g.letters[r][c] !== g.puzzle.solution[r][c]) aim.add(r + "," + c);
                            if (t < 3 && Math.floor(t * 3) !== Math.floor((t + dt) * 3)) Sound.tone({ f: 700, f2: 650, d: 0.04, v: 0.025, type: "square", boss: true });
                        }
                        bar.style.width = Math.max(0, t / limit * 100).toFixed(1) + "%";
                    } else if (state === "gap") {
                        if ((t -= dt) <= 0) { bubble.classList.remove("on"); target = null; state = "pause"; t = 0.5; }
                    } else if (state === "leave") {
                        t += dt; const q = Math.min(1, t / 1.1), e = q * q;
                        bubble.classList.remove("on");
                        mvPut(owl, p.x + e * size * 9, p.y - e * size * 3 - Math.sin(q * Math.PI) * size * 0.3, ow, 0.72, e * 8, 1); owl.style.opacity = String(1 - e);
                        if (q >= 1) return false;
                    }
                }
                if (state !== "arrive") mvPut(bubble, p.x - size * 2.9, p.y + size * 0.05, size * 3.6, 0.3, 0, 1);
                hush(!!target);
                mvSync(shown, aim, "mv-need");
                return true;
            },
            clear() {
                hush(false); mvSync(shown, mvSet(), "mv-need");
                if (list) list.classList.remove("mv-hushed");
                if (bar2) bar2.classList.remove("mv-hushed");
                for (const e of all) { const li = g.clueItems && g.clueItems.get(e); if (li) li.classList.remove("mv-hooted"); }
                owl.remove(); bubble.remove();
            }
        });
    }

    // ---- Grumbleowl: Woodpecker. A woodpecker clings to a marked column and hammers it; each pecked letter is driven out of the board
    const PECKER_ART = `<svg viewBox="0 0 110 130" aria-hidden="true"><path d="M40 86 L22 126 L40 119 L50 127 L58 98Z" fill="#2b2a33" stroke="#14121a" stroke-width="3" stroke-linejoin="round"/><path d="M30 104 L45 108 M27 114 L47 118" stroke="#f6f2e6" stroke-width="3.2" stroke-linecap="round"/>
        <g fill="none" stroke="#8a7a55" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="M56 88 L67 98 L65 109"/><path d="M60 90 L73 94 L76 105"/><path d="M52 90 L51 106"/></g><g stroke="#14121a" stroke-width="2.4" stroke-linecap="round"><path d="M65 109 L67 114 M76 105 L79 110 M51 106 L50 111"/></g>
        <path d="M33 42 C26 62 31 88 46 99 C61 97 71 78 69 56 C67 40 53 31 33 42Z" fill="#26242d" stroke="#14121a" stroke-width="3.2" stroke-linejoin="round"/><path d="M52 44 C61 52 67 72 56 95 C67 91 73 74 69 56 C67 46 59 40 52 44Z" fill="#f1e8d0" stroke="#14121a" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M58 56 l5 2 M58 66 l6 2 M57 76 l6 2" stroke="#8a7a58" stroke-width="2" stroke-linecap="round"/><path d="M36 48 C30 66 35 87 47 97 C54 80 53 62 47 46Z" fill="#1d1b23" stroke="#14121a" stroke-width="2.4" stroke-linejoin="round"/><g fill="#f6f2e6"><circle cx="40" cy="62" r="2.2"/><circle cx="44" cy="72" r="2.2"/><circle cx="41" cy="82" r="2.2"/><circle cx="46" cy="90" r="2"/></g>
        <g class="wp-head"><path d="M48 24 C50 8 68 6 76 16 C68 14 58 16 48 24Z" fill="#d63a3a" stroke="#7a1414" stroke-width="2.4" stroke-linejoin="round"/><circle cx="61" cy="28" r="15.5" fill="#26242d" stroke="#14121a" stroke-width="3.2"/><path d="M50 32 C56 41 70 39 76 30 C69 25 58 26 50 32Z" fill="#f6f2e6" stroke="#14121a" stroke-width="2" stroke-linejoin="round"/><path d="M50 22 C56 12 68 12 74 18 C68 16 58 18 50 22Z" fill="#e24848"/>
        <circle cx="67.5" cy="25" r="4" fill="#fff" stroke="#14121a" stroke-width="1.6"/><circle cx="68.6" cy="25" r="2.1" fill="#14121a"/><path d="M75 25 L106 29 L75 34Z" fill="#9aa0aa" stroke="#3a3f48" stroke-width="2.6" stroke-linejoin="round"/><path d="M78 28 L100 29.5" stroke="#d6dae0" stroke-width="1.6" stroke-linecap="round"/></g></svg>`;
    function mvPeck(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, pecks = armor ? 3 : big ? 7 : 5, strike = (armor ? 0.28 : big ? 0.17 : 0.22) / (0.95 + k * 0.1);
        const open = new Set(scopeAll().map(mvId)), rowsOf = col => [...Array(n).keys()].filter(r => open.has(r + "," + col));
        const goal = col => rowsOf(col).find(r => g.letters[r][col] && libTakeable([r, col]));
        const cols = [...Array(n).keys()].map(c => ({ c, w: rowsOf(c).filter(r => libTakeable([r, c])).length + Math.random() })).sort((a, b) => b.w - a.w);
        const col = cols.length && cols[0].w >= 1 ? cols[Math.floor(Math.random() * Math.min(3, cols.filter(x => x.w >= 1).length))].c : -1;
        if (col < 0) { f.me.peck = 0; return; }
        const trunk = mvSprite("mv-trunk", "<i></i>"), bird = mvSprite("mv-pecker fly", PECKER_ART), head = bird.querySelector(".wp-head");
        const aimed = mvSet(), shown = mvSet();
        let state = "mark", t = 0, done = 0, hits = 0, y = 0, fromY = 0, toY = 0, clock = 0, pk = 0, row = -1, pull = 0;
        const rise = q => 1 - Math.pow(1 - q, 3);
        const place = () => { const z = libZone(), size = z.width / n, c = mvCenter([0, col]); return { z, size, x: c.x, top: z.top }; };
        Sound.tone({ f: 120, f2: 200, d: 0.5, v: 0.04, type: "triangle", boss: true });
        mvRun(f, "peck", {
            update(dt) {
                clock += dt; t += dt;
                const { z, size, x } = place(), W = size * 1.75, H = W * 1.18, tw = size * 1.04, aim = mvSet();
                mvBox(trunk, x - tw / 2, z.top - size * 0.1, tw, z.height + size * 0.2);
                const grow = state === "mark" ? Math.min(1, t / 1.0) : 1;
                trunk.style.clipPath = `inset(0 0 ${((1 - rise(grow)) * 100).toFixed(1)}% 0)`;
                const rowY = r => mvCenter([r, col]).y;
                if (state === "mark") {
                    row = goal(col); if (row !== undefined) aim.add(row + "," + col);
                    mvPut(bird, x - size * 5, z.top - size * 1.6, W, 1.18, 0, 1);
                    bird.style.opacity = "0";
                    if (t >= 1.0) { state = "fly"; t = 0; fromY = z.top - size * 1.6; y = fromY; }
                } else if (state === "fly") {
                    row = goal(col);
                    if (row === undefined) { state = "leave"; t = 0; return true; }
                    toY = rowY(row);
                    const q = Math.min(1, t / 0.9), e = rise(q);
                    bird.style.opacity = "1";
                    y = fromY + (toY - fromY) * e;
                    const bx = x - size * 5 * (1 - e) - size * 0.25;
                    mvPut(bird, bx - W * 0.445, y + H * 0.285, W, 1.18, (1 - e) * 14, 1);
                    aim.add(row + "," + col);
                    if (q >= 1) { bird.classList.remove("fly"); state = "wind"; t = 0; hits = 0; pk = 0; Sound.tone({ f: 500, f2: 300, d: 0.1, v: 0.04, type: "triangle", boss: true }); }
                } else {
                    // hammering: back, strike, back, strike...
                    if (state === "hop") {
                        const q = Math.min(1, t / 0.26); y = fromY + (toY - fromY) * rise(q);
                        if (q >= 1) { state = "wind"; t = 0; hits = 0; }
                    } else if (state === "wind") {
                        pk = -10 * Math.min(1, t / (strike * 0.5)); pull = Math.min(1, t / (strike * 0.5));
                        if (t >= strike * 0.5) { state = "hit"; t = 0; }
                    } else if (state === "hit") {
                        const q = Math.min(1, t / (strike * 0.35)); pk = -10 + 42 * q; pull = 1 - q;
                        if (q >= 1) {
                            hits++; state = "recoil"; t = 0;
                            const cell = [row, col], c = mvCenter(cell);
                            Sound.tone({ f: 900 + Math.random() * 250, f2: 380, d: 0.05, v: 0.06, type: "square", boss: true });
                            FX.burst({ x: c.x - size * 0.3, y: c.y, n: 5, colors: ["#c8964e", "#8a5a2e", "#e0b878"], shape: "rect", speed: [90, 260], gravity: 700, life: [0.35, 0.7], size: [2, 5], angle: Math.PI, spread: 1.6 });
                            if (hits >= 3) {
                                if (g.letters[row][col] && libTakeable(cell)) {
                                    const ch = g.letters[row][col];
                                    bossWipe([[row, col, ""]]);
                                    const el = mvSprite("mv-flyltr", "<b></b>"); el.firstChild.textContent = ch;
                                    const vx = size * (3 + Math.random() * 2), vy = -size * (5 + Math.random() * 2), born = performance.now();
                                    const step = now => { const s = (now - born) / 1000; if (s > 1.1 || !el.isConnected) { el.remove(); return; } mvPut(el, c.x + vx * s, c.y + vy * s + size * 9 * s * s, size * 0.85, 1, s * 420, 1 - s * 0.6); requestAnimationFrame(step); };
                                    requestAnimationFrame(step);
                                    FX.shake(3, 120); Sound.tone({ f: 200, f2: 70, d: 0.2, v: 0.06, type: "sawtooth", boss: true });
                                }
                                done++;
                            }
                        }
                    } else if (state === "recoil") {
                        pk = 22 * Math.max(0, 1 - t / (strike * 0.5)) - 3; pull = Math.min(1, t / (strike * 0.5));
                        if (t >= strike * 0.5) {
                            if (hits >= 3) {
                                const nr = goal(col);
                                if (done >= pecks || nr === undefined) { state = "leave"; t = 0; }
                                else { fromY = y; toY = rowY(nr); row = nr; state = "hop"; t = 0; }
                            } else { state = "wind"; t = 0; }
                        }
                    }
                    if (state === "leave") {
                        const q = Math.min(1, t / 1.0), e = q * q;
                        bird.classList.add("fly"); pk = 0;
                        mvPut(bird, x - size * 0.25 - W * 0.445 - e * size * 6, y + H * 0.285 - e * size * 4, W, 1.18, -e * 18, 1); bird.style.opacity = String(1 - e);
                        trunk.style.opacity = String(1 - q);
                        if (q >= 1) return false;
                    } else {
                        if (row >= 0) aim.add(row + "," + col);
                        mvPut(bird, x - size * 0.25 - W * 0.445 - pull * size * 0.2, y + H * 0.285, W, 1.18, 0, 1);
                    }
                    if (head) head.setAttribute("style", "rotate:" + pk.toFixed(1) + "deg");
                }
                mvSync(shown, aim, "mv-aimed");
                return true;
            },
            clear() { mvSync(shown, mvSet(), "mv-aimed"); trunk.remove(); bird.remove(); }
        });
    }
    // ---- Grumbleowl: Fireflies. The board goes dark; only squares near a firefly can be read or typed. Finish a word and a firefly settles on it for good
    const FIREFLY_ART = `<svg viewBox="0 0 50 40" aria-hidden="true"><circle cx="25" cy="22" r="19" fill="#eaff7a" opacity=".22"/><ellipse cx="14" cy="14" rx="11" ry="5" fill="#fff" fill-opacity=".7" stroke="#2b2233" stroke-width="1.6" transform="rotate(-24 14 14)"/><ellipse cx="34" cy="12" rx="11" ry="5" fill="#fff" fill-opacity=".7" stroke="#2b2233" stroke-width="1.6" transform="rotate(26 34 12)"/><ellipse cx="25" cy="22" rx="12" ry="7" fill="#3a3320" stroke="#2b2233" stroke-width="2.4"/><ellipse cx="14" cy="22" rx="8" ry="5.6" fill="#f4ff6a" stroke="#2b2233" stroke-width="2"/><circle cx="37" cy="21" r="4.4" fill="#3a3320" stroke="#2b2233" stroke-width="2"/><path d="M40 17 L45 11 M38 16 L40 9" stroke="#2b2233" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    function mvFireflies(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, count = armor ? 4 : big ? 2 : 3, glow = armor ? 1.9 : big ? 1.2 : 1.5;
        const cv = document.createElement("canvas");
        cv.className = "mv-dark"; cv.style.opacity = "0"; cv.style.transition = "opacity 1.2s ease-out";
        mvLayer().appendChild(cv);
        const z0 = libZone();
        const ctx = cv.getContext("2d");
        const flies = Array.from({ length: count }, (_, i) => ({ el: mvSprite("mv-firefly", FIREFLY_ART), x: z0.width * (0.15 + 0.7 * Math.random()), y: z0.height * (0.15 + 0.7 * Math.random()), tx: 0, ty: 0, ph: Math.random() * 6, settled: false, cells: null, to: null, gone: false, face: 1 }));
        for (const fl of flies) { fl.tx = fl.x; fl.ty = fl.y; }
        const right = e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const done = new Set();
        const lit = mvSet();                                // squares a settled firefly holds
        let w = 0, h = 0, clock = 0, said = false;
        f.flies = { lit: (r, c) => {
            if (lit.has(r + "," + c)) return true;
            const z = libZone(), size = z.width / n, cx = (c + 0.5) * size, cy = (r + 0.5) * size;
            return flies.some(fl => !fl.settled && !fl.gone && Math.hypot(fl.x - cx, fl.y - cy) < glow * size * 0.85);
        } };
        Sound.tone({ f: 200, f2: 60, d: 0.9, v: 0.05, type: "sine", boss: true });
        mvRun(f, "fireflies", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n;
                if (Math.round(z.width) !== w || Math.round(z.height) !== h) { w = Math.round(z.width); h = Math.round(z.height); cv.width = w; cv.height = h; }
                cv.style.transform = `translate(${Math.round(z.left)}px, ${Math.round(z.top)}px)`;
                if (clock > 0.05) cv.style.opacity = "1";
                // a firefly lands on each word you finish
                for (const e of [...g.puzzle.across, ...g.puzzle.down]) {
                    if (done.has(e) || !right(e)) continue;
                    done.add(e);
                    const free = flies.filter(q => !q.settled && !q.gone);
                    if (free.length < 2) continue;                       // one firefly always keeps wandering
                    const cells = Game.cellsOf(e), mid = cells[Math.floor(cells.length / 2)], mx = (mid[1] + 0.5) * size, my = (mid[0] + 0.5) * size;
                    free.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my));
                    const fl = free[0]; fl.to = [mx, my]; fl.cells = cells; fl.tx = mx; fl.ty = my;
                    if (!said) { said = true; floatText("A firefly settled on your word"); }
                }
                for (const fl of flies) {
                    if (fl.gone) continue;
                    if (fl.cells && !fl.settled) {
                        const d = Math.hypot(fl.tx - fl.x, fl.ty - fl.y);
                        if (d < size * 0.15) { fl.settled = true; for (const [r, c] of fl.cells) lit.add(r + "," + c); Sound.tone({ f: 700, f2: 1100, d: 0.2, v: 0.04, type: "sine", boss: true }); mvPuff(fl.el, ["✨"], 3); }
                    }
                    if (!fl.settled) {
                        const d = Math.hypot(fl.tx - fl.x, fl.ty - fl.y);
                        if (!fl.cells && d < size * 0.5) { fl.tx = z.width * (0.08 + 0.84 * Math.random()); fl.ty = z.height * (0.08 + 0.84 * Math.random()); }
                        const sp = (fl.cells ? 3.2 : 1.05 + Math.sin(clock * 0.9 + fl.ph) * 0.25) * size, ang = Math.atan2(fl.ty - fl.y, fl.tx - fl.x) + Math.sin(clock * 2.2 + fl.ph) * (fl.cells ? 0.1 : 0.7);
                        fl.x += Math.cos(ang) * sp * dt; fl.y += Math.sin(ang) * sp * dt;
                        if (Math.abs(Math.cos(ang)) > 0.25) fl.face = Math.cos(ang) > 0 ? 1 : -1;
                    }
                    const bob = Math.sin(clock * 5 + fl.ph) * size * 0.07;
                    fl.el.querySelector("svg").style.setProperty("scale", fl.face < 0 ? "-1 1" : "1 1");
                    mvPut(fl.el, z.left + fl.x, z.top + fl.y + bob - (fl.settled ? size * 0.38 : 0), size * 0.62, 0.8, 0, 1);
                }
                ctx.globalCompositeOperation = "source-over";
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = "rgba(3, 2, 14, .94)";
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = "destination-out";
                const hole = (x, y, r) => { const gr = ctx.createRadialGradient(x, y, r * 0.3, x, y, r); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
                for (const fl of flies) if (!fl.gone && !fl.settled) hole(fl.x, fl.y, glow * size * (1 + Math.sin(clock * 3 + fl.ph) * 0.04));
                for (const id of lit) { const [r, c] = id.split(",").map(Number); hole((c + 0.5) * size, (r + 0.5) * size, size * 0.82); }
                ctx.globalCompositeOperation = "source-over";
                for (const fl of flies) if (!fl.gone) { const r = (fl.settled ? 0.9 : glow) * size, x = fl.x, y = fl.y, gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255, 244, 150, .22)"); gr.addColorStop(1, "rgba(255, 244, 150, 0)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
                return true;
            },
            clear() { f.flies = null; cv.style.opacity = "0"; setTimeout(() => cv.remove(), 1300); for (const fl of flies) fl.el.remove(); }
        });
    }

    // ---- Grumbleowl: Talon Swoop. A shadow grows over your squares; click it before the owl lands. If it does, its talons clamp
    // a 3 by 3 of letters and carry them off
    const TALON_ART = `<svg viewBox="0 0 100 130" aria-hidden="true"><path d="M30 0 L70 0 L66 50 L34 50Z" fill="#b58a52" stroke="#4a3418" stroke-width="3.2" stroke-linejoin="round"/><path d="M30 12 L44 20 L56 12 L70 20 M32 28 L46 36 L56 28 L68 36" fill="none" stroke="#7a5a2e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="50" cy="58" rx="22" ry="11" fill="#e4b24a" stroke="#4a3418" stroke-width="3.2"/><path d="M36 54 L64 54" stroke="#f4d37a" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
        <g class="tg l"><path d="M34 62 C22 76 16 94 24 114" fill="none" stroke="#4a3418" stroke-width="13" stroke-linecap="round"/><path d="M34 62 C22 76 16 94 24 114" fill="none" stroke="#e4b24a" stroke-width="8" stroke-linecap="round"/><path d="M22 108 C20 120 26 126 36 128 C30 122 28 116 30 108Z" fill="#26242d" stroke="#14121a" stroke-width="2" stroke-linejoin="round"/></g>
        <g class="tg c"><path d="M50 66 C50 82 50 98 50 116" fill="none" stroke="#4a3418" stroke-width="13" stroke-linecap="round"/><path d="M50 66 C50 82 50 98 50 116" fill="none" stroke="#e4b24a" stroke-width="8" stroke-linecap="round"/><path d="M44 112 C44 122 50 128 56 130 C56 124 56 118 56 112Z" fill="#26242d" stroke="#14121a" stroke-width="2" stroke-linejoin="round"/></g>
        <g class="tg r"><path d="M66 62 C78 76 84 94 76 114" fill="none" stroke="#4a3418" stroke-width="13" stroke-linecap="round"/><path d="M66 62 C78 76 84 94 76 114" fill="none" stroke="#e4b24a" stroke-width="8" stroke-linecap="round"/><path d="M78 108 C80 120 74 126 64 128 C70 122 72 116 70 108Z" fill="#26242d" stroke="#14121a" stroke-width="2" stroke-linejoin="round"/></g></svg>`;
    function mvSwoop(f, armor, big) {
        let left = armor ? 2 : 4, state = "gap", t = 1.3, cell = null, shadow = null, total = 1, talon = null, held = [];
        const smooth = x => x * x * (3 - 2 * x), g0 = Game.state;
        const settle = () => { left--; state = "gap"; t = 1.1; };
        const scared = () => {
            if (shadow) { shadow.remove(); shadow = null; }
            floatText("Scared it off!"); Sound.tone({ f: 900, f2: 500, d: 0.12, v: 0.05, type: "triangle", boss: true });
            settle();
        };
        mvRun(f, "swoop", {
            update(dt) {
                const z = libZone(), n = g0.puzzle.size, size = z.width / n, g = Game.state;
                t -= dt;
                if (state === "gap" && t <= 0) {
                    if (left <= 0) return false;
                    const pool = mvLetterCells();
                    cell = U.pick(pool.length ? pool : scopeAll());
                    shadow = mvSprite("mv-shadow", "<i></i>");
                    mvTap(shadow, () => { if (state === "warn") scared(); });
                    state = "warn"; t = total = armor ? 2.2 : big ? 1.1 : 1.6;
                    Sound.tone({ f: 200, f2: 400, d: total, v: 0.04, type: "sine", boss: true });
                } else if (state === "warn") {
                    const p = mvCenter(cell), k = 1 - Math.max(0, t) / total;
                    mvPut(shadow, p.x, p.y, size * (1.6 + 1.4 * k), 1, 0, 1);
                    shadow.style.setProperty("--k", String(k));
                    if (t <= 0) { state = "dive"; t = 0.34; talon = mvSprite("mv-talon", TALON_ART); Sound.tone({ f: 900, f2: 200, d: 0.3, v: 0.05, type: "sawtooth", boss: true }); }
                } else if (state === "dive") {
                    const p = mvCenter(cell), q = 1 - Math.max(0, t) / 0.34, e = q * q, W = size * 2.7, H = W * 1.3, y0 = z.top - H, y1 = p.y - H * 0.16;
                    mvPut(talon, p.x, y0 + (y1 - y0) * e, W, 1.3, 0, 1);
                    if (shadow) shadow.style.opacity = String(1 - q * 0.6);
                    if (q >= 1) {
                        state = "clamp"; t = 0.22; talon.classList.add("clamp");
                        const list = [];
                        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const r = cell[0] + dr, c = cell[1] + dc; if (r >= 0 && c >= 0 && r < n && c < n && g.letters[r][c] && libTakeable([r, c])) list.push([r, c]); }
                        held = list.map(([r, c]) => { const el = mvSprite("mv-flyltr", "<b></b>"); el.firstChild.textContent = g.letters[r][c]; return { el, dr: r - cell[0], dc: c - cell[1] }; });
                        if (list.length) bossWipe(list.map(([r, c]) => [r, c, ""]));
                        mvPuff(Game.cellEl(cell[0], cell[1]), ["🪶", "💨"], 6);
                        FX.shake(6, 260);
                        Sound.tone({ f: 500, f2: 120, d: 0.3, v: 0.08, type: "sawtooth", boss: true });
                    }
                } else if (state === "clamp") {
                    const p = mvCenter(cell), W = size * 2.7, H = W * 1.3, y1 = p.y - H * 0.16;
                    mvPut(talon, p.x, y1, W, 1.3, 0, 0.94 + Math.sin(t * 60) * 0.01);
                    for (const h of held) mvPut(h.el, p.x + h.dc * size, p.y + h.dr * size, size * 0.8, 1, 0, 1);
                    if (t <= 0) { state = "lift"; t = 0.9; if (shadow) { shadow.remove(); shadow = null; } }
                } else if (state === "lift") {
                    const p = mvCenter(cell), q = 1 - Math.max(0, t) / 0.9, e = q * q, W = size * 2.7, H = W * 1.3, y1 = p.y - H * 0.16, y2 = z.top - H * 1.3;
                    const cy = y1 + (y2 - y1) * e;
                    mvPut(talon, p.x, cy, W, 1.3, Math.sin(q * 9) * 3, 1);
                    for (const h of held) { const sw = 1 - e * 0.6; mvPut(h.el, p.x + h.dc * size * sw + Math.sin(q * 11 + h.dr) * size * 0.1, cy + H * 0.16 + h.dr * size * sw + size * 0.2 * e, size * 0.8 * (1 - e * 0.4), 1, Math.sin(q * 10 + h.dc) * 16, 1); h.el.style.opacity = String(Math.min(1, (1 - q) * 3)); }
                    if (t <= 0) { talon.remove(); talon = null; for (const h of held) h.el.remove(); held = []; settle(); }
                }
                if (state === "gap" && left <= 0 && t <= 0) return false;
                return true;
            },
            clear() { if (shadow) shadow.remove(); if (talon) talon.remove(); for (const h of held) h.el.remove(); }
        });
    }

    // ---- Grumbleowl: Owl Barrage. Owls cross the board dropping sticks, acorns, rocks and pinecones; each lands in a cloud of smoke and
    // destroys the letter it hits (a rock takes the squares beside it too). Click a falling piece to knock it away; finished words are safe
    const STICK_ART = `<svg viewBox="0 0 64 24" aria-hidden="true"><path d="M3 15 C16 7 40 17 61 8" fill="none" stroke="#2b2233" stroke-width="8" stroke-linecap="round"/><path d="M3 15 C16 7 40 17 61 8" fill="none" stroke="#8a5a30" stroke-width="4.6" stroke-linecap="round"/><path d="M30 12 L40 3 M44 13 L52 19" fill="none" stroke="#2b2233" stroke-width="5" stroke-linecap="round"/><path d="M30 12 L40 3 M44 13 L52 19" fill="none" stroke="#8a5a30" stroke-width="2.4" stroke-linecap="round"/><path d="M8 13 C20 8 36 14 54 9" fill="none" stroke="#c4925a" stroke-width="1.6" stroke-linecap="round" opacity=".8"/></svg>`;
    const ROCK_ART = `<svg viewBox="0 0 48 42" aria-hidden="true"><path d="M4 30 L9 10 L24 3 L40 11 L44 30 L28 39 L12 38Z" fill="#8e949c" stroke="#2b2233" stroke-width="3.2" stroke-linejoin="round"/><path d="M9 10 L24 17 L40 11 M24 17 L28 39 M24 17 L4 30 M24 17 L44 30" fill="none" stroke="#5c626b" stroke-width="2" stroke-linejoin="round"/><path d="M12 14 L22 9" stroke="#c9cfd6" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    const CONE_ART = `<svg viewBox="0 0 40 54" aria-hidden="true"><path d="M20 3 C32 6 37 22 34 36 C32 46 26 51 20 51 C14 51 8 46 6 36 C3 22 8 6 20 3Z" fill="#8a5a30" stroke="#2b2233" stroke-width="3.2" stroke-linejoin="round"/><path d="M8 18 Q20 24 32 18 M7 27 Q20 34 33 27 M9 36 Q20 43 31 36 M13 44 Q20 49 27 44" fill="none" stroke="#4d2f14" stroke-width="2.4" stroke-linecap="round"/><path d="M14 12 Q18 9 22 10" fill="none" stroke="#d6a56a" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    function mvBarrage(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, owlsN = armor ? 3 : big ? 6 : 4, each = big ? 3 : 2, fall = (armor ? 1.5 : big ? 0.9 : 1.15) / (0.95 + k * 0.12), speed = (armor ? 3.6 : big ? 5.2 : 4.3);
        const KINDS = [["stick", STICK_ART, 1.1, 0.34], ["acorn", ACORN_ART, 0.62, 1.2], ["rock", ROCK_ART, 0.8, 0.88], ["cone", CONE_ART, 0.6, 1.35]];
        const owls = Array.from({ length: owlsN }, (_, i) => ({ el: mvSprite("mv-owl fly", OWL_ART), dir: i % 2 ? -1 : 1, lane: 0.08 + Math.random() * 0.5, t: -0.4 - i * 0.6, drops: Array.from({ length: each }, () => 0.2 + Math.random() * 0.6).sort(), made: 0, ph: Math.random() * 6, gone: false }));
        const bits = [];
        let said = false, clock = 0;
        const smoke = (x, y, size, scale) => {
            for (const [dx, dy, d] of [[0, 0, 0], [-0.35, -0.2, 0.18], [0.4, -0.1, 0.3]]) {
                const el = mvSprite("mv-smoke", "<i></i>");
                mvPut(el, x + dx * size * scale, y + dy * size * scale, size * 1.7 * scale, 1, 0, 1);
                el.style.animationDelay = d + "s"; el.style.setProperty("--s", String(0.7 + Math.random() * 0.5));
                setTimeout(() => el.remove(), 3000 + d * 1000);
            }
        };
        const land = b => {
            b.state = "gone"; b.el.remove(); if (b.shade) b.shade.remove();
            const z = libZone(), size = z.width / n, c = mvCenter(b.cell), list = [];
            const cells = b.kind === "rock" ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]];
            for (const [dr, dc] of cells) { const r = b.cell[0] + dr, cc = b.cell[1] + dc; if (r >= 0 && cc >= 0 && r < n && cc < n && g.letters[r][cc] && libTakeable([r, cc])) list.push([r, cc, ""]); }
            if (list.length) bossWipe(list);
            smoke(c.x, c.y, size, b.kind === "rock" ? 1.35 : 1);
            FX.burst({ x: c.x, y: c.y, n: b.kind === "rock" ? 14 : 9, colors: b.kind === "rock" ? ["#8e949c", "#c9cfd6", "#5c626b"] : ["#8a5a30", "#c4925a", "#4d2f14"], shape: "rect", speed: [90, 360], gravity: 600, life: [0.4, 0.9], size: [2, 6] });
            FX.shake(b.kind === "rock" ? 5 : 3, 160);
            Sound.tone({ f: b.kind === "rock" ? 110 : 160, f2: 60, d: 0.28, v: 0.07, type: "square", boss: true });
            if (list.length) Sound.tone({ f: 380, f2: 120, d: 0.2, v: 0.04, type: "sawtooth", boss: true });
        };
        Sound.tone({ f: 340, f2: 270, d: 0.4, v: 0.05, type: "sine", boss: true });
        mvRun(f, "barrage", {
            update(dt) {
                clock += dt;
                const z = libZone(), size = z.width / n, span = z.width + size * 5;
                for (const o of owls) {
                    if (o.gone) continue;
                    o.t += dt;
                    if (o.t < 0) { o.el.style.opacity = "0"; continue; }
                    const q = Math.min(1, o.t * speed * size / span), x = o.dir > 0 ? z.left - size * 2.5 + span * q : z.right + size * 2.5 - span * q, y = z.top + z.height * o.lane - size * 0.3 + Math.sin(clock * 3 + o.ph) * size * 0.14;
                    o.el.style.opacity = "1";
                    mvPut(o.el, x, y, size * 1.9, 0.72, Math.sin(clock * 3 + o.ph) * 4, 1);
                    o.el.querySelector("svg").style.setProperty("scale", o.dir > 0 ? "1 1" : "-1 1");
                    while (o.made < o.drops.length && q >= o.drops[o.made]) {
                        o.made++;
                        const [kind, art, wd, ratio] = KINDS[Math.floor(Math.random() * KINDS.length)];
                        const live = mvLetterCells().filter(([r, c]) => Math.abs(mvCenter([r, c]).x - x) < size * 1.6 && mvCenter([r, c]).y > y + size * 0.5), pool = live.length ? live : mvLetterCells().filter(([r, c]) => mvCenter([r, c]).y > y + size * 0.5), cands = pool.length ? pool : scopeAll(), cell = cands[Math.floor(Math.random() * cands.length)];
                        const b = { kind, el: mvSprite("mv-drip", art), shade: mvSprite("mv-drop", "<i></i>"), cell, x0: x, y0: y + size * 0.4, t: 0, state: "fall", wd, ratio, spin: (Math.random() - 0.5) * 520 };
                        mvTap(b.el, () => { if (b.state !== "fall") return; b.state = "gone"; b.el.remove(); b.shade.remove(); mvPuff(b.el, ["💨", "✨"], 3); Sound.tone({ f: 900, f2: 1300, d: 0.1, v: 0.05, type: "triangle", boss: true }); if (!said) { said = true; floatText("Knocked it away!"); } });
                        bits.push(b);
                        Sound.tone({ f: 300, f2: 200, d: 0.12, v: 0.03, type: "triangle", boss: true });
                    }
                    if (o.t * speed * size >= span) { o.gone = true; o.el.remove(); }
                }
                for (const b of bits) {
                    if (b.state !== "fall") continue;
                    b.t += dt;
                    const q = Math.min(1, b.t / fall), c = mvCenter(b.cell), e = q * q;
                    mvPut(b.el, b.x0 + (c.x - b.x0) * (0.2 + 0.8 * q), b.y0 + (c.y - b.y0) * e, size * b.wd, b.ratio, b.spin * q, 0.6 + 0.4 * Math.min(1, q * 3));
                    mvPut(b.shade, c.x, c.y + size * 0.1, size * (0.3 + 0.9 * q), 0.5, 0, 1); b.shade.style.opacity = String(0.2 + 0.6 * q);
                    if (q >= 1) land(b);
                }
                return !(owls.every(o => o.gone) && bits.every(b => b.state === "gone"));
            },
            clear() { for (const o of owls) o.el.remove(); for (const b of bits) { b.el.remove(); b.shade.remove(); } }
        });
    }
    const THIEF_ART = `<svg viewBox="0 0 72 56" aria-hidden="true"><path d="M52 40 C70 40 72 14 60 6 C66 20 56 24 48 28 Z" fill="#b8742e" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><ellipse cx="34" cy="36" rx="20" ry="14" fill="#c8843a" stroke="#2b2233" stroke-width="3"/><circle cx="20" cy="22" r="11" fill="#c8843a" stroke="#2b2233" stroke-width="3"/><path d="M13 14 L12 6 L19 11 M24 12 L27 5 L28 14" fill="#c8843a" stroke="#2b2233" stroke-width="2.6" stroke-linejoin="round"/><circle cx="16" cy="21" r="2.4" fill="#2b2233"/><circle cx="25" cy="21" r="2.4" fill="#2b2233"/><ellipse cx="20" cy="27" rx="3.4" ry="2.4" fill="#2b2233"/><path d="M22 44 L18 54 M42 46 L46 54" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/></svg>`;
    function mvRaid(f, armor, big) {
        const ids = readyAbilities(f.world).filter(id => usesOf(id) > 0), own = loadout(f.world);
        if (!ids.length) { floatText("Nothing in the stash to steal"); f.me.raid = 0; return; }
        const id = String(U.pick(ids)), el = mvSprite("mv-thief", THIEF_ART), z0 = libZone(), side = Math.random() < 0.5 ? -1 : 1;
        const total = armor ? 6 : big ? 2.6 : 4, home = side < 0 ? -90 : innerWidth + 90;
        let x = home, y = Math.max(90, Math.min(innerHeight - 90, z0.top + z0.height * Math.random())), t = 0, took = false, over = false, away = 0;
        Sound.tone({ f: 900, f2: 1500, d: 0.2, v: 0.05, type: "triangle", boss: true });
        mvTap(el, () => {
            if (over) return;
            over = true; el.classList.add("caught");
            if (took) { if (ownUses()) fight.uses[id] = (fight.uses[id] || 0) + 1; else { data.owned[id] = (data.owned[id] || 0) + 1; save(); } drawAbilityBar(); }
            bossLose(2);
            floatText(took ? "Caught it! You get your use back" : "Caught the thief! The boss loses letters");
            Sound.tone({ f: 600, f2: 1200, d: 0.2, v: 0.07, type: "triangle", boss: true });
            setTimeout(() => mvStop("raid", true), 500);
        });
        mvRun(f, "raid", {
            update(dt) {
                if (over) return true;
                const btn = [...abDock.querySelectorAll(".bp-ab")][Math.max(0, own.indexOf(id))], r = btn ? btn.getBoundingClientRect() : { left: 40, top: innerHeight - 90, width: 80, height: 60 };
                const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
                if (!took) {
                    t += dt;
                    const k = Math.min(1, t / total), e = k * k * (3 - 2 * k);
                    x = home + (tx - home) * e; y += (ty - y) * Math.min(1, dt * 2.4);
                    if (k >= 1) {
                        took = true; spendUse(id); save(); drawAbilityBar();
                        floatText("A squirrel stole " + abilityById[id].name + "! Catch it", false);
                        Sound.tone({ f: 500, f2: 200, d: 0.25, v: 0.07, type: "sawtooth", boss: true });
                    }
                } else { away += dt; x += (side < 0 ? -1 : 1) * 260 * dt; y -= 40 * dt; if (away > 3.2) { floatText("It got away with it", false); return false; } }
                mvPut(el, x, y, 74, 0.78, Math.sin(performance.now() / 70) * 6);
                el.style.opacity = "1";
                return true;
            },
            clear() { el.remove(); }
        });
    }

    // ---------------------------------------------------------------- shared by King Sourgum, the Kraken and the Yeti
    // rubbing: the pointer path travelled while pressed inside a box; true once `need` pixels have been rubbed
    const mvRubNew = need => ({ need, len: 0, lx: 0, ly: 0, has: false });
    function mvRub(st, r, x, y) {
        const inside = mv.ptr.down && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        if (inside && st.has) st.len += Math.hypot(x - st.lx, y - st.ly);
        st.has = inside; st.lx = x; st.ly = y;
        return st.len >= st.need;
    }
    const mvBoxAround = (p, s) => ({ left: p.x - s, right: p.x + s, top: p.y - s, bottom: p.y + s });
    const mvCellSize = () => libZone().width / Game.state.puzzle.size;
    function mvPick(list, k) { const a = [...list], out = []; while (a.length && out.length < k) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; }
    const mvGone = (el, ms = 380) => { el.classList.add("off"); setTimeout(() => el.remove(), ms); };
    const mvBeep = (f1, f2, d = 0.1, v = 0.05, type = "triangle") => Sound.tone({ f: f1, f2, d, v, type, boss: true });

    // ---------------------------------------------------------------- King Sourgum
    //   Sour Splat    goo covers squares (rub each splat clean)
    //   Honey Pools   step in honey and your hands stick (mash keys to pull free)
    //   Gumdrop Rain  gumdrops fall and stick over squares (pop them in the air, rub off the ones that land)
    //   Gum Bubble    a bubble swells with every letter typed outside its word (finish the word first)
    //   Butter Slide  butter makes your letters slip to another square (drag it onto the plate)
    const SPLAT_ART = `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 5 C52 3 58 15 68 18 C80 24 72 38 76 46 C80 58 66 62 60 70 C50 80 40 70 30 74 C16 76 14 62 8 54 C0 42 12 36 10 26 C8 12 26 12 32 8 Z" fill="#9be23a" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><circle cx="29" cy="29" r="5.5" fill="#d9fa8c"/><circle cx="53" cy="47" r="4" fill="#d9fa8c"/><path d="M26 50 Q40 61 54 50" fill="none" stroke="#5e9a1c" stroke-width="3.2" stroke-linecap="round"/><circle cx="30" cy="40" r="2.6" fill="#2b2233"/><circle cx="46" cy="38" r="2.6" fill="#2b2233"/></svg>`;
    function mvSplat(f, armor, big) {
        const k = (f.th && f.th.k) || 0, pool = mvLetterCells(), picks = mvPick(pool.length >= 3 ? pool : scopeAll(), armor ? 3 : big ? 6 : 5);
        const fuse0 = (armor ? 4.6 : big ? 2.6 : 3.4) / (0.9 + k * 0.45);
        const goo = picks.map((cell, i) => ({ cell, id: mvId(cell), el: mvSprite("mv-splat", SPLAT_ART), st: mvRubNew(mvCellSize() * 2.6), done: false, r: Math.random() * 360, wait: 0.3 + i * 0.55, age: 0, eaten: false, live: false }));
        f.goo = mvSet();
        for (const s of goo) s.el.style.opacity = "0";
        Sound.tone({ f: 300, f2: 120, d: 0.4, v: 0.06, type: "sawtooth", boss: true });
        const clean = s => {
            s.done = true; f.goo.delete(s.id); mvGone(s.el);
            const cl = mvCell(s.id);
            if (cl) { cl.classList.remove("mv-sour"); mvPuff(cl, ["🫧", "✨"], 4); }
            mvBeep(700, 1100);
            if (goo.every(q => q.done)) { floatText("All wiped clean!"); bossStun(1.5); mvStop("splat", true); }
        };
        mvRun(f, "splat", {
            onMove(x, y) {
                for (const s of goo) if (s.live && !s.done && mvRub(s.st, mvBoxAround(mvCenter(s.cell), mvCellSize() * 0.8), x, y)) clean(s);
            },
            update(dt) {
                const sz = mvCellSize(), t = performance.now() / 300;
                for (const s of goo) {
                    if (s.done) continue;
                    if (!s.live) {
                        if ((s.wait -= dt) > 0) continue;
                        s.live = true; f.goo.add(s.id);
                        Sound.tone({ f: 160, f2: 70, d: 0.18, v: 0.07, type: "square", boss: true });
                        mvBeep(520, 240, 0.2, 0.04, "sawtooth");
                        const cl = mvCell(s.id); if (cl) mvPuff(cl, ["🫧"], 4);
                    }
                    s.age += dt;
                    const p = mvCenter(s.cell), drop = Math.max(0, 1 - s.age / 0.28), squash = s.age < 0.45 ? 1 + Math.sin(s.age / 0.45 * Math.PI) * 0.22 : 1;
                    mvPut(s.el, p.x, p.y - drop * drop * sz * 3.2, sz * 1.5 * squash, 1 / squash, s.r, 1 + Math.sin(t + s.r) * 0.04);
                    s.el.style.opacity = String(Math.min(1, s.age * 5) * (1 - 0.5 * Math.min(1, s.st.len / s.st.need)));
                    const left = fuse0 - s.age, cl = mvCell(s.id);
                    if (!s.eaten && left < 1.2 && cl) cl.classList.add("mv-sour");
                    if (!s.eaten && left <= 0) {
                        s.eaten = true;
                        const [r, c] = s.cell;
                        if (cl) cl.classList.remove("mv-sour");
                        if (Game.state.letters[r][c] && libTakeable(s.cell)) {
                            bossWipe([[r, c, ""]]);
                            if (cl) mvPuff(cl, ["💥", "🫧"], 6);
                            FX.shake(4, 160);
                            Sound.tone({ f: 420, f2: 90, d: 0.3, v: 0.06, type: "sawtooth", boss: true });
                            Sound.tone({ t: 0.05, f: 900, f2: 300, d: 0.12, v: 0.04, type: "square", boss: true });
                        }
                        s.el.classList.add("hot");
                    }
                }
                return true;
            },
            clear() { for (const s of goo) { s.el.remove(); const cl = mvCell(s.id); if (cl) cl.classList.remove("mv-sour"); } f.goo = null; }
        });
    }
    const HONEY_ART = `<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M50 6 C70 4 90 20 94 40 C98 62 76 76 50 76 C24 76 2 66 6 42 C8 22 28 8 50 6 Z" fill="#f2a516" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="38" cy="26" rx="15" ry="7" fill="#ffd66b" opacity=".85"/><circle cx="68" cy="52" r="5" fill="#ffd66b" opacity=".75"/><circle cx="30" cy="52" r="3.4" fill="#ffd66b" opacity=".75"/></svg>`;
    function mvStruggle(id) {
        const f = fight, p = f && f.honey && f.honey.get(id);
        if (!p) return;
        p.n++;
        U.restart(p.el, "mv-wobble");
        mvBeep(180 + p.n * 40, 150, 0.06, 0.04);
        if (p.n >= p.need) {
            f.honey.delete(id); mvGone(p.el); floatText("Pulled free!"); mvPuff(mvCell(id), ["🍯", "✨"], 3);
            if (!f.honey.size) mvStop("honey", true);
        } else if (p.n === 1) floatText("Stuck in honey: mash any key", false);
    }
    function mvHoney(f, armor, big) {
        const k = (f.th && f.th.k) || 0, grow = (armor ? 3.6 : big ? 1.8 : 2.6) / (0.9 + k * 0.45), cap = armor ? 7 : big ? 13 : 10, need = armor ? 3 : big ? 7 : 5;
        const picks = mvPick(scopeAll(), armor ? 3 : big ? 6 : 4);
        f.honey = new Map();
        const pool = cell => { const id = mvId(cell); if (f.honey.has(id)) return false; f.honey.set(id, { n: 0, need, el: mvSprite("mv-honey", HONEY_ART), cell, age: 0 }); return true; };
        for (const cell of picks) pool(cell);
        const off = mvBoardTap(cell => {
            const cur = Game.state.row + "," + Game.state.col;
            if (f.honey && f.honey.has(cur)) { mvStruggle(cur); return true; }
            return false;
        });
        Sound.tone({ f: 140, f2: 90, d: 0.5, v: 0.06, type: "sine", boss: true });
        let spread = grow;
        mvRun(f, "honey", {
            update(dt) {
                const sz = mvCellSize(), t = performance.now() / 260;
                for (const [id, p] of f.honey) {
                    p.age += dt;
                    const c = mvCenter(p.cell), pop = Math.min(1, p.age * 3.2);
                    mvPut(p.el, c.x, c.y + sz * 0.05, sz * 1.25, 0.8, 0, (0.4 + 0.6 * (1 - Math.pow(1 - pop, 3))) * (1 + Math.sin(t + p.cell[0] * 2 + p.cell[1]) * 0.03));
                }
                if ((spread -= dt) <= 0 && f.honey.size && f.honey.size < cap) {
                    spread = grow;
                    const from = U.pick([...f.honey.values()]).cell;
                    const nbr = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [from[0] + a, from[1] + b]).filter(([r, c]) => r >= 0 && c >= 0 && r < Game.state.puzzle.size && !f.honey.has(r + "," + c) && scopeAll().some(([a, b]) => a === r && b === c));
                    if (nbr.length) {
                        const to = U.pick(nbr);
                        if (pool(to)) { Sound.tone({ f: 130, f2: 190, d: 0.22, v: 0.05, type: "sine", boss: true }); const cl = mvCell(mvId(to)); if (cl) mvPuff(cl, ["🍯"], 3); }
                    }
                }
                return f.honey.size > 0;
            },
            expire() {
                const g = Game.state, picks = [...f.honey.values()].map(p => p.cell).filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
                if (!picks.length) return;
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), ["🍯"], 4);
                Sound.tone({ f: 200, f2: 70, d: 0.45, v: 0.055, type: "sawtooth", boss: true });
                floatText("The honey set and took your letters");
            },
            clear() { off(); for (const p of (f.honey ? f.honey.values() : [])) p.el.remove(); f.honey = null; }
        });
    }
    function mvDrops(f, armor, big) {
        const k = (f.th && f.th.k) || 0, total = armor ? 4 : big ? 8 : 6, fall = (armor ? 2.2 : big ? 1.1 : 1.6) / (0.9 + k * 0.3), drops = [], colors = ["#ff5d8f", "#4fc3ff", "#ffe14d", "#9be23a", "#ff9a3d"];
        f.drops = mvSet();
        let spawn = 0.7, made = 0;
        mvRun(f, "gumdrops", {
            update(dt) {
                const sz = mvCellSize(), z = libZone();
                if (made < total && (spawn -= dt) <= 0) {
                    spawn = (armor ? 1.1 : 0.85) / (0.9 + k * 0.3);
                    const live = mvLetterCells(), cell = mvPick(live.length >= 2 ? live : scopeAll(), 1)[0], col = colors[made % colors.length];
                    const el = mvSprite("mv-gumdrop", `<svg viewBox="0 0 50 50" aria-hidden="true"><path d="M5 42 C5 14 18 5 25 5 C32 5 45 14 45 42 Z" fill="${col}" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M13 31 C13 21 17 15 22 12" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".75"/></svg>`);
                    const d = { el, cell, id: mvId(cell), t: 0, state: "fall", st: mvRubNew(sz * 2.8), col };
                    mvTap(el, () => { if (d.state === "fall") { d.state = "gone"; mvGone(el); mvPuff(el, ["💥", "🍬"], 4); mvBeep(900, 1400); } });
                    drops.push(d); made++;
                    mvBeep(500, 300, 0.08, 0.03);
                }
                for (const d of drops) {
                    if (d.state === "gone") continue;
                    const p = mvCenter(d.cell);
                    if (d.state === "fall") {
                        d.t += dt;
                        const kk = Math.min(1, d.t / fall), y0 = z.top - 50, cl = mvCell(d.id);
                        if (cl && kk > 0.45) cl.classList.add("mv-aimed");
                        mvPut(d.el, p.x, y0 + (p.y - y0) * kk * kk, sz * 0.85, 1, kk * 40 - 20, 1);
                        if (kk >= 1) {
                            d.state = "stuck"; f.drops.add(d.id); d.el.classList.add("stuck");
                            const [r, c] = d.cell;
                            if (cl) cl.classList.remove("mv-aimed");
                            if (Game.state.letters[r][c] && libTakeable(d.cell)) { bossWipe([[r, c, ""]]); FX.shake(3, 130); }
                            mvBeep(160, 90, 0.12, 0.07, "square"); mvBeep(900, 200, 0.1, 0.04, "sawtooth");
                            if (cl) { mvPuff(cl, ["🍬", "💥"], 5); FX.ring({ x: p.x, y: p.y, color: d.col, r0: sz * 0.3, r1: sz * 1.5, dur: 0.4, width: 5 }); }
                        }
                    } else mvPut(d.el, p.x, p.y, sz * 1.2, 1, 0, 1);
                }
                return !(made >= total && drops.every(d => d.state === "gone"));
            },
            onMove(x, y) {
                for (const d of drops) if (d.state === "stuck" && mvRub(d.st, mvBoxAround(mvCenter(d.cell), mvCellSize() * 0.7), x, y)) { d.state = "gone"; f.drops.delete(d.id); mvGone(d.el); mvPuff(mvCell(d.id), ["🫧", "✨"], 3); mvBeep(700, 1100); }
            },
            clear() { for (const d of drops) { d.el.remove(); const cl = mvCell(d.id); if (cl) cl.classList.remove("mv-aimed"); } f.drops = null; }
        });
    }
    function mvBloat(f, armor, big) {
        const e = currentMyEntry();
        if (!e) { f.me.bloat = 0; return; }
        const k = (f.th && f.th.k) || 0, list = Game.cellsOf(e), ids = list.map(mvId), limit = armor ? 8 : big ? 4 : 5, seep = (armor ? 3.4 : big ? 1.8 : 2.6) / (0.9 + k * 0.45);
        const el = mvSprite("mv-bubble", `<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="mvbb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9fcf" stop-opacity=".38"/><stop offset="1" stop-color="#ff5fae" stop-opacity=".5"/></radialGradient></defs><ellipse cx="50" cy="30" rx="47" ry="26" fill="url(#mvbb)" stroke="#d4488f" stroke-width="3"/><ellipse cx="30" cy="17" rx="14" ry="5" fill="#fff" opacity=".7"/><ellipse cx="74" cy="42" rx="7" ry="3" fill="#fff" opacity=".4"/></svg><b></b>`);
        let n = 0, drip = seep, clock = 0;
        const burst = () => {
            const mid = list[Math.floor(list.length / 2)], g = Game.state, hits = [];
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const r = mid[0] + dr, c = mid[1] + dc; if (r >= 0 && c >= 0 && r < g.puzzle.size && c < g.puzzle.size && g.letters[r][c] && libTakeable([r, c])) hits.push([r, c, ""]); }
            if (hits.length) bossWipe(hits);
            const p = mvCenter(mid), sz = mvCellSize();
            mvPuff(Game.cellEl(mid[0], mid[1]), ["🫧", "🩷", "💥"], 10); FX.shake(8, 300);
            FX.ring({ x: p.x, y: p.y, color: "#ff7ab8", r0: sz * 0.5, r1: sz * 3, dur: 0.55, width: 9 }); FX.ring({ x: p.x, y: p.y, color: "#ffffff", r0: sz * 0.3, r1: sz * 1.8, dur: 0.38, width: 5 });
            mvBeep(500, 90, 0.3, 0.08, "sawtooth"); mvBeep(1200, 300, 0.12, 0.05, "square");
            floatText("The bubble burst over your board!", false);
            mvStop("bloat", true);
        };
        mvRun(f, "bloat", {
            typed(row, col) {
                if (ids.includes(row + "," + col)) return;
                n++;
                mvBeep(400 + n * 90, 420 + n * 90, 0.07, 0.04);
                if (n >= limit) burst();
            },
            update(dt) {
                clock += dt;
                const g = Game.state, sz = mvCellSize();
                if (list.every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])) { floatText("Popped it safely!"); bossBlind(2); mvPuff(el, ["💥", "🫧"], 8); mvBeep(900, 1500); return false; }
                if ((drip -= dt) <= 0) { drip = seep; n++; mvBeep(300 + n * 70, 330 + n * 70, 0.09, 0.03, "sine"); if (n >= limit) { burst(); return true; } }
                const a = mvCenter(list[0]), b = mvCenter(list[list.length - 1]), w = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) + sz * 1.1, h = sz * 1.1;
                const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y), grow = 1 + n * 0.14 + Math.sin(clock * (4 + n)) * 0.015 * (1 + n);
                mvPut(el, (a.x + b.x) / 2, (a.y + b.y) / 2, horiz ? w : h, horiz ? h / w : w / h, 0, grow);
                el.lastChild.textContent = n + "/" + limit;
                return true;
            },
            clear() { el.remove(); }
        });
    }
    const BUTTER_ART = `<svg viewBox="0 0 70 50" aria-hidden="true"><path d="M6 22 L20 8 H64 V34 L50 46 H6 Z" fill="#ffe27a" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M6 22 H50 V46 M50 22 L64 8" fill="none" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M14 30 Q22 27 36 30" fill="none" stroke="#fff6c4" stroke-width="3" stroke-linecap="round"/></svg>`;
    const PLATE_ART = `<svg viewBox="0 0 90 50" aria-hidden="true"><ellipse cx="45" cy="30" rx="42" ry="16" fill="#e9eef7" stroke="#2b2233" stroke-width="3.5"/><ellipse cx="45" cy="28" rx="28" ry="9" fill="#cfd8ea" stroke="#2b2233" stroke-width="2.4"/></svg>`;
    function mvButter(f, armor, big) {
        const g = Game.state, k = (f.th && f.th.k) || 0, e = currentMyEntry(), el = mvSprite("mv-butter", BUTTER_ART), plate = mvSprite("mv-plate", PLATE_ART);
        const word = e ? Game.cellsOf(e) : scopeAll().filter(([r]) => r === g.row);
        let at = Math.max(0, word.findIndex(([r, c]) => r === g.row && c === g.col)), held = false, hx = 0, hy = 0, px = 0, py = 0, ready = false, hop = (armor ? 3 : big ? 1.5 : 2.2) / (0.9 + k * 0.45);
        let slide = hop;
        const cellNow = () => word[at];
        const plateAt = () => { const z = libZone(); return { x: z.left + z.width / 2, y: Math.min(innerHeight - 40, z.bottom + 44) }; };
        mvDrag(el, {
            start: () => { held = true; },
            move: (x, y) => { hx = x; hy = y; },
            end: (x, y) => {
                held = false;
                const p = plateAt();
                if (Math.hypot(x - p.x, y - p.y) < 80) { floatText("Butter on the plate!"); bossStun(1.5); mvBeep(500, 900); mvStop("butter", true); }
            }
        });
        Sound.tone({ f: 200, f2: 120, d: 0.3, v: 0.06, type: "sine", boss: true });
        mvRun(f, "butter", {
            typed(row, col, letter) {
                const cell = cellNow();
                if (!cell || row !== cell[0] || col !== cell[1] || !letter) return;
                const free = word.filter(([r, c]) => !(r === row && c === col) && !Game.isLocked(r, c));
                if (!free.length) return;
                const to = mvPick(free, 1)[0];
                bossWipe([[row, col, ""], [to[0], to[1], letter]]);
                floatText("It slipped!", false); mvBeep(500, 200, 0.12, 0.05);
                mvPuff(Game.cellEl(row, col), ["✨"], 3);
            },
            update(dt) {
                const sz = mvCellSize(), c = mvCenter(cellNow()), p = plateAt();
                if (!ready) { px = c.x; py = c.y; ready = true; }
                if (!held && (slide -= dt) <= 0) {
                    slide = hop; at = (at + 1) % word.length;
                    mvBeep(300, 190, 0.1, 0.04, "sine");
                    const cl = Game.cellEl(word[at][0], word[at][1]); if (cl) mvPuff(cl, ["✨"], 2);
                }
                const kk = 1 - Math.pow(0.002, dt);
                px += (c.x - px) * kk; py += (c.y - py) * kk;
                if (held) mvPut(el, hx, hy, sz * 1.3, 0.72, -8, 1.1); else mvPut(el, px, py, sz * 1.3, 0.72, -8 + Math.sin(performance.now() / 160) * 3, 1);
                mvPut(plate, p.x, p.y, 96, 0.55, 0, 1);
                return true;
            },
            expire() {
                const free = word.filter(([r, c]) => g.letters[r][c] && libTakeable([r, c]));
                if (free.length < 2) return;
                const letters = free.map(([r, c]) => g.letters[r][c]);
                let rot = letters.map((_, i) => letters[(i + 1) % letters.length]);
                bossWipe(free.map(([r, c], i) => [r, c, rot[i]]));
                for (const [r, c] of free) mvPuff(Game.cellEl(r, c), ["✨"], 3);
                Sound.tone({ f: 400, f2: 150, d: 0.4, v: 0.05, type: "triangle", boss: true });
                floatText("The butter melted and your letters slid");
            },
            clear() { el.remove(); plate.remove(); }
        });
    }

    // ---------------------------------------------------------------- Kraken
    //   Tentacle Grab    a tentacle seizes a word (drag its tip away)
    //   Whirlpool Drain  a whirlpool swallows letters (drag the cork into its eye)
    //   Crab Invasion    crabs pinch squares shut (swipe each off)
    //   Riptide          a current drags a row sideways (finish the row to anchor it)
    //   Crush Depth      the board is squeezed by wrong letters (right letters ease it)
    const TIP_ART = `<svg viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="30" fill="#9a5cc4" stroke="#2b2233" stroke-width="3.5"/><circle cx="22" cy="24" r="6" fill="#e9c8ff" stroke="#2b2233" stroke-width="2.2"/><circle cx="46" cy="22" r="5" fill="#e9c8ff" stroke="#2b2233" stroke-width="2.2"/><circle cx="48" cy="44" r="6" fill="#e9c8ff" stroke="#2b2233" stroke-width="2.2"/><circle cx="24" cy="46" r="5" fill="#e9c8ff" stroke="#2b2233" stroke-width="2.2"/><circle cx="35" cy="35" r="5" fill="#e9c8ff" stroke="#2b2233" stroke-width="2.2"/></svg>`;
    function mvTentacle(f, armor, big) {
        const e = currentMyEntry();
        if (!e) { f.me.tentacle = 0; return; }
        const list = Game.cellsOf(e), shown = mvSet(), pull = armor ? 110 : big ? 210 : 150, side = Math.random() < 0.5 ? -1 : 1, squeeze = (armor ? 4.4 : big ? 2.2 : 3.2) / (0.9 + ((f.th && f.th.k) || 0) * 0.45);
        f.tent = mvSet();
        for (const c of list) f.tent.add(mvId(c));
        const wrap = mvSprite("mv-tent", `<svg xmlns="http://www.w3.org/2000/svg"><path class="o"></path><path class="i"></path></svg>`), tip = mvSprite("mv-tip", TIP_ART), po = wrap.querySelector(".o"), pi = wrap.querySelector(".i"), svg = wrap.querySelector("svg");
        let dx = 0, dy = 0, held = false, sq = squeeze;
        const centre = () => { const a = mvCenter(list[0]), b = mvCenter(list[list.length - 1]); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
        const free = () => { floatText("Pulled free!"); bossStun(1.5); mvBeep(300, 900, 0.2, 0.06); mvStop("tentacle", true); };
        mvDrag(tip, {
            start: () => { held = true; },
            move: (x, y) => { const c = centre(); dx = x - c.x; dy = y - c.y; if (Math.hypot(dx, dy) > pull) free(); },
            end: () => { held = false; dx = dy = 0; }
        });
        Sound.tone({ f: 90, f2: 60, d: 0.7, v: 0.08, type: "sawtooth", boss: true });
        mvRun(f, "tentacle", {
            update(dt) {
                const c = centre(), sz = mvCellSize(), t = performance.now() / 260, tx = c.x + dx, ty = c.y + dy, bx = side < 0 ? -50 : innerWidth + 50, by = Math.min(innerHeight - 20, c.y + 180);
                svg.setAttribute("viewBox", "0 0 " + innerWidth + " " + innerHeight);
                const d = `M ${bx} ${by} C ${bx + (tx - bx) * 0.45} ${by + Math.sin(t) * 40 - 60}, ${tx - (tx - bx) * 0.3} ${ty + 70 + Math.cos(t) * 30}, ${tx} ${ty}`;
                po.setAttribute("d", d); pi.setAttribute("d", d);
                mvPut(tip, tx, ty, sz * 1.15, 1, Math.sin(t * 1.4) * 8, (held ? 1.15 : 1) + (sq < 0.7 ? Math.sin(t * 14) * 0.06 : 0));
                mvSync(shown, f.tent, "mv-grab");
                if ((sq -= dt) <= 0) {
                    sq = squeeze;
                    const g = Game.state, cell = some(list.filter(([r, cc]) => g.letters[r][cc] && libTakeable([r, cc])), 1)[0];
                    if (cell) {
                        bossWipe([[cell[0], cell[1], ""]]);
                        mvPuff(Game.cellEl(cell[0], cell[1]), ["💧", "💥"], 5); FX.shake(4, 160);
                        mvBeep(140, 60, 0.3, 0.07, "sawtooth"); mvBeep(900, 300, 0.08, 0.04, "square");
                    }
                }
                return true;
            },
            clear() { wrap.remove(); tip.remove(); mvSync(shown, mvSet(), "mv-grab"); f.tent = null; }
        });
    }
    const VORTEX_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="rgba(20,60,120,.55)" stroke="#2b2233" stroke-width="3"/><path d="M50 50 m0 -40 a40 40 0 0 1 40 40 M50 50 m0 -28 a28 28 0 0 0 -28 28 M50 50 m0 28 a28 28 0 0 0 28 -28 M50 50 m-40 0 a40 40 0 0 0 40 40 M50 50 m0 -14 a14 14 0 0 1 14 14" fill="none" stroke="#bfe6ff" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#031428"/></svg>`;
    const CORK_ART = `<svg viewBox="0 0 50 60" aria-hidden="true"><path d="M8 8 H42 L38 54 H12 Z" fill="#d9a066" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M14 20 H36 M15 34 H35" stroke="#a8743a" stroke-width="3" stroke-linecap="round"/></svg>`;
    function mvDrain(f, armor, big) {
        const vortex = mvSprite("mv-vortex", VORTEX_ART), cork = mvSprite("mv-cork", CORK_ART), spread = (armor ? 0.15 : big ? 0.36 : 0.24) * (0.85 + ((f.th && f.th.k) || 0) * 0.5);   // cells of reach gained a second, faster against harder bosses
        const flying = [];
        let held = false, hx = 0, hy = 0, rot = 0, elapsed = 0, plugged = 0, home = null;
        const centre = () => { const z = libZone(); return { x: z.left + z.width / 2, y: z.top + z.height / 2 }; };
        const radius = () => Math.min(mvCellSize() * (1.1 + elapsed * spread), mvCellSize() * Game.state.puzzle.size * 0.5);
        mvDrag(cork, {
            start: () => { if (plugged) return false; held = true; },
            move: (x, y) => { hx = x; hy = y; },
            end: (x, y) => {
                held = false;
                if (plugged) return;
                const c = centre();
                if (Math.hypot(x - c.x, y - c.y) < radius() * 0.95) { plugged = 0.6; home = { x, y }; floatText("Plugged the drain!"); bossStun(2); mvBeep(200, 700, 0.3, 0.07); }
            }
        });
        Sound.tone({ f: 220, f2: 70, d: 0.8, v: 0.07, type: "sine", boss: true });
        mvRun(f, "plughole", {
            update(dt) {
                const g = Game.state, z = libZone(), sz = mvCellSize(), c = centre();
                rot += (260 + elapsed * 22) * dt;
                if (!plugged) elapsed += dt;
                const R = radius(), shrink = plugged ? Math.max(0, plugged / 0.6) : 1;
                mvPut(vortex, c.x, c.y, R * 2.15 * shrink, 1, rot, 1);
                // everything inside its reach is pulled in: the letter leaves its square and spirals down the drain
                if (!plugged) for (const cell of mvLetterCells()) {
                    const p = mvCenter(cell);
                    if (Math.hypot(p.x - c.x, p.y - c.y) > R) continue;
                    const el = mvSprite("mv-flyltr", "<b></b>");
                    el.querySelector("b").textContent = g.letters[cell[0]][cell[1]];
                    el.style.fontSize = Math.round(sz * 0.5) + "px";
                    bossWipe([[cell[0], cell[1], ""]]);
                    flying.push({ el, x0: p.x, y0: p.y, t: 0, spin: Math.random() < 0.5 ? 1 : -1 });
                    mvBeep(300 + Math.random() * 120, 120, 0.2, 0.04);
                }
                for (let i = flying.length - 1; i >= 0; i--) {
                    const fl = flying[i];
                    fl.t += dt / 0.8;
                    if (fl.t >= 1) { fl.el.remove(); flying.splice(i, 1); continue; }
                    const e = fl.t * fl.t, a = fl.spin * fl.t * 5.2, dx = (fl.x0 - c.x) * (1 - e), dy = (fl.y0 - c.y) * (1 - e);
                    mvPut(fl.el, c.x + dx * Math.cos(a) - dy * Math.sin(a), c.y + dx * Math.sin(a) + dy * Math.cos(a), sz * 0.8, 1, fl.t * 540 * fl.spin, 1 - e * 0.85);
                    fl.el.style.opacity = String(1 - Math.max(0, fl.t - 0.8) * 5);
                }
                if (plugged) {
                    plugged -= dt;
                    const k = Math.max(0, plugged / 0.6);
                    mvPut(cork, c.x + (home.x - c.x) * k, c.y + (home.y - c.y) * k, sz * 0.8 * k, 1.2, 12, 1);
                    return plugged > 0;
                }
                if (held) mvPut(cork, hx, hy, sz * 0.8, 1.2, 12, 1.12); else mvPut(cork, Math.max(40, z.left - 8), Math.min(innerHeight - 44, z.bottom + 36), sz * 0.8, 1.2, 12, 1);
                return true;
            },
            clear() { mvGone(vortex, 500); cork.remove(); for (const fl of flying) fl.el.remove(); }
        });
    }
    const CRAB_ART = `<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M14 30 L2 22 M14 38 L1 40 M66 30 L78 22 M66 38 L79 40 M24 48 L16 58 M56 48 L64 58" stroke="#2b2233" stroke-width="3.5" stroke-linecap="round"/><path d="M10 22 C2 10 14 4 20 14 Z M70 22 C78 10 66 4 60 14 Z" fill="#ff7358" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><ellipse cx="40" cy="34" rx="28" ry="20" fill="#ff7358" stroke="#2b2233" stroke-width="3.5"/><circle cx="30" cy="22" r="6" fill="#fff" stroke="#2b2233" stroke-width="2.4"/><circle cx="50" cy="22" r="6" fill="#fff" stroke="#2b2233" stroke-width="2.4"/><circle cx="31" cy="23" r="2.6" fill="#2b2233"/><circle cx="49" cy="23" r="2.6" fill="#2b2233"/><path d="M28 40 Q40 48 52 40" fill="none" stroke="#2b2233" stroke-width="3" stroke-linecap="round"/></svg>`;
    function mvCrabs(f, armor, big) {
        const scope = mvSet();
        for (const c of scopeAll()) scope.add(mvId(c));
        f.pinch = mvSet();
        const crabs = mvPick(scopeAll(), armor ? 3 : big ? 6 : 4).map(cell => ({ el: mvSprite("mv-crab", CRAB_ART), cell: [cell[0], cell[1]], t: 0.4 + Math.random(), px: 0, py: 0, ready: false, st: mvRubNew(34), done: false, dir: Math.random() < 0.5 ? -1 : 1 }));
        Sound.tone({ f: 800, f2: 500, d: 0.3, v: 0.05, type: "square", boss: true });
        mvRun(f, "crabs", {
            onMove(x, y) {
                const sz = mvCellSize();
                for (const cr of crabs) if (!cr.done && mvRub(cr.st, mvBoxAround({ x: cr.px, y: cr.py }, sz * 0.7), x, y)) {
                    cr.done = true; cr.el.classList.add("flung"); setTimeout(() => cr.el.remove(), 450); mvBeep(900, 300, 0.1, 0.05);
                    if (crabs.every(q => q.done)) { floatText("Crabs everywhere, then none!"); bossStun(1.5); mvStop("crabs", true); }
                }
            },
            update(dt) {
                const sz = mvCellSize(), k = 1 - Math.pow(0.001, dt);
                f.pinch.clear();
                for (const cr of crabs) {
                    if (cr.done) continue;
                    const c = mvCenter(cr.cell);
                    if (!cr.ready) { cr.px = c.x; cr.py = c.y; cr.ready = true; }
                    cr.px += (c.x - cr.px) * k; cr.py += (c.y - cr.py) * k;
                    f.pinch.add(mvId(cr.cell));
                    mvPut(cr.el, cr.px, cr.py - Math.abs(Math.sin(performance.now() / 120 + cr.dir)) * sz * 0.05, sz * 1.05, 0.75, Math.sin(performance.now() / 90 + cr.dir) * 7, 1);
                    if ((cr.t -= dt) <= 0) {
                        cr.t = (armor ? 2.6 : big ? 1.3 : 1.9) / (0.9 + ((f.th && f.th.k) || 0) * 0.45);
                        const [pr, pc] = cr.cell;
                        if (Game.state.letters[pr][pc] && libTakeable(cr.cell)) {
                            bossWipe([[pr, pc, ""]]);
                            U.restart(cr.el, "mv-snap");
                            mvPuff(Game.cellEl(pr, pc), ["💥"], 3);
                            mvBeep(700, 250, 0.1, 0.06);
                        }
                        let nx = [cr.cell[0], cr.cell[1] + cr.dir];
                        if (!scope.has(mvId(nx))) { cr.dir = -cr.dir; nx = [cr.cell[0], cr.cell[1] + cr.dir]; }
                        if (scope.has(mvId(nx))) cr.cell = nx;
                    }
                }
                return true;
            },
            clear() { for (const cr of crabs) cr.el.remove(); f.pinch = null; }
        });
    }
    function mvCurrent(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, byRow = [];
        for (let r = 0; r < n; r++) { const cells = scopeAll().filter(([a]) => a === r).sort((a, b) => a[1] - b[1]); if (cells.filter(([a, b]) => g.letters[a][b] && !Game.isLocked(a, b)).length >= 2) byRow.push(cells); }
        if (!byRow.length) { f.me.current = 0; floatText("The current finds nothing to pull"); return; }
        const cells = mvPick(byRow, 1)[0], band = mvSprite("mv-current", "<i></i>"), period = armor ? 3.8 : big ? 2.1 : 2.9;
        let t = 1.3, shifts = 0;
        Sound.tone({ f: 200, f2: 400, d: 0.6, v: 0.06, type: "sine", boss: true });
        mvRun(f, "current", {
            update(dt) {
                const a = mvCenter(cells[0]), b = mvCenter(cells[cells.length - 1]), sz = mvCellSize(), w = b.x - a.x + sz * 1.1, h = sz * 1.05;
                mvPut(band, (a.x + b.x) / 2, a.y, w, h / w, 0, 1);
                if (shifts > 0 && cells.every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])) { floatText("Anchored the row!"); bossLose(1); mvBeep(500, 900); return false; }
                if ((t -= dt) <= 0) {
                    t = period; shifts++;
                    const free = cells.filter(([r, c]) => !Game.isLocked(r, c)), letters = free.map(([r, c]) => g.letters[r][c]);
                    if (free.length > 1) { bossWipe(free.map(([r, c], i) => [r, c, letters[(i + letters.length - 1) % letters.length]])); mvBeep(260, 190, 0.25, 0.05, "sine"); }
                }
                return true;
            },
            clear() { band.remove(); }
        });
    }
    function mvCrush(f, armor, big) {
        const board = document.getElementById("board");
        let s = 0.9;
        Sound.tone({ f: 120, f2: 50, d: 0.9, v: 0.08, type: "sine", boss: true });
        mvRun(f, "crush", {
            typed(row, col, letter, right) { s = Math.min(1, s + (right ? 0.07 : -(armor ? 0.06 : big ? 0.14 : 0.1))); },
            update(dt) {
                s -= (armor ? 0.008 : big ? 0.02 : 0.014) * dt;
                if (s <= 0.52) {
                    const hits = mvPick(mvLetterCells(), 3).map(([r, c]) => [r, c, ""]);
                    if (hits.length) bossWipe(hits);
                    s = 0.8; floatText("Crushed! Letters lost", false); FX.shake(8, 300); mvBeep(160, 60, 0.3, 0.08, "sawtooth");
                }
                board.style.scale = s.toFixed(3);
                return true;
            },
            clear() { board.style.scale = ""; }
        });
    }

    // ---------------------------------------------------------------- Yeti
    //   Ice Cubes    squares frozen in ice (press the right letter 3 times)
    //   Snowdrift    drifts lock whole columns (drop the shovel on each)
    //   Icicle Fall  icicles drop on columns (snap them off first)
    //   Cold Hands   a cold meter fills as you type (click the warmer)
    //   Ice Plates   the board splits into plates that drift (drag each back)
    function mvCubeHit(id, letter) {
        const f = fight, c = f.cubes.get(id), g = Game.state, [r, col] = id.split(",").map(Number);
        if (letter !== g.puzzle.solution[r][col]) return "cube";
        c.n++;
        mvBeep(1400 - c.n * 200, 900, 0.08, 0.05);
        if (c.n < c.need) return "cube";
        f.cubes.delete(id); mvPuff(mvCell(id), ["🧊", "❄️", "✨"], 5); mvBeep(600, 1400, 0.15, 0.06);
        if (!f.cubes.size) { floatText("Thawed it all!"); bossStun(1.5); mvStop("cubes", true); }
        return null;
    }
    function mvCubes(f, armor, big) {
        const picks = mvPick(scopeAll(), armor ? 4 : big ? 8 : 6), shown = mvSet();
        f.cubes = new Map();
        for (const cell of picks) f.cubes.set(mvId(cell), { n: 0, need: armor ? 2 : 3 });
        Sound.tone({ f: 1500, f2: 600, d: 0.5, v: 0.05, type: "triangle", boss: true });
        mvRun(f, "cubes", {
            update() {
                const now = mvSet();
                for (const [id, c] of f.cubes) { now.add(id); const cl = mvCell(id); if (cl) cl.dataset.crack = String(c.n); }
                mvSync(shown, now, "mv-cube");
                return f.cubes.size > 0;
            },
            clear() { mvSync(shown, mvSet(), "mv-cube"); document.querySelectorAll("#board [data-crack]").forEach(n => n.removeAttribute("data-crack")); f.cubes = null; }
        });
    }
    const DRIFT_ART = `<svg viewBox="0 0 60 200" preserveAspectRatio="none" aria-hidden="true"><path d="M30 2 C46 2 52 22 56 50 L58 198 H2 L4 50 C8 22 14 2 30 2 Z" fill="#f2f8ff" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M14 40 Q24 30 34 42 M10 90 Q26 78 46 92 M12 140 Q28 128 48 142" fill="none" stroke="#bcd4ee" stroke-width="3" stroke-linecap="round"/></svg>`;
    const SHOVEL_ART = `<svg viewBox="0 0 50 80" aria-hidden="true"><rect x="22" y="2" width="6" height="42" rx="3" fill="#a8743a" stroke="#2b2233" stroke-width="2.6"/><rect x="14" y="0" width="22" height="7" rx="3.5" fill="#a8743a" stroke="#2b2233" stroke-width="2.6"/><path d="M8 42 H42 L38 74 Q25 82 12 74 Z" fill="#c9d4e0" stroke="#2b2233" stroke-width="3.4" stroke-linejoin="round"/></svg>`;
    function mvDrifts(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, cols = mvPick([...Array(n).keys()], armor ? 2 : big ? 4 : 3), shown = mvSet(), shovel = mvSprite("mv-shovel", SHOVEL_ART);
        const drifts = cols.map((c, i) => ({ c, el: mvSprite("mv-drift", DRIFT_ART), delay: 0.8 + i * 2.2, on: false, cleared: false }));
        f.drift = mvSet();
        let held = false, hx = 0, hy = 0;
        const colX = c => { const z = libZone(); return z.left + (c + 0.5) * z.width / n; };
        mvDrag(shovel, {
            start: () => { held = true; },
            move: (x, y) => { hx = x; hy = y; },
            end: (x, y) => {
                held = false;
                const z = libZone(), sz = mvCellSize();
                for (const d of drifts) if (d.on && !d.cleared && Math.abs(x - colX(d.c)) < sz * 0.95 && y > z.top - 30 && y < z.bottom + 30) {
                    d.cleared = true; mvGone(d.el);
                    for (const [r, c] of scopeAll()) if (c === d.c) f.drift.delete(r + "," + c);
                    mvPuff(shovel, ["❄️", "✨"], 4); mvBeep(500, 800, 0.1, 0.05);
                }
            }
        });
        Sound.tone({ f: 140, f2: 100, d: 0.6, v: 0.06, type: "sine", boss: true });
        mvRun(f, "drifts", {
            update(dt) {
                const z = libZone(), sz = mvCellSize();
                for (const d of drifts) {
                    if (!d.on && !d.cleared && (d.delay -= dt) <= 0) {
                        d.on = true;
                        for (const [r, c] of scopeAll()) if (c === d.c && !Game.isLocked(r, c)) f.drift.add(r + "," + c);
                        mvBeep(180, 110, 0.4, 0.06, "sine");
                    }
                    if (d.on && !d.cleared) mvBox(d.el, colX(d.c) - sz * 0.55, z.top, sz * 1.1, z.height);
                    else if (!d.on) d.el.style.opacity = "0";
                }
                mvSync(shown, f.drift, "mv-snow");
                if (held) mvPut(shovel, hx, hy, sz * 0.8, 1.6, 20, 1.1); else mvPut(shovel, Math.min(innerWidth - 40, z.right - 10), Math.min(innerHeight - 56, z.bottom + 48), sz * 0.8, 1.6, 20, 1);
                return !drifts.every(d => d.cleared);
            },
            clear() { for (const d of drifts) d.el.remove(); shovel.remove(); mvSync(shown, mvSet(), "mv-snow"); f.drift = null; }
        });
    }
    const ICICLE_ART = `<svg viewBox="0 0 40 100" aria-hidden="true"><path d="M3 2 H37 L24 96 Q20 102 16 96 Z" fill="#bfe8ff" stroke="#2b2233" stroke-width="3.4" stroke-linejoin="round"/><path d="M11 10 L17 70" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/></svg>`;
    function mvIcicles(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, cols = mvPick([...Array(n).keys()], armor ? 3 : big ? 6 : 4);
        const ices = cols.map((c, i) => ({ c, el: mvSprite("mv-icicle", ICICLE_ART), wait: 0.5 + i * 0.9, t: 0, life: armor ? 3.8 : big ? 2.1 : 2.9, state: "wait", y: 0 }));
        for (const ic of ices) { ic.el.style.opacity = "0"; mvTap(ic.el, () => { if (ic.state === "hang") { ic.state = "gone"; mvGone(ic.el); mvPuff(ic.el, ["❄️", "💥"], 4); mvBeep(1200, 1800, 0.08, 0.05); } }); }
        Sound.tone({ f: 1700, f2: 900, d: 0.4, v: 0.04, type: "triangle", boss: true });
        mvRun(f, "icicles", {
            update(dt) {
                const z = libZone(), sz = mvCellSize();
                for (const ic of ices) {
                    const x = z.left + (ic.c + 0.5) * z.width / n;
                    if (ic.state === "wait") { if ((ic.wait -= dt) <= 0) { ic.state = "hang"; ic.el.style.opacity = "1"; mvBeep(1500, 1300, 0.06, 0.03); } }
                    else if (ic.state === "hang") {
                        ic.t += dt;
                        const shake = ic.t > ic.life - 1 ? Math.sin(ic.t * 60) * 3 : 0;
                        mvPut(ic.el, x + shake, z.top + sz * 0.3, sz * 0.5, 2.5, 0, 1);
                        if (ic.t >= ic.life) { ic.state = "fall"; ic.t = 0; }
                    } else if (ic.state === "fall") {
                        ic.t += dt;
                        let tr = -1;
                        for (let r = 0; r < n && tr < 0; r++) if (g.letters[r] && g.letters[r][ic.c] && libTakeable([r, ic.c])) tr = r;
                        const ty = tr >= 0 ? mvCenter([tr, ic.c]).y : z.bottom, k = Math.min(1, ic.t / 0.22), y = z.top + sz * 0.3 + (ty - z.top - sz * 0.3) * k * k;
                        mvPut(ic.el, x, y, sz * 0.5, 2.5, 0, 1);
                        if (k >= 1) {
                            ic.state = "gone"; mvGone(ic.el, 200);
                            if (tr >= 0) { bossWipe([[tr, ic.c, ""]]); mvPuff(Game.cellEl(tr, ic.c), ["❄️", "💥"], 5); FX.shake(5, 220); mvBeep(500, 120, 0.2, 0.07, "square"); }
                        }
                    }
                }
                return !ices.every(ic => ic.state === "gone");
            },
            clear() { for (const ic of ices) ic.el.remove(); }
        });
    }
    const WARMER_ART = `<svg viewBox="0 0 60 70" aria-hidden="true"><rect x="6" y="6" width="48" height="58" rx="14" fill="#ff8a3d" stroke="#2b2233" stroke-width="3.5"/><path d="M30 18 C40 28 22 34 30 46 C38 36 44 30 30 18 Z" fill="#ffe27a" stroke="#2b2233" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
    function mvCold(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, k = (f.th && f.th.k) || 0, rim = mvSprite("mv-frostrim", ""), shown = mvSet();
        const step = armor ? 0.07 : big ? 0.14 : 0.1, creep = (armor ? 0.02 : big ? 0.05 : 0.035) * (0.9 + k * 0.45);
        const done = () => [...g.puzzle.across, ...g.puzzle.down].filter(e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c])).length;
        let m = 0, was = done(), lastM = -1, lastFrozen = false;
        f.coldLock = 0;
        Sound.tone({ f: 1500, f2: 700, d: 0.5, v: 0.05, type: "triangle", boss: true });
        mvRun(f, "cold", {
            typed() { if (!(f.coldLock > 0)) { m = Math.min(1, m + step); mvBeep(1800 + m * 900, 1500, 0.04, 0.025, "sine"); } },
            update(dt) {
                const z = libZone(), now = done();
                if (now > was && !(f.coldLock > 0)) {
                    m = 0; mvBeep(500, 900, 0.18, 0.05); floatText("The finished word thawed your hands");
                    const c = mvCenter([g.row, g.col]); FX.ring({ x: c.x, y: c.y, color: "#ffb45a", r0: 10, r1: mvCellSize() * 3, dur: 0.5, width: 6 });
                }
                was = now;
                if (f.coldLock > 0) {
                    if ((f.coldLock -= dt) <= 0) { m = 0; f.coldLock = 0; mvBeep(600, 1000, 0.2, 0.04); }
                } else {
                    m = Math.min(1, m + creep * dt);
                    if (m >= 1) {
                        f.coldLock = 2.2; floatText("Your fingers froze!", false); FX.shake(5, 200);
                        mvBeep(900, 300, 0.4, 0.07); mvBeep(2400, 1200, 0.25, 0.04, "square");
                        const c = mvCenter([Math.floor(n / 2), Math.floor(n / 2)]); mvPuff(Game.cellEl(Math.floor(n / 2), Math.floor(n / 2)), ["❄️"], 10);
                        FX.ring({ x: c.x, y: c.y, color: "#cfeaff", r0: 20, r1: z.width * 0.7, dur: 0.6, width: 10 });
                    }
                }
                mvBox(rim, z.left - 6, z.top - 6, z.width + 12, z.height + 12);
                const q = Math.round(m * 50) / 50;
                if (q !== lastM) { lastM = q; rim.style.setProperty("--m", q.toFixed(2)); }
                const frozen = f.coldLock > 0;
                if (frozen !== lastFrozen) { lastFrozen = frozen; rim.classList.toggle("frozen", frozen); }
                const want = mvSet(), depth = frozen ? n : Math.floor(m * (n / 2 + 1));
                for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (Math.min(r, c, n - 1 - r, n - 1 - c) < depth) want.add(r + "," + c);
                mvSync(shown, want, "mv-frosted");
                return true;
            },
            expire() {
                if (m < 0.35 && !(f.coldLock > 0)) return;
                const picks = some(scopeAll().filter(([r, c]) => g.letters[r][c] && libTakeable([r, c])), Math.max(1, Math.round(m * 4)));
                if (!picks.length) return;
                bossWipe(picks.map(([r, c]) => [r, c, ""]));
                for (const [r, c] of picks) mvPuff(Game.cellEl(r, c), ["❄️", "🧊"], 4);
                mvBeep(700, 160, 0.4, 0.06, "sawtooth");
                floatText("Frostbite took your letters");
            },
            clear() { rim.remove(); mvSync(shown, mvSet(), "mv-frosted"); f.coldLock = 0; }
        });
    }
    function mvPlates(f, armor, big) {
        const g = Game.state, n = g.puzzle.size, h = n / 2, speed = armor ? 4 : big ? 9 : 6.5;
        const plates = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => ({ dx, dy, ox: 0, oy: 0, last: "", fused: false, cells: [] }));
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const cl = Game.cellEl(r, c); if (cl) plates[(r >= h ? 2 : 0) + (c >= h ? 1 : 0)].cells.push(cl); }
        const grab = { p: null, x: 0, y: 0, ox: 0, oy: 0 };
        const down = e => {
            const cl = e.target.closest && e.target.closest(".cell");
            const p = cl && plates.find(q => !q.fused && q.cells.includes(cl));
            if (p) { grab.p = p; grab.x = e.clientX; grab.y = e.clientY; grab.ox = p.ox; grab.oy = p.oy; }
        };
        const up = () => {
            const p = grab.p;
            grab.p = null;
            if (p && Math.hypot(p.ox, p.oy) < 14) { p.fused = true; p.ox = p.oy = 0; mvBeep(500, 1200, 0.12, 0.06); floatText("Plate fused back!"); if (plates.every(q => q.fused)) { bossStun(1.5); mvStop("plates", true); } }
        };
        const board = document.getElementById("board");
        board.addEventListener("pointerdown", down, true);
        window.addEventListener("pointerup", up);
        Sound.tone({ f: 200, f2: 50, d: 0.7, v: 0.08, type: "sawtooth", boss: true });
        const put = p => {
            const s = p.ox.toFixed(1) + "px " + p.oy.toFixed(1) + "px";
            if (s !== p.last) { p.last = s; for (const cl of p.cells) cl.style.translate = s; }
        };
        mvRun(f, "plates", {
            onMove(x, y) { if (grab.p && mv.ptr.down) { grab.p.ox = grab.ox + (x - grab.x); grab.p.oy = grab.oy + (y - grab.y); } },
            update(dt) {
                for (const p of plates) {
                    if (p.fused) { put(p); continue; }
                    if (grab.p !== p) { p.ox = Math.max(-64, Math.min(64, p.ox + p.dx * speed * dt)); p.oy = Math.max(-64, Math.min(64, p.oy + p.dy * speed * dt)); }
                    put(p);
                }
                return true;
            },
            clear() { board.removeEventListener("pointerdown", down, true); window.removeEventListener("pointerup", up); for (const p of plates) for (const cl of p.cells) cl.style.translate = ""; }
        });
    }

    // ---------------------------------------------------------------- the secret worlds' bosses
    //   Giant Squirrel   Acorn Haul    acorns fly off toward the boss (click each in flight, or finish its word)
    //                    Walnut Shuffle shells cover three squares and swap (follow the glowing one, click the right shell)
    //   Supercharged Glitch  Tune the Dial  static drowns the board (drag the dial until the picture holds)
    const HAUL_ACORN_ART = `<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 6 C34 2 40 4 40 10" fill="none" stroke="#2b2233" stroke-width="4" stroke-linecap="round"/><path d="M8 28 C6 12 54 12 52 28 Z" fill="#8a5a2b" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M14 22 L20 18 M26 20 L32 16 M38 20 L44 17" stroke="#b9854a" stroke-width="3" stroke-linecap="round"/><path d="M10 30 C10 54 24 66 30 66 C36 66 50 54 50 30 Z" fill="#d9a05a" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M18 36 C18 48 22 56 27 60" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/></svg>`;
    function mvHaul(f, armor, big) {
        const g = Game.state, face = () => document.querySelector(".rb-boss-face");
        const open = [...g.puzzle.across, ...g.puzzle.down].filter(e => Game.cellsOf(e).some(([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c]));
        const picks = mvPick(open, armor ? 3 : big ? 6 : 4);
        if (!picks.length) { f.me.acornhaul = 0; return; }
        const done = e => Game.cellsOf(e).every(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const flight = armor ? 5.4 : big ? 3.3 : 4.3;
        const nuts = picks.map((e, i) => {
            const cells = Game.cellsOf(e);
            return { e, cells, ids: cells.map(mvId), el: mvSprite("mv-acorn", HAUL_ACORN_ART), wait: 0.3 + i * (armor ? 1.1 : 0.9), t: 0, state: "wait", from: null };
        });
        const shown = mvSet();
        for (const n of nuts) {
            n.el.style.opacity = "0";
            mvTap(n.el, () => { if (n.state === "fly") { n.state = "gone"; mvGone(n.el); mvPuff(n.el, ["🌰", "✨"], 5); mvBeep(700, 1500, 0.12, 0.06); } });
        }
        Sound.tone({ f: 500, f2: 900, d: 0.3, v: 0.05, type: "triangle", boss: true });
        mvRun(f, "acornhaul", {
            update(dt) {
                const fr = face(), tr = fr ? fr.getBoundingClientRect() : null, tx = tr ? tr.left + tr.width / 2 : innerWidth - 60, ty = tr ? tr.top + tr.height / 2 : 60, sz = mvCellSize();
                const now = mvSet();
                for (const n of nuts) {
                    if (n.state === "wait") {
                        if ((n.wait -= dt) <= 0) {
                            n.state = "fly"; n.from = mvCenter(n.cells[Math.floor(n.cells.length / 2)]); n.el.style.opacity = "1";
                            mvPuff(Game.cellEl(n.cells[0][0], n.cells[0][1]), ["🌰"], 3); mvBeep(900, 1300, 0.06, 0.04);
                        }
                    } else if (n.state === "fly") {
                        if (done(n.e)) { n.state = "gone"; mvGone(n.el); mvPuff(n.el, ["🌰", "✨"], 5); floatText("Word finished: acorn kept!"); mvBeep(600, 1400, 0.12, 0.06); continue; }
                        n.t += dt;
                        const k = Math.min(1, n.t / flight), e = k * k * (3 - 2 * k);
                        const x = n.from.x + (tx - n.from.x) * e, y = n.from.y + (ty - n.from.y) * e - Math.sin(Math.PI * e) * 110;
                        mvPut(n.el, x, y, Math.max(34, sz * 0.8), 1.15, Math.sin(n.t * 9) * 14, 1);
                        n.ids.forEach(id => now.add(id));
                        if (k >= 1) {
                            n.state = "gone"; mvGone(n.el, 240); bossGain(1);
                            if (fr) mvPuff(fr, ["🌰", "💥"], 4);
                            mvBeep(300, 150, 0.2, 0.06, "square");
                        }
                    }
                }
                mvSync(shown, now, "mv-haul");
                return !nuts.every(n => n.state === "gone");
            },
            clear() { mvSync(shown, mvSet(), "mv-haul"); for (const n of nuts) n.el.remove(); }
        });
    }
    const WALNUT_SHELL_ART = `<svg viewBox="0 0 70 70" aria-hidden="true"><ellipse cx="35" cy="38" rx="31" ry="28" fill="#a9763a" stroke="#2b2233" stroke-width="3.5"/><path d="M35 10 C28 26 28 50 35 66 M35 10 C42 26 42 50 35 66" fill="none" stroke="#6d4620" stroke-width="3" stroke-linecap="round"/><path d="M8 38 C20 34 50 34 62 38" fill="none" stroke="#6d4620" stroke-width="3" stroke-linecap="round"/><path d="M16 24 C20 18 26 15 31 14" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/></svg>`;
    function mvWalnuts(f, armor, big) {
        const pool = mvLetterCells(), g = Game.state;
        const right = pool.filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]);
        const cells = mvPick(right.length >= 3 ? right : pool, 3);
        if (cells.length < 3) { f.me.walnuts = 0; return; }
        const slots = cells.map(c => mvId(c));
        f.walnuts = new Set(slots);
        const target = Math.floor(Math.random() * 3), swaps = armor ? 3 : big ? 7 : 5, swapTime = armor ? 0.72 : big ? 0.42 : 0.55;
        const shells = slots.map((id, i) => ({ el: mvSprite("mv-shell", WALNUT_SHELL_ART), slot: i, from: i, to: i, k: 1, drop: 0 }));
        shells.forEach((s, i) => { s.el.style.opacity = "0"; mvTap(s.el, () => choose(i)); });
        const tag = mvSprite("mv-shell-tag", "<b>Watch this one</b>");
        let phase = "drop", t = 0, left = swaps, outcome = "", end = 0;
        const posOf = i => mvCenter(cells[i]);
        function choose(i) {
            if (phase !== "pick") return;
            phase = "reveal"; t = 0;
            if (i === target) { outcome = "win"; floatText("Good eye! The boss is dazed"); bossStun(armor ? 2.5 : 1.8); mvBeep(600, 1500, 0.25, 0.07); }
            else { outcome = "lose"; bossWipe(cells.map(([r, c]) => [r, c, ""])); floatText("Wrong shell: the letters are gone", false); mvBeep(300, 90, 0.4, 0.08, "square"); FX.shake(5, 240); }
            f.walnuts = null;
            shells.forEach(s => { s.el.style.pointerEvents = "none"; });
        }
        Sound.tone({ f: 300, f2: 600, d: 0.3, v: 0.05, type: "triangle", boss: true });
        mvRun(f, "walnuts", {
            update(dt) {
                t += dt;
                const sz = mvCellSize() * 1.04;
                if (phase === "drop") {
                    for (const s of shells) { const p = posOf(s.slot), k = Math.min(1, t / 0.5); s.el.style.opacity = String(k); mvPut(s.el, p.x, p.y - (1 - k) * 60, sz, 0.95, 0, 1); }
                    const pt = posOf(target); mvPut(tag, pt.x, pt.y - sz * 0.85, Math.max(90, sz * 1.8), 0.35, 0, 1);
                    tag.style.opacity = t > 0.5 ? "1" : "0";
                    if (t >= 1.7) { phase = "shuffle"; t = 0; tag.style.opacity = "0"; shells.forEach(s => { s.k = 1; }); shells[target].el.classList.remove("mv-shell-mark"); }
                } else if (phase === "shuffle") {
                    const moving = shells.some(s => s.k < 1);
                    if (!moving) {
                        if (left <= 0) { phase = "pick"; t = 0; floatText("Click the shell that hid the glowing square"); }
                        else {
                            left--;
                            const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
                            const sa = shells.find(s => s.slot === a), sb = shells.find(s => s.slot === b);
                            sa.from = a; sa.to = b; sa.k = 0; sb.from = b; sb.to = a; sb.k = 0;
                            mvBeep(380, 520, 0.12, 0.04);
                        }
                    }
                    for (const s of shells) {
                        if (s.k < 1) { s.k = Math.min(1, s.k + dt / swapTime); if (s.k >= 1) s.slot = s.to; }
                        const a = posOf(s.from), b = posOf(s.to), e = s.k * s.k * (3 - 2 * s.k);
                        mvPut(s.el, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * sz * 0.35, sz, 0.95, 0, 1);
                    }
                } else if (phase === "pick") {
                    for (const s of shells) { const p = posOf(s.slot); mvPut(s.el, p.x, p.y + Math.sin(t * 6 + s.slot) * 2, sz, 0.95, 0, 1); }
                    if (t >= (armor ? 9 : 6)) { choose(-1); }
                } else {
                    shells.forEach((s, i) => { const p = posOf(s.slot), k = Math.min(1, t / 0.45); mvPut(s.el, p.x, p.y - k * 40, sz, 0.95, (outcome === "win" ? 1 : -1) * k * 25, 1 - k * 0.2); s.el.style.opacity = String(1 - k); });
                    if (t >= 0.45) { if (!end) { end = 1; mvPuff(Game.cellEl(cells[0][0], cells[0][1]), ["🥜", "✨"], 4); } return false; }
                }
                return true;
            },
            clear() { f.walnuts = null; shells.forEach(s => s.el.remove()); tag.remove(); }
        });
        // the glowing square is the one the first shell sits on: the target shell keeps its own number through every swap
        shells[target].el.classList.add("mv-shell-mark");
    }
    function mvTuner(f, armor, big) {
        const dial = mvSprite("mv-dial", '<i class="mv-dial-band"></i><b class="mv-dial-knob"></b><u class="mv-dial-lock"></u><small>Tune</small>');
        const fuzz = mvSprite("mv-fuzz", ""), knobEl = dial.querySelector(".mv-dial-knob"), lockEl = dial.querySelector(".mv-dial-lock");
        const need = armor ? 1.6 : big ? 3.4 : 2.4, jumpEvery = armor ? 7.5 : big ? 4 : 5.5;
        let knob = Math.random() < 0.5 ? 0.12 : 0.88, target = 0.3 + Math.random() * 0.4, lock = 0, since = 0, beep = 0, grabbed = false, trackX = 0, trackW = 1;
        const set = x => { knob = Math.max(0, Math.min(1, (x - trackX) / trackW)); };
        mvDrag(dial, { start: e => { grabbed = true; set(e.clientX); }, move: x => set(x), end: () => { grabbed = false; } });
        Sound.tone({ f: 2500, f2: 1800, d: 0.5, v: 0.04, type: "sawtooth", boss: true });
        mvRun(f, "tuner", {
            update(dt) {
                const z = libZone(), w = Math.min(z.width, 440);
                trackW = w - 28; trackX = z.left + (z.width - w) / 2 + 14;
                mvBox(dial, z.left + (z.width - w) / 2, z.bottom + 12, w, 44);
                mvBox(fuzz, z.left, z.top, z.width, z.height);
                const d = Math.abs(knob - target), near = d < 0.06;
                since += dt;
                if (since >= jumpEvery && lock < need) {
                    since = 0; const old = target; do { target = 0.1 + Math.random() * 0.8; } while (Math.abs(target - old) < 0.3);
                    floatText("The signal drifted", false); mvBeep(900, 300, 0.2, 0.05, "sawtooth");
                }
                if (near) { lock += dt; } else lock = Math.max(0, lock - dt * 0.5);
                beep -= dt;
                if (beep <= 0) { beep = 0.28; mvBeep(260 + (1 - Math.min(1, d * 2)) * 1100, null, 0.07, near ? 0.05 : 0.025, near ? "sine" : "square"); }
                knobEl.style.left = "calc(14px + (100% - 28px) * " + knob.toFixed(3) + ")";
                lockEl.style.width = Math.min(100, lock / need * 100).toFixed(1) + "%";
                const vis = Math.max(0, Math.min(1, (d - 0.05) / 0.3));
                fuzz.style.opacity = (near ? 0.06 : 0.14 + vis * 0.8).toFixed(2);
                dial.classList.toggle("near", near);
                if (lock >= need) { floatText("Signal clear!"); mvBeep(800, 1800, 0.25, 0.07); bossStun(1.5); return false; }
                return true;
            },
            clear() { dial.remove(); fuzz.remove(); }
        });
    }
    // ---- keys: 1-3 abilities; and the boss's tricks that mess with your typing ----
    let heavy = null, lastLetterAt = 0;
    function letterBlocked(letter) {
        const f = fight, g = Game.state, now = performance.now(), here = g.row + "," + g.col;
        if (f.me.freeze > 0) return "freeze";
        { const bz = bzBlock(); if (bz) return bz; }
        if (f.ult && f.ult.blocks(g.row, g.col)) return "page";
        if (f.me.decree > 0 && f.decree === letter) return "decree";
        if (f.me.captcha > 0 && f.cap) return "captcha";
        if (f.eggs && f.eggs.has(here)) return "egg";
        if (f.me.gaze > 0 && f.gz && f.gz.state === "open") return "gaze";
        if (f.me.lavacols > 0 && f.lava && f.lava.has(g.col)) return "lava";
        if (f.me.pinecones > 0 && f.prickly && f.prickly.has(here)) return "thorns";
        if (underRock(here)) return "rock";
        if (f.reels && f.reels.has(here)) return "reel";
        if (f.frags && f.frags.some(s => s.r + "," + s.c === here)) return "shard";
        if (f.barn && f.barn.has(here)) return "barnacle";
        if (f.stash && f.stash.has(here)) return "buried";
        if (f.crust && f.crust.has(here)) return "crust";
        if (f.slag && f.slag.has(here)) return "slag";
        if (f.me.undertow > 0 && g.direction === f.underDir) return "undertow";
        if (f.me.sinkhole > 0 && f.sink && f.sink.has(here)) return "sink";
        if (f.me.breath > 0 && f.gasp > 0) return "breath";
        if (f.dig && f.dig.has(here)) return "sanded";
        if (f.eye && !inEye(f.eye, g.row, g.col)) return "storm";
        if (takenBy(g.row, g.col)) return "taken";
        if (f.thorns && f.thorns.cells.has(here)) return "thorns";
        if (f.gum && f.gum.cells.has(here)) return "gum";
        if (f.circled && f.circled.has(here)) return "circled";
        if (f.inked && f.inked.has(here)) return "inked";
        if (f.creases && f.folds && f.folds.has(here)) return "folded";
        if (f.hedge && f.hedge.has(here)) return "hedge";
        if (f.roses && f.roses.has(here)) return "rosed";
        if (f.flies && !f.flies.lit(g.row, g.col)) return "unlit";
        if (f.vined && f.vined.has(here)) return "vined";
        if (f.honey && f.honey.has(here)) { mvStruggle(here); return "honey"; }
        if (f.goo && f.goo.has(here)) return "goo";
        if (f.drops && f.drops.has(here)) return "drop";
        if (f.tent && f.tent.has(here)) return "grab";
        if (f.pinch && f.pinch.has(here)) return "pinched";
        if (f.drift && f.drift.has(here)) return "drift";
        if (f.coldLock > 0) return "cold";
        if (f.cubes && f.cubes.has(here)) { const r = mvCubeHit(here, letter); if (r) return r; }
        if (f.walnuts && f.walnuts.has(here)) return "shell";
        if (f.me.sandblast > 0 && Math.random() < 0.35) return "sand";
        if (f.me.slowmo > 0 && now - lastLetterAt < 700) return "slow";
        if (lib.black && lib.black.keys.has(here)) return "haunted";
        if (libWeight() && now - lastLetterAt < libWeight()) return "grave";
        if (f.me.gravity > 0) {
            if (!heavy || heavy.key !== letter || now - heavy.at > 1500) { heavy = { key: letter, at: now }; return "heavy"; }
            heavy = null;
        }
        lastLetterAt = now;
        return null;
    }
    // Splinters: Backspace tears out the whole word you're on
    function splinterErase() {
        const e = currentMyEntry();
        if (!e) return;
        Game.setLetters(Game.cellsOf(e).filter(([r, c]) => Game.state.letters[r][c] && !Game.isLocked(r, c)).map(([r, c]) => [r, c, ""]));
        U.restart(document.getElementById("board"), "shake");
        floatText("Splinters! The whole word came out", false);
    }
    function bump(why) {
        const board = document.getElementById("board");
        U.restart(board, "shake");
        const cell = Game.cellEl(Game.state.row, Game.state.col);
        if (cell) U.restart(cell, why === "heavy" ? "heavy" : "shake");
        if (why === "sand") Powers.aura(cell, ["🟫"], "pop", 3, 600);
        if (why === "haunted") floatText("The word is haunted: wait for it to fade", false);
        if (why === "grave") { const t = performance.now(); if (!lib.graveSaid || t - lib.graveSaid > 1800) { lib.graveSaid = t; floatText("The stones are heavy: finish a word to clear them", false); } }
        if (why === "thorns") Powers.aura(cell, ["🌹"], "pop", 2, 600);
        if (why === "gum") Powers.aura(cell, ["🩷"], "pop", 2, 600);
        if (why === "circled") floatText("Circled in marker: scribble the circle out", false);
        if (why === "inked") floatText("Ink! Soak it up with the blotting paper", false);
        if (why === "folded") floatText("Creased shut: drag along the crease to flatten it", false);
        if (why === "hedge") floatText("Thorns! Click them to prune the hedge", false);
        if (why === "unlit") floatText("Too dark there: stay near a firefly", false);
        if (why === "rosed") floatText("A rose is open there: click it to pluck it", false);
        if (why === "vined") floatText("The vine has this square: click its head to cut it", false);
        if (why === "goo") floatText("Goo! Rub the splat off with the pointer", false);
        if (why === "drop") floatText("A gumdrop is stuck there: rub it off", false);
        if (why === "grab") floatText("The tentacle has this word: drag its tip away", false);
        if (why === "pinched") floatText("A crab is pinching this square: swipe it off", false);
        if (why === "drift") floatText("Snowed in: drop the shovel on the drift", false);
        if (why === "cold") floatText("Your fingers are frozen: click the warmer", false);
        if (why === "cube") Powers.aura(cell, ["🧊"], "pop", 2, 500);
        if (why === "shell") floatText("A shell is over that square: pick the right shell first", false);
        if (why === "slow") Powers.aura(cell, ["🧤"], "pop", 1, 500);
        if (why === "taken") floatText(fight.me.thieves > 0 ? "A squirrel has this letter: catch it and click it twice" : "An angel bird has this letter: click the bird 3 times to get it back", false);
        if (why === "barnacle") floatText("A barnacle! Click it twice to knock it off", false);
        if (why === "buried") floatText("Buried! Click the mound to dig", false);
        if (why === "reel") floatText("It's still spinning! Click it to stop it", false);
        if (why === "shard") floatText("That letter is in shards: drag it home", false);
        if (why === "rock") floatText("A boulder is on it! Drag it off the board", false);
        if (why === "crust") floatText("Black glass! Type a right letter beside it, or click it", false);
        if (why === "slag") floatText("A false letter! Click it twice to shatter it", false);
        if (why === "undertow") floatText(`Dragged under! Type ${fight.underDir === "across" ? "Down" : "Across"} words`, false);
        if (why === "sink") floatText("A sinkhole! Click where it started to fill it", false);
        if (why === "sanded") floatText("Buried! Sweep back and forth over it to brush it clean", false);
        if (why === "breath") { if (seaEls.air) U.restart(seaEls.air, "choke"); floatText("Out of air! Catch a bubble", false); }
        if (why === "storm") { if (seaEls.eye) U.restart(seaEls.eye, "flare"); floatText("The storm! Type inside the eye", false); }
        if (why === "lava") { if (cell) Powers.aura(cell, ["🔥"], "pop", 3, 600); floatText("Lava! Finish a word through this column to cool it", false); }
        if (why === "captcha") { if (captchaEl) U.restart(captchaEl, "shake"); floatText("Prove you're human first", false); }
        if (why === "egg") floatText("An egg! Click it 3 times to crack it", false);
        if (why === "page") floatText(fight.ult.why(), false);
        if (why === "gaze") {
            if (gazeEl) U.restart(gazeEl, "caught");
            if (!fight.gz.caught) { fight.gz.caught = true; bossWipe(some(looseLetters(), fight.buff.armor > 0 ? 2 : 3).map(([r, c]) => [r, c, ""])); FX.shake(10, 350); floatText("It saw you!", false); }
        }
        if (why === "decree") { if (decreeEl) U.restart(decreeEl, "shake"); floatText(`The angel forbids ${fight.decree}`, false); }
        bzBump(why);
    }
    const lockedIn = () => fight && (fight.me.taunt > 0 || fight.me.rootbind > 0);
    Game.setHold(() => (fightOn() && lockedIn() ? (fight.me.rootbind > 0 ? fight.rootWord : fight.tauntWord) : null));
    addEventListener("keydown", e => {
        if (!waitEl.hidden && /^[a-zA-Z]$|^Backspace$/.test(e.key) && U.view() === "level") { e.preventDefault(); e.stopPropagation(); return; }
        if (!fightOn() || e.ctrlKey || e.metaKey || e.altKey) return;
        if ((e.target as any).closest && (e.target as any).closest("input, select, textarea")) return;
        if (document.querySelector("#overlay .results")) return;
        // (4 too, for a loadout of four abilities)
        if (/^[1-4]$/.test(e.key)) { const id = loadout(fight && fight.world)[+e.key - 1]; if (id && abilityOpen(abilityById[id])) { e.preventDefault(); useAbility(id); } return; }
        const f = fight;
        if (f.honey && f.honey.has(Game.state.row + "," + Game.state.col) && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Enter", " ", "Backspace", "Delete"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); mvStruggle(Game.state.row + "," + Game.state.col); return; }
        if (/^[a-zA-Z]$/.test(e.key)) {
            lastKeyAt = performance.now();
            const to = swapped(e.key.toUpperCase()), why = letterBlocked(to || e.key.toUpperCase());
            if (why) { e.preventDefault(); e.stopPropagation(); bump(why); }
            else if (to) { e.preventDefault(); e.stopPropagation(); Game.press(to, e.shiftKey && !e.getModifierState("CapsLock")); }
            return;
        }
        if ((e.key === "Backspace" || e.key === "Delete") && (() => { const k = Game.state.row + "," + Game.state.col; return (f.circled && f.circled.has(k)) || (f.creases && f.folds && f.folds.has(k)) || (f.vined && f.vined.has(k)); })()) {
            const k = Game.state.row + "," + Game.state.col; e.preventDefault(); e.stopPropagation(); bump(f.circled && f.circled.has(k) ? "circled" : f.vined && f.vined.has(k) ? "vined" : "folded"); return;
        }
        if ((f.me.freeze > 0 || f.me.nobackspace > 0) && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); e.stopPropagation(); bump("freeze"); return; }
        if ((e.key === "Backspace" || e.key === "Delete") && ultimateKeeps(f)) { e.preventDefault(); e.stopPropagation(); bump("page"); return; }
        if (f.me.splinter > 0 && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); e.stopPropagation(); splinterErase(); return; }
        if (lockedIn() && ["Tab", "Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) { e.preventDefault(); e.stopPropagation(); bump("lock"); }
    }, true);
    document.getElementById("keyboard").addEventListener("click", e => {
        if (!fightOn()) return;
        const k = (e.target as any).closest(".key");
        if (!k) return;
        if (fight.me.splinter > 0 && k.dataset.key === "⌫") { e.preventDefault(); e.stopPropagation(); splinterErase(); return; }
        const key = k.dataset.key;
        if (key === "⌫" && ultimateKeeps(fight)) { e.stopPropagation(); bump("page"); return; }
        if (/^[A-Z]$/.test(key)) {
            lastKeyAt = performance.now();
            const to = swapped(key), why = letterBlocked(to || key);
            if (why) { e.stopPropagation(); bump(why); }
            else if (to) { e.stopPropagation(); Game.press(to); }
        } else if (fight.me.freeze > 0 || (key === "⌫" && fight.me.nobackspace > 0) || (key === "⇄" && lockedIn())) { e.stopPropagation(); bump("freeze"); }
    }, true);
    // Ringmaster's Call and Root Bind: clicking another word or clue does nothing. Gum: click it 3 times to pop it
    for (const sel of ["#board", ".clues", "#clue-bar"]) document.querySelector(sel).addEventListener("click", e => {
        if (!fightOn()) return;
        const f = fight, cellEl = (e.target as any).closest(".cell");
        if (f.gum && cellEl && cellEl.classList.contains("gummed")) {
            if (++f.gum.hits >= 3) { f.gum = null; Powers.aura(cellEl, ["💥", "🩷"], "pop", 6, 700); bossBlind(2); floatText("Popped! It splats in the boss's face 🫧", true); }
            else U.restart(cellEl, "heavy");
            applyMe();
        }
        if (!lockedIn()) return;
        const cur = currentMyEntry();
        if (cellEl && cur && Game.cellsOf(cur).some(([r, c]) => Game.cellEl(r, c) === cellEl)) return;
        e.stopPropagation();
        bump("lock");
    }, true);
    // your letters: Overclock zaps, Sticky Floor holds the cursor, Lag Spike remembers what you typed,
    // Butterfingers fumbles, Echo Bug copies, Riptide pulls you backwards, the bomb gets defused
    Bus.on("type", ({ row, col, letter }) => {
        if (!fightOn()) return;
        const f = fight, g = Game.state;
        f.myLog.push([row, col]);
        mvTyped(row, col, letter, !!letter && letter === g.puzzle.solution[row][col]);
        if (f.myLog.length > 40) f.myLog.shift();
        const rightL = !!letter && letter === g.puzzle.solution[row][col], wrongL = !!letter && !rightL && !Game.isLocked(row, col), here = row + "," + col;
        // Autocorrect: every other letter you type is "fixed" a moment later (the same square only once)
        if (f.me.autocorrect > 0 && letter && f.autoDone && !f.autoDone.has(here) && !Game.isLocked(row, col) && ++f.autoN % (f.buff.armor > 0 ? 3 : 2) === 0) {
            f.autoDone.add(here); f.autoFix.add(here);
            setTimeout(() => {
                if (fight !== f || !fightOn() || !(f.me.autocorrect > 0) || g.letters[row][col] !== letter || Game.isLocked(row, col)) return;
                if (f.autoFix) f.autoFix.delete(here);
                bossWipe([[row, col, wrongLetter(g.puzzle.solution[row][col])]]);
                Sound.tone({ f: 620, f2: 420, d: 0.12, v: 0.07, type: "triangle", boss: true });
            }, 700);
        }
        // the secret worlds' abilities
        if (f.buff.hibernate > 0 && wrongL) { f.buff.hibernate = 0; f.boss.freeze = 0; floatText("A wrong letter woke it up!", false); }
        if (f.buff.sandclock > 0 && letter) f.sandStreak = rightL ? (f.sandStreak || 0) + 1 : 0;
        if (f.buff.core > 0 && rightL && (f.coreN = (f.coreN || 0) + 1) >= 5) {       // Magma Core: 5 right letters, then it erupts
            f.buff.core = 0; f.coreN = 0;
            const e = f.word || f.done[f.done.length - 1];
            if (e) wipe(Game.cellsOf(e), true);
            f.word = null; refreshDone();
            Powers.aura(bossBoardEl(), ["🌋", "🔥"], "rise", 12, 1400);
            floatText("Magma Core erupted! 🌋");
        }
        if (f.buff.embers > 0 && letter && f.letters[row] && f.letters[row][col] && f.letters[row][col] !== ".") wipe([[row, col]], true);   // Ember Trail
        // Supercharged Glitch: a right letter pushes the download back, and clears its row ahead of the scan
        if (f.me.download > 0 && f.dl && rightL) f.dl.v = Math.max(0, f.dl.v - 0.075);
        if (f.me.sweep > 0 && f.scan && rightL && row > f.scan.row && !f.scan.safe.has(row)) { f.scan.safe.add(row); Sound.tone({ f: 1047, f2: 1568, d: 0.14, v: 0.06, type: "sine", boss: true }); }
        // the secret bosses' moves
        if (f.me.quicksand > 0 && letter && f.sands) f.sands.set(here, { ch: letter, until: performance.now() + 5000 });
        if (f.crust && f.crust.size && rightL) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (f.crust.delete((row + dr) + "," + (col + dc))) { const el = Game.cellEl(row + dr, col + dc); if (el) Powers.aura(el, ["💥"], "pop", 5, 500); floatText("The glass cracked!"); }
        if (f.me.sentry > 0 && wrongL) bossGain(1);                           // Squirrel Sentry: your mistakes feed it
        if (f.me.rootbind > 0 && rightL && f.rootWord && Game.cellsOf(f.rootWord).some(([r, c]) => r === row && c === col) && ++f.rootN >= 2) { f.me.rootbind = 0; floatText("The roots snapped! 🌳"); }
        if (f.me.tremor > 0 && f.trem && letter && ++f.trem.v >= f.trem.max) { f.trem.v = 0; setTimeout(() => { if (fightOn()) breach(f); }, 120); }
        if (f.me.breath > 0 && f.air && letter && !(f.gasp > 0) && --f.air.left <= 0) {   // Hold Your Breath: every letter costs air
            f.air.left = 0; f.gasp = 2.5;
            Sound.tone({ f: 420, f2: 120, d: 0.5, v: 0.12, type: "sawtooth", boss: true });
            setTimeout(() => { if (fightOn()) { bossWipe(some(looseLetters(), f.buff.armor > 0 ? 1 : 2).map(([r, c]) => [r, c, ""])); floatText("You gasped: letters float away", false); } }, 250);
        }
        if (f.molten && f.molten.has(here) && rightL) { f.molten.delete(here); const el = Game.cellEl(row, col); if (el) el.classList.remove("molten"); floatText("Cooled! 🧊"); }
        if (f.me.prism > 0 && letter) setTimeout(() => { if (fightOn() && fight.me.prism > 0 && g.letters[row][col] === letter) refract(row, col, letter); }, 0);   // Crystal Prism
        if (f.buff.tailwind > 0 && letter === g.puzzle.solution[row][col]) setTimeout(() => { if (fightOn() && g.letters[row][col] === letter) Game.fillCells([[row, col]]); }, 0);
        if (f.buff.fireup > 0 && letter && letter !== g.puzzle.solution[row][col]) setTimeout(() => {              // Fire Up: a wrong letter burns away
            if (!fightOn() || g.letters[row][col] !== letter || Game.isLocked(row, col)) return;
            const el = Game.cellEl(row, col);
            if (el) { U.restart(el, "scorched"); Powers.aura(el, ["🔥"], "rise", 3, 600); }
            Game.setLetters([[row, col, ""]]);
        }, 260);
        if (f.me.downpour > 0 && letter !== "") f.drips.push({ r: row, c: col, t: 4 });          // Downpour: this letter starts running
        if (f.buff.blizzard > 0 && letter) {                                  // Blizzard: right letters in a row pile snow on the boss
            if (letter === g.puzzle.solution[row][col]) {
                if ((f.blizGiven || 0) < 8) { f.boss.snowed = (f.boss.snowed || 0) + 0.5; f.blizGiven = (f.blizGiven || 0) + 0.5; }
            } else if (!Game.isLocked(row, col)) { f.buff.blizzard = 0; f.boss.snowed = 0; floatText("A wrong letter melted the snow ❄️", false); }
        }
        if (f.buff.overclock > 0 && (f.ocN || 0) < 5 && letter === g.puzzle.solution[row][col]) {
            const target = U.pick(bossFilled());
            if (target) {
                f.ocN = (f.ocN || 0) + 1;
                const from = U.center(Game.cellEl(row, col)), toCell = f.cells && f.cells[target[0]][target[1]];
                Powers.fly(from, toCell ? U.center(toCell) : U.center(panel), "⚡", "line", 300).then(() => { if (fight === f && !f.over) { wipe([target], true); drawFight(); } });
            }
        }
        if (f.buff.chorus > 0 && letter && letter === g.puzzle.solution[row][col] && (f.chorusN || 0) < 6) {      // Angel Chorus
            const mine = Game.cellsOf(currentMyEntry()) || [];
            const others = scopeAll().filter(([r, c]) => (r !== row || c !== col) && g.puzzle.solution[r][c] === letter && g.letters[r][c] !== letter && !Game.isLocked(r, c));
            const pickFrom = others.filter(([r, c]) => !mine.some(([r2, c2]) => r2 === r && c2 === c));
            const to = U.pick(pickFrom.length ? pickFrom : others);
            if (to) {
                f.chorusN = (f.chorusN || 0) + 1;
                const [r, c] = to;
                Powers.fly(U.center(Game.cellEl(row, col)), U.center(Game.cellEl(r, c)), "🎵", "arc", 360, "#ffd06b").then(() => {
                    if (fight !== f || f.over || g.solved || g.letters[r][c] === letter || Game.isLocked(r, c)) return;
                    Game.setLetters([[r, c, letter]]);
                    const el = Game.cellEl(r, c);
                    if (el) { U.restart(el, "flip"); const p = U.center(el); FX.burst({ x: p.x, y: p.y, n: 10, colors: ["#fff6d8", "#ffd06b", "#ffffff"], shape: "star", speed: [60, 180], gravity: 60, life: [0.4, 0.8], size: [2, 4], glow: true }); }
                    Sound.tone({ f: 880 * Math.pow(2, (f.chorusN % 5) * 2 / 12), type: "sine", d: 0.4, v: 0.05, echo: 0.4, boss: true });
                    drawFight();
                });
                if (f.chorusN >= 6) f.buff.chorus = 0;
            }
        }
        if (f.me.penance > 0 && letter && !Game.isLocked(row, col)) {             // Penance: a wrong letter costs a right one; 6 right in a row end it
            if (letter === g.puzzle.solution[row][col]) {
                if ((f.penStreak = (f.penStreak || 0) + 1) >= 6) { f.me.penance = 0; f.penStreak = 0; floatText("Penance paid! ⛓️"); Powers.aura(Game.cellEl(row, col), ["✨"], "pop", 6, 600); }
            } else {
                f.penStreak = 0;
                const safe = safeCells(), right = scopeAll().filter(([r, c]) => (r !== row || c !== col) && g.letters[r][c] && g.letters[r][c] === g.puzzle.solution[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c));
                if (right.length) {
                    const [r, c] = U.pick(right), before = g.letters.map(x => [...x]);
                    Powers.fly(U.center(Game.cellEl(row, col)), U.center(Game.cellEl(r, c)), "⛓️", "line", 260, "#e8c66a").then(() => {
                        if (fight !== f || f.over || g.letters[r][c] !== g.puzzle.solution[r][c]) return;
                        Game.setLetters([[r, c, ""]]);
                        Game.markBossChanges(before);
                        const el = Game.cellEl(r, c);
                        if (el) { U.restart(el, "shake"); const p = U.center(el); FX.burst({ x: p.x, y: p.y, n: 8, colors: ["#e8c66a", "#8a5a1a", "#fff6d8"], shape: "spark", speed: [60, 180], gravity: 200, life: [0.3, 0.6], size: [2, 4] }); }
                        Sound.tone({ f: 1800, f2: 900, d: 0.12, v: 0.05, type: "square", boss: true });
                        drawFight();
                    });
                    floatText("Penance: a right letter pays for that one ⛓️", false);
                }
            }
        }
        if (f.me.tithe > 0 && letter && letter === g.puzzle.solution[row][col] && !Game.isLocked(row, col) && (f.titheN = (f.titheN || 0) + 1) % 3 === 0) {
            const from = U.center(Game.cellEl(row, col));
            setTimeout(() => {
                if (!fightOn() || g.letters[row][col] !== letter || Game.isLocked(row, col)) return;
                const before = g.letters.map(r => [...r]);
                Game.setLetters([[row, col, ""]]);
                Game.markBossChanges(before);
                const empty = bossNextEmpty();
                Powers.fly(from, U.center(portraitEl() || panel), "🪙", "arc", 420, "#ffd06b").then(() => { if (fight === f && !f.over) { if (empty) write(empty); refreshDone(); drawFight(); } });
                floatText("Tithe: the angel took that letter 🪙", false);
            }, 60);
        }
        if (f.bombAt && f.bombAt.r === row && f.bombAt.c === col && letter === g.puzzle.solution[row][col]) {
            Powers.aura(Game.cellEl(row, col), ["✂️", "✨"], "pop", 6, 700);
            floatText("Defused and thrown back! The boss can't see (3s) 💣", true);
            f.bombAt = null;
            bossBlind(3);
        }
        // the boss's typing tricks (their changes are marked too)
        const bossEdit = fn => setTimeout(() => { const before = g.letters.map(r => [...r]); fn(); Game.markBossChanges(before); }, 0);
        if (f.me.slowmo > 0 && letter === g.puzzle.solution[row][col]) f.me.slowmo = Math.max(0, f.me.slowmo - 0.4);   // right letters warm your fingers
        if (f.me.fumble > 0 && Math.random() < 0.3 && !safeCells().has(row + "," + col)) bossEdit(() => { if (!g.solved && g.letters[row][col] === letter) Game.setLetters([[row, col, wrongLetter(letter)]]); });
        const cells = Game.cellsOf(currentMyEntry()), at = cells.findIndex(([r, c]) => r === row && c === col);
        if (f.me.echo > 0 && at >= 0 && at + 1 < cells.length) { const [r2, c2] = cells[at + 1]; bossEdit(() => { if (!g.solved && !Game.isLocked(r2, c2) && g.letters[r2][c2] !== g.puzzle.solution[r2][c2]) Game.setLetters([[r2, c2, letter]]); }); }
        if (f.me.backwards > 0 && at > 0 && g.letters[cells[at - 1][0]][cells[at - 1][1]] !== g.puzzle.solution[cells[at - 1][0]][cells[at - 1][1]]) setTimeout(() => { if (!g.solved) { [g.row, g.col] = cells[at - 1]; Game.render(); } }, 0);
        if (f.me.sticky > 0) setTimeout(() => { if (!g.solved && g.puzzle) { g.row = row; g.col = col; Game.render(); } }, 0);
        updateHp();
    });

    // ---- the fight's clock: everything moves only while you're actually playing ----
    let lastTick = performance.now();
    setInterval(() => {
        const now = performance.now(), dt = Math.min(0.5, (now - lastTick) / 1000);
        lastTick = now;
        if (Sound.musicPlaying && !["win", "lose"].includes(Sound.musicPlaying) && !Sound.musicPlaying.startsWith("story") && !Sound.musicPlaying.startsWith("secret-") && !fightOn() && !(fight && fight.switching)) Sound.stopMusic(1.5);
        // (a question or the Report form over the board doesn't stop the race: only the end screen, a cinematic or a hidden tab)
        if (!fightOn() || document.hidden || FX.playing || $("#puzzle").hidden || document.querySelector("#overlay .results:not(.ask-modal)") || root.classList.contains("intro-on")) return;
        const f = fight, g = Game.state, tickBefore = g.letters.map(r => [...r]);
        botStep(dt);
        if (f.over) return;
        const before = { ...f.me };
        for (const k of Object.keys(f.me)) if (typeof f.me[k] === "number" && k !== "shield" && k !== "reflect" && f.me[k] > 0) {
            f.me[k] = Math.max(0, f.me[k] - dt);
            if (f.me[k] === 0) (f.timedOut = f.timedOut || {})[k] = true;     // ran out by itself (a counter or a cleanse zeroes it another way)
        }
        for (const k of Object.keys(f.buff)) if (f.buff[k] > 0) f.buff[k] = Math.max(0, f.buff[k] - dt);
        if (f.me.darkcreep > 0 && !(before.darkcreep > 0 && f.darkMax)) f.darkMax = f.me.darkcreep;
        if (!(f.me.darkcreep > 0)) f.darkMax = 0;
        if (before.fakecheck > 0 && !(f.me.fakecheck > 0) && f.redPen) { Game.markCells(f.redPen.filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]), false); f.redPen = null; }
        if (f.thorns && (f.thorns.t -= dt) <= 0) f.thorns = null;
        if (f.gum && (f.gum.t -= dt) <= 0) f.gum = null;
        if (f.drips.length) {                                                // Downpour: letters run away unless their word gets finished
            const done = doneCells();
            for (const d of f.drips) d.t -= dt;
            const gone = f.drips.filter(d => d.t <= 0 && g.letters[d.r][d.c] && !Game.isLocked(d.r, d.c) && !done.has(d.r + "," + d.c));
            f.drips = f.drips.filter(d => d.t > 0);
            if (gone.length) { gone.forEach(d => { const el = Game.cellEl(d.r, d.c); if (el) U.restart(el, "drip"); }); bossWipe(gone.map(d => [d.r, d.c, ""])); }
        }
        if (f.me.gale > 0 && (f.galeAcc = (f.galeAcc || 0) + dt) >= 2.5) {  // Gale: the cursor is blown somewhere else
            f.galeAcc = 0;
            const [r, c] = U.pick(scopeAll());
            g.row = r; g.col = c;
            if (g.direction === "across" && !g.acrossAt[r][c]) g.direction = "down";
            if (g.direction === "down" && !g.downAt[r][c]) g.direction = "across";
            Game.render();
            Powers.aura(Game.cellEl(r, c), ["💨"], "drift", 3, 700);
        }
        if (f.me.twister > 0 && (f.twAcc = (f.twAcc || 0) + dt) >= 2) {    // Twister: Across and Down keep swapping
            f.twAcc = 0;
            const other = g.direction === "across" ? "down" : "across", cur = currentMyEntry();
            const halfRight = cur && Game.cellsOf(cur).filter(([r, c]) => g.letters[r][c] === g.puzzle.solution[r][c]).length * 2 >= Game.cellsOf(cur).length;
            if (!halfRight && (other === "across" ? g.acrossAt : g.downAt)[g.row][g.col]) { g.direction = other; Game.render(); }   // not inside a half-solved word
        }
        if (f.me.avalanche > 0 && (f.avAcc = (f.avAcc || 0) + dt) >= 1) {  // Avalanche: two more squares buried every second
            f.avAcc = 0;
            const safe = safeCells(), free = scopeAll().filter(([r, c]) => !f.snow.has(r + "," + c) && !safe.has(r + "," + c));   // finished words never get buried
            for (const [r, c] of free.sort(() => Math.random() - 0.5).slice(0, 2)) f.snow.add(r + "," + c);
        }
        if (f.me.confetti > 0 && (f.cfAcc = (f.cfAcc || 0) + dt) >= 2.5) {  // Confetti: the piles shift around
            f.cfAcc = 0;
            f.piles = new Set<any>(scopeAll().filter(([r, c]) => !(f.swept && f.swept.has(r + "," + c))).sort(() => Math.random() - 0.5).slice(0, Math.ceil(scopeAll().length * 0.5)).map(([r, c]) => r + "," + c));
        }
        if (f.me.confetti > 0 && Math.random() < dt * 5) {
            const a = boardArea().getBoundingClientRect();
            FX.burst({ x: a.left + Math.random() * a.width, y: a.top, n: 12, colors: ["#ff5c6c", "#ffd23f", "#4fc3f7", "#7be36b", "#c08bff"], shape: "rect", speed: [40, 120], angle: Math.PI / 2, spread: 0.8, gravity: 260, life: [1.4, 2.2], size: [6, 11] });
        }
        if (f.me.flicker > 0 && (f.flAcc = (f.flAcc || 0) + dt) >= 0.5) {  // Cloud Cover: clouds drift over random squares
            f.flAcc = 0;
            const all = scopeAll();
            all.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) el.classList.toggle("clouded", Math.random() < 0.45 && !(f.clearSky && f.clearSky.has(r + "," + c))); });
        } else if (!(f.me.flicker > 0)) document.querySelectorAll("#board .clouded").forEach(n => n.classList.remove("clouded"));
        if (f.me.quake > 0 && (f.qkAcc = (f.qkAcc || 0) + dt) >= 2) {      // Thunder Roll: a letter falls out every 2 seconds
            f.qkAcc = 0;
            const safe = safeCells(), loose = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c));   // finished words hold on
            if (loose.length) { const [r, c] = U.pick(loose); bossWipe([[r, c, ""]]); FX.shake(6, 300); }
        }
        if (f.me.minion > 0 && (f.minionAcc = (f.minionAcc || 0) + dt) >= 2.5) { f.minionAcc = 0; moveMinion(); }
        if (f.me.ascend > 0 && (f.ascAcc = (f.ascAcc || 0) + dt) >= 2) { f.ascAcc = 0; ascendOne(f, g); }   // Ascension: a letter floats up every 2s
        if (f.buff.conch > 0 && (f.conchAcc = (f.conchAcc || 0) + dt) >= 3) {      // Conch Call: your companion types a right letter every 3s
            f.conchAcc = 0;
            const cur = currentMyEntry(), want = ([r, c]) => g.letters[r][c] !== g.puzzle.solution[r][c] && !Game.isLocked(r, c);
            const cell = (cur && Game.cellsOf(cur).find(want)) || scopeAll().find(want);
            if (cell) { Game.setLetters([[cell[0], cell[1], g.puzzle.solution[cell[0]][cell[1]]]]); const el = Game.cellEl(cell[0], cell[1]); if (el) { U.restart(el, "flip"); Powers.aura(el, ["🐚"], "pop", 2, 500); } }
        }
        secretTick(f, g, dt);
        forgeTick(f, g, dt);
        seaTick(f, g, dt);
        duneTick(f, g, dt);
        caveTick(f, g);
        glitchTick(f, g, dt);
        if (f.me.sinkhole > 0 && f.sink && (f.sinkAcc = (f.sinkAcc || 0) + dt) >= 1.5) { f.sinkAcc = 0; spreadSink(f, g); }
        if (f.me.heatrise > 0 && (f.heatAcc = (f.heatAcc || 0) + dt) >= 1) {   // Rising Heat: it sweeps your board from the top, two letters a second
            f.heatAcc = 0;
            const safe = safeCells(), next = scopeAll().filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c) && !safe.has(r + "," + c)).sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, f.buff.armor > 0 ? 1 : 2);
            if (next.length) bossWipe(next.map(([r, c]) => [r, c, ""]));
        }
        if (f.molten && f.molten.size) {                                    // Molten Letters: not retyped in time, they melt away
            const now = performance.now();
            for (const [id, until] of [...f.molten]) if (now > until) {
                f.molten.delete(id);
                const [r, c] = id.split(",").map(Number), el = Game.cellEl(r, c);
                if (el) el.classList.remove("molten");
                if (g.letters[r][c] && !Game.isLocked(r, c)) bossWipe([[r, c, ""]]);
            }
        }
        if (f.me.holylight > 0 && f.holy) {                                  // Holy Light wanders over your board
            const h = f.holy;
            h.a += (Math.random() - 0.5) * 2.4 * dt;
            h.x += Math.cos(h.a) * 0.09 * dt; h.y += Math.sin(h.a) * 0.09 * dt;
            if (h.x < 0.15 || h.x > 0.85) { h.a = Math.PI - h.a; h.x = U.clamp(h.x, 0.15, 0.85); }
            if (h.y < 0.15 || h.y > 0.85) { h.a = -h.a; h.y = U.clamp(h.y, 0.15, 0.85); }
        }
        if (f.bombAt && (f.bombAt.t -= dt) <= 0) {                           // the Cannonball goes off
            const { r, c } = f.bombAt, n = g.puzzle.size;
            f.bombAt = null;
            const hit = blastArea(r, c)
                .filter(([r2, c2]) => r2 >= 0 && c2 >= 0 && r2 < n && c2 < n && g.puzzle.solution[r2][c2] !== "." && g.letters[r2][c2] && !Game.isLocked(r2, c2));
            hit.forEach(([r2, c2]) => { const el = Game.cellEl(r2, c2); if (el) U.restart(el, "scorched"); });
            bossWipe(hit.map(([r2, c2]) => [r2, c2, ""]));
            const at = Game.cellEl(r, c);
            if (at) { const p = U.center(at); FX.burst({ x: p.x, y: p.y, n: 50, colors: ["#ff9f1c", "#ff3d00", "#ffd23f", "#2b2233"], shape: "star", speed: [150, 500], gravity: 300, life: [0.5, 1], size: [4, 9] }); }
            Sound.custom(Powers.MOVES.carnival.find(m => m.kind === "bomb").sound);
            if (at) { const p = U.center(at), reach = at.offsetWidth * 2.9; FX.ring({ x: p.x, y: p.y, color: "#ff9f1c", r: reach, life: 0.6 }); FX.ring({ x: p.x, y: p.y, color: "#ffd23f", r: reach * 0.65, life: 0.45 }); }
            hit.forEach(([r2, c2], i) => { const el = Game.cellEl(r2, c2); if (el) setTimeout(() => { const q = U.center(el); FX.burst({ x: q.x, y: q.y, n: 5, colors: ["#ff9f1c", "#2b2233", "#ffd23f"], speed: [80, 220], gravity: 400, life: [0.35, 0.7], size: [3, 6] }); }, Math.hypot(...[0, 1].map(k => [r2 - r, c2 - c][k])) * 60); });
            FX.shake(18, 700);
        }
        if (f.curse && (f.curse.t -= dt) <= 0) {                              // Scorpion Sting: no word in time, and the poison wipes yours
            f.curse = null;
            const cells = Game.cellsOf(currentMyEntry()).filter(([r, c]) => g.letters[r][c] && !Game.isLocked(r, c));
            cells.forEach(([r, c]) => { const el = Game.cellEl(r, c); if (el) U.restart(el, "scorched"); });
            bossWipe(cells.map(([r, c]) => [r, c, ""]));
            floatText("The poison wiped your word 🦂", false);
        }
        if (f.combo > 1 && !(f.buff.lucky > 0) && now - f.lastWordAt > comboWindow()) f.combo = 0;
        updateHp();
        if (f.pending) {
            f.windup -= dt;
            if (f.windup <= 0) attack();
        } else if (f.puzzle && !(f.ult && f.ult.holding())) {
            f.nextMove -= dt / (f.enraged ? RAGE_COOLDOWN : 1);            // enraged: the cooldown runs 35% shorter, from the moment it gets angry
            if (f.nextMove <= 0) { f.nextMove = f.th.every * (0.8 + Math.random() * 0.4); windUp(); }
        }
        if (f.ult && f.puzzle && !f.switching) f.ult.step(dt, { botTime: f.botTime, enraged: f.enraged, pending: !!f.pending });
        applyMe();
        Game.markBossChanges(tickBefore);                   // letters that fell out, ran away, got eaten or blown up this tick
        drawFight();
    }, 100);

    function lose(why) {
        const f = fight;
        if (!f || f.over) return;
        // Extra Life: come back once (not when you give up yourself)
        if (f.extraLife && why === "boss") {
            f.extraLife = false;
            f.lifeUsed = true;
            for (let i = 0; i < 3; i++) { const last = f.done[f.done.length - 1]; if (last) wipe(Game.cellsOf(last), true); }
            f.word = null;
            refreshDone();
            notice("🕹️", "Extra Life", "", "good", 2600);
            Sound.custom(Powers.ABILITIES.find(a => a.kind === "extralife").sound);
            speak("WHAT? You're still here?!", 2400);
            drawFight();
            return;
        }
        f.over = true;
        f.pending = null;
        clearMe();
        clearWarn();
        countAttempt();
        // lost or given up in a later phase: the rematch starts at that phase (phase-restart.ts)
        const lost = restartAfter({ key: f.key, phase: f.phase, phases: f.phases, special: !!special(), credited: f.credited }, Game.state.puzzle ? Game.state.puzzle.seed : "");
        const again = lost && savesPhases(modeNow()) ? lost : null;
        if (again) checkpoints()[f.key] = again; else delete checkpoints()[f.key];       // Hardcore keeps none
        save();
        const b = bossOf(f.world);
        const text = { boss: ["The boss finished its puzzle first.", `${b.name} Got There First`, "The boss solved its whole board before you. Block its attacks by finishing words, and save an ability for when it's close."],
            surrender: ["You gave up this fight.", "Retreat", "Every boss can be beaten. Try a different set of abilities from the shop."],
            reveal: ["You revealed the puzzle.", "Puzzle Revealed", "Every boss can be beaten. Try a different set of abilities from the shop."] }[why] || [];
        Game.endLoss({ title: why === "boss" ? `${b.name} Wins` : "Gave Up", text: text[0] });
        Sound.play("wrong");
        Sound.music("lose", { loop: false, v: 0.42, fade: 1 });           // game-over music
        FX.shake(10, 420);
        const sp = special(), tries = triesNow();
        const tryNote = sp === "daily" ? `Attempt ${tries} used. Your right words stay locked in for the next one. A win now scores ${tries * DAILY_TRY_COST} fewer points; your best of the day is kept.` : null;
        loseCard({ world: f.world, level: 5, kicker: sp ? `BOSS · ATTEMPT ${tries}` : why !== "boss" ? "BOSS FIGHT · GAVE UP" : "BOSS FIGHT · LOST", title: text[1], note: tryNote || (again ? text[2] + " " + restartLine(again.phase, again.words.length) : lost ? text[2] + " Hardcore keeps no saves: the fight starts over at Phase 1." : text[2]),
            again: again ? `Restart Phase ${again.phase}` : null, art: bossSvg(f.world) });
        speak(why !== "boss" ? U.pick(["Running away?", "Ha! I knew it!", "Come back when you're ready!"]) : U.pick(["Better luck next time!", "Too slow!", "Ha! Rematch?"]), 5000);
        drawFight();
    }

    Bus.on("puzzle", ({ fresh, puzzle, phase }) => {
        if (phase) { showPanel(); drawItemBar(); return; }               // a boss's phase 2: the same fight goes on
        if (isBossLevel(puzzle) && U.view() === "level" && !(Game.state.solved && !fresh)) startFight(fresh);
        else if (isBossLevel(puzzle) && U.view() === "level") showPanel();
        else { hidePanel(); }
        drawItemBar();
    });
    // back on a boss's board without it being loaded again (Home or Stats and back): the same as a restored board
    Bus.on("resume", ({ puzzle }) => {
        if (isBossLevel(puzzle) && U.view() === "level" && !Game.state.solved) startFight(false);
        else if (isBossLevel(puzzle) && U.view() === "level") showPanel();
        drawItemBar();
    });
    Bus.on("word", onWord);
    // a lesson's tip, when you start it fresh
    Bus.on("puzzle", ({ fresh, puzzle }) => {
        const c = current();
        if (!fresh || !c || c.level === 5 || !puzzle || puzzle.mode !== "campaign") return;
        const lesson = lessonOf(c.si, c.level);
        if (lesson) setTimeout(() => FX.toast({ icon: "📘", kicker: `LESSON · ${lesson.name.toUpperCase()}`, title: lesson.practise, text: `💡 ${lesson.tip}`, ms: 7000 }), 1200);
    });
    // a level played before says it's a new puzzle, so a different board doesn't look like a mistake
    Bus.on("puzzle", ({ fresh, puzzle, phase }) => {
        const c = current();
        if (!fresh || phase || !c || c.special || !puzzle || puzzle.mode !== "campaign" || !playedBefore(c.world, c.level)) return;
        setTimeout(() => FX.toast({ icon: "🎲", kicker: "A FRESH PUZZLE", title: "New Board. New Clues.", ms: 5000 }), c.level === 5 ? 10000 : 300);
    });
    Bus.on("surrender", () => {
        if (fight && !fight.over && isBossLevel(Game.state.puzzle)) lose("reveal");     // Reveal Puzzle = a lost attempt, with the same Rematch / Return / New Boss card
    });

    // Phase 2: solving the boss's first puzzle doesn't end the fight. The boss powers up full screen,
    // you get a bigger puzzle (a Challenge grid instead of a normal 5x5, or a bigger Expert grid), and the boss starts
    // over on the board you just solved: a new race, a little faster and angrier every phase.
    // The next phase ALWAYS starts the moment you finish a board (if its puzzle is still
    // being made, the boss powers up and you wait for it; only if it can't be made at all does the fight end there).
    function nextPhase(game) {
        if (!fight || fight.over || fight.switching || fight.phase >= fight.phases || !isBossLevel(game.puzzle) || U.view() !== "level") return false;
        fight.switching = true;
        fight.closest = Math.max(fight.closest, bossPct());          // how close the boss got (stars)
        switchPhase();
        return true;
    }
    async function switchPhase() {
        const f = fight, c = current(), k = f.phase + 1, [d2, s2] = laterPhases(map && c && map[c.si])[k - 2] || ["expert", 9];
        f.pending = null;
        f.windup = 0;
        clearMe();
        clearWarn();
        const portrait = portraitEl();
        // each phase has its own, more intense song (audio/CREDITS.txt); its build-up plays during the power-up
        Sound.music(bossSong(f.world, k), { v: 0.4, fade: 0.5 });
        const final = k === f.phases && f.phases > 2;
        await FX.cinematic(cc => Bosses.phase(cc, f.world, `${label(d2, s2)}!`, final ? "The final phase. Everything it has left." : "A bigger puzzle for you. The boss starts over on the board you just solved.",
            { phase: k, phases: f.phases, until: () => Sound.buildDone() }));
        if (fight !== f || f.over) return;
        if (!f.next[k]) {                                   // still being made: cover the board and wait
            waiting(true);
            const pz = await (f.fetches && f.fetches[k] ? f.fetches[k].catch(() => null) : null);
            waiting(false);
            if (fight !== f || f.over) return;
            if (!pz) {                                      // it couldn't be made: the fight ends with the boards you've beaten
                f.phases = f.phase;
                f.switching = false;
                FX.toast({ icon: "⚠️", kicker: "BOSS FIGHT", title: "The Next Phase Couldn't Load", text: "You win this one as it stands.", ms: 4000 });
                Game.checkWin();
                return;
            }
            f.next[k] = Object.assign(pz, { mode: "campaign", world: f.world, level: 5, phase: k });
        }
        const p1 = Game.state.puzzle;
        Game.startPhase(f.next[k]);
        enterPhase(f, k, p1, k - 1);
        speak(final ? U.pick(["THIS ENDS NOW!", "You'll never finish this one!", "My final form!"]) : U.pick(["You think that was hard?!", "Now I'm serious!", `Round ${k}!`]), 3000);
        Sound.play("start");
    }

    // The state of phase k: the boss starts over on `bossPz`, the board you solved before it, every phase angrier than the one before
    // (attacking more often, winding up faster and hitting harder). `from` is the phase its moves were last set for.
    function enterPhase(f, k, bossPz, from) {
        const c = current(), [d2, s2] = laterPhases(map && c && map[c.si])[k - 2] || ["expert", 9];
        f.phase = k;
        f.switching = false;
        f.th = phaseThreat(f.th, from, k, PHASE_PACE);
        setBossPuzzle(bossPz, bossPz.seed + 7);          // the boss's new board: the one you just solved
        if (f.ult) f.ult.phase();                       // its meter starts empty again
        f.boss = {};
        f.myLog = [];
        f.botTime = botTimeFor(d2, s2, c ? paceOf(c.world) : 0, k, c ? c.world : f.world);
        f.drips = [];
        if (f.enraged) setEnraged(false);
        f.nextMove = Math.max(6, f.th.first * 0.6);
        Bosses.arena(f.world, f.id).classList.add("phase2");
        setChaos((k - 1) * (CHAOS_FINALE[f.world] ? CHAOS_FINALE[f.world] / (f.phases - 1) : 1));    // the arena goes wilder with every phase
        if (k < f.phases) setTimeout(() => fight === f && Sound.preloadMusic(bossSong(f.world, k + 1)), 9000);
        drawPanel(true);
        updateHp();
        keepCheckpoint(f);
    }

    // The boss is beaten: it shatters full screen, then the world's own win animation plays
    async function bossFinale(c) {
        if (!fight) return;
        fight.over = true;
        fight.pending = null;
        clearMe();
        clearWarn();
        drawFight();
        panel.classList.add("ko");
        Sound.music("win", { loop: false, v: 0.45, fade: 0.6 });          // victory music
        Sound.sample("ko", { v: 0.6 });
        await c.wait(250);
        await Bosses.ko(c, fight.world);
        Lairs.free();                                       // the place is its own again: the world's win plays in it
    }
    // stars for a boss: how close it got (its board, the moment you finished each of yours)
    const STAR_CLOSE = [0.85, 0.6];
    function bossStars() {
        if (!fight) return 1;
        const close = Math.max(fight.closest, bossPct());
        return close <= STAR_CLOSE[1] ? 3 : close <= STAR_CLOSE[0] ? 2 : 1;
    }


    // ---------------------------------------------------------------------------------------------
    // The mascot's lines in the campaign: it talks about the lesson you're
    // on, the boss you're fighting and the Everbook's story. null = use its normal line.
    // ---------------------------------------------------------------------------------------------
    const SKILL_WORD = {
        definitions: ["That's a straight definition, cracked!", "Plain clue, plain answer. Nailed it."], blanks: ["The phrase filled itself in!", "Hum the phrase, fill the blank. Perfect."],
        plurals: ["Plural clue, plural answer. You spotted it!", "See that S at the end? That's the trick."], tense: ["You matched the tense!", "-ED clue, -ED answer. Nice."],
        crossings: ["The crossings gave it away. That's the pro move.", "Down helped Across. Exactly right."], synonyms: ["Same meaning, same part of speech. Got it!"],
        categories: ["Example and category: you read the direction right!"], speech: ["You heard that one out loud!"], speed: ["Keep moving, keep moving!", "Fast! Don't stop now."],
        wordplay: ["You didn't take the '?' literally. Clever!"], double: ["The OTHER meaning! You saw through it."], misdirection: ["It tried to trick you and you didn't fall for it."],
        parts: ["You read the grammar. That's how pros do it."], theme: ["That one fits the theme!"], long: ["A long one! That opens the whole grid."],
        clean: ["Careful and clean. No checking needed."], mixed: ["Every trick in the book!"]
    };
    function mascotLine(event, info) {
        const v = U.view();
        if (v === "campaign") {
            if (event === "start" || event === "hello") {
                const f = map ? frontier() : null;
                if (!f) return null;
                const id = map[f.si].world, up = f.level === 5 ? bossOf(id).name : "Level " + f.level;
                if (id === "rift") return `The Cursed Angel is waiting in the rift. Next up: ${up}.`;
                if (parentPage(id)) return `${bossOf(id).name} still has the ${pageName(parentPage(id))} page. Next up: ${up}.`;
                return `${pageName(id)}'s page of the Everbook is waiting. Next up: ${up}.`;
            }
            return null;
        }
        if (v !== "level" || !data.playing) return null;
        const c = current();
        if (!c) return null;
        const boss = c.level === 5, lesson = lessonOf(c.si, c.level), b = bossOf(c.world);
        switch (event) {
            case "start": {
                const own = typeof Companions !== "undefined" ? (boss ? Companions.boss(c.world, "before") : Companions.level(c.world, c.level)) : null;
                const rule = boss && c.world === "rift" ? `${b.name} wants the whole Everbook. Solve your board before it solves its own, and watch for the rows its rays are aiming at!`
                    : boss && surged(c.world) ? "It's fast, but it can't take a hit. Every word you finish cracks its board, so keep them coming!"
                    : riftLevel(Game.state.puzzle) ? `${b.name} is watching. Finish words to push the ${Corruption.theme(c.world).label.toLowerCase()} back, and fight off its tricks!`
                    : boss ? `${pageHolder(pageOf(c.world)) === c.world && !pageWon(pageOf(c.world)) ? `${b.name} has the ${pageName(pageOf(c.world))} page.` : `${b.name} wants a rematch.`} Solve your board before it solves its own, and finish a word fast when it winds up an attack!`
                    : lesson ? `Lesson: ${lesson.name}. ${lesson.tip}` : null;
                return c.special ? rule : [own, rule];
            }
            case "word": return boss ? (typeof Companions !== "undefined" && Math.random() < 0.5 && Companions.boss(c.world, "during")) || U.pick(["Pulling ahead!", "Push, push!", "Keep the combo going!", "It can't keep up!"]) : lesson && SKILL_WORD[lesson.id] ? U.pick(SKILL_WORD[lesson.id]) : null;
            case "idle": return boss ? U.pick(["Try an ability: keys 1, 2 and 3!", "A word finished fast blocks its next attack!", "Fill the short words first, they cross the long ones."]) : lesson ? `Remember the lesson: ${lesson.tip}` : null;
            case "wrong": return lesson && lesson.id === "clean" ? "Careful: only trust letters that work across AND down." : null;
            case "surrender": return boss ? [typeof Companions !== "undefined" && !c.special ? Companions.boss(c.world, "lose") : null, `${b.name} ${pageHolder(pageOf(c.world)) === c.world && !pageWon(pageOf(c.world)) ? "keeps the page" : "takes this one"} for now. Try different abilities from the shop!`]
                : "Every pro has had a tough level. Try it again with the tip in mind.";
            case "win": {
                const cm = info && info.campaign;
                if (!cm) return null;
                if (cm.boss && cm.special) return cm.special === "daily" ? U.pick(["Today's boss is down! Nice racing.", "That's today's boss beaten. See you tomorrow!"]) : U.pick(["Boss beaten! Want another?", "Down it goes! Pick a new one?"]);
                if (cm.boss) {
                    const own = typeof Companions !== "undefined" ? Companions.boss(c.world, "win") : null;
                    const on = cm.newWorld ? ` On to ${cm.newWorld.name}.` : "", sky = cm.openRift ? " ...but what's that light in the sky?" : "";
                    const taken = { hollow: "Did you see that? Squirrels! They took our page into that tree.", atlantis: "A trident! Out of nowhere! Poseidon has our page.",
                        dunes: "The sand ate the page. The whole page!", cave: "Something under the mountain grabbed it. We're going down there, aren't we?" };
                    return [own, cm.epilogue ? "The angel is beaten and the rift is closing. The Everbook is safe. For good."
                        : cm.theft ? taken[cm.theft]
                        : cm.finished ? `The Everbook is whole again! Every word is back. You did it!${sky}`
                        : cm.pageGot ? `You won back the ${pageName(cm.pageGot)} page!${on}${sky}` : `${b.name} is beaten.${on}${sky}`];
                }
                const next = cm.next && cm.next.world === c.world && cm.next.level < 5 ? lessonOf(c.si, cm.next.level) : null;
                const stars = cm.stars === 3 ? "Three stars: lesson mastered!" : `${cm.stars} star${cm.stars > 1 ? "s" : ""}. Replay it for the rest.`;
                return `${stars}${next ? ` Next lesson: ${next.name}.` : cm.next && cm.next.level === 5 ? ` Next: ${b.name}!` : ""}`;
            }
            default: return null;
        }
    }

    // ---------------------------------------------------------------------------------------------
    // The home screen's campaign card
    // ---------------------------------------------------------------------------------------------
    // the Home screen: today's boss, under the Challenge in the Daily card
    async function drawHomeBoss() {
        const chip = $("#home-daily-boss");
        if (!chip) return;
        const world = await fetch(`/api/boss/daily?date=${dayStr()}`).then(r => (r.ok ? r.json() : null)).then(r => r && r.world).catch(() => null);
        if (!world || !Bosses.info(world)) { chip.hidden = true; return; }
        const b = bossOf(world), w = Worlds.byId[world], stars = ((data.specials || {})["daily-" + dayStr()]) || 0;
        chip.hidden = false;
        chip.style.setProperty("--boss", b.color);
        chip.querySelector(".bchip-art").innerHTML = bossSvg(world);
        chip.querySelector(".chip-name").textContent = "Today's Boss: " + b.name;
        chip.querySelector(".chip-sub").textContent = w ? w.name : "";
        const rec = Game.scores()[dayStr().replace(/-/g, "") + "-boss"];
        const tries = ((data.specials || {})["daily-" + dayStr() + "-tries"]) || 0;
        chip.querySelector(".chip-state").textContent = rec ? `✓ ${rec.points} pts  ·  ${"★".repeat(stars)}${"☆".repeat(3 - stars)}` : tries ? `Fight  ·  Attempt ${tries + 1}` : "Fight";
        chip.classList.toggle("done", !!stars);
    }
    $("#home-daily-boss") && $("#home-daily-boss").addEventListener("click", () => playSpecial("daily"));
    async function drawHomeCard() {
        drawHomeBoss();
        const el = $("#home-campaign");
        if (!el) return;
        try {
            await fetchMap();
        } catch (err) {
            el.textContent = U.describe(err).title === "You're Offline" ? "The campaign needs a connection." : "The campaign couldn't be loaded. Trying again…";
            let fired = false;
            const again = () => { if (fired) return; fired = true; removeEventListener("online", again); clearTimeout(timer); if (U.view() === "home") drawHomeCard(); };
            const timer = setTimeout(again, 20000);
            addEventListener("online", again);
            return;
        }
        const t = totals(), f = frontier(), w = Worlds.byId[map[f.si].world];
        el.innerHTML = "";
        const done = t.levels >= t.max;
        el.append(
            U.el("div", { class: "hc-bar", style: { "--k": (t.levels / t.max).toFixed(3) } }, U.el("i"),
                // the made-over world's uncleared levels, glitched, after what's filled
                ...(glitched() ? [U.el("b", { style: { "--n": ([1, 2, 3, 4, 5].filter(L => !data.levels[keyOf(REMIX.world, L)]).length / t.max).toFixed(3) } })] : [])),
            U.el("p", { class: "hc-line" + (glitched() ? " glitched" : ""), text: `${t.levels} of ${t.max} Levels  ·  ${t.stars} ★` }),
            U.el("a", { class: "btn primary", href: "#campaign", text: done ? "See the Map" : t.levels ? `Continue: ${w.name}, ${f.level === 5 ? "Boss" : "Level " + f.level}` : "Start the Campaign",
                onclick: () => { wantIsland = !!t.levels && !done; data.section = f.si; data.sel = f.level; data.playing = null; save(); } }));
    }

    // ---------------------------------------------------------------------------------------------
    // Buttons, keys and swipes on the stage
    // ---------------------------------------------------------------------------------------------
    // BETA helpers: a small strip on the stage. Unlock All opens every world and level
    // (data.betaUnlock), and every ability too, and can be switched back. Set BETA to false to hide it (kept for beta testing).
    const BETA = false;
    if (BETA) {
        const give = U.el("button", { type: "button", class: "btn small", text: "+500 Coins" });
        const open = U.el("button", { type: "button", class: "btn small" });
        const strip = U.el("div", { class: "cm-beta", role: "group", "aria-label": "Beta tools" }, U.el("b", { text: "Beta" }), give, open);
        const label = () => { open.textContent = data.betaUnlock ? "Lock Again" : "Unlock All"; open.classList.toggle("primary", !!data.betaUnlock); };
        const redraw = () => { if (onStage()) { drawBar(); drawStage(); drawPage(); refreshAtlas(); } drawItemBar(); };
        give.addEventListener("click", () => {
            data.coins = (data.coins || 0) + 500;
            save(); redraw(); Sound.play("coin");
            FX.toast({ icon: "🪙", kicker: "Beta", title: "+500 Coins", text: `You have ${data.coins} now.`, ms: 2200 });
        });
        open.addEventListener("click", () => {
            data.betaUnlock = !data.betaUnlock;
            // every ability opens too (unlockedAbility), each with its free uses if it has none yet
            if (data.betaUnlock) for (const a of ABILITIES) if (!(data.owned[a.id] > 0)) data.owned[a.id] = FREE_USES;
            save(); label();
            if (typeof Collection !== "undefined") Collection.apply();      // (the Collection opens too, or closes again)
            if (full) { map = visibleMap(); data.section = U.clamp(data.section || 0, 0, map.length - 1); const f = frontier(); data.shown = f.si + "-" + f.level; save(); }
            redraw(); Sound.play(data.betaUnlock ? "sparkle" : "select");
            FX.toast({ icon: data.betaUnlock ? "🔓" : "🔒", kicker: "Beta", title: data.betaUnlock ? "Everything Unlocked" : "Locked Again", text: data.betaUnlock ? "Every level and ability is open." : "Levels and abilities open as you clear them again.", ms: 2400 });
        });
        label();
        // on the page itself, not inside the campaign's view (which is zoomed with the rest of the app)
        document.body.appendChild(strip);
    }
    $("#cm-book").addEventListener("click", () => openBook("contents"));
    $("#cm-atlas").addEventListener("click", () => openAtlas());
    // a step along the road (the side islands, the arrow keys, a swipe): only to a world that's open
    const step = k => { const to = neighbour(data.section, k); if (map[to] && sectionOpen(to)) go(to); };
    $("#cm-prev").addEventListener("click", () => step(-1));
    $("#cm-next").addEventListener("click", () => step(1));
    // The story (story.js): the Everbook's pages, one per world, won back by beating its boss
    // what the Stats screen shows about the campaign: the worlds you can see (never a secret one you haven't opened)
    async function statsRecord() {
        await fetchMap();
        // (a secret world that isn't open yet is only marked as one: nothing about it is given away)
        return { coins: data.coins || 0, glitched: glitched(), worlds: full.filter(s => (s.remix ? remixOn() : !(s.world === REMIX.of && remixOn()))).map(s => {
            const si = map.indexOf(s);
            if (si < 0) return { secret: true, locked: true, levels: [] };
            return { world: s.world, glitched: !!s.remix && glitched(), name: Worlds.byId[s.world] ? Worlds.byId[s.world].name : s.world, boss: bossOf(s.world).name, color: bossOf(s.world).color,
                beaten: !!data.levels[keyOf(s.world, 5)],
                levels: LV(si).map(level => { const r = data.levels[keyOf(s.world, level)]; return { level, done: !!r, stars: r ? r.stars || 0 : 0 }; }) };
        }) };
    }
    function storyPages() {
        return (map || []).filter(s => !s.secret).map(s => { const world = s.remix || s.world, holder = pageHolder(world); return { world, name: pageName(world), holder,
            boss: bossOf(holder).name, color: bossOf(world).color, won: pageWon(world) }; });
    }
    // after a boss's first defeat: its page flies into the book (and the finale, once every page is back), or a secret
    // world's boss snatches it on the way
    async function storyAfterBoss(c, info) {
        const cm = info && info.campaign;
        if (!cm || !cm.boss || !cm.firstClear || !map) return;
        if (cm.theft) { await theftScene(c, SECRETS.find(s => s.id === cm.theft)); return; }
        if (!cm.epilogue && !cm.pageGot) return;
        await U.need("story").catch(() => null);
        if (typeof Story === "undefined") return;
        if (cm.epilogue) { await Story.epilogue(c, storyPages(), heroLook()); return; }       // the Cursed Angel: the end of the story
        const pages = storyPages();
        await Story.page(c, pages, cm.pageGot);
        if (!c.skipped && cm.finished) { await c.wait(300); await Story.finale(c, pages); }
    }
    // keys: the arrows change world, 1-5 pick a stop, Enter plays it, B opens the book
    addEventListener("keydown", e => {
        if (atlasOn) { if (!e.ctrlKey && !e.metaKey && !e.altKey && !bookOn() && !FX.playing && !document.querySelector("#overlay .results, .ask-modal, .hm-modal")) atlasKey(e); return; }
        if (!onStage() || diving || e.ctrlKey || e.metaKey || e.altKey || FX.playing || document.querySelector("#overlay .results, .ask-modal, .hm-modal") || (e.target as any).closest("input, textarea, select")) return;
        if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
        else if (/^[1-5]$/.test(e.key) && LV(data.section).includes(+e.key)) pickLevel(+e.key);
        else if (e.key === "Enter" && !(e.target as any).closest("button, a") && unlocked(data.section, data.sel)) dive(data.sel);
        else if (e.key === "m" || e.key === "M") openAtlas();
        else if (e.key === "b" || e.key === "B") openBook("contents");
        else if (e.key === "Escape") pageEl.classList.remove("up");
    });
    // a phone: swipe the stage to change world; tap the page's top to pull it up or let it down
    let touchAt = null;
    stage.addEventListener("touchstart", e => { touchAt = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    stage.addEventListener("touchend", e => {
        if (!touchAt || !map) return;
        const dx = e.changedTouches[0].clientX - touchAt[0], dy = e.changedTouches[0].clientY - touchAt[1];
        touchAt = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    });
    stage.addEventListener("click", e => { if (e.target === stage || e.target === stopsEl) pageEl.classList.remove("up"); });
    pageEl.addEventListener("click", e => {
        if (phone.matches && (e.target === pageEl || (e.target as any).closest(".dk-title, .dk-folio, .dk-kicker, .dk-facts"))) pageEl.classList.toggle("up");
    });
    // The island leans toward the pointer. Keep the changing transform on the plane itself:
    // changing inherited --rx/--rz variables on the stage restyled every stop, prop, gate and hero.
    const lean = { x: 0, y: 0, tx: 0, ty: 0, stopFrame: null };
    const leanPlane = document.getElementById("cm-plane");
    let stageRect = null;
    function measureStage() {
        const r = stage.getBoundingClientRect();
        stageRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    function resetLean() {
        lean.x = lean.y = lean.tx = lean.ty = 0;
        if (lean.stopFrame) lean.stopFrame();
        lean.stopFrame = null;
        if (leanPlane) leanPlane.style.removeProperty("transform");
    }
    function leanStep() {
        if (U.view() !== "campaign" || U.motion() === "still") { lean.stopFrame = null; resetLean(); return false; }
        lean.x += (lean.tx - lean.x) * 0.09; lean.y += (lean.ty - lean.y) * 0.09;
        if (leanPlane) leanPlane.style.transform = `rotateX(${(57 - lean.y * 5).toFixed(3)}deg) rotateZ(${(-lean.x * 8).toFixed(3)}deg)`;
        const keep = Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.002;
        if (!keep) lean.stopFrame = null;
        return keep;
    }
    const leanTo = (x, y) => {
        lean.tx = x; lean.ty = y;
        if (!lean.stopFrame) lean.stopFrame = U.frames.add(leanStep, 60, 1, "campaign-tilt");
    };
    stage.addEventListener("pointerenter", measureStage, { passive: true });
    stage.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse" || U.motion() !== "full") return;
        if (!stageRect || !stageRect.width || !stageRect.height) measureStage();
        if (!stageRect || !stageRect.width || !stageRect.height) return;
        leanTo((e.clientX - stageRect.left) / stageRect.width - 0.5, (e.clientY - stageRect.top) / stageRect.height - 0.5);
    }, { passive: true });
    stage.addEventListener("pointerleave", () => leanTo(0, 0));
    if (typeof ResizeObserver === "function") new ResizeObserver(measureStage).observe(stage);
    addEventListener("resize", measureStage, { passive: true });
    // the page is a sheet on a phone
    phone.addEventListener("change", () => { if (onStage()) { drawStage(); drawPage(); } });

    return {
        statsRecord, onView, complete: campaignDone, openRift: () => playRiftArrival(), showMap, warmStage, play, playSpecial, heroLook, hero: () => (data.hero ? heroLook() : null), biome, prop: (world, r) => PROPS[biome(world).prop](r), editHero, secretOpen, secretEarned, beatenBosses, backToMode, ready: fetchMap, storyPages, storyAfterBoss, playIntro: () => FX.cinematic(c => Story.intro(c, storyPages())), isSecretWorld, corrupts, glitched, anySecret: () => remixOn() || SECRETS.some(s => secretOpen(s.world)), nextPhase, next, slotName, apiUrl, titles, cardInfo, onWin, bestLine, bossFinale, drawHomeCard, bossSvg, openShop,
        isBossLevel, syncSlots, addCoins: n => { data.coins = (data.coins || 0) + n; save(); }, spendCoins: n => { if ((data.coins || 0) < n) return false; data.coins -= n; save(); return true; }, get coins() { return data.coins || 0; }, get betaUnlocked() { return !!data.betaUnlock; }, mascotLine, dailyTries, pageWon, pageOf, abilities: ABILITIES, items: ITEMS, unlockedAbilities, useItem, useAbility,
        get playing() { return data.playing; }, get fight() { return fight; }
    };
}
