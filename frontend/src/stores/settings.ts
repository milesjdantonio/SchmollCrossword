import { create } from "zustand";
import { settingsSchema, type Settings } from "../domain/settings";
import { load, save } from "../domain/storage";

interface Store { settings: Settings; set(patch: Partial<Settings>): void }

export const useSettings = create<Store>()((set, get) => ({
  settings: load("settings", settingsSchema),
  set(patch) {
    const settings = { ...get().settings, ...patch };
    save("settings", settings);
    set({ settings });
  },
}));

/** Whether per-letter and burst effects should run at all. */
export const motionOn = () =>
  useSettings.getState().settings.effects !== "still" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
