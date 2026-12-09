// "The Boss Is Using the Page": the Big Eraser's ultimate, Clean Sheet (BOSS_ULTIMATES.md). This is the order of
// events. GSAP holds the movement, on a paused timeline that is moved from the game's shared frame clock by wall time;
// the drawing that needs the graphics card is the layer's (layer.ts), which can be swapped for a stand-in in tests.
import { gsap } from "gsap";
import { type Board, SIZE } from "./board";

/** Seconds from the start. */
export const BEATS = {
  call: 0, page: 0.5, write: 2, line: 2.3, landed: 9, sweep: 9.9, row: 1.25, settle: 1.6, torn: 2.8,
};
export const LINES = ["Every word, undone.", "Every square, blank.", "Nothing was ever written."];
/** How many rows the sweep takes, by how many of the page's lines are left. */
export const ROWS_BY_LINES = [0, 2, 3, SIZE];
/** When the scripted player finishes its three words. */
const GHOST = [3.6, 5.4, 7.2];

export interface PagePose { x: number; y: number; scale: number; turn: number; curl: number; alpha: number }
export interface Box { x: number; y: number; width: number; height: number }

export interface Layer {
  /** A new run: everything blank, the canvas shown. */
  begin(still: boolean): void;
  page(pose: PagePose): void;
  write(line: number, done: number): void;
  tear(line: number): void;
  /** The page comes apart into crumbs. */
  burst(): void;
  eraser(x: number, y: number, size: number, turn: number, shown: boolean): void;
  /** Rubs a stretch of the screen to blank paper. */
  rub(from: number, to: number, y: number, height: number): void;
  crumbs(x: number, y: number, amount: number): void;
  letter(x: number, y: number, char: string): void;
  wipeAlpha(alpha: number): void;
  frame(seconds: number, dt: number): void;
  /** Nothing left to show: the canvas is hidden. */
  end(): void;
}

export interface Stage {
  /** The screen's own parts the movement uses. app is what shakes: the game screen itself. */
  app: HTMLElement;
  dim: HTMLElement;
  boss: HTMLElement;
  title: HTMLElement;
  torn: HTMLElement;
  status(text: string): void;
  board: Board;
  boardEl: HTMLElement;
  size(): { width: number; height: number };
}

export interface Clock {
  now(): number;
  /** Calls step every frame until it returns false or the returned stop is called. */
  add(step: () => boolean): () => void;
}

export type Sounds = (name: "call" | "page" | "write" | "tear" | "burst" | "rub" | "letter" | "word" | "torn" | "done") => void;

