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

// For a library that ships no licence file: the notice its own source carries.
const BY_HAND = {
    gsap: ["Copyright 2008-2026, GreenSock. All rights reserved.", "Subject to the terms at https://gsap.com/standard-license", "Author: Jack Doyle, jack@greensock.com"],
};

/** One text with every library's name, version and licence. A library with no licence to show stops the build. */
export function notices(folders) {
    const found = new Map();
    for (const folder of folders) {
        const { name, version, license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
        const files = readdirSync(folder).filter(f => /^(licen[cs]e|copying|notice)/i.test(f)).sort();
        if (!files.length && !Object.hasOwn(BY_HAND, name)) throw new Error(`${name} ${version} is in the build but has no licence file (${license}): add its notice by hand`);
        const text = files.length
            ? files.map(f => readFileSync(join(folder, f), "utf8").replace(/\r\n/g, "\n").trim()).join("\n\n")
            : BY_HAND[name].join("\n");
        found.set(`${name} ${version}`, `${name} ${version} (${license})\n\n${text}\n`);
    }
    const head = "Libraries inside this site's scripts, and their licences.\n"
        + "(Rive, Motion and Supabase are separate files, each with its licence beside it under vendor/.)\n";
    return [head, ...[...found.keys()].sort().map(key => found.get(key))].join("\n" + "-".repeat(72) + "\n\n");
}
