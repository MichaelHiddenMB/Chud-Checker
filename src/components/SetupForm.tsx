"use client";

import { useState, useTransition } from "react";
import { checkGithub, checkLeetcode, saveSetup, type CheckResult } from "@/app/[user]/actions";

const input =
  "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-lg text-white outline-none focus:border-zinc-400";
const btn = "rounded-lg bg-white px-4 py-2 font-semibold text-black disabled:opacity-50";

export function SetupForm({
  userId,
  initialGithub,
  initialLeetcode,
}: {
  userId: string;
  initialGithub: string;
  initialLeetcode: string;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [github, setGithub] = useState(initialGithub);
  const [leetcode, setLeetcode] = useState(initialLeetcode);
  const [gh, setGh] = useState<CheckResult | null>(null);
  const [lc, setLc] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <ol className="flex gap-2 text-sm">
        <li className={step === 1 ? "font-semibold text-white" : "text-zinc-500"}>1. GitHub</li>
        <li className="text-zinc-600">→</li>
        <li className={step === 2 ? "font-semibold text-white" : "text-zinc-500"}>2. LeetCode</li>
      </ol>

      {step === 1 && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await checkGithub(github);
              setGh(r);
              if (r.ok) setGithub(r.username);
            });
          }}
        >
          <label className="block">
            <span className="text-sm text-zinc-400">GitHub username</span>
            <input className={input} value={github} onChange={(e) => { setGithub(e.target.value); setGh(null); }} autoFocus autoCapitalize="off" autoCorrect="off" />
          </label>
          {gh && !gh.ok && <p className="text-sm text-rose-400">{gh.error}</p>}
          {gh?.ok ? (
            <div className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              {gh.avatarUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gh.avatarUrl} alt="" className="h-12 w-12 rounded-full" />
              )}
              <div className="flex-1">
                <div className="font-semibold">{gh.username}</div>
                <div className="text-sm text-zinc-400">Is this you?</div>
              </div>
              <button type="button" className={btn} onClick={() => setStep(2)}>Yep, next</button>
            </div>
          ) : (
            <button className={btn} disabled={pending || !github.trim()}>{pending ? "Checking…" : "Find me"}</button>
          )}
          <p className="text-xs leading-relaxed text-zinc-500">
            Commits only count if they&apos;re on a repo&apos;s default branch and made with an email linked to your
            GitHub account. For private repos, turn on <i>Settings → Public profile → Include private contributions on my
            profile</i>.
          </p>
        </form>
      )}

      {step === 2 && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            start(async () => {
              const r = lc?.ok ? lc : await checkLeetcode(leetcode);
              setLc(r);
              if (!r.ok) return;
              const res = await saveSetup(userId, github, r.username);
              if (res?.error) setError(res.error);
            });
          }}
        >
          <label className="block">
            <span className="text-sm text-zinc-400">LeetCode username</span>
            <input className={input} value={leetcode} onChange={(e) => { setLeetcode(e.target.value); setLc(null); }} autoFocus autoCapitalize="off" autoCorrect="off" />
          </label>
          {lc && !lc.ok && <p className="text-sm text-rose-400">{lc.error}</p>}
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <div className="flex gap-3">
            <button type="button" className="rounded-lg px-4 py-2 text-zinc-300 hover:bg-zinc-800" onClick={() => setStep(1)}>
              Back
            </button>
            <button className={btn} disabled={pending || !leetcode.trim()}>{pending ? "Saving…" : "Finish setup"}</button>
          </div>
          <p className="text-xs text-zinc-500">
            Your LeetCode profile must be public. We check your recent accepted submissions.
          </p>
        </form>
      )}
    </div>
  );
}
