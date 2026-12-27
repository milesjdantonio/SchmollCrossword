// Matching this browser's save with the account's, one part at a time. The account's copy of each part carries the time
// the server saved it; this browser remembers that time and what the part looked like when the two last matched:
//   only this browser changed   -> its copy goes up
//   only the account changed    -> its copy comes down
//   both changed, or first time -> the two are put together (merge.ts), and the result goes both ways
// A part missing here that used to exist (cleared or damaged storage) comes back from the account, never the reverse:
// a part missing there means the account's copy was erased from another device, and nothing is sent up again.
import { type Part, PARTS, blank, canon, keepOf, merge } from "./merge";

export interface Row { name: string; data: { v: unknown }; updated_at: string }
/** The account's copy. write: only if it's still the version from `at` (null: only if there's none); the new time, or null if someone else was first. */
export interface Table {
  list(): Promise<Row[]>;
  write(part: Part, value: unknown, at: string | null): Promise<string | null>;
}
/** This browser's copy. */
export interface Local { read(part: Part): unknown }
interface Match { at: string; hash: string; keep: unknown }
export interface Known { user: string; parts: Partial<Record<Part, Match>> }

export const hashOf = (value: unknown): string => { const s = canon(value); return s.length + "." + U.hash(s); };
const matched = (part: Part, value: unknown, at: string): Match => ({ at, hash: hashOf(value), keep: keepOf(part, value) });

/** Parts changed here since they last matched the account. */
export const changed = (local: Local, known: Known): Part[] => PARTS.filter(p => {
  const v = local.read(p);
  return !blank(p, v) && known.parts[p]?.hash !== hashOf(v);
});

/** Matches every part. down: what this browser's copy must become (nothing is written here). */
export async function sync(local: Local, table: Table, known: Known): Promise<{ known: Known; down: Partial<Record<Part, unknown>>; again: boolean; erased?: boolean }> {
  const rows = new Map((await table.list()).map(r => [r.name, r]));
  if (PARTS.some(p => known.parts[p] && !rows.has(p))) return { known, down: {}, again: false, erased: true };
  const next: Known = { user: known.user, parts: { ...known.parts } }, down: Partial<Record<Part, unknown>> = {};
  let again = false;
  for (const part of PARTS) {
    const mine = local.read(part), row = rows.get(part), was = known.parts[part];
    const empty = blank(part, mine);
    if (empty && !row) continue;
    const here = !empty && was?.hash !== hashOf(mine), there = !!row && was?.at !== row.updated_at;
    if (row && empty && blank(part, row.data.v)) continue;
    if (row && empty) { down[part] = row.data.v; next.parts[part] = matched(part, row.data.v, row.updated_at); continue; }
    if (row && !here && !there) continue;
    if (row && !here) { down[part] = row.data.v; next.parts[part] = matched(part, row.data.v, row.updated_at); continue; }
    const value = row && there ? merge(part, was?.keep, mine, row.data.v) : mine;
    let at: string | null = row ? row.updated_at : null;
    if (!row || hashOf(value) !== hashOf(row.data.v)) at = await table.write(part, value, at);
    if (!at) { again = true; continue; }                     // another device saved it a moment ago: next time
    next.parts[part] = matched(part, value, at);
    if (hashOf(value) !== hashOf(mine)) down[part] = value;
  }
  return { known: next, down, again };
}

/** Sends up what changed here, when the account's copies are still the ones known. Not clean: something needs a full sync, as a part the account has never had does. */
export async function push(local: Local, table: Table, known: Known): Promise<{ known: Known; clean: boolean }> {
  const next: Known = { user: known.user, parts: { ...known.parts } };
  let clean = true;
  for (const part of changed(local, known)) {
    const was = known.parts[part], value = local.read(part), at = was ? await table.write(part, value, was.at) : null;
    if (at) next.parts[part] = matched(part, value, at); else clean = false;
  }
  return { known: next, clean };
}
