import { z } from "zod";

export const dailyScoresSchema = z.record(
  z.string(),
  z.object({ date: z.string(), difficulty: z.string(), seconds: z.number(), points: z.number(), surrendered: z.boolean().default(false) }).passthrough(),
);
export type DailyScores = z.infer<typeof dailyScoresSchema>;
