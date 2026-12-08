import type { DailyLog } from "@/db/schema";
import { addDays, APP_TZ, dayKeyOf, formatDay } from "@/lib/dates";
import { OW_GOAL, STEP_GOAL } from "@/lib/users";

type Mark = "ok" | "wait" | "fail";

const MARK_ICON: Record<Mark, string> = { ok: "✅", wait: "⏳", fail: "❌" };
const MARK_TITLE: Record<Mark, string> = { ok: "Done", wait: "Not done yet", fail: "Missed" };

function Row({
  mark,
  label,
  rule,
  children,
}: {
  mark: Mark;
  label: string;
  rule: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="text-lg leading-6" title={MARK_TITLE[mark]}>
        {MARK_ICON[mark]}
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-medium text-zinc-100">{label}</div>
        <div className="text-xs text-zinc-500">{rule}</div>
        <div className="mt-1 text-sm text-zinc-300">{children}</div>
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

const dayName = (key: string, today: string) =>
  key === today ? "today" : key === addDays(today, 1) ? "tomorrow" : formatDay(key);

export function Checklist({ row, day, today }: { row: DailyLog | undefined; day: string; today: string }) {
  const final = row?.finalized ?? false;
  const isToday = day === today;
  const miss: Mark = final || day < today ? "fail" : "wait";

  const commits = row?.githubCommits;
  const steps = row?.steps;
  const lastAc = row?.leetcodeLastAcAt ?? null;
  const lastAcDay = lastAc ? dayKeyOf(lastAc) : null;
  const pct = Math.min(100, Math.round(((steps ?? 0) / STEP_GOAL) * 100));

  let leetcodeText: string;
  if (row?.leetcodeOk && lastAc && lastAcDay) {
    // A solve on day L covers L and L+1, so the next one is needed by the end of L+2.
    const coveredThrough = addDays(lastAcDay, 1);
    const due = addDays(lastAcDay, 2);
    leetcodeText = isToday
      ? `Solved ${formatTime(lastAc)}. You're covered through ${dayName(coveredThrough, today)}. Solve your next one by the end of ${dayName(due, today)}.`
      : `Solved ${formatTime(lastAc)}.`;
  } else if (row?.leetcodeOk === false) {
    const last = lastAc ? `Last solve was ${formatTime(lastAc)}. ` : "No recent solves found. ";
    leetcodeText = isToday
      ? `${last}Nothing yesterday or today, so solve one before midnight or today is a chud day.`
      : `${last}No solve that day or the day before.`;
  } else {
    leetcodeText = "Not checked yet.";
  }

  return (
    <ul className="divide-y divide-zinc-800">
      <Row mark={(commits ?? 0) > 0 ? "ok" : miss} label="GitHub commit" rule="At least 1 commit every day · checked automatically">
        {commits == null
          ? "Not checked yet."
          : commits > 0
            ? `${commits} commit${commits === 1 ? "" : "s"} found ${isToday ? "today" : "that day"}.`
            : `No commits found ${isToday ? "yet today" : "that day"}.`}
      </Row>

      <Row mark={row?.leetcodeOk ? "ok" : miss} label="LeetCode" rule="At least 1 solved problem every 2 days · checked automatically">
        {leetcodeText}
      </Row>

      <Row mark={(steps ?? 0) >= STEP_GOAL ? "ok" : miss} label="Steps" rule="At least 10,000 every day · entered by hand">
        <div>
          {steps == null
            ? "Not entered yet."
            : steps >= STEP_GOAL
              ? `${steps.toLocaleString()} steps. Goal hit.`
              : `${steps.toLocaleString()} of ${STEP_GOAL.toLocaleString()}. ${(STEP_GOAL - steps).toLocaleString()} to go.`}
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-400" : "bg-amber-400"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </Row>

      <Row
        mark={(row?.owRankedGames ?? 0) >= OW_GOAL ? "ok" : miss}
        label="Overwatch ranked"
        rule="At least 1 ranked game every day · entered by hand"
      >
        {row?.owRankedGames == null
          ? "Not entered yet."
          : row.owRankedGames >= OW_GOAL
            ? `${row.owRankedGames} game${row.owRankedGames === 1 ? "" : "s"}. Goal hit.`
            : "0 games so far."}
      </Row>
    </ul>
  );
}
