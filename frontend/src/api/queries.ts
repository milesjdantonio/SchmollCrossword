import { useQuery } from "@tanstack/react-query";
import { fetchDaily } from "./client";

/** A daily is fixed for its date, so it is cached for the whole visit. */
export const useDaily = (difficulty: string, date?: string) =>
  useQuery({ queryKey: ["daily", difficulty, date ?? "today"], queryFn: () => fetchDaily(difficulty, date), staleTime: Infinity, retry: 1 });
