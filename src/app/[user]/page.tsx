import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card } from "@/components/Card";
import { CashOwed } from "@/components/CashOwed";
import { Checklist } from "@/components/Checklist";
import { EntryForm, type EntryDay } from "@/components/EntryForm";
import { HistoryGrid } from "@/components/HistoryGrid";
import { Rules } from "@/components/Rules";
import { StatusBadge, StatusExplainer } from "@/components/StatusBadge";
import { addDays, dayRange, formatDay, todayKey } from "@/lib/dates";
import { getDayView, getLog, getUser, trackingStartDay } from "@/lib/evaluate";
import { getLedger } from "@/lib/ledger";
import { getUserStats } from "@/lib/stats";
import { DISPLAY_NAME, isUserId, otherUser } from "@/lib/users";
import { refreshNow } from "./actions";

export const dynamic = "force-dynamic";

export default async function Dashboard({ params }: { params: Promise<{ user: string }> }) {
  const { user: id } = await params;
  if (!isUserId(id)) notFound();
  const otherId = otherUser(id);
  const [me, other] = await Promise.all([getUser(id), getUser(otherId)]);
  if (!me.setupCompletedAt) redirect(`/${id}/setup`);

  const today = todayKey();
  const yesterday = addDays(today, -1);

  const [mine, theirs, yRow, ledger, myStats, theirStats] = await Promise.all([
    getDayView(me, today),
    getDayView(other, today),
    getLog(id, yesterday),
    getLedger(15),
    getUserStats(id, today),
    getUserStats(otherId, today),
  ]);

  const entryDays: EntryDay[] = [
    { key: today, label: "Today", steps: mine.row?.steps ?? null, ow: mine.row?.owRankedGames ?? null },
  ];
  if (!yRow?.finalized) {
    entryDays.push({ key: yesterday, label: "Yesterday", steps: yRow?.steps ?? null, ow: yRow?.owRankedGames ?? null });
  }

  const historyDays = dayRange(addDays(today, -29), today);
  const errors = [...mine.errors, ...theirs.errors];

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300">← Chud Checker</Link>
          <h1 className="text-3xl font-bold">{DISPLAY_NAME[id]}</h1>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <form action={refreshNow.bind(null, id)}>
            <button
              title="GitHub and LeetCode are rechecked automatically every 5 minutes when you load the page. This forces a recheck now."
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800"
            >
              ↻ Recheck GitHub &amp; LeetCode now
            </button>
          </form>
          <Link href={`/${id}/setup`} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800">
            Change usernames
          </Link>
        </div>
      </header>

      {errors.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          Couldn&apos;t reach {[...new Set(errors.map((e) => e.split(":")[0]))].join(" and ")} just now, so the last known results are
          shown. It&apos;ll try again in a few minutes.
        </div>
      )}

      <Rules />

      <Card title={`Your day · ${formatDay(today)}`} right={<StatusBadge status={mine.status} big />}>
        <StatusExplainer status={mine.status} />
        <Checklist row={mine.row} day={today} today={today} />
        <div className="mt-5 border-t border-zinc-800 pt-5">
          <EntryForm userId={id} days={entryDays} />
        </div>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card title={`${DISPLAY_NAME[otherId]}'s day`} right={<StatusBadge status={theirs.status} />}>
          {other.setupCompletedAt ? (
            <Checklist row={theirs.row} day={today} today={today} />
          ) : (
            <p className="text-zinc-500">{DISPLAY_NAME[otherId]} hasn&apos;t set up yet.</p>
          )}
        </Card>

        <Card title="Stats">
          <dl className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-2 text-sm">
            <dt />
            <dd className="text-right font-semibold">{DISPLAY_NAME[id]}</dd>
            <dd className="text-right font-semibold">{DISPLAY_NAME[otherId]}</dd>
            {[
              ["Clean days in a row", myStats.streak.current, theirStats.streak.current],
              ["Best clean streak", myStats.streak.longest, theirStats.streak.longest],
              ["Total chud days", myStats.chudDays, theirStats.chudDays],
              ["OW ranked games, last 7 days", myStats.owWeek, theirStats.owWeek],
              ["OW ranked games, all time", myStats.owAll, theirStats.owAll],
            ].map(([label, a, b]) => (
              <div key={label} className="contents">
                <dt className="text-zinc-400">{label}</dt>
                <dd className="text-right tabular-nums">{a}</dd>
                <dd className="text-right tabular-nums">{b}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-zinc-500">
            Streaks only count locked-in days, so today gets added tomorrow morning.
          </p>
        </Card>
      </div>

      <Card title="Who owes who">
        <CashOwed balance={ledger.balance} entries={ledger.entries} />
      </Card>

      <Card title="Last 30 days">
        <HistoryGrid
          days={historyDays}
          rows={[
            { name: DISPLAY_NAME[id], byDate: myStats.byDate, trackingStart: trackingStartDay(me) },
            { name: DISPLAY_NAME[otherId], byDate: theirStats.byDate, trackingStart: trackingStartDay(other) },
          ]}
        />
      </Card>
    </main>
  );
}
