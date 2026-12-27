import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Part, canon, merge } from "../features/account/merge";
import { type Known, type Row, type Table, changed, hashOf, push, sync } from "../features/account/sync";

type Save = Partial<Record<Part, any>>;
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** The account's copy, with the server's clock and keys kept in its own order, as the database does. */
class Cloud implements Table {
  rows = new Map<string, Row>();
  clock = 0;
  lost = false;                                               // the save arrives, its answer doesn't
  constructor(public down = false) {}
  list = async () => { if (this.down) throw new Error("offline"); return [...this.rows.values()].map(copy); };
  write = async (part: Part, value: unknown, at: string | null, by: string[]) => {
    if (this.down) throw new Error("offline");
    if ((this.rows.get(part)?.updated_at ?? null) !== at) return null;
    const updated_at = "t" + ++this.clock;
    this.rows.set(part, { name: part, data: { v: JSON.parse(canon(value)), by }, updated_at });
    if (this.lost) throw new Error("closed");
    return updated_at;
  };
}
class Device {
  known: Known = { user: "u", parts: {} };
  constructor(public save: Save = {}) {}
  local = { read: (p: Part) => (this.save[p] == null ? null : copy(this.save[p])) };
  note = (sent: Known["sent"]) => { this.known = { ...this.known, sent: copy(sent) }; };
  async sync(cloud: Table) {
    const r = await sync(this.local, cloud, this.known, this.note);
    this.known = r.known;
    Object.assign(this.save, copy(r.down));
    return Object.keys(r.down);
  }
  async push(cloud: Table) { const r = await push(this.local, cloud, this.known, this.note); this.known = r.known; return r.clean; }
}

