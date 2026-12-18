// What each ultimate does to the board while it lasts, and its way out. No drawing here beyond saying which squares
// are marked (marks), so every one can be tested without a screen.
import { completeSquares, type Host, isComplete, key, openSquares, type Square, squareOf, type Word } from "./host";
import type { Kind } from "./list";

export type Happening =
  | { type: "broke"; cells: Square[] }       // a way out took part of it away
  | { type: "took"; cells: Square[] }        // it took letters
  | { type: "gave"; cells: Square[] };       // letters came back

export interface Effect {
  start(): void;
  step(dt: number): void;
  /** You finished a right word. */
  word(word: Word): void;
  /** Typing here is stopped. */
  blocks(r: number, c: number): boolean;
  /** How much faster the boss writes. */
  speed(): number;
  /** Nothing is left of it. */
  over(): boolean;
  /** The squares to mark, by CSS class. */
  marks(): { kind: string; cells: Square[] }[];
  /** The chip under the timer. */
  chip(): string;
  /** How much of it still stands, 0 to 1. */
  left(): number;
  /** Its time ran out (not called when it was beaten or the fight was left). */
  expire?(): void;
  /** Its own time in seconds, for one that torn lines don't simply shorten. */
  lasts?: number;
  /** What to tell a player who types on a square it blocks. */
  why?: string;
  /** Seconds to add to its time, handed over once. */
  extra?(): number;
  /** The player typed a letter (never one an ability or the boss put there). */
  typed?(r: number, c: number, letter: string): void;
  /** The player clicked one of the things it put on screen (a plane, a window). */
  click?(id: string): void;
  /** Clues that can't be read, by word id. */
  hidden?(): string[];
  /** Where each quarter of the board is shown: places()[quarter] is the quarter's place on screen. */
  places?(): number[];
  /** How many squares to the right each row is shown, wrapping round. */
  shifts?(): number[];
  /** The windows open over the board. */
  windows?(): Popup[];
  /** A level of its own, drawn as a bar (noise, heat, air). */
  gauge?(): { label: string; fill: number; hot?: boolean } | null;
}

/** x and y are 0 to 1 across the board. */
export interface Popup { id: string; colour: number; x: number; y: number }

export interface Setup {
  host: Host;
  /** 1, less a third for each line torn out. */
  strength: number;
  /** 0 the first time the boss uses it in a fight; each later time is a step harder (see HARDER). */
  level?: number;
  /** Words you finished before and during the fight, oldest first. */
  history: Word[];
  random(): number;
  happened(h: Happening): void;
}

const shuffled = <T>(list: T[], random: () => number): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

const base = { step() {}, word() {}, blocks: () => false, speed: () => 1, over: () => false, left: () => 1 };

// ---- The Yeti: ice over half the board ----
function glacier({ host, random, happened, level = 0 }: Setup): Effect {
  const ice: string[] = [];                     // innermost edge first: that's where it breaks
  let whole = 0;
  return {
    ...base,
    start() {
      const n = host.size, half = Math.floor(n / 2);
      // how deep a square is in each half, 0 at its inner edge; -1 outside it
      const sides: ((r: number, c: number) => number)[] = [
        r => (r < half ? half - 1 - r : -1),
        r => (r >= n - half ? r - (n - half) : -1),
        (_, c) => (c < half ? half - 1 - c : -1),
        (_, c) => (c >= n - half ? c - (n - half) : -1),
      ];
      // the half that leaves the most unfinished words wholly free, so there is a way out
      const open = host.words().filter(w => !isComplete(host, w));
      const free = (side: (r: number, c: number) => number) => open.filter(w => w.cells.every(([r, c]) => side(r, c) < 0)).length;
      const side = shuffled(sides, random).sort((a, b) => free(b) - free(a))[0]!;
      const squares = openSquares(host).filter(([r, c]) => side(r, c) >= 0 && !host.locked(r, c));
      squares.sort((a, b) => side(a[0], a[1]) - side(b[0], b[1]));
      ice.push(...squares.map(([r, c]) => key(r, c)));
      whole = ice.length;
    },
    word() {
      const gone = ice.splice(0, Math.ceil(whole / (3 + level)));
      if (gone.length) happened({ type: "broke", cells: gone.map(squareOf) });
    },
    why: "Frozen! Finish a word on the free side to break the ice",
    blocks: (r, c) => ice.includes(key(r, c)),
    over: () => ice.length === 0,
    left: () => (whole ? ice.length / whole : 0),
    marks: () => [{ kind: "ice", cells: ice.map(squareOf) }],
    chip: () => `🧊 Glacier · ${ice.length} Frozen`,
  };
}

