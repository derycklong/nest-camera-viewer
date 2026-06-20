import { notFound } from "next/navigation";
import { getClips } from "@/lib/videos";
import { listAllDates } from "@/lib/latest";
import { refreshAndQueueMissing } from "@/lib/refresh";
import { DayView } from "@/components/DayView";
import type { DayMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: { date: string } }) {
  const date = params.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    notFound();
  }

  await refreshAndQueueMissing();
  const allClips = await getClips();
  const clips = allClips.filter((c) => c.date === date);
  if (clips.length === 0) {
    const dates = await listAllDates();
    if (dates.length === 0) notFound();
  }

  const map = new Map<string, DayMeta>();
  for (const c of allClips) {
    const m = map.get(c.date) ?? { date: c.date, total: 0, camera: 0, doorbell: 0 };
    m.total += 1;
    if (c.camera === "Camera") m.camera += 1;
    else m.doorbell += 1;
    map.set(c.date, m);
  }
  const initialDays = Array.from(map.values()).sort((a, b) =>
    a.date < b.date ? 1 : -1,
  );

  return (
    <DayView
      initialDate={date}
      initialClips={clips}
      initialDays={initialDays}
    />
  );
}
