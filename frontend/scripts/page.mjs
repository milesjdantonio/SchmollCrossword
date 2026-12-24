// How the game's page (web/index.html) becomes the new app's page. The old page is the single source of markup while
// screens move to React one at a time:
//   - a script that has been ported is left out (its React replacement is in the module bundle),
//   - one that did things as it loaded (listeners, drawing) leaves a one-line script in its place, so its
//     replacement starts at the same point among the old scripts (SLOTS),
//   - the module bundle goes before the game's scripts, so the names it defines exist when they run,
//   - every game script gets `defer`, which keeps them in document order together with the module.
// Used by the dev server (vite.config.ts) and the production build (assemble.mjs).

/** Legacy scripts that React/TypeScript has replaced. */
export const PORTED = ["js/archive.js", "js/stats.js", "js/maker.js", "js/friends.js", "js/account.js", "js/legal.js", "js/score.js", "js/quests.js",
    "js/app.js", "js/game.js", "js/changelog.js", "js/credits.js", "js/leaderboard.js", "js/howto.js", "js/hero.js",
    "js/campaign.js", "js/icon-acts.js", "js/lairs.js", "js/lairs-a.js", "js/lairs-b.js", "js/lairs-c.js", "js/lairs-d.js",
    "js/boss-looks.js", "js/companions.js", "js/cover-art.js", "js/bosses.js", "js/cosmetics.js", "js/mate-looks.js", "js/glyphs.js",
    "js/atlas-map.js", "js/journey.js", "js/atlas.js",
    "js/worlds/arcade-scene.js", "js/worlds/candy-scene.js", "js/worlds/carnival-scene.js", "js/worlds/desert-scene.js", "js/worlds/garden-scene.js", "js/worlds/library-scene.js", "js/worlds/ocean-scene.js", "js/worlds/overdrive-scene.js", "js/worlds/paper-scene.js", "js/worlds/rain-scene.js", "js/worlds/robot-scene.js", "js/worlds/sky-scene.js", "js/worlds/snow-scene.js", "js/worlds/squirrel-scene.js", "js/worlds/volcano-scene.js", "js/worlds/secret-scenes-a.js", "js/worlds/secret-scenes-b.js"];

/**
 * Ported scripts the page only loads when wanted (U.need). Each is built on its own into the .islands file named here,
 * which takes the old script's place under the same name, so the page and util.js don't change.
 */
export const LAZY_PORTED = { "js/story.js": "story.js", "js/travel.js": "travel.js", "js/heist.js": "heist.js" };

/** New scripts the page only loads when wanted (U.need), with no old script before them: path -> .islands file. */
export const LAZY_NEW = { "js/ultimate.js": "ultimate.js", "js/ultimate-art.js": "ultimate-art.js", "js/scene-worker.js": "scene-worker.js", "js/rive-worker.js": "rive-worker.js" };

/** Ported scripts whose replacement must start where they used to: the line left in their place. */
export const SLOTS = {
    "js/glyphs.js": "window.Glyph = window.__slots.glyphs();",
    "js/mate-looks.js": "window.MateLooks = window.__slots.mateLooks();",
    "js/bosses.js": "window.Bosses = window.__slots.bosses();",
    "js/campaign.js": "window.Campaign = window.__slots.campaign();",
    "js/journey.js": "window.Journey = window.__slots.journey();",
    "js/leaderboard.js": "window.__slots.leaderboard();",
    "js/game.js": "window.Game = window.__slots.game();",
    "js/quests.js": "window.__slots.quests();",
    "js/howto.js": "window.__slots.howto();",
    "js/credits.js": "window.__slots.credits();",
    "js/changelog.js": "window.__slots.changelog();",
    "js/app.js": "window.App = window.__slots.app();",
};
export const slotName = src => src.replace(/[^/]+$/, "slot-$&");

/**
 * Starts that leave follow-up work queued (a microtask), which has to run before the next script does. Between two
 * scripts the browser runs it; inside one it would wait. So in the built site a joined file ends after each of these
 * (src/test/joined-slots.test.ts finds them).
 */
export const ENDS_A_FILE = ["js/glyphs.js", "js/fx.js", "js/mascot.js", "js/game.js", "js/collection.js", "js/corruption.js",
    "js/campaign.js", "js/journey.js", "js/challenge.js", "js/app.js"];

import { CORE, PLAIN_PORTED } from "./core-pages.mjs";
export { PLAIN_PORTED };

// the shared scripts (src/core): every one starts where its script was
PORTED.push(...Object.keys(CORE));
Object.assign(SLOTS, CORE);

