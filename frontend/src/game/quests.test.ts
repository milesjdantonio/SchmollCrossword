// @vitest-environment jsdom
// The TypeScript quests against the old script: the same bank, picks, progress, rewards and card.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as score from "./score";
import { type Info, quests as made } from "./quests";

const web = resolve(__dirname, "../../../web/js");
const util = readFileSync(resolve(web, "util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const { rng, hash } = new Function(util.match(/function rng\(seed\)[\s\S]*?function hash\(text\)[\s\S]*?\n {4}\}/)![0] + "return { rng, hash };")();

// one browser's worth of storage, rewards and campaign, swapped between the two copies
let saved: Record<string, string> = {};
let calls: unknown[] = [];
let finished = false;
let world = "paper";
let waiting = 0;
const KINDS = ["general", "a", "b", "c"];
const U = {
  el, rng, hash,
  esc: (t: string) => t,
  icon: (name: string) => el("i", { class: name }),
  store: { get: (k: string, d: unknown) => (k in saved ? JSON.parse(saved[k]!) : d), set: (k: string, v: unknown) => { saved[k] = JSON.stringify(v); } },
};
const Boxes = {
  SPECIAL: KINDS.slice(1),
  KINDS: Object.fromEntries(KINDS.map(k => [k, { name: k + " Box", colors: ["#111", "#222"] }])),
  kindFor: (seed: string, chance: number) => KINDS[Math.abs(hash(seed + chance)) % KINDS.length]!,
  add: (kind: string, from: string) => { waiting++; calls.push(["box", kind, from]); },
  count: () => waiting,
  boxSvg: (kind: string, size: number) => `<svg data-box="${kind}" width="${size}"></svg>`,
  openAll: () => {},
};
let rewards = { badges: [] as string[], boxes: [{ kind: "a" }] };
const globals = {
  U, Boxes,
  Bus: { on: () => {} },
  Sound: { play: () => {} },
  Worlds: { get current() { return { id: world }; } },
  Campaign: { complete: () => finished },
  Collection: { store: () => rewards, save: (r: typeof rewards) => { rewards = r; calls.push(["rewards", r.badges]); }, owns: () => false },
  Game: { weeklyRecords: () => ({}) },
};
for (const [name, value] of Object.entries(globals)) vi.stubGlobal(name, value);

const source = readFileSync(resolve(web, "quests.js"), "utf8");
const old = new Function(...Object.keys(globals), "dayKey", "weekKey", source + "\nreturn Quests;")(
  ...Object.values(globals), score.dayKey, score.weekKey) as typeof made;

function reset() {
  saved = {}; calls = []; waiting = 0; finished = false; world = "paper";
  rewards = { badges: [], boxes: [{ kind: "a" }] };
}

const base: Info = { size: 5, seconds: 80, squares: 21, points: 200, mistakes: 0, checked: 0, revealed: 0, items: 0,
  letters: "EASTRONGEESKWVYBHFDPMCIL", answers: ["EAGLE", "STARS", "TEN", "APPLE", "DRY", "BONUS", "COMET", "PLANET", "OTTER", "UMBRA"] };
const SAMPLES: Info[] = [
  base,
  ...["easy", "medium", "hard", "challenge"].map(difficulty => ({ ...base, mode: "daily", daily: true, counted: true, difficulty })),
  { ...base, mode: "daily", daily: true, counted: true, difficulty: "hard", seconds: 45, size: 7 },
  { ...base, mode: "daily", daily: true, counted: true, difficulty: "easy", mistakes: 3, checked: 4, revealed: 2, seconds: 500 },
  { ...base, daily: true, counted: true, campaign: { special: "daily", stars: 3, boss: true }, campaignStats: { boss: true, used: 0, blocks: 3, combo: 4, closest: 0.4, counters: 2, hits: 0 } },
  ...[0, 1, 2, 3, 4, 5, 6].map(d => ({ ...base, mode: "archive", archive: true, difficulty: "medium", date: `2026-11-0${d + 1}` })),
  ...[1, 2, 3, 4].map(level => ({ ...base, mode: "campaign", campaign: { stars: 3, level } })),
  { ...base, mode: "campaign", campaign: { stars: 2, level: 5, boss: true }, campaignStats: { boss: true, used: 2, blocks: 5, combo: 2, closest: 0.8, counters: 1, hits: 2 } },
  { ...base, mode: "weekly", week: "2026-11-29", counted: true, seconds: 1000, size: 11, squares: 100 },
  { ...base, custom: true },
];

const yyyymmdd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, "");

beforeEach(() => { reset(); });
afterEach(() => { vi.useRealTimers(); });

describe("quests", () => {
  it("holds the same bank, and every quest counts a solve the same way", () => {
    expect(Object.keys(made.bank)).toEqual(Object.keys(old.bank));
    const wrong: string[] = [];
    for (const id of Object.keys(old.bank)) {
      const a = old.bank[id]!, b = made.bank[id]!;
      for (const key of ["text", "target", "hard", "family", "campaign"] as const) if (a[key] !== b[key]) wrong.push(`${id} ${key}`);
      for (world of ["paper", "space", "rain", "classic"]) {
        const had: string[] = [];
        for (const [n, info] of SAMPLES.entries()) {
          const run = (q: typeof a) => String(q.set ? q.set(info, [...had]) || "" : Number(q.add!(info)) || 0);
          const before = run(a);
          if (before !== run(b)) wrong.push(`${id} sample ${n}`);
          if (a.set && before) had.push(before);
        }
      }
    }
    expect(wrong.slice(0, 10)).toEqual([]);
  });

  it("picks the same quests for two years of days and weeks", () => {
    for (finished of [false, true]) {
      for (let n = 0; n < 730; n++) {
        const day = yyyymmdd(Date.UTC(2026, 11, 1 + n));
        for (const cat of old.banks.CATS) expect(made.dayPick(day, cat)).toBe(old.dayPick(day, cat));
      }
      for (let n = 0; n < 104; n++) {
        const sunday = yyyymmdd(Date.UTC(2026, 10, 29 + 7 * n));
        for (const cat of old.banks.WEEK_CATS) expect(made.weekPick(sunday, cat)).toBe(old.weekPick(sunday, cat));
      }
    }
  });

  /** Plays three weeks of solves, and everything that came of them. */
  function season(api: typeof made) {
    reset();
    vi.useFakeTimers();
    const happened: unknown[] = [];
    for (let day = 0; day < 21; day++) {
      vi.setSystemTime(new Date(2026, 11, 1 + day, 12));
      finished = day > 14;
      for (let n = 0; n < SAMPLES.length * 2; n++) {
        world = ["paper", "space", "rain", "classic", "garden", "snow"][(day + n) % 6]!;
        const info = structuredClone(SAMPLES[(day * 3 + n) % SAMPLES.length]!);
        happened.push(api.onWin(info) ?? null, info.quests ?? null, info.boxes ?? null);
      }
      const card = document.createElement("div");
      api.draw(card);
      happened.push(card.outerHTML, { ...saved });
    }
    return { happened, calls };
  }

  it("moves, rewards, saves and draws the same through three weeks of solves", () => {
    const before = season(old);
    const after = season(made);
    expect(after.calls).toEqual(before.calls);
    expect(before.calls.length).toBeGreaterThan(50);
    expect(after.happened).toEqual(before.happened);
  });
});
