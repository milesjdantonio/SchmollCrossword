// The "settings" part of an account's save: how the game is set up (world, light or dark, sound, keys...) and the lists that
// are kept beside the progress (friends, Builder puzzles, challenges). Read from the browser and put back here; merged in merge.ts.
//   { set, friends, friendFavs, made, maker, challenges, arcade.hi, rift }: only what there is; set holds only what isn't at its default

import { canon } from "./merge";

/** These suit one screen or one computer, so each device keeps its own. */
const DEVICE = new Set(["zoom", "performance", "detailBackground", "detailEffects", "detailSharp", "detailGlow", "detailDecor", "showFps", "soundV"]);
const LISTS = ["friends", "friendFavs", "made", "maker", "challenges", "arcade.hi", "rift"] as const;
export interface Shared { set?: Record<string, unknown>; [list: string]: unknown }

const keys = () => Object.keys(Settings.defaults()).filter(k => !DEVICE.has(k));

/** This browser's, or null when it has none of it. */
export function readShared(): Shared | null {
  const out: Shared = {}, saved = U.store.get<Record<string, unknown> | null>("settings", null), was = Settings.defaults();
  if (saved) {
    out.set = {};
    for (const k of keys()) if (saved[k] !== undefined && canon(saved[k]) !== canon(was[k])) out.set[k] = saved[k];
  }
  for (const k of LISTS) { const v = U.store.get<unknown>(k, null); if (v != null) out[k] = v; }
  return Object.keys(out).length ? out : null;
}

function putSettings(set: Record<string, unknown>): void {
  const was = Settings.defaults();
  for (const k of keys()) Settings.set(k, set[k] ?? was[k]);
  U.store.set("settings", Settings.all());                 // (there even when everything is at its default: a choice too)
}
export function putShared(v: Shared): void {
  if (v.set) putSettings(v.set);
  for (const k of LISTS) if (v[k] != null) U.store.set(k, v[k]); else U.store.remove(k);
}

/** Another account's lists leave this browser; how the game is set up stays until that account's own arrives. */
export const clearShared = (): void => { for (const k of LISTS) U.store.remove(k); };

/** Takes it over while the page runs, when only settings differ. False: the page has to start again with it. */
export function putLive(v: Shared): boolean {
  const mine = readShared() ?? {}, rest = (s: Shared) => canon(LISTS.map(k => s[k] ?? null));
  if (!v.set || rest(mine) !== rest(v) || U.view() === "settings") return false;
  putSettings(v.set);
  return true;
}
