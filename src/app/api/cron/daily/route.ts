import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { finalizeOpenDays } from "@/lib/evaluate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel Cron hits this daily; it locks in every open day before today. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const results = await finalizeOpenDays();
  revalidatePath("/", "layout");
  const failed = results.filter((r) => !r.ok);
  return NextResponse.json({ ok: failed.length === 0, results }, { status: failed.length ? 207 : 200 });
}
