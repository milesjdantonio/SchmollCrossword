// Plays a press on a reward picture (Cosmetics.burst): what each one does is in presses.ts.
//   press.play(el, light)   el is the picture (.pi or .bn); light gives drawn icons their shading (cosmetics.ts)
//   iconModels.svg(key)     a redrawn icon with its idle act, or null where the drawn one is used
import { actOf, compile, type Part } from "./icon-acts";
import { MODELS } from "./models";
import { BANNER_PRESSES, BOSS_HITS, ICON_PRESSES, IDLE, MATE_SAY, mateBits, type Beat, type Bits, type Say, type Sway } from "./presses";

const AGAIN = 220;                                       // presses closer together than this count as one (ms)
const partsOf = (key: string): Part[] => MODELS[key] ?? Glyph.shapes(key);
const addStyle = (css: string) => { const sheet = document.createElement("style"); sheet.textContent = css; document.head.appendChild(sheet); };

const idle = new Map<string, string>();
function svg(key: string): string | null {
  if (!Object.hasOwn(MODELS, key)) return null;
  if (!idle.has(key)) {
    const made = compile(key, IDLE[key]?.() ?? actOf(key)!, MODELS[key]);
    addStyle(made.css);
    idle.set(key, made.svg);
  }
  return idle.get(key)!;
}
export const iconModels = { svg };

const acts = new Map<string, string>();
function actSvg(key: string, light: (plain: string) => string): string {
  if (!acts.has(key)) {
    const made = compile(key, ICON_PRESSES[key].act!(), partsOf(key), null, true);
    addStyle(made.css);
    acts.set(key, light(made.svg));
  }
  return acts.get(key)!;
}

// ---- what's playing on each picture ----
interface Run { at: number; timers: number[]; end(): void }
const runs = new WeakMap<Element, Run>();
/** Starts a press on a picture (ending one already playing), or returns null when it's too soon after the last. */
function begin(el: HTMLElement, ms: number, end: () => void): Run | null {
  const last = runs.get(el), now = performance.now();
  if (last) {
    if (now - last.at < AGAIN) return null;
    last.end();
  }
  const run: Run = { at: now, timers: [], end() { run.timers.forEach(clearTimeout); runs.delete(el); el.classList.remove("ult"); end(); } };
  runs.set(el, run);
  el.classList.add("ult");
  run.timers.push(window.setTimeout(run.end, ms + 150));                 // (a little over, for a picture that started late)
  return run;
}

const TAKES: Record<string, number> = { click: 5, select: 5, switch: 4, toggle: 4, tick: 3, back: 4, pluck: 2, confirm: 4, maximize: 4, minimize: 4, error: 4, open: 4, drop: 4, glass: 5, scroll: 4, bong: 1 };
const sound = ([set, rate = 1, v = 0.3]: Say) => Sound.sample(`ui/${set}${1 + Math.floor(Math.random() * TAKES[set])}`, { v, rate: rate * (0.98 + Math.random() * 0.04) });

/** Pieces thrown from x, y on the page; unit is how big one step of the picture's grid is there. */
function throwBits(x: number, y: number, unit: number, o: Bits) {
  const size = Math.max(unit, 2.4) * (o.shape === "glint" ? 0.42 : 1), reach = Math.max(unit, 3) ** 0.85 * 1.25;             // (a small picture still throws them clear of itself; a glint's flash is far wider than the speck it comes from)
  const by = (r: [number, number], k: number): [number, number] => [r[0] * k, r[1] * k];
  FX.burst({ ...o, x, y, size: by(o.size ?? [1.4, 2.6], size), speed: by(o.speed ?? [30, 60], reach), gravity: (o.gravity ?? 80) * reach, jitter: (o.jitter ?? 0) * unit, life: o.life ?? [0.6, 1.1], drag: o.drag ?? 1.4 });
}
function playBeats(el: HTMLElement, run: Run, beats: Beat[], ms: number, place: () => { left: number; top: number; x: number; y: number; unit: number }, clock?: Animation) {
  // the picture's own animation keeps time: a busy browser can start it well after it's asked to
  if (clock?.pending) { clock.ready.then(() => { if (runs.get(el) === run) playBeats(el, run, beats, ms, place); }, () => {}); return; }
  for (const beat of beats) run.timers.push(window.setTimeout(() => {
    if (!el.isConnected) return;
    if (beat.say) sound(beat.say);
    if (!beat.bits && !beat.ring) return;
    const at = place(), x = at.left + (beat.x ?? 0) * at.x, y = at.top + (beat.y ?? 0) * at.y, letGo = FX.anchor(el);
    if (beat.bits) throwBits(x, y, at.unit, beat.bits);
    if (beat.ring) FX.ring({ x, y, color: beat.ring[0], r0: 3 * at.unit, r1: beat.ring[1] * Math.max(at.unit, 2), dur: 0.5, width: Math.max(2, at.unit * 0.9) });
    letGo();
  }, beat.at / 100 * ms));
}

