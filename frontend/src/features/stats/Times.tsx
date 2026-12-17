// Times: one difficulty's solves as a line, best and average side by side, solving habits and the hardest solves.
import { type PointerEvent, useState } from "react";
import { average, dayOf, type Diff, DIFFS, hardest, keyDate, longDate, NAME, plural, scale, secondsOf, shortDate, timesFor } from "./model";
import { Empty, Figure, Panel, Ring, vars } from "./parts";
import type { PageData } from "./Stats";

const time = (s: number) => U.fmtTime(Math.round(s));

export function Times({ d, kind, onKind }: { d: PageData; kind: Diff; onKind: (k: Diff) => void }) {
  const rows = DIFFS.map(k => {
    const t = secondsOf(d, timesFor(d, k));
    return { k, n: t.length, best: t.length ? Math.min(...t) : 0, avg: average(t) };
  });
  const max = Math.max(60, ...rows.map(r => r.avg));
  return (
    <>
      <Panel title="Your Times" note="Last 40 Solves">
        <div className="st-pick" role="group" aria-label="Puzzle kind">
          {DIFFS.map(k => (
            <button key={k} type="button" aria-pressed={k === kind} onClick={() => { onKind(k); Sound.play("select"); }}>{NAME[k]}</button>
          ))}
        </div>
        <div><Trend key={kind} d={d} kind={kind} /></div>
      </Panel>
      <Panel title="Best and Average">
        <div className="st-compare">
          {rows.map(r => (
            <div className="st-cmp" key={r.k}>
              <b>{NAME[r.k]}</b>
              <div className="st-cmp-bar">
                <i className="avg" style={vars({ "--w": ((r.avg / max) * 100).toFixed(1) + "%" })} />
                <i className="best" style={vars({ "--w": ((r.best / max) * 100).toFixed(1) + "%" })} />
              </div>
              <span>{r.n ? `Best ${time(r.best)} · Average ${time(r.avg)}` : "No solves yet"}</span>
            </div>
          ))}
        </div>
      </Panel>
      <div className="st-two">
        <Habits d={d} />
        <Hardest d={d} />
      </div>
    </>
  );
}

/** Solve times oldest to newest: a line, its average, and your best marked. */
function Trend({ d, kind }: { d: PageData; kind: Diff }) {
  const [at, setAt] = useState<number | null>(null);
  // the tip keeps its place while hidden
  const [last, setLast] = useState(0);
  const keys = timesFor(d, kind).slice(-40);
  if (!keys.length) return <Empty text={`No ${NAME[kind]} solves yet.`} />;
  const t = secondsOf(d, keys);
  const avg = average(t);
  const best = Math.min(...t);
  const bestAt = t.lastIndexOf(best);
  const { step, top } = scale(t);
  const x = (i: number) => (t.length === 1 ? 50 : (i / (t.length - 1)) * 100);
  const y = (v: number) => 100 - (v / top) * 100;
  const line = t.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(" ");
  const grid: number[] = [];
  for (let v = 0; v <= top; v += step) if (top / step <= 5 || v % (step * 2) === 0) grid.push(v);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (t.length - 1));
    setAt(i);
    setLast(i);
  };

  return (
    <>
      <div className="st-figures small">
        <Figure value={time(best)} label="Best" sub={longDate(keys[bestAt]!)} />
        <Figure value={time(avg)} label="Average" />
        <Figure value={time(t[t.length - 1]!)} label="Latest" sub={longDate(keys[keys.length - 1]!)} />
        <Figure value={String(t.length)} label={plural(t.length, "Solve", "Solves")} sub="Shown" />
      </div>
      <div className="st-chart" role="img" aria-label={`${NAME[kind]} times, oldest to newest. Best ${time(best)}, average ${time(avg)}.`}>
        <div className="st-plot">
          {grid.map(v => <i key={v} className="st-grid" style={{ top: y(v) + "%" }}><span>{time(v)}</span></i>)}
          <span className="st-line">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {t.length > 1 && <><path className="st-area" d={`${line} L100 100 L0 100 Z`} /><path className="st-stroke" d={line} vectorEffect="non-scaling-stroke" /></>}
            </svg>
          </span>
          <i className="st-avg" style={{ top: y(avg) + "%" }}><span>{`Average ${time(avg)}`}</span></i>
          {t.map((v, i) => <i key={keys[i]} className={"st-dot" + (i === bestAt ? " best" : "")} style={{ left: x(i) + "%", top: y(v) + "%" }} />)}
          <div className="st-hit" onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} />
          <div className={"st-tip" + (x(last) > 70 ? " flip" : "")} hidden={at === null} style={{ left: x(last) + "%", top: y(t[last]!) + "%" }}>
            <b>{time(t[last]!)}</b>
            <span>{longDate(keys[last]!)}</span>
          </div>
        </div>
      </div>
      <div className="st-axis"><span>{shortDate(keys[0]!)}</span><span>{shortDate(keys[keys.length - 1]!)}</span></div>
    </>
  );
}

