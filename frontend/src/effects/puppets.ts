// The moving parts of the drawn bosses and heroes (arms, eyes, sparks: the .bz-* parts) and the dots running along the
// island's road. The browser can't hand parts of an SVG to the graphics chip, so each one left running lays out and
// repaints its picture on every frame of the screen. They drift a few pixels over seconds, so here their CSS animations
// are held still and moved along together by the shared clock, and only in pictures that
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

// They are the first thing to slow down: while the page is missing frames they move on every second, third... one, and
// try again after a while. (Every move repaints the pictures, and at 30 a second a slow drift looks the same.)
let every = 1, turn = 0, held = 0, checkAt = 0, easeAt = 0;
function step(now: number, gap: number): boolean {
  if (now >= checkAt) {
    checkAt = now + 400;
    if (U.frames.lag > 0.08) { every = Math.min(4, every + 1); easeAt = now + 20000; }
    else if (every > 1 && now > easeAt) { every--; easeAt = now + 5000; }
  }
  held += gap || 16;
  if (++turn % every) return true;
    if (stale) gather();
  const by = Math.min(held, 100), resting = new Map<Element, boolean>(), going: Part[] = [];
  const cover = U.frames.cover;                  // (behind a full-screen scene they wait)
  let waiting = 0;
  held = 0;
  // (asked about first and moved after: asking about one after moving another makes the browser work out styles again)
  for (const part of parts) {
    let rests = resting.get(part.art);
    if (rests === undefined) resting.set(part.art, rests = inView.get(part.art) === false || !!part.art.closest(".frozen"));
    // (a part whose animation was taken off is "idle": moving it would bring the animation back)
    if (rests || (cover && !cover.contains(part.art))) waiting++;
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
    if (!stop) stop = U.frames.add(step, U.TOP, 3, "puppets");
  });
}
