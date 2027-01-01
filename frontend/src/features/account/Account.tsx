// The account page (#account): your name, your look, and optional sign-in. The same card is at the top of Settings. Looks come from web/css/account.css.
import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { create } from "zustand";
import { age } from "../../core/age";
import { screen } from "../../legacy/screen";
import { check, comeBack, deleteAccount, erasedElsewhere, removeForAge, drawButton, keepSaves, nameOf, signIn, signOut, signOutEverywhere, suggestName, useAuth, wakeSession } from "./auth";
import { useCloud } from "./cloud";
import { downloadData } from "./download";
import { save } from "./saving";
import { friends } from "./FriendsCard";
import { welcome } from "./SignedIn";

interface PageStore {
  /** What's typed in the name box (null: show the saved name). */
  draft: string | null;
  note: { text: string; bad?: boolean } | null;
  /** Bumped when the saved name or look changes, which live outside React. */
  revision: number;
}

const usePage = create<PageStore>(() => ({ draft: null, note: null, revision: 0 }));
const redraw = () => usePage.setState(s => ({ revision: s.revision + 1 }));
let render: ((node: React.ReactNode) => void) | null = null;
let renderInSettings: ((node: React.ReactNode) => void) | null = null;

async function show(): Promise<void> {
  render ??= screen("account-card");
  usePage.setState({ note: null });
  redraw();
  render(<AccountCard />);
  void friends.draw();
  await check();
}

/** The same card, at the top of Settings. */
async function showInSettings(): Promise<void> {
  renderInSettings ??= screen("settings-account");
  usePage.setState({ note: null });
  redraw();
  renderInSettings(<AccountCard inSettings />);
  await check();
}

export const account = { show, showInSettings, user: () => useAuth.getState().user };

/** The top bar's name, changes of name and look, and coming back from Google. */
export function startAccount(): void {
  document.addEventListener("schmoll:look", redraw);
  document.addEventListener("schmoll:synced", () => { redraw(); drawButton(); });
  document.addEventListener("schmoll:name", () => {
    usePage.setState({ draft: null });
    redraw();
    drawButton();
  });
  // an answer to the age question (core/age.ts): too young for a name or an account, so what there was is deleted
  document.addEventListener("schmoll:age", () => {
    if (age.known() === false) void removeForAge(); else keepSaves();
    redraw();
    if (U.view() === "account") void friends.draw();
  });
  document.addEventListener("schmoll:signout", () => void signOut());
  document.addEventListener("schmoll:erased", () => void erasedElsewhere());
  // coming back with the Back button shows the page as it was left: the button works again
  addEventListener("pageshow", e => { if (e.persisted && useAuth.getState().busy) useAuth.setState({ busy: false }); });
  addEventListener("load", async () => {
    dropUnusedId();
    drawButton();
    if (age.known() === false) void removeForAge();       // (what couldn't be removed last time)
    if (await comeBack(() => void show(), user => void welcome(nameOf(user), user.email))) return;
    wakeSession();
  });
}

// A leaderboard id made for someone who never set a name, posted or added a friend (older versions made one for every
// visitor) is dropped
function dropUnusedId(): void {
  const board = U.store.get<{ name?: string; first?: string; posted?: object; postedWeek?: string }>("leaderboard", {});
  const used = board.name || board.first || board.postedWeek || Object.keys(board.posted ?? {}).length
    || U.store.get<unknown[]>("friends", []).length || U.store.get<unknown[]>("friendRemovals", []).length;
  if (!used) U.store.remove("player");
}

/** Where the progress is kept. It only says "saved to your account" once it has been. */
function CloudLine() {
  const { state, at } = useCloud();
  const text = state === "saved" ? `Your progress is saved to your account. Last saved at ${new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}.`
    : state === "saving" ? "Saving your progress to your account."
      : state === "waiting" ? "Your progress is saved in this browser, and goes to your account as soon as it can be reached."
        : state === "held" ? "This browser's progress isn't in your account yet." : "Your progress is saved in this browser.";
  return (
    <>
      <p className="account-line cloud-line" role="status">{text}</p>
      {state === "off" || state === "held" ? null : <button type="button" className="btn" disabled={state === "saving"} onClick={() => void save()}>Save Now</button>}
    </>
  );
}

