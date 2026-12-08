import { z } from "zod";

export const settingsSchema = z
  .object({
    difficulty: z.enum(["easy", "medium", "hard", "challenge"]).catch("medium").default("medium"),
    showTimer: z.boolean().catch(true).default(true),
    theme: z.enum(["light", "dark"]).catch("light").default("light"),
    design: z.string().catch("classic").default("classic"),
    sound: z.boolean().catch(true).default(true),
    volume: z.number().min(0).max(1).catch(0.8).default(0.8),
    levelMusicVolume: z.number().min(0).max(1).catch(1).default(1),
    bossMusicVolume: z.number().min(0).max(1).catch(1).default(1),
    fxVolume: z.number().min(0).max(1).catch(1).default(1),
    bossFxVolume: z.number().min(0).max(1).catch(1).default(1),
    typingSounds: z.boolean().catch(true).default(true),
    clickSounds: z.boolean().catch(true).default(true),
    zoom: z.number().min(0.6).max(1.4).catch(1).default(1),
    intro: z.boolean().catch(false).default(false),
    effects: z.enum(["full", "lite", "still"]).catch("full").default("full"),
    textSize: z.enum(["normal", "large", "larger"]).catch("normal").default("normal"),
    mistakes: z.boolean().catch(false).default(false),
    keys: z
      .object({ switch: z.string().default(" "), next: z.string().default("Enter"), prev: z.string().default(","), pencil: z.string().default(".") })
      .catch({ switch: " ", next: "Enter", prev: ",", pencil: "." })
      .default({}),
  })
  .passthrough();
export type Settings = z.infer<typeof settingsSchema>;

// A slider is a loudness curve: every step down is the same number of decibels, 1% is 50 dB below full.
const VOLUME_DB = 50, MASTER_FULL = 0.8, MASTER_BOOST_DB = 6;
export const gainOf = (x: number) => (x > 0 ? 10 ** (((Math.min(1, x) - 1) * VOLUME_DB) / 20) : 0);
export const masterGainOf = (x: number) => {
  if (!(x > 0)) return 0;
  const db = x <= MASTER_FULL ? ((x - MASTER_FULL) / (MASTER_FULL - 0.01)) * VOLUME_DB : ((Math.min(1, x) - MASTER_FULL) / (1 - MASTER_FULL)) * MASTER_BOOST_DB;
  return 10 ** (db / 20);
};
