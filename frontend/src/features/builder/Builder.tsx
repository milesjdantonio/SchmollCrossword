// The Builder (#builder): draw a grid, type the answers, write the clues, and get a link to send. The draft is saved
// in this browser ("schmoll.maker"), the links made here under "schmoll.made". What a player types only ever goes
// onto the page as text. Looks come from web/css/maker.css.
import { type CSSProperties, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { create } from "zustand";
import { age } from "../../core/age";
import { screen } from "../../legacy/screen";
import { BLACK, blank, type Draft, EMPTY, get, isOpen, problem, put, readDraft, type Slot, slots, SIZES, toggle, typedLetter } from "./model";

const KEEP = 30;

interface Made {
  id: string;
  key: string;
  title: string;
  at?: number;
}

interface BuilderStore {
  draft: Draft;
  /** Clicks make black squares instead of typing. */
  blackMode: boolean;
  at: { r: number; c: number };
  across: boolean;
  /** The id of the link just made, while it's shown. */
  done: string | null;
  /** A message in place of the next problem: sending, or what went wrong. */
  notice: { text: string; error?: boolean } | null;
  busy: boolean;
  made: Made[];
}

export const useBuilder = create<BuilderStore>(() => ({
  draft: blank(5), blackMode: false, at: { r: 0, c: 0 }, across: true, done: null, notice: null, busy: false, made: [],
}));

const made = (): Made[] => {
  const list = U.store.get<unknown>("made", []);
  return Array.isArray(list) ? list.filter((m): m is Made => !!m && typeof m.id === "string" && typeof m.key === "string") : [];
};
const linkOf = (id: string) => `${location.origin}/?puzzle=${id}`;

/** A change to the puzzle: saved, and any made link or old message put away. */
function change(draft: Draft) {
  U.store.set("maker", draft);
  useBuilder.setState({ draft, done: null, notice: null });
}

async function takeDown(id: string, key: string): Promise<void> {
  const reply = await fetch("/api/custom/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, key }) });
  if (!reply.ok && reply.status !== 403) throw new Error(reply.status === 429 ? "Too many requests. Try again later." : "Couldn't reach the server. Try again later.");
  U.store.set("made", made().filter(m => m.id !== id));
  useBuilder.setState({ made: made() });
}

let render: ((node: React.ReactNode) => void) | null = null;
let visit = 0;

export const maker = {
  show(): void {
    render ??= screen("maker");
    useBuilder.setState({ draft: readDraft(U.store.get("maker", null)), done: null, notice: null, busy: false, made: made() });
    U.store.set("maker", useBuilder.getState().draft);
    render(<Builder key={++visit} />);
  },
  /** Takes down every puzzle made in this browser (Settings > Reset). */
  async deleteAll(): Promise<void> {
    for (const m of made()) await takeDown(m.id, m.key);
  },
  count: () => made().length,
};

async function startOver(size: number) {
  const { draft } = useBuilder.getState();
  const used = draft.rows.some(r => r.trim()) || Object.values(draft.clues).some(Boolean);
  if (used && !(await U.ask({ title: "Start a New Grid?", text: "The grid and clues you're working on are cleared.", yes: "Clear", no: "Keep" }))) return;
  useBuilder.setState({ at: { r: 0, c: 0 }, across: true });
  change({ ...blank(size), by: draft.by, mirror: draft.mirror });
}

async function createLink() {
  const { draft } = useBuilder.getState();
  const list = slots(draft);
  if (problem(draft, list)) return;
  if (!(await age.ask())) return;                // (anyone with the link can read what's in it)
  useBuilder.setState({ busy: true, notice: { text: "Making Your Link…" } });
  try {
    const clues = (across: boolean) => list.filter(s => s.across === across).map(s => String(draft.clues[s.key]).trim());
    const reply = await fetch("/api/custom", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: draft.title.trim(), by: draft.by.trim(), rows: draft.rows, across: clues(true), down: clues(false) }),
    });
    const said = (await reply.json().catch(() => ({}))) as { id?: string; key?: string; message?: unknown };
    if (!reply.ok) throw new Error(typeof said.message === "string" && said.message ? said.message : "Couldn't make the link. Try again.");
    U.store.set("made", [{ id: said.id, key: said.key, title: draft.title.trim(), at: Date.now() }, ...made()].slice(0, KEEP));
    useBuilder.setState({ busy: false, notice: null, done: said.id!, made: made() });
    Sound.play("right");
  } catch (err) {
    const text = err instanceof TypeError ? "Couldn't reach the server. Try again." : (err as Error).message;
    useBuilder.setState({ busy: false, notice: { text, error: true } });
  }
}

