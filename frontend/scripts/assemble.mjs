// Puts the production site together (after `vite build` has made .islands/):
//   - the game's files from web/, with every script minified (top-level names are kept, so they still see each other),
//   - one minified stylesheet in place of the page's two dozen, its slow selectors rewritten (css-keys.mjs),
//   - the React bundle, and the licence notices of the libraries inside the bundles (third-party-licences.txt),
//   - then web-build/build.mjs names everything by its content, as for the old site (the service worker and the
//     host's caching rules rely on that).
// Usage: node scripts/assemble.mjs [--no-media]   (--no-media skips the audio, for quick checks)
import { transform } from "esbuild";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../../web-build/build.mjs";
import { keyStyles } from "./css-keys.mjs";
import { legalPages } from "./legal-pages.mjs";
import { notices } from "./licences.mjs";
import { LAZY_NEW, LAZY_PORTED, PLAIN_PORTED, PORTED, joinSlots, rewritePage, stylesheets } from "./page.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONTEND = resolve(HERE, "..");
const WEB = resolve(FRONTEND, "..", "web");
const ISLANDS = join(FRONTEND, ".islands");
const OUT = join(FRONTEND, "dist");
const noMedia = process.argv.includes("--no-media");

async function minify(code, loader, file) {
    const result = await transform(code, { loader, minify: !process.env.NOMIN, charset: "utf8", legalComments: "inline", sourcefile: file });
    for (const w of result.warnings) console.warn(`${file}:${w.location?.line ?? "?"}  ${w.text}`);
    return result.code;
}

function scriptsUnder(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? scriptsUnder(join(dir, e.name)) : e.name.endsWith(".js") ? [join(dir, e.name)] : []);
}

if (!existsSync(join(ISLANDS, "islands.js"))) throw new Error("run `vite build` first");
const stage = mkdtempSync(join(tmpdir(), "schmoll-stage-"));
try {
    cpSync(WEB, stage, { recursive: true, filter: src => !(noMedia && basename(src) === "audio" && dirname(src) === WEB) });
    for (const path of PORTED) rmSync(join(stage, path));
    // the one-line starts that took the old files' places, joined where they follow each other
    const slots = joinSlots(rewritePage(readFileSync(join(stage, "index.html"), "utf8"), { entry: "js/islands.js", css: "css/site.css" }));
    for (const [path, lines] of Object.entries(slots.files)) writeFileSync(join(stage, path), lines);

    // typed, but still plain scripts: only the types come off (no tsconfig, so nothing turns them strict)
    for (const [path, from] of Object.entries(PLAIN_PORTED)) {
        const made = await transform(readFileSync(join(FRONTEND, from), "utf8"), { loader: "ts", tsconfigRaw: "{}", charset: "utf8", legalComments: "inline" });
        writeFileSync(join(stage, path), made.code);
    }

    let before = 0, after = 0;
    for (const file of [...scriptsUnder(join(stage, "js")), join(stage, "sw.js")]) {
        const code = readFileSync(file, "utf8");
        const small = await minify(code, "js", file.slice(stage.length + 1));
        before += code.length;
        after += small.length;
        writeFileSync(file, small);
    }

    const page = readFileSync(join(stage, "index.html"), "utf8");
    const sheets = stylesheets(page);
    // each file is minified on its own first, so a mistake in one can't swallow the next
    const parts = [];
    for (const sheet of sheets) parts.push(await minify(readFileSync(join(stage, sheet), "utf8"), "css", sheet));
    const islandCss = join(ISLANDS, "islands.css");
    if (existsSync(islandCss)) parts.push(readFileSync(islandCss, "utf8"));
    const keyed = keyStyles(parts.join("\n"));      // (rules that would be tried on every element: css-keys.mjs)
    writeFileSync(join(stage, "css", "site.css"), keyed.css);
    cpSync(join(ISLANDS, "islands.js"), join(stage, "js", "islands.js"));
    for (const [path, built] of Object.entries({ ...LAZY_PORTED, ...LAZY_NEW })) cpSync(join(ISLANDS, built), join(stage, path));
    writeFileSync(join(stage, "index.html"), slots.page);

    // one list from each of the builds in package.json's "build"
    const libraries = ["production", "story", "travel", "heist", "ultimate", "ultimate-art", "scene-worker", "rive-worker"]
        .flatMap(mode => JSON.parse(readFileSync(join(ISLANDS, `libraries-${mode}.json`), "utf8")));
    writeFileSync(join(stage, "third-party-licences.txt"), notices(libraries));

    cpSync(join(stage, "error", "404.html"), join(stage, "404.html"));       // (the host shows this one for a wrong address)
    for (const [file, html] of Object.entries(await legalPages())) writeFileSync(join(stage, file), html);

    const names = build(stage, OUT);
    console.log(`assembled ${names.size} files into dist/ (${sheets.length} stylesheets in one; scripts ${kb(before)} -> ${kb(after)})${noMedia ? ", without audio" : ""}`);
} finally {
    rmSync(stage, { recursive: true, force: true });
}

function kb(n) {
    return Math.round(n / 1024) + " KB";
}
