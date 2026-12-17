// One half of the knock-out comparison (demo/ko-frame.html?v=old|new): a page of its own, because the scene fills the
// screen. "old" is the game's Bosses.ko, "new" is the GSAP trial.
import { koGsap } from "./koGsap";

const query = new URLSearchParams(location.search);
const version = query.get("v") === "new" ? "new" : "old";
const button = document.getElementById("play") as HTMLButtonElement;
let world = "paper";
let playing = false;

async function play(withSound: boolean) {
  if (playing) return;
  playing = true;
  button.hidden = true;
  Settings.set("sound", withSound);
  if (withSound) Sound.custom(() => {});             // wakes the audio while the click still counts
  const old = (Bosses as unknown as { ko(c: unknown, world: string): Promise<void> }).ko;
  await FX.cinematic(c => (version === "new" ? koGsap(c, world) : old(c, world)));
  playing = false;
  button.hidden = false;
}

button.textContent = version === "new" ? "Play New (GSAP)" : "Play Current";
button.addEventListener("click", () => void play(true));
addEventListener("message", e => {
  if (e.origin !== location.origin) return;
  if (typeof e.data?.world === "string") world = e.data.world;
  if (e.data?.play) void play(false);
});