function Builder() {
  const { draft, blackMode, at, across, done, notice, busy } = useBuilder();
  const list = slots(draft);
  const todo = problem(draft, list);
  const here = list.find(s => s.across === across && s.cells.some(([y, x]) => y === at.r && x === at.c));

  return (
    <>
      <article className="card mk-board">
        <div className="mk-row">
          <Segment
            label="Grid size"
            options={SIZES.map(n => [n, `${n}×${n}`] as const)}
            current={draft.size}
            pick={size => void startOver(size)}
          />
          <Segment
            label={U.tapWords("What a click does")}
            options={[[false, "Letters"], [true, "Black Squares"]] as const}
            current={blackMode}
            pick={value => useBuilder.setState({ blackMode: value })}
          />
        </div>
        <Grid key={draft.size} list={list} here={here} />
        <div className="mk-row">
          <label className="mk-check">
            <input type="checkbox" checked={draft.mirror} onChange={e => {
              const next = { ...useBuilder.getState().draft, mirror: e.target.checked };
              U.store.set("maker", next);
              useBuilder.setState({ draft: next });
            }} />
            <span>Mirror Black Squares</span>
          </label>
          <button type="button" className="link-btn" onClick={() => void startOver(draft.size)}>Clear</button>
        </div>
        <p className="mk-note">{U.touch() ? "Tap a square and type. Tap it again to switch between Across and Down." : "Type to fill. A period or the space bar makes a square black. Arrows move; Enter turns."}</p>
      </article>
      <article className="card mk-words">
        <Field label="Title" name="title" max={40} placeholder="Name your puzzle" />
        <Field label="Your Name (Optional)" name="by" max={20} placeholder="Shown with the puzzle" />
        <div className="mk-clues">
          {[true, false].map(a => {
            const mine = list.filter(s => s.across === a);
            return [
              <h3 key={`h${a}`}>{a ? "Across" : "Down"}</h3>,
              <ol key={`l${a}`} className="mk-list">
                {mine.length ? mine.map(s => <Clue key={s.key} slot={s} on={here?.key === s.key} />) : <li className="mk-none">No answers yet</li>}
              </ol>,
            ];
          })}
        </div>
        <div className="mk-foot">
          <p className={"mk-problem" + (notice?.error ? " error" : "")} aria-live="polite">{notice ? notice.text : todo}</p>
          <button type="button" className="btn primary" disabled={!!todo || busy} onClick={() => void createLink()}>Create Link</button>
        </div>
        <Done id={done} />
      </article>
      <Mine />
    </>
  );
}

function Segment<T extends number | boolean>({ label, options, current, pick }: {
  label: string; options: readonly (readonly [T, string])[]; current: T; pick: (value: T) => void;
}) {
  return (
    <div className="mk-seg" role="group" aria-label={label}>
      {options.map(([value, text]) => (
        <button key={String(value)} type="button" aria-pressed={value === current} onClick={() => {
          if (value === current) return;
          Sound.play("select");
          pick(value);
        }}>{text}</button>
      ))}
    </div>
  );
}

