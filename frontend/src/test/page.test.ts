// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LAZY_PORTED, PORTED, SLOTS, rewritePage, slotName, stylesheets } from "../../scripts/page.mjs";

const web = resolve(__dirname, "../../../web");
const original = readFileSync(resolve(web, "index.html"), "utf8");
const scripts = (html: string) => [...html.matchAll(/<script (?:type="module" |defer )?src="([^"]+)"/g)].map(m => m[1]!);

describe("the link preview", () => {
  const meta = (key: string) => original.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1] ?? "";

  it("points at a picture that ships with the site, light enough for messaging apps", () => {
    const file = resolve(web, meta("og:image").replace("https://www.schmollcrossword.com/", ""));
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).length).toBeLessThan(300_000);
  });

  it("says the same thing everywhere it's shown", () => {
    for (const key of ["title", "description", "image"]) expect(meta(`twitter:${key}`)).toBe(meta(`og:${key}`));
    expect(meta("og:title")).not.toBe("");
  });
});

describe("the new app's page", () => {
  const page = rewritePage(original, { entry: "js/islands.js", css: "css/site.css" });

  it("keeps every script that hasn't been ported, in the old order, behind the module", () => {
    // a ported script is gone, or leaves its one-line stand-in in the same place
    const before = scripts(original).flatMap(s => !PORTED.includes(s) ? [s] : s in SLOTS ? [slotName(s)] : []);
    const after = scripts(page);
    expect(after.filter(s => s !== "js/islands.js")).toEqual(before);
    // boot.js and perf.js stay in the head and run first; the module comes before every body script
    expect(after.indexOf("js/islands.js")).toBe(2);
  });

  it("defers every body script, so they run in order with the module", () => {
    const body = page.slice(page.indexOf("</head>"));
    expect(body.match(/<script src=/g)).toBeNull();
  });

  it("leaves the markup alone", () => {
    const markup = (html: string) => html.slice(html.indexOf("<body>"), html.indexOf('<div id="intro"'));
    expect(markup(page)).toBe(markup(original));
  });

  it("links one stylesheet in place of them all", () => {
    expect(stylesheets(original).length).toBeGreaterThan(10);
    expect(stylesheets(page)).toEqual(["css/site.css"]);
  });

  it("keeps a lazily loaded script's name, for the new one to take its place", () => {
    for (const path of Object.keys(LAZY_PORTED)) {
      expect(existsSync(resolve(web, path))).toBe(true);
      expect(PORTED).not.toContain(path);
      expect(page).toContain(`href="${path}" data-lazy=`);
    }
  });

  it("only replaces files that exist", () => {
    for (const path of PORTED) expect(existsSync(resolve(web, path))).toBe(true);
    for (const path of Object.keys(SLOTS)) expect(PORTED).toContain(path);
  });
});
