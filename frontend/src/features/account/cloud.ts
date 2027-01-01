// Cloud saves: once signed in, progress is kept with the account (Supabase's "saves" table, supabase/schema.sql), so a new
// phone or a cleared browser gets it back. The browser's own copy always comes first: the game never waits for this, and
// carries on the same when it can't be reached. What a match means is in sync.ts, and how copies are combined in merge.ts.
//   "schmoll.cloud"  { user, parts }: the account this browser's save belongs to, and each part as it last matched
import { create } from "zustand";
import { age } from "../../core/age";
import type { Part } from "./merge";
import { PARTS } from "./merge";
import { type Shared, clearShared, putShared, readShared } from "./shared";
import { type Known, type Local, type Row, type Table, changed, hashOf, push, sync } from "./sync";

interface Reply<T> { data: T | null; error: { code?: string; message?: string } | null }
interface Query<T> extends PromiseLike<Reply<T>> { eq(column: string, value: string): Query<T>; select(columns: string): Query<T> }
export interface Database {
  from(table: string): {
    select(columns: string): Query<Row[]>;
    insert(row: object): Query<Row[]>;
    update(row: object): Query<Row[]>;
    delete(): Query<Row[]>;
  };
}

/** off: not signed in, or the account can't keep saves; held: signed in, but the age question isn't answered; saved: matched at `at`; waiting: trying again later. */
export const useCloud = create<{ state: "off" | "held" | "saving" | "saved" | "waiting"; at: number }>(() => ({ state: "off", at: 0 }));

const EVERY = 30_000;              // ms between looks for something new to send
const SOON = 2500;                 // ms after a puzzle ends, or something is won or bought
const AWAY = 60_000;               // ms: back after longer than this, look for what another device did
let db: Database | null = null, user = "", timer = 0, running: Promise<void> | null = null, hiddenAt = 0, stale = false, pulled = false;

const local: Local = {
  read(part) {
    if (part === "settings") return readShared();
    if (part !== "identity") return U.store.get<unknown>(part, null);
    const player = U.store.get<unknown>("player", null), board = U.store.get<Record<string, unknown>>("leaderboard", {});
    return player || board.name ? { player, board } : null;
  },
};
function put(part: Part, value: unknown): void {
  if (part === "settings") { putShared(value as Shared); return; }
  if (part !== "identity") { U.store.set(part, value); return; }
  const v = value as { player: unknown; board: unknown };
  if (v.player) U.store.set("player", v.player); else U.store.remove("player");
  U.store.set("leaderboard", v.board ?? {});
}

function table(d: Database, id: string): Table {
  const ok = <T,>(r: Reply<T>): T => { if (r.error) throw Object.assign(new Error(r.error.message || "saves"), { code: r.error.code }); return r.data as T; };
  return {
    list: async () => ok(await d.from("saves").select("name,data,updated_at")),
    async write(part, value, at, by) {
      const data = { v: value, by };
      if (at) return ok(await d.from("saves").update({ data }).eq("user_id", id).eq("name", part).eq("updated_at", at).select("updated_at"))[0]?.updated_at ?? null;
      const r = await d.from("saves").insert({ user_id: id, name: part, data }).select("updated_at");
      return r.error?.code === "23505" ? null : ok(r)[0]?.updated_at ?? null;                       // (23505: it's there already)
    },
  };
}

const read = (): Known | null => { const k = U.store.get<Known | null>("cloud", null); return k?.user && k.parts ? k : null; };
/** The database doesn't have the table (schema.sql hasn't been run): saves stay in the browser, quietly. */
const missing = (err: unknown) => ["42P01", "PGRST205", "PGRST204", "23514"].includes((err as { code?: string })?.code ?? "");

// What comes from the account is taken in while the page runs, and the screen is drawn again with it. Never in the middle of
// something: only on a screen where nothing is being played, with nothing open over it and no box or slider in use.
export const quiet = () => ["home", "account", "settings", "stats", "leaderboard", "archive"].includes(U.view())
  && !document.querySelector("#overlay .results, .signed-in, #intro:not([hidden]), .snd-float") && !document.activeElement?.matches("input, select, textarea")
  && ![...document.querySelectorAll("[aria-modal=true]")].some(e => e.getClientRects().length);
