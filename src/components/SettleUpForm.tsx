"use client";

import { useActionState } from "react";
import { recordPayment } from "@/app/[user]/actions";

export function SettleUpForm({ defaultFrom, defaultDollars }: { defaultFrom: string; defaultDollars: number }) {
  const [state, action, pending] = useActionState(recordPayment, undefined);
  return (
    <details className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
      <summary className="cursor-pointer select-none font-medium text-zinc-200">💸 Settle up</summary>
      <p className="mt-2 text-sm text-zinc-400">
        Paid someone back (Venmo, cash, etc.)? Record it here and it comes off the balance. This doesn&apos;t send any
        money, it just keeps the tally honest.
      </p>
      <form action={action} className="mt-3 grid gap-3 sm:grid-cols-[auto_8rem_1fr_auto] sm:items-end">
        <label className="block text-sm">
          <span className="text-zinc-400">Who paid</span>
          <select
            name="from"
            defaultValue={defaultFrom}
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white"
          >
            <option value="michael">Michael → Sara</option>
            <option value="sara">Sara → Michael</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-zinc-400">Amount ($)</span>
          <input
            name="amount"
            inputMode="decimal"
            defaultValue={defaultDollars || ""}
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white"
          />
        </label>
        <label className="block text-sm">
          <span className="text-zinc-400">Note (optional)</span>
          <input
            name="note"
            placeholder="venmo'd"
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white"
          />
        </label>
        <button disabled={pending} className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-black disabled:opacity-50">
          {pending ? "…" : "Record"}
        </button>
      </form>
      {state?.error && <p className="mt-2 text-sm text-rose-400">{state.error}</p>}
      {state?.saved && !state.error && <p className="mt-2 text-sm text-emerald-400">Payment recorded.</p>}
    </details>
  );
}