function Habits({ d }: { d: PageData }) {
  const days = [...new Set(d.keys.map(dayOf))].sort();
  const first = days[0];
  const since = first ? Math.round((keyDate(d.today).getTime() - keyDate(first).getTime()) / 864e5) + 1 : 0;
  const full = days.filter(day => DIFFS.every(k => d.all[`${day}-${k}`] && !d.all[`${day}-${k}`]!.surrendered)).length;
  const noHint = d.puzzles.filter(k => !d.all[k]!.checked && !d.all[k]!.revealed).length;
  const sum = (field: "checked" | "revealed") => d.keys.reduce((a, k) => a + (d.all[k]![field] || 0), 0);
  const counted = d.keys.filter(k => typeof d.all[k]!.mistakes === "number");
  const practice = Object.values(Game.archiveRecords()).filter(r => !r!.surrendered).length;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + "%" : "–");
  const rows: [string, string][] = [
    ["All Five in a Day", String(full)],
    ["Squares Checked", String(sum("checked"))],
    ["Squares Revealed", String(sum("revealed"))],
    ["Mistakes per Puzzle", counted.length ? (counted.reduce((a, k) => a + d.all[k]!.mistakes!, 0) / counted.length).toFixed(1) : "–"],
    ["Given Up", String(d.keys.filter(k => d.all[k]!.surrendered).length)],
    ["Archive Practice", String(practice)],
  ];
  return (
    <Panel title="How You Solve" note="Saved in This Browser">
      <div className="st-rings">
        <Ring share={since ? days.length / since : 0} big={pct(days.length, since)} small="Days Played" />
        <Ring share={d.puzzles.length ? noHint / d.puzzles.length : 0} big={pct(noHint, d.puzzles.length)} small="No-Hint Solves" />
        <Ring share={d.keys.length ? d.solved.length / d.keys.length : 0} big={pct(d.solved.length, d.keys.length)} small="Finished" />
      </div>
      <dl className="st-list">{rows.map(([label, value]) => [<dt key={label}>{label}</dt>, <dd key={label + "-value"}>{value}</dd>])}</dl>
    </Panel>
  );
}

/** The solves furthest over your own average (each can be replayed from the Archive). */
function Hardest({ d }: { d: PageData }) {
  const list = hardest(d);
  return (
    <Panel title="Hardest for You" note="Next to Your Average">
      {list.length ? (
        <ol className="st-hardest">
          {list.map(({ key, over }) => {
            const r = d.all[key]!;
            const diff = r.difficulty as Diff;
            const day = keyDate(key);
            const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
            return (
              <li key={key}>
                <span><b>{`${NAME[diff]} · ${longDate(key)}`}</b><small>{`${time(r.seconds!)}, ${time(over)} over your average`}</small></span>
                {dayOf(key) < d.today && <button type="button" className="btn small" onClick={() => Game.playPast(date, diff)}>Replay</button>}
              </li>
            );
          })}
        </ol>
      ) : <Empty text="Solve a few at the same difficulty to see which ones gave you the most trouble." />}
    </Panel>
  );
}
