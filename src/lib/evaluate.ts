import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { DailyLog, User } from "@/db/schema";
import { addDays, dayBounds, dayKeyOf, dayRange, todayKey } from "./dates";
import { getCommitCount } from "./github";
import { getRecentAcceptedTimes, leetcodeStatusForDay } from "./leetcode";
import { TALLY_START, type UserId } from "./users";

export type DayStatus = "pass" | "pending" | "chud" | "untracked";

type Checkable = Pick<DailyLog, "githubCommits" | "leetcodeOk">;

export function computePassed(r: Checkable): boolean {
  return (r.githubCommits ?? 0) > 0 && r.leetcodeOk === true;
}

export function statusOf(row: DailyLog | undefined): DayStatus {
  if (!row) return "pending";
  if (row.finalized) return row.passed ? "pass" : "chud";
  return computePassed(row) ? "pass" : "pending";
}

/** Tracking (and fines) start on TALLY_START, or the day after setup if that's later. */
export function trackingStartDay(user: User): string | null {
  if (!user.setupCompletedAt) return null;
  const dayAfterSetup = addDays(dayKeyOf(user.setupCompletedAt), 1);
  return dayAfterSetup > TALLY_START ? dayAfterSetup : TALLY_START;
}

export async function getUser(id: UserId): Promise<User> {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, id));
  if (!u) throw new Error(`Unknown user ${id}`);
  return u;
}

export async function getLog(userId: UserId, day: string): Promise<DailyLog | undefined> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.dailyLogs)
    .where(and(eq(schema.dailyLogs.userId, userId), eq(schema.dailyLogs.date, day)));
  return row;
}

type LogPatch = Partial<Omit<DailyLog, "userId" | "date">>;

export async function upsertLog(userId: UserId, day: string, patch: LogPatch): Promise<DailyLog> {
  const db = await getDb();
  const set = { ...patch, updatedAt: new Date() };
  const [row] = await db
    .insert(schema.dailyLogs)
    .values({ userId, date: day, ...set })
    .onConflictDoUpdate({
      target: [schema.dailyLogs.userId, schema.dailyLogs.date],
      set,
    })
    .returning();
  return row;
}

/** Hit GitHub + LeetCode for one day. Each field is undefined if its check failed. */
async function runExternalChecks(user: User, day: string) {
  const errors: string[] = [];
  let githubCommits: number | undefined;
  let leetcode: { ok: boolean; lastAcAt: number | null } | undefined;

  const [gh, lc] = await Promise.allSettled([
    user.githubUsername
      ? (() => {
          const { start, end } = dayBounds(day);
          return getCommitCount(user.githubUsername, start, end);
        })()
      : Promise.reject(new Error("GitHub not connected")),
    user.leetcodeUsername
      ? getRecentAcceptedTimes(user.leetcodeUsername)
      : Promise.reject(new Error("LeetCode not connected")),
  ]);

  if (gh.status === "fulfilled") githubCommits = gh.value;
  else errors.push(`GitHub: ${(gh.reason as Error).message}`);
  if (lc.status === "fulfilled") leetcode = leetcodeStatusForDay(lc.value, day);
  else errors.push(`LeetCode: ${(lc.reason as Error).message}`);

  for (const e of errors) console.error(`[check] ${user.id} ${day} ${e}`);
  if (!errors.length) {
    console.log(`[check] ${user.id} ${day} ok: commits=${githubCommits} leetcode=${leetcode?.ok}`);
  }

  return { githubCommits, leetcode, errors };
}

const LIVE_MAX_AGE_MS = 5 * 60 * 1000;

/**
 * Refresh the automatic checks for a non-finalized day, at most every 5 minutes
 * unless forced. Returns the current row (creating it if needed).
 */
export async function refreshDay(
  user: User,
  day: string,
  opts: { force?: boolean } = {},
): Promise<{ row: DailyLog; errors: string[] }> {
  const userId = user.id as UserId;
  const existing = await getLog(userId, day);
  if (existing?.finalized) return { row: existing, errors: [] };
  const fresh =
    existing?.checkedAt && Date.now() - existing.checkedAt.getTime() < LIVE_MAX_AGE_MS;
  if (existing && fresh && !opts.force) return { row: existing, errors: [] };

  const { githubCommits, leetcode, errors } = await runExternalChecks(user, day);
  const merged: Checkable = {
    githubCommits: githubCommits ?? existing?.githubCommits ?? null,
    leetcodeOk: leetcode?.ok ?? existing?.leetcodeOk ?? null,
  };
  const row = await upsertLog(userId, day, {
    githubCommits: merged.githubCommits,
    leetcodeOk: merged.leetcodeOk,
    leetcodeLastAcAt: leetcode
      ? leetcode.lastAcAt === null
        ? null
        : new Date(leetcode.lastAcAt)
      : (existing?.leetcodeLastAcAt ?? null),
    passed: computePassed(merged),
    // A failed check doesn't count as fresh, so the next page load retries it and shows the error.
    checkedAt: errors.length ? null : new Date(),
  });
  return { row, errors };
}

/**
 * Lock in a day's result. If an automatic check fails, the day is left open so the
 * next cron run retries it rather than fining someone because an API was down.
 */
export async function finalizeDay(
  user: User,
  day: string,
): Promise<{ ok: boolean; passed?: boolean; errors: string[] }> {
  const userId = user.id as UserId;
  const existing = await getLog(userId, day);
  if (existing?.finalized) return { ok: true, passed: existing.passed ?? false, errors: [] };

  const { githubCommits, leetcode, errors } = await runExternalChecks(user, day);
  if (githubCommits === undefined || leetcode === undefined) return { ok: false, errors };

  const values: Checkable = {
    githubCommits,
    leetcodeOk: leetcode.ok,
  };
  const passed = computePassed(values);
  await upsertLog(userId, day, {
    githubCommits,
    leetcodeOk: leetcode.ok,
    leetcodeLastAcAt: leetcode.lastAcAt === null ? null : new Date(leetcode.lastAcAt),
    passed,
    finalized: true,
    checkedAt: new Date(),
  });
  return { ok: true, passed, errors: [] };
}

const CATCH_UP_DAYS = 14;

/** Finalize every open tracked day before today (catches up on missed cron runs). */
export async function finalizeOpenDays(now = new Date()) {
  const db = await getDb();
  const users = await db.select().from(schema.users);
  const yesterday = addDays(todayKey(now), -1);
  const results: { user: string; day: string; ok: boolean; passed?: boolean; errors: string[] }[] =
    [];

  for (const user of users) {
    const start = trackingStartDay(user);
    if (!start) continue;
    const from = [start, addDays(yesterday, -(CATCH_UP_DAYS - 1))].sort().at(-1)!;
    if (from > yesterday) continue;
    for (const day of dayRange(from, yesterday)) {
      const r = await finalizeDay(user, day);
      results.push({ user: user.id, day, ...r });
    }
  }
  return results;
}

/** Live view of a user's day (refreshing the automatic checks if stale). */
export async function getDayView(user: User, day: string) {
  if (!user.setupCompletedAt) return { row: undefined, status: "untracked" as DayStatus, errors: [] };
  const { row, errors } = await refreshDay(user, day);
  const start = trackingStartDay(user)!;
  const status: DayStatus = day < start ? "untracked" : statusOf(row);
  return { row, status, errors };
}
