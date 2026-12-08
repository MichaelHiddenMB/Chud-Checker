import { addDays, dayKeyOf } from "./dates";

// Same endpoint/approach as LeeterBoard's backend (server-side, no auth needed).
const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

async function leetcodeQuery<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(LEETCODE_GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`LeetCode API ${res.status}`);
  const json = await res.json();
  if (!json || typeof json !== "object" || !("data" in json)) {
    throw new Error("LeetCode API returned no data");
  }
  return json.data as T;
}

/** Returns the canonical username, or null if no such user. */
export async function validateLeetcodeUser(username: string): Promise<string | null> {
  const data = await leetcodeQuery<{ matchedUser: { username: string } | null }>(
    `query getUserProfile($username: String!) {
      matchedUser(username: $username) { username }
    }`,
    { username },
  );
  return data.matchedUser?.username ?? null;
}

/** Epoch milliseconds of the user's most recent accepted submissions. */
export async function getRecentAcceptedTimes(username: string): Promise<number[]> {
  const data = await leetcodeQuery<{
    recentAcSubmissionList: { timestamp: string }[] | null;
  }>(
    `query recentAc($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) { timestamp }
    }`,
    { username, limit: 20 },
  );
  return (data.recentAcSubmissionList ?? []).map((s) => Number(s.timestamp) * 1000);
}

/**
 * Rolling two-day rule: day D passes if there is an accepted submission on D or D-1.
 * Also returns the latest accepted time on or before the end of D.
 */
export function leetcodeStatusForDay(
  acceptedTimes: number[],
  day: string,
): { ok: boolean; lastAcAt: number | null } {
  const window = new Set([day, addDays(day, -1)]);
  let ok = false;
  let lastAcAt: number | null = null;
  for (const t of acceptedTimes) {
    const k = dayKeyOf(t);
    if (k > day) continue;
    if (window.has(k)) ok = true;
    if (lastAcAt === null || t > lastAcAt) lastAcAt = t;
  }
  return { ok, lastAcAt };
}
