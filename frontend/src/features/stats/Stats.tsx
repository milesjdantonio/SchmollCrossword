// The Stats screen: a player card (your hero, streak, points and rank) over five tabs. Everything comes from what
// this browser has saved; only the leaderboard tabs ask the server. Looks come from web/css/stats.css.
import * as freezes from "../../game/freezes";
import { openFreezes } from "../home/freezes";
import { formatDate } from "../../core/dates";
import { type KeyboardEvent, memo, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { screen } from "../../legacy/screen";
import { type Diff, dayOf, gather, type Gathered, num, rankFor, summary } from "./model";
import { Overview } from "./Overview";
import { AchievementsTab, CampaignTab, HistoryTab } from "./Pages";
import { Count, vars } from "./parts";
import { Times } from "./Times";

const TABS = [
  ["overview", "Overview"], ["times", "Times"], ["campaign", "Campaign"], ["achievements", "Achievements"], ["history", "History"],
] as const;
type Tab = (typeof TABS)[number][0];
const isTab = (id: string): id is Tab => TABS.some(([t]) => t === id);

export interface PageData extends Gathered {
  streaks: { current: number; best: number };
  today: string;
  ach: { unlocked: Record<string, string> };
}

// kept between visits, as before
const remembered: { tab: Tab; times: Diff } = { tab: "overview", times: "easy" };
let visit = 0;
const render = screen("stats-view");

function draw(): void {
  const gathered = gather(Game.scores() as Gathered["all"]);
  const data: PageData = { ...gathered, streaks: freezes.streaks(gathered.all), today: dayKey(new Date()), ach: Achievements.load() };
  // a new visit is a new page: numbers count up again and every panel arrives
  render(<Stats key={++visit} data={data} />);
}

export const statsPage = {
  draw,
  /** The tab to open the next time the screen is drawn. */
  want(id: string) {
    if (isTab(id)) remembered.tab = id;
  },
};

function Stats({ data }: { data: PageData }) {
  const [tab, setTab] = useState<Tab>(remembered.tab);
  const [times, setTimes] = useState<Diff>(remembered.times);
  const [shownDays, setShownDays] = useState(14);
  const bar = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

  // the page-turn animation, on every tab shown
  useLayoutEffect(() => { U.restart(body.current!, "turn"); }, [tab]);

  const show = (id: Tab) => {
    remembered.tab = id;
    flushSync(() => setTab(id));
  };
  const arrows = (e: KeyboardEvent) => {
    const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!move) return;
    e.preventDefault();
    const next = TABS[(TABS.findIndex(([id]) => id === tab) + move + TABS.length) % TABS.length]![0];
    show(next);
    bar.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };

  return (
    <>
      <header className="page-head">
        <h1>Your Stats</h1>
        <p className="page-sub">{summary(data, data.today, data.streaks.current)}</p>
      </header>
      <PlayerCard d={data} />
      <div className="st-tabs" role="tablist" aria-label="Stats pages" ref={bar} onKeyDown={arrows}>
        {TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"st-tab-" + id}
            data-tab={id}
            aria-controls="st-body"
            aria-selected={id === tab}
            tabIndex={id === tab ? 0 : -1}
            onClick={() => { if (id !== tab) { Sound.play("select"); show(id); } }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="st-body" id="st-body" role="tabpanel" aria-labelledby={"st-tab-" + tab} ref={body}>
        {tab === "overview" ? <Overview d={data} />
          : tab === "times" ? <Times d={data} kind={times} onKind={k => { remembered.times = k; setTimes(k); }} />
          : tab === "campaign" ? <CampaignTab />
          : tab === "achievements" ? <AchievementsTab d={data} />
          : <HistoryTab d={data} shown={shownDays} onMore={() => setShownDays(n => n + 30)} />}
      </div>
    </>
  );
}

// drawn once a visit, as before: changing tabs leaves it (and your hero's movement) alone
const PlayerCard = memo(function PlayerCard({ d }: { d: PageData }) {
  const look = Campaign.hero();
  const name = Leaderboard.myName() || look?.name || "Your Record";
  const rank = rankFor(d.points);
  const mine = Collection.look();
  const banner = useRef<HTMLDivElement>(null);
  const nameRow = useRef<HTMLDivElement>(null);

  // your banner and icon are drawn by the cosmetics script
  useLayoutEffect(() => {
    if (mine.banner && banner.current) {
      banner.current.replaceChildren(Cosmetics.banner(mine.banner, { live: true }));
      Cosmetics.sharpen(banner.current);
    }
    if (!mine.icon) return;
    const icon = Cosmetics.icon(mine.icon, { live: true });
    nameRow.current?.prepend(icon);
    return () => icon.remove();
  }, [mine.banner, mine.icon]);

  const now = new Date();
  const done = new Set(d.solved.map(dayOf));
  const iced = new Set(freezes.read().days);
  const week = Array.from({ length: 7 }, (_, w) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + w);
    const key = dayKey(day);
    return (
      <i
        key={key}
        className={"st-day" + (done.has(key) ? " done" : iced.has(key) ? " iced" : "") + (key === d.today ? " today" : "") + (day > now ? " future" : "")}
        title={formatDate(day, { weekday: "long" }) + (done.has(key) ? ": solved" : iced.has(key) ? ": streak freeze" : "")}
      >
        <span>{formatDate(day, { weekday: "narrow" })}</span>
      </i>
    );
  });
  const ice = freezes.read().n;
  const face = look ? Hero.svg(look) : `<span class="st-face-logo">${["S", "C", "", "R"].map(c => `<i>${c}</i>`).join("")}</span>`;

  // the banner is its own strip along the top, so nothing sits on its art
  return (
    <article className={"card st-hero" + (mine.banner ? " has-banner" : "")}>
      {mine.banner ? <div className="st-banner" ref={banner} /> : null}
      <div className="st-who">
        <div className="st-face" dangerouslySetInnerHTML={{ __html: face }} />
        <div className="st-id">
          <div className="st-name" ref={nameRow}><h2>{name}</h2></div>
          <span className="st-rank">{rank.name}</span>
        </div>
      </div>
      <div className="st-streak">
        <div className={"st-flame" + (d.streaks.current ? " lit" : "") + (d.streaks.current > 99 ? " long" : "")}>
          <i className="st-fire" aria-hidden="true" />
          <Count className="st-flame-n" value={d.streaks.current} delay={60} />
        </div>
        <div>
          <small>{`Day Streak · Best ${d.streaks.best}`}</small>
          <div className="st-week">{week}</div>
          <button type="button" className={"sf-ice" + (ice ? "" : " none")} aria-haspopup="dialog" onClick={() => openFreezes(draw)}>
            <i aria-hidden="true">❄</i><b>{ice === 1 ? "1 Streak Freeze" : `${ice || "No"} Streak Freezes`}</b>
          </button>
        </div>
      </div>
      <div className="st-score">
        <small>Total Points</small>
        <Count className="st-points" value={d.points} delay={120} />
        <div className="st-bar" role="img" aria-label={rank.next ? `${num(rank.next[0] - d.points)} points to ${rank.next[1]}` : "Top rank"}>
          <i style={vars({ "--w": (rank.share * 100).toFixed(1) + "%" })} />
        </div>
        <span className="st-next">{rank.next ? `${num(rank.next[0] - d.points)} to ${rank.next[1]}` : "Top Rank Reached"}</span>
      </div>
    </article>
  );
});
