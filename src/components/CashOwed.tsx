import { APP_TZ, formatDay } from "@/lib/dates";
import { describeBalance, formatCents, type Balance, type LedgerEntry } from "@/lib/ledger";
import { DISPLAY_NAME } from "@/lib/users";
import { SettleUpForm } from "./SettleUpForm";

export function CashOwedHeadline({ balance }: { balance: Balance }) {
  const b = describeBalance(balance);
  if (!b.debtor || !b.creditor) return <span>All square 🤝</span>;
  return (
    <span>
      {DISPLAY_NAME[b.debtor]} owes {DISPLAY_NAME[b.creditor]}{" "}
      <span className="text-rose-300">{formatCents(b.cents)}</span>
    </span>
  );
}

export function CashOwed({ balance, entries }: { balance: Balance; entries: LedgerEntry[] }) {
  const b = describeBalance(balance);
  return (
    <div className="space-y-4">
      <div className="text-3xl font-bold tracking-tight">
        <CashOwedHeadline balance={balance} />
      </div>
      <div className="text-sm text-zinc-400">
        All-time chud days: Michael {balance.chudDays.michael}, Sara {balance.chudDays.sara}. $1 per chud day.
      </div>

      <SettleUpForm defaultFrom={b.debtor ?? "michael"} defaultDollars={b.cents / 100} />

      {entries.length > 0 && (
        <ul className="divide-y divide-zinc-800 text-sm">
          {entries.map((e) =>
            e.kind === "chud" ? (
              <li key={`c-${e.userId}-${e.date}`} className="flex justify-between py-2">
                <span>
                  {formatDay(e.date)}: <b>{DISPLAY_NAME[e.userId]}</b> was a chud 🤡
                </span>
                <span className="text-rose-300">+{formatCents(e.cents)} owed</span>
              </li>
            ) : (
              <li key={`p-${e.sortKey}`} className="flex justify-between gap-3 py-2">
                <span>
                  {e.createdAt.toLocaleDateString("en-US", { timeZone: APP_TZ, month: "short", day: "numeric" })}:{" "}
                  <b>{DISPLAY_NAME[e.fromUser]}</b> paid {DISPLAY_NAME[e.toUser]}
                  {e.note && <span className="text-zinc-500"> “{e.note}”</span>}
                </span>
                <span className="shrink-0 text-emerald-300">−{formatCents(e.cents)}</span>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
