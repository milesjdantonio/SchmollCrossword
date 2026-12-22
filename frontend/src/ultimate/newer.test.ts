// @vitest-environment jsdom
// The newer ultimates, all tried the same way on a 6 by 6 board: left alone each takes most of the letters; fought
// perfectly (every target clicked as soon as it shows) it still takes some, and far fewer.
import { describe, expect, it } from "vitest";
import { type Effect, EFFECTS, type Setup } from "./effects";
import { ULTIMATES } from "./list";
import { board } from "./test-board";

export function play(world: string, fight: boolean, seed: number, level = 0) {
  const b = board(world, seed), entry = ULTIMATES[world]!;
  const setup: Setup = { host: b.host, random: b.random, strength: 1, level, history: [], happened: () => {} };
  const effect: Effect = EFFECTS[entry.kind]!(setup);
  const full = b.count(), seconds = effect.lasts ?? entry.seconds;
  let blocked = 0, shown = 0;
  effect.start();
  for (let t = 0; t < seconds; t += 0.1) {
    if (fight) for (const x of effect.show!().targets.filter(x => x.on && !x.id.startsWith("key:"))) for (let i = x.hp; i > 0; i--) effect.click!(x.id);
    // and type what's asked for
    const want = (effect.show!() as { want?: string }).want;
    if (fight && want) effect.click!("key:" + want);
    effect.step(0.1);
    effect.marks();
    shown = Math.max(shown, effect.show!().targets.filter(x => x.on).length);
    blocked = Math.max(blocked, b.host.solution().flatMap((row, r) => [...row].map((_, c) => (effect.blocks(r, c) ? 1 : 0) as number)).reduce((a, x) => a + x, 0));
  }
  return { full, lost: full - b.count(), blocked, shown, effect };
}

export const NEWER = Object.keys(ULTIMATES).filter(world => !!EFFECTS[ULTIMATES[world]!.kind] && !["snow", "rain", "sky", "volcano", "space", "rift"].includes(world)
  && !!EFFECTS[ULTIMATES[world]!.kind]!({ host: board(world, 1).host, random: () => 0.5, strength: 1, level: 0, history: [], happened: () => {} }).show);

describe("the newer ultimates", () => {
  for (const world of NEWER) {
    it(`${ULTIMATES[world]!.name}: left alone it takes most of the board, and fought it still takes some`, () => {
      let ignored = 0, fought = 0;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const a = play(world, false, seed), b = play(world, true, seed);
        expect(a.blocked).toBeGreaterThan(0);
        expect(b.shown).toBeGreaterThan(0);
        ignored += a.lost / a.full / 6;
        fought += b.lost / b.full / 6;
      }
      console.log(`${world}: ignored ${Math.round(ignored * 100)}%, fought ${Math.round(fought * 100)}%`);
      expect(ignored).toBeGreaterThan(0.72);
      expect(fought).toBeGreaterThan(0.2);
      expect(fought).toBeLessThan(0.52);
    });
  }
});
