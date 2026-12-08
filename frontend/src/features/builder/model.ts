// The Builder's rules: the grid, its answers and what still stands in the way of a link. No React here.
// The checks only help while writing; the server (CustomController.java) checks everything again.

export const SIZES = [5, 7, 9, 11] as const;
export const EMPTY = " ";
export const BLACK = ".";

export interface Draft {
  size: number;
  rows: string[];
  /** Clues by answer: "A:row,col" or "D:row,col". */
  clues: Record<string, string>;
  title: string;
  by: string;
  mirror: boolean;
}

export interface Slot {
  key: string;
  across: boolean;
  number: number;
  cells: [number, number][];
  word: string;
}

export const blank = (size: number): Draft => ({
  size, rows: Array.from({ length: size }, () => EMPTY.repeat(size)), clues: {}, title: "", by: "", mirror: true,
});

/** The saved draft, or a fresh 5x5 if it's missing or damaged. */
export function readDraft(saved: unknown): Draft {
  const d = saved as Partial<Draft> | null | undefined;
  const fine = !!d && (SIZES as readonly number[]).includes(d.size!) && Array.isArray(d.rows) && d.rows.length === d.size
    && d.rows.every(r => typeof r === "string" && r.length === d.size && /^[A-Z .]+$/.test(r));
  if (!fine) return blank(5);
  return {
    ...blank(d.size!), ...d,
    clues: d.clues && typeof d.clues === "object" ? d.clues : {},
    title: typeof d.title === "string" ? d.title : "",
    by: typeof d.by === "string" ? d.by : "",
  } as Draft;
}

export const get = (draft: Draft, r: number, c: number): string => draft.rows[r]![c]!;
export const isOpen = (draft: Draft, r: number, c: number): boolean =>
  r >= 0 && c >= 0 && r < draft.size && c < draft.size && get(draft, r, c) !== BLACK;

export function put(draft: Draft, r: number, c: number, ch: string): Draft {
  const rows = [...draft.rows];
  rows[r] = rows[r]!.slice(0, c) + ch + rows[r]!.slice(c + 1);
  return { ...draft, rows };
}

/** Black to white or back, and its mirror image too when mirroring. */
export function toggle(draft: Draft, r: number, c: number): Draft {
  const to = get(draft, r, c) === BLACK ? EMPTY : BLACK;
  const one = put(draft, r, c, to);
  return draft.mirror ? put(one, draft.size - 1 - r, draft.size - 1 - c, to) : one;
}

/** The answers the grid has now: every run of 3 or more, numbered. */
export function slots(draft: Draft): Slot[] {
  const out: Slot[] = [];
  let number = 0;
  for (let r = 0; r < draft.size; r++) for (let c = 0; c < draft.size; c++) {
    if (!isOpen(draft, r, c)) continue;
    const found: Omit<Slot, "number">[] = [];
    for (const across of [true, false]) {
      const dr = across ? 0 : 1, dc = across ? 1 : 0;
      if (isOpen(draft, r - dr, c - dc)) continue;
      const cells: [number, number][] = [];
      for (let k = 0; isOpen(draft, r + dr * k, c + dc * k); k++) cells.push([r + dr * k, c + dc * k]);
      if (cells.length >= 3) {
        found.push({ key: `${across ? "A" : "D"}:${r},${c}`, across, cells, word: cells.map(([y, x]) => get(draft, y, x)).join("") });
      }
    }
    if (found.length) {
      number++;
      for (const s of found) out.push({ ...s, number });
    }
  }
  return out;
}

/** The first thing still in the way of a link, or "". */
export function problem(draft: Draft, list: Slot[]): string {
  let white = 0, unfilled = 0, pair = false;
  let first: [number, number] | null = null;
  const open = (r: number, c: number) => isOpen(draft, r, c);
  for (let r = 0; r < draft.size; r++) for (let c = 0; c < draft.size; c++) {
    if (!open(r, c)) continue;
    white++;
    first ??= [r, c];
    if (get(draft, r, c) === EMPTY) unfilled++;
    if (!open(r, c - 1) && open(r, c + 1) && !open(r, c + 2)) pair = true;
    if (!open(r - 1, c) && open(r + 1, c) && !open(r + 2, c)) pair = true;
  }
  if (!first) return "Every square is black.";
  const seen = new Set([String(first)]), next: [number, number][] = [first];
  while (next.length) {
    const [r, c] = next.pop()!;
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as [number, number][]) {
      if (open(y, x) && !seen.has(String([y, x]))) { seen.add(String([y, x])); next.push([y, x]); }
    }
  }
  if (seen.size !== white) return "All the white squares must connect.";
  if (pair) return "Every answer needs at least 3 letters.";
  if (list.length < 2) return "A puzzle needs at least two answers.";
  if (unfilled) return unfilled === 1 ? "1 Square Left to Fill" : `${unfilled} Squares Left to Fill`;
  const words = new Set<string>();
  for (const s of list) {
    if (words.has(s.word)) return `${s.word} is in the grid twice.`;
    words.add(s.word);
  }
  const bare = list.filter(s => !String(draft.clues[s.key] || "").trim()).length;
  if (bare) return bare === 1 ? "1 Clue Left to Write" : `${bare} Clues Left to Write`;
  const told = list.find(s => String(draft.clues[s.key]).toUpperCase().split(/[^A-Z]+/).includes(s.word));
  if (told) return `The clue for ${told.word} gives the answer away.`;
  if (!draft.title.trim()) return "Give your puzzle a title.";
  return "";
}

/** The letter meant by what a square's input now holds ("" when it was emptied). */
export function typedLetter(raw: string, held: string): string {
  const letters = raw.toUpperCase().replace(/[^A-Z]/g, "");
  if (!letters) return "";
  return letters.length > 1 && letters[0] === held ? letters[1]! : letters[letters.length - 1]!;
}
