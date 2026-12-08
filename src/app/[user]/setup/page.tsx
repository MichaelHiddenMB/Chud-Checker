import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/Card";
import { SetupForm } from "@/components/SetupForm";
import { getUser } from "@/lib/evaluate";
import { formatDay } from "@/lib/dates";
import { DISPLAY_NAME, isUserId, TALLY_START } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function SetupPage({ params }: { params: Promise<{ user: string }> }) {
  const { user: id } = await params;
  if (!isUserId(id)) notFound();
  const user = await getUser(id);

  return (
    <main className="mx-auto max-w-lg space-y-6 px-4 py-10">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300">← Chud Checker</Link>
      <div>
        <h1 className="text-3xl font-bold">
          {user.setupCompletedAt ? "Edit setup" : `Welcome, ${DISPLAY_NAME[id]}`}
        </h1>
        <p className="mt-2 text-zinc-400">
          Link your accounts so we can check your daily commit and your LeetCode every two days. Tracking (and the $1 fines) start on {formatDay(TALLY_START)}, or the day after you finish setup if that&apos;s
          later.
        </p>
      </div>
      <Card>
        <SetupForm
          userId={id}
          initialGithub={user.githubUsername ?? ""}
          initialLeetcode={user.leetcodeUsername ?? ""}
        />
      </Card>
    </main>
  );
}