export function conductor(stage: Stage, layer: Layer, clock: Clock, sound: Sounds, onEnd: () => void) {
  let tl: gsap.core.Timeline | null = null;
  let stop: (() => void) | null = null;
  let began = 0, last = 0, t = 0;
  let still = false;
  let beats: { at: number; run(): void }[] = [];
  let torn = 0;
  let written = -1;
  let sweeping = false, rows = 0, stopRow = SIZE;
  let row = -1, rubbedTo = 0;
  let tornAt = 0;
  let ghost = false;
  const pose: PagePose = { x: 0, y: 0, scale: 1, turn: 0, curl: 0, alpha: 0 };

  const running = () => stop !== null;
  const at = (when: number, run: () => void) => {
    beats.push({ at: when, run });
    beats.sort((a, b) => a.at - b.at);
  };

  function boardBox(): Box {
    const r = stage.boardEl.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  }

  // the strip of the whole screen that a row of the board stands for: the first reaches the top, the last the bottom
  function strip(r: number) {
    const box = boardBox(), h = box.height / SIZE;
    const top = r === 0 ? 0 : box.y + h * r;
    const bottom = r === SIZE - 1 ? stage.size().height : box.y + h * (r + 1);
    return { top, height: bottom - top, middle: box.y + h * (r + 0.5), cell: h };
  }

  function start(mode: "land" | "counter", reduce: boolean) {
    dispose();
    still = reduce;
    ghost = mode === "counter";
    torn = 0;
    written = -1;
    sweeping = false;
    rows = 0;
    stopRow = SIZE;
    row = -1;
    tornAt = 0;
    beats = [];
    stage.board.reset();
    layer.begin(still);
    const { width, height } = stage.size();
    const home = { x: width / 2, y: Math.min(height * 0.3, 250), scale: Math.min(1, (width - 32) / 340) };

    // the call: the lights go down, the boss looms, its page is torn out of the Everbook
    tl = gsap.timeline({ paused: true });
    gsap.set([stage.dim, stage.boss, stage.title], { autoAlpha: 0 });
    gsap.set(stage.torn, { autoAlpha: 0 });
    Object.assign(pose, { x: width * 0.84, y: height * 0.22, scale: home.scale * 0.15, turn: 1.4, curl: still ? 0 : 1, alpha: 0 });
    tl.to(stage.dim, { autoAlpha: 1, duration: still ? 0.01 : 0.45 }, BEATS.call);
    tl.fromTo(stage.boss, still ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 0.2, rotation: 18, y: 160 },
      { autoAlpha: 1, scale: 1, rotation: 0, y: 0, duration: still ? 0.01 : 0.7, ease: "back.out(1.6)" }, BEATS.call + 0.1);
    tl.fromTo(stage.title, still ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 2.6, rotation: -6 },
      { autoAlpha: 1, scale: 1, rotation: -2, duration: still ? 0.01 : 0.35, ease: "power4.in" }, BEATS.page);
    tl.set(pose, { alpha: 1 }, BEATS.page);
    if (still) {
      tl.set(pose, { ...home, turn: 0 }, BEATS.page);
    } else {
      tl.to(pose, { x: home.x, y: home.y, scale: home.scale, turn: -0.04, duration: 1.2, ease: "power3.out" }, BEATS.page);
      tl.to(pose, { curl: 0.22, duration: 1.5, ease: "power2.out" }, BEATS.page);
      // while it is being written the page breathes, and strains harder toward the end
      tl.to(pose, { curl: 0.6, turn: 0.03, scale: home.scale * 1.1, duration: BEATS.landed - BEATS.write - 0.4, ease: "power2.in" }, BEATS.write + 0.4);
    }

    at(BEATS.call, () => { sound("call"); stage.status("The page is being torn out."); });
    at(BEATS.page, () => sound("page"));
    at(BEATS.write, () => stage.status("It is writing. Each word you finish tears one line out."));
    LINES.forEach((_, i) => at(BEATS.write + i * BEATS.line, () => { written = i; sound("write"); }));
    if (ghost) GHOST.forEach(when => at(when, () => finishWord()));
    at(BEATS.landed, land);

    began = clock.now();
    last = began;
    t = 0;
    stop = clock.add(step);
    step();
  }

  function land() {
    rows = ROWS_BY_LINES[LINES.length - torn]!;
    written = -1;
    layer.burst();
    sound("burst");
    stage.status(rows === SIZE ? "Clean Sheet. Finish a word ahead of the eraser to stop it." : `Weakened: ${rows} rows. Finish a word ahead of the eraser to stop it.`);
    tl!.to(stage.title, { autoAlpha: 0, duration: 0.25 }, BEATS.landed);
    tl!.to(stage.dim, { autoAlpha: 0, duration: 0.5 }, BEATS.landed + 0.8);      // (after the burst, so it shows)
    // the boss leaves its place: from here it is the eraser itself, drawn huge by the layer
    tl!.to(stage.boss, still ? { autoAlpha: 0, duration: 0.01 } : { autoAlpha: 0, scale: 1.8, duration: 0.45, ease: "power3.in" }, BEATS.landed);
    if (!still) tl!.to(pose, { alpha: 0, duration: 0.15 }, BEATS.landed);
    else tl!.set(pose, { alpha: 0 }, BEATS.landed);
    at(BEATS.sweep, () => { sweeping = true; });
  }

  /** The player finishes a word: it tears a line out, or during the sweep sets a wall for the eraser. */
  function finishWord(): boolean {
    if (!running() || tornAt) return false;
    const open = stage.board.open();
    if (t < BEATS.write || !open.length) return false;
    if (t < BEATS.landed) {
      if (torn >= LINES.length) return false;
      stage.board.finish(open[0]!);
      const line = torn++;
      layer.tear(line);
      sound("word");
      sound("tear");
      if (torn === LINES.length) tearOut();
      else stage.status(`${LINES.length - torn} ${LINES.length - torn === 1 ? "line" : "lines"} left.`);
      return true;
    }
    // during the sweep: a word ahead of the eraser stops it at that row
    const ahead = open.find(r => r > row && r < stopRow);
    if (ahead === undefined) return false;
    stage.board.finish(ahead);
    stopRow = ahead;
    sound("word");
    stage.status("It will stop at that word.");
    return true;
  }

  // all three lines torn: the page is lost and the boss recoils
  function tearOut() {
    tornAt = t;
    written = -1;
    beats = [];
    sound("torn");
    stage.status("Page torn. The Big Eraser loses 4 letters.");
    tl!.kill();
    tl = gsap.timeline({ paused: true });
    tl.to(stage.title, { autoAlpha: 0, duration: 0.2 }, 0);
    tl.set(stage.torn, { autoAlpha: 1 }, 0.15);
    if (!still) {
      tl.fromTo(stage.torn, { scale: 3, rotation: 8 }, { scale: 1, rotation: -3, duration: 0.3, ease: "power4.in" }, 0.15);
      tl.to(stage.boss, { x: 120, y: -40, rotation: 40, scale: 0.4, duration: 0.8, ease: "back.in(1.4)" }, 0.35);
      tl.to(pose, { alpha: 0, curl: 1.4, y: pose.y + 120, turn: 0.5, duration: 0.9, ease: "power2.in" }, 0.1);
    } else tl.set(pose, { alpha: 0 }, 0.1);
    tl.to([stage.boss, stage.dim], { autoAlpha: 0, duration: 0.4 }, 1.5);
    tl.to(stage.torn, { autoAlpha: 0, duration: 0.4 }, BEATS.torn - 0.5);
  }

  function sweep() {
    const index = Math.floor((t - BEATS.sweep) / BEATS.row);
    const end = Math.min(rows, stopRow);
    if (index >= end) { settle(); return; }
    const { width } = stage.size();
    const k = (t - BEATS.sweep) / BEATS.row - index;
    const band = strip(index);
    const leftward = index % 2 === 1;
    const size = Math.max(150, Math.min(360, width * 0.34, band.cell * 3.4));
    const reach = size * 0.35;
    const along = still ? 1 : gsap.parseEase("power1.inOut")(k);
    const x = leftward ? width + reach - along * (width + reach * 2) : -reach + along * (width + reach * 2);
    if (index !== row) {
      row = index;
      rubbedTo = leftward ? width : 0;
      sound("rub");
      if (!still) gsap.fromTo(stage.app, { x: leftward ? 9 : -9, y: 4 }, { x: 0, y: 0, duration: 0.45, ease: "elastic.out(1, 0.3)", overwrite: true });
    }
    layer.rub(rubbedTo, x, band.top, band.height);
    layer.eraser(still ? width / 2 : x, band.middle + (still ? 0 : Math.sin(k * Math.PI * 7) * band.cell * 0.16), size, still ? 0 : (leftward ? 1 : -1) * (0.22 + Math.sin(k * Math.PI * 14) * 0.07), true);
    if (!still) layer.crumbs(x, band.middle + band.cell * 0.3, Math.round(width / 70));
    // squares go as the eraser passes over them
    const box = boardBox(), cell = box.width / SIZE;
    for (let c = 0; c < SIZE; c++) {
      const middle = box.x + cell * (c + 0.5);
      if (leftward ? x > middle : x < middle) continue;
      const had = stage.board.erase(index, c);
      if (!had) continue;
      sound("letter");
      if (!still) {
        layer.letter(middle, band.middle, had);
        layer.crumbs(middle, band.middle, 26);
      }
    }
    rubbedTo = x;
  }

  function settle() {
    sweeping = false;
    layer.eraser(0, 0, 0, 0, false);
    sound("done");
    stage.status(stopRow < rows ? "Stopped at your word." : "The page falls blank. Click a marked square to get its letter back.");
    const from = t;
    tl!.to({ a: 1 }, { a: 0, duration: BEATS.settle - 0.5, onUpdate() { layer.wipeAlpha((this.targets()[0] as { a: number }).a); } }, from + 0.5);
    at(from + BEATS.settle + 0.2, finish);
  }

  function step(): boolean {
    if (!stop && t > 0) return false;
    const now = clock.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t = (now - began) / 1000;
    while (beats.length && beats[0]!.at <= t) beats.shift()!.run();
    if (!tl) return false;
    tl.totalTime(tornAt ? t - tornAt : t, false);
    if (written >= 0 && !tornAt) {
      const done = Math.min(1, (t - BEATS.write - written * BEATS.line) / (BEATS.line - 0.35));
      layer.write(written, still ? 1 : done);
    }
    if (sweeping) sweep();
    if (!tl) return false;
    layer.page(pose);
    layer.frame(t, dt);
    if (tornAt && t - tornAt >= BEATS.torn) { finish(); return false; }
    return true;
  }

  function finish() {
    if (!stop) return;
    dispose();
    onEnd();
  }

  /** Stops everything this started and hides what it drew. The board stays as the run left it. */
  function dispose() {
    if (!stop) return;
    stop();
    stop = null;
    beats = [];
    sweeping = false;
    tl?.kill();
    tl = null;
    gsap.killTweensOf([stage.app, stage.dim, stage.boss, stage.title, stage.torn, pose]);
    gsap.set([stage.dim, stage.boss, stage.title, stage.torn], { autoAlpha: 0, x: 0, y: 0, scale: 1, rotation: 0 });
    gsap.set(stage.app, { clearProps: "transform" });
    layer.end();
    gsap.ticker.sleep();          // GSAP wakes it again by itself for the next run
  }

  return { start, finishWord, dispose, get running() { return running(); }, get torn() { return torn; } };
}
