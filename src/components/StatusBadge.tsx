import type { DayStatus } from "@/lib/evaluate";

const STYLES: Record<DayStatus, { label: string; cls: string }> = {
  pass: { label: "✅ Clean", cls: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30" },
  pending: { label: "⏳ In progress", cls: "bg-amber-500/15 text-amber-300 ring-amber-500/30" },
  chud: { label: "🤡 CHUD", cls: "bg-rose-500/15 text-rose-300 ring-rose-500/30" },
  untracked: { label: "Starts tomorrow", cls: "bg-zinc-500/15 text-zinc-300 ring-zinc-500/30" },
};

export function StatusBadge({ status, big }: { status: DayStatus; big?: boolean }) {
  const s = STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full ring-1 font-semibold ${s.cls} ${
        big ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      {s.label}
    </span>
  );
}
