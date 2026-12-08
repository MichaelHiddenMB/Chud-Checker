import { cookies } from "next/headers";
import { CashOwedHeadline } from "@/components/CashOwed";
import { StatusBadge } from "@/components/StatusBadge";
import { todayKey } from "@/lib/dates";
import { getDayView, getUser } from "@/lib/evaluate";
import { getLedger } from "@/lib/ledger";
import { DISPLAY_NAME, USER_IDS } from "@/lib/users";
import { chooseUser } from "./[user]/actions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const today = todayKey();
  const who = (await cookies()).get("who")?.value;
  const [{ balance }, cards] = await Promise.all([
    getLedger(0),
    Promise.all(
      USER_IDS.map(async (id) => {
        const user = await getUser(id);
        const view = await getDayView(user, today);
        return { id, setup: !!user.setupCompletedAt, status: view.status };
      }),
    ),
  ]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-10 px-4 py-12">
      <div className="text-center">
        <h1 className="text-5xl font-black tracking-tight sm:text-6xl">Chud Checker</h1>
        <p className="mx-auto mt-3 max-w-md text-zinc-400">
          Every day: 1 GitHub commit, 10,000 steps, 1 Overwatch ranked game, and a LeetCode problem at least every 2 days. Miss one and you owe
          the other person $1.
        </p>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-zinc-500">Who are you?</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <form key={c.id} action={chooseUser.bind(null, c.id)}>
            <button
              className={`group w-full rounded-3xl border bg-zinc-900/60 p-8 text-left transition hover:-translate-y-0.5 hover:border-zinc-500 ${
                who === c.id ? "border-zinc-600" : "border-zinc-800"
              }`}
            >
              <div className="text-3xl font-bold">{DISPLAY_NAME[c.id].toLowerCase()}</div>
              <div className="mt-4">
                {c.setup ? (
                  <span className="flex items-center gap-2 text-xs text-zinc-500">
                    Today: <StatusBadge status={c.status} />
                  </span>
                ) : (
                  <span className="text-sm text-zinc-500">First time? Set up your accounts →</span>
                )}
              </div>
              {who === c.id && <div className="mt-3 text-xs text-zinc-500">last used here</div>}
            </button>
          </form>
        ))}
      </div>

      <div className="text-center text-xl font-semibold text-zinc-300">
        <CashOwedHeadline balance={balance} />
      </div>
    </main>
  );
}
