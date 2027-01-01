// @vitest-environment node
// A first visit downloads what Home needs: the scripts only some screens want are fetched when they're used, neither by
// the page nor by the service worker as it installs (they were a fifth of the first visit).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { LAZY_NEW, LAZY_PORTED, rewritePage } from "../../scripts/page.mjs";

const web = resolve(__dirname, "../../../web");
const page = rewritePage(readFileSync(resolve(web, "index.html"), "utf8"), { entry: "js/islands.js", css: "css/site.css" });
const lazy = [...Object.keys(LAZY_PORTED), ...Object.keys(LAZY_NEW)];

describe("a first visit", () => {
  it("has no page link that fetches them", () => {
    expect(page).not.toMatch(/rel="(prefetch|preload)"/);
  });

  it("installs the service worker without them", async () => {
    const on: Record<string, (e: { waitUntil(p: Promise<void>): void }) => void> = {}, added: string[] = [];
    const self = { addEventListener: (name: string, f: never) => { on[name] = f; }, skipWaiting: vi.fn() };
    const caches = { open: async () => ({ put: async () => {}, add: async (u: string) => { added.push(u); } }) };
    const answer = { ok: true, clone: () => answer, text: async () => page };
    new Function("self", "caches", "fetch", "PerformanceObserver", readFileSync(resolve(web, "sw.js"), "utf8"))(self, caches, async () => answer, class { observe() {} });
    let done: Promise<void> | null = null;
    on.install!({ waitUntil: p => { done = p; } });
    await done;
    expect(added).toContain("/js/islands.js");
    expect(added).toContain("/css/site.css");
    for (const path of lazy) expect(added).not.toContain("/" + path);
  });
});
