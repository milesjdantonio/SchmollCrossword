// Friends: every player has a friend code; adding someone's code shows their name and posted scores. The list stays
// in this browser ("schmoll.friends"). The code can't be used to post or remove anything.

export const MAX_FRIENDS = 50;

export interface Friend {
  code: string;
  name?: string;
  icon?: string;
  banner?: string;
  today?: number;
  week?: number;
  days?: number;
  streak?: number;
  /** The code is one its owner has since replaced: friends who have it keep seeing them, but it can't add anyone new. */
  retired?: boolean;
}

export const tidy = (typed: string): string => String(typed || "").replace(/[\s-]/g, "").toUpperCase();
export const pretty = (code: string): string => code.slice(0, 4) + "-" + code.slice(4);

export function list(): Friend[] {
  const saved = U.store.get<unknown>("friends", []);
  return Array.isArray(saved)
    ? saved.filter((f): f is Friend => !!f && /^[A-Z2-9]{8}$/.test(f.code)).slice(0, MAX_FRIENDS)
    : [];
}
export const codes = (): string[] => list().map(f => f.code);

/** Friends you've starred; they come first in the list. Kept in this browser only. */
export function favourites(): string[] {
  const saved = U.store.get<unknown>("friendFavs", []);
  return Array.isArray(saved) ? saved.filter((c): c is string => typeof c === "string" && /^[A-Z2-9]{8}$/.test(c)) : [];
}
export function toggleFavourite(code: string): boolean {
  const now = favourites(), on = !now.includes(code);
  U.store.set("friendFavs", on ? [...now, code] : now.filter(c => c !== code));
  return on;
}
export const save = (friends: Friend[]): void => { U.store.set("friends", friends); };

/** People removed here that the server hasn't been told about yet; it tells each of them on their next visit. */
const pending = (): string[] => {
  const saved = U.store.get<unknown>("friendRemovals", []);
  return Array.isArray(saved) ? saved.filter((c): c is string => typeof c === "string" && /^[A-Z2-9]{8}$/.test(c)).slice(0, 200) : [];
};
export async function tell(): Promise<void> {
  for (const code of pending()) {
    try {
      const reply = await fetch("/api/friends/remove", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player: Leaderboard.playerId(), code }),
      });
      if (reply.ok || reply.status === 400) U.store.set("friendRemovals", pending().filter(c => c !== code)); else break;
    } catch { break; }
  }
}
/** Takes someone off the list and has the server take you off theirs. */
export function removeFriend(code: string): void {
  save(list().filter(f => f.code !== code));
  U.store.set("friendFavs", favourites().filter(c => c !== code));
  U.store.set("friendRemovals", [...new Set([...pending(), code])]);
  void tell();
}

const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** What the server holds on these codes, and your own code. */
export async function look(wanted: string[]): Promise<{ code?: string; friends?: Friend[]; gone?: string[] }> {
  let reply: Response;
  try {
    reply = await fetch("/api/friends", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player: Leaderboard.playerId(), date: today(), codes: wanted }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again later.");
  }
  const said = (await reply.json().catch(() => ({}))) as { code?: string; friends?: Friend[]; gone?: string[]; message?: unknown };
  if (!reply.ok) {
    throw new Error(reply.status === 400 && typeof said.message === "string" ? said.message
      : reply.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the server. Try again later.");
  }
  // someone who removed you comes off your list too
  if (Array.isArray(said.gone) && said.gone.length) { const gone = new Set(said.gone); save(list().filter(f => !gone.has(f.code))); }
  void tell();
  return said;
}

/** Asks the server what it holds, which also applies removals and sends yours. */
export const sync = (): Promise<unknown> => look(codes()).catch(() => undefined);

/** Retires your code and gives the next one. */
export async function newCode(): Promise<string> {
  const reply = await fetch("/api/friends/new-code", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player: Leaderboard.playerId() }),
  });
  if (!reply.ok) throw new Error("the code wasn't changed");
  return ((await reply.json()) as { code?: string }).code ?? "";
}

/** Checks a code and adds it; resolves to their name ("" if they haven't posted yet). */
export async function add(typed: string): Promise<string> {
  const code = tidy(typed);
  if (code.length !== 8) throw new Error("A friend code is 8 letters and numbers.");
  if (codes().includes(code)) throw new Error("You've already added them.");
  if (list().length >= MAX_FRIENDS) throw new Error(`You can add up to ${MAX_FRIENDS} friends.`);
  const said = await look([code]);
  if (said.code === code) throw new Error("That's your own code.");
  if (said.friends?.[0]?.retired) throw new Error("That code is out of date. Ask them for their new one.");
  U.store.set("friendRemovals", pending().filter(c => c !== code));
  const name = said.friends?.[0]?.name ?? "";
  save([...list().filter(f => f.code !== code), { code, name }]);
  return name;
}
