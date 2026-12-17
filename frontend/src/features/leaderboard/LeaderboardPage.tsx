// The Leaderboard screen (#leaderboard, in the menu beside your account): the world board and the friends board, each
// with Today, This Week and the Puzzle of the Week. The boards themselves are drawn by leaderboard.ts.
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { screen } from "../../legacy/screen";
import { LeaderboardTab } from "../stats/Pages";

const TABS = [["world", "World Leaderboard"], ["friends", "Friends Leaderboard"]] as const;
type Tab = (typeof TABS)[number][0];
const isTab = (id: string): id is Tab => TABS.some(([t]) => t === id);

const remembered: { tab: Tab } = { tab: "world" };
let visit = 0;
const render = screen("leaderboard-view");

export const leaderboardPage = {
  /** (Re)draws the screen. */
  draw(): void {
    render(<LeaderboardScreen key={++visit} />);
  },
  /** The tab to open the next time the screen is drawn. */
  want(id: string): void {
    if (isTab(id)) remembered.tab = id;
  },
};

function LeaderboardScreen() {
  const [tab, setTab] = useState<Tab>(remembered.tab);
  const bar = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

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
        <h1>Leaderboard</h1>
      </header>
      <div className="st-tabs" role="tablist" aria-label="Leaderboards" ref={bar} onKeyDown={arrows}>
        {TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"lb-tab-" + id}
            data-tab={id}
            aria-controls="lb-body"
            aria-selected={id === tab}
            tabIndex={id === tab ? 0 : -1}
            onClick={() => { if (id !== tab) { Sound.play("select"); show(id); } }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="st-body" id="lb-body" role="tabpanel" aria-labelledby={"lb-tab-" + tab} ref={body}>
        <LeaderboardTab key={tab} friends={tab === "friends"} />
      </div>
    </>
  );
}
