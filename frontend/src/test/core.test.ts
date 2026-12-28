// @vitest-environment jsdom
// The shared scripts (util, sound, mascot, achievements, boss pace, collection, challenge, AFK) and the three that stay
// plain scripts (boot, perf, admin), each beside the file it came from: the same clock and dice, the same things done,
// and every audio call, call into the game, saved value and the page itself folded into a fingerprint.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as core from "@translated/core";
import { CORE, PLAIN_PORTED } from "../../scripts/core-pages.mjs";

// every script runs here twice, old and new: more than the usual five seconds on a busy computer
vi.setConfig({ testTimeout: 30_000 });

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web");
const source = (path: string) => readFileSync(resolve(web, path), "utf8");
const g = globalThis as any;

// ---- what happened ----
let hash = 0, count = 0, errors: string[] = [];
const failed = (err: unknown) => String((err as Error)?.message ?? err).slice(0, 200);
function note(line: string) {
  count++;
  for (let i = 0; i < line.length; i++) hash = (Math.imul(hash, 31) + line.charCodeAt(i)) | 0;
}
function say(v: any, depth = 0): string {
  if (typeof v === "number") return String(Math.round(v * 1000) / 1000);
  if (typeof v === "string") return v.length > 300 ? v.slice(0, 300) + v.length : v;
  if (typeof v === "function") return "fn";
  if (v === null || typeof v !== "object") return String(v);
  if (v instanceof g.Node) return `<${v.nodeName} ${(v as any).className?.baseVal ?? (v as any).className ?? ""}>`;
  if (depth > 3) return "…";
  if (Array.isArray(v)) return "[" + v.slice(0, 200).map(x => say(x, depth + 1)).join(",") + "]";
  return "{" + Object.keys(v).slice(0, 60).map(k => k + ":" + say(v[k], depth + 1)).join(",") + "}";
}
const log = (name: string, args: unknown[]) => note(name + "(" + args.map(a => say(a)).join(",") + ")");

// ---- sound that writes down what it's asked ----
let now = 0;
const nodes = new WeakMap<object, string>();
function node(name: string): any {
  const props: Record<string, any> = {};
  const self: any = new Proxy(function () {}, {
    get(_t, key) {
      if (typeof key === "symbol" || key === "then") return undefined;
      if (key in props) return props[key];
      return (props[key] = node(name + "." + key));
    },
    set(_t, key: string, value) { props[key] = value; log(name + "." + key + "=", [typeof value === "function" ? "fn" : value]); return true; },
    apply(_t, _this, args) { log(name, args.map(a => (typeof a === "function" ? nodes.get(a) ?? "fn" : a?.getChannelData ? "buffer" : a))); return node(name + "()"); },
  });
  nodes.set(self, name);
  return self;
}
const buffer = (length = 441) => ({ duration: 60, length, sampleRate: 44100, numberOfChannels: 1, getChannelData: () => new Float32Array(16) });
class FakeAudio {
  state = "running";
  sampleRate = 100;                                   // (so the second and a half of noise is quick to fill)
  destination = node("destination");
  get currentTime() { return now / 1000; }
  resume() { log("resume", []); return Promise.resolve(); }
  suspend() { log("suspend", []); return Promise.resolve(); }
  createBuffer(c: number, n: number, r: number) { log("createBuffer", [c, n, r]); return buffer(n); }
  decodeAudioData(_b: ArrayBuffer, ok: (b: unknown) => void) { ok(buffer()); }
  constructor() {
    for (const kind of ["Gain", "Oscillator", "BiquadFilter", "BufferSource", "Delay", "DynamicsCompressor", "WaveShaper", "StereoPanner", "Convolver", "Analyser"]) {
      (this as any)["create" + kind] = () => { log("create" + kind, []); return node(kind); };
    }
  }
}

// ---- the clock ----
let frames: FrameRequestCallback[] = [];
function seeded() { let a = 12345; return () => (a = (a * 16807) % 2147483647) / 2147483647; }
async function step(ms = 33) {
  now += ms;
  await vi.advanceTimersByTimeAsync(ms);
  const due = frames;
  frames = [];
  for (const f of due) { try { f(now); } catch (err) { errors.push(failed(err)); } }
}
const run = async (n: number, ms = 33) => { for (let i = 0; i < n; i++) await step(ms); };
const attempt = (what: () => unknown) => {
  try { const r = what(); if (r instanceof Promise) r.catch(err => errors.push(failed(err))); } catch (err) { errors.push(failed(err)); }
};

