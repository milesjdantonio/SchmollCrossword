import type { z } from "zod";

const KEY = (name: string) => `schmoll.${name}`;

/** Reads a saved value; anything unreadable or invalid is moved to schmoll-damaged.<name> (kept, never wiped). */
export function load<T extends z.ZodTypeAny>(name: string, schema: T): z.infer<T> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY(name));
    if (raw === null) return schema.parse({});
    const parsed = schema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch { /* unreadable or storage blocked */ }
  try {
    if (raw !== null) {
      localStorage.setItem(`schmoll-damaged.${name}`, raw);
      localStorage.removeItem(KEY(name));
    }
  } catch { /* storage blocked */ }
  return schema.parse({});
}

export function save(name: string, value: unknown): boolean {
  try {
    localStorage.setItem(KEY(name), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
