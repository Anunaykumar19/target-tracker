import { NextResponse } from "next/server";
import { apiSessionAuthorized } from "@/lib/auth";
import { insertRows, isDemoMode } from "@/lib/db";

export async function PUT(request: Request) {
  if (!(await apiSessionAuthorized())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (isDemoMode()) return NextResponse.json({ error: "Disabled in demo mode" }, { status: 400 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const row = {
      channel_slug: String(body.channelSlug),
      month_start: String(body.monthStart),
      good_target: Number(body.goodTarget),
      decent_target: Number(body.decentTarget),
      fantastic_target: Number(body.fantasticTarget),
      updated_at: new Date().toISOString(),
    };
    if (!(row.good_target > 0 && row.decent_target >= row.good_target && row.fantastic_target >= row.decent_target)) {
      return NextResponse.json({ error: "Targets must be positive and ordered from Good to Fantastic" }, { status: 400 });
    }
    await insertRows("monthly_targets", row, { onConflict: "channel_slug,month_start" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Save failed" }, { status: 500 });
  }
}
