// What a fight's ultimate looks and sounds like. GSAP holds the movement on paused tweens that are moved on from the
// game's shared frame clock, which runs only while something is moving; PixiJS (layer.ts) draws the page and the
// particles; the rest is a few elements of the page. Nothing here changes the board's letters.
import { gsap } from "gsap";
import { BOOK_H, BOOK_W, createGrimoire } from "./grimoire";
import { type Effect, type Happening, quarterOf } from "./effects";
import { type Host, key, openSquares, type Square } from "./host";
import { type Layer, noLayer, type PagePose } from "./layer-api";
import { createPointer } from "./pointer";
import { createStage } from "./stage";
import { CUSTOM_VIEWS, type CustomView } from "./custom-views";
import { type Kind, ULTIMATES } from "./list";
import { createMagmaView } from "./magma-view";
import type { Entry } from "./list";
import { LINES, type View } from "./run";

export interface Screen {
  host: Host;
  entry: Entry;
  bossSvg: string;
  /** The shared drawing layer, once it's ready. */
  layer(): Layer;
  /** Reduce motion: nothing flies or bursts. */
  still(): boolean;
  /** Calls step every frame until it returns false; returns a stop. */
  frames(step: (now: number) => boolean | void): () => void;
  /** A boss sound. */
  tone(f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number): void;
  /** The screen shakes. */
  shake?(amount: number, ms: number): void;
  /** Which of the Magma Wyrm's looks to wear (1 to 5). */
  look?(): number;
}

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

// the Everbook, held open, with seven clasps down its edges
function book(): string {
  const page = (x: number) => `<path d="M130 40 Q ${x} 18 ${x < 130 ? 22 : 238} 36 L ${x < 130 ? 22 : 238} 156 Q ${x} 138 130 160 Z" fill="#fbf1d4" stroke="#6b4508" stroke-width="3"/>`
    + [62, 78, 94, 110, 126].map(y => `<path d="M${x < 130 ? 40 : 148} ${y} h72" stroke="#c9ad72" stroke-width="3"/>`).join("");
  const clasp = (x: number, y: number) => `<g class="clasp"><circle cx="${x}" cy="${y}" r="11" fill="#ffd964" stroke="#6b4508" stroke-width="3"/><path d="M${x} ${y - 5}v10M${x - 5} ${y}h10" stroke="#6b4508" stroke-width="2.5"/></g>`;
  return `<svg viewBox="0 0 260 190" aria-hidden="true"><g class="leaf-l"><path d="M130 30 Q 70 4 8 26 V172 Q 70 150 130 176 Z" fill="#7a2536" stroke="#2b1020" stroke-width="4"/>${page(76)}${[[14, 46], [14, 84], [14, 122], [14, 158]].map(([x, y]) => clasp(x!, y!)).join("")}</g>`
    + `<g class="leaf-r"><path d="M130 30 Q 190 4 252 26 V172 Q 190 150 130 176 Z" fill="#7a2536" stroke="#2b1020" stroke-width="4"/>${page(184)}${[[246, 60], [246, 100], [246, 140]].map(([x, y]) => clasp(x!, y!)).join("")}</g></svg>`;
}

const SWEEP = 2.2, FADE = 0.9;

