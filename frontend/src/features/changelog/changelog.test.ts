// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Release } from "./changelog";

const web = resolve(__dirname, "../../../../web/js");
const util = readFileSync(resolve(web, "util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const source = readFileSync(resolve(web, "changelog.js"), "utf8");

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
  old!.RELEASES[0] = unreleased;
  made.changelog.RELEASES[0] = unreleased;
  saved = {};
  return [["old", old!, loadOld], ["new", made.changelog, made.startChangelog]];
}

const out: Release = { version: "Schmoll Crossword Beta 2", date: "2027-01-15", changes: ["One", "Two"] };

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
    expect(saved).toEqual({ release: "Schmoll Crossword Beta 2" });
  });

  it("offers a released update once, and opens it if wanted", async () => {
    for (const [name, api] of await both()) {
      saved = {}; asks = []; opened.length = 0;
      await api.offer();
      expect(asks, name).toEqual([]);                       // nothing is released
      api.RELEASES[0] = out;
      await api.offer();
      await api.offer();
      expect(asks, name).toEqual([{ title: "An Update While You Were Away", yes: "Open Changelog", no: "Close", foot: "Schmoll Crossword Beta 2" }]);
      expect(opened, name).toEqual(["changelog"]);
      expect(saved, name).toEqual({ release: "Schmoll Crossword Beta 2" });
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
      await vi.waitFor(() => expect(saved, name).toEqual({ release: "Schmoll Crossword Beta 2" }));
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
