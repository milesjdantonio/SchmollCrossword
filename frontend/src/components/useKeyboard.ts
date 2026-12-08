import { useEffect } from "react";
import { useGame } from "../stores/game";
import { useSettings } from "../stores/settings";
import { playSfx, unlockAudio } from "../audio/audio";

const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

/** Board keyboard controls (typing, arrows, Tab, and the rebindable Settings > Keys shortcuts) for as long as the screen is mounted. */
export function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      const g = useGame.getState(), keys = useSettings.getState().settings.keys;
      if (!g.puzzle) return;
      unlockAudio();
      if (/^[a-z]$/i.test(e.key)) { g.type(e.key.toUpperCase()); playSfx("type"); }
      else if (e.key === "Backspace") { g.erase(); playSfx("erase"); }
      else if (ARROWS[e.key]) g.move(...ARROWS[e.key]);
      else if (e.key === "Tab") g.stepClue(e.shiftKey ? -1 : 1);
      else if (e.key === keys.switch) g.toggleDir();
      else if (e.key === keys.next) g.stepClue(1);
      else if (e.key === keys.prev) g.stepClue(-1);
      else if (e.key === keys.pencil) g.togglePencil();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** Props for the hidden text input that raises the on-screen keyboard on touch devices. */
export function mobileInputProps() {
  return {
    className: "sr-input", autoCapitalize: "characters", autoCorrect: "off", autoComplete: "off", spellCheck: false, "aria-label": "Type letters", value: "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const g = useGame.getState();
      for (const ch of e.target.value.toUpperCase()) if (/[A-Z]/.test(ch)) g.type(ch);
    },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Backspace") useGame.getState().erase(); },
  };
}
