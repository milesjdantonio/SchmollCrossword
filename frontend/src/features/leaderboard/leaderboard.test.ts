// @vitest-environment jsdom
// The old script and the new module, given the same server answers and saved data: they must send the same requests,
// save the same things and draw the same markup.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { weekKey } from "../../game/score";

const web = resolve(__dirname, "../../../../web/js");
const util = readFileSync(resolve(web, "util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const source = readFileSync(resolve(web, "leaderboard.js"), "utf8");

let saved: Record<string, any> = {};
let log: any[] = [];
let answers: Record<string, { status?: number; body?: unknown; offline?: boolean }> = {};
let yes = true;
let scores: Record<string, object> = {};
let weekly: Record<string, object> = {};
let friendCodes: string[] = [];

const copy = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const stubs = {
  weekKey,                // a global of score.js to the old script; the new one imports it
  U: {
    el,
    store: {
      get: (k: string, f: unknown) => (k in saved ? copy(saved[k]) : f),
      set: (k: string, v: unknown) => { saved[k] = copy(v); },
      remove: (k: string) => { delete saved[k]; },
    },
    ask: async (o: unknown) => { log.push(["ask", o]); return yes; },
  },
  Sound: { play: (n: string) => log.push(["sound", n]) },
  FX: { toast: (o: unknown) => log.push(["toast", o]) },
  Game: { scores: () => scores, weeklyRecords: () => weekly },
  Friends: { codes: () => friendCodes },
  LeaderboardPage: { want: (t: string) => log.push(["want", t]) },
  Collection: {
    look: () => ({ icon: { id: "i1" }, banner: { id: "b1" } }),
    ITEMS: { i1: { id: "i1", kind: "icon" }, b1: { id: "b1", kind: "banner" } },
  },
  Cosmetics: {
    banner: (item: { id: string }, o: { live?: boolean }) => el("span", { class: "banner " + item.id, "data-live": String(o.live) }),
    icon: (item: { id: string }, o: { live?: boolean }) => el("span", { class: "icon " + item.id, "data-live": String(o.live) }),
  },
};

async function server(url: string, init?: RequestInit) {
  log.push(["fetch", url, init?.method ?? "GET", init?.body ? JSON.parse(String(init.body)) : null]);
  const path = url.split("?")[0]!;
  const answer = answers[path];
  if (!answer) throw new Error("not stubbed: " + path);
  if (answer.offline) throw new Error("offline");
  const status = answer.status ?? 200;
  return { ok: status < 300, status, json: async () => { if (answer.body === undefined) throw new Error("not JSON"); return copy(answer.body); } };
}

type Api = typeof import("./leaderboard").leaderboard;
// (the old script links to the Stats page; the boards have their own page now)
const moved = () => source.replaceAll('href: "#stats"', 'href: "#leaderboard"').replaceAll('StatsPage.want("leaderboard")', 'LeaderboardPage.want("world")');

async function load(which: "old" | "new"): Promise<Api> {
  if (which === "old") return new Function(...Object.keys(stubs), moved() + "\nreturn Leaderboard;")(...Object.values(stubs)) as Api;
  vi.resetModules();
  const made = await import("./leaderboard");
  made.startLeaderboard();
  return made.leaderboard;
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const markup = (node: Element) => { node.normalize(); return node.outerHTML; };
const day = "20261208", date = "2026-12-08", player = "test-player-0000000000";

// document listeners added by one run must not answer in the next
const added: [string, EventListenerOrEventListenerObject][] = [];

/** The same scenario with each script; both must end the same. */
async function both(scenario: (api: Api, box: HTMLElement) => unknown, data: () => Record<string, unknown> = () => ({ player, leaderboard: { name: "Pat T." } })) {
  const runs = [];
  for (const which of ["old", "new"] as const) {
    saved = copy(data());
    log = [];
    document.body.innerHTML = "<div></div>";
    for (const [type, fn] of added.splice(0)) document.removeEventListener(type, fn);
    const api = await load(which);
    const result = await scenario(api, document.body.firstElementChild as HTMLElement);
    await settle();
    runs.push({ result, log, saved, drawn: markup(document.body) });
  }
  expect(runs[1]).toEqual(runs[0]);
  return runs[1]!;
}

const row = (rank: number, extra: object = {}) => ({ rank, name: "Player " + rank, points: 1000 - rank, dailies: ["easy", "boss", "other"], ...extra });
const board = (count: number, you?: object) => ({ players: count, top: Array.from({ length: count }, (_, i) => row(i + 1, i === 0 ? { icon: "i1", banner: "b1" } : { icon: "b1", banner: "nope" })), you });

beforeEach(() => {
  yes = true;
  scores = {};
  weekly = {};
  friendCodes = [];
  answers = {};
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 8, 12));
  for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
  vi.stubGlobal("fetch", server);
  const real = document.addEventListener.bind(document);
  vi.spyOn(document, "addEventListener").mockImplementation((type: string, fn: any, o?: any) => { added.push([type, fn]); real(type, fn, o); });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("the leaderboard", () => {
  it("has the same members", async () => {
    const old = await load("old"), made = await load("new");
    expect(Object.keys(made).sort()).toEqual(Object.keys(old).sort());
    expect(made.NAME_MAX).toBe(old.NAME_MAX);
  });

  it("makes and keeps a player id, and reads an old two-box name", async () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue("11111111-2222-3333-4444-555555555555");
    await both(api => [api.playerId(), api.playerId()], () => ({}));
    await both(api => api.playerId(), () => ({ player: "bad id" }));
    const r = await both(api => [api.myName(), api.hasName()], () => ({ leaderboard: { first: "Pat", initial: "T" } }));
    expect(r.result).toEqual(["Pat T.", true]);
  });

  it("posts a daily, then today's others, and says the place", async () => {
    scores = {
      [`${day}-easy`]: { seconds: 60, points: 200, checked: 0, revealed: 0 },
      [`${day}-medium`]: { seconds: 90, points: 250, checked: 1, revealed: 2, stars: 3, ticket: "t" },
      [`${day}-hard`]: { seconds: 90, points: 250, surrendered: true, checked: 0 },
      [`${day}-boss`]: { seconds: 90, points: 300, checked: 0, attempts: 2 },
      "20261207-easy": { seconds: 60, points: 200, checked: 0 },
    };
    answers["/api/leaderboard"] = { body: { players: 9, you: { name: "Pat T.", rank: 2, points: 640 } } };
    const r = await both(async (api, box) => {
      api.after({ key: `${day}-easy`, ...scores[`${day}-easy`] }, box);
      await settle();
      box.querySelector("a")!.click();
    }, () => ({ player, leaderboard: { name: "Pat T.", posted: { [`${day}-boss`]: 100, "20261201-easy": true, "20261105-easy": true } } }));
    expect(r.drawn).toContain("Pat T. is #2 of 9 today, with 640 pts.");
    expect(r.log.filter(l => l[0] === "fetch").length).toBe(3);
    expect(Object.keys(r.saved.leaderboard.posted)).not.toContain("20261105-easy");
  });

  it("asks for a name, or says why the post failed", async () => {
    await both((api, box) => api.after({ key: `${day}-easy`, seconds: 5 }, box), () => ({ player }));
    await both((api, box) => api.afterWeek("2026-12-06", { seconds: 5 }, box), () => ({ player, leaderboard: { name: "Pat", off: true } }));
    for (const answer of [{ status: 429 }, { status: 400, body: { message: "Too quick." } }, { status: 500, body: { message: "secret" } }, { body: {} }]) {
      answers["/api/leaderboard"] = answer;
      await both((api, box) => api.after({ key: `${day}-easy`, seconds: 5 }, box));
    }
  });

  it("posts the weekly puzzle, and its link shows that board", async () => {
    answers["/api/weekly/board"] = { body: { players: 3, you: { name: "Pat T.", rank: 1, points: 500 } } };
    const r = await both(async (api, box) => {
      api.afterWeek("2026-12-06", { seconds: 0, checked: 1, ticket: "w" }, box);
      await settle();
      box.querySelector("a")!.click();
      const card = document.body.appendChild(document.createElement("section"));
      await api.drawFull(card);
    });
    expect(r.drawn).toContain("3 Players This Week");
  });

  it("gets start tickets, and none when it can't", async () => {
    for (const answer of [{ body: { ticket: "abc" } }, { body: {} }, { status: 500 }, { offline: true }]) {
      answers["/api/leaderboard/start"] = answers["/api/weekly/start"] = answer;
      await both(async api => [await api.ticket(day, "easy"), await api.weekTicket("2026-12-06")]);
    }
  });

  it("saves a name and posts what was waiting", async () => {
    const week = weekKey(new Date(2026, 11, 8));
    weekly = { [week]: { seconds: 300, checked: 0 } };
    scores = { [`${day}-easy`]: { seconds: 60, points: 200, checked: 0 } };
    answers["/api/leaderboard/name"] = { body: { name: "Pat R." } };
    answers["/api/leaderboard"] = answers["/api/weekly/board"] = { body: {} };
    const r = await both(api => api.setName("  Pat    R.  "), () => ({ player, leaderboard: { first: "Old" } }));
    expect(r.result).toBe("Pat R.");
    expect(r.saved.leaderboard.postedWeek).toBe(week);
  });

  it("turns down the same names and server answers", async () => {
    const trying = (name: string) => (api: Api) => api.setName(name).then(() => "saved", (e: Error) => e.message);
    for (const name of ["", "x".repeat(17), "Pat2", "-Pat", "O'Neil", "Anne-Marie J.", "Zoë"]) {
      answers["/api/leaderboard/name"] = { body: {} };
      await both(trying(name));
    }
    for (const answer of [{ offline: true }, { status: 429 }, { status: 400, body: { message: "Not that one." } }, { status: 500 }]) {
      answers["/api/leaderboard/name"] = answer;
      await both(trying("Pat"));
    }
  });

  it("removes a name only when told to, and erases the id only when the server did", async () => {
    answers["/api/leaderboard/forget"] = { body: { removed: 4 } };
    yes = false;
    await both(api => api.askForget());
    yes = true;
    await both(api => api.askForget(() => log.push(["after"])));
    await both(api => api.eraseAll());
    answers["/api/leaderboard/forget"] = { status: 429 };
    await both(api => api.askForget());
    const r = await both(api => api.eraseAll().catch((e: Error) => e.message));
    expect(r.saved.player).toBe(player);
  });

  it("draws the Home card the same", async () => {
    for (const b of [board(0), board(1), board(5, row(5)), board(12, row(40)), board(3, row(40))]) {
      answers["/api/leaderboard"] = { body: b };
      for (const data of [undefined, () => ({ player })]) {
        await both(async (api, box) => { const count = document.body.appendChild(document.createElement("b")); await api.drawHome(box, count); }, data);
      }
    }
    answers["/api/leaderboard"] = { offline: true };
    await both(async (api, box) => { await api.drawHome(box, null); await api.drawHome(null); });
  });

  it("draws the Stats boards the same", async () => {
    answers["/api/leaderboard"] = { body: board(8, row(8)) };
    answers["/api/leaderboard/week"] = { body: board(2) };
    answers["/api/weekly/board"] = { body: board(0) };
    for (const data of [undefined, () => ({ player })]) {
      const r = await both(async (api, box) => {
        const seen = [];
        await api.drawFull(box);
        for (const i of [1, 2, 0]) { box.querySelectorAll<HTMLButtonElement>(".lb-switch button")[i]!.click(); await settle(); seen.push(markup(box)); }
        return seen;
      }, data);
      expect((r.result as string[])[0]).toContain("Since Sunday");
    }
    answers["/api/leaderboard"] = { status: 500 };
    await both((api, box) => api.drawFull(box));
  });

  it("draws the friends boards the same", async () => {
    await both((api, box) => api.drawFull(box, { friends: true }));
    friendCodes = ["ABCDEFGH"];
    answers["/api/friends/board"] = { body: board(0) };
    for (const data of [undefined, () => ({ player })]) {
      await both(async (api, box) => {
        await api.drawFull(box, { friends: true });
        box.querySelectorAll<HTMLButtonElement>(".lb-switch button")[1]!.click();
      }, data);
    }
  });

  it("draws a player the same", async () => {
    await both((api, box) => box.append(api.who({ name: "Sam", icon: "i1", banner: "b1" }, true), api.who({ name: "<b>x</b>", icon: "toString" }, false)));
  });

  it("sends a new look once, and only after posting today", async () => {
    answers["/api/leaderboard/look"] = { body: {} };
    const change = async () => {
      document.dispatchEvent(new CustomEvent("schmoll:look"));
      await vi.advanceTimersByTimeAsync(500);
      document.dispatchEvent(new CustomEvent("schmoll:look"));
      await vi.advanceTimersByTimeAsync(2000);
    };
    const none = await both(change);
    expect(none.log).toEqual([]);
    const sent = await both(change, () => ({ player, leaderboard: { name: "Pat", posted: { [`${day}-easy`]: 100 } } }));
    expect(sent.log).toEqual([["fetch", "/api/leaderboard/look", "POST", { player, date, icon: "i1", banner: "b1" }]]);
  });
});