function Grid({ list, here }: { list: Slot[]; here: Slot | undefined }) {
  const { draft, blackMode, at } = useBuilder();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const numbers = new Map(list.map(s => [String(s.cells[0]), s.number]));

  const focus = (r: number, c: number) => {
    const n = draft.size;
    inputs.current[((r + n) % n) * n + ((c + n) % n)]?.focus({ preventScroll: true });
  };
  // the next square along the answer being typed (stays put at its end)
  const step = (r: number, c: number, by: number) => {
    const s = useBuilder.getState();
    const y = r + (s.across ? 0 : by), x = c + (s.across ? by : 0);
    if (isOpen(s.draft, y, x)) focus(y, x);
  };
  const flip = (r: number, c: number) => {
    Sound.play("select");
    change(toggle(useBuilder.getState().draft, r, c));
  };
  const set = (r: number, c: number, ch: string) => change(put(useBuilder.getState().draft, r, c, ch));

  const typed = (e: FormEvent<HTMLInputElement>, r: number, c: number) => {
    const s = useBuilder.getState();
    const raw = e.currentTarget.value.toUpperCase();
    if (s.blackMode) return;
    if (/[. ]$/.test(raw)) { flip(r, c); return; }
    const ch = typedLetter(raw, get(s.draft, r, c));
    if (!ch) { // deleted (phone keyboards come this way)
      if (get(s.draft, r, c) !== BLACK) set(r, c, EMPTY);
      return;
    }
    Sound.play("type");
    flushSync(() => set(r, c, ch));
    step(r, c, 1);
  };

  const key = (e: KeyboardEvent, r: number, c: number) => {
    const move = ({ ArrowLeft: [0, -1, true], ArrowRight: [0, 1, true], ArrowUp: [-1, 0, false], ArrowDown: [1, 0, false] } as Record<string, [number, number, boolean]>)[e.key];
    const held = get(useBuilder.getState().draft, r, c);
    if (move) {
      e.preventDefault();
      useBuilder.setState({ across: move[2] });
      focus(r + move[0], c + move[1]);
    } else if (e.key === "." || e.key === " ") {
      e.preventDefault();
      flip(r, c);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      if (held === BLACK) flip(r, c);
      else if (held !== EMPTY) set(r, c, EMPTY);
      else if (e.key === "Backspace") {
        step(r, c, -1);
        const { at: now, draft: d } = useBuilder.getState();
        if (get(d, now.r, now.c) !== BLACK) set(now.r, now.c, EMPTY);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      useBuilder.setState({ across: !useBuilder.getState().across });
    }
  };

  return (
    <div className="mk-grid" style={{ "--n": draft.size } as CSSProperties}>
      {draft.rows.flatMap((row, r) => [...row].map((ch, c) => {
        const inWord = !blackMode && !!here?.cells.some(([y, x]) => y === r && x === c);
        return (
          <label key={`${r},${c}`} className={"mk-cell" + (ch === BLACK ? " black" : "") + (inWord ? " in-word" : "")}>
            <span className="mk-num" aria-hidden="true">{numbers.get(String([r, c])) ?? ""}</span>
            <input
              type="text"
              className="mk-in"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label={`Row ${r + 1}, column ${c + 1}`}
              ref={node => { inputs.current[r * draft.size + c] = node; }}
              value={ch === BLACK || ch === EMPTY ? "" : ch}
              readOnly={blackMode || ch === BLACK}
              tabIndex={r === at.r && c === at.c ? 0 : -1}
              onFocus={e => { useBuilder.setState({ at: { r, c } }); e.currentTarget.select(); }}
              onPointerDown={e => {
                const s = useBuilder.getState();
                if (!s.blackMode && s.at.r === r && s.at.c === c && document.activeElement === e.currentTarget) useBuilder.setState({ across: !s.across });
              }}
              onClick={() => { if (useBuilder.getState().blackMode) flip(r, c); }}
              onKeyDown={e => key(e, r, c)}
              // onInput, not onChange: typing the letter a square already holds must still move on
              onInput={e => typed(e, r, c)}
              onChange={() => {}}
            />
          </label>
        );
      }))}
    </div>
  );
}

function Clue({ slot, on }: { slot: Slot; on: boolean }) {
  const value = useBuilder(s => s.draft.clues[slot.key] ?? "");
  return (
    <li data-key={slot.key} className={on ? "on" : undefined}>
      <b>{slot.number}</b>
      <span className="mk-word">{slot.word.replace(/ /g, "·")}</span>
      <input
        type="text"
        maxLength={120}
        placeholder="Write a clue"
        aria-label={`${slot.number} ${slot.across ? "Across" : "Down"} clue`}
        value={value}
        onChange={e => {
          const { draft, done } = useBuilder.getState();
          const next = { ...draft, clues: { ...draft.clues, [slot.key]: e.target.value } };
          U.store.set("maker", next);
          useBuilder.setState({ draft: next, notice: null, done });
        }}
        onFocus={() => useBuilder.setState({ across: slot.across, at: { r: slot.cells[0]![0], c: slot.cells[0]![1] } })}
      />
    </li>
  );
}

function Field({ label, name, max, placeholder }: { label: string; name: "title" | "by"; max: number; placeholder: string }) {
  const value = useBuilder(s => s.draft[name]);
  return (
    <label className="mk-field">
      <span>{label}</span>
      <input type="text" maxLength={max} placeholder={placeholder} autoComplete="off" value={value}
        onChange={e => change({ ...useBuilder.getState().draft, [name]: e.target.value })} />
    </label>
  );
}

/** A button that copies a link and says so; where copying is blocked, the link is shown to copy by hand. */
function CopyButton({ text, className }: { text: string; className: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === "manual") box.current?.select();
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 1600);
    return () => clearTimeout(timer);
  }, [state]);
  if (state === "manual") return <input type="text" className="mk-link" readOnly aria-label="Puzzle link" value={text} ref={box} />;
  return (
    <button type="button" className={className} onClick={async () => {
      try {
        await navigator.clipboard.writeText(text);
        setState("copied");
      } catch {
        setState("manual");
      }
    }}>{state === "copied" ? "Copied" : "Copy Link"}</button>
  );
}

