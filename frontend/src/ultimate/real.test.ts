// @vitest-environment jsdom
// The newer ultimates on their bosses' real boards (7 by 7 and 9 by 9, two thirds filled in): a perfectly fought one
// still takes a good part, on any size. The Angel's book keeps finished words, which this test has none of.
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { type Effect, EFFECTS, type Setup } from "./effects";
import { type Host, key, type Square, type Word } from "./host";
import { ULTIMATES } from "./list";

const DIR = "../src/main/resources/campaign/";
function run(world: string, file: string, fight: boolean, seed: number) {
  const j = JSON.parse(readFileSync(DIR + file, "utf-8"));
  const solution: string[] = j.solution, size: number = j.size;
  let n = seed * 48271 + 11;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  // (letters that differ square to square, so one washed into another square counts as lost)
  const letters: string[][] = solution.map((row, r) => [...row].map((ch, c) => (ch !== "." && (r + c) % 3 !== 0 ? String.fromCharCode(65 + (r * 5 + c) % 26) : "")));
  const start = letters.map(x => [...x]);
  const words: Word[] = [...j.across.map((e: any) => ({ id: "a" + e.number, cells: [...Array(e.length).keys()].map(i => [e.row, e.col + i] as Square) })),
    ...j.down.map((e: any) => ({ id: "d" + e.number, cells: [...Array(e.length).keys()].map(i => [e.row + i, e.col] as Square) }))];
  const locked = new Set<string>();
  const host: Host = {
    world, size, solution: () => solution, letters: () => letters, words: () => words, locked: (r, c) => locked.has(key(r, c)),
    set: list => { for (const [r, c, ch] of list) letters[r]![c] = ch; }, cell: () => null, clue: () => null, clueBar: () => null, current: () => null,
    cursor: () => [0, 0], bossGain() {}, bossLose() {}, say() {}, notice() {}, tore() {},
  };
  const count = () => letters.flatMap((x, r) => x.filter((ch, c) => ch && ch === start[r]![c])).length;
  const entry = ULTIMATES[world]!;
  const setup: Setup = { host, random, strength: 1, level: 0, history: [], happened: () => {} };
  const effect: Effect = EFFECTS[entry.kind]!(setup);
  const full = count(), seconds = effect.lasts ?? entry.seconds;
  effect.start();
  for (let t = 0; t < seconds; t += 0.1) {
    if (fight) for (const x of effect.show!().targets.filter(x => x.on && !x.id.startsWith("key:"))) for (let i = x.hp; i > 0; i--) effect.click!(x.id);
    const want = (effect.show!() as { want?: string }).want;
    if (fight && want) effect.click!("key:" + want);
    effect.step(0.1);
    effect.marks();
  }
  return (full - count()) / full;
}

it("fought perfectly, each still costs about a third to a half on its real boards", () => {
  for (const world of ["cave", "hollow", "desert", "robot", "library", "atlantis", "dunes", "carnival", "arcade", "overdrive", "rift"]) {
    const bySize = new Map<number, string[]>();
    for (const f of readdirSync(DIR).filter(f => f.startsWith(world + "-5-v"))) {
      const size = JSON.parse(readFileSync(DIR + f, "utf-8")).size;
      bySize.set(size, [...(bySize.get(size) ?? []), f]);
    }
    for (const [size, files] of bySize) {
      let ignored = 0, fought = 0;
      const use = files.slice(0, 6);
      use.forEach((f, i) => { ignored += run(world, f, false, i + 1) / use.length; fought += run(world, f, true, i + 1) / use.length; });
      const at = `${world} ${size}x${size}`;
      console.log(`${at}: left alone ${Math.round(ignored * 100)}%, fought ${Math.round(fought * 100)}%`);
      expect(ignored, at + " left alone").toBeGreaterThan(0.75);
      expect(fought, at + " fought").toBeGreaterThan(0.28);
      expect(fought, at + " fought").toBeLessThan(world === "rift" ? 0.65 : world === "desert" ? 0.6 : 0.52);
    }
  }
}, 60000);
