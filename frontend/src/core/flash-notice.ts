// The flashing-lights notice. New players see it on the start screen; anyone who comes in another way (a shared link,
// an older save) gets it once, before their first campaign visit or boss fight. Both have a button that turns Reduce Flashing on.
const KEY = "flashSeen";
let open: Promise<void> | null = null;

export const flashNoticeSeen = () => { U.store.set(KEY, true); };

export function flashNotice(): Promise<void> {
  if (open) return open;
  if (U.store.get(KEY, false) || Settings.get("lessFlash") || U.motion() === "still") return Promise.resolve();
  return open = U.ask({ title: "Flashing Lights", text: "Boss fights and some scenes have flashing lights. You can change this in Settings.", yes: "Reduce Flashing", no: "Continue" })
    .then((less: boolean) => {
      flashNoticeSeen();
      if (less) Settings.set("lessFlash", true);
      open = null;
    });
}