/** Shown to someone who joined before the game asked anyone's age. */
function AgeLine({ signedIn = false }: { signedIn?: boolean }) {
  if (age.known() !== null) return null;
  return (
    <p className="account-line">
      <button type="button" className="btn small" onClick={() => void age.ask()}>Confirm Your Age</button> to {signedIn ? "save your progress to your account and post scores" : "keep posting scores"}.
    </p>
  );
}

// Google's own mark, in its colours (their sign-in buttons must use it unchanged)
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const Logo = ({ className }: { className: string }) => (
  <span className={className} aria-hidden="true"><i>S</i><i>C</i><i className="b" /><i>R</i></span>
);

/** Download My Data, signed in or not. */
function DownloadButton() {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    useAuth.setState({ problem: "" });
    try {
      await downloadData();
      FX.toast({ icon: "✓", kicker: "ACCOUNT", title: "Your Data Was Downloaded", ms: 2600 });
    } catch (err) { useAuth.setState({ problem: (err as Error).message }); }
    setBusy(false);
  };
  return <button type="button" className="btn" disabled={busy} onClick={() => void go()}>Download My Data</button>;
}

function AccountCard({ inSettings = false }: { inSettings?: boolean }) {
  const { state, user, problem, busy } = useAuth();
  usePage(s => s.revision);
  const privacy = <button type="button" className="link-btn" onClick={() => Legal.open("privacy")}>Privacy Notice</button>;
  const Title = inSettings ? "h2" : "h1";          // (Settings has its own page title)
  const nameId = inSettings ? "settings-name" : "account-name";
  const note = problem ? <p className="account-problem" role="alert">{problem}</p> : null;
  const [agreed, setAgreed] = useState(() => U.store.get<boolean>("termsAccepted", false) === true);
  const agree = (on: boolean) => { setAgreed(on); U.store.set("termsAccepted", on); };

  if (user) {
    return (
      <>
        <Title>{nameOf(user)}</Title>
        {user.email ? <p className="account-mail">{user.email}</p> : null}
        <AgeLine signedIn />
        <NameCard id={nameId} />
        <LookCard name={Leaderboard.myName() || nameOf(user)} />
        <CloudLine />
        {note}
        <div className="account-actions">
          <button type="button" className="btn primary" disabled={busy} onClick={() => void signOut()}>Sign Out</button>
          <button type="button" className="btn" disabled={busy} onClick={() => void signOutEverywhere()}>Sign Out Everywhere</button>
          <DownloadButton />
          <button type="button" className="btn ghost" disabled={busy} onClick={() => void deleteAccount()}>Delete Account</button>
        </div>
        <p className="account-small">{privacy}</p>
      </>
    );
  }

  const status = state === "off" ? "Sign-in isn't set up yet." : state === "loading" ? "Checking" : "";
  return (
    <>
      <Logo className="logo-mark account-logo" />
      <Title>Your Account</Title>
      {Leaderboard.hasName() ? <AgeLine /> : null}
      <NameCard id={nameId} />
      <LookCard name={Leaderboard.myName()} />
      <p className="account-line">Signing in is optional. It keeps your progress with your account, so it's there on your other devices.</p>
      <label className="agree">
        <input type="checkbox" checked={agreed} onChange={e => agree(e.target.checked)} />
        <span>
          I agree to the <button type="button" className="link-btn" onClick={() => Legal.open("terms")}>Terms of Use</button> and
          the <button type="button" className="link-btn" onClick={() => Legal.open("privacy")}>Privacy Notice</button>
        </span>
      </label>
      <button type="button" className="google-btn" disabled={state !== "ready" || busy || !agreed} onClick={() => void age.ask().then(old => { if (old) void signIn(); })}>
        <span className="google-mark"><GoogleMark /></span>
        <span>{busy ? "Opening Google" : "Continue with Google"}</span>
      </button>
      {status ? <p className="account-small">{status}</p> : null}
      {note}
      {state === "error" ? <button type="button" className="btn" onClick={() => void check()}>Try Again</button> : null}
      <DownloadButton />
      <p className="account-small">{privacy}</p>
    </>
  );
}

