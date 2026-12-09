// @vitest-environment jsdom
// PixiJS must not keep a frame loop of its own going: nothing may run after the ultimate ends.
import { Ticker } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import { quietPixi } from "./layer";

describe("PixiJS's own loop", () => {
  it("asks for no frames, even when something is added to it later", () => {
    quietPixi();
    const asked = vi.spyOn(window, "requestAnimationFrame");
    const task = vi.fn();
    for (const ticker of [Ticker.system, Ticker.shared]) {
      ticker.add(task);
      expect(ticker.started).toBe(false);
    }
    expect(asked).not.toHaveBeenCalled();
    Ticker.system.update(performance.now() + 100);       // moved along by hand instead
    expect(task).toHaveBeenCalled();
  });
});
