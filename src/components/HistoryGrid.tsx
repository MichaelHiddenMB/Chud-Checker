import type { DailyLog } from "@/db/schema";
import { statusOf, type DayStatus } from "@/lib/evaluate";
import { formatDay } from "@/lib/dates";

const COLOR: Record<DayStatus, string> = {
  pass: "bg-emerald-500",
  chud: "bg-rose-500",
  pending: "bg-amber-400/70",
  untracked: "bg-zinc-800",
};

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
                  title={`${formatDay(d)}: ${tracked ? status : "not tracked"}`}
                  className={`aspect-square rounded-sm ${COLOR[status]}`}
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex gap-4 pt-1 text-xs text-zinc-500">
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-emerald-500" />clean</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-rose-500" />chud</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-amber-400/70" />open</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-zinc-800" />not tracked</span>
      </div>
    </div>
  );
}
