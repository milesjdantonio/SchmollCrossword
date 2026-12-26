// The Privacy Notice and the Terms of Use as plain pages (privacy.html, terms.html), made from the same words the
// app shows in Settings > Help & Legal. Google's sign-in settings and search engines need a public address for each.
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const FRONTEND = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONTACT = "schmollcrossword@gmail.com";
const STYLE = `
:root { color-scheme: light dark; --ink: #23232b; --bg: #fbf8f1; --line: #ddd6c6; --accent: #1f6feb; }
@media (prefers-color-scheme: dark) { :root { --ink: #ece9e1; --bg: #1c1c22; --line: #3a3a44; --accent: #7fb2ff; } }
body { margin: 0; background: var(--bg); color: var(--ink); font: 17px/1.6 system-ui, "Segoe UI", sans-serif; }
main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { font-size: 2rem; margin: 0 0 4px; } h3 { margin: 26px 0 6px; font-size: 1.1rem; }
p, li { margin: 0 0 10px; } a { color: var(--accent); }
nav { display: flex; gap: 16px; flex-wrap: wrap; margin: 0 0 22px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.lg-date { opacity: .7; }
`;

export async function legalPages() {
    const dir = mkdtempSync(join(tmpdir(), "schmoll-legal-"));
    try {
        const out = join(dir, "documents.mjs");
        await build({ entryPoints: [join(FRONTEND, "src/features/legal/documents.ts")], bundle: true, format: "esm", platform: "node", outfile: out,
            logLevel: "silent", absWorkingDir: FRONTEND });
        const { documents } = await import(pathToFileURL(out).href);
        const { createElement } = await import("react");
        const { renderToStaticMarkup } = await import("react-dom/server");
        globalThis.U = { CONTACT };
        const docs = documents(() => {}, () => "To remove your name and scores, use Remove My Name in the game's Privacy Notice (Settings > Help & Legal), or email " + CONTACT + ".");
        const pages = {};
        for (const [name, file] of [["privacy", "privacy.html"], ["terms", "terms.html"]]) {
            const doc = docs[name];
            let body = renderToStaticMarkup(createElement("div", null, ...doc.body().map((n, i) => createElement("div", { key: i }, n))));
            body = body.replace(/<button type="button" class="link-btn">Privacy Notice<\/button>/g, '<a href="privacy.html">Privacy Notice</a>')
                .replace(/<button type="button" class="link-btn">Terms<\/button>/g, '<a href="terms.html">Terms</a>')
                .replace(/<button type="button" class="link-btn">Contact<\/button>/g, "Contact")
                .replace(/<details class="lg-qa" open="">/g, "<details>");
            if (/<button/.test(body)) throw new Error(`${file}: a button was left in the page`);
            pages[file] = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
                `<title>${doc.title} - Schmoll Crossword</title><meta name="robots" content="index,follow"><style>${STYLE}</style></head><body><main>` +
                `<nav><a href="/">Schmoll Crossword</a><a href="privacy.html">Privacy Notice</a><a href="terms.html">Terms of Use</a></nav>` +
                `<h1>${doc.title}</h1>${body}</main></body></html>\n`;
        }
        return pages;
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}