function takeIn(down: Partial<Record<Part, unknown>>): void {
  const parts = Object.keys(down) as Part[], games = U.store.get<Record<string, unknown>>("progress", {});
  for (const part of parts) put(part, down[part]);
  if (parts.includes("campaign")) Campaign.takeIn();
  if (parts.includes("progress")) Game.takeIn(games);
  document.dispatchEvent(new CustomEvent("schmoll:synced"));
}
/** Before a save leaves: which one it is (sync.ts). */
const note = (sent: Known["sent"]) => { U.store.set("cloud", { ...(read() ?? { user, parts: {} }), sent }); };

/** Another account's progress takes this browser's place: the page starts again with it. */
function swapIn(down: Partial<Record<Part, unknown>>, known: Known): void {
  Game.stopSaving();
  useCloud.setState({ state: "saved", at: Date.now() });              // (the page starts again by itself: nothing to ask about)
  for (const [part, value] of Object.entries(down)) put(part as Part, value);
  U.store.set("cloud", known);
  location.reload();
}

// something is open (a puzzle, a dialog): looked at again soon, and when the screen changes
let retry = 0;
function later(): void {
  stale = true;
  clearTimeout(retry);
  retry = window.setTimeout(() => { if (db && stale && quiet()) void run(true); else if (db && stale) later(); }, 1200);
}

async function full(): Promise<void> {
  if (!db || !quiet()) { later(); return; }
  Game.flushSave();
  const before = read();
  let known: Known = before ?? { user, parts: {} };
  if (known.user !== user) {
    const lost = changed(local, known).length > 0;
    const swap = await U.ask({ title: "Use This Account's Progress?", yes: "Use It", no: "Sign Out",
      text: "This browser holds another account's progress. This account's progress takes its place here. " + (lost ? "Some of the other account's latest progress wasn't saved to it and would be lost." : "The other account keeps its own.") });
    if (!swap) { document.dispatchEvent(new CustomEvent("schmoll:signout")); return; }
    const rows = await table(db, user).list(), down: Partial<Record<Part, unknown>> = {};
    for (const p of PARTS) { if (p === "identity") { U.store.remove("player"); U.store.remove("leaderboard"); } else if (p === "settings") clearShared(); else U.store.remove(p); }
    known = { user, parts: {} };
    for (const r of rows) if ((PARTS as readonly string[]).includes(r.name)) down[r.name as Part] = r.data.v;
    swapIn(down, known);
    return;
  }
  const r = await sync(local, table(db, user), known, note);
  if (r.erased) { document.dispatchEvent(new CustomEvent("schmoll:erased")); return; }
  stale = r.again;
  // a part that changed here while the answer was on its way, or a puzzle opened meanwhile: matched again soon, from where it was
  const ready = quiet(), sent = read()?.sent;
  for (const p of Object.keys(r.down) as Part[]) {
    if (ready && hashOf(local.read(p)) === r.from[p]) continue;
    delete r.down[p];
    if (known.parts[p]) r.known.parts[p] = known.parts[p]; else delete r.known.parts[p];
    if (sent?.[p]) r.known.sent = { ...r.known.sent, [p]: sent[p] };
    stale = true;
  }
  if (Object.keys(r.down).length) takeIn(r.down);
  U.store.set("cloud", r.known);
  if (Object.keys(r.down).length && !Object.keys(known.parts).length)
    setTimeout(() => FX.toast({ icon: "☁️", kicker: "ACCOUNT", title: "Your Progress Is Here", text: "The latest from your account is on this device.", ms: 4200 }), 900);
  if (stale) later();
}

