// Builds the website for a static host:  node web-build/build.mjs [source] [output]   (defaults: web, dist)
//
// The output is a copy of the site in which every script, stylesheet and font the pages link to is also saved under
// v/ with a hash of its content in its name (v/js/game-<md5>.js), and index.html points at those names. A name that
// changes with the content can be cached for a year. The plain names stay too, for the files the code loads by name
// (workers, songs, the Rive runtime). The game server does the same on the fly (IndexPage) when it serves the site.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const HASHED_FOLDERS = ["fonts", "vendor", "js", "css"];                 // css last: it links to the fonts
export const LINK = /(src|href)="((?:js|css|vendor|fonts)\/[^"?#]+)"/g;
const CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;

const md5 = data => createHash("md5").update(data).digest("hex");

function filesUnder(dir) {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesUnder(join(dir, e.name)) : [join(dir, e.name)]);
}

// "css/app.css" -> "v/css/app-<md5>.css"
function hashedName(path, data) {
    const ext = posix.extname(path);
    return `v/${path.slice(0, path.length - ext.length)}-${md5(data)}${ext}`;
}

// A stylesheet's links, rewritten for its new home under v/: to the hashed file where there is one, otherwise to the
// plain file by its path from the site's root
function relink(css, path, names) {
    return css.replace(CSS_URL, (all, quote, url) => {
        if (/^(data:|https?:|#|\/)/.test(url)) return all;
        const [, file, tail] = /^([^?#]*)(.*)$/.exec(url);
        const target = posix.normalize(posix.join(posix.dirname(path), file));
        const hashed = names.get(target);
        const to = hashed ? posix.relative(posix.dirname("v/" + path), hashed) : "/" + target;
        return `url(${quote}${to}${tail}${quote})`;
    });
}

export function build(source = join(ROOT, "web"), output = join(ROOT, "dist")) {
    if (!existsSync(join(source, "index.html"))) throw new Error(`no index.html in ${source}`);
    if (!relative(resolve(source), resolve(output)).startsWith("..")) throw new Error("the output can't be inside the source");
    rmSync(output, { recursive: true, force: true });
    cpSync(source, output, { recursive: true });

    const names = new Map();                                             // "js/game.js" -> "v/js/game-<md5>.js"
    for (const folder of HASHED_FOLDERS) {
        for (const file of filesUnder(join(source, folder))) {
            const path = relative(source, file).split(sep).join("/");
            let data = readFileSync(file);
            if (path.endsWith(".css")) data = Buffer.from(relink(data.toString("utf8"), path, names));
            const name = hashedName(path, data);
            names.set(path, name);
            mkdirSync(dirname(join(output, name)), { recursive: true });
            writeFileSync(join(output, name), data);
        }
    }

    const page = readFileSync(join(source, "index.html"), "utf8");
    const missing = [];
    writeFileSync(join(output, "index.html"), page.replace(LINK, (all, attr, path) => {
        if (!names.has(path)) { missing.push(path); return all; }
        return `${attr}="${names.get(path)}"`;
    }));
    if (missing.length) throw new Error("index.html links to files that don't exist: " + missing.join(", "));
    return names;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const [source, output] = process.argv.slice(2);
    const names = build(source && resolve(source), output && resolve(output));
    console.log(`built ${names.size} hashed files into ${output || "dist"}`);
}
