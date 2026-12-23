// The moving parts of the drawn bosses and heroes (arms, eyes, sparks: the .bz-* parts) and the dots running along the
// island's road. The browser can't hand parts of an SVG to the graphics chip, so each one left running lays out and
// repaints its picture on every frame of the screen. They drift a few pixels over seconds, so here their CSS animations
// are held still and moved along together twenty times a second (fifteen on a touch screen), and only in pictures that
// can be seen. Without this script the CSS plays by itself.

const PART = /^(bz-(float|blink|sway|bit|glow|spin|swirl|glitch|rain)|ws-flow)$/;
const ART = ".boss-art, .hero-art, .ws-road";

type Part = { move: CSSAnimation; art: Element; at: number };
let parts: Part[] = [], stale = false, stop: (() => void) | null = null;
const inView = new WeakMap<Element, boolean>();
let sight: IntersectionObserver | null = null;

function gather(): void {
  stale = false;
  parts = [];
  for (const move of document.getAnimations()) {
    if (!("animationName" in move) || !PART.test((move as CSSAnimation).animationName) || move.playState !== "paused") continue;
    const target = (move.effect as KeyframeEffect | null)?.target, art = target?.closest(ART);
    if (!target || !art || target === art) continue;
    parts.push({ move: move as CSSAnimation, art, at: Number(move.currentTime ?? 0) });
    if (sight && !inView.has(art)) { inView.set(art, true); sight.observe(art); }
  }
}

// On a touch screen they move with every second beat of the 30-a-second jobs, so they never wake the page on their own.
let odd = false, held = 0;
function step(_now: number, gap: number): boolean {
  if (U.touch()) { odd = !odd; held += gap || 33; if (odd) return true; } else held = gap || 50;
  if (stale) gather();
  const by = Math.min(held, 100), resting = new Map<Element, boolean>(), going: Part[] = [];
  let waiting = 0;
  held = 0;
  // (asked about first and moved after: asking about one after moving another makes the browser work out styles again)
  for (const part of parts) {
    let rests = resting.get(part.art);
    if (rests === undefined) resting.set(part.art, rests = inView.get(part.art) === false || !!part.art.closest(".frozen"));
    // (a part whose animation was taken off is "idle": moving it would bring the animation back)
    if (rests) waiting++;
    else if (part.move.playState === "paused") going.push(part);
  }
  for (const part of going) part.move.currentTime = part.at += by;
  if (!waiting && !going.length) { parts = []; stop = null; return false; }
  return true;
}

export function startPuppets(): void {
  if (typeof document.getAnimations !== "function" || typeof CSSAnimation === "undefined") return;
  document.documentElement.classList.add("puppets");
  if (typeof IntersectionObserver === "function") sight = new IntersectionObserver(list => { for (const e of list) inView.set(e.target, e.isIntersecting); });
  document.addEventListener("animationstart", e => {
    if (!PART.test(e.animationName)) return;
    stale = true;
    if (!stop) stop = U.frames.add(step, U.touch() ? 30 : 20, 3, "puppets");
  });
}
