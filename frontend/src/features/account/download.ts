// Download My Data: one JSON file with what this browser keeps and, when signed in, what the account holds. It's made here
// in the browser; nothing new is sent anywhere. The sign-in session is left out: with it, whoever has the file could use the account.
import { accountCopy } from "./auth";

const ABOUT = "Your Schmoll Crossword data. 'browser' is what this browser keeps; 'account' is what your account holds, if you were signed in. "
  + "Keep this file private: your player ID can change or remove your leaderboard scores, and the keys under 'made' can delete puzzles you shared.";

/** Everything the game keeps in this browser, but not the sign-in session. */
export function browserData(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(localStorage).sort()) {
    if (!/^schmoll[.-]/.test(k) || /^schmoll\.auth($|-)/.test(k)) continue;
    const raw = localStorage.getItem(k)!;
    try { out[k] = JSON.parse(raw); } catch { out[k] = raw; }
  }
  return out;
}

/** Throws, with words to show, if the account couldn't be read: half a copy would look like a whole one. */
export async function downloadData(): Promise<void> {
  Game.flushSave();                                      // (the letters just typed too)
  const account = await accountCopy(), now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");          // (the player's own date)
  const text = JSON.stringify({ about: ABOUT, downloaded: now.toISOString(), account, browser: browserData() }, null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `schmoll-crossword-data-${day}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
