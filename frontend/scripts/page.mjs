// How the game's page (web/index.html) becomes the new app's page. The old page is the single source of markup while
// screens move to React one at a time:
//   - a script that has been ported is left out (its React replacement is in the module bundle),
//   - one that did things as it loaded (listeners, drawing) leaves a one-line script in its place, so its
//     replacement starts at the same point among the old scripts (SLOTS),
//   - the module bundle goes before the game's scripts, so the names it defines exist when they run,
//   - every game script gets `defer`, which keeps them in document order together with the module.
// Used by the dev server (vite.config.ts) and the production build (assemble.mjs).

/** Legacy scripts that React/TypeScript has replaced. */
export const PORTED = ["js/archive.js", "js/stats.js", "js/maker.js", "js/friends.js", "js/account.js", "js/legal.js", "js/score.js", "js/quests.js", "js/app.js", "js/game.js", "js/campaign.js", "js/icon-acts.js",
    "js/lairs.js", "js/lairs-a.js", "js/lairs-b.js", "js/lairs-c.js", "js/lairs-d.js",
    "js/boss-looks.js", "js/companions.js", "js/cover-art.js", "js/bosses.js", "js/cosmetics.js", "js/mate-looks.js", "js/glyphs.js",
    "js/atlas-map.js", "js/journey.js", "js/atlas.js"];

/** Ported scripts whose replacement must start where they used to: the line left in their place. */
export const SLOTS = {
    "js/glyphs.js": "window.Glyph = window.__slots.glyphs();",
    "js/mate-looks.js": "window.MateLooks = window.__slots.mateLooks();",
    "js/bosses.js": "window.Bosses = window.__slots.bosses();",
    "js/campaign.js": "window.Campaign = window.__slots.campaign();",
    "js/journey.js": "window.Journey = window.__slots.journey();",
    "js/game.js": "window.Game = window.__slots.game();",
    "js/quests.js": "window.__slots.quests();",
    "js/app.js": "window.App = window.__slots.app();",
};
export const slotName = src => src.replace("js/", "js/slot-");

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
