// The bosses' and heroes' moving parts are moved along by one shared job, only while they can be seen.
import { beforeEach, expect, it, vi } from "vitest";

type Fake = { animationName: string; playState: string; currentTime: number; effect: { target: Element } };
let list: Fake[] = [], job: ((now: number, gap: number) => boolean) | null, sees: (e: { target: Element; isIntersecting: boolean }[]) => void;
const part = (box: string, name = "bz-sway"): Fake => {
  document.body.innerHTML += `<div class="${box}"><svg class="boss-art"><g class="${name}"></g></svg></div>`;
  return { animationName: name, playState: "paused", currentTime: 0, effect: { target: document.body.lastElementChild!.querySelector("g")! } };
};
const begins = (name = "bz-sway") => document.dispatchEvent(Object.assign(new Event("animationstart"), { animationName: name }));

beforeEach(async () => {
  document.body.innerHTML = "";
  list = []; job = null;
  vi.resetModules();
  vi.stubGlobal("CSSAnimation", class {});
  vi.stubGlobal("IntersectionObserver", class { constructor(run: typeof sees) { sees = run; } observe() {} });
  vi.stubGlobal("U", { touch: () => false, frames: { add: (run: typeof job) => { job = run; return () => { job = null; }; } } });
  (document as any).getAnimations = () => list;
  (await import("../effects/puppets")).startPuppets();
});

it("moves held parts by the time that passed, and leaves other animations alone", () => {
  list = [part("a"), { ...part("b", "at-pop"), currentTime: 7 }];
  begins();
  job!(0, 50); job!(50, 50);
  expect(list.map(m => m.currentTime)).toEqual([100, 7]);
});

it("waits for pictures out of view and frozen bosses", () => {
  list = [part("a"), part("frozen")];
  begins();
  sees([]);
  expect(job!(0, 50)).toBe(true);
  sees([{ target: list[0].effect.target.closest("svg")!, isIntersecting: false }]);
  expect(job!(50, 50)).toBe(true);
  expect(list.map(m => m.currentTime)).toEqual([50, 0]);
});

it("never brings back an animation that was taken off, and stops when none are left", () => {
  list = [part("a")];
  begins();
  list[0].playState = "idle";
  expect(job!(0, 50)).toBe(false);
  expect(list[0].currentTime).toBe(0);
});