// ---- The Void: your finished words unwrite ----
export const UNWRITE = { first: 3, every: 4 };
function unwritten({ host, history, happened, level = 0 }: Setup): Effect {
  const every = Math.max(2.5, UNWRITE.every - 0.75 * level);
  let wait = Math.max(1.5, UNWRITE.first - 0.75 * level);
  const taken: [number, number, string][][] = [];      // newest last
  const fading = new Set<string>();

  // the newest word that's still whole, with the squares that can be taken from it
  function next(): [number, number, string][] | null {
    const done = host.words().filter(w => isComplete(host, w));
    const age = (w: Word) => history.findIndex(h => h.id === w.id);
    done.sort((a, b) => age(b) - age(a));
    for (const word of done) {
      const others = new Set(done.filter(w => w !== word).flatMap(w => w.cells.map(([r, c]) => key(r, c))));
      const open = word.cells.filter(([r, c]) => !host.locked(r, c));
      const own = open.filter(([r, c]) => !others.has(key(r, c)));
      const cells = own.length ? own : open;
      if (cells.length) return cells.map(([r, c]) => [r, c, host.letters()[r]![c]!]);
    }
    return null;
  }

  return {
    ...base,
    start() {},
    step(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      const word = next();
      if (!word) return;
      taken.push(word);
      host.set(word.map(([r, c]) => [r, c, ""]));
      const cells = word.map(([r, c]) => [r, c] as Square);
      cells.forEach(([r, c]) => fading.add(key(r, c)));
      happened({ type: "took", cells });
    },
    word() {
      wait = every;                                 // the next one is stopped
      const back = taken.pop();
      if (!back) return;
      const empty = back.filter(([r, c]) => !host.letters()[r]![c]);
      host.set(empty);
      back.forEach(([r, c]) => fading.delete(key(r, c)));
      happened({ type: "gave", cells: empty.map(([r, c]) => [r, c] as Square) });
    },
    marks: () => [{ kind: "gone", cells: [...fading].map(squareOf).filter(([r, c]) => !host.letters()[r]![c]) }],
    chip: () => `🌠 Unwritten · Next in ${Math.max(1, Math.ceil(wait))}s`,
  };
}

// ---- The Cursed Angel: seven seals ----
export const SEALS = 7, SEAL_HASTE = 1.25;
function seals({ host, random, happened, level = 0 }: Setup): Effect {
  const sealed = new Set<string>();
  let whole = 0;
  return {
    ...base,
    start() {
      const done = completeSquares(host);
      const free = openSquares(host).filter(([r, c]) => !host.locked(r, c) && !done.has(key(r, c)));
      shuffled(free, random).slice(0, SEALS + 2 * level).forEach(([r, c]) => sealed.add(key(r, c)));
      whole = sealed.size;
    },
    word(word) {
      const broke = word.cells.filter(([r, c]) => sealed.delete(key(r, c)));
      if (broke.length) happened({ type: "broke", cells: broke });
    },
    speed: () => (sealed.size ? SEAL_HASTE + 0.1 * level : 1),
    over: () => sealed.size === 0,
    left: () => (whole ? sealed.size / whole : 0),
    marks: () => [{ kind: "seal", cells: [...sealed].map(squareOf) }],
    chip: () => `🌟 Seals ×${sealed.size}`,
  };
}

// the squares that can lose a letter: filled, not locked, in no finished word
function loose(host: Host): Square[] {
  const done = completeSquares(host), letters = host.letters();
  return openSquares(host).filter(([r, c]) => letters[r]![c] && !host.locked(r, c) && !done.has(key(r, c)));
}
const right = (host: Host, r: number, c: number) => host.letters()[r]![c] === host.solution()[r]![c];
const near = ([r, c]: Square): Square[] => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];