function run(all: boolean): Promise<void> {
  if (running) return running;
  if (!db || age.known() === false) return Promise.resolve();
  const known = read();
  if (!all && !stale && known?.user === user && !changed(local, known).length) return Promise.resolve();
  useCloud.setState({ state: "saving" });
  running = (async () => {
    try {
      // during a puzzle what's new here still goes up; what's new in the account waits for a quiet screen
      if (known?.user !== user || ((all || stale) && quiet())) await full();
      else {
        if (all || stale) later();
        const r = await push(local, table(db!, user), known, note);
        U.store.set("cloud", r.known);
        if (!r.clean) later();
      }
      if (db && useCloud.getState().state === "saving") useCloud.setState(stale ? { state: "waiting" } : { state: "saved", at: Date.now() });
    } catch (err) {
      if (missing(err)) { console.warn("Cloud saves are off:", (err as Error).message); stop(); }
      else useCloud.setState({ state: "waiting" });
    }
  })().finally(() => { running = null; });
  return running;
}

// something worth keeping has just happened
let soonTimer = 0;
function soon(): void {
  if (!db) return;
  clearTimeout(soonTimer);
  soonTimer = window.setTimeout(() => void run(false), SOON);
}

/** Save Now: everything, the letters just typed too (all: also what's new in the account). During a puzzle it only sends; what's new in the account waits for a quiet screen. */
export async function saveNow(all = quiet()): Promise<"saved" | "waiting" | "held"> {
  Game.flushSave();
  if (!db) return useCloud.getState().state === "held" ? "held" : "waiting";
  await running;
  await run(all);
  const known = read();
  if (db && known?.user === user && !changed(local, known).length) { useCloud.setState({ state: "saved", at: Date.now() }); return "saved"; }
  return "waiting";
}

/** Signed in, but saving waits for the age question. */
export const wait = (): void => { if (!db) useCloud.setState({ state: "held" }); };

/** Signed in: match now, then keep matching. */
export function start(database: Database, id: string): void {
  if (user === id && db) return;
  db = database;
  user = id;
  clearInterval(timer);
  timer = window.setInterval(() => void run(false), EVERY);
  void run(true);
  if (!pulled) {
    pulled = true;
    addEventListener("hashchange", () => { if (db && stale) setTimeout(() => void run(true), 600); });
    for (const e of ["results", "surrender", "collection"]) Bus.on(e, soon);
    Settings.on(soon);
    addEventListener("online", () => void run(true));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { hiddenAt = Date.now(); void run(false); }
      else if (hiddenAt && Date.now() - hiddenAt > AWAY) void run(true);
    });
  }
}

export function stop(): void {
  clearInterval(timer);
  clearTimeout(soonTimer);
  db = null;
  user = "";
  stale = false;
  useCloud.setState({ state: "off" });
}

/** A last save before signing out. */
export const flush = (): Promise<void> => (db ? run(false) : Promise.resolve());

/** Erases an account's copy and stops saving, so it isn't sent up again. What's in this browser stays. Throws if it couldn't be reached. */
export async function eraseSaves(database: Database, id: string): Promise<void> {
  const failed = new Error("Your account couldn't be reached, so nothing was erased. Check your connection and try again.");
  const saving = !!db;
  await running;
  stop();                                                             // (nothing goes up while it's being erased)
  const { error } = await Promise.resolve(database.from("saves").delete().eq("user_id", id)).catch(() => ({ error: {} as { code?: string } }));
  if (error && !missing(error)) { if (saving) start(database, id); throw failed; }
  forget();
}

export interface SavedPart { name: string; updated_at: string; data: unknown }
/** Everything the account keeps, as it is there. Throws if it couldn't be read. */
export async function copySaves(database: Database, id: string): Promise<SavedPart[]> {
  const { data, error } = await database.from("saves").select("name,data,updated_at").eq("user_id", id);
  if (error) { if (missing(error)) return []; throw new Error(error.message || "saves"); }
  return (data ?? []).map(r => ({ name: r.name, updated_at: r.updated_at, data: r.data.v }));
}

/** Stops saving, and forgets what matched: the next sign-in starts fresh. */
export function forget(): void {
  stop();
  U.store.remove("cloud");
}
