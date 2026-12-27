// The stage an ultimate plays on while it lasts: the whole screen takes on the boss's weather (snow blowing across,
// rain and lightning, a tornado's spiral, sand, a black hole drawing stars in...), the edges glow and breathe with how
// much of the page still stands, and every time something happens to the board it is shouted across the screen with a
// shockwave, a flash and a shake. Everything moves by transform and opacity only, and what isn't playing doesn't animate.
import type { Effect, Happening } from "./effects";
import { flashNow } from "./flash";
import type { Entry, Kind } from "./list";
import type { Square } from "./host";

type Motion = "fall" | "rise" | "side" | "spiral" | "twinkle" | "pulse";

interface Look {
  /** What fills the air, and how: dots are drawn (a colour), others are glyphs. */
  motion: Motion;
  dots?: string[];
  bits?: string[];
  count: number;
  /** Seconds one bit takes to cross. */
  speed: number;
  /** The colour at the screen's edge, and how strong. */
  edge: string;
  /** A second layer: a large soft shape behind it all. */
  glow?: string;
  /** What is shouted across the screen when it happens. */
  took?: string;
  broke?: string;
  gave?: string;
  /** How hard the screen shakes when it takes something, in pixels. */
  shake: number;
  /** Lightning-style flashes now and then. */
  flicker?: boolean;
}

