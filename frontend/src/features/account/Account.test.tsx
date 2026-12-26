import { act, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { account, startAccount } from "./Account";
import { add, list, pretty, tidy } from "./friends";
import { startFriends } from "./FriendsCard";

const saved = new Map<string, unknown>([["age", { ok: true }]]);          // (the age question is answered)
let name = "";
vi.stubGlobal("U", {
  store: { get: (k: string, d: unknown) => saved.get(k) ?? d, set: (k: string, v: unknown) => saved.set(k, v), remove: (k: string) => saved.delete(k) },
  view: () => "account",
  touch: () => false,
  ask: async () => true,
  fetchJson: async () => ({ on: false }),
  CONTACT: "x@example.com",
});
vi.stubGlobal("Sound", { play: () => {} });
vi.stubGlobal("FX", { toast: () => {} });
vi.stubGlobal("Legal", { open: () => {} });
vi.stubGlobal("Collection", { look: () => ({ icon: null, banner: null }), open: () => {} });
vi.stubGlobal("Leaderboard", {
  NAME_MAX: 16,
  myName: () => name,
  hasName: () => !!name,
  playerId: () => "player-id-0123456789",
  setName: async (typed: string) => {
    name = typed.trim();
    document.dispatchEvent(new CustomEvent("schmoll:name"));
    return name;
  },
  who: (row: { name: string }) => Object.assign(document.createElement("span"), { className: "lb-who", textContent: row.name }),
});
vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
  const { codes } = JSON.parse(init.body) as { codes: string[] };
  return { ok: true, json: async () => ({ code: "MMMMMMMM", friends: codes.map(code => ({ code, name: "Ada L.", today: 2, week: 5, days: 3, streak: 1 })) }) };
});

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

describe("friend codes", () => {
  it("tidies, checks and refuses your own", async () => {
    expect(tidy(" abcd-efgh ")).toBe("ABCDEFGH");
    expect(pretty("ABCDEFGH")).toBe("ABCD-EFGH");
    await expect(add("abc")).rejects.toThrow("8 letters");
    await expect(add("MMMM-MMMM")).rejects.toThrow("your own");
    expect(list()).toEqual([]);
  });
});

describe("the account page", () => {
  it("saves a name, then adds and removes a friend", async () => {
    document.body.innerHTML = '<a id="account-btn"><b class="me-name">Sign In</b></a><article id="account-card"></article><article id="friends-card"></article>';
    startFriends();
    startAccount();
    await act(async () => { await account.show(); });
    expect($(".google-btn").getAttribute("disabled")).not.toBeNull();
    // signing in asks for the terms first, and remembers the answer
    expect($<HTMLInputElement>(".agree input").checked).toBe(false);
    expect($(".agree").textContent).toContain("Terms of Use");
    await act(async () => { fireEvent.click($(".agree input")); });
    expect(saved.get("termsAccepted")).toBe(true);
    expect($("#account-card").textContent).toContain("Sign-in isn't set up yet.");
    expect($(".look-card").children).toHaveLength(3);
    expect($("#friends-card").textContent).toContain("Save a name above");

    await act(async () => {
      fireEvent.change($("#account-name"), { target: { value: "Miles D" } });
      fireEvent.submit($("#account-card form"));
    });
    expect($(".me-name").textContent).toBe("Miles D");
    expect($("#account-card .name-note").textContent).toContain("Saved.");
    expect($(".fr-code").textContent).toBe("MMMM-MMMM");

    await act(async () => {
      fireEvent.change($("#friend-code"), { target: { value: "abcd-efgh" } });
      fireEvent.submit($("#friends-card form"));
    });
    expect($(".fr-friend .lb-who").textContent).toBe("Ada L.");
    expect($("#friends-card form .name-note").textContent).toBe("Added Ada L..");
    expect($<HTMLInputElement>("#friend-code").value).toBe("");

    await act(async () => { fireEvent.click($(".fr-remove")); });
    expect(document.querySelectorAll(".fr-friend")).toHaveLength(0);
    expect(list()).toEqual([]);
  });
});

describe("the sign-in screen", () => {
  it("greets by first name and closes into the game", async () => {
    const { welcome } = await import("./SignedIn");
    document.querySelectorAll(".signed-in").forEach(n => n.remove());
    location.hash = "#account";
    const done = welcome("Ada Lovelace", "ada@example.com");
    expect(document.querySelector(".si-card h1")!.textContent).toBe("You're Signed In");
    expect(document.querySelector(".si-name")!.textContent).toBe("Welcome, Ada.");
    expect(document.querySelector(".si-mail")!.textContent).toBe("ada@example.com");
    fireEvent.click(document.querySelector(".si-go")!);
    await done;
    expect(location.hash).toBe("#home");
  });
});

describe("a retired code", () => {
  it("can't add a new friend", async () => {
    const real = globalThis.fetch;
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => ({ code: "MMMMMMMM", friends: [{ code: "ZZZZ2222", name: "Bo", retired: true }] }) }));
    await expect(add("zzzz-2222")).rejects.toThrow("out of date");
    vi.stubGlobal("fetch", real);
  });
});

describe("the friend code on the account page", () => {
  it("has a button for a new code", async () => {
    // the page from the test above is still there (its renderer is bound to those elements)
    document.body.insertAdjacentHTML("beforeend", "");
    name = "Miles D";
    await act(async () => { await account.show(); await new Promise(r => setTimeout(r, 20)); });
    expect($("#friends-card .fr-code").textContent).toBe("MMMM-MMMM");
    expect($("#friends-card .fr-cycle").getAttribute("aria-label")).toBe("New Friend Code");
  });
});
