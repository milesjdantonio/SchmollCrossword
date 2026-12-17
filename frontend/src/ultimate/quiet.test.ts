// @vitest-environment jsdom
// PixiJS must not run a frame loop of its own: a renderer's scheduler joins a ticker that starts itself and then asks
// for a frame again and again for as long as the page is open.
import { SchedulerSystem, Ticker } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import { quietPixi } from "./quiet";

// frames asked for, run by hand
const asked: FrameRequestCallback[] = [];
vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => asked.push(f));
vi.stubGlobal("cancelAnimationFrame", () => {});

function run(frames: number) {
  let count = 0;
  for (let i = 0; i < frames && asked.length; i++, count++) asked.shift()!(performance.now() + i * 16);
  return count;
}

describe("PixiJS's own loop", () => {
  it("really does go on for ever when nothing stops it", () => {
    new SchedulerSystem().init();                 // what every renderer does as it starts
    expect(run(50)).toBe(50);
    expect(asked.length).toBeGreaterThan(0);
  });

  it("asks for nothing once quieted, even for what joins later", () => {
    quietPixi();
    run(50);                                      // anything already asked for runs out
    asked.length = 0;
    new SchedulerSystem().init();
    const task = vi.fn();
    Ticker.system.add(task);
    Ticker.shared.add(task);
    expect(Ticker.system.started || Ticker.shared.started).toBe(false);
    expect(asked).toEqual([]);
    Ticker.system.update(performance.now() + 1000);       // moved along by hand instead
    expect(task).toHaveBeenCalled();
    expect(asked).toEqual([]);
  });
});
