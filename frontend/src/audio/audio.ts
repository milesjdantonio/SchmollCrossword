import { Howl, Howler } from "howler";
import { gainOf, masterGainOf } from "../domain/settings";
import { useSettings } from "../stores/settings";

// Howler owns music; the short effects are tiny synthesized tones (no sound files to ship or license).
let current: { name: string; howl: Howl } | null = null;
let ctx: AudioContext | null = null;

const levels = () => {
  const s = useSettings.getState().settings;
  return { master: s.sound ? masterGainOf(s.volume) : 0, music: gainOf(s.levelMusicVolume), fx: gainOf(s.fxVolume), s };
};

/** Browsers only allow sound after a gesture: wake the engine on the first one. */
export function unlockAudio() {
  ctx ??= new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
}

export function playMusic(name: string, url: string) {
  if (current?.name === name) return;
  stopMusic();
  const { master, music } = levels();
  const howl = new Howl({ src: [url], loop: true, volume: master * music, html5: true });
  howl.play();
  current = { name, howl };
}

export function stopMusic() {
  current?.howl.stop();
  current?.howl.unload();
  current = null;
}

export function applyVolume() {
  const { master, music } = levels();
  Howler.volume(1);
  current?.howl.volume(master * music);
}

const TONES = {
  type: { f: 520, d: 0.05, v: 0.05, w: "triangle" },
  erase: { f: 360, d: 0.05, v: 0.05, w: "triangle" },
  right: { f: 660, f2: 880, d: 0.16, v: 0.09, w: "sine" },
  wrong: { f: 220, f2: 150, d: 0.2, v: 0.09, w: "sawtooth" },
  word: { f: 523, f2: 784, d: 0.22, v: 0.1, w: "sine" },
  win: { f: 523, f2: 1046, d: 0.6, v: 0.12, w: "triangle" },
  click: { f: 440, d: 0.04, v: 0.04, w: "square" },
} as const;
export type Sfx = keyof typeof TONES;

export function playSfx(name: Sfx) {
  const { master, fx, s } = levels();
  if (!ctx || ctx.state !== "running" || !master) return;
  if ((name === "type" || name === "erase") && !s.typingSounds) return;
  if (name === "click" && !s.clickSounds) return;
  const t = TONES[name], now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  const f2 = "f2" in t ? t.f2 : t.f;
  osc.type = t.w;
  osc.frequency.setValueAtTime(t.f, now);
  osc.frequency.exponentialRampToValueAtTime(f2, now + t.d);
  g.gain.setValueAtTime(t.v * master * fx, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + t.d);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + t.d + 0.02);
}
