import type { DailyLog } from "@/db/schema";
import { statusOf, type DayStatus } from "@/lib/evaluate";
import { formatDay } from "@/lib/dates";
import { TALLY_START } from "@/lib/users";

const COLOR: Record<DayStatus, string> = {
  pass: "bg-emerald-500",
  chud: "bg-rose-500",
  pending: "bg-amber-400/70",
  untracked: "bg-zinc-800",
};

const LEGEND: { status: DayStatus; label: string; help: string }[] = [
  { status: "pass", label: "Clean", help: "All four goals done (commit, 10k steps, 1 OW ranked game, LeetCode within 2 days)." },
  { status: "chud", label: "Chud", help: "Missed at least one goal. Owes the other person $1." },
  {
    status: "pending",
    label: "Not final yet",
    help: "Goals not all done yet and the day isn't locked in. This is usually today, or yesterday before the ~6am lock-in. If GitHub/LeetCode couldn't be reached, it stays this color and gets retried the next morning.",
  },
  { status: "untracked", label: "Not tracked", help: `Before the tally started (${formatDay(TALLY_START)}, or the day after setup if later).` },
];

const LABEL = Object.fromEntries(LEGEND.map((l) => [l.status, l.label])) as Record<DayStatus, string>;

export type HistoryRow = {
  name: string;
  byDate: Map<string, DailyLog>;
  trackingStart: string | null;
};

export function HistoryGrid({ days, rows }: { days: string[]; rows: HistoryRow[] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-400">Each square is one day, oldest on the left and today on the right. Hover or tap and hold a square to see its date.</p>
      {rows.map((r) => (
        <div key={r.name}>
          <div className="mb-1.5 text-sm text-zinc-400">{r.name}</div>
          <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1 sm:grid-cols-[repeat(30,minmax(0,1fr))]">
            {days.map((d) => {
              const tracked = r.trackingStart !== null && d >= r.trackingStart;
              const status: DayStatus = tracked ? statusOf(r.byDate.get(d)) : "untracked";
              return (
                <div
                  key={d}
                  title={`${formatDay(d)}: ${LABEL[status]}`}
                  className={`aspect-square rounded-sm ${COLOR[status]}`}
                />
              );
            })}
          </div>
        </div>
      ))}
      <ul className="grid gap-1.5 pt-2 text-xs text-zinc-500 sm:grid-cols-2">
        {LEGEND.map(({ status, label, help }) => (
          <li key={status} className="flex gap-2">
            <i className={`mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-sm ${COLOR[status]}`} />
            <span>
              <b className="font-semibold text-zinc-300">{label}:</b> {help}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
