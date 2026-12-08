import { formatDay } from "@/lib/dates";
import { TALLY_START } from "@/lib/users";

export function Rules() {
  return (
    <details open className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <summary className="cursor-pointer select-none text-sm font-semibold uppercase tracking-wider text-zinc-400">
        How it works <span className="font-normal normal-case text-zinc-600 group-open:hidden">(tap to show)</span>
      </summary>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-300 marker:text-zinc-500">
        <li>
          <b>Every day you need all four:</b> at least 1 GitHub commit, at least 10,000 steps, at least 1 Overwatch
          ranked game, and a solved LeetCode problem within the last 2 days (today or yesterday).
        </li>
        <li>
          <b>GitHub and LeetCode are checked automatically.</b> Steps and Overwatch ranked games you type in yourself.
        </li>
        <li>
          <b>Miss any of the four and it&apos;s a chud day:</b> you owe the other person $1.
        </li>
        <li>
          <b>Days are judged on Eastern time and lock in the next morning (~6am).</b> Until then you can still enter
          yesterday&apos;s steps. Once a day locks in, it&apos;s final.
        </li>
        <li>
          <b>The tally starts {formatDay(TALLY_START)}.</b> Nothing before then counts toward chud days or money.
        </li>
      </ol>
    </details>
  );
}