// the effects and worlds (src/effects): every one starts where its script was
const EFFECTS = {
    "js/fx.js": "window.FX = window.__slots.startFx();",
    "js/anim.js": "window.Anim = window.__slots.startAnim();",
    "js/boxes.js": "window.Boxes = window.__slots.startBoxes();",
    "js/spells.js": "window.Spells = window.__slots.startSpells();",
    "js/spells-abilities.js": "window.__slots.startSpellsAbilities();",
    "js/spells-moves.js": "window.__slots.startSpellsMoves();",
    "js/spells-machines.js": "window.__slots.startSpellsMachines();",
    "js/spells-secret.js": "window.__slots.startSpellsSecret();",
    "js/powers.js": "window.Powers = window.__slots.startPowers();",
    "js/chaos.js": "window.Chaos = window.__slots.startChaos();",
    "js/chaos-art.js": "window.ChaosArt = window.__slots.startChaosArt();",
    "js/trail-acts.js": "window.TrailActs = window.__slots.startTrailActs();",
    "js/board-shows.js": "window.BoardShows = window.__slots.startBoardShows();",
    "js/corruption.js": "window.Corruption = window.__slots.startCorruption();",
    "js/corruption-rift.js": "window.__slots.startCorruptionRift();",
    "js/corruption-dunes.js": "window.__slots.startCorruptionDunes();",
    "js/corruption-hollow.js": "window.__slots.startCorruptionHollow();",
    "js/corruption-atlantis.js": "window.__slots.startCorruptionAtlantis();",
    "js/corruption-cave.js": "window.__slots.startCorruptionCave();",
    "js/corruption-overdrive.js": "window.__slots.startCorruptionOverdrive();",
    "js/worlds.js": "window.Worlds = window.__slots.startWorlds();",
    "js/worlds/arcade.js": "window.__slots.startWorldArcade();",
    "js/worlds/candy.js": "window.__slots.startWorldCandy();",
    "js/worlds/carnival.js": "window.__slots.startWorldCarnival();",
    "js/worlds/classic.js": "window.__slots.startWorldClassic();",
    "js/worlds/desert.js": "window.__slots.startWorldDesert();",
    "js/worlds/garden.js": "window.__slots.startWorldGarden();",
    "js/worlds/library.js": "window.__slots.startWorldLibrary();",
    "js/worlds/ocean.js": "window.__slots.startWorldOcean();",
    "js/worlds/overdrive.js": "window.__slots.startWorldOverdrive();",
    "js/worlds/paper.js": "window.__slots.startWorldPaper();",
    "js/worlds/rain.js": "window.__slots.startWorldRain();",
    "js/worlds/rift.js": "window.__slots.startWorldRift();",
    "js/worlds/robot.js": "window.__slots.startWorldRobot();",
    "js/worlds/secret-companions.js": "window.SecretCompanions = window.__slots.startWorldSecretCompanions();",
    "js/worlds/secret-wins.js": "window.SecretWins = window.__slots.startWorldSecretWins();",
    "js/worlds/secret-worlds.js": "window.__slots.startWorldSecretWorlds();",
    "js/worlds/sky.js": "window.__slots.startWorldSky();",
    "js/worlds/snow.js": "window.__slots.startWorldSnow();",
    "js/worlds/space.js": "window.__slots.startWorldSpace();",
    "js/worlds/squirrel.js": "window.__slots.startWorldSquirrel();",
    "js/worlds/volcano.js": "window.__slots.startWorldVolcano();",
};
PORTED.push(...Object.keys(EFFECTS));
Object.assign(SLOTS, EFFECTS);

const BODY_SCRIPT = /^[ \t]*<script src="(js\/[^"]+)"><\/script>[ \t]*\r?\n/gm;
const STYLESHEET = /^[ \t]*<link rel="stylesheet" href="(css\/[^"]+)">[ \t]*\r?\n/gm;
const HEAD_END = "</head>";

/** The stylesheets the page links to, in order. */
export function stylesheets(html) {
    return [...html.matchAll(STYLESHEET)].map(m => m[1]);
}

/**
 * @param {string} html web/index.html
 * @param {{ entry: string, css?: string }} options the module's address and, to load one stylesheet instead of all, its address
 */
export function rewritePage(html, { entry, css }) {
    const split = html.indexOf(HEAD_END);
    if (split < 0) throw new Error("the page has no </head>");
    let head = html.slice(0, split);
    let body = html.slice(split);

    if (css) {
        let placed = false;
        head = head.replace(STYLESHEET, () => {
            if (placed) return "";
            placed = true;
            return `    <link rel="stylesheet" href="${css}">\n`;
        });
        if (!placed) throw new Error("the page links no stylesheets");
    }

    // a link that fetches nothing: only so the build can give the script its content's name, and U.need can find it
    const lazy = Object.keys(LAZY_NEW).map(src => `    <link rel="lazy-script" href="${src}" data-lazy="${src.slice(3, -3)}">\n`).join("");
    head += lazy;

    const left = new Set(PORTED);
    let first = true;
    body = body.replace(BODY_SCRIPT, (_all, src) => {
        const module = first ? `    <script type="module" src="${entry}"></script>\n` : "";
        first = false;
        if (left.delete(src)) return src in SLOTS ? `${module}    <script defer src="${slotName(src)}"></script>` + String.fromCharCode(10) : module;
        return `${module}    <script defer src="${src}"></script>\n`;
    });
    if (first) throw new Error("the page has no game scripts");
    if (left.size) throw new Error("ported scripts the page doesn't load: " + [...left].join(", "));
    return head + body;
}

const SCRIPT_LINE = /^[ \t]*<script defer src="([^"]+)"><\/script>[ \t]*\r?\n/gm;

/**
 * For the built site: the one-line slot scripts that follow each other become one file, in the same order. Each line
 * keeps to itself, as a script does: one that fails is reported and the rest still run.
 * @param {string} page the rewritten page
 * @returns {{ page: string, files: Record<string, string> }}
 */
export function joinSlots(page) {
    const bySlot = new Map(Object.keys(SLOTS).map(src => [slotName(src), src]));
    /** @type {Record<string, string>} */
    const files = {};
    let open = null, count = 0, end = 0;
    const joined = page.replace(SCRIPT_LINE, (line, src, at) => {
        // only scripts with nothing between them go together
        if (at !== end) open = null;
        end = at + line.length;
        const old = bySlot.get(src);
        if (!old) { open = null; return line; }
        const first = !open;
        if (first) { open = `js/slots-${++count}.js`; files[open] = ""; }
        files[open] += `try{${SLOTS[old]}}catch(e){reportError(e)}\n`;
        const out = first ? line.replace(src, open) : "";
        if (ENDS_A_FILE.includes(old)) open = null;
        return out;
    });
    return { page: joined, files };
}
