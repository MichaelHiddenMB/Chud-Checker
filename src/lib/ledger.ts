import { and, desc, eq, gte } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { startOfDay } from "./dates";
import { CHUD_FINE_CENTS, TALLY_START, type UserId } from "./users";

export type LedgerEntry =
  | { kind: "chud"; userId: UserId; date: string; cents: number; sortKey: string }
  | {
      kind: "payment";
      fromUser: UserId;
      toUser: UserId;
      cents: number;
      note: string | null;
      createdAt: Date;
      sortKey: string;
    };

export type Balance = {
  /** Net cents Michael owes Sara. Negative means Sara owes Michael. */
  michaelOwesCents: number;
  chudDays: Record<UserId, number>;
  paidCents: Record<UserId, number>;
};

export function computeBalance(
  chudDays: { userId: UserId }[],
  payments: { fromUser: UserId; toUser: UserId; amountCents: number }[],
): Balance {
  const chud: Record<UserId, number> = { michael: 0, sara: 0 };
  const paid: Record<UserId, number> = { michael: 0, sara: 0 };
  for (const c of chudDays) chud[c.userId] += 1;
  for (const p of payments) if (p.fromUser !== p.toUser) paid[p.fromUser] += p.amountCents;

  const owed = (chud.michael - chud.sara) * CHUD_FINE_CENTS;
  const settled = paid.michael - paid.sara;
  return { michaelOwesCents: owed - settled, chudDays: chud, paidCents: paid };
}

/** Who owes whom, for display. */
export function describeBalance(b: Balance): {
  debtor: UserId | null;
  creditor: UserId | null;
  cents: number;
} {
  const c = b.michaelOwesCents;
  if (c === 0) return { debtor: null, creditor: null, cents: 0 };
  return c > 0
    ? { debtor: "michael", creditor: "sara", cents: c }
    : { debtor: "sara", creditor: "michael", cents: -c };
}

export function formatCents(cents: number): string {
  const abs = Math.abs(cents);
  const s = abs % 100 === 0 ? `$${abs / 100}` : `$${(abs / 100).toFixed(2)}`;
  return cents < 0 ? `-${s}` : s;
}

/** Only fines and payments since TALLY_START count; older rows stay in the database. */
export async function getLedger(limit = 20): Promise<{ balance: Balance; entries: LedgerEntry[] }> {
  const db = await getDb();
  const [chudRows, paymentRows] = await Promise.all([
    db
      .select({ userId: schema.dailyLogs.userId, date: schema.dailyLogs.date })
      .from(schema.dailyLogs)
      .where(
        and(
          eq(schema.dailyLogs.finalized, true),
          eq(schema.dailyLogs.passed, false),
          gte(schema.dailyLogs.date, TALLY_START),
        ),
      )
      .orderBy(desc(schema.dailyLogs.date)),
    db
      .select()
      .from(schema.payments)
      .where(gte(schema.payments.createdAt, startOfDay(TALLY_START)))
      .orderBy(desc(schema.payments.createdAt)),
  ]);

  const chud = chudRows as { userId: UserId; date: string }[];
  const pays = paymentRows as (typeof paymentRows[number] & { fromUser: UserId; toUser: UserId })[];
  const balance = computeBalance(chud, pays);

  const entries: LedgerEntry[] = [
    ...chud.map((c) => ({
      kind: "chud" as const,
      userId: c.userId,
      date: c.date,
      cents: CHUD_FINE_CENTS,
      // Chud days are finalized the morning after; sort them at end of that day.
      sortKey: `${c.date}T23:59:59`,
    })),
    ...pays.map((p) => ({
      kind: "payment" as const,
      fromUser: p.fromUser,
      toUser: p.toUser,
      cents: p.amountCents,
      note: p.note,
      createdAt: p.createdAt,
      sortKey: p.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .slice(0, limit);

  return { balance, entries };
}