const LOOKS: Record<Kind, Look> = {
  avalanche: { motion: "side", dots: ["#fff", "#e6f6ff", "#bfe4ff"], count: 34, speed: 2.6, edge: "rgba(190,230,255,.55)", glow: "radial-gradient(ellipse at 100% 40%, rgba(255,255,255,.45), transparent 60%)", took: "Buried", broke: "Dug Out", shake: 5 },
  thunder: { motion: "fall", dots: ["#cfe3ff", "#9fc0ff"], count: 40, speed: 0.9, edge: "rgba(255,228,92,.45)", took: "Struck", broke: "Grounded", shake: 8, flicker: true },
  tornado: { motion: "spiral", bits: ["🍃", "🍂", "📄", "💨"], count: 22, speed: 3.2, edge: "rgba(200,225,230,.5)", took: "Swept Up", gave: "Dropped", broke: "Torn Apart", shake: 4 },
  sandglass: { motion: "fall", dots: ["#e7bd6a", "#d29f45", "#f3d99a"], count: 36, speed: 3.4, edge: "rgba(231,189,106,.55)", glow: "radial-gradient(circle at 50% 50%, rgba(255,214,120,.22), transparent 55%)", took: "Buried", shake: 5 },
  bigtop: { motion: "twinkle", bits: ["✦", "🎈", "🎪", "✨"], count: 20, speed: 1.6, edge: "rgba(255,143,176,.5)", took: "Swapped", gave: "Home Again", shake: 4 },
  crash: { motion: "fall", bits: ["0", "1", "▮", "◆"], count: 34, speed: 2.2, edge: "rgba(77,252,255,.5)", took: "Deleted", gave: "Online", shake: 6, flicker: true },
  overdue: { motion: "pulse", bits: ["🤫", "📚", "💀", "📜"], count: 12, speed: 2.4, edge: "rgba(201,166,255,.5)", took: "Overdue", broke: "Silence", shake: 7 },
  belt: { motion: "side", bits: ["⚙️", "🔩", "✦"], count: 18, speed: 2.8, edge: "rgba(255,176,46,.5)", took: "Corrected", gave: "Reset", shake: 5 },
  magma: { motion: "rise", dots: ["#ff7a2b", "#ffb347", "#ff3d00"], count: 34, speed: 3, edge: "rgba(255,90,20,.55)", took: "Burned", broke: "Cooled", shake: 7 },
  solar: { motion: "twinkle", bits: ["✦", "✧", "·"], count: 22, speed: 1.4, edge: "rgba(120,90,230,.55)", shake: 8 },
  armada: { motion: "rise", dots: ["#ff7a2b", "#ffd23f", "#ff3d00"], count: 28, speed: 3, edge: "rgba(255,70,20,.55)", shake: 7 },
  tempest: { motion: "fall", dots: ["#cfe4ff", "#8fb4e8", "#ffffff"], count: 30, speed: 3.4, edge: "rgba(130,176,255,.5)", shake: 8 },
  iceage: { motion: "side", dots: ["#ffffff", "#dff4ff", "#bfe4ff"], count: 30, speed: 3.2, edge: "rgba(190,230,255,.6)", shake: 7 },
  titan: { motion: "rise", dots: ["#ffb347", "#ff6a1a", "#6f6a66"], count: 30, speed: 2.6, edge: "rgba(255,110,40,.55)", shake: 9 },
  nutstorm: { motion: "fall", dots: ["#c9853c", "#8a5a2c", "#e0a25c"], count: 30, speed: 2.4, edge: "rgba(160,100,40,.55)", shake: 9 },
  tomb: { motion: "rise", dots: ["#ffe08a", "#d29f45", "#b98a3a"], count: 30, speed: 3, edge: "rgba(210,160,60,.55)", shake: 7 },
  factory: { motion: "fall", dots: ["#ffb02e", "#8b9aa8", "#e8452f"], count: 26, speed: 2.2, edge: "rgba(232,69,47,.5)", shake: 10 },
  chapter: { motion: "fall", dots: ["#f2e6c8", "#c9a6ff", "#6b4b8a"], count: 26, speed: 3.4, edge: "rgba(120,70,180,.55)", shake: 7 },
  fleet: { motion: "rise", dots: ["#d8fbff", "#4fe3d0", "#2a86a8"], count: 26, speed: 3.2, edge: "rgba(40,190,200,.5)", shake: 9 },
  ride: { motion: "side", dots: ["#ffd68c", "#c98a3e", "#8a5a2c"], count: 34, speed: 2.2, edge: "rgba(180,110,40,.55)", shake: 10 },
  circus: { motion: "fall", dots: ["#ff6a7a", "#ffcf3f", "#6ab8ff", "#8be08b"], count: 40, speed: 3, edge: "rgba(200,40,70,.5)", shake: 9 },
  syscrash: { motion: "twinkle", dots: ["#4dfcff", "#ff28be", "#ffffff"], count: 30, speed: 1.2, edge: "rgba(77,252,255,.45)", shake: 9 },
  panic: { motion: "side", dots: ["#ff4dd2", "#6ab8ff", "#ffffff"], count: 34, speed: 1.1, edge: "rgba(255,77,210,.5)", shake: 9 },
  codex: { motion: "spiral", dots: ["#ffe08a", "#ffffff", "#c9a6ff"], count: 28, speed: 4, edge: "rgba(255,214,110,.5)", shake: 8 },
  fortress: { motion: "side", dots: ["#e8f4ff", "#9fc2d8", "#ffb347"], count: 26, speed: 2.2, edge: "rgba(110,170,210,.5)", shake: 7 },
  eruption: { motion: "rise", dots: ["#ff7a2b", "#ffb347"], count: 26, speed: 3, edge: "rgba(255,90,20,.5)", took: "Burned", shake: 6 },
  horizon: { motion: "spiral", dots: ["#fff", "#c9b6ff", "#ffe27a"], count: 34, speed: 5, edge: "rgba(120,80,220,.6)", glow: "radial-gradient(circle at 50% 50%, rgba(0,0,0,.65), transparent 38%)", took: "Dragged In", gave: "Returned", shake: 5 },
  revelation: { motion: "fall", bits: ["🪶", "✦", "✧"], count: 22, speed: 3.4, edge: "rgba(255,224,138,.6)", glow: "linear-gradient(180deg, rgba(255,240,180,.4), transparent 55%)", took: "Judged", broke: "Turned Aside", shake: 9 },
  stampede: { motion: "side", bits: ["🍂", "🌰", "🍃", "💨"], count: 22, speed: 1.8, edge: "rgba(224,162,92,.55)", took: "Kicked Off", gave: "Returned", broke: "Scared Off", shake: 6 },
  deep: { motion: "rise", dots: ["rgba(190,250,255,.9)", "rgba(120,230,235,.8)"], count: 36, speed: 4, edge: "rgba(8,58,78,.7)", glow: "linear-gradient(0deg, rgba(8,58,78,.5), transparent 70%)", took: "Out of Air", shake: 9 },
  swallow: { motion: "pulse", dots: ["#ffab5e", "#c08f3e"], count: 16, speed: 2, edge: "rgba(120,50,20,.7)", took: "Digested", gave: "Spat Out", shake: 7 },
  cavein: { motion: "fall", dots: ["#6f6a66", "#ff7a2b", "#ffb347"], count: 30, speed: 1.4, edge: "rgba(255,110,40,.5)", took: "Melted", broke: "Cooled", shake: 9 },
  fork: { motion: "twinkle", bits: ["▮", "⚡", "▯", "█"], count: 22, speed: 1.2, edge: "rgba(255,77,210,.55)", took: "Overwritten", broke: "Closed", shake: 5, flicker: true },
};

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

