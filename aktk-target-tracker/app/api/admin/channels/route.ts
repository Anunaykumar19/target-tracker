import { NextResponse } from "next/server";
import { apiSessionAuthorized } from "@/lib/auth";
import { insertRows, isDemoMode, selectRows } from "@/lib/db";
import type { ChannelRow } from "@/lib/types";

function slugify(value: string): string {
  return value.toLowerCase().replace(/^@/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  if (!(await apiSessionAuthorized())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (isDemoMode()) return NextResponse.json({ error: "Disabled in demo mode" }, { status: 400 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const name = String(body.name ?? "").trim();
    const handle = String(body.handle ?? "").trim();
    const slug = slugify(handle || name);
    const good = Number(body.goodTarget);
    const decent = Number(body.decentTarget);
    const fantastic = Number(body.fantasticTarget);
    const monthStart = String(body.monthStart);
    if (!name || !handle || !slug) return NextResponse.json({ error: "Name and handle are required" }, { status: 400 });
    if (!(good > 0 && decent >= good && fantastic >= decent)) return NextResponse.json({ error: "Targets must be ordered" }, { status: 400 });
    const rows = await selectRows<Pick<ChannelRow, "sort_order">>("channels?select=sort_order&order=sort_order.desc&limit=1");
    await insertRows("channels", {
      slug,
      name,
      handle: handle.startsWith("@") ? handle : `@${handle}`,
      default_good_target: good,
      default_decent_target: decent,
      default_fantastic_target: fantastic,
      active: true,
      sort_order: (rows[0]?.sort_order ?? 0) + 1,
    });
    await insertRows("monthly_targets", {
      channel_slug: slug,
      month_start: monthStart,
      good_target: good,
      decent_target: decent,
      fantastic_target: fantastic,
    }, { onConflict: "channel_slug,month_start" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Add failed" }, { status: 500 });
  }
}