describe("cloud saves", () => {
  beforeEach(() => { vi.stubGlobal("U", { hash: (t: string) => { let h = 0; for (const c of t) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; } }); });

  it("bring everything to a new device, and to a browser that was cleared", async () => {
    const cloud = new Cloud(), laptop = new Device({ campaign: { coins: 90, levels: { "paper-1": { stars: 3 } } }, dailyScores: { "20261224-easy": { points: 200 } }, freezes: { n: 2, days: [] } });
    await laptop.sync(cloud);
    const phone = new Device();
    await phone.sync(cloud);
    expect(phone.save).toEqual(laptop.save);
    expect(await phone.sync(cloud)).toEqual([]);              // matched: nothing more to do
    laptop.save = {};                                         // storage cleared, still signed in
    await laptop.sync(cloud);
    expect(laptop.save).toEqual(phone.save);
  });

  it("stay erased when another device erased them, and keep what's here", async () => {
    const cloud = new Cloud(), laptop = new Device({ campaign: { coins: 90, levels: { "paper-1": { stars: 3 } } }, dailyScores: { "20261224-easy": { points: 200 } } }), phone = new Device();
    await laptop.sync(cloud);
    await phone.sync(cloud);
    cloud.rows.clear();                                       // Erase Cloud Data, on the laptop
    phone.save.campaign = { ...phone.save.campaign, coins: 120 };
    phone.save.freezes = { n: 1, days: [] };                  // (a part the account never had)
    expect(await phone.push(cloud)).toBe(false);
    expect((await sync(phone.local, cloud, phone.known)).erased).toBe(true);
    expect(cloud.rows.size).toBe(0);
    expect(phone.save.campaign.coins).toBe(120);
    phone.known = { user: "u", parts: {} };                   // signing in again starts fresh, and saves it all
    await phone.sync(cloud);
    expect(cloud.rows.size).toBe(3);
  });

  it("carry settings and lists across, whichever device changed them", async () => {
    const friend = (code: string) => ({ code, name: code }), cloud = new Cloud();
    const laptop = new Device({ settings: { set: { design: "garden", theme: "dark" }, friends: [friend("AAAA2222"), friend("BBBB3333")], "arcade.hi": 900 } });
    const phone = new Device({ settings: { set: { fxVolume: .4 }, friends: [friend("CCCC4444")], "arcade.hi": 300 } });
    await laptop.sync(cloud); await phone.sync(cloud); await laptop.sync(cloud);
    expect(phone.save).toEqual(laptop.save);
    expect(laptop.save.settings.set).toEqual({ design: "garden", theme: "dark", fxVolume: .4 });
    expect(laptop.save.settings.friends.map((f: any) => f.code)).toEqual(["AAAA2222", "BBBB3333", "CCCC4444"]);
    expect(laptop.save.settings["arcade.hi"]).toBe(900);
    // back to light (the default) on the phone, another world on the laptop, a friend taken off each
    delete phone.save.settings.set.theme;
    phone.save.settings.friends = phone.save.settings.friends.filter((f: any) => f.code !== "AAAA2222");
    laptop.save.settings.set.design = "snow";
    laptop.save.settings.friends = laptop.save.settings.friends.filter((f: any) => f.code !== "CCCC4444");
    await phone.sync(cloud); await laptop.sync(cloud); await phone.sync(cloud);
    expect(phone.save).toEqual(laptop.save);
    expect(phone.save.settings.set).toEqual({ design: "snow", fxVolume: .4 });
    expect(phone.save.settings.friends.map((f: any) => f.code)).toEqual(["BBBB3333"]);
    expect(await laptop.sync(cloud)).toEqual([]);
  });

  it("put settings back exactly as they were read, and leave this device's own alone", async () => {
    const { readShared, putShared, clearShared } = await import("../features/account/shared");
    const DEF = { theme: "light", design: "classic", zoom: 1, performance: "auto", keys: { next: "Enter" } };
    let kept: Record<string, any> = {}, now: Record<string, any> = { ...DEF };
    vi.stubGlobal("U", { view: () => "home", store: { get: (k: string, d: unknown) => kept[k] ?? d, set: (k: string, v: unknown) => { kept[k] = copy(v); }, remove: (k: string) => { delete kept[k]; } } });
    vi.stubGlobal("Settings", { defaults: () => ({ ...DEF }), all: () => ({ ...now }), set: (k: string, v: unknown) => { now[k] = v; } });
    expect(readShared()).toBeNull();                          // a new browser: the account's copy comes whole
    const v = { set: { theme: "dark", keys: { next: "Tab" } }, friends: [{ code: "AAAA2222" }] };
    now.zoom = .8; putShared(v);
    expect(readShared()).toEqual(v);
    expect(now).toMatchObject({ theme: "dark", design: "classic", zoom: .8, performance: "auto" });
    putShared({ set: {} });                                   // everything at its default is a choice too
    expect(readShared()).toEqual({ set: {} });
    expect(now.theme).toBe("light");
    putShared({ set: { design: "snow" } });
    expect(now.design).toBe("snow");
    kept.friends = [1]; clearShared();
    expect(readShared()).toEqual({ set: { design: "snow" } });
  });

  it("never send an emptied browser over a real save", async () => {
    const cloud = new Cloud(), d = new Device({ campaign: { coins: 90, levels: { "paper-1": { stars: 3 } } } });
    await d.sync(cloud);
    d.save = {};
    expect(changed(d.local, d.known)).toEqual([]);
    await d.push(cloud);
    expect(cloud.rows.get("campaign")!.data.v).toEqual({ coins: 90, levels: { "paper-1": { stars: 3 } } });
  });

  it("count the freezes everyone starts with once, even when both devices gave them", async () => {
    const cloud = new Cloud(), a = new Device({ freezes: { n: 2, days: [], gift: 2 } }), b = new Device({ freezes: { n: 3, days: [], gift: 2 } });
    await a.sync(cloud); await b.sync(cloud); await a.sync(cloud);
    expect(b.save.freezes).toEqual({ n: 3, days: [], gift: 2 });
    expect(a.save.freezes).toEqual({ n: 3, days: [], gift: 2 });
  });
  it("count coins, items, boxes and freezes once when both devices played apart", async () => {
    const cloud = new Cloud(), a = new Device({
      campaign: { coins: 100, items: { stop: 2 }, owned: { x: 1 }, levels: { "paper-1": { stars: 3 } } }, freezes: { n: 3, days: [] }, rewards: { owned: ["i1"], boxes: [{ id: "b1" }, { id: "b2" }] },
      achievements: { unlocked: { first: "1" }, counts: { solves: 10 } },
    }), b = new Device();
    await a.sync(cloud); await b.sync(cloud);
    a.save.campaign.coins = 130; a.save.campaign.items.stop = 1; a.save.freezes.n = 2; a.save.rewards = { owned: ["i1", "i2"], boxes: [{ id: "b2" }] }; a.save.achievements.counts.solves = 13;
    b.save.campaign.coins = 60; b.save.campaign.owned.x = 4; b.save.freezes = { n: 4, days: ["20261225"] }; b.save.rewards = { owned: ["i1"], boxes: [{ id: "b1" }, { id: "b2" }, { id: "b3" }] }; b.save.achievements.counts.solves = 11;
    await a.sync(cloud); await b.sync(cloud); await a.sync(cloud);
    expect(a.save).toEqual(b.save);
    expect(a.save.campaign).toMatchObject({ coins: 90, items: { stop: 1 }, owned: { x: 4 } });        // +30 and -40
    expect(a.save.freezes).toEqual({ n: 3, days: ["20261225"] });
    expect(a.save.rewards.boxes.map((x: any) => x.id).sort()).toEqual(["b2", "b3"]);
    expect(a.save.rewards.owned.sort()).toEqual(["i1", "i2"]);
    expect(a.save.achievements.counts.solves).toBe(14);
    for (let i = 0; i < 3; i++) { await a.sync(cloud); await b.sync(cloud); }
    expect(a.save.campaign.coins).toBe(90);                   // matching again changes nothing
  });

  it("take the account's save whole when the game has only just made its own empty one", async () => {
    const cloud = new Cloud(), a = new Device({ campaign: { coins: 115, levels: { "paper-1": { stars: 3 } } }, rewards: { owned: ["i"], boxes: [{ id: "b" }], badges: [] } });
    await a.sync(cloud);
    const known = copy(a.known);
    a.save = { campaign: { coins: 50, levels: {}, section: 0 }, rewards: { owned: [], boxes: [], badges: [] } };
    await a.sync(cloud);
    expect(a.save.campaign.coins).toBe(115);
    expect(a.save.rewards.boxes).toEqual([{ id: "b" }]);
    expect(a.known).toEqual(known);
  });

  it("add a browser that was played before signing in to the account's save", async () => {
    const cloud = new Cloud(), a = new Device({ campaign: { coins: 70, levels: { "paper-1": { stars: 1, seconds: 90 } } } });
    await a.sync(cloud);
    const b = new Device({ campaign: { coins: 20, levels: { "paper-1": { stars: 3, seconds: 120 }, "paper-2": { stars: 2 } } } });
    await b.sync(cloud);
    expect(b.save.campaign).toEqual({ coins: 40, levels: { "paper-1": { stars: 3, seconds: 90 }, "paper-2": { stars: 2 } } });
  });

  it("keep a campaign that was started over", async () => {
    const cloud = new Cloud(), a = new Device({ campaign: { coins: 500, levels: { "paper-1": { stars: 3 } } } }), b = new Device();
    await a.sync(cloud); await b.sync(cloud);
    a.save.campaign = { resets: 1 };
    b.save.campaign.coins = 510;
    await a.sync(cloud); await b.sync(cloud);
    expect(b.save.campaign).toEqual({ resets: 1 });
  });

  it("leave a copy another device just saved, and match it next time", async () => {
    const cloud = new Cloud(), a = new Device({ freezes: { n: 1, days: [] } }), b = new Device();
    await a.sync(cloud); await b.sync(cloud);
    a.save.freezes.n = 2; b.save.freezes.n = 4;
    expect(await a.push(cloud)).toBe(true);
    expect(await b.push(cloud)).toBe(false);
    await b.sync(cloud);
    expect(b.save.freezes.n).toBe(5);
  });

  it("know their own save when its answer never arrived, and count nothing twice", async () => {
    const cloud = new Cloud(), a = new Device({ campaign: { coins: 100, levels: { "paper-1": { stars: 3 } } } }), b = new Device();
    await a.sync(cloud); await b.sync(cloud);
    const lose = async (send: () => Promise<unknown>) => { cloud.lost = true; await expect(send()).rejects.toThrow(); cloud.lost = false; };
    a.save.campaign.coins = 140;
    await lose(() => a.push(cloud));                          // sent as the page closed
    expect(await a.sync(cloud)).toEqual([]);                  // nothing comes back, so nothing is taken in
    expect(a.save.campaign.coins).toBe(140);
    expect(a.known.sent?.campaign).toBeUndefined();
    a.save.campaign.coins = 150;
    await lose(() => a.push(cloud));
    a.save.campaign.coins = 155;                              // and more was earned before the next match
    await a.sync(cloud);
    expect(cloud.rows.get("campaign")!.data.v).toMatchObject({ coins: 155 });
    a.save.campaign.coins = 165;
    await lose(() => a.push(cloud));
    b.save.campaign.coins = 107;                              // the other device put its own on top first
    await b.sync(cloud);
    expect(b.save.campaign.coins).toBe(172);
    a.save.campaign.coins = 166;
    await a.sync(cloud); await b.sync(cloud);
    expect([a.save.campaign.coins, b.save.campaign.coins]).toEqual([173, 173]);
    b.save.campaign.coins = 180; a.save.campaign.coins = 183;
    await b.sync(cloud);
    await lose(() => a.sync(cloud));                          // the two were put together, but this page never got to use it
    await a.sync(cloud); await b.sync(cloud);
    expect([a.save.campaign.coins, b.save.campaign.coins]).toEqual([190, 190]);
  });

  it("keep each puzzle as it was left last", () => {
    expect(merge("progress", null, { x: { at: 5, state: 1 }, y: { at: 9, state: 1 } }, { x: { at: 8, state: 2 }, y: { at: 7, state: 2 }, z: { at: 1 } }))
      .toEqual({ x: { at: 8, state: 2 }, y: { at: 9, state: 1 }, z: { at: 1 } });
  });

  it("change nothing here when the account can't be reached", async () => {
    const d = new Device({ campaign: { coins: 5 } }), before = copy(d.save);
    await expect(d.sync(new Cloud(true))).rejects.toThrow();
    expect(d.save).toEqual(before);
    expect(d.known.parts).toEqual({});
  });

  it("keep one leaderboard identity across devices, without posting a score twice", () => {
    const joined = merge("identity", null, { player: "mine", board: { name: "Ada", posted: { "20261226-easy": 100 } } }, { player: "first", board: { name: "Ada L.", posted: { "20261226-hard": 200 } } }) as any;
    expect(joined.player).toBe("first");
    expect(joined.board.name).toBe("Ada L.");
    expect(Object.keys(joined.board.posted).sort()).toEqual(["20261226-easy", "20261226-hard"]);
  });

  it("add up a quest's progress in the same week, and take the newer week", () => {
    const mine = { v: 1, week: "2026-12-20", picks: ["q"], progress: { q: 2 }, sets: { q: ["a", "b"] }, done: {}, granted: {} }, theirs = { ...mine, progress: { q: 2 }, sets: { q: ["b", "c"] }, done: { z: true } };
    expect(merge("quests", null, mine, theirs)).toMatchObject({ progress: { q: 3 }, done: { z: true } });
    expect((merge("quests", null, mine, { ...theirs, week: "2026-12-27" }) as any).week).toBe("2026-12-27");
  });

  it("see the same save whatever order its keys are in", () => {
    expect(hashOf({ a: 1, b: { c: [1, 2], d: undefined } })).toBe(hashOf({ b: { c: [1, 2] }, a: 1 }));
    expect(hashOf({ a: 1 })).not.toBe(hashOf({ a: 2 }));
  });
});