// ---- listeners are taken off again between sides, so one side never hears the other's ----
let added: (() => void)[] = [];
function track() {
  for (const t of [window, document] as any[]) {
    const add = t.addEventListener.bind(t), remove = t.removeEventListener.bind(t);
    t.addEventListener = (type: string, fn: any, opt?: any) => { added.push(() => remove(type, fn, opt)); add(type, fn, opt); };
  }
  g.addEventListener = (window as any).addEventListener;
}
const unhook = () => { for (const off of added) off(); added = []; };

// ---- the rest of the game, stood in for ----
function deep(name: string, known: Record<string, unknown> = {}): any {
  return new Proxy(function () {}, {
    get: (_t, key) => {
      if (typeof key === "symbol") return key === Symbol.toPrimitive ? () => 0 : undefined;
      if (key === "then") return undefined;
      return key in known ? known[key] : deep(name + "." + key);
    },
    apply: (_t, _self, args) => { log(name, args); return undefined; },
  });
}
const puzzle = { mode: "daily", difficulty: "easy", seed: 202611291, size: 5, date: "2026-11-29" };
let coins = 0;
function stubs() {
  const worlds = [
    { id: "paper", name: "Notebook", lines: { win: ["Neat!"], tips: ["A tip."] }, mascot: { name: "Doodle", draw: (...a: unknown[]) => log("draw", [a.length]) } },
    { id: "space", name: "Space" },
    { id: "classic", name: "Classic", plain: true },
  ];
  return {
    Worlds: { list: worlds, current: worlds[0] },
    Game: deep("Game", {
      state: { puzzle, solved: false },
      scores: () => ({ "20261129-medium": { seconds: 100, checked: 2, revealed: 0 }, "20261129-hard": { seconds: 90, surrendered: true } }),
      archiveRecords: () => ({}),
      cellEl: () => document.querySelector("#board .cell"),
    }),
    FX: deep("FX"), TrailActs: deep("TrailActs"), BoardShows: deep("BoardShows", { mini: () => document.createElement("span"), pose: () => ({}) }),
    Bosses: deep("Bosses", { info: () => ({ name: "Boss", color: "#884488", story: "s" }), inner: () => "<g></g>", box: () => 'viewBox="0 0 240 240"', svg: () => "<svg></svg>", list: [] }),
    Campaign: deep("Campaign", { get coins() { return coins; }, spendCoins: (n: number) => { log("spend", [n]); if (coins < n) return false; coins -= n; return true; }, mascotLine: null, anySecret: () => false, unlockAll: () => false, beta: () => false }),
    Companions: deep("Companions", { talk: () => null }),
    Atlas: deep("Atlas"), Hero: deep("Hero", { QUEST_PARTS: [{ id: "hero-top-1", name: "A Hat", key: "top", index: 1 }, { id: "hero-item-2", name: "A Thing", key: "item", index: 2 }], svg: () => "<svg></svg>", fix: (x: unknown) => x }),
  };
}

// ---- one side's page, loaded the way the browser would ----
const page = source("index.html");
const scripts = [...page.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]!);
const slots = CORE as Record<string, string>;
const mine = ["js/util.js", "js/sound.js", "js/mascot.js", "js/achievements.js", "js/boss-pace.js", "js/collection.js", "js/challenge.js", "js/afk.js"];
const support = ["js/score.js", "js/glyphs.js", "js/cosmetics.js", "js/boss-looks.js", "js/mate-looks.js", "js/icon-acts.js"];
const topNames = (text: string) => [...text.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]!);
const names: Record<string, string[]> = {};

function define(path: string) {
  const text = source(path);
  const top = (names[path] ??= topNames(text));
  Object.assign(g, new Function(`${text}\n;return { ${top.join(", ")} };`)());
}

const body = `<div id="account-btn"><span class="me-banner"></span><span class="me-icon"><i>logo</i></span></div><button id="afk-btn">AFK</button><main id="app"><div id="puzzle"><div id="board">${
  '<div class="cell"><span class="letter">A</span></div>'.repeat(9)}</div></div></main><div id="mascot"><div class="mascot-bubble"></div><canvas class="mascot-canvas" width="120" height="120"></canvas><span class="mascot-name"></span></div><div id="overlay"></div><div id="toasts"></div>`;

