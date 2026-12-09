// The worker-drawn backgrounds fall back to the page when the browser can't do it (no OffscreenCanvas, no worker, or ?noworker).
import { describe, expect, it } from "vitest";
import { startRemote } from "../effects/world-remote";
import { WORKER_WORLDS } from "../art/scenes/worker-ids";

describe("world-remote", () => {
  it("says no where the browser has no OffscreenCanvas (jsdom), so the page draws every world", () => {
    const main = document.createElement("canvas");
    const r = startRemote(main, () => {});
    for (const id of WORKER_WORLDS) expect(r.wants(id)).toBe(false);
    expect(r.active).toBe(false);
    r.hide(); r.run(true); r.typing(); r.size(1, 1, 1);            // all harmless without a worker
  });
  it("never claims the worlds that need the page (squirrel, volcano, paper, space, rift, classic)", () => {
    for (const id of ["squirrel", "volcano", "paper", "space", "rift", "classic"]) expect(WORKER_WORLDS).not.toContain(id);
  });
});
