"use client";

import { useActionState, useState } from "react";
import { saveDailyEntry } from "@/app/[user]/actions";

export type EntryDay = { key: string; label: string; steps: number | null; ow: number | null };

export function EntryForm({ userId, days }: { userId: string; days: EntryDay[] }) {
  const [selected, setSelected] = useState(days[0].key);
  const [state, action, pending] = useActionState(saveDailyEntry.bind(null, userId), undefined);
  const day = days.find((d) => d.key === selected) ?? days[0];

  return (
    <form action={action} className="space-y-4">
      <div>
        <h3 className="font-semibold text-zinc-100">Log your numbers</h3>
        <p className="text-sm text-zinc-400">
          Type your total for the whole day (from your phone or watch), not just what you&apos;ve added since last time.
          You can update it as often as you like.
          {days.length > 1 && " Forgot yesterday? Switch to Yesterday. It stays editable until it locks in around 6am."}
        </p>
      </div>
      {days.length > 1 && (
        <div className="inline-flex rounded-lg bg-zinc-800 p-1 text-sm">
          {days.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelected(d.key)}
              className={`rounded-md px-3 py-1 ${d.key === selected ? "bg-zinc-600 text-white" : "text-zinc-400"}`}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}
      <input type="hidden" name="day" value={day.key} />
      {/* key forces the inputs to reset when switching days */}
      <div key={day.key} className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm text-zinc-400">Total steps</span>
          <input
            name="steps"
            inputMode="numeric"
            defaultValue={day.steps ?? ""}
            placeholder="10000"
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-lg text-white outline-none focus:border-zinc-400"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Overwatch ranked games played</span>
          <input
            name="ow"
            inputMode="numeric"
            defaultValue={day.ow ?? ""}
            placeholder="0"
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-lg text-white outline-none focus:border-zinc-400"
          />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-lg bg-white px-4 py-2 font-semibold text-black disabled:opacity-50"
        >
          {pending ? "Saving…" : `Save ${day.label.toLowerCase()}`}
        </button>
        {state?.error && <span className="text-sm text-rose-400">{state.error}</span>}
        {state?.saved && !state.error && !pending && <span className="text-sm text-emerald-400">Saved. The checklist above is updated.</span>}
      </div>
    </form>
  );
}
