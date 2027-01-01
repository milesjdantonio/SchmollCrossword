// The Settings screen's form, with the markup of #settings-view in web/index.html (Settings.test.tsx compares them:
// a change to that section goes here too). The world cards, the sound sliders, the zoom and the buttons' work are
// app.ts's, and the account card is Account.tsx's (outside the form: it has a form of its own): it fills and listens to elements this draws once and keeps.
import type { ReactNode } from "react";
import { NAMES, type Detail } from "../../core/detail";
import { screen } from "../../legacy/screen";

const KEY_ACTIONS = [["switch", "Switch Direction"], ["next", "Next Word"], ["prev", "Previous Word"], ["pencil", "Pencil"]] as const;
const keyName = (k: string | undefined) => (k === " " ? "Space" : !k ? "None" : k.length === 1 ? k : k.replace(/([a-z])([A-Z])/g, "$1 $2"));

interface Values {
  all: Record<string, any>;
  world: { name: string; modes: string[] };
  keys: Record<string, string>;
  detail: Detail;
}

const render = screen("settings-view");
let binding: string | null = null;           // the shortcut waiting for its new key

function redraw(): void {
  render(<SettingsForm values={{ all: Settings.all(), world: Worlds.current, keys: Game.keys(), detail: U.detail }} />);
}

export const settingsPage = {
  /** Puts the form on the page, nothing chosen yet. Before anything looks for its elements. */
  mount(): void {
    render(<SettingsForm values={null} />);
  },
  draw(waiting: string | null): void {
    binding = waiting;
    redraw();
  },
};

