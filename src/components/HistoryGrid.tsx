import type { DailyLog } from "@/db/schema";
import { statusOf, type DayStatus } from "@/lib/evaluate";
import { formatDay } from "@/lib/dates";

const COLOR: Record<DayStatus, string> = {
  pass: "bg-emerald-500",
  chud: "bg-rose-500",
  pending: "bg-amber-400/70",
  untracked: "bg-zinc-800",
};

const LEGEND: { status: DayStatus; label: string; help: string }[] = [
  { status: "pass", label: "Clean", help: "Every goal was met: a commit, LeetCode in the last 2 days, and 10k steps." },
  { status: "chud", label: "Chud", help: "Missed at least one goal. That person owes the other $1." },
  {
    status: "pending",
    label: "Open",
    help: "Not locked in yet and goals not met so far: today, yesterday before the ~6am check, or a day a check couldn't reach GitHub/LeetCode (it retries).",
  },
  { status: "untracked", label: "Not tracked", help: "Before setup was finished. Tracking starts the day after setup." },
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
