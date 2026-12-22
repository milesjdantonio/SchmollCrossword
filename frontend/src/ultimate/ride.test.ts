// @vitest-environment jsdom
// The Sandworm Ride's two ways: thumped off course the riders stay aboard and shoot, never setting foot on the board;
// missed, they leap off, and even knocking every one of them off costs far more than thumping does.
import { describe, expect, it } from "vitest";
import { RIDE, type RideShow, ride, wormAt } from "./effects-new";
import { board } from "./test-board";

function play(skip: (id: string) => boolean, seed: number) {
  const b = board("dunes", seed), effect = ride({ host: b.host, random: b.random, strength: 1, level: 0, history: [], happened: () => {} });
  const full = b.count();
  let show = effect.show!() as RideShow;
  effect.start();
  for (let t = 0; t < RIDE.seconds; t += 0.1) {
    for (const x of effect.show!().targets.filter(x => x.on && !skip(x.id))) for (let i = x.hp; i > 0; i--) effect.click!(x.id);
    effect.step(0.1);
    show = effect.show!() as RideShow;
  }
  return { lost: (full - b.count()) / full, show };
}
const many = [1, 2, 3, 4, 5, 6, 7, 8];
const mean = (skip: (id: string) => boolean) => many.reduce((sum, s) => sum + play(skip, s).lost / many.length, 0);

describe("the Sandworm Ride", () => {
  it("thumped, takes two lanes and nobody leaves the worm: they shoot from it", () => {
    for (const seed of many) {
      const { show } = play(() => false, seed);
      expect(show.thumped).toBe(true);
      expect(show.passes[0]!.rows).toHaveLength(2);
      expect(show.riders.every(r => !r.leap)).toBe(true);
      expect(show.strikes).toHaveLength(0);
      expect(show.shots.some(x => x.bomb)).toBe(true);
      expect(show.shots.some(x => !x.bomb)).toBe(true);
    }
  });

  it("missed, takes three lanes and the riders leap off and strike, with no shots from the worm", () => {
    const { show } = play(() => true, 3);
    expect(show.thumped).toBe(false);
    expect(show.passes[0]!.rows).toHaveLength(3);
    expect(show.riders.every(r => r.leap > 0)).toBe(true);
    expect(show.strikes.length).toBeGreaterThanOrEqual(8);
    expect(show.shots).toHaveLength(0);
  });

  it("costs far more without the thumper, even with every rider knocked off", () => {
    const perfect = mean(() => false), riders = mean(id => id === "thumper"), ignored = mean(() => true);
    expect(riders).toBeGreaterThan(perfect + 0.12);
    expect(ignored).toBeGreaterThan(riders);
    expect(ignored).toBeGreaterThan(0.85);
  });

  it("keeps the worm's path unbroken, so riders and shots don't jump", () => {
    for (const thumped of [false, true]) {
      const { show } = play(id => !thumped && id === "thumper", 2);
      for (let t = RIDE.pass; t < RIDE.back - 0.1; t += 0.05) {
        const a = wormAt(t, show.passes, show.thumped, 6), b = wormAt(t + 0.05, show.passes, show.thumped, 6);
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1.2);
      }
    }
  });
});
