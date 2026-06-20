import { getClips } from "./videos";

export async function getLatestDate(): Promise<string | null> {
  const clips = await getClips();
  if (clips.length === 0) return null;
  return clips[0].date;
}

export async function getAdjacentDate(date: string, dir: -1 | 1): Promise<string | null> {
  const clips = await getClips();
  const idx = clips.findIndex((c) => c.date === date);
  if (idx === -1) return null;
  let target = date;
  for (let i = idx + dir; i >= 0 && i < clips.length; i += dir) {
    if (clips[i].date !== target) {
      return clips[i].date;
    }
  }
  return null;
}

export async function listAllDates(): Promise<string[]> {
  const clips = await getClips();
  const set = new Set<string>();
  for (const c of clips) set.add(c.date);
  return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
}
