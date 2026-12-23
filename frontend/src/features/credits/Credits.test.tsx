// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { credits, startCredits } from "./Credits";

const web = resolve(__dirname, "../../../../web");
const util = readFileSync(resolve(web, "js/util.js"), "utf8");
const el = new Function(util.slice(util.indexOf("function el(tag"), util.indexOf("const SVG_NS")) + "return el;")();
const songs = JSON.parse(readFileSync(resolve(web, "audio/credits.json"), "utf8"));

// every world the real music list names, in a made-up order; two secret ones (found and not) and the rift
const ids = [...new Set<string>([
  ...[...songs.boss, ...songs.level].map((s: { file: string }) => s.file.replace(/^level-(.+)-\d\.mp3$/, "$1").replace(/(-p\d)?\.mp3$/, "")),
  ...songs.composed.map((s: { world?: string }) => s.world).filter(Boolean),
  "rift",
])];
const secret = new Set(["rift", ids[1]!, ids[2]!]);
const list = [{ id: "classic", name: "Classic", plain: true, secret: false },
  ...ids.map(id => ({ id, name: "World " + id, plain: false, secret: secret.has(id) }))];
const byId = Object.fromEntries(list.map(w => [w.id, w]));

let calls: unknown[][] = [];
const note = (...call: unknown[]) => { calls.push(call); };
let away = false;
const stubs = {
  U: { el, restart: (node: Element, ...names: string[]) => { node.classList.remove(...names); node.classList.add(...names); }, motion: () => "full", pacer: () => () => true, dialog: { open: () => note("dialog.open"), close: () => note("dialog.close"), top: () => true } },
  Worlds: { list, byId, current: { id: "paper" }, place: (id: string) => ids.length - ids.indexOf(id), use: (id: string) => note("use", id) },
  Campaign: { secretEarned: () => false, secretOpen: (id: string) => id === ids[1] },
  Mascot: { get away() { return away; }, set away(v: boolean) { away = v; note("away", v); } },
  Sound: { levelSong: (...a: unknown[]) => note("song", ...a), play: (n: string) => note("play", n) },
  Chaos: { worlds: [ids[0]!, ids[2]!] },
  Bosses: {
    info: (id: string) => ({ name: "Boss " + id }),
    arena: (id: string, key: string) => { note("arena", id, key); return document.createElement("div"); },
    chaos: (...a: unknown[]) => note("chaos", ...a),
  },
  Settings: { get: () => "classic" },
  Legal: { open: (n: string) => note("legal", n) },
};
const source = readFileSync(resolve(web, "js/credits.js"), "utf8");
const loadOld = () => new Function(...Object.keys(stubs), source + "\nreturn Credits;")(...Object.values(stubs)) as typeof credits;

beforeEach(() => {
  calls = [];
  away = false;
  document.body.innerHTML = "";
  for (const [name, value] of Object.entries(stubs)) vi.stubGlobal(name, value);
  vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => songs })));
  vi.spyOn(Math, "random").mockReturnValue(0.3);
  vi.useFakeTimers();
  // jsdom has no layout; without a height the roll would reach its end at once
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(5000);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** Opens the credits, lets the world behind change twice, closes them; says what was shown and done. */
async function run(api: typeof credits, options?: { ending: boolean }) {
  calls = [];
  const finished = api.show(options);
  await vi.advanceTimersByTimeAsync(100);
  const stage = document.querySelector(".cr-stage")!;
  stage.normalize();
  const shown = stage.outerHTML;
  const onPage = document.documentElement.className;
  await vi.advanceTimersByTimeAsync(13000);
  const later = document.querySelector(".cr-world")!.textContent;
  document.querySelector<HTMLButtonElement>(".cr-close")!.click();
  await vi.advanceTimersByTimeAsync(600);
  await finished;
  return { shown, onPage, later, calls, left: document.querySelector(".cr-stage"), after: document.documentElement.className };
}

describe("the credits", () => {
  it("shows the same roll and does the same things as the old script", async () => {
    const old = await run(loadOld());
    const made = await run(credits);
    expect(old.shown).toContain("Secret Worlds");
    expect(made).toEqual(old);
  });

  it("matches when rolled at the end of the story", async () => {
    const old = await run(loadOld(), { ending: true });
    const made = await run(credits, { ending: true });
    expect(made).toEqual(old);
    expect(made.calls.some(c => c[0] === "arena")).toBe(false);
  });

  it("closes by itself at the end of the roll", async () => {
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(200);
    for (const api of [loadOld(), credits]) {
      const finished = api.show();
      await vi.advanceTimersByTimeAsync(5000);
      expect(document.querySelector(".cr-stage")).not.toBeNull();
      await vi.advanceTimersByTimeAsync(6000);
      await finished;
      expect(document.querySelector(".cr-stage")).toBeNull();
    }
  });

  it("closes on Escape and when the page changes", async () => {
    for (const close of [() => dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })), () => dispatchEvent(new HashChangeEvent("hashchange"))]) {
      const finished = credits.show();
      await vi.advanceTimersByTimeAsync(100);
      close();
      await vi.advanceTimersByTimeAsync(600);
      await finished;
      expect(document.querySelector(".cr-stage")).toBeNull();
    }
  });

  it("opens from Settings, along with the legal pages", () => {
    document.body.innerHTML = `<div class="help-legal"><button data-open="faq">FAQ</button><button data-open="credits">Credits</button></div>`;
    startCredits();
    const [faq, roll] = document.querySelectorAll("button");
    faq!.click();
    expect(calls).toEqual([["play", "select"], ["legal", "faq"]]);
    calls = [];
    roll!.click();
    expect(calls).toEqual([["play", "select"]]);
    expect(fetch).toHaveBeenCalledWith("audio/credits.json");
  });
});