export interface StageScreen {
  still(): boolean;
  shake?(amount: number, ms: number): void;
  tone(f: number, f2: number, d: number, type: OscillatorType, t?: number, v?: number): void;
}

export function createStage(screen: StageScreen, entry: Entry, cell: (r: number, c: number) => Element | null) {
  const look = LOOKS[entry.kind];
  let root: HTMLElement | null = null;
  const leaving = new Set<HTMLElement>();
  let shoutAt = 0, shakeAt = 0, rings = 0, flickerTimer: ReturnType<typeof setTimeout> | null = null;

  function fill(still: boolean) {
    const air = el("div", "ult-air");
    root!.append(air);
    if (still) return;
    for (let i = 0; i < Math.round(look.count * 1.8); i++) {
      const bit = el("i", "ult-bit2 m-" + look.motion);
      const rand = ((i * 7919) % 100) / 100;                 // a steady spread, the same every time
      bit.style.setProperty("--x", ((i * 37 + 11) % 100) + "%");
      bit.style.setProperty("--y", ((i * 53 + 7) % 100) + "%");
      bit.style.setProperty("--d", (-(i % 11) * look.speed / 11).toFixed(2) + "s");
      bit.style.setProperty("--t", (look.speed * (0.8 + rand * 0.6)).toFixed(2) + "s");
      bit.style.setProperty("--a", Math.round((i / (look.count * 1.8)) * 360) + "deg");
      bit.style.setProperty("--r", 12 + Math.round(rand * 38) + "vmin");
      bit.style.setProperty("--s", (0.5 + rand * 1.2).toFixed(2));
      if (look.dots) {
        bit.classList.add("dot");
        bit.style.background = look.dots[i % look.dots.length]!;
      } else {
        bit.textContent = look.bits![i % look.bits!.length]!;
      }
      air.append(bit);
    }
  }

  // lightning-style flashes at odd moments
  function flicker() {
    if (!root || !look.flicker) return;
    flickerTimer = setTimeout(flicker, 1600 + Math.random() * 2600);
    if (!flashNow(0.75)) return;
    const flash = el("div", "ult-flash");
    flash.style.setProperty("--c", entry.glow);
    root.append(flash);
    setTimeout(() => flash.remove(), 420);
  }

  return {
    /** The effect has landed: the screen takes on its weather. */
    /** bits: false when the effect draws its own weather (a page full of extra moving pieces costs frames). */
    start(bits = true) {
      this.stop();
      const still = screen.still();
      root = el("div", "ult-stage" + (still ? " still" : ""));
      root.setAttribute("aria-hidden", "true");
      root.style.setProperty("--edge", look.edge);
      root.style.setProperty("--glow", entry.glow);
      if (look.glow) {
        const g = el("div", "ult-big");
        g.style.background = look.glow;
        root.append(g);
      }
      root.append(el("div", "ult-edge"));
      if (bits) fill(still);
      document.body.append(root);
      if (!still && look.flicker) flickerTimer = setTimeout(flicker, 900);
    },

    /** Each frame the effect is drawn: how much of it still stands sets how heavily the edges glow. */
    tick(effect: Effect) {
      if (!root) return;
      const left = Math.max(0, Math.min(1, effect.left()));
      const want = (0.35 + 0.65 * left).toFixed(2);
      if (root.style.getPropertyValue("--ult-left") !== want) root.style.setProperty("--ult-left", want);
    },

    /** Something happened to the board: said across the screen, with a ring where it happened. */
    event(h: Happening, squares: Square[]) {
      if (!root) return;
      const still = screen.still();
      const text = h.type === "took" ? look.took : h.type === "broke" ? look.broke ?? look.gave : look.gave ?? look.broke;
      const now = performance.now();
      if (text && now - shoutAt > 1400 && !still) {
        shoutAt = now;
        const shout = el("div", "ult-shout t-" + h.type);
        shout.textContent = text;
        shout.style.setProperty("--c", entry.glow);
        shout.style.setProperty("--ink", entry.ink);
        root.append(shout);
        setTimeout(() => shout.remove(), 1300);
        if (flashNow(0.75)) {
          const flash = el("div", "ult-flash soft");
          flash.style.setProperty("--c", h.type === "took" ? entry.glow : "#ffffff");
          root.append(flash);
          setTimeout(() => flash.remove(), 380);
        }
      }
      if (h.type === "took" && !still && now - shakeAt > 700) {
        shakeAt = now;
        screen.shake?.(look.shake, 260);
      }
      if (still) return;
      for (const [r, c] of squares.slice(0, 4)) {
        if (rings > 10) break;
        const target = cell(r, c)?.getBoundingClientRect();
        if (!target) continue;
        const ring = el("div", "ult-ring t-" + h.type);
        ring.style.setProperty("--c", h.type === "took" ? entry.glow : "#ffffff");
        ring.style.left = target.left + target.width / 2 + "px";
        ring.style.top = target.top + target.height / 2 + "px";
        root.append(ring);
        rings++;
        setTimeout(() => { ring.remove(); rings--; }, 800);
      }
    },

    /** soft: it ends of itself, so the weather thins out instead of vanishing. */
    stop(soft = false) {
      if (flickerTimer) clearTimeout(flickerTimer);
      flickerTimer = null;
      if (!soft) for (const old of leaving) old.remove();
      if (soft && root && !screen.still()) {
        const going = root;
        leaving.add(going);
        going.classList.add("out");
        setTimeout(() => { going.remove(); leaving.delete(going); }, 2600);
      } else root?.remove();
      root = null;
      rings = 0;
    },
  };
}

