// The Daily Archive (#archive): a month calendar of every earlier day's dailies, to replay for practice (no points,
// no streak). Playing one opens #past (the game's playPast). Looks come from web/css/pages.css.
import { type CSSProperties, type KeyboardEvent, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { create } from "zustand";
import { screen, withIcon } from "../../legacy/screen";
import { addDays, type Day, firstUnfinished, KINDS, longDay, monthsWithDays, type Records, SIZE, stateOf } from "./state";

interface ArchiveStore {
  days: Day[] | null;
  error: unknown;
  month: string;
  picked: string;
  /** Counts visits: scores live outside React, so a new visit has to draw them again. */
  visit: number;
}

export const useArchive = create<ArchiveStore>(() => ({ days: null, error: null, month: "", picked: "", visit: 0 }));

const records: Records = {
  score: key => Game.scores()[key],
  practice: key => Game.archiveRecords()[key],
  saved: slot => Game.savedSlot(slot),
  time: seconds => U.fmtTime(seconds),
};

let loading: Promise<Day[]> | null = null;

function load(): Promise<Day[]> {
  const known = useArchive.getState().days;
  if (known) return Promise.resolve(known);
  loading ??= U.fetchJson<{ days?: Day[] }>("/api/archive/days")
    .then(reply => reply?.days ?? [])
    .finally(() => { loading = null; });
  return loading;
}

/** The day and month to show once the days are known. */
function settle(days: Day[]) {
  const { picked, month } = useArchive.getState();
  if (!days.length) return { days };
  const day = picked && days.some(d => d.date === picked) ? picked : firstUnfinished(days, records);
  return { days, picked: day, month: month || day.slice(0, 7) };
}

const draw = screen("archive-view");

async function show(): Promise<void> {
  const known = useArchive.getState().days;
  useArchive.setState({ error: null, visit: useArchive.getState().visit + 1, ...(known ? settle(known) : {}) });
  draw(<Archive />);
  if (known) return;
  try {
    const days = await load();
    // like the old page: leaving while it loads keeps the days for next time but draws nothing
    flushSync(() => useArchive.setState(settle(days)));
  } catch (error) {
    if (U.view() === "archive") flushSync(() => useArchive.setState({ error }));
  }
}

export const archive = { show };

function Archive() {
  const { days, error, month, picked } = useArchive();
  const calendar = useRef<HTMLDivElement>(null);
  const dayCard = useRef<HTMLElement>(null);
  const byDate = new Map((days ?? []).map(d => [d.date, d.kinds]));
  const ready = !error && !!days?.length;

  let done = 0, total = 0;
  for (const d of days ?? []) for (const k of d.kinds) { total++; if (stateOf(d.date, k, records).done) done++; }

  const months = monthsWithDays(days ?? []);
  const at = months.indexOf(month);
  const step = (by: number) => {
    const next = months[at + by];
    if (!next) return;
    Sound.play("select");
    useArchive.setState({ month: next });
  };

  const choose = (date: string) => {
    Sound.play("select");
    useArchive.setState({ picked: date });
    // narrow screens: the day's puzzles are under the calendar, so bring them into view
    if (matchMedia("(max-width: 980px)").matches) {
      dayCard.current?.scrollIntoView({ behavior: U.motion() === "full" ? "smooth" : "auto", block: "nearest" });
    }
  };

  const arrows = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (!by || !days) return;
    const next = addDays(picked, by);
    if (!byDate.has(next)) return;
    e.preventDefault();
    flushSync(() => useArchive.setState({ picked: next, month: next.slice(0, 7) }));
    calendar.current?.querySelector<HTMLElement>(`[data-date="${next}"]`)?.focus();
  };

  const surprise = () => {
    if (!days) return;
    const open: [string, string, string[]][] = [];
    for (const d of days) for (const k of d.kinds) if (!stateOf(d.date, k, records).done) open.push([d.date, k, d.kinds]);
    if (!open.length) {
      FX.toast({ icon: "🏆", kicker: "DAILY ARCHIVE", title: "Every Puzzle Solved", text: "There's nothing left in the Archive. New days arrive daily.", ms: 3500 });
      return;
    }
    const pick = U.pick(open);
    Sound.play("select");
    Game.playPast(...pick);
  };

  const [year, monthNumber] = (month || "2000-01").split("-").map(Number) as [number, number];
  const first = new Date(year, monthNumber - 1, 1);
  const daysIn = new Date(year, monthNumber, 0).getDate();
  const pickedKinds = byDate.get(picked) ?? [];
  const states = ready ? pickedKinds.map(k => [k, stateOf(picked, k, records)] as const) : [];

  return (
    <>
      <header className="home-title arc-title">
        <a className="arc-back" href="#" aria-label="Back to Home" ref={withIcon("back")} />
        <div>
          <h1 className="hero-title">Daily Archive</h1>
          <p className="today-date" id="arc-summary">
            {days ? `Practice: No Points or Streak · ${done} of ${total} Solved` : "Practice: No Points or Streak"}
          </p>
        </div>
      </header>

      {error ? <Failure error={error} /> : !days ? (
        <p className="status" id="arc-status"><span className="spinner" aria-hidden="true" />Opening the Archive…</p>
      ) : !days.length ? (
        <p className="status" id="arc-status">The Archive fills up as the days go by. Come back tomorrow.</p>
      ) : (
        <p className="status" id="arc-status" hidden><span className="spinner" aria-hidden="true" />Opening the Archive…</p>
      )}

      <div className="arc-grid" id="arc-grid" hidden={!ready}>
        <article className="card arc-cal-card">
          <header className="arc-month">
            <button type="button" className="arc-step" id="arc-prev" aria-label="Earlier month" disabled={at <= 0} onClick={() => step(-1)} ref={withIcon("back")} />
            <h2 id="arc-month" aria-live="polite">{ready ? first.toLocaleDateString(undefined, { month: "long", year: "numeric" }) : ""}</h2>
            <button type="button" className="arc-step" id="arc-next" aria-label="Later month" disabled={at < 0 || at >= months.length - 1} onClick={() => step(1)} ref={withIcon("back")} />
          </header>
          <div className="arc-dow" aria-hidden="true">{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i}>{d}</span>)}</div>
          <div className="arc-cal" id="arc-cal" role="grid" aria-label="Days" ref={calendar} onKeyDown={arrows}>
            {ready && Array.from({ length: first.getDay() }, (_, i) => <span key={`blank-${i}`} className="arc-blank" aria-hidden="true" />)}
            {ready && Array.from({ length: daysIn }, (_, i) => {
              const number = i + 1;
              const date = `${month}-${String(number).padStart(2, "0")}`;
              const kinds = byDate.get(date);
              if (!kinds) return <span key={date} className="arc-day off" aria-hidden="true"><b>{number}</b></span>;
              const solved = new Set(kinds.filter(k => stateOf(date, k, records).done));
              return (
                <button
                  key={date}
                  type="button"
                  className={"arc-day" + (date === picked ? " on" : "") + (solved.size === kinds.length ? " full" : "")}
                  data-date={date}
                  aria-label={`${longDay(date)}: ${solved.size} of ${kinds.length} solved`}
                  aria-pressed={date === picked}
                  onClick={() => choose(date)}
                >
                  <b>{number}</b>
                  <span className="arc-pips" aria-hidden="true">
                    {KINDS.map(k => <i key={k} className={`k-${k}` + (!kinds.includes(k) ? " none" : solved.has(k) ? " done" : "")} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="arc-key" aria-hidden="true">
            <span><i className="k-easy" />Easy</span><span><i className="k-medium" />Medium</span><span><i className="k-hard" />Hard</span><span><i className="k-challenge" />Challenge</span>
          </div>
        </article>
        <article className="card arc-day-card" id="arc-day" aria-live="polite" ref={dayCard}>
          <header className="card-head">
            <h2 id="arc-day-title">{ready ? longDay(picked) : ""}</h2>
            <span className="kicker" id="arc-day-count">{ready ? `${states.filter(([, s]) => s.done).length} of ${pickedKinds.length} Solved` : ""}</span>
          </header>
          <div className="daily-chips" id="arc-chips">
            {states.map(([kind, state], i) => (
              <button
                // a new day's chips are new elements, so they arrive again
                key={`${picked}-${kind}`}
                type="button"
                className={"daily-chip arc-chip" + (kind === "challenge" ? " challenge" : "") + (state.done ? " done" : "") + (state.kind === "revealed" ? " given-up" : "")}
                style={{ "--i": i } as CSSProperties}
                onClick={() => { Sound.play("select"); Game.playPast(picked, kind, pickedKinds); }}
              >
                <span className="chip-text">
                  <span className="chip-name">{kind.charAt(0).toUpperCase() + kind.slice(1)}</span>
                  <span className="chip-size">{SIZE[kind]}</span>
                </span>
                {/* set as text, not as a React child: that is what draws the check mark as the game's icon */}
                <span className="chip-state" ref={el => { if (el) el.textContent = state.done ? "✓ " + state.text : state.text; }} />
              </button>
            ))}
          </div>
          <div className="arc-actions">
            <button type="button" className="btn" id="arc-random" onClick={surprise}>Surprise Me</button>
          </div>
        </article>
      </div>
    </>
  );
}

/** The game's own "that didn't work" card (Try Again, Home, Report). */
function Failure({ error }: { error: unknown }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    node.replaceChildren();
    U.failCard(node, error, { retry: () => { if (U.view() === "archive") void show(); } });
  }, [error]);
  return <p className="status" id="arc-status" ref={box} />;
}
