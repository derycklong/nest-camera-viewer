import { NextResponse } from "next/server";
import { getClips } from "@/lib/videos";
import { refreshAndQueueMissing } from "@/lib/refresh";
import type { DayMeta } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await refreshAndQueueMissing();
  const clips = await getClips();
  const map = new Map<string, DayMeta>();
  for (const c of clips) {
    const m =
      map.get(c.date) ?? { date: c.date, total: 0, camera: 0, doorbell: 0 };
    m.total += 1;
    if (c.camera === "Camera") m.camera += 1;
    else m.doorbell += 1;
    map.set(c.date, m);
  }
  const days = Array.from(map.values()).sort((a, b) =>
    a.date < b.date ? 1 : -1,
  );
  return NextResponse.json(days, {
    headers: { "Cache-Control": "no-store" },
  });
}