// ---- Thunderhead: a bolt falls where your cursor rests ----
export const BOLT = { every: 3, grounds: 2 };
function eye({ host, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.5, BOLT.every - 0.5 * level);
  let wait = every, grounded = 0;
  return {
    ...base,
    start() {},
    step(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      if (grounded > 0) { grounded--; return; }
      const [r, c] = host.cursor();
      if (!host.letters()[r]?.[c] || host.locked(r, c) || completeSquares(host).has(key(r, c))) return;
      host.set([[r, c, ""]]);
      happened({ type: "took", cells: [[r, c]] });
    },
    word() { grounded = BOLT.grounds; },
    marks: () => [{ kind: "bolt", cells: [host.cursor()] }],
    chip: () => (grounded ? `🌩️ Grounded ×${grounded}` : `🌩️ Bolt in ${Math.max(1, Math.ceil(wait))}s`),
  };
}

// ---- Glitch: at zero your loose letters are lost ----
function countdown({ host, happened, level = 0 }: Setup): Effect {
  let stopped = false, bonus = 0;
  const counted = new Set<string>();
  return {
    ...base,
    start() { for (const [r, c] of openSquares(host)) if (right(host, r, c)) counted.add(key(r, c)); },
    typed(r, c, letter) {
      // each right letter adds a second, once a square
      if (letter !== host.solution()[r]![c] || counted.has(key(r, c))) return;
      counted.add(key(r, c));
      bonus += level ? 0.5 : 1;                 // later times give back half as much
    },
    word() { stopped = true; },
    extra() { const more = bonus; bonus = 0; return more; },
    expire() {
      const cells = loose(host);
      host.set(cells.map(([r, c]) => [r, c, ""]));
      if (cells.length) happened({ type: "took", cells });
    },
    over: () => stopped,
    marks: () => [],
    chip: () => "🕹️ Continue?",
  };
}

// ---- Magma Wyrm: rocks fall on marked squares ----
export const ROCKS = 6;
function eruption({ host, random, happened, level = 0 }: Setup): Effect {
  const rocks = ROCKS + 2 * level;
  let waiting: Square[] = [];
  const held: Square[] = [];
  let wait = 0, every = Math.max(1, 1.6 - 0.2 * level);
  const shielded = ([r, c]: Square) => held.some(h => key(...h) === key(r, c) || near(h).some(n => key(...n) === key(r, c)));
  const holds = () => {
    for (const [r, c] of [...waiting]) {
      if (!right(host, r, c)) continue;
      waiting = waiting.filter(w => key(...w) !== key(r, c));
      held.push([r, c]);
      happened({ type: "broke", cells: [[r, c]] });
    }
  };
  return {
    ...base,
    start() {
      const done = completeSquares(host);
      const free = openSquares(host).filter(([r, c]) => !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c));
      waiting = shuffled(free, random).slice(0, rocks);
      wait = every * 2;                           // time to get to the first ones
    },
    step(dt) {
      holds();
      wait -= dt;
      if (wait > 0 || !waiting.length) return;
      wait += every;
      const at = waiting.shift()!;
      const done = completeSquares(host), open = openSquares(host).map(([r, c]) => key(r, c));
      const hit = [at, ...near(at)].filter(([r, c]) => open.includes(key(r, c)) && host.letters()[r]![c]
        && !host.locked(r, c) && !done.has(key(r, c)) && !shielded([r, c]));
      host.set(hit.map(([r, c]) => [r, c, ""]));
      happened({ type: "took", cells: hit.length ? hit : [at] });
    },
    over: () => waiting.length === 0,
    left: () => waiting.length / rocks,
    marks: () => [{ kind: "rock", cells: waiting }, { kind: "held", cells: held }],
    chip: () => `🌋 Rocks ×${waiting.length}`,
  };
}

