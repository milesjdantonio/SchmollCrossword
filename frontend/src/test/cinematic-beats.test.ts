// @vitest-environment jsdom
// The beat sheet of the boss intros, phase and knock-out scenes and the story: when each class goes on, when each
// shake, burst and sound happens, and when the scene ends. Recorded from the scripts as they are, so that moving them
// onto timelines (GSAP_PLAN.md) has something exact to match: in full, skipped part way, and with motion Still.
// The stored snapshot is the reference: a change to it means the timing changed.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web");
const g = globalThis as any;
const load = (path: string, name: string) => { g[name] = new Function(`${readFileSync(resolve(web, path), "utf8")}\n;return ${name};`)(); };

let beats: string[] = [], start = 0;
const at = () => String(Math.round(Date.now() - start)).padStart(5);
const beat = (what: string) => beats.push(`${at()} ${what}`);

const pages = ["paper", "garden", "squirrel", "candy", "ocean", "snow"].map((world, i) => ({ world, name: world, holder: world, boss: "Boss " + i, color: "#8855aa", won: i < 3 }));
const quiet = (name: string) => (...a: unknown[]) => beat(`${name} ${a.map(x => (typeof x === "number" ? Math.round(x) : typeof x === "string" ? x : "")).join(" ")}`.trim());

