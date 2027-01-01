// Signing in with Google, through Supabase. Signing in is optional: the whole game works without it. The server says
// whether it's switched on (/api/signin); Supabase's library is loaded only when needed; the session is kept under
// "schmoll.auth", so Erase Local Data removes it. See SUPABASE.md.
import { create } from "zustand";
import { age } from "../../core/age";
import * as cloud from "./cloud";

const KEY = "schmoll.auth";
const VERIFIER = KEY + "-code-verifier";

export interface User {
  id?: string;
  email?: string;
  user_metadata?: { full_name?: string; name?: string };
}

interface Client extends cloud.Database {
  auth: {
    onAuthStateChange(listener: (event: string, session: { user: User } | null) => void): void;
    getSession(): Promise<{ data: { session: { user: User } | null } }>;
    signInWithOAuth(options: object): Promise<{ error: unknown }>;
    signOut(options: object): Promise<{ error: unknown }>;
    exchangeCodeForSession(code: string): Promise<{ data?: { session?: { user: User } | null; user?: User | null }; error: unknown }>;
  };
  rpc(name: string): Promise<{ error: unknown }>;
}

declare global {
  interface Window {
    supabase?: { createClient(url: string, key: string, options: object): Client };
  }
}

interface AuthStore {
  /** Whether sign-in can be used. */
  state: "loading" | "off" | "error" | "ready";
  user: User | null;
  problem: string;
  busy: boolean;
}

export const useAuth = create<AuthStore>(() => ({ state: "loading", user: null, problem: "", busy: false }));

const UNREACHABLE = "Sign-in couldn't be reached.";

interface Setup { on: boolean; url: string; key: string }
let setup: Promise<Setup> | null = null;
let client: Client | null = null;
let starting: Promise<Client | null> | null = null;

const saved = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};

// asked once; a failed ask is tried again next time
function config(): Promise<Setup> {
  setup ??= U.fetchJson<Setup>("api/signin").catch(err => { setup = null; throw err; });
  return setup;
}

function library(): Promise<void> {
  if (window.supabase) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "vendor/supabase/supabase.js";
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => { script.remove(); reject(new Error("The sign-in library didn't load")); });
    document.head.append(script);
  });
}

/** Cloud saves follow the account: on while someone who's old enough is signed in (cloud.ts). */
export function keepSaves(): void {
  const { user } = useAuth.getState();
  // (not from inside the library's own callback: it holds a lock there)
  setTimeout(() => {
    if (!user) cloud.stop();
    else if (client && user.id && age.ok()) cloud.start(client, user.id);
    else if (age.known() === null) cloud.wait();
  }, 0);
}

export const nameOf = (user: User): string => user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Player";