// ---- Magma Wyrm: rising lava and a meteor shower, together ----
// Lava climbs the board from the bottom edge a row at a time and wipes what it covers; squares under it can't be typed.
// Meteors are marked, then land: a right letter in a marked square makes it hold. Each right word you finish cools the lava
// by a row and turns the oldest meteor aside. The lava stops short of the top (never more than 40% of the rows), so there
// is always a free part of the board to finish a word in.
export const MAGMA = { rise: 3, meteor: 2.4, fall: 1.8, most: 3 };
function magma({ host, random, happened, level = 0 }: Setup): Effect {
  const n = host.size, deepest = Math.max(1, Math.floor(n * 0.4));
  const rise = Math.max(1.6, MAGMA.rise - 0.3 * level), every = Math.max(1.2, MAGMA.meteor - 0.25 * level);
  let rows = 0, climb = rise, wait = every * 0.6;
  const coming: { at: Square; left: number }[] = [];
  const held: Square[] = [];
  const covered = (r: number) => r >= n - rows;
  const loose = ([r, c]: Square, done: Set<string>) =>
    host.letters()[r]![c] && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c);
  const shielded = ([r, c]: Square) => held.some(h => key(...h) === key(r, c) || near(h).some(m => key(...m) === key(r, c)));
  function meteor() {
    const done = completeSquares(host);
    const free = openSquares(host).filter(([r, c]) => !covered(r) && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c)
      && !coming.some(m => key(...m.at) === key(r, c)));
    const at = shuffled(free, random)[0];
    if (at) coming.push({ at, left: MAGMA.fall });
  }
  return {
    ...base,
    start() { meteor(); },
    step(dt) {
      // the lava climbs
      climb -= dt;
      if (climb <= 0 && rows < deepest) {
        climb += rise;
        rows++;
        const done = completeSquares(host);
        const hit = openSquares(host).filter(([r, c]) => r === n - rows && host.letters()[r]![c] && !host.locked(r, c) && !done.has(key(r, c)) && !right(host, r, c));
        if (hit.length) { host.set(hit.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: hit }); }
      }
      // a marked square filled rightly in time holds
      for (const m of [...coming]) {
        if (right(host, ...m.at)) { coming.splice(coming.indexOf(m), 1); held.push(m.at); happened({ type: "broke", cells: [m.at] }); }
      }
      // meteors count down and land
      for (const m of [...coming]) {
        m.left -= dt;
        if (m.left > 0) continue;
        coming.splice(coming.indexOf(m), 1);
        const done = completeSquares(host), open = openSquares(host).map(([r, c]) => key(r, c));
        const hit = [m.at, ...near(m.at)].filter(p => open.includes(key(...p)) && loose(p, done) && !shielded(p));
        if (hit.length) host.set(hit.map(([r, c]) => [r, c, ""]));
        happened({ type: "took", cells: hit.length ? hit : [m.at] });
      }
      wait -= dt;
      if (wait <= 0) { wait += every; if (coming.length < MAGMA.most) meteor(); }
    },
    word() {
      if (rows > 0) { rows--; happened({ type: "broke", cells: openSquares(host).filter(([r]) => r === n - rows - 1) }); }
      const turned = coming.shift();
      if (turned) happened({ type: "broke", cells: [turned.at] });
    },
    why: "Lava! Finish a word higher up to cool it",
    blocks: (r, c) => covered(r) && !right(host, r, c) && !host.locked(r, c),
    left: () => (rows + coming.length) / (deepest + MAGMA.most),
    marks: () => [
      { kind: "lava", cells: openSquares(host).filter(([r]) => covered(r)) },
      { kind: "rock", cells: coming.map(m => m.at) },
      { kind: "held", cells: held },
    ],
    chip: () => `🌋 Lava ${rows}/${deepest} · Meteors ×${coming.length}`,
  };
}

