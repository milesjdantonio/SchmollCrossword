// The screen that greets you after Google sign-in: who you're signed in as, and the way on. Looks come from web/css/account.css.
import { saveNote } from "./saving";

/** Shows the welcome screen; resolves when it closes. */
export function welcome(name: string, email: string | undefined): Promise<void> {
  return new Promise(resolve => {
    const box = document.createElement("div");
    box.className = "signed-in";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "signed-in-title");
    const first = name.trim().split(/[\s@]+/)[0] || "";
    box.innerHTML = `
      <div class="si-card">
        <svg class="si-check" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" /><path d="M15 27l8 8 15-17" /></svg>
        <h1 id="signed-in-title">You're Signed In</h1>
        <p class="si-name"></p>
        <p class="si-mail"></p>
        <div class="si-actions">
          <button type="button" class="btn primary si-go">Start Playing</button>
          <button type="button" class="btn ghost si-account">My Account</button>
        </div>
      </div>`;
    box.querySelector(".si-name")!.textContent = first ? `Welcome, ${first}.` : "Welcome.";
    const mail = box.querySelector<HTMLElement>(".si-mail")!;
    if (email) mail.textContent = email; else mail.remove();
    box.querySelector(".si-actions")!.before(saveNote());
    document.body.append(box);
    requestAnimationFrame(() => box.classList.add("in"));
    try { Sound.play("achievement"); } catch { /* no sound yet */ }

    const go = box.querySelector<HTMLButtonElement>(".si-go")!;
    const close = (to: string) => {
      removeEventListener("keydown", keys, true);
      box.classList.remove("in");
      setTimeout(() => box.remove(), 250);
      if (to && location.hash !== to) location.hash = to;
      resolve();
    };
    const keys = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); close("#account"); }
      else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === go ? box.querySelector<HTMLElement>(".si-account")! : go).focus(); }
    };
    addEventListener("keydown", keys, true);
    go.addEventListener("click", () => close("#home"));
    box.querySelector(".si-account")!.addEventListener("click", () => close("#account"));
    go.focus({ preventScroll: true });
  });
}