function Done({ id }: { id: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (id) box.current?.scrollIntoView({ block: "nearest", behavior: U.motion() === "full" ? "smooth" : "auto" });
  }, [id]);
  if (!id) return <div className="mk-done" hidden />;
  const url = linkOf(id);
  return (
    <div className="mk-done" ref={box}>
      <h3>Your Puzzle Is Ready</h3>
      <input type="text" className="mk-link" readOnly aria-label="Puzzle link" value={url} />
      <div className="mk-row">
        <CopyButton key={id} text={url} className="btn primary" />
        {typeof navigator.share === "function" && U.touch() && (
          <button type="button" className="btn" onClick={() => void navigator.share({ title: useBuilder.getState().draft.title, url }).catch(() => {})}>Share</button>
        )}
        <button type="button" className="btn" onClick={() => Game.playCustom(id)}>Play It</button>
      </div>
      <p className="mk-note">Anyone with the link can play it. A puzzle nobody opens for 90 days is deleted.</p>
    </div>
  );
}

function Mine() {
  const list = useBuilder(s => s.made);
  const remove = async (m: Made) => {
    if (!(await U.ask({ title: "Delete This Puzzle?", text: "Its link stops working for everyone.", yes: "Delete", no: "Keep" }))) return;
    try {
      await takeDown(m.id, m.key);
      useBuilder.setState({ done: null });
    } catch (err) {
      FX.toast({ icon: "⚠️", kicker: "BUILDER", title: "Not Deleted", text: (err as Error).message, ms: 3200 });
    }
  };
  return (
    <article className="card mk-mine" hidden={!list.length}>
      <h2>Your Puzzles</h2>
      <ul>
        {list.map(m => (
          <li key={m.id}>
            <b>{m.title || "Untitled"}</b>
            <small>{new Date(m.at || Date.now()).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>
            <button type="button" className="btn small" onClick={() => Game.playCustom(m.id)}>Play</button>
            <CopyButton text={linkOf(m.id)} className="btn small" />
            <button type="button" className="link-btn" onClick={() => void remove(m)}>Delete</button>
          </li>
        ))}
      </ul>
    </article>
  );
}