// ---- The Giant Squirrel: holes that take what you type ----
export const HOLES = { count: 5, every: 4 };
function burrows({ host, random, happened, level = 0 }: Setup): Effect {
  const holesAt = HOLES.count + level, every = Math.max(2, HOLES.every - 0.5 * level);
  const holes: Square[] = [];
  let wait = every, count = holesAt;
  let dropped: Square[] = [];
  function dig() {
    const done = completeSquares(host);
    const free = openSquares(host).filter(([r, c]) => !host.locked(r, c) && !done.has(key(r, c)) && !host.letters()[r]![c]);
    holes.splice(0, holes.length, ...shuffled(free, random).slice(0, count));
  }
  return {
    ...base,
    start: dig,
    typed(r, c) {
      if (holes.some(h => key(...h) === key(r, c)) && !host.locked(r, c)) dropped.push([r, c]);
    },
    step(dt) {
      // (taken a moment after the key, not in the middle of it)
      const fed = dropped.filter(([r, c]) => host.letters()[r]![c] && !host.locked(r, c));
      dropped = [];
      if (fed.length) {
        host.set(fed.map(([r, c]) => [r, c, ""]));
        host.bossGain(fed.length);
        happened({ type: "took", cells: fed });
      }
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      dig();
    },
    word(word) {
      const on = holes.filter(h => word.cells.some(c => key(...c) === key(...h)));
      if (!on.length) return;
      for (const h of on) holes.splice(holes.indexOf(h), 1);
      count -= on.length;
      happened({ type: "broke", cells: on });
    },
    over: () => count <= 0,
    left: () => count / holesAt,
    marks: () => [{ kind: "hole", cells: holes }],
    chip: () => `🕳️ Holes ×${holes.length}`,
  };
}

// ---- Poseidon: three words on trial ----
export const TRIAL = 9, SENTENCE = 6;
function court({ host, random, happened, strength, level = 0 }: Setup): Effect {
  let tried: Word[] = [];
  let freed = false, sealed = false, more = 0;
  const cells = () => [...new Map(tried.flatMap(w => w.cells).map(c => [key(...c), c])).values()]
    .filter(([r, c]) => !host.locked(r, c));
  return {
    ...base,
    lasts: TRIAL,                                     // torn lines shorten the sentence, never the time to escape it
    start() { tried = shuffled(host.words().filter(w => !isComplete(host, w)), random).slice(0, 3); },
    word(word) {
      if (sealed || !tried.some(w => w.id === word.id)) return;
      freed = true;
      happened({ type: "broke", cells: word.cells });
    },
    expire() {
      if (sealed) return;
      sealed = true;
      more = (SENTENCE + 2 * level) * strength;
      happened({ type: "took", cells: cells() });
    },
    extra() { const seconds = more; more = 0; return seconds; },
    why: "Sealed! The King's sentence ends soon",
    blocks: (r, c) => sealed && cells().some(s => key(...s) === key(r, c)),
    over: () => freed || tried.length === 0,
    marks: () => [{ kind: sealed ? "sealed" : "trial", cells: cells() }],
    chip: () => (sealed ? "🔱 Sealed" : "🔱 Finish One Word on Trial"),
  };
}

// ---- The Lava Beast: what you type next sets ----
export const CASTINGS = 8, MELTS = 2;
function iron({ host, happened, level = 0 }: Setup): Effect {
  const cast = new Map<string, Square>();
  let left = CASTINGS + 2 * level;
  return {
    ...base,
    start() {},
    typed(r, c) {
      if (left <= 0 || cast.has(key(r, c)) || host.locked(r, c)) return;
      cast.set(key(r, c), [r, c]);
      left--;
    },
    word() {
      const wrong = [...cast.values()].filter(([r, c]) => !right(host, r, c)).slice(0, MELTS);
      for (const [r, c] of wrong) cast.delete(key(r, c));
      if (wrong.length) happened({ type: "broke", cells: wrong });
    },
    why: "Cast in iron! A finished word melts two wrong ones",
    blocks: (r, c) => cast.has(key(r, c)),
    marks: () => [{ kind: "iron", cells: [...cast.values()] }],
    chip: () => `🔥 Iron · ${left} to Cast`,
  };
}

const isAcross = (word: Word) => word.id.startsWith("across");
const crosses = (a: Word, b: Word) => a.cells.some(s => b.cells.some(t => key(...s) === key(...t)));
const unfinished = (host: Host) => host.words().filter(w => !isComplete(host, w));

