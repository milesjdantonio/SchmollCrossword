import { z } from "zod";
import { puzzleSchema } from "../domain/puzzle";

export class ApiError extends Error {
  constructor(public kind: "offline" | "network" | "http", public status = 0, message = kind) { super(message); }
}

/** GET JSON from the server and validate it; failures become typed ApiErrors. */
export async function getJson<T extends z.ZodTypeAny>(url: string, schema: T): Promise<z.infer<T>> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new ApiError(navigator.onLine === false ? "offline" : "network");
  }
  if (!res.ok) throw new ApiError("http", res.status);
  return schema.parse(await res.json());
}

export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fetchDaily = (difficulty: string, date = localDate()) =>
  getJson(`/api/daily?difficulty=${encodeURIComponent(difficulty)}&date=${date}`, puzzleSchema);

export const errorText = (e: unknown) =>
  e instanceof ApiError ? (e.kind === "offline" ? "You're offline." : e.kind === "network" ? "Couldn't reach the server." : `The server said ${e.status}.`) : "Something went wrong.";
