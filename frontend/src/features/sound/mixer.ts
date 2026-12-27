// The sound controls: a slider for each kind of sound, with a button that plays a sample of it at that volume. Settings > Sound and
// the top bar's speaker show all of them; the speaker buttons in a puzzle, a fight, a story scene and the credits open
// a small panel with the ones heard there. They're all the same settings, so moving one moves the others (sync).
// What each slider covers is sorted out in core/sound.ts. Looks: "sound controls" in web/css/app.css.

export const ROWS: Record<string, string> = {
  volume: "Master Volume",
  levelMusicVolume: "Level Music",
  bossMusicVolume: "Boss Music",
  storyMusicVolume: "Story Music",
  bossFxVolume: "Boss Attacks",
  abilityVolume: "Your Abilities",
  fxVolume: "Game Effects",
  typingVolume: "Typing",
  clickVolume: "Menu Clicks",
};
const GROUPS: { key: string; head?: string; rows: string[] }[] = [
  { key: "all", rows: ["volume"] },
  { key: "music", head: "Music", rows: ["levelMusicVolume", "bossMusicVolume", "storyMusicVolume"] },
  { key: "fight", head: "Boss Fights", rows: ["bossFxVolume", "abilityVolume"] },
  { key: "fx", head: "Everything Else", rows: ["fxVolume", "typingVolume", "clickVolume"] },
];
/** What's heard in each place (Master Volume is always there). */
const PLACES = {
  fight: ["bossMusicVolume", "bossFxVolume", "abilityVolume", "fxVolume", "typingVolume"],
  level: ["levelMusicVolume", "fxVolume", "typingVolume"],
  puzzle: ["fxVolume", "typingVolume", "clickVolume"],
  scene: ["storyMusicVolume", "fxVolume"],
  intro: ["bossMusicVolume", "bossFxVolume", "fxVolume"],
  credits: ["levelMusicVolume"],
  campaign: Object.keys(ROWS).slice(1),
  start: ["levelMusicVolume", "bossMusicVolume", "fxVolume", "typingVolume"],
};
export type Place = keyof typeof PLACES;

const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M4 9h4l5-4v14l-5-4H4z"/><path class="waves" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M16 9l6 6M22 9l-6 6"/></svg>`;
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.5v13l11-6.5z"/><path class="stop" d="M7 7h10v10H7z"/></svg>`;
const KEYS = new Set(["sound", ...Object.keys(ROWS)]);
const level = (key: string) => Math.round(U.clamp((Settings.get(key) as number | undefined) ?? 1, 0, 1) * 100);

// ---- samples ----
const MUSIC: Record<string, string> = { levelMusicVolume: "level", bossMusicVolume: "boss", storyMusicVolume: "story" };
const EFFECT: Record<string, () => void> = {
  volume: () => { Sound.play("win"); },
  fxVolume: () => { Sound.play("word"); setTimeout(() => Sound.play("right"), 420); },
  typingVolume: () => { for (let i = 0; i < 5; i++) setTimeout(() => Sound.play("type"), i * 130); },
  clickVolume: () => { Sound.play("select"); },
  bossFxVolume: () => {
    Sound.bossLevel(1, 200, "boss");
    Sound.custom(() => {
      Sound.tone({ f: 196, f2: 58, d: 0.6, v: 0.3, type: "sawtooth", filt: { f: 900 }, boss: true });
      Sound.sample("punch", { v: 0.5, t: 0.12, boss: true });
    });
  },
  abilityVolume: () => {
    Sound.bossLevel(1, 200, "ability");
    Sound.custom(() => {
      [392, 523, 659, 784].forEach((f, i) => Sound.tone({ t: i * 0.08, f, f2: f * 1.5, d: 0.3, v: 0.12, type: "triangle", boss: true }));
      Sound.sample("chime", { v: 0.4, t: 0.3, boss: true });
    });
  },
};
let playing = "", timer = 0;
function show(key: string): void {
  playing = key;
  document.querySelectorAll<HTMLElement>("[data-splay]").forEach(b => {
    const on = b.dataset.splay === key;
    b.classList.toggle("on", on);
    b.setAttribute("aria-label", (on ? "Stop " : "Play a Sample of ") + ROWS[b.dataset.splay!]);
  });
}
function stopSample(): void { clearTimeout(timer); if (playing) { show(""); Sound.stopPreview(); } }
async function sample(key: string): Promise<void> {
  const again = playing === key && key in MUSIC;
  stopSample();
  if (again) return;                                   // pressed while it plays: stop
  show(key);
  let ms = 700;
  if (key in MUSIC) ms = (await Sound.previewMusic(MUSIC[key]!)) || 1200;       // (already playing here: the button only lights up)
  else EFFECT[key]!();
  if (playing !== key) return;
  clearTimeout(timer);
  timer = window.setTimeout(() => { if (playing === key) show(""); }, ms);
}

