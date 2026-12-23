// The Campaign, leaderboard, Achievements and History tabs.
import { formatDate } from "../../core/dates";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CampaignRecord, Achievement } from "../../legacy/globals";
import { DIFFS, dayOf, keyDate, NAME, num, plural } from "./model";
import { Badge, Empty, Panel, Ring, vars } from "./parts";
import type { PageData } from "./Stats";

export function CampaignTab() {
  const [record, setRecord] = useState<CampaignRecord | "failed" | null>(null);
  useEffect(() => {
    let here = true;
    Campaign.statsRecord().then(c => { if (here) setRecord(c); }, () => { if (here) setRecord("failed"); });
    return () => { here = false; };
  }, []);

  if (record === null) return <div className="st-campaign"><Empty text="Loading…" /></div>;
  if (record === "failed") return <div className="st-campaign"><Empty text="The campaign couldn't be loaded. Check your connection." /></div>;

  const open = record.worlds.filter(w => !w.locked);
  const levels = open.flatMap(w => w.levels);
  const done = levels.filter(l => l.done);
  const stars = levels.reduce((a, l) => a + l.stars, 0);
  const bosses = open.filter(w => w.beaten).length;
  return (
    <div className={"st-campaign" + (record.glitched ? " glitched-counts" : "")}>
      <Panel title="The Campaign">
        <div className="st-rings">
          <Ring share={done.length / (levels.length || 1)} big={`${done.length}/${levels.length}`} small="Levels Cleared" />
          <Ring share={stars / (levels.length * 3 || 1)} big={`${stars}/${levels.length * 3}`} small="Stars" />
          <Ring share={bosses / (open.length || 1)} big={`${bosses}/${open.length}`} small="Bosses Beaten" />
        </div>
        <div className="st-camp-foot">
          <span>{`${num(record.coins)} Coins`}</span>
          <a className="btn primary" href="#campaign">Open the Campaign</a>
        </div>
      </Panel>
      <Panel title="Worlds">
        <div className="st-worlds">
          {record.worlds.map((w, i) => {
            if (w.locked) {
              return (
                <div className="st-world unseen secret" key={`locked-${i}`}>
                  <div className="st-boss st-unknown" aria-hidden="true">?</div>
                  <div className="st-world-text"><b>{"<Secret>"}</b></div>
                </div>
              );
            }
            const got = w.levels.reduce((a, l) => a + l.stars, 0);
            const cleared = w.levels.filter(l => l.done).length;
            return (
              <div key={w.world} className={"st-world" + (w.beaten ? " beaten" : cleared ? " going" : " unseen") + (w.glitched ? " glitched-world" : "")} style={vars({ "--wc": w.color })}>
                <div className="st-boss" dangerouslySetInnerHTML={{ __html: Campaign.bossSvg(w.world) }} />
                <div className="st-world-text">
                  <b>{w.name}</b>
                  <small>{w.beaten ? `${w.boss} Beaten` : w.boss}</small>
                  <div className="st-pips" role="img" aria-label={`${cleared} of ${w.levels.length} levels cleared, ${got} stars`}>
                    {w.levels.map(l => (
                      <i key={l.level} data-s={l.done ? l.stars : ""} title={`${l.level === 5 ? "Boss" : "Level " + l.level}: ${l.done ? l.stars + " of 3 stars" : "not cleared"}`} />
                    ))}
                  </div>
                  <span>{`${got} of ${w.levels.length * 3} Stars`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

/** The world and friends leaderboards are drawn by the leaderboard script into this card. */
export function LeaderboardTab({ friends }: { friends: boolean }) {
  const card = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (friends) Leaderboard.drawFull(card.current!, { friends: true });
    else Leaderboard.drawFull(card.current!);
  }, [friends]);
  return <article className="card leaderboard-card st-panel" id={friends ? "stats-friends" : "stats-leaderboard"} ref={card} />;
}

const GROUPS: [string, (a: Achievement) => boolean][] = [
  ["Dailies", a => !a.campaign && !a.id.startsWith("t-")],
  ["Time", a => a.id.startsWith("t-")],
  ["Campaign", a => !!a.campaign && !a.secret],
  ["Secrets", a => !!a.secret],
];

export function AchievementsTab({ d }: { d: PageData }) {
  const unlocked = d.ach.unlocked;
  const list = Achievements.LIST;
  const got = list.filter(a => unlocked[a.id]).length;
  const groups = GROUPS.map(([name, test]) => {
    const members = list.filter(test);
    return { name, members, got: members.filter(a => unlocked[a.id]).length };
  });
  const latest = list.filter(a => unlocked[a.id]).sort((a, b) => unlocked[b.id]!.localeCompare(unlocked[a.id]!)).slice(0, 4);
  return (
    <>
      <Panel title="Your Collection" note={`${got} of ${list.length}`}>
        <div className="st-rings four">
          {groups.map(g => <Ring key={g.name} share={g.got / (g.members.length || 1)} big={`${g.got}/${g.members.length}`} small={g.name} />)}
        </div>
      </Panel>
      {latest.length > 0 && (
        <Panel title="Latest">
          <div className="st-badges">{latest.map(a => <Badge key={a.id} a={a} when={unlocked[a.id]} />)}</div>
        </Panel>
      )}
      {groups.map(g => (
        <Panel key={g.name} title={g.name} note={`${g.got} of ${g.members.length}`}>
          <div className="st-badges">
            {[...g.members].sort((a, b) => Number(!!unlocked[b.id]) - Number(!!unlocked[a.id])).map(a => <Badge key={a.id} a={a} when={unlocked[a.id]} />)}
          </div>
        </Panel>
      ))}
    </>
  );
}

export function HistoryTab({ d, shown, onMore }: { d: PageData; shown: number; onMore: () => void }) {
  if (!d.keys.length) {
    return <Panel title="History"><Empty id="no-history" text="No dailies solved yet. Today's puzzles are ready when you are." /></Panel>;
  }
  const days = [...new Set(d.keys.map(dayOf))];
  return (
    <Panel title="History" note={`${days.length} ${plural(days.length, "Day", "Days")}`}>
      <div className="st-days">
        {days.slice(0, shown).map(day => {
          const sum = DIFFS.reduce((a, k) => {
            const r = d.all[`${day}-${k}`];
            return a + (r && !r.surrendered ? r.points || 0 : 0);
          }, 0);
          return (
            <div className="st-past" key={day}>
              <div className="st-past-day">
                <b>{formatDate(keyDate(day), { weekday: "short", month: "short", day: "numeric" })}</b>
                <small>{keyDate(day).getFullYear()}</small>
              </div>
              <div className="st-past-row">
                {DIFFS.map(k => {
                  const r = d.all[`${day}-${k}`];
                  return (
                    <span key={k} className={"st-past-cell" + (r ? (r.surrendered ? " gave" : " done") : "")} title={NAME[k]}>
                      <small>{NAME[k]}</small>
                      <b>{!r ? "–" : r.surrendered ? "Revealed" : typeof r.seconds === "number" ? U.fmtTime(Math.round(r.seconds)) : "Solved"}</b>
                      <em>{r && !r.surrendered ? `${r.points || 0} pts` : ""}</em>
                    </span>
                  );
                })}
              </div>
              <b className="st-past-sum">{`${num(sum)} pts`}</b>
            </div>
          );
        })}
      </div>
      <button type="button" className="btn st-more" hidden={days.length <= shown} onClick={onMore}>Show Older</button>
    </Panel>
  );
}
