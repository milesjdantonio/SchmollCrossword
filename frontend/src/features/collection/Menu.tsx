// The Collection menu (Collection.open), drawn with React. Everything about the looks themselves (what exists, what's
// owned, the pictures, putting one on) is still core/collection.ts; withMenu swaps its menu for this one.
// Menu.test.tsx compares it with the menu in web/js/collection.js: a change there goes here too, including INKS and
// the default pictures.
import { type CSSProperties, Fragment, memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { withIcon } from "../../legacy/screen";
import { buyLook, withSee } from "./see";

interface Item { id: string; name: string; rarity: string; boss?: string; mate?: string; act?: string; show?: string }

export interface CollectionApi {
  open(which?: string): void;
  KIND: Record<string, { tab: string; list: Item[] }>;
  RARITIES: string[];
  RARITY_NAME: Record<string, string>;
  RARITY_COLOR: Record<string, string>;
  PRICE: Record<string, number>;
  owns(id: string): boolean;
  give(id: string): void;
  equip(kind: string, id: string): void;
  equipped(kind: string): string;
  setInk(hex: string): void;
  store(): { ink: string };
  preview(item: object): HTMLElement | null;
  colourPreview(item: object): string;
  lettersPreview(item: null): HTMLElement;
  playEffect(item: Item, x: number, y: number): void;
  playTrail(item: Item, x: number, y: number): void;
}

/** The other scripts a look's picture calls on. */
interface Page {
  Campaign?: { coins: number; spendCoins(price: number): boolean };
  BossLooks?: { hidden(world: string): boolean };
  Cosmetics: { burst(node: Element | null): void; follow(host: Element): void };
  TrailActs: { run(act: string, cell: Element | null, letter: string): void };
  BoardShows: { run(board: Element | null, show: string): void };
}
const page = () => globalThis as unknown as Page;

const INKS = [["#16121f", "Black"], ["#ffffff", "White"], ["#17357a", "Navy"], ["#b3101f", "Red"], ["#0f6a38", "Green"], ["#5a24b0", "Purple"], ["#a84300", "Orange"], ["#b01c66", "Pink"], ["#ffd23f", "Yellow"]] as const;

function defaultPicture(api: CollectionApi, kind: string): HTMLElement {
  const hidden = (cls: string, ...kids: unknown[]) => U.el("span", { class: cls, "aria-hidden": "true" }, ...kids);
  switch (kind) {
    case "icon": return hidden("cl-icon none", U.el("span", { class: "logo-mark" }, U.el("i", { text: "S" }), U.el("i", { text: "C" }), U.el("i", { class: "b" }), U.el("i", { text: "R" })));
    case "banner": return hidden("cl-banner none");
    case "colour": return U.el("span", { class: "cl-world", "aria-hidden": "true", html: api.colourPreview({ cell: "#ffffff", grid: "#c8ccd4", ink: "#2b2233" }) });
    case "letters": return api.lettersPreview(null);
    case "effect": return hidden("cl-burst none", U.el("b", { text: "None" }));
    case "trail": return hidden("cl-burst none trail", U.el("b", { text: "None" }));
    default: return U.el("span", { class: "cl-world", "aria-hidden": "true", html: api.preview({ kind: "highlight", sel: "#ffd54a", word: "#fff2a8" })!.innerHTML });
  }
}

const middle = (node: Element): [number, number] => {
  const r = node.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

/** A tile's picture: the look's own, in a button when pressing it shows something. */
function pictureOf(api: CollectionApi, x: Item, kind: string): HTMLElement | null {
  if (!x.id) return defaultPicture(api, kind);
  const picture = api.preview(x);
  if (kind === "effect" || kind === "trail") {
    const button = U.el("button", { type: "button", class: "cl-play", title: "See it", "aria-label": `See ${x.name}` }, picture);
    const act = () => page().TrailActs.run(x.act!, button.querySelector(".ta-cell"), "A");
    const rehearse = () => page().BoardShows.run(button.querySelector(".bs-mini"), x.show!);
    button.addEventListener("click", () => {
      const [cx, cy] = middle(button);
      if (x.act) act();
      else if (kind === "effect") api.playEffect(x, cx, cy);
      else for (let i = 0; i < 3; i++) setTimeout(() => api.playTrail(x, cx, cy), i * 120);
      if (x.show) rehearse();
    });
    // a show rehearses on its little board when pointed at
    if (x.show) button.addEventListener("pointerenter", rehearse);
    if (x.act) button.addEventListener("pointerenter", act);
    return button;
  }
  // an icon or a banner shows off when its picture is pressed, and watches the pointer
  if (kind === "icon" || kind === "banner") {
    const button = U.el("button", { type: "button", class: "cl-play look", title: x.boss ? "Press for its attack" : x.mate ? "Press for its trick" : "Press it", "aria-label": `See ${x.name} move` }, picture);
    button.addEventListener("click", () => page().Cosmetics.burst(button.querySelector(".pi, .bn")));
    page().Cosmetics.follow(button);
    return button;
  }
  return picture;
}

/** Puts an element made outside React before this one's own children. */
function usePrepended<T extends Element>(make: () => Element | null) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const node = make();
    if (!node) return;
    ref.current!.prepend(node);
    return () => node.remove();
  }, []);
  return ref;
}

