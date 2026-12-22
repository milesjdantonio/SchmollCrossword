// One fight's ultimate: the meter, the call, the page writing its three lines, the effect, and the quiet after it.
// It moves only when the fight does (step), so it pauses with the fight. The View draws; it decides nothing.
import { type Effect, EFFECTS, HARDER, type Happening } from "./effects";
import type { Host, Square, Word } from "./host";
import type { Entry } from "./list";

export const TIMES = {
  /** The arrival scene, whole screen: the race, the clock and the keyboard wait for it. */
  call: 3.6, writing: 7, after: 4,
  /** The meter is full after this share of the time the boss needs for its board. */
  fill: 0.6, enraged: 4 / 3, drain: 0.03, near: 0.8,
  /** Each page the boss has already used, the next one fills this much sooner, down to a floor of 0.4 of the time. */
  sooner: 0.85, soonest: 0.4,
};
export const LINES = 3;
/** Letters the boss loses when its page is torn from it. */
export const TORN_COST = 4;
/** No ultimate runs longer than this, whatever adds to it. */
export const LONGEST = 15;

export interface View {
  /** The gauge beside the boss. near: it flutters. */
  meter(fill: number, near: boolean): void;
  /** The meter is full and the page is out. */
  /** `again`: how many pages it used before this one in the fight. */
  call(again?: number): void;
  /** Where each line has got to, 0 to 1. */
  write(line: number, done: number): void;
  tear(line: number, left: number): void;
  /** All three torn out: it never lands. */
  stopped(): void;
  /** `harder`: how many steps harder than the first time (0 to HARDER). */
  land(effect: Effect, harder?: number): void;
  /** While it lasts: the marks, and how much of it stands. */
  /** left: whole seconds still to run. */
  draw(effect: Effect, left: number): void;
  happened(h: Happening): void;
  /** It's over; what it drew goes. */
  end(): void;
  /** Taken off the screen altogether (leaving the fight), or put back. */
  hide(): void;
}

export interface Info {
  /** Seconds the boss needs for its board. */
  botTime: number;
  enraged: boolean;
  /** A normal move is winding up: the page waits. */
  pending: boolean;
}

export type State = "filling" | "call" | "writing" | "active" | "after" | "spent";

