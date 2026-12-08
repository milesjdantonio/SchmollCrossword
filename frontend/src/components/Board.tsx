import { memo, useEffect, useMemo, useRef } from "react";
import { useGame } from "../stores/game";
import { cellsOf, entryAt, isBlock } from "../domain/puzzle";
import { playCellFx } from "../fx/cells";
import { motionOn } from "../stores/settings";
import { burst } from "../fx/confetti";
import { playSfx } from "../audio/audio";

interface CellProps {
  r: number; c: number; ch: string; num: number; block: boolean;
  selected: boolean; inWord: boolean; wrong: boolean; locked: boolean; revealed: boolean; pencil: boolean;
  dir: string; solved: boolean; refCell(r: number, c: number, el: HTMLElement | null): void; onPick(r: number, c: number): void;
}

const Cell = memo(function Cell(p: CellProps) {
  const cls = ["cell", p.block && "block", p.inWord && "in-word", p.selected && "selected", p.wrong && "wrong", p.locked && !p.revealed && "locked", p.revealed && "revealed", p.pencil && "pencil"]
    .filter(Boolean).join(" ");
  if (p.block) return <div className={cls} aria-hidden="true" />;
  return (
    <div ref={(el) => p.refCell(p.r, p.c, el)} className={cls} role="gridcell" aria-selected={p.selected} onPointerDown={() => p.onPick(p.r, p.c)}>
      {p.num > 0 && <span className="num">{p.num}</span>}
      <span className="ltr">{p.ch}</span>
    </div>
  );
});

/** The crossword grid: cells are plain DOM; effects are transform-only GSAP tweens on the cell elements. */
export default function Board() {
  const g = useGame();
  const p = g.puzzle!;
  const els = useRef(new Map<string, HTMLElement>());
  const refCell = useMemo(() => (r: number, c: number, el: HTMLElement | null) => { el ? els.current.set(`${r},${c}`, el) : els.current.delete(`${r},${c}`); }, []);
  const entry = entryAt(g.at!, g);
  const word = useMemo(() => new Set((entry ? cellsOf(entry) : []).map(([r, c]) => `${r},${c}`)), [entry]);

  const select = useGame((s) => s.select);
  const fx = useGame((s) => s.fx);
  useEffect(() => {
    if (!fx) return;
    playSfx(({ win: "win", shake: "wrong", wave: "word", lock: "right", flip: "word" } as const)[fx.kind]);
    if (!motionOn()) return;
    const stop = playCellFx(fx, (r, c) => els.current.get(`${r},${c}`));
    let stopBurst = () => {};
    if (fx.kind === "win") {
      const b = els.current.get("0,0")?.closest(".board")?.getBoundingClientRect();
      if (b) stopBurst = burst({ x: b.left + b.width / 2, y: b.top + b.height * 0.3 });
    }
    return () => { stop(); stopBurst(); };
  }, [fx]);

  return (
    <div className={`board${p.size > 5 ? " big" : ""}${g.solved ? " solved" : ""}`} data-dir={g.dir} role="grid" aria-label="Crossword grid" style={{ "--size": p.size } as React.CSSProperties}>
      {p.solution.flatMap((row, r) => [...row].map((_, c) => {
        const k = `${r},${c}`;
        return (
          <Cell key={k} r={r} c={c} ch={g.letters[r][c]} num={p.numbers[r][c]} block={isBlock(p, r, c)}
            selected={r === g.row && c === g.col} inWord={word.has(k)} wrong={!!g.wrong[r][c]} locked={!!g.locked[r][c]} revealed={!!g.revealed[r][c]}
            pencil={!!g.pencil[r][c]} dir={g.dir} solved={g.solved} refCell={refCell} onPick={select} />
        );
      }))}
    </div>
  );
}
