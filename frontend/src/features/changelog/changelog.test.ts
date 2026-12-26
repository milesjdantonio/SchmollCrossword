// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Release } from "./changelog";

const web = resolve(__dirname, "../../../../web/js");
const util = readFileSync(resolve(web, "util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const source = readFileSync(resolve(web, "changelog.js"), "utf8");

let small: Release[] = [];
let saved: Record<string, unknown> = {};
let asks: unknown[] = [];
let answer = true;
const opened: string[] = [];
const U = {
  el,
  store: { get: (k: string, f: unknown) => (k in saved ? saved[k] : f), set: (k: string, v: unknown) => { saved[k] = v; } },
  ask: async (options: unknown) => { asks.push(options); return answer; },
};
const Legal = { open: (name: string) => { opened.push(name); } };

interface Api {
  VERSION: string;
  RELEASES: Release[];
  shouldPrompt(seen: unknown, release: Release, playedBefore: unknown): boolean;
  offer(): Promise<void>;
  body(): Element[];
}

/** Both versions, fresh, so each starts without having asked. */
async function both(): Promise<[string, Api, () => void][]> {
  vi.resetModules();
  const made = await import("./changelog");
  // the old script marks a new player as it loads; the new one when told to start
  let old: Api | null = null;
  const loadOld = () => { old = new Function("U", "Legal", source + "\nreturn Changelog;")(U, Legal) as Api; };
  loadOld();
  // the shipped update has a date; these tests are about an update that isn't released yet
  const unreleased: Release = { version: "0.8", date: null, changes: [] };
  small = made.changelog.RELEASES.filter(r => r.small);
  old!.RELEASES[0] = unreleased;
  made.changelog.RELEASES[0] = unreleased;
  saved = {};
  return [["old", old!, loadOld], ["new", made.changelog, made.startChangelog]];
}

const out: Release = { version: "v0.9.0", date: "2027-01-15", changes: ["One", "Two"] };

beforeEach(() => {
  saved = {};
  asks = [];
  answer = true;
  opened.length = 0;
  vi.stubGlobal("U", U);
  vi.stubGlobal("Legal", Legal);
  vi.stubGlobal("SCHMOLL_RETURNING", true);
  location.hash = "";
});
afterEach(() => vi.unstubAllGlobals());

describe("the changelog", () => {
  it("lists the same releases and says the same about who to tell", async () => {
    const [[, old], [, made]] = await both() as [[string, Api, () => void], [string, Api, () => void]];
    expect(made.RELEASES).toEqual(old.RELEASES);
    expect(made.VERSION).toBe(old.VERSION);
    expect(Object.keys(made).sort()).toEqual(Object.keys(old).sort());
    for (const seen of [null, "0.7", "0.8"]) for (const release of [out, { ...out, date: null }]) for (const before of [true, false, undefined]) {
      expect(made.shouldPrompt(seen, release, before)).toBe(old.shouldPrompt(seen, release, before));
    }
  });

  it("draws the same page, released or not", async () => {
    const versions = await both();
    const draw = () => versions.map(([, api]) => api.body().map(e => e.outerHTML).join(""));
    const [unreleasedOld, unreleasedNew] = draw();
    expect(unreleasedNew).toBe(unreleasedOld);
    expect(saved).toEqual({});
    for (const [, api] of versions) api.RELEASES[0] = out;
    const [releasedOld, releasedNew] = draw();
    expect(releasedNew).toBe(releasedOld);
    expect(releasedNew).toContain("Released January 15, 2027");
    expect(saved).toEqual({ release: "v0.9.0" });
  });

  it("draws a named update's number under its name, and its changes in groups", async () => {
    const release: Release = { name: "A Name", version: "v1.2.3", date: null, changes: [], groups: [{ title: "First", changes: ["One", "Two"] }, { title: "Second", changes: ["Three"] }] };
    for (const [name, api] of await both()) {
      api.RELEASES[0] = release;
      const section = api.body()[0]!;
      expect(section.querySelector("h3")!.textContent, name).toBe("A Name");
      expect(section.querySelector("h3 + .cl-number")!.textContent, name).toBe("v1.2.3");
      expect([...section.querySelectorAll("h4")].map(h => [h.textContent, h.nextElementSibling!.children.length]), name).toEqual([["First", 2], ["Second", 1]]);
      expect(section.textContent, name).not.toContain("will be listed here");
    }
  });

  it("offers a released update once, and opens it if wanted", async () => {
    for (const [name, api] of await both()) {
      saved = {}; asks = []; opened.length = 0;
      await api.offer();
      expect(asks, name).toEqual([]);                       // nothing is released
      api.RELEASES[0] = out;
      await api.offer();
      await api.offer();
      expect(asks, name).toEqual([{ title: "An Update While You Were Away", yes: "Open Changelog", no: "Close", foot: "v0.9.0" }]);
      expect(opened, name).toEqual(["changelog"]);
      expect(saved, name).toEqual({ release: "v0.9.0" });
    }
  });

  it("tells nobody about a small update, and opens the note at the last big one", async () => {
    for (const [name, api] of await both()) {
      expect(small.length, name).toBeGreaterThan(0);
      api.RELEASES[0] = out;
      api.RELEASES.unshift({ name: "Bug Fix", version: "v0.9.9", date: "2027-02-01", small: true, changes: ["Three"] });
      saved = { release: "v0.9.0" }; asks = [];
      await api.offer();
      expect(asks, name).toEqual([]);                       // they've heard about v0.9.0
      saved = {};
      await api.offer();
      expect(asks, name).toEqual([expect.objectContaining({ foot: "v0.9.0" })]);
      expect(saved, name).toEqual({ release: "v0.9.0" });
      expect(api.body().map(s => s.classList.contains("cl-news")).slice(0, 3), name).toEqual([false, true, false]);
    }
  });

  it("waits for a screen with no clock running", async () => {
    for (const [name, api] of await both()) {
      saved = {}; asks = []; answer = false;
      api.RELEASES[0] = out;
      location.hash = "#play";
      await api.offer();
      expect(asks, name).toEqual([]);
      location.hash = "#stats";
      await vi.waitFor(() => expect(saved, name).toEqual({ release: "v0.9.0" }));
      expect(asks.length, name).toBe(1);
    }
  });

  it("starts nothing in storage while no update is released", async () => {
    vi.stubGlobal("SCHMOLL_RETURNING", false);
    const [, [, , start]] = await both() as [unknown, [string, Api, () => void]];
    start();
    expect(saved).toEqual({});
  });
});