// ---- Sir Squall: the clues blow away as paper planes ----
export const CALLED_BACK = 2, BLOWN = 8;
function leaves({ host, random, happened, level = 0 }: Setup): Effect {
  let gone: string[] = [];
  const back = (id: string) => { gone = gone.filter(g => g !== id); };
  return {
    ...base,
    // (only some blow away: sixteen planes would cover the screen)
    start() { gone = shuffled(unfinished(host).map(w => w.id), random).slice(0, BLOWN + 2 * level); },
    click(id) { back(id); },
    word(word) {
      back(word.id);
      const called = gone.slice(0, CALLED_BACK);
      called.forEach(back);
      happened({ type: "gave", cells: word.cells });
    },
    hidden: () => gone,
    over: () => gone.length === 0,
    marks: () => [],
    chip: () => `🍃 Clues Aloft ×${gone.length}`,
  };
}

// ---- The Sphinx: the Across clues are under sand ----
function sand({ host, random, happened, level = 0 }: Setup): Effect {
  let buried: Word[] = [];
  return {
    ...base,
    // (a later time buries a Down clue or two as well)
    start() { buried = [...unfinished(host).filter(isAcross), ...shuffled(unfinished(host).filter(w => !isAcross(w)), random).slice(0, level)]; },
    word(word) {
      const dug = buried.filter(w => w.id === word.id || (!isAcross(word) && crosses(w, word)));
      if (!dug.length) return;
      buried = buried.filter(w => !dug.includes(w));
      happened({ type: "broke", cells: word.cells });
    },
    hidden: () => buried.map(w => w.id),
    over: () => buried.length === 0,
    marks: () => [],
    chip: () => `⏳ Buried ×${buried.length}`,
  };
}

// ---- The Phantom Librarian: every key is noise, and a ghostly hand takes finished words ----
// Noise Meter: each key fills it; full, a shriek blows every unfinished letter off the board. Overdue: every few seconds a
// ghostly hand takes a finished word and gives it to the boss; finishing a word slaps the hand away once.
export const NOISE = { perKey: 0.07, hush: 0.3, decay: 0.03 };
export const HAND = { every: 4 };
export const STAMP = HAND.every;
function overdue({ host, random, happened, level = 0 }: Setup): Effect {
  const perKey = NOISE.perKey + 0.01 * level, every = Math.max(2.5, HAND.every - 0.5 * level);
  let noise = 0, wait = every, slapped = false, taken = 0, shrieks = 0;
  // a finished word the hand may take: none of its squares is locked
  const finished = () => host.words().filter(w => isComplete(host, w) && w.cells.every(([r, c]) => !host.locked(r, c)));
  return {
    ...base,
    lasts: undefined,
    start() {},
    typed() {
      noise += perKey;
      if (noise < 1) return;
      noise = 0;
      shrieks++;
      const hit = loose(host);
      if (hit.length) { host.set(hit.map(([r, c]) => [r, c, ""])); happened({ type: "took", cells: hit }); }
    },
    step(dt) {
      noise = Math.max(0, noise - NOISE.decay * dt);
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      if (slapped) { slapped = false; return; }
      const word = shuffled(finished(), random)[0];
      if (!word) return;
      host.set(word.cells.map(([r, c]) => [r, c, ""]));
      host.bossGain(Math.ceil(word.cells.length / 2));
      taken++;
      happened({ type: "took", cells: word.cells });
    },
    word() {
      slapped = true;
      noise = Math.max(0, noise - NOISE.hush);
    },
    // the finished words are the ones the hand can reach
    marks: () => [{ kind: "overdue", cells: finished().flatMap(w => w.cells) }],
    chip: () => `📚 Noise ${Math.round(noise * 100)}%${slapped ? " · Hand Slapped" : ""}${taken ? ` · Taken ×${taken}` : ""}${shrieks ? ` · Shrieks ×${shrieks}` : ""}`,
    gauge: () => ({ label: `Noise ${Math.round(noise * 100)}%`, fill: noise, hot: noise > 0.8 }),
  };
}

// ---- The Ringmaster: the board's quarters trade places ----
/** The corner block a square is in (0 to 3, left to right then down), or -1: an odd board's middle row and column
 *  belong to none and stay where they are, so the four blocks are the same size. */
