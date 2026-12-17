// Runs the old tests (src/test/js, written for web/js) against the new frontend, unchanged: whenever one reads a script
// in web/js, it gets that script's port from src/ instead, with the types taken out and the old global name given back.
// Stylesheets, sounds and the Java files are read as they are (the new site is built from the same ones).
// Usage: node --import ./scripts/old-tests.mjs --test ../src/test/js/*.mjs   (src/test/old-checks.test.ts does this)
import fs from "node:fs";
import { stripTypeScriptTypes, syncBuiltinESMExports } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const slashes = path => path.split(String.fromCharCode(92)).join("/");
const WEB_JS = slashes(resolve(FRONTEND, "..", "web", "js")).toLowerCase() + "/";
const read = fs.readFileSync;
const source = path => read(join(FRONTEND, path), "utf8").replace(/\r\n/g, "\n");

// where each old script went: the translations list theirs (with their fingerprints), the rest are here
const PORTS = Object.fromEntries([...source("src/legacy/drift.test.ts").matchAll(/"js\/([^"]+)\.js": \{ port: "([^"]+)"/g)].map(m => [m[1], m[2]]));
Object.assign(PORTS, {
    "score": "src/game/score.ts", "quests": "src/game/quests.ts", "icon-acts": "src/rewards/icon-acts.ts",
    "changelog": "src/features/changelog/changelog.ts", "heist": "src/art/heist.ts", "travel": "src/art/travel.ts",
});
// the old global each one made, where the port doesn't already declare it under that name
const GLOBALS = {
    "util": "const U = startUtil().U;", "glyphs": "const Glyph = startGlyphs();", "bosses": "const Bosses = startBosses();",
    "mate-looks": "const MateLooks = startMateLooks();", "achievements": "const Achievements = startAchievements();",
    "boss-pace": "const BossPace = startBossPace();", "collection": "const Collection = startCollection();",
    "board-shows": "const BoardShows = startBoardShows();", "trail-acts": "const TrailActs = startTrailActs();",
    "powers": "const Powers = startPowers();", "spells": "const Spells = startSpells();", "spells-abilities": "startSpellsAbilities();",
    "spells-machines": "startSpellsMachines();", "spells-moves": "startSpellsMoves();", "spells-secret": "startSpellsSecret();",
    "icon-acts": "const IconActs = iconActs;", "quests": "const Quests = quests;", "changelog": "const Changelog = changelog;",
};

// Types are taken out leaving no gaps, so checks that look for a line of code find it as it's written.
function untyped(code) {
    const bare = stripTypeScriptTypes(code);
    let out = "", gap = false;
    for (let i = 0; i < code.length; i++) {
        const removed = bare[i] === " " && (code[i] !== " " || (gap && /^ *\S/.test(code.slice(i)) && bare[i + code.slice(i).search(/\S/)] === " "));
        if (removed) { gap = true; continue; }
        if (gap && /[),;]/.test(bare[i])) out = out.replace(/ +$/, "");
        gap = false;
        out += bare[i];
    }
    return out;
}

function asScript(name) {
    const path = PORTS[name];
    if (!path) throw new Error(`old tests: web/js/${name}.js has no port listed in scripts/old-tests.mjs`);
    let code = untyped(source(path));
    // what it imports from another script is made in a closed scope of its own, except between the lairs files, which
    // the tests read one after another. Other imports (screens, which no check runs) are left out.
    code = code.replace(/^import \{([^}]*)\} from "([^"]+)";$/gm, (line, names, from) => {
        if (/lairs/.test(from) || !fs.existsSync(join(FRONTEND, dirname(path), from + ".ts"))) return "";
        const other = untyped(source(join(dirname(path), from + ".ts"))).replace(/^export /gm, "");
        return `const {${names}} = (() => {\n${other}\nreturn {${names}};\n})();`;
    });
    code = code.replace(/^export /gm, "");
    // the old scripts are indented by four, inside one function
    if (/^  \S/m.test(code)) code = code.replace(/^ +/gm, spaces => spaces + spaces);
    return code + "\n" + (GLOBALS[name] || "") + "\n";
}

fs.readFileSync = function (file, options) {
    const path = slashes(file instanceof URL ? fileURLToPath(file) : typeof file === "string" ? resolve(file) : "");
    if (!path.toLowerCase().startsWith(WEB_JS) || !path.endsWith(".js")) return read.apply(this, arguments);
    const text = asScript(path.slice(WEB_JS.length, -3));
    return options ? text : Buffer.from(text);
};
syncBuiltinESMExports();
