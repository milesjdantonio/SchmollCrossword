// Putting two copies of a save together: this browser's and the account's (cloud.ts), when both changed since they last
// matched. Things a player has earned for good are kept from both. Things that go down as well as up (coins, items,
// boxes, freezes) are worked out from the copy both started from: what each side gained or spent since then is counted
// once. With no such copy (an account's first time in this browser) both sides count in full.

type Obj = Record<string, any>;

/** The parts of the browser's save an account keeps. "settings" also holds friends and the Builder's puzzles (shared.ts). */
export const PARTS = ["identity", "dailyScores", "weekly", "archive", "achievements", "campaign", "companions", "rewards", "quests", "dayquests", "freezes", "progress", "settings"] as const;
export type Part = (typeof PARTS)[number];

const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? v as Obj : {});
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** The same text for the same value, whatever order its keys are in (the database sorts them its own way). */
export function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).filter(k => (v as Obj)[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + canon((v as Obj)[k])).join(",")}}`;
  return JSON.stringify(v ?? null);
}

// What the campaign gives everyone to begin with (campaign.ts), so two devices don't count it twice
const START_COINS = 50;

/** A part the game made by itself, with nothing of the player's in it yet: it never stands against a real one. */
export function blank(part: Part, value: unknown): boolean {
  if (value == null) return true;
  const v = obj(value), none = (...keys: string[]) => keys.every(k => !v[k] || (typeof v[k] === "object" && !Object.keys(v[k]).length));
  if (part === "campaign") return none("levels", "hero", "specials", "resets", "modesDone");
  if (part === "rewards") return none("owned", "boxes", "badges", "mastered");
  if (part === "achievements") return none("unlocked", "counts");
  if (part === "quests" || part === "dayquests") return none("progress", "done", "granted");
  if (part === "identity") return !v.player && none("board");
  return !Object.keys(v).length;
}

/** What has to be remembered of a matched copy, to work out later what each side gained or spent. */
export function keepOf(part: Part, value: unknown): unknown {
  const v = obj(value);
  if (part === "campaign") return { coins: num(v.coins), items: obj(v.items), owned: obj(v.owned), bought: num(v.bought), spent: num(v.spent) };
  if (part === "rewards") return { boxes: arr(v.boxes).map(b => b.id) };
  if (part === "freezes") return { n: num(v.n), gift: num(v.gift) };
  if (part === "achievements") return { counts: obj(v.counts) };
  if (part === "settings") return value;
  return null;
}

const count = (base: unknown, mine: unknown, theirs: unknown) => Math.max(0, num(mine) + num(theirs) - num(base));
function counts(base: unknown, mine: unknown, theirs: unknown): Obj {
  const b = obj(base), m = obj(mine), t = obj(theirs), out: Obj = {};
  for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) out[k] = typeof (m[k] ?? t[k]) === "number" ? count(b[k], m[k], t[k]) : m[k] ?? t[k];
  return out;
}
const union = (...lists: unknown[]) => [...new Set(lists.flatMap(arr))];
/** Both sides' entries; for one both have, theirs (the account had it first). */
const entries = (mine: unknown, theirs: unknown): Obj => ({ ...obj(mine), ...obj(theirs) });

function campaign(base: Obj, mine: Obj, theirs: Obj): Obj {
  // a campaign started over on one device stays started over
  if (num(mine.resets) !== num(theirs.resets)) return num(mine.resets) > num(theirs.resets) ? mine : theirs;
  const out: Obj = { ...theirs, ...mine };
  out.levels = { ...obj(theirs.levels) };
  for (const [k, r] of Object.entries<any>(obj(mine.levels))) {
    const o = out.levels[k];
    if (!o) { out.levels[k] = r; continue; }
    const seconds = Math.min(o.seconds || Infinity, r.seconds || Infinity);
    out.levels[k] = { ...o, ...r, stars: Math.max(num(o.stars), num(r.stars)) };
    if (Number.isFinite(seconds)) out.levels[k].seconds = seconds; else delete out.levels[k].seconds;
  }
  for (const k of ["coins", "bought", "spent"]) if (k in mine || k in theirs) out[k] = count(base[k] ?? (k === "coins" ? START_COINS : 0), mine[k], theirs[k]);
  for (const k of ["items", "owned"]) if (k in mine || k in theirs) out[k] = counts(base[k], mine[k], theirs[k]);
  for (const k of ["heists", "visited", "secrets", "modesDone"]) if (k in mine || k in theirs) out[k] = entries(mine[k], theirs[k]);
  if (mine.arrived != null || theirs.arrived != null) out.arrived = Math.max(mine.arrived ?? -1, theirs.arrived ?? -1);
  for (const k of ["storySeen", "riftArrived"]) if (mine[k] || theirs[k]) out[k] = true;
  // (a hero the player made beats one that was picked for a new player)
  if (theirs.hero && (!mine.hero || (mine.heroNew && !theirs.heroNew))) out.hero = theirs.hero;
  if (!mine.heroNew || !theirs.heroNew) { if ((mine.hero && !mine.heroNew) || (theirs.hero && !theirs.heroNew)) delete out.heroNew; }
  if (!mine.needMode || !theirs.needMode) { delete out.needMode; out.mode = mine.mode ?? theirs.mode; if (out.mode == null) delete out.mode; }
  if (mine.specials || theirs.specials) {                        // the Daily Boss's stars and attempts only go up
    const m = obj(mine.specials), t = obj(theirs.specials);
    out.specials = { ...t, ...m };
    for (const k of Object.keys(out.specials)) if (typeof m[k] === "number" && typeof t[k] === "number") out.specials[k] = Math.max(m[k], t[k]);
  }
  return out;
}

function quests(mine: Obj, theirs: Obj, when: "week" | "day"): Obj {
  if (mine[when] !== theirs[when] || mine.v !== theirs.v) return String(mine[when] ?? "") >= String(theirs[when] ?? "") ? mine : theirs;
  const out: Obj = { ...theirs, ...mine, progress: { ...obj(theirs.progress) }, sets: { ...obj(theirs.sets) } };
  for (const [id, set] of Object.entries(obj(mine.sets))) out.sets[id] = union(out.sets[id], set);
  for (const [id, n] of Object.entries(obj(mine.progress))) out.progress[id] = Math.max(num(n), num(out.progress[id]), arr(out.sets[id]).length);
  for (const k of ["done", "granted"]) out[k] = entries(mine[k], theirs[k]);
  for (const k of ["badge", "bonus", "puzzle"]) if (mine[k] || theirs[k]) out[k] = true;
  return out;
}

const same = (a: unknown, b: unknown) => canon(a) === canon(b);
/** One choice: the side that changed it since they matched. Both did: this browser's, or the account's the first time. */
const choice = (base: Obj | null, k: string, mine: Obj, theirs: Obj) =>
  same(mine[k], base?.[k]) ? theirs[k] : same(theirs[k], base?.[k]) || base ? mine[k] : theirs[k];
/** A list: both sides' entries, without those either side has taken off. */
function list(base: unknown, mine: unknown, theirs: unknown, id: (x: any) => unknown): any[] {
  const had = new Set(arr(base).map(id)), m = new Set(arr(mine).map(id)), t = new Set(arr(theirs).map(id));
  return [...arr(theirs), ...arr(mine).filter(x => !t.has(id(x)))].filter(x => !had.has(id(x)) || (m.has(id(x)) && t.has(id(x))));
}
function settings(base: Obj | null, mine: Obj, theirs: Obj): Obj {
  const out: Obj = {}, m = obj(mine.set), t = obj(theirs.set), b = base && obj(base.set);
  if (mine.set || theirs.set) {
    out.set = {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const v = choice(b, k, m, t); if (v !== undefined) out.set[k] = v; }
  }
  const lists: [string, (x: any) => unknown][] = [["friends", f => f?.code], ["friendFavs", c => c], ["made", p => p?.id]];
  for (const [k, id] of lists) if (mine[k] || theirs[k]) out[k] = list(base?.[k], mine[k], theirs[k], id);
  if (out.made) out.made.sort((x: any, y: any) => num(y?.at) - num(x?.at));
  for (const k of ["maker", "rift"]) { const v = choice(base, k, mine, theirs); if (v != null) out[k] = v; }
  if (mine.challenges || theirs.challenges) out.challenges = entries(mine.challenges, theirs.challenges);
  if (mine["arcade.hi"] != null || theirs["arcade.hi"] != null) out["arcade.hi"] = Math.max(num(mine["arcade.hi"]), num(theirs["arcade.hi"]));
  return out;
}

export function merge(part: Part, base: unknown, mineRaw: unknown, theirsRaw: unknown): unknown {
  if (mineRaw == null) return theirsRaw;
  if (theirsRaw == null) return mineRaw;
  const b = obj(base), mine = obj(mineRaw), theirs = obj(theirsRaw);
  switch (part) {
    case "identity": {
      const m = obj(mine.board), t = obj(theirs.board);
      return { player: theirs.player ?? mine.player ?? null, board: { ...m, ...t, posted: entries(m.posted, t.posted) } };
    }
    case "dailyScores": {
      const out = entries(mine, theirs);
      for (const k of Object.keys(mine)) if (k.endsWith("-boss") && num(mine[k]?.points) > num(theirs[k]?.points)) out[k] = mine[k];
      return out;
    }
    case "archive": {
      const out = entries(mine, theirs);
      for (const k of Object.keys(mine)) if (theirs[k]?.surrendered && !mine[k]?.surrendered) out[k] = mine[k];
      return out;
    }
    case "weekly": return entries(mine, theirs);
    case "achievements": return { ...theirs, ...mine, unlocked: entries(mine.unlocked, theirs.unlocked), worlds: entries(mine.worlds, theirs.worlds), counts: counts(b.counts, mine.counts, theirs.counts) };
    case "campaign": return campaign(b, mine, theirs);
    case "companions": {
      const out = entries(mine, theirs);
      for (const k of Object.keys(mine)) if (typeof mine[k] === "number") out[k] = Math.max(mine[k], num(theirs[k]));
      return out;
    }
    case "rewards": {
      const had = new Set(arr(b.boxes)), mineIds = new Set(arr(mine.boxes).map(x => x.id)), theirIds = new Set(arr(theirs.boxes).map(x => x.id));
      const boxes = [...arr(theirs.boxes), ...arr(mine.boxes).filter(x => !theirIds.has(x.id))]
        .filter(x => !had.has(x.id) || (mineIds.has(x.id) && theirIds.has(x.id)));       // (opened on one side: gone)
      return { ...theirs, ...mine, boxes, owned: union(theirs.owned, mine.owned), badges: union(theirs.badges, mine.badges), mastered: union(theirs.mastered, mine.mastered) };
    }
    case "quests": return quests(mine, theirs, "week");
    case "dayquests": return quests(mine, theirs, "day");
    case "freezes": {
      // (the freezes everyone starts with count once, even when both devices gave them)
      const twice = !b.gift && mine.gift && theirs.gift ? num(mine.gift) : 0, gift = Math.max(num(mine.gift), num(theirs.gift));
      return { n: Math.max(0, count(b.n, mine.n, theirs.n) - twice), days: union(theirs.days, mine.days).sort(), ...(gift ? { gift } : {}) };
    }
    case "progress": {                                          // each puzzle as it was left last
      const out = entries(mine, theirs);
      for (const k of Object.keys(mine)) if (!theirs[k] || num(mine[k]?.at) >= num(theirs[k]?.at)) out[k] = mine[k];
      return out;
    }
    case "settings": return settings(base == null ? null : b, mine, theirs);
  }
}
