// @vitest-environment jsdom
// Skipping a scene cuts off the effects already playing or queued, and a box closed before its first frame stays
// closed. Runs the scripts in web/js; drift.test.ts and the old-against-new tests keep the copies in step.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* eslint-disable @typescript-eslint/no-explicit-any */
const web = resolve(__dirname, "../../../web/js");
const source = (name: string) => readFileSync(resolve(web, name), "utf8");
const g = globalThis as any;

// ---- an audio engine that writes down what happens to each sound ----
let clock = 10;
let sources: { start?: number; stop?: number; onended?: () => void }[] = [];
let outputs: { disconnected: boolean; level: number }[] = [];
const param = (value = 1) => ({ value, setValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime(this: any, v: number) { this.value = v; } });
function node(extra: object = {}) {
  return { connect: (to: unknown) => to, disconnect() {}, gain: param(), frequency: param(), Q: param(), detune: param(), ...extra } as any;
}
function source_() {
  const s: any = node({ playbackRate: param() });
  s.start = (t = 0) => { s.startAt = t; };
  s.stop = (t = 0) => { s.stopAt = t; };
  sources.push(s);
  return s;
}
class Audio_ {
  state = "running";
  sampleRate = 100;
  destination = node();
  get currentTime() { return clock; }
  resume() {}
  createOscillator = source_;
  createBufferSource = source_;
  createGain() {
    const n = node();
    n.disconnect = () => { n.disconnected = true; };
    outputs.push(n);
    return n;
  }
  createDynamicsCompressor = () => node({ threshold: param(), ratio: param() });
  createBiquadFilter = () => node();
  createDelay = () => node({ delayTime: param() });
  createWaveShaper = () => node();
  createBuffer = () => ({ getChannelData: () => new Float32Array(150) });
}

function loadSound() {
  g.window.AudioContext = Audio_;
  g.Settings = { get: (k: string) => (k === "sound" ? true : undefined), gain: () => 1, on: () => {} };
  g.Sound = new Function(`${source("sound.js")}\n;return Sound;`)();
  g.Sound.init();
  sources = [];
}

beforeEach(() => {
  vi.useFakeTimers();
  clock = 10;
  sources = [];
  outputs = [];
});
afterEach(() => { vi.useRealTimers(); });

describe("hush", () => {
  it("stops what is playing and what is queued", () => {
    loadSound();
    g.Sound.tone({ f: 440, d: 1 });                    // playing now
    g.Sound.tone({ f: 660, d: 1, t: 0.4 });            // queued
    g.Sound.noise({ d: 0.9, type: "lowpass" });        // playing now
    expect(sources.length).toBe(3);
    clock = 10.1;
    const echo = outputs.slice();
    g.Sound.hush();
    const [now, later, hiss] = sources as any[];
    expect(now.stopAt).toBeCloseTo(10.16);             // after a short fade
    expect(hiss.stopAt).toBeCloseTo(10.16);
    expect(later.startAt).toBeCloseTo(10.4);
    expect(later.stopAt).toBeLessThan(later.startAt);  // so it never sounds
    vi.advanceTimersByTime(300);
    expect(echo.some((n: any) => n.disconnected)).toBe(true);          // the echo that was ringing is gone
    expect(outputs.length).toBeGreaterThan(echo.length);               // and a fresh one is in its place
  });

  it("never sounds one started this instant, whose level still reads as full", () => {
    loadSound();
    g.Sound.tone({ f: 520, d: 1 });
    g.Sound.hush();                                    // the clock hasn't moved
    const [one] = sources as any[];
    expect(one.stopAt).toBeLessThanOrEqual(one.startAt);
  });

  it("leaves alone what has already finished, and works with nothing playing", () => {
    loadSound();
    g.Sound.tone({ f: 440, d: 0.1 });
    const [one] = sources as any[];
    const stop = one.stopAt;
    one.onended();
    g.Sound.hush();
    expect(one.stopAt).toBe(stop);
    expect(() => g.Sound.hush()).not.toThrow();
  });

  it("is called by a skip, and only by a skip", async () => {
    g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(new Proxy({}, { get: () => () => ({}) }) as never);
    g.U = new Function(`${source("util.js")}\n;return U;`)();
    let hushed = 0;
    const fx = new Function(`${source("fx.js")}\n;return FX;`)();
    g.Sound = { hush: () => { hushed++; } };
    const done = fx.cinematic((c: any) => c.wait(2000));
    await vi.advanceTimersByTimeAsync(2100);
    await done;
    expect(hushed).toBe(0);
    const again = fx.cinematic((c: any) => c.wait(2000));
    await vi.advanceTimersByTimeAsync(500);
    dispatchEvent(new Event("pointerdown"));
    expect(await again).toBe(true);
    expect(hushed).toBe(1);
  });
});

describe("a box closed before its first frame", () => {
  it("stays closed", async () => {
    g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    const frames: (() => void)[] = [];
    g.requestAnimationFrame = (f: () => void) => frames.push(f);
    document.body.innerHTML = `<div id="overlay"></div>`;
    const U = new Function(`${source("util.js")}\n;return U;`)();
    const answer = U.ask({ title: "Sure?", yes: "Yes", no: "No" });
    const box = document.querySelector(".ask-modal")!;
    document.querySelector<HTMLButtonElement>(".ask-modal .btn.ghost")!.click();          // before any frame
    frames.splice(0).forEach(f => f());
    expect(await answer).toBe(false);
    expect(box.classList.contains("out")).toBe(true);
    expect(box.classList.contains("in")).toBe(false);
  });

  // the others live deep inside their screens: every box that fades in must look before marking itself open
  it("is guarded wherever a box fades in", () => {
    for (const name of ["util.js", "game.js", "campaign.js", "howto.js"]) {
      const marks = source(name).split("\n").filter(l => /requestAnimationFrame\(.*modal\.classList\.add\("in"\)/.test(l));
      expect(marks.length, name).toBeGreaterThan(0);
      for (const line of marks) expect(line, name).toContain('modal.classList.contains("out")');
    }
  });
});
