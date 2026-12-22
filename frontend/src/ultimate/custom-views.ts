// The ultimates that draw themselves on a full screen of their own: one line each. The view starts the one for the
// fight's ultimate when it lands, feeds it the effect, and lets it drain away at the end.
import { createArmadaView, ARMADA_CSS } from "./armada-view";
import type { Effect } from "./effects";
import { createFortressView, FORTRESS_CSS } from "./fortress-view";
import type { Host } from "./host";
import { createIceView, ICE_CSS } from "./ice-view";
import type { Kind } from "./list";
import { createPanicView, PANIC_CSS } from "./panic-view";
import { createSysView, SYS_CSS } from "./sys-view";
import { createCircusView, CIRCUS_CSS } from "./circus-view";
import { createRideView, RIDE_CSS } from "./ride-view";
import { createFleetView, FLEET_CSS } from "./fleet-view";
import { createChapterView, CHAPTER_CSS } from "./chapter-view";
import { createFactoryView, FACTORY_CSS } from "./factory-view";
import { createCurseView, CURSE_CSS } from "./curse-view";
import { createNutsView, NUTS_CSS } from "./nuts-view";
import { createMeltView, MELT_CSS } from "./melt-view";
import { createSolarView, SOLAR_CSS } from "./solar-view";
import { createStormView, STORM_CSS } from "./storm-view";

export interface CustomView {
  tick(effect: Effect): void;
  /** It fades away, then stops. */
  drain(): void;
  stop(): void;
}
export type Tone = (f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number) => void;
export type Make = (host: Host, still: boolean, click: (id: string) => void, tone: Tone, shake?: (amount: number, ms: number) => void) => CustomView;

export const CUSTOM_VIEWS: Partial<Record<Kind, { make: Make; css: string }>> = {
  armada: { make: createArmadaView, css: ARMADA_CSS },
  solar: { make: createSolarView, css: SOLAR_CSS },
  fortress: { make: createFortressView, css: FORTRESS_CSS },
  tempest: { make: createStormView, css: STORM_CSS },
  iceage: { make: createIceView, css: ICE_CSS },
  meltdown: { make: createMeltView, css: MELT_CSS },
  nutstorm: { make: createNutsView, css: NUTS_CSS },
  curse: { make: createCurseView, css: CURSE_CSS },
  factory: { make: createFactoryView, css: FACTORY_CSS },
  chapter: { make: createChapterView, css: CHAPTER_CSS },
  fleet: { make: createFleetView, css: FLEET_CSS },
  ride: { make: createRideView, css: RIDE_CSS },
  circus: { make: createCircusView, css: CIRCUS_CSS },
  syscrash: { make: createSysView, css: SYS_CSS },
  panic: { make: createPanicView, css: PANIC_CSS },
};
