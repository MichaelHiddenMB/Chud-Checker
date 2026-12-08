import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { DailyLog } from "@/db/schema";
import { addDays } from "./dates";
import type { UserId } from "./users";

export function streaks(rows: Pick<DailyLog, "date" | "finalized" | "passed">[]) {
  const done = rows.filter((r) => r.finalized).sort((a, b) => (a.date < b.date ? -1 : 1));
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const r of done) {
    const contiguous = prev !== null && addDays(prev, 1) === r.date;
    if (!r.passed) run = 0;
    else run = contiguous ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = r.date;
  }
  return { current: run, longest };
}

export async function getUserStats(userId: UserId, today: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.dailyLogs)
    .where(eq(schema.dailyLogs.userId, userId))
    .orderBy(asc(schema.dailyLogs.date));

  const weekStart = addDays(today, -6);
  let owWeek = 0;
  let owAll = 0;
  let chudDays = 0;
  for (const r of rows) {
    owAll += r.owRankedGames ?? 0;
    if (r.date >= weekStart && r.date <= today) owWeek += r.owRankedGames ?? 0;
    if (r.finalized && !r.passed) chudDays += 1;
  }
  const byDate = new Map(rows.map((r) => [r.date, r]));
  return { byDate, streak: streaks(rows), owWeek, owAll, chudDays };
}
