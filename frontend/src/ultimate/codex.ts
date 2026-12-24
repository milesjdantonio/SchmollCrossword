// The Cursed Angel's ultimate: the book. For about three minutes its own moves give way to other bosses' ultimates,
// one chapter at a time, with a breath and a turn of a leaf between them. Words you've finished are safe all through it,
// so the board can still be won back.
import type { Effect, Setup } from "./effects";
import { chapter, circus, factory, fleet, nutstorm, panic, ride, syscrash, titan, tomb } from "./effects-new";
import type { Show } from "./field";
import { completeSquares, type Host, key, openSquares, type Square } from "./host";
import type { Kind } from "./list";

export const CODEX = { pages: 5, first: 3, calm: 6, strength: 0.7,
  /** The share of the squares each page leaves alone (others each time), so five whole ultimates in a row can be survived. */
  spare: 0.65 };

/** A page of the book. Each one plays to its own great finish. */
interface Page { kind: Kind; make(setup: Setup): Effect; say: string }
export const PAGES: Page[] = [
  { kind: "titan", make: titan, say: "The chapter of fire." },
  { kind: "nutstorm", make: nutstorm, say: "The chapter of the hollow." },
  { kind: "tomb", make: tomb, say: "The chapter of the tomb." },
  { kind: "factory", make: factory, say: "The chapter of iron." },
  { kind: "chapter", make: chapter, say: "The chapter of ink." },
  { kind: "fleet", make: fleet, say: "The chapter of the sea." },
  { kind: "ride", make: ride, say: "The chapter of sand." },
  { kind: "circus", make: circus, say: "The chapter of the show." },
  { kind: "syscrash", make: syscrash, say: "The chapter that breaks." },
  { kind: "panic", make: panic, say: "The chapter that screams." },
];

export function codex(setup: Setup): Effect {
  const { random, strength } = setup;
  // words you've finished can't be touched (worked out once a step: it's asked about every square)
  let done: Set<string> | null = null, spared = new Set<string>();
  const host: Host = Object.create(setup.host, {
    locked: { value: (r: number, c: number) => setup.host.locked(r, c) || spared.has(key(r, c)) || (done ??= completeSquares(setup.host)).has(key(r, c)) },
  });
  const order = [...PAGES];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  // torn lines take pages out of the book
  const pages = order.slice(0, Math.max(2, Math.round(CODEX.pages * strength)));
  const settings = () => ({ ...setup, host, strength: strength * CODEX.strength, gentle: true });
  // every page plays to its end, and says how long that is once it's made. (Nothing starts until a page's own start.)
  const long = pages.map(p => p.make(settings()).lasts ?? 28);
  const lasts = CODEX.first + long.reduce((sum, s) => sum + s, 0) + CODEX.calm * (pages.length - 1);

  let index = -1, page: Effect | null = null, time = 0, wait = CODEX.first, all = 0;
  let fading: { cells: Square[]; kind: string }[] = [], faded = 0;
  const current = () => (page ? pages[index]! : null);
  const still = () => Array.from({ length: setup.host.size }, () => 0);

  function turn() {
    index++;
    time = 0;
    spared = new Set(openSquares(setup.host).filter(() => random() < CODEX.spare).map(([r, c]) => key(r, c)));
    page = pages[index]!.make(settings());
    fading = [];
    setup.host.say(pages[index]!.say);
  }
  /** The page is turned: what it marked fades away. */
  function close() {
    fading = page!.marks().filter(m => m.cells.length).map(m => ({ kind: m.kind.endsWith("-out") ? m.kind : m.kind + "-out", cells: m.cells }));
    faded = 0;
    page = null;
    wait = CODEX.calm;
  }

  return {
    lasts,
    get why() { return page?.why ?? "The book holds that square."; },
    start() { setup.host.say("Every word is mine."); },
    step(dt) {
      done = null;
      all += dt;
      if (page) {
        page.step(dt);
        time += dt;
        if (index < pages.length - 1 && time >= long[index]!) close();
        return;
      }
      faded += dt;
      if (faded >= 3) fading = [];
      wait -= dt;
      if (wait <= 0 && index < pages.length - 1) turn();
    },
    word(word) { done = null; page?.word(word); },
    click(id) { done = null; page?.click?.(id); },
    blocks: (r, c) => page?.blocks(r, c) ?? false,
    speed: () => page?.speed() ?? 1.12,
    // always a shift for every row, so a page that slid rows can't leave them displaced
    shifts: () => page?.shifts?.() ?? still(),
    over: () => false,
    left: () => Math.max(0, 1 - all / lasts),
    marks: () => (page ? page.marks() : fading.map(m => ({ kind: m.kind, cells: m.cells.filter(([r, c]) => openSquares(setup.host).some(([a, b]) => a === r && b === c)) }))),
    chip: () => (page ? `\u{1F4D6} ${index + 1}/${pages.length} \u00B7 ${page.chip().replace(/^\S+\s/, "")}` : `\u{1F4D6} The Book Turns`),
    show: () => (page?.show?.() ?? { t: 0, size: setup.host.size, targets: [] }) as Show,
    page: () => (page ? { kind: current()!.kind, effect: page, n: index + 1, of: pages.length } : null),
  };
}
