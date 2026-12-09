import { NextResponse } from "next/server";
import { runJobs } from "@/lib/jobs";
// Call every 15-60 min from a scheduler: GET /api/cron with header "x-cron-secret: <CRON_SECRET>"
export async function GET(req: Request) {
  const key = req.headers.get("x-cron-secret") ?? new URL(req.url).searchParams.get("key");
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, log: await runJobs() });
}
