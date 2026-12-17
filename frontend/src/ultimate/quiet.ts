import { Ticker } from "pixi.js";

/**
 * PixiJS keeps a frame loop of its own for housekeeping (clearing out unused textures), which asks for frames for as
 * long as the page is open. After this it never starts: whoever draws calls Ticker.system.update() with each frame.
 * Call before the renderer starts.
 */
export function quietPixi(): void {
  for (const ticker of [Ticker.system, Ticker.shared]) {
    ticker.autoStart = false;
    ticker.stop();
  }
}