async function load(side: "old" | "new", saved: Record<string, unknown> = {}) {
  unhook();
  vi.useRealTimers();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2026-12-08T12:00:00") });
  now = 1000;
  frames = [];
  hash = 0;
  count = 0;
  errors = [];
  coins = 500;
  localStorage.clear();
  sessionStorage.clear();
  for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  location.hash = "";
  for (const a of [...document.documentElement.attributes]) document.documentElement.removeAttribute(a.name);
  document.head.innerHTML = "";
  document.body.innerHTML = body;
  vi.spyOn(Math, "random").mockImplementation(seeded());
  Object.assign(g, stubs());
  for (const path of scripts) {
    if (support.includes(path)) { define(path); continue; }
    if (!mine.includes(path)) continue;
    const slot = slots[path]!;
    const start = slot.match(/__slots\.(\w+)\(\)/)![1]! as keyof typeof core;
    try {
      if (side === "new") {
        const made = (core[start] as () => any)();
        const name = slot.match(/^window\.(\w+) = /)?.[1];
        if (name) g[name] = made;
        else if (path === "js/util.js") Object.assign(g, made);
      } else if (path === "js/util.js") define(path);
      else {
        const text = source(path);
        const name = topNames(text)[0];
        const made = new Function(name ? `${text}\n;return ${name};` : text)();
        if (name) g[name] = made;
      }
    } catch (err) { throw new Error(`${side} ${path}: ${(err as Error).message} ${(err as Error).stack?.slice(0, 600)}`); }
  }
}

beforeAll(() => {
  track();
  g.AudioContext = FakeAudio;
  g.fetch = (url: string) => {
    log("fetch", [url]);
    const json = url.endsWith("level-loops.json") ? { "level-paper-1": { loopStart: 1, loopEnd: 20 }, "level-paper-2": {}, "level-space-1": {} } : url.endsWith("songs.json") ? { space: { hit: 6.5, loopStart: 6.5, loopEnd: 40 } } : {};
    return Promise.resolve({ ok: true, json: () => Promise.resolve(json), arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) });
  };
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  g.requestAnimationFrame = (f: FrameRequestCallback) => frames.push(f);
  g.cancelAnimationFrame = () => {};
  g.ResizeObserver = g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.MutationObserver = class { observe() {} disconnect() {} };
  if (g.CSSStyleSheet) g.CSSStyleSheet.prototype.replaceSync ??= () => {};
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const ctx = new Proxy({} as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : (...a: unknown[]) => (log("2d." + k, a), { addColorStop() {} })), set: (t, k: string, v) => ((t[k] = v), true) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ctx as never);
  Element.prototype.animate = function () { return { cancel() {}, finish() {}, addEventListener() {}, finished: Promise.resolve() } as never; };
  Element.prototype.scrollIntoView = () => {};
  vi.spyOn(console, "error").mockImplementation((...a) => { errors.push(a.map(failed).join(" ")); });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterAll(() => { unhook(); vi.useRealTimers(); vi.restoreAllMocks(); });

const stored = () => Object.keys(localStorage).sort().map(k => k + "=" + localStorage.getItem(k)).join(";");
type Mark = (label: string) => void;
async function side(which: "old" | "new", saved: Record<string, unknown>, scenario: (mark: Mark) => Promise<void>) {
  await load(which, saved);
  const marks: [string, number, number, string][] = [];
  const mark: Mark = label => {
    document.body.normalize();
    note(document.documentElement.outerHTML);
    note(stored());
    marks.push([label, hash, count, errors.join(" / ")]);
  };
  mark("loaded");
  await scenario(mark);
  return { marks, count, errors: [...errors] };
}
const report: string[] = [];
afterAll(() => { process.stdout.write(report.join("\n") + "\n"); });
async function same(scenario: (mark: Mark) => Promise<void>, { least = 100, saved = {} as Record<string, unknown> } = {}) {
  const old = await side("old", saved, scenario);
  const made = await side("new", saved, scenario);
  expect(made.marks.map(m => m[0])).toEqual(old.marks.map(m => m[0]));
  made.marks.forEach((m, i) => expect([m[1], m[2], m[3]], "after " + m[0]).toEqual(old.marks[i]!.slice(1)));
  report.push(`${expect.getState().currentTestName!.split(" > ").pop()}: ${old.count} actions, ${old.errors.length} errors${old.errors.length ? " e.g. " + old.errors[0] : ""}`);
  expect(old.count).toBeGreaterThan(least);      // (matching because nothing happened would prove nothing)
}
const press = (key: string) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
const clickAll = (selector: string, most = 12) => [...document.querySelectorAll<HTMLElement>(selector)].slice(0, most).forEach(b => attempt(() => b.click()));