beforeAll(() => {
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  g.Settings = { get: (k: string) => (k === "sound" ? true : undefined), on() {}, gain: () => 1 };
  g.Bus = { on() {}, emit() {} };
  if (g.CSSStyleSheet) g.CSSStyleSheet.prototype.replaceSync ??= () => {};
  const ctx = new Proxy({} as any, { get: (t, k: string) => (k in t ? t[k] : () => ({ addColorStop() {}, width: 1 })), set: (t, k: string, v) => ((t[k] = v), true) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ctx);
  Element.prototype.animate = function (_k: any, o: any) {
    beat(`animate ${(this as Element).className} ${o.duration}ms after ${o.delay ?? 0}`);
    const end = (o.duration ?? 0) + (o.delay ?? 0);
    return { finished: new Promise(r => setTimeout(r, end)), cancel() {} } as any;
  };
});
afterEach(() => { vi.useRealTimers(); });

/** Plays one scene on a clock of its own and returns what happened, with the time of each thing. */
async function sheet(scene: (c: any) => Promise<unknown>, { skipAt = 0, motion = "full", score = false } = {}) {
  vi.useFakeTimers({ now: 0, toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  document.head.innerHTML = "";
  document.body.innerHTML = `<div id="app"></div><div id="overlay"></div>`;
  document.documentElement.className = "";
  g.Sound = {
    bossMusicOn: score, storyMusicOn: score, musicPlaying: null, midi: (n: number) => n,
    tone: () => beat("sound tone"), noise: () => beat("sound noise"), play: quiet("sound play"), sample: quiet("sound sample"), custom: () => beat("sound custom"),
    music: (name: string) => { beat("music " + name); g.Sound.musicPlaying = name; return new Promise(r => setTimeout(r, 400)); },
    stopMusic: () => beat("music stop"),
  };
  // util.js brings its own Settings, which U.motion() reads: set the motion where it looks for it
  localStorage.clear();
  localStorage.setItem("schmoll.settings", JSON.stringify({ effects: motion }));
  load("js/util.js", "U");
  expect(g.U.motion()).toBe(motion);
  load("js/fx.js", "FX");
  for (const name of ["shake", "flash", "ring", "burst", "toast"]) {
    g.FX[name] = (...a: any[]) => beat(name + (name === "shake" ? ` ${a[0]} for ${a[1]}` : name === "flash" ? ` ${a[1]}ms` : name === "burst" ? ` ${a[0]?.n}` : ""));
  }
  g.Lairs = undefined;
  load("js/bosses.js", "Bosses");
  load("js/story.js", "Story");
  beats = [];
  start = Date.now();
  // what the scene puts on its own elements, as it happens
  const watch = new MutationObserver(list => {
    for (const m of list) {
      const el = m.target as Element;
      if (m.type === "attributes") { const was = new Set((m.oldValue ?? "").split(/\s+/)); const added = [...el.classList].filter(x => !was.has(x)); if (added.length && /^(bfx|lx)-|^(torn|dark|on)\b/.test(el.className.toString())) beat(`class ${el.classList[0]} +${added.join(" +")}`); }
      else for (const n of m.addedNodes) if (n instanceof Element && /^(bfx|lx)-/.test(n.getAttribute("class") ?? "")) beat(`shows ${n.getAttribute("class")!.split(" ")[0]}`);
    }
  });
  watch.observe(document.getElementById("overlay")!, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  let result: unknown = "running";
  void g.FX.cinematic(scene).then((skipped: boolean) => { result = skipped; beat(`END skipped=${skipped}`); });
  for (let t = 0; t < 40000 && result === "running"; t += 10) {
    await vi.advanceTimersByTimeAsync(10);
    if (skipAt && t + 10 === skipAt) { beat("(the player skips)"); dispatchEvent(new Event("pointerdown")); }
  }
  const ended = beats.length;
  await vi.advanceTimersByTimeAsync(6000);          // anything that still fires afterwards
  watch.disconnect();
  return { beats: [...beats], after: beats.slice(ended), result };
}

const SCENES: [string, (c: any) => Promise<unknown>][] = [
  ["torn page intro", c => g.Bosses.intro(c, "paper", {})],
  ["lights out intro", c => g.Bosses.intro(c, "rift", {})],
  ["new phase", c => g.Bosses.phase(c, "space", "Title", "Sub", { phase: 2, phases: 3 })],
  ["knock out", c => g.Bosses.ko(c, "paper")],
  ["story opening", c => g.Story.intro(c, pages)],
  ["a page won", c => g.Story.page(c, pages, "garden")],
  ["all pages", c => g.Story.finale(c, pages)],
  ["epilogue", c => g.Story.epilogue(c, pages, { name: "Pat" })],
];

describe("cinematic beat sheets", () => {
  for (const [name, scene] of SCENES) {
    it(`${name}: in full`, async () => {
      const r = await sheet(scene);
      expect(r.result).toBe(false);
      expect(r.beats.length).toBeGreaterThan(3);
      expect(r.beats).toMatchSnapshot();
    });

    it(`${name}: Still`, async () => {
      const full = await sheet(scene), calm = await sheet(scene, { motion: "still" });
      const end = (r: typeof full) => r.beats.find(b => b.includes("END"));
      expect(calm.result).toBe(false);
      expect(calm.beats).toMatchSnapshot();
      expect(end(calm)).toBeDefined();
      expect(end(full)).toBeDefined();
    });

    it(`${name}: skipped after 1.2 seconds`, async () => {
      const r = await sheet(scene, { skipAt: 1200 });
      expect(r.result).toBe(true);
      // where a skip leaves things is part of the reference, so a timeline can't change it unnoticed
      expect(r.beats.slice(r.beats.findIndex(b => b.includes("(the player skips)")))).toMatchSnapshot();
    });
  }

  // a skip means "get me to the end": nothing sounds, bursts or moves on the way, whenever it comes
  for (const [name, scene] of SCENES) {
    it(`${name}: a skip at any moment is silent`, async () => {
      for (const score of [false, true]) {
        const full = await sheet(scene, { score });
        const length = Number(full.beats.find(b => b.includes("END"))!.trim().split(" ")[0]);
        let tried = 0;
        // (a skip is listened for after 250 ms)
        for (let skipAt = 300; skipAt < length - 20; skipAt += 370) {
          const r = await sheet(scene, { skipAt, score });
          expect(r.result, `skipped at ${skipAt}`).toBe(true);
          const after = r.beats.slice(r.beats.findIndex(b => b.includes("(the player skips)")) + 1);
          expect(after.filter(b => /^ *d+ (shake|flash|ring|burst|toast|sound|animate|shows|class)/.test(b)), `skipped at ${skipAt}`).toEqual([]);
          expect(document.getElementById("overlay")!.innerHTML, `skipped at ${skipAt}`).toBe("");
          tried++;
        }
        expect(tried).toBeGreaterThan(5);
      }
    }, 120000);
  }

  it("a skipped new phase still turns the arena", async () => {
    for (const skipAt of [300, 600, 1500, 2500]) {
      await sheet(c => { document.getElementById("app")!.append(g.Bosses.arena("space")); return g.Bosses.phase(c, "space", "T", "S", { phase: 2, phases: 3 }); }, { skipAt });
      expect(document.querySelector(".phase2"), `skipped at ${skipAt}`).not.toBeNull();
    }
  });

  it("the story waits for its score before the first scene", async () => {
    const r = await sheet(c => g.Story.intro(c, pages), { score: true });
    expect(r.beats.slice(0, 12)).toMatchSnapshot();
  });
});
