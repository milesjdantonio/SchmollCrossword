import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import Board from "../components/Board";
import { ClueBar, ClueLists } from "../components/Clues";
import { mobileInputProps, useKeyboard } from "../components/useKeyboard";
import { useDaily } from "../api/queries";
import { errorText } from "../api/client";
import { useGame } from "../stores/game";
import { useSettings } from "../stores/settings";
import { clock } from "../domain/score";
import { progressPct } from "../domain/puzzle";
import { playSfx } from "../audio/audio";

function Timer() {
  const seconds = useGame((s) => s.seconds), solved = useGame((s) => s.solved), tick = useGame((s) => s.tick);
  const show = useSettings((s) => s.settings.showTimer);
  // The clock only runs while this screen is open, the tab is visible and the puzzle is unfinished.
  useEffect(() => {
    if (solved) return;
    const id = setInterval(() => { if (!document.hidden) tick(); }, 1000);
    return () => clearInterval(id);
  }, [solved, tick]);
  return show ? <span className="timer" aria-label="Time">{clock(seconds)}</span> : null;
}

function Helpers() {
  const { check, reveal, togglePencil, pencilMode, solved } = useGame();
  const confirmReveal = () => { if (confirm("Reveal the whole puzzle? This counts as giving up: 0 points, and it won't count toward your streak.")) reveal("puzzle"); };
  const act = (fn: () => void) => () => { playSfx("click"); fn(); };
  return (
    <div className="helpers" role="group" aria-label="Helpers">
      <span>Check</span>
      {(["square", "word", "puzzle"] as const).map((s) => <button key={s} disabled={solved} onClick={act(() => check(s))}>{s}</button>)}
      <span>Reveal</span>
      {(["square", "word"] as const).map((s) => <button key={s} disabled={solved} onClick={act(() => reveal(s))}>{s}</button>)}
      <button disabled={solved} onClick={confirmReveal}>puzzle</button>
      <button aria-pressed={pencilMode} onClick={act(togglePencil)}>Pencil</button>
    </div>
  );
}

function Result() {
  const { solved, surrendered, points, seconds } = useGame();
  if (!solved) return null;
  return (
    <div className="result" role="status">
      <h2>{surrendered ? "Puzzle Revealed" : "Solved!"}</h2>
      <p>{surrendered ? "0 points. Better luck next time." : `${points} points in ${clock(seconds)}.`}</p>
      <Link className="btn" to="/">Home</Link>
    </div>
  );
}

export default function Play() {
  const { difficulty = "medium" } = useParams();
  const { data, error, isPending, refetch } = useDaily(difficulty);
  const open = useGame((s) => s.open), ready = useGame((s) => s.puzzle?.seed === data?.seed && s.slot === `daily-${difficulty}`);
  const pct = useGame((s) => (s.puzzle ? progressPct(s.puzzle, s.letters) : 0));
  useKeyboard();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (data) open(`daily-${difficulty}`, data); }, [data, difficulty, open]);
  // A pending save is written when the page is hidden or the screen is left.
  useEffect(() => {
    const flush = () => document.visibilityState === "hidden" && useGame.getState().flush();
    document.addEventListener("visibilitychange", flush);
    return () => { document.removeEventListener("visibilitychange", flush); useGame.getState().flush(); };
  }, []);

  if (error) return <main className="card"><p>{errorText(error)}</p><button className="btn" onClick={() => refetch()}>Try again</button> <Link className="btn" to="/">Home</Link></main>;
  if (isPending || !ready) return <main className="card" aria-busy="true"><p>Loading today's {difficulty} puzzle…</p></main>;
  return (
    <main className="play">
      <header className="play-bar">
        <Link to="/" className="btn small">‹ Home</Link>
        <strong>{difficulty[0].toUpperCase() + difficulty.slice(1)} daily</strong>
        <Timer />
        <span className="pct">{pct}%</span>
      </header>
      <ClueBar />
      <div className="board-wrap" onPointerUp={(e) => e.pointerType === "touch" && inputRef.current?.focus()}><Board /></div>
      <input ref={inputRef} {...mobileInputProps()} />
      <Helpers />
      <Result />
      <ClueLists />
    </main>
  );
}