function pressIcon(el: HTMLElement, light: (plain: string) => string) {
  const art = el.querySelector<HTMLElement>(".pi-art"), key = el.dataset.art;
  const press = key ? ICON_PRESSES[key] : undefined;
  if (!art || !key || !press) return;
  let still: Element | null = null, moving: Animation[] = [];
  const run = begin(el, press.ms, () => {
    if (press.act && still) art.replaceChildren(still);
    moving.forEach(a => a.cancel());
  });
  if (!run) return;
  still = art.querySelector("svg");
  el.style.setProperty("--press", press.ms + "ms");
  if (press.act) art.innerHTML = actSvg(key, light);
  else {
    // the Globe is a real turning ball: it's spun hard, and lifts as it goes
    moving = [art.animate([{ transform: "none" }, { transform: "scale(.88)", offset: 0.1 }, { transform: "scale(1.16) rotate(-8deg)", offset: 0.3 }, { transform: "scale(1.08) rotate(5deg)", offset: 0.6 }, { transform: "none" }], { duration: press.ms, easing: "ease-in-out" })];
    const land = art.querySelector(".pg-land"), turn = land?.getAnimations()[0];
    turn?.updatePlaybackRate(7);
    run.timers.push(window.setTimeout(() => turn?.updatePlaybackRate(3), press.ms * 0.5), window.setTimeout(() => turn?.updatePlaybackRate(1), press.ms * 0.8));
  }
  playBeats(el, run, press.beats, press.ms, () => { const r = art.getBoundingClientRect(), u = r.width / 32; return { left: r.left, top: r.top, x: u, y: u, unit: u }; }, press.act ? art.getAnimations?.({ subtree: true })[0] : moving[0]);
}

const SWAYS: Record<Sway, Keyframe[]> = {
  zoom: [{ transform: "none" }, { transform: "scale(1.09)", offset: 0.28 }, { transform: "scale(1.06)", offset: 0.6 }, { transform: "none" }],
  bounce: [{ transform: "none" }, { transform: "scale(1.02, 1)", offset: 0.08 }, { transform: "scale(1.1)", offset: 0.24 }, { transform: "scale(1.02)", offset: 0.42 }, { transform: "scale(1.05)", offset: 0.58 }, { transform: "none" }],
  rock: [{ transform: "none" }, { transform: "scale(1.09) rotate(-1.3deg)", offset: 0.22 }, { transform: "scale(1.09) rotate(1.1deg)", offset: 0.48 }, { transform: "scale(1.05) rotate(-.5deg)", offset: 0.72 }, { transform: "none" }],
  shake: [{ transform: "none" }, { transform: "scale(1.07) translate(-1%, 1.5%)", offset: 0.1 }, { transform: "scale(1.07) translate(1%, -1.5%)", offset: 0.18 }, { transform: "scale(1.06) translate(-.8%, 1%)", offset: 0.26 }, { transform: "scale(1.05) translate(.6%, -.8%)", offset: 0.34 }, { transform: "scale(1.03)", offset: 0.46 }, { transform: "none" }],
};
function pressBanner(el: HTMLElement) {
  const press = BANNER_PRESSES[el.dataset.art ?? ""], sheet = el.querySelector<HTMLElement>(".bn-w"), ms = 1500;
  if (!press || !sheet) return;
  let moving: Animation[] = [];
  const run = begin(el, ms, () => moving.forEach(a => a.cancel()));
  if (!run) return;
  // whatever moves in the painting moves harder, then settles (not the parts that flash)
  const layers = [...sheet.querySelectorAll(".bn-l:not(.mv-flash, .mv-blink, .mv-flicker)")].flatMap(l => l.getAnimations());
  layers.forEach(a => a.updatePlaybackRate(3.6));
  run.timers.push(window.setTimeout(() => layers.forEach(a => a.updatePlaybackRate(1.8)), ms * 0.45), window.setTimeout(() => layers.forEach(a => a.updatePlaybackRate(1)), ms * 0.75));
  const place = () => { const r = sheet.getBoundingClientRect(); return { left: r.left, top: r.top, x: r.width / 100, y: r.height / 100, unit: r.height / 25 }; };
  sheet.style.transformOrigin = `${press.x}% ${press.y}%`;
  moving = [sheet.animate(SWAYS[press.how], { duration: ms * 0.8, easing: "ease-in-out" })];
  playBeats(el, run, press.beats, ms, place, moving[0]);
}

