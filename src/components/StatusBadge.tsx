import type { DayStatus } from "@/lib/evaluate";

const STYLES: Record<DayStatus, { label: string; cls: string; explain: string }> = {
  pass: {
    label: "✅ Clean",
    cls: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    explain: "All three goals are done. You're safe for today.",
  },
  pending: {
    label: "⏳ Not done yet",
    cls: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    explain: "At least one goal isn't done yet. Finish everything below before midnight or it's a chud day ($1).",
  },
  chud: {
    label: "🤡 CHUD",
    cls: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
    explain: "A goal was missed and the day is locked in. That's $1 owed.",
  },
  untracked: {
    label: "Starts tomorrow",
    cls: "bg-zinc-500/15 text-zinc-300 ring-zinc-500/30",
    explain: "Tracking starts the day after setup, so nothing today counts. Use it as a practice run.",
  },
};

export function StatusBadge({ status, big }: { status: DayStatus; big?: boolean }) {
  const s = STYLES[status];
  return (
    <span
      title={s.explain}
      className={`inline-flex items-center whitespace-nowrap rounded-full ring-1 font-semibold ${s.cls} ${
        big ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      {s.label}
    </span>
  );
}

export function StatusExplainer({ status }: { status: DayStatus }) {
  return <p className="text-sm text-zinc-400">{STYLES[status].explain}</p>;
}
