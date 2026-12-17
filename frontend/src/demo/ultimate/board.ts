// The demo's puzzle: the game's own board markup and class names, mid-fight, so the ultimate has real squares to act on.
// (The grid is How to Play's.)

export const SIZE = 5;
const GRID = ["KIWI#", "INERT", "SNAKE", "SEVEN", "#REDS"];
/** What is typed when the demo opens; "." is an empty square. */
const TYPED = ["KIWI#", "IN...", "SNAKE", "SEV..", "#...."];
/** Checked-right squares: an ultimate never touches them. */
const LOCKED = ["0,0", "0,1", "2,0"];

const CLUES: [string, string][] = [["1", "Fuzzy green fruit"], ["5", "Not moving"], ["6", "Legless hisser"], ["7", "Days in a week"], ["8", "Stop signs, mostly"]];

export interface Board {
  el(row: number, col: number): HTMLElement | null;
  /** Rows with a word still to finish, top first. */
  open(): number[];
  /** Finishes the word on a row, as the game shows a right word. */
  finish(row: number): void;
  /** Rubs a square out, with the game's mark for a letter a boss took. Returns the letter, or "" if nothing was there. */
  erase(row: number, col: number): string;
  reset(): void;
}

export function buildBoard(root: HTMLElement): Board {
  const cells: (HTMLElement | null)[][] = [];
  const safe = new Set<string>();

  function reset() {
    safe.clear();
    LOCKED.forEach(k => safe.add(k));
    root.replaceChildren();
    root.style.setProperty("--size", String(SIZE));
    let number = 0;
    for (let r = 0; r < SIZE; r++) {
      cells[r] = [];
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.style.setProperty("--i", String(r * SIZE + c));
        if (GRID[r]![c] === "#") {
          cell.classList.add("block");
          cells[r]![c] = null;
          root.append(cell);
          continue;
        }
        const startsAcross = c === 0 || GRID[r]![c - 1] === "#";
        const startsDown = r === 0 || GRID[r - 1]![c] === "#";
        if (startsAcross || startsDown) cell.append(span("num", String(++number)));
        const typed = TYPED[r]![c]!;
        cell.append(span("ltr", typed === "." ? "" : typed));
        cell.classList.toggle("filled", typed !== ".");
        cell.classList.toggle("locked", safe.has(r + "," + c));
        cells[r]![c] = cell;
        root.append(cell);
      }
    }
  }

  const letter = (cell: HTMLElement) => cell.querySelector(".ltr")!;
  const wordCells = (row: number) => cells[row]!.map((cell, col) => ({ cell, col })).filter(x => x.cell);

  return {
    el: (r, c) => cells[r]?.[c] ?? null,
    open: () => cells.map((_, r) => r).filter(r => wordCells(r).some(x => !letter(x.cell!).textContent)),
    finish(row) {
      for (const { cell, col } of wordCells(row)) {
        letter(cell!).textContent = GRID[row]![col]!;
        cell!.classList.add("filled");
        cell!.querySelector(".hit-mark")?.remove();
        restart(cell!, "ok");
        safe.add(row + "," + col);          // proposal: words finished against the ultimate are kept
      }
    },
    erase(row, col) {
      const cell = cells[row]?.[col];
      if (!cell || safe.has(row + "," + col)) return "";
      const had = letter(cell).textContent || "";
      if (!had) return "";
      letter(cell).textContent = "";
      cell.classList.remove("filled", "ok");
      const mark = document.createElement("span");
      mark.className = "hit-mark";
      cell.append(mark);
      restart(cell, "shake");
      return had;
    },
    reset,
  };
}

export function buildClues(list: HTMLElement) {
  list.replaceChildren(...CLUES.map(([num, text]) => {
    const li = document.createElement("li");
    li.append(span("clue-num", num), span("clue-text", text));
    return li;
  }));
}

function span(cls: string, text: string) {
  const el = document.createElement("span");
  el.className = cls;
  el.textContent = text;
  return el;
}

// a one-shot class, put on again so its animation plays again
function restart(el: HTMLElement, cls: string) {
  el.classList.remove("ok", "shake", cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