export function quarterOf(size: number, r: number, c: number): number {
  const half = Math.floor(size / 2), side = (n: number) => (n < half ? 0 : n >= size - half ? 1 : -1);
  return side(r) < 0 || side(c) < 0 ? -1 : side(r) * 2 + side(c);
}
function bigtop({ host, random, happened, level = 0 }: Setup): Effect {
  const places = [0, 1, 2, 3];
  let owed = 0;                                   // a later time needs two words to send a quarter home
  const away = () => places.filter((p, q) => p !== q).length;
  return {
    ...base,
    start() {
      // every quarter away from home: one loop through all four
      const order = shuffled([0, 1, 2, 3], random);
      order.forEach((q, i) => { places[q] = order[(i + 1) % 4]!; });
    },
    word(word) {
      const q = places.findIndex((p, i) => p !== i);
      if (q < 0) return;
      if (level && owed++ % 2 === 0) return;
      places[places.indexOf(q)] = places[q]!;       // whoever sat in its home takes its place
      places[q] = q;
      happened({ type: "gave", cells: word.cells });
    },
    places: () => places,
    over: () => away() === 0,
    left: () => away() / 4,
    // a numbered flag on each quarter that's away
    marks: () => places.flatMap((p, q) => {
      const flag = p === q ? undefined : openSquares(host).find(([r, c]) => quarterOf(host.size, r, c) === q);
      return flag ? [{ kind: "flag" + (q + 1), cells: [flag] }] : [];
    }),
    chip: () => `🎪 Quarters Away ×${away()}`,
  };
}

// ---- Mega Unit X: the rows ride a belt ----
export const BELT = { every: 3, jam: 6 };
/** Auto-Correct: every this many letters you type, the next is "corrected" into a wrong one. */
export const CORRECT = { every: 5 };
const wrongFor = (right: string) => String.fromCharCode(65 + ((right.charCodeAt(0) - 65 + 1 + ((right.charCodeAt(0) * 7) % 5)) % 26));
function belt({ host, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.5, BELT.every - 0.5 * level), jam = Math.max(3, BELT.jam - level);
  const corrects = Math.max(3, CORRECT.every - level);
  let typed = 0, fixed = 0;
  const shifts = Array.from({ length: host.size }, () => 0);
  const home = new Set<number>();
  let wait = every, jammed = 0;
  return {
    ...base,
    start() {},
    step(dt) {
      if (jammed > 0) { jammed -= dt; return; }
      wait -= dt;
      if (wait > 0) return;
      wait += every;
      shifts.forEach((s, r) => { if (!home.has(r)) shifts[r] = (s + 1) % host.size; });
    },
    typed(r, c, letter) {
      // Auto-Correct: a right letter, every few keys, turns into another
      if (host.locked(r, c) || letter !== host.solution()[r]![c]) return;
      if (++typed % corrects !== 0) return;
      host.set([[r, c, wrongFor(letter)]]);
      fixed++;
      happened({ type: "took", cells: [[r, c]] });
    },
    word(word) {
      typed = 0;
      // an Across word frees its own row; a Down word the first of its rows still riding
      const row = word.cells.map(([r]) => r).find(r => !home.has(r));
      jammed = jam;
      if (row === undefined) return;
      home.add(row);
      shifts[row] = 0;
      happened({ type: "gave", cells: word.cells });
    },
    shifts: () => shifts,
    over: () => home.size === host.size,
    left: () => 1 - home.size / host.size,
    marks: () => [{ kind: "belt", cells: openSquares(host).filter(([r]) => !home.has(r)) }],
    chip: () => (jammed > 0 ? `⚙️ Belt Jammed ${Math.ceil(jammed)}s` : "⚙️ Belt Running") + ` · Auto-Correct ${typed % corrects}/${corrects}` + (fixed ? ` ×${fixed}` : ""),
    gauge: () => ({ label: `Auto-Correct ${typed % corrects}/${corrects}`, fill: (typed % corrects) / corrects, hot: typed % corrects === corrects - 1 }),
  };
}

