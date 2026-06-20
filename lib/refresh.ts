import { getClips } from "./videos";
import { enqueueClips } from "./previewQueue";
import { listMissingPreviews, purgeStalePreviews } from "./preview";

let lastScheduled = 0;
const DEBOUNCE_MS = 5_000;
let lastPurged = 0;
const PURGE_INTERVAL_MS = 3_600_000;

export async function refreshAndQueueMissing(): Promise<void> {
  const now = Date.now();
  if (now - lastScheduled < DEBOUNCE_MS) return;
  lastScheduled = now;

  try {
    const clips = await getClips();
    const missing = await listMissingPreviews(clips);
    if (missing.length > 0) {
      enqueueClips(missing);
    }
    if (now - lastPurged >= PURGE_INTERVAL_MS) {
      lastPurged = now;
      const { purged } = await purgeStalePreviews();
      if (purged > 0) console.log(`[refresh] purged ${purged} stale previews`);
    }
  } catch (err) {
    console.error("[refreshAndQueueMissing] error:", err);
  }
}
