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
export const save = (friends: Friend[]): void => { U.store.set("friends", friends); };

const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** What the server holds on these codes, and your own code. */
export async function look(wanted: string[]): Promise<{ code?: string; friends?: Friend[] }> {
  let reply: Response;
  try {
    reply = await fetch("/api/friends", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player: Leaderboard.playerId(), date: today(), codes: wanted }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again later.");
  }
  const said = (await reply.json().catch(() => ({}))) as { code?: string; friends?: Friend[]; message?: unknown };
  if (!reply.ok) {
    throw new Error(reply.status === 400 && typeof said.message === "string" ? said.message
      : reply.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the server. Try again later.");
  }
  return said;
}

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
  const name = said.friends?.[0]?.name ?? "";
  save([...list().filter(f => f.code !== code), { code, name }]);
  return name;
}
