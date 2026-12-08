"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { addDays, todayKey } from "@/lib/dates";
import { computePassed, getLog, getUser, refreshDay, upsertLog } from "@/lib/evaluate";
import { validateGithubUser } from "@/lib/github";
import { validateLeetcodeUser } from "@/lib/leetcode";
import { isUserId, otherUser, type UserId } from "@/lib/users";

function assertUser(id: string): UserId {
  if (!isUserId(id)) throw new Error("Unknown user");
  return id;
}

export async function chooseUser(id: string) {
  const userId = assertUser(id);
  (await cookies()).set("who", userId, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getUser(userId);
  redirect(user.setupCompletedAt ? `/${userId}` : `/${userId}/setup`);
}

export type CheckResult =
  | { ok: true; username: string; avatarUrl?: string }
  | { ok: false; error: string };

export async function checkGithub(username: string): Promise<CheckResult> {
  const name = username.trim();
  if (!/^[A-Za-z0-9-]{1,39}$/.test(name)) return { ok: false, error: "That isn't a valid GitHub username." };
  try {
    const u = await validateGithubUser(name);
    return u ? { ok: true, username: u.login, avatarUrl: u.avatarUrl } : { ok: false, error: "No GitHub user with that name." };
  } catch (e) {
    return { ok: false, error: `Couldn't reach GitHub: ${(e as Error).message}` };
  }
}

export async function checkLeetcode(username: string): Promise<CheckResult> {
  const name = username.trim();
  if (!/^[A-Za-z0-9_.-]{1,50}$/.test(name)) return { ok: false, error: "That isn't a valid LeetCode username." };
  try {
    const u = await validateLeetcodeUser(name);
    return u ? { ok: true, username: u } : { ok: false, error: "No LeetCode user with that name." };
  } catch (e) {
    return { ok: false, error: `Couldn't reach LeetCode: ${(e as Error).message}` };
  }
}

export async function saveSetup(
  id: string,
  githubUsername: string,
  leetcodeUsername: string,
): Promise<{ error: string } | void> {
  const userId = assertUser(id);
  const [gh, lc] = await Promise.all([checkGithub(githubUsername), checkLeetcode(leetcodeUsername)]);
  if (!gh.ok) return { error: gh.error };
  if (!lc.ok) return { error: lc.error };

  const user = await getUser(userId);
  const db = await getDb();
  await db
    .update(schema.users)
    .set({
      githubUsername: gh.username,
      leetcodeUsername: lc.username,
      setupCompletedAt: user.setupCompletedAt ?? new Date(),
    })
    .where(eq(schema.users.id, userId));

  // Usernames may have changed, so force a fresh check of today.
  await refreshDay(await getUser(userId), todayKey(), { force: true });
  revalidatePath("/", "layout");
  redirect(`/${userId}`);
}

function parseCount(v: FormDataEntryValue | null, max: number): number | null {
  if (v === null || String(v).trim() === "") return null;
  const n = Number(String(v).replace(/,/g, ""));
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Error("Invalid number");
  return n;
}

export async function saveDailyEntry(
  id: string,
  _prev: { error?: string; saved?: number } | undefined,
  form: FormData,
): Promise<{ error?: string; saved?: number }> {
  const userId = assertUser(id);
  const day = String(form.get("day"));
  const today = todayKey();
  if (day !== today && day !== addDays(today, -1)) return { error: "You can only edit today or yesterday." };

  let steps: number | null;
  let ow: number | null;
  try {
    steps = parseCount(form.get("steps"), 200_000);
    ow = parseCount(form.get("ow"), 100);
  } catch {
    return { error: "Enter whole numbers only." };
  }

  const existing = await getLog(userId, day);
  if (existing?.finalized) return { error: "That day is already locked in." };

  const merged = {
    githubCommits: existing?.githubCommits ?? null,
    leetcodeOk: existing?.leetcodeOk ?? null,
    steps,
    owRankedGames: ow,
  };
  await upsertLog(userId, day, { steps, owRankedGames: ow, passed: computePassed(merged) });
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

export async function refreshNow(id: string) {
  const userId = assertUser(id);
  const today = todayKey();
  for (const uid of [userId, otherUser(userId)]) {
    const user = await getUser(uid);
    if (user.setupCompletedAt) await refreshDay(user, today, { force: true });
  }
  revalidatePath("/", "layout");
}

export async function recordPayment(
  _prev: { error?: string; saved?: number } | undefined,
  form: FormData,
): Promise<{ error?: string; saved?: number }> {
  const from = String(form.get("from"));
  if (!isUserId(from)) return { error: "Pick who paid." };
  const dollars = Number(String(form.get("amount")).replace(/[$,]/g, ""));
  const cents = Math.round(dollars * 100);
  if (!Number.isFinite(dollars) || cents <= 0 || cents > 1_000_000) {
    return { error: "Enter an amount greater than $0." };
  }
  const note = String(form.get("note") ?? "").trim().slice(0, 200) || null;

  const db = await getDb();
  await db.insert(schema.payments).values({ fromUser: from, toUser: otherUser(from), amountCents: cents, note });
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
