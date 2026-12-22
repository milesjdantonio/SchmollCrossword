// Keys an ultimate takes for itself while it's asking for them: they're caught before the board's typing sees them,
// and handed back the moment it stops asking.
export function captureKeys(wants: (key: string) => boolean, press: (key: string) => void): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // someone writing in a box keeps their keys
    if ((e.target as Element | null)?.closest?.("input, textarea, select")) return;
    const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (!wants(key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) press(key);
  };
  window.addEventListener("keydown", down, true);
  return () => window.removeEventListener("keydown", down, true);
}
