import { describe, expect, it } from "vitest";
import { addDays, dayBounds, dayKeyOf, dayRange } from "@/lib/dates";
import { computePassed, statusOf, trackingStartDay } from "@/lib/evaluate";
import { leetcodeStatusForDay } from "@/lib/leetcode";
import { computeBalance, describeBalance, formatCents } from "@/lib/ledger";
import { streaks } from "@/lib/stats";
import type { DailyLog, User } from "@/db/schema";

describe("dates (America/New_York)", () => {
  it("normal day bounds are 24h at -5h in winter", () => {
    const { start, end } = dayBounds("2026-12-07");
    expect(start.toISOString()).toBe("2026-12-07T05:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-08T05:00:00.000Z");
  });
  it("summer uses -4h", () => {
    expect(dayBounds("2026-07-04").start.toISOString()).toBe("2026-07-04T04:00:00.000Z");
  });
  it("spring-forward day is 23h, fall-back day is 25h", () => {
    const spring = dayBounds("2026-03-08");
    expect(spring.start.toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect((spring.end.getTime() - spring.start.getTime()) / 3.6e6).toBe(23);
    const fall = dayBounds("2026-11-01");
    expect(fall.start.toISOString()).toBe("2026-11-01T04:00:00.000Z");
    expect((fall.end.getTime() - fall.start.getTime()) / 3.6e6).toBe(25);
  });
  it("dayKeyOf uses ET, not UTC", () => {
    expect(dayKeyOf(new Date("2026-12-08T03:00:00Z"))).toBe("2026-12-07");
    expect(dayKeyOf(new Date("2026-12-08T05:00:00Z"))).toBe("2026-12-08");
  });
  it("addDays / dayRange cross month and year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(dayRange("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });
});

describe("leetcode rolling 2-day window", () => {
  const at = (iso: string) => new Date(iso).getTime();
  it("passes with a solve on the same day or the day before", () => {
    const t = [at("2026-12-06T23:30:00-05:00")];
    expect(leetcodeStatusForDay(t, "2026-12-06").ok).toBe(true);
    expect(leetcodeStatusForDay(t, "2026-12-07").ok).toBe(true);
    expect(leetcodeStatusForDay(t, "2026-12-08").ok).toBe(false);
  });
  it("ignores solves after the day being judged", () => {
    const t = [at("2026-12-08T09:00:00-05:00")];
    const r = leetcodeStatusForDay(t, "2026-12-07");
    expect(r.ok).toBe(false);
    expect(r.lastAcAt).toBeNull();
  });
  it("late-night ET solve counts for the ET day, not the UTC day", () => {
    // 11pm ET on Dec 5 is Dec 6 in UTC; it should not cover Dec 7.
    const t = [at("2026-12-05T23:00:00-05:00")];
    expect(leetcodeStatusForDay(t, "2026-12-07").ok).toBe(false);
  });
  it("reports the latest solve", () => {
    const t = [at("2026-12-01T10:00:00-05:00"), at("2026-12-03T10:00:00-05:00")];
    expect(leetcodeStatusForDay(t, "2026-12-07").lastAcAt).toBe(t[1]);
  });
});

describe("passed / status", () => {
  const base = { githubCommits: 1, leetcodeOk: true, steps: 10_000, owRankedGames: 1 };
  it("needs all four", () => {
    expect(computePassed(base)).toBe(true);
    expect(computePassed({ ...base, githubCommits: 0 })).toBe(false);
    expect(computePassed({ ...base, leetcodeOk: false })).toBe(false);
    expect(computePassed({ ...base, steps: 9_999 })).toBe(false);
    expect(computePassed({ ...base, steps: null })).toBe(false);
    expect(computePassed({ ...base, owRankedGames: 0 })).toBe(false);
    expect(computePassed({ ...base, owRankedGames: null })).toBe(false);
    expect(computePassed({ githubCommits: null, leetcodeOk: null, steps: null, owRankedGames: null })).toBe(false);
  });
  it("open days are pending until met; finalized days are pass/chud", () => {
    const row = (p: Partial<DailyLog>) => ({ ...base, finalized: false, passed: null, ...p }) as DailyLog;
    expect(statusOf(row({ steps: 5 }))).toBe("pending");
    expect(statusOf(row({}))).toBe("pass");
    expect(statusOf(row({ finalized: true, passed: false }))).toBe("chud");
    expect(statusOf(row({ finalized: true, passed: true }))).toBe("pass");
  });
});

describe("ledger", () => {
  const chud = (...ids: ("michael" | "sara")[]) => ids.map((userId) => ({ userId }));
  it("both chud on the same day cancels out", () => {
    const b = computeBalance(chud("michael", "sara"), []);
    expect(b.michaelOwesCents).toBe(0);
    expect(describeBalance(b).debtor).toBeNull();
  });
  it("one-sided chud days add up", () => {
    const b = computeBalance(chud("michael", "michael", "michael", "sara"), []);
    expect(describeBalance(b)).toEqual({ debtor: "michael", creditor: "sara", cents: 200 });
  });
  it("payments reduce the balance and can flip it", () => {
    const pay = (fromUser: "michael" | "sara", amountCents: number) => ({
      fromUser,
      toUser: fromUser === "michael" ? ("sara" as const) : ("michael" as const),
      amountCents,
    });
    expect(computeBalance(chud("michael", "michael"), [pay("michael", 200)]).michaelOwesCents).toBe(0);
    expect(describeBalance(computeBalance(chud("michael"), [pay("michael", 300)]))).toEqual({
      debtor: "sara",
      creditor: "michael",
      cents: 200,
    });
    expect(describeBalance(computeBalance(chud("sara", "sara"), [pay("sara", 100)]))).toEqual({
      debtor: "sara",
      creditor: "michael",
      cents: 100,
    });
  });
  it("formats cents", () => {
    expect(formatCents(400)).toBe("$4");
    expect(formatCents(250)).toBe("$2.50");
  });
});

describe("streaks", () => {
  const r = (date: string, passed: boolean, finalized = true) => ({ date, passed, finalized });
  it("counts current and longest runs of consecutive clean days", () => {
    const rows = [
      r("2026-12-01", true),
      r("2026-12-02", true),
      r("2026-12-03", true),
      r("2026-12-04", false),
      r("2026-12-05", true),
      r("2026-12-06", true),
      r("2026-12-07", false, false), // open day ignored
    ];
    expect(streaks(rows)).toEqual({ current: 2, longest: 3 });
  });
  it("a gap breaks the streak", () => {
    expect(streaks([r("2026-12-01", true), r("2026-12-03", true)])).toEqual({ current: 1, longest: 1 });
  });
});

describe("tally start", () => {
  const user = (setupCompletedAt: Date | null) => ({ setupCompletedAt }) as User;
  it("nothing counts before Dec 21 even if set up earlier", () => {
    expect(trackingStartDay(user(new Date("2026-12-07T20:00:00-05:00")))).toBe("2026-12-21");
  });
  it("setup on Dec 20 still starts Dec 21", () => {
    expect(trackingStartDay(user(new Date("2026-12-20T23:00:00-05:00")))).toBe("2026-12-21");
  });
  it("setup after Dec 21 starts the next day", () => {
    expect(trackingStartDay(user(new Date("2026-12-25T10:00:00-05:00")))).toBe("2026-12-26");
  });
  it("no setup means no tracking", () => {
    expect(trackingStartDay(user(null))).toBeNull();
  });
});
