// The rules of the newer ultimates: what each does to the board and how each is fought. No drawing here.
import type { Effect, Setup } from "./effects";
import { field, type Show } from "./field";
import type { Square } from "./host";

const mid = (size: number) => (size - 1) / 2;

// ---- The Lava Beast: Core Meltdown. Lava floods up, obsidian fists slam, golems climb, and the core erupts ----
export const MELT = {
  seconds: 28, surge: 3.2,
  /** When the lava tries to climb another row, and how long before it each coolant valve opens. */
  rise: [8.5, 13, 17.5, 22], valve: 3.2,
  fists: [9, 14.5, 19.5], warn: 1.8,
  golems: [6.5, 11, 15.5, 20], walk: 3,
  core: 21.4, erupt: 24.6, ring: 0.45,
};
export interface MeltShow extends Show {
  level: number;
  valves: { id: string; at: number; shut: boolean }[];
  fists: { id: string; r: number; c: number; from: number; land: number; crumbled: boolean }[];
  golems: { id: string; r: number; c: number; born: number; arrive: number; dead: boolean }[];
  core: { from: number; fire: number; vented: boolean };
}
export function meltdown(setup: Setup): Effect {
  const f = field(setup), size = f.size, end = MELT.seconds - 0.1;
  let level = 0, vented = false;
  const valves: MeltShow["valves"] = [], fists: MeltShow["fists"] = [], golems: MeltShow["golems"] = [];

  const flood = () => {
    if (level >= size - 1) return;
    const cells = f.row(size - 1 - level++);
    f.take(cells);
    f.mark(cells, "molten", 99, true, end);
  };
  f.later(MELT.surge, flood);
  MELT.rise.slice(0, f.many(MELT.rise.length)).forEach((at, i) => {
    const valve = { id: "v" + i, at, shut: false };
    f.later(at - MELT.valve, () => { valves.push(valve); f.target(valve.id, 2, () => { valve.shut = true; }); });
    f.later(at, () => { f.off(valve.id); if (!valve.shut) flood(); });
  });
  MELT.fists.slice(0, f.many(MELT.fists.length)).forEach((land, i) => f.later(land - MELT.warn, () => {
    const [r, c] = f.heaviest(3, 3), fist = { id: "f" + i, r, c, from: land - MELT.warn, land, crumbled: false };
    fists.push(fist);
    f.target(fist.id, 2, () => { fist.crumbled = true; });
    f.later(land, () => {
      f.off(fist.id);
      const hit: Square[] = fist.crumbled ? [[r + 1, c + 1]] : f.block(r, c, 3, 3);
      f.take(hit);
      f.mark(hit, "smash", 6, true, end);
    });
  }));
  MELT.golems.slice(0, f.many(MELT.golems.length)).forEach((born, i) => f.later(born, () => {
    const at = f.pick(f.prey());
    if (!at) return;
    const golem = { id: "g" + i, r: at[0], c: at[1], born, arrive: born + MELT.walk, dead: false };
    golems.push(golem);
    f.target(golem.id, 2, () => { golem.dead = true; });
    f.later(golem.arrive, () => { f.off(golem.id); if (!golem.dead) { f.take([at]); f.mark([at], "smash", 6, true, end); } });
  }));
  f.later(MELT.core, () => f.target("core", 4, () => { vented = true; }));
  f.later(MELT.erupt, () => {
    f.off("core");
    for (let k = 0; k <= (vented ? 0 : size / 2); k++) f.later(MELT.erupt + k * MELT.ring, () => {
      const ring = f.all().filter(([r, c]) => Math.floor(Math.max(Math.abs(r - mid(size)), Math.abs(c - mid(size)))) === k);
      f.take(ring);
      f.mark(ring, "smash", 6, true, end);
    });
  });

  return f.effect({
    seconds: MELT.seconds, say: "The core is waking.", why: "That square is molten.",
    chip: t => (t < MELT.surge ? "\u{1FAA8} The Floor Cracks" : t < MELT.core ? "\u{1FAA8} Shut the Valves" : t < MELT.erupt ? "\u{1FAA8} Vent the Core" : "\u{1FAA8} Cooling"),
    // a finished word cools the top row of lava
    word() {
      if (!level) return;
      f.unmark(f.row(size - level));
      level--;
    },
  }, () => ({ level, valves, fists, golems, core: { from: MELT.core, fire: MELT.erupt, vented } }));
}
