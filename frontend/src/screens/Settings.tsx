import { Link } from "react-router-dom";
import { useSettings } from "../stores/settings";
import type { Settings } from "../domain/settings";
import { applyVolume } from "../audio/audio";

type Num = "volume" | "levelMusicVolume" | "bossMusicVolume" | "fxVolume" | "bossFxVolume" | "zoom";
type Bool = "sound" | "typingSounds" | "clickSounds" | "showTimer" | "mistakes" | "intro";

const SLIDERS: [Num, string, number, number][] = [
  ["volume", "Master Volume", 0, 1], ["levelMusicVolume", "Level Music", 0, 1], ["bossMusicVolume", "Boss Music", 0, 1],
  ["fxVolume", "All Effects", 0, 1], ["bossFxVolume", "Boss Fight Effects", 0, 1], ["zoom", "Zoom", 0.6, 1.4],
];
const SWITCHES: [Bool, string][] = [
  ["sound", "Sound"], ["typingSounds", "Typing sounds"], ["clickSounds", "Click sounds"], ["showTimer", "Show timer"], ["mistakes", "Count mistakes"], ["intro", "Play intro every visit"],
];
const CHOICES: ["difficulty" | "theme" | "effects" | "textSize", string, string[]][] = [
  ["difficulty", "Daily starts on", ["easy", "medium", "hard", "challenge"]], ["theme", "Theme", ["light", "dark"]],
  ["effects", "Motion", ["full", "lite", "still"]], ["textSize", "Text size", ["normal", "large", "larger"]],
];

export default function SettingsScreen() {
  const { settings, set } = useSettings();
  const update = (patch: Partial<Settings>) => { set(patch); applyVolume(); };
  return (
    <main className="card settings">
      <h1>Settings</h1>
      {CHOICES.map(([k, label, opts]) => (
        <label key={k}>{label}
          <select value={settings[k]} onChange={(e) => update({ [k]: e.target.value } as Partial<Settings>)}>{opts.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
      ))}
      {SLIDERS.map(([k, label, min, max]) => (
        <label key={k}>{label}
          <input type="range" min={min} max={max} step={0.01} value={settings[k]} onChange={(e) => update({ [k]: +e.target.value })} />
        </label>
      ))}
      {SWITCHES.map(([k, label]) => (
        <label key={k} className="switch"><input type="checkbox" checked={settings[k]} onChange={(e) => update({ [k]: e.target.checked })} /> {label}</label>
      ))}
      <Link to="/" className="btn">Done</Link>
    </main>
  );
}
