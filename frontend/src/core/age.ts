// A neutral age question, asked before anything that takes a name, an email address or something other people can read:
// signing in, the leaderboard, friends, a reply to a message and a Builder link. Everything else in the game works
// without it. The month and year are turned into yes or no here and are never sent anywhere; someone too young is
// remembered with the month they can be asked again, so trying again doesn't change the answer.
const KEY = "age", OLD_ENOUGH = 13;

interface Answer { ok: boolean; again?: string }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** The month someone born in this month has surely turned 13: the one after their birthday month. */
export function readyMonth(year: number, month: number): string {
  return monthOf(new Date(year + OLD_ENOUGH, month, 1));
}

function saved(now = new Date()): Answer | null {
  const a = U.store.get(KEY, null) as Answer | null;
  if (!a || typeof a.ok !== "boolean") return null;
  return !a.ok && a.again && monthOf(now) >= a.again ? null : a;
}

/** true or false once answered, null before. */
export const known = (): boolean | null => saved()?.ok ?? null;
export const ok = (): boolean => known() === true;

const changed = () => document.dispatchEvent(new CustomEvent("schmoll:age"));

export function answer(year: number, month: number, now = new Date()): boolean {
  const again = readyMonth(year, month), old = monthOf(now) >= again;
  U.store.set(KEY, old ? { ok: true } : { ok: false, again });
  changed();
  return old;
}

let asking: Promise<boolean> | null = null;

/** Asks once and remembers. Resolves to true when this player can use names, sign-in and messages. */
export function ask(): Promise<boolean> {
  const a = known();
  if (a === true) return Promise.resolve(true);
  if (a === false) return tell().then(() => false);
  asking ??= question().finally(() => { asking = null; });
  return asking;
}

const tell = () => notice("Not Available Yet", "You can keep playing every puzzle, world and boss. Names, sign-in and messages aren't available for you yet.");

function sheet(title: string, ...inside: Node[]) {
  const modal = U.el("div", { class: "results ask-modal age-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "age-title" },
    U.el("div", { class: "res-card ask-card" }, U.el("h2", { id: "age-title", class: "res-title ask-title", text: title }), ...inside));
  let shut = () => {};
  const onKey = (e: KeyboardEvent) => {
    if (!U.dialog.top(modal)) return;
    e.stopPropagation();                                       // (keys pressed here aren't for the game)
    if (e.key === "Escape") { e.preventDefault(); shut(); }
  };
  const close = () => {
    removeEventListener("keydown", onKey, true);
    U.dialog.close(modal);
    modal.classList.replace("in", "out");
    setTimeout(() => modal.remove(), 300);
  };
  return {
    show(onShut: () => void, first: HTMLElement) {
      shut = onShut;
      addEventListener("keydown", onKey, true);
      U.dialog.open(modal);
      (document.getElementById("overlay") || document.body).appendChild(modal);
      requestAnimationFrame(() => modal.classList.add("in"));
      setTimeout(() => first.focus({ preventScroll: true }), 60);
    },
    close,
  };
}

function notice(title: string, text: string): Promise<void> {
  return new Promise(resolve => {
    const okay = U.el("button", { type: "button", class: "btn primary", text: "Keep Playing" });
    const s = sheet(title, U.el("p", { class: "ask-text", text }), U.el("div", { class: "res-actions" }, okay));
    const done = () => { s.close(); resolve(); };
    okay.addEventListener("click", done);
    s.show(done, okay);
  });
}

function question(): Promise<boolean> {
  return new Promise(resolve => {
    const now = new Date().getFullYear();
    const pick = (label: string, id: string, options: [string, string][]) => {
      const select = U.el("select", { id, "aria-label": label }, U.el("option", { value: "", text: label }),
        ...options.map(([value, text]) => U.el("option", { value, text }))) as HTMLSelectElement;
      return select;
    };
    const month = pick("Month", "age-month", MONTHS.map((m, i) => [String(i + 1), m]));
    const year = pick("Year", "age-year", Array.from({ length: 111 }, (_, i) => [String(now - i), String(now - i)]));
    const problem = U.el("p", { class: "age-problem", role: "alert" });
    const no = U.el("button", { type: "button", class: "btn ghost", text: "Cancel" });
    const yes = U.el("button", { type: "submit", class: "btn primary", text: "Continue" });
    const form = U.el("form", { class: "age-form" }, U.el("div", { class: "age-row" }, month, year), problem, U.el("div", { class: "res-actions" }, no, yes)) as HTMLFormElement;
    const s = sheet("When Were You Born?", U.el("p", { class: "ask-text", text: "Some features depend on age. Your answer stays on this device." }), form);
    const done = (answered: boolean) => { s.close(); resolve(answered); };
    no.addEventListener("click", () => done(false));
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!month.value || !year.value) { problem.textContent = "Choose a month and a year."; (month.value ? year : month).focus(); return; }
      const old = answer(Number(year.value), Number(month.value));
      s.close();
      if (old) resolve(true); else void tell().then(() => resolve(false));
    });
    s.show(() => done(false), month);
  });
}

export const age = { ask, ok, known };