// ---- the sliders ----
function row(key: string): HTMLElement {
  const label = ROWS[key]!, master = key === "volume";
  const input = U.el("input", { type: "range", min: "0", max: "100", step: "1", "data-skey": key, "aria-label": label }) as HTMLInputElement;
  input.addEventListener("input", () => {
    Settings.set(key, Number(input.value) / 100);
    if (Number(input.value) > 0 && !Settings.get("sound")) Settings.set("sound", true);            // turning a volume up unmutes
    sync();
  });
  input.addEventListener("change", () => { if (EFFECT[key] && level(key)) EFFECT[key]!(); });      // let go: what you picked
  input.addEventListener("pointerup", () => input.blur());                                         // (back to typing on the board)
  const line = U.el("div", { class: "snd-line" });
  if (master) {
    const mute = U.el("button", { type: "button", class: "snd-mute", "data-smute": "1", "aria-label": "Mute All Sound" });
    mute.innerHTML = SPEAKER;
    mute.addEventListener("click", () => { Settings.set("sound", !Settings.get("sound")); if (Settings.get("sound")) Sound.play("toggle", true); else stopSample(); sync(); });
    line.append(mute);
  }
  const play = U.el("button", { type: "button", class: "snd-play", "data-splay": key, "aria-label": "Play a Sample of " + label });
  play.innerHTML = PLAY;
  play.addEventListener("click", () => { void sample(key); });
  line.append(input, play);
  return U.el("div", { class: "range snd-row" + (master ? " snd-master" : "") }, U.el("span", { class: "snd-label", text: label }), U.el("output", { "data-sout": key }), line);
}

/** Fills a box with the sliders: all of them, or a place's. */
export function soundControls(box: HTMLElement, place?: Place): void {
  const only = place && new Set(["volume", ...PLACES[place]]);
  box.replaceChildren();
  for (const g of GROUPS) {
    const rows = g.rows.filter(k => !only || only.has(k));
    if (!rows.length) continue;
    // (a short panel doesn't need the headings)
    box.append(U.el("div", { class: "snd-group", "data-group": g.key }, g.head && (!only || only.size > 6) ? U.el("h3", { class: "snd-head", text: g.head }) : null, ...rows.map(row)));
  }
  sync();
}

/** Every control on the page shows the settings as they are. */
export function sync(): void {
  const on = !!Settings.get("sound");
  for (const i of document.querySelectorAll<HTMLInputElement>("[data-skey]")) {
    const v = level(i.dataset.skey!);
    if (Number(i.value) !== v) i.value = String(v);
    i.closest(".snd-row")!.classList.toggle("zero", v === 0);
  }
  for (const out of document.querySelectorAll<HTMLElement>("[data-sout]")) { const v = level(out.dataset.sout!); out.textContent = v === 0 || (!on && out.dataset.sout === "volume") ? "Off" : v + "%"; }
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-splay]")) b.disabled = !on || !level("volume") || !level(b.dataset.splay!);
  for (const b of document.querySelectorAll<HTMLElement>("[data-smute]")) { b.classList.toggle("off", !on); b.setAttribute("aria-pressed", String(!on)); b.title = on ? "Mute All Sound" : "Unmute"; }
  for (const b of document.querySelectorAll<HTMLElement>(".snd-btn")) b.classList.toggle("off", !on || !level("volume"));
  // muted: everything below Master is dimmed (still changeable)
  for (const g of document.querySelectorAll<HTMLElement>(".snd-group")) g.classList.toggle("dim", g.dataset.group !== "all" && !on);
}

