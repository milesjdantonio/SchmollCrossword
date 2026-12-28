// Overview: today's five, a few totals, the year as a crossword-like grid, records and the next achievements.
import { formatDate } from "../../core/dates";
import { useLayoutEffect, useRef, useState } from "react";
import { average, DIFFS, type Gathered, longDate, NAME, num, PUZZLE_DIFFS, dayOf, plural, secondsOf, timesFor } from "./model";
import { Badge, Empty, Figure, Panel, vars } from "./parts";
import type { PageData } from "./Stats";

export function Overview({ d }: { d: PageData }) {
  const todays = DIFFS.map(k => d.all[`${d.today}-${k}`]);
  const doneToday = todays.filter(r => r && !r.surrendered).length;
  const times = d.solved.map(k => d.all[k]!.seconds).filter((s): s is number => typeof s === "number");
  const next = Achievements.LIST.filter(a => !a.secret && !d.ach.unlocked[a.id]).slice(0, 3);
  const time = (s: number) => U.fmtTime(Math.round(s));
  return (
    <>
      <Panel title="Today" note={`${doneToday} of 5`}>
        <div className="st-today">
          {DIFFS.map((k, i) => {
            const r = todays[i];
            const ok = r && !r.surrendered;
            return (
              <a key={k} className={"st-slot" + (ok ? " done" : r ? " gave" : "")} href="#daily">
                <b>{NAME[k][0]}</b>
                <small>{NAME[k]}</small>
                <span>{ok ? (typeof r.seconds === "number" ? time(r.seconds) : "Solved") : r ? "Revealed" : "Not Yet"}</span>
              </a>
            );
          })}
        </div>
      </Panel>
      <div className="st-figures">
        <Figure value={num(d.solved.length)} label={plural(d.solved.length, "Daily Solved", "Dailies Solved")} />
        <Figure value={times.length ? time(Math.min(...times)) : "–"} label="Best Time" />
        <Figure value={times.length ? time(average(times)) : "–"} label="Average Time" />
        <Figure value={num(Object.keys(d.ach.unlocked).length)} label="Achievements" sub={`of ${Achievements.LIST.length}`} />
      </div>
      <Heatmap d={d} today={d.today} />
      <div className="st-two">
        <Panel title="Records">
          <div className="st-records">{records(d).map(([label, value, sub]) => <Figure key={label} value={value} label={label} sub={sub} />)}</div>
        </Panel>
        <Panel title="Up Next" note="Achievements">
          {next.length
            ? <div className="st-badges one">{next.map(a => <Badge key={a.id} a={a} when={undefined} />)}</div>
            : <Empty text="Every achievement is yours." />}
        </Panel>
      </div>
    </>
  );
}

function records(d: Gathered): [string, string, string][] {
  const time = (s: number) => U.fmtTime(Math.round(s));
  const list: [string, string, string][] = PUZZLE_DIFFS.map(k => {
    const keys = timesFor(d, k);
    const times = secondsOf(d, keys);
    const best = times.length ? keys[times.indexOf(Math.min(...times))] : undefined;
    return [`Fastest ${NAME[k]}`, best ? time(d.all[best]!.seconds!) : "–", best ? longDate(best) : "Not solved yet"];
  });
  const boss = d.solved.filter(k => d.all[k]!.difficulty === "boss").sort((a, b) => (d.all[b]!.points || 0) - (d.all[a]!.points || 0))[0];
  list.push(["Best Boss", boss ? `${d.all[boss]!.points} pts` : "–", boss ? longDate(boss) : "Not beaten yet"]);
  const perDay: Record<string, number> = {};
  for (const k of d.solved) perDay[dayOf(k)] = (perDay[dayOf(k)] || 0) + (d.all[k]!.points || 0);
  const bestDay = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0];
  list.push(["Best Day", bestDay ? `${bestDay[1]} pts` : "–", bestDay ? longDate(bestDay[0]) : "Not yet"]);
  return list;
}

const weeksFor = (width: number) => Math.max(12, Math.min(53, Math.floor((width || 700) / 22)));
// the width last seen, so the next visit starts with the right number of weeks
let lastWidth = 0;
const hint = () => (U.touch() ? "Tap a square to see its day." : "Point at a square to see its day.");

/** A year of days drawn like a crossword: darker squares are days with more dailies solved. */
function Heatmap({ d, today }: { d: Gathered; today: string }) {
  const grid = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(() => weeksFor(lastWidth));
  const [tip, setTip] = useState(hint);

  // as many weeks as fit: the width arrives after the browser's own layout
  useLayoutEffect(() => {
    if (!window.ResizeObserver) return;
    const watcher = new ResizeObserver(([entry]) => {
      const width = Math.round(entry!.contentRect.width);
      if (!width) return;
      lastWidth = width;
      setWeeks(weeksFor(width));
    });
    watcher.observe(grid.current!);
    return () => watcher.disconnect();
  }, []);

  const per: Record<string, number> = {};
  for (const k of d.solved) per[dayOf(k)] = (per[dayOf(k)] || 0) + 1;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - (weeks - 1) * 7);
  let month = -1;
  const columns = Array.from({ length: weeks }, (_, w) => {
    const first = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7);
    const after = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 7);
    const labelled = first.getMonth() !== month && (w > 0 || after.getMonth() === first.getMonth());
    month = first.getMonth();
    return (
      <div className="st-heat-col" key={dayKey(first)}>
        <span className="st-heat-month">{labelled ? formatDate(first, { month: "short" }) : ""}</span>
        {Array.from({ length: 7 }, (_, i) => {
          const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
          const key = dayKey(day);
          const n = Math.min(5, per[key] || 0);
          return <i key={key} className={"st-heat-cell" + (day > now ? " future" : "") + (key === today ? " today" : "")} data-n={n} data-tip={`${longDate(key)}: ${n} solved`} />;
        })}
      </div>
    );
  });

  return (
    <article className="card st-panel">
      <header className="card-head">
        <h2>{weeks >= 52 ? "Your Year" : `Last ${weeks} Weeks`}</h2>
        <span className="kicker st-heat-key">{[0, 1, 2, 3, 4, 5].map(n => <i key={n} data-n={n} />)}{" 0–5 Solved"}</span>
      </header>
      <div
        className="st-heat"
        ref={grid}
        style={vars({ "--weeks": weeks })}
        onPointerOver={e => { const t = (e.target as HTMLElement).dataset.tip; if (t) setTip(t); }}
        onPointerLeave={() => setTip(hint())}
      >
        {columns}
      </div>
      <p className="st-heat-tip" aria-live="polite">{tip}</p>
    </article>
  );
}