function Radios({ name, options, picked, disabled }: { name: string; options: [string, ReactNode][]; picked?: string; disabled?: boolean }) {
  return (
    <div className="options">
      {options.map(([value, label]) => (
        <label className="opt" key={value}>
          <input type="radio" name={name} value={value} checked={picked === value} disabled={disabled}
            onChange={() => { Settings.set(name, value); Sound.play("select"); redraw(); }} />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}

function Switch({ name, on, label }: { name: string; on: boolean; label: string }) {
  return (
    <label className="switch">
      <input type="checkbox" name={name} checked={on}
        onChange={e => { const checked = e.target.checked; Settings.set(name, checked); Sound.play("toggle", checked); redraw(); }} />
      <span className="track" />{label}
    </label>
  );
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

function SettingsForm({ values }: { values: Values | null }) {
  const s = values?.all, w = values?.world, d = values?.detail;
  const levels = (name: string, picked?: 0 | 1 | 2) => <Radios name={name} picked={picked === undefined ? undefined : NAMES[picked]} options={[["low", "Low"], ["medium", "Medium"], ["high", "High"]]} />;
  // Deep Space and Neon Arcade only come in dark: show that, without changing the saved choice
  const locked = !!w && w.modes.length < 2;
  return (
    <>
      <div className="page-head"><h1>Settings</h1></div>
      <article className="card account-card" id="settings-account" />
      <form className="settings" id="settings-form" onSubmit={e => e.preventDefault()}>
        <fieldset className="card wide">
          <legend>World</legend>
          <div className="world-cards" id="world-cards" />
        </fieldset>
        <fieldset className="card">
          <legend>Mode</legend>
          <Radios name="theme" picked={locked ? w!.modes[0] : s?.theme} disabled={locked} options={[
            ["light", <><i className="gi gi-sun" aria-hidden="true" /> Light</>],
            ["dark", <><i className="gi gi-moon" aria-hidden="true" /> Dark</>],
          ]} />
          <p className="hint" id="mode-note" hidden={!!values && !locked}>{w ? `${w.name} is always ${w.modes[0]}.` : "This world is always dark."}</p>
        </fieldset>
        <fieldset className="card" id="zoom-card" hidden>
          <legend>Zoom</legend>
          <div className="range snd-row zoom-row"><span className="snd-label">Page Size</span><output id="zoom-out">100%</output>
            <div className="snd-line"><input type="range" name="zoom" min="60" max="140" step="1" list="zoom-marks" aria-label="Zoom" /><datalist id="zoom-marks"><option value="100" /></datalist></div></div>
          <button type="button" className="btn small" id="zoom-reset">Reset</button>
        </fieldset>
        <fieldset className="card">
          <legend>Sound</legend>
          <div className="sound-controls" id="sound-controls" />
        </fieldset>
        <fieldset className="card" id="performance-card">
          <legend>Performance</legend>
          <Radios name="performance" picked={s?.performance} options={[["auto", "Auto"], ["visuals", "Prioritize Visuals"], ["speed", "Prioritize Performance"]]} />
          <p className="hint" id="perf-note" aria-live="polite">{d ? `Up to ${d.fps} FPS` : "Up to 120 FPS"}</p>
          <span className="snd-label">Background</span>
          {levels("detailBackground", d?.background)}
          <span className="snd-label">Particles and Animations</span>
          {levels("detailEffects", d?.effects)}
          <span className="snd-label">Sharpness</span>
          {levels("detailSharp", d?.sharp)}
          <div className="options col">
            <Switch name="detailDecor" on={!!d?.decor} label="Moving Decorations" />
            <Switch name="detailGlow" on={!!d?.glow} label="Blur and Film Grain" />
            <Switch name="showFps" on={!!s?.showFps} label="Show Frame Rate" />
          </div>
        </fieldset>
        <fieldset className="card">
          <legend>Effects</legend>
          <Radios name="effects" picked={s?.effects} options={[["full", "Full"], ["still", "Still"]]} />
          <div className="options col">
            <Switch name="intro" on={!!s?.intro} label="Play Intro on Open" />
            <Switch name="showTimer" on={!!s?.showTimer} label="Show Timer" />
          </div>
          <button type="button" className="btn small" id="replay-intro">Replay Intro</button>
        </fieldset>
        <fieldset className="card">
          <legend>Accessibility</legend>
          <span className="snd-label">Text Size</span>
          <Radios name="textSize" picked={s?.textSize} options={[["normal", "Normal"], ["large", "Large"], ["larger", "Larger"]]} />
          <div className="options col">
            <Switch name="lessFlash" on={!!s?.lessFlash} label="Reduce Flashing" />
            <Switch name="smartTyping" on={!!s && s.smartTyping !== false} label="Smart Typing" />
            <Switch name="mistakes" on={!!s?.mistakes} label="Mistake Counter" />
          </div>
        </fieldset>
        <fieldset className="card keys-card">
          <legend>Keys</legend>
          <div className="key-binds" id="key-binds">
            {values && KEY_ACTIONS.map(([id, label]) => (
              <button type="button" key={id} className={"key-bind" + (binding === id ? " binding" : "")} data-action={id}
                aria-label={`${label}: ${keyName(values.keys[id])}. Change`}>
                <span>{label}</span><kbd>{binding === id ? "Press a Key" : keyName(values.keys[id])}</kbd>
              </button>
            ))}
          </div>
          <p className="hint" id="key-hint" aria-live="polite">Tab and the arrow keys always work.</p>
          <button type="button" className="btn small" id="keys-reset">Reset</button>
        </fieldset>
        <fieldset className="card">
          <legend>Default Difficulty</legend>
          <Radios name="difficulty" picked={s?.difficulty} options={[["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]]} />
        </fieldset>
        <fieldset className="card" id="reminder-card">
          <legend>Daily Reminder</legend>
          <label className="remind-row"><span className="snd-label">Time</span><input type="time" id="remind-time" defaultValue="09:00" /></label>
          <div className="hl-buttons">
            <button type="button" className="btn" id="remind-file">Add to Calendar</button>
            <a className="btn" id="remind-google" href="https://calendar.google.com/" target="_blank" rel="noopener">Google Calendar</a>
          </div>
          <p className="hint">Adds a repeating event to your own calendar. Delete it there to stop.</p>
        </fieldset>
        <fieldset className="card" id="install-card" hidden>
          <legend>Install the Game</legend>
          <button type="button" className="btn" id="install-go" hidden>Install</button>
          <p className="hint" id="install-how" />
        </fieldset>
        <fieldset className="card help-legal">
          <legend>Help &amp; Legal</legend>
          <div className="hl-buttons">
            <button type="button" className="btn" data-open="contact">Contact</button>
            <button type="button" className="btn" data-open="credits">Credits</button>
            <button type="button" className="btn" data-open="faq">FAQ</button>
            <button type="button" className="btn" data-open="privacy">Privacy</button>
            <button type="button" className="btn" data-open="terms">Terms</button>
            <button type="button" className="btn" data-open="changelog">Changelog</button>
          </div>
        </fieldset>
        <fieldset className="card about" id="about">
          <legend>About</legend>
          <p><b>Schmoll Crossword</b> is free, with no ads. Five new puzzles every day: Easy, Medium, Hard, a bigger Challenge and a Boss.</p>
          <dl className="credits">
            <dt>Code</dt>
            <dd>{"© Miles D'Antonio. All rights reserved. The code is public to read, not to republish or reuse. It's no longer under the MIT License. "}
              <Out href="https://github.com/milesjdantonio/SchmollCrossword">Source code on GitHub</Out></dd>
            <dt>Word list</dt>
            <dd>{"Built from "}<Out href="http://wordlist.aspell.net/">SCOWL</Out>{" by Kevin Atkinson and "}
              <Out href="https://www.spreadthewordlist.com/">Spread the Word(list)</Out>
              {" by Brooke Husic and Enrique Henestroza Anguiano. Adapted (only words in both lists, filtered by difficulty) and shared under "}
              <Out href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</Out>
              {", and so are the puzzles and clues made from it, which is why the game stays non-commercial."}</dd>
            <dt>Clues</dt>
            <dd>{"Written with help from AI and checked by the game. Spot a bad one? "}
              <button type="button" className="link-btn" id="about-report">Report a problem</button>{" (or use the link under any puzzle)."}</dd>
            <dt>Fonts</dt>
            <dd>{"Nunito, Caveat, Patrick Hand, Orbitron, Exo 2, Fredoka, Press Start 2P, VT323, Quicksand, Patua One, Baloo 2, Lilita One, IM Fell English SC, Courier Prime, Bungee, Comfortaa, Rye, Russo One, Share Tech Mono, Shrikhand, Pacifico and Josefin Sans, originally from "}
              <Out href="https://fonts.google.com/">Google Fonts</Out>{" and served from this site, under the SIL Open Font License."}</dd>
            <dt>{"Sounds & Music"}</dt>
            <dd>{"Sound effects by "}<Out href="https://kenney.nl/">Kenney</Out>{"; each boss's music, and every campaign level's own song, by artists on "}
              <Out href="https://opengameart.org/">OpenGameArt</Out>
              {" (vitalezzz, nene, Umplix, HydroGene, Emma_MA, MintoDog, Spring Spring, Zane Little Music, Bobjt, glitchart, Kistol, Pro Sensory, Tozan, cynicmusic, congusbongus and more), plus music composed for the game by Claude with the GeneralUser GS SoundFont (the story, the win and losing music, the Sphinx's second song and the Phantom Librarian's two songs). Almost all public domain (CC0); some songs, including those by Kevin MacLeod (incompetech.com) and Matthew Pablo, are under licenses that need credit. Every track and author is in the Credits (Help & Legal, above)."}</dd>
            <dt>{"Art & Sound"}</dt>
            <dd>Every scene and animation is drawn in code for this game, and most sounds are made live in code. © Miles D'Antonio.</dd>
          </dl>
        </fieldset>
        <fieldset className="card danger-zone">
          <legend>Reset</legend>
          <div className="hl-buttons">
            <button type="button" className="btn danger" id="reset-leaderboard">Erase Leaderboard Data</button>
            <button type="button" className="btn danger" id="reset-campaign">Erase Campaign Data</button>
            <button type="button" className="btn danger" id="reset-local">Erase Local Data</button>
            <button type="button" className="btn danger" id="reset-cloud">Erase Cloud Data</button>
          </div>
          <p className="hint">This can't be undone.</p>
        </fieldset>
      </form>
    </>
  );
}
