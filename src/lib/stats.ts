import { and, asc, eq, gte } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { DailyLog } from "@/db/schema";
import { addDays } from "./dates";
import { TALLY_START, type UserId } from "./users";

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

export async function getUserStats(userId: UserId) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.dailyLogs)
    .where(and(eq(schema.dailyLogs.userId, userId), gte(schema.dailyLogs.date, TALLY_START)))
    .orderBy(asc(schema.dailyLogs.date));

  let chudDays = 0;
  for (const r of rows) {
    if (r.finalized && !r.passed) chudDays += 1;
  }
  const byDate = new Map(rows.map((r) => [r.date, r]));
  return { byDate, streak: streaks(rows), chudDays };
}
