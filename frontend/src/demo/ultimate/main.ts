// The demo page (demo/ultimate.html, seen with `npm run dev`). Nothing here is part of the game or its build.
import { meter, pending } from "./meter";
import { buildBoard, buildClues } from "./board";
import { conductor, type Clock, type Layer, type Sounds } from "./conductor";
import { createLayer, noLayer } from "./layer";

interface Audio {
  play(name: string): void;
  sample(name: string, options?: { v?: number; rate?: number; t?: number }): void;
  preload(names: string[]): void;
  hush(): void;
  custom(make: () => void): void;
}
const audio = Sound as unknown as Audio;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// existing sounds only: the game's synthesized ones and its recordings
const SAMPLES = ["page", "page2", "scratch2", "rise", "ko", "crunch2", "cloth4", "punch2"];
let muted = false;
const sound: Sounds = name => {
  if (muted) return;
  switch (name) {
    case "call": audio.play("boom"); audio.sample("rise", { v: 0.7 }); break;
    case "page": audio.sample("page2", { v: 0.8, rate: 0.7 }); audio.play("whoosh"); break;
    case "write": audio.sample("scratch2", { v: 0.4, rate: 0.8 }); audio.sample("scratch2", { v: 0.3, rate: 1.1, t: 0.7 }); audio.sample("scratch2", { v: 0.3, rate: 0.95, t: 1.3 }); break;
    case "tear": audio.sample("page", { v: 0.9, rate: 1.25 }); break;
    case "burst": audio.play("boom"); audio.sample("crunch2", { v: 0.7, rate: 0.7 }); break;
    case "rub": audio.sample("scratch2", { v: 0.8, rate: 0.55 }); audio.sample("cloth4", { v: 0.6, rate: 0.7, t: 0.4 }); audio.play("thud"); break;
    case "letter": audio.play("erase"); break;
    case "word": audio.play("word"); break;
    case "torn": audio.sample("ko", { v: 0.8 }); audio.sample("punch2", { v: 0.6 }); break;
    case "done": audio.play("whoosh"); break;
  }
};

const world = "paper";
const boss = Bosses.info(world) as { name: string; color: string };
const bossSvg = Bosses.svg(world);
byId("ult-boss").innerHTML = bossSvg;
byId("ult-face").innerHTML = Bosses.svg(world);

const board = buildBoard(byId("board"));
board.reset();
buildClues(byId("across-clues"));

const clock: Clock = {
  now: () => performance.now(),
  add: step => U.frames.add(now => { meter.tick(now); return step(); }, 60, 0, "ultimate"),
};

const still = byId<HTMLInputElement>("ult-still");
still.checked = U.motion() === "still";

async function main() {
  let layer: Layer = noLayer;
  try {
    const made = await createLayer(document.body, bossSvg);
    made.warm();
    layer = made;
    addEventListener("pagehide", () => made.destroy(), { once: true });
  } catch (err) {
    console.warn("the graphics layer didn't start", err);
    byId("ult-note").textContent = "The graphics layer could not start here: only the words and the board will move.";
  }

  const buttons = ["ult-land", "ult-counter"].map(id => byId<HTMLButtonElement>(id));
  const word = byId<HTMLButtonElement>("ult-word");
  const show = conductor({
    app: byId("game-view"), dim: byId("ult-dim"), boss: byId("ult-boss"), title: byId("ult-title"), torn: byId("ult-torn"),
    status: text => { byId("ult-status").textContent = text; },
    board, boardEl: byId("board"),
    size: () => ({ width: innerWidth, height: innerHeight }),
  }, layer, clock, sound, () => {
    word.disabled = true;
    byId("ult-stats").textContent = meter.summary();
    // a moment later, what is still scheduled (this timer has run by then, so it doesn't count itself)
    setTimeout(() => {
      const left = pending();
      byId("ult-left").textContent = `After the end: ${left.frames} frame requests, ${left.timeouts} timeouts, ${left.intervals} intervals`;
    }, 3000);
  });

  let mode: "land" | "counter" = "land";
  const run = (next: "land" | "counter") => {
    mode = next;
    audio.custom(() => {});                    // wakes the audio while the click still counts
    audio.hush();
    meter.reset();
    byId("ult-stats").textContent = "";
    byId("ult-left").textContent = "";
    word.disabled = false;
    show.start(mode, still.checked);
  };
  audio.preload(SAMPLES);
  // the big boss and the title are painted once, all but invisibly, so the first run doesn't wait for them
  const shown = ["ult-boss", "ult-title", "ult-torn", "ult-dim"].map(id => byId(id));
  for (const el of shown) Object.assign(el.style, { visibility: "visible", opacity: "0.004" });
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  for (const el of shown) Object.assign(el.style, { visibility: "", opacity: "" });
  buttons[0]!.addEventListener("click", () => run("land"));
  buttons[1]!.addEventListener("click", () => run("counter"));
  byId("ult-replay").addEventListener("click", () => run(mode));
  word.addEventListener("click", () => { show.finishWord(); });
  const mute = byId<HTMLButtonElement>("ult-mute");
  mute.addEventListener("click", () => {
    muted = !muted;                            // kept on this page only: the game's own setting isn't touched
    mute.textContent = muted ? "Sound Off" : "Sound On";
    mute.setAttribute("aria-pressed", String(muted));
    if (muted) audio.hush();
  });
  [...buttons, byId<HTMLButtonElement>("ult-replay")].forEach(b => { b.disabled = false; });
  byId("ult-status").textContent = `${boss.name}'s ultimate: Clean Sheet.`;
}

void main();
