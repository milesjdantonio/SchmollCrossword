// The ultimates' own script, fetched for a fight that can use one (U.need("ultimate")): the rules, the effects, GSAP
// and their styles. The drawing layer (PixiJS) is a script of its own, fetched once a page is nearly ready.
// window.UltimateKit is how the campaign starts one.
import { ARMADA_CSS } from "./armada-view";
import { SOLAR_CSS } from "./solar-view";
import { FORTRESS_CSS } from "./fortress-view";
import { STORM_CSS } from "./storm-view";
import { ICE_CSS } from "./ice-view";
import { type Host } from "./host";
import { type Layer, noLayer } from "./layer-api";
import { ultimateOf } from "./list";
import { createRun, type Run } from "./run";
import { CSS } from "./styles";
import { createView } from "./view";

declare const U: { need(name: string): Promise<unknown>; motion(): string; frames: { add(step: (now: number) => boolean | void, fps: number, priority: number, label: string): () => void } };
declare const Sound: { tone(options: object): void };
declare const FX: { shake(amount: number, ms: number): void };

let layer: Layer = noLayer;
let asked = false, artAsked = false;
/** Fetch the drawing layer's script once, when a fight's page is getting close. */
function art() {
  if (artAsked) return;
  artAsked = true;
  // without it the words, marks and chip still say everything
  U.need("ultimate-art")
    .then(() => (window as unknown as { UltimateArt: { createLayer(parent: HTMLElement): Promise<Layer> } }).UltimateArt.createLayer(document.body))
    .then(made => { layer = made; })
    .catch(err => { artAsked = false; console.warn("no graphics layer for the ultimates", err); });
}
let live: Run | null = null;

function ready() {
  if (asked) return;
  asked = true;
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = CSS + ARMADA_CSS + SOLAR_CSS + FORTRESS_CSS + STORM_CSS + ICE_CSS;
}

export const UltimateKit = {
  /** Which of the Magma Wyrm's five looks to wear, for trying them out. */
  look: 1,
  /** The ultimate for one fight, or null if its boss has none. */
  create(host: Host, bossSvg: string): Run | null {
    const entry = ultimateOf(host.world);
    if (!entry) return null;
    ready();
    const view = createView({
      host, entry, bossSvg,
      layer: () => layer,
      still: () => U.motion() === "still",
      shake: (amount, ms) => FX.shake(amount, ms),
      look: () => UltimateKit.look,
      frames: step => U.frames.add(step, 60, 0, "ultimate"),
      tone: (f, f2, d, type, t = 0, v = 0.08) => Sound.tone({ f, f2, d, type, t, v, boss: true }),
    });
    // (not at the start: most fights of a boss with a page never get one that far)
    const meter = view.meter;
    view.meter = (fill, near) => { if (fill >= 0.5) art(); meter(fill, near); };
    live = createRun(entry, host, view);
    return live;
  },
  /** For trying one out: fetches the drawing layer now. */
  art,
  /** For trying one out: fills the current fight's meter. */
  fill() { live?.fillNow(); },
};

Object.assign(window, { UltimateKit });
