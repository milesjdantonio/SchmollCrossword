// The ultimates' own script, fetched for a fight that can use one (U.need("ultimate")): the rules, the effects, GSAP,
// PixiJS and their styles. window.UltimateKit is how the campaign starts one.
import { createLayer, type Layer, noLayer } from "./layer";
import { type Host } from "./host";
import { ultimateOf } from "./list";
import { createRun, type Run } from "./run";
import { CSS } from "./styles";
import { createView } from "./view";

declare const U: { motion(): string; frames: { add(step: (now: number) => boolean | void, fps: number, priority: number, label: string): () => void } };
declare const Sound: { tone(options: object): void };

let layer: Layer = noLayer;
let asked = false;
let live: Run | null = null;

function ready() {
  if (asked) return;
  asked = true;
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = CSS;
  // the graphics card is set up when the page has a moment; without one the words, marks and chip still say everything
  const start = () => { createLayer(document.body).then(made => { layer = made; }).catch(err => console.warn("no graphics layer for the ultimates", err)); };
  if (typeof requestIdleCallback === "function") requestIdleCallback(start, { timeout: 4000 });
  else setTimeout(start, 500);
}

export const UltimateKit = {
  /** The ultimate for one fight, or null if its boss has none. */
  create(host: Host, bossSvg: string): Run | null {
    const entry = ultimateOf(host.world);
    if (!entry) return null;
    ready();
    const view = createView({
      host, entry, bossSvg,
      layer: () => layer,
      still: () => U.motion() === "still",
      frames: step => U.frames.add(step, 60, 0, "ultimate"),
      tone: (f, f2, d, type, t = 0, v = 0.08) => Sound.tone({ f, f2, d, type, t, v, boss: true }),
    });
    live = createRun(entry, host, view);
    return live;
  },
  /** For trying one out: fills the current fight's meter. */
  fill() { live?.fillNow(); },
};

Object.assign(window, { UltimateKit });
