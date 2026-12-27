import { formatDay } from "@/lib/dates";
import type { DayStatus } from "@/lib/evaluate";
import { TALLY_START } from "@/lib/users";

const DOT: Record<DayStatus, string> = {
  pass: "bg-emerald-400",
  pending: "bg-amber-400",
  chud: "bg-rose-400",
  untracked: "bg-zinc-500",
};

const STYLES: Record<DayStatus, { label: string; cls: string; explain: string }> = {
  pass: {
    label: "Clean",
    cls: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    explain: "Both goals are done. You're safe for today.",
  },
  pending: {
    label: "Not done yet",
    cls: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    explain: "At least one goal isn't done yet. Finish everything below before midnight Colorado time or it's a chud day ($1).",
  },
  chud: {
    label: "Chud",
    cls: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
    explain: "A goal was missed and the day is locked in. That's $1 owed.",
  },
  untracked: {
    label: "Not counting yet",
    cls: "bg-zinc-500/15 text-zinc-300 ring-zinc-500/30",
    explain: `The tally starts ${formatDay(TALLY_START)} (or the day you finish setup, if that's later). Nothing today counts, so use it as a practice run.`,
  },
};

export function StatusBadge({ status, big }: { status: DayStatus; big?: boolean }) {
  const s = STYLES[status];
  return (
    <span
      title={s.explain}
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full ring-1 font-semibold ${s.cls} ${
        big ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[status]} ${status === "pending" ? "animate-pulse" : ""}`} />
      {s.label}
    </span>
  );
}

export function StatusExplainer({ status }: { status: DayStatus }) {
  return <p className="text-sm text-zinc-400">{STYLES[status].explain}</p>;
}