/** "First L." from the Google account's name, in the shape the leaderboard accepts ("" when it has no usable name). */
export function suggestName(user: User | null): string {
  const full = String(user?.user_metadata?.full_name || user?.user_metadata?.name || "").trim();
  const parts = full.split(/\s+/).map(w => w.replace(/[^\p{L}'-]/gu, "")).filter(Boolean);
  if (!parts.length) return "";
  const text = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]![0]!.toUpperCase()}.` : parts[0]!;
  return text.length <= 16 && /^\p{L}/u.test(text) ? text : parts[0]!.slice(0, 16);
}

/** The card in the top bar: your name (or your Google first name once signed in). */
export function drawButton(): void {
  const button = document.getElementById("account-btn");
  if (!button) return;
  const mine = Leaderboard.myName();
  const { user } = useAuth.getState();
  button.title = user ? "Account: " + nameOf(user) : mine ? "Account: " + mine : "Account";
  button.setAttribute("aria-label", button.title);
  const name = button.querySelector(".me-name")!;
  const text = mine || (user ? nameOf(user).trim().split(/[\s@]+/)[0]! : "Sign In");
  if (name.textContent !== text) name.textContent = text;
}

/** The Supabase client, made once (null when sign-in is switched off). */
function connect(): Promise<Client | null> {
  starting ??= (async () => {
    const c = await config();
    if (!c.on) return null;
    await library();
    client = window.supabase!.createClient(c.url, c.key, {
      auth: { flowType: "pkce", storageKey: KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    client.auth.onAuthStateChange((_event, session) => {
      useAuth.setState({ user: session ? session.user : null });
      drawButton();
      keepSaves();
    });
    const { data } = await client.auth.getSession();
    useAuth.setState({ user: data.session ? data.session.user : null });
    if (data.session && age.known() === false) await removeAccount();
    else keepSaves();
    return client;
  })().catch(err => { starting = null; throw err; });
  return starting;
}

/** Finds out whether sign-in can be used, for the account page. */
export async function check(): Promise<void> {
  if (useAuth.getState().state !== "ready") useAuth.setState({ state: "loading" });
  try {
    const state = (await connect()) ? "ready" : "off";
    useAuth.setState(s => ({ state, problem: state === "ready" && s.problem === UNREACHABLE ? "" : s.problem }));
  } catch {
    useAuth.setState({ state: "error", problem: navigator.onLine === false ? "You're offline. Signing in needs a connection." : UNREACHABLE });
  }
  drawButton();
}

export async function signIn(): Promise<void> {
  if (!client || useAuth.getState().busy) return;
  useAuth.setState({ busy: true, problem: "" });
  const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
  if (error) useAuth.setState({ busy: false, problem: "Google sign-in didn't start. Try again." });
}

export async function signOut(): Promise<void> {
  if (!client || useAuth.getState().busy) return;
  useAuth.setState({ busy: true });
  await Promise.race([cloud.flush(), new Promise(r => setTimeout(r, 4000))]);
  cloud.stop();
  // this browser only; it signs out here even if Supabase can't be reached
  await client.auth.signOut({ scope: "local" }).catch(() => {});
  useAuth.setState({ user: null, busy: false, problem: "" });
  drawButton();
}

/** Every device's session ends, this one's too. If Supabase can't be reached nobody is signed out, this browser included. */
export async function signOutEverywhere(): Promise<void> {
  if (!client || useAuth.getState().busy) return;
  // (a device that's already signed in keeps its pass until it runs out: an hour, Supabase's default)
  const sure = await U.ask({ title: "Sign Out Everywhere?", yes: "Sign Out Everywhere", no: "Cancel",
    text: "You'll be signed out here now, and on every other device within about an hour. Progress saved in each browser stays there." });
  if (!sure || useAuth.getState().busy) return;
  useAuth.setState({ busy: true, problem: "" });
  await Promise.race([cloud.flush(), new Promise(r => setTimeout(r, 4000))]);
  const { error } = await client.auth.signOut({ scope: "global" }).catch((err: unknown) => ({ error: err || true }));
  if (error) {
    useAuth.setState({ busy: false, problem: "Your devices couldn't be signed out, so you're still signed in. Check your connection and try again." });
    return;
  }
  cloud.stop();
  useAuth.setState({ user: null, busy: false });
  drawButton();
  FX.toast({ icon: "✓", kicker: "ACCOUNT", title: "Signed Out Everywhere", text: "Your other devices sign out within about an hour.", ms: 4200 });
}

/** What the account holds, for Download My Data. Null: not signed in. Throws if it couldn't be reached. */
export async function accountCopy(): Promise<{ user: User; saves: cloud.SavedPart[] } | null> {
  if (!useAuth.getState().user && !saved(KEY)) return null;
  const failed = () => new Error("Your account couldn't be reached, so nothing was downloaded. Check your connection and try again.");
  const c = await connect().catch(() => { throw failed(); });
  const { user } = useAuth.getState();
  if (!c || !user?.id) return null;
  return { user, saves: await cloud.copySaves(c, user.id).catch(() => { throw failed(); }) };
}

/** Erase Cloud Data: the account's copy goes, and this browser signs out so it isn't saved again. False: not signed in. Throws if it couldn't be reached. */
export async function eraseCloudData(): Promise<boolean> {
  const c = await connect().catch(() => { throw new Error("Your account couldn't be reached, so nothing was erased. Check your connection and try again."); });
  const { user } = useAuth.getState();
  if (!c || !user?.id) return false;
  await cloud.eraseSaves(c, user.id);
  await signOut();
  return true;
}

/** The account's copy was erased from another device: this one stops saving too, and keeps its own progress. */
export async function erasedElsewhere(): Promise<void> {
  cloud.forget();
  await signOut();
  FX.toast({ icon: "☁️", kicker: "ACCOUNT", title: "Cloud Data Was Erased", text: "It was erased on another device. Your progress here is still in this browser. Sign in to save it again.", ms: 6500 });
}

export async function deleteAccount(): Promise<void> {
  if (!client || useAuth.getState().busy) return;
  const sure = await U.ask({ title: "Delete Account?", text: "Your account, your leaderboard name and scores, and your friends list are removed, and the progress saved to it. Progress saved in this browser stays. This can't be undone.", yes: "Delete", no: "Cancel" });
  if (!sure) return;
  // (asked now: the keys that can take them down go with the account's save)
  const shared = Maker.count();
  if (shared && await U.ask({ title: "Remove Your Shared Puzzles Too?", yes: "Remove", no: "Keep",
    text: `${shared === 1 ? "The puzzle you made and shared comes" : `The ${shared} puzzles you made and shared come`} down, and the links stop working. Kept ones stay up until nobody has opened them for 90 days.` })) {
    try { await Maker.deleteAll(); }
    catch { useAuth.setState({ problem: "Your shared puzzles couldn't all be removed, so your account wasn't deleted. Try again in a little while." }); return; }
  }
  await removeAccount();
}

/** Someone too young for an account or a leaderboard name (core/age.ts): both are removed, their progress here stays. */
export async function removeForAge(): Promise<void> {
  if (useAuth.getState().user && client) { await removeAccount(); return; }
  if (!Leaderboard.hasName()) return;
  try { await Leaderboard.eraseAll(); } catch { return; }                  // (asked for again on the next visit)
  document.dispatchEvent(new CustomEvent("schmoll:name"));
}

async function removeAccount(): Promise<void> {
  if (!client) return;
  useAuth.setState({ busy: true, problem: "" });
  const { error } = await client.rpc("delete_my_account"); // supabase/schema.sql
  useAuth.setState({ busy: false });
  if (error) {
    useAuth.setState({ problem: "The account couldn't be deleted. Email " + U.CONTACT + " and it will be." });
    return;
  }
  cloud.stop();                                            // (the saved copy went with the account)
  U.store.remove("cloud");
  // the leaderboard name and scores, the friend code and the friends list go with it
  let leftOver = false;
  try { await Leaderboard.eraseAll(); } catch { leftOver = true; }
  for (const key of ["friends", "friendFavs", "friendRemovals"]) U.store.remove(key);
  document.dispatchEvent(new CustomEvent("schmoll:name"));
  await signOut();
  if (leftOver) useAuth.setState({ problem: "Your account was deleted, but your leaderboard name couldn't be removed. Use Remove My Name in the Privacy Notice, or email " + U.CONTACT + "." });
}

/**
 * Coming back from Google: the address carries a one-time code (or an error). Trade the code for a session, then tidy
 * the address and show the account page. Only when this browser started a sign-in. True if it was one.
 */
export async function comeBack(show: () => void, greet?: (user: User) => void): Promise<boolean> {
  const query = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
  const code = query.get("code"), failed = query.get("error_description") || hash.get("error_description");
  if (!saved(VERIFIER) || (!code && !failed)) return false;
  history.replaceState(null, "", location.pathname + "#account");
  dispatchEvent(new HashChangeEvent("hashchange"));
  let signedIn: User | null = null;
  try {
    if (failed) throw new Error(failed);
    const c = await connect();
    if (!c) return true;
    const { data, error } = await c.auth.exchangeCodeForSession(code!);
    if (error) throw error;
    useAuth.setState({ problem: "" });
    signedIn = data?.session?.user ?? data?.user ?? null;
  } catch (err) {
    console.warn("sign-in", err);
    useAuth.setState({ problem: "Signing in didn't finish. Try again." });
    try { localStorage.removeItem(VERIFIER); } catch { /* storage blocked */ }
  }
  show();
  if (signedIn) greet?.(signedIn);
  return true;
}

/** Wakes the session this browser already has, once the page is quiet. */
export function wakeSession(): void {
  if (!saved(KEY)) return;
  const go = () => void connect().then(drawButton).catch(() => {});
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 800);
}
