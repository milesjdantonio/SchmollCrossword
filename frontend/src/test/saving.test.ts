// What the player sees of saving, on the real cloud.ts with a stand-in for the account's table
import { beforeEach, describe, expect, it, vi } from "vitest";

const kept = new Map<string, any>();
let view = "home", rows: Record<string, any> = {}, writes = 0, clock = 0, down = false, asks: string[] = [], hold: (() => void) | null = null;
const handlers: Record<string, (() => void)[]> = {};
const store = { get: (k: string, d: unknown) => (kept.has(k) ? JSON.parse(kept.get(k)) : d), set: (k: string, v: unknown) => { kept.set(k, JSON.stringify(v)); return true; }, remove: (k: string) => kept.delete(k) };
vi.stubGlobal("Settings", { defaults: () => ({}), all: () => ({}), set: () => {}, on: () => {} });
vi.stubGlobal("U", { store, view: () => view, ask: async (o: { title: string }) => { asks.push(o.title); return false; }, hash: (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) });
const taken: string[] = [];
vi.stubGlobal("Game", { stopSaving: () => { taken.push("page starts again"); }, flushSave: () => {}, takeIn: () => taken.push("games") });
vi.stubGlobal("Campaign", { takeIn: () => taken.push("campaign") });
vi.stubGlobal("Bus", { on: (e: string, f: () => void) => { (handlers[e] ??= []).push(f); } });
vi.stubGlobal("FX", { toast: () => {} });

const wait = (make: () => unknown) => new Promise(ok => { const go = () => ok(down ? { data: null, error: { message: "offline" } } : { data: make(), error: null }); if (hold) hold = go; else go(); });
const query = (make: (eq: Record<string, string>) => unknown) => {
  const eq: Record<string, string> = {}, q: any = { eq: (k: string, v: string) => { eq[k] = v; return q; }, select: () => q, then: (a: any, b: any) => wait(() => make(eq)).then(a, b) };
  return q;
};
const db: any = { from: () => ({
  select: () => query(() => Object.values(rows)),
  insert: (r: any) => query(() => { writes++; rows[r.name] = { name: r.name, data: r.data, updated_at: "t" + ++clock }; return [rows[r.name]]; }),
  update: (r: any) => query(eq => { const row = rows[eq.name!]; if (row?.updated_at !== eq.updated_at) return []; writes++; row.data = r.data; row.updated_at = "t" + ++clock; return [row]; }),
}) };
const settle = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); };
const leaving = () => { const e = new Event("beforeunload", { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; };
const chip = () => document.querySelector<HTMLElement>(".save-chip")?.dataset.state ?? "";

let cloud: typeof import("../features/account/cloud"), saving: typeof import("../features/account/saving");
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  kept.clear(); rows = {}; writes = 0; asks = []; taken.length = 0; down = false; hold = null; view = "home";
  for (const k of Object.keys(handlers)) delete handlers[k];
  document.body.innerHTML = '<button id="me-save" hidden></button>';
  cloud = await import("../features/account/cloud");
  saving = await import("../features/account/saving");
  store.set("saveTold", true);
  store.set("dailyScores", { "20261226-easy": { score: 150 } });
});

describe("saving, as the player sees it", () => {
  it("asks someone who was signed in before the age question, and sends nothing until they answer", async () => {
    saving.startSaving(); dispatchEvent(new Event("load"));
    cloud.wait();
    await settle(2000);
    expect(asks).toEqual(["Turn On Cloud Saves?"]);
    expect(writes).toBe(0);
    expect(document.getElementById("me-save")!.hidden).toBe(false);
    cloud.useCloud.setState({ state: "off" }); cloud.wait();
    await settle(4000);
    expect(asks).toHaveLength(1);                          // (once a day)
  });

  it("turns the icon and holds the page only while something is on its way", async () => {
    store.set("age", { ok: true });
    saving.startSaving(); dispatchEvent(new Event("load"));
    expect(leaving()).toBe(false);
    hold = () => {};
    cloud.start(db, "u");
    await settle();
    expect(chip()).toBe("saving");
    expect(leaving()).toBe(true);
    const go = hold; hold = null; go!();
    await settle(1200);
    expect(rows.dailyScores.data.v).toEqual({ "20261226-easy": { score: 150 } });
    expect(chip()).toBe("saved");
    expect(leaving()).toBe(false);
    await settle(2000);
    expect(chip()).toBe("");
    cloud.stop();
  });

  it("saves soon after a puzzle ends, and Save Now works during one", async () => {
    store.set("age", { ok: true });
    saving.startSaving(); dispatchEvent(new Event("load"));
    cloud.start(db, "u");
    await settle(100);
    view = "game";
    store.set("dailyScores", { "20261226-easy": { score: 150 }, "20261226-medium": { score: 200 } });
    handlers.results!.forEach(f => f());
    await settle(3000);
    expect(Object.keys(rows.dailyScores.data.v)).toHaveLength(2);
    store.set("dailyScores", { a: 1, b: 2, c: 3 });
    expect(await cloud.saveNow()).toBe("saved");
    expect(Object.keys(rows.dailyScores.data.v)).toHaveLength(3);
    cloud.stop();
  });

  it("takes in what another device did without starting the page again, and waits while something is in use", async () => {
    store.set("age", { ok: true });
    store.set("campaign", { coins: 100, levels: { "paper-1": { stars: 3 } } });
    saving.startSaving(); dispatchEvent(new Event("load"));
    cloud.start(db, "u");
    await settle(100);
    let drawn = 0;
    const synced = () => { drawn++; };
    document.addEventListener("schmoll:synced", synced);
    const other = (coins: number) => { rows.campaign = { name: "campaign", data: { v: { coins, levels: { "paper-1": { stars: 3 } } } }, updated_at: "t" + ++clock }; };
    other(130);
    expect(await cloud.saveNow()).toBe("saved");
    expect(store.get("campaign", {} as any).coins).toBe(130);
    expect([taken, drawn]).toEqual([["campaign"], 1]);
    // both changed, while a name is being typed: sent up only once the box is left
    document.body.insertAdjacentHTML("beforeend", "<input id=x>");
    document.getElementById("x")!.focus();
    other(150);
    store.set("campaign", { coins: 135, levels: { "paper-1": { stars: 3 } } });
    handlers.results!.forEach(f => f());
    await settle(8000);
    expect(store.get("campaign", {} as any).coins).toBe(135);
    document.getElementById("x")!.blur();
    await settle(3000);
    expect(store.get("campaign", {} as any).coins).toBe(155);
    expect(rows.campaign.data.v.coins).toBe(155);
    expect([taken, drawn]).toEqual([["campaign", "campaign"], 2]);
    await settle(65_000);
    expect(drawn).toBe(2);
    document.removeEventListener("schmoll:synced", synced);
    cloud.stop();
  });

  it("says so when the account can't be reached, and keeps what's here", async () => {
    store.set("age", { ok: true });
    saving.startSaving(); dispatchEvent(new Event("load"));
    cloud.start(db, "u");
    await settle(100);
    down = true;
    store.set("dailyScores", { a: 1 });
    expect(await cloud.saveNow()).toBe("waiting");
    expect(leaving()).toBe(false);
    expect(store.get("dailyScores", null)).toEqual({ a: 1 });
    cloud.stop();
  });
});
