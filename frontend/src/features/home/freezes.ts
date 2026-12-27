// The streak freeze card: how many you have, whether they're used by themselves, using them now when a streak is waiting,
// and where more come from. Opened from Home's streak card and from Stats. The rules are in game/freezes.ts.
import { automatic, read, settle, waiting } from "../../game/freezes";
import type { Scores } from "../../game/score";

const plural = (n: number) => `${n} ${n === 1 ? "Freeze" : "Freezes"}`;

/** changed: draws the page behind it again, after a freeze was used or they were switched on or off. */
export function openFreezes(changed: () => void): void {
  const scores = () => Game.scores() as unknown as Scores;
  const modal = U.el("div", { class: "results ask-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "fz-title" });
  const card = U.el("div", { class: "res-card ask-card fz-card" });
  modal.append(card);
  const draw = () => {
    const { n } = read(), wait = waiting(scores()), boxes = Boxes.count();
    const auto = U.el("input", { type: "checkbox" }) as HTMLInputElement;
    auto.checked = automatic();
    auto.addEventListener("change", () => {
      Settings.set("freezeAuto", auto.checked);
      Sound.play("toggle", auto.checked);
      changed();                                             // (switched on, they save a waiting streak at once)
      draw();
      card.querySelector<HTMLElement>("input")?.focus({ preventScroll: true });
    });
    const use = wait && U.el("button", { type: "button", class: "btn primary fz-use", text: `Use ${plural(wait.need)} to Save Your ${wait.streak}-Day Streak` });
    use?.addEventListener("click", () => {
      const saved = settle(scores());
      if (!saved) return;
      Sound.play("streak");
      changed();
      close();
      FX.toast({ icon: "❄️", kicker: "STREAK FREEZE", title: `Your ${saved.streak}-Day Streak Is Safe`, text: `${plural(saved.left)} left.` });
    });
    const more = boxes ? U.el("button", { type: "button", class: "btn", text: `Open ${boxes === 1 ? "Your Box" : `Your ${boxes} Boxes`}` }) : null;
    more?.addEventListener("click", () => { close(); Boxes.openAll(); });
    const shut = U.el("button", { type: "button", class: "btn ghost", text: "Close" });
    shut.addEventListener("click", close);
    card.replaceChildren(
      U.el("div", { class: "fz-count" + (n ? "" : " none") }, U.el("i", { "aria-hidden": "true", text: "❄" }), U.el("b", { text: String(n) })),
      U.el("h2", { id: "fz-title", class: "res-title ask-title", text: n === 1 ? "Streak Freeze" : "Streak Freezes" }),
      U.el("p", { class: "ask-text", text: "Miss a day and one keeps your streak going. Each one covers a day." }),
      ...(use ? [use] : []),
      U.el("label", { class: "switch fz-auto" }, auto, U.el("span", { class: "track" }), "Use Them Automatically"),
      U.el("p", { class: "fz-more", text: "Win more from General Boxes. Finished quests give you boxes." }),
      U.el("div", { class: "res-actions" }, shut, more));
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && U.dialog.top(modal)) { e.preventDefault(); e.stopPropagation(); close(); } };
  let open = true;
  function close(): void {
    if (!open) return;
    open = false;
    removeEventListener("keydown", onKey, true);
    removeEventListener("hashchange", close);
    U.dialog.close(modal);
    modal.classList.remove("in");
    modal.classList.add("out");
    setTimeout(() => modal.remove(), 300);
  }
  draw();
  modal.addEventListener("pointerdown", e => { if (e.target === modal) close(); });
  addEventListener("keydown", onKey, true);
  addEventListener("hashchange", close);
  U.dialog.open(modal);
  (document.getElementById("overlay") || document.body).append(modal);
  requestAnimationFrame(() => { if (open) modal.classList.add("in"); });
  Sound.play("select");
  setTimeout(() => modal.querySelector<HTMLElement>(".fz-use, .switch input")?.focus({ preventScroll: true }), 60);
}
