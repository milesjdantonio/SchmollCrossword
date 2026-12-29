// A full-screen preview of one reward (Collection.see.open). A board color, font, highlight, trail or win effect is worn
// by a real board over the world you're in: it types itself, solves itself and starts again. An icon or a banner is
// shown large, then at the sizes it's really worn. Nothing is saved until Use is pressed.
import type { CollectionApi } from "./Menu";

interface Item { id: string; name: string; rarity: string; kind: string; live?: string }
interface Api extends CollectionApi {
  ITEMS: Record<string, Item>;
  see: { open(id: string, ids?: string[], changed?: () => void): void };
  rehearse(looks: Record<string, string> | null): void;
  boardLayer(item: Item | undefined): HTMLElement | null;
  followLights?(board: HTMLElement): void;
  sharpen?(layer: HTMLElement): void;
  trailAt(item: Item | undefined, cell: Element, letter: string): void;
  winAt(board: Element): void;
  look(): { icon: object | null; banner: object | null };
}
interface Page {
  Campaign?: { spendCoins(price: number): boolean };
  Cosmetics: { icon(x: object, o?: object): HTMLElement; banner(x: object, o?: object): HTMLElement; burst(node: Element | null): void; follow(host: Element): void; sharpen(host: Element | null): void };
}
const page = () => globalThis as unknown as Page;

/** Pays for a look you don't have. False (and a note saying why) if there aren't enough coins. */
export function buyLook(api: CollectionApi, x: { id: string; name: string; rarity: string }): boolean {
  const price = api.PRICE[x.rarity];
  if (price && !api.owns(x.id) && page().Campaign?.spendCoins(price)) {
    api.give(x.id);
    Sound.play("coin");
    return true;
  }
  Sound.play("wrong");
  FX.toast({ icon: "🪙", kicker: "COLLECTION", title: "Not Enough Coins", text: `${x.name} costs ${price}. Earn coins in the campaign and the quests.`, ms: 2600 });
  return false;
}

// the board it's shown on: a small finished puzzle, a dot for each black square
const ROWS = ["KIWI.", "INERT", "SNAKE", "SEVEN", ".REDS"];
const SIZE = 5;
const KIND_NAME: Record<string, string> = { colour: "Board", letters: "Font", highlight: "Highlight", trail: "Typing Trail", effect: "Win Effect", icon: "Icon", banner: "Banner" };

function makeBoard(colour: Item | undefined, api: Api) {
  let number = 0;
  const open = (r: number, c: number) => (ROWS[r]?.[c] ?? ".") !== ".";
  const cells = ROWS.flatMap((row, r) => [...row].map((letter, c) => {
    const starts = open(r, c) && (!open(r, c - 1) || !open(r - 1, c));
    return U.el("div", { class: "cell" + (letter === "." ? " block" : ""), style: { "--i": r * SIZE + c, "--c": c, "--r": r } },
      starts ? U.el("span", { class: "num", text: String(++number) }) : null,
      letter === "." ? null : U.el("span", { class: "ltr" })) as HTMLElement;
  }));
  const board = U.el("div", { class: "board try-board", style: { "--size": SIZE } }, ...cells) as HTMLElement;
  const layer = api.boardLayer(colour);
  if (layer) { board.append(layer); api.sharpen?.(layer); }
  api.followLights?.(board);
  return { board, words: ROWS.map((row, r) => [...row].flatMap((letter, c) => (letter === "." ? [] : [{ cell: cells[r * SIZE + c]!, letter }]))), cells };
}

let close: (() => void) | null = null;