// ---- The Sandworm: you are in its belly, and the board is digested from the edges ----
// Swallowed: every few seconds the outermost ring of squares still standing is digested (letters gone, no typing). Each
// finished word spits the newest ring back out, empty. The ring is counted from the board's edge inward.
export const DIGEST = { every: 3.2, first: 2, faster: 0.4 };
function swallow({ host, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1.8, DIGEST.every - DIGEST.faster * level);
  const open = openSquares(host);
  const ringOf = ([r, c]: Square) => Math.min(r, c, host.size - 1 - r, host.size - 1 - c);
  const depth = Math.max(...open.map(ringOf)) + 1;
  let rings = 0, wait = DIGEST.first, begun = false, spat = 0;
  const gone = () => open.filter(s => ringOf(s) < rings && !host.locked(...s));
  return {
    ...base,
    start() {},
    step(dt) {
      wait -= dt;
      if (wait > 0 || rings >= depth) return;
      wait += every;
      const cells = open.filter(s => ringOf(s) === rings && !host.locked(...s));
      rings++;
      begun = true;
      const letters = cells.filter(([r, c]) => host.letters()[r]![c]);
      if (letters.length) {
        host.set(letters.map(([r, c]) => [r, c, ""]));
        happened({ type: "took", cells: letters });
      }
    },
    word() {
      if (rings === 0) return;
      rings--;
      spat++;
      happened({ type: "gave", cells: open.filter(s => ringOf(s) === rings) });
    },
    why: "Swallowed! Finish a word to spit the ring back out",
    blocks: (r, c) => gone().some(t => key(...t) === key(r, c)),
    over: () => begun && rings === 0,
    left: () => rings / depth,
    marks: () => [{ kind: "swallowed", cells: gone() }],
    chip: () => `🐛 Digested ${rings}/${depth} · Spat Out ×${spat}`,
    gauge: () => ({ label: `Digested ${rings}/${depth}`, fill: rings / depth, hot: rings >= depth - 1 }),
  };
}

// ---- Supercharged Glitch: windows keep opening ----
export const WINDOWS = { every: 2, colours: 3 };
/** Overclock: the longer it runs, the faster the windows open, and every window open makes the boss faster. */
export const OVERCLOCK = { perWindow: 0.1, most: 0.6, quicker: 0.05 };
function fork({ random, happened, level = 0 }: Setup): Effect {
  const every = Math.max(1, WINDOWS.every - 0.3 * level);
  let open: Popup[] = [];
  let wait = 0, made = 0, running = 0;
  const heat = () => Math.min(OVERCLOCK.most, open.length * OVERCLOCK.perWindow);
  return {
    ...base,
    start() {},
    speed: () => 1 + heat(),
    step(dt) {
      running += dt;
      wait -= dt;
      if (wait > 0) return;
      wait += Math.max(0.7, every - running * OVERCLOCK.quicker);
      open.push({ id: "w" + made, colour: made % WINDOWS.colours, x: random(), y: random() });
      made++;
    },
    click(id) { open = open.filter(w => w.id !== id); },
    word(word) {
      // the colour with the most windows open
      const count = (colour: number) => open.filter(w => w.colour === colour).length;
      const most = [...open].sort((a, b) => count(b.colour) - count(a.colour))[0];
      if (!most) return;
      open = open.filter(w => w.colour !== most.colour);
      happened({ type: "broke", cells: word.cells });
    },
    windows: () => open,
    marks: () => [],
    chip: () => `💣 Windows ×${open.length} · Overclock ×${(1 + heat()).toFixed(1)}`,
    gauge: () => ({ label: `Overclock ×${(1 + heat()).toFixed(1)}`, fill: heat() / OVERCLOCK.most, hot: heat() >= OVERCLOCK.most }),
  };
}

/** The most steps harder an ultimate gets: its third time in one fight is as hard as it gets. */
export const HARDER = 2;

export const EFFECTS: Partial<Record<Kind, (setup: Setup) => Effect>> = {
  glacier, unwritten, seals, eye, continue: countdown, eruption, magma, burrows, court, iron,
  leaves, sand, overdue, bigtop, belt, swallow, fork,
};
