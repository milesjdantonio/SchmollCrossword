// Matching this browser's save with the account's, one part at a time. The account's copy of each part carries the time
// the server saved it; this browser remembers that time and what the part looked like when the two last matched:
//   only this browser changed   -> its copy goes up
//   only the account changed    -> its copy comes down
//   both changed, or first time -> the two are put together (merge.ts), and the result goes both ways
// A part missing here that used to exist (cleared or damaged storage) comes back from the account, never the reverse:
// a part missing there means the account's copy was erased from another device, and nothing is sent up again.
// Every copy sent carries an id, and the ids of the copies it was made from (by). The id is noted here before it's sent,
// so a save whose answer never arrived (the page was closed, the connection dropped) is known as this browser's own when
// it's found in the account, or inside what another device made of it, and nothing in it is counted a second time.
import { type Part, PARTS, blank, canon, keepOf, merge } from "./merge";

export interface Row { name: string; data: { v: unknown; by?: string[] }; updated_at: string }
/** The account's copy. write: only if it's still the version from `at` (null: only if there's none); the new time, or null if someone else was first. */
export interface Table {
  list(): Promise<Row[]>;
  write(part: Part, value: unknown, at: string | null, by: string[]): Promise<string | null>;
}
/** This browser's copy. */
export interface Local { read(part: Part): unknown }
interface Match { at: string; hash: string; keep: unknown; by?: string[] }
/** A copy on its way: its id, and what this browser held when it left. */
interface Sent { id: string; hash: string; keep: unknown }
type Waiting = Partial<Record<Part, Sent[]>>;
export interface Known { user: string; parts: Partial<Record<Part, Match>>; sent?: Waiting }
/** Remembers what's on its way, before it leaves. */
type Note = (sent: Waiting) => void;

const IDS = 12, TRIES = 4;                                   // how many ids a copy carries, and unanswered saves remembered
export const hashOf = (value: unknown): string => { const s = canon(value); return s.length + "." + U.hash(s); };
const matched = (part: Part, value: unknown, at: string, by: string[] = []): Match => ({ at, hash: hashOf(value), keep: keepOf(part, value), by });

/** Sends one part, noted first. mine: what this browser holds of it now. */
async function send(table: Table, next: Known, note: Note, part: Part, mine: unknown, value: unknown, at: string | null, was: string[] = []): Promise<Match | null> {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), by = [...was, id].slice(-IDS), before = next.sent?.[part] ?? [];
  next.sent = { ...next.sent, [part]: [...before, { id, hash: hashOf(mine), keep: keepOf(part, mine) }].slice(-TRIES) };
  note(next.sent);
  const done = await table.write(part, value, at, by);
  if (done) return matched(part, value, done, by);
  next.sent = { ...next.sent, [part]: before };               // (someone else was first: it was never kept)
  return null;
}
function settle(next: Known, part: Part, match: Match): void {
  next.parts[part] = match;
  if (next.sent) { next.sent = { ...next.sent }; delete next.sent[part]; }
}

/** Parts changed here since they last matched the account. */
export const changed = (local: Local, known: Known): Part[] => PARTS.filter(p => {
  const v = local.read(p);
  return !blank(p, v) && known.parts[p]?.hash !== hashOf(v);
});

/** Matches every part. down: what this browser's copy must become (nothing is written here); from: what each of those was made from. */
export async function sync(local: Local, table: Table, known: Known, note: Note = () => {}):
  Promise<{ known: Known; down: Partial<Record<Part, unknown>>; from: Partial<Record<Part, string>>; again: boolean; erased?: boolean }> {
  const rows = new Map((await table.list()).map(r => [r.name, r]));
  if (PARTS.some(p => known.parts[p] && !rows.has(p))) return { known, down: {}, from: {}, again: false, erased: true };
  const next: Known = { ...known, parts: { ...known.parts } }, down: Partial<Record<Part, unknown>> = {}, from: Partial<Record<Part, string>> = {};
  let again = false;
  for (const part of PARTS) {
    const mine = local.read(part), row = rows.get(part), last = known.parts[part], by = row?.data.by ?? [];
    const own = row && last?.at !== row.updated_at ? [...(known.sent?.[part] ?? [])].reverse().find(s => by.includes(s.id)) : undefined;
    const was = own ?? last;
    const empty = blank(part, mine);
    if (empty && !row) continue;
    const here = !empty && was?.hash !== hashOf(mine), there = !!row && (own ? hashOf(row.data.v) !== own.hash : last?.at !== row.updated_at);
    if (row && empty && blank(part, row.data.v)) continue;
    const take = (value: unknown, match: Match) => { down[part] = value; from[part] = hashOf(mine); settle(next, part, match); };
    if (row && !empty && !here && !there) { if (own) settle(next, part, matched(part, mine, row.updated_at, by)); continue; }
    if (row && (empty || !here)) { take(row.data.v, matched(part, row.data.v, row.updated_at, by)); continue; }
    const value = row && there ? merge(part, was?.keep, mine, row.data.v) : mine;
    const match = !row || hashOf(value) !== hashOf(row.data.v) ? await send(table, next, note, part, mine, value, row ? row.updated_at : null, by)
      : matched(part, value, row.updated_at, by);
    if (!match) { again = true; continue; }                  // another device saved it a moment ago: next time
    if (match.hash !== hashOf(mine)) take(value, match); else settle(next, part, match);
  }
  return { known: next, down, from, again };
}

/** Sends up what changed here, when the account's copies are still the ones known. Not clean: something needs a full sync, as a part the account has never had does. */
export async function push(local: Local, table: Table, known: Known, note: Note = () => {}): Promise<{ known: Known; clean: boolean }> {
  const next: Known = { ...known, parts: { ...known.parts } };
  let clean = true;
  for (const part of changed(local, known)) {
    const was = known.parts[part], value = local.read(part), match = was ? await send(table, next, note, part, value, value, was.at, was.by) : null;
    if (match) settle(next, part, match); else clean = false;
  }
  return { known: next, clean };
}
