import { NextResponse } from "next/server";
import { apiSessionAuthorized } from "@/lib/auth";
import { isDemoMode, patchRows } from "@/lib/db";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await apiSessionAuthorized())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (isDemoMode()) return NextResponse.json({ error: "Disabled in demo mode" }, { status: 400 });
  try {
    const { id } = await context.params;
    const body = await request.json() as { manualInclude?: boolean | null };
    const manualInclude = body.manualInclude === null ? null : Boolean(body.manualInclude);
    await patchRows(`videos?video_id=eq.${encodeURIComponent(id)}`, {
      manual_include: manualInclude,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Update failed" }, { status: 500 });
  }
}
