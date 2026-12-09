// The licence notices of the libraries inside the built site. The list comes from what each build really bundled (see
// vite.config.ts), not from package.json, so a library that arrives through another one is included and one that is
// only installed isn't.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** The folder of the library a bundled module came from, or null for the game's own code. */
export function packageFolder(id) {
    const path = id.replace(/^\0/, "").replace(/\?.*$/, "").replace(/\\/g, "/");
    return /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1] ?? null;
}

/** One text with every library's name, version and licence. A library without a licence file stops the build. */
export function notices(folders) {
    const found = new Map();
    for (const folder of folders) {
        const { name, version, license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
        const files = readdirSync(folder).filter(f => /^(licen[cs]e|copying|notice)/i.test(f)).sort();
        if (!files.length) throw new Error(`${name} ${version} is in the build but has no licence file (${license}): add its notice by hand`);
        const text = files.map(f => readFileSync(join(folder, f), "utf8").replace(/\r\n/g, "\n").trim()).join("\n\n");
        found.set(`${name} ${version}`, `${name} ${version} (${license})\n\n${text}\n`);
    }
    const head = "Libraries inside this site's scripts, and their licences.\n"
        + "(Rive, Motion and Supabase are separate files, each with its licence beside it under vendor/.)\n";
    return [head, ...[...found.keys()].sort().map(key => found.get(key))].join("\n" + "-".repeat(72) + "\n\n");
}
