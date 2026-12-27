// The parts of Home that app.ts fills, drawn with React: the greeting, headline fact, date and status lines, the
// countdown, the streak, the week and the latest achievements. Home's cards are the page's own markup (web/index.html), and the others in it are drawn by
// their own scripts (campaign, boss, quests, leaderboard), so each part here is a root of its own.
import { screen } from "../../legacy/screen";

const countdown = screen("countdown");
const streak = screen("home-streak");
const freezes = screen("home-freeze");
const week = screen("home-week");
const achievements = screen("home-ach");
const lines = {
  "greeting": screen("greeting"),
  "hello-fact": screen("hello-fact"),
  "today-date": screen("today-date"),
  "daily-status": screen("daily-status"),
};

export interface WeekDay { key: string; today: boolean; future: boolean; solved: number; frozen?: boolean; title: string; letter: string }

export const homeScreen = {
  /** One of the lines of text. Saying the same thing again writes nothing to the page. */
  line(id: keyof typeof lines, text: string): void {
    lines[id](text);
  },
  countdown(left: string): void {
    countdown(<>New Puzzles in <b>{left}</b></>);
  },
  streak({ current, best }: { current: number; best: number }): void {
    streak(
      <>
        <b className="sf-num">{String(current)}</b>
        <span className="sf-label">Day Streak</span>
        <span className="sf-best">{`Best ${best}`}</span>
      </>,
    );
  },
  /** The streak freezes: how many, whether they're on, and (when a streak is waiting for one) the way to use it. */
  freezes({ n, on, save, open }: { n: number; on: boolean; save: number; open: () => void }): void {
    freezes(
      <button type="button" className={"sf-ice" + (n ? "" : " none") + (save ? " now" : "")} onClick={open} aria-haspopup="dialog">
        <i aria-hidden="true">❄</i>
        <b>{n === 1 ? "1 Streak Freeze" : `${n || "No"} Streak Freezes`}</b>
        <span>{save ? `Save Your ${save}-Day Streak` : !n ? "Get One" : on ? "Protecting Your Streak" : "Off"}</span>
      </button>,
    );
  },
  week(days: WeekDay[]): void {
    week(days.map(d => (
      <div key={d.key} className={"wk-day" + (d.today ? " today" : "") + (d.future ? " future" : "") + (d.frozen ? " frozen" : "")} data-n={d.solved} title={d.title}>
        <span>{d.letter}</span>
        <i>{d.solved ? String(d.solved) : d.frozen ? "❄" : ""}</i>
      </div>
    )));
  },
  achievements(won: boolean, shown: { id: string; name: string; desc: string }[], count: string): void {
    achievements(
      <>
        <p className="ha-head"><span>{won ? "Latest Achievements" : "Next Achievements"}</span><span className="ha-count">{count}</span></p>
        <ul className="ha-list">
          {shown.map(a => <li key={a.id} className={won ? "got" : ""}><b>{a.name}</b><small>{a.desc}</small></li>)}
        </ul>
      </>,
    );
  },
};