/** Your name: one box, set here and used by the leaderboard. */
function NameCard({ id }: { id: string }) {
  const { draft, note } = usePage();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // signed in with Google and no name yet: the box starts with theirs ("Ada L."), ready to save
  const suggested = useAuth(s => suggestName(s.user));
  const fromGoogle = !Leaderboard.myName() && draft === null && !!suggested;
  const value = draft ?? (Leaderboard.myName() || suggested);
  useEffect(() => () => usePage.setState({ note: null }), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) { input.current?.focus(); return; }
    if (!(await age.ask())) return;
    setBusy(true);
    usePage.setState({ note: { text: "Saving…" } });
    try {
      await Leaderboard.setName(value);
      usePage.setState({ note: { text: "Saved. Your scores post under this name." }, draft: null });
      Sound.play("select");
      void friends.draw();
    } catch (err) {
      usePage.setState({ note: { text: (err as Error).message, bad: true } });
    }
    setBusy(false);
    redraw();
  };

  return (
    // keys typed here aren't for the game
    <form className="name-card" onKeyDown={e => e.stopPropagation()} onSubmit={e => void submit(e)}>
      <label htmlFor={id}>Name</label>
      <div className="name-row">
        <input type="text" id={id} maxLength={Leaderboard.NAME_MAX} autoComplete="nickname" placeholder="Your name" ref={input} value={value}
          onChange={e => usePage.setState({ draft: e.target.value })} />
        <button type="submit" className="btn primary" disabled={busy}>Save</button>
      </div>
      <p className={"name-note" + (note?.bad ? " bad" : "")} aria-live="polite">
        {note ? note.text : fromGoogle ? "Filled in from your Google account. Save it to use it on the leaderboard." : Leaderboard.myName() ? "Shown on the leaderboard." : "Set a name to post your dailies to the leaderboard."}
      </p>
    </form>
  );
}

/** Your icon on your banner, as the leaderboard shows you, and the way to change them. */
function LookCard({ name }: { name: string }) {
  const mine = Collection.look();
  const card = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLElement>(null);
  // the banner and icon are drawn by the cosmetics script, in front of the name
  useLayoutEffect(() => {
    const plain = (className: string) => {
      const span = document.createElement("span");
      span.className = className;
      span.setAttribute("aria-hidden", "true");
      return span;
    };
    const banner = mine.banner ? Cosmetics.banner(mine.banner, { live: true }) as ChildNode : plain("bn look-plain");
    let icon: ChildNode;
    if (mine.icon) icon = Cosmetics.icon(mine.icon, { live: true });
    else {
      icon = plain("me-icon");
      (icon as HTMLElement).innerHTML = '<span class="logo-mark"><i>S</i><i>C</i><i class="b"></i><i>R</i></span>';
    }
    card.current!.insertBefore(banner, label.current);
    card.current!.insertBefore(icon, label.current);
    return () => { banner.remove(); icon.remove(); };
  }, [mine.banner, mine.icon]);

  return (
    <div className="account-look">
      <div className="look-card" ref={card}><b ref={label}>{name || "Your Look"}</b></div>
      <div className="account-actions">
        <button type="button" className="btn small" onClick={() => { Sound.play("select"); Collection.open("icon"); }}>Change Icon</button>
        <button type="button" className="btn small" onClick={() => { Sound.play("select"); Collection.open("banner"); }}>Change Banner</button>
      </div>
    </div>
  );
}
