// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

// a phone's audio: it only starts when asked while a finger is lifting
it("wakes the sound when a finger lifts, also after a phone interrupted it", async () => {
  let state = "suspended", allowed = false;
  const node = (): unknown => new Proxy({}, { get: (_t, key) => (key === "connect" ? (to: unknown) => to : { value: 0, setTargetAtTime() {} }), set: () => true });
  class Phone {
    sampleRate = 100; currentTime = 0; destination = node();
    get state() { return state; }
    resume() { if (allowed) state = "running"; return allowed ? Promise.resolve() : Promise.reject(new Error("not allowed")); }
    suspend() { state = "suspended"; return Promise.resolve(); }
    createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
    createDynamicsCompressor = node; createGain = node; createBiquadFilter = node; createDelay = node;
  }
  vi.stubGlobal("AudioContext", Phone);
  vi.stubGlobal("Settings", { get: () => true, gain: () => 1, on() {} });
  ((await import("@translated/core")) as any).startSound();
  dispatchEvent(new Event("pointerdown"));
  expect(state).toBe("suspended");
  allowed = true;
  dispatchEvent(new Event("touchend"));
  expect(state).toBe("running");
  state = "interrupted";
  dispatchEvent(new Event("click"));
  expect(state).toBe("running");
});
