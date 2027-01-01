// The account card in Settings, Sign Out Everywhere, Download My Data and Delete Account, against a stand-in for Supabase.
import { act, fireEvent } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { account } from "./Account";
import { useAuth } from "./auth";
import { browserData } from "./download";

const user = { id: "user-1", email: "ada@example.com", user_metadata: { full_name: "Ada Lovelace" } };
const signOut = vi.fn(), rpc = vi.fn(), eraseAll = vi.fn(async () => {}), deleteAll = vi.fn(async () => {}), ask = vi.fn(async (_: object) => true), toast = vi.fn();
let savesReply: { data: unknown; error: unknown };
const query = { eq: () => query, then: (ok: (r: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(savesReply).then(ok, no) };
const client = {
  auth: { onAuthStateChange: () => {}, getSession: async () => ({ data: { session: { user } } }), signOut },
  rpc, from: () => ({ select: () => query }),
};
let shared = 0;
let file: { name: string; text: string } | null = null, blob: Blob | null = null;

const card = () => document.getElementById("settings-account")!;
const button = (label: string) => [...card().querySelectorAll("button")].find(b => b.textContent === label)!;
const press = (label: string) => act(async () => { fireEvent.click(button(label)); await new Promise(r => setTimeout(r, 20)); });
const show = () => act(async () => { await account.showInSettings(); });

beforeAll(async () => {
  vi.stubGlobal("supabase", { createClient: () => client });
  vi.stubGlobal("U", {
    // (the age question isn't answered: saving waits, so these tests are about the buttons alone)
    store: { get: (k: string, d: unknown) => JSON.parse(localStorage.getItem("schmoll." + k) ?? "null") ?? d, set: (k: string, v: unknown) => localStorage.setItem("schmoll." + k, JSON.stringify(v)), remove: (k: string) => localStorage.removeItem("schmoll." + k) },
    view: () => "settings", ask, fetchJson: async () => ({ on: true, url: "https://x.supabase.co", key: "anon" }), CONTACT: "x@example.com",
  });
  vi.stubGlobal("Sound", { play: () => {} });
  vi.stubGlobal("FX", { toast });
  vi.stubGlobal("Legal", { open: () => {} });
  vi.stubGlobal("Game", { flushSave: () => {} });
  vi.stubGlobal("Maker", { count: () => shared, deleteAll });
  vi.stubGlobal("Collection", { look: () => ({ icon: null, banner: null }), open: () => {} });
  vi.stubGlobal("Leaderboard", { NAME_MAX: 16, myName: () => "", hasName: () => false, eraseAll });
  URL.createObjectURL = b => { blob = b as Blob; return "blob:x"; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { file = { name: this.download, text: "" }; });
  document.body.innerHTML = '<article id="account-card"></article><article id="settings-account"></article>';
  await show();
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(async () => {
  for (const f of [signOut, rpc, eraseAll, deleteAll, ask, toast]) f.mockClear();
  signOut.mockResolvedValue({ error: null });
  rpc.mockResolvedValue({ error: null });
  ask.mockResolvedValue(true);
  savesReply = { data: [{ name: "campaign", updated_at: "2026-12-31T00:00:00Z", data: { v: { coins: 5 }, by: "x" } }], error: null };
  file = blob = null;
  shared = 0;
  localStorage.clear();
  await act(async () => useAuth.setState({ user, busy: false, problem: "" }));
});

describe("the account card in Settings", () => {
  it("is the account page's card, without repeating its ids or page title", async () => {
    await act(async () => { await account.show(); });
    const labels = (el: Element) => [...el.querySelectorAll("button")].map(b => b.textContent);
    expect(labels(card())).toEqual(labels(document.getElementById("account-card")!));
    expect(card().querySelector("h1")).toBeNull();
    expect(card().querySelector("h2")!.textContent).toBe("Ada Lovelace");
    const ids = [...document.querySelectorAll("[id]")].map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const label of document.querySelectorAll("label[for]")) expect(document.getElementById(label.getAttribute("for")!)).not.toBeNull();
  });
});

describe("Sign Out Everywhere", () => {
  it("ends every session, this one's too", async () => {
    await press("Sign Out Everywhere");
    expect(signOut).toHaveBeenCalledExactlyOnceWith({ scope: "global" });
    expect(useAuth.getState()).toMatchObject({ user: null, busy: false });
    expect(button("Download My Data")).toBeTruthy();
  });
  it("does nothing when it's canceled", async () => {
    ask.mockResolvedValue(false);
    await press("Sign Out Everywhere");
    expect(signOut).not.toHaveBeenCalled();
    expect(useAuth.getState().user).toBe(user);
  });
  for (const [how, fail] of [["says no", () => signOut.mockResolvedValue({ error: { message: "down" } })], ["can't be reached", () => signOut.mockRejectedValue(new Error("offline"))]] as const) {
    it(`stays signed in and says so when the server ${how}`, async () => {
      fail();
      await press("Sign Out Everywhere");
      expect(useAuth.getState()).toMatchObject({ user, busy: false });
      expect(card().querySelector("[role=alert]")!.textContent).toContain("still signed in");
      expect(toast).not.toHaveBeenCalled();
    });
  }
});

describe("Download My Data", () => {
  it("holds the account and the browser's data, never the sign-in session", async () => {
    localStorage.setItem("schmoll.auth", '{"access_token":"SECRET"}');
    localStorage.setItem("schmoll.auth-code-verifier", "SECRET");
    localStorage.setItem("schmoll.autoDetail", '{"level":0}');
    localStorage.setItem("schmoll.fresh", "not json");
    localStorage.setItem("someone-else", "1");
    expect(browserData()).toEqual({ "schmoll.autoDetail": { level: 0 }, "schmoll.fresh": "not json" });
    await press("Download My Data");
    expect(file!.name).toMatch(/^schmoll-crossword-data-\d{4}-\d\d-\d\d\.json$/);
    const text = await new Promise<string>(r => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsText(blob!); });
    expect(text).not.toContain("SECRET");
    const made = JSON.parse(text);
    expect(made.account.user.email).toBe("ada@example.com");
    expect(made.account.saves).toEqual([{ name: "campaign", updated_at: "2026-12-31T00:00:00Z", data: { coins: 5 } }]);
    expect(made.browser["schmoll.autoDetail"]).toEqual({ level: 0 });
  });
  it("gives no file when the account can't be read", async () => {
    savesReply = { data: null, error: { message: "down" } };
    await press("Download My Data");
    expect(file).toBeNull();
    expect(card().querySelector("[role=alert]")!.textContent).toContain("nothing was downloaded");
  });
  it("works signed out", async () => {
    await act(async () => useAuth.setState({ user: null }));
    localStorage.setItem("schmoll.settings", '{"theme":"dark"}');
    await press("Download My Data");
    expect(file).not.toBeNull();
  });
});

describe("Delete Account", () => {
  it("asks first", async () => {
    ask.mockResolvedValue(false);
    await press("Delete Account");
    expect(rpc).not.toHaveBeenCalled();
  });
  it("removes the account and the leaderboard entries, then signs out", async () => {
    await press("Delete Account");
    expect(rpc).toHaveBeenCalledExactlyOnceWith("delete_my_account");
    expect(eraseAll).toHaveBeenCalledOnce();
    expect(useAuth.getState()).toMatchObject({ user: null, busy: false });
  });
  it("offers to take shared puzzles down first, and keeps them if that's the answer", async () => {
    shared = 2;
    await press("Delete Account");
    expect(ask).toHaveBeenCalledTimes(2);
    expect(deleteAll.mock.invocationCallOrder[0]).toBeLessThan(rpc.mock.invocationCallOrder[0]!);
    deleteAll.mockClear();
    await act(async () => useAuth.setState({ user }));
    ask.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await press("Delete Account");
    expect(deleteAll).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(2);
  });
  it("deletes nothing when the shared puzzles can't be removed", async () => {
    shared = 1;
    deleteAll.mockRejectedValueOnce(new Error("down"));
    await press("Delete Account");
    expect(rpc).not.toHaveBeenCalled();
    expect(card().querySelector("[role=alert]")!.textContent).toContain("wasn't deleted");
  });
  it("keeps everything and says how to get help when it fails", async () => {
    rpc.mockResolvedValue({ error: { message: "down" } });
    await press("Delete Account");
    expect(eraseAll).not.toHaveBeenCalled();
    expect(useAuth.getState().user).toBe(user);
    expect(card().querySelector("[role=alert]")!.textContent).toContain("x@example.com");
  });
});