const rc = (colour: string | undefined) => (colour ? ({ "--rc": colour } as CSSProperties) : undefined);

const Tile = memo(function Tile({ api, item: x, kind, on, have, draw, see }: { api: CollectionApi; item: Item; kind: string; on: boolean; have: boolean; draw(): void; see(id: string): void }) {
  const ref = usePrepended<HTMLDivElement>(() => pictureOf(api, x, kind));
  const price = api.PRICE[x.rarity];
  const use = () => { api.equip(kind, x.id); draw(); };
  const buy = () => { if (buyLook(api, x)) use(); };
  return (
    <div ref={ref} className={"cl-tile" + (on ? " on" : "") + (have ? "" : " locked") + (x.rarity ? " r-" + x.rarity : "")} style={x.rarity ? rc(api.RARITY_COLOR[x.rarity]) : undefined}>
      <span className="cl-name"><b>{x.name}</b><small>{x.rarity ? api.RARITY_NAME[x.rarity] : "Default"}</small></span>
      <span className="cl-acts">
        {x.id ? <button type="button" className="btn small cl-see" aria-label={`Preview ${x.name}`} onClick={() => { Sound.play("select"); see(x.id); }}>Preview</button> : null}
        {on ? <span className="cl-state on">In Use</span>
          : have ? <button type="button" className="btn small" onClick={() => { Sound.play("select"); use(); }}>Use</button>
          : price ? <BuyButton price={price} onClick={buy} />
          : <span className="cl-state">From Boxes</span>}
      </span>
    </div>
  );
}, (a, b) => a.item === b.item && a.kind === b.kind && a.on === b.on && a.have === b.have);

const FIRST = 12, MORE = 6, AHEAD = 6;
// how far down the grid was drawn: drawn again after a press on one of its tiles, it comes back as long as it was
let drawnTo = { id: "", count: 0 };

/** The tiles: the first screenful at once and more as they're scrolled to (a tab can hold a hundred moving pictures). */
function Grid({ name, tiles }: { name: string; tiles: ReactNode[] }) {
  const id = [tab, filter, rarity].join(), ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(drawnTo.id === id ? drawnTo.count : FIRST);
  useEffect(() => {
    drawnTo = { id, count };
    if (count >= tiles.length) return;
    const more = () => setCount(count + MORE);
    if (typeof IntersectionObserver !== "function") { const frame = requestAnimationFrame(more); return () => cancelAnimationFrame(frame); }
    const sight = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) more(); });
    for (const tile of [...ref.current!.children].slice(-AHEAD)) sight.observe(tile);
    return () => sight.disconnect();
  }, [count]);
  return <div ref={ref} className={name}>{tiles.slice(0, count)}</div>;
}

