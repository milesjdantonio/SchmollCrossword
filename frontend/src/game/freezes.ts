// Streak freezes: won from General Boxes (boxes.ts), each one covers a missed day by itself, so a streak isn't lost.
//   Saved in this browser: schmoll.freezes { n: how many you have, days: ["20261224", ...] the days they covered }
// A covered day keeps the streak going but doesn't add to it. Freezes are only used when they can save the streak
// (enough of them for every missed day) and when it's worth it (never more freezes than the streak has days).
import { GRACE_MINUTES, calculateStreaks, dayKey, type Scores } from "./score";

export interface FreezeStore { n: number; days: string[] }
export interface Saved { used: number; left: number; streak: number }

const KEEP = 400;                 // covered days remembered

export function read(): FreezeStore {
  const f = U.store.get("freezes", null) as Partial<FreezeStore> | null;
  return {
    n: f && Number.isFinite(f.n) ? Math.max(0, Math.floor(f.n!)) : 0,
    days: f && Array.isArray(f.days) ? f.days.filter(d => /^\d{8}$/.test(d)) : [],
  };
}

const asDate = (key: string) => new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8)));
const after = (key: string, days = 1) => { const d = asDate(key); d.setDate(d.getDate() + days); return dayKey(d); };

/** The days freezes would have to cover for the streak to go on, or none if they can't or shouldn't. */
export function toCover(scores: Scores, f: FreezeStore, now: Date): string[] {
  const today = dayKey(now), kept = new Set(f.days);
  // just after midnight, a daily started yesterday can still count
  if (now.getHours() * 60 + now.getMinutes() < GRACE_MINUTES) return [];
  let last = "";
  for (const key of Object.keys(scores)) if (!scores[key]!.surrendered && key.slice(0, 8) < today && key.slice(0, 8) > last) last = key.slice(0, 8);
  if (!/^\d{8}$/.test(last)) return [];
  const missed: string[] = [];
  for (let d = after(last); d < today; d = after(d)) {
    if (kept.has(d)) continue;
    missed.push(d);
    if (missed.length > f.n) return [];
  }
  if (!missed.length) return [];
  const before = calculateStreaks(scores, asDate(last), f.days).current;
  return missed.length <= before ? missed : [];
}

/** Uses freezes for days missed since the last visit. Says what it did, or null if nothing was needed. */
export function settle(scores: Scores, now = new Date()): Saved | null {
  const f = read();
  if (!f.n) return null;
  const days = toCover(scores, f, now);
  if (!days.length) return null;
  const next = { n: f.n - days.length, days: [...f.days, ...days].slice(-KEEP) };
  U.store.set("freezes", next);
  if (read().n !== next.n) return null;                     // storage is blocked: nothing was spent, so nothing is claimed
  return { used: days.length, left: next.n, streak: calculateStreaks(scores, now, next.days).current };
}

/** The streak as it stands, with freezes used first if a day was missed. */
export function streaks(scores: Scores, now = new Date()): { current: number; best: number } {
  const saved = settle(scores, now);
  if (saved) setTimeout(() => announce(saved), 1200);
  return calculateStreaks(scores, now, read().days);
}

function announce({ used, left, streak }: Saved): void {
  FX.toast({ icon: "❄️", kicker: "STREAK FREEZE", title: `Your ${streak}-Day Streak Is Safe`, ms: 7000,
    text: `You missed ${used === 1 ? "a day" : used + " days"}, so ${used === 1 ? "a freeze was" : used + " freezes were"} used. ${left ? left + " left." : "None left: General Boxes can hold more."}` });
}
