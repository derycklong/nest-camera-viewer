import { NextResponse } from "next/server";
import { getClips } from "@/lib/videos";
import { refreshAndQueueMissing } from "@/lib/refresh";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const date = url.searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 });
  }
  await refreshAndQueueMissing();
  const clips = await getClips();
  const dayClips = clips.filter((c) => c.date === date);
  return NextResponse.json(dayClips, {
    headers: { "Cache-Control": "no-store" },
  });
}
