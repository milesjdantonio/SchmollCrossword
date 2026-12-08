// The GPU particles are on trial: off unless asked for, until they've been compared in a real browser.
//   ?pixi        turn them on in this browser
//   ?pixi=off    back to the 2D canvas
// Compare with ?perf, the game's performance overlay.

const KEY = "schmoll.pixi";

export function wantsPixi(search: string, store: Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean {
  try {
    const asked = new URLSearchParams(search).get("pixi");
    if (asked === "off" || asked === "0") store.removeItem(KEY);
    else if (asked !== null) store.setItem(KEY, "1");
    return store.getItem(KEY) === "1";
  } catch {
    return false; // storage is blocked
  }
}

/** Once the old scripts have run, hand FX the GPU renderer. Any failure leaves the 2D drawing in place. */
export function startPixiIfWanted(): void {
  if (!wantsPixi(location.search, localStorage)) return;
  addEventListener("load", async () => {
    try {
      const url = "/js/particles-pixi.js";
      const module = (await import(/* @vite-ignore */ import.meta.env.DEV ? "/src/rendering/particles/renderer.ts" : url)) as typeof import("./renderer");
      const layer = document.querySelector("canvas.fx-layer");
      if (layer) FX.setParticleRenderer(await module.createRenderer(layer));
    } catch (err) {
      console.warn("GPU particles aren't available", err);
    }
  });
}
