import { NextResponse } from "next/server";
import { getClips } from "@/lib/videos";
import { listMissingPreviews } from "@/lib/preview";
import { enqueueClips } from "@/lib/previewQueue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const date = url.searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 });
  }
  const all = await getClips();
  const dayClips = all.filter((c) => c.date === date);
  const missing = await listMissingPreviews(dayClips);
  if (missing.length > 0) enqueueClips(missing);
  return NextResponse.json(
    { enqueued: missing.length, total: dayClips.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}