export function createRun(entry: Entry, host: Host, view: View, random: () => number = Math.random) {
  let state: State = "filling";
  let fill = 0, t = 0, torn = 0, lasts = 0, near = false;
  /** Pages the boss has used in this fight: one that lands or is torn out is used, and the boss can use another. */
  let used = 0;
  const book = entry.holds === "book";
  let effect: Effect | null = null;
  const history: Word[] = [];

  const go = (next: State) => {
    if (next === "call") host.hold?.(true);
    else if (state === "call") host.hold?.(false);
    state = next;
    t = 0;
  };

  function quiet() {
    effect = null;
    view.end();
    go("after");
  }

  const draw = () => view.draw(effect!, Math.ceil(lasts - t));

  function land() {
    const make = EFFECTS[entry.kind]!;
    // each torn line took a third of it
    const strength = (LINES - torn) / LINES;
    const level = Math.min(HARDER, used - 1);                  // the first time is 0, each later time a step harder
    effect = make({ host, history, random, strength, level, happened: h => view.happened(h) });
    lasts = effect.lasts ?? entry.seconds * strength;
    go("active");
    effect.start();
    view.land(effect, level);
    host.landed?.(used);
    host.notice(entry.icon, level ? `${entry.name} ${"I".repeat(level + 1)}` : entry.name, torn ? "Weakened" : level ? "Harder" : "", "bad");
    draw();
  }

  return {
    get state() { return state; },
    get fill() { return fill; },
    get torn() { return torn; },
    /** While it's coming, here or just gone, the boss starts no other move. */
    holding: () => state === "call" || state === "writing" || state === "active" || state === "after",

    step(dt: number, info: Info) {
      if (state === "spent") return;
      if (state === "filling") {
        const share = Math.max(TIMES.soonest, TIMES.fill * TIMES.sooner ** used);
        fill = Math.min(1, fill + dt / (share * info.botTime) * (info.enraged ? TIMES.enraged : 1));
        if (!near && fill >= TIMES.near) {
          near = true;
          host.say(book ? "My book is nearly full..." : "My page is nearly ready...");
        }
        view.meter(fill, near);
        if (fill >= 1 && !info.pending) {
          go("call");
          used++;
          view.call(used - 1);
        }
        return;
      }
      t += dt;
      if (state === "call") {
        if (t >= TIMES.call) go("writing");
      } else if (state === "writing") {
        const each = TIMES.writing / LINES;
        for (let line = 0; line < LINES - torn; line++) view.write(line, Math.max(0, Math.min(1, (t - line * each) / (each * 0.85))));
        if (t >= TIMES.writing) land();
      } else if (state === "active") {
        effect!.step(dt);
        // only added time is capped: an ultimate may already run longer than that by itself (the book does)
        const longer = () => { const more = effect!.extra?.() ?? 0; if (more) lasts = Math.min(Math.max(LONGEST, entry.seconds), lasts + more); };
        longer();
        if (!effect!.over() && t >= lasts) {
          effect!.expire?.();
          longer();                                 // (the court's sentence comes after its trial)
        }
        if (t >= lasts || effect!.over()) quiet();
        else draw();
      } else if (t >= TIMES.after) {
        // the page is blank again: it can be filled once more
        go("filling");
        fill = 0;
        torn = 0;
        near = false;
        view.meter(0, false);
      }
    },

    /** You finished a right word. */
    word(cells: Square[]) {
      const word: Word = { id: host.words().find(w => w.cells.join() === cells.join())?.id ?? cells.join(), cells };
      history.push(word);
      if (state === "filling") {
        fill = Math.max(0, fill - TIMES.drain);
        view.meter(fill, near);
      } else if (state === "writing") {
        torn++;
        view.tear(torn - 1, LINES - torn);
        if (torn === LINES) {
          view.stopped();
          host.bossLose(TORN_COST);
          host.notice(book ? entry.icon : "📃", book ? "The Book Is Shut" : "Page Torn Out", "", "good");
          host.say(book ? "My book! No!" : "My page! Give it back!");
          host.tore();
          go("after");
        }
      } else if (state === "active") {
        effect!.word(word);
        if (effect!.over()) quiet();
        else draw();
      }
    },

    /** You typed a letter. */
    typed(r: number, c: number, letter: string) { if (state === "active") effect!.typed?.(r, c, letter); },

    blocks: (r: number, c: number) => state === "call" || (state === "active" && effect!.blocks(r, c)),
    why: () => (state === "call" ? (book ? "The book is opening" : "The boss is using its page") : effect?.why ?? ""),
    speed: () => (state === "call" ? 0 : state === "active" ? effect!.speed() : 1),
    chip(): [string, string, string, number?] | null {
      if (state === "call") return ["ult", "", book ? `📖 The Book Is Opening` : `📃 The Boss Is Using the Page`];
      if (state === "writing") return ["ult", "", book ? `📖 ${entry.name} · ${LINES - torn} ${LINES - torn === 1 ? "Word" : "Words"} to Shut It` : `📃 ${entry.name} · ${LINES - torn} ${LINES - torn === 1 ? "Line" : "Lines"} to Tear`, 1 - t / TIMES.writing];
      if (state === "active") return ["ult", "", `${effect!.chip()} · ${Math.ceil(lasts - t)}s`, 1 - t / lasts];
      return null;
    },

    /** Skips to a full meter. */
    fillNow() { if (state === "filling") fill = 1; },

    /** How many pages it has used so far in this fight. */
    get uses() { return used; },

    /** A new phase: the meter starts empty again. */
    phase() {
      this.stop();
      state = "filling";
      fill = 0;
      torn = 0;
      near = false;
      history.length = 0;
    },

    /** The fight was left, lost or won, or the phase ended: whatever is running is over, and used up. */
    stop() {
      if (state === "call" || state === "writing" || state === "active" || state === "after") {
        effect = null;
        view.end();
        go("spent");
      }
      host.hold?.(false);
      view.hide();
    },

    /** Back in the fight: the gauge again, if the page is still to come. */
    show() {
      if (state === "filling") view.meter(fill, near);
    },
  };
}

export type Run = ReturnType<typeof createRun>;
