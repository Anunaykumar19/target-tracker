import { NextResponse } from "next/server";
import { apiSessionAuthorized } from "@/lib/auth";
import { syncAllChannels } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function authorized(request: Request): Promise<boolean> {
  const expected = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (expected && header === `Bearer ${expected}`) return true;
  return apiSessionAuthorized();
}

async function run(request: Request) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await syncAllChannels();
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sync failed" }, { status: 500 });
  }
}

export const GET = run;
export const POST = run;