function BuyButton({ price, onClick }: { price: number; onClick(): void }) {
  const ref = usePrepended<HTMLButtonElement>(() => U.icon("coin"));
  return <button ref={ref} type="button" className="btn small buy" onClick={onClick}>{" " + price}</button>;
}

function Coins() {
  const ref = usePrepended<HTMLSpanElement>(() => U.icon("coin"));
  return <span ref={ref} className="coll-coins" title="Coins: earned in the campaign and the quests"><b>{String(page().Campaign?.coins ?? 0)}</b></span>;
}

function InkPicker({ api, draw }: { api: CollectionApi; draw(): void }) {
  const now = api.store().ink.toLowerCase();
  const choose = (hex: string) => { Sound.play("select"); api.setInk(hex); draw(); };
  // the colour box reports when its picker closes (React's onChange would redraw while it's still open)
  const any = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const input = any.current!;
    const changed = () => choose(input.value);
    input.addEventListener("change", changed);
    return () => input.removeEventListener("change", changed);
  }, []);
  const swatch = (hex: string, name: string) => (
    <button key={name} type="button" className={"ink-swatch" + (now === hex ? " on" : "") + (hex ? "" : " auto")} aria-pressed={now === hex} title={name} aria-label={name}
      style={hex ? ({ "--ink-c": hex } as CSSProperties) : undefined} onClick={() => choose(hex)}>
      {hex ? "A" : "Font's Own"}
    </button>
  );
  const mine = now && !INKS.some(([hex]) => hex === now);
  return (
    <div className="ink-row" role="group" aria-label="Letter color">
      <b>Letter Color</b>
      {swatch("", "Font's Own")}
      {INKS.map(([hex, name]) => swatch(hex, name))}
      <label className={"ink-custom" + (mine ? " on" : "")} title="Any Color">
        <input ref={any} type="color" className="ink-any" defaultValue={now || "#16121f"} aria-label="Any colour" />
        <span>Any</span>
      </label>
    </div>
  );
}

/** Boards hold still when the player turned that off: said here, where someone would wonder, with the way back. */
function HeldStill() {
  const [still, setStill] = useState(() => document.documentElement.classList.contains("still-boards"));
  if (!still) return null;
  return (
    <p className="coll-still" role="note">
      <span>Boards are holding still. Moving Decorations is off in Settings.</span>
      <button type="button" className="btn small" onClick={() => { Sound.play("select"); Settings.set("detailDecor", true); setStill(false); }}>Turn On</button>
    </p>
  );
}

// kept between openings
let tab = "colour";
let filter = "All";
let rarity = "All";

