// The credits (the old web/js/credits.js). Settings > Help & Legal > Credits opens a full-screen roll that scrolls up by
// itself (wheel, drag or keys scroll it too) while the background moves through every world, with a calm level song
// playing (the Level Music slider applies). Escape, the Close button or reaching the end closes it and puts the player's
// own world back. credits.show({ ending: true }) also rolls them after the Cursed Angel's epilogue, the end of the
// story: worlds only (no boss arenas), it resolves when they close, and puts back the world being played instead of the
// Settings one. The roll itself is Roll.tsx; the rest is timers and the game's own scenes.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { type MusicData, Roll } from "./Roll";

const SONG = "level-sky-2";                // Napping On A Cloud by congusbongus (CC0): calm, and it loops
const WORLD_MS = 6500;                     // how long each world shows behind the roll
const SPEED = 38;                          // pixels a second
let open = false;

interface Scene { id: string; boss?: boolean }

async function show({ ending: afterStory = false } = {}): Promise<void> {
  if (open) return;
  open = true;
  let closed!: () => void;
  const finished = new Promise<void>(r => { closed = r; });
  const data: MusicData = await fetch("audio/credits.json").then(r => r.json()).catch(() => ({ boss: [], level: [], composed: [] }));
  const own = afterStory && Worlds.current ? Worlds.current.id : Settings.get("design");
  const unlocked = (id: string) => (id === "rift" ? Campaign.secretEarned() : Campaign.secretOpen(id));
  const worlds = Worlds.list.filter(w => !w.plain && (!w.secret || unlocked(w.id))).map(w => w.id);      // (no spoilers: only once it's really unlocked)
  const still = U.motion() === "still";
  const stage = U.el("div", { class: "cr-stage", role: "dialog", "aria-modal": "true", "aria-label": "Credits" });
  const scroller = U.el("div", { class: "cr-scroll", tabindex: "-1" });
  const label = U.el("span", { class: "cr-world" });
  const close = U.el("button", { type: "button", class: "btn cr-close", text: "Close" });
  const root = createRoot(scroller);
  flushSync(() => root.render(<Roll data={data} />));
  stage.append(U.el("div", { class: "cr-veil" }), scroller, U.el("div", { class: "cr-bar" }, label, U.el("div", { class: "cr-side" }, (globalThis as any).SoundMenu?.button("credits"), close)));
  document.body.appendChild(stage);
  U.dialog.open(stage);
  const page = document.getElementById("app");
  if (page) page.style.containIntrinsicSize = `auto ${page.offsetHeight}px`;       // (skipped while they play, it keeps its height and your place)
  document.documentElement.classList.add("credits-on");
  const wasAway = Mascot.away;
  Mascot.away = true;
  requestAnimationFrame(() => stage.classList.add("in"));
  Sound.levelSong(SONG, { v: 0.5, fade: 1.5 });

  // behind the roll, in a random order: every world's calm scene, and (from Settings) every boss's arena going wild
  // (its own chaos from a boss's later phase: chaos.js). After the story's end the bosses are beaten, so it's the
  // worlds alone. A shuffled bag, so each one shows once before any repeats.
  const bossScenes: Scene[] = afterStory ? [] : Chaos.worlds.filter(id => Worlds.byId[id] && Bosses.info(id) && (!Worlds.byId[id]!.secret || unlocked(id))).map(id => ({ id, boss: true }));
  const scenes: Scene[] = [...worlds.map(id => ({ id })), ...bossScenes];
  let bag: Scene[] = [], shown: Scene | null = null;
  const draw = (): Scene => {
    if (!bag.length) bag = scenes.slice().sort(() => Math.random() - 0.5);
    let s = bag.pop()!;
    if (shown && s.id === shown.id && s.boss === shown.boss && bag.length) { bag.unshift(s); s = bag.pop()!; }
    return s;
  };
  const arenaOff = () => {
    const a = document.getElementById("boss-arena");
    if (a) { Bosses.chaos(a.dataset.world!, 0); a.classList.remove("cr-show", "phase2", "enraged"); }
  };
  const nextWorld = () => {
    const s = shown = draw();
    Worlds.use(s.id);
    if (s.boss) {
      const a = Bosses.arena(s.id, "credits-" + s.id);
      a.classList.add("cr-show", "phase2");
      Bosses.chaos(s.id, 4, { showcase: true });          // the wildest it gets, and every one of its set pieces
    } else arenaOff();
    label.textContent = s.boss ? `${Bosses.info(s.id)!.name} · ${Worlds.byId[s.id]!.name}` : Worlds.byId[s.id]!.name;
    U.restart(label, "in");
  };
  arenaOff();
  nextWorld();
  scroller.focus({ preventScroll: true });          // (last: focusing lays the page out, once everything has changed)
  let worldTimer: ReturnType<typeof setInterval> | 0 = 0;
  const startWorldTimer = () => { if (!still && !document.hidden && !worldTimer) worldTimer = setInterval(nextWorld, WORLD_MS); };
  const stopWorldTimer = () => { if (worldTimer) clearInterval(worldTimer); worldTimer = 0; };
  startWorldTimer();

  // the roll scrolls itself; a wheel, drag, touch or key takes over for a moment, then it carries on from where the
  // player left it. Only real input pauses it (a world change used to shift the text, which looked like the player
  // scrolling, so it stopped for a moment at every new world).
  let raf = 0, resumeTimer: ReturnType<typeof setTimeout> | undefined, last = performance.now(), pausedUntil = 0, pos = 0, ending = false, looks = 0;
  const pace = U.pacer(60);
  const resume = () => {
    if (!open || ending || still || document.hidden || raf) return;
    const wait = pausedUntil - performance.now();
    if (wait > 0) { clearTimeout(resumeTimer); resumeTimer = setTimeout(resume, wait); return; }
    resumeTimer = undefined; last = performance.now(); raf = requestAnimationFrame(step);
  };
  const hold = () => {
    pausedUntil = performance.now() + 2500;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    clearTimeout(resumeTimer);
    if (!still) resumeTimer = setTimeout(resume, 2500);
  };
  const step = (now: number) => {
    raf = 0;
    if (document.hidden || !open || ending) return;
    if (!pace(now)) { raf = requestAnimationFrame(step); return; }
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now;     // a slow frame catches up instead of stalling
    pos += SPEED * dt;
    scroller.scrollTop = pos;
    // (asking how long the roll is makes the browser lay it out: a few times a second is enough)
    if (!ending && looks++ % 12 === 0 && pos >= scroller.scrollHeight - scroller.clientHeight - 2) { ending = true; cancelAnimationFrame(raf); setTimeout(() => { if (open) done(); }, 4000); }
  };
  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; clearTimeout(resumeTimer); stopWorldTimer(); }
    else { startWorldTimer(); resume(); }
  };
  document.addEventListener("visibilitychange", onVisibility);
  if (!still && !document.hidden) raf = requestAnimationFrame(step);
  scroller.addEventListener("wheel", hold, { passive: true });
  scroller.addEventListener("pointerdown", hold);
  scroller.addEventListener("touchmove", hold, { passive: true });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { if (!U.dialog.top(stage)) return; e.preventDefault(); done(); }
    else if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", " ", "Home", "End"].includes(e.key)) hold();
  };
  addEventListener("keydown", onKey, true);
  addEventListener("hashchange", done);                 // Back, or any link: the credits close with the page change

  function done() {
    if (!open) return;
    open = false;
    cancelAnimationFrame(raf);
    clearTimeout(resumeTimer);
    stopWorldTimer();
    removeEventListener("keydown", onKey, true);
    removeEventListener("hashchange", done);
    document.removeEventListener("visibilitychange", onVisibility);
    Sound.levelSong(null, { fade: 1.2 });
    arenaOff();
    stage.classList.remove("in");
    U.dialog.close(stage);
    document.documentElement.classList.remove("credits-on");
    if (page) page.style.containIntrinsicSize = "";
    Worlds.use(afterStory ? own : Settings.get("design") || own);
    Mascot.away = wasAway;
    setTimeout(() => { root.unmount(); stage.remove(); closed(); }, 500);
  }
  close.addEventListener("click", done);
  return finished;
}

export const credits = { show };

/** Settings > Help & Legal: its buttons open the credits, FAQ, Privacy, Terms and the changelog. */
export function startCredits(): void {
  // heard on the document: the Settings screen is drawn after this runs, with buttons of its own
  document.addEventListener("click", helpButton);
}

function helpButton(e: MouseEvent): void {
  const b = (e.target as Element).closest?.<HTMLButtonElement>(".help-legal [data-open], .home-legal [data-open]");
  if (!b) return;
  b.blur();
  Sound.play("select");
  if (b.dataset.open === "credits") show(); else Legal.open(b.dataset.open!);
}
