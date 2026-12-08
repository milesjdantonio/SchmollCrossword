import { z } from "zod";

export const dailyScoresSchema = z.record(
  z.string(),
  z.object({ date: z.string().catch(""), difficulty: z.string().catch(""), seconds: z.number().catch(0), points: z.number().catch(0), surrendered: z.boolean().catch(false) }).passthrough(),
);
export type DailyScores = z.infer<typeof dailyScoresSchema>;
