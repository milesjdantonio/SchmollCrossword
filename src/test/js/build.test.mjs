// The static build: every link in the built page and its stylesheets leads to a file that's there.
// SITE_DIR checks another folder the same way (the new frontend's frontend/dist, after its build).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../../../web-build/build.mjs";

const SITE = process.env.SITE_DIR || join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "web");

test("the built site's links all lead somewhere", () => {
    const out = mkdtempSync(join(tmpdir(), "schmoll-build-"));
    try {
        const names = build(SITE, out);
        const page = readFileSync(join(out, "index.html"), "utf8");
        const links = [...page.matchAll(/(?:src|href)="((?:v\/)?(?:js|css|vendor|fonts)\/[^"?#]+)"/g)].map(m => m[1]);
        assert.ok(links.length > (process.env.SITE_DIR ? 15 : 40), links.length + " links");   // (the new frontend joins its scripts)
        for (const link of links) { assert.match(link, /^v\/.*-[0-9a-f]{32}\.\w+$/); assert.ok(existsSync(join(out, link)), link); }
        for (const [path, name] of names) {
            assert.ok(existsSync(join(out, path)), "the plain name stays: " + path);
            if (!path.endsWith(".css")) continue;
            for (const [, , url] of readFileSync(join(out, name), "utf8").matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
                if (/^(data:|https?:|#)/.test(url)) continue;
                const file = url.split(/[?#]/)[0];
                assert.ok(existsSync(file.startsWith("/") ? join(out, file) : join(out, dirname(name), file)), `${path}: ${url}`);
            }
        }
    } finally { rmSync(out, { recursive: true, force: true }); }
});
