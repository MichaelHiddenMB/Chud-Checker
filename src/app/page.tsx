import { cookies } from "next/headers";
import type { DailyLog } from "@/db/schema";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDay, todayKey } from "@/lib/dates";
import { getDayView, getUser, type DayStatus } from "@/lib/evaluate";
import { describeBalance, formatCents, getLedger } from "@/lib/ledger";
import { getUserStats } from "@/lib/stats";
import { DISPLAY_NAME, OW_GOAL, STEP_GOAL, USER_IDS, type UserId } from "@/lib/users";
import { chooseUser } from "./[user]/actions";

export const dynamic = "force-dynamic";

const ACCENT: Record<UserId, { glow: string; ring: string; border: string; text: string; bar: string }> = {
  michael: {
    glow: "bg-sky-500/20 group-hover:bg-sky-500/35",
    ring: "ring-sky-400/60",
    border: "hover:border-sky-400/50",
    text: "text-sky-300",
    bar: "bg-sky-400",
  },
  sara: {
    glow: "bg-fuchsia-500/20 group-hover:bg-fuchsia-500/35",
    ring: "ring-fuchsia-400/60",
    border: "hover:border-fuchsia-400/50",
    text: "text-fuchsia-300",
    bar: "bg-fuchsia-400",
  },
};

const RULES = ["1 commit", "10k steps", "1 ranked game", "LeetCode every 2 days"];

function goals(row: DailyLog | undefined) {
  return [
    { label: "Commit", done: (row?.githubCommits ?? 0) > 0 },
    { label: "LeetCode", done: row?.leetcodeOk === true },
    { label: "Steps", done: (row?.steps ?? 0) >= STEP_GOAL },
    { label: "Ranked", done: (row?.owRankedGames ?? 0) >= OW_GOAL },
  ];
}

type PlayerCard = {
  id: UserId;
  setup: boolean;
  status: DayStatus;
  row: DailyLog | undefined;
  github: string | null;
  streak: number;
  chudDays: number;
};

function Player({ p, index, lastUsed }: { p: PlayerCard; index: number; lastUsed: boolean }) {
  const a = ACCENT[p.id];
  const g = goals(p.row);
  const doneCount = g.filter((x) => x.done).length;

  return (
    <form action={chooseUser.bind(null, p.id)} className="h-full">
      <button
        className={`group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/70 p-6 text-left backdrop-blur transition duration-300 hover:-translate-y-1 ${a.border}`}
      >
        <div className={`pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full blur-3xl transition ${a.glow}`} />

        <div className="relative flex items-center gap-4">
          {p.github ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://github.com/${p.github}.png?size=128`}
              alt=""
              className={`h-16 w-16 rounded-2xl bg-zinc-800 object-cover ring-2 ${a.ring}`}
            />
          ) : (
            <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800 text-2xl font-black ring-2 ${a.ring}`}>
              {DISPLAY_NAME[p.id][0]}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Player {index + 1}
              {lastUsed && <span className={`ml-2 ${a.text}`}>· you</span>}
            </div>
            <div className="text-4xl font-black tracking-tight">{DISPLAY_NAME[p.id].toLowerCase()}</div>
          </div>
        </div>

        {p.setup ? (
          <>
            <div className="relative mt-6 flex items-center justify-between">
              <StatusBadge status={p.status} />
              <span className="font-mono text-xs text-zinc-500">{doneCount}/4 today</span>
            </div>
            <div className="relative mt-3 grid grid-cols-4 gap-2">
              {g.map((x) => (
                <div key={x.label}>
                  <div className={`h-1.5 rounded-full ${x.done ? a.bar : "bg-zinc-800"}`} />
                  <div className={`mt-1.5 font-mono text-[10px] uppercase tracking-wider ${x.done ? "text-zinc-300" : "text-zinc-600"}`}>
                    {x.label}
                  </div>
                </div>
              ))}
            </div>
            <div className="min-h-6 flex-1" />
            <div className="relative flex items-end justify-between gap-4 border-t border-white/5 pt-5">
              <div className="flex gap-6 font-mono">
                <div>
                  <div className="text-2xl font-bold tabular-nums">{p.streak}</div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">day streak</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tabular-nums">{p.chudDays}</div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">chud days</div>
                </div>
              </div>
              <span className="text-sm font-semibold text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white">
                Enter →
              </span>
            </div>
          </>
        ) : (
          <div className="relative mt-6 flex flex-1 items-end justify-between border-t border-white/5 pt-5">
            <span className="text-sm text-zinc-400">Not set up yet. Link GitHub and LeetCode to start.</span>
            <span className="shrink-0 text-sm font-semibold text-zinc-500 transition group-hover:text-white">Set up →</span>
          </div>
        )}
      </button>
    </form>
  );
}

export default async function Home() {
  const today = todayKey();
  const who = (await cookies()).get("who")?.value;
  const [{ balance }, players] = await Promise.all([
    getLedger(0),
    Promise.all(
      USER_IDS.map(async (id): Promise<PlayerCard> => {
        const user = await getUser(id);
        const [view, stats] = await Promise.all([getDayView(user, today), getUserStats(id, today)]);
        return {
          id,
          setup: !!user.setupCompletedAt,
          status: view.status,
          row: view.row,
          github: user.githubUsername,
          streak: stats.streak.current,
          chudDays: stats.chudDays,
        };
      }),
    ),
  ]);
  const owed = describeBalance(balance);

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-sky-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 top-1/4 h-96 w-96 rounded-full bg-fuchsia-600/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-12 px-4 py-14">
        <header className="text-center">
          <div className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">{formatDay(today)} · Eastern time</div>
          <h1 className="mt-4 text-6xl font-black uppercase leading-[0.85] tracking-tighter sm:text-8xl">
            Chud
            <br />
            <span className="bg-gradient-to-r from-sky-300 via-zinc-100 to-fuchsia-300 bg-clip-text text-transparent">Checker</span>
          </h1>
          <ul className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-2">
            {RULES.map((r, i) => (
              <li key={r} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-zinc-300">
                <span className="text-zinc-600">0{i + 1}</span> {r}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-zinc-500">Every day. Miss one and you owe the other person $1.</p>
        </header>

        <section>
          <div className="mb-4 text-center font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">Pick your side</div>
          <div className="grid items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
            <Player p={players[0]} index={0} lastUsed={who === players[0].id} />

            <div className="flex flex-col items-center justify-center gap-4 py-2 md:px-4">
              <div className="text-outline text-6xl font-black italic md:text-7xl">VS</div>
              <div className="w-full min-w-44 rounded-2xl border border-white/10 bg-zinc-900/70 px-5 py-4 text-center backdrop-blur">
                <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">Balance</div>
                {owed.debtor && owed.creditor ? (
                  <>
                    <div className="mt-1 text-4xl font-black tabular-nums text-rose-300">{formatCents(owed.cents)}</div>
                    <div className="mt-1 text-xs text-zinc-400">
                      {DISPLAY_NAME[owed.debtor]} owes {DISPLAY_NAME[owed.creditor]}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-3xl font-black text-emerald-300">$0</div>
                    <div className="mt-1 text-xs text-zinc-400">All square</div>
                  </>
                )}
              </div>
            </div>

            <Player p={players[1]} index={1} lastUsed={who === players[1].id} />
          </div>
        </section>

        <footer className="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600">
          GitHub + LeetCode checked automatically · days lock in ~6am
        </footer>
      </div>
    </main>
  );
}