// ---- the speaker buttons and their panel ----
let shut: (() => void) | null = null;
function open(btn: HTMLElement, place: Place): void {
  const panel = U.el("div", { class: "snd-float", role: "dialog", "aria-label": "Sound" });
  const box = U.el("div", { class: "sound-controls" });
  panel.append(box);
  document.body.append(panel);
  soundControls(box, place);
  // under its button, or above it; where neither has the room, beside it (over it on a phone). Always on screen
  const at = btn.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight, fits = (x: number, size: number, all: number) => U.clamp(x, 8, Math.max(8, all - size - 8));
  const under = at.bottom + 8 + h <= innerHeight - 8, over = at.top - 8 - h >= 8;
  const beside = at.right + 8 + w <= innerWidth - 8 ? at.right + 8 : at.left - 8 - w;
  panel.style.left = (under || over || beside < 8 ? fits(at.right - w, w, innerWidth) : beside) + "px";
  panel.style.top = (under ? at.bottom + 8 : over ? at.top - 8 - h : fits(at.top, h, innerHeight)) + "px";
  btn.setAttribute("aria-expanded", "true");
  const away = (e: Event) => { const t = e.target as Element; if (!panel.contains(t) && !btn.contains(t)) shut?.(); };
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); e.preventDefault(); shut?.(); btn.focus({ preventScroll: true }); } };
  const leave = () => shut?.();
  addEventListener("pointerdown", away, true);
  addEventListener("keydown", key, true);
  addEventListener("hashchange", leave);
  shut = () => {
    shut = null;
    stopSample();
    removeEventListener("pointerdown", away, true);
    removeEventListener("keydown", key, true);
    removeEventListener("hashchange", leave);
    btn.setAttribute("aria-expanded", "false");
    // (kept until this press is over, so a scene under it doesn't take the same press as "skip")
    panel.classList.add("out");
    setTimeout(() => panel.remove(), 0);
  };
}

/** A speaker button that opens the sliders for where it is. */
export function soundButton(place: Place | (() => Place), cls = ""): HTMLButtonElement {
  const btn = U.el("button", { type: "button", class: "snd-btn " + cls, title: "Sound", "aria-label": "Sound", "aria-haspopup": "dialog", "aria-expanded": "false" }) as HTMLButtonElement;
  btn.innerHTML = SPEAKER;
  btn.classList.toggle("off", !Settings.get("sound") || !level("volume"));
  btn.addEventListener("click", e => {
    e.stopPropagation();
    const was = btn.getAttribute("aria-expanded") === "true";
    shut?.();
    if (!was) open(btn, typeof place === "function" ? place() : place);
    if (e.detail) btn.blur();                          // (a mouse or a finger: the keyboard goes on typing on the board)
  });
  return btn;
}

/** One in the corner of a full-screen scene, for as long as the scene is there. */
export function sceneButton(scene: Element, place: Place): void {
  const home = scene.parentElement;
  if (!home) return;
  const btn = soundButton(place, "snd-scene");
  home.append(btn);
  const watch = new MutationObserver(() => {
    if (scene.isConnected) return;
    watch.disconnect();
    if (btn.getAttribute("aria-expanded") === "true") shut?.();
    btn.remove();
  });
  watch.observe(home, { childList: true });
}

/** The first start: the main volumes with their samples, before the game begins. Resolves on Continue. */
export function firstSound(host: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    const box = U.el("div", { class: "sound-controls" }), go = U.el("button", { type: "button", class: "btn primary", text: "Continue" });
    const card = U.el("div", { class: "snd-first", role: "dialog", "aria-modal": "true", "aria-labelledby": "snd-first-title" },
      U.el("h2", { id: "snd-first-title", text: "Set Your Sound" }),
      U.el("p", { text: "Press play to hear each one. The speaker button changes them any time." }), box, go);
    host.append(card);
    soundControls(box, "start");
    const done = () => { stopSample(); card.remove(); resolve(); };
    go.addEventListener("click", () => { Sound.play("select"); done(); });
    card.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); done(); } });
    go.focus({ preventScroll: true });
  });
}

/** Fills Settings and the top bar's menu, and puts a speaker by every puzzle's timer. */
export function startMixer(): void {
  for (const id of ["sound-controls", "sound-pop-controls"]) { const box = document.getElementById(id); if (box) soundControls(box); }
  const root = document.documentElement.classList;
  document.querySelector("#puzzle .hud-row")?.append(soundButton(() => (root.contains("in-boss") ? "fight" : U.view() === "level" ? "level" : "puzzle"), "snd-hud"));
  Settings.on((key: string) => { if (KEYS.has(key)) sync(); });
}
/** Closing the top bar's menu, or leaving Settings, stops a sample. */
export { stopSample };

(globalThis as any).SoundMenu = { button: soundButton, scene: sceneButton };
