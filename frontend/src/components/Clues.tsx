import { useEffect, useRef } from "react";
import { useGame } from "../stores/game";
import { entryAt, type Entry } from "../domain/puzzle";

/** The current clue with previous/next buttons; tapping the text switches direction. */
export function ClueBar() {
  const { at, row, col, dir, stepClue, toggleDir } = useGame();
  const e = entryAt(at!, { row, col, dir });
  return (
    <div className="clue-bar-row">
      <button type="button" className="clue-step" aria-label="Previous clue" onClick={() => stepClue(-1)}>‹</button>
      <button type="button" className="clue-bar" title="Click to switch Across / Down" onClick={toggleDir}>
        {e ? <><b>{e.number}-{e.direction === "across" ? "Across" : "Down"}</b> {e.clue}</> : null}
      </button>
      <button type="button" className="clue-step" aria-label="Next clue" onClick={() => stepClue(1)}>›</button>
    </div>
  );
}

function ClueList({ title, entries }: { title: string; entries: Entry[] }) {
  const { at, row, col, dir, setClue } = useGame();
  const cur = entryAt(at!, { row, col, dir });
  const active = useRef<HTMLLIElement>(null);
  useEffect(() => { active.current?.scrollIntoView({ block: "nearest" }); }, [cur]);
  return (
    <div className="clue-col">
      <h2>{title}</h2>
      <ol>
        {entries.map((e) => {
          const on = cur === e;
          return (
            <li key={e.number} ref={on ? active : undefined} className={on ? "active" : undefined} value={e.number}>
              <button type="button" onClick={() => setClue(e)}><b>{e.number}</b> {e.clue}</button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function ClueLists() {
  const p = useGame((s) => s.puzzle)!;
  return <section className="clues"><ClueList title="Across" entries={p.across} /><ClueList title="Down" entries={p.down} /></section>;
}
