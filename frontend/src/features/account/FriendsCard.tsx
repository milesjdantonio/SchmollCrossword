// The account page's Friends card, and the /?friend=CODE invite link. Looks come from web/css/account.css.
import { type FormEvent, useLayoutEffect, useRef, useState } from "react";
import { create } from "zustand";
import { age } from "../../core/age";
import { screen } from "../../legacy/screen";
import { leaderboardPage } from "../leaderboard/LeaderboardPage";
import { add, codes, favourites, type Friend, list, look, newCode, pretty, removeFriend, save, sync, toggleFavourite } from "./friends";

interface FriendsStore {
  /** Your own code ("" until the server has said). */
  mine: string;
  friends: Friend[];
  problem: string;
  note: { text: string; bad?: boolean } | null;
  /** The side panel is slid out. */
  open: boolean;
  /** Bumped when a favourite changes (they live outside React). */
  stars: number;
}

const useFriends = create<FriendsStore>(() => ({ mine: "", friends: [], problem: "", note: null, open: false, stars: 0 }));
let render: ((node: React.ReactNode) => void) | null = null;
let turn = 0;

/** Draws the card: first with what this browser remembers, then with what the server holds. */
async function draw(): Promise<void> {
  if (!document.getElementById("friends-card")) return;
  render ??= screen("friends-card");
  const now = ++turn;
  useFriends.setState({ friends: list(), problem: "" });
  render(<FriendsCard />);
  if (!age.ok() || (!Leaderboard.hasName() && !list().length)) return;
  try {
    const said = await look(codes());
    if (now !== turn) return;
    const gone = new Set(said.gone ?? []);
    const friends = (Array.isArray(said.friends) ? said.friends : []).filter(f => !gone.has(f.code));
    // keep their latest names for next time (a friend who hasn't posted lately keeps the one we had)
    const names = new Map(friends.map(f => [f.code, f.name]));
    save(list().map(f => ({ code: f.code, name: names.get(f.code) || f.name || "" })));
    useFriends.setState({ mine: said.code ?? "", friends: friends.map(f => ({ ...f, name: f.name || list().find(x => x.code === f.code)?.name || "" })) });
  } catch (err) {
    if (now === turn) useFriends.setState({ friends: list(), problem: (err as Error).message });
  }
}

const toggle = (open?: boolean) => useFriends.setState(s => ({ open: open ?? !s.open }));

export const friends = { draw, codes, add, sync, toggle };

/** Listens for a new name, and for an invite link when the page has loaded. */
export function startFriends(): void {
  // a new name, or none: the code is asked for again (Erase Leaderboard Data gives a new one)
  document.addEventListener("schmoll:name", () => {
    useFriends.setState({ mine: "" });
    if (U.view() === "account") void draw();
  });

  // an invite link: add them, tidy the address (so a reload doesn't add them again) and show the account page
  addEventListener("load", () => {
    const query = new URLSearchParams(location.search);
    const invited = query.get("friend");
    if (invited === null) return;
    query.delete("friend");
    history.replaceState(null, "", location.pathname + (String(query) ? "?" + query : "") + "#account");
    dispatchEvent(new HashChangeEvent("hashchange"));
    age.ask().then(old => (old ? add(invited) : null))
      .then(name => {
        if (name === null) return;
        FX.toast({ icon: "✓", kicker: "FRIENDS", title: name ? `${name} Added` : "Friend Added", ms: 2800 });
      }, (err: Error) => {
        useFriends.setState({ note: { text: err.message, bad: true } });
        FX.toast({ icon: "⚠️", kicker: "FRIENDS", title: "Not Added", text: err.message, ms: 3600 });
      })
      .finally(() => { if (U.view() === "account") void draw(); });
  });
}