function Card({ api, close }: { api: CollectionApi; close(): void }) {
  // every change draws the whole card afresh, so each picture starts over, as it always has
  const [drawn, setDrawn] = useState(0);
  const draw = () => flushSync(() => setDrawn(n => n + 1));
  const press = (change: () => void) => () => { Sound.play("select"); change(); draw(); };

  // a secret world's boss and companion aren't listed or counted until you've found it
  const shown = (list: Item[]) => list.filter(x => !((x.boss || x.mate) && page().BossLooks?.hidden((x.boss || x.mate)!)));
  const owned = (list: Item[]) => list.filter(x => api.owns(x.id)).length;
  const all = shown(api.KIND[tab]!.list);
  const list = (filter === "Owned" ? all.filter(x => api.owns(x.id)) : all).filter(x => rarity === "All" || x.rarity === rarity);
  const on = api.equipped(tab);
  const none: Item = { id: "", name: tab === "effect" || tab === "trail" ? "None" : tab === "icon" || tab === "banner" ? "The Logo" : "World's Own", rarity: "" };
  // a preview can go on to the next one in the list as it's shown
  const see = (id: string) => (api as unknown as { see: { open(id: string, ids: string[], changed: () => void): void } }).see.open(id, list.map(x => x.id), draw);
  const tile = (item: Item, isOn: boolean, have: boolean): ReactNode => <Tile key={item.id} api={api} item={item} kind={tab} on={isOn} have={have} draw={draw} see={see} />;

  return (
    <div className="coll-card">
      <Fragment key={drawn}>
        <header className="coll-head">
          <h2>Collection</h2>
          <Coins />
          <button type="button" className="coll-close" aria-label="Close" onClick={close} ref={withIcon("close")} />
        </header>
        <div className="coll-tabs" role="tablist">
          {Object.entries(api.KIND).map(([k, info]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={press(() => { tab = k; })}>
              <b>{info.tab}</b><small>{`${owned(shown(info.list))} of ${shown(info.list).length}`}</small>
            </button>
          ))}
        </div>
        <div className="coll-body">
          <div className="coll-main">
            <div className="coll-filters">
              {["All", "Owned"].map(f => (
                <button key={f} type="button" className={"coll-chip" + (filter === f ? " on" : "")} aria-pressed={filter === f} onClick={press(() => { filter = f; })}>{f}</button>
              ))}
            </div>
            {tab === "colour" ? <HeldStill /> : null}
            {(tab === "highlight" || tab === "letters") ? <InkPicker api={api} draw={draw} /> : null}
            <Grid name={"coll-grid " + tab} tiles={[...(rarity === "All" && filter === "All" ? [tile(none, on === "", true)] : []), ...list.map(x => tile(x, on === x.id, api.owns(x.id)))]} />
            {list.length ? null : <p className="coll-empty">Nothing here yet.</p>}
          </div>
          <nav className="coll-rail" aria-label="Rarity">
            {["All", ...api.RARITIES].map(r => {
              const of = r === "All" ? all : all.filter(x => x.rarity === r);
              return (
                <button key={r} type="button" className={"coll-rarity" + (rarity === r ? " on" : "")} aria-pressed={rarity === r} style={rc(api.RARITY_COLOR[r])} onClick={press(() => { rarity = r; })}>
                  <b>{api.RARITY_NAME[r] || r}</b><small>{`${owned(of)} of ${of.length}`}</small>
                </button>
              );
            })}
          </nav>
        </div>
      </Fragment>
    </div>
  );
}

let layer: HTMLElement | null = null;
let leave: (() => void) | null = null;           // takes the open menu's key listener and React root away

function openMenu(api: CollectionApi, which: string): void {
  tab = which;
  drawnTo = { id: "", count: 0 };
  if (layer) { layer.remove(); leave?.(); }
  const box = U.el("div", { class: "results in coll-layer", role: "dialog", "aria-modal": "true", "aria-label": "Collection" });
  layer = box;
  let root: Root | null = null;
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  const away = () => {
    document.removeEventListener("keydown", onKey, true);
    const mounted = root!;
    queueMicrotask(() => mounted.unmount());      // (not while one of its own buttons is being handled)
  };
  const close = () => {
    if (layer !== box) return;
    layer = null;
    box.remove();
    away();
    Bus.emit("collection");
  };
  leave = away;
  document.addEventListener("keydown", onKey, true);
  box.addEventListener("pointerdown", e => { if (e.target === box) close(); });
  document.getElementById("overlay")!.appendChild(box);
  root = createRoot(box);
  flushSync(() => root!.render(<Card api={api} close={close} />));
  box.querySelector<HTMLElement>(".coll-close")?.focus({ preventScroll: true });
}

/** The collection with this menu as its `open`. */
export function withMenu<T>(collection: T): T {
  const api = withSee(collection) as unknown as CollectionApi;
  api.open = (which = "colour") => openMenu(api, which);
  return collection;
}
