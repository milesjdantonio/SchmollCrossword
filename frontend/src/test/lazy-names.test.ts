// @vitest-environment jsdom
// The story, travel and heist scripts are fetched later, when wanted. Under a fixed name, a returning player's service
// worker would hand the new app the old script it had kept. So in the built site each is asked for by the hash of its
// content: the page lists them as links, the build renames what links name, and U.need runs what the link says.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: the host build, a plain script with no types
import { LINK } from "../../../web-build/build.mjs";
import { LAZY_PORTED, rewritePage } from "../../scripts/page.mjs";
import { startUtil } from "@translated/core";

const page = rewritePage(readFileSync(resolve(__dirname, "../../../web/index.html"), "utf8"), { entry: "js/islands.js", css: "css/site.css" });
const names = Object.keys(LAZY_PORTED).map(path => path.replace(/^js\/|\.js$/g, ""));

describe("scripts fetched later", () => {
  it("are each listed in the page by a link the build renames", () => {
    const renamed = [...page.matchAll(LINK as RegExp)].map(m => m[2]);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(page).toContain(`href="js/${name}.js" data-lazy="${name}"`);
      expect(renamed).toContain(`js/${name}.js`);
    }
  });

  it("are fetched under the name the link gives", () => {
    window.matchMedia = (() => ({ matches: false, addEventListener() {} })) as never;
    const { U } = startUtil() as unknown as { U: { need(name: string): Promise<unknown> } };
    for (const name of names) {
      const hashed = `v/js/${name}-0123456789abcdef0123456789abcdef.js`;
      document.head.innerHTML = `<link rel="prefetch" as="script" href="${hashed}" data-lazy="${name}">`;
      void U.need(name);
      expect(document.head.querySelector("script")?.getAttribute("src")).toBe(hashed);
    }
  });
});