describe("the shared scripts", () => {
  it("each has a slot where its script was", () => {
    for (const path of mine) expect(slots[path], path).toMatch(/__slots\.start/);
    expect(Object.keys(core).length).toBe(mine.length);
  });

  it("util: helpers, the bus and the settings, old saves included", async () => {
    for (const saved of [{}, { "schmoll.settings": { volume: 0.5, musicVolume: 0.3, levelMusic: false, bossMusic: true } }, { "schmoll.settings": { soundV: 2, volume: 0.7 } }, { "schmoll.settings": { soundV: 3, volume: 0.6, fxVolume: 0.8, bossFxVolume: 0.7, bossMusicVolume: 0.4, typingSounds: false, clickSounds: true } }, { "schmoll.settings": "not json" }]) {
      await same(async mark => {
        const { U, Settings, Bus } = g;
        note(say(Object.keys(U)));
        note(say(Settings.all()));
        for (const k of ["volume", "fxVolume", "bossMusicVolume", "levelMusicVolume", "bossFxVolume", "abilityVolume", "typingVolume", "clickVolume", "storyMusicVolume"]) for (const v of [0, 0.01, 0.4, 0.8, 1]) { Settings.set(k, v); note(say(Settings.gain(k))); }
        Settings.on((k: string, v: unknown) => log("changed", [k, v]));
        Settings.set("theme", "dark"); Settings.set("theme", "dark"); Settings.reset(); note(say(Settings.all()));
        Bus.on("a", (x: number) => log("heard", [x])); Bus.on("a", () => { throw new Error("one bad listener"); }); Bus.emit("a", 1); Bus.emit("none");
        for (const s of [0, 5, 65, 3600, 86399]) note(U.fmtTime(s));
        note(say([U.clamp(5, 1, 3), U.lerp(2, 8, 0.25), U.rand(2, 9), U.pick([1, 2, 3, 4]), U.hash("abc"), U.rng(7)(), U.esc("<a href='x'>&</a>"), U.view(), U.motion(), U.touch(), U.zoom()]));
        for (const e of Object.values(U.ease) as ((t: number) => number)[]) note(say([0, 0.3, 0.7, 1].map(e)));
        U.store.set("x", { a: 1 }); note(say([U.store.get("x"), U.store.get("none", 4)]));
        const el = U.el("button", { class: "b", text: "hi", onclick: () => log("clicked", []), "data-n": 2, style: { color: "red" } }, "child", null, U.svg("circle", { r: 4 }));
        document.body.append(el); el.click(); U.restart(el, "shake"); U.restart(el, "pop"); U.pin(el); note(say(U.center(el)));
        note(say(U.$("#board"))); note(say(typeof U.$$));
        attempt(() => document.body.append(U.icon("coin"), U.icon("close")));
        const d = U.debounce((n: number) => log("debounced", [n]), 100); d(1); d(2);
        attempt(() => U.ask({ title: "Sure?", text: "Words", yes: "Yes", no: "No" }).then((a: unknown) => log("answered", [a])));
        await run(10);
        mark("asking");
        press("Escape");
        await run(10);
        attempt(() => U.need("story").then(() => log("needed", []), () => log("not needed", [])));
        attempt(() => document.body.append(U.failCard({ title: "No", text: "t", retry: () => {} }) ?? ""));
        attempt(() => U.fetchJson("/api/x").then((j: unknown) => log("json", [j]), (e: unknown) => log("fail", [failed(e)])));
        attempt(() => note(say(U.describe(new Error("x")))));
        attempt(() => { U.dialog.open(el); note(say(U.dialog.top(el))); U.dialog.close(el); });
        U.frames && attempt(() => { let n = 0; U.frames(() => (++n < 4 ? undefined : false)); });
        attempt(() => { const p = U.pacer(30); note(say([p(0), p(10), p(40)])); });
        await run(30);
        mark("done");
      }, { saved, least: 60 });
    }
  });

  it("sound: every effect, samples, cues, boss songs and level songs", async () => {
    const lib = [...source("js/sound.js").matchAll(/^ {8}([a-zA-Z]\w*): (?:\(|\w+ =>)/gm)].map(m => m[1]!);
    expect(lib.length).toBeGreaterThan(20);
    await same(async mark => {
      const { Sound, Settings } = g;
      note(say(Object.keys(Sound)));
      press("a");                                       // the first gesture starts the audio
      await run(3);
      mark("started");
      for (const name of lib) { attempt(() => Sound.play(name)); await run(2, 60); }
      mark("library");
      attempt(() => Sound.play("type", 3));
      attempt(() => Sound.bossLevel(0.4, 2000));
      attempt(() => Sound.bossLevel(0.4, 1000, "ability"));
      attempt(() => Sound.custom(() => { Sound.tone?.({ f: 300, boss: true }); Sound.noise?.({ f: 900, d: 0.2, boss: true }); }));
      attempt(() => Sound.preload(["a", "b"]));
      attempt(() => Sound.sample("a", { v: 0.4, rate: 1.1 }));
      await run(4);
      attempt(() => Sound.sample("a", { boss: true }));
      const cue = Sound.cue("scene/x");
      await run(4);
      attempt(() => cue.stop());
      mark("samples");
      attempt(() => Sound.preloadMusic("space"));
      attempt(() => Sound.music("space", { v: 0.3 }));
      attempt(() => Sound.buildDone(8000, 100).then(() => log("hit", [])));
      await run(100, 100);
      note(say([Sound.bossMusicOn, Sound.storyMusicOn]));
      attempt(() => Sound.previewMusic("boss").then((ms: number) => log("already playing", [ms])));
      attempt(() => Sound.previewMusic("level").then((ms: number) => log("sample", [ms])));
      await run(10);
      attempt(() => Sound.stopPreview());
      Settings.set("bossMusicVolume", 0); await run(5); Settings.set("bossMusicVolume", 0.5); await run(5);
      attempt(() => Sound.music("two", { loop: false, then: "space" }));
      attempt(() => Sound.stopMusic(0.2));
      attempt(() => Sound.hasSong("space").then((x: unknown) => log("has", [x])));
      await run(10);
      mark("music");
      attempt(() => Sound.levelSong("level-paper-1"));
      await run(10, 200);
      note(say(Sound.levelSongName));
      Settings.set("levelMusicVolume", 0); await run(5, 500); Settings.set("levelMusicVolume", 1); await run(5, 500);
      attempt(() => Sound.levelSong("level-paper-2", { fade: 0.5 }));
      await run(10, 200);
      attempt(() => Sound.levelSong(null));
      for (const [k, v] of [["volume", 0.3], ["fxVolume", 0.2], ["sound", false], ["sound", true], ["typingVolume", 0], ["clickVolume", 0], ["abilityVolume", 0.3]] as const) Settings.set(k, v);
      attempt(() => { Sound.play("type"); Sound.play("select"); });
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
      delete (document as any).hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      await run(20);
      mark("levels and settings");
    }, { least: 500 });
  });

  it("sound: a world that keeps its own synth, every sound made in code", async () => {
    const lib = [...source("js/sound.js").matchAll(/^ {8}([a-zA-Z]\w*): (?:\(|\w+ =>)/gm)].map(m => m[1]!);
    const usual = g.fetch;
    g.fetch = (url: string) => (url.includes("audio/sfx/") ? Promise.resolve({ ok: false, status: 404, arrayBuffer: () => Promise.reject(new Error("none")), json: () => Promise.reject(new Error("none")) }) : usual(url));
    try {
      await same(async mark => {
        const { Sound, Settings } = g;
        g.Worlds.current = { id: "arcade", keepSynth: true };      // (everywhere else most of these are recordings)
        press("a");
        await run(3);
        for (const id of ["paper", "space", "garden", "arcade", "snow", "squirrel", "ocean", "candy", "library", "volcano", "sky", "desert", "robot", "carnival", "rain", "rift", "hollow", "atlantis", "dunes", "cave", "overdrive", "classic"]) { attempt(() => Sound.play("worldSwap", id)); await run(3, 60); }
        mark("world changes");
        for (const name of lib) {
          attempt(() => Sound.play(name, true));
          await run(2, 60);
          mark(name);
        }
        Settings.set("bossFxVolume", 0.5);
        attempt(() => Sound.bossLevel(0.5, 3000));
        for (const name of lib.slice(0, 10)) { attempt(() => Sound.play(name)); await run(2, 60); }
        mark("quieter");
      }, { least: 500 });
    } finally { g.fetch = usual; }
  });

  it("mascot: what it says to what happens", async () => {
    await same(async mark => {
      const { Mascot, Bus } = g;
      Bus.emit("world", g.Worlds.current); await run(20); mark("world");
      Bus.emit("puzzle", { fresh: true }); await run(90); mark("start");
      for (const [name, data] of [["type", {}], ["word", { right: true }], ["check", { wrong: 2 }], ["check", { wrong: 0 }], ["reveal", {}], ["idle", {}], ["surrender", {}],
        ["results", { mode: "daily", left: ["hard"], firstToday: true, streak: 3, best: 4 }], ["results", { mode: "daily", left: [] }], ["results", { campaign: true }]] as const) {
        Bus.emit(name, data); await run(25, 100); mark(name);
      }
      Mascot.say(["one", "two", "three"], { mood: "wow", hold: 600 }); await run(40, 100);
      Mascot.react("achievement"); await run(10, 100);
      Mascot.setMood("sad"); Mascot.wake(); Mascot.away = true; await run(5); Mascot.away = false;
      document.getElementById("mascot")!.click(); clickAll("#mascot *", 4); await run(20, 100);
      Mascot.hush(); await run(5);
      mark("end");
    });
  });

  it("achievements: wins of every kind, campaign progress and the toasts", async () => {
    await same(async mark => {
      const A = g.Achievements;
      // ("Torn Out", the campaign modes' and the ultimates' achievements are only in the new frontend)
      note(say(A.LIST.filter((a: { id: string }) => a.id !== "cm-tear" && !/^(md|ult)-/.test(a.id))));
      let day = 1;
      for (const difficulty of ["easy", "medium", "hard", "challenge"]) for (const mode of ["daily", "archive"]) for (const seconds of [15, 55, 110, 400]) {
        const info = { mode, difficulty, seconds, counted: true, checked: seconds > 200 ? 3 : 0, revealed: 0, checks: seconds > 200 ? 3 : 0, streak: day, points: 120,
          left: day % 3 ? ["hard"] : [], day: "202611" + String(10 + (day % 19)), trio: 250, best: day % 2 ? 1 : null, grace: day % 11 === 0, breakdown: { speed: g.SCORING.timeBonusTop } };
        note(say(attemptValue(() => A.onWin(info, day % 2 ? "paper" : "space"))));
        day++;
      }
      mark("wins");
      for (let i = 1; i <= 20; i++) note(say(attemptValue(() => A.campaign({ levels: i * 5, bosses: i, allBosses: 15, stars: i * 12, coins: i * 100, boss: i % 2 === 0, secret: "rift", corruptPeak: 20, riftPerfect: i > 9 }))));
      note(say(A.load()));
      A.announce(A.LIST.slice(0, 3)); await run(50, 100);
      mark("campaign");
    });
  });

  it("boss pace", async () => {
    await same(async () => {
      for (const world of ["paper", "space", "rift"]) for (let phase = 0; phase <= 6; phase++) for (const special of [false, true]) note(say(g.BossPace.factor(world, phase, special)));
    }, { least: 40 });
  });

  it("collection: owning, wearing, the menu, win effects and trails", async () => {
    await same(async mark => {
      const C = g.Collection, { Bus } = g;
      note(say(Object.keys(C))); note(say(C.ITEMS)); note(say(C.everything && (typeof C.everything === "function" ? C.everything().length : C.everything.length)));
      note(say(C.store())); note(say(C.unowned().length));
      const first: Record<string, string> = {};
      for (const [id, x] of Object.entries(C.ITEMS) as [string, any][]) first[x.kind] ??= id;
      for (const [kind, id] of Object.entries(first)) {
        attempt(() => C.give(id)); attempt(() => C.equip(kind, id)); note(say([C.owns(id), C.equipped(kind), C.nameOf(id)]));
        attempt(() => note(say(C.preview(C.ITEMS[id])?.outerHTML)));
      }
      for (const [id, x] of Object.entries(C.ITEMS) as [string, any][]) { if (x.kind === "colour" || x.kind === "letters" || x.kind === "highlight") { attempt(() => C.give(id)); attempt(() => C.equip(x.kind, id)); } }
      C.setInk("#b3101f"); C.apply(); note(say(C.look()));
      for (const mode of ["dark", "light", "dark"]) { document.documentElement.dataset.theme = mode; C.apply(); note(say([mode, document.getElementById("collection-style")?.textContent])); }
      mark("worn");
      Bus.emit("word", { right: true }); Bus.emit("win", {}); Bus.emit("type", { row: 0, col: 0, letter: "Q" }); await run(30, 100);
      mark("on the board");
      for (const kind of Object.keys(C.KIND)) {
        attempt(() => C.open(kind));
        clickAll(".coll-grid .btn", 4); clickAll(".cl-play", 3); clickAll(".coll-chip", 2); clickAll(".coll-rarity", 3); clickAll(".ink-swatch", 3); clickAll(".coll-chip", 1);
        await run(10, 100);
        mark("menu " + kind);
      }
      press("Escape");
      coins = 0; attempt(() => C.open("colour")); clickAll(".btn.buy", 2); clickAll(".coll-close", 1);
      await run(20, 100);
      mark("closed");
    }, { least: 300 });
  }, 60000);

  it("challenge: links, comparisons, the share button and the strip", async () => {
    await same(async mark => {
      const C = g.Challenge, { Bus } = g;
      for (const text of ["125.0.0", "9.1.2", "86400.0.0", "1.401.0", "x", "", null]) note(say(C.parse(text)));
      note(say([C.accept("2026-11-29", "easy", "125.0.0"), C.accept("2026-11-29", "medium", "80.1.0"), C.accept("2026-11-29", "hard", "95.0.0"), C.accept("bad", "easy", "1.0.0"), C.accept("2026-11-29", "boss", "1.0.0")]));
      for (const [a, b] of [[{ t: 5, c: 0, r: 0 }, { t: 9, c: 0, r: 0 }], [{ t: 5, c: 1, r: 0 }, { t: 9, c: 0, r: 0 }], [{ t: 5, c: 0, r: 0, gave: true }, { t: 9, c: 0, r: 0 }]]) note(say(C.compare(a, b)));
      location.hash = "#daily";
      Bus.emit("puzzle", { fresh: false }); await run(5); mark("strip");
      const card = C.result({ seconds: 70, checked: 0, revealed: 1 }, puzzle); if (card) document.body.append(card);
      note(say(C.result({ seconds: 70 }, { mode: "campaign" })));
      const b = C.button("http://x/r/2026-11-29/easy?t=1&c=0&r=0"); note(say(C.button("http://x/boss?a"))); if (b) { document.body.append(b); attempt(() => b.click()); }
      await run(5);
      mark("card");
      for (const kind of ["medium", "hard", "easy"]) { note(say(attemptValue(() => C.opened("2026-11-29", kind)))); await run(5); clickAll(".share-modal .btn.primary", 1); }
      for (let d = 1; d <= 35; d++) C.accept("2026-10-" + String(d).padStart(2, "0"), "easy", "5.0.0");
      Bus.emit("win", {}); Bus.emit("resume"); Bus.emit("surrender"); dispatchEvent(new Event("hashchange")); await run(10);
      mark("end");
    }, { least: 20 });
  });

  it("AFK: the button, the world's songs and waking up", async () => {
    await same(async mark => {
      const btn = document.getElementById("afk-btn")!, { Bus } = g;
      await run(5);
      btn.click(); await run(10); mark("away");
      await run(5, 40000); mark("next songs");
      Bus.emit("world", g.Worlds.current); await run(5);
      press("Escape"); await run(5); mark("back");
      btn.click(); await run(5); document.getElementById("puzzle")!.click(); await run(5);
      btn.click(); await run(5); location.hash = "#stats"; dispatchEvent(new Event("hashchange")); await run(5);
      mark("left");
    }, { least: 20 });
  });
});

function attemptValue(what: () => unknown) {
  try { return what(); } catch (err) { errors.push(failed(err)); return "failed"; }
}

// ---- boot, perf and admin: plain scripts either way, so each side is run whole ----
// (only the types come off; esbuild, which the build uses, will not run inside jsdom)
const built = (path: string) => ts.transpileModule(readFileSync(resolve(__dirname, "../..", (PLAIN_PORTED as Record<string, string>)[path]!), "utf8"),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, alwaysStrict: false, strict: false } }).outputText;
const text = (which: "old" | "new", path: string) => (which === "old" ? source(path) : built(path));