// ---- bosses ----
const LOOP = 4000, LEAD = 800, FROM = 0.27, LANDS = 0.54, DONE = 0.86;      // (their four-second loop, boss-looks.css)
function pressBoss(el: HTMLElement) {
  const world = /\bbl-(?!actor|stage|secret|plain)([a-z]+)\b/.exec(el.className)?.[1], hit = world ? BOSS_HITS[world] : undefined;
  if (!hit || el.classList.contains("bl-secret")) return;
  const windUp = 480, after = 950, icon = el.classList.contains("pi");
  let all: Animation[] = [];
  const run = begin(el, windUp + after, () => all.forEach(a => a.updatePlaybackRate(1)));
  if (!run) return;
  // straight to the wind-up of its real attack, a little quicker than when it's left to itself
  all = el.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation && a.effect?.getComputedTiming().duration === LOOP);
  all.forEach(a => { a.currentTime = FROM * LOOP - LEAD; a.updatePlaybackRate((LANDS - FROM) * LOOP / windUp); });
  run.timers.push(window.setTimeout(() => {
    all.forEach(a => a.updatePlaybackRate((DONE - LANDS) * LOOP / after));
    if (!el.isConnected) return;
    sound(hit.say);
    const target = el.querySelector(".bl-word") ?? el, r = target.getBoundingClientRect(), whole = el.getBoundingClientRect(), unit = whole.height / (icon ? 40 : 34);
    const x = r.left + r.width / 2, y = r.top + r.height / 2, letGo = FX.anchor(el);
    hit.bits.forEach(bits => throwBits(x, y, unit, bits));
    FX.ring({ x, y, color: hit.ring, r0: 4 * unit, r1: 24 * Math.max(unit, 2), dur: 0.5, width: Math.max(2, unit) });
    letGo();
  }, windUp));
}

// ---- companions ----
function pressMate(el: HTMLElement) {
  const world = /\bmt-([a-z]+)\b/.exec(el.className.replace("mt-secret", ""))?.[1], m = world ? MateLooks.MATES[world] : undefined;
  if (!world || !m || !MateLooks.burst(el)) return;
  runs.get(el)?.timers.forEach(clearTimeout);
  const run: Run = { at: performance.now(), timers: [], end() {} };
  runs.set(el, run);
  const icon = el.classList.contains("pi");
  run.timers.push(window.setTimeout(() => {
    if (!el.isConnected) return;
    sound(MATE_SAY[world]);
    const r = el.getBoundingClientRect(), unit = r.height / (icon ? 40 : 30), letGo = FX.anchor(el);
    throwBits(icon ? r.left + r.width / 2 : r.right - Math.max(r.height * 0.72, r.width * 0.13), r.top + r.height * 0.5, unit, mateBits(m.shape, m.colors));
    letGo();
  }, 330));
}

export const press = {
  play(el: HTMLElement, light: (plain: string) => string) {
    if (U.motion() === "still") return;
    if (el.classList.contains("bl")) pressBoss(el);
    else if (el.classList.contains("mate")) pressMate(el);
    else if (el.classList.contains("bn")) pressBanner(el);
    else pressIcon(el, light);
  },
};
