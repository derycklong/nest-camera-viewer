import { getClips } from "@/lib/videos";
import { refreshAndQueueMissing } from "@/lib/refresh";
import { DayView } from "@/components/DayView";
import { todayInTz } from "@/lib/timezone";
import type { DayMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const date = todayInTz();

  await refreshAndQueueMissing();
  const allClips = await getClips();
  const clips = allClips.filter((c) => c.date === date);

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