function FriendsCard() {
  const { friends: shown, problem, open } = useFriends();
  useFriends(s => s.stars);
  const starred = new Set(favourites());
  const sorted = [...shown].sort((a, b) => Number(starred.has(b.code)) - Number(starred.has(a.code)));
  // the panel's own class (the page's CSS slides it), and Escape pulls it back
  useLayoutEffect(() => { document.getElementById("friends-card")?.classList.toggle("open", open); }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") toggle(false); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);
  return (
    <>
      <button type="button" className="fr-tab" aria-expanded={open} aria-controls="fr-panel" onClick={() => { Sound.play("select"); toggle(); }}>
        <span>Friends</span>
      </button>
      <div className="fr-panel" id="fr-panel" inert={!open}>
        <div className="fr-head">
          <h2>Friends</h2>
          <button type="button" className="link-btn" onClick={() => toggle(false)}>Close</button>
        </div>
        <MyFriendCode />
        <AddForm />
        {problem ? <p className="name-note bad" role="alert">{problem}</p> : null}
        {sorted.length
          ? <ul className="fr-list">{sorted.map(f => <Row key={f.code} f={f} star={starred.has(f.code)} />)}</ul>
          : <p className="fr-small">No friends added yet.</p>}
        {sorted.length ? <a className="btn" href="#leaderboard" onClick={() => leaderboardPage.want("friends")}>Friends Leaderboard</a> : null}
      </div>
    </>
  );
}

const link = (code: string) => `${location.origin}/?friend=${code}`;

/** Your own code, with the way to get a new one, for the account page. */
export function MyFriendCode() {
  const mine = useFriends(s => s.mine);
  return <Yours key={mine} code={mine} />;
}

function Yours({ code }: { code: string }) {
  const [shared, setShared] = useState<"no" | "copied" | "manual">("no");
  const box = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { if (shared === "manual") box.current?.select(); }, [shared]);
  if (!Leaderboard.hasName() || !age.ok()) return <p className="fr-small">Save a name above to get your friend code.</p>;

  const share = async () => {
    Sound.play("select");
    if (typeof navigator.share === "function" && U.touch()) {
      try {
        await navigator.share({ title: "Schmoll Crossword", text: "Add me as a friend on Schmoll Crossword.", url: link(code) });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link(code));
      setShared("copied");
    } catch {
      setShared("manual");
    }
  };

  return (
    <div className="fr-mine">
      <div className="fr-id">
        <div><span className="fr-label">Your Friend Code</span><b className="fr-code">{code ? pretty(code) : "…"}</b></div>
        <button type="button" className="fr-cycle" aria-label="New Friend Code" title="New Friend Code" disabled={!code} onClick={() => void renew()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v5h-5" /></svg>
        </button>
      </div>
      {shared === "manual"
        ? <input className="fr-link" readOnly aria-label="Your invite link" value={link(code)} ref={box} />
        : <button type="button" className="btn small" disabled={!code} onClick={() => void share()}>{shared === "copied" ? "Link Copied" : "Copy Invite Link"}</button>}
      <p className="fr-small">Anyone with your code can see the scores you post.</p>
    </div>
  );
}

function AddForm() {
  const note = useFriends(s => s.note);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) { input.current?.focus(); return; }
    if (!(await age.ask())) return;
    setBusy(true);
    useFriends.setState({ note: { text: "Adding…" } });
    try {
      const name = await add(draft);
      useFriends.setState({ note: { text: name ? `Added ${name}.` : "Added. Their scores show once they post one." } });
      setDraft("");
      Sound.play("select");
    } catch (err) {
      useFriends.setState({ note: { text: (err as Error).message, bad: true } });
    }
    setBusy(false);
    void draw();
  };

  return (
    // keys typed here aren't for the game
    <form className="name-card fr-add" onKeyDown={e => e.stopPropagation()} onSubmit={e => void submit(e)}>
      <label htmlFor="friend-code">Add a Friend</label>
      <div className="name-row">
        <input type="text" id="friend-code" maxLength={12} autoComplete="off" spellCheck={false} placeholder="ABCD-EFGH" ref={input} value={draft} onChange={e => setDraft(e.target.value)} />
        <button type="submit" className="btn primary" disabled={busy}>Add</button>
      </div>
      <p className={"name-note" + (note?.bad ? " bad" : "")} aria-live="polite">{note?.text ?? ""}</p>
    </form>
  );
}

async function renew() {
  const ok = await U.ask({ title: "New Friend Code?", text: "You get a new code. Friends who already added you keep seeing your scores, but nobody can add you with the old code or its invite links.", yes: "New Code", no: "Keep" });
  if (!ok) return;
  try {
    useFriends.setState({ mine: await newCode() });
  } catch {
    FX.toast({ icon: "⚠️", kicker: "FRIENDS", title: "Code Not Changed", text: "Couldn't reach the server. Try again later.", ms: 3600 });
    return;
  }
  void draw();
}

async function remove(f: Friend) {
  const ok = await U.ask({ title: "Remove Friend?", text: `${f.name || pretty(f.code)} comes off your list and your Friends Leaderboard.`, yes: "Remove", no: "Keep" });
  if (!ok) return;
  removeFriend(f.code);
  useFriends.setState({ note: null });
  void draw();
}

function Row({ f, star }: { f: Friend; star: boolean }) {
  const name = f.name || pretty(f.code);
  const top = useRef<HTMLDivElement>(null);
  // the player's icon and banner, drawn by the leaderboard script
  useLayoutEffect(() => {
    const who = Leaderboard.who({ name, icon: f.icon, banner: f.banner }, false);
    top.current?.prepend(who);
    return () => who.remove();
  }, [name, f.icon, f.banner]);
  const figures: [string, number | undefined][] = [["Today", f.today], ["This Week", f.week], ["Days Played", f.days], ["Day Streak", f.streak]];
  return (
    <li className="fr-friend">
      <div className="fr-top" ref={top}>
        <button type="button" className={"fr-star" + (star ? " on" : "")} aria-pressed={star} aria-label={(star ? "Unfavorite " : "Favorite ") + name} title={star ? "Favorite" : "Make Favorite"}
          onClick={() => { toggleFavourite(f.code); Sound.play("select"); useFriends.setState(s => ({ stars: s.stars + 1 })); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
        </button>
        <button type="button" className="link-btn fr-remove" aria-label={"Remove " + name} onClick={() => void remove(f)}>Remove</button>
      </div>
      {f.days === 0 ? <p className="fr-small">No scores posted in the last 30 days.</p>
        : f.days === undefined ? null
        : <dl className="fr-figures">{figures.map(([label, value]) => <div key={label}><dd>{String(value)}</dd><dt>{label}</dt></div>)}</dl>}
    </li>
  );
}