export const STAGE_CSS = `
.ult-stage { position: fixed; inset: 0; z-index: 612; pointer-events: none; overflow: hidden; --ult-left: 1; animation: ult-stage-in .8s ease-out both; }
@keyframes ult-stage-in { from { opacity: 0; } }
.ult-edge { position: absolute; inset: 0; opacity: var(--ult-left); box-shadow: inset 0 0 14vmin 3vmin var(--edge), inset 0 0 40vmin rgba(0,0,0,.25); animation: ult-breathe 2.4s ease-in-out infinite alternate; }
@keyframes ult-breathe { from { opacity: calc(var(--ult-left) * .65); } to { opacity: var(--ult-left); } }
.ult-big { position: absolute; inset: -10%; opacity: calc(.4 + var(--ult-left) * .5); animation: ult-big 6s ease-in-out infinite alternate; }
@keyframes ult-big { from { transform: scale(1); } to { transform: scale(1.12); } }
.ult-air { position: absolute; inset: 0; }
.ult-stage.out { animation: ult-stage-out 2.4s ease-in forwards; }
@keyframes ult-stage-out { from { opacity: 1; } to { opacity: 0; } }
.ult-bit2 { position: absolute; left: var(--x); top: var(--y); font-style: normal; font-size: calc(2rem * var(--s)); line-height: 1; color: #fff; text-shadow: 0 2px 0 rgba(30, 10, 10, .45); opacity: 0; will-change: transform, opacity; animation-duration: var(--t); animation-delay: var(--d); animation-iteration-count: infinite; animation-timing-function: linear; }
.ult-bit2.dot { width: calc(1.2vmin * var(--s) + 3px); height: calc(1.2vmin * var(--s) + 3px); border-radius: 50%; border: 1.5px solid rgba(40, 12, 6, .6); }
.ult-bit2.m-fall { top: -6%; animation-name: ult-m-fall; }
.ult-bit2.m-rise { top: 104%; animation-name: ult-m-rise; }
.ult-bit2.m-side { left: -6%; animation-name: ult-m-side; }
.ult-bit2.m-spiral { left: 50%; top: 50%; animation-name: ult-m-spiral; }
.ult-bit2.m-twinkle { animation-name: ult-m-twinkle; }
.ult-bit2.m-pulse { animation-name: ult-m-pulse; }
@keyframes ult-m-fall { 0% { opacity: 0; transform: translate(0, 0) rotate(0); } 10% { opacity: .9; } 90% { opacity: .9; } 100% { opacity: 0; transform: translate(4vw, 112vh) rotate(200deg); } }
@keyframes ult-m-rise { 0% { opacity: 0; transform: translate(0, 0); } 10% { opacity: .9; } 90% { opacity: .8; } 100% { opacity: 0; transform: translate(-3vw, -112vh) rotate(-120deg); } }
@keyframes ult-m-side { 0% { opacity: 0; transform: translate(0, 0); } 10% { opacity: .9; } 90% { opacity: .9; } 100% { opacity: 0; transform: translate(112vw, 9vh) rotate(160deg); } }
@keyframes ult-m-spiral { 0% { opacity: 0; transform: rotate(var(--a)) translateX(var(--r)); } 12% { opacity: .95; } 100% { opacity: 0; transform: rotate(calc(var(--a) + 420deg)) translateX(calc(var(--r) * .08)) scale(.3); } }
@keyframes ult-m-twinkle { 0%, 100% { opacity: 0; transform: scale(.4); } 50% { opacity: .95; transform: scale(1.3) rotate(25deg); } }
@keyframes ult-m-pulse { 0%, 100% { opacity: 0; transform: scale(.6); } 45% { opacity: .75; transform: scale(1.5); } }
.ult-flash { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 30%, var(--c), transparent 70%); mix-blend-mode: screen; opacity: 0; animation: ult-flash .42s ease-out; }
.ult-flash.soft { animation-duration: .38s; }
@keyframes ult-flash { 0% { opacity: .0; } 12% { opacity: .75; } 100% { opacity: 0; } }
.ult-shout { position: absolute; left: 50%; top: 34%; translate: -50% -50%; font: 900 clamp(2.4rem, 8vw, 6rem)/1 var(--font-display, var(--font-body)); letter-spacing: .04em; text-transform: uppercase; color: #fff; -webkit-text-stroke: .05em var(--ink); paint-order: stroke fill; text-shadow: 0 0 .5em var(--c), 0 .06em 0 var(--ink); white-space: nowrap; animation: ult-shout 1.3s cubic-bezier(.2,1.4,.4,1) both; }
.ult-shout.t-gave, .ult-shout.t-broke { color: #fffbe6; }
@keyframes ult-shout { 0% { opacity: 0; transform: scale(2.6) rotate(-6deg); } 14% { opacity: 1; transform: scale(1) rotate(-2deg); } 70% { opacity: 1; transform: scale(1.04) rotate(-2deg); } 100% { opacity: 0; transform: scale(1.2) translateY(-4vh) rotate(-2deg); } }
.ult-ring { position: fixed; width: 12vmin; height: 12vmin; margin: -6vmin 0 0 -6vmin; border-radius: 50%; border: .6vmin solid var(--c); box-shadow: 0 0 2vmin var(--c), inset 0 0 2vmin var(--c); opacity: 0; animation: ult-ring .75s ease-out; }
@keyframes ult-ring { 0% { opacity: .95; transform: scale(.15); } 100% { opacity: 0; transform: scale(2.4); } }
@media (max-width: 760px) { .ult-shout { top: 28%; font-size: 2.4rem; } }
@media (prefers-reduced-motion: reduce) { .ult-edge, .ult-big { animation: none; } }
`;
