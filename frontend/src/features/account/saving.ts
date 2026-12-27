// What the player sees of saving: the small icon that turns while progress goes to the account, the note that explains
// it (on the first start-up and after signing in), Save Now, and the question for someone whose saves are waiting for
// their age. The saving itself is in cloud.ts. Looks come from web/css/account.css.
import { age } from "../../core/age";
import { quiet, saveNow, useCloud } from "./cloud";

const SHOWN = 1100, DONE = 1500;          // ms: the least time the icon turns, and how long the check mark stays

/** The icon itself: a ring that turns round a disk. The same drawing everywhere, so it's recognised. */
export const SAVE_ICON = `<svg class="save-icon" viewBox="0 0 48 48" aria-hidden="true"><circle class="save-track" cx="24" cy="24" r="20" /><path class="save-ring" d="M24 4a20 20 0 0 1 20 20" />
  <path class="save-disk" d="M15 14h14l5 5v15H15zM19 14v6h8v-6M19 34v-8h11v8" /><path class="save-tick" d="M15 25l7 7 12-14" /></svg>`;

/** The note, for the start-up screen and the signed-in screen. */
export const saveNote = (): HTMLElement => {
  U.store.set("saveTold", true);
  const note = document.createElement("div");
  note.className = "save-note";
  note.innerHTML = SAVE_ICON + "<p><b>When you see this icon, your progress is saving.</b> Please don't close the page until it's gone.</p>";
  return note;
};

let chip: HTMLElement | null = null, since = 0, timer = 0;
function look(state: "saving" | "saved" | "failed" | "", text = ""): void {
  if (!chip) {
    if (!state) return;
    chip = document.createElement("div");
    chip.className = "save-chip";
    chip.innerHTML = SAVE_ICON + "<b></b>";
    chip.setAttribute("aria-hidden", "true");        // (the account page says it in words, and Save Now says it aloud)
    document.body.append(chip);
    void chip.offsetWidth;                           // (so it fades in the first time too)
  }
  chip.dataset.state = state;
  if (text) chip.querySelector("b")!.textContent = text;
}

function saving(): void {
  clearTimeout(timer);
  if (chip?.dataset.state !== "saving") since = Date.now();
  look("saving", "Saving");
}
/** After the icon has turned long enough to be seen. */
function finish(state: "saved" | "failed" | "", text = ""): void {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    look(state, text);
    if (state) timer = window.setTimeout(() => look(""), state === "failed" ? 3200 : DONE);
  }, Math.max(0, since + SHOWN - Date.now()));
}

/** Save Now: what was typed last too. Says how it went. */
export async function save(): Promise<void> {
  if (useCloud.getState().state === "held") { await age.ask(); return; }
  saving();
  const how = await saveNow();
  if (how === "saved") finish("saved", "Saved");
  else finish("failed", "Not Saved Yet");
  if (how !== "saved") FX.toast({ icon: "☁️", kicker: "ACCOUNT", title: "Not Saved to Your Account Yet", text: "Your progress is safe in this browser. It goes to your account when the connection is back.", ms: 4200 });
}

// Someone who signed in before the game asked anyone's age: nothing goes to their account until they answer. Asked on a
// quiet screen, at most once a day.
let asking = false;
function askWhenQuiet(): void {
  if (asking) return;
  asking = true;
  const today = new Date().toDateString();
  if (U.store.get<string>("saveAsked", "") === today) return;
  const look = () => {
    if (age.known() !== null || useCloud.getState().state !== "held") { asking = false; return; }
    if (!quiet() || document.hidden) { setTimeout(look, 1500); return; }
    U.store.set("saveAsked", today);
    void U.ask({ title: "Turn On Cloud Saves?", text: "You're signed in, but this browser's progress isn't in your account yet. One question first, then it follows you to your other devices.", yes: "Continue", no: "Not Now" })
      .then((yes: boolean) => { if (yes) void age.ask(); });
  };
  setTimeout(look, 1500);
}

// the browser asks before the page closes, only while something is on its way to the account
const hold = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };

/** Once the page has loaded: the game's own scripts start after this one. */
export const startSaving = (): void => { addEventListener("load", begin, { once: true }); };

function begin(): void {
  const button = document.getElementById("me-save");
  const follow = ({ state }: { state: string }, was?: { state: string }) => {
    if (button) button.hidden = state === "off";
    if (state === "saving") { saving(); addEventListener("beforeunload", hold); }
    else {
      removeEventListener("beforeunload", hold);
      if (was?.state === "saving") finish(state === "saved" ? "saved" : "", "Saved");
      // someone who has never been told what the icon means
      if (was?.state === "saving" && state === "saved" && !U.store.get("saveTold", false)) {
        U.store.set("saveTold", true);
        FX.toast({ icon: "☁️", kicker: "ACCOUNT", title: "Progress Saved to Your Account", text: "When the saving icon turns, please don't close the page until it's gone.", ms: 5200 });
      }
      if (state === "held") askWhenQuiet();
    }
  };
  follow(useCloud.getState());
  useCloud.subscribe(follow);
  button?.addEventListener("click", () => void save());
  // without an account a finished puzzle is kept in this browser at once: the same icon says so
  Bus.on("results", () => { if (useCloud.getState().state === "off") look("saved", "Saved"), clearTimeout(timer), timer = window.setTimeout(() => look(""), DONE); });
}