describe("the plain scripts", () => {
  const saves: Record<string, string>[] = [
    {},
    { "schmoll.introSeen": "1", "schmoll.settings": '{"design":"space","theme":"dark","hardWords":true}' },
    { "schmoll.dailyScores": "{}", "schmoll.leaderboard": '{"name":"A B.","first":"A","initial":"B","posted":{"x":1}}', "schmoll.player": '"p"', "other": "kept" },
    { "schmoll.fresh": "1", "schmoll.progress": '{"unlimited":1,"daily-easy":2}', "schmoll.achievements": '{"unlocked":{"unlimited10":"d","first":"d"},"counts":{"unlimited":3}}', "schmoll.campaign": '{"playing":{"special":"unlimited"},"lastPlaying":{"id":4}}' },
    { "schmoll.fresh": "1", "schmoll.noUnlimited": "1", "schmoll.settings": "{bad", "schmoll.campaign": "[1]", "schmoll.maker": "null", "schmoll.release": '"x"' },
  ];

  it("boot leaves the same storage, flags and look behind", () => {
    saves.forEach((saved, i) => {
      const results = (["old", "new"] as const).map(which => {
        localStorage.clear();
        for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v);
        delete g.SCHMOLL_RETURNING; delete g.SCHMOLL_DAMAGED;
        delete document.documentElement.dataset.world; delete document.documentElement.dataset.theme;
        new Function(text(which, "js/boot.js"))();
        return [stored(), g.SCHMOLL_RETURNING, g.SCHMOLL_DAMAGED, document.documentElement.dataset.world, document.documentElement.dataset.theme];
      });
      expect(results[1], "save " + i).toEqual(results[0]);
      expect(results[0]![3]).toBeTruthy();
    });
  });

  it("perf does nothing unless asked, and counts the same when it is", async () => {
    const results = [];
    for (const which of ["old", "new"] as const) {
      vi.useRealTimers();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
      now = 1000; frames = [];
      // a window of its own: perf replaces the timers, frames and listeners of the one it runs in
      class Target { }
      const proto: any = Target.prototype;
      proto.addEventListener = function (type: string) { log("add", [type]); };
      proto.removeEventListener = function (type: string) { log("remove", [type]); };
      const world: any = {
        EventTarget: Target, requestAnimationFrame: (f: FrameRequestCallback) => frames.push(f), cancelAnimationFrame: () => {}, setTimeout: g.setTimeout, clearTimeout: g.clearTimeout,
        setInterval: g.setInterval, clearInterval: g.clearInterval, performance: { now: () => now }, location: { search: "" }, localStorage: g.localStorage, document, console, PerformanceObserver: undefined,
      };
      world.window = world;
      const start = () => new Function(...Object.keys(world), text(which, "js/perf.js"))(...Object.values(world));
      localStorage.clear();
      document.head.innerHTML = "";
      document.body.innerHTML = "<p>page</p>";
      start();
      const off = [world.window.Perf === undefined, stored()];
      world.location.search = "?perf";
      start();
      const P = world.window.Perf;
      const t = new Target() as any;
      const fn = () => {};
      t.addEventListener("click", fn); t.addEventListener("click", fn); t.addEventListener("key", fn, { once: true }); t.removeEventListener("click", fn);
      world.window.requestAnimationFrame(() => {});
      world.window.setTimeout(() => {}, 10);
      const every = world.window.setInterval(() => {}, 50);
      await run(80, 20);
      world.window.clearInterval(every);
      const r = P ? JSON.parse(JSON.stringify(P.report(), (k, v) => (/memory|caller|by|file/i.test(k) ? undefined : v))) : null;
      results.push([off, stored(), !!P, P && Object.keys(P), r]);
    }
    expect(results[1]).toEqual(results[0]);
  });

  it("admin signs in, lists and acts the same", async () => {
    const html = source("admin.html").replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
    const reports = [{ id: "1", time: "2026-11-29T10:00:00Z", kind: "typo", message: "<b>x</b>", seed: 202611291, mode: "daily", difficulty: "easy", clue: "c", world: "paper" }];
    const results = [];
    for (const which of ["old", "new"] as const) {
      vi.useRealTimers();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: new Date("2026-12-08T12:00:00") });
      now = 1000; frames = []; hash = 0; count = 0; errors = [];
      sessionStorage.clear();
      sessionStorage.setItem("schmoll.adminKey", "test-only");
      document.body.innerHTML = html;
      g.confirm = () => true;
      g.prompt = () => "Name";
      const before = g.fetch;
      g.fetch = (url: string, opts: any) => {
        log("fetch", [url, opts]);
        const json = url.includes("report") ? reports : url.includes("name") || url.includes("hidden") ? [{ name: "A B.", date: "2026-11-29" }] : { reports, names: [] };
        return Promise.resolve({ ok: true, status: 200, headers: { get: () => "application/json" }, json: () => Promise.resolve(json), text: () => Promise.resolve("t") });
      };
      new Function(text(which, "js/admin.js"))();
      await run(10);
      note(document.body.innerHTML);
      for (let i = 0; i < 2; i++) {
        document.querySelectorAll("form").forEach(f => attempt(() => f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }))));
        await run(5);
        document.querySelectorAll<HTMLElement>("button").forEach(b => attempt(() => b.click()));
        await run(10);
        note(document.body.innerHTML);
      }
      g.fetch = before;
      results.push([hash, count, errors.join(" / ")]);
    }
    expect(results[1]).toEqual(results[0]);
    expect(results[0]![1]).toBeGreaterThan(4);
  });
});