function openSee(api: Api, id: string, ids: string[] = [id], changed: () => void = () => {}): void {
  if (!api.ITEMS[id]) return;
  close?.();
  const root = document.documentElement, back = document.activeElement as HTMLElement | null;
  let at = Math.max(0, ids.indexOf(id)), run = 0;             // run: goes up when what's playing should stop
  const stage = U.el("div", { class: "see-stage" }), foot = U.el("div", { class: "see-foot" }), name = U.el("div", { class: "see-name", "aria-live": "polite" });
  const arrow = (step: number, label: string) => {
    const b = U.el("button", { type: "button", class: "see-arrow " + (step < 0 ? "prev" : "next"), "aria-label": label, onclick: () => { Sound.play("select"); go(step); } }, U.icon("next"));
    b.hidden = ids.length < 2;
    return b;
  };
  const shut = U.el("button", { type: "button", class: "coll-close see-close", "aria-label": "Close Preview", onclick: () => finish() }, U.icon("close"));
  const layer = U.el("div", { class: "see", role: "dialog", "aria-modal": "true", "aria-label": "Preview" }, name, stage, arrow(-1, "Previous"), arrow(1, "Next"), foot, shut);
  const go = (step: number) => { at = (at + step + ids.length) % ids.length; show(); };

  /** A real board, wearing it: types a puzzle, solves it, and starts over until something else is shown. */
  async function perform(x: Item, mine: number) {
    const { board, words, cells } = makeBoard(api.ITEMS[api.equipped("colour")], api);
    stage.replaceChildren(U.el("div", { class: "see-board" }, board));
    const letterOf = (cell: Element) => cell.querySelector<HTMLElement>(".ltr");
    const wait = async (ms: number) => { await new Promise(next => setTimeout(next, ms)); return mine === run && board.isConnected; };
    const point = (word: typeof words[number] | null, cell?: Element) => {
      for (const c of cells) { c.classList.toggle("in-word", !!word?.some(s => s.cell === c)); c.classList.toggle("selected", c === cell); }
    };
    const still = U.motion() === "still";
    const step = x.kind === "highlight" ? 330 : x.kind === "trail" ? 300 : 190;
    while (mine === run) {
      board.classList.remove("solved");
      // a win effect starts one word from the end; anything else types the whole puzzle
      const from = x.kind === "effect" ? words.length - 1 : 0;
      words.forEach((word, i) => word.forEach(s => { letterOf(s.cell)!.textContent = i < from || still ? s.letter : ""; s.cell.classList.remove("typed", "wave"); }));
      if (still) { point(words[2]!, words[2]![1]!.cell); return; }
      for (const word of words.slice(from)) {
        for (const s of word) {
          point(word, s.cell);
          if (!await wait(step)) return;
          letterOf(s.cell)!.textContent = s.letter;
          U.restart(s.cell, "typed");
          api.trailAt(api.ITEMS[api.equipped("trail")], s.cell, s.letter);
        }
        word.forEach((s, i) => { s.cell.style.setProperty("--wave", `${i * 45}ms`); U.restart(s.cell, "wave"); });
        if (!await wait(step * 1.5)) return;
      }
      point(null);
      board.classList.add("solved");
      if (!await wait(320)) return;
      api.winAt(board);
      if (!await wait(Math.max(3400, (typeof WinStage === "undefined" ? 0 : WinStage.left()) + 700))) return;
    }
  }

  /** An icon or a banner: large, then as other people see it. */
  function pose(x: Item) {
    const { Cosmetics } = page(), icon = x.kind === "icon", look = api.look();
    const make = (worn: object | null, kind: "icon" | "banner") => (worn ? U.el("span", { class: "cl-" + kind }, Cosmetics[kind](worn, { live: true })) : null);
    const big = U.el("button", { type: "button", class: `cl-play look see-big ${x.kind}`, "aria-label": `See ${x.name} move`, onclick: () => Cosmetics.burst(big.querySelector(".pi, .bn")) }, make(x, icon ? "icon" : "banner"));
    Cosmetics.follow(big);
    const card = U.el("div", { class: "see-card" }, make(look.banner, "banner") ?? U.el("span", { class: "cl-banner none" }), U.el("span", { class: "see-who" }, make(look.icon, "icon"), U.el("b", { text: "You" })));
    stage.replaceChildren(U.el("div", { class: "see-pose" }, big, U.el("div", { class: "see-worn" }, U.el("small", { text: "On Your Card" }), card)));
    Cosmetics.sharpen(big);
    setTimeout(() => { if (big.isConnected) Cosmetics.burst(big.querySelector(".pi, .bn")); }, 450);
  }

  function show() {
    const x = api.ITEMS[ids[at]!]!, kind = x.kind, mine = ++run, own = api.KIND[kind]!;
    FX.clear();
    api.rehearse(null);
    const worn = api.equipped(kind) === x.id, have = api.owns(x.id), price = api.PRICE[x.rarity];
    api.rehearse({ [kind]: x.id });      // (which also gets a win effect's pictures ready)
    layer.style.setProperty("--rc", api.RARITY_COLOR[x.rarity] ?? "var(--accent)");
    layer.setAttribute("aria-label", `Preview: ${x.name}`);
    name.replaceChildren(U.el("small", { text: `${api.RARITY_NAME[x.rarity] ?? ""} ${KIND_NAME[kind] ?? own.tab}` }), U.el("h2", { text: x.name }));
    const wear = () => { api.equip(kind, x.id); changed(); show(); };
    const use = worn ? U.el("span", { class: "cl-state on", text: "In Use" })
      : have ? U.el("button", { type: "button", class: "btn primary", text: "Use It", onclick: () => { Sound.play("select"); wear(); } })
      : price ? U.el("button", { type: "button", class: "btn primary buy", onclick: () => { if (buyLook(api, x)) wear(); } }, U.icon("coin"), ` ${price}`)
      : U.el("span", { class: "cl-state", text: "From Boxes" });
    const inFoot = foot.contains(document.activeElement);
    foot.replaceChildren(U.el("button", { type: "button", class: "btn", text: "Play Again", onclick: () => { Sound.play("select"); show(); } }), use);
    if (inFoot) foot.querySelector("button")?.focus({ preventScroll: true });   // the button just pressed was redrawn
    if (kind === "icon" || kind === "banner") pose(x); else void perform(x, mine);
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.stopImmediatePropagation(); e.preventDefault(); finish(); }
    else if (ids.length > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.stopImmediatePropagation(); e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); }
    else if (e.key === "Tab") {                                // stays inside
      const stops = [...layer.querySelectorAll<HTMLElement>("button:not([hidden])")], i = stops.indexOf(document.activeElement as HTMLElement);
      e.stopImmediatePropagation(); e.preventDefault();
      stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
    }
  };
  function finish() {
    if (close !== finish) return;
    close = null;
    run++;
    removeEventListener("keydown", onKey, true);
    removeEventListener("hashchange", finish);
    root.classList.remove("seeing");
    layer.remove();
    FX.clear();
    api.rehearse(null);
    if (back?.isConnected) back.focus({ preventScroll: true });
  }
  close = finish;
  addEventListener("keydown", onKey, true);
  addEventListener("hashchange", finish);
  root.classList.add("seeing");
  document.getElementById("overlay")!.append(layer);
  show();
  shut.focus({ preventScroll: true });
}

/** The collection with this preview as its own. */
export function withSee<T>(collection: T): T {
  const api = collection as unknown as Api;
  api.see.open = (id, ids, changed) => openSee(api, id, ids, changed);
  return collection;
}
