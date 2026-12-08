import type { DailyLog } from "@/db/schema";
import { addDays, APP_TZ, dayKeyOf, formatDay } from "@/lib/dates";
import { STEP_GOAL } from "@/lib/users";

type Mark = "ok" | "wait" | "fail";

function Row({ mark, label, detail }: { mark: Mark; label: string; detail: React.ReactNode }) {
  const icon = mark === "ok" ? "✅" : mark === "fail" ? "❌" : "⏳";
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="text-lg leading-6">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-medium text-zinc-100">{label}</div>
        <div className="text-sm text-zinc-400">{detail}</div>
      </div>
    </li>
  );
}

function formatTime(d: Date) {
  return d.toLocaleString("en-US", {
    timeZone: APP_TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function Checklist({ row, day, today }: { row: DailyLog | undefined; day: string; today: string }) {
  const final = row?.finalized ?? false;
  const miss: Mark = final || day < today ? "fail" : "wait";

  const commits = row?.githubCommits;
  const steps = row?.steps;
  const lastAc = row?.leetcodeLastAcAt ?? null;
  const lcDue = lastAc ? addDays(dayKeyOf(lastAc), 2) : day;
  const pct = Math.min(100, Math.round(((steps ?? 0) / STEP_GOAL) * 100));

  return (
    <ul className="divide-y divide-zinc-800">
      <Row
        mark={(commits ?? 0) > 0 ? "ok" : miss}
        label="GitHub commit"
        detail={
          commits == null
            ? "Not checked yet"
            : `${commits} commit${commits === 1 ? "" : "s"} ${day === today ? "today" : "that day"}`
        }
      />
      <Row
        mark={row?.leetcodeOk ? "ok" : miss}
        label="LeetCode (every 2 days)"
        detail={
          <>
            {lastAc ? `Last solved ${formatTime(lastAc)}. ` : "No recent solves found. "}
            {day === today &&
              (row?.leetcodeOk
                ? `Next one due by end of ${lcDue === today ? "today" : formatDay(lcDue)}.`
                : "Solve one by end of today!")}
          </>
        }
      />
      <Row
        mark={(steps ?? 0) >= STEP_GOAL ? "ok" : miss}
        label="10k steps"
        detail={
          <div className="mt-1">
            <div>{steps == null ? "Not entered yet" : `${steps.toLocaleString()} / ${STEP_GOAL.toLocaleString()}`}</div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-400" : "bg-amber-400"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        }
      />
      <li className="flex items-start gap-3 py-2.5">
        <span className="text-lg leading-6">🎮</span>
        <div className="flex-1">
          <div className="font-medium text-zinc-100">Overwatch ranked</div>
          <div className="text-sm text-zinc-400">
            {row?.owRankedGames == null ? "Not entered yet" : `${row.owRankedGames} game${row.owRankedGames === 1 ? "" : "s"}`}
            <span className="text-zinc-600"> · tracked only</span>
          </div>
        </div>
      </li>
    </ul>
  );
}
