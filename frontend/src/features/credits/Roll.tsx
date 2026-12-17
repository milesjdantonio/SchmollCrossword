// What scrolls up the screen. Every music credit comes from audio/credits.json (made from audio/CREDITS.txt, so the two
// always agree). Until the new app ships, a change to the wording goes in web/js/credits.js too (Credits.test.tsx checks).
import type { ReactNode } from "react";

export interface Song {
  file: string;
  title: string;
  author?: string;
  page?: string;
  license?: string;
}
export interface ComposedSong {
  world?: string;
  title: string;
  role: string;
  on?: string;
}
export interface MusicData {
  boss?: Song[];
  level?: Song[];
  composed?: ComposedSong[];
}

interface Entry extends Partial<Song> {
  title: string;
  composed?: boolean;
  on?: string;
  order: number;
  role: string;
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="cr-sec"><h2>{title}</h2>{children}</section>;
const Line = ({ role, name }: { role: string; name: string }) => <p className="cr-line">{role ? <span className="cr-role">{role}</span> : null}<b>{name}</b></p>;
const Note = ({ children }: { children: ReactNode }) => <p className="cr-note">{children}</p>;
const Link = ({ href, text }: { href: string; text: string }) => <a href={href} target="_blank" rel="noopener">{text}</a>;

// The music, world by world in the order the worlds come, two worlds to a row. A secret world you haven't found yet
// goes unnamed: its songs are still credited, together, under Secret Worlds.
function Music({ data }: { data: MusicData }) {
  const found = (id: string) => !Worlds.byId[id]!.secret || (id === "rift" ? Campaign.secretEarned() : Campaign.secretOpen(id));
  const worlds = new Map<string, Entry[]>();
  const card = (key: string) => { if (!worlds.has(key)) worlds.set(key, []); return worlds.get(key)!; };
  const add = (world: string | undefined, entry: Entry) => card(!world ? "" : Worlds.byId[world] && found(world) ? world : "?").push(entry);
  for (const kind of ["boss", "level"] as const) for (const s of data[kind] || []) {
    const level = /^level-(.+)-(\d)\.mp3$/.exec(s.file), boss = /^(.+?)(?:-p(\d))?\.mp3$/.exec(s.file);
    add(level ? level[1] : boss![1], { ...s, order: level ? 100 + +level[2]! : +(boss![2] || 1), role: level ? `Level ${level[2]}` : `Boss, Phase ${boss![2] || 1}` });
  }
  for (const s of data.composed || []) {
    const phase = /^Phase (\d)$/.exec(s.role);
    add(s.world, { ...s, composed: true, order: phase ? +phase[1]! : 200, role: phase ? `Boss, ${s.role}` : s.role });
  }
  const order: [string, string][] = [
    ...Worlds.list.filter(w => worlds.has(w.id)).sort((a, b) => Worlds.place(a.id) - Worlds.place(b.id)).map(w => [w.id, w.name] as [string, string]),
    ...(worlds.has("?") ? [["?", "Secret Worlds"] as [string, string]] : []),
    ...(worlds.has("") ? [["", "The Story"] as [string, string]] : []),
  ];
  return (
    <div className="cr-worlds">
      {order.map(([key, name]) => (
        <div className="cr-world-card" key={key}>
          <h3>{name}</h3>
          <ul className="cr-songs">
            {worlds.get(key)!.sort((a, b) => (key === "?" ? 0 : a.order - b.order)).map((s, i) => (
              <li key={i}>
                <i>{key === "?" ? "" : s.role}</i>
                <b>{s.composed ? <span>{s.title}</span> : <Link text={s.title} href={/^https:/.test(s.page!) ? s.page! : "https://opengameart.org/content/" + s.page} />}</b>
                <span>{s.composed ? "Composed by Claude" + (s.on ? ", " + s.on : "") : s.author + (s.license ? " · " + s.license : "")}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Roll({ data }: { data: MusicData }) {
  const nc = <Link text="CC BY-NC-SA 4.0" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" />;
  return (
    <div className="cr-roll">
      <div className="cr-logo" aria-hidden="true">{"SCHMOLL".split("").map((ch, i) => <i key={i}>{ch}</i>)}</div>
      <h1 className="cr-title">Schmoll Crossword</h1>
      <Section title="Made By">
        <Line role="Created by" name="Miles D'Antonio" />
        <Line role="Assisted by" name="Claude, an AI model by Anthropic" />
        <Note>Claude assisted with the code, worlds, bosses, story and clues.</Note>
      </Section>
      <Section title="Word List">
        <Line role="SCOWL" name="Kevin Atkinson" />
        <Line role="Spread the Word(list)" name="Brooke Husic and Enrique Henestroza Anguiano" />
        <Note>{"Adapted and shared under "}{nc}{". The puzzles and clues made from it are shared the same way, so the game stays free and non-commercial. SCOWL's own notice ships with the list."}</Note>
      </Section>
      <Section title="Music">
        <Music data={data} />
        <Note>{"Music composed for the game is played with the "}<Link text="GeneralUser GS" href="https://schristiancollins.com/generaluser.php" />{" SoundFont by S. Christian Collins."}</Note>
      </Section>
      <Section title="Sound Effects">
        <Line role="" name="Kenney" />
        <Note>Impact, Interface, UI Audio, Casino Audio, Sci-fi, RPG Audio and Music Jingles packs.</Note>
        <Note>Most other sounds are made live in code.</Note>
      </Section>
      <Section title="Animation Libraries">
        <Line role="Rive web runtime" name="Rive (MIT)" />
        <Line role="Motion" name="Motion B.V. (MIT)" />
        <Note>The animations they play are made for this game.</Note>
      </Section>
      <Section title="Fonts">
        <Note>Nunito, Caveat, Patrick Hand, Orbitron, Exo 2, Fredoka, Press Start 2P, VT323, Quicksand, Patua One, Baloo 2, Lilita One, IM Fell English SC, Courier Prime, Bungee, Comfortaa, Rye, Russo One, Share Tech Mono, Shrikhand, Pacifico, Josefin Sans and Cinzel.</Note>
        <Note>All under the SIL Open Font License, served from this site.</Note>
      </Section>
      <Section title="Licenses">
        <Note>{"Code: MIT License, © 2026 Miles D'Antonio. "}<Link text="Source on GitHub" href="https://github.com/milesjdantonio/SchmollCrossword" />{"."}</Note>
        <Note>{"Word lists, puzzles and clues: "}{nc}{". Fonts: SIL Open Font License."}</Note>
        <Note>
          {"Music and sound effects: public domain (CC0 1.0), except the songs marked above with their license: "}
          <Link text="CC BY 3.0" href="https://creativecommons.org/licenses/by/3.0/" />{", "}
          <Link text="CC BY 4.0" href="https://creativecommons.org/licenses/by/4.0/" />{", "}
          <Link text="OGA-BY 3.0" href="https://static.opengameart.org/OGA-BY-3.0.txt" />{" and one "}
          <Link text="CC BY-SA 4.0" href="https://creativecommons.org/licenses/by-sa/4.0/" />
          {". We cut, looped and mastered them for the game. Our edited copy of the CC BY-SA one is shared under CC BY-SA 4.0 too. Composed music: MIT."}
        </Note>
        <Note>Schmoll Crossword is an independent project, not affiliated with any newspaper or puzzle publisher.</Note>
      </Section>
      <Section title="Thank You"><Note>For playing.</Note></Section>
      <div className="cr-end" />
    </div>
  );
}
