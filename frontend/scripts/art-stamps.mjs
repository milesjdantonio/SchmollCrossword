// Stamps for the reward pictures: a short fingerprint of each folder, put on the end of its pictures' addresses.
// The service worker shows the copy it has kept under an address, so a repainted picture needs a new one: with the old
// address a returning player would see last version's picture under this version's movement.
// Usage: node scripts/art-stamps.mjs   (after repainting anything; painted-boards.test.ts fails until it's been run)
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FOLDERS = { bd: ["bd", "bd/s"], hl: ["hl/v"], fx: ["fx"] };
export const FILES = ["frontend/src/core/collection.ts", "web/js/collection.js"];
/** a picture the stylesheet asks for itself */
export const CSS = "web/css/cosmetics.css", SQUARE = /trail-square\.webp(\?\w+)?/g;
export const LINE = /const ART = \{[^}]*\};/;

export function stamps() {
    return Object.fromEntries(Object.entries(FOLDERS).map(([name, dirs]) => {
        const sum = createHash("sha256");
        for (const dir of dirs) for (const f of readdirSync(resolve(ROOT, "web/img", dir)).filter(f => f.endsWith(".webp")).sort())
            sum.update(`${dir}/${f}`).update(readFileSync(resolve(ROOT, "web/img", dir, f)));
        return [name, sum.digest("hex").slice(0, 6)];
    }));
}

export function line() {
    return `const ART = { ${Object.entries(stamps()).map(([k, v]) => `${k}: "${v}"`).join(", ")} };`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    for (const file of FILES) {
        const at = resolve(ROOT, file), text = readFileSync(at, "utf8");
        if (!LINE.test(text)) throw new Error(`no ART line in ${file}`);
        writeFileSync(at, text.replace(LINE, line()));
    }
    const at = resolve(ROOT, CSS);
    writeFileSync(at, readFileSync(at, "utf8").replace(SQUARE, `trail-square.webp?${stamps().fx}`));
}
