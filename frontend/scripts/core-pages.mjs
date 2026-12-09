// The shared scripts' entries for page.mjs.

/** Replaced by a start function in src/core: the line left where each script was. util.js hands out three names. */
export const CORE = {
    "js/util.js": "Object.assign(window, window.__slots.startUtil());",
    "js/sound.js": "window.Sound = window.__slots.startSound();",
    "js/mascot.js": "window.Mascot = window.__slots.startMascot();",
    "js/achievements.js": "window.Achievements = window.__slots.startAchievements();",
    "js/boss-pace.js": "window.BossPace = window.__slots.startBossPace();",
    "js/collection.js": "window.Collection = window.__slots.startCollection();",
    "js/challenge.js": "window.Challenge = window.__slots.startChallenge();",
    "js/afk.js": "window.__slots.startAfk();",
};

/**
 * Scripts that run before the app (the page's head) or on another page: still plain scripts of their own, now typed.
 * Their types are stripped into the old file's name (no tsconfig, so nothing turns them strict), and nothing else about
 * the page changes.
 */
export const PLAIN_PORTED = { "js/boot.js": "src/plain/boot.ts", "js/perf.js": "src/plain/perf.ts", "js/admin.js": "src/plain/admin.ts",
    // the two painters are web workers too, started by their path (isle-paint.js fetches atlas-paint.js itself)
    "js/atlas-paint.js": "src/plain/atlas-paint.ts", "js/isle-paint.js": "src/plain/isle-paint.ts" };