export function createView(screen: Screen): View {
  const { host, entry } = screen;
  const meter = el("span", "ult-meter");
  meter.setAttribute("role", "img");
  meter.style.setProperty("--ult", entry.ink);
  const fillBar = meter.appendChild(document.createElement("i"));
  const dim = el("div", "ult-dim");
  dim.setAttribute("aria-hidden", "true");
  const title = el("div", "ult-title");
  title.setAttribute("role", "status");
  title.style.setProperty("--ult-glow", entry.glow);
  const heading = title.appendChild(document.createElement("b"));
  const name = title.appendChild(document.createElement("span"));
  const note = title.appendChild(document.createElement("small"));
  const tome = entry.kind === "revelation" ? el("div", "ult-book") : null;
  // a boss that holds the whole book writes in it, instead of on a loose page
  const grim = entry.holds === "book" ? createGrimoire(entry, () => screen.still()) : null;
  if (grim) meter.classList.add("book");
  if (tome) tome.innerHTML = book();

  let layer: Layer = noLayer;
  const pose: PagePose = { x: 0, y: 0, scale: 1, turn: 0, curl: 0, alpha: 0 };
  const written = [0, 0, 0], shown = [0, 0, 0];
  let tweens: gsap.core.Timeline[] = [];
  let stop: (() => void) | null = null;
  let last = 0, time = 0, sweeping = -1, row = -1, rubbedTo = 0, whirling = 0, percent = -1;
  let marked = new Map<string, string>();
  let moved = new Map<HTMLElement, string>();            // squares shown away from home, and by how much
  let gauge: HTMLElement | null = null;
  const stage = createStage(screen, entry, (r, c) => host.cell(r, c));
  const pointer = createPointer(screen, id => close(id));
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  let showing: Effect | null = null;
  let lava: ReturnType<typeof createMagmaView> | null = null;
  let draining: ReturnType<typeof createMagmaView> | null = null;
  let custom: CustomView | null = null;
  let leaf: Kind | null = null;                 // whose chapter the book has open
  let chapters: { n: number; of: number } | null = null;
  let leaving: { drain(): void; stop(): void } | null = null;
  const turned: CustomView[] = [];              // the book's pages still fading away

  const write = (node: HTMLElement, said: string) => { const text = U.tapWords(said); if (node.textContent !== text) node.textContent = text; };

  // ---- the frame clock: runs while a tween, the page, a sweep or a particle is still going ----
  function wake() {
    if (stop) return;
    last = 0;
    stop = screen.frames(step);
  }
  function step(now: number): boolean {
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    time += dt;
    for (const tl of tweens) tl.totalTime(tl.totalTime() + dt, false);
    tweens = tweens.filter(tl => tl.totalProgress() < 1);
    for (let i = 0; i < LINES; i++) {
      if (shown[i] === written[i]) continue;
      shown[i] = screen.still() ? written[i]! : Math.min(written[i]!, shown[i]! + dt * 0.8);
      layer.write(i, shown[i]!);
      grim?.write(i, shown[i]!);
    }
    if (sweeping >= 0) sweepStep(dt);
    if (whirling > 0) {
      whirling -= dt;
      const at = home();
      layer.whirl(at.x, at.y, 150 * at.scale, 2);
    }
    layer.page(pose);
    const busy = layer.frame(time, dt);
    // (a line still being written keeps the clock going: the book has no loose page to do it)
    if (busy || tweens.length || sweeping >= 0 || whirling > 0 || written.some((w, i) => shown[i] !== w)) return true;
    sleep();
    return false;
  }
  function sleep() {
    stop?.();
    stop = null;
    layer.end();
    gsap.ticker.sleep();
  }
  function tween(make: (tl: gsap.core.Timeline) => void) {
    const tl = gsap.timeline({ paused: true });
    make(tl);
    tweens.push(tl);
    tl.totalTime(0.001);
    wake();
  }

  /** What was still moving stops where it is (the page's slow strain, above all). */
  function settle() {
    tweens.forEach(tl => tl.kill());
    tweens = [];
  }

  // ---- where things are ----
  function middle(node: Element | null, x: number, y: number) {
    const r = node?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height } : { x, y, width: 0, height: 0 };
  }
  // the page is held beside your board, never over it: over the boss's panel, or on a narrow screen in the top corner
  function home() {
    const panel = middle(document.querySelector(".boss-panel .bp-stage"), innerWidth * 0.84, innerHeight * 0.4);
    if (innerWidth < 760) return { x: innerWidth - 62, y: 150, scale: 0.34 };
    const scale = Math.min(1, Math.max(0.5, (panel.width || 300) / 340));
    return { x: Math.min(panel.x, innerWidth - 175 * scale), y: Math.max(panel.y + 60, 190 * scale), scale };
  }
  // where the book is held: beside the board; on a phone there's no room there, so it sits small in the corner above
  // the clue, covering neither the clue nor the board (words have to be finished while it writes)
  function shelf(writing: boolean) {
    if (innerWidth < 760) {
      const scale = 0.27, half = BOOK_H * scale / 2, clue = document.querySelector(".clue-bar")?.getBoundingClientRect().top || 92;
      return { x: innerWidth - BOOK_W * scale / 2 - 4, y: Math.max(half + 4, clue - 2 - half), scale };
    }
    const at = home(), scale = at.scale * (writing ? 1 : 0.8);
    return { x: Math.min(at.x, innerWidth - BOOK_W * scale / 2 - 10), y: at.y, scale };
  }
  const squares = (cells: Square[]) => cells.map(([r, c]) => middle(host.cell(r, c), -99, -99)).filter(p => p.width);

  function mark(effect: Effect) {
    const next = new Map<string, string>();
    for (const { kind, cells } of effect.marks()) for (const [r, c] of cells) next.set(key(r, c), kind);
    for (const [r, c] of openSquares(host)) {
      const cell = host.cell(r, c);
      if (!cell) continue;
      const want = next.get(key(r, c)), have = cell.querySelector(":scope > .ult-mark");
      if (have && have.classList.contains("ult-" + want)) continue;
      have?.remove();
      if (want) cell.appendChild(el("span", "ult-mark ult-" + want)).setAttribute("aria-hidden", "true");
    }
    marked = next;
  }
  function unmark() {
    for (const [r, c] of marked.size ? openSquares(host) : []) host.cell(r, c)?.querySelector(":scope > .ult-mark")?.remove();
    marked = new Map();
  }

  // ---- squares shown somewhere else (the Big Top's quarters, the belt's rows): moved, never rewritten ----
  function move(effect: Effect) {
    const places = effect.places?.(), shifts = effect.shifts?.();
    if (!places && !shifts) return;
    const n = host.size, first = host.cell(0, 0) as HTMLElement | null;
    if (!first) return;
    // layout distances, which zoom and the board's tilt don't change
    const px = (host.cell(0, 1) as HTMLElement).offsetLeft - first.offsetLeft;
    const py = (host.cell(1, 0) as HTMLElement).offsetTop - first.offsetTop;
    const apart = n - Math.floor(n / 2);                      // from one quarter's place to the next, in squares
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = host.cell(r, c) as HTMLElement | null;
        if (!cell) continue;
        let x = shifts ? ((c + shifts[r]!) % n - c) * px : 0, y = 0;
        const q = places ? quarterOf(n, r, c) : -1;
        if (q >= 0) {
          const p = places![q]!;
          x = (p % 2 - q % 2) * apart * px;
          y = (Math.floor(p / 2) - Math.floor(q / 2)) * apart * py;
        }
        const want = x || y ? `${x}px ${y}px` : "";
        if (!moved.has(cell)) cell.classList.add("ult-moving");
        else if (moved.get(cell) === want) continue;
        cell.style.translate = want;
        moved.set(cell, want);
      }
    }
  }
  function unmove() {
    for (const cell of moved.keys()) {
      cell.style.translate = "";
      cell.classList.remove("ult-moving");
    }
    moved = new Map();
  }

  // ---- Fork Bomb and the others: things over the board that a click deals with. A big target, for a thumb. ----
  const POP = 52;
  let wins: HTMLElement | null = null;
  function windows(effect: Effect) {
    const list = effect.windows?.();
    if (!list) return;
    const a = host.cell(0, 0)?.getBoundingClientRect(), b = host.cell(host.size - 1, host.size - 1)?.getBoundingClientRect();
    if (!a || !b || !b.width) return;
    if (!wins) {
      wins = el("div", "ult-wins");
      document.body.append(wins);
    }
    const ids = new Set(list.map(w => w.id));
    for (const node of [...wins.children] as HTMLElement[]) if (!ids.has(node.dataset.id!)) node.remove();
    const wide = Math.min(132, (b.right - a.left) * 0.4), tall = wide * 0.62;
    for (const w of list) {
      let node = wins.querySelector<HTMLElement>(`[data-id="${w.id}"]`);
      if (!node) {
        node = el("div", w.kind ? "ult-pop ult-pop-" + w.kind : "ult-win c" + w.colour);
        node.dataset.id = w.id;
        if (!w.kind) node.append(Object.assign(el("b", ""), { textContent: "Error 400" }));
        const shut = node.appendChild(document.createElement("button"));
        shut.type = "button";
        shut.textContent = w.glyph ?? "×";
        shut.setAttribute("aria-label", w.kind ? "Click it" : "Close the window");
        shut.addEventListener("pointerdown", e => { e.preventDefault(); close(w.id); });
        shut.addEventListener("click", () => close(w.id));
        wins.append(node);
        screen.tone(300 + w.colour * 120, 200, 0.12, "square", 0, 0.04);
      }
      const pop = !!w.kind;
      const boxW = pop ? POP : wide, boxH = pop ? POP : tall;
      if (!pop) { node.style.width = wide + "px"; node.style.height = tall + "px"; }
      const x = a.left + w.x * Math.max(0, b.right - a.left - boxW), y = a.top + w.y * Math.max(0, b.bottom - a.top - boxH);
      const at = `${x.toFixed(0)}px ${y.toFixed(0)}px`;
      if (node.style.translate !== at) node.style.translate = at;
    }
  }
  function close(id: string) {
    if (!showing) return;
    showing.click?.(id);
    screen.tone(900, 300, 0.1, "square", 0, 0.05);
    windows(showing);
  }


  // a bar under the title for an effect with a level of its own (noise, heat, air): effect.gauge()
  function gauges(effect: Effect) {
    const g = effect.gauge?.();
    if (!g) { gauge?.remove(); gauge = null; return; }
    if (!gauge) {
      gauge = el("div", "ult-gauge");
      gauge.setAttribute("aria-hidden", "true");
      gauge.append(el("b", ""), el("span", ""));
      gauge.querySelector("span")!.append(document.createElement("i"));
      gauge.style.setProperty("--ult-glow", entry.glow);
      document.body.append(gauge);
    }
    write(gauge.firstElementChild as HTMLElement, g.label);
    (gauge.querySelector("i") as HTMLElement).style.transform = `scaleX(${Math.max(0, Math.min(1, g.fill)).toFixed(3)})`;
    gauge.classList.toggle("hot", !!g.hot);
  }

  // ---- the Everbook's clasps (the angel) ----
  function clasps(standing: number) {
    if (!tome) return;
    const all = [...tome.querySelectorAll(".clasp")];
    const left = Math.round(standing * all.length);
    all.forEach((c, i) => c.classList.toggle("broken", i >= left));
    // each broken seal closes it further
    const open = 0.34 + 0.66 * standing;
    for (const [side, node] of [["leaf-l", tome.querySelector(".leaf-l")], ["leaf-r", tome.querySelector(".leaf-r")]] as const) {
      if (node) (node as SVGElement).style.transform = `scaleX(${open.toFixed(3)}) skewY(${((1 - open) * (side === "leaf-l" ? 14 : -14)).toFixed(1)}deg)`;
    }
  }

  // ---- the Void: it takes the whole screen, a row at a time ----
  const ROWS = 5;
  function sweepStep(dt: number) {
    sweeping += dt;
    if (sweeping >= SWEEP + FADE) {
      sweeping = -1;
      layer.sweeper(0, 0, 0, 0, false);
      layer.wipeAlpha(0);
      return;
    }
    if (sweeping >= SWEEP) {
      layer.sweeper(0, 0, 0, 0, false);
      layer.wipeAlpha(0.85 * (1 - (sweeping - SWEEP) / FADE));
      return;
    }
    const height = innerHeight / ROWS, each = SWEEP / ROWS;
    const index = Math.floor(sweeping / each), k = sweeping / each - index;
    const leftward = index % 2 === 1;
    const size = Math.max(180, Math.min(420, innerWidth * 0.36));
    const x = leftward ? innerWidth + size * 0.3 - k * (innerWidth + size * 0.6) : -size * 0.3 + k * (innerWidth + size * 0.6);
    if (index !== row) {
      row = index;
      rubbedTo = leftward ? innerWidth : 0;
      screen.tone(150 - index * 14, 40, 0.4, "sawtooth", 0, 0.07);
    }
    layer.wipeAlpha(0.85);
    layer.sweep(rubbedTo, x, index * height, height);
    layer.sweeper(x, (index + 0.5) * height, size, (leftward ? -1 : 1) * 0.2, true);
    layer.flecks(x, (index + 0.5) * height, 8, [0xffffff, 0xa98bff, 0x6a4de0], 220, 0);
    rubbedTo = x;
  }

  // Every other boss's arrival: for the 3.6 s the fight waits, a wash of the boss's colour comes over the whole screen and
  // its matter flies through it, with a sound of its own. The effect itself comes after the page has written.
  const CUES: Record<string, [number, number, number, OscillatorType, number, number][]> = {
    low: [[80, 40, 1.6, "sawtooth", 0, 0.12], [110, 60, 1.2, "triangle", 1.3, 0.1]],
    high: [[600, 1400, 1.2, "triangle", 0, 0.08], [900, 300, 1, "sine", 1.4, 0.07]],
    zap: [[1800, 120, 0.5, "sawtooth", 0, 0.08], [1400, 90, 0.5, "square", 0.9, 0.06], [200, 60, 1, "sawtooth", 1.6, 0.1]],
    bell: [[523, 523, 1.4, "sine", 0, 0.1], [784, 784, 1.4, "sine", 0.3, 0.08], [1046, 1046, 1.6, "sine", 0.9, 0.06]],
    rush: [[200, 1200, 1.8, "sawtooth", 0, 0.06], [1200, 200, 1.6, "sine", 1.8, 0.06]],
  };
  function scene(still: boolean) {
    const s = entry.scene;
    if (!s) return;
    const sheet = el("div", `ult-scene from-${s.from}${still ? " still" : ""}`);
    sheet.setAttribute("aria-hidden", "true");
    sheet.style.setProperty("--wash", s.wash);
    for (let i = 0; i < 14; i++) {
      const bit = document.createElement("i");
      bit.textContent = s.bits[i % s.bits.length]!;
      bit.style.setProperty("--x", 4 + ((i * 37) % 92) + "%");
      bit.style.setProperty("--s", 1.3 + ((i * 7) % 5) * 0.55 + "rem");
      bit.style.setProperty("--d", (i % 7) * 0.22 + "s");
      sheet.append(bit);
    }
    document.body.append(sheet);
    setTimeout(() => sheet.remove(), 3800);
    for (const [f, f2, d, type, t, v] of CUES[s.cue] ?? []) screen.tone(f, f2, d, type, t, v);
  }

  function say(first: string, second: string, third: string) {
    write(heading, first);
    write(name, second);
    write(note, third);
  }
  const hideCall = (after = 0) => tween(tl => {
    tl.to([title, dim], { autoAlpha: 0, duration: screen.still() ? 0.01 : 0.35 }, after);
  });

  // everything it put up comes down; the particles already in the air finish falling
  function finish(soft = false) {
    settle();
    sweeping = -1;
    whirling = 0;
    pose.alpha = 0;
    gsap.set([dim, title], { autoAlpha: 0 });
    if (tome) gsap.set(tome, { autoAlpha: 0 });
    for (const node of [title, dim, tome]) node?.remove();
    if (soft && grim?.el.isConnected) { grim.shut(); setTimeout(() => { if (!showing) grim.remove(); }, 1200); }
    else grim?.remove();
    unmark();
    unmove();
    wins?.remove();
    gauge?.remove();
    wins = gauge = null;
    pointer.set(null);
    stage.stop(soft);
    if (!soft) draining?.stop();
    if (!soft) { leaving?.stop(); turned.splice(0).forEach(v => v.stop()); }
    if (soft) { lava?.drain(); draining = lava; custom?.drain(); leaving = custom ?? leaving; } else { lava?.stop(); custom?.stop(); }
    custom = null;
    leaf = null;
    chapters = null;
    lava = null;
    showing = null;
    layer.sweeper(0, 0, 0, 0, false);
    layer.wipeAlpha(0);
  }
  /** Off the screen at once: nothing left moving. */
  function clear() {
    finish();
    meter.remove();
    sleep();
  }

  return {
    meter(fill, near) {
      if (!meter.isConnected) {
        const side = document.querySelector(".race-bar .rb-boss");
        side?.prepend(meter);
        percent = -1;
      }
      const now = Math.round(fill * 100);
      if (now !== percent) {
        percent = now;
        fillBar.style.transform = `scaleY(${now / 100})`;
        meter.setAttribute("aria-label", grim ? `The boss's book: ${now}% full` : `The boss's page: ${now}% ready`);
        meter.title = `${entry.name}: ${now}%`;
      }
      meter.classList.toggle("near", near);
    },

    call(again = 0) {
      meter.classList.remove("near");
      document.body.append(dim, title);
      if (tome) document.body.append(tome);
      layer = screen.layer();
      layer.theme({ name: entry.name, lines: entry.lines, ink: entry.ink, glow: entry.glow }, screen.bossSvg);
      const still = screen.still();
      layer.begin(still);
      written.fill(0);
      shown.fill(0);
      say((grim ? "The Book Is Opening" : "The Boss Is Using the Page") + ["", " Again", " Once More"][Math.min(2, again)], entry.name + (again ? " " + "I".repeat(Math.min(2, again) + 1) : ""), grim ? "Finish 3 Words to Slam It Shut" : "Finish 3 Words to Tear It Out");
      const from = middle(document.querySelector(".race-bar .rb-boss-face"), innerWidth * 0.8, 90), to = home();
      Object.assign(pose, still ? { ...to, turn: 0, curl: 0, alpha: 1 } : { x: from.x, y: from.y, scale: to.scale * 0.15, turn: 1.4, curl: 1, alpha: 1 });
      if (grim) {
        pose.alpha = 0;                                     // no loose page: the particles still come from where it is
        const s = shelf(true);
        document.body.append(grim.el);
        grim.open();
        grim.from(from.x, from.y);
        grim.place(s.x, s.y, s.scale);
        Object.assign(pose, { x: s.x, y: s.y, scale: s.scale });
      }
      if (tome) {
        tome.style.left = to.x + "px";
        tome.style.top = to.y + "px";
        clasps(1);
      }
      tween(tl => {
        tl.to(dim, { autoAlpha: 1, duration: still ? 0.01 : 0.45 }, 0);
        tl.fromTo(title, still ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 2, rotation: -5 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: still ? 0.01 : 0.35, ease: "power4.in" }, 0.1);
        if (tome) tl.fromTo(tome, still ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 0.15, rotation: 30 }, { autoAlpha: 1, scale: 1.25, rotation: 0, duration: still ? 0.01 : 1, ease: "back.out(1.5)" }, 0.1);
        if (!still && !grim) {
          tl.to(pose, { x: to.x, y: to.y, scale: to.scale, turn: -0.04, duration: 1.1, ease: "power3.out" }, 0.1);
          tl.to(pose, { curl: 0.22, duration: 1.4, ease: "power2.out" }, 0.1);
          // while it writes, the page breathes and strains harder
          tl.to(pose, { curl: 0.6, turn: 0.03, scale: to.scale * 1.06, duration: 6.5, ease: "power2.in" }, 2.3);
        }
      });
      if (entry.kind !== "magma" && entry.kind !== "codex" && !CUSTOM_VIEWS[entry.kind]) scene(still);
      if (tome || grim) whirling = 2;
      screen.tone(220, 110, 0.7, "sawtooth", 0, 0.1);
      screen.tone(440, 880, 0.6, "triangle", 0.25, 0.07);
    },

    write(line, done) {
      if (written[line] === 0 && done > 0) screen.tone(300 + line * 90, 520 + line * 90, 0.35, "triangle", 0, 0.05);
      written[line] = done;
      wake();
    },

    tear(line, left) {
      layer.tear(line);
      written[LINES - 1 - line] = shown[LINES - 1 - line]!;
      write(note, grim ? (left ? `Chapters Ripped Out. ${left} More ${left === 1 ? "Word" : "Words"} to Shut It` : "The Book Is Shut")
        : left ? `${left} More ${left === 1 ? "Word" : "Words"} to Tear It Out` : "Page Torn Out");
      grim?.rip(line, left);
      screen.tone(900, 220, 0.18, "square", 0, 0.05);
      wake();
    },

    stopped() {
      say(grim ? "The Book Is Shut" : "Page Torn Out", entry.name, "The Boss Loses 4 Letters");
      setTimeout(() => grim?.shut(), 700);
      settle();
      gsap.set([dim, title], { autoAlpha: 1, scale: 1, rotation: 0 });      // (torn fast, they may not have arrived yet)
      const still = screen.still();
      tween(tl => {
        if (grim) tl.set(pose, { alpha: 0 }, 0.01);
        else if (!still) tl.to(pose, { alpha: 0, curl: 1.4, y: pose.y + 130, turn: 0.6, duration: 0.9, ease: "power2.in" }, 0);
        else tl.set(pose, { alpha: 0 }, 0.01);
        tl.to([title, dim], { autoAlpha: 0, duration: 0.35 }, 1.5);
        if (tome) tl.to(tome, { autoAlpha: 0, scale: 0.2, duration: still ? 0.01 : 0.5 }, 0.3);
      });
      screen.tone(523, 1046, 0.5, "triangle", 0, 0.1);
      screen.tone(659, 1318, 0.5, "triangle", 0.12, 0.08);
    },

    land(effect, harder = 0) {
      settle();
      stage.start(!CUSTOM_VIEWS[entry.kind]);
      const still = screen.still();
      if (entry.kind === "magma") lava = createMagmaView(host, still, screen.look?.());
      custom = CUSTOM_VIEWS[entry.kind]?.make(host, still, id => effect.click?.(id), screen.tone, screen.shake) ?? null;
      layer.burst();
      // each time it comes harder, it lands harder: more of a burst, a deeper sound, a shake
      for (let i = 0; i < harder && !still; i++) layer.burst();
      if (harder && !still) screen.shake?.(5 + harder * 4, 320 + harder * 120);
      if (harder) screen.tone(70, 25, 1.1, "sawtooth", 0.05, 0.12 + harder * 0.02);
      tween(tl => {
        tl.set(pose, { alpha: 0 }, still ? 0.01 : 0.12);
        if (tome) tl.to(tome, { scale: 0.8, duration: still ? 0.01 : 0.6, ease: "back.out(2)" }, 0);
      });
      hideCall(0.9);
      screen.tone(110, 30, 0.9, "sawtooth", 0, 0.14);
      screen.tone(1500, 200, 0.4, "square", 0.05, 0.04);
      if (entry.kind === "horizon" && !still) {
        sweeping = 0;
        row = -1;
      }
      if (grim) {
        const s = shelf(false);
        grim.place(s.x, s.y, s.scale);
      }
      if (entry.kind === "avalanche") for (const p of squares(effect.marks()[0]?.cells ?? [])) layer.flecks(p.x, p.y, 8, [0xffffff, 0xbfe9ff, 0x7fd4ff], 150, 240);
      if (tome) {
        whirling = 3;
        clasps(effect.left());
      }
      wake();
    },

    draw(effect) {
      showing = effect;
      mark(effect);
      move(effect);
      windows(effect);
      gauges(effect);
      if (coarse) effect.touch?.(true);
      pointer.set(coarse ? null : effect.pointer);
      stage.tick(effect);
      lava?.tick(effect);
      // the book turns to another boss's page: the last one's drawing fades, the next one's starts
      const open = effect.page?.();
      if (effect.page && (open?.kind ?? null) !== leaf) {
        leaf = open?.kind ?? null;
        custom?.drain();
        if (custom) turned.push(custom);                    // (so leaving the fight clears it at once)
        custom = open ? CUSTOM_VIEWS[open.kind]?.make(host, screen.still(), id => open.effect.click?.(id), screen.tone, screen.shake) ?? null : null;
        if (open && grim) {
          const chapter = Object.values(ULTIMATES).find(u => u.kind === open.kind);
          grim.chapter(open.n, open.of, chapter?.icon ?? entry.icon, chapter?.name ?? "");
          chapters = open;
        } else if (grim && chapters) grim.chapter(chapters.n, chapters.of, "", "");
        screen.tone(open ? 440 : 880, open ? 880 : 330, 0.5, "triangle", 0, 0.08);
      }
      custom?.tick(open ? open.effect : effect);
      if (tome) clasps(effect.left());
    },

    happened(h: Happening) {
      const letters = host.solution();
      h.cells.forEach(([r, c]) => {
        const [p] = squares([[r, c]]);
        if (!p) return;
        const own = [0xffffff, parseInt(entry.glow.slice(1), 16), parseInt(entry.ink.slice(1), 16)];
        // what falls on the square: lightning in a jagged line, rock in a streak, both from the top of the screen
        if (h.type === "took" && (entry.kind === "thunder" || entry.kind === "eruption" || entry.kind === "magma")) {
          for (let i = 1; i <= 8; i++) layer.flecks(p.x + (entry.kind === "thunder" && i < 8 ? (i % 2 ? 16 : -16) : 0), p.y * i / 8, 3, own, 40, 0);
        }
        if (h.type === "broke") layer.flecks(p.x, p.y, 18, entry.kind === "revelation" ? [0xfff0b8, 0xffd964, 0xffffff] : own, 260, 600);
        else {
          layer.flecks(p.x, p.y, 12, entry.kind === "horizon" ? [0xffffff, 0xa98bff, 0xffe27a] : own, 130, h.type === "took" ? -80 : 80);
          // only a finished word's letters are known to be the right ones: anywhere else, showing one would give it away
          if (h.type === "took" && entry.kind === "horizon") layer.letter(p.x, p.y, letters[r]![c]!, 0xc9b6ff);
        }
      });
      stage.event(h, h.cells);
      lava?.hit(h, (x, y, kind) => {
        if (kind === "boom") {
          layer.flecks(x, y, 34, [0xfff6c8, 0xffb347, 0xff5a14, 0xff3d00], 380, -60);
          layer.flecks(x, y, 14, [0x3a1208, 0x6f6a66], 200, 300);
          screen.shake?.(6, 260);
          screen.tone(90, 35, 0.5, "sawtooth", 0, 0.1);
        } else {
          layer.flecks(x, y, 16, [0xffffff, 0xbfe9ff, 0x7fd4ff], 160, -120);
          screen.tone(1400, 500, 0.4, "sine", 0, 0.05);
        }
      });
      if (tome && h.type === "broke") whirling = 1;
      screen.tone(h.type === "took" ? 520 : 660, h.type === "took" ? 90 : 1320, 0.3, h.type === "took" ? "sine" : "triangle", 0, 0.07);
      wake();
    },

    end() {
      finish(true);
      wake();
    },

    hide: clear,
  };
}
